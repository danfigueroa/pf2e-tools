// A conta da pessoa: cadastro, links do e-mail, senha, e-mail da conta antiga, termos e exclusão.
// Entrar, sair e o estado de quem está logado ficam em `auth.ts`.
//
// Os links do e-mail trazem `token_hash` e abrem `/confirmar`, que só gasta o token no CLIQUE: antivírus e prévia de
// e-mail abrem o link sozinhos e o deixariam vencido. Funcionam em outro aparelho, porque não dependem do navegador
// onde a pessoa se cadastrou.

import { captchaToken } from './captcha'
import { getAuthClient } from './supabase'
import { accountPost, CAPTCHA_FAILED, TOO_MANY, UNREACHABLE } from './auth'
import { lang, tr } from '../i18n'

/** Par de `TERMS_VERSION` em api/_lib/account-handler.js. Mudou o texto dos termos ou da privacidade, mude os dois. */
export const TERMS_VERSION = '2026-12-22'

const env = import.meta.env ?? {}
/** SMTP e Resend configurados neste ambiente: a tela pode oferecer "Esqueci a senha". */
export const accountEmail = env.VITE_ACCOUNT_EMAIL === '1'
export const googleLogin = env.VITE_GOOGLE_LOGIN === '1'
export const supportEmail = (env.VITE_SUPPORT_EMAIL as string | undefined) || null

type Problem = string | null
interface AuthProblem { status?: number; code?: string }

function explain(error: AuthProblem, fallback: string): string {
    if (error.status === 429) return TOO_MANY
    if (error.code === 'captcha_failed') return CAPTCHA_FAILED
    if (error.code === 'weak_password') return tr('Essa senha é fraca ou já vazou em outro site. Escolha outra.', 'That password is weak or has leaked from another site. Choose another.')
    if (error.code === 'same_password') return tr('A senha nova é igual à atual', 'The new password is the same as the current one')
    if (error.code === 'email_address_invalid') return tr('Confira o endereço de e-mail.', 'Check the email address.')
    if (error.code === 'signup_disabled') return tr('O cadastro ainda não está aberto.', 'Sign-up is not open yet.')
    return fallback
}

/**
 * Cria a conta e manda o link. E-mail que já tem conta dá a MESMA resposta: o Supabase não diz, e a tela também não,
 * para ninguém descobrir quem está cadastrado.
 */
export async function signUp(input: { email: string; password: string; name: string }): Promise<Problem> {
    const client = await getAuthClient()
    if (!client) return UNREACHABLE
    const token = await captchaToken()
    if (token === null) return CAPTCHA_FAILED
    const { error } = await client.auth.signUp({
        email: input.email, password: input.password,
        options: { captchaToken: token, data: { language: lang, display_name: input.name.trim().slice(0, 40), terms: TERMS_VERSION } },
    })
    return error ? explain(error, tr('Não foi possível criar a conta', 'Could not create the account')) : null
}

/** Manda de novo o link de confirmação ou o de senha nova. */
export async function sendLink(kind: 'signup' | 'recovery', email: string): Promise<Problem> {
    const client = await getAuthClient()
    if (!client) return UNREACHABLE
    const token = await captchaToken()
    if (token === null) return CAPTCHA_FAILED
    const { error } = kind === 'signup'
        ? await client.auth.resend({ type: 'signup', email, options: { captchaToken: token } })
        : await client.auth.resetPasswordForEmail(email, { captchaToken: token })
    return error ? explain(error, tr('Não foi possível enviar o e-mail. Tente de novo.', 'Could not send the email. Try again.')) : null
}

export async function continueWithGoogle(): Promise<Problem> {
    const client = await getAuthClient()
    if (!client) return UNREACHABLE
    const { error } = await client.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: `${window.location.origin}/` } })
    return error ? tr('Não foi possível abrir o Google', 'Could not open Google') : null
}

// --- Links do e-mail ---------------------------------------------------------------

export type LinkKind = 'signup' | 'recovery' | 'email_change' | 'account_email'
export interface EmailLink { kind: LinkKind; token: string }

