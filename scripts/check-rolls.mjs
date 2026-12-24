// Confere a matemática das rolagens da Ficha Virtual contra as fichas reais do
// grupo e contra as regras — sem rede: os traços de arma são fixtures copiadas
// do AON (`search?gear=`), para o script rodar igual em qualquer lugar.
//
//   node scripts/check-rolls.mjs
//
// Sai com código diferente de zero se qualquer conferência falhar. Rode depois
// de mexer em `checks.ts`, `strikes.ts`, `rolls.ts`, `src/dice/*` ou no
// `roll-store.js` (a validação do servidor é espelho da do cliente).

import { register } from 'node:module'
import { readFileSync } from 'node:fs'

register('./ts-loader.mjs', import.meta.url)

const checks = await import('../src/modules/character-viewer/checks.ts')
const strikes = await import('../src/modules/character-viewer/strikes.ts')
const rage = await import('../src/modules/character-viewer/rage.ts')
const { SIZE_EFFECTS, withSizeEffect } = await import('../src/modules/character-viewer/sizeEffects.ts')
const rolls = await import('../src/modules/character-viewer/rolls.ts')
const { computeConditionModifiers, NO_MODIFIERS } = await import('../src/modules/character-viewer/conditions.ts')
const { abilityMod } = await import('../src/modules/character-viewer/helpers.ts')
const { unarmedAttacks } = await import('../src/modules/character-viewer/unarmed.ts')
const amps = await import('../src/modules/character-viewer/psiAmps.ts')
const energyMod = await import('../src/modules/character-viewer/energy.ts')
const psyche = await import('../src/modules/character-viewer/psyche.ts')
const magus = await import('../src/modules/character-viewer/magus.ts')
const spellstrike = await import('../src/modules/character-viewer/spellstrike.ts')
const hasSpellstrikeFn = magusHas => magusHas && magus.hasSpellstrike(magusHas)
const ranger = await import('../src/modules/character-viewer/ranger.ts')
const attackNames = await import('../src/modules/character-viewer/attackNames.ts')
const featGroups = await import('../src/modules/character-viewer/featGroups.ts')
const rogue = await import('../src/modules/character-viewer/rogue.ts')
const fighter = await import('../src/modules/character-viewer/fighter.ts')
const investigator = await import('../src/modules/character-viewer/investigator.ts')
const treatWoundsMod = await import('../src/modules/character-viewer/treatWounds.ts')
const healActs = await import('../src/modules/character-viewer/healActivities.ts')
const itemActs = await import('../src/modules/character-viewer/itemActivities.ts')
const skillActs = await import('../src/modules/character-viewer/skillActions.ts')
const homebrew = await import('../src/modules/character-viewer/homebrewGear.ts')
const innate = await import('../src/modules/character-viewer/innateSpells.ts')
const monk = await import('../src/modules/character-viewer/monk.ts')
const unarmedMod = await import('../src/modules/character-viewer/unarmed.ts')
const critFx = await import('../src/modules/character-viewer/critEffects.ts')
const initiative = await import('../src/modules/character-viewer/initiative.ts')
const acts = await import('../src/modules/character-viewer/actions.ts')
const tokenFit = await import('../src/modules/battle-map/tokenFit.ts')
const av = await import('../src/modules/character-viewer/actionVariants.ts')
const companions = await import('../src/modules/character-viewer/companions.ts')
const gifts = await import('../src/modules/character-viewer/gifts.ts')
const relics = await import('../src/modules/character-viewer/relics.ts')
const strikeRoutes = await import('../src/modules/character-viewer/strikeRoutes.ts')
const tableStore = await import('../api/_lib/table-store.js')
const { encounterReducer } = await import('../src/modules/initiative-tracker/encounterReducer.ts')
const { normalizeSpellCasters, normalizeBuild, fixWeaponExports, parseCharacterJson } = await import('../src/pathbuilder/types.ts')
const dice = await import('../src/dice/roll.ts')
const initRolls = await import('../src/modules/initiative-tracker/initiativeRolls.ts')
const table = await import('../src/dice/tableRoll.ts')
const server = await import('../api/_lib/roll-store.js')

let failures = 0
let passed = 0
const ok = (cond, msg) => {
    if (cond) passed++
    else { failures++; console.error(`✗ ${msg}`) }
}
const eq = (got, want, msg) => ok(got === want, `${msg}: esperado ${want}, veio ${got}`)

const load = (file) => JSON.parse(readFileSync(new URL(`../public/characters/${file}.json`, import.meta.url))).build
const party = {
    brukuthur: load('brukuthur10'),
    ceros: load('cerosqualhanthallas10'),
    eldarion: load('eldarion10'),
    ghan: load('ghanburi10'),
    nathaniel: load('nathaniel10'),
    thalos: load('thalos10'),
}

// ── 1. Totais da ficha, conferidos à mão ────────────────────────────────────
// Nível 10 + rank + atributo + item (runa resiliente +1 em todo mundo).
const EXPECTED = {
    brukuthur: { fortitude: 21, reflex: 19, will: 15, perception: 14 },
    ceros: { fortitude: 18, reflex: 22, will: 19, perception: 20 },
    eldarion: { fortitude: 18, reflex: 22, will: 16, perception: 17 },
    ghan: { fortitude: 21, reflex: 17, will: 17, perception: 18 },
    nathaniel: { fortitude: 19, reflex: 16, will: 19, perception: 16 },
    thalos: { fortitude: 18, reflex: 15, will: 18, perception: 15 },
}
for (const [who, want] of Object.entries(EXPECTED)) {
    const b = party[who]
    for (const key of ['fortitude', 'reflex', 'will']) {
        const c = checks.saveCheck(b, key, NO_MODIFIERS)
        eq(c.total, want[key], `${who} ${key}`)
        // Mítico = troca a proficiência: nível + 10 + atributo + item.
        const item = c.parts.filter((p) => p.kind === 'item').reduce((s, p) => s + p.value, 0)
        const ability = c.parts.find((p) => p.kind === 'ability').value
        eq(c.total + c.mythicDelta, b.level + 10 + ability + item, `${who} ${key} mítico`)
    }
    eq(checks.perceptionCheck(b, NO_MODIFIERS).total, want.perception, `${who} Percepção`)
}
// Furtividade do Ceros: Especialista 14 + DES 5 + item 2.
eq(checks.skillCheck(party.ceros, 'stealth', NO_MODIFIERS).total, 21, 'Ceros Furtividade com o item')
// Arcanismo do Nathaniel: o +1 do Ring of Wizardry está no `mods`.
const arcana = checks.skillCheck(party.nathaniel, 'arcana', NO_MODIFIERS)
ok(arcana.parts.some((p) => p.kind === 'item' && p.value === 1), 'Nathaniel Arcanismo traz o item +1')
// Destreinado não soma o nível.
const untrained = checks.skillCheck(party.ghan, 'stealth', NO_MODIFIERS)
eq(untrained.total, abilityMod(party.ghan.abilities.dex), 'Ghan Buri Furtividade destreinada = só DES')

// Penalidade de armadura: só FOR/DES, só sem a FOR exigida.
const fullPlate = { checkPenalty: -3, strength: 4 }
eq(checks.armorCheckPenalty(party.ghan, 'dex', fullPlate), 0, 'Ghan Buri (FOR +5) ignora a do Full Plate')
eq(checks.armorCheckPenalty(party.thalos, 'dex', fullPlate), -3, 'FOR +0 com Full Plate em perícia de DES')
eq(checks.armorCheckPenalty(party.thalos, 'int', fullPlate), 0, 'Perícia de INT não sofre penalidade de armadura')

// ── 2. Condições: o mesmo tipo não empilha, tipos diferentes somam ──────────
const stealthOf = (state) => checks.skillCheck(party.eldarion, 'stealth', computeConditionModifiers(state, 10)).conditionDelta
eq(stealthOf({ frightened: 2, clumsy: 1 }), -2, 'Amedrontado 2 + Desajeitado 1 (ambos estado) = −2')
eq(stealthOf({ frightened: 2, sickened: 1 }), -2, 'Amedrontado 2 + Enjoado 1 = −2 (vale o pior)')
const proneFrightened = computeConditionModifiers({ prone: 1, frightened: 1 }, 10)
const warhammer = party.ghan.weapons[0]

// ── 3. Golpe ────────────────────────────────────────────────────────────────
const GEAR = {
    'Composite Longbow': { kind: 'weapon', traits: ['Deadly d10', 'Propulsive', 'Volley 30 ft.'], weaponType: 'ranged' },
    Shortsword: { kind: 'weapon', traits: ['Agile', 'Finesse', 'Versatile S'], weaponType: 'melee' },
    Warhammer: { kind: 'weapon', traits: ['Shove'], weaponType: 'melee' },
    Shortbow: { kind: 'weapon', traits: ['Deadly d10'], weaponType: 'ranged' },
    Pick: { kind: 'weapon', traits: ['Fatal d10'], weaponType: 'melee' },
}
const opts = (o = {}) => ({ ...strikes.DEFAULT_STRIKE_OPTIONS, ...o })

const ghanStrike = strikes.weaponStrike(party.ghan, warhammer, GEAR.Warhammer)
eq(ghanStrike.profRank, 6, 'Ghan Buri ataca com Mestre (grupo), não com a categoria')
eq(strikes.planStrike(party.ghan, ghanStrike, NO_MODIFIERS, opts({ map: 1 })).attackTotal, 18, 'Warhammer 2º ataque = 23 − 5')
eq(strikes.planStrike(party.ghan, ghanStrike, NO_MODIFIERS, opts({ map: 2 })).attackTotal, 13, 'Warhammer 3º ataque = 23 − 10')
eq(strikes.planStrike(party.ghan, ghanStrike, NO_MODIFIERS, opts()).mythicDelta, 4, 'Warhammer ✦ troca Mestre (16) por mítica (20)')
eq(strikes.planStrike(party.ghan, ghanStrike, proneFrightened, opts()).attackTotal, 20, 'Caído (circ. −2) + Amedrontado 1 (estado −1) = −3')

const shortsword = party.ceros.weapons.find((w) => w.name === 'Shortsword')
const ss = strikes.weaponStrike(party.ceros, shortsword, GEAR.Shortsword)
eq(strikes.planStrike(party.ceros, ss, NO_MODIFIERS, opts({ map: 1 })).attackTotal, 15, 'Shortsword ágil 2º ataque = 19 − 4')
eq(strikes.planStrike(party.ceros, ss, NO_MODIFIERS, opts({ map: 2 })).attackTotal, 11, 'Shortsword ágil 3º ataque = 19 − 8')
// Acuidade: com Desajeitado 3, a FOR (+4) passa a valer mais que a DES (+5 − 3).
const clumsy3 = computeConditionModifiers({ clumsy: 3 }, 10)
const finesse = strikes.planStrike(party.ceros, ss, clumsy3, opts())
eq(finesse.ability, 'str', 'Acuidade troca para FOR quando Desajeitado pesa mais')
eq(finesse.attackTotal, 18, 'Shortsword com Desajeitado 3 ataca de FOR: 19 − 1')

const bow = party.ceros.weapons.find((w) => w.name === 'Composite Longbow')
const bowStrike = strikes.weaponStrike(party.ceros, bow, GEAR['Composite Longbow'])
const bowPlan = strikes.planStrike(party.ceros, bowStrike, NO_MODIFIERS, opts())
eq(JSON.stringify(bowPlan.deadly), JSON.stringify({ count: 2, faces: 10 }), 'Deadly d10 com greater striking = 2d10')
ok(!bowPlan.extras.some((e) => e.precision), 'Precisão começa desligada')
ok(bowPlan.extras.some((e) => e.type === 'electricity'), 'Runa de choque começa ligada')
for (let i = 0; i < 200; i++) {
    const r = strikes.rollStrikeDamage(bowPlan, 'perfurante')
    const deadly = r.crit.total - 2 * r.total
    ok(deadly >= 2 && deadly <= 20, `crítico do arco = 2 × dano + 2d10 (sobrou ${deadly})`)
}

// Enfraquecido: pesa no dano de corpo a corpo e da propulsiva, não no arco curto.
const enfeebled2 = computeConditionModifiers({ enfeebled: 2 }, 10)
eq(strikes.planStrike(party.ghan, ghanStrike, enfeebled2, opts()).weapon.flat, warhammer.damageBonus - 2, 'Enfraquecido 2 baixa o dano da Warhammer')
eq(strikes.planStrike(party.ceros, bowStrike, enfeebled2, opts()).weapon.flat, bow.damageBonus - 2, 'Enfraquecido 2 baixa o dano da propulsiva')
const shortbow = { ...bow, name: 'Shortbow' }
const sbStrike = strikes.weaponStrike(party.ceros, shortbow, GEAR.Shortbow)
eq(strikes.planStrike(party.ceros, sbStrike, enfeebled2, opts()).weapon.flat, bow.damageBonus, 'Enfraquecido não mexe no arco curto (disparo)')

// Fatal: os dados da arma viram o dado fatal no crítico, +1 dado fatal por fora.
const pick = { ...warhammer, name: 'Pick', die: 'd6', str: 'greaterStriking', extraDamage: [] }
const pickPlan = strikes.planStrike(party.ghan, strikes.weaponStrike(party.ghan, pick, GEAR.Pick), NO_MODIFIERS, opts())
for (let i = 0; i < 200; i++) {
    const r = strikes.rollStrikeDamage(pickPlan, 'perfurante')
    const fatalWeapon = r.crit.extra.find((p) => p.label.startsWith('fatal: '))
    const plus = r.crit.extra.find((p) => p.label.startsWith('fatal +'))
    ok(fatalWeapon.rolled.dice.length === 3 && fatalWeapon.rolled.dice.every((d) => d.faces === 10), 'fatal: 3 dados de arma em d10')
    eq(r.crit.total, 2 * Math.max(1, fatalWeapon.rolled.total) + plus.rolled.total, 'crítico fatal = 2 × (arma em d10) + 1d10')
}

// Crítico: runas e especialização do grupo entram POR FORA do dobro.
const gearOf = (name, group, traits = []) => ({ kind: 'weapon', name, base: name, traits, weaponType: 'melee', group })
const critPlan = (build, weapon, group, extrasOn = {}, mods = NO_MODIFIERS, traits = []) =>
    strikes.planStrike(build, strikes.weaponStrike(build, weapon, gearOf(weapon.name, group, traits)), mods, opts({ extrasOn }))
{
    // Warhammer do Ghan Buri: Fighter com "Hammer" nas características → especialização SEM chip.
    const on = critPlan(party.ghan, warhammer, 'Hammer')
    eq(on.critEffects.map((c) => c.label).join(','), 'Shock,Thundering,Especialização · Hammer', 'Fighter do grupo Hammer tem a especialização sozinha')
    eq(strikes.weaponStrike(party.ghan, warhammer, gearOf('Warhammer', 'Hammer')).spec.source.kind, 'always', 'Fighter: sempre')
    eq(critPlan(party.ghan, warhammer, 'Sword').critEffects.map((c) => c.label).join(','), 'Shock,Thundering', 'Fighter fora do grupo escolhido não tem')
    for (let i = 0; i < 100; i++) {
        const r = strikes.rollStrikeDamage(on, 'contundente')
        const elec = r.parts[1 + on.extras.findIndex((e) => e.type === 'electricity')]
        ok(r.crit.note.includes(`Shock: ${2 * elec.rolled.total} `), 'Shock leva às outras criaturas o dano elétrico já dobrado')
        eq(r.crit.persistent.length, 0, 'martelo, Shock e Thundering não deixam persistente')
        eq(r.crit.total, 2 * r.total, 'Shock/Thundering/martelo não somam ao alvo')
        ok(r.crit.note.includes('Thundering: Fortitude CD 24'), 'Thundering avisa a salvaguarda')
    }
    // Flaming: persistente por fora, nunca no total imediato; Greater sobe para 2d10.
    const flamingW = { ...warhammer, runes: ['Flaming'], extraDamage: [] }
    {
        const plan = critPlan(party.ghan, flamingW, 'Knife')
        const sent = rolls.strikeRoll({ by: 'x', color: '#aa0000' }, strikes.weaponStrike(party.ghan, flamingW, gearOf('Warhammer', 'Knife')), plan, null)
        const fire = [{ formula: '1d10', type: 'fire', source: 'Flaming' }]
        eq(JSON.stringify(sent.damage.crit.persistent), JSON.stringify(fire), 'a rolagem leva o persistente do crítico em campo próprio')
        const hitPersistent = { ...plan, critEffects: [], extras: [{ key: 'w', label: 'Wounding', expr: { groups: [{ count: 1, faces: 6 }], flat: 1 }, type: 'Bleed', persistent: true, precision: false }] }
        const wound = strikes.rollStrikeDamage(hitPersistent, 'cortante').crit.persistent
        eq(`${wound[0].formula} ${wound[0].type}`, '2 × (1d6+1) bleed', 'persistente do acerto vai dobrado')
        const dirty = { ...sent, id: 'crit-persistente', at: 1, damage: { ...sent.damage, crit: { ...sent.damage.crit, persistent: [...fire, ...wound, { formula: '9999d6', type: 'fire' }, { formula: '1d6', type: '<b>' }, null] } } }
        const [a, b] = [table.sanitizeTableRoll(dirty), server.sanitizeRoll(dirty)]
        eq(a.damage.crit.persistent.length, 2, 'fórmula ou tipo inválido sai')
        eq(JSON.stringify(a.damage.crit), JSON.stringify(b.damage.crit), 'persistente do crítico igual nos dois sanitizadores')
        const poisoned = rolls.withSimplePoison(sent, { count: 1, faces: 4 })
        eq(JSON.stringify(poisoned.damage.crit.persistent), JSON.stringify(fire), 'o veneno não apaga o persistente do crítico')
    }
    for (let i = 0; i < 100; i++) {
        const r = strikes.rollStrikeDamage(critPlan(party.ghan, flamingW, 'Sword'), 'contundente')
        eq(r.crit.total, 2 * r.total, 'persistente do crítico não entra no total imediato')
        ok(r.crit.note.endsWith('· Flaming: 1d10 fogo persistente'), 'Flaming: a fórmula do persistente na nota, porque rola de novo a cada turno')
    }
    const greater = { ...flamingW, runes: ['Greater Flaming'] }
    ok(strikes.rollStrikeDamage(critPlan(party.ghan, greater, 'Sword'), 'x').crit.note.includes('Flaming: 2d10 fogo persistente'), 'Greater Flaming = 2d10')

    // Ranger: contra a presa caçada, ligada por padrão; o chip desliga. Faca = sangramento + bônus de item.
    const knife = { ...warhammer, name: 'Dagger', runes: [], extraDamage: [], pot: 2, str: 'striking' }
    const kr = strikes.rollStrikeDamage(critPlan(party.ceros, knife, 'Knife'), 'perfurante')
    ok(/1d6 ?\+ ?2 sangramento persistente/.test(kr.crit.note), 'sangramento da faca soma o bônus de item')
    eq(critPlan(party.ceros, knife, 'Knife', { [strikes.SPEC_KEY]: false }).critEffects.length, 0, 'Ranger desliga pelo chip')
    // Rogue: só situacional (desprevenido), desligado até o jogador ligar; arma sem ágil/acuidade nem oferece.
    eq(critPlan(party.eldarion, knife, 'Knife', {}, NO_MODIFIERS, ['Agile']).critEffects.length, 0, 'Rogue: situacional começa desligada')
    eq(critPlan(party.eldarion, knife, 'Knife', { [strikes.SPEC_KEY]: true }, NO_MODIFIERS, ['Agile']).critEffects.length, 1, 'Rogue liga pelo chip')
    eq(strikes.weaponStrike(party.eldarion, knife, gearOf('Dagger', 'Knife')).spec, null, 'Rogue sem ágil/acuidade não tem')
    // Quem não tem a característica nem vê a especialização (Magus).
    eq(strikes.weaponStrike(party.nathaniel, knife, gearOf('Dagger', 'Knife', ['Agile'])).spec, null, 'Magus não tem especialização')
    // Barbarian: Brutality só em Fúria, e só corpo a corpo.
    const axe = { ...warhammer, name: 'Greataxe', runes: [], extraDamage: [] }
    eq(critPlan(party.brukuthur, axe, 'Axe').critEffects.length, 0, 'Bárbaro sem Fúria: sem especialização')
    const raging = { ...NO_MODIFIERS, rage: { base: 2 } }
    eq(critPlan(party.brukuthur, axe, 'Axe', {}, raging).critEffects.length, 1, 'Bárbaro em Fúria: com especialização')
    // Pick: +2 por dado da arma, por fora do dobro (Fighter que escolheu o grupo Pick).
    const fighterPick = { ...party.ghan, specials: [...party.ghan.specials, 'Pick'] }
    const pickW = { ...warhammer, name: 'Pick', runes: [], extraDamage: [], str: 'greaterStriking' }
    const pr = strikes.rollStrikeDamage(critPlan(fighterPick, pickW, 'Pick'), 'perfurante')
    eq(pr.crit.total, 2 * pr.total + 2 * 3, 'Pick: +2 por dado da arma (3 dados), por fora do dobro')

    // Axe (Player Core pg. 283): o RESULTADO dos dados da arma na outra criatura, sem dobrar nem somar nada.
    for (let i = 0; i < 50; i++) {
        const r = strikes.rollStrikeDamage(critPlan(party.brukuthur, axe, 'Axe', {}, raging), 'cortante')
        const dice = r.parts[0].rolled.dice.reduce((n, d) => n + d.value, 0)
        ok(r.crit.note.includes(`sem dobrar (${dice} cortante)`), 'Axe: o resultado dos dados, não a quantidade')
        eq(r.crit.total, 2 * r.total, 'Axe não soma ao alvo')
    }
    // Persistente do acerto (Wounding) dobra e não entra na conta do imediato.
    const wounding = { ...flamingW, runes: ['Wounding'], extraDamage: ['1d6 persistent bleed'] }
    const wr = strikes.rollStrikeDamage(critPlan(party.ghan, wounding, 'Sword'), 'x')
    ok(wr.crit.note.startsWith(`2 × ${wr.total} = ${2 * wr.total} · Persistente dobrado: 2 × (1d6) `), 'persistente do acerto dobra, fora da conta: ' + wr.crit.note)

    // Sneak Attack e runa dobram; deadly e o que só existe no crítico, não. Conta independente, nas armas reais.
    const { withRelicRunes } = await import('../src/modules/character-viewer/relics.ts')
    const faces = (die) => Number(String(die).replace(/\D/g, ''))
    for (const [who, build] of Object.entries(party)) for (const w of withRelicRunes(build, undefined, 'casa-do-gordo').weapons ?? []) {
        const strike = strikes.weaponStrike(build, w, { ...gearOf(w.name, 'Sword', ['Deadly d10', 'Finesse']) })
        const every = Object.fromEntries(strike.extras.map((e) => [e.key, true]))
        const plan = strikes.planStrike(build, strike, NO_MODIFIERS, opts({ extrasOn: every }))
        const str = { striking: 2, greaterstriking: 3, majorstriking: 4 }[String(w.str ?? '').toLowerCase().replace(/\s/g, '')] ?? 1
        for (let i = 0; i < 40; i++) {
            const r = strikes.rollStrikeDamage(plan, 'x')
            const now = r.parts.filter((p) => !p.persistent)
            ok(now[0].rolled.dice.length === str && now[0].rolled.dice.every((d) => d.faces === faces(w.die)), `${who} ${w.name}: dados da arma`)
            eq(now.length, 1 + (w.extraDamage ?? []).length, `${who} ${w.name}: todo dano extra entra`)
            const hit = now.reduce((n, p) => n + p.rolled.dice.reduce((a, d) => a + d.value, 0) + p.rolled.flat, 0)
            const deadly = r.crit.extra.find((p) => p.label.startsWith('deadly'))
            eq(deadly.rolled.dice.length, Math.max(1, str - 1), `${who} ${w.name}: dados de deadly`)
            eq(r.crit.total, 2 * hit + deadly.rolled.total, `${who} ${w.name}: 2 × acerto + deadly`)
        }
    }
    const bowNow = withRelicRunes(party.ceros).weapons.find((w) => w.name === 'Composite Longbow')
    ok(bowNow.runes.includes('Shock') && bowNow.runes.includes('Corrosive'), 'Ceros: a Shock gravada tem efeito de crítico')
    eq(bowNow.extraDamage.filter((e) => /electricity/i.test(e)).length, 1, 'Ceros: um 1d6 de eletricidade só')

    // Runas cujo crítico é aviso, com a CD de cada versão (GM Core pg. 236-239, Rage of Elements pg. 202).
    const noteOf = (rune) => critFx.runeCritEffects([rune])[0]?.note ?? ''
    ok(noteOf('Astral').includes('CD 26') && noteOf('Astral (Greater)').includes('CD 36'), 'Astral: Vontade 26 / 36')
    ok(noteOf('Brilliant').includes('CD 29') && noteOf('Greater Brilliant').includes('CD 41'), 'Brilliant: Fortitude 29 / 41')
    ok(noteOf('Fearsome').endsWith('1') && noteOf('Fearsome (Greater)').endsWith('2'), 'Fearsome: amedrontado 1 / 2')
    eq(['Rooting', 'Rooting (Greater)', 'Rooting (Major)', 'Rooting (True)'].map((r) => /CD (\d+)/.exec(noteOf(r))[1]).join(), '23,28,34,41', 'Rooting: CD por versão')
    eq(critFx.runeCritEffects(['Fearsome (Greater)'])[0].label, 'Fearsome', 'rótulo da runa sem a versão')
    eq(critFx.runeCritEffects(['Extending', 'Shifting', 'Returning']).length, 0, 'runa sem efeito de crítico não avisa nada')

    // Quem ganha a especialização por talento ou por outra classe.
    const spec = (build, name, group, traits = [], extra = {}) => critFx.specSourceFor(build, { name, group, traitNames: traits, ranged: false, thrown: false, agile: false, finesse: false, rank: 4, ...extra })?.kind ?? null
    const who = (cls, level, feats, specials = []) => ({ class: cls, level, specials, feats: feats.map((f) => [f]) })
    eq(spec(who('Wizard', 5, ['Elven Weapon Familiarity']), 'Longbow', 'Bow'), 'always', 'Elven Weapon Familiarity: longbow no 5º')
    eq(spec(who('Wizard', 4, ['Elven Weapon Familiarity']), 'Longbow', 'Bow'), null, 'antes do 5º, não')
    eq(spec(who('Wizard', 5, ['Elven Weapon Familiarity']), 'Shortsword', 'Sword'), null, 'arma fora da lista, não')
    eq(spec(who('Wizard', 5, ['Elven Weapon Familiarity']), 'Elven Curve Blade', 'Sword', ['Elf']), 'always', 'arma com o traço elf')
    eq(spec(who('Fighter', 11, ['Jotunborn Weapon Familiarity']), 'Greataxe', 'Axe'), null, 'Jotunborn não dá especialização')
    eq(spec(who('Wizard', 6, ['Archer Dedication']), 'Shortbow', 'Bow', [], { rank: 2 }), null, 'Archer pede perito')
    eq(spec(who('Wizard', 6, ['Archer Dedication']), 'Shortbow', 'Bow'), 'always', 'Archer perito')
    eq(spec(who('Monk', 5, ['Monastic Weaponry'], ['Expert Strikes']), 'Kama', 'Knife', ['Monk']), 'always', 'Monastic Weaponry')
    eq(spec(who('Cleric', 7, [], ['Warpriest']), 'Longsword', 'Sword'), 'situational', 'Warpriest no 7º: chip')
    eq(spec(who('Cleric', 5, [], ['Battle Creed']), 'Longsword', 'Sword'), 'situational', 'Battle Creed no 5º (Divine Mysteries pg. 272): chip')
    eq(spec(who('Cleric', 4, [], ['Battle Creed']), 'Longsword', 'Sword'), null, 'Battle Creed antes do 5º: sem chip')
    eq(spec(who('Cleric', 7, [], ['Cloistered Cleric']), 'Longsword', 'Sword'), null, 'Cloistered só no 11º')

    // A nota em pedaços, e a conta que cresce antes dos efeitos.
    const tableRoll = await import('../src/dice/tableRoll.ts')
    const cut = tableRoll.critNoteParts('2 × 5 = 10 · Shock: 3 · Especialização · Axe: outra criatura')
    eq(JSON.stringify(cut), JSON.stringify({ math: '2 × 5 = 10', effects: ['Shock: 3', 'Especialização · Axe: outra criatura'] }), 'nota do crítico em pedaços')
    eq(tableRoll.addCritMath('2 × 5 = 10 · Shock: 3', ' + veneno 4 = 14'), '2 × 5 = 10 + veneno 4 = 14 · Shock: 3', 'a conta cresce antes dos efeitos')
}

// Iniciativa pela ficha: a marca viaja só com um teste de d20, nos DOIS sanitizadores,
// e a Iniciativa aplica cada rolagem uma vez, ao PC certo.
{
    const who = { by: 'Eldarion', slug: 'eldarion', color: '#336699' }
    const stealth = rolls.checkRoll(who, 'Furtividade', [{ label: 'Furt.', value: 20, kind: 'base' }], null, 'iniciativa', true)
    ok(stealth.initiative === true, 'checkRoll marca a iniciativa')
    ok(!rolls.checkRoll(who, 'Furtividade', [], null).initiative, 'sem marca por padrão')
    ok(table.sanitizeTableRoll(stealth)?.initiative === true, 'cliente mantém a marca')
    ok(server.sanitizeRoll(stealth)?.initiative === true, 'servidor mantém a marca')
    const free = { ...stealth, check: undefined, free: { label: 'd6', dice: [{ faces: 6, value: 3 }], flat: 0, total: 3 } }
    ok(!table.sanitizeTableRoll(free)?.initiative, 'cliente descarta a marca sem teste de d20')
    ok(!server.sanitizeRoll(free)?.initiative, 'servidor descarta a marca sem teste de d20')

    const now = Date.now()
    const pcs = [{ id: 'c1', kind: 'pc', slug: 'eldarion', name: 'Eldarion' }, { id: 'c2', kind: 'npc', slug: 'eldarion', name: 'Imitador' }]
    const at = (ms) => ({ ...stealth, id: `r${ms}`, at: now - ms })
    const out = initRolls.pendingInitiativeUpdates([at(1000), at(5000)], pcs, new Set(), now)
    eq(out.updates.length, 2, 'duas rolagens recentes')
    eq(out.updates[1].rollId, 'r1000', 'a mais nova vem por último (e vence)')
    eq(out.updates[0].combatantId, 'c1', 'aplica ao PC, nunca a adversário de mesmo slug')
    eq(out.updates[0].value, stealth.check.total, 'o valor é o total do teste')
    eq(initRolls.pendingInitiativeUpdates([at(1000)], pcs, new Set(['r1000']), now).updates.length, 0, 'rolagem já tratada não repete')
    const gone = initRolls.pendingInitiativeUpdates([at(1000)], [], new Set(), now)
    eq(gone.updates.length + gone.settled.length, 0, 'PC fora do encontro: espera, sem dar como tratada')
    const old = initRolls.pendingInitiativeUpdates([at(11 * 60_000)], pcs, new Set(), now)
    eq(old.updates.length, 0, 'rolagem velha demais não se aplica')
    eq(old.settled.length, 1, 'e é dada como tratada')
}

// Unleash Psyche: só o Psíquico tem; bônus é o dobro do rank, em magia sem duração da conjuração de Psíquico.
{
    ok(psyche.hasUnleashPsyche(party.thalos), 'Thalos tem Unleash Psyche')
    ok(!psyche.hasUnleashPsyche(party.ghan), 'Ghan Buri não tem')
    eq(psyche.psycheDamageBonus(5), 10, 'truque no 5º rank: +10')
    eq(psyche.psycheDamageBonus(3), 6, 'Fireball no 3º rank: +6')
    const on = { ...NO_MODIFIERS, psyche: psyche.activePsyche({ phase: 'unleashed' }, true) }
    ok(psyche.psycheApplies(on, { duration: '' }, true), 'magia instantânea da conjuração de Psíquico recebe')
    ok(!psyche.psycheApplies(on, { duration: '1 minute' }, true), 'magia com duração não recebe')
    ok(!psyche.psycheApplies(on, { duration: '' }, false), 'outra conjuração (Aeromancer) não recebe')
    ok(!psyche.psycheApplies(NO_MODIFIERS, { duration: '' }, true), 'sem a psique liberada não recebe')
    ok(psyche.activePsyche({ phase: 'strain' }, true) === null, 'na ressaca não há bônus')
    eq(JSON.stringify(psyche.strainConditions({ phase: 'strain' }, true)), '{"stupefied":1}', 'ressaca = Estupefato 1')
    eq(Object.keys(psyche.strainConditions({ phase: 'unleashed' }, true)).length, 0, 'liberada não é ressaca')
    eq(psyche.sanitizePsyche({ phase: 'lixo' }).phase, 'idle', 'fase desconhecida volta a idle')
}

// Amps dos psi cantrips (rank 1 = base; cada rank acima soma o "Amp Heightened (+1)") e Conservation of Energy.
{
    const f = (name, rank, melee = false) => amps.psiAmpFor(name).damage(rank, melee).map((a) => `${a.count}d${a.faces}${a.persistent ? 'p' : ''} ${a.type}`).join(' + ')
    eq(amps.psiAmpFor('Frostbite (Amped)')?.name, 'Frostbite', 'a marca (Amped) do Pathbuilder some')
    eq(f('Frostbite', 1), '3d4 cold', 'Frostbite amp rank 1 = 3d4')
    eq(f('Frostbite', 5), '11d4 cold', 'Frostbite amp rank 5 = 3d4 + 4×2d4')
    eq(f('Ignition', 5), '5d10 fire + 5d4p fire', 'Ignition amp rank 5 = 5d10 + persistente 5d4')
    eq(f('Ignition', 5, true), '5d12 fire + 5d4p fire', 'Ignition amp corpo a corpo = d12')
    eq(f('Redistribute Potential', 5), '14d6 cold + 14d6 fire', 'Redistribute amp rank 5 = 6d6 + 4×2d6, frio ou fogo')
    ok(amps.psiAmpFor('Thermal Stasis').damage === undefined, 'Thermal Stasis amp não mexe no dano')
    ok(amps.psiAmpFor('Daze') === null, 'cantrip sem amp catalogado')
    eq(amps.psiAmpFor('Frostbite').notes(5, false).some((n) => n.includes('fraqueza 5')), true, 'fraqueza da falha crítica sobe 1 por rank')

    ok(energyMod.hasConservation(party.thalos), 'Thalos tem a Oscillating Wave')
    ok(!energyMod.hasConservation(party.ghan), 'Ghan Buri não tem')
    ok(energyMod.isEnergySpell('Fireball') && energyMod.isEnergySpell('Frostbite (Amped)'), 'concedida e psi cantrip padrão')
    ok(!energyMod.isEnergySpell('Ice Storm') && !energyMod.isEnergySpell('Entropic Wheel'), 'fora da lista: sem energia')
    eq(energyMod.allowedModes({}).join(), 'add,remove', 'neutro: escolha livre')
    eq(energyMod.allowedModes({ last: 'add' }).join(), 'remove', 'depois de adicionar, remove')
    eq(energyMod.allowedModes({ last: 'remove' }).join(), 'add', 'depois de remover, adiciona')
    eq(energyMod.convertTypes(['cold', 'sonic'], 'add').join(), 'fire', 'todo o dano vira fogo')
    eq(energyMod.convertTypes([], 'add').length, 0, 'sem tipo, sem conversão')
    eq(energyMod.sanitizeEnergy({ last: 'lixo' }).last, undefined, 'valor desconhecido volta ao neutro')
}

