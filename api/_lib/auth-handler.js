// Conta, membros e convites. Mora no endpoint `state` pelo limite de 12 funções
// serverless do plano Hobby (ver AGENTS.md) e vem ANTES do portão geral: quem ainda
// não é membro precisa conseguir resgatar o convite que o torna um.
//
// Login é USUÁRIO + SENHA, sem e-mail nenhum (decisão do usuário: nada de serviço externo).
// O Supabase Auth exige um e-mail, então cada conta tem um endereço fictício
// `<usuário>@covil.local` que nunca recebe mensagem. A conta é criada AQUI, com a chave
// secreta e já confirmada, no resgate do convite (`register`); esqueceu a senha, o GM gera
// outra (`member-reset-password`).
//
//   POST { action: 'register', code, username, password, name? } → { mesa, role, username }  (SEM sessão)
//   GET  ?me=1                                    → { user, mesas: [{ id, name, role, displayName,
//                                                     sessionStartedAt, nextSessionAt, members }], rulesVersion,
//                                                     platformAdmin?, rulesNews? }
//   GET  ?members=1                               → { members: [...], invites: [...] }   (GM)
//   POST { action: 'invite-create', role?, maxUses?, days? } → { invite }               (GM)
//   POST { action: 'invite-revoke', code }                   → { ok }                  (GM)
//   POST { action: 'invite-accept', code }                   → { mesa, role }          (logado)
//   POST { action: 'member-set-role', user, role }           → { ok }                  (GM)
//   POST { action: 'member-remove', user }                   → { ok }                  (GM)
//   POST { action: 'member-leave' }                          → { ok }   (sai da mesa; o único GM não sai)
//   POST { action: 'mesa-create', name, requestId }          → { mesa } (qualquer conta; quem cria é o GM)
//   POST { action: 'mesa-delete', name }                     → { ok }   (quem criou; `name` confirma)
//   POST { action: 'member-set-name', name, user? }          → { ok }   (a própria / GM)
//   POST { action: 'member-reset-password', user }           → { password }            (GM)
//   GET  ?avatars=1                               → { avatars: { <userId>: url } }  (membro)
//   POST { action: 'member-set-avatar', url|null }           → { ok }   (a própria conta)
//   POST { action: 'sheet-assign', char, user|null }         → { ok }                  (GM)
//   POST { action: 'mesa-settings', name?, session?: 'start'|'end', nextSessionAt?: ISO|null }
//                                                             → { name, sessionStartedAt, nextSessionAt } (GM)
//
// O convite vale para a mesa EM QUE FOI CRIADO, não para a `?mesa=` do pedido: quem abre
// o link de outra mesa entra nela.

import { randomInt } from 'node:crypto'
import { supabase, isSupabaseConfigured } from './supabase.js'
import { forbidden, forgetMember, forgetOwner, isPlatformAdmin, memberRole } from './access.js'
import { ruleNewsCount } from './rules-platform.js'
import { isValidSlug, readCharacterSlices } from './table-store.js'
import { deleteImages, deleteTableImages, imagePath } from './images.js'
import { endSession, safely, startSession } from './trophy-store.js'
import { currentRulesVersion } from './rules-core.js'

import { mailConfig } from './mail.js'
import { publicAccounts, expired } from './saas.js'
import { forgetMesa, isUserMesa } from './mesas.js'
import { handleAccountRequest, isAccountRequest, isLegacyEmail, validPassword } from './account-handler.js'

const ok = (body = {}) => ({ status: 200, body: { ok: true, ...body, storeReady: isSupabaseConfigured() } })
const fail = (status, error) => ({ status, body: { error } })

const ACTIONS = new Set([
    'register', 'mesa-create', 'subscription-checkout', 'subscription-portal',
    'member-reset-password',
    'invite-create',
    'invite-revoke',
    'invite-accept',
    'member-set-role',
    'member-remove',
    'member-leave',
    'mesa-delete',
    'member-set-name',
    'member-set-avatar',
    'sheet-assign',
    'mesa-settings',
])

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
// Sem 0/O/1/I/L: o código é lido e digitado no celular.
const CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'
const ROLES = new Set(['player', 'gm'])

