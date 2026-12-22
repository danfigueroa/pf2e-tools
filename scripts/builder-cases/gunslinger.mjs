// Casos de regressão do Gunslinger no Criador (ver `check-builder-cases.mjs`).
export const plan = { subclass: { way: 'Way of the Drifter' } }

const CLASS = 'feats/class/gunslinger', ARCHETYPE = 'feats/archetype/gunslinger', SPELLSHOT = 'feats/archetype/spellshot', WIZARD = 'feats/archetype/wizard'
const BOOSTS = { 'boosts-ancestry': { boosts: ['dex', 'int'] }, 'boosts-1': { boosts: ['dex', 'con', 'int', 'str'] } }
/** Caminho: perícia, recarga, façanhas inicial, avançada e maior. */
const WAYS = {
    Drifter: ['acrobatics', 'Reloading Strike', 'Into the Fray', 'Finish the Job', "Drifter's Wake"],
    Pistolero: ['deception', "Raconteur's Reload", 'Ten Paces', "Pistoler's Retort", 'Grim Swagger'],
    Sniper: ['stealth', 'Covered Reload', 'One Shot, One Kill', 'Vital Shot', 'Ghost Shot'],
    Vanguard: ['athletics', 'Clear a Path', 'Living Fortification', 'Spinning Crush', 'Siegebreaker'],
    Spellshot: ['arcana', 'Thoughtful Reload', 'Energy Shot', 'Recall Ammunition', 'Dispelling Bullet'],
    Triggerbrand: ['thievery', 'Touch and Go', 'Spring the Trap', 'Wind Them Up', 'Break Them Down'],
}
const v = (value) => ({ value })
const id = async (lab, path, name, type) => ({ id: (await lab.find(path, name, type)).id })
const way = (lab, name) => id(lab, 'core/class-features', `Way of the ${name}`, 'way')
const weapons = (lab, names) => Promise.all(names.map(async (name) => ({ key: `w-${lab.slugOf(name)}`, item: (await lab.find('items/weapons', name)).id, qty: 1, equipped: true, acquired: 'given' })))
const extra = ({ compiled }) => Object.fromEntries(compiled.equipment.strikes.map((s) => [s.name, s.extraDamage.join()]))
/** Proficiência (0–4) de cada golpe, tirada das parcelas do ataque. */
const ranks = ({ compiled }, level) => Object.fromEntries(compiled.equipment.strikes.map((s) => {
    const prof = compiled.stats && s.attackParts.map((p) => p.value).find((n) => n > level)
    return [s.name, prof ? (prof - level) / 2 : 0]
}))
const taken = (compiled, name) => compiled.taken.find((t) => t.entry.name === name)?.prereq.result
const notes = (compiled) => compiled.warnings.map((w) => w.message).join('\n')

async function slinger(lab, wayName, { level = 1, armory = [], feats = {}, ...rest } = {}) {
    const chosen = wayName ? { 'class-choice:way': await way(lab, wayName) } : {}
    return lab.choose(await lab.blank('Gunslinger', level, { inventory: await weapons(lab, armory), ...rest }), { ...BOOSTS, 'awarded:way-2/choice:skill': v('deception'), ...chosen, ...feats })
}
async function dedicated(lab, wayName, { cls = 'Fighter', level = 2, armory = [], feats = {}, choices = {} } = {}) {
    const all = { ...BOOSTS, 'class-feat-2': await id(lab, ARCHETYPE, 'Gunslinger Dedication'), 'class-feat-2/choice:way': await way(lab, wayName) }
    for (const [slot, name] of Object.entries(feats)) all[slot] = await id(lab, ARCHETYPE, name)
    const state = await lab.blank(cls, level, { inventory: await weapons(lab, armory) })
    const result = await lab.choose(state, { ...all, ...choices })
    return { ...result, state: { ...state, choices: { ...state.choices, ...all, ...choices } } }
}
async function actionsOf(lab, state, compiled) {
    const { characterActions } = await import('../../src/modules/character-builder/sections/characterActions.ts')
    const entries = (await Promise.all(['core/classes', 'core/class-features', ARCHETYPE].map(lab.list))).flat()
    const index = { get: (key) => entries.find((e) => e.id === key) }
    return characterActions({ state, compiled, index }, await lab.list('core/actions')).map((a) => a.entry.name)
}

