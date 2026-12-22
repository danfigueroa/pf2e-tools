// Arquétipos de classe: a escolha de nível 1 muda a classe e exige sua dedicação no talento de classe do 2º nível.
// Cada vínculo usa o id da entrada da AON, inclusive quando o instinto tem o mesmo nome do arquétipo.
import type { Choice } from '../types'
import type { AttributeKey, RuleEntry } from '../rules/types'
import { CLASS_CHOICE_TYPES } from './classChoices'

export const CLASS_ARCHETYPE = 'class-archetype'
export const BLOODRAGER = 'archetype:archetype-283'
export const WAR_MAGE = 'archetype:archetype-331'
export const PALATINE_DETECTIVE = 'archetype:archetype-306'
export const RUNELORD = 'archetype:archetype-303'
export const WARRIOR_OF_LEGEND = 'archetype:archetype-286'
export const SENESCHAL = 'archetype:archetype-284'
/** Manifest will (War of Immortals pg. 63), o truque de maldição do Seneschal no lugar do patrono. */
export const MANIFEST_WILL = 'spell:spell-2147'
/** Fraqueza amaldiçoada do Warrior of Legend (War of Immortals pg. 66): escolha entre os três tipos físicos. */
export const CURSED_WEAKNESS = 'class-archetype:weakness'
export const CURSED_WEAKNESS_TYPES = ['bludgeoning', 'piercing', 'slashing'] as const
/** Diehard (Player Core pg. 254), talento de bônus do Warrior of Legend. */
export const DIEHARD = 'feat:feat-5140'
/** Advanced School Spell (Player Core pg. 203): o Runelord ganha de bônus no 8º nível. */
export const ADVANCED_SCHOOL_SPELL = 'feat:feat-5036'
/** Quick Identification (Player Core pg. 248): a metodologia Esoterica concede. */
export const QUICK_IDENTIFICATION = 'feat:feat-5195'

interface ClassArchetype {
    className: string
    dedication: string
    /** Subclasse concedida; o Warrior of Legend não troca subclasse nenhuma. */
    subclass?: string
    /** Escolha de classe que o arquétipo tira: a já feita fica guardada, sem efeito. */
    drops?: string
}

export const CLASS_ARCHETYPES: Record<string, ClassArchetype> = {
    // War of Immortals pg. 60 (Archetypes.aspx?ID=283).
    [BLOODRAGER]: { className: 'Barbarian', dedication: 'feat:feat-7239', subclass: 'instinct:instinct-14' },
    // Battlecry! pg. 68 (Archetypes.aspx?ID=331).
    [WAR_MAGE]: { className: 'Wizard', dedication: 'feat:feat-7976', subclass: 'arcane-school:arcane-school-22', drops: 'arcane-thesis' },
    // Divine Mysteries pg. 288 (Archetypes.aspx?ID=306): a metodologia Esoterica no lugar das outras.
    [PALATINE_DETECTIVE]: { className: 'Investigator', dedication: 'feat:feat-7557', subclass: 'methodology:methodology-9' },
    // Rival Academies pg. 114 (Archetypes.aspx?ID=303): a School of Thassilonian Rune Magic como escola arcana.
    [RUNELORD]: { className: 'Wizard', dedication: 'feat:feat-7482', subclass: 'arcane-school:arcane-school-25', drops: 'arcane-thesis' },
    // War of Immortals pg. 66 (Archetypes.aspx?ID=286).
    [WARRIOR_OF_LEGEND]: { className: 'Fighter', dedication: 'feat:feat-7261' },
    // War of Immortals pg. 62 (Archetypes.aspx?ID=284).
    [SENESCHAL]: { className: 'Witch', dedication: 'feat:feat-7247' },
}

/** O arquétipo cuja subclasse é esta (a subclasse só vale com ele). */
export const archetypeOfSubclass = (id: string | undefined) =>
    id ? Object.entries(CLASS_ARCHETYPES).find(([, a]) => a.subclass === id)?.[0] : undefined

export function selectedClassArchetype(choice: Choice | undefined, cls: RuleEntry | undefined) {
    if (!choice || !('id' in choice) || !cls || CLASS_ARCHETYPES[choice.id]?.className !== cls.name) return undefined
    return choice.id
}

