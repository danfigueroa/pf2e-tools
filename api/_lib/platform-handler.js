// Painel da plataforma (`/plataforma/admin`): números de todas as mesas, a lista de contas e os vitalícios.
// Só quem está em `platform_admins`, conferido aqui SEMPRE (com ou sem `SAAS_ENABLED`). Conta-nível: não depende
// da mesa do pedido, por isso o roteador chama antes do portão da mesa.
import { forbidden, isPlatformAdmin } from './access.js'
import { supabase } from './supabase.js'
import { isLegacyEmail } from './account-handler.js'
import { newPassword } from './auth-handler.js'

const ok = (body) => ({ status: 200, body: { ok: true, ...body } })
const fail = (status, error) => ({ status, body: { error } })
const KINDS = new Set(['all', 'lifetime', 'paying', 'trial', 'expired'])
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const check = ({ data, error }) => { if (error) throw new Error(error.message); return data }

export function isPlatformRequest(method, query, body) {
    if (method === 'GET') return query.platform !== undefined
    if (method === 'POST') return body?.action === 'platform-lifetime' || body?.action === 'platform-reset-password'
    return false
}

async function revenue() {
    try {
        const { revenueSummary } = await import('./stripe-test.js')
        return await revenueSummary()
    } catch (error) {
        // A Stripe fora do ar não pode esconder o resto do painel.
        console.error('[platform] Receita indisponível:', error.message)
        return { available: false, error: true }
    }
}

export async function handlePlatformRequest(method, query, body, access) {
    if (!access.userId) return fail(401, 'Entre na sua conta para continuar')
    if (!(await isPlatformAdmin(access.userId))) return forbidden('Sem permissão')
    const db = supabase()
    if (!db) return fail(503, 'O login precisa do Supabase configurado no servidor')

    if (method === 'GET' && query.platform === 'stats') {
        const [stats, money] = await Promise.all([db.rpc('platform_stats').then(check), revenue()])
        return ok({ stats, revenue: money })
    }
    if (method === 'GET' && query.platform === 'accounts') {
        const kind = KINDS.has(query.kind) ? query.kind : 'all'
        const offset = Math.min(Math.max(Number.parseInt(query.offset, 10) || 0, 0), 100_000)
        const page = check(await db.rpc('platform_accounts', {
            p_query: String(query.q ?? '').slice(0, 80), p_kind: kind, p_offset: offset, p_limit: 50,
        }))
        return ok(page)
    }
    if (method === 'POST' && body.action === 'platform-lifetime') {
        const user = String(body.user ?? '')
        if (!UUID.test(user)) return fail(400, 'Campo "user" inválido')
        const reason = body.reason === null ? '' : typeof body.reason === 'string' ? body.reason.trim() : null
        if (reason === null || reason.length > 240 || (body.reason !== null && !reason)) {
            return fail(400, 'O motivo precisa ter de 1 a 240 caracteres')
        }
        const done = check(await db.rpc('admin_set_lifetime', { p_admin: access.userId, p_user: user, p_reason: reason }))
        if (!done) return fail(404, 'Conta não encontrada')
        return ok({})
    }
    // Resgate de conta antiga: sem e-mail não há "Esqueci a senha", e no modo público o GM não troca senha de ninguém.
    if (method === 'POST' && body.action === 'platform-reset-password') {
        const user = String(body.user ?? '')
        if (!UUID.test(user)) return fail(400, 'Campo "user" inválido')
        const { data } = await db.auth.admin.getUserById(user)
        if (!data?.user) return fail(404, 'Conta não encontrada')
        if (!isLegacyEmail(data.user.email)) return fail(409, 'Essa conta tem e-mail — a própria pessoa recupera a senha')
        const password = newPassword()
        const { error } = await db.auth.admin.updateUserById(user, { password })
        if (error) throw new Error(error.code ?? 'updateUserById')
        console.log('[platform] Senha provisória', { admin: access.userId, user })
        return ok({ password })
    }
    return fail(400, 'Pedido inválido')
}
