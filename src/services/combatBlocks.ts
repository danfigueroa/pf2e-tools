import { useEffect, useState } from 'react'
import { stateApi } from './mesa'
import { authHeaderNow, isSupabaseConfigured } from './supabase'
import { onSaveActivity } from './combatSaves'

// Bloqueio com Escudo decidido por quem defende (decisão da mesa). O mestre pede pela Iniciativa; a ficha do dono
// mostra o pedido; a primeira resposta vale (o mestre pode assumir). O aviso do canal `combat` não leva número.

export type BlockAnswer = 'block' | 'take'
export interface BlockRequest { key: string; target_id: string; title: string; damage: number; answer: BlockAnswer | null }

const post = async (body: Record<string, unknown>) => {
    try {
        const r = await fetch(stateApi(), {
            method: 'POST', headers: { 'Content-Type': 'application/json', ...authHeaderNow() }, body: JSON.stringify(body),
        })
        return r.ok ? await r.json() as Record<string, unknown> : null
    } catch { return null }
}

/** Só o GM: `damage` é o dano antes do escudo, já com fraqueza e resistência. */
export async function requestBlock(key: string, targetId: string, damage: number,
    direct?: { slug: string; title: string }): Promise<boolean> {
    if (!isSupabaseConfigured) return false
    return (await post({ action: 'combat-block-request', key, targetId, damage, ...direct }))?.requested === true
}

/** Dono da ficha ou GM. Devolve a resposta que valeu (a primeira). */
export async function answerBlock(key: string, targetId: string, answer: BlockAnswer): Promise<BlockAnswer | null> {
    const body = await post({ action: 'combat-block-answer', key, targetId, answer })
    return body?.answer === 'block' || body?.answer === 'take' ? body.answer : null
}

/** As respostas de uma proposta (GM). `null` = não deu para ler. */
export async function fetchBlocksFor(key: string): Promise<BlockRequest[] | null> {
    if (!isSupabaseConfigured) return null
    try {
        const r = await fetch(stateApi('?combatBlocks=&key=' + encodeURIComponent(key)))
        const body = r.ok ? await r.json() : null
        return Array.isArray(body?.blocks) ? body.blocks : null
    } catch { return null }
}

/** Os pedidos abertos para a ficha `slug` (só o dono os recebe). Relê a cada aviso do canal e a cada 10 s. */
export function useBlockRequests(slug: string | undefined): BlockRequest[] {
    const [list, setList] = useState<BlockRequest[]>([])
    useEffect(() => {
        if (!slug || !isSupabaseConfigured) return
        let cancelled = false
        const read = async () => {
            try {
                const r = await fetch(stateApi('?combatBlocks=' + encodeURIComponent(slug)))
                const body = r.ok ? await r.json() : null
                if (!cancelled && Array.isArray(body?.blocks)) setList(body.blocks)
            } catch { /* tenta no próximo aviso */ }
        }
        void read()
        const stop = onSaveActivity(() => void read())
        const timer = window.setInterval(() => { if (!document.hidden) void read() }, 10000)
        return () => { cancelled = true; stop(); window.clearInterval(timer) }
    }, [slug])
    return list
}
