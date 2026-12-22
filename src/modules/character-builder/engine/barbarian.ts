// O que o instinto do Barbarian pede e soma além da subclasse: o animal e os ataques dele, o tipo de dragão, o elemento, o
// tipo de dano e as tradições da Raging Resistance, e os números da Fúria por nível (Player Core 2 pp. 74–75).
import { tr } from '../../../i18n'
import type { BuildState } from '../types'
import type { FeatureOption } from './featureChoices'
import type { RulesIndex } from './types'

export const INSTINCT_KEY = 'class-choice:instinct'
export const ANIMAL_KEY = 'class-choice:feature-animal'
export const DRAGON_KEY = 'class-choice:feature-dragon'
export const ELEMENT_KEY = 'class-choice:feature-element'
export const GIANT_KEY = 'class-choice:feature-giant-resistance'
export const TRADITIONS_KEY = 'class-choice:feature-superstition-traditions'

type Choices = BuildState['choices']
const slugOf = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
const valueOf = (choices: Choices, key: string) => { const raw = choices[key]; return raw && 'value' in raw ? raw.value : undefined }

const DAMAGE: Record<string, string> = {
    acid: tr('ácido', 'acid'), bludgeoning: tr('contundente', 'bludgeoning'), cold: tr('frio', 'cold'), electricity: tr('eletricidade', 'electricity'),
    fire: tr('fogo', 'fire'), force: tr('força', 'force'), mental: tr('mental', 'mental'), piercing: tr('perfurante', 'piercing'), poison: tr('veneno', 'poison'),
    slashing: tr('cortante', 'slashing'), sonic: tr('sônico', 'sonic'), spirit: tr('espírito', 'spirit'), void: tr('vazio', 'void'),
}
const TRADITION: Record<string, string> = { arcane: tr('arcana', 'arcane'), divine: tr('divina', 'divine'), occult: tr('oculta', 'occult'), primal: tr('primal', 'primal') }
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

/* ---------- Animal (Player Core 2 pg. 74; os de Howl of the Wild estão na mesma página da AON) ---------- */

export interface AnimalAttack { name: string; die: string; damageType: string; traits: string[] }
type Row = [name: string, die: string, damageType: string, traits?: string]
const ANIMALS: Record<string, Row[]> = {
    Ape: [['Fist', 'd10', 'Bludgeoning', 'Grapple']],
    Bear: [['Jaws', 'd10', 'Piercing'], ['Claw', 'd6', 'Slashing', 'Agile']],
    Bull: [['Horn', 'd10', 'Piercing', 'Shove']],
    Cat: [['Jaws', 'd10', 'Piercing'], ['Claw', 'd6', 'Slashing', 'Agile']],
    Deer: [['Antler', 'd10', 'Piercing', 'Grapple']],
    Frog: [['Jaws', 'd10', 'Bludgeoning'], ['Tongue', 'd6', 'Bludgeoning', 'Agile']],
    Shark: [['Jaws', 'd10', 'Piercing', 'Grapple']],
    Snake: [['Fangs', 'd10', 'Piercing', 'Grapple']],
    Wolf: [['Jaws', 'd10', 'Piercing', 'Trip']],
    Ankylosaurus: [['Tail', 'd10', 'Bludgeoning', 'Razing']],
    Ant: [['Mandibles', 'd10', 'Piercing', 'Grapple']],
    Bat: [['Fangs', 'd10', 'Piercing'], ['Wings', 'd4', 'Piercing', 'Parry']],
    Bird: [['Beak', 'd10', 'Piercing'], ['Talon', 'd6', 'Slashing', 'Agile']],
    Brontosaurus: [['Tail', 'd10', 'Bludgeoning', 'Trip']],
    Crab: [['Big Claw', 'd10', 'Bludgeoning', 'Razing'], ['Claw', 'd4', 'Slashing', 'Parry']],
    Crocodile: [['Jaws', 'd10', 'Piercing'], ['Tail', 'd6', 'Bludgeoning', 'Agile']],
    Orca: [['Jaws', 'd8', 'Piercing', 'Forceful']],
    Scorpion: [['Stinger', 'd6', 'Piercing', 'Reach, Venomous'], ['Pincer', 'd4', 'Slashing', 'Parry']],
    Seal: [['Jaws', 'd10', 'Piercing', 'Grapple']],
    // A teia do Spider não causa dano (Special): fica na dica da opção.
    Spider: [['Fangs', 'd8', 'Piercing', 'Grapple, Venomous']],
    Tyrannosaurus: [['Jaws', 'd8', 'Piercing', 'Deadly d12'], ['Tail', 'd6', 'Bludgeoning', 'Agile']],
    Wasp: [['Stinger', 'd4', 'Piercing', 'Backstabber, Deadly d8, Venomous']],
}
const WEB = tr('; teia (4,5 m) sem dano, −10 pés nos Deslocamentos do alvo por 1 rodada', '; web (15 feet) with no damage, –10 feet to the target’s Speeds for 1 round')
const ANIMAL_OPTIONS: FeatureOption[] = Object.entries(ANIMALS).map(([animal, rows]) => ({
    value: slugOf(animal), name: `Animal Instinct: ${animal}`, label: animal,
    hint: rows.map(([name, die, type, traits]) => `${name} 1${die} ${DAMAGE[type.toLowerCase()]}${traits ? ` (${traits.toLowerCase()})` : ''}`).join('; ') + (animal === 'Spider' ? WEB : ''),
}))
/** "increase the damage die size for the unarmed attacks granted by your chosen animal by one step" (pg. 74). */
const STEP: Record<string, string> = { d4: 'd6', d6: 'd8', d8: 'd10', d10: 'd12' }

