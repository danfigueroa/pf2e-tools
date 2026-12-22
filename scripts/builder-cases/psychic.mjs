// Casos de regressão do Psychic no Criador (ver `check-builder-cases.mjs`).
const mind = (n) => ({ id: `conscious-mind:conscious-mind-${n}` })
const sub = (n) => ({ id: `subconscious-mind:subconscious-mind-${n}` })
const feat = (n) => ({ id: `feat:feat-${n}` })
const spell = (n) => ({ id: `spell:spell-${n}` })
/** Psychic com a mente consciente 7–12 e a subconsciente 5–8 (Dark Archive Remastered). */
const psychic = async (lab, level, choices = {}, { conscious = 9, subconscious = 8, extra = {} } = {}) =>
    lab.choose(await lab.blank('Psychic', level, extra), { 'class-choice:conscious-mind': mind(conscious), 'class-choice:subconscious-mind': sub(subconscious), ...choices })
const CHA = { 'boosts-ancestry': { boosts: ['cha', 'dex'] }, 'boosts-1': { boosts: ['cha', 'dex', 'con', 'wis'] } }
/** Outra classe com a Psychic Dedication, a Oscillating Wave e o Frostbite. */
const dedicated = async (lab, className, level, choices = {}, extra = {}) =>
    lab.choose(await lab.blank(className, level, extra), { ...CHA, 'class-feat-2': feat(8391), 'class-feat-2/choice:consciousMind': mind(9), 'focus-choice:feat-8391': spell(1539), ...choices })
const cantrips = ({ compiled }) => compiled.focus.cantrips.map((s) => s.name).sort()
const options = ({ compiled }, key) => compiled.focus.choices.find((c) => c.key === key)?.options ?? []
const armed = async (lab, name) => ({ inventory: [{ key: 'weapon', item: (await lab.find('items/weapons', name)).id, qty: 1, acquired: 'given' }] })

export const plan = { subclass: { 'conscious-mind': 'The Oscillating Wave', 'subconscious-mind': 'Wandering Reverie' }, attrs: ['cha'] }

