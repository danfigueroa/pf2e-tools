// Casos do editor de magias (lote 2B): saldo por rank, explicações, excesso após reduzir nível e troca/retorno de
// escola, patrono, tradição e dedicação sem apagar escolhas. Fontes AON citadas em cada caso.
import { register } from 'node:module'
import { readdirSync, readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { build } from 'esbuild'

register('./ts-loader.mjs', import.meta.url)
const bundle = await build({ entryPoints: ['src/modules/character-builder/engine/spells.ts'], bundle: true, format: 'esm', platform: 'node', write: false })
const { compileCasters, checkSpellChoices, compileArchetypeCasters, spellBalance, explainCaster, spellWarningHelp, swapSpellAt, copySpellAt, trimSpells, removeSpellSource, clearSpellField, mismatchedFields } = await import(
    'data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].text).toString('base64'))
const { lists } = JSON.parse(await readFile(new URL('./rules-data/fixture.json', import.meta.url)))
const table = JSON.parse(await readFile(new URL('./rules-data/spell-slots.json', import.meta.url)))
const entries = new Map(Object.values(lists).flatMap((list) => Array.isArray(list) ? list : list.entries ?? []).map((e) => [e.id, e]))
const byName = (name, type) => [...entries.values()].find((e) => e.name === name && e.type === type && !e.superseded)
const spell = (id) => entries.get(id)
const clone = (x) => JSON.parse(JSON.stringify(x))
function run(name, level, options = {}) {
    const { spellcasting = {}, choices = {} } = options
    options = { ...options, spellcasting: undefined, choices: undefined }
    const state = { spellcasting, choices }
    const pending = [], warnings = []
    const casters = compileCasters(state, byName(name, 'class'), {
        level, table, spellRank: 1, mod: { int: 4, wis: 4, cha: 4 }, keyAttribute: 'cha',
        spells: spell, spellByName: (n) => byName(n, 'spell'), ...options,
    }, pending, warnings, new Set())
    checkSpellChoices(state, casters, spell, pending, warnings, level)
    return { state, casters, pending, warnings }
}
const codes = (r) => r.warnings.map((w) => w.code).sort()
/** Estado → muda → volta: o retorno passa por um estado alterado e tem de dar o mesmo resultado do original. */
const at = (name, level, cfg, st) => run(name, level, { ...cfg, spellcasting: clone(st.spellcasting), choices: clone(st.choices ?? {}) })
const view = (r) => ({ warnings: r.warnings, pending: r.pending })
const enfeeble = 'spell:spell-1513'
const schools = [...entries.values()].filter((e) => e.type === 'arcane-school' && e.curriculum?.length)

const cases = [
    // Player Core pg. 192 (https://2e.aonprd.com/Classes.aspx?ID=39): "one extra curriculum cantrip and one extra curriculum spell of each rank".
    ['Saldo do Wizard 3 separa vaga comum e vaga de currículo por rank', () => {
        const r = run('Wizard', 3, { subclasses: [schools[0]] })
        const rows = spellBalance(r.casters[0], r.state, spell)
        assert.deepEqual(rows.map((x) => [x.rank, x.slots, x.restricted?.slots]), [[0, 5, 1], [1, 3, 1], [2, 2, 1]])
        assert.ok(rows.every((x) => x.left === x.slots && !x.unavailable))
    }],
    // Player Core pg. 297-298: espaço por rank; reduzir o nível não apaga a escolha, só avisa.
    ['Reduzir o nível mantém as preparações, marca o rank sem espaço e voltar limpa o aviso', () => {
        const spellcasting = { class: { prepared: { 2: ['spell:spell-1554', 'spell:spell-1554'] } } }
        const high = run('Cleric', 3, { spellcasting })
        const before = clone(spellcasting)
        const low = run('Cleric', 1, { spellcasting })
        const row = spellBalance(low.casters[0], low.state, spell).find((x) => x.rank === 2)
        assert.deepEqual([row.chosen, row.slots, row.left, row.unavailable], [2, 0, -2, true])
        assert.ok(codes(low).includes('SPELL_PREPARED_SIZE'))
        assert.deepEqual(spellcasting, before)
        assert.ok(!codes(run('Cleric', 3, { spellcasting })).includes('SPELL_PREPARED_SIZE'))
        assert.deepEqual(codes(run('Cleric', 3, { spellcasting })), codes(high))
    }],
    ['Repetir preparação conta cada cópia no saldo (rank 1+), mas truque repetido conta uma vez', () => {
        const r = run('Cleric', 3, { spellcasting: { class: { prepared: { 0: ['spell:spell-1', 'spell:spell-1'], 2: ['spell:spell-1554', 'spell:spell-1554'] } } } })
        const rows = spellBalance(r.casters[0], r.state, spell)
        assert.equal(rows.find((x) => x.rank === 2).chosen, 2)
        assert.equal(rows.find((x) => x.rank === 0).chosen, 1)
    }],
    // Player Core pg. 192 (https://2e.aonprd.com/Classes.aspx?ID=39): o currículo é da escola; trocar de escola não apaga nada.
    ['Trocar a escola do Wizard avisa o currículo antigo; editar sob a outra e voltar restaura pendências e avisos', () => {
        const curriculum = (e) => e.curriculum.flatMap((c) => c.spells.map((id) => `spell:${id}`))
        const a = schools[0]
        const first = `spell:${a.curriculum.find((c) => c.rank === 1).spells[0]}`
        const b = schools.find((x) => !curriculum(x).includes(first))
        const bSpell = `spell:${b.curriculum.find((c) => c.rank === 1).spells[0]}`
        assert.notEqual(first, bSpell)
        const state0 = { spellcasting: { class: { spellbook: [first] }, 'class:curriculum': { prepared: { 1: [first] } } }, choices: {} }
        const snapshot = clone(state0)
        const original = at('Wizard', 3, { subclasses: [a] }, state0)
        assert.ok(!codes(original).includes('SPELL_CURRICULUM'))
        const swapped = at('Wizard', 3, { subclasses: [b] }, state0)
        assert.ok(codes(swapped).includes('SPELL_CURRICULUM'))
        assert.deepEqual(state0, snapshot)
        // Sob a outra escola a pessoa corrige a escolha; o aviso some...
        const edited = clone(state0)
        edited.spellcasting.class.spellbook.push(bSpell)
        edited.spellcasting['class:curriculum'].prepared[1] = [bSpell]
        assert.ok(!codes(at('Wizard', 3, { subclasses: [b] }, edited)).includes('SPELL_CURRICULUM'))
        // ...e desfazer a correção e voltar à escola original devolve o resultado original.
        assert.deepEqual(view(at('Wizard', 3, { subclasses: [a] }, state0)), view(original))
        const unified = at('Wizard', 3, { subclasses: [entries.get('arcane-school:arcane-school-21')] }, state0)
        assert.ok(codes(unified).includes('SPELL_CURRICULUM'))
        assert.ok(unified.warnings.some((w) => w.code === 'SPELL_FIELD_MISMATCH' && w.ref === 'spells:class:field:curriculum'))
    }],
    // Patrons: The Resentment (https://2e.aonprd.com/Patrons.aspx?ID=14, oculta, familiar com enfraquecer) e Wilding Steward
    // (ID=18, primal, Player Core pg. 185: "your choice of summon animal or summon plant or fungus").
    ['Trocar o patrono da Witch: sem avisos espúrios, lição guardada intacta e retorno por estado alterado', () => {
        const key = 'spells:class:patron:patron:patron-18'
        const state0 = { choices: { [key]: { id: 'spell:spell-1705' } }, spellcasting: { class: { prepared: { 1: [enfeeble] } } } }
        const snapshot = clone(state0)
        const wilding = at('Witch', 1, { subclasses: [entries.get('patron:patron-18')] }, state0)
        assert.equal(wilding.casters[0].granted[0].id, 'spell:spell-1705')
        const resentment = at('Witch', 1, { subclasses: [entries.get('patron:patron-14')] }, state0)
        assert.equal(resentment.casters[0].tradition, 'occult')
        // Sob The Resentment a lição é Enfeeble (concedida ao familiar) e a de Wilding fica guardada, sem efeito.
        assert.deepEqual(resentment.casters[0].granted.map((g) => g.id), ['spell:spell-1513'])
        assert.deepEqual(resentment.warnings.filter((w) => w.code.startsWith('SPELL_')), [])
        assert.deepEqual(state0, snapshot)
        // Edita a lição sob Wilding, passa pelo Resentment e volta; depois desfaz e confere o original.
        const edited = clone(state0)
        edited.choices[key] = { id: 'spell:spell-1694' }
        assert.equal(at('Witch', 1, { subclasses: [entries.get('patron:patron-18')] }, edited).casters[0].granted[0].id, 'spell:spell-1694')
        at('Witch', 1, { subclasses: [entries.get('patron:patron-14')] }, edited)
        assert.deepEqual(view(at('Witch', 1, { subclasses: [entries.get('patron:patron-18')] }, state0)), view(wilding))
    }],
    ['Mudar a tradição avisa a magia fora da lista; editar e voltar restaura', () => {
        const state0 = { choices: {}, spellcasting: { class: { prepared: { 1: [enfeeble] } } } }
        const arcane = at('Witch', 1, { subclasses: [entries.get('patron:patron-13')] }, state0)
        const primal = at('Witch', 1, { subclasses: [entries.get('patron:patron-18')] }, state0)
        assert.equal(primal.casters[0].tradition, 'primal')
        assert.ok(codes(primal).includes('SPELL_TRADITION'))
        assert.ok(!codes(arcane).includes('SPELL_TRADITION'))
        const edited = clone(state0)
        edited.spellcasting.class.prepared[1] = ['spell:spell-1439']
        at('Witch', 1, { subclasses: [entries.get('patron:patron-18')] }, edited)
        assert.deepEqual(view(at('Witch', 1, { subclasses: [entries.get('patron:patron-13')] }, state0)), view(arcane))
    }],
    // Player Core pg. 215 (dedicação multiclasse de conjuração). O catálogo do recorte não traz "Bard Dedication"; a entrada
    // usa a forma `feat.casting` que o catálogo publica (a mesma dos casos do check-builder), com magias reais do recorte.
    ['Retirar a dedicação conjuradora avisa a fonte órfã; editar, desfazer e restaurar reativa', () => {
        const cast = { id: 'feat:bard-dedication', name: 'Bard Dedication', feat: { casting: { className: 'Bard', type: 'spontaneous', tradition: 'occult', attribute: 'cha', cantrips: 2 } } }
        const state0 = { choices: {}, spellcasting: { 'archetype:bard': { repertoire: { 0: ['spell:spell-1485'], 1: [enfeeble] } } } }
        const snapshot = clone(state0)
        const withFeat = (taken, st) => {
            const state = clone(st)
            const pending = [], warnings = []
            const casters = compileArchetypeCasters(state, taken.map((entry) => ({ entry, slot: entry.id })),
                { level: 2, table: table.archetype, mod: { cha: 4 }, keyAttribute: 'cha', classByName: () => undefined }, pending, warnings, new Set())
            checkSpellChoices(state, casters, spell, pending, warnings, 2)
            return { casters, warnings, pending }
        }
        const on = withFeat([cast], state0), off = withFeat([], state0)
        assert.ok(!on.warnings.some((w) => w.code === 'SPELL_ORPHAN'))
        assert.equal(off.warnings.find((w) => w.code === 'SPELL_ORPHAN')?.ref, 'spells:orphan:archetype:bard')
        assert.deepEqual(state0, snapshot)
        const edited = clone(state0)
        edited.spellcasting['archetype:bard'].repertoire[0] = []
        assert.ok(/Detect Magic/.test(off.warnings.find((w) => w.code === 'SPELL_ORPHAN').message))
        assert.ok(!/Detect Magic/.test(withFeat([], edited).warnings.find((w) => w.code === 'SPELL_ORPHAN').message))
        assert.deepEqual(view(withFeat([cast], state0)), view(on))
        // Remover a fonte inteira é ação explícita e pura.
        assert.equal(removeSpellSource(state0.spellcasting, 'archetype:bard')['archetype:bard'], undefined)
        assert.deepEqual(state0, snapshot)
    }],
    ['Animist separa os espaços e recompõe o repertório ao trocar aparições', () => {
        const subs = (ids) => ids.map((id) => ({ id: `apparition:apparition-${id}`, type: 'apparition', name: String(id) }))
        const spellcasting = { class: { prepared: { 1: [enfeeble] } } }
        const original = run('Animist', 3, { spellcasting, subclasses: subs([13, 16]) })
        const swap = run('Animist', 3, { spellcasting, subclasses: subs([3, 4]) })
        assert.deepEqual(original.casters.map((c) => [c.key, c.type, c.perDay.slice(0, 3)]), [
            ['class', 'prepared', [2, 2, 1]], ['class:apparition', 'spontaneous', [2, 1, 1]],
        ])
        assert.equal(original.casters[1].granted.filter((g) => g.id === 'spell:spell-1709').length, 1)
        assert.ok(!swap.casters[1].granted.some((g) => g.id === 'spell:spell-1709'))
        assert.deepEqual(original.state.spellcasting, swap.state.spellcasting)
        assert.deepEqual(original.casters[1].granted, run('Animist', 3, { spellcasting, subclasses: subs([13, 16]) }).casters[1].granted)
    }],
    ['Fonte de classe ausente do resultado (sem tabela, catálogo carregando) nunca vira órfã', () => {
        // Sem tabela de vagas.
        const noTable = run('Bard', 3, { table: { classes: {} }, spellcasting: { class: { repertoire: { 1: [enfeeble] } } } })
        assert.ok(!codes(noTable).includes('SPELL_ORPHAN'))
        // Arquétipo com magia que o catálogo ainda não resolve: transitório, sem aviso.
        const warnings = []
        checkSpellChoices({ choices: {}, spellcasting: { 'archetype:bard': { repertoire: { 1: ['spell:spell-999999'] } } } }, [], spell, [], warnings, 2)
        assert.equal(warnings.length, 0)
    }],
    ['Campos que não valem para o tipo da fonte são avisados, não apagados, e a remoção é explícita', () => {
        const spellcasting = { class: { prepared: { 1: [enfeeble] }, spellbook: [enfeeble], repertoire: { 1: [enfeeble] } }, 'class:curriculum': { prepared: { 1: [enfeeble] } } }
        const snapshot = clone(spellcasting)
        const sorc = run('Sorcerer', 3, { spellcasting, subclasses: [entries.get('bloodline:bloodline-19')].filter(Boolean) })
        const mismatch = sorc.warnings.filter((w) => w.code === 'SPELL_FIELD_MISMATCH').map((w) => w.ref).sort()
        assert.deepEqual(mismatch, ['spells:class:field:curriculum', 'spells:class:field:prepared', 'spells:class:field:spellbook'])
        assert.deepEqual(spellcasting, snapshot)
        const cleared = clearSpellField(spellcasting, 'class', 'prepared')
        assert.equal(cleared.class.prepared, undefined)
        assert.deepEqual(cleared.class.repertoire, snapshot.class.repertoire)
        assert.equal(clearSpellField(spellcasting, 'class', 'curriculum')['class:curriculum'], undefined)
        assert.deepEqual(spellcasting, snapshot)
        const wiz = run('Wizard', 3, { spellcasting: { class: { repertoire: { 1: [enfeeble] }, signature: [enfeeble] } }, subclasses: [schools[0]] })
        assert.deepEqual(mismatchedFields(wiz.casters[0], { repertoire: { 1: [enfeeble] }, signature: [enfeeble] }), ['repertoire', 'signature'])
    }],
    ['Para conjurador preparado a concedida não entra no saldo de vagas; explicação diz que preparar ocupa vaga', () => {
        const r = run('Witch', 1, { subclasses: [entries.get('patron:patron-14')] })
        const rows = spellBalance(r.casters[0], r.state, spell)
        assert.ok(rows.every((x) => x.granted === 0))
        const note = explainCaster(r.casters[0], 1, (id) => id).find((n) => n.kind === 'grant')
        assert.match(note.text, /sem contar no limite|without counting toward its limit/)
        assert.match(note.text, /ocupa uma vaga|still uses a slot/)
        const bard = run('Bard', 1, { subclasses: [] })
        assert.ok(spellBalance(bard.casters[0], bard.state, spell).every((x) => x.granted === 0))
    }],
    // Psychic Dedication real do recorte (feat:feat-8391, espontânea e oculta; Dark Archive pg. 9 / Psychic Dedication na AON).
    ['Psychic Dedication real do recorte: fonte espontânea oculta; retirar vira órfã e restaurar reativa', () => {
        const dedication = byName('Psychic Dedication', 'feat')
        assert.equal(dedication.feat.casting.type, 'spontaneous')
        const state0 = { choices: {}, spellcasting: { 'archetype:psychic': { repertoire: { 0: ['spell:spell-1485'] } } } }
        const run2 = (taken) => {
            const state = clone(state0), pending = [], warnings = []
            const casters = compileArchetypeCasters(state, taken.map((entry) => ({ entry, slot: entry.id })),
                { level: 2, table: table.archetype, mod: { cha: 4 }, keyAttribute: 'cha', classByName: () => undefined }, pending, warnings, new Set())
            checkSpellChoices(state, casters, spell, pending, warnings, 2)
            return { casters, warnings }
        }
        const on = run2([dedication])
        assert.deepEqual([on.casters[0].key, on.casters[0].tradition, on.casters[0].type], ['archetype:psychic', 'occult', 'spontaneous'])
        assert.ok(!on.warnings.some((w) => ['SPELL_ORPHAN', 'SPELL_FIELD_MISMATCH'].includes(w.code)))
        assert.equal(run2([]).warnings.find((w) => w.code === 'SPELL_ORPHAN')?.ref, 'spells:orphan:archetype:psychic')
        assert.deepEqual(run2([dedication]).warnings, on.warnings)
    }],
    // Importados do elenco (public/characters): Woyd (Cleric) e Cerosqualhanthallas (arquétipo de Druid) trazem `spellbook`
    // gravado pela importação em fonte de lista inteira; isso não é campo errado. Nenhum dos 10 pode avisar órfã ou campo errado.
    ['Os 10 do elenco importados não geram SPELL_FIELD_MISMATCH nem SPELL_ORPHAN', async () => {
        const { buildRulesIndex } = await import('../src/modules/character-builder/engine/rulesIndex.ts')
        const { importPathbuilder } = await import('../src/modules/character-builder/engine/import.ts')
        const { compileBuild } = await import('../src/modules/character-builder/engine/compile.ts')
        const fixture = JSON.parse(readFileSync(new URL('./rules-data/fixture.json', import.meta.url), 'utf8')).lists
        const rules = buildRulesIndex(Object.values(fixture).filter(Array.isArray), fixture['core/languages'])
        const store = await import('../api/_lib/build-store.js')
        const mesaRules = { ...store.DEFAULT_MESA_RULES, variants: { ...store.DEFAULT_MESA_RULES.variants, freeArchetype: true, mythic: { enabled: true, progression: 'level' } } }
        const ctx = { mesaRules, rules, tables: fixture['core/tables'], classOptions: fixture['core/class-features'] }
        const files = readdirSync(new URL('../public/characters/', import.meta.url)).filter((x) => x.endsWith('.json'))
        assert.equal(files.length, 10)
        let sawBookInList = 0
        for (const file of files) {
            const b = JSON.parse(readFileSync(new URL(`../public/characters/${file}`, import.meta.url), 'utf8')).build
            const { state } = importPathbuilder(b, ctx)
            const out = compileBuild(state, ctx)
            const bad = out.warnings.filter((w) => w.code === 'SPELL_FIELD_MISMATCH' || w.code === 'SPELL_ORPHAN')
            assert.deepEqual(bad.map((w) => `${b.name}: ${w.code} ${w.ref}`), [])
            for (const c of out.casters) if (c.known?.kind === 'list' && (state.spellcasting[c.key]?.spellbook ?? []).length) sawBookInList++
        }
        assert.ok(sawBookInList >= 1, 'o elenco deveria ter ao menos um preparado de lista inteira com spellbook importado')
    }],
    // CD e ataque de fonte de arquétipo (Player Core pg. 403, https://2e.aonprd.com/Rules.aspx?ID=2292: uma graduação só em ataque
    // e CD de magia; por fonte só muda o atributo). Expected escrito à mão; `spellRank` é o `proficiency.spell` da compilação.
    ['CD de arquétipo usa a maior graduação (classe x arquétipo) e o atributo certo: Cerosqualhanthallas, Nathaniel e Loki', async () => {
        const { buildRulesIndex } = await import('../src/modules/character-builder/engine/rulesIndex.ts')
        const { importPathbuilder } = await import('../src/modules/character-builder/engine/import.ts')
        const { compileBuild } = await import('../src/modules/character-builder/engine/compile.ts')
        const fixture = JSON.parse(readFileSync(new URL('./rules-data/fixture.json', import.meta.url), 'utf8')).lists
        const rules = buildRulesIndex(Object.values(fixture).filter(Array.isArray), fixture['core/languages'])
        const store = await import('../api/_lib/build-store.js')
        const mesaRules = { ...store.DEFAULT_MESA_RULES, variants: { ...store.DEFAULT_MESA_RULES.variants, freeArchetype: true, mythic: { enabled: true, progression: 'level' } } }
        const ctx = { mesaRules, rules, tables: fixture['core/tables'], classOptions: fixture['core/class-features'] }
        const archetype = (file) => {
            const b = JSON.parse(readFileSync(new URL(`../public/characters/${file}`, import.meta.url), 'utf8')).build
            const { state } = importPathbuilder(b, ctx)
            const out = compileBuild(state, ctx)
            return { out, caster: out.casters.find((c) => c.key.startsWith('archetype:')), state }
        }
        // Cerosqualhanthallas: Ranger 10 (Expertise no 9º sobe a magia a especialista, https://2e.aonprd.com/Classes.aspx?ID=9),
        // Archetype Druid, Sab 18 (+4): CD = 10 + 10 (nível) + 4 (especialista) + 4 = 28; ataque +18.
        const ceros = archetype('cerosqualhanthallas10.json')
        assert.deepEqual([ceros.caster.key, ceros.caster.attribute, ceros.caster.dc, ceros.caster.attack], ['archetype:druid', 'wis', 28, 18])
        // Nathaniel: Magus 10 (Expert Spellcaster no 9º), Archetype Wizard, Int 19 (+4): 10 + 10 + 4 + 4 = 28; ataque +18.
        const nathaniel = archetype('nathaniel10.json')
        assert.deepEqual([nathaniel.caster.key, nathaniel.caster.attribute, nathaniel.caster.dc, nathaniel.caster.attack], ['archetype:wizard', 'int', 28, 18])
        // Loki: Magus 7 (treinado em magia), Archetype Psychic, Car 16 (+3), Int 14 (+2): satisfaz as duas; vale o maior, Car.
        // O atributo-chave do Magus (Int) não é o do arquétipo. Treinado: 10 + 7 + 2 + 3 = 22; ataque +12.
        const loki = archetype('loki7.json')
        assert.deepEqual([loki.caster.key, loki.caster.attribute, loki.caster.dc, loki.caster.attack], ['archetype:psychic', 'cha', 22, 12])
        assert.deepEqual(loki.caster.attributeChoice.options, ['int', 'cha'])
        // Ida e volta: escolher Int → exportar → importar mantém a escolha (CD 10 + 7 + 2 + 2 = 21; ataque +11).
        const { exportBuild } = await import('../src/modules/character-builder/engine/export.ts')
        const chosen = { ...loki.state, choices: { ...loki.state.choices, 'spell-attribute-psychic': { value: 'int' } } }
        const chosenOut = compileBuild(chosen, ctx)
        const asInt = chosenOut.casters.find((c) => c.key === 'archetype:psychic')
        assert.deepEqual([asInt.attribute, asInt.dc, asInt.attack], ['int', 21, 11])
        const sheet = exportBuild(chosen, chosenOut, { rules }).build
        const back = importPathbuilder(sheet, ctx, { reconcile: false }).state
        assert.deepEqual(back.choices['spell-attribute-psychic'], { value: 'int' })
        const backCaster = compileBuild(back, ctx).casters.find((c) => c.key === 'archetype:psychic')
        assert.deepEqual([backCaster.attribute, backCaster.dc, backCaster.attack], ['int', 21, 11])
        // Dedicação com atributo fixo não grava escolha na importação (Cerosqualhanthallas: Archetype Druid).
        const cerosBack = importPathbuilder(exportBuild(ceros.state, ceros.out, { rules }).build, ctx, { reconcile: false }).state
        assert.equal(cerosBack.choices['spell-attribute-druid'], undefined)
    }],
    // Fronteira: só Int satisfaz o pré-requisito "Intelligence +2 or Charisma +2" (Psychic Dedication, Dark Archive Remastered pg. 48,
    // https://2e.aonprd.com/Feats.aspx?ID=8391). Int +2, Car +1 e atributo-chave Car: vale Int, sem escolha, e a escolha guardada é ignorada.
    ['Psychic que só satisfaz por Int usa Int mesmo com o atributo-chave Car; empate e escolha do jogador', () => {
        const dedication = byName('Psychic Dedication', 'feat')
        const run3 = (mod, choices = {}, spellRank = 1) => {
            const warnings = []
            const [c] = compileArchetypeCasters({ choices, spellcasting: {} }, [{ entry: dedication, slot: 'd' }],
                { level: 4, table: table.archetype, mod, keyAttribute: 'cha', classByName: () => undefined, spellRank }, [], warnings, new Set())
            return { c, warnings }
        }
        const base = { str: 0, dex: 0, con: 0, int: 2, wis: 0, cha: 1 }
        const only = run3(base)
        assert.deepEqual([only.c.attribute, only.c.attributeChoice, only.c.dc], ['int', undefined, 10 + 4 + 2 + 2])
        const tie = run3({ ...base, cha: 2 })
        assert.equal(tie.c.attribute, 'cha')
        assert.deepEqual(tie.c.attributeChoice.options, ['int', 'cha'])
        assert.equal(run3({ ...base, cha: 2 }, { 'spell-attribute-psychic': { value: 'int' } }).c.attribute, 'int')
        // Escolha de atributo que não qualifica é ignorada.
        assert.equal(run3(base, { 'spell-attribute-psychic': { value: 'cha' } }).c.attribute, 'int')
        // Graduação: a da classe (especialista) vale, a do arquétipo sozinha seria treinada.
        assert.equal(run3(base, {}, 2).c.dc, 10 + 4 + 4 + 2)
        assert.equal(run3(base, {}, 0).c.rank, 1)
        // Nenhum qualifica: usa o maior do pré-requisito, nunca o atributo-chave, e avisa.
        const none = run3({ ...base, int: 1, cha: 0 })
        assert.equal(none.c.attribute, 'int')
        assert.ok(none.warnings.some((w) => w.code === 'ARCHETYPE_ATTRIBUTE' && w.level === 'warn'))
        // Escolha guardada que deixou de qualificar: aviso com ref no seletor, e a conta cai no que qualifica.
        const stale = run3(base, { 'spell-attribute-psychic': { value: 'cha' } })
        assert.equal(stale.c.attribute, 'int')
        assert.deepEqual(stale.warnings.filter((w) => w.code === 'SPELL_ATTRIBUTE_CHOICE').map((w) => [w.level, w.ref]), [['warn', 'spell-attribute-psychic']])
        assert.ok(spellWarningHelp('SPELL_ATTRIBUTE_CHOICE')?.fix)
        // Nenhum qualifica com as duas opções: o aviso aponta para o seletor.
        assert.equal(run3({ ...base, int: 1, cha: 1 }).warnings.find((w) => w.code === 'ARCHETYPE_ATTRIBUTE').ref, 'spell-attribute-psychic')
    }],
    ['Funções puras de trocar, repetir, tirar excesso e remover não mexem na entrada', () => {
        const prev = ['a', 'b', 'c']
        const keep = [...prev]
        assert.deepEqual(swapSpellAt(prev, 1, 'b', 'z', { unique: true }), { next: ['a', 'z', 'c'] })
        assert.equal(swapSpellAt(prev, 1, 'x', 'z', { unique: true }).refused, 'stale')
        assert.equal(swapSpellAt(prev, 1, 'b', 'c', { unique: true }).refused, 'duplicate')
        assert.deepEqual(swapSpellAt(prev, 1, 'b', 'c', { unique: false }).next, ['a', 'c', 'c'])
        assert.equal(swapSpellAt(prev, 1, 'b', 'g', { unique: true, granted: (id) => id === 'g' }).refused, 'granted')
        assert.deepEqual(copySpellAt(prev, 0, 4), ['a', 'b', 'c', 'a'])
        assert.deepEqual(copySpellAt(prev, 0, 3), prev)
        assert.deepEqual(trimSpells(['a', 'g', 'b', 'c'], 2, (id) => id === 'g'), ['a', 'g', 'b'])
        assert.deepEqual(trimSpells(prev, 5), prev)
        assert.deepEqual(prev, keep)
    }],
    ['Explicação por fonte cobre aprendizado, concessão, elevação, assinatura e restrição', () => {
        const wiz = run('Wizard', 3, { subclasses: [schools[0]] }).casters[0]
        const kinds = (c, lvl) => explainCaster(c, lvl, (id) => id).map((n) => n.kind)
        assert.deepEqual([...new Set(kinds(wiz, 3))], ['learn', 'heighten', 'restricted'])
        const bard = run('Bard', 3, { spellcasting: { class: { signature: [] } } }).casters[0]
        assert.ok(kinds(bard, 3).includes('signature'))
        const witch = run('Witch', 1, { subclasses: [entries.get('patron:patron-14')] }).casters[0]
        assert.ok(kinds(witch, 1).includes('grant'))
        const font = run('Cleric', 1, { deity: entries.get('deity:deity-279'), choices: { 'class-divine-font': { value: 'heal' } } }).casters[1]
        assert.ok(kinds(font, 1).includes('restricted'))
    }],
    ['Todo aviso de magia do motor tem causa e correção legíveis', () => {
        for (const code of ['SPELL_PREPARED_SIZE', 'SPELL_DUPLICATE', 'SPELL_RANK', 'SPELL_TRADITION', 'SPELL_NOT_KNOWN', 'SPELL_CURRICULUM', 'SPELL_FONT',
            'SIGNATURE_INVALID', 'REPERTOIRE_SIZE', 'SPELLBOOK_SIZE', 'HEIGHTEN_NO_GAIN', 'SPELL_ORPHAN']) {
            const help = spellWarningHelp(code)
            assert.ok(help?.cause && help.fix, code)
        }
    }],
]
let failures = 0
for (const [name, check] of cases) {
    try { await check(); console.log(`✓ ${name}`) } catch (error) { failures++; console.error(`✗ ${name}\n${error.message}`) }
}
if (failures) process.exitCode = 1