// O "e-mail" de cada conta. Mesmo valor de `USER_DOMAIN` em src/services/auth.ts.
export const USER_DOMAIN = 'covil.local'
const USERNAME = /^[a-z0-9][a-z0-9._-]{2,29}$/
const emailOf = (username) => `${username}@${USER_DOMAIN}`
/** O nome de usuário de uma conta, a partir do e-mail fictício (`null` se não for um). */
export const usernameOf = (email) =>
    typeof email === 'string' && email.endsWith(`@${USER_DOMAIN}`) ? email.slice(0, -USER_DOMAIN.length - 1) : null

export function isAuthRequest(method, query, body) {
    if (isAccountRequest(method, query, body)) return true
    if (method === 'GET') return !!query.me || !!query.members || !!query.avatars
    if (method === 'POST') return ACTIONS.has(body?.action)
    return false
}

function randomText(length) {
    let out = ''
    for (let i = 0; i < length; i += 1) out += CODE_ALPHABET[randomInt(CODE_ALPHABET.length)]
    return out
}

const newCode = () => randomText(12)
// Senha provisória que o GM passa à pessoa: fácil de ditar na mesa, sem 0/O/1/I/L.
export const newPassword = () => `${randomText(4)}-${randomText(4)}`.toLowerCase()

const cleanCode = (code) => String(code ?? '').trim().toUpperCase()

/**
 * Cria a conta a partir de um convite: confere o convite (sem consumir), cria o usuário já
 * confirmado e só então o resgata — o consumo é atômico no `accept_invite`. Se o resgate
 * falhar no meio (outro usou a última vaga), a conta recém-criada é apagada: nada de conta
 * órfã sem mesa.
 */
async function register(db, body) {
    const code = cleanCode(body.code)
    if (!/^[A-Z0-9]{8,32}$/.test(code)) return fail(400, 'Convite inválido')
    const username = String(body.username ?? '').trim().toLowerCase()
    if (!USERNAME.test(username)) {
        return fail(400, 'Usuário: de 3 a 30 caracteres, só letras minúsculas, números, ponto, hífen ou sublinhado')
    }
    if (!validPassword(body.password)) return fail(400, 'A senha precisa ter de 8 a 72 caracteres')
    const name = String(body.name ?? '').trim().slice(0, 40)

    const invite = check(
        await db.from('mesa_invites').select('expires_at, max_uses, uses, revoked').eq('code', code).maybeSingle(),
    )
    if (!invite || invite.revoked || new Date(invite.expires_at) < new Date() || invite.uses >= invite.max_uses) {
        return fail(404, 'Convite inválido, vencido ou já usado')
    }

    // O nome de quem já trocou o `@covil.local` por um e-mail continua sendo dele.
    if (check(await db.rpc('account_login_email', { p_username: username }))) {
        return fail(409, 'Esse nome de usuário já existe — escolha outro')
    }
    const created = await db.auth.admin.createUser({
        email: emailOf(username),
        password: body.password,
        email_confirm: true,
        user_metadata: { username },
    })
    if (created.error) {
        if (created.error.code === 'email_exists') return fail(409, 'Esse nome de usuário já existe — escolha outro')
        throw new Error(created.error.message)
    }
    const userId = created.data.user.id

    const rows = check(await db.rpc('accept_invite', { p_code: code, p_user: userId }))
    const joined = Array.isArray(rows) ? rows[0] : rows
    if (!joined) {
        await db.auth.admin.deleteUser(userId)
        return fail(404, 'Convite inválido, vencido ou já usado')
    }
    if (name) {
        check(await db.from('mesa_members').update({ display_name: name }).eq('mesa', joined.o_mesa).eq('user_id', userId))
    }
    return ok({ mesa: joined.o_mesa, role: joined.o_role, username })
}

