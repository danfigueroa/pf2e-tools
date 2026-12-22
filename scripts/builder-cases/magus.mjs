// Casos de regressão do Magus no Criador (ver `check-builder-cases.mjs`).
const study = (n) => ({ 'class-choice:hybrid-study': { id: `hybrid-study:hybrid-study-${n}` } })
const feat = (n) => ({ id: `feat:feat-${n}` })
const spell = (n) => `spell:spell-${n}`
const magus = async (lab, level, n, choices = {}, extra = {}) =>
    lab.choose(await lab.blank('Magus', level, extra), { ...(n ? study(n) : {}), ...choices })
const prereq = ({ compiled }, n) => compiled.taken.find((t) => t.entry.id === `feat:feat-${n}`)?.prereq.result

/** Força e Inteligência para as dedicações multiclasse. */
const BOOSTS = { 'boosts-ancestry': { boosts: ['str', 'int'] }, 'boosts-1': { boosts: ['str', 'dex', 'con', 'int'] } }

/** Estudo → magia conflux e magias estudiosas do 7º, 11º e 13º. */
const STUDIES = {
    7: ['Aloof Firmament', 'Water Walk', 'Wall of Wind', 'Variable Gravity'],
    8: ['Unfurling Brocade', 'Web', 'Whirling Scarves', 'Planar Tether'],
    9: ['Resurgent Maelstrom', 'Water Walk', 'Aqueous Orb', 'Unfettered Movement'],
    10: ['Inexorable Iron', 'Enlarge', 'Earthbind', 'Planar Tether'],
    11: ['Laughing Shadow', 'Blur', 'Ghostly Weapon', 'Translocate'],
    12: ['Sparkling Targe', 'Resist Energy', 'Warding Aggression', 'Mountain Resilience'],
    13: ['Starlit Span', 'Telekinetic Maneuver', 'Wall of Wind', 'Unfettered Movement'],
    14: ['Twisting Tree', 'Oaken Resilience', 'Slow', 'Flicker'],
    15: ['Twofold Tine', 'Blur', 'Gravity Well', 'Unfettered Movement'],
    16: ['Volatile Spark', 'Entangling Flora', 'Earthbind', 'Seal Fate'],
}

export const plan = { subclass: { 'hybrid-study': 'Laughing Shadow' } }

