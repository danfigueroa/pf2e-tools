import type { TableRoll } from '../../dice/tableRoll'
import { tr } from '../../i18n'
import type { ScaledStrike } from '../monster-scaler/types'
import { rollFormulaDetailed, rollMemorial } from './dice'
import { DAMAGE_TYPES, type DamageType } from './defenses'

export type DamageProposal = Pick<TableRoll, 'id' | 'by' | 'title' | 'sub' | 'damage' | 'check' | 'targeting'>
    & { damageType?: DamageType }

export interface MonsterActions {
    targets: { id: string; name: string }[]
    attack: (target: string, strike: ScaledStrike) => void
}

/** Prévia privada do GM. O bônus publicado nunca vai ao feed da mesa. */
export function monsterAttack(combatId: string, by: string, target: string, strike: ScaledStrike): DamageProposal | null {
    const formula = strike.damageFormula
    const type = DAMAGE_TYPES.find(t => t === strike.damage?.type)
    if (!formula || !type || strike.damage?.riders) return null
    const damage = rollFormulaDetailed(formula)
    if (!damage) return null
    const d20 = 1 + Math.floor(Math.random() * 20)
    const total = Math.max(1, damage.total)
    return {
        id: crypto.randomUUID(), by, title: strike.name, damageType: type,
        sub: tr('Confira o bônus publicado, as condições, a penalidade por ataques múltiplos e o crítico.',
            'Check the published modifier, conditions, multiple attack penalty and critical damage.'),
        targeting: { combatId, ids: [target] },
        check: { d20, mod: strike.bonus, total: d20 + strike.bonus, parts: [], mythic: false },
        damage: {
            total, parts: [{ label: formula + ' · ' + rollMemorial(damage), total, flat: total, dice: [] }],
        },
    }
}
