// Casos de regressão do Investigator no Criador (ver `check-builder-cases.mjs`).
import { list, pickerEditions } from '../builder-lab.mjs'

export const plan = {}

const METHODOLOGY = 'class-choice:methodology'
const SCIENCES = 'methodology:methodology-5', EMPIRICISM = 'methodology:methodology-6', FORENSIC = 'methodology:methodology-7', INTERROGATION = 'methodology:methodology-8'
const INVESTIGATOR = 'feats/class/investigator', DEDICATION = 'feats/archetype/investigator', INVENTOR = 'feats/archetype/inventor', PALATINE = 'feats/archetype/palatine-detective'
const warned = (compiled, code) => compiled.warnings.filter((w) => w.code === code).map((w) => w.message)
const names = (compiled) => compiled.taken.map((t) => t.entry.name)
const slot = (compiled, key) => compiled.skillSlots.find((s) => s.key === key)
const failed = (compiled, name) => compiled.taken.find((t) => t.entry.name === name).prereq.result

/** Escolhas do plano: `[lista, nome]` vira o id do catálogo; o resto entra como está. */
async function picks({ find }, plan) {
    const out = {}
    for (const [key, v] of Object.entries(plan)) out[key] = Array.isArray(v) ? { id: (await find(...v)).id } : v
    return out
}
/** Investigator cru no nível, com a metodologia e as escolhas. */
async function investigator(lab, level, plan = {}, { methodology = EMPIRICISM, ...extra } = {}) {
    return lab.choose(await lab.blank('Investigator', level, extra), { [METHODOLOGY]: { id: methodology }, ...(await picks(lab, plan)) })
}
/** Quem entra pelo arquétipo: a classe sobe sozinha (com INT +2 ou mais) e recebe as escolhas. */
async function dedicated(lab, cls, level, plan) {
    const { state } = await lab.hero(cls, level, { attrs: ['int'] })
    return lab.choose(state, await picks(lab, plan))
}

