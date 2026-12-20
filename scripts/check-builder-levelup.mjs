// Assistente de evolução (plano 3A). Fontes: Player Core pg. 29 (Leveling Up, https://2e.aonprd.com/Rules.aspx?ID=2065:
// 1.000 XP por nível, subtraia 1.000 e guarde o excedente), GM Core pg. 56–57 (https://2e.aonprd.com/Rules.aspx?ID=2647:
// rápido 800, médio 1.000, lento 1.200; avanço por história sem XP), Player Core pg. 440 (retreino,
// https://2e.aonprd.com/Rules.aspx?ID=2447) e Player Core pg. 94 (troca de repertório ao subir).
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { register } from 'node:module'

register('./ts-loader.mjs', import.meta.url)

const lu = await import('../src/modules/character-builder/engine/levelup.ts')
const { planAdvance } = await import('../src/modules/character-builder/components/levelPlan.ts')
const { compileBuild } = await import('../src/modules/character-builder/engine/compile.ts')
const { buildRulesIndex } = await import('../src/modules/character-builder/engine/rulesIndex.ts')
const { emptyBuildState, sanitizeBuildState } = await import('../api/_lib/build-sanitize.js')
const clientSanitize = await import('../src/modules/character-builder/sanitize.ts')
const { lists } = JSON.parse(readFileSync(new URL('./rules-data/fixture.json', import.meta.url), 'utf8'))
const fighter = lists['core/classes'].find((entry) => entry.name === 'Fighter' && entry.remaster)

const feat = (id, name) => ({
    id: 'feat:levelup-' + id, type: 'feat', name, level: 1, remaster: true, rarity: 'common', traits: ['Fighter', 'Skill'],
    aon: { id: 'levelup-' + id }, source: { id: 'mesa', name: 'Teste' }, rules: [], prerequisites: { text: '' },
})
const a = feat('a', 'Levelup A')
const b = feat('b', 'Levelup B')
const ctx = {
    rules: buildRulesIndex([...Object.values(lists).filter(Array.isArray), [a, b]], lists['core/languages']),
    tables: lists['core/tables'], classOptions: lists['core/class-features'],
}
const at = (level, xp = 0, choices = {}) => ({ ...emptyBuildState('Evolução', ''), level, xp, class: { id: fighter.id, keyAttribute: 'str' }, choices })
let n = 0
const ok = (name, fn) => { fn(); n++ }

// --- XP: abaixo, no limite, acima, vários níveis, teto, limiar configurado -------------------------------------
ok('abaixo do limiar: nada sobe e faltam 1', () => {
    const p = lu.xpPlan(3, 999)
    assert.deepEqual([p.earned, p.reachable, p.newLevel, p.remaining, p.toNext], [0, 0, 3, 999, 1])
})
ok('no limite: 1000 paga 1 nível e zera', () => {
    const p = lu.xpPlan(3, 1000)
    assert.deepEqual([p.reachable, p.newLevel, p.remaining, p.toNext], [1, 4, 0, 0])
})
ok('acima: 1500 paga 1 e guarda 500 (Player Core pg. 29)', () => {
    const p = lu.xpPlan(3, 1500)
    assert.deepEqual([p.reachable, p.remaining], [1, 500])
})
ok('vários níveis: 3250 paga 3 e sobram 250', () => {
    const p = lu.xpPlan(5, 3250)
    assert.deepEqual([p.reachable, p.newLevel, p.remaining], [3, 8, 250])
})
ok('teto 20: do 19 com 5000 sobe 1 e fica com 4000; no 20 nada', () => {
    assert.deepEqual([lu.xpPlan(19, 5000).newLevel, lu.xpPlan(19, 5000).remaining], [20, 4000])
    const p = lu.xpPlan(20, 5000)
    assert.deepEqual([p.reachable, p.newLevel, p.remaining, p.capped], [0, 20, 5000, true])
})
ok('limiar da mesa: rápido 800 e lento 1200 (GM Core pg. 57)', () => {
    assert.equal(lu.xpPlan(1, 800, 800).reachable, 1)
    assert.equal(lu.xpPlan(1, 1000, 1200).reachable, 0)
    assert.equal(lu.xpPlan(1, 1200, 1200).reachable, 1)
})
ok('progressionOf lê a regra da mesa e tem padrão', () => {
    assert.deepEqual(lu.progressionOf(null), { mode: 'xp', xpPerLevel: 1000 })
    assert.deepEqual(lu.progressionOf({ progression: { mode: 'milestone', xpPerLevel: 800 } }), { mode: 'milestone', xpPerLevel: 800 })
})

