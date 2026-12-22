// Regras do Necromancer que o catálogo não estrutura (Impossible Magic pp. 26–41, 89 e 180–187).
import type { Rank } from './types'

const upTo = (steps: number[], level: number) => steps.filter((l) => level >= l).length

/** Undead Lore (pg. 27): treinado no 1º nível, perito no 3º, mestre no 7º e lendário no 15º. */
export const UNDEAD_LORE = 'lore:undead'
export const undeadLoreRank = (level: number): Rank => (1 + upTo([3, 7, 15], level)) as Rank
