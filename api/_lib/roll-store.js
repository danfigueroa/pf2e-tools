// Feed de rolagens da mesa: toda rolagem de qualquer aparelho, para todo mundo
// ver — no Mapa, numa ficha, na Iniciativa.
//
// No Postgres (migration `feed_de_rolagens`):
//   rolls    cada rolagem, PARA SEMPRE (é o histórico do diário da sessão); o GET
//            devolve as últimas 30, como a lista do Redis devolvia
//   shares   as regras compartilhadas com a mesa (talento, magia…); o GET devolve
//            as da última hora, até 5
// Cada inserção é transmitida pelo Realtime no canal privado `mesa:<mesa>:rolls`
// (eventos `roll` e `share`), por trigger: quem está com o app aberto recebe sem
// pedir. O `rev` (o maior `seq` das duas tabelas, que dividem uma sequência)
// sobrevive só para o poll de reserva, quando o Realtime não está aberto.
//
// Sem banco, cai num array em memória do processo, como o table-store.

import { supabase } from './supabase.js'

export const ROLL_HISTORY = 30
export const MAX_ROLL_BYTES = 8192
const SHARE_HISTORY = 5
const SHARE_WINDOW_MS = 60 * 60 * 1000

// Sem banco, um feed em memória por mesa.
const memoryFeeds = new Map()
function memoryFeed(mesa) {
  if (!memoryFeeds.has(mesa)) memoryFeeds.set(mesa, { rolls: [], shares: [], rev: 0 })
  return memoryFeeds.get(mesa)
}

// ── Validação ────────────────────────────────────────────────────────────────
// ESPELHO de `src/dice/tableRoll.ts` (`sanitizeTableRoll`): o servidor é JS
// puro e não importa o TS do app. Mudou lá, muda aqui.

const DICE_FACES = [4, 6, 8, 10, 12, 20, 100]
const MAX_ROLL_DICE = 120
const MAX_RAYS = 6
const HEX = /^#[0-9a-fA-F]{6}$/
const PERSISTENT_FORMULA = /^(?:\d{1,2}d\d{1,3}(?:[+-]\d{1,3})?|\d{1,3}|2 × \(\d{1,2}d\d{1,3}(?:[+-]\d{1,3})?\))$/
const ID_RE = /^[a-z0-9-]{1,64}$/
const isInt = (v, max = 99999) => Number.isInteger(v) && Math.abs(v) <= max
const str = (v, max) => (typeof v === 'string' ? v.slice(0, max) : '')

function sanitizeDice(raw, budget) {
  if (!Array.isArray(raw) || raw.length > budget.left) return null
  const out = []
  for (const d of raw) {
    if (!d || typeof d !== 'object') return null
    if (!DICE_FACES.includes(d.faces)) return null
    if (!isInt(d.value) || d.value < 1 || d.value > d.faces) return null
    out.push({ faces: d.faces, value: d.value })
  }
  budget.left -= out.length
  return out
}

function sanitizePart(p, budget) {
  if (!p || typeof p !== 'object') return null
  const dice = sanitizeDice(p.dice, budget)
  if (!dice || !isInt(p.flat) || !isInt(p.total)) return null
  if (dice.reduce((s, d) => s + d.value, p.flat) !== p.total) return null
  return { label: str(p.label, 60), dice, flat: p.flat, total: p.total, ...(p.persistent === true ? { persistent: true } : {}) }
}

function sanitizeCheck(c) {
  if (!c || typeof c !== 'object') return null
  if (!isInt(c.d20) || c.d20 < 1 || c.d20 > 20 || !isInt(c.mod, 999) || !isInt(c.total)) return null
  if (c.d20 + c.mod !== c.total) return null
  const parts = Array.isArray(c.parts) ? c.parts.slice(0, 12) : []
  return {
    d20: c.d20,
    mod: c.mod,
    total: c.total,
    mythic: c.mythic === true,
    parts: parts.filter((p) => p && typeof p === 'object' && isInt(p.value, 999))
      .map((p) => ({ label: str(p.label, 60), value: p.value })),
    // Fortuna (Sure Strike, Wish for Luck): o d20 que ficou de fora. Descartado
    // maior que o que valeu = infortúnio (Guide the Timeline). As estatísticas só leem `d20`: o descartado não conta em lugar nenhum.
    ...(isInt(c.discarded) && c.discarded >= 1 && c.discarded <= 20 ? { discarded: c.discarded } : {}),
  }
}

