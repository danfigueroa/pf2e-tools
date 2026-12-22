// Casos de regressão da Witch no Criador (ver `check-builder-cases.mjs`).
export const plan = { subclass: { patron: 'The Resentment' } }

const v = (value) => ({ value })
const feat = (n) => ({ id: `feat:feat-${n}` })
const patron = (n) => ({ id: `patron:patron-${n}` })
const lesson = (n) => ({ id: `lesson:lesson-${n}` })
const FLAMEKEEPER = 12, RESENTMENT = 14
const BASIC = 4996, GREATER = 5002, MAJOR = 5010

const witch = async (lab, level, choices = {}, own = RESENTMENT) => lab.choose(await lab.blank('Witch', level),
    { 'class-choice:patron': patron(own), 'focus-choice:class-feature-773': { id: 'spell:spell-1882' }, ...choices })
const taking = (n, at, id) => ({ [`class-feat-${at}`]: feat(n), ...(id ? { [`class-feat-${at}/choice:lesson`]: lesson(id) } : {}) })
const codes = ({ compiled }) => compiled.warnings.map((w) => w.code)
const granted = (compiled, key = 'class') => (compiled.casters.find((c) => c.key === key)?.granted ?? []).map((g) => `${g.id.replace('spell:spell-', '')}@${g.rank}`)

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
        name: 'Rites of Transfiguration ensina a Cursed Metamorphosis, mesmo a quem é divino',
        source: 'Player Core pg. 190',
        async run(lab) {
            lab.assert.ok(granted((await witch(lab, 14, { 'class-feat-14': feat(5017) }, FLAMEKEEPER)).compiled).includes('1479@6'))
        },
    },
]
