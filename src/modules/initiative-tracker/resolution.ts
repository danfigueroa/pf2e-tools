import type { SaveOutcome } from './damage'
import type { CombatantView } from './types'

export type Degree = Exclude<SaveOutcome, 'none'>
const degrees: Degree[] = ['critFail', 'fail', 'success', 'critSuccess']

export function armorClass(view: CombatantView) {
    return view.combatant.ac + view.mods.total.ac + (view.shield?.acBonus ?? 0)
}

/** AON 2286. Usar o d20 mantido. Ajustes de habilidades vêm depois do natural. */
export function degreeOfSuccess(d20: number, total: number, dc: number): Degree | null {
    if (![d20, total, dc].every(Number.isSafeInteger) || d20 < 1 || d20 > 20) return null
    const delta = total - dc
    const base = delta >= 10 ? 3 : delta >= 0 ? 2 : delta <= -10 ? 0 : 1
    const shift = d20 === 20 ? 1 : d20 === 1 ? -1 : 0
    return degrees[Math.max(0, Math.min(3, base + shift))]
}

/** Golpe simples. O crítico da ficha já inclui os dados exclusivos do crítico. */
export function strikeDamage(degree: Degree, hit: number, critical = hit * 2) {
    return degree === 'critSuccess' ? critical : degree === 'success' ? hit : 0
}

/** O feed antigo não identifica tipos canônicos. O mestre confere o tipo e a CD. */
export function recentDamage(rolls: readonly import('../../dice/tableRoll').TableRoll[], attack: boolean, now: number) {
    return rolls.flatMap(({ id, at, by, title, check, damage, initiative, rays }) => {
        if (initiative || rays || !damage || damage.total <= 0 || now - at > 600_000 || at > now + 60_000) return []
        if (damage.parts.length !== 1 || damage.parts[0].persistent) return []
        if (attack ? !check || !damage.crit || damage.basic : check || !damage.basic) return []
        return [{ id, at, by, title, check, damage }]
    }).slice(0, 5)
}
