// A abertura do cadastro e o ensaio de cobrança têm ativações independentes.
import { requestIdentity, supabase } from './supabase.js'
import { langOf, localizeBody } from './i18n.js'

export const publicAccounts = () => process.env.SAAS_ENABLED === '1'
export const expired = () => ({ status: 402, body: { code: 'access-expired', error: 'O acesso desta conta expirou' } })
export async function accountStatus(id) {
    const { data, error } = await supabase().rpc('account_status', { p_user: id })
    if (error) throw error
    return data
}

export async function guardCatalog(req, admin = false) {
    // Import tardio: access.js importa este arquivo.
    const { authRequired, isPlatformAdmin } = await import('./access.js')
    if (!authRequired()) return null
    try {
        const user = await requestIdentity(req)
        if (!user || user.anonymous) return { status: 401, body: { error: 'Entre na sua conta para continuar' } }
        if (publicAccounts() && !(await accountStatus(user.userId))?.active) return expired()
        if (admin) {
            if (!await isPlatformAdmin(user.userId)) return { status: 403, body: { error: 'Sem permissão' } }
        }
        return null
    } catch {
        return { status: 503, body: { error: 'Não foi possível conferir o seu acesso agora' } }
    }
}

export async function catalogAllowed(req, res, admin = false) {
    const denied = await guardCatalog(req, admin)
    if (publicAccounts() || denied) res.setHeader('Cache-Control', 'private, no-store')
    if (!denied) return true
    res.status(denied.status).json(localizeBody(denied.body, langOf(req.query)))
    return false
}
