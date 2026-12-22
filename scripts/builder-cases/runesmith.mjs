// Casos de regressão do Runesmith no Criador (ver `check-builder-cases.mjs`).
const CLASS = 'feats/class/runesmith'
const id = async (lab, path, name) => ({ id: (await lab.find(path, name)).id })

export default [
    {
        name: 'Backup Runic Enhancement, Writing on the Wall e Maze of Runes: magia no rank de metade do nível e tradição da perícia',
        source: 'Impossible Magic pp. 47, 49 e 53',
        async run(lab) {
            const { assert } = lab
            const spells = async (level, choices) => (await lab.choose(await lab.blank('Runesmith', level), choices)).compiled.innate
            const [backup] = await spells(5, { 'class-feat-1': await id(lab, CLASS, 'Backup Runic Enhancement'), 'innate:feat:feat-9168:0:0': { id: 'spell:spell-1658' } })
            assert.deepEqual(backup.spells.map((s) => [s.id, s.rank, s.uses]), [['spell:spell-1658', 3, 1], ['spell:spell-1673', 3, 0]])
            assert.deepEqual(backup.choices[0].options, ['spell:spell-1657', 'spell:spell-1658'])
            const wall = { 'class-feat-4': await id(lab, CLASS, 'Writing on the Wall') }
            assert.deepEqual((await spells(9, wall))[0].spells.map((s) => [s.id, s.rank]), [['spell:spell-1511', 5]])
            assert.deepEqual((await spells(18, { 'class-feat-16': await id(lab, CLASS, 'Maze of Runes') }))[0].spells.map((s) => [s.id, s.rank]), [['spell:spell-1644', 9]])
            // Expert em Occultism e só treinado no resto: a tradição é a oculta.
            const [expert] = await spells(4, { ...wall, 'skills-1': { skills: ['skill:occultism', 'skill:nature'] }, 'skill-increase-3': { skills: ['skill:occultism'] } })
            assert.equal(expert.tradition, 'occult')
        },
    },
    {
        name: 'Runesight entra nos sentidos',
        source: 'Impossible Magic pg. 53 (Runesight)',
        async run(lab) {
            const feat = await lab.find(CLASS, 'Runesight')
            const { compiled } = await lab.choose(await lab.blank('Runesmith', 20), { [`class-feat-${feat.level}`]: { id: feat.id } })
            lab.assert.ok(compiled.senses.some((s) => /^Runesight \(precise\) 60 ft/.test(s)), compiled.senses.join(', '))
        },
    },
    {
        name: 'Proficiências por nível, Magical Crafting e Shield Block de graça, e nenhuma especialização de arma',
        source: 'Impossible Magic pg. 43 (tabela e características do Runesmith)',
        async run(lab) {
            const { assert } = lab
            const at = async (level) => (await lab.compile(await lab.blank('Runesmith', level))).compiled
            const ranks = [1, 5, 7, 11, 13, 15, 19]
            const seen = await Promise.all(ranks.map(at))
            assert.deepEqual(seen.map((c) => c.proficiency.classDC), [1, 1, 2, 2, 2, 3, 4], 'CD de classe')
            assert.deepEqual(seen.map((c) => c.proficiency.attacks.martial), [1, 2, 2, 2, 3, 3, 3], 'armas marciais')
            assert.deepEqual(seen.map((c) => c.proficiency.defenses.medium), [1, 1, 1, 1, 2, 2, 3], 'armadura média')
            assert.deepEqual(seen.map((c) => c.proficiency.fortitude), [2, 2, 2, 3, 3, 3, 3], 'Fortitude')
            const feats = (c) => c.taken.map((t) => t.entry.name)
            assert.ok(feats(seen[0]).includes('Shield Block') && !feats(seen[0]).includes('Magical Crafting') && feats(seen[1]).includes('Magical Crafting'))
            assert.ok(!seen[6].classFeatures.some((f) => /weapon specialization/i.test(f.name)))
        },
    },
]
