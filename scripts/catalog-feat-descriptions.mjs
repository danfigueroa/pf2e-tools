import { resolveFeats } from '../api/_lib/feat-core.js'
import { readStoredDescriptions, writeStoredDescriptions } from '../api/_lib/description-store.js'
import { sameJson } from '../api/_lib/json.js'
import { descriptionRequest } from '../src/modules/character-builder/components/descriptionRequest.ts'
import { validCatalogDescription } from './catalog-special-descriptions.mjs'
import { classTermsKept, numbersOf, retranslateBlock } from './catalog-text-checks.mjs'

// Campos de texto que a tradução precisa preservar (números e nomes de classe); o resto é metadado em inglês.
const META = new Set(['name', 'actions', 'category', 'sourceBook', 'className', 'matchedName'])
const textFields = (payload) => Object.keys(payload).filter((k) => typeof payload[k] === 'string' && !META.has(k) && payload[k].trim())

/** A mesma edição da entrada do ID: a chave pelo nome pode guardar a versão legada ("Power Attack", Core Rulebook). */
const sameEdition = (a, b) => a?.sourceBook === b?.sourceBook && a?.level === b?.level && (a?.actions || '') === (b?.actions || '')

function keptFrom(english, pt) {
    return textFields(english).every((field) => typeof pt[field] === 'string'
        && numbersOf(english[field]) === numbersOf(pt[field]) && classTermsKept(english[field], pt[field]))
}

/**
 * Todos os talentos publicados, um por ID. O nome simples vira chave só quando é único no catálogo inteiro, porque a
 * Ficha do Pathbuilder pede pelo nome e um homônimo de outro livro trocaria a regra.
 */
export async function catalogFeatTargets(readList, paths, selected) {
    const byId = new Map()
    const chosen = new Set()
    for (const path of paths) {
        const list = await readList(path)
        for (const entry of Array.isArray(list) ? list : []) {
            if (!entry?.name || entry.homebrew || String(entry.id).startsWith('mesa:')) continue
            const id = entry.aon?.id
            if (!byId.has(id)) byId.set(id, entry)
            if (selected(path)) chosen.add(id)
        }
    }
    const counts = new Map()
    for (const entry of byId.values()) counts.set(entry.name.toLowerCase(), (counts.get(entry.name.toLowerCase()) ?? 0) + 1)
    return [...chosen].map((id) => {
        const entry = byId.get(id)
        return { entry, key: descriptionRequest(entry).name, alias: counts.get(entry.name.toLowerCase()) === 1 ? entry.name : null }
    })
}

// Prosa que voltou igual ao inglês: o cache `translations` guarda o inglês como tradução quando o lote devolve o trecho
// sem traduzir, e toda nova consulta lê o mesmo texto. A retradução por parágrafo não passa pelo cache.
const untranslated = (english, pt, field) => pt[field] === english[field] && english[field].length >= 40

/** Português de um talento cuja tradução perdeu número ou nome de classe, ou ficou em inglês: refaz por parágrafo com o glossário. */
async function repairPortuguese(english, pt) {
    const { translationPending, ...fixed } = pt
    for (const field of textFields(english)) {
        if (typeof pt[field] === 'string' && numbersOf(english[field]) === numbersOf(pt[field]) && classTermsKept(english[field], pt[field])
            && !untranslated(english, pt, field)) continue
        const parts = []
        for (const block of english[field].split('\n\n')) {
            const out = await retranslateBlock(block)
            if (!out || numbersOf(out) !== numbersOf(block) || !classTermsKept(block, out) || (out === block.trim() && block.length >= 40)) return null
            parts.push(out)
        }
        fixed[field] = parts.join('\n\n')
    }
    return fixed
}