/** Conta de e-mail não tem usuário: entra na mesa com o nome do cadastro (ou o primeiro nome do Google), nunca com o e-mail. */
async function nameInTable(db, mesa, userId) {
    const { data } = await db.auth.admin.getUserById(userId)
    const meta = data?.user?.user_metadata ?? {}
    // Conta de usuário e senha não guarda nome: leva o que a pessoa usa na última mesa em que entrou.
    const { data: before } = await db.from('mesa_members').select('display_name').eq('user_id', userId).neq('mesa', mesa)
        .not('display_name', 'is', null).order('last_seen', { ascending: false }).limit(1)
    const name = [meta.display_name, before?.[0]?.display_name, meta.given_name, String(meta.full_name ?? '').split(' ')[0]]
        .find((n) => typeof n === 'string' && n.trim())?.trim().slice(0, 40)
    if (!name) return
    const { error } = await db.from('mesa_members').update({ display_name: name })
        .eq('mesa', mesa).eq('user_id', userId).is('display_name', null)
    if (error) console.error('[auth] nome na mesa:', error.message)
}

function check(result) {
    if (result.error) throw new Error(result.error.message)
    return result.data
}

/**
 * "Visto por último" na mesa aberta (membros e painel da plataforma). Era o upsert do cliente, que o login cortou;
 * agora o servidor marca ao abrir o app, no máximo a cada 10 min. Falha só vai para o log.
 */
async function markSeen(db, mesa, userId) {
    const { error } = await db.from('mesa_members').update({ last_seen: new Date().toISOString() })
        .eq('mesa', mesa).eq('user_id', userId).lt('last_seen', new Date(Date.now() - 600_000).toISOString())
    if (error) console.error('[auth] last_seen:', error.message)
}

/** Só mesa criada por usuário, e só por quem a criou. Se a conta de quem criou sumiu, por qualquer GM dela. */
const canDelete = (mesa, role, creator, userId) => isUserMesa(mesa) && role === 'gm' && (!creator || creator === userId)

async function readMe(db, access) {
    const rows = check(
        await db
            .from('mesa_members')
            .select('mesa, role, display_name, mesas(name, created_by, session_started_at, next_session_at)')
            .eq('user_id', access.userId),
    )
    const counts = new Map(
        (check(await db.rpc('mesa_account_counts', { p_user: access.userId })) ?? [])
            .map((c) => [c.o_mesa, Number(c.o_accounts)]),
    )
    // Admin da plataforma vê a base de regras e o aviso de livros novos/erratas (a verificação semanal marca).
    const platformAdmin = await isPlatformAdmin(access.userId)
    return {
        // Versão do catálogo do Criador: mudou, o cliente baixa só as listas que usar (BASE-DE-REGRAS §5).
        account: access.account ?? null,
        rulesVersion: await currentRulesVersion(),
        ...(platformAdmin ? { platformAdmin: true, rulesNews: await ruleNewsCount().catch(() => 0) } : {}),
        // `legacy`: ainda sem e-mail real, a tela oferece adicionar um (se o envio estiver configurado).
        user: { id: access.userId, email: access.email, canAddEmail: isLegacyEmail(access.email) && mailConfig() !== null, username: access.username ?? usernameOf(access.email) },
        mesas: (rows ?? []).map((r) => ({
            id: r.mesa,
            name: r.mesas?.name ?? r.mesa,
            role: r.role,
            // Quem criou a mesa pode excluí-la (`mesa-delete`).
            deletable: canDelete(r.mesa, r.role, r.mesas?.created_by, access.userId),
            displayName: r.display_name ?? null,
            sessionStartedAt: r.mesas?.session_started_at ?? null,
            nextSessionAt: r.mesas?.next_session_at ?? null,
            members: counts.get(r.mesa) ?? null,
        })),
    }
}

/**
 * A imagem de cada membro: a que a pessoa enviou; sem ela, o token da primeira ficha que
 * ela possui; sem ficha (o GM, em geral), nada — a tela cai nas iniciais.
 */