// Piso 1: penalidade que zera o dano ainda causa 1.
const weak = { ...warhammer, damageBonus: -20, extraDamage: [], str: '' }
const weakPlan = strikes.planStrike(party.ghan, strikes.weaponStrike(party.ghan, weak, GEAR.Warhammer), NO_MODIFIERS, opts())
for (let i = 0; i < 50; i++) eq(strikes.rollStrikeDamage(weakPlan, 'contundente').total, 1, 'dano com penalidade enorme sai 1')

// Desarmado: o MAP ágil do punho.
const fist = unarmedAttacks(party.ghan).find((u) => u.en === 'Fist')
eq(strikes.planStrike(party.ghan, strikes.unarmedStrike(party.ghan, fist), NO_MODIFIERS, opts({ map: 1 })).attackTotal, fist.attack - 4, 'Punho ágil 2º ataque = −4')

// ── 3b. Fúria (Remaster: sem o −1 na CA do Core antigo) ─────────────────────
// Só o Brukuthur é bárbaro no grupo. Nível 10, CON 18 (+4), Giant Instinct.
const spec = rage.rageSpec(party.brukuthur)
eq(spec.tempHp, 14, 'Fúria dá nível + CON = 10 + 4 PV temporários')
eq(spec.damage, 2, 'Fúria dá +2 de dano base')
eq(spec.titan.damage, 10, 'Titan Mauler no nível 7+ = 10')
eq(JSON.stringify(spec.titan.weapons), JSON.stringify(['Greataxe']), 'A arma Grande do Brukuthur é o Greataxe')
eq(JSON.stringify(spec.resist), JSON.stringify({ bludgeoning: 7, fire: 7 }), 'Raging Resistance = 3 + CON em contundente e fogo')
ok(spec.brutality && spec.quickTempered, 'Brutality e Quick-Tempered vêm das habilidades da ficha')
for (const who of ['ceros', 'eldarion', 'ghan', 'nathaniel', 'thalos']) ok(rage.rageSpec(party[who]) === null, `${who} não é bárbaro: sem Fúria`)
eq(rage.rageSpec({ ...party.brukuthur, level: 6 }).titan.damage, 6, 'Titan Mauler antes do nível 7 = 6')
eq(rage.rageSpec({ ...party.brukuthur, specials: [...party.brukuthur.specials, 'Greater Weapon Specialization'] }).titan.damage, 18, 'Com Greater Weapon Specialization = 18')
eq(Object.keys(rage.rageSpec({ ...party.brukuthur, specials: party.brukuthur.specials.filter((x) => x !== 'Raging Resistance') }).resist).length, 0, 'Sem Raging Resistance (antes do nível 9) não resiste')

GEAR.Greataxe = { kind: 'weapon', traits: ['Sweep'], weaponType: 'melee' }
const axe = party.brukuthur.weapons[0]
const axeStrike = strikes.weaponStrike(party.brukuthur, axe, GEAR.Greataxe)
const raging = (titan = true) => rage.withRage(NO_MODIFIERS, rage.activeRage({ active: true, titan }, spec))
const flatOf = (strike, mods, o = {}) => strikes.planStrike(party.brukuthur, strike, mods, opts(o)).weapon.flat
eq(flatOf(axeStrike, NO_MODIFIERS), axe.damageBonus, 'Sem Fúria o dano é o da ficha')
eq(flatOf(axeStrike, raging()), axe.damageBonus + 10, 'Greataxe Grande em Fúria soma +10')
// ── 3a. Nomes do Criador e do Pathbuilder ───────────────────────────────────
// Os `specials` das fichas que o Criador publica (nomes da AON), contra o que as regras perguntam.
{
    const fortune = await import('../src/modules/character-viewer/fortune.ts')
    const { hasSpecial } = await import('../src/pathbuilder/specials.ts')
    const as = (b, specials, over = {}) => ({ ...b, ...over, specials })
    const ceros = as(party.ceros, ['Hunt Prey', "Hunter's Edge", 'Ranger Weapon Expertise', 'Precision'])
    ok(ranger.hasPrecisionEdge(ceros) && ranger.hasPrecisionEdge(party.ceros), 'Ceros: Precision nas duas origens')
    eq(ranger.activeRanger({ prey: true, gravity: false }, ceros)?.precisionOnPrey, true, 'Ceros: precisão liga contra a presa')
    ok(!hasSpecial(as(party.ghan, ['Precision']), "Hunter's Edge: Precision"), 'Precision em outra classe não é o limite do Ranger')
    ok(rogue.hasDebilitatingStrike(as(party.eldarion, ['Debilitating Strikes'])), 'Eldarion: Debilitating Strikes')
    const ghan = as(party.ghan, ['Fighter Weapon Mastery'])
    const hammer = strikes.weaponStrike(ghan, party.ghan.weapons[0], { ...GEAR.Warhammer, group: 'Hammer' })
    eq(hammer.spec?.source.kind, 'always', 'Ghan: especialização na arma em que é mestre, sem o grupo na lista')
    const expert = { ...party.ghan.weapons[0], attack: party.ghan.weapons[0].attack - 2 }
    eq(strikes.weaponStrike(ghan, expert, { ...GEAR.Warhammer, group: 'Sword' }).spec, null, 'Ghan: arma em que é só perito não tem especialização')
    const miranda = as(load('miranda7'), ['Devise a Stratagem', 'On the Case', 'Strategic Strike', 'Empiricism'])
    ok(investigator.hasPursueALead(miranda) && investigator.hasClueIn(miranda) && investigator.hasExpeditiousInspection(miranda), 'Miranda: Pursue a Lead, Clue In e Expeditious Inspection')
    const loki = as(load('loki7'), ['Arcane Cascade', 'Studious Spells', 'Laughing Shadow'])
    ok(fortune.hasWishForLuck(loki), 'Loki: Wish for Luck vem do antecedente')
    ok(!fortune.hasWishForLuck({ ...loki, background: 'Artist' }), 'Outro antecedente não dá Wish for Luck')
    ok(magus.isStudiousSpell(loki, 'Blur') && magus.isStudiousSpell(loki, 'Gecko Grip'), 'Loki: magias estudiosas do nível 7')
    ok(!magus.isStudiousSpell(loki, 'Haste') && !magus.isStudiousSpell(loki, 'Resist Energy'), 'Loki: nem as do 11 nem as de outro estudo')
    for (const [study, ...spells] of [['Aloof Firmament', 'Water Walk', 'Wall of Wind'], ['Unfurling Brocade', 'Web', 'Whirling Scarves'], ['Resurgent Maelstrom', 'Water Walk', 'Aqueous Orb']]) {
        const other = as(party.nathaniel, ['Studious Spells', study], { level: 11 })
        ok(spells.every((n) => magus.isStudiousSpell(other, n)), `${study}: as magias estudiosas do 7º e do 11º`)
    }
    const nath = as(party.nathaniel, ['Studious Spells', 'Sparkling Targe'], { level: 11 })
    ok(['Gecko Grip', 'Resist Energy', 'Haste', 'Warding Aggression'].every((n) => magus.isStudiousSpell(nath, n)), 'Nathaniel 11: as quatro magias estudiosas')
}
// Ficha publicada pelo Criador: o instinto vem como "Giant", sem o "Instinct" do Pathbuilder.
{
    const built = { ...party.brukuthur, specials: party.brukuthur.specials.map((x) => (x === 'Giant Instinct' ? 'Giant' : x)) }
    ok(built.specials.includes('Giant') && !built.specials.includes('Giant Instinct'), 'Ficha do Criador: instinto "Giant"')
    const builtSpec = rage.rageSpec(built)
    eq(JSON.stringify(builtSpec), JSON.stringify(spec), 'A Fúria é a mesma na ficha do Criador e na do Pathbuilder')
    const mods = rage.withRage(NO_MODIFIERS, rage.activeRage({ active: true, titan: true }, builtSpec))
    eq(strikes.planStrike(built, strikes.weaponStrike(built, axe, GEAR.Greataxe), mods, opts()).weapon.flat, axe.damageBonus + 10, 'Ficha do Criador: Greataxe Grande em Fúria soma +10')
    eq(rage.rageSpec({ ...built, specials: built.specials.filter((x) => x !== 'Giant') }).titan, null, 'Sem o instinto Giant não há Titan Mauler')
}
// O instinto e a escolha vêm da ficha do Criador (Player Core 2 pp. 74–75), sem depender do nome do personagem.
{
    const as = (instinct, extra, o = {}) => ({ ...party.brukuthur, name: 'Teste', ...o,
        specials: [...party.brukuthur.specials.filter((x) => x !== 'Giant Instinct'), instinct, ...extra, ...(o.greater ? ['Greater Weapon Specialization'] : [])] })
    const giant = rage.rageSpec(as('Giant', ['Giant Instinct Resistance: Cold']))
    eq(JSON.stringify(giant.resist), JSON.stringify({ bludgeoning: 7, cold: 7 }), 'Giant com frio escolhido resiste a frio, não a fogo')
    ok(giant.titan.damage === 10 && giant.titan.weapons.includes('Greataxe'), 'Todo Giant tem Titan Mauler, com as armas da ficha')
    const dragon = as('Dragon', ['Dragon Instinct: Mirage'])
    eq(rage.rageSpec({ ...dragon, level: 1 }).damage, 4, 'Dragon no 1º: +4')
    eq(rage.rageSpec(dragon).damage, 8, 'Dragon com Weapon Specialization: +8')
    eq(rage.rageSpec(as('Dragon', [], { greater: true })).damage, 16, 'Dragon com a Greater: +16')
    eq(JSON.stringify(rage.rageSpec(dragon).resist), JSON.stringify({ piercing: 7, mental: 7 }), 'Dragon: perfurante e o tipo do sopro')
    eq(rage.rageSpec(as('Fury', [])).damage, 7, 'Fury com Weapon Specialization: +7')
    eq(rage.rageSpec(as('Dragon', [], { class: 'Fighter' })).damage, 2, 'Fora da classe, "Dragon" não é instinto')
    const bear = rage.withRage(NO_MODIFIERS, rage.activeRage({ active: true, titan: true }, rage.rageSpec(as('Animal', ['Animal Instinct: Bear']))))
    const part = (name, agile) => rage.meleeBonusParts(bear, { name, agile })[0].value
    eq([part('Jaws (Bear)', false), part('Claw (Bear)', true), part('Greataxe', false)].join(), '5,2,2', 'Animal: +5 nas mandíbulas, metade na garra ágil, +2 na arma')
}
eq(flatOf(axeStrike, raging(false)), axe.damageBonus + 2, 'Arma Grande guardada: a Fúria volta a +2')
eq(flatOf(axeStrike, raging(), { mode: 'thrown' }), axe.damageBonus, 'Arremessada não é Golpe corpo a corpo: sem Fúria')
const agileSword = { ...axe, name: 'Shortsword', extraDamage: [] }
eq(flatOf(strikes.weaponStrike(party.brukuthur, agileSword, GEAR.Shortsword), raging()), axe.damageBonus + 1, 'Arma ágil leva metade da Fúria (+1)')
eq(flatOf(strikes.weaponStrike(party.brukuthur, { ...axe, name: 'Warhammer' }, GEAR.Warhammer), raging()), axe.damageBonus + 2, 'Outra arma, não a Grande: +2')
eq(flatOf(strikes.weaponStrike(party.ceros, bow, GEAR['Composite Longbow']), raging()), bow.damageBonus, 'Arma à distância não leva Fúria')
// Ficha do Criador: o punho vem de `covil.unarmed` (o motor já calculou); sem ele, o catálogo daqui.
{
    const withCovil = { ...party.ghan, covil: { unarmed: [{ name: 'Fist', attack: 99, damageBonus: 7, die: 'd4' }] } }
    const covilFist = unarmedAttacks(withCovil).find((u) => u.en === 'Fist')
    eq(covilFist.attack, 99, 'Punho do Criador: ataque de covil.unarmed')
    eq(covilFist.damage, '1d4+7', 'Punho do Criador: dano de covil.unarmed')
    eq(unarmedAttacks(party.ghan).find((u) => u.en === 'Fist').attack, fist.attack, 'Sem covil, punho do catálogo')
}
const brukFist = unarmedAttacks(party.brukuthur).find((u) => u.en === 'Fist')
eq(flatOf(strikes.unarmedStrike(party.brukuthur, brukFist), raging()), strikes.unarmedStrike(party.brukuthur, brukFist).damageFlat + 1, 'Punho ágil leva metade da Fúria')
const both = rage.withRage(withSizeEffect(NO_MODIFIERS, SIZE_EFFECTS.enlarge), rage.activeRage({ active: true, titan: true }, spec))
eq(flatOf(axeStrike, both), axe.damageBonus + 10 + 4, 'Fúria (10) e Enlarge (+4 de estado) somam')
const ragePlan = strikes.planStrike(party.brukuthur, axeStrike, raging(), opts())
ok(ragePlan.damageParts.some((p) => p.label === 'Fúria (arma Grande)' && p.value === 10), 'O memorial mostra a parcela da Fúria')
for (let i = 0; i < 100; i++) {
    const r = strikes.rollStrikeDamage(ragePlan, 'cortante')
    ok(r.crit.total >= 2 * r.total, 'O crítico dobra o dano, Fúria inclusa')
}
eq(JSON.stringify(rage.titanConditions({ active: false, titan: true }, spec)), JSON.stringify({ clumsy: 1 }), 'Titan Mauler: Desajeitado 1 mesmo sem Fúria')
eq(JSON.stringify(rage.titanConditions({ active: true, titan: false }, spec)), '{}', 'Arma guardada: sem Desajeitado')
eq(JSON.stringify(rage.titanConditions({ active: true, titan: true }, rage.rageSpec(party.ceros))), '{}', 'Quem não é bárbaro não ganha Desajeitado')
eq(rage.sanitizeRage('lixo'), rage.NO_RAGE, 'Estado da mesa inválido vira "sem Fúria"')
const saved = { active: true, titan: false, since: 5, granted: 14 }
eq(JSON.stringify(rage.sanitizeRage(saved)), JSON.stringify(saved), 'O estado válido sobrevive à releitura')
eq(rage.sanitizeRage({ active: false, since: 5, granted: -3 }).granted, undefined, 'Concessão negativa é descartada')
ok(rage.isRageEmpty(rage.NO_RAGE) && !rage.isRageEmpty({ active: true, titan: true }), 'Estado vazio só é vazio sem nada')
const damageMod = await import('../src/modules/initiative-tracker/damage.ts')
const defenseOf = (resistances) => ({ resistances, weaknesses: {}, immunities: [], current: 100, temp: 0 })
const hit = (type, resistances) => damageMod.computeDamage({ amount: 20, type, outcome: 'none' }, defenseOf(resistances)).final
eq(hit('bludgeoning', rage.withRageResistance({}, spec, false)), 20, 'Sem Fúria, 20 contundente entram inteiros')
eq(hit('bludgeoning', rage.withRageResistance({}, spec, true)), 13, 'Em fúria, 20 contundente − 7 = 13')
eq(hit('fire', rage.withRageResistance({}, spec, true)), 13, 'Em fúria, 20 de fogo − 7 = 13')
eq(hit('cold', rage.withRageResistance({}, spec, true)), 20, 'Em fúria, frio não é resistido (a escolha foi fogo)')
eq(JSON.stringify(rage.withRageResistance({}, spec, false)), '{}', 'Fúria desligada: sem resistência')
eq(JSON.stringify(rage.withRageResistance({}, spec, true)), JSON.stringify({ bludgeoning: 7, fire: 7 }), 'Fúria ligada: resiste a contundente e fogo 7')
eq(rage.withRageResistance({ fire: 10, cold: 5 }, spec, true).fire, 10, 'Resistência maior da ficha vence a da Fúria (não soma)')
eq(rage.withRageResistance({ fire: 3 }, spec, true).fire, 7, 'Resistência menor da ficha cede à da Fúria')
const t0 = 1_000_000
ok(rage.rageGivesTempHp({ active: false, titan: true }, t0), 'Primeira Fúria dá PV temporários')
ok(!rage.rageGivesTempHp({ active: false, titan: true, endedAt: t0 - 10_000 }, t0), 'Fúria 10 s depois da outra: sem PV temporários')
ok(rage.rageGivesTempHp({ active: false, titan: true, endedAt: t0 - 61_000 }, t0), 'Fúria 61 s depois: dá de novo')

// ── 4. A rolagem que vai à mesa ─────────────────────────────────────────────
const who = rolls.rollerIdentity(party.ghan)
eq(who.by, 'Ghan Buri', 'nome da mesa')
for (let i = 0; i < 200; i++) {
    const fort = checks.saveCheck(party.ghan, 'fortitude', NO_MODIFIERS)
    const r = rolls.checkRoll(who, 'Fortitude', fort.parts, i % 2 ? fort.mythicDelta : null)
    const mod = r.check.parts.reduce((s, p) => s + p.value, 0)
    eq(r.check.mod, mod, 'o memorial soma o modificador')
    eq(r.check.mod, i % 2 ? 25 : 21, 'Fortitude do Ghan Buri na rolagem (normal/mítico)')
    ok(r.check.d20 >= 1 && r.check.d20 <= 20, 'd20 em 1..20')
    ok(table.sanitizeTableRoll(r) !== null, 'o cliente aceita a própria rolagem')
    ok(server.sanitizeRoll(r) !== null, 'o servidor aceita a rolagem do cliente')
    const s = rolls.strikeRoll(who, ghanStrike, strikes.planStrike(party.ghan, ghanStrike, NO_MODIFIERS, opts()), null)
    ok(server.sanitizeRoll(s) !== null && table.sanitizeTableRoll(s) !== null, 'Golpe passa nas duas validações')
}
{
    const strike = rolls.strikeRoll(who, ghanStrike, strikes.planStrike(party.ghan, ghanStrike, NO_MODIFIERS, opts()), null)
    const combatId = crypto.randomUUID()
    for (const sanitize of [table.sanitizeTableRoll, server.sanitizeRoll]) {
        const target = ids => sanitize({ ...strike, targeting: { combatId, ids } })
        eq(target(['a'])?.targeting?.ids[0], 'a', 'golpe preserva alvo')
        for (const ids of [[], ['a', 'b'], [''], [1], ['a', 'a']]) ok(!target(ids), 'golpe recusa alvos inválidos')
        const area = { ...strike, check: undefined, damage: { ...strike.damage, basic: true } }
        ok(sanitize({ ...area, targeting: { combatId, ids: ['a', 'b'] } })?.targeting?.ids.length === 2, 'área preserva alvos')
        const basic = sanitize({ ...area, damage: { ...area.damage, parts: area.damage.parts.slice(0, 1) },
            targeting: { combatId, ids: ['a'], save: 'reflex', dc: 30, damageType: 'fire' } })
        eq(basic.targeting.save, 'reflex', 'salvaguarda estruturada')
        const jumps = sanitize({ ...area, targeting: { combatId, ids: ['b', 'a'], save: 'reflex', dc: 30, chain: true } })
        eq(jumps.targeting.chain, true, 'cadeia preservada')
        eq(jumps.targeting.ids.join(), 'b,a', 'ordem dos saltos preservada')
        eq(basic.targeting.chain, undefined, 'área comum não é cadeia')
        eq(basic.targeting.dc, 30, 'CD da ficha')
        eq(basic.targeting.damageType, 'fire', 'tipo de dano da área')
        ok(!sanitize({ ...area, targeting: { combatId, ids: ['a', 'a'] } }), 'área recusa duplicata')
        eq(sanitize({ ...area, targeting: { combatId, ids: ['a'], save: 'reflex', dc: 30, review: true } }).targeting.review, true, 'o mestre decide por alvo')
        eq(basic.targeting.review, undefined, 'área comum não pede decisão por alvo')
        const { basic: _basic, ...plain } = area.damage
        const heal = (h, extra = {}) => sanitize({ ...area, damage: plain, ...extra, targeting: { combatId, ids: ['a', 'b'], save: 'fortitude', dc: 20, heal: h } })
        eq(JSON.stringify(heal({ heal: 20, damage: 4, type: 'vitality', x: 1 })?.targeting.heal), '{"heal":20,"damage":4,"type":"vitality"}', 'cura por alvo')
        eq(heal({ heal: 20, damage: 4 })?.targeting.dc, 20, 'CD do ramo de dano')
        ok(!heal({ heal: -1, damage: 4 }) && !heal({ heal: 1.5, damage: 4 }), 'cura inválida cai')
        ok(!heal({ heal: 20, damage: 4 }, { damage: { ...plain, basic: true } }), 'cura não é salvaguarda básica')
        const covered = c => sanitize({ ...strike, targeting: { combatId, ids: ['a'], covers: c } })?.targeting?.covers
        eq(covered([2])?.[0], 2, 'cobertura do alvo')
        ok(!covered([3]) && !covered([0]) && !covered([2, 2]) && !covered('2'), 'cobertura inválida ou nula cai')
        const exposed = g => sanitize({ ...strike, targeting: { combatId, ids: ['a'], offGuard: g } })?.targeting?.offGuard
        eq(exposed([true])?.[0], true, 'alvo desprevenido contra este ataque')
        ok(!exposed([false]) && !exposed([1]) && !exposed([true, true]) && !exposed(true), 'desprevenido inválido ou nulo cai')
        ok(!sanitize({ ...area, targeting: { combatId, ids: ['a', 'b'], save: 'reflex', dc: 20, offGuard: [true, true] } })?.targeting?.offGuard, 'desprevenido só vale em ataque')
        const typed = sanitize({ ...strike, targeting: { combatId, ids: ['a'], types: strike.damage.parts.map((_, i) => i ? '' : 'slashing') } })
        eq(typed.targeting.types[0], 'slashing', 'tipo por parcela')
        ok(!sanitize({ ...strike, targeting: { combatId, ids: ['a'], types: ['Cortante'] } })?.targeting?.types, 'tipo traduzido não vale')
        const ray = { check: strike.check, damage: strike.damage }
        const bolt = { ...strike, check: undefined, damage: undefined, rays: [ray, ray, ray] }
        eq(sanitize({ ...bolt, targeting: { combatId, ids: ['a', 'b', 'c'], shots: ['a', 'b', 'c'] } })?.targeting?.shots?.[2], 'c', 'raio por alvo')
        eq(sanitize({ ...bolt, targeting: { combatId, ids: ['a', 'b'], shots: ['a', 'a', 'b'] } })?.targeting?.shots?.[1], 'a', 'raios repetidos no mesmo alvo')
        ok(!sanitize({ ...bolt, targeting: { combatId, ids: ['a', 'b', 'c'] } }), 'raios sem índice')
        ok(!sanitize({ ...bolt, targeting: { combatId, ids: ['a', 'b'], shots: ['a', 'b'] } }), 'raios a menos')
        ok(!sanitize({ ...bolt, targeting: { combatId, ids: ['a', 'b', 'c'], shots: ['a', 'b', 'd'] } }), 'raio fora da lista')
        ok(!sanitize({ ...bolt, targeting: { combatId, ids: ['a', 'b', 'c'], shots: ['a', 'b', 'b'] } }), 'alvo sem raio')
        const part = strike.damage.parts[0]
        const shards = { ...strike, check: undefined, damage: { parts: [part, part, part], total: 3 * part.total } }
        eq(sanitize({ ...shards, targeting: { combatId, ids: ['a', 'b'], shots: ['a', 'b', 'a'] } })?.targeting?.shots?.[2], 'a', 'projéteis por alvo')
        ok(!sanitize({ ...shards, targeting: { combatId, ids: ['a', 'b'], shots: ['a', 'b'] } }), 'projétil sem alvo')
        ok(!sanitize({ ...shards, damage: { ...shards.damage, basic: true }, targeting: { combatId, ids: ['a', 'b'], shots: ['a', 'b', 'a'] } }), 'projétil não tem salvaguarda')
        ok(!sanitize({ ...strike, targeting: { combatId, ids: ['a'], shots: ['a'] } }), 'projétil não tem ataque')
    }
}
{
    const comp = (types, kind = 'damage', persistent = false) => ({ id: 0, kind, types, persistent, value: { count: 1, faces: 6, flat: 0 } })
    const t = rolls.partTypes([comp(['fire']), comp(['slashing', 'piercing']), comp(['fire'], 'damage', true), comp(['extra'])], 'fire')
    eq(JSON.stringify(t), JSON.stringify(['fire', '', 'fire', 'fire']), 'tipo por parcela, duplo vira vazio, extra herda')
    eq(rolls.partTypes([comp(['Fogo'])])[0], '', 'tipo traduzido não vira canônico')
    const many = Array.from({ length: 10 }, (_, i) => comp([i % 2 ? 'fire' : 'cold']))
    eq(rolls.partTypes(many).length, 8, 'junção de parcelas acompanha fitParts')
    eq(rolls.partTypes(many)[7], '', 'parcela juntada de tipos diferentes')
    // Golpe: arma + runa de fogo + Ataque Furtivo (precisão herda o tipo da arma) + persistente.
    const st = rolls.strikePartTypes('slashing', [{ type: 'fire', precision: false, persistent: false },
        { type: 'precision', precision: true, persistent: false }, { type: 'bleed', precision: false, persistent: true }])
    eq(JSON.stringify(st), JSON.stringify(['slashing', 'fire', 'slashing', 'bleed']), 'tipos do Golpe por parcela')
    eq(rolls.strikePartTypes(undefined, [{ type: 'fire', precision: true, persistent: false }])[1], '', 'precisão de arma de tipo desconhecido')
}
// Teste não tem piso: d20 com penalidade grande pode dar negativo.
const neg = rolls.checkRoll(who, 'X', [{ label: 'Penalidade', value: -30, kind: 'other' }], null)
ok(neg.check.total < 0, 'teste com −30 não é cortado em 0')
eq(table.basicSaveLine(25), 'Falha 25 · Sucesso 12 · Falha crítica 50 · Sucesso crítico 0', 'salvaguarda básica: ½ arredondado para baixo')

// ── 5. Validação: o que não confere não vai à mesa ──────────────────────────
const good = rolls.checkRoll(who, 'Fortitude', checks.saveCheck(party.ghan, 'fortitude', NO_MODIFIERS).parts, null)
const bad = [
    ['total que não fecha', { ...good, check: { ...good.check, total: good.check.total + 1 } }],
    ['d20 = 21', { ...good, check: { ...good.check, d20: 21, total: 21 + good.check.mod } }],
    ['dado de 7 faces', { ...good, free: { label: '', dice: [{ faces: 7, value: 3 }], flat: 0, total: 3 } }],
    ['121 dados', { ...good, free: { label: '', dice: Array(121).fill({ faces: 6, value: 1 }), flat: 0, total: 121 } }],
    ['cor que não é hex', { ...good, color: 'red' }],
    ['id com maiúscula', { ...good, id: 'ABC' }],
    ['sem nada rolado', { ...good, check: undefined }],
]
for (const [why, roll] of bad) {
    ok(table.sanitizeTableRoll(roll) === null, `cliente recusa: ${why}`)
    ok(server.sanitizeRoll(roll) === null, `servidor recusa: ${why}`)
}

// ── 6. Estatística do motor ─────────────────────────────────────────────────
const expr = dice.parseDiceExpr('2d8+1d6+4')
eq(dice.exprText(expr), '2d8+1d6+4', 'parse ida e volta')
eq(dice.parseDiceExpr('2d6 3'), null, 'fórmula com termo sem sinal é recusada')
const N = 20000
let total = 0
for (let i = 0; i < N; i++) {
    const r = dice.rollGroups(expr.groups, expr.flat)
    ok(r.dice.every((d) => Number.isInteger(d.value) && d.value >= 1 && d.value <= d.faces), 'dado dentro de 1..faces')
    total += r.total
}
const mean = total / N
ok(Math.abs(mean - dice.exprAverage(expr)) < 0.15, `média de 2d8+1d6+4 = ${mean.toFixed(3)} (esperado 16,5)`)


// ── Magus: Arcane Cascade, Spellstrike, Summon Mythic Power, Divert Destiny ──
const nat = party.nathaniel
ok(magus.hasArcaneCascade(nat) && magus.hasSpellstrike(nat), 'Nathaniel tem Arcane Cascade e Spellstrike')
ok(magus.hasSummonMythicPower(nat) && magus.hasDivertDestiny(nat), 'Nathaniel tem Summon Mythic Power e Divert Destiny')
for (const who of ['brukuthur', 'ceros', 'eldarion', 'ghan', 'thalos']) ok(!magus.hasArcaneCascade(party[who]) && !magus.hasSpellstrike(party[who]), `${who} não é Magus: sem postura nem Spellstrike`)
eq(magus.cascadeDamage(nat), 2, 'Weapon Specialization: a postura dá +2')
eq(magus.cascadeDamage({ ...nat, specials: [...nat.specials, 'Greater Weapon Specialization'] }), 3, 'Greater Weapon Specialization: +3')
eq(magus.cascadeDamage({ ...nat, specials: nat.specials.filter((x) => x !== 'Weapon Specialization') }), 1, 'Sem especialização: +1')
const on = { ...magus.NO_MAGUS, cascade: true, cascadeType: 'fire' }
const cascadeMods = magus.withCascade(NO_MODIFIERS, magus.activeCascade(on, nat))
ok(magus.activeCascade(magus.NO_MAGUS, nat) === null, 'Fora da postura não há efeito')
ok(magus.activeCascade(on, party.ceros) === null, 'Quem não tem Arcane Cascade não ganha a postura')
const sword = nat.weapons[0]
GEAR.Longsword = { kind: 'weapon', traits: ['Versatile P'], weaponType: 'melee' }
const swordStrike = strikes.weaponStrike(nat, sword, GEAR.Longsword)
const cascadePlan = strikes.planStrike(nat, swordStrike, cascadeMods, opts())
const cascadeExtra = cascadePlan.extras.find((e) => e.key === 'arcane-cascade')
ok(cascadeExtra && cascadeExtra.expr.flat === 2 && cascadeExtra.type === 'fire', 'Golpe corpo a corpo ganha +2 de fogo da postura')
eq(strikes.planStrike(nat, swordStrike, NO_MODIFIERS, opts()).extras.some((e) => e.key === 'arcane-cascade'), false, 'Sem a postura não há parcela extra')
eq(strikes.planStrike(nat, swordStrike, cascadeMods, opts({ mode: 'thrown' })).extras.some((e) => e.key === 'arcane-cascade'), false, 'Arremesso não leva a postura')
const cascadeRoll = strikes.rollStrikeDamage(cascadePlan, 'cortante')
ok(cascadeRoll.parts.some((p) => p.rolled.total === 2 && /fogo/.test(p.label)), 'A parcela da postura rola 2 e diz o tipo')
eq(magus.sanitizeMagus('lixo'), magus.NO_MAGUS, 'Estado da mesa inválido vira "sem nada"')
eq(magus.sanitizeMagus({ cascade: true, cascadeType: 'lixo' }).cascadeType, 'force', 'Tipo desconhecido volta a força')
ok(magus.isMagusEmpty(magus.NO_MAGUS) && !magus.isMagusEmpty({ ...magus.NO_MAGUS, spent: true }), 'Estado vazio só sem nada gravado')
eq(magus.divertDestinyHp(10, 100), 20, 'Divert Destiny: 10 + nível')
eq(magus.divertDestinyHp(10, 15), 15, 'Divert Destiny nunca passa do PV máximo')


// ── Spellstrike dentro do Golpe ──────────────────────────────────────────────
// O Pathbuilder manda as magias do dia em `prepared`; o app lê `spells` (parseCharacterJson copia).
const natN = normalizeSpellCasters(nat)
const ssOpts = spellstrike.spellstrikeOptions(natN, () => 0, 3)
ok(ssOpts.length > 0 && spellstrike.magusCaster(natN) !== null, 'Nathaniel tem opções de Spellstrike')
ok(ssOpts.some((o) => o.name === 'Ignition' && o.kind === 'cantrip' && o.slot === null && o.rank === 5 && o.caster === 'Magus'), 'Truque entra no rank da metade do nível e sem slot')
const banish = ssOpts.find((o) => o.name === 'Banishment')
ok(banish && banish.kind === 'prepared' && banish.slot.total === 1 && banish.left === 1 && banish.rank === 5, 'Magia preparada: 1 slot do próprio rank')
eq(spellstrike.spellstrikeOptions(natN, (k) => (k === banish.slot.key ? 1 : 0)).find((o) => o.name === 'Banishment').left, 0, 'Slot gasto zera o que resta')
// O Spellstrike aceita magia de QUALQUER bloco: arquétipo, inata e Mythic Magic.
const bolt1 = ssOpts.find((o) => o.name === 'Blazing Bolt')
ok(bolt1 && bolt1.kind === 'mythic' && bolt1.slot === null && bolt1.rank === 5 && bolt1.caster === 'Mythic Magic', 'Blazing Bolt (Mythic Magic) entra, em rank 5')
eq(bolt1.left, 3, 'Mythic Magic: o que resta são os Pontos Míticos')
eq(spellstrike.spellstrikeOptions(natN, () => 0, 0).find((o) => o.name === 'Blazing Bolt').left, 0, 'Sem Ponto Mítico a opção fica indisponível')
ok(ssOpts.some((o) => o.name === 'Live Wire' && o.caster === 'Archetype Wizard'), 'Magia do arquétipo de Mago entra')
ok(ssOpts.some((o) => o.name === 'Cave Fangs' && o.kind === 'prepared'), 'Magia preparada do arquétipo gasta o próprio slot')
ok(new Set(ssOpts.map((o) => o.id)).size === ssOpts.length, 'Os ids das opções são únicos')
ok(!spellstrike.spellstrikeOptions(party.ceros, () => 0).some((o) => o.caster === 'Magus'), 'Quem não tem o bloco Magus não ganha magia dele')
ok(!hasSpellstrikeFn(party.ceros), 'Sem a característica Spellstrike a seção nem aparece (a trava é a ficha)')
eq(spellstrike.spellstrikeIssue({ name: 'Fireball', actions: '2', traits: ['fire'], defense: 'basic Reflex', description: 'x' }), null, 'Magia de salvaguarda de 2 ações serve')
ok(spellstrike.spellstrikeIssue({ name: 'Fireball', actions: '3', traits: [], defense: 'Reflex', description: 'x' }) !== null, 'Magia de 3 ações não serve')
ok(spellstrike.spellstrikeIssue({ name: 'Shield', actions: '1', traits: [], description: 'x' }) !== null, 'Magia sem ataque nem salvaguarda não serve')
eq(spellstrike.spellstrikeIssue({ name: 'Ray', actions: '2', traits: ['attack'], description: 'x' }), null, 'Magia de ataque de 2 ações serve')
// A rolagem combinada: parcela da magia soma ao total e, no crítico, dobra só se a magia é de ataque.
const comp = { id: 1, kind: 'damage', formula: '', types: ['fire'], persistent: false, count: 0, faces: 0, flat: 7, nth: 0, occurrences: 1, value: { count: 0, faces: 0, flat: 7 }, changed: false, uncertain: false }
const ssWho = rolls.rollerIdentity(nat)
const strikeOnly = rolls.strikeRoll(ssWho, swordStrike, cascadePlan, null)
const viaAttack = rolls.spellstrikeRoll(ssWho, swordStrike, cascadePlan, null, undefined, { name: 'Ignition', components: [comp], usesAttack: true })
ok(viaAttack.damage.parts.length === strikeOnly.damage.parts.length + 1, 'A rolagem combinada traz a parcela da magia')
ok(viaAttack.damage.total - 7 >= 1 && viaAttack.damage.crit.total >= 2 * 7, 'Magia de ataque: o crítico dobra a parte da magia')
const viaSave = rolls.spellstrikeRoll(ssWho, swordStrike, cascadePlan, null, undefined, { name: 'Ignition', components: [comp], usesAttack: false })
ok(viaSave.damage.crit.total - viaSave.damage.total >= 0 && /magia 7/.test(viaSave.damage.crit.note), 'Magia de salvaguarda entra no crítico sem dobrar')
ok(table.sanitizeTableRoll(viaAttack) !== null, 'A rolagem combinada passa no sanitizador do feed')


