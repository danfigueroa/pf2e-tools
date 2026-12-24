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
    assert.deepEqual(targets[0], { id: player.id, name: player.name, slug: player.slug, token: '/hero.webp' })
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
    assert.deepEqual(strikeRiders('plus 2d6 fire and Grab'), { parts: [{ formula: '2d6', type: 'fire' }], persistent: [], notes: ['Grab'] })
    assert.deepEqual(strikeRiders('plus 1d6 negative, 1d4 persistent bleed, and 1d6 evil'), { parts: [{ formula: '1d6', type: 'void' }], persistent: [{ formula: '1d4', type: 'bleed' }], notes: ['1d6 evil'] })
    assert.deepEqual(strikeRiders(null), { parts: [], persistent: [], notes: [] })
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
    // O Dominate do vampiro só cita a magia: a Vontade está no texto dela.
    const cites = (text) => M.abilitySpell({ text })
    assert.deepEqual(cites('The vampire can cast dominate at will as a divine innate spell (DC 26). Casting it requires staring.'), { name: 'Dominate', rank: 0, dc: 26, attack: null })
    for (const text of ['The vampire can cast dominate (DC 26) at will as a divine innate spell.', 'DC 26. The nosferatu can cast dominate at will as a divine innate spell.', 'The vampire can cast dominate at will as a divine innate spell (DC 26 Will save).']) assert.equal(cites(text)?.dc, 26)
    assert.equal(cites('She can cast scrying once per day (DC 25).'), null)
    assert.deepEqual(M.monsterSpellEffect({ ...cites('It can cast dominate at will as a divine innate spell (DC 26)'), rank: 6 }, { name: 'Dominate', description: 'x', defense: 'Will', traits: ['Incapacitation'] }).save, { key: 'will', dc: 26 })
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

    // Heal de monstro: cura vivos e fere morto-vivo; 1 ação toca um, 3 ações pegam todos. Soothe só cura.
    const cureText = { name: 'Heal', level: 1, defense: '', traits: [], actions: 'Single Action to Three Actions', description: '', heightenedEntries: [{ level: '+1', text: '' }],
        scaling: { components: [{ id: 0, formula: '1d8', kind: 'healing', types: [], persistent: false, count: 1, faces: 8, flat: 0, nth: 0, occurrences: 1 }],
            rules: [{ level: '+1', adds: [{ id: 0, mode: 'add', count: 1, faces: 8, flat: 0 }], safe: true, resolved: true }] } }
    const useOf = (name, rank, t, n) => { const sp = { name, rank, dc: 25, attack: 17 }; return M.monsterSpellCast(sp, t, n, M.spellParts(sp, t, n).on) }
    const cure2 = useOf('Heal', 3, cureText, 2)
    assert.deepEqual([cure2.type, cure2.heal, cure2.maxTargets, cure2.save], ['vitality', { rank: 3, actions: 2 }, 1, { key: 'fortitude', dc: 25 }])
    const cureRoll = M.castProposal(first.combatId, 'Teste', cure2, ['a'])
    assert.deepEqual([cureRoll.damage.basic, cureRoll.targeting.heal.heal, cureRoll.targeting.heal.heal - cureRoll.targeting.heal.damage], [undefined, cureRoll.damage.total, 24])
    assert.equal(useOf('Heal', 3, cureText, 3).maxTargets, null)
    // Spiritual Weapon: ataque com o tipo à escolha.
    const ghostly = useOf('Spiritual Weapon', 4, text([part(['force'], 2, 8)]), null)
    assert.deepEqual([ghostly.attack, ghostly.type, ghostly.save], [17, 'force', undefined])
    // O que o app não resolve sozinho rola pela fórmula que o mestre confirma.
    const byHand = M.handCast({ name: 'Wall of Fire', rank: 4, dc: 25, attack: null }, '4d6', 'fire')
    assert.ok(M.castProposal(first.combatId, 'Teste', byHand, ['a', 'b']).damage.total >= 4)
    assert.deepEqual([M.handCast({ name: 'x', rank: 1, dc: 1, attack: null }, 'abc', 'fire'), M.handCast({ name: 'x', rank: 1, dc: 1, attack: null }, '0', 'fire')], [null, null])

    // Prévia privada: alvo a mais não rola; no feed, sem vínculo de alvos, com a CD para a mesa conferir.
    assert.equal(M.castProposal(first.combatId, 'Teste', cast('Harm', text([], range), 1), ['a', 'b']), null)
    const p = M.castProposal(first.combatId, 'Teste', bolt, ['b', 'a'])
    assert.deepEqual([p.targeting.ids, p.targeting.chain, p.damage.basic, p.check], [['b', 'a'], true, true, undefined])
    assert.ok(p.damage.total >= 8 && p.damage.total <= 96)
    const feed = monsterFeedRoll(p, [{ name: 'Ana', degree: 'critSuccess', damage: 0 }])
    assert.deepEqual([feed.targeting, feed.slug, feed.sub], [undefined, undefined, 'salvaguarda básica: Reflexos'])
    assert.deepEqual(feed.verdict, { kind: 'save', lines: [{ name: 'Ana', degree: 'critSuccess', damage: 0 }], against: 'reflex', dc: p.targeting.dc })
    // Pedido de salvaguarda: sem banco, a rota não pede nada e o mestre rola.
    const { isEncounterRequest, handleEncounterRequest } = await import('../api/_lib/encounter-handler.js')
    const ask = { action: 'combat-save-request', key: p.id, title: 'x', save: 'reflex', dc: 30, targets: [{ id: 'a', slug: 'teste-a' }] }
    assert.ok(isEncounterRequest('POST', {}, ask))
    assert.equal((await handleEncounterRequest('arton-1515', 'POST', {}, ask)).body.requested, 0)
    console.log('Magias e habilidades de criatura OK')
}
const { strikeType, strikePartTypes: partsOfStrike } = await import('../src/modules/character-viewer/rolls.ts')
const { basicDefense } = await import('../src/dice/targeting.ts')
assert.equal(basicDefense('Reflexos básicos'), 'reflex')
assert.equal(basicDefense('basic Will'), 'will')
assert.equal(basicDefense('Fortitude ou Reflexos básicos'), undefined)
assert.deepEqual(['perfurante', 'Slashing', 'sônico', 'sonic', 'slashing or piercing'].map(strikeType), ['piercing', 'slashing', 'sonic', 'sonic', undefined])
// Miranda's Arm: arma sônica com Shock e precisão, que herda o tipo da arma.
assert.deepEqual(partsOfStrike(strikeType('sônico'), [{ type: 'electricity' }, { type: 'precision', precision: true }]), ['sonic', 'electricity', 'sonic'])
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
// O Drenado que veio junto baixa o PV máximo: segue podendo desfazer.
assert.ok(undo.matches({ ...after, maxHp: 27, maxHpDelta: -3 }))
assert.ok(!undo.matches({ ...after, maxHp: 27 }))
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
    // Monstro não bloqueia sozinho; personagem que pode bloquear decide na ficha. Fogo não é bloqueável.
    assert.ok(autoResolve(strike(['b'], 12, 30), views, 'c1').ok)
    const guard = view('b', { shield: { canBlock: true, acBonus: 2, stats: { hardness: 5 } }, combatant: { id: 'b', kind: 'pc', name: 'B', ac: 20, immunities: [] } })
    assert.deepEqual(autoResolve(strike(['b'], 12, 30), new Map([['b', guard]]), 'c1').block, { id: 'b', damage: 15 })
    assert.ok(autoResolve(strike(['b'], 12, 30, 'fire'), views, 'c1').ok)
    // Crítico contra imune a crítico vira acerto comum.
    const golem = view('g', { combatant: { id: 'g', kind: 'npc', name: 'G', ac: 20, immunities: ['critical hits'] } })
    const withGolem = new Map([...views, ['g', golem]])
    r = autoResolve(strike(['g'], 20, 21), withGolem, 'c1')
    assert.ok(r.ok && r.entries[0].amount === 15 && r.lines[0].degree === 'success')
    assert.ok(autoResolve(strike(['g'], 12, 25), withGolem, 'c1').ok)
    // Ocultado (Player Core pg. 434): teste simples CD 5 antes do ataque; escondido, CD 11. Sem o d20, fica com o mestre.
    assert.ok(!autoResolve(strike(['c'], 12, 25), views, 'c1').ok)
    const veiled = (d20, list = views) => { const got = autoResolve(strike(['c'], 12, 25), list, 'c1', undefined, false, { flat: () => d20 }); return [got.lines[0].degree, got.lines[0].final, got.lines[0].flat.dc] }
    assert.deepEqual([veiled(4), veiled(5), veiled(10, new Map([['c', view('c', { conditions: { hidden: 1 } })]]))], [['fail', 0, 5], ['success', 15, 5], ['fail', 0, 11]])
    // Outro combate ou personagem caído: revisão. Tipo desconhecido entra sem tipo.
    assert.deepEqual(autoResolve(strike(['d'], 12, 25), views, 'c1').entries, [], 'monstro caído: a rolagem vale, sem PV a tirar')
    assert.ok(!autoResolve(strike(['d'], 12, 25), new Map([['d', view('d', { current: 0, combatant: { id: 'd', kind: 'pc', name: 'D', ac: 20, immunities: [] } })]]), 'c1').ok)
    assert.ok(!autoResolve(strike(['a'], 12, 25), views, 'c2').ok)
    assert.equal(autoResolve(strike(['a'], 12, 25, 'untyped'), views, 'c1').entries[0].amount, 15)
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
    // Improved Evasion (AON): falha crítica vira falha, e a falha toma metade. No sucesso, o Evasion básico vale.
    for (const d of ['fail', 'critFail']) assert.deepEqual(adjustSaveDegree(d, 'reflex', ['Evasion', 'Improved Evasion'], true), { degree: 'fail', feature: 'Improved Evasion', half: true })
    assert.ok(adjustSaveDegree('fail', 'reflex', ['Duck!'], true).review, 'só vale contra criatura Enorme')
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
    // PC adicionado antes da lista de características: vale o grau rolado.
    r = autoResolveSave(fireball(['o']), views, 'c1', new Map([['o', { die: 11, bonus: 10 }]]))
    assert.deepEqual(r.ok && r.lines.map(l => [l.degree, l.final]), [['success', 12]])
    const nimble = new Map([['r', v('r', 'pc', { combatant: { ...v('r', 'pc').combatant, saveFeatures: ['Evasion', 'Improved Evasion'] } })]])
    r = autoResolveSave(fireball(['r']), nimble, 'c1', new Map([['r', { die: 1, bonus: 5 }]]))
    assert.deepEqual([r.lines[0].degree, r.lines[0].final], ['fail', 12])
    // Persistente da salvaguarda básica: inteiro na falha, metade no sucesso, dobro na falha crítica (Player Core pg. 406).
    const acid = { ...fireball(['g']), title: 'Acid', targeting: { ...fireball(['g']).targeting, damageType: undefined, types: ['acid', 'acid'] },
        damage: { total: 10, basic: true, parts: [{ label: '', total: 10, flat: 10, dice: [] }, { label: '', persistent: true, total: 4, flat: 0, dice: [{ faces: 6, value: 1 }, { faces: 6, value: 3 }] }] } }
    assert.deepEqual([12, 5, 1, 20].map(die => autoResolveSave(acid, views, 'c1', new Map([['g', { die, bonus: 10 }]])).entries.map(e => [e.amount, e.persistent?.[0].formula])),
        [[[5, '½ × (2d6)']], [[10, '2d6']], [[20, '2 × (2d6)']], []])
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
    // Personagem a 0 PV: só na rolagem do monstro (`down`) a salvaguarda sai sozinha; sem PV a tirar, o dano mexe em Morrendo.
    const fallen = (extra = {}) => new Map([['r', v('r', 'pc', { current: 0, defense: { ...defense, current: 0 }, ...extra })]])
    const frost = { ...fireball(['r']), targeting: { ...fireball(['r']).targeting, save: 'fortitude' } }
    const con = { combatant: { ...v('r', 'pc').combatant, saves: { fortitude: 10 } } }
    const low = new Map([['r', { die: 5, bonus: 10 }]])
    assert.ok(!autoResolveSave(frost, fallen(con), 'c1', low).ok)
    r = autoResolveSave(frost, fallen(con), 'c1', low, true)
    assert.deepEqual(r.ok && r.lines.map(l => [l.degree, l.final]), [['fail', 25]])
    // Reflexos leva −4 de Inconsciente: sem a condição marcada, o grau sairia errado.
    assert.ok(!autoResolveSave(fireball(['r']), fallen(), 'c1', low, true).ok)
    assert.ok(autoResolveSave(fireball(['r']), fallen({ conditions: { dying: 1 } }), 'c1', low, true).ok)
    // Morrendo (Player Core pg. 411): +1, ou +2 no crítico; quem cai agora soma Ferido; quem segue de pé, nada.
    const { dyingFrom } = await import('../src/modules/initiative-tracker/monsterEffects.ts')
    const at = (current, conditions = {}, temp = 0) => v('r', 'pc', { current, temp, conditions })
    assert.deepEqual([dyingFrom(at(0, { dying: 1, wounded: 1 }), 5, false), dyingFrom(at(0, { dying: 1 }), 5, true), dyingFrom(at(0, { dying: 3 }), 5, true)], [2, 3, 4])
    assert.deepEqual([dyingFrom(at(10, { wounded: 1 }), 10, false), dyingFrom(at(10), 10, true), dyingFrom(at(0), 5, false)], [2, 2, 1])
    assert.deepEqual([dyingFrom(at(10), 9, true), dyingFrom(at(0, { dying: 1 }), 0, true), dyingFrom(at(0, { dying: 1 }, 8), 5, true), dyingFrom(v('g', 'npc', { current: 0 }), 5, true)], [null, null, null, null])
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
    // Crítico de ficha antiga, sem a repartição: dobra cada parcela e o que sobra é da arma (30 = 22 cortante + 8 fogo).
    assert.equal(autoResolve(strike(20, 22), views, 'c1').entries[0].amount, 22)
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
    // Desprevenido contra este ataque (AON Condition 58): −2 de circunstância, sem somar com a condição já marcada; soma com a de status.
    const { attackDegree } = await import('../src/modules/initiative-tracker/autoApply.ts')
    const { computeConditionModifiers: mods } = await import('../src/modules/character-viewer/conditions.ts')
    const under = (state) => ({ ...view, conditions: state, mods: mods(state, 5) })
    assert.deepEqual([ca(under({}), 0, true), ca(under({ 'off-guard': 1 }), 0, true), ca(under({ prone: 1 }), 0, true), ca(under({ frightened: 1 }), 0, true), ca(under({}), 2, true)],
        [16, 16, 16, 15, 18])
    const swing = (total, offGuard) => attackDegree({ check: { d20: 10, total }, targeting: { combatId: 'c1', ids: ['o'], ...(offGuard ? { offGuard: [true] } : {}) } }, under({}))
    assert.deepEqual([swing(16), swing(16, true), swing(26), swing(26, true)], ['fail', 'success', 'success', 'critSuccess'])
    assert.deepEqual(expandRays({ id: 'r', rays: [one, one], targeting: { combatId: 'c1', ids: ['a', 'b'], shots: ['a', 'b'], offGuard: [false, true] } }).map(r => r.targeting.offGuard), [undefined, [true]])
    const { monsterAttack, monsterFeedRoll } = await import('../src/modules/initiative-tracker/monsterAttack.ts')
    const { castProposal } = await import('../src/modules/initiative-tracker/monsterCast.ts')
    const { resolveEffect } = await import('../src/modules/initiative-tracker/monsterEffects.ts')
    const jab = (offGuard) => monsterAttack('c1', 'M', 'o', { name: 'Jaws', bonus: 8, damageFormula: '1d6', damage: { type: 'piercing' }, traits: [] }, 0, { offGuard })
    assert.deepEqual([jab(true).targeting.offGuard, jab(false).targeting.offGuard], [[true], undefined])
    assert.match(monsterFeedRoll(jab(true), [{ name: 'O', degree: 'success' }]).note, /−2/)
    const ray = { name: 'Ray', formulas: ['1d6'], type: 'fire', attack: 8, maxTargets: 1, notes: [], offGuard: true }
    assert.deepEqual(castProposal('c1', 'M', ray, ['o']).targeting.offGuard, [true])
    assert.equal(castProposal('c1', 'M', { ...ray, attack: undefined, save: { key: 'reflex', dc: 20 } }, ['o']).targeting.offGuard, undefined)
    const vine = (offGuard) => resolveEffect({ name: 'Tangle Vine', notes: [], attack: 6, offGuard }, [under({})], () => 10).outcomes[0].degree
    assert.deepEqual([vine(false), vine(true)], ['fail', 'success'])
    console.log('Cobertura e Desprevenido OK')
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
    // CA 34: 33 erra e acerta com o alvo desprevenido; 42 vira crítico. Também na magia de ataque sem dano (`versus`).
    const flanked = (total, offGuard) => ({ ...strike(12, total - 12), targeting: { ...strike(12, 0).targeting, ...(offGuard ? { offGuard } : {}) } })
    const degreeOf = (roll) => run(sanitizeRoll(roll)).verdict.lines[0].degree
    assert.deepEqual([degreeOf(flanked(33)), degreeOf(flanked(33, [true])), degreeOf(flanked(42)), degreeOf(flanked(42, [true]))], ['fail', 'success', 'success', 'critSuccess'])
    const vine = (offGuard) => ({ ...base, id: 'vine', title: 'Tangle Vine', check: strike(12, 21).check, versus: { combatId: first.combatId, ids: ['hydra'], against: 'ac', ...(offGuard ? { offGuard } : {}) } })
    assert.deepEqual([degreeOf(vine()), degreeOf(vine([true]))], ['fail', 'success'])
    assert.deepEqual(sanitizeTableRoll(vine([true])).versus, sanitizeRoll(vine([true])).versus)
    for (const ids of [[], ['a', 'a'], ['a', 'b', 'c']]) assert.equal(rayTargets(first.combatId, ids, 2), undefined)
    // Aplicação desligada: só o grau, sem mexer em PV. Outro combate ou alvo que saiu: nada.
    assert.deepEqual(run(strike(14, 20), { ...fight, manual: true }), { verdict: { kind: 'attack', lines: [{ name: 'False Hydra', degree: 'success' }] }, impacts: [] })
    assert.equal(run(strike(14, 20), { ...fight, combatId: crypto.randomUUID() }).verdict, null)
    assert.equal(run(strike(14, 20), { ...fight, combatants: [] }).verdict, null)
    // Salvaguarda de efeito (Fear): Vontade 26 + 10 = 36 contra CD 40 falha, e a Mythic Resilience sobe um grau.
    const fear = (extra) => ({ ...base, id: 'r2', title: 'Fear', use: { text: 'x' }, versus: { combatId: first.combatId, ids: ['hydra'], against: 'save', defense: 'will', dc: 40, ...extra } })
    const saved = run(fear()).verdict
    assert.deepEqual(saved, { kind: 'save', lines: [{ name: 'False Hydra', degree: 'success', save: { d20: 10, mod: 26 } }], against: 'will' })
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
    assert.deepEqual(run(ball).verdict, { kind: 'save', lines: [{ name: 'False Hydra', degree: 'fail', damage: 20, save: { d20: 10, mod: 20 } }], against: 'reflex', auto: true })
    const bare = { ...fight, combatants: [{ ...hydra, saves: undefined, aonName: 'False Hydra' }] }
    assert.equal(run(ball, bare).verdict, null)
    assert.ok(S.needsFill(bare.combatants[0]))
    assert.equal(S.resolveRoll({ roll: ball, encounter: bare, slices: {}, die: () => 10, fills: { hydra: { saves: { reflex: 20 } } } }).impacts.length, 1)

    // Heal do Woyd em quem está Morrendo: cura, acorda e soma Ferido; no morto-vivo, Fortitude básica com o dano sem o +8.
    const ana = { ...first.combatants.find(c => c.kind === 'pc'), id: 'ana', slug: 'teste-ana', name: 'Ana', baseMaxHp: 50 }
    const ghoul = { ...hydra, id: 'ghoul', name: 'Ghoul', traits: ['Undead'], saves: { fortitude: 10, reflex: 5, will: 5 }, saveUpgrades: [], current: 60, maxHp: 60 }
    const golem = { ...ghoul, id: 'golem', name: 'Golem', traits: ['Construct'] }
    const heal = { ...base, id: 'r5', title: 'Heal', damage: { total: 36, parts: [{ label: '3d8+24', total: 36, flat: 36, dice: [] }] },
        targeting: { combatId: first.combatId, ids: ['ana', 'ghoul', 'golem'], save: 'fortitude', dc: 25, heal: { heal: 36, damage: 12, type: 'vitality' } } }
    const cured = S.resolveRoll({ roll: sanitizeRoll(heal), encounter: { ...fight, activeId: 'ana', combatants: [ana, ghoul, golem] }, die: () => 10,
        slices: { 'teste-ana': { hp: { current: 0, temp: 0 }, conditions: { dying: 2, wounded: 1, frightened: 1 } } } })
    assert.deepEqual(cured.verdict, { kind: 'heal', against: 'fortitude', auto: true, lines: [{ name: 'Ana', healed: 36 },
        { name: 'Ghoul', degree: 'fail', damage: 12, save: { d20: 10, mod: 10 } }, { name: 'Golem' }] })
    assert.deepEqual(cured.impacts[0].changes.map(c => c.after), [{ current: 36, temp: 0 }, { wounded: 2, frightened: 1 }, { current: 48, temp: 0 }])
    assert.deepEqual(cured.verdict.lines.map(l => V.verdictText(cured.verdict, l, heal)), ['Heal de Eldarion curou 36 PV de Ana', 'Ghoul falhou no teste de Fortitude contra Heal de Eldarion', 'Heal de Eldarion não afeta Golem'])
    assert.equal(S.resolveRoll({ roll: heal, encounter: { ...fight, manual: true, activeId: 'ana', combatants: [ana, ghoul, golem] }, slices: {}, die: () => 10 }).verdict, null, 'desligado: o mestre decide')
    // Golpe da Miranda como o feed gravou: parcela sem tipo não segura a rolagem.
    const miranda = { ...strike(14, 20), damage: { total: 30, parts: [10, 5, 5, 10].map(total => ({ label: 'x', total, flat: total, dice: [] })), crit: { total: 60, note: '' } },
        targeting: { combatId: first.combatId, ids: ['hydra'], types: ['', 'electricity', '', 'slashing'] } }
    assert.deepEqual(run(miranda, { ...fight, combatants: [{ ...hydra, resistances: { electricity: 3 } }] }).verdict.lines, [{ name: 'False Hydra', degree: 'success', damage: 27 }])
    // Flurry no mesmo alvo: resistência 5 desconta uma vez do total dos dois Golpes, e fraqueza 5 soma uma vez.
    const fist = { check: strike(14, 20).check, damage: { total: 10, parts: [{ label: 'x', total: 10, flat: 10, dice: [] }], crit: { total: 20, note: '' } } }
    const flurry = { ...base, id: 'r6', title: 'Flurry of Blows — Punho', rays: [fist, fist], targeting: { combatId: first.combatId, ids: ['hydra'], shots: ['hydra', 'hydra'], types: ['bludgeoning'] } }
    const both = (extra) => run(flurry, { ...fight, combatants: [{ ...hydra, ...extra }] }).verdict.lines.map(l => l.damage)
    assert.deepEqual([both({}), both({ resistances: { bludgeoning: 5 } }), both({ weaknesses: { bludgeoning: 5 } })], [[10, 10], [5, 10], [15, 10]])
    // Alvo ocultado: o teste simples vai à mesa, também em magia sem dano.
    const mist = { ...fight, combatants: [{ ...hydra, conditions: { concealed: 1 } }] }
    const blind = run(strike(14, 20), mist, () => 4).verdict
    assert.deepEqual(blind.lines, [{ name: 'False Hydra', degree: 'fail', damage: 0, flat: { d20: 4, dc: 5 } }])
    assert.equal(V.verdictText(blind, blind.lines[0], strike(14, 20)), 'Longsword não atingiu False Hydra: teste simples 4 contra CD 5')
    // Spellstrike com magia de salvaguarda: `review` sobrevive ao servidor, o grau sai, e só o acerto espera o mestre.
    const both2 = (d20) => sanitizeRoll({ ...strike(d20, 20), targeting: { ...strike(d20, 20).targeting, review: true } })
    assert.deepEqual(sanitizeTableRoll(both2(14)).targeting, both2(14).targeting)
    assert.deepEqual([run(both2(14)).impacts.length, run(both2(14)).verdict.lines[0].degree, run(both2(5)).verdict.auto], [0, 'success', true])

    // Heroism ligado na ficha (campo `uses`): vale na salvaguarda que o servidor rola, junto com o Amedrontado.
    const brave = S.resolveRoll({ roll: ball, encounter: fight, die: () => 10, slices: { 'teste-pc': { uses: { 'on:heroism': 2 } } } }).verdict?.lines.find(l => l.save && l.name !== 'False Hydra')
    const plain = S.resolveRoll({ roll: ball, encounter: fight, die: () => 10, slices: {} }).verdict?.lines.find(l => l.save && l.name !== 'False Hydra')
    if (brave && plain) assert.ok(brave.save.mod >= plain.save.mod)
    const { computeConditionModifiers, effectiveParts } = await import('../src/modules/character-viewer/conditions.ts')
    const { withHeroism, spellEffectOf } = await import('../src/modules/character-viewer/spellEffects.ts')
    const lifted = withHeroism(computeConditionModifiers({ frightened: 1 }, 10), 2)
    assert.deepEqual([lifted.total.will, lifted.total.ac, lifted.total.spellDc], [1, -1, -1])
    assert.deepEqual(effectiveParts(lifted, 'will').map(p => p.value).sort(), [-1, 2])
    assert.deepEqual([3, 5, 6, 8, 9].map(r => spellEffectOf('Heroism', r).bonus), [1, 1, 2, 2, 3])
    assert.deepEqual([spellEffectOf('False Vitality', 4).amount, spellEffectOf('Fireball', 3)], [16, null])

    // Slow e Haste de jogador (AON): a condição do grau vai para o alvo, com prazo no turno de quem conjurou.
    const { playerSpellEffects } = await import('../src/modules/initiative-tracker/playerCast.ts')
    const { monsterSpellEffect } = await import('../src/modules/initiative-tracker/monsterCast.ts')
    const { mergeCloudDamage: mergeSpell } = await import('../src/modules/initiative-tracker/useEncounterCloud.ts')
    const slowText = { name: 'Slow', level: 3, traits: ['Concentrate', 'Manipulate'], defense: 'Fortitude', duration: 'varies',
        description: 'You dilate the flow of time around the target, slowing its actions. Critical Success The target is unaffected. Success The target is slowed 1 for 1 round. Failure The target is slowed 1 for 1 minute. Critical Failure The target is slowed 2 for 1 minute.',
        damage: '', damageType: '', heightened: {}, heightenedEntries: [{ level: '6th', text: 'You can target up to 10 creatures.' }] }
    const slows = playerSpellEffects('Slow', 3, slowText, 2)
    assert.deepEqual(['critSuccess', 'success', 'fail', 'critFail'].map(d => slows[d]?.map(e => [e.id, e.value, e.lasts?.turns, e.lasts?.of])),
        [undefined, [['slowed', 1, 1, 'source']], [['slowed', 1, 10, 'source']], [['slowed', 2, 10, 'source']]])
    const eldarion = { ...ana, id: 'eld', slug: 'teste-eldarion', name: 'Eldarion' }
    const table = { ...fight, activeId: 'eld', combatants: [eldarion, { ...ana, saves: { fortitude: 5, reflex: 5, will: 5 } }, ghoul] }
    const slow = (extra) => ({ ...base, id: 'r7', title: 'Slow', use: { text: 'x' }, versus: { combatId: first.combatId, ids: ['ghoul', 'ana'], against: 'save', defense: 'fortitude', dc: 25, effects: slows, ...extra } })
    const castAt = (roll, state = table, slices = {}, d = 10) => S.resolveRoll({ roll: sanitizeRoll(roll), encounter: state, slices, die: () => d })
    const slowed = castAt(slow({ ids: ['ghoul'] }))
    assert.deepEqual([slowed.verdict.auto, slowed.verdict.lines[0].degree, slowed.verdict.lines[0].effects.length, slowed.impacts.length], [true, 'fail', 1, 1])
    const [onGhoul] = slowed.impacts[0].changes
    assert.deepEqual([onGhoul.kind, onGhoul.id, onGhoul.after.conditions, onGhoul.after.timers.slowed.by, onGhoul.after.timers.slowed.left], ['npc', 'ghoul', { slowed: 1 }, 'eld', 10])
    assert.deepEqual(castAt(slow({ ids: ['ghoul'] }), table, {}, 1).impacts[0].changes[0].after.conditions, { slowed: 2 })
    assert.deepEqual(castAt(slow({ ids: ['ghoul'], dc: 20 })).impacts[0].changes[0].after.timers.slowed.left, 1)
    assert.deepEqual(castAt(slow({ ids: ['ghoul'], dc: 10 })).impacts[0].changes, [], 'sucesso crítico: nada')
    // Em personagem a condição vai para a ficha e o prazo, para o encontro; o que ele já tinha fica.
    const pcSlow = castAt(slow({ ids: ['ana'], dc: 60 }), table, { 'teste-ana': { conditions: { frightened: 1 } } }, 10).impacts[0].changes
    assert.deepEqual(pcSlow.map(c => [c.kind, c.slug ?? c.id, c.field ?? Object.keys(c.after)]), [['npc', 'ana', ['timers']], ['pc', 'teste-ana', 'conditions']])
    assert.deepEqual([pcSlow[1].before, pcSlow[1].after], [{ frightened: 1 }, { frightened: 1, slowed: 2 }])
    const never = castAt(slow({ ids: ['ana'], dc: 60 })).impacts[0].changes.find(c => c.kind === 'pc')
    assert.deepEqual([never.before, never.restore], [null, {}])
    assert.deepEqual(castAt(slow(), { ...table, manual: true }).impacts, [], 'desligado: só o grau')
    assert.deepEqual(castAt(slow({ ids: ['ghoul'], effects: { fail: [{ id: 'dead', value: 1, label: 'x' }] } })).impacts[0].changes, [], 'condição desconhecida não entra')
    const haste = (spell, rank, ids) => ({ ...base, id: 'r8', title: spell, use: { text: 'x' }, versus: { combatId: first.combatId, ids, against: 'grant', grant: { spell, rank, label: 'Acelerado' } } })
    const hasted = castAt(haste('Haste', 3, ['ana']))
    assert.deepEqual([hasted.verdict.kind, hasted.verdict.auto, hasted.impacts[0].changes.find(c => c.kind === 'pc').after, hasted.impacts[0].changes[0].after.timers.quickened.left], ['effect', true, { quickened: 1 }, 10])
    assert.equal(V.verdictText(hasted.verdict, hasted.verdict.lines[0], haste('Haste', 3, ['ana'])), 'Haste de Eldarion em Ana')
    assert.equal(castAt(haste('Haste', 3, ['ana', 'ghoul'])).impacts.length, 0, '3º rank: um alvo')
    assert.equal(castAt(haste('Haste', 7, ['ana', 'ghoul'])).impacts.length, 1)
    assert.equal(castAt(haste('Fireball', 3, ['ana'])).impacts.length, 0)
    assert.deepEqual(castAt(haste('Heroism', 6, ['ana']), table, { 'teste-ana': { uses: { x: 1 } } }).impacts[0].changes[0].after, { x: 1, 'on:heroism': 2 })
    for (const raw of [slow(), slow({ effects: { fail: [{ id: 'SLOW', value: 1, label: 'x' }, { id: 'slowed', value: 99, label: 'x' }, { id: 'slowed', value: 1, label: 'x', lasts: { turns: 1.5, of: 'source', at: 'start' } }] } }),
        slow({ effects: 'x' }), haste('Haste', 3, ['ana']), haste('', 3, ['ana']), haste('Haste', 11, ['ana']), haste('Haste', '3', ['ana'])]) assert.deepEqual(sanitizeRoll(raw)?.versus, sanitizeTableRoll(raw)?.versus)
    assert.deepEqual(sanitizeRoll(slow()).versus.effects, slows)
    // Monstro: Slow em jogador sai do mesmo texto; Haste num aliado não rola nada.
    const lich = (name, english) => monsterSpellEffect({ name, rank: 3, dc: 25, attack: null }, english, english.description, 2, english.heightenedEntries)
    assert.deepEqual([lich('Slow', slowText).save, lich('Slow', slowText).outcomes.critFail.conditions[0].value], [{ key: 'fortitude', dc: 25 }, 2])
    const gives = lich('Haste', { name: 'Haste', traits: [], defense: '', description: 'It gains the quickened condition.', heightenedEntries: [] })
    assert.deepEqual([gives.sure, gives.save, gives.outcomes.success.conditions[0].id, gives.maxTargets], [true, undefined, 'quickened', 1])
    // Ficha da AON: a vírgula de dentro dos parênteses não separa magia, e a contagem segue sendo contagem.
    const { parseCreatureStatblock } = await import('../api/_lib/creature-parse.js')
    const { parseSpellEntry, spellCopies } = await import('../src/modules/monster-scaler/spellcasting.ts')
    const hag = parseCreatureStatblock('<title level="2" right="Creature 9">x</title>\n**Perception** +18\n\n---\n\n**AC** 28\n**HP** 170\n\n---\n\n**Speed** 25 feet\n\n**Occult Innate Spells** DC 28\n- **5th**\n[Nightmare](/Spells.aspx?ID=208), [Shadow Blast](/Spells.aspx?ID=273) (x2, from heartstone), [Weird](/x) () (4 slots), [_fear_](/x)<sup>E</sup>').spellcasting[0].groups[0].spells.map(parseSpellEntry)
    assert.deepEqual(hag.map(s => [s.name, s.note, spellCopies(s)]), [['Nightmare', null, 1], ['Shadow Blast', 'x2; from heartstone', 2], ['Weird', '4 slots', 1], ['fear', 'E', 1]])
    // Blocos com outro nome: magias de foco da classe, com a CD da tradição quando a ficha não repete.
    const bard = parseCreatureStatblock('<title level="2" right="Creature 9">x</title>\n**Perception** +18\n\n---\n\n**AC** 28\n**HP** 170\n\n---\n\n**Speed** 25 feet\n\n**Occult Spontaneous Spells** DC 28, attack +20\n- **1st**\n[Heal](/Spells.aspx?ID=1)\n\n**Bard Composition Spells 1 Focus Point,**\n- **Cantrips (5th)**\n[Courageous Anthem](/Spells.aspx?ID=2)\n\n**Spell Shield** It has a shield.')
    assert.deepEqual([bard.spellcasting.map(b => [b.label, b.dc, b.attack, b.groups[0].spells[0]]), bard.abilities.map(b => b.name)],
        [[['Occult Spontaneous Spells', 28, 20, 'Heal'], ['Bard Composition Spells', 28, 20, 'Courageous Anthem']], ['Spell Shield']])
    // Shadow Blast (Player Core pg. 356): tipo à escolha e, por alvo, a melhor entre Reflexos e Vontade, com um dano só.
    const { monsterSpellCast, castProposal, splitByChoice } = await import('../src/modules/initiative-tracker/monsterCast.ts')
    const { buildScaling: scalingOf } = await import('../api/_lib/spell-scaling.js')
    const shadowText = { name: 'Shadow Blast', level: 5, traits: ['Shadow'], actions: 'Two Actions', defense: "basic Reflex or Will (target's choice)", description: 'The blast deals 6d8 damage of the type you chose to each creature in the area.', heightenedEntries: [] }
    shadowText.scaling = scalingOf(shadowText.description, [])
    const shadow = monsterSpellCast({ name: 'Shadow Blast', rank: 5, dc: 28, attack: null }, shadowText, null, new Set([0]), 1, 'cold')
    assert.deepEqual([shadow.type, shadow.formulas, shadow.save, shadow.maxTargets], ['cold', ['6d8'], { key: 'reflex', dc: 28, or: 'will' }, null])
    const blast = castProposal('c', 'Night Hag', shadow, ['a', 'b', 'c'])
    const halves = splitByChoice(blast, shadow.save.or, (id, key) => ({ a: { reflex: 20, will: 12 }, b: { reflex: 9, will: 15 }, c: { reflex: 10, will: 10 } })[id][key])
    assert.deepEqual(halves.map(p => [p.targeting.save, p.targeting.ids, p.damage.total === blast.damage.total]), [['reflex', ['a', 'c'], true], ['will', ['b'], true]])
    assert.notEqual(halves[0].id, halves[1].id)
    // A condição que o servidor pôs entra sem desfazer o que o mestre editava.
    const edited = { ...table, combatants: table.combatants.map(c => c.id === 'ghoul' ? { ...c, name: 'Selma', conditions: { prone: 1 } } : c) }
    const cloudy = { ...table, combatants: table.combatants.map(c => c.id === 'ghoul' ? { ...c, conditions: { slowed: 1 }, timers: onGhoul.after.timers } : c) }
    const both3 = mergeSpell(table, edited, cloudy)?.combatants.find(c => c.id === 'ghoul')
    assert.deepEqual([both3?.name, both3?.conditions, both3?.timers?.slowed.left], ['Selma', { prone: 1, slowed: 1 }, 10])

    // Veneno na arma (GM Core pg. 248): o acerto expõe o alvo à salvaguarda, e a falha entra no estágio, tudo na mesma mudança.
    const { normalizeAffliction } = await import('../api/_lib/affliction-parse.js')
    const { parseStage } = await import('../src/modules/initiative-tracker/stageParse.ts')
    const toxin = (over, ...stage) => normalizeAffliction({ _source: { name: 'Toxic Effluence', category: 'equipment', level: 10, trait: ['Contact', 'Poison'], saving_throw: 'DC 29 Fortitude', duration_raw: '6 rounds', stage, ...over } })
    const effluence = toxin({}, '3d6 poison damage, 3d6 fire damage, clumsy 1, and enfeebled 1 (1 round)', '4d6 poison damage, 4d6 fire damage, clumsy 2, and enfeebled 2 (1 round)', '5d6 poison damage, 5d6 fire damage, clumsy 3, and enfeebled 3 (1 round)')
    const giant = { ...ghoul, id: 'giant', name: 'Cloud Giant', traits: ['Giant'], ac: 30, maxHp: 220, current: 220, temp: 0, saves: { fortitude: 19, reflex: 10, will: 10 }, immunities: [], resistances: {}, weaknesses: {} }
    const stab = (d20, extra) => sanitizeRoll({ ...base, id: 'r9', slug: 'teste-ana', title: 'Golpe', check: { d20, mod: 22, total: d20 + 22, mythic: false, parts: [] },
        damage: { parts: [{ label: 'x', dice: [], flat: 30, total: 30 }], total: 30, crit: { total: 60, note: '' } },
        targeting: { combatId: first.combatId, ids: ['giant'], damageType: 'piercing', poison: { name: 'Toxic Effluence', stages: [['Desajeitado 1', 'Enfraquecido 1'], ['Desajeitado 2', 'Enfraquecido 2']] }, ...extra } })
    const envenom = (save, { d20 = 12, def = effluence, target = {}, slices = {}, ids } = {}) => S.resolveRoll({ roll: stab(d20, ids ? { ids } : {}), slices, poison: def,
        encounter: { ...table, activeId: 'ana', combatants: [{ ...ana, ac: 20, saves: { fortitude: 5, reflex: 5, will: 5 } }, { ...eldarion, ac: 20, saves: { fortitude: 5, reflex: 5, will: 5 } }, { ...giant, ...target }] }, die: (key, faces = 20) => faces === 20 ? save : 3 })
    const failedSave = envenom(5)
    assert.deepEqual(failedSave.verdict.lines, [{ name: 'Cloud Giant', degree: 'success', damage: 30, after: { name: 'Toxic Effluence', against: 'fortitude', dc: 29, degree: 'fail', save: { d20: 5, mod: 19 }, stage: 1, effects: ['Desajeitado 1', 'Enfraquecido 1'], damage: 18 } }])
    const [poisoned] = failedSave.impacts[0].changes
    assert.deepEqual([failedSave.impacts[0].changes.length, poisoned.after.current, poisoned.before.afflictions, poisoned.after.afflictions.map(a => [a.def.name, a.stage, a.roundsLeft, a.maxRoundsLeft]), failedSave.impacts[0].targets[0].damage],
        [1, 172, [], [['Toxic Effluence', 1, 1, 6]], 48])
    assert.deepEqual([envenom(1).verdict.lines[0].after.stage, envenom(1).verdict.lines[0].after.damage], [2, 24], 'falha crítica: estágio 2')
    assert.deepEqual([envenom(10).verdict.lines[0].after.degree, envenom(10).impacts[0].changes[0].after], ['success', { current: 190, temp: 0 }], 'passou: só o Golpe')
    assert.deepEqual([envenom(5, { d20: 5 }).verdict.lines[0].after, envenom(5, { d20: 5 }).impacts[0].changes], [undefined, []], 'errou: sem veneno')
    // Crítico do Golpe não dobra o veneno; resistência e imunidade valem por tipo; quem caiu com o Golpe não rola.
    assert.deepEqual([envenom(5, { d20: 20 }).verdict.lines[0].damage, envenom(5, { d20: 20 }).verdict.lines[0].after.damage], [60, 18])
    assert.equal(envenom(5, { target: { resistances: { fire: 5 } } }).verdict.lines[0].after.damage, 13)
    assert.deepEqual([envenom(5, { target: { immunities: ['poison'] } }).verdict.lines[0].after, envenom(5, { target: { immunities: ['poison'] } }).impacts[0].changes[0].after], [{ name: 'Toxic Effluence', state: 'immune' }, { current: 190, temp: 0 }])
    assert.equal(envenom(5, { target: { current: 30 } }).verdict.lines[0].after, undefined)
    // Nova dose do mesmo veneno: sobe do estágio 1 para o 2, na mesma aflição, sem renovar a duração máxima.
    const sick = poisoned.after.afflictions.map(a => ({ ...a, maxRoundsLeft: 4 }))
    const [again] = envenom(5, { target: { afflictions: sick } }).impacts[0].changes
    assert.deepEqual([again.before.afflictions, again.after.afflictions.map(a => [a.id === sick[0].id, a.stage, a.maxRoundsLeft])], [sick, [[true, 2, 4]]])
    const worst = envenom(5, { target: { afflictions: sick.map(a => ({ ...a, stage: 3 })) } }).verdict.lines[0].after
    assert.deepEqual([worst.stage, worst.damage], [3, undefined], 'já no último estágio: o dano não se repete')
    // Veneno não achado: nada inventado.
    assert.deepEqual([envenom(5, { def: null })].map(r => [r.verdict.auto, r.verdict.lines[0].after.state, r.impacts[0].changes[0].after]), [[true, 'check', { current: 190, temp: 0 }]])
    // Tempo de início (Player Core pg. 430, Fearweed): a aflição fica no alvo sem efeito, só o início corre, e nova dose sobe o estágio sem mudar o prazo.
    const L = await import('../src/modules/initiative-tracker/afflictions.ts')
    const fearweed = { ...effluence, name: 'Fearweed', onsetRaw: '1 minute', maxDurationRaw: '6 minutes' }
    const waiting = envenom(5, { def: fearweed })
    assert.deepEqual([waiting.verdict.auto, waiting.verdict.lines[0].after.state, waiting.verdict.lines[0].after.damage, waiting.impacts[0].changes[0].after.current], [true, 'onset', undefined, 190])
    const asleep = waiting.impacts[0].changes[0].after.afflictions
    assert.deepEqual([asleep[0].stage, asleep[0].onsetLeft, L.stageDamage(asleep[0]), L.stageConditions(asleep[0])], [1, 10, [], {}])
    assert.equal(envenom(1, { def: fearweed }).impacts[0].changes[0].after.afflictions[0].stage, 2)
    const ticked = L.tickAfflictions(L.sanitizeAfflictions(JSON.parse(JSON.stringify(asleep)))).next
    assert.deepEqual([ticked[0].onsetLeft, ticked[0].roundsLeft, ticked[0].maxRoundsLeft], [9, 1, 60])
    const redosed = envenom(5, { def: fearweed, target: { afflictions: ticked } })
    assert.deepEqual([redosed.verdict.lines[0].after.state, redosed.impacts[0].changes[0].after.afflictions.map(a => [a.stage, a.onsetLeft])], ['onset', [[2, 9]]])
    const awake = L.advanceStage(asleep[0], 0)
    assert.deepEqual([awake.stage, L.inOnset(awake), L.stageDamage(awake).length, L.stageConditions(awake), awake.maxRoundsLeft], [1, false, 2, { clumsy: 1, enfeebled: 1 }, 60])
    assert.deepEqual([L.newAffliction({ ...fearweed, onsetRaw: '1 day' }, 1, true).onsetLeft, 'onsetLeft' in L.newAffliction(fearweed, 1), 'onsetLeft' in L.newAffliction(effluence, 1, true)], [null, false, false])
    // Injeção pede dano perfurante ou cortante; o persistente do estágio entra na lista.
    const mist2 = toxin({ name: 'Scarlet Mist', trait: ['Injury', 'Poison'] }, '3d6 poison damage, 1d4 persistent bleed damage (1 round)')
    assert.equal(envenom(5, { def: mist2, target: { resistances: { piercing: 50 } } }).verdict.lines[0].after, undefined)
    assert.deepEqual(envenom(5, { def: mist2 }).impacts[0].changes[0].after.persistent.map(p => [p.formula, p.type, p.sourceName]), [['1d4', 'bleed', 'Scarlet Mist']])
    // Personagem: a aflição vai para a ficha dele. O Drenado do estágio também tira PV (nível × valor).
    const onPc = envenom(5, { ids: ['eld'], slices: { 'teste-eldarion': { hp: { current: 90, temp: 0 } } } }).impacts[0].changes
    assert.deepEqual(onPc.map(c => [c.field, c.before]), [['hp', { current: 90, temp: 0 }], ['afflictions', null]])
    assert.deepEqual(onPc[1].restore, [])
    const fadeAt = envenom(5, { def: toxin({ name: 'Pale Fade' }, '10d6 poison damage and drained 1 (1 round)') })
    assert.equal(fadeAt.impacts[0].changes[0].after.current, 220 - 30 - 30 - giant.level)
    for (const raw of [stab(12), failedSave.verdict && { ...stab(12), verdict: failedSave.verdict }]) assert.deepEqual(sanitizeTableRoll(raw).targeting, sanitizeRoll(raw).targeting)
    const { sanitizeVerdict: serverVerdict } = await import('../api/_lib/roll-store.js')
    for (const v of [failedSave.verdict, envenom(5, { target: { immunities: ['poison'] } }).verdict, { kind: 'attack', lines: [{ name: 'x', after: { name: 'y', state: 'z', dc: -1, stage: 99, damage: 'a', save: 3 } }] }]) assert.deepEqual(serverVerdict(v), V.sanitizeVerdict(v))
    assert.deepEqual(V.sanitizeVerdict(failedSave.verdict), failedSave.verdict)
    assert.equal(V.followUpText('Cloud Giant', failedSave.verdict.lines[0].after), 'Cloud Giant falhou no teste de Fortitude contra Toxic Effluence · estágio 1')
    const dosed = { ...table, combatants: table.combatants.map(c => c.id === 'ghoul' ? { ...c, afflictions: sick } : c) }
    assert.equal(mergeSpell(table, edited, dosed)?.combatants.find(c => c.id === 'ghoul').afflictions.length, 1)
    // Estágio colado no seguinte (Achaekek's Kiss), regra depois da duração (Curare) e "As stage 1" (Black Smear).
    assert.equal(parseStage("9d12 poison damage and doomed 2 (1 round) Stage 3 11d12 poison damage and doomed 3 (1 round)").text, '9d12 poison damage and doomed 2 (1 round)')
    assert.deepEqual(parseStage('4d6 poison damage and slowed 1 (1 round). If the victim fails, it is paralyzed for 2d6 minutes.').conditions, [{ id: 'slowed', value: 1 }])
    const smear = toxin({}, '1d6 poison and enfeebled 1 (1 round)', 'As stage 1', '1d6 poison, and enfeebled 2 (1 round)').stages
    assert.deepEqual([smear[1], smear[2].conditions[0].value], [smear[0], 2])
    assert.deepEqual(toxin({}, 'falls prone (1 round)', 'as stage 1 but the DC is 10 (1 round)').stages[1].conditions, [{ id: 'prone' }])

    // Magias que o item conjura, lidas do texto da AON (`item-casts.js`).
    const { parseItemCasts } = await import('../api/_lib/item-casts.js')
    const page = `<title level="1" right="Item 10+">[Hero's Plate](/Equipment.aspx?ID=3720)</title>\n---\nYou gain resistance 5.\n\n**Activate—Personal Legend** <actions string="Single Action" /> ([concentrate](/Traits.aspx?ID=561)) **Frequency** once per day; **Effect** The scenes shift. You cast [_heroism_](/Spells.aspx?ID=1555) on yourself.\n\n<title level="2" right="Item 10">Hero’s Plate</title>\n**Price** 1,000 gp\n<title level="2" right="Item 18">Greater Hero’s Plate</title>\n---\nThe resistance increases to 10, and _heroism_ is heightened to 6th-rank.`
    const castsOf = (markdown, name, extra) => parseItemCasts({ markdown, trait: [], ...extra }, name).map(c => [c.spell, c.rank, c.actions, c.count, c.per, c.self, c.dc])
    assert.deepEqual(castsOf(page, "Hero's Plate"), [['heroism', null, 'Single Action', 1, 'day', true, null]])
    assert.deepEqual(castsOf(page, "Hero's Plate (Greater)"), [['heroism', 6, 'Single Action', 1, 'day', true, null]])
    assert.deepEqual(castsOf('**Activate** <actions string="Two Actions" /> command; **Frequency** once per hour; **Effect** You cast a 3rd-level [_fear_](/Spells.aspx?ID=110) spell (DC 38).', 'Bangles'), [['fear', 3, 'Two Actions', 1, 'hour', false, 38]])
    assert.deepEqual(castsOf('**Activate** <actions string="Reaction" />; **Effect** You counteract a [_fear_](/Spells.aspx?ID=110) spell as if you had cast it.', 'X'), [])
    assert.deepEqual(castsOf('Upon drinking it, you gain the effects of a 2nd-rank [_invisibility_](/Spells.aspx?ID=164) spell.', 'Invisibility Potion', { trait: ['Consumable'] }), [['invisibility', 2, null, null, null, true, null]])

    // O que cada consumível de cura devolve, com as frases da AON.
    const { healingOf } = await import('../api/_lib/item-traits-core.js')
    const heals = (summary, traits = ['Healing']) => healingOf({ summary }, traits)
    assert.deepEqual([
        'The potion restores 2d8+5 Hit Points.', 'you immediately regain 8d8+30 Hit Points.', 'When you drink wine of the blood, you recover 2d10 Hit Points.',
        'you regain 75 Hit Points and attempt a flat check', 'It immediately restores 10 Hit Points. You regain an additional 10 Hit Points from resting.', 'you’re restored to your maximum Hit Points, and all afflictions',
        'Each creature regains 2 Hit Points every minute', 'you regain the listed number of Hit Points', 'you regain 5 Hit Points every minute',
    ].map(t => heals(t).healing), ['2d8+5', '8d8+30', '2d10', '75', '10', 'max', null, null, null])
    assert.deepEqual(heals("you regain 2d6 Hit Points. If you have the [Battle Medicine](/Feats.aspx?ID=760) feat, you instead regain 2d6+7 Hit Points."), { healing: '2d6', healingFeat: { feat: 'Battle Medicine', formula: '2d6+7' } })
    assert.deepEqual(heals('and you gain 40 temporary Hit Points for 1 hour'), { healing: null, tempHp: 40 })
    assert.deepEqual(heals('restores 2d8 Hit Points', ['Magical']), { healing: null })

    // Espelhos cliente × servidor.
    const dice = { kind: 'save', against: 'will', lines: [{ name: 'Ana', degree: 'fail', save: { d20: 7, mod: 12 }, effects: ['Surdo (1 minuto)', 3, ''] }] }
    assert.deepEqual(sanitizeVerdict(dice).lines[0], { name: 'Ana', degree: 'fail', save: { d20: 7, mod: 12 }, effects: ['Surdo (1 minuto)'] })
    for (const v of [saved, dice, cured.verdict, blind, { kind: 'heal', lines: [{ name: 'a', healed: -1, flat: { d20: 30, dc: 5 } }] }, { ...dice, kind: 'attack', dc: 20 }, { ...dice, dc: 36 }, { ...dice, dc: 0 }, { ...dice, dc: '36' }, { ...dice, lines: [{ name: 'a', save: { d20: 21, mod: 1 }, effects: Array(12).fill('x'.repeat(200)) }] }, { kind: 'save', lines: [] }, { kind: 'x', lines: [{ name: 'a' }] }, { kind: 'attack', lines: [{ name: 'a', degree: 'zzz', damage: -1 }], against: 'ac', auto: 1 }, null])
        assert.deepEqual(sanitizeVerdict(v), V.sanitizeVerdict(v))
    for (const versus of [fear().versus, fear({ dc: 0 }).versus, fear({ incap: 14 }).versus, fear({ ids: ['a', 'a'] }).versus, fear({ defense: 'perception' }).versus, fear({ against: 'ac' }).versus]) {
        const raw = { ...fear(), versus }
        assert.deepEqual(sanitizeRoll(raw)?.versus, sanitizeTableRoll(raw)?.versus)
        assert.equal(!!sanitizeRoll(raw), !!sanitizeTableRoll(raw))
    }
    assert.equal(sanitizeRoll({ ...strike(14, 20), verdict: { kind: 'attack', lines: [{ name: 'x', degree: 'critSuccess' }] } })?.verdict, undefined)

    // Efeito do monstro: quem passou, quem falhou e a CD, sem o texto da habilidade.
    const { monsterEffectRoll } = await import('../src/modules/initiative-tracker/monsterAttack.ts')
    const song = monsterEffectRoll('False Hydra', { name: 'Inaudible Song', notes: [], save: { key: 'will', dc: 32 } }, [{ name: 'Ana', degree: 'fail' }])
    assert.ok(sanitizeRoll(song) && sanitizeTableRoll(song) && sanitizeVerdict(song.verdict).dc === 32)
    const graded = (degree, d20, mod) => V.adjustedSave({ ...song.verdict, dc: 36 }, { name: 'Ana', degree, save: { d20, mod } })
    assert.deepEqual([graded('critFail', 9, 16), graded('fail', 9, 16), graded('fail', 9, 18), graded('critSuccess', 20, 16), graded('critFail', 1, 27)], [false, true, false, false, false])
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

    {
        // Runas e especialização no crítico (GM Core pg. 236-239): salvaguarda, condição, persistente, dano extra e dano em outra criatura.
        const near = { ...giant, id: 'near', name: 'Orc', traits: ['Orc'], ac: 20, maxHp: 50, current: 50 }
        const rune = (crits, { save = 3, d20 = 20, target = {}, damage, slices = {}, others = {} } = {}) => S.resolveRoll({
            roll: sanitizeRoll({ ...stab(d20), damage: damage ?? stab(20).damage, targeting: { combatId: first.combatId, ids: ['giant'], ...(damage ? { types: ['slashing', 'electricity'] } : { damageType: 'piercing' }), crits } }), slices, poison: null,
            encounter: { ...table, activeId: 'ana', combatants: [{ ...ana, ac: 20, saves: { fortitude: 5, reflex: 5, will: 5 } }, { ...giant, ...target }, { ...near, ...others }] }, die: (key, faces = 20) => faces === 20 ? save : 4 })
        const crit = (r) => r.verdict.lines[0].crits
        const eldarionHit = rune([{ id: 'frost' }, { id: 'impactful' }, { id: 'spec sword', dc: 30 }])
        assert.deepEqual(crit(eldarionHit).map(c => [c.name, c.state, c.against, c.dc, c.degree, c.save, c.effects?.length]), [
            ['Frost', undefined, 'fortitude', 24, 'fail', { d20: 3, mod: 19 }, 1], ['Impactful', undefined, 'fortitude', 27, 'fail', { d20: 3, mod: 19 }, 1], [crit(eldarionHit)[2].name, 'applied', undefined, undefined, undefined, undefined, 1]])
        // Uma gravação só por criatura: PV, condições e prazos juntos. "Until the end of your next turn" pula o fim do turno que corre.
        assert.equal(eldarionHit.impacts.length, 1)
        assert.deepEqual(eldarionHit.impacts[0].changes.map(c => [c.id, c.after.current, c.after.conditions, c.after.timers]), [['giant', 160, { slowed: 1, 'off-guard': 1 },
            { slowed: { by: 'ana', at: 'end', left: 2 }, 'off-guard': { by: 'ana', at: 'start', left: 1 } }]])
        // Passou, acerto comum ou monstro derrubado: nada a pôr.
        assert.deepEqual([crit(rune([{ id: 'frost' }], { save: 8 }))[0].degree, rune([{ id: 'frost' }], { save: 8 }).impacts[0].changes[0].after], ['success', { current: 160, temp: 0 }])
        assert.deepEqual([crit(rune([{ id: 'frost' }], { d20: 10 })), crit(rune([{ id: 'frost' }], { target: { current: 40 } }))], [undefined, undefined])
        // Surdo por 1 minuto na falha, sem prazo de combate na falha crítica (1 hora) e na Greater (permanente).
        const deaf = (id, save) => rune([{ id }], { save }).impacts[0].changes[0].after
        assert.deepEqual([deaf('thundering', 3).timers.deafened.left, deaf('thundering', 1).timers, deaf('greater thundering', 10).timers], [10, undefined, undefined])
        // Sem salvaguarda, imunidade e condição que só vale em certo alvo.
        assert.deepEqual(rune([{ id: 'greater fearsome' }]).impacts[0].changes[0].after.conditions, { frightened: 2 })
        assert.equal(crit(rune([{ id: 'fearsome' }], { target: { immunities: ['mental'] } }))[0].state, 'immune')
        assert.deepEqual([crit(rune([{ id: 'vitalizing' }])), rune([{ id: 'vitalizing' }], { target: { traits: ['Undead'] } }).impacts[0].changes[0].after.conditions], [undefined, { enfeebled: 1 }])
        assert.deepEqual([crit(rune([{ id: 'bloodthirsty' }])), rune([{ id: 'bloodthirsty' }], { target: { level: 11, persistent: [{ id: 'p', formula: '1d6', type: 'bleed', dc: 15, checkDue: false }] } }).impacts[0].changes[0].after.current], [undefined, 149])
        // Dano a mais (não dobra) e persistente, na mesma aplicação.
        assert.deepEqual([crit(rune([{ id: 'deathdrinking' }]))[0].damage, rune([{ id: 'deathdrinking' }]).impacts[0].changes[0].after.current, rune([{ id: 'deathdrinking' }]).impacts[0].targets[0].damage], [4, 156, 64])
        assert.deepEqual(rune([{ id: 'demolishing' }], { target: { traits: ['Construct'] } }).impacts[0].changes[0].after.persistent.map(p => [p.formula, p.type]), [['1d12', 'force']])
        assert.deepEqual([crit(rune([{ id: 'greater giant-killing' }], { save: 1 }))[0].damage, rune([{ id: 'greater giant-killing' }], { save: 1 }).impacts[0].changes[0].after.conditions], [16, { enfeebled: 4 }])
        // Shock: a eletricidade já dobrada salta; a resistência é a de cada um, e a Greater a ignora. Não entra em `targets` (o banco só conhece os alvos da rolagem).
        const bolt = { parts: [{ label: 'x', dice: [{ faces: 12, value: 8 }, { faces: 12, value: 7 }], flat: 5, total: 20 }, { label: 'y', dice: [{ faces: 6, value: 5 }], flat: 0, total: 5 }], total: 25, crit: { total: 50, note: '' } }
        const arc = rune([{ id: 'shock', ids: ['near', 'ana'] }], { damage: bolt, others: { resistances: { electricity: 4 } } })
        assert.deepEqual(arc.impacts[0].changes.map(c => [c.id ?? c.slug, c.after.current]), [['giant', 170], ['near', 44], ['teste-ana', 40]])
        assert.deepEqual([arc.impacts[0].targets.length, crit(arc)[0].effects.length], [1, 2])
        assert.equal(rune([{ id: 'greater shock', ids: ['near'] }], { damage: bolt, others: { resistances: { electricity: 4 } } }).impacts[0].changes[1].after.current, 40)
        assert.equal(rune([{ id: 'greater shock' }], { damage: bolt, target: { resistances: { electricity: 6 } } }).impacts[0].changes[0].after.current, 170)
        // Grupo Axe: só os dados da arma, sem dobrar, e só contra CA menor que o ataque.
        const cleave = (ac) => rune([{ id: 'spec axe', dc: 30, dice: 2, ids: ['near'] }], { damage: bolt, others: { ac } }).impacts[0].changes.map(c => c.after.current)
        assert.deepEqual([cleave(20), cleave(50)], [[170, 35], [170]])
        // Runa e veneno no mesmo crítico: tudo numa gravação por criatura.
        const all = S.resolveRoll({ roll: stab(20, { crits: [{ id: 'frost' }] }), slices: {}, poison: effluence, encounter: { ...table, activeId: 'ana', combatants: [ana, giant] }, die: (key, faces = 20) => faces === 20 ? 3 : 3 })
        assert.deepEqual([all.impacts[0].changes.length, Object.keys(all.impacts[0].changes[0].after).sort()], [1, ['afflictions', 'conditions', 'current', 'temp', 'timers']])
        // Personagem com condição já gravada: o "antes" é o que está na mesa.
        const onPc = S.resolveRoll({ roll: sanitizeRoll({ ...stab(20), targeting: { combatId: first.combatId, ids: ['ana'], damageType: 'piercing', crits: [{ id: 'crushing' }] } }), poison: null, slices: { 'teste-ana': { conditions: { frightened: 1 } } },
            encounter: { ...table, activeId: 'giant', combatants: [{ ...ana, ac: 20 }, giant] }, die: () => 3 })
        assert.deepEqual(onPc.impacts[0]?.changes.filter(c => c.field === 'conditions').map(c => [c.before, c.after]), [[{ frightened: 1 }, { frightened: 1, clumsy: 1, enfeebled: 1 }]])
        // Os dois lados validam igual, e o que não se lê sai sem derrubar a rolagem.
        for (const v of [eldarionHit.verdict, arc.verdict]) assert.deepEqual(serverVerdict(v), V.sanitizeVerdict(v))
        const messy = { ...stab(20), targeting: { ...stab(20).targeting, crits: [{ id: 'Frost!' }, { id: 'shock', ids: ['a', 'a', 'b c', 3], dc: -1, dice: 99 }, null] } }
        assert.deepEqual([sanitizeRoll(messy).targeting.crits, sanitizeTableRoll(messy).targeting.crits], [[{ id: 'shock', ids: ['a'] }], [{ id: 'shock', ids: ['a'] }]])
        const { runeCritEffects, specCritEffect } = await import('../src/modules/character-viewer/critEffects.ts')
        assert.deepEqual(runeCritEffects(['Greater Frost', 'Impactful', 'Holy', 'Thundering']).map(c => c.rider), ['greater frost', 'impactful', 'thundering'])
        assert.deepEqual([specCritEffect('Sword', 2).rider, specCritEffect('Bow', 2).rider, specCritEffect('Pick', 0, true).damage.perDie], ['spec sword', undefined, 4])
    }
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
    // Efeito por grau: textos da AON (Cloud Giant, Ankylosaurus, Stinkweed Shambler, Jann Shuyookh, Revenant, Alate Ant, Bhanyada).
    const O = await import('../src/modules/initiative-tracker/monsterOutcomes.ts')
    const E = await import('../src/modules/initiative-tracker/monsterEffects.ts')
    const T = await import('../src/modules/initiative-tracker/timers.ts')
    const M = await import('../src/modules/initiative-tracker/monsterCast.ts')
    const A = await import('../src/modules/initiative-tracker/monsterAttack.ts')
    const { encounterReducer } = await import('../src/modules/initiative-tracker/encounterReducer.ts')
    const { sanitizeEncounter: clean } = await import('../src/modules/initiative-tracker/encounterStorage.ts')
    const { sanitizeRoll, sanitizeVerdict } = await import('../api/_lib/roll-store.js')
    const { sanitizeTableRoll } = await import('../src/dice/tableRoll.ts')
    const brief = (o) => o && Object.fromEntries(['critSuccess', 'success', 'fail', 'critFail'].filter(d => o[d]).map(d => [d, [
        o[d].damage && `${o[d].damage.times}x${o[d].damage.parts.map(p => `${p.formula} ${p.type}`).join('+')}`, ...(o[d].persistent ?? []).map(p => `${p.formula} ${p.type}!`),
        ...o[d].conditions.map(c => `${c.id} ${c.value}${c.lasts ? ` ${c.lasts.turns}/${c.lasts.of}/${c.lasts.at}` : ''}`)].filter(Boolean).join(', ')]))

    const wind = 'The cloud giant Strikes a creature with their ranseur, surrounded in a roar of rushing air. On a hit, the target takes an additional 4d8 bludgeoning damage and is deafened for 1 minute. Whether or not the Strike hits, each non-cloud giant within a 20-foot emanation, including the target of the Strike, is buffeted by roaring winds and must attempt a DC 30 Fortitude saving throw. Critical Success: The creature is unaffected. Success: The creature takes 2d8 sonic damage. Failure: The creature takes 4d8 sonic damage and is deafened until the end of its next turn. Critical Failure: As failure, but double damage and also knocked prone.'
    assert.deepEqual(brief(O.abilityOutcomes(wind, 'Cloud Giant')), { critSuccess: '', success: '1x2d8 sonic', fail: '1x4d8 sonic, deafened 1 1/target/end', critFail: '2x4d8 sonic, deafened 1 1/target/end, prone 1' })
    const ranseur = { ...bite, name: '_ranseur_' }
    const combo = O.abilityStrike(wind, 'Cloud Giant', [ranseur, { ...bite, name: 'fist' }])
    assert.deepEqual([combo.strikes.map(x => x.name), combo.parts, combo.area, combo.saveOnHit], [['_ranseur_'], [{ formula: '4d8', type: 'bludgeoning' }], true, false])
    assert.deepEqual(brief({ success: combo.hit }), { success: 'deafened 1 10/source/start' })
    const prose = (text, name = '') => brief(O.abilityOutcomes(text, name))
    assert.deepEqual(prose("A creature struck by the tail must attempt a DC 24 Fortitude save. On a failure, it's slowed 1 until the end of its next turn; on a critical failure, it's stunned until the end of its next turn."),
        { fail: 'slowed 1 1/target/end', critFail: 'stunned 3 1/target/end' })
    assert.deepEqual(prose('A creature entering the aura must succeed at a DC 14 Fortitude save or become flat-footed for 1 round (and slowed 1 for 1 round on a critical failure).'),
        { fail: 'off-guard 1 1/source/start', critFail: 'off-guard 1 1/source/start, slowed 1 1/source/start' })
    // O prazo é da imunidade, não do medo.
    assert.deepEqual(prose('A creature that enters the aura must succeed at a DC 26 Will save or be frightened 2 (frightened 3 on a critical failure), and is then temporarily immune for 1 minute.'), { fail: 'frightened 2', critFail: 'frightened 3' })
    assert.deepEqual(prose('Creatures in the cone must succeed at a DC 37 Will save or become confused for 1d4 rounds (1 minute on a critical failure).'), { fail: 'confused 1 1d4/source/start', critFail: 'confused 1 10/source/start' })
    // Dano à metade e em dobro do que a introdução diz.
    assert.deepEqual(prose('The breath deals 9d6 fire damage in a cone. Each creature in the area must attempt a DC 30 Reflex save. Critical Success: The creature is unaffected. Success: The creature takes half damage. Failure: The creature takes full damage and is blinded for 1 round. Critical Failure: The creature takes double damage and 2d6 persistent fire damage.'),
        { critSuccess: '', success: '0.5x9d6 fire', fail: '1x9d6 fire, blinded 1 1/source/start', critFail: '2x9d6 fire, 2d6 fire!' })
    // Não é do alvo: salvaguarda do próprio monstro, aflição, teste simples, imune.
    for (const [text, name] of [
        ["If the revenant sees its reflection, the revenant must attempt a DC 25 Will save. Success: The revenant is slowed 1. Failure: The revenant is immobilized.", 'Revenant'],
        ['Saving Throw DC 20 Fortitude; Stage 1 1d6 poison damage and sickened 1 (1 round); Stage 2 stunned 1', 'Snake'],
        ['Enemies take 3d6 fire damage (DC 19 basic Reflex save), after which it must attempt a DC 17 flat check. Failure: The device is stunned 1.', 'Yob'],
        ['Creatures must succeed at a DC 20 Will save or lose their voice.', 'X']]) assert.equal(O.abilityOutcomes(text, name), null, text)
    const bhanyada = O.abilityStrike('The bhanyada makes a jaws Strike. On a hit, the target takes an additional 2d10 bludgeoning damage, and the target is slowed 1 for 1 round if the Strike dealt bludgeoning damage, or takes 1d8 persistent bleed damage if the Strike dealt piercing damage.', 'Bhanyada', [{ ...bite, name: 'jaws' }])
    assert.deepEqual(bhanyada.hit, { conditions: [] })
    assert.equal(O.abilityStrike('Zas makes a melee Strike against all creatures within reach.', 'Zas', [bite]), null)

    // Crushing Cloud: salvaguarda básica com dano; Frightful Presence só traz a CD; magia elevada dobra as parcelas certas.
    const crush = M.monsterAbilityCasts({ name: 'Crushing Cloud', actions: 'Single Action', text: "The target takes 3d8 bludgeoning damage (DC 30 basic Fortitude save). On a critical failure, the target is also stunned 1." })[0]
    assert.deepEqual(brief(crush.outcomes), { fail: '', critFail: 'stunned 1' })
    assert.deepEqual(brief(M.castProposal(first.combatId, 'T', crush, ['a']).after.save).critFail, 'stunned 1')
    assert.equal(M.monsterAbilityEffect({ name: 'Frightful Presence', text: '90 feet, DC 30', traits: [] }, 10).outcomes.critFail.conditions[0].value, 4)
    const vision = { name: 'Vision of Death', level: 4, defense: 'Vontade', traits: [], description: '', heightenedEntries: [{ level: '+1', text: '' }],
        scaling: { components: [{ id: 0, formula: '8d6', kind: 'damage', types: ['mental'], persistent: false, count: 8, faces: 6, flat: 0, nth: 0, occurrences: 1 }],
            rules: [{ level: '+1', adds: [{ id: 0, mode: 'add', count: 2, faces: 6, flat: 0 }], safe: true, resolved: true }] } }
    const death = 'It takes 8d6 mental damage with a Will save. Critical Success The target is unaffected. Success The target takes half damage and is frightened 1. Failure The target takes full damage and is frightened 2. Critical Failure The target takes double damage, is frightened 4, and is fleeing for as long as it is frightened.'
    const visionEffect = M.monsterSpellEffect({ name: 'Vision of Death', rank: 5, dc: 30, attack: null }, vision, death)
    assert.deepEqual([brief(visionEffect.outcomes).success, brief(visionEffect.outcomes).fail, visionEffect.manual], ['0.5x10d6 mental, frightened 1', '1x10d6 mental, frightened 2', undefined])

    // Magias sem dano: a condição de cada grau, ou o texto do grau quando não há condição.
    const spell = (t) => { const o = O.spellOutcomes(t, { parts: [], persistent: [] }); return o && brief(o) }
    const dominate = 'Critical Success The target is unaffected. Success The target is stunned 1 as it fights off your commands. Failure You control the target. It gains the controlled condition, but it can attempt a Will save at the end of each of its turns. On a success, the spell ends. Critical Failure As a failure, but the target receives a new save only if you give it a new order that is against its nature.'
    assert.deepEqual(spell(dominate), { critSuccess: '', success: 'stunned 1', fail: 'controlled 1', critFail: 'controlled 1' })
    assert.equal(spell('Critical Success The target resists being banished and you are stunned 1. Success The target resists being banished. Failure The target is banished. Critical Failure The target is banished for 1 week.'), null)
    const blind = O.spellOutcomes('Critical Success The target is unaffected. Success The target is blinded until its next turn begins. Failure The target is blinded for 1 minute. Critical Failure The target is blinded permanently.', { parts: [], persistent: [] })
    assert.deepEqual([blind.success.conditions[0].lasts, blind.critFail.conditions[0].lasts], [{ turns: 1, of: 'target', at: 'start' }, undefined])
    const command = 'Success The creature is unaffected. Failure The creature must spend the first action on its next turn to obey your command. Critical Failure The target must use all its actions on its next turn to obey your command.'
    const ordered = M.monsterSpellEffect({ name: 'Command', rank: 1, dc: 20, attack: null }, { name: 'Command', description: command, defense: 'Will', traits: [] })
    assert.equal(ordered.outcomes, undefined)
    const obey = A.monsterEffectRoll('Arbiter', ordered, [{ id: 'ana', name: 'Ana', degree: 'fail' }])
    assert.match(sanitizeRoll(obey).use.desc, /must spend the first action/)
    assert.doesNotMatch(obey.use.desc, /all its actions|unaffected/)
    // "Como uma falha, mas…" leva junto o texto da falha, nas duas línguas.
    const texts = O.degreeTexts(dominate)
    assert.match(texts.critFail, /^You control the target\..*As a failure, but the target receives/)
    assert.match(O.degreeTexts('Sucesso O alvo fica Atordoado 1. Falha Você controla o alvo. Falha Crítica Como uma failure, mas o alvo recebe um novo save.').critFail, /^Você controla o alvo\. Como uma failure/)
    assert.deepEqual(Object.keys(O.degreeTexts('Os efeitos dependem do teste. Sucesso A criatura não é afetada. Fracasso A criatura obedece. Fracasso Crítico O alvo obedece com tudo.')), ['success', 'fail', 'critFail'])
    const tangle = 'Critical Success The target gains the immobilized condition and takes a –10-foot circumstance penalty to its Speeds for 1 round. Success The target takes a –10-foot circumstance penalty to its Speeds for 1 round. Failure The target is unaffected.'
    const vine = M.monsterSpellEffect({ name: 'Tangle Vine', rank: 1, dc: 20, attack: 12 }, { name: 'Tangle Vine', traits: ['Attack'], defense: 'AC', description: tangle }, tangle)
    assert.deepEqual([vine.attack, vine.save, vine.outcomes.critSuccess.conditions[0].id], [12, undefined, 'immobilized'])
    assert.deepEqual(O.effectSummary(O.spellOutcomes(dominate, { parts: [], persistent: [] }), false).map(([label]) => label), ['Sucesso', 'Falha e falha crítica'])

    // Magia elevada: a condição e o prazo do círculo conjurado, e o aviso só do que ficou sem leitura.
    const raise = (text, base, times = 1, counted = false) => { const r = O.raiseOutcomes(O.spellOutcomes(base, { parts: [], persistent: [] }), [{ text, times, counted }]); return [r.outcomes && brief(r.outcomes), r.left] }
    const sleep = 'Success The creature takes a –1 status penalty. Failure The creature falls unconscious. Critical Failure The creature falls unconscious.'
    assert.deepEqual(raise("The creatures fall unconscious for 1 round on a failure or 1 minute on a critical failure. They fall prone and release what they're holding. When the duration ends, the creature is sleeping normally.", sleep),
        [{ critSuccess: '', success: '', fail: 'unconscious 1 1/source/start, prone 1', critFail: 'unconscious 1 10/source/start, prone 1' }, false])
    assert.equal(raise('The effects last for 1 minute.', tangle)[0].critSuccess, 'immobilized 1 10/source/start')
    assert.deepEqual(raise('You can target up to 10 creatures.', dominate)[1], false)
    assert.deepEqual(raise('The duration of the slowed condition doubles.', sleep)[1], true)
    assert.deepEqual([raise('The damage increases by 2d6.', sleep, 1, true)[1], raise('The damage increases by 2d6.', sleep)[1]], [false, true])
    const vine4 = M.monsterSpellEffect({ name: 'Tangle Vine', rank: 5, dc: 20, attack: 12 }, { name: 'Tangle Vine', level: 1, traits: ['Attack'], defense: 'AC', description: tangle,
        heightenedEntries: [{ level: '2nd', text: 'The effects last for 2 rounds.' }, { level: '4th', text: 'The effects last for 1 minute.' }] }, tangle)
    assert.deepEqual([vine4.outcomes.critSuccess.conditions[0].lasts.turns, vine4.raised], [10, 'Elevada (4º): The effects last for 1 minute.'])

    // Veneno, doença e maldição de monstro: a salvaguarda, os tempos e os estágios saem do texto da habilidade.
    const toxic = (text, traits = ['Poison'], name = 'Viper Venom') => M.monsterAbilityEffect({ name, text, traits }, 4)
    const wyvern = toxic('Saving Throw Fortitude DC 26; Maximum Duration 6 rounds; Stage 1 5d6 poison damage (1 round); Stage 2 6d6 poison damage and clumsy 1 (1 round); Stage 3 as stage 2 (1 round). If it dies, it takes 9d6 damage and is stunned.')
    assert.deepEqual([wyvern.save, wyvern.manual, wyvern.affliction.maxDurationRaw, wyvern.affliction.onsetRaw, wyvern.affliction.stages.map(s => [s.text.length < 50, s.conditions, s.durationRounds])],
        [{ key: 'fortitude', dc: 26 }, undefined, '6 rounds', null, [[true, [], 1], [true, [{ id: 'clumsy', value: 1 }], 1], [true, [{ id: 'clumsy', value: 1 }], 1]]])
    assert.deepEqual(toxic('While in sunlight, a success at a saving throw against this curse ends it; Saving Throw; DC 24 Will; Onset 1 day; Stage 1 doomed 1 (1 day); Stage 2sickened 1 (1 day)', ['Curse']).affliction.stages.length, 2)
    assert.equal(toxic('Saving Throw DC 34; Stage 1 slowed 1 (1 round)').save, undefined, 'a ficha não diz qual: não adivinhe')
    assert.equal(toxic('DC 30 Fortitude; Stage 1 4d6 cold damage (1 minute)').save.dc, 30)

    // Sopro com modos: cada opção é uma habilidade inteira; no de tabela, uma por tipo de dano.
    const breath = (text, others) => M.abilityModes({ name: 'Breath Weapon', traits: [], text }, others)
    const silver = breath("The silver dragon breathes in one of two ways. The dragon can’t use Breath Weapon again for 1d4 rounds. Frost (arcane, cold, evocation); The dragon breathes a cloud of frost in a 40-foot cone that deals 15d6 cold damage (DC 35 basic Reflex save).Paralyzing Gas (arcane, enchantment, incapacitation); The dragon breathes a blast of paralyzing gas. Each creature within a 40-foot cone must succeed at a DC 35 Fortitude save or be slowed 2 for 1 round (or paralyzed for two rounds on a critical failure).")
    assert.deepEqual(silver.map(m => m.label), ['Frost', 'Paralyzing Gas'])
    const [frost] = M.monsterAbilityCasts(silver[0].ability, 'Adult Silver Dragon')
    assert.deepEqual([frost.formulas, frost.type, frost.save], [['15d6'], 'cold', { key: 'reflex', dc: 35 }])
    const gas = M.monsterAbilityEffect(silver[1].ability, 14, 'Adult Silver Dragon')
    assert.deepEqual([gas.save, gas.incap, brief(gas.outcomes)], [{ key: 'fortitude', dc: 35 }, 14, { fail: 'slowed 2 1/source/start', critFail: 'paralyzed 1 2/source/start' }])
    const chimera = 'The chimera breathes a cone or line that deals 9d6 damage to all creatures in the area (DC 26 basic save of a type indicated below).'
    for (const modes of [breath(chimera + ' Black 60-foot line of acid (Reflex)Green 30-foot cone of poison (Fortitude)'),
        breath(chimera, [{ text: '60-foot line of acid (Reflex)' }, { text: '30-foot cone of poison (Fortitude)' }])]) {
        assert.deepEqual(modes.map(m => M.monsterAbilityCasts(m.ability)[0]).map(c => [c.formulas[0], c.type, c.save.key]), [['9d6', 'acid', 'reflex'], ['9d6', 'poison', 'fortitude']])
    }
    assert.deepEqual(breath('The dragon breathes a 60-foot cone that deals 10d6 fire damage (DC 30 basic Reflex save).'), [])

    // Alvos: dano por grau, cartões por rolagem, d20 de cada alvo, imunidade.
    const base = { temp: 0, maxHp: 100, current: 100, conditions: {}, persistent: [], mods: { total: { fortitude: 0, reflex: 0, will: 0 } } }
    const fighter = { ...base, combatant: { id: 'ana', kind: 'pc', slug: 'ana', name: 'Ana', level: 10, saves: { fortitude: 15 }, saveFeatures: [], immunities: [], durations: {} }, defense: { current: 100, temp: 0, weaknesses: {}, resistances: {}, immunities: [] } }
    const golem = { ...fighter, combatant: { ...npc, id: 'golem', name: 'Golem', level: 10, saves: { fortitude: 15 }, immunities: ['deafened'], durations: {}, conditions: {} } }
    const effect = { name: 'Wind Strike', notes: [], save: { key: 'fortitude', dc: 30 }, outcomes: O.abilityOutcomes(wind, 'Cloud Giant') }
    const dice = [15, 5, 2]
    const bia = { ...fighter, combatant: { ...fighter.combatant, id: 'bia', name: 'Bia', slug: 'bia' } }
    const got = E.resolveEffect(effect, [fighter, bia, golem], () => dice.shift())
    {
    // Aflição: cada alvo rola, entra no estágio e leva o dano; tudo numa mudança só, no monstro e na ficha.
    const { resolveAffliction, withAffliction } = await import('../src/modules/initiative-tracker/poisonPlan.ts')
    const { planDamage: planned } = await import('../src/modules/initiative-tracker/damagePlan.ts')
    const poisonable = [fighter, bia, golem].map(v => ({ ...v, afflictions: [] }))
    const sting = (d20s, targets = poisonable, use = wyvern) => resolveAffliction(use, targets, faces => faces === 20 ? d20s.shift() : 3)
    const bitten = sting([15, 8, 1])
    assert.deepEqual(bitten.cards[0].lines, [
        { name: 'Ana', degree: 'success', save: { d20: 15, mod: 15 } },
        { name: 'Bia', degree: 'fail', save: { d20: 8, mod: 15 }, damage: 15, effects: ['Estágio 1'] },
        { name: 'Golem', degree: 'critFail', save: { d20: 1, mod: 15 }, damage: 18, effects: ['Estágio 2', 'Desajeitado 1'] }])
    assert.deepEqual(bitten.entries.map(e => [e.view.combatant.id, e.amount, e.affliction.stage, e.affliction.maxRoundsLeft]), [['bia', 15, 1, 6], ['golem', 18, 2, 6]])
    const onBia = withAffliction(planned(bitten.entries[0], { hp: null }).changes, poisonable[1], { afflictions: null, persistent: null }, bitten.entries[0].affliction)
    assert.deepEqual(onBia.map(c => [c.field, c.before, c.after.current ?? c.after.length]), [['hp', null, 85], ['afflictions', null, 1]])
    // Já com o mesmo veneno, sobe o estágio; imune por traço (doença não é veneno); o início fica gravado.
    const again = sting([8], [{ ...poisonable[1], afflictions: [bitten.entries[0].affliction] }])
    assert.deepEqual([again.entries[0].affliction.stage, again.entries[0].affliction.id], [2, bitten.entries[0].affliction.id])
    const hardy = [{ ...poisonable[0], defense: { ...fighter.defense, immunities: ['poison'] } }]
    assert.deepEqual([sting([1], hardy).cards[0].lines, sting([1], hardy).entries], [[{ name: 'Ana', effects: ['Imune'] }], []])
    assert.equal(sting([8], hardy, { ...wyvern, affliction: { ...wyvern.affliction, traits: ['Disease'] } }).entries.length, 1)
    const slowly = sting([8], [poisonable[0]], { ...wyvern, affliction: { ...wyvern.affliction, onsetRaw: '1 day' } })
    assert.deepEqual([slowly.entries.map(e => [e.view.combatant.id, e.amount, e.affliction.stage, e.affliction.onsetLeft]), slowly.cards[0].lines[0].effects], [[['ana', 0, 1, null]], ['começa em 1 day']])
    // A CD que o mestre trocou no diálogo vale; o cartão passa pelo servidor inteiro.
    assert.equal(sting([8], [poisonable[0]], { ...wyvern, save: { key: 'fortitude', dc: 20 } }).cards[0].lines[0].degree, 'success')
    assert.deepEqual(sanitizeVerdict(A.monsterEffectRoll('Wyvern', wyvern, bitten.cards[0].lines).verdict).lines, bitten.cards[0].lines)
    }
    assert.equal(got.cards.length, 2)
    const [won, lost] = got.cards
    assert.deepEqual([won.lines[0].degree, won.damage.parts[0].dice.length, won.lines[0].damage], ['success', 2, won.damage.total])
    assert.deepEqual([lost.lines[0].degree, lost.lines[0].damage, lost.lines[0].save], ['critFail', 2 * lost.damage.total, { d20: 5, mod: 15 }])
    assert.equal(lost.lines[0].effects.length, 2)
    // O d20 do monstro também aparece (decisão do usuário).
    assert.deepEqual([lost.lines[1].save, lost.lines[1].effects.length, got.entries.length], [{ d20: 2, mod: 15 }, 1, 3])
    const card = A.monsterEffectRoll('Cloud Giant', effect, lost.lines, lost.damage)
    for (const posted of [sanitizeRoll(card), sanitizeTableRoll(card)]) assert.equal(posted.damage.parts[0].dice.length, 4)
    assert.equal(sanitizeVerdict(card.verdict).lines[0].save.d20, 5)
    assert.equal(sanitizeTableRoll(card).verdict.lines[0].save.d20, 5)
    assert.equal(sanitizeVerdict(card.verdict).dc, effect.save.dc, 'a CD da salvaguarda vai à mesa')

    // Personagem a 0 PV: a mesa lê o dano, que sobe Morrendo.
    const down = E.resolveEffect(effect, [{ ...bia, current: 0, defense: { ...bia.defense, current: 0 } }], () => 5)
    assert.equal(down.cards[0].lines[0].damage, 2 * down.cards[0].damage.total)

    // Condições: não troca pior nem mais longa; prazo do turno certo.
    const fail = O.abilityOutcomes(wind, 'Cloud Giant').fail
    const plan = E.planConditions(fighter, {}, fail, 'giant', 'giant')
    assert.deepEqual(plan.map(p => [p.id, p.timer]), [['deafened', { by: 'ana', at: 'end', left: 1 }]])
    const already = { ...fighter, conditions: { deafened: 1 }, combatant: { ...fighter.combatant, timers: { deafened: { by: 'giant', at: 'start', left: 10 } } } }
    assert.deepEqual(E.planConditions(already, { deafened: 1 }, fail, 'giant', 'giant'), [])
    assert.deepEqual(E.planConditions({ ...golem, current: 0 }, {}, fail, 'giant', 'giant'), [])
    assert.deepEqual(T.timerFor({ turns: 1, of: 'source', at: 'end' }, 'giant', 'ana', 'giant').left, 2)
    const a = { ...npc, id: 'a', conditions: { deafened: 1, slowed: 1 }, durations: {} }, b = { ...npc, id: 'b' }
    let enc = { version: 1, round: 1, activeId: 'b', combatants: [b, a] }
    enc = encounterReducer(enc, { type: 'setTimer', id: 'a', conditionId: 'deafened', timer: { by: 'a', at: 'end', left: 1 } })
    enc = encounterReducer(enc, { type: 'setTimer', id: 'a', conditionId: 'slowed', timer: { by: 'b', at: 'start', left: 1 } })
    assert.equal(Object.keys(clean(enc).combatants[1].timers).length, 2)
    // Vez de `a`: as duas ainda valem; no fim do turno dele cai a surdez, e a volta da vez de `b` tira a lentidão.
    assert.deepEqual(T.tickTimers(enc.combatants, 'b', 'a').expired, [])
    assert.deepEqual(T.tickTimers(enc.combatants, 'a', 'b').expired.map(x => x.conditionId), ['deafened', 'slowed'])
    assert.deepEqual(T.tickTimers([{ ...b, defeated: true }, enc.combatants[1]], 'x', 'a').expired.map(x => x.conditionId), ['slowed'])
    assert.equal(encounterReducer(enc, { type: 'setNpcCondition', id: 'a', conditionId: 'slowed', value: 0 }).combatants[1].timers.slowed, undefined)

    // Golpe com o que a habilidade acrescenta: dano somado, crítico dobra o persistente.
    const hit = A.monsterAttack(first.combatId, 'T', 'p', { ...bite, damage: { ...bite.damage, riders: 'plus 1d6 persistent bleed' } }, 0, { extra: { title: 'Wind Strike', parts: combo.parts, hit: combo.hit, crit: combo.crit } })
    assert.deepEqual([hit.title, hit.targeting.types, hit.after.hit.persistent[0].formula, hit.after.crit.persistent[0].formula], ['Wind Strike', ['piercing', 'bludgeoning'], '1d6', '2 × (1d6)'])
    assert.equal(E.outcomeOf(hit.after, true, 'fail'), undefined)
    console.log('Efeito por grau, condições e prazos das rolagens de monstro OK')

    // Perícias do monstro (Player Core pg. 233–245): bônus da ficha, ação, grau contra a CD do alvo e o que ele faz.
    const C = await import('../src/modules/initiative-tracker/monsterChecks.ts')
    const giant = { perception: 20, saves: { fort: 25, ref: 18, will: 21 }, skills: { athletics: 26, 'warfare lore': 15 },
        attributes: { strength: 8, dexterity: 1, constitution: 6, intelligence: 2, wisdom: 3, charisma: 4 },
        abilities: [{ name: 'Swallow Whole', text: 'Medium, 1d8+1 bludgeoning plus 1d6 acid, Rupture 5' }] }
    const stats = Object.fromEntries(C.checkStats(giant).map(s => [s.id, s]))
    assert.deepEqual([stats.perception.bonus, stats.reflex.bonus, stats.athletics.bonus, stats['warfare lore'].label, stats['warfare lore'].target], [20, 18, 26, 'Warfare Lore', 'skillInt'])
    assert.deepEqual([stats.stealth.bonus, stats.stealth.untrained, stats.stealth.target], [1, true, 'skillDex'])
    const acts = Object.fromEntries(C.checkActions(stats.athletics, giant).map(a => [a.id, a]))
    assert.deepEqual([acts.grapple.defense, acts.grapple.attack, acts.trip.defense, acts.swallow.defense, acts.climb.attack, acts.escape.defense], ['fortitude', true, 'reflex', 'reflex', undefined, undefined])
    assert.equal(C.checkActions(stats.athletics, { abilities: [] }).some(a => a.id === 'swallow'), false)
    const sneak = C.checkActions(stats.stealth, giant).find(a => a.id === 'sneak')
    assert.deepEqual([sneak.secret, sneak.many, sneak.defense], [true, true, 'perception'])
    assert.deepEqual(C.checkActions(stats.will, giant), [])
    assert.deepEqual([C.buildCheck(stats.athletics, acts.trip, -2, 2, 1).mod, C.buildCheck(stats.athletics, acts.climb, 0, 2).mod], [15, 26])
    assert.deepEqual(['Grab', 'Improved Knockdown', 'Push 10 feet', 'tongue grab', 'Grab Item'].map(n => C.maneuverOf(n)), [
        { action: 'grapple', name: 'Grab', free: false }, { action: 'trip', name: 'Improved Knockdown', free: true }, { action: 'shove', name: 'Push', free: false, feet: 10 }, null, null])
    const hold = (action, stat, n) => {
        const { outcomes, self, texts } = C.actionResult(action.id, giant)
        const effect = { name: action.label, notes: [], outcomes, texts, check: { stat: stat.label, ...C.buildCheck(stat, action, 0), defense: action.defense, self } }
        return { effect, got: E.resolveEffect(effect, [{ ...fighter, combatant: { ...fighter.combatant, saves: { fortitude: 15, reflex: 12 } } }], () => n) }
    }
    // O grau é o de quem rola, contra 10 + a defesa do alvo com as condições.
    const { defenseBonus } = await import('../src/modules/initiative-tracker/autoApply.ts')
    const fort = defenseBonus(fighter, 'fortitude')
    const at = (n, total = 26) => { const d = n + total - (10 + fort); const base = d >= 10 ? 3 : d >= 0 ? 2 : d <= -10 ? 0 : 1; return ['critFail', 'fail', 'success', 'critSuccess'][Math.max(0, Math.min(3, base + (n === 20 ? 1 : n === 1 ? -1 : 0)))] }
    for (const n of [1, 5, 12, 20]) {
        const { got } = hold(acts.grapple, stats.athletics, n)
        assert.deepEqual([got.check.total, got.outcomes[0].degree], [26 + n, at(n)], `Grapple com ${n}`)
        assert.equal(got.outcomes[0].outcome?.conditions[0].id, { critSuccess: 'restrained', success: 'grabbed' }[at(n)])
    }
    const topple = hold(acts.trip, stats.athletics, 20)
    assert.equal(topple.got.outcomes[0].degree, 'critSuccess')
    assert.equal(topple.got.outcomes[0].outcome.conditions[0].id, 'prone')
    assert.ok(topple.got.entries[0].amount >= 1 && topple.got.entries[0].amount <= 6)
    assert.equal(topple.effect.check.self.critFail.conditions[0].id, 'prone')
    const toppled = A.monsterEffectRoll('Cloud Giant', topple.effect, topple.got.cards[0].lines, topple.got.cards[0].damage, topple.got.check)
    assert.deepEqual([toppled.verdict.kind, toppled.verdict.against, toppled.targeting, toppled.slug], ['check', 'reflex', undefined, undefined])
    assert.ok(!/\b(CD|DC)\b/.test(JSON.stringify(toppled)), 'a CD do alvo não vai à mesa')
    assert.ok(sanitizeRoll(toppled))
    assert.deepEqual((await import('../api/_lib/roll-store.js')).sanitizeVerdict(toppled.verdict), toppled.verdict)
    assert.deepEqual(C.actionResult('swallow', giant).outcomes.success.damage.parts, [{ formula: '1d8+1', type: 'bludgeoning' }, { formula: '1d6', type: 'acid' }])
    // Drink Blood (Vampire Guardian): o vampiro rola contra a Fortitude da vítima, que não faz salvaguarda.
    const drink = { name: 'Drink Blood', text: "This requires an Athletics check against the victim's Fortitude DC if the victim is grabbed and is automatic for any of the other conditions. The victim is drained 1 and the vampire guardian regains 13 HP, gaining any excess HP as temporary Hit Points." }
    const bite2 = C.abilityCheck(drink, giant)
    assert.deepEqual([bite2.stat.id, bite2.defense, C.drinkBlood(drink)], ['athletics', 'fortitude', { drained: 1, heal: 13 }])
    assert.deepEqual([C.abilityCheck({ name: 'Drink Blood', text: 'As vampire, but regains 11 HP.' }, giant)?.defense, C.drinkBlood({ name: 'Drink Blood', text: 'As vampire, but regains 11 HP.' })], ['fortitude', null])
    const reads = (text) => C.abilityCheck({ name: 'x', text }, giant)?.defense ?? null
    assert.deepEqual([reads("an Athletics check against the grabbed creature's Reflex DC"), reads('an Athletics check against the Fortitude DC of each creature'), reads("an Athletics check against the kappa's Fortitude DC"), reads("a Medicine check against the target's Fortitude DC")], ['reflex', 'fortitude', null, null])
    const victim = { ...fighter, conditions: {}, combatant: { ...fighter.combatant, saves: { fortitude: 15 } } }
    const sip = (view, extra) => { const effect = E.feedOn({ name: 'Drink Blood', notes: [], feed: C.drinkBlood(drink), ...extra }, view); return { effect, got: E.resolveEffect(effect, [view], () => 10) } }
    const rolled = { check: { stat: 'Atletismo', ...C.buildCheck(stats.athletics, null, 0), defense: 'fortitude' } }
    const fresh = sip(victim, rolled)
    assert.deepEqual([fresh.got.outcomes[0].degree, fresh.got.outcomes[0].outcome.conditions, fresh.effect.feed.heal], ['critSuccess', [{ id: 'drained', value: 1 }], 13])
    const again = sip({ ...victim, conditions: { drained: 2 } }, rolled)
    assert.deepEqual([again.got.outcomes[0].outcome.conditions, again.effect.feed.heal], [[{ id: 'drained', value: 3 }], 0], 'já Drenada: sobe 1 e não cura')
    const bled = (level, current, had, value) => E.drainedLoss({ ...victim, current, conditions: { drained: had }, combatant: { ...victim.combatant, level } }, { conditions: [{ id: 'drained', value }] })
    assert.deepEqual([bled(7, 39, 0, 1), bled(7, 39, 1, 3), bled(7, 39, 2, 1), bled(7, 5, 0, 2), bled(0, 9, 0, 1)], [7, 14, 0, 5, 1])
    const sure = sip(victim, { sure: true })
    assert.deepEqual([sure.got.outcomes[0].degree, sure.got.check], ['success', undefined])
    const sipped = A.monsterEffectRoll('Vampire Guardian', fresh.effect, fresh.got.cards[0].lines, undefined, fresh.got.check)
    assert.ok(sanitizeRoll(sipped) && !/13/.test(JSON.stringify({ use: sipped.use, verdict: sipped.verdict })), 'os PV do monstro não vão à mesa')
    // Percepção desconhecida: sem grau, o mestre confere.
    const unseen = { ...fighter, combatant: { ...fighter.combatant, perception: undefined } }
    assert.equal(E.resolveEffect({ name: 'Feint', notes: [], check: { stat: 'x', mod: 5, parts: [], defense: 'perception' } }, [unseen], () => 10).outcomes[0].degree, undefined)
    // Sem alvo: iniciativa sem grau; com CD, só o grau vai à mesa.
    const plain = { stat: 'Percepção', title: 'Iniciativa', mod: 20, parts: [{ label: 'Percepção', value: 20 }], initiative: true }
    const d = { d20: 11, mod: 20, total: 31, parts: plain.parts, mythic: false }
    const init = A.monsterCheckRoll('Cloud Giant', plain, d)
    assert.deepEqual([init.degree, init.roll.check.total, init.roll.sub, init.roll.slug], [null, 31, 'Percepção', undefined])
    assert.ok(sanitizeRoll(init.roll))
    const recall = A.monsterCheckRoll('Cloud Giant', { ...plain, title: 'Seek', initiative: undefined, dc: 41 }, d)
    assert.deepEqual([recall.degree, /41/.test(JSON.stringify({ ...recall.roll, id: '', at: 0 }))], ['critFail', false])
    console.log('Perícias, Percepção e iniciativa de monstro OK')
}
{
    const { execFileSync } = await import('node:child_process')
    execFileSync(process.execPath, ['scripts/build-engine.mjs', '--check'], { stdio: 'pipe' })
    console.log('Pacote do servidor em dia OK')
}
