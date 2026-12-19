// AON Rules 3682, Impossible Magic pp. 63–85, Rage of Elements pp. 38–39, Battlecry! pp. 72–73.
import assert from 'node:assert/strict'
import { register } from 'node:module'
register('./ts-loader.mjs', import.meta.url)
const { compileEidolon, eidolonGrantedSkills } = await import('../src/modules/character-builder/engine/eidolon.ts')
const choice = (value) => ({ value })
const basics = { form: choice('str'), primary: choice('trip'), 'primary-damage': choice('slashing'), 'secondary-damage': choice('piercing') }
const eidolon = (id, level, overrides = {}) => compileEidolon({
    type: 'eidolon:eidolon-' + id, level, choices: basics, ...overrides,
})

const first = eidolon(17, 1).block
assert.deepEqual([first.ac, first.perception, first.fortitude, first.reflex, first.will], [17, 4, 8, 5, 6])
assert.equal(first.strikes[0].attack, 7)
assert.equal(first.strikes[0].damage, '1d8+4 slashing')
assert.equal(first.hp, undefined)
assert.equal(eidolon(17, 1, { choices: {} }).block, undefined)
for (let id = 12; id <= 26; id++) assert.ok(eidolon(id, 1).block, 'AON eidolon ' + id)

const milestones = { ...basics, 'boosts-5': { boosts: ['str', 'dex', 'con', 'wis'] },
    'boosts-10': { boosts: ['str', 'dex', 'con', 'wis'] }, 'boosts-15': { boosts: ['str', 'dex', 'con', 'wis'] },
    'boosts-20': { boosts: ['str', 'dex', 'con', 'wis'] }, transcendence: choice('str') }
const atLevel = (level) => eidolon(17, level, { choices: milestones }).block
assert.equal(atLevel(5).abilities.str, 4)
assert.equal(atLevel(10).abilities.str, 5)
assert.equal(atLevel(17).abilities.str, 6)
assert.equal(atLevel(20).abilities.str, 7)
assert.equal(atLevel(19).ac, 40)
assert.equal(atLevel(15).strikes[0].damage, '1d8+11 slashing')
assert.equal(atLevel(17).features.at(-1), 'Whirlwind Maul')
for (const id of [23, 24]) {
    assert.ok(eidolon(id, 6).block.strikes.every((strike) => !strike.traits.includes('reach')))
    assert.ok(eidolon(id, 7).block.strikes.every((strike) => strike.traits.includes('reach')))
}
assert.equal(eidolon(17, 5, { proficiencyWithoutLevel: true, attackPotency: 1, strikingDice: 2 }).block.strikes[0].attack, 9)
const oldAngel = eidolon(1, 1, { choices: { ...basics, form: choice('Angelic Emissary') } }).block
assert.equal(oldAngel.abilities.str, 1)
assert.equal(oldAngel.ac, 18)
assert.deepEqual(eidolonGrantedSkills('eidolon:eidolon-21', { tradition: choice('occult') }), ['intimidation', 'occultism'])
const water = { ...basics, element: choice('water') }
assert.deepEqual(eidolon(12, 1, { choices: water }).block.speeds, { land: 15, swim: 25 })
assert.deepEqual(eidolon(12, 1, { choices: water, feats: ['Amphibious Form'] }).block.speeds, { land: 25, swim: 25 })
const evolved = eidolon(17, 16, {
    choices: { ...basics, 'ranged-damage': choice('fire'), 'advanced-weaponry-attack': choice('secondary'),
        'advanced-weaponry-trait': choice('grapple') },
    feats: ['Advanced Weaponry', 'Ranged Combatant', 'Alacritous Action', 'Burrowing Form', 'Airborne Form', 'Towering Size'],
}).block
assert.deepEqual(evolved.speeds, { land: 35, burrow: 15, fly: 35 })
assert.equal(evolved.size, 'huge')
assert.ok(evolved.strikes[1].traits.includes('grapple'))
assert.equal(evolved.strikes[2].damage, '1d4+8 fire')
assert.equal(evolved.strikes[2].attack, 24)
console.log('Eidolon: opções, forma legada, progressão, PWL, núcleo elemental e evoluções conferidos.')
