// Verifica o motor de magias diretamente a partir do TS, sem depender do pacote do servidor.
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { build } from 'esbuild'

const bundle = await build({
    entryPoints: ['src/modules/character-builder/engine/spells.ts'],
    bundle: true, format: 'esm', platform: 'node', write: false,
})
const { compileCasters, checkSpellChoices, compileArchetypeCasters } = await import(
    'data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].text).toString('base64')
)
const { lists } = JSON.parse(await readFile(new URL('./rules-data/fixture.json', import.meta.url)))
const table = JSON.parse(await readFile(new URL('./rules-data/spell-slots.json', import.meta.url)))
const entries = new Map(Object.values(lists).flatMap((list) => Array.isArray(list) ? list : list.entries ?? []).map((e) => [e.id, e]))
const byName = (name, type) => [...entries.values()].find((e) => e.name === name && e.type === type && !e.superseded)
const spell = (id) => entries.get(id)
function run(name, level, options = {}) {
    const cls = byName(name, 'class')
    const { spellcasting = {}, choices = {} } = options
    const state = { spellcasting, choices }
    const pending = [], warnings = []
    const casters = compileCasters(state, cls, {
        level, table, spellRank: 1, mod: { int: 4, wis: 4, cha: 4 }, keyAttribute: 'cha',
        spells: spell, spellByName: (n) => byName(n, 'spell'), ...options,
    }, pending, warnings, new Set())
    checkSpellChoices(state, casters, spell, pending, warnings, level)
    return { casters, pending, warnings }
}

