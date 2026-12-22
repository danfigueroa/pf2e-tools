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
// Combate começado antes de existir o id ganha um ao abrir; o que já tem não troca, e encontro parado não ganha.
const oldFight = { ...first, combatId: undefined }
assert.equal(encounterReducer(oldFight, { type: 'identify', combatId: 'novo' }).combatId, 'novo')
assert.equal(encounterReducer(first, { type: 'identify', combatId: 'novo' }).combatId, first.combatId)
assert.equal(encounterReducer({ ...oldFight, round: 0, activeId: null }, { type: 'identify', combatId: 'novo' }).combatId, undefined)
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
const encounter = { ...first, combatants: [player, ...first.combatants.map(c => ({ ...c, tokenImage: '/monster.webp' }))] }
const board = await createMap(mesa, 'teste-combate')
await writeEncounter(mesa, board.id, encounter)
const query = () => combatTargets(mesa, player.slug, false)
const portraits = () => combatTargets(mesa, player.slug, false, { portraits: true })
assert.deepEqual(await portraits(), [])
assert.deepEqual(await query(), [])
assert.equal((await combatTargets(mesa, player.slug, true)).length, 1)
await setMapPrivate(mesa, board.id, false)
assert.deepEqual((await query())[0].targets[1], { id: old.id, name: old.name, foe: true })
{
    const { writeField } = await import('../api/_lib/table-store.js')
    await writeField(mesa, player.slug, 'token', { url: '/hero.webp', extra: 'private' })
    const [{ targets }] = await portraits()
    assert.deepEqual(targets[0], { id: player.id, name: player.name, token: '/hero.webp' })
    assert.deepEqual(targets[1], { id: old.id, name: old.name, foe: true, token: '/monster.webp' })
    const { writeMapFields } = await import('../api/_lib/map-store.js')
    const fit = { x: .4, y: .6, z: 2 }
    await writeMapFields(mesa, board.id, { ['fit:' + old.id]: { ...fit, url: '/detail.webp', secret: 10 }, 'fit:p': { ...fit, url: '/ignored.webp' } })
    const [framed] = await portraits()
    assert.deepEqual(framed.targets[0], { ...targets[0], fit })
    assert.deepEqual(framed.targets[1], { ...targets[1], fit, token: '/detail.webp' })
}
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
{
    const { strikeRiders, mapPenalty } = await import('../src/modules/initiative-tracker/monsterAttack.ts')
    assert.deepEqual(strikeRiders('plus 2d6 fire and Grab'), { parts: [{ formula: '2d6', type: 'fire' }], notes: ['Grab'] })
    assert.deepEqual(strikeRiders('plus 1d6 negative, 1d4 persistent bleed, and 1d6 evil'), { parts: [{ formula: '1d6', type: 'void' }], notes: ['1d4 persistent bleed', '1d6 evil'] })
    assert.deepEqual(strikeRiders(null), { parts: [], notes: [] })
    assert.deepEqual([mapPenalty({ traits: [] }, 1), mapPenalty({ traits: ['agile'] }, 2), mapPenalty({ traits: ['agile'] }, 0) + 0], [-5, -8, 0])
    const fire = monsterAttack(first.combatId, 'Teste', player.id, { ...bite, traits: ['agile', 'deadly d10'], damage: { ...bite.damage, riders: 'plus 2d6 fire and Grab' } }, 1)
    assert.equal(fire.check.mod, 11)
    assert.deepEqual(fire.targeting.types, ['piercing', 'fire'])
    assert.equal(fire.damage.total, fire.damage.parts[0].total + fire.damage.parts[1].total)
    assert.ok(fire.damage.crit.total > 2 * fire.damage.total && fire.damage.crit.total <= 2 * fire.damage.total + 10)
    assert.match(fire.sub, /Grab/)
    // Fatal d12 em 2d6+3: [2d12+3]×2 + 1d12.
    for (let i = 0; i < 50; i++) {
        const fatal = monsterAttack(first.combatId, 'Teste', player.id, { ...bite, traits: ['fatal d12'] })
        assert.ok(fatal.damage.crit.total >= 11 && fatal.damage.crit.total <= 66)
    }
}
console.log('Golpe da criatura OK')

{
    const M = await import('../src/modules/initiative-tracker/monsterCast.ts')
    const { monsterFeedRoll } = await import('../src/modules/initiative-tracker/monsterAttack.ts')
    const ability = (text, actions = 'Two Actions') => M.monsterAbilityCasts({ name: 'Teste', text, actions })
    const brief = (casts) => casts.map(c => `${c.formulas.join('+')} ${c.type} ${c.save.key} ${c.save.dc}`)
    // Textos da AON: Ancient Black Dragon, baforada com persistente à parte, tropa por ações.
    assert.deepEqual(brief(ability("The dragon breathes a spray of acid that deals 17d6 acid damage in a 100-foot line (DC 39 basic Reflex save). It can't use Breath Weapon again for 1d4 rounds.")), ['17d6 acid reflex 39'])
    assert.deepEqual(brief(ability('The creature takes 3d12+10 piercing damage plus 1d4 persistent bleed damage (DC 33 basic Fortitude save).')), ['3d12+10 piercing fortitude 33'])
    assert.deepEqual(brief(ability('A cloud deals 7d6 negative damage (DC 24 basic Fortitude save).')), ['7d6 void fortitude 24'])
    const troop = 'Each enemy in a 5-foot emanation (DC 21 basic Reflex save). The damage depends on the number of actions. 1d8 bludgeoning damage 2d8+5 bludgeoning damage 2d8+10 bludgeoning damage'
    assert.deepEqual(brief(ability(troop, 'Single Action to Three Actions')), ['1d8 bludgeoning reflex 21', '2d8+5 bludgeoning reflex 21', '2d8+10 bludgeoning reflex 21'])
    // Dois tipos somados e tipo à escolha.
    const two = ability('It deals 5d6 fire damage and 3d12 bludgeoning damage (DC 28 basic Reflex save).')[0]
    assert.deepEqual([two.formulas, two.types], [['5d6', '3d12'], ['fire', 'bludgeoning']])
    const joined = ability('It deals 3d6 bludgeoning and 3d6 cold damage (DC 28 basic Reflex save).')[0]
    assert.deepEqual(joined.types, ['bludgeoning', 'cold'])
    const pick = ability('A volley deals 2d8+4 piercing or bludgeoning damage with a DC 25 basic Reflex save.')[0]
    assert.deepEqual([pick.type, pick.choices, pick.types], ['piercing', ['piercing', 'bludgeoning'], undefined])
    const rolledTwo = M.castProposal(first.combatId, 'Teste', two, [player.id])
    assert.deepEqual(rolledTwo.targeting.types, ['fire', 'bludgeoning'])
    assert.equal(rolledTwo.damage.total, rolledTwo.damage.parts[0].total + rolledTwo.damage.parts[1].total)
    // Fora: três números sem ligação, só persistente, número por alvo, salvaguarda não básica, duas CDs, tropa sem ações lidas.
    for (const text of ['It deals 5d6 fire damage, and creatures nearby take 3d6 cold damage (DC 28 basic Reflex save).',
        'It deals 1d6 evil damage (DC 25 basic Reflex save).',
        'Each enemy takes 1d6 persistent bleed damage (DC 16 basic Reflex save).',
        'It takes 5d6 slashing damage for each limb (maximum 15d6), with a DC 30 basic Fortitude save.',
        'It deals 5d6 fire damage (DC 28 Reflex save).',
        'It deals 5d6 fire damage (DC 28 basic Reflex save). Later it deals 5d6 fire damage (DC 30 basic Will save).', troop]) {
        assert.deepEqual(ability(text), [], text)
    }

    const block = (names) => [{ kind: 'innate', dc: 30, attack: 22, groups: [{ kind: 'rank', rank: 6, label: null, spells: names.map(name => ({ name, note: null })) },
        { kind: 'constant', rank: 6, label: null, spells: [{ name: 'Fireball', note: null }] }] }]
    // Toda magia da ficha se conjura (a da False Hydra também), menos a constante e o ritual.
    const spellOf = (name) => { const [b] = block([name]); return M.monsterSpell(b, b.groups[0], name) }
    assert.deepEqual(spellOf('Fear'), { name: 'Fear', rank: 6, dc: 30, attack: 22 })
    assert.equal(M.monsterSpell(block(['x'])[0], block(['x'])[0].groups[1], 'Fireball'), null)
    assert.equal(M.monsterSpell({ ...block(['x'])[0], kind: 'ritual' }, block(['x'])[0].groups[0], 'x'), null)
    // Sem dano repartível: a salvaguarda da linha Defense ou a única do texto; incapacitation vale até o dobro do círculo.
    const effectOf = (rest) => M.monsterSpellEffect(spellOf('Dominate'), { name: 'x', description: 'x', traits: [], ...rest })
    assert.deepEqual(effectOf({ defense: 'Vontade', traits: ['incapacitation'] }), { name: 'Dominate', spell: true, notes: ['rank 6'], save: { key: 'will', dc: 30 }, incap: 12 })
    assert.equal(effectOf({ description: 'Creatures can attempt a Will save to disbelieve.' }).save.key, 'will')
    assert.equal(effectOf({ description: 'attempts a Will save, then a Fortitude save.' }).save, undefined)
    assert.equal(effectOf({}).save, undefined)
    const trait = (name, text, traits = []) => M.monsterAbilityEffect({ name, text, traits }, 13)
    assert.deepEqual(trait('Inaudible Song', '120 feet. Each creature in the aura attempts a DC 32 Will save.').save, { key: 'will', dc: 32 })
    assert.deepEqual(trait('Frightful Presence', '90 feet, DC 35').save, { key: 'will', dc: 35 })
    assert.equal(trait('Improved Grab', 'Large or smaller creature, Escape DC 34.').save, undefined)
    assert.equal(trait('Petrify', 'DC 30 Fortitude save', ['Incapacitation']).incap, 13)
    assert.deepEqual(M.withCastModifiers(trait('Song', 'a DC 32 Will save'), { total: { classDc: -1 } }).save, { key: 'will', dc: 31 })
    const { usableAbility } = await import('../src/modules/initiative-tracker/monsterAttack.ts')
    assert.deepEqual([['Two Actions', 'x'], [null, 'a DC 32 Will save'], [null, '90 feet, DC 35'], [null, 'Escape DC 34.'], [null, 'She senses minds.']]
        .map(([actions, text]) => usableAbility({ actions, text })), [true, true, true, false, false])
    const part = (types, count, faces, id = 0) => ({ id, kind: 'damage', formula: `${count}d${faces}`, types, persistent: false, count, faces, flat: 0, nth: 0, occurrences: 1 })
    const text = (components, rest) => ({ name: 'x', level: 6, description: 'x', scaling: { components, rules: [] }, heightenedEntries: [], actions: 'Two Actions', traits: [], ...rest })
    const cast = (name, t, actions = null, missiles, type) => {
        const s = spellOf(name)
        return M.monsterSpellCast(s, t, actions, M.spellParts(s, t, actions).on, missiles, type)
    }
    const bolt = cast('Chain Lightning', text([part(['electricity'], 8, 12)], { defense: 'Reflexos básico' }))
    assert.deepEqual([bolt.save, bolt.chain, bolt.maxTargets], [{ key: 'reflex', dc: 30 }, true, null])
    const both = text([part(['bludgeoning'], 2, 8), part(['cold'], 2, 6, 1)], { defense: 'basic Reflex' })
    assert.equal(new Set(cast('Fireball', both).types).size, 2)
    const thrown = text([part(['bludgeoning', 'piercing', 'slashing'], 7, 6)], { traits: ['attack'] })
    assert.deepEqual([cast('Telekinetic Projectile', thrown).type, cast('Telekinetic Projectile', thrown, null, 1, 'slashing').type, cast('Telekinetic Projectile', thrown).attack], ['bludgeoning', 'slashing', 22])
    const range = { actions: 'Single Action to Three Actions' }
    const barrage = cast('Force Barrage', text([part(['force'], 1, 4)], range), 3, 4)
    assert.deepEqual([barrage.formulas, barrage.save, barrage.attack], [['1d4+1', '1d4+1', '1d4+1', '1d4+1'], undefined, undefined])
    assert.deepEqual([1, 3].map(n => { const c = cast('Harm', text([], range), n); return [c.type, c.save.key, c.maxTargets] }), [['void', 'fortitude', 1], ['void', 'fortitude', null]])

    // Prévia privada: alvo a mais não rola; no feed, sem vínculo de alvos nem CD.
    assert.equal(M.castProposal(first.combatId, 'Teste', cast('Harm', text([], range), 1), ['a', 'b']), null)
    const p = M.castProposal(first.combatId, 'Teste', bolt, ['b', 'a'])
    assert.deepEqual([p.targeting.ids, p.targeting.chain, p.damage.basic, p.check], [['b', 'a'], true, true, undefined])
    assert.ok(p.damage.total >= 8 && p.damage.total <= 96)
    const feed = monsterFeedRoll(p, [{ name: 'Ana', degree: 'critSuccess', damage: 0 }])
    assert.deepEqual([feed.targeting, feed.slug, feed.sub], [undefined, undefined, 'salvaguarda básica: Reflexos'])
    assert.ok(!/\b(CD|DC)\b/.test(JSON.stringify(feed)), 'a CD do monstro não vai à mesa')
    assert.deepEqual(feed.verdict, { kind: 'save', lines: [{ name: 'Ana', degree: 'critSuccess', damage: 0 }], against: 'reflex' })
    // Pedido de salvaguarda: sem banco, a rota não pede nada e o mestre rola.
    const { isEncounterRequest, handleEncounterRequest } = await import('../api/_lib/encounter-handler.js')
    const ask = { action: 'combat-save-request', key: p.id, title: 'x', save: 'reflex', dc: 30, targets: [{ id: 'a', slug: 'teste-a' }] }
    assert.ok(isEncounterRequest('POST', {}, ask))
    assert.equal((await handleEncounterRequest('arton-1515', 'POST', {}, ask)).body.requested, 0)
    console.log('Magias e habilidades de criatura OK')
}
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
const { classifySpell, castPlan, checkDistribution, groupByTarget, parseTargets } = await import('../src/dice/castPlan.ts')
const { readFileSync } = await import('node:fs')
const matrix = JSON.parse(readFileSync(new URL('./rules-data/combat-spells.json', import.meta.url), 'utf8'))
const spell = name => matrix.find(r => r.name === name && !r.replacedBy)
const ruleOf = r => ({ family: r.family, test: r.test, save: r.save, basic: !!r.basic, minTargets: r.min, maxTargets: r.max ?? null,
    heightenTargets: r.heightenTargets, repeat: !!r.repeat, damage: r.damage, order: r.order, hasDamage: r.damage !== 'none' || r.family === 'missiles', support: r.support, notes: r.notes ?? [] })
