// Escolhas que o texto de uma característica de classe pede e que não são a subclasse: a bênção do Champion, as
// modificações do Inventor, o método do Necromancer, o portão do Kineticist… Sem entrada aqui (ou em `classChoices.ts`),
// a característica aparece como "automática" e a escolha não existe em lugar nenhum.
import { CONSTRUCT_EIDOLONS } from './summoner'
import { lessonSpellOptions } from './witch'
import { tr } from '../../../i18n'
import type { RuleEntry } from '../rules/types'
import type { BuildState } from '../types'
import type { ClassChoiceSlot } from './classChoices'
import type { FeatSlot } from './slots'
import type { Rank, RulesIndex } from './types'
import { schoolBranchOptions } from './arcaneSchool'
import { evolutionOptions, INSTINCT_CHOICES, INSTINCT_DETAIL, instinctAbilityOptions, INSTINCT_KEY } from './barbarian'
import { junctionHint } from './kineticist'
import { ADEPT_KEY, dedicationImplement, IMPLEMENT_INITIATE, laterAdepts, PARAGON_KEY, WAND_DAMAGE } from './thaumaturge'
import { RUNIC_TATTOO, tattooOptions } from './runesmith'
import { BOOST_WEAPON_KEY, INNOVATION_WEAPON_KEY, innovationWeapons, manifoldPick, modificationFits, SUIT_KEY, type InnovationHost, type Restriction } from './inventor'

export interface FeatureOption {
    value: string
    /** Nome da regra, em inglês como no catálogo: é o que a ficha publicada e os pré-requisitos leem. */
    name: string
    label: string
    /** O que a opção faz, em uma linha. */
    hint?: string
    /** Só numa armadura ou arma assim (modificação do Inventor). */
    only?: Restriction
}

export interface FeatureChoice {
    key: string
    level: number
    label: string
    options: FeatureOption[]
    chosen?: string
    /** De onde ler as opções por extenso. */
    read: { name: string; id?: string }
    /** Prefixo na ficha ("Implement Adept: Weapon"); sem ele, vai só o nome da opção. */
    prefix?: string
}

type Choices = BuildState['choices']
const valueOf = (choices: Choices, key: string) => { const raw = choices[key]; return raw && 'value' in raw ? raw.value : undefined }
const slugOf = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

/* ---------- Champion ---------- */

/** Blessing of the Devoted (Player Core 2 pg. 86). */
export const BLESSINGS: FeatureOption[] = [
    { value: 'armament', name: 'Blessed Armament', label: 'Blessed Armament', hint: tr(
        'Uma arma ganha o efeito de especialização crítica e uma runa: fearsome, ghost touch, returning, shifting ou vitalizing. Arma e runa mudam nas preparações diárias.',
        'One weapon gains its critical specialization effect and a rune: fearsome, ghost touch, returning, shifting, or vitalizing. You can change both during daily preparations.') },
    { value: 'shield', name: 'Blessed Shield', label: 'Blessed Shield', hint: tr(
        'Nas suas mãos, o escudo tem a runa reinforcing do seu nível; se já tem, a Dureza sobe 1.',
        'In your hands, a shield has the reinforcing rune for your level; if it already does, its Hardness increases by 1.') },
    { value: 'swiftness', name: 'Blessed Swiftness', label: 'Blessed Swiftness', hint: tr(
        '+5 pés de Deslocamento (status), ou para a montaria; aliados na aura têm +2 nas defesas contra reações ao movimento deles.',
        '+5-foot status bonus to Speed, or to your mount; allies in your aura get +2 to defenses against reactions triggered by their movement.') },
]

/* ---------- Inventor ---------- */

