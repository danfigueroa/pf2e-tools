import { locale, tr } from '../../../i18n'
import type { RuleEntry } from '../rules/types'
import { itemCategoryLabel } from './itemText'

// Abas, natureza e facetas do catálogo da mochila, só a partir dos dados da AON (`item.category`, `subcategory`, `usage`,
// traços e os números da base). Puro, sem React: o `check-builder` roda estas funções no Node.

export type TabKey = 'all' | 'weapons' | 'armor' | 'shields' | 'runes' | 'worn' | 'held' | 'staves' | 'consumables' | 'materials' | 'gear' | 'relics'
export type Nature = 'mundane' | 'alchemical' | 'magical'

export const CATALOG_TABS: { key: TabKey; label: string }[] = [
    { key: 'all', label: tr('Tudo', 'All') },
    { key: 'weapons', label: tr('Armas', 'Weapons') },
    { key: 'armor', label: tr('Armaduras', 'Armor') },
    { key: 'shields', label: tr('Escudos', 'Shields') },
    { key: 'consumables', label: tr('Consumíveis', 'Consumables') },
    { key: 'worn', label: tr('Vestíveis', 'Worn items') },
    { key: 'held', label: tr('Empunhados', 'Held items') },
    { key: 'staves', label: tr('Cajados e varinhas', 'Staves and wands') },
    { key: 'runes', label: tr('Runas', 'Runes') },
    { key: 'materials', label: tr('Materiais', 'Materials') },
    { key: 'gear', label: tr('Equipamento', 'Gear') },
    { key: 'relics', label: tr('Relíquias', 'Relics') },
]

export const NATURE_LABEL: Record<Nature, string> = {
    mundane: tr('Mundanos', 'Mundane'), alchemical: tr('Alquímicos', 'Alchemical'), magical: tr('Mágicos', 'Magical'),
}
export const NATURES: Nature[] = ['mundane', 'alchemical', 'magical']

// Toda categoria de item da AON tem uma aba; a desconhecida (nova na AON, conteúdo da mesa) cai em Equipamento.
const TAB_OF: Record<string, TabKey> = {
    'weapons': 'weapons', 'armor': 'armor', 'shields': 'shields', 'runes': 'runes',
    'worn items': 'worn', 'tattoos': 'worn', 'grafts': 'worn', 'apex items': 'worn', 'shrouds': 'worn',
    'held items': 'held', 'spellhearts': 'held', 'grimoires': 'held', 'banners': 'held', 'assistive items': 'held',
    'staves': 'staves', 'wands': 'staves',
    'consumables': 'consumables', 'alchemical items': 'consumables', 'snares': 'consumables',
    'materials': 'materials', 'relics': 'relics',
}

const cat = (e: RuleEntry) => (e.item?.category ?? '').trim()
const sub = (e: RuleEntry) => (e.item?.subcategory ?? '').trim()
const hasTrait = (e: RuleEntry, re: RegExp) => (e.traits ?? []).some((t) => re.test(t))

export function tabOf(e: RuleEntry): TabKey {
    const known = TAB_OF[cat(e).toLowerCase()]
    if (known) return known
    if (e.item?.weapon) return 'weapons'
    if (e.item?.armor) return 'armor'
    if (e.item?.shield) return 'shields'
    return 'gear'
}

/** Mágico (traço Magical ou de tradição, ou subcategoria "magic"), alquímico (traço ou categoria) ou mundano. */
export function natureOf(e: RuleEntry): Nature {
    if (/\bmagic\b/i.test(sub(e)) || hasTrait(e, /^(magical|arcane|divine|occult|primal)$/i)) return 'magical'
    if (hasTrait(e, /^alchemical$/i) || /^alchemical/i.test(cat(e))) return 'alchemical'
    return 'mundane'
}

// ── Base: arma e armadura específicas não trazem números; a AON aponta a base por `baseItem`.

export type BaseIndex = Map<string, RuleEntry[]>

export function baseIndex(entries: RuleEntry[]): BaseIndex {
    const map: BaseIndex = new Map()
    for (const e of entries) {
        if (!e.item?.weapon && !e.item?.armor && !e.item?.shield) continue
        const key = e.name.toLowerCase()
        map.set(key, [...(map.get(key) ?? []), e])
    }
    return map
}

