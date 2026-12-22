// Casos de regressão do Oracle no Criador (ver `check-builder-cases.mjs`).
const mystery = (n) => ({ id: `mystery:mystery-${n}` })
const feat = (n) => ({ id: `feat:feat-${n}` })
const oracle = async (lab, level, n, choices = {}, extra = {}) =>
    lab.choose(await lab.blank('Oracle', level, extra), { 'class-choice:mystery': mystery(n), ...choices })
// Fighter com CAR +2, para a Oracle Dedication; o antecedente Farmhand já treina Athletics.
const CHA = { 'boosts-ancestry': { boosts: ['cha', 'dex'] }, 'boosts-1': { boosts: ['cha', 'dex', 'con', 'wis'] } }
const DEDICATION = 'class-feat-2/choice:mystery'
const dedicated = async (lab, level, n, choices = {}, extra = {}) =>
    lab.choose(await lab.blank('Fighter', level, extra), { ...CHA, 'class-feat-2': feat(6217), [DEDICATION]: mystery(n), ...choices })
const trained = ({ compiled }) => Object.entries(compiled.skills.rank).filter(([k, r]) => r > 0 && k !== 'athletics').map(([k]) => k).sort()
const lores = ({ compiled }) => compiled.skills.lores.map((l) => l.name)
const prereq = ({ compiled }, n) => compiled.taken.find((t) => t.entry.id === `feat:feat-${n}`)?.prereq.result
const spellNames = async (lab) => new Map((await Promise.all(['divine', 'arcane', 'occult', 'primal', 'focus'].map((t) => lab.list(`spells/${t}`)))).flat().map((e) => [e.id, e.name]))

/** Perícia (além de Religion), talento, magias concedidas por rank, revelações e magias iniciais dos domínios. */
const MYSTERIES = {
    12: ['Ancestors', 'society', 'Whispers of Weakness', { 0: 'Guidance', 1: 'Ill Omen', 2: 'Ghostly Carrier', 5: 'Dreaming Potential' }, ['Ancestral Touch', 'Ancestral Defense', 'Ancestral Form'], ['death', 'duty', 'family', 'soul']],
    13: ['Battle', undefined, 'Oracular Warning', { 0: 'Shield', 1: 'Sure Strike', 2: 'Telekinetic Maneuver', 4: 'Weapon Storm' }, ['Weapon Trance', 'Battlefield Persistence', 'Revel in Retribution'], ['destruction', 'might', 'protection', 'zeal']],
    14: ['Bones', 'medicine', 'Nudge the Scales', { 0: 'Void Warp', 1: 'Grim Tendrils', 2: 'False Vitality', 3: 'Ghostly Weapon' }, ['Soul Siphon', 'Armor of Bones', 'Claim Undead'], ['death', 'decay', 'undeath', 'vigil']],
    15: ['Cosmos', 'nature', 'Oracular Warning', { 0: 'Light', 1: 'Dizzying Colors', 2: 'Darkness', 5: 'Moon Frenzy' }, ['Spray of Stars', 'Interstellar Void', 'Moonlight Bridge'], ['darkness', 'moon', 'star', 'nothingness']],
    16: ['Flames', 'acrobatics', 'Foretell Harm', { 0: 'Ignition', 1: 'Breathe Fire', 2: 'Blazing Bolt', 3: 'Fireball' }, ['Incendiary Aura', 'Whirling Flames', 'Flaming Fusillade'], ['dust', 'fire', 'star', 'sun']],
    17: ['Life', 'medicine', 'Nudge the Scales', { 0: 'Vitality Lash', 1: 'Soothe', 2: 'False Vitality', 5: 'Grisly Growths' }, ['Life Link', 'Delay Affliction', 'Life-Giving Form'], ['death', 'healing', 'pain', 'soul']],
    18: ['Lore', 'occultism', 'Whispers of Weakness', { 0: 'Read Aura', 1: 'Mindlink', 3: 'Hypercognition', 6: 'Never Mind' }, ['Brain Drain', 'Access Lore', 'Dread Secret'], ['knowledge', 'magic', 'secrecy', 'truth']],
    19: ['Tempest', 'nature', 'Foretell Harm', { 0: 'Electric Arc', 1: 'Thunderstrike', 4: 'Hydraulic Torrent', 6: 'Chain Lightning' }, ['Tempest Touch', 'Thunderburst', 'Tempest Form'], ['air', 'cold', 'lightning', 'water']],
    20: ['Ash', 'occultism', 'Whispers of Weakness', { 0: 'Ignition', 1: 'Breathe Fire', 2: 'Mist', 6: 'Disintegrate' }, ['Ashen Wind', 'Incendiary Ashes', 'Ash Form'], ['destruction', 'dust', 'fire', 'nothingness']],
    21: ['Blight', 'nature', 'Whispers of Weakness', { 0: 'Caustic Blast', 1: 'Noxious Vapors', 2: 'Fungal Infestation', 5: 'Toxic Cloud' }, ['Ulcerous Canker', 'Purging Toxins', 'Accelerated Decomposition'], ['death', 'decay', 'disorientation', 'plague']],
    23: ['Time', 'occultism', 'Trance of Celerity', { 0: 'Time Sense', 1: 'Déjà Vu', 3: 'Time Pocket', 7: 'Time Beacon' }, ['Temporal Distortion', 'Time Skip', 'Manifold Lives'], ['change', 'fate', 'nothingness', 'time']],
}

