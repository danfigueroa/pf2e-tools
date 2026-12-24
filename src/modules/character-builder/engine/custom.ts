/* i18n-ignore-file */
// Conteúdo caseiro do build (`custom:`): o que o catálogo não tem e a ficha da mesa traz — origem legada (Android,
// Fleshwarp), talento de livro não importado (Cognitive Crossover). Vira entrada sintética por cima do índice, para o
// slot contar como preenchido e o retrato levar o nome à Ficha. Efeito nenhum é calculado: só o que o export disse
// (PV, tamanho e deslocamento da ancestralidade) e os traços do slot, para caber nele. O livro conta como o da mesa: a
// ficha já está em jogo, e o aviso de livro não liberado não ajudaria ninguém.
import type { BuildState } from '../types'
import type { RuleEntry } from '../rules/types'
import type { RulesIndex } from './types'

/** Nome legível de um id caseiro sem entrada (magia importada fora do catálogo guarda só o slug): `custom:banishing-touch` → "Banishing Touch". */
export function customLabel(id: string): string | undefined {
    if (!id.startsWith('custom:')) return undefined
    return id.slice(7).split('-').filter(Boolean).map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(' ') || undefined
}

const base = (id: string, name: string, type: string): RuleEntry => ({ id, name, type, source: { id: 'mesa' }, aon: { id }, remaster: true, traits: [] })

/** Traços que fazem o talento caber no slot pela chave (`ancestry-feat-5`, `skill-feat-4`…). */
function slotTraits(key: string, ancestryTraits: string[], className: string | undefined): { traits: string[]; level?: number } {
    const m = /^([a-z]+)-feat-(\d+)$/.exec(key)
    if (!m) return { traits: [] }
    const level = Number(m[2])
    const traits = {
        ancestry: ancestryTraits.slice(0, 1), paragon: ancestryTraits.slice(0, 1), class: className ? [className] : [],
        skill: ['General', 'Skill'], general: ['General'], archetype: ['Archetype'], mythic: ['Mythic'], flexibility: className ? [className] : [],
    }[m[1]] ?? []
    return { traits, level }
}

/** Nomes que o Pathbuilder exporta diferente da AON: o importador e a religação dos caseiros usam a mesma tabela. */
export const PATHBUILDER_NAMES: Record<string, string> = {
    // O Pathbuilder corta o prefixo regional do nome (Character Guide pp. 14 e 16; Pathfinder Society Guide).
    aeromancer: 'Shory Aeromancer',
    astrology: 'Saoc Astrology',
    flip: 'Farabellus Flip',
    'cognitive crossover': "Kreighton's Cognitive Crossover",
}

/**
 * Talento caseiro que o catálogo tem: o rascunho importado antes de o talento entrar no catálogo (ou com o nome cortado
 * pelo Pathbuilder) guarda `custom:`, sem efeito. Na compilação ele vira o do catálogo, pelo nome, quando só um casa.
 */
export function relinkCustomFeats(state: BuildState, rules: RulesIndex): BuildState {
    let choices: BuildState['choices'] | undefined
    for (const [key, choice] of Object.entries(state.choices)) {
        if (!('id' in choice) || !choice.id.startsWith('custom:') || !choice.name || !/-feat-\d+$/.test(key)) continue
        const name = choice.name.toLowerCase()
        // A versão da classe leva o nome dela entre parênteses ("Steady Spellcasting (Magus)"); talento só legado vale.
        const className = rules.get(state.class.id)?.name?.toLowerCase()
        const hits = [...new Set([name, PATHBUILDER_NAMES[name]?.toLowerCase(), className ? `${name} (${className})` : undefined].filter(Boolean) as string[])]
            .flatMap((n) => rules.named(n).filter((e) => e.type === 'feat' && !e.superseded))
        const ids = [...new Set(hits.map((e) => e.id))]
        if (ids.length !== 1) continue
        choices ??= { ...state.choices }
        choices[key] = { id: ids[0] }
    }
    return choices ? { ...state, choices } : state
}

/**
 * Item gravado só pelo nome (`custom:`, da importação ou digitado) que o catálogo tem: na compilação vira o oficial, com nível,
 * preço, Volume e traços. Só nome idêntico e único; item com números próprios ou relíquia é da mesa e fica como está.
 */