const TWICE_ID = /^[a-z0-9-]{1,64}$/i
/** "Role duas vezes" dado a outra criatura (Guide the Timeline). ESPELHO de `tableRoll.ts`. */
function sanitizeTwice(raw) {
  if (!raw || typeof raw !== 'object') return null
  const { to, keep, dc } = raw
  if (typeof to !== 'string' || !TWICE_ID.test(to) || (keep !== 'high' && keep !== 'low')) return null
  return { to, keep, ...(isInt(dc, 99) && dc > 0 ? { dc } : {}) }
}

/** Dano persistente que o crítico deixa no alvo. ESPELHO de `tableRoll.ts`. */
function sanitizeCritPersistent(raw) {
  if (!Array.isArray(raw)) return []
  return raw.slice(0, 6).flatMap((p) => p && typeof p === 'object' && typeof p.formula === 'string' && PERSISTENT_FORMULA.test(p.formula)
    && typeof p.type === 'string' && /^[a-z]{3,20}$/.test(p.type)
    ? [{ formula: p.formula, type: p.type, ...(str(p.source, 60) ? { source: str(p.source, 60) } : {}) }] : [])
}

function sanitizeDamage(d, budget) {
  if (!d || typeof d !== 'object' || !Array.isArray(d.parts) || d.parts.length > 8) return null
  const parts = []
  for (const p of d.parts) {
    const part = sanitizePart(p, budget)
    if (!part) return null
    parts.push(part)
  }
  if (!isInt(d.total)) return null
  const out = { parts, total: d.total }
  if (d.crit !== undefined) {
    if (!d.crit || typeof d.crit !== 'object' || !isInt(d.crit.total)) return null
    out.crit = { total: d.crit.total, note: str(d.crit.note, 500) }
    const share = d.crit.parts
    if (Array.isArray(share) && share.length === parts.length && share.every((n, i) => isInt(n) && n >= 0 && (!parts[i].persistent || n === 0))
      && share.reduce((s, n) => s + n, 0) === d.crit.total) out.crit.parts = [...share]
    const persistent = sanitizeCritPersistent(d.crit.persistent)
    if (persistent.length) out.crit.persistent = persistent
  }
  if (d.basic === true) out.basic = true
  return out
}

/** `{ heal, damage, type? }` da cura por alvo, ou undefined. ESPELHO de `tableRoll.ts`. */
function sanitizeHeal(h) {
  const ok = (n) => Number.isInteger(n) && n >= 0 && n <= 99999
  if (!h || typeof h !== 'object' || !ok(h.heal) || !ok(h.damage)) return undefined
  return { heal: h.heal, damage: h.damage, ...(h.type === 'vitality' || h.type === 'void' ? { type: h.type } : {}) }
}

const DEGREES = ['critFail', 'fail', 'success', 'critSuccess']
const DEFENSES = ['fortitude', 'reflex', 'will', 'perception']

const saveDie = (s) => (s && Number.isInteger(s.d20) && s.d20 >= 1 && s.d20 <= 20 && Number.isInteger(s.mod) && Math.abs(s.mod) <= 99
  ? { d20: s.d20, mod: s.mod } : null)
const flatDie = (f) => (f && Number.isInteger(f.d20) && f.d20 >= 1 && f.d20 <= 20 && Number.isInteger(f.dc) && f.dc >= 1 && f.dc <= 20
  ? { d20: f.d20, dc: f.dc } : null)
const effectList = (raw) => (Array.isArray(raw) ? raw.filter((e) => typeof e === 'string' && e).slice(0, 8).map((e) => e.slice(0, 80)) : [])

