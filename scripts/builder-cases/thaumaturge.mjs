// Casos de regressão do Thaumaturge no Criador (ver `check-builder-cases.mjs`).
import { list, pickerEditions } from '../builder-lab.mjs'

export const plan = {}

const FIRST = 'class-choice:implement', SECOND = 'class-choice:implement:2', THIRD = 'class-choice:implement:3'
const ADEPT = 'class-choice:feature-implement-adept', PARAGON = 'class-choice:feature-implement-paragon'
const AMULET = 17, BELL = 18, LANTERN = 20, MIRROR = 21, REGALIA = 22, TOME = 23, WAND = 24, WEAPON = 25, SHIELD = 11
const FOUR = ['skill:arcana', 'skill:nature', 'skill:occultism', 'skill:religion']
const CLASS = 'feats/class/thaumaturge', ARCHETYPE = 'feats/archetype/thaumaturge'
const implement = (n) => ({ id: `implement:implement-${n}` })
const names = (compiled) => compiled.taken.map((t) => t.entry.name)
const slot = (compiled, key) => compiled.skillSlots.find((s) => s.key === key)
const asks = (compiled, key) => compiled.pending.some((p) => p.key === key)
const said = (compiled, start) => compiled.warnings.find((w) => w.message.startsWith(start))?.message ?? ''
const prereq = (compiled, name) => compiled.taken.find((t) => t.entry.name === name).prereq.result
const esoteric = (compiled) => compiled.skills.lores.find((l) => l.key === 'lore:esoteric')

/** Escolhas do plano: `[lista, nome]` vira o id do catálogo; o resto entra como está. */
async function picks({ find }, plan) {
    const out = {}
    for (const [key, v] of Object.entries(plan)) out[key] = Array.isArray(v) ? { id: (await find(...v)).id } : v
    return out
}
/** Thaumaturge cru no nível, com os implementos e as escolhas. */
async function thaumaturge(lab, level, [first, second, third] = [AMULET, LANTERN, MIRROR], plan = {}) {
    const implementsNow = { [FIRST]: implement(first), ...(second ? { [SECOND]: implement(second) } : {}), ...(third ? { [THIRD]: implement(third) } : {}) }
    return lab.choose(await lab.blank('Thaumaturge', level), { ...implementsNow, ...(await picks(lab, plan)) })
}
/** Quem entra pelo arquétipo: a classe sobe sozinha com CHA e recebe as escolhas. */
async function dedicated(lab, cls, level, n, plan = {}) {
    const { state } = await lab.hero(cls, level, { attrs: ['cha'] })
    return { state, ...(await lab.choose(state, { ...(await picks(lab, { 'class-feat-2': [ARCHETYPE, 'Thaumaturge Dedication'], ...plan })), 'class-feat-2/choice:implement': implement(n), 'class-feat-2/choice:skill': { value: 'arcana' } })) }
}

