// Casos de regressão do Animist no Criador (ver `check-builder-cases.mjs`).
const feat = (n) => ({ id: `feat:feat-${n}` })
const apparition = (n) => ({ id: `apparition:apparition-${n}` })
const PRACTICES = { Liturgist: 1, Medium: 2, Seer: 3, Shaman: 4 }
const FOUR = [9, 5, 16, 10] // Reveler in Lost Glee, Echo of Lost Moments, Lamentation of Sinister Deals, Stalker in Darkened Boughs
const animist = async (lab, level, practice, choices = {}, apparitions = FOUR) => lab.choose(await lab.blank('Animist', level), {
    'class-choice:practice': { id: `practice:practice-${PRACTICES[practice]}` },
    ...Object.fromEntries(apparitions.slice(0, level >= 15 ? 4 : level >= 7 ? 3 : 2).map((n, i) => [`class-choice:apparition:${i + 1}`, apparition(n)])), ...choices })
const lores = ({ compiled }) => Object.fromEntries(compiled.skills.lores.filter((l) => l.name !== 'Farming').map((l) => [l.name, l.rank]))
const row = (...ranks) => [...ranks, ...Array(11 - ranks.length).fill(0)]

export const plan = { subclass: { practice: 'Liturgist' } }

export default [
    {
        name: 'Tabela do Animist: espaços próprios e de aparição, aparições, graduações e Saberes',
        source: 'War of Immortals pp. 10–17',
        async run(lab) {
            const table = {
                1: [row(2, 1), row(2, 1), 2, 1], 7: [row(2, 2, 2, 2, 1), row(3, 1, 1, 1, 1), 3, 1], 10: [row(2, 2, 2, 2, 2, 2), row(3, 2, 2, 2, 1, 1), 3, 2],
                15: [row(2, 2, 2, 2, 2, 2, 2, 2, 1), row(4, 2, 2, 2, 2, 2, 2, 1, 1), 4, 2], 19: [row(2, 2, 2, 2, 2, 2, 2, 2, 2, 2), row(4, 2, 2, 2, 2, 2, 2, 2, 2, 1, 1), 4, 3],
            }
            for (const [level, [own, spirits, count, lore]] of Object.entries(table)) {
                const one = await animist(lab, Number(level), 'Shaman')
                const { casters, classChoices } = one.compiled
                lab.assert.deepEqual(casters.map((c) => [c.key, c.tradition, c.attribute, c.perDay]), [['class', 'divine', 'wis', own], ['class:apparition', 'divine', 'wis', spirits]], `nível ${level}`)
                lab.assert.equal(classChoices.filter((c) => c.type === 'apparition' && c.level <= level).length, count, `aparições no ${level}`)
                lab.assert.deepEqual([...new Set(Object.values(lores(one)))], [lore], `Saberes no ${level}`)
            }
            const p = async (level) => { const x = (await animist(lab, level, 'Shaman')).compiled.proficiency; return [x.perception, x.fortitude, x.reflex, x.will, x.spell, x.attacks.simple, x.defenses.medium] }
            lab.assert.deepEqual([await p(1), await p(11), await p(19)], [[1, 1, 1, 2, 1, 1, 1], [2, 2, 2, 2, 2, 2, 2], [2, 2, 2, 3, 4, 2, 2]])
        },
    },
    {
        name: 'Talentos que somam magia ao repertório das aparições a entregam na ficha',
        source: 'War of Immortals pp. 23 (Embodiment of the Balance), 24 (Walk the Wilds), 25 (Wind Seeker) e 26 (Monstrous Inclinations)',
        async run(lab) {
            const feats = { 'class-feat-2': feat(7124), 'class-feat-4': feat(7129), 'class-feat-8': feat(7138), 'class-feat-16': feat(7148) }
            const { compiled, sheet } = await animist(lab, 16, 'Liturgist', feats)
            const list = (rank) => sheet.build.spellCasters.find((c) => c.name === 'Animist Apparition').spells.find((s) => s.spellLevel === rank).list
            for (const [rank, name] of [[1, 'Heal'], [1, 'Harm'], [2, 'Animal Form'], [4, 'Aerial Form'], [8, 'Monstrosity Form']]) lab.assert.ok(list(rank).includes(name), `falta ${name}`)
            // Todas as magias de aparição são assinaturas (pg. 11).
            const signature = compiled.casters[1].signatures.find((s) => s.id === 'spell:spell-1554')
            lab.assert.deepEqual(signature.ranks, [1, 2, 3, 4, 5, 6, 7, 8])
            lab.assert.ok(!compiled.casters[0].perDay[10])
        },
    },
    {
        name: 'True Channel Spell abre um espaço preparado de 10º, além do espaço da aparição',
        source: 'War of Immortals pp. 14 (Supreme Incarnation) e 26 (True Channel Spell)',
        async run(lab) {
            const tenth = async (extra) => (await animist(lab, 20, 'Liturgist', extra)).sheet.build.spellCasters.map((c) => c.perDay[10])
            lab.assert.deepEqual([await tenth({}), await tenth({ 'class-feat-20': feat(7153) })], [[0, 1], [1, 1]])
        },
    },
]