/** ESPELHO de `src/dice/verdict.ts`: o veneno da arma depois do acerto. */
function followUp(f) {
  if (!f || typeof f !== 'object' || typeof f.name !== 'string' || !f.name) return null
  const save = saveDie(f.save)
  const effects = effectList(f.effects)
  const int = (v, max) => Number.isInteger(v) && v > 0 && v <= max
  return { name: f.name.slice(0, 120),
    ...(['immune', 'onset', 'check', 'applied'].includes(f.state) ? { state: f.state } : {}),
    ...(typeof f.onset === 'string' && f.onset ? { onset: f.onset.slice(0, 40) } : {}),
    ...(DEFENSES.includes(f.against) ? { against: f.against } : {}), ...(int(f.dc, 999) ? { dc: f.dc } : {}),
    ...(DEGREES.includes(f.degree) ? { degree: f.degree } : {}), ...(save ? { save } : {}),
    ...(int(f.stage, 12) ? { stage: f.stage } : {}), ...(int(f.damage, 99999) ? { damage: f.damage } : {}),
    ...(effects.length ? { effects } : {}) }
}

/** ESPELHO de `src/dice/tableRoll.ts`: o veneno na arma. Só o nome decide; os textos são rótulos. */
function sanitizePoison(raw) {
  if (!raw || typeof raw !== 'object' || typeof raw.name !== 'string' || !raw.name.trim()) return null
  const stages = Array.isArray(raw.stages) ? raw.stages.slice(0, 8).map((list) => effectList(list)) : []
  return { name: raw.name.trim().slice(0, 120), ...(stages.some((l) => l.length) ? { stages } : {}) }
}

/** ESPELHO de `src/dice/tableRoll.ts`: runas e especialização da arma. O que não se lê sai da lista. */
function sanitizeCrits(raw) {
  if (!Array.isArray(raw)) return []
  return raw.slice(0, 8).flatMap((c) => {
    if (!c || typeof c.id !== 'string' || !/^[a-z][a-z -]{1,39}$/.test(c.id)) return []
    const ids = Array.isArray(c.ids) ? [...new Set(c.ids)].filter((id) => typeof id === 'string' && /^[a-z0-9-]{1,64}$/i.test(id)).slice(0, 2) : []
    return [{ id: c.id, ...(isInt(c.dc, 99) && c.dc > 0 ? { dc: c.dc } : {}), ...(ids.length ? { ids } : {}),
      ...(isInt(c.dice, 12) && c.dice > 0 ? { dice: c.dice } : {}), ...(c.grievous === true ? { grievous: true } : {}) }]
  })
}

/** ESPELHO de `src/dice/verdict.ts`. Só o servidor e o GM escrevem um veredito (`roll-handler.js`). */
export function sanitizeVerdict(v) {
  if (!v || typeof v !== 'object' || !['attack', 'save', 'check', 'heal', 'effect'].includes(v.kind)
    || !Array.isArray(v.lines) || !v.lines.length || v.lines.length > 80) return null
  const lines = []
  for (const l of v.lines) {
    if (!l || typeof l.name !== 'string' || !l.name) return null
    const save = v.kind === 'save' || v.kind === 'heal' ? saveDie(l.save) : null
    const flat = flatDie(l.flat)
    const effects = effectList(l.effects)
    const after = v.kind === 'attack' ? followUp(l.after) : null
    const crits = v.kind === 'attack' && Array.isArray(l.crits) ? l.crits.slice(0, 8).map(followUp).filter(Boolean) : []
    lines.push({
      name: l.name.slice(0, 120),
      ...(DEGREES.includes(l.degree) ? { degree: l.degree } : {}),
      ...(Number.isInteger(l.damage) && l.damage >= 0 && l.damage <= 99999 ? { damage: l.damage } : {}),
      ...(Number.isInteger(l.healed) && l.healed >= 0 && l.healed <= 99999 ? { healed: l.healed } : {}),
      ...(save ? { save } : {}), ...(flat ? { flat } : {}), ...(effects.length ? { effects } : {}), ...(after ? { after } : {}), ...(crits.length ? { crits } : {}),
    })
  }
  return { kind: v.kind, lines, ...(DEFENSES.includes(v.against) ? { against: v.against } : {}),
    ...(v.kind === 'save' && Number.isInteger(v.dc) && v.dc > 0 && v.dc <= 999 ? { dc: v.dc } : {}), ...(v.auto === true ? { auto: true } : {}) }
}

