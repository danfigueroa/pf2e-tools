// O despacho do endpoint `/api/state`, compartilhado por `api/state.js` (Vercel) e
// `server/index.mjs` (dev). Antes cada um tinha a sua cópia; com o login, a regra de
// quem pode o quê precisa valer IGUAL nos dois — por isso mora num lugar só.
//
// Devolve sempre `{ status, body }`; quem chama só escreve a resposta.
//
// Ordem das rotas (importa): conta → plataforma → [portão] → notificações → troféus → mapa → rolagens → correções → diário
// de campanha → wiki → anotações → encontro → base de regras → Criador → ficha → estado. A rota da ficha aceita qualquer POST com `action` e engoliria as
// anteriores, e a da conta vem antes do portão porque quem ainda não é membro precisa
// poder resgatar o convite que o torna um.

import {
    readCharacter,
    readField,
    readIncoming,
    writeField,
    isValidSlug,
    isValidField,
    isStoreConfigured,
    MAX_FIELD_BYTES,
} from './table-store.js'
import { handleSheetRequest, isSheetRequest } from './sheet-handler.js'
import { handleMapRequest, isMapRequest } from './map-handler.js'
import { handleRollRequest, isRollRequest } from './roll-handler.js'
import { handleEncounterRequest, isEncounterRequest } from './encounter-handler.js'
import { handleJournalRequest, isJournalRequest } from './journal-handler.js'
import { handleNotesRequest, isNotesRequest } from './notes-handler.js'
import { handleWikiRequest, isWikiRequest } from './wiki-handler.js'
import { handleFixRequest, isFixRequest } from './fix-handler.js'
import { handleAuthRequest, isAuthRequest } from './auth-handler.js'
import { handlePlatformRequest, isPlatformRequest } from './platform-handler.js'
import { handleEventRequest, isEventRequest } from './event-handler.js'
import { handleTrophyRequest, isTrophyRequest } from './trophy-handler.js'
import { handleBuildRequest, isBuildRequest } from './build-handler.js'
import { handleRulesAdminRequest, isRulesAdminRequest } from './rules-handler.js'
import { ownerOf, recordFeat, safely } from './trophy-store.js'
import { mesaFrom } from './mesas.js'
import { canEditSheet, forbidden, gate, resolveAccess } from './access.js'
import { langOf, localizeBody } from './i18n.js'

const fail = (status, error) => ({ status, body: { error } })

/** Quantos itens o campo `gave` soma (`{ destinatário: { item: n } }`). */
const giftTotal = (gave) => Object.values(gave && typeof gave === 'object' ? gave : {})
    .reduce((sum, items) => sum + Object.values(items && typeof items === 'object' ? items : {})
        .reduce((n, v) => n + (Number.isFinite(v) ? v : 0), 0), 0)

/** Roda uma rota; erro inesperado vira 500 com a mensagem da rota (e o detalhe só no log). */
async function run(label, message, fn) {
    try {
        return await fn()
    } catch (error) {
        console.error(`[/api/state] ${label}:`, error)
        return fail(500, message)
    }
}

export async function routeState(input) {
    // As mensagens de erro saem em inglês quando o pedido é em inglês (`?lang=en`).
    const out = await route(input)
    return { ...out, body: localizeBody(out.body, langOf(input.query)) }
}

