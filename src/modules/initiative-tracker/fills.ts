import { parseCharacterJson } from '../../pathbuilder/types'
import type { AonCreature } from '../../services/creatures'
import { npcFromCreature, pcFromBuild } from './importCharacter'
import type { Combatant, NpcCombatant, PcCombatant } from './types'

/** Bárbaro sem a Fúria, ou com a de antes de o app reconhecer o instinto (do 9º nível em diante há resistência). */
const lacksRage = (c: PcCombatant): boolean => /^b[aá]rbar/i.test(c.klass ?? '')
    && (!c.rage || (!c.rage.titan && c.level >= 9 && !Object.keys(c.rage.resist).length))

/** Encontro montado antes de o app guardar as salvaguardas (ou de ler a Mythic Resilience): os números vêm da fonte de novo. */
export const needsFill = (c: Combatant): boolean => c.kind === 'pc'
    ? !c.saves || !c.saveFeatures || lacksRage(c)
    : !!c.aonName && !c.scaleOverrides && (!c.saves || c.perception === undefined || !!c.saveUpgrades?.some((u) => u.name === 'Mythic Resilience' && !u.flags.includes('b')))

/** Da criatura de mesmo nome e nível. */
export const npcFill = (creature: AonCreature): Partial<Pick<NpcCombatant, 'saves' | 'saveUpgrades' | 'perception'>> => {
    const { saves, saveUpgrades, perception } = npcFromCreature(creature)
    return { saves, perception, ...(saveUpgrades ? { saveUpgrades } : {}) }
}
/** Da ficha publicada. Com as salvaguardas já no encontro, só a Fúria muda: o mestre pode ter editado os números. */
export const pcFill = (sheet: unknown, have?: Pick<PcCombatant, 'saves' | 'saveFeatures'>): Partial<Pick<PcCombatant, 'saves' | 'saveFeatures' | 'perception' | 'rage'>> => {
    const { saves, saveFeatures, perception, rage } = pcFromBuild(parseCharacterJson(sheet))
    return have?.saves && have.saveFeatures ? { rage } : { saves, saveFeatures, perception, rage }
}
