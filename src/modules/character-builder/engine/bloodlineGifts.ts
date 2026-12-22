import { tr } from '../../../i18n'
import type { RuleEntry } from '../rules/types'
import type { BuildState } from '../types'
import type { Tradition } from './spells'
import type { SkillKey } from './types'

/**
 * Dons da linhagem que dependem de uma escolha dela, por rank. Elemental (Player Core 2 pg. 151, "Elemental Influences"):
 * truque, 1º, 3º e 6º pelo elemento. Genie (Advanced Player's Guide pg. 138, legado, "Genie Type"): 2º, 5º e 8º pelo
 * gênio, nas versões do Remaster (Scintillating Pattern → Confusing Colors, Glitterdust → Revealing Light, Maze →
 * Quandary, Horrid Wilting → Desiccate). As chaves são os valores do ChoiceSet do Foundry: jaathoom é o djinni, jabali o
 * shaitan, ifrit o efreeti e faydhaan o marid.
 */
export const BLOODLINE_VARIABLE: Record<string, { flag: string; byChoice: Record<string, Record<number, string>> }> = {
    'bloodline-24': { flag: 'elementalBloodline', byChoice: {
        air: { 0: 'spell-1994', 1: 'spell-1711', 3: 'spell-1753', 6: 'spell-1462' },
        earth: { 0: 'spell-2021', 1: 'spell-1642', 3: 'spell-1506', 6: 'spell-1628' },
        fire: { 0: 'spell-1565', 1: 'spell-1457', 3: 'spell-1530', 6: 'spell-1725' },
        metal: { 0: 'spell-1509', 1: 'spell-1721', 3: 'spell-1586', 6: 'spell-1462' },
        water: { 0: 'spell-1539', 1: 'spell-1561', 3: 'spell-1443', 6: 'spell-2023' },
        wood: { 0: 'spell-1713', 1: 'spell-1468', 3: 'spell-1752', 6: 'spell-1714' },
    } },
    'bloodline-11': { flag: 'genie', byChoice: {
        janni: { 2: 'spell-1475', 5: 'spell-1448', 8: 'spell-1980' },
        jaathoom: { 2: 'spell-1577', 5: 'spell-1570', 8: 'spell-1643' },
        ifrit: { 2: 'spell-1514', 5: 'spell-1510', 8: 'spell-1644' },
        faydhaan: { 2: 'spell-1756', 5: 'spell-1473', 8: 'spell-1484' },
        jabali: { 2: 'spell-1653', 5: 'spell-1751', 8: 'spell-1507' },
    } },
}

/** A nota "2nd: variable" / "Cantrip: see Elemental Influences below" da linhagem que `BLOODLINE_VARIABLE` já resolve. */
export const variableGiftNote = (entry: RuleEntry, effect: string) =>
    !!BLOODLINE_VARIABLE[entry.aon?.id ?? ''] && /^(cantrip|\d+(st|nd|rd|th)): (variable|see elemental influences)/i.test(effect.trim())

/**
 * Tradição e as duas perícias de cada linhagem ("Spell List" e "Bloodline Skills" na página da AON). O catálogo só traz as
 * perícias de algumas (Aberrant, Diabolic, Fey, Undead e Psychopomp vêm sem regra nenhuma). Player Core 2 pp. 149–152;
 * Aesir, Battlecry! pg. 71; legadas sem sucessora: Genie, Nymph, Psychopomp e Shadow, Advanced Player's Guide pp. 138–139;
 * Phoenix, Pathfinder #168 pg. 74; Wyrmblessed, Mwangi Expanse pg. 75; Harrow, Stolen Fate Player's Guide pg. 15. Na
 * Draconic, a tradição e a segunda perícia saem do exemplar (`dragonOf`).
 */
