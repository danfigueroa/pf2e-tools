import { APPARITION_CASTER, APPARITION_FEAT_SPELLS, TRUE_CHANNEL, apparitionData, apparitionSpellId } from './animist'
import { taughtByFeats } from './witch'
// Magias (MOTOR-DE-REGRAS §8). Regras e dados conferidos na AON:
// - Conjuração da classe (tradições, tipo, atributo) derivada do texto de cada classe (`class.casting`).
// - Magias por dia: tabela de cada classe gerada da AON por `fetch-rules-tables.mjs` (`core/tables` → `spellSlots`).
// - CD de magia = 10 + proficiência + atributo; ataque = proficiência + atributo (Player Core pg. 298, "Spell Attack Modifier
//   and Spell DC", com a proficiência de Player Core pg. 11).
// - Foco (Player Core pg. 298): pool = número de magias de foco que gastam ponto, até 3; truques de foco não contam.
//   Magias de foco e truques são elevados à metade do nível, arredondada para cima.
import { innateGrants } from './innateSupplement'
import { ALL_SIGNATURE, FACELESS_SPELLS, FACELESS_TRICKSTER, MUSE_SPELLS } from './bard'
import { addDirgeSlots, dirgeSpells } from './necromancer'
import { addGiftedPower, GIFTED_POWER, MYSTERIOUS_REPERTOIRE } from './oracle'
import { BLOODLINE_VARIABLE, bloodlineTradition, DRACONIC } from './bloodlineGifts'
import { customLabel } from './custom'
import { BATTLE_CREED, BLOODRAGER, CLASS_ARCHETYPES, SENESCHAL } from './classArchetypes'
import { ARCHETYPE_CASTING, BASIC_SPELLCASTING, dedicationEidolon, FEY_EIDOLONS, FEY_GIFT, INITIAL_ABILITY } from './summoner'
import { FOCUS_GRANTS } from './focusGrants.gen'
import { DEDICATION_INITIAL, TIER_FEATS, focusOptions, grantOf, isAdvancedDomain, typeOfAon, type FocusContext } from './focusChoices'
import { tr } from '../../../i18n'
import type { BuildState, CasterChoices } from '../types'
import type { RuleEntry } from '../rules/types'
import type { AttributeKey, Pending, Rank, Warning } from './types'

export type Tradition = 'arcane' | 'divine' | 'occult' | 'primal'

export interface SpellSlotTable {
    classes: Record<string, { source?: string; maxRank?: number; perDay: Record<string, (number | number[])[]> }>
    archetype?: ArchetypeSlotTable
}

export interface Caster {
    key: string
    name: string
    tradition: Tradition | null
    type: 'prepared' | 'spontaneous'
    attribute: AttributeKey
    rank: Rank
    /** Magias por dia do rank 0 (truques) ao 10. */
    perDay: number[]
    dc: number
    attack: number
    /** Preparado de grimório (Wizard, Magus…): tem grimório além das preparadas. */
    spellbook: boolean
    source?: string
    restricted?: { kind: 'curriculum' | 'font'; perDay: number[]; optionsByRank: Record<number, string[]> }
    /** Magias conhecidas concedidas e acesso à lista fora da tradição. */
    accessible?: string[]
    /** Talentos que deram o acesso (Fey Caller); sem eles, foi a divindade. */
    accessFrom?: string
    /** Quantas magias de fora da tradição o repertório aceita (Mysterious Repertoire). */
    offList?: number
    /** Outra lista, só das magias com um destes traços (Fey Gift Spells). */
    accessTraits?: { tradition: Tradition; traits: readonly string[]; from: string }
    automaticPrepared?: Record<string, string[]>
    signatureRanks?: number[]
    signatureCount?: number
    /** Assinaturas além da de cada rank, de rank base até `maxRank` (`SIGNATURE_EXTRA`). */
    signatureExtra?: { count: number; maxRank: number }
    signatures?: { id: string; learnedRank: number; ranks: number[]; extra?: boolean; fixed?: boolean }[]
    /** Todo o repertório é assinatura, sem escolha (Ultimate Polymath, Unlimited Signature Spells). */
    signatureAll?: boolean
    /** Atributo de dedicação sem atributo fixo: os que o personagem pode usar (o do pré-requisito) e o escolhido. */
    attributeChoice?: { key: string; options: AttributeKey[]; chosen?: AttributeKey }
    /** Tradições que a fonte de arquétipo aceita (lista fechada do texto); vazio = qualquer uma. */
    traditionOptions?: Tradition[]
    patronChoice?: { key: string; options: string[]; chosen?: string; from: string }
    fontChoice?: { key: string; options: ('heal' | 'harm')[]; chosen?: 'heal' | 'harm' }
    /** Como o conjurador conhece as magias que prepara ou lança (só a classe; arquétipo fica sem). */
    known?: KnownSpells
    /** Magias que a subclasse põe no repertório sozinha (dons da linhagem, mistério, mente consciente). */
    granted?: { id: string; rank: number; from: string }[]
}

/**
 * Magias conhecidas, pela regra de cada classe (texto da AON):
 * - `list`: prepara de todas as comuns da lista da tradição (Cleric, Druid);
 * - `book`: prepara do que guardou num grimório, familiar ou dirge, que cresce duas magias por nível;
 * - `repertoire`: lança do repertório, uma magia por espaço da tabela em cada rank.
 */
export interface KnownSpells {
    kind: 'list' | 'book' | 'repertoire'
    /** Onde as magias ficam: "Grimório", "Familiar", "Dirge", "Repertório", "Lista divina". */
    name: string
    source: string
    /** Livro: truques e magias com rank que a regra dá até o nível atual (sem os extras da subclasse). */
    cantrips?: number
    spells?: number
    /** Repertório: quantas o jogador escolhe por rank (espaços da tabela, menos o dom da linhagem do Sorcerer). */
    perRank?: number[]
    /** O que a regra soma por fora e o app não conta (currículo, linhagem, mente consciente). */
    note?: string
    /** Vagas de aprendizado do mago agrupadas pelo maior rank permitido quando adquiridas. */
    learnSlots?: number[]
    /** Currículo da escola (Wizard): as magias que valem para as vagas a mais e quantas entram no grimório. */
    curriculum?: { ids: string[]; spells: number; learnByRank: Record<number, number>; optionsByRank: Record<number, string[]> }
}

/** Livros: truques e magias de 1º rank no 1º nível; depois, duas magias por nível de qualquer rank com espaço. */
const BOOKS: Record<string, { name: string; source: string; cantrips: number; spells: number; note?: string }> = {
    // Player Core pg. 192, "Spellbook": 10 truques e cinco de 1º rank, mais duas do currículo da escola.
    wizard: { name: tr('Grimório', 'Spellbook'), source: 'Player Core pg. 192', cantrips: 10, spells: 5,
        note: tr('Mais as magias do currículo da escola (duas no 1º nível e uma a cada rank novo), fora desta conta.', 'Plus your school\'s curriculum spells (two at 1st level and one per new rank), outside this count.') },
    // Impossible Magic pg. 9, "Spellbook": oito truques e cinco de 1º rank.
    magus: { name: tr('Grimório', 'Spellbook'), source: 'Impossible Magic pg. 9', cantrips: 8, spells: 5 },
    // Player Core pg. 178, "Familiar": 10 truques, cinco de 1º rank e uma da lição inicial do patrono.
    witch: { name: tr('Familiar', 'Familiar'), source: 'Player Core pg. 178', cantrips: 10, spells: 5,
        note: tr('Mais a magia da lição inicial do patrono e as de talentos, fora desta conta.', 'Plus the spell from your patron\'s initial lesson and any from feats, outside this count.') },
    // Impossible Magic pg. 27, "Dirge": oito truques, Harm e quatro outras de 1º rank.
    necromancer: { name: tr('Dirge', 'Dirge'), source: 'Impossible Magic pg. 27', cantrips: 8, spells: 5,
        note: tr('As cinco de 1º rank incluem Harm, que a dirge sempre tem.', 'The five 1st-rank spells include harm, which the dirge always has.') },
}

/** Prepara de toda a lista comum da tradição (Player Core pg. 108 e 122, "Spellcasting"). */
const WHOLE_LIST: Record<string, string> = { cleric: 'Player Core pg. 108', druid: 'Player Core pg. 122', animist: 'War of Immortals pg. 10' }

/** O que o repertório soma por fora da tabela (texto de "Spell Repertoire" de cada classe). */
const REPERTOIRE_NOTE: Record<string, string> = {
    bard: tr('A musa soma uma magia de 1º rank ao repertório, fora desta conta (Player Core pg. 94).', 'Your muse adds a 1st-rank spell to the repertoire, outside this count (Player Core pg. 94).'),
    sorcerer: tr('Em cada rank novo, a primeira magia é o dom da linhagem, que entra sozinho e ocupa uma das vagas (Player Core 2 pg. 147).', 'At each new rank, the first spell is your bloodline\'s gift, added automatically and filling one of the spaces (Player Core 2 pg. 147).'),
    psychic: tr('A mente consciente soma magias ao repertório, fora desta conta (Dark Archive Remastered pg. 9).', 'Your conscious mind adds spells to the repertoire, outside this count (Dark Archive Remastered pg. 9).'),
    oracle: tr('O mistério soma magias ao repertório, fora desta conta (Player Core 2 pg. 134).', 'Your mystery adds spells to the repertoire, outside this count (Player Core 2 pg. 134).'),
}

/**
 * Onde as magias da subclasse entram no repertório: no Sorcerer, "your first new spell is always the sorcerous gift
 * spell for that rank" (Player Core 2 pg. 147), dentro das vagas da tabela; no Oracle (Player Core 2 pg. 134, "Granted
 * Spells") e no Psychic (Dark Archive pg. 9, "Conscious Mind") elas somam por fora.
 */
const GIFTS_IN_TABLE = new Set(['sorcerer'])
/** Talento que põe magias de outra tradição na lista da classe: Fey Caller (Player Core pg. 131) e Forgotten Presence (Dark Archive Remastered pg. 65). */
const LIST_ADDITIONS: Record<string, string[]> = {
    'feat-4735': ['spell:spell-1568', 'spell:spell-1569', 'spell:spell-1570'], 'feat-8421': ['spell:spell-1655'],
}

const TRADITION_LIST: Record<Tradition, string> = {
    arcane: tr('Lista arcana', 'Arcane list'), divine: tr('Lista divina', 'Divine list'), occult: tr('Lista oculta', 'Occult list'), primal: tr('Lista primal', 'Primal list'),
}

function knownSpells(cls: RuleEntry, type: 'prepared' | 'spontaneous', tradition: Tradition | null, perDay: number[], level: number, source?: string): KnownSpells | undefined {
    const slug = cls.name.toLowerCase()
    if (type === 'spontaneous') {
        // "Add two common 10th-rank spells … to your repertoire", com um espaço só: Bloodline Paragon e Oracular Clarity (Player
        // Core 2 pp. 144 e 128), Magnum Opus (Player Core pg. 94) e Infinite Mind (Dark Archive Remastered pg. 9).
        const perRank = perDay.map((n, rank) => (rank === 10 && n > 0 ? 2 : n))
        return { kind: 'repertoire', name: tr('Repertório', 'Repertoire'), source: source ?? '', perRank, note: REPERTOIRE_NOTE[slug] }
    }
    const book = BOOKS[slug]
    if (book) return { kind: 'book', name: book.name, source: book.source, cantrips: book.cantrips, spells: book.spells + 2 * Math.max(0, level - 1), note: book.note }
    if (WHOLE_LIST[slug]) return { kind: 'list', name: tradition ? TRADITION_LIST[tradition] : tr('Lista da tradição', 'Tradition list'), source: WHOLE_LIST[slug] }
    return undefined
}

export interface FocusInfo {
    spells: RuleEntry[]
    cantrips: RuleEntry[]
    points: number
    /** Rank em que magias de foco e truques são lançados. */
    heightened: number
    /** As que vêm sozinhas (característica, subclasse, talento), com o nome de quem concede. */
    granted: { id: string; from: string }[]
    /** Concessões com escolha ("your choice of X or Y"): a aba Magias pergunta. */
    choices: FocusChoice[]
    /** Tradição das magias de foco de quem não conjura (Monk: divina ou oculta, escolha `focus-tradition`). */
    tradition?: string | null
    traditionOptions?: string[]
    /** Atributo das magias de foco de classe que não conjura (`CLASS_FOCUS`). */
    attribute?: AttributeKey
}

/**
 * Classe sem conjuração cujas magias de foco têm tradição à escolha: "When you gain your first qi spell, you decide
 * whether your qi spells are divine or occult" (Monk, Player Core 2 pg. 119 e a página da classe).
 */
export const FOCUS_TRADITION_CHOICE: Record<string, string[]> = { monk: ['divine', 'occult'] }

/**
 * Magias de foco de classe que não conjura: tradição e atributo, treinado com a primeira. Ranger: "Your warden spells are
 * primal spells … Your spellcasting attribute is Wisdom" (Player Core, Warden Spells); Monk: "your key spellcasting
 * attribute is Wisdom", tradição à escolha (Player Core 2, Qi Spells); Champion: "Your devotion spells are divine spells.
 * Your spellcasting attribute is Charisma" (Player Core 2, Devotion Spells).
 */
export const CLASS_FOCUS: Record<string, { tradition?: Tradition; attribute: AttributeKey }> = {
    ranger: { tradition: 'primal', attribute: 'wis' },
    monk: { attribute: 'wis' },
    champion: { tradition: 'divine', attribute: 'cha' },
}

export interface FocusChoice {
    key: string
    from: string
    level: number
    options: string[]
    chosen?: string
    /** A resposta veio da lista de foco do jogador (ficha importada), não da escolha: some da lista, volta a pendência. */
    listed?: boolean
}

/**
 * Magias de foco concedidas, pela tabela lida do texto da AON (`focusGrants.gen.ts`, de `fetch-focus-grants.mjs`): as
 * características de classe até o nível, a subclasse escolhida (inicial, e avançada/maior com o talento que a sobe) e os
 * talentos. Concessão com escolha vira pendência `focus-choice:<aon_id>`. Id fora das listas carregadas vai para
 * `missing`, que o carregador busca e recompila. O talento repetido ganha a ocorrência na chave (`focus-choice:<aon_id>:2`).
 */
