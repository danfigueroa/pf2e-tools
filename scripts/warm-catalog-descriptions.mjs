// Carga do catálogo inteiro no banco: a descrição (o MESMO payload da API) de toda magia, talento, item e opção de
// origem/classe do catálogo publicado vai para a tabela global `descriptions`, em português e em inglês. Depois disso,
// abrir qualquer entrada no Criador ou na Ficha lê do banco (`description-store.js`), sem AON nem tradutor.
//
//   node --env-file=.env scripts/warm-catalog-descriptions.mjs [--lang pt|en] [--kind spell|feat|item|special | --runes] [--list caminho] [--limit N] [--coverage]
//   Magias: `--kind spell`; rituais: `--list spells/rituals`; etapa 6: `--list items/<lista>`, `companions/animal`,
//   `companions/familiar`, `core/actions`, `core/languages`. O inglês primeiro (o português é conferido contra ele).
//   `--spool <pasta>`: traduz pela fila em disco, sem provedor (scripts/translation-spool.mjs).
//
// - Retomável: o que já está no banco (na `CACHE_VERSION` atual) é pulado; pode parar e rodar de novo.
// - Português em grupos de 6 por chamada ao tradutor (o mesmo `resolveSpells`/`resolveEntries` da API); nunca grava
//   inglês de tradução que falhou (`translationPending`): fica para a próxima passada.
// - Inglês é o texto da AON como está, sem LLM.
// - Talentos: `--list feats/general` ou um grupo pelo prefixo (`--list feats/class/`), pelo ID da AON.
import { register } from 'node:module'
register('./ts-loader.mjs', import.meta.url)

const { CACHE_VERSION } = await import('../src/services/descriptions.ts')
const { currentRulesVersion } = await import('../api/_lib/rules-core.js')
const { readPublishedRuleFile } = await import('../api/_lib/rules-store.js')
const { resolveSpells } = await import('../api/_lib/spells-core.js')
const { resolveFeats, resolveItems, resolveSpecials } = await import('../api/_lib/feat-core.js')
const { hasTranslationKey, translateSegments } = await import('../api/_lib/aon.js')
const { classTermsKept, numbersOf, retranslateBlock } = await import('./catalog-text-checks.mjs')
const { archetypePageMarkdown, catalogPageBlocks, parseAonText } = await import('../api/_lib/aon-parse.js')
const { readStoredDescriptions, writeStoredDescriptions } = await import('../api/_lib/description-store.js')
const { supabase } = await import('../api/_lib/supabase.js')

const cli = process.argv.slice(2)
const arg = (k) => (cli.includes(k) ? cli[cli.indexOf(k) + 1] : null)
const LANGS = arg('--lang') ? [arg('--lang')] : ['en', 'pt']
const RUNES = cli.includes('--runes')
const LIST = arg('--list')
const KINDS = RUNES ? ['item'] : arg('--kind') ? [arg('--kind')] : ['spell', 'feat', 'special', 'item']
const LIMIT = arg('--limit') ? Number(arg('--limit')) : Infinity
const COVERAGE = cli.includes('--coverage')
// `--spool <pasta>`: o português sai da fila em disco em vez de Gemini/Groq (ver scripts/translation-spool.mjs).
if (arg('--spool')) await (await import('./translation-spool.mjs')).installSpool(arg('--spool'))
if (cli.includes('--list') && (!LIST || LIST.startsWith('--') || RUNES)) {
    throw new Error('Informe um caminho publicado em --list ou use --runes.')
}

// O mesmo pedido que o seletor faz: a chave no banco é a do clique (opções de classe e origem com a categoria junto,
// "Bone [grim-fascination]", para não casar o material de mesmo nome).
const { descriptionRequest } = await import('../src/modules/character-builder/components/descriptionRequest.ts')

const version = await currentRulesVersion()
const manifest = await readPublishedRuleFile(version, 'manifest.json')
const names = { spell: new Set(), feat: new Set(), item: new Set(), special: new Set() }