/* ---------- Dragon ---------- */

/** Player Core 2 pg. 74: o tipo, a tradição e o sopro. */
const CORE_DRAGONS: Record<string, [string, string]> = {
    Adamantine: ['primal', 'bludgeoning'], Conspirator: ['occult', 'poison'], Diabolic: ['divine', 'fire'], Empyreal: ['divine', 'spirit'],
    Fortune: ['arcane', 'force'], Horned: ['primal', 'poison'], Mirage: ['arcane', 'mental'], Omen: ['occult', 'mental'],
}
/** Draconic Codex pg. 206: "your GM might allow you to choose dragons from other sources" (Player Core 2 pg. 74). */
const CODEX_DRAGONS: Record<string, [string, string]> = {
    Barrage: ['arcane', 'force'], Bog: ['primal', 'acid'], Brine: ['primal', 'bludgeoning'], Cinder: ['primal', 'fire'], Cloud: ['primal', 'electricity'],
    Coral: ['primal', 'bludgeoning'], Crystal: ['primal', 'piercing'], Delight: ['divine', 'spirit'], Despair: ['occult', 'sonic'], Executor: ['divine', 'sonic'],
    Forest: ['primal', 'piercing'], Magma: ['primal', 'fire'], Mocking: ['occult', 'bludgeoning'], Oath: ['divine', 'spirit'], Phase: ['arcane', 'force'],
    Requiem: ['divine', 'spirit'], Resurrection: ['divine', 'void'], Rime: ['primal', 'cold'], Rune: ['arcane', 'fire'], Sage: ['occult', 'mental'],
    Sea: ['arcane', 'bludgeoning'], Sky: ['divine', 'electricity'], Sovereign: ['occult', 'mental'], Stormcrown: ['primal', 'electricity'], Time: ['arcane', 'force'],
    Umbral: ['occult', 'void'], Underworld: ['arcane', 'fire'], Vizier: ['occult', 'fire'], Vorpal: ['arcane', 'void'], Wailing: ['arcane', 'sonic'],
    Whisper: ['occult', 'mental'], Wish: ['arcane', 'mental'],
}
/** Core Rulebook pg. 86: a Fúria ganha sempre o traço arcano. */
const LEGACY_DRAGONS: Record<string, string> = {
    Black: 'acid', Blue: 'electricity', Green: 'poison', Red: 'fire', White: 'cold', Brass: 'fire', Bronze: 'electricity', Copper: 'acid', Gold: 'fire', Silver: 'cold',
}
const dragon = (name: string, tradition: string, type: string, note = ''): FeatureOption => ({ value: slugOf(name), name: `Dragon Instinct: ${name}`, label: name,
    hint: tr(`Tradição ${TRADITION[tradition]}, sopro de ${DAMAGE[type]}.${note}`, `${cap(tradition)} tradition, ${type} dragon breath.${note}`) })