const RESTRICTION: Record<Restriction, string> = {
    power: tr('só Power Suit', 'Power Suit only'), subterfuge: tr('só Subterfuge Suit', 'Subterfuge Suit only'),
    ranged: tr('só à distância', 'ranged only'), melee: tr('só corpo a corpo', 'melee only'), simple: tr('só arma simples', 'simple weapon only'),
    onehand: tr('só arma de uma mão', 'one-handed weapon only'), 'light-onehand': tr('só corpo a corpo de uma mão', 'one-handed melee only'), thrown: tr('só de arremesso', 'thrown only'),
}
const mods = (...list: (string | [string, Restriction])[]): FeatureOption[] => list.map((m) => {
    const [name, only] = typeof m === 'string' ? [m, undefined] : m
    return { value: slugOf(name), name, label: only ? `${name} (${RESTRICTION[only]})` : name, ...(only ? { only } : {}) }
})
type Tier = 'initial' | 'breakthrough' | 'revolutionary'
/** Modificações por inovação (Guns & Gears Remastered pp. 16–20; Light Mortar, Battlecry! pg. 64). As do constructo ficam em `construct.ts`. */
const MODIFICATIONS: Record<string, Record<Tier, FeatureOption[]>> = {
    Armor: {
        initial: mods('Harmonic Oscillator', 'Metallic Reactance', ['Muscular Exoskeleton', 'power'], 'Otherworldly Protection', 'Phlogistonic Regulator', 'Speed Boosters', ['Subtle Dampeners', 'subterfuge']),
        breakthrough: mods('Antimagic Plating', ['Camouflage Pigmentation', 'subterfuge'], 'Dense Plating', 'Enhanced Resistance', ['Heavy Construction', 'power'], 'Hyper Boosters', 'Layered Mesh', 'Tensile Absorption'),
        revolutionary: mods('Automated Impediments', 'Energy Barrier', 'Incredible Resistance', ['Multisensory Mask', 'subterfuge'], ['Perfect Fortification', 'power'], 'Physical Protections', 'Rune Capacity'),
    },
    Weapon: {
        initial: mods(['Blunt Shot', 'ranged'], ['Complex Simplicity', 'simple'], ['Dynamic Weighting', 'light-onehand'], ['Entangling Form', 'melee'], ['Hampering Spikes', 'melee'], ['Hefty Composition', 'melee'],
            'Modular Head', ['Pacification Tools', 'melee'], ['Razor Prongs', 'melee'], 'Segmented Frame', 'Advanced Design'),
        breakthrough: mods(['Advanced Rangefinder', 'ranged'], ['Aerodynamic Construction', 'melee'], ['Inconspicuous Appearance', 'melee'], ['Integrated Gauntlet', 'onehand'], 'Manifold Alloy', ['Rope Shot', 'ranged'], ['Tangle Line', 'thrown']),
        revolutionary: mods('Attack Refiner', 'Deadly Strike', 'Enhanced Damage', ['Extensible Weapon', 'melee'], 'Impossible Alloy', 'Momentum Enhancer', ['Omnirange Stabilizers', 'ranged'], 'Rune Capacity'),
    },
    'Light Mortar': {
        initial: mods('Contained Shrapnel', 'Enhanced Shrapnel', 'Spring-Loaded'),
        breakthrough: mods('Blanching Chamber', 'Earthbreaker', 'Narrow Blast'),
        revolutionary: mods('Enhanced Damage', 'Impossible Alloy', 'Precise Blast'),
    },
}
/** Offensive Boost (Guns & Gears Remastered pg. 15). O do constructo fica com ele, em Companheiros. */
const OFFENSIVE_BOOSTS: FeatureOption[] = ([
    ['Chill', tr('frio', 'cold')], ['Ignition', tr('fogo', 'fire')], ['Jolt', tr('eletricidade', 'electricity')], ['Momentum', tr('contundente', 'bludgeoning')],
    ['Saws', tr('cortante', 'slashing')], ['Spike', tr('perfurante', 'piercing')], ['Vitriol', tr('ácido', 'acid')],
] as const).map(([name, type]) => ({ value: slugOf(name), name: `Offensive Boost: ${name}`, label: `${name} (${type})` }))

const innovationOf = (choices: Choices, rules: RulesIndex) => { const raw = choices['class-choice:innovation']; return raw && 'id' in raw ? rules.get(raw.id) : undefined }
const SUITS: FeatureOption[] = [
    { value: 'power', name: 'Power Suit', label: 'Power Suit', hint: tr('CA +5, DES máx. +1, testes −2, −5 pés, Força +3, Volume 2.', 'AC +5, Dex cap +1, check −2, −5 feet, Strength +3, Bulk 2.') },
    { value: 'subterfuge', name: 'Subterfuge Suit', label: 'Subterfuge Suit', hint: tr('CA +2, DES máx. +4, testes −1, sem penalidade de Deslocamento, Volume 1.', 'AC +2, Dex cap +4, check −1, no Speed penalty, Bulk 1.') },
]
const hostOf = (choices: Choices, rules: RulesIndex, inventory: BuildState['inventory']): InnovationHost => {
    const kind = innovationOf(choices, rules)?.name
    const key = valueOf(choices, INNOVATION_WEAPON_KEY)
    return { suit: kind === 'Armor' ? valueOf(choices, SUIT_KEY) : undefined, weapon: kind === 'Weapon' ? innovationWeapons(inventory, rules).find((w) => w.key === key)?.entry : undefined }
}
export const MODIFICATION_KEYS: [Tier, string][] = [['initial', 'class-choice:feature-modification-initial'], ['breakthrough', 'class-choice:feature-modification-breakthrough'], ['revolutionary', 'class-choice:feature-modification-revolutionary']]

