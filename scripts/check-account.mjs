// Confere a conta da pessoa (cadastro confirmado por link, senha, e-mail da conta antiga, termos e exclusão) contra o
// banco REAL, pelo mesmo `routeState` do servidor. Não envia e-mail nenhum: os links saem da Admin API (`generateLink`)
// e o Resend é trocado por uma caixa em memória.
//
//   node --env-file=.env scripts/check-account.mjs
//
// Cria contas `teste-conta-*` e APAGA tudo no fim. No começo e no fim tira um retrato das contas que já existiam
// (id, e-mail, senha, papel): qualquer diferença nelas é falha.

import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { createClient } from '@supabase/supabase-js'
import { passwordFields } from './test-login.mjs'

process.env.SAAS_ENABLED = '1' // só neste processo
process.env.RESEND_API_KEY = 'teste'
process.env.MAIL_FROM = 'Dice Lair <teste@example.test>'
process.env.APP_ORIGIN = 'https://teste.example.test'

const inbox = []
const realFetch = globalThis.fetch
globalThis.fetch = async (url, init) => {
    if (String(url).startsWith('https://api.resend.com/')) {
        inbox.push(JSON.parse(init.body))
        return new Response('{}', { status: 200 })
    }
    return realFetch(url, init)
}

const { supabase } = await import('../api/_lib/supabase.js')
const { routeState } = await import('../api/_lib/state-router.js')
const { TERMS_VERSION } = await import('../api/_lib/account-handler.js')
const db = supabase()
const url = process.env.SUPABASE_URL
const publishable = process.env.VITE_SUPABASE_PUBLISHABLE_KEY
if (!db || !publishable || !process.env.SUPABASE_DB_URL) {
    console.error('Rode com --env-file=.env (SUPABASE_URL, SUPABASE_SECRET_KEY, VITE_SUPABASE_PUBLISHABLE_KEY e SUPABASE_DB_URL).')
    process.exit(2)
}

const stamp = Date.now().toString(36)
const mail = (name) => `teste-conta-${name}-${stamp}@example.test`
const ids = new Set()
const tables = []
let failures = 0
const expect = (name, got, want) => {
    if (JSON.stringify(got) === JSON.stringify(want)) return console.log(`  ok   ${name}`)
    failures += 1
    console.log(`  FAIL ${name}: esperava ${JSON.stringify(want)}, veio ${JSON.stringify(got)}`)
}
const must = ({ data, error }) => { if (error) throw error; return data }
const browser = (options = {}) => createClient(url, publishable, { auth: { persistSession: false, autoRefreshToken: false, ...options } })
const enter = async (email, password) => (await browser().auth.signInWithPassword({ email, password })).data.session
const call = (token, body, query = {}) => routeState({
    req: { headers: token ? { authorization: `Bearer ${token}` } : {} }, method: body ? 'POST' : 'GET', query, body: body ?? {},
})
const link = async (params) => {
    const data = must(await db.auth.admin.generateLink(params))
    ids.add(data.user.id)
    return data
}
async function account(email, password) {
    const user = must(await db.auth.admin.createUser({ email, ...passwordFields(password), email_confirm: true })).user
    ids.add(user.id)
    return { id: user.id, token: password ? (await enter(email, password)).access_token : null }
}

// O retrato das contas de verdade. `last_sign_in_at` fica fora: a pessoa pode entrar durante o teste.
function snapshot() {
    const conn = new URL(process.env.SUPABASE_DB_URL)
    const sql = `select u.id, u.email, u.encrypted_password, u.email_confirmed_at, a.lifetime_reason, n.username,
        (select string_agg(mesa || role, ',' order by mesa) from public.mesa_members where user_id = u.id),
        (select string_agg(mesa || slug, ',' order by mesa, slug) from public.sheets where owner_id = u.id)
        from auth.users u left join public.account_access a on a.user_id = u.id left join public.account_usernames n on n.user_id = u.id
        where not coalesce(u.is_anonymous, false) and coalesce(u.email, '') not like 'teste-%' and coalesce(u.email, '') not like '%@example.test' order by u.id`
    const out = execFileSync('psql', ['-X', '-qtA', '-c', sql], {
        encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'],
        env: {
            ...process.env, PGHOST: conn.hostname, PGPORT: conn.port || '5432', PGUSER: decodeURIComponent(conn.username),
            PGPASSWORD: decodeURIComponent(conn.password), PGDATABASE: conn.pathname.slice(1), PGSSLMODE: 'require',
        },
    })
    return { rows: out.trim().split('\n').length, hash: createHash('sha256').update(out).digest('hex') }
}

