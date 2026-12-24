// Os fluxos de conta na tela, a 320 px, pelo Brave headless (CDP): cadastro, link de confirmação, primeira mesa, troca de
// senha, exclusão, senha esquecida, termos e a conta antiga por usuário; no fim, a entrada por convite com o modo público
// DESLIGADO. Banco REAL com contas `teste-ui-*`, apagadas no fim. Nenhum e-mail sai: as chamadas que enviariam são
// respondidas aqui, e os links vêm da Admin API.
//
//   node --env-file=.env scripts/check-account-ui.mjs [--shots <pasta>]

import { spawn } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createClient } from '@supabase/supabase-js'
import { passwordFields } from './test-login.mjs'

const args = process.argv.slice(2)
const shots = args.includes('--shots') ? args[args.indexOf('--shots') + 1] : join(tmpdir(), `account-ui-${Date.now()}`)
mkdirSync(shots, { recursive: true })
const db = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SECRET_KEY, { auth: { persistSession: false, autoRefreshToken: false } })
const stamp = Date.now().toString(36)
const mail = (n) => `teste-ui-${n}-${stamp}@example.test`
const ids = new Set()
const procs = []
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
let failures = 0
const check = (name, ok) => { if (!ok) failures += 1; console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${name}`) }
const must = ({ data, error }) => { if (error) throw error; return data }

const PORT = { saas: 5196, legacy: 5197 }
const start = (cmd, argv, env) => {
    const p = spawn(cmd, argv, { env: { ...process.env, ...env }, stdio: 'ignore' })
    procs.push(p)
    return p
}
async function up(url) {
    for (let i = 0; i < 100; i += 1) {
        if (await fetch(url).then(() => true, () => false)) return
        await sleep(200)
    }
    throw new Error(`Não subiu: ${url}`)
}
const api = (saas) => start('node', ['--import', './scripts/test-login.mjs', 'server/index.mjs'], {
    PORT: '3001', SAAS_ENABLED: saas, AUTH_REQUIRED: '1', RESEND_API_KEY: 'teste', MAIL_FROM: 'teste@example.test', APP_ORIGIN: 'http://localhost:5196',
})
const vite = (port, saas) => start('node_modules/.bin/vite', ['--port', String(port), '--strictPort'], {
    VITE_SAAS_ENABLED: saas, VITE_ACCOUNT_EMAIL: saas, VITE_GOOGLE_LOGIN: saas,
    // Chave pública de teste da Cloudflare: o desafio sempre passa.
    VITE_TURNSTILE_SITE_KEY: saas === '1' ? '1x00000000000000000000AA' : '',
})

let ws, seq = 0
const waiting = new Map()
const send = (method, params = {}) => new Promise((resolve, reject) => {
    const id = ++seq
    waiting.set(id, { resolve, reject })
    ws.send(JSON.stringify({ id, method, params }))
})
const CORS = [['Content-Type', 'application/json'], ['Access-Control-Allow-Origin', '*'], ['Access-Control-Allow-Headers', '*']].map(([name, value]) => ({ name, value }))
/** O login sai daqui, e não da página: o CAPTCHA de produção recusa a chave de teste, e a secreta não entra no navegador. */
async function passLogin(requestId, request) {
    let status = 200
    let body = '{}'
    if (request.method === 'POST') {
        const res = await fetch(request.url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: request.postData })
        status = res.status
        body = await res.text()
    }
    await send('Fetch.fulfillRequest', { requestId, responseCode: status, body: Buffer.from(body).toString('base64'), responseHeaders: CORS })
}
const evaluate = async (expression) => {
    const out = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })
    if (out.exceptionDetails) throw new Error(out.exceptionDetails.exception?.description ?? out.exceptionDetails.text)
    return out.result.value
}
const sees = async (text, ms = 15000) => {
    for (const until = Date.now() + ms; Date.now() < until; await sleep(150)) {
        if (await evaluate(`(document.body?.innerText ?? '').replace(/\\s+/g, ' ').toLowerCase().includes(${JSON.stringify(text.toLowerCase())})`).catch(() => false)) return true
    }
    return false
}
const click = async (text) => {
    for (let i = 0; i < 40; i += 1) {
        const ok = await evaluate(`(() => {
            const el = [...document.querySelectorAll('button, [role=button], [role=menuitem], [role=tab], label')]
                .filter((e) => e.offsetParent !== null && !e.disabled && [e.innerText.trim(), e.getAttribute('aria-label') ?? ''].some((t) => t.startsWith(${JSON.stringify(text)}))).at(-1)
            if (!el) return false
            el.scrollIntoView({ block: 'center' })
            el.click()
            return true
        })()`).catch(() => false)
        if (ok) return sleep(250)
        await sleep(150)
    }
    throw new Error(`Botão não encontrado: ${text}`)
}
const type = async (label, value) => {
    for (let i = 0; i < 40; i += 1) {
        const ok = await evaluate(`(() => {
            const l = [...document.querySelectorAll('label')].filter((x) => x.offsetParent !== null && x.innerText.replace(/[\\s*]+$/, '') === ${JSON.stringify(label)}).at(-1)
            const input = l && document.getElementById(l.htmlFor)
            if (!input) return false
            Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(input, ${JSON.stringify(value)})
            input.dispatchEvent(new Event('input', { bubbles: true }))
            return true
        })()`).catch(() => false)
        if (ok) return
        await sleep(150)
    }
    throw new Error(`Campo não encontrado: ${label}`)
}
const go = async (url) => { await send('Page.navigate', { url }); await sleep(500) }
const clean = async (port) => { await go(`http://localhost:${port}/manifest.webmanifest`); await evaluate('localStorage.clear(); sessionStorage.clear()').catch(() => {}) }
const shot = async (name) => {
    await sleep(450) // a animação de entrada
    const { data } = await send('Page.captureScreenshot', { format: 'png' })
    writeFileSync(join(shots, `${name}.png`), Buffer.from(data, 'base64'))
    const wide = await evaluate('document.documentElement.scrollWidth')
    check(`${name}: sem rolagem lateral`, wide <= (await evaluate('innerWidth')))
}
const link = async (params) => {
    const data = must(await db.auth.admin.generateLink(params))
    ids.add(data.user.id)
    return `/confirmar?type=${params.type}&token_hash=${data.properties.hashed_token}`
}
const create = async (email, password, meta = {}) => {
    const user = must(await db.auth.admin.createUser({ email, ...passwordFields(password), email_confirm: true, user_metadata: { language: 'pt', ...meta } })).user
    ids.add(user.id)
    return user.id
}

const profile = mkdtempSync(join(tmpdir(), 'brave-conta-'))
try {
    let server = api('1')
    vite(PORT.saas, '1')
    vite(PORT.legacy, '0')
    start('/Applications/Brave Browser.app/Contents/MacOS/Brave Browser',
        ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--lang=pt-BR', '--remote-debugging-port=9334', `--user-data-dir=${profile}`, 'about:blank'])
    await Promise.all([up('http://localhost:3001/api/health'), up(`http://localhost:${PORT.saas}/`), up(`http://localhost:${PORT.legacy}/`), up('http://localhost:9334/json')])
    const page = (await (await fetch('http://localhost:9334/json')).json()).find((t) => t.type === 'page')
    ws = new WebSocket(page.webSocketDebuggerUrl)
    await new Promise((r) => { ws.onopen = r })
    const mailed = []
    const captcha = []
    ws.onmessage = ({ data }) => {
        const m = JSON.parse(data)
        if (m.id) {
            const w = waiting.get(m.id)
            waiting.delete(m.id)
            return m.error ? w.reject(new Error(m.error.message)) : w.resolve(m.result)
        }
        if (m.method === 'Fetch.requestPaused') {
            // Tudo que faria o Supabase mandar e-mail morre aqui, com a resposta que ele daria.
            const { requestId, request } = m.params
            if (request.url.includes('/auth/v1/token')) return void passLogin(requestId, request)
            if (request.method === 'POST') captcha.push(JSON.parse(request.postData ?? '{}').gotrue_meta_security?.captcha_token ?? null)
            if (request.method === 'POST') mailed.push(new URL(request.url).pathname.split('/').at(-1))
            const user = JSON.stringify({ id: crypto.randomUUID(), email: 'x@example.test', identities: [], app_metadata: {}, user_metadata: {}, aud: 'authenticated', created_at: new Date().toISOString() })
            void send('Fetch.fulfillRequest', {
                requestId, responseCode: 200, body: Buffer.from(user).toString('base64'),
                responseHeaders: CORS,
            })
        }
    }
    await send('Page.enable')
    await send('Fetch.enable', { patterns: ['signup', 'recover', 'resend', 'otp', 'token?grant_type=password'].map((p) => ({ urlPattern: `*/auth/v1/${p}*` })) })
    await send('Emulation.setDeviceMetricsOverride', { width: 320, height: 720, deviceScaleFactor: 2, mobile: true })
    await send('Page.addScriptToEvaluateOnNewDocument', { source: "if (!localStorage.getItem('pf2e:language')) localStorage.setItem('pf2e:language', 'pt')" })
    const site = `http://localhost:${PORT.saas}`

    console.log('Cadastro')
    await go(`${site}/#criar-conta`)
    await type('Como quer ser chamado', 'Teste')
    await type('E-mail', mail('falso'))
    await type('Senha', 'curta')
    await click('Criar conta')
    check('senha curta é recusada', await sees('pelo menos 8 caracteres.'))
    await type('Senha', 'senha-de-teste')
    await type('Repita a senha', 'senha-de-teste')
    await click('Criar conta')
    check('exige o aceite dos termos', await sees('É preciso aceitar'))
    await shot('cadastro')
    await click('Tenho 13 anos')
    await click('Criar conta')
    check('mostra para onde foi o link', await sees('Abra o link que enviamos para'))
    check('o cadastro foi pedido uma vez', mailed.join() === 'signup')
    await shot('confira-seu-email')
    await click('Usar outro e-mail')
    await click('Já tenho conta')
    await shot('entrar')
    await click('Esqueci a senha')
    await type('E-mail', mail('falso'))
    await click('Enviar link')
    check('senha esquecida não revela se há conta', await sees('tiver uma conta'))

    check('cada pedido levou um token do CAPTCHA', captcha.length === 2 && captcha.every((t) => typeof t === 'string' && t.length > 5))

    console.log('Textos legais, sem login')
    for (const [path, title] of [['termos', 'Termos de Uso'], ['privacidade', 'Política de Privacidade']]) {
        await go(`${site}/${path}`)
        check(path, await sees(title))
        await shot(path)
    }

    console.log('Link de confirmação, primeira mesa e exclusão')
    const signup = await link({ type: 'signup', email: mail('nova'), password: 'senha-de-teste', options: { data: { language: 'pt', display_name: 'Teste Nova', terms: '2026-12-22' } } })
    await go(site + signup)
    check('abrir a página não gasta o link', await sees('Falta um toque'))
    await go(site + signup)
    await click('Confirmar e entrar')
    check('confirma e entra, com os termos já aceitos', await sees('Minha conta e mesas'))
    await shot('minha-conta')
    await click('Criar uma mesa')
    await type('Nome da mesa', 'teste-ui')
    await shot('criar-mesa')
    await click('Criar mesa')
    check('a mesa nasce com o convite pronto', await sees('/convite/'))
    await shot('mesa-criada')
    await click('Abrir a mesa')
    check('a mesa abre com o nome do cadastro', await sees('Convide o grupo'))
    await click('Conta de Teste Nova')
    await click('Conta e segurança')
    check('a janela mostra o e-mail', await sees(mail('nova')))
    await shot('conta-e-seguranca')
    await type('Senha atual', 'senha-de-teste')
    await type('Senha nova', 'outra-senha-boa')
    await type('Repita a senha nova', 'outra-senha-boa')
    await click('Salvar senha')
    check('troca a senha', await sees('Senha trocada'))
    await click('Quero excluir')
    await type('Senha atual', 'outra-senha-boa')
    await type('Digite EXCLUIR para confirmar', 'EXCLUIR')
    await shot('excluir')
    await click('Excluir para sempre')
    check('exclui e volta à entrada', await sees('Sua mesa de RPG'))
    await go(site + signup)
    await click('Confirmar e entrar')
    check('link gasto explica o que fazer', await sees('Este link venceu ou já foi usado'))

    console.log('Senha esquecida e termos')
    await clean(PORT.saas)
    await create(mail('esqueci'), 'senha-esquecida')
    await go(site + await link({ type: 'recovery', email: mail('esqueci') }))
    await type('Senha nova', 'senha-lembrada')
    await type('Repita a senha nova', 'senha-lembrada')
    await shot('senha-nova')
    await click('Salvar senha e entrar')
    check('sem aceite, pede os termos', await sees('Antes de continuar'))
    await shot('termos-aceite')
    await click('Tenho 13 anos')
    check('aceita e segue', await sees('Minha conta e mesas'))

    console.log('Conta antiga, por usuário, no modo público')
    await clean(PORT.saas)
    const username = `teste-ui-${stamp}`
    const old = await create(`${username}@covil.local`, 'antiga', { terms: '2026-12-22' })
    must(await db.from('mesa_members').insert({ mesa: 'arton-1515', user_id: old, role: 'player' }))
    await go(`${site}/?mesa=arton-1515`)
    await click('Entrar')
    await type('E-mail ou usuário', username)
    await type('Senha', 'antiga')
    await click('Entrar')
    check('entra na mesa de sempre e vê o aviso do e-mail', await sees('Adicione um e-mail à sua conta'))
    await shot('aviso-email')
    await click('Adicionar')
    await click('Adicionar e-mail')
    await shot('adicionar-email')

    console.log('Modo de hoje (público desligado)')
    server.kill()
    await sleep(500)
    server = api('0')
    await up('http://localhost:3001/api/health')
    await clean(PORT.legacy)
    await go(`http://localhost:${PORT.legacy}/?mesa=arton-1515`)
    await click('Entrar')
    await type('Usuário ou e-mail', username)
    await type('Senha', 'antiga')
    await shot('entrar-hoje')
    await click('Entrar')
    check('a conta antiga entra como antes', await sees('Próxima sessão'))
    await shot('inicio-hoje')

    console.log('Mesa própria, no modo de hoje')
    const home = `http://localhost:${PORT.legacy}`
    const desktop = (on) => send('Emulation.setDeviceMetricsOverride', on
        ? { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false } : { width: 320, height: 720, deviceScaleFactor: 2, mobile: true })
    const enter = async (user) => {
        await click('Entrar')
        await type('Usuário ou e-mail', user)
        await type('Senha', 'antiga')
        await click('Entrar')
    }
    await evaluate("localStorage.setItem('pf2e:theme', 'light')")
    await go(`${home}/`)
    await sees('Próxima sessão')
    await click('Mesa: Arton 1515')
    await shot('menu-das-mesas')
    await click('Criar uma mesa')
    await type('Nome da mesa', 'teste-ui')
    await click('Arquétipo Livre')
    await shot('mesa-propria-criar')
    await click('Criar mesa')
    check('o jogador cria a mesa e recebe o convite', await sees('/convite/'))
    await shot('mesa-propria-convite')
    const invite = await evaluate("document.body.innerText.match(/\\/convite\\/([A-Z0-9]+)/i)[1]")
    await click('Abrir a mesa')
    check('a mesa nova abre com os primeiros passos', await sees('Convide o grupo'))
    await shot('mesa-propria-inicio')
    await go(`${home}/mesa#criacao`)
    check('as regras escolhidas foram gravadas', await sees('Variantes') && await evaluate(`[...document.querySelectorAll('label')].find((l) => l.innerText.startsWith('Arquétipo Livre'))?.querySelector('input')?.checked === true`))
    await go(`${home}/mesas`)
    check('Minhas mesas lista as duas', await sees('Suas mesas (2)'))
    await shot('minhas-mesas')
    await desktop(true)
    await shot('minhas-mesas-1440')
    await evaluate("localStorage.setItem('pf2e:theme', 'dark')")
    await go(`${home}/mesas?nova=1`)
    await sees('Nome da mesa')
    await shot('criar-mesa-escuro-1440')
    await desktop(false)
    await go(`${home}/mesas`)
    await sees('Suas mesas (2)')
    await shot('minhas-mesas-escuro')

    // O mestre da outra mesa abre o link e entra como jogador; depois sai.
    await clean(PORT.legacy)
    const guest = await create(`${username}-b@covil.local`, 'antiga', { terms: '2026-12-22' })
    must(await db.from('mesa_members').insert({ mesa: 'arton-1515', user_id: guest, role: 'player' }))
    await evaluate("localStorage.setItem('pf2e:theme', 'light')")
    await go(`${home}/convite/${invite}`)
    await sees('Entrar')
    await shot('convite-recebido')
    await enter(`${username}-b`)
    check('quem já tem conta entra pelo link', await sees('teste-ui'))
    await go(`${home}/mesas`)
    check('o convidado vê as duas mesas', await sees('Suas mesas (2)'))
    await click('Mais ações para teste-ui')
    check('o convidado não pode excluir', !(await sees('Excluir mesa', 1000)))
    await click('Sair da mesa')
    await sees('Sair de teste-ui?')
    await click('Sair da mesa')
    check('sai, e o app abre a outra mesa', await sees('Próxima sessão'))

    await clean(PORT.legacy)
    await go(`${home}/?mesa=arton-1515`)
    await enter(username)
    await sees('Próxima sessão')
    await go(`${home}/mesas`)
    await click('Mais ações para teste-ui')
    await click('Excluir mesa')
    await type('Digite o nome da mesa', 'teste-ui')
    await shot('mesa-propria-excluir')
    await click('Excluir mesa')
    check('quem criou exclui a mesa', await sees('Suas mesas (1)'))
    await go(`${home}/`)
    await sees('Próxima sessão')

    // Aparelho com o armazenamento lotado de descrições: a sessão sobrevive, entrar de novo funciona e o rascunho fica.
    const fill = `(() => {
        localStorage.setItem('pf2e:builder:draft:teste', '1')
        for (let size = 20000, n = 0; size >= 1; size = Math.floor(size / 2)) {
            for (;;) { try { localStorage.setItem('pf2e:v13:feat:Falso ' + n, 'x'.repeat(size)); n += 1 } catch { break } }
        }
    })()`
    await evaluate(fill)
    await go(`http://localhost:${PORT.legacy}/`)
    check('armazenamento cheio não derruba a sessão', await sees('Próxima sessão'))
    await evaluate("localStorage.removeItem('pf2e:supabase:auth')")
    await evaluate(fill)
    await go(`http://localhost:${PORT.legacy}/`)
    await click('Entrar')
    await type('Usuário ou e-mail', username)
    await type('Senha', 'antiga')
    await click('Entrar')
    check('entra com o armazenamento cheio', await sees('Próxima sessão'))
    await go(`http://localhost:${PORT.legacy}/`)
    check('e continua dentro ao recarregar', await sees('Próxima sessão'))
    check('o rascunho não foi descartado', await evaluate("localStorage.getItem('pf2e:builder:draft:teste') === '1'"))
    await go(`http://localhost:${PORT.legacy}/termos`)
    check('os textos legais ficam fora do ar', !(await sees('Seu conteúdo', 2000)))
    const wide = async (name, url) => { await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false }); await clean(PORT.saas); await go(url); await sleep(800); await shot(name) }
    await wide('desktop-cadastro', `${site}/#criar-conta`)
} catch (error) {
    failures += 1
    console.error('Erro:', error)
    if (ws) await shot('erro').catch(() => {})
} finally {
    for (const p of procs) p.kill()
    const found = await db.from('mesas').select('id').eq('name', 'teste-ui').like('id', 'm-%')
    for (const { id } of found.data ?? []) await db.from('mesas').delete().eq('id', id)
    await Promise.all([...ids].map((id) => db.auth.admin.deleteUser(id)))
    await sleep(500)
    rmSync(profile, { recursive: true, force: true })
}
console.log(`${failures ? `\n${failures} falha(s).` : '\nTudo certo.'} Capturas em ${shots}`)
process.exit(failures ? 1 : 0)