/** A própria entrada, se tem os números; senão, todas as bases que a AON lista. */
export function basesOf(e: RuleEntry, index: BaseIndex): RuleEntry[] {
    if (e.item?.weapon || e.item?.armor || e.item?.shield) return [e]
    return [e.item?.baseItem ?? []].flat().flatMap((name) => index.get(name.toLowerCase()) ?? [])
}

// ── Facetas

export interface FacetDef {
    key: string
    label: string
    /** Ordem fixa dos valores conhecidos; os outros vêm depois, pelo rótulo. */
    order?: string[]
    valueLabel: (v: string) => string
}

export interface ItemProfile {
    tab: TabKey
    nature: Nature
    facets: Record<string, string[]>
}

const fromMap = (labels: Record<string, string>) => (v: string) => labels[v] ?? itemCategoryLabel(v) ?? v
const aonLabel = (v: string) => itemCategoryLabel(v) ?? v

const ARMOR_CATEGORY: Record<string, string> = {
    unarmored: tr('Sem armadura', 'Unarmored'), light: tr('Leve', 'Light'), medium: tr('Média', 'Medium'), heavy: tr('Pesada', 'Heavy'),
}
const WEAPON_KIND: Record<string, string> = {
    base: tr('Base', 'Base'), basic: tr('Mágica básica', 'Basic magic'), specific: tr('Mágica específica', 'Specific magic'),
    precious: tr('Material precioso', 'Precious material'), beast: tr('Arma de fera', 'Beast gun'), other: tr('Outras', 'Other'),
}
const ARMOR_KIND: Record<string, string> = {
    base: WEAPON_KIND.base, basic: WEAPON_KIND.basic, specific: WEAPON_KIND.specific, precious: WEAPON_KIND.precious, other: WEAPON_KIND.other,
}
const SHIELD_KIND: Record<string, string> = {
    base: tr('Base', 'Base'), specific: tr('Específico', 'Specific'), precious: tr('Material precioso', 'Precious material'), other: tr('Outros', 'Other'),
}
const PROFICIENCY: Record<string, string> = {
    simple: tr('Simples', 'Simple'), martial: tr('Marcial', 'Martial'), advanced: tr('Avançada', 'Advanced'),
    unarmed: tr('Desarmado', 'Unarmed'), ammunition: tr('Munição', 'Ammunition'),
}
const REACH: Record<string, string> = { melee: tr('Corpo a corpo', 'Melee'), ranged: tr('À distância', 'Ranged'), thrown: tr('Arremesso', 'Thrown') }
const HANDS: Record<string, string> = { '1': tr('1 mão', '1 hand'), '2': tr('2 mãos', '2 hands'), '1+': tr('1+ mãos', '1+ hands') }
const DAMAGE: Record<string, string> = { bludgeoning: tr('Concussão', 'Bludgeoning'), piercing: tr('Perfuração', 'Piercing'), slashing: tr('Corte', 'Slashing') }
export const WEAPON_GROUPS: Record<string, string> = {
    axe: tr('Machados', 'Axes'), bomb: tr('Bombas', 'Bombs'), bow: tr('Arcos', 'Bows'), brawling: tr('Briga', 'Brawling'),
    club: tr('Clavas', 'Clubs'), crossbow: tr('Bestas', 'Crossbows'), dart: tr('Dardos', 'Darts'), firearm: tr('Armas de fogo', 'Firearms'),
    flail: tr('Manguais', 'Flails'), hammer: tr('Martelos', 'Hammers'), knife: tr('Facas', 'Knives'), pick: tr('Picaretas', 'Picks'),
    polearm: tr('Armas de haste', 'Polearms'), shield: tr('Escudos', 'Shields'), sling: tr('Fundas', 'Slings'),
    spear: tr('Lanças', 'Spears'), sword: tr('Espadas', 'Swords'),
}
const RUNE_FOR: Record<string, string> = {
    weapon: tr('Arma', 'Weapon'), armor: tr('Armadura', 'Armor'), shield: tr('Escudo', 'Shield'), accessory: tr('Acessório', 'Accessory'),
    'clan-dagger': tr('Adaga de clã', 'Clan dagger'),
}
const RUNE_KIND: Record<string, string> = { fundamental: tr('Fundamental', 'Fundamental'), property: tr('Propriedade', 'Property') }
const WORN_SLOT: Record<string, string> = {
    head: tr('Cabeça', 'Head'), eyes: tr('Olhos', 'Eyes'), mask: tr('Máscara', 'Mask'), neck: tr('Pescoço', 'Neck'),
    cloak: tr('Capa', 'Cloak'), clothing: tr('Roupa', 'Clothing'), belt: tr('Cinto', 'Belt'), arms: tr('Braços', 'Arms'),
    hands: tr('Mãos', 'Hands'), feet: tr('Pés', 'Feet'), backpack: tr('Mochila', 'Backpack'), mount: tr('Montaria', 'Mount'),
    tattoo: tr('Tatuagem', 'Tattoo'), implant: tr('Implante', 'Implant'), other: tr('Outro', 'Other'),
}
const HELD_USE: Record<string, string> = {
    '1': tr('1 mão', '1 hand'), '2': tr('2 mãos', '2 hands'), affixed: tr('Afixado', 'Affixed'), worn: tr('Vestido', 'Worn'),
}

