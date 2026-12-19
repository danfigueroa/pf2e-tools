// Player Core pp. 206–212 (Animal Companions, Familiars), pp. 128, 156, 178-179, 195 (progressão por origem).
// AON: Rules.aspx?ID=149 (companheiro: jovem, maduro, ágil/feroz, especializado) e ID=160 (familiar: duas habilidades por dia),
// Classes.aspx?ID=38 (Bruxa, Familiar: duas habilidades extras no 1º nível, uma patrono sempre ativa, mais uma no 6º, 12º e 18º),
// Feats.aspx?ID=4717 (Enhanced Familiar: quatro em vez de duas), ArcaneThesis.aspx?ID=7 (Improved Familiar Attunement).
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
    /** Habilidades que a origem já dá sem escolha (a exclusiva do patrono da Bruxa, sempre ativa). */
    granted: { count: number; label: string } | null
    /** Origem só de talento: não há decisão obrigatória, a configuração é livre. */
    optional: boolean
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
// O catálogo mantém o sufixo de classe do nome (`Mature Animal Companion (Druid)`, `Familiar (Witch)`).
const suffix = '(?: \\((?:druid|ranger|witch|wizard)\\))?'
const names = (body: string) => new RegExp(`^(?:${body})${suffix}$`, 'i')
const animalSources = names('animal companion|beastmaster dedication|cavalier dedication|undead master dedication|steed ally')
const familiarSources = names('familiar|familiar master dedication|improved familiar attunement|leshy familiar')
const matureSources = names('mature (?:animal companion|beastmaster companion|companion|undead companion)|impressive mount')
const incredibleSources = names('incredible (?:animal companion|beastmaster companion|companion|undead companion|mount)|nimble companion|savage companion')
const specialSources = names('specialized (?:animal companion|beastmaster companion|companion|undead companion|mount)')
// Ordens do druida que concedem o talento (Player Core, Druidic Order): Animal → Animal Companion; Leaf → Leshy Familiar.
const orderGrants: Record<string, [Kind, string]> = { animal: ['animal', 'Animal Companion'], leaf: ['familiar', 'Leshy Familiar'] }

export function compileCompanions(state: BuildState, cls: RuleEntry | undefined, taken: TakenFeat[],
    classChoices: { key: string; type: string; chosen?: string; level: number }[], rules: RulesIndex, pending: Pending[], warnings: Warning[],
) {
    const requirements = new Map<Kind, CompanionRequirement>()
    const grant = (kind: Kind, origin: Origin, type?: string) => {
        const key = companionKey(kind)
        const current = requirements.get(kind) ?? { key, kind, origins: [], abilities: 0, granted: null, optional: false, mature: false, incredible: false, specializations: 0, type }
        // O mesmo talento chega pela ordem e pela concessão do catálogo: uma origem só.
        if (!current.origins.some((o) => o.ref === origin.ref || o.name.toLowerCase() === origin.name.toLowerCase())) current.origins.push(origin)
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
    const familiar = requirements.get('familiar')
    if (familiar) {
        const improved = sources.some((s) => names('enhanced familiar').test(s.name))
        const witch = cls?.name === 'Witch' && familiar.origins.some((o) => o.ref === 'class')
        const attunement = sources.some((s) => /^improved familiar attunement$/i.test(s.name))
        // Duas por dia (Rules 160); Enhanced Familiar: quatro. Bruxa: duas extras no 1º nível (a exclusiva do patrono, sempre
        // ativa, e uma comum; Player Core p. 178), uma a mais no 6º, 12º e 18º. A versão legada (APG p. 94) dava uma extra no 1º.
        // Improved Familiar Attunement: uma extra, que sobe no 6º, 12º e 18º.
        const milestones = Math.min(3, Math.floor(state.level / 6))
        const extra = witch ? (cls?.remaster === false ? 1 : 2) + milestones : attunement ? 1 + milestones : 0
        familiar.abilities = (improved ? 4 : 2) + extra
        familiar.granted = witch && cls?.remaster !== false ? { count: 1, label: patron ?? tr('a escolher', 'to be chosen') } : null
        familiar.optional = !witch && !attunement && !familiar.origins.some((o) => o.ref === 'class' || o.ref.startsWith('class-choice:'))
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
        if (r.kind === 'familiar' && !c.type) {
            const wanted = r.abilities - (r.granted?.count ?? 0)
            const abilities = take('familiar-ability', wanted)
            if (abilities.length < wanted) need(tr('Habilidades do familiar', 'Familiar abilities'), wanted - abilities.length)
            choices = Object.fromEntries(abilities)
        } else if (r.kind === 'animal') {
            const advanceChoices = take('animal-companion-advanced', selected.length)
            const named = (pattern: RegExp) => advanceChoices.find(([, value]) => 'id' in value && pattern.test(rules.get(value.id)?.name ?? ''))
            const incredible = r.incredible ? named(/^(nimble|savage)/i) : undefined
            const specializations = take('animal-companion-specialization', incredible ? r.specializations : 0)
            const missing = Number(r.incredible && !incredible) + r.specializations - specializations.length
            if (missing > 0) need(tr('Avanços do companheiro animal', 'Animal companion advancements'), missing)
            choices = {
                ...Object.fromEntries([...(incredible ? [incredible] : []), ...specializations]),
                ...(r.mature ? { mature: { value: 'true' } } : {}),
                ...(c.choices.barding && 'value' in c.choices.barding ? { barding: c.choices.barding } : {}),
            }
        }
        if (selected.some(([key, v]) => !(key in choices) && !('id' in v && r.mature && /^mature/i.test(rules.get(v.id)?.name ?? '')))) issue(r.key, tr('Escolhas excedentes ou sem concessão ficam guardadas para revisão.',
            'Choices over the limit or without a grant stay saved for review.'))
        active.push({ ...c, type: r.type ?? c.type, choices })
    }
    // Eidolon e construto: o Criador guarda o tipo e o nome, mas não calcula as estatísticas (CA, salvaguardas, Golpes, PV
    // do construto, evoluções); a Ficha mostra só o cartão. Lacuna explícita, como manda o plano.
    for (const r of requirements.values()) {
        if (r.kind !== 'eidolon' && r.kind !== 'construct') continue
        warnings.push({ code: 'UNSUPPORTED_EFFECT', level: 'info', ref: r.key, message: r.kind === 'eidolon'
            ? tr('Eidolon: o Criador guarda o tipo, mas não calcula CA, salvaguardas, Golpes nem evoluções; use o bloco do tipo na AON.',
                'Eidolon: the Builder keeps the type but doesn’t calculate AC, saves, Strikes, or evolutions; use the type’s block on AON.')
            : tr('Companheiro construto: o Criador não calcula PV, CA, salvaguardas, Golpes nem avanços; use o bloco da inovação na AON.',
                'Construct companion: the Builder doesn’t calculate HP, AC, saves, Strikes, or advancements; use the innovation’s block on AON.') })
    }
    // Animal ou familiar sem origem nenhuma (rascunho antigo, importação): fica ativo para não perder a ficha, com aviso.
    for (const c of active) {
        if ((c.kind === 'animal' || c.kind === 'familiar') && !c.key.startsWith('companion:') && !requirements.has(c.kind)) {
            warnings.push({ code: 'COMPANION_NO_SOURCE', level: 'info', ref: c.key, message: tr(
                `${c.name}: nenhuma classe, talento ou arquétipo concede este companheiro. Confirme com o mestre.`,
                `${c.name}: no class, feat, or archetype grants this companion. Confirm with your GM.`) })
        }
    }
    return { companions: active, companionRequirements: [...requirements.values()] }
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
