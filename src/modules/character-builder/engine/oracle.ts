import type { RuleEntry } from '../rules/types'
import type { SkillKey } from './types'

/**
 * "Mystery Skill" de cada mistério. O catálogo não traz a do Ash nem a do Time de Divine Mysteries, nem o Lore à escolha do
 * mistério Lore ("Occultism and one Lore skill of your choice"). Player Core 2 pp. 135–137; Ash, Blight e Time, Divine
 * Mysteries pp. 284–286; Time, também Dark Archive (Remastered) pg. 188.
 */
const MYSTERY_SKILLS: Record<string, SkillKey> = {
    'mystery-12': 'society', 'mystery-13': 'athletics', 'mystery-14': 'medicine', 'mystery-15': 'nature', 'mystery-16': 'acrobatics',
    'mystery-17': 'medicine', 'mystery-18': 'occultism', 'mystery-19': 'nature', 'mystery-20': 'occultism', 'mystery-21': 'nature',
    'mystery-22': 'occultism', 'mystery-23': 'occultism',
}
export const mysterySkill = (entry: RuleEntry | undefined): SkillKey | undefined => MYSTERY_SKILLS[entry?.aon?.id ?? '']
/** O mistério que também treina um Lore à escolha. */
export const mysteryLore = (entry: RuleEntry | undefined) => entry?.aon?.id === 'mystery-18'

/** Nome do mistério nos pré-requisitos; "flame mystery" (Trial by Skyfire, Player Core 2 pg. 141) é o Flames. */
const MYSTERY = /^(?:(ancestors|ash|battle|blight|bones|cosmos|flames?|life|lore|tempest|time) mystery|oracle of (bones))$/

/**
 * Pré-requisitos do Oracle (Player Core 2 pp. 140–143). Só há um mistério, o da classe ou o da Oracle Dedication, que não dá a
 * magia de revelação: ela vem do First Revelation (pg. 180). `undefined`: não é um deles; `null`: o mistério ainda não foi escolhido.
 */
export function oraclePrereq(lower: string, className: string | undefined, has: ReadonlySet<string>): boolean | null | undefined {
    const wanted = MYSTERY.exec(lower)
    const own = className === 'Oracle', oracle = own || has.has('oracle dedication')
    if (lower === 'any oracle mystery') return oracle
    if (lower === 'initial revelation spell') return own || has.has('first revelation')
    if (!wanted) return undefined
    const name = (wanted[1] ?? wanted[2]).replace(/^flame$/, 'flames')
    if (!oracle) return false
    if (has.has(name)) return true
    return ['ancestors', 'ash', 'battle', 'blight', 'bones', 'cosmos', 'flames', 'life', 'lore', 'tempest', 'time'].some((n) => has.has(n)) ? false : null
}

/** Gifted Power (Player Core 2 pg. 140): "an extra spell slot of your highest rank". */
export const GIFTED_POWER = 'feat-6064'
/** O espaço de 10º rank fica fora: "you can’t use 10th-rank slots with abilities that give you more spell slots" (Oracular Clarity, pg. 128). */
export function addGiftedPower(perDay: number[]) {
    const top = perDay.reduce((high, n, rank) => (rank > 0 && rank < 10 && n > 0 ? rank : high), 0)
    if (top) perDay[top]++
}

/** Mysterious Repertoire (Player Core 2 pg. 142): "one spell in your spell repertoire not on the divine spell list". */
export const MYSTERIOUS_REPERTOIRE = 'feat-6079'
