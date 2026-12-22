// Casos de regressão do Runesmith no Criador (ver `check-builder-cases.mjs`).
const CLASS = 'feats/class/runesmith'
const ARCHETYPE = 'feats/archetype/runesmith'
const RUNE = 'class-choice:runesmith-rune:'
const id = async (lab, path, name) => ({ id: (await lab.find(path, name)).id })
const rune = (n) => ({ id: `runesmith-rune:runesmith-rune-${n}` })
const prereq = (compiled, slot) => compiled.taken.find((t) => t.slot === slot)?.prereq.result
const noted = (compiled, text) => compiled.warnings.some((w) => w.message.includes(text))
const runes = (compiled) => compiled.classChoices.filter((c) => c.type === 'runesmith-rune' && c.level <= compiled.level)
const maxLevel = (slot) => Math.max(...slot.options.map((o) => o.level ?? 0))

/** INT +2 ou mais, que a dedicação pede. */
const SMART = { 'boosts-ancestry': { boosts: ['int', 'str'] }, 'boosts-1': { boosts: ['int', 'str', 'con', 'dex'] } }
/** Personagem de outra classe com a dedicação no 2º e os talentos do arquétipo (`{ nível: nome }`). */
async function dedicated(lab, cls, level, feats = {}, more = {}) {
    const choices = { ...SMART, 'class-feat-2': await id(lab, ARCHETYPE, 'Runesmith Dedication') }
    for (const [at, name] of Object.entries(feats)) choices[`class-feat-${at}`] = await id(lab, ARCHETYPE, name)
    return lab.choose(await lab.blank(cls, level), { ...choices, ...more })
}

