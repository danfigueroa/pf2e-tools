// Personagens de teste feitos do zero no Criador (passo 1 da próxima sessão de AUDITORIA-CLASSES-DAS-MESAS.md): um por
// classe fora do elenco, com a subclasse e a dedicação de `PLAN`, sobe do 1º ao 20º pelo `advanceState` preenchendo cada
// nível (`builder-autofill.mjs`). Confere em cada nível que nada falha o pré-requisito e anota o que ficou pendente; no
// 20º, os avisos. Depois, contra o banco REAL (o `.env` aponta para produção): cria o build na mesa `arton-1515` com slug
// `teste-classe-*`, grava o 20º, compila no servidor (= cliente), aplica na mesa e abre a ficha publicada pelo leitor da
// Ficha. Tudo sai no fim (try/finally) e uma consulta confere que não ficou resíduo.
//
//   node --env-file=.env scripts/check-builder-classes.mjs [--class Bard] [--local] [--doc]
//
// --local  não grava nada (só o catálogo publicado e o motor);
// --doc    regrava docs/character-builder/CLASSES-DO-ZERO.md com o resultado.
// Sai ≠ 0 se algum personagem falhar pré-requisito, divergir entre servidor e cliente ou não publicar.
import { readFileSync, writeFileSync } from 'node:fs'
import { register } from 'node:module'
import { createClient } from '@supabase/supabase-js'
import './test-login.mjs'

register('./ts-loader.mjs', import.meta.url)

const { currentRulesVersion } = await import('../api/_lib/rules-core.js')
const { readPublishedRuleFile } = await import('../api/_lib/rules-store.js')
const { readMesaRules } = await import('../api/_lib/build-store.js')
const { compileFromCatalog } = await import('../src/modules/character-builder/engine/catalog.ts')
const { advanceState } = await import('../src/modules/character-builder/engine/levelup.ts')
const { emptyBuildState } = await import('../src/modules/character-builder/sanitize.ts')
const { pickerEditions } = await import('../src/modules/character-builder/remaster.ts')
const { parseCharacterJson } = await import('../src/pathbuilder/types.ts')
const { perceptionCheck } = await import('../src/modules/character-viewer/checks.ts')
const { NO_MODIFIERS } = await import('../src/modules/character-viewer/conditions.ts')
const { spellcasterStats } = await import('../src/modules/character-viewer/helpers.ts')
const { makeAutofill } = await import('./builder-autofill.mjs')

const args = process.argv.slice(2)
const only = args.includes('--class') ? args[args.indexOf('--class') + 1] : null
const local = args.includes('--local')
const writeDoc = args.includes('--doc')
const MESA = 'arton-1515'

// As classes do elenco (Barbarian, Cleric, Fighter, Investigator, Magus, Monk, Psychic, Ranger, Rogue) já têm personagem
// de verdade. Para as outras: a subclasse e a dedicação mais vistas em jogo, com os atributos e perícias que a dedicação
// pede (Player Core pp. 215–225 e o pré-requisito de cada dedicação na AON).
const PLAN = {
    Alchemist: { subclass: { 'research-field': 'Bomber' }, dedication: 'Medic', skills: ['medicine'], feats: ['Battle Medicine'] },
    Animist: { subclass: { practice: 'Liturgist' }, dedication: 'Medic', skills: ['medicine'], feats: ['Battle Medicine'] },
    Bard: { subclass: { muse: 'Maestro' }, dedication: 'Marshal', skills: ['diplomacy', 'intimidation'] },
    Champion: { subclass: { cause: 'Justice' }, dedication: 'Sentinel', skills: ['survival'] },
    Commander: { dedication: 'Fighter', attrs: ['str', 'dex'] },
    Druid: { subclass: { 'druidic-order': 'Storm' }, dedication: 'Sorcerer', attrs: ['cha'] },
    Exemplar: { dedication: 'Champion', attrs: ['str', 'cha'] },
    Guardian: { dedication: 'Marshal', skills: ['diplomacy', 'intimidation'] },
    Gunslinger: { subclass: { way: 'Way of the Sniper' }, dedication: 'Rogue' },
    Inventor: { subclass: { innovation: 'Weapon' }, dedication: 'Fighter', attrs: ['str', 'dex'] },
    Kineticist: { dedication: 'Fighter', attrs: ['str', 'dex'] },
    Necromancer: { subclass: { 'grim-fascination': 'Bone' }, dedication: 'Medic', skills: ['medicine'], feats: ['Battle Medicine'] },
    Oracle: { subclass: { mystery: 'Cosmos' }, dedication: 'Cleric', attrs: ['wis'] },
    Runesmith: { dedication: 'Fighter', attrs: ['str', 'dex'] },
    Sorcerer: { subclass: { bloodline: 'Imperial' }, dedication: 'Wizard', attrs: ['int'] },
    Summoner: { subclass: { eidolon: 'Dragon' }, dedication: 'Sentinel', skills: ['survival'] },
    Swashbuckler: { subclass: { style: 'Fencer' }, dedication: 'Rogue' },
    Thaumaturge: { subclass: { implement: 'Amulet' }, dedication: 'Fighter', attrs: ['str', 'dex'] },
    Witch: { subclass: { patron: 'The Inscribed One' }, dedication: 'Cleric', attrs: ['wis'] },
    Wizard: { subclass: { 'arcane-school': 'School of Ars Grammatica' }, dedication: 'Sentinel', skills: ['survival'] },
}

