// Casos de regressão da Witch no Criador (ver `check-builder-cases.mjs`).
import { naturalAttackEntry } from '../../api/_lib/natural-attacks.js'

export const plan = { subclass: { patron: 'The Resentment' } }

const v = (value) => ({ value })
const feat = (n) => ({ id: `feat:feat-${n}` })
const patron = (n) => ({ id: `patron:patron-${n}` })
const lesson = (n) => ({ id: `lesson:lesson-${n}` })
const FLAMEKEEPER = 12, INSCRIBED = 13, RESENTMENT = 14, SILENCE = 15
const BASIC = 4996, GREATER = 5002, MAJOR = 5010

const witch = async (lab, level, choices = {}, own = RESENTMENT) => lab.choose(await lab.blank('Witch', level),
    { 'class-choice:patron': patron(own), 'focus-choice:class-feature-773': { id: 'spell:spell-1882' }, ...choices })
/** Outra classe com a Witch Dedication no 2º nível. */
const dedicated = async (lab, cls, level, own, choices = {}) => lab.choose(await lab.blank(cls, level),
    { 'boosts-ancestry': { boosts: ['int', 'str'] }, 'boosts-1': { boosts: ['int', 'str', 'con', 'wis'] }, 'class-feat-2': { ...feat(5099), qualifier: 'archetype:witch' }, 'class-feat-2/choice:patron': patron(own), ...choices })
const taking = (n, at, id) => ({ [`class-feat-${at}`]: feat(n), ...(id ? { [`class-feat-${at}/choice:lesson`]: lesson(id) } : {}) })
const codes = ({ compiled }) => compiled.warnings.map((w) => w.code)
const granted = (compiled, key = 'class') => (compiled.casters.find((c) => c.key === key)?.granted ?? []).map((g) => `${g.id.replace('spell:spell-', '')}@${g.rank}`)
const result = ({ compiled }, id) => compiled.taken.find((t) => t.entry.id === `feat:feat-${id}`)?.prereq.result
const strike = ({ compiled }, name) => compiled.equipment.strikes.find((s) => s.name === name)
const message = ({ compiled }, code) => compiled.warnings.find((w) => w.code === code)?.message ?? ''

