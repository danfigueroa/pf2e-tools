// Cadeia REAL do Criador pelo servidor (lote 2A, docs/character-builder/PLANO-CORRECOES.md), contra o banco REAL:
//
//   node --env-file=.env scripts/check-builder-server.mjs
//
// salvar rascunho → ler → compilar NO SERVIDOR (`builder-engine.gen.js`) → visualizar → aplicar (build-apply, com o
// preparo de sempre) → abrir a ficha publicada → gastar espaços e recursos → descansar → reaplicar. Roda o `routeState`
// em processo, o mesmo despacho do Vercel e do dev server (padrão do `check-auth.mjs`).
//
// O `.env` aponta para PRODUÇÃO: só a mesa `arton-1515`, slugs `teste-*` com o carimbo desta rodada, contas de teste
// criadas pela Admin API. Tudo sai no fim (try/finally, também na falha) e uma consulta confere que não ficou resíduo.
// Não chama IA: o guia do preparo é semeado no rascunho e as listas de descrições vão vazias (o resto do preparo roda).
// Sai com código diferente de zero na falha.

import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { register } from 'node:module'
import { createClient } from '@supabase/supabase-js'

register('./ts-loader.mjs', import.meta.url)

const { supabase, isSupabaseConfigured } = await import('../api/_lib/supabase.js')
const { routeState } = await import('../api/_lib/state-router.js')
const { forgetMember, forgetOwner } = await import('../api/_lib/access.js')
const { currentRulesVersion } = await import('../api/_lib/rules-core.js')
const { readPublishedRuleFile } = await import('../api/_lib/rules-store.js')
const { listHomebrew } = await import('../api/_lib/homebrew-store.js')
const { readMesaRules, buildSlugFromName } = await import('../api/_lib/build-store.js')
const { serverSheet } = await import('../api/_lib/build-compile.js')
const serverSanitize = await import('../api/_lib/build-sanitize.js')

const { compileFromCatalog } = await import('../src/modules/character-builder/engine/catalog.ts')
const { importFromCatalog } = await import('../src/modules/character-builder/engine/importCatalog.ts')
const { emptyBuildState, sanitizeBuildState } = await import('../src/modules/character-builder/sanitize.ts')
const { parseCharacterJson } = await import('../src/pathbuilder/types.ts')
const { characterDescriptionNames } = await import('../src/modules/character-viewer/descriptionNames.ts')
const { signatureRanksFor } = await import('../src/modules/character-viewer/signatureSpells.ts')
const { slotKey } = await import('../src/modules/character-viewer/components/useSpellSlots.ts')
const { spellcasterStats } = await import('../src/modules/character-viewer/helpers.ts')
const { perceptionCheck } = await import('../src/modules/character-viewer/checks.ts')
const { NO_MODIFIERS } = await import('../src/modules/character-viewer/conditions.ts')

const url = process.env.SUPABASE_URL
const publishable = process.env.VITE_SUPABASE_PUBLISHABLE_KEY
if (!isSupabaseConfigured() || !publishable) {
    console.error('Faltam SUPABASE_URL / SUPABASE_SECRET_KEY / VITE_SUPABASE_PUBLISHABLE_KEY: rode com --env-file=.env.')
    process.exit(2)
}

const MESA = 'arton-1515'
const db = supabase()
const stamp = Date.now().toString(36)
const password = `Tmp-${stamp}-${Math.random().toString(36).slice(2)}`
const users = {} // nome → { id, token }
const buildIds = new Set()
const slugLike = `teste-%${stamp}%`
let failures = 0
let checks = 0

const pass = (name) => { checks += 1; console.log(`  ok   ${name}`) }
function expect(name, got, want) {
    try {
        assert.deepEqual(got, want)
        pass(name)
    } catch {
        failures += 1
        console.log(`  FAIL ${name}\n       esperava ${JSON.stringify(want)?.slice(0, 300)}\n       veio     ${JSON.stringify(got)?.slice(0, 300)}`)
    }
}
const ok = (name, cond, detail = '') => expect(`${name}${detail ? ` (${detail})` : ''}`, !!cond, true)
const roundtrip = (v) => JSON.parse(JSON.stringify(v))

function call({ token, method = 'GET', query = {}, body = {}, mesa = MESA }) {
    const req = { headers: token ? { authorization: `Bearer ${token}` } : {} }
    return routeState({ req, method, query: { mesa, ...query }, body })
}
const post = (who, body, query = {}) => call({ token: users[who].token, method: 'POST', body, query })
const get = (who, query) => call({ token: users[who].token, query })

async function makeUser(name) {
    const client = createClient(url, publishable, { auth: { persistSession: false, autoRefreshToken: false } })
    const email = `check-builder-${name}-${stamp}@example.test`
    const created = await db.auth.admin.createUser({ email, password, email_confirm: true })
    if (created.error) throw created.error
    const { data, error } = await client.auth.signInWithPassword({ email, password })
    if (error) {
        await db.auth.admin.deleteUser(created.data.user.id) // não deixa conta órfã se o login falhar
        throw error
    }
    users[name] = { id: created.data.user.id, token: data.session.access_token }
}

// --- Limpeza e resíduo ------------------------------------------------------------------------------------------

const SLUG_TABLES = ['character_state', 'character_notes', 'sheet_versions', 'sheets', 'sheet_drafts', 'sheet_description_sets', 'character_builds']

async function cleanup() {
    const ids = [...buildIds]
    const found = await db.from('character_builds').select('id').eq('mesa', MESA).like('slug', slugLike)
    for (const r of found.data ?? []) ids.push(r.id)
    const creators = Object.values(users).map((u) => u.id)
    if (creators.length) {
        const mine = await db.from('character_builds').select('id').eq('mesa', MESA).in('created_by', creators)
        for (const r of mine.data ?? []) ids.push(r.id)
    }
    const all = [...new Set(ids)]
    if (all.length) await db.from('character_build_versions').delete().eq('mesa', MESA).in('build_id', all)
    // As notificações que as fichas de teste geraram (os triggers não sabem que é teste).
    await db.from('mesa_events').delete().eq('mesa', MESA).like('data->>slug', slugLike)
    for (const table of SLUG_TABLES) await db.from(table).delete().eq('mesa', MESA).like('slug', slugLike)
    // Rede para o teste de isolamento: se um dia casa-do-gordo aceitar a gravação recusada, o slug carimbado não fica lá.
    for (const table of SLUG_TABLES) await db.from(table).delete().eq('mesa', 'casa-do-gordo').like('slug', slugLike)
    if (all.length) await db.from('character_builds').delete().eq('mesa', MESA).in('id', all)
    if (creators.length) {
        await db.from('character_builds').delete().eq('mesa', MESA).in('created_by', creators)
        await db.from('mesa_events').delete().eq('mesa', MESA).eq('kind', 'trophy-unlocked').in('data->>user', creators)
    }
    await db.from('locks').delete().like('key', `%${stamp}%`)
    if (creators.length) {
        await db.from('trophy_feats').delete().in('user_id', creators)
        await db.from('mesa_members').delete().in('user_id', creators) // inclui a membership temporária de casa-do-gordo
    }
    for (const u of Object.values(users)) await db.auth.admin.deleteUser(u.id) // cascata: mesa_members, feitos
}