// --- Avanço: débito único, marcos, recusas ----------------------------------------------------------------------
ok('XP debita o limiar e guarda o excedente', () => {
    const r = lu.advanceState(at(2, 1500), { from: 2, to: 3, mode: 'xp' })
    assert.deepEqual([r.applied, r.state.level, r.state.xp, r.debited], [true, 3, 500, 1000])
})
ok('múltiplos níveis debitam o total e addXp soma antes', () => {
    const r = lu.advanceState(at(2, 900), { from: 2, to: 5, mode: 'xp', addXp: 2300 })
    assert.deepEqual([r.state.level, r.state.xp], [5, 200])
})
ok('XP insuficiente recusa sem mexer no estado', () => {
    const s = at(2, 999)
    const r = lu.advanceState(s, { from: 2, to: 3, mode: 'xp' })
    assert.deepEqual([r.applied, r.reason, r.state], [false, 'xp', s])
})
ok('marco sobe sem débito, mesmo sem XP', () => {
    const r = lu.advanceState(at(2, 40), { from: 2, to: 4, mode: 'milestone', addXp: 600 })
    assert.deepEqual([r.applied, r.state.level, r.state.xp, r.debited], [true, 4, 40, 0])
})
ok('nunca debita duas vezes: reaplicar o mesmo pedido, inclusive depois de recarregar, não faz nada', () => {
    const req = { from: 2, to: 3, mode: 'xp' }
    const once = lu.advanceState(at(2, 1500), req)
    const reloaded = JSON.parse(JSON.stringify(once.state))
    const twice = lu.advanceState(reloaded, req)
    assert.deepEqual([twice.applied, twice.reason, twice.state.xp, twice.state.level], [false, 'stale', 500, 3])
})
ok('alvo fora da faixa (igual, abaixo, 21) é recusado', () => {
    for (const to of [2, 1, 21, 2.5]) assert.equal(lu.advanceState(at(2, 9999), { from: 2, to, mode: 'xp' }).reason, 'range')
})
ok('teto 20: não passa do 20 nem com XP de sobra', () => {
    assert.equal(lu.advanceState(at(20, 9999), { from: 20, to: 21, mode: 'xp' }).applied, false)
    assert.equal(lu.advanceState(at(19, 9999), { from: 19, to: 20, mode: 'xp' }).state.level, 20)
})

// --- Comparação por nível: ganhos, decisões e consequências ---------------------------------------------------------
const original = at(1, 0, { 'class-feat-2': { id: a.id }, 'class-feat-4': { id: b.id } })
const snapshot = JSON.stringify(original)
const plan = planAdvance(original, ctx, 5)
ok('planAdvance percorre cada nível intermediário e não altera o rascunho', () => {
    assert.deepEqual(plan.steps.map((s) => s.level), [2, 3, 4, 5])
    assert.equal(JSON.stringify(original), snapshot)
})
ok('o nível 2 do Fighter pede talento de classe e o 3 pede talento geral', () => {
    assert.ok(!plan.steps[0].asks.some((x) => x.key === 'class-feat-2'), 'vaga já preenchida')
    assert.ok(plan.steps[1].asks.some((x) => x.key === 'general-feat-3'), 'general-feat-3')
    assert.ok(plan.totalAsks >= 4)
})
ok('os números que sobem aparecem (PV) e o total junta o caminho', () => {
    assert.ok(plan.steps.every((s) => s.stats.some((d) => d.label === 'PV' || d.label === 'HP')), 'PV sobe todo nível')
    const hp = plan.total.find((d) => d.label === 'PV' || d.label === 'HP')
    assert.ok(Number(hp.to) > Number(hp.from))
})
ok('a prévia é a mesma compilação que o avanço produz', () => {
    const real = compileBuild({ ...original, level: 5 }, ctx)
    assert.equal(plan.steps.at(-1).pendingCount, real.pending.length)
})
ok('independe da ordem das chaves do JSON', () => {
    const shuffled = { ...original, choices: Object.fromEntries(Object.entries(original.choices).reverse()) }
    assert.deepEqual(planAdvance(shuffled, ctx, 5).steps.map((s) => [s.level, s.asks.length, s.pendingCount]), plan.steps.map((s) => [s.level, s.asks.length, s.pendingCount]))
})

// --- Redução, reavanço e desfazer com dependências ---------------------------------------------------------------
const full = compileBuild({ ...at(4, 0, original.choices), level: 20 }, ctx)
ok('reduzir preserva as escolhas de nível acima e as lista', () => {
    const s4 = at(4, 0, original.choices)
    const r = lu.reduceState(s4, 2, { full })
    assert.equal(r.applied, true)
    assert.deepEqual(r.state.choices, s4.choices)
    assert.deepEqual(r.preserved, [{ key: 'class-feat-4', level: 4 }])
    assert.equal(r.state.level, 2)
})
ok('reavançar devolve exatamente a compilação anterior', () => {
    const s4 = at(4, 0, original.choices)
    const down = lu.reduceState(s4, 2, { full }).state
    const up = lu.advanceState(down, { from: 2, to: 4, mode: 'milestone' }).state
    assert.deepEqual(compileBuild(up, ctx).taken.map((t) => [t.slot, t.entry.id]), compileBuild(s4, ctx).taken.map((t) => [t.slot, t.entry.id]))
})
ok('desfazer um avanço por XP: devolve o XP só quando pedido', () => {
    const paid = lu.advanceState(at(2, 1500), { from: 2, to: 3, mode: 'xp' }).state
    assert.equal(lu.reduceState(paid, 2, { full }).state.xp, 500)
    assert.equal(lu.reduceState(paid, 2, { full, refundXp: true }).state.xp, 1500)
})
ok('reduzir não sobe, nem vai a 0 nem ao nível atual', () => {
    for (const to of [4, 5, 0, 1.5]) assert.equal(lu.reduceState(at(4), to, { full }).applied, false)
})

