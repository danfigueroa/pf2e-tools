import { parseCharacterJson } from '../../pathbuilder/types'
import type { AonCreature } from '../../services/creatures'
import { npcFromCreature, pcFromBuild } from './importCharacter'
import type { Combatant, NpcCombatant, PcCombatant } from './types'

/** Encontro montado antes de o app guardar as salvaguardas (ou de ler a Mythic Resilience): os números vêm da fonte de novo. */
export const needsFill = (c: Combatant): boolean => c.kind === 'pc'
    ? !c.saves || !c.saveFeatures
    : !!c.aonName && !c.scaleOverrides && (!c.saves || !!c.saveUpgrades?.some((u) => u.name === 'Mythic Resilience' && !u.flags.includes('b')))

/** Da criatura de mesmo nome e nível. */
export const npcFill = (creature: AonCreature): Partial<Pick<NpcCombatant, 'saves' | 'saveUpgrades' | 'perception'>> => {
    const { saves, saveUpgrades, perception } = npcFromCreature(creature)
    return { saves, perception, ...(saveUpgrades ? { saveUpgrades } : {}) }
}
/** Da ficha publicada. */
export const pcFill = (sheet: unknown): Partial<Pick<PcCombatant, 'saves' | 'saveFeatures' | 'perception' | 'rage'>> => {
    const { saves, saveFeatures, perception, rage } = pcFromBuild(parseCharacterJson(sheet))
    return { saves, saveFeatures, perception, rage }
}
