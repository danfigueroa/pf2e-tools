// Quem está usando o app, as mesas de que a pessoa faz parte e o papel dela. Há dois tipos de conta, com o mesmo
// login: a antiga, de USUÁRIO + SENHA criada num convite (`register`), e a de e-mail (`account.ts`), do cadastro público.
// A antiga pode ganhar um e-mail e segue entrando também pelo usuário.
//
// Isto só DECIDE O QUE MOSTRAR. Quem barra de verdade é o servidor (`api/_lib/access.js`):
// esconder um botão aqui não protege nada, e um 403 do servidor volta como aviso
// (`pf2e:forbidden`). Por isso o papel vem do `GET ?me=1`, não de um interruptor local.
//
// Entrar, sair e resgatar um convite RECARREGAM a página: os serviços (Realtime, estado
// da mesa, presença) abrem no boot com a sessão que existir, como o `switchMesa` já faz.

import { useSyncExternalStore } from 'react'
import { currentMesa, mesaFromLink, publicAccounts, stateApi, switchMesa } from './mesa'
import { authHeaders, getAuthClient, isSupabaseConfigured, SESSION_KEY } from './supabase'
import { sessionSaved } from './deviceStorage'
import { captchaToken } from './captcha'
import { setRulesVersion } from './rulesVersion'
import { isEn, lang, rememberLanguage, storedLanguage, type Lang, tr } from '../i18n'

export type Role = 'player' | 'gm'

export interface Membership {
    id: string
    name: string
    role: Role
    /** A pessoa criou esta mesa (e só ela pode excluí-la). As mesas originais nunca são excluídas. */
    deletable?: boolean
    displayName: string | null
    /** ISO; nulo = sem sessão em andamento (o GM inicia e encerra em /mesa). */
    sessionStartedAt: string | null
    /** ISO da próxima sessão marcada, ou nulo. */
    nextSessionAt: string | null
    /** Quantas contas a mesa tem (sem as sessões anônimas de antes do login). */
    members: number | null
}

export type AuthState =
    | { status: 'loading' }
    /** Sem Supabase configurado (dev local): não há login, tudo liberado. */
    | { status: 'local' }
    | { status: 'out' }
    /** Logado, mas o servidor não respondeu (fora do ar, sem rede): a tela oferece tentar de novo. */
    | { status: 'error' }
    | {
          status: 'in'
          user: AuthUser
          mesas: Membership[]
          /** Por que o convite do link não valeu, quando não valeu. */
          notice: string | null
      }

export interface AccountAccess {
    active: boolean
    lifetime: boolean
    trialUntil: string
    paidUntil: string | null
    billingTest: boolean
    /** Versão dos termos que a conta aceitou. */
    terms: string | null
    hasCustomer: boolean
    plan: 'monthly' | 'quarterly' | 'annual' | null
}

export interface AuthUser {
    account?: AccountAccess | null
    id: string
    email: string | null
    username: string | null
    /** Conta sem e-mail real, num ambiente que já envia e-mail: a tela oferece adicionar um. */
    canAddEmail?: boolean
    /** Está em `platform_admins`: vê a base de regras do Criador (o servidor confere de novo). */
    platformAdmin?: boolean
    /** Livros novos e erratas na AON ainda não importados (só para admin). */
    rulesNews?: number
}

let state: AuthState = { status: 'loading' }
const listeners = new Set<() => void>()
const emit = () => listeners.forEach((l) => l())
const setState = (next: AuthState) => {
    state = next
    emit()
}

export const getAuthState = (): AuthState => state
const subscribe = (cb: () => void) => {
    listeners.add(cb)
    return () => { listeners.delete(cb) }
}

export const useAuth = (): AuthState => useSyncExternalStore(subscribe, getAuthState, getAuthState)

// --- Convite -------------------------------------------------------------------
//
// O link do convite é `/convite/<CÓDIGO>`. Fica em `localStorage` (e não em
// `sessionStorage`) porque o link do e-mail de login abre OUTRA aba: o código tem de
// sobreviver ao desvio por ali.

const INVITE_KEY = 'pf2e:invite'
const INVITE_RE = /^\/convite\/([A-Za-z0-9]{8,32})\/?$/

