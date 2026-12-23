// Condição que acaba no turno de ALGUÉM ("until the end of its next turn", "for 1 round" = até o início do próximo turno de
// quem causou). As `durations` descem no início do turno de quem sofre: "por 1 rodada" sumiria antes de ele agir.
import type { Lasts } from './monsterOutcomes'
import type { Combatant } from './types'

export interface ConditionTimer {
    /** O combatente cujo turno conta. */
    by: string
    at: 'start' | 'end'
    left: number
}

/** `activeId`: o fim do turno que está correndo não é o do PRÓXIMO turno. */
export function timerFor(lasts: Lasts, source: string, target: string, activeId: string | null): ConditionTimer {
    const by = lasts.of === 'source' ? source : target
    return { by, at: lasts.at, left: Number(lasts.turns) + (lasts.at === 'end' && by === activeId ? 1 : 0) }
}

/** Passa a vez: desce os prazos e diz quais condições acabaram. Quem marcava o prazo saiu da ordem? Conta o turno do próprio alvo. */
export function tickTimers(combatants: Combatant[], leaving: string | null, upcoming: string | null):
    { combatants: Combatant[]; expired: Array<{ id: string; conditionId: string }> } {
    const present = new Set(combatants.filter(c => !c.delayed && !c.defeated).map(c => c.id))
    const expired: Array<{ id: string; conditionId: string }> = []
    const next = combatants.map(c => {
        if (!c.timers) return c
        const timers: Record<string, ConditionTimer> = {}
        for (const [conditionId, t] of Object.entries(c.timers)) {
            const hit = present.has(t.by) ? (t.at === 'end' ? leaving : upcoming) === t.by : upcoming === c.id
            if (!hit) timers[conditionId] = t
            else if (t.left > 1) timers[conditionId] = { ...t, left: t.left - 1 }
            else expired.push({ id: c.id, conditionId })
        }
        return { ...c, timers: Object.keys(timers).length ? timers : undefined }
    })
    return { combatants: next, expired }
}

export function sanitizeTimers(raw: unknown): Record<string, ConditionTimer> | undefined {
    if (!raw || typeof raw !== 'object') return undefined
    const entries = Object.entries(raw as Record<string, Partial<ConditionTimer> | null>).filter(([, t]) =>
        t && typeof t.by === 'string' && (t.at === 'start' || t.at === 'end') && Number.isInteger(t.left) && t.left! > 0)
        .map(([id, t]) => [id, { by: t!.by!, at: t!.at!, left: t!.left! }] as const)
    return entries.length ? Object.fromEntries(entries) : undefined
}
