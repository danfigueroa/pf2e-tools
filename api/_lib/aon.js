// Funções compartilhadas para busca no Archives of Nethys

import { translationOk } from './text-checks.js'
import { createHash } from 'node:crypto'
import { supabase } from './supabase.js'

export const AON_SEARCH_URL = 'https://elasticsearch.aonprd.com/aon/_search'

// Cache em memória (nota: cada invocação serverless pode ter seu próprio cache)
const cache = new Map()

// Modelo de link da AON nos campos `*_raw` ("5-foot {{rules 2387 \"emanation\"}}"): fica só o texto do link.
export function resolveAonTemplates(text) {
  return String(text).replace(/\{\{[a-zA-Z]+ \d+ "([^"]*)"\}\}/g, '$1')
}

// Limpa texto do AON removendo tags e entidades HTML
export function cleanAonText(text) {
  if (!text) return ''
  return resolveAonTemplates(text)
    // Inserir pontuação ao fechar blocos para que itens de lista/parágrafo não fiquem
    // colados (ex.: "<li>1</li><li>2</li>" não vire "1 2" sem separador semântico)
    .replace(/<\/(li|p|h[1-6]|tr|td|th|div)>/gi, '. ')
    .replace(/<br\s*\/?>(?!\s*<)/gi, '. ')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&[a-z]+;/gi, ' ')
    .replace(/\.\s*\.\s*/g, '. ')
    .replace(/\s+/g, ' ')
    .trim()
}

