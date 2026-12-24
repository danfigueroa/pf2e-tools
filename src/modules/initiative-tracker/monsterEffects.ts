// O que uma rolagem de monstro deixa em cada alvo além do dano básico: dano por grau, persistente e condições com prazo.
// Só conta; quem grava e publica é a Iniciativa.
import type { RolledPart, TableRoll } from '../../dice/tableRoll'
import { attackDegree, defenseBonus, downReason, npcSaveBonus, saveResult } from './autoApply'
import { computeDamage } from './damage'
import type { DamageEntry } from './damagePlan'
import { damageTypeLabel, isImmune, type DamagePart } from './defenses'
import { parseFormula, rollFormulaDetailed } from './dice'
import type { MonsterAfter, MonsterEffect, MonsterLine } from './monsterAttack'
import { conditionLabel, type DamagePiece, type Outcome, type Outcomes } from './monsterOutcomes'
import type { AfflictionState } from './afflictions'
import { critPersistentFor } from './persistentDamage'
import { degreeOfSuccess, type Degree } from './resolution'
import { timerFor, type ConditionTimer } from './timers'
import type { CombatantView } from './types'
import { tr } from '../../i18n'

/** O que vale para este grau. No ataque, só o acerto e o crítico. */
export const outcomeOf = (after: MonsterAfter | undefined, attack: boolean, degree: Degree | undefined): Outcome | undefined =>
    !after || !degree ? undefined
        : attack ? (degree === 'critSuccess' ? after.crit ?? after.hit : degree === 'success' ? after.hit : undefined) : after.save?.[degree]

/** "for 1d4 rounds": rolado uma vez por uso, antes de a mesa ler o prazo. */
const settle = (o: Outcome): Outcome => ({
    ...o, conditions: o.conditions.map(c => typeof c.lasts?.turns !== 'string' ? c
        : { ...c, lasts: { ...c.lasts, turns: rollFormulaDetailed(c.lasts.turns)?.total ?? 1 } }),
})
export const settleOutcomes = (all: Outcomes): Outcomes => {
    // O mesmo efeito em dois graus ("As failure") sai com o mesmo prazo.
    const turns = new Map<string, number>()
    const one = (o: Outcome): Outcome => ({ ...o, conditions: o.conditions.map(c => {
        const key = c.lasts?.turns
        if (typeof key !== 'string') return c
        if (!turns.has(key)) turns.set(key, rollFormulaDetailed(key)?.total ?? 1)
        return { ...c, lasts: { ...c.lasts!, turns: turns.get(key)! } }
    }) })
    const out: Outcomes = { ...all }
    for (const d of ['critSuccess', 'success', 'fail', 'critFail'] as const) if (all[d]) out[d] = one(all[d]!)
    return out
}
export const settleAfter = (after: MonsterAfter): MonsterAfter => ({
    ...(after.hit ? { hit: settle(after.hit) } : {}), ...(after.crit ? { crit: settle(after.crit) } : {}), ...(after.save ? { save: settleOutcomes(after.save) } : {}),
})

// --- Condições -----------------------------------------------------------------

/** Outros nomes da mesma imunidade nas fichas. */
const ALSO: Record<string, string[]> = { 'off-guard': ['flat-footed'], frightened: ['fear', 'fear effects'], unconscious: ['sleep'] }
export const resists = (view: CombatantView, id: string) => {
    const immune = [...view.combatant.immunities, ...view.defense.immunities].map(i => i.trim().toLowerCase())
    return [id, ...(ALSO[id] ?? [])].some(name => immune.includes(name))
}

export interface PlannedCondition {
    id: string
    value: number
    timer: ConditionTimer | null
    before: { value: number; rounds: number | null; timer: ConditionTimer | null }
}

/**
 * As condições que pegam neste alvo agora: sem as que ele ignora e sem trocar uma pior ou mais longa. `stored` = as
 * marcadas (as derivadas, como as do Inconsciente, estão em `view.conditions`).
 */