const version = await currentRulesVersion()
const cache = new Map()
const reader = { read: (p) => { if (!cache.has(p)) cache.set(p, readPublishedRuleFile(version, `${p}.json`).catch(() => null)); return cache.get(p) } }
const list = async (p) => (await reader.read(p)) ?? []
const mesaRules = (await readMesaRules(MESA)).rules
const classes = pickerEditions(await list('core/classes'), null).filter((c) => PLAN[c.name] && (!only || c.name === only))
const human = (await list('core/ancestries')).find((a) => a.name === 'Human' && a.remaster !== false)
const heritage = (await list('core/heritages')).find((h) => h.name === 'Skilled Human' && h.remaster !== false)
const background = (await list('core/backgrounds')).find((b) => b.name === 'Farmhand' && b.remaster !== false)
if (!human || !heritage || !background) throw new Error('origem de teste ausente do catálogo')
const stamp = Date.now().toString(36)
const ctxOf = (buildId) => ({ reader, mesaRules, homebrew: [], buildId })

/** Sobe do 1º ao 20º; devolve os estados por nível e o que cada nível deixou. */
async function walk(cls) {
    // O atributo do pré-requisito da dedicação vem antes do atributo-chave: este já ganha o aumento da classe.
    const plan = { ...PLAN[cls.name], attrs: [...(PLAN[cls.name].attrs ?? []), ...(cls.class?.keyAttribute ?? [])] }
    plan.dedication = `${PLAN[cls.name].dedication} Dedication`
    plan.archetypeList = `feats/archetype/${PLAN[cls.name].dedication.toLowerCase()}`
    plan.classSlotDedication = !mesaRules.variants?.freeArchetype
    const fill = makeAutofill({ list, pickerEditions, plan })
    const name = `Teste Classe ${cls.name} ${stamp}`
    let state = { ...emptyBuildState(name, version), level: 1, class: { id: cls.id, keyAttribute: cls.class?.keyAttribute?.[0] },
        origin: { ancestry: human.id, heritage: heritage.id, background: background.id } }
    const levels = []
    for (let level = 1; level <= 20; level++) {
        if (level > 1) {
            const r = advanceState(state, { from: level - 1, to: level, mode: 'milestone' })
            if (!r.applied) { levels.push({ level, refused: r.reason }); break }
            state = r.state
        }
        // Quatro passadas: a escolha de um nível pode abrir outra no mesmo nível (subclasse, INT, dedicação → magias).
        for (let pass = 0; pass < 4; pass++) state = await fill(state, (await compileFromCatalog(state, ctxOf())).compiled, level, cls.name, { last: pass === 3 })
        const { compiled } = await compileFromCatalog(state, ctxOf())
        levels.push({
            level, state,
            pending: compiled.pending.filter((p) => p.level <= level).map((p) => `${p.label}${p.missing > 1 ? ` (${p.missing})` : ''}`),
            failing: compiled.taken.filter((t) => t.kind !== 'granted' && t.kind !== 'child' && t.prereq.result === 'fail').map((t) => `${t.entry.name} (${t.slot})`),
            dedication: compiled.taken.some((t) => t.entry.name === plan.dedication),
            compiled,
        })
    }
    return { name, state, levels, plan }
}

