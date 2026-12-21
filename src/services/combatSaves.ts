import { useEffect, useState } from 'react'
import type { Targeting } from '../dice/targeting'
import { stateApi } from './mesa'
import { authHeaderNow, isSupabaseConfigured, listenMesaChannel } from './supabase'
import { listenEncounters } from './encounters'

export interface SaveRequest {
    roll_id: string
    target_id: string
    title: string
    save_key: NonNullable<Targeting['save']>
    dc: number
    response: { die: number; bonus: number } | null
}

const listeners = new Set<() => void>()
let started = false
let live = false
const refresh = () => listeners.forEach(fn => fn())

function startChannel() {
    if (started || !isSupabaseConfigured) return
    started = true
    void listenMesaChannel('combat', { save: refresh, block: refresh }, connected => {
        live = connected
        if (live) refresh()
    })
}

/** Alguém respondeu (ou o canal reabriu): quem espera respostas relê. Fora do React (aplicação automática). */
export function onSaveActivity(listener: () => void): () => void {
    listeners.add(listener)
    startChannel()
    return () => { listeners.delete(listener) }
}

/** As salvaguardas pedidas por uma rolagem (só o GM). `null` = não deu para ler. */
export async function fetchRollSaves(rollId: string): Promise<SaveRequest[] | null> {
    if (!isSupabaseConfigured) return null
    try {
        const r = await fetch(stateApi('?combatSaves=&rollId=' + encodeURIComponent(rollId)))
        const body = r.ok ? await r.json() : null
        return Array.isArray(body?.saves) ? body.saves : null
    } catch { return null }
}

/** Uma única assinatura por aparelho. O aviso nunca leva números privados. */
export function useCombatSaves(slug?: string, rollId?: string) {
    const query = slug ? '?combatSaves=' + encodeURIComponent(slug)
        : rollId ? '?combatSaves=&rollId=' + encodeURIComponent(rollId) : ''
    const [snapshot, setSnapshot] = useState<{ query: string; saves: SaveRequest[] | null }>()
    useEffect(() => {
        if (!query || !isSupabaseConfigured) return
        let version = 0
        const read = async () => {
            const current = ++version
            try {
                const r = await fetch(stateApi(query))
                const body = r.ok ? await r.json() : null
                if (current === version) setSnapshot({ query, saves: Array.isArray(body?.saves) ? body.saves : null })
            } catch {
                if (current === version) setSnapshot({ query, saves: null })
            }
        }
        listeners.add(read)
        startChannel()
        const stop = listenEncounters(read, connected => { if (connected) void read() })
        void read()
        const timer = window.setInterval(() => {
            if (!document.hidden && !live) void read()
        }, 10000)
        window.addEventListener('focus', read)
        return () => {
            version++
            listeners.delete(read)
            stop()
            window.clearInterval(timer)
            window.removeEventListener('focus', read)
        }
    }, [query])
    if (!query || !isSupabaseConfigured) return []
    return snapshot?.query === query ? snapshot.saves : undefined
}

export async function answerCombatSave(request: SaveRequest, bonus: number): Promise<boolean> {
    try {
        const r = await fetch(stateApi(), {
            method: 'POST', headers: { 'Content-Type': 'application/json', ...authHeaderNow() },
            body: JSON.stringify({ action: 'combat-save-answer', rollId: request.roll_id, targetId: request.target_id, bonus }),
        })
        return r.ok && !!(await r.json()).response
    } catch { return false } finally { refresh() }
}
