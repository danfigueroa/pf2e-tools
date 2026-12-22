// Casos de regressão do Cleric no Criador (ver `check-builder-cases.mjs`).
export const plan = { deity: 'Pharasma' }

const doctrine = (name) => ({ subclass: { doctrine: name } })
const weapon = (id) => ({ key: 'arma', item: id, qty: 1, worn: 'held' })
const owns = (compiled, id) => compiled.taken.filter((t) => t.entry.id === id)
const DEADLY = 'feat:feat-4642'
const FONT = 'class-divine-font'

export default [
    {
        name: 'Divindade: as magias dela entram na lista do clérigo mesmo sendo de outras tradições',
        source: 'Player Core pg. 108 (Deity: "You add your deity\'s cleric spells to your spell list")',
        async run({ assert, blank, compile, find }) {
            const deity = await find('core/deities', 'Sarenrae')
            const base = await blank('Cleric')
            const { compiled } = await compile({ ...base, origin: { ...base.origin, deity: deity.id } })
            assert.equal(deity.deity.clericSpells.length, 3)
            assert.equal(compiled.casters.find((c) => c.key === 'class').accessible.length, 3, 'as três magias de Sarenrae')
            assert.ok(!compiled.warnings.some((w) => w.code === 'DEITY_SPELL_UNKNOWN'), 'magia da divindade sem referência')
        },
    },
    {
        name: 'Doutrinas: proficiências nível a nível de Cloistered Cleric e Warpriest',
        source: 'Player Core pg. 112 (Cloistered Cleric e Warpriest)',
        async run({ assert, hero }) {
            const at = async (name) => (await hero('Cleric', 19, { deity: 'Gozreh', ...doctrine(name) })).levels
            const cloistered = await at('Cloistered Cleric')
            const warpriest = await at('Warpriest')
            const spell = (levels) => [1, 7, 11, 15, 19].map((n) => levels[n].compiled.proficiency.spell)
            assert.deepEqual(spell(cloistered), [1, 2, 2, 3, 4])
            assert.deepEqual(spell(warpriest), [1, 1, 2, 2, 3])
            assert.deepEqual([1, 3, 15].map((n) => cloistered[n].compiled.proficiency.fortitude), [1, 2, 2])
            assert.deepEqual([1, 3, 15].map((n) => warpriest[n].compiled.proficiency.fortitude), [2, 2, 3])
            assert.deepEqual([1, 3, 7].map((n) => warpriest[n].compiled.proficiency.attacks.martial ?? 0), [0, 1, 2])
            assert.deepEqual([7, 11].map((n) => cloistered[n].compiled.proficiency.attacks.simple), [1, 2])
            assert.deepEqual([1, 7, 19].map((n) => warpriest[n].compiled.proficiency.weapons.trident), [1, 2, 3], 'arma favorecida')
            assert.deepEqual([1, 13].map((n) => warpriest[n].compiled.proficiency.defenses.medium), [1, 2])
            assert.equal(cloistered[13].compiled.proficiency.defenses.medium ?? 0, 0)
        },
    },
    {
        name: 'Fonte Divina: 4, 5 e 6 espaços só de Heal ou Harm, no rank mais alto',
        source: 'Player Core pg. 108 (Divine Font)',
        async run({ assert, hero }) {
            const { levels } = await hero('Cleric', 15, { deity: 'Pharasma', ...doctrine('Cloistered Cleric') })
            for (const [n, count, rank] of [[1, 4, 1], [4, 4, 2], [5, 5, 3], [14, 5, 7], [15, 6, 8]]) {
                assert.equal(levels[n].compiled.casters.find((c) => c.key === 'class:font').perDay[rank], count, `nível ${n}`)
            }
        },
    },
    {
        name: 'Warpriest e Battle Creed ganham Deadly Simplicity só com arma favorecida simples ou desarmada',
        source: 'Player Core pg. 112 (Warpriest); Divine Mysteries pg. 272 (Battle Creed)',
        async run({ assert, hero }) {
            const count = async (deity, name) => owns((await hero('Cleric', 1, { deity, ...doctrine(name) })).compiled, DEADLY).length
            assert.equal(await count('Pharasma', 'Warpriest'), 1, 'adaga (simples)')
            assert.equal(await count('Irori', 'Warpriest'), 1, 'punho (desarmado)')
            assert.equal(await count('Pharasma', 'Battle Creed'), 1, 'Battle Creed')
            assert.equal(await count('Gozreh', 'Warpriest'), 0, 'tridente (marcial)')
            assert.equal(await count('Pharasma', 'Cloistered Cleric'), 0, 'Cloistered não ganha')
        },
    },
    {
        name: 'Vindicator: Deadly Simplicity com arma simples ou desarmado menor que d6',
        source: 'War of Immortals pg. 64 (Vindicator Adjustments)',
        async run({ assert, hero }) {
            const count = async (deity) => owns((await hero('Ranger', 1, { deity, subclass: { 'hunters-edge': 'Vindication' } })).compiled, DEADLY).length
            assert.equal(await count('Pharasma'), 1, 'adaga')
            assert.equal(await count('Irori'), 1, 'punho d4')
            assert.equal(await count('Gozreh'), 0, 'tridente')
        },
    },
    {
        name: 'Deadly Simplicity aumenta o dado da arma favorecida no golpe e na ficha, e só dela',
        source: 'Player Core pg. 113 (Deadly Simplicity)',
        async run({ assert, hero, compile, find }) {
            const die = async (deity, name, item) => {
                const { state } = await hero('Cleric', 1, { deity, ...doctrine(name) })
                const entry = await find('items/weapons', item, 'weapon')
                const { compiled, sheet } = await compile({ ...state, inventory: [weapon(entry.id)] })
                const strike = compiled.equipment.strikes.find((s) => s.name === item)
                if (item !== 'Fist') assert.equal(sheet.build.weapons.find((w) => w.name === item).die, strike.die, 'a ficha leva o mesmo dado')
                return strike.die
            }
            assert.equal(await die('Pharasma', 'Warpriest', 'Dagger'), 'd6', 'd4 sobe um passo')
            assert.equal(await die('Pharasma', 'Warpriest', 'Mace'), 'd6', 'outra arma simples não muda')
            assert.equal(await die('Irori', 'Warpriest', 'Fist'), 'd6', 'desarmado menor que d6 vira d6')
            assert.equal(await die('Pharasma', 'Cloistered Cleric', 'Dagger'), 'd4', 'sem o talento')
        },
    },
    {
        name: 'Battle Harbinger: a dedicação é o talento de classe do 2º nível, não um brinde do 1º',
        source: 'Divine Mysteries pg. 272 ("You must select Battle Harbinger Dedication as your 2nd-level class feat")',
        async run({ assert, hero, choose, find }) {
            const { state, levels } = await hero('Cleric', 2, { deity: 'Pharasma', ...doctrine('Battle Creed') })
            const dedication = await find('feats/archetype/battle-harbinger', 'Battle Harbinger Dedication')
            assert.equal(owns(levels[1].compiled, dedication.id).length, 0, 'dedicação no 1º nível')
            assert.ok(!levels[1].compiled.taken.some((t) => t.entry.name === 'Toughness'), 'Toughness (e PV) antes da hora')
            const { compiled } = await choose(state, { 'class-feat-2': { id: dedication.id, qualifier: 'archetype:battle-harbinger' } })
            assert.equal(owns(compiled, dedication.id).length, 1, 'dedicação repetida')
            assert.ok(compiled.taken.some((t) => t.entry.name === 'Toughness'))
        },
    },
    {
        name: 'Warpriest’s Armor e Harbinger’s Protection: a armadura pesada acompanha a média',
        source: 'Player Core pg. 116 (Warpriest’s Armor); Divine Mysteries pg. 274 (Harbinger’s Protection)',
        async run({ assert, hero, choose, compile, find }) {
            const war = await hero('Cleric', 13, { deity: 'Gozreh', ...doctrine('Warpriest') })
            const armor = await find('feats/class/cleric', 'Warpriest’s Armor')
            const state = { ...war.state, choices: { ...war.state.choices, 'class-feat-2': { id: armor.id } } }
            assert.equal((await compile({ ...state, level: 2 })).compiled.proficiency.defenses.heavy, 1)
            assert.equal((await compile(state)).compiled.proficiency.defenses.heavy, 2)
            const battle = await hero('Cleric', 13, { deity: 'Gozreh', ...doctrine('Battle Creed') })
            const protection = await find('feats/archetype/battle-harbinger', "Harbinger's Protection")
            const { compiled } = await choose(battle.state, { 'class-feat-6': { id: protection.id, qualifier: 'archetype:battle-harbinger' } })
            assert.equal(compiled.proficiency.defenses.heavy, compiled.proficiency.defenses.medium)
        },
    },
    {
        name: 'Pré-requisitos da divindade decidem: fonte, santificação e arma favorecida',
        source: 'Player Core pg. 113 (Deadly Simplicity, Harming Hands, Healing Hands) e pg. 115 (Divine Castigation)',
        async run({ assert, hero, choose, find }) {
            const result = async (deity, name, font, sanctification) => {
                const { state } = await hero('Cleric', 4, { deity, ...doctrine('Cloistered Cleric') })
                const feat = await find('feats/class/cleric', name)
                const { compiled } = await choose({ ...state, origin: { ...state.origin, sanctification } }, { 'class-feat-4': { id: feat.id }, ...(font ? { [FONT]: { value: font } } : {}) })
                return owns(compiled, feat.id).at(-1).prereq.result
            }
            assert.equal(await result('Sarenrae', 'Healing Hands'), 'ok', 'Sarenrae: fonte de cura')
            assert.equal(await result('Sarenrae', 'Harming Hands'), 'fail', 'Sarenrae não tem fonte de dano')
            assert.equal(await result('Sarenrae', 'Deadly Simplicity'), 'fail', 'cimitarra é marcial')
            assert.equal(await result('Pharasma', 'Deadly Simplicity'), 'ok', 'adaga é simples')
            assert.equal(await result('Sarenrae', 'Divine Castigation', undefined, 'holy'), 'ok', 'santificado')
            assert.equal(await result('Pharasma', 'Divine Castigation'), 'fail', 'Pharasma não santifica')
        },
    },
    {
        name: 'Cleric Dedication pede a divindade, treina a perícia dela e libera as magias dela',
        source: 'Player Core pg. 217 (Cleric Dedication e Basic Cleric Spellcasting)',
        async run({ assert, hero, compile, find }) {
            const { state } = await hero('Fighter', 4, {})
            const q = { qualifier: 'archetype:cleric' }
            const choices = { ...state.choices,
                'class-feat-2': { id: (await find('feats/archetype/cleric', 'Cleric Dedication')).id, ...q },
                'class-feat-4': { id: (await find('feats/archetype/cleric', 'Basic Cleric Spellcasting')).id, ...q } }
            const without = (await compile({ ...state, choices })).compiled
            assert.ok(without.pending.some((p) => p.key === 'deity'), 'faltou pedir a divindade')
            const deity = await find('core/deities', 'Sarenrae')
            const { compiled } = await compile({ ...state, choices, origin: { ...state.origin, deity: deity.id } })
            assert.ok(!compiled.pending.some((p) => p.key === 'deity'))
            assert.ok(compiled.skills.rank.medicine >= 1, 'Medicine, a perícia de Sarenrae')
            assert.equal(compiled.casters.find((c) => c.key === 'archetype:cleric').accessible.length, 3)
        },
    },
    {
        name: 'Healing Hands: a fonte escolhida vale também com divindade criada pela mesa',
        source: 'Player Core pg. 114 (Healing Hands, Prerequisites healing font)',
        async run({ assert, blank, compile }) {
            const base = await blank('Cleric', 2)
            const prereq = async (font) => {
                const { compiled } = await compile({
                    ...base,
                    origin: { ...base.origin, deity: 'custom:ordem', custom: { ...base.origin.custom, deity: { name: 'Ordem' } } },
                    choices: { ...base.choices, [FONT]: { value: font }, 'class-feat-2': { id: 'feat:feat-4646' } },
                })
                return owns(compiled, 'feat:feat-4646')[0]?.prereq.result
            }
            assert.equal(await prereq('heal'), 'ok')
            assert.equal(await prereq('harm'), 'fail')
        },
    },
]