// --- Banco (padrão do check-builder-server) ---------------------------------------------------------------------

let db, users = {}, buildIds = new Set()
const slugLike = `teste-classe-%${stamp}%`
const SLUG_TABLES = ['character_state', 'character_notes', 'sheet_versions', 'sheets', 'sheet_drafts', 'sheet_description_sets', 'character_builds']
const GUIDE = `## Visão geral\n${'Texto de teste do guia. '.repeat(20)}\n\n## Combate\n${'Texto de teste do guia. '.repeat(20)}\n\n## Magias\n${'Texto de teste do guia. '.repeat(20)}\n\n## Dicas\n${'Texto de teste do guia. '.repeat(20)}\n`
const DESC_VERSION = /CACHE_VERSION = '([^']+)'/.exec(readFileSync(new URL('../src/services/descriptions.ts', import.meta.url), 'utf8'))?.[1]
const NAMES = { spell: ['Heal'], feat: [], special: [], item: [] }
let routeState, forgetMember
const post = (body) => routeState({ req: { headers: { authorization: `Bearer ${users.owner.token}` } }, method: 'POST', query: { mesa: MESA }, body })
const get = (query) => routeState({ req: { headers: { authorization: `Bearer ${users.owner.token}` } }, method: 'GET', query: { mesa: MESA, ...query }, body: {} })

async function setupDb() {
    const { supabase, isSupabaseConfigured } = await import('../api/_lib/supabase.js')
    if (!isSupabaseConfigured() || !process.env.VITE_SUPABASE_PUBLISHABLE_KEY) { console.error('Rode com --env-file=.env (ou use --local).'); process.exit(2) }
    ;({ routeState } = await import('../api/_lib/state-router.js'))
    ;({ forgetMember } = await import('../api/_lib/access.js'))
    db = supabase()
    const password = `Tmp-${stamp}-${Math.random().toString(36).slice(2)}`
    const email = `check-classes-owner-${stamp}@example.test`
    const created = await db.auth.admin.createUser({ email, password, email_confirm: true })
    if (created.error) throw created.error
    users.owner = { id: created.data.user.id }
    const client = createClient(process.env.SUPABASE_URL, process.env.VITE_SUPABASE_PUBLISHABLE_KEY, { auth: { persistSession: false, autoRefreshToken: false } })
    const { data, error } = await client.auth.signInWithPassword({ email, password })
    if (error) throw error
    users.owner.token = data.session.access_token
    await db.from('mesa_members').insert({ mesa: MESA, user_id: users.owner.id, role: 'player' })
    forgetMember(MESA, users.owner.id)
    process.env.AUTH_REQUIRED = '1'
    const { data: heal } = await db.from('descriptions').select('lang').eq('version', DESC_VERSION).eq('kind', 'spell').eq('name', 'Heal')
    if ((heal ?? []).length < 2) throw new Error('O cache global não tem "Heal" nos dois idiomas: não dá para preparar sem IA.')
}

async function finishDraft(slug) {
    const at = Date.now()
    const steps = Object.fromEntries(['lookups', 'companions', 'desc-pt', 'desc-en', 'guide-pt', 'guide-en', 'finish'].map((s) => [s, s === 'finish' ? 'pending' : 'done']))
    const { error } = await db.from('sheet_drafts').update({
        guide: { markdown: GUIDE, generatedAt: at, en: { markdown: GUIDE, generatedAt: at } },
        progress: { step: 'finish', steps, remaining: { 'desc-pt': 0, 'desc-en': 0 }, names: 1, attempts: 0, waiting: null, retryAt: null },
    }).eq('mesa', MESA).eq('slug', slug)
    if (error) throw error
    let out
    for (let i = 0; i < 5; i += 1) {
        out = await post({ action: 'draft-step', char: slug })
        if (out.body.state === 'ready' || out.status !== 200) break
    }
    return out
}