async function readAvatars(db, mesa) {
    const members = check(await db.from('mesa_members').select('user_id').eq('mesa', mesa)) ?? []
    const sheets = check(await db.from('sheets').select('slug, owner_id').eq('mesa', mesa).order('slug')) ?? []
    const slices = await readCharacterSlices(mesa, sheets.map((s) => s.slug), ['token'])
    const tokenOf = new Map()
    for (const s of sheets) {
        const url = slices[s.slug]?.token?.url
        if (s.owner_id && typeof url === 'string' && !tokenOf.has(s.owner_id)) tokenOf.set(s.owner_id, url)
    }
    const out = {}
    await Promise.all(members.map(async ({ user_id: id }) => {
        const { data } = await db.auth.admin.getUserById(id)
        const own = data?.user?.user_metadata?.avatar
        // Foto guardada na pasta de OUTRA mesa: quem está nesta não consegue baixá-la.
        const [, folder, file] = (imagePath(own) ?? '').split('/')
        const visible = typeof own === 'string' && (!file || folder === mesa)
        const url = (visible && own) || tokenOf.get(id)
        if (url) out[id] = url
    }))
    return out
}

async function readMembers(db, mesa) {
    const rows = check(
        await db
            .from('mesa_members')
            .select('user_id, role, display_name, joined_at, last_seen')
            .eq('mesa', mesa)
            .order('joined_at'),
    )
    // O e-mail mora no Auth, não em `mesa_members`. Paginado: as sessões anônimas de antes do
    // login são centenas, e a primeira página deixava de fora justamente as contas novas.
    const users = new Map()
    // Mesa criada por usuário: o GM vê só quem está nela, e nunca o e-mail.
    if (publicAccounts() || isUserMesa(mesa)) {
        const identities = check(await db.rpc('table_identities', { p_mesa: mesa }))
        for (const u of identities) users.set(u.id, { username: u.username, is_anonymous: u.anonymous })
    } else for (let page = 1; page <= 20; page += 1) {
        const { data, error } = await db.auth.admin.listUsers({ page, perPage: 1000 })
        if (error) throw new Error(error.message)
        for (const u of data?.users ?? []) users.set(u.id, u)
        if ((data?.users?.length ?? 0) < 1000) break
    }

    const sheets = check(await db.from('sheets').select('slug, name, owner_id').eq('mesa', mesa)) ?? []
    const invites = check(
        await db
            .from('mesa_invites')
            .select('code, role, created_at, expires_at, max_uses, uses, revoked')
            .eq('mesa', mesa)
            .order('created_at', { ascending: false })
            .limit(50),
    )
    return {
        members: (rows ?? []).map((r) => ({
            userId: r.user_id,
            email: users.get(r.user_id)?.email || null,
            username: users.get(r.user_id)?.username ?? users.get(r.user_id)?.app_metadata?.username ?? usernameOf(users.get(r.user_id)?.email),
            // Aparelho do app antigo (sessão anônima, sem conta): sai no cutover.
            anonymous: users.get(r.user_id)?.is_anonymous === true,
            role: r.role,
            displayName: r.display_name ?? null,
            joinedAt: r.joined_at,
            lastSeen: r.last_seen,
        })),
        sheets: sheets.map((s) => ({ slug: s.slug, name: s.name, ownerId: s.owner_id ?? null })),
        invites: (invites ?? []).map((i) => ({
            code: i.code,
            role: i.role,
            createdAt: i.created_at,
            expiresAt: i.expires_at,
            maxUses: i.max_uses,
            uses: i.uses,
            revoked: i.revoked,
        })),
    }
}

