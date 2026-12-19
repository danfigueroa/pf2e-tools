import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { register } from 'node:module'

register('./ts-loader.mjs', import.meta.url)
const { computeConstruct, constructStage } = await import('../src/modules/character-builder/engine/construct.ts')

const choice = (values = {}) => ({
    key: 'companion:construct', kind: 'construct', name: 'Autômato',
    choices: Object.fromEntries(Object.entries(values).map(([key, value]) => ['construct-' + key, { value }])),
})

assert.equal(constructStage(['Paragon Companion']), 'prototype')
assert.equal(constructStage(['Advanced Companion', 'Incredible Construct Companion']), 'incredible')
assert.equal(constructStage(['Advanced Construct Companion', 'Incredible Companion', 'Paragon Companion']), 'paragon')

// Guns & Gears (Remastered) pp. 32–33, regras 1602 e 1612–1614.
for (const [level, stage, expected] of [
    [1, 'prototype', [16, 18, 4, 5, 6, 4, 6, 1, 3]],
    [4, 'advanced', [20, 46, 10, 11, 12, 10, 10, 2, 4]],
    [8, 'incredible', [26, 98, 16, 17, 18, 16, 16, 2, 8]],
    [14, 'paragon', [35, 178, 25, 26, 27, 25, 25, 3, 11]],
]) {
    const { block, options } = computeConstruct(level, stage, choice({ size: 'large', 'agile-damage': 'piercing' }))
    const { ac, hp, perception, fortitude, reflex, will, strikes } = block
    const [, dice, bonus] = strikes[0].damage.match(/^(\d+)d8\+(\d+)/)
    assert.deepEqual([ac, hp, perception, fortitude, reflex, will, strikes[0].attack, Number(dice), Number(bonus)], expected)
    assert.equal(block.size, stage === 'prototype' ? undefined : 'large')
    assert.equal(options.filter(({ key }) => key === 'construct-size').length, 1)
}

// A inovação aplica pré-requisitos e modos de combate sem modificar o rascunho.
const allTiers = ['initial', 'breakthrough', 'revolutionary']
const gears = choice({ initial: 'wonder', breakthrough: 'marvelous', revolutionary: 'miracle',
    'miracle-skill-1': 'Crafting', 'miracle-skill-2': 'Crafting' })
const miracle = computeConstruct(15, 'advanced', gears, allTiers)
assert.equal(miracle.block.skills.Stealth, 27)
assert.equal(miracle.block.skills.Crafting, 21)
assert.equal(miracle.options.find(({ key }) => key === 'construct-miracle-skill-2').values.some(({ value }) => value === 'Crafting'), false)
assert.equal(computeConstruct(15, 'advanced', gears).block.skills.Stealth, 21)
const launcher = computeConstruct(8, 'incredible', choice({ initial: 'launcher', breakthrough: 'turret', 'launcher-damage': 'piercing' }), allTiers)
assert.match(launcher.block.strikes[2].damage, /^2d4\+5/)
assert.match(launcher.block.strikes[3].damage, /^2d6\+5/)
assert.equal(computeConstruct(7, 'advanced', choice({ breakthrough: 'turret' }), allTiers).notes.length, 1)
assert.equal(computeConstruct(7, 'advanced', choice({ breakthrough: 'durable' }), allTiers).block.hp, 80)
assert.equal(computeConstruct(15, 'advanced', choice({ initial: 'mobility', breakthrough: 'climbing', revolutionary: 'flight' }), allTiers).block.speeds.climb, 20)
const lower = computeConstruct(15, 'paragon', choice({
    initial: 'launcher', breakthrough: 'mobility', revolutionary: 'durable',
    'launcher-damage': 'piercing', 'agile-damage': 'piercing', 'offensive-boost': 'fire',
}), allTiers, true)
assert.equal(lower.block.speeds.land, 40)
assert.equal(lower.block.hp, 205)
assert.match(lower.block.strikes[1].damage, /\+ 1d6 /)
assert.equal(lower.options.find(({ key }) => key === 'construct-breakthrough').values.some(({ value }) => value === 'launcher'), false)

const { lists } = JSON.parse(readFileSync(new URL('./rules-data/fixture.json', import.meta.url), 'utf8'))
const { buildRulesIndex } = await import('../src/modules/character-builder/engine/rulesIndex.ts')
const { compileBuild } = await import('../src/modules/character-builder/engine/compile.ts')
const { importPathbuilder } = await import('../src/modules/character-builder/engine/import.ts')
const { exportBuild } = await import('../src/modules/character-builder/engine/export.ts')
const { emptyBuildState } = await import('../src/modules/character-builder/sanitize.ts')
const feats = ['Prototype Companion', 'Advanced Construct Companion', 'Incredible Construct Companion', 'Paragon Companion']
    .map((name, i) => ({
        id: 'feat:construct-' + i, type: 'feat', name, level: [1, 4, 8, 14][i],
        traits: ['Inventor'], remaster: true, feat: {},
    }))
const classOptions = lists['core/class-features']
const rules = buildRulesIndex([...Object.values(lists).filter(Array.isArray), feats], lists['core/languages'])
const context = { rules, classOptions, tables: lists['core/tables'] }
const inventor = rules.byName('Inventor', 'class')
const innovation = rules.get('innovation:innovation-2')
const makeState = (options, companion) => ({
    ...emptyBuildState('Teste companheiro', ''), level: 14, class: { id: inventor.id },
    origin: { ancestry: rules.byName('Human', 'ancestry').id },
    choices: options, companions: [companion],
})
const companion = choice({ size: 'medium', 'agile-damage': 'slashing', initial: 'mobility',
    breakthrough: 'durable', 'offensive-boost': 'fire' })
const innovationState = makeState({
    'class-choice:innovation': { id: innovation.id },
    'class-feat-4': { id: feats[1].id }, 'class-feat-8': { id: feats[2].id }, 'class-feat-14': { id: feats[3].id },
}, companion)
const compiled = compileBuild(innovationState, context)
const retrato = exportBuild(innovationState, compiled, context).build
const [published] = retrato.covil.companions
assert.equal(published.block.hp, 192)
assert.equal(published.block.speeds.land, 40)
assert.match(published.block.strikes[1].damage, /\+ 1d6 /)
const reopened = importPathbuilder(retrato, context, { reconcile: false }).state
const compiledAgain = compileBuild(reopened, context)
assert.deepEqual(exportBuild(reopened, compiledAgain, context).build.covil.companions, retrato.covil.companions)
const suspended = compileBuild({ ...innovationState, choices: {} }, context)
assert.equal(suspended.companions.length, 0)
assert.equal(exportBuild(innovationState, suspended, context).build.covil.companions?.length ?? 0, 0)
assert.equal(suspended.warnings.some(({ ref }) => ref === 'companion:construct'), true)
assert.deepEqual(innovationState.companions, [companion])

const prototype = makeState({ 'class-feat-1': { id: feats[0].id } }, companion)
const prototypePublished = exportBuild(prototype, compileBuild(prototype, context), context).build.covil.companions[0]
assert.equal(prototypePublished.block.hp, 122)
assert.equal(prototypePublished.block.speeds.land, 25)
assert.doesNotMatch(prototypePublished.block.strikes[1].damage, /\+ 1d6 /)
console.log('Companheiros construtos conferidos.')