export function focusGrants(state: BuildState, sources: { aon?: string; name: string; level: number; subclass?: boolean }[], level: number,
    rules: (id: string) => RuleEntry | undefined, pending: Pending[], used: Set<string>, missing: Set<string>, dedicationMind?: string,
    context: Partial<FocusContext> = {}) {
    const granted: { id: string; from: string }[] = []
    const choices: FocusChoice[] = []
    const ctx: FocusContext = { deity: context.deity, orders: context.orders ?? [], dedication: context.dedication ?? [],
        subclasses: sources.flatMap((s) => s.subclass && s.aon ? [s.aon] : []), remaster: (id) => rules(id)?.remaster !== false }
    const active = sources.filter((s) => s.aon && s.level <= level)
    const taken = new Set(active.map((s) => s.aon))
    ctx.splinter = taken.has('feat-7596')
    const tiers = Object.entries(TIER_FEATS).filter(([id]) => taken.has(id)).map(([, t]) => t)
    const add = (id: string, from: string) => {
        if (!rules(id)) missing.add(id)
        if (!granted.some((g) => g.id === id)) granted.push({ id, from })
    }
    // O que já está na lista de foco (ficha importada) responde a uma escolha, uma vez cada.
    const listed = new Set(Object.values(state.spellcasting.focus?.repertoire ?? {}).flat().map((id) => focusName(rules(id)?.name ?? customLabel(id) ?? id)))
    const tierSpells = (aon: string, name: string) => {
        for (const t of tiers) if (t.type === typeOfAon(aon)) for (const id of grantOf(aon)?.[t.tier] ?? []) add(id, name)
    }
    for (const { aon, name, subclass } of active) {
        const g = grantOf(aon!)
        for (const id of g?.initial ?? []) if ((g?.atLevel?.[id] ?? 0) <= level) add(id, name)
        if (subclass) {
            tierSpells(aon!, name)
            for (const id of PSI_STANDARD[aon!] ?? []) add(id, name)
        }
        const type = DEDICATION_INITIAL[aon!]
        if (type) for (const id of ctx.dedication) if (typeOfAon(id) === type) for (const x of grantOf(id)?.initial ?? []) add(x, name)
    }
    for (const id of ctx.dedication) tierSpells(id, rules(`${typeOfAon(id)}:${id}`)?.name ?? id)
    // Escolhas: as avançadas de domínio por último, porque dependem das iniciais.
    const times = new Map<string, number>()
    for (const { aon, name, level: at } of [...active].sort((a, b) => Number(isAdvancedDomain(a.aon!)) - Number(isAdvancedDomain(b.aon!)))) {
        const own = new Set(Object.values(state.spellcasting.focus?.repertoire ?? {}).flat())
        const found = focusOptions(aon!, ctx, new Set([...granted.map((g) => g.id), ...(isAdvancedDomain(aon!) ? own : [])]))
        if (!found) continue
        const n = (times.get(aon!) ?? 0) + 1
        times.set(aon!, n)
        const key = `focus-choice:${aon}${n > 1 ? `:${n}` : ''}`
        used.add(key)
        const { options } = found
        // Sem opção: a magia inicial ainda não foi escolhida (a pendência é a dela) ou já se tem todas.
        if (!options.length) continue
        for (const id of options) if (!rules(id)) missing.add(id)
        if (found.auto && options.length === 1) { add(options[0], name); continue }
        const raw = state.choices[key]
        const picked = raw && 'id' in raw && options.includes(raw.id) ? raw.id : undefined
        const fromList = picked ? undefined : options.find((id) => listed.has(focusName(rules(id)?.name ?? '')))
        const chosen = picked ?? fromList
        if (fromList) listed.delete(focusName(rules(fromList)?.name ?? ''))
        choices.push({ key, from: name, level: at, options, chosen, ...(fromList ? { listed: true } : {}) })
        if (chosen) add(chosen, name)
        else pending.push({ key, label: tr(`Magia de foco: ${name}`, `Focus spell: ${name}`), level: at, missing: 1 })
    }
    // Diverse Mystery (Player Core 2 pg. 143; Advanced Player's Guide pg. 81): "Select one revelation spell from a mystery
    // other than your own. You can choose only an initial revelation spell or an advanced revelation spell." Na mesma edição
    // do talento.
    for (const { aon, name, level: at } of sources) {
        const remaster = aon && DIVERSE_MYSTERY[aon]
        if (remaster === undefined || at > level) continue
        // Pelo nome: o Time saiu em Divine Mysteries e em Dark Archive (Remastered); vale o de id maior, como no seletor.
        const nameOf = (id: string) => rules(`mystery:${id}`)?.name ?? id
        const own = new Set(sources.flatMap((x) => (x.subclass && x.aon?.startsWith('mystery-') ? [nameOf(x.aon)] : [])))
        const mysteries = new Map(Object.entries(FOCUS_GRANTS).flatMap(([id, g]) => (id.startsWith('mystery-') && !own.has(nameOf(id)) ? [[nameOf(id), g] as const] : [])))
        const options = [...mysteries.values()].flatMap((g) => [...(g.initial ?? []), ...(g.advanced ?? [])])
            .filter((id) => { const e = rules(id); return !e || (e.remaster !== false) === remaster })
        const key = `focus-choice:${aon}`
        used.add(key)
        const raw = state.choices[key]
        const chosen = raw && 'id' in raw ? raw.id : undefined
        choices.push({ key, from: name, level: at, options: [...new Set(options)], chosen })
        if (chosen) add(chosen, name)
        else pending.push({ key, label: tr(`Magia de foco: ${name}`, `Focus spell: ${name}`), level: at, missing: 1 })
    }
    // Parallel Breakthrough (Dark Archive Remastered pg. 25): "a 1st-rank psi cantrip for a conscious mind other than your
    // own; this can be either the unique surface cantrip or one of the common cantrips and the accompanying amp". O único de
    // superfície é o inicial sem nível mínimo; os comuns, os padrão (`PSI_STANDARD`). Vale também para a mente da dedicação.
    for (const { aon, name, level: at } of sources) {
        const remaster = aon && PARALLEL_BREAKTHROUGH[aon]
        if (remaster === undefined || at > level) continue
        const own = new Set(sources.filter((x) => x.subclass && x.aon?.startsWith('conscious-mind-')).map((x) => x.aon))
        if (dedicationMind) own.add(dedicationMind)
        const options = Object.entries(FOCUS_GRANTS).filter(([id]) => id.startsWith('conscious-mind-') && !own.has(id)
            && (rules(`conscious-mind:${id}`)?.remaster !== false) === remaster)
            .flatMap(([mind, g]) => [...(g.initial ?? []).filter((id) => !g.atLevel?.[id]), ...(PSI_STANDARD[mind] ?? [])])
        for (const id of options) if (!rules(id)) missing.add(id)
        const key = `focus-choice:${aon}`
        used.add(key)
        const raw = state.choices[key]
        const chosen = raw && 'id' in raw ? raw.id : undefined
        choices.push({ key, from: name, level: at, options, chosen })
        if (chosen) add(chosen, name)
        else pending.push({ key, label: tr(`Magia de foco: ${name}`, `Focus spell: ${name}`), level: at, missing: 1 })
    }
    // Psychic Dedication e Psi Development (Dark Archive Remastered pg. 48): um psi cantrip padrão da mente escolhida; depois,
    // o outro padrão ou o único de superfície. O que já está na lista de foco (ficha importada) responde a escolha.
    const surface = dedicationMind ? (FOCUS_GRANTS[dedicationMind]?.initial ?? []).filter((id) => !FOCUS_GRANTS[dedicationMind]?.atLevel?.[id]) : []
    const standard = dedicationMind ? PSI_STANDARD[dedicationMind] ?? [] : []
    const picked = new Set<string>()
    for (const { aon, name, level: at } of sources) {
        const development = aon ? PSI_DEDICATION[aon] : undefined
        if (development === undefined || !standard.length || at > level) continue
        const options = (development ? [...standard, ...surface] : standard).filter((id) => !picked.has(id))
        for (const id of options) if (!rules(id)) missing.add(id)
        const key = `focus-choice:${aon}`
        used.add(key)
        const raw = state.choices[key]
        const direct = raw && 'id' in raw && options.includes(raw.id) ? raw.id : undefined
        const chosen = direct ?? options.find((id) => listed.has(focusName(rules(id)?.name ?? '')))
        choices.push({ key, from: name, level: at, options, chosen, ...(chosen && !direct ? { listed: true } : {}) })
        if (chosen) { picked.add(chosen); add(chosen, name) }
        else pending.push({ key, label: tr(`Psi cantrip: ${name}`, `Psi cantrip: ${name}`), level: at, missing: 1 })
    }
    return { granted, choices }
}

/** Os dois psi cantrips padrão de cada mente consciente (texto da AON; 1–6 legado, 7–12 Dark Archive Remastered pp. 18–22). */
const PSI_STANDARD: Record<string, string[]> = Object.fromEntries(Object.entries({
    1: [177, 334], 2: [66, 142], 3: [1539, 1565], 4: [61, 190], 5: [1528, 280], 6: [1159, 1166],
    7: [1715, 1718], 8: [1485, 1549], 9: [1539, 1565], 10: [1482, 1598], 11: [1528, 1671], 12: [2576, 2583],
}).map(([mind, ids]) => [`conscious-mind-${mind}`, ids.map((id) => `spell:spell-${id}`)]))

/** Talentos do arquétipo Psychic que dão psi cantrip: falso = a dedicação, verdadeiro = Psi Development. */
const PSI_DEDICATION: Record<string, boolean> = { 'feat-8391': false, 'feat-3736': false, 'feat-8395': true, 'feat-3740': true }

/** O mesmo truque com a marca que o Pathbuilder põe no nome ("Shield (Archetype)", "Frostbite (Amped)"). */
const focusName = (name: string) => name.replace(/\s*\(?\b(archetype|amped)\b\)?\s*$/i, '').trim().toLowerCase()

/** Parallel Breakthrough pela id da AON: verdadeiro na edição Remaster. */
const PARALLEL_BREAKTHROUGH: Record<string, boolean> = { 'feat-8323': true, 'feat-3669': false }

/** Diverse Mystery pela id da AON: verdadeiro na edição Remaster. */
const DIVERSE_MYSTERY: Record<string, boolean> = { 'feat-6082': true, 'feat-1505': false }

const TRADITIONS: Tradition[] = ['arcane', 'divine', 'occult', 'primal']
/** Perícia → tradição (Player Core pg. 299, "Magical Traditions"). */
const SKILL_TRADITION: Record<string, Tradition> = { arcana: 'arcane', nature: 'primal', occultism: 'occult', religion: 'divine' }
const TRADITION_SKILL = Object.fromEntries(Object.entries(SKILL_TRADITION).map(([skill, t]) => [t, skill])) as Record<Tradition, string>

/** Classes cujo preparado sai de um grimório (o texto da classe fala em "spellbook"). Dado conferido no texto da AON. */
const SPELLBOOK_CLASSES = new Set(['wizard', 'magus'])
/** Spellshot Dedication: um grimório com quatro truques, e "counts as the wizard archetype" (Guns & Gears Remastered pg. 140). */
const AS_WIZARD = (cls: string) => (cls.toLowerCase() === 'spellshot' ? 'wizard' : cls.toLowerCase())

// Impossible Magic pp. 70–77, Rage of Elements pg. 38 (Elemental) e Battlecry! pg. 72 (Swarm). As linhagens ficam em `bloodlineGifts.ts`.
const SUBCLASS_TRADITION: Record<string, Tradition> = {
    'eidolon-12': 'primal', 'eidolon-13': 'primal', 'eidolon-14': 'occult', 'eidolon-15': 'divine', 'eidolon-16': 'occult',
    'eidolon-17': 'primal', 'eidolon-18': 'arcane', 'eidolon-19': 'divine', 'eidolon-20': 'occult',
    'eidolon-22': 'primal', 'eidolon-23': 'arcane', 'eidolon-24': 'primal',
    'eidolon-25': 'divine', 'eidolon-26': 'divine',
    'patron-26': 'occult',
}

const TRADITION_ELSEWHERE = new Set([DRACONIC, 'eidolon-21'])

function subclassTradition(entry: RuleEntry, state: BuildState, slot?: string): Tradition | undefined {
    const id = entry.aon?.id ?? entry.id.split(':')[1]
    if (id === 'eidolon-7') return 'arcane'
    if (id === 'eidolon-21') {
        const chosen = state.companions?.find((c) => c.kind === 'eidolon')?.choices.tradition
        if (chosen && 'value' in chosen && TRADITIONS.includes(chosen.value as Tradition)) return chosen.value as Tradition
    }
    if (entry.type === 'bloodline') return bloodlineTradition(entry, state.choices, slot)
    const alias = entry.rules?.find((r) => r.path === 'system.proficiencies.aliases.witch')?.value
    if (TRADITIONS.includes(alias as Tradition)) return alias as Tradition
    return SUBCLASS_TRADITION[id]
}

/**
 * Magias estudiosas do Magus: "Add any studious spell you gain to your spellbook if you don't know it already" (Impossible
 * Magic pg. 9). Gecko Grip, Haste e Fly são de todos; as três seguintes são as do estudo (Impossible Magic pp. 13–14, Tian Xia
 * Character Guide pg. 112, Rival Academies pg. 82). Os estudos do Secrets of Magic (1 a 5) seguem os do Remaster, como na conflux.
 */
const STUDIOUS_LEVELS = [7, 11, 13]
const STUDIOUS_ALL = [1541, 1553, 1534]
const STUDIOUS_SPELLS: Record<string, number[]> = {
    'hybrid-study-7': [1756, 1753, 1026], 'hybrid-study-8': [2045, 2374, 1636], 'hybrid-study-9': [1756, 1443, 1732],
    'hybrid-study-10': [1514, 1506, 1636], 'hybrid-study-11': [1455, 1544, 1724], 'hybrid-study-12': [1651, 2860, 1610],
    'hybrid-study-13': [1717, 1753, 1732], 'hybrid-study-14': [1617, 1677, 1532], 'hybrid-study-15': [1455, 1997, 1732],
    'hybrid-study-16': [1515, 1506, 2024],
}
for (const n of [1, 2, 3, 4, 5]) STUDIOUS_SPELLS[`hybrid-study-${n}`] = STUDIOUS_SPELLS[`hybrid-study-${n + 9}`]

// AON Patron Themes: Player Core pp. 184–185, Howl of the Wild pp. 61–62,
// Divine Mysteries, Dark Archive Remastered p. 159 e opções legadas compatíveis.
const PATRON_SPELLS: Record<string, number[]> = {
    'patron-12': [1470], 'patron-13': [1658], 'patron-14': [1513], 'patron-15': [1550],
    'patron-16': [1709], 'patron-17': [1524], 'patron-18': [1694, 1705], 'patron-19': [1513],
    'patron-20': [1500, 1547], 'patron-21': [1542], 'patron-23': [1986], 'patron-24': [2363],
    'patron-25': [1675], 'patron-26': [1470], 'patron-27': [1975], 'patron-28': [1626], 'patron-29': [1470],
}

const CANTRIP_EXPANSION = new Set(['feat-183', 'feat-4580'])
/**
 * Talentos que somam vaga à tabela da própria classe, pelo id da AON (legado / Remaster): `[rank, vagas]`. No espontâneo os
 * dois truques entram no repertório; o espaço de 10º a mais não muda o repertório.
 */
const FEAT_SLOTS: Record<string, [number, number]> = {
    // Cantrip Expansion (Player Core pg. 101): "You can prepare two additional cantrips each day" ou "Add two additional cantrips".
    'feat-183': [0, 2], 'feat-4580': [0, 2],
    // "You gain an additional 10th-rank spell slot": Perfect Encore (Player Core pg. 107), Maker of Miracles (pg. 121),
    // Hierophant's Power (pg. 135), Patron's Truth (pg. 191), Archwizard's Might (pg. 205), Oracular Providence e Bloodline
    // Perfection (Player Core 2 pp. 143 e 157), Mind over Matter (Dark Archive Remastered pg. 29), Mortem Ultimatum (Impossible Magic pg. 41).
    ...Object.fromEntries([212, 4638, 309, 4706, 353, 4765, 1591, 5022, 662, 5053, 1510, 6087, 631, 6125, 3695, 8349, 9165].map((n) => [`feat-${n}`, [10, 1]])),
}

/**
 * Conscious Spell Specialization (Dark Archive Remastered pg. 28): "an additional spell slot of 1st, 2nd, 3rd, and 4th ranks …
 * to cast only a spell granted by your conscious mind. At 18th level, you also gain an additional 5th-rank spell slot". Os
 * espaços não ensinam magia; a restrição vai no aviso do talento (`FEAT_NOTES`).
 */
