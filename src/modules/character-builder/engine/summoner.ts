// Summoner (Impossible Magic pp. 62–91): o que o catálogo não traz ou traz misturado.
import { tr } from '../../../i18n'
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

/** Talentos cujo efeito o Criador não calcula e o catálogo não marca (Impossible Magic pp. 78–85). */
export const SUMMONER_NOTES: Record<string, string> = {
    'feat:feat-9241': tr('o eidolon ganha um talento de perícia de 1º nível e outro de até 2º, e no 7º mais um de até 7º; anote-os, porque o Criador não os pede (Impossible Magic pg. 81).',
        'your eidolon gains a 1st-level skill feat and another of 2nd level or lower, plus one of 7th level or lower at 7th; note them, as the Builder doesn\'t ask for them (Impossible Magic pg. 81).'),
    'feat:feat-9247': tr('a cada dia, um espaço de magia pode virar dois do mesmo rank só para magias com o traço Summon ou Incarnate; as magias por dia não mudam na ficha (Impossible Magic pg. 81).',
        'each day, one spell slot can become two of the same rank for spells with the summon or incarnate trait only; the sheet\'s spells per day don\'t change (Impossible Magic pg. 81).'),
    'feat:feat-9266': tr('o talento de evolução do dia (até o 6º nível) não entra no bloco do eidolon; anote-o (Impossible Magic pg. 83).',
        'the evolution feat of the day (6th level or lower) is not added to the eidolon\'s block; note it (Impossible Magic pg. 83).'),
    'feat:feat-9280': tr('as trocas diárias de talentos de evolução não entram no bloco do eidolon; anote-as (Impossible Magic pg. 85).',
        'the daily evolution feat swaps are not added to the eidolon\'s block; note them (Impossible Magic pg. 85).'),
    'feat:feat-9281': tr('você fica acelerado (quickened) para sempre, com uma ação extra só para boost eidolon ou reinforce eidolon; a Ficha não marca isso (Impossible Magic pg. 85).',
        'you are permanently quickened, with an extra action only to cast boost eidolon or reinforce eidolon; the sheet does not track it (Impossible Magic pg. 85).'),
    'feat:feat-9282': tr('os dois espaços do Master Summoner, gastos do 9º rank, lançam Summon ou Incarnate no 10º rank; a ficha não mostra espaço de 10º (Impossible Magic pg. 85).',
        'the two Master Summoner slots from a 9th-rank slot cast summon or incarnate spells at 10th rank; the sheet shows no 10th-rank slot (Impossible Magic pg. 85).'),
}

/** Initial Eidolon Ability do arquétipo: a habilidade inicial do tipo (Impossible Magic pg. 91; Secrets of Magic pg. 77). */
export const INITIAL_ABILITY = new Set(['feat:feat-9310', 'feat:feat-2955'])
export const MAGICAL_UNDERSTUDY = 'feat:feat-9231'

/** O eidolon da Summoner Dedication: a opção escolhida nela, sem as habilidades que a classe daria. */
export const dedicationEidolon = <T extends { entry: RuleEntry; limited?: boolean }>(taken: T[]): T | undefined => taken.find((t) => t.limited && t.entry.type === 'eidolon')

/**
 * Basic Summoner Spellcasting (Impossible Magic pg. 91): Carisma, repertório, dois truques e "summoner spells of your eidolon's
 * tradition". A dedicação não conjura, então a fonte é este talento.
 */
export const BASIC_SPELLCASTING = 'feat:feat-9308'
export const ARCHETYPE_CASTING: NonNullable<NonNullable<RuleEntry['feat']>['casting']> = { className: 'Summoner', type: 'spontaneous', attribute: 'cha', cantrips: 2 }

/** Talentos do arquétipo que mudam os números do eidolon, sem serem habilidades dele. */
export const ARCHETYPE_LINKS = new Set(['Initial Eidolon Ability', 'Expert Combat Eidolon'])
