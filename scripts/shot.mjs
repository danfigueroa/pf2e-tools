// Fotografa telas do app no Brave headless, sem login e sem gravar na mesa.
//   node --env-file=.env scripts/shot.mjs <rota> [--w 320,1440] [--dark] [--lang en] [--mesa arton-1515]
//        [--click "Texto"]... [--wait ms] [--out pasta] [--build estado.json]
// --build troca o estado do personagem aberto em /personagens/<id> pelo do arquivo, para ver qualquer classe sem gravar.
// Sobe um backend (AUTH_REQUIRED=0) e um Vite próprios, em portas livres. O backend lê o banco de PRODUÇÃO, então todo POST
// em /api/state é respondido aqui e não chega a ele. Avisa barra horizontal e erro no console; sai ≠ 0 se achar.
import { spawn } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:net'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const argv = process.argv.slice(2)
const opt = { w: '320,1440', wait: '1500', mesa: '', lang: 'pt', out: '', build: '' }
const clicks = []
let route = '/', dark = false
for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i]
    if (a === '--dark') dark = true
    else if (a === '--click') clicks.push(argv[++i])
    else if (a.startsWith('--')) {
        if (!(a.slice(2) in opt)) throw new Error(`Opção desconhecida: ${a}`)
        opt[a.slice(2)] = argv[++i]
    } else route = a
}
const BRAVE = process.env.BRAVE ?? '/Applications/Brave Browser.app/Contents/MacOS/Brave Browser'
if (!existsSync(BRAVE)) throw new Error(`Navegador não encontrado: ${BRAVE}`)
const out = opt.out || mkdtempSync(join(tmpdir(), 'dice-lair-telas-'))
mkdirSync(out, { recursive: true })
const profile = mkdtempSync(join(tmpdir(), 'dice-lair-brave-'))
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const freePort = () => new Promise((r) => { const s = createServer().listen(0, () => { const { port } = s.address(); s.close(() => r(port)) }) })
const procs = []
const start = (cmd, args, env = {}) => procs.push(spawn(cmd, args, { env: { ...process.env, ...env }, stdio: 'ignore' }))
const up = async (url) => {
    for (let i = 0; i < 100; i += 1) {
        const r = await fetch(url).catch(() => null)
        if (r) return r
        await sleep(200)
    }
    throw new Error(`Não subiu: ${url}`)
}

