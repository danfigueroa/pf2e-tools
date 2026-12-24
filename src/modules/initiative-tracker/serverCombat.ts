// O combate resolvido no SERVIDOR (`api/_lib/combat-auto.js`): com a rolagem do jogador e o encontro, diz quem foi
// acertado, quem passou na salvaguarda e o que mudar em cada alvo. As regras são as mesmas da Iniciativa (`autoResolve`,
// `planDamage`); nada aqui lê rede, tela ou relógio. Empacotado por `scripts/build-engine.mjs`.
//
// Tudo ou nada: `impacts` só vem quando TODOS os alvos se resolvem sem decisão de ninguém. Senão o veredito diz o grau
// que se sabe e a rolagem segue para "Conferir".

import type { TableRoll } from '../../dice/tableRoll'
import type { Verdict, VerdictLine } from '../../dice/verdict'
import type { CombatChange } from '../../services/combatApply'
import { attackDegree, autoResolve, autoResolveHeal, autoResolveSave, basicSave, defenseBonus, flatDc, npcSaveBonus, saveDegree, type AutoLine, type AutoResult, type SaveAnswer } from './autoApply'
import { conditionChanges, grantChanges } from './conditionPlan'
export { cleanAon, parseStages } from './stageParse'
import { expose, withAffliction, type Exposure, type PoisonDef } from './poisonPlan'
import { planDamage, type DamageEntry } from './damagePlan'
import type { DamagePart } from './defenses'
import { sanitizeEncounter } from './encounterStorage'
import type { PersistentDamage } from './persistentDamage'
import { spellEffectOf } from '../character-viewer/spellEffects'
import { resists } from './monsterEffects'
import { isImposed } from './monsterOutcomes'
import { sliceFrom, type PartySlice } from './partySlice'
import { degreeOfSuccess, expandRays, flurryMerges } from './resolution'
import type { Combatant, CombatantView, EncounterState } from './types'
import { buildView } from './useCombatantViews'
import type { PartyApi } from './useEncounterParty'

export { needsFill, npcFill, pcFill } from './fills'

export type Slices = Record<string, Record<string, unknown>>
export interface Impact { key: string; changes: CombatChange[]; targets: Array<{ id: string; degree?: VerdictLine['degree']; damage: number; healed?: number }> }
export interface Resolution { verdict: Verdict | null; impacts: Impact[] }

/** Campos do personagem que a conta lê, na mesa. */
export const PC_FIELDS = ['hp', 'conditions', 'afflictions', 'persistent', 'actions', 'shield', 'size', 'rage', 'uses']

function viewsOf(state: EncounterState, slices: Slices): Map<string, CombatantView> {
    const cache = new Map<string, PartySlice>()
    const get = (slug: string) => {
        if (!cache.has(slug)) cache.set(slug, sliceFrom((field) => slices[slug]?.[field] ?? null))
        return cache.get(slug)!
    }
    const party = { get, vitals: (slug: string, maxHp: number) => {
        const hp = get(slug).hp
        return { current: Math.min(maxHp, Math.max(0, hp?.current ?? maxHp)), temp: Math.max(0, hp?.temp ?? 0) }
    } } as unknown as PartyApi
    const none = { current: undefined }
    return new Map(state.combatants.map((c) => [c.id, buildView(c, state, party, () => {}, none, none, {})]))
}

/** O estado depois de uma lista de mudanças, para o impacto seguinte (raio 2) partir dos PV que o anterior deixou. */
function advance(state: EncounterState, slices: Slices, changes: readonly CombatChange[]): void {
    for (const c of changes) {
        if (c.kind === 'pc') { slices[c.slug] = { ...slices[c.slug], [c.field]: c.after }; continue }
        const after = c.after as Record<string, unknown>
        state.combatants = state.combatants.map((x) => x.id !== c.id || x.kind !== 'npc' ? x : {
            ...x, ...('current' in after ? { current: after.current as number, temp: after.temp as number } : {}),
            ...('persistent' in after ? { persistent: after.persistent as PersistentDamage[] } : {}),
        })
    }
}

