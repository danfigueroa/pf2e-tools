// O motor publica o texto canônico e só as traduções usadas naquele bloco. Assim a Ficha
// pode trocar de idioma sem recompilar escolhas, importar o motor nem traduzir nomes da mesa.
import { tr } from '../../../i18n'
import type { SpecialCompanionResult } from '../../../pathbuilder/companionBlock'

const portuguese = new Map<string, string>()

export function canonicalCompanionText(pt: string, en: string) {
    if (pt !== en) portuguese.set(en, pt)
    return en
}

/** O lado português de um texto canônico já registrado, para compor outro. */
export const portugueseCompanionText = (en: string) => portuguese.get(en) ?? en

export function localizeCompanion(result: SpecialCompanionResult) {
    const block = result.block
    if (block) {
        const texts = [...block.features, ...block.strikes.map((s) => s.name), ...(block.senses ?? [])]
        block.pt = Object.fromEntries(texts.filter((s) => portuguese.has(s)).map((s) => [s, portuguese.get(s)!]))
    }
    const label = (s: string) => tr(portuguese.get(s) ?? s, s)
    for (const option of result.options) {
        if (option.key === 'invest-weapon') continue
        option.label = label(option.label)
        option.values = option.values.map((v) => ({ ...v, label: label(v.label) }))
    }
    result.notes = result.notes?.map(label)
}