const CONSCIOUS_SPECIALIZATION = new Set(['feat-8340', 'feat-3685'])

/** "Add one spell to your spell repertoire for each spell rank you can cast": Greater Mental Evolution (Player Core 2 pg. 157) e Deep Lore (Player Core pg. 107). */
const REPERTOIRE_PER_RANK = new Set(['feat-6119', 'feat-4633'])

/** Signature Spell Expansion (Player Core 2 pg. 154): "two additional signature spells, each … a base rank of 3rd or lower". */
const SIGNATURE_EXTRA: Record<string, { count: number; maxRank: number }> = { 'feat-6109': { count: 2, maxRank: 3 } }

/** Magias que a divindade põe na lista do clérigo (Player Core pg. 108), pelo nome que o bloco dela traz. */
function deitySpells(names: string[] | undefined, byName: ((name: string) => RuleEntry | undefined) | undefined, ref: string, warnings: Warning[]): string[] {
    const legacyRefs: Record<string, string> = { Charm: 'spell:spell-1463', Enthrall: 'spell:spell-1516', Mislead: 'spell:spell-1605' }
    return (names ?? []).flatMap((name) => {
        const id = byName?.(name)?.id ?? legacyRefs[name]
        if (id) return [id]
        warnings.push({ code: 'DEITY_SPELL_UNKNOWN', level: 'info', ref, message: tr(
            `Magia da divindade sem referência de catálogo: ${name}.`, `Deity spell without a catalog reference: ${name}.`) })
        return []
    })
}

export function compileCasters(state: BuildState, cls: RuleEntry | undefined, ctx: {
    level: number
    keyAttribute: AttributeKey | null
    mod: Record<AttributeKey, number>
    spellRank: Rank
    table?: SpellSlotTable
    /** Subclasses escolhidas (linhagem, mistério, mente consciente): as magias que põem no repertório. */
    subclasses?: RuleEntry[]
    subclassSlots?: Record<string, string>
    deity?: RuleEntry
    spells?: (id: string) => RuleEntry | undefined
    spellByName?: (name: string) => RuleEntry | undefined
    /** Divine Access do Oracle: até três magias da divindade, no repertório quando a classe conjura o rank (Player Core 2 pg. 128). */
    divineAccess?: { deity: string; spells: string[] }
    taken?: RuleEntry[]
    /** O que o familiar da Witch aprende por talento (`taughtByFeats`). */
    taught?: { id: string; rank: number; from: string }[]
    /** Arquétipo de classe escolhido no 1º nível (Seneschal troca a lição do patrono). */
    classArchetype?: string
}, pending: Pending[], warnings: Warning[], used: Set<string>): Caster[] {
    const casting = cls?.class?.casting
    if (!cls || !casting) return []
    const row = ctx.table?.classes[cls.name]
    const animist = cls.name === 'Animist'
    const type = animist ? 'prepared' : casting.type
    if (type === 'mixed' || !type) {
        warnings.push({ code: 'UNSUPPORTED_CASTING', level: 'info', ref: 'spells', message: tr(`Conjuração de ${cls.name} ainda não calculada (preparado e repertório juntos).`, `${cls.name} spellcasting is not calculated yet (prepared and repertoire together).`) })
        return []
    }
    if (!row) {
        warnings.push({ code: 'UNSUPPORTED_CASTING', level: 'info', ref: 'spells', message: tr(`Sem tabela de magias por dia para ${cls.name}.`, `No spell slot table for ${cls.name}.`) })
        return []
    }
    const slug = cls.name.toLowerCase()
    const subclasses = ctx.subclasses ?? []
    const options = casting.traditions
    let tradition: Tradition | null = options.length === 1 ? options[0] as Tradition :
        subclasses.map((entry) => subclassTradition(entry, state, ctx.subclassSlots?.[entry.id])).find((t) => t && options.includes(t)) ?? null
    if (!tradition) {
        const key = 'spell-tradition'
        used.add(key)
        const raw = state.choices[key]
        const chosen = raw && 'value' in raw && (TRADITIONS as string[]).includes(raw.value) ? raw.value as Tradition : null
        if (chosen && (!options.length || options.includes(chosen))) tradition = chosen
        // Na Draconic quem dá a tradição é o exemplar, e no eidolon Dragon, a escolha dele na aba Companheiros: pendências próprias.
        else if (!subclasses.some((e) => TRADITION_ELSEWHERE.has(e.aon?.id))) pending.push({ key, label: tr('Tradição das magias (pela subclasse)', 'Spell tradition (from the subclass)'), level: 1, missing: 1 })
    }
    // Mantém a escolha de tradição de rascunhos antigos quando ela passa a ser derivada.
    used.add('spell-tradition')
    const attribute = casting.attribute ?? ctx.keyAttribute ?? 'int'
    // Sempre do rank 0 ao 10 (a tabela do Magus e do Summoner para no 9).
    const battle = slug === 'cleric' && subclasses.some((e) => e.id === BATTLE_CREED)
    const perDay = battle ? battleHarbingerSlots(ctx.level) : Array.from({ length: 11 }, (_, r) => {
        const n = row.perDay[String(ctx.level)]?.[r] ?? 0
        return Array.isArray(n) ? n[0] : n
    })
    const known = knownSpells(cls, type, tradition, perDay, ctx.level, battle ? 'Divine Mysteries pg. 272' : row.source)
    // Magias da subclasse no repertório, rank a rank, quando a classe já conjura aquele rank (Player Core 2 pg. 134 e 149).
    // As que dependem do elemento ou do gênio (`BLOODLINE_VARIABLE`) entram pela escolha feita na linhagem.
    const granted: NonNullable<Caster['granted']> = []
    if (type === 'spontaneous') {
        for (const sub of ctx.subclasses ?? []) {
            for (const g of sub.grantedSpells ?? []) {
                if (g.tradition && g.tradition !== tradition) continue
                if ((perDay[g.rank] ?? 0) <= 0) continue
                granted.push({ id: `spell:${g.spell}`, rank: g.rank, from: sub.name })
            }
            const museSpell = MUSE_SPELLS[sub.aon?.id ?? '']
            if (museSpell && !granted.some((g) => g.id === museSpell)) granted.push({ id: museSpell, rank: 1, from: sub.name })
            const variable = BLOODLINE_VARIABLE[sub.aon?.id ?? '']
            if (!variable) continue
            const raw = state.choices[`awarded:${sub.aon!.id}/choice:${variable.flag}`]
            const byRank = raw && 'value' in raw ? variable.byChoice[raw.value] : undefined
            for (const [rank, id] of Object.entries(byRank ?? {})) {
                if ((perDay[Number(rank)] ?? 0) > 0) granted.push({ id: `spell:${id}`, rank: Number(rank), from: sub.name })
            }
        }
        if (slug === 'bard' && (ctx.taken ?? []).some((e) => e.id === FACELESS_TRICKSTER)) granted.push(...facelessSpells(perDay))
        const access: NonNullable<Caster['granted']> = []
        for (const name of ctx.divineAccess?.spells ?? []) {
            const spell = ctx.spellByName?.(name)
            const rank = spell?.level ?? 0
            if (spell && (perDay[rank] ?? 0) > 0) access.push({ id: spell.id, rank, from: ctx.divineAccess!.deity })
            else if (!spell) warnings.push({ code: 'DEITY_SPELL_UNKNOWN', level: 'info', ref: 'spells:class', message: tr(
                `Magia da divindade sem referência de catálogo: ${name}.`, `Deity spell without a catalog reference: ${name}.`) })
        }
        if (known?.perRank && GIFTS_IN_TABLE.has(cls.name.toLowerCase())) {
            for (const g of granted) known.perRank[g.rank] = Math.max(0, (known.perRank[g.rank] ?? 0) - 1)
        }
        // Fora da tabela da classe: o acesso soma ao repertório.
        for (const g of access) if (!granted.some((x) => x.id === g.id && x.rank === g.rank)) granted.push(g)
    }
    const book = known?.kind === 'book' ? known : undefined
    let restricted: Caster['restricted']
    const accessible: string[] = []
    const school = subclasses.find((e) => e.type === 'arcane-school')
    // Player Core pp. 192, 195, 200. A Teoria Unificada ganha uma 1ª magia em vez de vagas ou currículo; a Universalist (Core
    // Rulebook pg. 210), legada, também.
    if (book && (school?.id === 'arcane-school:arcane-school-21' || school?.id === 'arcane-school:arcane-school-9')) {
        book.spells = (book.spells ?? 0) + 1
        book.note = tr('Sem currículo: a magia de 1º rank a mais da escola já está nesta conta. Drain Bonded Item: uma vez por dia para cada rank de magia que você conjura.',
            'No curriculum: the school\'s extra 1st-rank spell is already in this count. Drain Bonded Item: once per day for each rank of spell you can cast.')
    } else if (book && school && !school.curriculum?.length) book.note = undefined
    if (slug === 'wizard' && book) {
        // Player Core pp. 194–195: as duas magias de cada nível usam os espaços daquele nível.
        const slots = Array<number>(11).fill(0)
        slots[1] = (book.spells ?? 0) - 2 * (ctx.level - 1)
        for (let level = 2; level <= ctx.level; level++) {
            const day = row.perDay[String(level)] ?? []
            const top = day.reduce<number>((highest, value, rank) => Number(value) > 0 ? rank : highest, 0)
            if (top > 0) slots[top] += 2
        }
        book.learnSlots = slots
    }
    if (slug === 'wizard' && book && school?.curriculum?.length) {
        const optionsByRank = Object.fromEntries(school.curriculum.map(({ rank, spells }) => [rank, spells.map((id) => `spell:${id}`)]))
        const learnByRank: Record<number, number> = { 1: 2 }
        for (const [r, n] of perDay.entries()) if (r > 1 && r < 10 && n > 0) learnByRank[r] = 1
        book.curriculum = { ids: Object.values(optionsByRank).flat(), spells: Object.values(learnByRank).reduce((a, b) => a + b, 0), learnByRank, optionsByRank }
        const eligible = Object.fromEntries(perDay.map((_, r) => [r, r === 0 ? optionsByRank[0] ?? [] :
            Object.entries(optionsByRank).filter(([rank]) => Number(rank) > 0 && Number(rank) <= r).flatMap(([, ids]) => ids)]))
        // Magia do currículo fora da lista arcana (Wrathful Storm, as marcadas com * do Runelord): "You still cast these spells as
        // arcane spells" (Rival Academies pg. 114).
        accessible.push(...book.curriculum.ids)
        restricted = { kind: 'curriculum', perDay: perDay.map((n, r) => n > 0 && r < 10 && eligible[r].length ? 1 : 0), optionsByRank: eligible }
    }
    let patronChoice: Caster['patronChoice']
    if (slug === 'witch' && ctx.classArchetype === SENESCHAL) {
        // War of Immortals pg. 62: "Instead of your patron's lesson … your familiar learns one common 1st-rank spell of your
        // choice from your spell list": a magia da lição vira mais uma escolha livre do familiar.
        if (book) {
            book.spells = (book.spells ?? 0) + 1
            book.note = tr('Uma das magias de 1º rank é a que o familiar aprende no lugar da lição do patrono (comum, à sua escolha).',
                'One of the 1st-rank spells is the one your familiar learns instead of your patron\'s lesson (common, your choice).')
        }
    } else if (slug === 'witch') {
        const patron = subclasses.find((e) => e.type === 'patron')
        const options = (PATRON_SPELLS[patron?.aon?.id ?? ''] ?? []).map((id) => `spell:spell-${id}`)
        if (patron && options.length) {
            const key = `spells:class:patron:${patron.id}`
            used.add(key)
            const raw = state.choices[key]
            const id = options.length === 1 ? options[0] : raw && 'id' in raw && options.includes(raw.id) ? raw.id : undefined
            if (options.length > 1) patronChoice = { key, options, chosen: id, from: patron.name }
            if (id) granted.push({ id, rank: 1, from: patron.name })
            else pending.push({ key, label: tr('Magia da lição do patrono', 'Patron lesson spell'), level: 1, missing: 1 })
        }
    }
    granted.push(...ctx.taught ?? [])
    if (slug === 'necromancer') {
        granted.push({ id: 'spell:spell-1552', rank: 1, from: cls.name })
        if (book) book.spells = (book.spells ?? 1) - 1
        const own = new Set((state.spellcasting?.class?.spellbook ?? []).map((id) => ctx.spells?.(id)?.id ?? id))
        granted.push(...dirgeSpells((ctx.taken ?? []).map((e) => ({ id: e.aon?.id ?? '', name: e.name })), perDay, own))
    }
    if (slug === 'magus') {
        // A que o jogador já escreveu no livro continua contando como escolha dele.
        const own = new Set((state.spellcasting?.class?.spellbook ?? []).map((id) => ctx.spells?.(id)?.id ?? id))
        const study = subclasses.find((e) => e.type === 'hybrid-study')
        STUDIOUS_LEVELS.forEach((at, i) => {
            if (ctx.level < at) return
            for (const [n, from] of [[STUDIOUS_ALL[i], 'Studious Spells'], [STUDIOUS_SPELLS[study?.aon?.id ?? '']?.[i], study?.name]] as const) {
                const id = `spell:spell-${n}`
                if (n && from && !own.has(id)) granted.push({ id, rank: i + 2, from })
            }
        })
    }
    if (slug === 'cleric') {
        accessible.push(...deitySpells(ctx.deity?.deity?.clericSpells, ctx.spellByName, 'spells:class', warnings))
    }
    // Blessed Blood (Gods & Magic pg. 104): "Add up to three of your deity's spells … to your spell list".
    if (slug === 'sorcerer' && (ctx.taken ?? []).some((e) => e.aon?.id === 'feat-1177')) {
        accessible.push(...deitySpells(ctx.deity?.deity?.clericSpells, ctx.spellByName, 'spells:class', warnings))
    }
    const added = (ctx.taken ?? []).filter((e) => LIST_ADDITIONS[e.aon?.id ?? ''] && e.traits?.includes(cls.name))
    accessible.push(...added.flatMap((e) => LIST_ADDITIONS[e.aon.id]))
    if (restricted) for (const [r, count] of restricted.perDay.entries()) perDay[r] += count
    for (const id of new Set((ctx.taken ?? []).map((e) => e.aon?.id ?? ''))) {
        const [rank, extra] = FEAT_SLOTS[id] ?? []
        if (rank === undefined || !extra || !perDay[rank]) continue
        perDay[rank] += extra
        if (rank === 0 && known?.perRank) known.perRank[0] += extra
    }
    if (animist && ctx.level >= 20 && (ctx.taken ?? []).some((e) => e.aon?.id === TRUE_CHANNEL)) perDay[10] = 1
    if ((ctx.taken ?? []).some((e) => e.aon?.id === GIFTED_POWER) && slug === 'oracle') addGiftedPower(perDay)
    if (slug === 'necromancer') addDirgeSlots(new Set((ctx.taken ?? []).map((e) => e.aon?.id ?? '')), perDay)
    if ((ctx.taken ?? []).some((e) => CONSCIOUS_SPECIALIZATION.has(e.aon?.id ?? ''))) for (let r = 1; r <= (ctx.level >= 18 ? 5 : 4); r++) if (perDay[r]) perDay[r]++
    if (known?.perRank && (ctx.taken ?? []).some((e) => REPERTOIRE_PER_RANK.has(e.aon?.id ?? ''))) {
        for (const [rank, n] of perDay.entries()) if (rank > 0 && n > 0) known.perRank[rank] = (known.perRank[rank] ?? 0) + 1
    }
    const bonus = state.spellcasting?.class?.bonusSlots ?? {}
    for (const [rank, extra] of Object.entries(bonus)) perDay[Number(rank)] = (perDay[Number(rank)] ?? 0) + extra
    const prof = ctx.spellRank > 0 ? ctx.level + 2 * ctx.spellRank : 0
    const caster: Caster = {
        key: 'class', name: cls.name, tradition, type, attribute, rank: ctx.spellRank, perDay,
        dc: 10 + prof + ctx.mod[attribute], attack: prof + ctx.mod[attribute],
        spellbook: type === 'prepared' && SPELLBOOK_CLASSES.has(slug), source: row.source, known,
        ...(granted.length ? { granted } : {}), restricted, accessible, patronChoice, ...(subclasses.some((e) => FEY_EIDOLONS.has(e.id)) ? { accessTraits: FEY_GIFT } : {}),
        ...(slug === 'oracle' && (ctx.taken ?? []).some((e) => e.aon?.id === MYSTERIOUS_REPERTOIRE) ? { offList: 1 } : {}), ...(added.length ? { accessFrom: added.map((e) => e.name).join(', ') } : {}),
    }
    const signatureFeature = cls.class?.features?.find((f) => /signature spells/i.test(f.name))
    const signatureLevel = signatureFeature?.level ?? 3
    if (caster.type === 'spontaneous' && ctx.level >= signatureLevel) {
        caster.signatureRanks = castableRanks(caster)
        caster.signatureExtra = (ctx.taken ?? []).map((e) => SIGNATURE_EXTRA[e.aon?.id ?? '']).find(Boolean)
        caster.signatureAll = /unlimited signature/i.test(signatureFeature?.name ?? '') || (ctx.taken ?? []).some((e) => e.id === ALL_SIGNATURE) || undefined
        resolveSignatures(caster, state, ctx.spells, warnings, caster.signatureAll)
        fixSignatures(caster, ctx.spells)
    }
    const font = battle ? battleFont(caster, ctx.level, warnings)
        : slug === 'cleric' ? divineFont(caster, state, ctx.deity, ctx.level, ctx.taken ?? [], ctx.spells, pending, warnings, used) : undefined
    if (animist) {
        const apparition: Caster = {
            ...caster, key: APPARITION_CASTER, name: 'Animist Apparition', type: 'spontaneous', accessible: [],
            perDay: Array.from({ length: 11 }, (_, rank) => {
                const cell = row.perDay[String(ctx.level)]?.[rank]
                return Array.isArray(cell) ? cell[1] ?? 0 : rank === 10 && ctx.level >= 19 ? 1 : 0
            }),
            known: { kind: 'repertoire', name: tr('Repertório das aparições', 'Apparition repertoire'), source: 'War of Immortals pg. 10–11',
                perRank: Array(11).fill(0), note: tr('As aparições sintonizadas concedem o repertório. Todas as suas magias de rank podem ser elevadas a qualquer rank de espaço de aparição superior.', 'Attuned apparitions grant the repertoire. Their ranked spells can be heightened to any higher apparition slot rank.') },
        }
        const repertoire = new Map<string, NonNullable<Caster['granted']>[number]>()
        for (const sub of subclasses.filter((entry) => entry.type === 'apparition')) {
            const data = apparitionData(sub)
            if (!data) {
                warnings.push({ code: 'APPARITION_DATA', level: 'warn', ref: `spells:${APPARITION_CASTER}`, message: tr(
                    `O catálogo ainda não tem as magias de ${sub.name}.`, `The catalog does not yet have spell data for ${sub.name}.`) })
                continue
            }
            for (const [rank, spell] of data.spells.entries()) {
                if (!apparition.perDay[rank]) continue
                const id = apparitionSpellId(spell)
                if (!repertoire.has(id)) repertoire.set(id, { id, rank, from: sub.name })
            }
        }
        for (const t of ctx.taken ?? []) for (const { spell, rank } of APPARITION_FEAT_SPELLS[t.aon?.id ?? ''] ?? []) {
            const id = apparitionSpellId(spell)
            if (apparition.perDay[rank] && !repertoire.has(id)) repertoire.set(id, { id, rank, from: t.name })
        }
        if (apparition.perDay[10] && repertoire.size) {
            const id = apparitionSpellId(1446)
            repertoire.set(id, { id, rank: 10, from: 'Supreme Incarnation' })
        }
        apparition.granted = [...repertoire.values()]
        apparition.signatures = apparition.granted.filter((g) => g.rank > 0 && g.rank < 10).map((g) => ({
            id: g.id, learnedRank: g.rank, ranks: castableRanks(apparition).filter((r) => r >= g.rank),
        }))
        return [caster, apparition]
    }
    return font ? [caster, font] : [caster]

}

