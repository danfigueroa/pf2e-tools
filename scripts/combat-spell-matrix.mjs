// Matriz de cobertura das magias para o combate com alvos (docs/combate/MAGIAS.md).
//
//   node --env-file=.env scripts/combat-spell-matrix.mjs          # lê rules_entries (só leitura) e regrava
//   node scripts/combat-spell-matrix.mjs --check                   # sem rede: confere a matriz gravada
//
// Grava scripts/rules-data/combat-spells.json (uma linha por magia, por ID da AON) e docs/combate/MATRIZ.md.
// A classificação é a de src/dice/castPlan.ts sobre os campos em inglês. Rode de novo a cada reimportação do
// catálogo e confira o diff: entrada que mudou de família ou de suporte precisa de teste.
import { register } from 'node:module'
import { readFileSync, writeFileSync } from 'node:fs'
register('./ts-loader.mjs', import.meta.url)
const { classifySpell } = await import('../src/dice/castPlan.ts')

const JSON_PATH = new URL('./rules-data/combat-spells.json', import.meta.url)
const DOC_PATH = new URL('../docs/combate/MATRIZ.md', import.meta.url)
const CLIENT_PATH = new URL('../src/dice/combatSpellRules.json', import.meta.url)

/** Para a ficha: nome canônico em minúsculas → [família, suporte, máximo de alvos, repete, elevações
 *  de alvos ou 0, teste que a ficha não vê na linha Defense nem no traço attack]. */
function clientRules(rows) {
    const out = {}
    const ordered = [...rows].sort((a, b) => Number(!a.replacedBy) - Number(!b.replacedBy))
    for (const r of ordered) {
        if (r.family === 'utility' || r.family === 'unknown' || r.family === 'indirect') continue
        out[r.name.toLowerCase()] = [r.family, r.support, r.max ?? null, r.repeat ? 1 : 0,
            ...(r.heightenTargets || r.textTest ? [r.heightenTargets ?? 0] : []), ...(r.textTest ? [r.textTest] : [])]
    }
    return Object.fromEntries(Object.entries(out).sort(([a], [b]) => a.localeCompare(b)))
}

async function fetchSpells() {
    const { createClient } = await import('@supabase/supabase-js')
    const db = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SECRET_KEY, { auth: { persistSession: false } })
    const rows = []
    for (let from = 0; ; from += 1000) {
        const { data, error } = await db.from('rules_entries')
            .select('aon_id,name,level,traits,remaster,replaced_by,data,markdown,removed_at')
            .eq('category', 'spell').is('removed_at', null).order('aon_id').range(from, from + 999)
        if (error) throw error
        rows.push(...data)
        if (data.length < 1000) break
    }
    return rows
}

const body = md => (md ?? '').split(/\n---\n/).slice(1).join('\n---\n')
const areaOf = md => /\*\*Area\*\* ([^\n]+)/.exec(md ?? '')?.[1]?.trim()

function row(entry) {
    const d = entry.data ?? {}
    const source = {
        name: entry.name, rank: entry.level ?? 0, traits: entry.traits ?? [], actions: d.actions,
        target: d.target, area: areaOf(entry.markdown), defense: d.saving_throw ?? d.defense, text: body(entry.markdown),
    }
    const rule = classifySpell(source)
    // O teste que só o texto (ou a CA na linha Defense, sem o traço attack) diz, nas que a leitura liberou.
    const textTest = rule.support !== 'auto' ? null
        : rule.test === 'attack' && !source.traits.some(t => t.toLowerCase() === 'attack') ? 'attack'
            : rule.test === 'save' && rule.basic && (!source.defense || rule.notes.includes('basic-in-text')) ? rule.save : null
    const out = {
        id: entry.aon_id, name: entry.name, rank: entry.level, type: d.spell_type ?? null,
        source: d.primary_source_raw ?? null, remaster: entry.remaster, replacedBy: entry.replaced_by ?? null,
        actions: d.actions ?? null, target: d.target ?? null, area: source.area ?? null, defense: source.defense ?? null,
        family: rule.family, support: rule.support, test: rule.test, save: rule.save ?? null, basic: rule.basic,
        min: rule.minTargets, max: rule.maxTargets ?? null, repeat: rule.repeat, damage: rule.damage, order: rule.order,
        ...(rule.heightenTargets ? { heightenTargets: rule.heightenTargets } : {}),
        ...(textTest ? { textTest } : {}),
        notes: rule.notes,
    }
    // Enxuto: sem nulos, falsos e listas vazias.
    return Object.fromEntries(Object.entries(out).filter(([, v]) => v !== null && v !== false && !(Array.isArray(v) && !v.length)))
}

