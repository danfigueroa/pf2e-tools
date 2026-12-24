import type { CritPersistent, TableRoll } from '../../dice/tableRoll'
import type { Defense } from '../../dice/verdict'
import { tr } from '../../i18n'
import { BLOCKABLE_TYPES } from '../character-viewer/shield'
import { computeDamage, scaleParts } from './damage'
import type { DamageEntry } from './damagePlan'
import { canonicalDamageType, type DamagePart } from './defenses'
import { healDefault } from './healTargets'
import { critPersistentFor } from './persistentDamage'
import { armorClass, autoHit, degreeOfSuccess, immediateParts, strikeDamage, type Degree } from './resolution'
import { adjustSaveDegree, defenderUpgrades, type SaveDegree } from './saveUpgrades'
import type { CombatantView } from './types'

// Aplicação automática (etapa 7): resolve, mostra e aplica (decisão do usuário: a mesa anda, e o mestre desfaz se preciso).
// Só devolve um motivo, e deixa para a revisão, quando falta um número sem o qual não há resultado (CA, bônus de
// salvaguarda) ou quando a escolha é mesmo de alguém (Bloqueio com Escudo, `targeting.review`).
// AON 2286 (graus), 2301 (dano), Shield Block (Feats 5212: reação a dano físico de ataque).

/** CD do teste simples para atingir o alvo (Player Core pg. 434): 5 ocultado; 11 escondido, não detectado ou invisível. */
export function flatDc(view: Pick<CombatantView, 'conditions'>): number | null {
    const has = (id: string) => (view.conditions[id] ?? 0) > 0
    return has('hidden') || has('undetected') || has('invisible') ? 11 : has('concealed') ? 5 : null
}

export interface AutoLine {
    id: string; name: string; degree?: Degree; final: number
    /** PV devolvidos (Heal). */
    healed?: number
    /** O teste simples que veio antes do ataque. */
    flat?: { d20: number; dc: number }
    /** O que o mestre pode querer conferir, sem segurar o resultado. */
    note?: string
    /** O dano que entrou, por tipo, antes das defesas (Flurry of Blows). */
    parts?: DamagePart[]
}
export type AutoResult =
    | { ok: true; entries: DamageEntry[]; lines: AutoLine[] }
    | { ok: false; reason: string; block?: { id: string; damage: number } }

/** A decisão de Bloqueio com Escudo de cada personagem (pedida ao dono da ficha). */
export type BlockDecisions = ReadonlyMap<string, 'block' | 'take'>

export interface AutoOptions {
    /** O d20 do teste simples de cada alvo. Sem ele, alvo ocultado fica com o mestre. */
    flat?: (id: string) => number
    /** Dano que o Golpe anterior do mesmo Flurry causou neste alvo: os dois somam antes das defesas (Player Core). */
    prior?: readonly DamagePart[]
}

const fail = (reason: string): AutoResult => ({ ok: false, reason })

const canonical = (type: string | undefined) => canonicalDamageType(type ?? '') ?? 'untyped'

/** O dano por tipo. Tipo que a ficha não disse conta como sem tipo: só as defesas contra "tudo" valem, e a rolagem segue. */
function damageParts(roll: TableRoll): DamagePart[] {
    const total = roll.damage!.total
    const parts = immediateParts(roll)
    return new Set(parts.map((p) => p.type)).size > 1 ? parts : [{ type: canonical(parts[0]?.type ?? roll.targeting?.damageType), amount: total }]
}

/** O crítico repartido pelas parcelas que a ficha mandou, ou null (ficha antiga: só o total). */
function critByType(roll: TableRoll): DamagePart[] | null {
    const share = roll.damage?.crit?.parts
    const types = roll.targeting?.types
    if (!share || !types || share.length !== types.length) return null
    return share.flatMap((amount, i) => (roll.damage!.parts[i].persistent ? [] : [{ type: canonical(types[i]), amount }]))
}

/** O persistente das parcelas da rolagem, já na medida do grau: dobro no crítico, metade no sucesso da salvaguarda básica. */
function rolledPersistent(roll: TableRoll, scale: 0.5 | 1 | 2): CritPersistent[] {
    return roll.damage!.parts.flatMap((p, i) => {
        const type = roll.targeting?.types?.[i]
        if (!p.persistent || !type || new Set(p.dice.map((d) => d.faces)).size > 1) return []
        const dice = p.dice.length ? `${p.dice.length}d${p.dice[0].faces}` : ''
        const formula = `${dice}${p.flat ? (dice && p.flat > 0 ? '+' : '') + p.flat : ''}`
        return formula ? [{ formula: scale === 1 ? formula : `${scale === 2 ? '2' : '½'} × (${formula})`, type, source: roll.title.slice(0, 60) }] : []
    })
}