export default [
    {
        name: 'Runic Repertoire: 4 runas no 1º e mais duas no 5º, 9º, 13º e 17º, do nível da vaga para baixo, sem repetir, e na ficha',
        source: 'Impossible Magic pg. 43 (Runic Repertoire)',
        async run(lab) {
            const { assert } = lab
            for (const [level, count] of [[1, 4], [4, 4], [5, 6], [9, 8], [13, 10], [17, 12], [20, 12]]) {
                const slots = runes((await lab.compile(await lab.blank('Runesmith', level))).compiled)
                assert.equal(slots.length, count, `runas no ${level}º`)
                for (const s of slots) assert.ok(maxLevel(s) <= s.level, `${s.key}: runa de ${maxLevel(s)}º na vaga do ${s.level}º`)
            }
            const { compiled, sheet } = await lab.hero('Runesmith', 5)
            const chosen = runes(compiled).map((s) => s.chosen)
            assert.equal(new Set(chosen).size, 6, 'seis runas diferentes')
            for (const s of runes(compiled)) assert.ok(sheet.build.specials.includes(s.options.find((o) => o.id === s.chosen)?.name), `${s.chosen} na ficha`)
        },
    },
    {
        name: 'Expanded Glossary e Living Lexicon abrem as runas a mais, até o 9º nível e de qualquer nível',
        source: 'Impossible Magic pp. 52 (Expanded Glossary) e 53 (Living Lexicon)',
        async run(lab) {
            const { assert } = lab
            const state = await lab.blank('Runesmith', 20)
            const { compiled, sheet } = await lab.choose(state, {
                'class-feat-12': await id(lab, CLASS, 'Expanded Glossary'), 'class-feat-18': await id(lab, CLASS, 'Living Lexicon'),
                [`${RUNE}feat-9204:1`]: rune(25), [`${RUNE}feat-9215:1`]: rune(41),
            })
            const extra = runes(compiled).filter((s) => s.key.includes('feat-'))
            assert.deepEqual(extra.map((s) => [s.key.slice(RUNE.length), s.level, maxLevel(s)]), [['feat-9204:1', 12, 9], ['feat-9204:2', 12, 9], ['feat-9215:1', 18, 17]])
            assert.ok(compiled.pending.some((p) => p.key === `${RUNE}feat-9204:2`), 'a runa que falta fica pendente')
            for (const n of [25, 41]) assert.ok(sheet.build.specials.includes(extra.flatMap((s) => s.options).find((o) => o.id === rune(n).id).name), `runa ${n} na ficha`)
            assert.ok(noted(compiled, 'Living Lexicon: a cada dia'), 'troca diária')
        },
    },
    {
        name: 'Runesmith Dedication em outra classe: duas runas de 1º, as dos talentos do arquétipo, gravação e CD próprias',
        source: 'Impossible Magic pg. 90 (Runesmith Dedication, Expanded Repertoire, Runic Expertise, Greater Expanded Repertoire)',
        async run(lab) {
            const { assert } = lab
            for (const cls of ['Fighter', 'Wizard']) {
                const { compiled, sheet } = await dedicated(lab, cls, 20, { 10: 'Expanded Repertoire', 12: 'Runic Expertise', 18: 'Greater Expanded Repertoire' },
                    { [`${RUNE}feat-9301:1`]: rune(1) })
                assert.deepEqual(runes(compiled).map((s) => [s.level, maxLevel(s)]), [[2, 1], [2, 1], [10, 5], [10, 5], [18, 9], [18, 9]], cls)
                assert.ok(sheet.build.specials.includes('Atryl, Rune of Fire'), `${cls}: runa na ficha`)
            }
            // Ancient Elf dá a dedicação no 1º nível.
            const elf = await lab.blank('Fighter', 1)
            elf.origin = { ...elf.origin, ancestry: (await lab.find('core/ancestries', 'Elf')).id, heritage: (await lab.find('core/heritages', 'Ancient Elf')).id }
            const ancient = (await lab.choose(elf, { 'awarded:heritage-239/choice:ancientElf': await id(lab, ARCHETYPE, 'Runesmith Dedication') })).compiled
            assert.deepEqual(runes(ancient).map((s) => [s.level, maxLevel(s)]), [[1, 1], [1, 1]], 'Ancient Elf')
            // CD 10 + nível + graduação + INT (+3 no Fighter): treinado, e especialista com Runic Expertise.
            const at = async (level, feats) => (await dedicated(lab, 'Fighter', level, feats)).compiled
            const int = (await at(2)).attributes.mod.int
            for (const [level, feats, rank, etched] of [[2, {}, 1, 'uma runa gravada'], [9, {}, 1, 'até 2 runas gravadas'], [12, { 12: 'Runic Expertise' }, 2, 'até 2 runas gravadas'], [17, {}, 1, 'até 3 runas gravadas']]) {
                const compiled = await at(level, feats)
                assert.ok(noted(compiled, `CD de classe de Runesmith ${10 + level + 2 * rank + int}; ${etched}`), `Fighter ${level}`)
            }
        },
    },
    {
        name: 'Runic Optimization soma 2, 3 ou 4 ao dano da arma com runa striking, o dobro no 15º, e nada no ataque desarmado',
        source: 'Impossible Magic pg. 43 (Runic Optimization, Greater Runic Optimization); Player Core pg. 275 (ataque desarmado não é arma)',
        async run(lab) {
            const { assert } = lab
            const sword = (await lab.find('items/weapons', 'Longsword')).id
            const rows = [[6, 1, 0], [7, 0, 0], [7, 1, 2], [12, 2, 3], [14, 3, 4], [15, 1, 4], [15, 2, 6], [19, 3, 8]]
            for (const [level, striking, bonus] of rows) {
                const inventory = [{ key: 'sword', item: sword, qty: 1, acquired: 'given', runes: { potency: 1, striking } }]
                const { compiled } = await lab.compile(await lab.blank('Runesmith', level, { inventory }))
                const part = (name) => compiled.equipment.strikes.find((s) => s.name === name).damageParts.find((p) => p.label === 'Runic Optimization')?.value ?? 0
                assert.equal(part('Longsword'), bonus, `striking ${striking} no ${level}º`)
                assert.equal(part('Fist'), 0, 'Fist')
            }
        },
    },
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
        name: 'Diacritic Fluency vale para quem tem uma runa diacrítica e é recusado a quem não tem',
        source: 'Impossible Magic pg. 49 (Diacritic Fluency)',
        async run(lab) {
            const state = await lab.blank('Runesmith', 6)
            const feat = { 'class-feat-6': await id(lab, CLASS, 'Diacritic Fluency') }
            lab.assert.equal(prereq((await lab.choose(state, feat)).compiled, 'class-feat-6'), 'fail')
            lab.assert.equal(prereq((await lab.choose(state, { ...feat, [`${RUNE}5`]: rune(17) })).compiled, 'class-feat-6'), 'ok')
        },
    },
    {
        name: 'Runic Tattoo pergunta qual runa do repertório vai no corpo e a leva à ficha',
        source: 'Impossible Magic pp. 48 (Runic Tattoo) e 43 (diacríticos)',
        async run(lab) {
            const { assert } = lab
            // Atryl cabe no corpo; Holtrik (5) só em escudo; Av- (17) é diacrítica.
            const choices = { 'class-feat-2': await id(lab, CLASS, 'Runic Tattoo'), [`${RUNE}1`]: rune(1), [`${RUNE}2`]: rune(5), [`${RUNE}5`]: rune(17) }
            const state = await lab.blank('Runesmith', 5)
            const { compiled } = await lab.choose(state, choices)
            const child = compiled.featChildren.find((c) => c.key.startsWith('class-feat-2/choice:'))
            assert.deepEqual(child?.options.map((o) => o.value), ['runesmith-rune-1'])
            const { sheet } = await lab.choose(state, { ...choices, [child.key]: { value: 'runesmith-rune-1' } })
            assert.ok(sheet.build.specials.includes('Runic Tattoo: Atryl, Rune of Fire'))
        },
    },
    {
        name: 'O resumo diz quantas runas podem ficar gravadas, a CD delas e as fórmulas do Runic Crafter que faltam',
        source: 'Impossible Magic pg. 43 (Etch Rune, Runic Crafter) e 51 (Overloaded Ammunition)',
        async run(lab) {
            const { assert } = lab
            for (const [level, etched] of [[1, 2], [4, 2], [5, 3], [9, 4], [13, 5], [17, 6]]) {
                const { compiled } = await lab.compile(await lab.blank('Runesmith', level))
                const dc = 10 + level + 2 * compiled.proficiency.classDC + compiled.attributes.mod.int
                assert.ok(noted(compiled, `Runas: até ${etched} gravadas (etched) ao mesmo tempo, com CD ${dc};`), `gravadas no ${level}º`)
            }
            const formulas = (await lab.list('items/runes')).filter((r) => /property rune/i.test(r.item?.subcategory ?? '') && (r.level ?? 0) <= 6).slice(0, 2).map((r) => r.id)
            assert.equal(formulas.length, 2)
            for (const [level, known, missing] of [[3, [], null], [4, [], 1], [6, formulas.slice(0, 1), 2], [6, formulas, null], [20, [], 9]]) {
                const { compiled } = await lab.compile(await lab.blank('Runesmith', level, { formulas: known }))
                const w = compiled.warnings.find((x) => x.code === 'RUNE_FORMULAS')
                assert.equal(w ? Number(/aprende (\d+)/.exec(w.message)[1]) : null, missing, `fórmulas no ${level}º com ${known.length}`)
            }
            const ammo = async (level) => (await lab.choose(await lab.blank('Runesmith', level), { 'class-feat-10': await id(lab, CLASS, 'Overloaded Ammunition') })).compiled
            assert.ok(noted(await ammo(13), 'viram explosive ammunition') && noted(await ammo(14), 'viram greater explosive ammunition'))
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
