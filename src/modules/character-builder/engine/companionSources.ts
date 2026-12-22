/**
 * De onde vem cada companheiro animal e familiar, e o que cada origem permite. Um companheiro cresce por talento, não por
 * nível: jovem → maduro → ágil ou selvagem → especializado (Player Core pp. 206–211). Familiar: duas habilidades por dia,
 * mais o que a origem soma (Player Core pp. 212–214). Os níveis são os dos talentos no catálogo (`check-builder-companions`).
 */
import { tr } from '../../../i18n'

export type Stage = 'mature' | 'incredible' | 'specialized'
export interface StageStep { stage: Stage; feat: string; level: number }

/** Nome sem o sufixo de classe do catálogo: `Mature Animal Companion (Druid)`. */
export const bareName = (name: string) => name.replace(/\s*\([^)]*\)\s*$/, '').trim().toLowerCase()

const line = (mature: [string, number], incredible: [string, number], specialized?: [string, number]): StageStep[] => [
    { stage: 'mature', feat: mature[0], level: mature[1] }, { stage: 'incredible', feat: incredible[0], level: incredible[1] },
    ...(specialized ? [{ stage: 'specialized' as const, feat: specialized[0], level: specialized[1] }] : []),
]
const DRUID = line(['Mature Animal Companion (Druid)', 4], ['Incredible Companion (Druid)', 8], ['Specialized Companion (Druid)', 14])
const RANGER = line(['Mature Animal Companion (Ranger)', 6], ['Incredible Companion (Ranger)', 10], ['Specialized Companion (Ranger)', 16])
const BEASTMASTER = line(['Mature Beastmaster Companion', 4], ['Incredible Beastmaster Companion', 8], ['Specialized Beastmaster Companion', 14])

interface AnimalLine {
    steps: StageStep[]
    /** "Contrary to the usual rules … this feat can grant you a second animal companion". */
    extra?: boolean
    /** Estágios que a própria origem já dá (a montaria do Apocalypse Rider começa madura e ágil ou selvagem). */
    starts?: Stage[]
}

/** Talento que dá um companheiro animal → sua linha. `animal companion` do Ranger troca a linha em `animalLine`. */
const ANIMAL: Record<string, AnimalLine> = {
    'animal companion': { steps: DRUID },
    'spirit companion': { steps: [...DRUID.slice(0, 2), { stage: 'specialized', feat: 'Specialized Spirit Companion', level: 14 }] },
    'demon-hunting companion': { steps: RANGER }, // o Wylderheart usa os talentos do Ranger
    'beastmaster dedication': { steps: BEASTMASTER, extra: true },
    'undead master dedication': { steps: BEASTMASTER, extra: true },
    'additional companion': { steps: BEASTMASTER, extra: true },
    'cavalier dedication': { steps: line(['Impressive Mount', 4], ['Incredible Mount', 8], ['Specialized Mount', 14]) },
    'unicorn rider dedication': { steps: line(['Impressive Unicorn', 4], ['Incredible Mount', 8], ['Specialized Mount', 14]) },
    'faithful steed': { steps: line(['Loyal Warhorse', 6], ['Imposing Destrier', 10], ['Auspicious Mount', 16]) },
    'steed ally': { steps: line(['Loyal Warhorse', 6], ['Imposing Destrier', 10], ['Auspicious Mount', 16]) },
    "commander's companion": { steps: line(['Battle-Tested Companion', 6], ['Battle-Hardened Companion', 10], ['Peerless Mascot Companion', 16]) },
    'animal trainer dedication': { steps: line(['Mature Trained Companion', 6], ['Splendid Companion', 12], ['Specialized Companion', 18]) },
    'mammoth lord dedication': { steps: line(['Mature Megafauna Companion', 6], ['Incredible Megafauna Companion', 8], ['Specialized Megafauna Companion', 14]), extra: true },
    'drake rider dedication': { steps: line(['Mature Dragon Companion', 4], ['Incredible Dragon Companion', 8]) },
    'apocalypse rider dedication': { steps: [], starts: ['mature', 'incredible'] },
}

export const animalLine = (origin: string, className?: string): AnimalLine | undefined => {
    const name = bareName(origin)
    return name === 'animal companion' && className === 'Ranger' ? { steps: RANGER } : ANIMAL[name]
}

/** "to a maximum of four total companions from all sources" (Additional Companion, Player Core 2 pg. 188). */
export const MAX_ANIMALS = 4

/** Talentos que valem para todos os companheiros ("All of your animal companions grow up"). */
const FOR_ALL = new Set(BEASTMASTER.map((s) => bareName(s.feat)))
export const advancesAll = (feat: string) => FOR_ALL.has(bareName(feat))

const STAGE_FEATS: Record<Stage, RegExp> = {
    mature: /^(?:mature (?:animal companion|beastmaster companion|companion|undead companion|trained companion|megafauna companion|dragon companion)|impressive (?:mount|unicorn)|loyal warhorse|battle-tested companion)$/,
    incredible: /^(?:incredible (?:animal companion|beastmaster companion|companion|undead companion|mount|megafauna companion|dragon companion)|nimble companion|savage companion|splendid companion|imposing destrier|battle-hardened companion)$/,
    specialized: /^(?:specialized (?:animal companion|beastmaster companion|companion|undead companion|mount|megafauna companion|spirit companion)|auspicious mount|peerless mascot companion)$/,
}
export const stageOf = (feat: string): Stage | undefined => (Object.keys(STAGE_FEATS) as Stage[]).find((s) => STAGE_FEATS[s].test(bareName(feat)))

