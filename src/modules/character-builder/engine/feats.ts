// Talentos (MOTOR-DE-REGRAS §9–11): o que cada slot recebeu, as validações (avisos, nunca trava) e os efeitos que o
// motor sabe aplicar. Rule elements no formato do Foundry; o subconjunto suportado aqui:
// - FlatModifier sem predicado em PV, PV por nível, deslocamento, Percepção, salvaguardas e perícias (Toughness, Fleet…);
// - ActiveEffectLike "upgrade" de rank em perícia, salvaguarda, Percepção e proficiências (com a escolha do ChoiceSet);
// - ChoiceSet: lista fixa, perícias (`config: skills`) ou talento filtrado (nível, categoria, traço) → slot filho;
// - GrantItem de talento → talento concedido (com os efeitos dele).
// O resto já vem do catálogo em `unsupported` e vira aviso "efeito não calculado".
// Dedicação: "can't select a different dedication feat until you complete your dedication by taking two other feats from
// your current archetype" (Player Core pg. 215).
import { DRAGON_FLAG, dragonSlug, variableGiftNote } from './bloodlineGifts'
import { REPEATABLE_FEATS } from './repeatableFeats'
import { INNATE_SUPPLEMENT, innateGrants } from './innateSupplement'
import { grantedActionName, grantedFeat, PREREQ_ACTIONS } from './rulesIndex'
import { BARD_NOTES, MULTIFARIOUS, PERFORMANCE_FOR } from './bard'
import { ARMAMENTS, armamentName, hairStrikes, lessonWarnings, MAJOR_LESSON, majorLessonWarning, WITCH_NOTES } from './witch'
import { NECROMANCER_NOTES } from './necromancer'
import { BLOODRAGER, CLASS_ARCHETYPES, SUBCLASS_DEDICATIONS, SUBCLASS_GRANTS } from './classArchetypes'
import { isDeadlySimplicity } from './favoredWeapon'
import { featLevel, isSpellcastingDedication, ROGUE_RULES, SWASHBUCKLER_DEDICATION, withRascal } from './rogue'
import { FEY_EIDOLONS, INITIAL_ABILITY, MAGICAL_UNDERSTUDY, mixedBloodline, RANGED_COMBATANT, SUMMONER_NOTES } from './summoner'
import { tr } from '../../../i18n'
import type { BuildState } from '../types'
import type { RuleElement, RuleEntry } from '../rules/types'
import { apparitionRequirement } from './animist'
import { evaluatePrereqs, orderNames, type PrereqContext, type PrereqPart } from './prereqs'
import { featOptions } from './featureChoices'
import { dedicationInstinct } from './barbarian'
import { kineticChildCap } from './kineticist'
import { COMMANDER_DEDICATION, COMMANDER_NOTES, DEDICATION_TACTICS, DIVERSION_FEATS, featTacticTier, TACTICS_REQUIREMENTS, type TacticTier } from './commander'
import { fitsSlot, fitsSlotTraits, isDailySlot, wrongElement, type FeatKind, type FeatSlot } from './slots'
import { effectMessage, silentEffect } from './warnText'
import { answeredElsewhere, chosenRules, naturalAttack, optionLabel, optionValue, type ChoiceScope, type NaturalAttack } from './optionChoices'
import { EXEMPLAR_NOTES, EXEMPLAR_RULES, exemplarChoices, isIkonFeat } from './exemplar'
import { SAVE_LABEL, SKILL_LABEL } from './skills'
import { SKILL_KEYS, type Rank, type RulesIndex, type SkillKey, type Warning } from './types'

export interface ChildSlot {
    key: string
    parent: string
    label: string
    level: number
    kind: 'value' | 'skill' | 'feat' | 'item'
    /** As opções são os grupos de arma (a tela tem o nome deles nos dois idiomas). */
    weaponGroups?: boolean
    options?: { value: string; label: string }[]
    /** Item concedido: o filtro do ChoiceSet (`itemType` e termos `item:*` do Foundry). */
    itemFilter?: { itemType: 'weapon' | 'shield'; terms: unknown[] }
    /** Item: a escolha põe o item no inventário (ikon); falso quando só nomeia a arma (familiaridade do Surki). */
    grants?: boolean
    /** Talento: filtro lido do ChoiceSet. */
    filter?: { maxLevel?: number; category?: string; traits: string[]
        /** Traços que o talento não pode ter: a Summoner Dedication não dá nem usa ação tandem, e o Animist's Power não dá talento wandering. */
        without?: string[]
        /** Opção de classe (`core/class-features`) pela etiqueta do Foundry: escola, ordem, musa, linhagem… */
        optionType?: string
        /** Tática do Commander: o maior grupo que a vaga aceita (`tacticTier`) e as que já estão no fólio. */
        tier?: TacticTier
        taken?: string[]
        /** Sem as opções de arquétipo de classe (`SUBCLASS_DEDICATIONS`), que pedem a própria classe. */
        ownClassOnly?: boolean
        /** Só dedicação multiclasse de conjurador, de qualquer nível (Eldritch Trickster). */
        spellcastingDedication?: boolean }
    chosen?: string
}

export interface TakenFeat {
    slot: string
    level: number
    entry: RuleEntry
    kind: FeatKind | 'granted' | 'child'
    /** Opção que só concede o treino de perícia da dedicação multiclasse. */
    limited?: boolean
    /** O que a fonte já escolheu pelo talento ("Assurance" em Atletismo, no Farmhand). */
    answered?: Record<string, string>
    prereq: { result: 'ok' | 'fail' | 'unknown'; parts: PrereqPart[] }
}

// Bounty Hunter Dedication (Player Core 2 p. 191) concede Hunt Prey e só dá Monster Hunter a quem já tinha a ação.
export const BOUNTY_HUNTER_DEDICATION = 'feat:feat-6281'
export const MONSTER_HUNTER = 'feat:feat-4863'
const ORDER_EXPLORER = new Set(['feat-4718', 'feat-319'])

export interface Modifiers {
    hp: number
    hpPerLevel: number
    speed: number
    stat: Partial<Record<'perception' | 'fortitude' | 'reflex' | 'will', number>>
    skill: Partial<Record<SkillKey, number>>
    /** Upgrades de rank: alvo → rank (o maior vence). */
    ranks: Record<string, Rank>
    /** Ranks que copiam o de outra proficiência (o maior entre as fontes), resolvidos depois de todos os outros. */
    rankRefs: { target: string; from: string[] }[]
    /** Sentidos (`Sense`), deslocamentos extras (`BaseSpeed`) e defesas fixas (`Resistance`/`Weakness`/`Immunity`). */
    senses: string[]
    speeds: Record<string, number>
    /** Deslocamentos iguais ao de caminhada (voo do Celestial Form): o valor sai no fim, com o Deslocamento pronto. */
    landSpeeds: string[]
    resistances: string[]
    weaknesses: string[]
    immunities: string[]
    sources: { label: string; target: string; value: number }[]
}

/** Grupos de arma da AON (Player Core pg. 280-282; firearm e bomb nos seus livros), para o talento que manda escolher um. */
export const WEAPON_GROUPS = ['axe', 'bomb', 'bow', 'brawling', 'club', 'crossbow', 'dart', 'firearm', 'flail', 'hammer', 'knife', 'pick', 'polearm', 'shield', 'sling', 'spear', 'sword']

const STAT_SELECTORS = new Set(['perception', 'fortitude', 'reflex', 'will'])

/**
 * Os tipos de uma defesa do Foundry: um, uma lista (Blast Resistance: fogo e sônico) ou, no "custom", a definição que só
 * nomeia tipos de dano (Sacred Defender: concussão, perfuração e corte). Definição com condição devolve vazio e vira aviso.
 */
function damageTypes(rule: Record<string, unknown>, selections: Record<string, string>): string[] {
    // O tipo pode vir da escolha da própria entrada (Deep Fetchling: "cold, electricity…").
    const list = (Array.isArray(rule.type) ? rule.type : [rule.type]).filter((t): t is string => typeof t === 'string')
        .map((t) => t.replace(/\{item\|flags\.system\.rulesSelections\.([\w-]+)\}/g, (raw, flag: string) => selections[flag] ?? raw).replace(/^all-damage$/, 'all damage')).filter((t) => !t.includes('{'))
    if (list[0] !== 'custom') return list
    const [only, ...rest] = Array.isArray(rule.definition) ? rule.definition as unknown[] : []
    const any = only && typeof only === 'object' ? (only as { or?: unknown }).or : undefined
    const types = (Array.isArray(any) ? any : []).map((x) => (typeof x === 'string' ? /^damage:type:([a-z]+)$/.exec(x)?.[1] : undefined))
    return rest.length || types.some((t) => !t) ? [] : types as string[]
}

/** Sentido que o texto dá e o catálogo não traz: Celestial e Fiendish Form, "You gain darkvision" (Divine Mysteries pg. 277). */
const FEAT_SENSES: Record<string, string> = { 'feat-7525': 'Darkvision', 'feat-7526': 'Darkvision',
    'feat-7255': 'Darkvision', // Patron Reborn (War of Immortals pg. 63)
    // Sense Ki (Pathfinder #167 pg. 75): lifesense impreciso de 30 pés.
    'feat-2730': 'Lifesense (imprecise) 30 ft',
    // Runesight (Impossible Magic pg. 53): "sense the presence of all rune-bearers within 60 feet as a precise sense".
    'feat-9213': 'Runesight (precise) 60 ft' }

/** Efeito que o motor aplica por conta própria e o catálogo marca como não calculado: sem aviso. */
const APPLIED: Record<string, RegExp> = {
    'feat:feat-5227': /dying$/, 'feat:feat-855': /dying$/, // Toughness (`FEAT_NOTES`)
    'feat:feat-5130': /rulesSelections$/, 'feat:feat-764': /rulesSelections$/, // Canny Acumen (`PATH_CHOICE_GRANTS`)
    'feat:feat-6034': /^FlatModifier:(fortitude|will)/, // Peerless Form
    'feat:feat-6214': /^FlatModifier:land-speed/, // Monk Moves
    'feat:feat-6216': /^ActiveEffectLike:system\.saves/, // Perfection's Path
    'way:way-5': /^FlatModifier:gunslinger$/, 'way:way-11': /^FlatModifier:gunslinger$/, // INT na CD de classe (`SUBCLASS_CLASS_DC`)
    'feat:feat-3158': /^CraftingAbility$/, 'feat:feat-3172': /^(CraftingAbility|SpecialResource)$/, // `munitionNotes`
    'feat:feat-4185': /^ActiveEffectLike:flags/, 'feat:feat-4337': /^DamageAlteration/, // tipos e dados da rajada (`kineticist.ts`)
    'feat:feat-6413': /^AdjustModifier$/, // Mighty Bulwark (`armorDefense.ts`)
    'feat:feat-7835': /damage-dice-faces/, // Shield Warfare (`shieldStep`)
    'feat:feat-4995': /^ItemAlteration:/, 'feat:feat-5414': /^ItemAlteration:/, 'feat:feat-2690': /^ItemAlteration:/, // `hairStrikes`
    'feat:feat-4993': /^CraftingAbility$/, 'feat:feat-5009': /crafting/, // `cauldron`
    // Familiar's Language, Witch's Charge e Siphon Power: o talento só ganha o traço da tradição (Player Core pp. 187, 188 e 191).
    'feat:feat-4998': /^ItemAlteration:traits$/, 'feat:feat-5003': /^ItemAlteration:traits$/, 'feat:feat-5018': /^ItemAlteration:traits$/,
    'feat:feat-7795': /^FlatModifier:medicine$/, 'feat:feat-7812': /^ActiveEffectLike:system\.skills/, 'feat:feat-7829': /^Aura$/, 'feat:feat-7886': /^Aura$/, // `commander.ts`
    'feat:feat-6364': /damage-dice-faces/, 'feat:feat-9044': /damage-dice-faces/, // punho em d6 (`D6_FIST`)
}

/** +3 PV por talento de classe do arquétipo que se tem (Fighter, Player Core pg. 219; Monk, Player Core 2 pg. 179). */
// A AON escreve "Exemplar Resilency" (War of Immortals pg. 57).
const RESILIENCY = /^(Barbarian|Champion|Exemplar|Fighter|Guardian|Monk|Ranger) Resili?ency$/i