export default [
    {
        name: 'A mente subconsciente fixa o atributo-chave, e com ele a CD de magia',
        source: 'Dark Archive (Remastered) pp. 9 e 15–16 (Subconscious Mind)',
        async run(lab) {
            // Emotional Acceptance, Gathered Lore, Precise Discipline e Wandering Reverie, no Remaster e no legado.
            const table = { 5: 'cha', 6: 'int', 7: 'int', 8: 'cha', 1: 'cha', 2: 'int', 3: 'int', 4: 'cha' }
            for (const [n, key] of Object.entries(table)) for (const saved of ['int', 'cha']) {
                const cls = (await lab.blank('Psychic')).class
                const { compiled } = await psychic(lab, 1, {}, { subconscious: n, extra: { class: { ...cls, keyAttribute: saved } } })
                lab.assert.deepEqual([compiled.keyAttribute, compiled.casters[0].attribute, compiled.boostGroups.find((g) => g.key === 'class-key').options], [key, key, [key]], `subconscious-mind-${n}, salvo ${saved}`)
            }
        },
    },
    {
        name: 'Cada mente consciente dá os psi cantrips dela no nível certo e uma magia por rank, fora da conta do repertório',
        source: 'Dark Archive (Remastered) pp. 9 e 16–23 (Conscious Mind)',
        async run(lab) {
            const table = {
                7: ['Telekinetic Hand', 'Telekinetic Projectile', 'Telekinetic Rend', 'Vector Screen', 'Dancing Blade'],
                8: ['Detect Magic', 'Guidance', 'Glimpse Weakness', 'Omnidirectional Scan', 'Foresee the Path'],
                9: ['Frostbite', 'Ignition', 'Thermal Stasis', 'Entropic Wheel', 'Redistribute Potential'],
                10: ['Daze', 'Message', 'Forbidden Thought', 'Shatter Mind', 'Contagious Idea'],
                11: ['Figment', 'Shield', 'Imaginary Weapon', 'Astral Rain', 'Hologram Cage'],
                12: ['Phase Bolt', 'Warp Step', 'Distortion Lens', 'Ghostly Shift', 'Tesseract Tunnel'],
            }
            for (const [n, names] of Object.entries(table)) {
                for (const [level, count] of [[1, 3], [5, 3], [6, 4], [9, 4], [10, 5]]) {
                    const one = await psychic(lab, level, {}, { conscious: n })
                    lab.assert.deepEqual(cantrips(one), names.slice(0, count).sort(), `conscious-mind-${n}, nível ${level}`)
                }
                const [caster] = (await psychic(lab, 9, {}, { conscious: n })).compiled.casters
                lab.assert.deepEqual(caster.granted.map((g) => g.rank).filter((r, i, all) => all.indexOf(r) === i), [1, 2, 3, 4, 5], `conscious-mind-${n}`)
                lab.assert.deepEqual([caster.perDay, caster.known.perRank], [[3, 2, 2, 2, 2, 1, 0, 0, 0, 0, 0], [3, 2, 2, 2, 2, 1, 0, 0, 0, 0, 0]])
                // Ficha com a mente do Dark Archive original: vale como a que a substitui.
                lab.assert.deepEqual(cantrips(await psychic(lab, 10, {}, { conscious: n - 6 })), [...names].sort(), `conscious-mind-${n - 6}`)
            }
        },
    },
    {
        name: 'A reserva começa com 2 pontos e vai a 3 no 5º nível (Clarity of Focus)',
        source: 'Dark Archive (Remastered) pg. 9 (Psi Cantrips and Amps, Clarity of Focus)',
        async run(lab) {
            for (const [level, points] of [[1, 2], [4, 2], [5, 3], [20, 3]]) {
                const { compiled, sheet } = await psychic(lab, level)
                lab.assert.deepEqual([compiled.focus.points, sheet.build.focusPoints], [points, points], `nível ${level}`)
            }
        },
    },
    {
        name: 'A especialização em armas entra no dano: Psychic no 13º; a maior no 15º do Barbarian, Gunslinger, Inventor, Investigator e Monk',
        source: 'Dark Archive (Remastered) pg. 9; Player Core 2 pp. 70, 100 e 114; Guns & Gears (Remastered) pp. 15 e 105',
        async run(lab) {
            const bonus = async (name, level) => {
                const extra = await armed(lab, 'Dagger')
                const at = async (n) => (await lab.compile(await lab.blank(name, n, extra))).compiled.equipment.strikes.find((s) => /dagger/i.test(s.name)).damageBonus
                return await at(level) - await at(level - 1)
            }
            lab.assert.equal(await bonus('Psychic', 13), 2)
            for (const name of ['Barbarian', 'Gunslinger', 'Inventor', 'Investigator', 'Monk']) lab.assert.ok(await bonus(name, 15) >= 3, name)
        },
    },
    {
        name: 'Psyche action de uma mente subconsciente só vale para quem a tem',
        source: 'Dark Archive (Remastered) pg. 27 (Dream Guise, Emotional Surge, Impose Order, Scour the Library)',
        async run(lab) {
            const owners = { 8332: 8, 8333: 5, 8334: 7, 8335: 6 }
            for (const [id, owner] of Object.entries(owners)) for (const n of [5, 6, 7, 8]) {
                const { compiled } = await psychic(lab, 10, { 'class-feat-10': feat(id) }, { subconscious: n })
                lab.assert.equal(compiled.taken.find((t) => t.slot === 'class-feat-10').prereq.result, n === owner ? 'ok' : 'fail', `feat-${id}, subconscious-mind-${n}`)
            }
        },
    },
    {
        name: 'Parallel Breakthrough oferece o truque único e os dois comuns das outras mentes, nunca os da própria',
        source: 'Dark Archive (Remastered) pg. 25 (Parallel Breakthrough)',
        async run(lab) {
            const key = 'focus-choice:feat-8323'
            const own = await psychic(lab, 6, { 'class-feat-6': feat(8323) })
            const ids = options(own, key)
            lab.assert.equal(new Set(ids).size, 15)
            // Shield e Imaginary Weapon (Tangible Dream) sim; Frostbite, Ignition e Thermal Stasis (a própria) não.
            lab.assert.deepEqual([1671, 2559, 1539, 1565, 2553].map((n) => ids.includes(`spell:spell-${n}`)), [true, true, false, false, false])
            const chosen = await psychic(lab, 6, { 'class-feat-6': feat(8323), [key]: spell(1671) })
            lab.assert.ok(chosen.sheet.build.focus.occult.cha.focusCantrips.includes('Shield'))
            // Pelo arquétipo, a "própria" é a mente da dedicação.
            const other = options(await dedicated(lab, 'Fighter', 12, { 'class-feat-4': feat(8392), 'class-feat-12': feat(8394), 'class-feat-12/choice:advancedFeat': feat(8323) }), key)
            lab.assert.deepEqual([other.length, other.includes('spell:spell-2553')], [15, false])
        },
    },
    {
        name: 'Talento que muda a ficha: Thoughtsense, Constant Levitation, Conscious Spell Specialization, Mental Buffer e Become Thought',
        source: 'Dark Archive (Remastered) pp. 24 e 27–29; Player Core pg. 332 (Fly)',
        async run(lab) {
            const take = async (level, id) => (await psychic(lab, level, { [`class-feat-${level}`]: feat(id) })).compiled
            lab.assert.ok((await take(8, 8330)).senses.includes('Thoughtsense 30 ft'))
            const flying = await take(16, 8343)
            lab.assert.equal(flying.speeds.fly, flying.stats.speed.total)
            lab.assert.deepEqual((await take(10, 8312)).resistances, ['mental 5'])
            const thought = await take(20, 8348)
            lab.assert.deepEqual([thought.resistances, thought.weaknesses], [['physical 10'], ['mental 5']])
            for (const [level, ranks] of [[14, 4], [18, 5]]) {
                const plain = (await psychic(lab, level)).compiled.casters[0], more = await take(level, 8340), caster = more.casters[0]
                lab.assert.deepEqual(caster.perDay.map((n, r) => n - plain.perDay[r]), plain.perDay.map((_, r) => (r >= 1 && r <= ranks ? 1 : 0)), `nível ${level}`)
                lab.assert.deepEqual(caster.known.perRank, plain.known.perRank)
                lab.assert.ok(more.warnings.some((w) => w.code === 'UNSUPPORTED_EFFECT' && w.message.startsWith('Conscious Spell Specialization:')))
            }
        },
    },
    {
        name: 'Psychic Dedication numa classe que não conjura: um truque padrão, o amp só com a Psi Development, e tudo chega à ficha',
        source: 'Dark Archive (Remastered) pg. 48 (Psychic Dedication, Psi Development)',
        async run(lab) {
            const start = await dedicated(lab, 'Fighter', 2)
            lab.assert.deepEqual([start.compiled.skills.rank.occultism, cantrips(start), start.compiled.focus.points], [1, ['Frostbite'], 0])
            lab.assert.deepEqual(options(start, 'focus-choice:feat-8391'), ['spell:spell-1539', 'spell:spell-1565'])
            lab.assert.equal(start.compiled.casters[0].attribute, 'cha')
            lab.assert.deepEqual(start.sheet.build.focus.occult.cha.focusCantrips, ['Frostbite'])
            const more = await dedicated(lab, 'Fighter', 6, { 'class-feat-6': feat(8395), 'focus-choice:feat-8395': spell(2553) })
            lab.assert.deepEqual([options(more, 'focus-choice:feat-8395'), cantrips(more), more.compiled.focus.points], [['spell:spell-1565', 'spell:spell-2553'], ['Frostbite', 'Thermal Stasis'], 1])
        },
    },
    {
        name: 'Basic Psychic Spellcasting aceita as magias da mente consciente; Cantrip Expansion pela Basic Thoughtform dá dois truques',
        source: 'Dark Archive (Remastered) pg. 48 (Basic Psychic Spellcasting, Basic Thoughtform); Player Core pg. 101 (Cantrip Expansion)',
        async run(lab) {
            const known = (n) => ({ spellcasting: { 'archetype:psychic': { repertoire: { 3: [`spell:spell-${n}`] } } } })
            const cast = async (n) => (await dedicated(lab, 'Fighter', 8, { 'class-feat-4': feat(8393) }, known(n))).compiled
            const warned = (c) => c.warnings.some((w) => w.code === 'SPELL_TRADITION')
            // Fireball é da Oscillating Wave; Lightning Bolt não é dela nem da lista oculta.
            const bolt = (await lab.find('spells/arcane', 'Lightning Bolt')).id.split('-').pop()
            lab.assert.deepEqual([warned(await cast(1530)), warned(await cast(bolt))], [false, true])
            for (const [name, count] of [['Fighter', 2], ['Wizard', 0]]) {
                const { compiled } = await dedicated(lab, name, 4, { 'class-feat-4': feat(8392), 'class-feat-4/choice:basicThoughtform': feat(4580) })
                const caster = compiled.casters.find((c) => c.key === 'archetype:psychic')
                lab.assert.deepEqual([caster.perDay[0], caster.known.perRank[0]], [count, count], name)
            }
        },
    },
]
