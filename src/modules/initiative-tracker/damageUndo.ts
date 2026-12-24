import type { CombatantView } from './types'
import type { PlannedDamage } from './damagePlan'
import type { BlockResult } from '../character-viewer/shield'

/** A revisão local só pode voltar enquanto a vítima continuar como a deixamos. */
export function damageUndo(view: CombatantView, amount: number, block?: BlockResult | null, heal = 0,
    persistent: PlannedDamage['persistent'] = null) {
    const { current, temp, shield, maxHp, combatant } = view
    const hpAfter = heal ? Math.max(current, Math.min(maxHp, current + heal)) : Math.max(0, current - Math.max(0, amount - temp))
    const tempAfter = Math.max(0, temp - amount)
    return {
        id: combatant.id,
        lost: current - hpAfter,
        absorbed: temp - tempAfter,
        matches(next: CombatantView | undefined) {
            // O máximo sem as condições: o Drenado que veio junto o baixa, e isso não é outra pessoa mexendo.
            if (!next || next.maxHp - (next.maxHpDelta || 0) !== maxHp - (view.maxHpDelta || 0) || next.current !== hpAfter || next.temp !== tempAfter) return false
            if (combatant.kind !== next.combatant.kind || next.combatant.id !== combatant.id) return false
            if (combatant.kind === 'pc' && next.combatant.kind === 'pc' && combatant.slug !== next.combatant.slug) return false
            if (persistent && next.persistent.map(p => p.id).join() !== persistent.after.map(p => p.id).join()) return false
            if (!block) return true
            return next.shield?.hp === block.hpAfter && next.shield.raised === !block.broke
                && next.shield.stats.name === shield?.stats.name
                && (view.blockReaction === 'shield' ? next.blockReaction !== 'shield' : next.blockReaction === 'none')
        },
        restore() {
            if (block && shield) view.restoreShield({ hp: shield.hp, raised: shield.raised })
            if (persistent) view.setPersistent(persistent.before)
            if (current !== hpAfter || temp !== tempAfter) view.setVitals(current, temp)
        },
    }
}