export function planConditions(view: CombatantView, stored: Record<string, number>, outcome: Outcome | undefined, source: string, activeId: string | null): PlannedCondition[] {
    const { combatant } = view
    if (!outcome || combatant.kind === 'npc' && view.current <= 0) return []
    return outcome.conditions.flatMap((c): PlannedCondition[] => {
        const now = stored[c.id] ?? 0
        if (resists(view, c.id) || (view.conditions[c.id] ?? 0) > c.value) return []
        const timer = c.lasts ? timerFor(c.lasts, source, combatant.id, activeId) : null
        const before = { value: now, rounds: combatant.durations[c.id] ?? null, timer: combatant.timers?.[c.id] ?? null }
        if (now === c.value) {
            const left = before.timer?.left ?? before.rounds
            // Já tem igual: sem prazo, ou com prazo maior, fica como está.
            if (left === null || timer && timer.left <= left) return []
        }
        return [{ id: c.id, value: c.value, timer, before }]
    })
}

/** O que a mesa lê na linha do alvo: "Surdo (1 minuto)", "2d6 sangramento persistente". */
export function effectLabels(view: CombatantView, outcome: Outcome | undefined): string[] {
    if (!outcome || view.combatant.kind === 'npc' && view.current <= 0) return []
    return [
        ...critPersistentFor(outcome.persistent, view).map(p => tr(`${p.formula} ${damageTypeLabel(p.type).toLowerCase()} persistente`, `${p.formula} persistent ${damageTypeLabel(p.type).toLowerCase()}`)),
        ...outcome.conditions.filter(c => !resists(view, c.id)).map(conditionLabel),
    ]
}

// --- Dano por grau ---------------------------------------------------------------

export interface RolledPieces { total: number; parts: RolledPart[]; amounts: DamagePart[]; types: string[] }

/** `null` = alguma fórmula não se lê. */
export function rollPieces(list: readonly DamagePiece[]): RolledPieces | null {
    const rolls = list.map(p => ({ ...p, faces: parseFormula(p.formula)?.faces ?? 0, roll: rollFormulaDetailed(p.formula) }))
    if (!rolls.length || rolls.some(r => !r.roll)) return null
    return {
        total: rolls.reduce((n, r) => n + r.roll!.total, 0),
        parts: rolls.map(r => ({ label: `${r.formula} ${damageTypeLabel(r.type).toLowerCase()}`, total: r.roll!.total, flat: r.roll!.flat,
            dice: r.roll!.rolls.map(value => ({ faces: r.faces, value })) })),
        amounts: rolls.map(r => ({ type: r.type, amount: r.roll!.total })),
        types: rolls.map(r => r.type),
    }
}

const TIMES = { 0.5: 'success', 1: 'fail', 2: 'critFail' } as const

export interface ResolvedEffect {
    /** Um cartão por rolagem de dano (2d8 no sucesso, 4d8 na falha); sem dano, um só. */
    cards: Array<{ lines: MonsterLine[]; damage?: RolledPieces }>
    entries: DamageEntry[]
    outcomes: Array<{ id: string; degree?: Degree; outcome?: Outcome }>
    check?: TableRoll['check']
    /** Aflição ainda no tempo de início: o mestre põe quando ele passar. */
    later?: Array<{ id: string; affliction: AfflictionState }>
}

/** PV atuais que o Drenado novo leva: nível (mínimo 1) × o que subiu. */
export function drainedLoss(view: CombatantView, outcome: Outcome): number {
    const next = outcome.conditions.find((c) => c.id === 'drained')?.value ?? 0
    if (!next || resists(view, 'drained')) return 0
    return Math.min(view.current, Math.max(1, view.combatant.level) * Math.max(0, next - (view.conditions.drained ?? 0)))
}

/**
 * Morrendo do personagem que este dano derruba ou atinge já caído, ou null (Player Core pg. 410–411): quem cai fica com 1, ou 2 no
 * crítico do atacante ou na própria falha crítica, mais Ferido; quem já está Morrendo sobe 1 ou 2, sem Ferido. É sugestão: quem
 * marca é o mestre (dano não letal não dá Morrendo).
 */
export function dyingFrom(view: CombatantView, damage: number, critical: boolean): number | null {
    if (view.combatant.kind !== 'pc' || damage <= 0 || view.current + view.temp > damage) return null
    const { dying = 0, wounded = 0 } = view.conditions
    return Math.min(4, (critical ? 2 : 1) + (dying || wounded))
}