// Extrai a descrição principal removendo metadados
export function extractMainDescription(text, maxLength = 2000) {
  if (!text) return ''

  // AON separa o bloco de metadados da descrição com <hr> (campo `markdown`)
  // ou com "---" (campo `text`, onde o separador vem inline, sem quebra de linha).
  // Split aqui ANTES de cleanAonText para não precisar remover campos via regex.
  // Só o PRIMEIRO separador divide: os seguintes (ex.: antes de "Heightened")
  // fazem parte da descrição e são preservados.
  const sepMatch = text.match(/<hr\s*\/?>|(?:^|\s)-{3,}(?:\s|$)/i)
  const hasSeparator = Boolean(sepMatch)
  if (sepMatch) {
    text = text.substring(sepMatch.index + sepMatch[0].length)
  }

  let cleaned = cleanAonText(text)

  // Fallback para entradas SEM separador: remove os campos de metadados por
  // rótulo. É heurístico e perigoso — rótulos como "Target", "Range", "Cast" e
  // "Trigger" também ocorrem em prosa legítima ("If the target is…"), e aí o
  // regex come o resto da frase. Por isso só roda quando não houve separador.
  if (!hasSeparator) {
    cleaned = cleaned
      .replace(/\bPré-requisitos?\b:?\s*[^.]+\./gi, '')
      .replace(/\bPrerequisites?\b:?\s*[^.]+\./gi, '')
      .replace(/\bFrequen(?:cy|cia)\b:?\s*[^.]+\./gi, '')
      .replace(/\bTriggers?\b:?\s*[^.]+\./gi, '')
      .replace(/\bGatilhos?\b:?\s*[^.]+\./gi, '')
      .replace(/\bCast\b:?\s+[^.]+\.?\s*/gi, '')
      .replace(/\bTraditions?\b:?\s+[^.\n]+\.?\s*/gi, '')
      .replace(/\bBloodlines?\b:?\s+[^.\n]+\.?\s*/gi, '')
      .replace(/\bSubclasses?\b:?\s+[^.\n]+\.?\s*/gi, '')
      .replace(/\bRange\b:?\s+[^.\n]+\.?\s*/gi, '')
      .replace(/\bArea\b:?\s+[^.\n]+\.?\s*/gi, '')
      .replace(/\bTargets?\b:?\s+[^.\n]+\.?\s*/gi, '')
      .replace(/\bDuration\b:?\s+[^.\n]+\.?\s*/gi, '')
      .replace(/\b(?:Saving Throw|Defense)\b:?\s+[^.\n]+\.?\s*/gi, '')
      .replace(/\bComponents?\b:?\s+[^.\n]+\.?\s*/gi, '')
  }

  // Limpeza sempre segura (refs bibliográficas, separadores, resíduos)
  cleaned = cleaned
    // Source/Fonte com livro + "pg./p. NN" — alta confiança
    .replace(/\b(?:Fonte|Source)s?:?\s+[^.\n]+?\s+p(?:g)?\.\s*\d+\s*/gi, ' ')
    // Source/Fonte com livro terminado por separador --- ou em-dash
    .replace(/\b(?:Fonte|Source)s?:?\s+[^.\n]+?(?=\s*(?:---+|[—–]+))/gi, ' ')
    // Source/Fonte: <livro>. (com colon e ponto final)
    .replace(/^(Fonte|Source):?\s*[^.]+\./i, '')
    .replace(/\b(Fonte|Source)\s+[A-Z][^.]+\.\s*/g, '')
    // Refs de página soltas
    .replace(/\bp(?:g)?\.\s*\d+\s*/g, '')
    .replace(/\b\d+\.\d+\s*/g, '')
    // Referências a livros do PF2e (ex.: "Player Core 2 250", "Core Rulebook 320")
    .replace(/\b(Player Core|Core Rulebook|Advanced Player'?s? Guide|Secrets of Magic|Guns and Gears|Dark Archive|Book of the Dead|Rage of Elements|Treasure Vault|Gamemastery Guide|Bestiary(?:\s\d)?)(?:\s\d)?\s+\d{1,4}\b/gi, '')
    .replace(/\b(PFS|Standard|Limited|Restricted)\b/gi, '')
    .replace(/(Leads to|Leva a)\.{3}[^.]*\.?/gi, '')
    // Separadores temáticos (--- e em/en-dash)
    .replace(/\s*-{2,}\s*/g, ' ')
    .replace(/\s*[—–]+\s*/g, ' ')
    // Remove marcadores de lista órfãos: "1." / "1)" no início, ou após ponto/quebra
    // (somente quando seguidos de letra maiúscula — evita atingir "1d6", "+2", "5 feet")
    .replace(/(^|[.;:!?]\s)\d{1,2}[.)]\s+(?=[A-ZÁÉÍÓÚÂÊÔÃÕ])/g, '$1')
    // Número órfão no início (resíduo de "Source ... pg." ou ref de livro removida)
    .replace(/^\s*\d{1,4}\s+(?=[A-ZÁÉÍÓÚÂÊÔÃÕ])/, '')
    .replace(/\s+/g, ' ')
    .trim()

  if (cleaned.length > maxLength) {
    cleaned = cleaned.substring(0, maxLength - 3) + '...'
  }

  return cleaned
}

/**
 * Busca crua no Elasticsearch do AON.
 *
 * Existe separada de `searchAon` porque o gerenciador de iniciativa precisa de
 * duas coisas que a busca por nome não usa: filtrar por faixa (nível) SEM
 * termo nenhum, e saber o **total** de acertos — quem varre "todo monstro de
 * nível 3" precisa ser avisado de que está vendo 12 de 656.
 *
 * @param {object} opts
 * @param {string} [opts.query]     termo; vazio vira `match_all`
 * @param {string} [opts.category]  categoria do AON (`creature`, `spell`, …)
 * @param {number} [opts.limit]     tamanho da página
 * @param {object[]} [opts.filters] cláusulas de filtro extras do Elasticsearch
 * @param {object[]} [opts.sort]    ordenação; sem isso vale a relevância
 * @returns {Promise<{hits: object[], total: number}>}
 */
export async function searchAonRaw({ query = '', category = null, limit = 5, from = 0, filters = [], sort = null }) {
  const cacheKey = `raw:${query}:${category}:${limit}:${from}:${JSON.stringify(filters)}:${JSON.stringify(sort)}`
  if (cache.has(cacheKey)) {
    return cache.get(cacheKey)
  }

  try {
    const term = String(query || '').trim()
    const searchBody = {
      size: limit,
      // Paginação: quem varre uma faixa de nível inteira precisa continuar de
      // onde parou, e o ES só oferece isso por `from`.
      from: Math.max(Number(from) || 0, 0),
      query: {
        bool: {
          must: [
            term
              ? {
                  multi_match: {
                    query: term,
                    fields: ['name^10', 'name.keyword^15', 'text', 'markdown'],
                    type: 'best_fields',
                    fuzziness: 'AUTO'
                  }
                }
              : { match_all: {} }
          ]
        }
      }
    }

    const allFilters = [...filters]
    if (category) allFilters.push({ term: { category: category } })
    if (allFilters.length > 0) searchBody.query.bool.filter = allFilters

    // Sem termo não há relevância que ordene nada: o ES devolveria uma ordem
    // arbitrária e a lista mudaria de lugar a cada busca.
    if (sort) searchBody.sort = sort

    const response = await fetch(AON_SEARCH_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(searchBody)
    })

    if (!response.ok) {
      throw new Error(`AON search failed: ${response.status}`)
    }

    const data = await response.json()
    const result = {
      hits: data.hits?.hits || [],
      total: data.hits?.total?.value ?? 0,
    }

    cache.set(cacheKey, result)
    return result
  } catch (error) {
    console.error('AON search error:', error)
    return { hits: [], total: 0 }
  }
}

