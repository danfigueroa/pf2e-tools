// Lazy fetch + localStorage cache for AON descriptions.
// Compartilhado entre módulos (PDF e Ficha Virtual). Cada função é uma
// chamada batch de tamanho 1 — o backend já dedupa e cacheia em memória.

import { useSyncExternalStore } from 'react'
import type { FeatDescription, SpellDescription, CompanionStats } from '../pathbuilder/types'
import { stateApi } from './mesa'
import { writeOrMakeRoom } from './deviceStorage'
import { applyFix, subscribeFixes, type FixKind } from './translationFixes'
import { lang, type Lang } from '../i18n'

// v10: talentos/habilidades/itens passaram a ser objetos estruturados e param
// de ser cacheados quando a tradução falha (translationPending). A troca de
// versão descarta as descrições em inglês que a v9 gravou de forma permanente.
// v12: bastões ganharam o bloco `staff` (magias do degrau) e a resolução por
// nome deixou de descartar o qualificador — o que estava em cache aponta para o
// item base ("Staff of Healing" no lugar do Greater) e precisa ser descartado.
// v13: o AON parou de mandar o "---" no `text`; as magias chegavam sem entradas
// de heightening e com o cabeçalho colado na prosa. Agora vêm do `markdown`, com
// `scaling` (os números por rank) — o cache antigo não tem nem um nem outro.
// Os pacotes pré-traduzidos (`public/descriptions/`, e o da ficha publicada) carregam a versão com que foram gerados:
// subir esta constante faz o app ignorar os pacotes até alguém os regerar.
export const CACHE_VERSION = 'v13'

type Kind = 'feat' | 'spell' | 'special' | 'companion' | 'item'

// Backend que respondeu uma vez continua lá: a ficha não precisa perguntar de
// novo a cada vez que a página monta. Falha não é lembrada — o servidor pode
// subir depois (`npm run dev:api`) e a próxima montagem descobre.
let apiAvailable: Promise<boolean> | null = null

export function checkApiAvailable(): Promise<boolean> {
    if (!apiAvailable) {
        apiAvailable = probeApi()
        apiAvailable.then((ok) => { if (!ok) apiAvailable = null })
    }
    return apiAvailable
}

async function probeApi(): Promise<boolean> {
    try {
        const controller = new AbortController()
        const timeoutId = setTimeout(() => controller.abort(), 2000)
        const r = await fetch('/api/health', { signal: controller.signal })
        clearTimeout(timeoutId)
        return r.ok
    } catch {
        return false
    }
}

// Em inglês a descrição é outra (o texto da AON, sem tradução): chave própria. A do
// português é a de sempre, para o cache de cada aparelho continuar valendo.
const LANG_SEGMENT = lang === 'en' ? 'en:' : ''

/**
 * Uma vez por aparelho: tira do cache só as magias com entrada de elevação que o servidor não sabia ler, para virem de
 * novo do banco com os números relidos (`scripts/refresh-spell-scaling.mjs`). Suba o número a cada melhoria no
 * `spell-scaling.js`; a `CACHE_VERSION` jogaria fora tudo.
 */
const SCALING_REVISION = '2'
export function dropUnreadScaling(storage: Pick<Storage, 'length' | 'key' | 'getItem' | 'setItem' | 'removeItem'>): number {
    const mark = 'pf2e:scaling-revision'
    if (storage.getItem(mark) === SCALING_REVISION) return 0
    const stale = Array.from({ length: storage.length }, (_, i) => storage.key(i))
        .filter((k): k is string => !!k && new RegExp(`^pf2e:${CACHE_VERSION}:(?:en:)?spell:`).test(k) && !!storage.getItem(k)?.includes('"safe":false'))
    for (const k of stale) storage.removeItem(k)
    storage.setItem(mark, SCALING_REVISION)
    return stale.length
}
try { dropUnreadScaling(localStorage) } catch { /* sem storage: nada guardado */ }

function key(kind: Kind, name: string) {
    return `pf2e:${CACHE_VERSION}:${LANG_SEGMENT}${kind}:${name}`
}

