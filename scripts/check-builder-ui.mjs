// Subida de nível no celular (passo 5 da próxima sessão de AUDITORIA-CLASSES-DAS-MESAS.md): um personagem de teste do
// 1º nível, aberto no Criador a 320 px de largura pelo Brave headless (CDP), sobe um nível, preenche as pendências do
// nível pela tela, volta um nível, troca um talento antigo e aplica na mesa. Em cada passo confere que a página não rola
// para o lado e guarda a captura. Banco REAL (o `.env` aponta para produção): mesa `arton-1515`, slug `teste-ui-*`,
// usuário de teste; tudo sai no fim (try/finally) e uma consulta confere que não ficou resíduo.
//
//   node --env-file=.env scripts/check-builder-ui.mjs [--shots <pasta>] [--keep-open]
//
// Sobe o Vite (porta 5199) e a API local (3001) e os derruba no fim. Precisa do Brave em /Applications.
// Sai ≠ 0 se algum passo falhar.

import { spawn } from 'node:child_process'
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { register } from 'node:module'
import { createClient } from '@supabase/supabase-js'
import './test-login.mjs'

register('./ts-loader.mjs', import.meta.url)

const args = process.argv.slice(2)
const shotsDir = args.includes('--shots') ? args[args.indexOf('--shots') + 1] : join(tmpdir(), `builder-ui-${Date.now()}`)
mkdirSync(shotsDir, { recursive: true })
const MESA = 'arton-1515'
const WIDTH = 320
const HEIGHT = 720
const VITE_PORT = 5199
const CDP_PORT = 9333
const BRAVE = '/Applications/Brave Browser.app/Contents/MacOS/Brave Browser'
const stamp = Date.now().toString(36)
const slugLike = `teste-ui-%${stamp}%`

const { currentRulesVersion } = await import('../api/_lib/rules-core.js')
const { readPublishedRuleFile } = await import('../api/_lib/rules-store.js')
const { readMesaRules } = await import('../api/_lib/build-store.js')
const { compileFromCatalog } = await import('../src/modules/character-builder/engine/catalog.ts')
const { TABS, TAB_LABEL } = await import('../src/modules/character-builder/tabs.ts')
const { pickerEditions } = await import('../src/modules/character-builder/remaster.ts')
const serverSanitize = await import('../api/_lib/build-sanitize.js')
const { makeAutofill } = await import('./builder-autofill.mjs')
const { supabase, isSupabaseConfigured } = await import('../api/_lib/supabase.js')
if (!isSupabaseConfigured() || !process.env.VITE_SUPABASE_PUBLISHABLE_KEY) { console.error('Rode com --env-file=.env.'); process.exit(2) }

const results = []
const check = (name, ok, detail = '') => { results.push({ name, ok, detail }); console.log(`${ok ? '  ok  ' : '  FAIL'} ${name}${detail ? ` — ${detail}` : ''}`) }
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

// --- Personagem de teste: Fighter 1º, todas as escolhas feitas -------------------------------------------------------
const version = await currentRulesVersion()
const cache = new Map()
const reader = { read: (p) => { if (!cache.has(p)) cache.set(p, readPublishedRuleFile(version, `${p}.json`).catch(() => null)); return cache.get(p) } }
const list = async (p) => (await reader.read(p)) ?? []
const mesaRules = (await readMesaRules(MESA)).rules
const ctx = { reader, mesaRules, homebrew: [] }
const classes = pickerEditions(await list('core/classes'), null)
const fighter = classes.find((c) => c.name === 'Fighter')
const human = pickerEditions(await list('core/ancestries'), null).find((a) => a.name === 'Human')
const heritage = pickerEditions(await list('core/heritages'), null).find((h) => h.name === 'Skilled Human')
const background = pickerEditions(await list('core/backgrounds'), null).find((b) => b.name === 'Farmhand')
const fill = makeAutofill({ list, pickerEditions, plan: { attrs: ['str', 'con', 'dex', 'wis', 'cha', 'int'], skills: ['athletics', 'intimidation', 'acrobatics', 'survival', 'medicine'] } })
let state = {
    ...serverSanitize.emptyBuildState(`Teste UI ${stamp}`, version), level: 1,
    origin: { ancestry: human.id, heritage: heritage.id, background: background.id, languages: [], voluntaryFlaws: [] },
    class: { id: fighter.id, keyAttribute: 'str' },
}
for (let pass = 0; pass < 4; pass++) state = await fill(state, (await compileFromCatalog(state, ctx)).compiled, 1, 'Fighter', { last: pass === 3 })
const ready = (await compileFromCatalog(state, ctx)).compiled
check('personagem de teste do 1º sem pendência', ready.pending.length === 0, ready.pending.map((p) => p.label).join(', '))

