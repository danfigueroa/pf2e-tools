import { dedicationEidolon } from './summoner'
import type { SpecialCompanionResult, CompanionOption } from '../../../pathbuilder/companionBlock'
// Player Core pp. 206–212 (Animal Companions, Familiars). As origens e a progressão de cada uma: `companionSources.ts`.
// AON: Rules.aspx?ID=149 (companheiro: jovem, maduro, ágil/feroz, especializado) e ID=160 (familiar: duas habilidades por dia),
// Classes.aspx?ID=38 (Bruxa, Familiar: duas habilidades extras no 1º nível, uma patrono sempre ativa, mais uma no 6º, 12º e 18º),
// Feats.aspx?ID=4717 (Enhanced Familiar: quatro em vez de duas), ArcaneThesis.aspx?ID=7 (Improved Familiar Attunement).
import { tr } from '../../../i18n'
import {
    ABILITY_NEEDS, FREE_ANIMAL_LEVELS, MAX_ANIMALS, TRAIT_ABILITIES, advancesAll, animalLine, bareName, familiarBase, familiarSource, stageOf,
    type Stage, type StageStep,
} from './companionSources'
import { SPECIFIC_ONLY, SPECIFIC_REQUIRED } from './familiarRules.gen'
import type { BuildState, CompanionChoice } from '../types'
import type { RuleEntry } from '../rules/types'
import type { TakenFeat } from './feats'
import type { Pending, RulesIndex, Warning } from './types'

type Kind = Exclude<CompanionChoice['kind'], 'other'>
type Origin = { name: string; level: number; ref: string }
export interface CompanionRequirement {
    key: string
    kind: Kind
    activeKey?: string
    special?: SpecialCompanionResult
    origins: Origin[]
    type?: string
    abilities: number
    /** Habilidades que a origem já dá sem escolha (a exclusiva do patrono da Bruxa, sempre ativa). */
    granted: { count: number; label: string } | null
    /** Origem só de talento: não há decisão obrigatória, a configuração é livre. */
    optional: boolean
    mature: boolean
    incredible: boolean
    specializations: number
    /** Os estágios do companheiro animal: qual talento abre cada um, em que nível, e se já abriu. */
    steps: (StageStep & { done: boolean })[]
    /** Habilidades que o familiar tem sempre, fora do limite. */
    always: string[]
    /** Uma destas não conta no limite (plant ou fungus do Leshy Familiar). */
    freeOne: string[]
    /** Quantas habilidades a menos o familiar específico exige (Improved Familiar). */
    relief: number
    /** Próximo nível em que a origem soma uma habilidade (Witch e Improved Familiar Attunement). */
    nextLevel?: number
    notes: string[]
}

export const companionLabels: Record<CompanionChoice['kind'], string> = {
    animal: tr('Companheiro animal', 'Animal companion'), familiar: tr('Familiar', 'Familiar'),
    eidolon: tr('Eidolon', 'Eidolon'), construct: tr('Companheiro construto', 'Construct companion'),
    other: tr('Outro companheiro', 'Other companion'),
}

/** O primeiro de cada tipo tem a chave de sempre; os outros companheiros animais, `companion:animal:2`… */
export const companionKey = (kind: Kind, n = 1) => `companion:${kind}${n > 1 ? `:${n}` : ''}`
const newRequirement = (kind: Kind, n = 1, type?: string): CompanionRequirement => ({ key: companionKey(kind, n), kind, origins: [], abilities: 0, granted: null,
    optional: false, mature: false, incredible: false, specializations: 0, steps: [], always: [], freeOne: [], relief: 0, notes: [], ...(type ? { type } : {}) })
// Ordens do druida que concedem o talento (Player Core, Druidic Order): Animal → Animal Companion; Leaf → Leshy Familiar.
const orderGrants: Record<string, [Kind, string]> = { animal: ['animal', 'Animal Companion'], leaf: ['familiar', 'Leshy Familiar'],
    // Variantes de Leaf (Severed at the Root pg. 72).
    cultivation: ['familiar', 'Leshy Familiar'], spore: ['familiar', 'Leshy Familiar'] }

type Source = { name: string; level: number; ref: string }