export const pendingInvite = (): string | null => {
    try { return localStorage.getItem(INVITE_KEY) } catch { return null }
}
const setPendingInvite = (code: string | null) => {
    try {
        if (code) localStorage.setItem(INVITE_KEY, code)
        else localStorage.removeItem(INVITE_KEY)
    } catch { /* sem armazenamento: o código manual ainda funciona */ }
}

// Antes do roteador ler a localização (mesmo truque do `?mesa=`): guarda o código e limpa a URL.
if (typeof window !== 'undefined') {
    const match = window.location.pathname.match(INVITE_RE)
    if (match) {
        setPendingInvite(match[1].toUpperCase())
        window.history.replaceState(null, '', `/${window.location.search}`)
    }
}

// Voltar do Google sem entrar (cancelou, conta recusada) traz `?error=…`: vira um aviso e sai da URL antes de o SDK a ler.
export const signInNotice: string | null = (() => {
    if (typeof window === 'undefined') return null
    const { search, hash, pathname } = window.location
    const failed = [search, hash.replace(/^#/, '?')].some((part) => {
        const query = new URLSearchParams(part)
        return query.has('error') && (query.has('error_code') || query.has('error_description'))
    })
    if (!failed) return null
    window.history.replaceState(null, '', pathname)
    return tr('A entrada não foi concluída. Tente de novo.', 'Sign-in was not completed. Try again.')
})()

// --- Conta -----------------------------------------------------------------------
//
// O Supabase Auth exige um e-mail, então cada conta tem um endereço fictício que nunca
// recebe mensagem. Mesmo valor de `USER_DOMAIN` em api/_lib/auth-handler.js.

export const USER_DOMAIN = 'covil.local'
export const USERNAME_RE = /^[a-z0-9][a-z0-9._-]{2,29}$/
/** Par de `MIN_PASSWORD` em api/_lib/account-handler.js e do mínimo no painel do Supabase. Só vale ao DEFINIR a senha. */
export const MIN_PASSWORD = 8
/** O bcrypt lê 72 bytes: o resto da senha não valeria. */
export const validPassword = (p: string) => p.length >= MIN_PASSWORD && new TextEncoder().encode(p).length <= 72
export const cleanUsername = (raw: string) => raw.trim().toLowerCase()
// Aceita também o e-mail real (conta antiga que trocou o `@covil.local`, ou conta nova).
const emailOf = (username: string) => cleanUsername(username).includes('@') ? cleanUsername(username) : `${cleanUsername(username)}@${USER_DOMAIN}`

// --- Chamadas ao servidor --------------------------------------------------------

async function post(body: Record<string, unknown>, mesa?: string): Promise<{ ok: boolean; data: Record<string, unknown> }> {
    try {
        const accountAction = ['invite-accept', 'mesa-create', 'subscription-checkout', 'subscription-portal'].includes(String(body.action))
            || String(body.action).startsWith('account-')
        const res = await fetch(accountAction ? '/api/state' : stateApi('', mesa), {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body),
        })
        const data = (await res.json().catch(() => ({}))) as Record<string, unknown>
        return { ok: res.ok, data }
    } catch {
        return { ok: false, data: { error: tr('Sem conexão com o servidor', 'No connection to the server') } }
    }
}

const errorOf = (data: Record<string, unknown>, fallback: string) =>
    typeof data.error === 'string' ? data.error : fallback

/** Ação da conta (`account-*`), sem mesa. `error` nulo = deu certo. */
export async function accountPost(body: Record<string, unknown>) {
    const { ok, data } = await post(body)
    return { ok, data, error: ok ? null : errorOf(data, tr('Não deu certo. Tente de novo.', 'That did not work. Try again.')) }
}

export async function createTable(name: string, requestId: string) {
    const { ok, data } = await post({ action: 'mesa-create', name, requestId })
    if (ok && typeof data.mesa === 'string') return { mesa: data.mesa }
    return { error: errorOf(data, tr('Não foi possível criar a mesa', 'Could not create the table')) }
}

/** Sai da mesa (aberta ou não). Devolve o erro, ou `null`. */
export const leaveTable = (mesa: string) => tablePost(mesa, { action: 'member-leave' })

