import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { register } from 'node:module'
import { performance } from 'node:perf_hooks'

register('./ts-loader.mjs', import.meta.url)

const { DEFAULT_MESA_RULES } = await import('../src/modules/character-builder/mesaRules.ts')
const { emptyBuildState } = await import('../api/_lib/build-sanitize.js')
const { compileBuild } = await import('../src/modules/character-builder/engine/compile.ts')
const { buildRulesIndex } = await import('../src/modules/character-builder/engine/rulesIndex.ts')
const { lists } = JSON.parse(readFileSync(new URL('./rules-data/fixture.json', import.meta.url), 'utf8'))
const fighter = lists['core/classes'].find((entry) => entry.name === 'Fighter' && entry.remaster)

const feat = (id, name, prerequisites, rules = []) => ({
    id: 'feat:history-' + id, type: 'feat', name, level: 1, remaster: true, rarity: 'common', traits: ['Fighter', 'Skill'],
    aon: { id: 'history-' + id }, source: { id: 'mesa', name: 'Teste' }, rules, prerequisites: { text: prerequisites },
})
const provider = feat('provider', 'Historical Provider', '')
const dependent = feat('dependent', 'Historical Dependent', provider.name)
const rare = { ...feat('rare', 'Historical Rare', ''), rarity: 'rare', source: { id: 'historic-source', name: 'Historical Source' } }
const fromRare = feat('from-rare', 'Historical Rare Dependent', rare.name)
const loopA = feat('loop-a', 'Historical Loop A', 'Historical Loop B')
const loopB = feat('loop-b', 'Historical Loop B', loopA.name)
const skilled = feat('skilled', 'Historical Skill', 'trained in Acrobatics', [
    { key: 'ActiveEffectLike', mode: 'upgrade', value: 1, path: 'system.skills.acrobatics.rank' },
])
const strong = feat('strong', 'Historical Strength', 'Strength +2')
const grant = feat('grant', 'Historical Grant', provider.name, [
    { key: 'GrantItem', grantId: provider.id, uuid: 'Compendium.pf2e.feats-srd.Item.Historical Provider' },
])
const dedication = (id, name) => ({
    ...feat(id, name + ' Dedication', ''), level: 2, traits: ['Archetype', 'Dedication'], feat: { archetype: [name] },
})
const first = dedication('first', 'Historical First')
const second = dedication('second', 'Historical Second')
const progress = (id, name) => ({
    ...feat(id, name, first.name), level: 2, traits: ['Archetype', 'Skill'], feat: { archetype: ['Historical First'] },
})
const firstStep = progress('first-step', 'Historical First Step')
const secondStep = progress('second-step', 'Historical Second Step')
const entries = [provider, dependent, loopA, loopB, skilled, strong, grant, first, second, firstStep, secondStep, rare, fromRare]
const ctx = {
    rules: buildRulesIndex([...Object.values(lists).filter(Array.isArray), entries], lists['core/languages']),
    tables: lists['core/tables'], classOptions: lists['core/class-features'],
}
const stateAt = (level, choices) => ({
    ...emptyBuildState('Histórico', ''), level, class: { id: fighter.id, keyAttribute: 'str' }, choices,
})
const choice = (entry) => ({ id: entry.id })
const later = stateAt(20, { 'class-feat-2': choice(dependent), 'class-feat-4': choice(provider) })
const result = (compiled, slot) => compiled.taken.find((feat) => feat.slot === slot)?.prereq.result