// Talentos por grupo (`--list feats/general` ou o prefixo `feats/ancestry/`): chave pelo ID da AON e o nome simples
// quando é único no catálogo, conferidos contra a mesma edição do inglês.
if (LIST?.startsWith('feats/')) {
    const featPaths = Object.keys(manifest.files).filter((p) => p.startsWith('feats/'))
    const selected = (p) => (LIST.endsWith('/') ? p.startsWith(LIST) : p === LIST)
    if (!featPaths.some(selected)) throw new Error(`Lista não publicada: ${LIST}`)
    const { catalogFeatTargets, warmCatalogFeats } = await import('./catalog-feat-descriptions.mjs')
    const targets = await catalogFeatTargets((p) => readPublishedRuleFile(version, `${p}.json`), featPaths, selected)
    console.log(`catálogo ${version} · descrições ${CACHE_VERSION} · ${targets.length} talentos em ${LIST}`)
    for (const lang of LANGS) {
        const translate = lang === 'pt' && hasTranslationKey()
        if (lang === 'pt' && !translate && !COVERAGE) { console.error('Sem chave de tradução: o português fica para depois.'); continue }
        await warmCatalogFeats(targets, { version: CACHE_VERSION, lang, list: LIST, coverage: COVERAGE, limit: LIMIT, translate })
    }
    process.exit(0)
}

if (LIST && !Object.hasOwn(manifest.files, LIST)) throw new Error(`Lista não publicada: ${LIST}`)
const fullPages = ['core/ancestries', 'core/classes', 'core/archetypes'].includes(LIST)
const specialsById = ['core/class-features', 'core/heritages', 'core/backgrounds', 'core/deities'].includes(LIST)
const pageEntries = []
const LIST_RE = RUNES ? /^items\/runes$/ : KINDS.length === 1 && KINDS[0] === 'spell' ? /^spells\//
    : /^(spells|feats|items|companions)\/|^core\/(ancestries|heritages|backgrounds|classes|class-features|archetypes|deities)$/
for (const path of LIST ? [LIST] : Object.keys(manifest.files).filter((p) => LIST_RE.test(p))) {
    const list = LIST ? await readPublishedRuleFile(version, `${path}.json`)
        : await readPublishedRuleFile(version, `${path}.json`).catch(() => null)
    if (!Array.isArray(list)) continue
    for (const e of list) if (e?.name && !String(e.id).startsWith('mesa:')) {
        const r = descriptionRequest(e)
        names[r.type].add(r.name)
        if (fullPages || specialsById) pageEntries.push({ entry: e, name: r.name })
    }
}
console.log(`catálogo ${version} · descrições ${CACHE_VERSION} ·`, Object.fromEntries(Object.entries(names).map(([k, v]) => [k, v.size])))

async function known(lang, kind, list) {
    const out = new Set()
    for (let i = 0; i < list.length; i += 200) {
        const { data, error } = await supabase().from('descriptions').select('name')
            .eq('version', CACHE_VERSION).eq('lang', lang).eq('kind', kind).in('name', list.slice(i, i + 200))
        if (error) throw error
        for (const r of data) out.add(r.name)
    }
    return out
}

const RESOLVE = {
    spell: (n, t, l) => resolveSpells(n, t, l),
    feat: (n, t, l) => resolveFeats(n, t, l),
    item: (n, t, l) => resolveItems(n, t, l),
    special: (n, t, l) => resolveSpecials(n, t, l),
}

// A bancada consulta o nome simples e as dádivas consultam com categoria. Resolva a runa como equipamento
// e guarde a mesma descrição nas duas chaves, senão um homônimo como a ação Ready pode preencher o cache.
const runeLookup = (name) => `${name} [equipment]`
const validRune = (name, payload) => payload?.category === 'equipment' && payload.name === name && !payload.matchedName
    && typeof payload.description === 'string' && payload.description.trim() && !payload.translationPending

async function storedRunes(lang, all) {
    const keys = all.flatMap((name) => [name, runeLookup(name)])
    const stored = await readStoredDescriptions(CACHE_VERSION, lang, 'item', keys)
    const exact = new Map()
    const missing = new Map()
    let plainCount = 0, taggedCount = 0
    for (const name of all) {
        const tagged = runeLookup(name)
        const bareEntry = validRune(name, stored[name]) ? stored[name] : null
        const taggedEntry = validRune(name, stored[tagged]) ? stored[tagged] : null
        if (bareEntry) plainCount++
        if (taggedEntry) taggedCount++
        if (taggedEntry || bareEntry) exact.set(name, taggedEntry || bareEntry)
        const absent = [!bareEntry && name, !taggedEntry && tagged].filter(Boolean)
        if (absent.length) missing.set(name, absent)
    }
    return { exact, missing, plainCount, taggedCount }
}

function runeCoverage(lang, all, { plainCount, taggedCount, missing }) {
    console.log(`[${lang}/runas] ${plainCount}/${all.length} nomes simples, ${taggedCount}/${all.length} com categoria; ${missing.size} incompletas`)
    if (missing.size) console.log(`  ${[...missing.keys()].join(' · ')}`)
}

