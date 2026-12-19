// Totais por categoria e IDs faltantes, indevidos e duplicados (PLANO-CORRECOES, P3 item 4): compara o catálogo
// PUBLICADO com os documentos atuais da AON nas categorias que o importador traz. Só lê; não grava no banco.
// - faltante: documento da AON na categoria sem entrada no catálogo;
// - indevido: entrada do catálogo cujo id a AON não tem mais na categoria;
// - duplicado: o mesmo id com dados diferentes em duas listas (a mesma entrada repetida em listas é esperada:
//   um talento de vários arquétipos aparece em cada lista).
//
//   node --env-file=.env scripts/check-builder-catalog.mjs [--doc]
import { writeFileSync } from 'node:fs'

const { currentRulesVersion } = await import('../api/_lib/rules-core.js')
const { readPublishedRuleFile } = await import('../api/_lib/rules-store.js')
const { RULE_CATEGORIES, catalogRuleId } = await import('../api/_lib/rules-normalize.js')

const writeDoc = process.argv.includes('--doc')
const version = await currentRulesVersion()
const read = (p) => readPublishedRuleFile(version, `${p}.json`).catch(() => null)

// Catálogo: todas as listas que o `core/locations` aponta.
const locations = (await read('core/locations')) ?? {}
const catalog = new Map()
const duplicates = []
// As listas do núcleo não entram no `core/locations` (o cliente sempre as carrega): leia-as também.
const CORE = ['core/ancestries', 'core/heritages', 'core/backgrounds', 'core/classes', 'core/class-features', 'core/deities',
    'core/languages', 'core/archetypes', 'core/actions', 'core/glossary']
for (const path of new Set([...CORE, ...Object.values(locations)])) {
    for (const e of (await read(path)) ?? []) {
        const prev = catalog.get(e.id)
        if (prev && (prev.name !== e.name || prev.type !== e.type || prev.source?.id !== e.source?.id)) duplicates.push(`${e.id}: ${prev.name} (${prev.path}) × ${e.name} (${path})`)
        if (!prev) catalog.set(e.id, { ...e, path })
    }
}

// AON: ids por categoria, paginando com search_after.
async function aonIds(category) {
    const ids = new Map()
    let after
    for (;;) {
        const body = { size: 2000, _source: ['id', 'name', 'primary_source'], sort: [{ 'id.keyword': 'asc' }], query: { term: { category } }, ...(after ? { search_after: after } : {}) }
        const res = await fetch('https://elasticsearch.aonprd.com/aon/_search', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })
        if (!res.ok) throw new Error(`AON ${category}: ${res.status} ${(await res.text()).slice(0, 200)}`)
        const hits = (await res.json()).hits?.hits ?? []
        for (const h of hits) if (h._source?.id) ids.set(catalogRuleId(category, h._source.id), { name: h._source.name, source: h._source.primary_source ?? '' })
        if (hits.length < 2000) break
        after = hits[hits.length - 1].sort
    }
    return ids
}

const books = new Set(((await read('core/sources')) ?? []).map((s) => s.name))
const rows = []
const missing = []
// Faltante por motivo: sem nome (ativação de item, que o importador recusa por regra), livro que ainda não está no
// catálogo (entra na próxima importação) ou outro (investigar).
const reason = ({ name, source }) => !name ? 'sem nome' : !books.has(source) ? 'livro fora do catálogo' : 'investigar'
const undue = []
const seen = new Set()
for (const category of RULE_CATEGORIES) {
    const aon = await aonIds(category)
    const prefix = catalogRuleId(category, '')
    const mine = [...catalog.values()].filter((e) => e.id.startsWith(prefix) && (prefix !== 'item:' || aon.has(e.id)))
    const miss = [...aon].filter(([id]) => !catalog.has(id))
    const extra = prefix === 'item:' ? [] : mine.filter((e) => !aon.has(e.id))
    for (const [id, doc] of miss) missing.push({ line: `${id} ${doc.name || '(sem nome)'} [${doc.source}]`, why: reason(doc) })
    for (const e of extra) undue.push(`${e.id} ${e.name} (${e.path})`)
    for (const id of aon.keys()) seen.add(id)
    rows.push({ category, aon: aon.size, catalog: mine.length, missing: miss.length, undue: extra.length })
}
// Itens: o catálogo guarda armas, armaduras, escudos e equipamento como `item:`; o que sobra lá sem doc em nenhuma
// categoria de item é indevido.
for (const e of catalog.values()) if (e.id.startsWith('item:') && !seen.has(e.id)) undue.push(`${e.id} ${e.name} (${e.path})`)

const total = rows.reduce((t, r) => ({ aon: t.aon + r.aon, catalog: t.catalog + r.catalog, missing: t.missing + r.missing, undue: t.undue + r.undue }), { aon: 0, catalog: 0, missing: 0, undue: 0 })
for (const r of rows.filter((r) => r.missing || r.undue)) console.log(`${r.category.padEnd(32)} AON ${String(r.aon).padStart(6)}  catálogo ${String(r.catalog).padStart(6)}  faltam ${r.missing}  sobram ${r.undue}`)
const byWhy = Object.groupBy(missing, (m) => m.why)
console.log(Object.entries(byWhy).map(([w, l]) => `${w}: ${l.length}`).join(', '))
console.log(`\nAON ${total.aon}, catálogo ${catalog.size} ids (${total.catalog} nas categorias), faltam ${missing.length}, sobram ${undue.length}, duplicados com dados diferentes ${duplicates.length}.`)

if (writeDoc) {
    const list = (items) => items.length ? items.sort().map((x) => `- ${x}`) : ['Nenhum.']
    writeFileSync(new URL('../docs/character-builder/MATRIZ-CATALOGO.md', import.meta.url), [
        '# Catálogo × AON', '',
        `Gerada por \`node --env-file=.env scripts/check-builder-catalog.mjs --doc\` contra o catálogo ${version}. Faltante é documento`,
        'da AON sem entrada no catálogo; indevido é entrada do catálogo que a AON não tem mais; duplicado é o mesmo id com',
        'dados diferentes em duas listas.', '',
        '| Categoria | AON | Catálogo | Faltam | Sobram |', '| --- | --- | --- | --- | --- |',
        ...rows.map((r) => `| ${r.category} | ${r.aon} | ${r.catalog} | ${r.missing} | ${r.undue} |`),
        `| **Total** | ${total.aon} | ${total.catalog} | ${missing.length} | ${undue.length} |`, '',
        ...Object.entries(byWhy).flatMap(([why, l]) => [`## Faltantes: ${why} (${l.length})`, '', ...list(l.map((m) => m.line)), '']),
        `## Indevidos (${undue.length})`, '', ...list(undue), '',
        `## Duplicados (${duplicates.length})`, '', ...list(duplicates), '',
    ].join('\n'))
}
