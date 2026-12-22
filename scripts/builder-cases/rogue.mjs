// Casos de regressão do Rogue no Criador (ver `check-builder-cases.mjs`).
export const plan = { deity: 'Gorum', subclass: { racket: 'Avenger' } }

const RACKET = { Avenger: 'racket-10', 'Eldritch Trickster': 'racket-4', Mastermind: 'racket-6', Ruffian: 'racket-7', Scoundrel: 'racket-8', Thief: 'racket-9' }
const dedication = 'awarded:racket-4/choice:eldritchTrickster'

/** Rogue no nível e racket pedidos, com as armas no inventário; `choices` entra por cima. */
async function rogue(lab, racket, { level = 1, weapons = [], boosts, deity, choices = {} } = {}) {
    const inventory = await Promise.all(weapons.map(async (name) => ({ key: `w-${lab.slugOf(name)}`, item: (await lab.find('items/weapons', name)).id, qty: 1, equipped: true, acquired: 'given' })))
    const state = await lab.blank('Rogue', level, { inventory })
    if (deity) state.origin = { ...state.origin, deity: (await lab.find('core/deities', deity)).id }
    return lab.choose(state, { ...(racket ? { 'class-choice:racket': { id: `racket:${RACKET[racket]}` } } : {}), ...(boosts ? { 'boosts-1': { boosts } } : {}), ...choices })
}
const sneak = (compiled) => Object.fromEntries(compiled.equipment.strikes.map((s) => [s.name, s.extraDamage.find((d) => /precision/.test(d)) ?? null]))
/** Resultado do pré-requisito do talento de Rogue posto na vaga do nível dele. */
async function prereq(lab, name, racket) {
    const feat = await lab.find('feats/class/rogue', name)
    const slot = `class-feat-${feat.level}`
    const { compiled } = await rogue(lab, racket, { level: feat.level, choices: { [slot]: { id: feat.id } } })
    return compiled.taken.find((t) => t.slot === slot).prereq
}
const feat = async (lab, name, list = 'feats/archetype/rogue') => ({ id: (await lab.find(list, name)).id })

