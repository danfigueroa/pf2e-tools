// Combate com CONTAS REAIS: um mestre e dois jogadores, cada um com o próprio token, contra o banco de verdade.
//
//   node --env-file=.env scripts/check-combat-live.mjs [--hold <arquivo> [--old]]
//
// Usa a mesa `arton-1515` com slugs `teste-live-*` e APAGA tudo no fim, mesmo se uma checagem falhar.
// `--hold`: grava os acessos no arquivo e mantém os dados de pé até ele sumir (ou 10 min), para conferir no navegador.

import { existsSync, rmSync, writeFileSync } from 'node:fs'
import { createClient } from '@supabase/supabase-js'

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
    // `--old`: combate começado antes de existir o `combatId`; a Iniciativa do mestre tem de dar um a ele.
    const state = { version: 1, ...(process.argv.includes('--old') ? {} : { combatId }), round: 2, activeId: 'pa', combatants }
    expect('mestre monta o encontro', (await post('gm', { action: 'encounter-save', map: mapId, state })).status, 200)

    if (!holdFile) {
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
        expect('a CD do monstro não sai para o jogador', [mine?.dc, JSON.stringify(mine).includes('27')], [null, false])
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
        const shot = roll({ check: { d20: 10, mod: 7, total: 17, parts: [] }, damage: { total: 5, parts: [part(5)], crit: { total: 10, note: '' } } }, { ids: ['ogro'], covers: [2], types: ['piercing'] })
        await post('a', { action: 'roll-add', roll: shot })
        expect('cobertura chega ao mestre', (await pending()).find((r) => r.id === shot.id)?.targeting.covers, [2])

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
