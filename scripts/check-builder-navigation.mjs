// Decisões, contagem e retomada do Criador sem rede nem banco.
// A ordem é um percurso de interface. Player Core p. 17 (AON Rules 2027) permite qualquer ordem.
import assert from 'node:assert/strict'
import { register } from 'node:module'

register('./ts-loader.mjs', import.meta.url)

const { applicableSteps, pendingCount, pendingGroups, resolveStep, tabOf } =
  await import('../src/modules/character-builder/tabs.ts')

export function checkBuilderNavigation() {
  const withoutMagic = applicableSteps({ magic: false, companion: false })
  assert.deepEqual(withoutMagic, ['start', 'origin', 'class', 'attributes', 'progression', 'skills', 'equipment', 'details', 'review'])
  assert.equal(resolveStep('spells', withoutMagic), 'equipment')
  assert.equal(resolveStep('companions', withoutMagic), 'details')
  assert.equal(resolveStep('actions', withoutMagic), 'start')
  assert.equal(resolveStep('summary', withoutMagic), 'start')
  assert.equal(resolveStep('review', withoutMagic), 'review')
  assert.equal(withoutMagic.at(-2), 'details')
  const withDependencies = applicableSteps({ magic: true, companion: true })
  assert.equal(resolveStep('companions', withDependencies), 'companions')
  assert.equal(resolveStep('spells', withDependencies), 'spells')
  assert.equal(withDependencies[withDependencies.indexOf('companions') + 1], 'details')

  for (const [key, level, tab] of [
    ['class-divine-font', 1, 'spells'],
    ['class-deity', 1, 'class'],
    ['archetype-feat-2', 2, 'class'],
    ['archetype-feat-4', 4, 'progression'],
    ['class-choice:patron', 1, 'class'],
    ['class-choice:epithet:2', 3, 'progression'],
    ['innate:feat:1', 1, 'spells'],
    ['innate-tradition:feat:1', 1, 'spells'],
    ['spell-tradition-sorcerer', 2, 'spells'],
    ['abp-skills', 6, 'skills'],
    ['companion:animal', 1, 'companions'],
  ]) assert.equal(tabOf(key, level), tab, key)

  const decisions = [
    { key: 'skills-int-5', level: 5, missing: 5 },
    { key: 'spells:class:0', level: 1, missing: 3 },
    { key: 'boosts-1', level: 1, missing: 4 },
    { key: 'class-skill-1', level: 1, missing: 2 },
  ]
  assert.equal(pendingCount(decisions), 14)
  assert.equal(pendingCount(decisions, 'skills'), 7)
  assert.deepEqual(pendingGroups(decisions).map(({ level, tab }) => [level, tab]),
    [[1, 'attributes'], [1, 'skills'], [1, 'spells'], [5, 'skills']])
  assert.equal(pendingCount(decisions.filter(({ key }) => key !== 'boosts-1')), 10)
}

if (import.meta.url === new URL(process.argv[1] ?? '', 'file:').href) {
  checkBuilderNavigation()
  console.log('OK navegação, agrupamento e contagem de vagas do Criador')
}