// ── Patrulheiro: Hunt Prey, Gravity Weapon, Hunter's Aim ─────────────────────
const cer = party.ceros
ok(ranger.hasHuntPrey(cer) && ranger.hasGravityWeapon(cer) && ranger.hasPrecisionEdge(cer) && ranger.hasHuntersAim(cer), 'Ceros tem Hunt Prey, Gravity Weapon, Precision e Hunter\'s Aim')
for (const who of ['brukuthur', 'eldarion', 'ghan', 'nathaniel', 'thalos']) ok(!ranger.hasRangerFeatures(party[who]), `${who} não é patrulheiro: sem a faixa`)
eq(ranger.gravityBonus(3), 6, 'Gravity Weapon: 2 × 3 dados')
const preyOn = ranger.withRanger(NO_MODIFIERS, ranger.activeRanger({ prey: true, gravity: false }, cer))
const gravOn = ranger.withRanger(NO_MODIFIERS, ranger.activeRanger({ prey: false, gravity: true }, cer))
ok(ranger.activeRanger(ranger.NO_RANGER, cer) === null, 'Sem presa nem gravidade não há efeito')
ok(ranger.activeRanger({ prey: true, gravity: true }, party.eldarion) === null, 'Quem não tem as características não ganha o efeito')
const cerBow = strikes.weaponStrike(cer, cer.weapons[0], GEAR['Composite Longbow'])
const precisionOn = (mods, o = {}) => strikes.planStrike(cer, cerBow, mods, opts(o)).extras.some((e) => e.precision)
eq(precisionOn(NO_MODIFIERS), false, 'Sem presa a precisão vem desligada')
eq(precisionOn(preyOn), true, 'Presa marcada: a precisão do Hunter\'s Edge vem ligada')
eq(precisionOn(preyOn, { extrasOn: { [cerBow.extras.find((e) => e.precision).key]: false } }), false, 'A escolha do jogador vence a presa')
const dmgFlat = (mods, o = {}) => strikes.planStrike(cer, cerBow, mods, opts(o)).weapon.flat
eq(dmgFlat(gravOn), dmgFlat(NO_MODIFIERS) + ranger.gravityBonus(cerBow.weaponDice.count), 'Gravity Weapon soma 2 × dados no primeiro Golpe')
eq(dmgFlat(gravOn, { extrasOn: { [ranger.FIRST_STRIKE_KEY]: false } }), dmgFlat(NO_MODIFIERS), 'Desligar o "primeiro da rodada" tira o bônus')
const ceFist = unarmedAttacks(cer)[0]
eq(strikes.planStrike(cer, strikes.unarmedStrike(cer, ceFist), gravOn, opts()).weapon.flat, strikes.unarmedStrike(cer, ceFist).damageFlat, 'Desarmado não leva Gravity Weapon (é Golpe com arma)')
const atk = (o = {}) => strikes.planStrike(cer, cerBow, NO_MODIFIERS, opts(o)).attackTotal
eq(atk({ extrasOn: { [ranger.HUNTERS_AIM_KEY]: true } }), atk() + 2, "Hunter's Aim: +2 no ataque à distância")
const swordCe = strikes.weaponStrike(cer, cer.weapons[1], { kind: 'weapon', traits: ['Agile'], weaponType: 'melee' })
eq(strikes.planStrike(cer, swordCe, NO_MODIFIERS, opts({ extrasOn: { [ranger.HUNTERS_AIM_KEY]: true } })).attackTotal, strikes.planStrike(cer, swordCe, NO_MODIFIERS, opts()).attackTotal, "Hunter's Aim não vale corpo a corpo")
// O "Usar" do Hunter's Aim na aba Talentos: 2 ações da AON, abre o Golpe com o chip ligado, só no arco.
const aimRoute = strikeRoutes.strikeRouteOf("Hunter's Aim", { actions: 'Two Actions' })
eq(aimRoute?.time.n, 2, "Hunter's Aim: o botão mostra 2 ações")
eq(aimRoute?.preset, ranger.HUNTERS_AIM_KEY, "Hunter's Aim: o Golpe abre com o chip ligado")
ok(aimRoute.applies(cer, cerBow) && !aimRoute.applies(cer, swordCe) && !aimRoute.applies(cer, strikes.unarmedStrike(cer, ceFist)), "Hunter's Aim: só o arco entra na escolha do Golpe")
eq(strikeRoutes.strikeRouteOf('Flurry of Blows', { actions: '' })?.time.n, 1, 'Flurry sem custo no pacote: 1 ação (conferido na AON)')
// ── Talentos que mudam o Golpe: Deadly Aim, Vicious Swing, finalizador, Runic Impression ──
{
  const sf = await import('../src/modules/character-viewer/strikeFeats.ts')
  const same = (got, want, msg) => eq(JSON.stringify(got), JSON.stringify(want), msg)
  const feat = (n) => [n, null, 'Class Feat', 1]
  const plan = (b, s, keys, o = {}) => strikes.planStrike(b, s, NO_MODIFIERS, opts({ extrasOn: Object.fromEntries(keys.map((k) => [k, true])), ...o }))
  const lvl = (b, level, ...feats) => ({ ...b, level, feats: [...(b.feats ?? []).filter((f) => !feats.includes(f[0])), ...feats.map(feat)] })

  const archer = lvl(cer, 11, 'Deadly Aim')
  const [off, on] = [plan(archer, cerBow, []), plan(archer, cerBow, [sf.DEADLY_AIM_KEY])]
  same([on.attackTotal - off.attackTotal, on.weapon.flat - off.weapon.flat], [-2, 6], 'Deadly Aim no 11º: −2 no ataque e +6 no dano')
  same([8, 10, 11, 14, 15, 20].map(sf.deadlyAimBonus), [4, 4, 6, 6, 8, 8], 'Deadly Aim: +4, +6 no 11º, +8 no 15º')
  same(plan(archer, swordCe, [sf.DEADLY_AIM_KEY]).attackTotal, plan(archer, swordCe, []).attackTotal, 'Deadly Aim não vale corpo a corpo')
  same(plan({ ...archer, feats: [] }, cerBow, [sf.DEADLY_AIM_KEY]).attackTotal, off.attackTotal, 'Deadly Aim só com o talento')
  const brutal = lvl(archer, 11, 'Fearsome Brute')
  const both = (frightened) => plan(brutal, cerBow, [sf.DEADLY_AIM_KEY], { frightened }).weapon.flat - off.weapon.flat
  same([both(1), both(4)], [6, Math.max(6, plan(brutal, cerBow, [], { frightened: 4 }).weapon.flat - off.weapon.flat)], 'Deadly Aim e Fearsome Brute são circunstância: vale o maior')
  const aim = strikeRoutes.strikeRouteOf('Deadly Aim', { actions: 'Single Action' })
  ok(aim?.time.n === 1 && aim.preset === sf.DEADLY_AIM_KEY && aim.applies(archer, cerBow) && !aim.applies(archer, swordCe), 'Deadly Aim: "Usar" abre o Golpe do arco com ele ligado')

  const swinger = (level) => lvl(party.ghan, level, 'Vicious Swing')
  const dice = (level, keys, o) => plan(swinger(level), ghanStrike, keys, o).weapon.groups[0].count - ghanStrike.weaponDice.count
  same([9, 10, 17, 18].map((l) => dice(l, [sf.VICIOUS_SWING_KEY])), [1, 2, 2, 3], 'Vicious Swing: +1 dado, +2 no 10º, +3 no 18º')
  same([dice(10, []), dice(10, [sf.VICIOUS_SWING_KEY], { mode: 'thrown' })], [0, 0], 'Vicious Swing: desligado ou arremessando não soma')
  same(plan(swinger(10), ghanStrike, [sf.VICIOUS_SWING_KEY]).baseDice, ghanStrike.weaponDice.count, 'Dado de habilidade não conta como dado da arma (pg. 406)')
  same(strikeRoutes.strikeRouteOf('Vicious Swing', { actions: 'Two Actions' })?.time.n, 2, 'Vicious Swing: 2 ações, cobradas no Golpe')

  const sneaky = lvl({ ...cer, specials: [] }, 11, 'Finishing Precision')
  const blade = { ...swordCe, extras: strikes.parseExtraDamage(['3d6 precision', '1 precision']) }
  const texts = (b, s, keys) => plan(b, s, keys).extras.map((e) => e.text)
  same(sf.finisherDice(sneaky, blade, { mode: 'auto' }), 1, 'Finalizador do arquétipo: 1d6')
  same(texts(sneaky, blade, ['1 precision#1']), ['1 precision'], 'Golpe comum: o fixo do Precise Strike')
  same(texts(sneaky, blade, ['1 precision#1', sf.FINISHER_KEY]), ['1d6 precision'], 'Finalizador: os dados no lugar do fixo')
  same(texts(sneaky, blade, ['3d6 precision#0', sf.FINISHER_KEY]), ['3d6 precision', '1d6 precision'], 'Finalizador soma com o Ataque Furtivo')
  same([sf.finisherDice(sneaky, { ...cerBow, extras: blade.extras }, { mode: 'auto' }), sf.finisherDice({ ...sneaky, feats: [] }, blade, { mode: 'auto' })], [0, 0], 'Finalizador: só corpo a corpo e só com a característica')

  const runic = (level) => ({ ...nat, level, focus: { arcane: { int: { focusSpells: ['Runic Impression'], focusCantrips: [] } } } })
  const flaming = plan(runic(11), swordStrike, [sf.impressionKey('Flaming')])
  same([flaming.extras.some((e) => e.text === '1d6 fire'), flaming.critEffects.some((c) => c.key === 'rune:flaming')], [true, true], 'Runic Impression: 1d6 e o crítico da runa')
  same([sf.impressionOn(runic(14), swordStrike, { [sf.impressionKey('Frost')]: true }).name, sf.impressionOn(runic(15), swordStrike, { [sf.impressionKey('Frost')]: true }).name], ['Frost', 'Greater Frost'], 'Runic Impression: Greater no 8º rank')
  same(sf.impressionRunes({ ...runic(11), focus: {} }, swordStrike), [], 'Runic Impression só com a magia')

  {
    const mira = load('miranda7')
    const w = mira.weapons[0]
    const s = strikes.weaponStrike(mira, w, { kind: 'weapon', name: w.name, traits: ['Agile', 'Finesse'], weaponType: 'melee', group: 'Knife' })
    const crit = (keys) => plan(mira, s, keys).attackTotal
    same(crit(['stratagem', 'known-weaknesses-crit']) - crit(['stratagem']), 1, 'Known Weaknesses crítico: +1 no ataque do estratagema')
    same(crit(['known-weaknesses-crit']), crit([]), 'Known Weaknesses: sem estratagema não soma')
  }
}
eq(ranger.sanitizeRanger('lixo'), ranger.NO_RANGER, 'Estado inválido vira "sem nada"')
ok(ranger.isRangerEmpty(ranger.NO_RANGER) && !ranger.isRangerEmpty({ prey: true, gravity: false }), 'Estado vazio só sem nada gravado')


// ── Ladino: Poison Weapon e Debilitating Strike ──────────────────────────────
const eld = party.eldarion
ok(rogue.hasPoisonWeapon(eld) && rogue.hasDebilitatingStrike(eld), 'Eldarion tem Poison Weapon e Debilitating Strike')
ok(!rogue.hasPoisonWeapon(party.ghan) && !rogue.hasPoisonWeapon(nat), 'Quem não tem o talento não ganha a faixa do Ladino')
const T = (traits) => ({ name: 'x', level: 1, traits, subcategory: null, consumable: true, healing: null })
ok(rogue.isApplicablePoison(T(['Consumable', 'Contact', 'Poison'])), 'Veneno de contato serve')
ok(rogue.isApplicablePoison(T(['Consumable', 'Injury', 'Poison'])), 'Veneno de injeção serve')
ok(!rogue.isApplicablePoison(T(['Consumable', 'Inhaled', 'Poison'])), 'Veneno inalado não serve (Breath of the Mantis God)')
ok(!rogue.isApplicablePoison(T(['Consumable', 'Contact'])), 'Contato sem ser veneno não serve')
ok(!rogue.isApplicablePoison(null), 'Item sem entrada no AON não serve')
eq(rogue.poisonNote('Fearweed', { dc: 30, save: 'fortitude' }), 'veneno: Fearweed (CD 30 Fortitude)', 'Nota do veneno com CD e salvaguarda')
eq(rogue.poisonNote('Fearweed', null), 'veneno: Fearweed', 'Nota do veneno sem dados da AON')
eq(rogue.sanitizeRogue('lixo'), rogue.NO_ROGUE, 'Estado inválido vira arma limpa')
eq(JSON.stringify(rogue.sanitizeRogue({ poison: 'Fearweed' })), JSON.stringify({ poison: 'Fearweed', simpleUsed: 0 }), 'Estado antigo (só o nome) ganha as doses zeradas')
eq(rogue.sanitizeRogue({ poison: 'Fearweed' }).poison, 'Fearweed', 'O veneno gravado sobrevive à releitura')
ok(rogue.isRogueEmpty(rogue.NO_ROGUE) && !rogue.isRogueEmpty({ poison: 'x' }), 'Estado vazio só sem veneno')
// A anotação da rolagem passa pelos DOIS sanitizadores, com o mesmo teto.
const noted = { ...strikeOnly, note: 'veneno: Fearweed (CD 30 Fortitude) · Debilitating Strike: Enfraquecido 1 até o fim do próximo turno' }
eq(table.sanitizeTableRoll(noted)?.note, noted.note, 'cliente mantém a anotação')
eq(server.sanitizeRoll(noted)?.note, noted.note, 'servidor mantém a anotação')
eq(table.sanitizeTableRoll({ ...strikeOnly, note: 'a'.repeat(400) })?.note.length, 300, 'cliente corta a anotação em 300')
eq(server.sanitizeRoll({ ...strikeOnly, note: 'a'.repeat(400) })?.note.length, 300, 'servidor corta a anotação em 300')
// Spellstrike com muitas parcelas continua dentro do teto de 8 do feed.
const manyComps = Array.from({ length: 9 }, (_, i) => ({ ...comp, id: i + 1 }))
const crowded = rolls.spellstrikeRoll(ssWho, swordStrike, cascadePlan, null, undefined, { name: 'Ignition', components: manyComps, usesAttack: true })
ok(crowded.damage.parts.length <= 8, 'Muitas parcelas de magia viram uma só, dentro do teto do feed')
ok(table.sanitizeTableRoll(crowded) !== null && server.sanitizeRoll(crowded) !== null, 'A rolagem cheia ainda passa nos dois sanitizadores')

// ── Dados extras digitados no diálogo ────────────────────────────────────────
{
  const { parseExtraDice } = await import('../src/dice/extraDice.ts')
  const two = parseExtraDice('2d6 + 1d6+1d4')
  ok(two.ok && two.expr.groups.length === 2 && two.expr.groups[0].count === 3, 'Dados extras: mesmo tamanho junta (2d6+1d6 = 3d6)')
  ok(parseExtraDice('').ok && parseExtraDice('').expr === null, 'Campo vazio = sem dados extras')
  ok(!parseExtraDice('1d7').ok, 'd7 não existe na mesa: recusado no campo, não no servidor')
  ok(!parseExtraDice('2d6+3').ok, 'O fixo vai no ajuste, não aqui')
  ok(!parseExtraDice('21d6').ok, 'Mais de 20 dados é digitação errada')
  ok(!parseExtraDice('dois d6').ok, 'Texto solto é recusado')
  const extraPlan = strikes.planStrike(nat, swordStrike, cascadeMods, { ...opts(), extraDice: two.expr })
  const custom = extraPlan.extras.find((e) => e.key === strikes.CUSTOM_DICE_KEY)
  ok(custom && custom.label === '3d6+1d4 extra', 'O Golpe ganha a parcela "3d6+1d4 extra"')
  const extraRoll = rolls.strikeRoll(ssWho, swordStrike, extraPlan, null)
  const part = extraRoll.damage.parts.find((p) => p.label === '3d6+1d4 extra')
  ok(part && part.dice.length === 4 && part.total === part.dice.reduce((n, d) => n + d.value, 0), 'Os dados extras são rolados como parcela própria')
  ok(extraRoll.damage.crit.total >= 2 * extraRoll.damage.total, 'E dobram no crítico junto com o resto')
  ok(table.sanitizeTableRoll(extraRoll) !== null && server.sanitizeRoll(extraRoll) !== null, 'Golpe com dados extras passa nos dois sanitizadores')
  // Teto de 8 parcelas: o feed recusaria a rolagem inteira.
  const many = { groups: [4, 6, 8, 10, 12, 20, 100].map((faces) => ({ count: 1, faces })), flat: 0 }
  const lots = strikes.planStrike(nat, swordStrike, cascadeMods, { ...opts(), extraDice: many })
  lots.extras.push(...Array.from({ length: 8 }, (_, i) => ({ ...custom, key: `x${i}`, label: `x${i}` })))
  const packed = rolls.strikeRoll(ssWho, swordStrike, lots, null)
  ok(packed.damage.parts.length <= 8 && packed.damage.total === Math.max(1, packed.damage.parts.filter((p) => !p.persistent).reduce((n, p) => n + p.total, 0)), 'Parcelas demais são juntadas sem mudar o total')
  ok(table.sanitizeTableRoll(packed) !== null && server.sanitizeRoll(packed) !== null, 'E a rolagem juntada passa nos dois sanitizadores')
  const spellExtra = rolls.extraSpellComponents('damage', two.expr, 3)
  eq(spellExtra.length, 3, 'Magia: um componente por tamanho de dado e um para o fixo')
  const sr = rolls.spellRoll(ssWho, { name: 'Ignition', attackParts: [{ label: 'Ficha', value: 10 }], mythicDelta: null, components: [comp, ...spellExtra], basic: false })
  ok(sr.damage.crit.total === 2 * sr.damage.total && sr.damage.total >= 7 + 3 + 4, 'Ataque de magia: o que o jogador somou dobra no crítico')
  const raysWith = rolls.raysRoll(ssWho, { name: 'Blazing Bolt', rays: [{ attackParts: [], mythicDelta: null }, { attackParts: [], mythicDelta: null }], components: [comp], firstRayExtra: spellExtra })
  ok(raysWith.rays[0].damage.parts.length === 4 && raysWith.rays[1].damage.parts.length === 1, 'Vários raios: o que o jogador somou entra só no primeiro')
}



// ── Fortuna: Sure Strike e Wish for Luck (Loki) ──────────────────────────────
{
  const fortune = await import('../src/modules/character-viewer/fortune.ts')
  const loki = parseCharacterJson(JSON.parse(readFileSync(new URL('../public/characters/loki7.json', import.meta.url))))
  const ids = (ctx) => fortune.fortuneSourcesFor(loki, ctx).map((s) => s.id).join(',')
  eq(ids('attack'), 'sure-strike,wish-for-luck', 'Loki: Sure Strike e Wish for Luck no ataque')
  eq(ids('save'), 'wish-for-luck', 'Na salvaguarda, só o Wish for Luck (Sure Strike é de ataque)')
  eq(ids('skill'), 'wish-for-luck', 'Na perícia também')
  eq(fortune.fortuneSourcesFor(nat, 'attack').length, 0, 'Quem não tem nenhum dos dois não ganha chip')
  const base = rolls.checkRoll(ssWho, 'Teste', [{ label: 'Ficha', value: 7 }], null)
  base.check.d20 = 4; base.check.total = 11
  const lucky = fortune.withFortune(base, 'nota', 17)
  ok(lucky.check.d20 === 17 && lucky.check.discarded === 4 && lucky.check.total === 24, 'Fortuna: fica o maior d20 e o total acompanha')
  const unlucky = fortune.withFortune(base, 'nota', 2)
  ok(unlucky.check.d20 === 4 && unlucky.check.discarded === 2 && unlucky.check.total === 11, 'Segundo d20 menor: o primeiro continua valendo')
  ok(table.sanitizeTableRoll(lucky)?.check.discarded === 4 && server.sanitizeRoll(lucky)?.check.discarded === 4, 'Os dois sanitizadores guardam o d20 descartado')
  const forged = { ...lucky, check: { ...lucky.check, discarded: 21 } }
  ok(table.sanitizeTableRoll(forged)?.check.discarded === undefined && server.sanitizeRoll(forged)?.check.discarded === undefined, 'Descartado que não é um d20: some nos dois')
  // Guide the Timeline: o efeito viaja no feed e é gasto uma vez.
  const twice = await import('../src/dice/twice.ts')
  const { powerUseRoll } = await import('../src/modules/character-viewer/rolls.ts')
  const thalosWho = { slug: 'thalos', by: 'Thalos', color: '#112233' }
  const guideCard = { ...powerUseRoll(thalosWho, twice.GUIDE_TIMELINE, '→ Loki'), at: 1000 }
  guideCard.use.twice = { to: 'loki', keep: 'high' }
  const foeCard = { ...guideCard, id: 'foe-card', use: { text: 'x', twice: { to: 'm1', keep: 'low', dc: 29 } } }
  for (const sanitize of [table.sanitizeTableRoll, server.sanitizeRoll]) {
    eq(JSON.stringify(sanitize(guideCard)?.use.twice), '{"to":"loki","keep":"high"}', 'O alvo do Guide the Timeline passa na validação')
    eq(sanitize(foeCard)?.use.twice.dc, 29, 'E a CD do inimigo também')
    eq(sanitize({ ...guideCard, use: { text: 'x', twice: { to: 'loki', keep: 'both' } } })?.use.twice, undefined, 'Efeito malformado some, o cartão fica')
    eq(sanitize({ ...lucky, twiceFrom: 'abc' })?.twiceFrom, 'abc', 'A rolagem diz qual uso gastou')
    eq(sanitize({ ...guideCard, twiceFrom: 'abc' })?.twiceFrom, undefined, 'Sem d20, nada foi gasto')
  }
  eq(twice.pendingTwice([guideCard, foeCard], 'loki', 2000)?.by, 'Thalos', 'O aliado tem o efeito à espera')
  eq(twice.pendingTwice([guideCard, foeCard], 'm1', 2000)?.keep, 'low', 'O inimigo fica com o menor')
  eq(twice.pendingTwice([guideCard], 'ghan', 2000), null, 'Só o alvo escolhido')
  eq(twice.pendingTwice([{ ...lucky, twiceFrom: guideCard.id }, guideCard], 'loki', 2000), null, 'Gasto uma vez')
  eq(twice.pendingTwice([guideCard], 'loki', 1000 + 21 * 60000), null, 'Vencido o prazo, some')
  const worse = twice.keepOfTwo({ d20: 15, mod: 5, total: 20, mythic: false, parts: [] }, 'low', 3)
  ok(worse.d20 === 3 && worse.total === 8 && worse.discarded === 15, 'Infortúnio: vale o menor e o total acompanha')
  const waiting = twice.pendingTwice([guideCard], 'loki', 2000)
  ok(['attack', 'skill'].every((c) => fortune.fortuneSourcesFor(loki, c, false, waiting).some((s) => s.id === 'guide')), 'Guide the Timeline: ataque e perícia')
  ok(!fortune.fortuneSourcesFor(loki, 'save', false, waiting).some((s) => s.id === 'guide'), 'Guide the Timeline não vale em salvaguarda')
  const thalosLike = { ...loki, feats: [['Turn Back the Clock', null, 'Archetype Feat', 4]] }
  ok(fortune.hasTurnBack(thalosLike) && !fortune.hasTurnBack(loki), 'Turn Back the Clock: só quem tem o talento')
  // Ataque do monstro com o Guide the Timeline: a Vontade decide.
  const { guideCheck } = await import('../src/modules/initiative-tracker/monsterAttack.ts')
  const guideFoe = { ...twice.pendingTwice([foeCard], 'm1', 2000), will: 10 }
  const swing = { d20: 15, mod: 5, total: 20, mythic: false, parts: [] }
  const dice = (...values) => () => values.shift()
  eq(guideCheck(swing, guideFoe, 'roll', dice(5, 3)).check.d20, 3, 'Vontade 15 contra CD 29 falha: vale o menor')
  eq(guideCheck(swing, guideFoe, 'roll', dice(19, 3)).check.d20, 15, 'Vontade 29 passa: o ataque fica como saiu')
  ok(guideCheck(swing, guideFoe, 'resisted').twiceFrom === 'foe-card' && !guideCheck(swing, guideFoe, 'off').twiceFrom, 'Resistir gasta o efeito; prazo vencido, não')
  // Caído: "–2 circumstance penalty to attack rolls" vale no ataque de magia.
  const { casterAttack } = await import('../src/modules/character-viewer/rolls.ts')
  const caster = loki.spellCasters[0]
  const prone = computeConditionModifiers({ prone: 1 }, 10)
  eq(casterAttack(loki, caster, prone).total - casterAttack(loki, caster, NO_MODIFIERS).total, -2, 'Caído tira 2 do ataque de magia')
  eq(casterAttack(loki, caster, fortune.sureStrikeMods(prone)).total, casterAttack(loki, caster, NO_MODIFIERS).total, 'Sure Strike tira o Caído do ataque de magia')
  const statsMod = await import('../src/modules/session-diary/stats.ts')
  const [day] = statsMod.summarize([{ ...lucky, at: Date.UTC(2026, 10, 2, 23), slug: 'loki' }])
  ok(day.checks === 1 && day.d20Sum === 17 && day.hist[3] === 0, 'Estatísticas: só o d20 que valeu conta (o descartado fica fora)')
  const rayRoll = { ...base, check: undefined, rays: [{ check: { ...base.check }, damage: { parts: [], total: 0 } }, { check: { ...base.check }, damage: { parts: [], total: 0 } }] }
  const rayLucky = fortune.withFortune(rayRoll, 'nota', 20)
  ok(rayLucky.rays[0].check.d20 === 20 && rayLucky.rays[1].check.discarded === undefined, 'Vários raios: a fortuna vale no primeiro ataque')
  const sure = fortune.sureStrikeName(loki)
  eq(sure, 'Sure Strike', 'O nome da magia vem da ficha')
  const res = fortune.sureStrikeResource(loki, { usedOf: () => 0 }, sure)
  ok(res && res.kind === 'slot' && res.total === 1 && res.key.includes('Sure Strike'), 'Conjurar pelo chip gasta a cópia preparada do Sure Strike')
  eq(fortune.sureStrikeResource(loki, { usedOf: () => 1 }, sure), null, 'Sem cópia livre: nada a descontar (o app avisa)')
  const t0 = 1_000_000, min = 60_000
  fortune.noteSureStrikeCast('loki', 1, 'Fireball', t0)
  ok(!fortune.takeSureStrikeCast('loki', 1, t0), 'Outra magia não deixa crédito de Sure Strike')
  eq(fortune.sureStrikeWarnings('loki', {}, t0).length, 0, 'Sem conjuração nem Fúria: nenhum aviso de Sure Strike')
  fortune.noteSureStrikeCast('loki', 1, 'Sure Strike', t0)
  ok(!fortune.hasSureStrikeCast('ghan', 1, t0), 'A conjuração é de quem conjurou')
  ok(!fortune.hasSureStrikeCast('loki', 2, t0), 'Turno novo: o Sure Strike não usado se perde')
  ok(!fortune.hasSureStrikeCast('loki', 1, t0 + 11 * min), 'Sem turno contado, o Sure Strike vence pelo relógio')
  ok(fortune.takeSureStrikeCast('loki', 1, t0) && !fortune.takeSureStrikeCast('loki', 1, t0), 'A conjuração do Sure Strike paga UM ataque com o chip')
  eq(fortune.sureStrikeWarnings('loki', {}, t0 + 30 * min).length, 1, 'Conjurada no combate: avisa da imunidade')
  eq(fortune.sureStrikeWarnings('loki', { rage: {} }, t0 + 30 * min).length, 2, 'Em Fúria, avisa também do traço concentrar')
  fortune.clearSureStrike('loki')
  eq(fortune.sureStrikeWarnings('loki', {}, t0 + 30 * min).length, 0, 'Novo dia: sem imunidade')
  eq(fortune.fortuneSourcesFor(nat, 'attack', true).length, 1, 'Conjurada de bastão ou pergaminho: o chip aparece')
  // Caído (circunstância −2) + Amedrontado 1 (estado −1): só o de circunstância sai do ataque.
  const cleared = fortune.sureStrikeMods(proneFrightened)
  eq(strikes.planStrike(party.ghan, ghanStrike, cleared, opts()).attackTotal, 22, 'Sure Strike ignora o Caído e mantém o Amedrontado')
  eq(cleared.total.ac, proneFrightened.total.ac, 'A CA não muda com o Sure Strike')
  eq(strikes.planStrike(party.ghan, ghanStrike, proneFrightened, opts()).attackTotal, 20, 'Os modificadores da ficha seguem intactos')
  eq(fortune.sureStrikeMods(NO_MODIFIERS), NO_MODIFIERS, 'Sem penalidade de circunstância, nada muda')
}

// ── Devise a Stratagem: o d20 primeiro, a escolha depois ─────────────────────
{
  const sp = await import('../src/modules/character-viewer/stratagemPending.ts')
  const p = sp.rollStratagem('teste-miranda', 111, 14, 1000)
  ok(sp.readStratagem('teste-miranda', 111, 2000)?.d20 === 14, 'O d20 do estratagema fica guardado (fechar o diálogo não rerola)')
  eq(sp.readStratagem('teste-miranda', 222, 2000), null, 'Novo turno: o d20 guardado deixa de valer')
  eq(sp.readStratagem('teste-miranda', 111, 1000 + 16 * 60 * 1000), null, 'Nem passa de 15 minutos')
  ok(sp.peekStratagem('teste-miranda', 2000) === p, 'O diálogo do Golpe abre com o estratagema ligado se houver d20 guardado')
  const golpe = rolls.checkRoll(ssWho, 'Golpe', [{ label: 'Ficha', value: 12 }], null)
  const used = sp.withStratagemD20(golpe, 14)
  ok(used.check.d20 === 14 && used.check.total === 26, 'Usar no Golpe: o Golpe sai com o d20 do estratagema')
  ok(table.sanitizeTableRoll(used) !== null && server.sanitizeRoll(used) !== null, 'E passa nos dois sanitizadores')
  const flurryLike = { ...golpe, check: undefined, rays: [{ check: { ...golpe.check }, damage: { parts: [], total: 0 } }, { check: { ...golpe.check, d20: 3, total: 15 }, damage: { parts: [], total: 0 } }] }
  const fl = sp.withStratagemD20(flurryLike, 14)
  ok(fl.rays[0].check.d20 === 14 && fl.rays[1].check.d20 === 3, 'Com dois Golpes, o d20 vale só no primeiro')
  sp.clearStratagem('teste-miranda')
  eq(sp.peekStratagem('teste-miranda', 2000), null, '"Não usar" descarta o d20 (e ele nunca foi à mesa)')
}

// ── Imagem dos itens (campo `art`) ───────────────────────────────────────────
{
  const itemArt = await import('../src/modules/character-viewer/itemArt.ts')
  const url = 'https://x.supabase.co/storage/v1/object/public/images/items/loki-mirage-abc.webp'
  const clean = itemArt.sanitizeItemArt({ 'exquisite sword cane': url, bad: 'javascript:alert(1)', long: 'https://' + 'a'.repeat(400), arr: [url] })
  eq(Object.keys(clean).join(','), 'exquisite sword cane', 'Imagem de item: só URL https (ou idb:) e de tamanho razoável')
  ok(itemArt.sanitizeItemArt([url]) === itemArt.NO_ITEM_ART, 'Lista não é o formato')
  const many = Object.fromEntries(Array.from({ length: 60 }, (_, i) => [`item ${i}`, url]))
  eq(Object.keys(itemArt.sanitizeItemArt(many)).length, itemArt.MAX_ITEM_ART, 'No máximo 25 imagens por ficha')
  eq(itemArt.itemArtKey('  Healing Potion (Minor) '), 'healing potion (minor)', 'A chave é o nome, minúsculo: duas cópias dividem a imagem')
  ok(tableStore.isValidField ? tableStore.isValidField('art') && tableStore.isValidField('guide') : true, 'O servidor aceita os campos art e guide')
  const worst = itemArt.sanitizeItemArt(Object.fromEntries(Array.from({ length: 40 }, (_, i) => [`item ${i}`.padEnd(itemArt.MAX_ART_KEY, 'x'), 'https://' + 'a'.repeat(itemArt.MAX_ART_URL - 8)])))
  ok(new TextEncoder().encode(JSON.stringify(worst)).length <= tableStore.MAX_FIELD_BYTES, 'O pior caso cabe no teto de 8 KB do campo')
}