export default [
    {
        name: 'Cada lição ensina a magia dela ao familiar, mesmo fora da tradição, e a dos Elements é à escolha',
        source: 'Player Core pg. 185 (Lessons)',
        async run(lab) {
            const rows = [[BASIC, 2, [[12, 1566, 1], [16, 1675, 1], [18, 1686, 1], [19, 1611, 1], [20, 1632, 1]]],
                [GREATER, 6, [[21, 1590, 3], [22, 1464, 3], [23, 1753, 3], [26, 1575, 3], [27, 1584, 3], [28, 1525, 3], [31, 1563, 3], [32, 1656, 3], [33, 2769, 3]]],
                [MAJOR, 10, [[11, 1750, 5], [24, 1645, 6], [25, 1526, 6], [34, 1692, 5]]]]
            for (const [talent, at, lessons] of rows) for (const [id, spell, rank] of lessons) {
                const got = await witch(lab, at, taking(talent, at, id))
                lab.assert.ok(granted(got.compiled).includes(`${spell}@${rank}`), `lição ${id}: ${granted(got.compiled)}`)
                lab.assert.ok(!codes(got).some((c) => /^LESSON|UNSUPPORTED_CHOICE/.test(c)), `lição ${id}: ${codes(got)}`)
            }
            const key = 'class-feat-2/choice:lesson/choice:lessonSpell'
            const open = await witch(lab, 2, taking(BASIC, 2, 17))
            lab.assert.ok(open.compiled.pending.some((p) => p.key === key), 'a magia dos Elements não ficou pendente')
            lab.assert.equal(open.compiled.featChildren.find((c) => c.key === key).options.length, 4)
            const chosen = await witch(lab, 2, { ...taking(BASIC, 2, 17), [key]: v('spell:spell-1561') })
            lab.assert.ok(granted(chosen.compiled).includes('1561@1'))
            // Preparada a de fora da tradição (Mystic Armor numa Witch divina), chega à ficha sem aviso de lista.
            const base = await lab.blank('Witch', 2, { spellcasting: { class: { prepared: { 1: ['spell:spell-1611'] } } } })
            const divine = await lab.choose(base, { 'class-choice:patron': patron(FLAMEKEEPER), ...taking(BASIC, 2, 19) })
            lab.assert.ok(divine.sheet.build.spellCasters[0].spells.some((s) => s.spellLevel === 1 && s.list.includes('Mystic Armor')), 'não chegou à ficha')
            lab.assert.ok(!divine.compiled.warnings.some((w) => /Mystic Armor/.test(w.message)), 'avisou da magia ensinada')
        },
    },
    {
        name: 'Basic e Greater Lesson barram lição de tipo mais alto, lição repetida e Major Lesson cedo demais',
        source: 'Player Core pp. 186, 188 e 189 (Basic, Greater e Major Lesson)',
        async run(lab) {
            lab.assert.ok(codes(await witch(lab, 2, taking(BASIC, 2, 21))).includes('LESSON_LEVEL'), 'greater no Basic Lesson')
            lab.assert.ok(codes(await witch(lab, 6, taking(GREATER, 6, 24))).includes('LESSON_LEVEL'), 'major no Greater Lesson')
            lab.assert.ok(!codes(await witch(lab, 6, taking(GREATER, 6, 16))).includes('LESSON_LEVEL'), 'básica no Greater Lesson vale')
            lab.assert.ok(codes(await witch(lab, 6, { ...taking(BASIC, 2, 16), ...taking(GREATER, 6, 16) })).includes('LESSON_REPEATED'))
            const majors = async (...at) => codes(await witch(lab, 20, Object.assign({}, ...at.map((l, i) => taking(MAJOR, l, [24, 25, 34, 11][i]))))).filter((c) => c === 'MAJOR_LESSON_REPEAT').length
            lab.assert.equal(await majors(10, 12), 1)
            lab.assert.equal(await majors(10, 14, 16), 1)
            lab.assert.equal(await majors(10, 14, 18), 0)
            lab.assert.equal(await majors(10, 14, 18, 20), 1)
        },
    },
    {
        name: "Living Hair do Witch's Armaments vale só com o cabelo, e os talentos dele mudam o golpe",
        source: 'Player Core pg. 186; Pathfinder #166 pg. 74; Pathfinder #168 pg. 75; Howl of the Wild pg. 63',
        async run(lab) {
            const arms = (pick, choices) => witch(lab, 20, { 'class-feat-2': feat(4995), 'class-feat-2/choice:witchsArmaments': v(pick), ...choices })
            const deadly = { 'class-feat-6': feat(2690) }, locks = { 'class-feat-8': feat(2691) }, demon = { 'class-feat-20': feat(2746) }
            lab.assert.equal(result(await arms('nails', deadly), 2690), 'fail', 'unhas passaram por Living Hair')
            lab.assert.equal(result(await arms('hair', deadly), 2690), 'ok')
            const base = ['Agile', 'Disarm', 'Finesse', 'Trip']
            for (const [choices, name, die, more] of [
                [deadly, 'Deadly Hair', 'd6', ['Grapple']], [locks, 'Hexed Locks', 'd4', ['Reach']], [demon, "Demon's Hair", 'd6', ['Reach', 'Versatile S']],
                [{ ...deadly, ...demon }, "Deadly Hair, Demon's Hair", 'd8', ['Grapple', 'Reach', 'Versatile S']], [{ ...deadly, ...locks }, 'Deadly Hair, Hexed Locks', 'd6', ['Grapple', 'Reach']],
                [{ ...locks, ...demon }, "Hexed Locks, Demon's Hair", 'd6', ['Reach', 'Versatile S', 'Sweep']],
                [{ ...deadly, ...locks, ...demon }, "Deadly Hair, Hexed Locks, Demon's Hair", 'd8', ['Grapple', 'Reach', 'Versatile S', 'Sweep']]]) {
                const hair = strike(await arms('hair', choices), `Living Hair (${name})`)
                lab.assert.ok(hair, `faltou o golpe com ${name}`)
                lab.assert.deepEqual([hair.die, hair.traits], [die, [...base, ...more, 'Unarmed']], name)
                lab.assert.deepEqual(naturalAttackEntry(hair.name)?.traits, hair.traits, `a Ficha não conhece ${hair.name}`)
            }
            const quills = "Quills (Wild Witch's Armaments)"
            const wild = strike(await arms('hair', { 'class-feat-6': feat(5414) }), quills)
            lab.assert.deepEqual([wild?.die, wild?.damageType], ['d4', 'Piercing'])
            lab.assert.equal(naturalAttackEntry(quills)?.group, 'Dart')
            lab.assert.equal(strike(await arms('teeth', { 'class-feat-6': feat(5414) }), quills), undefined)
        },
    },
    {
        name: 'Requisitos de tradição do patrono: Spirit e Stitched Familiar, Expert e Master Witch Spellcasting',
        source: 'Player Core pp. 188 e 222',
        async run(lab) {
            const familiar = async (own, id) => result(await witch(lab, 8, { 'class-feat-8': feat(id) }, own), id)
            lab.assert.equal(await familiar(RESENTMENT, 5006), 'ok')
            lab.assert.equal(await familiar(INSCRIBED, 5006), 'fail')
            lab.assert.equal(await familiar(INSCRIBED, 5007), 'ok')
            lab.assert.equal(await familiar(FLAMEKEEPER, 5007), 'fail')
            const expert = async (skill) => result(await dedicated(lab, 'Fighter', 12, RESENTMENT, { 'class-feat-4': feat(5100), 'class-feat-12': feat(5104),
                'skill-increase-3': { skills: [skill] }, 'skill-increase-7': { skills: [skill] } }), 5104)
            const master = await expert('skill:occultism')
            lab.assert.equal(master, 'ok')
            lab.assert.equal(await expert('skill:athletics'), 'fail', 'mestre em outra perícia')
        },
    },
    {
        name: 'Improved Familiar (Witch) baixa em dois o requisito do familiar específico',
        source: "Advanced Player's Guide pg. 102",
        async run(lab) {
            const relief = ({ compiled }) => compiled.companionRequirements.find((r) => r.kind === 'familiar').relief
            lab.assert.equal(relief(await witch(lab, 4)), 0)
            lab.assert.equal(relief(await witch(lab, 4, { 'class-feat-4': feat(1572) })), 2)
        },
    },
    {
        name: 'Cauldron conta as fórmulas e os temporários do dia, e Double, Double dobra',
        source: 'Player Core pp. 186 e 189',
        async run(lab) {
            const count = async (level, extra) => message(await witch(lab, level, { 'class-feat-2': feat(4993), ...extra }), 'CAULDRON_FORMULAS').match(/\d+/g)?.map(Number)
            const at = async (level, extra) => { const m = await count(level, extra); return m && [m[0], m[2]] }
            lab.assert.deepEqual(await at(2), [4, 1])
            lab.assert.deepEqual(await at(6), [6, 1])
            lab.assert.deepEqual(await at(15), [10, 2])
            lab.assert.deepEqual(await at(20, { 'class-feat-10': feat(5009) }), [13, 6])
        },
    },
    {
        name: 'Rites of Transfiguration ensina a Cursed Metamorphosis, mesmo a quem é divino',
        source: 'Player Core pg. 190',
        async run(lab) {
            lab.assert.ok(granted((await witch(lab, 14, { 'class-feat-14': feat(5017) }, FLAMEKEEPER)).compiled).includes('1479@6'))
        },
    },
    {
        name: 'Seneschal: as inatas saem na tradição do patrono, a Illusory Disguise no rank dos truques, e o Patron Reborn dá visão no escuro',
        source: 'War of Immortals pp. 62–63',
        async run(lab) {
            const { compiled } = await witch(lab, 20, { 'class-archetype': { id: 'archetype:archetype-284' }, 'class-feat-2': feat(7247), 'class-feat-4': feat(7248), 'class-feat-10': feat(7253), 'class-feat-20': feat(7255) })
            const of = (name) => compiled.innate.find((c) => c.name === name)
            lab.assert.deepEqual([of("Patron's Glamour").tradition, of("Patron's Glamour").spells[0].rank, of("Patron's Glamour").spells[0].uses], ['occult', 10, 1])
            lab.assert.equal(of("Patron's Whisper").tradition, 'occult')
            lab.assert.ok(compiled.senses.some((s) => /^Darkvision/.test(s)), compiled.senses.join())
        },
    },
    {
        name: 'Witch Dedication: a perícia repetida vira outra à escolha, e a lição entra com a tradição e a Inteligência da Witch',
        source: 'Player Core pp. 185 e 222 (Witch Dedication, Basic Witchcraft)',
        async run(lab) {
            const swap = 'class-feat-2/choice:patron/choice:swap-occultism'
            const asks = async (skill) => (await dedicated(lab, 'Fighter', 2, RESENTMENT, { 'skills-1': { skills: [skill] } })).compiled.skillSlots.some((s) => s.key === swap)
            lab.assert.equal(await asks('skill:occultism'), true, 'não ofereceu a troca')
            lab.assert.equal(await asks('skill:medicine'), false, 'ofereceu a troca sem repetir')
            const slot = 'class-feat-4/choice:basicWitchcraft'
            const probe = await dedicated(lab, 'Cleric', 4, SILENCE, { 'class-feat-4': feat(5101) })
            const child = probe.compiled.featChildren.find((c) => c.parent === 'class-feat-4')?.key ?? slot
            const { compiled, sheet } = await dedicated(lab, 'Cleric', 4, SILENCE, { 'class-feat-4': feat(5101), [child]: feat(BASIC), [`${child}/choice:lesson`]: lesson(16) })
            lab.assert.ok(granted(compiled, 'archetype:witch').includes('1675@1'), `faltou Sleep: ${granted(compiled, 'archetype:witch')}`)
            const tradition = compiled.casters.find((c) => c.key === 'archetype:witch').tradition
            lab.assert.deepEqual(sheet.build.focus[tradition].int.focusSpells, compiled.focus.spells.filter((s) => s.traits.includes('Hex')).map((s) => s.name))
            lab.assert.ok(!sheet.build.focus.divine?.wis?.focusSpells.length, 'a maldição saiu com a CD do Cleric')
        },
    },
    {
        name: 'Talento sem conta a fazer não manda ler efeito que o app não soma',
        source: "Player Core pp. 186–191 (Witch's Armaments, Familiar's Language, Witch's Charge, Siphon Power)",
        async run(lab) {
            const { compiled } = await witch(lab, 16, { 'class-feat-2': feat(4998), 'class-feat-4': feat(4995), 'class-feat-4/choice:witchsArmaments': v('nails'), 'class-feat-6': feat(5003), 'class-feat-16': feat(5018) })
            lab.assert.deepEqual(compiled.warnings.filter((w) => w.code === 'UNSUPPORTED_EFFECT' && w.ref.startsWith('class-feat')).map((w) => w.message), [])
        },
    },
]
