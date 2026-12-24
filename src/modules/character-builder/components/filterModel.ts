import { locale, tr } from '../../../i18n'
import type { RuleEntry } from '../rules/types'
import type { PrereqResult } from '../engine/prereqs'

// Filtros avançados do seletor do Criador: o que a lista tem (facetas) e o que a pessoa marcou. Puro, sem React.

export type ActionKey = '1' | '2' | '3' | 'reaction' | 'free' | 'none'
export type Edition = 'remaster' | 'legacy' | 'homebrew'
export type Eligible = 'all' | 'ok' | 'maybe'
export type SortKey = 'name' | 'level' | 'price' | 'bulk' | 'rarity' | 'added'
/** Critério e sentido. Quem não tem o valor (item sem preço) fica no fim nos dois sentidos. */
export interface SortBy<K extends SortKey = SortKey> { key: K; dir: 'asc' | 'desc' }
export type BulkKey = 'none' | 'L' | '1' | '2' | '3+'

export interface PickerFilterState {
    minLevel: number | null
    maxLevel: number | null
    /** Magias: os ranks marcados (0 = truque), qualquer um deles. */
    ranks: number[]
    rarities: string[]
    actions: ActionKey[]
    traits: string[]
    editions: Edition[]
    eligible: Eligible
    traditions: string[]
    cantrip: 'all' | 'only' | 'none'
    categories: string[]
    minPrice: number | null
    maxPrice: number | null
    bulks: BulkKey[]
    /** Id do livro; '' = qualquer um. */
    source: string
    /** Com vários traços marcados: a entrada tem todos ou pelo menos um. */
    traitMode: 'all' | 'any'
    noTraits: string[]
    sort: SortBy
}

export const EMPTY_FILTERS: PickerFilterState = {
    minLevel: null, maxLevel: null, ranks: [], rarities: [], actions: [], traits: [], editions: [], eligible: 'all',
    traditions: [], cantrip: 'all', categories: [], minPrice: null, maxPrice: null, bulks: [],
    source: '', traitMode: 'all', noTraits: [], sort: { key: 'name', dir: 'asc' },
}

export const RARITY_KEYS = ['common', 'uncommon', 'rare', 'unique'] as const
export const ACTION_KEYS: ActionKey[] = ['1', '2', '3', 'reaction', 'free', 'none']
export const TRADITION_KEYS = ['arcane', 'divine', 'occult', 'primal'] as const

export const ACTION_LABEL: Record<ActionKey, string> = {
    '1': '◆', '2': '◆◆', '3': '◆◆◆', reaction: tr('↺ reação', '↺ reaction'), free: tr('◇ livre', '◇ free'), none: tr('sem ação', 'no action'),
}
export const EDITION_LABEL: Record<Edition, string> = { remaster: tr('Remaster', 'Remaster'), legacy: tr('Legado', 'Legacy'), homebrew: tr('Da mesa', 'Homebrew') }
export const SORT_LABEL: Record<SortKey, string> = {
    name: tr('Nome', 'Name'), level: tr('Nível', 'Level'), price: tr('Preço', 'Price'), bulk: tr('Volume', 'Bulk'), rarity: tr('Raridade', 'Rarity'),
    added: tr('Ordem de entrada', 'Order added'),
}
export const directionText = ({ key, dir }: SortBy) => key === 'name' ? (dir === 'asc' ? 'A–Z' : 'Z–A') : dir === 'asc' ? tr('Crescente', 'Ascending') : tr('Decrescente', 'Descending')
export const RARITY_LABEL: Record<string, string> = { common: tr('Comum', 'Common'), uncommon: tr('Incomum', 'Uncommon'), rare: tr('Raro', 'Rare'), unique: tr('Único', 'Unique') }
export const BULK_KEYS: BulkKey[] = ['none', 'L', '1', '2', '3+']
export const BULK_LABEL: Record<BulkKey, string> = { none: '—', L: tr('L (leve)', 'L (light)'), '1': '1', '2': '2', '3+': '3+' }

const RARITY_WORDS = new Set(['common', 'uncommon', 'rare', 'unique'])

/** Nível da entrada (magia: o rank; truque, 0). */
export const levelOf = (e: RuleEntry): number => e.spell?.cantrip ? 0 : e.level ?? e.spell?.rank ?? 0
const rarityOf = (e: RuleEntry) => (e.rarity ?? 'common').toLowerCase()
const actionOf = (e: RuleEntry): ActionKey => (e.actions ?? 'none') as ActionKey
const editionOf = (e: RuleEntry): Edition => (e.homebrew ? 'homebrew' : e.remaster ? 'remaster' : 'legacy')
const traitsOf = (e: RuleEntry) => (e.traits ?? []).filter((t) => !RARITY_WORDS.has(t.toLowerCase()))
const bulkOf = (e: RuleEntry): BulkKey => {
    const b = e.item?.bulk
    return b === 'L' ? 'L' : !b ? 'none' : b >= 3 ? '3+' : b >= 2 ? '2' : '1'
}
const categoryOf = (e: RuleEntry) => e.item?.category?.trim() || ''