export function readEmailLink(search: string): EmailLink | null {
    const query = new URLSearchParams(search)
    const kind = query.get('type')
    const token = query.get(kind === 'account_email' ? 'token' : 'token_hash')
    if (!token || !(kind === 'signup' || kind === 'recovery' || kind === 'email_change' || kind === 'account_email')) return null
    return { kind, token }
}

const LINK_EXPIRED = tr('Este link venceu ou já foi usado. Peça outro.', 'This link has expired or was already used. Request a new one.')

/** Gasta o link. `session` diz se a pessoa já ficou logada; `half`, que falta confirmar no outro endereço. */
export async function confirmLink(link: EmailLink): Promise<{ error: string } | { session: boolean; half: boolean }> {
    if (link.kind === 'account_email') {
        const { ok, error } = await accountPost({ action: 'account-email-confirm', token: link.token })
        if (!ok) return { error: error ?? LINK_EXPIRED }
        const client = await getAuthClient()
        const { data } = await client?.auth.refreshSession().catch(() => ({ data: { session: null } })) ?? { data: { session: null } }
        return { session: !!data.session, half: false }
    }
    const client = await getAuthClient()
    if (!client) return { error: UNREACHABLE }
    const { data, error } = await client.auth.verifyOtp({ type: link.kind, token_hash: link.token })
    if (error) return { error: (error.status ?? 0) >= 500 ? UNREACHABLE : explain(error, LINK_EXPIRED) }
    return { session: !!data.session, half: link.kind === 'email_change' && !data.session }
}

/** Senha nova depois do link de "Esqueci a senha" (a sessão acabou de abrir por ele). */
export async function setNewPassword(password: string): Promise<Problem> {
    const client = await getAuthClient()
    if (!client) return UNREACHABLE
    const { error } = await client.auth.updateUser({ password })
    return error ? explain(error, tr('Não foi possível trocar a senha', 'Could not change the password')) : null
}

// --- Conta e segurança ----------------------------------------------------------------

export interface AccountInfo {
    email: string | null
    username: string | null
    /** Conta do convite, ainda sem e-mail real. */
    legacy: boolean
    hasPassword: boolean
    /** O servidor consegue mandar o link do "Adicionar e-mail". */
    mail: boolean
}

export async function fetchAccount(): Promise<AccountInfo | null> {
    try {
        const res = await fetch('/api/state?account=1')
        return res.ok ? await res.json() as AccountInfo : null
    } catch {
        return null
    }
}

/** Troca a senha conferindo a atual; as sessões dos outros aparelhos são encerradas. */
export const changePassword = async (current: string, password: string): Promise<Problem> =>
    (await accountPost({ action: 'account-password', current, password })).error

/** Conta antiga: o link vai para o endereço novo e, no clique, a mesma conta passa a ter e-mail. */
export const addEmail = async (email: string, password: string): Promise<Problem> =>
    (await accountPost({ action: 'account-email', email, password })).error

/** Conta com e-mail: o Supabase manda um link para o endereço atual e outro para o novo, e exige os dois. */
export async function changeEmail(email: string): Promise<Problem> {
    const client = await getAuthClient()
    if (!client) return UNREACHABLE
    const { error } = await client.auth.updateUser({ email })
    if (!error) return null
    // Endereço ocupado dá a mesma resposta do sucesso.
    return error.code === 'email_exists' ? null : explain(error, tr('Não foi possível trocar o e-mail', 'Could not change the email'))
}

export async function signOutEverywhere(): Promise<void> {
    const client = await getAuthClient()
    await client?.auth.signOut({ scope: 'global' }).catch(() => {})
    window.location.assign('/')
}

export const acceptTerms = async (): Promise<Problem> =>
    (await accountPost({ action: 'account-terms', version: TERMS_VERSION })).error

export async function deleteAccount(password: string, confirm: string): Promise<{ error: Problem; tables: string[] }> {
    const { ok, error, data } = await accountPost({ action: 'account-delete', password, confirm })
    if (!ok) {
        const tables = Array.isArray(data.tables) ? (data.tables as { name: string }[]).map((t) => t.name) : []
        return { error, tables }
    }
    const client = await getAuthClient()
    // A sessão já não existe no servidor: basta limpar este aparelho.
    await client?.auth.signOut({ scope: 'local' }).catch(() => {})
    window.location.assign('/')
    return { error: null, tables: [] }
}
