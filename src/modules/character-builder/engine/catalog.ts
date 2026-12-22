// Quais listas do catálogo um personagem usa e a compilação a partir de um leitor de listas. Puro (sem React, rede nem
// IndexedDB): o editor usa com o loader do navegador e o servidor usa no "Aplicar na mesa" (F10.1), com o pacote gerado
// por `scripts/build-engine.mjs`. Os dois decidem as listas pela mesma função, senão o número da mesa e o do editor
// divergiriam por uma lista que um baixou e o outro não.
import { ALCHEMIST, ALCHEMIST_DEDICATION } from './alchemist'
import { DIVINE_ACCESS } from './featureChoices'
import type { BuildState, MesaRules } from '../types'
import type { RuleEntry } from '../rules/types'
import type { Compiled, RulesIndex } from './types'
import type { SpellSlotTable } from './spells'
import { buildRulesIndex } from './rulesIndex'
import { compileBuild } from './compile'
import { exportBuild } from './export'
import { variantFlags } from './slots'
import { DEADLY_SIMPLICITY, SIMPLICITY_GRANTS } from './favoredWeapon'
import { ELDRITCH_TRICKSTER, SPELLCASTING_DEDICATIONS } from './rogue'
import { chosenSubclasses, CLASS_ARCHETYPE, selectedClassArchetype, SUBCLASS_DEDICATIONS, SUBCLASS_GRANTS } from './classArchetypes'
import { chosenRuleIds } from '../remaster'
import { adoptedAncestries, versatileParent } from './ancestryAccess'

/** Mesmo slug do `rules-packages.js` (`feats/class/<slug>`). */
export const ruleListSlug = (value: string) => value.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

/** O que o personagem usa e decide quais listas de talento baixar. */
export interface FeatListNeeds {
    references?: string[]
    className?: string
    ancestryName?: string
    /** Herança versátil (Aiuvarin, Nephilim…) tem talentos próprios. */
    versatileHeritage?: string
    /** Outras ancestralidades cujos talentos o personagem pode escolher (Adopted Ancestry; o elfo do Aiuvarin vem de `versatileParent`). */
    extraAncestries?: string[]
    mythic?: boolean
    /** Arquétipos dos talentos escolhidos (qualificador `archetype:<slug>`). */
    archetypes: string[]
    /** Classes dos arquétipos multiclasse: Basic e Advanced Maneuver escolhem um talento de Fighter. */
    multiclass?: string[]
    /** Tradições de magia do personagem (listas `spells/<tradição>`); o foco vem junto quando há alguma. */
    traditions?: string[]
    /** Inventário ou aba Equipamento: todas as listas de item (o inventário guarda só o id). */
    items?: boolean
    /** Só as armas: a categoria da arma favorecida decide o Deadly Simplicity (`SIMPLICITY_GRANTS`). */
    weapons?: boolean
    /** Companheiros: tipos de companheiro animal e familiares. */
    companions?: boolean
}

export const ITEM_LISTS = ['weapons', 'armor', 'shields', 'runes', 'materials', 'worn', 'held', 'consumables', 'gear', 'staves-wands', 'relics'] as const

/** Caminhos das listas de talento que o personagem pode usar. */
export function featListPaths(needs: FeatListNeeds): string[] {
    return [
        'feats/general', 'feats/skill',
        needs.mythic ? 'feats/mythic' : null,
        needs.className ? `feats/class/${ruleListSlug(needs.className)}` : null,
        ...(needs.multiclass ?? []).filter((c) => c !== needs.className).map((c) => `feats/class/${ruleListSlug(c)}`),
        needs.ancestryName ? `feats/ancestry/${ruleListSlug(needs.ancestryName)}` : null,
        // Os talentos de Universal Ancestry, que servem a qualquer ancestralidade, ficam na lista dos sem classe nem ancestralidade.
        needs.ancestryName ? 'feats/other' : null,
        needs.versatileHeritage ? `feats/ancestry/${ruleListSlug(needs.versatileHeritage)}` : null,
        ...[versatileParent(needs.versatileHeritage), ...(needs.extraAncestries ?? [])].filter((a): a is string => !!a && a !== needs.ancestryName).map((a) => `feats/ancestry/${ruleListSlug(a)}`),
        ...needs.archetypes.map((a) => `feats/archetype/${ruleListSlug(a)}`),
        ...(needs.traditions ?? []).map((t) => `spells/${t}`),
        'spells/focus', 'spells/rituals',
        ...(needs.items ? ITEM_LISTS.map((l) => `items/${l}`) : needs.weapons ? ['items/weapons'] : []),
        ...(needs.companions ? ['companions/animal', 'companions/familiar'] : []),
    ].filter((p): p is string => Boolean(p))
}