// Busca no Elasticsearch do AON (por nome, ordenada por relevância)
export async function searchAon(query, category = null, limit = 5) {
  const { hits } = await searchAonRaw({ query, category, limit })
  return hits
}

// Limpa tradução de problemas comuns
export function cleanTranslation(text) {
  if (!text) return ''
  
  let cleaned = text
    .replace(/^(Tradução|Translation|TRADUÇÃO|Aqui está|Here is|Here's|TIPO:[^\n]*|Tradução em português:?|Portuguese:?|Resposta:?)\s*/gi, '')
    .replace(/^["']|["']$/g, '')
    .replace(/^\s*\n+/, '')
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, '')
  
  // Remove caracteres vietnamitas/estranhos
  const charMap = {
    'ỹ': 'y', 'Ỹ': 'Y', 'ỳ': 'y', 'Ỳ': 'Y', 'ỷ': 'y', 'ỵ': 'y',
    'ẵ': 'ã', 'Ẵ': 'Ã', 'ặ': 'a', 'Ặ': 'A', 'ắ': 'á', 'ằ': 'à', 'ẳ': 'a', 'ẫ': 'ã',
    'ề': 'ê', 'Ề': 'Ê', 'ể': 'ê', 'Ể': 'Ê', 'ễ': 'ê', 'ệ': 'ê', 'ế': 'é',
    'ị': 'i', 'Ị': 'I', 'ỉ': 'i', 'ĩ': 'i',
    'ọ': 'o', 'Ọ': 'O', 'ỏ': 'o', 'ố': 'ô', 'ồ': 'ô', 'ổ': 'ô', 'ỗ': 'ô', 'ộ': 'ô',
    'ụ': 'u', 'Ụ': 'U', 'ử': 'u', 'Ử': 'U', 'ũ': 'u', 'ủ': 'u', 'ứ': 'u', 'ừ': 'u',
    'ơ': 'o', 'Ơ': 'O', 'ư': 'u', 'Ư': 'U', 'ờ': 'o', 'ớ': 'o', 'ở': 'o',
  }
  
  cleaned = cleaned.replace(/[\u1E00-\u1EFF]/g, (char) => charMap[char] || '')
  
  // Corrige espaçamento letra por letra
  cleaned = cleaned.replace(/\b([a-záàâãéêíóôõúç])\s+([a-záàâãéêíóôõúç])\s+([a-záàâãéêíóôõúç])\s+([a-záàâãéêíóôõúç])\s+([a-záàâãéêíóôõúç])(\s+[a-záàâãéêíóôõúç])*/gi, (match) => {
    return match.replace(/\s+/g, '')
  })
  
  // Ênfase markdown: alguns modelos "enfeitam" a tradução (ex.: "*Strike*") e a
  // UI renderiza texto puro, então os asteriscos apareceriam literais.
  cleaned = cleaned
    .replace(/\*\*([^*\n]+)\*\*/g, '$1')
    .replace(/(^|[\s(])\*([^*\n]+)\*(?=[\s.,;:!?)]|$)/g, '$1$2')
    .replace(/(^|[\s(])_([^_\n]+)_(?=[\s.,;:!?)]|$)/g, '$1$2')

  cleaned = cleaned.replace(/[ỹỳỷỵ]+/g, 'y')
  cleaned = cleaned.replace(/(.)\1{3,}/g, '$1$1')
  cleaned = cleaned.replace(/\s{2,}/g, ' ')
  
  return cleaned.trim()
}

// ---- Provedores de LLM ------------------------------------------------------
// Todos os provedores usados aqui expõem a MESMA API (compatível com OpenAI):
// POST /chat/completions com `Authorization: Bearer`. Trocar de provedor é
// trocar URL + chave, não formato.
const PROVIDERS = {
  gemini: {
    url: 'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions',
    envKey: 'GEMINI_API_KEY',
    // Free tier: 15 RPM, 500 RPD, 250k TPM. O gargalo é o RPM — daí o intervalo.
    minIntervalMs: 4200,
  },
  groq: {
    url: 'https://api.groq.com/openai/v1/chat/completions',
    envKey: 'GROQ_API_KEY',
    // Free tier: 30 RPM e 1000 RPD, mas o teto real é 8.000 TPM — bem apertado
    // para uma ficha inteira. Por isso é fallback, não primário.
    minIntervalMs: 800,
  },
}

// Há alguma credencial configurada? Usado pelos handlers como gate: sem chave
// nenhuma, o texto volta em inglês em vez de ficar tentando traduzir.
export function hasTranslationKey() {
  return Boolean(promptRunner) || Object.values(PROVIDERS).some(p => Boolean(process.env[p.envKey]))
}

// Responde os prompts no lugar dos provedores; só os scripts de carga instalam (`scripts/translation-spool.mjs`).
// `fn(prompt)` devolve o texto ou null; `fn.reject(prompt)`, se existir, ouve a resposta que a validação recusou.
let promptRunner = null
export function setPromptRunner(fn) {
  promptRunner = fn
}

// ---- Fila de chamadas, POR PROVEDOR -----------------------------------------
// Serializa e espaça as chamadas para respeitar o rate limit. Sem isso, cargas
// em lote ("Carregar todas") disparam dezenas de traduções em rajada e quase
// todas caem em 429 → fallback EN. Uma fila por provedor porque o intervalo do
// Gemini (4,2s) não tem por que atrasar o Groq (0,8s).
const queues = new Map()

function scheduleCall(providerName, fn) {
  let q = queues.get(providerName)
  if (!q) {
    q = { chain: Promise.resolve(), lastAt: 0 }
    queues.set(providerName, q)
  }
  const run = async () => {
    const wait = q.lastAt + PROVIDERS[providerName].minIntervalMs - Date.now()
    if (wait > 0) await new Promise(r => setTimeout(r, wait))
    q.lastAt = Date.now()
    return fn()
  }
  const p = q.chain.then(run, run)
  q.chain = p.catch(() => {})
  return p
}

// Uma chamada de chat completion. Já entra na fila do provedor — quem chama não
// precisa (nem deve) agendar por fora.
export async function callChat(prompt, { provider = 'groq', model, maxTokens = 4096, temperature = 0.3, extraBody } = {}) {
  const cfg = PROVIDERS[provider]
  if (!cfg) {
    throw Object.assign(new Error(`Provedor desconhecido: ${provider}`), { badModel: true })
  }

  const apiKey = process.env[cfg.envKey]
  // Sem chave, este provedor simplesmente não existe para esta instalação.
  // `badModel` faz a cadeia pular para o próximo item sem esperar — é o que
  // permite rodar só com GROQ_API_KEY, só com GEMINI_API_KEY, ou com as duas.
  // Checado ANTES da fila para não gastar o intervalo à toa.
  if (!apiKey) {
    throw Object.assign(new Error(`${cfg.envKey} não configurada`), { badModel: true })
  }

  return scheduleCall(provider, async () => {
    const response = await fetch(cfg.url, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model,
        messages: [{ role: 'user', content: prompt }],
        max_tokens: maxTokens,
        temperature,
        ...(extraBody || {}),
      })
    })

    if (!response.ok) {
      const transient = response.status === 429 || response.status >= 500
      // 400/404 = modelo inválido, descontinuado, ou parâmetro não suportado.
      // NÃO é transitório (esperar não ajuda), mas também não pode abortar a
      // cadeia: o próximo provedor pode estar ativo. Foi exatamente isso que
      // travou tudo em inglês quando o Groq aposentou o llama-3.3-70b-versatile.
      const badModel = response.status === 400 || response.status === 404
      const retryAfter = Number(response.headers.get('retry-after')) || 0
      throw Object.assign(
        new Error(`${provider} ${response.status} (${model})`),
        { transient, badModel, status: response.status, retryAfter },
      )
    }

    const data = await response.json()
    return data.choices?.[0]?.message?.content?.trim()
  })
}