// Parse em memória na frente do localStorage, como em `gear.ts`. A lista de
// magias lê o cache de cada linha a cada render; sem isto, gastar um slot ou
// abrir o drawer refazia dezenas de `JSON.parse` de payloads de vários KB. De
// quebra, a mesma magia devolve sempre o mesmo objeto. Só guarda acerto: a
// ausência continua sendo conferida no localStorage, que é barato.
const memory = new Map<string, unknown>()

const isFixKind = (kind: Kind): kind is FixKind => kind !== 'companion'

/** A descrição com a correção de tradução da mesa por cima, quando há. */
function fixed<T>(kind: Kind, name: string, value: T | null): T | null {
    return value && isFixKind(kind) ? applyFix(kind, name, value as object) as T : value
}

function readCache<T>(kind: Kind, name: string): T | null {
    return fixed(kind, name, readRaw<T>(kind, name))
}

function readRaw<T>(kind: Kind, name: string): T | null {
    const value = readStored<T>(kind, name)
    // Entrada de OUTRA coisa (a AON difusa devolvia "Feast" para "Reincarnation Feat"): vale como se não
    // existisse, e a próxima busca refaz — o servidor já não devolve esses acertos. Cobre o cache do aparelho,
    // os pacotes estáticos e o da ficha publicada, sem precisar subir a `CACHE_VERSION` (que jogaria fora tudo).
    if (value && isForeign(name, value, kind === 'item')) return null
    return value
}

function readStored<T>(kind: Kind, name: string): T | null {
    const k = key(kind, name)
    if (memory.has(k)) return memory.get(k) as T
    try {
        const raw = localStorage.getItem(k)
        if (!raw) return null
        const value = JSON.parse(raw) as T
        memory.set(k, value)
        return value
    } catch {
        return null
    }
}

const STOP_WORDS = new Set(['of', 'the', 'a', 'an', 'and', 'for', 'to', 'in', 'on', 'or'])

function nameTokens(name: string): string[] {
    return String(name || '')
        .toLowerCase()
        .replace(/\([^)]*\)/g, ' ')
        .replace(/\d+\s*feet?/gi, ' ')
        .replace(/['’]s\b/g, '')
        .split(/[^a-z0-9]+/)
        .filter((t) => t && !STOP_WORDS.has(t))
        .map((t) => (t.length > 3 && t.endsWith('s') ? t.slice(0, -1) : t))
}

const GENERIC_CATEGORIES = new Set(['trait', 'action', 'class-sample', 'skill', 'rules', 'condition', 'background', 'deity', 'ancestry', 'creature', 'creature-family', 'language', 'plane', 'source', 'article'])
const GRADE_WORDS = new Set(['i', 'ii', 'iii', 'iv', 'v', 'type', 'lesser', 'minor', 'moderate', 'greater', 'major', 'true', 'standard'])
const ITEM_CATEGORIES = new Set(['equipment', 'item-bonus', 'weapon', 'armor', 'shield', 'rune'])

/**
 * A entrada `found` (de categoria `category`) é a coisa pedida? (`namesCompatible` em `api/_lib/aon-parse.js`
 * é a mesma conta, com a explicação — mudou uma, muda a outra; o `check-rolls` confere.)
 */
export function namesCompatible(requested: string, found: string, category?: string | null, item = false): boolean {
    const a = nameTokens(requested)
    const b = nameTokens(found)
    if (a.length === 0 || b.length === 0) return false
    if (a.length === b.length) return a.every((t) => b.includes(t))
    const isPrefix = (short: string[], long: string[]) => short.every((t, i) => long[i] === t)
    const isSuffix = (short: string[], long: string[]) => short.every((t, i) => long[long.length - short.length + i] === t)
    if (a.length < b.length) return isSuffix(a, b)
    if (!isPrefix(b, a) && !isSuffix(b, a)) return false
    const cat = String(category ?? '').toLowerCase()
    if (GENERIC_CATEGORIES.has(cat)) return false
    if (item && !ITEM_CATEGORIES.has(cat)) return false
    if (ITEM_CATEGORIES.has(cat)) return a.filter((t) => !b.includes(t)).every((t) => GRADE_WORDS.has(t))
    return true
}

/** A categoria ou o ID da AON desambigua a consulta e não faz parte do nome mostrado. */
export const descriptionName = (name: string) => name.replace(/ \[[a-z][a-z-]*(?:-\d+(?:-\d+)?)?\]$/, '')

function isForeign(requested: string, value: unknown, item: boolean): boolean {
    const v = value as { name?: unknown; category?: unknown } | null
    const found = v?.name
    return typeof found === 'string' && found !== '' && !namesCompatible(descriptionName(requested), found, typeof v?.category === 'string' ? v.category : null, item)
}

// Quem desenha a partir do cache (as linhas da aba de Magias) precisa saber
// quando ele ganha uma entrada: a seção é `memo` e não repinta só porque o
// drawer, que fez a busca, fechou.
let cacheVersion = 0
const cacheListeners = new Set<() => void>()

function subscribeCache(listener: () => void) {
    cacheListeners.add(listener)
    return () => { cacheListeners.delete(listener) }
}

// Correção de tradução nova (daqui ou de outro aparelho) muda o que o cache devolve.
subscribeFixes(() => {
    cacheVersion++
    cacheListeners.forEach((l) => l())
})

/** Muda a cada descrição gravada no cache (ou correção de tradução) — para re-renderizar quem lê dele. */
export function useDescriptionCacheVersion(): number {
    return useSyncExternalStore(subscribeCache, () => cacheVersion)
}

function writeCache(kind: Kind, name: string, value: unknown) {
    const k = key(kind, name)
    memory.set(k, value)
    cacheVersion++
    cacheListeners.forEach((l) => l())
    // Cota cheia: descarta os caches antigos em vez de deixar o aparelho lotado (a memória segura esta carga).
    writeOrMakeRoom(k, JSON.stringify(value))
}

// Para evitar duplicar requisições simultâneas para o mesmo item
const inflight = new Map<string, Promise<unknown>>()

async function fetchOne<T>(
    endpoint: string,
    name: string,
    extract: (data: Record<string, unknown>) => T | null,
): Promise<T | null> {
    const flightKey = `${endpoint}:${name}`
    if (inflight.has(flightKey)) {
        return inflight.get(flightKey) as Promise<T | null>
    }

    const promise = (async () => {
        try {
            const r = await fetch(endpoint, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ names: [name], version: CACHE_VERSION }),
            })
            if (!r.ok) return null
            const data = await r.json()
            return extract(data)
        } catch {
            return null
        } finally {
            inflight.delete(flightKey)
        }
    })()

    inflight.set(flightKey, promise)
    return promise
}

