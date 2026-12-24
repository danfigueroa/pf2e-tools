// A conta da pessoa (sem mesa): entrar pelo nome de usuário antigo, trocar a senha, adicionar e-mail à conta
// `@covil.local`, aceitar os termos e excluir a conta. Chamado pelo `auth-handler.js`, antes de papel e de mesa.
//
//   GET  ?account=1                                            → { email, username, legacy, hasPassword, mail }
//   POST { action: 'account-login', username, password, captcha? } → { session: { access_token, refresh_token } } (SEM sessão)
//   POST { action: 'account-password', current?, password }    → { ok }
//   POST { action: 'account-email', email, password }          → { ok }   (manda o link; conta antiga)
//   POST { action: 'account-email-confirm', token }            → { email }                             (SEM sessão)
//   POST { action: 'account-terms', version }                  → { ok }
//   POST { action: 'account-delete', password?, confirm }      → { ok }
//
// Senha errada responde 400, nunca 401/403: o cliente trata esses dois como sessão vencida e falta de papel.
// Nada daqui registra e-mail, senha ou token no log.

import { createHash, randomBytes } from 'node:crypto'
import { createClient } from '@supabase/supabase-js'
import { supabase } from './supabase.js'
import { deleteImages } from './images.js'
import { mailConfig, sendMail } from './mail.js'
import { publicAccounts } from './saas.js'

const ok = (body = {}) => ({ status: 200, body: { ok: true, ...body } })
const fail = (status, error, extra) => ({ status, body: { error, ...extra } })
const check = ({ data, error }) => { if (error) throw new Error(error.message); return data }
const hash = (text) => createHash('sha256').update(text).digest('hex')

/** Par de `MIN_PASSWORD` (src/services/auth.ts) e do mínimo no painel do Supabase. */
export const MIN_PASSWORD = 8
/** Par de `TERMS_VERSION` (src/services/account.ts). */
export const TERMS_VERSION = '2026-12-22'
export const LEGACY_DOMAIN = '@covil.local'
export const isLegacyEmail = (email) => typeof email === 'string' && email.endsWith(LEGACY_DOMAIN)
// O bcrypt lê só 72 BYTES: acima disso o fim da senha não valeria.
export const validPassword = (p) => typeof p === 'string' && p.length >= MIN_PASSWORD && Buffer.byteLength(p) <= 72