/** As listas do núcleo, sempre carregadas. */
export interface CoreLists {
    ancestries: RuleEntry[]
    heritages: RuleEntry[]
    backgrounds: RuleEntry[]
    classes: RuleEntry[]
    languages: RuleEntry[]
    classFeatures: RuleEntry[]
    archetypes: RuleEntry[]
}

/**
 * As listas que o personagem salvo usa. `extra` é o que só a tela sabe: o arquétipo que o seletor navega, a aba de
 * Equipamento aberta e as tradições dos conjuradores que a compilação anterior achou (arquétipo incluído).
 */
/**
 * Listas de magia que o personagem precisa: as tradições dos conjuradores e das inatas, e as quatro quando uma concessão
 * escolhe da lista sem tradição (Mythic Magic, War of Immortals pg. 83: "choose up to three spells of 1st or 2nd rank",
 * qualquer tradição; uma Heal precisa da lista divina mesmo num Magus arcano). O Mysterious Repertoire também abre as quatro.
 */
export function spellTraditions(compiled: Pick<Compiled, 'casters' | 'innate'>): string[] {
    const own = [...compiled.casters.flatMap((c) => c.accessTraits ?? []), ...compiled.casters, ...compiled.innate].map((c) => c.tradition).filter((t): t is NonNullable<typeof t> => !!t)
    const open = compiled.casters.some((c) => c.offList) || compiled.innate.some((c) => c.choices.some((x) => x.list && !x.list.tradition && !x.tradition?.options.length))
    return [...new Set([...own, ...(open ? ['arcane', 'divine', 'occult', 'primal'] : [])])].sort()
}