async function warmRunes(lang, translate) {
    const all = [...names.item].sort()
    if (!all.length) throw new Error('Lista de runas do catálogo vazia.')
    const stored = await storedRunes(lang, all)
    if (COVERAGE) return runeCoverage(lang, all, stored)

    const todo = [...stored.missing.keys()].slice(0, LIMIT)
    console.log(`[${lang}/runas] ${todo.length} a completar`)
    const size = lang === 'pt' ? 6 : 12
    let saved = 0
    for (let i = 0; i < todo.length; i += size) {
        const group = todo.slice(i, i + size)
        const lookup = group.filter((name) => !stored.exact.has(name))
        const resolved = await resolveItems(lookup.map(runeLookup), translate, lang)
        lookup.forEach((name, index) => {
            if (validRune(name, resolved[index])) stored.exact.set(name, resolved[index])
        })
        const bag = Object.fromEntries(group.flatMap((name) =>
            stored.missing.get(name).map((key) => [key, stored.exact.get(name)])))
        saved += await writeStoredDescriptions(CACHE_VERSION, lang, 'item', bag)
        console.log(`  ${Math.min(i + size, todo.length)}/${todo.length} · ${saved} descrições gravadas`)
    }
    runeCoverage(lang, all, await storedRunes(lang, all))
}

// Páginas extensas usam o markdown completo do ID publicado, incluindo os níveis nas seções de classe.
async function catalogPages() {
    if (!pageEntries.length) throw new Error(`Lista do catálogo vazia: ${LIST}`)
    const { data, error } = await supabase().from('rules_entries').select('aon_id,aon_source,markdown')
        .in('aon_id', pageEntries.map(({ entry }) => entry.aon.id)).is('removed_at', null)
    if (error) throw error
    const byId = new Map(data.map((row) => [row.aon_id, row]))
    return pageEntries.map(({ entry, name }) => {
        const row = byId.get(entry.aon.id)
        if (!row?.markdown || !row.aon_source) throw new Error(`Documento completo ausente: ${entry.aon.id}`)
        const source = row.aon_source
        const archetype = source.category === 'archetype'
        const markdown = archetype ? archetypePageMarkdown(row.markdown) : row.markdown
        const blocks = catalogPageBlocks(markdown, source.category === 'class' || archetype)
        if (!blocks.length) throw new Error(`Descrição vazia: ${name}`)
        const payload = {
            name: entry.name, level: source.level ?? null, actions: source.actions || '', traits: source.trait ?? [],
            category: source.category, sourceBook: parseAonText(source.text, row.markdown).sourceBook?.replaceAll('&amp;', '&'),
        }
        return { name, blocks, payload }
    })
}

function portugueseProse(text) {
    const pt = text.match(/\b(?:de|da|do|dos|das|em|que|com|uma|um|para|se|como|você)\b/gi)?.length ?? 0
    const en = text.match(/\b(?:the|and|with|your|are|you|this|from|have|that|who|their|can)\b/gi)?.length ?? 0
    return pt >= en
}

function completeAncestry(payload, english) {
    const text = payload?.description
    return payload?.category === 'ancestry' && !payload.translationPending && text?.includes('\n\n')
        && !/(?:\.\.\.|…)\s*$/.test(text) && text.length >= english.length * 0.75
        && text.split('\n\n').every((part) => part.length < 110 || portugueseProse(part))
        && (!/\bHit Points\s+\d+/i.test(english) || /\b(?:Pontos de Vida|PV)\s*[:—]?\s*\d+/i.test(text))
        && (!/\bSpeed\s+\d+ feet/i.test(english) || /\b(?:Deslocamento|Velocidade)\s*[:—]?\s*\d+/i.test(text))
        && (!english.includes('Languages\n\n') || /\b(?:Idiomas|Línguas)\b/i.test(text))
}

