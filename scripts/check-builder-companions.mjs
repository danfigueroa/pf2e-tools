// Player Core pp. 178, 195 e 207–211. Ardagar é o export do elenco com um urso selvagem e barda leve.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { register } from 'node:module'
register('./ts-loader.mjs', import.meta.url)
const { buildRulesIndex } = await import('../src/modules/character-builder/engine/rulesIndex.ts')
const { compileBuild } = await import('../src/modules/character-builder/engine/compile.ts')
const { importPathbuilder } = await import('../src/modules/character-builder/engine/import.ts')
const { companionPet } = await import('../src/modules/character-builder/engine/export.ts')
const { compileCompanions } = await import('../src/modules/character-builder/engine/companions.ts')
const { computeCompanion } = await import('../src/modules/character-viewer/companionStats.ts')
const json = path => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'))
const { lists } = json('./rules-data/fixture.json')
const entry = (name, type) => ({ id: type + ':' + name.toLowerCase(), name, type, remaster: true })
const rules = buildRulesIndex([...Object.values(lists).filter(Array.isArray), [
    entry('Bear', 'animal-companion'), entry('Savage', 'animal-companion-advanced'),
]], lists['core/languages'])
const ctx = { rules, tables: lists['core/tables'], classOptions: lists['core/class-features'] }
const ardagar = json('../ardagar8.json').build
const { state } = importPathbuilder(ardagar, ctx, { reconcile: false })
const [bear] = compileBuild(state, ctx).companions
assert.ok(bear)
const original = ardagar.pets[0]
const exported = companionPet(bear, rules.get)
assert.deepEqual(exported, original)
const base = { size: 'Small', speed: 35, speeds: { land: 35 }, ancestryHp: 8, skills: ['Intimidation'],
    abilities: { str: 3, dex: 2, con: 2, int: -4, wis: 1, cha: 0 }, attacks: [] }
const stats = computeCompanion(base, exported, ardagar.level)
assert.deepEqual(stats, computeCompanion(base, original, ardagar.level))
assert.equal(stats.hp, 88)

const familiar = { name: 'Pip', key: 'companion:familiar', kind: 'familiar', choices: {} }
const witch = rules.byName('Witch', 'class')
const taken = name => ({ entry: { name }, level: 1, slot: 'class-feat-1', prereq: { result: 'pass' } })
const simulate = (cls, feats, level = 1) => {
    const pending = []
    const result = compileCompanions({ level, companions: [familiar] }, cls, feats, [], rules, pending, [])
    return { ...result, pending }
}
for (const [level, abilities] of [[1, 4], [6, 5], [12, 6], [18, 7]]) {
    const result = simulate(witch, [], level)
    assert.equal(result.companionRequirements[0].abilities, abilities)
    assert.equal(result.pending[0].missing, abilities - 1)
}
assert.equal(simulate(witch, [taken('Enhanced Familiar')]).companionRequirements[0].abilities, 6)
const both = simulate(witch, [taken('Familiar Master Dedication')])
assert.equal(both.companionRequirements[0].origins.length, 2)
const optional = simulate(undefined, [taken('Familiar')])
assert.deepEqual(optional.pending, [])
assert.equal(optional.companions.length, 1)
assert.equal(simulate(undefined, []).companions.length, 0)
assert.deepEqual(simulate(witch, []).companions, both.companions)
console.log('Companheiros: Ardagar, barda e evolução, familiar, concessões, suspensão e recuperação conferidos.')