/** Quanto entra no alvo depois das defesas; com `prior`, só o que ESTE Golpe acrescenta à soma dos dois. */
function finalDamage(parts: readonly DamagePart[], view: CombatantView, prior: readonly DamagePart[] = [], blockHardness?: number): number {
    const of = (list: readonly DamagePart[], hardness?: number) => computeDamage({ amount: list.reduce((n, p) => n + p.amount, 0), type: list[0]?.type ?? 'untyped',
        parts: list, outcome: 'none', ...(hardness === undefined ? {} : { blockHardness: hardness }) }, view.defense).final
    return prior.length ? Math.max(0, of([...prior, ...parts], blockHardness) - of(prior)) : of(parts, blockHardness)
}

/**
 * Por que um personagem a 0 PV não se resolve sozinho, ou null. O dano nele mexe em Morrendo, que é do mestre: só quem oferece
 * esse passo (`down`, a rolagem de monstro na Iniciativa) segue. CA e Reflexos levam −4 de Inconsciente (Player Core pg. 446):
 * sem a condição marcada, o grau sairia errado.
 */
export function downReason(view: CombatantView, against: 'ac' | 'fortitude' | 'reflex' | 'will', down: boolean): string | null {
    if (view.current > 0 || view.combatant.kind !== 'pc') return null
    if (!down) return tr('alvo já caído', 'target already down')
    if ((against === 'ac' || against === 'reflex') && !view.conditions.dying && !view.conditions.unconscious) {
        return tr(`${view.combatant.name} está a 0 PV sem Morrendo nem Inconsciente marcado (−4 na CA e em Reflexos)`,
            `${view.combatant.name} is at 0 HP without Dying or Unconscious marked (−4 to AC and Reflex)`)
    }
    return null
}

/**
 * O grau do ataque contra a CA de agora. Alvo ocultado: com o d20 do teste simples (`flat`), reprovado é erro; sem ele, undefined.
 * Imune a acertos críticos (AON): o crítico vira acerto comum.
 */
export function attackDegree(roll: Pick<TableRoll, 'check' | 'targeting'>, view: CombatantView, flat?: number): Degree | undefined {
    const dc = flatDc(view)
    if (!roll.check || !(view.combatant.ac > 0) || (dc && flat === undefined)) return undefined
    if (dc && flat! < dc) return 'fail'
    const degree = degreeOfSuccess(roll.check.d20, roll.check.total, armorClass(view, roll.targeting?.covers?.[0], roll.targeting?.offGuard?.[0])) ?? undefined
    return degree === 'critSuccess' && view.combatant.immunities?.some((i) => /critical hits?/i.test(i)) ? 'success' : degree
}

