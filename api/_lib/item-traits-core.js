// Traços dos itens do inventário, DIRETO DO AON E SEM TRADUÇÃO.
//
// Serve ao Inventário da Ficha Virtual: saber quais itens são consumíveis (para
// ganharem o botão de usar) e, nos de cura, qual fórmula rolar. O Pathbuilder
// não ajuda — exporta poção e veneno com o status "Invested", igual a um anel.
//
// **Não passa pela cadeia de tradução**, pelo mesmo motivo de `creature-core.js`
// e `rule-core.js`: o índice já traz `trait`, `level` e `item_subcategory`
// estruturados, e a ficha inteira pediria uma tradução por item só para saber
// se ele é consumível. O inglês aqui é o resultado pretendido.

import { searchAonRaw } from './aon.js'
import { cachedLookup } from './lookup-cache.js'
import { isLegacy, toArray } from './creature-core.js'
import { nameCasts, parseItemCasts } from './item-casts.js'

/** Teto por requisição: um inventário de verdade não chega perto disso. */
export const MAX_ITEM_NAMES = 60

// "The potion restores 2d8+5 Hit Points." / "The elixir restores 3d6+6 Hit Points".
// Só dado com modificador opcional — cura fixa ("restores 5 Hit Points") fica
// de fora, e aí o item é consumido sem cura automática.
const HEALING_RE = /restores?\s+(\d+\s*d\s*\d+(?:\s*[+-]\s*\d+)?)\s+Hit Points/i

const TIER = '(?:Lesser|Moderate|Greater|Major|True|Supreme)'
/** "Hero's Plate (Greater)" e "Greater Hero's Plate" → "Hero's Plate". */
const familyName = (name) => name.replace(new RegExp(`\\s*\\(${TIER}\\)$|^${TIER}\\s+`, 'i'), '')

const norm = (name) => String(name || '').trim().toLowerCase()

/** A fórmula de cura, só para item com o traço Healing. */
function healingFormula(source, traits) {
  if (!traits.some((t) => norm(t) === 'healing')) return null
  for (const text of [source.summary, source.text, source.markdown]) {
    const m = HEALING_RE.exec(String(text || ''))
    if (m) return m[1].replace(/\s+/g, '')
  }
  return null
}

/**
 * Um acerto por nome pedido. O nome vem EXATO do Pathbuilder, então o casamento
 * é por `name.keyword` numa busca só; entre a entrada remaster e a legacy de
 * mesmo nome, vale a remaster.
 *
 * @param {string[]} names
 * @returns {Promise<Record<string, object>>} chaveado pelo nome de ENTRADA
 */
async function resolveItemTraitsUncached(names) {
  const wanted = [...new Set(names.map((n) => String(n || '').trim()).filter(Boolean))]
    .slice(0, MAX_ITEM_NAMES)
  if (wanted.length === 0) return {}

  // Degrau sem entrada própria ("Hero's Plate (Greater)") cai na da família.
  const lookups = [...new Set(wanted.flatMap((n) => [n, familyName(n)]))]
  const { hits } = await searchAonRaw({
    category: 'equipment',
    // Legacy e reimpressões repetem o nome: folga para todas caberem.
    limit: lookups.length * 4,
    filters: [{ terms: { 'name.keyword': lookups } }],
  })

  const byName = new Map()
  for (const hit of hits) {
    const s = hit?._source
    if (!s?.name) continue
    const key = norm(s.name)
    const current = byName.get(key)
    if (!current || (isLegacy(current) && !isLegacy(s))) byName.set(key, s)
  }

  const out = {}
  for (const name of wanted) {
    const s = byName.get(norm(name)) ?? byName.get(norm(familyName(name)))
    if (!s) continue
    const traits = toArray(s.trait).map(String)
    out[name] = {
      name: s.name,
      level: typeof s.level === 'number' ? s.level : null,
      traits,
      subcategory: s.item_subcategory || null,
      consumable: traits.some((t) => norm(t) === 'consumable'),
      healing: healingFormula(s, traits),
      // Custo de ativar/usar ("Single Action", "Two Actions"): é o que o Inventário cobra do turno.
      actions: typeof s.actions === 'string' && s.actions ? s.actions : null,
      // Magias que o item conjura (`item-casts.js`), para o Inventário e a aba Magias.
      casts: parseItemCasts(s, name),
    }
  }
  await nameCasts(Object.values(out), spellsById)
  return out
}

/** Documentos de magia por número da AON. */
async function spellsById(ids) {
  const { hits } = await searchAonRaw({ category: 'spell', limit: ids.length, filters: [{ ids: { values: ids.map((id) => `spell-${id}`) } }] })
  return new Map(hits.map((h) => [Number(String(h._id).replace(/\D/g, '')), h._source]))
}

/** Cada nome vai à AON uma vez só: o resto sai do banco (`lookup-cache.js`). Subiu o formato? Suba a versão. */
export const resolveItemTraits = (names) => cachedLookup('items:v2', names, resolveItemTraitsUncached)