const DRAGON_OPTIONS: FeatureOption[] = [
    ...Object.entries(CORE_DRAGONS).map(([n, [t, d]]) => dragon(n, t, d)),
    ...Object.entries(CODEX_DRAGONS).map(([n, [t, d]]) => dragon(n, t, d, tr(' Com aval do Mestre (Draconic Codex pg. 206).', ' With GM permission (Draconic Codex pg. 206).'))),
    ...Object.entries(LEGACY_DRAGONS).map(([n, d]) => dragon(n, 'arcane', d, tr(' Legado (Core Rulebook pg. 86).', ' Legacy (Core Rulebook pg. 86).'))),
]
/** Tipo do sopro pelo slug do dragão; a Ficha usa na Raging Resistance. */
export const DRAGON_BREATH: Record<string, string> = Object.fromEntries([
    ...Object.entries({ ...CORE_DRAGONS, ...CODEX_DRAGONS }).map(([n, [, d]]) => [slugOf(n), d]), ...Object.entries(LEGACY_DRAGONS).map(([n, d]) => [slugOf(n), d])])

/* ---------- Elemental (Rage of Elements pg. 54) ---------- */

const ELEMENTS: Record<string, string[]> = {
    Air: ['electricity', 'slashing'], Earth: ['bludgeoning', 'piercing'], Fire: ['fire'], Metal: ['piercing', 'slashing'], Water: ['bludgeoning', 'cold'], Wood: ['bludgeoning', 'piercing'],
}
const ELEMENT_OPTIONS: FeatureOption[] = Object.entries(ELEMENTS).flatMap(([element, types]) => types.map((type) => ({
    value: `${slugOf(element)}-${type}`, name: `Elemental Instinct: ${element} (${cap(type)})`, label: `${element}: ${DAMAGE[type]}` })))
/** Elemental Evolution (pg. 54): o tipo a mais de cada elemento, além do que não foi escolhido. */
const EVOLUTION: Record<string, string> = { air: 'cold', earth: 'poison', fire: 'cold', metal: 'electricity', water: 'acid', wood: 'poison' }

/** As opções do segundo tipo de dano da Elemental Evolution, pelo elemento e tipo já escolhidos. */
export function evolutionOptions(choices: Choices): FeatureOption[] {
    const picked = [valueOf(choices, ELEMENT_KEY), ...Object.entries(choices).filter(([k]) => k.endsWith(`/choice:${INSTINCT_DETAIL}`)).map(([, c]) => ('value' in c ? c.value : undefined))]
        .find((v) => v && ELEMENT_OPTIONS.some((o) => o.value === v))
    const [element, damage] = picked?.split('-') ?? []
    const types = element ? [...ELEMENTS[cap(element)].filter((t) => t !== damage), EVOLUTION[element]]
        : [...new Set([...Object.values(ELEMENTS).flat(), ...Object.values(EVOLUTION)])]
    return types.map((type) => ({ value: type, name: `Elemental Evolution: ${cap(type)}`, label: DAMAGE[type] }))
}

/* ---------- Raging Resistance ---------- */

const GIANT_OPTIONS: FeatureOption[] = ['cold', 'electricity', 'fire'].map((type) => ({ value: type, name: `Giant Instinct Resistance: ${cap(type)}`, label: cap(DAMAGE[type]) }))
const TRADITION_OPTIONS: FeatureOption[] = ([['arcane', 'occult'], ['arcane', 'primal'], ['divine', 'occult'], ['divine', 'primal']] as const).map(([a, b]) => ({
    value: `${a}-${b}`, name: `Superstition Instinct Resistance: ${cap(a)} and ${cap(b)}`, label: tr(`${cap(TRADITION[a])} e ${TRADITION[b]}`, `${cap(a)} and ${b}`) }))

