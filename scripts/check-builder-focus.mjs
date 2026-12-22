// Magias de foco concedidas por classe, subclasse e talento (engine/focusGrants.gen.ts e focusChoices.ts).
import assert from 'node:assert/strict'
import { register } from 'node:module'
register('./ts-loader.mjs', import.meta.url)
const { focusGrants } = await import('../src/modules/character-builder/engine/spells.ts')
const { focusOptions } = await import('../src/modules/character-builder/engine/focusChoices.ts')
const { DOMAIN_SPELLS, MYSTERY_DOMAINS } = await import('../src/modules/character-builder/engine/domainSpells.gen.ts')

const id = (n) => `spell:spell-${n}`
const deity = (font, domains, alternateDomains) => ({ id: 'deity:x', name: 'X', deity: { font, domains, alternateDomains } })
const run = (sources, { level = 20, choices = {}, listed = [], ...context } = {}) => {
    const pending = []
    const rules = (key) => ({ id: key, name: key, remaster: true })
    const g = focusGrants({ choices, spellcasting: listed.length ? { focus: { repertoire: { 1: listed } } } : {} },
        sources.map((s) => typeof s === 'string' ? { aon: s, name: s, level: 0 } : { name: s.aon, level: 1, subclass: true, ...s }), level, rules, pending, new Set(), new Set(), undefined, context)
    return { ids: g.granted.map((x) => x.id), choices: g.choices, pending: pending.map((p) => p.key), options: Object.fromEntries(g.choices.map((c) => [c.key, c.options])) }
}
const iomedae = deity(['heal'], ['Confidence', 'Might', 'Truth', 'Zeal'], ['Duty'])

// Champion (Player Core 2 pg. 86): a magia de devoção segue a fonte divina da divindade.
const devotion = (d) => run(['class-feature-873'], { deity: d }).options['focus-choice:class-feature-873'].toSorted()
assert.deepEqual(devotion(iomedae), [id(2047), id(2049)])
assert.deepEqual(devotion(deity(['harm'], [])), [id(2048), id(2049)])
assert.deepEqual(devotion(deity(['heal', 'harm'], [])), [id(2047), id(2048), id(2049)])
assert.deepEqual(devotion(undefined), [id(2047), id(2048), id(2049)])
assert.deepEqual(run(['class-feature-873'], { deity: iomedae, choices: { 'focus-choice:class-feature-873': { id: id(2047) } } }).ids, [id(2047)])
// A escolha que a divindade não permite volta a pendência.
assert.deepEqual(run(['class-feature-873'], { deity: iomedae, choices: { 'focus-choice:class-feature-873': { id: id(2048) } } }).pending, ['focus-choice:class-feature-873'])
// Ficha importada com a magia na lista de foco: responde sozinha.
const old = run(['class-feature-873'], { deity: iomedae, listed: [id(2047)] })
assert.deepEqual([old.pending, old.choices[0].listed, old.ids], [[], true, [id(2047)]])

// Domínios: a inicial é escolhida; a avançada sai do domínio que já se tem.
const zeal = { 'focus-choice:feat-5883': { id: DOMAIN_SPELLS.zeal[0] } }
assert.equal(run(['feat-5883'], { deity: iomedae }).options['focus-choice:feat-5883'].length, 4)
assert.deepEqual(run(['feat-5902', 'feat-5883'], { deity: iomedae }).pending, ['focus-choice:feat-5883'])
assert.deepEqual(run(['feat-5902', 'feat-5883'], { deity: iomedae, choices: zeal }).ids, DOMAIN_SPELLS.zeal)
assert.deepEqual(run(['feat-7595'], { deity: iomedae }).options['focus-choice:feat-7595'], [DOMAIN_SPELLS.duty[0]])
// Talento repetido: uma vaga por vez, sem oferecer a magia que já se tem.
const twice = run(['feat-4644', 'feat-4644'], { deity: iomedae, choices: { 'focus-choice:feat-4644': { id: DOMAIN_SPELLS.zeal[0] } } })
assert.deepEqual([twice.pending, twice.options['focus-choice:feat-4644:2'].includes(DOMAIN_SPELLS.zeal[0])], [['focus-choice:feat-4644:2'], false])
// O nome legado do domínio vale o revisado; todo domínio de mistério tem magia.
assert.deepEqual(DOMAIN_SPELLS.void, DOMAIN_SPELLS.nothingness)
for (const list of Object.values(MYSTERY_DOMAINS)) for (const d of list) assert.ok(DOMAIN_SPELLS[d], d)
assert.deepEqual(run([{ aon: 'mystery-16' }, 'feat-6059']).options['focus-choice:feat-6059'], ['dust', 'fire', 'star', 'sun'].map((d) => DOMAIN_SPELLS[d][0]))

// Druid: toda ordem dá a sua magia (Player Core pp. 125–126). Order Magic: a da ordem de Order Explorer.
for (const [n, spell] of [[8, 1855], [9, 1856], [10, 1860], [11, 1862], [12, 1856], [13, 2442]]) assert.deepEqual(run([{ aon: `druidic-order-${n}` }]).ids, [id(spell)])
assert.deepEqual(run([{ aon: 'druidic-order-8' }, 'feat-4726'], { orders: ['druidic-order-10'] }).ids, [id(1855), id(1860)])

// Ranger: as iniciais no primeiro talento, e a cada degrau as novas primeiro.
assert.equal(run(['feat-4862']).options['focus-choice:feat-4862'].includes(id(1866)), false)
assert.deepEqual(run(['feat-4890']).options['focus-choice:feat-4890'].slice(0, 2), [id(1872), id(1873)])

// Dedicação multiclasse: a subclasse só dá a magia com o talento que a concede, e a avançada com o dela.
const school = { dedication: ['bloodline-19'] }
const line = run([{ aon: 'bloodline-19' }], { level: 1 }).ids
assert.equal(line.length, 1)
assert.deepEqual(run(['feat-6225'], school).ids, [])
assert.deepEqual(run(['feat-6228'], school).ids, line)
// O talento de um tipo não sobe a subclasse de outro.
assert.deepEqual(run([{ aon: 'bloodline-19' }, 'feat-6063']).ids, line)
assert.equal(run([{ aon: 'bloodline-19' }, 'feat-6099']).ids.length, 2)
assert.equal(focusOptions('feat-1', { subclasses: [], dedication: [], orders: [], remaster: () => true }, new Set()), null)
console.log('Magias de foco: devoção, domínios, ordens, wardens e dedicações conferidos.')
