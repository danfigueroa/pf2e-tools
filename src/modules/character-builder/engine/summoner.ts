// Summoner (Impossible Magic pp. 62–91): o que o catálogo não traz ou traz misturado.
import type { BuildState } from '../types'
import type { RuleEntry } from '../rules/types'
import type { Compiled } from './types'

/**
 * Os eidolons Aberrant, Fey, Psychopomp e Undead vêm no catálogo com as regras da linhagem homônima do Sorcerer (o Foundry as
 * acha pelo nome). O tipo do eidolon só dá o que está em `eidolonData.ts`.
 */
export const mixedBloodline = (entry: RuleEntry) => entry.type === 'eidolon'

/**
 * Ranged Combatant (Impossible Magic pg. 79): o tipo de dano é pedido no bloco do eidolon, com o golpe. A pergunta do catálogo
 * seria a mesma; a resposta que uma ficha antiga deu a ela vale até o jogador escolher no bloco.
 */
export const RANGED_COMBATANT = 'feat:feat-9232'
export const rangedCombatantKey = (taken: { slot: string; entry: RuleEntry }[]) => `${taken.find((t) => t.entry.id === RANGED_COMBATANT)?.slot}/choice:rangedCombatant`

/** Talentos sem o traço Evolution que mudam o eidolon (Impossible Magic pp. 78 e 81). */
export const EIDOLON_FEATS = new Set(['Dual Studies', 'Skilled Partner'])

/**
 * A perícia que só o invocador tem pelo Dual Studies: "Unlike other skill proficiencies, these proficiencies are not shared
 * between you and your eidolon" (Impossible Magic pg. 78). Treinada também por outra via, volta a ser compartilhada.
 */
export function ownStudies({ taken, skillSlots, automaticSkills }: Pick<Compiled, 'taken' | 'skillSlots' | 'automaticSkills'>, choices: BuildState['choices']): string[] {
    return taken.filter((t) => t.entry.name === 'Dual Studies').flatMap((t) => {
        const picked = choices[`${t.slot}/choice:skill`]
        if (!picked || !('value' in picked)) return []
        const ref = `skill:${picked.value}`
        return automaticSkills.some((s) => s.ref === ref) || skillSlots.some((s) => s.chosen.includes(ref)) ? [] : [picked.value]
    })
}

export const CONSTRUCT_EIDOLONS = new Set(['eidolon:eidolon-18', 'eidolon:eidolon-4'])

/**
 * Fey Gift Spells (Impossible Magic pg. 75): "choose from the primal list as well as from spells that have the illusion or mental
 * traits that appear on the arcane spell list".
 */
export const FEY_EIDOLONS = new Set(['eidolon:eidolon-22', 'eidolon:eidolon-8'])
export const FEY_GIFT = { tradition: 'arcane', traits: ['illusion', 'mental'], from: 'Fey Gift Spells' } as const