// ── Guia editado à mão e os trechos do jogador ───────────────────────────────
{
  const gn = await import('../src/modules/character-viewer/guideNotes.ts')
  eq(gn.sanitizeGuideNotes({ text: '  ## Meu jeito\r\n- abrir com Fenda  ' }).text, '## Meu jeito\n- abrir com Fenda', 'Trechos do jogador: quebras normalizadas e sem espaço nas pontas')
  eq(gn.sanitizeGuideNotes({ text: 'é'.repeat(9000) }).text.length, gn.MAX_GUIDE_NOTES, 'Trechos cortados no teto')
  ok(new TextEncoder().encode(JSON.stringify({ text: 'é'.repeat(gn.MAX_GUIDE_NOTES) })).length <= tableStore.MAX_FIELD_BYTES, 'O teto dos trechos cabe nos 8 KB do campo, mesmo só com acento')
  ok(gn.isGuideNotesEmpty(gn.sanitizeGuideNotes({ text: '   ' })) && gn.isGuideNotesEmpty(gn.sanitizeGuideNotes(null)), 'Vazio = sem trechos')
  if (!process.env.SUPABASE_URL) {
    const store = await import('../api/_lib/sheet-store.js')
    const json = JSON.parse(readFileSync(new URL('../public/characters/loki7.json', import.meta.url)))
    const pub = await store.publishSheet('arton-1515', 'teste-guia', json)
    await store.saveGuide('arton-1515', 'teste-guia', pub.publishedAt, '## Gerado\n- pela IA', { current: null })
    const edited = await store.editGuide('arton-1515', 'teste-guia', pub.publishedAt, 'pt', '## Meu guia\n- escrito à mão')
    ok(edited?.guide.markdown === '## Meu guia\n- escrito à mão' && edited.guide.editedAt > 0 && edited.guide.generatedAt > 0, 'Guia editado: troca o texto, marca editedAt e mantém generatedAt')
    eq((await store.readForGuide('arton-1515', 'teste-guia')).previousGuide, '## Meu guia\n- escrito à mão', '"Gerar de novo" parte do texto editado')
    eq(await store.editGuide('arton-1515', 'teste-guia', pub.publishedAt - 1, 'pt', 'x'), null, 'Versão diferente da que foi editada: recusado (409)')
    const enEdit = await store.editGuide('arton-1515', 'teste-guia', pub.publishedAt, 'en', '## My guide')
    ok(enEdit.guide.en.markdown === '## My guide' && enEdit.guide.markdown === '## Meu guia\n- escrito à mão', 'Editar o inglês não mexe no português')
    const regen = await store.saveGuide('arton-1515', 'teste-guia', pub.publishedAt, '## Novo da IA', { current: enEdit.guide })
    ok(regen.guide.markdown === '## Novo da IA' && regen.guide.editedAt === undefined && regen.guide.en.editedAt > 0, 'Regerar o português tira o "editado" dele (e só dele)')
  }
}

// ── Veneno simples do Poison Weapon (o padrão do Eldarion) ───────────────────
eq(rogue.simpleDoses(eld), 10, 'Doses por dia = nível')
eq(rogue.simplePoisonDice(eld).count, 2, 'Eldarion tem o Improved Poison Weapon: 2d4')
eq(rogue.simplePoisonDice({ ...eld, feats: eld.feats.filter((f) => f[0] !== 'Improved Poison Weapon') }).count, 1, 'Sem o Improved: 1d4')
ok(rogue.isSimplePoison(rogue.SIMPLE_POISON) && !rogue.isSimplePoison('Fearweed'), 'O simples tem nome próprio, que o inventário não colide')
eq(rogue.sanitizeRogue({ poison: null, simpleUsed: 99999 }).simpleUsed, 99, 'Doses usadas são limitadas')
ok(!rogue.isRogueEmpty({ poison: null, simpleUsed: 3 }), 'Dose usada precisa subir para a mesa')
const baseRoll = rolls.strikeRoll(ssWho, swordStrike, cascadePlan, null)
const poisonedRoll = rolls.withSimplePoison(baseRoll, rogue.simplePoisonDice(eld))
const venom = poisonedRoll.damage.parts[poisonedRoll.damage.parts.length - 1]
ok(/veneno simples/.test(venom.label) && venom.dice.length === 2, 'A parcela do veneno simples tem 2d4')
eq(poisonedRoll.damage.total, baseRoll.damage.total + venom.total, 'O veneno soma ao dano do Golpe')
eq(poisonedRoll.damage.crit.total, baseRoll.damage.crit.total + venom.total, 'O veneno NÃO dobra no crítico')
ok(table.sanitizeTableRoll(poisonedRoll) !== null && server.sanitizeRoll(poisonedRoll) !== null, 'A rolagem envenenada passa nos dois sanitizadores')

// ── Guerreiro: Fearsome Brute, Exacting Strike, Reflexive Shield, Fiery Rebirth ─
const gh = party.ghan
ok(fighter.hasFearsomeBrute(gh) && fighter.hasExactingStrike(gh) && fighter.hasReflexiveShield(gh) && fighter.hasFieryRebirth(gh), 'Ghan Buri tem os quatro talentos')
ok(!fighter.hasFearsomeBrute(party.ceros) && !fighter.hasFieryRebirth(nat), 'Quem não tem o talento não ganha o efeito')
eq(fighter.fearsomeBruteBonus(gh, 0), 0, 'Sem medo, sem bônus')
eq(fighter.fearsomeBruteBonus(gh, 2), 4, 'Treinado em Intimidação: 2 × o medo')
eq(fighter.fearsomeBruteBonus({ ...gh, proficiencies: { ...gh.proficiencies, intimidation: 6 } }, 2), 6, 'Mestre em Intimidação: 3 × o medo')
const hammer = gh.weapons[0]
GEAR.Warhammer = GEAR.Warhammer ?? { kind: 'weapon', traits: ['Shove'], weaponType: 'melee' }
const hammerStrike = strikes.weaponStrike(gh, hammer, GEAR.Warhammer)
const hFlat = (o = {}) => strikes.planStrike(gh, hammerStrike, NO_MODIFIERS, opts(o)).weapon.flat
eq(hFlat({ frightened: 2 }), hFlat() + 4, 'Alvo amedrontado 2: +4 no dano do Golpe')
eq(hFlat({ frightened: 0 }), hFlat(), 'Alvo sem medo: dano da ficha')
eq(strikes.planStrike(party.ceros, bowStrike, NO_MODIFIERS, opts({ frightened: 3 })).weapon.flat, strikes.planStrike(party.ceros, bowStrike, NO_MODIFIERS, opts()).weapon.flat, 'Sem o talento o medo do alvo não muda nada')
eq(fighter.reflexShieldBonus(gh, 3), 3, 'Reflexive Shield: o bônus do escudo erguido')
eq(fighter.reflexShieldBonus(gh, 0), 0, 'Escudo abaixado não dá bônus')
eq(fighter.reflexShieldBonus(party.ceros, 3), 0, 'Sem o talento o escudo não vale nos Reflexos')
const refBase = checks.saveCheck(gh, 'reflex', NO_MODIFIERS).total
eq(checks.saveCheck(gh, 'reflex', fighter.withReflexShield(NO_MODIFIERS, 3)).total, refBase + 3, 'Reflexos com o escudo erguido soma o bônus')
eq(checks.saveCheck(gh, 'fortitude', fighter.withReflexShield(NO_MODIFIERS, 3)).total, checks.saveCheck(gh, 'fortitude', NO_MODIFIERS).total, 'Só os Reflexos ganham')
ok(checks.saveCheck(gh, 'reflex', fighter.withReflexShield(NO_MODIFIERS, 3)).parts.some((p) => /Reflexive Shield/.test(p.label)), 'O memorial mostra a parcela do escudo')
eq(fighter.fieryRebirthHeal(10), 10, 'Fiery Rebirth cura o nível')
eq(fighter.fieryRebirthDamage(10), 20, 'Fiery Rebirth explode 2 × nível')
eq(fighter.classDc(gh), 27, 'CD de classe do Ghan Buri: 10 + 10 + 2 + FOR 5')
const rebirth = rolls.fieryRebirthRoll(rolls.rollerIdentity(gh), 20, 27)
ok(rebirth.damage.basic === true && rebirth.damage.total === 20, 'A explosão sai como dano básico de 20')
ok(table.sanitizeTableRoll(rebirth) !== null && server.sanitizeRoll(rebirth) !== null, 'A explosão passa nos dois sanitizadores')


// ── Bônus de iniciativa: Incredible Initiative, Elven Instincts, Battlefield Surveyor ──
const ib = initiative.initiativeBonus
eq(ib(party.ceros, 'Perception')?.value, 2, 'Ceros (Incredible Initiative): +2 na Percepção')
eq(ib(party.ceros, 'Stealth')?.value, 2, 'Incredible Initiative vale em qualquer perícia de iniciativa')
eq(ib(party.eldarion, 'Perception')?.value, 2, 'Eldarion: circunstância não empilha (Incredible + Elven Instincts = +2)')
ok(ib(party.eldarion, 'Perception').from.length === 2, 'O memorial cita as duas fontes do mesmo +2')
eq(ib(party.eldarion, 'Perception').winsTies, true, 'Elven Instincts vence o empate')
eq(ib(party.ghan, 'Perception')?.value, 2, 'Ghan Buri: Battlefield Surveyor dá +2 na Percepção')
eq(ib(party.ghan, 'Athletics'), null, 'Battlefield Surveyor só vale com Percepção')
eq(ib(party.brukuthur, 'Perception'), null, 'Sem talento nenhum, sem bônus')
eq(ib(party.thalos, 'Acrobatics')?.value, 2, 'Thalos: Incredible Initiative em Acrobacia')


// ── Ações do turno: orçamento, Lento/Atordoado, Acelerado (Haste) e custo ────
const withActive = (...list) => ({ ...NO_MODIFIERS, active: list.map(([id, value]) => ({ id, value })) })
eq(acts.actionBudget(NO_MODIFIERS).base, 3, 'Sem condição: 3 ações')
eq(acts.actionBudget(withActive(['slowed', 1])).base, 2, 'Lento 1: 2 ações')
eq(acts.actionBudget(withActive(['stunned', 2])).base, 1, 'Atordoado 2: 1 ação')
eq(acts.actionBudget(withActive(['slowed', 2], ['stunned', 1])).base, 1, 'Lento e Atordoado não somam: vale o maior (2)')
eq(acts.actionBudget(withActive(['slowed', 5])).base, 0, 'Nunca abaixo de zero')
ok(acts.actionBudget(withActive(['quickened', 1])).quick, 'Acelerado dá a ação extra')
const b3 = acts.actionBudget(NO_MODIFIERS)
const bq = acts.actionBudget(withActive(['quickened', 1]))
let st = acts.NO_ACTIONS
eq(acts.actionsLeft(st, b3).total, 3, 'Turno novo: 3 disponíveis')
st = acts.applySpend(st, b3, 1, 'move-attack')
eq(acts.actionsLeft(st, b3).total, 2, 'Um Golpe gasta 1')
st = acts.applySpend(st, b3, 2, 'any')
eq(acts.actionsLeft(st, b3).total, 0, 'Uma atividade de 2 zera o turno')
eq(acts.shortfall(st, b3, 1, 'move-attack'), 1, 'Sem ações, falta 1 para um Golpe')
eq(acts.shortfall(acts.NO_ACTIONS, b3, 3, 'any'), 0, 'Cabe uma atividade de 3 ações em turno cheio')
eq(acts.shortfall({ ...acts.NO_ACTIONS, used: 2 }, b3, 2, 'any'), 1, 'Com 1 sobrando, uma de 2 ações falta 1')
// Haste: a ação extra é só para Golpe/Andar e vai primeiro.
let hq = acts.applySpend(acts.NO_ACTIONS, bq, 1, 'move-attack')
ok(hq.quickUsed && hq.used === 0, 'Haste: o primeiro Golpe usa a ação extra')
hq = acts.applySpend(hq, bq, 1, 'move-attack')
ok(hq.quickUsed && hq.used === 1, 'Haste: o segundo Golpe já gasta uma ação geral')
const hs = acts.applySpend(acts.NO_ACTIONS, bq, 2, 'any')
ok(!hs.quickUsed && hs.used === 2, 'Haste: atividade de 2 ações não usa a extra')
ok(!acts.applySpend(acts.NO_ACTIONS, bq, 1, 'any').quickUsed, 'Haste: ação de outro tipo não usa a extra (ex.: Interagir)')
eq(acts.actionsLeft(acts.NO_ACTIONS, bq).total, 4, 'Haste: 3 gerais + 1 extra')
eq(acts.shortfall({ ...acts.NO_ACTIONS, used: 3 }, bq, 1, 'move-attack'), 0, 'Haste: com as gerais gastas, a extra ainda paga um Golpe')
eq(acts.shortfall({ ...acts.NO_ACTIONS, used: 3 }, bq, 1, 'any'), 1, 'Haste: mas não paga um Interagir')
eq(acts.actionCost('Two Actions'), 2, 'Custo de "Two Actions"')
eq(acts.actionCost('1'), 1, 'Custo de "1"')
eq(acts.actionCost('reaction'), null, 'Reação não gasta ação')
eq(acts.actionCost('1 to 3'), null, 'Variável não é adivinhado')
eq(acts.sanitizeActions('lixo'), acts.NO_ACTIONS, 'Estado inválido vira turno novo')
eq(acts.sanitizeActions({ used: 99 }).used, 9, 'Gasto absurdo é limitado')
ok(acts.isActionsEmpty(acts.NO_ACTIONS) && !acts.isActionsEmpty(acts.newTurn(5)), 'Turno novo carimbado não é "vazio" (precisa subir)')



// ── Companheiros de combate (Animated Armor do Nathaniel) ────────────────────
const sc = companions.sanitizeCompanions
eq(sc('lixo').length, 0, 'Lista inválida vira vazia')
eq(sc([{ id: 'ab12', name: ' Animated Armor ' }])[0].name, 'Animated Armor', 'O nome é aparado')
eq(sc([{ id: 'ab12', name: 'A' }, { id: 'ab12', name: 'B' }]).length, 1, 'Id repetido entra uma vez')
eq(sc([{ id: 'MAIUSCULA!', name: 'A' }, { id: 'ok', name: '' }]).length, 0, 'Id fora do padrão ou sem nome é descartado')
eq(sc(Array.from({ length: 9 }, (_, i) => ({ id: `c${i}`, name: `N${i}` }))).length, companions.MAX_COMPANIONS, 'Há um teto de companheiros')
eq(sc([{ id: 'ab12', name: 'A', token: { url: 'idb:x' } }])[0].token.url, 'idb:x', 'O token sobrevive à leitura')
eq(sc([{ id: 'ab12', name: 'A', token: { url: 42 } }])[0].token, undefined, 'Token inválido some, a criatura fica')
eq(JSON.stringify(sc([{ id: 'ab12', name: 'A', fit: { x: 0.3, y: 0.6, z: 2 } }])[0].fit), JSON.stringify({ x: 0.3, y: 0.6, z: 2 }), 'O enquadramento do companheiro sobrevive à leitura')
eq(sc([{ id: 'ab12', name: 'A', fit: { x: 0.5, y: 0.5, z: 1 } }])[0].fit, undefined, 'Enquadramento padrão não é guardado')
eq(sc([{ id: 'ab12', name: 'A', fit: { x: 9, y: -1, z: 99 } }])[0].fit.z, 4, 'Enquadramento fora da faixa é limitado')
const npcBase = (extra) => ({ id: crypto.randomUUID(), kind: 'npc', name: 'Animated Armor', level: 2, initiative: 0, ac: 18, perception: 5, maxHp: 20, current: 20, temp: 0, conditions: {}, delayed: false, defeated: false, durations: {}, ...extra })
const emptyEnc = { version: 1, round: 0, activeId: null, combatants: [] }
const once = encounterReducer(emptyEnc, { type: 'addCombatants', combatants: [npcBase({ companionOf: 'nathaniel', companionId: 'ab12' })] })
eq(once.combatants.length, 1, 'O companheiro entra')
const twice = encounterReducer(once, { type: 'addCombatants', combatants: [npcBase({ companionOf: 'nathaniel', companionId: 'ab12' })] })
eq(twice.combatants.length, 1, 'Adicionar o dono de novo não duplica o companheiro')
const other = encounterReducer(once, { type: 'addCombatants', combatants: [npcBase({ companionOf: 'ceros', companionId: 'ab12' })] })
eq(other.combatants.length, 2, 'Mesmo id em outro dono é outro companheiro')
const plain = encounterReducer(once, { type: 'addCombatants', combatants: [npcBase({}), npcBase({})] })
eq(plain.combatants.length, 3, 'Monstro comum (sem dono) pode repetir à vontade')

// ── Passar item entre jogadores ──────────────────────────────────────────────
{
    const row = (name, qty, equipment = true) => ({ label: name, name, qty, sheetQty: qty, tags: [], equipment })
    const potion = 'Healing Potion (Lesser)'
    // Thalos passa 2 de 3 poções ao Loki; o Loki recebe 2 do Thalos.
    const thalosGave = gifts.addGave({}, 'loki', potion, 2)
    const lokiIncoming = { thalos: { [potion]: 2 } }
    const thalosRows = gifts.withGifts([row(potion, 3), row('Rope', 1)], thalosGave, {})
    eq(thalosRows.find((r) => r.name === potion).qty, 1, 'gifts: quem passou fica com ficha − passado')
    eq(thalosRows.find((r) => r.name === potion).sheetQty, 3, 'gifts: a quantidade da ficha (chave do contador de uso) não muda')
    const lokiRows = gifts.withGifts([row('Rope', 1)], {}, lokiIncoming)
    const got = lokiRows.find((r) => r.name === potion)
    ok(got && got.qty === 2 && got.sheetQty === 0 && got.tags.includes('Recebido'), 'gifts: o que só foi recebido vira linha nova, marcada "Recebido"')
    eq(gifts.withGifts([row(potion, 3)], gifts.addGave({}, 'loki', potion, 3), {}).length, 0, 'gifts: passou tudo, a linha some')
    // Devolução: o Loki devolve 1; cada um escreve só na própria fatia.
    const lokiGave = gifts.addGave({}, 'thalos', potion, 1)
    eq(gifts.deltaOf(potion, lokiGave, lokiIncoming), 1, 'gifts: recebido 2 − devolvido 1 = 1')
    eq(gifts.heldFrom('thalos', potion, lokiGave, lokiIncoming), 1, 'gifts: líquido que o Loki ainda tem do Thalos')
    eq(gifts.deltaOf(potion, thalosGave, { loki: { [potion]: 1 } }), -1, 'gifts: o Thalos vê o que o Loki devolveu')
    eq(gifts.holdersOf(potion, lokiGave, lokiIncoming).map((h) => `${h.slug}:${h.n}`).join(), 'thalos:1', 'gifts: quem passou o item a mim, para devolver')
    eq(gifts.holdersOf(potion, gifts.addGave({}, 'thalos', potion, 2), lokiIncoming).length, 0, 'gifts: devolvido tudo, não sobra a quem devolver')
    // Desfazer (-n) apaga a entrada em vez de deixar 0.
    eq(Object.keys(gifts.addGave(thalosGave, 'loki', potion, -2)).length, 0, 'gifts: desfazer zera e remove a entrada')
    eq(gifts.addGave({}, 'loki', potion, -1).loki, undefined, 'gifts: desfazer sem nada passado não cria entrada negativa')
    // Só equipamento recebe a variação: arma e armadura nunca.
    eq(gifts.withGifts([row(potion, 3, false)], thalosGave, {})[0].qty, 3, 'gifts: arma/armadura não recebem variação')
    // Sanitize.
    eq(Object.keys(gifts.sanitizeGave('lixo')).length, 0, 'gifts: fatia inválida vira vazia')
    eq(Object.keys(gifts.sanitizeGave({ 'MAIUSCULA!': { a: 1 }, ok: { a: 0, b: -2, c: 'x' } })).length, 0, 'gifts: slug fora do padrão e quantidade ≤ 0 são descartados')
    eq(gifts.sanitizeGave({ ok: { a: 500 } }).ok.a, 99, 'gifts: quantidade é limitada')
    eq(Object.keys(gifts.sanitizeGave(Object.fromEntries(Array.from({ length: 20 }, (_, i) => [`c${i}`, { a: 1 }])))).length, gifts.MAX_GAVE_TARGETS, 'gifts: há um teto de destinatários')
    ok(!gifts.canGave(Object.fromEntries(Array.from({ length: gifts.MAX_GAVE_TARGETS }, (_, i) => [`c${i}`, { a: 1 }])), 'novo', 'a'), 'gifts: sem espaço para mais um destinatário')
    ok(gifts.canGave({ loki: { [potion]: 1 } }, 'loki', potion), 'gifts: quem já tem entrada sempre cabe')
    // Aviso de chegada.
    eq(gifts.arrivals({}, lokiIncoming).map((a) => `${a.from}:${a.name}:${a.n}`).join(), `thalos:${potion}:2`, 'gifts: o que chegou aparece no aviso')
    eq(gifts.arrivals(lokiIncoming, lokiIncoming).length, 0, 'gifts: nada novo, nada de aviso')
    eq(gifts.arrivals({ thalos: { [potion]: 3 } }, lokiIncoming).length, 0, 'gifts: devolução a menos não é aviso')
    // Servidor: o campo existe e a leitura do que me passaram funciona (fallback em memória).
    ok(tableStore.isValidField('gave'), 'gifts: o servidor aceita o campo gave')
    if (!tableStore.isStoreConfigured()) {
        const mesa = 'casa-do-gordo'
        await tableStore.writeField(mesa, 'thalos', 'gave', { loki: { [potion]: 2 }, ceros: { Rope: 1 } })
        await tableStore.writeField(mesa, 'ceros', 'gave', { loki: { [potion]: 1 } })
        await tableStore.writeField(mesa, 'loki', 'gave', { loki: { auto: 9 } })
        const inc = await tableStore.readIncoming(mesa, 'loki')
        eq(inc.thalos?.[potion], 2, 'gifts: readIncoming traz o que o Thalos me passou')
        eq(inc.ceros?.[potion], 1, 'gifts: readIncoming traz o que o Ceros me passou')
        eq(Object.keys(inc).length, 2, 'gifts: readIncoming ignora o que aponta para outros e para mim mesmo')
    }
}

// ── Relíquias ────────────────────────────────────────────────────────────────
{
    // Catálogo de teste (o real entra quando o jogador informa a relíquia).
    const base = party.eldarion
    const w0 = base.weapons[0]
    const entry = (gifts, extra = {}) => ({
        id: 'teste', character: (b) => b.name === base.name, name: 'Relíquia de teste',
        on: { kind: 'weapon', weapon: w0.name.toUpperCase() }, gifts, ...extra,
    })
    const rune = (id, tier, r, extra = {}) => ({ id, name: id, tier, kind: 'rune', rune: r, ...extra })
    const power = (id, tier, activation, extra = {}) => ({ id, name: id, tier, kind: 'power', activation, ...extra })

    eq(relics.relicLevel(base), base.level, 'relíquia: o nível dela é o do dono')
    eq(relics.relicsOf(base, []).length, 0, 'relíquia: sem catálogo, nada aparece')
    eq(relics.relicsOf(party.ghan, [entry([])]).length, 0, 'relíquia: casa pelo nome do personagem')

    // Nível mínimo: Tabela 2–22 (1, 5, 9, 13, 17), ou o da própria dádiva.
    const g = (n) => power(`g${n}`, 'minor', undefined)
    eq(relics.giftMinLevel(g(0), 0), 1, 'relíquia: 1ª dádiva libera no 1º nível')
    eq(relics.giftMinLevel(g(1), 1), 5, 'relíquia: 2ª no 5º')
    eq(relics.giftMinLevel(g(4), 4), 17, 'relíquia: 5ª no 17º')
    eq(relics.giftMinLevel(g(9), 9), 17, 'relíquia: além da 5ª vale o último degrau')
    eq(relics.giftMinLevel(power('x', 'major', undefined, { minLevel: 7 }), 0), 7, 'relíquia: a dádiva pode declarar o próprio nível')
    ok(relics.giftUnlocked(g(1), 1, 5) && !relics.giftUnlocked(g(1), 1, 4), 'relíquia: libera exatamente no nível')

    // Ativação → economia de atividades.
    eq(relics.giftActivity(power('a', 'minor', undefined)), null, 'relíquia: sem ativação, sem botão')
    const two = relics.giftActivity(power('a', 'minor', { cost: 2, frequency: 'uma vez por dia', limited: true }))
    ok(two && two.time.kind === 'actions' && two.time.n === 2 && two.daily && !two.mythicPoint, 'relíquia: 2 ações, limitada')
    eq(relics.giftActivity(power('a', 'minor', { cost: 'reaction', trigger: 'x' })).time.kind, 'reaction', 'relíquia: reação')
    eq(relics.giftActivity(power('a', 'minor', { cost: 'free' })), null, 'relíquia: ação livre sem limite não ganha botão')
    ok(relics.giftActivity(power('a', 'minor', { cost: 'free', limited: true }))?.daily, 'relíquia: ação livre com limite ganha botão')
    eq(relics.giftUseKey({ id: 'r' }, { id: 'p' }), 'relic:r:p', 'relíquia: chave do "usada" é única por relíquia e dádiva')

    // Runas na arma: pelo maior, nunca somando. Numa mesa sem regra da casa, só as dádivas contam.
    const wr = (b, c) => relics.withRelicRunes(b, c, 'arton-1515')
    const cat = (gifts) => [entry(gifts)]
    const plain = { ...base, level: 20, weapons: [{ ...w0, pot: 1, str: null, runes: [], attack: 20 }] }
    const out = wr(plain, cat([rune('a', 'minor', { potency: 2, striking: 'striking', property: ['Flaming'] })])).weapons[0]
    ok(out.pot === 2 && out.attack === 21 && out.str === 'striking' && out.runes.join() === 'Flaming', 'relíquia: potência +1 sobe o ataque em 1, striking e propriedade entram')
    const same = wr({ ...plain, weapons: [{ ...plain.weapons[0], pot: 2, attack: 21, str: 'Greater Striking', runes: ['flaming'] }] },
        cat([rune('a', 'minor', { potency: 2, striking: 'striking', property: ['Flaming'] })]))
    ok(same.weapons[0].pot === 2 && same.weapons[0].attack === 21 && same.weapons[0].str === 'Greater Striking' && same.weapons[0].runes.length === 1, 'relíquia: runa que a ficha já tem (ou maior) não soma de novo')
    eq(wr({ ...plain, level: 4 }, cat([g(0), rune('b', 'minor', { potency: 3 })])).weapons[0].pot, 1, 'relíquia: runa na 2ª posição só vale a partir do 5º nível')
    eq(wr(plain, cat([g(0), rune('b', 'minor', { potency: 3 })])).weapons[0].pot, 3, 'relíquia: liberada no nível, a runa vale')
    eq(wr(plain, cat([rune('a', 'minor', { striking: 'greater striking' })])).weapons[0].str, 'greater striking', 'relíquia: greater striking')
    eq(wr({ ...plain, weapons: [{ ...plain.weapons[0], name: 'Outra', display: w0.name }] }, cat([rune('a', 'minor', { potency: 2 })])).weapons[0].pot, 2, 'relíquia: casa também pelo nome de exibição (display) do Pathbuilder')
    eq(wr({ ...plain, weapons: [{ ...plain.weapons[0], name: 'Outra', display: 'Outra' }] }, cat([rune('a', 'minor', { potency: 2 })])).weapons[0].pot, 1, 'relíquia: só a arma que a relíquia nomeia')
    ok(wr(plain, []) === plain, 'relíquia: sem relíquia a ficha é a mesma (identidade)')
    ok(wr(plain, cat([power('p', 'minor', undefined)])) === plain, 'relíquia: poder não mexe na arma')

    // Regra da casa (Casa do Gordo): relíquia que é arma tem +1 e striking, pelo maior; a outra mesa não.
    const house = relics.withRelicRunes(plain, cat([]), 'casa-do-gordo').weapons[0]
    ok(house.pot === 1 && house.attack === 20 && house.str === 'striking', 'relíquia: Casa do Gordo dá striking à arma da relíquia (o +1 já estava)')
    ok(relics.withRelicRunes(plain, cat([]), 'arton-1515') === plain, 'relíquia: a regra da casa não vale em outra mesa')
    eq(relics.withRelicRunes({ ...plain, weapons: [{ ...plain.weapons[0], pot: 0, attack: 19 }] }, cat([]), 'casa-do-gordo').weapons[0].attack, 20, 'relíquia: a regra da casa sobe o ataque quando a ficha não tem o +1')
    eq(relics.withRelicRunes({ ...plain, weapons: [{ ...plain.weapons[0], pot: 2, attack: 21, str: 'greater striking' }] }, cat([]), 'casa-do-gordo').weapons[0].str, 'greater striking', 'relíquia: regra da casa não rebaixa runa maior')
    ok(relics.withRelicRunes({ ...base, weapons: [{ ...w0, name: 'Outra', display: 'Outra' }] }, cat([]), 'casa-do-gordo').weapons[0].str === w0.str, 'relíquia: regra da casa só na arma da relíquia')

    // Runa maior troca a menor; o dano do acerto da Flaming entra uma vez.
    const fl = wr(plain, cat([rune('a', 'minor', { property: ['Flaming'] })])).weapons[0]
    ok(fl.runes.join() === 'Flaming' && fl.extraDamage.filter((e) => e === '1d6 Fire').length === 1, 'relíquia: Flaming põe 1d6 fogo no acerto')
    const flAgain = wr({ ...plain, weapons: [{ ...plain.weapons[0], extraDamage: ['1d6 fire'] }] }, cat([rune('a', 'minor', { property: ['Flaming'] })])).weapons[0]
    eq(flAgain.extraDamage.filter((e) => /fire/i.test(e)).length, 1, 'relíquia: o 1d6 fogo que a ficha já tem não duplica')
    const gf = wr(plain, cat([rune('a', 'minor', { property: ['Flaming'] }), rune('b', 'minor', {}), rune('c', 'major', { property: ['Greater Flaming'] })])).weapons[0]
    ok(gf.runes.join() === 'Greater Flaming' && gf.extraDamage.filter((e) => e === '1d6 Fire').length === 1, 'relíquia: Greater Flaming substitui a Flaming, sem dano dobrado')
    ok(wr({ ...plain, weapons: [{ ...plain.weapons[0], runes: ['Flaming (Greater)'] }] }, cat([rune('a', 'minor', { property: ['Flaming'] })])).weapons[0].runes.join() === 'Flaming (Greater)', 'relíquia: a menor não rebaixa a maior')
}

// Solar Bloodthirsty: a relíquia do Brukuthur (Greataxe), Flaming → Greater Flaming e Shifting, +1 striking da casa.
{
    const bruk = party.brukuthur
    const [sb] = relics.relicsOf(bruk)
    ok(sb?.id === 'solar-bloodthirsty' && sb.on?.weapon === 'Solar Bloodthirsty', 'Brukuthur: a relíquia é a Solar Bloodthirsty')
    const axe = relics.withRelicRunes(bruk, undefined, 'casa-do-gordo').weapons.find((w) => w.name === 'Greataxe')
    const was = bruk.weapons.find((w) => w.name === 'Greataxe')
    ok(axe.pot === 1 && axe.str === 'striking' && axe.attack === was.attack, 'Solar Bloodthirsty: +1 striking, ataque como o exportado')
    ok(axe.runes.includes('Greater Flaming') && axe.runes.includes('Shifting') && !axe.runes.includes('Flaming'), 'Solar Bloodthirsty: Greater Flaming e Shifting no nível 10')
    eq(axe.extraDamage.filter((e) => /^1d6 fire$/i.test(e)).length, 1, 'Solar Bloodthirsty: um 1d6 fogo só')
    ok(axe.runes.includes('Extending'), 'Solar Bloodthirsty: a Extending gravada por crafting fica')
    const fire = critFx.runeCritEffects(axe.runes).filter((c) => c.label === 'Flaming')
    ok(fire.length === 1 && fire[0].damage.expr.groups[0]?.count === 2 && fire[0].damage.persistent, 'Solar Bloodthirsty: crítico com 2d10 fogo persistente, uma vez')
    const low = relics.withRelicRunes({ ...bruk, level: 8 }, undefined, 'casa-do-gordo').weapons.find((w) => w.name === 'Greataxe')
    ok(low.runes.includes('Flaming') && !low.runes.includes('Greater Flaming'), 'Solar Bloodthirsty: antes do 9º, a Flaming menor')
}