/** O que a lista oferece: só aparece no painel o filtro que separa alguma coisa. */
export interface Facets {
    minLevel: number
    maxLevel: number
    rarities: string[]
    actions: ActionKey[]
    traits: { name: string; count: number }[]
    editions: Edition[]
    spells: boolean
    traditions: string[]
    categories: string[]
    prices: boolean
    bulks: BulkKey[]
    sources: string[]
    /** Quantas entradas cada valor deixa na lista, com os outros filtros ligados. Ausente: a tela não mostra números. */
    counts?: Record<'rarities' | 'actions' | 'editions' | 'bulks' | 'source', Map<string, number>>
}

/**
 * `list` = as entradas ANTES dos filtros avançados: tirada da lista já filtrada, marcar "Raro" apagava as outras raridades.
 * Com `filters`, cada número conta o que aparece ao clicar (os outros filtros valem, o do próprio grupo não).
 */
export function facetsOf(list: RuleEntry[], filters?: PickerFilterState): Facets {
    const levels = list.map(levelOf)
    const traitCount = new Map<string, number>()
    const without = (patch: Partial<PickerFilterState>) => (filters ? list.filter((e) => passes(e, { ...filters, ...patch })) : list)
    for (const e of without(filters?.traitMode === 'any' ? { traits: [] } : {})) for (const t of traitsOf(e)) traitCount.set(t, (traitCount.get(t) ?? 0) + 1)
    const tally = (patch: Partial<PickerFilterState>, key: (e: RuleEntry) => string) => {
        const map = new Map<string, number>()
        for (const e of without(patch)) map.set(key(e), (map.get(key(e)) ?? 0) + 1)
        return map
    }
    const set = <T,>(f: (e: RuleEntry) => T) => [...new Set(list.map(f))]
    const spells = list.some((e) => e.type === 'spell')
    return {
        minLevel: levels.length ? Math.min(...levels) : 0,
        maxLevel: levels.length ? Math.max(...levels) : 0,
        rarities: RARITY_KEYS.filter((r) => list.some((e) => rarityOf(e) === r)),
        actions: ACTION_KEYS.filter((a) => list.some((e) => actionOf(e) === a)),
        traits: [...traitCount].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count || a.name.localeCompare(b.name)),
        editions: (['remaster', 'legacy', 'homebrew'] as Edition[]).filter((ed) => set(editionOf).includes(ed)),
        spells,
        traditions: spells ? TRADITION_KEYS.filter((t) => list.some((e) => (e.spell?.traditions ?? []).some((x) => x.toLowerCase() === t))) : [],
        categories: set(categoryOf).filter(Boolean).sort(),
        prices: list.some((e) => (e.item?.price?.gp ?? 0) > 0),
        bulks: list.some((e) => e.item) ? BULK_KEYS.filter((b) => list.some((e) => bulkOf(e) === b)) : [],
        sources: set((e) => e.source?.id ?? '').filter(Boolean),
        ...(filters ? { counts: {
            rarities: tally({ rarities: [] }, rarityOf), actions: tally({ actions: [] }, actionOf), editions: tally({ editions: [] }, editionOf),
            bulks: tally({ bulks: [] }, bulkOf), source: tally({ source: '' }, (e) => e.source?.id ?? ''),
        } } : {}),
    }
}

/** Quantos filtros estão ligados (a ordenação não conta). */
export function activeCount(f: PickerFilterState): number {
    return [f.minLevel !== null || f.maxLevel !== null, f.ranks.length, f.rarities.length, f.actions.length, f.traits.length, f.editions.length,
        f.eligible !== 'all', f.traditions.length, f.cantrip !== 'all', f.categories.length,
        f.minPrice !== null || f.maxPrice !== null, f.bulks.length, f.source, f.noTraits.length].filter(Boolean).length
}

