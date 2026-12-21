import { register } from 'node:module'
import assert from 'node:assert/strict'
register('./ts-loader.mjs', import.meta.url)
const { armorClass, degreeOfSuccess, strikeDamage } = await import('../src/modules/initiative-tracker/resolution.ts')
const { computeDamage } = await import('../src/modules/initiative-tracker/damage.ts')

const ac = armorClass({ combatant: { ac: 20 }, mods: { total: { ac: -2 } }, shield: { acBonus: 2 } })
assert.equal(ac, 20)
for (const [die, total, expected] of [
    [10, 10, 'critFail'], [10, 11, 'fail'], [10, 19, 'fail'], [10, 20, 'success'],
    [10, 29, 'success'], [10, 30, 'critSuccess'], [20, 10, 'fail'], [20, 19, 'success'],
    [20, 30, 'critSuccess'], [1, 30, 'success'], [1, 20, 'fail'], [1, 10, 'critFail'],
    [0, 20, null], [21, 20, null], [1, NaN, null],
]) assert.equal(degreeOfSuccess(die, total, ac), expected)
const target = { current: 10, temp: 3, weaknesses: { fire: 5 }, resistances: { fire: 2 }, immunities: [] }
for (const [degree, hit, save] of [['critFail', 0, 50], ['fail', 0, 25], ['success', 25, 12], ['critSuccess', 57, 0]]) {
    assert.equal(strikeDamage(degree, 25, 57), hit)
    const result = computeDamage({ amount: 25, type: 'fire', outcome: degree }, target)
    assert.equal(result.afterMultiplier, save)
    assert.equal(result.final, save ? save + 3 : 0)
    assert.equal(result.currentAfter, Math.max(0, 10 - save))
}
assert.equal(strikeDamage('critSuccess', 25), 50)
console.log('Graus, CA, ataques e salvaguardas básicas OK')
const { sanitizeEncounter } = await import('../src/modules/initiative-tracker/encounterStorage.ts')
const { npcFromManual, npcFromCreature } = await import('../src/modules/initiative-tracker/importCharacter.ts')
const { npcFromScaled } = await import('../src/modules/monster-scaler/toCombatant.ts')
const old = npcFromManual({ name: 'A', level: 1, ac: 12, maxHp: 20, initiative: 1 })
const source = { name: 'B', hp: 20, saves: { fort: -1, ref: 0, will: 5 } }
const npc = npcFromCreature(source)
const scaled = npcFromScaled({ ...source, source, saves: { ...source.saves, ref: 12 } })
const restored = sanitizeEncounter({ version: 1, combatants: [old, npc, scaled] }).combatants
assert.equal(restored[0].saves, undefined)
assert.deepEqual(restored[1].saves, { fortitude: -1, reflex: 0, will: 5 })
assert.equal(restored[2].saves.reflex, 12)
const { recentDamage } = await import('../src/modules/initiative-tracker/resolution.ts')
const attack = { at: 1, check: { d20: 20, mod: 10 }, damage: { total: 25, crit: { total: 57 }, parts: [{}] } }
const area = { at: 1, damage: { total: 25, basic: true, parts: [{}] } }
const feed = [attack, area, { ...attack, damage: { ...attack.damage, parts: [{}, {}] } }, { ...attack, initiative: true }]
assert.equal(recentDamage(feed, true, 2).length, 1)
assert.equal(recentDamage(feed, false, 2).length, 1)
assert.equal(recentDamage(feed, true, 600002).length, 0)
console.log('Importação, persistência e seleção de rolagens OK')
const { encounterReducer, emptyEncounter } = await import('../src/modules/initiative-tracker/encounterReducer.ts')
const start = state => encounterReducer(state, { type: 'start', combatId: crypto.randomUUID() })
const first = start({ ...emptyEncounter(), combatants: [old, npc] })
assert.ok(first.combatId)
assert.equal(sanitizeEncounter(encounterReducer(first, { type: 'nextTurn', drop: [] })).combatId, first.combatId)
assert.equal(sanitizeEncounter({ ...first, combatId: 'invalid' }).combatId, undefined)
const ended = encounterReducer(first, { type: 'endEncounter' })
assert.equal(ended.combatId, undefined)
assert.notEqual(start({ ...ended, combatants: first.combatants }).combatId, first.combatId)
console.log('Ciclo de vida do combate OK')