function castableRanks(caster: Caster): number[] {
    return caster.perDay.flatMap((n, rank) => n > 0 && rank > 0 ? [rank] : [])
}

const FACELESS = 'Faceless Trickster'
/** Pest Form e Animal Form do Faceless Trickster, nos ranks que o conjurador alcança. */
const facelessSpells = (perDay: number[]) => FACELESS_SPELLS.filter((s) => perDay[s.rank] > 0).map((s) => ({ ...s, from: FACELESS }))

/**
 * As assinaturas que o Faceless Trickster fixa, "in addition to any signature spells you've already chosen" (Feybound pg. 37):
 * não gastam a vaga do rank. A escolhida à mão que coincide cede a vaga a outra.
 */
function fixSignatures(caster: Caster, spells: ((id: string) => RuleEntry | undefined) | undefined) {
    if (caster.signatureAll) return
    const fixed = (caster.granted ?? []).filter((g) => g.from === FACELESS)
    if (!fixed.length) return
    caster.signatures = [...(caster.signatures ?? []), ...fixed.map((g) => ({ id: g.id, learnedRank: g.rank, fixed: true,
        ranks: castableRanks(caster).filter((r) => r >= (spells?.(g.id)?.spell?.rank ?? g.rank)) }))]
}

function resolveSignatures(caster: Caster, state: BuildState, spells: ((id: string) => RuleEntry | undefined) | undefined, warnings: Warning[], unlimited = false) {
    const choices = state.spellcasting?.[caster.key]
    if (!unlimited && choices?.signature === undefined) return
    const rankMap = new Map<number, string[]>()
    for (const rank of caster.signatureRanks ?? castableRanks(caster)) {
        rankMap.set(rank, [...(choices?.repertoire?.[rank] ?? []), ...(caster.granted ?? []).filter((g) => g.rank === rank).map((g) => g.id)])
    }
    const fixed = new Set((caster.granted ?? []).filter((g) => g.from === FACELESS).map((g) => g.id))
    const ids = unlimited ? [...rankMap.values()].flat() : (choices?.signature ?? []).filter((id) => !fixed.has(id))
    caster.signatures = []
    const used = new Set<number>()
    for (const id of new Set(ids)) {
        const entry = spells?.(id)
        const own = [...rankMap].find(([rank, list]) => list.includes(id) && (caster.signatureCount !== undefined || unlimited || !used.has(rank)))?.[0]
        // A vaga do rank já ocupada: entra numa das extras, se a magia tem rank base que caiba.
        const spare = own === undefined && caster.signatureExtra && caster.signatures.filter((s) => s.extra).length < caster.signatureExtra.count
            ? [...rankMap].find(([rank, list]) => list.includes(id) && (entry?.spell?.rank ?? entry?.level ?? rank) <= caster.signatureExtra!.maxRank)?.[0] : undefined
        const learned = own ?? spare
        const max = caster.signatureCount ?? Infinity
        if (!learned || caster.signatures.length >= max) {
            warnings.push({ code: 'SIGNATURE_INVALID', level: 'warn', ref: `spells:${caster.key}:signature`, message: tr(
                'Há uma assinatura sem vaga ou fora do repertório neste nível.', 'A signature spell has no available choice or is outside the repertoire at this level.') })
            continue
        }
        used.add(learned)
        caster.signatures.push({ id, learnedRank: learned, ranks: castableRanks(caster).filter((r) => r >= (entry?.spell?.rank ?? entry?.level ?? learned)), ...(own === undefined ? { extra: true } : {}) })
    }
}

/**
 * Battle Harbinger Spells per Day (Divine Mysteries pg. 272): cinco truques; um espaço de 1º no 1º nível e dois no 2º,
 * mais um de 2º no 3º e dois no 4º; dali em diante dois espaços em cada um dos dois ranks mais altos, até o 9º.
 */
export function battleHarbingerSlots(level: number): number[] {
    const perDay = Array<number>(11).fill(0)
    perDay[0] = 5
    if (level <= 4) {
        perDay[1] = level === 1 ? 1 : 2
        if (level >= 3) perDay[2] = level === 3 ? 1 : 2
        return perDay
    }
    const top = Math.min(9, Math.ceil(level / 2))
    perDay[top] = 2
    perDay[top - 1] = 2
    return perDay
}

/**
 * Battle font (Divine Mysteries pg. 272): no lugar de heal ou harm, 4 espaços (5 no 5º, 6 no 15º) do rank mais alto,
 * só para bane ou bless.
 */
function battleFont(caster: Caster, level: number, warnings: Warning[]): Caster | undefined {
    const rank = castableRanks(caster).at(-1)
    if (!rank) return
    const count = level >= 15 ? 6 : level >= 5 ? 5 : 4
    const perDay = caster.perDay.map((_, r) => r === rank ? count : 0)
    const allowed = ['spell:spell-1447', 'spell:spell-1451']
    warnings.push({ code: 'UNSUPPORTED_EFFECT', level: 'info', ref: 'spells:class:font', message: tr(
        'Battle font: as auras de batalha (bane e bless) usam a CD de classe, não a de magia (Divine Mysteries pg. 272).',
        'Battle font: battle auras (bane and bless) use your class DC, not your spell DC (Divine Mysteries pg. 272).') })
    return {
        key: 'class:font', name: 'Battle Font', attribute: caster.attribute, tradition: caster.tradition,
        type: 'prepared', spellbook: false, rank: caster.rank, dc: caster.dc, attack: caster.attack, perDay,
        source: 'Divine Mysteries pg. 272', restricted: { kind: 'font', perDay, optionsByRank: { [rank]: allowed } }, accessible: allowed,
    }
}

function divineFont(caster: Caster, state: BuildState, deity: RuleEntry | undefined, level: number, taken: RuleEntry[],
    spells: ((id: string) => RuleEntry | undefined) | undefined, pending: Pending[], warnings: Warning[], used: Set<string>): Caster | undefined {
    const key = 'class-divine-font'
    const raw = state.choices[key]
    const ids = { heal: 'spell:spell-1554', harm: 'spell:spell-1552' }
    const options = (deity?.deity?.font ?? []).filter((f): f is 'heal' | 'harm' => f === 'heal' || f === 'harm')
    // Um bloco importado pode vir de uma divindade caseira sem dados de culto no catálogo.
    const imported = raw && 'value' in raw && (raw.value === 'heal' || raw.value === 'harm') ? raw.value : undefined
    // Divindade caseira (sem dados de culto) também: a escolha do jogador vale sozinha, senão ficaria órfã ao subir de nível.
    const customDeity = String(state.origin?.deity ?? '').startsWith('custom:')
    if (!deity?.deity && imported && (customDeity || Object.values(state.spellcasting?.['class:font']?.prepared ?? {}).flat().some(
        (id) => id === ids[imported] || spells?.(id)?.name.toLowerCase() === imported,
    ))) {
        options.push(imported)
        warnings.push({ code: 'SPELL_FONT_IMPORTED', level: 'info', ref: 'spells:class:font', message: tr(
            'Fonte preservada da ficha importada. Confira a divindade com o GM.', 'Font preserved from the imported sheet. Check the deity with your GM.') })
    }
    if (!options.length) return
    used.add(key)
    const chosen = options.length === 1 ? options[0] : raw && 'value' in raw ? options.find((option) => option === raw.value) : undefined
    caster.fontChoice = { key, options, chosen }
    if (!chosen) {
        pending.push({ key, label: tr('Fonte Divina', 'Divine Font'), level: 1, missing: 1 })
        return
    }
    const rank = castableRanks(caster).at(-1)
    if (!rank) return
    // Player Core p. 109: 4, 5 no 5º nível, 6 no 15º; Versatile Font permite misturar ambas.
    const count = level >= 15 ? 6 : level >= 5 ? 5 : 4
    const perDay = caster.perDay.map((_, r) => r === rank ? count : 0)
    const versatile = taken.some((feat) => feat.name === 'Versatile Font') && options.length === 2
    const allowed = versatile ? options.map((f) => ids[f]) : [ids[chosen]]
    return {
        key: 'class:font', name: 'Cleric Font', attribute: caster.attribute, tradition: caster.tradition,
        type: 'prepared', spellbook: false, rank: caster.rank, dc: caster.dc, attack: caster.attack, perDay,
        source: 'Player Core pg. 109', restricted: { kind: 'font', perDay, optionsByRank: { [rank]: allowed } },
        automaticPrepared: versatile ? undefined : { [rank]: Array.from({ length: count }, () => ids[chosen]) },
        accessible: allowed,
    }
}

/**
 * O que a elevação dá no rank conjurado (Player Core pg. 297, "Heightened Spells"): "Heightened (+N)" ganha a cada N
 * ranks acima do rank base; "Heightened (3rd)" só a partir daquele rank. O rank da magia sobe com o espaço de qualquer
 * jeito (conta para contra-atacar), então espaço sem ganho é permitido: vira aviso, não trava.
 */
export function heightenGain(spell: RuleEntry, rank: number): { gains: boolean; next?: number } | null {
    const base = spell.spell?.rank ?? spell.level ?? 1
    const entries = spell.spell?.heighten ?? []
    if (spell.spell?.cantrip || rank <= base || !entries.length) return null
    const steps = entries.flatMap((h) => { const m = /^\+(\d+)$/.exec(h); return m ? [Number(m[1])] : [] })
    const fixed = entries.flatMap((h) => { const m = /^(\d+)(?:st|nd|rd|th)$/.exec(h); return m ? [Number(m[1])] : [] })
    const gains = steps.some((n) => rank - base >= n) || fixed.some((r) => r <= rank)
    const nexts = [...steps.map((n) => base + n * (Math.floor((rank - base) / n) + 1)), ...fixed.filter((r) => r > rank)].filter((r) => r <= 10)
    return { gains, next: nexts.length ? Math.min(...nexts) : undefined }
}

/** A magia está fora da lista do conjurador: nem a tradição, nem um acesso, nem os traços de outra lista a trazem. */
export const offTradition = (caster: Pick<Caster, 'tradition' | 'accessible' | 'accessTraits'>, spell: RuleEntry) => !onSpellList(caster, spell)

/** Escolhas de magia por conjurador: avisos de contagem e de tradição/rank. */
/** A magia está na lista do conjurador: a da tradição, um acesso concedido ou os traços que ele busca em outra lista. */
export function onSpellList(caster: Pick<Caster, 'tradition' | 'accessible' | 'accessTraits'>, spell: RuleEntry): boolean {
    const lists = (spell.spell?.traditions ?? []).map((t) => t.toLowerCase())
    const extra = caster.accessTraits
    return !caster.tradition || lists.includes(caster.tradition) || !!caster.accessible?.includes(spell.id)
        || !!extra && lists.includes(extra.tradition) && !!spell.traits?.some((t) => extra.traits.includes(t.toLowerCase()))
}

