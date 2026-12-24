// Todas as magias de todos os monstros da AON, pelo mesmo caminho da mesa: ficha → magia → janela de uso → cartão da mesa.
//
// Rode: `node --env-file=.env scripts/check-monster-spells.mjs` (~15 s; só leitura)
//       `… "Night Hag" "Lich"` confere só esses monstros e mostra o que cada magia deles faz.
//
// Falha (sai ≠ 0) quando uma magia:
//   - perde o nome no caminho (o link da AON diz "Shadow Blast" e a ficha não tem "Shadow Blast");
//   - não tem texto (nem é das `FREE`, que na AON são frase e não magia);
//   - não rola, ou gera um cartão que o servidor recusaria em silêncio.
import { register } from 'node:module'

register('./ts-loader.mjs', import.meta.url)
const { parseCreatureStatblock } = await import('../api/_lib/creature-parse.js')
const { searchCustomCreatures } = await import('../api/_lib/custom-creatures.js')
const { resolveSpells } = await import('../api/_lib/spells-core.js')
const { sanitizeRoll } = await import('../api/_lib/roll-store.js')
const { sanitizeTableRoll } = await import('../src/dice/tableRoll.ts')
const { blockKindOf, parseGroupRank, parseSpellEntry } = await import('../src/modules/monster-scaler/spellcasting.ts')
const { actionRange } = await import('../src/modules/character-viewer/actionVariants.ts')
const M = await import('../src/modules/initiative-tracker/monsterCast.ts')
const { monsterEffectRoll, monsterFeedRoll } = await import('../src/modules/initiative-tracker/monsterAttack.ts')

/** O que a AON escreve na lista e não é nome de magia: o mestre escolhe a magia na hora. Lidas uma a uma. */
const FREE = [/^(?:one|two) (?:additional )?(?:spells?|of the following)\b/i, /^additional spell depending/i, /^one$/i, /^elemental cantrip$/i, /^see nature's chosen$/i]
/** Magia só citada por um nome que a AON não tem (só uma ficha usa cada uma). */
const UNKNOWN = new Set(['summon monster', 'control weather', 'universe only)'])

const only = process.argv.slice(2).map(n => n.toLowerCase())
const fold = (s) => s.toLowerCase().replace(/[’‘]/g, "'").replace(/[_*]/g, '').replace(/\s+/g, ' ').trim()

async function creatures() {
  const out = []
  for (;;) {
    const res = await fetch('https://elasticsearch.aonprd.com/aon/_search', {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ size: 700, from: out.length, sort: ['_doc'], _source: ['name', 'markdown'], query: { term: { type: 'creature' } } }),
    })
    if (!res.ok) throw new Error(`AON ${res.status}`)
    const hits = (await res.json()).hits.hits
    if (!hits.length) return out
    out.push(...hits.map(h => h._source))
  }
}

const fails = new Map()
const fail = (why, who) => fails.set(why, [...(fails.get(why) ?? []), who])
const list = [...await creatures(), ...searchCustomCreatures('', {}, d => d._source)].filter(c => !only.length || only.includes(c.name.toLowerCase()))
if (list.length < (only.length || 4000)) { console.error(`Só ${list.length} criaturas vieram da AON.`); process.exit(1) }

// 1. A lista de cada ficha: nenhum nome com link pode se perder na leitura.
const uses = new Map()
for (const c of list) {
  const sheet = parseCreatureStatblock(c.markdown)
  for (const block of sheet?.spellcasting ?? []) {
    if (blockKindOf(block.label) === 'ritual') continue
    for (const group of block.groups) {
      const rank = parseGroupRank(group.rank)
      if (!rank || rank.kind === 'constant') continue
      for (const raw of group.spells) {
        const { name } = parseSpellEntry(raw)
        if (/[()]/.test(name) && !UNKNOWN.has(fold(name))) fail(`nome partido: "${name}"`, c.name)
        const use = uses.get(name) ?? { who: new Set(), casts: new Map() }
        use.who.add(c.name)
        use.casts.set(`${rank.rank}/${block.dc}/${block.attack}`, { rank: rank.rank, dc: block.dc, attack: block.attack })
        uses.set(name, use)
      }
    }
  }
  const at = String(c.markdown).search(/\*\*[^*\n]*\b(?:Spells?|Spels|Hex(?:es)?)\b[^*\n]*\*\*[^\n]*\n+\s*- \*\*/)
  const known = new Set((sheet?.spellcasting ?? []).flatMap(b => b.groups.flatMap(g => g.spells.map(s => fold(parseSpellEntry(s).name)))))
  if (at >= 0) for (const [, names] of c.markdown.slice(at).matchAll(/\n- \*\*[^*\n]+\*\*[ \t]*\n?([^\n]*)/g))
    for (const [, label] of names.replace(/\([^()]*(?:\([^()]*\)[^()]*)*\)/g, m => m.startsWith('(/') ? m : '').matchAll(/\[([^\]]+)\]\(\/Spells/g))
      if (!known.has(fold(label))) fail(`a ficha perdeu "${label}"`, c.name)
}