/**
 * Companheiros animais: um só ("You can have only one animal companion at a time", Player Core pg. 206), salvo as origens
 * que dizem dar outro (Beastmaster, Undead Master, Mammoth Lord, Additional Companion), até quatro.
 */
function animalRequirements(origins: Origin[], sources: Source[], className?: string): CompanionRequirement[] {
    const out: CompanionRequirement[] = []
    const lineOf = (o: Origin) => animalLine(o.name, className)!
    for (const origin of [...origins.filter((o) => !lineOf(o).extra), ...origins.filter((o) => lineOf(o).extra)]) {
        const extra = !!lineOf(origin).extra
        if (out.length && (!extra || out.length >= MAX_ANIMALS)) { out[0].origins.push(origin); continue }
        const r = newRequirement('animal', out.length + 1)
        r.origins.push(origin)
        // "this feat can grant you a second animal companion": quem já tem um não é obrigado a ter o segundo.
        r.optional = extra && out.length > 0
        out.push(r)
    }
    const advances = sources.flatMap((s) => { const stage = stageOf(s.name); return stage ? [{ ...s, stage }] : [] })
    const extraSpecialization = sources.filter((s) => bareName(s.name) === 'reincarnated companion').length
    for (const r of out) {
        const steps = r.origins.map(lineOf).find((l) => l.steps.length)?.steps ?? []
        const mine = advances.filter((a) => out.length === 1 || advancesAll(a.name)
            || r.origins.some((o) => lineOf(o).steps.some((s) => bareName(s.feat) === bareName(a.name)))
            // Talento que não é da linha de nenhum deles: vale para o primeiro.
            || (r === out[0] && !out.some((x) => x.origins.some((o) => lineOf(o).steps.some((s) => bareName(s.feat) === bareName(a.name))))))
        const has = (stage: Stage) => mine.some((a) => a.stage === stage) || r.origins.some((o) => lineOf(o).starts?.includes(stage))
        r.mature = has('mature')
        r.incredible = r.mature && has('incredible')
        r.specializations = Math.min(3, (r.incredible ? mine.filter((a) => a.stage === 'specialized').length : 0) + extraSpecialization)
        r.steps = steps.map((s) => {
            const by = mine.find((a) => a.stage === s.stage)
            return { ...s, ...(by ? { feat: by.name, level: by.level } : {}), done: s.stage === 'mature' ? r.mature : s.stage === 'incredible' ? r.incredible : r.specializations > 0 }
        })
    }
    return out
}

const isAdvance = (e?: RuleEntry) => e?.type === 'animal-companion-advanced' && !/^mature/i.test(e.name)
const same = (list: string[], name?: string) => !!name && list.some((x) => x.toLowerCase() === name.toLowerCase())

/** Quantas habilidades à escolha cabem no familiar: as por dia, menos as que o familiar específico já ocupa. */
export function familiarLimit(r: CompanionRequirement | undefined, c: CompanionChoice): { limit: number; required?: number; short: number } {
    const daily = r?.abilities ?? 2
    if (!c.type) return { limit: Math.max(0, daily - (r?.granted?.count ?? 0)), short: 0 }
    const required = Math.max(0, (SPECIFIC_REQUIRED[c.type.split(':')[1]] ?? daily) - (r?.relief ?? 0))
    return { limit: Math.max(0, daily - required), required, short: Math.max(0, required - daily) }
}

/** As habilidades escolhidas que contam no limite (fora as de sempre e a que a origem dá de graça). */
export function countedAbilities(r: CompanionRequirement | undefined, c: CompanionChoice, get: (id: string) => RuleEntry | undefined) {
    let free = !!r?.freeOne.length
    return [...new Map(Object.entries(c.choices).flatMap(([key, v]) => {
        const entry = 'id' in v ? get(v.id) : undefined
        if (entry?.type !== 'familiar-ability' || SPECIFIC_ONLY.has(entry.aon?.id ?? '') || same(r?.always ?? [], entry.name)) return []
        if (free && same(r!.freeOne, entry.name)) { free = false; return [] }
        return [[entry.id, { key, entry }] as const]
    })).values()]
}