/** Valor numérico de um rule element: número ou "@actor.level". O resto não é calculado. */
export function numeric(value: unknown, level: number): number | null {
    if (typeof value === 'number') return value
    if (value === '@actor.level') return level
    // Metade do nível, com ou sem mínimo 1: a resistência de quase toda herança e talento ("equal to half your level").
    const half = typeof value === 'string' ? /^(?:max\(1,floor\(@actor\.level\/2\)\)|max\(floor\(@actor\.level\/2\),1\)|floor\(@actor\.level\/2\))$/.exec(value.replace(/\s+/g, '')) : null
    if (half) return half[0].startsWith('max') ? Math.max(1, Math.floor(level / 2)) : Math.floor(level / 2)
    // "ternary(gte(@actor.level,5),2,1)": o Skilled Human vira especialista no 5º (Player Core pg. 43).
    // Em cadeia, "…,4,ternary(…,3,2))": perito, mestre no 7º e lendário no 15º (Brilliant Crafter, Guns & Gears Remastered pg. 49).
    const t = typeof value === 'string' ? /^ternary\(gte\(@actor\.level,(\d+)\),(-?\d+),(-?\d+|ternary\(.+\))\)$/.exec(value.replace(/\s+/g, '')) : null
    if (t) return level >= Number(t[1]) ? Number(t[2]) : t[3].startsWith('t') ? numeric(t[3], level) : Number(t[3])
    return null
}

/**
 * Valor que é o rank de outra proficiência ("@actor.system.proficiencies.defenses.medium.rank") ou o maior de várias
 * ("max(…,…)"), como alvos do motor. Outra conta devolve `null` e segue sem cálculo.
 */
function rankSources(value: unknown): string[] | null {
    if (typeof value !== 'string') return null
    const list = (/^max\(([^()]*)\)$/.exec(value.replace(/\s+/g, ''))?.[1] ?? value).split(',')
    const from = list.map((v) => /^@actor\.system\.proficiencies\.(attacks|defenses)\.(\w+)\.rank$/.exec(v))
    return from.every(Boolean) ? from.map((m) => `${m![1] === 'attacks' ? 'attack' : 'defense'}:${m![2]}`) : null
}

/** Nível mínimo que o predicado de uma concessão pede (`{ gte: ["self:level", 9] }`). */
const predicateLevel = (predicate: unknown): number => Math.max(0, ...(Array.isArray(predicate) ? predicate : []).map((p) => {
    const gte = p && typeof p === 'object' ? (p as { gte?: unknown }).gte : undefined
    return Array.isArray(gte) && gte[0] === 'self:level' && typeof gte[1] === 'number' ? gte[1] : 0
}))

/**
 * O valor que a entrada já escolheu e passa ao talento concedido (`preselectChoices`): o epíteto responde o Energized Spark (War of
 * Immortals pg. 33), o Deep Orc o Terrain Expertise. A escolha ainda em aberto só cala a pergunta no epíteto, que a faz ele mesmo.
 */
function preselected(entry: RuleEntry, rule: RuleElement, selections: Record<string, string>): Record<string, string> | undefined {
    if (entry.type === 'class-feature' || !rule.preselectChoices) return undefined
    return Object.fromEntries(Object.entries(rule.preselectChoices as Record<string, unknown>).flatMap(([flag, raw]) => {
        const from = /^\{item\|flags\.system\.rulesSelections\.(\w+)\}$/.exec(String(raw))?.[1]
        const value = from ? selections[from] ?? (entry.type === 'epithet' ? '' : undefined) : String(raw)
        return value === undefined || value.includes('{') ? [] : [[flag, value]]
    }))
}
/** A resposta pronta nas escolhas do talento: o Foundry às vezes a manda com outro nome ("performance" para `performanceType`). */
function answeredFlags(entry: RuleEntry, answered: Record<string, string> | undefined): Record<string, string> | undefined {
    const sets = (entry.rules ?? []).filter((r) => r.key === 'ChoiceSet')
    const given = Object.entries(answered ?? {})
    if (!sets.length || !given.length) return undefined
    const flags = sets.flatMap((r) => (typeof r.flag === 'string' ? [r.flag] : []))
    // Escolha sem `flag` (Terrain Stalker): não se pergunta, mas a resposta fica guardada.
    if (!flags.length) return answered
    if (flags.length === 1 && given.length === 1) return { [flags[0]]: given[0][1] }
    return Object.fromEntries(given.filter(([flag]) => flags.includes(flag)))
}
/** O predicado só pede nível, e o personagem já chegou (Invocation of Protection do Seer, War of Immortals pg. 15). */
const levelReached = (predicate: unknown, level: number): boolean => Array.isArray(predicate) && predicate.length > 0
    && predicate.every((p) => predicateLevel([p]) > 0) && predicateLevel(predicate) <= level

/** Caminho do ActiveEffectLike → alvo do motor (`skill:athletics`, `fortitude`, `attack:martial`…). */
export function rankTarget(path: string): string | null {
    let m = /^system\.skills\.([a-z-]+)\.rank$/.exec(path)
    if (m) return (SKILL_KEYS as string[]).includes(m[1]) ? `skill:${m[1]}` : `lore:${m[1].replace(/-lore$/, '')}`
    m = /^system\.saves\.(fortitude|reflex|will)\.rank$/.exec(path)
    if (m) return m[1]
    if (path === 'system.perception.rank' || path === 'system.attributes.perception.rank') return 'perception'
    m = /^system\.proficiencies\.(attacks|defenses)\.([a-z-]+)\.rank$/.exec(path)
    if (m) return `${m[1] === 'attacks' ? 'attack' : 'defense'}:${m[2]}`
    m = /^system\.proficiencies\.classDCs?\.[a-z-]+\.rank$/.exec(path)
    if (m) return 'classDC'
    if (path === 'system.proficiencies.spellcasting.rank') return 'spell'
    return null
}

export const slugOf = (name: string) => name.toLowerCase().replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

/**
 * Predicado do Foundry feito só de "feat:<slug>" e "feature:<slug>" (com `or`/`and`/`not`), avaliado pelo que o
 * personagem tem; outro termo (condição, alvo, item) devolve `null` e a regra continua sem cálculo.
 */
export function ownedPredicate(predicate: unknown, owned: ReadonlySet<string>): boolean | null {
    const atom = (p: unknown): boolean | null => {
        if (typeof p === 'string') {
            const m = /^(?:feat|feature):([a-z0-9-]+)$/.exec(p)
            return m ? owned.has(m[1]) : null
        }
        if (Array.isArray(p)) return all(p)
        if (p && typeof p === 'object') {
            const o = p as Record<string, unknown>
            if (Array.isArray(o.or)) { const r = o.or.map(atom); return r.includes(null) ? null : r.some(Boolean) }
            if (Array.isArray(o.and)) return all(o.and)
            if ('not' in o) { const r = atom(o.not); return r === null ? null : !r }
        }
        return null
    }
    const all = (list: unknown[]): boolean | null => { const r = list.map(atom); return r.includes(null) ? null : r.every(Boolean) }
    return atom(predicate)
}

/**
 * Predicado só de graduação de perícia ("skill:intimidation:rank:4", { gte: ["skill:intimidation:rank", 1] }) do talento
 * concedido quando se cumpre o pré-requisito (Raging Intimidation, Player Core 2 pg. 77); outro termo devolve `null`.
 */
function rankPredicate(predicate: unknown, rankOf: (skill: SkillKey) => Rank): boolean | null {
    if (!Array.isArray(predicate) || !predicate.length) return null
    const results = predicate.map((p) => {
        const gte = p && typeof p === 'object' ? (p as { gte?: unknown }).gte : undefined
        const m = typeof p === 'string' ? /^skill:([a-z]+):rank:(\d)$/.exec(p)
            : Array.isArray(gte) && typeof gte[0] === 'string' ? /^skill:([a-z]+):rank$/.exec(gte[0]) : null
        if (!m || !(SKILL_KEYS as string[]).includes(m[1])) return null
        const rank = rankOf(m[1] as SkillKey)
        return typeof p === 'string' ? rank === Number(m[2]) : rank >= Number((gte as unknown[])[1])
    })
    return results.includes(null) ? null : results.every(Boolean)
}

/** Escolha de magia que outra parte do motor pede (Diverse Mystery e Parallel Breakthrough: `focusGrants`, pela vaga `focus-choice:<aon>`). */
const SPELL_CHOICE_ELSEWHERE = new Set(['feat-6082', 'feat-1505', 'feat-8323', 'feat-3669'])

const choiceKey = (slot: string, flag: string) => `${slot}/choice:${flag}`

type Rule = NonNullable<RuleEntry['rules']>[number]
/** Filtro de item do ChoiceSet que o próprio GrantItem da entrada concede ("{item|flags.system.rulesSelections.<flag>}"). */
function grantedItemFilter(entry: RuleEntry, rule: Rule): { itemType: 'weapon' | 'shield'; terms: unknown[] } | null {
    if (rule.key !== 'ChoiceSet' || typeof rule.flag !== 'string' || !rule.choices || typeof rule.choices !== 'object' || Array.isArray(rule.choices)) return null
    const spec = rule.choices as { itemType?: unknown; filter?: unknown }
    if ((spec.itemType !== 'weapon' && spec.itemType !== 'shield') || !Array.isArray(spec.filter)) return null
    const ref = `{item|flags.system.rulesSelections.${rule.flag}}`
    return (entry.rules ?? []).some((r) => r.key === 'GrantItem' && r.uuid === ref) ? { itemType: spec.itemType, terms: spec.filter } : null
}

/**
 * As escolhas sem `flag` (só `rollOption`) de que depende um item concedido: "receber um novo ou usar um que já tem" e
 * "desarmado ou arma" das ikons (War of Immortals pp. 31–36) e da Verdant Weapon. Viram escolha de valor.
 */
function itemOrigins(entry: RuleEntry): Set<string> {
    const rules = entry.rules ?? []
    const wanted = new Set<string>()
    const add = (predicate: unknown) => {
        if (Array.isArray(predicate)) for (const t of predicate) if (typeof t === 'string' && t.includes(':')) wanted.add(t.slice(0, t.lastIndexOf(':')))
    }
    for (const r of rules) if (grantedItemFilter(entry, r)) add(r.predicate)
    for (let grew = true; grew;) {
        grew = false
        for (const r of rules) {
            if (r.key === 'ChoiceSet' && typeof r.rollOption === 'string' && wanted.has(r.rollOption) && Array.isArray(r.predicate)) {
                const before = wanted.size
                add(r.predicate)
                if (wanted.size > before) grew = true
            }
        }
    }
    return new Set(rules.filter((r) => r.key === 'ChoiceSet' && typeof r.flag !== 'string' && typeof r.rollOption === 'string'
        && wanted.has(r.rollOption) && Array.isArray(r.choices)).map((r) => r.rollOption as string))
}

/** Rótulo das opções de origem (as do Foundry são chaves de tradução). */
const ORIGIN_LABELS: Record<string, () => string> = {
    granted: () => tr('Item novo, concedido', 'New item, granted'),
    existing: () => tr('Um item que já tenho', 'An item I already own'),
    unarmed: () => tr('Ataque desarmado', 'Unarmed attack'),
    weapon: () => tr('Arma', 'Weapon'),
}

/**
 * Etiqueta do Foundry (`item:tag:<classe>-<opção>`) → tipo da opção de classe no catálogo. Sem isto o filtro saía vazio
 * e a escolha oferecia qualquer talento ou item (Wizard Dedication, Player Core pg. 223: escolha de escola).
 */
const TAG_OPTION: Record<string, string> = {
    'wizard-arcane-school': 'arcane-school', 'druid-order': 'druidic-order', 'sorcerer-bloodline': 'bloodline', 'bard-muse': 'muse',
    'witch-patron': 'patron', 'witch-lesson': 'lesson', 'oracle-mystery': 'mystery', 'swashbuckler-style': 'style',
    'inventor-innovation': 'innovation', 'gunslinger-way': 'way', 'psychic-conscious-mind': 'conscious-mind',
    'barbarian-instinct': 'instinct', 'champion-cause': 'cause', 'thaumaturge-implement': 'implement',
    'kineticist-kinetic-gate': 'element', 'exemplar-ikon': 'ikon', 'animist-apparition': 'apparition', 'summoner-eidolon': 'eidolon',
}

