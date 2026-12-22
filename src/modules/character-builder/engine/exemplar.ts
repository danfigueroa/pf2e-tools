// Regras do Exemplar que o catálogo não estrutura (War of Immortals pp. 28–47 e 57; Pathfinder #217 pp. 78–79): a ikon de cada talento
// com o traço Ikon, os golpes (Humble Strikes, Spirit Striking), a santificação e o arquétipo.
import type { Rank } from './types'

/* ---------- Golpes ---------- */

/** Humble Strikes (pg. 28): "increase the damage die size by one step" com arma simples; o ataque desarmado não é arma simples. */
export const humbleStrike = (features: ReadonlySet<string>, category: string): boolean => features.has('humble strikes') && category === 'simple'

/** Spirit Striking (pg. 28): 2 de dano de espírito com perito, 3 mestre, 4 lendário; o Greater (15º) dobra. */
export function spiritStriking(features: ReadonlySet<string>, rank: Rank): string | null {
    if (rank < 2 || !features.has('spirit striking')) return null
    return `${rank * (features.has('greater spirit striking') ? 2 : 1)} spirit`
}