export default [
    {
        name: 'Esoteric Lore vem com a classe, sobe no 3º, 7º e 15º e usa CHA no Criador e na Ficha',
        source: 'Dark Archive (Remastered) pg. 31 (Esoteric Lore)',
        async run(lab) {
            const { assert } = lab
            for (const [level, rank] of [[1, 1], [2, 1], [3, 2], [6, 2], [7, 3], [14, 3], [15, 4], [20, 4]]) assert.equal(esoteric((await thaumaturge(lab, level)).compiled)?.rank, rank, `nível ${level}`)
            const { compiled, sheet } = await lab.hero('Thaumaturge', 7)
            assert.equal(esoteric(compiled).attribute, 'cha')
            assert.deepEqual(sheet.build.lores.find(([name]) => name === 'Esoteric'), ['Esoteric', 6])
            // A Ficha soma INT em todo Lore; a diferença para CHA vai como bônus.
            const { loreCheck } = await import('../../src/modules/character-viewer/checks.ts')
            const { NO_MODIFIERS } = await import('../../src/modules/character-viewer/conditions.ts')
            const [cha, int] = ['cha', 'int'].map((a) => Math.floor((sheet.build.abilities[a] - 10) / 2))
            assert.ok(cha > int)
            assert.equal(loreCheck(sheet.build, ['Esoteric', 6], NO_MODIFIERS).total, 7 + 6 + cha)
            // Só da classe, e nenhum aumento cabe nele.
            assert.ok(slot(compiled, 'skill-increase-7').blocked.includes('lore:esoteric'))
            assert.equal(esoteric((await dedicated(lab, 'Fighter', 4, AMULET)).compiled), undefined)
        },
    },
    {
        name: 'Thaumaturgic Expertise (9º) e Mastery (17º) dão um aumento a mais, só em Arcanismo, Natureza, Ocultismo ou Religião',
        source: 'Dark Archive (Remastered) pg. 31 (Thaumaturgic Expertise, Thaumaturgic Mastery)',
        async run(lab) {
            const { assert } = lab
            const extra = async (level) => (await thaumaturge(lab, level)).compiled.skillSlots.filter((s) => s.key.endsWith('-thaumaturgic')).map((s) => s.key)
            assert.deepEqual(await extra(8), [])
            assert.deepEqual(await extra(9), ['skill-increase-9-thaumaturgic'])
            assert.deepEqual(await extra(17), ['skill-increase-9-thaumaturgic', 'skill-increase-17-thaumaturgic'])
            const { compiled } = await thaumaturge(lab, 9, undefined, { 'skill-increase-9-thaumaturgic': { skills: ['skill:nature'] } })
            assert.deepEqual(slot(compiled, 'skill-increase-9-thaumaturgic').options, FOUR)
            assert.equal(compiled.skills.rank.nature, 2)
            const other = (await thaumaturge(lab, 9, undefined, { 'skill-increase-9-thaumaturgic': { skills: ['skill:stealth'] } })).compiled
            assert.ok(other.warnings.some((w) => w.code === 'SKILL_NOT_ALLOWED' && w.ref === 'skill-increase-9-thaumaturgic'))
        },
    },
    {
        name: 'Os 11 implementos atuais; 1º, 5º e 15º sem repetir; adept e paragon só entre os dois primeiros, e o do 11º na Ficha',
        source: 'Dark Archive (Remastered) pp. 31 e 36–41; Battlecry! pg. 73 (Shield); Cheliax, The Infernal Inheritance pg. 200 (Censer)',
        async run(lab) {
            const { assert } = lab
            const options = pickerEditions(await list('core/class-features'), null).filter((e) => e.type === 'implement').map((e) => e.name).sort()
            assert.deepEqual(options, ['Amulet', 'Bell', 'Censer', 'Chalice', 'Lantern', 'Mirror', 'Regalia', 'Shield', 'Tome', 'Wand', 'Weapon'])
            const { compiled, sheet } = await thaumaturge(lab, 18, [AMULET, BELL, TOME], { [ADEPT]: { value: 'bell' }, [PARAGON]: { value: 'bell' }, 'class-feat-18': [CLASS, 'Intense Implement'] })
            assert.deepEqual(compiled.classChoices.filter((c) => c.type === 'implement').map((c) => c.level), [1, 5, 15])
            const third = compiled.classChoices.find((c) => c.key === THIRD).options.map((o) => o.id)
            assert.ok(third.length && !third.includes(implement(AMULET).id) && !third.includes(implement(BELL).id))
            for (const key of [ADEPT, PARAGON]) assert.deepEqual(compiled.featureChoices.find((f) => f.key === key).options.map((o) => o.value), ['amulet', 'bell'])
            for (const special of ['Implement Adept: Bell', 'Second Adept: Amulet', 'Implement Paragon: Bell', 'Intense Implement: Tome']) assert.ok(sheet.build.specials.includes(special), special)
            const ten = (await thaumaturge(lab, 10, [AMULET, BELL], { [ADEPT]: { value: 'bell' } })).sheet.build.specials
            assert.ok(!ten.some((s) => s.startsWith('Second Adept')))
        },
    },
    {
        name: 'Shield dá Shield Block e avisa de escudo com Volume acima de 1; a dedicação só com o Implement Initiate',
        source: 'Battlecry! pg. 73 (Shield); Dark Archive (Remastered) pg. 49 (Implement Initiate)',
        async run(lab) {
            const { assert } = lab
            assert.ok(names((await thaumaturge(lab, 1, [SHIELD])).compiled).includes('Shield Block'))
            assert.ok(!names((await thaumaturge(lab, 4, [AMULET, SHIELD])).compiled).includes('Shield Block'))
            assert.ok(names((await thaumaturge(lab, 5, [AMULET, SHIELD])).compiled).includes('Shield Block'))
            const heavy = async (name) => (await thaumaturge(lab, 1, [SHIELD], { 'awarded:implement-11/choice:shieldImplement': ['items/shields', name] })).compiled.warnings.some((w) => w.code === 'ITEM_CHOICE_FILTER')
            assert.deepEqual([await heavy('Buckler'), await heavy('Steel Shield'), await heavy('Tower Shield')], [false, false, true])
            assert.ok(!names((await dedicated(lab, 'Wizard', 6, SHIELD)).compiled).includes('Shield Block'))
            assert.ok(names((await dedicated(lab, 'Wizard', 6, SHIELD, { 'class-feat-6': [ARCHETYPE, 'Implement Initiate'] })).compiled).includes('Shield Block'))
        },
    },
    {
        name: 'Wand pede o tipo de dano ao entrar e o segundo quando vira adept',
        source: 'Dark Archive (Remastered) pg. 41 (Wand)',
        async run(lab) {
            const { assert } = lab
            const DAMAGE = 'class-choice:feature-wand-damage'
            assert.ok(asks((await thaumaturge(lab, 1, [WAND])).compiled, DAMAGE))
            const cold = { [DAMAGE]: { value: 'cold' } }
            const seven = await thaumaturge(lab, 7, [AMULET, WAND], { ...cold, [ADEPT]: { value: 'wand' } })
            assert.ok(seven.sheet.build.specials.includes('Fling Magic: Cold') && asks(seven.compiled, `${DAMAGE}-2`))
            assert.deepEqual(seven.compiled.featureChoices.find((f) => f.key === `${DAMAGE}-2`).options.map((o) => o.value), ['electricity', 'fire'])
            // Com o amuleto no 7º, a varinha só vira adept no 11º.
            const later = async (level) => asks((await thaumaturge(lab, level, [AMULET, WAND], { ...cold, [ADEPT]: { value: 'amulet' } })).compiled, `${DAMAGE}-2`)
            assert.deepEqual([await later(10), await later(11)], [false, true])
            assert.match(said(seven.compiled, 'Wand: Fling'), /6d4 .*120 pés/)
            assert.ok(asks((await dedicated(lab, 'Wizard', 6, WAND, { 'class-feat-6': [ARCHETYPE, 'Implement Initiate'] })).compiled, 'class-feat-6/choice:wandDamage'))
        },
    },
    {
        name: "Tome, Regalia e Implement's Empowerment avisam os números do nível, porque só valem com o implemento na mão",
        source: "Dark Archive (Remastered) pp. 31 (Implement's Empowerment), 39 (Regalia) e 40 (Tome)",
        async run(lab) {
            const { assert } = lab
            const tome = async (level, plan) => said((await thaumaturge(lab, level, [TOME, REGALIA], plan)).compiled, 'Tome:')
            assert.match(await tome(1), /treinado nas duas.*\+1/)
            assert.match(await tome(3), /perito em uma e treinado na outra/)
            assert.match(await tome(5), /perito nas duas/)
            assert.match(await tome(7, { [ADEPT]: { value: 'tome' } }), /mestre em uma e perito na outra/)
            assert.match(await tome(11, { [ADEPT]: { value: 'regalia' } }), /mestre nas duas/)
            assert.match(await tome(17, { [ADEPT]: { value: 'tome' }, [PARAGON]: { value: 'tome' } }), /lendário nas duas.*\+2/)
            const regalia = async (level, value) => said((await thaumaturge(lab, level, [TOME, REGALIA], { [ADEPT]: { value } })).compiled, 'Regalia:')
            assert.match(await regalia(7, 'tome'), /medo \(/)
            assert.match(await regalia(17, 'regalia'), /efeitos mentais e \+4/)
            const { compiled } = await thaumaturge(lab, 1, [AMULET])
            assert.match(said(compiled, "Implement's Empowerment"), /\+2 de dano por dado/)
            assert.equal(said(compiled, 'Tome:') + said(compiled, 'Regalia:'), '')
        },
    },
    {
        name: 'Talentos de esoterica dizem pergaminhos, talismãs, rituais e voo do nível',
        source: 'Dark Archive (Remastered) pp. 43–47 (Talisman Esoterica, Scroll Esoterica, Thaumaturgic Ritualist, Implement\'s Flight)',
        async run(lab) {
            const { assert } = lab
            const scrolls = { 'class-feat-1': [CLASS, 'Scroll Thaumaturgy'], 'class-feat-6': [CLASS, 'Scroll Esoterica'], 'class-feat-12': [CLASS, 'Elaborate Scroll Esoterica'], 'class-feat-18': [CLASS, 'Grand Scroll Esoterica'] }
            for (const [level, top] of [[6, 1], [8, 2], [12, 3], [14, 4], [16, 5], [18, 6], [20, 7]]) assert.match(said((await thaumaturge(lab, level, undefined, scrolls)).compiled, 'Scroll Esoterica'), new RegExp(`do 1 ao ${top},`), `nível ${level}`)
            const others = { 'class-feat-2': [CLASS, 'Talisman Esoterica'], 'class-feat-4': [CLASS, 'Thaumaturgic Ritualist'], 'class-feat-8': [CLASS, 'Elaborate Talisman Esoterica'], 'class-feat-14': [CLASS, 'Elaborate Talisman Esoterica'], 'class-feat-16': [CLASS, "Implement's Flight"] }
            for (const [level, talismans, rituals] of [[4, 2, 2], [8, 4, 3], [14, 6, 4], [16, 6, 5]]) {
                const { compiled } = await thaumaturge(lab, level, undefined, others)
                assert.match(said(compiled, 'Talisman Esoterica:'), new RegExp(`${talismans} talismãs temporários de nível ${level / 2} `), `nível ${level}`)
                assert.match(said(compiled, 'Thaumaturgic Ritualist'), new RegExp(`${rituals} rituais`), `nível ${level}`)
                if (level === 16) assert.match(said(compiled, "Implement's Flight"), new RegExp(`voo de ${compiled.stats.speed.total} pés`))
            }
        },
    },
    {
        name: "Thaumaturge's Investiture dá o Incredible Investiture e sobe o limite de investidos com a CHA",
        source: "Dark Archive (Remastered) pg. 45 (Thaumaturge's Investiture); Player Core pg. 256 (Incredible Investiture)",
        async run(lab) {
            const { assert } = lab
            const { state } = await lab.hero('Thaumaturge', 10)
            const ring = (await list('items/worn')).find((e) => !e.superseded)
            const inventory = Array.from({ length: 13 }, (_, i) => ({ key: `worn-${i}`, item: ring.id, qty: 1, invested: true }))
            const at = async (plan) => lab.choose({ ...state, inventory }, await picks(lab, plan))
            const { compiled: without } = await at({ 'class-feat-10': [CLASS, 'Share Weakness'] })
            assert.ok(without.warnings.some((w) => w.code === 'INVESTED_LIMIT'))
            const { compiled: withIt, sheet } = await at({ 'class-feat-10': [CLASS, "Thaumaturge's Investiture"] })
            assert.ok(names(withIt).includes('Incredible Investiture'))
            assert.equal(withIt.equipment.investedMax, sheet.build.abilities.cha >= 20 ? 16 : 14)
            assert.ok(!withIt.warnings.some((w) => w.code === 'INVESTED_LIMIT' || /^(Incredible|Thaumaturge's) Investiture tem um efeito/.test(w.message)))
        },
    },
    {
        name: 'Aba Ações: Exploit Vulnerability, Intensify Vulnerability e a ação de cada implemento, só com o benefício de iniciado',
        source: 'Dark Archive (Remastered) pp. 32, 35–41 e 49; Cheliax, The Infernal Inheritance pg. 200 (Censer)',
        async run(lab) {
            const { assert } = lab
            const { characterActions } = await import('../../src/modules/character-builder/sections/characterActions.ts')
            const catalog = await list('core/actions')
            const actions = ({ state, compiled, index }) => characterActions({ state, compiled, index }, catalog).map((a) => a.entry.name)
            const state = await lab.blank('Thaumaturge', 9)
            for (const [n, action] of [[AMULET, "Amulet's Abeyance"], [BELL, 'Ring Bell'], [19, 'Drink from the Chalice'], [MIRROR, "Mirror's Reflection"], [WAND, 'Fling Magic'], [WEAPON, "Implement's Interruption"], [26, 'Swing the Censer']]) {
                const found = actions({ state, ...(await thaumaturge(lab, 9, [LANTERN, n])) })
                for (const name of ['Exploit Vulnerability', 'Intensify Vulnerability', action]) assert.ok(found.includes(name), `${name} em ${found}`)
            }
            assert.ok(!actions(await dedicated(lab, 'Fighter', 6, BELL)).includes('Ring Bell'))
            assert.ok(actions(await dedicated(lab, 'Fighter', 6, BELL, { 'class-feat-6': [ARCHETYPE, 'Implement Initiate'] })).includes('Ring Bell'))
        },
    },
    {
        name: 'Os 42 talentos sem repetir; pré-requisito de implemento com reação e de Exploit Vulnerability se decide sozinho',
        source: 'Dark Archive (Remastered) pp. 42–47 (Esoteric Reflexes, Share Weakness, Sympathetic Vulnerabilities, Twin Weakness)',
        async run(lab) {
            const { assert } = lab
            const feats = pickerEditions(await list(CLASS), null).map((e) => e.name)
            assert.deepEqual([feats.length, new Set(feats).size], [42, 42])
            const reflexes = async (first, second) => prereq((await thaumaturge(lab, 14, [first, second], { 'class-feat-14': [CLASS, 'Esoteric Reflexes'] })).compiled, 'Esoteric Reflexes')
            for (const n of [AMULET, BELL, WEAPON, SHIELD]) assert.equal(await reflexes(LANTERN, n), 'ok', `implemento ${n}`)
            assert.equal(await reflexes(LANTERN, MIRROR), 'fail')
            for (const name of ['Share Weakness', 'Sympathetic Vulnerabilities', 'Twin Weakness']) {
                assert.equal(prereq((await thaumaturge(lab, 10, undefined, { 'class-feat-10': [CLASS, name] })).compiled, name), 'ok', name)
            }
            const advanced = { 'class-feat-4': [ARCHETYPE, 'Basic Thaumaturgy'], 'class-feat-12': [ARCHETYPE, 'Advanced Thaumaturgy'], 'class-feat-12/choice:advancedFeat': [CLASS, 'Sympathetic Vulnerabilities'] }
            assert.equal(prereq((await dedicated(lab, 'Fighter', 12, AMULET, advanced)).compiled, 'Sympathetic Vulnerabilities'), 'fail')
        },
    },
    {
        name: 'Arquétipo: CD de classe, implemento e Glimpse Vulnerability; Magical Knowledge sobe duas das quatro perícias; Resolute dá Vontade mestre',
        source: 'Dark Archive (Remastered) pg. 49 (Thaumaturge Dedication, Magical Knowledge, Resolute)',
        async run(lab) {
            const { assert } = lab
            const M = 'class-feat-8/choice:mastery'
            const plan = { 'class-feat-8': [ARCHETYPE, 'Magical Knowledge'], 'class-feat-12': [ARCHETYPE, 'Resolute'], 'skill-increase-3': { skills: ['skill:arcana'] }, 'skill-increase-5': { skills: ['skill:athletics'] }, 'skill-increase-7': { skills: ['skill:athletics'] },
                'class-feat-2/choice:swap-arcana': { skills: ['skill:nature'] }, 'skills-1': { skills: ['skill:nature', 'skill:athletics', 'skill:medicine'] }, 'skill-increase-9': { skills: ['skill:medicine'] }, 'skill-increase-11': { skills: ['skill:medicine'] } }
            const open = await dedicated(lab, 'Fighter', 12, BELL, plan)
            assert.ok(open.compiled.proficiency.classDC >= 1)
            assert.ok(open.sheet.build.specials.includes('Glimpse Vulnerability') && open.sheet.build.specials.includes('Implement: Bell'))
            assert.match(said(open.compiled, 'Glimpse Vulnerability'), /fraqueza 2/)
            assert.equal(prereq(open.compiled, 'Magical Knowledge'), 'ok')
            for (const key of [`${M}-2`, `${M}-1`]) assert.deepEqual(slot(open.compiled, key).options, FOUR, key)
            for (const key of [`${M}-2`, `${M}-1`, 'class-feat-8/choice:skillFeat', 'class-feat-8/choice:skillFeat2']) assert.ok(asks(open.compiled, key), key)
            const { compiled } = await dedicated(lab, 'Fighter', 12, BELL, { ...plan, [`${M}-2`]: { skills: ['skill:arcana'] }, [`${M}-1`]: { skills: ['skill:nature'] } })
            assert.deepEqual([compiled.skills.rank.arcana, compiled.skills.rank.nature], [3, 2])
            assert.equal(compiled.proficiency.will, 3)
            assert.equal((await dedicated(lab, 'Fighter', 11, BELL, plan)).compiled.proficiency.will, 2)
        },
    },
]
