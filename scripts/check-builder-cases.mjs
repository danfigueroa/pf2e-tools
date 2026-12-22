// Regressão do Criador classe a classe. Para cada classe roda (1) o contrato do fluxo, igual para todas, e (2) os casos de
// `builder-cases/<classe>.mjs`: cada erro já achado vira um caso, com a regra e a página, para não voltar. Só leitura.
//
//   node --env-file=.env scripts/check-builder-cases.mjs [--class Champion]
//   node --env-file=.env scripts/check-builder-cases.mjs --class Champion --report [--level 8]   o que cada nível abre, pede e avisa
//
// Um caso: `{ name, source: 'Player Core 2 pg. 95', run: async (lab) => { lab.assert… } }`; `lab` é o `builder-lab.mjs`.
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const args = process.argv.slice(2)
const opt = (name) => (args.includes(name) ? args[args.indexOf(name) + 1] : null)
const only = opt('--class')
const SHARDS = 4

if (!only && !args.includes('--shard')) {
    const self = fileURLToPath(import.meta.url)
    const codes = await Promise.all(Array.from({ length: SHARDS }, (_, i) => new Promise((done) => {
        spawn(process.execPath, [self, '--shard', String(i)], { stdio: 'inherit', env: process.env }).on('exit', (code) => done(code ?? 1))
    })))
    if (codes.some(Boolean)) process.exit(1)
    console.log('Criador: contrato do fluxo e casos por classe, tudo certo.')
    process.exit(0)
}

const lab = await import('./builder-lab.mjs')
const shard = Number(opt('--shard') ?? 0)
const mine = lab.classes.filter((c, i) => (only ? c.name === only : i % SHARDS === shard))
if (!mine.length && only !== 'geral') { console.error(`Classe desconhecida: ${only}`); process.exit(2) }

/** Vale para toda classe: o que falta aqui é decisão do jogador que a tela não pede ou escolha que se perde. */
function contract(className, h) {
    const out = []
    for (let n = 1; n <= 20; n++) {
        const { compiled: c } = h.levels[n]
        for (const p of c.pending.filter((p) => p.level <= n)) out.push(`nível ${n}: ficou pendente ${p.label}`)
        for (const t of c.taken.filter((t) => t.kind !== 'granted' && t.kind !== 'child' && t.prereq.result === 'fail')) out.push(`nível ${n}: ${t.entry.name} falha o pré-requisito`)
        for (const w of c.warnings.filter((w) => w.code === 'ORPHAN_CHOICE')) out.push(`nível ${n}: escolha órfã — ${w.message}`)
        for (const s of c.taken.filter((t) => t.entry.type !== 'feat' && t.kind !== 'child' && t.kind !== 'granted')) out.push(`nível ${n}: ${s.entry.name} não é talento e ocupa ${s.slot}`)
        for (const f of c.classChoices) {
            const names = lab.pickerEditions(f.options ?? [], null).map((o) => o.name)
            const twice = names.filter((x, i) => names.indexOf(x) !== i)
            if (twice.length) out.push(`nível ${n}: opção repetida em ${f.key}: ${twice.join(', ')}`)
        }
        for (const k of ['hp', 'ac', 'fortitude', 'reflex', 'will', 'perception', 'speed']) if (!Number.isFinite(c.stats[k]?.total)) out.push(`nível ${n}: ${k} sem número`)
    }
    const { build } = h.sheet
    if (build.class !== className) out.push(`ficha: classe ${build.class}`)
    const listed = JSON.stringify([build.feats, build.specials])
    for (const t of h.compiled.taken) if (!listed.includes(JSON.stringify(t.entry.name).slice(1, -1))) out.push(`ficha: falta ${t.entry.name}`)
    return [...new Set(out)]
}