/** Altera só o retrato compilado da classe. Remover o arquétipo recupera as escolhas do rascunho. */
export function adjustedClass(cls: RuleEntry | undefined, archetype: string | undefined): RuleEntry | undefined {
    if (!cls?.class) return cls
    const c = cls.class
    if (archetype === BLOODRAGER) {
        return { ...cls, class: { ...c, trainedSkills: { fixed: ['athletics', 'medicine'], additional: 2 } } }
    }
    if (archetype === WARRIOR_OF_LEGEND) {
        // War of Immortals pg. 66: "You aren't trained in heavy armor … You don't gain Shield Block as a class feature. You are
        // trained in both Acrobatics and Athletics, rather than one or the other."
        const skills = { ...c.trainedSkills, fixed: [...new Set([...(c.trainedSkills?.fixed ?? []), 'acrobatics', 'athletics'])] }
        delete skills.choices
        return { ...cls, class: { ...c, defenses: { ...c.defenses, heavy: 0 }, trainedSkills: skills,
            features: (c.features ?? []).filter((f) => f.name !== 'Shield Block') } }
    }
    if (archetype === RUNELORD) {
        // Rival Academies pg. 114: "Instead of an arcane thesis, you gain a personal rune."
        const features = (c.features ?? []).map((f) => (f.name === 'Arcane Thesis' ? { ...f, name: 'Personal Rune' } : f))
        return { ...cls, class: { ...c, features } }
    }
    if (archetype !== WAR_MAGE) return cls
    const replaced = ['Arcane Bond', 'Arcane Thesis', 'Defensive Robes']
    const features = (c.features ?? []).filter((f) => !replaced.includes(f.name))
    return { ...cls, class: { ...c, defenses: { ...c.defenses, light: 1, medium: 1 },
        attacks: { ...c.attacks, martial: c.attacks?.simple },
        features: [{ level: 1, name: 'War Magic' }, ...features] } }
}

/** Avenger (War of Immortals pg. 58): o racket faz do Rogue o arquétipo de classe. */
export const AVENGER = 'racket:racket-10'

/**
 * Atributo-chave alternativo da subclasse. Rogue: "Dexterity or an option from rogue's racket" (Player Core pg. 162);
 * Ruffian, Scoundrel e Mastermind (Player Core pp. 165-166; os legados do Core Rulebook pg. 180 e do Advanced Player's
 * Guide pg. 106), Avenger (War of Immortals pg. 58) e Eldritch Trickster ("the spellcasting ability score for the
 * multiclass archetype you chose", Advanced Player's Guide pg. 106: os três atributos de conjuração).
 */
export const SUBCLASS_KEY_ATTRIBUTES: Record<string, AttributeKey[]> = {
    'racket:racket-1': ['str'], 'racket:racket-7': ['str'],
    'racket:racket-2': ['cha'], 'racket:racket-8': ['cha'],
    'racket:racket-5': ['int'], 'racket:racket-6': ['int'],
    'racket:racket-4': ['int', 'wis', 'cha'],
    [AVENGER]: ['str'],
}

/**
 * Mente subconsciente do Psychic: "This choice will determine your key attribute" (Dark Archive Remastered pp. 9 e 15–16; os
 * legados nas mesmas páginas do Dark Archive). Ao contrário do racket, não abre opção: fixa o atributo.
 */
const SUBCONSCIOUS_KEY: Record<string, AttributeKey> = Object.fromEntries(
    (['cha', 'int', 'int', 'cha'] as const).flatMap((key, i) => [i + 1, i + 5].map((n) => [`subconscious-mind:subconscious-mind-${n}`, key])))

/** Battle Harbinger (Divine Mysteries pg. 272): a doutrina Battle Creed faz do Cleric o arquétipo de classe. */
export const BATTLE_CREED = 'doctrine:doctrine-6'

/** Munitions Master (Battlecry! pg. 64): a inovação Light Mortar faz do Inventor o arquétipo de classe. */
export const LIGHT_MORTAR = 'innovation:innovation-4'

/** Vindicator (War of Immortals pg. 64): o hunter's edge Vindication faz do Ranger o arquétipo de classe. */
export const VINDICATION = 'hunters-edge:hunters-edge-7'

/** Subclasse que exige uma divindade, como a característica Deity do Cleric ("You must choose a deity"). */
export const DEITY_SUBCLASSES = new Set([AVENGER, VINDICATION])

/**
 * Dedicações que pedem uma divindade e treinam a perícia dela: "You become trained in Religion and your deity's associated
 * skill" (Cleric, Player Core pg. 217 e Core Rulebook pg. 224; Champion, Player Core 2 pg. 177 e Core Rulebook pg. 223).
 */
export const DEITY_DEDICATIONS = new Set(['feat:feat-5066', 'feat:feat-694', 'feat:feat-6196', 'feat:feat-686'])

/** Subclasses escolhidas no estado (`class-choice:<tipo>`), só as do tipo da classe: uma escolha de outra classe fica guardada sem valer. */
export const chosenSubclasses = (choices: Record<string, Choice>, className: string | undefined) =>
    new Set(Object.entries(choices).flatMap(([k, c]) => {
        const type = k.startsWith('class-choice:') ? k.slice(13) : undefined
        return type && 'id' in c && CLASS_CHOICE_TYPES[type]?.className === className ? [c.id] : []
    }))

