import type { Twice } from './twice'
import type { CritLink, Targeting } from './targeting'
import { effectList, followUps, followUpText, sanitizeOffGuard, sanitizeVerdict, sanitizeVersus, verdictText, isMiss, type Verdict, type Versus } from './verdict'
import { tr } from '../i18n'
// A rolagem que viaja pela mesa: a ficha rola, o feed (`services/rolls.ts`)
// leva, e todo aparelho aberto na plataforma mostra — no Mapa, numa ficha, na
// Iniciativa.
//
// Já vem SORTEADA. Quem recebe só apresenta (a animação conta até o número que
// chegou), e o memorial (`check.parts`) vai junto para a mesa conferir a conta.
//
// O que vem da rede é dado, não código: `sanitizeTableRoll` valida tudo antes
// de desenhar. O backend tem a MESMA validação em `api/_lib/roll-store.js` —
// espelhada à mão porque o servidor é JS puro; mudou aqui, muda lá.

export const DICE_FACES = [4, 6, 8, 10, 12, 20, 100] as const

/** Teto de dados numa rolagem inteira — o rolador do mapa vai até 100. */
export const MAX_ROLL_DICE = 120
export const MAX_ROLL_BYTES = 4096
/** Quantas rolagens a mesa guarda (o histórico). */
export const ROLL_HISTORY = 30

export interface RollDie {
    faces: number
    value: number
}

/** Uma parcela rolada: "2d8+8 contundente", "1d6 eletricidade". */
export interface RolledPart {
    label: string
    dice: RollDie[]
    flat: number
    /** Soma crua (dados + fixo), sem piso. */
    total: number
    persistent?: boolean
}

/** Um ataque com o seu dano (o que `check` e `damage` levam, repetido por raio). */
export interface RollRay {
    check: NonNullable<TableRoll['check']>
    damage: NonNullable<TableRoll['damage']>
}

export const MAX_RAYS = 6

export interface TableRoll {
    id: string
    /** Hora do servidor (ms). */
    at: number
    /** Quem rolou: o personagem, ou o nome livre do rolador do mapa. */
    by: string
    slug?: string
    /** Cor dos dados (hex de 6 dígitos). */
    color: string
    /** "Fortitude", "Golpe — Warhammer", "Fireball". */
    title: string
    /** "2º ataque · ✦ mítico", "rank 5". */
    sub?: string
    /** Anotações da rolagem que não cabem no `sub` (veneno na arma, debilitação…). Até 300 caracteres. */
    note?: string
    /** Teste de d20: o dado, o modificador e a conta. */
    check?: {
        d20: number
        mod: number
        total: number
        mythic: boolean
        parts: { label: string; value: number }[]
        /**
         * Efeito de fortuna (Sure Strike, Wish for Luck): rolou dois d20 e ficou com o maior — este é o que saiu.
         * Maior que o `d20` = infortúnio (Guide the Timeline num inimigo): ficou com o menor.
         * Só apresentação: as estatísticas (diário, troféus) leem `d20` e nunca este.
         */
        discarded?: number
    }
    damage?: {
        parts: RolledPart[]
        /** Dano imediato (sem persistente), com o piso já aplicado. */
        total: number
        /** `parts`: quanto do crítico é de cada parcela (persistente = 0), para cada tipo encontrar a própria defesa. */
        crit?: { total: number; note: string; parts?: number[]; /** Dano persistente que o crítico deixa no alvo. */ persistent?: CritPersistent[] }
        /** Salvaguarda básica: a mesa vê ½ e ×2 junto. */
        basic?: boolean
    }
    /**
     * Magia que dispara VÁRIOS ataques (Blazing Bolt de 2–3 ações): um bloco por raio, cada um com
     * o seu d20 e o seu dano, na MESMA rolagem — um cartão só, e o total dos raios no fim. Quando
     * existe, `check` e `damage` do topo ficam ausentes.
     */
    rays?: RollRay[]
    /** Rolagem livre (rolador de dados do mapa). */
    free?: RolledPart
    /** O jogador marcou este teste como a iniciativa dele: a Iniciativa aplica o total. */
    initiative?: true
    /** Escolha da ficha, sem números privados. Não autoriza escrita de PV. */
    targeting?: Targeting
    /** Contra a defesa de quem, quando não há dano a aplicar (perícia, magia de efeito). */
    versus?: Versus
    /** Escrito pelo servidor. O da ficha é ignorado. */
    verdict?: Verdict
    /** Uso de um poder sem dado (dádiva de relíquia, ativação): o cartão mostra só este texto, no mesmo quadro das rolagens. */
    use?: { text: string; /** A regra do poder (até 700 caracteres). */ desc?: string; /** Outra criatura rola duas vezes (`twice.ts`). */ twice?: Twice }
    /** Esta rolagem gastou o "role duas vezes" que veio da rolagem com este id. */
    twiceFrom?: string
}