function isValidString(v: unknown): v is string {
    if (typeof v !== 'string') return false
    const t = v.trim()
    return t.length > 0 && t !== 'null' && t !== 'undefined'
}

// Talentos e habilidades seguem a mesma regra das magias: payload com
// translationPending ficou em inglês por falha transitória do tradutor — é
// exibido, mas NÃO vai para o cache, para ser retraduzido na próxima consulta.
// (Cachear o inglês era o motivo de a ficha ficar presa em inglês para sempre.)
async function fetchEntry(
    kind: Extract<Kind, 'feat' | 'special' | 'item'>,
    endpoint: string,
    name: string,
): Promise<FeatDescription | null> {
    const cached = readCache<FeatDescription>(kind, name)
    if (cached) return cached

    const result = await fetchOne<FeatDescription>(endpoint, name, (data) => {
        const item = data[name] as FeatDescription | undefined
        if (!item || !isValidString(item.description)) return null
        return item
    })

    if (result && !result.translationPending) writeCache(kind, name, result)
    return fixed(kind, name, result)
}

export function fetchFeatDescription(name: string) {
    return fetchEntry('feat', '/api/feats', name)
}

export function fetchSpecialDescription(name: string) {
    return fetchEntry('special', '/api/searches', name)
}

export async function fetchSpellDescription(name: string): Promise<SpellDescription | null> {
    const cached = readCache<SpellDescription>('spell', name)
    if (cached) return cached

    const result = await fetchOne<SpellDescription>('/api/spells', name, (data) => {
        const item = data[name] as SpellDescription | undefined
        if (!item || !isValidString(item.description)) return null
        return item
    })

    // translationPending = ficou em EN por falha transitória de tradução;
    // exibe mas não cacheia, para retraduzir na próxima consulta.
    if (result && !result.translationPending) writeCache('spell', name, result)
    return fixed('spell', name, result)
}