/**
 * Nome da AON para característica que o catálogo lista com o rótulo do Foundry: com "(Level 15)" a especialização maior não
 * dobrava, e "Anvil's Hardness" não era o Juggernaut para as salvaguardas da Iniciativa (Guns & Gears Remastered pg. 15).
 */
const FEATURE_NAMES: Record<string, string> = {
    'class-feature:class-feature-498': 'Resolve', 'class-feature:class-feature-499': 'Alertness', 'class-feature:class-feature-506': 'Juggernaut',
}
export function namedFeatures(cls: RuleEntry | undefined): RuleEntry | undefined {
    if (!cls?.class?.features) return cls
    const features = cls.class.features.map((f) => {
        const name = FEATURE_NAMES[f.id ?? ''] ?? f.name.replace(/^(Greater Weapon Specialization|Light Armor Mastery) \(.+\)$/, '$1')
        return name === f.name ? f : { ...f, name }
    })
    return { ...cls, class: { ...cls.class, features } }
}

/** Ajustes da subclasse no retrato da classe: atributo-chave e, nos arquétipos de classe por subclasse, perícias e características. */
export function subclassAdjustedClass(cls: RuleEntry | undefined, subclasses: Set<string>): RuleEntry | undefined {
    if (!cls?.class) return cls
    let c = cls.class
    const keys = [...subclasses].flatMap((id) => SUBCLASS_KEY_ATTRIBUTES[id] ?? [])
    if (keys.length && c.keyAttribute?.length) c = { ...c, keyAttribute: [...new Set([...c.keyAttribute, ...keys])] }
    const fixed = [...subclasses].map((id) => SUBCONSCIOUS_KEY[id]).find(Boolean)
    if (fixed) c = { ...c, keyAttribute: [fixed] }
    if (subclasses.has(AVENGER) && cls.name === 'Rogue') {
        // "trained in Intimidation, Religion, Stealth, the divine skill … and … 3 plus your Intelligence modifier, instead of
        // your normal starting skill proficiencies"; "You do not gain the surprise attack class feature".
        c = { ...c, trainedSkills: { ...c.trainedSkills, additional: 3 }, features: (c.features ?? []).filter((f) => f.name !== 'Surprise Attack') }
    }
    if (subclasses.has(BATTLE_CREED) && cls.name === 'Cleric') {
        // "You don't gain the Resolute Faith class feature. You don't gain the Miraculous Spell class feature."
        c = { ...c, features: (c.features ?? []).filter((f) => f.name !== 'Resolute Faith' && f.name !== 'Miraculous Spell') }
    }
    if (subclasses.has(LIGHT_MORTAR) && cls.name === 'Inventor') {
        // "Inventive Expertise: You gain this class feature at 7th level instead of 9th"; "Inventive Mastery: … at 15th level
        // instead of 17th".
        const moved: Record<string, number> = { 'Inventive Expertise': 7, 'Inventive Mastery': 15 }
        c = { ...c, features: (c.features ?? []).map((f) => (moved[f.name] ? { ...f, level: moved[f.name] } : f)).sort((a, b) => a.level - b.level) }
    }
    if (subclasses.has(VINDICATION) && cls.name === 'Ranger') {
        // "You are trained in Religion instead of Nature."
        const fixed = (c.trainedSkills?.fixed ?? []).map((k) => (k === 'nature' ? 'religion' : k))
        c = { ...c, trainedSkills: { ...c.trainedSkills, fixed } }
    }
    return c === cls.class ? cls : { ...cls, class: c }
}

/**
 * Arquétipos de classe que entram pela subclasse e que o motor não modela como escolha própria (CLASS_ARCHETYPES):
 * cada um diz "You must select X Dedication as your 2nd-level class feat". Os ajustes dos que estão em
 * `MODELED_SUBCLASS_DEDICATIONS` (compile.ts) são aplicados; os outros avisam na dedicação.
 */
export const SUBCLASS_DEDICATIONS: Record<string, { archetype: string; dedication: string; source: string }> = {
    'racket:racket-10': { archetype: 'Avenger', dedication: 'feat:feat-7232', source: 'War of Immortals pg. 58' },
    'hunters-edge:hunters-edge-7': { archetype: 'Vindicator', dedication: 'feat:feat-7256', source: 'War of Immortals pg. 64' },
    'doctrine:doctrine-6': { archetype: 'Battle Harbinger', dedication: 'feat:feat-7505', source: 'Divine Mysteries pg. 272' },
    'innovation:innovation-4': { archetype: 'Munitions Master', dedication: 'feat:feat-7958', source: 'Battlecry! pg. 64' },
    'way:way-5': { archetype: 'Spellshot', dedication: 'feat:feat-3267', source: 'Guns & Gears pg. 140' },
    'way:way-11': { archetype: 'Spellshot', dedication: 'feat:feat-8772', source: 'Guns & Gears pg. 140' },
}

