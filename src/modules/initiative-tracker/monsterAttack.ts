import type { TableRoll } from '../../dice/tableRoll'
import { tr } from '../../i18n'
import type { ScaledStrike } from '../monster-scaler/types'
import { parseFormula, rollFormulaDetailed, rollMemorial } from './dice'
import { DAMAGE_TYPES, damageTypeLabel, type DamageType } from './defenses'
import type { Degree } from './resolution'
import type { MonsterCast } from './monsterCast'
import { OUTCOME_LABELS } from './damage'
import { HP_COLOR } from '../../theme'

export type DamageProposal = Pick<TableRoll, 'id' | 'by' | 'title' | 'sub' | 'damage' | 'check' | 'targeting'>
    & { damageType?: DamageType }

export interface MonsterActions {
    targets: { id: string; name: string }[]
    attack: (target: string, strike: ScaledStrike) => void
    cast: (targets: string[], cast: MonsterCast) => void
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
            total, parts: [{ label: formula + ' · ' + rollMemorial(damage), total, flat: damage.flat,
                dice: damage.rolls.map(value => ({ faces: parseFormula(formula)!.faces, value })) }],
        },
    }
}

const ATTACK_DEGREE: Record<Degree, string> = {
    critSuccess: tr('acerto crítico', 'critical hit'), success: tr('acerto', 'hit'), fail: tr('erro', 'miss'), critFail: tr('erro crítico', 'critical miss'),
}

/**
 * O ataque, a magia ou a habilidade de monstro já aplicada, como a mesa o vê no feed: bônus, dados, alvo, grau e dano aplicado (decisão da mesa:
 * o bônus pode aparecer). Sem `targeting` nem `slug`: não vira ação de combate nem conta para personagem.
 */
export function monsterFeedRoll(proposal: DamageProposal, lines: Array<{ name: string; degree?: Degree; damage: number }>): TableRoll {
    // Na salvaguarda o grau é o de quem se defende: "sucesso crítico", nunca "acerto crítico".
    const degree = (d: Degree) => proposal.check ? ATTACK_DEGREE[d] : OUTCOME_LABELS[d].toLowerCase()
    const note = '→ ' + lines.map(l => `${l.name}${l.degree ? ` (${degree(l.degree)})` : ''}: ${l.damage}`).join(' · ')
    return {
        id: proposal.id, at: Date.now(), by: proposal.by.slice(0, 40), color: HP_COLOR, title: proposal.title.slice(0, 60),
        note: note.slice(0, 300),
        ...(proposal.check ? { check: proposal.check } : {}),
        // No feed, o rótulo é a fórmula e o tipo: os dados já aparecem como dados (o memorial é da prévia do mestre).
        ...(proposal.damage ? { damage: { ...proposal.damage, parts: proposal.damage.parts.map(p => ({
            ...p, label: [p.label.split(' · ')[0], proposal.damageType && damageTypeLabel(proposal.damageType)].filter(Boolean).join(' '),
        })) } } : {}),
    }
}
