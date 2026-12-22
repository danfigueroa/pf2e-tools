// Casos de regressão do Alchemist no Criador (ver `check-builder-cases.mjs`).
import { slugOf } from '../builder-autofill.mjs'

export const plan = { attrs: ['int', 'dex', 'con', 'wis'], subclass: { 'research-field': 'Bomber' } }

const feat = async (lab, name, path = 'feats/class/alchemist') => ({ id: (await lab.find(path, name)).id })
const arch = (lab, name) => feat(lab, name, 'feats/archetype/alchemist')
const field = async (lab, name) => ({ 'class-choice:research-field': { id: (await lab.find('core/class-features', name, 'research-field')).id } })
const strike = (r, key) => r.compiled.equipment.strikes.find((s) => s.key === key)
const messages = (r) => r.compiled.warnings.map((w) => w.message).join('\n')
const prereq = (r, name) => r.compiled.taken.find((t) => t.entry.name === name).prereq.result
const bomb = async (lab, name) => ({ key: slugOf(name), item: (await lab.find('items/consumables', name)).id, qty: 1, acquired: 'given' })
const fighter = (lab) => (lab.alchemistFighter ??= lab.hero('Fighter', 18, { attrs: ['str', 'int', 'dex', 'con'], skills: ['crafting'], dedication: 'Alchemist' }))