function parseFilter(filter: unknown[]): ChildSlot['filter'] {
    const out: NonNullable<ChildSlot['filter']> = { traits: [] }
    // Etiquetas também dentro de { or: […] } (táticas do Commander, causas do Champion).
    const tags = (x: unknown): string[] => typeof x === 'string' ? [x] : x && typeof x === 'object' ? Object.values(x).flatMap((v) => Array.isArray(v) ? v.flatMap(tags) : tags(v)) : []
    for (const tag of filter.flatMap(tags)) {
        const m = /^item:tag:([a-z-]+)$/.exec(tag)
        // Opção de um arquétipo de classe (Spellshot, Munitions Master): só para quem é da classe.
        if (m?.[1] === 'class-archetype') out.ownClassOnly = true
        if (m?.[1] === 'spellcasting-multiclass-archetype') out.spellcastingDedication = true
        if (m) out.optionType ??= TAG_OPTION[m[1]] ?? (/^commander-.*-tactic$/.test(m[1]) ? 'tactic' : undefined)
    }
    for (const part of filter) {
        // Teto de nível do Foundry: { lte: ["item:level", 2] } (Basic Maneuver, "1st- or 2nd-level").
        const lte = part && typeof part === 'object' ? (part as { lte?: unknown }).lte : undefined
        if (Array.isArray(lte) && lte[0] === 'item:level' && typeof lte[1] === 'number') out.maxLevel = lte[1]
        const not = part && typeof part === 'object' ? (part as { not?: unknown }).not : undefined
        const barred = typeof not === 'string' ? /^item:trait:([a-z-]+)$/.exec(not)?.[1] : undefined
        if (barred) (out.without ??= []).push(barred)
        if (typeof part !== 'string') continue
        let m = /^item:level:(\d+)$/.exec(part)
        if (m) out.maxLevel = Number(m[1])
        m = /^item:category:([a-z]+)$/.exec(part)
        if (m) out.category = m[1]
        m = /^item:trait:([a-z-]+)$/.exec(part)
        if (m) out.traits.push(m[1])
    }
    return out
}

/**
 * Flag da escolha de perícia cujo valor é o caminho do rank ("system.skills.arcana.rank"), com o treino fora do catálogo:
 * Mastermind e Rogue Dedication (Player Core pp. 166 e 221), Elemental Lore (Ancestry Guide pg. 99), Gildedsoul (Rage of
 * Elements pg. 52). Canny Acumen, que mistura salvaguardas, tem a tabela dele (`PATH_CHOICE_GRANTS`).
 */
const SKILL_PATH = /^system\.skills\.([a-z]+)\.rank$/
export function skillPathFlag(entry: RuleEntry): string | undefined {
    if (!entry.unsupported?.includes(CHOSEN_PATH_EFFECT)) return undefined
    const set = (entry.rules ?? []).find((r) => r.key === 'ChoiceSet' && typeof r.flag === 'string' && skillPathOptions(r).length)
    return set?.flag as string | undefined
}
/** As perícias de uma escolha dessas; vazio se algum valor for outra coisa. */
export function skillPathOptions(rule: Rule): string[] {
    const list = Array.isArray(rule.choices) ? (rule.choices as { value?: unknown }[]).map((c) => (typeof c.value === 'string' ? SKILL_PATH.exec(c.value)?.[1] : undefined)) : []
    return list.every(Boolean) ? list as string[] : []
}
const CHOSEN_PATH_EFFECT = 'ActiveEffectLike:{item|flags.system.rulesSelections'

/**
 * Os "Advanced …" de arquétipo multiclasse (Advanced Maneuver, Player Core pg. 219; Animist's Power): "You gain a fighter
 * feat. For the purpose of meeting its prerequisites, your fighter level is equal to half your character level." O catálogo
 * vem sem a escolha (o Foundry a deixa para o jogador arrastar), e sem ela o talento escolhido sumia da ficha.
 */
const ADVANCED_FEAT = /^you gain (?:an?|one) ([a-z]+) feat\.?$/i
/** Animist's Power (War of Immortals pg. 56). */
const ANIMISTS_POWER = 'feat:feat-7222'
const ANY_SKILL: NonNullable<RuleEntry['rules']> = [{ key: 'ChoiceSet', flag: 'skill', choices: { config: 'skills' } },
    { key: 'ActiveEffectLike', mode: 'upgrade', path: 'system.skills.{item|flags.system.rulesSelections.skill}.rank', value: 1 }]
const CHOOSE_EIDOLON: typeof ANY_SKILL = [{ key: 'ChoiceSet', flag: 'eidolon', choices: { filter: ['item:tag:summoner-eidolon'] } }]
/** Dual Studies (Impossible Magic pg. 78): a perícia do invocador, treinada, e "at 7th level, you each become an expert". */
const DUAL_STUDIES: typeof ANY_SKILL = [...ANY_SKILL, { ...ANY_SKILL[1], value: 'ternary(gte(@actor.level,7),2,1)' }]
/** Efeito que a AON escreve só em texto, na forma da regra que o Foundry usa nos talentos irmãos. */
const rankUp = (path: string, value: number) => ({ key: 'ActiveEffectLike', mode: 'upgrade', path: `system.proficiencies.${path}.rank`, value })
const WEAPON_EXPERT: typeof ANY_SKILL = [rankUp('attacks.simple', 2), rankUp('attacks.martial', 2), rankUp('attacks.advanced', 1)]
const FEAT_SUPPLEMENT: Record<string, NonNullable<RuleEntry['rules']>> = {
    ...EXEMPLAR_RULES,
    // Arcane Evolution e Occult Evolution (Player Core 2 pg. 153): "You become trained in one skill of your choice".
    'feat-6094': ANY_SKILL, 'feat-6096': ANY_SKILL,
    // Summoner Dedication (Impossible Magic pg. 91): "Choose an eidolon type".
    'feat-9307': CHOOSE_EIDOLON, 'feat-2953': CHOOSE_EIDOLON,
    'feat-9222': DUAL_STUDIES, 'feat-2887': DUAL_STUDIES,
    // Investigator Dedication (Player Core 2 pg. 178): "trained in Society and another skill of your choice"; o catálogo só traz Society.
    'feat-6203': ANY_SKILL,
    // Animist Dedication (War of Immortals pg. 56): "Choose a single apparition from those available to the animist".
    'feat-7219': [{ key: 'ChoiceSet', flag: 'apparition', choices: { filter: ['item:tag:animist-apparition'] } }],
    // Diverse Weapon Expert (Player Core pg. 219): simples e marciais peritas, avançadas treinadas; Diverse Armor Expert (Core Rulebook
    // pg. 223): armaduras leves, médias e pesadas e defesa sem armadura peritas.
    'feat-5086': WEAPON_EXPERT, 'feat-714': WEAPON_EXPERT,
    'feat-693': ['light', 'medium', 'heavy', 'unarmored'].map((k) => rankUp(`defenses.${k}`, 2)),
    // Ghostly Resistance (Book of the Dead pg. 47): −nível nos PV; resistência a tudo 1, 2 no 10º e 3 no 16º.
    'feat-3498': [{ key: 'FlatModifier', selector: 'hp-per-level', value: -1 },
        { key: 'Resistance', type: 'all-damage', value: 'ternary(gte(@actor.level,16),3,ternary(gte(@actor.level,10),2,1))' }],
    // Master Spotter do arquétipo (Player Core 2 pg. 178): "Your proficiency rank in Perception increases to master".
    'feat-6209': [{ key: 'ActiveEffectLike', mode: 'upgrade', path: 'system.perception.rank', value: 3 }],
    // Underworld Investigator (Player Core 2 pg. 107): "You become trained in Underworld Lore".
    'feat-5939': [{ key: 'ActiveEffectLike', mode: 'upgrade', path: 'system.skills.underworld-lore.rank', value: 1 }],
    // Soulsight (Player Core pg. 105): "spiritsense as an imprecise sense with a range of 60 feet".
    'feat-4609': [{ key: 'Sense', selector: 'spiritsense', range: 60 }],
    // Uncanny Awareness (Ancestry Guide pg. 93): "motion sense as an imprecise sense out to 30 feet".
    'feat-2524': [{ key: 'Sense', selector: 'motion-sense', range: 30 }],
    // Thoughtsense (Dark Archive Remastered pg. 27): "thoughtsense as a vague sense that has a range of 30 feet". O Foundry só
    // traz o sentido impreciso da psique liberada.
    'feat-8330': [{ key: 'Sense', selector: 'thoughtsense', range: 30 }],
    // Elemental Overlap (Rage of Elements pg. 22): "Gain a composite impulse feat that includes your kinetic element"; Add Element
    // (pg. 57): "You gain an impulse feat for that element". O teto de nível é o de `kineticChildCap`.
    'feat-4194': [{ key: 'ChoiceSet', flag: 'impulse', choices: { itemType: 'feat', filter: ['item:category:class', 'item:trait:impulse', 'item:trait:composite'] } }],
    'feat-4338': [{ key: 'ChoiceSet', flag: 'impulse', choices: { itemType: 'feat', filter: ['item:category:class', 'item:trait:impulse'] } }],
    // Kineticist Dedication (pg. 57): "You gain the Elemental Blast action", que o Foundry dá pela característica Impulses.
    'feat-4333': [{ key: 'GrantItem', uuid: 'Compendium.pf2e.actionspf2e.Item.Elemental Blast' }],
    [COMMANDER_DEDICATION]: DEDICATION_TACTICS,
    // Constant Levitation (Dark Archive Remastered pg. 29): "a constant fly spell"; fly: "a fly Speed equal to its Speed or 20
    // feet, whichever is greater" (Player Core pg. 332).
    'feat-8343': [{ key: 'BaseSpeed', selector: 'fly', value: '@actor.system.movement.speeds.land.value' }, { key: 'BaseSpeed', selector: 'fly', value: 20 }],
}
export function rulesOf(entry: RuleEntry, level: number, scope?: ChoiceScope): NonNullable<RuleEntry['rules']> {
    const rules = catalogRules(entry, scope?.takenAt ?? level)
    return scope ? chosenRules(entry, rules, level, scope, itemOrigins(entry)) : rules
}
function catalogRules(entry: RuleEntry, level: number): NonNullable<RuleEntry['rules']> {
    if (mixedBloodline(entry)) return []
    if (entry.aon?.id === SWASHBUCKLER_DEDICATION) return withRascal(entry.rules ?? [])
    const own = ROGUE_RULES[entry.aon?.id ?? ''] ?? FEAT_SUPPLEMENT[entry.aon?.id ?? '']
    const flag = skillPathFlag(entry)
    // O treino que o catálogo deixou de fora por ter a escolha no próprio caminho (`skillPathFlag`).
    const rules = own ? [...(entry.rules ?? []), ...own] : flag
        ? [...(entry.rules ?? []), { key: 'ActiveEffectLike', mode: 'upgrade', path: `{item|flags.system.rulesSelections.${flag}}`, value: 1 }] : entry.rules ?? []
    const className = rules.length || !entry.feat?.archetype?.length ? undefined : ADVANCED_FEAT.exec((entry.summary ?? '').trim())?.[1]
    if (!className) return rules
    return [{ key: 'ChoiceSet', flag: 'advancedFeat', choices: { itemType: 'feat',
        filter: ['item:category:class', `item:trait:${className.toLowerCase()}`, `item:level:${Math.floor(level / 2)}`,
            // "You can't gain or use tandem actions" (Summoner Dedication, Impossible Magic pg. 91).
            ...(/^summoner$/i.test(className) ? [{ not: 'item:trait:tandem' }] : []),
            ...(entry.id === ANIMISTS_POWER ? [{ not: 'item:trait:wandering' }] : [])] } }]
}

/** O talento que este abre para escolher (Basic e Advanced Maneuver: um de Fighter, até o nível tal), para o seletor dizer. */
export function opensClassFeat(entry: RuleEntry, level: number): { trait: string; maxLevel: number } | null {
    for (const rule of catalogRules(entry, level)) {
        const choices = rule.choices as { itemType?: unknown; filter?: unknown } | undefined
        if (rule.key !== 'ChoiceSet' || !choices || choices.itemType !== 'feat' || !Array.isArray(choices.filter)) continue
        const filter = parseFilter(choices.filter)
        if (filter?.category === 'class' && filter.traits.length === 1 && !filter.traits[0].includes('{')) return { trait: filter.traits[0], maxLevel: filter.maxLevel ?? level }
    }
    return null
}

export interface FeatsOutcome {
    taken: TakenFeat[]
    children: ChildSlot[]
    mods: Modifiers
    /** Ataques desarmados de talento, herança e característica. */
    attacks: NaturalAttack[]
    /** Nomes (minúsculas) do que o personagem tem: talentos, concedidos e características até o nível atual. */
    has: Set<string>
}

const SPLINTER_FAITH = tr('os quatro domínios escolhidos passam a ser os da divindade; o Criador segue oferecendo os originais, então anote os seus (Divine Mysteries pg. 9).',
    'your four chosen domains become your deity’s domains; the Builder still offers the original ones, so note yours (Divine Mysteries pg. 9).')