/** ESPELHO de `src/dice/verdict.ts`: as condições de cada grau. O motor só aplica as que uma magia impõe. */
function sanitizeEffects(raw) {
  const out = {}
  for (const degree of DEGREES) {
    const list = raw?.[degree]
    if (!Array.isArray(list)) continue
    const kept = list.slice(0, 8).flatMap((e) => {
      if (!e || typeof e.id !== 'string' || !/^[a-z-]{2,24}$/.test(e.id) || !Number.isInteger(e.value) || e.value < 1 || e.value > 10
        || typeof e.label !== 'string' || !e.label) return []
      const l = e.lasts
      const lasts = l && Number.isInteger(l.turns) && l.turns >= 1 && l.turns <= 100
        && (l.of === 'source' || l.of === 'target') && (l.at === 'start' || l.at === 'end') ? { turns: l.turns, of: l.of, at: l.at } : null
      return [{ id: e.id, value: e.value, label: e.label.slice(0, 80), ...(lasts ? { lasts } : {}) }]
    })
    if (kept.length) out[degree] = kept
  }
  return Object.keys(out).length ? out : undefined
}

/** ESPELHO de `src/dice/verdict.ts`. */
const sanitizeOffGuard = (raw, size) => (Array.isArray(raw) && raw.length === size && raw.every((v) => typeof v === 'boolean') && raw.includes(true)
  ? [...raw] : null)

/** ESPELHO de `src/dice/verdict.ts`. */
function sanitizeVersus(v, hasCheck) {
  const ids = Array.isArray(v?.ids) ? v.ids : []
  if (!v || typeof v.combatId !== 'string' || !/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(v.combatId)
    || !ids.length || ids.length > 80 || new Set(ids).size !== ids.length
    || ids.some(id => typeof id !== 'string' || !/^[a-z0-9-]{1,64}$/i.test(id))) return null
  const base = { combatId: v.combatId, ids: [...ids] }
  const offGuard = sanitizeOffGuard(v.offGuard, ids.length)
  if (v.against === 'ac') return hasCheck ? { ...base, against: 'ac', ...(offGuard ? { offGuard } : {}) } : null
  if (v.against === 'grant') {
    const g = v.grant
    return !hasCheck && g && typeof g.spell === 'string' && g.spell && typeof g.label === 'string' && Number.isInteger(g.rank) && g.rank >= 0 && g.rank <= 10
      ? { ...base, against: 'grant', grant: { spell: g.spell.slice(0, 60), rank: g.rank, label: g.label.slice(0, 80) } } : null
  }
  if (!DEFENSES.includes(v.defense)) return null
  if (v.against === 'dc') return hasCheck ? { ...base, against: 'dc', defense: v.defense } : null
  if (v.against !== 'save' || hasCheck || v.defense === 'perception') return null
  const effects = sanitizeEffects(v.effects)
  return Number.isInteger(v.dc) && v.dc > 0 && v.dc <= 999 ? { ...base, against: 'save', defense: v.defense, dc: v.dc,
      ...(Number.isInteger(v.incap) && v.incap >= 0 && v.incap <= 60 ? { incap: v.incap } : {}), ...(effects ? { effects } : {}) } : null
}