const BLOODLINES: Record<string, { tradition?: Tradition; skills: SkillKey[] }> = {
    'bloodline-11': { tradition: 'arcane', skills: ['arcana', 'deception'] },
    'bloodline-12': { tradition: 'primal', skills: ['diplomacy', 'nature'] },
    'bloodline-13': { tradition: 'divine', skills: ['intimidation', 'religion'] },
    'bloodline-14': { tradition: 'occult', skills: ['occultism', 'stealth'] },
    'bloodline-15': { tradition: 'primal', skills: ['diplomacy', 'nature'] },
    'bloodline-17': { tradition: 'divine', skills: ['intimidation', 'religion'] },
    'bloodline-18': { tradition: 'occult', skills: ['occultism', 'performance'] },
    'bloodline-19': { tradition: 'occult', skills: ['intimidation', 'occultism'] },
    'bloodline-20': { tradition: 'divine', skills: ['diplomacy', 'religion'] },
    'bloodline-21': { tradition: 'divine', skills: ['intimidation', 'religion'] },
    'bloodline-22': { tradition: 'divine', skills: ['deception', 'religion'] },
    'bloodline-23': { skills: ['intimidation'] },
    'bloodline-24': { tradition: 'primal', skills: ['intimidation', 'nature'] },
    'bloodline-25': { tradition: 'primal', skills: ['deception', 'nature'] },
    'bloodline-26': { tradition: 'occult', skills: ['deception', 'occultism'] },
    'bloodline-27': { tradition: 'arcane', skills: ['arcana', 'society'] },
    'bloodline-28': { tradition: 'divine', skills: ['intimidation', 'religion'] },
    'bloodline-29': { tradition: 'divine', skills: ['intimidation', 'religion'] },
}

export const DRACONIC = 'bloodline-23'
export const DRAGON_FLAG = 'dragonBloodline'
/** O Criador já ofereceu a perícia no lugar do exemplar: a escolha salva vale como o dragão da tradição dela. */
const DRAGON_BY_SKILL: Record<string, string> = { arcana: 'arcane', religion: 'divine', occultism: 'occult', nature: 'primal' }
export const dragonSlug = (value: string) => DRAGON_BY_SKILL[value] ?? value

/** O exemplar dracônico escolhido (Player Core 2 pg. 150): na classe ou, com `slot`, na dedicação. */
function dragonOf(entry: RuleEntry, choices: BuildState['choices'], slot?: string): { tradition: Tradition; skill: SkillKey } | undefined {
    const raw = [`${slot}/choice:bloodline/choice:${DRAGON_FLAG}`, `awarded:${DRACONIC}/choice:${DRAGON_FLAG}`, `class-choice:bloodline/choice:${DRAGON_FLAG}`]
        .map((key) => choices[key]).find((c) => c && 'value' in c)
    const rule = entry.rules?.find((r) => r.key === 'ChoiceSet' && r.flag === DRAGON_FLAG)
    if (!raw || !('value' in raw) || !Array.isArray(rule?.choices)) return undefined
    return (rule.choices as { value?: { slug?: string; tradition: Tradition; skill: SkillKey } }[]).find((c) => c.value?.slug === dragonSlug(raw.value))?.value
}

/** Tradição da linhagem; `slot` é a vaga da Sorcerer Dedication. */
export const bloodlineTradition = (entry: RuleEntry, choices: BuildState['choices'], slot?: string): Tradition | undefined =>
    entry.aon?.id === DRACONIC ? dragonOf(entry, choices, slot)?.tradition : BLOODLINES[entry.aon?.id ?? '']?.tradition

/** As perícias da linhagem, ou `undefined` se a entrada não é uma linhagem da tabela. */
export function bloodlineSkills(entry: RuleEntry | undefined, choices: BuildState['choices'], slot?: string): SkillKey[] | undefined {
    const own = BLOODLINES[entry?.aon?.id ?? '']?.skills
    const dragon = own && entry!.aon.id === DRACONIC ? dragonOf(entry!, choices, slot) : undefined
    return dragon ? [...own!, dragon.skill] : own
}

