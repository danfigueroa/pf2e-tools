// Gera `src/modules/character-builder/engine/familiarRules.gen.ts`, lido da AON: quantas habilidades cada familiar
// específico exige ("Required Number of Abilities") e quais habilidades só existem num familiar específico ("Ability
// Type: Specific Familiar - X"), que o jogador não pode escolher avulsas.
//
//   node scripts/fetch-familiar-rules.mjs [--dry]
import { writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const OUT = fileURLToPath(new URL('../src/modules/character-builder/engine/familiarRules.gen.ts', import.meta.url))
const read = async (category) => {
    const res = await fetch('https://elasticsearch.aonprd.com/aon/_search', { method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ size: 1000, query: { term: { category } }, _source: ['id', 'name', 'markdown'] }) })
    const json = await res.json()
    if (!json.hits) throw new Error(`AON: ${JSON.stringify(json).slice(0, 300)}`)
    return json.hits.hits.map((h) => h._source).sort((a, b) => Number(a.id.split('-').pop()) - Number(b.id.split('-').pop()))
}
const [specific, abilities] = await Promise.all([read('familiar-specific'), read('familiar-ability')])
const required = Object.fromEntries(specific.flatMap((d) => {
    const n = /\*\*Required Number of Abilities\*\*\s*(\d+)/.exec(d.markdown ?? '')?.[1]
    if (!n) console.log(`sem número: ${d.id} ${d.name}`)
    return n ? [[d.id, Number(n)]] : []
}))
const exclusive = abilities.filter((d) => /\*\*Ability Type\*\*\s*\[?Specific Familiar/.test(d.markdown ?? '')).map((d) => d.id)
console.log(`${Object.keys(required).length} de ${specific.length} familiares específicos; ${exclusive.length} de ${abilities.length} habilidades exclusivas`)
if (!process.argv.includes('--dry')) writeFileSync(OUT, `// GERADO por scripts/fetch-familiar-rules.mjs a partir da AON. Não edite: rode o script e confira o diff.
/** Familiar específico → "Required Number of Abilities". */
export const SPECIFIC_REQUIRED: Record<string, number> = ${JSON.stringify(required, null, 4)}

/** Habilidades que só um familiar específico tem: vêm com ele. */
export const SPECIFIC_ONLY: ReadonlySet<string> = new Set(${JSON.stringify(exclusive)})
`)
