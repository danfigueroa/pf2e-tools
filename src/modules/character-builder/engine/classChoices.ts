// Escolhas de classe (subclasse): doutrina, racket, metodologia, consciência… Cada tipo da AON pertence a uma classe e é
// uma escolha só, no nível da característica que a abre (o texto de cada classe na AON: "choose a …"). Os tipos com
// várias escolhas por nível (ikons, epítetos, táticas, runas, aparições) seguem a contagem do texto de cada classe
// (`COUNTED_CHOICE_TYPES`). As lições da Witch vêm de talentos (`witch.ts`).
import { tr } from '../../../i18n'
import type { RuleEntry } from '../rules/types'
import { tacticTier, type TacticTier } from './commander'

interface ChoiceType { className: string; label: string; feature: RegExp }

/** Tipo da AON → classe dona e a característica que abre a escolha (pelo nome). */
export const CLASS_CHOICE_TYPES: Record<string, ChoiceType> = {
    'arcane-school': { className: 'Wizard', label: tr('Escola arcana', 'Arcane school'), feature: /arcane school/i },
    bloodline: { className: 'Sorcerer', label: tr('Linhagem', 'Bloodline'), feature: /bloodline/i },
    cause: { className: 'Champion', label: tr('Causa', 'Cause'), feature: /cause/i },
    'conscious-mind': { className: 'Psychic', label: tr('Mente consciente', 'Conscious mind'), feature: /conscious mind/i },
    'subconscious-mind': { className: 'Psychic', label: tr('Mente subconsciente', 'Subconscious mind'), feature: /subconscious mind/i },
    doctrine: { className: 'Cleric', label: tr('Doutrina', 'Doctrine'), feature: /doctrine/i },
    'druidic-order': { className: 'Druid', label: tr('Ordem druídica', 'Druidic order'), feature: /order/i },
    eidolon: { className: 'Summoner', label: tr('Eidolon', 'Eidolon'), feature: /eidolon/i },
    'grim-fascination': { className: 'Necromancer', label: tr('Fascínio sombrio', 'Grim fascination'), feature: /fascination/i },
    'hunters-edge': { className: 'Ranger', label: tr("Hunter's Edge", "Hunter's Edge"), feature: /hunter's edge/i },
    'hybrid-study': { className: 'Magus', label: tr('Estudo híbrido', 'Hybrid study'), feature: /hybrid study/i },
    implement: { className: 'Thaumaturge', label: tr('Implemento', 'Implement'), feature: /implement/i },
    innovation: { className: 'Inventor', label: tr('Inovação', 'Innovation'), feature: /innovation/i },
    instinct: { className: 'Barbarian', label: tr('Instinto', 'Instinct'), feature: /instinct/i },
    methodology: { className: 'Investigator', label: tr('Metodologia', 'Methodology'), feature: /methodology/i },
    muse: { className: 'Bard', label: tr('Musa', 'Muse'), feature: /muse/i },
    mystery: { className: 'Oracle', label: tr('Mistério', 'Mystery'), feature: /myster/i },
    patron: { className: 'Witch', label: tr('Patrono', 'Patron'), feature: /patron/i },
    practice: { className: 'Animist', label: tr('Prática', 'Practice'), feature: /practice/i },
    racket: { className: 'Rogue', label: tr('Racket', 'Racket'), feature: /racket/i },
    'research-field': { className: 'Alchemist', label: tr('Campo de pesquisa', 'Research field'), feature: /research field/i },
    style: { className: 'Swashbuckler', label: tr('Estilo', 'Style'), feature: /style/i },
    way: { className: 'Gunslinger', label: tr('Caminho', 'Way'), feature: /\bway\b/i },
    // Player Core pg. 192: uma tese no 1º nível.
    // Rage of Elements pg. 13: o primeiro elemento; os outros vêm do portão duplo e do Fork the Path (`featureChoices.ts`).
    element: { className: 'Kineticist', label: tr('Elemento', 'Element'), feature: /kinetic gate/i },
    'arcane-thesis': { className: 'Wizard', label: tr('Tese arcana', 'Arcane thesis'), feature: /arcane thesis/i },
}

/**
 * Escolhas contadas: cada degrau abre `count` vagas no nível da característica (ou em `level`, quando a contagem é
 * de tabela). `sameLevel`: só opções do nível do degrau (epíteto raiz 3, domínio 7, soberania 15).
 */
interface CountStep { feature?: RegExp; level?: number; count: number; sameLevel?: boolean
    /** Táticas: o maior grupo que o degrau aceita. */
    tier?: TacticTier }
export const COUNTED_CHOICE_TYPES: Record<string, { className: string; label: string; steps: CountStep[]; upToLevel?: boolean
    /** Vagas antes destas: a do 1º nível já está em `CLASS_CHOICE_TYPES`. */
    after?: number }> = {
    // Dark Archive (Remastered) pg. 31: Second e Third Implement, de tipos diferentes dos anteriores.
    implement: { className: 'Thaumaturge', label: tr('Implemento', 'Implement'), after: 1, steps: [
        { feature: /^second implement$/i, count: 1 }, { feature: /^third implement$/i, count: 1 }] },
    // War of Immortals pg. 28: "Select three ikons".
    ikon: { className: 'Exemplar', label: tr('Ikon', 'Ikon'), steps: [{ feature: /ikons/i, count: 3 }] },
    // War of Immortals pg. 28: Root, Dominion e Sovereignty Epithet, uma de cada.
    epithet: { className: 'Exemplar', label: tr('Epíteto', 'Epithet'), steps: [
        { feature: /^root epithet$/i, count: 1, sameLevel: true }, { feature: /^dominion epithet$/i, count: 1, sameLevel: true },
        { feature: /^sovereignty epithet$/i, count: 1, sameLevel: true }] },
    // Battlecry! pg. 21: folio com cinco táticas; Expert, Master e Legendary Tactician somam duas cada e abrem o grupo delas.
    tactic: { className: 'Commander', label: tr('Tática', 'Tactic'), steps: [
        { feature: /^tactics$/i, count: 5, tier: 1 }, { feature: /^expert tactician$/i, count: 2, tier: 2 }, { feature: /^master tactician$/i, count: 2, tier: 3 },
        { feature: /^legendary tactician$/i, count: 2, tier: 4 }] },
    // Impossible Magic pg. 43 (Runic Repertoire): 4 runas no 1º, 6 no 5º, 8 no 9º, 10 no 13º e 12 no 17º; runa até o nível.
    'runesmith-rune': { className: 'Runesmith', label: tr('Runa', 'Rune'), upToLevel: true, steps: [
        { level: 1, count: 4 }, { level: 5, count: 2 }, { level: 9, count: 2 }, { level: 13, count: 2 }, { level: 17, count: 2 }] },
    // War of Immortals pg. 10: duas aparições; Third e Fourth Apparition somam uma cada (escolha das preparações diárias).
    apparition: { className: 'Animist', label: tr('Aparição', 'Apparition'), steps: [
        { feature: /^apparition attunement$/i, count: 2 }, { feature: /^third apparition$/i, count: 1 }, { feature: /^fourth apparition$/i, count: 1 }] },
}

export interface ClassChoiceSlot {
    key: string
    type: string
    level: number
    label: string
    options: RuleEntry[]
    /** Uma de várias vagas do mesmo tipo (ikons, táticas…), não a subclasse. */
    counted?: boolean
    /** Vaga de tática: o maior grupo que ela aceita. */
    tier?: TacticTier
    /** Divine Access: domínios do mistério; a tela busca as divindades que têm um deles (a lista não vem no núcleo). */
    domains?: string[]
}

/** Slots de escolha de classe para a classe escolhida, com o nível da característica que os abre. */
export function classChoiceSlots(cls: RuleEntry | undefined, options: RuleEntry[]): ClassChoiceSlot[] {
    if (!cls) return []
    const features = cls.class?.features ?? []
    const out: ClassChoiceSlot[] = []
    for (const [type, spec] of Object.entries(CLASS_CHOICE_TYPES)) {
        if (spec.className.toLowerCase() !== cls.name.toLowerCase()) continue
        const level = features.find((f) => spec.feature.test(f.name))?.level ?? 1
        const list = options.filter((o) => o.type === type)
        if (list.length) out.push({ key: `class-choice:${type}`, type, level, label: spec.label, options: list })
    }
    for (const [type, spec] of Object.entries(COUNTED_CHOICE_TYPES)) {
        if (spec.className.toLowerCase() !== cls.name.toLowerCase()) continue
        const list = options.filter((o) => o.type === type)
        if (!list.length) continue
        let n = spec.after ?? 0
        for (const step of spec.steps) {
            const level = step.level ?? (step.feature ? features.find((f) => step.feature!.test(f.name))?.level : undefined)
            if (level === undefined) continue
            const opts = step.sameLevel ? list.filter((o) => o.level === level) : spec.upToLevel ? list.filter((o) => (o.level ?? 0) <= level)
                : step.tier ? list.filter((o) => tacticTier(o.id) <= step.tier!) : list
            for (let i = 0; i < step.count; i++) {
                n++
                out.push({ key: `class-choice:${type}:${n}`, type, level, label: `${spec.label} ${n}`, options: opts.length ? opts : list, counted: true, ...(step.tier ? { tier: step.tier } : {}) })
            }
        }
    }
    return out
}

/**
 * Path to Perfection do Monk (Player Core 2 pg. 114): Fortitude, Reflexos ou Vontade vai a mestre; o Second escolhe OUTRA
 * a mestre; o Third leva uma das duas a lendário. O texto diz "the chosen saving throw", então vira escolha por nível.
 */
export const SAVE_CHOICE_FEATURES: { name: RegExp; rank: 3 | 4 }[] = [
    { name: /^path to perfection$/i, rank: 3 },
    { name: /^second path to perfection$/i, rank: 3 },
    { name: /^third path to perfection$/i, rank: 4 },
]