function completeClass(payload, english) {
    const text = payload?.description
    if (payload?.category !== 'class' || payload.translationPending || !text?.includes('\n\n')
        || /(?:\.\.\.|…)\s*$/.test(text) || text.length < english.length * 0.75) return false
    const blocks = text.split('\n\n')
    const englishRows = english.split('\n\n').filter((block) => /^\d+ ·/.test(block))
    const translatedRows = blocks.filter((block) => /^(?:Nível )?\d+ ·/i.test(block))
    const sameRows = englishRows.length === translatedRows.length && englishRows.every((block, i) => {
        const cells = block.split(' · ')
        const translated = translatedRows[i].replace(/^Nível /i, '').split(' · ')
        return cells.length === translated.length && cells.every((cell, j) => !/^[\d+—−–*/,.\s-]+$/.test(cell) || cell === translated[j])
    })
    const levels = Array.from(english.matchAll(/\(Level (\d+)\)$/gm), ([, level]) => level)
    const translatedLevels = Array.from(text.matchAll(/\(Nível (\d+)\)$/gmi), ([, level]) => level)
    return sameRows && levels.length === translatedLevels.length && levels.every((level, i) => level === translatedLevels[i])
        && blocks.every((part) => part.length < 110 || portugueseProse(part))
        && /\batributo (?:chave|principal)\b/i.test(text.replaceAll('-', ' '))
        && /\b(?:pontos de vida|PV)\b/i.test(text)
        && /\bproficiências iniciais\b/i.test(text)
}

// Arquétipo: mesmos blocos na mesma ordem, os mesmos números em cada um e as linhas de tabela intactas, porque a
// página de arquétipo de classe troca proficiências, níveis e espaços de magia.
const archetypeBlockOk = (source, pt) => numbersOf(source) === numbersOf(pt) && classTermsKept(source, pt)
    && (!/^[\d+—−–*/,.\s-]+(?: · [\d+—−–*/,.\s-]+)+$/.test(source) || source === pt)
    && (pt.length < 110 || portugueseProse(pt))
function completeArchetype(payload, english) {
    const text = payload?.description
    if (payload?.category !== 'archetype' || payload.translationPending || !text || /(?:\.\.\.|…)\s*$/.test(text)
        || text.length < english.length * 0.75) return false
    const blocks = text.split('\n\n')
    const source = english.split('\n\n')
    return blocks.length === source.length && source.every((block, i) => archetypeBlockOk(block, blocks[i]))
}

// Lista de nomes próprios ("Deeds Initial Energy Shot; Advanced …") volta igual do tradutor, e está certo.
const namesOnly = (text) => !/\b(?:the|and|with|your|are|you|this|from|have|that|who|their|can|a|an|of|to|in|is)\b/i.test(text)

// Preserve um marcador do tradutor por parágrafo para que a prosa e os valores da ficha continuem separados.
async function translatePage(blocks, blockOk) {
    const translated = []
    for (let start = 0; start < blocks.length;) {
        let end = start + 1
        let chars = blocks[start].length
        while (end < blocks.length && end - start < 9 && chars + blocks[end].length <= 3500) chars += blocks[end++].length
        const batch = blocks.slice(start, end)
        const out = await translateSegments(batch, true)
        for (const [i, source] of batch.entries()) {
            let pt = out[i]
            if (blockOk && /[a-z]/i.test(source) && !(pt && blockOk(source, pt))) {
                const retry = await retranslateBlock(source)
                if (retry && blockOk(source, retry)) pt = retry
            }
            if (!/[a-z]/i.test(source)) translated.push(source)
            else if (pt && pt.length >= source.length * 0.60 && (source.length < 65 || namesOnly(source) || (pt !== source && portugueseProse(pt)))) translated.push(pt)
            else return null
        }
        start = end
    }
    return translated.join('\n\n')
}

async function warmPages(lang, pages) {
    const isComplete = LIST === 'core/classes' ? completeClass : LIST === 'core/archetypes' ? completeArchetype : completeAncestry
    const stored = await readStoredDescriptions(CACHE_VERSION, lang, 'special', pages.map((p) => p.name))
    const todo = pages.filter(({ name, blocks }) => {
        const p = stored[name]
        const english = blocks.join('\n\n')
        return lang === 'en' ? p?.description !== english : !isComplete(p, english)
    })
    console.log(`[${lang}/${LIST}] ${pages.length - todo.length}/${pages.length} completas; ${todo.length} pendentes`)
    if (COVERAGE) { if (todo.length) console.log(todo.map((p) => p.name).join(' · ')); return }
    let saved = 0
    for (const { name, blocks, payload } of todo.slice(0, LIMIT)) {
        const english = blocks.join('\n\n')
        const description = lang === 'pt' ? await translatePage(blocks, isComplete === completeArchetype ? archetypeBlockOk : null) : english
        const entry = { ...payload, description }
        if (lang === 'pt' && !isComplete(entry, english)) {
            console.log(`  ${name} · tradução pendente`)
            continue
        }
        saved += await writeStoredDescriptions(CACHE_VERSION, lang, 'special', { [name]: entry })
        console.log(`  ${name} · gravada (${saved})`)
    }
}