export default [
    {
        name: 'As quatro metodologias treinam a perícia e dão os talentos delas; perícia repetida vira treino livre',
        source: 'Player Core 2 pp. 103–104 (Methodologies); Player Core pg. 225 (Skills)',
        async run(lab) {
            const { assert } = lab
            const options = pickerEditions(await list('core/class-features'), null).filter((e) => e.type === 'methodology')
            assert.deepEqual(options.map((e) => e.name).sort(), ['Alchemical Sciences', 'Empiricism', 'Esoterica', 'Forensic Medicine', 'Interrogation'])
            for (const [methodology, skill, feats] of [[SCIENCES, 'crafting', ['Alchemical Crafting']], [FORENSIC, 'medicine', ['Forensic Acumen', 'Battle Medicine']], [INTERROGATION, 'diplomacy', ['No Cause for Alarm']]]) {
                const { compiled } = await investigator(lab, 1, {}, { methodology })
                assert.equal(compiled.skills.rank[skill], 1, `${methodology}: ${skill}`)
                assert.deepEqual(feats.filter((f) => !names(compiled).includes(f)), [], methodology)
            }
            const free = async (background) => {
                const base = await lab.blank('Investigator', 1)
                return slot((await investigator(lab, 1, {}, { methodology: FORENSIC, origin: { ...base.origin, background: (await lab.find('core/backgrounds', background)).id } })).compiled, 'skills-1').count
            }
            assert.equal(await free('Field Medic') - await free('Farmhand'), 1)
        },
    },
    {
        name: 'Empiricism pede uma perícia de Inteligência à escolha, Lore incluído, e recusa as outras',
        source: 'Player Core 2 pg. 104 (Empiricism)',
        async run(lab) {
            const { assert } = lab
            const open = (await investigator(lab, 1)).compiled
            assert.deepEqual(slot(open, 'skills-empiricism').options, ['skill:arcana', 'skill:crafting', 'skill:occultism', 'skill:society'])
            assert.ok(open.pending.some((p) => p.key === 'skills-empiricism'))
            assert.ok(names(open).includes("That's Odd"))
            const pick = async (skill) => (await investigator(lab, 1, { 'skills-empiricism': { skills: [skill] } })).compiled
            assert.equal((await pick('skill:arcana')).skills.rank.arcana, 1)
            assert.ok((await pick('lore:heraldry')).skills.lores.some((l) => l.key === 'lore:heraldry' && l.rank === 1))
            assert.equal((await pick('skill:athletics')).skills.rank.arcana, 0)
            assert.ok((await pick('skill:nature')).pending.some((p) => p.key === 'skills-empiricism'))
            assert.equal(slot((await investigator(lab, 1, {}, { methodology: SCIENCES })).compiled, 'skills-empiricism'), undefined)
        },
    },
    {
        name: 'Aumento e talento de perícia em todo nível do 2º ao 20º, e Skillful Lessons só aceita INT, SAB ou CAR nos ímpares',
        source: 'Player Core 2 pg. 100 (Skill Feats, Skillful Lessons, Skill Increases)',
        async run(lab) {
            const { assert } = lab
            const { compiled } = await investigator(lab, 20)
            const levels = Array.from({ length: 19 }, (_, i) => i + 2)
            assert.deepEqual(compiled.skillSlots.filter((s) => s.kind === 'increase').map((s) => s.level).sort((a, b) => a - b), levels)
            assert.deepEqual(compiled.featSlots.filter((s) => s.kind === 'skill').map((s) => s.level).sort((a, b) => a - b), levels)
            const wrong = async (key, name) => warned((await investigator(lab, 7, { [key]: ['feats/skill', name] })).compiled, 'WRONG_SLOT').length
            assert.deepEqual([await wrong('skill-feat-7', 'Kip Up'), await wrong('skill-feat-3', 'Titan Wrestler'), await wrong('skill-feat-6', 'Titan Wrestler')], [1, 1, 0])
            assert.deepEqual([await wrong('skill-feat-3', 'Arcane Sense'), await wrong('skill-feat-3', 'Additional Lore'), await wrong('skill-feat-3', 'Battle Medicine')], [0, 0, 0])
        },
    },
    {
        name: 'Percepção, salvaguardas, CD de classe, ataques e defesas do 1º ao 20º, e a ficha com Devise a Stratagem e Strategic Strike',
        source: 'Player Core 2 pp. 99–102 (Investigator, Class Features)',
        async run(lab) {
            const { assert } = lab
            const at = async (level) => {
                const { compiled: { proficiency: p } } = await investigator(lab, level)
                return [p.perception, p.fortitude, p.reflex, p.will, p.classDC, p.attacks.martial, p.defenses.light]
            }
            const table = { 1: [2, 1, 2, 2, 1, 1, 1], 5: [2, 1, 2, 2, 1, 2, 1], 7: [3, 1, 2, 2, 1, 2, 1], 9: [3, 2, 2, 2, 2, 2, 1], 11: [3, 2, 2, 3, 2, 2, 1],
                13: [4, 2, 2, 3, 2, 3, 2], 15: [4, 2, 3, 3, 2, 3, 2], 17: [4, 2, 3, 4, 2, 3, 2], 19: [4, 2, 3, 4, 3, 3, 3] }
            for (const [level, want] of Object.entries(table)) assert.deepEqual(await at(Number(level)), want, `nível ${level}`)
            const { sheet } = await investigator(lab, 5)
            assert.deepEqual(['On the Case', 'Devise a Stratagem', 'Strategic Strike', 'Keen Recollection', 'Empiricism'].filter((n) => !sheet.build.specials.includes(n)), [])
        },
    },
    {
        name: 'Aba Ações: Quick Tincture, Expeditious Inspection e Pointed Question pela metodologia, e On the Case pela dedicação',
        source: 'Player Core 2 pp. 102–104 (Pursue a Lead, Clue In, Quick Tincture, Expeditious Inspection, Pointed Question) e 178',
        async run(lab) {
            const { assert } = lab
            const { characterActions } = await import('../../src/modules/character-builder/sections/characterActions.ts')
            const catalog = await list('core/actions')
            const actions = ({ state, compiled, index }) => characterActions({ state, compiled, index }, catalog).map((a) => a.entry)
            const own = ['Quick Tincture', 'Expeditious Inspection', 'Pointed Question']
            for (const [methodology, name] of [[SCIENCES, own[0]], [EMPIRICISM, own[1]], [INTERROGATION, own[2]], [FORENSIC, undefined]]) {
                const found = actions({ state: await lab.blank('Investigator'), ...(await investigator(lab, 1, {}, { methodology })) })
                assert.deepEqual(found.map((a) => a.name).filter((n) => own.includes(n)), name ? [name] : [], methodology)
                assert.deepEqual(['Clue In', 'Devise a Stratagem', 'Pursue a Lead'].filter((n) => !found.some((a) => a.name === n && a.source.id === 'source:source-227')), [])
            }
            const fighter = await lab.blank('Fighter', 2)
            const byFeat = actions({ state: fighter, ...(await lab.choose(fighter, await picks(lab, { 'class-feat-2': [DEDICATION, 'Investigator Dedication'] }))) })
            assert.deepEqual(['Clue In', 'Pursue a Lead'].filter((n) => !byFeat.some((a) => a.name === n)), [])
        },
    },
    {
        name: 'Alchemical Sciences cobra as fórmulas do livro e diz os versatile vials do dia, com Alchemical Discoveries',
        source: 'Player Core 2 pp. 103 e 108 (Alchemical Sciences, Alchemical Discoveries); Player Core pg. 252 (Alchemical Crafting)',
        async run(lab) {
            const { assert } = lab
            const read = async (level, plan, extra) => {
                const { compiled } = await investigator(lab, level, plan, { methodology: SCIENCES, ...extra })
                return { int: compiled.attributes.mod.int, book: Number(/\d+/.exec(warned(compiled, 'ALCHEMICAL_FORMULAS')[0] ?? '')?.[0] ?? 0), vials: Number(/\d+/.exec(warned(compiled, 'VERSATILE_VIALS')[0] ?? '')?.[0]) }
            }
            const first = await read(1)
            assert.deepEqual([first.book, first.vials], [6, first.int])
            assert.equal((await read(6)).book, 11)
            // Discoveries no 4º: do 5º em diante, duas por nível; perito em Ofício, um vial a mais.
            const more = await read(6, { 'class-feat-4': [INVESTIGATOR, 'Alchemical Discoveries'], 'skill-increase-3': { skills: ['skill:crafting'] } })
            assert.deepEqual([more.book, more.vials], [13, more.int + 1])
            const { compiled } = await investigator(lab, 6)
            assert.deepEqual([warned(compiled, 'ALCHEMICAL_FORMULAS').length, warned(compiled, 'VERSATILE_VIALS').length], [0, 0])
        },
    },
    {
        name: 'Talento de outra metodologia reprova; Underworld Investigator treina o Lore e Flexible Studies avisa',
        source: 'Player Core 2 pp. 106–108 (Flexible Studies, Underworld Investigator, Lie Detector, Scalpel’s Point)',
        async run(lab) {
            const { assert } = lab
            const check = async (name, methodology) => failed((await investigator(lab, 4, { 'class-feat-4': [INVESTIGATOR, name] }, { methodology })).compiled, name)
            assert.deepEqual([await check("Scalpel's Point", EMPIRICISM), await check("Scalpel's Point", FORENSIC)], ['fail', 'ok'])
            assert.deepEqual([await check('Lie Detector', FORENSIC), await check('Lie Detector', EMPIRICISM), await check('Lie Detector', INTERROGATION)], ['fail', 'ok', 'ok'])
            const { compiled } = await investigator(lab, 2, { 'class-feat-1': [INVESTIGATOR, 'Underworld Investigator'], 'class-feat-2': [INVESTIGATOR, 'Flexible Studies'] })
            assert.equal(compiled.skills.lores.find((l) => l.key === 'lore:underworld')?.rank, 1)
            assert.ok(warned(compiled, 'UNSUPPORTED_EFFECT').some((m) => m.startsWith('Flexible Studies:')))
        },
    },
    {
        name: 'Investigator Dedication: Society e mais uma perícia, On the Case na ficha, e Master Spotter sobe a Percepção a mestre',
        source: 'Player Core 2 pg. 178 (Investigator Dedication, Keen Recollection, Master Spotter)',
        async run(lab) {
            const { assert } = lab
            const plan = { 'class-feat-2': [DEDICATION, 'Investigator Dedication'], 'class-feat-4': [DEDICATION, "Investigator's Stratagem"], 'class-feat-6': [DEDICATION, 'Keen Recollection'], 'class-feat-12': [DEDICATION, 'Master Spotter'] }
            const { compiled, sheet } = await dedicated(lab, 'Wizard', 12, plan)
            assert.ok(compiled.featChildren.some((c) => c.key === 'class-feat-2/choice:skill' && c.kind === 'skill'))
            const skill = Object.entries(compiled.skills.rank).find(([k, r]) => r === 0 && k !== 'society')[0]
            const chosen = (await dedicated(lab, 'Wizard', 12, { ...plan, 'class-feat-2/choice:skill': { value: skill } })).compiled
            assert.deepEqual([chosen.skills.rank.society >= 1, chosen.skills.rank[skill]], [true, 1])
            assert.equal(compiled.proficiency.perception, 3)
            assert.deepEqual(['On the Case', 'Keen Recollection', 'Devise a Stratagem'].map((n) => sheet.build.specials.includes(n)), [true, true, false])
        },
    },
    {
        name: 'Investigator 7 Empiricism com Inventor Dedication e arquétipo livre: Ofício, Inventor, inovação sem modificação e Explode só pelo talento',
        source: 'Guns & Gears (Remastered) pp. 17 e 49 (Inventor Dedication, Explosion, Advanced Breakthrough)',
        async run(lab) {
            const { assert } = lab
            const state = { ...(await lab.hero('Investigator', 7, { subclass: { methodology: 'Empiricism' }, freeArchetype: true })).state }
            const { compiled, sheet } = await lab.choose(state, await picks(lab, { 'archetype-feat-2': [INVENTOR, 'Inventor Dedication'],
                'archetype-feat-2/choice:innovation': { id: 'innovation:innovation-3' }, 'archetype-feat-4': [INVENTOR, 'Explosion'], 'archetype-feat-6': [INVENTOR, 'Brilliant Crafter'] }))
            assert.equal(compiled.skills.rank.crafting, 3)
            assert.deepEqual(['Inventor', 'Weapon', 'Explosion'].filter((n) => !names(compiled).includes(n)), [])
            assert.ok(!compiled.pending.some((p) => /modification/.test(p.key)))
            assert.deepEqual(['Overdrive', 'Explode'].filter((n) => sheet.build.specials.includes(n)), [])
            assert.equal(compiled.proficiency.classDC, 1)
        },
    },
    {
        name: 'Brilliant Crafter sobe o Ofício no 7º e no 15º, e Basic Modification pede a modificação da inovação escolhida',
        source: 'Guns & Gears (Remastered) pg. 49 (Brilliant Crafter, Basic Modification) e pp. 16–18 (Armor, Weapon)',
        async run(lab) {
            const { assert } = lab
            const plan = { 'class-feat-2': [INVENTOR, 'Inventor Dedication'], 'class-feat-2/choice:innovation': { id: 'innovation:innovation-3' }, 'class-feat-4': [INVENTOR, 'Brilliant Crafter'] }
            const crafting = async (level) => (await dedicated(lab, 'Wizard', level, plan)).compiled.skills.rank.crafting
            assert.deepEqual([await crafting(4), await crafting(7), await crafting(15)], [2, 3, 4])
            const key = 'class-feat-8/choice:modification', more = { ...plan, 'class-feat-8': [INVENTOR, 'Basic Modification'] }
            const { compiled } = await dedicated(lab, 'Wizard', 8, more)
            assert.ok(compiled.pending.some((p) => p.key === key))
            assert.ok(compiled.featChildren.find((c) => c.key === key).options.some((o) => o.value === 'modular-head'))
            const { sheet } = await dedicated(lab, 'Wizard', 8, { ...more, [key]: { value: 'modular-head' } })
            assert.ok(sheet.build.specials.includes('Modular Head'))
        },
    },
    {
        name: 'Palatine Detective: os dois truques da Esoterica e as magias do Esoteric Spellcasting, com INT e uma tradição só',
        source: 'Divine Mysteries pp. 288–289 (Esoterica, Esoteric Spellcasting, Greater Esoteric Spellcasting)',
        async run(lab) {
            const { assert } = lab
            const at = async (level, plan = {}) => (await lab.choose(await lab.blank('Investigator', level), await picks(lab, { 'class-archetype': { id: 'archetype:archetype-306' },
                'class-feat-2': [PALATINE, 'Palatine Detective Dedication'], 'class-feat-4': [PALATINE, 'Esoteric Spellcasting'], 'class-feat-12': [PALATINE, 'Greater Esoteric Spellcasting'], ...plan }))).compiled
            const one = await at(1)
            assert.deepEqual(one.innate.map((c) => [c.name, c.tradition, c.attribute, c.rank]), [['Esoterica', 'divine', 'int', 1], ['Esoterica', 'occult', 'int', 1]])
            assert.equal(one.pending.filter((p) => p.key.startsWith('innate:methodology')).length, 2)
            const ranks = async (level, name) => (await at(level)).innate.filter((c) => c.name === name).flatMap((c) => c.choices.map((x) => x.list.rank))
            assert.deepEqual([await ranks(4, 'Esoteric Spellcasting'), await ranks(8, 'Esoteric Spellcasting'), await ranks(14, 'Greater Esoteric Spellcasting')], [[1], [1, 2, 3], [4, 5, 6]])
            const picked = await at(8, { 'innate-tradition:feat:feat-7558:0': { value: 'occult' } })
            assert.deepEqual(picked.innate.filter((c) => c.name === 'Esoteric Spellcasting').map((c) => [c.tradition, c.choices.length]), [['occult', 3]])
            assert.equal(picked.pending.some((p) => p.key.startsWith('innate-tradition:')), false)
        },
    },
]
