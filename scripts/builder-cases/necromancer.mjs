// Casos de regressão do Necromancer no Criador (ver `check-builder-cases.mjs`).
const CLASS = 'feats/class/necromancer'
const ARCHETYPE = 'feats/archetype/necromancer'
const id = async (lab, path, name) => ({ id: (await lab.find(path, name)).id })
const prereq = (compiled, slot) => compiled.taken.find((t) => t.slot === slot)?.prereq.result
const noted = (compiled, text) => compiled.warnings.some((w) => w.message.includes(text))
const caster = (compiled, key = 'class') => compiled.casters.find((c) => c.key === key)
const speed = (compiled) => compiled.stats.speed.total

const FASCINATION = { blood: 1, bone: 2, flesh: 3, spirit: 4 }
/** A fascinação e o método das escolhas de classe. */
const calling = (fascination, method) => ({
    ...(fascination ? { 'class-choice:grim-fascination': { id: `grim-fascination:grim-fascination-${FASCINATION[fascination]}` } } : {}),
    ...(method ? { 'class-choice:feature-fatal-method': { value: method } } : {}),
})
/** Necromancer do nível, com talentos de classe `{ nível: nome }`. */
async function necromancer(lab, level, { fascination = 'bone', method = 'puppeteer', feats = {}, extra = {} } = {}) {
    const choices = calling(fascination, method)
    for (const [at, name] of Object.entries(feats)) choices[`class-feat-${at}`] = await id(lab, CLASS, name)
    return lab.choose(await lab.blank('Necromancer', level, extra), choices)
}

/** Outra classe com INT +2, a dedicação no 2º e os talentos do arquétipo. */
async function dedicated(lab, cls, level, feats = {}, more = {}) {
    const choices = { 'boosts-ancestry': { boosts: ['int', 'str'] }, 'boosts-1': { boosts: ['int', 'con', 'dex', 'str'] },
        'class-feat-2': await id(lab, ARCHETYPE, 'Necromancer Dedication') }
    for (const [at, name] of Object.entries(feats)) choices[`class-feat-${at}`] = await id(lab, ARCHETYPE, name)
    return lab.choose(await lab.blank(cls, level), { ...choices, ...more })
}

