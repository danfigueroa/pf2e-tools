// Casos de regressão do Kineticist no Criador (ver `check-builder-cases.mjs`).
import { elementalBlastEntry } from '../../api/_lib/gear-core.js'

export const plan = { subclass: { element: 'Fire' }, attrs: ['con', 'str', 'dex', 'wis'] }

const FEATS = 'feats/class/kineticist'
const ARCHETYPE = 'feats/archetype/kineticist'
const GATE = 'class-choice:feature-gate'
const threshold = (level) => `class-choice:feature-threshold-${level}`
const junction = (level) => `class-choice:feature-junction-${level}`

/** Kineticist cru com o portão e os elementos dados; `feats` = { vaga: nome }, `choices` entra por cima. */
async function kineticist(lab, level, elements, { feats = {}, choices = {}, ...extra } = {}) {
    const state = await lab.blank('Kineticist', level, extra)
    const id = async (name) => ({ id: (await lab.find('core/class-features', name, 'element')).id })
    const [first, second] = elements
    const picked = { 'class-choice:element': await id(first), [GATE]: { value: second ? 'dual' : 'single' } }
    if (second) picked['class-choice:element:2'] = await id(second)
    for (const [slot, name] of Object.entries(feats)) picked[slot] = { id: (await lab.find(FEATS, name)).id }
    return lab.choose(state, { ...picked, ...choices })
}
const element = async (lab, name) => ({ id: (await lab.find('core/class-features', name, 'element')).id })
const warned = (r, code, ref) => r.compiled.warnings.some((w) => w.code === code && w.ref === ref)
const blast = (r, name) => r.compiled.equipment.strikes.find((s) => s.key === `blast:${name}`)
const said = (r, re) => r.compiled.warnings.some((w) => re.test(w.message))
const prereq = (r, slot) => r.compiled.taken.find((t) => t.slot === slot).prereq.result