export function autoResolve(roll: TableRoll, views: ReadonlyMap<string, CombatantView>, combatId: string | null,
    decisions: BlockDecisions = new Map(), down = false, { flat, prior }: AutoOptions = {}): AutoResult {
    const t = roll.targeting
    const damage = roll.damage
    if (!t || !damage || t.combatId !== combatId) return fail(tr('fora deste combate', 'outside this combat'))
    if (t.heal) return fail(tr('cura vai por alvo', 'healing goes per target'))
    if (roll.rays) return fail(tr('raios vão por impacto', 'rays go per hit'))
    if (damage.basic || t.save) return fail(tr('salvaguarda dos alvos', 'targets roll saves'))
    const targets = t.ids.map((id) => views.get(id))
    if (!targets.length || targets.some((v) => !v)) return fail(tr('alvo fora do encontro', 'target not in the encounter'))
    if (roll.check ? t.ids.length !== 1 : !autoHit(roll)) return fail(tr('sem teste conhecido', 'no known check'))
    const hit = damageParts(roll)
    const lines: AutoLine[] = []
    const entries: DamageEntry[] = []
    for (const view of targets as CombatantView[]) {
        const { id, name, kind } = view.combatant
        const dc = flatDc(view)
        const die = dc ? flat?.(id) : undefined
        if (dc && die === undefined) return fail(tr('teste simples pendente', 'flat check pending'))
        const line: AutoLine = { id, name, final: 0, ...(dc ? { flat: { d20: die!, dc } } : {}) }
        if (roll.check) {
            if (!(view.combatant.ac > 0)) return fail(tr('CA desconhecida', 'unknown AC'))
            line.degree = attackDegree(roll, view, die)
            if (!line.degree) return fail(tr('d20 inválido', 'invalid d20'))
        } else if (dc && die! < dc) line.degree = 'fail'
        // Errou: não importa o tipo do dano, o escudo nem a escolha que faltava.
        if (line.degree === 'fail' || line.degree === 'critFail') { lines.push(line); continue }
        if (t.review) return fail(tr('o mestre decide por alvo', 'the GM decides per target'))
        // Monstro caído: a rolagem vale, e não há PV a tirar.
        const fallen = downReason(view, roll.check ? 'ac' : 'fortitude', down)
        if (fallen) return fail(fallen)
        const crit = line.degree === 'critSuccess'
        const amount = crit ? strikeDamage('critSuccess', damage.total, damage.crit?.total) : damage.total
        const parts = (crit && hit.length > 1 && critByType(roll)) || (hit.length > 1 ? scaleParts(hit, amount) : [{ ...hit[0], amount }])
        const lasting = critPersistentFor(crit ? damage.crit?.persistent ?? rolledPersistent(roll, 2) : rolledPersistent(roll, 1), view)
        const full = finalDamage(parts, view, prior)
        // Bloquear é reação do dono da ficha. Monstro não bloqueia sozinho: o mestre desfaz e bloqueia se quiser.
        if (roll.check && kind === 'pc' && full > 0 && view.current > 0 && view.shield?.canBlock && view.blockReaction !== 'none'
            && parts.some((p) => BLOCKABLE_TYPES.has(p.type))) {
            const decision = decisions.get(id)
            if (!decision) return { ok: false, reason: tr('aguardando Bloqueio com Escudo', 'waiting for Shield Block'), block: { id, damage: full } }
            if (decision === 'block') {
                const final = finalDamage(parts, view, prior, view.shield.stats.hardness)
                lines.push({ ...line, final, parts })
                entries.push({ view, amount: final, blockFrom: full, ...(lasting.length ? { persistent: lasting } : {}) })
                continue
            }
        }
        lines.push({ ...line, final: full, parts })
        if (full > 0 && (view.current > 0 || kind === 'pc')) entries.push({ view, amount: full, ...(lasting.length ? { persistent: lasting } : {}) })
    }
    return { ok: true, entries, lines }
}

/** O d20 e o bônus de um defensor: o do jogador vem do servidor; o do monstro, o mestre rolou na chegada. */
export type SaveAnswer = { die: number; bonus: number }

export type SaveResult = AutoResult | { ok: false; waiting: true; reason: string }

/** A salvaguarda básica que a rolagem pede, ou null se não é uma que o automático conheça. */
export function basicSave(roll: TableRoll) {
    const t = roll.targeting
    if (!t?.save || !t.dc || t.review || !roll.damage?.basic || roll.check || roll.rays || t.shots) return null
    return { key: t.save, dc: t.dc }
}

/** Bônus de salvaguarda do alvo agora, com as condições (sem ele, o encontro é antigo: revisão). */
export function npcSaveBonus(view: CombatantView, key: 'fortitude' | 'reflex' | 'will'): number | null {
    const base = view.combatant.saves?.[key]
    return typeof base === 'number' ? base + view.mods.total[key] : null
}

/** O mesmo com a Percepção: a CD que uma perícia enfrenta é 10 mais isto (Player Core pg. 226). */
export const defenseBonus = (view: CombatantView, key: Defense): number | null => key !== 'perception' ? npcSaveBonus(view, key)
    : typeof view.combatant.perception === 'number' ? view.combatant.perception + view.mods.total.perception : null

/**
 * O grau da salvaguarda de um alvo com o d20 dado, já com Evasion, Mythic Resilience e incapacitation (`incap`: o nível a
 * partir do qual o alvo fica um grau melhor). `null` = falta o bônus.
 */
export const saveDegree = (...args: Parameters<typeof saveResult>): Degree | null => saveResult(...args)?.degree ?? null

/** O mesmo, com as características que cortam o dano da falha pela metade (`half`). */
export function saveResult(view: CombatantView, key: 'fortitude' | 'reflex' | 'will', dc: number, d20: number, incap?: number): SaveDegree | null {
    const bonus = npcSaveBonus(view, key)
    const rolled = bonus === null ? null : degreeOfSuccess(d20, d20 + bonus, dc)
    if (!rolled) return null
    return adjustSaveDegree(rolled, key, defenderUpgrades(view.combatant), view.combatant.kind === 'pc',
        incap !== undefined && view.combatant.level > incap)
}

/**
 * Salvaguarda básica em área (AON 2297): um dano para todos, cada alvo com o próprio grau, Evasion e afins
 * incluídos. Espera enquanto falta resposta de jogador; qualquer outra dúvida vai para a revisão. Cadeia: na ordem dos
 * saltos, para no primeiro sucesso crítico, sem esperar nem ferir quem viria depois.
 */