// Cadeia de fallback: qualidade primeiro, capacidade depois.
// Nenhum modelo se repete: se um falhar (RPD esgotado, pico), o próximo é outro
// modelo, com outra cota, em vez de esperar de novo pelo mesmo.
// ATENÇÃO: provedores aposentam modelos sem aviso. Se TODOS os itens desta lista
// devolverem 404, nada é traduzido e a ficha inteira volta em inglês. Confira em
// https://ai.google.dev/gemini-api/docs/models e GET https://api.groq.com/openai/v1/models
// Cada modelo do Gemini tem a própria cota diária: o 3.5 Flash-Lite dobra o que a carga em lote traduz por dia.
// O 3.1 não precisa "pensar" para traduzir (os tokens de raciocínio saem do max_tokens); o 3.5 recusa o 'none'.
// Testados e fora: Gemma 4 (lento, devolve o raciocínio, deixa "Will save") e Qwen no Groq (converte pés em metros).
const TRANSLATION_CHAIN = [
  { provider: 'gemini', model: 'gemini-3.1-flash-lite', extraBody: { reasoning_effort: 'none' } },
  { provider: 'gemini', model: 'gemini-3.5-flash-lite' },
  { provider: 'groq', model: 'openai/gpt-oss-120b' },
  { provider: 'groq', model: 'openai/gpt-oss-20b' },
]