export default [
    {
        name: 'Sneak Attack: 1d6 a 4d6 por nível, em arma ágil, de acuidade ou à distância',
        source: 'Player Core pg. 164 (Sneak Attack; +1d6 no 5º, 11º e 17º)',
        async run(lab) {
            for (const [level, dice] of [[1, 1], [4, 1], [5, 2], [10, 2], [11, 3], [16, 3], [17, 4], [20, 4]]) {
                const got = sneak((await rogue(lab, 'Thief', { level, weapons: ['Rapier', 'Shortbow', 'Longsword'] })).compiled)
                lab.assert.deepEqual(got, { Fist: `${dice}d6 precision`, Rapier: `${dice}d6 precision`, Shortbow: `${dice}d6 precision`, Longsword: null }, `nível ${level}`)
            }
        },
    },
    {
        name: 'Ruffian: Sneak Attack com qualquer arma, até d8 na simples e d6 na marcial',
        source: 'Player Core pg. 166 (Ruffian)',
        async run(lab) {
            const weapons = ['Mace', 'Longspear', 'Greatclub', 'Longsword', 'Flail', 'Pick']
            const got = sneak((await rogue(lab, 'Ruffian', { weapons })).compiled)
            const d = '1d6 precision'
            lab.assert.deepEqual(got, { Fist: d, Mace: d, Longspear: d, Greatclub: null, Longsword: null, Flail: d, Pick: d })
            lab.assert.equal(sneak((await rogue(lab, 'Thief', { weapons })).compiled).Mace, null, 'só o Ruffian')
        },
    },
    {
        name: 'Avenger: Sneak Attack com a arma favorecida da divindade',
        source: 'War of Immortals pg. 58 (Avenger)',
        async run(lab) {
            const { compiled } = await rogue(lab, 'Avenger', { deity: 'Gorum', weapons: ['Greatsword', 'Longsword'], level: 5 })
            lab.assert.deepEqual(sneak(compiled), { Fist: '2d6 precision', Greatsword: '2d6 precision', Longsword: null })
            lab.assert.equal(sneak((await rogue(lab, 'Thief', { deity: 'Gorum', weapons: ['Greatsword'], level: 5 })).compiled).Greatsword, null)
        },
    },
    {
        name: 'Thief soma DES no dano só com arma corpo a corpo de acuidade',
        source: 'Player Core pg. 167 (Thief)',
        async run(lab) {
            const bonus = async (racket) => Object.fromEntries((await rogue(lab, racket, { weapons: ['Rapier', 'Shortbow', 'Mace'], boosts: ['dex', 'con', 'int', 'cha'] })).compiled.equipment.strikes.map((s) => [s.name, s.damageBonus]))
            const thief = await bonus('Thief'), other = await bonus('Scoundrel')
            lab.assert.ok(thief.Rapier >= 2, `Rapier do Thief: ${thief.Rapier}`)
            lab.assert.equal(thief.Fist, thief.Rapier, 'o punho é de acuidade')
            lab.assert.deepEqual([thief.Shortbow, thief.Mace, other.Rapier], [0, 0, 0])
        },
    },
    {
        name: 'Cada racket treina as perícias dele, e a escolhida pelo Mastermind entra; repetida vira treino livre',
        source: 'Player Core pp. 166–167 (rackets) e pg. 225 (treino repetido)',
        async run(lab) {
            const rank = async (racket, choices) => (await rogue(lab, racket, { choices })).compiled
            const pick = { 'awarded:racket-6/choice:mastermind': { value: 'system.skills.arcana.rank' } }
            for (const [racket, skills, choices] of [['Thief', ['thievery']], ['Scoundrel', ['deception', 'diplomacy']], ['Ruffian', ['intimidation']], ['Mastermind', ['society', 'arcana'], pick]]) {
                const { skills: s } = await rank(racket, choices)
                for (const k of [...skills, 'stealth']) lab.assert.equal(s.rank[k], 1, `${racket}: ${k}`)
            }
            const mind = await rank('Mastermind', pick)
            lab.assert.ok(!mind.warnings.some((w) => /Mastermind/.test(w.message)), 'aviso de efeito que já entrou')
            // Emissary treina Society: a repetição vira um treino livre a mais.
            const state = await lab.blank('Rogue', 1)
            state.origin = { ...state.origin, background: (await lab.find('core/backgrounds', 'Emissary')).id }
            const free = async (choices) => (await lab.choose(state, { 'class-choice:racket': { id: 'racket:racket-6' }, ...choices })).compiled.skillSlots.find((x) => x.key === 'skills-1').count
            lab.assert.equal(await free(pick), mind.skillSlots.find((x) => x.key === 'skills-1').count + 1)
        },
    },
    {
        name: 'Eldritch Trickster: a dedicação de conjurador vem no 1º nível, treina a perícia e libera Magical Trickster no 2º',
        source: "Advanced Player's Guide pg. 134 (Eldritch Trickster); Player Core pg. 219 (Wizard Dedication)",
        async run(lab) {
            const wizard = { ...(await feat(lab, 'Wizard Dedication', 'feats/archetype/wizard')), qualifier: 'archetype:wizard' }
            const open = (await rogue(lab, 'Eldritch Trickster')).compiled.featChildren.find((c) => c.key === dedication)
            lab.assert.ok(open?.filter?.spellcastingDedication, 'a vaga oferecia qualquer talento')
            const trained = { 'skills-1': { skills: ['skill:arcana'] } }
            const { compiled } = await rogue(lab, 'Eldritch Trickster', { level: 2, choices: { [dedication]: wizard, 'class-feat-2': await feat(lab, 'Magical Trickster', 'feats/class/rogue') } })
            lab.assert.equal(compiled.skills.rank.arcana, 1)
            lab.assert.ok(compiled.casters.some((c) => c.key === 'archetype:wizard'))
            lab.assert.ok(!compiled.warnings.some((w) => ['LEVEL_TOO_LOW', 'WRONG_SLOT'].includes(w.code)), 'Magical Trickster é do 2º nível para ele')
            const twice = (await rogue(lab, 'Eldritch Trickster', { level: 2, choices: { [dedication]: wizard, ...trained } })).compiled
            lab.assert.ok(twice.skillSlots.some((s) => s.key === `${dedication}/choice:swap-arcana`), 'Arcana repetida dá outra perícia')
            const fighter = (await rogue(lab, 'Eldritch Trickster', { choices: { [dedication]: await feat(lab, 'Fighter Dedication', 'feats/archetype/fighter') } })).compiled
            lab.assert.ok(fighter.warnings.some((w) => w.code === 'WRONG_SLOT' && w.ref === dedication), 'Fighter não conjura')
            const thief = (await rogue(lab, 'Thief', { level: 2, choices: { 'class-feat-2': await feat(lab, 'Magical Trickster', 'feats/class/rogue') } })).compiled
            lab.assert.ok(thief.warnings.some((w) => w.code === 'LEVEL_TOO_LOW'), 'para os outros, 4º nível')
        },
    },
    {
        name: 'Pré-requisitos do Rogue: Debilitating Strike, racket e dados do Sneak Attack',
        source: 'Player Core pp. 171–175; Rogue (tabela) pg. 164',
        async run(lab) {
            for (const [name, racket, expected] of [['Tactical Debilitations', 'Scoundrel', 'ok'], ['Tactical Debilitations', 'Thief', 'fail'], ['Vicious Debilitations', 'Ruffian', 'ok'],
                ['Brutal Beating', 'Ruffian', 'ok'], ['Brutal Beating', 'Thief', 'fail'], ['Analyze Weakness', 'Mastermind', 'ok']]) {
                const got = await prereq(lab, name, racket)
                lab.assert.equal(got.result, expected, `${name} (${racket}): ${JSON.stringify(got.parts)}`)
            }
        },
    },
    {
        name: 'Minor Magic dá dois truques inatos da tradição escolhida, com CAR',
        source: 'Core Rulebook pg. 184 (Minor Magic)',
        async run(lab) {
            const { compiled } = await rogue(lab, 'Thief', { level: 2, choices: { 'class-feat-2': await feat(lab, 'Minor Magic', 'feats/class/rogue') } })
            const minor = compiled.innate.find((c) => c.name === 'Minor Magic')
            lab.assert.equal(minor?.attribute, 'cha')
            const [open] = minor.choices
            lab.assert.deepEqual([open.count, open.list.cantrip, open.tradition.options], [2, true, ['arcane', 'divine', 'occult', 'primal']])
        },
    },
    {
        name: 'Rogue Dedication: Stealth ou Thievery, mais uma perícia, e mais uma se as duas já eram treinadas',
        source: 'Player Core pg. 221 (Rogue Dedication)',
        async run(lab) {
            const build = async (trained, pick) => (await lab.choose(await lab.blank('Fighter', 2), {
                'skills-1': { skills: trained }, 'class-feat-2': await feat(lab, 'Rogue Dedication'), 'class-feat-2/choice:rogueDedication': { value: `system.skills.${pick}.rank` } })).compiled
            const slots = (c) => c.skillSlots.filter((s) => s.key.startsWith('class-feat-2/choice:swap-')).map((s) => s.key.split('swap-')[1])
            const one = await build(['skill:medicine'], 'thievery')
            lab.assert.equal(one.skills.rank.thievery, 1)
            lab.assert.deepEqual(slots(one), ['any'])
            lab.assert.deepEqual(slots(await build(['skill:stealth', 'skill:thievery'], 'stealth')), ['stealth', 'any'])
            const wasted = await build(['skill:stealth'], 'stealth')
            lab.assert.deepEqual(slots(wasted), ['any'])
            lab.assert.ok(wasted.warnings.some((w) => w.code === 'SKILL_TRAIN_WASTED'), 'Stealth já treinada: era Thievery')
        },
    },
    {
        name: 'Arquétipo Rogue: Sneak Attacker 1d4 e 1d6, Skill Mastery sobe duas perícias e Evasiveness dá Reflexos mestre',
        source: 'Player Core pg. 221 (Sneak Attacker, Skill Mastery, Evasiveness)',
        async run(lab) {
            const choices = { 'class-feat-2': await feat(lab, 'Rogue Dedication'), 'class-feat-4': await feat(lab, 'Sneak Attacker'), 'class-feat-8': await feat(lab, 'Skill Mastery (Rogue)'),
                'class-feat-12': await feat(lab, 'Evasiveness (Rogue)'), 'skills-1': { skills: ['skill:medicine', 'skill:society'] }, 'skill-increase-3': { skills: ['skill:medicine'] },
                'class-feat-8/choice:mastery-2': { skills: ['skill:medicine'] }, 'class-feat-8/choice:mastery-1': { skills: ['skill:society'] } }
            const inventory = [{ key: 'w-rapier', item: (await lab.find('items/weapons', 'Rapier')).id, qty: 1, equipped: true, acquired: 'given' }]
            const at = async (level, extra = {}) => (await lab.choose(await lab.blank('Fighter', level, { inventory }), { ...choices, ...extra })).compiled
            lab.assert.deepEqual([sneak(await at(4)).Rapier, sneak(await at(6)).Rapier, sneak(await at(20)).Rapier], ['1d4 precision', '1d6 precision', '1d6 precision'])
            const eight = await at(8)
            lab.assert.deepEqual([eight.skills.rank.medicine, eight.skills.rank.society], [3, 2])
            const wrong = await at(8, { 'class-feat-8/choice:mastery-2': { skills: ['skill:society'] }, 'class-feat-8/choice:mastery-1': { skills: [] } })
            lab.assert.equal(wrong.skills.rank.society, 1, 'treinada não vai a mestre')
            lab.assert.deepEqual([(await at(11)).proficiency.reflex, (await at(12)).proficiency.reflex], [2, 3])
        },
    },
    {
        name: 'Rogue com Swashbuckler Dedication: perícia do estilo, +5 de Deslocamento do Swashbuckler\'s Speed e aviso do precise strike',
        source: "Player Core 2 pp. 161 e 182 (Rascal; Swashbuckler Dedication, Finishing Precision, Swashbuckler's Speed)",
        async run(lab) {
            const list = 'feats/archetype/swashbuckler'
            const ded = await feat(lab, 'Swashbuckler Dedication', list)
            const style = async (name) => ({ 'class-feat-2': ded, 'class-feat-2/choice:swashbucklersStyle': { id: (await lab.find('core/class-features', name, 'style')).id } })
            const options = async (name) => (await rogue(lab, 'Thief', { level: 2, choices: await style(name) })).compiled.featChildren.find((c) => c.key === 'class-feat-2/choice:skill').options.map((o) => o.value)
            lab.assert.deepEqual(await options('Rascal'), ['acrobatics', 'thievery'])
            lab.assert.deepEqual(await options('Braggart'), ['acrobatics', 'intimidation'])
            const speed = async (level) => (await rogue(lab, 'Thief', { level, choices: { ...await style('Rascal'), 'class-feat-4': await feat(lab, 'Finishing Precision', list), 'class-feat-8': await feat(lab, "Swashbuckler's Speed", list) } })).compiled
            const before = await speed(7), after = await speed(8)
            lab.assert.equal(after.stats.speed.total - before.stats.speed.total, 5)
            lab.assert.ok(after.warnings.some((w) => /^Precise Strike.*1d6/.test(w.message)))
        },
    },
    {
        name: 'Rogue sobe perícia em todo nível a partir do 2º e tem talento de perícia em todo nível',
        source: 'Player Core pg. 164 (Skill Feats e Skill Increases)',
        async run(lab) {
            const { compiled } = await rogue(lab, 'Thief', { level: 20 })
            const levels = (list) => [...new Set(list.map((s) => s.level))].sort((a, b) => a - b)
            const all = Array.from({ length: 20 }, (_, i) => i + 1)
            lab.assert.deepEqual(levels(compiled.featSlots.filter((s) => s.kind === 'skill')), all)
            lab.assert.deepEqual(levels(compiled.skillSlots.filter((s) => s.kind === 'increase')), all.slice(1))
        },
    },
]
