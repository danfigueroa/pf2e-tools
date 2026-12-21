// Rotas dos encontros da Iniciativa na nuvem, compartilhadas por `api/state.js`
// (Vercel) e `server/index.mjs` (dev). Moram no endpoint `state` pelo limite de
// 12 funções serverless do plano Hobby (ver AGENTS.md).
//
//   GET  ?encounter=<mapId|none>                  → { encounter: { state, updatedAt } | null }
//   POST { action: 'encounter-save', map, state, base? } → { updatedAt } | 409 { updatedAt }  (`map` null = "Sem mapa"; `base` = versão vista)
//
// Vem ANTES da ficha publicada nos dois servidores: a rota da ficha aceita
// qualquer POST com `action` e engoliria esta.

import { isSupabaseConfigured, supabase } from './supabase.js'
import { isValidSlug } from './table-store.js'
import { forbidden, memberRole, canEditSheet } from './access.js'
import { combatTargets, encounterKey, isValidEncounter, readEncounter, writeEncounter } from './encounter-store.js'
import { evaluate, safely } from './trophy-store.js'

const ok = (body) => ({ status: 200, body: { ...body, storeReady: isSupabaseConfigured() } })
const fail = (status, error) => ({ status, body: { error } })

/** Falso quando a requisição não é de encontro — aí segue para as outras rotas do `state`. */
export function isEncounterRequest(method, query, body) {
    if (method === 'GET') return query.combatSaves !== undefined || query.encounter !== undefined || query.combatTargets !== undefined
    if (method === 'POST') return body?.action === 'encounter-save' || body?.action === 'combat-save-answer'
    return false
}

/**
 * `ctx.userId`: quem gravou, que volta no aviso do Realtime (eco). Montar o encontro é do GM:
 * com a cobrança ligada (`ctx.access.enforce`), jogador só lê.
 */
export async function handleEncounterRequest(mesa, method, query, body, ctx = {}) {
    if ((method === 'GET' && query.combatSaves !== undefined) || (method === 'POST' && body?.action === 'combat-save-answer')) {
        const db = supabase()
        if (!db) return ok({ saves: [] })
        const role = await memberRole(mesa, ctx.userId)
        if (!role) return forbidden('Você não faz parte desta mesa')
        const args = { p_mesa: mesa, p_user: ctx.userId }
        if (method === 'GET') {
            const slug = query.combatSaves || null
            const roll = query.rollId || null
            if (slug ? !isValidSlug(slug) || roll : !isValidSlug(roll)) return fail(400, 'Pedido inválido')
            if (roll && role !== 'gm') return forbidden()
            const { data, error } = await db.rpc('combat_saves', { ...args, p_slug: slug, p_roll: roll })
            if (error) throw error
            return ok({ saves: data })
        }
        if (!isValidSlug(body.rollId) || !isValidSlug(body.targetId)
            || !Number.isInteger(body.bonus) || Math.abs(body.bonus) > 999) return fail(400, 'Pedido inválido')
        const { data, error } = await db.rpc('answer_combat_save', {
            ...args, p_roll: body.rollId, p_target: body.targetId, p_bonus: body.bonus,
        })
        if (error) throw error
        return data ? ok({ response: data }) : fail(409, 'Pedido inválido')
    }
    if (method === 'GET' && query.combatTargets !== undefined) {
        const slug = query.combatTargets
        if (!isValidSlug(slug)) return fail(400, 'Pedido inválido')
        const role = isSupabaseConfigured() ? await memberRole(mesa, ctx.userId) : 'gm'
        if (!role) return forbidden('Você não faz parte desta mesa')
        if (!await canEditSheet({ enforce: true, role, userId: ctx.userId }, mesa, slug)) {
            return forbidden('Esta ficha é de outra pessoa — só o dono ou o GM faz isso')
        }
        return ok({ combats: await combatTargets(mesa, slug, role === 'gm') })
    }
    const key = encounterKey(method === 'GET' ? query.encounter : body?.map)
    if (key === null) return fail(400, 'Mapa inválido')
    if (method === 'GET') return ok({ encounter: await readEncounter(mesa, key) })
    if (ctx.access?.enforce && ctx.access.role !== 'gm') return forbidden('Só o GM monta o encontro')
    if (!isValidEncounter(body?.state)) return fail(400, 'Encontro inválido')
    const base = body.base === undefined ? undefined : Number.isSafeInteger(body.base) && body.base >= 0 ? body.base : null
    if (base === null) return fail(400, 'Pedido inválido')
    const updatedAt = await writeEncounter(mesa, key, body.state, ctx.userId ?? null, base)
    if (updatedAt === null) return fail(404, 'Mapa não encontrado')
    if (typeof updatedAt === 'object') return { status: 409, body: { error: 'O encontro mudou em outro aparelho', updatedAt: updatedAt.conflict } }
    // O feito do combate é gravado pelo banco (trigger); aqui só se avalia, para o aviso sair já.
    if (body.state?.round === 1) await safely('combate', () => evaluate(mesa, ctx.userId))
    return ok({ updatedAt })
}