assert.deepEqual(parseTargets('1 or 2 creatures'), { min: 1, max: 2, creatures: true })
assert.deepEqual(parseTargets('up to 5 creatures'), { min: 1, max: 5, creatures: true })
assert.equal(parseTargets('1 creature, plus any number of additional creatures').max, null)
assert.equal(parseTargets('1 ally and 1 enemy'), null)
// Blazing Bolt: um raio por ação, alvos diferentes, dano por raio. Duas ações num alvo só = um ataque de 4d6.
const bolt = castPlan(ruleOf(spell('Blazing Bolt')), { rank: 2, actions: 3, shots: 3 })
assert.deepEqual([bolt.family, bolt.shots, bolt.maxTargets, bolt.damageRolls, bolt.support], ['rays', 3, 3, 'perShot', 'auto'])
assert.equal(checkDistribution(bolt, ['a', 'b', 'c']), null)
assert.equal(checkDistribution(bolt, ['a', 'a', 'b']), 'repeated-target')
assert.equal(checkDistribution(castPlan(ruleOf(spell('Blazing Bolt')), { rank: 2, actions: 2, shots: 1 }), ['a']), null)
// Force Barrage: seis projéteis no círculo 3, quatro em A e dois em B, somados antes da resistência.
const barrage = castPlan(ruleOf(spell('Force Barrage')), { rank: 3, actions: 3, shots: 6 })
assert.ok(barrage.repeat && barrage.groupBeforeMitigation)
const shots = ['a', 'a', 'a', 'a', 'b', 'b']
assert.equal(checkDistribution(barrage, shots), null)
const grouped = groupByTarget(shots, [4, 3, 3, 4, 3, 4])
assert.deepEqual([...grouped.values()], [14, 7])
assert.deepEqual([...grouped.values()].map(n => computeDamage({ amount: n, type: 'force', outcome: 'none' },
    { current: 50, temp: 0, weaknesses: {}, resistances: { force: 5 }, immunities: [] }).final), [9, 2])
// Electric Arc: uma ou duas criaturas, Reflexos básico cada.
const arc = castPlan(ruleOf(spell('Electric Arc')), { rank: 1 })
assert.deepEqual([arc.family, arc.save, arc.basic, arc.maxTargets], ['list', 'reflex', true, 2])
assert.equal(checkDistribution(arc, ['a']), null)
assert.equal(checkDistribution(arc, ['a', 'b', 'c']), 'too-many-targets')
// Fireball: um dano compartilhado, quatro graus independentes.
const fireball = castPlan(ruleOf(spell('Fireball')), { rank: 3 })
assert.deepEqual([fireball.family, fireball.damageRolls, fireball.maxTargets, fireball.support], ['area', 'once', null, 'auto'])
assert.deepEqual(['critSuccess', 'success', 'fail', 'critFail'].map(outcome =>
    computeDamage({ amount: 25, type: 'fire', outcome }, { current: 99, temp: 0, weaknesses: {}, resistances: {}, immunities: [] }).final), [0, 12, 25, 50])
