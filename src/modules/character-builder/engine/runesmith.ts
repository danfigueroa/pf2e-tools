// Regras do Runesmith que o catálogo não estrutura (Impossible Magic pp. 43–53 e 90): as runas que vêm de talento, o Runic
// Tattoo, o dano do Runic Optimization e os números que mudam com o nível.
import { tr } from '../../../i18n'
import type { RuleEntry } from '../rules/types'
import type { BuildState } from '../types'
import type { ClassChoiceSlot } from './classChoices'
import type { Rank, RulesIndex } from './types'

type Choices = BuildState['choices']
const upTo = (steps: number[], level: number) => steps.filter((l) => level >= l).length

export const RUNESMITH_DEDICATION = 'feat:feat-9301'
const RUNIC_EXPERTISE = 'feat:feat-9418'
const RUNE = 'runesmith-rune'
const RUNE_PREFIX = `class-choice:${RUNE}:`

/** Talentos que somam runas ao repertório: quantas e até que nível ("of 9th level or lower"; Living Lexicon, "of any level"). */
const RUNE_FEATS: Record<string, { name: string; count: number; max: number }> = {
    [RUNESMITH_DEDICATION]: { name: 'Runesmith Dedication', count: 2, max: 1 }, // pg. 90
    'feat:feat-9305': { name: 'Expanded Repertoire', count: 2, max: 5 }, // pg. 90
    'feat:feat-9306': { name: 'Greater Expanded Repertoire', count: 2, max: 9 }, // pg. 90
    'feat:feat-9204': { name: 'Expanded Glossary', count: 2, max: 9 }, // pg. 52
    'feat:feat-9215': { name: 'Living Lexicon', count: 1, max: 20 }, // pg. 53
}

/** As vagas de runa dos talentos escolhidos, no nível da vaga do talento. São do mesmo tipo das da classe, então não repetem runa. */
export function runeSlots(choices: Choices, options: RuleEntry[], freeArchetype: boolean, heritage?: string): ClassChoiceSlot[] {
    const list = options.filter((o) => o.type === RUNE)
    return Object.entries(choices).flatMap(([key, c]): ClassChoiceSlot[] => {
        const feat = 'id' in c ? RUNE_FEATS[c.id] : undefined
        // Ancient Elf dá a dedicação já no 1º nível; a escolha de uma herança trocada continua salva.
        const level = heritage && key.startsWith(`awarded:${heritage.split(':')[1]}/`) ? 1 : Number(/^[a-z-]*feat-(\d+)/.exec(key)?.[1])
        // A vaga do Free Archetype continua salva com a variante desligada.
        if (!feat || !level || (key.startsWith('archetype-feat-') && !freeArchetype)) return []
        const { name } = feat
        return Array.from({ length: feat.count }, (_, i) => ({ key: `${RUNE_PREFIX}${'id' in c ? c.id.split(':')[1] : ''}:${i + 1}`, type: RUNE, level, counted: true,
            label: feat.count > 1 ? tr(`${name}: runa ${i + 1}`, `${name}: rune ${i + 1}`) : tr(`${name}: runa`, `${name}: rune`),
            options: list.filter((o) => (o.level ?? 0) <= feat.max) }))
    }).sort((a, b) => a.level - b.level)
}

const DIACRITIC = /, diacritic rune of /i
/** "one or more diacritic runes" (Diacritic Fluency, pg. 49). `undefined` = não é deste. */
export const diacriticPrereq = (lower: string, has: ReadonlySet<string>): boolean | undefined =>
    lower === 'one or more diacritic runes' ? [...has].some((n) => DIACRITIC.test(n)) : undefined

/** Runas cujo Usage é só escudo, armadura, arma empunhada ou o chão (pp. 55–61): não cabem no corpo. */
const NOT_ON_BODY = new Set([5, 9, 26, 31, 35, 36, 44].map((n) => `${RUNE}-${n}`))
export const RUNIC_TATTOO = 'feat-9180'
/** Runic Tattoo (pg. 48): "Choose one rune you know, which you apply as a tattoo to your body". Diacrítico não se aplica sozinho (pg. 43). */
export function tattooOptions(choices: Choices, rules: RulesIndex): { value: string; name: string; label: string }[] {
    const taken = new Set(Object.values(choices).flatMap((c) => ('id' in c ? [c.id] : [])))
    // A runa de um talento que saiu continua salva, fora do repertório.
    const known = Object.entries(choices).flatMap(([key, c]) => {
        const feat = key.startsWith(RUNE_PREFIX) ? /^feat-\d+/.exec(key.slice(RUNE_PREFIX.length))?.[0] : undefined
        return key.startsWith(RUNE_PREFIX) && 'id' in c && (!feat || taken.has(`feat:${feat}`)) ? rules.get(c.id) ?? [] : []
    })
    return known.filter((r, i) => known.indexOf(r) === i && !DIACRITIC.test(r.name) && !NOT_ON_BODY.has(r.aon.id))
        .map((r) => ({ value: r.aon.id, name: `Runic Tattoo: ${r.name}`, label: r.name }))
}

/** Dano do Runic Optimization (7º) e do Greater (15º), por grau da runa striking: 2/3/4 e 4/6/8 (pg. 43). */
export const optimizationDamage = (tier: 0 | 1 | 2, striking: number): number => (striking > 0 ? (striking + 1) * tier : 0)