export default [
    {
        name: 'Proficiências nível a nível, com armas de fogo e bestas um degrau acima, e a edição Remaster no seletor',
        source: 'Guns & Gears (Remastered) pg. 105',
        async run(lab) {
            lab.assert.deepEqual(lab.classes.filter((c) => c.name === 'Gunslinger').map((c) => c.id), ['class:class-20'])
            const armory = ['Flintlock Pistol', 'Arquebus', 'Dwarven Scattergun', 'Dagger', 'Longsword']
            for (const [level, gun, advanced, other, perception, fortitude, reflex, will, dc] of [
                [1, 2, 1, 1, 2, 2, 2, 1, 1], [3, 2, 1, 1, 2, 2, 2, 2, 1], [5, 3, 2, 2, 2, 2, 2, 2, 1], [7, 3, 2, 2, 3, 2, 2, 2, 1], [9, 3, 2, 2, 3, 2, 2, 2, 2],
                [11, 3, 2, 2, 3, 2, 3, 2, 2], [13, 4, 3, 3, 3, 2, 3, 2, 2], [17, 4, 3, 3, 3, 3, 3, 2, 3], [19, 4, 3, 3, 4, 3, 3, 2, 3]]) {
                const hero = await slinger(lab, 'Drifter', { level, armory })
                const p = hero.compiled.proficiency
                lab.assert.deepEqual([p.perception, p.fortitude, p.reflex, p.will, p.classDC], [perception, fortitude, reflex, will, dc], `nível ${level}`)
                lab.assert.deepEqual(ranks(hero, level), { Fist: other, 'Flintlock Pistol': gun, Arquebus: gun, 'Dwarven Scattergun': advanced, Dagger: other, Longsword: other }, `golpes do nível ${level}`)
            }
        },
    },
    {
        name: "Slinger's Precision: 1d4 na arma de fogo e +2 na besta, 1d6 e +3 no 13º; nada com Repeating, arco ou o arquétipo",
        source: "Guns & Gears (Remastered) pg. 105 (Slinger's Precision; Gunslinging Legend)",
        async run(lab) {
            const armory = ['Flintlock Pistol', 'Crossbow', 'Air Repeater', 'Repeating Crossbow', 'Longbow', 'Axe Musket (Ranged)', 'Axe Musket (Melee)']
            for (const [level, gun, bow] of [[1, '1d4 precision', '2 precision'], [12, '1d4 precision', '2 precision'], [13, '1d6 precision', '3 precision']]) {
                const hero = await slinger(lab, 'Drifter', { level, armory })
                lab.assert.deepEqual(extra(hero), { Fist: '', 'Flintlock Pistol': gun, Crossbow: bow, 'Air Repeater': '', 'Repeating Crossbow': '', Longbow: '', 'Axe Musket (Ranged)': gun, 'Axe Musket (Melee)': '' }, `nível ${level}`)
                lab.assert.deepEqual(hero.sheet.build.weapons.find((w) => w.name === 'Flintlock Pistol').extraDamage, [gun], 'vai para a ficha')
            }
            lab.assert.equal(extra(await dedicated(lab, 'Drifter', { armory }))['Flintlock Pistol'], '')
        },
    },
    {
        name: 'Arma de combinação: a parte corpo a corpo usa a proficiência da parte de fogo, só na classe',
        source: 'Guns & Gears (Remastered) pg. 105',
        async run(lab) {
            const armory = ['Axe Musket (Melee)', 'Explosive Dogslicer (Melee)', 'Longsword']
            for (const [level, martial, advanced, plain] of [[1, 2, 1, 1], [5, 3, 2, 2], [13, 4, 3, 3]]) {
                lab.assert.deepEqual(ranks(await slinger(lab, 'Triggerbrand', { level, armory }), level), { Fist: plain, 'Axe Musket (Melee)': martial, 'Explosive Dogslicer (Melee)': advanced, Longsword: plain }, `nível ${level}`)
            }
            lab.assert.equal(ranks(await dedicated(lab, 'Drifter', { cls: 'Wizard', armory }), 2)['Axe Musket (Melee)'], 0)
        },
    },
    {
        name: 'Repeating Hand Crossbow conta como besta; Advanced Shooter trata as avançadas como marciais',
        source: 'Guns & Gears (Remastered) pg. 113 (Advanced Shooter); Battlecry! pg. 118',
        async run(lab) {
            const armory = ['Repeating Hand Crossbow', 'Dwarven Scattergun', 'Longbow']
            const feats = { 'class-feat-6': await id(lab, CLASS, 'Advanced Shooter') }
            for (const [level, before, after, bow] of [[6, 2, 3, 2], [13, 3, 4, 3]]) {
                const plain = ranks(await slinger(lab, 'Drifter', { level, armory }), level), trained = ranks(await slinger(lab, 'Drifter', { level, armory, feats }), level)
                lab.assert.deepEqual([plain['Repeating Hand Crossbow'], plain['Dwarven Scattergun'], plain.Longbow], [before, before, bow])
                lab.assert.deepEqual([trained['Repeating Hand Crossbow'], trained['Dwarven Scattergun'], trained.Longbow], [after, after, bow])
            }
        },
    },
    {
        name: 'Cada caminho treina a perícia dele e dá a recarga e as três façanhas; o Spellshot usa INT na CD de classe, sem aviso falso',
        source: 'Guns & Gears (Remastered) pp. 105, 108–110 e 140; Impossible Lands pg. 107',
        async run(lab) {
            for (const [name, [skill, reload, ...deeds]] of Object.entries(WAYS)) {
                for (const [level, n] of [[1, 1], [9, 2], [15, 3]]) {
                    const choices = { ...BOOSTS, 'awarded:way-2/choice:skill': v('deception'), 'class-choice:way': await way(lab, name) }
                    const state = { ...(await lab.blank('Gunslinger', level)), choices }
                    const { compiled } = await lab.compile(state)
                    const have = await actionsOf(lab, state, compiled)
                    lab.assert.deepEqual([reload, ...deeds].filter((d) => have.some((h) => h.toLowerCase() === d.toLowerCase())), [reload, ...deeds.slice(0, n)], `${name} ${level}`)
                    lab.assert.equal(compiled.skills.rank[skill], 1, name)
                    lab.assert.ok(compiled.stats.classDC.parts.some((p) => p.label === (name === 'Spellshot' ? 'INT' : 'DES')), name)
                    lab.assert.doesNotMatch(notes(compiled), /^Way of the/m)
                }
            }
        },
    },
    {
        name: 'Talento de outro caminho reprova; Hair Trigger pede a primeira façanha, que o arquétipo só tem com Slinger’s Readiness',
        source: "Guns & Gears (Remastered) pp. 114 (Sniper's Aim), 118 (Hair Trigger) e 127",
        async run(lab) {
            const aim = await lab.find(CLASS, "Sniper's Aim"), hair = await lab.find(CLASS, 'Hair Trigger')
            const at = ({ compiled }, feat) => compiled.featEligibility('class-feat-20', 20, feat).result
            const of = (name) => slinger(lab, name, { level: 20 })
            lab.assert.deepEqual([at(await of('Sniper'), aim), at(await of('Drifter'), aim), at(await of(), aim)], ['ok', 'fail', 'unknown'])
            lab.assert.equal(at(await of('Vanguard'), hair), 'ok')
            const archer = (feats) => dedicated(lab, 'Sniper', { level: 20, feats })
            lab.assert.deepEqual([at(await archer({}), aim), at(await archer({}), hair), at(await archer({ 'class-feat-6': "Slinger's Readiness" }), hair)], ['ok', 'fail', 'ok'])
            lab.assert.equal(at(await lab.choose(await lab.blank('Fighter', 20), {}), aim), 'fail')
        },
    },
    {
        name: 'Gunslinger Dedication: a perícia do caminho, outra se já treinada, e a do Pistolero à escolha; Spellshot só para a classe',
        source: 'Guns & Gears (Remastered) pp. 109, 127 e 140',
        async run(lab) {
            const pending = ({ compiled }) => compiled.pending.map((p) => p.key).filter((k) => k.startsWith('class-feat-2'))
            const KEY = 'class-feat-2/choice:way'
            const drifter = await dedicated(lab, 'Drifter')
            lab.assert.deepEqual([drifter.compiled.skills.rank.acrobatics, pending(drifter)], [1, []])
            // O Rogue já é treinado em Stealth.
            lab.assert.deepEqual(pending(await dedicated(lab, 'Sniper', { cls: 'Rogue' })), [`${KEY}/choice:swap-stealth`])
            lab.assert.deepEqual(pending(await dedicated(lab, 'Pistolero')), [`${KEY}/choice:skill`])
            const pistolero = await dedicated(lab, 'Pistolero', { choices: { [`${KEY}/choice:skill`]: v('intimidation') } })
            lab.assert.deepEqual([pistolero.compiled.skills.rank.intimidation, pistolero.compiled.skills.rank.deception, pending(pistolero)], [1, 0, []])
            const spellshot = await dedicated(lab, 'Spellshot')
            lab.assert.deepEqual([spellshot.compiled.skills.rank.arcana, pending(spellshot)], [0, [KEY]])
            lab.assert.match(notes(spellshot.compiled), /Spellshot é um arquétipo da própria classe/)
        },
    },
    {
        name: "Talentos do arquétipo: Eagle Eye dá mestre em Percepção; Slinger's Readiness e Practiced Reloads mostram as ações do caminho",
        source: 'Guns & Gears (Remastered) pg. 127',
        async run(lab) {
            // Cleric fica em perito na Percepção e treinado nas armas.
            const feats = { 'class-feat-6': "Slinger's Readiness", 'class-feat-10': 'Practiced Reloads', 'class-feat-12': 'Eagle Eye', 'class-feat-14': 'Advanced Firearm Familiarity' }
            const cleric = await dedicated(lab, 'Vanguard', { cls: 'Cleric', level: 14, feats })
            lab.assert.equal(cleric.compiled.proficiency.perception, 3)
            lab.assert.equal((await dedicated(lab, 'Vanguard', { cls: 'Cleric', level: 11 })).compiled.proficiency.perception, 2)
            // "expert in any kind of weapon or unarmed attack": treinado em tudo reprova.
            lab.assert.equal(taken(cleric.compiled, 'Advanced Firearm Familiarity'), 'fail')
            lab.assert.equal(taken((await dedicated(lab, 'Vanguard', { level: 14, feats })).compiled, 'Advanced Firearm Familiarity'), 'ok')
            const have = await actionsOf(lab, cleric.state, cleric.compiled)
            lab.assert.deepEqual(['Clear a Path', 'Living Fortification', 'Spinning Crush'].map((n) => have.includes(n)), [true, true, false])
        },
    },
    {
        name: 'Spellshot Dedication conta como Wizard: grimório, talentos do arquétipo e os espaços do Arcane Breadth',
        source: 'Guns & Gears (Remastered) pp. 140–141; Player Core pg. 223 (Arcane Breadth)',
        async run(lab) {
            const feats = { 'class-feat-2': await id(lab, SPELLSHOT, 'Spellshot Dedication'), 'class-feat-4': await id(lab, WIZARD, 'Basic Wizard Spellcasting'), 'class-feat-6': await id(lab, WIZARD, 'Basic Arcana'), 'class-feat-8': await id(lab, WIZARD, 'Arcane Breadth') }
            for (const [level, slots] of [[2, [2]], [4, [2, 1]], [8, [2, 2, 1, 1]]]) {
                const own = Object.fromEntries(Object.entries(feats).filter(([slot]) => Number(slot.split('-')[2]) <= level))
                const { compiled } = await slinger(lab, 'Spellshot', { level, feats: own })
                const [caster] = compiled.casters
                lab.assert.deepEqual([caster.perDay.filter(Boolean), caster.spellbook, caster.attribute], [slots, true, 'int'], `nível ${level}`)
                for (const t of compiled.taken.filter((x) => own[x.slot])) lab.assert.equal(t.prereq.result, 'ok', t.entry.name)
            }
        },
    },
    {
        name: 'Munitions Crafter e Machinist dizem quantos consumíveis, fórmulas e frascos; Perfect Readiness diz o que a Ficha não marca',
        source: 'Guns & Gears (Remastered) pp. 111, 113 e 119; Player Core 2 pg. 173',
        async run(lab) {
            const crafter = await id(lab, CLASS, 'Munitions Crafter')
            for (const [level, daily] of [[1, 5], [4, 6], [5, 7], [20, 14]]) {
                const { compiled } = await slinger(lab, 'Drifter', { level, feats: { 'class-feat-1': crafter } })
                lab.assert.match(notes(compiled), new RegExp(`Munitions Crafter: ${daily} consumíveis por dia.* 0 de 5 em Equipamento`), `nível ${level}`)
                lab.assert.equal(compiled.skills.rank.crafting, 1)
                lab.assert.ok(taken(compiled, 'Alchemical Crafting'), 'o benefício dá o Alchemical Crafting')
            }
            const formulas = (await lab.list('items/consumables')).filter((e) => ['Black Powder', 'Bane Ammunition'].includes(e.name) && !e.superseded).map((e) => e.id)
            const { compiled } = await slinger(lab, 'Drifter', { level: 20, formulas, feats: { 'class-feat-1': crafter, 'class-feat-6': await id(lab, CLASS, 'Munitions Machinist'), 'class-feat-20': await id(lab, CLASS, 'Perfect Readiness') } })
            lab.assert.match(notes(compiled), new RegExp(` ${formulas.length} de 5 em Equipamento`))
            lab.assert.match(notes(compiled), /Munitions Machinist: até 4 frascos versáteis/)
            lab.assert.match(notes(compiled), /Perfect Readiness: você fica acelerado/)
            lab.assert.doesNotMatch(notes(compiled), /Munitions \w+ tem um efeito que o app não soma/)
        },
    },
]