/** Drink Blood neste alvo: já Drenado, sobe 1 e não cura quem bebeu. Os PV do monstro nunca vão no texto, que é público. */
export function feedOn(effect: MonsterEffect, view: CombatantView | undefined): MonsterEffect {
    if (!effect.feed || !view) return effect
    const had = view.conditions.drained ?? 0
    const outcome: Outcome = { conditions: [{ id: 'drained', value: had ? had + 1 : effect.feed.drained }] }
    const text = [effect.sure ? `${conditionLabel(outcome.conditions[0])}.` : '',
        had ? tr('A vítima já estava Drenada: quem bebeu não recupera PV.', 'The victim was already drained: the drinker regains no HP.') : tr('Quem bebeu recupera PV.', 'The drinker regains HP.')].filter(Boolean).join(' ')
    return { ...effect, outcomes: { critSuccess: outcome, success: outcome }, texts: { critSuccess: text, success: text }, feed: { ...effect.feed, heal: had ? 0 : effect.feed.heal } }
}

/** Rola a salvaguarda de cada alvo e o dano que os graus pedem. `die` é injetado (testes). */
export function resolveEffect(effect: MonsterEffect, views: readonly CombatantView[], die: () => number): ResolvedEffect {
    const { save, check: skill } = effect
    let check: TableRoll['check']
    const rolled = new Map<string, RolledPieces | null>()
    const cards = new Map<string, { lines: MonsterLine[]; damage?: RolledPieces }>()
    const plain: MonsterLine[] = []
    const entries: DamageEntry[] = []
    const outcomes: ResolvedEffect['outcomes'] = []
    for (const view of views) {
        const { combatant } = view
        const d20 = die()
        if (effect.attack !== undefined) check ??= { d20, mod: effect.attack, total: d20 + effect.attack, parts: [], mythic: false }
        else if (skill) check ??= { d20, mod: skill.mod, total: d20 + skill.mod, parts: skill.parts, mythic: false }
        const foe = skill ? defenseBonus(view, skill.defense) : null
        const saved = save && !check ? saveResult(view, save.key, save.dc, d20, effect.incap) : null
        const degree = effect.sure ? 'success' : skill ? foe === null ? undefined : degreeOfSuccess(check!.d20, check!.total, 10 + foe) ?? undefined
            : check ? attackDegree({ check, targeting: { combatId: '', ids: [combatant.id], ...(effect.offGuard ? { offGuard: [true] } : {}) } }, view) : saved?.degree
        const bonus = save && !check ? npcSaveBonus(view, save.key) : null
        const outcome = degree && effect.outcomes?.[degree]
        const line: MonsterLine = {
            name: combatant.name, ...(degree ? { degree } : {}),
            ...(degree && bonus !== null ? { save: { d20, mod: bonus } } : {}),
        }
        const labels = effectLabels(view, outcome)
        if (labels.length) line.effects = labels
        outcomes.push({ id: combatant.id, degree, outcome })
        const hurt = outcome?.damage
        const key = hurt ? hurt.parts.map(p => `${p.formula} ${p.type}`).join('+') : ''
        if (hurt && !rolled.has(key)) rolled.set(key, rollPieces(hurt.parts))
        const damage = hurt && rolled.get(key)
        if (!damage || downReason(view, save && !check ? save.key : effect.attack !== undefined ? 'ac' : 'fortitude', true)) { plain.push(line); continue }
        const final = computeDamage({ amount: damage.total, type: damage.types[0], parts: damage.amounts, outcome: TIMES[saved?.half && hurt.times === 1 ? 0.5 : hurt.times] }, view.defense).final
        line.damage = final
        const lasting = critPersistentFor(outcome.persistent, view)
        if (final > 0 && (view.current > 0 || combatant.kind === 'pc')) entries.push({ view, amount: final, ...(lasting.length ? { persistent: lasting } : {}) })
        const card = cards.get(key) ?? { lines: [], damage }
        card.lines.push(line)
        cards.set(key, card)
    }
    const list = [...cards.values()]
    if (!list.length) list.push({ lines: plain })
    else list[0].lines.push(...plain)
    return { cards: list, entries, outcomes, ...(check ? { check } : {}) }
}

/** O persistente que vem sem dano nenhum ("takes 2d6 persistent fire damage"): o plano do dano só o põe junto de PV perdido. */
export const loosePersistent = (view: CombatantView, outcome: Outcome | undefined) =>
    outcome?.persistent && !outcome.damage && (view.combatant.kind === 'pc' || view.current > 0)
        ? critPersistentFor(outcome.persistent, view).filter(p => !isImmune(view.defense.immunities, p.type)) : []
