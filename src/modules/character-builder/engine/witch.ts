// Regras da Witch que o catálogo não estrutura: lições, caldeirão, golpes do Witch's Armaments e o que o familiar aprende por
// talento (Player Core pp. 178–191).
import { tr } from '../../../i18n'
import type { RuleEntry } from '../rules/types'
import type { BuildState } from '../types'
import type { NaturalAttack } from './optionChoices'
import type { Rank, Warning } from './types'

type Taken = { entry: RuleEntry; slot: string; level: number }
type Choices = BuildState['choices']

/**
 * O tipo de cada lição, pelo nível do talento que a abre (2 básica, 6 maior, 10 principal), e as magias que o familiar aprende com
 * ela (mais de uma = à escolha), pelo id da AON: Player Core pg. 185; Howl of the Wild pg. 62 (Flock, Shark); Rival Academies pg. 45
 * (Bargains, Favors, Memory, Vows); Dark Archive Remastered pg. 159 (Decay); Pathfinder #169 pg. 75 (Calamity); Legends pg. 32
 * (Frozen Queen).
 */
const LESSONS: Record<string, { level: 2 | 6 | 10; spells: number[] }> = {
    'lesson-12': { level: 2, spells: [1566] }, 'lesson-16': { level: 2, spells: [1675] }, 'lesson-17': { level: 2, spells: [1457, 1550, 1561, 1642] },
    'lesson-18': { level: 2, spells: [1686] }, 'lesson-19': { level: 2, spells: [1611] }, 'lesson-20': { level: 2, spells: [1632] },
    'lesson-21': { level: 6, spells: [1590] }, 'lesson-22': { level: 6, spells: [1464] }, 'lesson-23': { level: 6, spells: [1753] },
    'lesson-26': { level: 6, spells: [1575] }, 'lesson-27': { level: 6, spells: [1584] }, 'lesson-28': { level: 6, spells: [1525] },
    'lesson-31': { level: 6, spells: [1563] }, 'lesson-32': { level: 6, spells: [1656] }, 'lesson-33': { level: 6, spells: [2769] },
    'lesson-11': { level: 10, spells: [1750] }, 'lesson-24': { level: 10, spells: [1645] }, 'lesson-25': { level: 10, spells: [1526] },
    'lesson-34': { level: 10, spells: [1692] },
}
const lessonOf = (entry: RuleEntry) => (entry.type === 'lesson' ? LESSONS[entry.aon?.id ?? ''] : undefined)

/** A lição cabe no talento que a pede? Lição desconhecida passa: quem confere é o jogador. */
export const lessonFits = (entry: RuleEntry, maxLevel: number | undefined): boolean => (lessonOf(entry)?.level ?? 0) <= (maxLevel ?? Infinity)

/** Basic, Greater e Major Lesson (Player Core pp. 186–189): o tipo de lição de cada um e "Choose a different lesson each time". */
export function lessonWarnings(lesson: RuleEntry, slot: string, maxLevel: number | undefined, taken: Taken[]): Warning[] {
    const out: Warning[] = []
    if (!lessonFits(lesson, maxLevel)) out.push({ code: 'LESSON_LEVEL', level: 'warn', ref: slot, message: lessonOf(lesson)?.level === 10
        ? tr(`${lesson.name} é uma lição principal (major): só o Major Lesson a ensina (Player Core pg. 189).`, `${lesson.name} is a major lesson: only Major Lesson teaches it (Player Core pg. 189).`)
        : tr(`${lesson.name} é uma lição maior (greater): o Basic Lesson só ensina as básicas (Player Core pg. 186).`, `${lesson.name} is a greater lesson: Basic Lesson teaches only basic ones (Player Core pg. 186).`) })
    if (taken.some((t) => t.slot !== slot && t.entry.id === lesson.id)) out.push({ code: 'LESSON_REPEATED', level: 'warn', ref: slot, message: tr(
        `Você já tem a ${lesson.name}; escolha outra lição (Player Core pg. 189).`, `You already have the ${lesson.name}; choose a different lesson (Player Core pg. 189).`) })
    return out
}

export const MAJOR_LESSON = 'feat:feat-5010'
/** Major Lesson: "a second time if you're 14th level or higher, and a third time if you're 18th level or higher" (Player Core pg. 189). */
export function majorLessonWarning(slot: string, level: number, before: number): Warning | undefined {
    const need = [0, 14, 18][before]
    if (need !== undefined && level >= need) return undefined
    return { code: 'MAJOR_LESSON_REPEAT', level: 'warn', ref: slot, message: need === undefined
        ? tr('Major Lesson: no máximo três vezes (Player Core pg. 189).', 'Major Lesson: three times at most (Player Core pg. 189).')
        : tr(`Major Lesson: a ${before + 1}ª vez pede o nível ${need} (Player Core pg. 189).`, `Major Lesson: taking it again (time ${before + 1}) requires level ${need} (Player Core pg. 189).`) }
}

