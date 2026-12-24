// Combate com CONTAS REAIS: um mestre e dois jogadores, cada um com o próprio token, contra o banco de verdade.
//
//   node --env-file=.env scripts/check-combat-live.mjs [--hold <arquivo> [--old]]
//
// Usa a mesa `arton-1515` com slugs `teste-live-*` e APAGA tudo no fim, mesmo se uma checagem falhar.
// `--hold`: grava os acessos no arquivo e mantém os dados de pé até ele sumir (ou 10 min), para conferir no navegador.

import { existsSync, rmSync, writeFileSync } from 'node:fs'
import { createClient } from '@supabase/supabase-js'
import './test-login.mjs'

const { supabase, isSupabaseConfigured } = await import('../api/_lib/supabase.js')
const { routeState } = await import('../api/_lib/state-router.js')
const { forgetMember } = await import('../api/_lib/access.js')

const publishable = process.env.VITE_SUPABASE_PUBLISHABLE_KEY
if (!isSupabaseConfigured() || !publishable) {
    console.error('Faltam SUPABASE_URL / SUPABASE_SECRET_KEY / VITE_SUPABASE_PUBLISHABLE_KEY: rode com --env-file=.env.')
    process.exit(2)
}
const MESA = 'arton-1515'
const db = supabase()
const stamp = Date.now().toString(36)
const password = `Tmp-${stamp}-${Math.random().toString(36).slice(2)}`
const users = {}
const slugs = { a: `teste-live-a-${stamp}`, b: `teste-live-b-${stamp}` }
const keys = []
let mapId
let failures = 0
const holdFile = process.argv.includes('--hold') ? process.argv[process.argv.indexOf('--hold') + 1] : null

function expect(name, got, want) {
    const [g, w] = [JSON.stringify(got), JSON.stringify(want)]
    if (g === w) return console.log(`  ok   ${name}`)
    failures += 1
    console.log(`  FAIL ${name}: esperava ${w}, veio ${g}`)
}
/** Escrita da limpeza e da montagem: erro do banco nunca passa calado. */
async function must(query) {
    const { data, error } = await query
    if (error) throw new Error(error.message)
    return data
}
const call = (who, method, input) => routeState({
    req: { headers: { authorization: `Bearer ${users[who].token}` } }, method,
    query: { mesa: MESA, ...(method === 'GET' ? input : {}) }, body: method === 'POST' ? input : {},
})
const post = (who, body) => call(who, 'POST', body)
const saves = async (who, query) => (await call(who, 'GET', { combatSaves: '', ...query })).body.saves ?? []

async function makeUser(name, role) {
    const username = `teste-live-${name}-${stamp}`
    const created = await db.auth.admin.createUser({ email: `${username}@covil.local`, password, email_confirm: true, user_metadata: { username, name: `Teste ${name}`, language: 'pt' } })
    if (created.error) throw created.error
    users[name] = { id: created.data.user.id, username }
    const client = createClient(process.env.SUPABASE_URL, publishable, { auth: { persistSession: false, autoRefreshToken: false } })
    const { data, error } = await client.auth.signInWithPassword({ email: `${username}@covil.local`, password })
    if (error) throw error
    users[name].token = data.session.access_token
    await must(db.from('mesa_members').insert({ mesa: MESA, user_id: users[name].id, role }))
    forgetMember(MESA, users[name].id)
}

async function cleanup() {
    const ids = Object.values(users).map((u) => u.id)
    const mine = Object.values(slugs)
    const steps = [
        async () => {
            const rolls = await must(db.from('rolls').select('id').eq('mesa', MESA).in('slug', mine))
            keys.push(...rolls.map((r) => r.id))
        },
        ...['combat_applications', 'combat_blocks', 'combat_monster_saves'].map((table) => async () => {
            for (const key of new Set(keys)) await must(db.from(table).delete().eq('mesa', MESA).like('key', `%${key}%`))
        }),
        () => mapId && must(db.from('combat_applications').delete().eq('mesa', MESA).eq('map_key', mapId)),
        () => must(db.from('combat_monster_saves').delete().eq('mesa', MESA).in('defender_slug', mine)),
        () => must(db.from('combat_blocks').delete().eq('mesa', MESA).in('defender_slug', mine)),
        () => must(db.from('rolls').delete().eq('mesa', MESA).in('slug', mine)),
        () => ids.length && must(db.from('rolls').delete().eq('mesa', MESA).in('id', [...new Set(keys), 'nenhuma'])),
        () => mapId && must(db.from('encounters').delete().eq('mesa', MESA).eq('map_key', mapId)),
        () => mapId && must(db.from('maps').delete().eq('mesa', MESA).eq('id', mapId)),
        () => mapId && must(db.from('mesa_events').delete().eq('mesa', MESA).eq('data->>map', mapId)),
        () => must(db.from('mesa_events').delete().eq('mesa', MESA).in('data->>slug', mine)),
        () => ids.length && must(db.from('mesa_events').delete().eq('mesa', MESA).in('data->>user', ids)),
        ...['character_state', 'sheet_versions', 'sheets'].map((table) => () => must(db.from(table).delete().eq('mesa', MESA).in('slug', mine))),
        ...ids.map((id) => async () => { const { error } = await db.auth.admin.deleteUser(id); if (error) throw error }),
    ]
    for (const step of steps) {
        try { await step() } catch (e) { failures += 1; console.log('  FAIL limpeza:', e.message) }
    }
    // Nada pode sobrar.
    const left = await Promise.all([
        ...['rolls', 'character_state', 'sheets'].map((t) => db.from(t).select('*', { count: 'exact', head: true }).eq('mesa', MESA).like('slug', `teste-live-%${stamp}`)),
        db.from('mesa_members').select('*', { count: 'exact', head: true }).eq('mesa', MESA).in('user_id', ids.length ? ids : [crypto.randomUUID()]),
        ...(mapId ? ['encounters', 'combat_applications', 'combat_actions'].map((t) => db.from(t).select('*', { count: 'exact', head: true }).eq('mesa', MESA).eq('map_key', mapId)) : []),
    ])
    expect('nada de teste sobrou no banco', left.map((r) => r.error?.message ?? r.count), left.map(() => 0))
}