/** Runas de propriedade de arma e armadura até o nível, as que o Runic Crafter ensina. */
const isPropertyRune = (entry: RuleEntry | undefined, level: number) => /^(armor|weapon) property runes?$/i.test(entry?.item?.subcategory ?? '') && (entry?.level ?? 0) <= level

interface NoteContext {
    level: number
    own: boolean
    int: number
    /** Graduação na CD de classe, quando a classe é Runesmith. */
    classRank: Rank
    abp: boolean
    feats: { id: string; slot: string }[]
    /** Entradas do livro de fórmulas. */
    formulas: (RuleEntry | undefined)[]
}

export function runesmithNotes({ level, own, int, classRank, abp, feats, formulas }: NoteContext): { code: string; ref: string; message: string }[] {
    const notes: { code: string; ref: string; message: string }[] = []
    const note = (ref: string, message: string, code = 'UNSUPPORTED_EFFECT') => notes.push({ code, ref, message })
    const slotOf = (id: string) => feats.find((f) => f.id === id)?.slot
    const rank = own ? classRank : slotOf(RUNIC_EXPERTISE) ? 2 : 1
    const dc = 10 + level + 2 * rank + int
    const counteract = Math.ceil(level / 2)
    if (own) {
        const etched = 2 + upTo([5, 9, 13, 17], level)
        note('class', tr(`Runas: até ${etched} gravadas (etched) ao mesmo tempo, com CD ${dc}; todas têm o seu nível, rank ${counteract} para neutralizar (Impossible Magic pg. 43).`,
            `Runes: up to ${etched} etched at a time, with DC ${dc}; all have your level, counteract rank ${counteract} (Impossible Magic pg. 43).`))
        const wanted = level >= 4 ? Math.floor(level / 2) - 1 : 0
        const known = formulas.filter((f) => isPropertyRune(f, level)).length
        if (known < wanted) note('equipment', tr(
            `Runic Crafter: até este nível você aprende ${wanted} fórmula(s) de runa de propriedade de arma ou armadura, de até o seu nível; no livro de fórmulas há ${known}. Escolha o que falta em Equipamento; as fundamentais você já sabe (Impossible Magic pg. 43).`,
            `Runic Crafter: by this level you learn ${wanted} weapon or armor property rune formula(s), of up to your level; your formula book has ${known}. Choose what's missing under Equipment; you already know the fundamental ones (Impossible Magic pg. 43).`), 'RUNE_FORMULAS')
        if (abp && level >= 7) note('class', tr('Runic Optimization: o dano extra pede uma runa striking na arma, que a Automatic Bonus Progression tira do jogo; combine com o mestre (Impossible Magic pg. 43).',
            'Runic Optimization: the extra damage needs a striking rune on the weapon, which Automatic Bonus Progression removes; settle it with your GM (Impossible Magic pg. 43).'))
    } else {
        const etched = 1 + upTo([9, 17], level)
        note(slotOf(RUNESMITH_DEDICATION) ?? 'class', tr(
            `Runesmith Dedication: CD de classe de Runesmith ${dc}; ${etched > 1 ? `até ${etched} runas gravadas (etched) ao mesmo tempo` : 'uma runa gravada (etched) por vez'}. Solitary Invocation (1 ação): invoca uma runa sua a até 30 pés (Impossible Magic pg. 90).`,
            `Runesmith Dedication: Runesmith class DC ${dc}; ${etched > 1 ? `up to ${etched} etched runes at a time` : 'one etched rune at a time'}. Solitary Invocation (1 action): invoke one of your runes within 30 feet (Impossible Magic pg. 90).`))
    }
    const lexicon = slotOf('feat:feat-9215')
    if (lexicon) note(lexicon, tr('Living Lexicon: a cada dia você pode trocar uma runa do repertório por outra do mesmo nível; a ficha mostra as escolhidas aqui (Impossible Magic pg. 53).',
        'Living Lexicon: each day you can swap one rune in your repertoire for another of the same level; the sheet shows the ones chosen here (Impossible Magic pg. 53).'))
    const ammunition = slotOf('feat:feat-9199')
    if (ammunition) note(ammunition, tr(`Overloaded Ammunition: por dia, duas munições viram ${level >= 14 ? 'greater explosive ammunition' : 'explosive ammunition'} com CD ${dc}; elas não entram no Equipamento (Impossible Magic pg. 51).`,
        `Overloaded Ammunition: each day, two pieces of ammunition become ${level >= 14 ? 'greater explosive ammunition' : 'explosive ammunition'} with DC ${dc}; they are not added to Equipment (Impossible Magic pg. 51).`))
    const word = slotOf('feat:feat-9217')
    if (word) note(word, tr('Forge New Word: escolha uma magia de até 4º rank que se lance com 1 ou 2 ações e dê nome à runa; o Criador não a pede, então anote-a (Impossible Magic pg. 53).',
        'Forge New Word: choose a spell of 4th rank or lower that takes 1 or 2 actions to cast and name your rune; the Builder doesn\'t ask for it, so note it (Impossible Magic pg. 53).'))
    return notes
}