const LESSON_SPELL = 'lessonSpell'
/** Lesson of the Elements (Player Core pg. 185): "your choice of breathe fire, gust of wind, hydraulic push, or pummeling rubble". */
export const lessonSpellOptions = (aon: string | undefined, name: (id: string) => string | undefined) => {
    const spells = LESSONS[aon ?? '']?.spells ?? []
    return spells.length < 2 ? undefined : { flag: LESSON_SPELL, options: spells.map((n) => `spell:spell-${n}`).map((id) => ({ value: id, name: '', label: name(id) ?? ELEMENT_SPELLS[id] ?? id })) }
}
const ELEMENT_SPELLS: Record<string, string> = { // i18n-ok: nome da AON
    'spell:spell-1457': 'Breathe Fire', 'spell:spell-1550': 'Gust of Wind', 'spell:spell-1561': 'Hydraulic Push', 'spell:spell-1642': 'Pummeling Rubble',
}

const SPELL_RANK: Record<number, number> = {
    1566: 1, 1675: 1, 1457: 1, 1550: 1, 1561: 1, 1642: 1, 1686: 1, 1611: 1, 1632: 1, 1590: 3, 1464: 3, 1753: 3, 1575: 3, 1584: 3, 1525: 3,
    1563: 3, 1656: 3, 2769: 3, 1750: 5, 1645: 6, 1526: 6, 1692: 5, 1479: 6,
}

/**
 * As magias que o familiar aprende por talento, fora da conta do nível e mesmo fora da lista da tradição: a da lição (Player Core
 * pg. 185: "You gain this spell even if it's not on your tradition's spell list") e a Cursed Metamorphosis do Rites of
 * Transfiguration (pg. 190).
 */
export function taughtByFeats(taken: { entry: RuleEntry; slot: string }[], choices: Choices): { id: string; rank: number; from: string }[] {
    return taken.flatMap(({ entry, slot }) => {
        const spells = entry.id === 'feat:feat-5017' ? [1479] : lessonOf(entry)?.spells ?? []
        const raw = choices[`${slot}/choice:${LESSON_SPELL}`]
        const n = spells.length > 1 ? spells.find((s) => raw && 'value' in raw && raw.value === `spell:spell-${s}`) : spells[0]
        return n ? [{ id: `spell:spell-${n}`, rank: SPELL_RANK[n], from: entry.name }] : []
    })
}

/** A perícia do patrono: na Witch Dedication, "if you were already trained in it, you instead become trained in a skill of your choice" (Player Core pg. 222). */
export const patronSkill = (entry: RuleEntry): string | undefined => (entry.type !== 'patron' ? undefined
    : (entry.rules ?? []).flatMap((r) => (r.key === 'ActiveEffectLike' && r.value === 1 && typeof r.path === 'string' ? /^system\.skills\.([a-z]+)\.rank$/.exec(r.path)?.[1] ?? [] : []))[0])

/* ---------- Witch's Armaments ---------- */

export const ARMAMENTS = 'feat:feat-4995'
const ARMAMENT_NAMES: Record<string, string> = { nails: 'eldritch nails', teeth: 'iron teeth', hair: 'living hair' }
/** O ataque escolhido, pelo nome que os pré-requisitos citam ("Living Hair", Pathfinder #166 pg. 74). */
export const armamentName = (choices: Choices, slot: string): string | undefined => {
    const raw = choices[`${slot}/choice:witchsArmaments`]
    return raw && 'value' in raw ? ARMAMENT_NAMES[raw.value] : undefined
}
export const isArmamentName = (lower: string) => Object.values(ARMAMENT_NAMES).includes(lower)

const HAIR = "Living Hair (Witch's Armaments)" // i18n-ok: nome da AON
const DEADLY_HAIR = 'feat:feat-2690', HEXED_LOCKS = 'feat:feat-2691', DEMONS_HAIR = 'feat:feat-2746', WILD_ARMAMENTS = 'feat:feat-5414'
/**
 * O golpe de cabelo com os talentos que o mudam: Syu Tak-Nwa's Deadly Hair (1d6 e grapple) e Hexed Locks (reach), Pathfinder #166 pg.
 * 74; Demon's Hair (um passo de dado, versatile S e reach, ou sweep se já tinha reach), Pathfinder #168 pg. 75. E os espinhos do Wild
 * Witch's Armaments (Howl of the Wild pg. 63: 1d4 perfurante, 15 pés, grupo dardo). A Ficha acha os traços pelo nome do golpe em
 * `api/_lib/natural-attacks.js`: combinação nova pede uma linha lá.
 */