function report(h, level) {
    for (const n of level ? [Number(level)] : Array.from({ length: 20 }, (_, i) => i + 1)) {
        const { compiled: c, state } = h.levels[n]
        const s = (k) => c.stats[k]?.total ?? '—'
        console.log(`\n== ${n} == PV ${s('hp')} CA ${s('ac')} F${s('fortitude')} R${s('reflex')} V${s('will')} Per ${s('perception')} CD ${s('classDC')} Desl ${s('speed')} | ${JSON.stringify(c.attributes.mods ?? c.attributes)}`)
        console.log('graduações:', JSON.stringify(c.proficiency))
        console.log('características:', c.classFeatures.filter((f) => f.level === n).map((f) => f.name).join(', ') || '—')
        for (const x of c.classChoices.filter((x) => x.level === n)) console.log(`escolha ${x.key}: ${x.label ?? ''} → ${x.chosen ?? '—'} (${x.options?.length ?? 0} opções)`)
        for (const x of c.featureChoices.filter((x) => x.level === n)) console.log(`escolha ${x.key} → ${x.chosen ?? '—'} de ${x.options.map((o) => o.value).join(' | ')}`)
        for (const x of [...c.featSlots, ...c.featChildren].filter((x) => x.level === n)) console.log(`talento ${x.key} (${x.kind ?? 'filha'}) → ${c.taken.find((t) => t.slot === x.key)?.entry.name ?? JSON.stringify(state.choices[x.key]) ?? '—'}`)
        for (const x of c.skillSlots.filter((x) => x.level === n)) console.log(`perícia ${x.key} ${x.kind} ${x.chosen.length}/${x.count} ${x.chosen.join(' ')}`)
        for (const x of c.casters) console.log(`magia ${x.key} ${x.type} ${x.tradition} por dia ${x.perDay} CD ${x.dc ?? '—'}`)
        console.log('foco:', JSON.stringify(c.focus))
        for (const r of c.companionRequirements) console.log(`companheiro ${r.key} ${r.kind}`)
        for (const p of c.pending.filter((p) => p.level <= n)) console.log(`PENDENTE ${p.label}`)
        if (level || n === 20) for (const w of c.warnings) console.log(`aviso ${w.code}: ${w.message}`)
    }
}

let failures = 0
let checks = 0
for (const cls of mine) {
    const file = new URL(`./builder-cases/${lab.slugOf(cls.name)}.mjs`, import.meta.url)
    const spec = existsSync(file) ? await import(file) : {}
    const fail = (what, why) => { failures++; console.log(`✗ ${cls.name} · ${what}\n    ${String(why).split('\n').slice(0, 12).join('\n    ')}`) }
    let h
    try { h = await lab.hero(cls.name, 20, spec.plan ?? {}) } catch (e) { fail('contrato do fluxo', e.message); continue }
    if (args.includes('--report')) { report(h, opt('--level')); continue }
    const problems = contract(cls.name, h)
    checks++
    if (problems.length) fail('contrato do fluxo', problems.join('\n'))
    for (const c of spec.default ?? []) {
        checks++
        try { assert.ok(c.source, 'caso sem `source` (livro e página)'); await c.run({ ...lab, assert, full: h }) } catch (e) { fail(c.name, e.message) }
    }
    if (only) console.log(`${cls.name}: ${1 + (spec.default?.length ?? 0)} conferências.`)
}
// Casos que valem para toda classe (talentos gerais, de ancestralidade e de arquétipo): `--class geral`, ou no primeiro grupo.
if (only === 'geral' || (!only && shard === 0 && !args.includes('--report'))) {
    for (const c of (await import('./builder-cases/geral.mjs')).default) {
        checks++
        try { assert.ok(c.source, 'caso sem `source` (livro e página)'); await c.run({ ...lab, assert }) } catch (e) { failures++; console.log(`✗ geral · ${c.name}\n    ${String(e.message).split('\n').slice(0, 12).join('\n    ')}`) }
    }
}
if (failures) { console.log(`${failures} de ${checks} falharam.`); process.exit(1) }
