// Magias (MOTOR-DE-REGRAS §8). Regras e dados conferidos na AON:
// - Conjuração da classe (tradições, tipo, atributo) derivada do texto de cada classe (`class.casting`).
// - Magias por dia: tabela de cada classe gerada da AON por `fetch-rules-tables.mjs` (`core/tables` → `spellSlots`).
// - CD de magia = 10 + proficiência + atributo; ataque = proficiência + atributo (Player Core pg. 298, "Spell Attack Modifier
//   and Spell DC", com a proficiência de Player Core pg. 11).
// - Foco (Player Core pg. 298): pool = número de magias de foco que gastam ponto, até 3; truques de foco não contam.
//   Magias de foco e truques são elevados à metade do nível, arredondada para cima.
import { BLOODRAGER, CLASS_ARCHETYPES } from './classArchetypes'
import { FOCUS_GRANTS } from './focusGrants.gen'
import { tr } from '../../../i18n'
import type { BuildState } from '../types'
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
    automaticPrepared?: Record<string, string[]>
    signatureRanks?: number[]
    signatureCount?: number
    signatures?: { id: string; learnedRank: number; ranks: number[] }[]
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
const WHOLE_LIST: Record<string, string> = { cleric: 'Player Core pg. 108', druid: 'Player Core pg. 122' }

/** O que o repertório soma por fora da tabela (texto de "Spell Repertoire" de cada classe). */
const REPERTOIRE_NOTE: Record<string, string> = {
    sorcerer: tr('Em cada rank novo, a primeira magia é o dom da linhagem, que entra sozinho e ocupa uma das vagas (Player Core 2 pg. 147).', 'At each new rank, the first spell is your bloodline\'s gift, added automatically and filling one of the spaces (Player Core 2 pg. 147).'),
    psychic: tr('A mente consciente soma magias ao repertório, fora desta conta (Dark Archive pg. 9).', 'Your conscious mind adds spells to the repertoire, outside this count (Dark Archive pg. 9).'),
    oracle: tr('O mistério soma magias ao repertório, fora desta conta (Player Core 2 pg. 134).', 'Your mystery adds spells to the repertoire, outside this count (Player Core 2 pg. 134).'),
}

/**
 * Onde as magias da subclasse entram no repertório: no Sorcerer, "your first new spell is always the sorcerous gift
 * spell for that rank" (Player Core 2 pg. 147), dentro das vagas da tabela; no Oracle (Player Core 2 pg. 134, "Granted
 * Spells") e no Psychic (Dark Archive pg. 9, "Conscious Mind") elas somam por fora.
 */
const GIFTS_IN_TABLE = new Set(['sorcerer'])

const TRADITION_LIST: Record<Tradition, string> = {
    arcane: tr('Lista arcana', 'Arcane list'), divine: tr('Lista divina', 'Divine list'), occult: tr('Lista oculta', 'Occult list'), primal: tr('Lista primal', 'Primal list'),
}