/** `access`: o que `resolveAccess` devolveu (`userId`, `email`, `role`, `enforce`). */
export async function handleAuthRequest(mesa, method, query, body, access, { req, lang } = {}) {
    if (isAccountRequest(method, query, body)) return handleAccountRequest(method, body, access, req, lang)
    const db = supabase()
    if (!db) return fail(503, 'O login precisa do Supabase configurado no servidor')
    // Criar a conta é o único pedido sem sessão: o convite é a credencial.
    if (method === 'POST' && body.action === 'register') return publicAccounts() ? forbidden() : register(db, body)
    if (!access.userId) return fail(401, 'Entre na sua conta para continuar')
    if (publicAccounts() && !access.account) return fail(403, 'Confirme seu e-mail para continuar')
    if (method === 'GET' && query.me) {
        if (typeof query.seen === 'string' && query.seen.length <= 64) await markSeen(db, query.seen, access.userId)
        return ok(await readMe(db, access))
    }
    if (method === 'POST' && ['subscription-checkout','subscription-portal'].includes(body?.action)) {
        if (!publicAccounts() || !access.account?.billingTest) return forbidden()
        const { billingLink } = await import('./stripe-test.js')
        return billingLink(access, body)
    }
    if (publicAccounts() && !access.account?.active) return expired()
    if (method === 'POST' && body.action === 'mesa-create') {
        const name = typeof body.name === 'string' ? body.name.trim() : ''
        if (name.length < 2 || name.length > 40) return fail(400, 'O nome da mesa precisa ter de 2 a 40 caracteres')
        if (!UUID.test(String(body.requestId))) return fail(400, 'Conta inválida')
        const id = check(await db.rpc('create_owned_table', { p_user: access.userId, p_request: body.requestId, p_name: name }))
        if (!id) return fail(429, 'Limite diário de criação de mesas atingido')
        await nameInTable(db, id, access.userId)
        return ok({ mesa: id })
    }
    // Gestão de conta exige GM DE VERDADE mesmo com a cobrança desligada: ali `access.role` vem
    // nulo, e liberar geral deixaria qualquer um se promover ou trocar a senha de um GM antes do
    // cutover. Por isso o papel é lido aqui, e não pelo `isGm(access, legado)` dos outros handlers.
    const gm = (access.role ?? (await memberRole(mesa, access.userId))) === 'gm'

    if (method === 'GET') {
        if (query.avatars) {
            if (!(access.role ?? (await memberRole(mesa, access.userId)))) return forbidden()
            return ok({ avatars: await readAvatars(db, mesa) })
        }
        if (!gm) return forbidden()
        return ok(await readMembers(db, mesa))
    }

    const { action } = body

    if (action === 'invite-accept') {
        const code = cleanCode(body.code)
        if (!/^[A-Z0-9]{8,32}$/.test(code)) return fail(400, 'Convite inválido')
        const rows = check(await db.rpc('accept_invite', { p_code: code, p_user: access.userId }))
        const joined = Array.isArray(rows) ? rows[0] : rows
        if (!joined) return fail(404, 'Convite inválido, vencido ou já usado')
        forgetMember(joined.o_mesa, access.userId)
        await nameInTable(db, joined.o_mesa, access.userId)
        return ok({ mesa: joined.o_mesa, role: joined.o_role })
    }

    if (action === 'member-set-avatar') {
        // Só a própria conta: a imagem é a cara da pessoa na plataforma.
        const url = body.url == null ? null : String(body.url)
        if (url !== null && !imagePath(url)?.startsWith('tokens/')) return fail(400, 'Imagem inválida')
        const { data: found, error } = await db.auth.admin.getUserById(access.userId)
        if (error || !found?.user) throw new Error(error?.message ?? 'Conta não encontrada')
        const meta = found.user.user_metadata ?? {}
        const old = typeof meta.avatar === 'string' ? meta.avatar : null
        // O admin troca o `user_metadata` inteiro (o idioma mora ali): reenvia o que já tinha.
        const next = { ...meta }
        if (url) next.avatar = url
        else delete next.avatar
        const upd = await db.auth.admin.updateUserById(access.userId, { user_metadata: next })
        if (upd.error) throw new Error(upd.error.message)
        if (old && old !== url) await deleteImages([old], access.userId)
        return ok()
    }

    if (action === 'member-set-name') {
        const target = body.user ?? access.userId
        if (!UUID.test(String(target))) return fail(400, 'Campo "user" inválido')
        const self = target === access.userId
        if (!self && !gm) return forbidden()
        const name = String(body.name ?? '').trim()
        if (name.length < 1 || name.length > 40) return fail(400, 'O nome precisa ter de 1 a 40 caracteres')
        check(await db.from('mesa_members').update({ display_name: name }).eq('mesa', mesa).eq('user_id', target))
        return ok()
    }

    if (action === 'member-leave') {
        const role = await memberRole(mesa, access.userId)
        if (!role) return fail(404, 'Essa pessoa não está na mesa')
        if (gm) {
            const result = check(await db.rpc('change_table_member', { p_mesa: mesa, p_actor: access.userId, p_target: access.userId, p_role: null }))
            if (result === 'last') return fail(409, 'Você é o único GM desta mesa — promova outra pessoa antes de sair')
            if (result !== 'ok') return forbidden()
        } else {
            check(await db.from('mesa_members').delete().eq('mesa', mesa).eq('user_id', access.userId).eq('role', 'player'))
        }
        forgetMember(mesa, access.userId)
        return ok()
    }

    // Daqui em diante é tudo do GM.
    if (!gm) return forbidden()

    if (action === 'invite-create') {
        const role = body.role ?? 'player'
        if (!ROLES.has(role)) return fail(400, 'Campo "role" inválido')
        const maxUses = body.maxUses == null ? 1 : Number(body.maxUses)
        if (!Number.isInteger(maxUses) || maxUses < 1 || maxUses > 50) return fail(400, 'Campo "maxUses" inválido (1 a 50)')
        const days = body.days == null ? 7 : Number(body.days)
        if (!Number.isInteger(days) || days < 1 || days > 30) return fail(400, 'Campo "days" inválido (1 a 30)')
        const row = {
            code: newCode(),
            mesa,
            role,
            created_by: access.userId,
            expires_at: new Date(Date.now() + days * 86_400_000).toISOString(),
            max_uses: maxUses,
        }
        check(await db.from('mesa_invites').insert(row))
        return ok({ invite: { code: row.code, role, expiresAt: row.expires_at, maxUses, uses: 0, revoked: false } })
    }

    if (action === 'invite-revoke') {
        const code = String(body.code ?? '').toUpperCase()
        if (!/^[A-Z0-9]{8,32}$/.test(code)) return fail(400, 'Campo "code" inválido')
        check(await db.from('mesa_invites').update({ revoked: true }).eq('mesa', mesa).eq('code', code))
        return ok()
    }

    if (action === 'member-set-role' || action === 'member-remove') {
        const user = String(body.user ?? '')
        if (!UUID.test(user)) return fail(400, 'Campo "user" inválido')
        if (action === 'member-set-role' && !ROLES.has(body.role)) return fail(400, 'Campo "role" inválido')
        // No banco, com a mesa travada: duas pessoas ao mesmo tempo não deixam a mesa sem GM.
        const result = check(await db.rpc('change_table_member', { p_mesa: mesa, p_actor: access.userId, p_target: user, p_role: action === 'member-remove' ? null : body.role }))
        if (result === 'last') return fail(409, 'A mesa precisa de pelo menos um GM — promova outra pessoa antes')
        if (result === 'missing') return fail(404, 'Essa pessoa não está na mesa')
        if (result !== 'ok') return forbidden()
        forgetMember(mesa, user)
        return ok()
    }

    if (action === 'member-reset-password') {
        // Qualquer conta cria mesa e convida: o GM de uma dessas tomaria a conta de quem só aceitou o convite.
        if (publicAccounts() || isUserMesa(mesa)) return forbidden('Nesta mesa o GM não troca senhas — quem esqueceu a sua fala com a administração do Dice Lair')
        const user = String(body.user ?? '')
        if (!UUID.test(user)) return fail(400, 'Campo "user" inválido')
        if (!(await memberRole(mesa, user))) return fail(404, 'Essa pessoa não está na mesa')
        // Conta com e-mail recupera por ele: um GM não pode assumir a conta de quem só joga na mesa dele.
        const { data: target } = await db.auth.admin.getUserById(user)
        if (!isLegacyEmail(target?.user?.email)) return fail(409, 'Essa conta tem e-mail — a própria pessoa recupera a senha')
        const password = newPassword()
        const { error } = await db.auth.admin.updateUserById(user, { password })
        if (error) throw new Error(error.message)
        return ok({ password })
    }

    if (action === 'mesa-delete') {
        const row = check(await db.from('mesas').select('name, created_by').eq('id', mesa).maybeSingle())
        if (!row || !canDelete(mesa, 'gm', row.created_by, access.userId)) return forbidden('Só quem criou a mesa pode excluí-la')
        if (String(body.name ?? '').trim() !== row.name) return fail(400, 'Digite o nome da mesa para confirmar')
        // Tudo da mesa sai junto (chaves estrangeiras em cascata); as imagens moram no Storage e saem depois.
        check(await db.from('mesas').delete().eq('id', mesa))
        forgetMesa(mesa)
        await deleteTableImages(mesa)
        return ok()
    }

    if (action === 'mesa-settings') {
        const patch = {}
        if (body.name !== undefined) {
            const name = String(body.name ?? '').trim()
            if (name.length < 2 || name.length > 40) return fail(400, 'O nome da mesa precisa ter de 2 a 40 caracteres')
            patch.name = name
        }
        if (body.session !== undefined) {
            if (body.session === 'start') patch.session_started_at = new Date().toISOString()
            else if (body.session === 'end') patch.session_started_at = null
            else return fail(400, 'Campo "session" inválido')
        }
        if (body.nextSessionAt !== undefined) {
            if (body.nextSessionAt === null) patch.next_session_at = null
            else {
                const at = Date.parse(String(body.nextSessionAt))
                if (!Number.isFinite(at)) return fail(400, 'Campo "nextSessionAt" inválido')
                patch.next_session_at = new Date(at).toISOString()
            }
        }
        if (Object.keys(patch).length === 0) return fail(400, 'Nada para mudar')
        // A sessão que está acabando (para o histórico de sessões dos troféus).
        const wasStarted = body.session === 'end'
            ? check(await db.from('mesas').select('session_started_at').eq('id', mesa).maybeSingle())?.session_started_at ?? null
            : null
        const rows = check(
            await db.from('mesas').update(patch).eq('id', mesa).select('name, session_started_at, next_session_at'),
        )
        const row = rows?.[0]
        if (body.session === 'start') await safely('abrir sessão', () => startSession(mesa, access?.userId ?? null))
        if (body.session === 'end' && wasStarted) await safely('encerrar sessão', () => endSession(mesa, access?.userId ?? null, wasStarted))
        return ok({
            name: row?.name ?? null,
            sessionStartedAt: row?.session_started_at ?? null,
            nextSessionAt: row?.next_session_at ?? null,
        })
    }

    if (action === 'sheet-assign') {
        const slug = String(body.char ?? '')
        if (!isValidSlug(slug)) return fail(400, 'Campo "char" inválido')
        const user = body.user ?? null
        if (user !== null) {
            if (!UUID.test(String(user))) return fail(400, 'Campo "user" inválido')
            if (!(await memberRole(mesa, user))) return fail(404, 'Essa pessoa não está na mesa')
            const { data: found } = await db.auth.admin.getUserById(user)
            if (!found?.user || found.user.is_anonymous) return fail(400, 'Dono de ficha precisa ter conta')
        }
        const rows = check(
            await db.from('sheets').update({ owner_id: user }).eq('mesa', mesa).eq('slug', slug).select('slug'),
        )
        if (!rows?.length) return fail(404, 'Ficha não publicada')
        forgetOwner(mesa, slug)
        return ok()
    }

    return fail(400, 'Ação desconhecida')
}
