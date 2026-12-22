/* i18n-ignore-file */
import type { BuildState, Choice, MesaRules } from './types'
import type { RuleEntry } from './rules/types'
import { allowsLegacyBook } from './mesaRules'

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

/** O seletor: Remaster, conteúdo da mesa e o legado sem sucessor Remaster de livro não vetado (o legado vale enquanto o Remaster não o substituir). */
export function pickerEditions(entries: RuleEntry[], rules: MesaRules | null, exceptions?: ReadonlySet<string>): RuleEntry[] {
    const replaced = new Set(legacyLinks(entries).map((row) => row.id))
    // A AON não liga o legado ao sucessor em todo tipo (ways e inovações do Guns & Gears Remastered, eidolons e estudos
    // híbridos do Impossible Magic, kits do Player Core): o Remaster homônimo do mesmo tipo também substitui.
    // Só nas opções de classe com tipo próprio: "Weapon Expertise" de duas classes é a mesma palavra, não a mesma regra.
    const byName = (e: RuleEntry) => (e.type && !GENERIC_TYPES.has(e.type) ? `${e.type}|${e.name.toLowerCase()}` : undefined)
    const remastered = new Set(entries.filter((e) => e.remaster && e.source.id !== 'mesa').map(byName).filter(Boolean))
    for (const e of entries) if (!e.remaster && remastered.has(byName(e))) replaced.add(e.id)
    // Talento reimpresso que a AON não liga ao sucessor (Spell Mastery, Broken Promises pg. 76 e Player Core pg. 205): mesmo nome,
    // mesmo nível e um traço de regra em comum (a classe). Talento de arquétipo fica: o homônimo dele é outra regra.
    const shared = (e: RuleEntry) => (e.traits ?? []).filter((t) => !/^(common|uncommon|rare|unique|general|skill)$/i.test(t))
    const feats = new Map(entries.filter((e) => e.type === 'feat' && e.remaster && e.source.id !== 'mesa').map((e) => [`${e.name.toLowerCase()}|${e.level}`, e]))
    for (const e of entries) {
        if (e.type !== 'feat' || e.remaster || e.source.id === 'mesa' || e.traits?.includes('Archetype')) continue
        const next = feats.get(`${e.name.toLowerCase()}|${e.level}`)
        if (next && shared(e).some((t) => shared(next).includes(t))) replaced.add(e.id)
    }
    // A mesma regra reimpressa em dois livros Remaster vira dois documentos na AON (Time e The Unseen Broker: Divine
    // Mysteries e Dark Archive Remastered): fica o mais recente, de id maior.
    const aonNumber = (e: RuleEntry) => Number(/-(\d+)$/.exec(e.aon.id ?? '')?.[1] ?? 0)
    const newest = new Map<string, RuleEntry>()
    const reprinted = new Set<string>()
    for (const e of entries) {
        const key = byName(e)
        if (!e.remaster || e.source.id === 'mesa' || !key) continue
        const kept = newest.get(key)
        if (!kept) { newest.set(key, e); continue }
        const [older, newer] = aonNumber(e) > aonNumber(kept) ? [kept, e] : [e, kept]
        reprinted.add(older.id)
        newest.set(key, newer)
    }
    return entries.filter((e) => !reprinted.has(e.id) && (e.remaster || e.source.id === 'mesa' ||
        (!e.superseded && !replaced.has(e.id) && (exceptions?.has(e.id) || !rules || allowsLegacyBook(rules, e.source.id)))))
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
