// Resolução de magia única e compartilhada entre as funções serverless
// (api/spells.js, api/spell.js) e o servidor de dev (server/index.mjs).
// Busca no AON, parseia a estrutura em EN (aon-parse.js), traduz SÓ a prosa
// com validação anti-truncamento e devolve payload estruturado.

import { cleanAonText, translateSegments, generateFallbackDescription } from './aon.js'
import { translateMetadata } from './metadata-i18n.js'
import { numbersOf, shortFieldEnglish } from './text-checks.js'
import { parseAonText } from './aon-parse.js'
import { bestAonHit } from './rules-local.js'
import { extractDamage, translateDamageType, translateHeightenedText } from './spell-parse.js'
import { buildScaling } from './spell-scaling.js'

const TRADITION_KEYWORDS = ['arcane', 'divine', 'occult', 'primal']

function emptySpell(name, description) {
  return {
    name,
    level: null,
    actions: '',
    traits: [],
    range: '',
    area: '',
    targets: '',
    duration: '',
    defense: '',
    description: description || null,
    damage: '',
    damageType: '',
    heightened: {},
    heightenedEntries: [],
  }
}

/** Busca no AON e parseia em EN — a parte barata, sem LLM. */
async function prepareSpell(name, translationEnabled, lang) {
  // O catálogo local primeiro, a AON depois (F10.4): ver `rules-local.js`.
  const best = await bestAonHit(name, ['spell', 'cantrip', 'focus'])

  if (!best) {
    // Magia que a AON não tem fica sem descrição: o texto de uma magia não se inventa.
    return { name, done: emptySpell(name, null) }
  }

  const source = best._source
  const parsed = parseAonText(source.text || '', source.markdown)
  let proseEN = parsed.proseEN
  if (!proseEN) proseEN = cleanAonText(source.markdown || '')

  // Entradas de heightening: o dicionário determinístico resolve a maioria; o
  // que sobra vai para o LLM junto com a prosa.
  // Em inglês o texto da AON vai como está: nem dicionário, nem LLM.
  const heightened = parsed.heightenedEntries.map((entry) => ({
    level: entry.level,
    en: entry.text,
    text: lang === 'en' ? entry.text : translateHeightenedText(entry.text),
  }))

  // Metadados curtos (prefere os campos *_raw do AON, "30 feet" em vez de só "30"). Em português, o dicionário
  // determinístico; o campo que ele deixa misturado ("1 criatura, plus any number of additional criaturas") vai ao LLM.
  const metaEN = {
    range: cleanAonText(source.range_raw || (source.range != null ? String(source.range) : '')),
    area: cleanAonText(source.area_raw || (Array.isArray(source.area) ? source.area.join(', ') : (source.area || ''))),
    targets: cleanAonText(source.targets_raw || source.targets || source.target || ''),
    duration: cleanAonText(source.duration_raw || (source.duration != null ? String(source.duration) : '')),
    defense: cleanAonText(source.saving_throw || source.defense || ''),
  }
  const meta = {}
  const metaLLM = []
  for (const [field, en] of Object.entries(metaEN)) {
    meta[field] = lang === 'en' ? en : translateMetadata(en)
    if (lang !== 'en' && translationEnabled && en && shortFieldEnglish(meta[field], en, source.name || name)) metaLLM.push(field)
  }

  // Trechos que precisam do LLM, na ordem: prosa, heightening, metadados.
  const segments = []
  if (translationEnabled && proseEN) segments.push(proseEN)
  if (translationEnabled) for (const h of heightened) if (!h.text && h.en) segments.push(h.en)
  for (const field of metaLLM) segments.push(metaEN[field])

  return { name, source, parsed, proseEN, heightened, segments, metaEN, meta, metaLLM }
}