const before = snapshot()
try {
    // Espera todos, mesmo com erro: a limpeza não pode correr enquanto outro ainda cria conta.
    const done = await Promise.allSettled([
        (async () => { // Cadastro e senha esquecida, como o navegador faz (fluxo PKCE + token_hash).
            const email = mail('nova')
            const made = await link({ type: 'signup', email, password: 'senha-nova-1' })
            expect('sem confirmar não entra', await enter(email, 'senha-nova-1'), null)
            expect('sem confirmar não tem acesso', must(await db.rpc('account_status', { p_user: made.user.id })), null)
            const c = browser({ flowType: 'pkce' })
            expect('o link de cadastro abre sessão', !!(await c.auth.verifyOtp({ type: 'signup', token_hash: made.properties.hashed_token })).data.session, true)
            expect('o mesmo link não vale duas vezes', !!(await browser().auth.verifyOtp({ type: 'signup', token_hash: made.properties.hashed_token })).error, true)
            expect('confirmada, entra', !!(await enter(email, 'senha-nova-1')), true)
            const rec = await link({ type: 'recovery', email })
            const r = browser({ flowType: 'pkce' })
            expect('o link de senha esquecida abre sessão', !!(await r.auth.verifyOtp({ type: 'recovery', token_hash: rec.properties.hashed_token })).data.session, true)
            expect('define a senha nova', (await r.auth.updateUser({ password: 'senha-nova-2' })).error, null)
            expect('a senha esquecida deixa de valer', await enter(email, 'senha-nova-1'), null)
            expect('a nova entra', !!(await enter(email, 'senha-nova-2')), true)
        })(),
        (async () => { // Troca de senha com a atual, encerrando os outros aparelhos.
            const email = mail('troca')
            const u = await account(email, 'senha-velha')
            const other = browser()
            must(await other.auth.signInWithPassword({ email, password: 'senha-velha' }))
            const change = (current, password) => call(u.token, { action: 'account-password', current, password })
            expect('troca sem sessão → 401', (await call(null, { action: 'account-password', current: 'x', password: 'senha-trocada' })).status, 401)
            expect('senha atual errada → 400', (await change('errada', 'senha-trocada')).status, 400)
            expect('senha curta → 400', (await change('senha-velha', '1234567')).status, 400)
            expect('troca → 200', (await change('senha-velha', 'senha-trocada')).status, 200)
            expect('o outro aparelho cai', !!(await other.auth.refreshSession()).error, true)
            expect('este aparelho continua', !!(await db.auth.getUser(u.token)).data.user, true)
            expect('a nova entra', !!(await enter(email, 'senha-trocada')), true)
        })(),
        (async () => { // Conta antiga ganha e-mail e continua a mesma.
            const username = `teste-conta-${stamp}`
            const u = await account(`${username}@covil.local`, 'antiga')
            const loginAs = (password, name = username) => call(null, { action: 'account-login', username: name, password })
            expect('conta antiga vê que não tem e-mail', (({ legacy, username: n, email }) => ({ legacy, n, email }))((await call(u.token, null, { account: '1' })).body), { legacy: true, n: username, email: null })
            const ask = (email, password) => call(u.token, { action: 'account-email', email, password })
            expect('pedir e-mail com senha errada → 400', (await ask(mail('antiga'), 'errada')).status, 400)
            expect('e-mail inválido → 400', (await ask('nada', 'antiga')).status, 400)
            expect('outro @covil.local → 400', (await ask('x@covil.local', 'antiga')).status, 400)
            expect('pedir e-mail → 200', (await ask(mail('antiga'), 'antiga')).status, 200)
            const sent = inbox.find((m) => m.to[0] === mail('antiga'))
            expect('o link usa a origem configurada', sent?.html.includes('https://teste.example.test/confirmar?type=account_email'), true)
            const token = sent?.text.match(/token=([0-9a-f]{64})/)?.[1]
            expect('token inventado → 400', (await call(null, { action: 'account-email-confirm', token: 'a'.repeat(64) })).status, 400)
            const twice = await Promise.all([1, 2].map(() => call(null, { action: 'account-email-confirm', token })))
            expect('o link vale uma vez, mesmo em dois cliques', twice.map((r) => r.status).sort(), [200, 400])
            const now = must(await db.auth.admin.getUserById(u.id)).user
            expect('mesmo UUID, e-mail novo e usuário guardado', [now.email, now.app_metadata.username], [mail('antiga'), username])
            expect('entra pelo e-mail com a MESMA senha (6 letras)', !!(await enter(mail('antiga'), 'antiga')), true)
            const byName = await loginAs('antiga')
            expect('entra pelo usuário antigo', !!(await db.auth.getUser(byName.body.session?.access_token)).data.user, true)
            const wrong = await loginAs('errada')
            const ghost = await loginAs('errada', `teste-fantasma-${stamp}`.slice(0, 30))
            expect('senha errada e usuário inexistente: a mesma resposta', [wrong.status, wrong.body], [ghost.status, ghost.body])
            expect('segundo pedido de e-mail → 409', (await ask(mail('outra'), 'antiga')).status, 409)
        })(),
        (async () => { // E-mail de outra conta não é revelado.
            const taken = mail('ocupado')
            await account(taken, 'senha-ocupada')
            const u = await account(`teste-conta-b${stamp}@covil.local`, 'antiga')
            expect('e-mail ocupado: mesma resposta', (await call(u.token, { action: 'account-email', email: taken, password: 'antiga' })).status, 200)
            expect('e o aviso não leva link', inbox.find((m) => m.to[0] === taken)?.html.includes('/confirmar'), false)
        })(),
        (async () => { // Limite de tentativas.
            const name = `teste-limite-${stamp}`.slice(0, 30)
            const codes = []
            for (let i = 0; i < 11; i += 1) codes.push((await call(null, { action: 'account-login', username: name, password: 'x' })).status)
            expect('a 11ª tentativa → 429', [codes[0], codes[10]], [400, 429])
        })(),
        (async () => { // Termos e exclusão.
            const [gm, player] = await Promise.all([account(mail('gm'), 'senha-do-gm'), account(mail('jogador'), 'senha-jogador')])
            const terms = (version) => call(gm.token, { action: 'account-terms', version })
            expect('versão errada dos termos → 400', (await terms('0')).status, 400)
            expect('aceite dos termos → 200', (await terms(TERMS_VERSION)).status, 200)
            expect('me traz o aceite', (await call(gm.token, null, { me: '1' })).body.account?.terms, TERMS_VERSION)
            const table = (await call(gm.token, { action: 'mesa-create', name: 'teste-conta', requestId: crypto.randomUUID() })).body.mesa
            tables.push(table)
            must(await db.from('mesa_members').insert({ mesa: table, user_id: player.id, role: 'player' }))
            const del = (body) => call(gm.token, { action: 'account-delete', ...body })
            expect('excluir sem a palavra → 400', (await del({ password: 'senha-do-gm' })).status, 400)
            expect('excluir com senha errada → 400', (await del({ password: 'errada', confirm: 'EXCLUIR' })).status, 400)
            const blocked = await del({ password: 'senha-do-gm', confirm: 'EXCLUIR' })
            expect('única GM com jogador → 409 com a mesa', [blocked.status, blocked.body.tables?.[0]?.id], [409, table])
            must(await db.from('mesa_members').update({ role: 'gm' }).eq('mesa', table).eq('user_id', player.id))
            expect('com outra GM, exclui → 200', (await del({ password: 'senha-do-gm', confirm: 'delete' })).status, 200)
            expect('a conta sumiu', (await db.auth.admin.getUserById(gm.id)).data?.user ?? null, null)
            expect('a mesa ficou com quem estava', must(await db.from('mesas').select('id').eq('id', table)).length, 1)
            expect('o mesmo e-mail cria conta nova', !!(await account(mail('gm'), 'outra-senha')).id, true)
        })(),
    ])
    const broken = done.find((r) => r.status === 'rejected')
    if (broken) throw broken.reason
} catch (error) {
    failures += 1
    console.error('Erro inesperado:', error)
} finally {
    for (const id of tables.filter((t) => /^m-[0-9a-f]{32}$/.test(t ?? ''))) await db.from('mesas').delete().eq('id', id)
    await Promise.all([...ids].map((id) => db.auth.admin.deleteUser(id)))
    const after = snapshot()
    expect(`as ${before.rows} contas que já existiam estão intactas`, after, before)
}
console.log(failures ? `\n${failures} falha(s).` : '\nTudo certo.')
process.exit(failures ? 1 : 0)
