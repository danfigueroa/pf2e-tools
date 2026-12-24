// Mesas: cada grupo de jogo enxerga só o que é dele (fichas publicadas, estado
// dos personagens, mapas, rolagens, regras compartilhadas).
//
// No banco a separação é a coluna `mesa` de cada tabela (com chave estrangeira
// para `mesas`). A mesa LEGADA (a que existia antes de haver mesas) é a padrão:
// um pedido sem `?mesa=` é dela — o mesmo contrato de antes, quando ela era a
// que tinha as chaves sem prefixo no Redis.
//
// A lista existe três vezes: aqui, em `src/services/mesa.ts` (o servidor é JS
// puro e não importa o TS) e na tabela `mesas` (as chaves estrangeiras). Mudou
// uma, muda as outras — mesa nova também é uma migration.
//
// Isso vale para as mesas ORIGINAIS. A que um usuário cria (`mesa-create`) tem id `m-<32 hex>` e só existe no banco.

import { supabase } from './supabase.js'

export const LEGACY_MESA = 'casa-do-gordo'
export const MESA_IDS = [LEGACY_MESA, 'arton-1515']

/** Mesa criada por um usuário: o GM dela pode ser qualquer conta, então não ganha os poderes do GM das originais. */
export const isUserMesa = (id) => typeof id === 'string' && /^m-[0-9a-f]{32}$/.test(id)

const KNOWN_TTL_MS = 60_000
const known = new Map() // id → quando o banco confirmou

/** A mesa foi excluída: o próximo pedido pergunta de novo ao banco. */
export const forgetMesa = (id) => known.delete(id)

/**
 * A mesa do pedido, pelo `?mesa=` da query (também no POST). Ausente é a
 * legada; desconhecida é `null`, e quem chama responde 400 — um erro de
 * digitação no link não pode criar uma mesa fantasma.
 */
export async function mesaFrom(query) {
    const id = query?.mesa
    if (id === undefined || id === '') return LEGACY_MESA
    if (MESA_IDS.includes(id)) return id
    const db = supabase()
    if (!db || !isUserMesa(id)) return null
    if (Date.now() - (known.get(id) ?? 0) < KNOWN_TTL_MS) return id
    const { data, error } = await db.from('mesas').select('id').eq('id', id).maybeSingle()
    if (error) throw error
    if (!data) return null
    known.set(id, Date.now())
    return id
}