/** Exclui a mesa que a pessoa criou, com tudo dentro. `name` é a confirmação digitada. */
export const deleteTable = (mesa: string, name: string) => tablePost(mesa, { action: 'mesa-delete', name })

async function tablePost(mesa: string, body: Record<string, unknown>): Promise<string | null> {
    const { ok, data } = await post(body, mesa)
    return ok ? null : errorOf(data, tr('Não deu certo. Tente de novo.', 'That did not work. Try again.'))
}

export async function openSubscription(plan?: string) {
    const { ok, data } = await post(plan ? { action: 'subscription-checkout', plan } : { action: 'subscription-portal' })
    if (ok && typeof data.url === 'string') {
        window.location.assign(data.url)
        return ''
    }
    return errorOf(data, tr('Não foi possível abrir a Stripe', 'Could not open Stripe'))
}

/** Resgata um convite. Em caso de sucesso devolve a mesa e o papel; senão, o motivo. */
export async function acceptInvite(code: string): Promise<{ mesa: string; role: Role } | { error: string }> {
    const { ok, data } = await post({ action: 'invite-accept', code })
    if (!ok) return { error: errorOf(data, tr('Não foi possível usar este convite', 'Could not use this invite')) }
    return { mesa: String(data.mesa), role: data.role === 'gm' ? 'gm' : 'player' }
}

async function fetchMe(): Promise<{ user: AuthUser; mesas: Membership[] } | null> {
    try {
        const res = await fetch(`/api/state?me=1&seen=${encodeURIComponent(currentMesa.id)}`)
        if (!res.ok) return null
        const data = await res.json()
        setRulesVersion(typeof data.rulesVersion === 'string' ? data.rulesVersion : null)
        const platformAdmin = data.platformAdmin === true
        return {
            user: { ...data.user, account: data.account, platformAdmin, rulesNews: platformAdmin && typeof data.rulesNews === 'number' ? data.rulesNews : 0 },
            mesas: data.mesas ?? [],
        }
    } catch {
        return null
    }
}

// --- Ciclo de vida -----------------------------------------------------------------

let started: Promise<void> | null = null

/** Descobre quem é a pessoa. Idempotente: a página só chama uma vez; `refreshAuth` repete. */
export function initAuth(): Promise<void> {
    if (!started) started = load()
    return started
}

export function refreshAuth(): Promise<void> {
    started = load()
    return started
}

async function load(): Promise<void> {
    if (!isSupabaseConfigured) return setState({ status: publicAccounts ? 'error' : 'local' })
    const client = await getAuthClient()
    if (!client) return setState({ status: 'out' })

    const { data } = await client.auth.getSession()
    // A sessão anônima de antes do login não vale mais: sai e pede o e-mail.
    if (data.session?.user.is_anonymous) {
        await client.auth.signOut().catch(() => {})
        return setState({ status: 'out' })
    }
    if (!data.session) return setState({ status: 'out' })
    if (adoptAccountLanguage(client, data.session.user.user_metadata)) return

    const me = await fetchMe()
    if (!me) {
        // Sessão recusada (vencida, usuário apagado) volta ao login; servidor fora do ar, não.
        const valid = await client.auth.getUser().then((r) => !r.error).catch(() => false)
        return setState({ status: valid ? 'error' : 'out' })
    }

    // Quem marcou o aceite no cadastro não vê a tela dos termos: o servidor registra agora, na primeira entrada.
    const accepted = data.session.user.user_metadata?.terms
    if (publicAccounts && me.user.account && typeof accepted === 'string' && me.user.account.terms !== accepted) {
        const { ok } = await post({ action: 'account-terms', version: accepted })
        if (ok) me.user.account.terms = accepted
    }

    let notice: string | null = null
    const code = pendingInvite()
    if (code && me.user.account?.active !== false) {
        const result = await acceptInvite(code)
        setPendingInvite(null)
        if ('error' in result) {
            notice = result.error
        } else if (result.mesa !== currentMesa.id) {
            // O convite era de outra mesa: vai para ela (recarrega).
            switchMesa(result.mesa)
            return
        } else {
            window.location.reload()
            return
        }
    }
    // Aparelho novo, ou a mesa de sempre foi excluída: em vez de "você não está nesta mesa", abre uma da pessoa.
    if (!notice && !mesaFromLink() && me.mesas.length > 0 && !me.mesas.some((m) => m.id === currentMesa.id)
        && switchMesa(me.mesas[0].id)) return
    setState({ status: 'in', user: me.user, mesas: me.mesas, notice })
}

