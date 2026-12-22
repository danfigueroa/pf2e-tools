// Casos de regressão do Exemplar no Criador (ver `check-builder-cases.mjs`).
export const plan = { attrs: ['str', 'con'] }

const CORE = 'core/class-features', CLASS = 'feats/class/exemplar', ARCHETYPE = 'feats/archetype/exemplar'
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
const child = (compiled, key) => compiled.featChildren.find((c) => c.key === key)
const names = (compiled, key) => child(compiled, key)?.options?.map((o) => o.label).sort().join()
const codes = (compiled, ref) => compiled.warnings.filter((w) => w.ref === ref).map((w) => w.code)
const prereq = (compiled, slot) => compiled.taken.find((t) => t.slot === slot)?.prereq.result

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
    {
        name: 'talento Ikon pede a ikon que serve', source: 'War of Immortals pp. 28 e 35–42',
        async run(lab) {
            const ikons = ['Gleaming Blade', 'Unfailing Bow', 'Scar Of The Survivor']
            const feats = { 'class-feat-1': 'Twin Stars', 'class-feat-2': 'Leap the Falls', 'class-feat-6': 'Motionless Cutter', 'class-feat-8': 'Hurl at the Horizon', 'class-feat-14': 'Infinite Blades Celestial Arrow' }
            const { compiled } = await hero(lab, 14, { ikons, feats })
            lab.assert.equal(names(compiled, 'class-feat-1/choice:ikon'), 'Gleaming Blade,Unfailing Bow')
            lab.assert.equal(names(compiled, 'class-feat-2/choice:ikon'), 'Scar Of The Survivor')
            lab.assert.equal(names(compiled, 'class-feat-6/choice:ikon'), 'Gleaming Blade')
            lab.assert.equal(names(compiled, 'class-feat-14/choice:ikon'), 'Unfailing Bow')
            lab.assert.ok(compiled.pending.some((p) => p.key === 'class-feat-2/choice:ikon'), 'a escolha não ficou pendente')
            // Pela arma concedida: um martelo de duas mãos não serve a Twin Stars nem corta.
            const grant = 'awarded:ikon-19/choice:'
            const maul = await hero(lab, 6, { ikons: ["Titan's Breaker"], feats: { 'class-feat-1': 'Twin Stars', 'class-feat-6': 'Motionless Cutter' },
                choices: { [`${grant}titans-breaker`]: v('weapon'), [`${grant}titans-breaker-origin`]: v('granted'), [`${grant}grantedIkon`]: await id(lab, 'items/weapons', 'Maul') } })
            for (const slot of ['class-feat-1', 'class-feat-6']) lab.assert.ok(codes(maul.compiled, slot).includes('IKON_USAGE'), `${slot}: a maça de duas mãos passou`)
            const none = await hero(lab, 2, { ikons: ['Gleaming Blade'], feats: { 'class-feat-2': 'Leap the Falls' } })
            lab.assert.ok(codes(none.compiled, 'class-feat-2').includes('IKON_USAGE'), 'sem ikon do corpo e sem aviso')
        },
    },
    {
        name: 'talento Ikon repetido em outra ikon', source: 'War of Immortals pp. 28 e 39',
        async run(lab) {
            const [blade, bow] = [(await ikon(lab, 'Gleaming Blade')).id, (await ikon(lab, 'Barrow\'s Edge')).id]
            const feats = { 'class-feat-2': 'Red-Gold Mortality', 'class-feat-4': 'Red-Gold Mortality' }
            const { compiled, sheet } = await hero(lab, 4, { ikons: ['Gleaming Blade', "Barrow's Edge"], feats, choices: { 'class-feat-2/choice:ikon': v(blade), 'class-feat-4/choice:ikon': v(bow) } })
            lab.assert.ok(!compiled.warnings.some((w) => w.code === 'DUPLICATE_FEAT'), 'avisou a repetição que a regra permite')
            lab.assert.equal(names(compiled, 'class-feat-4/choice:ikon'), "Barrow's Edge", 'ofereceu a ikon que já tem o talento')
            lab.assert.deepEqual(sheet.build.feats.filter((f) => f[0] === 'Red-Gold Mortality').map((f) => f[1]).sort(), ["Barrow's Edge", 'Gleaming Blade'], 'a Ficha não sabe a ikon')
            const pair = await hero(lab, 10, { ikons: ['Shadow Sheath', "Barrow's Edge"], feats: { 'class-feat-10': 'Mated Birds in Paired Flight' },
                choices: { 'class-feat-10/choice:ikon': v((await ikon(lab, 'Shadow Sheath')).id), 'class-feat-10/choice:matedBirds': v('pair') } })
            lab.assert.equal(names(pair.compiled, 'class-feat-10/choice:secondIkon'), "Barrow's Edge")
        },
    },
    {
        name: 'Additional Ikon não repete ikon; a vestida não pergunta a origem', source: 'War of Immortals pp. 37 e 43–47',
        async run(lab) {
            const add = async (name) => (await hero(lab, 8, { ikons: ['Victor\'s Wreath', 'Gleaming Blade'], feats: { 'class-feat-8': 'Additional Ikon' }, choices: { 'class-feat-8/choice:ikon': await ikon(lab, name) } })).compiled
            const again = await add('Gleaming Blade')
            lab.assert.ok(codes(again, 'class-feat-8/choice:ikon').includes('IKON_REPEATED'), 'a mesma ikon passou calada')
            const fourth = await add('Starshot')
            lab.assert.ok(!fourth.warnings.some((w) => w.code === 'IKON_REPEATED'))
            lab.assert.ok(child(fourth, 'class-feat-8/choice:ikon/choice:starshot-origin'), 'a quarta ikon não pede a arma')
            lab.assert.ok(!fourth.featChildren.some((c) => /victorsWreath/i.test(c.key)), 'pergunta sem efeito')
        },
    },
    {
        name: 'santificação, votos e epítetos no pré-requisito', source: 'War of Immortals pp. 35, 37 e 39',
        async run(lab) {
            const soul = { 'class-feat-2': 'Sanctified Soul' }, holy = { 'class-feat-2/choice:sanctification': v('holy') }
            const first = await hero(lab, 4, { feats: { ...soul, 'class-feat-4': 'Vow of Mortal Defiance' }, choices: holy })
            lab.assert.equal(first.compiled.sanctification, 'holy')
            lab.assert.equal(first.sheet.build.covil.sanctification, 'holy', 'a Ficha não mostra o traço')
            lab.assert.equal(prereq(first.compiled, 'class-feat-4'), 'fail', 'Vow com Sanctified Soul')
            // Causa unholy na Champion Dedication, sem divindade escolhida: derrubava o Criador.
            const cause = (await lab.list('core/class-features')).find((e) => e.type === 'cause' && e.name === 'Desecration')
            const champion = (await lab.list('feats/archetype/champion')).find((e) => e.name === 'Champion Dedication' && e.remaster)
            const { compiled: torn } = await lab.choose(await lab.blank('Exemplar', 4), { 'class-feat-2': { id: 'feat:feat-7155' }, ...holy,
                'class-feat-4': { id: champion.id }, 'class-feat-4/choice:cause': { id: cause.id } })
            lab.assert.ok(torn.warnings.some((w) => w.code === 'CAUSE_SANCTIFICATION'))
            const after = await hero(lab, 4, { feats: { 'class-feat-1': 'Vow of Mortal Defiance', ...soul }, choices: holy })
            lab.assert.equal(prereq(after.compiled, 'class-feat-1'), 'ok')
            lab.assert.ok(codes(after.compiled, 'class-feat-2').includes('SANCTIFICATION'), 'santificou depois do voto')
            const battle = async (epithet) => prereq((await hero(lab, 8, { epithets: [null, epithet], feats: { 'class-feat-8': 'Raise Island' } })).compiled, 'class-feat-8')
            lab.assert.equal(await battle('Restless as the Tides'), 'ok')
            lab.assert.equal(await battle('Dancer in the Seasons'), 'fail', 'outro epíteto ficou em "confira"')
            const vow = await hero(lab, 12, { feats: { 'class-feat-12': 'Extract Vow of Nonviolence' } })
            lab.assert.equal(child(vow.compiled, 'class-feat-12/choice:vowMaterial')?.options.length, 4, 'não pede o material')
        },
    },
    {
        name: 'arquétipo Exemplar', source: 'War of Immortals pg. 57',
        async run(lab) {
            const picks = { ...STR, 'class-feat-2': await id(lab, ARCHETYPE, 'Exemplar Dedication'), 'class-feat-2/choice:attribute': v('str'), 'class-feat-2/choice:ikon': await ikon(lab, "Barrow's Edge"),
                'class-feat-4': await id(lab, ARCHETYPE, 'Exemplar Resilency'), 'class-feat-6': await id(lab, ARCHETYPE, 'Basic Glory'), 'class-feat-6/choice:basicGlory': await feat(lab, 'Twin Stars'),
                'class-feat-12': await id(lab, ARCHETYPE, 'Second Ikon'), 'class-feat-12/choice:ikon': await ikon(lab, "Barrow's Edge") }
            const { compiled } = await lab.choose(await lab.blank('Cleric', 12), picks)
            lab.assert.equal(prereq(compiled, 'class-feat-2'), 'ok')
            lab.assert.equal(compiled.proficiency.attacks.martial, 1, 'armas marciais')
            lab.assert.ok(child(compiled, 'class-feat-2/choice:ikon/choice:barrows-edge-origin'), 'a ikon não veio inteira')
            // Dedication, Resilency, Basic Glory e Second Ikon: quatro talentos do arquétipo.
            lab.assert.equal(compiled.stats.hp.parts.find((p) => /^(Talentos|Feats)$/.test(p.label))?.value, 12, 'PV do Exemplar Resilency')
            lab.assert.equal(names(compiled, 'class-feat-6/choice:basicGlory/choice:ikon'), "Barrow's Edge", 'o talento Ikon do Basic Glory')
            lab.assert.ok(codes(compiled, 'class-feat-12/choice:ikon').includes('IKON_REPEATED'), 'segunda ikon igual')
        },
    },
]