export function checkSpellChoices(state: BuildState, casters: Caster[], spells: (id: string) => RuleEntry | undefined,
    pending: Pending[], warnings: Warning[], level = 1) {
    for (const caster of casters) {
        const choices = state.spellcasting?.[caster.key] ?? {}
        const lists = caster.type === 'spontaneous' ? choices.repertoire ?? {} : caster.automaticPrepared ?? choices.prepared ?? {}
        const bookIds = new Set([...(choices.spellbook ?? []), ...(caster.granted ?? []).map((g) => g.id)])
        const curriculumKey = `${caster.key}:curriculum`
        const curriculum = state.spellcasting[curriculumKey]?.prepared ?? {}
        let offList = 0
        for (let rank = 0; rank <= 10; rank++) {
            const slots = (caster.perDay[rank] ?? 0) - (caster.restricted?.kind === 'curriculum' ? caster.restricted.perDay[rank] ?? 0 : 0)
            const chosen = lists[String(rank)] ?? []
            const ref = `spells:${caster.key}:${rank}`
            const unique = new Set(chosen.map((id) => spells(id)?.id ?? id))
            const noDuplicates = rank === 0 || caster.type === 'spontaneous'
            if (noDuplicates && unique.size < chosen.length) warnings.push({ code: 'SPELL_DUPLICATE', level: 'warn', ref, message: tr(
                'A mesma magia aparece mais de uma vez neste rank.', 'The same spell appears more than once at this rank.') })
            if (caster.type === 'prepared' && chosen.length > slots) warnings.push({ code: 'SPELL_PREPARED_SIZE', level: 'warn', ref, message: tr(
                `${chosen.length} preparações para ${slots} vagas.`, `${chosen.length} preparations for ${slots} slots.`) })
            const restricted = caster.restricted?.kind === 'curriculum' ? caster.restricted : undefined
            const restrictedCount = restricted?.perDay[rank] ?? 0
            const restrictedChoices = curriculum[rank] ?? []
            const restrictedRef = `spells:${curriculumKey}:${rank}`
            if (restrictedChoices.length < restrictedCount) pending.push({
                key: restrictedRef, label: rank ? tr(`Preparar magia da escola, rank ${rank}`, `Prepare school spell, rank ${rank}`) : tr('Preparar truque da escola', 'Prepare school cantrip'), level, missing: restrictedCount - restrictedChoices.length,
            })
            if (restrictedChoices.length > restrictedCount || restrictedChoices.some((id) => !restricted?.optionsByRank[rank]?.includes(spells(id)?.id ?? id))) {
                warnings.push({ code: 'SPELL_CURRICULUM', level: 'warn', ref: restrictedRef, message: tr(
                    'Confira as vagas e a lista do currículo para este rank.', 'Check the curriculum slots and spell list for this rank.') })
            }
            for (const id of restrictedChoices) if (!bookIds.has(id) && spells(id)) warnings.push({ code: 'SPELL_NOT_KNOWN', level: 'warn', ref: restrictedRef, message: tr(
                `${spells(id)?.name} ainda não está no grimório.`, `${spells(id)?.name} is not in the spellbook yet.`) })
            const filled = rank === 0 ? unique.size : chosen.length
            if (caster.type === 'prepared' && slots > filled) {
                pending.push({ key: `spells:${caster.key}:${rank}`, label: tr(`${caster.name}: magias de rank ${rank}`, `${caster.name}: rank ${rank} spells`), level, missing: slots - filled })
            }
            for (const id of chosen) {
                const spell = spells(id)
                if (!spell) continue
                const sr = spell.spell?.rank ?? spell.level ?? 0
                const cantrip = spell.spell?.cantrip ?? false
                if ((rank === 0) !== cantrip || (rank > 0 && sr > rank)) {
                    warnings.push({ code: 'SPELL_RANK', level: 'warn', ref: `spells:${caster.key}:${rank}`, message: tr(`${spell.name} não cabe no rank ${rank}.`, `${spell.name} does not fit rank ${rank}.`) })
                }
                // A AON grava as tradições com inicial maiúscula ("Arcane").
                // Rank 1 com Heightened (+2) num espaço de rank 2: vale (o rank sobe), mas ainda sem o ganho da elevação.
                const gain = heightenGain(spell, rank)
                if (gain && !gain.gains) {
                    warnings.push({ code: 'HEIGHTEN_NO_GAIN', level: 'info', ref: `spells:${caster.key}:${rank}`, message: tr(
                        `${spell.name} no rank ${rank} não ganha nada da elevação${gain.next ? ` (o próximo ganho é no rank ${gain.next})` : ''}; o rank da magia sobe mesmo assim (Player Core pg. 297).`,
                        `${spell.name} at rank ${rank} gets nothing from heightening${gain.next ? ` (the next benefit is at rank ${gain.next})` : ''}; the spell's rank still rises (Player Core pg. 297).`) })
                }
                const granted = caster.granted?.some((g) => g.id === spell.id && (caster.type === 'prepared' || g.rank === rank))
                if (caster.known?.kind === 'book' && !bookIds.has(id) && !bookIds.has(spell.id)) warnings.push({
                    code: 'SPELL_NOT_KNOWN', level: 'warn', ref, message: tr(
                        `${spell.name} ainda não está em ${caster.known.name}.`, `${spell.name} is not in ${caster.known.name} yet.`),
                })
                if (caster.restricted?.kind === 'font' && !caster.restricted.optionsByRank[rank]?.includes(spell.id)) warnings.push({
                    code: 'SPELL_FONT', level: 'warn', ref, message: tr('Esta magia não cabe na Fonte Divina.', 'This spell does not fit the Divine Font.'),
                })
                if (!granted && offTradition(caster, spell) && ++offList > (caster.offList ?? 0)) {
                    warnings.push({ code: 'SPELL_TRADITION', level: 'warn', ref: `spells:${caster.key}:${rank}`, message: tr(`${spell.name} não é da tradição ${caster.tradition}.`, `${spell.name} is not on the ${caster.tradition} list.`) })
                }
            }
        }
        if (caster.key === 'archetype:bloodrager') {
            const cantrips = lists['0'] ?? []
            if (cantrips.length < 2) pending.push({ key: 'spells:archetype:bloodrager:0', label: tr('Truques de Bloodrager', 'Bloodrager cantrips'), level: 2, missing: 2 - cantrips.length })
            if (cantrips.length > 2 || !cantrips.some((id) => spells(id)?.traits?.includes('Attack'))) {
                warnings.push({ code: 'BLOODRAGER_CANTRIPS', level: 'warn', ref: 'spells', message: tr(
                    'Escolha dois truques de Bloodrager e confira se pelo menos um exige uma rolagem de ataque de magia.',
                    'Choose two Bloodrager cantrips and check that at least one requires a spell attack roll.') })
            }
        } else if (caster.type === 'spontaneous' && caster.known?.perRank) {
            // Uma magia no repertório por espaço da tabela (Spell Repertoire de cada classe). A mais é aviso, não trava:
            // talentos e a subclasse também somam magias ao repertório.
            for (let rank = 0; rank <= 10; rank++) {
                const want = caster.known.perRank[rank] ?? 0
                // A magia concedida que também está entre as escolhidas (importação do Pathbuilder) não conta duas vezes.
                const have = new Set((lists[String(rank)] ?? []).map((id) => spells(id)?.id ?? id)
                    .filter((id) => !caster.granted?.some((g) => g.id === id && g.rank === rank))).size
                if (have < want) pending.push({ key: `spells:${caster.key}:${rank}`, label: tr(
                    `${caster.name}: repertório de rank ${rank}`, `${caster.name}: rank ${rank} repertoire`), level, missing: want - have })
                if (have > want) warnings.push({ code: 'REPERTOIRE_SIZE', level: 'info', ref: `spells:${caster.key}:${rank}`, message: tr(`${caster.name}: ${have} magias de rank ${rank} no repertório; a tabela dá ${want}. Confira se o resto vem de talento ou da subclasse.`, `${caster.name}: ${have} rank ${rank} spells in the repertoire; the table gives ${want}. Check that the rest come from a feat or the subclass.`) })
            }
        } else if (caster.type === 'spontaneous') {
            warnings.push({ code: 'REPERTOIRE_SIZE', level: 'info', ref: `spells:${caster.key}`, message: tr(`${caster.name}: o tamanho do repertório por rank ainda não é conferido (veja a tabela da classe).`, `${caster.name}: repertoire size per rank is not checked yet (see the class table).`) })
        }
        if (caster.signatureCount !== undefined) {
            const missing = caster.signatureCount - (caster.signatures?.filter((s) => !s.fixed).length ?? 0)
            if (missing > 0) pending.push({ key: `spells:${caster.key}:signature`, label: tr('Magias de assinatura', 'Signature spells'), level, missing })
        } else if (caster.signatureRanks && !caster.signatureAll) {
            for (const rank of caster.signatureRanks) if (!caster.signatures?.some((entry) => entry.learnedRank === rank && !entry.fixed)) pending.push({
                key: `spells:${caster.key}:signature:${rank}`, label: tr(`Assinatura de rank ${rank}`, `Rank ${rank} signature spell`), level, missing: 1,
            })
            const spare = (caster.signatureExtra?.count ?? 0) - (caster.signatures?.filter((s) => s.extra).length ?? 0)
            if (spare > 0) pending.push({ key: `spells:${caster.key}:signature:extra`, label: tr('Assinaturas extras', 'Extra signature spells'), level, missing: spare })
        }
        const counts = bookCounts(caster, choices, spells)
        if (counts && caster.known) {
            const known = caster.known
            for (const c of counts.curriculum) {
                if (!c.options) warnings.push({
                    code: 'SPELL_CURRICULUM_DATA', level: 'info', ref: `spells:${caster.key}:book:curriculum:${c.rank}`,
                    message: tr(`O catálogo ainda não lista o currículo de rank ${c.rank}.`, `The catalog does not list the rank ${c.rank} curriculum yet.`),
                })
                else if (c.have < c.want) pending.push({ key: `spells:${caster.key}:book:curriculum:${c.rank}`,
                    label: tr(`${known.name}: magias da escola, rank ${c.rank}`, `${known.name}: school spells, rank ${c.rank}`), level, missing: c.want - c.have })
            }
            for (const [key, have, want] of [
                ['cantrips', counts.cantrips, known.cantrips ?? 0], ['spells', counts.credited, known.spells ?? 0],
            ] as const) if (have < want) pending.push({ key: `spells:${caster.key}:book:${key}`,
                label: key === 'spells' && counts.neededRank ? tr(
                    `${known.name}: aprender magias de rank ${counts.neededRank} ou menor`,
                    `${known.name}: learn spells of rank ${counts.neededRank} or lower`)
                    : key === 'cantrips' ? tr(`${known.name}: truques`, `${known.name}: cantrips`) : tr(`${known.name}: magias`, `${known.name}: spells`), level, missing: want - have })
            if (counts.cantrips > (known.cantrips ?? 0) || counts.leveled > (known.spells ?? 0)) {
                warnings.push({ code: 'SPELLBOOK_SIZE', level: 'info', ref: `spells:${caster.key}`, message: tr(
                    `${known.name}: ${counts.cantrips} truques e ${counts.leveled} magias; a regra dá ${known.cantrips} e ${known.spells}. O resto precisa vir de Aprender Magia, talento ou subclasse.`,
                    `${known.name}: ${counts.cantrips} cantrips and ${counts.leveled} spells; the rule gives ${known.cantrips} and ${known.spells}. The rest must come from Learn a Spell, a feat or the subclass.`) })
            }
        }
    }
    orphanSpellChoices(state, casters, spells, warnings)
    checkFieldMismatch(state, casters, warnings)
}

/** Contagem do livro (grimório, familiar, dirge): truques, magias com rank e as do currículo, sem as concedidas. */
export function bookCounts(caster: Caster, choices: CasterChoices, spells: (id: string) => RuleEntry | undefined) {
    const known = caster.known
    if (known?.kind !== 'book') return undefined
    const book = [...new Set((choices.spellbook ?? []).map((id) => spells(id)?.id ?? id))].filter((id) => !caster.granted?.some((g) => g.id === id))
    const cantrips = book.filter((id) => spells(id)?.spell?.cantrip).length
    const fromCurriculum = new Set<string>()
    const curriculum: { rank: number; have: number; want: number; options: number; ids: string[] }[] = []
    for (const [rank, want] of Object.entries(known.curriculum?.learnByRank ?? {})) {
        const options = known.curriculum?.optionsByRank[Number(rank)] ?? []
        const matching = book.filter((id) => options.includes(id) && !fromCurriculum.has(id))
        const have = matching.length
        const ids = matching.slice(0, want)
        for (const id of ids) fromCurriculum.add(id)
        curriculum.push({ rank: Number(rank), have, want, options: options.length, ids })
    }
    const leveled = book.length - cantrips - fromCurriculum.size
    let credited = leveled
    let neededRank = 0
    /** Vagas de escolha livre por rank máximo, com quantas já estão preenchidas. */
    const learned: { rank: number; have: number; want: number }[] = []
    if (known.learnSlots) {
        const byRank = Array<number>(11).fill(0)
        for (const id of book) {
            const entry = spells(id)
            const rank = entry?.spell?.rank
            if (!fromCurriculum.has(id) && !entry?.spell?.cantrip && rank && rank <= 10) byRank[rank]++
        }
        let available = 0
        credited = 0
        for (const [rank, slots] of known.learnSlots.entries()) {
            available += byRank[rank]
            const have = Math.min(available, slots)
            credited += have
            available -= have
            if (slots) learned.push({ rank, have, want: slots })
            if (!neededRank && have < slots) neededRank = rank
        }
    }
    return { total: book.length, cantrips, leveled, curriculum, credited, neededRank, learned }
}

export interface BalanceRow {
    rank: number
    /** Vagas comuns do rank (a tabela, sem a vaga restrita do currículo). */
    slots: number
    chosen: number
    /** Concedidas que entram sozinhas neste rank (não gastam vaga). */
    granted: number
    /** Vagas livres; negativo = excesso. */
    left: number
    /** O caster não tem espaço neste rank (nível reduzido): as escolhas ficam preservadas para revisão. */
    unavailable: boolean
    restricted?: { slots: number; chosen: number; left: number }
}

/**
 * Saldo por rank de um conjurador, na mesma conta de `checkSpellChoices`: preparado conta as preparações (truque não
 * repete), espontâneo conta o repertório sem as concedidas.
 */