/* ---------- Kineticist (Rage of Elements pp. 13–14) ---------- */

const JUNCTIONS: [string, string, string][] = [
    ['critical', 'Critical Blast', tr('Explosão crítica', 'Critical blast')], ['resistance', 'Elemental Resistance', tr('Resistência elemental', 'Elemental resistance')],
    ['impulse', 'Impulse Junction', tr('Junção de impulso', 'Impulse junction')], ['aura', 'Aura Junction', tr('Junção de aura', 'Aura junction')],
    ['skill', 'Skill Junction', tr('Junção de perícia', 'Skill junction')],
]
const THRESHOLD = /gate's threshold$/i
const thresholdKey = (level: number) => `class-choice:feature-threshold-${level}`
/** Mercy (Player Core 2 pg. 95): cada tipo diz que condições a lay on hands pode neutralizar. */
const MERCIES: FeatureOption[] = [
    { value: 'body', name: 'Mercy of the Body', label: tr('Do corpo (blinded, dazzled, deafened, enfeebled, sickened)', 'Of the Body (blinded, dazzled, deafened, enfeebled, sickened)') },
    { value: 'grace', name: 'Mercy of Grace', label: tr('Da graça (clumsy, grabbed, paralyzed)', 'Of Grace (clumsy, grabbed, paralyzed)') },
    { value: 'mind', name: 'Mercy of the Mind', label: tr('Da mente (fleeing, frightened, stupefied)', 'Of the Mind (fleeing, frightened, stupefied)') },
]

/** Acclimated Mount (Battlecry! pg. 71): aquático pede natação e céu pede voo da montaria. */
const MOUNT_TERRAINS: FeatureOption[] = ([
    ['aquatic', tr('Aquático', 'Aquatic')], ['arctic', tr('Ártico', 'Arctic')], ['desert', tr('Deserto', 'Desert')], ['forest', tr('Floresta', 'Forest')],
    ['mountain', tr('Montanha', 'Mountain')], ['plains', tr('Planície', 'Plains')], ['sky', tr('Céu', 'Sky')], ['swamp', tr('Pântano', 'Swamp')], ['underground', tr('Subterrâneo', 'Underground')],
] as const).map(([value, label]) => ({ value, label, name: `Acclimated Mount: ${value.charAt(0).toUpperCase()}${value.slice(1)}` }))

export const GATE_KEY = 'class-choice:feature-gate'

export const JUNCTION_KEY = 'class-choice:feature-junction-'

/** Níveis em que a classe ganha um Gate's Threshold. */
const thresholds = (cls: RuleEntry) => (cls.class?.features ?? []).filter((f) => THRESHOLD.test(f.name)).map((f) => f.level)

/** Mais elementos: o segundo do portão duplo e um a cada "Fork the Path". */
export function elementSlots(cls: RuleEntry | undefined, choices: Choices, options: RuleEntry[]): ClassChoiceSlot[] {
    if (cls?.name !== 'Kineticist') return []
    const list = options.filter((o) => o.type === 'element')
    const slot = (n: number, level: number): ClassChoiceSlot => ({ key: `class-choice:element:${n}`, type: 'element', level, counted: true, options: list,
        label: level === 1 ? tr('Segundo elemento', 'Second element') : tr('Elemento novo', 'New element') })
    return [
        ...(valueOf(choices, GATE_KEY) === 'dual' ? [slot(2, 1)] : []),
        ...thresholds(cls).filter((l) => valueOf(choices, thresholdKey(l)) === 'fork').map((l) => slot(l, l)),
    ]
}

/* ---------- Tabela por classe ---------- */