export default [
    {
        name: 'Proficiências: bombas e armas simples no 7º e 15º, CD de classe no 9º e 17º, armadura no 13º e 19º, Fortitude no 11º e Reflexos no 15º',
        source: 'Player Core 2 pg. 56 (Initial Proficiencies e Class Features)',
        async run({ assert, full }) {
            const rank = (n) => { const p = full.levels[n].compiled.proficiency; return [p.weapons['alchemical bomb'], p.attacks.simple, p.attacks.unarmed, p.attacks.martial ?? 0, p.classDC, p.defenses.medium, p.fortitude, p.reflex, p.will, p.perception] }
            const want = { 1: [1, 1, 1, 0, 1, 1, 2, 2, 1, 1], 7: [2, 2, 2, 0, 1, 1, 2, 2, 2, 1], 9: [2, 2, 2, 0, 2, 1, 2, 2, 2, 2], 11: [2, 2, 2, 0, 2, 1, 3, 2, 2, 2],
                13: [2, 2, 2, 0, 2, 2, 3, 2, 2, 2], 15: [3, 3, 3, 0, 2, 2, 3, 3, 2, 2], 17: [3, 3, 3, 0, 3, 2, 3, 3, 2, 2], 19: [3, 3, 3, 0, 3, 3, 3, 3, 2, 2] }
            for (const [level, ranks] of Object.entries(want)) assert.deepEqual(rank(level), ranks, `nível ${level}`)
            assert.ok(full.levels[1].compiled.taken.some((t) => t.entry.name === 'Alchemical Crafting' && t.kind === 'granted'), 'Alchemical Crafting concedido')
        },
    },
    {
        name: 'O frasco versátil aparece nos golpes e na ficha publicada mesmo sem nada no inventário, com o dado do nível',
        source: 'Player Core 2 pg. 56 (Alchemy: Versatile Vials)',
        async run({ assert, full }) {
            for (const [level, dice, item, spec] of [[1, 1, 0, 0], [4, 2, 1, 0], [12, 3, 2, 0], [13, 3, 2, 2], [18, 4, 3, 3]]) {
                const r = full.levels[level]
                const vial = strike(r, 'versatile-vial')
                assert.ok(vial, `frasco no ${level}º`)
                assert.deepEqual([vial.dice, vial.damageBonus, vial.damageType], [dice, spec, 'Acid'], `dano no ${level}º`)
                assert.equal(vial.attack, level + 2 * r.compiled.proficiency.weapons['alchemical bomb'] + r.compiled.attributes.mod.dex + item, `ataque no ${level}º`)
                assert.equal(r.sheet.build.weapons.filter((w) => w.name === 'Versatile Vial').length, 1, 'a ficha publicada')
            }
        },
    },
    {
        name: 'O frasco do Toxicologist é de veneno, e a Field Discovery dá resistência a veneno de metade do nível no 5º',
        source: 'Player Core 2 pg. 62 (Toxicologist)',
        async run(lab) {
            const { assert, full, choose } = lab
            for (const [level, want] of [[4, []], [5, ['poison 2']], [20, ['poison 10']]]) {
                const r = await choose(full.levels[level].state, await field(lab, 'Toxicologist'))
                assert.deepEqual(r.sheet.build.resistances.filter((x) => x.startsWith('poison')), want, `resistência no ${level}º`)
                const vial = strike(r, 'versatile-vial')
                assert.deepEqual([vial.damageType, vial.traits.includes('Poison'), vial.traits.includes('Acid')], ['Poison', true, false])
            }
            const both = await choose(full.levels[6].state, { ...await field(lab, 'Toxicologist'), 'class-feat-2': await feat(lab, 'Poison Resistance') })
            assert.deepEqual(both.sheet.build.resistances.filter((x) => x.startsWith('poison')), ['poison 3'], 'com o talento, uma vez só')
            assert.deepEqual((await choose(full.levels[5].state, await field(lab, 'Bomber'))).sheet.build.resistances, [])
        },
    },
    {
        name: 'O Chirurgeon usa a graduação de Ofício nos pré-requisitos de Medicina',
        source: 'Player Core 2 pg. 61 (Chirurgeon, Field Benefit)',
        async run(lab) {
            const { assert, full, choose } = lab
            const pick = { 'skills-1': { skills: ['arcana', 'athletics', 'deception', 'diplomacy', 'intimidation', 'society'].map((s) => `skill:${s}`) },
                'skill-feat-2': await feat(lab, 'Battle Medicine', 'feats/skill') }
            for (const [name, want] of [['Chirurgeon', 'ok'], ['Bomber', 'fail']]) {
                const r = await choose(full.levels[2].state, { ...pick, ...await field(lab, name) })
                assert.equal(r.compiled.skills.rank.medicine, 0, 'o caso precisa de Medicina destreinada')
                assert.equal(prereq(r, 'Battle Medicine'), want, name)
            }
        },
    },
    {
        name: 'Itens da alquimia avançada e frascos por dia seguem a INT e os talentos Efficient Alchemy',
        source: 'Player Core 2 pp. 56, 64 e 67 (Alchemy, Efficient Alchemy, Advanced Efficient Alchemy)',
        async run(lab) {
            const { assert, full, choose } = lab
            const daily = (r) => messages(r).match(/: (\d+) (?:itens|items).*?; (\d+) (?:frascos|versatile)/)?.slice(1).map(Number)
            const int = (n) => full.levels[n].compiled.attributes.mod.int
            assert.deepEqual(daily(full.levels[1]), [4 + int(1), 2 + int(1)])
            assert.deepEqual(daily(full.levels[20]), [4 + int(20), 2 + int(20)])
            const efficient = { 'class-feat-4': await feat(lab, 'Efficient Alchemy') }
            const advanced = { ...efficient, 'class-feat-10': await feat(lab, 'Advanced Efficient Alchemy') }
            const four = await choose(full.levels[4].state, efficient)
            assert.equal(daily(four)[0], 6 + int(4))
            assert.equal(prereq(four, 'Efficient Alchemy'), 'ok', 'a alquimia avançada é da característica Alchemy')
            assert.equal(daily(await choose(full.levels[15].state, advanced))[0], 8 + int(15))
            assert.equal(daily(await choose(full.levels[16].state, advanced))[0], 10 + int(16))
        },
    },
    {
        name: 'O livro de fórmulas pede oito no 1º e mais duas por nível, e uma fórmula vale para todos os graus do item',
        source: 'Player Core 2 pp. 56 e 61 (Formula Book, Research Field); Player Core pg. 252 (Alchemical Crafting)',
        async run(lab) {
            const { assert, full, compile } = lab
            const count = (r) => { const w = r.compiled.warnings.find((x) => x.code === 'ALCHEMY_FORMULAS'); return w && w.message.match(/\d+/g).slice(0, 1).concat(w.message.match(/(?:há|there are) (\d+)/)[1]).map(Number) }
            assert.deepEqual([1, 2, 5, 17].map((n) => count(full.levels[n])[0]), [8, 10, 16, 40])
            const items = await lab.list('items/consumables')
            const ids = (names) => names.map((n) => items.find((e) => e.name === n && e.remaster).id)
            const base = ['Acid Flask (Lesser)', 'Elixir of Life (Minor)', 'Antidote (Lesser)', 'Bestial Mutagen (Lesser)', "Alchemist's Fire (Lesser)", 'Frost Vial (Lesser)', 'Bottled Lightning (Lesser)']
            const at = (names) => compile({ ...full.levels[1].state, formulas: ids(names) })
            assert.deepEqual(count(await at([...base, 'Acid Flask (Moderate)'])), [8, 7], 'dois graus, uma fórmula')
            assert.equal(count(await at([...base, 'Antiplague (Lesser)'])), undefined, 'completo, sem aviso')
        },
    },
    {
        name: 'O respingo usa a INT com a Field Discovery do Bomber, dobra com Expanded Splash e alcança 15 pés no 13º',
        source: 'Player Core 2 pp. 61 e 67 (Bomber, Expanded Splash)',
        async run(lab) {
            const { assert, full, choose } = lab
            const splash = (r) => { const m = messages(r).match(/(?:quem está a ([\d,]+) m|anyone within (\d+) feet)[^:]*: Versatile Vial[^:]*: (\d+)/); return [m[2] ? Number(m[2]) : Math.round(Number(m[1].replace(',', '.')) / 0.3), Number(m[3])] }
            const plain = { 'class-feat-4': await feat(lab, 'Efficient Alchemy'), 'class-feat-10': await feat(lab, 'Sticky Bomb') }
            const wide = { ...plain, 'class-feat-10': await feat(lab, 'Expanded Splash') }
            const int = (n) => full.levels[n].compiled.attributes.mod.int
            assert.deepEqual(splash(await choose(full.levels[4].state, plain)), [5, 2])
            assert.deepEqual(splash(await choose(full.levels[5].state, plain)), [5, int(5)])
            assert.deepEqual(splash(await choose(full.levels[13].state, plain)), [10, int(13)])
            assert.deepEqual(splash(await choose(full.levels[13].state, wide)), [15, 2 * int(13)])
            assert.deepEqual(splash(await choose(full.levels[13].state, { ...wide, ...await field(lab, 'Mutagenist') })), [10, 3 + int(13)])
        },
    },
    {
        name: 'Far Lobber e Uncanny Bombs aumentam o alcance das bombas, do frasco e das compradas',
        source: 'Player Core 2 pp. 63 e 68 (Far Lobber, Uncanny Bombs)',
        async run(lab) {
            const { assert, full, choose, compile } = lab
            const state = { ...full.levels[12].state, inventory: [await bomb(lab, "Alchemist's Fire (Moderate)")] }
            const range = (r) => r.compiled.equipment.strikes.filter((s) => s.key !== 'fist').map((s) => s.range)
            const none = { ...state, choices: { ...state.choices, 'class-feat-1': await feat(lab, 'Quick Bomber'), 'class-feat-12': await feat(lab, 'Extend Elixir') } }
            assert.deepEqual(range(await compile(none)), [20, 20])
            const far = { 'class-feat-1': await feat(lab, 'Far Lobber') }
            assert.deepEqual(range(await choose(none, far)), [30, 30])
            assert.deepEqual(range(await choose(none, { ...far, 'class-feat-12': await feat(lab, 'Uncanny Bombs') })), [60, 60])
        },
    },
    {
        name: 'Talento de outro campo reprova, e o de Perpetual Infusions também',
        source: "Player Core 2 pp. 61–63 (Soothing Vials); Cheliax, Infernal Inheritance pg. 199; Advanced Player's Guide pg. 107 (Perpetual Breadth)",
        async run(lab) {
            const { assert, full, choose } = lab
            const at = async (name, who) => prereq(await choose(full.levels[20].state, { ...await field(lab, who), 'class-feat-20': await feat(lab, name) }), name)
            const own = { 'Soothing Vials': 'Chirurgeon', 'Combustible Poison': 'Toxicologist', 'Blazing Mutagen': 'Mutagenist', 'Lingering Bomb': 'Bomber' }
            for (const [name, mine] of Object.entries(own)) for (const who of Object.values(own)) assert.equal(await at(name, who), who === mine ? 'ok' : 'fail', `${name} com ${who}`)
            assert.equal(await at('Perpetual Breadth', 'Bomber'), 'fail')
        },
    },
    {
        name: 'Improved Invigorating Elixir pergunta física ou mental, e a segunda vez só oferece a outra',
        source: 'Player Core 2 pg. 67 (Improved Invigorating Elixir)',
        async run(lab) {
            const { assert, full, choose } = lab
            const pick = await feat(lab, 'Improved Invigorating Elixir')
            const twice = { 'class-feat-4': await feat(lab, 'Invigorating Elixir'), 'class-feat-8': pick, 'class-feat-10': pick }
            const options = (r, slot) => r.compiled.featChildren.find((c) => c.key === `${slot}/choice:invigoration`)?.options.map((o) => o.value)
            const open = await choose(full.levels[10].state, twice)
            assert.deepEqual(options(open, 'class-feat-8'), ['physical', 'mental'])
            const r = await choose(full.levels[10].state, { ...twice, 'class-feat-8/choice:invigoration': { value: 'mental' } })
            assert.deepEqual(options(r, 'class-feat-10'), ['physical'])
            assert.ok(r.sheet.build.specials.includes('Improved Invigorating Elixir: Mental'), 'a ficha publicada')
        },
    },
    {
        name: 'A dedicação dá quatro frascos, que se lançam como bomba, oito fórmulas e a CD de alquimista por INT',
        source: 'Player Core 2 pg. 175 (Alchemist Dedication, Advanced Alchemy, Voluminous Vials, Alchemical Power)',
        async run(lab) {
            const { assert, choose } = lab
            const { levels } = await fighter(lab)
            const two = levels[2]
            const vial = strike(two, 'versatile-vial')
            assert.equal(two.compiled.proficiency.weapons['alchemical bomb'], 1, 'treinado em bombas')
            assert.equal(vial.attack, 2 + 4 + two.compiled.attributes.mod.dex, 'a bomba é marcial, e o Fighter é especialista')
            assert.ok(two.sheet.build.weapons.some((w) => w.name === 'Versatile Vial'))
            const numbers = (r) => { const m = messages(r); return [Number(m.match(/(\d+) (?:frascos versáteis|versatile vials)/)[1]), Number(m.match(/(?:alquimista|alchemist class DC) (\d+)/)[1]), Number(m.match(/: (\d+) (?:itens|items)/)?.[1] ?? 0)] }
            assert.deepEqual(numbers(two), [4, 10 + 2 + 2 + two.compiled.attributes.mod.int, 0])
            assert.match(two.compiled.warnings.find((w) => w.code === 'ALCHEMY_FORMULAS').message, /\b8 /)
            const vials = await arch(lab, 'Voluminous Vials')
            const r = await choose(levels[18].state, { 'class-feat-4': await arch(lab, 'Advanced Alchemy'), 'class-feat-6': vials, 'class-feat-12': await arch(lab, 'Alchemical Power'), 'class-feat-14': vials, 'class-feat-18': vials })
            assert.deepEqual(numbers(r), [7, 10 + 18 + 4 + r.compiled.attributes.mod.int, 4])
            // No 8º, a segunda vez ainda não vale.
            assert.equal(numbers(await choose(levels[8].state, { 'class-feat-6': vials, 'class-feat-8': vials }))[0], 5)
        },
    },
    {
        name: 'Alchemical Familiar é um construto além das habilidades por dia, e a Greater Field Discovery sai com o nome certo',
        source: 'Player Core 2 pp. 56 e 63 (Class Features, Alchemical Familiar)',
        async run(lab) {
            const { assert, full, choose } = lab
            const r = await choose(full.levels[1].state, { 'class-feat-1': await feat(lab, 'Alchemical Familiar') })
            const familiar = r.compiled.companionRequirements.find((c) => c.kind === 'familiar')
            assert.deepEqual([familiar.always, familiar.abilities], [['Construct'], 2])
            assert.ok(full.levels[13].sheet.build.specials.includes('Greater Field Discovery'))
        },
    },
]
