// Entrada do Criador (3C): guia de classes, sugestões por conceito, troca de classe sem perda e guiado × livre. Sem rede.
//   node scripts/check-builder-entry.mjs
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { register } from 'node:module'

register('./ts-loader.mjs', import.meta.url)

const guide = await import('../src/modules/character-builder/classGuide.ts')
const { entryStep, guideParams, resolveStep, applicableSteps } = await import('../src/modules/character-builder/tabs.ts')
const { compileBuild } = await import('../src/modules/character-builder/engine/compile.ts')
const { buildRulesIndex } = await import('../src/modules/character-builder/engine/rulesIndex.ts')
const { emptyBuildState } = await import('../api/_lib/build-sanitize.js')

const fixture = JSON.parse(readFileSync(new URL('./rules-data/fixture.json', import.meta.url), 'utf8')).lists
const classes = fixture['core/classes']
const remaster = classes.filter((c) => c.remaster)
const named = (name) => remaster.find((c) => c.name === name) ?? classes.find((c) => c.name === name)
const rules = buildRulesIndex(Object.values(fixture).filter(Array.isArray), fixture['core/languages'])
const base = (over = {}) => ({ ...emptyBuildState('Teste', fixture.version ?? ''), ...over })

export function checkBuilderEntry() {
  // 1. Dado do guia × catálogo: o atributo-chave citado da página da classe é o do catálogo.
  for (const entry of remaster) {
    const g = guide.CLASS_GUIDE[entry.name]
    assert.ok(g, entry.name)
    assert.deepEqual([...g.key].sort(), [...(entry.class?.keyAttribute ?? [])].sort(), `atributo-chave de ${entry.name}`)
    assert.ok(g.source.aon > 0 && g.source.page > 0 && g.source.book, `fonte de ${entry.name}`)
    assert.ok(g.roles.length > 0 && g.why, `papel de ${entry.name}`)
  }
  for (const name of ['Fighter', 'Wizard', 'Cleric', 'Rogue']) assert.ok(guide.CLASS_GUIDE[name], name)

  // 2. Complexidade e magia vêm do catálogo.
  const level = (name) => guide.classProfile(named(name)).complexity.level
  assert.equal(level('Fighter'), 'low')
  assert.equal(level('Barbarian'), 'low')
  assert.equal(level('Cleric'), 'medium')
  assert.equal(level('Wizard'), 'high')
  assert.equal(level('Animist'), 'high')
  assert.equal(guide.classProfile(named('Wizard')).magic.kind, 'prepared')
  assert.equal(guide.classProfile(named('Fighter')).magic.kind, 'none')

  // 3. Sugestões: filtram e ordenam, e não escolhem nada (a função é pura e não recebe o estado).
  const profiles = remaster.map(guide.classProfile)
  const names = (filter) => guide.suggestClasses(profiles, filter).map((s) => s.profile.name)
  assert.equal(names(guide.NO_FILTER).length, profiles.length)
  const front = names({ ...guide.NO_FILTER, roles: ['frontline'] })
  assert.ok(front.includes('Champion') && front.includes('Barbarian') && !front.includes('Wizard'))
  const noMagicLow = names({ roles: [], magic: 'without', complexity: 'low' })
  assert.ok(noMagicLow.includes('Fighter') && !noMagicLow.includes('Wizard') && !noMagicLow.includes('Cleric'))
  assert.deepEqual(names({ roles: ['control'], magic: 'without', complexity: 'low' }).filter((n) => n === 'Wizard'), [])
  assert.deepEqual(names({ roles: ['control'], magic: 'any', complexity: 'any' }).includes('Wizard'), true)
  assert.equal(guide.suggestClasses(profiles, { roles: [], magic: 'with', complexity: 'low' }).every((s) => s.profile.magic.kind !== 'none'), true)
  // Quem casa mais papéis vem antes.
  const two = guide.suggestClasses(profiles, { roles: ['frontline', 'damage'], magic: 'any', complexity: 'any' })
  assert.ok(two[0].matched.length === 2)

  // 4. Início vazio × personagem experiente × retomada por URL.
  const fresh = base()
  assert.equal(guide.hasContent(fresh), false)
  assert.equal(entryStep(null, guide.hasContent(fresh)), null)
  const fighter = named('Fighter')
  const veteran = base({ class: { id: fighter.id } })
  assert.equal(guide.hasContent(veteran), true)
  assert.equal(entryStep(null, true), 'origin')
  assert.equal(entryStep('class', true), 'class')
  assert.equal(entryStep('start', true), 'start')
  const steps = applicableSteps({ magic: false, companion: false })
  assert.equal(resolveStep(entryStep(null, false), steps), 'start')
  assert.equal(resolveStep(entryStep(null, true), steps), 'origin')
  assert.equal(resolveStep('attributes', steps), 'attributes')

  // 5. Guiado × livre no mesmo rascunho: só a query muda e o resto dela fica.
  const url = new URLSearchParams('subir=1&x=2')
  const g1 = guideParams(url, 'class')
  assert.equal(g1.get('guiado'), '1'); assert.equal(g1.get('passo'), 'class'); assert.equal(g1.get('x'), '2')
  const free = guideParams(g1, null)
  assert.equal(free.has('guiado'), false); assert.equal(free.has('passo'), false); assert.equal(free.get('subir'), '1')
  assert.equal(guideParams(free, 'class').toString(), g1.toString())
  assert.equal(url.has('guiado'), false, 'não muda a query de entrada')

  // 6. Troca de classe sem perda silenciosa.
  const feat = fixture['feats/class/fighter'].find((f) => f.level === 1)
  assert.ok(feat, 'talento de Fighter nível 1 no recorte')
  const state = base({ class: { id: fighter.id, keyAttribute: 'str' }, choices: { 'class-feat-1': { id: feat.id }, 'boosts-1': { boosts: ['str', 'dex', 'con', 'wis'] } } })
  const wizard = named('Wizard')
  const sw = guide.switchClass(state, wizard, classes, (id) => rules.get(id))
  assert.equal(sw.state.class.id, wizard.id)
  assert.deepEqual(sw.state.choices, state.choices, 'as escolhas ficam intactas')
  assert.equal(sw.state.class.keyAttribute, undefined)
  assert.deepEqual(sw.keyAttribute, { from: 'str', to: undefined, lost: true })
  assert.deepEqual(sw.kept.map((k) => [k.key, k.id, k.owner]), [['class-feat-1', feat.id, 'Fighter']])
  // Voltar restaura: as mesmas escolhas e nada guardado de outra classe.
  const back = guide.switchClass(sw.state, fighter, classes, (id) => rules.get(id))
  assert.deepEqual(back.kept, [])
  assert.deepEqual(back.state.choices, state.choices)
  // Atributo-chave que a classe nova aceita se mantém (Fighter → Champion: str ou dex).
  assert.equal(guide.switchClass(state, named('Champion'), classes, (id) => rules.get(id)).state.class.keyAttribute, 'str')
  // Escolha de classe desconhecida do índice não vira acusação falsa.
  assert.deepEqual(guide.foreignClassChoices({ choices: { 'class-feat-1': { id: 'feat:feat-0' } } }, wizard, classes, (id) => rules.get(id)), [])
  // O motor segue compilando a classe nova com a escolha antiga no estado, sem derrubar nem apagar nada.
  const out = compileBuild(sw.state, { rules })
  assert.equal(out.keyAttribute, 'int')
  assert.deepEqual(Object.keys(sw.state.choices).sort(), Object.keys(state.choices).sort())
}

if (import.meta.url === new URL(process.argv[1] ?? '', 'file:').href) {
  checkBuilderEntry()
  console.log('OK entrada do Criador: guia de classes, sugestões, troca de classe e guiado × livre')
}