// Exemplar 1º com Barrow's Edge, sem a origem nem a arma da ikon: a tela escolhe as duas (War of Immortals pg. 28).
const exemplar = classes.find((c) => c.name === 'Exemplar')
const barrows = (await list('core/class-features')).find((e) => e.name === "Barrow's Edge")
const IKON_ORIGIN = `awarded:${barrows.aon.id}/choice:barrows-edge-origin`
const IKON_ITEM = `awarded:${barrows.aon.id}/choice:grantedIkon`
const exFill = makeAutofill({ list, pickerEditions, plan: { attrs: ['str', 'con', 'dex', 'wis', 'cha', 'int'], skills: ['athletics', 'religion', 'acrobatics', 'survival', 'medicine'] } })
let exState = {
    ...serverSanitize.emptyBuildState(`Teste UI Exemplar ${stamp}`, version), level: 1,
    origin: { ancestry: human.id, heritage: heritage.id, background: background.id, languages: [], voluntaryFlaws: [] },
    class: { id: exemplar.id, keyAttribute: 'str' }, choices: { 'class-choice:ikon:1': { id: barrows.id } },
}
for (let pass = 0; pass < 4; pass++) exState = await exFill(exState, (await compileFromCatalog(exState, ctx)).compiled, 1, 'Exemplar', { last: pass === 3 })
exState = { ...exState, choices: Object.fromEntries(Object.entries(exState.choices).filter(([k]) => k !== IKON_ORIGIN && k !== IKON_ITEM)),
    inventory: exState.inventory.filter((i) => !i.key.startsWith('grant:')) }
const exReady = (await compileFromCatalog(exState, ctx)).compiled
check('Exemplar de teste: só a origem da ikon pendente', exReady.pending.map((p) => p.key).join() === IKON_ORIGIN, exReady.pending.map((p) => p.label).join(', '))

// --- Banco: usuário jogador e o build ------------------------------------------------------------------------------
const db = supabase()
const { routeState } = await import('../api/_lib/state-router.js')
const { forgetMember } = await import('../api/_lib/access.js')
const user = {}
let buildId = null
let exemplarId = null
const children = []
let profile = null

async function cleanup() {
    for (const c of children) { try { c.kill('SIGTERM') } catch { /* já saiu */ } }
    if (profile) { await sleep(500); rmSync(profile, { recursive: true, force: true }) }
    for (const id of [buildId, exemplarId]) if (id) await db.from('character_build_versions').delete().eq('mesa', MESA).eq('build_id', id)
    await db.from('mesa_events').delete().eq('mesa', MESA).like('data->>slug', slugLike)
    for (const table of ['character_state', 'character_notes', 'sheet_versions', 'sheets', 'sheet_drafts', 'sheet_description_sets', 'character_builds']) {
        await db.from(table).delete().eq('mesa', MESA).like('slug', slugLike)
    }
    if (user.id) {
        await db.from('mesa_events').delete().eq('mesa', MESA).eq('kind', 'trophy-unlocked').eq('data->>user', user.id)
        await db.from('trophy_feats').delete().eq('user_id', user.id)
        await db.from('mesa_members').delete().eq('user_id', user.id)
        await db.auth.admin.deleteUser(user.id)
    }
}