export default [
    {
        name: 'Undead Lore: treinado no 1º, perito no 3º, mestre no 7º e lendário no 15º, na ficha publicada, e nenhum aumento de perícia vai para ele',
        source: 'Impossible Magic pg. 27 (Undead Lore)',
        async run(lab) {
            const { assert } = lab
            for (const [level, rank] of [[1, 1], [2, 1], [3, 2], [6, 2], [7, 3], [14, 3], [15, 4], [20, 4]]) {
                const { compiled, sheet } = await necromancer(lab, level)
                assert.deepEqual(compiled.skills.lores.filter((l) => l.key === 'lore:undead').map((l) => l.rank), [rank], `nível ${level}`)
                assert.deepEqual(sheet.build.lores.find(([name]) => name === 'Undead'), ['Undead', rank * 2])
                for (const slot of compiled.skillSlots.filter((s) => s.kind === 'increase')) assert.ok(slot.blocked?.includes('lore:undead'), slot.key)
            }
            assert.ok(!(await dedicated(lab, 'Fighter', 7)).compiled.skills.lores.some((l) => l.key === 'lore:undead'), 'a dedicação não dá o Lore')
        },
    },
    {
        name: 'Talento que pede fascinação ou método vale para quem o tem, reprova quem tem outro e fica a conferir antes da escolha',
        source: 'Impossible Magic pp. 35–40 (pré-requisitos) e 29–30 (métodos e fascinações)',
        async run(lab) {
            const { assert } = lab
            const rows = [
                ['Reinforced Skeleton', 'bone', 'puppeteer', 'blood', 'puppeteer'], ['Sanguine Mastery', 'blood', 'puppeteer', 'flesh', 'puppeteer'],
                ['Thick Skin', 'flesh', 'puppeteer', 'spirit', 'puppeteer'], ['Become as Spirit', 'spirit', 'puppeteer', 'bone', 'puppeteer'],
                ['Beckoning Dirge', 'bone', 'puppeteer', 'bone', 'reaper'], ['Conjurer of Corpses', 'bone', 'puppeteer', 'bone', 'reaper'],
                ['Bind Heroic Spirit', 'bone', 'reaper', 'bone', 'puppeteer'],
            ]
            for (const [name, f1, m1, f2, m2] of rows) {
                const result = async (fascination, method) => prereq((await necromancer(lab, 16, { fascination, method, feats: { 16: name } })).compiled, 'class-feat-16')
                assert.deepEqual([await result(f1, m1), await result(f2, m2), await result(null, null)], ['ok', 'fail', 'unknown'], name)
            }
        },
    },
    {
        name: 'A dedicação não dá Mastery of Life and Death: Invert Harm reprova por ela e vale para o Necromancer',
        source: 'Impossible Magic pp. 27 (Mastery of Life and Death), 34 (Invert Harm) e 89 (Necromancer Dedication)',
        async run(lab) {
            const { compiled } = await dedicated(lab, 'Fighter', 6, { 4: 'Basic Death Dealing', 6: 'Advanced Death Dealing' }, { 'class-feat-6/choice:advancedFeat': await id(lab, CLASS, 'Invert Harm') })
            lab.assert.equal(prereq(compiled, 'class-feat-6/choice:advancedFeat'), 'fail')
            lab.assert.equal(prereq((await necromancer(lab, 2, { feats: { 2: 'Invert Harm' } })).compiled, 'class-feat-2'), 'ok')
        },
    },
    {
        name: 'The Hallowed Dead e The Unholy Dead dão a santificação: um exclui o outro, Soul Thief pede unholy e Unholy Resurrection recusa holy',
        source: 'Impossible Magic pp. 32 (The Hallowed Dead, The Unholy Dead), 39 (Unholy Resurrection) e 41 (Soul Thief)',
        async run(lab) {
            const { assert } = lab
            const holy = await necromancer(lab, 20, { feats: { 2: 'The Hallowed Dead', 4: 'The Unholy Dead', 14: 'Unholy Resurrection', 20: 'Soul Thief' } })
            assert.equal(holy.sheet.build.covil.sanctification, 'holy')
            assert.deepEqual([2, 4, 14, 20].map((n) => prereq(holy.compiled, `class-feat-${n}`)), ['ok', 'fail', 'fail', 'fail'])
            const unholy = await necromancer(lab, 20, { feats: { 2: 'The Unholy Dead', 14: 'Unholy Resurrection', 20: 'Soul Thief' } })
            assert.equal(unholy.sheet.build.covil.sanctification, 'unholy')
            assert.deepEqual([2, 14, 20].map((n) => prereq(unholy.compiled, `class-feat-${n}`)), ['ok', 'ok', 'ok'])
        },
    },
    {
        name: 'Conjurer of Corpses e Unholy Resurrection põem a magia no dirge e um espaço a mais no rank mais alto, nunca no 10º',
        source: 'Impossible Magic pp. 27 (Epitaph), 36 (Conjurer of Corpses) e 39 (Unholy Resurrection)',
        async run(lab) {
            const { assert } = lab
            const summon = (await lab.find('spells/occult', 'Summon Undead')).id
            const raise = (await lab.find('spells/divine', 'Raise Dead')).id
            const day = async (level, feats) => caster((await necromancer(lab, level, { feats })).compiled).perDay
            assert.deepEqual([(await day(6, {}))[3], (await day(6, { 6: 'Conjurer of Corpses' }))[3]], [2, 3])
            const both = await day(20, { 6: 'Conjurer of Corpses', 14: 'Unholy Resurrection' })
            assert.deepEqual([both[9], both[10]], [4, 1])
            const extra = { spellcasting: { class: { prepared: { 7: [raise, summon] } } } }
            const { compiled } = await necromancer(lab, 14, { feats: { 6: 'Conjurer of Corpses', 14: 'Unholy Resurrection' }, extra })
            assert.ok(!compiled.warnings.some((w) => ['SPELL_NOT_KNOWN', 'SPELL_TRADITION'].includes(w.code)), 'preparadas sem aviso')
            assert.equal(caster(compiled).known.spells, caster((await necromancer(lab, 14)).compiled).known.spells, 'não gastam escolha do dirge')
            const own = await necromancer(lab, 6, { feats: { 6: 'Conjurer of Corpses' }, extra: { spellcasting: { class: { spellbook: [summon] } } } })
            assert.ok(!caster(own.compiled).granted.some((g) => g.id === summon), 'a que o jogador já tinha segue como escolha dele')
        },
    },
    {
        name: 'Expanded Necromancy põe Grisly Growths no dirge e, ao alcançar o rank, Execute, Desiccate e Massacre, todas como ocultas',
        source: 'Impossible Magic pg. 37 (Expanded Necromancy)',
        async run(lab) {
            const { assert } = lab
            const names = [['spells/primal', 'Grisly Growths', 5], ['spells/divine', 'Execute', 7], ['spells/primal', 'Desiccate', 8], ['spells/primal', 'Massacre', 9]]
            const ids = await Promise.all(names.map(async ([path, name]) => (await lab.find(path, name)).id))
            for (const [level, count] of [[10, 1], [12, 1], [13, 2], [15, 3], [17, 4]]) {
                const { compiled } = await necromancer(lab, level, { feats: { 10: 'Expanded Necromancy' } })
                assert.deepEqual(caster(compiled).granted.filter((g) => g.from === 'Expanded Necromancy').map((g) => g.id), ids.slice(0, count), `nível ${level}`)
            }
            const prepared = Object.fromEntries(names.map(([, , rank], i) => [rank, [ids[i]]]))
            const { compiled } = await necromancer(lab, 17, { feats: { 10: 'Expanded Necromancy' }, extra: { spellcasting: { class: { prepared } } } })
            assert.ok(!compiled.warnings.some((w) => ['SPELL_NOT_KNOWN', 'SPELL_TRADITION'].includes(w.code)))
        },
    },
    {
        name: 'Reinforced Skeleton soma +5 de status no Deslocamento e pede as duas resistências, de metade do nível',
        source: 'Impossible Magic pg. 39 (Reinforced Skeleton)',
        async run(lab) {
            const { assert } = lab
            const { compiled } = await necromancer(lab, 12, { feats: { 12: 'Reinforced Skeleton' } })
            assert.equal(speed(compiled) - speed((await necromancer(lab, 12)).compiled), 5)
            assert.deepEqual(compiled.featChildren.filter((c) => c.key.startsWith('class-feat-12/')).map((c) => c.options.length), [3, 2])
        },
    },
    {
        name: 'Final Union pede o Lore do Additional Lore, e Undead Creator manda marcar o ritual Create Undead',
        source: 'Impossible Magic pp. 35 (Undead Creator) e 41 (Final Union)',
        async run(lab) {
            const { compiled } = await necromancer(lab, 20, { method: 'reaper', feats: { 8: 'Undead Creator', 18: 'Bind Heroic Spirit', 20: 'Final Union' } })
            lab.assert.ok(compiled.pending.some((p) => p.key === 'class-feat-20/choice:lore'))
            lab.assert.ok(noted(compiled, 'Create Undead') && noted(compiled, 'Bind Heroic Spirit de 10º rank'))
        },
    },
    {
        name: 'O aviso dos thralls traz quantidade, ataque, dados e Deslocamento do nível, na classe e na dedicação',
        source: 'Impossible Magic pp. 27 (thralls), 29 (Puppeteer), 30 (Blood, Bone), 32 (The Hallowed Dead), 89 (Necromancer Dedication) e 181 (Create Thrall)',
        async run(lab) {
            const { assert } = lab
            for (const [level, dice, heal] of [[1, 1, 1], [4, 1, 1], [5, 2, 2], [9, 3, 3], [17, 5, 5]]) {
                const { compiled } = await necromancer(lab, level, { fascination: 'blood' })
                const hit = caster(compiled).attack
                for (const text of ['cria 2 thralls', `é +${hit} para ${dice}d6;`, 'Deslocamento 15 pés', '1 thrall a mais', `recupera ${heal} PV`]) assert.ok(noted(compiled, text), `${level}: ${text}`)
            }
            for (const [level, extra] of [[9, 1], [10, 2]]) assert.ok(noted((await necromancer(lab, level, { feats: { 2: 'The Hallowed Dead' } })).compiled, `d6 + ${extra} espiritual (holy)`))
            assert.ok(noted((await necromancer(lab, 1)).compiled, 'Deslocamento 20 pés'))
            const { compiled } = await dedicated(lab, 'Fighter', 5)
            assert.ok(noted(compiled, 'cria 1 thrall a até 30 pés') && noted(compiled, `é +${caster(compiled, 'archetype:necromancer').attack} para 2d6 (`))
            assert.ok(!noted((await lab.compile(await lab.blank('Fighter', 5))).compiled, 'thrall'))
        },
    },
    {
        name: 'Conjuração oculta por INT: 5 truques, 1 espaço por rank novo e 2 depois, um só de 10º, Harm no dirge e 2 magias por nível',
        source: 'Impossible Magic pp. 26–27 (tabela, Dirge, Epitaph) e 41 (Mortem Ultimatum)',
        async run(lab) {
            const { assert } = lab
            for (const [level, rank] of [[1, 1], [6, 1], [7, 2], [14, 2], [15, 3], [18, 3], [19, 4], [20, 4]]) {
                const { compiled } = await necromancer(lab, level)
                const c = caster(compiled)
                const expected = Array.from({ length: 11 }, (_, r) => (r === 0 ? 5 : r === 10 ? (level >= 19 ? 1 : 0) : level >= 2 * r ? 2 : level === 2 * r - 1 ? 1 : 0))
                assert.deepEqual(c.perDay, expected, `nível ${level}`)
                assert.deepEqual([c.type, c.tradition, c.attribute, c.rank], ['prepared', 'occult', 'int', rank])
                assert.deepEqual([c.known.cantrips, c.known.spells], [8, 4 + 2 * (level - 1)])
                assert.ok(c.granted.some((g) => g.id === 'spell:spell-1552'))
            }
            assert.equal(caster((await necromancer(lab, 20, { feats: { 20: 'Mortem Ultimatum' } })).compiled).perDay[10], 2)
        },
    },
    {
        name: 'Cada fascinação dá a sua grave spell, com Necrotic Bomb, os dois truques e 2 Pontos de Foco',
        source: 'Impossible Magic pp. 27 (Grave Spells) e 30 (Grim Fascinations)',
        async run(lab) {
            for (const [fascination, spell] of [['blood', 'Blood Infusion'], ['bone', 'Bone Spear'], ['flesh', 'Dead Weight'], ['spirit', 'Life Tap']]) {
                const { focus } = (await necromancer(lab, 1, { fascination })).compiled
                lab.assert.deepEqual([focus.spells.map((s) => s.name).sort(), focus.cantrips.map((s) => s.name).sort(), focus.points],
                    [[spell, 'Necrotic Bomb'].sort(), ['Create Thrall', 'Thrall Charge'], 2], fascination)
            }
        },
    },
    {
        name: 'Necromancer Dedication: 2 truques ocultos por INT, Ocultismo e os espaços do Basic, Expert e Master',
        source: 'Impossible Magic pg. 89; Player Core pg. 215 (multiclass spellcasting)',
        async run(lab) {
            const { assert } = lab
            const { compiled } = await dedicated(lab, 'Fighter', 20, { 4: 'Basic Necromancer Spellcasting', 8: 'Necrotic Bomber', 12: 'Expert Necromancer Spellcasting', 18: 'Master Necromancer Spellcasting' })
            const c = caster(compiled, 'archetype:necromancer')
            assert.deepEqual([c.type, c.tradition, c.attribute, c.perDay], ['prepared', 'occult', 'int', [2, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0]])
            assert.equal(compiled.skills.rank.occultism, 1)
            assert.deepEqual([compiled.focus.spells.map((s) => s.name), compiled.focus.points], [['Necrotic Bomb'], 1])
            assert.deepEqual([prereq(compiled, 'class-feat-12'), prereq(compiled, 'class-feat-18')], ['fail', 'fail'], 'Occultism mestre e lendário')
        },
    },
]
