// Casos de regressão do Swashbuckler no Criador (ver `check-builder-cases.mjs`).
export const plan = { subclass: { style: 'Fencer' } }

const CLASS = 'feats/class/swashbuckler', ARCHETYPE = 'feats/archetype/swashbuckler'
const STYLES = { Battledancer: ['performance', 'Fascinating Performance'], Braggart: ['intimidation'], Fencer: ['deception'], Gymnast: ['athletics'], Rascal: ['thievery', 'Dirty Trick'], Wit: ['diplomacy', 'Bon Mot'] }
const BOOSTS = { 'boosts-ancestry': { boosts: ['dex', 'cha'] }, 'boosts-1': { boosts: ['dex', 'con', 'int', 'cha'] } }
const id = async (lab, path, name, type) => ({ id: (await lab.find(path, name, type)).id })
const style = (lab, name) => id(lab, 'core/class-features', name, 'style')
const weapons = (lab, names) => Promise.all(names.map(async (name) => ({ key: `w-${lab.slugOf(name)}`, item: (await lab.find('items/weapons', name)).id, qty: 1, equipped: true, acquired: 'given' })))
const precise = (compiled) => Object.fromEntries(compiled.equipment.strikes.map((s) => [s.name, s.extraDamage.find((d) => /precision/.test(d)) ?? null]))
const note = (compiled, re) => compiled.warnings.find((w) => re.test(w.message))?.message ?? ''

async function swash(lab, styleName, { level = 1, armory = [], choices = {} } = {}) {
    const state = await lab.blank('Swashbuckler', level, { inventory: await weapons(lab, armory) })
    return (await lab.choose(state, { ...BOOSTS, 'class-choice:style': await style(lab, styleName), ...choices })).compiled
}
/** Fighter com a Swashbuckler Dedication (Rascal) e os talentos do arquétipo pedidos, um por vaga. */
async function archetype(lab, level, feats = {}, armory = []) {
    const choices = { ...BOOSTS, 'class-feat-2': await id(lab, ARCHETYPE, 'Swashbuckler Dedication'), 'class-feat-2/choice:swashbucklersStyle': await style(lab, 'Rascal') }
    for (const [slot, name] of Object.entries(feats)) choices[slot] = await id(lab, slot.includes('/choice:') ? CLASS : ARCHETYPE, name)
    return (await lab.choose(await lab.blank('Fighter', level, { inventory: await weapons(lab, armory) }), choices)).compiled
}

