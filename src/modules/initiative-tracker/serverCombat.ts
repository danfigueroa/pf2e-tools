// O combate resolvido no SERVIDOR (`api/_lib/combat-auto.js`): com a rolagem do jogador e o encontro, diz quem foi
// acertado, quem passou na salvaguarda e o que mudar em cada alvo. As regras são as mesmas da Iniciativa (`autoResolve`,
// `planDamage`); nada aqui lê rede, tela ou relógio. Empacotado por `scripts/build-engine.mjs`.
//
// Tudo ou nada: `impacts` só vem quando TODOS os alvos se resolvem sem decisão de ninguém. Senão o veredito diz o grau
// que se sabe e a rolagem segue para "Conferir".

import type { TableRoll } from '../../dice/tableRoll'
import type { Verdict, VerdictLine } from '../../dice/verdict'
import type { CombatChange } from '../../services/combatApply'
import { attackDegree, autoResolve, autoResolveSave, basicSave, npcSaveBonus, saveDegree, type AutoResult, type SaveAnswer } from './autoApply'
import { planDamage, type DamageEntry } from './damagePlan'
import { sanitizeEncounter } from './encounterStorage'
import type { PersistentDamage } from './persistentDamage'
import { sliceFrom, type PartySlice } from './partySlice'
import { degreeOfSuccess, expandRays, flurryNeedsReview } from './resolution'
import type { Combatant, CombatantView, EncounterState } from './types'
import { buildView } from './useCombatantViews'
import type { PartyApi } from './useEncounterParty'

export { needsFill, npcFill, pcFill } from './fills'

export type Slices = Record<string, Record<string, unknown>>
export interface Impact { key: string; changes: CombatChange[]; targets: Array<{ id: string; degree?: VerdictLine['degree']; damage: number }> }
export interface Resolution { verdict: Verdict | null; impacts: Impact[] }

/** Campos do personagem que a conta lê, na mesa. */
export const PC_FIELDS = ['hp', 'conditions', 'afflictions', 'persistent', 'actions', 'shield', 'size', 'rage']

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

