import type { Targeting } from '../../dice/targeting'
import type { Combatant } from './types'

export type HealAction = 'heal' | 'damage' | 'none'

/**
 * O que a cura faz com cada alvo pelos traços (Player Core pg. 335/334): vitalidade cura vivo e fere morto-vivo; vazio, o
 * contrário; construto não é nenhum dos dois. Personagem conta como vivo: a ficha não diz se é morto-vivo, e o mestre troca.
 */
export function healDefault(c: Combatant, heal: NonNullable<Targeting['heal']>): HealAction {
    if (!heal.type) return 'heal'
    const traits = c.kind === 'npc' ? (c.traits ?? []).map(t => t.toLowerCase()) : []
    if (traits.includes('construct') && !traits.includes('undead')) return 'none'
    const cured = traits.includes('undead') === (heal.type === 'void')
    return cured ? 'heal' : heal.damage > 0 ? 'damage' : 'none'
}