const englishSpells = new Map<string, Promise<SpellDescription | null>>()

/** A magia em inglês, a que a leitura de regra entende (graus, condições, elevação). Sem cache no aparelho: é só do mestre. */
export function fetchSpellEnglish(name: string): Promise<SpellDescription | null> {
    const known = englishSpells.get(name)
    if (known) return known
    const reading = fetchOne<SpellDescription>('/api/spells?lang=en', name, (data) => (data[name] as SpellDescription | undefined) ?? null)
        .then((spell) => {
            if (!spell || !isValidString(spell.description)) { englishSpells.delete(name); return null }
            return spell
        })
    englishSpells.set(name, reading)
    return reading
}

// Pré-carrega todas as magias do personagem em chunks pequenos e sequenciais:
// um POST grande estouraria o timeout serverless (cada magia custa scraping AON
// + tradução Groq). Resultados vão para o mesmo cache usado por fetchSpellDescription.
// O backend traduz o chunk inteiro numa chamada só (marcadores <<N>>), então o
// custo é por chunk e não por magia: o Gemini free (15 req/min, 4,2 s entre
// chamadas) levava ~10 s por magia quando eram uma ou duas chamadas cada.
// 6 cabe no TPM do Groq (fallback) e no maxDuration, e a barra avança a cada chunk.
const PREFETCH_CHUNK_SIZE = 6

export async function prefetchSpellDescriptions(
    names: string[],
    onProgress?: (done: number, total: number) => void,
): Promise<void> {
    const unique = Array.from(new Set(names))
    const notCached = () =>
        unique.filter((n) => !readRaw<SpellDescription>('spell', n))

    let pending = notCached()
    const total = pending.length
    onProgress?.(0, total)

    // Até 3 passadas: resultados com translationPending (falha transitória de
    // tradução, ex. rate limit do Groq) não entram no cache e são retentados
    // na passada seguinte — o backend retraduz.
    for (let pass = 0; pass < 3 && pending.length > 0; pass++) {
        for (let i = 0; i < pending.length; i += PREFETCH_CHUNK_SIZE) {
            const chunk = pending.slice(i, i + PREFETCH_CHUNK_SIZE)
            try {
                const r = await fetch('/api/spells', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ names: chunk, version: CACHE_VERSION }),
                })
                if (r.ok) {
                    const data = (await r.json()) as Record<string, SpellDescription | undefined>
                    for (const name of chunk) {
                        const item = data[name]
                        if (item && isValidString(item.description) && !item.translationPending) {
                            writeCache('spell', name, item)
                        }
                    }
                }
            } catch {
                // falha de rede num chunk não impede os demais
            }
            onProgress?.(total - notCached().length, total)
        }
        const stillPending = notCached()
        if (stillPending.length >= pending.length) break // sem progresso — parar
        pending = stillPending
    }
    onProgress?.(total - notCached().length, total)
}

const STORED_ENDPOINT: Record<'feat' | 'special' | 'item' | 'spell', string> = {
    feat: '/api/feats', special: '/api/searches', item: '/api/searches?kind=item', spell: '/api/spells',
}

/**
 * Pré-carrega do BANCO, de uma vez, as descrições de uma lista (o seletor ao abrir): o servidor devolve só o que já
 * está guardado, sem AON nem tradutor (`storedOnly`). O que vier entra no cache em memória, e o clique fica instantâneo;
 * o que faltar continua indo pelo caminho de sempre quando alguém abrir. Só na memória: as listas do Criador são milhares
 * de descrições e encheriam o `localStorage`, onde mora a sessão.
 */
const askedStored = new Set<string>()