export default [
    {
        name: 'Proficiências, CD de classe pela CON e PV sobem na tabela da classe',
        source: 'Rage of Elements pg. 13',
        async run(lab) {
            const full = await lab.hero('Kineticist', 20, plan)
            const rows = [['fortitude', [[1, 2], [7, 3], [15, 4]]], ['reflex', [[1, 2], [11, 3]]], ['will', [[1, 1], [3, 2]]], ['perception', [[1, 1], [9, 2]]], ['classDC', [[1, 1], [7, 2], [15, 3], [19, 4]]]]
            for (const [key, steps] of rows) for (let level = 1; level <= 20; level++) {
                const want = steps.filter(([at]) => level >= at).at(-1)[1]
                lab.assert.equal(full.levels[level].compiled.proficiency[key], want, `${key} no ${level}º`)
            }
            const { compiled } = full
            lab.assert.equal(compiled.keyAttribute, 'con')
            lab.assert.equal(compiled.stats.classDC.total, 10 + 20 + 8 + compiled.attributes.mod.con)
            lab.assert.ok(compiled.skills.rank.nature >= 1, 'Natureza treinada')
        },
    },
    {
        name: 'Portão único dá dois impulsos do elemento; o duplo, um de cada; Fork abre elemento e impulso novos',
        source: 'Rage of Elements pg. 13',
        async run(lab) {
            const slots = (r) => Object.fromEntries(r.compiled.featSlots.filter((s) => s.trait === 'impulse').map((s) => [s.key, [s.elements, !!s.noComposite]]))
            const one = slots(await kineticist(lab, 5, ['Air'], { choices: { [threshold(5)]: { value: 'fork' }, 'class-choice:element:5': await element(lab, 'Wood') } }))
            lab.assert.deepEqual([one['impulse-feat-1'], one['gate-feat-1'], one['impulse-feat-5']], [[['air'], true], [['air'], true], [['wood'], true]])
            const two = slots(await kineticist(lab, 5, ['Air', 'Earth'], { choices: { [threshold(5)]: { value: 'expand' } } }))
            lab.assert.deepEqual([two['impulse-feat-1'], two['gate-feat-1'], two['impulse-feat-5']], [[['air'], true], [['earth'], true], [['air', 'earth'], false]])
        },
    },
    {
        name: 'Impulso só do elemento que se tem no nível da vaga; o composto pede todos',
        source: 'Rage of Elements pg. 13 ("You can select an impulse feat only if it matches one of your kinetic elements"; Key Terms, Composite)',
        async run(lab) {
            const feats = { 'class-feat-4': 'Armor in Earth', 'class-feat-6': 'Desert Wind', 'class-feat-2': 'Voice of the Elements' }
            const air = await kineticist(lab, 6, ['Air'], { feats })
            for (const [slot, wrong] of [['class-feat-2', false], ['class-feat-4', true], ['class-feat-6', true]]) lab.assert.equal(warned(air, 'WRONG_SLOT', slot), wrong, `Air: ${slot}`)
            const both = await kineticist(lab, 6, ['Air', 'Earth'], { feats })
            for (const slot of Object.keys(feats)) lab.assert.ok(!warned(both, 'WRONG_SLOT', slot), `Air + Earth: ${slot}`)
            // O elemento que só chega no 5º não serve à vaga do 4º; e o composto na vaga do Expand também pede os dois.
            const fork = await kineticist(lab, 9, ['Air'], { feats: { 'class-feat-4': 'Armor in Earth', 'class-feat-6': 'Desert Wind', 'impulse-feat-9': 'Ash Strider' },
                choices: { [threshold(5)]: { value: 'fork' }, 'class-choice:element:5': await element(lab, 'Earth'), [threshold(9)]: { value: 'expand' } } })
            lab.assert.deepEqual(['class-feat-4', 'class-feat-6', 'impulse-feat-9'].map((s) => warned(fork, 'WRONG_SLOT', s)), [true, false, true])
        },
    },
    {
        name: 'Rajada elemental é golpe na ficha: ataque pela CD de classe + CON, dado, alcance e Gate Attenuator',
        source: 'Rage of Elements pp. 16 (Elemental Blast), 21 (Versatile Blasts) e 224 (Gate Attenuator)',
        async run(lab) {
            const table = { Air: ['d6', 60, 'Electricity'], Earth: ['d8', 30, 'Bludgeoning'], Fire: ['d6', 60, 'Fire'], Metal: ['d8', 30, 'Piercing'], Water: ['d8', 30, 'Bludgeoning'], Wood: ['d8', 30, 'Bludgeoning'] }
            for (const [name, [die, range, type]] of Object.entries(table)) {
                const s = blast(await kineticist(lab, 1, [name]), name)
                lab.assert.deepEqual([s?.die, s?.range, s?.damageType, s?.dice, s?.damageBonus], [die, range, type, 1, 0], name)
                lab.assert.deepEqual(elementalBlastEntry(s.name)?.traits, s.traits, `traços de ${name} em gear-core.js`)
            }
            for (const [level, rank, dice] of [[4, 1, 1], [5, 1, 2], [9, 2, 3], [13, 2, 4], [17, 3, 5]]) {
                const r = await kineticist(lab, level, ['Fire'])
                const s = blast(r, 'Fire')
                lab.assert.equal(s.attack, level + 2 * rank + r.compiled.attributes.mod.con, `ataque no ${level}º`)
                lab.assert.equal(s.attack, r.compiled.stats.classDC.total - 10)
                lab.assert.deepEqual([s.dice, s.extraDamage], [Math.min(4, dice), dice > 4 ? ['1d6 Fire'] : []], `dados no ${level}º`)
            }
            const item = await lab.find('items/worn', 'Gate Attenuator (Greater)')
            const inventory = (invested) => [{ key: 'gate', item: item.id, qty: 1, acquired: 'given', invested }]
            const [off, on] = [await kineticist(lab, 11, ['Fire'], { inventory: inventory(false) }), await kineticist(lab, 11, ['Fire'], { inventory: inventory(true) })]
            lab.assert.equal(blast(on, 'Fire').attack - blast(off, 'Fire').attack, 2)
            lab.assert.equal(on.compiled.stats.classDC.total, off.compiled.stats.classDC.total, 'o item não entra na CD')
            const weapon = on.sheet.build.weapons.find((w) => w.name === 'Elemental Blast (Fire)')
            lab.assert.deepEqual([weapon?.attack, weapon?.die], [blast(on, 'Fire').attack, 'd6'], 'a Ficha recebe o golpe')
            lab.assert.match(blast(await kineticist(lab, 1, ['Wood'], { feats: { 'class-feat-1': 'Versatile Blasts' } }), 'Wood').display, /bludgeoning\/vitality\/poison/)
        },
    },
    {
        name: 'Junção de perícia treina a perícia (ou outra, se já treinada) e dá o talento',
        source: 'Rage of Elements pp. 13–14 (Gate Junctions)',
        async run(lab) {
            const rows = { Air: ['stealth', 'Experienced Smuggler'], Earth: ['athletics', 'Hefty Hauler'], Fire: ['intimidation', 'Intimidating Glare'], Metal: ['crafting', 'Quick Repair'], Water: ['athletics', 'Underwater Marauder'], Wood: ['survival', 'Terrain Expertise'] }
            for (const [name, [skill, feat]] of Object.entries(rows)) {
                const choices = { [threshold(5)]: { value: 'expand' }, [junction(5)]: { value: `${name.toLowerCase()}-skill` } }
                // O Farmhand já treina Atletismo: a troca só aparece nas junções dela.
                const r = await kineticist(lab, 5, [name], { choices })
                lab.assert.ok(r.compiled.skills.rank[skill] >= 1, `${name}: ${skill}`)
                lab.assert.ok(r.compiled.taken.some((t) => t.entry.name === feat), `${name}: ${feat}`)
                lab.assert.equal(r.compiled.skillSlots.some((s) => s.key === `${junction(5)}/choice:swap-${skill}`), skill === 'athletics', `${name}: troca`)
                lab.assert.ok(!(await kineticist(lab, 4, [name], { choices })).compiled.taken.some((t) => t.entry.name === feat), `${name}: antes do 5º`)
            }
        },
    },
    {
        name: 'Junções que dependem da aura vão no aviso, com o número do nível, e não nas defesas fixas',
        source: 'Rage of Elements pg. 13 (resistência igual ao nível, imunidade no 17º; bônus +1, +2 no 10º e +3 no 17º)',
        async run(lab) {
            const choices = { [threshold(5)]: { value: 'expand' }, [junction(5)]: { value: 'water-resistance' }, [threshold(9)]: { value: 'expand' }, [junction(9)]: { value: 'water-skill' } }
            for (const [level, bonus] of [[9, 1], [10, 2], [17, 3]]) {
                const r = await kineticist(lab, level, ['Water'], { choices })
                lab.assert.ok(said(r, new RegExp(`(resistência|resistance) ${level} .*fire, water`)), `resistência no ${level}º`)
                lab.assert.equal(said(r, /imunidade a efeitos|immunity to effects/), level >= 17)
                lab.assert.ok(said(r, new RegExp(`\\+${bonus} (de status em|status bonus to) Athletics`)), `perícia no ${level}º`)
                lab.assert.deepEqual(r.compiled.resistances, [])
            }
        },
    },
    {
        name: 'Pré-requisitos de elemento, Base Kinesis, reflow e postura de aura são conferidos',
        source: 'Rage of Elements pp. 20–23',
        async run(lab) {
            const feats = { 'class-feat-4': 'Air Shroud', 'class-feat-6': 'Extended Kinesis', 'class-feat-8': 'Two-Element Infusion', 'class-feat-10': 'Elemental Transformation', 'class-feat-14': 'Rapid Reattunement', 'class-feat-16': 'Imperious Aura' }
            const read = (r) => ['class-feat-6', 'class-feat-8', 'class-feat-10', 'class-feat-14', 'class-feat-16'].map((s) => prereq(r, s))
            lab.assert.deepEqual(read(await kineticist(lab, 16, ['Air'], { feats })), ['ok', 'fail', 'ok', 'ok', 'ok'])
            lab.assert.deepEqual(read(await kineticist(lab, 16, ['Air', 'Fire'], { feats: { ...feats, 'class-feat-4': 'Voice of the Elements' } })), ['ok', 'ok', 'fail', 'ok', 'fail'])
        },
    },
    {
        name: 'Elemental Overlap pede um impulso composto do seu elemento, de nível menor',
        source: 'Rage of Elements pg. 22',
        async run(lab) {
            const key = 'class-feat-8/choice:impulse'
            const pick = async (name) => kineticist(lab, 8, ['Air'], { feats: { 'class-feat-8': 'Elemental Overlap', ...(name ? { [key]: name } : {}) } })
            const child = (await pick()).compiled.featChildren.find((c) => c.key === key)
            lab.assert.deepEqual([child?.filter?.maxLevel, child?.filter?.traits.includes('composite')], [7, true])
            for (const [name, wrong] of [['Desert Wind', false], ['Steam Knight', true], ['Air Shroud', true]]) lab.assert.equal(warned(await pick(name), 'WRONG_SLOT', key), wrong, name)
        },
    },
    {
        name: 'Elemental Apotheosis dá os Deslocamentos do elemento e visão no escuro',
        source: 'Rage of Elements pg. 23; elemental form, Player Core pg. 328',
        async run(lab) {
            for (const [name, speeds, land] of [['Air', { fly: 80 }, 25], ['Earth', { burrow: 20 }, 25], ['Fire', {}, 50], ['Metal', { fly: 20 }, 40], ['Water', { swim: 60 }, 25], ['Wood', { climb: 30 }, 25]]) {
                const { compiled } = await kineticist(lab, 18, [name], { feats: { 'class-feat-18': 'Elemental Apotheosis' } })
                lab.assert.deepEqual([compiled.speeds, compiled.stats.speed.total, compiled.senses.includes('Darkvision')], [speeds, land, true], name)
            }
        },
    },
    {
        name: 'Kineticist Dedication: rajada, CD própria, especialista no 12º e dados só pelo Improved Elemental Blast',
        source: 'Rage of Elements pg. 57',
        async run(lab) {
            const id = async (name) => ({ id: (await lab.find(ARCHETYPE, name)).id })
            const base = await lab.blank('Fighter', 18)
            const dedication = { 'class-feat-2': await id('Kineticist Dedication'), 'class-feat-2/choice:elementOne': await element(lab, 'Fire') }
            const plain = await lab.choose(base, dedication)
            const full = await lab.choose(base, { ...dedication, 'class-feat-8': await id('Improved Elemental Blast'), 'class-feat-12': await id('Expert Kinetic Control'), 'class-feat-14': await id('Improved Elemental Blast') })
            const con = plain.compiled.attributes.mod.con
            lab.assert.deepEqual([blast(plain, 'Fire')?.attack, blast(plain, 'Fire')?.dice], [18 + 2 + con, 1])
            lab.assert.deepEqual([blast(full, 'Fire').attack, blast(full, 'Fire').dice], [18 + 4 + con, 3])
            lab.assert.ok(said(full, new RegExp(`Kineticist(: | class DC: )${10 + 18 + 4 + con} `)), 'CD de classe de Kineticist')
            lab.assert.equal(full.compiled.stats.classDC.total, plain.compiled.stats.classDC.total, 'a CD do Fighter não muda')
            lab.assert.ok(!full.compiled.warnings.some((w) => w.code === 'DUPLICATE_FEAT'), 'Improved Elemental Blast repete')
            lab.assert.ok(plain.compiled.skills.rank.nature >= 1)
        },
    },
    {
        name: 'Talentos concedidos pela dedicação seguem os elementos; Add Element pede outro elemento e um impulso dele',
        source: 'Rage of Elements pg. 57 (Through the Gate, Advanced Element Control, Add Element)',
        async run(lab) {
            const id = async (name, list = ARCHETYPE) => ({ id: (await lab.find(list, name)).id })
            const run = async (gate, second, impulse) => lab.choose(await lab.blank('Fighter', 10), {
                'class-feat-2': await id('Kineticist Dedication'), 'class-feat-2/choice:elementOne': await element(lab, 'Fire'),
                'class-feat-4': await id('Through the Gate'), 'class-feat-4/choice:throughTheGate': await id(gate, FEATS),
                'class-feat-10': await id('Add Element'), 'class-feat-10/choice:elementOne': await element(lab, second), 'class-feat-10/choice:impulse': await id(impulse, FEATS) })
            const refs = ['class-feat-4/choice:throughTheGate', 'class-feat-10/choice:elementOne', 'class-feat-10/choice:impulse']
            const read = async (...args) => { const r = await run(...args); return refs.map((ref) => warned(r, 'WRONG_SLOT', ref)) }
            lab.assert.deepEqual(await read('Eternal Torch', 'Earth', 'Armor in Earth'), [false, false, false])
            lab.assert.deepEqual(await read('Armor in Earth', 'Fire', 'Air Cushion'), [true, true, true])
            lab.assert.ok(blast(await run('Eternal Torch', 'Earth', 'Armor in Earth'), 'Earth'), 'rajada do segundo elemento')
        },
    },
]
