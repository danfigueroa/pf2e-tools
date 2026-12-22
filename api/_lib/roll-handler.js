// Rotas do feed de rolagens, compartilhadas por `api/state.js` (Vercel) e
// `server/index.mjs` (dev). Moram no endpoint `state` pelo limite de 12 funções
// serverless do plano Hobby (ver AGENTS.md).
//
//   GET  ?rolls=1[&rev=N]               → o contador; com `rev` diferente (ou
//                                          sem `rev`), as últimas 30 rolagens. Com o
//                                          Realtime aberto, só a leitura inicial e a
//                                          de cada reconexão — o resto chega pelo canal
//   GET  ?diary=days                    → os dias de jogo com rolagem (diário da sessão)
//   GET  ?diary=<YYYY-MM-DD>            → as rolagens daquele dia de jogo, em ordem
//   GET  ?diary=summary                 → o resumo por (dia, pessoa) de todos os dias (histórico da mesa)
//   GET  ?diary=combat                  → combate aplicado por (dia, personagem): acertos, salvaguardas, dano, PV
//   POST { action: 'roll-add', roll }   → grava uma rolagem já sorteada
//   POST { action: 'share-add', share } → compartilha uma regra (talento, magia…)
//                                          com a mesa; o GET a devolve em `shares`
//
// Vem ANTES da ficha publicada nos dois servidores: a rota da ficha aceita
// qualquer POST com `action` e engoliria esta.

import { combatTargets } from './encounter-store.js'
import { publishResolved } from './combat-auto.js'
import { canEditSheet, forbidden, memberRole } from './access.js'
import { isSupabaseConfigured } from './supabase.js'
import { DAY_RE, addRoll, addShare, readDiaryDays, readDiaryRolls, readDiarySummary, readCombatStats, readRolls, sanitizeRoll, sanitizeShare, sanitizeVerdict } from './roll-store.js'
import { recordFeat, safely } from './trophy-store.js'

const ok = (body) => ({ status: 200, body: { ...body, storeReady: isSupabaseConfigured() } })
const fail = (status, error) => ({ status, body: { error } })

/** Falso quando a requisição não é do feed — aí segue para as outras rotas do `state`. */
export function isRollRequest(method, query, body) {
  if (method === 'GET') return !!query.rolls || !!query.diary
  if (method === 'POST') return body?.action === 'roll-add' || body?.action === 'share-add'
  return false
}

/** `ctx.userId`: a sessão anônima de quem rolou (ver `requestUserId`), gravada como autor. */
export async function handleRollRequest(mesa, method, query, body, ctx = {}) {
  if (method === 'GET' && query.diary) {
    if (query.diary === 'days') return ok({ days: await readDiaryDays(mesa) })
    if (query.diary === 'summary') return ok({ summary: await readDiarySummary(mesa) })
    if (query.diary === 'combat') return ok({ combat: await readCombatStats(mesa) })
    if (!DAY_RE.test(String(query.diary))) return fail(400, 'Dia inválido')
    return ok({ day: query.diary, rolls: await readDiaryRolls(mesa, String(query.diary)) })
  }
  if (method === 'GET') {
    const known = query.rev != null && query.rev !== '' ? Number(query.rev) : null
    return ok(await readRolls(mesa, Number.isFinite(known) ? known : null))
  }
  if (body?.action === 'share-add') {
    const share = sanitizeShare(body?.share)
    if (!share) return fail(400, 'Compartilhamento inválido')
    // O que o GM mostra pelo diário nasce no `journal-reveal`, que confere o papel.
    if (share.type === 'handout') return fail(400, 'Compartilhamento inválido')
    const rev = await addShare(mesa, share, ctx.userId ?? null)
    await safely('regra compartilhada', () => recordFeat(mesa, ctx.userId, 'rule-shared', { name: share.name }))
    return ok({ rev, share })
  }
  const roll = sanitizeRoll(body?.roll)
  // Rolar EM NOME de um personagem (a rolagem leva o slug dele) é do dono da ficha e do GM.
  // Rolagem sem personagem — o rolador livre do mapa — é de qualquer membro.
  if (roll?.slug && !(await canEditSheet(ctx.access, mesa, roll.slug))) {
    return forbidden('Só o dono da ficha ou o GM rola por este personagem')
  }
  if (!roll) return fail(400, 'Rolagem inválida')
  const link = roll.targeting ?? roll.versus
  if (link) {
    const role = isSupabaseConfigured() ? await memberRole(mesa, ctx.userId) : 'gm'
    if (!role || !await canEditSheet({ enforce: true, role, userId: ctx.userId }, mesa, roll.slug)) {
      return forbidden('Só o dono da ficha ou o GM rola por este personagem')
    }
    // O vínculo é só uma proposta. Conserve a rolagem livre se o encontro já mudou.
    const { combatId, ids } = link
    const matches = (await combatTargets(mesa, roll.slug, role === 'gm')).filter(c => c.combatId === combatId)
    if (matches.length !== 1 || !ids.every(id => matches[0].targets.some(t => t.id === id))) {
      delete roll.targeting
      delete roll.versus
    } else {
      let done = null
      // A conta falhou: a rolagem vai à mesa assim mesmo, e o mestre confere.
      try { done = await publishResolved(mesa, roll, matches[0].map ?? '', ctx.userId ?? null) } catch (error) { console.error('combat auto', error?.message) }
      if (done?.rev !== undefined) return ok(done)
      if (done) roll.verdict = done.roll.verdict
    }
  } else if (body.roll?.verdict && !roll.slug) {
    // Rolagem de monstro: a Iniciativa do mestre já sabe o resultado.
    const verdict = sanitizeVerdict(body.roll.verdict)
    if (verdict && (!isSupabaseConfigured() || await memberRole(mesa, ctx.userId) === 'gm')) roll.verdict = verdict
  }
  const rev = await addRoll(mesa, roll, ctx.userId ?? null)
  return ok({ rev, roll })
}
