// O "antes" e o "depois" de uma condição posta por magia de jogador, sem gravar nada: o par de `planDamage`. O "antes" sai do
// documento CRU do encontro e da mesa, porque o banco o compara byte a byte.
import { sanitizeConditions } from '../character-viewer/components/useConditions'
import { HEROISM_KEY, heroismOf, type SpellEffect } from '../character-viewer/spellEffects'
import type { CombatChange, NpcFields } from '../../services/combatApply'
import { drainedLoss, planConditions } from './monsterEffects'
import type { Outcome } from './monsterOutcomes'
import type { CombatantView } from './types'

type Raw = Record<string, unknown>
const nullable = (v: unknown) => (v === undefined ? null : v)
const without = (raw: unknown, ids: readonly string[]) => Object.fromEntries(Object.entries((raw ?? {}) as Raw).filter(([id]) => !ids.includes(id)))

export function conditionChanges(view: CombatantView, raw: Raw, slice: Raw | null, outcome: Outcome, source: string, activeId: string | null): CombatChange[] {
    const { combatant } = view
    const stored = sanitizeConditions(slice ? slice.conditions : raw.conditions)
    const plans = planConditions(view, stored, outcome, source, activeId)
    if (!plans.length) return []
    const ids = plans.map((p) => p.id)
    const conditions = { ...stored, ...Object.fromEntries(plans.map((p) => [p.id, p.value])) }
    const before: NpcFields = {}
    const after: NpcFields = {}
    const timed = Object.fromEntries(plans.flatMap((p) => p.timer && p.timer.left > 0 ? [[p.id, p.timer]] : []))
    if (Object.keys(timed).length || ids.some((id) => (raw.timers as Raw | undefined)?.[id])) {
        before.timers = nullable(raw.timers)
        after.timers = { ...without(raw.timers, ids), ...timed }
    }
    if (ids.some((id) => (raw.durations as Raw | undefined)?.[id] !== undefined)) {
        before.durations = nullable(raw.durations)
        after.durations = without(raw.durations, ids)
    }
    // Drenado também tira nível × valor dos PV atuais (Player Core pg. 443).
    const lost = drainedLoss(view, { conditions: plans })
    if (!slice) {
        Object.assign(before, { conditions: nullable(raw.conditions) }, lost ? { current: raw.current } : {})
        Object.assign(after, { conditions }, lost ? { current: view.current - lost } : {})
        return [{ kind: 'npc', id: combatant.id, before, after }]
    }
    const { slug } = combatant as Extract<typeof combatant, { kind: 'pc' }>
    return [
        ...(Object.keys(after).length ? [{ kind: 'npc' as const, id: combatant.id, before, after }] : []),
        pcChange(slug, 'conditions', slice.conditions, conditions, {}),
        ...(lost ? [pcChange(slug, 'hp', slice.hp, { current: view.current - lost, temp: view.temp }, { current: view.current, temp: view.temp })] : []),
    ]
}

const pcChange = (slug: string, field: 'conditions' | 'hp' | 'uses', before: unknown, after: unknown, empty: unknown): CombatChange =>
    ({ kind: 'pc', slug, field, before: nullable(before), after, ...(before == null ? { restore: empty } : {}) })

/** Haste, Heroism, Blur e Invisibility num aliado. `null` = o app não sabe pôr neste alvo (Heroism em criatura sem ficha). */
export function grantChanges(view: CombatantView, raw: Raw, slice: Raw | null, effect: SpellEffect, source: string, activeId: string | null): CombatChange[] | null {
    if (effect.kind === 'condition') {
        return conditionChanges(view, raw, slice, { conditions: [{ id: effect.id, value: 1, ...(effect.turns ? { lasts: { turns: effect.turns, of: 'source', at: 'start' } } : {}) }] }, source, activeId)
    }
    if (effect.kind !== 'heroism' || !slice || view.combatant.kind !== 'pc') return null
    return heroismOf(slice.uses) >= effect.bonus ? [] : [pcChange(view.combatant.slug, 'uses', slice.uses, { ...(slice.uses as Raw | null), [HEROISM_KEY]: effect.bonus }, {})]
}

/** Duas levas de mudanças numa só gravação: o banco aceita cada alvo e campo uma vez. O "antes" é o da primeira; o "depois", o da última. */
export function mergeChanges(first: readonly CombatChange[], then: readonly CombatChange[]): CombatChange[] {
    const out = [...first]
    for (const b of then) {
        const i = out.findIndex((a) => a.kind === 'npc' ? b.kind === 'npc' && a.id === b.id : b.kind === 'pc' && a.slug === b.slug && a.field === b.field)
        const a = out[i]
        if (!a) out.push(b)
        else if (a.kind === 'npc' && b.kind === 'npc') out[i] = { ...a, before: { ...b.before, ...a.before }, after: { ...a.after, ...b.after } }
        else out[i] = { ...a, after: b.after } as CombatChange
    }
    return out
}