/** A rolagem limpa, ou `null` se algo não confere. `at` é sempre o do servidor. */
export function sanitizeRoll(r) {
  if (!r || typeof r !== 'object') return null
  if (typeof r.id !== 'string' || !ID_RE.test(r.id)) return null
  if (typeof r.color !== 'string' || !HEX.test(r.color)) return null
  const budget = { left: MAX_ROLL_DICE }
  const out = { id: r.id, at: Date.now(), by: str(r.by, 40), color: r.color, title: str(r.title, 60) }
  if (typeof r.slug === 'string' && ID_RE.test(r.slug)) out.slug = r.slug
  if (typeof r.sub === 'string' && r.sub) out.sub = str(r.sub, 160)
  if (typeof r.note === 'string' && r.note) out.note = str(r.note, 300)

  if (r.check !== undefined) {
    const check = sanitizeCheck(r.check)
    if (!check) return null
    out.check = check
  }

  if (r.damage !== undefined) {
    const damage = sanitizeDamage(r.damage, budget)
    if (!damage) return null
    out.damage = damage
  }

  if (r.rays !== undefined) {
    if (!Array.isArray(r.rays) || r.rays.length === 0 || r.rays.length > MAX_RAYS) return null
    const rays = []
    for (const ray of r.rays) {
      if (!ray || typeof ray !== 'object') return null
      const check = sanitizeCheck(ray.check)
      const damage = sanitizeDamage(ray.damage, budget)
      if (!check || !damage) return null
      rays.push({ check, damage })
    }
    out.rays = rays
  }

  if (r.initiative === true && out.check) out.initiative = true
  if (r.targeting !== undefined) {
    const t = r.targeting
    const ids = Array.isArray(t?.ids) ? t.ids : []
    const rays = out.rays
    // ESPELHO de `sanitizeTableRoll`: um raio por índice, cada um num alvo da lista sem repetição.
    const shots = Array.isArray(t?.shots) ? t.shots : null
    const parts = rays ? rays[0].damage.parts : out.damage?.parts
    // Cura por alvo (Heal): quanto cura e quanto fere (0 = só cura), e a energia que decide quem é ferido.
    const heal = sanitizeHeal(t?.heal)
    if (!t || typeof t.combatId !== 'string' || !/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(t.combatId)
      || !ids.length || ids.length > 80 || new Set(ids).size !== ids.length
      || ids.some(id => typeof id !== 'string' || !/^[a-z0-9-]{1,64}$/i.test(id))
      || !out.slug || out.initiative
      || (rays ? !shots || shots.length !== rays.length || out.check || out.damage
        || shots.some(id => !ids.includes(id)) || new Set(shots).size !== ids.length
        : !out.damage || (shots
        // Projéteis que acertam sozinhos (Force Barrage): uma parcela por projétil, cada uma com o seu alvo.
        ? out.check || out.damage.basic || shots.length !== out.damage.parts.length || out.damage.parts.some(p => p.persistent)
            || shots.some(id => !ids.includes(id)) || new Set(shots).size !== ids.length
        : out.check ? ids.length !== 1 || out.damage.basic || heal : heal ? out.damage.basic : !out.damage.basic))) return null
    out.targeting = { combatId: t.combatId, ids: [...ids] }
    if (shots) out.targeting.shots = [...shots]
    if (parts?.length === 1 && typeof t.damageType === 'string' && /^[a-z]{2,24}$/.test(t.damageType)) {
      out.targeting.damageType = t.damageType
    }
    if (parts && Array.isArray(t.types) && t.types.length === parts.length
      && t.types.every(v => v === '' || (typeof v === 'string' && /^[a-z]{2,24}$/.test(v)))) out.targeting.types = [...t.types]
    if (heal && !shots && !rays) out.targeting.heal = heal
    const covers = Array.isArray(t.covers) ? t.covers : []
    if ((rays || out.check) && covers.length === (shots ?? ids).length && covers.some(c => c !== 0)
        && covers.every(c => c === 0 || c === 1 || c === 2 || c === 4)) out.targeting.covers = [...covers]
    const offGuard = rays || out.check ? sanitizeOffGuard(t.offGuard, (shots ?? ids).length) : null
    if (offGuard) out.targeting.offGuard = offGuard
    if (out.check && t.review === true) out.targeting.review = true
    const poison = out.check ? sanitizePoison(t.poison) : null
    if (poison) out.targeting.poison = poison
    const crits = rays || out.check ? sanitizeCrits(t.crits) : []
    if (crits.length) out.targeting.crits = crits
    if ((out.damage?.basic || out.targeting.heal) && (t.save === 'reflex' || t.save === 'fortitude' || t.save === 'will')) {
      out.targeting.save = t.save
      if (out.damage?.basic && t.review === true) out.targeting.review = true
      if (out.damage?.basic && t.chain === true) out.targeting.chain = true
      if (typeof t.dc === 'number' && Number.isInteger(t.dc) && t.dc > 0 && t.dc <= 999) out.targeting.dc = t.dc
    }
  }

  if (r.versus !== undefined) {
    const versus = out.slug && !out.targeting && !out.initiative && !out.rays ? sanitizeVersus(r.versus, !!out.check) : null
    if (!versus) return null
    out.versus = versus
  }

  if (r.free !== undefined) {
    const part = sanitizePart(r.free, budget)
    if (!part) return null
    out.free = part
  }

  if (r.use !== undefined) {
    const text = r.use && typeof r.use === 'object' ? str(r.use.text, 120).trim() : ''
    if (!text) return null
    const desc = typeof r.use.desc === 'string' ? str(r.use.desc, 700).trim() : ''
    const twice = sanitizeTwice(r.use.twice)
    out.use = { text, ...(desc ? { desc } : {}), ...(twice ? { twice } : {}) }
  }
  if (typeof r.twiceFrom === 'string' && TWICE_ID.test(r.twiceFrom) && (out.check || out.rays)) out.twiceFrom = r.twiceFrom

  if (!out.check && !out.damage && !out.free && !out.rays && !out.use) return null
  if (JSON.stringify(out).length > MAX_ROLL_BYTES) return null
  return out
}