const EMAIL = /^[^\s@<>"',;:\\()[\]]{1,64}@[a-z0-9-]+(\.[a-z0-9-]+)+$/
const USERNAME = /^[a-z0-9][a-z0-9._-]{2,29}$/
const RECENT_MS = 10 * 60_000
const TOO_MANY = 'Muitas tentativas — aguarde alguns minutos'

const OPEN = new Set(['account-login', 'account-email-confirm'])
const ACTIONS = new Set([...OPEN, 'account-password', 'account-email', 'account-terms', 'account-delete'])
export const isAccountRequest = (method, query, body) =>
    method === 'GET' ? query.account === '1' : method === 'POST' && ACTIONS.has(body?.action)

const attempt = async (db, key, max, seconds) =>
    check(await db.rpc('account_attempt', { p_key: key, p_max: max, p_seconds: seconds })) === true

const ipOf = (req) => String(req?.headers?.['x-forwarded-for'] ?? '').split(',')[0].trim()

/**
 * Entrar pelo nome de usuário quando a conta já tem e-mail real. O navegador tenta antes o `@covil.local` direto no
 * Auth; aqui o servidor acha o e-mail e NUNCA o revela: usuário inexistente e senha errada dão a mesma resposta.
 */
async function login(db, body, req) {
    const username = String(body.username ?? '').trim().toLowerCase()
    const wrong = fail(400, 'Usuário ou senha incorretos')
    if (!USERNAME.test(username) || typeof body.password !== 'string' || body.password.length > 200) return wrong
    const ip = ipOf(req)
    if (ip && !(await attempt(db, `login-ip:${hash(ip).slice(0, 24)}`, 30, 900))) return fail(429, TOO_MANY)
    if (!(await attempt(db, `login:${username}`, 10, 900))) return fail(429, TOO_MANY)

    const publishable = process.env.VITE_SUPABASE_PUBLISHABLE_KEY
    // Com a chave secreta o Auth pularia o CAPTCHA: sem a publicável, melhor não atender.
    if (!publishable) return fail(503, 'O login precisa do Supabase configurado no servidor')
    const email = check(await db.rpc('account_login_email', { p_username: username })) ?? `${username}${LEGACY_DOMAIN}`
    const client = createClient(process.env.SUPABASE_URL, publishable, { auth: { persistSession: false, autoRefreshToken: false } })
    const { data, error } = await client.auth.signInWithPassword({
        email, password: body.password,
        options: typeof body.captcha === 'string' ? { captchaToken: body.captcha } : undefined,
    })
    if (error?.status === 429) return fail(429, TOO_MANY)
    if (error?.code === 'captcha_failed') return fail(400, 'Não foi possível confirmar que você é uma pessoa — tente de novo')
    if (error && (error.status ?? 500) >= 500) return fail(503, 'O serviço de login não respondeu — tente de novo')
    if (error || !data.session) return wrong
    return ok({ session: { access_token: data.session.access_token, refresh_token: data.session.refresh_token } })
}

/** `null` = provou que é a pessoa; senão, a resposta de erro. Conta sem senha (Google) prova com um login recente. */
async function prove(db, user, password) {
    if (!(await attempt(db, `password:${user.id}`, 10, 900))) return fail(429, TOO_MANY)
    const right = check(await db.rpc('check_account_password', { p_user: user.id, p_password: String(password ?? '') }))
    if (right === true) return null
    if (right === false) return fail(400, 'A senha atual não confere')
    const last = Date.parse(user.last_sign_in_at ?? '')
    if (Date.now() - last < RECENT_MS) return null
    return fail(400, 'Saia e entre de novo pelo Google antes de continuar', { code: 'reauthenticate' })
}

async function changePassword(db, user, body, req) {
    if (!validPassword(body.password)) return fail(400, 'A senha precisa ter de 8 a 72 caracteres')
    const denied = await prove(db, user, body.current)
    if (denied) return denied
    // Com o JWT da própria pessoa (e não pelo admin), o Auth encerra as OUTRAS sessões e mantém esta.
    const res = await fetch(`${process.env.SUPABASE_URL}/auth/v1/user`, {
        method: 'PUT',
        headers: {
            apikey: process.env.VITE_SUPABASE_PUBLISHABLE_KEY ?? process.env.SUPABASE_SECRET_KEY,
            Authorization: req.headers.authorization, 'Content-Type': 'application/json',
        },
        body: JSON.stringify({ password: body.password }),
        signal: AbortSignal.timeout(8000),
    })
    if (res.ok) return ok()
    const problem = await res.json().catch(() => ({}))
    const code = problem.error_code ?? problem.code
    if (code === 'same_password') return fail(400, 'A senha nova é igual à atual')
    if (code === 'weak_password') return fail(400, 'Essa senha é fraca ou já vazou em outro site — escolha outra')
    return fail(502, 'Não foi possível trocar a senha')
}

/** Conta antiga pede um e-mail. O link só vai para o endereço novo: o `@covil.local` não recebe nada. */
async function requestEmail(db, user, body, lang) {
    if (!isLegacyEmail(user.email)) return fail(409, 'Esta conta já tem e-mail')
    const cfg = mailConfig()
    if (!cfg) return fail(503, 'O envio de e-mail ainda não está configurado')
    const email = String(body.email ?? '').trim().toLowerCase()
    if (email.length > 254 || !EMAIL.test(email) || isLegacyEmail(email)) return fail(400, 'E-mail inválido')
    const denied = await prove(db, user, body.password)
    if (denied) return denied
    if (!(await attempt(db, `email:${user.id}`, 3, 3600)) || !(await attempt(db, `email-to:${hash(email)}`, 3, 3600))) return fail(429, TOO_MANY)

    const en = lang === 'en'
    // Endereço de outra conta: a resposta é a mesma, e quem descobre é o dono da caixa de entrada.
    if (check(await db.rpc('account_email_taken', { p_email: email }))) {
        await sendMail({
            to: email,
            subject: en ? 'This email already has a Dice Lair account' : 'Este e-mail já tem conta no Dice Lair',
            paragraphs: [en
                ? 'Someone tried to add this address to another account. Nothing changed. If it was you, sign in with this email or use a different address.'
                : 'Alguém tentou usar este endereço em outra conta. Nada mudou. Se foi você, entre com este e-mail ou use outro endereço.'],
        })
        return ok()
    }
    const token = randomBytes(32).toString('hex')
    check(await db.from('account_email_requests').upsert({
        user_id: user.id, email, token_hash: hash(token), expires_at: new Date(Date.now() + 3600_000).toISOString(),
    }, { onConflict: 'user_id' }))
    const username = user.email.slice(0, -LEGACY_DOMAIN.length)
    await sendMail({
        to: email,
        subject: en ? 'Confirm your email on Dice Lair' : 'Confirme seu e-mail no Dice Lair',
        paragraphs: en
            ? [`The account "${username}" asked to use this address to sign in and recover its password.`, 'The link works for one hour. If this was not you, ignore this message.']
            : [`A conta "${username}" pediu para usar este endereço para entrar e recuperar a senha.`, 'O link vale por uma hora. Se não foi você, ignore esta mensagem.'],
        button: { label: en ? 'Confirm email' : 'Confirmar e-mail', fallback: en ? 'If the button does not work, open this address:' : 'Se o botão não funcionar, abra este endereço:', url: `${cfg.origin}/confirmar?type=account_email&token=${token}` },
    })
    return ok()
}

/** O clique no link: o MESMO usuário (UUID, senha, fichas, vitalício) ganha o e-mail; o nome de usuário segue valendo. */
async function confirmEmail(db, body) {
    const invalid = fail(400, 'Link inválido ou vencido — peça outro')
    if (!/^[0-9a-f]{64}$/.test(String(body.token ?? ''))) return invalid
    // Apagar e ler na mesma instrução: o link vale uma vez, mesmo com dois cliques juntos.
    const [request] = check(await db.from('account_email_requests').delete()
        .eq('token_hash', hash(body.token)).gt('expires_at', new Date().toISOString()).select('user_id, email'))
    if (!request) return invalid
    const user = check(await db.auth.admin.getUserById(request.user_id)).user
    if (!isLegacyEmail(user?.email)) return invalid
    const username = user.email.slice(0, -LEGACY_DOMAIN.length)
    const { error } = await db.auth.admin.updateUserById(user.id, {
        email: request.email, email_confirm: true, app_metadata: { ...user.app_metadata, username },
    })
    if (error?.code === 'email_exists') return fail(409, 'Este e-mail já é de outra conta')
    if (error) throw new Error(error.code ?? 'updateUserById')
    return ok({ email: request.email })
}

async function deleteAccount(db, user, body) {
    if (!publicAccounts()) return fail(403, 'Peça a exclusão ao GM da mesa')
    if (!['EXCLUIR', 'DELETE'].includes(String(body.confirm ?? '').trim().toUpperCase())) return fail(400, 'Digite a palavra de confirmação')
    const denied = await prove(db, user, body.password)
    if (denied) return denied
    const billing = check(await db.from('account_access').select('stripe_customer').eq('user_id', user.id).maybeSingle())
    // A cobrança para ANTES: conta apagada com assinatura viva ninguém mais conseguiria cancelar.
    if (billing?.stripe_customer) {
        // Mas só depois de saber que a exclusão não vai ser barrada: ela é refeita, a sério, logo abaixo.
        const { cancelSubscriptions } = await import('./stripe-test.js')
        const blocked = check(await db.rpc('account_deletion_blocks', { p_user: user.id }))
        if (blocked) return blockedAnswer(blocked)
        if (!(await cancelSubscriptions(billing.stripe_customer))) return fail(503, 'Não foi possível cancelar a assinatura — a conta não foi excluída')
    }
    const avatar = user.user_metadata?.avatar
    const result = check(await db.rpc('delete_account', { p_user: user.id }))
    if (!result.deleted) return blockedAnswer(result)
    if (typeof avatar === 'string') await deleteImages([avatar], user.id)
    console.log('[account] Conta excluída', user.id)
    return ok()
}

const blockedAnswer = (result) => result.admin
    ? fail(409, 'O admin da plataforma não pode ser excluído por aqui')
    : fail(409, 'Você é o único GM de uma mesa — promova outra pessoa antes', { code: 'last-gm', tables: result.blocked ?? [] })

export async function handleAccountRequest(method, body, access, req, lang) {
    const db = supabase()
    if (!db) return fail(503, 'O login precisa do Supabase configurado no servidor')
    const action = body?.action
    if (method === 'POST' && action === 'account-login') return login(db, body, req)
    if (method === 'POST' && action === 'account-email-confirm') return confirmEmail(db, body)

    if (!access.userId) return fail(401, 'Entre na sua conta para continuar')
    // Lida do Auth, não do JWT: o e-mail do token fica velho até ele renovar.
    const { data: found } = await db.auth.admin.getUserById(access.userId)
    const user = found?.user
    if (!user || user.is_anonymous) return fail(401, 'Entre na sua conta para continuar')

    if (method === 'GET') {
        const hasPassword = check(await db.rpc('check_account_password', { p_user: user.id, p_password: '' })) !== null
        const legacy = isLegacyEmail(user.email)
        return ok({ email: legacy ? null : user.email, username: access.username ?? (legacy ? user.email.slice(0, -LEGACY_DOMAIN.length) : null), legacy, hasPassword, mail: mailConfig() !== null })
    }
    if (action === 'account-password') return changePassword(db, user, body, req)
    if (action === 'account-email') return requestEmail(db, user, body, lang)
    if (action === 'account-terms') {
        if (body.version !== TERMS_VERSION) return fail(400, 'Versão dos termos desatualizada — recarregue a página')
        check(await db.from('account_access').update({ terms_version: TERMS_VERSION, terms_at: new Date().toISOString() }).eq('user_id', user.id))
        return ok()
    }
    return deleteAccount(db, user, body)
}