async function residue() {
    const left = []
    for (const table of ['character_state', 'character_notes', 'sheet_versions', 'sheets', 'sheet_drafts', 'sheet_description_sets', 'character_builds']) {
        const { data } = await db.from(table).select('slug').like('slug', slugLike)
        if (data?.length) left.push(`${table}: ${data.length}`)
    }
    if (user.id && (await db.from('mesa_members').select('user_id').eq('user_id', user.id)).data?.length) left.push('mesa_members')
    return left
}

// --- CDP mínimo ----------------------------------------------------------------------------------------------------
let ws, seq = 0
const waiting = new Map()
const send = (method, params = {}) => new Promise((resolve, reject) => {
    const id = ++seq
    waiting.set(id, { resolve, reject })
    ws.send(JSON.stringify({ id, method, params }))
})
const evaluate = async (expression) => {
    const out = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })
    if (out.exceptionDetails) throw new Error(out.exceptionDetails.exception?.description ?? out.exceptionDetails.text)
    return out.result.value
}
const shot = async (name, full = false) => {
    const clip = full ? { x: 0, y: 0, width: WIDTH, height: await evaluate('Math.min(document.documentElement.scrollHeight, 5000)'), scale: 0.5 } : undefined
    const { data } = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: full, clip })
    writeFileSync(join(shotsDir, `${name}.png`), Buffer.from(data, 'base64'))
}
/** A página não rola para o lado (Interface: "Barra horizontal = filho largo"). */
const noSideScroll = async (step) => {
    const wide = await evaluate(`(() => {
        const w = document.documentElement.scrollWidth
        const offenders = [...document.querySelectorAll('body *')].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.right > ${WIDTH} + 1 && getComputedStyle(e).position !== 'fixed' })
            .slice(0, 3).map((e) => e.tagName.toLowerCase() + (e.className && typeof e.className === 'string' ? '.' + e.className.split(' ')[0] : ''))
        return { w, offenders }
    })()`)
    check(`${step}: sem rolagem lateral a ${WIDTH}px`, wide.w <= WIDTH, wide.w > WIDTH ? `${wide.w}px; ${wide.offenders.join(', ')}` : '')
}
/** Espera um texto visível (o que está num diálogo conta). */
const waitText = async (text, ms = 20000) => {
    const until = Date.now() + ms
    while (Date.now() < until) {
        if (await evaluate(`[...document.querySelectorAll('body *')].some((e) => e.offsetParent !== null && (e.innerText ?? '').replace(/\\s+/g, ' ').trim() === ${JSON.stringify(text)})`)) return true
        await sleep(250)
    }
    return false
}
/** Clica o botão (ou item clicável) visível cujo texto é exatamente `text`; o último aberto vence (diálogo por cima). */
const click = async (text, { contains = false } = {}) => {
    const ok = await evaluate(`(() => {
        const want = ${JSON.stringify(text)}
        const match = (t) => ${contains ? 't.includes(want)' : 't === want'}
        const all = [...document.querySelectorAll('button, [role=button], [role=menuitem], [role=option], a, li, label')]
            .filter((e) => e.offsetParent !== null && !e.disabled && match(e.textContent.replace(/\\s+/g, ' ').trim()))
        const el = all.at(-1)
        if (!el) return false
        el.scrollIntoView({ block: 'center' })
        el.click()
        return true
    })()`)
    if (ok) await sleep(400)
    return ok
}
/** Digita num campo controlado do React (o setter nativo dispara o onChange). */
const typeInto = (label, value) => evaluate(`(() => {
    const field = [...document.querySelectorAll('label')].filter((l) => l.offsetParent !== null && l.textContent.trim() === ${JSON.stringify(label)}).at(-1)
    const input = field && document.getElementById(field.htmlFor)
    if (!input) return false
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(input, ${JSON.stringify(String(value))})
    input.dispatchEvent(new Event('input', { bubbles: true }))
    return true
})()`)