const combatId = crypto.randomUUID()
const base = { initiative: 10, level: 1, ac: 15, delayed: false, defeated: false, durations: {}, resistances: {}, weaknesses: {}, immunities: [], defenseNotes: [], saves: { fortitude: 5, reflex: 5, will: 5 } }
const combatants = [
    { ...base, id: 'pa', kind: 'pc', slug: slugs.a, name: 'Teste Ana', baseMaxHp: 15, saveFeatures: [] },
    { ...base, id: 'pb', kind: 'pc', slug: slugs.b, name: 'Teste Bia', baseMaxHp: 15, saveFeatures: [] },
    { ...base, id: 'ogro', kind: 'npc', name: 'Teste Ogro', aonName: 'Fire Giant', maxHp: 60, current: 40, temp: 0, conditions: {}, traits: ['Giant'], saveUpgrades: [{ name: 'Evasion', save: 'reflex', flags: 's' }] },
    { ...base, id: 'zumbi', kind: 'npc', name: 'Teste Zumbi', maxHp: 50, current: 50, temp: 0, conditions: {}, traits: ['Undead'] },
    { ...base, id: 'gigante', kind: 'npc', name: 'Teste Gigante', maxHp: 300, current: 300, temp: 0, conditions: {}, traits: ['Giant'], saves: { fortitude: -50, reflex: 5, will: 5 } },
]
let n = 0
const roll = (extra, targeting) => {
    const id = `teste-live-${stamp}-${(n += 1)}`
    keys.push(id)
    return { id, slug: slugs.a, color: '#336699', by: 'Teste Ana', title: 'Teste', ...extra, targeting: { combatId, ...targeting } }
}
const part = (total) => ({ label: 'x', total, flat: total, dice: [] })
const area = (totals) => ({ damage: { basic: true, total: totals.reduce((a, b) => a + b, 0), parts: totals.map(part) } })