// --- Correção, troca no avanço e retreino --------------------------------------------------------------------------
ok('correção histórica vale desde o nível original e só pede o GM se já foi publicada', () => {
    const draft = lu.changePolicy('correction', { currentLevel: 7, slotLevel: 2 })
    assert.deepEqual([draft.effectiveLevel, draft.needsGm, draft.allowed], [2, false, true])
    assert.equal(lu.changePolicy('correction', { currentLevel: 7, slotLevel: 2, published: true }).needsGm, true)
})
ok('troca no avanço: só espontâneo, uma por nível, vale do nível novo (Player Core pg. 94)', () => {
    const swap = lu.changePolicy('advance-swap', { currentLevel: 5 })
    assert.deepEqual([swap.effectiveLevel, swap.needsGm, swap.allowed], [5, false, true])
    assert.equal(lu.changePolicy('advance-swap', { currentLevel: 5, spontaneous: false }).allowed, false)
})
ok('retreino: vale do nível atual, exige o GM, 1 semana; classe e atributos bloqueados (Player Core pg. 440)', () => {
    const r = lu.changePolicy('retrain', { currentLevel: 6, slotKey: 'class-feat-2' })
    assert.deepEqual([r.effectiveLevel, r.needsGm, r.allowed], [6, true, true])
    assert.ok(r.downtime)
    for (const slotKey of ['boosts-5', 'background-skill', 'class']) assert.equal(lu.changePolicy('retrain', { currentLevel: 6, slotKey }).allowed, false, slotKey)
    assert.notEqual(lu.changePolicy('retrain', { currentLevel: 6, slotKey: 'class-choice:order' }).downtime, r.downtime)
})
ok('recordChange guarda o retreino no histórico, igual no cliente e no servidor', () => {
    const s = lu.recordChange(at(6), { kind: 'retrain', by: 'GM', slot: 'class-feat-2', level: 6, note: 'um recesso', at: '2026-12-18T10:00:00.000Z' })
    assert.equal(s.history.length, 1)
    assert.match(s.history[0].note, /class-feat-2/)
    assert.deepEqual(sanitizeBuildState(s).history, s.history)
    assert.deepEqual(clientSanitize.sanitizeBuildState(s).history, s.history)
})

// --- Persistência: o XP e o nível sobrevivem ao sanitizador dos dois lados ----------------------------------------------
ok('xp e nível passam pelo sanitizador (rascunho antigo sem mudança)', () => {
    const s = lu.advanceState(at(2, 1500), { from: 2, to: 3, mode: 'xp' }).state
    for (const sanitize of [sanitizeBuildState, clientSanitize.sanitizeBuildState]) {
        const out = sanitize(JSON.parse(JSON.stringify(s)))
        assert.deepEqual([out.level, out.xp], [3, 500])
    }
})

// --- Decisões novas × dívidas antigas (auditoria 2, Player Core pg. 29): pela chave e pela variação de `missing` ------------
ok('mago 4 → 5: só o rank 3 e o acréscimo do grimório são novos; os ranks 0–2 continuam em aberto', () => {
    const wiz = lists['core/classes'].find((e) => e.name === 'Wizard' && e.remaster)
    const step = planAdvance({ ...emptyBuildState('W', ''), level: 4, class: { id: wiz.id, keyAttribute: 'int' } }, ctx, 5).steps[0]
    const asks = Object.fromEntries(step.asks.map((x) => [x.key, x.missing]))
    const carried = Object.fromEntries(step.carried.map((x) => [x.key, x.missing]))
    assert.equal(asks['spells:class:3'], 2)
    for (const k of ['spells:class:0', 'spells:class:1', 'spells:class:2']) { assert.ok(!(k in asks), k); assert.ok(carried[k] > 0, k) }
    assert.equal(asks['spells:class:book:spells'], 2)
    assert.ok(carried['spells:class:book:spells'] > 0)
    assert.ok(!('class-feat-4' in asks) && carried['class-feat-4'] === 1, 'vaga do 4º não é decisão do 5º')
})

console.log(`Evolução de nível: ${n} conferências ok.`)
