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
import { forbidden, isGm, memberRole, canEditSheet } from './access.js'
import { combatTargets, encounterKey, isValidEncounter, publicEncounter, readEncounter, writeEncounter } from './encounter-store.js'
import { evaluate, safely } from './trophy-store.js'

const ok = (body) => ({ status: 200, body: { ...body, storeReady: isSupabaseConfigured() } })
const fail = (status, error) => ({ status, body: { error } })

/** Falso quando a requisição não é de encontro — aí segue para as outras rotas do `state`. */
export function isEncounterRequest(method, query, body) {
    if (method === 'GET') return query.combatSaves !== undefined || query.encounter !== undefined || query.combatTargets !== undefined
        || query.combatResults !== undefined || query.combatPending !== undefined || query.combatBlocks !== undefined
    if (method === 'POST') return ['encounter-save', 'combat-save-answer', 'combat-apply', 'combat-undo', 'combat-result',
        'combat-block-request', 'combat-block-answer', 'combat-save-request'].includes(body?.action)
    return false
}

/**
 * `ctx.userId`: quem gravou, que volta no aviso do Realtime (eco). Montar o encontro é do GM:
 * com a cobrança ligada (`ctx.access.enforce`), jogador só lê.
 */
export async function handleEncounterRequest(mesa, method, query, body, ctx = {}) {
    // Bloqueio com Escudo pedido a quem defende (request_combat_block / combat_block_requests / answer_combat_block).
    if ((method === 'GET' && query.combatBlocks !== undefined)
        || (method === 'POST' && (body?.action === 'combat-block-request' || body?.action === 'combat-block-answer'))) {
        const db = supabase()
        if (!db) return ok({ blocks: [] })
        const role = await memberRole(mesa, ctx.userId)
        if (!role) return forbidden('Você não faz parte desta mesa')
        const keyOk = (k) => typeof k === 'string' && /^[a-z0-9.-]{1,80}$/.test(k)
        if (method === 'GET') {
            const slug = query.combatBlocks || null
            const key = query.key || null
            if (slug ? !isValidSlug(slug) || key : !keyOk(key)) return fail(400, 'Pedido inválido')
            const { data, error } = await db.rpc('combat_block_requests', { p_mesa: mesa, p_user: ctx.userId, p_slug: slug, p_key: key })
            if (error) throw error
            return ok({ blocks: data ?? [] })
        }
        if (!keyOk(body.key) || !isValidSlug(body.targetId)) return fail(400, 'Pedido inválido')
        if (body.action === 'combat-block-request') {
            if (role !== 'gm' || !Number.isInteger(body.damage) || body.damage < 1 || body.damage > 99999) return fail(400, 'Pedido inválido')
            // Ataque de monstro: privado, sem `combat_targets`; o mestre manda a ficha do defensor e o título.
            const direct = body.slug !== undefined
            if (direct && (!isValidSlug(body.slug) || typeof body.title !== 'string' || !body.title.trim() || body.title.length > 120))
                return fail(400, 'Pedido inválido')
            const { data, error } = await db.rpc('request_combat_block', direct
                ? { p_mesa: mesa, p_user: ctx.userId, p_key: body.key, p_target: body.targetId, p_damage: body.damage, p_slug: body.slug, p_title: body.title.trim() }
                : { p_mesa: mesa, p_user: ctx.userId, p_key: body.key, p_target: body.targetId, p_damage: body.damage })
            if (error) throw error
            return ok({ requested: data === true })
        }
        if (!['block', 'take'].includes(body.answer)) return fail(400, 'Pedido inválido')
        const { data, error } = await db.rpc('answer_combat_block', { p_mesa: mesa, p_user: ctx.userId, p_key: body.key, p_target: body.targetId, p_answer: body.answer })
        if (error) throw error
        return data ? ok({ answer: data }) : fail(409, 'Pedido inválido')
    }

    // Pendências do combate (combat_pending): só o GM, só para a revisão.
    if (method === 'GET' && query.combatPending !== undefined) {
        const db = supabase()
        if (!db) return ok({ pending: [] })
        if (await memberRole(mesa, ctx.userId) !== 'gm') return forbidden()
        const combat = String(query.combatPending)
        if (!/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(combat)) return fail(400, 'Pedido inválido')
        const { data, error } = await db.rpc('combat_pending', { p_mesa: mesa, p_user: ctx.userId, p_combat: combat })
        if (error) throw error
        return ok({ pending: data ?? [] })
    }

    // Resultado público dos impactos (note_combat_result / combat_results): nome, grau e dano aplicado, nunca CA nem PV.
    if ((method === 'GET' && query.combatResults !== undefined) || (method === 'POST' && body?.action === 'combat-result')) {
        const db = supabase()
        if (!db) return ok({ results: [] })
        const role = await memberRole(mesa, ctx.userId)
        if (!role) return forbidden('Você não faz parte desta mesa')
        if (method === 'GET') {
            const { data, error } = await db.rpc('combat_results', { p_mesa: mesa, p_user: ctx.userId })
            if (error) throw error
            return ok({ results: data ?? [] })
        }
        if (role !== 'gm') return forbidden('Só o GM aplica o resultado')
        const key = typeof body.key === 'string' && /^[a-z0-9.-]{1,80}$/.test(body.key) ? body.key : null
        const targets = Array.isArray(body.targets) && body.targets.length > 0 && body.targets.length <= 80
            ? body.targets.map(t => ({
                id: typeof t?.id === 'string' ? t.id.slice(0, 64) : '',
                ...(['critFail', 'fail', 'success', 'critSuccess'].includes(t?.degree) ? { degree: t.degree } : {}),
                ...(Number.isInteger(t?.healed) && t.healed >= 0 && t.healed <= 99999 ? { healed: t.healed } : {}),
                damage: Number.isInteger(t?.damage) && t.damage >= 0 && t.damage <= 99999 ? t.damage : -1,
            })) : null
        if (!key || !targets || targets.some(t => !t.id || t.damage < 0)) return fail(400, 'Pedido inválido')
        const { data, error } = await db.rpc('note_combat_result', { p_mesa: mesa, p_user: ctx.userId, p_key: key, p_targets: targets })
        if (error) throw error
        return ok({ noted: data === true })
    }

    // Aplicação transacional (apply_combat_changes): papel real de GM sempre, conferido de novo no banco.
    if (method === 'POST' && (body?.action === 'combat-apply' || body?.action === 'combat-undo')) {
        const db = supabase()
        if (!db) return fail(503, 'Sem banco: aplique pelo caminho manual')
        if (await memberRole(mesa, ctx.userId) !== 'gm') return forbidden('Só o GM aplica o resultado')
        const key = typeof body.key === 'string' && /^[a-z0-9.-]{1,80}$/.test(body.key) ? body.key : null
        if (!key) return fail(400, 'Pedido inválido')
        if (body.action === 'combat-undo') {
            const { data, error } = await db.rpc('undo_combat_changes', { p_mesa: mesa, p_user: ctx.userId, p_key: key })
            if (error) throw error
            return ok({ result: data })
        }
        const map = encounterKey(body.map)
        if (map === null || !Array.isArray(body.changes) || !body.changes.length || body.changes.length > 80
            || JSON.stringify(body.changes).length > 32 * 1024) return fail(400, 'Pedido inválido')
        const { data, error } = await db.rpc('apply_combat_changes', {
            p_mesa: mesa, p_user: ctx.userId, p_key: key, p_map: map, p_changes: body.changes,
        })
        if (error) throw error
        return ok({ result: data })
    }
    // Magia ou habilidade de monstro: o mestre pede a salvaguarda ao dono da ficha (request_monster_saves). Lista vazia retira.
    if (method === 'POST' && body?.action === 'combat-save-request') {
        const db = supabase()
        if (!db) return ok({ requested: 0 })
        if (await memberRole(mesa, ctx.userId) !== 'gm') return forbidden()
        const { key, title, save, dc, targets } = body
        if (!isValidSlug(key) || !Array.isArray(targets) || targets.length > 80
            || !targets.every(t => isValidSlug(t?.id) && isValidSlug(t?.slug))) return fail(400, 'Pedido inválido')
        if (targets.length && (typeof title !== 'string' || !title.trim() || title.length > 120
            || !['fortitude', 'reflex', 'will'].includes(save) || !Number.isInteger(dc) || dc < 1 || dc > 999)) return fail(400, 'Pedido inválido')
        const { data, error } = await db.rpc('request_monster_saves', {
            p_mesa: mesa, p_user: ctx.userId, p_key: key, p_title: targets.length ? title.trim() : null,
            p_save: targets.length ? save : null, p_dc: targets.length ? dc : null, p_targets: targets.map(({ id, slug }) => ({ id, slug })), p_chain: body.chain === true,
        })
        if (error) throw error
        return ok({ requested: data ?? 0 })
    }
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
            // As da rolagem do feed e as pedidas contra monstro (com a CD, para o jogador conferir).
            const [rolls, monsters] = await Promise.all([
                db.rpc('combat_saves', { ...args, p_slug: slug, p_roll: roll }),
                db.rpc('monster_saves', { ...args, p_slug: slug, p_key: roll }),
            ])
            if (rolls.error || monsters.error) throw rolls.error ?? monsters.error
            return ok({ saves: [...monsters.data ?? [], ...rolls.data ?? []] })
        }
        if (!isValidSlug(body.rollId) || !isValidSlug(body.targetId)
            || !Number.isInteger(body.bonus) || Math.abs(body.bonus) > 999) return fail(400, 'Pedido inválido')
        if (body.reroll === true) {
            const { data, error } = await db.rpc('reroll_combat_save', { ...args, p_key: body.rollId, p_target: body.targetId, p_bonus: body.bonus })
            if (error) throw error
            return data ? ok({ response: data }) : fail(409, 'Pedido inválido')
        }
        const { data, error } = await db.rpc('answer_combat_save', {
            ...args, p_roll: body.rollId, p_target: body.targetId, p_bonus: body.bonus,
        })
        if (error) throw error
        if (data) return ok({ response: data })
        const monster = await db.rpc('answer_monster_save', { ...args, p_key: body.rollId, p_target: body.targetId, p_bonus: body.bonus })
        if (monster.error) throw monster.error
        return monster.data ? ok({ response: monster.data }) : fail(409, 'Pedido inválido')
    }
    if (method === 'GET' && query.combatTargets !== undefined) {
        const slug = query.combatTargets
        if (!isValidSlug(slug)) return fail(400, 'Pedido inválido')
        const role = isSupabaseConfigured() ? await memberRole(mesa, ctx.userId) : 'gm'
        if (!role) return forbidden('Você não faz parte desta mesa')
        if (!await canEditSheet({ enforce: true, role, userId: ctx.userId }, mesa, slug)) {
            return forbidden('Esta ficha é de outra pessoa — só o dono ou o GM faz isso')
        }
        return ok({ combats: await combatTargets(mesa, slug, role === 'gm', { portraits: true }) })
    }
    const key = encounterKey(method === 'GET' ? query.encounter : body?.map)
    if (key === null) return fail(400, 'Mapa inválido')
    if (method === 'GET') {
        const row = await readEncounter(mesa, key)
        return ok({ encounter: isGm(ctx.access, true) ? row : publicEncounter(row) })
    }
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
