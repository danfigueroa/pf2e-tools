// Encontros da Iniciativa, um por mapa (mais o "Sem mapa"), para o GM abrir o
// mesmo encontro em qualquer aparelho.
//
// No Postgres (migration `encontros`): uma linha por (mesa, mapa) com o
// documento inteiro — o mesmo `EncounterState` que o aparelho guarda no
// `localStorage`. A última escrita vence. Cada escrita é transmitida (só o
// aviso, sem o documento) no canal `mesa:<mesa>:encounters`.
//
// Quem valida o CONTEÚDO é o cliente, ao ler (`sanitizeEncounter` em
// encounterStorage.ts, o mesmo do `localStorage`); aqui só a forma e o tamanho,
// porque o endpoint é público.
//
// Sem banco, cai num Map de processo por mesa, como os outros stores.

import { isValidSlug, readCharacterSlices } from './table-store.js'
import { supabase } from './supabase.js'
import { listMaps, readMap, isValidMapId, maskHp } from './map-store.js'

export const MAX_ENCOUNTER_BYTES = 256 * 1024
const MAX_COMBATANTS = 80

/** `map` do pedido → a chave da linha: o id do mapa, ou '' para o "Sem mapa". */
export function encounterKey(map) {
    if (map === null || map === undefined || map === '' || map === 'none') return ''
    return isValidMapId(map) ? map : null
}

/** Um `EncounterState` reconhecível e dentro do teto, ou `null`. */
export function isValidEncounter(state) {
    if (!state || typeof state !== 'object' || state.version !== 1) return false
    if (!Array.isArray(state.combatants) || state.combatants.length > MAX_COMBATANTS) return false
    // Cópia de jogador (`publicEncounter`): gravá-la apagaria os números dos monstros.
    if (state.combatants.some((c) => c?.hidden)) return false
    return JSON.stringify(state).length <= MAX_ENCOUNTER_BYTES
}

const memory = new Map()

const dbStore = (db) => {
    const check = ({ data, error }) => {
        if (error) throw error
        return data
    }
    return {
        read: async (mesa, key) => {
            const row = check(await db.from('encounters').select('state, updated_at')
                .eq('mesa', mesa).eq('map_key', key).maybeSingle())
            return row ? { state: row.state, updatedAt: Number(row.updated_at) } : null
        },
        mapExists: async (mesa, id) => !!check(await db.from('maps').select('id').eq('mesa', mesa).eq('id', id).maybeSingle()),
        write: async (mesa, key, state, updatedAt, by) => {
            check(await db.from('encounters').upsert({ mesa, map_key: key, state, updated_at: updatedAt, updated_by: by }))
        },
        // Compara e grava num comando só: o UPDATE com a versão vista não pisa numa gravação concorrente.
        writeIf: async (mesa, key, state, updatedAt, by, base) => {
            if (base === 0) {
                const { error } = await db.from('encounters').insert({ mesa, map_key: key, state, updated_at: updatedAt, updated_by: by })
                if (error?.code === '23505') return false
                if (error) throw error
                return true
            }
            const rows = check(await db.from('encounters').update({ state, updated_at: updatedAt, updated_by: by })
                .eq('mesa', mesa).eq('map_key', key).eq('updated_at', base).select('map_key'))
            return rows.length === 1
        },
    }
}

const memoryStore = {
    read: async (mesa, key) => memory.get(`${mesa}|${key}`) ?? null,
    mapExists: async () => true,
    write: async (mesa, key, state, updatedAt) => { memory.set(`${mesa}|${key}`, { state, updatedAt }) },
    writeIf: async (mesa, key, state, updatedAt, _by, base) => {
        if ((memory.get(`${mesa}|${key}`)?.updatedAt ?? 0) !== base) return false
        memory.set(`${mesa}|${key}`, { state, updatedAt })
        return true
    },
}

const store = () => {
    const db = supabase()
    return db ? dbStore(db) : memoryStore
}

/**
 * O encontro para quem não é mestre: do monstro, só nome, ordem, imagem, se caiu e a barra. Lista do que SAI, não do que
 * se esconde: campo novo do encontro nasce privado. `hidden` impede que esta cópia seja gravada de volta.
 */
export function publicEncounter(row) {
    if (!row?.state || !Array.isArray(row.state.combatants)) return row
    const combatants = row.state.combatants.map((c) => {
        if (c?.kind !== 'npc' || c.companionOf) return c
        const { id, name, kind, initiative, delayed, defeated, tokenImage, tokenFit } = c
        const hp = maskHp({ current: c.current, max: c.maxHp })
        return { id, name, kind, initiative, delayed, defeated, tokenImage, tokenFit, current: hp.current, maxHp: hp.max, hidden: true }
    })
    const { version, combatId, round, activeId } = row.state
    return { ...row, state: { version, combatId, round, activeId, combatants } }
}

/** `{ state, updatedAt }` do encontro, ou `null` quando ninguém o subiu ainda. */
export const readEncounter = (mesa, key) => store().read(mesa, key)