/** Talentos cujo efeito o motor não calcula e o catálogo não marca como `unsupported`. */
const TOUGHNESS = tr('os PV já entram na conta; em jogo, a CD do teste de recuperação é 9 + o valor de morrendo (Player Core pg. 263).',
    'the Hit Points are already counted; in play, your recovery check DC is 9 + your dying value (Player Core pg. 263).')
const FEAT_NOTES: Record<string, string> = {
    'feat:feat-5227': TOUGHNESS, 'feat:feat-855': TOUGHNESS,
    ...BARD_NOTES, ...EXEMPLAR_NOTES, ...SUMMONER_NOTES, ...WITCH_NOTES, ...COMMANDER_NOTES, ...NECROMANCER_NOTES,
    'feat:feat-3498': tr('a resistência não vale contra força, vitalidade nem arma com a runa ghost touch, e sobe para 2, 4 ou 5 (4º, 10º e 16º) contra fonte não mágica (Book of the Dead pg. 47).',
        'the resistance does not apply to force, vitality or a weapon with the ghost touch rune, and rises to 2, 4 or 5 (4th, 10th and 16th) against a non-magical source (Book of the Dead pg. 47).'),
    'feat:feat-477': tr('você fala e entende todos os idiomas falados; a lista de idiomas não muda (Core Rulebook pg. 165).', 'you speak and understand all spoken languages; the language list does not change (Core Rulebook pg. 165).'),
    'feat:feat-6048': tr('você fica acelerado (quickened) para sempre, com uma ação extra restrita; a Ficha não marca isso (Player Core 2 pg. 127).',
        'you are permanently quickened, with a restricted extra action; the sheet does not track it (Player Core 2 pg. 127).'),
    'feat:feat-3212': tr('você fica acelerado (quickened) para sempre, com uma ação extra só para Step ou Interact de recarga; a Ficha não marca isso (Guns & Gears Remastered pg. 119).',
        'you are permanently quickened, with an extra action only to Step or Interact to reload; the sheet does not track it (Guns & Gears Remastered pg. 119).'),
    'feat:feat-4204': tr('você fica acelerado (quickened) para sempre, com uma ação extra só para Channel Elements, Elemental Blast de 1 ação ou postura de impulso de 1 ação; a Ficha não marca isso (Rage of Elements pg. 23).',
        'you are permanently quickened, with an extra action only for Channel Elements, a 1-action Elemental Blast, or a 1-action stance impulse; the sheet does not track it (Rage of Elements pg. 23).'),
    'feat:feat-8340': tr('os espaços a mais já entram na conta, mas só lançam as magias da sua mente consciente (Dark Archive Remastered pg. 28).',
        'the extra slots are already counted, but they cast only the spells granted by your conscious mind (Dark Archive Remastered pg. 28).'),
    'feat:feat-7897': tr('com armadura média ou pesada, resistência a dano físico igual à metade do nível, só no dano que você sofre pelo Intercept Attack; ela não entra nas resistências da ficha (Battlecry! pg. 53).',
        'in medium or heavy armor, resistance to physical damage equal to half your level, only against damage you take from Intercept Attack; it is not in the sheet\'s resistances (Battlecry! pg. 53).'),
    'feat:feat-7596': SPLINTER_FAITH,
    'feat:feat-7122': tr('escolha uma aparição para este vínculo; todo dia ela tem de estar entre as sintonizadas (War of Immortals pg. 22).',
        'choose one apparition for this bond; it must be among those you attune to every day (War of Immortals pg. 22).'),
    'feat:feat-7223': tr('os espaços a mais já entram na conta, mas só preparam magias da sua aparição (War of Immortals pg. 56).',
        'the extra slots are already counted, but they can only hold your apparition’s spells (War of Immortals pg. 56).'),
    'feat:feat-6064': tr('o espaço a mais do rank mais alto (até o 9º) já entra na conta, mas só lança as magias concedidas pelo mistério, pelo Divine Access ou pelo Mysterious Repertoire (Player Core 2 pg. 140).',
        'the extra slot of your highest rank (up to 9th) is already counted, but it casts only spells granted by your mystery, Divine Access, or Mysterious Repertoire (Player Core 2 pg. 140).'),
    'feat:feat-6078': tr('você só voa enquanto está cursebound; a ficha não lista o Deslocamento de voo (Player Core 2 pg. 142).',
        'you fly only while cursebound; the sheet does not list the fly Speed (Player Core 2 pg. 142).'),
    'feat:feat-1490': tr('as até três magias da divindade não entram na lista; anote-as. No Remaster isso é a característica do 11º nível (Advanced Player\'s Guide pg. 79; Player Core 2 pg. 128).',
        'the up to three deity spells are not added to your list; note them. In the Remaster this is the 11th-level class feature (Advanced Player\'s Guide pg. 79; Player Core 2 pg. 128).'),
    'feat:feat-1173': SPLINTER_FAITH,
    'feat:feat-1186': tr('a segunda divindade não entra no Criador; anote o domínio dela (Cloistered Cleric) ou a segunda arma favorecida (Warpriest) (Gods & Magic pg. 105).',
        'the second deity is not in the Builder; note its domain (Cloistered Cleric) or the second favored weapon (Warpriest) (Gods & Magic pg. 105).'),
    'feat:feat-7510': tr('os dois espaços de creed (2º rank; 3º no 10º nível; 4º no 14º) e as magias deles não entram na conta; anote-os (Divine Mysteries pg. 274).',
        'the two creed spell slots (2nd rank; 3rd at 10th level; 4th at 14th) and their spells are not counted; note them (Divine Mysteries pg. 274).'),
    'feat:feat-5935': tr('a cada dia, você fica treinado em uma perícia à escolha até a próxima preparação; ela não entra na conta nem serve de pré-requisito (Player Core 2 pg. 106).',
        'each day you become trained in one skill of your choice until you next prepare; it is not counted and cannot meet prerequisites (Player Core 2 pg. 106).'),
    'feat:feat-6146': tr('com panache, você tem escalada e natação iguais à metade do Deslocamento; a ficha não os lista (Player Core 2 pg. 165).',
        'while you have panache, you have climb and swim Speeds equal to half your land Speed; the sheet does not list them (Player Core 2 pg. 165).'),
    'feat:feat-6183': tr('você fica acelerado (quickened) para sempre, com uma ação extra só para ação com bravado; a Ficha não marca isso (Player Core 2 pg. 169).',
        'you are permanently quickened, with an extra action only for bravado actions; the sheet does not track it (Player Core 2 pg. 169).'),
    'feat:feat-4654': tr('a armadura de 2 de Volume ou mais conta como 1 a menos; o total do Equipamento não desconta (Player Core pg. 116).',
        'armor of 2 Bulk or higher counts as 1 Bulk lighter; the Equipment total does not subtract it (Player Core pg. 116).'),
    'feat:feat-9070': tr('escolha uma magia do seu livro que sirva para o Spellstrike, até o maior rank dos seus espaços, e anote-a: o Criador não a pede (Impossible Magic pg. 22).',
        'choose a spell in your spellbook that you could use with Spellstrike, up to your highest-rank slot, and note it: the Builder doesn\'t ask for it (Impossible Magic pg. 22).'),
    'feat:feat-9083': tr('escolha três entre False Vitality, Fleet Step, Invisibility, Mountain Resilience, Resist Energy e See the Unseen e anote-as; o talento de novo dá as outras três (Impossible Magic pg. 24).',
        'choose three of False Vitality, Fleet Step, Invisibility, Mountain Resilience, Resist Energy, and See the Unseen and note them; taking the feat again adds the other three (Impossible Magic pg. 24).'),
}

