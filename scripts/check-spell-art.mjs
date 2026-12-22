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