interface EnterOptions {
    /** Roda antes de recarregar — a tela de entrada mostra o "Bem-vindo" enquanto isso. */
    beforeReload?: () => Promise<void>
}

export const UNREACHABLE = tr('Não foi possível falar com o servidor de login', 'Could not reach the sign-in server')
export const TOO_MANY = tr('Muitas tentativas seguidas — espere um minuto', 'Too many attempts in a row — wait a minute')
export const CAPTCHA_FAILED = tr('Não foi possível confirmar que você é uma pessoa. Tente de novo.', 'Could not confirm you are human. Try again.')
export const NOT_SAVED = tr('Este navegador não deixou guardar a sua entrada. Libere o armazenamento do site (ou saia da janela privada) e tente de novo.', 'This browser did not let us save your sign-in. Allow storage for this site (or leave private browsing) and try again.')
/** A tela compara com este texto para oferecer o reenvio do link. */
export const NOT_CONFIRMED = tr('Falta confirmar o e-mail. Abra o link que enviamos.', 'Your email is not confirmed yet. Open the link we sent.')

/** Entra com usuário (ou e-mail) e senha. Devolve o erro, ou recarrega a página já logado. */
export async function signIn(
    username: string,
    password: string,
    { reload = true, beforeReload }: EnterOptions & { reload?: boolean } = {},
): Promise<string | null> {
    const client = await getAuthClient()
    if (!client) return UNREACHABLE
    const token = await captchaToken()
    if (token === null) return CAPTCHA_FAILED
    let { data, error } = await client.auth.signInWithPassword({ email: emailOf(username), password, options: { captchaToken: token } })
    if (error?.code === 'invalid_credentials' && !username.includes('@')) {
        // A conta antiga pode já ter e-mail real: só o servidor sabe qual é (e não o conta a ninguém).
        const second = await captchaToken()
        if (second === null) return CAPTCHA_FAILED
        const { ok, data: found, error: problem } = await accountPost({ action: 'account-login', username: cleanUsername(username), password, captcha: second })
        if (!ok) return problem
        const opened = await client.auth.setSession(found.session as { access_token: string; refresh_token: string })
        if (opened.error || !opened.data.session || !opened.data.user) return UNREACHABLE
        data = { session: opened.data.session, user: opened.data.user }
        error = null
    }
    if (error) {
        if (error.status === 429) return TOO_MANY
        if (error.code === 'captcha_failed') return CAPTCHA_FAILED
        if (error.code === 'email_not_confirmed') return NOT_CONFIRMED
        if (error.status === undefined || error.status === 0 || error.status >= 500) return UNREACHABLE
        return tr('Usuário ou senha incorretos', 'Wrong username or password')
    }
    // Sem gravar a sessão, recarregar voltaria a esta tela sem explicação.
    if (!sessionSaved(SESSION_KEY)) return NOT_SAVED
    // O idioma da conta já vale na carga seguinte (o recarregamento abaixo), sem uma segunda.
    const saved = accountLanguage(data.user?.user_metadata)
    if (saved) rememberLanguage(saved)
    if (!reload) return null
    await beforeReload?.()
    window.location.reload()
    return null
}

/**
 * Cria a conta com um convite e já entra. O convite pode ser de outra mesa: aí o app abre
 * nela. Devolve o erro (usuário já existe, convite vencido…) ou recarrega a página.
 */
export async function register(
    input: { code: string; username: string; password: string; name: string },
    { beforeReload }: EnterOptions = {},
): Promise<string | null> {
    const { ok, data } = await post({
        action: 'register',
        code: input.code.trim().toUpperCase(),
        username: cleanUsername(input.username),
        password: input.password,
        name: input.name.trim(),
    })
    if (!ok) return errorOf(data, tr('Não foi possível criar a conta', 'Could not create the account'))
    setPendingInvite(null)
    const problem = await signIn(input.username, input.password, { reload: false })
    if (problem) return problem
    const mesa = String(data.mesa)
    await beforeReload?.()
    if (mesa !== currentMesa.id) switchMesa(mesa)
    else window.location.reload()
    return null
}