export function compileFeats(state: BuildState, slots: FeatSlot[], rules: RulesIndex, ctx: {
    level: number
    className?: string
    ancestryTraits: string[]
    /** Talentos concedidos por fora (o do background, características de classe), com nível. */
    awarded: { entry: RuleEntry; level: number; source: string; answered?: Record<string, string> }[]
    has: Set<string>
    /** Arquétipo de classe que a subclasse já faz do personagem (Vindicator), desde o 1º nível. */
    archetypes?: string[]
    /** Ids de talentos concedidos que não estão nas listas carregadas. */
    missing?: Set<string>
    /** Modificador de CON, para a resistência "3 + your Constitution modifier". */
    con: number
    /** Rank de perícia no nível atual, para o talento concedido "as soon as you meet the prerequisites". */
    skillRank: (skill: SkillKey) => Rank
    heritageName?: string
}, warnings: Warning[]): FeatsOutcome {
    const mods: Modifiers = { hp: 0, hpPerLevel: 0, speed: 0, stat: {}, skill: {}, ranks: {}, rankRefs: [], sources: [], senses: [], speeds: {}, landSpeeds: [], resistances: [], weaknesses: [], immunities: [] }
    const taken: TakenFeat[] = []
    const children: ChildSlot[] = []
    const attacks: NaturalAttack[] = []
    const has = ctx.has
    let hasHuntPrey = has.has('hunt prey')
    const level = ctx.level

    const upgrade = (target: string, value: number) => {
        const rank = Math.max(0, Math.min(4, value)) as Rank
        if ((mods.ranks[target] ?? 0) < rank) mods.ranks[target] = rank
    }

    /**
     * Aplica os rule elements de uma entrada (o slot dá a chave dos filhos). `limited`: a opção de subclasse escolhida
     * numa dedicação multiclasse, que só dá o treino de perícia associado (ver `take`).
     */
    // Upgrade que depende de ter um talento ou característica (Ranger Expertise: "feat:initiate-warden"): fica para o fim,
    // quando tudo o que o personagem tem já entrou.
    const owned: { path: string; value: unknown; predicate: unknown }[] = []
    /**
     * O predicado do ChoiceSet que aponta outra escolha da mesma entrada ("barrows-edge-origin:granted"): vale só com
     * aquela opção escolhida. Outro predicado (ou a escolha irmã sem `flag`, que o motor não pede) não barra nada.
     */
    const siblingPredicateHolds = (predicate: unknown, entry: RuleEntry, slot: string): boolean => {
        if (!Array.isArray(predicate)) return true
        return predicate.every((term) => {
            if (typeof term !== 'string') return true
            // Instinct Ability: o talento extra é só do instinto Fury (Player Core 2 pg. 75 e 176).
            const instinct = /^feature:([a-z]+)-instinct$/.exec(term)
            if (instinct) return dedicationInstinct(state.choices, rules)?.toLowerCase() === instinct[1]
            const sep = term.lastIndexOf(':')
            const sibling = sep > 0 ? (entry.rules ?? []).find((r) => r.key === 'ChoiceSet' && r.rollOption === term.slice(0, sep)) : undefined
            const flag = typeof sibling?.flag === 'string' ? sibling.flag : sibling && itemOrigins(entry).has(sibling.rollOption as string) ? sibling.rollOption as string : null
            if (!flag) return true
            const raw = state.choices[choiceKey(slot, flag)]
            return !!raw && 'value' in raw && raw.value === term.slice(sep + 1)
        })
    }
    const apply = (entry: RuleEntry, slot: string, slotLevel: number, depth: number, limited = false, answered: Record<string, string> = {}) => {
        // `answered`: o que a entrada que concede esta já escolheu por ela; não se pergunta de novo.
        const selections: Record<string, string> = { ...answered }
        const hadHuntPrey = hasHuntPrey
        const asked = limited ? undefined : featOptions(entry.aon?.id, state.choices, rules, slot, state.inventory)
        if (asked?.options.length) {
            const key = choiceKey(slot, asked.flag)
            const raw = state.choices[key]
            const chosen = raw && 'value' in raw && asked.options.some((o) => o.value === raw.value) ? raw.value : undefined
            children.push({ key, parent: slot, label: `${entry.name}: ${tr('escolha', 'choice')}`, level: slotLevel, kind: 'value', chosen, options: asked.options.map(({ value, label }) => ({ value, label })) })
            const name = asked.options.find((o) => o.value === chosen)?.name
            if (name) has.add(name.toLowerCase())
        }
        const rulesNow = rulesOf(entry, level, { choices: state.choices, slot, takenAt: slotLevel, heritage: ctx.heritageName && slugOf(ctx.heritageName) })
        for (const rule of rulesNow) {
            if (rule.key === 'ChoiceSet' && typeof rule.flag === 'string' && rule.flag in answered) continue
            if (asked && rule.key === 'ChoiceSet' && rule.flag === asked.flag) continue
            // Multifarious Muse: o talento é o da musa escolhida (`exploreMuse`), sem segunda pergunta.
            if (MULTIFARIOUS.has(entry.id) && rule.key === 'ChoiceSet' && rule.flag === 'feat') continue
            // O bloco do eidolon pede o dano.
            if (entry.id === RANGED_COMBATANT && rule.key === 'ChoiceSet') continue
            if (rule.key === 'ActiveEffectLike' && rule.mode === 'upgrade' && typeof rule.path === 'string' && rule.predicate && !limited
                && ownedPredicate(rule.predicate, new Set()) !== null) {
                owned.push({ path: rule.path, value: rule.value, predicate: rule.predicate })
                continue
            }
            if (rule.situational) continue
            // O exemplar da Draconic define a tradição e a segunda perícia também na Sorcerer Dedication.
            // O Pistolero escolhe a perícia do caminho também na Gunslinger Dedication (Guns & Gears Remastered pp. 109 e 127).
            if (limited && !(rule.key === 'ChoiceSet' && (rule.flag === DRAGON_FLAG || entry.type === 'way')) && !(rule.key === 'ActiveEffectLike' && typeof rule.path === 'string' && /^system\.skills\./.test(rule.path))) continue
            if (rule.key === 'ChoiceSet' && typeof rule.flag !== 'string' && answeredElsewhere(entry, rule)) continue
            if (rule.key === 'ChoiceSet' && typeof rule.flag !== 'string' && typeof rule.rollOption === 'string' && itemOrigins(entry).has(rule.rollOption)) {
                if (!siblingPredicateHolds(rule.predicate, entry, slot)) continue
                const key = choiceKey(slot, rule.rollOption)
                const raw = state.choices[key]
                const options = (rule.choices as { value?: unknown }[]).filter((c) => typeof c.value === 'string')
                    .map((c) => ({ value: c.value as string, label: ORIGIN_LABELS[c.value as string]?.() ?? (c.value as string) }))
                children.push({ key, parent: slot, label: `${entry.name}: ${tr('origem', 'origin')}`, level: slotLevel, kind: 'value', options,
                    chosen: raw && 'value' in raw ? raw.value : undefined })
                continue
            }
            const itemFilter = grantedItemFilter(entry, rule)
            if (itemFilter && typeof rule.flag === 'string') {
                // Item concedido pela escolha (ikon, Verdant Weapon): o seletor põe a arma ou o escudo no inventário.
                if (!siblingPredicateHolds(rule.predicate, entry, slot)) continue
                const key = choiceKey(slot, rule.flag)
                const raw = state.choices[key]
                children.push({ key, parent: slot, level: slotLevel, kind: 'item', itemFilter, grants: true,
                    label: `${entry.name}: ${itemFilter.itemType === 'shield' ? tr('escudo concedido', 'granted shield') : tr('arma concedida', 'granted weapon')}`,
                    chosen: raw && 'id' in raw ? raw.id : undefined })
                continue
            }
            if (rule.key === 'ChoiceSet' && typeof rule.flag === 'string') {
                // Escolha que só existe depois de outra da mesma entrada (Barrow's Edge: a arma concedida só com a origem
                // "granted", Rival Academies pg. 17): sem a outra, não pede nada.
                if (!siblingPredicateHolds(rule.predicate, entry, slot)) continue
                const itemType = rule.choices && typeof rule.choices === 'object' && !Array.isArray(rule.choices) ? (rule.choices as { itemType?: unknown }).itemType : undefined
                // Divindade (racket Avenger, Mortal Herald Dedication): é a divindade da Origem, não uma escolha da entrada.
                if (itemType === 'deity') {
                    // A subclasse (racket Avenger) já pede a divindade como a característica Deity; o talento avisa.
                    if (!state.origin.deity && entry.type === 'feat') warnings.push({ code: 'UNSUPPORTED_EFFECT', level: 'info', ref: slot, message: tr(
                        `${entry.name}: escolha a divindade.`, `${entry.name}: choose a deity.`) })
                    continue
                }
                const weaponFilter = (rule.choices as { filter?: unknown; slugsAsValues?: unknown } | undefined)
                if (itemType === 'weapon' && weaponFilter?.slugsAsValues === true && Array.isArray(weaponFilter.filter)) {
                    // A arma só é nomeada (Surki Weapon Familiarity, Howl of the Wild pg. 50): a familiaridade do
                    // MartialProficiency usa a base escolhida no lugar de "{item|flags.system.rulesSelections.<flag>}".
                    if (!siblingPredicateHolds(rule.predicate, entry, slot)) continue
                    const key = choiceKey(slot, rule.flag)
                    const raw = state.choices[key]
                    children.push({ key, parent: slot, level: slotLevel, kind: 'item', grants: false, itemFilter: { itemType: 'weapon', terms: weaponFilter.filter },
                        label: `${entry.name}: ${tr('arma', 'weapon')}`, chosen: raw && 'id' in raw ? raw.id : undefined })
                    continue
                }
                // Magia escolhida que a conjuração inata já pede (do texto da AON ou do suplemento): a vaga é a dela.
                if (itemType === 'spell' && (innateGrants(entry)?.length || SPELL_CHOICE_ELSEWHERE.has(entry.aon?.id ?? ''))) continue
                if (itemType === 'spell' || itemType === 'weapon' || itemType === 'shield') {
                    // Magia ou item concedido à escolha (Diverse Mystery, ikon concedido do Exemplar): o motor não concede
                    // magia nem item por talento; o jogador anota na Ficha ou no Equipamento.
                    warnings.push({ code: 'UNSUPPORTED_EFFECT', level: 'info', ref: slot, message: itemType === 'spell'
                        ? tr(`${entry.name}: a magia escolhida não entra sozinha; anote-a na Ficha.`, `${entry.name}: the chosen spell isn't added automatically; note it on the sheet.`)
                        : tr(`${entry.name}: o item escolhido não entra sozinho; adicione-o no Equipamento.`, `${entry.name}: the chosen item isn't added automatically; add it in Equipment.`) })
                    continue
                }
                const key = choiceKey(slot, rule.flag)
                const raw = state.choices[key]
                let chosen = raw && ('value' in raw ? raw.value : 'id' in raw ? raw.id : undefined)
                const child: ChildSlot = { key, parent: slot, label: `${entry.name}: ${tr('escolha', 'choice')}`, level: slotLevel, kind: 'value', chosen }
                const skillOf = (c: { value?: unknown }) => (c.value && typeof c.value === 'object' && typeof (c.value as { skill?: unknown }).skill === 'string'
                    ? (c.value as { skill: string }).skill : undefined)
                // Exemplar dracônico (Player Core 2 pg. 150): { slug, skill, tradition }; a escolha é o dragão, não a perícia.
                const dragon = rule.flag === DRAGON_FLAG
                if (dragon && chosen) chosen = child.chosen = dragonSlug(chosen)
                if (!dragon && Array.isArray(rule.choices) && rule.choices.length && (rule.choices as { value?: unknown }[]).every((c) => skillOf(c) && (SKILL_KEYS as string[]).includes(skillOf(c)!))) {
                    // Perícia com o rank no valor ({ skill, rank }, um par por predicado de rank atual: Hedge Mage): a escolha é a perícia.
                    child.kind = 'skill'
                    child.options = [...new Set((rule.choices as { value?: unknown }[]).map((c) => skillOf(c)!))].map((v) => ({ value: v, label: v }))
                } else if (Array.isArray(rule.choices)) {
                    // Valor objeto com `slug` (elemento da linhagem Elemental, Player Core 2 pg. 151: { slug, damageType }):
                    // a escolha é o slug.
                    const valueOf = (c: { value?: unknown }) => optionValue(c.value)
                    const fits = (c: { predicate?: unknown }) => entry.aon?.id !== SWASHBUCKLER_DEDICATION || !c.predicate || ownedPredicate(c.predicate, new Set([...has].map(slugOf))) !== false
                    child.options = (rule.choices as { value?: unknown; label?: unknown; predicate?: unknown }[])
                        .filter((c, i, all) => valueOf(c) && fits(c) && (!dragon || all.findIndex((x) => valueOf(x) === valueOf(c)) === i))
                        .map((c) => ({ value: valueOf(c)!, label: optionLabel(valueOf(c)!, typeof c.value === 'string' || valueOf(c)!.includes('-') ? c.label : valueOf(c)) }))
                } else if (rule.choices && typeof rule.choices === 'object') {
                    const spec = rule.choices as { config?: string; filter?: unknown[] }
                    if (spec.config === 'skills') {
                        child.kind = 'skill'
                        child.options = SKILL_KEYS.map((s) => ({ value: s, label: s }))
                    } else if (spec.config === 'saves') {
                        child.options = ['fortitude', 'reflex', 'will'].map((s) => ({ value: s, label: SAVE_LABEL[s] }))
                    } else if (spec.config === 'weaponGroups') {
                        child.weaponGroups = true
                        child.options = WEAPON_GROUPS.map((g) => ({ value: g, label: g.charAt(0).toUpperCase() + g.slice(1) }))
                    } else if (Array.isArray(spec.filter)) {
                        child.kind = 'feat'
                        child.filter = parseFilter(spec.filter)
                        const cap = child.filter?.optionType ? undefined : kineticChildCap(entry.aon?.id, slotLevel)
                        if (cap !== undefined) child.filter!.maxLevel = cap
                        if (child.filter?.optionType === 'tactic') child.filter.tier = featTacticTier(entry.aon?.id, slotLevel, ctx.className === 'Commander',
                            slots.some((s) => { const c = state.choices[s.key]; return s.level < slotLevel && c && 'id' in c && c.id === entry.id }))
                    } else continue
                } else continue
                // Ficha antiga com uma magia no lugar do talento (o seletor de Natural Ambition a oferecia): a vaga reabre.
                const wrong = child.kind === 'feat' && !child.filter?.optionType && chosen ? rules.get(chosen) : undefined
                if (wrong?.type === 'spell') {
                    warnings.push({ code: 'WRONG_SLOT', level: 'warn', ref: key, message: tr(`${wrong.name} é magia, não talento: escolha o talento em ${entry.name}.`, `${wrong.name} is a spell, not a feat: choose the feat for ${entry.name}.`) })
                    chosen = child.chosen = undefined
                }
                // Spellshot: "Must be a gunslinger" (Guns & Gears Remastered pg. 140); Munitions Master, inventor (Battlecry! pg. 64).
                const own = child.filter?.ownClassOnly && chosen ? SUBCLASS_DEDICATIONS[chosen] : undefined
                if (own) {
                    warnings.push({ code: 'WRONG_SLOT', level: 'warn', ref: key, message: tr(`${own.archetype} é um arquétipo da própria classe (${own.source}): escolha outra opção em ${entry.name}.`, `${own.archetype} is an archetype of the class itself (${own.source}): choose another option for ${entry.name}.`) })
                    chosen = child.chosen = undefined
                }
                if (child.filter?.spellcastingDedication && chosen) {
                    const dedication = rules.get(chosen)
                    if (dedication && !isSpellcastingDedication(dedication)) warnings.push({ code: 'WRONG_SLOT', level: 'warn', ref: key, message: tr(
                        `${dedication.name}: ${entry.name} pede a dedicação de um arquétipo multiclasse com talentos de conjuração básico, perito e mestre (Advanced Player's Guide pg. 134).`,
                        `${dedication.name}: ${entry.name} asks for the dedication of a multiclass archetype with basic, expert and master spellcasting feats (Advanced Player's Guide pg. 134).`) })
                }
                const barred = child.filter?.without?.find((t) => wrong?.traits?.some((x) => x.toLowerCase() === t))
                if (barred && wrong) warnings.push({ code: 'WRONG_SLOT', level: 'warn', ref: key, message: tr(
                    `${wrong.name} tem o traço ${barred}: ${entry.name} não o dá.`, `${wrong.name} has the ${barred} trait: ${entry.name} can't grant it.`) })
                children.push(child)
                if (chosen) selections[rule.flag] = chosen
                if (chosen && child.kind === 'feat' && depth < 2) {
                    const feat = rules.get(chosen)
                    // Dedicação multiclasse: a escola, ordem, linhagem, estilo… escolhidos dão só a perícia associada; as
                    // outras habilidades da opção não vêm (Wizard Dedication, Player Core pg. 223: "you don't gain any
                    // abilities from your choice of school"; Druid pg. 218, Bard pg. 216, Witch pg. 222; Sorcerer pg. 181 e
                    // Swashbuckler pg. 182 do Player Core 2, e lá também Barbarian, Champion e Oracle; Gunslinger e Inventor no Guns & Gears Remastered;
                    // Psychic e Thaumaturge no Dark Archive Remastered). O Foundry concede a opção inteira.
                    const multiclass = (entry.traits ?? []).some((t) => /^multiclass$/i.test(t)) && (entry.traits ?? []).some((t) => /^dedication$/i.test(t))
                    if (feat) take(feat, key, slotLevel, 'child', depth + 1, multiclass && feat.type !== 'feat' && feat.type !== 'ikon')
                    if (feat?.type === 'lesson') warnings.push(...lessonWarnings(feat, key, child.filter?.maxLevel, taken))
                    if (feat && ORDER_EXPLORER.has(entry.aon?.id)) exploreOrder(feat, key, slotLevel)
                    if (feat && MULTIFARIOUS.has(entry.id)) exploreMuse(feat, key, slotLevel)
                }
                continue
            }
            if (rule.key === 'GrantItem' && typeof rule.uuid === 'string' && depth < 2) {
                const action = grantedActionName(rule)?.toLowerCase()
                if (action === 'hunt prey') hasHuntPrey = true
                if (action && PREREQ_ACTIONS.has(action)) has.add(action)
                // O Foundry concede automaticamente a dedicação de Bloodrager pelo instinto.
                // Na mesa ela consome o talento de classe do nível 2 (War of Immortals pg. 60).
                if (entry.id === CLASS_ARCHETYPES[BLOODRAGER].subclass && rule.flag === 'bloodragerDedication') continue
                if (rankPredicate(rule.predicate, ctx.skillRank) === false) continue
                const from = predicateLevel(rule.predicate)
                if (from > level) continue
                const granted = grantedFeat(rule, rules, ctx.missing)
                // O mesmo nos arquétipos de classe por subclasse ("You must select Battle Harbinger Dedication as your
                // 2nd-level class feat", Divine Mysteries pg. 272): a dedicação é escolha do jogador, não concessão.
                if (granted && SUBCLASS_DEDICATIONS[entry.id]?.dedication === granted.id) continue
                if (entry.id === BOUNTY_HUNTER_DEDICATION && granted?.id === MONSTER_HUNTER && !hadHuntPrey) continue
                if (granted && !has.has(granted.name.toLowerCase())) take(granted, `${slot}/grant:${granted.aon.id}`, Math.max(slotLevel, from), 'granted', depth + 1, false, answeredFlags(granted, preselected(entry, rule, selections)))
                continue
            }
            if (rule.predicate && !(rule.key === 'Resistance' && rule.type !== 'custom' && levelReached(rule.predicate, level))) continue
            if (rule.key === 'Strike') {
                // O golpe de uma postura só existe nela: fica na ação da postura.
                const attack = entry.traits?.some((t) => /^stance$/i.test(t)) ? null : naturalAttack(rule, entry)
                if (attack && !attacks.some((a) => a.name === attack.name)) attacks.push(attack)
                continue
            }
            if (rule.key === 'Sense' && typeof rule.selector === 'string') {
                // "low-light-vision" é "Low-Light Vision", como a ancestralidade escreve: sem o hífen, o Orc Sight do Dromaar não
                // reconhecia a visão da herança e o elfo a teria duas vezes.
                const name = rule.selector.split('-').map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(' ').replace('Low Light', 'Low-Light')
                const range = numeric(rule.range, level)
                const label = range ? `${name} ${range} ft` : name
                if (!mods.senses.some((x) => x.toLowerCase().startsWith(name.toLowerCase()))) mods.senses.push(label)
                continue
            }
            if (rule.key === 'BaseSpeed' && typeof rule.selector === 'string') {
                if (rule.value === '@actor.system.movement.speeds.land.value' && /^[a-z]+$/.test(rule.selector)) mods.landSpeeds.push(rule.selector)
                const value = numeric(rule.value, level)
                if (value !== null) mods.speeds[rule.selector] = Math.max(mods.speeds[rule.selector] ?? 0, value)
                continue
            }
            if (rule.key === 'Resistance' || rule.key === 'Weakness' || rule.key === 'Immunity') {
                const types = damageTypes(rule, selections)
                if (!types.length) warnings.push({ code: 'UNSUPPORTED_EFFECT', level: 'info', ref: slot, message: effectMessage(entry.name, rule.key) })
                // "Resistance equal to 3 + your Constitution modifier" (Unstoppable Juggernaut, Player Core 2 pg. 85).
                const con = typeof rule.value === 'string' ? /^@actor\.abilities\.con\.mod\+(\d+)$/.exec(rule.value.replace(/\s+/g, '')) : null
                const value = rule.key === 'Immunity' ? 0 : con ? Math.max(0, ctx.con + Number(con[1])) : numeric(rule.value, level)
                if (value === null || (value === 0 && rule.key !== 'Immunity')) continue
                const list = rule.key === 'Resistance' ? mods.resistances : rule.key === 'Weakness' ? mods.weaknesses : mods.immunities
                for (const type of types) list.push(rule.key === 'Immunity' ? type : `${type} ${value}`)
                continue
            }
            if (rule.key === 'FlatModifier' && typeof rule.selector === 'string') {
                const value = numeric(rule.value, level)
                const type = typeof rule.type === 'string' ? rule.type : 'untyped'
                if (value === null || !['untyped', 'item'].includes(type)) continue
                const sel = rule.selector
                if (sel === 'hp') mods.hp += value
                else if (sel === 'hp-per-level') mods.hpPerLevel += value
                else if (sel === 'land-speed' || sel === 'speed') mods.speed += value
                else if (STAT_SELECTORS.has(sel)) mods.stat[sel as 'perception'] = (mods.stat[sel as 'perception'] ?? 0) + value
                else if ((SKILL_KEYS as string[]).includes(sel)) mods.skill[sel as SkillKey] = (mods.skill[sel as SkillKey] ?? 0) + value
                else continue
                mods.sources.push({ label: entry.name, target: sel, value })
                continue
            }
            if (rule.key === 'ActiveEffectLike' && rule.mode === 'upgrade' && typeof rule.path === 'string') {
                // A escolha do ChoiceSet entra no caminho: "system.skills.{…fighterSkill}.rank" ou o caminho inteiro (Canny Acumen).
                const path = rule.path.replace(/\{item\|flags\.system\.rulesSelections\.([\w-]+)\}/g, (_, flag: string) => selections[flag] ?? '?')
                const target = path.includes('?') ? null : rankTarget(path)
                const value = numeric(rule.value, level)
                if (target && value !== null) upgrade(target, value)
                else if (target && !target.includes('-weapons')) {
                    const from = rankSources(rule.value)
                    if (from) mods.rankRefs.push({ target, from })
                }
            }
        }
        // Golpe que só vale em forma, efeito ou modo que a ficha não marca (Werecreature, Core Cannon).
        if (!limited && rulesNow.some((r) => r.key === 'Strike' && r.predicate && !r.fist) && !WITCH_NOTES[entry.id]) warnings.push({ code: 'UNSUPPORTED_EFFECT', level: 'info', ref: slot, message: effectMessage(entry.name, 'Strike') })
        const sense = FEAT_SENSES[entry.aon?.id ?? '']
        if (sense && !mods.senses.includes(sense)) mods.senses.push(sense)
        // Apparition Sense (War of Immortals pg. 22); preciso com a Invocation of Resilience do Seer no 17º (pg. 15).
        if (entry.id === 'feat:feat-7120') mods.senses.push(level >= 17 && has.has('seer') ? 'Apparition Sight (precise) 30 ft' : 'Apparition Sight (imprecise) 30 ft')
        // Peerless Form (Player Core 2 pg. 126): +2 de status em Fortitude e Vontade, sempre ligado.
        if (entry.id === 'feat:feat-6034') for (const s of ['fortitude', 'will'] as const) mods.stat[s] = (mods.stat[s] ?? 0) + 2
        // A escolha é o próprio caminho e o efeito ficou fora do catálogo ("ActiveEffectLike:{item|…}" em `unsupported`):
        // Canny Acumen (Player Core pg. 253), especialista na escolha e mestre no 17º.
        const pathChoice = PATH_CHOICE_GRANTS[entry.name.toLowerCase()]
        if (pathChoice && !limited) {
            const target = selections[pathChoice.flag] ? rankTarget(selections[pathChoice.flag]) : null
            const value = [...pathChoice.ranks].reverse().find(([at]) => level >= at)?.[1]
            if (target && value) upgrade(target, value)
        }
        const fixed = RANK_GRANTS[entry.aon?.id ?? '']
        if (fixed && !limited) upgrade(...fixed)
    }

    /**
     * Order Explorer (Player Core pg. 129): "Choose an order other than your own. You gain a 1st-level feat that lists that
     * order as a prerequisite". Cada ordem tem um só, o mesmo que ela concede a quem é dela.
     */
    const exploreOrder = (order: RuleEntry, slot: string, slotLevel: number) => {
        if (taken.some((t) => t.slot !== slot && t.entry.type === order.type && t.entry.name === order.name)) {
            warnings.push({ code: 'ORDER_REPEATED', level: 'warn', ref: slot, message: tr(
                `Order Explorer: você já é da ordem ${order.name}; escolha outra (Player Core pg. 129).`, `Order Explorer: you're already in the ${order.name} order; choose another (Player Core pg. 129).`) })
            return
        }
        for (const { id } of SUBCLASS_GRANTS[order.id] ?? []) {
            const feat = rules.get(id)
            if (!feat) ctx.missing?.add(id)
            else if (!has.has(feat.name.toLowerCase())) take(feat, `${slot}/grant:${feat.aon.id}`, slotLevel, 'granted', 1)
        }
    }

    /** Multifarious Muse (Player Core pg. 101): o talento de 1º nível da outra musa, sem a magia dela. */
    const exploreMuse = (muse: RuleEntry, slot: string, slotLevel: number) => {
        if (taken.some((t) => t.slot !== slot && t.entry.type === muse.type && t.entry.name === muse.name)) {
            warnings.push({ code: 'MUSE_REPEATED', level: 'warn', ref: slot, message: tr(
                `Multifarious Muse: ${muse.name} já é a sua musa; escolha outra (Player Core pg. 101).`, `Multifarious Muse: ${muse.name} is already your muse; choose another (Player Core pg. 101).`) })
            return
        }
        const own = (muse.rules ?? []).flatMap((r) => (r.key === 'GrantItem' && typeof r.grantId === 'string' ? [r.grantId] : []))
        for (const id of [...own, ...(SUBCLASS_GRANTS[muse.id] ?? []).map((g) => g.id)]) {
            const feat = rules.get(id)
            if (!feat) ctx.missing?.add(id)
            else if (!has.has(feat.name.toLowerCase())) take(feat, `${slot}/grant:${feat.aon.id}`, slotLevel, 'granted', 1)
        }
    }

    const take = (entry: RuleEntry, slot: string, slotLevel: number, kind: TakenFeat['kind'], depth: number, limited = false, answered?: Record<string, string>) => {
        const prereq: TakenFeat['prereq'] = { result: 'ok', parts: [] }
        const majors = entry.id === MAJOR_LESSON ? taken.filter((t) => t.entry.id === entry.id).length : 0
        const again = majors ? majorLessonWarning(slot, slotLevel, majors) : undefined
        if (again) warnings.push(again)
        taken.push({ slot, level: slotLevel, entry, kind, prereq, ...(limited ? { limited: true } : {}), ...(answered && Object.keys(answered).length ? { answered } : {}) })
        has.add(entry.name.toLowerCase())
        // Talento legado sem sucessor cita o nome antigo do pré-requisito ("Power Attack" é o Vicious Swing de hoje).
        // Witch's Armaments junta "Living Hair" e "Eldritch Nails": só vale o ataque escolhido.
        const armament = entry.id === ARMAMENTS ? armamentName(state.choices, slot) : undefined
        if (armament) has.add(armament)
        else if (entry.type === 'feat' && entry.id !== ARMAMENTS) for (const old of entry.legacyNames ?? []) has.add(old.toLowerCase())
        if (entry.type === 'druidic-order') for (const order of orderNames(entry.name)) has.add(order)
        apply(entry, slot, slotLevel, depth, limited, answered)
    }

    for (const award of ctx.awarded) if (award.level <= level) take(award.entry, `awarded:${award.entry.aon.id}`, award.level, 'granted', 0, false, award.answered && answeredFlags(award.entry, award.answered))

    const dedications = slots.flatMap((slot) => {
        const raw = state.choices[slot.key]
        const entry = raw && 'id' in raw ? rules.get(raw.id) : undefined
        return entry && isDedication(entry) ? [{ level: slot.level, names: archetypesOf(entry) }] : []
    })
    const archetypesAt = (at: number) => new Set([...(ctx.archetypes ?? []), ...dedications.flatMap((d) => d.level <= at ? d.names : [])].map((n) => n.toLowerCase()))
    // O que a subclasse e o antecedente já dão conta como escolhido (Whispers of Weakness do mistério Ancestors).
    const seen = new Map(taken.flatMap((t) => (t.entry.type === 'feat' ? [[t.entry.id, tr('concedido', 'granted')] as [string, string]] : [])))
    for (const slot of slots) {
        if (slot.level > level) continue
        const raw = state.choices[slot.key]
        if (!raw || !('id' in raw)) continue
        const entry = rules.get(raw.id)
        if (!entry) {
            warnings.push({ code: 'ENTRY_NOT_FOUND', level: 'error', ref: slot.key, message: tr(`${slot.label} ${slot.level}: talento fora do catálogo atual (${raw.id}).`, `${slot.label} ${slot.level}: feat not in the current catalog (${raw.id}).`) })
            continue
        }
        const cap = slot.maxLevel ?? slot.level
        if (featLevel(entry, has) > cap) {
            warnings.push({ code: 'LEVEL_TOO_LOW', level: 'warn', ref: slot.key, message: tr(`${entry.name} é de nível ${entry.level}, acima do limite do slot (${cap}).`, `${entry.name} is level ${entry.level}, above the slot limit (${cap}).`) })
        }
        if (!fitsSlot(entry, slot.kind, { className: ctx.className, ancestryTraits: ctx.ancestryTraits, archetypes: archetypesAt(slot.level) }) || !fitsSlotTraits(entry, slot)) {
            warnings.push({ code: 'WRONG_SLOT', level: 'warn', ref: slot.key, message: isDailySlot(slot.key)
                ? tr(`${entry.name} não é talento de Fighter e não cabe em ${slot.label}.`, `${entry.name} is not a fighter feat and doesn't fit ${slot.label}.`)
                : slot.mentalSkill && fitsSlotTraits(entry, { ...slot, mentalSkill: false }) && entry.traits?.some((t) => /^skill$/i.test(t))
                ? tr(`${entry.name}: neste nível o talento é de uma perícia de Inteligência, Sabedoria ou Carisma (Skillful Lessons, Player Core 2 pg. 100).`,
                    `${entry.name}: at this level the feat must be for an Intelligence-, Wisdom-, or Charisma-based skill (Skillful Lessons, Player Core 2 pg. 100).`)
                : wrongElement(entry, slot) ? tr(`${entry.name}: impulso de elemento que você não tem no nível ${slot.level} (Rage of Elements pg. 13).`, `${entry.name}: impulse of an element you don't have at level ${slot.level} (Rage of Elements pg. 13).`)
                : slot.skills && fitsSlot(entry, 'skill', { ancestryTraits: [] }) ? tr(`${slot.label}: ${entry.name} não é talento de ${slot.skills.map((s) => SKILL_LABEL[s]).join(' nem de ')}.`, `${slot.label}: ${entry.name} is not a feat for ${slot.skills.map((s) => SKILL_LABEL[s]).join(' or ')}.`)
                : tr(`${entry.name} não é ${slot.label.toLowerCase()}.`, `${entry.name} is not a ${slot.label.toLowerCase()}.`) })
        }
        const before = seen.get(entry.id)
        if (before && !isIkonFeat(entry) && !REPEATABLE_FEATS.has(entry.name.toLowerCase()) && !/\b(special|more than once|multiple times)\b/i.test(entry.summary ?? '')) {
            warnings.push({ code: 'DUPLICATE_FEAT', level: 'info', ref: slot.key, message: tr(`${entry.name} já foi escolhido (${before}); confira se pode repetir.`, `${entry.name} was already chosen (${before}); check that it can repeat.`) })
        }
        seen.set(entry.id, `${slot.label} ${slot.level}`)
        take(entry, slot.key, slot.level, slot.kind, 0)
    }

    // Initial Eidolon Ability com o eidolon Fey: o Fey Gift Spells dá o Magical Understudy (Impossible Magic pp. 75 e 91).
    const initial = taken.find((t) => INITIAL_ABILITY.has(t.entry.id))
    if (initial && !has.has('magical understudy') && taken.some((t) => t.limited && FEY_EIDOLONS.has(t.entry.id))) {
        const feat = rules.get(MAGICAL_UNDERSTUDY)
        if (feat) take(feat, `${initial.slot}/grant:${feat.aon.id}`, initial.level, 'granted', 1)
        else ctx.missing?.add(MAGICAL_UNDERSTUDY)
    }

    // Talento de classe que um arquétipo lista ("Additional Feats": Assisting Shot no Archer) só conta como talento de
    // arquétipo com a dedicação daquele arquétipo (Player Core pg. 215); sem ela, a vaga de arquétipo não o aceita.
    for (const feat of taken) {
        if (feat.kind !== 'archetype' || isDedication(feat.entry) || feat.entry.traits?.some((t) => /^archetype$/i.test(t))) continue
        const listed = new Set(archetypesOf(feat.entry))
        if (taken.some((t) => isDedication(t.entry) && t.level <= feat.level && archetypesOf(t.entry).some((name) => listed.has(name)))) continue
        const names = feat.entry.feat?.archetype?.join(', ') ?? ''
        warnings.push({ code: 'ARCHETYPE_NO_DEDICATION', level: 'warn', ref: feat.slot, message: tr(
            `${feat.entry.name} só conta como talento de arquétipo com a dedicação de ${names}.`,
            `${feat.entry.name} only counts as an archetype feat with the ${names} dedication.`) })
    }

    const exemplar = exemplarChoices(taken, state.choices, rules)
    children.push(...exemplar.children)
    warnings.push(...exemplar.warnings)

    for (const feat of taken) {
        const source = RESILIENCY.exec(feat.entry.name)?.[1].toLowerCase()
        if (!source || feat.level > level || feat.limited) continue
        const is = (t: TakenFeat, trait: string) => t.entry.traits?.some((x) => x.toLowerCase() === trait) ?? false
        const value = 3 * taken.filter((t) => t.level <= level && !t.limited && is(t, 'archetype') && !is(t, 'skill') && archetypesOf(t.entry).includes(source)).length
        mods.hp += value
        mods.sources.push({ label: feat.entry.name, target: 'hp', value })
    }

    for (const feat of taken) {
        const note = FEAT_NOTES[feat.entry.id]
        if (note) warnings.push({ code: 'UNSUPPORTED_EFFECT', level: 'info', ref: feat.slot, message: `${feat.entry.name}: ${note}` })
        for (const effect of mixedBloodline(feat.entry) ? [] : feat.entry.unsupported ?? []) {
            if (silentEffect(effect) || APPLIED[feat.entry.id]?.test(effect) || variableGiftNote(feat.entry, effect)) continue
            // O dado maior já entra no golpe (`dieStepWeapons`).
            if (effect === CHOSEN_PATH_EFFECT && skillPathFlag(feat.entry)) continue
            if (isDeadlySimplicity(feat.entry.id) && effect === 'ItemAlteration:damage-dice-faces') continue
            // A frase da inata que o suplemento estrutura (INNATE_SUPPLEMENT) já está nas magias.
            if (INNATE_SUPPLEMENT[feat.entry.aon?.id ?? ''] && !/^[A-Z]\w+:/.test(effect)) continue
            warnings.push({ code: 'UNSUPPORTED_EFFECT', level: 'info', ref: feat.slot, message: effectMessage(feat.entry.name, effect) })
        }
    }
    if (owned.length) {
        const slugs = new Set([...has].map(slugOf))
        for (const o of owned) {
            const target = rankTarget(o.path)
            const value = numeric(o.value, level)
            if (target && value !== null && ownedPredicate(o.predicate, slugs)) upgrade(target, value)
        }
    }
    return { taken, children, mods, attacks: hairStrikes(attacks, taken), has }
}