async function cleanup() {
    const creators = Object.values(users).map((u) => u.id)
    const ids = [...buildIds]
    if (creators.length) for (const r of (await db.from('character_builds').select('id').eq('mesa', MESA).in('created_by', creators)).data ?? []) ids.push(r.id)
    const all = [...new Set(ids)]
    if (all.length) await db.from('character_build_versions').delete().eq('mesa', MESA).in('build_id', all)
    await db.from('mesa_events').delete().eq('mesa', MESA).like('data->>slug', slugLike)
    for (const table of SLUG_TABLES) await db.from(table).delete().eq('mesa', MESA).like('slug', slugLike)
    if (all.length) await db.from('character_builds').delete().eq('mesa', MESA).in('id', all)
    if (creators.length) {
        await db.from('mesa_events').delete().eq('mesa', MESA).eq('kind', 'trophy-unlocked').in('data->>user', creators)
        await db.from('trophy_feats').delete().in('user_id', creators)
        await db.from('mesa_members').delete().in('user_id', creators)
    }
    await db.from('locks').delete().like('key', `%${stamp}%`)
    for (const u of Object.values(users)) await db.auth.admin.deleteUser(u.id)
}

async function residue() {
    const left = []
    for (const table of SLUG_TABLES) {
        const { data } = await db.from(table).select('slug').like('slug', slugLike)
        if (data?.length) left.push(`${table}: ${data.length}`)
    }
    if ((await db.from('mesa_events').select('id').like('data->>slug', slugLike)).data?.length) left.push('mesa_events')
    const creators = Object.values(users).map((u) => u.id)
    if (creators.length) {
        if ((await db.from('mesa_members').select('user_id').in('user_id', creators)).data?.length) left.push('mesa_members')
        if ((await db.from('trophy_feats').select('id').in('user_id', creators)).data?.length) left.push('trophy_feats')
    }
    if (buildIds.size && (await db.from('character_build_versions').select('id').in('build_id', [...buildIds])).data?.length) left.push('character_build_versions')
    return left
}

/** Cria no 1º, grava o 20º, compila no servidor, aplica e lê a ficha publicada como a Ficha lê. */
async function onTable(walked, cls) {
    const problems = []
    const first = walked.levels[0].state
    const made = await post({ action: 'build-create', name: walked.name, state: first, className: cls.name })
    if (made.status !== 200) return [`build-create ${made.status}: ${made.body.error}`]
    const build = made.body.build
    buildIds.add(build.id)
    const saved = await post({ action: 'build-save', id: build.id, rev: build.rev, state: walked.state, className: cls.name })
    if (saved.status !== 200) return [`build-save ${saved.status}: ${saved.body.error}`]
    const full = (await get({ build: build.id })).body.build
    const { serverSheet } = await import('../api/_lib/build-compile.js')
    const srv = await serverSheet(MESA, full)
    const cli = await compileFromCatalog(full.state, ctxOf(full.id))
    if (!srv) problems.push('o servidor não compilou')
    else if (JSON.stringify(srv.sheet) !== JSON.stringify(cli.sheet)) problems.push('retrato do servidor ≠ cliente')
    const applied = await post({ action: 'build-apply', id: full.id, sheet: cli.sheet, names: NAMES, version: DESC_VERSION, companions: [], rev: full.rev })
    if (applied.status !== 200) return [...problems, `build-apply ${applied.status}: ${applied.body.error}`]
    const done = await finishDraft(full.slug)
    if (done.body.state !== 'ready') return [...problems, `preparo parou em ${done.body.state ?? done.status}`]
    const sheet = (await get({ sheet: full.slug })).body.sheet
    try {
        const b = parseCharacterJson(sheet.json)
        if (b.level !== 20 || b.covil?.buildId !== full.id) problems.push('a ficha publicada não é a do build no 20º')
        perceptionCheck(b, NO_MODIFIERS)
        for (const c of b.spellCasters) spellcasterStats(b, c)
    } catch (error) {
        problems.push(`a Ficha não lê o retrato: ${error.message}`)
    }
    return problems
}

// --- Rodada ------------------------------------------------------------------------------------------------------