export function needsOf(state: BuildState, core: CoreLists, mesaRules: MesaRules | null | undefined,
    extra: { browseArchetype?: string | null; itemsWanted?: boolean; traditions?: string[]; references?: string[] } = {}): FeatListNeeds {
    const cls = core.classes.find((c) => c.id === state.class.id)
    const anc = core.ancestries.find((a) => a.id === state.origin.ancestry)
    const her = core.heritages.find((h) => h.id === state.origin.heritage)
    const archetypes = new Set<string>(extra.browseArchetype ? [extra.browseArchetype] : [])
    const selected = selectedClassArchetype(state.choices[CLASS_ARCHETYPE], cls)
    const archetype = core.archetypes.find((a) => a.id === selected)
    if (archetype) archetypes.add(archetype.name)
    for (const choice of Object.values(state.choices)) {
        if ('qualifier' in choice && choice.qualifier?.startsWith('archetype:')) archetypes.add(choice.qualifier.slice(10))
    }
    // A subclasse que faz o arquétipo de classe traz a lista dele: a Vindicator tem Domain Initiate já no 1º nível.
    for (const id of chosenSubclasses(state.choices, cls?.name)) if (SUBCLASS_DEDICATIONS[id]) archetypes.add(SUBCLASS_DEDICATIONS[id].archetype)
    // Tradições: a da classe (uma) ou a escolhida pela subclasse, mais as dos outros conjuradores.
    const list = cls?.class?.casting?.traditions ?? []
    const chosen = state.choices['spell-tradition']
    const own = list.length === 1 ? list : chosen && 'value' in chosen ? [chosen.value] : []
    const subclasses = chosenSubclasses(state.choices, cls?.name)
    const deitySpells = cls?.name === 'Cleric' || archetypes.has('cleric') ? !!state.origin.deity : cls?.name === 'Oracle' && !!state.choices[DIVINE_ACCESS]
    return {
        // A dedicação que a subclasse exige no 2º nível (Vindicator, Battle Harbinger…) vem com a lista dela, para o botão de escolher.
        references: [...new Set([...chosenRuleIds(state), ...(extra.references ?? []),
            ...(subclasses.has(ELDRITCH_TRICKSTER) ? Object.values(SPELLCASTING_DEDICATIONS) : []),
            ...[...subclasses].flatMap((id) => [...(SIMPLICITY_GRANTS[id] ? [DEADLY_SIMPLICITY] : []), ...(SUBCLASS_DEDICATIONS[id] ? [SUBCLASS_DEDICATIONS[id].dedication] : []), ...(SUBCLASS_GRANTS[id] ?? []).map((g) => g.id)])])].sort(),
        className: cls?.name, ancestryName: anc?.name, versatileHeritage: her && !her.heritage?.ancestry ? her.name : undefined,
        extraAncestries: adoptedAncestries(state, (id) => core.ancestries.find((a) => a.id === id)),
        mythic: variantFlags(state, mesaRules ?? undefined).mythic, archetypes: [...archetypes].sort(),
        multiclass: [...new Set(core.classes.map((c) => c.name))].filter((c) => [...archetypes].some((a) => ruleListSlug(a) === ruleListSlug(c))).sort(),
        items: state.inventory.length > 0 || state.formulas.length > 0 || !!extra.itemsWanted,
        // O clérigo sempre: o Deadly Simplicity também é talento de classe, e o pré-requisito olha a arma da divindade.
        // O Alchemist (classe ou dedicação) também: o golpe do frasco versátil sai da arma Alchemical Bomb.
        weapons: cls?.id === ALCHEMIST || chosenRuleIds(state).has(ALCHEMIST_DEDICATION) || !!state.origin.deity && (cls?.name === 'Cleric' || [...subclasses].some((id) => SIMPLICITY_GRANTS[id]?.className === cls?.name)),
        companions: state.companions.length > 0 || !!extra.itemsWanted,
        // As magias que a divindade dá são quase sempre de outras tradições (Cleric, "Deity", Player Core pg. 108; Divine
        // Access, Player Core 2 pg. 128): sem as quatro listas, o nome delas não acha a magia.
        traditions: [...new Set([...own, ...(deitySpells ? ['arcane', 'divine', 'occult', 'primal'] : []), ...(extra.traditions ?? [])])].map((t) => t.toLowerCase()),
    }
}

/** Uma entrada de `core/remaster`: o id legado, a lista dele e os destinos com as listas deles. */
export interface RemasterRow { id: string; list?: string; targets: { id: string; list?: string }[] }

export interface CatalogReader {
    /** Lê uma lista publicada (`core/classes`, `feats/general`…). Lista inexistente = `null`. */
    read: (path: string) => Promise<unknown>
}

export interface CatalogCompile {
    compiled: Compiled
    index: RulesIndex
    sheet: ReturnType<typeof exportBuild>
}

/**
 * As entradas de `ids` que estão em listas que a carga habitual não traz: pela lista de cada uma no `core/locations`
 * (versões do catálogo sem ele caem no `core/remaster`, que só cobre o legado). Editor e servidor usam a mesma.
 */
export async function locate(ids: Set<string>, reader: CatalogReader, read: (path: string) => Promise<RuleEntry[]>): Promise<RuleEntry[]> {
    const paths = new Set<string>()
    const locations = await reader.read('core/locations') as Record<string, string> | null
    for (const id of ids) if (locations?.[id]) paths.add(locations[id])
    const rows = (await reader.read('core/remaster') as RemasterRow[] | null) ?? []
    for (const row of rows) {
        if (ids.has(row.id) && row.list) paths.add(row.list)
        for (const target of row.targets ?? []) if (ids.has(target.id) && target.list) paths.add(target.list)
    }
    return (await Promise.all([...paths].map(read))).flat().filter((e) => ids.has(e.id))
}