function tally(rows, key) {
    const m = new Map()
    for (const r of rows) m.set(key(r), (m.get(key(r)) ?? 0) + 1)
    return [...m].sort((a, b) => b[1] - a[1])
}

function doc(rows) {
    const current = rows.filter(r => !r.replacedBy)
    const legacy = rows.filter(r => r.replacedBy)
    const combat = current.filter(r => r.family !== 'utility')
    const fam = tally(combat, r => r.family)
    const sup = tally(combat, r => r.support)
    const famSup = tally(combat, r => `${r.family} · ${r.support}`)
    const sources = tally(combat.filter(r => r.support === 'pending'), r => (r.source ?? '—').replace(/ pg\. \d+$/, '')).slice(0, 15)
    const ref = ['Blazing Bolt', 'Force Barrage', 'Electric Arc', 'Fireball', 'Chain Lightning', 'Falling Stars', 'Heal', 'Fear']
        .map(n => current.find(r => r.name === n)).filter(Boolean)
    const line = ([k, n]) => `- ${k}: ${n}`
    return `# Matriz de cobertura das magias

Gerada por \`node --env-file=.env scripts/combat-spell-matrix.mjs\` a partir de \`rules_entries\`. Não edite à mão.
Dados por magia em [combat-spells.json](../../scripts/rules-data/combat-spells.json), por ID da AON, com fonte e página.
A classificação é de \`src/dice/castPlan.ts\` e usa só os campos em inglês. Entradas legadas substituídas por uma
Remaster ficam no JSON com \`replacedBy\` e não entram nas contagens abaixo. Legado sem substituta conta como atual.

- Magias no catálogo: ${rows.length} (${current.length} atuais, ${legacy.length} legadas substituídas).
- Com teste ou dano em combate: ${combat.length}. Utilitárias, sem teste nem dano: ${current.length - combat.length}.

## Suporte

\`auto\` resolve sem decisão do mestre depois de escolhidos os alvos. \`assisted\` mostra o grau e pede o efeito ou a
escolha ao mestre. \`pending\` exige conferir a fonte antes de automatizar e segue pela revisão manual. Magia nova cujo teste ou dano só
aparece no texto cai aqui ou em \`assisted\` até alguém ler e registrar o nome em \`castPlan.ts\`.

${sup.map(line).join('\n')}

## Famílias

${fam.map(line).join('\n')}

## Família e suporte

${famSup.map(line).join('\n')}

## Fontes com mais entradas pendentes

${sources.map(line).join('\n') || 'Nenhuma entrada pendente.'}

## Casos de referência

${ref.map(r => `- [${r.name}](https://2e.aonprd.com/Spells.aspx?ID=${r.id.replace('spell-', '')}) (${r.source}): ${r.family}, ${r.support}, ${r.test}${r.save ? ` ${r.basic ? 'básica ' : ''}${r.save}` : ''}, alvos ${r.min}–${r.max ?? '∞'}${r.heightenTargets ? `, elevação ${r.heightenTargets.map(([k, n]) => `${k}º → ${n}`).join(', ')}` : ''}`).join('\n')}
`
}

const check = process.argv.includes('--check')
let rows
if (check) rows = JSON.parse(readFileSync(JSON_PATH, 'utf8'))
else {
    if (!process.env.SUPABASE_URL) throw new Error('Rode com --env-file=.env, ou use --check para conferir sem rede')
    rows = (await fetchSpells()).map(row)
    writeFileSync(JSON_PATH, JSON.stringify(rows, null, 0).replace(/\},\{/g, '},\n{') + '\n')
}
const ids = new Set(rows.map(r => r.id))
if (ids.size !== rows.length) throw new Error('ID repetido na matriz')
writeFileSync(DOC_PATH, doc(rows))
writeFileSync(CLIENT_PATH, JSON.stringify(clientRules(rows)).replace(/\],"/g, '],\n"') + '\n')
console.log(`${rows.length} magias; ${tally(rows.filter(r => !r.replacedBy), r => r.support).map(([k, n]) => `${k} ${n}`).join(', ')}`)