// Roda um prompt percorrendo a cadeia. `validate` rejeita respostas suspeitas
// (truncamento, marcadores perdidos) e força o próximo item. Devolve null quando
// tudo falha — quem chama decide o fallback (normalmente: manter o inglês e
// marcar translationPending).
// `clean: false` desliga o cleanTranslation — obrigatório para prompts que
// pedem JSON, que a limpeza de prosa (aspas, repetições, espaços) corromperia.
export async function runChainedPrompt(prompt, { maxTokens = 4096, validate, clean = true } = {}) {
  if (promptRunner) {
    const raw = await promptRunner(prompt)
    const out = raw && (clean ? cleanTranslation(raw) : raw)
    // Como o último modelo da cadeia: a resposta recusada volta mesmo assim, e quem chama confere trecho a trecho.
    if (out && validate && !validate(out)) promptRunner.reject?.(prompt, out)
    return out || null
  }
  for (let i = 0; i < TRANSLATION_CHAIN.length; i++) {
    const isLast = i === TRANSLATION_CHAIN.length - 1
    const { provider, model, extraBody } = TRANSLATION_CHAIN[i]
    try {
      const raw = await callChat(prompt, { provider, model, maxTokens, extraBody })
      if (!raw) throw Object.assign(new Error('Resposta vazia'), { transient: true })
      const out = clean ? cleanTranslation(raw) : raw
      if (validate && !validate(out) && !isLast) continue
      return out
    } catch (error) {
      if ((error?.transient || error?.badModel) && !isLast) {
        if (error.badModel) {
          console.error(`Indisponível: ${provider}/${model} (${error.message}) — tentando o próximo`)
          // Pula repetições do mesmo par provedor+modelo: a lista pode repetir
          // um item para dar 2ª chance a falha transitória, nunca a um 404.
          while (i + 1 < TRANSLATION_CHAIN.length
            && TRANSLATION_CHAIN[i + 1].provider === provider
            && TRANSLATION_CHAIN[i + 1].model === model) i++
          continue
        }
        // 429: respeita o retry-after do provedor (com teto para não estourar o
        // timeout serverless); demais falhas transitórias esperam pouco.
        const waitMs = error?.status === 429
          ? Math.min((error.retryAfter || 2.5) * 1000, 4000)
          : 400
        await new Promise(r => setTimeout(r, waitMs))
        continue
      }
      console.error('Translation error:', error?.message || error)
      return null
    }
  }
  return null
}

const TRANSLATION_PREAMBLE = 'Traduza para português brasileiro o texto de RPG Pathfinder 2e abaixo. Traduza TODA a prosa, inclusive graus de proficiência (trained → treinado, expert → perito, master → mestre, legendary → lendário) e vocabulário comum ("skill" → "perícia", "check" → "teste", "damage" → "dano"). Mantenha em inglês APENAS os nomes próprios (de magias, talentos, criaturas e livros) e os nomes de ações e condições do sistema: Strike, Stride, Step, Seek, Interact, Escape, Grapple, Demoralize, flat-footed, off-guard, flanking, grabbed, prone, frightened. Escreva em texto puro, sem NENHUMA formatação markdown (nada de *, ** ou _).'

