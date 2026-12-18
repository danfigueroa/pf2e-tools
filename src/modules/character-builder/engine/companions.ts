// Player Core pp. 206–212 (Animal Companions, Familiars), pp. 128, 156, 179, 195 (progressão por origem).
import { tr } from '../../../i18n'
import type { BuildState, CompanionChoice } from '../types'
import type { RuleEntry } from '../rules/types'
import type { TakenFeat } from './feats'
import type { Pending, RulesIndex, Warning } from './types'

type Kind = Exclude<CompanionChoice['kind'], 'other'>
type Origin = { name: string; level: number; ref: string }
export interface CompanionRequirement {
    key: string
    kind: Kind
    origins: Origin[]
    type?: string
    abilities: number
    mature: boolean
    incredible: boolean
    specializations: number
}

export const companionLabels: Record<CompanionChoice['kind'], string> = {
    animal: tr('Companheiro animal', 'Animal companion'), familiar: tr('Familiar', 'Familiar'),
    eidolon: tr('Eidolon', 'Eidolon'), construct: tr('Companheiro construto', 'Construct companion'),
    other: tr('Outro companheiro', 'Other companion'),
}

export const companionKey = (kind: Kind) => `companion:${kind}`
const animalSources = /^(animal companion|beastmaster dedication|cavalier dedication|undead master dedication|steed ally)$/i
const familiarSources = /^(familiar|familiar master dedication|improved familiar attunement)$/i
const matureSources = /^(mature (animal companion|beastmaster companion|companion|undead companion)|impressive mount)$/i
const incredibleSources = /^(incredible (animal companion|beastmaster companion|companion|undead companion|mount)|nimble companion|savage companion)$/i
const specialSources = /^(specialized (animal companion|beastmaster companion|companion|undead companion|mount))$/i

export function compileCompanions(state: BuildState, cls: RuleEntry | undefined, taken: TakenFeat[],
    classChoices: { key: string; type: string; chosen?: string; level: number }[], rules: RulesIndex, pending: Pending[], warnings: Warning[],
) {
    const requirements = new Map<Kind, CompanionRequirement>()
    const grant = (kind: Kind, origin: Origin, type?: string) => {
        const key = companionKey(kind)
        const current = requirements.get(kind) ?? { key, kind, origins: [], abilities: 0, mature: false, incredible: false, specializations: 0, type }
        if (!current.origins.some((o) => o.ref === origin.ref)) current.origins.push(origin)
        requirements.set(kind, current)
    }
    const sources = [
        ...(cls?.class?.features ?? []).filter((f) => f.level <= state.level).map((f) => ({ name: f.name, level: f.level, ref: 'class' })),
        ...taken.filter((f) => !f.limited && f.prereq.result !== 'fail').map((f) => ({ name: f.entry.name, level: f.level, ref: f.slot })),
    ]
    for (const source of sources) {
        if (animalSources.test(source.name)) grant('animal', source)
        if (familiarSources.test(source.name)) grant('familiar', source)
        if (/^prototype companion$/i.test(source.name)) grant('construct', source)
    }
    for (const slot of classChoices) {
        if (slot.level > state.level || !slot.chosen) continue
        const type = rules.get(slot.chosen)
        if (slot.type === 'eidolon') grant('eidolon', { name: type?.name ?? companionLabels.eidolon, level: slot.level, ref: slot.key }, slot.chosen)
        if (slot.type === 'innovation' && /^construct( innovation)?$/i.test(type?.name ?? '')) {
            grant('construct', { name: type!.name, level: slot.level, ref: slot.key }, slot.chosen)
        }
    }
    const familiar = requirements.get('familiar')
    if (familiar) {
        const improved = sources.some((s) => /^enhanced familiar$/i.test(s.name))
        // A Witch escolhe três habilidades básicas; a quarta é a exclusiva do patrono (Player Core p. 179).
        const patron = cls?.name === 'Witch'
        const attunement = sources.some((s) => /^improved familiar attunement$/i.test(s.name))
        familiar.abilities = (improved ? 4 : 2) + (patron || attunement ? 1 + Math.floor(state.level / 6) : 0)
    }
    const animal = requirements.get('animal')
    if (animal) {
        animal.mature = sources.some((s) => matureSources.test(s.name))
        animal.incredible = animal.mature && sources.some((s) => incredibleSources.test(s.name))
        animal.specializations = animal.incredible ? Math.min(3, sources.filter((s) => specialSources.test(s.name)).length) : 0
    }

    const active: CompanionChoice[] = state.companions.filter((c) => !c.key.startsWith('companion:'))
    const issue = (key: string, message: string) => warnings.push({ code: 'COMPANION_CONFIGURATION', level: 'warn', ref: key, message })
    for (const c of state.companions.filter((choice) => choice.key.startsWith('companion:'))) {
        if (c.kind === 'other' || requirements.get(c.kind)?.key !== c.key) {
            issue(c.key, tr('A origem deste companheiro foi removida. A configuração está guardada e seus efeitos estão suspensos.',
                'This companion’s source was removed. Its configuration is saved and its effects are suspended.'))
        }
    }
    for (const r of requirements.values()) {
        const bound = state.companions.find((c) => c.key === r.key && c.kind === r.kind)
        const old = active.find((c) => c.kind === r.kind)
        const c = bound ?? old
        if (old) active.splice(active.indexOf(old), 1)
        const level = Math.min(...r.origins.map((o) => o.level))
        const need = (label: string, missing = 1) => pending.push({ key: r.key, label, level, missing })
        if (!c || (r.kind === 'animal' && !c.type)) {
            need(companionLabels[r.kind])
            continue
        }

        const selected = Object.entries(c.choices).filter(([, value]) => 'id' in value)
        const take = (type: string, limit: number) => [...new Map(selected.filter(([, v]) => 'id' in v && rules.get(v.id)?.type === type)
            .map((pair) => ['id' in pair[1] ? pair[1].id : '', pair])).values()].slice(0, limit)
        let choices = c.choices
        if (r.kind === 'familiar' && !c.type) {
            const abilities = take('familiar-ability', r.abilities)
            if (abilities.length < r.abilities) need(tr('Habilidades do familiar', 'Familiar abilities'), r.abilities - abilities.length)
            choices = Object.fromEntries(abilities)
        } else if (r.kind === 'animal') {
            const slots = Number(r.mature) + Number(r.incredible)
            const advanceChoices = take('animal-companion-advanced', selected.length)
            const named = (pattern: RegExp) => advanceChoices.find(([, value]) => 'id' in value && pattern.test(rules.get(value.id)?.name ?? ''))
            const mature = slots > 0 ? named(/^mature/i) : undefined
            const incredible = mature && slots > 1 ? named(/^(nimble|savage)/i) : undefined
            const advances = [mature, incredible].filter((choice): choice is NonNullable<typeof choice> => !!choice)
            const specializations = take('animal-companion-specialization', advances.length === 2 ? r.specializations : 0)
            const missing = slots - advances.length + r.specializations - specializations.length
            if (missing > 0) need(tr('Avanços do companheiro animal', 'Animal companion advancements'), missing)
            choices = Object.fromEntries([...advances, ...specializations])
        }
        if (Object.keys(choices).length < selected.length) issue(r.key, tr('Escolhas excedentes ou sem concessão ficam guardadas para revisão.',
            'Choices over the limit or without a grant stay saved for review.'))
        active.push({ ...c, type: r.type ?? c.type, choices })
    }
    return { companions: active, companionRequirements: [...requirements.values()] }
}