// ── Regra compartilhada ──────────────────────────────────────────────────────
// ESPELHO de `src/services/tableShare.ts` (`sanitizeTableShare`). Viaja só a
// REFERÊNCIA (tipo, nome, rank): quem recebe busca a descrição traduzida como o
// drawer da ficha busca, então não há prosa para validar aqui.
//
// `handout` é o que o GM mostra pelo Diário de Campanha: `name` é o título e
// `ref` o id em `journal_reveals`, de onde o cartão lê o texto e a imagem. Só o
// servidor o cria (`journal-reveal`); o `share-add` do cliente o recusa.

const SHARE_TYPES = ['feat', 'special', 'item', 'spell', 'handout']
/** Até 120 caracteres, sem quebra de linha nem outro caractere de controle. */
const validName = (v) =>
  typeof v === 'string' && v.length <= 120 && !!v.trim() && ![...v].some((c) => c.charCodeAt(0) < 32)

function sanitizeCaster(c) {
  if (!c || typeof c !== 'object') return null
  if (!isInt(c.dc, 99) || c.dc < 0 || !isInt(c.attack, 99)) return null
  const name = str(c.name, 40)
  if (!name) return null
  return { name, dc: c.dc, attack: c.attack, tradition: str(c.tradition, 20) }
}

/** O compartilhamento limpo, ou `null`. `at` é sempre o do servidor. */
export function sanitizeShare(s) {
  if (!s || typeof s !== 'object') return null
  if (typeof s.id !== 'string' || !ID_RE.test(s.id)) return null
  if (typeof s.color !== 'string' || !HEX.test(s.color)) return null
  if (!SHARE_TYPES.includes(s.type)) return null
  if (!validName(s.name)) return null
  const out = { id: s.id, at: Date.now(), by: str(s.by, 40), color: s.color, type: s.type, name: s.name }
  if (typeof s.slug === 'string' && ID_RE.test(s.slug)) out.slug = s.slug
  // Só talento e magia têm nível no pedido de descrição.
  if ((s.type === 'feat' || s.type === 'spell') && isInt(s.level, 30) && s.level >= 0) out.level = s.level
  if (s.type === 'spell') {
    const caster = sanitizeCaster(s.caster)
    if (caster) out.caster = caster
  }
  if (s.type === 'handout') {
    if (typeof s.ref !== 'string' || !ID_RE.test(s.ref)) return null
    out.ref = s.ref
  }
  return out
}

// ── Leitura e escrita ────────────────────────────────────────────────────────

const check = ({ data, error }) => {
  if (error) throw error
  return data
}

/** O contador atual (o caminho lento: só quando a inserção não devolveu o `seq`). */
async function currentRev(db, mesa) {
  return Number(check(await db.rpc('read_feed', { p_mesa: mesa, p_known: -1 }))?.rev) || 0
}

/**
 * Grava uma linha do feed (rolagem ou compartilhamento, já validado) e devolve
 * a revisão nova. Mandar a mesma de novo (um reenvio) não duplica.
 */