export default [
    {
        name: 'Magias estudiosas entram sozinhas no livro, as de todos e as do estudo',
        source: 'Impossible Magic pp. 9 e 13–14 (Studious Spells); Tian Xia Character Guide pg. 112; Rival Academies pg. 82',
        async run(lab) {
            const names = new Map((await Promise.all(['arcane', 'divine', 'occult', 'primal'].map((t) => lab.list(`spells/${t}`)))).flat().map((e) => [e.id, e]))
            const granted = ({ compiled }) => (compiled.casters[0].granted ?? []).map((g) => {
                lab.assert.equal(names.get(g.id).level, g.rank, `rank de ${g.id}`)
                return names.get(g.id).name
            }).sort()
            for (const [n, [name, ...own]] of Object.entries(STUDIES)) {
                lab.assert.deepEqual(granted(await magus(lab, 13, n)), [...own, 'Gecko Grip', 'Haste', 'Fly'].sort(), name)
            }
            lab.assert.deepEqual(granted(await magus(lab, 6, 10)), [])
            lab.assert.deepEqual(granted(await magus(lab, 7, 10)), ['Enlarge', 'Gecko Grip'])
            lab.assert.deepEqual(granted(await magus(lab, 11, 10)), ['Earthbind', 'Enlarge', 'Gecko Grip', 'Haste'])
        },
    },
    {
        name: 'Magia estudiosa se prepara sem aviso, não gasta a conta do livro e respeita a que o jogador já escreveu',
        source: 'Impossible Magic pg. 9 ("Add any studious spell you gain to your spellbook if you don\'t know it already")',
        async run(lab) {
            const at = async (book, slots) => magus(lab, 11, 8, {}, { spellcasting: { class: { spellbook: book, prepared: { 3: slots } } } })
            const free = await at([], [spell(2374), spell(1553)])
            const codes = free.compiled.warnings.filter((w) => /^SPELL/.test(w.code))
            lab.assert.deepEqual(codes, [], 'Whirling Scarves não é arcana, mas é do estudo')
            const book = (r) => r.compiled.pending.find((p) => p.key === 'spells:class:book:spells')?.missing
            const [none, haste, legacy] = [free, await at([spell(1553)], []), await at([spell(147)], [])]
            // 8 truques e 5 magias no 1º nível, mais 2 por nível.
            lab.assert.equal(none.compiled.casters[0].known.spells, 5 + 2 * 10)
            for (const one of [haste, legacy]) {
                lab.assert.ok(!one.compiled.casters[0].granted.some((g) => g.id === spell(1553)), 'Haste repetida')
                lab.assert.equal(book(none) - book(one), 1, 'a escolhida segue contando')
            }
        },
    },
    {
        name: 'Espaços, proficiências e livro do Magus nível a nível',
        source: 'Impossible Magic pp. 8–11 (Magus Spells per Day)',
        async run(lab) {
            const perDay = {
                1: [5, 1], 2: [5, 2], 3: [5, 2, 1], 4: [5, 2, 2], 5: [5, 2, 2, 1], 7: [5, 2, 2, 2, 1], 11: [5, 2, 2, 2, 2, 2, 1],
                17: [5, 2, 2, 2, 2, 2, 2, 2, 2, 1], 20: [5, 2, 2, 2, 2, 2, 2, 2, 2, 2],
            }
            for (const [level, slots] of Object.entries(perDay)) {
                const [caster] = (await magus(lab, Number(level), 11)).compiled.casters
                lab.assert.deepEqual([caster.tradition, caster.type, caster.attribute, caster.spellbook], ['arcane', 'prepared', 'int', true])
                lab.assert.deepEqual(caster.perDay, [...slots, ...Array(11 - slots.length).fill(0)], `espaços no nível ${level}`)
                lab.assert.deepEqual([caster.known.cantrips, caster.known.spells], [8, 5 + 2 * (level - 1)], `livro no nível ${level}`)
            }
        },
    },
    {
        name: 'Cada estudo dá a própria magia conflux e 1 Ponto de Foco',
        source: 'Impossible Magic pp. 9 e 13–14; Tian Xia Character Guide pg. 112; Rival Academies pg. 82',
        async run(lab) {
            const conflux = { 7: 'Sky Laughs at Waves', 8: 'Home Among Mulberry Leaves', 9: 'Turbulent Tide', 10: 'Thunderous Strike', 11: 'Dimensional Assault',
                12: 'Shielding Strike', 13: 'Shooting Star', 14: 'Spinning Staff', 15: 'Force Fling', 16: 'Booming Blast' }
            for (const [n, name] of Object.entries(conflux)) {
                const { compiled } = await magus(lab, 1, n)
                lab.assert.deepEqual([compiled.focus.points, compiled.focus.spells.map((s) => s.name)], [1, [name]], STUDIES[n][0])
            }
            const has = async (n, name) => (await magus(lab, 1, n)).compiled.taken.some((t) => t.entry.name === name)
            lab.assert.deepEqual([await has(12, 'Shield Block'), await has(7, 'Cat Fall'), await has(11, 'Shield Block')], [true, true, false])
        },
    },
    {
        name: 'Pré-requisito de estudo híbrido reprova quem tem outro estudo',
        source: 'Impossible Magic pg. 19 (Starlit Eyes: "starlit span hybrid study") e pg. 88 (o arquétipo não dá estudo)',
        async run(lab) {
            const eyes = { 'class-feat-4': feat(9058) }
            lab.assert.deepEqual([
                prereq(await magus(lab, 4, 13, eyes), 9058), prereq(await magus(lab, 4, 11, eyes), 9058), prereq(await magus(lab, 4, 0, eyes), 9058),
            ], ['ok', 'fail', 'unknown'])
            const fighter = await lab.choose(await lab.blank('Fighter', 8), { ...BOOSTS, 'class-feat-2': feat(9284), 'class-feat-6': feat(9286),
                'class-feat-8': feat(9289), 'class-feat-8/choice:advancedFeat': feat(9058) })
            lab.assert.deepEqual([prereq(fighter, 9289), prereq(fighter, 9058)], ['ok', 'fail'])
        },
    },
    {
        name: 'Spell Crash sem falso "confira", e o Spellstriker abre os talentos de Spellstrike ao arquétipo',
        source: 'Impossible Magic pg. 21 (Spell Crash), pg. 17 (Expansive Spellstrike) e pg. 88 (Spellstriker)',
        async run(lab) {
            lab.assert.equal(prereq(await magus(lab, 6, 11, { 'class-feat-6': feat(9064) }), 9064), 'ok')
            const base = { ...BOOSTS, 'class-feat-2': feat(9284), 'class-feat-6': feat(9286), 'class-feat-6/choice:basicMartialMagic': feat(9047) }
            const fighter = await lab.blank('Fighter', 6)
            const [without, with_] = [await lab.choose(fighter, base), await lab.choose(fighter, { ...base, 'class-feat-4': feat(9288) })]
            lab.assert.deepEqual([prereq(without, 9047), prereq(with_, 9047)], ['fail', 'ok'])
        },
    },
    {
        name: 'Arcane Fists e os outros talentos de punho deixam o dano em 1d6',
        source: 'Impossible Magic pg. 16; Player Core 2 pp. 179 e 206; Tian Xia Character Guide pg. 92; Player Core pg. 72 (Iron Fists não muda o dado)',
        async run(lab) {
            // O punho só entra nos golpes com as listas de itens carregadas.
            const inventory = [{ key: 'longsword', item: (await lab.find('items/weapons', 'Longsword')).id, qty: 1, acquired: 'given' }]
            const die = async (choices) => {
                const one = await magus(lab, 2, 11, choices, { inventory })
                return [one.compiled.equipment.strikes.find((s) => s.key === 'fist').die, one.sheet.build.covil.unarmed[0].die]
            }
            lab.assert.deepEqual(await die({}), ['d4', 'd4'])
            lab.assert.deepEqual(await die({ 'ancestry-feat-1': feat(4513) }), ['d4', 'd4'], 'Iron Fists')
            for (const n of [9044, 6364, 7020]) lab.assert.deepEqual(await die({ 'class-feat-2': feat(n) }), ['d6', 'd6'], `feat-${n}`)
        },
    },
    {
        name: 'Standby Spell e Arcane Shroud avisam da escolha de magias',
        source: 'Impossible Magic pp. 22 e 24',
        async run(lab) {
            const { compiled } = await magus(lab, 14, 11, { 'class-feat-8': feat(9070), 'class-feat-14': feat(9083) })
            const note = (slot) => compiled.warnings.filter((w) => w.ref === slot).map((w) => w.message).join()
            lab.assert.match(note('class-feat-8'), /Standby Spell.*pg\. 22/)
            lab.assert.match(note('class-feat-14'), /Arcane Shroud.*False Vitality.*pg\. 24/)
        },
    },
    {
        name: 'Uncanny Awareness entra nos sentidos',
        source: 'Ancestry Guide pg. 93 ("motion sense as an imprecise sense out to 30 feet")',
        async run(lab) {
            const fleshwarp = (await lab.find('core/ancestries', 'Fleshwarp')).id
            const blank = await lab.blank('Magus', 5)
            const { compiled, sheet } = await lab.choose({ ...blank, origin: { ...blank.origin, ancestry: fleshwarp, heritage: undefined } }, { ...study(11), 'ancestry-feat-5': feat(2524) })
            lab.assert.ok(compiled.senses.includes('Motion Sense 30 ft') && sheet.build.specials.includes('Motion Sense 30 ft'), compiled.senses.join())
        },
    },
    {
        name: 'Dedicações de Wizard e de Psychic no Magus: truques, espaços e foco',
        source: 'Player Core pg. 223 (Wizard); Dark Archive (Remastered) pg. 48 (Psychic)',
        async run(lab) {
            const casters = ({ compiled }) => Object.fromEntries(compiled.casters.map((c) => [c.name, [c.tradition, c.type, c.attribute, c.perDay.slice(0, 5)]]))
            const wizard = await magus(lab, 11, 13, { ...BOOSTS, 'class-feat-2': feat(5106), 'class-feat-4': feat(5109) })
            const psychic = await magus(lab, 7, 11, { ...BOOSTS, 'class-feat-2': feat(8391), 'class-feat-2/choice:consciousMind': { id: 'conscious-mind:conscious-mind-11' }, 'class-feat-4': feat(8393) })
            lab.assert.deepEqual(casters(wizard), { Magus: ['arcane', 'prepared', 'int', [5, 2, 2, 2, 2]], 'Archetype Wizard': ['arcane', 'prepared', 'int', [2, 1, 1, 1, 0]] })
            lab.assert.deepEqual(casters(psychic), { Magus: ['arcane', 'prepared', 'int', [5, 2, 2, 2, 1]], 'Archetype Psychic': ['occult', 'spontaneous', 'int', [0, 1, 1, 0, 0]] })
            for (const [one, ids] of [[wizard, [5106, 5109]], [psychic, [8391, 8393]]]) lab.assert.deepEqual(ids.map((n) => prereq(one, n)), ['ok', 'ok'])
            // O psi cantrip é um dos dois padrão da mente consciente e não dá ponto de foco.
            const cantrip = psychic.compiled.focus.choices.find((c) => c.key.includes('8391'))
            lab.assert.deepEqual([cantrip?.options.length, psychic.compiled.focus.points], [2, 1])
        },
    },
]