const DIE: Record<string, string> = Object.fromEntries(['d4', 'd6', 'd8', 'd10', 'd12'].map((d) => [d, d]))
/** Como o veneno expõe o alvo (GM Core pg. 248): contato e ferimento vão na arma. */
const EXPOSURE: Record<string, string> = {
    contact: tr('Contato', 'Contact'), injury: tr('Ferimento', 'Injury'), ingested: tr('Ingestão', 'Ingested'), inhaled: tr('Inalação', 'Inhaled'),
}

const kindLabel = tr('Tipo', 'Type')

export const FACETS: Record<TabKey, FacetDef[]> = {
    all: [],
    weapons: [
        { key: 'kind', label: kindLabel, order: Object.keys(WEAPON_KIND), valueLabel: fromMap(WEAPON_KIND) },
        { key: 'proficiency', label: tr('Proficiência', 'Proficiency'), order: Object.keys(PROFICIENCY), valueLabel: fromMap(PROFICIENCY) },
        { key: 'reach', label: tr('Alcance', 'Reach'), order: Object.keys(REACH), valueLabel: fromMap(REACH) },
        { key: 'hands', label: tr('Mãos', 'Hands'), order: Object.keys(HANDS), valueLabel: fromMap(HANDS) },
        { key: 'damage', label: tr('Dano', 'Damage'), order: Object.keys(DAMAGE), valueLabel: fromMap(DAMAGE) },
        { key: 'die', label: tr('Dado', 'Die'), order: Object.keys(DIE), valueLabel: fromMap(DIE) },
        { key: 'group', label: tr('Grupo', 'Group'), valueLabel: (v) => WEAPON_GROUPS[v] ?? v },
    ],
    armor: [
        { key: 'category', label: tr('Categoria', 'Category'), order: Object.keys(ARMOR_CATEGORY), valueLabel: fromMap(ARMOR_CATEGORY) },
        { key: 'kind', label: kindLabel, order: Object.keys(ARMOR_KIND), valueLabel: fromMap(ARMOR_KIND) },
    ],
    shields: [{ key: 'kind', label: kindLabel, order: Object.keys(SHIELD_KIND), valueLabel: fromMap(SHIELD_KIND) }],
    runes: [
        { key: 'for', label: tr('Para', 'For'), order: Object.keys(RUNE_FOR), valueLabel: fromMap(RUNE_FOR) },
        { key: 'kind', label: kindLabel, order: Object.keys(RUNE_KIND), valueLabel: fromMap(RUNE_KIND) },
    ],
    consumables: [
        { key: 'kind', label: kindLabel, valueLabel: aonLabel },
        { key: 'exposure', label: tr('Veneno', 'Poison'), order: Object.keys(EXPOSURE), valueLabel: fromMap(EXPOSURE) },
    ],
    worn: [
        { key: 'kind', label: kindLabel, valueLabel: aonLabel },
        { key: 'slot', label: tr('Espaço', 'Slot'), order: Object.keys(WORN_SLOT), valueLabel: fromMap(WORN_SLOT) },
    ],
    held: [
        { key: 'kind', label: kindLabel, valueLabel: aonLabel },
        { key: 'use', label: tr('Uso', 'Usage'), order: Object.keys(HELD_USE), valueLabel: fromMap(HELD_USE) },
    ],
    staves: [{ key: 'kind', label: kindLabel, valueLabel: aonLabel }],
    materials: [],
    gear: [{ key: 'kind', label: kindLabel, valueLabel: aonLabel }],
    relics: [],
}