/** Fórmula que `parseFormula` lê ("2d10", "1d6+1", "2 × (1d6)") e o tipo canônico em inglês. */
export interface CritPersistent { formula: string; type: string; source?: string }

const HEX = /^#[0-9a-fA-F]{6}$/

/** ESPELHO em `roll-store.js`: o veneno na arma. Só o nome decide; os textos são rótulos. */
function sanitizePoison(raw: unknown): Targeting['poison'] | null {
    const p = raw as { name?: unknown; stages?: unknown } | null | undefined
    if (!p || typeof p !== 'object' || typeof p.name !== 'string' || !p.name.trim()) return null
    const stages = Array.isArray(p.stages) ? p.stages.slice(0, 8).map((list) => effectList(list)) : []
    return { name: p.name.trim().slice(0, 120), ...(stages.some((l) => l.length) ? { stages } : {}) }
}
const PERSISTENT_FORMULA = /^(?:\d{1,2}d\d{1,3}(?:[+-]\d{1,3})?|\d{1,3}|2 × \(\d{1,2}d\d{1,3}(?:[+-]\d{1,3})?\))$/
const isInt = (v: unknown, max = 99999): v is number => Number.isInteger(v) && Math.abs(v as number) <= max
const str = (v: unknown, max: number): string => (typeof v === 'string' ? v.slice(0, max) : '')
/** ESPELHO em `roll-store.js`: runas e especialização da arma. O que não se lê sai da lista. */
function sanitizeCrits(raw: unknown): CritLink[] {
    if (!Array.isArray(raw)) return []
    return raw.slice(0, 8).flatMap((c: Record<string, unknown> | null): CritLink[] => {
        if (!c || typeof c.id !== 'string' || !/^[a-z][a-z -]{1,39}$/.test(c.id)) return []
        const ids = Array.isArray(c.ids) ? [...new Set(c.ids)].filter((id): id is string => typeof id === 'string' && /^[a-z0-9-]{1,64}$/i.test(id)).slice(0, 2) : []
        return [{ id: c.id, ...(isInt(c.dc, 99) && c.dc > 0 ? { dc: c.dc } : {}), ...(ids.length ? { ids } : {}),
            ...(isInt(c.dice, 12) && c.dice > 0 ? { dice: c.dice } : {}), ...(c.grievous === true ? { grievous: true as const } : {}) }]
    })
}

function sanitizeDice(raw: unknown, budget: { left: number }): RollDie[] | null {
    if (!Array.isArray(raw)) return null
    if (raw.length > budget.left) return null
    const out: RollDie[] = []
    for (const d of raw) {
        if (!d || typeof d !== 'object') return null
        const { faces, value } = d as Record<string, unknown>
        if (typeof faces !== 'number' || !(DICE_FACES as readonly number[]).includes(faces)) return null
        if (!isInt(value) || (value as number) < 1 || (value as number) > faces) return null
        out.push({ faces, value: value as number })
    }
    budget.left -= out.length
    return out
}

function sanitizePart(raw: unknown, budget: { left: number }): RolledPart | null {
    if (!raw || typeof raw !== 'object') return null
    const p = raw as Record<string, unknown>
    const dice = sanitizeDice(p.dice, budget)
    if (!dice || !isInt(p.flat) || !isInt(p.total)) return null
    // A soma tem que fechar: número que não confere com os dados não vai à mesa.
    if (dice.reduce((s, d) => s + d.value, p.flat as number) !== p.total) return null
    return {
        label: str(p.label, 60),
        dice,
        flat: p.flat as number,
        total: p.total as number,
        ...(p.persistent === true ? { persistent: true } : {}),
    }
}