const isDedication = (entry: RuleEntry) => entry.traits?.some((trait) => /^dedication$/i.test(trait)) ?? false
const archetypeOf = (entry: RuleEntry) => (entry.feat?.archetype?.[0] ?? entry.name.replace(/ Dedication$/i, '')).trim().toLowerCase()
/** Todos os arquétipos da dedicação: a Vigilante Dedication é também a do Gray Gardener (Night of the Gray Death pg. 64). */
const archetypesOf = (entry: RuleEntry) => (entry.feat?.archetype?.length ? entry.feat.archetype : [entry.name.replace(/ Dedication$/i, '')]).map((n) => n.trim().toLowerCase())

interface FeatSnapshot {
    prereq: PrereqContext
    taken: TakenFeat[]
}

/**
 * Dedicações cuja trava foge do padrão "duas outras do próprio arquétipo" (Player Core pg. 215), pelo id ou pelo
 * arquétipo. `need`: quantos talentos; `counts`: outros arquétipos cujos talentos contam; `allows`: dedicação liberada
 * antes; `gm`: o texto deixa a liberação com o mestre (vira "confira", não falha).
 */
const DEDICATION_LOCK: Record<string, { need?: number; counts?: string[]; allows?: string[]; gm?: string }> = {
    // Pathfinder #151 pg. 74: "until you have gained one other feat from the juggler archetype".
    juggler: { need: 1 },
    // Guns & Gears pg. 140: "other than Beast Gunner Dedication … from the spellshot or beast gunner archetypes".
    spellshot: { counts: ['beast gunner'], allows: ['beast gunner'] },
    // Tian Xia Character Guide pg. 116 e Gatewalkers pg. 240: contam os talentos de familiar master.
    'familiar sage': { counts: ['familiar master'] },
    'scion of domora': { counts: ['familiar master'] },
    // Impossible Lands pg. 224 (a versão do Pathfinder #158 segue o padrão).
    'feat:feat-2198': { counts: ['student of perfection'] },
    // Character Guide pg. 101: "other than Halcyon Speaker Dedication … Magaambyan Attendant or halcyon speaker".
    'magaambyan attendant': { counts: ['halcyon speaker'], allows: ['halcyon speaker'] },
    // Hellfire Dispatches pg. 35 (Gray Corsair Training): "feats from the Pirate archetype as if they were Steel Falcon".
    'steel falcon': { counts: ['pirate'] },
    // Player Core 2 pg. 192: uma segunda dedicação "closely tied to that cause" dispensa os dois talentos.
    'feat:feat-6286': { gm: tr('se a nova dedicação for ligada à causa do Cavalier, o mestre pode liberá-la antes (Player Core 2 pg. 192)',
        'if the new dedication is closely tied to your cavalier cause, the GM can allow it early (Player Core 2 pg. 192)') },
}
const lockRule = (entry: RuleEntry) => DEDICATION_LOCK[entry.id] ?? DEDICATION_LOCK[archetypeOf(entry)]
/**
 * Talentos que dão uma dedicação "even if you normally couldn't take another dedication feat": Multitalented (Player
 * Core pg. 65), Social Purview (Player Core 2 pg. 219) e Speak for the Gravelands (Claws of the Tyrant pg. 110).
 */