/** O que cada instinto pede: no 1º, junto com ele; no 9º, com a Raging Resistance. */
export const INSTINCT_CHOICES: Record<string, { key: string; at: 'instinct' | 'resistance'; label: string; options: FeatureOption[] }> = {
    Animal: { key: ANIMAL_KEY, at: 'instinct', label: tr('Animal do instinto', 'Instinct animal'), options: ANIMAL_OPTIONS },
    Dragon: { key: DRAGON_KEY, at: 'instinct', label: tr('Tipo de dragão', 'Dragon type'), options: DRAGON_OPTIONS },
    Elemental: { key: ELEMENT_KEY, at: 'instinct', label: tr('Elemento e tipo de dano', 'Element and damage type'), options: ELEMENT_OPTIONS },
    Giant: { key: GIANT_KEY, at: 'resistance', label: tr('Raging Resistance: tipo de dano', 'Raging Resistance: damage type'), options: GIANT_OPTIONS },
    Superstition: { key: TRADITIONS_KEY, at: 'resistance', label: tr('Raging Resistance: tradições', 'Raging Resistance: traditions'), options: TRADITION_OPTIONS },
}

/* ---------- Dedicação (Player Core 2 pg. 176) ---------- */

/** Escolha da Instinct Ability: o animal, o dragão ou o elemento do instinto que a dedicação já nomeou. */
export const INSTINCT_DETAIL = 'instinctDetail'
/** O instinto da Barbarian Dedication ("You have that instinct for all purposes"). */
export const dedicationInstinct = (choices: Choices, rules: Pick<RulesIndex, 'get'>): string | undefined => Object.entries(choices)
    .flatMap(([k, c]) => (k.endsWith('/choice:instinct') && 'id' in c ? [rules.get(c.id)?.name ?? ''] : 'value' in c && k.endsWith('/choice:instinct') ? [rules.get(c.value)?.name ?? ''] : []))[0]
export const instinctAbilityOptions = (choices: Choices, rules: RulesIndex): FeatureOption[] => {
    const own = INSTINCT_CHOICES[dedicationInstinct(choices, rules) ?? '']
    return own?.at === 'instinct' ? own.options : []
}

/** Os ataques desarmados do animal escolhido. `specialized`: tem a Weapon Specialization, que sobe o dado (só na classe). */
export function animalAttacks(animal: string | undefined, specialized: boolean): AnimalAttack[] {
    const entry = Object.entries(ANIMALS).find(([name]) => slugOf(name) === animal)
    return (entry?.[1] ?? []).map(([name, die, damageType, traits]) => ({
        // O nome leva o animal: "Jaws" e "Claw" sozinhos são de muitas ancestralidades, e `gear-core.js` lê os traços por ele.
        name: `${name} (${entry![0]})`, die: specialized ? STEP[die] : die, damageType, traits: [...(traits ? traits.split(', ') : []), 'Unarmed'],
    }))
}

/* ---------- Números da Fúria ---------- */

/** Dano adicional da Fúria sem especialização, com a Weapon Specialization (7º) e com a Greater (15º). */
export const RAGE_DAMAGE: Record<string, { damage: [number, number, number]; note: string }> = {
    // Player Core 2 pp. 74–75.
    'instinct-8': { damage: [2, 5, 12], note: tr('com os ataques do animal', 'with your animal attacks') },
    'instinct-9': { damage: [4, 8, 16], note: tr('do tipo do sopro do dragão', 'of your dragon breath type') },
    'instinct-10': { damage: [3, 7, 13], note: '' },
    'instinct-11': { damage: [6, 10, 18], note: tr('com arma de um tamanho maior, desajeitado 1', 'with a larger weapon, clumsy 1') },
    'instinct-12': { damage: [3, 7, 13], note: tr('de espírito, com ghost touch', 'spirit, with ghost touch') },
    'instinct-13': { damage: [3, 7, 13], note: '' },
    // Rage of Elements pg. 54.
    'instinct-7': { damage: [4, 6, 12], note: tr('do tipo do elemento', 'of your element type') },
    // War of Immortals pg. 60.
    'instinct-14': { damage: [2, 4, 8], note: tr('mais metade em sangramento persistente', 'plus half as persistent bleed') },
    // Pathfinder #202 pp. 70–71.
    'instinct-15': { damage: [6, 10, 18], note: tr('de veneno', 'poison') },
    'instinct-16': { damage: [6, 10, 18], note: tr('com −10 pés de Deslocamento', 'with –10 feet to Speed') },
}
/** Contra quem se viu conjurar na última hora (Superstition, Player Core 2 pg. 75). */
const SEEN_CASTING = [4, 8, 16]
/** Dano que o Decay sofre no fim de cada turno (Pathfinder #202 pg. 70). */
const ROT = [1, 5, 10]

