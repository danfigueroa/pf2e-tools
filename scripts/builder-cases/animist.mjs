// Casos de regressão do Animist no Criador (ver `check-builder-cases.mjs`).
const feat = (n) => ({ id: `feat:feat-${n}` })
const apparition = (n) => ({ id: `apparition:apparition-${n}` })
const PRACTICES = { Liturgist: 1, Medium: 2, Seer: 3, Shaman: 4 }
const FOUR = [9, 5, 16, 10] // Reveler in Lost Glee, Echo of Lost Moments, Lamentation of Sinister Deals, Stalker in Darkened Boughs
const animist = async (lab, level, practice, choices = {}, apparitions = FOUR) => lab.choose(await lab.blank('Animist', level), {
    'class-choice:practice': { id: `practice:practice-${PRACTICES[practice]}` },
    ...Object.fromEntries(apparitions.slice(0, level >= 15 ? 4 : level >= 7 ? 3 : 2).map((n, i) => [`class-choice:apparition:${i + 1}`, apparition(n)])), ...choices })
// Fighter com SAB +2, para a Animist Dedication; o antecedente Farmhand já dá Farming Lore.
const WIS = { 'boosts-ancestry': { boosts: ['wis', 'dex'] }, 'boosts-1': { boosts: ['wis', 'dex', 'con', 'cha'] } }
const DEDICATION = 'class-feat-2/choice:apparition'
const dedicated = async (lab, level, choices = {}) => lab.choose(await lab.blank('Fighter', level), { ...WIS, 'class-feat-2': feat(7219), [DEDICATION]: apparition(9), ...choices })
const lores = ({ compiled }) => Object.fromEntries(compiled.skills.lores.filter((l) => l.name !== 'Farming').map((l) => [l.name, l.rank]))
const prereq = ({ compiled }, n) => compiled.taken.find((t) => t.entry.id === `feat:feat-${n}`)?.prereq.result
const row = (...ranks) => [...ranks, ...Array(11 - ranks.length).fill(0)]
const spellNames = async (lab) => new Map((await Promise.all(['divine', 'arcane', 'occult', 'primal', 'focus'].map((t) => lab.list(`spells/${t}`)))).flat().map((e) => [e.id, e.name]))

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
        name: 'Cada prática dá os talentos dela, e o familiar do Shaman cresce no 2º e no 9º',
        source: 'War of Immortals pp. 14–16 e 26',
        async run(lab) {
            const granted = async (level, practice) => (await animist(lab, level, practice)).compiled.taken.filter((t) => t.slot.startsWith('awarded:practice-') && t.slot.includes('/grant:')).map((t) => t.entry.name)
            lab.assert.deepEqual([await granted(1, 'Liturgist'), await granted(1, 'Medium'), await granted(1, 'Seer')], [['Circle of Spirits'], ['Relinquish Control'], ['Apparition Sense']])
            const abilities = async (level) => (await animist(lab, level, 'Shaman')).compiled.companionRequirements.find((c) => c.kind === 'familiar')?.abilities
            lab.assert.deepEqual([await abilities(1), await abilities(2), await abilities(9)], [2, 4, 6])
        },
    },
    {
        name: 'Circle of Spirits: a reserva de foco acompanha o número de aparições sintonizadas',
        source: 'War of Immortals pp. 10, 15 e 22 (Circle of Spirits)',
        async run(lab) {
            const points = async (level, practice, extra) => (await animist(lab, level, practice, extra)).compiled.focus.points
            lab.assert.deepEqual([await points(1, 'Liturgist'), await points(1, 'Seer'), await points(7, 'Liturgist'), await points(7, 'Seer'), await points(15, 'Seer')], [2, 1, 3, 2, 3])
            const dual = { 'animist-primary': apparition(9), 'animist-primary-second': apparition(5) }
            const { focus } = (await animist(lab, 9, 'Medium', dual)).compiled
            lab.assert.deepEqual([focus.spells.map((s) => s.name).sort(), focus.points], [['Store Time', "Trickster's Mirrors"], 3])
        },
    },
    {
        name: 'Seer: resistência a spirit e void do 9º em diante, e a visão de aparições, precisa no 17º',
        source: 'War of Immortals pp. 15 (Seer) e 22 (Apparition Sense)',
        async run(lab) {
            const at = async (level, practice = 'Seer') => { const { sheet, compiled } = await animist(lab, level, practice); return [sheet.build.resistances, compiled.senses] }
            lab.assert.deepEqual(await at(8), [[], ['Apparition Sight (imprecise) 30 ft']])
            lab.assert.deepEqual(await at(9), [['spirit 4', 'void 4'], ['Apparition Sight (imprecise) 30 ft']])
            lab.assert.deepEqual(await at(17), [['spirit 8', 'void 8'], ['Apparition Sight (precise) 30 ft']])
            lab.assert.deepEqual(await at(17, 'Medium'), [[], []])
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
    {
        name: 'Talento que exige um Saber da aparição reprova sem ela, e vale com uma aparição ganha depois',
        source: 'War of Immortals pp. 25–26 e 222 (traço wandering)',
        async run(lab) {
            const grudge = { 'class-feat-6': feat(7132) }
            lab.assert.equal(prereq(await animist(lab, 6, 'Seer', grudge), 7132), 'fail')
            lab.assert.equal(prereq(await animist(lab, 6, 'Seer', grudge, [9, 6]), 7132), 'ok') // Impostor in Hidden Places: Underworld
            lab.assert.equal(prereq(await animist(lab, 7, 'Seer', grudge, [9, 5, 13]), 7132), 'ok') // Witness to Ancient Battles: Heraldry
            const needs = { 7131: [11, 13], 7134: [11, 12, 15], 7142: [6, 10], 7146: [4, 10], 7147: [8, 9], 7148: [7, 10] }
            for (const [id, mine] of Object.entries(needs)) for (const n of [3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16]) {
                lab.assert.equal(prereq(await animist(lab, 16, 'Seer', { 'class-feat-16': feat(id) }, [n, n]), id), mine.includes(n) ? 'ok' : 'fail', `talento ${id}, aparição ${n}`)
            }
        },
    },
    {
        name: 'Cycle of Souls pede a prática Liturgist e uma postura de Animist',
        source: 'War of Immortals pg. 26 (Cycle of Souls)',
        async run(lab) {
            const cycle = async (practice, extra = {}) => prereq(await animist(lab, 18, practice, { 'class-feat-18': feat(7150), ...extra }), 7150)
            const stance = { 'class-feat-2': feat(7434) }
            lab.assert.deepEqual([await cycle('Liturgist', stance), await cycle('Liturgist'), await cycle('Medium', stance)], ['ok', 'fail', 'fail'])
        },
    },
    {
        name: 'Animist Dedication: pede a aparição, treina os Saberes dela e libera as magias dela, sem magia de receptáculo',
        source: 'War of Immortals pg. 56 (Animist Dedication, Basic Animist Spellcasting)',
        async run(lab) {
            const names = await spellNames(lab)
            const open = await dedicated(lab, 2, { [DEDICATION]: undefined })
            lab.assert.ok(open.compiled.pending.some((p) => p.key === DEDICATION), 'não pede a aparição')
            for (const [level, rank] of [[2, 1], [8, 2], [16, 3]]) lab.assert.deepEqual(lores(await dedicated(lab, level)), { Circus: rank, 'Fortune-Telling': rank }, `nível ${level}`)
            const access = ({ compiled }) => compiled.casters[0].accessible.map((id) => names.get(id))
            const first = await dedicated(lab, 2), basic = await dedicated(lab, 8, { 'class-feat-4': feat(7220) })
            lab.assert.deepEqual([access(first), access(basic)], [['Prestidigitation'], ['Prestidigitation', 'Dizzying Colors', 'Laughing Fit', 'Hypnotize']])
            lab.assert.deepEqual([first.compiled.focus.points, first.compiled.focus.spells.length, first.compiled.casters[0].perDay[0]], [0, 0, 2])
            lab.assert.ok(first.sheet.build.lores.some(([n]) => n === 'Circus'), 'o Saber não chega à ficha')
        },
    },
    {
        name: 'Apparition Magic soma um espaço por rank, menos nos dois mais altos, e avisa que é só da aparição',
        source: 'War of Immortals pg. 56 (Apparition Magic)',
        async run(lab) {
            const feats = { 'class-feat-4': feat(7220), 'class-feat-8': feat(7223) }
            const { compiled } = await dedicated(lab, 8, feats)
            lab.assert.deepEqual(compiled.casters[0].perDay, row(2, 2, 1, 1))
            lab.assert.ok(compiled.warnings.some((w) => w.ref === 'class-feat-8' && w.code === 'UNSUPPORTED_EFFECT'), 'sem aviso da restrição')
        },
    },
    {
        name: 'Animist\'s Power dá um talento de Animist até metade do nível, nunca wandering',
        source: 'War of Immortals pg. 56 (Animist\'s Power)',
        async run(lab) {
            const key = 'class-feat-12/choice:advancedFeat'
            const pick = async (n) => (await dedicated(lab, 12, { 'class-feat-4': feat(7221), 'class-feat-12': feat(7222), [key]: feat(n) })).compiled
            const wandering = await pick(7133), fine = await pick(7129)
            const child = fine.featChildren.find((c) => c.key === key)
            lab.assert.deepEqual([child.filter.traits, child.filter.maxLevel, child.filter.without], [['animist'], 6, ['wandering']])
            const refused = (c) => c.warnings.some((w) => w.code === 'WRONG_SLOT' && w.ref === key)
            lab.assert.deepEqual([refused(wandering), refused(fine)], [true, false])
        },
    },
]
