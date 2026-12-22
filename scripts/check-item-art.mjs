// Usa o mesmo resolvedor da Ficha e do Criador. --complete confere o recorte integral da AON.
import { register } from 'node:module'
import { readFileSync, readdirSync } from 'node:fs'
import { createHash } from 'node:crypto'
import assert from 'node:assert/strict'

register('./ts-loader.mjs', import.meta.url)
const { portraitIndex, portraitPath } = await import('../src/components/item-portraits/lookup.ts')
const catalog = JSON.parse(readFileSync('scripts/rules-data/item-art.json'))
const dictionary = JSON.parse(readFileSync('src/components/item-portraits/index.json'))
const total = 9971
const ids = new Set()
const percent = new Intl.NumberFormat('pt-BR', { style: 'percent', minimumFractionDigits: 2 })
const coverage = () => [ids.size, 'de', total, 'IDs', '(' + percent.format(ids.size / total) + ')'].join(' ')
const images = new Set()
for (const [i, [name, , entries, aliases]] of catalog.entries()) {
  for (const [id, original] of entries) {
    assert(!ids.has(id), id)
    ids.add(id)
    assert.equal(portraitIndex(dictionary, original, id), i, original + ' ' + id)
  }
  for (const alias of [name, ...aliases ?? []]) {
    assert.equal(portraitIndex(dictionary, alias), i, alias)
  }
  if (process.argv.includes('--batches') && ((i + 1) % 100 === 0 || i + 1 === catalog.length)) {
    console.log('Lote', Math.ceil((i + 1) / 100), '·', coverage())
  }
  const file = readFileSync('public' + portraitPath(i))
  assert.equal(file.toString('ascii', 8, 16), 'WEBPVP8 ', name)
  for (const offset of [26, 28]) assert.equal(file.readUInt16LE(offset), 180, name)
  const hash = createHash('sha256').update(file).digest('hex')
  assert(!images.has(hash), name)
  images.add(hash)
}
for (const index of Object.values(dictionary)) assert(catalog[index])
assert.equal(readdirSync('public/item-art', { recursive: true }).filter(s => s.endsWith('.webp')).length, catalog.length)
if (process.argv.includes('--complete')) {
  assert.equal(ids.size, total)
  assert.equal(catalog.length, 5095)
}
console.log(images.size, 'retratos conferidos ·', coverage())