/** Bônus de salvaguarda de agora: o da ficha com as condições. */
const saveBonus = (view: CombatantView, key: 'fortitude' | 'reflex' | 'will') => npcSaveBonus(view, key)

/** O d20 da salvaguarda no veredito, de personagem ou de monstro. Com mais de 20 alvos o cartão só mostra o resultado. */
const rolled = (answer: SaveAnswer | undefined, targets: number): Pick<VerdictLine, 'save'> =>
    answer && targets <= 20 ? { save: { d20: answer.die, mod: answer.bonus } } : {}

export function resolveRoll({ roll, encounter, slices: raw, fills = {}, die, poison = null }: {
    roll: TableRoll
    encounter: unknown
    slices: Slices
    /** O que falta a cada combatente de encontro antigo (salvaguardas). */
    fills?: Record<string, Partial<Combatant>>
    /** O d20 da salvaguarda (chave = alvo) ou do teste simples (chave = impacto e alvo): o mesmo a cada nova tentativa. */
    die: (key: string, faces?: number) => number
    /** O veneno de `targeting.poison`, como está na AON. `null` = não achado: o mestre confere. */
    poison?: PoisonDef | null
}): Resolution {
    const none: Resolution = { verdict: null, impacts: [] }
    const link = roll.targeting ?? roll.versus
    const state = sanitizeEncounter(encounter)
    if (!link || !state.activeId || state.combatId !== link.combatId) return none
    state.combatants = state.combatants.map((c) => fills[c.id] ? { ...c, ...fills[c.id] } as Combatant : c)
    const slices = { ...raw }
    let views = viewsOf(state, slices)
    if (link.ids.some((id) => !views.has(id))) return none
    const rawOf = (id: string) => (encounter as { combatants: Array<Record<string, unknown>> }).combatants.find((x) => x?.id === id)!
    const nameOf = (id: string) => views.get(id)!.combatant.name

    if (roll.versus) {
        const applied = state.manual ? null : applyVersus(roll, encounter, state, slices, views, die)
        if (applied) return applied
    }
    if (roll.versus) return { verdict: versusVerdict(roll, views, die, hasRaisedShield(roll, views, slices)), impacts: [] }
    const t = roll.targeting!
    // Dano por alvo que só o mestre sabe repartir (Falling Stars). O ataque com `review` ainda mostra o grau.
    if (t.review && !roll.check) return none

    const impacts: Impact[] = []
    const lines: VerdictLine[] = []
    const settle = (key: string, resolved: Extract<AutoResult, { ok: true }>, answers?: ReadonlyMap<string, SaveAnswer>, after: Exposure | null = null) => {
        const extra = after?.damage ?? 0
        const entries = after?.affliction && !resolved.entries.length ? [{ view: views.get(t.ids[0])!, amount: 0 }] : resolved.entries
        const changes = entries.flatMap((hit: DamageEntry) => {
            const entry = extra ? { ...hit, amount: hit.amount + extra } : hit
            const c = entry.view.combatant
            const slice = c.kind === 'pc' ? slices[c.slug] ?? {} : null
            const planned = planDamage(entry, slice && { hp: slice.hp, shield: slice.shield, actions: slice.actions, persistent: slice.persistent, conditions: slice.conditions }).changes
            return after?.affliction ? withAffliction(planned, entry.view, slice ?? rawOf(c.id), after.affliction) : planned
        })
        impacts.push({ key, changes, targets: resolved.lines.map((l) => ({ id: l.id, ...(l.degree ? { degree: l.degree } : {}), damage: l.final + extra, ...(l.healed === undefined ? {} : { healed: l.healed }) })) })
        lines.push(...resolved.lines.map((l) => ({ ...lineOf(l), ...(l.degree ? rolled(answers?.get(l.id), t.ids.length) : {}), ...(after ? { after: after.line } : {}) })))
        advance(state, slices, changes)
        views = viewsOf(state, slices)
    }

    const answersFor = (key: 'fortitude' | 'reflex' | 'will') => new Map(t.ids.flatMap((id): Array<[string, SaveAnswer]> => {
        const bonus = saveBonus(views.get(id)!, key)
        return bonus === null ? [] : [[id, { die: die(id), bonus }]]
    }))
    if (t.heal) {
        if (state.manual) return none
        const answers = answersFor('fortitude')
        const resolved = autoResolveHeal(roll, views, state.combatId!, answers)
        if (!resolved.ok) return none
        settle(roll.id, resolved, answers)
        return { verdict: { kind: 'heal', against: 'fortitude', lines, auto: true }, impacts }
    }

    const save = basicSave(roll)
    if (roll.damage?.basic) {
        // A salvaguarda só é rolada aqui se o resultado vale na hora: rolar e deixar ao mestre daria dois d20 para o mesmo teste.
        if (!save || state.manual) return none
        const answers = answersFor(save.key)
        if (answers.size < t.ids.length) return none
        const resolved = autoResolveSave(roll, views, state.combatId!, answers)
        if (!resolved.ok) return none
        settle(roll.id, resolved, answers)
        return { verdict: { kind: 'save', against: save.key, lines, auto: true }, impacts }
    }

    let auto = !state.manual
    let prior: DamagePart[] = []
    const hits = expandRays(roll)
    if (!hits.length) return none
    for (const hit of hits) {
        const view = views.get(hit.targeting!.ids[0])!
        const flat = (id: string) => die(`${hit.id}:${id}`)
        const shielded = hasRaisedShield(hit, views, slices)
        const resolved = auto && !shielded ? autoResolve(hit, views, state.combatId!, undefined, false, { flat, prior }) : null
        if (resolved?.ok) {
            if (flurryMerges(roll)) prior = [...prior, ...resolved.lines.flatMap((l) => l.parts ?? [])]
            const [line] = resolved.lines
            const struck = t.poison && (line.degree === 'success' || line.degree === 'critSuccess')
            settle(hit.id, resolved, undefined, struck ? expose(t.poison!, poison, view, { damage: line.final, types: (line.parts ?? []).map((p) => p.type) },
                (key, faces) => die(`${hit.id}:poison:${key}`, faces)) : null)
            continue
        }
        auto = false
        const degree = shielded ? undefined : attackDegree(hit, view, flat(view.combatant.id))
        lines.push(...hit.targeting!.ids.map((id) => ({ name: nameOf(id), ...(degree ? { degree } : {}), ...(degree ? flatOf(view, flat(id)) : {}) })))
    }
    if (auto) return { verdict: { kind: 'attack', lines, auto: true }, impacts }
    // Nem tudo se resolve: a mesa vê os graus; os PV ficam com o mestre.
    return lines.some((l) => l.degree) ? { verdict: { kind: 'attack', lines: lines.map(({ name, degree, flat }) => ({ name, ...(degree ? { degree } : {}), ...(flat ? { flat } : {}) })) }, impacts: [] } : none
}

