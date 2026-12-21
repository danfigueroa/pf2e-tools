// Busca de criaturas no Archives of Nethys para o gerenciador de iniciativa.
//
// TUDO aqui vem dos campos ESTRUTURADOS do índice (`hp`, `ac`, `perception`,
// `resistance`, `weakness`, `immunity`, `trait`…) — a categoria `creature` do
// Elasticsearch já expõe os números prontos. Por isso este núcleo **não passa
// pela cadeia de tradução**: o Gemini free é limitado a 15 RPM e o Groq a 8.000
// TPM, e uma busca que traduzisse 8 resultados a cada tecla travaria a mesa
// inteira. O vocabulário curto (traços, tamanho, raridade, tipos de dano) é
// traduzido no cliente, por src/modules/transformation-statblock/i18n.ts.

import { searchAonRaw } from './aon.js'
import { parseCreatureStatblock, saveUpgradesOf } from './creature-parse.js'
import { parseCreatureShield } from './shield-parse.js'
import { searchCustomCreatures } from './custom-creatures.js'

const AON_BASE = 'https://2e.aonprd.com'

/** Criaturas com variantes trazem arrays (`hp: [40, 55]`). Vale a primeira. */
export function firstNumber(value, fallback = 0) {
  const raw = Array.isArray(value) ? value[0] : value
  const n = typeof raw === 'string' ? parseInt(raw, 10) : raw
  return Number.isFinite(n) ? n : fallback
}

/**
 * `resistance`/`weakness` são objetos `{ tipo: valor }`, mas o valor às vezes é
 * texto com ressalva ("5 (except cold iron)"). O que não vira número puro sai
 * como nota — a ferramenta nunca inventa um número que o GM não conferiu.
 */
export function splitDefense(raw, label, notes) {
  const out = {}
  if (!raw || typeof raw !== 'object') return out
  for (const [type, value] of Object.entries(raw)) {
    const n = typeof value === 'number' ? value : parseInt(String(value), 10)
    const clean = String(value).trim()
    if (Number.isFinite(n) && /^\d+$/.test(clean)) {
      out[type.toLowerCase()] = n
    } else {
      notes.push(`${label} ${type} ${clean}`)
    }
  }
  return out
}

export function toArray(value) {
  if (Array.isArray(value)) return value.filter(Boolean)
  return value ? [value] : []
}

/** Entradas pré-Remaster apontam para a versão nova por `remaster_id`. */
export const isLegacy = (source) =>
  (Array.isArray(source?.remaster_id) && source.remaster_id.length > 0)
  || (Array.isArray(source?.remaster_name) && source.remaster_name.length > 0)

function normalize(hit) {
  const s = hit?._source
  if (!s || !s.name) return null

  const defenseNotes = []
  const resistances = splitDefense(s.resistance, 'resistência', defenseNotes)
  const weaknesses = splitDefense(s.weakness, 'fraqueza', defenseNotes)

  const url = String(s.url || '')

  return {
    name: s.name,
    level: firstNumber(s.level, 0),
    hp: firstNumber(s.hp ?? s.hp_raw, 0),
    ac: firstNumber(s.ac, 0),
    perception: firstNumber(s.perception, 0),
    saves: {
      fort: firstNumber(s.fortitude_save, 0),
      ref: firstNumber(s.reflex_save, 0),
      will: firstNumber(s.will_save, 0),
    },
    traits: toArray(s.trait),
    size: toArray(s.size)[0] || null,
    rarity: s.rarity || null,
    family: s.creature_family || null,
    resistances,
    weaknesses,
    immunities: toArray(s.immunity).map(i => String(i).toLowerCase()),
    defenseNotes,
    // Dureza/PV/BT do escudo que ela carrega, quando a prosa diz. Sem isso, o GM
    // define à mão no cartão.
    shield: parseCreatureShield(s.text),
    // Evasion e afins: o automático da Iniciativa ajusta o grau da salvaguarda ou avisa o mestre.
    saveUpgrades: saveUpgradesOf(s.name, parseCreatureStatblock(s.markdown)?.abilities),
    speed: s.speed && typeof s.speed === 'object' ? s.speed : {},
    source: s.primary_source || null,
    url: url.startsWith('http') ? url : AON_BASE + url,
  }
}

/**
 * Busca criaturas por nome, por faixa de nível, ou pelos dois.
 *
 * A mesma criatura aparece várias vezes no índice: a versão legacy (Bestiary) e
 * as reimpressões remaster. Descarta a legacy e mantém só a primeira ocorrência
 * de cada nome — quem procura "goblin warrior" quer uma linha, não três. Por
 * isso busca mais acertos do que devolve: a deduplicação come parte deles.
 *
 * `total` é o número de acertos ANTES da deduplicação, e serve só para avisar
 * quem varre uma faixa inteira ("mostrando 12 de 656") — não é a contagem exata
 * de criaturas distintas.
 *
 * **Paginação**: o cursor é `offset`, contado em **acertos do índice**, não em
 * criaturas devolvidas — justamente porque a deduplicação faz os dois números
 * divergirem. Quem quer a página seguinte manda de volta o `nextOffset`
 * recebido. `hasMore` é a resposta confiável para "acabou?": `total` é anterior
 * à deduplicação e sozinho mentiria nos dois sentidos.
 *
 * Como a deduplicação é por página, dois nomes iguais podem cair em páginas
 * diferentes; quem acumula páginas deve deduplicar por nome ao concatenar.
 *
 * @returns {Promise<{results: object[], total: number, nextOffset: number, hasMore: boolean}>}
 */
export async function resolveCreatures(
  query,
  limit = 8,
  { minLevel = null, maxLevel = null, offset = 0 } = {},
) {
  const size = Math.min(Math.max(limit, 1), 50)
  const from = Math.max(parseInt(offset, 10) || 0, 0)
  const term = String(query || '').trim()

  const filters = []
  const range = {}
  if (Number.isFinite(minLevel)) range.gte = minLevel
  if (Number.isFinite(maxLevel)) range.lte = maxLevel
  if (Object.keys(range).length > 0) filters.push({ range: { level: range } })

  // Com termo, manda a relevância. Sem termo, a relevância é igual para todo
  // mundo e só uma ordenação explícita dá uma lista estável e navegável.
  const sort = term ? null : [{ level: 'asc' }, { 'name.keyword': 'asc' }]

  const fetchSize = size * 3
  const { hits, total } = await searchAonRaw({
    query: term,
    category: 'creature',
    limit: fetchSize,
    from,
    filters,
    sort,
  })

  const seen = new Set()
  const results = []
  // As criaturas do GM entram no topo da primeira página (as seguintes não as repetem).
  if (from === 0) {
    for (const creature of searchCustomCreatures(term, { minLevel, maxLevel }, normalize)) {
      seen.add(creature.name.toLowerCase())
      results.push(creature)
    }
  }
  // Quantos acertos do índice esta página consumiu — é o que avança o cursor.
  let consumed = 0
  for (const hit of hits) {
    consumed += 1
    if (isLegacy(hit?._source)) continue
    const creature = normalize(hit)
    if (!creature) continue
    const key = creature.name.toLowerCase()
    if (seen.has(key)) continue
    seen.add(key)
    results.push(creature)
    if (results.length >= size) break
  }

  // Menos acertos que o pedido significa que o índice entregou tudo o que tinha
  // a partir de `from`; aí só sobra o que este laço deixou para trás.
  const exhausted = hits.length < fetchSize
  const hasMore = consumed < hits.length || (!exhausted && from + hits.length < total)

  return { results, total, nextOffset: from + consumed, hasMore }
}