async function addToFeed(mesa, table, column, item, author) {
  const db = supabase()
  if (!db) {
    const feed = memoryFeed(mesa)
    if (table === 'rolls') feed.rolls = [item, ...feed.rolls].slice(0, ROLL_HISTORY)
    else feed.shares = [item, ...feed.shares].slice(0, SHARE_HISTORY)
    feed.rev += 1
    return feed.rev
  }
  const row = { id: item.id, mesa, at: item.at, author, [column]: item }
  if (table === 'rolls' && item.slug) row.slug = item.slug
  const { data, error } = await db.from(table).insert(row).select('seq').single()
  if (error?.code === '23505') return currentRev(db, mesa)
  if (error) throw error
  return Number(data.seq)
}

/** Grava a rolagem (já validada). Devolve a revisão nova. */
export const addRoll = (mesa, roll, author = null) => addToFeed(mesa, 'rolls', 'roll', roll, author)

/** Grava o compartilhamento (já validado). Devolve a revisão nova. */
export const addShare = (mesa, share, author = null) => addToFeed(mesa, 'shares', 'share', share, author)

/**
 * O feed, se mudou desde `knownRev`. Com o mesmo número, só o contador — é o
 * caso comum do poll de reserva. Uma consulta (`read_feed`).
 * @returns {Promise<{rev: number, rolls?: object[], shares?: object[]}>}
 */
export async function readRolls(mesa, knownRev) {
  const db = supabase()
  if (!db) {
    const feed = memoryFeed(mesa)
    if (knownRev != null && knownRev === feed.rev) return { rev: feed.rev }
    const since = Date.now() - SHARE_WINDOW_MS
    return { rev: feed.rev, rolls: feed.rolls, shares: feed.shares.filter((x) => x.at > since) }
  }
  const out = check(await db.rpc('read_feed', { p_mesa: mesa, p_known: knownRev }))
  return { ...out, rev: Number(out.rev) || 0 }
}

// ── Diário da sessão ─────────────────────────────────────────────────────────
// O DIA DE JOGO vai das 6h às 6h no horário de Brasília (`diary_day` no banco):
// uma sessão que passa da meia-noite continua sendo uma só.

export const DAY_RE = /^\d{4}-\d{2}-\d{2}$/

const DAY_FMT = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit' })
/** O mesmo `diary_day` do banco, para o fallback em memória. */
const diaryDay = (at) => DAY_FMT.format(new Date(at - 6 * 60 * 60 * 1000))

/** Os dias de jogo com rolagem, o mais recente primeiro: `{ day, count, first, last, people }`. */
export async function readDiaryDays(mesa) {
  const db = supabase()
  if (!db) {
    const days = new Map()
    for (const roll of memoryFeed(mesa).rolls) {
      const day = diaryDay(roll.at)
      const d = days.get(day) ?? { day, count: 0, first: roll.at, last: roll.at, who: new Set() }
      d.count++
      d.first = Math.min(d.first, roll.at)
      d.last = Math.max(d.last, roll.at)
      d.who.add(roll.slug ?? roll.by)
      days.set(day, d)
    }
    return [...days.values()].sort((a, b) => (a.day < b.day ? 1 : -1))
      .map(({ who, ...d }) => ({ ...d, people: who.size }))
  }
  return check(await db.rpc('diary_days', { p_mesa: mesa })).map((d) => ({
    day: d.day, count: Number(d.count), first: Number(d.first), last: Number(d.last), people: Number(d.people),
  }))
}

/** As rolagens de um dia de jogo (`YYYY-MM-DD`), na ordem em que aconteceram. */
export async function readDiaryRolls(mesa, day) {
  const db = supabase()
  if (!db) return memoryFeed(mesa).rolls.filter((r) => diaryDay(r.at) === day).sort((a, b) => a.at - b.at)
  return check(await db.rpc('diary_rolls', { p_mesa: mesa, p_day: day }))
}


// ── Histórico da mesa ────────────────────────────────────────────────────────
// O resumo de cada pessoa em cada dia de jogo (`diary_summary` no banco), que o
// cliente soma para os troféus de todas as sessões. ESPELHO de `summarize` em
// `src/modules/session-diary/stats.ts` — o `check-rolls` confere os dois com os
// mesmos casos, e o `check-diary` confere o SQL contra o cliente.