// --- Idioma da conta -----------------------------------------------------------------
//
// A escolha mora em `user_metadata.language` (o Supabase Auth guarda por conta, sem
// tabela nem migration; o `updateUser` MESCLA os campos, o `username` fica). O
// `localStorage` (`i18n`) é o cache da primeira pintura: no boot, se a conta diz outra
// coisa, o aparelho adota e recarrega uma vez.

const LANG_SYNC_KEY = 'pf2e:language-sync'

const accountLanguage = (meta: Record<string, unknown> | undefined): Lang | null =>
    meta?.language === 'en' || meta?.language === 'pt' ? meta.language : null

type AuthClient = NonNullable<Awaited<ReturnType<typeof getAuthClient>>>

/** Reconcilia aparelho e conta. Devolve `true` quando vai recarregar. */
function adoptAccountLanguage(client: AuthClient, meta: Record<string, unknown> | undefined): boolean {
    const saved = accountLanguage(meta)
    if (!saved) {
        // Conta que nunca escolheu herda a escolha explícita deste aparelho (a da tela de entrada).
        const device = storedLanguage()
        if (device) void client.auth.updateUser({ data: { language: device } }).catch(() => {})
        return false
    }
    if (saved === lang) {
        try { sessionStorage.removeItem(LANG_SYNC_KEY) } catch { /* nada a limpar */ }
        return false
    }
    rememberLanguage(saved)
    // Trava contra laço: se o armazenamento não grava, a página recarregaria para sempre.
    try {
        if (sessionStorage.getItem(LANG_SYNC_KEY) === saved) return false
        sessionStorage.setItem(LANG_SYNC_KEY, saved)
    } catch {
        return false
    }
    window.location.reload()
    return true
}

/**
 * Troca o idioma: grava no aparelho e, logado, na conta (vale em todo aparelho dela), e
 * recarrega. Se a conta não aceitar (sem rede), o aparelho troca do mesmo jeito, e o
 * próximo boot com rede volta ao que a conta diz.
 */
export async function setLanguage(next: Lang): Promise<void> {
    rememberLanguage(next)
    if (state.status === 'in') {
        const client = await getAuthClient()
        await client?.auth.updateUser({ data: { language: next } }).catch(() => {})
    }
    window.location.reload()
}

/** Sai só deste aparelho (o padrão do SDK derrubaria todos). */
export async function signOut(): Promise<void> {
    const client = await getAuthClient()
    await client?.auth.signOut({ scope: 'local' }).catch(() => {})
    window.location.reload()
}

// --- Papel -------------------------------------------------------------------------

export interface RoleInfo {
    role: Role | null
    isGm: boolean
    userId: string | null
    email: string | null
    username: string | null
    displayName: string | null
    isPlatformAdmin: boolean
    rulesNews: number
    canAddEmail?: boolean
}

export function roleOf(auth: AuthState): RoleInfo {
    // Sem Supabase não há quem barre: dev local fica com todas as permissões.
    if (auth.status === 'local') return { role: 'gm', isGm: true, userId: null, email: null, username: null, displayName: null, isPlatformAdmin: true, rulesNews: 0 }
    if (auth.status !== 'in') return { role: null, isGm: false, userId: null, email: null, username: null, displayName: null, isPlatformAdmin: false, rulesNews: 0 }
    const member = auth.mesas.find((m) => m.id === currentMesa.id)
    return {
        role: member?.role ?? null,
        isGm: member?.role === 'gm',
        userId: auth.user.id,
        email: auth.user.email,
        username: auth.user.username,
        displayName: member?.displayName ?? null,
        isPlatformAdmin: auth.user.platformAdmin === true,
        rulesNews: auth.user.rulesNews ?? 0,
        canAddEmail: auth.user.canAddEmail === true,
    }
}

/** O papel de quem usa o app na mesa aberta. */
export const useRole = (): RoleInfo => roleOf(useAuth())

/** Pode mexer na ficha? O GM sempre; o dono da ficha publicada; ninguém mais. */
export const canEditSheet = (info: RoleInfo, ownerId: string | null | undefined): boolean =>
    info.isGm || (info.userId !== null && ownerId === info.userId)

