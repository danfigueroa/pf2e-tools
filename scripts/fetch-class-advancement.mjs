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
// As graduações depois do 1º (`ranks`) saem das seções "<title … right="Level N">" da própria página da classe, por um
// leitor deliberadamente separado do `classFeatureProficiencies` do catálogo (que lê o documento de cada característica):
// só frase incondicional com um único degrau; condicional, de escolha, de companheiro ou de armas específicas vai para
// `skipped`, para a conferência de cada uma ficar à mão.
// `spells` é a tabela de magias por dia da página (truques e ranks), quando a classe tem uma.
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

const TARGETS = [
    ['perception', /\bperception\b/], ['fortitude', /\bfortitude\b/], ['reflex', /\breflex\b/], ['will', /\bwill\b/],
    ['classDC', /\bclass dcs?\b|\b(?!spell\b)[a-z]+ dcs?\b(?! for\b)/], ['spell', /\bspell attack|\bspell dcs?\b/],
    ['simple', /\bsimple weapons?\b|\bsimple,|\bsimple and\b/], ['martial', /\bmartial weapons?\b|\bmartial,|\bmartial and\b/],
    ['advanced', /\badvanced weapons?\b/], ['unarmed', /\bunarmed attacks?\b/], ['unarmored', /\bunarm(?:ored|ed) defense\b/], // "unarmed defense": erro da AON (Magus, Thaumaturge)
    ['light', /\blight(?:,| and| armor)/], ['medium', /\bmedium(?:,| and| armor)/], ['heavy', /\bheavy armor\b/],
]
// Armas específicas saem da oração; as categorias gerais da mesma lista ficam (Gunslinger Weapon Mastery).
const SPECIFIC = /\b(?:(?:simple|martial|advanced)(?: and (?:simple|martial|advanced))? )?firearms and crossbows,?|\balchemical bombs,?/g
const SKIP = /^their\b|\btheir proficiency\b|\bif you\b|\bchoose\b|\bchosen\b|\bthat group\b|\beidolon|\bcompanion|\b(?:acrobatics|arcana|athletics|crafting|crafts|deception|diplomacy|intimidation|medicine|nature|occultism|performance|religion|society|stealth|survival|thievery|lore|skills?)\b|\binstead\b|\bdeity's favored\b|\bthe (?:first|second) time\b|\bpaired\b|\bwhen you\b/

/** Subidas de graduação das seções de característica da página: { nível: { alvo: degrau } } e as frases puladas. */
function parseRanks(markdown) {
    const ranks = {}
    const skipped = []
    for (const m of (markdown ?? '').matchAll(/<title level="3" right="Level (\d+)">([^<]+)<\/title>([\s\S]*?)(?=<title |$)/g)) {
        const level = Number(m[1])
        if (level < 2 || /^skill increases?$/i.test(m[2].trim())) continue
        const body = clean(m[3].replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')).replace(/[’]/g, "'")
        for (const raw of body.split(/(?<=\.)\s+/)) {
            // Do eidolon sai só a parte dele ("…in Perception and your eidolon's proficiency rank in Perception increase…").
            const sentence = raw.toLowerCase().replace(/^your and your eidolon's\b/, 'your').replace(/\b(?:and )?your eidolon's proficiency ranks? (?:for|in) [^,]*?(?= increases? to\b)/, '')
            if (!/\b(?:increases? to|gain|become an?|become) (?:expert|master|legendary)\b/.test(sentence)) continue
            // Uma oração por degrau: "…to master with X and to expert with Y", "…increases to R, and your … increases to S".
            for (const t of sentence.split(/,? and (?=your proficiency|to (?:expert|master|legendary)\b)|, and you (?!r)/)) {
                const words = [...t.matchAll(/(?:^|\b(?:increases? to|gain|become an?|become) )(expert|master|legendary)\b|^to (expert|master|legendary)\b/g)].map((w) => w[1] ?? w[2])
                if (!words.length) continue
                if (SKIP.test(t) || new Set(words).size > 1) { skipped.push(`${level} ${m[2].trim()}: ${t.slice(0, 160)}`); continue }
                const general = t.replace(SPECIFIC, ' ')
                const hit = TARGETS.filter(([, re]) => re.test(general)).map(([k]) => k)
                if (general !== t) skipped.push(`${level} ${m[2].trim()}: (armas específicas) ${t.slice(0, 140)}`)
                if (!hit.length) { if (general !== t) continue; skipped.push(`${level} ${m[2].trim()}: ${t.slice(0, 160)}`); continue }
                const r = RANK[words[0]]
                for (const k of hit) ranks[level] = { ...ranks[level], [k]: Math.max(ranks[level]?.[k] ?? 0, r) }
            }
        }
    }
    return { ranks, skipped }
}

/**
 * Tabela "Your Level / Cantrips / 1st…" da página: { nível: [truques, 1º, …] }. "—" = 0; marca de nota ("1*", "3*") sai;
 * "2+2" do Animist mantém os dois números (preparadas + aparição).
 */
function parseSpellTable(markdown) {
    const table = (markdown ?? '').match(/<table><thead><tr><th>Your Level<\/th><th>Cantrips<\/th>[\s\S]*?<\/table>/)?.[0]
    if (!table) return undefined
    const out = {}
    for (const row of table.matchAll(/<tr><td>(\d+)<\/td>((?:<td>[^<]*<\/td>)+)<\/tr>/g)) {
        out[row[1]] = [...row[2].matchAll(/<td>([^<]*)<\/td>/g)].map((c) => {
            const parts = (c[1].match(/\d+/g) ?? []).map(Number)
            return parts.length > 1 ? parts : parts[0] ?? 0
        })
    }
    return Object.keys(out).length ? out : undefined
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
        levels, ...parseRanks(d.markdown), ...(parseSpellTable(d.markdown) ? { spells: parseSpellTable(d.markdown) } : {}), ...(unparsed.length ? { unparsed } : {}),
    }
}

const text = JSON.stringify(out, null, 1) + '\n'
const before = existsSync(OUT) ? JSON.parse(readFileSync(OUT, 'utf8')) : { classes: {} }
const changed = Object.keys(out.classes).filter((id) => JSON.stringify(out.classes[id]) !== JSON.stringify(before.classes[id]))
console.log(`${Object.keys(out.classes).length} classes; mudaram: ${changed.map((id) => out.classes[id].name).join(', ') || 'nenhuma'}`)
for (const [id, c] of Object.entries(out.classes)) if (c.unparsed) console.log(`  ${c.name} (${id}): ${c.unparsed.join('; ')}`)
if (!dry) writeFileSync(OUT, text)
if (process.argv.includes("--show")) for (const c of Object.values(out.classes)) console.log(c.name, JSON.stringify(c.ranks), "\n  pulei:", c.skipped.join("\n  pulei: "))