function sanitizeCheck(raw: unknown): TableRoll['check'] | null {
    const c = raw as Record<string, unknown>
    if (!c || typeof c !== 'object') return null
    if (!isInt(c.d20) || (c.d20 as number) < 1 || (c.d20 as number) > 20) return null
    if (!isInt(c.mod, 999) || !isInt(c.total)) return null
    if ((c.d20 as number) + (c.mod as number) !== c.total) return null
    const parts = Array.isArray(c.parts) ? c.parts.slice(0, 12) : []
    return {
        d20: c.d20 as number,
        mod: c.mod as number,
        total: c.total as number,
        mythic: c.mythic === true,
        parts: parts
            .filter((p): p is Record<string, unknown> => !!p && typeof p === 'object' && isInt((p as Record<string, unknown>).value, 999))
            .map((p) => ({ label: str(p.label, 60), value: p.value as number })),
        // Fortuna ou infortúnio: o d20 descartado (o mesmo do `roll-store.js`).
        ...(isInt(c.discarded) && (c.discarded as number) >= 1 && (c.discarded as number) <= 20 ? { discarded: c.discarded as number } : {}),
    }
}

const TWICE_ID = /^[a-z0-9-]{1,64}$/i
/** ESPELHO de `roll-store.js`. */
function sanitizeTwice(raw: unknown): Twice | null {
    if (!raw || typeof raw !== 'object') return null
    const { to, keep, dc } = raw as Record<string, unknown>
    if (typeof to !== 'string' || !TWICE_ID.test(to) || (keep !== 'high' && keep !== 'low')) return null
    return { to, keep, ...(isInt(dc, 99) && dc > 0 ? { dc } : {}) }
}

function sanitizeCritPersistent(raw: unknown): CritPersistent[] {
    if (!Array.isArray(raw)) return []
    return raw.slice(0, 6).flatMap((p) => p && typeof p === 'object' && typeof p.formula === 'string' && PERSISTENT_FORMULA.test(p.formula)
        && typeof p.type === 'string' && /^[a-z]{3,20}$/.test(p.type)
        ? [{ formula: p.formula, type: p.type, ...(str(p.source, 60) ? { source: str(p.source, 60) } : {}) }] : [])
}

function sanitizeDamage(raw: unknown, budget: { left: number }): TableRoll['damage'] | null {
    const d = raw as Record<string, unknown>
    if (!d || typeof d !== 'object' || !Array.isArray(d.parts) || d.parts.length > 8) return null
    const parts: RolledPart[] = []
    for (const p of d.parts) {
        const part = sanitizePart(p, budget)
        if (!part) return null
        parts.push(part)
    }
    if (!isInt(d.total)) return null
    const out: NonNullable<TableRoll['damage']> = { parts, total: d.total as number }
    if (d.crit !== undefined) {
        const c = d.crit as Record<string, unknown>
        if (!c || typeof c !== 'object' || !isInt(c.total)) return null
        out.crit = { total: c.total as number, note: str(c.note, 500) }
        const share = c.parts
        if (Array.isArray(share) && share.length === parts.length && share.every((n, i) => isInt(n) && n >= 0 && (!parts[i].persistent || n === 0))
            && share.reduce((s: number, n: number) => s + n, 0) === c.total) out.crit.parts = [...share] as number[]
        const persistent = sanitizeCritPersistent(c.persistent)
        if (persistent.length) out.crit.persistent = persistent
    }
    if (d.basic === true) out.basic = true
    return out
}

/** `{ heal, damage, type? }` da cura por alvo, ou undefined. */
function sanitizeHeal(v: unknown): NonNullable<TableRoll['targeting']>['heal'] {
    const h = v as Record<string, unknown> | null | undefined
    const ok = (n: unknown): n is number => Number.isInteger(n) && (n as number) >= 0 && (n as number) <= 99999
    if (!h || typeof h !== 'object' || !ok(h.heal) || !ok(h.damage)) return undefined
    return { heal: h.heal, damage: h.damage, ...(h.type === 'vitality' || h.type === 'void' ? { type: h.type } : {}) }
}

