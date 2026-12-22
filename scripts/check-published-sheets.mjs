// Confere as fichas PUBLICADAS de todas as mesas (só leitura) contra o motor do Criador:
//
//   node --env-file=.env scripts/check-published-sheets.mjs [--mesa arton-1515] [--verbose]
//
// 1. Todo nome que a Ficha pergunta em `hasSpecial(…)` existe no catálogo (ele ou um apelido de `pathbuilder/specials.ts`).
// 2. Nada do que o jogador escolheu some no retrato: truques e magias de foco, talentos filhos e a perícia do Assurance.
// 3. A ficha da mesa é igual ao que o motor de hoje publicaria. Diferente = "Aplicar na mesa" de novo (aviso).
// 4. Escolhas em aberto no build (aviso): o jogador tem de completar.
//
// Sai ≠ 0 em 1 e 2, que são falha do app. 3 e 4 são trabalho do dono da ficha.
import { register } from 'node:module'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { isDeepStrictEqual } from 'node:util'
register('./ts-loader.mjs', import.meta.url)

const { MESA_IDS } = await import('../api/_lib/mesas.js')
const { supabase } = await import('../api/_lib/supabase.js')
const { currentRulesVersion } = await import('../api/_lib/rules-core.js')
const { readPublishedRuleFile } = await import('../api/_lib/rules-store.js')
const { listHomebrew } = await import('../api/_lib/homebrew-store.js')
const { listBuilds, readBuild, readMesaRules } = await import('../api/_lib/build-store.js')
const { listSheets, readSheet } = await import('../api/_lib/sheet-store.js')
const { compileFromCatalog } = await import('../src/modules/character-builder/engine/catalog.ts')
const { customLabel } = await import('../src/modules/character-builder/engine/custom.ts')
const { specialNames } = await import('../src/pathbuilder/specials.ts')

const arg = (name) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : null }
const verbose = process.argv.includes('--verbose')
if (!supabase()) { console.error('Sem Supabase no ambiente: use --env-file=.env.'); process.exit(2) }
const version = await currentRulesVersion()
if (!version) { console.error('Sem catálogo publicado.'); process.exit(2) }

const lists = new Map()
const reader = { read: (path) => {
    if (!lists.has(path)) lists.set(path, readPublishedRuleFile(version, `${path}.json`).catch(() => null))
    return lists.get(path)
} }
const rows = (x) => (Array.isArray(x) ? x : x?.entries ?? x?.items ?? [])
const norm = (s) => String(s ?? '').replace(/\s*\(?\b(archetype|amped)\b\)?\s*$/i, '').trim().toLowerCase()
let failures = 0
const fail = (text) => { failures++; console.log(`  ✗ ${text}`) }

console.log('Nomes que a Ficha pergunta')
const files = (dir) => readdirSync(dir).flatMap((f) => { const p = `${dir}/${f}`; return statSync(p).isDirectory() ? files(p) : /\.tsx?$/.test(p) ? [p] : [] })
const asked = new Map()
for (const file of files('src')) for (const m of readFileSync(file, 'utf8').matchAll(/hasSpecial\([^,()]+, (?:'([^']+)'|"([^"]+)")\)/g)) asked.set(m[1] ?? m[2], file)
const features = new Set(rows(await reader.read('core/class-features')).map((e) => norm(e.name)))
if (!asked.size || !features.size) fail('nenhum nome ou nenhuma característica lida: a conferência não vale')
for (const [name, file] of asked) if (!specialNames(name).some((n) => features.has(n))) fail(`"${name}" (${file}) não existe no catálogo nem tem apelido`)
console.log(`  ${asked.size} nomes conferidos`)

const stale = [], open = []
for (const mesa of arg('--mesa') ? [arg('--mesa')] : MESA_IDS) {
    console.log(`\n${mesa}`)
    const [sheets, builds, homebrew, mesaRules] = await Promise.all([listSheets(mesa), listBuilds(mesa), listHomebrew(mesa).then((r) => r.map((x) => x.entry)), readMesaRules(mesa).then((r) => r.rules)])
    await Promise.all(sheets.map(async ({ slug }) => {
        const header = builds.find((b) => b.slug === slug && !b.deletedAt)
        if (!header) { console.log(`  – ${slug}: sem build no Criador`); return }
        const [{ state, id }, published] = await Promise.all([readBuild(mesa, header.id), readSheet(mesa, slug)])
        const { compiled, sheet, index } = await compileFromCatalog(state, { reader, mesaRules, homebrew, buildId: id })
        const now = JSON.parse(JSON.stringify(sheet.build)), before = published.json?.build ?? published.build ?? published.json
        const name = (ref) => index.get(ref)?.name ?? customLabel(ref) ?? ref
        const names = new Set([...now.feats.map((f) => f[0]), ...now.specials].map(norm))
        const focus = new Set(Object.values(now.focus ?? {}).flatMap((g) => Object.values(g)).flatMap((g) => [...g.focusCantrips, ...g.focusSpells]).map(norm))
        for (const ref of Object.values(state.spellcasting.focus?.repertoire ?? {}).flat()) if (!focus.has(norm(name(ref)))) fail(`${slug}: a magia de foco ${name(ref)} some na ficha`)
        for (const child of compiled.featChildren) {
            const raw = state.choices[child.key]
            if (child.kind === 'feat' && child.chosen && !names.has(norm(name(child.chosen)))) fail(`${slug}: ${name(child.chosen)} (${child.label}) some na ficha`)
            if (/\/choice:assurance$/.test(child.key) && raw && 'value' in raw && !now.feats.some((f) => f[0] === 'Assurance' && norm(f[1]) === raw.value.replace(/-/g, ' '))) fail(`${slug}: Assurance perdeu a perícia ${raw.value}`)
        }
        if (compiled.pending.length) open.push(`${slug}: ${compiled.pending.map((p) => p.label).join('; ')}`)
        const changed = [...new Set([...Object.keys(now), ...Object.keys(before ?? {})])].filter((k) => k !== 'covil' && !isDeepStrictEqual(now[k] ?? null, before?.[k] ?? null))
        if (changed.length) stale.push(`${slug}: ${changed.join(', ')}`)
        if (verbose) for (const k of changed) console.log(`    ${slug}.${k}\n      mesa  ${JSON.stringify(before?.[k])?.slice(0, 300)}\n      motor ${JSON.stringify(now[k])?.slice(0, 300)}`)
        console.log(`  ${slug}: conferida`)
    }))
}
if (stale.length) console.log(`\nAplicar na mesa de novo:\n  ${stale.join('\n  ')}`)
if (open.length) console.log(`\nEscolhas em aberto:\n  ${open.join('\n  ')}`)
console.log(failures ? `\n${failures} falha(s).` : '\nNenhuma escolha se perde.')
process.exit(failures ? 1 : 0)