// `translationEnabled` é o gate (ver hasTranslationKey): as chaves em si vêm do
// env, por provedor, dentro do callChat.
export async function translateToPortuguese(text, translationEnabled) {
  if (!text || !translationEnabled) return text

  const prompt = `${TRANSLATION_PREAMBLE} Retorne APENAS a tradução, sem explicações:\n\n${text}`
  // Curta demais (truncada) ou reprovada nas conferências: o próximo modelo da cadeia tenta.
  const out = await runChainedPrompt(prompt, {
    validate: t => t.length >= text.length * 0.3 && translationOk(text, t.trim()),
  })
  return out || text
}

// Traduz VÁRIOS trechos numa única chamada, usando marcadores <<N>>. Uma chamada
// por item (em vez de uma por campo) é o que mantém uma ficha inteira dentro do
// rate limit do tier gratuito.
//
// Devolve um array do mesmo tamanho da entrada: a tradução de cada trecho ou
// `null` quando o marcador não voltou / veio curto demais. Nunca devolve
// tradução parcial de um trecho — na dúvida, null e o chamador mantém o EN.
//
// Passa antes pelo cache compartilhado (ver `readTranslations`): só o que
// nenhum aparelho da mesa traduziu ainda vai para o LLM.
export async function translateSegments(segments, translationEnabled) {
  const out = segments.map(() => null)
  if (!translationEnabled) return out

  const present = segments
    .map((s, i) => ({ i, en: String(s || '').trim() }))
    .filter(x => x.en.length > 0)
  if (present.length === 0) return out

  const keys = present.map(x => translationKey(x.en))
  const cached = await readTranslations(keys)
  const missing = []
  present.forEach((x, n) => {
    if (cached[n]) out[x.i] = cached[n]
    else missing.push({ ...x, key: keys[n] })
  })
  if (missing.length === 0) return out

  const fresh = await translateFresh(missing)
  const toSave = []
  missing.forEach((x, n) => {
    if (!fresh[n]) return
    out[x.i] = fresh[n]
    toSave.push({ key: x.key, en: x.en, pt: fresh[n] })
  })
  await writeTranslations(toSave)
  return out
}

/** A chamada ao LLM de `translateSegments`, só com o que faltou no cache. Alinhado a `present`. */
async function translateFresh(present) {
  const out = present.map(() => null)

  if (present.length === 1) {
    const { en } = present[0]
    const translated = await translateToPortuguese(en, true)
    if (translated && translated !== en && translated.trim().length >= en.length * 0.4 && translationOk(en, translated.trim())) {
      out[0] = translated.trim()
    }
    return out
  }

  const body = present.map((x, n) => `<<${n + 1}>>\n${x.en}`).join('\n\n')
  const prompt = `${TRANSLATION_PREAMBLE} O conteúdo está dividido em ${present.length} segmentos; cada um começa com um marcador <<N>> em linha própria. Devolva os ${present.length} segmentos na MESMA ordem, cada um precedido pelo seu marcador <<N>> idêntico, sem comentários ou explicações:\n\n${body}`

  // Trecho com número trocado (pés em metros), inglês sobrando ou igual ao original reprova: o próximo modelo tenta, e o
  // que seguir reprovado volta null (fica em inglês, `translationPending`, e não entra no cache).
  const accepted = (t, x) => Boolean(t) && t.length >= x.en.length * 0.4 && translationOk(x.en, t)
  const raw = await runChainedPrompt(prompt, {
    maxTokens: 8192,
    validate: t => countMarkers(t, present.length) === present.length
      && splitMarkers(t, present.length).every((p, n) => accepted(p, present[n])),
  })
  if (!raw) return out

  const parts = splitMarkers(raw, present.length)
  present.forEach((x, n) => {
    if (accepted(parts[n], x)) out[n] = parts[n]
  })
  return out
}

