// Casos de regressão do Commander no Criador (ver `check-builder-cases.mjs`).
const CLASS = 'feats/class/commander'
const ARCHETYPE = 'feats/archetype/commander'
const id = async (lab, path, name) => ({ id: (await lab.find(path, name)).id })
const tactic = (n) => ({ id: `tactic:tactic-${n}` })
const prereq = (compiled, slot) => compiled.taken.find((t) => t.slot === slot)?.prereq
const noted = (compiled, text) => compiled.warnings.some((w) => w.message.includes(text))
const lore = (compiled, key) => compiled.skills.lores.find((l) => l.key === `lore:${key}`)?.rank ?? 0
const skillSlot = (compiled, key) => compiled.skillSlots.find((s) => s.key === key)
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
        name: 'Warfare Lore sobe sozinho até o teto do nível e não aceita aumento de perícia',
        source: 'Battlecry! pg. 21',
        async run(lab) {
            const { assert } = lab
            for (const [level, rank] of [[1, 1], [2, 1], [3, 2], [6, 2], [7, 3], [14, 3], [15, 4], [20, 4]]) assert.equal(lore((await commander(lab, level)).compiled, 'warfare'), rank, `${level}º`)
            const { compiled } = await commander(lab, 5, {}, { 'skill-increase-3': { skills: ['lore:warfare'] }, 'skill-increase-5': { skills: ['skill:society'] } })
            assert.ok(skillSlot(compiled, 'skill-increase-3').blocked.includes('lore:warfare'))
            assert.ok(compiled.pending.some((p) => p.key === 'skill-increase-3'), 'o aumento perdido volta a ficar em aberto')
            assert.equal(compiled.skills.rank.society, 2)
        },
    },
    {
        name: "Officer's Medical Training: troca o treino de quem já tem Medicina e usa a INT nela",
        source: 'Battlecry! pg. 30',
        async run(lab) {
            const { assert } = lab
            const feat = { 1: "Officer's Medical Training" }
            const first = (await commander(lab, 1, feat)).compiled
            assert.deepEqual([first.skills.rank.medicine, !!skillSlot(first, 'class-feat-1/choice:swap-medicine')], [1, false])
            const { compiled, sheet } = await commander(lab, 1, feat, { 'skills-1': { skills: ['skill:medicine'] }, 'class-feat-1/choice:swap-medicine': { skills: ['skill:arcana'] } })
            assert.equal(compiled.skills.rank.arcana, 1, 'a perícia da troca')
            const { int, wis } = compiled.attributes.mod
            assert.equal(compiled.skillAttribute.medicine, 'int')
            assert.equal(sheet.build.mods.Medicine['Int − Wis'], int - wis, 'a Ficha soma a diferença')
            assert.ok(!noted(compiled, "Officer's Medical Training tem um efeito"))
        },
    },
    {
        name: "Officer's Education: dois treinos novos, um perito que segue subindo, um idioma e um talento geral, a cada vez",
        source: 'Battlecry! pg. 32',
        async run(lab) {
            const { assert } = lab
            const at = 'class-feat-8/choice:'
            const { compiled } = await commander(lab, 9, { 8: "Officer's Education" }, { 'skills-1': { skills: ['skill:athletics'] }, [`${at}firstTrainedSkill`]: { value: 'arcana' }, [`${at}secondTrainedSkill`]: { value: 'nature' },
                [`${at}expertSkill`]: { value: 'athletics' }, 'skill-increase-9': { skills: ['skill:athletics'] } })
            const r = compiled.skills.rank
            assert.deepEqual([r.arcana, r.nature, r.athletics], [1, 1, 3], 'o aumento do 9º parte do perito do talento')
            assert.equal(compiled.languageSlots, (await commander(lab, 9)).compiled.languageSlots + 1)
            assert.ok(compiled.featChildren.some((c) => c.key === `${at}feat` && c.filter.traits.includes('general')))
            const wasted = (await commander(lab, 8, { 8: "Officer's Education" }, { [`${at}firstTrainedSkill`]: { value: 'society' }, [`${at}expertSkill`]: { value: 'arcana' } })).compiled
            assert.deepEqual(wasted.warnings.filter((w) => w.code === 'SKILL_TRAIN_WASTED').map((w) => w.ref), [`${at}firstTrainedSkill`, `${at}expertSkill`])
        },
    },
    {
        name: 'Commander Dedication: duas táticas de mobilidade ou ofensivas, Warfare Lore (ou outro Lore) e a CD de classe de Commander',
        source: 'Battlecry! pg. 52',
        async run(lab) {
            const { assert } = lab
            for (const cls of ['Fighter', 'Wizard', 'Guardian']) {
                const { compiled } = await dedicated(lab, cls, 2)
                assert.deepEqual(compiled.featChildren.filter((c) => c.filter?.optionType === 'tactic').map((c) => c.filter.tier), [1, 1], cls)
                assert.equal(lore(compiled, 'warfare'), 1, cls)
                assert.ok(noted(compiled, '2 no fólio, 1 preparada(s)'), cls)
                assert.ok(noted(compiled, `CD de classe de Commander: ${14 + compiled.attributes.mod.int}`), cls)
            }
            const again = (await dedicated(lab, 'Fighter', 2, {}, { 'skills-1': { skills: ['lore:warfare'] }, 'class-feat-2/choice:swap-warfare': { skills: ['lore:sailing'] } })).compiled
            assert.deepEqual([skillSlot(again, 'class-feat-2/choice:swap-warfare').loreOnly, lore(again, 'sailing')], [true, 1])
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
        name: "Officer's Expertise e Officer's Mastery sobem a CD de Commander e o Warfare Lore, ou outro Lore de quem já tem o rank",
        source: 'Battlecry! pg. 52',
        async run(lab) {
            const { assert } = lab
            const feats = { 4: 'Tactical Excellence', 12: "Officer's Expertise", 18: "Officer's Mastery" }
            const at = async (level, more) => (await dedicated(lab, 'Fighter', level, Object.fromEntries(Object.entries(feats).filter(([l]) => l <= level)), more)).compiled
            for (const [level, rank] of [[11, 1], [12, 2], [18, 3]]) {
                const compiled = await at(level)
                assert.equal(lore(compiled, 'warfare'), rank, `${level}º`)
                assert.ok(noted(compiled, `CD de classe de Commander: ${10 + level + 2 * rank + compiled.attributes.mod.int}`), `CD no ${level}º`)
            }
            const raised = { 'skill-increase-3': { skills: ['lore:warfare'] } }
            const swap = 'class-feat-12/choice:swap-warfare'
            assert.equal(lore(await at(12, { ...raised, [swap]: { skills: ['lore:farming'] } }), 'farming'), 2, 'treinado vira perito')
            assert.equal(lore(await at(12, { ...raised, [swap]: { skills: ['lore:sailing'] } }), 'sailing'), 1, 'destreinado vira treinado')
        },
    },
    {
        name: "Officer's Medical Training e Deceptive Tactics pedem três táticas preparadas, e o arquétipo só chega lá com talentos",
        source: 'Battlecry! pp. 30 e 52',
        async run(lab) {
            const { assert } = lab
            for (const name of ["Officer's Medical Training", 'Deceptive Tactics']) {
                assert.equal(prereq((await commander(lab, 1, { 1: name })).compiled, 'class-feat-1').result, 'ok', name)
                const pick = async (slot, feats) => prereq((await dedicated(lab, 'Fighter', 10, feats, { [`${slot}/choice:feat`]: await id(lab, CLASS, name) })).compiled, `${slot}/choice:feat`).result
                assert.equal(await pick('class-feat-4', { 4: 'Basic Field Training' }), 'fail', `${name}: uma tática preparada`)
                assert.equal(await pick('class-feat-10', { 4: 'Tactical Excellence', 8: 'Tactical Excellence', 10: 'Basic Field Training' }), 'ok', `${name}: três preparadas`)
            }
        },
    },
    {
        name: 'Deceptive Tactics: o rank de Warfare Lore vale nos talentos de Create a Diversion e Feint, e só neles',
        source: 'Battlecry! pg. 30; Player Core pg. 254 (Confabulator)',
        async run(lab) {
            const skill = async (name, own) => prereq((await commander(lab, 4, own ? { 1: 'Deceptive Tactics' } : {}, { 'skill-feat-4': await id(lab, 'feats/skill', name) })).compiled, 'skill-feat-4').result
            lab.assert.deepEqual([await skill('Confabulator', true), await skill('Confabulator', false), await skill('Lie to Me', false), await skill('Charming Liar', true)], ['ok', 'fail', 'fail', 'fail'])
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