/** O que o talento do Sorcerer muda nas magias e o motor não soma, e a linhagem repetida no Crossblooded Evolution. */
export function sorcererNotes(taken: { entry: RuleEntry; ref: string }[], own: Set<string>): { code: string; level?: 'warn'; ref: string; message: string }[] {
    const TEXT: Record<string, string> = {
        'feat-6094': tr('a assinatura (ou a magia temporária) escolhida a cada dia não entra no repertório; anote-a à parte (Player Core 2 pg. 153).',
            'the signature (or temporary) spell chosen each day is not added to the repertoire; note it separately (Player Core 2 pg. 153).'),
        'feat-6096': tr('a magia oculta mental escolhida a cada dia não entra no repertório; anote-a à parte (Player Core 2 pg. 153).',
            'the mental occult spell chosen each day is not added to the repertoire; note it separately (Player Core 2 pg. 153).'),
        'feat-6095': tr('o espaço a mais do rank mais alto, só para heal ou harm, não entra nas vagas da aba Magias (Player Core 2 pg. 153).',
            'the extra slot of your highest rank, only for heal or harm, is not in the Spells tab slot count (Player Core 2 pg. 153).'),
        'feat-6097': tr('o espaço a mais do rank mais alto, só para summon animal ou summon plant or fungus, não entra nas vagas da aba Magias (Player Core 2 pg. 153).',
            'the extra slot of your highest rank, only for summon animal or summon plant or fungus, is not in the Spells tab slot count (Player Core 2 pg. 153).'),
        'feat-6122': tr('as até três magias de dom da linhagem secundária não entram sozinhas no repertório; anote-as no rank mais alto que conjura (Player Core 2 pg. 157).',
            'the up to three gift spells of your secondary bloodline are not added to the repertoire; note them at the highest rank you can cast (Player Core 2 pg. 157).'),
        'feat-1820': tr('as magias inatas de ancestralidade e herança não entram sozinhas no repertório; elas também saem pelos seus espaços (Advanced Player\'s Guide pg. 140).',
            'innate spells from your ancestry and heritage are not added to the repertoire; you can also cast them with your slots (Advanced Player\'s Guide pg. 140).'),
        'feat-1177': tr('a lista aceita as magias da sua divindade; escolha até três (Gods & Magic pg. 104).',
            'your list accepts your deity\'s spells; choose up to three (Gods & Magic pg. 104).'),
    }
    return taken.flatMap(({ entry, ref }) => {
        const text = TEXT[entry.aon?.id ?? '']
        if (text) return [{ code: 'UNSUPPORTED_EFFECT', ref, message: `${entry.name}: ${text}` }]
        // "Choose another bloodline" (Crossblooded Evolution, Player Core 2 pg. 154).
        if (entry.type === 'bloodline' && ref.endsWith('/choice:bloodline') && own.has(entry.id)) return [{ code: 'SAME_BLOODLINE', level: 'warn' as const, ref, message: tr(
            `Crossblooded Evolution: ${entry.name} já é a sua linhagem; escolha outra (Player Core 2 pg. 154).`,
            `Crossblooded Evolution: ${entry.name} is already your bloodline; choose another (Player Core 2 pg. 154).`) }]
        return []
    })
}

/** A escolha da linhagem como característica da ficha, com o nome da AON (o gênio vem com o nome do Foundry). */
const GENIES: Record<string, string> = { jaathoom: 'Djinni', jabali: 'Shaitan', ifrit: 'Efreeti', faydhaan: 'Marid' }
export function bloodlineOptionNames(choices: BuildState['choices'], bloodline: string | undefined): string[] {
    return ([[DRACONIC, DRAGON_FLAG, 'Draconic Exemplar'], ['bloodline-24', 'elementalBloodline', 'Elemental Influence'], ['bloodline-11', 'genie', 'Genie Type']] as const).flatMap(([id, flag, prefix]) => {
        const raw = bloodline === id ? choices[`awarded:${id}/choice:${flag}`] : undefined
        if (!raw || !('value' in raw)) return []
        const value = dragonSlug(raw.value)
        return [`${prefix}: ${GENIES[value] ?? value.charAt(0).toUpperCase() + value.slice(1)}`]
    })
}