const LOCK_BYPASS = new Set(['multitalented', 'social purview', 'speak for the gravelands'])
/** A dedicação que estes concedem entra no arquétipo deles, sem trava própria (Gray Corsair Training: Pirate no Steel Falcon). */
const MERGED_GRANT = new Set(['gray corsair training'])
const mergedGrant = (feat: TakenFeat, taken: TakenFeat[]) => feat.kind === 'granted' && feat.slot.includes('/grant:')
    && MERGED_GRANT.has(taken.find((t) => t.slot === feat.slot.slice(0, feat.slot.indexOf('/grant:')))?.entry.name.toLowerCase() ?? '')

/**
 * O arquétipo e o seu par de edição: o índice responde o id do arquétipo legado com o sucessor (Hellknight Armiger →
 * Hellknight, Hellfire Dispatches). Uma escolha legada pode vir no sucessor e a dedicação não (depende das listas
 * carregadas): os talentos de um contam para o outro.
 */
export function archetypeFamily(rules: RulesIndex | undefined): (name: string) => Set<string> {
    const cache = new Map<string, Set<string>>()
    return (name) => {
        const key = name.trim().toLowerCase()
        let family = cache.get(key)
        if (!family) {
            family = new Set([key])
            for (const entry of rules?.named(name.trim()) ?? []) {
                if (entry.type !== 'archetype') continue
                const successor = rules?.get(entry.id)
                if (successor) family.add(successor.name.toLowerCase())
            }
            cache.set(key, family)
        }
        return family
    }
}

/**
 * O pré-requisito do talento. As psyche actions do Remaster escrevem o seu em "Requirements" ("precise discipline subconscious
 * mind", Dark Archive Remastered pg. 27; no legado era "Prerequisites"), e o catálogo só guarda "Prerequisites".
 */