// Listas com carga conferida (além das magias, que entram por `--kind spell`).
const CHECKED_LISTS = /^(?:spells\/rituals|items\/(?!runes$)[a-z-]+|companions\/[a-z]+|core\/(?:actions|languages))$/
// Em `core/actions`, a AON guarda as ativações de item como "ação" com o custo e os traços no lugar do nome ("1 minute
// (concentrate)", "(arcane, concentrate)"). A Ficha e o Criador só abrem ações pelo nome de uma característica.
const ACTIVATION = /\{\{|^\(|^[a-z]|^\d+ (?:minutes?|hours?|days?|weeks?|rounds?|months?)\b|^(?:Reaction|Free Action|Single Action|Two Actions|Three Actions|varies)\b|^Interact (?:\(|or\b)/

const pages = fullPages ? await catalogPages() : null

for (const lang of LANGS) {
    const translate = lang === 'pt' && hasTranslationKey()
    if (lang === 'pt' && !translate && !COVERAGE) { console.error('Sem chave de tradução: o português fica para depois.'); continue }
    if (pages) { await warmPages(lang, pages); continue }
    if (specialsById) {
        const { warmCatalogSpecials } = await import('./catalog-special-descriptions.mjs')
        await warmCatalogSpecials(pageEntries.map(({ entry }) => entry), { version: CACHE_VERSION, lang, list: LIST, coverage: COVERAGE, limit: LIMIT, translate })
        continue
    }
    if (RUNES) { await warmRunes(lang, translate); continue }
    for (const kind of KINDS) {
        const all = [...names[kind]].sort()
        if (LIST && !all.length) continue
        // Magias, rituais e as listas da etapa 6: o português é conferido campo a campo contra o inglês (números, efeitos
        // elevados, campos do ritual, inglês que sobrou) e reparado por parágrafo; a presença no banco não basta, porque
        // as traduções antigas têm metros e algumas foram feitas sobre o documento errado.
        if (kind === 'spell' || CHECKED_LISTS.test(LIST ?? '')) {
            const { warmCatalogChecked } = await import('./catalog-checked-descriptions.mjs')
            const targets = LIST === 'core/actions' ? all.filter((n) => !ACTIVATION.test(n)) : all
            await warmCatalogChecked(kind, targets, { version: CACHE_VERSION, lang, list: LIST ?? 'spells', coverage: COVERAGE,
                limit: LIMIT, translate, ritual: LIST === 'spells/rituals' })
            continue
        }
        const have = await known(lang, kind, all)
        if (COVERAGE) {
            console.log(`[${lang}/${kind}] ${have.size}/${all.length} no banco, faltam ${all.length - have.size}`)
            continue
        }
        const todo = all.filter((n) => !have.has(n)).slice(0, LIMIT)
        console.log(`\n[${lang}/${kind}] ${have.size} no banco, ${todo.length} a resolver`)
        const GROUP = lang === 'pt' ? 6 : 12
        let saved = 0, pending = 0, empty = 0
        const pendingNames = []
        const started = Date.now()
        for (let i = 0; i < todo.length; i += GROUP) {
            const group = todo.slice(i, i + GROUP)
            try {
                const out = await RESOLVE[kind](group, translate, lang)
                const bag = Object.fromEntries(group.map((n, k) => [n, out[k]]))
                for (const [n, p] of Object.entries(bag)) {
                    if (p?.translationPending) { pending++; pendingNames.push(n) } else if (!p?.description) empty++
                }
                saved += await writeStoredDescriptions(CACHE_VERSION, lang, kind, bag)
            } catch (e) {
                console.log(`  ! grupo ${i}: ${e instanceof Error ? e.message : e}`)
            }
            if ((i / GROUP) % 10 === 0) {
                const done = Math.min(i + GROUP, todo.length)
                const rate = done / Math.max(1, (Date.now() - started) / 1000)
                console.log(`  ${done}/${todo.length} · gravadas ${saved} · pendentes ${pending} · sem texto ${empty} · ~${Math.round((todo.length - done) / Math.max(rate, 0.01) / 60)} min`)
            }
        }
        console.log(`[${lang}/${kind}] gravadas ${saved}, pendentes de tradução ${pending}, sem texto na AON ${empty}`)
        // Poucas pendentes: o nome de cada uma, para achar a que a conferência sempre recusa.
        if (pendingNames.length && pendingNames.length <= 30) console.log(`  pendentes: ${pendingNames.join(' · ')}`)
        const confirmed = await known(lang, kind, all)
        console.log(`[${lang}/${kind}] ${confirmed.size}/${all.length} no banco, faltam ${all.length - confirmed.size}`)
    }
}
process.exit(0)