let failed = false
try {
    // Usuário e build pelo servidor, como o Criador faria.
    const password = `Tmp-${stamp}-${Math.random().toString(36).slice(2)}`
    const email = `check-ui-${stamp}@example.test`
    const created = await db.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { language: 'pt' } })
    if (created.error) throw created.error
    user.id = created.data.user.id
    const client = createClient(process.env.SUPABASE_URL, process.env.VITE_SUPABASE_PUBLISHABLE_KEY, { auth: { persistSession: false, autoRefreshToken: false } })
    const { data: signed, error } = await client.auth.signInWithPassword({ email, password })
    if (error) throw error
    user.session = signed.session
    await db.from('mesa_members').insert({ mesa: MESA, user_id: user.id, role: 'player' })
    forgetMember(MESA, user.id)
    const post = (body) => routeState({ req: { headers: { authorization: `Bearer ${user.session.access_token}` } }, method: 'POST', query: { mesa: MESA }, body })
    const made = await post({ action: 'build-create', name: `Teste UI ${stamp}`, state, className: 'Fighter' })
    if (made.status !== 200) throw new Error(`build-create ${made.status}: ${made.body.error}`)
    buildId = made.body.build.id
    check('build criado na mesa', !!buildId, made.body.build.slug)

    // Servidores locais (a API usa o .env; o Vite repassa /api para ela).
    const api = spawn(process.execPath, ['--env-file=.env', 'server/index.mjs'], { cwd: new URL('..', import.meta.url).pathname, stdio: 'ignore' })
    const vite = spawn('npx', ['vite', '--port', String(VITE_PORT), '--strictPort'], { cwd: new URL('..', import.meta.url).pathname, stdio: 'ignore' })
    profile = mkdtempSync(join(tmpdir(), 'brave-ui-'))
    const brave = spawn(BRAVE, ['--headless=new', '--disable-gpu', '--hide-scrollbars', `--remote-debugging-port=${CDP_PORT}`, `--user-data-dir=${profile}`, 'about:blank'], { stdio: 'ignore' })
    children.push(api, vite, brave)
    const base = `http://localhost:${VITE_PORT}`
    for (let i = 0; i < 60; i++) { try { if ((await fetch(base)).ok) break } catch { /* subindo */ } await sleep(500) }
    let target
    for (let i = 0; i < 40 && !target; i++) { try { target = (await (await fetch(`http://127.0.0.1:${CDP_PORT}/json/list`)).json()).find((t) => t.type === 'page') } catch { await sleep(250) } }
    ws = new WebSocket(target.webSocketDebuggerUrl)
    await new Promise((r) => ws.addEventListener('open', r, { once: true }))
    ws.addEventListener('message', (m) => { const msg = JSON.parse(m.data); const w = waiting.get(msg.id); if (w) { waiting.delete(msg.id); msg.error ? w.reject(new Error(msg.error.message)) : w.resolve(msg.result) } })
    await send('Page.enable')
    await send('Runtime.enable')
    await send('Emulation.setDeviceMetricsOverride', { width: WIDTH, height: HEIGHT, deviceScaleFactor: 2, mobile: true })
    await send('Emulation.setTouchEmulationEnabled', { enabled: true })

    // Sessão e mesa no localStorage antes do app ler (constantes do boot, AGENTS.md regra 2).
    await send('Page.navigate', { url: `${base}/robots.txt` })
    await sleep(800)
    await evaluate(`localStorage.setItem('pf2e:supabase:auth', ${JSON.stringify(JSON.stringify(user.session))}); localStorage.setItem('pf2e:mesa', ${JSON.stringify(MESA)}); localStorage.setItem('pf2e:language', 'pt'); true`)
    await send('Page.navigate', { url: `${base}/personagens/${buildId}` })

    // 1. Abre no 1º.
    const ready = await waitText('Subir de nível', 90000)
    check('Criador abre no celular', ready)
    await shot('1-aberto')
    if (!ready) throw new Error('O editor não ficou pronto para o teste de evolução.')
    await noSideScroll('aberto')

    const saved = async () => (await db.from('character_builds').select('state').eq('id', buildId).single()).data.state
    const level = async () => (await saved()).level
    const settle = async (want) => { for (let i = 0; i < 40; i++) { if ((await level()) === want) return true; await sleep(250) } return false }

    // 2. Sobe um nível pelo assistente: a Arton 1515 avança por XP (1000 por nível, Player Core pg. 29).
    check('botão "Subir de nível"', await click('Subir de nível'))
    check('assistente de evolução', await waitText('Próximo nível'))
    check('campo "Somar XP"', await typeInto('Somar XP', 1000))
    await sleep(400)
    await shot('2-dialogo-subir')
    await noSideScroll('assistente de evolução')
    // Visão geral → nível 2 → resumo; só o resumo confirma.
    await click('Próximo nível')
    await sleep(500)
    await shot('2b-nivel-2')
    check('último nível leva ao resumo', await click('Ver resumo'))
    await sleep(500)
    check('confirmação "Subir para o nível 2"', await click('Subir para o nível 2'))
    check('subiu para o 2º', await settle(2), `nível salvo: ${await level()}`)
    await shot('3-nivel-2')
    await noSideScroll('2º nível')

    // 3. Preenche as pendências do nível pela tela: cada cartão "Escolher" abre o seletor; o primeiro elegível vence.
    const pendingNow = async () => {
        return (await compileFromCatalog(await saved(), ctx)).compiled.pending.filter((p) => p.level <= 2)
    }
    // Cada pendência: o seletor aberto (o do talento de classe abre sozinho ao subir) ou o cartão "Escolher talento" da
    // trilha. A primeira linha comum e liberada vence; no celular a linha abre o detalhe, e "Escolher" confirma.
    const pickerOpen = () => evaluate(`[...document.querySelectorAll('[role=dialog] [role=option]')].some((e) => e.offsetParent !== null)`)
    let rounds = 0
    while (rounds++ < 10) {
        if (!(await pickerOpen())) {
            if (!(await click('Escolher talento', { contains: true })) && !(await click('Escolher'))) break
            await sleep(1000)
            // A primeira vaga livre começa sem arquétipo adotado. Abra a lista de dedicações.
            if (!(await pickerOpen()) && await click('Buscar dedicação')) {
                await waitText('Archer')
                check('abrir arquétipo', await evaluate(`(() => {
                    const archer = [...document.querySelectorAll('[role=option] span')].find(e => e.textContent === 'Archer')
                    archer?.closest('[role=option]').click()
                    return !!archer
                })()`))
                await waitText('Ver dedicação')
                check('ver dedicação', await click('Ver dedicação'))
                await waitText('Archer Dedication')
            }
            if (!(await pickerOpen())) { await shot(`4-sem-seletor-${rounds}`); break }
        }
        await shot(`4-seletor-${rounds}`)
        await noSideScroll(`seletor ${rounds}`)
        const row = await evaluate(`(() => {
            const rows = [...document.querySelectorAll('[role=dialog] [role=option]')].filter((e) => e.offsetParent !== null)
            const plain = rows.find((r) => !/INCOMUM|RARO|LEGADO|já no nível|precisa/i.test(r.innerText)) ?? rows[0]
            if (!plain) return null
            plain.click()
            return plain.innerText.split('\\n')[0]
        })()`)
        await sleep(700)
        const chose = !!row && ((await click('Escolher')) || (await click('Escolher mesmo assim')))
        await sleep(1500)
        if (!chose) { await shot(`4-nao-escolheu-${rounds}`); await click('Fechar'); break }
    }
    await sleep(2500) // autosave
    const left = await pendingNow()
    check('pendências do 2º preenchidas pela tela', left.filter((p) => p.level === 2).length === 0, left.map((p) => p.label).join(', '))
    await shot('5-preenchido')

    // 4. Volta um nível pelo mesmo assistente ("Reduzir nível"); as escolhas do 2º ficam guardadas.
    await click('Subir de nível')
    await waitText('Reduzir nível')
    check('aba "Reduzir nível"', await click('Reduzir nível'))
    await sleep(800)
    await shot('6-reduzir')
    await noSideScroll('reduzir nível')
    check('confirmação "Reduzir para o nível 1"', await click('Reduzir para o nível 1'))
    check('voltou para o 1º', await settle(1), `nível salvo: ${await level()}`)
    check('as escolhas do 2º ficam guardadas', !!(await saved()).choices['class-feat-2'])

    // 5. Troca um talento antigo: o talento de classe do 1º pelo atalho da Ficha (`?trocar=`).
    const before = (await saved()).choices['class-feat-1']?.id
    await send('Page.navigate', { url: `${base}/personagens/${buildId}?trocar=class-feat-1` })
    for (let n = 0; n < 120 && !(await pickerOpen()); n++) await sleep(250)
    await sleep(800)
    await shot('7-trocar')
    await noSideScroll('trocar talento')
    await evaluate(`(() => {
        const rows = [...document.querySelectorAll('[role=dialog] [role=option], [role=dialog] li')].filter((e) => e.offsetParent !== null)
        const other = rows.filter((r) => !/escolhido|INCOMUM|RARO|LEGADO|já no nível|precisa/i.test(r.innerText))
        other[0]?.click()
        return !!other[0]
    })()`)
    await sleep(500)
    await click('Escolher') || await click('Escolher mesmo assim')
    await sleep(2500)
    const after = (await saved()).choices['class-feat-1']?.id
    check('talento do 1º trocado', !!after && after !== before, `${before} → ${after}`)

    // 6. Aplica na mesa. O guia e as descrições vêm semeados (sem IA), como no check-builder-server.
    check('botão "Revisar e aplicar"', await click('Revisar e aplicar'))
    await sleep(1500)
    await shot('8-revisar')
    await noSideScroll('revisar e aplicar')
    // Aviso de raridade (o chamado mítico é incomum) pede "Aplicar mesmo assim" antes do botão.
    await click('Aplicar mesmo assim', { contains: true })
    check('botão "Aplicar na mesa" liberado', await click('Aplicar na mesa'))
    const slug = made.body.build.slug
    const GUIDE = `## Visão geral\n${'Texto de teste do guia. '.repeat(20)}\n\n## Combate\n${'Texto de teste do guia. '.repeat(20)}\n`
    for (let i = 0; i < 80; i++) {
        const { data } = await db.from('sheet_drafts').select('slug').eq('mesa', MESA).eq('slug', slug)
        if (data?.length) {
            const at = Date.now()
            const steps = Object.fromEntries(['lookups', 'companions', 'desc-pt', 'desc-en', 'guide-pt', 'guide-en', 'finish'].map((s) => [s, s === 'finish' ? 'pending' : 'done']))
            await db.from('sheet_drafts').update({ guide: { markdown: GUIDE, generatedAt: at, en: { markdown: GUIDE, generatedAt: at } },
                progress: { step: 'finish', steps, remaining: { 'desc-pt': 0, 'desc-en': 0 }, names: 1, attempts: 0, waiting: null, retryAt: null } }).eq('mesa', MESA).eq('slug', slug)
            break
        }
        await sleep(250)
    }
    check('aplicado na mesa', await waitText('Abrir na Ficha Virtual', 60000))
    await shot('9-aplicado')
    await noSideScroll('aplicado')
    const sheet = await db.from('sheets').select('slug').eq('mesa', MESA).eq('slug', slug)
    check('ficha publicada', (sheet.data?.length ?? 0) === 1)

    // 7. Ikon do Exemplar: a origem "Item novo" abre a escolha da arma, e a arma entra no inventário como ganha.
    const exMade = await post({ action: 'build-create', name: `Teste UI Exemplar ${stamp}`, state: exState, className: 'Exemplar' })
    exemplarId = exMade.body.build?.id ?? null
    check('Exemplar criado na mesa', exMade.status === 200 && !!exemplarId)
    await send('Page.navigate', { url: `${base}/personagens/${exemplarId}` })
    check('Exemplar abre', await waitText('Subir de nível', 40000))
    const opened = await evaluate(`(() => {
        const label = [...document.querySelectorAll('label')].find((l) => l.offsetParent !== null && l.textContent.trim().startsWith("Barrow's Edge: origem"))
        const box = label?.parentElement?.querySelector('[role=combobox]')
        if (!box) return false
        box.scrollIntoView({ block: 'center' })
        box.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }))
        return true
    })()`)
    await sleep(600)
    check('campo "Barrow\'s Edge: origem"', opened)
    check('opção "Item novo, concedido"', await click('Item novo, concedido'))
    await sleep(1200)
    await shot('10-ikon-origem')
    await noSideScroll('origem da ikon')
    check('cartão "Barrow\'s Edge: arma concedida"', await click("Barrow's Edge: arma concedida", { contains: true }))
    await sleep(1200)
    const listed = await evaluate(`[...document.querySelectorAll('[role=dialog] [role=option]')].filter((e) => e.offsetParent !== null).map((e) => e.innerText.split('\\n')[0])`)
    check('seletor só com armas do filtro (sem arco)', listed.length > 0 && !listed.some((n) => /bow\b/i.test(n)), `${listed.length} opções`)
    await shot('11-ikon-seletor')
    await noSideScroll('seletor da arma da ikon')
    // A lista é virtual: a busca traz a espada para a tela.
    await evaluate(`(() => {
        const input = [...document.querySelectorAll('[role=dialog] input')].find((e) => e.offsetParent !== null)
        if (!input) return false
        Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(input, 'Longsword')
        input.dispatchEvent(new Event('input', { bubbles: true }))
        return true
    })()`)
    await sleep(800)
    const sword = await evaluate(`(() => {
        const row = [...document.querySelectorAll('[role=dialog] [role=option]')].find((e) => e.offsetParent !== null && /^Longsword\\b/.test(e.innerText))
        row?.scrollIntoView({ block: 'center' }); row?.click(); return !!row
    })()`)
    await sleep(700)
    check('Longsword escolhida', sword && ((await click('Escolher')) || (await click('Escolher mesmo assim'))))
    await sleep(2500)
    const exSaved = (await db.from('character_builds').select('state').eq('id', exemplarId).single()).data.state
    const grant = exSaved.inventory.find((i) => i.key.startsWith('grant:'))
    check('escolha e inventário gravados (ganho)', !!exSaved.choices[IKON_ITEM] && grant?.item === exSaved.choices[IKON_ITEM].id && grant?.acquired === 'given', JSON.stringify(grant ?? null))
    const exAfter = (await compileFromCatalog(exSaved, ctx)).compiled
    check('Exemplar sem pendência, com o golpe da espada', !exAfter.pending.length && exAfter.equipment.strikes.some((st) => st.key === grant?.key), exAfter.pending.map((p) => p.label).join(', '))
    await shot('12-ikon-escolhida')

    // Percorre as abas pelo trilho do celular, inclusive as que não têm pendências.
    for (const tab of TABS) {
        const label = TAB_LABEL[tab]
        const button = `[...document.querySelectorAll('nav[aria-label="Seções do personagem"] button')]
            .find(e => e.offsetParent !== null && e.textContent.trim() === ${JSON.stringify(label)})`
        await evaluate(`(${button})?.click()`)
        await sleep(550)
        check(`aba ${label}`, await evaluate(`(${button})?.getAttribute('aria-current') === 'page'`))
        await noSideScroll(label)
        await shot(`13-${tab}`, true)
    }
    if (args.includes('--keep-open')) await sleep(600000)
} catch (error) {
    failed = true
    console.error(error)
} finally {
    try { ws?.close() } catch { /* fechado */ }
    await cleanup()
    const left = await residue()
    check('limpeza: nenhum resíduo', !left.length, left.join(', '))
    console.log(`capturas em ${shotsDir}`)
}
const bad = results.filter((r) => !r.ok).length
console.log(`${bad} falha(s) em ${results.length} verificações.`)
process.exit(bad || failed ? 1 : 0)
