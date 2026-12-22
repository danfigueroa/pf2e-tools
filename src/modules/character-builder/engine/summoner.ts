// Summoner (Impossible Magic pp. 62–91): o que o catálogo não traz ou traz misturado.
import type { RuleEntry } from '../rules/types'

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