// Perfurador de Corações (Ceros, Composite Longbow) e Zarroc Sheilvean (Nathaniel, Longsword): as ARMAS ficam como o
// export, e as dádivas liberam nos níveis 1/5/9.
{
    const ceros = party.ceros
    const [hp] = relics.relicsOf(ceros)
    ok(hp?.id === 'heartpiercer' && hp.on?.weapon === 'Composite Longbow', 'Ceros: a relíquia é o Perfurador de Corações')
    const was = ceros.weapons.find((w) => w.name === 'Composite Longbow')
    const bow = relics.withRelicRunes(ceros, undefined, 'casa-do-gordo').weapons.find((w) => w.name === 'Composite Longbow')
    ok(bow.pot === was.pot && bow.str === was.str && bow.attack === was.attack && bow.runes.length === was.runes.length + 2, 'Perfurador de Corações: o arco +2 Greater Striking não é rebaixado (só ganha a Corrosive e o nome da Shock)')
    ok(hp.gifts.map((g) => g.id).join() === 'shattered-earth,corrosive,propelling-winds' && hp.gifts[0].activation.cost === 2 && hp.gifts[0].activation.limited && hp.gifts[2].activation.cost === 2 && hp.gifts[2].activation.limited, 'Perfurador de Corações: Shattered Earth, Corrosive e Propelling Winds (2 ações, 1×/hora)')
    ok(hp.gifts[0].facts(10).startsWith('3d6') && hp.gifts[0].facts(5).startsWith('1d6') && hp.gifts[0].facts(6).startsWith('2d6'), 'Shattered Earth: +1d6 no 6º nível e a cada 4 depois')
    ok(bow.runes.includes('Corrosive') && bow.extraDamage.includes('1d6 Acid') && bow.extraDamage.includes('1d6 Electricity'), 'Perfurador de Corações: a Corrosive entra com 1d6 ácido, a Shock da ficha fica')
    ok(!relics.withRelicRunes({ ...ceros, level: 4 }, undefined, 'casa-do-gordo').weapons.find((w) => w.name === 'Composite Longbow').runes.includes('Corrosive'), 'Perfurador de Corações: antes do 5º, sem Corrosive')

    const nat = party.nathaniel
    const [zs] = relics.relicsOf(nat)
    ok(zs?.id === 'zarroc-sheilvean' && zs.on?.weapon === 'Zarroc Sheilvean', 'Nathaniel: a relíquia é a Zarroc Sheilvean')
    const sword = relics.withRelicRunes(nat, undefined, 'casa-do-gordo').weapons.find((w) => w.display === 'Zarroc Sheilvean')
    const sword0 = nat.weapons.find((w) => w.display === 'Zarroc Sheilvean')
    ok(sword.pot === sword0.pot && sword.str === 'striking' && sword.attack === sword0.attack, 'Zarroc Sheilvean: +1 striking, ataque como a ficha')
    ok(zs.gifts.map((g) => g.id).join() === 'death-gaze,curse-wound,fiendish-bargain', 'Zarroc Sheilvean: as três dádivas na ordem 1/5/9')
    ok(zs.gifts[2].activation.cost === 1 && zs.gifts[2].activation.frequency && zs.gifts[1].activation.cost === 'reaction', 'Zarroc Sheilvean: Fiendish Bargain 1 ação 1×/hora, Curse Wound reação')

    // O Combate mostra o nome da relíquia; o nome técnico (runas) fica no Inventário.
    const inv = await import('../src/modules/character-viewer/inventory.ts')
    eq(relics.relicNameOfWeapon(ceros, was), 'Perfurador de Corações', 'Ceros: o arco aparece no Combate como Perfurador de Corações')
    ok(!relics.relicNameOfWeapon(ceros, { ...was, name: 'Shortsword', display: '' }), 'Arma que não é relíquia não ganha nome de relíquia')
    ok(inv.inventoryRows(ceros).some((r) => r.name === 'Composite Longbow' && r.label.startsWith('Perfurador de Corações — ') && /Greater/.test(r.label)), 'Inventário do Ceros: nome da relíquia + nome técnico com as runas')
    eq(relics.relicNameOfWeapon(nat, sword0), 'Zarroc Sheilvean', 'Nathaniel: a espada se chama Zarroc Sheilvean')
    eq([ceros, nat].map((b) => inv.inventoryRows(b).filter((r) => r.art).map((r) => `${r.name} > ${r.art}`).join()).join(' | '), 'Composite Longbow > Perfurador de Corações | Longsword > Zarroc Sheilvean', 'A imagem do item é a da relíquia; os outros itens ficam com a deles')
    ok(inv.inventoryRows(nat).some((r) => r.label === 'Zarroc Sheilvean'), 'Inventário do Nathaniel: sem duplicar o nome (o export já o traz)')

    // Shadow Weaver (Eldarion): armadura-roupa, aspectos Shadow e Luck, runas + Obscure + Dark Roads.
    const eld = party.eldarion
    const [sw] = relics.relicsOf(eld)
    ok(sw?.id === 'shadow-weaver' && sw.on?.kind === 'armor' && sw.on.clothing && sw.aspects.join() === 'Shadow,Luck', 'Eldarion: a relíquia é a Shadow Weaver (roupa que conta como armadura, Shadow e Luck)')
    ok(sw.gifts.map((g) => g.id).join() === 'armor-potency,resilient,obscure,dark-roads', 'Shadow Weaver: runas, Obscure e Dark Roads')
    ok(!sw.gifts[2].activation && sw.gifts[3].activation.cost === 2 && sw.gifts[3].tier === 'major', 'Shadow Weaver: Obscure é passiva; Dark Roads é de 2 ações')
    const cloak = eld.armor.find((a) => a.name === 'Shadow Weaver')
    eq(relics.relicNameOfArmor(eld, cloak), 'Shadow Weaver', 'Eldarion: a armadura aparece como Shadow Weaver')
    const cloakRow = inv.inventoryRows(eld).find((r) => r.name === 'Shadow Weaver')
    ok(cloakRow && ['Shadow', 'Luck'].every((t) => cloakRow.tags.includes(t)) && cloakRow.tags.includes('Roupa'), 'Inventário do Eldarion: tags de armadura, roupa e dos dois aspectos')
    // Toda relíquia ligada a uma arma ou armadura mostra as tags de aspecto no Inventário.
    for (const [slug, b] of Object.entries(party)) {
        for (const r of relics.relicsOf(b)) {
            if (!r.on || r.on.kind === 'item') continue
            const row = inv.inventoryRows(b).find((x) => x.name === (r.on.weapon ?? r.on.armor) || x.label.includes(r.name))
            ok(row && (r.aspects ?? []).every((t) => row.tags.includes(t)), `${slug}: ${r.name} lista as tags de aspecto no Inventário`)
        }
    }
}

// ── Enquadramento da imagem do token (Modo GM) ───────────────────────────────
const tf = tokenFit
eq(JSON.stringify(tf.sanitizeFit(undefined)), JSON.stringify(tf.DEFAULT_FIT), 'Sem campo: o padrão de sempre')
eq(JSON.stringify(tf.sanitizeFit({ x: 7, y: -3, z: 99 })), JSON.stringify({ x: 1, y: 0, z: 4 }), 'Valores fora da faixa são limitados')
eq(JSON.stringify(tf.sanitizeFit({ x: 'a', y: NaN, z: null })), JSON.stringify(tf.DEFAULT_FIT), 'Lixo vira o padrão')
ok(tf.isDefaultFit(tf.DEFAULT_FIT) && !tf.isDefaultFit({ x: 0.5, y: 0.5, z: 1.5 }), 'Só o centro sem ampliação é o padrão')
const st0 = tf.fitStyle(tf.DEFAULT_FIT, 1)
ok(st0.width === '100%' && st0.height === '100%' && st0.left === '0%' && st0.top === '0%', 'Padrão em imagem quadrada: preenche o círculo, sem deslocar')
const wide = tf.fitStyle(tf.DEFAULT_FIT, 2)
ok(wide.width === '200%' && wide.height === '100%' && wide.left === '-50%', 'Imagem larga: cobre o círculo e centra')
const zoomed = tf.fitStyle({ x: 0.25, y: 0.5, z: 2 }, 1)
eq(zoomed.width, '200%', 'Ampliação 2× dobra o tamanho')
eq(zoomed.left, '0%', 'Ponto a 25% com 2×: o limite da borda trava o deslocamento (sem canto vazio)')
eq(tf.sanitizeFit({ x: 0.5, y: 0.5, z: 1, url: 'https://x.public.blob.vercel-storage.com/monsters/a.webp' }).url, 'https://x.public.blob.vercel-storage.com/monsters/a.webp', 'A imagem enviada no mapa sobrevive à leitura')
eq(tf.sanitizeFit({ url: 42 }).url, undefined, 'URL que não é texto some')
eq(tf.sanitizeFit({ url: 'x'.repeat(700) }).url, undefined, 'URL enorme some')
ok(!tf.isDefaultFit({ x: 0.5, y: 0.5, z: 1, url: 'idb:abc' }), 'Com imagem própria o campo não é o padrão (precisa ficar gravado)')
eq(tf.clampFit({ x: 0.5, y: 0.5, z: 2, url: 'idb:abc' }, 1).url, 'idb:abc', 'O ajuste de limites não perde a imagem')
const edge = tf.clampFit({ x: 0, y: 1, z: 2 }, 1)
ok(edge.x === 0.25 && edge.y === 0.75, 'O ponto não passa de onde o círculo ainda está coberto')
const free = tf.fitStyle({ x: 0.7, y: 0.3, z: 2 }, 1)
eq(free.left, `${50 - 0.7 * 200}%`, 'O ponto escolhido cai no centro do círculo (x)')
eq(free.top, `${50 - 0.3 * 200}%`, 'O ponto escolhido cai no centro do círculo (y)')



// ── Vários raios numa rolagem só ─────────────────────────────────────────────
const bolt = av.variantFor('Blazing Bolt', 5, 3)
const atkParts = [{ label: 'Mítica', value: 20, kind: 'prof' }, { label: 'INT', value: 4, kind: 'ability' }]
const threeRays = rolls.raysRoll(ssWho, { name: 'Blazing Bolt', sub: 'rank 5', rays: Array.from({ length: bolt.rays }, () => ({ attackParts: atkParts, mythicDelta: null })), components: bolt.components })
eq(threeRays.rays.length, 3, 'Três ações: três raios na MESMA rolagem')
ok(!threeRays.check && !threeRays.damage, 'Os raios não deixam check/damage soltos no topo')
ok(threeRays.rays.every((ray) => ray.check.total === ray.check.d20 + 24 && ray.damage.parts[0].dice.length === 10), 'Cada raio tem o seu d20 e os seus 10d6')
ok(threeRays.rays.every((ray) => ray.damage.crit.total === 2 * ray.damage.total), 'O crítico dobra cada raio')
const rayTotalNow = threeRays.rays.reduce((n, r) => n + r.damage.total, 0)
eq(table.rayTotal(threeRays.rays), rayTotalNow, 'O total soma o dano de todos os raios')
eq(table.rayCritTotal(threeRays.rays), 2 * rayTotalNow, 'Todos críticos = o dobro do total')
ok(table.sanitizeTableRoll(threeRays) !== null, 'O cliente aceita a rolagem de raios')
ok(server.sanitizeRoll(threeRays) !== null, 'O servidor aceita a rolagem de raios (e cabe no teto de bytes)')
eq(JSON.stringify(server.sanitizeRoll(threeRays).rays), JSON.stringify(table.sanitizeTableRoll(threeRays).rays), 'Os dois sanitizadores deixam os raios iguais')
const cheat = JSON.parse(JSON.stringify(threeRays)); cheat.rays[1].check.total += 1
ok(table.sanitizeTableRoll(cheat) === null && server.sanitizeRoll(cheat) === null, 'Raio com a conta errada é recusado nos dois')
const emptyRays = { ...threeRays, rays: [] }
ok(table.sanitizeTableRoll(emptyRays) === null && server.sanitizeRoll(emptyRays) === null, 'Lista de raios vazia é recusada')
const manyRays = { ...threeRays, rays: Array.from({ length: 7 }, () => threeRays.rays[0]) }
ok(table.sanitizeTableRoll(manyRays) === null && server.sanitizeRoll(manyRays) === null, 'Mais de 6 raios é recusado')
ok(/3 raios/.test(table.rollSummaryText(threeRays)), 'O resumo para leitor de tela cita os raios')


// ── Correção do export do Pathbuilder: a Longsword do Nathaniel ──────────────
eq(nat.weapons[0].attack, 18, 'O JSON bruto do Nathaniel traz +18 (sem a potência)')
eq(normalizeBuild(nat).weapons[0].attack, 19, 'A ficha corrige para 10 + Perito 4 + FOR 4 + potência 1 = 19')
eq(normalizeBuild(normalizeBuild(nat)).weapons[0].attack, 19, 'Rodar de novo não soma o +1 outra vez')
eq(fixWeaponExports({ ...nat, weapons: [{ ...nat.weapons[0], attack: 19 }] }).weapons[0].attack, 19, 'Export já certo (19): a correção não age')
eq(fixWeaponExports({ ...nat, weapons: [{ ...nat.weapons[0], attack: 17 }] }).weapons[0].attack, 17, 'Só corrige quando falta EXATAMENTE 1')
eq(fixWeaponExports({ ...nat, weapons: [{ ...nat.weapons[0], display: 'Outra Espada' }] }).weapons[0].attack, 18, 'Só vale para a arma pelo nome')
eq(fixWeaponExports({ ...nat, name: 'Ghan Buri' }).weapons[0].attack, 18, 'Só vale para o personagem pelo nome')
for (const who of ['ceros', 'eldarion', 'ghan', 'brukuthur', 'thalos']) {
    eq(JSON.stringify(normalizeBuild(party[who]).weapons), JSON.stringify(normalizeSpellCasters(party[who]).weapons), `${who}: as armas ficam como o Pathbuilder mandou`)
}
const fixedSwing = strikes.weaponStrike(normalizeBuild(nat), normalizeBuild(nat).weapons[0], { kind: 'weapon', traits: ['Versatile P'], weaponType: 'melee' })
eq(strikes.planStrike(normalizeBuild(nat), fixedSwing, NO_MODIFIERS, opts()).attackTotal, 19, 'O Golpe do Nathaniel sai com +19')

// ── Magias de ação variável (1 a 3 ações) ────────────────────────────────────
const rg = av.actionRange
eq(JSON.stringify(rg('Single Action to Three Actions')), JSON.stringify({ min: 1, max: 3 }), '"Single Action to Three Actions" = 1..3')
eq(JSON.stringify(rg('Single Action to Two Actions')), JSON.stringify({ min: 1, max: 2 }), '"Single Action to Two Actions" = 1..2')
eq(JSON.stringify(rg('Single Action or Two Actions')), JSON.stringify({ min: 1, max: 2 }), '"Single Action or Two Actions" = 1..2')
eq(rg('Two Actions'), null, 'Ação fixa não tem faixa')
eq(rg('1'), null, '"1" não tem faixa')
eq(rg(undefined), null, 'Sem dado não tem faixa')
const vf = (name, rank, n) => av.variantFor(name, rank, n)
const diceOf = (v) => `${v.components[0].value.count}d${v.components[0].value.faces}${v.components[0].value.flat ? `+${v.components[0].value.flat}` : ''}`
eq(diceOf(vf('Heal', 1, 1)), '1d8', 'Heal 1 ação rank 1: 1d8')
eq(diceOf(vf('Heal', 3, 1)), '3d8', 'Heal 1 ação rank 3: 3d8')
eq(diceOf(vf('Heal', 3, 2)), '3d8+24', 'Heal 2 ações rank 3: 3d8 + 8 por rank')
eq(diceOf(vf('Heal', 3, 3)), '3d8', 'Heal 3 ações: sem o extra, só a área')
ok(/Emanação/.test(vf('Heal', 1, 3).notes.join(' ')), 'Heal com 3 ações diz que é emanação')
eq(vf('Heal', 1, 1).components[0].kind, 'healing', 'Heal é cura')
eq(vf('Harm', 2, 1).components[0].kind, 'damage', 'Harm é dano')
eq(diceOf(vf('Force Barrage', 1, 1)), '1d4+1', 'Force Barrage 1 ação: 1 projétil')
eq(diceOf(vf('Force Barrage', 1, 3)), '3d4+3', 'Force Barrage 3 ações: 3 projéteis')
eq(diceOf(vf('Magic Missile', 3, 2)), '4d4+4', 'Magic Missile rank 3, 2 ações: 2 × (1 + 1) projéteis')
eq(diceOf(vf('Blazing Bolt', 2, 1)), '2d6', 'Blazing Bolt rank 2, 1 ação: 2d6')
eq(diceOf(vf('Blazing Bolt', 2, 2)), '4d6', 'Blazing Bolt rank 2, 2 ações: 4d6')
eq(diceOf(vf('Blazing Bolt', 2, 3)), '4d6', 'Blazing Bolt rank 2, 3 ações: 4d6')
// Player Core p. 318: dados de cada acerto. O Thalos pode usar os dois ranks como assinatura.
for (const [rank, expected] of [[4, '8d6'], [5, '10d6']]) {
    const bolt = vf('Blazing Bolt', rank, 2)
    eq(diceOf(bolt), expected, `Blazing Bolt rank ${rank}, 2 ações: ${expected} por raio`)
    eq(bolt.rays, 2, `Blazing Bolt rank ${rank}, 2 ações: até dois alvos diferentes`)
}
eq(diceOf(vf('Scorching Ray', 3, 1)), '3d6', 'Scorching Ray rank 3, 1 ação: +1d6')
eq(diceOf(vf('Scorching Ray', 3, 2)), '6d6', 'Scorching Ray rank 3, 2 ações: +2d6')
eq([1, 2, 3].map((n) => vf('Blazing Bolt', 2, n).rays).join(','), '1,2,3', 'Um raio por ação')
eq(vf('Blazing Bolt', 5, 2).components[0].types[0], 'fire', 'Blazing Bolt é fogo')
eq([1, 2, 3].map((n) => diceOf(vf('Ki Blast', 3, n))).join(','), '2d6,3d6,4d6', 'Ki Blast rank 3: 2d6/3d6/4d6')
eq([1, 2, 3].map((n) => diceOf(vf('Qi Blast', 4, n))).join(','), '3d6,5d6,6d6', 'Qi Blast rank 4: +1d6 (1 ação) ou +2d6')
eq([1, 2, 3].map((n) => diceOf(vf('Disorienting Flash', 2, n))).join(','), '1d10,2d10,2d10', 'Disorienting Flash rank 2')
eq([1, 2, 3].map((n) => diceOf(vf('Disorienting Flash', 3, n))).join(','), '2d10,3d10,3d10', 'Disorienting Flash rank 3: +1d10 em todas')
eq([1, 2].map((n) => diceOf(vf('Concordant Choir', 1, n))).join(','), '1d4,2d4', 'Concordant Choir rank 1')
eq([1, 2].map((n) => diceOf(vf('Concordant Choir', 2, n))).join(','), '2d4,4d4', 'Concordant Choir rank 2: +1d4 / +2d4')
eq(diceOf(vf('Rebuke Death', 4, 2)), '3d6', 'Rebuke Death rank 4: 3d6 por alvo')
eq(diceOf(vf('Rebuke Death', 6, 1)), '5d6', 'Rebuke Death rank 6: +1d6 por rank')
eq(av.variantFor('Fireball', 3, 2), null, 'Fora do catálogo: sem regra própria')
eq(JSON.stringify(vf('Heal', 2, 2).components.map((c) => c.id)), JSON.stringify(vf('Heal', 2, 2).components.map((c) => c.id)), 'Os ids são estáveis a cada chamada')
ok(vf('Heal', 2, 2).components[0].id === 9500, 'O id vem da posição (a seleção do jogador sobrevive ao render)')
eq(spellstrike.spellstrikeIssue({ name: 'Blazing Bolt', actions: 'Single Action to Three Actions', traits: ['attack', 'fire'], description: 'x' }), null, 'Blazing Bolt serve no Spellstrike (1 ou 2 ações)')
ok(spellstrike.spellstrikeIssue({ name: 'X', actions: 'Two Actions to Three Actions', traits: ['attack'], description: 'x' }) !== null || av.actionRange('Two Actions to Three Actions').min === 2, 'Faixa 2 a 3 ainda cabe com 2 ações')

// Magias de assinatura: o Pathbuilder não as exporta, o catálogo casa pelo nome do personagem.
{
    const { signatureSpellsFor } = await import('../src/modules/character-viewer/signatureSpells.ts')
    const psychic = party.thalos.spellCasters.find((c) => c.name === 'Psychic')
    const aero = party.thalos.spellCasters.find((c) => c.name === 'Aeromancer')
    eq(JSON.stringify(signatureSpellsFor(party.thalos, psychic)), JSON.stringify(['Breathe Fire', 'Blazing Bolt', 'Fireball', 'Ice Storm', 'Howling Blizzard']), 'Thalos: cinco magias de assinatura')
    eq(signatureSpellsFor(party.thalos, aero).length, 0, 'Bloco inato não tem assinatura')
    eq(signatureSpellsFor(party.ghan, party.ghan.spellCasters?.[0] ?? { name: 'x', spellcastingType: 'spontaneous' }).length, 0, 'Outro personagem não herda a lista')
    const known = new Set(psychic.spells.flatMap((l) => l.list))
    ok(signatureSpellsFor(party.thalos, psychic).every((n) => known.has(n)), 'Toda assinatura está no repertório do Thalos')
}

// Tratar Ferimentos: CDs por proficiência, graus de sucesso e a cura de cada um.
{
    const tw = await import('../src/modules/character-viewer/treatWounds.ts')
    eq(tw.availableOptions(0).length, 0, 'Destreinado em Medicina não trata ferimentos')
    eq(tw.availableOptions(2).map((o) => o.dc).join(','), '15', 'Treinado: só CD 15')
    eq(tw.availableOptions(6).map((o) => o.dc).join(','), '15,20,30', 'Mestre: CD 15, 20 e 30')
    eq(tw.availableOptions(8).map((o) => `${o.dc}+${o.bonus}`).join(','), '15+0,20+10,30+30,40+50', 'Lendário: bônus 0/10/30/50')
    eq(tw.degreeOf(10, 20, 20), 'success', 'Igual à CD é sucesso')
    eq(tw.degreeOf(10, 30, 20), 'critSuccess', 'CD+10 é sucesso crítico')
    eq(tw.degreeOf(10, 19, 20), 'failure', 'Um abaixo da CD é falha')
    eq(tw.degreeOf(10, 10, 20), 'critFailure', 'CD−10 é falha crítica')
    eq(tw.degreeOf(20, 19, 20), 'success', 'd20 natural 20 sobe um grau')
    eq(tw.degreeOf(1, 20, 20), 'failure', 'd20 natural 1 desce um grau')
    const opt20 = tw.TREAT_WOUNDS_OPTIONS[1]
    const good = tw.treatWoundsOutcome({ total: 12 }, 10, opt20)
    ok(good.degree === 'success' && good.dice.count === 2 && good.flat === 10, 'Sucesso na CD 20: 2d8 + 10')
    const crit = tw.treatWoundsOutcome({ total: 12 }, 18, opt20)
    ok(crit.degree === 'critSuccess' && crit.dice.count === 4 && crit.flat === 10, 'Crítico: 4d8 + 10')
    const bad = tw.treatWoundsOutcome({ total: 0 }, 5, opt20)
    ok(bad.degree === 'critFailure' && !bad.dice.heals && bad.flat === 0, 'Falha crítica: 1d8 de dano, sem bônus')
    eq(tw.treatWoundsOutcome({ total: 12 }, 5, opt20).dice, null, 'Falha simples: nada')
    const who = { by: 'T', slug: 't', color: '#E0531F' }
    let healBad = 0
    let healSeen = 0
    for (let i = 0; i < 200; i++) {
        const r = rolls.treatWoundsRoll(who, [{ label: 'Medicina', value: 12, kind: 'prof' }], opt20)
        if (!r.roll.free) continue
        healSeen += 1
        const k = r.roll.free.dice.length
        if (r.delta > 0 && !(r.delta === r.roll.free.total && r.roll.free.flat === 10 && (k === 2 || k === 4))) healBad += 1
        else if (r.delta <= 0 && !(r.delta === -r.roll.free.total && k === 1 && r.roll.free.flat === 0)) healBad += 1
    }
    ok(healBad === 0, 'Cura e dano rolados fecham com o delta em 200 rolagens')
    ok(healSeen > 0, 'O laço de cura conferiu ao menos uma rolagem com dados (não passou vazio)')
        const o20 = tw.TREAT_WOUNDS_OPTIONS[1]
        const who2 = { by: 'T', slug: 't', color: '#E0531F' }
        eq(tw.healActionCost('battle'), 1, 'Battle Medicine custa 1 ação')
        eq(tw.healActionCost('treat'), 0, 'Tratar Ferimentos não gasta ação (10 minutos)')
        const bm = tw.treatWoundsOutcome({ total: 12 }, 10, o20, { mode: 'battle' })
        ok(bm.dice.heals && !bm.removesWounded, 'Battle Medicine cura mas NÃO tira Ferido')
        const tr = tw.treatWoundsOutcome({ total: 12 }, 10, o20, { mode: 'treat' })
        ok(tr.removesWounded, 'Tratar Ferimentos tira Ferido no sucesso')
        eq(tw.treatWoundsOutcome({ total: 0 }, 5, o20, { mode: 'treat' }).removesWounded, false, 'Falha crítica não tira Ferido')
        eq(tw.treatWoundsOutcome({ total: 12 }, 10, o20, { mode: 'treat', risky: true }).degree, 'critSuccess', 'Risky Surgery: sucesso vira crítico')
        eq(tw.treatWoundsOutcome({ total: 12 }, 10, o20, { mode: 'battle', risky: true }).degree, 'success', 'Risky Surgery não vale no Battle Medicine')
        eq(tw.treatWoundsOutcome({ total: 0 }, 12, o20, { mode: 'treat', risky: true }).degree, 'failure', 'Risky Surgery não salva falha')
        let surgeryBad = 0
        let surgerySeen = 0
        for (let i = 0; i < 200; i++) {
            const r = rolls.treatWoundsRoll(who2, [{ label: 'Medicina', value: 12, kind: 'prof' }], o20, null, { mode: 'treat', hour: true, risky: true })
            const f = r.roll.free
            const sum = f ? f.dice.reduce((n, d) => n + d.value, 0) : 0
            if (f) surgerySeen += 1
            if (f && sum + f.flat !== f.total) surgeryBad += 1
            if (f && r.delta > 0 && !(r.delta === 2 * sum + 20 && r.delta === f.total)) surgeryBad += 1
            if (!(r.selfDamage >= 1 && r.selfDamage <= 8 && r.roll.damage.total === r.selfDamage)) surgeryBad += 1
            if (!(r.roll.note.length <= 300)) surgeryBad += 1
        }
        ok(surgeryBad === 0, 'Cirurgia arriscada: parcela em dobro, cura de 1 hora, 1d8 cortante e nota cabem em 200 rolagens')
        ok(surgerySeen > 0, 'O laço da cirurgia conferiu ao menos uma cura rolada (não passou vazio)')
}

// Economia de uma conjuração: tempo de conjuração e o casamento entre rolar e marcar o slot.
{
    const sc = await import('../src/modules/character-viewer/spellCast.ts')
    const t = (x) => JSON.stringify(sc.castTimeOf(x))
    eq(t('Single Action'), '{"kind":"actions","n":1}', 'Single Action = 1 ação')
    eq(t('Two Actions'), '{"kind":"actions","n":2}', 'Two Actions = 2 ações')
    eq(t('Three Actions'), '{"kind":"actions","n":3}', 'Three Actions = 3 ações')
    eq(t('Reaction'), '{"kind":"reaction"}', 'Reaction gasta a reação')
    eq(t('Free Action'), '{"kind":"free"}', 'Ação livre não gasta')
    eq(t('Single Action to Three Actions'), '{"kind":"variable","min":1,"max":3}', 'Ação variável 1 a 3')
    eq(t('Two Actions or Three Actions'), '{"kind":"variable","min":2,"max":3}', 'Ação variável 2 ou 3')
    eq(t('10 minutes'), '{"kind":"long"}', '10 minutos não cabe no turno')
    eq(t('Two Actions to 2 rounds'), '{"kind":"long"}', 'Ação + rodadas é conjuração longa')
    eq(t(undefined), '{"kind":"unknown"}', 'Sem descrição: desconhecido')

    sc.resetCastLedger()
    const T = 1_000_000
    eq(sc.pairCast('Heal', 'roll', T), false, 'Rolar sem marcação paga')
    eq(sc.pairCast('heal', 'mark', T + 5000), true, 'Marcar o slot logo depois é a mesma conjuração (sem repetir)')
    eq(sc.pairCast('Heal', 'mark', T + 6000), false, 'Uma segunda marcação já é outra conjuração')
    eq(sc.pairCast('Heal', 'roll', T + 7000), true, 'Rolar depois de marcar é a mesma conjuração')
    // Duas conjurações rolando e marcando: paga duas, nunca quatro.
    sc.resetCastLedger()
    const paid = [sc.pairCast('Fireball', 'roll', T), sc.pairCast('Fireball', 'roll', T + 1), sc.pairCast('Fireball', 'mark', T + 2), sc.pairCast('Fireball', 'mark', T + 3)].filter((x) => !x).length
    eq(paid, 2, 'Duas conjurações = duas cobranças (rolar+marcar não duplica)')
    sc.resetCastLedger()
    sc.pairCast('Guidance', 'mark', T)
    eq(sc.pairCast('Guidance', 'roll', T + 91_000), false, 'Crédito velho expira e não engole a próxima conjuração')
    sc.resetCastLedger()
}

// Reações do Shield Block: com o Quick Shield Block a extra (só dele) vai primeiro.
{
    const none = acts.NO_ACTIONS
    eq(acts.blockReactionSource(none, true), 'shield', 'Quick Shield Block: a reação extra paga o primeiro bloqueio')
    const first = acts.spendBlockReaction(none, true)
    ok(first.stored.shieldReacted && !first.stored.reacted, 'O primeiro bloqueio não toca a reação normal')
    const second = acts.spendBlockReaction(first.stored, true)
    eq(second.source, 'normal', 'O segundo bloqueio sai da reação normal')
    ok(second.stored.reacted && second.stored.shieldReacted, 'Depois dos dois bloqueios, as duas estão gastas')
    eq(acts.spendBlockReaction(second.stored, true).source, 'none', 'Sem reação sobrando: avisa, não impede')
    eq(acts.blockReactionSource(none, false), 'normal', 'Sem o talento, o bloqueio gasta a reação normal')
    eq(acts.blockReactionSource({ ...none, reacted: true }, false), 'none', 'Sem o talento e já reagiu: nenhuma')
    eq(acts.blockReactionSource({ ...none, reacted: true }, true), 'shield', 'Reagiu em outra coisa: a extra ainda cobre o bloqueio')
    ok(!acts.newTurn(1).shieldReacted && !acts.newTurn(1).reacted, 'Turno novo devolve as duas reações')
    ok(acts.sanitizeActions({ used: 1, shieldReacted: true }).shieldReacted, 'A reação extra sobrevive à mesa')
    ok(!acts.isActionsEmpty({ ...none, shieldReacted: true }), 'Reação extra gasta não é estado vazio')
}

// Atividades de talentos: o custo vem da AON (pacotes de descrição), não de catálogo.
{
    const act = await import('../src/modules/character-viewer/activities.ts')
    const sc = await import('../src/modules/character-viewer/spellCast.ts')
    const bundle = (slug) => JSON.parse(readFileSync(new URL(`../public/descriptions/${slug}.json`, import.meta.url), 'utf8')).entries
    const bruk = bundle('brukuthur-the-barbarian-android')
    const info = (entries, name) => act.activityOf(name, entries.feat[name] ?? entries.special[name])
    const lbl = (i) => (i ? act.costLabel(i) : null)
    eq(lbl(info(bruk, 'Sudden Charge')), '2 ações', 'Sudden Charge: 2 ações')
    ok(info(bruk, 'Sudden Charge').includesStrike, 'Sudden Charge inclui um Golpe')
    eq(lbl(info(bruk, 'Terrifying Howl')), '1 ação', 'Terrifying Howl: 1 ação')
    ok(!info(bruk, 'Terrifying Howl').includesStrike, 'Terrifying Howl não inclui Golpe')
    eq(lbl(info(bruk, 'Quick Reversal')), '1 ação', 'Quick Reversal: 1 ação (inclui 2 Golpes)')
    ok(!info(bruk, 'Flip').includesStrike, 'Reação com Golpe não deixa Golpe pago (o Golpe da reação é outro caminho)')
    eq(info(bruk, 'Rage'), null, 'Rage tem caminho próprio (RageBar)')
    eq(info(bruk, 'Rewrite Fate'), null, 'Rewrite Fate é o ✦ dos diálogos')
    eq(info(bruk, 'Divert Destiny'), null, 'Divert Destiny tem caminho próprio')
    eq(info(bruk, 'Toughness'), null, 'Talento passivo não ganha botão')
    eq(info(bruk, 'Godspeed'), null, 'Godspeed tem a faixa mítica própria')
    eq(act.activityOf('Nimble Dodge', { actions: 'Reaction', traits: ['Rogue'], description: 'x' }).time.kind, 'reaction', 'Nimble Dodge gasta a reação')
    eq(act.activityOf('Kip Up', { actions: 'Free Action', traits: [], description: 'x' }), null, 'Ação livre sem ponto nem limite não ganha botão')
    ok(act.activityOf('Ex', { actions: 'Free Action', traits: [], description: 'x', frequency: 'uma vez por dia' }).daily, 'Ação livre diária ganha botão')
    ok(act.spendsMythicPoint({ traits: ['Mythic'], description: 'Gaste um Ponto Mítico; ...' }), 'Reconhece "Gaste um Ponto Mítico"')
    ok(act.spendsMythicPoint({ traits: ['Mythic'], description: 'Spend a Mythic Point to cast' }), 'Reconhece "Spend a Mythic Point"')
    ok(!act.spendsMythicPoint({ traits: ['Fighter'], description: 'Gaste um Ponto Mítico' }), 'Sem o traço Mythic não é talento mítico')
    // O Golpe que a atividade pagou: só o PRÓXIMO Golpe não cobra, e o crédito expira.
    sc.resetCastLedger()
    const T0 = 5_000_000
    eq(sc.takePrepaidStrike(T0), false, 'Sem atividade, o Golpe cobra')
    sc.prepayStrike(T0)
    ok(sc.hasPrepaidStrike(T0 + 1000), 'Há um Golpe pago')
    eq(sc.takePrepaidStrike(T0 + 1000), true, 'O primeiro Golpe depois da atividade não cobra')
    eq(sc.takePrepaidStrike(T0 + 2000), false, 'O segundo já cobra')
    sc.prepayStrike(T0)
    eq(sc.takePrepaidStrike(T0 + 120_000), false, 'O Golpe pago expira em 90 s')
    sc.resetCastLedger()
}

// ✦ estrito: cada contexto só oferece o ponto se um talento da ficha permitir.
{
    const mu = await import('../src/modules/character-viewer/mythicUse.ts')
    const sk = await import('../src/modules/character-viewer/skillActions.ts')
    const opt = (who, ctx) => mu.mythicOptionFor(party[who], ctx)?.feat ?? null
    // Golpe: só com Mythic Strike (Ceros, Eldarion, Ghan).
    for (const who of ['ceros', 'eldarion', 'ghan']) eq(opt(who, 'strike'), 'Mythic Strike', `${who}: ✦ no Golpe pelo Mythic Strike`)
    for (const who of ['brukuthur', 'nathaniel', 'thalos']) eq(opt(who, 'strike'), null, `${who}: sem Mythic Strike, sem ✦ no Golpe`)
    // Ataque de magia nunca (Mythic Magic já é mítico).
    for (const who of Object.keys(party)) eq(opt(who, 'spell-attack'), null, `${who}: sem ✦ no ataque de magia`)
    // Perícia e salvaguarda: Rewrite Fate, todo mundo tem.
    for (const who of Object.keys(party)) eq(opt(who, 'check'), 'Rewrite Fate', `${who}: ✦ nos testes pelo Rewrite Fate`)
    // Iniciativa e Sense Motive (Percepção): só o Ears; o Rewrite Fate é de perícia e salvaguarda (War of Immortals pg. 78).
    for (const who of ['brukuthur', 'ghan', 'nathaniel']) eq(opt(who, 'initiative'), 'Ears that Hear the Truth', `${who}: ✦ da Percepção de iniciativa é o Ears`)
    for (const who of ['ceros', 'eldarion', 'thalos']) {
        eq(opt(who, 'initiative'), null, `${who}: sem Ears, a Percepção de iniciativa não tem ✦`)
        eq(opt(who, 'sense-motive'), null, `${who}: sem Ears, o Sense Motive não tem ✦`)
        eq(opt(who, 'perception'), null, `${who}: Percepção comum não tem Rewrite Fate`)
        eq(opt(who, 'initiative-skill'), 'Rewrite Fate', `${who}: iniciativa por perícia é teste de perícia: Rewrite Fate`)
    }
    eq(opt('eldarion', 'jump'), 'Feet that Stride the Sky', 'Eldarion: ✦ no salto pelo Feet')
    eq(opt('ceros', 'swim'), 'Arms that Cut the Waves', 'Ceros: ✦ na natação pelo Arms')
    eq(opt('ghan', 'jump'), 'Rewrite Fate', 'Ghan: salto sem Feet cai no Rewrite Fate')
    // Seletor de ação de perícia.
    const find = (en, id) => sk.skillActionsFor(en).find((a) => a.id === id)
    eq(find('Intimidation', 'demoralize')?.actions, 1, 'Demoralize: 1 ação')
    eq(find('Athletics', 'high-jump')?.actions, 2, 'High Jump: 2 ações')
    eq(find('Athletics', 'high-jump')?.mythic, 'jump', 'High Jump libera o ✦ do salto')
    eq(find('Thievery', 'lock')?.actions, 2, 'Pick a Lock: 2 ações')
    eq(sk.skillActionsFor('Warfare Lore').map((a) => a.id).join(), 'recall,earn-income', 'Saber: Recall Knowledge e Earn Income')
    eq(sk.skillActionsFor('Fortitude').length, 0, 'Salvaguarda não é ação de perícia')
    // Unbelievably Believable (Loki, Arton 1515): ✦ em Mentir, Causar Impressão, Pedir e Coletar Informações.
    const loki = parseCharacterJson(JSON.parse(readFileSync(new URL('../public/characters/loki7.json', import.meta.url))))
    eq(mu.mythicOptionFor(loki, 'influence')?.feat, 'Unbelievably Believable', 'Loki: ✦ de influência pelo Unbelievably Believable')
    eq(mu.mythicOptionFor(loki, 'initiative')?.feat, 'Ears that Hear the Truth', 'Loki: ✦ da iniciativa pelo Ears')
    eq(opt('thalos', 'influence'), 'Rewrite Fate', 'Thalos: sem o talento, influência cai no Rewrite Fate')
    for (const [en, id] of [['Deception', 'lie'], ['Diplomacy', 'request'], ['Diplomacy', 'make-impression'], ['Diplomacy', 'gather-information']]) {
        eq(find(en, id)?.mythic, 'influence', `${id} libera o ✦ de influência`)
    }
    eq(find('Diplomacy', 'make-impression')?.actions, 0, 'Make an Impression não gasta ação (1 minuto)')
    eq(find('Diplomacy', 'request')?.actions, 1, 'Request continua custando 1 ação')
}