/**
 * Compila o personagem salvo lendo o catálogo por `reader`, com o conteúdo da mesa e as regras de criação: o mesmo
 * caminho do editor, com todas as listas que o estado pede (nada depende da aba aberta). Repete enquanto a compilação
 * achar uma tradição nova (conjurador de arquétipo) e busca, pelo `core/remaster`, a lista de referências que a carga
 * habitual não resolveu.
 */
export async function compileFromCatalog(state: BuildState, ctx: {
    reader: CatalogReader
    mesaRules?: MesaRules | null
    homebrew?: RuleEntry[]
    buildId?: string
}): Promise<CatalogCompile> {
    const lists = new Map<string, RuleEntry[]>()
    const read = async (path: string): Promise<RuleEntry[]> => {
        if (!lists.has(path)) {
            const raw = await ctx.reader.read(path)
            lists.set(path, Array.isArray(raw) ? raw as RuleEntry[] : [])
        }
        return lists.get(path)!
    }
    const [ancestries, heritages, backgrounds, classes, languages, classFeatures, archetypes] = await Promise.all(
        ['core/ancestries', 'core/heritages', 'core/backgrounds', 'core/classes', 'core/languages', 'core/class-features', 'core/archetypes'].map(read))
    const tables = await ctx.reader.read('core/tables') as { spellSlots?: SpellSlotTable } | null
    const homebrew = ctx.homebrew ?? []
    const of = (type: string) => homebrew.filter((e) => e.type === type)
    const core: CoreLists = {
        ancestries, heritages: [...heritages, ...of('heritage')], backgrounds: [...backgrounds, ...of('background')], classes, languages, classFeatures, archetypes,
    }
    const loose = homebrew.filter((e) => e.type !== 'background' && e.type !== 'heritage')
    const supplement: RuleEntry[] = []

    let traditions: string[] = []
    let result: CatalogCompile | null = null
    let remasterTried = false
    const grantsTried = new Set<string>()
    for (let round = 0; round < 6; round += 1) {
        const needs = needsOf(state, core, ctx.mesaRules, { traditions })
        const loaded = await Promise.all(featListPaths(needs).map(read))
        const index = buildRulesIndex([core.ancestries, core.heritages, core.backgrounds, core.classes, core.languages, core.classFeatures,
            loaded.flat(), loose, core.archetypes, supplement], core.languages)
        // Escolhas salvas fora das listas habituais (talento de outro arquétipo, magia de outra tradição, divindade, uma
        // revisão que mudou a entrada de lista): a lista vem do `core/locations`, e o legado, do `core/remaster`.
        const missing = new Set((needs.references ?? []).filter((id) => !id.startsWith('custom:') && !id.startsWith('mesa:') && !index.get(id)))
        if (missing.size && !remasterTried) {
            remasterTried = true
            const found = await locate(missing, ctx.reader, read)
            if (found.length) { supplement.push(...found); continue }
        }
        const compiled = compileBuild(state, {
            rules: index, mesaRules: ctx.mesaRules ?? undefined, classOptions: core.classFeatures, tables: tables ?? undefined, buildId: ctx.buildId,
        })
        // Talento concedido (GrantItem) fora das listas carregadas: uma busca, e compila de novo.
        const granted = new Set(compiled.missingRefs.filter((id) => !grantsTried.has(id)))
        if (granted.size) {
            for (const id of granted) grantsTried.add(id)
            const found = await locate(granted, ctx.reader, read)
            if (found.length) { supplement.push(...found); continue }
        }
        result = { compiled, index, sheet: exportBuild(state, compiled, { rules: index, buildId: ctx.buildId }) }
        const next = [...new Set([...traditions, ...spellTraditions(compiled)])].sort()
        if (next.length === traditions.length) break
        traditions = next
    }
    return result!
}
