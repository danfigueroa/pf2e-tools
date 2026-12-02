import { resolveSpecials } from '../api/_lib/feat-core.js'
import { resolveSpells } from '../api/_lib/spells-core.js'
import { readStoredDescriptions, writeStoredDescriptions } from '../api/_lib/description-store.js'
import { classTermsKept, englishLeft, numbersOf, retranslateBlock, shortFieldEnglish } from './catalog-text-checks.mjs'

// Magias (`kind` spell, pelo nome) e rituais (`kind` special, "Nome [ritual]"). A chave é o nome porque é o que a Ficha
// e o Criador pedem; nos 24 nomes com dois IDs, a AON devolve a edição Remaster, a mesma do inglês gravado.

// Metadado que não passa pelo tradutor ou é número: fica fora da conferência de texto.
const META = new Set(['name', 'actions', 'category', 'sourceBook', 'className', 'matchedName', 'damage', 'damageType', 'castComponents'])
const textFields = (payload) => Object.keys(payload).filter((k) => typeof payload[k] === 'string' && !META.has(k) && payload[k].trim())
// Prosa que voltou igual ao inglês (o cache `translations` às vezes guarda o inglês como tradução).
const untranslated = (en, pt) => en === pt && en.length >= 40
const textOk = (en, pt, field = false) => typeof pt === 'string' && numbersOf(en) === numbersOf(pt) && classTermsKept(en, pt) && !untranslated(en, pt)
    && !englishLeft(pt, en) && !(field && shortFieldEnglish(pt, en, typeof field === 'string' ? field : ''))

const RITUAL_FIELDS = ['secondaryCasters', 'primaryCheck', 'secondaryChecks', 'range', 'area', 'targets', 'duration']

/** O inglês completo: descrição, no ritual os campos próprios da AON (todo ritual tem teste primário) e nenhum modelo de link da AON. */
function completeEnglish(kind, payload) {
    return typeof payload?.description === 'string' && payload.description.trim() && !payload.translationPending
        && !/(?:\.\.\.|…)\s*$/.test(payload.description) && (kind !== 'special' || typeof payload.primaryCheck === 'string')
        && !JSON.stringify(payload).includes('{{')
}

/** O português do mesmo documento do inglês, com os mesmos números em cada campo e em cada efeito elevado. */
export function acceptable(kind, en, pt) {
    if (!completeEnglish(kind, pt) || !completeEnglish(kind, en)) return false
    if (pt.name !== en.name || pt.sourceBook !== en.sourceBook || pt.level !== en.level || (pt.actions || '') !== (en.actions || '')) return false
    if (kind === 'special' && RITUAL_FIELDS.some((f) => Boolean(en[f]) !== Boolean(pt[f]))) return false
    if (!textFields(en).every((f) => textOk(en[f], pt[f], f !== 'description' && en.name))) return false
    const he = en.heightenedEntries ?? [], hp = pt.heightenedEntries ?? []
    return he.length === hp.length && he.every((h, i) => hp[i].level === h.level && textOk(h.text, hp[i].text))
}

// Bloco gigante (o Avatar lista a forma de cada divindade num parágrafo de ~54 mil caracteres) estoura todos os modelos:
// vai em trechos cortados no fim de frase ou de item.
const CHUNK = 2500
function chunks(block) {
    if (block.length <= CHUNK) return [block]
    const out = []
    let rest = block
    while (rest.length > CHUNK) {
        const head = rest.slice(0, CHUNK)
        const cut = Math.max(head.lastIndexOf('. '), head.lastIndexOf('; '))
        const at = cut > CHUNK / 2 ? cut + 1 : head.lastIndexOf(' ')
        out.push(rest.slice(0, at).trim())
        rest = rest.slice(at).trim()
    }
    return rest ? [...out, rest] : out
}

async function retranslate(text, field = false) {
    const parts = []
    for (const paragraph of text.split('\n\n')) {
        const pieces = []
        for (const piece of chunks(paragraph)) {
            // A cadeia às vezes cai inteira por falha de rede ("fetch failed"); o trecho tenta de novo.
            let out = null
            for (let attempt = 0; attempt < 3 && !out; attempt++) {
                const t = await retranslateBlock(piece, { field })
                if (t && textOk(piece, t, field)) out = t
            }
            if (!out) return null
            pieces.push(out)
        }
        parts.push(pieces.join(' '))
    }
    return parts.join('\n\n')
}

/** Refaz por parágrafo, sem o cache de traduções, cada campo que perdeu número, classe ou ficou em inglês. */
async function repair(en, pt) {
    const { translationPending, ...fixed } = pt
    for (const field of textFields(en)) {
        const meta = field !== 'description' && en.name
        if (textOk(en[field], pt[field], meta)) continue
        const out = await retranslate(en[field], meta)
        if (!out) return null
        fixed[field] = out
    }
    const he = en.heightenedEntries ?? []
    if (he.length) {
        const hp = pt.heightenedEntries ?? []
        fixed.heightenedEntries = []
        for (const [i, h] of he.entries()) {
            const current = hp[i]?.level === h.level ? hp[i].text : null
            const text = textOk(h.text, current) ? current : await retranslate(h.text)
            if (!text) return null
            fixed.heightenedEntries.push({ level: h.level, text })
        }
    }
    return fixed
}

export async function warmCatalogSpells(kind, names, { version, lang, list, coverage, limit, translate }) {
    const resolve = kind === 'spell' ? resolveSpells : resolveSpecials
    const stored = await readStoredDescriptions(version, lang, kind, names)
    const english = lang === 'pt' ? await readStoredDescriptions(version, 'en', kind, names) : null
    if (english) {
        const without = names.filter((n) => !completeEnglish(kind, english[n]))
        if (without.length && !coverage) throw new Error(`Grave o inglês antes: faltam ${without.length} em en (${without.slice(0, 5).join(' · ')})`)
    }
    const good = (name) => (english ? acceptable(kind, english[name], stored[name]) : completeEnglish(kind, stored[name]))
    const todo = names.filter((n) => !good(n))
    console.log(`[${lang}/${list}] ${names.length - todo.length}/${names.length} completas; ${todo.length} pendentes`)
    if (coverage) {
        if (todo.length) console.log(`  ${todo.slice(0, 30).join(' · ')}`)
        return
    }
    const groupSize = lang === 'pt' ? 6 : 24
    const selected = todo.slice(0, limit)
    let written = 0
    const pending = []
    for (let i = 0; i < selected.length; i += groupSize) {
        const group = selected.slice(i, i + groupSize)
        const resolved = await resolve(group, translate, lang)
        const bag = {}
        for (const [index, name] of group.entries()) {
            let payload = resolved[index]
            if (english && payload && !acceptable(kind, english[name], payload) && payload.sourceBook === english[name].sourceBook) {
                payload = await repair(english[name], payload)
            }
            if (english ? !acceptable(kind, english[name], payload) : !completeEnglish(kind, payload)) {
                pending.push(name)
                continue
            }
            // O tradutor às vezes devolve acento decomposto (c + cedilha combinante), que busca por texto não acha.
            bag[name] = JSON.parse(JSON.stringify(payload).normalize('NFC'))
        }
        written += await writeStoredDescriptions(version, lang, kind, bag)
        console.log(`  ${Math.min(i + groupSize, selected.length)}/${selected.length} · ${written} gravadas · ${pending.length} pendentes`)
    }
    if (pending.length) console.log(`  pendentes: ${pending.join(' · ')}`)
}
