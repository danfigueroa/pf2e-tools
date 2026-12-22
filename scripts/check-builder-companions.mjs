// Player Core pp. 178, 195 e 207–211. Ardagar é o export do elenco com um urso selvagem e barda leve (estado congelado em
// rules-data/cast-states.json; o export é o gabarito).
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { register } from 'node:module'
register('./ts-loader.mjs', import.meta.url)
const { buildRulesIndex } = await import('../src/modules/character-builder/engine/rulesIndex.ts')
const { compileBuild } = await import('../src/modules/character-builder/engine/compile.ts')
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
const state = json('./rules-data/cast-states.json').ardagar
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

// Origens e progressão (companionSources.ts): cada classe e dedicação que dá companheiro ou montaria sobe pela própria linha.
const { SPECIFIC_ONLY } = await import('../src/modules/character-builder/engine/familiarRules.gen.ts')
const { animalLimits, familiarLimit, pickableAbility } = await import('../src/modules/character-builder/engine/companions.ts')
const ability = (n, name) => ({ id: `familiar-ability:familiar-ability-${n}`, name, type: 'familiar-ability', remaster: true, aon: { id: `familiar-ability-${n}` } })
const abilities = [ability(109, 'Construct'), ability(145, 'Flier'), ability(148, 'Tough'), ability(120, 'Plant'), ability(147, 'Scent'), ability(124, 'Speech'), ability(116, 'Kinspeech'), ability(142, 'Darkvision')]
const imp = { id: 'familiar-specific:familiar-specific-2', name: 'Imp', type: 'familiar-specific', remaster: true, aon: { id: 'familiar-specific-2' } }
const more = buildRulesIndex([...Object.values(lists).filter(Array.isArray), [entry('Bear', 'animal-companion'), entry('Savage', 'animal-companion-advanced'),
    entry('Nimble', 'animal-companion-advanced'), entry('Bully', 'animal-companion-specialization'), entry('Racer', 'animal-companion-specialization'), ...abilities, imp]], lists['core/languages'])
const at = (feats, { level = 20, cls, companions = [] } = {}) => {
    const pending = [], warnings = []
    const list = feats.map((name, i) => ({ entry: { name }, level: 1, slot: `class-feat-${i + 1}`, prereq: { result: 'pass' } }))
    return { ...compileCompanions({ level, companions }, cls, list, [], more, pending, warnings), pending, warnings }
}
for (const [grant, ...steps] of [
    ['Faithful Steed', 'Loyal Warhorse', 'Imposing Destrier', 'Auspicious Mount'], ["Commander's Companion", 'Battle-Tested Companion', 'Battle-Hardened Companion', 'Peerless Mascot Companion'],
    ['Animal Companion', 'Mature Animal Companion (Druid)', 'Incredible Companion (Druid)', 'Specialized Companion (Druid)'],
    ['Cavalier Dedication', 'Impressive Mount', 'Incredible Mount', 'Specialized Mount'], ['Unicorn Rider Dedication', 'Impressive Unicorn', 'Incredible Mount', 'Specialized Mount'],
    ['Beastmaster Dedication', 'Mature Beastmaster Companion', 'Incredible Beastmaster Companion', 'Specialized Beastmaster Companion'],
    ['Animal Trainer Dedication', 'Mature Trained Companion', 'Splendid Companion', 'Specialized Companion'],
    ['Mammoth Lord Dedication', 'Mature Megafauna Companion', 'Incredible Megafauna Companion', 'Specialized Megafauna Companion'],
    ['Drake Rider Dedication', 'Mature Dragon Companion', 'Incredible Dragon Companion'],
    ['Spirit Companion', 'Mature Animal Companion (Druid)', 'Incredible Companion (Druid)', 'Specialized Spirit Companion'],
]) for (let n = 0; n <= steps.length; n++) {
    const [r, ...others] = at([grant, ...steps.slice(0, n)]).companionRequirements
    assert.ok(r, grant)
    assert.equal(others.length, 0)
    assert.deepEqual([r.mature, r.incredible, r.specializations], [n > 0, n > 1, n > 2 ? 1 : 0], `${grant} ${n}`)
    assert.deepEqual(r.steps.map((s) => s.done), steps.map((_, i) => i < n), `${grant}: escada`)
}
const [apocalypse] = at(['Apocalypse Rider Dedication']).companionRequirements
assert.deepEqual([apocalypse.mature, apocalypse.incredible], [true, true])
// Só as origens que dizem dar outro companheiro dão um segundo; os talentos do Beastmaster valem para todos.
assert.equal(at(['Animal Companion', 'Cavalier Dedication']).companionRequirements.length, 1)
const two = at(['Animal Companion', 'Beastmaster Dedication', 'Mature Beastmaster Companion']).companionRequirements
assert.deepEqual(two.map((r) => [r.key, r.mature, r.optional]), [['companion:animal', true, false], ['companion:animal:2', true, true]])
assert.deepEqual(at(['Animal Companion', 'Mammoth Lord Dedication', 'Mature Megafauna Companion']).companionRequirements.map((r) => r.mature), [false, true])
assert.equal(at(['Animal Companion', 'Beastmaster Dedication', ...Array(5).fill('Additional Companion')]).companionRequirements.length, 4)
// Escolhas sem o talento que as abre não entram; o que passa do limite fica guardado, com aviso.
const steed = (choices) => ({ key: 'companion:animal', kind: 'animal', name: 'Steed', type: 'animal-companion:bear', choices })
const picks = { 'advance-1': { id: 'animal-companion-advanced:savage' }, 'advance-2': { id: 'animal-companion-advanced:nimble' }, 'advance-3': { id: 'animal-companion-specialization:bully' }, 'advance-4': { id: 'animal-companion-specialization:racer' } }
const ids = (r) => Object.values(r.companions[0].choices).flatMap((v) => v.id ?? [])
assert.deepEqual(ids(at(['Faithful Steed'], { companions: [steed(picks)] })), [])
assert.deepEqual(ids(at(['Faithful Steed', 'Loyal Warhorse', 'Imposing Destrier', 'Auspicious Mount'], { companions: [steed(picks)] })), ['animal-companion-advanced:savage', 'animal-companion-specialization:bully'])
assert.deepEqual([3, 8, 14].map((level) => Object.values(animalLimits(undefined, level))), [[false, false, 0], [true, true, 0], [true, true, 1]])

