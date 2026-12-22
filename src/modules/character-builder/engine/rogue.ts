// Regras do Rogue que o catálogo não estrutura: o alcance do Sneak Attack em cada racket, a dedicação do Eldritch
// Trickster e os talentos do arquétipo Rogue e, para o Rogue com ele, do Swashbuckler (Player Core pp. 164–167 e 221; War of Immortals pg. 58; Advanced Player's
// Guide pg. 134).
import type { RuleEntry } from '../rules/types'
import { MAGICAL_KNOWLEDGE } from './thaumaturge'

export const ELDRITCH_TRICKSTER = 'racket:racket-4'
/** Escolha da dedicação do Eldritch Trickster (o racket entra como concessão, então a chave começa por ela). */
export const TRICKSTER_DEDICATION = 'awarded:racket-4/choice:eldritchTrickster'
/** Skill Mastery do Rogue (Player Core pg. 221) e do Investigator (Player Core 2 pg. 178): o mesmo texto. */
export const SKILL_MASTERY = new Set(['feat-5096', 'feat-6208', MAGICAL_KNOWLEDGE])

/**
 * "Choose a multiclass archetype that has a basic, expert, and master spellcasting feat" (Advanced Player's Guide pg. 134): as
 * dedicações atuais, pelo arquétipo.
 */
export const SPELLCASTING_DEDICATIONS: Record<string, string> = {
    animist: 'feat:feat-7219', bard: 'feat:feat-5057', cleric: 'feat:feat-5066', druid: 'feat:feat-5073', magus: 'feat:feat-9284', necromancer: 'feat:feat-9292',
    oracle: 'feat:feat-6217', psychic: 'feat:feat-8391', sorcerer: 'feat:feat-6225', summoner: 'feat:feat-9307', witch: 'feat:feat-5099', wizard: 'feat:feat-5106',
}
/** A dedicação serve ao Eldritch Trickster? A versão legada de um destes arquétipos também. */
export const isSpellcastingDedication = (entry: RuleEntry) => (entry.traits ?? []).some((t) => /^dedication$/i.test(t))
    && entry.name.replace(/ Dedication$/i, '').toLowerCase() in SPELLCASTING_DEDICATIONS

/** Nível do talento para quem o pega: "the Magical Trickster rogue feat has a prerequisite of 2nd level instead of 4th level" (pg. 134). */
export const featLevel = (entry: RuleEntry, has: ReadonlySet<string>): number =>
    (entry.id === 'feat:feat-562' && has.has('eldritch trickster') ? 2 : entry.level ?? 0)

/**
 * Dados do Sneak Attack no golpe. Rogue (Player Core pg. 164): 1d6, +1d6 no 5º, 11º e 17º, com arma ágil, de acuidade ou à
 * distância. Ruffian (pg. 166): qualquer arma, menos a simples de dado acima de d8 e a marcial ou avançada acima de d6, com
 * o dado já alterado. Avenger (War of Immortals pg. 58): também a arma favorecida. Sneak Attacker (pg. 221): 1d4, 1d6 no 6º.
 */
export function sneakAttackDice(features: ReadonlySet<string>, level: number,
    strike: { ranged: boolean; finesse: boolean; agile: boolean; category: string; die: string; favored: boolean }): string | null {
    const own = features.has('sneak attack')
    if (!own && !features.has('sneak attacker')) return null
    const ruffian = features.has('ruffian') && strike.category !== 'unarmed' && Number(strike.die.replace(/^\d*d/, '')) <= (strike.category === 'simple' ? 8 : 6)
    const avenger = features.has('avenger') && strike.favored
    if (!strike.ranged && !strike.finesse && !strike.agile && !(own && (ruffian || avenger))) return null
    return own ? `${1 + [5, 11, 17].filter((l) => level >= l).length}d6 precision` : `1d${level >= 6 ? 6 : 4} precision`
}

const reflexMaster = [{ key: 'ActiveEffectLike', mode: 'upgrade', path: 'system.saves.reflex.rank', value: 3 }]
const skillFeat = [{ key: 'ChoiceSet', flag: 'skillFeat', choices: { itemType: 'feat', filter: ['item:trait:skill', { lte: ['item:level', 'self:level'] }] } }]
/** O que o texto do talento dá e o catálogo deixou sem regra, no formato das regras dele. */
export const ROGUE_RULES: Record<string, NonNullable<RuleEntry['rules']>> = {
    // Evasiveness: "Your proficiency rank for Reflex saves increases to master" (Player Core pg. 221; Player Core 2 pg. 182).
    'feat-5098': reflexMaster, 'feat-6239': reflexMaster,
    // Skill Mastery: "You gain a skill feat associated with one of the skills you chose". Os dois aumentos estão em `skills.ts`.
    'feat-5096': skillFeat, 'feat-6208': skillFeat,
    // Magical Knowledge: "a skill feat associated with each of the skills you chose" (Dark Archive Remastered pg. 49).
    [MAGICAL_KNOWLEDGE]: [...skillFeat, { ...skillFeat[0], flag: 'skillFeat2' }],
}

/**
 * Swashbuckler Dedication (Player Core 2 pg. 182): "trained in Acrobatics or the skill associated with your style". O Foundry não
 * lista a do Rascal, Thievery (pg. 161); as dos outros estilos saem pelo predicado da opção.
 */
export const SWASHBUCKLER_DEDICATION = 'feat-6233'
/** "You gain a +5-foot status bonus to your Speeds" (pg. 182), sem condição; os +10 com panache ficam no texto. */
export const SWASHBUCKLERS_SPEED = 'feat:feat-6238'
export const withRascal = (rules: NonNullable<RuleEntry['rules']>): NonNullable<RuleEntry['rules']> => rules.map((r) => (r.key === 'ChoiceSet' && r.flag === 'skill' && Array.isArray(r.choices)
    ? { ...r, choices: [...r.choices, { label: 'PF2E.Skill.Thievery', value: 'thievery', predicate: ['feature:rascal'] }] } : r))