export async function prefetchStoredDescriptions(kind: 'feat' | 'special' | 'item' | 'spell', names: string[]): Promise<void> {
    // O que já foi perguntado nesta sessão não volta a ser (a busca do seletor muda a lista a cada tecla).
    const missing = Array.from(new Set(names)).filter((n) => n && !readRaw(kind, n) && !askedStored.has(`${kind}:${n}`))
    for (const n of missing) askedStored.add(`${kind}:${n}`)
    for (let i = 0; i < missing.length; i += 200) {
        const chunk = missing.slice(i, i + 200)
        try {
            const r = await fetch(STORED_ENDPOINT[kind], {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ names: chunk, version: CACHE_VERSION, storedOnly: true }),
            })
            if (!r.ok) continue
            const data = (await r.json()) as Record<string, { description?: unknown; translationPending?: boolean } | undefined>
            let wrote = false
            for (const name of chunk) {
                const item = data[name]
                if (item && isValidString(item.description) && !item.translationPending) { memory.set(key(kind, name), item); wrote = true }
            }
            // Um aviso só por lote (cada aviso re-renderiza quem lê o cache).
            if (wrote) { cacheVersion++; cacheListeners.forEach((l) => l()) }
        } catch {
            // sem rede: o clique busca do jeito de sempre
        }
    }
}

export function fetchItemDescription(name: string) {
    return fetchEntry('item', '/api/searches?kind=item', name)
}

export async function fetchCompanionStats(name: string): Promise<CompanionStats | null> {
    const cached = readCache<CompanionStats>('companion', name)
    if (cached) return cached

    const result = await fetchOne<CompanionStats>('/api/companions', name, (data) => {
        const item = data[name] as CompanionStats | undefined
        return item ?? null
    })

    if (result) writeCache('companion', name, result)
    return result
}

export function getCachedFeat(name: string) {
    return readCache<FeatDescription>('feat', name)
}
export function getCachedSpecial(name: string) {
    return readCache<FeatDescription>('special', name)
}
export function getCachedItem(name: string) {
    return readCache<FeatDescription>('item', name)
}
export function getCachedSpell(name: string) {
    return readCache<SpellDescription>('spell', name)
}
/** A descrição já está pronta neste aparelho (memória ou `localStorage`)? */
export function hasCachedDescription(kind: 'feat' | 'spell' | 'special' | 'item', name: string): boolean {
    return readRaw(kind, name) !== null
}

// --- Pacotes pré-traduzidos ---------------------------------------------------
//
// O elenco é pequeno e o que cada ficha descreve (magias, talentos,
// habilidades, itens) muda pouco, então tudo é resolvido e traduzido UMA vez e
// entregue pronto, por dois caminhos:
//   - estático (`/descriptions/<slug>.json`, CDN; em inglês, `/descriptions/en/<slug>.json`),
//     gerado por `scripts/build-description-bundle.mjs` para os presets do repositório;
//   - o da ficha PUBLICADA (`api/_lib/sheet-descriptions.js`, Redis), que o
//     servidor mantém sozinho — é por ela que chega um level-up.
// Os dois entram no cache em memória — o mesmo que as abas, o drawer e o
// Spellstrike leem —, então ninguém mais precisa saber de onde a descrição
// veio. Só na memória: o arquivo já tem o cache HTTP, e copiar centenas de
// entradas para o localStorage gastaria a cota à toa.
//
// Pacote ausente, de outra versão ou quebrado é ignorado em silêncio: a
// descrição segue pela API, como antes.

type BundleKind = Extract<Kind, 'spell' | 'feat' | 'special' | 'item'>
const BUNDLE_KINDS: BundleKind[] = ['spell', 'feat', 'special', 'item']

type Entries = Partial<Record<BundleKind, Record<string, { description?: unknown; translationPending?: boolean } | undefined>>>

/** Põe descrições prontas no cache em memória (sem sobrescrever) e avisa quem desenha dele. */
function seedEntries(entries: Entries | undefined): number {
    if (!entries || typeof entries !== 'object') return 0
    let added = 0
    for (const kind of BUNDLE_KINDS) {
        const bag = entries[kind]
        if (!bag || typeof bag !== 'object') continue
        for (const [name, entry] of Object.entries(bag)) {
            if (!entry || !isValidString(entry.description) || entry.translationPending) continue
            const k = key(kind, name)
            if (memory.has(k)) continue
            memory.set(k, entry)
            added++
        }
    }
    if (added > 0) {
        cacheVersion++
        cacheListeners.forEach((l) => l())
    }
    return added
}

const bundles = new Map<string, Promise<void>>()

