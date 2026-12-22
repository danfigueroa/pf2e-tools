// Casos de regressão do Exemplar no Criador (ver `check-builder-cases.mjs`).
export const plan = { attrs: ['str', 'con'] }

const CORE = 'core/class-features', CLASS = 'feats/class/exemplar'
const v = (value) => ({ value })
const id = async (lab, path, name, type) => ({ id: (await lab.find(path, name, type)).id })
const ikon = (lab, name) => id(lab, CORE, name, 'ikon')
const feat = (lab, name) => id(lab, CLASS, name)
const STR = { 'boosts-ancestry': { boosts: ['str', 'dex'] }, 'boosts-1': { boosts: ['str', 'dex', 'con', 'wis'] } }
/** Exemplar com as ikons, os epítetos e os talentos pedidos, nada mais. */
async function hero(lab, level, { ikons = [], epithets = [], feats = {}, choices = {}, armory = [] } = {}) {
    const inventory = await Promise.all(armory.map(async (name) => ({ key: `w-${lab.slugOf(name)}`, item: (await lab.find('items/weapons', name)).id, qty: 1, equipped: true, acquired: 'given' })))
    const all = { ...STR }
    for (const [i, name] of ikons.entries()) all[`class-choice:ikon:${i + 1}`] = await ikon(lab, name)
    for (const [i, name] of epithets.entries()) if (name) all[`class-choice:epithet:${i + 1}`] = await id(lab, CORE, name, 'epithet')
    for (const [slot, name] of Object.entries(feats)) all[slot] = await feat(lab, name)
    return lab.choose(await lab.blank('Exemplar', level, { inventory }), { ...all, ...choices })
}

export default [
    {
        name: 'proficiências, PV e escolhas de cada nível', source: 'War of Immortals pg. 28',
        async run(lab) {
            const table = {
                1: [1, 2, 1, 2, 1, 1, 1], 5: [1, 2, 1, 2, 2, 1, 1], 7: [1, 2, 1, 3, 2, 1, 1], 9: [2, 2, 2, 3, 2, 1, 2],
                13: [2, 2, 2, 4, 3, 2, 2], 15: [2, 3, 2, 4, 3, 2, 2], 17: [3, 3, 2, 4, 3, 2, 3], 19: [3, 3, 2, 4, 3, 3, 3],
            }
            for (const [level, want] of Object.entries(table)) {
                const { compiled } = await hero(lab, Number(level))
                const p = compiled.proficiency
                lab.assert.deepEqual([p.perception, p.fortitude, p.reflex, p.will, p.attacks.martial, p.defenses.medium, p.classDC], want, `nível ${level}`)
                lab.assert.equal(compiled.classChoices.filter((c) => c.type === 'ikon' && c.level <= level).length, 3, 'ikons')
                lab.assert.equal(compiled.classChoices.filter((c) => c.type === 'epithet' && c.level <= level).length, [3, 7, 15].filter((n) => n <= level).length, `epítetos no ${level}`)
            }
        },
    },
    {
        name: 'Humble Strikes e Spirit Striking no golpe', source: 'War of Immortals pg. 28',
        async run(lab) {
            const armory = ['Dagger', 'Longsword', 'Javelin']
            for (const [level, spirit] of [[1, ''], [6, ''], [7, '2 spirit'], [13, '3 spirit'], [15, '6 spirit']]) {
                const { compiled, sheet } = await hero(lab, level, { armory })
                const got = Object.fromEntries(compiled.equipment.strikes.map((s) => [s.name, [s.die, s.extraDamage.join()]]))
                lab.assert.deepEqual(got, { Fist: ['d4', spirit], Dagger: ['d6', spirit], Longsword: ['d8', spirit], Javelin: ['d8', spirit] }, `nível ${level}`)
                lab.assert.equal(sheet.build.weapons.find((w) => w.name === 'Dagger').die, 'd6', 'a Ficha não recebeu o dado')
            }
            const other = await lab.choose(await lab.blank('Fighter', 7, { inventory: [{ key: 'w', item: (await lab.find('items/weapons', 'Dagger')).id, qty: 1, equipped: true }] }), {})
            lab.assert.equal(other.compiled.equipment.strikes.find((s) => s.name === 'Dagger').die, 'd4', 'outra classe ganhou o dado')
        },
    },
    {
        name: 'epíteto raiz: perícia já treinada abre outra', source: 'War of Immortals pp. 28 e 31',
        async run(lab) {
            // Farmhand já treina Athletics, a de The Brave.
            const brave = await lab.find(CORE, 'The Brave', 'epithet')
            const swap = `awarded:${brave.aon.id}/choice:swap-athletics`
            const open = await hero(lab, 3, { epithets: ['The Brave'] })
            lab.assert.ok(open.compiled.pending.some((p) => p.key === swap), 'não pediu a perícia no lugar')
            const done = await hero(lab, 3, { epithets: ['The Brave'], choices: { [swap]: { skills: ['skill:arcana'] } } })
            lab.assert.equal(done.compiled.skills.rank.arcana, 1, 'a perícia no lugar não treinou')
            const cunning = await hero(lab, 3, { epithets: ['The Cunning'] })
            lab.assert.ok(!cunning.compiled.pending.some((p) => /swap-/.test(p.key)), 'pediu troca sem precisar')
        },
    },
    {
        name: 'epíteto de domínio: um tipo só no Energized Spark', source: 'War of Immortals pg. 33; Pathfinder #217 pg. 78',
        async run(lab) {
            const TYPES = { 'Born of the Bones of the Earth': 'earth,fire', 'Dancer in the Seasons': 'cold,fire,void,wood', 'Of Verse Unbroken': 'sonic,vitality',
                'Restless as the Tides': 'cold,water', 'Whose Cry is Thunder': 'electricity,sonic', 'Plunderer of the Hive’s Riches': 'poison,sonic', 'Trespasser in Death’s Realm': 'vitality,void' }
            for (const [name, types] of Object.entries(TYPES)) {
                const { compiled } = await hero(lab, 7, { epithets: [null, name] })
                const asked = compiled.featChildren.filter((c) => c.key.endsWith('/choice:energizedSpark'))
                lab.assert.deepEqual(asked.map((c) => c.options.map((o) => o.value).sort().join()), [types], name)
                lab.assert.ok(compiled.taken.some((t) => t.entry.name === 'Energized Spark'), `${name} não deu o talento`)
            }
        },
    },
]
