// Casos de regressão do Inventor no Criador (ver `check-builder-cases.mjs`).
import { pickFeature } from '../../src/modules/character-builder/engine/inventor.ts'

const feat = (n) => ({ id: `feat:feat-${n}` })
const v = (value) => ({ value })
const F = 'class-choice:feature-'
const M = `${F}modification-`
const INNOVATION = { Armor: 1, Construct: 2, Weapon: 3, 'Light Mortar': 4 }
const inventor = async (lab, level, innovation, choices = {}, extra = {}) =>
    lab.choose(await lab.blank('Inventor', level, extra), { 'class-choice:innovation': { id: `innovation:innovation-${INNOVATION[innovation]}` }, ...choices })
/** O traje escolhido pela tela: a escolha e a linha do inventário. */
const suited = async (lab, level, suit, choices = {}, extra = {}) => {
    const state = pickFeature(await lab.blank('Inventor', level, extra), `${F}innovation-suit`, suit)
    return lab.choose(state, { 'class-choice:innovation': { id: 'innovation:innovation-1' }, ...choices })
}
const weapon = async (lab, name, extra = {}) => ({ key: 'inv-1', item: (await lab.find('items/weapons', name)).id, qty: 1, acquired: 'given', ...extra })
const options = ({ compiled }, key) => compiled.featureChoices.find((f) => f.key === F + key)?.options.map((o) => o.name)
const strike = ({ compiled }, name) => compiled.equipment.strikes.find((s) => s.name === name)
const STRONG = { 'boosts-ancestry': { boosts: ['str', 'int'] }, 'boosts-1': { boosts: ['str', 'dex', 'con', 'int'] }, 'boosts-5': { boosts: ['str', 'dex', 'con', 'int'] } }

export const plan = { subclass: { innovation: 'Armor' } }

