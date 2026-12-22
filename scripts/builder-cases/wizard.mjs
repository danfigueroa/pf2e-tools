// Casos de regressão do Wizard no Criador (ver `check-builder-cases.mjs`).
const school = (n) => ({ id: `arcane-school:arcane-school-${n}` })
const thesis = (n) => ({ id: `arcane-thesis:arcane-thesis-${n}` })
const feat = (n) => ({ id: `feat:feat-${n}` })
const spell = (n) => `spell:spell-${n}`
const RUNELORD = 'archetype:archetype-303'
const WAR_MAGE = 'archetype:archetype-331'
const option = (name) => ({ value: `Compendium.pf2e.classfeatures.Item.${name}` })
const base = { 'class-choice:arcane-school': school(16), 'class-choice:arcane-thesis': thesis(9) }
const wizard = async (lab, level, choices, extra = {}) => lab.choose(await lab.blank('Wizard', level, extra), choices)
const noted = (compiled, name) => compiled.warnings.some((w) => w.code === 'UNSUPPORTED_EFFECT' && w.message.startsWith(`${name}:`))

export const plan = { subclass: { 'arcane-school': 'School of Mentalism', 'arcane-thesis': 'Improved Familiar Attunement' } }

export default [
    {
        name: 'School of Rooted Wisdom: o ramo soma as magias dele ao currículo',
        source: 'Rival Academies pg. 68 (Branch Curriculums)',
        async run(lab) {
            const pick = (choices) => wizard(lab, 17, { ...base, 'class-choice:arcane-school': school(24), ...choices })
            const key = 'awarded:arcane-school-24/choice:branch'
            const { compiled: before } = await pick({})
            const ask = before.featChildren.find((c) => c.key === key)
            lab.assert.deepEqual(ask?.options.map((o) => o.label), ['Cascade Bearers', 'Emerald Boughs', 'Rain-Scribes', 'Tempest-Sun Mages', 'Uzunjati'])
            const { compiled, sheet } = await pick({ [key]: option('Uzunjati') })
            const { known, perDay, restricted } = compiled.casters[0]
            lab.assert.deepEqual(known.curriculum.optionsByRank[1], [spell(1439), spell(1603), spell(1740)])
            // O tronco não tem magia de 9º: sem o ramo, a vaga do rank 9 ficaria sem opção para aprender.
            lab.assert.deepEqual(known.curriculum.optionsByRank[9], [spell(1629)])
            lab.assert.deepEqual([perDay[9], restricted.perDay[9]], [3, 1])
            lab.assert.ok(sheet.build.specials.includes('Magaambya Branch: Uzunjati'), 'o ramo não chegou à ficha')
        },
    },
    {
        name: 'Runelord: o pecado dá o currículo e a magia de foco inicial; Personal Runewell só no 8º',
        source: 'Rival Academies pg. 114 (Sin Curriculums)',
        async run(lab) {
            const sins = { Envy: 'Cutting Eye', Gluttony: 'All-Encompassing Hunger', Greed: 'Precious Gleam', Lust: "Heart's Hook", Pride: 'Crescent Scepter', Sloth: 'Reclined Apport', Wrath: 'Vengeful Glare' }
            const pick = (level, sin) => wizard(lab, level, { 'class-archetype': { id: RUNELORD }, ...(sin ? { 'awarded:arcane-school-25/choice:sin': option(sin) } : {}) })
            const focus = ({ compiled }) => compiled.focus.spells.map((s) => s.name).sort()
            lab.assert.deepEqual(focus(await pick(1)), [], 'sem pecado não há magia de foco')
            for (const [sin, initial] of Object.entries(sins)) {
                const one = await pick(1, sin)
                lab.assert.deepEqual(focus(one), [initial])
                // Quatro magias de 1º da escola mais duas do pecado.
                lab.assert.equal(new Set(one.compiled.casters[0].known.curriculum.optionsByRank[1]).size, 6, sin)
            }
            const eight = await pick(8, 'Pride')
            lab.assert.deepEqual(focus(eight), ['Crescent Scepter', 'Personal Runewell'])
            lab.assert.equal(eight.compiled.focus.points, 2)
            lab.assert.ok(eight.sheet.build.specials.includes('Runelord Sin: Pride'), 'o pecado não chegou à ficha')
        },
    },
    {
        name: 'Magia do currículo fora da lista arcana se prepara sem aviso de tradição',
        source: 'Rival Academies pg. 114 ("You still cast these spells as arcane spells")',
        async run(lab) {
            const id = spell(1996) // Ghoulish Cravings, do currículo de Gluttony
            const choices = { 'class-archetype': { id: RUNELORD }, 'awarded:arcane-school-25/choice:sin': option('Gluttony') }
            const spellcasting = { class: { spellbook: [id], prepared: { 2: [id] } } }
            const own = (await wizard(lab, 3, choices, { spellcasting })).compiled
            const other = (await wizard(lab, 3, base, { spellcasting })).compiled
            lab.assert.ok(!own.warnings.some((w) => w.code === 'SPELL_TRADITION'), 'avisou a magia do próprio currículo')
            lab.assert.ok(other.warnings.some((w) => w.code === 'SPELL_TRADITION'), 'outra escola deveria avisar')
        },
    },
    {
        name: 'War Mage e Runelord não pedem tese arcana nem aplicam a já escolhida',
        source: 'Battlecry! pg. 68; Rival Academies pg. 114',
        async run(lab) {
            for (const id of [WAR_MAGE, RUNELORD]) {
                const { compiled } = await wizard(lab, 2, { 'class-archetype': { id }, 'class-choice:arcane-thesis': thesis(7) })
                lab.assert.ok(!compiled.classChoices.some((c) => c.type === 'arcane-thesis'), 'pediu a tese')
                lab.assert.ok(!compiled.taken.some((t) => t.entry.type === 'arcane-thesis'), 'aplicou a tese guardada')
                lab.assert.equal(compiled.companionRequirements.length, 0, 'a tese guardada deu o familiar')
                lab.assert.ok(!compiled.warnings.some((w) => w.code === 'ORPHAN_CHOICE'), 'a tese guardada virou órfã')
            }
        },
    },
    {
        name: 'War Mage não tem vínculo arcano: Linked Focus reprova; o mago comum passa',
        source: 'Battlecry! pg. 68; Player Core pg. 202 (Linked Focus)',
        async run(lab) {
            const result = async (choices) => (await wizard(lab, 4, { ...choices, 'class-feat-4': feat(5030) })).compiled.taken.find((t) => t.slot === 'class-feat-4')?.prereq.result
            lab.assert.equal(await result({ 'class-archetype': { id: WAR_MAGE } }), 'fail')
            lab.assert.equal(await result(base), 'ok')
        },
    },
    {
        name: "Cantrip Expansion soma dois truques e Archwizard's Might, um espaço de 10º",
        source: 'Player Core pp. 101 e 205',
        async run(lab) {
            const slots = async (level) => (await wizard(lab, level, { ...base, 'class-feat-2': feat(4580), 'class-feat-20': feat(5053) })).compiled.casters[0].perDay
            const [one, nineteen, twenty] = [await slots(1), await slots(19), await slots(20)]
            // 5 da tabela + 1 do currículo; o talento só vale no nível dele.
            lab.assert.deepEqual([one[0], nineteen[0], nineteen[10], twenty[0], twenty[10]], [6, 8, 1, 8, 2])
            // Vale para as outras classes: no espontâneo, o truque entra no repertório.
            const sorcerer = (await lab.choose(await lab.blank('Sorcerer', 20), { 'class-feat-2': feat(4580), 'class-feat-20': feat(6125) })).compiled.casters[0]
            lab.assert.deepEqual([sorcerer.known.perRank[0], sorcerer.perDay[10]], [7, 2])
        },
    },
    {
        name: 'Spell Mastery aparece uma vez no seletor',
        source: 'Player Core pg. 205 (reimpressão de Broken Promises pg. 76)',
        async run({ assert, list, pickerEditions }) {
            const names = pickerEditions(await list('feats/class/wizard'), null).map((e) => e.name)
            assert.deepEqual(names.filter((n, i) => names.indexOf(n) !== i), [])
        },
    },
    {
        name: 'Tese ou escola que muda as magias do dia avisa o que não entra na conta',
        source: 'Player Core pg. 195; Core Rulebook pp. 207–210',
        async run(lab) {
            const at = async (level, choices) => (await wizard(lab, level, { ...base, ...choices })).compiled
            lab.assert.ok(noted(await at(1, { 'class-choice:arcane-thesis': thesis(8) }), 'Spell Blending'))
            lab.assert.ok(noted(await at(1, { 'class-choice:arcane-thesis': thesis(10) }), 'Staff Nexus'))
            lab.assert.ok(!noted(await at(3, { 'class-choice:arcane-thesis': thesis(6) }), 'Experimental Spellshaping'))
            lab.assert.ok(noted(await at(4, { 'class-choice:arcane-thesis': thesis(6) }), 'Experimental Spellshaping'))
            lab.assert.ok(noted(await at(1, { 'class-choice:arcane-school': school(1) }), 'Abjuration'))
            lab.assert.ok(noted(await at(20, { 'class-feat-20': feat(5055) }), 'Spell Mastery'))
        },
    },
    {
        name: 'Improved Familiar Attunement: uma habilidade extra, mais uma no 6º, 12º e 18º, sobre quatro com Enhanced Familiar',
        source: 'Player Core pp. 129 e 195',
        async run(lab) {
            const abilities = async (level, choices = {}) => (await wizard(lab, level, { ...base, 'class-choice:arcane-thesis': thesis(7), ...choices })).compiled
            for (const [level, want] of [[1, 3], [5, 3], [6, 4], [12, 5], [18, 6]]) lab.assert.equal((await abilities(level)).companionRequirements[0].abilities, want, `nível ${level}`)
            const enhanced = await abilities(6, { 'class-feat-2': feat(4717) })
            lab.assert.equal(enhanced.companionRequirements[0].abilities, 6)
            lab.assert.equal(enhanced.companionRequirements.length, 1, 'a tese dá um familiar só')
            lab.assert.ok(!enhanced.warnings.some((w) => w.message.startsWith('Improved Familiar Attunement')), 'avisou como não somada uma habilidade que soma')
        },
    },
    {
        name: 'Unified Magical Theory: talento de 1º a mais, uma magia a mais no grimório e nenhuma vaga de currículo',
        source: 'Player Core pg. 200',
        async run(lab) {
            const { compiled } = await wizard(lab, 1, { ...base, 'class-choice:arcane-school': school(21) })
            const caster = compiled.casters[0]
            lab.assert.deepEqual([caster.perDay[0], caster.perDay[1], caster.known.spells, caster.restricted, caster.known.curriculum], [5, 2, 6, undefined, undefined])
            lab.assert.deepEqual(compiled.featChildren.find((c) => c.key === 'awarded:arcane-school-21/choice:feat')?.filter, { traits: ['wizard'], maxLevel: 1 })
            lab.assert.deepEqual(compiled.focus.spells.map((s) => s.name), ['Hand of the Apprentice'])
            lab.assert.doesNotMatch(caster.known.note, /Mais as magias do currículo|Plus your school/)
        },
    },
    {
        name: 'Toda escola do Remaster: vagas, currículo por rank, magia inicial no 1º e avançada com Advanced School Spell',
        source: 'Player Core pp. 192–200 e 203',
        async run(lab) {
            const schools = lab.pickerEditions((await lab.list('core/class-features')).filter((e) => e.type === 'arcane-school' && e.remaster && e.curriculum), null)
            lab.assert.ok(schools.length >= 18, `só ${schools.length} escolas com currículo`)
            for (const s of schools.filter((e) => e.id !== school(25).id)) {
                const { compiled } = await wizard(lab, 19, { ...base, 'class-choice:arcane-school': { id: s.id }, 'class-feat-8': feat(5036) })
                const { perDay, known } = compiled.casters[0]
                lab.assert.deepEqual(perDay, [6, 4, 4, 4, 4, 4, 4, 4, 4, 4, 1], s.name)
                lab.assert.deepEqual(known.curriculum.learnByRank, { 1: 2, 2: 1, 3: 1, 4: 1, 5: 1, 6: 1, 7: 1, 8: 1, 9: 1 }, s.name)
                lab.assert.equal(compiled.focus.granted.length, 2, `${s.name}: inicial e avançada`)
            }
        },
    },
    {
        name: 'Proficiências e grimório por nível',
        source: 'Player Core pp. 192–197',
        async run(lab) {
            const rows = { 1: [1, 1, 1, 2, 1, 1, 1, 5], 5: [1, 1, 2, 2, 1, 1, 1, 13], 7: [1, 1, 2, 2, 2, 1, 1, 17], 9: [1, 2, 2, 2, 2, 1, 1, 21],
                11: [2, 2, 2, 2, 2, 2, 1, 25], 13: [2, 2, 2, 2, 2, 2, 2, 29], 15: [2, 2, 2, 2, 3, 2, 2, 33], 17: [2, 2, 2, 3, 3, 2, 2, 37], 19: [2, 2, 2, 3, 4, 2, 2, 41] }
            for (const [level, want] of Object.entries(rows)) {
                const { proficiency: p, casters } = (await wizard(lab, Number(level), base)).compiled
                lab.assert.deepEqual([p.perception, p.fortitude, p.reflex, p.will, p.spell, p.attacks.simple, p.defenses.unarmored, casters[0].known.spells], want, `nível ${level}`)
            }
        },
    },
]