export function hairStrikes(attacks: NaturalAttack[], taken: { entry: RuleEntry }[]): NaturalAttack[] {
    const got = (id: string) => taken.find((t) => t.entry.id === id)?.entry
    const deadly = got(DEADLY_HAIR), locks = got(HEXED_LOCKS), demon = got(DEMONS_HAIR), wild = got(WILD_ARMAMENTS)
    return attacks.flatMap((a) => {
        if (a.name !== HAIR) return [a]
        const from = [...(deadly ? ['Deadly Hair'] : []), ...(locks ? ['Hexed Locks'] : []), ...(demon ? ["Demon's Hair"] : [])] // i18n-ok: nomes da AON
        const die = deadly ? 'd6' : a.die
        const hair: NaturalAttack = !from.length ? a : { ...a, name: `Living Hair (${from.join(', ')})`, die: demon ? (die === 'd6' ? 'd8' : 'd6') : die,
            traits: [...a.traits.filter((t) => t !== 'Unarmed'), ...(deadly ? ['Grapple'] : []), ...(locks || demon ? ['Reach'] : []),
                ...(demon ? ['Versatile S'] : []), ...(demon && locks ? ['Sweep'] : []), 'Unarmed'] }
        return [hair, ...(wild ? [{ name: `Quills (${wild.name})`, source: wild, die: 'd4', damageType: 'Piercing', traits: ['Unarmed'], group: 'Dart', range: 15 }] : [])]
    })
}

/* ---------- Cauldron ---------- */

/**
 * Cauldron (Player Core pg. 186): quatro fórmulas de óleo ou poção de 1º nível, mais uma no 4º nível e a cada dois; por dia, um
 * temporário, dois com mestre e três com lendário na CD de magia. Double, Double (pg. 189) dobra cada um.
 */
export function cauldron(taken: { entry: RuleEntry; level: number }[], level: number, spellRank: Rank): { formulas: number; daily: number } | undefined {
    const at = taken.find((t) => t.entry.id === 'feat:feat-4993')?.level
    if (at === undefined || at > level) return undefined
    let formulas = 4
    for (let l = Math.max(4, at + (at % 2)); l <= level; l += 2) formulas++
    const batch = spellRank >= 4 ? 3 : spellRank >= 3 ? 2 : 1
    return { formulas, daily: batch * (taken.some((t) => t.entry.id === 'feat:feat-5009') ? 2 : 1) }
}

/* ---------- Avisos ---------- */

/** Efeitos que o Criador não calcula, no aviso do talento. */
export const WITCH_NOTES: Record<string, string> = {
    [WILD_ARMAMENTS]: tr('os espinhos do Living Hair já entram nos golpes; com Eldritch Nails, o segundo acerto seguido no mesmo inimigo soma metade do nível em dano cortante, e um crítico com Iron Teeth pede Fortitude ou enjoado 1 (Howl of the Wild pg. 63).',
        'the Living Hair quills are already in your strikes; with Eldritch Nails, the second consecutive hit on the same enemy adds half your level in slashing damage, and an Iron Teeth critical calls for Fortitude or sickened 1 (Howl of the Wild pg. 63).'),
    [DEMONS_HAIR]: tr('com o familiar vivo a até 30 pés, você fica acelerado (quickened), com a ação extra só para um golpe de cabelo; a Ficha não marca isso (Pathfinder #168 pg. 75).',
        'while your familiar is alive within 30 feet, you are quickened, with the extra action only for a hair Strike; the sheet does not track it (Pathfinder #168 pg. 75).'),
    'feat:feat-3633': tr('por dia, o familiar ganha mais uma habilidade, fora do limite: Erudite, Luminous, Medic ou Radiant; anote a do dia (Knights of Lastwall pg. 83).',
        'each day, your familiar gains one more ability, outside the limit: Erudite, Luminous, Medic, or Radiant; note the one for the day (Knights of Lastwall pg. 83).'),
    'feat:feat-7255': tr('truesight constante, a visão dos planos transitivos e o ritual wish não entram na conta; anote-os (War of Immortals pg. 63).',
        'constant truesight, sight into transitive planes, and the wish ritual are not counted; note them (War of Immortals pg. 63).'),
}