try {
    await makeUser('gm', 'gm')
    await makeUser('a', 'player')
    await makeUser('b', 'player')
    for (const who of ['a', 'b']) {
        await must(db.from('sheets').insert({ mesa: MESA, slug: slugs[who], owner_id: users[who].id, name: `Teste Live ${who.toUpperCase()} ${stamp}`, class_name: 'Wizard', level: 1, published_at: Date.now(),
            json: { success: true, build: { name: `Teste Live ${who.toUpperCase()} ${stamp}`, class: 'Wizard', level: 1, ancestry: 'Human', keyability: 'int',
                abilities: { str: 10, dex: 14, con: 12, int: 18, wis: 12, cha: 10 }, attributes: { ancestryhp: 8, classhp: 6, bonushp: 0, bonushpPerLevel: 0, speed: 25 },
                proficiencies: { classDC: 2, perception: 2, fortitude: 2, reflex: 2, will: 4, castingArcane: 2, castingDivine: 2 },
                spellCasters: [{ name: 'Cleric', magicTradition: 'divine', spellcastingType: 'spontaneous', ability: 'wis', proficiency: 2, focusPoints: 0,
                    innate: false, perDay: [5, 3, 0, 0, 0, 0, 0, 0, 0, 0, 1], spells: [{ spellLevel: 1, list: ['Heal'] }, { spellLevel: 10, list: ['Falling Stars'] }], prepared: [], blendedSpells: [] }] } } }))
    }
    const made = await post('gm', { action: 'map-create', name: `Teste live ${stamp}` })
    mapId = made.body.map?.id
    if (!mapId) throw new Error('mapa de teste não criado')
    await post('gm', { action: 'map-visibility', id: mapId, private: false })
    // Os blocos de decisão do mestre valem com "Resolver sozinho" desligado (`manual`); o último liga e confere o servidor.
    // `--old`: combate começado antes de existir o `combatId`; a Iniciativa do mestre tem de dar um a ele.
    const state = { version: 1, ...(process.argv.includes('--old') ? {} : { combatId }), round: 2, activeId: 'pa', combatants, ...(holdFile ? {} : { manual: true }) }
    expect('mestre monta o encontro', (await post('gm', { action: 'encounter-save', map: mapId, state })).status, 200)

    if (!holdFile) {
        console.log('Números dos monstros')
        const enc = async (who) => (await call(who, 'GET', { encounter: mapId })).body.encounter.state.combatants
        const ogre = (await enc('a')).find((c) => c.id === 'ogro')
        expect('jogador recebe só o que é público', ogre, { id: 'ogro', name: 'Teste Ogro', kind: 'npc', initiative: 10, delayed: false, defeated: false, current: 8, maxHp: 12, hidden: true })
        expect('personagem vai inteiro', (await enc('a')).find((c) => c.id === 'pa').ac, 15)
        expect('mestre recebe tudo', (await enc('gm')).find((c) => c.id === 'ogro').maxHp, 60)
        const copy = { version: 1, combatId, round: 2, activeId: 'pa', combatants: await enc('a') }
        expect('cópia de jogador não é gravada nem pelo mestre', (await post('gm', { action: 'encounter-save', map: mapId, state: copy })).status, 400)

        const heard = { gm: [], a: [] }
        const joined = {}
        const clients = []
        const listen = async (who, topic) => {
            const client = createClient(process.env.SUPABASE_URL, publishable, { auth: { persistSession: false, autoRefreshToken: false } })
            clients.push(client)
            await client.realtime.setAuth(users[who].token)
            await new Promise((done) => {
                const channel = client.channel(`mesa:${MESA}:${topic}`, { config: { private: true } })
                for (const event of ['field', 'wound']) channel.on('broadcast', { event }, ({ payload }) => heard[who].push([event, payload.field, payload.value]))
                channel.subscribe((status) => { joined[`${who} ${topic.split(':')[0]}`] = status; if (status !== 'CLOSED') done() })
                setTimeout(done, 8000)
            })
        }
        await Promise.all([listen('gm', `map:${mapId}`), listen('gm', `gm:map:${mapId}`), listen('a', `map:${mapId}`), listen('a', `gm:map:${mapId}`)])
        expect('mestre entra nos dois canais', [joined['gm map'], joined['gm gm']], ['SUBSCRIBED', 'SUBSCRIBED'])
        expect('jogador entra só no da mesa', [joined['a map'], joined['a gm'] === 'SUBSCRIBED'], ['SUBSCRIBED', false])
        const sync = await post('gm', { action: 'map-sync', id: mapId, turn: null, hp: { ogro: { current: 40, max: 60, temp: 3 }, amigo: { current: 9, max: 20, temp: 0 } },
            tokens: [{ id: 'ogro', kind: 'npc', name: 'Teste Ogro', size: 1 }, { id: 'amigo', kind: 'npc', name: 'Teste Amigo', size: 1, companionOf: slugs.a }] })
        expect('mestre põe os tokens', sync.status, 200)
        await post('gm', { action: 'map-write', id: mapId, fields: { 'hp:ogro': { current: 7, max: 60, temp: 0 } } })
        const hpOf = async (who) => { const { hp } = (await call(who, 'GET', { map: mapId, gm: '1' })).body.map; return [hp.ogro, hp.amigo].map((h) => [h.current, h.max]) }
        expect('mapa do jogador: monstro em doze avos, companheiro inteiro (mesmo pedindo gm=1)', await hpOf('a'), [[2, 12], [9, 20]])
        expect('mapa do mestre: tudo', await hpOf('gm'), [[7, 60], [9, 20]])
        await new Promise((r) => setTimeout(r, 2500))
        const hps = (who) => heard[who].filter(([, f]) => f === 'hp:ogro').map(([e, , v]) => [e, v.current, v.max])
        expect('tempo real: jogador só ouve os doze avos', [...new Set(hps('a').map((h) => h[0] + h[2]))], ['wound12'])
        expect('tempo real: mestre ouve o PV', hps('gm').some(([e, c, m]) => e === 'field' && c === 7 && m === 60), true)
        await post('gm', { action: 'map-visibility', id: mapId, private: true })
        const before = heard.a.length
        await post('gm', { action: 'map-write', id: mapId, fields: { 'pos:ogro': { x: 3, y: 3 } } })
        await new Promise((r) => setTimeout(r, 1500))
        expect('mapa privado: jogador não ouve nada', heard.a.length, before)
        expect('mapa privado: mestre ouve', heard.gm.some(([, f]) => f === 'pos:ogro'), true)
        await post('gm', { action: 'map-visibility', id: mapId, private: false })
        await Promise.all(clients.map((c) => c.removeAllChannels()))

        console.log('Dano de vários tipos com salvaguarda')
        const mixed = roll(area([9, 6]), { ids: ['pa', 'pb', 'ogro'], save: 'reflex', dc: 20, types: ['bludgeoning', 'fire'] })
        expect('jogador rola', (await post('a', { action: 'roll-add', roll: mixed })).status, 200)
        expect('cada jogador recebe só o seu pedido', [await saves('a', { combatSaves: slugs.a }), await saves('b', { combatSaves: slugs.b })].map((l) => l.filter((s) => s.roll_id === mixed.id).map((s) => s.target_id)), [['pa'], ['pb']])
        expect('jogador não lê a ficha alheia', (await saves('a', { combatSaves: slugs.b })).length, 0)
        expect('outro jogador não responde por ela', (await post('b', { action: 'combat-save-answer', rollId: mixed.id, targetId: 'pa', bonus: 5 })).status, 409)
        const first = await post('a', { action: 'combat-save-answer', rollId: mixed.id, targetId: 'pa', bonus: 5 })
        expect('a dona responde', first.body.response?.bonus, 5)
        expect('segunda resposta não troca a primeira', (await post('a', { action: 'combat-save-answer', rollId: mixed.id, targetId: 'pa', bonus: 9 })).body.response, first.body.response)

        console.log('Rerrolagem')
        expect('outro jogador não rerrola', (await post('b', { action: 'combat-save-answer', rollId: mixed.id, targetId: 'pa', bonus: 5, reroll: true })).status, 409)
        const again = await post('a', { action: 'combat-save-answer', rollId: mixed.id, targetId: 'pa', bonus: 5, reroll: true })
        expect('a dona rerrola e o anterior fica guardado', again.body.response?.was, first.body.response)
        expect('só uma vez', (await post('a', { action: 'combat-save-answer', rollId: mixed.id, targetId: 'pa', bonus: 5, reroll: true })).status, 409)
        expect('mestre assume a outra', (await post('gm', { action: 'combat-save-answer', rollId: mixed.id, targetId: 'pb', bonus: 3 })).status, 200)
        expect('mestre vê as duas', (await saves('gm', { rollId: mixed.id })).map((s) => s.target_id), ['pa', 'pb'])
        expect('jogador não vê o grupo', (await call('a', 'GET', { combatSaves: '', rollId: mixed.id })).status, 403)

        console.log('Aplicação e desfazer')
        const hit = [{ kind: 'npc', id: 'ogro', before: { current: 40, temp: 0 }, after: { current: 25, temp: 0 } }, { kind: 'pc', slug: slugs.a, field: 'hp', before: null, after: { current: 8, temp: 0 }, restore: { current: 15, temp: 0 } }]
        expect('jogador não aplica', (await post('a', { action: 'combat-apply', key: mixed.id, map: mapId, changes: hit })).status, 403)
        expect('mestre aplica', (await post('gm', { action: 'combat-apply', key: mixed.id, map: mapId, changes: hit })).body.result?.status, 'applied')
        expect('segundo toque não repete', (await post('gm', { action: 'combat-apply', key: mixed.id, map: mapId, changes: hit })).body.result?.status, 'duplicate')
        expect('aplicada, não se rerrola', (await post('b', { action: 'combat-save-answer', rollId: mixed.id, targetId: 'pb', bonus: 5, reroll: true })).status, 409)
        await post('gm', { action: 'combat-result', key: mixed.id, targets: [{ id: 'pa', degree: 'fail', damage: 15 }, { id: 'ogro', degree: 'critSuccess', damage: 0 }] })
        const seen = async (id) => (await call('b', 'GET', { combatResults: '1' })).body.results?.find((r) => r.roll === id)
        expect('a mesa vê o resultado sem números do monstro', (await seen(mixed.id))?.public[mixed.id], [{ name: 'Teste Ana', damage: 15, degree: 'fail' }, { name: 'Teste Ogro', damage: 0, degree: 'critSuccess' }])
        expect('mestre desfaz', (await post('gm', { action: 'combat-undo', key: mixed.id })).body.result?.status, 'applied')
        expect('os PV nunca gravados voltam cheios', (await must(db.from('character_state').select('data').eq('mesa', MESA).eq('slug', slugs.a).eq('field', 'hp').single())).data, { temp: 0, current: 15 })
        expect('resultado fica como desfeito', (await seen(mixed.id))?.phase, 'undone')

        console.log('Cadeia, um salto por vez')
        const chain = roll(area([12]), { ids: ['pa', 'pb', 'ogro'], save: 'reflex', dc: 20, chain: true, types: ['electricity'] })
        await post('b', { action: 'roll-add', roll: { ...chain, slug: slugs.a } })
        const chained = (await post('a', { action: 'roll-add', roll: chain })).status
        expect('dona rola a cadeia', chained, 200)
        const asks = async (who) => (await saves(who, { combatSaves: slugs[who] })).filter((s) => s.roll_id === chain.id && !s.response).length
        expect('só o primeiro salto é pedido', [await asks('a'), await asks('b')], [1, 0])
        await must(db.from('combat_targets').update({ response: { die: 10, bonus: 5 } }).eq('mesa', MESA).eq('roll_id', chain.id).eq('target_id', 'pa'))
        expect('respondido sem crítico, passa ao segundo', await asks('b'), 1)
        await must(db.from('combat_targets').update({ response: { die: 20, bonus: 15 } }).eq('mesa', MESA).eq('roll_id', chain.id).eq('target_id', 'pa'))
        expect('sucesso crítico encerra', await asks('b'), 0)

        console.log('Salvaguarda contra monstro')
        const key = `teste-live-${stamp}-m`
        keys.push(key)
        const ask = { action: 'combat-save-request', key, title: 'Teste Ogro · Sopro', save: 'fortitude', dc: 27, targets: [{ id: 'pa', slug: slugs.a }, { id: 'pb', slug: slugs.b }] }
        expect('jogador não pede', (await post('a', ask)).status, 403)
        expect('mestre pede aos dois', (await post('gm', ask)).body.requested, 2)
        const mine = (await saves('a', { combatSaves: slugs.a })).find((s) => s.roll_id === key)
        expect('a CD da salvaguarda pedida chega ao jogador', mine?.dc, 27)
        expect('jogador responde', (await post('a', { action: 'combat-save-answer', rollId: key, targetId: 'pa', bonus: 5 })).status, 200)
        expect('e pode rerrolar', !!(await post('a', { action: 'combat-save-answer', rollId: key, targetId: 'pa', bonus: 5, reroll: true })).body.response?.was, true)
        expect('mestre recebe com a CD', (await saves('gm', { rollId: key })).map((s) => [s.target_id, s.dc, !!s.response]), [['pa', 27, true], ['pb', 27, false]])
        await post('gm', { action: 'combat-save-request', key, targets: [] })
        expect('fechar a prévia retira o pedido', (await saves('b', { combatSaves: slugs.b })).filter((s) => s.roll_id === key).length, 0)

        console.log('Cura por alvo e cobertura')
        const heal = roll({ damage: { total: 14, parts: [part(14)] } }, { ids: ['pb', 'zumbi'], save: 'fortitude', dc: 20, heal: { heal: 14, damage: 14, type: 'vitality' } })
        expect('jogador cura', (await post('a', { action: 'roll-add', roll: heal })).status, 200)
        expect('ninguém é obrigado a rolar para ser curado', (await saves('b', { combatSaves: slugs.b })).filter((s) => s.roll_id === heal.id).length, 0)
        const pending = async () => (await call('gm', 'GET', { combatPending: combatId })).body.pending ?? []
        expect('os dois ramos chegam ao mestre', (await pending()).find((r) => r.id === heal.id)?.targeting.heal, { heal: 14, type: 'vitality', damage: 14 })
        expect('mestre aplica a cura', (await post('gm', { action: 'combat-apply', key: heal.id, map: mapId, changes: [{ kind: 'npc', id: 'zumbi', before: { current: 50, temp: 0 }, after: { current: 36, temp: 0 } }] })).body.result?.status, 'applied')
        await post('gm', { action: 'combat-result', key: heal.id, targets: [{ id: 'pb', damage: 0, healed: 14 }, { id: 'zumbi', degree: 'fail', damage: 14 }] })
        expect('a mesa vê quem foi curado', (await seen(heal.id))?.public[heal.id][0], { name: 'Teste Bia', damage: 0, healed: 14 })
        expect('aplicada sai das pendências', (await pending()).some((r) => r.id === heal.id), false)
        const shot = roll({ check: { d20: 10, mod: 7, total: 17, parts: [] }, damage: { total: 5, parts: [part(5)], crit: { total: 10, note: '' } } }, { ids: ['ogro'], covers: [2], offGuard: [true], types: ['piercing'] })
        await post('a', { action: 'roll-add', roll: shot })
        expect('cobertura chega ao mestre', (await pending()).find((r) => r.id === shot.id)?.targeting.covers, [2])
        expect('desprevenido contra o ataque chega ao mestre', (await pending()).find((r) => r.id === shot.id)?.targeting.offGuard, [true])

        console.log('Resolvida no servidor, sem a tela do mestre')
        const row = () => must(db.from('encounters').select('state').eq('mesa', MESA).eq('map_key', mapId).single())
        const { manual: _off, ...auto } = (await row()).state
        await must(db.from('encounters').update({ state: { ...auto, combatants } }).eq('mesa', MESA).eq('map_key', mapId))
        const ogreHp = async () => (await row()).state.combatants.find((c) => c.id === 'ogro').current
        const swing = (d20, mod) => roll({ check: { d20, mod, total: d20 + mod, parts: [] }, damage: { total: 5, parts: [part(5)], crit: { total: 11, note: '' } } }, { ids: ['ogro'], types: ['piercing'] })
        const verdictOf = async (r) => (await post('a', { action: 'roll-add', roll: r })).body.roll.verdict
        const strikes = [swing(5, 5), swing(10, 7), swing(20, 7)]
        expect('erro, acerto e crítico', [await verdictOf(strikes[0]), await verdictOf(strikes[1]), await verdictOf(strikes[2])].map((v) => [v.auto, v.lines[0].degree, v.lines[0].damage]), [[true, 'fail', 0], [true, 'success', 5], [true, 'critSuccess', 11]])
        expect('PV caíram no banco', await ogreHp(), 24)
        expect('mesma rolagem não aplica de novo', [(await post('a', { action: 'roll-add', roll: strikes[1] })).status < 500, await ogreHp()], [true, 24])
        expect('nada fica pendente', (await pending()).filter((r) => strikes.some((x) => x.id === r.id)).length, 0)
        const forged = swing(2, 5)
        expect('veredito forjado é ignorado', (await verdictOf({ ...forged, verdict: { kind: 'attack', auto: true, lines: [{ name: 'Teste Ogro', degree: 'critSuccess', damage: 999 }] } })).lines[0].degree, 'fail')
        const burst = roll(area([8]), { ids: ['ogro', 'pb'], save: 'fortitude', dc: 200, types: ['fire'] })
        const burned = await verdictOf(burst)
        expect('área: todos rolam e levam o dano', burned.lines.map((l) => [l.name, l.degree, l.damage]), [['Teste Ogro', 'critFail', 16], ['Teste Bia', 'critFail', 16]])
        expect('PV da personagem no banco', (await must(db.from('character_state').select('data').eq('mesa', MESA).eq('slug', slugs.b).eq('field', 'hp').single())).data.current, 0)
        expect('ninguém é chamado a rolar de novo', (await saves('b', { combatSaves: slugs.b })).filter((x) => x.roll_id === burst.id && !x.response).length, 0)
        expect('mestre desfaz a área', (await post('gm', { action: 'combat-undo', key: burst.id })).body.result?.status, 'applied')
        expect('PV do monstro voltam', await ogreHp(), 24)
        // Persistente do crítico: na mesma transação do dano, no monstro e na personagem, e sai no desfazer.
        const ogrePersistent = async () => ((await row()).state.combatants.find((c) => c.id === 'ogro').persistent ?? []).map((p) => `${p.formula} ${p.type}`)
        const biaPersistent = async () => (await must(db.from('character_state').select('data').eq('mesa', MESA).eq('slug', slugs.b).eq('field', 'persistent').maybeSingle()))?.data?.map((p) => `${p.formula} ${p.type}`)
        const blaze = (target) => { const r = swing(20, 7); r.damage.crit.persistent = [{ formula: '1d10', type: 'fire', source: 'Flaming' }]; r.targeting.ids = [target]; return r }
        const [onOgre, onBia] = [blaze('ogro'), blaze('pb')]
        expect('crítico com Flaming', [(await verdictOf(onOgre)).lines[0].degree, (await verdictOf(onBia)).lines[0].degree], ['critSuccess', 'critSuccess'])
        expect('persistente nos dois alvos', [await ogrePersistent(), await biaPersistent()], [['1d10 fire'], ['1d10 fire']])
        for (const r of [onBia, onOgre]) expect('mestre desfaz o crítico', (await post('gm', { action: 'combat-undo', key: r.id })).body.result?.status, 'applied')
        expect('o persistente sai com o dano', [await ogrePersistent(), await biaPersistent(), await ogreHp()], [[], [], 24])
        const reviewed = { kind: 'npc', id: 'ogro', before: { persistent: [] }, after: { persistent: [{ id: 'x', formula: '1d6', type: 'bleed', dc: 15, checkDue: false }] } }
        keys.push(`${onOgre.id}r`)
        expect('persistente que não é lista é recusado', (await post('gm', { action: 'combat-apply', key: `${onOgre.id}r`, map: mapId, changes: [{ ...reviewed, after: { persistent: {} } }] })).body.result?.status, 'invalid')
        expect('mestre aplica pela revisão', (await post('gm', { action: 'combat-apply', key: `${onOgre.id}r`, map: mapId, changes: [reviewed] })).body.result?.status, 'applied')
        expect('e fica no monstro', await ogrePersistent(), ['1d6 bleed'])
        // Heal em quem está Morrendo: PV e condições na mesma transação, e o desfazer devolve os dois.
        const slice = async (field) => (await must(db.from('character_state').select('data').eq('mesa', MESA).eq('slug', slugs.b).eq('field', field).maybeSingle()))?.data
        await must(db.from('character_state').upsert([{ mesa: MESA, slug: slugs.b, field: 'hp', data: { current: 0, temp: 0 }, updated_at: Date.now() }, { mesa: MESA, slug: slugs.b, field: 'conditions', data: { dying: 1 }, updated_at: Date.now() }]))
        const mend = roll({ damage: { total: 9, parts: [part(9)] } }, { ids: ['pb'], save: 'fortitude', dc: 20, heal: { heal: 9, damage: 9, type: 'vitality' } })
        const mended = await verdictOf(mend)
        expect('Heal se aplica sozinho', [mended?.kind, mended?.auto, mended?.lines[0].healed], ['heal', true, 9])
        expect('acorda com Ferido 1', [(await slice('hp')).current, await slice('conditions')], [9, { wounded: 1 }])
        expect('mestre desfaz a cura', (await post('gm', { action: 'combat-undo', key: mend.id })).body.result?.status, 'applied')
        expect('volta a Morrendo', [(await slice('hp')).current, await slice('conditions')], [0, { dying: 1 }])
        // Dois ao mesmo tempo: o segundo relê e soma, nenhum se perde.
        await Promise.all([swing(10, 7), swing(11, 7), swing(12, 6)].map(verdictOf))
        expect('três golpes simultâneos somam', await ogreHp(), 9)
        const ray = d20 => ({
            check: { d20, mod: 7, total: d20 + 7, parts: [] },
            damage: { total: 15, parts: [{ label: '4d6 fire', flat: 0, total: 15, dice: [3, 4, 3, 5].map(value => ({ faces: 6, value })) }], crit: { total: 30, note: '×2' } },
        })
        const solo = roll({ title: 'Blazing Bolt', ...ray(10) }, { ids: ['zumbi'], types: ['fire'] })
        expect('Blazing Bolt de duas ações em um alvo', (await verdictOf(solo)).lines.map(l => [l.name, l.degree, l.damage]), [['Teste Zumbi', 'success', 15]])
        const pair = roll({ title: 'Blazing Bolt', rays: [ray(10), ray(5)] }, { ids: ['zumbi', 'ogro'], shots: ['zumbi', 'ogro'], types: ['fire'] })
        expect('Blazing Bolt com dois alvos', (await verdictOf(pair)).lines.map(l => [l.name, l.degree, l.damage]),
            [['Teste Zumbi', 'success', 15], ['Teste Ogro', 'fail', 0]])
        expect('só os dois acertos descontam PV', [(await row()).state.combatants.find(c => c.id === 'zumbi').current, await ogreHp()], [20, 9])
        const { targeting: _t, ...bare } = roll({ use: { text: 'conjurou' } }, { ids: ['ogro'] })
        // CD impossível: falha crítica, e o 20 natural sobe um grau.
        const byDie = (l) => l.save?.d20 === 20 ? 'fail' : 'critFail'
        const fear = await verdictOf({ ...bare, versus: { combatId, ids: ['ogro', 'zumbi'], against: 'save', defense: 'will', dc: 200 } })
        expect('efeito: quem falhou na salvaguarda', [fear.kind, fear.against, fear.lines.map((l) => l.degree)], ['save', 'will', fear.lines.map(byDie)])
        expect('jogador não recebe CA nem bônus', /"(ac|saves|bonus|dc)"/.test(JSON.stringify(fear)), false)
        // Slow no monstro e na outra personagem; Haste só nela. O prazo mora no encontro e o desfazer tira tudo.
        const lasts = { turns: 10, of: 'source', at: 'start' }
        const slow2 = [{ id: 'slowed', value: 2, label: 'Lento 2', lasts }]
        const slowed = { fail: slow2, critFail: slow2 }
        const spell = (title, versus) => { const { targeting: _x, ...r } = roll({ title, use: { text: 'conjurou' } }, { ids: ['ogro'] }); return { ...r, versus: { combatId, ...versus } } }
        const ogreRow = async () => { const c = (await row()).state.combatants.find((x) => x.id === 'ogro'); return [c.conditions ?? {}, c.timers?.slowed?.left ?? null] }
        const biaLeft = async (id) => (await row()).state.combatants.find((x) => x.id === 'pb').timers?.[id]?.left ?? null
        const conditionsBefore = await slice('conditions')
        const slow = spell('Slow', { ids: ['ogro', 'pb'], against: 'save', defense: 'fortitude', dc: 200, effects: slowed })
        const slowVerdict = await verdictOf(slow)
        expect('Slow se aplica sozinho', [slowVerdict?.auto, slowVerdict?.lines.map((l) => l.effects)], [true, [['Lento 2'], ['Lento 2']]])
        expect('Lento no monstro e na ficha, com prazo', [await ogreRow(), (await slice('conditions')).slowed, await biaLeft('slowed')], [[{ slowed: 2 }, 10], 2, 10])
        expect('mestre desfaz o Slow', (await post('gm', { action: 'combat-undo', key: slow.id })).body.result?.status, 'applied')
        expect('o Lento sai dos dois', [await ogreRow(), await slice('conditions'), await biaLeft('slowed')], [[{}, null], conditionsBefore, null])
        const haste = spell('Haste', { ids: ['pb'], against: 'grant', grant: { spell: 'Haste', rank: 3, label: 'Acelerado' } })
        expect('Haste num aliado', (await verdictOf(haste))?.kind, 'effect')
        expect('Acelerado na ficha dela', [(await slice('conditions')).quickened, await biaLeft('quickened')], [1, 10])
        expect('mestre desfaz o Haste', (await post('gm', { action: 'combat-undo', key: haste.id })).body.result?.status, 'applied')
        expect('o Acelerado sai', await slice('conditions'), conditionsBefore)
        const hero = spell('Heroism', { ids: ['pb'], against: 'grant', grant: { spell: 'Heroism', rank: 3, label: '+1' } })
        await verdictOf(hero)
        expect('Heroism ligado na ficha dela', (await slice('uses'))?.['on:heroism'], 1)

        // Veneno na arma: a CD e os estágios vêm da AON pelo nome, e a aflição entra na mesma transação do Golpe.
        const venom = (ids) => roll({ title: 'Golpe', check: { d20: 10, mod: 7, total: 17, parts: [] }, damage: { total: 5, parts: [part(5)], crit: { total: 10, note: '' } } },
            { ids, damageType: 'piercing', poison: { name: 'Toxic Effluence', stages: [['Desajeitado 1'], ['Desajeitado 2']] } })
        const giantRow = async () => { const c = (await row()).state.combatants.find((x) => x.id === 'gigante'); return { hp: c.current, stages: (c.afflictions ?? []).map((x) => [x.def.name, x.stage, x.maxRoundsLeft]) } }
        const dose = venom(['gigante'])
        const [hurt] = (await verdictOf(dose)).lines
        const sick = await giantRow()
        expect('veneno: salvaguarda contra a CD da AON', [hurt.degree, hurt.after?.dc, hurt.after?.stage], ['success', 29, hurt.after?.save?.d20 === 20 ? 1 : 2])
        expect('veneno: dano e aflição no monstro', [sick.hp, sick.stages], [300 - 5 - hurt.after.damage, [['Toxic Effluence', hurt.after.stage, 6]]])
        expect('mestre desfaz o Golpe e o veneno', [(await post('gm', { action: 'combat-undo', key: dose.id })).body.result?.status, await giantRow()], ['applied', { hp: 300, stages: [] }])

        // Runas no crítico: condição no alvo, eletricidade em outra criatura e a salvaguarda da Frost, numa aplicação só.
        const ogreDoc = async () => (await row()).state.combatants.find((x) => x.id === 'ogro')
        const giantNow = async () => { const c = (await row()).state.combatants.find((x) => x.id === 'gigante'); return [c.current, c.conditions ?? {}, c.timers ?? null] }
        const [ogreWas, giantWas] = [(await ogreDoc()).current, await giantNow()]
        const runes = roll({ title: 'Golpe', check: { d20: 20, mod: 30, total: 50, parts: [] }, damage: { total: 7, parts: [part(5), part(2)], crit: { total: 14, note: '' } } },
            { ids: ['gigante'], types: ['piercing', 'electricity'], crits: [{ id: 'crushing' }, { id: 'frost' }, { id: 'shock', ids: ['ogro'] }] })
        const [struck] = (await verdictOf(runes)).lines
        const frost = struck.crits?.find((c) => c.name === 'Frost')
        const frozen = frost?.degree === 'fail' || frost?.degree === 'critFail'
        const [, now] = await giantNow()
        expect('runas: o que saiu no cartão', [struck.degree, struck.crits?.map((c) => c.name), frost?.dc], ['critSuccess', ['Crushing', 'Frost', 'Shock'], 24])
        expect('runas: condições no monstro', Object.entries(now).sort(), Object.entries({ ...giantWas[1], clumsy: 1, enfeebled: 1, ...(frozen ? { slowed: 1 } : {}) }).sort())
        expect('runas: a Shock tira PV do outro', (await ogreDoc()).current, ogreWas - 4)
        expect('mestre desfaz o crítico inteiro', [(await post('gm', { action: 'combat-undo', key: runes.id })).body.result?.status, (await ogreDoc()).current, (await giantNow()).slice(0, 2)], ['applied', ogreWas, giantWas.slice(0, 2)])

        // Tempo de início (Fearweed, 1 minuto): a aflição fica gravada esperando, sem dano nem condição.
        const drowsy = venom(['gigante'])
        drowsy.targeting.poison = { name: 'Fearweed' }
        const [seeded] = (await verdictOf(drowsy)).lines
        const waits = (await row()).state.combatants.find((x) => x.id === 'gigante')
        expect('veneno com início fica à espera no monstro', [seeded.after?.state, waits.current, waits.afflictions?.map((x) => [x.def.name, x.onsetLeft])], ['onset', 295, [['Fearweed', 10]]])
        expect('mestre desfaz o veneno à espera', [(await post('gm', { action: 'combat-undo', key: drowsy.id })).body.result?.status, await giantRow()], ['applied', { hp: 300, stages: [] }])

        // Veneno de monstro na ficha: PV e aflição numa mudança só, pelo mestre, com desfazer.
        const bitten = `teste-live-${stamp}-veneno`
        keys.push(bitten)
        const [hpWas, illWas] = [await slice('hp'), (await slice('afflictions')) ?? null]
        const ill = [{ id: 'v1', stage: 1, roundsLeft: 1, maxRoundsLeft: 6, successStreak: 0, def: { name: 'Viper Venom', dc: 16, save: 'fortitude', virulent: false, onsetRaw: null, maxDurationRaw: '6 rounds', stages: [{ text: '1d8 poison damage (1 round)', conditions: [], durationRounds: 1, durationRaw: '1 round' }] } }]
        const bite = [{ kind: 'pc', slug: slugs.b, field: 'hp', before: hpWas, after: { current: 3, temp: 0 } }, { kind: 'pc', slug: slugs.b, field: 'afflictions', before: illWas, after: ill, restore: [] }]
        expect('veneno de monstro na ficha', [(await post('gm', { action: 'combat-apply', key: bitten, map: mapId, changes: bite })).body.result?.status, (await slice('hp')).current, (await slice('afflictions'))?.[0].def.name], ['applied', 3, 'Viper Venom'])
        expect('mestre desfaz o veneno do monstro', [(await post('gm', { action: 'combat-undo', key: bitten })).body.result?.status, await slice('hp'), await slice('afflictions')], ['applied', hpWas, []])

        const monster = { id: `teste-live-${stamp}-v`, color: '#993333', by: 'Teste Ogro', title: 'Sopro', use: { text: 'x' }, verdict: { kind: 'save', against: 'will', lines: [{ name: 'Teste Ana', degree: 'fail' }] } }
        keys.push(monster.id, `${monster.id}2`)
        expect('veredito de monstro: só do mestre', [(await post('gm', { action: 'roll-add', roll: monster })).body.roll.verdict?.lines[0].degree, (await post('a', { action: 'roll-add', roll: { ...monster, id: `${monster.id}2` } })).body.roll.verdict], ['fail', undefined])

        console.log('Bloqueio com Escudo')
        expect('mestre pergunta à dona', (await post('gm', { action: 'combat-block-request', key: `${key}b`, target: 'pa', damage: 9, slug: slugs.a, title: 'Teste' })).status < 500, true)
    } else {
        writeFileSync(holdFile, JSON.stringify({ mapId, combatId, slugs, password, users: Object.fromEntries(Object.entries(users).map(([k, u]) => [k, u.username])) }), { mode: 0o600 })
        console.log(`Dados de pé. Apague ${holdFile} para limpar.`)
        for (const until = Date.now() + 600_000; existsSync(holdFile) && Date.now() < until;) await new Promise((r) => setTimeout(r, 500))
        rmSync(holdFile, { force: true })
    }
} catch (e) {
    failures += 1
    console.log('  FAIL', e.stack ?? e.message)
} finally {
    await cleanup()
}
console.log(failures ? `\n${failures} falha(s).` : '\nCombate com contas reais OK.')
process.exit(failures ? 1 : 0)
