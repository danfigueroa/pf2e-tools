// Regras do Necromancer que o catálogo não estrutura (Impossible Magic pp. 26–41, 89 e 180–187).
import type { Rank } from './types'

const upTo = (steps: number[], level: number) => steps.filter((l) => level >= l).length

/** Undead Lore (pg. 27): treinado no 1º nível, perito no 3º, mestre no 7º e lendário no 15º. */
export const UNDEAD_LORE = 'lore:undead'
export const undeadLoreRank = (level: number): Rank => (1 + upTo([3, 7, 15], level)) as Rank

const METHODS = ['puppeteer', 'reaper']
const FASCINATIONS = ['blood', 'bone', 'flesh', 'spirit']

/**
 * Pré-requisitos dos talentos (pp. 32–41). Método, fascinação e Mastery of Life and Death são só da classe: a dedicação (pg. 89)
 * não os dá. `undefined`: não é um deles; `null`: a escolha ainda não foi feita.
 */
export function necromancerPrereq(lower: string, className: string | undefined, has: ReadonlySet<string>): boolean | null | undefined {
    const own = className === 'Necromancer'
    if (lower === 'mastery of life and death') return own
    const wanted = /^(puppeteer|reaper) fatal method$|^(blood|bone|flesh|spirit) grim fascination$/.exec(lower)
    if (!wanted) return undefined
    if (!own) return false
    if (has.has(wanted[1] ?? wanted[2])) return true
    return (wanted[1] ? METHODS : FASCINATIONS).some((n) => has.has(n)) ? false : null
}

/** "You and your thralls gain the holy trait" / "the unholy trait": The Hallowed Dead e The Unholy Dead (pg. 32). */
export const deadSanctification = (has: ReadonlySet<string>): 'holy' | 'unholy' | undefined =>
    (has.has('the hallowed dead') ? 'holy' : has.has('the unholy dead') ? 'unholy' : undefined)