const flatOf = (view: CombatantView, d20: number): Pick<VerdictLine, 'flat'> => {
    const dc = flatDc(view)
    return dc ? { flat: { d20, dc } } : {}
}
const lineOf = (l: AutoLine): VerdictLine => ({ name: l.name, ...(l.degree ? { degree: l.degree } : {}),
    // Curado ou imune não "recebeu 0 de dano".
    ...(l.healed !== undefined ? { healed: l.healed } : l.degree || l.parts ? { damage: l.final } : {}),
    ...(l.flat ? { flat: l.flat } : {}), ...(l.note ? { effects: [l.note] } : {}) })

/** Magia de efeito: as condições do grau de cada alvo, ou o que ela dá a quem a recebe. `null` = só o grau, e o mestre aplica. */
function applyVersus(roll: TableRoll, encounter: unknown, state: EncounterState, slices: Slices, views: ReadonlyMap<string, CombatantView>, die: (key: string) => number): Resolution | null {
    const v = roll.versus!
    const source = state.combatants.find((c) => c.kind === 'pc' && c.slug === roll.slug)?.id
    const effect = v.against === 'grant' ? spellEffectOf(v.grant!.spell, v.grant!.rank) : null
    if (!source || (effect ? v.ids.length > ('max' in effect ? effect.max : 0) : !v.effects)) return null
    const known = effect ? null : versusVerdict(roll, views, die, false)
    if (known?.lines.some((l) => !l.degree)) return null
    const stored = (encounter as { combatants: Array<Record<string, unknown>> }).combatants
    const changes: CombatChange[] = []
    const lines: VerdictLine[] = []
    for (const [i, id] of v.ids.entries()) {
        const view = views.get(id)!
        const c = view.combatant
        const raw = stored.find((x) => x?.id === id)!
        const slice = c.kind === 'pc' ? slices[c.slug] ?? {} : null
        if (effect) {
            const made = grantChanges(view, raw, slice, effect, source, state.activeId)
            if (!made) return null
            changes.push(...made)
            lines.push({ name: c.name, effects: [v.grant!.label] })
            continue
        }
        const { degree } = known!.lines[i]
        const conditions = (v.effects![degree!] ?? []).filter((e) => isImposed(e.id) && !resists(view, e.id))
        changes.push(...conditionChanges(view, raw, slice, { conditions }, source, state.activeId))
        lines.push({ ...known!.lines[i], ...(conditions.length ? { effects: conditions.map((e) => e.label) } : {}) })
    }
    // Mais mudanças do que o banco aceita de uma vez: fica com o mestre.
    if (changes.length > 80) return null
    return {
        verdict: { kind: effect ? 'effect' : 'save', lines, ...(v.defense ? { against: v.defense } : {}), auto: true },
        impacts: [{ key: roll.id, changes, targets: v.ids.map((id, i) => ({ id, ...(lines[i].degree ? { degree: lines[i].degree } : {}), damage: 0 })) }],
    }
}