export interface FeatureContext {
    cls: RuleEntry | undefined
    choices: Choices
    classChoices: (ClassChoiceSlot & { chosen?: string })[]
    rules: RulesIndex
    inventory?: BuildState['inventory']
}

export function featureChoices({ cls, choices, classChoices, rules, inventory = [] }: FeatureContext): FeatureChoice[] {
    if (!cls) return []
    const out: FeatureChoice[] = []
    const feature = (re: RegExp) => (cls.class?.features ?? []).find((f) => re.test(f.name))
    const add = (re: RegExp, key: string, options: FeatureOption[], over: Partial<FeatureChoice> = {}) => {
        const f = feature(re)
        if (!f || !options.length) return
        out.push({ key, level: f.level, label: f.name, options, chosen: valueOf(choices, key), read: { name: f.name, id: f.id }, ...over })
    }
    const without = (options: FeatureOption[], used: (string | undefined)[]) => options.filter((o) => !used.includes(o.value))

    if (cls.name === 'Champion') add(/^blessing of the devoted$/i, 'class-choice:feature-blessing', BLESSINGS)

    if (cls.name === 'Barbarian') {
        // "Select an animal from the Animal Instincts table", o dragão, o elemento… (Player Core 2 pp. 74–75; Rage of Elements pg. 54).
        const instinct = rules.get(classChoices.find((c) => c.key === INSTINCT_KEY)?.chosen)
        const own = INSTINCT_CHOICES[instinct?.name ?? '']
        if (own) add(own.at === 'instinct' ? /^instinct$/i : /^raging resistance$/i, own.key, own.options, { label: own.label, read: { name: instinct!.name, id: instinct!.id } })
    }

    // Voice of Nature (Player Core pg. 122): o talento escolhido entra como concedido.
    if (cls.name === 'Druid') add(/^voice of nature$/i, 'class-choice:feature-voice-of-nature', [
        { value: 'animal', name: 'Voice of Nature: Animal Empathy', label: 'Animal Empathy', hint: tr('Fala com animais e pode fazer Request.', 'You can communicate with animals and Request from them.') },
        { value: 'plant', name: 'Voice of Nature: Plant Empathy', label: 'Plant Empathy', hint: tr('Fala com plantas e pode fazer Request.', 'You can communicate with plants and Request from them.') },
    ])

    // Fatal Method (Impossible Magic pp. 27 e 29).
    if (cls.name === 'Necromancer') add(/^fatal method$/i, 'class-choice:feature-fatal-method', [
        { value: 'puppeteer', name: 'Puppeteer', label: 'Puppeteer', hint: tr('Ação Consume Thrall (recupera 1 Ponto de Foco por dia) e um thrall a mais por create thrall.', 'Consume Thrall action (regain 1 Focus Point per day) and one extra thrall when you cast create thrall.') },
        { value: 'reaper', name: 'Reaper', label: 'Reaper', hint: tr('Treino em armas marciais e armadura média (especialista no 11º e no 13º) e Strike grátis depois de create thrall.', 'Trained in martial weapons and medium armor (expert at 11th and 13th) and a free Strike after create thrall.') },
    ])

    if (cls.name === 'Thaumaturge') {
        // Dark Archive (Remastered) pg. 31: adept no 7º em um dos dois implementos; o 11º dá ao outro; paragon no 17º em um dos dois.
        const implementsNow = classChoices.filter((c) => c.type === 'implement' && c.level < 15 && c.chosen)
            .map((c) => rules.get(c.chosen)).filter((e): e is RuleEntry => !!e).map((e) => ({ value: slugOf(e.name), name: e.name, label: e.name }))
        add(/^implement adept$/i, ADEPT_KEY, implementsNow, { prefix: 'Implement Adept' })
        add(/^implement paragon$/i, PARAGON_KEY, implementsNow, { prefix: 'Implement Paragon' })
        // Wand (pg. 41): um tipo de dano "when you gain this implement" e outro no adept; o paragon tem os três.
        const wand = classChoices.find((c) => c.type === 'implement' && rules.get(c.chosen)?.name === 'Wand')
        if (wand) {
            const read = { name: 'Wand', id: wand.chosen }
            const first = 'class-choice:feature-wand-damage', second = 'class-choice:feature-wand-damage-2'
            out.push({ key: first, level: wand.level, label: tr('Wand: tipo de dano', 'Wand: damage type'), options: WAND_DAMAGE, chosen: valueOf(choices, first), read })
            const adept = valueOf(choices, ADEPT_KEY) === 'wand' ? feature(/^implement adept$/i)?.level : laterAdepts(choices, classChoices, rules).find((a) => a.name === 'Wand')?.level
            if (adept) out.push({ key: second, level: adept, label: tr('Wand: segundo tipo de dano', 'Wand: second damage type'),
                options: without(WAND_DAMAGE, [valueOf(choices, first)]), chosen: valueOf(choices, second), read })
        }
    }

    if (cls.name === 'Inventor') {
        const innovation = innovationOf(choices, rules)
        const own = MODIFICATIONS[innovation?.name ?? '']
        if (own) {
            const read = { name: innovation!.name, id: innovation!.id }
            const manifold = manifoldPick(choices)
            const host = hostOf(choices, rules, inventory)
            // "You can choose an initial modification … instead if you prefer" (pg. 15): o degrau de cima aceita os de baixo.
            const tier = (at: number, options: FeatureOption[]) => {
                const others = [...MODIFICATION_KEYS.filter((_, i) => i !== at).map(([, key]) => valueOf(choices, key)), manifold]
                const owned = new Set(others.filter((v): v is string => !!v))
                const below = [...MODIFICATION_KEYS.slice(0, at).map(([, key]) => valueOf(choices, key)), ...(at ? [manifold] : [])]
                return without(options, below).filter((o) => modificationFits(o.value, o.only, host, owned))
            }
            if (innovation!.name === 'Armor') add(/^innovation$/i, SUIT_KEY, SUITS, { label: tr('Traje da inovação', 'Innovation suit'), read })
            if (innovation!.name === 'Weapon') {
                const weapons = innovationWeapons(inventory, rules).map((w) => ({ value: w.key, name: `Innovation: ${w.name}`, label: w.name }))
                add(/^innovation$/i, INNOVATION_WEAPON_KEY, weapons, { label: tr('Arma que é a inovação', 'Weapon that is your innovation'), read })
            }
            add(/^innovation$/i, MODIFICATION_KEYS[0][1], tier(0, own.initial), { label: tr('Modificação inicial', 'Initial modification'), read })
            add(/^breakthrough innovation$/i, MODIFICATION_KEYS[1][1], tier(1, [...own.breakthrough, ...own.initial]), { label: tr('Modificação de avanço', 'Breakthrough modification'), read })
            add(/^revolutionary innovation$/i, MODIFICATION_KEYS[2][1], tier(2, [...own.revolutionary, ...own.breakthrough, ...own.initial]),
                { label: tr('Modificação revolucionária', 'Revolutionary modification'), read })
            add(/^offensive boost$/i, 'class-choice:feature-offensive-boost', OFFENSIVE_BOOSTS)
            // "…and to your melee Strikes with one weapon you choose during daily preparations" (pg. 15).
            if (innovation!.name === 'Armor') add(/^offensive boost$/i, BOOST_WEAPON_KEY, innovationWeapons(inventory, rules, true)
                .map((w) => ({ value: w.key, name: `Offensive Boost: ${w.name}`, label: w.name })), { label: tr('Arma com o Offensive Boost', 'Weapon with the Offensive Boost') })
        }
    }

    if (cls.name === 'Kineticist') {
        add(/^kinetic gate$/i, GATE_KEY, [
            { value: 'single', name: 'Single Gate', label: tr('Portão único', 'Single Gate'), hint: tr('Um elemento, dois talentos de impulso dele e a junção de impulso.', 'One element, two of its impulse feats, and its impulse junction.') },
            { value: 'dual', name: 'Dual Gate', label: tr('Portão duplo', 'Dual Gate'), hint: tr('Dois elementos e um talento de impulso de cada.', 'Two elements and one impulse feat for each.') },
        ])
        const used: (string | undefined)[] = []
        for (const f of (cls.class?.features ?? []).filter((x) => THRESHOLD.test(x.name))) {
            const key = thresholdKey(f.level)
            const read = { name: f.name, id: f.id ?? feature(/^gate's threshold$/i)?.id }
            const chosen = valueOf(choices, key)
            out.push({ key, level: f.level, label: f.name, chosen, read, options: [
                { value: 'expand', name: 'Expand the Portal', label: 'Expand the Portal', hint: tr('Um talento de impulso e uma junção de um elemento que você já tem.', 'An impulse feat and a gate junction for an element you already have.') },
                { value: 'fork', name: 'Fork the Path', label: 'Fork the Path', hint: tr('Um elemento novo e um talento de impulso dele.', 'A new element and one of its impulse feats.') },
            ] })
            if (chosen !== 'expand') continue
            const junction = `${JUNCTION_KEY}${f.level}`
            const options = elementsAt(classChoices, rules, f.level).flatMap((e) => JUNCTIONS
                // O portão único já começa com a junção de impulso do primeiro elemento.
                .filter(([id]) => !(id === 'impulse' && valueOf(choices, GATE_KEY) === 'single' && e === elementsAt(classChoices, rules, 1)[0]))
                .map(([id, name, label]) => ({ value: `${slugOf(e)}-${id}`, name: `${name}: ${e}`, label: `${e}: ${label}`, hint: junctionHint(e, id) })))
            if (options.length) out.push({ key: junction, level: f.level, label: tr('Junção do portão', 'Gate junction'), options: without(options, used), chosen: valueOf(choices, junction), read })
            used.push(valueOf(choices, junction))
        }
    }
    return out
}

/** Elementos cinéticos (nomes) até o nível, na ordem em que vieram. */
export const elementsAt = (classChoices: FeatureContext['classChoices'], rules: RulesIndex, level: number): string[] => classChoices
    .filter((c) => c.type === 'element' && c.level <= level && c.chosen).sort((a, b) => a.level - b.level)
    .flatMap((c) => rules.get(c.chosen)?.name ?? [])

/** Vagas de talento que só existem por uma característica, com o traço que o texto exige. */
export function featureFeatSlots({ cls, choices, classChoices, rules }: FeatureContext): FeatSlot[] {
    if (!cls) return []
    // Evolution Feat (Impossible Magic pg. 63): "You select one evolution feat for your eidolon at 1st level".
    const evolution = cls.class?.features?.find((f) => /^evolution feat$/i.test(f.name))
    if (evolution) {
        const slot = (level: number, maxLevel: number, label: string): FeatSlot => ({ key: `evolution-feat-${level}`, kind: 'class', level, maxLevel, label, trait: 'evolution' })
        // Construct: "Choose one additional evolution feat of 6th level or lower" no 7º nível e "of 16th level or lower" no 17º
        // (Reconfigured Evolution e Ultimate Reconfiguration, Impossible Magic pg. 73).
        const construct = CONSTRUCT_EIDOLONS.has(classChoices.find((c) => c.type === 'eidolon')?.chosen ?? '')
        return [slot(evolution.level, evolution.level, evolution.name), ...(construct ? [slot(7, 6, 'Reconfigured Evolution'), slot(17, 16, 'Ultimate Reconfiguration')] : [])]
    }
    // Fury (Player Core 2 pg. 75): "You gain a bonus 1st-level barbarian feat".
    if (cls.name === 'Barbarian' && rules.get(classChoices.find((c) => c.key === INSTINCT_KEY)?.chosen)?.name === 'Fury') {
        return [{ key: 'instinct-feat-1', kind: 'class', level: 1, maxLevel: 1, trait: 'barbarian', label: tr('Talento do instinto Fury', 'Fury instinct feat') }]
    }
    if (cls.name !== 'Kineticist') return []
    const slot = (key: string, level: number, elements: string[], plain: boolean): FeatSlot => ({ key, kind: 'class', level, maxLevel: level, trait: 'impulse',
        label: tr('Talento de impulso', 'Impulse feat'), ...(elements.length ? { elements: elements.map((e) => e.toLowerCase()) } : {}), ...(plain ? { noComposite: true } : {}) })
    const [first, second] = elementsAt(classChoices, rules, 1)
    const dual = valueOf(choices, GATE_KEY) === 'dual'
    return [
        slot('impulse-feat-1', 1, first ? [first] : [], true),
        slot('gate-feat-1', 1, dual ? (second ? [second] : []) : first ? [first] : [], true),
        ...thresholds(cls).map((l) => {
            const fork = valueOf(choices, thresholdKey(l)) === 'fork'
            const fresh = classChoices.filter((c) => c.type === 'element' && c.level === l && c.chosen).flatMap((c) => rules.get(c.chosen)?.name ?? [])
            return slot(`impulse-feat-${l}`, l, fork ? fresh : elementsAt(classChoices, rules, l), fork)
        }),
    ]
}

/** O que a opção escolhida muda na ficha: proficiências e talentos concedidos. */
export const FEATURE_EFFECTS: Record<string, { proficiencies?: { target: string; rank: Rank; level: number }[]; feat?: string }> = {
    'class-choice:feature-fatal-method=reaper': { proficiencies: [
        { target: 'martial', rank: 1, level: 1 }, { target: 'medium', rank: 1, level: 1 }, { target: 'martial', rank: 2, level: 11 }, { target: 'medium', rank: 2, level: 13 }] },
    'class-choice:feature-voice-of-nature=animal': { feat: 'feat:feat-4709' },
    'class-choice:feature-voice-of-nature=plant': { feat: 'feat:feat-4711' },
}

/* ---------- Ranger ---------- */

const listed = (prefix: string, ...list: [string, string][]): FeatureOption[] => list.map(([name, label]) => ({ value: slugOf(name), name: `${prefix}: ${name}`, label }))
/** Favored Terrain (Player Core pg. 158). O bônus só vale no terreno: fica no texto. */
const FAVORED_TERRAINS = listed('Favored Terrain', ['Aquatic', tr('Aquático', 'Aquatic')], ['Arctic', tr('Ártico', 'Arctic')], ['Desert', tr('Deserto', 'Desert')], ['Forest', tr('Floresta', 'Forest')],
    ['Mountain', tr('Montanha', 'Mountain')], ['Plains', tr('Planície', 'Plains')], ['Sky', tr('Céu', 'Sky')], ['Swamp', tr('Pântano', 'Swamp')], ['Underground', tr('Subterrâneo', 'Underground')])
/** Favored Prey (Player Core pg. 159): "choose animals, beasts, dragons, or both fungi and plants". */
const FAVORED_PREY = listed('Favored Prey', ['Animals', tr('Animais', 'Animals')], ['Beasts', tr('Feras', 'Beasts')], ['Dragons', tr('Dragões', 'Dragons')], ['Fungi and Plants', tr('Fungos e plantas', 'Fungi and Plants')])

const INVIGORATIONS = listed('Improved Invigorating Elixir', ['Physical', tr('Física (cego, surdo, drenado, paralisado, lento)', 'Physical (blinded, deafened, drained, paralyzed, slowed)')],
    ['Mental', tr('Mental (confuso, controlado, fugindo, amedrontado, paralisado, lento)', 'Mental (confused, controlled, fleeing, frightened, paralyzed, slowed)')])

/**
 * Talentos que repetem uma escolha de característica: Second Blessing (Player Core 2 pg. 97, "different from your first
 * one"), Devout Blessing (pg. 177) e Manifold Modifications (Guns & Gears Remastered, "another initial modification"). O
 * catálogo traz a escolha sem saber o que já se tem nem qual é a inovação; a chave e os valores são os dele, para a escolha
 * já salva continuar valendo. O ramo ou o pecado da escola arcana segue o mesmo caminho (`arcaneSchool.ts`).
 */
export function featOptions(aon: string | undefined, choices: Choices, rules: RulesIndex, slot = '', inventory: BuildState['inventory'] = []): { flag: string; options: FeatureOption[] } | undefined {
    const native = (flag: string, options: FeatureOption[] = []) => ({ flag, options: options.map((o) => ({ ...o, value: `Compendium.pf2e.classfeatures.Item.${o.name}` })) })
    if (aon === 'feat-5907') return native('blessing', BLESSINGS.filter((b) => b.value !== valueOf(choices, 'class-choice:feature-blessing')))
    if (aon === 'feat-6202') return native('divineAlly', BLESSINGS)
    // A junção de perícia da madeira dá o Terrain Expertise de floresta (Rage of Elements pg. 14).
    if (aon === 'feat-5223' && slot === 'awarded:feat-5223' && Object.entries(choices).some(([key, c]) => key.startsWith(JUNCTION_KEY) && 'value' in c && c.value === 'wood-skill')) {
        return { flag: 'terrain', options: [{ value: 'forest', name: 'Terrain Expertise: Forest', label: tr('Floresta', 'Forest') }] }
    }
    if (aon === 'feat-4866') return { flag: 'favoredTerrain', options: FAVORED_TERRAINS }
    if (aon === 'feat-4874') return { flag: 'favoredPrey', options: FAVORED_PREY }
    // Elemental Evolution (Rage of Elements pg. 54) e Instinct Ability (Player Core 2 pg. 176).
    if (aon === 'feat-4353') return { flag: 'damage', options: evolutionOptions(choices) }
    if (aon === 'feat-6194') return { flag: INSTINCT_DETAIL, options: instinctAbilityOptions(choices, rules) }
    const lessonSpell = lessonSpellOptions(aon, (id) => rules.get(id)?.name)
    if (lessonSpell) return lessonSpell
    const branch = schoolBranchOptions(aon)
    if (branch) return branch
    // "You can select this feat up to three times. Each time, choose a different type of mercy" (Player Core 2 pg. 95).
    if (aon === 'feat-5897') {
        const used = Object.entries(choices).flatMap(([key, c]) => {
            const parent = /^(.+)\/choice:mercy$/.exec(key)?.[1]
            const feat = parent && parent !== slot ? choices[parent] : undefined
            return feat && 'id' in feat && feat.id === 'feat:feat-5897' && 'value' in c ? [c.value] : []
        })
        return { flag: 'mercy', options: MERCIES.filter((m) => !used.includes(m.value)) }
    }
    // Improved Invigorating Elixir (Player Core 2 pg. 67): "You can select this feat a second time to choose a different type".
    if (aon === 'feat-5783') {
        const used = Object.entries(choices).flatMap(([key, c]) => (key.endsWith('/choice:invigoration') && !key.startsWith(`${slot}/`) && 'value' in c ? [c.value] : []))
        return { flag: 'invigoration', options: INVIGORATIONS.filter((o) => !used.includes(o.value)) }
    }
    // Implement Initiate (Dark Archive Remastered pg. 49) com a Wand da dedicação: o tipo de dano do Fling Magic.
    if (aon === IMPLEMENT_INITIATE.slice(5) && dedicationImplement(choices, rules)?.name === 'Wand') return { flag: 'wandDamage', options: WAND_DAMAGE }
    if (aon === RUNIC_TATTOO) return { flag: 'tattoo', options: tattooOptions(choices, rules) }
    if (aon === 'feat-7991') return { flag: 'terrain', options: MOUNT_TERRAINS }
    if (aon === 'feat-3066') {
        const used = MODIFICATION_KEYS.map(([, key]) => valueOf(choices, key))
        const own = MODIFICATIONS[innovationOf(choices, rules)?.name ?? '']
        // O constructo não está na tabela: a modificação dele se escolhe em Companheiros.
        const host = hostOf(choices, rules, inventory)
        return native('modification', own?.initial.filter((m) => !used.includes(m.value) && modificationFits(m.value, m.only, host, new Set())))
    }
    // Basic Modification (Guns & Gears Remastered pg. 49): uma modificação inicial da inovação escolhida na Inventor Dedication.
    if (aon === 'feat-3117') {
        const picked = Object.entries(choices).find(([key]) => key.endsWith('/choice:innovation'))?.[1]
        const own = picked && 'id' in picked ? MODIFICATIONS[rules.get(picked.id)?.name ?? ''] : undefined
        return { flag: 'modification', options: own?.initial ?? [] }
    }
    return undefined
}

/* ---------- Divine Access (Oracle, Player Core 2 pg. 128) ---------- */

export const DIVINE_ACCESS = 'class-choice:divine-access'
export const DIVINE_ACCESS_SPELLS = 3
/** As magias da divindade que entram: todas, se são até três; senão, as escolhidas. */
export function divineAccessChoices(deity: RuleEntry | undefined, level: number, choices: Choices): FeatureChoice[] {
    const spells = [...new Set(deity?.deity?.clericSpells ?? [])]
    if (spells.length <= DIVINE_ACCESS_SPELLS) return []
    const keys = Array.from({ length: DIVINE_ACCESS_SPELLS }, (_, i) => `class-choice:feature-divine-access-${i + 1}`)
    return keys.map((key, i) => {
        const others = keys.filter((k) => k !== key).map((k) => valueOf(choices, k))
        return { key, level, label: tr(`Divine Access: magia ${i + 1}`, `Divine Access: spell ${i + 1}`), chosen: valueOf(choices, key), read: { name: deity!.name, id: deity!.id },
            prefix: 'Divine Access', options: spells.map((name) => ({ value: slugOf(name), name, label: name })).filter((o) => !others.includes(o.value)) }
    })
}