// Cadeia, sobreposição, alvo variável e salvaguarda não básica ficam assistidas.
assert.deepEqual([spell('Chain Lightning').family, spell('Chain Lightning').order, spell('Chain Lightning').support], ['chain', 'sequential', 'assisted'])
assert.equal(spell('Falling Stars').family, 'overlap')
assert.deepEqual([spell('Heal').family, spell('Heal').save], ['perTarget', 'fortitude'])
const fear = ruleOf(spell('Fear'))
assert.deepEqual([fear.family, fear.basic, castPlan(fear, { rank: 1 }).maxTargets, castPlan(fear, { rank: 3 }).maxTargets], ['nonBasic', false, 1, 5])
// Exceções lidas na AON: [família, suporte] de cada nome.
for (const [names, family, support] of [
    // Fere no lançamento e o texto (ou a linha Defense com link) diz o teste inteiro.
    [['Lament', 'Phantom Orchestra', 'Blazing Dive', 'Necrotic Bomb', 'Pain Of Ages', 'Echo Jump', 'Visions of Danger',
        'Shatter Mind', 'Entreat the Many', 'Untwisting Iron Roots', 'Ember Doppelgänger'], 'area', 'auto'],
    [['Execute', 'Implosion', 'Desiccate', 'Blood in the Water', 'For Love, For Lightning'], 'list', 'auto'],
    [['Inkshot', 'Aqueous Blast', 'Boomerang Shot', 'Biting Words', 'Rend Magic'], 'single', 'auto'],
    [['Force Bolt'], 'missiles', 'auto'],
    // Só fere quem entra, começa ou termina o turno na área, ou por gatilho.
    [['Toxic Cloud', 'Frozen Fog', 'Acid Storm', 'Awaken Entropy', 'Suspended Retribution', 'Needle of Vengeance', 'Wall of Fire',
        'Personal Runewell', 'Shattering Gem', 'Earthquake', 'Ghostly Shift', 'Flammable Fumes', 'Dragon Form',
        "Patron's Protector", 'Sudden Swarm', 'Thundering Dominance'], 'indirect', 'assisted'],
    // Várias defesas, opções, tabela, ou Arrive e Depart.
    [['Shadow Raid', 'Summon Stampede', 'Rainbow Fumarole', 'Chthonian Wrath', 'Prismatic Spray', 'Storm Lord', 'Proximal Shift',
        'Thunderous Strike', 'Unbreaking Wave Containment', 'Incarnate Draconic Legion', 'Dehydrate'], 'mixed', 'assisted'],
    // O dano depende de quem é o alvo.
    [['Lay on Hands', 'Heartbolt', 'Quench', 'Hallowed Ground', 'Call the Ten', 'Remember the Lost'], 'perTarget', 'assisted'],
    [['Moonlight Ray'], 'single', 'assisted'],
    [['Fiendish Rift', 'Interstellar Void', 'Mirecloak', 'Crisis of Faith', 'Warp Mind', 'Dominate'], 'nonBasic', 'assisted'],
    // "Will" na linha Defense, dano da básica no texto: lidas uma a uma (`BASIC_CHECKED`).
    [['Stormburst', 'Phantasmal Calamity'], 'area', 'auto'],
    [['Daze', 'Vision of Death'], 'list', 'auto'],
    [['Resist Energy', 'Prestidigitation', 'Enlarge'], 'utility', undefined],
]) for (const name of names) {
    const r = spell(name)
    assert.ok(r, name)
    assert.deepEqual([r.family, support && r.support], [family, support], name)
}
assert.equal(matrix.filter(r => !r.replacedBy && r.support === 'pending').length, 0)
{
    // Teste dito só no texto, em magia que ninguém leu: nunca automático. Com a mesma regra na linha Defense, sim.
    const text = 'Each creature in the area takes 6d6 fire damage with a basic Reflex save.'
    const base = { name: 'Magia Nova', rank: 3, traits: [], area: '20-foot burst', text }
    assert.deepEqual([classifySpell(base).save, classifySpell(base).support], ['reflex', 'assisted'])
    assert.equal(classifySpell({ ...base, defense: 'basic Reflex' }).support, 'auto')
    assert.equal(classifySpell({ ...base, text: 'You take 2d6 fire damage.' , area: undefined }).support, 'pending')
    assert.equal(classifySpell({ ...base, text: 'You gain resistance 5 to fire damage and a +2 status bonus to damage rolls.' }).family, 'utility')
    assert.equal(classifySpell({ ...base, text: 'You deal 3d4 [mental](/Traits.aspx?ID=106) damage.' }).hasDamage, true)
}
// Nada é automático por nome traduzido ou defesa composta.
assert.notEqual(classifySpell({ name: 'Bola de Fogo', rank: 3, traits: [], area: '20-foot burst', defense: 'Reflexos básico', text: '6d6 fire damage' }).support, 'auto')
assert.equal(classifySpell({ name: 'X', rank: 1, traits: [], target: '1 creature', defense: 'AC and basic Fortitude', text: '2d6 fire damage' }).family, 'mixed')
assert.ok(matrix.length > 2000 && new Set(matrix.map(r => r.id)).size === matrix.length)
console.log('Matriz de magias e distribuição de disparos OK')
const { expandRays, uniformType } = await import('../src/modules/initiative-tracker/resolution.ts')
{
    const ray = n => ({ check: { d20: n, mod: 10, total: n + 10 }, damage: { total: 7, crit: { total: 14 }, parts: [{ total: 7 }] } })
    const cid = crypto.randomUUID()
    const roll = { id: 'r', at: 1, by: 'X', title: 'Blazing Bolt', slug: 's', rays: [ray(5), ray(15)],
        targeting: { combatId: cid, ids: ['a', 'b'], shots: ['b', 'a'], types: ['fire'] } }
    const split = expandRays(roll)
    assert.deepEqual(split.map(r => [r.id, r.targeting.ids[0], r.check.d20, r.targeting.damageType]), [['r.1', 'b', 5, 'fire'], ['r.2', 'a', 15, 'fire']])
    assert.equal(recentDamage(split, true, 2).length, 2)
    assert.deepEqual(expandRays({ ...roll, targeting: { ...roll.targeting, shots: ['a'] } }), [])
    assert.equal(uniformType({ damage: { parts: [{}, {}] }, targeting: { types: ['fire', 'fire'] } }), 'fire')
    assert.equal(uniformType({ damage: { parts: [{}, {}] }, targeting: { types: ['fire', 'cold'] } }), undefined)
    assert.equal(uniformType({ damage: { parts: [{}, { persistent: true }] }, targeting: { types: ['fire', 'fire'] } }), undefined)
    const mixed = { at: 1, check: { d20: 3 }, damage: { total: 9, crit: { total: 18 }, parts: [{}, {}] }, targeting: { types: ['fire', 'fire'] } }
    assert.equal(recentDamage([mixed], true, 2).length, 1)
    assert.equal(recentDamage([{ ...mixed, targeting: { types: ['fire', ''] } }], true, 2).length, 0)
}
console.log('Revisão por raio e tipos por parcela OK')
{
    const client = JSON.parse(readFileSync(new URL('../src/dice/combatSpellRules.json', import.meta.url), 'utf8'))
    assert.deepEqual(client['electric arc'].slice(0, 3), ['list', 'auto', 2])
    assert.deepEqual(client.fear[4], [[3, 5]])
    assert.equal(client['blazing bolt'][0], 'rays')
    assert.equal(client['scorching ray'][0], 'rays')
    assert.equal(client['magic missile'][3], 1)
    // O teste que só o texto diz chega à ficha; indirect não, porque a ficha não limita alvo de dano que vem depois.
    assert.deepEqual(client['shatter mind'], ['area', 'auto', null, 0, 0, 'will'])
    assert.deepEqual(client.inkshot, ['single', 'auto', 1, 0, 0, 'attack'])
    assert.deepEqual(client['force bolt'], ['missiles', 'auto', 1, 1])
    assert.equal(client['toxic cloud'], undefined)
    assert.ok(Object.values(client).every(r => !r[5] || r[1] === 'auto'))
    console.log('Regras de alvo da ficha OK')
}
{
    const { autoHit } = await import('../src/modules/initiative-tracker/resolution.ts')
    const part = n => ({ total: n, dice: [], flat: n })
    const roll = { id: 'f', at: 1, by: 'X', title: 'Force Barrage', slug: 's',
        damage: { total: 21, parts: [4, 3, 3, 4, 3, 4].map(part) },
        targeting: { combatId: crypto.randomUUID(), ids: ['a', 'b'], shots: ['a', 'a', 'a', 'a', 'b', 'b'], types: Array(6).fill('force') } }
    const split = expandRays(roll)
    assert.deepEqual(split.map(r => [r.targeting.ids[0], r.damage.total, r.targeting.damageType, autoHit(r)]), [['a', 14, 'force', true], ['b', 7, 'force', true]])
    assert.deepEqual(expandRays({ ...roll, targeting: { ...roll.targeting, shots: ['a'] } }), [])
    // Force Bolt: um projétil, um alvo, sem teste.
    const bolt = { ...roll, color: '#112233', title: 'Force Bolt', damage: { total: 4, parts: [part(4)] },
        targeting: { ...roll.targeting, ids: ['a'], shots: ['a'], types: ['force'] } }
    const { sanitizeTableRoll } = await import('../src/dice/tableRoll.ts')
    assert.deepEqual(sanitizeTableRoll(bolt)?.targeting?.shots, ['a'])
    assert.deepEqual(expandRays(bolt).map(r => [r.targeting.ids[0], r.damage.total, autoHit(r)]), [['a', 4, true]])
    console.log('Revisão de projéteis por alvo OK')
}
{
    // Etapa 6: gravação comum com versão. Dois aparelhos sobre a mesma versão: só o primeiro grava.
    const { writeEncounter, readEncounter } = await import('../api/_lib/encounter-store.js')
    const { handleEncounterRequest } = await import('../api/_lib/encounter-handler.js')
    const mesa = 'arton-1515'
    const { createMap } = await import('../api/_lib/map-store.js')
    const board = await createMap(mesa, 'teste-versao')
    const a = { version: 1, round: 0, combatants: [{ id: 'a' }] }
    const first = await writeEncounter(mesa, board.id, a, null, 0)
    assert.equal(typeof first, 'number')
    assert.deepEqual(await writeEncounter(mesa, board.id, { ...a, round: 9 }, null, 0), { conflict: first })
    const second = await writeEncounter(mesa, board.id, { ...a, round: 1 }, null, first)
    assert.ok(second > first)
    assert.deepEqual(await writeEncounter(mesa, board.id, { ...a, round: 2 }, null, first), { conflict: second })
    assert.equal((await readEncounter(mesa, board.id)).state.round, 1)
    const post = (base) => handleEncounterRequest(mesa, 'POST', {}, { action: 'encounter-save', map: board.id, state: a, base }, {})
    assert.equal((await post(first)).status, 409)
    assert.equal((await post(-1)).status, 400)
    assert.equal((await post(second)).status, 200)
    assert.equal((await post(undefined)).status, 200, 'cliente antigo sem versão continua gravando')
    console.log('Versão nas gravações do encontro OK')
}
{
    // Etapa 6: fatias do personagem com versão. Cura concorrente com dano: o segundo recebe o valor da mesa.
    const { writeField, readField } = await import('../api/_lib/table-store.js')
    const mesa = 'arton-1515', slug = 'teste-versao'
    const first = await writeField(mesa, slug, 'hp', { current: 30 }, null, 0)
    assert.equal(typeof first, 'number')
    assert.deepEqual((await writeField(mesa, slug, 'hp', { current: 1 }, null, 0)).conflict.data.current, 30)
    const healed = await writeField(mesa, slug, 'hp', { current: 40 }, null, first)
    const late = await writeField(mesa, slug, 'hp', { current: 20 }, null, first)
    assert.deepEqual([late.conflict.updatedAt, late.conflict.data.current], [healed, 40])
    assert.equal((await readField(mesa, slug, 'hp')).data.current, 40)
    assert.equal(typeof await writeField(mesa, slug, 'hp', { current: 5 }), 'number', 'sem versão: a última vence')
    console.log('Versão nas fatias do personagem OK')
}
{
    const { handleEncounterRequest, isEncounterRequest } = await import('../api/_lib/encounter-handler.js')
    assert.ok(isEncounterRequest('POST', {}, { action: 'combat-apply' }) && isEncounterRequest('POST', {}, { action: 'combat-undo' }))
    // Sem banco não há transação: a aplicação recusa e o caminho manual continua.
    assert.equal((await handleEncounterRequest('arton-1515', 'POST', {}, { action: 'combat-apply', key: 'r.1', map: null, changes: [{}] }, {})).status, 503)
    console.log('Rota de aplicação transacional OK')
}
{
    // O "antes" e o "depois" que a revisão manda ao banco: a mesma conta das views, sem gravar.
    const { planDamage, applyKey } = await import('../src/modules/initiative-tracker/damagePlan.ts')
    const stats = { name: 'Steel Shield', bonus: 2, hardness: 5, maxHp: 20, bt: 10, canBlock: true, destructive: false }
    const shield = { stats, hp: 20, raised: true, broken: false, destroyed: false, acBonus: 2, canBlock: true }
    const npc = { id: 'm', kind: 'npc', name: 'Ogro', current: 40, temp: 3, shield: { ...stats, hp: 20, raised: true } }
    const npcView = { combatant: npc, current: 40, temp: 3, maxHp: 50, shield }
    let p = planDamage({ view: npcView, amount: 10 }, null)
    assert.deepEqual(p.changes, [{ kind: 'npc', id: 'm', before: { current: 40, temp: 3 }, after: { current: 33, temp: 0 } }])
    // Bloqueio: Dureza 5 de 20, 15 no escudo (quebra, abaixa) e na criatura; reação gasta; blockSpent nunca gravado = null.
    p = planDamage({ view: npcView, amount: 20, blockFrom: 20 }, null)
    assert.deepEqual(p.changes[0].before, { current: 40, temp: 3, shieldHp: 20, shieldRaised: true, blockSpent: null })
    assert.deepEqual(p.changes[0].after, { current: 28, temp: 0, shieldHp: 5, shieldRaised: false, blockSpent: true })
    assert.ok(p.block.broke && p.toCreature === 15)
    // Personagem: as fatias cruas vão como "antes"; Quick Shield Block gasta a reação extra primeiro.
    const pc = { id: 'p', kind: 'pc', slug: 'teste-pc', name: 'Ana', quickShieldBlock: true }
    const pcView = { combatant: pc, current: 12, temp: 0, maxHp: 30, shield }
    const actions = { used: 1, quickUsed: false, reacted: false, shieldReacted: false, turn: 4 }
    p = planDamage({ view: pcView, amount: 0, blockFrom: 30 }, { hp: { current: 12, temp: 0 }, shield: { hp: 20, raised: true }, actions })
    assert.deepEqual(p.changes.map(c => c.field), ['hp', 'shield', 'actions'])
    assert.deepEqual(p.changes[0].after, { current: 0, temp: 0 })
    assert.ok(p.downed && p.lost === 12)
    assert.equal(p.changes[2].after.shieldReacted, true)
    assert.equal(p.changes[2].after.reacted, false)
    // Fatia de PV nunca gravada: "antes" null.
    p = planDamage({ view: pcView, amount: 4 }, { hp: undefined, shield: null, actions: null })
    assert.equal(p.changes[0].before, null)
    // Zero de dano: nada a gravar.
    assert.equal(planDamage({ view: npcView, amount: 0 }, null).changes.length, 0)
    assert.equal(applyKey('0f9a-b.2'), '0f9a-b.2')
    assert.equal(applyKey('Ab_c'), null)
    console.log('Plano da aplicação transacional OK')
}
{
    // Aplicação automática: só o que não pede decisão; o resto devolve o motivo e fica na revisão.
    const { autoResolve } = await import('../src/modules/initiative-tracker/autoApply.ts')
    const defense = { immunities: [], weaknesses: {}, resistances: { fire: 5 }, temp: 0, current: 40 }
    const view = (id, extra = {}) => ({ combatant: { id, kind: 'npc', name: id.toUpperCase(), ac: 20, immunities: [] }, current: 40, temp: 0, maxHp: 40,
        mods: { total: { ac: 0 } }, shield: null, conditions: {}, defense, ...extra })
    const views = new Map([['a', view('a')], ['b', view('b', { shield: { canBlock: true, acBonus: 2 } })],
        ['c', view('c', { conditions: { concealed: 1 } })], ['d', view('d', { current: 0 })]])
    const strike = (ids, d20, total, type = 'slashing', crit = 30) => ({ id: 'r', targeting: { combatId: 'c1', ids, damageType: type },
        check: { d20, mod: total - d20, total, mythic: false }, damage: { total: 15, parts: [{ label: '', total: 15 }], crit: { total: crit } } })
    let r = autoResolve(strike(['a'], 12, 25), views, 'c1')
    assert.ok(r.ok && r.entries[0].amount === 15 && r.lines[0].degree === 'success')
    r = autoResolve(strike(['a'], 20, 21), views, 'c1')
    assert.ok(r.ok && r.entries[0].amount === 30 && r.lines[0].degree === 'critSuccess')
    // Erro: nada a gravar, mas resolvido (sai da revisão).
    r = autoResolve(strike(['a'], 2, 15), views, 'c1')
    assert.ok(r.ok && r.entries.length === 0 && r.lines[0].final === 0)
    // Resistência a fogo 5.
    r = autoResolve(strike(['a'], 12, 25, 'fire'), views, 'c1')
    assert.ok(r.ok && r.entries[0].amount === 10)
    // Escudo que pode bloquear dano físico: revisão. Dano de fogo não é bloqueável: automático.
    assert.ok(!autoResolve(strike(['b'], 12, 30), views, 'c1').ok)
    assert.ok(autoResolve(strike(['b'], 12, 30, 'fire'), views, 'c1').ok)
    // Crítico contra imune a crítico: revisão; acerto comum segue automático.
    const golem = view('g', { combatant: { id: 'g', kind: 'npc', name: 'G', ac: 20, immunities: ['critical hits'] } })
    const withGolem = new Map([...views, ['g', golem]])
    assert.ok(!autoResolve(strike(['g'], 20, 21), withGolem, 'c1').ok)
    assert.ok(autoResolve(strike(['g'], 12, 25), withGolem, 'c1').ok)
    // Ocultação, alvo caído, outro combate, tipo desconhecido, salvaguarda básica: revisão.
    assert.ok(!autoResolve(strike(['c'], 12, 25), views, 'c1').ok)
    assert.deepEqual(autoResolve(strike(['d'], 12, 25), views, 'c1').entries, [], 'monstro caído: a rolagem vale, sem PV a tirar')
    assert.ok(!autoResolve(strike(['d'], 12, 25), new Map([['d', view('d', { current: 0, combatant: { id: 'd', kind: 'pc', name: 'D', ac: 20, immunities: [] } })]]), 'c1').ok)
    assert.ok(!autoResolve(strike(['a'], 12, 25), views, 'c2').ok)
    assert.ok(!autoResolve(strike(['a'], 12, 25, 'untyped'), views, 'c1').ok)
    assert.ok(!autoResolve({ id: 'f', targeting: { combatId: 'c1', ids: ['a'], save: 'reflex', dc: 20, damageType: 'fire' },
        damage: { total: 20, basic: true, parts: [{ label: '', total: 20 }] } }, views, 'c1').ok)
    // Projéteis já agrupados por alvo (Force Barrage): direto, sem teste.
    r = autoResolve({ id: 'm.1', targeting: { combatId: 'c1', ids: ['a'], damageType: 'force' },
        damage: { total: 7, parts: [{ label: '', total: 3 }, { label: '', total: 4 }] } }, views, 'c1')
    assert.ok(r.ok && r.entries[0].amount === 7 && !r.lines[0].degree)
    console.log('Aplicação automática OK')
}
{
    // Evasion e afins (AON: "When you roll a success on a Reflex save, you get a critical success instead").
    const { adjustSaveDegree, saveFeaturesOf } = await import('../src/modules/initiative-tracker/saveUpgrades.ts')
    assert.deepEqual(saveFeaturesOf(['Evasion', 'Sneak Attack', 'Juggernaut', 'Evasion']), ['Evasion', 'Juggernaut'])
    assert.equal(adjustSaveDegree('success', 'reflex', ['Evasion'], true).degree, 'critSuccess')
    assert.equal(adjustSaveDegree('success', 'will', ['Evasion'], true).degree, 'success')
    assert.equal(adjustSaveDegree('fail', 'reflex', ['Evasion'], true).degree, 'fail')
    assert.equal(adjustSaveDegree('success', 'fortitude', ['Juggernaut'], true).degree, 'critSuccess')
    // Improved Evasion mexe na falha (meio dano): revisão. No sucesso, o Evasion básico vale.
    assert.ok(adjustSaveDegree('fail', 'reflex', ['Evasion', 'Improved Evasion'], true).review)
    assert.equal(adjustSaveDegree('success', 'reflex', ['Evasion', 'Improved Evasion'], true).degree, 'critSuccess')
    // Personagem sem a lista (encontro antigo): revisão. Monstro sem lista: grau rolado.
    assert.equal(adjustSaveDegree('success', 'reflex', undefined, true).review, 'features')
    assert.equal(adjustSaveDegree('success', 'reflex', undefined, false).review, undefined)

    const { autoResolveSave, basicSave } = await import('../src/modules/initiative-tracker/autoApply.ts')
    const defense = { immunities: [], weaknesses: {}, resistances: {}, temp: 0, current: 40 }
    const v = (id, kind, extra = {}) => ({ combatant: { id, kind, name: id, ac: 20, saves: { reflex: 10 }, ...(kind === 'pc' ? { slug: id, saveFeatures: ['Evasion'] } : {}) },
        current: 40, temp: 0, maxHp: 40, mods: { total: { reflex: 0, ac: 0 } }, shield: null, conditions: {}, defense, ...extra })
    const views = new Map([['g', v('g', 'npc')], ['r', v('r', 'pc')], ['o', v('o', 'pc', { combatant: { id: 'o', kind: 'pc', slug: 'o', name: 'o', ac: 20 } })]])
    const fireball = (ids) => ({ id: 'fb', targeting: { combatId: 'c1', ids, save: 'reflex', dc: 20, damageType: 'fire' },
        damage: { total: 25, basic: true, parts: [{ label: '6d6', total: 25 }] } })
    assert.deepEqual(basicSave(fireball(['g'])), { key: 'reflex', dc: 20 })
    // Exemplo do plano: 25 de fogo; sucesso 12, falha 25, crítico 0. Evasion transforma o sucesso do ladino em 0.
    let r = autoResolveSave(fireball(['g', 'r']), views, 'c1', new Map([['g', { die: 5, bonus: 10 }]]))
    assert.ok(!r.ok && r.waiting)
    r = autoResolveSave(fireball(['g', 'r']), views, 'c1', new Map([['g', { die: 12, bonus: 10 }], ['r', { die: 11, bonus: 10 }]]))
    assert.ok(r.ok)
    assert.deepEqual(r.lines.map(l => [l.degree, l.final]), [['success', 12], ['critSuccess', 0]])
    assert.equal(r.entries.length, 1)
    r = autoResolveSave(fireball(['g']), views, 'c1', new Map([['g', { die: 1, bonus: 10 }]]))
    assert.ok(r.ok && r.lines[0].degree === 'critFail' && r.lines[0].final === 50)
    // PC adicionado antes da lista de características: revisão, não espera para sempre.
    r = autoResolveSave(fireball(['o']), views, 'c1', new Map([['o', { die: 11, bonus: 10 }]]))
    assert.ok(!r.ok && !r.waiting)
    // Cadeia A → B → C (Player Core pg. 319): sucesso crítico em B encerra; C não espera resposta, não sofre dano nem aparece.
    const chain = (ids) => ({ ...fireball(ids), targeting: { ...fireball(ids).targeting, chain: true } })
    const three = new Map([...views, ['c', v('c', 'npc')], ['b', v('b', 'npc')]])
    r = autoResolveSave(chain(['g', 'b', 'c']), three, 'c1', new Map([['g', { die: 5, bonus: 10 }], ['b', { die: 20, bonus: 10 }]]))
    assert.deepEqual(r.ok && r.lines.map(l => [l.id, l.final]), [['g', 25], ['b', 0]])
    // Evasion faz do sucesso um crítico: também encerra. A mesma sequência em área comum segue esperando o C.
    r = autoResolveSave(chain(['r', 'c']), three, 'c1', new Map([['r', { die: 11, bonus: 10 }]]))
    assert.deepEqual(r.ok && r.lines.map(l => l.id), ['r'])
    r = autoResolveSave(fireball(['r', 'c']), three, 'c1', new Map([['r', { die: 11, bonus: 10 }]]))
    assert.ok(!r.ok && r.waiting)
    const { chainReach } = await import('../src/modules/initiative-tracker/resolution.ts')
    assert.deepEqual([chainReach(['fail', 'critSuccess', 'fail']), chainReach(['fail', undefined, 'critFail']), chainReach([])], [2, 3, 0])
    console.log('Salvaguardas automáticas OK')
}
{
    // Resultado público: impactos na ordem numérica, sem nada além de nome, grau e dano.
    const { resultsFor } = await import('../src/services/combatResults.ts')
    const list = [{ roll: 'r', phase: 'applied', public: { 'r.10': [{ name: 'C', damage: 1 }], 'r.2': [{ name: 'B', degree: 'fail', damage: 25 }], 'r.1': [{ name: 'A', damage: 0 }] } }]
    assert.deepEqual(resultsFor(list, 'r').targets.map(t => t.name), ['A', 'B', 'C'])
    assert.equal(resultsFor(list, 'x'), null)
    const { handleEncounterRequest, isEncounterRequest } = await import('../api/_lib/encounter-handler.js')
    assert.ok(isEncounterRequest('GET', { combatResults: '1' }, null) && isEncounterRequest('POST', {}, { action: 'combat-result' }))
    assert.deepEqual(JSON.parse(JSON.stringify((await handleEncounterRequest('arton-1515', 'GET', { combatResults: '1' }, null, {})))).status ?? 200, 200)
    console.log('Resultado público OK')
}
{
    // Dano misto (AON 2309/2312): imunidade, fraqueza e resistência, cada uma uma vez por efeito.
    const { mixedDamage } = await import('../src/modules/initiative-tracker/defenses.ts')
    const none = { immunities: [], weaknesses: {}, resistances: {} }
    assert.equal(mixedDamage([{ type: 'slashing', amount: 9 }, { type: 'fire', amount: 4 }], none), 13)
    // Ferro frio + fogo + cortante: as três fraquezas, cada uma uma vez (exemplo da AON).
    assert.equal(mixedDamage([{ type: 'slashing', amount: 9 }, { type: 'fire', amount: 4 }], { ...none, weaknesses: { fire: 5, slashing: 2 } }), 20)
    // Fraqueza física com cortante + perfurante: soma uma vez.
    assert.equal(mixedDamage([{ type: 'slashing', amount: 5 }, { type: 'piercing', amount: 5 }], { ...none, weaknesses: { physical: 3 } }), 13)
    // Resistência física 5 contra cortante 3 + perfurante 4: vale uma vez, contra o perfurante (reduz 4).
    assert.equal(mixedDamage([{ type: 'slashing', amount: 3 }, { type: 'piercing', amount: 4 }], { ...none, resistances: { physical: 5 } }), 3)
    // Imune a fogo: só a parte de fogo some; resistência a fogo não reduz o cortante.
    assert.equal(mixedDamage([{ type: 'slashing', amount: 9 }, { type: 'fire', amount: 4 }], { ...none, immunities: ['fire'] }), 9)
    assert.equal(mixedDamage([{ type: 'slashing', amount: 9 }, { type: 'fire', amount: 4 }], { ...none, resistances: { fire: 10 } }), 9)

    const { autoResolve } = await import('../src/modules/initiative-tracker/autoApply.ts')
    const defense = { immunities: [], weaknesses: {}, resistances: { fire: 10 }, temp: 0, current: 40 }
    const ogre = { combatant: { id: 'o', kind: 'npc', name: 'O', ac: 18, immunities: [] }, current: 40, temp: 0, maxHp: 40,
        mods: { total: { ac: 0 } }, shield: null, conditions: {}, defense }
    const views = new Map([['o', ogre]])
    const strike = (d20, total) => ({ id: 'flaming', targeting: { combatId: 'c1', ids: ['o'], types: ['slashing', 'fire'] },
        check: { d20, mod: total - d20, total, mythic: false },
        damage: { total: 13, parts: [{ label: '', total: 9 }, { label: '', total: 4 }], crit: { total: 30 } } })
    const r = autoResolve(strike(10, 22), views, 'c1')
    assert.ok(r.ok && r.entries[0].amount === 9)
    // Crítico com vários tipos e escudo erguido diante de parte física: revisão.
    assert.ok(!autoResolve(strike(20, 22), views, 'c1').ok)
    assert.ok(!autoResolve(strike(10, 22), new Map([['o', { ...ogre, shield: { canBlock: true } }]]), 'c1').ok)
    console.log('Dano misto OK')
}
{
    const { handleEncounterRequest, isEncounterRequest } = await import('../api/_lib/encounter-handler.js')
    assert.ok(isEncounterRequest('GET', { combatPending: 'x' }, null))
    const r = await handleEncounterRequest('arton-1515', 'GET', { combatPending: '1ca0d480-bdc3-4911-9add-59667c63a673' }, null, {})
    assert.deepEqual(r.body.pending, [])
    console.log('Pendências do combate OK')
}
{
    // Bloqueio com Escudo do personagem: pede a decisão; "receber" aplica cheio; "bloquear" passa blockFrom.
    const { autoResolve } = await import('../src/modules/initiative-tracker/autoApply.ts')
    const { planDamage } = await import('../src/modules/initiative-tracker/damagePlan.ts')
    const stats = { name: 'Steel Shield', bonus: 2, hardness: 5, maxHp: 20, bt: 10, canBlock: true, destructive: false }
    const shield = { stats, hp: 20, raised: true, broken: false, destroyed: false, acBonus: 2, canBlock: true }
    const pc = { combatant: { id: 'p', kind: 'pc', slug: 'ana', name: 'Ana', ac: 18, immunities: [] }, current: 30, temp: 0, maxHp: 30,
        mods: { total: { ac: 0 } }, shield, blockReaction: 'normal', conditions: {}, defense: { immunities: [], weaknesses: {}, resistances: {}, temp: 0, current: 30 } }
    const views = new Map([['p', pc]])
    const strike = { id: 'r', targeting: { combatId: 'c1', ids: ['p'], damageType: 'slashing' },
        check: { d20: 12, mod: 10, total: 22, mythic: false }, damage: { total: 12, parts: [{ label: '', total: 12 }], crit: { total: 24 } } }
    let r = autoResolve(strike, views, 'c1')
    assert.ok(!r.ok && r.block.id === 'p' && r.block.damage === 12)
    r = autoResolve(strike, views, 'c1', new Map([['p', 'take']]))
    assert.ok(r.ok && r.entries[0].amount === 12 && r.entries[0].blockFrom === undefined)
    r = autoResolve(strike, views, 'c1', new Map([['p', 'block']]))
    assert.ok(r.ok && r.entries[0].blockFrom === 12 && r.lines[0].final === 7)
    const plan = planDamage(r.entries[0], { hp: { current: 30, temp: 0 }, shield: { hp: 20, raised: true }, actions: { used: 0, quickUsed: false, reacted: false, shieldReacted: false, turn: 1 } })
    assert.deepEqual(plan.changes.find(c => c.field === 'hp').after, { current: 23, temp: 0 })
    assert.equal(plan.changes.find(c => c.field === 'actions').after.reacted, true)
    // Sem reação, erro ou dano de fogo: não pergunta.
    assert.ok(autoResolve(strike, new Map([['p', { ...pc, blockReaction: 'none' }]]), 'c1').ok)
    assert.ok(autoResolve({ ...strike, check: { d20: 2, mod: 10, total: 12, mythic: false } }, views, 'c1').ok)
    assert.ok(autoResolve({ ...strike, targeting: { ...strike.targeting, damageType: 'fire' } }, views, 'c1').ok)
    console.log('Bloqueio decidido pelo jogador OK')
}
{
    // Ataque de monstro aplicado vai ao feed: bônus, dados, alvo, grau e dano; sem alvo nem personagem.
    const { monsterAttack, monsterFeedRoll } = await import('../src/modules/initiative-tracker/monsterAttack.ts')
    const { sanitizeTableRoll } = await import('../src/dice/tableRoll.ts')
    const { sanitizeRoll } = await import('../api/_lib/roll-store.js')
    const attack = monsterAttack('1ca0d480-bdc3-4911-9add-59667c63a673', 'Goblin Warrior', 'p', { name: 'Dogslicer', bonus: 8, damageFormula: '1d6+2', damage: { type: 'slashing' } })
    assert.ok(attack)
    const roll = monsterFeedRoll(attack, [{ name: 'Ana', degree: 'success', damage: 6 }])
    for (const clean of [sanitizeTableRoll(roll), sanitizeRoll(roll)]) {
        assert.ok(clean, 'feed aceita o ataque de monstro')
        assert.equal(clean.check.mod, 8); assert.equal(clean.slug, undefined); assert.equal(clean.targeting, undefined)
    }
    assert.deepEqual(roll.verdict, { kind: 'attack', lines: [{ name: 'Ana', degree: 'success', damage: 6 }] })
    assert.equal(sanitizeRoll(roll).verdict, undefined, 'o veredito só entra pelo servidor ou pelo mestre')
    // Erro não mostra dano; acerto não anuncia crítico; o crítico dobrado mostra o número que vale.
    const shown = (degree) => monsterFeedRoll(attack, [{ name: 'Ana', degree }])
    assert.equal(shown('fail').damage, undefined)
    assert.equal(shown('critFail').damage, undefined)
    assert.ok(shown('fail').check && sanitizeRoll(shown('fail')), 'o erro ainda mostra o d20')
    assert.equal(shown('success').damage.crit, undefined)
    assert.equal(shown('critSuccess').damage.crit.total, 2 * attack.damage.total)
    // Dado de verdade: d20 e dano variam de uma rolagem para a outra.
    const { monsterResultRoll, strikeModifiers } = await import('../src/modules/initiative-tracker/monsterAttack.ts')
    const strike = { category: 'melee', traits: [], name: 'Bite', bonus: 27, damageFormula: '3d10+16', damage: { type: 'piercing' } }
    const many = Array.from({ length: 200 }, () => monsterAttack('1ca0d480-bdc3-4911-9add-59667c63a673', 'Hydra', 'p', strike))
    assert.ok(new Set(many.map(m => m.check.d20)).size >= 15 && new Set(many.map(m => m.damage.total)).size >= 10)
    assert.ok(many.every(m => m.damage.total >= 19 && m.damage.total <= 46 && m.targeting.damageType === 'piercing'))
    // Dano que sobe ao mínimo de 1 e dado incomum (d3) também chegam à mesa: o servidor recusa conta que não fecha.
    for (const damageFormula of ['1d6-9', '2d3+1']) {
        const odd = monsterFeedRoll(monsterAttack('1ca0d480-bdc3-4911-9add-59667c63a673', 'Rato', 'p', { ...strike, damageFormula }), [{ name: 'Ana', degree: 'success' }])
        assert.ok(sanitizeRoll(odd)?.damage.total >= 1 && sanitizeTableRoll(odd), damageFormula)
    }
    // Condições do atacante: Força no corpo a corpo (e no dano), Destreza na acuidade e à distância.
    const mods = { total: { attackStr: -2, attackDex: -1, damageStr: -2 } }
    assert.deepEqual([strikeModifiers(strike, mods), strikeModifiers({ ...strike, traits: ['Finesse'] }, mods), strikeModifiers({ ...strike, category: 'ranged' }, mods)],
        [{ attack: -2, damage: -2 }, { attack: -1, damage: -2 }, { attack: -1, damage: 0 }])
    const weak = Array.from({ length: 200 }, () => monsterAttack('1ca0d480-bdc3-4911-9add-59667c63a673', 'Hydra', 'p', strike, 0, { mods, cover: 2 }))
    assert.ok(weak.every(m => m.check.mod === 25 && m.damage.total >= 17 && m.damage.total <= 44 && m.targeting.covers[0] === 2))
    const result = monsterResultRoll({ ...attack, check: undefined }, Array.from({ length: 6 }, (_, i) => ({ name: `Personagem de nome comprido ${i}`, degree: 'fail', damage: 10 })))
    assert.ok(sanitizeRoll(result)?.use.desc.includes('comprido 5') && sanitizeTableRoll(result)?.use.text.includes('60'))
    // Flurry no mesmo alvo: com resistência ou fraqueza, o mestre junta o dano dos dois Golpes.
    const { flurryNeedsReview } = await import('../src/modules/initiative-tracker/resolution.ts')
    const view = (resistances) => new Map([['p', { combatant: { resistances, weaknesses: {} } }]])
    const flurry = { title: 'Flurry of Blows — Punho', rays: [{}, {}], targeting: { ids: ['p'], shots: ['p', 'p'] } }
    assert.deepEqual([flurryNeedsReview(flurry, view({})), flurryNeedsReview(flurry, view({ physical: 5 })), flurryNeedsReview({ ...flurry, title: 'Blazing Bolt' }, view({ fire: 5 }))], [false, true, false])
    console.log('Ataque de monstro no feed OK')
}

