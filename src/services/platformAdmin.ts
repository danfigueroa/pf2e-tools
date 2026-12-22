// Painel da plataforma (api/_lib/platform-handler.js): o transporte. Só quem está em `platform_admins`; o servidor confere.
import { authHeaderNow } from './supabase'
import { tr } from '../i18n'

export type AccountKind = 'lifetime' | 'paying' | 'trial' | 'expired'
export type Plan = 'monthly' | 'quarterly' | 'annual'

export interface PlatformStats {
    billingTest: boolean
    accounts: {
        total: number; lifetime: number; founders: number; paying: number; trial: number; expired: number
        new7: number; new30: number; active7: number; active30: number; unconfirmed: number; anonymous: number
    }
    plans: Partial<Record<Plan, number>>
    lifetimeReasons: Record<string, number>
    signups: { day: string; n: number }[]
    tables: { total: number; created: number; new30: number; members: number; gms: number }
    activity: { rolls30: number; sessions30: number; sheets: number; builds: number; wikiPages: number; maps: number }
    perTable: { id: string; name: string; createdAt: string; userCreated: boolean; members: number; gms: number; rolls30: number; lastSeen: string | null }[]
}

/** Valores em unidades mínimas da moeda (centavos), como a Stripe manda. */
export interface Revenue {
    available: boolean
    error?: boolean
    mode?: 'test'
    currencies?: Record<string, { total: number; last30: number; invoices: number; mrr: number }>
    activeSubscriptions?: number
    truncated?: boolean
}

export interface PlatformAccount {
    id: string
    kind: AccountKind
    lifetimeReason: string | null
    trialUntil: string
    paidUntil: string | null
    plan: Plan | null
    hasCustomer: boolean
    createdAt: string
    username: string | null
    displayName: string | null
    email: string | null
    admin: boolean
    lastSeen: string | null
    tables: { id: string; name: string; role: 'gm' | 'player' }[]
}

export type Result<T> = { ok: true; value: T } | { ok: false; status: number; error: string }

async function call<T>(query: string, body?: unknown): Promise<Result<T>> {
    try {
        // Conta-nível: vai sem `?mesa=` (o servidor resolve a legada e não olha a mesa aqui).
        const r = await fetch(`/api/state${query}`, body === undefined ? undefined : {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', ...authHeaderNow() },
            body: JSON.stringify(body),
        })
        const data = await r.json().catch(() => ({})) as Record<string, unknown>
        if (!r.ok) {
            return { ok: false, status: r.status, error: typeof data.error === 'string' ? data.error : tr('Não foi possível falar com o servidor', 'Could not reach the server') }
        }
        return { ok: true, value: data as T }
    } catch {
        return { ok: false, status: 0, error: tr('Sem conexão', 'No connection') }
    }
}

export const fetchPlatformStats = () => call<{ stats: PlatformStats; revenue: Revenue }>('?platform=stats')
export const fetchPlatformAccounts = (q: string, kind: AccountKind | 'all', offset: number) =>
    call<{ total: number; accounts: PlatformAccount[] }>(
        `?platform=accounts&q=${encodeURIComponent(q)}&kind=${kind}&offset=${offset}`)
/** `reason: null` retira o vitalício. */
export const setLifetime = (user: string, reason: string | null) =>
    call<{ ok: true }>('', { action: 'platform-lifetime', user, reason })
/** Senha provisória para conta antiga sem e-mail (o servidor recusa as outras). */
export const resetPlatformPassword = (user: string) =>
    call<{ password: string }>('', { action: 'platform-reset-password', user })
