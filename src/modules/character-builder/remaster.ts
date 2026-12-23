/* i18n-ignore-file */
import type { BuildState, Choice, MesaRules } from './types'
import type { RuleEntry } from './rules/types'
import { allowsBook, allowsLegacyBook } from './mesaRules'

export interface RemasterTarget {
    id: string
    name: string
    source: RuleEntry['source']
    rarity?: string
    list?: string
}
export interface RemasterLink {
    id: string
    name: string
    list?: string
    targets: RemasterTarget[]
}

/** O pacote anterior guardava apenas o primeiro legacy_id do sucessor. Confira o tipo nativo antes de usá-lo. */
function previousId(entry: RuleEntry): string | undefined {
    if (!entry.remaster || !entry.replaces || !entry.aon.id || entry.source.id === 'mesa') return undefined
    const prefix = entry.aon.id.replace(/-\d+$/, '')
    if (entry.replaces.replace(/-\d+$/, '') !== prefix) return undefined
    return entry.id.split(':')[0] + ':' + entry.replaces
}

export function legacyLinks(entries: RuleEntry[]): RemasterLink[] {
    const byId = new Map(entries.map((e) => [e.id, e]))
    const links = new Map<string, RemasterLink>()
    for (const entry of byId.values()) {
        const id = previousId(entry)
        if (!id) continue
        const old = byId.get(id)
        if (old && (old.remaster || old.type !== entry.type)) continue
        const row = links.get(id) ?? { id, name: old?.name ?? entry.legacyNames?.[0] ?? id, targets: [] }
        row.targets.push(entry)
        links.set(id, row)
    }
    return [...links.values()]
}

const GENERIC_TYPES = new Set(['feat', 'class-feature', 'feature', 'action', 'spell', 'item', 'equipment'])

// Traços que duas regras diferentes de mesmo nome podem ter em comum: não provam que são a mesma.
const SHARED_TRAITS = new Set(['common', 'uncommon', 'rare', 'unique', 'archetype', 'general', 'skill', 'concentrate', 'manipulate',
    'attack', 'move', 'press', 'flourish', 'stance', 'open', 'fortune', 'misfortune', 'mental', 'emotion', 'fear', 'auditory', 'visual',
    'linguistic', 'magical', 'spellshape', 'metamagic', 'fire', 'cold', 'air', 'water', 'earth', 'wood', 'metal', 'electricity', 'sonic', 'force'])

/** Minúsculas, espaços simples e "2nd-Level Spell" = "2nd-Rank Spell" (o Remaster chama o nível da magia de rank). */
const nameKey = (e: RuleEntry) => e.name.toLowerCase().replace(/\s+/g, ' ').replace(/-level spell/g, '-rank spell').trim()

/** Duas entradas de mesmo nome são a mesma regra? O nome sozinho não basta em talento nem em item. */
function sameRule(a: RuleEntry, b: RuleEntry): boolean {
    // Dragon Pearl é item vestido num livro e comida alquímica em outro; no mesmo livro, as duas páginas são o mesmo objeto
    // (Probing Cane como arma e como item assistivo).
    if (a.item && b.item) return a.item.category === b.item.category || a.source.id === b.source.id
    if (a.type !== b.type) return false
    if (a.type === 'spell') return true
    // Tusks do Orc e Riptide do Azarketi não são os de outra ancestralidade ou arquétipo: precisam ter o mesmo dono.
    if (a.type === 'feat') {
        const archetypes = (e: RuleEntry) => e.feat?.archetype ?? []
        if (archetypes(a).some((n) => archetypes(b).includes(n))) return true
        const onlyArchetype = (e: RuleEntry) => (e.traits ?? []).includes('Archetype')
        return !onlyArchetype(a) && !onlyArchetype(b) &&
            (a.traits ?? []).some((t) => !SHARED_TRAITS.has(t.toLowerCase()) && b.traits?.includes(t))
    }
    // Cada familiar específico tem a sua Constructed e a sua Breath Weapon, com textos diferentes.
    return a.type !== 'familiar-ability' && !GENERIC_TYPES.has(a.type)
}