const summaryKey = (roll) => roll.slug || `nome:${(roll.by || 'Alguém').trim().toLowerCase()}`
const checksOfRoll = (roll) => (roll.rays ? roll.rays.map((r) => r.check) : roll.check ? [roll.check] : [])
const damageOfRoll = (roll) => (roll.rays ? roll.rays.reduce((n, r) => n + r.damage.total, 0) : roll.damage?.total ?? 0)

/** As rolagens (em ordem) resumidas por (dia, pessoa), ordenadas por dia e chave. */
export function summarizeRolls(rolls) {
  const rows = new Map()
  for (const roll of rolls) {
    const day = diaryDay(roll.at)
    const key = summaryKey(roll)
    const id = `${day}|${key}`
    let s = rows.get(id)
    if (!s) {
      s = {
        day, key, name: roll.by || 'Alguém', color: roll.color,
        rolls: 0, damage: 0, checks: 0, d20Sum: 0, nat20: 0, nat1: 0, mythic: 0,
        hist: new Array(20).fill(0), best: null, worst: null, biggestHit: null,
      }
      rows.set(id, s)
    }
    s.rolls++
    const checks = checksOfRoll(roll)
    for (const c of checks) {
      s.checks++
      s.d20Sum += c.d20
      s.hist[c.d20 - 1]++
      if (c.d20 === 20) s.nat20++
      if (c.d20 === 1) s.nat1++
      if (!s.best || c.total > s.best.total) s.best = { total: c.total, title: roll.title, at: roll.at }
      if (!s.worst || c.total < s.worst.total) s.worst = { total: c.total, title: roll.title, at: roll.at }
    }
    if (checks.some((c) => c.mythic)) s.mythic++
    const dmg = damageOfRoll(roll)
    if (dmg > 0) {
      s.damage += dmg
      if (!s.biggestHit || dmg > s.biggestHit.total) s.biggestHit = { total: dmg, title: roll.title, at: roll.at }
    }
  }
  return [...rows.values()].sort((a, b) => (a.day < b.day ? -1 : a.day > b.day ? 1 : a.key < b.key ? -1 : a.key > b.key ? 1 : 0))
}

const summaryMark = (m) => (m && typeof m === 'object' ? { total: Number(m.total), title: String(m.title ?? ''), at: Number(m.at) } : null)

/** O resumo de todos os dias de jogo da mesa (o mais antigo primeiro). */
export async function readDiarySummary(mesa) {
  const db = supabase()
  if (!db) return summarizeRolls([...memoryFeed(mesa).rolls].sort((a, b) => a.at - b.at))
  return check(await db.rpc('diary_summary', { p_mesa: mesa })).map((s) => ({
    day: s.day, key: s.key, name: s.name, color: s.color,
    rolls: Number(s.rolls), damage: Number(s.damage), checks: Number(s.checks), d20Sum: Number(s.d20Sum),
    nat20: Number(s.nat20), nat1: Number(s.nat1), mythic: Number(s.mythic),
    // O banco manda `{ "20": 3 }`; aqui vira a contagem das 20 faces.
    hist: Array.from({ length: 20 }, (_, i) => Number(s.hist?.[String(i + 1)] ?? 0)),
    best: summaryMark(s.best), worst: summaryMark(s.worst), biggestHit: summaryMark(s.biggestHit),
  }))
}

/**
 * Combate por (dia, personagem): acertos, salvaguardas e o dano APLICADO pelo mestre, desfeitos fora
 * (`combat_stats`). Sem banco não há aplicação transacional: lista vazia.
 */
export async function readCombatStats(mesa) {
  const db = supabase()
  if (!db) return []
  const rows = check(await db.rpc('combat_stats', { p_mesa: mesa })) ?? []
  const n = (v) => Number(v) || 0
  return rows.map((r) => ({
    day: r.day, slug: r.slug, attacks: n(r.attacks), hits: n(r.hits), crits: n(r.crits), saves: n(r.saves),
    saveFails: n(r.saveFails), damage: n(r.damage), hpLost: n(r.hpLost), tempLost: n(r.tempLost), overkill: n(r.overkill),
  }))
}
