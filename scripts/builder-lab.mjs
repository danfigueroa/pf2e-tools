// Laboratório do Criador: o catálogo publicado (com cópia em disco), um personagem que sobe sozinho até o nível pedido e as
// conferências, para os casos de regressão por classe (`builder-cases/`). Não grava nada no banco.
import assert from 'node:assert/strict'
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { register } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

register('./ts-loader.mjs', import.meta.url)

const { currentRulesVersion } = await import('../api/_lib/rules-core.js')
const { readPublishedRuleFile } = await import('../api/_lib/rules-store.js')
const { compileFromCatalog } = await import('../src/modules/character-builder/engine/catalog.ts')
const { advanceState } = await import('../src/modules/character-builder/engine/levelup.ts')
const { emptyBuildState, sanitizeBuildState } = await import('../src/modules/character-builder/sanitize.ts')
const { pickerEditions } = await import('../src/modules/character-builder/remaster.ts')
const { makeAutofill, slugOf } = await import('./builder-autofill.mjs')

export { pickerEditions, sanitizeBuildState, slugOf }
export const version = await currentRulesVersion()

// A versão publicada não muda: cada lista baixa uma vez e serve a todos os processos (mesma pasta do check-builder-grants).
const folder = join(tmpdir(), `pf2e-rules-${version}`)
mkdirSync(folder, { recursive: true })
const cache = new Map()
async function load(path) {
    const file = join(folder, `${path.replaceAll('/', '__')}.json`)
    if (existsSync(file)) return JSON.parse(readFileSync(file, 'utf8'))
    const data = await readPublishedRuleFile(version, `${path}.json`).catch(() => null)
    if (data) { writeFileSync(`${file}.${process.pid}`, JSON.stringify(data)); renameSync(`${file}.${process.pid}`, file) }
    return data
}
export const reader = { read: (p) => { if (!cache.has(p)) cache.set(p, load(p)); return cache.get(p) } }
/** Lista do catálogo pelo caminho: `core/classes`, `feats/class/champion`, `spells/focus`… */
export const list = async (path) => (await reader.read(path)) ?? []
/** A entrada vigente com esse nome; falha se não existir. */
/** Caminhos de lista do catálogo que passam no filtro (varrer todos os talentos). */
export const entryPaths = async (keep) => Object.keys((await reader.read('manifest')).files).map((p) => p.replace(/\.json$/, '')).filter(keep)

export async function find(path, name, type) {
    const hits = pickerEditions(await list(path), null).filter((e) => e.name === name && (!type || e.type === type))
    assert.ok(hits.length, `catálogo: "${name}" não está em ${path}`)
    return hits[0]
}
export const classes = pickerEditions(await list('core/classes'), null)

/** Compila um estado como a tela e o servidor: `{ compiled, sheet }`. */
export const compile = (state) => compileFromCatalog(sanitizeBuildState(state), { reader })

/** Estado cru da classe no nível, sem nenhuma escolha feita. */
export async function blank(className, level = 1, extra = {}) {
    const cls = classes.find((c) => c.name === className)
    assert.ok(cls, `classe ausente do catálogo: ${className}`)
    const base = emptyBuildState(`Teste ${className}`, version)
    return { ...base, level, class: { id: cls.id, keyAttribute: cls.class?.keyAttribute?.[0] },
        origin: { ...base.origin, ancestry: (await find('core/ancestries', 'Human')).id, heritage: (await find('core/heritages', 'Skilled Human')).id, background: (await find('core/backgrounds', 'Farmhand')).id }, ...extra }
}

/**
 * Personagem que sobe do 1º ao `level` pelo avanço de nível, com cada vaga preenchida. `plan` = { subclass: { <tipo>: nome },
 * attrs, skills, feats, dedication, deity, freeArchetype }. Devolve `{ state, compiled, sheet, levels }`; `levels[n]` é o nível n.
 */
export async function hero(className, level = 20, plan = {}) {
    const cls = classes.find((c) => c.name === className)
    let state = await blank(className)
    if (plan.freeArchetype) state = { ...state, options: { ...state.options, variants: { ...state.options?.variants, freeArchetype: true } } }
    if (plan.deity) state = { ...state, origin: { ...state.origin, deity: (await find('core/deities', plan.deity)).id } }
    const full = { ...plan, attrs: [...(plan.attrs ?? []), ...(cls.class?.keyAttribute ?? [])] }
    if (plan.dedication) Object.assign(full, { dedication: `${plan.dedication} Dedication`, archetypeList: `feats/archetype/${slugOf(plan.dedication)}`, classSlotDedication: !plan.freeArchetype })
    const fill = makeAutofill({ list, pickerEditions, plan: full })
    const levels = []
    for (let n = 1; n <= level; n++) {
        if (n > 1) {
            const step = advanceState(state, { from: n - 1, to: n, mode: 'milestone' })
            assert.ok(step.applied, `nível ${n}: avanço recusado (${step.reason})`)
            state = step.state
        }
        for (let pass = 0; pass < 4; pass++) {
            const next = await fill(state, (await compile(state)).compiled, n, className, { last: pass === 3 })
            const same = JSON.stringify(next) === JSON.stringify(state)
            state = next
            if (same) break
        }
        levels[n] = { state, ...(await compile(state)) }
    }
    return { ...levels[level], levels }
}

/** Troca escolhas num estado e recompila. */
export const choose = (state, choices) => compile({ ...state, choices: { ...state.choices, ...choices } })
