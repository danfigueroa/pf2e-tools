// Cliente das fatias versionadas (src/services/tableState.ts) com fetch simulado, sem rede nem banco.
//   node scripts/check-combat-sync.mjs
import { register } from 'node:module'
import assert from 'node:assert/strict'
register('./ts-loader.mjs', import.meta.url)
const store = new Map()
globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) }
globalThis.window = globalThis; globalThis.location = new URL('http://localhost/?mesa=arton-1515'); globalThis.history = { replaceState() {} }; globalThis.document = { visibilityState: 'visible', addEventListener() {} }
const posts = []
let server = { hp: { data: { current: 30 }, updatedAt: 100 } }
globalThis.fetch = async (url, init) => {
  if (!init || init.method !== 'POST') return { ok: true, status: 200, json: async () => ({ fields: server, storeReady: true }) }
  const body = JSON.parse(init.body); posts.push(body)
  await new Promise(r => setTimeout(r, 30))
  const cur = server[body.field]
  if (body.base !== undefined && (cur?.updatedAt ?? 0) !== body.base) return { ok: false, status: 409, json: async () => ({ data: cur?.data, updatedAt: cur?.updatedAt }) }
  const updatedAt = Math.max(Date.now(), (cur?.updatedAt ?? 0) + 1); server[body.field] = { data: body.data, updatedAt }
  return { ok: true, status: 200, json: async () => ({ ok: true, updatedAt, storeReady: true }) }
}
const ts = await import('../src/services/tableState.ts')
await ts.loadCharacter('teste')
const conflicts = []; ts.onConflict((s, f) => conflicts.push(f))
ts.saveField('teste', 'hp', { current: 25 })
await new Promise(r => setTimeout(r, 1500))
assert.equal(posts.at(-1).base, 100)
// Edição durante a subida: a segunda sai depois, sobre a versão que a primeira gravou.
ts.saveField('teste', 'hp', { current: 20 })
await new Promise(r => setTimeout(r, 1000))
ts.flushPending(); ts.saveField('teste', 'hp', { current: 15 }); await ts.flushPending()
await new Promise(r => setTimeout(r, 1500))
assert.equal(conflicts.length, 0, 'não conflita consigo mesmo')
assert.equal(server.hp.data.current, 15)
// Outro aparelho grava: a edição daqui é recusada e a tela volta ao valor da mesa.
server.hp = { data: { current: 50 }, updatedAt: server.hp.updatedAt + 10 }
ts.saveField('teste', 'hp', { current: 10 }); await ts.flushPending()
assert.deepEqual(conflicts, ['hp'])
assert.equal(server.hp.data.current, 50)
assert.equal(ts.readLocal('teste', 'hp').current, 50)
// Fatia sem versão segue a última vence.
ts.saveField('teste', 'slots', { a: 1 }); await ts.flushPending()
assert.equal(posts.at(-1).base, undefined)
console.log('Versão das fatias no cliente OK')
process.exit(0)