export function spellBalance(caster: Caster, state: BuildState, spells: (id: string) => RuleEntry | undefined): BalanceRow[] {
    const choices = state.spellcasting?.[caster.key] ?? {}
    const lists = caster.type === 'spontaneous' ? choices.repertoire ?? {} : caster.automaticPrepared ?? choices.prepared ?? {}
    const curriculum = state.spellcasting?.[`${caster.key}:curriculum`]?.prepared ?? {}
    const rows: BalanceRow[] = []
    for (let rank = 0; rank <= 10; rank++) {
        const restrictedSlots = caster.restricted?.kind === 'curriculum' ? caster.restricted.perDay[rank] ?? 0 : 0
        // Preparado: a concedida entra no livro e, preparada, ocupa vaga como qualquer outra; só o repertório recebe sem vaga.
        const granted = caster.type === 'spontaneous' ? (caster.granted ?? []).filter((g) => g.rank === rank).length : 0
        const raw = (lists[String(rank)] ?? []).map((id) => spells(id)?.id ?? id)
        const chosen = caster.type === 'spontaneous'
            ? new Set(raw.filter((id) => !caster.granted?.some((g) => g.id === id && g.rank === rank))).size
            : rank === 0 ? new Set(raw).size : raw.length
        const slots = caster.type === 'spontaneous' ? caster.known?.perRank?.[rank] ?? (caster.perDay[rank] ?? 0) : (caster.perDay[rank] ?? 0) - restrictedSlots
        const rChosen = (curriculum[rank] ?? []).length
        if (!slots && !chosen && !restrictedSlots && !rChosen && !granted) continue
        rows.push({
            rank, slots, chosen, granted, left: slots - chosen, unavailable: (caster.perDay[rank] ?? 0) <= 0,
            ...(restrictedSlots || rChosen ? { restricted: { slots: restrictedSlots, chosen: rChosen, left: restrictedSlots - rChosen } } : {}),
        })
    }
    return rows
}

/**
 * Escolhas guardadas para uma fonte de arquétipo que o personagem não tem mais (`archetype:<classe>` sem o talento).
 * Só essa origem é dada como ausente com certeza: `class` e `class:font` somem do resultado também quando a conjuração é
 * mista, falta a tabela ou o catálogo ainda carrega, e aí apagar perderia dado válido. Com magia que o catálogo ainda não
 * resolve, o estado é transitório e nada é marcado. Nada é apagado aqui: voltar a fonte reativa as escolhas.
 */
export function orphanSpellChoices(state: BuildState, casters: Caster[], spells: (id: string) => RuleEntry | undefined, warnings: Warning[]) {
    const live = new Set(casters.map((c) => c.key))
    for (const [key, c] of Object.entries(state.spellcasting ?? {})) {
        if (!key.startsWith('archetype:') || live.has(key)) continue
        const ids = [...Object.values(c.repertoire ?? {}).flat(), ...Object.values(c.prepared ?? {}).flat(), ...(c.spellbook ?? []), ...(c.signature ?? [])]
        if (!ids.length || ids.some((id) => !spells(id))) continue
        const names = [...new Set(ids)].slice(0, 4).map((id) => spells(id)?.name ?? id).join(', ')
        warnings.push({ code: 'SPELL_ORPHAN', level: 'warn', ref: `spells:orphan:${key}`, message: tr(
            `Há ${ids.length} magia(s) guardadas para uma fonte que o personagem não tem mais (${key}): ${names}. Elas voltam se a fonte voltar; senão, remova.`,
            `${ids.length} spell(s) are stored for a source the character no longer has (${key}): ${names}. They return if the source returns; otherwise remove them.`) })
    }
}

export type SpellField = 'repertoire' | 'prepared' | 'spellbook' | 'signature'

/** Campos guardados que não valem para o tipo da fonte (prepared/spellbook em espontâneo, repertoire em preparado…). */
export function mismatchedFields(caster: Caster, choices: CasterChoices): SpellField[] {
    const out: SpellField[] = []
    const has = (v?: Record<string, string[]> | string[]) => !!v && (Array.isArray(v) ? v.length > 0 : Object.values(v).some((l) => l.length > 0))
    if (caster.key === 'class:font') return out
    if (caster.type === 'spontaneous') {
        if (has(choices.prepared)) out.push('prepared')
        if (has(choices.spellbook)) out.push('spellbook')
    } else {
        if (has(choices.repertoire)) out.push('repertoire')
        if (has(choices.signature)) out.push('signature')
        // `spellbook` não entra: a importação o grava para todo preparado (Cleric, Druid…) e a lista inteira não usa livro.
    }
    return out
}

/** Avisa campos que não valem para a fonte atual (por exemplo, o Wizard virou Sorcerer): guardados, não apagados. */
function checkFieldMismatch(state: BuildState, casters: Caster[], warnings: Warning[]) {
    for (const caster of casters) {
        const choices = state.spellcasting?.[caster.key] ?? {}
        for (const field of mismatchedFields(caster, choices)) warnings.push({ code: 'SPELL_FIELD_MISMATCH', level: 'warn', ref: `spells:${caster.key}:field:${field}`, message: tr(
            `${caster.name}: há magias guardadas em "${field}", que ${caster.type === 'spontaneous' ? 'conjurador espontâneo' : 'conjurador preparado'} não usa. Elas não contam; remova-as ou volte a classe.`,
            `${caster.name}: spells are stored under "${field}", which a ${caster.type === 'spontaneous' ? 'spontaneous' : 'prepared'} caster does not use. They don't count; remove them or restore the class.`) })
        const curriculum = state.spellcasting?.[`${caster.key}:curriculum`]?.prepared
        if (caster.restricted?.kind !== 'curriculum' && curriculum && Object.values(curriculum).some((l) => l.length)) warnings.push({
            code: 'SPELL_FIELD_MISMATCH', level: 'warn', ref: `spells:${caster.key}:field:curriculum`, message: tr(
                `${caster.name}: há preparações de currículo, mas a fonte não tem escola com currículo. Elas não contam; remova-as ou volte a escola.`,
                `${caster.name}: curriculum preparations are stored, but the source has no school with a curriculum. They don't count; remove them or restore the school.`) })
    }
}

/** Funções puras dos botões do editor (cada uma devolve o novo valor, sem mexer no que recebeu). */
export function swapSpellAt(prev: string[], at: number, expectedId: string, id: string, rule: { unique: boolean; granted?: (id: string) => boolean }):
    { next: string[]; refused?: 'stale' | 'duplicate' | 'granted' } {
    if (prev[at] !== expectedId) return { next: prev, refused: 'stale' }
    if (rule.granted?.(id)) return { next: prev, refused: 'granted' }
    if (rule.unique && prev.some((x, i) => x === id && i !== at)) return { next: prev, refused: 'duplicate' }
    return { next: prev.map((x, i) => (i === at ? id : x)) }
}
/** Repete a preparação: só enquanto couber nas vagas. */
export function copySpellAt(prev: string[], at: number, limit: number): string[] {
    return prev[at] && prev.length < limit ? [...prev, prev[at]] : prev
}
/** Tira o excesso: mantém as `keep` primeiras (as concedidas, que não gastam vaga, ficam fora da conta). */
export function trimSpells(prev: string[], keep: number, granted: (id: string) => boolean = () => false): string[] {
    let seen = 0
    return prev.filter((id) => granted(id) || seen++ < keep)
}
export function removeSpellSource(spellcasting: BuildState['spellcasting'], key: string): BuildState['spellcasting'] {
    const next = { ...spellcasting }
    delete next[key]
    return next
}
/** Limpa um campo que não vale para a fonte; `curriculum` apaga as preparações de `<chave>:curriculum`. */
export function clearSpellField(spellcasting: BuildState['spellcasting'], key: string, field: SpellField | 'curriculum'): BuildState['spellcasting'] {
    if (field === 'curriculum') return removeSpellSource(spellcasting, `${key}:curriculum`)
    const current = { ...(spellcasting[key] ?? {}) }
    delete current[field]
    return { ...spellcasting, [key]: current }
}

/** Causa e correção de cada aviso de magia, em texto corrido (a mensagem do aviso diz o que, isto diz o porquê e o que fazer). */
export function spellWarningHelp(code: string): { cause: string; fix: string } | undefined {
    switch (code) {
        case 'SPELL_PREPARED_SIZE': return { cause: tr('Há mais preparações do que vagas neste rank, por exemplo depois de reduzir o nível.', 'There are more preparations than slots at this rank, for example after lowering the level.'),
            fix: tr('Tire as que sobram com ×, ou volte o nível.', 'Remove the extras with ×, or restore the level.') }
        case 'SPELL_DUPLICATE': return { cause: tr('Truques e repertório não repetem magia; só a preparação de rank 1 ou maior pode.', 'Cantrips and repertoires cannot repeat a spell; only preparing a rank 1+ spell can.'),
            fix: tr('Tire a cópia ou troque por outra magia.', 'Remove the copy or swap it for another spell.') }
        case 'SPELL_RANK': return { cause: tr('A magia é de rank maior que o espaço, ou truque e magia estão trocados.', 'The spell outranks the slot, or a cantrip and a spell are mixed up.'),
            fix: tr('Troque pela mesma magia num espaço de rank igual ou maior, ou escolha outra.', 'Move it to a slot of equal or higher rank, or choose another spell.') }
        case 'SPELL_TRADITION': return { cause: tr('A magia não está na lista da tradição (a subclasse, a divindade ou o arquétipo mudou a tradição?).', 'The spell is not on the tradition list (did the subclass, deity or archetype change the tradition?).'),
            fix: tr('Troque a magia, ou volte a tradição se foi sem querer. O GM pode liberar acesso (Aprender Magia).', 'Swap the spell, or restore the tradition if it was by accident. The GM can allow access (Learn a Spell).') }
        case 'SPELL_NOT_KNOWN': return { cause: tr('Preparar exige que a magia esteja no livro (grimório, familiar ou dirge).', 'Preparing requires the spell to be in the book (spellbook, familiar or dirge).'),
            fix: tr('Anote a magia no livro ou troque a preparação.', 'Record the spell in the book or change the preparation.') }
        case 'SPELL_CURRICULUM': return { cause: tr('O currículo da escola só aceita as magias dela, uma por rank.', 'The school curriculum only accepts its own spells, one per rank.'),
            fix: tr('Troque pela magia do currículo, ou volte a escola.', 'Swap for a curriculum spell, or restore the school.') }
        case 'SPELL_FONT': return { cause: tr('A Fonte Divina só prepara Curar ou Ferir (ambas com Fonte Versátil).', 'The Divine Font only prepares heal or harm (both with Versatile Font).'),
            fix: tr('Mude a Fonte ou escolha a magia comum.', 'Change the font or pick a normal slot.') }
        case 'SIGNATURE_INVALID': return { cause: tr('A assinatura precisa estar no repertório e dentro do limite da fonte (uma por rank de assinatura, ou o total do arquétipo).', 'A signature spell must be in the repertoire and within the source\'s limit (one per signature rank, or the archetype total).'),
            fix: tr('Escolha outra assinatura ou ponha a magia no repertório.', 'Choose another signature spell or add it to the repertoire.') }
        case 'REPERTOIRE_SIZE': return { cause: tr('O repertório passou do que a tabela dá; talentos e subclasse também somam.', 'The repertoire exceeds the table; feats and the subclass also add spells.'),
            fix: tr('Se nenhum talento explica, tire as que sobram.', 'If no feat explains it, remove the extras.') }
        case 'SPELLBOOK_SIZE': return { cause: tr('O livro tem mais do que a regra dá (dois por nível).', 'The book has more than the rule gives (two per level).'),
            fix: tr('Confira Aprender Magia, talentos ou subclasse; senão tire as que sobram.', 'Check Learn a Spell, feats or the subclass; otherwise remove the extras.') }
        case 'HEIGHTEN_NO_GAIN': return { cause: tr('A elevação só dá ganho em certos ranks (Player Core pg. 297).', 'Heightening only grants a benefit at certain ranks (Player Core pg. 297).'),
            fix: tr('É permitido; prepare outra magia se quiser o ganho.', 'It is allowed; prepare another spell if you want the benefit.') }
        case 'SPELL_FIELD_MISMATCH': return { cause: tr('Estas magias foram guardadas quando a classe ou a escola era outra e este conjurador não as usa.', 'These spells were stored when the class or school was different and this caster does not use them.'),
            fix: tr('Volte a classe ou a escola para recuperá-las, ou use "Remover".', 'Restore the class or school to recover them, or use "Remove".') }
        case 'SPELL_ATTRIBUTE_CHOICE': return { cause: tr('O atributo guardado não satisfaz mais o pré-requisito da dedicação (mudaram os atributos ou o nível).', 'The stored attribute no longer meets the dedication prerequisite (attributes or level changed).'),
            fix: tr('Escolha outro atributo no seletor da fonte, ou volte o atributo.', 'Pick another attribute in the source selector, or restore the attribute.') }
        case 'SPELL_ORPHAN': return { cause: tr('A fonte dessas magias saiu do personagem (arquétipo, classe ou subclasse).', 'The source of these spells left the character (archetype, class or subclass).'),
            fix: tr('Restaure a fonte para recuperá-las ou remova-as.', 'Restore the source to recover them, or remove them.') }
        default: return undefined
    }
}

export interface CasterNote { kind: 'learn' | 'grant' | 'heighten' | 'signature' | 'restricted' | 'access' | 'tradition'; text: string }