const REQUIREMENT_FEATS: Record<string, string> = {
    ...TACTICS_REQUIREMENTS,
    'feat-8332': 'wandering reverie subconscious mind', 'feat-8333': 'emotional acceptance subconscious mind',
    'feat-8334': 'precise discipline subconscious mind', 'feat-8335': 'gathered lore subconscious mind',
}
const prerequisiteOf = (entry: RuleEntry): string | undefined => entry.prerequisites?.text ?? apparitionRequirement(entry.aon?.id) ?? REQUIREMENT_FEATS[entry.aon?.id ?? '']

/**
 * Mighty Bulwark (Battlecry! pg. 45) e Shield Salvation (Player Core 2 pg. 187) são talento de Guardian e, na mesma página da
 * AON, do Sentinel e do Bastion: a dedicação que ela pede é de quem os pega pelo arquétipo, não na vaga de talento da classe
 * nem no talento de Guardian que o Basic e o Advanced Defender dão.
 */
const GUARDIAN_AND_ARCHETYPE = new Set(['feat-6413', 'feat-6266'])
const asGuardianFeat = (entry: RuleEntry, slot: string, className: string | undefined): boolean => GUARDIAN_AND_ARCHETYPE.has(entry.aon?.id ?? '')
    && (/^class-feat-\d+$/.test(slot) ? className === 'Guardian' : /\/choice:(feat|advancedFeat)$/.test(slot))

function acquisition(entry: RuleEntry, { prereq, taken }: FeatSnapshot, bypassLock = false, family = archetypeFamily(undefined), slot = ''): TakenFeat['prereq'] {
    if (asGuardianFeat(entry, slot, prereq.className)) return { result: 'ok', parts: [] }
    // Loremaster Dedication (Advanced Player's Guide pg. 179): "You can take feats in the loremaster's additional feats entry even
    // if you don't meet the enigma muse prerequisite".
    const loremaster = prereq.has.has('loremaster dedication') && entry.feat?.archetype?.includes('Loremaster')
    const text = loremaster ? prerequisiteOf(entry)?.split(';').filter((p) => p.trim().toLowerCase() !== 'enigma muse').join(';') : prerequisiteOf(entry)
    // Versatile Performance (Player Core pg. 101): "use your proficiency rank in Performance to meet the prerequisites of skill
    // feats that require a particular proficiency rank in Deception, Diplomacy, or Intimidation".
    const versatile = prereq.has.has('versatile performance') && entry.traits?.some((t) => /^skill$/i.test(t))
    // Deceptive Tactics (Battlecry! pg. 30): o rank de Warfare Lore no lugar do de Enganação.
    const deceptive = prereq.has.has('deceptive tactics') && DIVERSION_FEATS.has(entry.aon?.id ?? '')
    const result = evaluatePrereqs(text, versatile || deceptive ? { ...prereq,
        skillRank: (s) => Math.max(prereq.skillRank(s), versatile && PERFORMANCE_FOR.has(s) ? prereq.skillRank('performance') : 0,
            deceptive && s === 'deception' ? prereq.loreRank('warfare') : 0) as Rank } : prereq)
    // Dedicação (Player Core pg. 215): os outros talentos do arquétipo precisam entrar antes da nova dedicação.
    if (isDedication(entry) && !bypassLock) for (const dedication of taken.filter((feat) => isDedication(feat.entry) && feat.entry.id !== entry.id && !mergedGrant(feat, taken))) {
        const rule = lockRule(dedication.entry)
        if (rule?.allows?.includes(archetypeOf(entry))) continue
        const counted = new Set([...archetypesOf(dedication.entry), ...(rule?.counts ?? [])].flatMap((name) => [...family(name)]))
        const other = new Set(taken.filter((feat) => !isDedication(feat.entry) && feat.level >= dedication.level
            && feat.entry.feat?.archetype?.some((name) => [...family(name)].some((n) => counted.has(n)))).map((feat) => feat.entry.id))
        const need = rule?.need ?? 2
        if (other.size < need) {
            const missing = need - other.size
            const text = tr(
                `Faltam ${missing} talento(s) de ${dedication.entry.name} antes de outra dedicação${rule?.gm ? `; ${rule.gm}` : ''}.`,
                `${missing} more ${dedication.entry.name} feat(s) are needed before another dedication${rule?.gm ? `; ${rule.gm}` : ''}.`,
            )
            if (rule?.gm) {
                result.parts.push({ text, result: 'unknown', code: 'DEDICATION_LOCK' })
                if (result.result === 'ok') result.result = 'unknown'
            } else {
                result.parts.push({ text, result: 'fail', code: 'DEDICATION_LOCK' })
                result.result = 'fail'
            }
        }
    }
    return result
}

/** Player Core pg. 17, 29: as escolhas de um nível podem entrar na ordem em que cumprem seus pré-requisitos. */
export function featHistory(taken: TakenFeat[], children: ChildSlot[], state: BuildState, warnings: Warning[],
    snapshot: (state: BuildState) => FeatSnapshot, family = archetypeFamily(undefined),
) {
    const choices = taken.filter((feat) => feat.kind !== 'granted')
    const parents = new Map(children.map((child) => [child.key, child.parent]))
    const bypass = new Set(children.filter((child) => LOCK_BYPASS.has(taken.find((t) => t.slot === child.parent)?.entry.name.toLowerCase() ?? '')).map((child) => child.key))
    const disallowed = new Set(['LEVEL_TOO_LOW', 'WRONG_SLOT', 'CLASS_DEDICATION', 'SOURCE_NOT_ALLOWED', 'LEGACY_NOT_ALLOWED', 'RARITY_DENIED'])
    const invalid = new Set(warnings.filter((w) => disallowed.has(w.code)).map((w) => w.ref))
    const byLevel = new Map<number, TakenFeat[]>()
    for (const feat of choices) {
        const group = byLevel.get(feat.level) ?? []
        group.push(feat)
        byLevel.set(feat.level, group)
    }

    const initial = { ...state.choices }
    for (const feat of choices) delete initial[feat.slot]
    const earlier = new Map<number, BuildState['choices']>()
    let accepted = initial
    const needsContext = (entry: RuleEntry) => !!prerequisiteOf(entry)?.trim() || isDedication(entry)

    // Só refaz o retrato quando existe requisito a avaliar. Concessões e efeitos da escolha reaparecem juntos
    // quando a escolha entra; um talento não pode usar o efeito que ele mesmo (ou um dependente dele) dá.
    const resolve = (level: number, previous: BuildState['choices'], skipped?: string) => {
        const pending = (byLevel.get(level) ?? []).filter((feat) => feat.slot !== skipped)
            .sort((a, b) => Number(needsContext(a.entry)) - Number(needsContext(b.entry)))
        const ordinary = pending.filter((feat) => !isDedication(feat.entry))
        const dedications = pending.filter((feat) => isDedication(feat.entry))

        const visit = (selected: BuildState['choices'], results: Map<string, TakenFeat['prereq']>) => {
            let current: FeatSnapshot | undefined
            const read = () => current ??= snapshot({ ...state, level, choices: selected })
            const tryChoice = (feat: TakenFeat) => {
                const parent = parents.get(feat.slot)
                const available = parent === undefined || !!selected[parent] || read().taken.some((t) => t.slot === parent)
                let result: TakenFeat['prereq']
                if (available) result = needsContext(feat.entry) ? acquisition(feat.entry, read(), bypass.has(feat.slot), family, feat.slot) : feat.prereq
                else {
                    const text = tr('A escolha que concede esta vaga precisa ser elegível.', 'The choice that grants this slot must be eligible.')
                    result = { result: 'fail', parts: [{ text, result: 'fail' }] }
                }
                results.set(feat.slot, result)
                return result.result !== 'fail' && !invalid.has(feat.slot)
            }

            let changed = true
            while (changed) {
                changed = false
                for (const feat of ordinary) {
                    if (selected[feat.slot] || !tryChoice(feat)) continue
                    selected[feat.slot] = state.choices[feat.slot]
                    current = undefined
                    changed = true
                }
            }

            // Duas dedicações disponíveis podem produzir ordens diferentes: uma pode liberar seus dois talentos
            // neste nível e deixar a outra entrar depois. Só há ramificação quando ambas já podem ser escolhidas.
            const available = dedications.filter((feat) => !selected[feat.slot] && tryChoice(feat))
            let best = { selected, results, read, count: pending.filter((feat) => selected[feat.slot]).length }
            for (const feat of available) {
                const branch = visit({ ...selected, [feat.slot]: state.choices[feat.slot] }, new Map(results))
                if (branch.count > best.count) best = branch
                if (best.count === pending.length) break
            }
            return best
        }
        return visit({ ...previous }, new Map())
    }

    const warnPrereq = (feat: TakenFeat) => {
        for (const part of feat.prereq.parts) {
            if (part.result === 'fail') warnings.push({
                code: part.code ?? 'PREREQ_FAIL', level: 'warn', ref: feat.slot,
                message: `${feat.entry.name}: ${part.reason ?? part.text}`,
            })
            else if (part.result === 'unknown') warnings.push({ code: part.code ?? 'PREREQ_UNKNOWN', level: 'info', ref: feat.slot, message: part.code ? `${feat.entry.name}: ${part.text}`
                : tr(`${feat.entry.name}: confira o pré-requisito "${part.text}".`, `${feat.entry.name}: check the prerequisite "${part.text}".`) })
        }
    }
    const daily: TakenFeat[] = []
    for (const [level, group] of [...byLevel].sort(([a], [b]) => a - b)) {
        earlier.set(level, accepted)
        const next = resolve(level, accepted)
        accepted = next.selected
        for (const feat of group) {
            const result = next.results.get(feat.slot)
            if (result) feat.prereq = result
            if (isDailySlot(feat.slot) && feat.prereq.result === 'fail') { daily.push(feat); continue }
            warnPrereq(feat)
        }
    }
    // Combat Flexibility escolhe de novo a cada dia: o que falhava no nível da vaga vale se o personagem de hoje cumpre.
    for (const feat of daily) {
        const today = acquisition(feat.entry, snapshot({ ...state, choices: accepted }), bypass.has(feat.slot), family, feat.slot)
        if (today.result !== 'fail') {
            feat.prereq = today
            if (!invalid.has(feat.slot)) accepted = { ...accepted, [feat.slot]: state.choices[feat.slot] }
        }
        warnPrereq(feat)
    }

    const picker = new Map<number, Map<string, FeatSnapshot>>()
    return (slot: string, level: number, entry: RuleEntry): TakenFeat['prereq'] => {
        const saved = byLevel.get(level)?.find((feat) => feat.slot === slot && feat.entry.id === entry.id)
        if (saved) return saved.prereq
        if (!needsContext(entry)) return { result: 'ok', parts: [] }
        const at = picker.get(level) ?? new Map<string, FeatSnapshot>()
        if (!picker.has(level)) picker.set(level, at)
        let context = at.get(slot)
        if (!context) {
            const next = [...earlier].find(([chosenAt]) => chosenAt >= level)?.[1] ?? accepted
            context = resolve(level, next, slot).read()
            at.set(slot, context)
        }
        const result = acquisition(entry, context, bypass.has(slot), family, slot)
        if (result.result !== 'fail' || !isDailySlot(slot)) return result
        const key = `${slot}@today`
        let today = at.get(key)
        if (!today) {
            const others = { ...accepted }
            delete others[slot]
            today = snapshot({ ...state, choices: others })
            at.set(key, today)
        }
        return acquisition(entry, today, bypass.has(slot), family, slot)
    }
}

/** ChoiceSet cujo valor é o caminho do rank, com o efeito que o catálogo não estrutura: flag e [nível, rank]. */
const PATH_CHOICE_GRANTS: Record<string, { flag: string; ranks: [number, Rank][] }> = {
    'canny acumen': { flag: 'cannyAcumen', ranks: [[1, 2], [17, 3]] },
}

/** Graduação fixa que o texto do talento dá e o catálogo não estrutura: [alvo, rank]. */
const RANK_GRANTS: Record<string, [string, Rank]> = {
    // Animal Skin (Player Core 2 pg. 78): "Your proficiency in unarmored defense increases to expert".
    'feat-5824': ['defense:unarmored', 2],
    // Juggernaut's Fortitude (Player Core 2 pg. 176): "Your proficiency rank in Fortitude saves increases to master".
    'feat-6195': ['fortitude', 3],
    // Eagle Eye (Guns & Gears Remastered pg. 127): "You become a master in Perception".
    'feat-3220': ['perception', 3],
    // Resolute (Dark Archive Remastered pg. 49): "Your proficiency rank in Will saves increases to master".
    'feat-8403': ['will', 3],
    // Ironclad Fortitude (Battlecry! pg. 53): "Your proficiency rank in Fortitude saves increases to master".
    'feat-7898': ['fortitude', 3],
}