const uniq = (list: string[]) => [...new Set(list.filter(Boolean))]

/** "Base Weapons" → base; "Specific Magic Armor" → specific… Sem subcategoria: base se tiver os números. */
function gearKind(e: RuleEntry): string {
    const s = sub(e).toLowerCase()
    if (s.startsWith('base ')) return 'base'
    if (s.startsWith('basic magic')) return 'basic'
    if (s.startsWith('specific')) return 'specific'
    if (s.startsWith('precious material')) return 'precious'
    if (s.startsWith('beast gun')) return 'beast'
    return e.item?.weapon || e.item?.armor || e.item?.shield ? 'base' : 'other'
}

function weaponFacets(e: RuleEntry, bases: RuleEntry[]): Record<string, string[]> {
    const w = bases.map((b) => b.item!.weapon).filter((x) => !!x)
    const hands = bases.map((b) => b.item?.hands ?? '').concat(e.item?.hands ?? '')
    return {
        kind: [gearKind(e)],
        proficiency: uniq(w.map((x) => (x.category ?? '').toLowerCase())),
        reach: uniq(w.flatMap((x) => {
            const thrown = (x.traitsRaw ?? []).some((t) => /^thrown/i.test(t))
            return x.range && !thrown ? ['ranged'] : thrown ? ['melee', 'thrown'] : x.category?.toLowerCase() === 'ammunition' ? [] : ['melee']
        })),
        hands: uniq(hands.flatMap((h) => (h === '1 or 2' ? ['1', '2'] : ['1', '2', '1+'].includes(h) ? [h] : []))),
        damage: uniq(w.flatMap((x) => Object.keys(DAMAGE).filter((d) => (x.damageType ?? '').toLowerCase().startsWith(d)))),
        die: uniq(w.map((x) => /d\d+/.exec(x.die ?? '')?.[0] ?? '')),
        group: uniq(w.map((x) => (x.group ?? '').toLowerCase())),
    }
}

function wornSlots(usage: string): string[] {
    const u = usage.toLowerCase()
    if (u.includes('tattoo')) return ['tattoo']
    if (u.includes('implant')) return ['implant']
    const found = ([
        ['head', /headwear|circlet|\bhead\b|\bhat\b|crown|helm/], ['eyes', /eyepiece|goggles|lenses/], ['mask', /\bmask/],
        ['neck', /collar|necklace|amulet/], ['cloak', /cloak|cape/], ['clothing', /garment|clothing|robe/], ['belt', /\bbelt/],
        ['arms', /bracers|armbands?|bracelet|wrist/], ['hands', /gloves|gauntlets|\brings?\b/], ['feet', /\bshoes|boots/],
        ['backpack', /backpack/], ['mount', /barding|saddle|horseshoes/],
    ] as [string, RegExp][]).filter(([, re]) => re.test(u)).map(([k]) => k)
    return found.length ? found : u.startsWith('worn') || u.includes(' worn') ? ['other'] : []
}

function heldUses(usage: string): string[] {
    const u = usage.toLowerCase()
    return uniq([
        /held in 1 hand/.test(u) ? '1' : '', /held in 2 hand/.test(u) ? '2' : '', /affixed/.test(u) ? 'affixed' : '', /^worn/.test(u) ? 'worn' : '',
    ])
}