/** Carrega (uma vez por sessão) o pacote estático do personagem. */
export function loadDescriptionBundle(slug: string): Promise<void> {
    if (!slug) return Promise.resolve()
    let loading = bundles.get(slug)
    if (!loading) {
        loading = fetchDescriptionBundle(slug)
        bundles.set(slug, loading)
    }
    return loading
}

async function fetchDescriptionBundle(slug: string): Promise<void> {
    try {
        const r = await fetch(`/descriptions/${lang === 'en' ? 'en/' : ''}${encodeURIComponent(slug)}.json`)
        // Sem o arquivo, o servidor devolve o index.html do SPA: o `json()` falha e cai no catch.
        if (!r.ok) return
        const body = (await r.json()) as { version?: unknown; entries?: Entries }
        if (body.version === CACHE_VERSION) seedEntries(body.entries)
    } catch {
        // Pacote é atalho, nunca requisito.
    }
}

// --- Da ficha PUBLICADA (Redis) ---------------------------------------------------
//
// Abrir a ficha lê tudo num GET só. Se faltar algo — ficha recém-publicada,
// talento ou magia nova do nível 11 —, este aparelho pede ao servidor que
// complete (só o que falta vai à AON e ao LLM; com trava, um aparelho por vez)
// e recebe o novo na resposta. Os próximos já acham tudo lá.

export type DescriptionNameLists = Record<BundleKind, string[]>

interface SheetBundle {
    version?: unknown
    entries?: Entries
    misses?: Partial<Record<BundleKind, Record<string, unknown>>>
}

/**
 * Rodadas de "completa o que falta", cada uma dentro do `maxDuration` da
 * função (~30 s de trabalho). A primeira montagem de uma ficha inteira (~100
 * descrições) leva algumas; o laço para sozinho quando uma rodada não avança.
 */
const SHEET_ROUNDS = 12
const sheetBundles = new Map<string, Promise<void>>()

/**
 * O idioma do pacote na query. O `fetch` já põe `lang=en` quando a conta está em inglês;
 * aqui só se diz o idioma quando é o OUTRO (a publicação monta os dois).
 */
const langQuery = (target: Lang) => (target === lang ? '' : `&lang=${target}`)

/**
 * Andamento da montagem neste aparelho, para a faixa da ficha publicada avisar
 * "preparando…" e "prontas". Só existe quando ESTE aparelho completou algo —
 * abrir uma ficha já pronta não mostra nada.
 */
export type SheetDescriptionsStatus =
    | { state: 'building'; remaining: number | null }
    | { state: 'done' }
    | { state: 'incomplete'; remaining: number }

const sheetStatus = new Map<string, SheetDescriptionsStatus>()
const sheetStatusListeners = new Set<() => void>()

function setSheetStatus(slug: string, status: SheetDescriptionsStatus | null) {
    if (status) sheetStatus.set(slug, status)
    else sheetStatus.delete(slug)
    sheetStatusListeners.forEach((l) => l())
}

export function useSheetDescriptionsStatus(slug: string | null): SheetDescriptionsStatus | null {
    return useSyncExternalStore(
        (listener) => { sheetStatusListeners.add(listener); return () => { sheetStatusListeners.delete(listener) } },
        () => (slug ? sheetStatus.get(slug) ?? null : null),
    )
}

/**
 * Lê (e, se faltar algo, completa) as descrições da ficha publicada `slug`, no idioma
 * `target` — o desta página, por padrão. A publicação pede os DOIS (`'pt'` e `'en'`):
 * o banco fica com a ficha inteira nas duas línguas. O pacote do outro idioma só é
 * montado no servidor; não entra no cache desta página nem na faixa de andamento.
 */
export function loadSheetDescriptions(slug: string, names: DescriptionNameLists, target: Lang = lang): Promise<void> {
    const total = BUNDLE_KINDS.reduce((sum, kind) => sum + names[kind].length, 0)
    if (!slug || total === 0) return Promise.resolve()
    // A lista entra na chave: publicar o nível 11 no meio da sessão pede de novo.
    const flight = `${target}\n${slug}\n${BUNDLE_KINDS.map((kind) => [...names[kind]].sort().join('|')).join('\n')}`
    let loading = sheetBundles.get(flight)
    if (!loading) {
        loading = syncSheetDescriptions(slug, names, target)
        sheetBundles.set(flight, loading)
    }
    return loading
}