type SubclassGrant = { id: string; level: number; source: string }
const given = (source: string, options: Record<string, number[]>): Record<string, SubclassGrant[]> =>
    Object.fromEntries(Object.entries(options).map(([id, feats]) => [id, feats.map((n) => ({ id: `feat:feat-${n}`, level: 1, source }))]))

/** Talentos que a subclasse concede em certo nível, fora das listas da classe (carregados pelas referências do catálogo). */
export const SUBCLASS_GRANTS: Record<string, SubclassGrant[]> = {
    // Moderate Creed: "You gain Reactive Strike as a cleric feat" (Divine Mysteries pg. 272; Reactive Strike, Player Core pg. 144).
    [BATTLE_CREED]: [{ id: 'feat:feat-5832', level: 9, source: 'Moderate Creed' }],
    // O texto da opção diz "You gain the X feat" e o catálogo vem sem a regra. Legado / Remaster.
    // Methodologies: Advanced Player's Guide pp. 57–58; Player Core 2 pp. 103–104.
    ...given('Alchemical Sciences', { 'methodology:methodology-1': [752], 'methodology:methodology-5': [5117] }),
    ...given('Empiricism', { 'methodology:methodology-2': [1449], 'methodology:methodology-6': [5938] }),
    ...given('Forensic Medicine', { 'methodology:methodology-3': [2128, 760], 'methodology:methodology-7': [6483, 5125] }),
    ...given('Interrogation', { 'methodology:methodology-4': [2139], 'methodology:methodology-8': [5184] }),
    // Musa Warrior: Advanced Player's Guide pg. 112; Player Core pg. 98. Doutrinas: Core Rulebook pp. 119–120; Player Core pg. 112.
    ...given('Warrior', { 'muse:muse-4': [1633], 'muse:muse-8': [4576] }),
    ...given('Cloistered Cleric', { 'doctrine:doctrine-2': [265], 'doctrine:doctrine-4': [4644] }),
    ...given('Warpriest', { 'doctrine:doctrine-3': [839], 'doctrine:doctrine-5': [5212] }),
    // Ordens druídicas legadas ("You also gain the X druid feat") e do Remaster (Player Core pp. 125–126; Severed at the Root pg. 72).
    ...given('Animal', { 'druidic-order:druidic-order-1': [311], 'druidic-order:druidic-order-8': [4708] }),
    ...given('Leaf', { 'druidic-order:druidic-order-2': [312], 'druidic-order:druidic-order-9': [4710] }),
    ...given('Storm', { 'druidic-order:druidic-order-3': [314], 'druidic-order:druidic-order-10': [4712] }),
    ...given('Wild', { 'druidic-order:druidic-order-4': [316] }),
    ...given('Untamed', { 'druidic-order:druidic-order-11': [4713] }),
    ...given('Cultivation', { 'druidic-order:druidic-order-12': [4710] }),
    ...given('Spore', { 'druidic-order:druidic-order-13': [4710] }),
    ...given('Flame', { 'druidic-order:druidic-order-5': [2970] }),
    ...given('Stone', { 'druidic-order:druidic-order-6': [2972] }),
    ...given('Wave', { 'druidic-order:druidic-order-7': [2971] }),
    // Divine Mysteries pp. 284 e 286; Secrets of Magic pg. 39.
    ...given('Ash', { 'mystery:mystery-20': [6057] }),
    ...given('Time', { 'mystery:mystery-22': [6056] }),
    // Fey: Fey Gift Spells (1º) dá Magical Understudy e Fey Mischief (7º), Magical Adept, "despite not meeting the prerequisite
    // level" (Impossible Magic pg. 75; legado, Secrets of Magic pg. 65).
    'eidolon:eidolon-22': [{ id: 'feat:feat-9231', level: 1, source: 'Fey Gift Spells' }, { id: 'feat:feat-9255', level: 7, source: 'Fey Mischief' }],
    'eidolon:eidolon-8': [{ id: 'feat:feat-2896', level: 1, source: 'Fey Gift Spells' }, { id: 'feat:feat-2920', level: 7, source: 'Fey Mischief' }],
    ...given('Sparkling Targe', { 'hybrid-study:hybrid-study-3': [839] }),
}

/** Atributo da CD de classe que a subclasse troca: Spellshot, "You use Intelligence for your class DC" (Guns & Gears pg. 140). */
export const SUBCLASS_CLASS_DC: Record<string, AttributeKey> = { 'way:way-5': 'int', 'way:way-11': 'int' }
