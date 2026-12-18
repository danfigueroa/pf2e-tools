// Cobertura estrutural. Passe um pacote core/class-features.json da mesma versão
// para comparar o recorte com a publicação. --matrix emite uma linha JSON por caso.
import { register } from 'node:module'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
register('./ts-loader.mjs', import.meta.url)
const base = '../src/modules/character-builder/'
const { emptyBuildState, sanitizeBuildState } = await import(base + 'sanitize.ts')
const { compileBuild } = await import(base + 'engine/compile.ts')
const { exportBuild } = await import(base + 'engine/export.ts')
const { buildRulesIndex } = await import(base + 'engine/rulesIndex.ts')
const { classChoiceSlots } = await import(base + 'engine/classChoices.ts')
const { pickerEditions } = await import(base + 'remaster.ts')
const { version, lists } = JSON.parse(readFileSync(new URL('rules-data/fixture.json', import.meta.url)))
const extra = process.argv.slice(2).find(x => !x.startsWith('--'))
if (extra) lists['core/class-features'] = JSON.parse(readFileSync(extra))
const classes = pickerEditions(lists['core/classes'], null)
const classOptions = lists['core/class-features']
const rules = buildRulesIndex(Object.values(lists).filter(Array.isArray), lists['core/languages'])
const ctx = { rules, classOptions, tables: lists['core/tables'] }
const totals = { version, classes: classes.length, references: 0, missingId: 0, missingEntry: 0, branches: 0, cases: 0 }
const emit = row => { if (process.argv.includes('--matrix')) console.log(JSON.stringify(row)) }
for (const cls of classes) {
    const source = 'https://2e.aonprd.com' + cls.aon.url
    for (const feature of cls.class.features ?? []) {
        totals.references++
        if (feature.id && rules.get(feature.id)) continue
        if (feature.id) totals.missingEntry++
        else totals.missingId++
        emit({ class: cls.id, source, feature, status: 'pendente' })
    }
    // Uma opção por ramo, sem produto cartesiano. A contagem inclui escolhas
    // em várias etapas, não equivale à quantidade de subclasses publicadas.
    const branches = classChoiceSlots(cls, classOptions).flatMap(slot =>
        pickerEditions(slot.options, null).map(option => ({ key: slot.key, id: option.id, start: slot.level })))
    totals.branches += branches.length
    for (const branch of [null, ...branches]) {
        const draft = { ...emptyBuildState(cls.name, version), class: { id: cls.id } }
        for (let level = branch?.start ?? 1; level <= 20; level++) {
            draft.level = level
            if (branch) draft.choices[branch.key] = { id: branch.id }
            const state = sanitizeBuildState(draft)
            const tag = [cls.name, branch?.key, branch?.id, level].join(' ')
            assert.equal(state?.level, level, tag)
            const compiled = compileBuild(state, ctx)
            assert.ok(Number.isFinite(compiled.stats.hp.total), tag)
            assert.ok(compiled.pending.every(p => p.missing > 0 && Number.isInteger(p.missing)), tag)
            if (branch) assert.equal(compiled.classChoices.find(c => c.key === branch.key)?.chosen, branch.id, tag)
            const { build } = exportBuild(state, compiled, ctx)
            assert.equal(build.level, level, tag)
            assert.equal(build.class, cls.name, tag)
            emit({ class: cls.id, source, branch, level, hp: compiled.stats.hp.total,
                warnings: compiled.warnings.map(w => w.code), compilation: 'ok', mechanics: 'pendente' })
            totals.cases++
        }
    }
}
console.error('Cobertura estrutural do Criador', totals)