/** O que dá para acrescentar agora ao companheiro. Sem origem (o mestre deu), o menor nível em que alguma linha chega lá. */
export function animalLimits(r: CompanionRequirement | undefined, level: number) {
    return r ? { mature: r.mature, incredible: r.incredible, specializations: r.specializations }
        : { mature: level >= FREE_ANIMAL_LEVELS.mature, incredible: level >= FREE_ANIMAL_LEVELS.incredible, specializations: level >= FREE_ANIMAL_LEVELS.specialized ? 1 : 0 }
}

/** Habilidade que só vem com um familiar específico: não se escolhe avulsa. */
export const pickableAbility = (e: RuleEntry) => e.type === 'familiar-ability' && !SPECIFIC_ONLY.has(e.aon?.id ?? '')

export function compileCompanions(state: BuildState, cls: RuleEntry | undefined, taken: TakenFeat[],
    classChoices: { key: string; type: string; chosen?: string; level: number }[], rules: RulesIndex, pending: Pending[], warnings: Warning[],
) {
    const special = new Map<Kind, CompanionRequirement>()
    const animals: Origin[] = [], familiars: Origin[] = []
    const add = (list: Origin[], origin: Origin) => {
        // O mesmo talento chega pela ordem e pela concessão do catálogo: uma origem só. Additional Companion se repete.
        if (/^additional companion$/i.test(origin.name) ? !list.some((o) => o.ref === origin.ref)
            : !list.some((o) => o.ref === origin.ref || o.name.toLowerCase() === origin.name.toLowerCase())) list.push(origin)
        else {
            // Fica a vaga da subclasse, que obriga a configurar: a ordem Leaf começa com o familiar (Player Core pg. 125).
            const known = list.find((o) => o.name.toLowerCase() === origin.name.toLowerCase())
            if (known && origin.ref.startsWith('class-choice:')) known.ref = origin.ref
        }
    }
    const grant = (kind: Kind, origin: Origin, type?: string) => {
        if (kind === 'animal') return add(animals, origin)
        if (kind === 'familiar') return add(familiars, origin)
        const current = special.get(kind) ?? newRequirement(kind, 1, type)
        if (type) current.type = type
        add(current.origins, origin)
        special.set(kind, current)
    }
    const sources: Source[] = [
        ...(cls?.class?.features ?? []).filter((f) => f.level <= state.level).map((f) => ({ name: f.name, level: f.level, ref: 'class' })),
        // Talento com pré-requisito em falta já tem o aviso dele e concede assim mesmo, como o resto do motor.
        ...taken.filter((f) => !f.limited).map((f) => ({ name: f.entry.name, level: f.level, ref: f.slot })),
    ]
    for (const source of sources) {
        if (animalLine(source.name, cls?.name)) grant('animal', source)
        if (familiarSource(source.name)) grant('familiar', source)
        if (/^prototype companion$/i.test(source.name)) grant('construct', source)
    }
    let patron: string | undefined
    for (const slot of classChoices) {
        if (slot.level > state.level || !slot.chosen) continue
        const type = rules.get(slot.chosen)
        if (slot.type === 'arcane-thesis' && type?.name === 'Improved Familiar Attunement') {
            const origin = { name: type.name, level: slot.level, ref: slot.key }
            grant('familiar', origin)
            sources.push(origin)
        }
        if (slot.type === 'patron') patron = type?.name
        const order = slot.type === 'druidic-order' ? orderGrants[(type?.name ?? '').toLowerCase()] : undefined
        if (order) grant(order[0], { name: order[1], level: slot.level, ref: slot.key })
        if (slot.type === 'eidolon') grant('eidolon', { name: type?.name ?? companionLabels.eidolon, level: slot.level, ref: slot.key }, slot.chosen)
        if (slot.type === 'innovation' && /^construct( innovation)?$/i.test(type?.name ?? '')) {
            grant('construct', { name: type!.name, level: slot.level, ref: slot.key }, slot.chosen)
        }
    }
    // Summoner Dedication (Impossible Magic pg. 91): "You gain an eidolon".
    const bonded = dedicationEidolon(taken)
    if (bonded && bonded.level <= state.level && !special.has('eidolon')) grant('eidolon', { name: bonded.entry.name, level: bonded.level, ref: bonded.slot }, bonded.entry.id)
    // Quem pega o Animal Companion pela Ranger Dedication cresce pelos talentos do Ranger (Player Core pp. 159–162 e 220).
    const byRanger = cls?.name !== 'Druid' && sources.some((s) => /^ranger dedication$/i.test(s.name)) && !sources.some((s) => /^druid dedication$/i.test(s.name))
    const requirements: CompanionRequirement[] = [...animalRequirements(animals, sources, byRanger ? 'Ranger' : cls?.name)]
    if (familiars.length) {
        const r = newRequirement('familiar')
        r.origins = familiars
        const witch = cls?.name === 'Witch' && familiars.some((o) => o.ref === 'class')
        const attunement = familiars.some((o) => /^improved familiar attunement$/i.test(o.name))
        // Duas por dia (Rules 160); Enhanced Familiar: quatro. Bruxa: duas extras no 1º nível (a exclusiva do patrono, sempre
        // ativa, e uma comum; Player Core p. 178), uma a mais no 6º, 12º e 18º. A versão legada (APG p. 94) dava uma extra no 1º.
        // Improved Familiar Attunement: uma extra, que sobe no 6º, 12º e 18º.
        const milestones = Math.min(3, Math.floor(state.level / 6))
        const extra = witch ? (cls?.remaster === false ? 1 : 2) + milestones : attunement ? 1 + milestones : 0
        r.abilities = familiarBase(familiars.map((o) => o.name), sources.map((s) => s.name)) + extra
        r.granted = witch && cls?.remaster !== false ? { count: 1, label: patron ?? tr('a escolher', 'to be chosen') } : null
        r.optional = !witch && !attunement && !familiars.some((o) => o.ref === 'class' || o.ref.startsWith('class-choice:'))
        if ((witch || attunement) && milestones < 3) r.nextLevel = (milestones + 1) * 6
        const from = familiars.flatMap((o) => familiarSource(o.name) ?? [])
        r.always = [...new Set(from.flatMap((f) => f.always ?? []))]
        r.freeOne = [...new Set(from.flatMap((f) => f.freeOne ?? []))]
        r.notes = from.flatMap((f) => f.note ?? [])
        // "you must create a fungus leshy" (Severed at the Root pg. 72).
        if (classChoices.some((s) => s.type === 'druidic-order' && s.chosen && rules.get(s.chosen)?.name === 'Spore')) {
            r.freeOne = ['Fungus']
            r.notes.push(tr('Pela ordem Spore, o familiar é um leshy de fungo.', 'The Spore order makes your familiar a fungus leshy.'))
        }
        // As três habilidades moram no texto do talento, não na lista de habilidades de familiar da AON.
        if (sources.some((s) => /^leshy familiar secrets$/i.test(s.name))) r.notes.push(tr(
            'Leshy Familiar Secrets: por dia, mais uma entre Grasping Tendrils, Purify Air e Verdant Burst, fora do limite (Player Core pg. 130). Anote a do dia.',
            'Leshy Familiar Secrets: each day, one more from Grasping Tendrils, Purify Air, and Verdant Burst, outside the limit (Player Core pg. 130). Note the one for the day.'))
        r.relief = sources.some((s) => bareName(s.name) === 'improved familiar') ? 2 : 0
        requirements.push(r)
    }
    requirements.push(...special.values())

    const active: CompanionChoice[] = state.companions.filter((c) => !c.key.startsWith('companion:'))
    const issue = (key: string, message: string) => warnings.push({ code: 'COMPANION_CONFIGURATION', level: 'warn', ref: key, message })
    for (const c of state.companions.filter((choice) => choice.key.startsWith('companion:'))) {
        if (!requirements.some((r) => r.key === c.key && r.kind === c.kind)) {
            issue(c.key, tr('A origem deste companheiro foi removida. A configuração está guardada e seus efeitos estão suspensos.',
                'This companion’s source was removed. Its configuration is saved and its effects are suspended.'))
        }
    }
    for (const r of requirements) {
        const bound = state.companions.find((c) => c.key === r.key && c.kind === r.kind)
        const old = active.find((c) => c.kind === r.kind)
        const c = bound ?? old
        if (old && !bound) active.splice(active.indexOf(old), 1)
        const level = Math.min(...r.origins.map((o) => o.level))
        const need = (label: string, missing = 1) => { if (!r.optional) pending.push({ key: r.key, label, level, missing }) }
        if (!c || (r.kind === 'animal' && !c.type)) {
            need(companionLabels[r.kind])
            continue
        }

        const selected = Object.entries(c.choices).filter(([, value]) => 'id' in value)
        const take = (type: string, limit: number) => [...new Map(selected.filter(([, v]) => 'id' in v && rules.get(v.id)?.type === type)
            .map((pair) => ['id' in pair[1] ? pair[1].id : '', pair])).values()].slice(0, limit)
        let choices = c.choices
        if (r.kind === 'familiar') {
            const { limit, required, short } = familiarLimit(r, c)
            const counted = countedAbilities(r, c, (id) => rules.get(id))
            const kept = c.type ? counted : counted.slice(0, limit)
            // Leshy Familiar: "your choice of either the plant or fungus familiar ability" (Player Core pg. 127).
            const free = r.freeOne.length > 0 && !selected.some(([, v]) => 'id' in v && same(r.freeOne, rules.get(v.id)?.name))
            if (!c.type && free) need(r.freeOne.join(tr(' ou ', ' or ')))
            if (!c.type && kept.length < limit) need(tr('Habilidades do familiar', 'Familiar abilities'), limit - kept.length)
            if (short) issue(r.key, tr(`${rules.get(c.type)?.name ?? c.name} exige ${required} habilidades por dia; este familiar tem ${r.abilities}.`,
                `${rules.get(c.type)?.name ?? c.name} requires ${required} abilities per day; this familiar has ${r.abilities}.`))
            else if (c.type && counted.length > limit) issue(r.key, tr(`${rules.get(c.type)?.name ?? c.name} já ocupa ${required} das ${r.abilities} habilidades: cabem mais ${limit}, e há ${counted.length}.`,
                `${rules.get(c.type)?.name ?? c.name} already uses ${required} of ${r.abilities} abilities: ${limit} more fit, and there are ${counted.length}.`))
            const over = new Set(counted.slice(kept.length).map((x) => x.key))
            const always = r.always.flatMap((name) => { const e = rules.byName(name, 'familiar-ability'); return e ? [[`always-${name.toLowerCase()}`, { id: e.id }] as const] : [] })
            // Sai o excedente; a mesma habilidade duas vezes, ou uma das de sempre, vale uma.
            const seen = new Set<string>(always.map(([, v]) => v.id))
            choices = Object.fromEntries([...always, ...Object.entries(c.choices).filter(([key, v]) => {
                if (!('id' in v)) return !!c.type
                const type = rules.get(v.id)?.type
                if (over.has(key) || seen.has(v.id) || (!c.type && type !== 'familiar-ability')) return false
                seen.add(v.id)
                return true
            })])
            if (!c.type) familiarNeeds(Object.values(choices).flatMap((v) => 'id' in v ? rules.get(v.id)?.name ?? [] : []), state.level, (message) => issue(r.key, message))
        } else if (r.kind === 'animal') {
            // Nimble ou savage; Indomitable e Unseen são os de Mammoth Lord e outros suplementos.
            const incredible = r.incredible ? take('animal-companion-advanced', selected.length).find(([, v]) => 'id' in v && isAdvance(rules.get(v.id))) : undefined
            const specializations = take('animal-companion-specialization', r.specializations)
            const missing = Number(r.incredible && !incredible) + r.specializations - specializations.length
            if (missing > 0) need(tr('Avanços do companheiro animal', 'Animal companion advancements'), missing)
            choices = {
                ...Object.fromEntries([...(incredible ? [incredible] : []), ...specializations]),
                ...(r.mature ? { mature: { value: 'true' } } : {}),
                ...(c.choices.barding && 'value' in c.choices.barding ? { barding: c.choices.barding } : {}),
            }
        }
        const duplicate = (v: CompanionChoice['choices'][string]) => 'id' in v && Object.values(choices).some((x) => 'id' in x && x.id === v.id)
        if (selected.some(([key, v]) => !(key in choices) && !duplicate(v) && !('id' in v && r.mature && /^mature/i.test(rules.get(v.id)?.name ?? '')))) issue(r.key, tr('Escolhas excedentes ou sem concessão ficam guardadas para revisão.',
            'Choices over the limit or without a grant stay saved for review.'))
        active.push({ ...c, type: r.type ?? c.type, choices })
    }
    // Animal ou familiar sem origem nenhuma (rascunho antigo, importação): fica ativo para não perder a ficha, com aviso.
    for (const c of active) {
        if ((c.kind === 'animal' || c.kind === 'familiar') && !c.key.startsWith('companion:') && !requirements.some((r) => r.kind === c.kind)) {
            warnings.push({ code: 'COMPANION_NO_SOURCE', level: 'info', ref: c.key, message: tr(
                `${c.name}: nenhuma classe, talento ou arquétipo concede este companheiro. Confirme com o mestre.`,
                `${c.name}: no class, feat, or archetype grants this companion. Confirm with your GM.`) })
            const picks = Object.values(c.choices).flatMap((v) => 'id' in v ? rules.get(v.id) ?? [] : [])
            const limits = animalLimits(undefined, state.level)
            const over = c.kind === 'familiar' ? countedAbilities(undefined, c, (id) => rules.get(id)).length > familiarLimit(undefined, c).limit
                : picks.filter(isAdvance).length > Number(limits.incredible) || picks.filter((e) => e.type === 'animal-companion-specialization').length > limits.specializations
            if (over) issue(c.key, tr(`${c.name}: há escolhas além do que a regra dá neste nível.`, `${c.name}: there are more choices than the rules give at this level.`))
        }
    }
    return { companions: active, companionRequirements: requirements }
}

