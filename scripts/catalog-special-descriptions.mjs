import { resolveSpecials } from '../api/_lib/feat-core.js'
import { readStoredDescriptions, writeStoredDescriptions } from '../api/_lib/description-store.js'
import { descriptionRequest } from '../src/modules/character-builder/components/descriptionRequest.ts'
import { specialLookupName } from '../src/modules/character-viewer/sharedClassFeatures.ts'

/** O ID é a chave da carga. As chaves sem ID só recebem dados quando identificam uma única entrada. */
export function catalogDescriptionTargets(entries) {
    const targets = entries.map((entry) => {
        const key = `${entry.name} [${entry.aon.id}]`
        const aliases = new Set([descriptionRequest(entry).name, `${entry.name} [${entry.type}]`])
        if (entry.type === 'class-feature') {
            aliases.add(specialLookupName({ class: entry.classOption?.class }, entry.name))
        }
        aliases.delete(key)
        return { entry, key, aliases: [...aliases] }
    })
    const counts = new Map()
    for (const { aliases } of targets) for (const name of aliases) {
        const folded = name.toLowerCase()
        counts.set(folded, (counts.get(folded) ?? 0) + 1)
    }
    return targets.map((target) => ({ ...target, aliases: target.aliases.filter((name) => counts.get(name.toLowerCase()) === 1) }))
}

export function validCatalogDescription(entry, payload) {
    return typeof payload?.name === 'string' && payload.name.trim() === entry.name.trim() && payload.category === entry.type && !payload.translationPending
        && typeof payload.description === 'string' && payload.description.trim() && !/(?:\.\.\.|…)\s*$/.test(payload.description)
}

export async function warmCatalogSpecials(entries, { version, lang, list, coverage, limit, translate }) {
    const targets = catalogDescriptionTargets(entries)
    const stored = await readStoredDescriptions(version, lang, 'special', targets.flatMap(({ key, aliases }) => [key, ...aliases]))
    const todo = targets.filter(({ entry, key, aliases }) =>
        !validCatalogDescription(entry, stored[key]) || aliases.some((name) => !validCatalogDescription(entry, stored[name])))
    const missingIds = targets.filter(({ entry, key }) => !validCatalogDescription(entry, stored[key]))
    console.log(`[${lang}/${list}] ${targets.length - missingIds.length}/${targets.length} IDs; ${todo.length} entradas com chave faltante`)
    if (coverage) {
        if (missingIds.length) console.log(`  ${missingIds.slice(0, 20).map(({ key }) => key).join(' · ')}`)
        return
    }

    const groupSize = lang === 'pt' ? 6 : 55
    const selected = todo.slice(0, limit)
    for (let i = 0; i < selected.length; i += groupSize) {
        const group = selected.slice(i, i + groupSize)
        const lookup = group.filter(({ entry, key }) => !validCatalogDescription(entry, stored[key]))
        const resolved = await resolveSpecials(lookup.map(({ key }) => key), translate, lang)
        const newByKey = new Map(lookup.map(({ key }, index) => [key, resolved[index]]))
        const bag = {}
        for (const { entry, key, aliases } of group) {
            const payload = newByKey.get(key) ?? stored[key]
            if (!validCatalogDescription(entry, payload)) {
                console.log(`  ${key} · descrição pendente`)
                continue
            }
            for (const name of [key, ...aliases]) if (!validCatalogDescription(entry, stored[name])) bag[name] = payload
        }
        const saved = await writeStoredDescriptions(version, lang, 'special', bag)
        console.log(`  ${Math.min(i + groupSize, selected.length)}/${selected.length} · ${saved} chaves gravadas`)
    }
}