const aonNumber = (e: RuleEntry) => Number(/-(\d+)$/.exec(e.aon.id ?? '')?.[1] ?? 0)
/** Qual das duas fica: a de livro liberado, a Remaster, a que tem dados (golpe, CA, preço), a que o motor calcula, a mais nova. */
function betterEdition(a: RuleEntry, b: RuleEntry, rules: MesaRules | null): RuleEntry {
    const rank = (e: RuleEntry) => [
        !rules || allowsBook(e, rules) ? 1 : 0, e.remaster ? 1 : 0,
        e.item?.weapon || e.item?.armor || e.item?.shield ? 1 : 0, e.item?.price ? 1 : 0,
        e.rules?.length ? 1 : 0, aonNumber(e),
    ]
    const [x, y] = [rank(a), rank(b)]
    const i = x.findIndex((n, k) => n !== y[k])
    return i >= 0 && y[i] > x[i] ? b : a
}

/**
 * Uma entrada por regra: a AON tem um documento por livro e nem sempre liga as edições, e a mesma opção duas vezes na lista
 * confunde e pode dar números diferentes. Conteúdo da mesa nunca some.
 */
export function oneEdition(entries: RuleEntry[], rules: MesaRules | null): RuleEntry[] {
    const byName = new Map<string, RuleEntry[]>()
    const dropped = new Set<RuleEntry>()
    for (const e of entries) {
        if (e.source.id === 'mesa') continue
        const key = nameKey(e)
        const kept = byName.get(key)
        if (!kept) { byName.set(key, [e]); continue }
        const at = kept.findIndex((k) => sameRule(k, e))
        if (at < 0) { kept.push(e); continue }
        const best = betterEdition(kept[at], e, rules)
        dropped.add(best === e ? kept[at] : e)
        kept[at] = best
    }
    return dropped.size ? entries.filter((e) => !dropped.has(e)) : entries
}

/** O seletor: Remaster, conteúdo da mesa e o legado sem sucessor Remaster de livro não vetado, uma entrada por regra. */
export function pickerEditions(entries: RuleEntry[], rules: MesaRules | null, exceptions?: ReadonlySet<string>): RuleEntry[] {
    const replaced = new Set(legacyLinks(entries).map((row) => row.id))
    const offered = entries.filter((e) => e.remaster || e.source.id === 'mesa' ||
        (!e.superseded && !replaced.has(e.id) && (exceptions?.has(e.id) || !rules || allowsLegacyBook(rules, e.source.id))))
    return oneEdition(offered, rules)
}

/** Percorra só campos de referência. Chaves de instância, qualificadores, texto livre e histórico são do jogador. */
function visitRuleIds(state: BuildState, visit: (id: string) => string | undefined) {
    function field<K extends string>(owner: Partial<Record<K, string>>, key: K) {
        const id = owner[key]
        if (!id) return
        const next = visit(id)
        if (next && next !== id) owner[key] = next
    }

    const choices = (values: Record<string, Choice>) => {
        for (const choice of Object.values(values)) if ('id' in choice) field(choice, 'id')
    }
    const list = (ids?: string[], repeats = false) => {
        if (!ids) return
        const mapped = ids.map((id) => visit(id) ?? id)
        if (mapped.some((id, i) => id !== ids[i])) ids.splice(0, ids.length, ...(repeats ? mapped : new Set(mapped)))
    }
    for (const key of ['ancestry', 'heritage', 'background', 'deity'] as const) {
        field(state.origin, key)
    }
    list(state.origin.languages)
    field(state.class, 'id')
    field(state.class, 'dual')
    choices(state.choices)
    for (const item of state.inventory) {
        field(item, 'item')
        if (item.material) field(item.material, 'id')
        list(item.runes?.property)
    }
    list(state.formulas)
    for (const caster of Object.values(state.spellcasting)) {
        list(caster.signature)
        list(caster.spellbook)
        for (const rank of Object.values(caster.repertoire ?? {})) list(rank)
        for (const rank of Object.values(caster.prepared ?? {})) list(rank, true)
    }
    for (const companion of state.companions) {
        field(companion, 'type')
        choices(companion.choices)
    }
}

export function convertRuleIds(state: BuildState, replacements: ReadonlyMap<string, string>): BuildState {
    const next = structuredClone(state)
    visitRuleIds(next, (id) => replacements.get(id))
    return next
}

export function chosenRuleIds(state: BuildState): Set<string> {
    const ids = new Set<string>()
    visitRuleIds(state, (id) => { ids.add(id); return undefined })
    return ids
}