export default [
    {
        name: 'Vivacious Speed: metade do bônus de status sem panache, e o aviso diz o valor com ele',
        source: 'Player Core 2 pg. 158 (Stylish Combatant e Vivacious Speed)',
        async run(lab) {
            for (const [level, bonus, panache] of [[1, 0, 5], [2, 0, 5], [3, 5, 10], [6, 5, 10], [7, 5, 15], [10, 5, 15], [11, 10, 20], [15, 10, 25], [18, 10, 25], [19, 15, 30], [20, 15, 30]]) {
                const compiled = await swash(lab, 'Fencer', { level })
                lab.assert.equal(compiled.stats.speed.total, 25 + bonus, `nível ${level}`)
                lab.assert.match(note(compiled, /^Panache/), new RegExp(`${25 + bonus} .*${25 + panache} `), `aviso do nível ${level}`)
            }
        },
    },
    {
        name: 'Precise Strike soma de 2 a 6 no golpe ágil ou de acuidade corpo a corpo; os dados do finisher ficam no aviso',
        source: 'Player Core 2 pg. 158 (Precise Strike)',
        async run(lab) {
            for (const [level, n] of [[1, 2], [4, 2], [5, 3], [9, 4], [13, 5], [17, 6], [20, 6]]) {
                const compiled = await swash(lab, 'Gymnast', { level, armory: ['Rapier', 'Hatchet', 'Longsword', 'Shortbow', 'Dart'] })
                const d = `${n} precision`
                lab.assert.deepEqual(precise(compiled), { Fist: d, Rapier: d, Hatchet: d, Longsword: null, Shortbow: null, Dart: null }, `nível ${level}`)
                lab.assert.match(note(compiled, /^Precise Strike/), new RegExp(`${n}d6`))
            }
        },
    },
    {
        name: 'Flying Blade leva o Precise Strike à arma de arremesso ágil ou de acuidade, e só a ela',
        source: 'Player Core 2 pg. 163 (Flying Blade)',
        async run(lab) {
            const compiled = await swash(lab, 'Fencer', { armory: ['Dart', 'Javelin', 'Shortbow'], choices: { 'class-feat-1': await id(lab, CLASS, 'Flying Blade') } })
            lab.assert.deepEqual(precise(compiled), { Fist: '2 precision', Dart: '2 precision', Javelin: null, Shortbow: null })
        },
    },
    {
        name: 'Cada estilo treina a perícia dele e dá o talento dele; Stylish Tricks sobe só essa ou Acrobatics',
        source: 'Player Core 2 pp. 158 e 160–161 (estilos; Stylish Tricks)',
        async run(lab) {
            for (const [name, [skill, feat]] of Object.entries(STYLES)) {
                const compiled = await swash(lab, name, { level: 15 })
                lab.assert.equal(compiled.skills.rank[skill], 1, name)
                lab.assert.equal(compiled.skills.rank.acrobatics, 1, name)
                if (feat) lab.assert.ok(compiled.taken.some((t) => t.entry.name === feat), `${name}: ${feat}`)
                const extra = compiled.skillSlots.filter((s) => /-stylish$/.test(s.key))
                lab.assert.deepEqual(extra.map((s) => [s.level, s.options]), [3, 7, 15].map((l) => [l, ['skill:acrobatics', `skill:${skill}`]]), name)
            }
        },
    },
    {
        name: 'O talento de perícia do 3º, 7º e 15º é só de Acrobatics ou da perícia do estilo',
        source: 'Player Core 2 pg. 158 (Stylish Tricks)',
        async run(lab) {
            const compiled = await swash(lab, 'Wit', { level: 20 })
            const slots = compiled.featSlots.filter((s) => s.kind === 'skill')
            lab.assert.deepEqual(slots.map((s) => s.level), [2, 3, 4, 6, 7, 8, 10, 12, 14, 15, 16, 18, 20])
            lab.assert.deepEqual(slots.filter((s) => s.skills).map((s) => [s.level, s.skills]), [3, 7, 15].map((l) => [l, ['acrobatics', 'diplomacy']]))
            const wrong = async (slot, name) => (await swash(lab, 'Wit', { level: 3, choices: { [slot]: await id(lab, 'feats/skill', name) } })).warnings.some((w) => w.code === 'WRONG_SLOT' && w.ref === slot)
            lab.assert.deepEqual([await wrong('skill-feat-3', 'Cat Fall'), await wrong('skill-feat-3', 'Hobnobber'), await wrong('skill-feat-3', 'Assurance')], [false, false, false])
            lab.assert.deepEqual([await wrong('skill-feat-3', 'Battle Medicine'), await wrong('skill-feat-3', 'Additional Lore'), await wrong('skill-feat-2', 'Battle Medicine')], [true, true, false])
        },
    },
    {
        name: 'Proficiências nível a nível: Percepção, salvaguardas, ataques, defesas e CD de classe',
        source: 'Player Core 2 pg. 158 (Swashbuckler, tabela e características)',
        async run(lab) {
            // Percepção, Fortitude, Reflexos, Vontade, CD de classe, armas (simples e marciais), defesa (leve e sem armadura).
            const table = { 1: [2, 1, 2, 2, 1, 1, 1], 3: [2, 2, 2, 2, 1, 1, 1], 5: [2, 2, 2, 2, 1, 2, 1], 7: [2, 2, 3, 2, 1, 2, 1], 9: [2, 2, 3, 2, 2, 2, 1],
                11: [3, 2, 3, 2, 2, 2, 1], 13: [3, 2, 4, 2, 2, 3, 2], 17: [3, 2, 4, 3, 2, 3, 2], 19: [3, 2, 4, 3, 3, 3, 3] }
            for (const [level, expected] of Object.entries(table)) {
                const { proficiency: p } = await swash(lab, 'Rascal', { level: Number(level) })
                lab.assert.deepEqual([p.perception, p.fortitude, p.reflex, p.will, p.classDC, p.attacks.martial, p.defenses.light], expected, `nível ${level}`)
                lab.assert.deepEqual([p.attacks.simple, p.attacks.unarmed, p.defenses.unarmored], [expected[5], expected[5], expected[6]], `nível ${level}`)
                lab.assert.ok(!p.attacks.advanced && !p.defenses.medium, `nível ${level}: avançada e média sem treino`)
            }
        },
    },
    {
        name: 'Pré-requisitos do Precise Strike: "6d6" no 17º, e no arquétipo só com Finishing Precision',
        source: 'Player Core 2 pp. 163, 169 e 182 (Flying Blade, Lethal Finisher, Finishing Precision)',
        async run(lab) {
            const lethal = await swash(lab, 'Fencer', { level: 18, choices: { 'class-feat-18': await id(lab, CLASS, 'Lethal Finisher') } })
            lab.assert.equal(lethal.taken.find((t) => t.slot === 'class-feat-18').prereq.result, 'ok')
            const slot = 'class-feat-6/choice:basicFlair'
            const flying = async (first) => (await archetype(lab, 6, { 'class-feat-4': first, 'class-feat-6': 'Basic Flair', [slot]: 'Flying Blade' })).taken.find((t) => t.slot === slot).prereq.result
            lab.assert.equal(await flying('Finishing Precision'), 'ok')
            lab.assert.equal(await flying('Basic Flair'), 'fail')
        },
    },
    {
        name: 'Arquétipo: Finishing Precision soma 1 fixo no golpe, e o panache dá +5, ou +10 com Swashbuckler\'s Speed',
        source: "Player Core 2 pg. 182 (Swashbuckler Dedication, Finishing Precision, Swashbuckler's Speed)",
        async run(lab) {
            const armory = ['Rapier', 'Longsword']
            const at = (level) => archetype(lab, level, { 'class-feat-4': 'Finishing Precision', 'class-feat-8': "Swashbuckler's Speed" }, armory)
            const [two, four, twenty] = [await at(2), await at(4), await at(20)]
            lab.assert.deepEqual([precise(two).Rapier, precise(four).Rapier, precise(twenty).Rapier, precise(twenty).Longsword], [null, '1 precision', '1 precision', null])
            lab.assert.match(note(two, /^Panache/), /25 .*30 /)
            lab.assert.equal(twenty.stats.speed.total, 30)
            lab.assert.match(note(twenty, /^Panache/), /30 .*35 .*\+1 /)
            lab.assert.match(note(twenty, /^Precise Strike/), /1d6/)
        },
    },
    {
        name: 'Efeito que a ficha não marca vira aviso: Flamboyant Athlete e Panache Paragon',
        source: 'Player Core 2 pp. 165 e 169',
        async run(lab) {
            const compiled = await swash(lab, 'Gymnast', { level: 20, choices: { 'class-feat-4': await id(lab, CLASS, 'Flamboyant Athlete'), 'class-feat-20': await id(lab, CLASS, 'Panache Paragon') } })
            for (const re of [/^Flamboyant Athlete: com panache/, /^Panache Paragon: você fica/]) lab.assert.ok(note(compiled, re), String(re))
        },
    },
]