function resisted(id: string, choices: Choices): string {
    switch (id) {
        case 'instinct-8': return tr('perfurante e cortante', 'piercing and slashing')
        case 'instinct-9': { const breath = DRAGON_BREATH[valueOf(choices, DRAGON_KEY) ?? '']
            return breath ? tr(`perfurante e ${DAMAGE[breath]}`, `piercing and ${breath}`) : tr('perfurante e o tipo do sopro', 'piercing and your dragon breath type') }
        case 'instinct-10': return tr('dano físico de armas', 'physical weapon damage')
        case 'instinct-11': { const type = valueOf(choices, GIANT_KEY)
            return type ? tr(`contundente e ${DAMAGE[type]}`, `bludgeoning and ${type}`) : tr('contundente e o tipo escolhido', 'bludgeoning and the chosen type') }
        case 'instinct-12': return tr('vazio e o dano de mortos-vivos', 'void and damage from undead')
        case 'instinct-13': return tr('dano de magias das duas tradições escolhidas', 'damage from spells of the two chosen traditions')
        case 'instinct-7': return tr('dano de criaturas do elemento e de efeitos com o traço dele', 'damage from creatures of your element and effects with its trait')
        case 'instinct-14': return tr('cortante, sangramento persistente e o dano da criatura do último Harvest Blood', 'slashing, persistent bleed, and damage from the creature of your last Harvest Blood')
        case 'instinct-15': return tr('veneno e o dano de fungos', 'poison and damage from fungus creatures')
        default: return tr('perfurante e cortante (e fraqueza a fogo no mesmo valor)', 'piercing and slashing (and weakness to fire of the same value)')
    }
}

/** Os números da Fúria do instinto no nível, que só valem na mesa enquanto o personagem está em Fúria. `null`: instinto legado. */
export function rageSummary(instinct: { aon: string; name: string }, choices: Choices, ctx: { specialization: number; resistance: number | null }): string | null {
    const row = RAGE_DAMAGE[instinct.aon]
    if (!row) return null
    const tier = Math.min(2, ctx.specialization)
    const n = row.damage[tier]
    const extra = instinct.aon === 'instinct-13' ? tr(` (${SEEN_CASTING[tier]} contra quem você viu conjurar na última hora)`, ` (${SEEN_CASTING[tier]} against creatures you've witnessed Casting a Spell within the last hour)`)
        : instinct.aon === 'instinct-15' ? tr(` (você sofre ${ROT[tier]} no fim de cada turno)`, ` (you take ${ROT[tier]} at the end of each turn)`) : ''
    const resist = ctx.resistance === null ? '' : tr(`; Raging Resistance ${ctx.resistance}: ${resisted(instinct.aon, choices)}`, `; Raging Resistance ${ctx.resistance}: ${resisted(instinct.aon, choices)}`)
    return tr(`Fúria do instinto ${instinct.name}: +${n} de dano corpo a corpo${row.note && ` ${row.note}`}${extra}, metade com arma ágil${resist}. Some na mesa enquanto estiver em Fúria.`,
        `${instinct.name} instinct Rage: +${n} melee damage${row.note && ` ${row.note}`}${extra}, halved with agile weapons${resist}. Add it at the table while raging.`)
}

/** Instintos que trocam o tipo do dano da Fúria, o que a Scouring Rage pede (Player Core 2 pg. 80). */
export const RETYPES_RAGE = new Set(['dragon', 'elemental', 'spirit', 'decay'])