/**
 * Os dois idiomas de uma vez: o desta página (a promessa devolvida, que a faixa
 * acompanha) e o outro, montado só no servidor. É o que a publicação e a abertura da
 * ficha chamam — o banco fica com a ficha inteira em português E em inglês, use alguém
 * o inglês ou não. O inglês é só a busca na AON (sem LLM), então custa pouco.
 */
export function loadSheetDescriptionsBoth(slug: string, names: DescriptionNameLists): Promise<void> {
    void loadSheetDescriptions(slug, names, lang === 'en' ? 'pt' : 'en')
    return loadSheetDescriptions(slug, names)
}

/**
 * O pacote da ficha publicada, já semeado no cache: `null` se ainda não há (ou é
 * de outra versão), `undefined` se o pedido falhou.
 */
async function fetchSheetBundle(slug: string, target: Lang = lang): Promise<SheetBundle | null | undefined> {
    const r = await fetch(stateApi(`?sheetDescriptions=${encodeURIComponent(slug)}${langQuery(target)}`))
    if (!r.ok) return undefined
    const { bundle } = (await r.json()) as { bundle: SheetBundle | null }
    const current = bundle?.version === CACHE_VERSION ? bundle : null
    if (target === lang) seedEntries(current?.entries)
    return current
}

/** Releitura do pacote publicado: um level-up no meio da sessão traz descrições novas. */
const SHEET_READ_TTL_MS = 5 * 60_000
const sheetReads = new Map<string, { at: number; reading: Promise<void> }>()

/**
 * Só LÊ (um GET) as descrições prontas da ficha publicada `slug`, sem completar
 * o que falta — para quem não está com a ficha aberta, como o cartão da regra
 * que outro jogador compartilhou. Quem completa é a ficha.
 */
export function readSheetDescriptions(slug: string): Promise<void> {
    if (!slug) return Promise.resolve()
    const last = sheetReads.get(slug)
    if (last && Date.now() - last.at < SHEET_READ_TTL_MS) return last.reading
    const reading = fetchSheetBundle(slug).then(() => undefined, () => undefined)
    sheetReads.set(slug, { at: Date.now(), reading })
    return reading
}

async function syncSheetDescriptions(slug: string, names: DescriptionNameLists, target: Lang): Promise<void> {
    // O andamento na tela é só o do idioma desta página.
    const status = (next: SheetDescriptionsStatus | null) => { if (target === lang) setSheetStatus(slug, next) }
    try {
        const current = await fetchSheetBundle(slug, target)
        if (current === undefined) return

        // O que o servidor ainda não tem (ou não achou há pouco, `misses`, e desistiu por um dia).
        const known = (kind: BundleKind, n: string) => !!current?.entries?.[kind]?.[n] || current?.misses?.[kind]?.[n] != null
        if (BUNDLE_KINDS.every((kind) => names[kind].every((n) => known(kind, n)))) return

        status({ state: 'building', remaining: null })
        for (let round = 0; round < SHEET_ROUNDS; round++) {
            const res = await fetch(stateApi(), {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ action: 'sheet-descriptions', char: slug, names, version: CACHE_VERSION, lang: target }),
            })
            if (!res.ok) break
            const out = (await res.json()) as { busy?: boolean; added?: Entries; remaining?: number }
            // Outro aparelho já está completando: o dele chega a quem abrir depois.
            if (out.busy) { status(null); return }
            const added = out.added
                ? BUNDLE_KINDS.reduce((sum, kind) => sum + Object.keys(out.added?.[kind] ?? {}).length, 0)
                : 0
            if (target === lang) seedEntries(out.added)
            const remaining = out.remaining ?? 0
            if (remaining === 0) { status({ state: 'done' }); return }
            // Sem progresso (tradutor fora do ar): para, e a próxima abertura tenta de novo.
            if (added === 0) { status({ state: 'incomplete', remaining }); return }
            status({ state: 'building', remaining })
        }
        if (target === lang && sheetStatus.get(slug)?.state === 'building') setSheetStatus(slug, null)
    } catch {
        // Atalho, nunca requisito: a descrição segue pela API.
        if (target === lang && sheetStatus.get(slug)?.state === 'building') setSheetStatus(slug, null)
    }
}