// --- A mesa aberta ------------------------------------------------------------------

export interface MesaInfo {
    id: string
    name: string
    sessionStartedAt: string | null
    nextSessionAt: string | null
    members: number | null
}

export type MesaSettings = Pick<MesaInfo, 'name' | 'sessionStartedAt' | 'nextSessionAt'>

/** Nome, sessão e contagem da mesa aberta. Antes do `?me` (ou sem login), o nome fixo do código. */
export function mesaInfoOf(auth: AuthState): MesaInfo {
    const member = auth.status === 'in' ? auth.mesas.find((m) => m.id === currentMesa.id) : undefined
    return {
        id: currentMesa.id,
        name: member?.name ?? currentMesa.nome,
        sessionStartedAt: member?.sessionStartedAt ?? null,
        nextSessionAt: member?.nextSessionAt ?? null,
        members: member?.members ?? null,
    }
}

export const useMesaInfo = (): MesaInfo => mesaInfoOf(useAuth())

/** Nome de qualquer mesa da pessoa (o seletor), com o fixo do código como reserva. */
export const mesaName = (auth: AuthState, id: string, fallback: string): string =>
    (auth.status === 'in' ? auth.mesas.find((m) => m.id === id)?.name : undefined) ?? fallback

/**
 * Aplica nome/sessão novos da mesa aberta: a resposta do `mesa-settings` e o aviso
 * `settings` do canal de eventos (o GM mudou em outro aparelho).
 */
export function applyMesaSettings(next: Partial<MesaSettings>) {
    if (state.status !== 'in') return
    setState({
        ...state,
        mesas: state.mesas.map((m) => (m.id === currentMesa.id ? { ...m, ...next } : m)),
    })
}

// --- fetch com a sessão ----------------------------------------------------------------

const isApi = (url: string): boolean => {
    if (url.startsWith('/api/')) return true
    try {
        const parsed = new URL(url, window.location.origin)
        return parsed.origin === window.location.origin && parsed.pathname.startsWith('/api/')
    } catch {
        return false
    }
}

function withLang(url: string): string {
    if (/[?&]lang=/.test(url)) return url
    const hash = url.indexOf('#')
    const base = hash < 0 ? url : url.slice(0, hash)
    const tail = hash < 0 ? '' : url.slice(hash)
    return `${base}${base.includes('?') ? '&' : '?'}lang=en${tail}`
}

/**
 * Faz todo `fetch('/api/…')` levar o JWT de quem está logado. São mais de 30 pontos de
 * chamada, a maioria (os GETs de mapa, estado e ficha) nunca mandou cabeçalho nenhum — e
 * o servidor passou a exigir. Um lugar só em vez de um por chamada.
 *
 * Também avisa a página do que o servidor recusou: `pf2e:unauthenticated` (sessão
 * vencida → relê o login) e `pf2e:forbidden` (sem permissão → aviso na tela).
 */
export function installApiAuth() {
    if (typeof window === 'undefined' || (window as { __apiAuth?: boolean }).__apiAuth) return
    ;(window as { __apiAuth?: boolean }).__apiAuth = true
    const original = window.fetch.bind(window)

    window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url
        if (!isApi(url)) return original(input, init)

        const headers = new Headers(init?.headers ?? (input instanceof Request ? input.headers : undefined))
        if (!headers.has('Authorization')) {
            for (const [name, value] of Object.entries(await authHeaders())) headers.set(name, value)
        }
        // Em inglês, todo pedido diz o idioma na QUERY (entra na chave de qualquer cache
        // HTTP sem `Vary`). Em português a URL fica como sempre foi.
        const target = isEn && !(input instanceof Request) ? withLang(url) : input
        const response = await original(target, { ...init, headers })

        if (response.status === 402 || response.status === 401) {
            window.dispatchEvent(new Event('pf2e:unauthenticated'))
        } else if (response.status === 403) {
            const body = await response.clone().json().catch(() => null)
            if (body?.code === 'forbidden') {
                window.dispatchEvent(new CustomEvent('pf2e:forbidden', { detail: String(body.error ?? tr('Sem permissão', 'Not allowed')) }))
            }
        }
        return response
    }
}