/**
 * Grava o encontro e devolve o `updatedAt` (ms, do servidor), ou `null` se o
 * mapa não existe mais — o encontro de um mapa apagado não volta a nascer.
 * Com `base` (a versão que o aparelho viu; 0 = nenhuma), só grava se ela ainda for a atual;
 * senão devolve `{ conflict: <versão atual> }` e nada muda.
 */
export async function writeEncounter(mesa, key, state, by = null, base = undefined) {
    const db = store()
    if (key && !(await db.mapExists(mesa, key))) return null
    if (base === undefined) {
        // Cliente antigo, sem versão: a última escrita vence, como antes.
        const updatedAt = Date.now()
        await db.write(mesa, key, state, updatedAt, by)
        return updatedAt
    }
    // Sempre maior que a versão vista, mesmo com relógio igual ou atrasado.
    const updatedAt = Math.max(Date.now(), base + 1)
    if (await db.writeIf(mesa, key, state, updatedAt, by, base)) return updatedAt
    const current = await db.read(mesa, key)
    return { conflict: current?.updatedAt ?? 0 }
}


// Só campos visuais dos mapas já filtrados por papel. Não traga posições, PV nem desenhos para o seletor.
async function targetFits(mesa, maps) {
    const fits = new Map()
    if (!maps.length) return fits
    const db = supabase()
    if (db) {
        const { data, error } = await db.from('map_fields').select('map_id,field,value')
            .eq('mesa', mesa).in('map_id', maps).like('field', 'fit:%')
        if (error) throw error
        for (const row of data) fits.set(row.map_id + ':' + row.field.slice(4), row.value)
    } else {
        for (const map of maps) {
            const board = await readMap(mesa, map)
            for (const [id, fit] of Object.entries(board?.fit ?? {})) fits.set(map + ':' + id, fit)
        }
    }
    return fits
}

/** Lista mínima para a ficha. Não reutilize o documento do GM como resposta. */
export async function combatTargets(mesa, slug, gm, { portraits = false } = {}) {
    const { maps } = await listMaps(mesa, gm)
    const names = new Map(maps.map(m => [m.id, m.name]))
    names.set('', null)
    const db = supabase()
    let rows
    if (db) {
        const { data, error } = await db.from('encounters').select('map_key,state,updated_at')
            .eq('mesa', mesa).in('map_key', [...names.keys()]).not('state->>combatId', 'is', null)
        if (error) throw error
        rows = data
    } else {
        rows = await Promise.all([...names.keys()].map(async key => {
            const row = await readEncounter(mesa, key)
            return { map_key: key, state: row?.state, updated_at: row?.updatedAt }
        }))
    }
    // Só o seletor precisa de imagens. A validação de cada rolagem não relê a ficha.
    const actors = new Map()
    const combats = rows.flatMap(({ map_key: map, state, updated_at }) => {
        if (!names.has(map) || !isValidEncounter(state) || !Number.isInteger(state.round) || state.round < 1
            || typeof state.combatId !== 'string' || !/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(state.combatId)) return []
        const list = state.combatants
        if (list.some(c => typeof c?.id !== 'string' || !/^[a-z0-9-]{1,64}$/i.test(c.id)
            || typeof c.name !== 'string' || !['pc', 'npc'].includes(c.kind))
            || new Set(list.map(c => c.id)).size !== list.length || !list.some(c => c.id === state.activeId)) return []
        const sources = list.filter(c => c.kind === 'pc' && c.slug === slug)
        if (sources.length !== 1) return []
        return [{
            map: map || null, mapName: names.get(map), combatId: state.combatId, updatedAt: Number(updated_at),
            sourceId: sources[0].id, targets: list.map(c => {
                const target = { id: c.id, name: c.name.slice(0, 120) }
                // Monstro de pé: o alvo que a ficha sugere primeiro.
                if (c.kind === 'npc' && !c.companionOf && !c.defeated && c.current > 0) target.foe = true
                // O Guide the Timeline dá o efeito à FICHA do aliado, não ao combatente.
                if (portraits && c.kind === 'pc' && isValidSlug(c.slug)) target.slug = c.slug
                if (portraits) actors.set(target, { c, map })
                return target
            }),
        }]
    })
    if (portraits) {
        const slugs = new Set()
        for (const { c } of actors.values()) if (c.kind === 'pc' && isValidSlug(c.slug)) slugs.add(c.slug)
        // A falta do retrato não impede escolher o alvo.
        const [tokens, fits] = await Promise.all([
            readCharacterSlices(mesa, [...slugs], ['token']).catch(() => ({})),
            targetFits(mesa, combats.map(c => c.map).filter(Boolean)).catch(() => new Map()),
        ])
        for (const [target, { c, map }] of actors) {
            const override = fits.get(map + ':' + c.id)
            const fit = override ?? (c.kind === 'npc' ? c.tokenFit : null)
            if (fit && [fit.x, fit.y, fit.z].every(Number.isFinite)) target.fit = { x: fit.x, y: fit.y, z: fit.z }
            const custom = typeof override?.url === 'string' && override.url.length < 600 && override.url
            const url = c.kind === 'pc' ? tokens[c.slug]?.token?.url : custom || c.tokenImage
            if (typeof url === 'string' && url && url.length < 2048) target.token = url
        }
    }
    return combats
}