/** Consulta o que sobrou (todas as mesas): vazio = limpo. */
async function residue() {
    const left = []
    const creators = Object.values(users).map((u) => u.id)
    for (const table of SLUG_TABLES) {
        const { data, error } = await db.from(table).select('slug').like('slug', slugLike)
        if (error) left.push(`${table}: ${error.message}`)
        else if (data.length) left.push(`${table}: ${data.length}`)
    }
    const ev = await db.from('mesa_events').select('id').like('data->>slug', slugLike)
    if (ev.data?.length) left.push(`mesa_events: ${ev.data.length}`)
    const lk = await db.from('locks').select('key').like('key', `%${stamp}%`)
    if (lk.data?.length) left.push(`locks: ${lk.data.length}`)
    if (creators.length) {
        const te = await db.from('mesa_events').select('id').eq('kind', 'trophy-unlocked').in('data->>user', creators)
        if (te.data?.length) left.push(`mesa_events trophy-unlocked: ${te.data.length}`)
        const tf = await db.from('trophy_feats').select('id').in('user_id', creators)
        if (tf.data?.length) left.push(`trophy_feats: ${tf.data.length}`)
        const au = await db.from('account_trophies').select('trophy_id').in('user_id', creators)
        if (au.data?.length) left.push(`account_trophies: ${au.data.length}`)
        const b = await db.from('character_builds').select('id').in('created_by', creators)
        if (b.data?.length) left.push(`character_builds (criador): ${b.data.length}`)
        const m = await db.from('mesa_members').select('user_id').in('user_id', creators)
        if (m.data?.length) left.push(`mesa_members: ${m.data.length}`)
    }
    if (buildIds.size) {
        const v = await db.from('character_build_versions').select('id').in('build_id', [...buildIds])
        if (v.data?.length) left.push(`character_build_versions: ${v.data.length}`)
    }
    return left
}

// --- Catálogo publicado (o mesmo do servidor) -------------------------------------------------------------------

const version = await currentRulesVersion()
const lists = new Map()
const reader = {
    read: (path) => {
        if (!lists.has(path)) lists.set(path, readPublishedRuleFile(version, `${path}.json`).catch(() => null))
        return lists.get(path)
    },
}
const readList = async (path) => { const l = await reader.read(path); return Array.isArray(l) ? l : [] }
const catalogCtx = async (buildId) => ({
    reader, buildId,
    mesaRules: (await readMesaRules(MESA)).rules,
    homebrew: (await listHomebrew(MESA).catch(() => [])).map((r) => r.entry),
})
/** O retrato como o cliente compila (o fonte TS), do mesmo catálogo que o servidor lê. */
const clientCompile = async (state, buildId) => compileFromCatalog(state, await catalogCtx(buildId))
const readJson = (file) => JSON.parse(readFileSync(new URL(file, import.meta.url), 'utf8'))

// --- Rascunho de publicação -------------------------------------------------------------------------------------

const GUIDE = `## Visão geral\n${'Texto de teste do guia. '.repeat(20)}\n\n## Combate\n${'Texto de teste do guia. '.repeat(20)}\n\n## Magias\n${'Texto de teste do guia. '.repeat(20)}\n\n## Dicas\n${'Texto de teste do guia. '.repeat(20)}\n`
// Uma magia que o cache global de descrições (pt e en) já tem: o preparo confere e não precisa de IA nem de AON.
const DESC_VERSION = /CACHE_VERSION = '([^']+)'/.exec(readFileSync(new URL('../src/services/descriptions.ts', import.meta.url), 'utf8'))?.[1]
const NAMES = { spell: ['Heal'], feat: [], special: [], item: [] }
{
    const { data } = await db.from('descriptions').select('lang').eq('version', DESC_VERSION).eq('kind', 'spell').eq('name', 'Heal')
    if ((data ?? []).length < 2) { console.error('O cache global não tem "Heal" nos dois idiomas: não dá para preparar sem IA.'); process.exit(2) }
}

/** Dá ao rascunho o que a IA daria (guia nos dois idiomas) e marca os passos de rede como feitos: só o `finish` roda. */
async function seedDraft(slug) {
    const at = Date.now()
    const steps = Object.fromEntries(['lookups', 'companions', 'desc-pt', 'desc-en', 'guide-pt', 'guide-en', 'finish'].map((s) => [s, s === 'finish' ? 'pending' : 'done']))
    const { error } = await db.from('sheet_drafts').update({
        guide: { markdown: GUIDE, generatedAt: at, en: { markdown: GUIDE, generatedAt: at } },
        progress: { step: 'finish', steps, remaining: { 'desc-pt': 0, 'desc-en': 0 }, names: 1, attempts: 0, waiting: null, retryAt: null },
    }).eq('mesa', MESA).eq('slug', slug)
    if (error) throw error
}

/** Conduz o preparo (`draft-step` em laço, como o navegador) até a ficha ser promovida. */
async function finishDraft(who, slug) {
    await seedDraft(slug)
    let out
    for (let i = 0; i < 5; i += 1) {
        out = await post(who, { action: 'draft-step', char: slug })
        if (out.body.state === 'ready' || out.status !== 200) break
    }
    return out
}
const draftJson = async (slug) => (await db.from('sheet_drafts').select('json').eq('mesa', MESA).eq('slug', slug).maybeSingle()).data?.json ?? null
const readSheet = async (who, slug) => (await get(who, { sheet: slug })).body.sheet
const buildRow = async (id) => (await db.from('character_builds').select('*').eq('mesa', MESA).eq('id', id).maybeSingle()).data
const stateFields = async (slug) => (await db.from('character_state').select('*').eq('mesa', MESA).eq('slug', slug)).data ?? []
const fieldMap = (rows) => Object.fromEntries(rows.map((r) => [r.field, r.data]))

const writeField = (who, char, field, data) => post(who, { char, field, data })
const readFields = async (who, char) => (await get(who, { char })).body.fields ?? {}

// --- Os números que a Iniciativa e as ações leem ----------------------------------------------------------------