export const plan = { subclass: { mystery: 'Ancestors' } }

export default [
    {
        name: 'Cada mistério aparece uma vez e dá a perícia, o talento, as magias por rank, as revelações e os domínios dele',
        source: 'Player Core 2 pp. 135–137; Divine Mysteries pp. 284–286; Dark Archive (Remastered) pg. 188',
        async run(lab) {
            const offered = lab.pickerEditions((await lab.list('core/class-features')).filter((e) => e.type === 'mystery'), null).map((e) => e.name).sort()
            lab.assert.deepEqual(offered, Object.values(MYSTERIES).map(([name]) => name).sort())
            const names = await spellNames(lab)
            for (const [n, [name, skill, granted, spells, revelations, domains]] of Object.entries(MYSTERIES)) {
                const one = await oracle(lab, 20, n, { 'class-feat-6': feat(6063), 'class-feat-12': feat(6076), 'class-feat-2': feat(6059) })
                const { compiled } = one
                lab.assert.deepEqual(trained(one), [...(skill ? [skill] : []), 'religion'].sort(), name)
                lab.assert.equal(compiled.skills.rank.athletics, 1, name)
                lab.assert.ok(compiled.taken.some((t) => t.kind === 'granted' && t.entry.name === granted), `${name}: ${granted}`)
                lab.assert.deepEqual(Object.fromEntries(compiled.casters[0].granted.map((g) => [g.rank, names.get(g.id)])), spells, name)
                lab.assert.deepEqual([compiled.focus.spells.map((s) => s.name), compiled.focus.points], [revelations, 3], name)
                lab.assert.deepEqual([...compiled.classChoices.find((c) => c.type === 'divine-access').domains].sort(), [...domains].sort(), name)
                lab.assert.equal(compiled.focus.choices.find((c) => c.key === 'focus-choice:feat-6059').options.length, 4, `${name}: Domain Acumen`)
            }
            // Athletics repetida com o antecedente vira mais uma perícia à escolha.
            const free = async (n) => (await oracle(lab, 1, n)).compiled.skillSlots.find((s) => s.key === 'skills-1').count
            lab.assert.equal(await free(13), await free(12) + 1)
        },
    },
    {
        name: 'O mistério Lore pede um Lore à escolha e o treina',
        source: 'Player Core 2 pg. 137 (Lore)',
        async run(lab) {
            const key = 'awarded:mystery-18/choice:lore'
            const open = await oracle(lab, 1, 18)
            lab.assert.ok(open.compiled.pending.some((p) => p.key === key), 'não pede o Lore')
            const done = await oracle(lab, 1, 18, { [key]: { skills: ['lore:library'] } })
            lab.assert.deepEqual([lores(done), done.compiled.pending.some((p) => p.key === key)], [['Farming', 'Library'], false])
            lab.assert.ok(done.sheet.build.lores.some(([n]) => n === 'Library'), 'o Lore não chega à ficha')
            lab.assert.ok(!done.compiled.warnings.some((w) => w.code === 'ORPHAN_CHOICE'))
        },
    },
    {
        name: 'Tabela do Oracle: espaços, repertório, truques, assinaturas, graduações e reserva de foco de 1',
        source: 'Player Core 2 pp. 128–134',
        async run(lab) {
            const at = async (level) => (await oracle(lab, level, 12)).compiled
            const rows = { 1: [5, 3], 2: [5, 4], 5: [5, 4, 4, 3], 11: [5, 4, 4, 4, 4, 4, 3], 18: [5, 4, 4, 4, 4, 4, 4, 4, 4, 4], 20: [5, 4, 4, 4, 4, 4, 4, 4, 4, 4, 1] }
            for (const [level, row] of Object.entries(rows)) {
                const [caster] = (await at(Number(level))).casters
                lab.assert.deepEqual([caster.tradition, caster.attribute, caster.perDay], ['divine', 'cha', [...row, ...Array(11 - row.length).fill(0)]], `nível ${level}`)
            }
            const first = await at(1), third = await at(3)
            lab.assert.equal(first.focus.points, 1)
            lab.assert.deepEqual([first.casters[0].signatureRanks?.length ?? 0, third.casters[0].signatureRanks], [0, [1, 2]])
            const p = async (level) => { const x = (await at(level)).proficiency; return [x.perception, x.fortitude, x.reflex, x.will, x.spell, x.attacks.simple, x.defenses.light] }
            lab.assert.deepEqual([await p(1), await p(11), await p(20)], [[1, 1, 1, 2, 1, 1, 1], [2, 2, 1, 3, 2, 2, 1], [2, 2, 2, 4, 4, 2, 2]])
        },
    },
    {
        name: 'Oracle Dedication: Religion e a perícia do mistério, a repetida vira outra, sem magia nem talento do mistério',
        source: 'Player Core 2 pg. 180 (Oracle Dedication, First Revelation)',
        async run(lab) {
            const swap = (one, skill) => one.compiled.skillSlots.some((s) => s.key === `${DEDICATION}/choice:swap-${skill}`)
            const ash = await dedicated(lab, 2, 20), battle = await dedicated(lab, 2, 13), lore = await dedicated(lab, 2, 18)
            lab.assert.deepEqual([trained(ash), swap(ash, 'occultism')], [['occultism', 'religion'], false])
            lab.assert.deepEqual([trained(battle), swap(battle, 'athletics')], [['religion'], true])
            const swapped = await dedicated(lab, 2, 13, { [`${DEDICATION}/choice:swap-athletics`]: { skills: ['skill:stealth'] } })
            lab.assert.deepEqual(trained(swapped), ['religion', 'stealth'])
            lab.assert.ok(lore.compiled.pending.some((p) => p.key === `${DEDICATION}/choice:lore`), 'não pede o Lore')
            for (const one of [ash, battle, lore]) {
                lab.assert.deepEqual([one.compiled.focus.points, one.compiled.casters[0].granted?.length ?? 0, one.compiled.casters[0].perDay[0]], [0, 0, 2])
                lab.assert.ok(!one.compiled.taken.some((t) => ['Whispers of Weakness', 'Oracular Warning'].includes(t.entry.name)))
            }
            const { compiled } = await dedicated(lab, 4, 20, { 'class-feat-4': feat(6220) })
            lab.assert.deepEqual([compiled.focus.spells.map((s) => s.name), compiled.focus.points], [['Ashen Wind'], 1])
        },
    },
    {
        name: 'Basic Oracle Spellcasting aceita as magias do mistério no repertório',
        source: 'Player Core 2 pg. 180 (Basic Oracle Spellcasting)',
        async run(lab) {
            const id = async (name) => (await lab.find('spells/arcane', name)).id
            const spellcasting = { 'archetype:oracle': { repertoire: { 1: [await id('Breathe Fire')], 2: [await id('Blazing Bolt')] } } }
            const off = async (n) => (await dedicated(lab, 6, n, { 'class-feat-4': feat(6219) }, { spellcasting })).compiled.warnings.filter((w) => w.code === 'SPELL_TRADITION').length
            lab.assert.deepEqual([await off(16), await off(12)], [0, 2])
        },
    },
    {
        name: 'Pré-requisito de mistério e de magia de revelação se resolve sozinho',
        source: 'Player Core 2 pp. 140–143 e 180; Dark Archive (Remastered) pg. 189',
        async run(lab) {
            const needs = { 6070: [14, 18], 6071: [12, 13], 6072: [15, 16], 6073: [17, 19], 8527: [23] }
            for (const [id, mine] of Object.entries(needs)) for (const n of Object.keys(MYSTERIES).map(Number)) {
                lab.assert.equal(prereq(await oracle(lab, 10, n, { 'class-feat-10': feat(id) }), id), mine.includes(n) ? 'ok' : 'fail', `talento ${id}, mistério ${n}`)
            }
            for (const [level, id] of [[6, 6063], [12, 6076], [16, 6081]]) lab.assert.equal(prereq(await oracle(lab, level, 16, { [`class-feat-${level}`]: feat(id) }), id), 'ok', id)
            // Pela dedicação, a magia de revelação só vem com o First Revelation.
            const advanced = async (extra) => prereq(await dedicated(lab, 12, 16, { 'class-feat-4': feat(6218), 'class-feat-4/choice:basicMysteries': feat(6054), ...extra,
                'class-feat-12': feat(6221), 'class-feat-12/choice:advancedFeat': feat(6063) }), 6063)
            lab.assert.deepEqual([await advanced({ 'class-feat-6': feat(6220) }), await advanced({})], ['ok', 'fail'])
        },
    },
    {
        name: 'Diverse Mystery: cada revelação de outro mistério uma vez, nunca a do próprio',
        source: 'Player Core 2 pg. 143 (Diverse Mystery)',
        async run(lab) {
            const names = await spellNames(lab)
            for (const n of [16, 22, 23]) {
                const { compiled } = await oracle(lab, 16, n, { 'class-feat-16': feat(6082) })
                const options = compiled.focus.choices.find((c) => c.key === 'focus-choice:feat-6082').options.map((id) => names.get(id))
                const expected = Object.values(MYSTERIES).filter(([name]) => name !== (n === 16 ? 'Flames' : 'Time')).flatMap(([, , , , r]) => r.slice(0, 2))
                lab.assert.deepEqual([...options].sort(), expected.sort(), `mistério ${n}`)
            }
        },
    },
    {
        name: 'Gifted Power soma um espaço do rank mais alto (nunca de 10º), sem magia nova no repertório, e avisa o limite',
        source: 'Player Core 2 pp. 128 (Oracular Clarity) e 140 (Gifted Power)',
        async run(lab) {
            for (const [level, rank] of [[6, 3], [20, 9]]) {
                const slot = `class-feat-${level}`
                const plain = (await oracle(lab, level, 16)).compiled, gifted = (await oracle(lab, level, 16, { [slot]: feat(6064) })).compiled
                lab.assert.deepEqual(gifted.casters[0].perDay.map((n, r) => n - plain.casters[0].perDay[r]), plain.casters[0].perDay.map((_, r) => (r === rank ? 1 : 0)))
                lab.assert.deepEqual(gifted.casters[0].known.perRank, plain.casters[0].known.perRank)
                lab.assert.ok(gifted.warnings.some((w) => w.ref === slot && w.code === 'UNSUPPORTED_EFFECT'), 'sem aviso do limite')
            }
        },
    },
    {
        name: 'Mysterious Repertoire libera uma magia de outra tradição, não duas',
        source: 'Player Core 2 pg. 142 (Mysterious Repertoire)',
        async run(lab) {
            const id = async (name) => (await lab.find('spells/arcane', name)).id
            const [missile, wall] = [await id('Force Barrage'), await id('Wall of Fire')]
            const off = async (repertoire, choices = { 'class-feat-14': feat(6079) }) =>
                (await oracle(lab, 14, 12, choices, { spellcasting: { class: { repertoire } } })).compiled.warnings.filter((w) => w.code === 'SPELL_TRADITION').length
            lab.assert.deepEqual([await off({ 1: [missile] }), await off({ 1: [missile], 4: [wall] }), await off({ 1: [missile] }, {})], [0, 1, 1])
        },
    },
    {
        name: 'Talento que o mistério já deu, escolhido de novo, avisa; voo do Lighter than Air e o Divine Access legado também',
        source: 'Player Core 2 pp. 135 (Ancestors) e 142 (Lighter than Air); Advanced Player\'s Guide pg. 79 (Divine Access)',
        async run(lab) {
            const has = async (level, id, code) => (await oracle(lab, level, 12, { [`class-feat-${level}`]: feat(id) })).compiled.warnings.some((w) => w.code === code && w.ref === `class-feat-${level}`)
            lab.assert.deepEqual([await has(2, 6057, 'DUPLICATE_FEAT'), await has(2, 6056, 'DUPLICATE_FEAT')], [true, false])
            lab.assert.deepEqual([await has(14, 6078, 'UNSUPPORTED_EFFECT'), await has(4, 1490, 'UNSUPPORTED_EFFECT')], [true, true])
        },
    },
]