// Talentos míticos do turno: quem tem o quê, e o Godspeed (Acelerado + 3 m).
{
    const mf = await import('../src/modules/character-viewer/mythicFeats.ts')
    const names = (who) => mf.mythicFeatsOf(party[who]).map((f) => f.id).join(',')
    eq(names('thalos'), 'correct-the-story,arc-of-destruction,become-destiny,weve-met-before', 'Thalos: Correct, Arc, Become Destiny e We\'ve Met Before')
    eq(names('nathaniel'), 'godspeed', 'Nathaniel: só o Godspeed')
    eq(names('brukuthur'), 'godspeed,correct-the-story', 'Brukuthur: Godspeed e Correct the Story')
    eq(names('ghan'), 'correct-the-story', 'Ghan: Correct the Story')
    const base = computeConditionModifiers({}, 10)
    eq(mf.withGodspeed(base, true).total.speed - base.total.speed, 10, 'Godspeed soma 10 pés de status')
    eq(mf.withGodspeed(base, false), base, 'Godspeed desligado não mexe nos modificadores')
    const quick = computeConditionModifiers(mf.godspeedConditions(true), 10)
    ok(acts.actionBudget(quick).quick, 'Godspeed liga o Acelerado: a faixa de Ações ganha a ação extra')
    ok(!acts.actionBudget(base).quick, 'Sem Godspeed, sem ação extra')
    eq(JSON.stringify(mf.MYTHIC_FEATS.find((f) => f.id === 'correct-the-story').info.time), '{"kind":"reaction"}', 'Correct the Story gasta a reação')
}

// Regra compartilhada com a mesa: os DOIS sanitizadores aceitam e recusam o mesmo.
{
    const shares = await import('../src/services/tableShare.ts')
    const good = {
        id: 'abc-123', at: 1, by: 'Thalos', slug: 'thalos', color: '#336699', type: 'spell', name: 'Fireball', level: 5,
        caster: { name: 'Psychic', dc: 29, attack: 19, tradition: 'occult' },
    }
    const both = (s) => [shares.sanitizeTableShare(s), server.sanitizeShare(s)]
    for (const out of both(good)) {
        eq(out?.level, 5, 'compartilhamento: rank da magia')
        eq(out?.caster?.dc, 29, 'compartilhamento: CD de quem conjura')
    }
    for (const out of both({ ...good, type: 'item' })) {
        ok(out && out.level === undefined && out.caster === undefined, 'item não leva rank nem conjurador')
    }
    for (const out of both({ ...good, caster: { name: 'X', dc: 500, attack: 1 } })) {
        ok(out && out.caster === undefined, 'conjurador inválido sai, o compartilhamento fica')
    }
    for (const out of both({ ...good, level: 31 })) ok(out && out.level === undefined, 'rank fora da faixa sai')
    const badShares = [
        ['tipo desconhecido', { ...good, type: 'weapon' }],
        ['nome vazio', { ...good, name: '  ' }],
        ['nome com quebra de linha', { ...good, name: 'Fire\nball' }],
        ['nome com 121 caracteres', { ...good, name: 'x'.repeat(121) }],
        ['cor que não é hex', { ...good, color: 'red' }],
        ['id com maiúscula', { ...good, id: 'ABC' }],
    ]
    for (const [why, s] of badShares) {
        ok(shares.sanitizeTableShare(s) === null, `cliente recusa o compartilhamento: ${why}`)
        ok(server.sanitizeShare(s) === null, `servidor recusa o compartilhamento: ${why}`)
    }
    // O que o GM mostra pelo diário: a referência é obrigatória.
    const handout = { id: 'h-1', at: 1, by: 'GM', color: '#7e611d', type: 'handout', name: 'Carta do barão', ref: 'h-1' }
    for (const out of both(handout)) eq(out?.ref, 'h-1', 'handout leva a referência do que foi mostrado')
    for (const out of both({ ...handout, ref: undefined })) ok(out === null, 'handout sem referência é recusado')
    for (const out of both({ ...handout, ref: 'X/Y' })) ok(out === null, 'handout com referência inválida é recusado')
    for (const out of both({ ...good, ref: 'h-1' })) ok(out && out.ref === undefined, 'só o handout leva referência')
    const handler = await import('../api/_lib/roll-handler.js')
    const posted = await handler.handleRollRequest('casa-do-gordo', 'POST', {}, { action: 'share-add', share: handout }, {})
    eq(posted.status, 400, 'o share-add do cliente não cria handout (só o journal-reveal, que confere o GM)')
}

// ── O tamanho que o Pathbuilder lista entre as características não vira habilidade ──
{
    const base = normalizeBuild({ name: 'T', level: 1, specials: ['Medium', 'Spellstrike', 'Large'], spellCasters: [], weapons: [] })
    eq(base.specials.join(','), 'Spellstrike', 'tamanho ("Medium", "Large") sai das habilidades — na AON, "Medium" é a classe do médium')
}

// ── Nome próprio das armas e ataques: só apresentação, com chave estável ──
{
    const { sanitizeAttackNames, weaponNameKey, unarmedNameKey, MAX_NAME_LENGTH, MAX_NAMES } = attackNames
    const dagger = { name: 'Dagger' }, dagger2 = { name: 'Dagger' }, bow = { name: 'Longbow' }
    const build = { weapons: [dagger, bow, dagger2] }
    eq(weaponNameKey(build, dagger), 'w:dagger#0', 'primeira Dagger')
    eq(weaponNameKey(build, dagger2), 'w:dagger#1', 'segunda Dagger é outro apelido')
    eq(weaponNameKey(build, bow), 'w:longbow#0', 'a chave não depende do `display` (runa nova não perde o apelido)')
    eq(unarmedNameKey('fist'), 'u:fist', 'chave do desarmado')
    const clean = sanitizeAttackNames({ 'w:a#0': '  Fenrir  ', 'w:b#0': '   ', 'w:c#0': 7, 'w:d#0': 'x'.repeat(200) })
    eq(JSON.stringify(Object.keys(clean)), '["w:a#0","w:d#0"]', 'vazio e não-texto saem')
    eq(clean['w:a#0'], 'Fenrir', 'apara os espaços')
    eq(clean['w:d#0'].length, MAX_NAME_LENGTH, 'corta no teto')
    eq(Object.keys(sanitizeAttackNames(Object.fromEntries(Array.from({ length: 80 }, (_, i) => [`w:${i}#0`, 'n'])))).length, MAX_NAMES, 'teto de apelidos por ficha')
    eq(Object.keys(sanitizeAttackNames([1, 2])).length, 0, 'array não é o formato')
    // Com apelido, o título leva o apelido e o `sub` leva o nome completo (runas, material), nas duas validações.
    const full = '+1 Striking Decaying Cold Iron (Low-Grade) Special Unarmed (1d6)'
    const named = { ...ghanStrike, label: 'Punho do Dragão', detail: full }
    const nr = rolls.strikeRoll(who, named, strikes.planStrike(party.ghan, named, NO_MODIFIERS, opts()), null, 'ágil')
    eq(nr.title, 'Golpe — Punho do Dragão', 'o título é o apelido')
    eq(nr.sub, `${full} · ágil`, 'o nome completo vai no sub, antes do resto')
    eq(table.sanitizeTableRoll(nr)?.sub, nr.sub, 'cliente guarda o sub inteiro')
    eq(server.sanitizeRoll(nr)?.sub, nr.sub, 'servidor guarda o sub inteiro')
    eq(named.name, ghanStrike.name, 'o `name` do Strike (regras) não é tocado')
    const plain = rolls.strikeRoll(who, ghanStrike, strikes.planStrike(party.ghan, ghanStrike, NO_MODIFIERS, opts()), null)
    eq(plain.sub, undefined, 'sem apelido, nada muda no sub')
}

// ── O nome do traço de arma (para buscar a regra): cliente e servidor fazem a mesma conta ──
{
    const { traitName, traitLabel, TRAIT_PT } = await import('../src/modules/character-viewer/weaponTraits.ts')
    const { weaponTraitName, TRAIT_PT: SERVER_PT } = await import('../api/_lib/rule-core.js')
    eq(JSON.stringify(TRAIT_PT), JSON.stringify(SERVER_PT), 'o vocabulário de traços é o mesmo no cliente e no servidor')
    // O chip em português: nome do vocabulário (ou o do servidor), o resto traduzido (pés → metros, S → C).
    eq(traitLabel('Deadly d10'), 'Letal d10', 'Deadly d10')
    eq(traitLabel('Fatal 1d10', 'fatal'), 'Fatal 1d10', 'Fatal usa o nome do servidor')
    eq(traitLabel('Volley 30 ft.', 'salva'), 'Salva 9 m', 'Volley 30 ft. → 9 m')
    eq(traitLabel('Thrown 10 ft.'), 'Arremesso 3 m', 'Thrown 10 ft. → 3 m')
    eq(traitLabel('Thrown 5 ft.'), 'Arremesso 1,5 m', '5 ft. → 1,5 m')
    eq(traitLabel('Versatile S'), 'Versátil C', 'Versatile S → C (cortante)')
    eq(traitLabel('Versatile P'), 'Versátil P', 'Versatile P fica')
    eq(traitLabel('Twin (Sheath)', 'gêmea'), 'Gêmea (Sheath)', 'Twin com o nome do servidor')
    eq(traitLabel('agile'), 'Ágil', 'minúsculo do desarmado')
    eq(traitLabel('Parry'), 'Parry', 'sem vocabulário nem nome do servidor, fica o da AON')
    const cases = {
        'Deadly d10': 'Deadly', 'Fatal 1d10': 'Fatal', 'Volley 30 ft.': 'Volley', 'Versatile S': 'Versatile',
        'Twin (Sheath)': 'Twin', 'Thrown 10 ft.': 'Thrown', 'Two-Hand d10': 'Two-Hand', 'Modular B, P, or S': 'Modular',
        'Agile': 'Agile', 'Reload 1': 'Reload',
    }
    for (const [raw, want] of Object.entries(cases)) {
        eq(traitName(raw), want, `traço "${raw}" no cliente`)
        eq(weaponTraitName(raw), want, `traço "${raw}" no servidor`)
    }
}

// ── A AON difusa devolvia outra coisa: só vale o acerto de nome COMPATÍVEL (cliente e servidor iguais) ──
{
    const server = await import('../api/_lib/aon-parse.js')
    const client = await import('../src/services/descriptions.ts')
    // [pedido, achado, categoria do achado, é item?]
    const same = [
        ['Cognitive Crossover', "Kreighton's Cognitive Crossover", 'feat'], ['Flip', 'Farabellus Flip', 'feat'],
        ['Aeromancer', 'Shory Aeromancer', 'feat'], ['Studious Spell: Blur', 'Studious Spell', 'class-feature'],
        ['Assurance (Athletics)', 'Assurance', 'feat'], ['Scent (imprecise) 30 feet', 'Scent', 'creature-ability'],
        ['Frostbite (Amped)', 'Frostbite', 'spell'], ['Domain: Void', 'Void', 'domain'], ['Second Doctrine', 'Doctrine', 'class-feature'],
        ["Hunter's Edge: Precision", "Hunter's Edge", 'class-feature'], ['Storm Order', 'Storm', 'druidic-order'],
        ['Unique Cantrip: Imaginary Weapon', 'Imaginary Weapon', 'spell'], ['Staff of Healing (Greater)', 'Staff of Healing (Greater)', 'equipment', true],
        ['Box of Unspoiling II', 'Box of Unspoiling (Type II)', 'equipment', true], ['Weapon Expertise (Magus)', 'Weapon Expertise', 'class-feature'],
        ['Longbow', 'longbow', 'weapon', true],
    ]
    const other = [
        ['Reincarnation Feat', 'Feast', 'feat'], ['Emotionally Unaware', 'Master Strike', 'class-feature'],
        ['Basic Finisher', 'Exemplary Finisher', 'class-feature'], ['Thief Racket', "Rogue's Racket", 'class-feature'],
        ["Card Sharp's Escape", 'Escape', 'action'], ['Basic Finisher', 'Finisher', 'trait'], ['Thief Racket', 'Thief', 'class-sample'],
        ['Standard Cantrip: Shield (Archetype)', 'Cantrip', 'trait'], ['Spellbook', 'Spellbook Prodigy', 'feat'],
        ['Giant Instinct Specialization Ability', 'Instinct', 'class-feature'], ['Shadow Weaver', 'Shadow (Major)', 'item-bonus', true],
        ['Shadow Weaver', 'Shadow', 'bloodline', true], ['Shadow Weaver', 'Weaver', 'background', true],
        ['Wish for Luck', 'Instant Manifestation', 'class-feature'], ['Box of Unspoiling II', 'Armor of Fury', 'equipment', true],
    ]
    for (const [a, b, cat, item] of same) {
        ok(server.namesCompatible(a, b, cat, !!item), `servidor: "${b}" serve para "${a}"`)
        ok(client.namesCompatible(a, b, cat, !!item), `cliente: "${b}" serve para "${a}"`)
    }
    for (const [a, b, cat, item] of other) {
        ok(!server.namesCompatible(a, b, cat, !!item), `servidor: "${b}" NÃO serve para "${a}"`)
        ok(!client.namesCompatible(a, b, cat, !!item), `cliente: "${b}" NÃO serve para "${a}"`)
    }
    // Característica que várias classes têm: vale a da classe; entre as compatíveis, a remaster.
    const cls = (name, klass, legacy) => ({ _source: { name, class: [klass], ...(legacy ? { remaster_id: ['x'] } : {}) } })
    eq(server.pickBestHit([cls('Weapon Expertise', 'Druid'), cls('Weapon Expertise', 'Magus', true), cls('Weapon Expertise', 'Magus')], 'Weapon Expertise', 'Magus')?._source.class[0], 'Magus', 'a da classe do personagem')
    ok(!server.pickBestHit([cls('Weapon Expertise', 'Druid'), cls('Weapon Expertise', 'Magus', true), cls('Weapon Expertise', 'Magus')], 'Weapon Expertise', 'Magus')?._source.remaster_id, 'e a remaster dela')
    eq(server.pickBestHit([cls('Fortitude Expertise', 'Bard')], 'Fortitude Expertise', 'Psychic')?._source.class[0], 'Bard', 'sem a da classe, vale a que houver')
    const { specialLookupName, SHARED_CLASS_FEATURES } = await import('../src/modules/character-viewer/sharedClassFeatures.ts')
    eq(specialLookupName({ class: 'Magus' }, 'Weapon Expertise'), 'Weapon Expertise (Magus)', 'busca com a classe')
    eq(specialLookupName({ class: 'Magus' }, 'Spellstrike'), 'Spellstrike', 'nome de uma classe só fica como está')
    ok(SHARED_CLASS_FEATURES.size >= 40, 'lista de nomes compartilhados gerada')
    const { splitCategoryTag } = await import('../api/_lib/feat-core.js')
    const { descriptionRequest } = await import('../src/modules/character-builder/components/descriptionRequest.ts')
    const expertise = descriptionRequest({ name: 'Weapon Expertise', type: 'class-feature', aon: { id: 'class-feature-1069' } })
    eq(expertise.name, 'Weapon Expertise [class-feature-1069]', 'característica do Criador mantém o ID da AON')
    eq(splitCategoryTag(expertise.name)?.aonId, 'class-feature-1069', 'servidor lê o mesmo ID da característica')
    eq(client.descriptionName(expertise.name), 'Weapon Expertise', 'ID da característica fica fora do nome exibido')
    eq(splitCategoryTag('Time [mystery-23]')?.category, 'mystery', 'mistérios homônimos mantêm a categoria')
    const sprint = (id) => descriptionRequest({ name: 'Incredible Sprint', type: 'feat', level: 18, aon: { id } }).name
    eq(sprint('feat-5338'), 'Incredible Sprint [feat-5338]', 'talento do Criador vai com o ID da AON')
    ok(sprint('feat-5338') !== sprint('feat-9588'), 'talentos homônimos têm chaves distintas')
    eq(splitCategoryTag(sprint('feat-9588'))?.aonId, 'feat-9588', 'servidor lê o ID do talento')
    eq(client.descriptionName(sprint('feat-9588')), 'Incredible Sprint', 'ID do talento fica fora do nome exibido')
    eq(descriptionRequest({ name: 'Mesa', type: 'feat', homebrew: true, aon: { id: 'feat-1' } }).name, 'Mesa', 'talento da mesa segue pelo nome')
    eq(splitCategoryTag('Bone [grim-fascination]')?.aonId, undefined, 'consulta antiga por categoria continua válida')
    const driver = (id) => descriptionRequest({ name: 'Driver', type: 'background', aon: { id } }).name
    ok(driver('background-254') !== driver('background-451'), 'antecedentes Driver têm chaves distintas')
    eq(splitCategoryTag('Abomination [domain-101]')?.aonId, 'domain-101', 'servidor aceita o ID de domínio')
    eq(splitCategoryTag('Apocalypse Riders [deity-category-38]')?.category, 'deity-category', 'grupo divino mantém categoria')
    ok(server.catalogPageBlocks('<table><tr><td>Armor</td><td>+5</td><td>-2</td></tr></table>', true).includes('Armor · +5 · -2'),
        'tabela de inovação mantém os valores separados')
    {
        // Material e item com variantes: tabela, cabeçalho e variantes em parágrafos, não numa linha só.
        const md = '**Source** X pg. 1\n\n---\n\nCold iron is deadly.\n\n## Cold Iron Items\n\n<table> <tr><td>**Cold Iron Items**</td><td>**Hardness**</td><td>**HP**</td></tr> <tr><td>**Thin Items**</td><td colspan="2"></td></tr> <tr><td>Low-grade</td><td>5</td><td>20</td></tr> </table>\n\n<title level="2" right="Item 2">Cold Iron Chunk</title>\n\n**Source** X pg. 1\n\n**Price** 10 gp\n\n**Bulk** L'
        eq(server.parseAonText('', md).proseEN.split('\n\n').join(' | '),
            'Cold iron is deadly. | Cold Iron Items | Thin Items, Low-grade: Hardness 5 · HP 20 | Cold Iron Chunk · Price 10 gp · Bulk L', 'material: tabela por linha e variante com preço')
        eq(server.parseAonText('', '**Source** X pg. 1\n\n---\n\nYou dodge.\n\n<title level="2">Dodge leads to...</title>\n[Roll](/x)').proseEN, 'You dodge. Dodge leads to... Roll', 'talento: o rodapé "leads to" não muda o parse')
    }
    const archetypePage = server.catalogPageBlocks(server.archetypePageMarkdown('<title level="1" right="Archetype 2">X</title>\n\nIntro &amp; more.\n\n<title level="3" right="7th">Breakthrough</title> Choose:\n\n[Click here for more rules on using this archetype.](/Rules.aspx?ID=3320)\n<ul><li>**A** one</li><li>**B** two</li></ul>\n\n<title level="3">Additional Feats</title>\n\nMarked with a \\*.\n\n<document level="2" id="feat-1" />'), true)
    eq(archetypePage.join(' | '), 'Intro & more. | Breakthrough (7th) | Choose: | A one | B two', 'arquétipo: nível no título, itens separados e sem a lista de talentos')
    const hit = (name, extra = {}) => ({ _source: { name, ...extra } })
    eq(server.pickBestHit([hit('Feast', { category: 'feat' }), hit('Master Strike', { category: 'class-feature' })], 'Reincarnation Feat'), null, 'sem nome compatível: nenhum acerto (antes, o primeiro)')
    eq(server.pickBestHit([hit('Ray of Frost', { category: 'spell' }), hit('Frostbite', { category: 'spell' })], 'Frostbite (Amped)')?._source.name, 'Frostbite', 'o acerto compatível vale mesmo atrás de outro')
    eq(server.pickBestHit([hit('Feast'), hit('Heal')], 'Heal')?._source.name, 'Heal', 'o nome exato continua mandando')
}

// ── Grupos das abas Talentos e Habilidades, em português ──
{
    const { featTypeLabel, specialGroup } = featGroups
    eq(featTypeLabel('Class Feat'), 'Talentos de classe', 'Class Feat')
    eq(featTypeLabel('Mythic Feat'), 'Talentos míticos', 'Mythic Feat')
    eq(featTypeLabel('Awarded Feat'), 'Talentos concedidos', 'Awarded Feat')
    eq(featTypeLabel('Fighter Feat'), 'Talentos de Guerreiro', 'talento de classe pelo nome da classe')
    eq(featTypeLabel('Reincarnation Feat'), 'Talentos de Reincarnation', 'classe desconhecida mantém o nome da AON')
    eq(featTypeLabel('Elf Heritage'), 'Herança: Elf', 'herança de ancestralidade')
    eq(featTypeLabel('Algo Novo'), 'Algo Novo', 'tipo desconhecido fica como veio')
    const d = (category, traits = []) => ({ name: 'x', description: null, category, traits })
    eq(specialGroup('Flurry of Blows', d('class-feature')), 'class', 'característica de classe')
    eq(specialGroup('Weapon Specialization', { ...d('class-feature'), className: 'Alchemist' }), 'class', 'o className errado da AON não conta')
    eq(specialGroup('Cloistered Cleric', d('doctrine')), 'class', 'doutrina é da classe')
    for (const c of ['way', 'ikon', 'epithet', 'tactic', 'apparition', 'lesson', 'runesmith-rune', 'grim-fascination']) eq(specialGroup('X', d(c)), 'class', `escolha da classe: ${c}`)
    eq(specialGroup('Dromaar', d('heritage')), 'ancestry', 'herança')
    eq(specialGroup('Darkvision', d('familiar-ability')), 'ancestry', 'Darkvision vem da AON como habilidade de familiar')
    eq(specialGroup('Low-Light Vision', d('rules')), 'ancestry', 'sentido pelo nome')
    eq(specialGroup('Guardian\'s Calling', d('mythic-calling')), 'mythic', 'chamado mítico')
    eq(specialGroup('Rewrite Fate', d('action', ['Mythic'])), 'mythic', 'ação com o traço Mythic é mítica')
    eq(specialGroup('Escape', d('action', ['Move'])), 'actions', 'ação comum')
    eq(specialGroup('Healing Wave', d('relic')), 'relic', 'relíquia')
    eq(specialGroup('Inner Upheaval', d('spell')), 'spells', 'magia')
    eq(specialGroup('Athletics', d('skill')), 'choices', 'perícia escolhida')
    eq(specialGroup('Algo', null), 'other', 'sem descrição ainda: Outras')
}

// ── Path to Perfection do Monge: o export traz a escolha ("Will"), não o nome da habilidade ──
{
    const monk = (level, specials, cls = 'Monk') => normalizeBuild({ name: 'T', class: cls, level, specials, spellCasters: [], weapons: [] }).specials.join(',')
    eq(monk(7, ['Flurry of Blows', 'Will']), 'Flurry of Blows,Path to Perfection (Will)', 'nível 7: a escolha vira Path to Perfection (Will)')
    eq(monk(11, ['Will', 'Reflex']), 'Path to Perfection (Will),Second Path to Perfection (Reflex)', 'nível 11: o segundo é o Second Path')
    eq(monk(7, ['Will', 'Reflex']), 'Path to Perfection (Will),Reflex', 'só tantos quantos o nível dá')
    eq(monk(7, ['Path to Perfection', 'Will']), 'Path to Perfection,Will', 'se o export já traz o nome, não mexe')
    eq(monk(7, ['Will'], 'Fighter'), 'Will', 'só o Monge')
    eq(normalizeBuild(load('heartsfolly7')).specials.includes('Path to Perfection (Will)'), true, 'Hearts Folly tem a habilidade')
}

// ── Pool de foco pela regra do Remaster: uma magia de foco = um ponto, até 3; truque de foco não conta ──
{
    const pool = (file) => normalizeBuild(load(file)).focusPoints
    eq(pool('loki7'), 2, 'Loki: 2 Pontos de Foco (Force Fang e Dimensional Assault; o Pathbuilder exporta 3)')
    eq(pool('nathaniel10'), 3, 'Nathaniel: 3 Pontos de Foco (três magias de foco)')
    eq(pool('cerosqualhanthallas10'), 3, 'Ceros: 3 Pontos de Foco (quatro magias, teto 3)')
    eq(pool('thalos10'), 3, 'Thalos: o pool do Psíquico vem da classe e fica como exportado')
}

// ── Loki (Arton 1515): psi cantrips do arquétipo, Spellstrike com eles e Laughing Shadow ──
{
    const loki = load('loki7')
    const { collectFocusSpells } = await import('../src/modules/character-viewer/spellNames.ts')
    const magusMod = await import('../src/modules/character-viewer/magus.ts')
    // Quem amplifica: o Psíquico e quem tem o Psi Development (o Loki); a dedicação sozinha não dá o amp.
    ok(amps.canAmpPsiCantrips(loki), 'Loki amplifica (Psi Development)')
    ok(amps.canAmpPsiCantrips(party.thalos), 'Thalos amplifica (Psíquico)')
    ok(!amps.canAmpPsiCantrips(party.nathaniel), 'Nathaniel não amplifica')
    // Truque de foco é truque: conjurar não gasta ponto. Magia de foco gasta.
    const focus = Object.fromEntries(collectFocusSpells(loki).map((e) => [e.name, e.cantrip]))
    eq(focus['Imaginary Weapon'], true, 'Imaginary Weapon é truque de foco')
    eq(focus['Dimensional Assault'], false, 'Dimensional Assault é magia de foco')
    ok(collectFocusSpells(party.thalos).every((e) => e.cantrip), 'os psi cantrips do Thalos são todos truques')
    // Amps da The Tangible Dream, no rank 4 (nível 7).
    const f = (name, rank) => amps.psiAmpFor(name).damage(rank, true).map((a) => `${a.count}d${a.faces} ${a.type}`).join(' + ')
    eq(f('Imaginary Weapon', 4), '8d6 force', 'Imaginary Weapon amplificada no rank 4: 2d6 + 2d6 por rank acima')
    eq(f('Imaginary Weapon', 1), '2d6 force', 'Imaginary Weapon amplificada no rank 1')
    eq(amps.psiAmpFor('Shield (Archetype)')?.name, 'Shield', 'a marca (Archetype) do Pathbuilder some')
    ok(amps.psiAmpFor('Shield').notes(4).some((n) => n.includes('Dureza 15') && n.includes('Dureza 20') && n.includes('normal é 10')), 'Shield amplificado no rank 4: Dureza 10, 15 com duas camadas, 20 com três')
    // Spellstrike: os truques de foco entram, com a CD do grupo de foco (10 + nível 7 + treinado 2 + CAR 3 = 22).
    const opts = spellstrike.spellstrikeOptions(loki, () => 0)
    const iw = opts.find((o) => o.name === 'Imaginary Weapon')
    eq(iw?.kind, 'cantrip', 'Imaginary Weapon entra no Spellstrike como truque')
    eq(iw?.rank, 4, 'no rank 4')
    eq(iw?.focus?.dc, 22, 'com a CD do grupo de foco')
    eq(iw?.focus?.psychic, true, 'e marcado como psi cantrip (dá o amp)')
    ok(!opts.some((o) => o.name === 'Dimensional Assault'), 'magia de foco não entra pela lista de truques')
    ok(opts.some((o) => o.name === 'Needle Darts' && o.caster === 'Magus'), 'os truques do bloco do Magus seguem lá')
    ok(!spellstrike.spellstrikeOptions(party.nathaniel, () => 0).some((o) => o.focus), 'Nathaniel: nenhum truque de foco a mais')
    // Laughing Shadow: dano da postura 5 com Weapon Specialization, só em Arcane Cascade e com o chip.
    eq(magusMod.laughingShadowDamage(loki), 5, 'Laughing Shadow com Weapon Specialization: 5')
    const cascading = { ...NO_MODIFIERS, cascade: { damage: 2, type: 'force' } }
    eq(magusMod.withLaughingShadow(cascading, loki, true).cascade.damage, 5, 'alvo desprevenido e mão livre: postura vai a 5')
    eq(magusMod.withLaughingShadow(cascading, loki, false).cascade.damage, 2, 'sem o chip, os 2 de sempre')
    ok(magusMod.withLaughingShadow(NO_MODIFIERS, loki, true).cascade === undefined || !magusMod.withLaughingShadow(NO_MODIFIERS, loki, true).cascade, 'fora da postura, nada')
    eq(magusMod.withLaughingShadow(cascading, party.nathaniel, true).cascade.damage, 2, 'Nathaniel (Sparkling Targe) não tem o bônus')
    // Economia do Magus na conjuração: confluência recarrega o Spellstrike; a que inclui um Golpe o deixa pago.
    const sc = await import('../src/modules/character-viewer/spellCast.ts')
    const bundle = (slug) => JSON.parse(readFileSync(new URL(`../public/descriptions/${slug}.json`, import.meta.url))).entries.spell
    const lokiSpells = bundle('loki'), natSpells = bundle('nathaniel-o-magus')
    for (const n of ['Dimensional Assault', 'Force Fang']) ok(sc.isConfluxSpell(lokiSpells[n].traits), `${n} é confluência (recarrega o Spellstrike)`)
    for (const n of ['Shielding Strike', 'Runic Impression']) ok(sc.isConfluxSpell(natSpells[n].traits), `${n} é confluência`)
    ok(!sc.isConfluxSpell(natSpells['Hand of the Apprentice'].traits), 'Hand of the Apprentice (foco de Mago) não recarrega')
    ok(!sc.isConfluxSpell(lokiSpells['Imaginary Weapon'].traits), 'psi cantrip não é confluência')
    ok(sc.spellIncludesStrike('Dimensional Assault') && sc.spellIncludesStrike('Shielding Strike'), 'Dimensional Assault e Shielding Strike incluem o Golpe')
    ok(!sc.spellIncludesStrike('Force Fang'), 'Force Fang não inclui Golpe (o dano é automático)')
    ok(magusMod.isStudiousSpell(loki, 'Blur') && magusMod.isStudiousSpell(loki, 'Gecko Grip'), 'Loki: Blur e Gecko Grip são estudiosas')
    ok(magusMod.isStudiousSpell(party.nathaniel, 'Resist Energy'), 'Nathaniel: Resist Energy é estudiosa')
    ok(!magusMod.isStudiousSpell(loki, 'Haste'), 'Haste só vira estudiosa no nível 11')
}

