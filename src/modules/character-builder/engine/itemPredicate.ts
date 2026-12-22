// Filtro de item dos ChoiceSets do Foundry (`choices.filter` com `itemType: weapon|shield`): as ikons do Exemplar
// (War of Immortals), a Verdant Weapon e os implementos do Thaumaturge escolhem a arma ou o escudo por estes termos.
// Só os termos que esses filtros usam; termo desconhecido não barra (o app deixa escolher além e avisa).
import type { RuleEntry } from '../rules/types'

/** Slug da base pelo nome, como o Foundry ("Bo Staff" → "bo-staff"). */
export const itemSlug = (value: string) => value.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

interface Facts {
    level: number; type: string; traits: string[]; rarity: string; group?: string; base: string; damage?: string; hands: string; range: number; magical: boolean
    /** Só na definição de proficiência (`weaponFits`). */
    category?: string
}

/** Os fatos que os termos `item:*` consultam. */
function facts(entry: RuleEntry): Facts {
    const w = entry.item?.weapon
    const traits = (entry.traits ?? []).map(itemSlug)
    const range = typeof w?.range === 'number' ? w.range : 0
    return {
        level: entry.level ?? 0,
        type: entry.type,
        traits,
        rarity: (entry.rarity ?? 'common').toLowerCase(),
        group: w?.group ? itemSlug(w.group) : undefined,
        base: itemSlug(entry.name),
        damage: w?.damageType ? itemSlug(w.damageType) : undefined,
        hands: String(entry.item?.hands ?? ''),
        range,
        // Arma ou escudo base não tem runa nem traço mágico; os específicos têm nível ou o traço.
        magical: traits.includes('magical') || !/^base /i.test(entry.item?.subcategory ?? 'base '),
    }
}

function term(f: Facts, t: string): boolean {
    const [, ...parts] = t.split(':')
    const [kind, ...rest] = parts
    const value = rest.join(':')
    switch (kind) {
        // Fora da definição de proficiência estes dois não barram.
        case 'category': return f.category === undefined || f.category === value
        case 'id': return f.category === undefined
        case 'level': return f.level === Number(value)
        case 'melee': return f.type === 'weapon' && !f.range
        case 'ranged': return f.range > 0
        case 'magical': return f.magical
        case 'trait': return f.traits.includes(value)
        case 'group': return f.group === value
        case 'base': return f.base === value
        case 'rarity': return f.rarity === value
        case 'type': return f.type === value
        case 'damage': return rest[0] === 'type' && f.damage === rest[1]
        case 'usage': return rest[0] === 'hands' && f.hands === rest[1]
        default: return true
    }
}

function holds(f: Facts, p: unknown): boolean {
    if (typeof p === 'string') return p.startsWith('item:') ? term(f, p) : true
    if (!p || typeof p !== 'object') return true
    const o = p as Record<string, unknown>
    if ('not' in o) return !holds(f, o.not)
    if (Array.isArray(o.nor)) return !o.nor.some((x) => holds(f, x))
    if (Array.isArray(o.or)) return o.or.some((x) => holds(f, x))
    if (Array.isArray(o.and)) return o.and.every((x) => holds(f, x))
    if (Array.isArray(o.gte) && o.gte[0] === 'item:range-increment') return f.range >= Number(o.gte[1])
    return true
}

/** A entrada do catálogo passa no filtro do ChoiceSet (`itemType` e termos). */
export function itemMatches(entry: RuleEntry, filter: { itemType: string; terms: unknown[] }): boolean {
    if (entry.type !== filter.itemType) return false
    const f = facts(entry)
    return filter.terms.every((p) => holds(f, p))
}

/**
 * A arma cabe na `definition` de um MartialProficiency ("item:trait:monk" + simples ou marcial)? Aqui a categoria conta, e o
 * traço também vem da linha da arma.
 */
export function weaponFits(entry: RuleEntry, definition: unknown): boolean {
    if (!Array.isArray(definition) || !definition.length) return false
    const w = entry.item?.weapon
    const f: Facts = { ...facts(entry), category: (w?.category ?? 'simple').toLowerCase(), traits: [...(entry.traits ?? []), ...(w?.traitsRaw ?? [])].map(itemSlug) }
    return definition.every((p) => holds(f, p))
}

/** Chave do item concedido no inventário (o `KEY_RE` do sanitizador não aceita `/` nem maiúscula). */
export const grantInventoryKey = (choiceKey: string) => `grant:${choiceKey.toLowerCase().replace(/[^a-z0-9:_-]+/g, ':')}`.slice(0, 60)
