// Regera `src/modules/initiative-tracker/saveUpgrades.json`: as características de classe e talentos que trocam o
// grau de uma salvaguarda ("When you roll a success on a Reflex save, you get a critical success instead" — Evasion,
// Juggernaut, Resolve e os equivalentes do Remaster). Lê a base de regras importada da AON (`rules_entries`), só leitura.
//   node --env-file=.env scripts/fetch-save-upgrades.mjs   (confira o diff)
// Cada nome → [salvaguarda, marcas]: 's' = sucesso vira sucesso crítico; 'c' = melhora a falha crítica ou reduz o
// dano na falha (a Iniciativa não calcula: vai para a revisão); 'q' = o sucesso só melhora com condição ("against a
// mental effect"): também vai para a revisão.
import { writeFileSync } from 'node:fs'
import { createClient } from '@supabase/supabase-js'

const db = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SECRET_KEY)
const rows = []
for (const category of ['class-feature', 'feat']) {
    for (let from = 0; ; from += 1000) {
        const { data, error } = await db.from('rules_entries').select('name,markdown,removed_at')
            .eq('category', category).is('removed_at', null).or('markdown.ilike.%critical success instead%,markdown.ilike.%a failure instead%')
            .order('name').range(from, from + 999)
        if (error) throw error
        rows.push(...data)
        if (data.length < 1000) break
    }
}
const SAVE = /when you roll a success (?:on|at) a (Fortitude|Reflex|Will) sav(?:e|ing throw)([^.]*?),? you get a critical success instead/i
const out = {}
for (const { name, markdown } of rows) {
    const text = markdown.replace(/\s+/g, ' ')
    const worse = text.match(/when you roll a critical failure (?:on|at) a (Fortitude|Reflex|Will) sav(?:e|ing throw)[^.]*?,? you get a failure instead/i)
    if (worse && !SAVE.test(text)) {
        out[name] = [worse[1].toLowerCase(), [...new Set(((out[name]?.[1] ?? '') + 'c').split(''))].sort().join('')]
        continue
    }
    const m = text.match(SAVE)
    if (!m) continue
    const save = m[1].toLowerCase()
    const flags = worse || new RegExp(`critical failure (?:on|at) an? ${m[1]} save`, 'i').test(text)
        || new RegExp(`fail(?:ure)? (?:on|at) an? ${m[1]} save[^.]*half`, 'i').test(text) ? 'c' : ''
    const conditional = /\S/.test(m[2].replace(/^,/, '')) ? 'q' : 's'
    const prev = out[name]
    // O mesmo nome em mais de uma fonte: fica a leitura mais cautelosa.
    out[name] = [save, [...new Set(((prev?.[1] ?? '') + flags + conditional).split(''))].sort().join('')]
}
if (Object.keys(out).length < 30) throw new Error('Poucas entradas: a base de regras mudou?')
const sorted = Object.fromEntries(Object.entries(out).sort(([a], [b]) => a.localeCompare(b)))
writeFileSync(new URL('../src/modules/initiative-tracker/saveUpgrades.json', import.meta.url), JSON.stringify(sorted, null, 1) + '\n')
console.log(Object.keys(sorted).length, 'características;', Object.values(sorted).filter(([, f]) => /[cq]/.test(f)).length, 'com ressalva (revisão)')
