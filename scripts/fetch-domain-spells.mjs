// Gera `src/modules/character-builder/engine/domainSpells.gen.ts`: a magia inicial e a avançada de cada domínio, e os
// domínios relacionados de cada mistério do Oracle, lidos da AON (Remaster; o nome legado do domínio vale o revisado).
// Só a magia de domínio do próprio domínio entra, não as apócrifas.
//
//   node scripts/fetch-domain-spells.mjs [--dry]
import { writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const OUT = fileURLToPath(new URL('../src/modules/character-builder/engine/domainSpells.gen.ts', import.meta.url))
const read = async (category) => {
    const res = await fetch('https://elasticsearch.aonprd.com/aon/_search', { method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ size: 500, query: { term: { category } }, _source: ['id', 'name', 'markdown', 'remaster_id', 'legacy_id'] }) })
    const json = await res.json()
    if (!json.hits) throw new Error(`AON: ${JSON.stringify(json).slice(0, 300)}`)
    return json.hits.hits.map((h) => h._source)
}
const [domains, mysteries] = await Promise.all([read('domain'), read('mystery')])
const line = (md, label) => new RegExp(`\\*\\*${label}s?\\*\\*([^\\n]*)`).exec(md ?? '')?.[1] ?? ''
const spell = (md, label) => /\/Spells\.aspx\?ID=(\d+)/.exec(line(md, label))?.[1]
const number = (id) => Number(id.split('-').pop())

const table = {}
// O id maior é o revisado: Toil e Duty existem duas vezes sem ligação entre si.
for (const d of domains.filter((x) => !x.remaster_id).sort((a, b) => number(a.id) - number(b.id))) {
    const initial = spell(d.markdown, 'Domain Spell'), advanced = spell(d.markdown, 'Advanced Domain Spell')
    if (initial && advanced) table[d.name.toLowerCase()] = [`spell:spell-${initial}`, `spell:spell-${advanced}`]
}
for (const old of domains.filter((x) => x.remaster_id)) {
    const now = domains.find((d) => [old.remaster_id].flat().includes(d.id))
    if (now && table[now.name.toLowerCase()]) table[old.name.toLowerCase()] ??= table[now.name.toLowerCase()]
}
const related = Object.fromEntries(mysteries.filter((m) => !m.remaster_id).sort((a, b) => number(a.id) - number(b.id))
    .map((m) => [m.id, [...line(m.markdown, 'Related Domain').matchAll(/\[([^\]]+)\]/g)].map((x) => x[1].toLowerCase())]).filter(([, v]) => v.length))
for (const name of Object.values(related).flat()) if (!table[name]) throw new Error(`domínio sem magia: ${name}`)

const rows = (o) => Object.entries(o).sort(([a], [b]) => a.localeCompare(b, 'en', { numeric: true })).map(([k, v]) => `    ${JSON.stringify(k)}: ${JSON.stringify(v)},`).join('\n')
console.log(`${Object.keys(table).length} domínios, ${Object.keys(related).length} mistérios`)
if (!process.argv.includes('--dry')) writeFileSync(OUT, `// GERADO por scripts/fetch-domain-spells.mjs a partir da AON. Não edite: rode o script e confira o diff.
/* i18n-ignore-file */
/** Domínio → [magia inicial, magia avançada]. O nome legado aponta para as magias do revisado. */
export const DOMAIN_SPELLS: Record<string, [string, string]> = {
${rows(table)}
}

/** Mistério → "Related Domains". */
export const MYSTERY_DOMAINS: Record<string, string[]> = {
${rows(related)}
}
`)
