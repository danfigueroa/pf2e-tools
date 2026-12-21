import { useEffect, useState } from 'react'
import { stateApi } from './mesa'
import { authHeaderNow, isSupabaseConfigured } from './supabase'
import { onFeedActivity } from './rolls'

// O que a mesa vê de cada impacto aplicado: nome do alvo, grau e dano. Os números privados ficam no servidor.

export type ResultDegree = 'critFail' | 'fail' | 'success' | 'critSuccess'
export interface PublicTarget { name: string; degree?: ResultDegree; damage: number; healed?: number }
export interface CombatResult { roll: string; phase: string; public: Record<string, PublicTarget[]> | null }

/** Só o GM. O nome de cada alvo é lido do encontro no servidor. */
export async function noteCombatResult(key: string, targets: Array<{ id: string; degree?: ResultDegree; damage: number; healed?: number }>): Promise<boolean> {
    if (!isSupabaseConfigured) return false
    try {
        const r = await fetch(stateApi(), {
            method: 'POST', headers: { 'Content-Type': 'application/json', ...authHeaderNow() },
            body: JSON.stringify({ action: 'combat-result', key, targets }),
        })
        return r.ok && (await r.json()).noted === true
    } catch { return false } finally { void refresh() }
}

let cache: CombatResult[] = []
const listeners = new Set<(list: CombatResult[]) => void>()
let inflight: Promise<void> | null = null
async function refresh(): Promise<void> {
    if (!isSupabaseConfigured || listeners.size === 0) return
    inflight ??= (async () => {
        try {
            const r = await fetch(stateApi('?combatResults=1'))
            const body = r.ok ? await r.json() : null
            if (Array.isArray(body?.results)) {
                cache = body.results
                listeners.forEach((l) => l(cache))
            }
        } catch { /* fica o que havia */ } finally { inflight = null }
    })()
    return inflight
}

/** Releitura a cada atividade do feed e a cada `every` ms enquanto alguém mostra os resultados. */
export function useCombatResults(enabled: boolean, every = 20000): CombatResult[] {
    const [list, setList] = useState(cache)
    useEffect(() => {
        if (!enabled || !isSupabaseConfigured) return
        listeners.add(setList)
        void refresh()
        const stop = onFeedActivity(() => { setTimeout(() => void refresh(), 4000) })
        const timer = window.setInterval(() => { if (!document.hidden) void refresh() }, every)
        return () => { listeners.delete(setList); stop(); window.clearInterval(timer) }
    }, [enabled, every])
    return list
}

/** Os impactos de uma rolagem (`<rolagem>` e `<rolagem>.<n>`), na ordem. */
export function resultsFor(list: CombatResult[], rollId: string): { phase: string; targets: PublicTarget[] } | null {
    const item = list.find((r) => r.roll === rollId)
    if (!item?.public) return null
    const keys = Object.keys(item.public).sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))
    return { phase: item.phase, targets: keys.flatMap((k) => item.public![k]) }
}

/**
 * As rolagens do combate que ninguém aplicou (só o GM): reabrem "Conferir" além da janela do feed e depois de
 * recarregar. Passam pelo mesmo `sanitizeTableRoll` do feed. Nunca vão para o automático.
 */
export async function fetchCombatPending(combatId: string): Promise<unknown[] | null> {
    if (!isSupabaseConfigured) return null
    try {
        const r = await fetch(stateApi('?combatPending=' + encodeURIComponent(combatId)))
        const body = r.ok ? await r.json() : null
        return Array.isArray(body?.pending) ? body.pending : null
    } catch { return null }
}