assert.ok(!process.env.SUPABASE_URL, 'Rode o teste local sem credenciais')
const { combatTargets, writeEncounter } = await import('../api/_lib/encounter-store.js')
const { createMap, setMapPrivate } = await import('../api/_lib/map-store.js')
const mesa = 'arton-1515'
const player = { id: 'p', name: 'Teste', slug: 'teste-combate', kind: 'pc' }
const encounter = { ...first, combatants: [player, ...first.combatants] }
const board = await createMap(mesa, 'teste-combate')
await writeEncounter(mesa, board.id, encounter)
const query = () => combatTargets(mesa, player.slug, false)
assert.deepEqual(await query(), [])
assert.equal((await combatTargets(mesa, player.slug, true)).length, 1)
await setMapPrivate(mesa, board.id, false)
assert.deepEqual((await query())[0].targets[1], { id: old.id, name: old.name })
assert.deepEqual(await combatTargets('casa-do-gordo', player.slug, true), [])
assert.deepEqual(await combatTargets(mesa, 'teste-ausente', false), [])
await writeEncounter(mesa, '', { ...encounter, combatId: crypto.randomUUID() })
assert.equal((await query()).length, 2)
await writeEncounter(mesa, '', ended)
assert.equal((await query()).length, 1)
console.log('Escopo de alvos por mesa, mapa, personagem e combate OK')
const { monsterAttack } = await import('../src/modules/initiative-tracker/monsterAttack.ts')
const bite = { name: 'Bite', bonus: 15, damageFormula: '2d6+3', damage: { type: 'piercing' } }
const preview = monsterAttack(first.combatId, 'Teste', player.id, bite)
assert.equal(preview.check.total, 15 + preview.check.d20)
assert.ok(preview.damage.total >= 5 && preview.damage.total <= 15)
assert.equal(preview.targeting.ids[0], player.id)
assert.equal(monsterAttack(first.combatId, 'Teste', player.id, { ...bite, damage: { ...bite.damage, riders: 'plus poison' } }), null)
console.log('Golpe da criatura OK')
const { basicDefense, physicalType } = await import('../src/dice/targeting.ts')
assert.equal(basicDefense('Reflexos básicos'), 'reflex')
assert.equal(basicDefense('basic Will'), 'will')
assert.equal(basicDefense('Fortitude ou Reflexos básicos'), undefined)
assert.equal(physicalType('perfurante'), 'piercing')
assert.equal(physicalType('slashing or piercing'), undefined)
const { shieldBlock, raisedBonus, canBlockNow } = await import('../src/modules/character-viewer/shield.ts')
const { NO_ACTIONS, spendBlockReaction } = await import('../src/modules/character-viewer/actions.ts')
const shield = { canBlock: true, bonus: 2, hardness: 5, maxHp: 20, bt: 10 }
assert.equal(raisedBonus(shield, 20, true), 2)
assert.equal(raisedBonus(shield, 10, true), 0)
assert.equal(canBlockNow(shield, 10, true), false)
assert.equal(canBlockNow(shield, 20, false), false)
const hit = computeDamage({ type: 'piercing', amount: 20, outcome: 'none', blockHardness: 5 },
    { ...target, current: 30, resistances: { physical: 5 } })
assert.deepEqual([hit.resistance, hit.blocked, hit.toShield, hit.absorbedByTemp, hit.currentAfter], [5, 5, 10, 3, 23])
const blocked = shieldBlock(15, shield, 20)
assert.equal(blocked.broke, true)
assert.equal(blocked.toCreature, hit.final)
assert.equal(blocked.hpAfter, 10)
assert.equal(shieldBlock(5, shield, 20).hpAfter, 20)
assert.equal(shieldBlock(25, shield, 20).destroyed, true)
const quick = spendBlockReaction(NO_ACTIONS, true)
assert.equal(quick.source, 'shield')
assert.equal(spendBlockReaction(quick.stored, true).source, 'normal')
const monsterTurn = encounterReducer({ ...first, combatants: first.combatants.map(c => ({...c, blockSpent: true})) }, { type: 'nextTurn', drop: [] })
assert.equal(monsterTurn.combatants.find(c => c.id === monsterTurn.activeId).blockSpent, false)
console.log('Escudo, resistência, temporários, quebra, destruição e reações OK')
const { damageUndo } = await import('../src/modules/initiative-tracker/damageUndo.ts')
const restoredFields = []
const before = { current: 30, temp: 3, maxHp: 30, combatant: old, shield: { hp: 20, raised: true, stats: shield },
    blockReaction: 'normal', restoreShield: s => restoredFields.push(s), setVitals: (hp, temp) => restoredFields.push({hp,temp}) }
const undo = damageUndo(before, 10, blocked)
const after = { ...before, current: 23, temp: 0, shield: { hp: 10, raised: false, stats: shield }, blockReaction: 'none' }
assert.equal(undo.lost, 7)
assert.equal(undo.absorbed, 3)
assert.ok(undo.matches(after))
assert.ok(!undo.matches({ ...after, current: 24 }))
assert.ok(!undo.matches({ ...after, shield: { ...after.shield, hp: 11 } }))
undo.restore()
assert.deepEqual(restoredFields, [{hp:20,raised:true},{hp:30,temp:3}])
console.log('Desfazer e recusa após edição concorrente OK')
