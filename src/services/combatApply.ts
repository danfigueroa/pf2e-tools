import { authHeaderNow } from './supabase'
import { stateApi } from './mesa'

// Cliente de apply_combat_changes / undo_combat_changes (api/_lib/encounter-handler.js). Só o GM.
// O banco confere o "antes" de cada alvo, grava tudo numa transação e recusa repetir a mesma chave.

/** Campos do monstro que um resultado muda (os mesmos de `combat_npc_path`). */
export interface NpcFields { current?: number; temp?: number; shieldHp?: number; shieldRaised?: boolean; blockSpent?: boolean; persistent?: unknown[]; afflictions?: unknown[]
    conditions?: unknown; /** Prazos: moram no encontro também para personagem, cujo `id` entra aqui. */ timers?: unknown; durations?: unknown }

export type CombatChange =
    | { kind: 'npc'; id: string; before: NpcFields; after: NpcFields }
    | { kind: 'pc'; slug: string; field: 'hp' | 'shield' | 'actions' | 'persistent' | 'conditions' | 'uses' | 'afflictions'; before: unknown; after: unknown; /** O equivalente a um `before` ausente, para o desfazer. */ restore?: unknown }

export type ApplyResult =
    | { status: 'applied'; encounter?: number; fields?: Record<string, number> }
    | { status: 'duplicate' | 'forbidden' | 'invalid' }
    | { status: 'conflict'; targets: string[] }

async function call(body: Record<string, unknown>): Promise<ApplyResult | null> {
    try {
        const r = await fetch(stateApi(), {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', ...authHeaderNow() },
            body: JSON.stringify(body),
        })
        if (!r.ok) return null
        const data = await r.json() as { result?: ApplyResult }
        return data.result && typeof data.result.status === 'string' ? data.result : null
    } catch {
        return null
    }
}

/** `null` = sem resposta (rede, sem banco): nada se sabe; confira antes de repetir com a MESMA chave. */
export const applyCombatChanges = (key: string, map: string | null, changes: CombatChange[]) =>
    call({ action: 'combat-apply', key, map, changes })

export const undoCombatChanges = (key: string) => call({ action: 'combat-undo', key })