const results = []
let failures = 0
try {
    if (!local) await setupDb()
    for (const cls of classes) {
        const walked = await walk(cls)
        const problems = []
        for (const l of walked.levels) {
            if (l.refused) problems.push(`nível ${l.level}: avanço recusado (${l.refused})`)
            for (const f of l.failing ?? []) problems.push(`nível ${l.level}: ${f} falha o pré-requisito`)
        }
        if (!walked.levels.some((l) => l.dedication)) problems.push(`${walked.plan.dedication} não entrou (pré-requisito ou vaga)`)
        if (!local) problems.push(...await onTable(walked, cls))
        const top = walked.levels.at(-1)
        // Pendência = o que o preenchedor não soube escolher; cada uma é lida na auditoria (passo 2).
        const pending = new Map()
        for (const l of walked.levels) for (const p of l.pending ?? []) if (!pending.has(p)) pending.set(p, l.level)
        const warnings = [...new Set((top.compiled?.warnings ?? []).filter((w) => w.level !== 'info').map((w) => `${w.code}: ${w.message}`))]
        const unique = [...new Set(problems)]
        if (unique.length) failures++
        results.push({ cls: cls.name, plan: PLAN[cls.name], problems: unique, pending: [...pending], warnings })
        console.log(`${unique.length ? '✗' : '✓'} ${cls.name}: ${top.compiled?.taken.length ?? 0} talentos no 20º, ${pending.size} pendência(s), ${warnings.length} aviso(s)`)
        for (const p of unique) console.log(`    ${p}`)
        for (const [p, l] of [...pending].slice(0, 12)) console.log(`    pendente desde o ${l}º: ${p}`)
        for (const w of warnings.slice(0, 8)) console.log(`    aviso: ${w.slice(0, 200)}`)
    }
} catch (error) {
    failures++
    console.error('Erro inesperado:', error)
} finally {
    if (!local && db) {
        try {
            await cleanup()
            const left = await residue()
            console.log(left.length ? `RESÍDUO: ${left.join(', ')}` : 'limpeza: nenhum resíduo')
            if (left.length) failures++
        } catch (error) {
            failures++
            console.error('Limpeza falhou:', error)
        }
    }
}

if (writeDoc && !only) {
    const subclass = (p) => Object.values(p.subclass ?? {}).join(', ') || '—'
    const lines = [
        '# Classes do zero no Criador',
        '',
        'Gerado por `node --env-file=.env scripts/check-builder-classes.mjs --doc` (catálogo ' + version + ', mesa `' + MESA + '`, com as',
        'regras dela). Um personagem de teste por classe fora do elenco: Humano (Skilled Human), Farmhand, a subclasse e a',
        'dedicação da tabela, do 1º ao 20º pelo avanço de nível, preenchido por `builder-autofill.mjs`. Depois, criado,',
        'aplicado e lido pela Ficha na mesa (slug `teste-classe-*`, apagado no fim).',
        '',
        '**Pendência** é o que o preenchedor automático não soube escolher (escolha com opções próprias, como ChoiceSet ou',
        'magia de lista especial); **aviso** é o que o motor sinaliza no 20º. Cada linha é lida no passo 2 contra a AON.',
        '',
        '| Classe | Subclasse | Dedicação | Resultado |',
        '| --- | --- | --- | --- |',
        ...results.map((r) => `| ${r.cls} | ${subclass(r.plan)} | ${r.plan.dedication} | ${r.problems.length ? `✗ ${r.problems.length} problema(s)` : '✓'}, ${r.pending.length} pendência(s), ${r.warnings.length} aviso(s) |`),
        '',
        ...results.flatMap((r) => (r.problems.length || r.pending.length || r.warnings.length) ? [
            `## ${r.cls}`, '',
            ...r.problems.map((p) => `- Problema: ${p}`),
            ...r.pending.map(([p, l]) => `- Pendente desde o ${l}º: ${p}`),
            ...r.warnings.map((w) => `- Aviso no 20º: ${w.replace(/\|/g, '\\|')}`),
            '',
        ] : []),
    ]
    writeFileSync(new URL('../docs/character-builder/CLASSES-DO-ZERO.md', import.meta.url), lines.join('\n'))
    console.log('docs/character-builder/CLASSES-DO-ZERO.md regravado.')
}

console.log(`${results.length} classes, ${failures} com problema.`)
process.exit(failures ? 1 : 0)