/** Texto de apoio por fonte: o que pode aprender, o que entra sozinho, elevação, assinatura e opções restritas. */
export function explainCaster(caster: Caster, level: number, name: (id: string) => string): CasterNote[] {
    const notes: CasterNote[] = []
    const k = caster.known
    const top = caster.perDay.reduce((m, n, r) => (n > 0 ? r : m), 0)
    if (k?.kind === 'list') notes.push({ kind: 'learn', text: tr(`Conhece toda magia comum da lista até o rank ${top}; só prepara. Incomuns e raras pedem acesso (${k.source}).`, `Knows every common spell on the list up to rank ${top}; you only prepare. Uncommon and rare need access (${k.source}).`) })
    if (k?.kind === 'book') notes.push({ kind: 'learn', text: tr(`${k.name}: ${k.cantrips} truques e ${k.spells} magias no nível ${level}, mais duas por nível, de qualquer rank com espaço (${k.source}). Prepara só do que está no livro.`, `${k.name}: ${k.cantrips} cantrips and ${k.spells} spells at level ${level}, plus two per level of any rank with slots (${k.source}). You prepare only what is in the book.`) })
    if (k?.kind === 'repertoire') notes.push({ kind: 'learn', text: tr(`Repertório: uma magia por espaço da tabela em cada rank${k.perRank ? ` (${k.perRank.map((n, r) => n ? `${r}:${n}` : '').filter(Boolean).join(' · ')})` : ''}. Para trocar, o Bardo e afins trocam uma magia por outra do mesmo rank ao subir de nível (Player Core pg. 94), ou retreinam no tempo livre, cerca de uma semana (Player Core pg. 440).`, `Repertoire: one spell per table slot at each rank${k.perRank ? ` (${k.perRank.map((n, r) => n ? `${r}:${n}` : '').filter(Boolean).join(' · ')})` : ''}. To swap, the Bard and similar classes trade one spell for another of the same rank when leveling up (Player Core pg. 94), or retrain in downtime, about a week (Player Core pg. 440).`) })
    if (k?.note) notes.push({ kind: 'learn', text: k.note })
    if (caster.granted?.length) {
        const list = caster.granted.map((g) => `${name(g.id)} (${g.from}${caster.type === 'spontaneous' ? `, rank ${g.rank}` : ''})`).join('; ')
        notes.push({ kind: 'grant', text: caster.type === 'spontaneous'
            ? tr(`Concedidas ao repertório, sem gastar vaga: ${list}.`, `Granted to the repertoire, without using a slot: ${list}.`)
            : tr(`Concedidas, entram em ${k?.name ?? 'seu livro'} sem contar no limite dele: ${list}. Preparar uma delas ocupa uma vaga como qualquer outra.`,
                `Granted, added to ${k?.name ?? 'your book'} without counting toward its limit: ${list}. Preparing one still uses a slot like any other.`) })
    }
    notes.push({ kind: 'heighten', text: tr(
        `Truques sobem ao rank ${Math.ceil(level / 2)}. Magia num espaço maior que o rank dela é elevada (↑); só ganha se tiver Elevada naquele degrau (Player Core pg. 297).`,
        `Cantrips are heightened to rank ${Math.ceil(level / 2)}. A spell in a higher slot is heightened (↑); it only gains if it has a Heightened entry at that step (Player Core pg. 297).`) })
    if (caster.signatureCount !== undefined || caster.signatureRanks?.length) notes.push({ kind: 'signature', text: caster.signatureCount !== undefined
        ? tr(`Assinatura: ${caster.signatureCount} magia(s) do repertório, que podem ser lançadas em qualquer rank acima do seu (${caster.signatures?.length ?? 0}/${caster.signatureCount}).`, `Signature: ${caster.signatureCount} repertoire spell(s) castable at any higher rank (${caster.signatures?.length ?? 0}/${caster.signatureCount}).`)
        : caster.signatureAll ? tr('Assinatura: todas as magias do repertório.', 'Signature: every spell in the repertoire.')
        : tr(`Assinatura: uma por rank de espaço (${caster.signatureRanks?.join(', ')}), escolhida entre as do repertório.`, `Signature: one per slot rank (${caster.signatureRanks?.join(', ')}), chosen from the repertoire.`)
            + (caster.signatureExtra ? tr(` Mais ${caster.signatureExtra.count} de rank base até ${caster.signatureExtra.maxRank}.`, ` Plus ${caster.signatureExtra.count} of base rank ${caster.signatureExtra.maxRank} or lower.`) : '') })
    if (caster.restricted?.kind === 'curriculum') notes.push({ kind: 'restricted', text: tr('Vaga extra por rank só para magias do currículo da escola, que precisam estar no grimório (Player Core pg. 192).', 'One extra slot per rank only for your school curriculum spells, which must be in the spellbook (Player Core pg. 192).') })
    if (caster.restricted?.kind === 'font') notes.push({ kind: 'restricted', text: tr('A Fonte Divina enche o rank mais alto de Curar ou Ferir, à parte dos espaços comuns (Player Core pg. 109).', 'The Divine Font fills your highest rank with heal or harm, separate from normal slots (Player Core pg. 109).') })
    if (caster.offList) notes.push({ kind: 'access', text: tr(
        'Mysterious Repertoire: uma magia do repertório pode ser de qualquer tradição; você a lança como divina (Player Core 2 pg. 142).',
        'Mysterious Repertoire: one repertoire spell can come from any tradition; you cast it as a divine spell (Player Core 2 pg. 142).') })
    if (caster.accessTraits) notes.push({ kind: 'access', text: tr(
        `${caster.accessTraits.from}: o repertório também aceita magias arcanas com o traço Illusion ou Mental; elas contam como primais (Impossible Magic pg. 75).`,
        `${caster.accessTraits.from}: your repertoire also takes arcane spells with the illusion or mental trait; they count as primal (Impossible Magic pg. 75).`) })
    if (caster.accessible?.length && caster.key !== 'class:font' && caster.restricted?.kind !== 'curriculum') notes.push({ kind: 'access', text: caster.accessFrom
        ? tr(`${caster.accessFrom} põe na sua lista: ${caster.accessible.map(name).join(', ')}.`, `${caster.accessFrom} adds to your list: ${caster.accessible.map(name).join(', ')}.`)
        : tr(`A divindade dá acesso a: ${caster.accessible.map(name).join(', ')}.`, `Your deity grants access to: ${caster.accessible.map(name).join(', ')}.`) })
    return notes
}

/** Foco: as magias de foco concedidas (pelo GrantItem de talentos e características) e o pool (Player Core pg. 298). */
/**
 * Reserva de foco: um ponto por magia de foco, até 3 (Player Core pg. 298). `pool` traz o que não vem de magia: o Psychic
 * começa com 2 e o Clarity of Focus soma 1 (Dark Archive Remastered pp. 8–9, "Psi Cantrips and Amps"); `minimum`, a
 * reserva de 1 que a Psi Development dá a quem não tem nenhuma (pg. 48; o legado somava 1 a quem já tinha).
 */
export function compileFocus(granted: RuleEntry[], level: number, extra: { pool?: number; minimum?: number; keep?: Set<string> } = {}): FocusInfo {
    // Truque de maldição: "Hex cantrips are special hexes that don't cost Focus Points … in addition to the cantrips you choose"
    // (Player Core, Witch). O Remaster não lhes dá o traço Focus; sem isto, o do patrono sumia da ficha.
    const hexCantrip = (s: RuleEntry) => (s.traits ?? []).includes('Hex') && (s.spell?.cantrip || (s.traits ?? []).includes('Cantrip'))
    // Psi cantrip não tem o traço Focus, e magia caseira não tem traço nenhum: `keep` são as concedidas e as que o jogador pôs
    // na lista de foco, que nunca somem. O mesmo nome vindo dos dois lados entra uma vez, com a entrada concedida.
    const byName = new Map<string, RuleEntry>()
    for (const s of granted) {
        const focal = s.spell?.focus || (s.traits ?? []).includes('Focus') || hexCantrip(s) || extra.keep?.has(s.id)
        if (focal && !byName.has(focusName(s.name))) byName.set(focusName(s.name), s)
    }
    const unique = [...byName.values()]
    const cantrips = unique.filter((s) => s.spell?.cantrip || (s.traits ?? []).includes('Cantrip'))
    const spells = unique.filter((s) => !cantrips.includes(s))
    const points = Math.min(3, Math.max(extra.minimum ?? 0, (extra.pool ?? 0) + spells.length))
    return { spells, cantrips, points, heightened: Math.ceil(level / 2), granted: [], choices: [] }
}

/** Pontos de foco que vêm de características e talentos, não de magias (ver `compileFocus`). */
export function focusPoolExtras(features: { name: string; level: number }[], featNames: Set<string>, level: number): { pool: number; minimum: number } {
    const has = (n: string) => features.some((f) => f.level <= level && f.name.toLowerCase() === n)
    const pool = (has('psi cantrips and amps') ? 2 : 0) + (has('clarity of focus') ? 1 : 0)
    return { pool, minimum: featNames.has('psi development') ? 1 : 0 }
}

/** Tabela de arquétipo (Player Core pg. 215): nível → rank do espaço, por patamar (Basic, Expert, Master). */
export interface ArchetypeSlotTable { basic?: Record<string, number>; expert?: Record<string, number>; master?: Record<string, number> }

const ATTRIBUTE_WORDS: Record<string, AttributeKey> = { strength: 'str', dexterity: 'dex', constitution: 'con', intelligence: 'int', wisdom: 'wis', charisma: 'cha' }
/** Atributos citados no pré-requisito de uma dedicação ("Intelligence +2 or Charisma +2"), na ordem do texto. */
function prerequisiteAttributes(text?: string): AttributeKey[] {
    return [...new Set([...(text ?? '').toLowerCase().matchAll(/strength|dexterity|constitution|intelligence|wisdom|charisma/g)].map((m) => ATTRIBUTE_WORDS[m[0]]))]
}

/**
 * Conjuradores de arquétipo (Player Core pg. 215): a dedicação dá os truques, a tradição e o atributo (texto da AON,
 * `feat.casting`); Basic/Expert/Master <Classe> Spellcasting dão os espaços da tabela e perito/mestre.
 */
export function compileArchetypeCasters(state: BuildState, taken: { entry: RuleEntry; slot: string; limited?: boolean }[], ctx: {
    classArchetype?: string
    level: number
    mod: Record<AttributeKey, number>
    keyAttribute: AttributeKey | null
    table?: ArchetypeSlotTable
    /** A classe já conjura (tem truques e espaços próprios). */
    classCasts?: boolean
    classByName: (name: string) => RuleEntry | undefined
    subclassFor?: (slot: string) => RuleEntry | undefined
    /** Já é Witch de classe: as lições vão no familiar da classe. */
    ownWitch?: boolean
    spells?: (id: string) => RuleEntry | undefined
    deitySpells?: string[]
    spellByName?: (name: string) => RuleEntry | undefined
    /** Graduação de magia que a classe já dá (`proficiency.spell` da compilação): a graduação do arquétipo nunca fica abaixo. */
    spellRank?: Rank
}, pending: Pending[], warnings: Warning[], used: Set<string>): Caster[] {
    const names = new Set(taken.map((t) => t.entry.name.toLowerCase()))
    const out: Caster[] = []
    const takenIds = new Set(taken.map((t) => t.entry.id))
    for (const { entry, slot } of taken) {
        // War of Immortals pp. 60–61: a escolha de tradição da dedicação também dá o treino da perícia.
        const bloodrager = ctx.classArchetype === BLOODRAGER && entry.id === CLASS_ARCHETYPES[BLOODRAGER].dedication
        const casting = bloodrager
            ? { className: 'Bloodrager', type: 'spontaneous' as const, attribute: 'cha' as const, cantrips: 2, tradition: undefined }
            : entry.id === BASIC_SPELLCASTING ? ARCHETYPE_CASTING : entry.feat?.casting
        if (!casting?.type || !casting.className) continue
        const cls = casting.className
        const slug = cls.toLowerCase().replace(/[^a-z0-9]+/g, '-')
        const key = `archetype:${slug}`
        let tradition = (casting.tradition as Tradition | undefined) ?? null
        if (bloodrager) {
            const skill = state.choices[`${slot}/choice:skill`]
            if (skill && 'value' in skill) tradition = skill.value === 'arcana' ? 'arcane' : skill.value === 'religion' ? 'divine' : null
        } else if (!tradition && casting.traditionSkill) {
            // Hedge Mage (Impossible Magic pg. 94): arcana → arcana, nature → primal, occultism → occult, religion → divine.
            const flag = entry.rules?.find((r) => r.key === 'ChoiceSet' && typeof r.flag === 'string')?.flag as string | undefined
            const skill = flag ? state.choices[`${slot}/choice:${flag}`] : undefined
            tradition = skill && 'value' in skill ? SKILL_TRADITION[skill.value] ?? null : null
            if (!tradition) pending.push({ key: flag ? `${slot}/choice:${flag}` : `spells:${key}`, label: tr(`Perícia da dedicação ${cls} (define a tradição)`, `${cls} dedication skill (sets the tradition)`), level: 1, missing: 1 })
        } else if (!tradition) {
            const subclass = ctx.subclassFor?.(slot) ?? (entry.id === BASIC_SPELLCASTING ? dedicationEidolon(taken)?.entry : undefined)
            if (subclass) tradition = subclassTradition(subclass, state, slot) ?? null
            const options = casting.traditions ?? ctx.classByName(cls)?.class?.casting?.traditions ?? []
            const choiceKey = `spell-tradition-${slug}`
            used.add(choiceKey)
            if (!tradition && options.length === 1) tradition = options[0] as Tradition
            if (!tradition) {
                const raw = state.choices[choiceKey]
                if (raw && 'value' in raw && (TRADITIONS as string[]).includes(raw.value)) tradition = raw.value as Tradition
                else if (!TRADITION_ELSEWHERE.has(subclass?.aon?.id ?? '')) pending.push({ key: choiceKey, label: tr(`Tradição do arquétipo ${cls}`, `${cls} archetype tradition`), level: 1, missing: 1 })
            }
        }
        // Atributo: o da dedicação; sem ele, o do pré-requisito que o personagem satisfaz ("the attribute you used to qualify",
        // Psychic Dedication, Dark Archive Remastered pg. 48); só sem nenhum atributo legível cai no atributo-chave.
        let attribute: AttributeKey
        let attributeChoice: Caster['attributeChoice']
        if (casting.attribute) attribute = casting.attribute
        else if (casting.attributes?.length) {
            // À escolha pelo texto da dedicação, sem depender do pré-requisito (Hedge Mage, Beast Gunner).
            const pool = casting.attributes
            const choiceKey = `spell-attribute-${slug}`
            used.add(choiceKey)
            const raw = state.choices[choiceKey]
            const picked = raw && 'value' in raw ? pool.find((a) => a === raw.value) : undefined
            const best = Math.max(...pool.map((a) => ctx.mod[a]))
            attribute = picked ?? (ctx.keyAttribute && pool.includes(ctx.keyAttribute) && ctx.mod[ctx.keyAttribute] === best ? ctx.keyAttribute : pool.find((a) => ctx.mod[a] === best)!)
            attributeChoice = { key: choiceKey, options: pool, chosen: picked }
        } else {
            const options = prerequisiteAttributes(entry.prerequisites?.text)
            if (options.length) {
                const qualified = options.filter((a) => ctx.mod[a] >= 2)
                const pool = qualified.length ? qualified : options
                const best = Math.max(...pool.map((a) => ctx.mod[a]))
                const top = pool.filter((a) => ctx.mod[a] === best)
                const choiceKey = `spell-attribute-${slug}`
                used.add(choiceKey)
                const raw = state.choices[choiceKey]
                const picked = raw && 'value' in raw ? pool.find((a) => a === raw.value) : undefined
                if (raw && 'value' in raw && !picked) warnings.push({ code: 'SPELL_ATTRIBUTE_CHOICE', level: 'warn', ref: choiceKey, message: tr(
                    `${cls} (arquétipo): o atributo escolhido (${String(raw.value).toUpperCase()}) já não satisfaz o pré-requisito; a conta usa outro.`,
                    `${cls} (archetype): the chosen attribute (${String(raw.value).toUpperCase()}) no longer meets the prerequisite; the math uses another.`) })
                attribute = picked ?? (ctx.keyAttribute && top.includes(ctx.keyAttribute) ? ctx.keyAttribute : top[0])
                if (pool.length > 1) attributeChoice = { key: choiceKey, options: pool, chosen: picked }
                if (!qualified.length) warnings.push({ code: 'ARCHETYPE_ATTRIBUTE', level: 'warn', ref: pool.length > 1 ? choiceKey : `spells:${key}`, message: tr(
                    `${cls} (arquétipo): nenhum atributo do pré-requisito chega a +2; a conta usa ${attribute.toUpperCase()}.`,
                    `${cls} (archetype): no prerequisite attribute reaches +2; the math uses ${attribute.toUpperCase()}.`) })
            } else {
                attribute = ctx.keyAttribute ?? 'cha'
                warnings.push({ code: 'ARCHETYPE_ATTRIBUTE', level: 'info', ref: 'spells', message: tr(`${cls} (arquétipo): atributo de conjuração assumido como o atributo-chave; confira.`, `${cls} (archetype): spellcasting attribute assumed to be the key attribute; check it.`) })
            }
        }
        const archetype = (entry.feat?.archetype?.[0] ?? entry.name.replace(/ Dedication$/i, '')).toLowerCase()
        const tiers = ['basic', 'expert', 'master'] as const
        const bloodMagic = { basic: 'feat:feat-7241', expert: 'feat:feat-7245', master: 'feat:feat-7246' }
        const perDay = Array.from({ length: 11 }, () => 0)
        perDay[0] = casting.cantrips ?? 0
        let rank: Rank = 1
        for (const tier of tiers) {
            // O nome do patamar nem sempre repete a classe (Basic Prophet Spellcasting, Basic Rivethun Spellcasting): vale o
            // talento "<Patamar> … Spellcasting" do mesmo arquétipo da dedicação.
            const hasTier = bloodrager ? takenIds.has(bloodMagic[tier]) : names.has(`${tier} ${cls.toLowerCase()} spellcasting`)
                || taken.some((t) => (t.entry.feat?.archetype ?? []).some((a) => a.toLowerCase() === archetype)
                    && new RegExp(`^${tier} [a-z' -]+ spellcasting$`, 'i').test(t.entry.name))
            if (!hasTier) continue
            if (tier === 'expert') rank = Math.max(rank, 2) as Rank
            if (tier === 'master') rank = Math.max(rank, 3) as Rank
            for (const [lvl, r] of Object.entries(ctx.table?.[tier] ?? {})) if (Number(lvl) <= ctx.level) perDay[r] = Math.max(perDay[r], 1)
        }
        if (bloodrager && takenIds.has(bloodMagic.master)) {
            for (let r = 1; r < perDay.length; r++) if (perDay[r]) perDay[r]++
        }
        // Cantrip Expansion tomado pelo talento do arquétipo (Basic Thoughtform, Basic Dogma…): numa classe que não conjura, os
        // dois truques são os do arquétipo (Player Core pg. 101). Na que conjura, a conta dela já os soma (`FEAT_SLOTS`).
        if (!ctx.classCasts && taken.some((t) => CANTRIP_EXPANSION.has(t.entry.aon?.id ?? '')
            && taken.some((p) => t.slot.startsWith(`${p.slot}/`) && p.entry.feat?.archetype?.some((a) => a.toLowerCase() === archetype)))) perDay[0] += 2
        // Repertório de arquétipo (Basic Bard Spellcasting, Player Core pg. 216): os truques da dedicação e uma magia por
        // rank em que o arquétipo dá espaço.
        const repertoire = casting.type === 'spontaneous' ? perDay.map((n, r) => (r === 0 ? n : n > 0 ? 1 : 0)) : undefined
        // Arcane Breadth e afins (Player Core pg. 223): +1 em cada rank de espaço, menos os dois mais altos; o Breadth
        // de repertório (Occult, Bloodline, Mysterious) também soma uma magia ao repertório nesses ranks.
        const breadth = taken.find((t) => t.entry.feat?.breadth?.className.toLowerCase() === AS_WIZARD(cls))?.entry.feat?.breadth
            // Apparition Magic (War of Immortals pg. 56): a mesma conta; os espaços só levam magia da aparição (aviso do talento).
            ?? (slug === 'animist' && takenIds.has('feat:feat-7223') ? { className: cls, repertoire: false } : undefined)
        if (breadth) {
            const ranks = perDay.map((n, r) => (r > 0 && n > 0 ? r : 0)).filter(Boolean)
            for (const r of ranks.slice(0, -2)) {
                perDay[r]++
                if (repertoire && breadth.repertoire) repertoire[r]++
            }
        }
        if (slug === 'oracle' && takenIds.has(`feat:${GIFTED_POWER}`)) addGiftedPower(perDay)
        // Uma graduação só em ataque e CD de magia (Player Core pg. 403, Rules ID=2292): vale a maior entre a do arquétipo e a
        // que a classe já dá (Magus Expert Spellcaster, Ranger Expertise…), calculada pela compilação em `spellRank`.
        rank = Math.max(rank, ctx.spellRank ?? 0) as Rank
        // Basic Cleric Spellcasting (Player Core pg. 217): "You can prepare your deity's spells in your spell slots of the
        // appropriate rank from the cleric archetype."
        const fromDeity = slug === 'cleric' && perDay.slice(1).some((n) => n > 0) ? deitySpells(ctx.deitySpells, ctx.spellByName, `spells:${key}`, warnings) : []
        // Basic Psychic Spellcasting (Dark Archive Remastered pg. 48): "a common occult spell, one of the granted spells from your
        // conscious mind, or another spell you've learned". Basic Oracle Spellcasting (Player Core 2 pg. 180): "including the
        // granted spells associated with your mystery", nos ranks em que há espaço (truque não).
        // Animist Dedication e Basic Animist Spellcasting (War of Immortals pg. 56): o truque e as magias da aparição.
        const mind = slug === 'psychic' || slug === 'oracle' || slug === 'animist' ? ctx.subclassFor?.(slot) : undefined
        const fromMind = slug === 'animist' ? (apparitionData(mind)?.spells ?? []).flatMap((id, r) => (perDay[r] > 0 ? [apparitionSpellId(id)] : []))
            : (mind?.grantedSpells ?? []).filter((g) => perDay[g.rank] > 0 && (g.rank > 0 || slug === 'psychic')).map((g) => `spell:${g.spell}`)
        const faceless = slug === 'bard' && takenIds.has(FACELESS_TRICKSTER) ? facelessSpells(perDay) : []
        const taught = slug === 'witch' && !ctx.ownWitch ? taughtByFeats(taken, state.choices) : []
        const prof = ctx.level + 2 * rank
        const caster: Caster = {
            key, name: `Archetype ${cls}`, tradition, type: casting.type, attribute, rank, perDay,
            dc: 10 + prof + ctx.mod[attribute], attack: prof + ctx.mod[attribute],
            spellbook: casting.type === 'prepared' && SPELLBOOK_CLASSES.has(AS_WIZARD(cls)), source: 'Player Core pg. 215',
            ...(attributeChoice ? { attributeChoice } : {}),
            ...(slug === 'summoner' && FEY_EIDOLONS.has(dedicationEidolon(taken)?.entry.id ?? '') && taken.some((t) => INITIAL_ABILITY.has(t.entry.id)) ? { accessTraits: FEY_GIFT } : {}),
            ...(faceless.length || taught.length ? { granted: [...faceless, ...taught] } : {}),
            ...(fromDeity.length ? { accessible: fromDeity } : {}),
            ...(fromMind.length ? { accessible: fromMind, accessFrom: mind!.name } : {}),
            ...(casting.traditions?.length ? { traditionOptions: casting.traditions as Tradition[] } : {}),
            ...(repertoire && !bloodrager ? { known: { kind: 'repertoire' as const, name: tr('Repertório', 'Repertoire'), source: 'Player Core pg. 215', perRank: repertoire } } : {}),
        }
        if (repertoire && !bloodrager) {
            const count = [2, 4, 7].filter((r) => perDay[r] > 0).length
            if (count) {
                caster.signatureCount = count
                resolveSignatures(caster, state, ctx.spells, warnings)
                fixSignatures(caster, ctx.spells)
            }
        }
        out.push(caster)
    }
    return out
}

