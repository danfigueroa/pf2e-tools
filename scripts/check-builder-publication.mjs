// Regressões de consumo do retrato, sem rede nem banco.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { register } from 'node:module'

register('./ts-loader.mjs', import.meta.url)

const { compileBuild } = await import('../src/modules/character-builder/engine/compile.ts')
const { exportBuild } = await import('../src/modules/character-builder/engine/export.ts')
const { importPathbuilder } = await import('../src/modules/character-builder/engine/import.ts')
const { buildRulesIndex } = await import('../src/modules/character-builder/engine/rulesIndex.ts')
const { emptyBuildState, sanitizeBuildState } = await import('../src/modules/character-builder/sanitize.ts')
const server = await import('../api/_lib/build-sanitize.js')
const { parseCharacterJson } = await import('../src/pathbuilder/types.ts')
const { signatureRanksFor } = await import('../src/modules/character-viewer/signatureSpells.ts')
const { slotKey } = await import('../src/modules/character-viewer/components/useSpellSlots.ts')
const { spellcasterStats } = await import('../src/modules/character-viewer/helpers.ts')

const read = (file) => JSON.parse(readFileSync(new URL(file, import.meta.url), 'utf8'))
const { lists } = read('./rules-data/fixture.json')
const rules = buildRulesIndex(Object.values(lists).filter(Array.isArray), lists['core/languages'])
const ctx = { rules, tables: lists['core/tables'], classOptions: lists['core/class-features'] }
const publish = (state) => {
    const saved = server.sanitizeBuildState(JSON.parse(JSON.stringify(state)))
    assert.deepEqual(saved, sanitizeBuildState(state))
    const compiled = compileBuild(saved, ctx)
    const doc = JSON.parse(JSON.stringify(exportBuild(saved, compiled, ctx)))
    assert.deepEqual(parseCharacterJson(doc), doc.build)
    return { build: doc.build, compiled }
}
const importDraft = (build) => importPathbuilder(build, ctx, { reconcile: false }).state

// Player Core pp. 108–109. The legacy Woyd sheet uses Heal with the homebrew deity Ordem.
{
    const old = parseCharacterJson(read('../public/characters/woyd7.json'))
    const draft = importDraft(old)
    assert.deepEqual(draft.choices['class-divine-font'], { value: 'heal' })
    const { build, compiled } = publish(draft)
    const [font, cleric] = build.spellCasters
    assert.deepEqual([font.name, cleric.name], ['Cleric Font', 'Cleric'])
    assert.deepEqual(font.spells, [{ spellLevel: 4, list: Array(5).fill('Heal') }])
    assert.equal(font.perDay[4], 5)
    assert.equal(cleric.perDay[4], 2)
    const oldKey = slotKey(0, old.spellCasters[0].name, 4, 'Heal')
    const spent = { [oldKey]: 2 }
    assert.equal(spent[slotKey(0, font.name, 4, 'Heal')], 2)
    assert.notEqual(slotKey(0, font.name, 4, 'Heal'), slotKey(1, cleric.name, 1, 'Heal'))
    const source = compiled.casters.find((c) => c.key === 'class:font')
    assert.deepEqual(spellcasterStats(build, font), { dc: source.dc, attack: source.attack })
}

// Player Core pp. 95–97. A rank 1 spell learned at rank 2 can be cast at both ranks as a signature.
{
    const bard = rules.byName('Bard', 'class')
    const spell = rules.byName('Enfeeble', 'spell')
    assert.ok(spell)
    const draft = {
        ...emptyBuildState('Teste Bardo', ''), level: 3, class: { id: bard.id, keyAttribute: 'cha' },
        spellcasting: { class: { repertoire: { 2: [spell.id] }, signature: [spell.id] } },
    }
    const { build } = publish(draft)
    assert.deepEqual(signatureRanksFor(build, build.spellCasters[0]), [{ name: 'Enfeeble', learnedRank: 2, ranks: [1, 2] }])
    assert.deepEqual(importDraft(build).spellcasting.class.signature, [spell.id])
    assert.deepEqual(publish(importDraft(build)).build.spellCasters, build.spellCasters)
}

// Player Core pp. 194–195. As cópias comuns e o espaço de currículo são consumidos por chaves diferentes.
{
    const wizard = rules.byName('Wizard', 'class')
    const school = lists['core/class-features'].find((e) => e.name === 'School of Battle Magic')
    const curriculumId = school.curriculum.find((entry) => entry.rank === 1).spells
        .map((id) => `spell:${id}`).find((id) => rules.get(id)?.spell?.rank === 1)
    assert.ok(curriculumId)
    const spell = rules.get(curriculumId)
    const other = rules.byName('Alarm', 'spell')
    const draft = {
        ...emptyBuildState('Teste Mago', ''), level: 1, class: { id: wizard.id, keyAttribute: 'int' },
        choices: { 'class-choice:arcane-school': { id: school.id } },
        spellcasting: {
            class: { spellbook: [curriculumId, other.id], prepared: { 1: [curriculumId, curriculumId] } },
            'class:curriculum': { prepared: { 1: [curriculumId] } },
        },
    }
    const { build } = publish(draft)
    const [common, restricted] = build.spellCasters
    assert.deepEqual([common.perDay[1], restricted.perDay[1]], [2, 1])
    assert.deepEqual(common.spells, [{ spellLevel: 1, list: [spell.name, spell.name] }])
    assert.deepEqual(restricted.spells, [{ spellLevel: 1, list: [spell.name] }])
    assert.notEqual(slotKey(0, common.name, 1, spell.name), slotKey(1, restricted.name, 1, spell.name))
    assert.deepEqual(importDraft(build).spellcasting, draft.spellcasting)
    const raw = { ...build, covil: undefined, spellCasters: [{
        ...common, spells: [{ spellLevel: 1, list: [other.name] }], prepared: common.spells,
    }] }
    const normalized = parseCharacterJson({ success: true, build: raw })
    assert.deepEqual(normalized.spellCasters[0].spells, common.spells)
    assert.deepEqual(importDraft(normalized).spellcasting.class.spellbook, [other.id])
}

// O catálogo histórico do Thalos só vale quando a ficha não declara suas assinaturas.
{
    const old = parseCharacterJson(read('../public/characters/thalos10.json'))
    const source = old.spellCasters[0]
    assert.equal(signatureRanksFor(old, source).length, 5)
    const draft = importDraft(old)
    assert.equal(draft.spellcasting.class.signature, undefined)
    const legacy = publish(draft).build
    assert.equal(signatureRanksFor(legacy, legacy.spellCasters[0]).length, 5)
    draft.spellcasting.class.signature = []
    const explicit = publish(draft).build
    assert.deepEqual(signatureRanksFor(explicit, explicit.spellCasters[0]), [])
    assert.deepEqual(importDraft(explicit).spellcasting.class.signature, [])
}

console.log('Publicação do Criador: Fonte Divina, consumo por origem e assinaturas conferidos.')