// --- Cache compartilhado de traduções -----------------------------------------
//
// O cache em memória morre com a função serverless e o `localStorage` é de um
// aparelho só: cada jogador, em cada aparelho novo, pagava de novo a tradução
// das mesmas magias — no tempo (4,2 s entre chamadas do Gemini free) e na cota
// da mesa inteira. Aqui a tradução fica no Postgres (tabela `translations`, sem
// prazo de validade — no Redis eram 180 dias), e só a primeira pessoa espera
// pelo LLM. É global de propósito: vale para todas as mesas.
//
// A chave é o hash do TEXTO em inglês, não o nome do item: se o AON mudar a
// prosa, a chave muda junto e nada velho é servido; e a parte barata (parse,
// heightening, números da magia) continua sendo refeita a cada pedido — só o
// LLM é poupado. O preâmbulo entra no hash, então mexer no prompt invalida
// tudo sozinho. Mudou o `cleanTranslation` ou o formato da saída? Suba a
// `TRANSLATION_CACHE_VERSION`.
//
// Só entra aqui o que passou na validação de `translateFresh` (tradução
// completa): falha devolve null, o chamador marca `translationPending`, e nada
// em inglês é gravado. Custo: 1 SELECT por chamada; o UPSERT só quando o LLM rodou.
//
// A gravação NUNCA sobrescreve (`ignoreDuplicates`): uma tradução corrigida à
// mão (`source = 'human'`) não pode ser trocada pela do LLM numa corrida.

const TRANSLATION_CACHE_VERSION = 1
const translationMemory = new Map()
// Cada chave tem 40 caracteres, e a lista vai na URL do PostgREST.
const TRANSLATION_READ_CHUNK = 100

/** O sha1 em hex — a chave da tabela `translations` (no Redis tinha o prefixo `pf2e:tr:`). */
function translationKey(en) {
  return createHash('sha1')
    .update(`${TRANSLATION_CACHE_VERSION}\n${TRANSLATION_PREAMBLE}\n${en}`)
    .digest('hex')
}

/** Traduções já feitas, na ordem de `keys` (null = ninguém traduziu ainda). */
async function readTranslations(keys) {
  const db = supabase()
  if (!db) return keys.map(k => translationMemory.get(k) ?? null)
  try {
    const found = new Map()
    for (let i = 0; i < keys.length; i += TRANSLATION_READ_CHUNK) {
      const { data, error } = await db
        .from('translations')
        .select('key, pt')
        .in('key', keys.slice(i, i + TRANSLATION_READ_CHUNK))
      if (error) throw error
      for (const row of data) found.set(row.key, row.pt)
    }
    return keys.map(k => found.get(k) ?? null)
  } catch (error) {
    // Cache fora do ar não pode impedir a tradução: vira só um miss.
    console.error('[translation-cache] Falha ao ler:', error)
    return keys.map(() => null)
  }
}

/** `rows`: `{ key, en, pt }`. */
async function writeTranslations(rows) {
  if (rows.length === 0) return
  const db = supabase()
  if (!db) {
    for (const { key, pt } of rows) translationMemory.set(key, pt)
    return
  }
  const { error } = await db.from('translations').upsert(rows, { onConflict: 'key', ignoreDuplicates: true })
  if (error) console.error('[translation-cache] Falha ao gravar:', error)
}

function markerHits(text, count) {
  const re = /<<\s*(\d+)\s*>>/g
  const hits = []
  let m
  while ((m = re.exec(text)) !== null) {
    const n = Number(m[1])
    if (n >= 1 && n <= count) hits.push({ n, end: re.lastIndex, start: m.index })
  }
  return hits
}

function countMarkers(text, count) {
  return new Set(markerHits(text, count).map(h => h.n)).size
}

function splitMarkers(text, count) {
  const parts = new Array(count).fill(null)
  const hits = markerHits(text, count)
  hits.forEach((h, idx) => {
    const stop = idx + 1 < hits.length ? hits[idx + 1].start : text.length
    parts[h.n - 1] = text.slice(h.end, stop).trim()
  })
  return parts
}

// Gera descrição quando o item não é encontrado no AON.
export async function generateFallbackDescription(name, itemType, translationEnabled) {
  if (!name || !translationEnabled) return null

  const typeLabel = {
    feat: 'talento',
    spell: 'magia',
    'class-feature': 'habilidade de classe',
    special: 'habilidade especial',
  }[itemType] || 'habilidade'

  const prompt = `Em 1-2 frases curtas em português brasileiro, descreva o que é "${name}" no RPG Pathfinder 2e (${typeLabel}). Seja direto e objetivo. Retorne APENAS a descrição, sem formatação.`

  const result = await runChainedPrompt(prompt, { maxTokens: 256 })
  if (!result || result.length < 10) return null
  return result
}

export function getCache() {
  return cache
}

export function clearCache() {
  cache.clear()
  // O do banco não: é de todas as mesas. Para jogá-lo fora, suba a TRANSLATION_CACHE_VERSION.
  translationMemory.clear()
}

