// Sem argumentos, usa os presets. --published consulta as mesas em modo de leitura.
import { register } from 'node:module'
import { readdirSync, readFileSync } from 'node:fs'
import assert from 'node:assert/strict'

register('./ts-loader.mjs', import.meta.url)
const { parseCharacterJson } = await import('../src/pathbuilder/types.ts')
const { characterSpellNames } = await import('../src/modules/character-viewer/spellNames.ts')
const { spellArt } = await import('../src/modules/character-viewer/spellArt.ts')

const names = new Set()
function collect(json) {
  for (const name of characterSpellNames(parseCharacterJson(json))) names.add(name)
}

if (process.argv.includes('--published')) {
  const { MESAS } = await import('../src/services/mesa.ts')
  const { listSheets, readSheet } = await import('../api/_lib/sheet-store.js')
  for (const { id } of MESAS) {
    for (const { slug } of await listSheets(id)) collect((await readSheet(id, slug)).json)
  }
} else {
  const base = new URL('../public/characters/', import.meta.url)
  for (const file of readdirSync(base).filter(f => f.endsWith('.json'))) {
    collect(JSON.parse(readFileSync(new URL(file, base), 'utf8')))
  }
}

assert(names.size > 0, 'Nenhuma magia encontrada')
const key = name => JSON.stringify(spellArt(name))
const missing = [...names].filter(name => key(name) === key(''))
assert.deepEqual(missing, [], 'Magias sem arte própria')
assert.equal(new Set([...names].map(key)).size, names.size, 'Recorte repetido')
console.log(`${names.size} magias com recortes distintos.`)

// O inventário inclui os nomes anteriores e o livro de cada ID importado da AON.
const { panels, aliases } = await import('../src/modules/character-viewer/spellPanels.ts')
const inventory = JSON.parse(readFileSync(new URL('./rules-data/spell-art.json', import.meta.url)))
const catalog = new Map(inventory.map(([name, , , ids]) => [name, ids]))
const drawn = new Set()
const positions = new Set()
const lookup = name => JSON.stringify(spellArt(name.replace(/^ritual:/, ''), name.startsWith('ritual:')))
for (const [panel, names] of panels.entries()) {
  const image = readFileSync(new URL(`../public/spell-art/${panel}.webp`, import.meta.url))
  assert.equal(image.toString('ascii', 8, 16), 'WEBPVP8 ')
  assert.equal(image.readUInt16LE(26), 900)
  assert.equal(image.readUInt16LE(28), 900)
  assert(names.length > 0 && names.length <= 25)
  for (const [i, name] of names.entries()) {
    assert(catalog.has(name) && !drawn.has(name), name)
    const point = JSON.parse(lookup(name))
    assert.equal(point.sheet, panel + 5)
    assert(Math.abs(point.x - (10 + 20 * (i % 5))) < 5, name)
    assert(Math.abs(point.y - (10 + 20 * Math.floor(i / 5))) < 5, name)
    const half = 50 / (point.zoom ?? 5.5)
    assert(half > 6 && half <= 10, name)
    for (const center of [point.x, point.y]) assert(center >= half && center <= 100 - half, name)
    drawn.add(name)
  }
}
for (const [alias, name] of Object.entries(aliases)) {
  assert(catalog.has(name) && !catalog.has(alias), alias)
  assert.equal(lookup(alias), lookup(name), alias)
}
for (const name of catalog.keys()) {
  const pos = lookup(name)
  if (pos === key('')) continue
  assert(!positions.has(pos), name)
  positions.add(pos)
}
console.log(`${positions.size}/${catalog.size} retratos do catálogo e ${Object.keys(aliases).length} nomes anteriores.`)
if (process.argv.includes('--complete')) assert.equal(positions.size, catalog.size)