/** Uma magia inata na ficha: o rank em que sai e quantas vezes por dia (0 = à vontade). */
export interface InnateSpell {
    id: string
    rank: number
    uses: number
}

/** Escolha de uma concessão inata: N magias de uma lista fechada (`options`) ou da lista da tradição (`list`). */
export interface InnateChoice {
    key: string
    label: string
    level: number
    count: number
    options?: string[]
    list?: { tradition: Tradition | null; cantrip?: boolean; rank?: number; maxRank?: number }
    chosen: string[]
    /** A tradição é do jogador ("Choose arcane, divine, or occult"). */
    tradition?: { key: string; options: Tradition[]; chosen?: Tradition }
}

/**
 * Conjuração inata de uma fonte (talento ou herança). Pela regra (Player Core pg. 298): treinado em ataque e CD de magia,
 * especialista no 12º nível; Carisma, salvo o texto dizer outro atributo; truque elevado à metade do nível, o resto no
 * rank que o texto der (sem elevar).
 */
export interface InnateCaster {
    key: string
    name: string
    /** Id da entrada que concede. */
    from: string
    tradition: Tradition | null
    attribute: AttributeKey
    rank: Rank
    dc: number
    attack: number
    spells: InnateSpell[]
    choices: InnateChoice[]
}

export function compileInnate(sources: { entry: RuleEntry; level: number }[], state: BuildState, ctx: {
    level: number
    mod: Record<AttributeKey, number>
    skillRank: (skill: string) => number
    spells: (id: string) => RuleEntry | undefined
    /** Atributo da classe conjuradora (Mythic Magic usa ele; sem classe conjuradora, Carisma). */
    castingAttribute?: AttributeKey | null
    /** Maior proficiência em ataque e CD de magia que o personagem já tem (classe ou arquétipo). */
    spellRank?: Rank
    /** O rank mais alto que os espaços de magia dele alcançam. */
    topRank?: number
    /** A tradição do patrono (`InnateGrant.patron`). */
    patronTradition?: Tradition | null
}, pending: Pending[], warnings: Warning[], used: Set<string>, missing: Set<string>): InnateCaster[] {
    // Player Core pg. 298: as inatas dão treinado em ataque e CD de magia, especialista no 12º. Ataque e CD de magia são
    // uma estatística só, então vale o maior entre esse piso e o grau que a conjuração da classe já deu.
    const rank = Math.max(ctx.level >= 12 ? 2 : 1, ctx.spellRank ?? 0) as Rank
    const out: InnateCaster[] = []
    const seen = new Set<string>()
    for (const { entry, level: at } of sources) {
        const grants = innateGrants(entry)
        if (!grants?.length || seen.has(entry.id)) continue
        seen.add(entry.id)
        // Uma fonte pode dar duas tradições (Undead Hunter: divina e arcana): um conjurador por tradição.
        const byTradition = new Map<string, InnateCaster>()
        grants.forEach((grant, g) => {
            if (grant.minLevel !== undefined && ctx.level < grant.minLevel) return
            if (grant.unless && sources.some((s) => s.entry.aon?.id === grant.unless)) return
            const base = `${entry.id}:${g}`
            // Tradição: a do texto, a da lista, ou a escolhida pelo jogador.
            let tradition = (grant.tradition ?? grant.list?.tradition ?? (grant.patron ? ctx.patronTradition : null) ?? null) as Tradition | null
            let traditionChoice: InnateChoice['tradition']
            const options = (grant.list?.traditions ?? []).filter((t): t is Tradition => (TRADITIONS as string[]).includes(t)
                && (!grant.traditionRank || ctx.skillRank(TRADITION_SKILL[t as Tradition]) >= grant.traditionRank))
            if (!tradition && options.length) {
                const key = `innate-tradition:${grant.sameTradition ? `${entry.id}:0` : base}`
                used.add(key)
                const raw = state.choices[key]
                const chosen = raw && 'value' in raw && (options as string[]).includes(raw.value) ? raw.value as Tradition
                    // Uma perícia só no rank pedido: não há o que escolher.
                    : grant.traditionRank && options.length === 1 ? options[0] : undefined
                tradition = chosen ?? null
                if (!grant.sameTradition) traditionChoice = { key, options, chosen }
                if (!chosen && !grant.sameTradition) pending.push({ key, label: tr(`${entry.name}: tradição da magia inata`, `${entry.name}: innate spell tradition`), level: at, missing: 1 })
            }
            // Mythic Magic (War of Immortals pg. 83): proficiência mítica, nível + 10.
            const attribute = grant.attribute ?? (grant.mythic ? ctx.castingAttribute ?? 'cha' : 'cha')
            const tKey = `${tradition ?? '-'}:${attribute}${grant.mythic ? ':mythic' : ''}`
            let caster = byTradition.get(tKey)
            if (!caster) {
                const prof = grant.mythic ? ctx.level + 10 : ctx.level + 2 * rank
                caster = {
                    key: `innate:${entry.id}${byTradition.size ? `:${byTradition.size}` : ''}`, name: entry.name, from: entry.id, tradition, attribute, rank,
                    dc: 10 + prof + ctx.mod[attribute], attack: prof + ctx.mod[attribute], spells: [], choices: [],
                }
                byTradition.set(tKey, caster)
                out.push(caster)
            }
            // As magias: fixas, N entre as citadas, ou N da lista da tradição.
            let ids: string[] = []
            const count = grant.choose ?? (grant.spells?.length ? 0 : 1)
            if (grant.spells?.length && !grant.choose) {
                ids = grant.spells.map((s) => `spell:${s}`)
                // Sem magia a escolher, a tradição ainda se escolhe: a tela a lê de `choices`.
                if (traditionChoice) caster.choices.push({ key: `innate:${base}`, label: entry.name, level: at, count: 0, options: ids, chosen: [], tradition: traditionChoice })
            }
            else {
                const chosen: string[] = []
                for (let n = 0; n < count; n++) {
                    const key = `innate:${base}:${n}`
                    used.add(key)
                    const raw = state.choices[key]
                    if (raw && 'id' in raw) chosen.push(raw.id)
                }
                const choice: InnateChoice = {
                    key: `innate:${base}`, label: entry.name, level: at, count, chosen, tradition: traditionChoice,
                    ...(grant.spells?.length ? { options: grant.spells.map((s) => `spell:${s}`) } : { list: { tradition, cantrip: grant.list?.cantrip, rank: grant.list?.rank, maxRank: grant.list?.maxRank } }),
                }
                caster.choices.push(choice)
                if (chosen.length < count) pending.push({ key: choice.key, label: tr(`${entry.name}: magia inata`, `${entry.name}: innate spell`), level: at, missing: count - chosen.length })
                for (const id of chosen) {
                    const spell = ctx.spells(id)
                    if (!spell) continue
                    if (choice.options && !choice.options.some((o) => ctx.spells(o)?.id === spell.id)) {
                        warnings.push({ code: 'INNATE_CHOICE', level: 'warn', ref: choice.key, message: tr(`${spell.name} não está entre as opções de ${entry.name}.`, `${spell.name} is not one of ${entry.name}'s options.`) })
                    }
                    if (choice.list) {
                        const cantrip = spell.spell?.cantrip ?? false
                        const wrongKind = choice.list.cantrip ? !cantrip : cantrip
                        const base = spell.spell?.rank ?? spell.level ?? 0
                        const wrongRank = (choice.list.rank !== undefined && base !== choice.list.rank) || (choice.list.maxRank !== undefined && base > choice.list.maxRank)
                        const wrongList = tradition && !(spell.spell?.traditions ?? []).some((t) => t.toLowerCase() === tradition)
                        if (wrongKind || wrongRank || wrongList) {
                            warnings.push({ code: 'INNATE_CHOICE', level: 'warn', ref: choice.key, message: tr(
                                `${spell.name} não cabe em ${entry.name} (${choice.list.cantrip ? 'um truque' : choice.list.rank ? `uma magia de rank ${choice.list.rank}` : choice.list.maxRank ? `uma magia de rank até ${choice.list.maxRank}` : 'uma magia'}${tradition ? ` da lista ${tradition}` : ''}).`,
                                `${spell.name} doesn't fit ${entry.name} (${choice.list.cantrip ? 'a cantrip' : choice.list.rank ? `a rank ${choice.list.rank} spell` : choice.list.maxRank ? `a spell of rank ${choice.list.maxRank} or lower` : 'a spell'}${tradition ? ` from the ${tradition} list` : ''}).`) })
                        }
                    }
                }
                ids = chosen
            }
            for (const id of ids) {
                const spell = ctx.spells(id)
                if (!spell) { missing.add(id); continue }
                const cantrip = spell.spell?.cantrip ?? false
                // Rank: o do texto; sem ele, truque na metade do nível e o resto no rank base. Elevações por nível ou perícia.
                let r = grant.rank ?? (cantrip || grant.mythic || grant.halfLevel ? Math.ceil(ctx.level / 2) : spell.spell?.rank ?? spell.level ?? 1)
                for (const h of grant.heighten ?? []) {
                    if (h.level !== undefined && ctx.level >= h.level) r = Math.max(r, h.rank)
                    if (h.skill && h.skillRank !== undefined && ctx.skillRank(h.skill) >= h.skillRank) r = Math.max(r, h.rank)
                }
                if (grant.slotOffset !== undefined) r = Math.max(r, (ctx.topRank ?? 0) + grant.slotOffset)
                caster.spells.push({ id: spell.id, rank: r, uses: grant.uses })
            }
        })
    }
    return out
}