export default [
    {
        name: 'Proficiências, CD, salvaguardas e Crafting de cada nível; Munitions Master adianta a CD de classe',
        source: 'Guns & Gears (Remastered) pg. 15; Battlecry! pg. 64 (Inventive Expertise no 7º, Inventive Mastery no 15º)',
        async run(lab) {
            // Percepção, Fortitude, Reflexos, Vontade, CD, armas marciais, armadura média, Crafting.
            const TABLE = { 1: '1,2,1,2,1,1,1,1', 3: '1,2,1,2,1,1,1,2', 5: '1,2,1,2,1,2,1,2', 7: '1,2,2,2,1,2,1,3', 9: '1,2,2,2,2,2,1,3', 11: '1,2,2,3,2,2,2,3',
                13: '2,2,2,3,2,3,2,3', 15: '2,2,2,3,2,3,2,4', 17: '2,3,2,3,3,3,2,4', 19: '2,3,2,3,3,3,3,4' }
            for (const [level, want] of Object.entries(TABLE)) {
                const row = async (kind) => {
                    const { compiled: { proficiency: p, skills } } = await inventor(lab, Number(level), kind)
                    return [p.perception, p.fortitude, p.reflex, p.will, p.classDC, p.attacks.martial, p.defenses.medium, skills.rank.crafting]
                }
                lab.assert.equal((await row('Armor')).join(), want, `nível ${level}`)
                const dc = level >= 15 ? 3 : level >= 7 ? 2 : 1
                lab.assert.equal((await row('Light Mortar'))[4], dc, `Munitions Master, CD no nível ${level}`)
            }
        },
    },
    {
        name: 'Especialização maior dobra o dano no 15º, e Resolve e Juggernaut saem com o nome da regra',
        source: 'Guns & Gears (Remastered) pg. 15 (Greater Weapon Specialization, Resolve, Juggernaut); pg. 105 (Gunslinger); Player Core 2 pp. 70, 100 e 114 (Barbarian, Investigator, Monk)',
        async run(lab) {
            const club = { inventory: [await weapon(lab, 'Club')] }
            for (const cls of ['Inventor', 'Monk', 'Barbarian', 'Gunslinger', 'Investigator']) {
                const spec = async (level) => strike(await lab.choose(await lab.blank(cls, level, club), {}), 'Club').damageParts.find((p) => /Especializa/.test(p.label)).value
                lab.assert.equal(await spec(15), 2 * await spec(14), cls)
            }
            const { specials } = (await inventor(lab, 17, 'Armor')).sheet.build
            for (const name of ['Resolve', 'Alertness', 'Juggernaut', 'Greater Weapon Specialization']) lab.assert.ok(specials.includes(name), name)
        },
    },
    {
        name: 'Traje da inovação é armadura vestida, com os números da tabela, runas e Heavy Construction',
        source: 'Guns & Gears (Remastered) pg. 16 (Table 2–2, Heavy Construction)',
        async run(lab) {
            const none = await inventor(lab, 1, 'Armor')
            lab.assert.ok(none.compiled.pending.some((p) => p.key === `${F}innovation-suit`))
            const of = ({ compiled: c }) => [c.equipment.armor.ac, c.equipment.armor.dexCap, c.equipment.armor.checkPenalty, c.equipment.armor.speedPenalty, c.equipment.bulk.total]
            lab.assert.deepEqual(of(await suited(lab, 1, 'power')), [5, 1, -2, -5, 2])
            lab.assert.deepEqual(of(await suited(lab, 1, 'subterfuge')), [2, 4, 0, 0, 1])
            const strong = await suited(lab, 11, 'power', STRONG), heavy = await suited(lab, 11, 'power', { ...STRONG, [`${M}breakthrough`]: v('heavy-construction') })
            lab.assert.deepEqual([of(strong), of(heavy)], [[5, 1, 0, 0, 2], [5, 1, 0, 0, 3]])
            lab.assert.equal(heavy.compiled.stats.ac.total, strong.compiled.stats.ac.total, 'a proficiência pesada acompanha a média')
            lab.assert.equal(heavy.compiled.stats.ac.total, 10 + 1 + 11 + 4 + 5)
            const row = heavy.sheet.build.armor[0]
            lab.assert.deepEqual([row.name, row.prof, row.worn], ['Power Suit', 'heavy', true])
            lab.assert.ok(!heavy.compiled.warnings.some((w) => /^(CUSTOM_ITEM|ITEM_CHOICE|TWO_ARMORS)/.test(w.code)))
        },
    },
    {
        name: 'Modificações do traje entram nas resistências e no Deslocamento; Diving e Soaring Armor, nos Deslocamentos',
        source: 'Guns & Gears (Remastered) pp. 16–17, 26 e 30',
        async run(lab) {
            const res = async (level, initial, breakthrough, revolutionary, extra = {}) => (await suited(lab, level, 'power', { [`${M}initial`]: v(initial),
                ...(breakthrough ? { [`${M}breakthrough`]: v(breakthrough) } : {}), ...(revolutionary ? { [`${M}revolutionary`]: v(revolutionary) } : {}), ...extra })).compiled.resistances.sort()
            lab.assert.deepEqual(await res(6, 'harmonic-oscillator'), ['force 6', 'sonic 6'])
            lab.assert.deepEqual(await res(6, 'phlogistonic-regulator'), ['cold 3', 'fire 3'])
            lab.assert.deepEqual(await res(8, 'otherworldly-protection', 'enhanced-resistance'), ['spirit 11', 'void 11'])
            lab.assert.deepEqual(await res(16, 'metallic-reactance', 'dense-plating', 'incredible-resistance'), ['acid 11', 'electricity 11', 'slashing 16'])
            lab.assert.deepEqual(await res(16, 'speed-boosters', 'layered-mesh', 'physical-protections'), ['bleed 8', 'physical 8', 'piercing 8'])
            // A inicial a mais do Manifold Modifications também vale.
            lab.assert.deepEqual(await res(8, 'harmonic-oscillator', undefined, undefined, { 'class-feat-8': feat(3066), 'class-feat-8/choice:modification': v('Compendium.pf2e.classfeatures.Item.Metallic Reactance') }),
                ['acid 7', 'electricity 7', 'force 7', 'sonic 7'])
            const fast = await suited(lab, 14, 'subterfuge', { [`${M}initial`]: v('speed-boosters'), [`${M}breakthrough`]: v('hyper-boosters'), 'class-feat-4': feat(3056), 'class-feat-14': feat(3080), 'class-feat-6': feat(3063) })
            lab.assert.deepEqual([fast.compiled.stats.speed.total, fast.compiled.speeds.swim, fast.compiled.speeds.fly], [35, 35, 35])
            // Visual Fidelity (pg. 27).
            lab.assert.ok(['Darkvision', 'Low-Light Vision'].every((s) => fast.compiled.senses.includes(s)))
            // Sem o traje vestido, nada disso.
            const off = await inventor(lab, 14, 'Armor', { [`${F}innovation-suit`]: v('power'), [`${M}initial`]: v('harmonic-oscillator') })
            lab.assert.deepEqual(off.compiled.resistances, [])
        },
    },
    {
        name: 'Modificação que exige outra, ou outro traje, só aparece para quem pode; a inicial do Manifold conta',
        source: 'Guns & Gears (Remastered) pp. 16–17',
        async run(lab) {
            const all = await inventor(lab, 16, 'Armor')
            for (const name of ['Hyper Boosters']) lab.assert.ok(!options(all, 'modification-breakthrough').includes(name), name)
            for (const name of ['Energy Barrier', 'Incredible Resistance', 'Physical Protections']) lab.assert.ok(!options(all, 'modification-revolutionary').includes(name), name)
            const dense = await inventor(lab, 16, 'Armor', { [`${M}initial`]: v('phlogistonic-regulator'), [`${M}breakthrough`]: v('dense-plating') })
            for (const name of ['Energy Barrier', 'Incredible Resistance', 'Physical Protections']) lab.assert.ok(options(dense, 'modification-revolutionary').includes(name), name)
            const manifold = await inventor(lab, 16, 'Armor', { 'class-feat-8': feat(3066), 'class-feat-8/choice:modification': v('Compendium.pf2e.classfeatures.Item.Speed Boosters') })
            lab.assert.ok(options(manifold, 'modification-breakthrough').includes('Hyper Boosters'))
            const [power, subterfuge] = await Promise.all(['power', 'subterfuge'].map((s) => suited(lab, 16, s)))
            const only = (h) => ['initial', 'breakthrough', 'revolutionary'].flatMap((t) => options(h, `modification-${t}`))
            const POWER = ['Muscular Exoskeleton', 'Heavy Construction', 'Perfect Fortification'], SUBTERFUGE = ['Subtle Dampeners', 'Camouflage Pigmentation', 'Multisensory Mask']
            lab.assert.ok(POWER.every((n) => only(power).includes(n) && !only(subterfuge).includes(n)))
            lab.assert.ok(SUBTERFUGE.every((n) => only(subterfuge).includes(n) && !only(power).includes(n)))
        },
    },
    {
        name: 'Arma marcada como inovação leva as modificações, o Offensive Boost e a runa a mais no golpe',
        source: 'Guns & Gears (Remastered) pp. 15, 17–20 e 31 (Persistent Boost)',
        async run(lab) {
            const mine = { [`${F}innovation-weapon`]: v('inv-1') }
            const of = async (name, level, choices, extra) => inventor(lab, level, 'Weapon', { ...mine, ...choices }, { inventory: [await weapon(lab, name, extra)] })
            const club = await of('Club', 16, { [`${M}initial`]: v('complex-simplicity'), [`${M}breakthrough`]: v('aerodynamic-construction'), [`${M}revolutionary`]: v('enhanced-damage'),
                [`${F}offensive-boost`]: v('ignition'), 'class-feat-16': feat(3083) })
            const s = strike(club, 'Club')
            // Os dois aumentos de dado não somam.
            lab.assert.deepEqual([s.die, s.extraDamage], ['d8', ['1d6 Fire', '1d8 persistent Fire']])
            lab.assert.ok(['Sweep', 'Versatile S'].every((t) => s.traits.includes(t)))
            const row = club.sheet.build.weapons[0]
            lab.assert.deepEqual([row.die, row.extraDamage], ['d8', ['1d6 Fire', '1d8 persistent Fire']])
            lab.assert.ok(!strike(club, 'Fist').extraDamage.length)
            const bow = strike(await of('Longbow', 15, { [`${M}breakthrough`]: v('advanced-rangefinder'), [`${M}revolutionary`]: v('omnirange-stabilizers') }), 'Longbow')
            lab.assert.deepEqual([bow.range, bow.traits.some((t) => /^volley/i.test(t)), bow.traits.includes('Backstabber')], [120, false, true])
            // Arma avançada: proficiência marcial e só o Advanced Design de inicial.
            const axe = await of('Dwarven Waraxe', 5)
            lab.assert.equal(strike(axe, 'Dwarven Waraxe').attackParts[0].value, 5 + 4)
            lab.assert.deepEqual(options(axe, 'modification-initial'), ['Advanced Design'])
            lab.assert.ok(!options(await of('Club', 1), 'modification-initial').some((n) => ['Blunt Shot', 'Advanced Design'].includes(n)))
            const runes = (await lab.list('items/runes')).filter((r) => ['Flaming', 'Frost', 'Shock', 'Thundering'].includes(r.name) && r.item?.price && r.remaster !== false).slice(0, 4).map((r) => r.id)
            const etched = async (mod) => (await of('Club', 16, { [`${M}revolutionary`]: v(mod) }, { runes: { potency: 3, property: runes } })).compiled.warnings.some((w) => w.code === 'RUNE_SLOTS')
            lab.assert.deepEqual([await etched('rune-capacity'), await etched('attack-refiner')], [false, true])
        },
    },
    {
        name: 'Offensive Boost: no traje vale nos golpes desarmados e numa arma; o morteiro leve também o escolhe',
        source: 'Guns & Gears (Remastered) pg. 15; Battlecry! pg. 64 (Offensive Boost, Enhanced Damage)',
        async run(lab) {
            const inventory = [await weapon(lab, 'Club'), { ...await weapon(lab, 'Longsword'), key: 'inv-2' }]
            const armor = await inventor(lab, 9, 'Armor', { [`${F}offensive-boost`]: v('jolt'), [`${F}boost-weapon`]: v('inv-2') }, { inventory })
            lab.assert.deepEqual(['Fist', 'Club', 'Longsword'].map((n) => strike(armor, n).extraDamage.join()), ['1d6 Electricity', '', '1d6 Electricity'])
            const mortar = await inventor(lab, 15, 'Light Mortar', { [`${F}offensive-boost`]: v('jolt'), [`${M}revolutionary`]: v('enhanced-damage') })
            lab.assert.equal(options(mortar, 'offensive-boost')?.length, 7)
            // 2d6 e mais um dado no 5º, 9º e 13º; o dado sobe para d8.
            lab.assert.ok(mortar.compiled.warnings.some((w) => /Launch 5d8 .*1d6 Electricity/.test(w.message)))
        },
    },
    {
        name: 'Pré-requisitos de inovação, de construto e de modificação inicial aprovam ou reprovam',
        source: 'Guns & Gears (Remastered) pp. 24–32; Tian Xia Character Guide pp. 110–111; Battlecry! pg. 64',
        async run(lab) {
            const feats = new Map((await lab.list('feats/class/inventor')).map((e) => [e.id, e]))
            // Armor, Construct, Weapon, Light Mortar.
            const WANT = { 3056: 'ok fail fail fail', 7075: 'fail ok fail fail', 3078: 'fail fail ok fail', 3059: 'ok ok ok fail', 7076: 'ok ok ok fail', 3055: 'fail ok fail fail', 3047: 'fail ok fail fail', 3066: 'ok ok ok ok' }
            const all = await Promise.all(Object.keys(INNOVATION).map((k) => inventor(lab, 20, k)))
            for (const [id, want] of Object.entries(WANT)) lab.assert.equal(all.map((h) => h.compiled.featEligibility('class-feat-20', 20, feats.get(`feat:feat-${id}`)).result).join(' '), want, feats.get(`feat:feat-${id}`).name)
            const proto = await inventor(lab, 20, 'Armor', { 'class-feat-1': feat(3048), 'class-feat-4': feat(3055) })
            lab.assert.equal(proto.compiled.taken.find((t) => t.entry.id === 'feat:feat-3055').prereq.result, 'ok')
            // Sem inovação escolhida, fica para conferir.
            lab.assert.equal((await lab.choose(await lab.blank('Inventor', 20), {})).compiled.featEligibility('class-feat-20', 20, feats.get('feat:feat-3056')).result, 'unknown')
        },
    },
    {
        name: 'Construto: estágios, modificações e o boost dele; a do Manifold abre a de avanço',
        source: 'Guns & Gears (Remastered) pp. 17, 32–33',
        async run(lab) {
            const build = (level, feats, choices) => inventor(lab, level, 'Construct', feats, { companions: [{ key: 'class-choice:innovation', kind: 'construct', name: 'Teste', choices }] })
            const block = ({ compiled }) => compiled.companionRequirements.find((r) => r.kind === 'construct').special
            const first = block(await build(1, {}, { 'construct-initial': v('mobility'), 'construct-size': v('medium') })).block
            lab.assert.deepEqual([first.ac, first.hp, first.fortitude, first.strikes[0].attack, first.speeds.land], [16, 18, 5, 6, 40])
            const all = { 'class-feat-4': feat(3055), 'class-feat-8': feat(3065), 'class-feat-14': feat(3079) }
            const paragon = block(await build(20, all, { 'construct-breakthrough': v('durable') })).block
            // FOR e DES +7, CON +6; ataque e CA peritos, salvaguardas mestras; 10 + 20 × (6 + 6 + 1) PV.
            lab.assert.deepEqual([paragon.ac, paragon.hp, paragon.fortitude, paragon.strikes[0].attack], [10 + 24 + 7, 270, 26 + 6, 24 + 7])
            lab.assert.match(paragon.strikes[0].damage, /^3d8\+11 /)
            const turret = block(await build(8, { 'class-feat-8': feat(3066) }, { 'construct-initial': v('mobility'), 'construct-manifold': v('launcher'), 'construct-breakthrough': v('turret') }))
            lab.assert.ok(turret.block.strikes.some((s) => s.traits.includes('range increment 60 feet')), 'a torre usa o lançador do Manifold')
        },
    },
    {
        name: 'Gadget Specialist diz quantos gadgets por dia e quantas fórmulas faltam; Boost Modulation não repete o impulso',
        source: 'Guns & Gears (Remastered) pp. 26, 28 e 29',
        async run(lab) {
            const note = async (level, extra = {}) => (await inventor(lab, level, 'Weapon', { 'class-feat-4': feat(3058), ...extra })).compiled.warnings.find((w) => /temporári/.test(w.message))?.message
            lab.assert.match(await note(4), /: 2 gadgets.* 3 fórmulas/)
            lab.assert.match(await note(8, { 'class-feat-8': feat(3068) }), /: 5 gadgets.* 6 fórmulas/)
            lab.assert.match(await note(15), /: 4 gadgets.* 9 fórmulas/)
            const twice = async (second) => (await inventor(lab, 12, 'Armor', { [`${F}offensive-boost`]: v('ignition'), 'class-feat-12': feat(3073), 'class-feat-12/choice:boostModulationFirst': v('cold'),
                'class-feat-12/choice:boostModulationSecond': v(second) })).compiled.warnings.some((w) => /^Boost Modulation/.test(w.message))
            lab.assert.deepEqual([await twice('fire'), await twice('acid')], [true, false])
        },
    },
]