const cases = [
    // Player Core pp. 194–195: cinco magias de rank 1, depois duas por nível no rank disponível na época.
    ['Grimório do mago reserva escolhas dos níveis anteriores e preserva aprendizado adicional', () => {
        const pool = [...entries.values()].filter((e) => e.type === 'spell' && !e.superseded && !e.spell?.cantrip && e.spell?.traditions?.includes('Arcane'))
        const ids = (rank, count) => pool.filter((e) => e.spell.rank === rank).slice(0, count).map((e) => e.id)
        const first = ids(1, 7), second = ids(2, 7)
        assert.equal(first.length, 7)
        assert.equal(second.length, 7)
        const missing = (level, book) => run('Wizard', level, { spellcasting: { class: { spellbook: book } } })
            .pending.find((p) => p.key === 'spells:class:book:spells')?.missing ?? 0
        assert.equal(missing(1, second), 5)
        assert.equal(missing(3, [...first.slice(0, 2), ...second]), 5)
        assert.equal(missing(3, [...first, ...second.slice(0, 2)]), 0)
        assert.equal(missing(3, [...first, ...second]), 0)
    }],
    ['Bardo 1 precisa escolher cinco truques e duas magias de rank 1', () => {
        const { pending } = run('Bard', 1)
        assert.deepEqual(pending.map(({ key, missing }) => [key, missing]), [['spells:class:0', 5], ['spells:class:1', 2]])
    }],
    ['Patrono The Resentment define a tradição oculta da Witch', () => {
        const { casters } = run('Witch', 1, { subclasses: [entries.get('patron:patron-14')] })
        assert.equal(casters[0].tradition, 'occult')
    }],
    ['Clérigo de Calistria tem Fonte Divina em bloco separado', () => {
        const { casters } = run('Cleric', 1, {
            deity: entries.get('deity:deity-279'), choices: { 'class-divine-font': { value: 'heal' } },
        })
        assert.equal(casters[1]?.name, 'Cleric Font')
        assert.equal(casters[1]?.perDay[1], 4)
    }],
    ['Bardo 2 e 3 têm transição de vagas e assinatura distingue ausência de vazio', () => {
        assert.deepEqual(run('Bard', 2).casters[0].perDay.slice(0, 3), [5, 3, 0])
        const id = byName('Sure Strike', 'spell').id
        const repertoire = { 1: [id], 2: [id] }
        const bard = (signature) => run('Bard', 3, { spellcasting: { class: { repertoire, signature } } }).casters[0]
        assert.deepEqual(bard(undefined).signatureRanks, [1, 2])
        assert.equal(bard(undefined).signatures, undefined)
        assert.deepEqual(bard([]).signatures, [])
        assert.deepEqual(bard([id]).signatures, [{ id, learnedRank: 1, ranks: [1, 2] }])
    }],
    ['Patronos ensinam ao familiar e trocar/restaurar preserva a escolha de preparação', () => {
        const setup = { spellcasting: { class: { prepared: { 1: ['spell:spell-1513'] } } } }
        const witch = (id) => run('Witch', 1, { ...setup, subclasses: [entries.get(`patron:patron-${id}`)] })
        const resentment = witch(14)
        assert.equal(resentment.casters[0].known.kind, 'book')
        assert.equal(resentment.casters[0].spellbook, false)
        assert.equal(resentment.casters[0].granted[0].id, 'spell:spell-1513')
        assert.equal(witch(13).casters[0].tradition, 'arcane')
        assert.equal(witch(13).warnings.some((w) => w.code === 'SPELL_NOT_KNOWN'), true)
        assert.deepEqual(witch(14), resentment)
    }],
    ['Escolar wizard separa currículo da capacidade comum e rejeita magia fora do currículo', () => {
        const school = [...entries.values()].find((e) => e.type === 'arcane-school' && e.curriculum?.length)
        const { casters, warnings } = run('Wizard', 3, {
            subclasses: [school], spellcasting: { 'class:curriculum': { prepared: { 1: ['spell:spell-1513'] } } },
        })
        const wizard = casters[0]
        assert.deepEqual(wizard.perDay.slice(0, 3), [6, 4, 3])
        assert.deepEqual(wizard.restricted.perDay.slice(0, 3), [1, 1, 1])
        assert.deepEqual(wizard.known.curriculum.learnByRank, { 1: 2, 2: 1 })
        assert.equal(warnings.some((w) => w.code === 'SPELL_CURRICULUM'), true)
        const unified = run('Wizard', 1, { subclasses: [entries.get('arcane-school:arcane-school-21')] }).casters[0]
        assert.equal(unified.restricted, undefined)
        assert.equal(unified.known.spells, 6)
    }],
    ['Fonte sobe para o rank mais alto e cresce nos níveis 5 e 15', () => {
        for (const [level, rank, count] of [[1, 1, 4], [3, 2, 4], [5, 3, 5], [14, 7, 5], [15, 8, 6], [19, 10, 6]]) {
            const { casters } = run('Cleric', level, { deity: entries.get('deity:deity-279'), choices: { 'class-divine-font': { value: 'harm' } } })
            assert.equal(casters[1].perDay[rank], count)
            assert.deepEqual(casters[1].automaticPrepared[rank], Array(count).fill('spell:spell-1552'))
            assert.equal(casters[0].perDay[rank], table.classes.Cleric.perDay[level][rank])
        }
    }],
    ['Repetir preparação de rank é permitido; rank após reduzir nível produz aviso', () => {
        const spellcasting = { class: { prepared: { 2: ['spell:spell-1554', 'spell:spell-1554'] } } }
        assert.equal(run('Cleric', 3, { spellcasting }).warnings.some((w) => w.code === 'SPELL_DUPLICATE'), false)
        assert.equal(run('Cleric', 1, { spellcasting }).warnings.some((w) => w.code === 'SPELL_PREPARED_SIZE'), true)
        assert.equal(spellcasting.class.prepared[2].length, 2)
    }],
    ['Arquétipo espontâneo ganha assinaturas por patamar e Breadth só nos ranks mais baixos', () => {
        const cast = { id: 'dedication', name: 'Bard Dedication', feat: { casting: { className: 'Bard', type: 'spontaneous', tradition: 'occult', attribute: 'cha', cantrips: 2 } } }
        const tiers = ['Basic Bard Spellcasting', 'Expert Bard Spellcasting', 'Master Bard Spellcasting'].map((name) => ({ id: name, name }))
        const breadth = { id: 'breadth', name: 'Occult Breadth', feat: { breadth: { className: 'Bard', repertoire: true } } }
        for (const [level, count, perDay] of [[4, undefined, [2, 1]], [6, 1, [2, 1, 1]], [8, 1, [2, 2, 1, 1]], [12, 2, [2, 2, 2, 1, 1]], [18, 3, [2, 2, 2, 2, 2, 2, 1, 1]]]) {
            const [caster] = compileArchetypeCasters({ choices: {}, spellcasting: {} },
                [cast, ...tiers, breadth].map((entry) => ({ entry, slot: entry.id })),
                { level, table: table.archetype, mod: { cha: 4 }, keyAttribute: 'cha', classByName: () => undefined }, [], [], new Set())
            assert.equal(caster.signatureCount, count)
            assert.deepEqual(caster.perDay.slice(0, perDay.length), perDay)
            assert.deepEqual(caster.known.perRank.slice(0, perDay.length), perDay)
        }
    }],

]
let failures = 0
for (const [name, check] of cases) {
    try { check(); console.log(`✓ ${name}`) }
    catch (error) { failures++; console.error(`✗ ${name}\n${error.message}`) }
}
if (failures) process.exitCode = 1