/** A entrada passa nos filtros? `eligibility` = o resultado dos pré-requisitos, quando a lista avalia. */
export function passes(e: RuleEntry, f: PickerFilterState, eligibility?: PrereqResult): boolean {
    const lvl = levelOf(e)
    if (f.minLevel !== null && lvl < f.minLevel) return false
    if (f.maxLevel !== null && lvl > f.maxLevel) return false
    if (f.ranks.length && !f.ranks.includes(lvl)) return false
    if (f.rarities.length && !f.rarities.includes(rarityOf(e))) return false
    if (f.actions.length && !f.actions.includes(actionOf(e))) return false
    if (f.traits.length) {
        const have = new Set(traitsOf(e).map((t) => t.toLowerCase()))
        if (!f.traits[f.traitMode === 'any' ? 'some' : 'every']((t) => have.has(t.toLowerCase()))) return false
    }
    if (f.editions.length && !f.editions.includes(editionOf(e))) return false
    if (f.eligible === 'ok' && eligibility && eligibility !== 'ok') return false
    if (f.eligible === 'maybe' && eligibility === 'fail') return false
    if (f.traditions.length && !(e.spell?.traditions ?? []).some((t) => f.traditions.includes(t.toLowerCase()))) return false
    if (f.cantrip === 'only' && !e.spell?.cantrip) return false
    if (f.cantrip === 'none' && e.spell?.cantrip) return false
    if (f.categories.length && !f.categories.includes(categoryOf(e))) return false
    if (f.noTraits.length && traitsOf(e).some((t) => f.noTraits.some((x) => x.toLowerCase() === t.toLowerCase()))) return false
    // Sem preço não é "de graça": fora da faixa.
    const price = e.item?.price?.gp
    if (f.minPrice !== null && (price === undefined || price < f.minPrice)) return false
    if (f.maxPrice !== null && (price === undefined || price > f.maxPrice)) return false
    if (f.bulks.length && !f.bulks.includes(bulkOf(e))) return false
    if (f.source && e.source?.id !== f.source) return false
    return true
}

const bulkValue = (b: number | 'L' | undefined) => (b === 'L' ? 0.1 : b ?? 0)
const VALUE: Record<Exclude<SortKey, 'name' | 'added'>, (e: RuleEntry) => number | undefined> = {
    level: levelOf, price: (e) => e.item?.price?.gp, bulk: (e) => bulkValue(e.item?.bulk),
    rarity: (e) => RARITY_KEYS.indexOf(rarityOf(e) as (typeof RARITY_KEYS)[number]),
}

/** Compara dois valores no sentido pedido; o que falta vai para o fim nos dois sentidos. */
export function compareValues(a: number | undefined, b: number | undefined, dir: 'asc' | 'desc'): number {
    if (a === undefined || b === undefined) return a === b ? 0 : a === undefined ? 1 : -1
    return dir === 'asc' ? a - b : b - a
}

/** Empate cai no nome, sempre de A a Z. */
export function compareBy(sort: SortBy, name: (e: RuleEntry) => string = (e) => e.name): (a: RuleEntry, b: RuleEntry) => number {
    const byName = (a: RuleEntry, b: RuleEntry) => name(a).localeCompare(name(b), locale)
    if (sort.key === 'added') return () => 0
    if (sort.key === 'name') return sort.dir === 'asc' ? byName : (a, b) => byName(b, a)
    const value = VALUE[sort.key]
    return (a, b) => compareValues(value(a), value(b), sort.dir) || byName(a, b)
}

export const fold = (s: string) => s.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '')
/** Busca por palavras, em qualquer ordem e sem acento: "potion healing" acha "Healing Potion". */
export function matchesSearch(names: (string | undefined)[], query: string): boolean {
    const words = fold(query).split(/\s+/).filter(Boolean)
    return !words.length || names.some((n) => { const text = fold(n ?? ''); return words.every((w) => text.includes(w)) })
}

export interface ActiveFilter { key: string; label: string; patch: Partial<PickerFilterState> }

/** Os filtros ligados, um por etiqueta, com a mudança que tira cada um. */
export function activeFilters(f: PickerFilterState, text: { trait: (t: string) => string; source: (id: string) => string }): ActiveFilter[] {
    const range = (what: string, min: number | null, max: number | null, unit = '') => `${what} ${min !== null && max !== null ? `${min}–${max}` : min !== null ? `≥ ${min}` : `≤ ${max}`}${unit}`
    const each = <K extends 'rarities' | 'actions' | 'editions' | 'bulks' | 'traits' | 'noTraits'>(field: K, label: (v: string) => string): ActiveFilter[] =>
        (f[field] as string[]).map((v) => ({ key: `${field}:${v}`, label: label(v), patch: { [field]: (f[field] as string[]).filter((x) => x !== v) } }))
    return [
        ...(f.minLevel !== null || f.maxLevel !== null ? [{ key: 'level', label: range(tr('Nível', 'Level'), f.minLevel, f.maxLevel), patch: { minLevel: null, maxLevel: null } }] : []),
        ...(f.minPrice !== null || f.maxPrice !== null ? [{ key: 'price', label: range(tr('Preço', 'Price'), f.minPrice, f.maxPrice, tr(' po', ' gp')), patch: { minPrice: null, maxPrice: null } }] : []),
        ...each('rarities', (v) => RARITY_LABEL[v] ?? v),
        ...each('bulks', (v) => `${tr('Volume', 'Bulk')} ${BULK_LABEL[v as BulkKey]}`),
        ...each('actions', (v) => ACTION_LABEL[v as ActionKey]),
        ...each('editions', (v) => EDITION_LABEL[v as Edition]),
        ...(f.source ? [{ key: 'source', label: text.source(f.source), patch: { source: '' } }] : []),
        ...each('traits', text.trait),
        ...each('noTraits', (v) => tr(`sem ${text.trait(v)}`, `not ${text.trait(v)}`)),
    ]
}