async function route({ req, method, query, body }) {
    // A mesa vale para tudo abaixo (ver mesas.js). Vai na query também no POST.
    let access, mesa
    try {
        mesa = await mesaFrom(query)
        if (!mesa) return fail(400, 'Parâmetro "mesa" inválido')
        access = await resolveAccess(req, mesa)
    } catch (error) {
        console.error('[/api/state] Erro ao conferir o acesso:', error)
        return fail(503, 'Não foi possível conferir o seu acesso agora')
    }

    if (isAuthRequest(method, query, body)) {
        return run('Erro na conta', 'Erro ao tratar a conta', () => handleAuthRequest(mesa, method, query, body, access, { req, lang: langOf(query) }))
    }

    // Painel da plataforma: conta-nível, só admin (conferido no handler), sem depender da mesa.
    if (isPlatformRequest(method, query, body)) {
        return run('Erro no painel da plataforma', 'Erro ao tratar o painel da plataforma', () =>
            handlePlatformRequest(method, query, body, access))
    }

    const denied = gate(access)
    if (denied) return denied
    const ctx = { userId: access.userId, access, lang: langOf(query) }

    if (isEventRequest(method, query, body)) {
        return run('Erro nas notificações', 'Erro ao tratar as notificações', () =>
            handleEventRequest(mesa, method, query, body, ctx))
    }
    if (isTrophyRequest(method, query)) {
        return run('Erro nos troféus', 'Erro ao tratar os troféus', () => handleTrophyRequest(mesa, method, query, body, ctx))
    }
    if (isMapRequest(method, query, body)) {
        return run('Erro no mapa', 'Erro ao tratar o mapa', () => handleMapRequest(mesa, method, query, body, ctx))
    }
    if (isRollRequest(method, query, body)) {
        return run('Erro nas rolagens', 'Erro ao tratar as rolagens', () => handleRollRequest(mesa, method, query, body, ctx))
    }
    if (isFixRequest(method, query, body)) {
        return run('Erro na correção de tradução', 'Erro ao tratar a correção de tradução', () =>
            handleFixRequest(method, query, body, { ...ctx, mesa }))
    }
    if (isJournalRequest(method, query, body)) {
        return run('Erro no diário de campanha', 'Erro ao tratar o diário de campanha', () =>
            handleJournalRequest(mesa, method, query, body, ctx))
    }
    if (isWikiRequest(method, query, body)) {
        return run('Erro na wiki', 'Erro ao tratar a wiki', () => handleWikiRequest(mesa, method, query, body, ctx))
    }
    if (isNotesRequest(method, query, body)) {
        return run('Erro nas anotações', 'Erro ao tratar as anotações', () =>
            handleNotesRequest(mesa, method, query, body, ctx))
    }
    if (isEncounterRequest(method, query, body)) {
        return run('Erro no encontro', 'Erro ao tratar o encontro', () =>
            handleEncounterRequest(mesa, method, query, body, ctx))
    }
    if (isRulesAdminRequest(method, query, body)) {
        return run('Erro na base de regras', 'Erro ao tratar a base de regras', async () => {
            try {
                return await handleRulesAdminRequest(method, query, body, ctx)
            } catch (error) {
                // Falha da AON ou do Storage num passo: o job segue `running` com o último cursor; o navegador tenta de novo.
                if (/^(AON|Base de regras):/.test(error.message)) return { status: 502, body: { error: error.message, code: 'upstream' } }
                throw error
            }
        })
    }
    if (isBuildRequest(method, query, body)) {
        return run('Erro no Criador de Personagem', 'Erro ao tratar o personagem', () =>
            handleBuildRequest(mesa, method, query, body, ctx))
    }
    if (isSheetRequest(method, query, body)) {
        return run('Erro na ficha publicada', 'Erro ao tratar a ficha publicada', () =>
            handleSheetRequest(mesa, method, query, body, ctx))
    }

    if (method === 'GET' && query.incoming !== undefined) {
        // O que os colegas me passaram (`gave` de cada um que aponta para mim).
        const to = query.incoming
        if (!isValidSlug(to)) return fail(400, 'Parâmetro "incoming" inválido')
        return run('Erro ao ler o que me passaram', 'Erro ao ler o estado da mesa', async () => ({
            status: 200,
            body: { char: to, incoming: await readIncoming(mesa, to) },
        }))
    }

    if (method === 'GET') {
        const char = query.char
        if (!isValidSlug(char)) return fail(400, 'Parâmetro "char" inválido')
        // Uma fatia só (`?field=`): o poll leve do contador de ações do turno.
        const one = query.field
        if (one !== undefined) {
            if (!isValidField(one)) return fail(400, 'Parâmetro "field" inválido')
            return run('Erro ao ler o campo', 'Erro ao ler o estado da mesa', async () => {
                const entry = await readField(mesa, char, one)
                return {
                    status: 200,
                    body: { char, field: one, data: entry ? entry.data : null, updatedAt: entry ? entry.updatedAt : 0 },
                }
            })
        }
        return run('Erro ao ler', 'Erro ao ler o estado da mesa', async () => {
            const fields = await readCharacter(mesa, char)
            // Personagem sem estado ainda não é erro — devolve o mapa vazio.
            return { status: 200, body: { char, fields, storeReady: isStoreConfigured() } }
        })
    }

    if (method === 'POST') {
        const { char, field, data } = body || {}
        // `base`: a versão da fatia que o aparelho viu (gravação com controle de versão).
        if (!isValidSlug(char)) return fail(400, 'Campo "char" inválido')
        if (!isValidField(field)) return fail(400, 'Campo "field" inválido')
        if (data === undefined) return fail(400, 'Campo "data" ausente')
        // O endpoint é público: um teto por escrita evita encher o banco.
        if (JSON.stringify(data).length > MAX_FIELD_BYTES) return fail(400, 'Estado grande demais')
        return run('Erro ao gravar', 'Erro ao gravar o estado da mesa', async () => {
            // PV, slots, condições… são do personagem: o dono da ficha e o GM escrevem; o resto só lê.
            if (!(await canEditSheet(access, mesa, char))) return forbidden('Este personagem é de outra pessoa')
            // Passar item: o troféu "Generoso" conta quando o total passado cresce.
            const gaveBefore = field === 'gave' ? giftTotal((await readField(mesa, char, field))?.data) : 0
            const base = body.base === undefined ? undefined : Number.isSafeInteger(body.base) && body.base >= 0 ? body.base : null
            if (base === null) return fail(400, 'Pedido inválido')
            const updatedAt = await writeField(mesa, char, field, data, access.userId, base)
            // Outro aparelho gravou sobre a versão vista: nada mudou; volta o valor da mesa para o aparelho adotar.
            if (typeof updatedAt === 'object') return { status: 409, body: { error: 'Mudou em outro aparelho', ...updatedAt.conflict } }
            if (field === 'gave' && giftTotal(data) > gaveBefore) {
                await safely('item passado', async () => {
                    const owner = await ownerOf(mesa, char, access.userId)
                    if (owner) await recordFeat(mesa, owner, 'gave-item', { slug: char })
                })
            }
            return { status: 200, body: { ok: true, updatedAt, storeReady: isStoreConfigured() } }
        })
    }

    return fail(405, 'Method not allowed')
}