// 2. O texto de cada magia, em inglês, como a janela o lê.
const names = [...uses.keys()].filter(n => !FREE.some(re => re.test(n)))
const texts = new Map()
const chunks = []
for (let i = 0; i < names.length; i += 20) chunks.push(names.slice(i, i + 20))
await Promise.all(Array.from({ length: 6 }, async () => {
  for (let chunk; (chunk = chunks.pop());) (await resolveSpells(chunk, false, 'en')).forEach((t, i) => texts.set(chunk[i], t))
}))

// 3. Cada uso (círculo, CD, ataque e ações diferentes), até o cartão que o servidor aceita.
const kinds = {}
const byHand = []
const shown = []
const IDS = ['alvo']
const posts = (card, what, who) => { if (!sanitizeRoll(card) || !sanitizeTableRoll(card)) fail(`cartão recusado: ${what}`, who) }
for (const name of names) {
  const text = texts.get(name)
  const { who, casts } = uses.get(name)
  const first = [...who][0]
  if (!text?.description) { if (!UNKNOWN.has(fold(name))) fail(`sem texto: "${name}"`, first); continue }
  let kind
  for (const use of casts.values()) {
    const spell = { name, ...use }
    const range = actionRange(text.actions)
    for (let n = range?.min ?? 0; n <= (range?.max ?? 0); n += 1) {
      const actions = range ? n : null
      const { on } = M.spellParts(spell, text, actions)
      const cast = M.monsterSpellCast(spell, text, actions, on, 1, undefined, text.description, text.heightenedEntries)
      const effect = cast ? null : M.monsterSpellEffect(spell, text, text.description, actions, text.heightenedEntries)
      const what = `${name} (círculo ${use.rank}${actions ? `, ${actions} ações` : ''})`
      const roll = (made) => {
        const p = made && M.castProposal('teste', 'Monstro', made, IDS)
        if (!p || !(p.damage.total > 0)) return fail(`não rola: ${what}`, first)
        posts(monsterFeedRoll(p, [made.heal ? { name: 'Alvo', healed: 1 } : { name: 'Alvo', degree: made.save || made.attack !== undefined ? 'success' : undefined, damage: 1 }]), what, first)
      }
      if (cast) roll(cast)
      else {
        posts(monsterEffectRoll('Monstro', effect, effect.save ? [{ name: 'Alvo', degree: 'fail' }] : []), what, first)
        for (const d of M.handDamage(spell, text, actions)) roll(M.handCast(spell, d.formula, d.type, effect.save, effect.outcomes))
      }
      kind ??= cast ? (cast.heal ? 'cura' : cast.attack !== undefined ? 'ataque com dano' : 'dano')
        : effect.sure ? 'dá a condição' : effect.manual ? 'dano a confirmar' : effect.save ? (effect.outcomes ? 'salvaguarda com condições' : 'salvaguarda, efeito no texto')
          : effect.attack !== undefined ? 'ataque sem dano' : 'só anuncia'
      // Dano no texto que nem a rede de segurança leu: o mestre digita a fórmula.
      if (effect && !M.handDamage(spell, text, actions).length && !effect.outcomes?.fail?.damage && /\btakes? [^.]*\bdamage\b|\bdeals? [^.]*\bdamage\b/i.test(text.description)) byHand.push(name)
    }
  }
  kinds[kind] = (kinds[kind] ?? 0) + 1
  shown.push(`${name}: ${kind}`)
}

console.log(`${list.length} monstros, ${names.length} magias diferentes, ${[...uses.values()].reduce((n, u) => n + u.casts.size, 0)} usos`)
console.log(Object.entries(kinds).map(([k, n]) => `  ${k}: ${n}`).join('\n'))
if (only.length) console.log('\n' + shown.sort().join('\n'))
const typed = [...new Set(byHand)]
if (typed.length) console.log(`\nFalam de dano sem fórmula legível (a janela deixa digitar): ${typed.join(', ')}`)
for (const [why, who] of fails) console.log(`FALHA ${why} — ${[...new Set(who)].slice(0, 3).join(', ')}`)
console.log(fails.size ? `\n${fails.size} falha(s)` : '\nTodas as magias de monstro têm texto e saída OK')
process.exit(fails.size ? 1 : 0)
