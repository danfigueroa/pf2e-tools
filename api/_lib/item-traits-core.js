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

// "The potion restores 2d8+5 Hit Points", "you regain 75 Hit Points", "you recover 2d10 Hit Points". Exige "you" ou "and" antes de
// regain/recover: "each creature regains 2 Hit Points every minute" (Healing Vapor) não é cura na hora.
const AMOUNT = '(\\d+(?:\\s*d\\s*\\d+)?(?:\\s*[+-]\\s*\\d+)?)\\s+Hit Points'
const HEALING_RE = new RegExp(`(?:\\brestores?|(?:\\byou(?:\\s+immediately)?|\\band)\\s+(?:regain|recover))\\s+${AMOUNT}(?!\\s+(?:every|each|per)\\b)`, 'i')
/** Elixir of Rejuvenation: PV cheio. */
const FULL_RE = /\brestored to your maximum Hit Points/i
/** Lover's Knot: "If you have the Battle Medicine feat, you instead regain 2d6+7 Hit Points." */
const FEAT_RE = new RegExp(`If you have the \\[?([A-Z][^\\]\\n(]{2,40}?)\\]?(?:\\([^)]*\\))? feat, you instead regain\\s+${AMOUNT}`, 'i')
/** Bonebloom Rose: "you gain 40 temporary Hit Points". */
const TEMP_RE = /\byou gain (\d+) temporary Hit Points/i

const TIER = '(?:Lesser|Moderate|Greater|Major|True|Supreme)'
/** "Hero's Plate (Greater)" e "Greater Hero's Plate" → "Hero's Plate". */
const familyName = (name) => name.replace(new RegExp(`\\s*\\(${TIER}\\)$|^${TIER}\\s+`, 'i'), '')

const norm = (name) => String(name || '').trim().toLowerCase()

/** O que o item devolve a quem o usa, só com o traço Healing: `healing` é a fórmula, ou 'max' (PV cheio). */
export function healingOf(source, traits) {
  if (!traits.some((t) => norm(t) === 'healing')) return { healing: null }
  const texts = [source.summary, source.text, source.markdown].map((t) => String(t || ''))
  const first = (re) => texts.map((t) => re.exec(t)).find(Boolean)
  const tight = (s) => s.replace(/\s+/g, '')
  const [heal, feat, temp] = [HEALING_RE, FEAT_RE, TEMP_RE].map(first)
  return {
    healing: heal ? tight(heal[1]) : first(FULL_RE) ? 'max' : null,
    ...(feat ? { healingFeat: { feat: feat[1], formula: tight(feat[2]) } } : {}),
    ...(temp ? { tempHp: Number(temp[1]) } : {}),
  }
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
      ...healingOf(s, traits),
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
export const resolveItemTraits = (names) => cachedLookup('items:v3', names, resolveItemTraitsUncached)