/** Aba, natureza e o valor de cada faceta da aba. Faceta vazia = não se aplica, e o item não casa com nenhum valor dela. */
export function itemProfile(e: RuleEntry, index: BaseIndex): ItemProfile {
    const tab = tabOf(e)
    const nature = natureOf(e)
    const s = sub(e)
    let facets: Record<string, string[]> = {}
    if (tab === 'weapons') facets = weaponFacets(e, basesOf(e, index).filter((b) => b.item?.weapon))
    else if (tab === 'armor') {
        // Material precioso e "Magic Armor" não dizem a categoria: ficam fora de Leve/Média/Pesada em vez de supor.
        const cats = basesOf(e, index).map((b) => (b.item?.armor?.category ?? '').toLowerCase())
        facets = { category: uniq(cats), kind: [gearKind(e)] }
    } else if (tab === 'shields') facets = { kind: [gearKind(e)] }
    else if (tab === 'runes') {
        const l = s.toLowerCase()
        // A AON lista Reinforcing em Shield Runes; a tabela de runas fundamentais inclui a de reforço (GM Core, p. 224).
        facets = {
            for: uniq([/weapon/.test(l) ? 'weapon' : '', /armor/.test(l) ? 'armor' : '', /shield/.test(l) ? 'shield' : '',
                /accessory/.test(l) ? 'accessory' : '', /filigree/.test(l) ? 'clan-dagger' : '']),
            kind: uniq([/^fundamental|^shield runes$/.test(l) ? 'fundamental' : '', /property/.test(l) ? 'property' : '']),
        }
    } else if (tab === 'consumables') facets = {
        kind: [s || cat(e)],
        exposure: hasTrait(e, /^poison$/i) ? Object.keys(EXPOSURE).filter((x) => hasTrait(e, new RegExp(`^${x}$`, 'i'))) : [],
    }
    else if (tab === 'worn') facets = { kind: [/^(companion|eidolon) items$/i.test(s) ? s : cat(e)], slot: wornSlots(e.item?.usage ?? '') }
    else if (tab === 'held') facets = { kind: [cat(e)], use: heldUses(e.item?.usage ?? '') }
    else if (tab === 'staves') facets = { kind: [s || cat(e)] }
    else if (tab === 'gear') facets = { kind: [cat(e) || 'Other'] }
    return { tab, nature, facets }
}

/** Vários valores na mesma faceta somam (Leve OU Média); facetas diferentes se cruzam. */
export type FacetSelection = Record<string, string[]>

/** Passa na natureza e em todas as facetas marcadas (exceto `skip`, para a contagem facetada). */
export function passesFacets(p: ItemProfile, nature: Nature | '', sel: FacetSelection, skip?: string): boolean {
    if (nature && skip !== 'nature' && p.nature !== nature) return false
    for (const [key, values] of Object.entries(sel)) {
        if (!values.length || key === skip) continue
        if (!(p.facets[key] ?? []).some((v) => values.includes(v))) return false
    }
    return true
}

export interface FacetOption { value: string; label: string; count: number }

/**
 * Os valores de cada faceta da aba com a contagem considerando as outras facetas e a natureza, não a própria: o número do
 * chip é o que aparece ao clicar nele. O valor marcado fica mesmo com 0.
 */
export function facetOptions(tab: TabKey, profiles: ItemProfile[], nature: Nature | '', sel: FacetSelection): { def: FacetDef; options: FacetOption[] }[] {
    return FACETS[tab].map((def) => {
        const counts = new Map<string, number>()
        for (const p of profiles) {
            if (p.tab !== tab && tab !== 'all') continue
            for (const v of p.facets[def.key] ?? []) counts.set(v, counts.get(v) ?? 0)
            if (!passesFacets(p, nature, sel, def.key)) continue
            for (const v of p.facets[def.key] ?? []) counts.set(v, (counts.get(v) ?? 0) + 1)
        }
        for (const v of sel[def.key] ?? []) if (!counts.has(v)) counts.set(v, 0)
        const order = def.order ?? []
        const rank = (v: string) => (order.includes(v) ? order.indexOf(v) : order.length)
        const options = [...counts].map(([value, count]) => ({ value, label: def.valueLabel(value), count }))
            .sort((a, b) => rank(a.value) - rank(b.value) || a.label.localeCompare(b.label, locale))
        return { def, options }
    }).filter((f) => f.options.length > 1 || (f.options.length === 1 && !!sel[f.def.key]?.length))
}

/** Quantos itens de cada natureza, já com as facetas marcadas. */
export function natureCounts(profiles: ItemProfile[], sel: FacetSelection): Record<Nature, number> {
    const out: Record<Nature, number> = { mundane: 0, alchemical: 0, magical: 0 }
    for (const p of profiles) if (passesFacets(p, '', sel)) out[p.nature]++
    return out
}