{
    // Metade de 1 continua 1 (AON 2307); parcelas repartidas do total; vitalidade e vazio pelos traços.
    const { scaleParts } = await import('../src/modules/initiative-tracker/damage.ts')
    const { lifeImmunities, canonicalDamageType } = await import('../src/modules/initiative-tracker/defenses.ts')
    const none = { immunities: [], weaknesses: {}, resistances: {}, temp: 0, current: 50 }
    assert.equal(computeDamage({ amount: 1, type: 'fire', outcome: 'success' }, none).final, 1)
    assert.equal(computeDamage({ amount: 3, type: 'fire', outcome: 'success' }, none).final, 1)
    assert.equal(computeDamage({ amount: 1, type: 'fire', outcome: 'critSuccess' }, none).final, 0)
    const parts = [{ type: 'slashing', amount: 5 }, { type: 'fire', amount: 4 }]
    assert.deepEqual(scaleParts(parts, 18).map(p => p.amount), [10, 8])
    assert.deepEqual(scaleParts(parts, 4).map(p => p.amount), [2, 2])
    assert.deepEqual(scaleParts([{ type: 'a', amount: 5 }, { type: 'b', amount: 5 }], 5).map(p => p.amount), [3, 2])
    assert.deepEqual(scaleParts(parts, 25).map(p => p.amount), [17, 8])
    assert.deepEqual(scaleParts(parts, 0).map(p => p.amount), [0, 0])
    for (let a = 0; a < 12; a++) for (let b = 1; b < 12; b++) for (const total of [a + b, 2 * (a + b), Math.max(1, Math.floor((a + b) / 2))])
        assert.equal(scaleParts([{ type: 'x', amount: a }, { type: 'y', amount: b }], total).reduce((n, p) => n + p.amount, 0), total)
    const wet = { ...none, resistances: { fire: 3 }, weaknesses: { slashing: 2 } }
    assert.equal(computeDamage({ amount: 9, type: 'slashing', parts, outcome: 'success' }, wet).final, 4) // 2+2 → +2 −2
    assert.deepEqual(lifeImmunities(['Undead'], {}), ['void'])
    assert.deepEqual(lifeImmunities(['Human'], {}), ['vitality'])
    assert.deepEqual(lifeImmunities(['Construct'], {}), ['void', 'vitality'])
    assert.deepEqual(lifeImmunities(undefined, {}), [])
    assert.deepEqual(lifeImmunities(['Human'], { vitality: 5 }), [])
    assert.deepEqual([canonicalDamageType('negative'), canonicalDamageType('good')], ['void', undefined])
    console.log('Mínimo de 1, parcelas, vitalidade e vazio OK')
}
{
    // Cobertura (AON 2372): circunstância, não soma com o escudo; Reflexos só padrão e maior.
    const { armorClass: ca, coverSave, expandRays } = await import('../src/modules/initiative-tracker/resolution.ts')
    const { autoResolve } = await import('../src/modules/initiative-tracker/autoApply.ts')
    const view = { combatant: { id: 'o', kind: 'npc', name: 'O', ac: 18, immunities: [] }, current: 40, temp: 0, maxHp: 40, mods: { total: { ac: 0 } },
        shield: null, conditions: {}, defense: { immunities: [], weaknesses: {}, resistances: {}, temp: 0, current: 40 } }
    assert.deepEqual([ca(view, 1), ca(view, 4), ca({ ...view, shield: { acBonus: 2 } }, 1), ca({ ...view, shield: { acBonus: 2 } }, 4)], [19, 22, 20, 22])
    assert.deepEqual([coverSave(1, 'reflex'), coverSave(2, 'reflex'), coverSave(4, 'reflex'), coverSave(4, 'will')], [0, 2, 4, 0])
    const strike = covers => ({ id: 'c', targeting: { combatId: 'c1', ids: ['o'], damageType: 'fire', ...(covers ? { covers } : {}) },
        check: { d20: 10, mod: 9, total: 19, mythic: false }, damage: { total: 9, parts: [{ label: '', total: 9 }], crit: { total: 18 } } })
    const views = new Map([['o', view]])
    assert.equal(autoResolve(strike(), views, 'c1').entries.length, 1)
    assert.equal(autoResolve(strike([2]), views, 'c1').entries.length, 0)
    const one = { check: { d20: 10, mod: 9, total: 19 }, damage: { total: 9, parts: [{ total: 9 }] } }
    const rays = expandRays({ id: 'r', rays: [one, one], targeting: { combatId: 'c1', ids: ['a', 'b'], shots: ['a', 'b'], covers: [0, 4] } })
    assert.deepEqual(rays.map(r => r.targeting.covers), [undefined, [4]])
    console.log('Cobertura OK')
}
{
    // Cura por alvo: os dois ramos (AON Heal 1554, Harm 1552, Lay on Hands 2047) e o padrão por traço.
    const { healBranches, healTargets } = await import('../src/dice/perTargetSpells.ts')
    const { healDefault } = await import('../src/modules/initiative-tracker/healTargets.ts')
    const { autoResolve } = await import('../src/modules/initiative-tracker/autoApply.ts')
    const { planDamage } = await import('../src/modules/initiative-tracker/damagePlan.ts')
    const { damageUndo } = await import('../src/modules/initiative-tracker/damageUndo.ts')
    assert.deepEqual(healBranches('Heal', 3, 2, 36), { heal: 36, damage: 12, type: 'vitality' })
    assert.deepEqual(healBranches('Heal', 3, 3, 14), { heal: 14, damage: 14, type: 'vitality' })
    assert.deepEqual(healBranches('Harm', 3, 2, 14), { heal: 38, damage: 14, type: 'void' })
    assert.deepEqual(healBranches('Lay on Hands', 4, null, 11), { heal: 24, damage: 11, type: 'vitality' })
    assert.deepEqual(healBranches('Soothe', 1, null, 9), { heal: 9, damage: 0 })
    assert.deepEqual([healTargets('Heal', 3), healTargets('Heal', 2), healTargets('Lay on Hands', null)], [null, 1, 1])
    const npc = (...traits) => ({ kind: 'npc', traits })
    const vital = { heal: 9, damage: 9, type: 'vitality' }, dark = { heal: 9, damage: 9, type: 'void' }
    assert.deepEqual([npc('Human'), npc('Undead'), npc('Construct'), { kind: 'pc' }].map(c => healDefault(c, vital)), ['heal', 'damage', 'none', 'heal'])
    assert.deepEqual([npc('Human'), npc('Undead'), npc('Construct'), { kind: 'pc' }].map(c => healDefault(c, dark)), ['damage', 'heal', 'none', 'damage'])
    const roll = { id: 'h', targeting: { combatId: 'c1', ids: ['p'], heal: dark, damageType: 'void' }, damage: { total: 9, parts: [{ total: 9 }] } }
    assert.ok(!autoResolve(roll, new Map(), 'c1').ok)
    const pc = { combatant: { id: 'p', kind: 'pc', slug: 'teste' }, current: 10, temp: 3, maxHp: 15, shield: null }
    const plan = planDamage({ view: pc, amount: 0, heal: 9 }, { hp: { current: 10, temp: 3 } })
    assert.deepEqual(plan.changes, [{ kind: 'pc', slug: 'teste', field: 'hp', before: { current: 10, temp: 3 }, after: { current: 15, temp: 3 } }])
    assert.equal(plan.downed, false)
    const undo = damageUndo(pc, 0, null, 9)
    assert.equal(undo.lost, -5)
    assert.ok(undo.matches({ ...pc, current: 15 }) && !undo.matches({ ...pc, current: 14 }))
    // Personagem nunca ferido não tem fatia gravada: o desfazer leva o valor equivalente.
    const fresh = planDamage({ view: pc, amount: 5 }, { hp: undefined })
    assert.deepEqual(fresh.changes, [{ kind: 'pc', slug: 'teste', field: 'hp', before: null, after: { current: 8, temp: 0 }, restore: { current: 10, temp: 3 } }])
    console.log('Cura por alvo OK')
}
{
    // Evasion de criatura, lida da prosa (textos da AON) e aplicada ao grau.
    const { saveUpgradesOf } = await import('../api/_lib/creature-parse.js')
    const { adjustSaveDegree } = await import('../src/modules/initiative-tracker/saveUpgrades.ts')
    const read = (name, text, ability = 'X') => saveUpgradesOf(name, [{ name: ability, text }]).map(u => u.save + ':' + u.flags)
    assert.deepEqual(read('Giant Eagle', 'When a giant eagle rolls a success on a Reflex save, it gets a critical success instead.'), ['reflex:s'])
    assert.deepEqual(read('Pirate', 'When the pirate rolls a success on a Will save against a fear effect, they get a critical success instead.'), ['will:q'])
    assert.deepEqual(read('Uri Zandivar', 'If Uri rolls a success on a Will saving throw, he gets a critical success instead; if he rolls a critical failure on a Will save, he gets a failure instead.'), ['will:sc'])
    assert.deepEqual(read('Crucidaemon', 'Whenever a crucidaemon rolls a saving throw against a trap hazard, its degree of success is one better than it rolled.'), ['all:a'])
    assert.deepEqual(read('Bastion Archon', "The creature's save result is one degree of success worse than the result it rolled."), [])
    const evasion = [{ name: 'Evasion', save: 'reflex', flags: 's' }]
    assert.deepEqual(adjustSaveDegree('success', 'reflex', evasion, false), { degree: 'critSuccess', feature: 'Evasion' })
    assert.equal(adjustSaveDegree('success', 'will', evasion, false).degree, 'success')
    assert.equal(adjustSaveDegree('fail', 'reflex', [{ name: 'T', save: 'all', flags: 'a' }], false).review, 'T')
    const kept = sanitizeEncounter({ version: 1, combatants: [{ ...npc, saveUpgrades: [...evasion, { name: 1 }] }] }).combatants[0]
    assert.deepEqual(kept.saveUpgrades, evasion)
    console.log('Evasion de criatura OK')
}

