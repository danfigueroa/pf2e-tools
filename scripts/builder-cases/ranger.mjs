// Casos de regressão do Ranger no Criador (ver `check-builder-cases.mjs`).
import { compile, list, pickerEditions } from '../builder-lab.mjs'

export const plan = {}

const EDGE = 'class-choice:hunters-edge'
const RANGER = 'feats/class/ranger', VINDICATOR = 'feats/archetype/vindicator', ARCHETYPE = 'feats/archetype/ranger'
const FLURRY = 'hunters-edge:hunters-edge-4', PRECISION = 'hunters-edge:hunters-edge-5', VINDICATION = 'hunters-edge:hunters-edge-7'
const spell = (n) => ({ id: `spell:spell-${n}` })
const focus = (compiled) => compiled.focus.spells.map((s) => s.name)
const warned = (compiled, code) => compiled.warnings.filter((w) => w.code === code).map((w) => w.message)

/** Ranger cru no nível, com o edge e os talentos (`{ 'class-feat-1': 'Initiate Warden' }`; valor que não é texto entra como está). */
async function ranger({ blank, choose, find }, level, picks = {}, { edge = FLURRY, path = RANGER, ...extra } = {}) {
    const choices = { [EDGE]: { id: edge } }
    for (const [key, v] of Object.entries(picks)) choices[key] = typeof v === 'string' ? { id: (await find(path, v)).id } : v
    return choose(await blank('Ranger', level, extra), choices)
}
async function vindicator(lab, level, picks = {}) {
    const base = await lab.blank('Ranger', level)
    return ranger(lab, level, picks, { edge: VINDICATION, path: VINDICATOR, origin: { ...base.origin, deity: (await lab.find('core/deities', 'Sarenrae')).id } })
}

