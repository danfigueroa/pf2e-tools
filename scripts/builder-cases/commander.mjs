// Casos de regressão do Commander no Criador (ver `check-builder-cases.mjs`).
const CLASS = 'feats/class/commander'
const ARCHETYPE = 'feats/archetype/commander'
const id = async (lab, path, name) => ({ id: (await lab.find(path, name)).id })
const tactic = (n) => ({ id: `tactic:tactic-${n}` })
const noted = (compiled, text) => compiled.warnings.some((w) => w.message.includes(text))
/** INT +2 ou mais, que a dedicação pede. */
const SMART = { 'boosts-ancestry': { boosts: ['str', 'int'] }, 'boosts-1': { boosts: ['str', 'int', 'dex', 'con'] } }

/** Commander com os talentos de classe (`{ nível: nome }`). */
async function commander(lab, level, feats = {}, more = {}, extra = {}) {
    const choices = {}
    for (const [at, name] of Object.entries(feats)) choices[`class-feat-${at}`] = await id(lab, CLASS, name)
    return lab.choose(await lab.blank('Commander', level, extra), { ...choices, ...more })
}

/** Outra classe com a dedicação no 2º e os talentos do arquétipo (`{ nível: nome }`). */
async function dedicated(lab, cls, level, feats = {}, more = {}) {
    const choices = { ...SMART, 'class-feat-2': await id(lab, ARCHETYPE, 'Commander Dedication') }
    for (const [at, name] of Object.entries(feats)) choices[`class-feat-${at}`] = await id(lab, ARCHETYPE, name)
    return lab.choose(await lab.blank(cls, level), { ...choices, ...more })
}

export default [
    {
        name: 'Fólio: cinco táticas de mobilidade ou ofensivas no 1º, e o 7º, o 15º e o 19º abrem expert, master e legendary',
        source: 'Battlecry! pp. 21 e 25–29',
        async run(lab) {
            const { assert } = lab
            const { compiled } = await commander(lab, 20, {}, { 'class-choice:tactic:1': tactic(27), 'class-choice:tactic:6': tactic(15) })
            const slots = compiled.classChoices.filter((c) => c.type === 'tactic')
            assert.deepEqual(slots.map((s) => s.level), [1, 1, 1, 1, 1, 7, 7, 15, 15, 19, 19])
            const offers = (at, n) => slots.find((s) => s.level === at && !s.chosen).options.some((o) => o.id === tactic(n).id)
            for (const [at, yes, no] of [[1, 14, 15], [7, 20, 21], [15, 26, 27], [19, 32, undefined]]) {
                assert.ok(offers(at, yes), `a tática ${yes} cabe no ${at}º`)
                assert.ok(offers(at, 1), `mobilidade segue valendo no ${at}º`)
                if (no) assert.ok(!offers(at, no), `a tática ${no} não cabe no ${at}º`)
            }
            const flagged = compiled.warnings.filter((w) => w.code === 'TACTIC_CHOICE').map((w) => w.ref)
            assert.deepEqual(flagged, ['class-choice:tactic:1'], 'só a legendary na vaga do 1º avisa')
        },
    },
    {
        name: 'Tactical Expansion só oferece as táticas do nível do talento, e a mesma tática não entra duas vezes no fólio',
        source: 'Battlecry! pp. 21 e 31',
        async run(lab) {
            const { assert } = lab
            const { compiled, sheet } = await commander(lab, 8, { 2: 'Tactical Expansion', 8: 'Tactical Expansion' }, {
                'class-choice:tactic:1': tactic(1), 'class-feat-2/choice:firstTactic': tactic(1), 'class-feat-8/choice:firstTactic': tactic(15) })
            const tier = (key) => compiled.featChildren.find((c) => c.key === key).filter.tier
            assert.deepEqual([tier('class-feat-2/choice:firstTactic'), tier('class-feat-8/choice:firstTactic')], [1, 2])
            assert.deepEqual(compiled.warnings.filter((w) => w.code === 'TACTIC_CHOICE').map((w) => w.ref), ['class-feat-2/choice:firstTactic'])
            assert.ok(!compiled.classChoices.find((c) => c.key === 'class-choice:tactic:2').options.some((o) => o.id === tactic(15).id || o.id === tactic(1).id), 'as já escolhidas saem da lista')
            const names = compiled.taken.filter((t) => t.entry.type === 'tactic').map((t) => t.entry.name)
            assert.ok(names.every((n) => sheet.build.specials.includes(n)), 'a tática do talento vai com as da classe')
            assert.ok(!sheet.build.feats.some((f) => names.includes(f[0])), 'e não como talento')
        },
    },
    {
        name: 'Quantas táticas se preparam, os companheiros de esquadrão, as reações extras e o estandarte',
        source: 'Battlecry! pp. 21, 31, 33 e 35',
        async run(lab) {
            const { assert } = lab
            for (const [level, folio, prepared] of [[1, 5, 3], [7, 7, 4], [15, 9, 5], [19, 11, 6]]) {
                const { compiled } = await commander(lab, level)
                assert.ok(noted(compiled, `${folio} no fólio, ${prepared} preparada(s) por dia, para até ${2 + compiled.attributes.mod.int} companheiros`), `${level}º`)
                assert.ok(!noted(compiled, 'Commander tem um efeito'), 'aviso genérico da classe')
            }
            const { compiled } = await commander(lab, 20, { 6: 'Efficient Preparation', 10: 'Drilled Reflexes', 18: 'Practiced Reflexes', 20: 'Glorious Banner' })
            for (const text of ['7 preparada(s)', 'até 4 aliado(s)', 'aura de 18 m']) assert.ok(noted(compiled, text), text)
        },
    },
    {
        name: 'Tactical Excellence: mais uma preparada por vez, e só a segunda, a partir do 8º, aceita tática expert',
        source: 'Battlecry! pg. 52',
        async run(lab) {
            const { assert } = lab
            const { compiled } = await dedicated(lab, 'Fighter', 8, { 4: 'Tactical Excellence', 8: 'Tactical Excellence' }, { 'class-feat-4/choice:firstTactic': tactic(15), 'class-feat-8/choice:firstTactic': tactic(16) })
            assert.deepEqual(compiled.warnings.filter((w) => w.code === 'TACTIC_CHOICE').map((w) => w.ref), ['class-feat-4/choice:firstTactic'])
            assert.ok(noted(compiled, '6 no fólio, 3 preparada(s)'))
            const once = (await dedicated(lab, 'Fighter', 8, { 8: 'Tactical Excellence' })).compiled
            assert.equal(once.featChildren.find((c) => c.key === 'class-feat-8/choice:firstTactic').filter.tier, 1, 'a primeira, mesmo no 8º')
        },
    },
    {
        name: 'Companheiro do Commander: Mature no 6º, Incredible no 10º e especialização no 16º',
        source: 'Battlecry! pp. 30–35',
        async run(lab) {
            const { assert } = lab
            const feats = { 1: "Commander's Companion", 6: 'Battle-Tested Companion', 10: 'Battle-Hardened Companion', 16: 'Peerless Mascot Companion' }
            const stage = async (level) => { const r = (await commander(lab, level, Object.fromEntries(Object.entries(feats).filter(([l]) => l <= level)))).compiled.companionRequirements.find((x) => x.kind === 'animal'); return [r.mature, r.incredible, r.specializations] }
            assert.deepEqual([await stage(1), await stage(6), await stage(10), await stage(16)], [[false, false, 0], [true, false, 0], [true, true, 0], [true, true, 1]])
        },
    },
]