export function resolveRoll({ roll, encounter, slices: raw, fills = {}, die }: {
    roll: TableRoll
    encounter: unknown
    slices: Slices
    /** O que falta a cada combatente de encontro antigo (salvaguardas). */
    fills?: Record<string, Partial<Combatant>>
    /** O d20 da salvaguarda de cada alvo: o mesmo a cada nova tentativa. */
    die: (id: string) => number
}): Resolution {
    const none: Resolution = { verdict: null, impacts: [] }
    const link = roll.targeting ?? roll.versus
    const state = sanitizeEncounter(encounter)
    if (!link || !state.activeId || state.combatId !== link.combatId) return none
    state.combatants = state.combatants.map((c) => fills[c.id] ? { ...c, ...fills[c.id] } as Combatant : c)
    const slices = { ...raw }
    let views = viewsOf(state, slices)
    if (link.ids.some((id) => !views.has(id))) return none
    const nameOf = (id: string) => views.get(id)!.combatant.name

    if (roll.versus) return { verdict: versusVerdict(roll, views, die, hasRaisedShield(roll, views, slices)), impacts: [] }
    const t = roll.targeting!
    if (t.heal || t.review) return none

    const impacts: Impact[] = []
    const lines: VerdictLine[] = []
    const settle = (key: string, resolved: Extract<AutoResult, { ok: true }>, answers?: ReadonlyMap<string, SaveAnswer>) => {
        const changes = resolved.entries.flatMap((entry: DamageEntry) => {
            const c = entry.view.combatant
            const slice = c.kind === 'pc' ? slices[c.slug] ?? {} : null
            return planDamage(entry, slice && { hp: slice.hp, shield: slice.shield, actions: slice.actions, persistent: slice.persistent }).changes
        })
        impacts.push({ key, changes, targets: resolved.lines.map((l) => ({ id: l.id, ...(l.degree ? { degree: l.degree } : {}), damage: l.final })) })
        lines.push(...resolved.lines.map((l) => ({ name: l.name, ...(l.degree ? { degree: l.degree } : {}), damage: l.final, ...rolled(answers?.get(l.id), t.ids.length) })))
        advance(state, slices, changes)
        views = viewsOf(state, slices)
    }

    const save = basicSave(roll)
    if (roll.damage?.basic) {
        // A salvaguarda só é rolada aqui se o resultado vale na hora: rolar e deixar ao mestre daria dois d20 para o mesmo teste.
        if (!save || state.manual) return none
        const answers = new Map<string, SaveAnswer>()
        for (const id of t.ids) {
            const bonus = saveBonus(views.get(id)!, save.key)
            if (bonus === null) return none
            answers.set(id, { die: die(id), bonus })
        }
        const resolved = autoResolveSave(roll, views, state.combatId!, answers)
        if (!resolved.ok) return none
        settle(roll.id, resolved, answers)
        return { verdict: { kind: 'save', against: save.key, lines, auto: true }, impacts }
    }

    let auto = !state.manual && !flurryNeedsReview(roll, views)
    const hits = expandRays(roll)
    if (!hits.length) return none
    for (const hit of hits) {
        const view = views.get(hit.targeting!.ids[0])!
        const resolved = auto && !hasRaisedShield(hit, views, slices) ? autoResolve(hit, views, state.combatId!) : null
        if (resolved?.ok) { settle(hit.id, resolved); continue }
        auto = false
        const immune = view.combatant.immunities.some((i) => /critical hits?/i.test(i))
        const degree = hasRaisedShield(hit, views, slices) ? undefined : attackDegree(hit, view)
        lines.push(...hit.targeting!.ids.map((id) => ({ name: nameOf(id), ...(degree && !(immune && degree === 'critSuccess') ? { degree } : {}) })))
    }
    if (auto) return { verdict: { kind: 'attack', lines, auto: true }, impacts }
    // Nem tudo se resolve: a mesa vê os graus; os PV ficam com o mestre.
    return lines.some((l) => l.degree) ? { verdict: { kind: 'attack', lines: lines.map(({ name, degree }) => ({ name, ...(degree ? { degree } : {}) })) }, impacts: [] } : none
}

/** Escudo erguido de personagem: o bônus vem do catálogo de itens, que o servidor não carrega aqui. */
const hasRaisedShield = (roll: TableRoll, views: ReadonlyMap<string, CombatantView>, slices: Slices) => !!roll.check && (roll.targeting ?? roll.versus)!.ids.some((id) => {
    const c = views.get(id)!.combatant
    return c.kind === 'pc' && !!c.shieldItem && sliceFrom((field) => slices[c.slug]?.[field] ?? null).shield?.raised === true
})

function versusVerdict(roll: TableRoll, views: ReadonlyMap<string, CombatantView>, die: (id: string) => number, shielded: boolean): Verdict | null {
    const v = roll.versus!
    const lines = v.ids.map((id): VerdictLine => {
        const view = views.get(id)!
        const { name } = view.combatant
        if (v.against === 'ac') {
            const degree = shielded ? undefined : attackDegree({ check: roll.check, targeting: { combatId: v.combatId, ids: [id] } }, view)
            return { name, ...(degree ? { degree } : {}) }
        }
        const bonus = v.defense === 'perception'
            ? typeof view.combatant.perception === 'number' ? view.combatant.perception + view.mods.total.perception : null
            : saveBonus(view, v.defense!)
        if (bonus === null) return { name }
        if (v.against === 'dc') {
            const degree = roll.check && degreeOfSuccess(roll.check.d20, roll.check.total, 10 + bonus)
            return { name, ...(degree ? { degree } : {}) }
        }
        if (v.defense === 'perception') return { name }
        const degree = saveDegree(view, v.defense!, v.dc!, die(id), v.incap)
        return { name, ...(degree ? { degree, ...rolled({ die: die(id), bonus }, v.ids.length) } : {}) }
    })
    return { kind: v.against === 'ac' ? 'attack' : v.against === 'dc' ? 'check' : 'save', lines, ...(v.defense ? { against: v.defense } : {}) }
}
