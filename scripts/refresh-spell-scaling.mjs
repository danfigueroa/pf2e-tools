// Relê os NÚMEROS (`scaling`) das magias já guardadas, depois de uma melhoria no `api/_lib/spell-scaling.js`, sem
// traduzir de novo nem subir a `CACHE_VERSION`. A conta sai sempre do texto em inglês; a prosa em português não muda.
// Cobre a tabela `descriptions` e os pacotes de `public/descriptions/`.
//
//   node --env-file=.env scripts/refresh-spell-scaling.mjs                     só mostra o que mudaria
//   node --env-file=.env scripts/refresh-spell-scaling.mjs --apply <backup>    grava; <backup> guarda o que havia antes
//
// Só troca as regras quando os componentes e as entradas são os mesmos; o que diverge é listado e fica como está.
import { register } from 'node:module'
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
register('./ts-loader.mjs', import.meta.url)
const { CACHE_VERSION } = await import('../src/services/descriptions.ts')
const { buildScaling } = await import('../api/_lib/spell-scaling.js')
const { sameJson } = await import('../api/_lib/json.js')
const { supabase } = await import('../api/_lib/supabase.js')

const APPLY = process.argv.includes('--apply')
const BACKUP = APPLY ? process.argv[process.argv.indexOf('--apply') + 1] : null
if (APPLY && (!BACKUP || existsSync(BACKUP))) throw new Error('Informe em --apply um arquivo de backup que ainda não exista.')

const db = supabase()
const rows = []
for (let from = 0; ; from += 500) {
    const { data, error } = await db.from('descriptions').select('lang, name, payload')
        .eq('version', CACHE_VERSION).eq('kind', 'spell').order('lang').order('name').range(from, from + 499)
    if (error) throw error
    rows.push(...data)
    if (data.length < 500) break
}
const english = new Map(rows.filter((r) => r.lang === 'en').map((r) => [r.name, r.payload]))
const skipped = []

/** O payload com as regras relidas, ou null se não muda. */
function refreshed(name, payload, where) {
    if (!payload?.scaling) return null
    const en = english.get(name)
    const next = en && buildScaling(en.description, en.heightenedEntries)
    if (!next) { skipped.push(`${where} ${name}: sem o inglês no banco`); return null }
    if (!sameJson(next.components, payload.scaling.components) || (payload.heightenedEntries?.length ?? 0) !== next.rules.length) {
        skipped.push(`${where} ${name}: componentes ou entradas diferentes`)
        return null
    }
    return sameJson(next, payload.scaling) ? null : { ...payload, scaling: next }
}

const changes = rows.flatMap((r) => { const payload = refreshed(r.name, r.payload, r.lang); return payload ? [{ ...r, next: payload }] : [] })
const files = ['public/descriptions', 'public/descriptions/en'].flatMap((dir) => readdirSync(dir).filter((f) => f.endsWith('.json')).map((f) => `${dir}/${f}`))
const packs = files.flatMap((file) => {
    const raw = readFileSync(file, 'utf8')
    const body = JSON.parse(raw)
    const names = []
    for (const [name, payload] of Object.entries(body.entries?.spell ?? {})) {
        const next = refreshed(name, payload, file)
        if (next) { body.entries.spell[name] = next; names.push(name) }
    }
    return names.length ? [{ file, raw, body, names }] : []
})

console.log(`${rows.length} magias no banco (${CACHE_VERSION}); mudam ${changes.length}`)
for (const lang of ['pt', 'en']) console.log(`  ${lang}: ${changes.filter((c) => c.lang === lang).map((c) => c.name).join(', ') || '(nenhuma)'}`)
for (const p of packs) console.log(`  ${p.file}: ${p.names.join(', ')}`)
console.log(`deixadas como estão: ${skipped.length}`)
for (const s of skipped.slice(0, 40)) console.log(`  - ${s}`)

if (APPLY) {
    writeFileSync(BACKUP, JSON.stringify({ version: CACHE_VERSION, rows: changes.map(({ lang, name, payload }) => ({ lang, name, payload })) }))
    const at = new Date().toISOString()
    for (const c of changes) {
        const { data, error } = await db.from('descriptions').update({ payload: c.next, updated_at: at })
            .eq('version', CACHE_VERSION).eq('kind', 'spell').eq('lang', c.lang).eq('name', c.name).select('name')
        if (error) throw error
        if (data.length !== 1) throw new Error(`${c.lang} ${c.name}: ${data.length} linhas`)
    }
    for (const p of packs) writeFileSync(p.file, JSON.stringify(p.body, null, /^\{\n( +)/.exec(p.raw)?.[1] ?? 0) + (p.raw.endsWith('\n') ? '\n' : ''))
    console.log(`gravado: ${changes.length} linhas e ${packs.length} pacotes`)
}