/** Iniciativa = Percepção (`importCharacter.ts`); ações = ataques das armas e CD/ataque de cada conjurador. */
const combatView = (build) => ({
    level: build.level,
    initiative: perceptionCheck(build, NO_MODIFIERS).total,
    ac: build.acTotal?.acTotal,
    weapons: build.weapons.map((w) => `${w.name}:${w.attack}:${w.damageBonus}`).sort(),
    casters: build.spellCasters.map((c) => ({ name: c.name, ...spellcasterStats(build, c) })),
})
/** As chaves de espaço que a Ficha grava: uma por magia preparada de cada fonte. */
const preparedKeys = (build) => build.spellCasters.flatMap((c, idx) => (c.spellcastingType === 'prepared' ? c.spells : [])
    .flatMap((group) => group.list.map((n) => slotKey(idx, c.name, group.spellLevel, n))))

/** Remove o que muda por rodada para comparar dois retratos (avisos vêm do cliente; o vínculo é do servidor). */
const mechanical = (build) => { const c = roundtrip(build); if (c.covil) { delete c.covil.warnings; delete c.covil.buildId } return c }

// =====================================================================================================================

try {
    await makeUser('gm')
    await makeUser('owner')
    await makeUser('other')
    for (const [name, role] of [['gm', 'gm'], ['owner', 'player'], ['other', 'player']]) {
        await db.from('mesa_members').insert({ mesa: MESA, user_id: users[name].id, role })
        forgetMember(MESA, users[name].id)
    }
    process.env.AUTH_REQUIRED = '1'
    console.log(`Catálogo ${version}, mesa ${MESA}, carimbo ${stamp}`)

    // ---- 1. Woyd: a cadeia inteira ----------------------------------------------------------------------------------
    // Mythic Magic (War of Immortals pg. 83): qualquer tradição. O Nathaniel (Magus arcano) importa as três magias do
    // export (o Pathbuilder o exporta como conjurador comum) e troca uma pela Heal, da lista divina.
    console.log('Nathaniel: Mythic Magic com magia de outra tradição')
    {
        const nathOld = readJson('../public/characters/nathaniel10.json')
        const ctx = await catalogCtx()
        const { state } = await importFromCatalog(nathOld, { reader, mesaRules: ctx.mesaRules, homebrew: [] })
        const key = 'innate:feat:feat-7292:0'
        const imported = [0, 1, 2].map((n) => state.choices[`${key}:${n}`]?.id)
        expect('as três magias do Mythic Magic vêm do export', imported.every(Boolean), true)
        const heal = (await readList('spells/divine')).find((x) => x.name === 'Heal' && x.remaster !== false)
        const out = await compileFromCatalog({ ...state, choices: { ...state.choices, [`${key}:0`]: { id: heal.id } } }, { reader, mesaRules: ctx.mesaRules })
        const spell = out.compiled.innate.flatMap((c) => c.spells).find((x) => x.id === heal.id)
        expect('Heal no Mythic Magic: rank 5 (metade do nível 10), 1 vez, sem aviso', [spell?.rank, spell?.uses, out.compiled.warnings.some((w) => w.ref?.startsWith(key))], [5, 1, false])
    }

    console.log('Cadeia: Woyd (Clérigo, Fonte Divina separada dos espaços comuns)')
    const woydName = `Teste Cadeia ${stamp}`
    const woydSlug = buildSlugFromName(woydName)
    const woydOld = readJson('../public/characters/woyd7.json')
    const imported = await importFromCatalog(woydOld, { reader, mesaRules: (await catalogCtx()).mesaRules, homebrew: [] })
    const draftState = { ...imported.state, name: woydName }
    expect('estado importado passa nos dois sanitizadores', serverSanitize.sanitizeBuildState(roundtrip(draftState)), sanitizeBuildState(draftState))
    ok('sanitizador do cliente aceita o rascunho', sanitizeBuildState(draftState))

    // Salvar rascunho
    const created = await post('owner', { action: 'build-create', name: woydName, state: draftState, className: 'Cleric' })
    expect('build-create → 200', created.status, 200)
    const build0 = created.body.build
    buildIds.add(build0.id)
    expect('slug do build vem do nome', build0.slug, woydSlug)
    expect('dono = quem criou', build0.ownerId, users.owner.id)
    // Ler
    const read0 = await get('owner', { build: build0.id })
    expect('GET build do dono: canEdit', [read0.status, read0.body.canEdit], [200, true])
    expect('o estado lido é o sanitizado do que foi salvo', read0.body.build.state, serverSanitize.sanitizeBuildState({ ...roundtrip(draftState), rulesVersion: draftState.rulesVersion || read0.body.build.state.rulesVersion }))
    const readOther = await get('other', { build: build0.id })
    expect('outro jogador lê, mas não edita', [readOther.status, readOther.body.canEdit], [200, false])
    expect('outro jogador não grava (403)', (await post('other', { action: 'build-save', id: build0.id, rev: 1, state: read0.body.build.state })).status, 403)

    // Conflito 409 entre dois aparelhos: os dois leram o rev 1.
    const stateA = { ...read0.body.build.state, details: { ...(read0.body.build.state.details ?? {}), age: '31' } }
    const stateB = { ...read0.body.build.state, details: { ...(read0.body.build.state.details ?? {}), age: '99' } }
    const saveA = await post('owner', { action: 'build-save', id: build0.id, rev: 1, state: stateA, className: 'Cleric' })
    expect('aparelho A grava (rev 1 → 2)', [saveA.status, saveA.body.build?.rev], [200, 2])
    const saveB = await post('owner', { action: 'build-save', id: build0.id, rev: 1, state: stateB, className: 'Cleric' })
    expect('aparelho B com rev velho: 409 conflict', [saveB.status, saveB.body.code], [409, 'conflict'])
    expect('o 409 devolve o build do aparelho A', [saveB.body.build?.rev, saveB.body.build?.state?.details?.age], [2, '31'])
    expect('GM grava build alheio', (await post('gm', { action: 'build-save', id: build0.id, rev: 2, state: stateA, className: 'Cleric' })).body.build?.rev, 3)
    const saved = (await get('owner', { build: build0.id })).body.build
    expect('rev 3 salvo', saved.rev, 3)

    // Compilar no servidor = compilar no cliente
    const clientOut = await clientCompile(saved.state, saved.id)
    const server = await serverSheet(MESA, saved)
    ok('o servidor compilou (catálogo publicado)', server)
    expect('retrato do servidor = retrato do cliente (pacote gerado em dia)', roundtrip(server.sheet), roundtrip(clientOut.sheet))
    const woyd = server.sheet.build
    expect('parseCharacterJson aceita o retrato', parseCharacterJson(server.sheet) !== null, true)
    const [font, cleric] = woyd.spellCasters
    expect('Fonte Divina é uma fonte à parte', [font.name, cleric.name], ['Cleric Font', 'Cleric'])
    expect('Fonte de Cura: 5 Heal no 4º nível, separada dos espaços comuns', [font.spells, font.perDay[4], cleric.perDay[4]], [[{ spellLevel: 4, list: Array(5).fill('Heal') }], 5, 2])
    // Independente do retrato: ataque = nível + proficiência + mod. de Sabedoria (Player Core pp. 108–109); CD = 10 + ataque.
    // Insumos de fora do motor: Sabedoria 18 do export do Pathbuilder (woyd7.json) e especialista (+4) pela Terceira
    // Doutrina do Cloistered Cleric no 7º (Player Core pg. 112).
    const wisMod = Math.floor((woydOld.build.abilities.wis - 10) / 2)
    expect('insumos independentes da Fonte: nível 7, Sabedoria +4 do export', [woydOld.build.level, wisMod], [7, 4])
    const fontAttack = 7 + 4 + wisMod
    expect('CD e ataque da Fonte = nível + prof. divina + Sabedoria', spellcasterStats(woyd, font), { dc: 10 + fontAttack, attack: fontAttack })
    expect('a fonte da classe tem a mesma CD', spellcasterStats(woyd, cleric), { dc: 10 + fontAttack, attack: fontAttack })
    expect('a lista de descrições sai do retrato do servidor', Object.keys(characterDescriptionNames(parseCharacterJson(server.sheet))).sort(), ['feat', 'item', 'special', 'spell'])
    const before = combatView(parseCharacterJson(server.sheet))

    // Visualizar: o que a mesa vê não muda antes de confirmar
    expect('antes de aplicar, não há ficha publicada', await readSheet('owner', woydSlug), null)
    expect('nem rascunho em preparo', (await get('owner', { sheetDraft: woydSlug })).body.draft, null)

    // Aplicar com confirmação: o servidor só compila o que está SALVO
    const tampered = roundtrip(clientOut.sheet)
    tampered.build.abilities.str = 30
    tampered.build.acTotal.acTotal = 99
    const applyBody = { action: 'build-apply', id: saved.id, sheet: tampered, names: NAMES, version: DESC_VERSION, companions: [], rev: saved.rev }
    const staleApply = await post('owner', { ...applyBody, rev: saved.rev - 1 })
    expect('aplicar com rev velho: 409 stale', [staleApply.status, staleApply.body.code], [409, 'stale'])
    expect('aplicar o build de outro dono: 403', (await post('other', applyBody)).status, 403)
    expect('depois dos apply recusados, nada foi publicado nem preparado', await readSheet('owner', woydSlug), null)
    const warn = console.warn
    console.warn = () => {} // o aviso de divergência do servidor é esperado aqui (o retrato do cliente foi adulterado)
    const applied = await post('owner', applyBody)
    console.warn = warn
    expect('build-apply → 200 com rascunho', [applied.status, applied.body.draft?.slug, applied.body.error], [200, woydSlug, undefined])
    const draftDoc = await draftJson(woydSlug)
    expect('o rascunho leva os números do SERVIDOR, não os do cliente', [draftDoc.build.abilities.str === 30, draftDoc.build.acTotal.acTotal === 99], [false, false])
    expect('o rascunho = retrato do servidor (menos avisos e vínculo)', mechanical(draftDoc.build), mechanical(woyd))
    expect('vínculo com o build é do servidor', draftDoc.build.covil.buildId, saved.id)
    expect('a mesa ainda não vê a ficha (só depois do preparo)', await readSheet('owner', woydSlug), null)
    expect('outro jogador não conduz o preparo (403)', (await post('other', { action: 'draft-step', char: woydSlug })).status, 403)

    // Preparo → promoção
    const promoted = await finishDraft('owner', woydSlug)
    expect('preparo termina em ready', [promoted.status, promoted.body.state], [200, 'ready'])
    // Abrir a ficha publicada
    const sheet1 = await readSheet('owner', woydSlug)
    ok('a ficha publicada existe', sheet1)
    expect('a ficha publicada tem o retrato do servidor', mechanical(sheet1.json.build), mechanical(woyd))
    expect('dono da ficha = quem aplicou', sheet1.ownerId, users.owner.id)
    const header1 = await buildRow(saved.id)
    expect('published_rev = rev aplicado', header1.published_rev, saved.rev)
    expect('sheets.build_id ligado ao build', (await db.from('sheets').select('build_id').eq('mesa', MESA).eq('slug', woydSlug).maybeSingle()).data?.build_id, saved.id)
    expect('uma versão do build guardada', (await db.from('character_build_versions').select('id').eq('mesa', MESA).eq('build_id', saved.id)).data?.length, 1)
    const published = parseCharacterJson(sheet1.json)
    expect('a Ficha lê as duas fontes de espaço', published.spellCasters.map((c) => c.name), ['Cleric Font', 'Cleric'])

    // Gastar espaços e recursos (o que a Ficha grava), notas e token
    const fontKey = slotKey(0, 'Cleric Font', 4, 'Heal')
    ok('a chave da Fonte difere da chave do conjurador', fontKey !== slotKey(1, 'Cleric', 4, 'Heal'))
    const spentSlots = { used: { [fontKey]: 2 }, focusUsed: 1 }
    expect('dono grava slots', (await writeField('owner', woydSlug, 'slots', spentSlots)).status, 200)
    expect('outro jogador não grava slots (403)', (await writeField('other', woydSlug, 'slots', { used: {}, focusUsed: 0 })).status, 403)
    const resources = {
        hp: { current: 31, temp: 3 }, token: { color: '#2f6f4e', label: 'W' },
        consumed: { 'Healing Potion': 1 }, conditions: [{ name: 'frightened', value: 1 }],
    }
    for (const [field, data] of Object.entries(resources)) expect(`dono grava ${field}`, (await writeField('owner', woydSlug, field, data)).status, 200)
    const notes = { background: 'Teste de histórico', notes: [{ id: 'n-1', title: 'Nota de teste', tag: 'outro', body: 'corpo', createdAt: 1, updatedAt: 1 }] }
    expect('dono grava notas', (await post('owner', { action: 'notes-save', char: woydSlug, data: notes, base: null })).status, 200)
    const spentBefore = fieldMap(await stateFields(woydSlug))
    expect('o estado gasto foi para o banco (todos os campos definidos)', [spentBefore.slots, spentBefore.hp, spentBefore.token, spentBefore.consumed, spentBefore.conditions],
        [spentSlots, resources.hp, resources.token, resources.consumed, resources.conditions])

    // Descansar = `resetAll` da Ficha: só os espaços e o foco voltam; PV, condições e consumíveis não mudam.
    expect('descansar: grava os espaços vazios', (await writeField('owner', woydSlug, 'slots', { used: {}, focusUsed: 0 })).status, 200)
    const rested = fieldMap(await stateFields(woydSlug))
    expect('descansar zera espaços e foco e só eles', [rested.slots, rested.hp, rested.consumed, rested.conditions], [{ used: {}, focusUsed: 0 }, resources.hp, resources.consumed, resources.conditions])
    expect('gasta de novo depois de descansar', (await writeField('owner', woydSlug, 'slots', spentSlots)).status, 200)

    // Reaplicar 1: o personagem sobe de nível e é renomeado (o slug não muda)
    const latest = (await get('owner', { build: saved.id })).body.build
    const leveled = { ...latest.state, level: latest.state.level + 1, name: `Teste Cadeia Renomeada ${stamp}` }
    const save2 = await post('owner', { action: 'build-save', id: saved.id, rev: latest.rev, state: leveled, className: 'Cleric' })
    expect('salva o nível novo (rev +1)', [save2.status, save2.body.build?.rev], [200, latest.rev + 1])
    const reread = (await get('owner', { build: saved.id })).body.build
    expect('o slug do build não mudou com o nome', reread.slug, woydSlug)
    const client2 = await clientCompile(reread.state, reread.id)
    const server2 = await serverSheet(MESA, reread)
    expect('reaplicar: servidor = cliente no nível novo', roundtrip(server2.sheet), roundtrip(client2.sheet))
    const apply2 = await post('owner', { action: 'build-apply', id: reread.id, sheet: client2.sheet, names: NAMES, version: DESC_VERSION, companions: [], rev: reread.rev })
    expect('reaplicar → rascunho no MESMO slug', [apply2.status, apply2.body.draft?.slug], [200, woydSlug])
    expect('enquanto prepara, a ficha da mesa segue a antiga', (await readSheet('owner', woydSlug)).level, 7)
    expect('reaplicar termina', (await finishDraft('owner', woydSlug)).body.state, 'ready')
    const sheet2 = await readSheet('owner', woydSlug)
    expect('a ficha subiu de nível', sheet2.level, 8)
    expect('slug estável (sem ficha do nome novo)', (await db.from('sheets').select('slug').eq('mesa', MESA).like('slug', slugLike)).data.map((r) => r.slug), [woydSlug])
    expect('dono preservado na reaplicação', sheet2.ownerId, users.owner.id)
    expect('versão anterior guardada no histórico', (await get('owner', { sheetVersions: woydSlug })).body.versions?.map((v) => v.level), [7])
    const spentAfter = fieldMap(await stateFields(woydSlug))
    for (const f of ['slots', 'hp', 'token', 'consumed', 'conditions']) expect(`${f} gasto sobrevive à reaplicação`, spentAfter[f], spentBefore[f])
    expect('notas sobrevivem', (await get('owner', { notes: woydSlug })).body.notes?.data, notes)
    const publishedAfter = parseCharacterJson(sheet2.json)
    const keys = preparedKeys(publishedAfter)
    ok('o espaço gasto da Fonte ainda tem chave no retrato novo', keys.includes(fontKey), keys.slice(0, 4).join(' · '))
    expect('o gasto cabe no que existe (Fonte: 5)', publishedAfter.spellCasters[0].perDay[4] >= 2, true)
    const after = combatView(publishedAfter)
    expect('Iniciativa: sobe 1 com o nível (sem atributo novo)', after.initiative - before.initiative, 1)
    expect('Ações: a CD/ataque da Fonte acompanha o nível', [after.casters[0].dc - before.casters[0].dc, after.casters[0].attack - before.casters[0].attack], [1, 1])
    expect('Ações: o conjurador de classe também', [after.casters[1].dc - before.casters[1].dc, after.casters[1].attack - before.casters[1].attack], [1, 1])
    expect('Ações: as mesmas armas, cada ataque +1 com o nível', [after.weapons.map((w) => w.split(':')[0]), after.weapons.map((w, i) => Number(w.split(':')[1]) - Number(before.weapons[i].split(':')[1]))],
        [before.weapons.map((w) => w.split(':')[0]), before.weapons.map(() => 1)])
    expect('duas versões do build guardadas', (await db.from('character_build_versions').select('id').eq('mesa', MESA).eq('build_id', saved.id)).data?.length, 2)

    // Reaplicar igual não republica
    const same = await post('owner', { action: 'build-apply', id: reread.id, sheet: client2.sheet, names: NAMES, version: DESC_VERSION, companions: [], rev: reread.rev })
    expect('reaplicar sem mudar: 409 "igual à ficha publicada"', same.status, 409)
    // Sem o corpo da ficha / lixeira
    expect('apply sem sheet: 400', (await post('owner', { action: 'build-apply', id: reread.id, names: NAMES, version: DESC_VERSION })).status, 400)
    await post('owner', { action: 'build-delete', id: reread.id })
    expect('na lixeira não aplica', (await post('owner', { action: 'build-apply', id: reread.id, sheet: client2.sheet, names: NAMES, version: DESC_VERSION, companions: [] })).body.code, 'trashed')
    await post('owner', { action: 'build-restore', id: reread.id })

    // ---- 2. Isolamento por mesa ------------------------------------------------------------------------------------
    console.log('Isolamento por mesa')
    const stray = []
    for (const table of ['character_builds', 'character_state', 'sheets', 'sheet_drafts', 'character_notes']) {
        const { data } = await db.from(table).select('mesa').like('slug', slugLike).neq('mesa', MESA)
        if (data?.length) stray.push(table)
    }
    expect('nada com slug de teste fora da mesa de teste', stray, [])
    // O dono de teste passa a ser membro também de casa-do-gordo (só a linha dele; sai no finally). Assim o 403 de
    // "não é membro" não esconde o isolamento: o acesso é válido e o que está em arton-1515 não pode aparecer lá.
    const OTHER_MESA = 'casa-do-gordo'
    await db.from('mesa_members').insert({ mesa: OTHER_MESA, user_id: users.owner.id, role: 'player' })
    forgetMember(OTHER_MESA, users.owner.id)
    const asOwnerThere = (query) => call({ token: users.owner.token, query, mesa: OTHER_MESA })
    expect('membro das duas mesas: a outra mesa responde', (await asOwnerThere({ builds: '1' })).status, 200)
    expect('o build de arton-1515 não existe em casa-do-gordo (404)', (await asOwnerThere({ build: saved.id })).status, 404)
    expect('a lista de builds de casa-do-gordo não tem nenhum de teste', (await asOwnerThere({ builds: '1' })).body.builds.filter((b) => b.slug.includes(stamp)), [])
    expect('o estado do slug não aparece em casa-do-gordo', (await asOwnerThere({ char: woydSlug })).body.fields, {})
    expect('a ficha do slug não aparece em casa-do-gordo', (await asOwnerThere({ sheet: woydSlug })).body.sheet, null)
    expect('as notas do slug não aparecem em casa-do-gordo', (await asOwnerThere({ notes: woydSlug })).body.notes, null)
    expect('o dono não grava estado em casa-do-gordo para o slug (a ficha não é de lá)', (await call({ token: users.owner.token, method: 'POST', mesa: OTHER_MESA, body: { char: woydSlug, field: 'hp', data: { current: 1, temp: 0 } } })).status === 200
        ? 'gravou' : 'recusou', 'recusou')
    await db.from('mesa_members').delete().eq('mesa', OTHER_MESA).eq('user_id', users.owner.id)
    forgetMember(OTHER_MESA, users.owner.id)

    // ---- 3. Wizard, Bardo e Thalos: o servidor compila o que o cliente compila ------------------------------------------
    console.log('Conjuradores: servidor = cliente, consumo por origem e assinaturas')
    const classOf = async (name) => (await readList('core/classes')).filter((c) => c.name === name).sort((a, b) => (b.id > a.id ? 1 : -1))[0]
    const saveAndCompare = async (label, state, who = 'owner') => {
        const make = await post(who, { action: 'build-create', name: state.name, state })
        expect(`${label}: build-create`, make.status, 200)
        const b = make.body.build
        buildIds.add(b.id)
        const full = (await get(who, { build: b.id })).body.build
        const c = await clientCompile(full.state, full.id)
        const s = await serverSheet(MESA, full)
        expect(`${label}: retrato do servidor = cliente`, roundtrip(s.sheet), roundtrip(c.sheet))
        ok(`${label}: parseCharacterJson aceita`, parseCharacterJson(s.sheet))
        return { full, build: s.sheet.build, compiled: c.compiled }
    }

    // Bardo (Player Core pp. 95–97): assinatura em magia aprendida no rank 2 vale nos ranks 1 e 2.
    const bardClass = await classOf('Bard')
    const occult = await readList('spells/occult')
    const enfeeble = occult.find((e) => e.name === 'Enfeeble' && e.spell?.rank === 1)
    ok('Bardo e Enfeeble existem no catálogo', bardClass && enfeeble)
    if (bardClass && enfeeble) {
        const bardState = {
            ...emptyBuildState(`Teste Bardo ${stamp}`, version), level: 3, class: { id: bardClass.id, keyAttribute: 'cha' },
            spellcasting: { class: { repertoire: { 2: [enfeeble.id] }, signature: [enfeeble.id] } },
        }
        const bard = await saveAndCompare('Bardo', bardState)
        // Bardo 3 (Player Core pp. 94–97): 3 espaços de 1º rank e 2 de 2º; espontâneo, o repertório guarda a magia no rank aprendido.
        expect('Bardo 3: espaços por rank (1º: 3, 2º: 2)', bard.build.spellCasters[0].perDay.slice(1, 3), [3, 2])
        expect('Bardo: Enfeeble no repertório, no rank 2', bard.build.spellCasters[0].spells.filter((l) => l.list.includes('Enfeeble')).map((l) => l.spellLevel), [2])
        expect('Bardo: assinatura nos ranks permitidos', signatureRanksFor(bard.build, bard.build.spellCasters[0]), [{ name: 'Enfeeble', learnedRank: 2, ranks: [1, 2] }])
        const draftB = await post('owner', { action: 'build-apply', id: bard.full.id, sheet: { success: true, build: bard.build }, names: NAMES, version: DESC_VERSION, companions: [], rev: bard.full.rev })
        expect('Bardo: build-apply', draftB.status, 200)
        expect('Bardo: preparo termina', (await finishDraft('owner', bard.full.slug)).body.state, 'ready')
        const bardSheet = parseCharacterJson((await readSheet('owner', bard.full.slug)).json)
        expect('Bardo publicado: assinatura preservada', signatureRanksFor(bardSheet, bardSheet.spellCasters[0]), [{ name: 'Enfeeble', learnedRank: 2, ranks: [1, 2] }])
        // Recursos espontâneos: um espaço por rank (a chave não leva o nome da magia).
        const key = slotKey(0, bardSheet.spellCasters[0].name, 2)
        await writeField('owner', bard.full.slug, 'slots', { used: { [key]: 1 }, focusUsed: 0 })
        expect('Bardo: consumo por rank gravado', fieldMap(await stateFields(bard.full.slug)).slots, { used: { [key]: 1 }, focusUsed: 0 })
    }

    // Mago (Player Core pp. 194–195): a magia homônima gasta em fontes distintas.
    const wizClass = await classOf('Wizard')
    const features = await readList('core/class-features')
    const school = features.find((e) => e.name === 'School of Battle Magic' && e.curriculum)
    const arcane = await readList('spells/arcane')
    ok('Mago e a escola de Magia de Batalha existem no catálogo', wizClass && school)
    if (wizClass && school) {
        const curriculumId = school.curriculum.find((entry) => entry.rank === 1).spells.map((id) => `spell:${id}`).find((id) => arcane.find((e) => e.id === id)?.spell?.rank === 1)
        const alarm = arcane.find((e) => e.name === 'Alarm')
        ok('Mago: currículo e Alarm existem', curriculumId && alarm)
        const wizState = {
            ...emptyBuildState(`Teste Mago ${stamp}`, version), level: 1, class: { id: wizClass.id, keyAttribute: 'int' },
            choices: { 'class-choice:arcane-school': { id: school.id } },
            spellcasting: { class: { spellbook: [curriculumId, alarm.id], prepared: { 1: [curriculumId, curriculumId] } }, 'class:curriculum': { prepared: { 1: [curriculumId] } } },
        }
        const wiz = await saveAndCompare('Mago', wizState)
        const [common, restricted] = wiz.build.spellCasters
        const name = arcane.find((e) => e.id === curriculumId).name
        expect('Mago: duas cópias comuns + uma do currículo', [common.perDay[1], restricted.perDay[1], common.spells, restricted.spells], [2, 1, [{ spellLevel: 1, list: [name, name] }], [{ spellLevel: 1, list: [name] }]])
        ok('Mago: a mesma magia tem chaves diferentes por fonte', slotKey(0, common.name, 1, name) !== slotKey(1, restricted.name, 1, name))
        // CD/ataque por fonte: o currículo é conjuração do mesmo atributo e rank, então as duas fontes têm a mesma CD.
        const stats = [common, restricted].map((c) => spellcasterStats(wiz.build, c))
        expect('Mago: CD e ataque numéricos nas duas fontes', stats.every((x) => Number.isFinite(x.dc) && Number.isFinite(x.attack)), true)
        expect('Mago: as duas fontes têm a mesma CD (mesmo atributo e rank)', stats[0], stats[1])
        // Sem escola não há currículo: uma fonte só, 2 espaços de 1º rank, e uma magia posta no currículo (inelegível) não vira fonte.
        const plain = await saveAndCompare('Mago sem escola', {
            ...emptyBuildState(`Teste Mago Livre ${stamp}`, version), level: 1, class: { id: wizClass.id, keyAttribute: 'int' },
            spellcasting: { class: { spellbook: [alarm.id], prepared: { 1: [alarm.id, alarm.id] } }, 'class:curriculum': { prepared: { 1: [alarm.id] } } },
        })
        expect('Mago sem escola: uma fonte de 2 espaços e nada no currículo', [plain.build.spellCasters.length, plain.build.spellCasters[0].perDay[1], plain.build.spellCasters[0].spells],
            [1, 2, [{ spellLevel: 1, list: [alarm.name, alarm.name] }]])
        // Com escola, uma magia fora do currículo no espaço do currículo é rejeitada.
        const ineligible = await saveAndCompare('Mago com magia fora do currículo', {
            ...wizState, name: `Teste Mago Fora ${stamp}`,
            spellcasting: { class: { spellbook: [curriculumId, alarm.id], prepared: { 1: [curriculumId, curriculumId] } }, 'class:curriculum': { prepared: { 1: [alarm.id] } } },
        })
        // O app permite escolhas além dos limites e avisa (AGENTS.md, regra 8): a magia fica no espaço, com aviso do currículo.
        const curriculumWarn = (c) => c.warnings.filter((w) => /currículo|curriculum/i.test(w.message ?? String(w))).length
        expect('Mago: magia fora do currículo avisa; a lista válida não', [curriculumWarn(ineligible.compiled) > 0, curriculumWarn(wiz.compiled)], [true, 0])
        expect('Mago: a magia fora do currículo fica visível no espaço (a mesa decide)', ineligible.build.spellCasters[1]?.spells, [{ spellLevel: 1, list: [alarm.name] }])
    }

    // ---- 4. O elenco: os dez personagens antigos entram pela publicação e viram builds ---------------------------------------
    console.log('Elenco antigo: publicação do Pathbuilder → build do Criador → retrato do servidor')
    const known = readJson('./rules-data/parity-known.json')
    const SKILLS = ['acrobatics', 'arcana', 'athletics', 'crafting', 'deception', 'diplomacy', 'intimidation', 'medicine', 'nature', 'occultism', 'performance', 'religion', 'society', 'stealth', 'survival', 'thievery']
    const mods = (ab) => ['str', 'dex', 'con', 'int', 'wis', 'cha'].map((k) => Math.floor((ab[k] - 10) / 2))
    const cast = readdirSync(new URL('../public/characters/', import.meta.url)).filter((f) => f.endsWith('.json')).sort()
    expect('o elenco tem dez personagens', cast.length, 10)
    const castBySlug = {}
    for (const file of cast) {
        const raw = readJson(`../public/characters/${file}`)
        const original = parseCharacterJson(raw)
        const label = original.name
        const sheet = roundtrip(raw)
        sheet.build.name = `Teste ${file.replace(/\d*\.json$/, '')} ${stamp}`
        const slug = buildSlugFromName(sheet.build.name)
        const made = await post('owner', { action: 'draft-create', sheet, names: NAMES, version: DESC_VERSION, companions: [] })
        expect(`${label}: draft-create`, [made.status, made.body.draft?.slug], [200, slug])
        const done = await finishDraft('owner', slug)
        expect(`${label}: preparo termina`, [done.status, done.body.state], [200, 'ready'])
        const row = (await db.from('character_builds').select('id, rev, published_rev, owner_id').eq('mesa', MESA).eq('slug', slug).maybeSingle()).data
        ok(`${label}: a publicação criou o build de mesmo slug`, row)
        if (!row) continue
        buildIds.add(row.id)
        expect(`${label}: build ligado (published_rev = rev) e do mesmo dono`, [row.published_rev, row.owner_id], [row.rev, users.owner.id])
        const full = (await get('owner', { build: row.id })).body.build
        expect(`${label}: o estado do build passa no sanitizador do servidor`, serverSanitize.sanitizeBuildState(roundtrip(full.state)) !== null, true)
        const srv = await serverSheet(MESA, full)
        const cli = await clientCompile(full.state, full.id)
        expect(`${label}: retrato do servidor = cliente`, roundtrip(srv.sheet), roundtrip(cli.sheet))
        const b = srv.sheet.build
        // Importado com a reconciliação: nada abaixo da Ficha antiga (mesmos critérios do check-builder).
        expect(`${label}: modificadores iguais aos da ficha antiga`, mods(b.abilities), mods(original.abilities))
        ok(`${label}: CA não fica abaixo`, b.acTotal.acTotal >= original.acTotal.acTotal)
        expect(`${label}: nenhuma perícia abaixo`, SKILLS.filter((k) => (b.proficiencies[k] ?? 0) < (original.proficiencies[k] ?? 0)), [])
        expect(`${label}: toda arma continua`, original.weapons.filter((w) => !b.weapons.some((x) => x.name === w.name)).map((w) => w.name), [])
        expect(`${label}: nível e classe iguais`, [b.level, b.class], [original.level, original.class])
        // Iniciativa e ações do retrato novo contra a ficha antiga.
        const o = combatView(original)
        const n = combatView(b)
        expect(`${label}: Iniciativa igual à da ficha antiga`, n.initiative, o.initiative)
        const allowedWeapons = Object.keys(known[original.name] ?? {}).filter((k) => k.startsWith('weapon ')).map((k) => k.slice(7))
        expect(`${label}: ataques das armas iguais (fora as conhecidas)`, n.weapons.filter((w) => !allowedWeapons.includes(w.split(':')[0])), o.weapons.filter((w) => !allowedWeapons.includes(w.split(':')[0])))
        const byName = (list) => [...list].sort((x, y) => (x.name < y.name ? -1 : 1))
        const shared = (list, other) => byName(list.filter((c) => other.some((x) => x.name === c.name)))
        expect(`${label}: conjuradores (inclusive de arquétipo) com a mesma CD/ataque do Pathbuilder`, shared(n.casters, o.casters), shared(o.casters, n.casters))
        const published = await readSheet('owner', slug)
        expect(`${label}: a ficha publicada é a do Pathbuilder (compatível)`, mechanical(published.json.build).level, original.level)
        castBySlug[original.name] = { slug, id: row.id }
    }

    // Thalos: assinatura ausente (catálogo histórico) vs lista vazia (nenhuma).
    const thalos = castBySlug['Thalos Alba']
    ok('Thalos foi publicado no elenco', thalos)
    if (thalos) {
        console.log('Thalos: assinatura ausente × lista vazia, reaplicada pelo Criador')
        const full = (await get('owner', { build: thalos.id })).body.build
        expect('Thalos importado: assinatura ausente', full.state.spellcasting?.class?.signature, undefined)
        const legacyBuild = (await serverSheet(MESA, full)).sheet.build
        // O catálogo histórico casa pelo nome "thalos…": o teste renomeia a ficha, então confere que o retrato NÃO declara
        // assinaturas (é o que deixa o catálogo valer para o Thalos de verdade) e o caso do nome real fica no check-builder-publication.
        expect('Thalos: assinatura ausente não declara lista no retrato', legacyBuild.covil?.spellcasting?.[0]?.signatures, undefined)
        const emptied = { ...full.state, spellcasting: { ...full.state.spellcasting, class: { ...full.state.spellcasting.class, signature: [] } } }
        const sv = await post('owner', { action: 'build-save', id: full.id, rev: full.rev, state: emptied, className: full.className })
        expect('Thalos: salva lista vazia', sv.status, 200)
        const reread2 = (await get('owner', { build: full.id })).body.build
        expect('Thalos: a lista vazia sobrevive ao salvar/ler', reread2.state.spellcasting.class.signature, [])
        const sheetT = (await serverSheet(MESA, reread2)).sheet
        expect('Thalos: lista vazia declarada no retrato', sheetT.build.covil?.spellcasting?.[0]?.signatures, [])
        expect('Thalos: sem assinaturas no retrato', signatureRanksFor(sheetT.build, sheetT.build.spellCasters[0]), [])
        const ap = await post('owner', { action: 'build-apply', id: full.id, sheet: sheetT, names: NAMES, version: DESC_VERSION, companions: [], rev: reread2.rev })
        expect('Thalos: aplicar pelo Criador', ap.status, 200)
        expect('Thalos: o preparo termina', (await finishDraft('owner', thalos.slug)).body.state, 'ready')
        const pubT = parseCharacterJson((await readSheet('owner', thalos.slug)).json)
        expect('Thalos publicado pelo Criador: nenhuma assinatura', signatureRanksFor(pubT, pubT.spellCasters[0]), [])
        expect('Thalos: o slug segue o do Pathbuilder', (await db.from('sheets').select('slug').eq('mesa', MESA).eq('slug', thalos.slug)).data?.length, 1)
    }

    // ---- 5. Importação Pathbuilder de uma ficha que já tem build (reimportar) ----------------------------------------
    console.log('Importação Pathbuilder sobre ficha já ligada ao Criador')
    const loki = castBySlug.Loki
    ok('Loki foi publicado no elenco', loki)
    if (loki) {
        const before = await buildRow(loki.id)
        const raw = readJson('../public/characters/loki7.json')
        raw.build.name = `Teste loki ${stamp}`
        raw.build.age = 'idade nova'
        const made = await post('owner', { action: 'draft-create', sheet: raw, names: NAMES, version: DESC_VERSION, companions: [] })
        expect('reimportar: draft-create', [made.status, made.body.draft?.slug], [200, loki.slug])
        expect('reimportar: o preparo termina', (await finishDraft('owner', loki.slug)).body.state, 'ready')
        const after2 = await buildRow(loki.id)
        expect('reimportar: o mesmo build é atualizado (sem duplicar)', (await db.from('character_builds').select('id').eq('mesa', MESA).eq('slug', loki.slug)).data?.length, 1)
        expect('reimportar: o rev avança e fica publicado', [after2.rev > before.rev, after2.published_rev], [true, after2.rev])
        expect('reimportar: o campo alterado (idade) chegou ao build', [before.state?.details?.age !== 'idade nova', after2.state?.details?.age], [true, 'idade nova'])
    }

    // O GM aplica por cima da ficha de outra pessoa; outro jogador não.
    console.log('Permissões da publicação')
    const mira = castBySlug['Miranda Stormblade']
    ok('Miranda foi publicada no elenco', mira)
    if (mira) {
        const full = (await get('gm', { build: mira.id })).body.build
        const stateGm = { ...full.state, details: { ...(full.state.details ?? {}), age: 'GM' } }
        const sv = await post('gm', { action: 'build-save', id: full.id, rev: full.rev, state: stateGm, className: full.className })
        expect('GM salva build alheio', sv.status, 200)
        const savedGm = (await get('gm', { build: full.id })).body.build // o que o servidor guardou (sanitizado)
        const sheet = (await clientCompile(savedGm.state, full.id)).sheet
        const body = { action: 'build-apply', id: full.id, sheet, names: NAMES, version: DESC_VERSION, companions: [], rev: savedGm.rev }
        expect('outro jogador não aplica por cima (403)', (await post('other', body)).status, 403)
        const gmApply = await post('gm', body)
        expect('GM aplica por cima da ficha do dono (200)', [gmApply.status, gmApply.body.draft?.slug], [200, mira.slug])
        expect('GM conduz o preparo até o fim', (await finishDraft('gm', mira.slug)).body.state, 'ready')
        const pub = await readSheet('owner', mira.slug)
        expect('a ficha segue sendo do dono, com a mudança do GM', [pub.ownerId, pub.json.build.age], [users.owner.id, 'GM'])
    }
} catch (error) {
    failures += 1
    console.error('Erro inesperado:', error)
} finally {
    let left = []
    try {
        await cleanup()
        left = await residue()
    } catch (error) {
        failures += 1
        console.error('Erro na limpeza:', error)
    }
    if (left.length) {
        failures += 1
        console.log(`  FAIL resíduo no banco: ${left.join(', ')}`)
    } else {
        pass('limpeza: nenhum resíduo (builds, fichas, estado, notas, rascunhos, eventos, membros)')
    }
}

console.log(failures ? `\n${failures} falha(s) em ${checks + failures} verificações.` : `\nTudo certo: ${checks} verificações da cadeia pelo servidor.`)
process.exit(failures ? 1 : 0)