/** Avisa o que a habilidade exige e não tem (nome em inglês, o do catálogo). */
function familiarNeeds(names: string[], level: number, issue: (message: string) => void) {
    for (const name of names) {
        const need = ABILITY_NEEDS[name.toLowerCase()]
        const missing = need?.abilities?.filter((a) => !same(names, a)) ?? []
        if (missing.length) issue(tr(`${name} exige também a habilidade ${missing.join(' e ')}.`, `${name} also requires the ${missing.join(' and ')} ability.`))
        if (need?.level && level < need.level) issue(tr(`${name} exige o nível ${need.level}.`, `${name} requires level ${need.level}.`))
    }
    const traits = names.filter((n) => TRAIT_ABILITIES.has(n.toLowerCase()))
    if (traits.length > 1) issue(tr(`Só uma habilidade pode trocar o traço do familiar: ${traits.join(', ')}.`, `Only one ability can change the familiar’s trait: ${traits.join(', ')}.`))
}

export interface CompanionImpact {
    key: string
    name: string
    kind: CompanionChoice['kind']
    /** `suspended`: sem origem, nada vale. `trimmed`: parte das escolhas passou do limite atual. `active`: tudo vale. */
    status: 'active' | 'suspended' | 'trimmed'
    saved: number
    applied: number
}