/** Escudo erguido de personagem: o bônus vem do catálogo de itens, que o servidor não carrega aqui. */
const hasRaisedShield = (roll: TableRoll, views: ReadonlyMap<string, CombatantView>, slices: Slices) => !!roll.check && (roll.targeting ?? roll.versus)!.ids.some((id) => {
    const c = views.get(id)!.combatant
    return c.kind === 'pc' && !!c.shieldItem && sliceFrom((field) => slices[c.slug]?.[field] ?? null).shield?.raised === true
})

function versusVerdict(roll: TableRoll, views: ReadonlyMap<string, CombatantView>, die: (id: string) => number, shielded: boolean): Verdict | null {
    const v = roll.versus!
    if (v.against === 'grant') return null
    const { against } = v
    const lines = v.ids.map((id, i): VerdictLine => {
        const view = views.get(id)!
        const { name } = view.combatant
        if (v.against === 'ac') {
            const flat = die(`${roll.id}:${id}`)
            const degree = shielded ? undefined : attackDegree({ check: roll.check, targeting: { combatId: v.combatId, ids: [id], ...(v.offGuard?.[i] ? { offGuard: [true] } : {}) } }, view, flat)
            return { name, ...(degree ? { degree, ...flatOf(view, flat) } : {}) }
        }
        const bonus = defenseBonus(view, v.defense!)
        if (bonus === null) return { name }
        if (v.against === 'dc') {
            const degree = roll.check && degreeOfSuccess(roll.check.d20, roll.check.total, 10 + bonus)
            return { name, ...(degree ? { degree } : {}) }
        }
        if (v.defense === 'perception') return { name }
        const degree = saveDegree(view, v.defense!, v.dc!, die(id), v.incap)
        return { name, ...(degree ? { degree, ...rolled({ die: die(id), bonus }, v.ids.length) } : {}) }
    })
    return { kind: against === 'ac' ? 'attack' : against === 'dc' ? 'check' : 'save', lines, ...(v.defense ? { against: v.defense } : {}) }
}