{
    // O servidor resolve na hora (o mesmo pacote que `api/_lib/combat-auto.js` carrega).
    const S = await import('../api/_lib/combat-engine.gen.js')
    const { sanitizeRoll, sanitizeVerdict } = await import('../api/_lib/roll-store.js')
    const V = await import('../src/dice/verdict.ts')
    const { sanitizeTableRoll } = await import('../src/dice/tableRoll.ts')
    const hydra = { ...npcFromCreature({ name: 'False Hydra', hp: 520, ac: 34, level: 13, saves: { fort: 28, ref: 20, will: 26 } }), id: 'hydra',
        saveUpgrades: [{ name: 'Mythic Resilience', save: 'will', flags: 'b' }] }
    const fight = { ...first, combatants: [hydra], activeId: 'hydra' }
    const base = { at: 1, by: 'Eldarion', slug: 'teste-eldarion', color: '#aa0000', title: 'Longsword' }
    const strike = (d20, mod) => ({ ...base, id: 'r1', check: { d20, mod, total: d20 + mod, parts: [], mythic: false },
        damage: { total: 11, parts: [{ label: '1d8+4', total: 11, flat: 4, dice: [{ faces: 8, value: 7 }] }], crit: { total: 22, note: '×2' } },
        targeting: { combatId: first.combatId, ids: ['hydra'], damageType: 'slashing' } })
    const run = (roll, state = fight, die = () => 10) => S.resolveRoll({ roll, encounter: state, slices: {}, die })
    for (const [d20, mod, degree, damage] of [[10, 20, 'fail', 0], [14, 20, 'success', 11], [20, 14, 'critSuccess', 22], [15, 29, 'critSuccess', 22], [1, 10, 'critFail', 0]]) {
        const { verdict, impacts } = run(strike(d20, mod))
        assert.deepEqual(verdict, { kind: 'attack', lines: [{ name: 'False Hydra', degree, damage }], auto: true })
        assert.equal(impacts[0].changes.length, damage ? 1 : 0)
        if (damage) assert.deepEqual(impacts[0].changes[0].after, { current: 520 - damage, temp: 0 })
        const text = V.verdictText(verdict, verdict.lines[0], strike(d20, mod))
        assert.match(text, { fail: /^Ataque 30 errou False Hydra$/, success: /^Ataque 34 acertou False Hydra$/, critSuccess: /CRÍTICO/, critFail: /errou/ }[degree])
        assert.ok(!/CA 34|CA:/.test(text + JSON.stringify(verdict)), 'a CA não vai à mesa')
    }
    // Blazing Bolt de duas ações: uma escolha vira um ataque de 4d6, duas viram ataques separados.
    const { rayTargets } = await import('../src/dice/targeting.ts')
    const fire = { total: 15, parts: [{ label: '4d6', total: 15, flat: 0, dice: [3, 4, 3, 5].map(value => ({ faces: 6, value })) }], crit: { total: 30, note: '×2' } }
    const cast = { ...base, id: 'bolt', title: 'Blazing Bolt' }
    const aimed = (ids, covers) => ({ ...rayTargets(first.combatId, ids, 2, covers), types: ['fire'] })
    const single = { ...cast, check: strike(15, 20).check, damage: fire, targeting: aimed(['hydra']) }
    assert.equal(single.targeting.shots, undefined)
    assert.deepEqual(run(sanitizeRoll(single)).verdict.lines, [{ name: hydra.name, degree: 'success', damage: 15 }])
    const pair = { ...cast, rays: [11, 19].map(n => ({ check: strike(n, 20).check, damage: fire })), targeting: aimed(['copy', 'hydra'], [2, 0]) }
    assert.deepEqual(sanitizeTableRoll(pair).targeting, sanitizeRoll(pair).targeting)
    const two = run(sanitizeRoll(pair), { ...fight, combatants: [hydra, { ...hydra, id: 'copy', name: 'B', ac: 30 }] })
    assert.deepEqual(two.verdict.lines, [{ name: 'B', degree: 'fail', damage: 0 }, { name: hydra.name, degree: 'success', damage: 15 }])
    for (const ids of [[], ['a', 'a'], ['a', 'b', 'c']]) assert.equal(rayTargets(first.combatId, ids, 2), undefined)
    // Aplicação desligada: só o grau, sem mexer em PV. Outro combate ou alvo que saiu: nada.
    assert.deepEqual(run(strike(14, 20), { ...fight, manual: true }), { verdict: { kind: 'attack', lines: [{ name: 'False Hydra', degree: 'success' }] }, impacts: [] })
    assert.equal(run(strike(14, 20), { ...fight, combatId: crypto.randomUUID() }).verdict, null)
    assert.equal(run(strike(14, 20), { ...fight, combatants: [] }).verdict, null)
    // Salvaguarda de efeito (Fear): Vontade 26 + 10 = 36 contra CD 40 falha, e a Mythic Resilience sobe um grau.
    const fear = (extra) => ({ ...base, id: 'r2', title: 'Fear', use: { text: 'x' }, versus: { combatId: first.combatId, ids: ['hydra'], against: 'save', defense: 'will', dc: 40, ...extra } })
    const saved = run(fear()).verdict
    assert.deepEqual(saved, { kind: 'save', lines: [{ name: 'False Hydra', degree: 'success' }], against: 'will' })
    assert.equal(V.verdictText(saved, saved.lines[0], fear()), 'False Hydra passou no teste de Vontade contra Fear de Eldarion')
    // Reflexos não tem a resiliência; incapacitation sobe um grau de quem passa do limite, e não soma com a outra.
    const reflex = (incap) => run(fear({ defense: 'reflex', dc: 35, ...(incap === undefined ? {} : { incap }) })).verdict.lines[0].degree
    assert.deepEqual([reflex(), reflex(12), reflex(13)], ['fail', 'success', 'fail'])
    assert.equal(run(fear({ incap: 2 })).verdict.lines[0].degree, 'success')
    // Perícia contra a CD do alvo (Demoralize: Vontade 26 → CD 36).
    const demoralize = { ...base, id: 'r3', title: 'Demoralize', check: { d20: 12, mod: 24, total: 36, parts: [], mythic: false }, versus: { combatId: first.combatId, ids: ['hydra'], against: 'dc', defense: 'will' } }
    assert.deepEqual(run(demoralize).verdict, { kind: 'check', lines: [{ name: 'False Hydra', degree: 'success' }], against: 'will' })
    // Salvaguarda básica com dano: rola, reparte e aplica. Encontro antigo sem salvaguardas usa o preenchimento; sem ele, o mestre.
    const ball = { ...base, id: 'r4', title: 'Fireball', damage: { total: 20, basic: true, parts: [{ label: '6d6', total: 20, flat: 20, dice: [] }] },
        targeting: { combatId: first.combatId, ids: ['hydra'], damageType: 'fire', save: 'reflex', dc: 35 } }
    assert.deepEqual(run(ball).verdict, { kind: 'save', lines: [{ name: 'False Hydra', degree: 'fail', damage: 20 }], against: 'reflex', auto: true })
    const bare = { ...fight, combatants: [{ ...hydra, saves: undefined, aonName: 'False Hydra' }] }
    assert.equal(run(ball, bare).verdict, null)
    assert.ok(S.needsFill(bare.combatants[0]))
    assert.equal(S.resolveRoll({ roll: ball, encounter: bare, slices: {}, die: () => 10, fills: { hydra: { saves: { reflex: 20 } } } }).impacts.length, 1)

    // Espelhos cliente × servidor.
    for (const v of [saved, { kind: 'save', lines: [] }, { kind: 'x', lines: [{ name: 'a' }] }, { kind: 'attack', lines: [{ name: 'a', degree: 'zzz', damage: -1 }], against: 'ac', auto: 1 }, null])
        assert.deepEqual(sanitizeVerdict(v), V.sanitizeVerdict(v))
    for (const versus of [fear().versus, fear({ dc: 0 }).versus, fear({ incap: 14 }).versus, fear({ ids: ['a', 'a'] }).versus, fear({ defense: 'perception' }).versus, fear({ against: 'ac' }).versus]) {
        const raw = { ...fear(), versus }
        assert.deepEqual(sanitizeRoll(raw)?.versus, sanitizeTableRoll(raw)?.versus)
        assert.equal(!!sanitizeRoll(raw), !!sanitizeTableRoll(raw))
    }
    assert.equal(sanitizeRoll({ ...strike(14, 20), verdict: { kind: 'attack', lines: [{ name: 'x', degree: 'critSuccess' }] } })?.verdict, undefined)

    // Efeito do monstro: quem passou e quem falhou, sem CD nem o texto da habilidade.
    const { monsterEffectRoll } = await import('../src/modules/initiative-tracker/monsterAttack.ts')
    const song = monsterEffectRoll('False Hydra', { name: 'Inaudible Song', notes: [], save: { key: 'will', dc: 32 } }, [{ name: 'Ana', degree: 'fail' }])
    assert.ok(sanitizeRoll(song) && sanitizeTableRoll(song) && !JSON.stringify({ ...song, id: '', at: 0 }).includes('32'))
    assert.equal(V.verdictText(song.verdict, song.verdict.lines[0], song), 'Ana falhou no teste de Vontade contra Inaudible Song de False Hydra')
    assert.ok(sanitizeRoll(monsterEffectRoll('False Hydra', { name: 'Figment', notes: [] }, [])))

    // Persistente do crítico: entra com o dano, só no crítico, e respeita imunidade, tipo repetido e queda.
    const D = await import('../src/modules/initiative-tracker/dice.ts')
    const burning = (d20, persistent = [{ formula: '1d10', type: 'fire', source: 'Flaming' }]) => { const r = strike(d20, 14); return { ...r, damage: { ...r.damage, crit: { ...r.damage.crit, persistent } } } }
    const lasting = (roll, extra = {}) => run(roll, { ...fight, combatants: [{ ...hydra, ...extra }] }).impacts[0].changes[0]
    const lit = lasting(burning(20))
    assert.deepEqual(lit.before.persistent, [])
    assert.deepEqual(lit.after.persistent.map(({ id, ...p }) => [typeof id, p]), [['string', { formula: '1d10', type: 'fire', dc: 15, checkDue: false, sourceName: 'Flaming' }]])
    assert.equal(lasting({ ...burning(14), check: { d20: 14, mod: 20, total: 34, parts: [], mythic: false } }).after.persistent, undefined, 'acerto comum não deixa')
    assert.equal(lasting(burning(20), { immunities: ['fire'] }).after.persistent, undefined, 'imune a fogo')
    assert.equal(lasting(burning(20, [{ formula: '1d6', type: 'bleed' }]), { traits: ['Undead'] }).after.persistent, undefined, 'morto-vivo não sangra')
    assert.equal(lasting(burning(20), { current: 5 }).after.persistent, undefined, 'caiu: nada a queimar')
    const old = (formula) => ({ persistent: [{ id: 'velho', formula, type: 'fire', dc: 15, checkDue: true }] })
    assert.equal(lasting(burning(20), old('2d10')).after.persistent, undefined, 'o maior fica')
    assert.deepEqual(lasting(burning(20), old('1d6')).after.persistent.map(p => p.formula), ['1d10'], 'o maior substitui')
    assert.equal(run(burning(20), { ...fight, combatants: [{ ...hydra, resistances: { slashing: 50 } }] }).impacts[0].changes.length, 0, 'dano anulado anula o persistente')
    for (let i = 0; i < 50; i++) { const n = D.rollFormulaDetailed('2 × (1d6+1)'); assert.ok(n.total === 2 * (n.rolls[0] + 1)) }
    assert.equal(D.averageFormula('2 × (1d6+1)'), 9)
    // Na ficha publicada: a fatia nunca gravada tem o que desfazer.
    const { planDamage } = await import('../src/modules/initiative-tracker/damagePlan.ts')
    const hero = { combatant: { kind: 'pc', id: 'p', slug: 'teste-ana' }, current: 5, temp: 0, maxHp: 15, shield: null, persistent: [], defense: { immunities: [] } }
    const planned = planDamage({ view: hero, amount: 9, persistent: [{ formula: '1d6', type: 'bleed' }] }, { hp: null, shield: null, actions: null, persistent: null }).changes
    assert.deepEqual(planned.map(c => [c.field, c.before, c.restore]), [['hp', null, { current: 5, temp: 0 }], ['persistent', null, []]], 'personagem que cai continua sangrando')

    // Dano do servidor enquanto o mestre editava: junta; qualquer outra mudança na nuvem não.
    const { mergeCloudDamage } = await import('../src/modules/initiative-tracker/useEncounterCloud.ts')
    const at = (state, current, extra = {}) => ({ ...state, combatants: state.combatants.map(c => ({ ...c, current, ...extra })) })
    const renamed = at(fight, 520, { name: 'Selma' })
    assert.deepEqual(mergeCloudDamage(fight, renamed, at(fight, 500)).combatants.map(c => [c.name, c.current]), [['Selma', 500]])
    assert.equal(mergeCloudDamage(fight, at(fight, 510), at(fight, 500)).combatants[0].current, 490)
    assert.equal(mergeCloudDamage(fight, renamed, { ...at(fight, 500), round: 9 }), null)
    const mark = (id, type) => ({ id, formula: '1d6', type, dc: 15, checkDue: false })
    const joined = mergeCloudDamage(at(fight, 520, { persistent: [mark('a', 'acid')] }), at(fight, 520, { name: 'Selma', persistent: [mark('b', 'bleed')] }), at(fight, 500, { persistent: [mark('a', 'acid'), mark('f', 'fire')] })).combatants[0]
    assert.deepEqual([joined.name, joined.current, joined.persistent.map(p => p.id)], ['Selma', 500, ['b', 'f']])
    console.log('Rolagem resolvida no servidor OK')
}
{
    // Tudo o que a ficha dá ao combatente sobrevive à releitura do encontro (a Fúria sumia).
    const { readdirSync, readFileSync } = await import('node:fs')
    const { parseCharacterJson } = await import('../src/pathbuilder/types.ts')
    const { pcFromBuild } = await import('../src/modules/initiative-tracker/importCharacter.ts')
    const { sanitizeEncounter } = await import('../src/modules/initiative-tracker/encounterStorage.ts')
    const { needsFill, pcFill } = await import('../src/modules/initiative-tracker/fills.ts')
    const plain = (v) => JSON.parse(JSON.stringify(v))
    const dir = new URL('../public/characters/', import.meta.url)
    const cast = readdirSync(dir).filter((f) => f.endsWith('.json') && f !== 'index.json').map((f) => JSON.parse(readFileSync(new URL(f, dir)))).filter((j) => j.build)
    assert.ok(cast.length >= 10)
    for (const json of cast) {
        const pc = pcFromBuild(parseCharacterJson(json))
        assert.deepEqual(plain(sanitizeEncounter({ version: 1, round: 0, activeId: null, combatants: [plain(pc)] }).combatants[0]), plain(pc), pc.name)
        assert.equal(needsFill(pc), false, pc.name)
    }
    const json = cast.find((j) => j.build.name.startsWith('Brukuthur'))
    const bruk = pcFromBuild(parseCharacterJson(json))
    assert.deepEqual(bruk.rage.resist, { bludgeoning: 7, fire: 7 })
    for (const rage of [undefined, { ...bruk.rage, titan: null, resist: {} }]) assert.ok(needsFill({ ...bruk, klass: 'Bárbaro', rage }))
    assert.deepEqual(Object.keys(pcFill(json, bruk)), ['rage'])
    console.log('Combatente inteiro depois de reler o encontro OK')
}
{
    const { execFileSync } = await import('node:child_process')
    execFileSync(process.execPath, ['scripts/build-engine.mjs', '--check'], { stdio: 'pipe' })
    console.log('Pacote do servidor em dia OK')
}
