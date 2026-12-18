// Gera `scripts/rules-data/class-advancement.json`: o gabarito da matriz de cobertura do Criador (PLANO-CORRECOES, P3).
// Lê da AON, para cada classe vigente, a tabela "Your Level / Class Features" da página e as proficiências iniciais
// estruturadas. O motor tira os níveis de talento do Foundry (`featLevels`) e as proficiências do texto das
// características; esta tabela é a fonte independente com que o `check-builder-matrix.mjs` os compara, sem rede.
//
//   node scripts/fetch-class-advancement.mjs            grava o gabarito
//   node scripts/fetch-class-advancement.mjs --dry      só mostra o que mudaria
//
// Classes vigentes: as da lista da AON sem `remaster_id` (o legado com sucessor sai), menos as que não são de
// jogador. Confira o diff: célula que a leitura não entende fica em `unparsed` e vira pendência na matriz.
// Os aumentos de atributo do 1º nível são da criação (Player Core pg. 19) e algumas tabelas não os listam (Gunslinger,
// Inventor): a matriz só compara os do 5º, 10º, 15º e 20º.
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const ES = 'https://elasticsearch.aonprd.com/aon/_search'
const OUT = fileURLToPath(new URL('./rules-data/class-advancement.json', import.meta.url))
const dry = process.argv.includes('--dry')

const body = { size: 200, _source: ['id', 'name', 'markdown', 'source_raw', 'remaster_id', 'hp', 'perception_proficiency',
    'fortitude_proficiency', 'reflex_proficiency', 'will_proficiency', 'exclude_from_search'], query: { term: { category: 'class' } } }
const json = await (await fetch(ES, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })).json()
if (!json.hits) throw new Error(`AON: ${JSON.stringify(json).slice(0, 300)}`)
const docs = json.hits.hits.map((h) => h._source).filter((d) => !d.remaster_id?.length && !d.exclude_from_search)

const RANK = { untrained: 0, trained: 1, expert: 2, master: 3, legendary: 4 }
const clean = (s) => s.replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim()

/** Uma célula da tabela → contagens. "2 skill feats" conta 2; o resto vira nome de característica. */
function parseCell(text, className) {
    const row = { class: 0, skill: 0, general: 0, ancestry: 0, skillIncrease: 0, boosts: false, features: [] }
    // Vírgula que falta na AON ("skill increase weapon mastery", Champion 13º): a frase conhecida no começo se separa.
    const tokens = clean(text).split(/,(?![^()]*\))/).flatMap((raw) => {
        const t = raw.trim().toLowerCase().replace(/[’']/g, "'")
        const glued = t.match(/^((?:\d+\s+)?(?:skill|general|ancestry) (?:feats?|increases?)|attribute boosts?) (.+)$/)
        return glued ? [glued[1], glued[2]] : [t]
    })
    for (const token of tokens) {
        if (!token) continue
        const n = Number(token.match(/^(\d+)\s/)?.[1] ?? 1)
        const t = token.replace(/^\d+\s+/, '')
        if (/^skill feats?$/.test(t)) row.skill += n
        else if (/^general feats?$/.test(t)) row.general += n
        else if (/^ancestry feats?$/.test(t)) row.ancestry += n
        else if (/^skill increases?$/.test(t)) row.skillIncrease += n
        else if (/^attribute boosts?$/.test(t)) row.boosts = true
        else if (t === `${className.toLowerCase()} feat` || t === `${className.toLowerCase()} feats` || /^class feats?$/.test(t)) row.class += n
        else row.features.push(t)
    }
    return row
}

const out = { fetchedAt: new Date().toISOString().slice(0, 10), source: ES, classes: {} }
for (const d of docs.sort((a, b) => a.name.localeCompare(b.name))) {
    const table = (d.markdown ?? '').match(/<th>\s*Your Level\s*<\/th>[\s\S]*?<tbody>([\s\S]*?)<\/tbody>/i)?.[1]
    const levels = {}
    const unparsed = []
    for (const m of table?.matchAll(/<tr>\s*<td>\s*(\d+)\s*<\/td>\s*<td>([\s\S]*?)<\/td>\s*<\/tr>/g) ?? []) levels[m[1]] = parseCell(m[2], d.name)
    if (Object.keys(levels).length !== 20) unparsed.push(`tabela com ${Object.keys(levels).length} níveis`)
    const rank = (v) => RANK[String(v ?? '').toLowerCase()] ?? null
    out.classes[`class:${d.id}`] = {
        name: d.name, source: [].concat(d.source_raw ?? []).join('; '), url: `https://2e.aonprd.com/Classes.aspx?ID=${d.id.split('-')[1]}`,
        initial: { hp: Number(d.hp) || null, perception: rank(d.perception_proficiency), fortitude: rank(d.fortitude_proficiency),
            reflex: rank(d.reflex_proficiency), will: rank(d.will_proficiency) },
        levels, ...(unparsed.length ? { unparsed } : {}),
    }
}

const text = JSON.stringify(out, null, 1) + '\n'
const before = existsSync(OUT) ? JSON.parse(readFileSync(OUT, 'utf8')) : { classes: {} }
const changed = Object.keys(out.classes).filter((id) => JSON.stringify(out.classes[id]) !== JSON.stringify(before.classes[id]))
console.log(`${Object.keys(out.classes).length} classes; mudaram: ${changed.map((id) => out.classes[id].name).join(', ') || 'nenhuma'}`)
for (const [id, c] of Object.entries(out.classes)) if (c.unparsed) console.log(`  ${c.name} (${id}): ${c.unparsed.join('; ')}`)
if (!dry) writeFileSync(OUT, text)