export function autoResolveSave(roll: TableRoll, views: ReadonlyMap<string, CombatantView>, combatId: string | null,
    answers: ReadonlyMap<string, SaveAnswer>, down = false): SaveResult {
    const save = basicSave(roll)
    const t = roll.targeting
    if (!save || !t || !roll.damage) return fail(tr('salvaguarda não básica', 'not a basic save'))
    if (t.combatId !== combatId) return fail(tr('fora deste combate', 'outside this combat'))
    const parts = damageParts(roll)
    const lines: AutoLine[] = []
    const entries: DamageEntry[] = []
    for (const id of t.ids) {
        const view = views.get(id)
        if (!view) return fail(tr('alvo fora do encontro', 'target not in the encounter'))
        const fallen = downReason(view, save.key, down)
        if (fallen) return fail(fallen)
        const answer = answers.get(id)
        if (!answer) return { ok: false, waiting: true, reason: tr('aguardando salvaguarda', 'waiting for a save') }
        const rolled = degreeOfSuccess(answer.die, answer.die + answer.bonus, save.dc)
        if (!rolled) return fail(tr('d20 inválido', 'invalid d20'))
        const adjusted = adjustSaveDegree(rolled, save.key, defenderUpgrades(view.combatant), view.combatant.kind === 'pc')
        const outcome = adjusted.half ? 'success' : adjusted.degree
        const final = computeDamage({ amount: roll.damage.total, type: parts[0].type, parts, outcome }, view.defense).final
        const lasting = outcome === 'critSuccess' ? [] : critPersistentFor(rolledPersistent(roll, outcome === 'critFail' ? 2 : outcome === 'fail' ? 1 : 0.5), view)
        lines.push({ id: view.combatant.id, name: view.combatant.name, degree: adjusted.degree, final, ...reviewNote(adjusted) })
        if (final > 0 && (view.current > 0 || view.combatant.kind === 'pc')) entries.push({ view, amount: final, ...(lasting.length ? { persistent: lasting } : {}) })
        if (t.chain && adjusted.degree === 'critSuccess') break
    }
    return { ok: true, entries, lines }
}

/** O que mudou o dano, ou o que talvez mude e o app não sabe se vale aqui. Lista ausente (encontro antigo) não vira aviso. */
const reviewNote = ({ half, feature, review }: ReturnType<typeof adjustSaveDegree>): Pick<AutoLine, 'note'> =>
    half ? { note: tr(`${feature}: metade do dano`, `${feature}: half damage`) }
        : review && review !== 'features' ? { note: tr(`confira ${review}`, `check ${review}`) } : {}

/**
 * Heal, Harm, Lay on Hands: cada alvo escolhido é curado, ferido (Fortitude básica) ou ignorado pelos traços dele
 * (`healDefault`). Quem conjura já escolheu os alvos, então a cura vale na hora.
 */
export function autoResolveHeal(roll: TableRoll, views: ReadonlyMap<string, CombatantView>, combatId: string | null,
    answers: ReadonlyMap<string, SaveAnswer>): AutoResult {
    const t = roll.targeting
    if (!t?.heal || t.combatId !== combatId) return fail(tr('fora deste combate', 'outside this combat'))
    const lines: AutoLine[] = []
    const entries: DamageEntry[] = []
    for (const id of t.ids) {
        const view = views.get(id)
        if (!view) return fail(tr('alvo fora do encontro', 'target not in the encounter'))
        const { name } = view.combatant
        const action = healDefault(view.combatant, t.heal)
        if (action === 'none') { lines.push({ id, name, final: 0 }); continue }
        if (action === 'heal') {
            const healed = Math.max(0, Math.min(t.heal.heal, view.maxHp - view.current))
            lines.push({ id, name, final: 0, healed })
            if (healed) entries.push({ view, amount: 0, heal: healed })
            continue
        }
        const fallen = downReason(view, 'fortitude', false)
        if (fallen) return fail(fallen)
        const answer = answers.get(id)
        const rolled = answer && t.dc ? degreeOfSuccess(answer.die, answer.die + answer.bonus, t.dc) : null
        if (!rolled) return fail(tr('salvaguarda desconhecida', 'unknown save'))
        const adjusted = adjustSaveDegree(rolled, 'fortitude', defenderUpgrades(view.combatant), view.combatant.kind === 'pc')
        const final = computeDamage({ amount: t.heal.damage, type: t.heal.type ?? 'untyped', outcome: adjusted.half ? 'success' : adjusted.degree }, view.defense).final
        lines.push({ id, name, degree: adjusted.degree, final, ...reviewNote(adjusted) })
        if (final > 0 && (view.current > 0 || view.combatant.kind === 'pc')) entries.push({ view, amount: final })
    }
    return { ok: true, entries, lines }
}