/** O que cada configuração guardada faz hoje: aplicada, reduzida pela origem ou suspensa. Nada é apagado. */
export function companionImpacts(saved: CompanionChoice[], active: CompanionChoice[], requirements: CompanionRequirement[]): CompanionImpact[] {
    return saved.map((c) => {
        const live = active.find((a) => a.key === c.key)
        const count = (x?: CompanionChoice) => Object.values(x?.choices ?? {}).filter((v) => 'id' in v).length
        const bound = c.key.startsWith('companion:')
        const suspended = bound && !requirements.some((r) => r.key === c.key)
        const status = suspended ? 'suspended' : live && count(live) < count(c) ? 'trimmed' : 'active'
        return { key: c.key, name: c.name, kind: c.kind, status, saved: count(c), applied: suspended ? 0 : count(live) }
    })
}

/** Valores ativos; escolhas suspensas continuam guardadas para quando a origem voltar. */
export function companionValues(option: CompanionOption, choice?: CompanionChoice['choices'][string]): string[] {
    const saved = choice && 'value' in choice ? [choice.value] : choice && 'boosts' in choice ? choice.boosts
        : choice && 'skills' in choice ? choice.skills : option.defaultValue ? [option.defaultValue] : []
    return [...new Set(saved)].filter((value) => option.values.some((entry) => entry.value === value))
}