export function relinkCustomItems(state: BuildState, rules: RulesIndex): BuildState {
    let changed = false
    const inventory = state.inventory.map((inv) => {
        if (!inv.item.startsWith('custom:') || !inv.customName || inv.custom || inv.relic) return inv
        const hits = new Set(rules.named(inv.customName.trim()).filter((e) => e.item && !e.superseded).map((e) => e.id))
        if (hits.size !== 1) return inv
        changed = true
        return { ...inv, item: [...hits][0], customName: undefined }
    })
    return changed ? { ...state, inventory } : state
}

/** As entradas sintéticas do build (vazia sem conteúdo caseiro). */
export function customEntries(state: BuildState, rules: RulesIndex): RuleEntry[] {
    const out: RuleEntry[] = []
    const o = state.origin
    const c = o.custom
    if (c?.ancestry && o.ancestry?.startsWith('custom:')) {
        // Os aumentos de ancestralidade que o export deu viram livres (o livro não está aqui para dizer quais eram fixos).
        const chosen = state.choices['boosts-ancestry']
        const free = chosen && 'boosts' in chosen ? chosen.boosts.length : 2
        out.push({ ...base(o.ancestry, c.ancestry.name, 'ancestry'), traits: [c.ancestry.name],
            ancestry: { hp: c.ancestry.hp, size: c.ancestry.size, speed: c.ancestry.speed, boosts: Array.from({ length: free }, () => 'free' as const), flaws: [] } })
    }
    const ancestryName = c?.ancestry?.name ?? rules.get(o.ancestry)?.name
    if (c?.heritage && o.heritage?.startsWith('custom:')) out.push({ ...base(o.heritage, c.heritage.name, 'heritage'), heritage: { ancestry: ancestryName } })
    if (c?.background && o.background?.startsWith('custom:')) out.push({ ...base(o.background, c.background.name, 'background'), background: { boosts: [], skills: [] } })
    const ancestryTraits = ancestryName ? [ancestryName] : []
    const className = rules.get(state.class.id)?.name
    for (const [key, choice] of Object.entries(state.choices)) {
        if (!('id' in choice) || !choice.id.startsWith('custom:') || !choice.name) continue
        const { traits, level } = slotTraits(key, ancestryTraits, className)
        out.push({ ...base(choice.id, choice.name, 'feat'), level, traits, unsupported: ['efeitos do talento caseiro'] })
    }
    // Magias caseiras: o nome sai do id; o rank, da lista em que a magia está (repertório e preparadas são por rank).
    const seen = new Set(out.map((e) => e.id))
    const spell = (id: string, rank: number) => {
        if (!id.startsWith('custom:') || seen.has(id) || rules.get(id)) return
        seen.add(id)
        const name = id.slice(7).split('-').map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(' ')
        out.push({ ...base(id, name, 'spell'), level: rank, spell: { rank, cantrip: rank === 0, traditions: ['arcane', 'divine', 'occult', 'primal'] }, unsupported: ['magia caseira'] })
    }
    for (const caster of Object.values(state.spellcasting)) {
        for (const byRank of [caster.repertoire, caster.prepared]) for (const [r, ids] of Object.entries(byRank ?? {})) for (const id of ids) spell(id, Number(r) || 0)
        for (const id of [...(caster.spellbook ?? []), ...(caster.signature ?? [])]) spell(id, 1)
    }
    return out
}

/** O índice com as entradas caseiras do build por cima (o mesmo índice, se não há nenhuma). */
export function withCustom(rules: RulesIndex, state: BuildState): RulesIndex {
    const extra = customEntries(state, rules)
    if (!extra.length) return rules
    const byId = new Map(extra.map((e) => [e.id, e]))
    return {
        get: (id) => (id ? byId.get(id) ?? rules.get(id) : undefined),
        byName: (name, type) => rules.byName(name, type) ?? extra.find((e) => e.name.toLowerCase() === name.toLowerCase() && (!type || e.type === type)),
        named: (name) => { const a = rules.named(name); return a.length ? a : extra.filter((e) => e.name.toLowerCase() === name.toLowerCase()) },
        languages: rules.languages,
    }
}