// Familiares: quantas por dia, o que não conta, o específico e o que cada habilidade exige.
const perDay = (feats, options) => at(feats, options).companionRequirements[0]?.abilities
for (const [feats, n] of [[['Familiar'], 2], [['Familiar', 'Enhanced Familiar'], 4], [['Familiar', 'Incredible Familiar (Thaumaturge)'], 6], [['Alchemical Familiar'], 2],
    [['Glyph Familiar'], 1], [['Glyph Familiar', 'Enhanced Glyph Familiar'], 2], [['Undead Familiar'], 1], [['Undead Familiar', 'Enhanced Undead Familiar'], 3],
    [['Familiar Master Dedication'], 2], [['Familiar', 'Familiar Master Dedication'], 4], [['Draconic Familiar'], 4], [['Emissary Familiar'], 4], [['Witch Dedication', 'Basic Witchcraft'], 3],
    [['Elemental Familiar (Kineticist)'], 2], [['Spirit Familiar (Animist)'], 2], [['Hyena Familiar'], 2], [['Star Orb'], 2]]) assert.equal(perDay(feats), n, feats.join())
// "Elemental Familiar" e "Spirit Familiar (Witch)" mudam o familiar que já existe: não dão um.
assert.equal(perDay(['Elemental Familiar']), undefined)
assert.equal(perDay(['Spirit Familiar (Witch)']), undefined)
const pip = (names, over = {}) => ({ key: 'companion:familiar', kind: 'familiar', name: 'Pip', choices: Object.fromEntries(names.map((n, i) => [`ability-${i + 1}`, { id: abilities.find((a) => a.name === n).id }])), ...over })
const known = (r) => Object.values(r.companions[0].choices).map((v) => abilities.find((a) => a.id === v.id)?.name)
const crowded = at(['Familiar'], { companions: [pip(['Scent', 'Speech', 'Darkvision'])] })
assert.deepEqual([known(crowded), crowded.warnings.length], [['Scent', 'Speech'], 1])
assert.deepEqual(known(at(['Leshy Familiar'], { companions: [pip(['Scent', 'Speech', 'Plant'])] })), ['Scent', 'Speech', 'Plant'])
assert.deepEqual(known(at(['Glyph Familiar'], { companions: [pip(['Flier', 'Scent'])] })), ['Construct', 'Flier', 'Tough', 'Scent'])
assert.equal(at(['Familiar'], { level: 5, companions: [pip(['Kinspeech', 'Scent'])] }).warnings.length, 2)
// Imp exige 8 (Advanced Player's Guide pg. 147); Improved Familiar tira duas.
const demon = pip([], { type: imp.id })
const limit = (feats) => familiarLimit(at(feats, { companions: [demon] }).companionRequirements[0], demon)
assert.deepEqual(limit(['Familiar']), { limit: 0, required: 8, short: 6 })
assert.deepEqual(limit(['Familiar', 'Incredible Familiar', 'Improved Familiar']), { limit: 0, required: 6, short: 0 })
assert.equal(pickableAbility(ability([...SPECIFIC_ONLY][0].split('-').pop(), 'X')), false)
console.log('Companheiros: Ardagar, barda e evolução, familiar, concessões, suspensão e recuperação conferidos.')