// ── Diário da sessão: as contas por personagem e os destaques ─────────────────
{
    const diary = await import('../src/modules/session-diary/stats.ts')
    const { diaryDayOf } = await import('../src/services/diary.ts')
    const server = await import('../api/_lib/roll-store.js')
    const check = (d20, mod, mythic = false) => ({ d20, mod, total: d20 + mod, mythic, parts: [] })
    const dmg = (total) => ({ parts: [{ label: 'x', dice: [], flat: total, total }], total })
    const roll = (id, by, slug, extra) => ({ id, at: 1, by, slug, color: '#2F7D46', title: `T${id}`, ...extra })
    const rolls = [
        roll('a', 'Thalos Alba', 'thalos', { check: check(20, 12), damage: dmg(30) }),
        roll('b', 'Thalos Alba', 'thalos', { check: check(1, 12, true) }),
        // Blazing Bolt de 3 raios: três testes, um ✦ só, o dano somado.
        roll('c', 'Thalos Alba', 'thalos', { rays: [
            { check: check(20, 15, true), damage: dmg(10) },
            { check: check(5, 15, true), damage: dmg(12) },
            { check: check(20, 15, true), damage: dmg(8) },
        ] }),
        roll('d', 'Ghan Buri', 'ghan-buri', { check: check(14, 20), damage: dmg(45) }),
        roll('e', 'Mestre', undefined, { free: { label: '1d20', dice: [{ faces: 20, value: 1 }], flat: 0, total: 1 } }),
        roll('f', ' mestre ', undefined, { check: check(1, 0) }),
    ]
    const at = (iso) => Date.parse(iso)
    const people = diary.personStats(rolls)
    const thalos = people.find((p) => p.key === 'thalos')
    eq(people.length, 3, 'diário: Thalos, Ghan Buri e o Mestre (o nome livre ignora caixa e espaços)')
    eq(thalos.rolls, 3, 'diário: 3 rolagens do Thalos')
    eq(thalos.checks, 5, 'diário: cada raio conta como um teste')
    eq(thalos.nat20, 3, 'diário: 20 naturais do Thalos (um no teste, dois nos raios)')
    eq(thalos.nat1, 1, 'diário: 1 natural do Thalos')
    eq(thalos.mythic, 2, 'diário: ✦ é um por rolagem, não por raio')
    eq(thalos.damage, 60, 'diário: dano rolado = 30 + raios 10+12+8')
    eq(thalos.biggestHit.total, 30, 'diário: o maior dano do Thalos é o golpe, não um raio')
    eq(diary.d20Average(thalos), 13.2, 'diário: média do d20 do Thalos (20+1+20+5+20)/5')
    eq(people.find((p) => p.name === 'Mestre').checks, 1, 'diário: a rolagem livre não é teste de d20')
    const awardsMod = await import('../src/modules/session-diary/awards.ts')
    const award = (list, id) => list.find((a) => a.id === id)
    const sessionAwards = awardsMod.computeAwards(people, 'session')
    eq(award(sessionAwards, 'blessed').winner?.person.name, 'Thalos Alba', 'histórico: mais 20 naturais')
    eq(award(sessionAwards, 'cursed').winner, null, 'histórico: empate em 1 naturais (Thalos 1 × Mestre 1) não elege ninguém')
    eq(award(sessionAwards, 'cursed').tie?.names.join(), 'Thalos Alba,Mestre', 'histórico: o empate diz quem empatou')
    eq(award(sessionAwards, 'smash').winner?.value, 45, 'histórico: maior dano é o do Ghan Buri')
    eq(award(sessionAwards, 'smash').runnerUp?.value, 30, 'histórico: o vice do maior dano é o golpe do Thalos')
    eq(award(sessionAwards, 'legend').winner?.value, 35, 'histórico: maior teste é o raio de 20+15')
    eq(award(sessionAwards, 'stumble').winner?.value, 1, 'histórico: tropeço épico é o 1+0 do Mestre')
    eq(award(sessionAwards, 'hot').winner, null, 'histórico: média com 5 testes não concorre na sessão (mínimo 8)')
    ok(!award(sessionAwards, 'glory'), 'histórico: "noite de glória" é só da mesa inteira')
    eq(thalos.worst.total, 13, 'histórico: o menor teste do Thalos é o 1+12')
    eq(thalos.hist[19], 3, 'histórico: três 20 no histograma do Thalos')
    eq(thalos.hist[0], 1, 'histórico: um 1 no histograma do Thalos')

    // Várias noites: o resumo por dia soma igual e a noite vira troféu.
    const night = (day, d20s) => d20s.map((d, i) => ({ ...roll(`${day}-${i}`, 'Ghan Buri', 'ghan-buri', { check: check(d, 5) }), at: at(`${day}T21:00:00-03:00`) + i }))
    const many = [...night('2026-10-10', [20, 18, 19, 17, 20, 16, 15, 20, 19, 18]), ...night('2026-10-17', [1, 2, 3, 1, 4, 2, 5, 1, 3, 2])]
    const rows = diary.summarize(many)
    eq(rows.length, 2, 'histórico: um resumo por (dia, pessoa)')
    const ghan = diary.mergePeople(rows)[0]
    eq(ghan.checks, 20, 'histórico: os dias somam')
    eq(ghan.nights.length, 2, 'histórico: duas noites do Ghan')
    const tableAwards = awardsMod.computeAwards(diary.mergePeople(rows), 'table')
    eq(award(tableAwards, 'glory').winner?.day, '2026-10-10', 'histórico: noite de glória é a do dia 10')
    eq(award(tableAwards, 'glory').winner?.value, 18.2, 'histórico: média da noite de glória')
    eq(diary.tableTotals(rows).sessions, 2, 'histórico: totais da mesa contam sessões')
    eq(diary.sessionSeries(rows).map((d) => d.day).join(), '2026-10-10,2026-10-17', 'histórico: linha do tempo em ordem')

    // O fallback do servidor (JS) resume igual ao cliente (TS): é a mesma conta do SQL.
    const mixed = [...rolls.map((r, i) => ({ ...r, at: at('2026-10-17T21:00:00-03:00') + i })), ...many]
    eq(JSON.stringify(server.summarizeRolls(mixed)), JSON.stringify(diary.summarize(mixed)),
        'histórico: summarizeRolls (servidor) = summarize (cliente)')

    // O d20 é honesto?
    const fair = await import('../src/modules/session-diary/fairness.ts')
    eq(fair.fairness(new Array(20).fill(4)).verdict, 'few', 'honestidade: 80 testes ainda é pouco')
    eq(fair.fairness(new Array(20).fill(10)).verdict, 'fair', 'honestidade: distribuição plana é honesta')
    eq(fair.fairness(new Array(20).fill(10)).chi2, 0, 'honestidade: qui-quadrado zero na plana')
    const loaded = new Array(20).fill(8); loaded[19] = 48
    eq(fair.fairness(loaded).verdict, 'loaded', 'honestidade: 20 saindo seis vezes mais é viciado')
    eq(fair.fairness(loaded).hot, 20, 'honestidade: a face quente é o 20')
    // O dia de jogo vai das 6h às 6h em Brasília — igual no cliente e no servidor (fallback em memória).
    eq(diaryDayOf(at('2026-10-18T02:30:00-03:00')), '2026-10-17', 'diário: 2h30 da madrugada ainda é a sessão da noite anterior')
    eq(diaryDayOf(at('2026-10-18T06:30:00-03:00')), '2026-10-18', 'diário: 6h30 já é outro dia')
    ok(server.DAY_RE.test('2026-10-17') && !server.DAY_RE.test('17/10/2026'), 'diário: o servidor só aceita YYYY-MM-DD')
}

// ── Investigador: Devise a Stratagem e Strategic Strike ─────────────────────
{
    const miranda = load('miranda7')
    const cane = miranda.weapons.find((w) => w.name === 'Sword Cane')
    const caneGear = { kind: 'weapon', traits: ['Agile', 'Concealable', 'Finesse'], weaponType: 'melee' }
    const caneStrike = strikes.weaponStrike(miranda, cane, caneGear)
    const stratagem = { [investigator.STRATAGEM_KEY]: true }
    const off = strikes.planStrike(miranda, caneStrike, NO_MODIFIERS, opts())
    const onPlan = strikes.planStrike(miranda, caneStrike, NO_MODIFIERS, opts({ extrasOn: stratagem }))
    eq([1, 4, 5, 8, 9, 13, 17, 20].map(investigator.strategicStrikeDice).join(','), '1,1,2,2,3,4,5,5', 'Strategic Strike: +1 dado nos níveis 5, 9, 13 e 17')
    ok(off.stratagem === null && !off.extras.some((e) => e.key === 'strategic-strike'), 'Sem o estratagema não há Strategic Strike')
    eq(onPlan.stratagem?.dice, 2, 'Miranda (nível 7) rola 2d6 de Strategic Strike')
    const strike = onPlan.extras.find((e) => e.key === 'strategic-strike')
    ok(strike && strike.precision && strike.expr.groups[0].count === 2 && strike.expr.groups[0].faces === 6, 'Strategic Strike é precisão 2d6')
    eq(onPlan.attackTotal, off.attackTotal, 'INT = DES na Miranda: o ataque do estratagema fecha com a ficha (15)')
    eq(off.attackTotal, cane.attack, 'Sword Cane: o ataque sem estratagema é o do Pathbuilder')
    const critRoll = strikes.rollStrikeDamage(onPlan, 'perfurante')
    const sneak = critRoll.parts.find((p) => /precis/i.test(p.label))
    ok(sneak && sneak.rolled.dice.length === 2, 'A precisão do estratagema rola 2 dados')
    // INT mais alta que a DES: o estratagema passa a valer INT.
    const smarter = { ...miranda, abilities: { ...miranda.abilities, int: 20 } }
    const smarterStrike = strikes.weaponStrike(smarter, cane, caneGear)
    eq(strikes.planStrike(smarter, smarterStrike, NO_MODIFIERS, opts({ extrasOn: stratagem })).attackTotal,
        strikes.planStrike(smarter, smarterStrike, NO_MODIFIERS, opts()).attackTotal + 1, 'INT 20 (+5) contra DES 18 (+4): +1 no estratagema')
    // Arma sem ágil nem acuidade: o d20 vale, mas sem INT nem Strategic Strike.
    const heavyStrike = strikes.weaponStrike(miranda, cane, { kind: 'weapon', traits: ['Shove'], weaponType: 'melee' })
    const heavy = strikes.planStrike(miranda, heavyStrike, NO_MODIFIERS, opts({ extrasOn: stratagem }))
    ok(heavy.stratagem === null && heavy.warnings.some((w) => /Devise a Stratagem/.test(w)), 'Arma pesada: sem INT, sem Strategic Strike e com aviso')
    // À distância qualquer arma serve; sem traços conhecidos não dá para afirmar.
    ok(investigator.stratagemQualifies({ known: true, ranged: true, agile: false, finesse: false }), 'Arma à distância soma INT')
    ok(!investigator.stratagemQualifies({ known: true, ranged: true, thrown: true, agile: false, finesse: false }), 'Azagaia (arremesso, sem ágil nem acuidade) não soma INT')
    const devised = (state) => strikes.planStrike(miranda, caneStrike, computeConditionModifiers(state, 7), opts({ extrasOn: stratagem })).attackTotal - onPlan.attackTotal
    eq([devised({ prone: 1 }), devised({ stupefied: 1 }), devised({ clumsy: 1 }), devised({ frightened: 2 })].join(), '-2,-1,0,-2', 'Ataque com INT: Caído, Estupefato e Amedrontado pesam; Desajeitado não')
    ok(!investigator.stratagemQualifies({ known: false, ranged: false, agile: false, finesse: false }), 'Sem traços da AON, não afirma')
    // Quem não é Investigador não ganha nada, mesmo com a chave ligada.
    const ghanPlan = strikes.planStrike(party.ghan, ghanStrike, NO_MODIFIERS, opts({ extrasOn: stratagem }))
    ok(ghanPlan.stratagem === null && ghanPlan.warnings.length === 0, 'Ghan Buri não tem Devise a Stratagem')
    eq(investigator.stratagemCost({}), 1, 'Devise a Stratagem custa 1 ação')
    eq(investigator.stratagemCost({ [investigator.LEAD_KEY]: true }), 0, 'Com investigação ativa sobre o alvo é ação livre')
    // Godless Healing: +5 PV na cura EM SI MESMA, e a soma fecha para o servidor.
    const medicine = checks.skillCheck(miranda, 'medicine', NO_MODIFIERS)
    const wholeOpt = { dc: 30, minRank: 6, bonus: 30, label: 'Mestre' }
    const heal = (godless) => {
        for (let i = 0; i < 40; i++) {
            const out = rolls.treatWoundsRoll(rolls.rollerIdentity(miranda), medicine.parts, wholeOpt, null, { mode: 'battle', godless })
            if (out.delta > 0) return out
        }
        return null
    }
    const plain = heal(false), godly = heal(true)
    ok(plain && godly && godly.roll.free.label.includes('Godless') && !plain.roll.free.label.includes('Godless'), 'Godless Healing aparece só quando vale')
    ok(godly && godly.roll.free.total === godly.roll.free.dice.reduce((n, d) => n + d.value, 0) + godly.roll.free.flat, 'Godless Healing: dados + fixo = total')
    ok(godly && godly.roll.free.flat >= 30 + 5, 'Godless Healing soma 5 ao fixo (30 + 5)')
    ok(godly && table.sanitizeTableRoll(godly.roll) !== null && server.sanitizeRoll(godly.roll) !== null, 'Godless Healing: cliente e servidor aceitam a rolagem')
    const stratRoll = rolls.strikeRoll(rolls.rollerIdentity(miranda), caneStrike, onPlan, null)
    ok(table.sanitizeTableRoll(stratRoll) !== null && server.sanitizeRoll(stratRoll) !== null, 'Golpe com Strategic Strike: cliente e servidor aceitam')
    ok(treatWoundsMod.hasGodlessHealing(miranda) && !treatWoundsMod.hasGodlessHealing(party.ghan), 'Só a Miranda tem Godless Healing')
    // Investigações: no máximo duas; cheia, a troca manda a abandonada para a lista do dia.
    const inv0 = investigator.NO_INVESTIGATOR
    const inv1 = investigator.openLead(inv0, 'Quem matou o sacerdote?', null, 'a')
    const inv2 = investigator.openLead(inv1, 'O quadro sumiu', null, 'b')
    eq(inv2.leads.length, 2, 'Duas investigações abertas')
    eq(investigator.openLead(inv2, 'Terceira', null, 'c').leads.length, 2, 'Cheia sem dizer qual abandonar: nada muda')
    const swapped = investigator.openLead(inv2, 'Terceira', 'a', 'c')
    ok(swapped.leads.map((l) => l.id).join() === 'b,c' && investigator.isDropped(swapped, 'QUEM matou o sacerdote?'), 'Trocar abandona a escolhida e a marca do dia')
    eq(investigator.sanitizeInvestigator({ leads: [{ id: 'x', name: ' A ' }, { name: 'B' }, { name: 'C' }], pursuedAt: 'lixo' }).leads.length, 2, 'O estado da mesa guarda no máximo duas')
    eq(investigator.sanitizeInvestigator('lixo'), investigator.NO_INVESTIGATOR, 'Estado inválido vira vazio')
    ok(investigator.isInvestigatorEmpty(investigator.NO_INVESTIGATOR) && !investigator.isInvestigatorEmpty(inv1), 'Vazio só sem nada')
    eq(investigator.cooldownLeft(1000, 1000 + investigator.COOLDOWN_MS - 5000), 5000, 'Relógio de 10 minutos: faltam 5 s')
    eq(investigator.cooldownLeft(1000, 1000 + investigator.COOLDOWN_MS + 1), 0, 'Passados os 10 minutos não falta nada')
    eq(investigator.clock(581_000), '9:41', 'Relógio mostra minutos e segundos')
    // O bônus: +1 da investigação, +1 do estratagema de perícia (que, com a investigação, sobe o bônus dela).
    const sumOf = (parts) => parts.reduce((n, p) => n + p.value, 0)
    eq(sumOf(investigator.investigationParts(true, false)), 1, 'Investigação ativa: +1')
    const lead = (specials) => investigator.investigationBonus({ class: 'Investigator', level: 9, specials })
    eq([lead(['On the Case']), lead(['On the Case', 'Investigator Expertise'])].join(), '1,2', 'Investigator Expertise (9º): a investigação dá +2')
    eq(sumOf(investigator.investigationParts(true, true, 2)), 3, 'No 9º, investigação + estratagema de perícia: +3')
    eq(sumOf(investigator.investigationParts(false, true)), 1, 'Estratagema de perícia sozinho: +1')
    eq(sumOf(investigator.investigationParts(true, true)), 2, 'Investigação + estratagema de perícia: +2')
    ok(investigator.investigationEligible('Perception', null) && investigator.investigationEligible('Occultism', 'int') && !investigator.investigationEligible('Athletics', 'str'), 'O +1 vale em Percepção e perícias de INT/SAB/CAR, não em Atletismo')
    ok(investigator.investigationEligible('Planar Lore', null), 'Saberes valem')
    ok(investigator.readinessApplies(miranda, true) && !investigator.readinessApplies(miranda, false) && !investigator.readinessApplies(party.ghan, true), "Detective's Readiness: só salvaguarda e só com o talento")
    // Assurance e Keen Recollection.
    eq(investigator.assuranceResult(miranda, 'Medicine', 6)?.total, 23, 'Assurance em Medicina (mestre, nível 7) = 10 + 13')
    eq(investigator.assuranceResult(miranda, 'Stealth', 2), null, 'Assurance só na perícia escolhida')
    eq(investigator.assuranceResult(miranda, 'Medicine', 0), null, 'Assurance exige treinado')
    eq(investigator.keenRecollectionBonus(miranda, 0), 7, 'Keen Recollection: destreinada soma o nível')
    eq(investigator.keenRecollectionBonus(miranda, 2), 0, 'Keen Recollection não mexe em treinada')
    eq(investigator.keenRecollectionBonus(party.ghan, 0), 0, 'Quem não tem o talento não ganha')
    const assured = rolls.assuranceRoll(rolls.rollerIdentity(miranda), 'Medicina', 13)
    ok(assured.check.d20 === 10 && assured.check.total === 23 && table.sanitizeTableRoll(assured) !== null && server.sanitizeRoll(assured) !== null, 'Assurance fecha d20 + modificador = total e passa nos dois validadores')
    const assuredHeal = rolls.treatWoundsRoll(rolls.rollerIdentity(miranda), medicine.parts, wholeOpt, null, { mode: 'battle', assurance: 13 })
    ok(assuredHeal.roll.check.total === 23 && /Assurance/.test(assuredHeal.roll.sub), 'Battle Medicine com Assurance usa o 23 fixo')
    // Curas que são ação: Searing Restoration e Healer's Touch.
    eq([2, 3, 4, 5, 7, 9].map(healActs.searingRestorationDice).join(','), '1,2,2,3,4,5', 'Searing Restoration: +1d10 no 3º nível e a cada 2 depois')
    const searing = healActs.featHeal(miranda, 'Searing Restoration')
    ok(searing && searing.formula === '4d10' && searing.unstable && !searing.daily, 'Miranda cura 4d10 com a Searing Restoration (Unstable)')
    eq(healActs.featHeal(party.ghan, 'Searing Restoration'), null, 'Quem não tem o talento não ganha a cura')
    eq(healActs.itemHeal("Healer's Gloves")?.formula, '2d6+7', "Healer's Touch: 2d6+7")
    eq(healActs.itemHeal("Healer's Gloves (Greater)")?.formula, '4d6+15', 'Greater: 4d6+15')
    ok(healActs.itemHeal("Healer's Gloves").daily && healActs.itemHeal('Longsword') === null, "Healer's Touch é 1×/dia e só nas luvas")
    eq(healActs.unstableDc(miranda), 15, 'Unstable: CD 15')
    eq(healActs.unstableDc({ ...miranda, proficiencies: { ...miranda.proficiencies, crafting: 8 } }), 13, 'Ofício lendário: CD 13')
    eq([15, 14, 6, 5, 1, 20].map((d) => healActs.unstableOutcome(d, 15)).join(), 'success,failure,failure,critFailure,critFailure,success', 'Teste simples: passa com 15; falha crítica com 5 ou menos')
    eq(healActs.unstableBurn(7), 3, 'Falha crítica: fogo igual à metade do nível')
    const healed = rolls.healRoll(rolls.rollerIdentity(miranda), 'Searing Restoration', 'Cura 4d10', dice.rollGroups([{ count: 4, faces: 10 }], 0))
    ok(table.sanitizeTableRoll(healed) !== null && server.sanitizeRoll(healed) !== null, 'A cura-ação passa nos dois validadores')
    // Itens: resistência do Arachnid Harness e a ativação diária; Tamper só para quem o tem.
    const normalized = normalizeBuild(miranda)
    ok(normalized.resistances.includes('poison 2'), 'Arachnid Harness vestido dá resistência 2 a veneno')
    eq(normalizeBuild(normalized).resistances.filter((r) => r === 'poison 2').length, 1, 'A resistência do item não duplica')
    eq((normalizeBuild(party.ghan).resistances ?? []).length, (party.ghan.resistances ?? []).length, 'Quem não usa o item não ganha resistência')
    ok(itemActs.itemActivityOf('Arachnid Harness')?.daily === true && itemActs.itemActivityOf('Steel Shield') === null, 'Arachnid Harness: 1 ação, 1×/dia')
    ok(skillActs.skillActionsFor('Crafting', miranda).some((a) => a.id === 'tamper') && !skillActs.skillActionsFor('Crafting', party.ghan).some((a) => a.id === 'tamper'), 'Tamper só aparece para quem tem o talento')
    ok(tableStore.isValidField('investigator'), 'O campo investigator é aceito pelo estado da mesa')
    // Miranda's Arm: a relíquia é o braço (Braço Sônico); Scrap Shot e Dragon Strike.
    const armRelics = relics.relicsOf(miranda)
    ok(armRelics.length === 1 && armRelics[0].on?.weapon === 'Braço Sônico', "Miranda's Arm mora no Braço Sônico")
    eq(relics.relicsOf(party.ghan).length, 0, 'Quem não é a Miranda não tem a relíquia')
    ok(relics.relicGift(miranda, 'scrap-shot') && relics.relicGift(miranda, 'dragon-strike'), 'As duas dádivas estão liberadas no nível 7')
    eq(relics.relicWeaponName(miranda), 'Braço Sônico', 'O braço é a arma da relíquia')
    eq([1, 2, 3, 6, 7, 11, 20].map(relics.scrapShotDice).join(), '1,1,1,3,3,5,10', 'Scrap Shot: 1d6 a cada 2 níveis, mínimo 1d6')
    const armBefore = miranda.weapons.find((w) => w.name === 'Braço Sônico')
    const armAfter = relics.withRelicRunes(miranda).weapons.find((w) => w.name === 'Braço Sônico')
    ok(armAfter.pot === armBefore.pot && armAfter.str === armBefore.str && armAfter.attack === armBefore.attack, 'As runas do braço ficam como o Pathbuilder exportou')
    // O braço tem acuidade (informado pelo jogador) e NÃO é ágil: MAP −5/−10, e o estratagema soma INT.
    const armGear = homebrew.homebrewGear(miranda, 'Braço Sônico')
    ok(armGear && armGear.traits.join() === 'Finesse' && armGear.weaponType === 'melee', 'O Braço Sônico tem acuidade, sem ágil')
    eq(homebrew.homebrewGear(party.ghan, 'Braço Sônico'), null, 'A arma caseira é só da Miranda')
    eq(homebrew.homebrewGear(miranda, 'Sword Cane'), null, 'Arma da AON não é caseira')
    const armStrike = strikes.weaponStrike(miranda, armBefore, armGear)
    ok(armStrike.traits.finesse && !armStrike.traits.agile && armStrike.traits.known, 'Os traços do braço chegam ao Golpe')
    eq(strikes.planStrike(miranda, armStrike, NO_MODIFIERS, opts({ map: 1 })).attackTotal, armBefore.attack - 5, 'Braço: segundo ataque −5 (não é ágil)')
    const armStratagem = strikes.planStrike(miranda, armStrike, NO_MODIFIERS, opts({ extrasOn: { [investigator.STRATAGEM_KEY]: true } }))
    ok(armStratagem.stratagem?.dice === 2 && armStratagem.warnings.length === 0, 'Estratagema no braço: INT e Strategic Strike 2d6, sem aviso')
    // Scrap Shot: 2 ações (AON, Rage of Elements pg. 148); Dragon Strike: 1 ação.
    eq(relics.relicGift(miranda, 'scrap-shot').activation.cost, 2, 'Scrap Shot custa 2 ações')
    eq(relics.relicGift(miranda, 'dragon-strike').activation.cost, 1, 'Dragon Strike custa 1 ação')
    // Arcane Sense: Detect Magic em 1º rank (3º com Arcanismo mestre, 4º com lendário), não o rank automático do truque.
    const senseCaster = miranda.spellCasters[0]
    eq(innate.fixedInnateRank(miranda, senseCaster), 1, 'Arcane Sense: Detect Magic de 1º rank com Arcanismo treinado')
    eq(innate.fixedInnateRank({ ...miranda, proficiencies: { ...miranda.proficiencies, arcana: 6 } }, senseCaster), 3, 'Arcanismo mestre: 3º rank')
    eq(innate.fixedInnateRank({ ...miranda, proficiencies: { ...miranda.proficiencies, arcana: 8 } }, senseCaster), 4, 'Arcanismo lendário: 4º rank')
    eq(innate.fixedInnateRank(party.thalos, party.thalos.spellCasters[0]), null, 'Outro conjurador segue o rank normal do truque')
    const dragonOn = { [strikes.DRAGON_STRIKE_KEY]: true }
    const armPlain = strikes.planStrike(miranda, armStrike, NO_MODIFIERS, opts())
    const armDragon = strikes.planStrike(miranda, armStrike, NO_MODIFIERS, opts({ extrasOn: dragonOn }))
    ok(armDragon.extras.some((e) => e.key === 'dragon-strike' && e.type === 'slashing') && !armPlain.extras.some((e) => e.key === 'dragon-strike'), 'Dragon Strike soma 1d6 cortante só com o chip')
    ok(strikes.dragonStrikeApplies(miranda, armStrike, { mode: 'auto' }), 'Dragon Strike vale no braço')
    ok(!strikes.dragonStrikeApplies(miranda, caneStrike, { mode: 'auto' }), 'A Sword Cane não é desarmada: Dragon Strike não vale')
    const fistStrike = strikes.unarmedStrike(miranda, unarmedAttacks(miranda)[0])
    ok(strikes.dragonStrikeApplies(miranda, fistStrike, { mode: 'auto' }), 'Dragon Strike vale no Punho')
    ok(!strikes.dragonStrikeApplies(party.ghan, strikes.unarmedStrike(party.ghan, unarmedAttacks(party.ghan)[0]), { mode: 'auto' }), 'Quem não tem a relíquia não ganha')
    ok(!strikes.dragonStrikeApplies(miranda, armStrike, { mode: 'thrown' }), 'Arremesso não é Golpe corpo a corpo desarmado')
    const scrap = rolls.scrapShotRoll(rolls.rollerIdentity(miranda), "Miranda's Arm — Scrap Shot", [{ label: 'Ataque de magia', value: 10, kind: 'base' }, { label: 'Alvo de metal', value: 1, kind: 'other' }], 3, undefined, 'nota')
    ok(scrap.damage.parts[0].dice.length === 3 && scrap.damage.crit.total === 2 * scrap.damage.total, 'Scrap Shot rola 3d6 e dobra no crítico')
    ok(table.sanitizeTableRoll(scrap) !== null && server.sanitizeRoll(scrap) !== null, 'Scrap Shot passa nos dois validadores')
    // Loki's Heart: custo e pré-requisito pela AON (Treasure Vault Remastered pg. 199-200).
    const loki = load('loki7')
    const lokiRelic = relics.relicsOf(loki)
    eq(lokiRelic.length, 1, 'O Loki tem a relíquia Loki\'s Heart')
    const sands = lokiRelic[0].gifts.find((g) => g.id === 'sands-of-the-hourglass')
    const whammy = lokiRelic[0].gifts.find((g) => g.id === 'whammy')
    ok(sands.activation.cost === 2 && sands.activation.limited && relics.giftUnlocked(sands, 0, 7), 'Sands of the Hourglass: 2 ações, 1×/hora, liberada no nível 7')
    ok(!relics.giftUnlocked(sands, 0, 4) && relics.giftUnlocked(sands, 0, 5), 'Sands exige relíquia de 5º nível ou mais (pré-requisito da AON)')
    ok(whammy.activation.cost === 'reaction' && whammy.activation.limited, 'Whammy: reação, 1×/dia')
    ok(relics.giftActivity(whammy).time.kind === 'reaction' && relics.giftActivity(sands).time.n === 2, 'O botão cobra a reação e as 2 ações')
    ok(lokiRelic[0].aspects.join() === 'Time,Luck', 'Aspectos Time e Luck')
    eq(relics.relicsOf(miranda).some((r) => r.id === 'loki-heart'), false, 'A relíquia do Loki não vai para a Miranda')
    // ── Hearts Folly (Monge 7) ──
    const hf = load('heartsfolly7')
    // Untrained Improvisation (Player Core pg. 264): o nível inteiro a partir do 7º; salvaguarda e Percepção não mudam.
    const arcanaHf = checks.skillCheck(hf, 'arcana', NO_MODIFIERS)
    eq(arcanaHf.total, 8, 'Arcanismo destreinado com Untrained Improvisation = nível 7 + INT +1')
    eq(arcanaHf.mythicDelta, 10, 'O ✦ desconta a improvisação (nível + 10 − nível)')
    eq(checks.skillCheck(hf, 'athletics', NO_MODIFIERS).total, 7 + 6 + 3, 'Atletismo mestre não muda')
    eq(checks.skillCheck(party.ghan, 'stealth', NO_MODIFIERS).total, abilityMod(party.ghan.abilities.dex), 'Sem o talento, destreinado segue só o atributo')
    const lvl = (n) => ({ ...hf, level: n })
    eq([1, 4, 5, 6, 7, 9].map((n) => checks.untrainedImprovisation(lvl(n))).join(), '0,2,4,5,7,9', 'Improvisação: nível −2, −1 a partir do 5º, inteiro a partir do 7º')
    // Punho do Monge: Powerful Fist (d6) e Weapon Specialization (+2 de perito).
    const hfFist = unarmedMod.unarmedAttacks(hf)[0]
    eq(hfFist.damage, '1d6+5', 'Punho do Monge: 1d6 (Powerful Fist) + FOR 3 + Weapon Specialization 2')
    eq(hfFist.attack, 15, 'Punho do Monge: 7 + perito 4 + DES 4')
    eq(unarmedMod.weaponSpecializationBonus(hf, 4), 2, 'Weapon Specialization: +2 de perito')
    eq(unarmedMod.weaponSpecializationBonus({ ...hf, specials: [...hf.specials, 'Greater Weapon Specialization'] }, 6), 6, 'Greater Weapon Specialization de mestre: +6')
    eq(unarmedMod.weaponSpecializationBonus(party.thalos, 2), 0, 'Treinado não ganha Weapon Specialization')
    const hfFistStrike = strikes.unarmedStrike(hf, hfFist)
    ok(hfFistStrike.unarmed && hfFistStrike.group === 'Brawling' && hfFistStrike.spec?.source.kind === 'always', 'Expert Strikes: o Punho do Monge ganha a especialização do grupo brawling')
    ok(!strikes.unarmedStrike(party.ghan, unarmedMod.unarmedAttacks(party.ghan)[0]).spec, 'Quem não é Monge perito não ganha a especialização do Punho')
    const hfSp = hf.weapons.find((w) => w.name.startsWith('Special Unarmed'))
    const hfSpStrike = strikes.weaponStrike(hf, hfSp, null)
    // O jogador mandou tratar o desarmado caseiro como o Punho: ágil, acuidade, grupo brawling.
    const spGear = homebrew.homebrewGear(hf, 'Special Unarmed (1d6)')
    ok(spGear && spGear.traits.includes('Agile') && spGear.traits.includes('Finesse') && spGear.group === 'Brawling', 'O desarmado caseiro tem os traços do Punho')
    const spKnown = strikes.weaponStrike(hf, hfSp, spGear)
    ok(spKnown.traits.agile && spKnown.traits.finesse && spKnown.traits.known, 'Os traços chegam ao Golpe')
    eq(strikes.planStrike(hf, spKnown, NO_MODIFIERS, opts({ map: 1 })).attackTotal, hfSp.attack - 4, 'Special Unarmed: segundo ataque −4 (ágil)')
    ok(spKnown.spec?.source.kind === 'always', 'Special Unarmed: especialização crítica do grupo brawling (Expert Strikes)')
    ok(monk.flurryCheck(hf, spKnown, false).ok, 'Flurry vale no Special Unarmed')
    eq(homebrew.homebrewGear(miranda, 'Special Unarmed (1d6)'), null, 'O desarmado caseiro é só da Hearts Folly')
    ok(hfSpStrike.unarmed && hfSpStrike.damageType === 'contundente, perfurante ou cortante', 'O desarmado caseiro é desarmado e traduz o tipo "B, P or S"')
    ok(critFx.runeCritEffects(['Decaying'])[0].damage.type === 'void' && critFx.runeCritEffects(['Decaying'])[0].damage.persistent, 'Decaying: vazio persistente no crítico')
    // Flurry of Blows, Ki Strike / Inner Upheaval, Stunning Blows, Perfect Strike e a postura.
    eq([1, 7, 8, 9, 15, 17].map(monk.kiStrikeDice).join(), '1,1,1,2,2,3', 'Ki Strike: +1d6 a cada +4 ranks acima do 1º (rank 5 no nível 9, rank 9 no 17)')
    ok(monk.hasKiStrike(hf) && monk.hasPerfectStrike(hf) && monk.hasStunningBlows(hf) && monk.hasFlurryOfBlows(hf) && monk.hasMonasticArcherStance(hf), 'A Hearts Folly tem o kit do Monge')
    ok(!monk.hasKiStrike(party.ghan) && !monk.hasFlurryOfBlows(party.ghan), 'Quem não é Monge não tem Flurry nem Ki Strike')
    ok(monk.flurryCheck(hf, hfFistStrike, false).ok, 'Flurry vale no Punho')
    const hfBow = hf.weapons.find((w) => w.name === 'Longbow')
    const hfBowStrike = strikes.weaponStrike(hf, hfBow, { kind: 'weapon', traits: ['Deadly d10', 'Propulsive', 'Volley 30 ft.'], weaponType: 'ranged', group: 'Bow' })
    ok(!monk.flurryCheck(hf, hfBowStrike, false).ok && monk.flurryCheck(hf, hfBowStrike, false).reason, 'Flurry com arco sem a postura: não vale e diz por quê')
    ok(monk.flurryCheck(hf, hfBowStrike, true).ok, 'Flurry com arco na Monastic Archer Stance')
    ok(monk.kiStrikeApplies(hf, hfFistStrike) && monk.kiStrikeApplies(hf, hfBowStrike) && !monk.kiStrikeApplies(party.ghan, ghanStrike), 'Ki Strike vale no desarmado e no arco (quem tem a postura); outro personagem não')
    ok(monk.perfectStrikeApplies(hf, hfFistStrike) && !monk.perfectStrikeApplies(hf, hfBowStrike), 'Perfect Strike só em ataque desarmado')
    const hfKi = strikes.planStrike(hf, hfFistStrike, NO_MODIFIERS, opts({ extrasOn: { [monk.KI_KEY]: true, [monk.kiTypeKey('void')]: true } }))
    const hfPlain = strikes.planStrike(hf, hfFistStrike, NO_MODIFIERS, opts())
    eq(hfKi.attackTotal, hfPlain.attackTotal + 1, 'Ki Strike: +1 de status no ataque')
    ok(hfKi.extras.some((e) => e.key === 'ki-strike' && e.type === 'void' && e.expr.groups[0].count === 1) && !hfPlain.extras.some((e) => e.key === 'ki-strike'), 'Ki Strike: +1d6 de vazio só com o chip')
    ok(!strikes.planStrike(party.ghan, ghanStrike, NO_MODIFIERS, opts({ extrasOn: { [monk.KI_KEY]: true } })).extras.some((e) => e.key === 'ki-strike'), 'Quem não tem Ki Strike não ganha o dano')
    const hfSecond = strikes.planStrike(hf, hfFistStrike, NO_MODIFIERS, opts({ map: 1 }))
    eq(hfSecond.attackTotal, hfPlain.attackTotal - 4, 'O 2º Golpe do Flurry leva o MAP ágil (−4)')
    const hfFlurry = rolls.flurryRoll(rolls.rollerIdentity(hf), hfFistStrike, [hfPlain, hfSecond], 'Flurry of Blows')
    ok(hfFlurry.rays.length === 2 && hfFlurry.rays.every((r) => r.damage.total >= 1), 'Flurry: dois Golpes numa rolagem só')
    ok(table.sanitizeTableRoll(hfFlurry) !== null && server.sanitizeRoll(hfFlurry) !== null, 'Flurry passa nos dois validadores')
    eq(fighter.classDc(hf), 22, 'CD de classe do Monge: 10 + 7 + treinado 2 + FOR 3')
    ok(/CD 22/.test(monk.stunningBlowsNote(22)), 'Stunning Blows cita a CD de classe')
    ok(monk.isStrikeFocusSpell('Inner Upheaval') && monk.isStrikeFocusSpell('Perfect Strike') && !monk.isStrikeFocusSpell('Unfolding Wind Rush'), 'Ki Strike, Inner Upheaval e Perfect Strike vivem no Golpe; Unfolding Wind Rush é conjuração')
    // Relíquias da Hearts Folly: Redenção Pelas Cinzas e Afinco do Artista (dádivas da AON).
    const hfRelics = relics.relicsOf(hf)
    eq(hfRelics.map((r) => r.id).join(), 'redencao-pelas-cinzas,afinco-do-artista', 'A Hearts Folly tem as duas relíquias')
    const hfWave = hfRelics[0].gifts[0], faith = hfRelics[0].gifts[1], emotion = hfRelics[1].gifts[0], bestow = hfRelics[1].gifts[1]
    ok(relics.giftUnlocked(hfWave, 0, 7) && relics.giftUnlocked(faith, 1, 7) && !relics.giftUnlocked(faith, 1, 4), 'Healing Wave no 1º nível e Word of Faith no 5º (tabela do GM Core)')
    eq(relics.relicHealActivity(hf, hfRelics[0], hfWave).formula, '7d4', 'Healing Wave: 1d4 por nível da relíquia (7)')
    eq(relics.relicHealActivity(hf, hfRelics[0], faith).formula, '7d8', 'Word of Faith: 1d8 por nível do item (7)')
    ok(relics.relicHealActivity(hf, hfRelics[0], faith).reducesFrightened && !relics.relicHealActivity(hf, hfRelics[0], hfWave).reducesFrightened, 'Só a Word of Faith reduz o Amedrontado')
    ok(hfWave.activation.cost === 2 && faith.activation.cost === 2 && emotion.activation.cost === 'reaction' && bestow.activation.cost === 2, 'Custos da AON: 2 ações, 2 ações, reação, 2 ações')
    ok(/rank 4/.test(emotion.facts(7)) && /nível 3/.test(bestow.facts(7)), 'Dominant Emotion: counteract rank 4; Bestow Life: objeto de nível 3')
    ok(relics.relicHealActivity(hf, hfRelics[1], emotion) === null, 'Dominant Emotion não é cura')
    ok(hfRelics.every((r) => r.aspects.length === 2), 'Cada relíquia tem dois aspectos')
    ok(investigator.hasKnownWeaknesses(miranda) && investigator.hasSharedStratagem(miranda), 'Miranda tem Known Weaknesses e Shared Stratagem')
}

