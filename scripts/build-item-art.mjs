// Converte o inventário de manutenção num dicionário compacto para a interface.
import { readFileSync, writeFileSync } from 'node:fs'
import { register } from 'node:module'
register('./ts-loader.mjs', import.meta.url)
const { itemKey } = await import('../src/components/item-portraits/lookup.ts')
const catalog = JSON.parse(readFileSync(new URL('./rules-data/item-art.json', import.meta.url)))
const byName = new Map()
const byId = new Map()
for (const [i, [name, , entries, aliases]] of catalog.entries()) {
  for (const [id, original] of entries) {
    byName.set(itemKey(original), i)
    byId.set(id, [itemKey(original), i])
  }
  for (const alias of aliases ?? []) byName.set(itemKey(alias), i)
  byName.set(itemKey(name), i)
}
// Nomes atuais têm prioridade sobre aliases antigos. Só homônimos precisam da chave por ID.
catalog.forEach(([name], i) => byName.set(itemKey(name), i))
for (const [id, [name, index]] of byId) if (byName.get(name) !== index) byName.set(id, index)
const target = new URL('../src/components/item-portraits/index.json', import.meta.url)
writeFileSync(target, JSON.stringify(Object.fromEntries(byName), null, 2) + '\n')
