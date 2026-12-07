// Conserto do cache `translations` (global): acha as traduções do LLM que as conferências da carga reprovariam
// (números diferentes, como pés em metros; palavra funcional inglesa na prosa; texto igual ao inglês) e as refaz.
// Correção à mão (`source = 'human'`) nunca é tocada.
//
//   node --env-file=.env scripts/repair-translation-cache.mjs --scan [--sample N]       # só conta e mostra
//   node --env-file=.env scripts/repair-translation-cache.mjs --spool <pasta>            # enfileira as reprovadas
//   node --env-file=.env scripts/repair-translation-cache.mjs --spool <pasta> --apply    # grava as respostas aprovadas
//
// O prompt é o mesmo da tradução de um trecho (`translateToPortuguese`), e a resposta passa pelas mesmas conferências
// antes de gravar. `--apply` guarda as linhas antigas em <pasta>/backup.jsonl antes do update.
import { appendFileSync } from 'node:fs'
import { join } from 'node:path'

const { supabase } = await import('../api/_lib/supabase.js')
const { translateToPortuguese } = await import('../api/_lib/aon.js')
const { classTermsKept, englishLeft, numbersOf } = await import('./catalog-text-checks.mjs')

const cli = process.argv.slice(2)
const arg = (k) => (cli.includes(k) ? cli[cli.indexOf(k) + 1] : null)
const SPOOL = arg('--spool')
const APPLY = cli.includes('--apply')
const SAMPLE = Number(arg('--sample') ?? 0)
if (!cli.includes('--scan') && !SPOOL) throw new Error('Use --scan ou --spool <pasta>.')

/** Por que a tradução reprova (lista vazia = passa). */
export function problems(en, pt) {
    const out = []
    if (numbersOf(en) !== numbersOf(pt)) out.push(/metro/i.test(pt) && !/metro/i.test(en) ? 'metros' : 'números')
    if (englishLeft(pt, en)) out.push('inglês')
    if (en === pt && en.length >= 40) out.push('igual')
    if (!classTermsKept(en, pt)) out.push('classe')
    return out
}

const db = supabase()
const rows = []
for (let from = 0; ; from += 1000) {
    const { data, error } = await db.from('translations').select('key, en, pt, source, created_at')
        .eq('source', 'llm').not('en', 'is', null).order('key').range(from, from + 999)
    if (error) throw error
    rows.push(...data)
    if (data.length < 1000) break
}
const bad = rows.map((r) => ({ ...r, why: problems(r.en, r.pt) })).filter((r) => r.why.length)
const tally = {}
for (const r of bad) for (const w of r.why) tally[w] = (tally[w] ?? 0) + 1
console.log(`${rows.length} traduções do LLM · ${bad.length} reprovam`, tally)
if (SAMPLE) for (const r of bad.slice(0, SAMPLE)) console.log(`\n[${r.why.join(',')}] ${r.en.slice(0, 200)}\n  → ${r.pt.slice(0, 200)}`)
if (!SPOOL) process.exit(0)

await (await import('./translation-spool.mjs')).installSpool(SPOOL)
let fixed = 0, waiting = 0
for (const r of bad) {
    const pt = (await translateToPortuguese(r.en, true))?.trim()
    if (!pt || pt === r.en || problems(r.en, pt).length) { waiting++; continue }
    if (!APPLY) { fixed++; continue }
    appendFileSync(join(SPOOL, 'backup.jsonl'), JSON.stringify(r) + '\n')
    const { error } = await db.from('translations').update({ pt: pt.normalize('NFC'), updated_at: new Date().toISOString() })
        .eq('key', r.key).eq('source', 'llm')
    if (error) throw error
    fixed++
}
console.log(`${fixed} ${APPLY ? 'regravadas' : 'prontas para gravar'} · ${waiting} sem resposta aprovada`)
process.exit(0)