// ── Woyd (Clérigo 7, Arton 1515) ──
{
    const woyd = load('woyd7')
    const cl = await import('../src/modules/character-viewer/cleric.ts')
    const mu = await import('../src/modules/character-viewer/mythicUse.ts')
    const sk = await import('../src/modules/character-viewer/skillActions.ts')
    const opts = cl.variantOptionsFor(woyd)
    ok(opts.healingHands && opts.selectiveEnergy, 'Woyd tem Healing Hands e Selective Energy')
    ok(!cl.variantOptionsFor(party.ghan).healingHands, 'Quem não tem o talento não ganha o d10')
    const heal = (n, o) => av.variantFor('Heal', 4, n, o).components[0]
    eq(heal(1, opts).faces, 10, 'Healing Hands: Heal com d10')
    eq(heal(1, {}).faces, 8, 'Sem Healing Hands: d8')
    ok(heal(2, opts).count === 4 && heal(2, opts).flat === 32, 'Heal 4º com 2 ações: 4d10+32')
    ok(av.variantFor('Heal', 4, 3, opts).notes.some((n) => /Selective Energy/.test(n)), 'Selective Energy avisa na emanação')
    ok(!av.variantFor('Heal', 4, 2, opts).notes.some((n) => /Selective Energy/.test(n)), 'Selective Energy não vale fora da área')
    // Banishing Touch: 1d6 (1 ação) / 2d6 (2–3); +1d6 no 4º, +2d6 no 6º, +3d6 no 8º.
    const bt = (r, n) => av.variantFor('Banishing Touch', r, n).components[0]
    eq([bt(2, 1), bt(2, 2), bt(2, 3), bt(4, 1), bt(6, 2), bt(8, 3)].map((c) => c.count).join(), '1,2,2,2,4,5', 'Banishing Touch: dados por ações e rank')
    ok(bt(2, 1).faces === 6 && bt(2, 1).types[0] === 'bludgeoning', 'Banishing Touch: contundente em d6')
    ok(/6 m para o alto e 3 m/.test(av.variantFor('Banishing Touch', 2, 2).notes[0]), 'Banishing Touch: 2 ações lança 6 m para o alto e 3 m para trás')
    ok(rolls.isMythicAttackSpell('Banishing Touch') && !rolls.isMythicAttackSpell('Holy Light'), 'Só a Banishing Touch ataca com proficiência mítica')
    const atk = { parts: [{ label: 'Perito', value: 11, kind: 'prof' }, { label: 'SAB', value: 4, kind: 'ability' }], total: 15, mythicDelta: 6, alreadyMythic: false }
    const myth = rolls.mythicSpellAttack(woyd, atk)
    ok(myth.total === 21 && myth.mythicDelta === null, 'Banishing Touch do Woyd: +21 (nível 7 + 10 + SAB 4), sem ✦ por cima')
    // ✦: Prescience na iniciativa (vence o Ears), Sage's Calling no Recall Knowledge.
    eq(mu.mythicOptionFor(woyd, 'initiative')?.feat, 'Prescience', 'Woyd: ✦ da Percepção de iniciativa é o Prescience')
    ok(/\+1 de status na CA/.test(mu.mythicOptionFor(woyd, 'initiative')?.note ?? ''), 'Prescience anota o +1 na CA e nas salvaguardas')
    eq(mu.mythicOptionFor(woyd, 'initiative-skill')?.feat, 'Prescience', 'Woyd: Prescience vale na iniciativa por perícia')
    eq(mu.mythicOptionFor(party.ghan, 'initiative-skill')?.feat, 'Rewrite Fate', 'Sem Prescience, iniciativa por perícia cai no Rewrite Fate')
    eq(mu.callingOptionFor(woyd, 'Arcana', 'recall')?.feat, "Sage's Calling", "Woyd: ✦ do Recall Knowledge é o Sage's Calling")
    // Matriz dos chamados (auditoria 7): um caso que vale e um que não vale para cada um, pelo texto da AON.
    const CASES = [
        ["Acrobat's Calling", ['Acrobatics', 'tumble-through'], ['Acrobatics', null]],
        ["Artisan's Calling", ['Crafting', 'repair'], ['Crafting', 'recall']],
        ["Bookkeeper's Calling", ['Warfare Lore', 'earn-income'], ['Arcana', 'recall']],
        ["Caretaker's Calling", ['Medicine', 'battle-medicine'], ['Medicine', 'first-aid']],
        ["Demagogue's Calling", ['Intimidation', 'coerce'], ['Intimidation', 'demoralize']],
        ["Guardian's Calling", ['Athletics', 'reposition'], ['Athletics', 'trip']],
        ["Handler's Calling", ['Nature', 'command-animal'], ['Nature', 'recall']],
        ["Hunter's Calling", ['Survival', 'track'], ['Stealth', 'sneak']],
        ["Sage's Calling", ['Society', 'recall'], ['Society', null]],
        ["Thespian's Calling", ['Performance', 'earn-income'], ['Crafting', 'earn-income']],
        ["Thief's Calling", ['Thievery', 'lock'], ['Thievery', 'disable']],
        ["Doomsayer's Calling", ['Medicine', 'treat-wounds'], ['Medicine', 'battle-medicine']],
        ["Dreamer's Calling", ['Occultism', 'recall'], ['Society', 'recall']],
        ["Runelord's Calling", ['Arcana', 'identify-magic'], ['Arcana', 'recall']],
        ["Saga's Calling", ['Diplomacy', 'gather-information'], ['Diplomacy', 'request']],
    ]
    for (const [name, yes, no] of CASES) {
        const who = { ...party.ghan, specials: [...(party.ghan.specials ?? []), name] }
        eq(mu.callingOptionFor(who, ...yes)?.feat ?? null, name, `${name}: vale em ${yes.join(' / ')}`)
        eq(mu.callingOptionFor(who, ...no)?.feat ?? null, null, `${name}: não vale em ${no.join(' / ')}`)
    }
    eq(mu.callingOptionFor({ ...party.ghan, specials: ["Bookkeeper's Calling"] }, 'Warfare Lore', 'recall', false)?.feat ?? null, null, 'Bookkeeper: Lore destreinado não vale')
    eq(mu.callingOptionFor({ feats: [], specials: [], covil: { mythic: { calling: "Hunter's Calling" } } }, 'Perception', 'seek')?.feat, "Hunter's Calling", 'chamado do Criador (covil.mythic) também vale')
    for (const [skill, id] of [['Survival', 'track'], ['Crafting', 'repair'], ['Crafting', 'craft'], ['Intimidation', 'coerce'], ['Nature', 'command-animal'], ['Athletics', 'reposition'], ['Arcana', 'identify-magic'], ['Medicine', 'treat-disease']])
        eq(!!sk.skillActionsFor(skill).find((a) => a.id === id), true, `ação ${id} em ${skill}`)
    eq(mu.mythicOptionFor(party.ghan, 'recall')?.feat, 'Rewrite Fate', "Sem Sage's Calling, Recall Knowledge cai no Rewrite Fate")
    eq(sk.skillActionsFor('Religion').find((a) => a.id === 'recall')?.mythic, 'recall', 'Recall Knowledge libera o ✦ de Recall')
    // Sacred Ground: cura fixa = nível, sem ação; a rolagem fecha nos dois validadores.
    const sg = healActs.featHeal(woyd, 'Sacred Ground')
    ok(sg && sg.actions === 0 && sg.formula === '7' && sg.time === '1 minuto' && sg.daily, 'Sacred Ground: 7 PV, 1 minuto, marca usada')
    eq(healActs.featHeal(party.ghan, 'Sacred Ground'), null, 'Sacred Ground só com o talento')
    const sgRoll = rolls.healRoll(rolls.rollerIdentity(woyd), 'Sacred Ground', 'Cura 7', dice.rollGroups([], 7))
    ok(table.sanitizeTableRoll(sgRoll)?.free?.total === 7 && server.sanitizeRoll(sgRoll)?.free?.total === 7, 'Cura fixa sem dado: os dois validadores aceitam')
    // Relíquia: Brasão da Família (Soul/Emotion) — Absorb Injury (reação, 1×/dia) e Emotion Surge (1 ação, 1×/hora).
    const [brasao] = relics.relicsOf(woyd)
    eq(brasao?.id, 'brasao-da-familia', 'O Woyd tem o Brasão da Família')
    const [absorb, surge] = brasao.gifts
    ok(absorb.activation.cost === 'reaction' && absorb.activation.limited && surge.activation.cost === 1 && surge.activation.limited, 'Custos da AON: reação 1×/dia e 1 ação 1×/hora')
    ok(relics.giftUnlocked(absorb, 0, 7) && relics.giftUnlocked(surge, 1, 7), 'As duas dádivas liberadas no nível 7')
    eq(relics.giftActivity(absorb).time.kind, 'reaction', 'Absorb Injury gasta a reação')
    eq(surge.emotion, 'Pride', 'Emotion Surge do Brasão: emoção Pride')
    eq(relics.emotionSurgeFor(woyd, 'Society', false)?.emotion, 'Pride', 'Pride vale em Sociedade')
    eq(relics.emotionSurgeFor(woyd, 'Religion', true), null, 'Pride não vale no Recall Knowledge de outra perícia')
    eq(relics.emotionSurgeFor(party.ghan, 'Society', false), null, 'Sem a relíquia, sem Emotion Surge')
    eq(relics.EMOTION_SURGE.Dedication.recall, true, 'Dedication vale no Recall Knowledge')
}

// ── Uso de poder sem dado (dádiva de relíquia) ──
{
  const base = { id: 'abc-1', color: '#336699', by: 'Miranda', title: 'Dragon Strike' }
  const used = { ...base, use: { text: 'Usou · 1 ação' } }
  ok(table.sanitizeTableRoll(used)?.use?.text === 'Usou · 1 ação', 'cliente aceita o uso de poder')
  ok(server.sanitizeRoll(used)?.use?.text === 'Usou · 1 ação', 'servidor aceita o uso de poder')
  const withDesc = { ...base, use: { text: 'Usou', desc: 'x'.repeat(900) } }
  ok(table.sanitizeTableRoll(withDesc)?.use?.desc.length === 700 && server.sanitizeRoll(withDesc)?.use?.desc.length === 700, 'a regra do poder é cortada em 700 nos dois')
  ok(table.sanitizeTableRoll({ ...base, use: { text: '  ' } }) === null, 'cliente recusa uso vazio')
  ok(server.sanitizeRoll({ ...base, use: { text: '' } }) === null, 'servidor recusa uso vazio')
  ok(table.sanitizeTableRoll(base) === null && server.sanitizeRoll(base) === null, 'sem nada para mostrar continua recusado')
}

// ── Diário de Campanha: orçamento de XP (GM Core pg. 75-76) e as marcas do Markdown ──
{
  const xp = await import('../src/modules/campaign-journal/xp.ts')
  const blocks = await import('../src/components/markdown/blocks.ts')
  eq(xp.creatureXp(5, 5), 40, 'criatura do nível do grupo vale 40 XP')
  eq(xp.creatureXp(2, 5), 15, 'nível do grupo −3 vale 15 XP (o exemplo do GM Core)')
  eq(xp.creatureXp(9, 5), 160, 'nível do grupo +4 vale 160 XP')
  ok(xp.creatureXp(10, 5) === null && xp.creatureXp(0, 5) === null, 'fora de −4…+4 não está na tabela')
  eq(xp.budgetFor('moderate', 4), 80, 'moderado para 4 personagens: 80 XP')
  eq(xp.budgetFor('severe', 6), 180, 'severo para 6: 120 + 2 × 30')
  eq(xp.budgetFor('low', 3), 40, 'baixo para 3: 60 − 20')
  const boss = xp.encounterXp([{ name: 'Chefe', level: 7, count: 1 }, { name: 'Capanga', level: 1, count: 4 }], 5, 4)
  ok(boss.total === 120 && boss.threat === 'severe', 'Chefe e Capangas (GM Core): 120 XP, ameaça severa')
  const pair = xp.encounterXp([{ name: 'Par', level: 5, count: 2 }], 5, 4)
  eq(pair.threat, 'moderate', 'Par de criaturas do nível: moderada')
  eq(xp.encounterXp([{ name: 'Par', level: 5, count: 2 }], 5, 6).threat, 'trivial', 'o mesmo par para 6 personagens não chega ao baixo (100 XP)')
  const off = xp.encounterXp([{ name: 'Tarrasque', level: 25, count: 1 }], 10, 4)
  ok(off.total === 0 && off.outOfRange[0]?.diff === 15, 'criatura fora da tabela é avisada, não somada')
  eq(JSON.stringify(xp.partyFromLevels([7, 7, 7, 6])), '{"level":7,"size":4}', 'grupo: o nível mais comum')

  const segs = blocks.splitSegments('Intro\n\n:::jogadores Carta do barão\nQuerido **amigo**\n:::\nSegredo do GM\n:::jogadores\nSem fim')
  eq(segs.map((x) => x.kind).join(','), 'text,players,text,players', 'trechos para os jogadores separados do resto')
  eq(segs[1].title, 'Carta do barão', 'título do trecho')
  eq(segs[1].text, 'Querido **amigo**', 'texto do trecho, sem as marcas')
  eq(segs[3].text, 'Sem fim', 'trecho sem fechamento vai até o fim')
  eq(blocks.splitSegments('```\n:::jogadores X\n```').length, 1, 'dentro de bloco de código, `:::` é só texto')
  eq(blocks.withWikiLinks('Fale com [[Barão Ulric]].'), 'Fale com [Barão Ulric](#journal:Bar%C3%A3o%20Ulric).', '[[Nome]] vira link do catálogo')
  eq(blocks.wikiNames('[[A]] e [[B]] e [[A]]').join('|'), 'A|B', 'nomes citados sem repetição')
  const al = blocks.splitAlign('um\n::centro\ndois\n::justificar\ntrês\n```\n::direita\n```', null)
  eq(al.map((x) => `${x.align}:${x.text.trim().split('\n')[0]}`).join('|'), 'null:um|center:dois|justify:três', 'marcas de alinhamento partem o texto (e valem sozinhas na linha)')
  eq(blocks.firstParagraphLine('> citação\n> — Ela\n\n## Visão\n\nTexto corrido.'), 6, 'capitular: pula citação e título')
  eq(blocks.firstParagraphLine('![img](x)\n\n- a\n- b'), null, 'capitular: só imagem e lista não têm parágrafo')
  eq(blocks.alignMark(':::mestre'), null, '`:::` não é marca de alinhamento')
  eq(blocks.alignMark('::right'), 'right', 'marca em inglês')
  eq(blocks.alignAtEnd('a\n::direita', null), 'right', 'o alinhamento em vigor segue adiante')
  eq(blocks.headingsOf('# T\n## Visão geral\ntexto\n:::mestre\n## Segredo\n:::\n### Aparência e A').map((h) => h.id).join('|'), 'visao-geral|mestre-1|aparencia-e-a', 'sumário: trecho do mestre entra como um item, os títulos de dentro não')
  eq(blocks.forPlayers(' O [[Barão]] chegou. '), 'O Barão chegou.', 'o que vai à mesa sai sem as marcas')
  eq(blocks.splitSegments('Intro\n:::players Letter\nHi\n:::').map((x) => x.kind).join(','), 'text,players', ':::players (inglês) é o mesmo bloco')

  // Ficha do Diário → página da Wiki (src/modules/campaign-journal/toWiki.ts).
  const tw = await import('../src/modules/campaign-journal/toWiki.ts')
  const entry = 'Notas soltas ![a](journal/a.png)\n:::jogadores Aparência\nAlto. ![b](journal/b.png)\n:::\n:::mestre Plano\nTrai o barão.\n:::\nMais notas.'
  eq(tw.wikiBodyFrom(entry, 'all'), 'Notas soltas ![a](journal/a.png)\n\n**Aparência**\n\nAlto. ![b](journal/b.png)\n\n:::mestre Plano\nTrai o barão.\n:::\n\nMais notas.',
    'Diário → Wiki: "tudo" leva o texto inteiro, a caixa dos jogadores vira texto e o segredo segue segredo')
  const onlyPlayers = tw.wikiBodyFrom(entry, 'players')
  eq(tw.publicPart(onlyPlayers), '**Aparência**\n\nAlto. ![b](journal/b.png)', 'Diário → Wiki: "só jogadores" deixa visível só a caixa deles')
  eq(tw.secretCount(onlyPlayers), 3, 'Diário → Wiki: o resto vai como trechos do mestre, nada se perde')
  ok(blocks.splitSegments(onlyPlayers).filter((x) => x.kind === 'gm').map((x) => x.text).join('|').includes('Mais notas.'), 'Diário → Wiki: as notas soltas viram segredo')
  eq(tw.wikiCover(null, onlyPlayers), 'journal/b.png', 'Diário → Wiki: sem capa, vale a primeira imagem que os jogadores veem (não a de um segredo)')
  eq(tw.wikiCover('journal/capa.png', onlyPlayers), 'journal/capa.png', 'Diário → Wiki: a capa da ficha vence')
  eq(tw.wikiCover(null, tw.wikiBodyFrom(':::mestre\n![s](journal/s.png)\n:::', 'all')), null, 'Diário → Wiki: imagem só em segredo não vira capa')
  eq(tw.wikiBodyFrom('a\n:::jogadores\nb\n:::', 'players', ':::gm'), ':::gm\na\n:::\n\nb', 'Diário → Wiki: marca do mestre em inglês')

  const df = tw.lineDiff('a\nb\nc', 'a\nB\nc\nd')
  eq(df.map((x) => `${x.kind[0]}:${x.text}`).join('|'), 's:a|d:b|a:B|s:c|a:d', 'Diário → Wiki: diferença por linha (o que sai e o que entra)')
  eq(tw.lineDiff('', 'x').map((x) => x.kind).join(), 'add', 'Diário → Wiki: página vazia, tudo entra')
  eq(tw.lineDiff('x\ny', 'x\ny').every((x) => x.kind === 'same'), true, 'Diário → Wiki: igual, nada muda')
  const entryBase = { kind: 'npc', title: 'Barão', image: null, md: 'novo', tags: ['vilão', 'nobre'], aliases: ['O Velho'], summary: 'Senhor do vale',
    fields: { part: 'Vilão', status: 'Vivo' }, aon: { name: 'Noble', level: 3, url: null, traits: [] }, parentWiki: null }
  const all = { share: 'all', facts: true, aliases: true }
  const pf = tw.pageFrom(entryBase, all)
  ok(pf.fields.part === 'Vilão' && pf.aon.name === 'Noble' && pf.summary === 'Senhor do vale' && pf.aliases.join() === 'O Velho' && pf.parent === null,
    'Diário → Wiki: criar leva ficha rápida, AON, resumo e apelidos')
  const pfBare = tw.pageFrom(entryBase, { share: 'all', facts: false, aliases: false })
  ok(Object.keys(pfBare.fields).length === 0 && pfBare.aon === null && pfBare.summary === '' && pfBare.aliases.length === 0,
    'Diário → Wiki: sem "levar a ficha rápida/apelidos", nada disso vai (a Wiki não tem segredo por campo)')
  eq(tw.pageFrom({ ...entryBase, aliases: ['barão', 'B'] }, all).aliases.join(), 'B', 'Diário → Wiki: apelido igual ao título (dobrado) não vai')
  const wikiPage = { kind: 'npc', title: 'Barão', aliases: ['Velho Barão'], summary: 'antigo', fields: { role: 'nobre' }, aon: null, parent: 'w-mae000', body: 'velho', image: 'wiki/w.png', tags: ['nobre'] }
  const up = tw.updatedPage(wikiPage, entryBase, all)
  ok(up.body === 'novo' && up.image === 'wiki/w.png' && up.tags.join() === 'nobre,vilão' && up.title === 'Barão',
    'Diário → Wiki: atualizar troca o texto, mantém a imagem da Wiki sem capa na ficha e soma as etiquetas')
  ok(up.fields.part === 'Vilão' && !up.fields.role && up.summary === 'Senhor do vale' && up.aon.name === 'Noble' && up.aliases.join() === 'O Velho',
    'Diário → Wiki: atualizar troca a ficha rápida, o resumo, a AON e os apelidos pelos da ficha')
  eq(up.parent, 'w-mae000', 'Diário → Wiki: ficha-mãe fora da Wiki mantém a página-mãe de lá')
  eq(tw.updatedPage(wikiPage, { ...entryBase, parentWiki: 'w-outra00' }, all).parent, 'w-outra00', 'Diário → Wiki: ficha-mãe ligada vira a página-mãe')
  const kept = tw.updatedPage(wikiPage, entryBase, { share: 'all', facts: false, aliases: false })
  ok(kept.fields.role === 'nobre' && kept.summary === 'antigo' && kept.aliases.join() === 'Velho Barão', 'Diário → Wiki: o que não vai fica como está na Wiki')
  const renamed = tw.updatedPage(wikiPage, { ...entryBase, title: 'Barão Vermelho' }, all)
  ok(renamed.title === 'Barão Vermelho' && renamed.aliases.includes('Barão'), 'Diário → Wiki: título trocado, o antigo vira apelido (os [[ ]] seguem achando)')
  eq(tw.updatedPage({ ...wikiPage, image: 'wiki/w.png' }, { ...entryBase, image: 'journal/c.png' }, all).image, 'journal/c.png', 'Diário → Wiki: a capa da ficha substitui a da Wiki')
  const mc = tw.metaChanges(wikiPage, up).map((c) => c.key)
  ok(mc.includes('field:part') && mc.includes('field:role') && mc.includes('aon') && mc.includes('summary') && !mc.includes('title') && !mc.includes('parent'),
    'Diário → Wiki: a diferença lista cada campo que muda, e só eles')
  eq(tw.metaChanges(up, up).length, 0, 'Diário → Wiki: nada muda, nada listado')

  // A barra do editor (src/components/markdown/edit.ts): cada botão aplicado ao texto.
  const ed = await import('../src/components/markdown/edit.ts')
  const apply = (v, t) => ({ v: v.slice(0, t.from) + t.insert + v.slice(t.to), sel: [t.selStart, t.selEnd] })
  const run = (v, s, e, fn, ...args) => apply(v, fn(v, s, e, ...args))
  let r = run('um dois', 3, 7, ed.toggleWrap, '**', 'texto')
  eq(r.v, 'um **dois**', 'Editor: negrito em volta da seleção')
  eq(r.v.slice(...r.sel), 'dois', 'Editor: a seleção segue no texto, sem as marcas')
  eq(run(r.v, ...r.sel, ed.toggleWrap, '**', 'texto').v, 'um dois', 'Editor: negrito de novo tira a marca (por fora)')
  eq(run('um **dois**', 3, 11, ed.toggleWrap, '**', 'texto').v, 'um dois', 'Editor: negrito de novo tira a marca (por dentro)')
  r = run('a ', 2, 2, ed.toggleWrap, '~~', 'texto')
  ok(r.v === 'a ~~texto~~' && r.v.slice(...r.sel) === 'texto', 'Editor: sem seleção, entra o texto de exemplo selecionado')
  eq(run('**a****b**', 5, 5, ed.toggleWrap, '**', 'x').v, '**a****x****b**', 'Editor: cursor entre dois negritos não os junta')
  eq(run('## Velho\nb', 3, 3, ed.setHeading, 3).v, '### Velho\nb', 'Editor: título troca o nível, não empilha #')
  eq(run('### a\n\nb', 0, 8, ed.setHeading, 0).v, 'a\n\nb', 'Editor: texto normal tira o #')
  eq(run('a\nb\n\nc', 0, 7, ed.toggleLines, 'number').v, '1. a\n2. b\n\n3. c', 'Editor: numerada conta de 1 e pula linha em branco')
  eq(run('- a\n- b', 0, 7, ed.toggleLines, 'number').v, '1. a\n2. b', 'Editor: lista vira numerada sem empilhar')
  eq(run('1. a\n2. b', 0, 9, ed.toggleLines, 'number').v, 'a\nb', 'Editor: numerada de novo tira o número')
  eq(run('- [ ] a', 0, 0, ed.toggleLines, 'bullet').v, '- a', 'Editor: tarefa vira lista simples')
  eq(run('x\n\n', 3, 3, ed.toggleLines, 'task').v, 'x\n\n- [ ] ', 'Editor: lista numa linha vazia começa a lista')
  eq(run('> a\n> b', 0, 7, ed.toggleLines, 'quote').v, 'a\nb', 'Editor: citação de novo tira o >')
  r = run('Antes meio depois', 6, 10, ed.wrapBlock, ':::mestre', 'x')
  eq(r.v, 'Antes\n:::mestre\nmeio\n:::\ndepois', 'Editor: bloco parte a linha em volta da seleção')
  eq(r.v.slice(...r.sel), 'meio', 'Editor: o texto de dentro fica selecionado')
  r = run('', 0, 0, ed.wrapBlock, ':::jogadores', 'O que leem.', 'Título')
  ok(r.v === ':::jogadores Título\nO que leem.\n:::' && r.v.slice(...r.sel) === 'Título', 'Editor: bloco dos jogadores com o título selecionado')
  const nested = 'a\n:::jogadores X\nlido\n:::\nb'
  ok(blocks.blockInRange(nested, 17, 17) && blocks.blockInRange(nested, 2, 2) && blocks.blockInRange(nested, 0, 5),
    'Editor: cursor ou seleção dentro/na marca de um bloco = não abre outro')
  ok(!blocks.blockInRange(nested, 0, 1) && !blocks.blockInRange(nested, nested.length, nested.length), 'Editor: fora do bloco, pode')
  ok(!blocks.blockInRange('```\n:::mestre\n```\nx', 17, 17), 'Editor: :::mestre dentro de código não é bloco')
  eq(run('a\nb\nc', 2, 3, ed.alignLines, 'center', 'left').v, 'a\n::centro\nb\n::esquerda\nc', 'Editor: alinhar põe a marca e a da volta')
  eq(run('::centro\nb\n::esquerda', 9, 10, ed.alignLines, 'right', 'left').v, '::direita\nb\n::esquerda', 'Editor: alinhar de novo troca a marca')
  eq(run('a\nb', 0, 1, ed.alignLines, 'center', 'justify', ed.ALIGN_WORD.en).v, '::center\na\n::justify\nb', 'Editor: marcas em inglês')
  eq(run('texto', 5, 5, ed.insertBlock, '---').v, 'texto\n\n---\n', 'Editor: divisória com linha em branco antes (senão vira título)')
  eq(run('a\nb', 1, 1, ed.insertBlock, 'X').v, 'a\n\nX\n\nb', 'Editor: bloco no meio ganha linha em branco depois')
  const tb = ed.tableSnippet('Coluna')
  r = run('', 0, 0, ed.insertBlock, tb.snippet, tb.select)
  eq(r.v.slice(...r.sel), 'Coluna', 'Editor: tabela com o primeiro cabeçalho selecionado')
  r = run('Ditado sábio', 0, 12, ed.quoteWithSignature, 'x', 'Quem disse')
  ok(r.v === '> Ditado sábio\n>\n> — Quem disse\n' && r.v.slice(...r.sel) === 'Quem disse', 'Editor: citação com assinatura em parágrafo próprio')
}

// ── Publicação preparada: a conferência final e a barra (api/_lib/sheet-draft.js) ───────────
{
  const draft = await import('../api/_lib/sheet-draft.js')
  const names = { spell: ['Heal'], feat: ['Toughness'], special: [], item: ['Lost Item'] }
  const longGuide = (title) => ['## Papel', '## Rotina', '## Defesa', '## Dicas'].map((h) => `${h}\n${title} `.padEnd(400, 'x')).join('\n\n')
  const guide = { markdown: longGuide('pt'), generatedAt: 1, en: { markdown: longGuide('en'), generatedAt: 1 } }
  const bundle = { entries: { spell: { Heal: {} }, feat: { Toughness: {} }, special: {}, item: {} }, misses: { spell: {}, feat: {}, special: {}, item: { 'Lost Item': 1 } } }
  eq(draft.missingParts({ names, bundles: { pt: bundle, en: bundle }, guide }).length, 0, 'Preparo: tudo nas duas línguas (o miss conta como resolvido) e os dois guias = pronta')
  const noEn = { ...bundle, entries: { ...bundle.entries, feat: {} } }
  eq(draft.missingParts({ names, bundles: { pt: bundle, en: noEn }, guide }).join(','), 'desc-en', 'Preparo: falta uma descrição em inglês → refaz só o inglês')
  eq(draft.missingParts({ names, bundles: { pt: bundle, en: bundle }, guide: { ...guide, en: null } }).join(','), 'guide-en', 'Preparo: sem o guia em inglês → não publica')
  eq(draft.missingParts({ names, bundles: { pt: null, en: bundle }, guide: { generatedAt: 1, markdown: '## curto' } }).join(','), 'desc-pt,guide-pt,guide-en', 'Preparo: pacote ausente e guia que não parece guia')
  const view = draft.progressView({ names: 10, steps: { lookups: 'done', companions: 'done' }, remaining: { 'desc-pt': 4, 'desc-en': 10 } })
  ok(view.done === 2 + 6 && view.total === 10 * 2 + 5, 'Barra: cada descrição conta nas duas línguas, e cada passo, 1')
  eq(draft.progressView({ names: 3, steps: Object.fromEntries(draft.DRAFT_STEPS.map((s) => [s, 'done'])) }).done, 3 * 2 + 5, 'Barra cheia com tudo feito')
}

// ── Wiki da Mesa: os segredos do GM e os links (api/_lib/wiki-secrets.js) ────────────────────
{
  const w = await import('../api/_lib/wiki-secrets.js')
  const page = '# Barão Ulric\n\nDono da taverna.\n\n:::mestre\nÉ um vampiro.\n:::\n\n## Aparência\n\nAlto e pálido.\n\n:::gm Plano\nQuer o colar.\n:::\n\n## Rumores\n\nDizem que não come alho.'
  const pub = w.stripSecrets(page)
  ok(!pub.includes('vampiro') && !pub.includes('colar') && !pub.includes(':::'), 'Wiki: o jogador não recebe nenhum trecho do mestre (nem :::gm)')
  eq(w.mergeSecrets(page, pub), page, 'Wiki: salvar sem mexer devolve a página igual, segredos no lugar')
  const edited = w.mergeSecrets(page, pub.replace('Alto e pálido.', 'Alto, pálido e magro.'))
  ok(edited.indexOf('Quer o colar') > edited.indexOf('magro') && edited.indexOf('Quer o colar') < edited.indexOf('## Rumores'),
    'Wiki: linha de antes do segredo mudou → o segredo fica no fim da mesma seção')
  const gone = w.mergeSecrets(page, 'Tudo reescrito.')
  ok(gone.includes('É um vampiro.') && gone.includes('Quer o colar.'), 'Wiki: o jogador apagou tudo e nenhum segredo se perde')
  const inline = 'O barão é gentil.\n:::mestre\nÉ um vampiro.\n:::\nMora na colina.'
  eq(w.stripSecrets(inline), 'O barão é gentil.\nMora na colina.', 'Wiki: trecho escondido no meio da frase — o resto segue um parágrafo só')
  eq(w.mergeSecrets(inline, w.stripSecrets(inline)), inline, 'Wiki: o trecho colado volta colado (sem linha em branco a mais)')
  const injected = w.mergeSecrets('', 'oi\n:::mestre\nsegredo do jogador\n:::')
  ok(injected.includes('\\:::mestre') && !w.hasSecrets(injected), 'Wiki: :::mestre escrito pelo jogador vira texto comum')
  eq(w.stripSecrets('```\n:::mestre\n```\nx'), '```\n:::mestre\n```\nx', 'Wiki: dentro de bloco de código, :::mestre é só texto')
  eq(w.stripSecrets('a\n:::mestre\nsem fim'), 'a', 'Wiki: trecho do mestre sem fechamento vai até o fim (e sai)')
  eq(w.linkNames('[[Barão Ulric]], [[wiki:Absalão|a cidade]] e [[barao  ulric]]').join('|'), 'barao ulric|absalao',
    'Wiki: links dobrados (sem acento nem caixa), com rótulo e wiki:, sem repetição')
  eq(w.fold('  ÁRVORE  Ç '), 'arvore c', 'Wiki: a dobra do servidor')
  const blocks = await import('../src/components/markdown/blocks.ts')
  for (const name of ['Barão Ulric', 'AÇÃO  Épica', 'Ilha de Jalmeray']) {
    eq(blocks.foldName(name), w.fold(name), `Wiki: a dobra do cliente é a do servidor (${name})`)
  }
  eq(blocks.splitSegments('a\n:::mestre Plano\nsegredo\n:::\nb').map((x) => x.kind).join(','), 'text,gm,text', 'Wiki: :::mestre é um segmento à parte')
  eq(blocks.splitSegments(':::gm\nx\n:::')[0].kind, 'gm', 'Wiki: :::gm (inglês) é o mesmo bloco')
  eq(blocks.withWikiLinks('[[wiki:Absalão|a cidade]]'), '[a cidade](#journal:wiki%3AAbsal%C3%A3o)', 'Wiki: rótulo e wiki: no link')
  eq(blocks.forPlayers('O [[Barão|velho]] e [[wiki:Absalão]]'), 'O velho e Absalão', 'Wiki: o texto sem marcas usa o rótulo e tira o wiki:')
  eq(blocks.playersText('segredo\n:::jogadores\nA [[Carta]]\n:::\nmais\n:::jogadores X\nB\n:::'), 'A Carta\n\nB', 'Wiki: só os trechos :::jogadores saem do Diário')
}

console.log(`${passed} conferências ok, ${failures} falha(s).`)
process.exit(failures ? 1 : 0)