export async function warmCatalogFeats(targets, { version, lang, list, coverage, limit, translate }) {
    const keys = targets.flatMap(({ key, alias }) => (alias ? [key, alias] : [key]))
    const stored = await readStoredDescriptions(version, lang, 'feat', keys)
    const english = lang === 'pt' ? await readStoredDescriptions(version, 'en', 'feat', targets.map(({ key }) => key)) : null
    // Aceitável para gravar: no português, a mesma edição do inglês do ID e os números e classes preservados.
    const acceptable = ({ entry, key }, payload) => validCatalogDescription(entry, payload)
        && (!english || (sameEdition(payload, english[key]) && keptFrom(english[key], payload)))
    // Em dia: a chave do ID aceitável; o nome simples, igual ao que está no ID (em inglês, o ID vem sempre da AON pelo ID).
    const good = (target, payload) => acceptable(target, payload)
        && (payload === stored[target.key] || (acceptable(target, stored[target.key]) && sameJson(payload, stored[target.key])))
    if (english) {
        const without = targets.filter(({ entry, key }) => !validCatalogDescription(entry, english[key]))
        if (without.length && coverage) console.log(`[${lang}/${list}] o inglês ainda falta em ${without.length} IDs; grave o inglês antes`)
        else if (without.length) throw new Error(`Grave o inglês antes: faltam ${without.length} IDs em en (${without.slice(0, 5).map((t) => t.key).join(' · ')})`)
    }

    const missingIds = targets.filter((t) => !good(t, stored[t.key]))
    const todo = targets.filter((t) => missingIds.includes(t) || (t.alias && !good(t, stored[t.alias])))
    const aliases = targets.filter((t) => t.alias)
    console.log(`[${lang}/${list}] ${targets.length - missingIds.length}/${targets.length} IDs; `
        + `${aliases.filter((t) => good(t, stored[t.alias])).length}/${aliases.length} nomes simples; ${todo.length} entradas com chave faltante`)
    if (coverage) {
        if (missingIds.length) console.log(`  ${missingIds.slice(0, 20).map(({ key }) => key).join(' · ')}`)
        return
    }

    const groupSize = lang === 'pt' ? 6 : 55
    const selected = todo.slice(0, limit)
    let written = 0
    const pending = []
    for (let i = 0; i < selected.length; i += groupSize) {
        const group = selected.slice(i, i + groupSize)
        // Reaproveita a tradução gravada pelo nome quando é a mesma edição e passou nas conferências.
        const reuse = new Map(english ? group.filter((t) => !good(t, stored[t.key]) && t.alias && acceptable(t, stored[t.alias])).map((t) => [t.key, stored[t.alias]]) : [])
        const lookup = group.filter((t) => !good(t, stored[t.key]) && !reuse.has(t.key))
        const resolved = lookup.length ? await resolveFeats(lookup.map(({ key }) => key), translate, lang) : []
        const fresh = new Map(lookup.map(({ key }, index) => [key, resolved[index]]))
        const bag = {}
        for (const target of group) {
            const { entry, key, alias } = target
            let payload = good(target, stored[key]) ? stored[key] : reuse.get(key) ?? fresh.get(key)
            const stuck = payload?.translationPending && textFields(english?.[key] ?? {}).some((f) => untranslated(english[key], payload, f))
            if (english && payload && (validCatalogDescription(entry, payload) || stuck) && sameEdition(payload, english[key])
                && (stuck || !keptFrom(english[key], payload))) {
                payload = await repairPortuguese(english[key], payload)
            }
            if (!acceptable(target, payload)) {
                pending.push(key)
                continue
            }
            for (const name of alias ? [key, alias] : [key]) if (!stored[name] || !sameJson(stored[name], payload)) bag[name] = payload
        }
        written += await writeStoredDescriptions(version, lang, 'feat', bag)
        console.log(`  ${Math.min(i + groupSize, selected.length)}/${selected.length} · ${written} chaves gravadas · ${pending.length} pendentes`)
    }
    if (pending.length) console.log(`  pendentes: ${pending.join(' · ')}`)
}