if (process.argv.includes('--bench')) {
    const { importPathbuilder } = await import('../src/modules/character-builder/engine/import.ts')
    const fixture = JSON.parse(readFileSync(new URL('../public/characters/ghanburi10.json', import.meta.url), 'utf8')).build
    const imported = importPathbuilder(fixture, ctx, { reconcile: false }).state
    const bench = (state) => {
        for (let i = 0; i < 30; i++) compileBuild(state, ctx)
        const durations = Array.from({ length: 101 }, (_, i) => {
            const start = performance.now()
            compileBuild({ ...state, details: { ...state.details, name: 'Teste ' + i } }, ctx)
            return performance.now() - start
        }).sort((a, b) => a - b)
        return { median: durations[50], p95: durations[95] }
    }
    console.log(JSON.stringify({ synthetic: bench(later), imported: bench({ ...imported, level: 20 }) }))
} else {
    const test = (level, choices, slot, want) => {
        const compiled = compileBuild(stateAt(level, choices), ctx)
        assert.equal(result(compiled, slot), want, slot)
        const entry = entries.find((e) => e.id === choices[slot].id)
        const acquiredAt = compiled.taken.find((t) => t.slot === slot).level
        assert.equal(compiled.featEligibility(slot, acquiredAt, entry).result, want, 'seletor concorda com a compilação')
        return compiled
    }
    test(20, later.choices, 'class-feat-2', 'fail')
    test(4, later.choices, 'class-feat-2', 'fail')
    test(20, { 'class-feat-2': choice(provider), 'class-feat-4': choice(dependent) }, 'class-feat-4', 'ok')
    const same = { 'class-feat-2': choice(dependent), 'skill-feat-2': choice(provider) }
    test(20, same, 'class-feat-2', 'ok')
    test(20, Object.fromEntries(Object.entries(same).reverse()), 'class-feat-2', 'ok')
    test(20, { 'class-feat-2': choice(dependent) }, 'class-feat-2', 'fail')
    test(20, { 'class-feat-2': choice(loopA), 'skill-feat-2': choice(loopB) }, 'class-feat-2', 'fail')
    test(20, { 'class-feat-2': choice(skilled) }, 'class-feat-2', 'fail')
    test(20, { 'class-feat-2': choice(grant) }, 'class-feat-2', 'fail')
    test(20, { 'class-feat-2': choice(strong), 'boosts-5': { boosts: ['str', 'dex', 'con', 'wis'] } }, 'class-feat-2', 'fail')
    test(20, { 'skill-feat-6': choice(strong), 'boosts-5': { boosts: ['str', 'dex', 'con', 'wis'] } }, 'skill-feat-6', 'ok')
    const locked = { 'class-feat-2': choice(first), 'class-feat-4': choice(second), 'skill-feat-4': choice(firstStep) }
    assert.ok(test(20, locked, 'class-feat-4', 'fail').warnings.some((w) => w.code === 'DEDICATION_LOCK'))
    const unlocked = stateAt(20, locked)
    unlocked.options.variants = { freeArchetype: true }
    unlocked.choices['archetype-feat-4'] = choice(secondStep)
    const complete = compileBuild(unlocked, ctx)
    assert.equal(result(complete, 'class-feat-4'), 'ok', 'os dois talentos do arquétipo entram antes da nova dedicação no mesmo nível')
    const reversed = stateAt(20, { 'class-feat-2': choice(second), 'archetype-feat-2': choice(first), 'skill-feat-2': choice(firstStep) })
    reversed.options.variants = { freeArchetype: true }
    reversed.manual.extraFeatSlots = [{ kind: 'class', level: 2 }]
    reversed.choices['extra-class-feat-2-1'] = choice(secondStep)
    const branching = compileBuild(reversed, ctx)
    assert.equal(result(branching, 'class-feat-2'), 'ok', 'a dedicação que completa o arquétipo pode entrar primeiro mesmo na segunda vaga')
    assert.equal(result(branching, 'archetype-feat-2'), 'ok')
    assert.equal(compileBuild(stateAt(20, { 'class-feat-2': choice(grant) }), ctx).featEligibility('class-feat-2', 2, dependent).result, 'fail',
        'trocar a escolha exclui também o que ela concedeu')
    assert.equal(compileBuild(stateAt(2, same), ctx).featEligibility('class-feat-4', 4, dependent).result, 'ok',
        'prévia usa a aquisição anterior')
    const rareState = stateAt(20, { 'class-feat-2': choice(rare), 'class-feat-4': choice(fromRare) })
    const gm = structuredClone(DEFAULT_MESA_RULES)
    gm.rarity.rare = 'deny'
    const gmContext = { ...ctx, buildId: 'history', mesaRules: gm }
    assert.equal(result(compileBuild(rareState, gmContext), 'class-feat-4'), 'fail')
    gm.exceptions.push({ buildId: 'history', ids: [rare.id] })
    assert.equal(result(compileBuild(rareState, gmContext), 'class-feat-4'), 'ok', 'a exceção de raridade do GM permite usar o talento como prova')
    console.log('Histórico dos pré-requisitos: OK')
}