let failed = false
try {
    const [api, web, cdp] = [await freePort(), await freePort(), await freePort()]
    start('node', ['server/index.mjs'], { PORT: String(api), AUTH_REQUIRED: '0', SAAS_ENABLED: '0' })
    start('node_modules/.bin/vite', ['--port', String(web), '--strictPort'], { VITE_SUPABASE_URL: '', VITE_SUPABASE_PUBLISHABLE_KEY: '', VITE_SAAS_ENABLED: '0' })
    start(BRAVE, ['--headless=new', '--disable-gpu', '--hide-scrollbars', `--remote-debugging-port=${cdp}`, `--user-data-dir=${profile}`, 'about:blank'])
    const origin = `http://localhost:${web}`
    await Promise.all([up(origin), up(`http://localhost:${api}/api/health`), up(`http://127.0.0.1:${cdp}/json/version`)])

    const page = (await (await fetch(`http://127.0.0.1:${cdp}/json/list`)).json()).find((t) => t.type === 'page')
    const ws = new WebSocket(page.webSocketDebuggerUrl)
    await new Promise((r) => { ws.onopen = r })
    let seq = 0
    const waiting = new Map()
    const errors = new Set()
    const send = (method, params = {}) => new Promise((resolve, reject) => {
        const id = ++seq
        waiting.set(id, { resolve, reject })
        ws.send(JSON.stringify({ id, method, params }))
    })
    const json = (requestId, body) => send('Fetch.fulfillRequest', {
        requestId, responseCode: 200, responseHeaders: [{ name: 'Content-Type', value: 'application/json' }],
        body: Buffer.from(body).toString('base64'),
    })
    const paused = async ({ requestId, request }) => {
        const url = new URL(request.url)
        if (opt.build && url.searchParams.has('build')) {
            const real = await (await fetch(`http://localhost:${api}${url.pathname}${url.search}`)).json()
            // Editável, para fotografar os botões: a gravação não sai daqui.
            if (real.build) {
                real.build.state = JSON.parse(readFileSync(opt.build, 'utf8'))
                real.canEdit = true
            }
            return json(requestId, JSON.stringify(real))
        }
        if (request.method !== 'GET' && url.pathname === '/api/state') return json(requestId, '{"ok":true}')
        // O proxy do vite.config aponta para a 3001; aqui o backend é o nosso.
        const r = await fetch(`http://localhost:${api}${url.pathname}${url.search}`, {
            method: request.method, headers: { 'Content-Type': 'application/json' }, body: request.postData,
        })
        return send('Fetch.fulfillRequest', {
            requestId, responseCode: r.status, responseHeaders: [{ name: 'Content-Type', value: r.headers.get('content-type') ?? 'application/json' }],
            body: Buffer.from(await r.arrayBuffer()).toString('base64'),
        })
    }
    ws.onmessage = ({ data }) => {
        const m = JSON.parse(data)
        if (m.id) {
            const w = waiting.get(m.id)
            waiting.delete(m.id)
            if (m.error) w.reject(new Error(m.error.message)); else w.resolve(m.result)
        } else if (m.method === 'Fetch.requestPaused') {
            paused(m.params).catch(() => send('Fetch.failRequest', { requestId: m.params.requestId, errorReason: 'Failed' }).catch(() => {}))
        } else if (m.method === 'Runtime.exceptionThrown') {
            errors.add(m.params.exceptionDetails.exception?.description?.split('\n')[0] ?? m.params.exceptionDetails.text)
        } else if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') {
            errors.add(m.params.args.map((a) => a.value ?? a.description ?? '').join(' ').slice(0, 300))
        }
    }
    const evaluate = async (expression) => (await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })).result.value
    await send('Page.enable')
    await send('Runtime.enable')
    await send('Fetch.enable', { patterns: [{ urlPattern: '*/api/*' }] })
    await send('Page.addScriptToEvaluateOnNewDocument', {
        source: `localStorage.setItem('pf2e:theme', '${dark ? 'dark' : 'light'}'); localStorage.setItem('pf2e:language', '${opt.lang}')`,
    })

    for (const width of opt.w.split(',').map(Number)) {
        await send('Emulation.setDeviceMetricsOverride', { width, height: width < 600 ? 720 : 900, deviceScaleFactor: 1, mobile: width < 600 })
        const url = new URL(route, origin)
        if (opt.mesa) url.searchParams.set('mesa', opt.mesa)
        await send('Page.navigate', { url: url.href })
        for (let i = 0; i < 75; i += 1) {
            await sleep(200)
            if (await evaluate(`document.readyState === 'complete' && (document.getElementById('root')?.innerText.length ?? 0) > 40 && !document.querySelector('[role=progressbar]')`)) break
        }
        await sleep(Number(opt.wait))
        for (const text of clicks) {
            // Select do MUI abre no mousedown, então o clique manda os dois.
            const ok = await evaluate(`(() => {
                const el = [...document.querySelectorAll('button, a, [role=button], [role=tab], [role=menuitem], [role=option], [role=combobox], label')]
                    .find((e) => e.getClientRects().length && [e.innerText.trim(), e.getAttribute('aria-label') ?? ''].some((t) => t.startsWith(${JSON.stringify(text)})))
                if (!el) return false
                el.scrollIntoView({ block: 'center' })
                el.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, button: 0 }))
                el.click()
                return true
            })()`)
            if (!ok) { failed = true; console.log(`! ${width}px: nada para clicar em "${text}"`) }
            await sleep(700)
        }
        const box = await evaluate('({ wide: document.documentElement.scrollWidth, tall: document.documentElement.scrollHeight })')
        if (box.wide > width) { failed = true; console.log(`! ${width}px: barra horizontal (${box.wide}px de conteúdo)`) }
        const { data } = await send('Page.captureScreenshot', {
            captureBeyondViewport: true, clip: { x: 0, y: 0, width, height: Math.min(box.tall, 4000), scale: 1 },
        })
        const file = join(out, `${route.replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '') || 'inicio'}-${width}${dark ? '-escuro' : ''}.png`)
        writeFileSync(file, Buffer.from(data, 'base64'))
        console.log(file)
    }
    // Aviso do Emotion sobre renderização no servidor, que este app não faz.
    for (const e of [...errors].filter((x) => !x.includes('potentially unsafe when doing server-side rendering'))) { failed = true; console.log(`! console: ${e}`) }
    ws.close()
} finally {
    for (const p of procs) p.kill()
    await sleep(400)
    rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 })
}
process.exit(failed ? 1 : 0)