export default [
    {
        name: 'Os quatro edges, uma vez cada, e a Precision com 1d8, 2d8 no 11º e 3d8 no 19º',
        source: 'Player Core pg. 154 (Flurry, Precision, Outwit); War of Immortals pg. 64 (Vindication)',
        async run(lab) {
            const { assert } = lab
            const edges = pickerEditions(await list('core/class-features'), null).filter((e) => e.type === 'hunters-edge')
            assert.deepEqual(edges.map((e) => e.name).sort(), ['Flurry', 'Outwit', 'Precision', 'Vindication'])
            const inventory = [{ key: 'w1', item: (await lab.find('items/weapons', 'Longsword')).id, qty: 1, equipped: true }]
            const extra = async (level, edge) => (await ranger(lab, level, {}, { edge, inventory })).sheet.build.weapons[0].extraDamage
            assert.deepEqual([await extra(1, PRECISION), await extra(11, PRECISION), await extra(19, PRECISION), await extra(19, FLURRY)],
                [['1d8 precision'], ['2d8 precision'], ['3d8 precision'], []])
        },
    },
    {
        name: 'Initiate, Advanced, Masterful e Peerless Warden pedem a magia do degrau, somam a reserva até 3 e seguem Ranger Expertise',
        source: 'Player Core pp. 152 e 157–161 (Warden Spells, Initiate Warden, Peerless Warden)',
        async run(lab) {
            const { assert } = lab
            const feats = { 'class-feat-1': 'Initiate Warden', 'class-feat-4': 'Advanced Warden', 'class-feat-6': 'Masterful Warden', 'class-feat-10': 'Peerless Warden' }
            const open = (await ranger(lab, 10, feats)).compiled
            assert.deepEqual(open.focus.choices.map((c) => c.options[0]), ['spell:spell-776', 'spell:spell-1866', 'spell:spell-1870', 'spell:spell-1872'])
            const picks = { ...feats, 'focus-choice:feat-4862': spell(1863), 'focus-choice:feat-4870': spell(1868), 'focus-choice:feat-4878': spell(1871), 'focus-choice:feat-4890': spell(1873) }
            const { compiled, sheet } = await ranger(lab, 10, picks)
            assert.deepEqual(focus(compiled).sort(), ['Gravity Weapon', "Hunter's Luck", "Ranger's Bramble", 'Terrain Transposition'])
            assert.deepEqual([compiled.focus.points, compiled.focus.tradition, compiled.focus.attribute, compiled.proficiency.spell], [3, 'primal', 'wis', 2])
            assert.equal(sheet.build.focus.primal.wis.focusSpells.length, 4)
            assert.equal((await ranger(lab, 17, picks)).compiled.proficiency.spell, 3, 'Masterful Hunter')
        },
    },
    {
        name: 'O talento legado que dá uma magia de warden a entrega, e ela conta para Ranger Expertise',
        source: "Advanced Player's Guide pp. 132–133; Player Core pg. 152 (Ranger Expertise)",
        async run(lab) {
            const table = { 1: ['Gravity Weapon', 'Heal Companion'], 2: ['Magic Hide', 'Snare Hopping'], 4: ['Animal Feature', "Hunter's Luck", 'Soothing Mist'],
                6: ['Ephemeral Tracking', "Ranger's Bramble"], 8: ['Enlarge Companion'], 10: ["Hunter's Vision", 'Terrain Transposition'] }
            for (const [level, names] of Object.entries(table)) for (const name of names) {
                const { compiled } = await ranger(lab, 10, { [`class-feat-${level}`]: name })
                lab.assert.deepEqual(focus(compiled), [name])
                lab.assert.equal(compiled.proficiency.spell, 2, `${name}: perito no 9º`)
            }
        },
    },
    {
        name: 'Pré-requisito "warden spells", "an animal companion" e "animal feature warden spell"',
        source: "Player Core pp. 159 e 162 (Companion's Cry, Warden's Focus); Howl of the Wild pg. 59 (Animal Strength)",
        async run(lab) {
            const { assert, find } = lab
            const check = (compiled, name, level) => find(RANGER, name).then((e) => compiled.featEligibility(`class-feat-${level}`, level, e).result)
            const none = (await ranger(lab, 12)).compiled
            const own = (await ranger(lab, 12, { 'class-feat-1': 'Animal Companion', 'class-feat-2': 'Initiate Warden', 'focus-choice:feat-4862': spell(1863),
                'class-feat-4': 'Advanced Warden', 'focus-choice:feat-4870': spell(1866) })).compiled
            assert.equal(await check(none, "Warden's Focus", 12), 'fail')
            for (const [name, level] of [["Warden's Focus", 12], ['Side by Side (Ranger)', 12], ['Animal Strength', 6]]) assert.equal(await check(own, name, level), 'ok', name)
        },
    },
    {
        name: 'Vindicator: Religião no lugar de Natureza, magia divina, dedicação válida e perito e mestre no 9º e no 17º',
        source: 'War of Immortals pp. 64–65 (Vindicator); Player Core pg. 152 (Ranger Expertise, Masterful Hunter)',
        async run(lab) {
            const { assert } = lab
            const at = async (level) => (await vindicator(lab, level, { 'class-feat-2': 'Vindicator Dedication', 'class-feat-10': "Vindicator's Judgement" }))
            const { compiled, sheet } = await at(17)
            const { religion, nature, survival, medicine } = compiled.skills.rank
            assert.deepEqual([religion, nature, survival, medicine], [1, 0, 1, 0], 'a perícia da divindade não vem com o Vindicator')
            assert.deepEqual(focus(compiled), ["Vindicator's Mark", "Vindicator's Judgement"])
            assert.ok(sheet.build.focus.divine.wis, 'as magias saíram fora do grupo divino')
            assert.deepEqual([(await at(9)).compiled.proficiency.spell, compiled.proficiency.spell], [2, 3])
            assert.deepEqual(warned(compiled, 'PREREQ_FAIL'), [])
        },
    },
    {
        name: 'Talento que a página do arquétipo lista cabe na vaga de classe de quem tem o arquétipo, e só dele',
        source: 'War of Immortals pg. 64 (Vindicator, Additional Feats); Player Core pg. 215',
        async run(lab) {
            const extra = { 'class-feat-1': 'Domain Initiate', 'class-feat-4': 'Instructive Strike', 'class-feat-6': 'Thorough Research', 'class-feat-8': 'Advanced Domain' }
            const { compiled } = await vindicator(lab, 8, { ...extra, 'class-feat-2': 'Vindicator Dedication', 'focus-choice:feat-4644': spell(1808) })
            lab.assert.deepEqual([...warned(compiled, 'WRONG_SLOT'), ...warned(compiled, 'PREREQ_FAIL')], [])
            lab.assert.equal(compiled.focus.points, 3, 'a marca, a inicial e a avançada do domínio')
            const other = (await ranger(lab, 8, extra, { path: VINDICATOR })).compiled
            lab.assert.equal(warned(other, 'WRONG_SLOT').length, 4)
        },
    },
    {
        name: 'Companheiro do Ranger amadurece no 6º, avança no 10º e se especializa do 16º em diante',
        source: 'Player Core pp. 159, 161 e 162 (Mature, Incredible e Specialized Companion)',
        async run(lab) {
            const { compiled } = await ranger(lab, 20, { 'class-feat-1': 'Animal Companion', 'class-feat-6': 'Mature Animal Companion (Ranger)', 'class-feat-10': 'Incredible Companion (Ranger)',
                'class-feat-16': 'Specialized Companion (Ranger)', 'class-feat-18': 'Specialized Companion (Ranger)', 'class-feat-20': 'Specialized Companion (Ranger)' })
            const [r] = compiled.companionRequirements
            lab.assert.deepEqual([r.mature, r.incredible, r.specializations, ...r.steps.map((s) => s.level)], [true, true, 3, 6, 10, 16])
            lab.assert.deepEqual([...warned(compiled, 'DUPLICATE_FEAT'), ...warned(compiled, 'PREREQ_FAIL')], [])
        },
    },
    {
        name: 'Pela Ranger Dedication, a magia de warden é primal com Sabedoria e o companheiro segue os talentos do Ranger',
        source: 'Player Core pg. 220 (Ranger Dedication, Basic Hunter’s Trick)',
        async run(lab) {
            const id = async (name, path = RANGER) => ({ id: (await lab.find(path, name)).id })
            for (const className of ['Fighter', 'Wizard']) {
                const { compiled, sheet } = await lab.choose(await lab.blank(className, 8), { 'class-feat-2': await id('Ranger Dedication', ARCHETYPE),
                    'class-feat-4': await id("Basic Hunter's Trick", ARCHETYPE), 'class-feat-4/choice:basicHuntersTrick': await id('Initiate Warden'), 'focus-choice:feat-4862': spell(1863),
                    'class-feat-6': await id("Advanced Hunter's Trick", ARCHETYPE), 'class-feat-6/choice:advancedFeat': await id('Animal Companion') })
                lab.assert.deepEqual(sheet.build.focus?.primal?.wis?.focusSpells, ['Gravity Weapon'], className)
                lab.assert.ok(sheet.build.proficiencies.castingPrimal >= 2, className)
                lab.assert.equal(compiled.companionRequirements[0].steps[0].feat, 'Mature Animal Companion (Ranger)', className)
            }
        },
    },
    {
        name: 'Favored Terrain e Favored Prey pedem a escolha, e ela chega à ficha',
        source: 'Player Core pp. 158 e 159 (Favored Terrain, Favored Prey)',
        async run(lab) {
            const feats = { 'class-feat-2': 'Favored Terrain', 'class-feat-4': 'Favored Prey' }
            const { compiled } = await ranger(lab, 4, feats)
            lab.assert.deepEqual(compiled.featChildren.filter((c) => c.parent.startsWith('class-feat')).map((c) => c.options.length), [9, 4])
            lab.assert.equal(compiled.pending.filter((p) => /favored/.test(p.key)).length, 2)
            const { sheet } = await ranger(lab, 4, { ...feats, 'class-feat-2/choice:favoredTerrain': { value: 'forest' }, 'class-feat-4/choice:favoredPrey': { value: 'fungi-and-plants' } })
            for (const name of ['Favored Terrain: Forest', 'Favored Prey: Fungi and Plants']) lab.assert.ok(sheet.build.specials.includes(name), name)
        },
    },
    {
        name: 'Snare Crafting e Snare Specialist cobram as fórmulas: 4, e mais 3, 6 ou 9 pelo grau em Ofício',
        source: 'Player Core 2 pg. 234 (Snare Crafting); Core Rulebook pg. 172 (Snare Specialist)',
        async run(lab) {
            const snares = pickerEditions((await list('items/consumables')).filter((e) => e.traits?.includes('Snare')), null)
            const at = async (level, formulas) => {
                const { state } = lab.full.levels[level]
                const choices = { ...state.choices, 'skill-feat-2': { id: (await lab.find('feats/skill', 'Snare Crafting')).id }, 'class-feat-4': { id: (await lab.find(RANGER, 'Snare Specialist')).id } }
                for (const [slot, need] of [['skill-increase-3', 1], ['skill-increase-7', 7]]) if (level >= need) choices[slot] = { skills: ['skill:crafting'] }
                const { compiled } = await compile({ ...state, choices, formulas: snares.slice(0, formulas).map((e) => e.id) })
                return [compiled.skills.rank.crafting, warned(compiled, 'SNARE_FORMULAS').length]
            }
            lab.assert.deepEqual([await at(4, 6), await at(4, 7), await at(7, 9), await at(7, 10)], [[2, 1], [2, 0], [3, 1], [3, 0]])
        },
    },
    {
        name: 'Unseen Passage na metade do nível; Superior Sight dá visão na penumbra ou no escuro',
        source: 'Impossible Lands pg. 129 (Unseen Passage); Pathfinder #150: Broken Promises pg. 77 (Superior Sight)',
        async run(lab) {
            const { compiled } = await ranger(lab, 20, { 'class-feat-8': 'Unseen Passage', 'class-feat-20': 'Superior Sight' })
            lab.assert.deepEqual(compiled.innate[0].spells, [{ id: 'spell:spell-1737', rank: 10, uses: 1 }])
            lab.assert.ok(compiled.senses.includes('Low-Light Vision'))
            const base = await lab.blank('Ranger', 20)
            const elf = { ...base.origin, ancestry: (await lab.find('core/ancestries', 'Elf')).id, heritage: undefined }
            lab.assert.ok((await ranger(lab, 20, { 'class-feat-20': 'Superior Sight' }, { origin: elf })).compiled.senses.includes('Darkvision'))
        },
    },
    {
        name: 'Ranger 10 da Precision com Druid Dedication (Storm): perícias, magias, reserva de 3 e progressões não se misturam',
        source: 'Player Core pp. 152–161 (Ranger, Wardens), 215 (Basic Spellcasting) e 218 (Druid Multiclass Archetype)',
        async run(lab) {
            const { assert } = lab
            const DRUID = 'feats/archetype/druid', base = await lab.blank('Ranger', 10)
            const id = async (path, name) => ({ id: (await lab.find(path, name)).id })
            const picks = {
                'boosts-1': { boosts: ['dex', 'str', 'wis', 'con'] }, 'boosts-5': { boosts: ['dex', 'str', 'con', 'wis'] }, 'boosts-10': { boosts: ['dex', 'str', 'con', 'wis'] },
                'boosts-ancestry': { boosts: ['dex', 'wis'] },
                'class-feat-1': 'Initiate Warden', 'class-feat-4': 'Advanced Warden', 'class-feat-8': 'Deadly Aim', 'class-feat-10': 'Peerless Warden',
                'focus-choice:feat-4862': spell(1863), 'focus-choice:feat-4870': spell(1869), 'focus-choice:feat-4890': spell(1873),
                'archetype-feat-2': await id(DRUID, 'Druid Dedication'), 'archetype-feat-2/choice:druidicOrder': { id: 'druidic-order:druidic-order-10' },
                'archetype-feat-4': await id(DRUID, 'Basic Druid Spellcasting'), 'archetype-feat-6': await id(DRUID, 'Order Spell'),
                'archetype-feat-8': await id(DRUID, 'Basic Wilding'), 'archetype-feat-8/choice:basicWilding': await id('feats/class/druid', 'Storm Born'),
                'archetype-feat-10': await id(DRUID, 'Advanced Wilding'), 'archetype-feat-10/choice:advancedFeat': await id('feats/class/druid', 'Snowdrift Spell'),
            }
            const { compiled, sheet } = await ranger(lab, 10, picks, { edge: PRECISION, options: { ...base.options, variants: { ...base.options?.variants, freeArchetype: true } } })
            const { build } = sheet
            assert.deepEqual(focus(compiled).sort(), ['Gravity Weapon', 'Soothing Mist', 'Tempest Surge', 'Terrain Transposition'])
            assert.deepEqual([build.focusPoints, Object.keys(build.focus), build.focus.primal.wis.proficiency], [3, ['primal'], 4])
            const druid = build.spellCasters.find((c) => c.name === 'Archetype Druid')
            assert.deepEqual([druid.magicTradition, druid.ability, druid.perDay.slice(0, 5)], ['primal', 'wis', [2, 1, 1, 1, 0]])
            const p = build.proficiencies
            assert.deepEqual([p.classDC, p.perception, p.fortitude, p.reflex, p.will, p.martial, p.medium, p.acrobatics], [4, 6, 4, 6, 4, 4, 2, 2])
            assert.ok(build.languages.includes('Wildsong'))
            const names = build.feats.map((f) => f[0])
            for (const name of ['Storm Born', 'Snowdrift Spell']) assert.ok(names.includes(name), name)
            assert.deepEqual(compiled.warnings.filter((w) => /^(class|archetype)-feat/.test(w.ref ?? '') && w.level !== 'info'), [])
        },
    },
]