/** Monta o payload a partir do que `prepareSpell` achou e das traduções (na ordem de `segments`). */
async function finishSpell(prep, translated, translationEnabled, lang) {
  // Inglês: os metadados e o tipo de dano ficam como a AON os escreve ("30 feet",
  // "basic Reflex", "fire"); em português, o dicionário determinístico de sempre.
  const damageTypeOf = lang === 'en' ? (v) => String(v || '').toLowerCase() : translateDamageType
  const { name, source, parsed, proseEN, heightened, metaEN, meta, metaLLM } = prep
  const { damage, damageTypeEN } = extractDamage(proseEN)
  // Números da prosa e como o heightening mexe em cada um — sobre o EN, antes
  // da tradução. O cliente aplica no rank conjurado (heightening.ts).
  const scaling = buildScaling(proseEN, parsed.heightenedEntries)

  // Se o resultado vier vazio ou suspeito de truncamento, mantém o EN completo —
  // nunca truncar. translationPending marca payloads que ficaram em EN por falha
  // (ex.: 429): server e client NÃO devem cachear, para retraduzirem depois.
  let next = 0
  let translationPending = false
  let description = proseEN
  if (translationEnabled && proseEN) {
    const t = translated[next++]
    if (t && t !== proseEN && t.trim().length >= proseEN.length * 0.4) description = t
    else translationPending = true
  }
  if (!description || description.trim().length < 20) {
    const fallback = await generateFallbackDescription(name, 'spell', translationEnabled)
    if (fallback) description = fallback
  }

  const heightenedEntries = heightened.map((h) => {
    let text = h.text
    if (!text && translationEnabled && h.en) {
      const t = translated[next++]
      if (t && t !== h.en && t.trim().length >= h.en.length * 0.4) text = t
      else translationPending = true
    }
    return { level: h.level, text: text || h.en }
  })

  // Metadado que o LLM não entregou limpo fica com o dicionário (não marca pendência: era o que se servia antes).
  for (const field of metaLLM) {
    const t = translated[next++]?.trim()
    if (t && numbersOf(t) === numbersOf(metaEN[field]) && !shortFieldEnglish(t, metaEN[field], source.name || name)) meta[field] = t
  }

  const allTraits = source.trait || []
  const traditions = source.tradition && source.tradition.length > 0
    ? source.tradition
    : allTraits.filter(t => TRADITION_KEYWORDS.includes((t || '').toLowerCase()))
  const traits = allTraits.filter(t => !TRADITION_KEYWORDS.includes((t || '').toLowerCase()))

  return {
    name: source.name || name,
    // Rank base da magia no AON — o client usa para calcular heightening.
    level: typeof source.level === 'number' ? source.level : null,
    // Padrão de heighten do AON (ex. ["+1"]), quando o texto não for parseável.
    heighten: Array.isArray(source.heighten) && source.heighten.length > 0 ? source.heighten : undefined,
    sourceBook: parsed.sourceBook || undefined,
    actions: source.actions || '',
    traits: traits.length > 0 ? traits : (traditions.length === 0 ? allTraits : []),
    traditions: traditions.length > 0 ? traditions : undefined,
    castComponents: cleanAonText(source.cast_components || source.components || ''),
    range: meta.range,
    area: meta.area,
    targets: meta.targets,
    duration: meta.duration,
    defense: meta.defense,
    description: description || null,
    damage,
    damageType: damageTypeOf(damageTypeEN),
    heightened: {},
    heightenedEntries,
    ...(scaling ? { scaling } : {}),
    ...(translationPending ? { translationPending: true } : {}),
  }
}

/**
 * Várias magias de uma vez. A busca no AON roda em paralelo e a tradução de
 * TODAS vai numa chamada só (marcadores <<N>>, `translateSegments`): o gargalo
 * do "Carregar todas" era o espaço de 4,2 s entre chamadas do Gemini, e uma
 * chamada por magia (mais uma por heightening) custava ~10 s cada.
 * Devolve os payloads na ordem de `names`.
 */
export async function resolveSpells(names, translationEnabled, lang = 'pt') {
  // `lang = 'en'`: o texto da AON, sem tradução nenhuma (nem chamada ao LLM).
  if (lang === 'en') translationEnabled = false
  const preps = await Promise.all(names.map((n) => prepareSpell(n, translationEnabled, lang)))
  const owners = []
  const segments = []
  preps.forEach((prep, i) => {
    for (const seg of prep.segments ?? []) { owners.push(i); segments.push(seg) }
  })
  const translated = segments.length > 0 ? await translateSegments(segments, translationEnabled) : []
  const perSpell = preps.map(() => [])
  translated.forEach((t, k) => perSpell[owners[k]].push(t))
  return Promise.all(preps.map((prep, i) =>
    prep.done ? prep.done : finishSpell(prep, perSpell[i], translationEnabled, lang)))
}

export async function resolveSpell(name, translationEnabled, lang = 'pt') {
  const [spell] = await resolveSpells([name], translationEnabled, lang)
  return spell
}

/**
 * Em inglês a prosa guardada é a da AON: os números (`scaling`) são relidos dela a cada pedido, e uma melhoria no
 * `spell-scaling.js` vale sem subir a `CACHE_VERSION`. A tradução não serve para isso.
 */
export function freshScaling(bag, lang) {
  if (lang !== 'en') return bag
  return Object.fromEntries(Object.entries(bag).map(([name, spell]) => {
    const scaling = spell?.description && spell.scaling ? buildScaling(spell.description, spell.heightenedEntries) : null
    return [name, scaling ? { ...spell, scaling } : spell]
  }))
}