export function sanitizeTableRoll(raw: unknown): TableRoll | null {
    if (!raw || typeof raw !== 'object') return null
    const r = raw as Record<string, unknown>
    if (typeof r.id !== 'string' || !/^[a-z0-9-]{1,64}$/.test(r.id)) return null
    if (typeof r.color !== 'string' || !HEX.test(r.color)) return null
    const budget = { left: MAX_ROLL_DICE }
    const out: TableRoll = {
        id: r.id,
        at: typeof r.at === 'number' && Number.isFinite(r.at) ? r.at : 0,
        by: str(r.by, 40),
        color: r.color,
        title: str(r.title, 60),
    }
    if (typeof r.slug === 'string' && /^[a-z0-9-]{1,64}$/.test(r.slug)) out.slug = r.slug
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
        const rays: RollRay[] = []
        for (const ray of r.rays) {
            const item = ray as Record<string, unknown>
            if (!item || typeof item !== 'object') return null
            const check = sanitizeCheck(item.check)
            const damage = sanitizeDamage(item.damage, budget)
            if (!check || !damage) return null
            rays.push({ check, damage })
        }
        out.rays = rays
    }

    // Iniciativa é um teste de d20: sem `check` a marca não tem número para levar.
    if (r.initiative === true && out.check) out.initiative = true
    if (r.targeting !== undefined) {
        const t = r.targeting as Record<string, unknown>
        const ids = Array.isArray(t?.ids) ? t.ids as unknown[] : []
        const rays = out.rays
        // Um raio por índice, cada um num alvo da lista. A lista é o conjunto dos alvos, sem repetição.
        const shots = Array.isArray(t?.shots) ? t.shots as unknown[] : null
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
        out.targeting = { combatId: t.combatId, ids: [...ids] as string[] }
        if (shots) out.targeting.shots = [...shots] as string[]
        if (parts?.length === 1 && typeof t.damageType === 'string' && /^[a-z]{2,24}$/.test(t.damageType)) {
            out.targeting.damageType = t.damageType
        }
        // Tipo canônico por parcela, na ordem das parcelas; '' = não identificado.
        if (parts && Array.isArray(t.types) && t.types.length === parts.length
            && t.types.every(v => v === '' || (typeof v === 'string' && /^[a-z]{2,24}$/.test(v)))) out.targeting.types = [...t.types] as string[]
        if (heal && !shots && !rays) out.targeting.heal = heal
        const covers = Array.isArray(t.covers) ? t.covers as unknown[] : []
        if ((rays || out.check) && covers.length === (shots ?? ids).length && covers.some(c => c !== 0)
            && covers.every(c => c === 0 || c === 1 || c === 2 || c === 4)) out.targeting.covers = [...covers] as Array<0 | 1 | 2 | 4>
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
    const verdict = r.verdict === undefined ? null : sanitizeVerdict(r.verdict)
    if (verdict) out.verdict = verdict

    if (r.free !== undefined) {
        const part = sanitizePart(r.free, budget)
        if (!part) return null
        out.free = part
    }

    if (r.use !== undefined) {
        const u = r.use as Record<string, unknown>
        const text = u && typeof u === 'object' ? str(u.text, 120).trim() : ''
        if (!text) return null
        const desc = typeof (r.use as Record<string, unknown>).desc === 'string' ? str((r.use as Record<string, unknown>).desc, 700).trim() : ''
        const twice = sanitizeTwice(u.twice)
        out.use = { text, ...(desc ? { desc } : {}), ...(twice ? { twice } : {}) }
    }
    if (typeof r.twiceFrom === 'string' && TWICE_ID.test(r.twiceFrom) && (out.check || out.rays)) out.twiceFrom = r.twiceFrom

    if (!out.check && !out.damage && !out.free && !out.rays && !out.use) return null
    return out
}

/** Id curto e legível no Redis: tempo + acaso. */
export const newRollId = (): string =>
    `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`

/** "1d20+15", "2d8+1d6+4" — a fórmula de uma parcela, para leitura. */
export function partFormula(part: Pick<RolledPart, 'dice' | 'flat'>): string {
    const counts = new Map<number, number>()
    for (const d of part.dice) counts.set(d.faces, (counts.get(d.faces) ?? 0) + 1)
    const dice = [...counts].map(([faces, n]) => `${n}d${faces}`).join(' + ')
    if (!part.flat) return dice || '0'
    const sign = part.flat > 0 ? ' + ' : ' − '
    return dice ? `${dice}${sign}${Math.abs(part.flat)}` : String(part.flat)
}

/**
 * A nota do crítico em pedaços: a conta e cada efeito (runa, especialização, persistente). O rótulo da especialização
 * leva o próprio separador ("Especialização · Axe"), então ele volta a colar no grupo.
 */