/** Sem origem (o mestre deu): o menor nível em que alguma linha chega a cada estágio. */
export const FREE_ANIMAL_LEVELS: Record<Stage, number> = { mature: 4, incredible: 8, specialized: 14 }

interface FamiliarSource {
    /** Habilidades por dia da origem, no lugar das duas de sempre. */
    base?: number
    /** Já ter um familiar faz deste talento um Enhanced Familiar. */
    enhances?: boolean
    extra?: number
    /** Habilidades sempre presentes, fora do limite. */
    always?: string[]
    /** Uma destas, fora do limite. */
    freeOne?: string[]
    note?: string
}

const FAMILIAR: Record<string, FamiliarSource> = {
    'familiar': {}, 'witch dedication': {}, 'improved familiar attunement': {}, 'marine ally': {}, 'mask familiar': {},
    'animal accomplice': {}, 'rat familiar': {}, 'hyena familiar': {}, 'corgi mount': {}, 'bonded companion': {}, 'bug friends': {},
    "crocodile's twin": {}, 'wortwitch': { freeOne: ['Plant', 'Fungus'] },
    'elemental familiar (kineticist)': {}, 'spirit familiar (animist)': {},
    // Player Core pg. 127: "your choice of either the plant or fungus familiar ability; this doesn't count against your usual limit".
    'leshy familiar': { freeOne: ['Plant', 'Fungus'] },
    // Player Core 2 pg. 63: construct permanente, fora do limite.
    'alchemical familiar': { always: ['Construct'] },
    'familiar master dedication': { enhances: true },
    'emissary familiar': { enhances: true, extra: 2, note: tr('Uma das habilidades tem de ser Synchronize Spirit.', 'One of the abilities must be Synchronize Spirit.') },
    'draconic familiar': { base: 4, note: tr('Uma das habilidades tem de ser Dragon.', 'One of the abilities must be Dragon.') },
    'star orb': { note: tr('Innate Surge está sempre entre as habilidades e conta no limite.', 'Innate Surge is always one of the abilities and counts toward the limit.') },
    'glyph familiar': { base: 1, always: ['Construct', 'Flier', 'Tough'] },
    'undead familiar': { base: 1, note: tr('Não pode ter habilidade que troque o traço da criatura (Construct, Dragon…).', 'It can’t have an ability that changes the creature’s trait (Construct, Dragon…).') },
}

export const familiarSource = (origin: string): FamiliarSource | undefined => FAMILIAR[origin.trim().toLowerCase()]
    ?? (/^(?:elemental|spirit) familiar\b/i.test(origin.trim()) ? undefined : FAMILIAR[bareName(origin)])

/** Talento → habilidades por dia "instead of two". */
const FAMILIAR_BASE: Record<string, number> = {
    'enhanced familiar': 4, 'familiar sage dedication': 4, 'adaptive mask familiar': 4, 'enhanced psychopomp familiar': 4,
    'basic witchcraft': 3, 'incredible familiar': 6, 'enhanced glyph familiar': 2, 'enhanced undead familiar': 3,
}

/** Habilidades por dia pelas origens e talentos (sem as da classe Witch nem as da tese). */
export function familiarBase(origins: string[], feats: string[]): number {
    const sources = origins.flatMap((o) => familiarSource(o) ?? [])
    // Glyph e Undead Familiar dão uma só; com outra origem de familiar, valem as duas de sempre.
    const start = sources.length ? Math.max(...sources.map((s) => s.base ?? 2)) : 2
    const enhanced = sources.length > 1 && sources.some((s) => s.enhances) ? 4 : 0
    const extra = sources.reduce((n, s) => n + (s.extra ?? 0), 0) + (feats.some((f) => bareName(f) === 'reincarnated companion') ? 2 : 0)
    return Math.max(start, enhanced, ...feats.map((f) => FAMILIAR_BASE[bareName(f)] ?? 0)) + extra
}

/** O que cada habilidade exige (texto da AON; Player Core pp. 212–214, Player Core 2 pg. 170). */
export const ABILITY_NEEDS: Record<string, { abilities?: string[]; level?: number }> = {
    'construct': { abilities: ['Tough'] }, 'elemental': { abilities: ['Resistance'] }, 'kinspeech': { abilities: ['Speech'], level: 6 },
    'major resistance': { abilities: ['Resistance'], level: 8 }, "master's form": { abilities: ['Manual Dexterity', 'Speech'] }, // i18n-ok: nome de habilidade da AON
    'toolbearer': { abilities: ['Manual Dexterity'] }, 'item delivery': { abilities: ['Manual Dexterity'] }, 'lab assistant': { abilities: ['Manual Dexterity'] }, // i18n-ok: nome de habilidade da AON
}
/** "A familiar can have no more than one ability that changes its creature trait" (Player Core pg. 212). */
export const TRAIT_ABILITIES = new Set(['construct', 'dragon', 'elemental', 'fungus', 'plant'])
