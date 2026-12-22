// Casos de regressão do Druid no Criador (ver `check-builder-cases.mjs`).
import { list, pickerEditions } from '../builder-lab.mjs'

export const plan = {}

const ORDER = 'class-choice:druidic-order'
const orders = async () => pickerEditions(await list('core/class-features'), null).filter((e) => e.type === 'druidic-order')
const order = async (name) => ({ id: (await orders()).find((e) => e.name === name).id })
const names = (compiled) => compiled.taken.map((t) => t.entry.name)
const focus = (compiled) => compiled.focus.spells.map((s) => s.name)

/** Druida cru no nível, com a ordem e os talentos de classe (`{ 'class-feat-2': 'Order Explorer' }`; chave de filha recebe a ordem). */
async function druid({ blank, choose, find }, level, own, picks = {}, extra = {}) {
    const choices = { [ORDER]: await order(own) }
    for (const [key, name] of Object.entries(picks)) choices[key] = key.includes('/choice:order') ? await order(name) : { id: (await find('feats/class/druid', name)).id }
    return choose(await blank('Druid', level, extra), choices)
}

export default [
    {
        name: 'Cada ordem dá a perícia, o talento e a magia dela, uma vez cada no seletor',
        source: 'Player Core pp. 125–126; Secrets of Magic pg. 198; Pathfinder #202: Severed at the Root pg. 72',
        async run(lab) {
            const { assert } = lab
            const table = {
                Animal: ['athletics', 'Animal Companion', 'Heal Animal'], Leaf: ['diplomacy', 'Leshy Familiar', 'Cornucopia'],
                Storm: ['acrobatics', 'Storm Born', 'Tempest Surge'], Untamed: ['intimidation', 'Untamed Form', 'Untamed Shift'],
                Flame: ['acrobatics', 'Fire Lung', 'Wildfire'], Stone: ['crafting', 'Steadying Stone', 'Crushing Ground'],
                Wave: ['medicine', 'Shore Step', 'Rising Surf'], Cultivation: ['crafting', 'Leshy Familiar', 'Cornucopia'],
                Spore: ['intimidation', 'Leshy Familiar', 'Mushroom Patch'],
            }
            assert.deepEqual((await orders()).map((e) => e.name).sort(), Object.keys(table).sort())
            for (const [name, [skill, feat, spell]] of Object.entries(table)) {
                const { compiled } = await druid(lab, 1, name)
                assert.equal(compiled.skills.rank[skill], 1, `${name}: faltou treinar ${skill}`)
                assert.equal(compiled.skills.rank.nature, 1, `${name}: faltou Natureza`)
                assert.ok(names(compiled).includes(feat), `${name}: faltou ${feat}`)
                assert.ok(focus(compiled).includes(spell), `${name}: faltou ${spell}`)
                assert.equal(compiled.focus.points, name === 'Untamed' ? 2 : 1, `${name}: reserva de foco`)
            }
        },
    },
    {
        name: 'O druida conhece o Wildsong sem gastar vaga de idioma, e ele chega à ficha',
        source: 'Player Core pg. 122 (Wildsong)',
        async run(lab) {
            const { compiled, sheet } = await druid(lab, 1, 'Storm')
            lab.assert.ok(sheet.build.languages.includes('Wildsong'), 'a ficha saiu sem o Wildsong')
            lab.assert.equal(compiled.pending.find((p) => p.key === 'languages')?.missing, 1, 'o Wildsong ocupou a vaga de idioma do humano')
        },
    },
    {
        name: 'Voice of Nature pede a escolha e entrega o talento; Green Tongue aceita a Plant Empathy',
        source: 'Player Core pg. 122 (Voice of Nature); Core Rulebook pg. 138 (Green Tongue)',
        async run({ assert, blank, choose, find }) {
            const key = 'class-choice:feature-voice-of-nature'
            const state = await blank('Druid', 12)
            assert.ok((await choose(state, {})).compiled.pending.some((p) => p.key === key), 'a escolha não foi pedida')
            const { compiled } = await choose(state, { [key]: { value: 'plant' } })
            assert.ok(names(compiled).includes('Plant Empathy'))
            assert.equal(compiled.featEligibility('class-feat-12', 12, await find('feats/class/druid', 'Green Tongue')).result, 'ok', 'Green Empathy é o nome antigo da Plant Empathy')
        },
    },
    {
        name: 'A ordem Leaf cobra o familiar, com plant ou fungus fora do limite; a Spore, só fungus',
        source: 'Player Core pg. 127 (Leshy Familiar); Pathfinder #202: Severed at the Root pg. 72',
        async run(lab) {
            const { assert, choose } = lab
            for (const [name, free] of [['Leaf', ['Plant', 'Fungus']], ['Cultivation', ['Plant', 'Fungus']], ['Spore', ['Fungus']]]) {
                const { compiled } = await druid(lab, 1, name)
                assert.ok(compiled.pending.some((p) => p.key === 'companion:familiar'), `${name}: o familiar não foi pedido`)
                assert.deepEqual(compiled.companionRequirements.find((r) => r.kind === 'familiar').freeOne, free, name)
            }
            const abilities = await list('companions/familiar')
            const id = (n) => ({ id: pickerEditions(abilities, null).find((e) => e.type === 'familiar-ability' && e.name === n).id })
            const base = await lab.blank('Druid', 1, { companions: [{ key: 'companion:familiar', kind: 'familiar', name: 'Folha', choices: { a: id('Flier'), b: id('Scent') } }] })
            const pending = async (state) => (await choose(state, { [ORDER]: await order('Leaf') })).compiled.pending.filter((p) => p.key === 'companion:familiar').length
            assert.equal(await pending(base), 1, 'faltou pedir plant ou fungus')
            assert.equal(await pending({ ...base, companions: [{ ...base.companions[0], choices: { a: id('Flier'), b: id('Scent'), c: id('Plant') } }] }), 0, 'plant contou no limite de duas')
        },
    },
    {
        name: 'Order Explorer dá o talento de 1º nível da outra ordem, e só ele: sem perícia e sem magia',
        source: 'Player Core pg. 129 (Order Explorer)',
        async run(lab) {
            const { assert } = lab
            const explore = (name) => druid(lab, 4, 'Storm', { 'class-feat-2': 'Order Explorer', 'class-feat-2/choice:order': name })
            const animal = (await explore('Animal')).compiled
            assert.ok(names(animal).includes('Animal Companion'), 'faltou o Animal Companion')
            assert.ok(animal.companionRequirements.some((r) => r.kind === 'animal'), 'o companheiro não foi aberto')
            assert.deepEqual(focus(animal), ['Tempest Surge'], 'a magia da ordem só vem com Order Magic')
            const mature = await lab.find('feats/class/druid', 'Mature Animal Companion (Druid)')
            assert.equal(animal.featEligibility('class-feat-4', 4, mature).result, 'ok')
            const leaf = (await explore('Leaf')).compiled
            assert.equal(leaf.skills.rank.diplomacy, 0, 'a perícia da ordem não vem com o talento')
            assert.ok(!leaf.pending.some((p) => p.key.includes('swap-')), 'pediu perícia de troca à toa')
            assert.ok((await explore('Storm')).compiled.warnings.some((w) => w.code === 'ORDER_REPEATED'), 'faltou avisar que é a própria ordem')
        },
    },
    {
        name: 'Order Magic dá a magia inicial da ordem de Order Explorer',
        source: 'Player Core pg. 131 (Order Magic)',
        async run(lab) {
            const { compiled } = await druid(lab, 4, 'Leaf', { 'class-feat-2': 'Order Explorer', 'class-feat-2/choice:order': 'Untamed', 'class-feat-4': 'Order Magic' })
            lab.assert.deepEqual(focus(compiled).sort(), ['Cornucopia', 'Untamed Form', 'Untamed Shift'])
            lab.assert.equal(compiled.focus.points, 3)
        },
    },
    {
        name: 'Pré-requisito de ordem: quem é de outra reprova, Cultivation e Spore contam como Leaf, Animal não é instinto',
        source: 'Player Core pg. 130 (Forest Passage); Pathfinder #202: Severed at the Root pg. 72; Howl of the Wild pg. 56 (Rip and Tear)',
        async run(lab) {
            const check = async (own, feat) => (await druid(lab, 4, own)).compiled.featEligibility('class-feat-4', 4, await lab.find('feats/class/druid', feat)).result
            const { assert } = lab
            for (const own of ['Leaf', 'Cultivation', 'Spore']) assert.equal(await check(own, 'Forest Passage'), 'ok', own)
            assert.equal(await check('Storm', 'Forest Passage'), 'fail')
            assert.equal(await check('Untamed', 'Rip and Tear'), 'ok')
            assert.equal(await check('Animal', 'Rip and Tear'), 'fail', 'a ordem Animal passou por "animal instinct"')
            assert.equal(await check('Animal', 'Animal Companion'), 'ok', '"[Druid] animal order" não foi entendido')
            assert.equal(await check('Leaf', 'Enhanced Familiar'), 'ok', '"a familiar" não foi entendido')
            assert.equal((await druid(lab, 6, 'Storm')).compiled.featEligibility('class-feat-6', 6, await lab.find('feats/class/druid', 'Storm Retribution')).result, 'ok')
        },
    },
    {
        name: 'Advanced Elemental Spell dá só a magia da ordem de quem o pega',
        source: 'Secrets of Magic pg. 199 (Advanced Elemental Spell)',
        async run(lab) {
            for (const [own, spell] of [['Flame', 'Combustion'], ['Stone', 'Stone Lance'], ['Storm', 'Powerful Inhalation'], ['Wave', 'Pulverizing Cascade']]) {
                const { compiled } = await druid(lab, 6, own, { 'class-feat-6': 'Advanced Elemental Spell' })
                lab.assert.deepEqual(focus(compiled).slice(1), [spell], own)
                lab.assert.equal(compiled.focus.points, 2, own)
            }
        },
    },
    {
        name: 'Resistência de metade do nível (Poison Resistance, Fire Resistance) chega à ficha',
        source: 'Player Core pg. 129 (Poison Resistance); Secrets of Magic pg. 199 (Fire Resistance)',
        async run(lab) {
            const { sheet } = await druid(lab, 9, 'Flame', { 'class-feat-2': 'Poison Resistance', 'class-feat-4': 'Fire Resistance' })
            lab.assert.deepEqual([...sheet.build.resistances].sort(), ['fire 4', 'poison 4'])
        },
    },
    {
        name: 'Fey Caller põe as três ilusões na lista do druida, sem aviso de tradição',
        source: 'Player Core pg. 131 (Fey Caller)',
        async run(lab) {
            const id = (await lab.find('spells/occult', 'Illusory Object')).id
            const spellcasting = { class: { prepared: { 1: [id] } } }
            const warned = async (picks) => (await druid(lab, 8, 'Leaf', picks, { spellcasting })).compiled.warnings.some((w) => w.code === 'SPELL_TRADITION')
            lab.assert.equal(await warned({}), true)
            lab.assert.equal(await warned({ 'class-feat-8': 'Fey Caller' }), false)
        },
    },
    {
        name: 'Grown of Oak e Plant Shape entram nas magias, no rank dos espaços; com untamed form, Plant Shape não',
        source: 'Player Core pp. 131 e 133 (Grown of Oak, Plant Shape)',
        async run(lab) {
            const innate = async (own, picks) => (await druid(lab, 11, own, picks)).compiled.innate.flatMap((c) => c.spells.map((s) => [c.name, s.rank, s.uses]))
            lab.assert.deepEqual(await innate('Leaf', { 'class-feat-6': 'Grown of Oak', 'class-feat-10': 'Plant Shape' }), [['Grown of Oak', 5, 0], ['Plant Shape', 6, 1]])
            lab.assert.deepEqual(await innate('Untamed', { 'class-feat-10': 'Plant Shape' }), [])
        },
    },
    {
        name: 'Companheiro animal amadurece no 4º, avança no 8º e se especializa até três vezes',
        source: 'Player Core pp. 130, 132 e 135 (Mature, Incredible e Specialized Companion)',
        async run(lab) {
            const { compiled } = await druid(lab, 18, 'Animal', { 'class-feat-4': 'Mature Animal Companion (Druid)', 'class-feat-8': 'Incredible Companion (Druid)',
                'class-feat-14': 'Specialized Companion (Druid)', 'class-feat-16': 'Specialized Companion (Druid)', 'class-feat-18': 'Specialized Companion (Druid)' })
            const [r] = compiled.companionRequirements
            lab.assert.deepEqual([r.optional, r.mature, r.incredible, r.specializations], [false, true, true, 3])
            lab.assert.ok(!compiled.warnings.some((w) => w.code === 'DUPLICATE_FEAT' || w.code === 'PREREQ_FAIL'))
        },
    },
]