function knownSpells(cls: RuleEntry, type: 'prepared' | 'spontaneous', tradition: Tradition | null, perDay: number[], level: number, source?: string): KnownSpells | undefined {
    const slug = cls.name.toLowerCase()
    if (type === 'spontaneous') {
        return { kind: 'repertoire', name: tr('Repertório', 'Repertoire'), source: source ?? '', perRank: [...perDay], note: REPERTOIRE_NOTE[slug] }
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
}

export interface FocusChoice {
    key: string
    from: string
    level: number
    options: string[]
    chosen?: string
}

/**
 * Talentos que sobem o degrau da magia da subclasse (texto da AON): "You gain the advanced bloodline spell associated
 * with your bloodline" (Advanced Bloodline, feat-6099), Greater Bloodline (feat-6108), Advanced Revelation (feat-6063),
 * Greater Revelation (feat-6076) e Advanced School Spell (feat-5036).
 */
const TIER_FEATS: Record<string, 'advanced' | 'greater'> = {
    'feat-6099': 'advanced', 'feat-6108': 'greater', 'feat-6063': 'advanced', 'feat-6076': 'greater', 'feat-5036': 'advanced',
}

/**
 * Magias de foco concedidas, pela tabela lida do texto da AON (`focusGrants.gen.ts`, de `fetch-focus-grants.mjs`): as
 * características de classe até o nível, a subclasse escolhida (inicial, e avançada/maior com o talento que a sobe) e os
 * talentos. Concessão com escolha vira pendência `focus-choice:<aon_id>`. Id fora das listas carregadas vai para
 * `missing`, que o carregador busca e recompila.
 */
export function focusGrants(state: BuildState, sources: { aon?: string; name: string; level: number; subclass?: boolean }[], level: number,
    rules: (id: string) => RuleEntry | undefined, pending: Pending[], used: Set<string>, missing: Set<string>) {
    const granted: { id: string; from: string }[] = []
    const choices: FocusChoice[] = []
    const taken = new Set(sources.map((s) => s.aon))
    const tiers = new Set(Object.entries(TIER_FEATS).filter(([id]) => taken.has(id)).map(([, tier]) => tier))
    const add = (id: string, from: string) => {
        if (!rules(id)) missing.add(id)
        if (!granted.some((g) => g.id === id)) granted.push({ id, from })
    }
    for (const { aon, name, level: at, subclass } of sources) {
        const g = aon ? FOCUS_GRANTS[aon] : undefined
        if (!g || at > level) continue
        const reached = (id: string) => (g.atLevel?.[id] ?? 0) <= level
        for (const id of g.initial ?? []) if (reached(id)) add(id, name)
        if (subclass) for (const tier of tiers) for (const id of g[tier] ?? []) add(id, name)
        if (g.choice?.length) {
            const key = `focus-choice:${aon}`
            used.add(key)
            const raw = state.choices[key]
            const chosen = raw && 'id' in raw && g.choice.includes(raw.id) ? raw.id : undefined
            for (const id of g.choice) if (!rules(id)) missing.add(id)
            choices.push({ key, from: name, level: at, options: g.choice, chosen })
            if (chosen) add(chosen, name)
            else pending.push({ key, label: tr(`Magia de foco: ${name}`, `Focus spell: ${name}`), level: at, missing: 1 })
        }
    }
    return { granted, choices }
}

const TRADITIONS: Tradition[] = ['arcane', 'divine', 'occult', 'primal']

/** Classes cujo preparado sai de um grimório (o texto da classe fala em "spellbook"). Dado conferido no texto da AON. */
const SPELLBOOK_CLASSES = new Set(['wizard', 'magus'])

// Player Core 2 pp. 148–153 (sangue dracônico escolhe exemplar); Secrets of Magic Remastered, Eidolons.
const SUBCLASS_TRADITION: Record<string, Tradition> = {
    'bloodline-19': 'occult', 'bloodline-20': 'divine', 'bloodline-21': 'divine', 'bloodline-22': 'divine',
    'bloodline-24': 'primal', 'bloodline-25': 'primal', 'bloodline-26': 'occult', 'bloodline-27': 'arcane',
    'bloodline-28': 'divine', 'bloodline-29': 'divine',
    'eidolon-13': 'primal', 'eidolon-14': 'occult', 'eidolon-15': 'divine', 'eidolon-16': 'occult',
    'eidolon-17': 'primal', 'eidolon-18': 'arcane', 'eidolon-19': 'divine', 'eidolon-20': 'occult',
    'eidolon-22': 'primal', 'eidolon-23': 'arcane', 'eidolon-24': 'primal',
    'eidolon-25': 'divine', 'eidolon-26': 'divine',
    'patron-26': 'occult',
}

function subclassTradition(entry: RuleEntry, state: BuildState, slot?: string): Tradition | undefined {
    const id = entry.aon?.id ?? entry.id.split(':')[1]
    if (id === 'bloodline-23') {
        const rule = entry.rules?.find((r) => r.key === 'ChoiceSet' && r.flag === 'dragonBloodline')
        const raw = state.choices[slot ? `${slot}/choice:dragonBloodline` : 'class-choice:bloodline/choice:dragonBloodline']
        if (raw && 'value' in raw && Array.isArray(rule?.choices)) {
            const values = rule.choices.flatMap((c) => c && typeof c === 'object' && 'value' in c ? [c.value] : [])
            const matched = values.find((v) => v && typeof v === 'object' && 'slug' in v && v.slug === raw.value)
            if (matched && typeof matched === 'object' && 'tradition' in matched && TRADITIONS.includes(matched.tradition as Tradition)) {
                return matched.tradition as Tradition
            }
        }
    }
    const alias = entry.rules?.find((r) => r.path === 'system.proficiencies.aliases.witch')?.value
    if (TRADITIONS.includes(alias as Tradition)) return alias as Tradition
    return SUBCLASS_TRADITION[id]
}

// AON Patron Themes: Player Core pp. 184–185, Howl of the Wild pp. 61–62,
// Divine Mysteries, Dark Archive Remastered p. 159 e opções legadas compatíveis.
const PATRON_SPELLS: Record<string, number[]> = {
    'patron-12': [1470], 'patron-13': [1658], 'patron-14': [1513], 'patron-15': [1550],
    'patron-16': [1709], 'patron-17': [1524], 'patron-18': [1694, 1705], 'patron-19': [1513],
    'patron-20': [1500, 1547], 'patron-21': [1542], 'patron-23': [1986], 'patron-24': [2363],
    'patron-25': [1675], 'patron-26': [1470], 'patron-27': [1975], 'patron-28': [1626], 'patron-29': [1470],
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
    taken?: RuleEntry[]
}, pending: Pending[], warnings: Warning[], used: Set<string>): Caster[] {
    const casting = cls?.class?.casting
    if (!cls || !casting) return []
    const row = ctx.table?.classes[cls.name]
    if (casting.type === 'mixed' || !casting.type) {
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
        else pending.push({ key, label: tr('Tradição das magias (pela subclasse)', 'Spell tradition (from the subclass)'), level: 1, missing: 1 })
    }
    // Mantém a escolha de tradição de rascunhos antigos quando ela passa a ser derivada.
    used.add('spell-tradition')
    const attribute = casting.attribute ?? ctx.keyAttribute ?? 'int'
    // Sempre do rank 0 ao 10 (a tabela do Magus e do Summoner para no 9).
    const perDay = Array.from({ length: 11 }, (_, r) => {
        const n = row.perDay[String(ctx.level)]?.[r] ?? 0
        return Array.isArray(n) ? n[0] : n
    })
    const known = knownSpells(cls, casting.type, tradition, perDay, ctx.level, row.source)
    // Magias da subclasse no repertório, rank a rank, quando a classe já conjura aquele rank (Player Core 2 pg. 134 e 149).
    const granted: NonNullable<Caster['granted']> = []
    if (casting.type === 'spontaneous') {
        for (const sub of ctx.subclasses ?? []) {
            for (const g of sub.grantedSpells ?? []) {
                if (g.tradition && g.tradition !== tradition) continue
                if ((perDay[g.rank] ?? 0) <= 0) continue
                granted.push({ id: `spell:${g.spell}`, rank: g.rank, from: sub.name })
            }
        }
        if (known?.perRank && GIFTS_IN_TABLE.has(cls.name.toLowerCase())) {
            for (const g of granted) known.perRank[g.rank] = Math.max(0, (known.perRank[g.rank] ?? 0) - 1)
        }
    }
    const book = known?.kind === 'book' ? known : undefined
    let restricted: Caster['restricted']
    const school = subclasses.find((e) => e.type === 'arcane-school')
    // Player Core pp. 192, 195, 200. A Teoria Unificada ganha uma 1ª magia em vez de vagas ou currículo.
    if (book && school?.id === 'arcane-school:arcane-school-21') book.spells = (book.spells ?? 0) + 1
    if (slug === 'wizard' && book && school?.curriculum?.length) {
        const optionsByRank = Object.fromEntries(school.curriculum.map(({ rank, spells }) => [rank, spells.map((id) => `spell:${id}`)]))
        const learnByRank: Record<number, number> = { 1: 2 }
        for (const [r, n] of perDay.entries()) if (r > 1 && r < 10 && n > 0) learnByRank[r] = 1
        book.curriculum = { ids: Object.values(optionsByRank).flat(), spells: Object.values(learnByRank).reduce((a, b) => a + b, 0), learnByRank, optionsByRank }
        const eligible = Object.fromEntries(perDay.map((_, r) => [r, r === 0 ? optionsByRank[0] ?? [] :
            Object.entries(optionsByRank).filter(([rank]) => Number(rank) > 0 && Number(rank) <= r).flatMap(([, ids]) => ids)]))
        restricted = { kind: 'curriculum', perDay: perDay.map((n, r) => n > 0 && r < 10 && eligible[r].length ? 1 : 0), optionsByRank: eligible }
    }
    const accessible: string[] = []
    let patronChoice: Caster['patronChoice']
    if (slug === 'witch') {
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
    if (slug === 'necromancer') {
        granted.push({ id: 'spell:spell-1552', rank: 1, from: cls.name })
        if (book) book.spells = (book.spells ?? 1) - 1
    }
    if (slug === 'cleric') {
        const legacyRefs: Record<string, string> = { Charm: 'spell:spell-1463', Enthrall: 'spell:spell-1516', Mislead: 'spell:spell-1605' }
        for (const name of ctx.deity?.deity?.clericSpells ?? []) {
            const id = ctx.spellByName?.(name)?.id ?? legacyRefs[name]
            if (id) accessible.push(id)
            else warnings.push({ code: 'DEITY_SPELL_UNKNOWN', level: 'info', ref: 'spells:class', message: tr(
                `Magia da divindade sem referência de catálogo: ${name}.`, `Deity spell without a catalog reference: ${name}.`) })
        }
    }
    if (restricted) for (const [r, count] of restricted.perDay.entries()) perDay[r] += count
    const bonus = state.spellcasting?.class?.bonusSlots ?? {}
    for (const [rank, extra] of Object.entries(bonus)) perDay[Number(rank)] = (perDay[Number(rank)] ?? 0) + extra
    const prof = ctx.spellRank > 0 ? ctx.level + 2 * ctx.spellRank : 0
    const caster: Caster = {
        key: 'class', name: cls.name, tradition, type: casting.type, attribute, rank: ctx.spellRank, perDay,
        dc: 10 + prof + ctx.mod[attribute], attack: prof + ctx.mod[attribute],
        spellbook: casting.type === 'prepared' && SPELLBOOK_CLASSES.has(slug), source: row.source, known,
        ...(granted.length ? { granted } : {}), restricted, accessible, patronChoice,
    }
    const signatureFeature = cls.class?.features?.find((f) => /signature spells/i.test(f.name))
    const signatureLevel = signatureFeature?.level ?? 3
    if (caster.type === 'spontaneous' && ctx.level >= signatureLevel) {
        caster.signatureRanks = castableRanks(caster)
        resolveSignatures(caster, state, ctx.spells, warnings, /unlimited signature/i.test(signatureFeature?.name ?? ''))
    }
    const font = slug === 'cleric' ? divineFont(caster, state, ctx.deity, ctx.level, ctx.taken ?? [], ctx.spells, pending, warnings, used) : undefined
    return font ? [caster, font] : [caster]

}

function castableRanks(caster: Caster): number[] {
    return caster.perDay.flatMap((n, rank) => n > 0 && rank > 0 ? [rank] : [])
}

function resolveSignatures(caster: Caster, state: BuildState, spells: ((id: string) => RuleEntry | undefined) | undefined, warnings: Warning[], unlimited = false) {
    const choices = state.spellcasting?.[caster.key]
    if (!unlimited && choices?.signature === undefined) return
    const rankMap = new Map<number, string[]>()
    for (const rank of caster.signatureRanks ?? castableRanks(caster)) {
        rankMap.set(rank, [...(choices?.repertoire?.[rank] ?? []), ...(caster.granted ?? []).filter((g) => g.rank === rank).map((g) => g.id)])
    }
    const ids = unlimited ? [...rankMap.values()].flat() : choices?.signature ?? []
    caster.signatures = []
    const used = new Set<number>()
    for (const id of new Set(ids)) {
        const learned = [...rankMap].find(([rank, list]) => list.includes(id) && (caster.signatureCount !== undefined || unlimited || !used.has(rank)))?.[0]
        const max = caster.signatureCount ?? Infinity
        if (!learned || caster.signatures.length >= max) {
            warnings.push({ code: 'SIGNATURE_INVALID', level: 'warn', ref: `spells:${caster.key}:signature`, message: tr(
                'Há uma assinatura sem vaga ou fora do repertório neste nível.', 'A signature spell has no available choice or is outside the repertoire at this level.') })
            continue
        }
        used.add(learned)
        const entry = spells?.(id)
        caster.signatures.push({ id, learnedRank: learned, ranks: castableRanks(caster).filter((r) => r >= (entry?.spell?.rank ?? entry?.level ?? learned)) })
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
    if (!deity?.deity && imported && Object.values(state.spellcasting?.['class:font']?.prepared ?? {}).flat().some(
        (id) => id === ids[imported] || spells?.(id)?.name.toLowerCase() === imported,
    )) {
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

/** Escolhas de magia por conjurador: avisos de contagem e de tradição/rank. */
export function checkSpellChoices(state: BuildState, casters: Caster[], spells: (id: string) => RuleEntry | undefined,
    pending: Pending[], warnings: Warning[], level = 1) {
    for (const caster of casters) {
        const choices = state.spellcasting?.[caster.key] ?? {}
        const lists = caster.type === 'spontaneous' ? choices.repertoire ?? {} : caster.automaticPrepared ?? choices.prepared ?? {}
        const bookIds = new Set([...(choices.spellbook ?? []), ...(caster.granted ?? []).map((g) => g.id)])
        const curriculumKey = `${caster.key}:curriculum`
        const curriculum = state.spellcasting[curriculumKey]?.prepared ?? {}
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
                key: restrictedRef, label: tr(`Currículo: rank ${rank}`, `Curriculum: rank ${rank}`), level, missing: restrictedCount - restrictedChoices.length,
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
                if (!granted && !caster.accessible?.includes(spell.id) && caster.tradition && !(spell.spell?.traditions ?? []).some((t) => t.toLowerCase() === caster.tradition)) {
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
            const missing = caster.signatureCount - (caster.signatures?.length ?? 0)
            if (missing > 0) pending.push({ key: `spells:${caster.key}:signature`, label: tr('Magias de assinatura', 'Signature spells'), level, missing })
        } else if (caster.signatureRanks) {
            for (const rank of caster.signatureRanks) if (!caster.signatures?.some((entry) => entry.learnedRank === rank)) pending.push({
                key: `spells:${caster.key}:signature:${rank}`, label: tr(`Assinatura de rank ${rank}`, `Rank ${rank} signature spell`), level, missing: 1,
            })
        }
        if (caster.known?.kind === 'book') {
            const book = [...new Set((choices.spellbook ?? []).map((id) => spells(id)?.id ?? id))]
                .filter((id) => !caster.granted?.some((g) => g.id === id))
            const cantrips = book.filter((id) => spells(id)?.spell?.cantrip).length
            let fromCurriculum = 0
            for (const [rank, want] of Object.entries(caster.known.curriculum?.learnByRank ?? {})) {
                const have = book.filter((id) => caster.known?.curriculum?.optionsByRank[Number(rank)]?.includes(id)).length
                fromCurriculum += Math.min(want, have)
                if (!caster.known.curriculum?.optionsByRank[Number(rank)]?.length) warnings.push({
                    code: 'SPELL_CURRICULUM_DATA', level: 'info', ref: `spells:${caster.key}:book:curriculum:${rank}`,
                    message: tr(`O catálogo ainda não lista o currículo de rank ${rank}.`, `The catalog does not list the rank ${rank} curriculum yet.`),
                })
                else if (have < want) pending.push({ key: `spells:${caster.key}:book:curriculum:${rank}`,
                    label: tr(`Aprender currículo do rank ${rank}`, `Learn rank ${rank} curriculum spells`), level, missing: want - have })
            }
            const leveled = book.length - cantrips - fromCurriculum
            for (const [key, have, want] of [
                ['cantrips', cantrips, caster.known.cantrips ?? 0], ['spells', leveled, caster.known.spells ?? 0],
            ] as const) if (have < want) pending.push({ key: `spells:${caster.key}:book:${key}`,
                label: caster.known.name, level, missing: want - have })
            if (cantrips > (caster.known.cantrips ?? 0) || leveled > (caster.known.spells ?? 0)) {
                warnings.push({ code: 'SPELLBOOK_SIZE', level: 'info', ref: `spells:${caster.key}`, message: tr(
                    `${caster.known.name}: ${cantrips} truques e ${leveled} magias; a regra dá ${caster.known.cantrips} e ${caster.known.spells}. O resto precisa vir de Aprender Magia, talento ou subclasse.`,
                    `${caster.known.name}: ${cantrips} cantrips and ${leveled} spells; the rule gives ${caster.known.cantrips} and ${caster.known.spells}. The rest must come from Learn a Spell, a feat or the subclass.`) })
            }
        }
    }
}

/** Foco: as magias de foco concedidas (pelo GrantItem de talentos e características) e o pool (Player Core pg. 298). */
export function compileFocus(granted: RuleEntry[], level: number): FocusInfo {
    const unique = [...new Map(granted.filter((s) => s.spell?.focus || (s.traits ?? []).includes('Focus')).map((s) => [s.id, s])).values()]
    const cantrips = unique.filter((s) => s.spell?.cantrip || (s.traits ?? []).includes('Cantrip'))
    const spells = unique.filter((s) => !cantrips.includes(s))
    return { spells, cantrips, points: Math.min(3, spells.length), heightened: Math.ceil(level / 2), granted: [], choices: [] }
}

/** Tabela de arquétipo (Player Core pg. 215): nível → rank do espaço, por patamar (Basic, Expert, Master). */
export interface ArchetypeSlotTable { basic?: Record<string, number>; expert?: Record<string, number>; master?: Record<string, number> }

/**
 * Conjuradores de arquétipo (Player Core pg. 215): a dedicação dá os truques, a tradição e o atributo (texto da AON,
 * `feat.casting`); Basic/Expert/Master <Classe> Spellcasting dão os espaços da tabela e perito/mestre.
 */
export function compileArchetypeCasters(state: BuildState, taken: { entry: RuleEntry; slot: string }[], ctx: {
    classArchetype?: string
    level: number
    mod: Record<AttributeKey, number>
    keyAttribute: AttributeKey | null
    table?: ArchetypeSlotTable
    classByName: (name: string) => RuleEntry | undefined
    subclassFor?: (slot: string) => RuleEntry | undefined
    spells?: (id: string) => RuleEntry | undefined
}, pending: Pending[], warnings: Warning[], used: Set<string>): Caster[] {
    const names = new Set(taken.map((t) => t.entry.name.toLowerCase()))
    const out: Caster[] = []
    const takenIds = new Set(taken.map((t) => t.entry.id))
    for (const { entry, slot } of taken) {
        // War of Immortals pp. 60–61: a escolha de tradição da dedicação também dá o treino da perícia.
        const bloodrager = ctx.classArchetype === BLOODRAGER && entry.id === CLASS_ARCHETYPES[BLOODRAGER].dedication
        const casting = bloodrager
            ? { className: 'Bloodrager', type: 'spontaneous' as const, attribute: 'cha' as const, cantrips: 2, tradition: undefined }
            : entry.feat?.casting
        if (!casting?.type || !casting.className) continue
        const cls = casting.className
        const slug = cls.toLowerCase().replace(/[^a-z0-9]+/g, '-')
        const key = `archetype:${slug}`
        let tradition = (casting.tradition as Tradition | undefined) ?? null
        if (bloodrager) {
            const skill = state.choices[`${slot}/choice:skill`]
            if (skill && 'value' in skill) tradition = skill.value === 'arcana' ? 'arcane' : skill.value === 'religion' ? 'divine' : null
        } else if (!tradition) {
            const subclass = ctx.subclassFor?.(slot)
            if (subclass) tradition = subclassTradition(subclass, state, slot) ?? null
            const options = ctx.classByName(cls)?.class?.casting?.traditions ?? []
            const choiceKey = `spell-tradition-${slug}`
            used.add(choiceKey)
            if (!tradition && options.length === 1) tradition = options[0] as Tradition
            if (!tradition) {
                const raw = state.choices[choiceKey]
                if (raw && 'value' in raw && (TRADITIONS as string[]).includes(raw.value)) tradition = raw.value as Tradition
                else pending.push({ key: choiceKey, label: tr(`Tradição do arquétipo ${cls}`, `${cls} archetype tradition`), level: 1, missing: 1 })
            }
        }
        const attribute = casting.attribute ?? ctx.keyAttribute ?? 'cha'
        if (!casting.attribute) warnings.push({ code: 'ARCHETYPE_ATTRIBUTE', level: 'info', ref: 'spells', message: tr(`${cls} (arquétipo): atributo de conjuração assumido como o atributo-chave; confira.`, `${cls} (archetype): spellcasting attribute assumed to be the key attribute; check it.`) })
        const tiers = ['basic', 'expert', 'master'] as const
        const bloodMagic = { basic: 'feat:feat-7241', expert: 'feat:feat-7245', master: 'feat:feat-7246' }
        const perDay = Array.from({ length: 11 }, () => 0)
        perDay[0] = casting.cantrips ?? 0
        let rank: Rank = 1
        for (const tier of tiers) {
            const hasTier = bloodrager ? takenIds.has(bloodMagic[tier]) : names.has(`${tier} ${cls.toLowerCase()} spellcasting`)
            if (!hasTier) continue
            if (tier === 'expert') rank = Math.max(rank, 2) as Rank
            if (tier === 'master') rank = Math.max(rank, 3) as Rank
            for (const [lvl, r] of Object.entries(ctx.table?.[tier] ?? {})) if (Number(lvl) <= ctx.level) perDay[r] = Math.max(perDay[r], 1)
        }
        if (bloodrager && takenIds.has(bloodMagic.master)) {
            for (let r = 1; r < perDay.length; r++) if (perDay[r]) perDay[r]++
        }
        // Repertório de arquétipo (Basic Bard Spellcasting, Player Core pg. 216): os truques da dedicação e uma magia por
        // rank em que o arquétipo dá espaço.
        const repertoire = casting.type === 'spontaneous' ? perDay.map((n, r) => (r === 0 ? n : n > 0 ? 1 : 0)) : undefined
        // Arcane Breadth e afins (Player Core pg. 223): +1 em cada rank de espaço, menos os dois mais altos; o Breadth
        // de repertório (Occult, Bloodline, Mysterious) também soma uma magia ao repertório nesses ranks.
        const breadth = taken.find((t) => t.entry.feat?.breadth?.className.toLowerCase() === cls.toLowerCase())?.entry.feat?.breadth
        if (breadth) {
            const ranks = perDay.map((n, r) => (r > 0 && n > 0 ? r : 0)).filter(Boolean)
            for (const r of ranks.slice(0, -2)) {
                perDay[r]++
                if (repertoire && breadth.repertoire) repertoire[r]++
            }
        }
        const prof = ctx.level + 2 * rank
        const caster: Caster = {
            key, name: `Archetype ${cls}`, tradition, type: casting.type, attribute, rank, perDay,
            dc: 10 + prof + ctx.mod[attribute], attack: prof + ctx.mod[attribute],
            spellbook: casting.type === 'prepared' && SPELLBOOK_CLASSES.has(cls.toLowerCase()), source: 'Player Core pg. 215',
            ...(repertoire && !bloodrager ? { known: { kind: 'repertoire' as const, name: tr('Repertório', 'Repertoire'), source: 'Player Core pg. 215', perRank: repertoire } } : {}),
        }
        if (repertoire && !bloodrager) {
            const count = [2, 4, 7].filter((r) => perDay[r] > 0).length
            if (count) {
                caster.signatureCount = count
                resolveSignatures(caster, state, ctx.spells, warnings)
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
}, pending: Pending[], warnings: Warning[], used: Set<string>, missing: Set<string>): InnateCaster[] {
    const rank: Rank = ctx.level >= 12 ? 2 : 1
    const out: InnateCaster[] = []
    const seen = new Set<string>()
    for (const { entry, level: at } of sources) {
        if (!entry.innate?.length || seen.has(entry.id)) continue
        seen.add(entry.id)
        // Uma fonte pode dar duas tradições (Undead Hunter: divina e arcana): um conjurador por tradição.
        const byTradition = new Map<string, InnateCaster>()
        entry.innate.forEach((grant, g) => {
            if (grant.minLevel !== undefined && ctx.level < grant.minLevel) return
            const base = `${entry.id}:${g}`
            // Tradição: a do texto, a da lista, ou a escolhida pelo jogador.
            let tradition = (grant.tradition ?? grant.list?.tradition ?? null) as Tradition | null
            let traditionChoice: InnateChoice['tradition']
            const options = (grant.list?.traditions ?? []).filter((t): t is Tradition => (TRADITIONS as string[]).includes(t))
            if (!tradition && options.length) {
                const key = `innate-tradition:${base}`
                used.add(key)
                const raw = state.choices[key]
                const chosen = raw && 'value' in raw && (options as string[]).includes(raw.value) ? raw.value as Tradition : undefined
                tradition = chosen ?? null
                traditionChoice = { key, options, chosen }
                if (!chosen) pending.push({ key, label: tr(`${entry.name}: tradição da magia inata`, `${entry.name}: innate spell tradition`), level: at, missing: 1 })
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
            if (grant.spells?.length && !grant.choose) ids = grant.spells.map((s) => `spell:${s}`)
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
                let r = grant.rank ?? (cantrip || grant.mythic ? Math.ceil(ctx.level / 2) : spell.spell?.rank ?? spell.level ?? 1)
                for (const h of grant.heighten ?? []) {
                    if (h.level !== undefined && ctx.level >= h.level) r = Math.max(r, h.rank)
                    if (h.skill && h.skillRank !== undefined && ctx.skillRank(h.skill) >= h.skillRank) r = Math.max(r, h.rank)
                }
                caster.spells.push({ id: spell.id, rank: r, uses: grant.uses })
            }
        })
    }
    return out
}