export function critNoteParts(note: string): { math: string; effects: string[] } {
    const [math = '', ...rest] = note.split(' · ')
    const effects: string[] = []
    for (const bit of rest) {
        const last = effects.length - 1
        // O rótulo vem no idioma de quem rolou.
        if (last >= 0 && /^(Especialização|Specialization)$/.test(effects[last])) effects[last] += ` · ${bit}` // i18n-ok
        else effects.push(bit)
    }
    return { math, effects }
}

/** Acrescenta à CONTA do crítico (veneno, magia do Spellstrike), antes dos efeitos. */
export function addCritMath(note: string, more: string): string {
    const at = note.indexOf(' · ')
    return at < 0 ? note + more : note.slice(0, at) + more + note.slice(at)
}

/** O dano de todos os raios somado, se todos acertarem. */
export const rayTotal = (rays: RollRay[]): number => rays.reduce((n, r) => n + r.damage.total, 0)

/** O mesmo, com todos em acerto crítico (o crítico da magia de ataque dobra cada raio). */
export const rayCritTotal = (rays: RollRay[]): number => rays.reduce((n, r) => n + (r.damage.crit?.total ?? r.damage.total), 0)

/** Os quatro graus de uma salvaguarda básica sobre o dano rolado (½ arredondado para baixo). */
export const basicSaveLine = (total: number): string =>
    tr(
        `Falha ${total} · Sucesso ${Math.floor(total / 2)} · Falha crítica ${2 * total} · Sucesso crítico 0`,
        `Failure ${total} · Success ${Math.floor(total / 2)} · Critical failure ${2 * total} · Critical success 0`,
    )

/** Texto para leitor de tela e para o histórico: "Fortitude: 23 (d20 8 + 15)". */
export function rollSummaryText(r: TableRoll): string {
    const bits: string[] = []
    if (r.check) bits.push(`${r.check.total} (d20 ${r.check.d20} ${r.check.mod >= 0 ? '+' : '−'} ${Math.abs(r.check.mod)})`)
    const only = r.check ? r.verdict?.lines[0] : undefined
    if (r.verdict && !r.rays) bits.push(...r.verdict.lines.map((l) => [
        l.save ? `${l.name}: ${l.save.d20 + l.save.mod} (d20 ${l.save.d20})` : '', verdictText(r.verdict!, l, r), ...(l.effects ?? []),
        ...followUps(l).flatMap((f) => [followUpText(l.name, f), ...(f.effects ?? [])])].filter(Boolean).join(', ')))
    if (r.damage && only?.degree) {
        if (!isMiss(only.degree)) {
            const n = only.degree === 'critSuccess' ? r.damage.crit?.total ?? 2 * r.damage.total : r.damage.total
            bits.push(tr(`dano ${n}`, `damage ${n}`))
        }
    } else if (r.damage) {
        bits.push(tr(`dano ${r.damage.total}${r.damage.crit ? `, crítico ${r.damage.crit.total}` : ''}`, `damage ${r.damage.total}${r.damage.crit ? `, critical ${r.damage.crit.total}` : ''}`))
    }
    if (r.rays) {
        const hits = r.rays.map((ray, i) => r.verdict?.lines[i]?.degree ? verdictText(r.verdict, r.verdict.lines[i], { ...r, check: ray.check })
            + (isMiss(r.verdict.lines[i].degree) ? '' : tr(`, dano ${r.verdict.lines[i].damage ?? ray.damage.total}`, `, damage ${r.verdict.lines[i].damage ?? ray.damage.total}`)) : tr(`raio ${i + 1}: ${ray.check.total} para acertar, dano ${ray.damage.total}`, `ray ${i + 1}: ${ray.check.total} to hit, damage ${ray.damage.total}`))
        bits.push(tr(`${r.rays.length} raios (${hits.join('; ')}); total ${rayTotal(r.rays)}`, `${r.rays.length} rays (${hits.join('; ')}); total ${rayTotal(r.rays)}`))
    }
    if (r.free) bits.push(`${partFormula(r.free)} = ${r.free.total}`)
    if (r.use) bits.push(r.use.text)
    return `${r.by || tr('Alguém', 'Someone')} — ${r.title}: ${bits.join('; ')}`
}
