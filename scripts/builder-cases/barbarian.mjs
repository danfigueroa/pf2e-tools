// Casos de regressão do Barbarian no Criador (ver `check-builder-cases.mjs`).
import { hasSpecial } from '../../src/pathbuilder/specials.ts'
import { animalAttackEntry } from '../../api/_lib/gear-core.js'
import { slugOf } from '../builder-autofill.mjs'

export const plan = { attrs: ['str', 'con', 'dex', 'wis'], subclass: { instinct: 'Dragon' } }

const strike = (r, key) => r.compiled.equipment.strikes.find((s) => s.key === key)
const armed = async (lab, names) => Promise.all(names.map(async (n) => ({ key: slugOf(n), item: (await lab.find('items/weapons', n)).id, qty: 1, acquired: 'given' })))

const feat = async (lab, name, path = 'feats/class/barbarian') => ({ id: (await lab.find(path, name)).id })
const instinct = async (lab, name) => ({ 'class-choice:instinct': { id: (await lab.find('core/class-features', name, 'instinct')).id } })

export default [
    {
        name: 'Weapon Specialization soma 2 no 7º e 3 no 13º; a Greater dobra para 6 no 15º, na arma, no punho e na Ficha',
        source: 'Player Core 2 pg. 70 (Weapon Specialization, Greater Weapon Specialization)',
        async run(lab) {
            const { assert, full, compile, blank } = lab
            for (const [level, spec] of [[6, 0], [7, 2], [13, 3], [15, 6]]) {
                const r = await compile({ ...full.levels[level].state, inventory: await armed(lab, ['Greataxe']) })
                for (const key of ['greataxe', 'fist']) assert.equal(strike(r, key).damageBonus - r.compiled.attributes.mod.str, spec, `${key} no ${level}º`)
                assert.equal(hasSpecial(r.sheet.build, 'Greater Weapon Specialization'), level >= 15, `a Ficha no ${level}º`)
            }
            // O catálogo dá ao nome repetido um sufixo diferente em cada classe.
            for (const name of ['Gunslinger', 'Inventor', 'Investigator', 'Monk']) {
                const r = await compile({ ...await blank(name, 15), inventory: await armed(lab, ['Dagger']) })
                assert.equal(strike(r, 'dagger').damageParts.at(-1).value, 6, `${name} mestre em arma simples no 15º`)
            }
        },
    },
    {
        name: 'Furious Footfalls soma 5 pés ao Deslocamento a partir do 3º',
        source: 'Player Core 2 pg. 70 (Furious Footfalls)',
        async run({ assert, full }) {
            const speed = (n) => full.levels[n].compiled.stats.speed.total
            assert.equal(speed(3) - speed(2), 5)
            const { speed: base, speedBonus } = full.levels[3].sheet.build.attributes
            assert.equal(base + speedBonus, speed(3), 'a ficha publicada')
        },
    },
    {
        name: 'Raging Intimidation só concede Intimidating Glare com treino em Intimidação, e Scare to Death com lendário',
        source: 'Player Core 2 pg. 77 (Raging Intimidation)',
        async run(lab) {
            const { assert, full, choose } = lab
            const { state } = full.levels[20]
            const pick = { 'class-feat-1': await feat(lab, 'Raging Intimidation') }
            for (const [rank, want] of [[0, []], [1, ['Intimidating Glare']], [4, ['Intimidating Glare', 'Scare to Death']]]) {
                const ups = Object.fromEntries([3, 5, 7, 9, 11, 13, 15, 17, 19].map((n) => [`skill-increase-${n}`, { skills: ['skill:athletics'] }]))
                const trained = { 'skills-1': { skills: ['skill:nature', 'skill:arcana', 'skill:crafting', ...(rank ? ['skill:intimidation'] : [])] }, 'skills-int-5': { skills: [] }, 'skills-int-10': { skills: [] }, 'skills-int-15': { skills: [] }, 'skills-int-20': { skills: [] } }
                if (rank === 4) for (const n of [3, 7, 15]) ups[`skill-increase-${n}`] = { skills: ['skill:intimidation'] }
                const { compiled } = await choose(state, { ...trained, ...ups, ...pick })
                assert.equal(compiled.skills.rank.intimidation, rank, 'o caso precisa deste rank')
                assert.deepEqual(compiled.taken.filter((t) => /^(Intimidating Glare|Scare to Death)$/.test(t.entry.name) && t.kind === 'granted').map((t) => t.entry.name), want, `rank ${rank}`)
            }
        },
    },
    {
        name: 'Animal Skin leva a defesa sem armadura a especialista já no 6º',
        source: 'Player Core 2 pg. 78 (Animal Skin)',
        async run(lab) {
            const { assert, full, choose } = lab
            const { state } = full.levels[6]
            const bare = { ...await instinct(lab, 'Animal') }
            const before = (await choose(state, { ...bare, 'class-feat-6': await feat(lab, 'Cleave') })).compiled
            const after = (await choose(state, { ...bare, 'class-feat-6': await feat(lab, 'Animal Skin') })).compiled
            assert.equal(after.stats.ac.total - before.stats.ac.total, 2)
            assert.equal(after.proficiency.defenses.medium, 1, 'a armadura média não sobe')
        },
    },
    {
        name: 'Unstoppable Juggernaut dá resistência a todo dano igual a 3 + CON',
        source: 'Player Core 2 pg. 85 (Unstoppable Juggernaut)',
        async run(lab) {
            const { compiled, sheet } = await lab.choose(lab.full.levels[20].state, { 'class-feat-20': await feat(lab, 'Unstoppable Juggernaut') })
            lab.assert.ok(sheet.build.resistances.includes(`all damage ${3 + compiled.attributes.mod.con}`), JSON.stringify(sheet.build.resistances))
        },
    },
    {
        name: 'Animal, dragão, elemento, tipo do Giant e tradições da Superstition são perguntados no nível certo',
        source: 'Player Core 2 pp. 74–75 (Animal, Dragon, Giant e Superstition Instinct); Rage of Elements pg. 54',
        async run(lab) {
            const { assert, blank, choose, compile } = lab
            const { state } = lab.full.levels[20]
            const want = { Animal: ['animal', 1, 22], Dragon: ['dragon', 1, 50], Elemental: ['element', 1, 11], Giant: ['giant-resistance', 9, 3], Superstition: ['superstition-traditions', 9, 4] }
            for (const name of ['Animal', 'Dragon', 'Elemental', 'Giant', 'Superstition', 'Fury', 'Spirit', 'Decay', 'Ligneous']) {
                const pick = await instinct(lab, name)
                const got = (await choose(state, pick)).compiled.featureChoices.map((c) => [c.key.replace('class-choice:feature-', ''), c.level, c.options.length])
                assert.deepEqual(got, want[name] ? [want[name]] : [], name)
            }
            // Sem escolher, falta; o dragão legado vem com a etiqueta.
            const fresh = await blank('Barbarian', 1)
            const { compiled } = await compile({ ...fresh, choices: { ...fresh.choices, ...await instinct(lab, 'Dragon') } })
            assert.ok(compiled.pending.some((p) => p.key === 'class-choice:feature-dragon'), 'o tipo de dragão fica pendente')
            assert.match(compiled.featureChoices[0].options.find((o) => o.value === 'red').hint, /Legado|Legacy/)
        },
    },
    {
        name: 'O instinto Animal dá os ataques desarmados do animal, com o dado maior no 7º, e a Ficha sabe os traços deles',
        source: 'Player Core 2 pg. 74 (Animal Instinct, Bestial Rage e Specialization Ability)',
        async run(lab) {
            const { assert, full, choose } = lab
            const bear = { ...await instinct(lab, 'Animal'), 'class-choice:feature-animal': { value: 'bear' } }
            for (const [level, jaws, claw, spec] of [[1, 'd10', 'd6', 0], [7, 'd12', 'd8', 2], [15, 'd12', 'd8', 6]]) {
                const r = await choose(full.levels[level].state, bear)
                const [a, b] = ['Jaws (Bear)', 'Claw (Bear)'].map((n) => strike(r, `animal:${n}`))
                assert.deepEqual([a.die, b.die, a.damageType, b.damageType, a.category], [jaws, claw, 'Piercing', 'Slashing', 'unarmed'], `nível ${level}`)
                assert.equal(a.attack, level + 2 * r.compiled.proficiency.attacks.unarmed + r.compiled.attributes.mod.str)
                assert.equal(a.damageBonus, r.compiled.attributes.mod.str + spec)
                const sheet = r.sheet.build.weapons.find((w) => w.name === 'Claw (Bear)')
                assert.deepEqual([sheet.die, sheet.prof, sheet.attack], [claw, 'unarmed', b.attack], 'a ficha publicada')
            }
            // O servidor devolve os traços pelo nome: os dois lados têm de concordar.
            for (const o of (await choose(full.levels[1].state, bear)).compiled.featureChoices[0].options) {
                const r = await choose(full.levels[1].state, { ...bear, 'class-choice:feature-animal': { value: o.value } })
                const own = r.compiled.equipment.strikes.filter((s) => s.key.startsWith('animal:'))
                assert.ok(own.length, o.label)
                for (const s of own) assert.deepEqual(animalAttackEntry(s.name)?.traits, s.traits, s.name)
            }
        },
    },
    {
        name: 'O instinto Fury dá um talento de Barbarian de 1º nível a mais',
        source: 'Player Core 2 pg. 75 (Fury Instinct, Unstoppable Frenzy)',
        async run(lab) {
            const { assert, full, choose } = lab
            const slots = async (name) => (await choose(full.levels[1].state, await instinct(lab, name))).compiled.featSlots.filter((s) => s.kind === 'class' && s.level === 1)
            const bonus = (await slots('Fury')).find((s) => s.key === 'instinct-feat-1')
            assert.deepEqual([bonus?.maxLevel, bonus?.trait], [1, 'barbarian'])
            assert.equal((await slots('Fury')).length, (await slots('Giant')).length + 1)
        },
    },
    {
        name: 'O dano da Fúria e a Raging Resistance de cada instinto saem no aviso, por nível',
        source: 'Player Core 2 pp. 70 e 74–75; Rage of Elements pg. 54; War of Immortals pg. 60; Pathfinder #202 pp. 70–71',
        async run(lab) {
            const { assert, full, choose } = lab
            const table = { Animal: [2, 5, 12], Dragon: [4, 8, 16], Elemental: [4, 6, 12], Fury: [3, 7, 13], Giant: [6, 10, 18], Spirit: [3, 7, 13], Superstition: [3, 7, 13], Decay: [6, 10, 18], Ligneous: [6, 10, 18] }
            for (const [name, damage] of Object.entries(table)) {
                const pick = await instinct(lab, name)
                for (const [i, level] of [1, 7, 15].entries()) {
                    const { compiled } = await choose(full.levels[level].state, pick)
                    const text = compiled.warnings.map((w) => w.message).find((m) => m.startsWith(`Fúria do instinto ${name}:`))
                    assert.ok(text?.includes(`+${damage[i]} de dano`), `${name} no ${level}º: ${text}`)
                    assert.equal(text.includes(`Raging Resistance ${3 + compiled.attributes.mod.con}:`), level >= 9, `${name} no ${level}º: ${text}`)
                }
            }
        },
    },
    {
        name: 'Talento de outro instinto reprova; a Scouring Rage aceita só instinto que troca o tipo do dano',
        source: 'Player Core 2 pp. 74, 78 (Draconic Arrogance) e 80 (Scouring Rage)',
        async run(lab) {
            const { assert, full, choose } = lab
            const result = async (name, featName, slot) => (await choose(full.levels[6].state, { ...await instinct(lab, name), [slot]: await feat(lab, featName) })).compiled.taken.find((t) => t.slot === slot).prereq.result
            assert.equal(await result('Dragon', 'Draconic Arrogance', 'class-feat-2'), 'ok')
            assert.equal(await result('Animal', 'Draconic Arrogance', 'class-feat-2'), 'fail')
            for (const [name, want] of [['Dragon', 'ok'], ['Spirit', 'ok'], ['Fury', 'fail'], ['Giant', 'fail']]) assert.equal(await result(name, 'Scouring Rage', 'class-feat-4'), want, name)
        },
    },
    {
        name: 'Elemental Evolution só oferece o tipo não escolhido do elemento e o tipo extra dele',
        source: 'Rage of Elements pg. 54 (Elemental Evolution)',
        async run(lab) {
            const { assert, full, choose } = lab
            for (const [value, want] of [['water-cold', ['bludgeoning', 'acid']], ['fire-fire', ['cold']], ['metal-slashing', ['piercing', 'electricity']]]) {
                const { compiled } = await choose(full.levels[2].state, { ...await instinct(lab, 'Elemental'), 'class-choice:feature-element': { value }, 'class-feat-2': await feat(lab, 'Elemental Evolution') })
                assert.deepEqual(compiled.featChildren.find((c) => c.key === 'class-feat-2/choice:damage').options.map((o) => o.value), want, value)
            }
        },
    },
    {
        name: 'No arquétipo, a Instinct Ability pede o detalhe do instinto da dedicação, e o talento extra só com Fury',
        source: 'Player Core 2 pg. 176 (Barbarian Dedication, Instinct Ability, Juggernaut\'s Fortitude, Barbarian Resiliency)',
        async run(lab) {
            const { assert, choose } = lab
            const { full } = await lab.hero('Fighter', 12, { attrs: ['str', 'con'], dedication: 'Barbarian' }).then((h) => ({ full: h }))
            const path = 'feats/archetype/barbarian'
            const { state } = full.levels[12]
            const ability = { 'class-feat-6': await feat(lab, 'Instinct Ability', path) }
            const asks = async (name) => {
                const r = await choose(state, { ...ability, 'class-feat-2/choice:instinct': { id: (await lab.find('core/class-features', name, 'instinct')).id } })
                return r.compiled.featChildren.filter((c) => c.parent === 'class-feat-6').map((c) => c.key.split(':')[1])
            }
            assert.deepEqual(await asks('Giant'), [])
            assert.deepEqual(await asks('Fury'), ['furyInstinct'])
            assert.deepEqual(await asks('Animal'), ['instinctDetail'])
            const wolf = await choose(state, { ...ability, 'class-feat-2/choice:instinct': { id: (await lab.find('core/class-features', 'Animal', 'instinct')).id }, 'class-feat-6/choice:instinctDetail': { value: 'wolf' } })
            assert.equal(strike(wolf, 'animal:Jaws (Wolf)')?.die, 'd10', 'sem a Weapon Specialization do Barbarian o dado não sobe')
        },
    },
    {
        name: 'Os talentos Resiliency dos arquétipos dão 3 PV por talento do arquétipo e olham os PV da classe',
        source: 'Player Core 2 pg. 176 (Barbarian Resiliency); Player Core pg. 219 (Fighter Resiliency)',
        async run(lab) {
            const { assert, choose, hero } = lab
            const wizard = await hero('Wizard', 12, { attrs: ['int', 'str', 'con'], dedication: 'Barbarian' })
            const path = 'feats/archetype/barbarian'
            const picks = { 'class-feat-2': await feat(lab, 'Barbarian Dedication', path), 'class-feat-6': await feat(lab, 'Instinct Ability', path), 'class-feat-12': await feat(lab, "Juggernaut's Fortitude", path) }
            const hp = async (extra) => (await choose(wizard.levels[12].state, { ...picks, ...extra })).compiled
            const without = await hp({ 'class-feat-4': await feat(lab, 'Basic Fury', path) })
            const withIt = await hp({ 'class-feat-4': await feat(lab, 'Barbarian Resiliency', path) })
            const own = withIt.taken.filter((t) => t.entry.feat?.archetype?.includes('Barbarian')).length
            assert.ok(own >= 4)
            assert.equal(withIt.stats.hp.total - without.stats.hp.total, 3 * own)
            assert.equal(withIt.taken.find((t) => t.slot === 'class-feat-4').prereq.result, 'ok')
            // Juggernaut's Fortitude leva a mestre quem a classe deixa em especialista.
            assert.equal(wizard.compiled.proficiency.fortitude, 2)
            assert.equal(withIt.proficiency.fortitude, 3)
            // O Barbarian dá 12 por nível: a Fighter Resiliency pede uma classe de até 8.
            const { compiled } = await choose(lab.full.levels[4].state, { 'class-feat-4': await feat(lab, 'Fighter Resiliency', 'feats/archetype/fighter') })
            assert.equal(compiled.taken.find((t) => t.slot === 'class-feat-4').prereq.result, 'fail')
        },
    },
    {
        name: 'Barbarian 10 de instinto Giant com Fighter Dedication no arquétipo livre: talentos aceitos e números do nível',
        source: 'Player Core 2 pp. 70, 75, 79, 81 e 82; Player Core pp. 141, 143 e 219 (Basic e Advanced Maneuver, Reactive Striker)',
        async run(lab) {
            const { assert, choose, hero } = lab
            const { state } = (await hero('Barbarian', 10, { attrs: ['str', 'dex', 'con', 'cha'], skills: ['athletics', 'acrobatics'], subclass: { instinct: 'Giant' }, freeArchetype: true, dedication: 'Fighter' })).levels[10]
            const F = 'feats/archetype/fighter', W = 'feats/class/fighter'
            const r = await choose({ ...state, inventory: await armed(lab, ['Greataxe']) }, {
                'class-feat-2': await feat(lab, 'No Escape'), 'class-feat-6': await feat(lab, "Giant's Stature"), 'class-feat-8': await feat(lab, 'Renewed Vigor'), 'class-feat-10': await feat(lab, 'Terrifying Howl'),
                'archetype-feat-2': await feat(lab, 'Fighter Dedication', F), 'archetype-feat-4': await feat(lab, 'Basic Maneuver', F), 'archetype-feat-4/choice:basicManeuver': await feat(lab, 'Vicious Swing', W),
                'archetype-feat-6': await feat(lab, 'Reactive Striker', F), 'archetype-feat-8': await feat(lab, 'Advanced Maneuver', F), 'archetype-feat-8/choice:advancedFeat': await feat(lab, 'Slam Down', W),
                'archetype-feat-10': await feat(lab, 'Advanced Maneuver', F), 'archetype-feat-10/choice:advancedFeat': await feat(lab, 'Quick Reversal', W),
                'class-choice:feature-giant-resistance': { value: 'fire' },
            })
            const { compiled: c } = r
            assert.deepEqual(c.taken.filter((t) => /^(class|archetype)-feat/.test(t.slot) && t.prereq.result !== 'ok').map((t) => t.entry.name), [])
            assert.deepEqual(c.warnings.filter((w) => w.code === 'DUPLICATE_FEAT'), [], 'Advanced Maneuver se repete')
            assert.deepEqual([c.proficiency.fortitude, c.proficiency.reflex, c.proficiency.will, c.proficiency.perception, c.proficiency.attacks.martial, c.proficiency.defenses.medium], [3, 2, 2, 2, 2, 1])
            const axe = strike(r, 'greataxe'), { str, con } = c.attributes.mod
            assert.deepEqual([axe.attack, axe.damageBonus], [10 + 4 + str, str + 2])
            assert.ok(c.warnings.some((w) => w.message.includes('+10 de dano') && w.message.includes(`Raging Resistance ${3 + con}: contundente e fogo`)), 'a Fúria do Giant no 10º')
        },
    },
]
