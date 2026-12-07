import { resolveItems, resolveSpecials } from '../api/_lib/feat-core.js'
import { resolveSpells } from '../api/_lib/spells-core.js'
import { readStoredDescriptions, writeStoredDescriptions } from '../api/_lib/description-store.js'
import { spooling } from './translation-spool.mjs'
import { classTermsKept, englishLeft, numbersOf, retranslateBlock, shortFieldEnglish } from './catalog-text-checks.mjs'

// Carga conferida contra o inglês: magias (`kind` spell, pelo nome), rituais (`kind` special, "Nome [ritual]"), itens
// (`kind` item) e as entradas avulsas da etapa 6 (companheiros, relíquias, ações, idiomas; `kind` special com a
// categoria). A chave é a do clique (`descriptionRequest`); nos nomes com dois IDs, a AON devolve a edição Remaster, a
// mesma do inglês gravado.
const RESOLVE = { spell: resolveSpells, item: resolveItems, special: resolveSpecials }

// Metadado que não passa pelo tradutor ou é número: fica fora da conferência de texto.
const META = new Set(['name', 'actions', 'category', 'sourceBook', 'className', 'matchedName', 'damage', 'damageType', 'castComponents'])
const textFields = (payload) => Object.keys(payload).filter((k) => typeof payload[k] === 'string' && !META.has(k) && payload[k].trim())
// Prosa que voltou igual ao inglês (o cache `translations` às vezes guarda o inglês como tradução).
const untranslated = (en, pt) => en === pt && en.length >= 40
const textOk = (en, pt, field = false) => typeof pt === 'string' && numbersOf(en) === numbersOf(pt) && classTermsKept(en, pt) && !untranslated(en, pt)
    && !englishLeft(pt, en) && !(field && shortFieldEnglish(pt, en, typeof field === 'string' ? field : ''))

const RITUAL_FIELDS = ['secondaryCasters', 'primaryCheck', 'secondaryChecks', 'range', 'area', 'targets', 'duration']

// O nome sem a etiqueta de categoria: o documento resolvido tem de ser o pedido, não um homônimo de outra categoria.
const baseName = (key) => key.replace(/ \[[a-z][a-z-]*(?:-\d+)*\]$/, '').toLowerCase()

/**
 * O inglês completo: o documento do nome pedido, com descrição, no ritual os campos próprios da AON (todo ritual tem
 * teste primário) e nenhum modelo de link da AON.
 */
function completeEnglish(payload, { ritual = false, key = null } = {}) {
    return typeof payload?.description === 'string' && payload.description.trim() && !payload.translationPending
        && !/(?:\.\.\.|…)\s*$/.test(payload.description) && (!ritual || typeof payload.primaryCheck === 'string')
        && !JSON.stringify(payload).includes('{{') && (!key || payload.name?.toLowerCase() === baseName(key))
}

/** O português do mesmo documento do inglês, com os mesmos números em cada campo e em cada efeito elevado. */
export function acceptable(en, pt, { ritual = false } = {}) {
    if (!completeEnglish(pt, { ritual }) || !completeEnglish(en, { ritual })) return false
    if (pt.name !== en.name || pt.sourceBook !== en.sourceBook || pt.level !== en.level || (pt.actions || '') !== (en.actions || '')
        || (pt.category ?? null) !== (en.category ?? null)) return false
    if (ritual && RITUAL_FIELDS.some((f) => Boolean(en[f]) !== Boolean(pt[f]))) return false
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
    let missing = false
    for (const paragraph of text.split('\n\n')) {
        const pieces = []
        for (const piece of chunks(paragraph)) {
            // A cadeia às vezes cai inteira por falha de rede ("fetch failed"); o trecho tenta de novo.
            let out = null
            for (let attempt = 0; attempt < (spooling() ? 1 : 3) && !out; attempt++) {
                const t = await retranslateBlock(piece, { field })
                if (t && textOk(piece, t, field)) out = t
            }
            // No spool, o trecho sem resposta já foi para a fila: segue para enfileirar os outros na mesma passada.
            if (!out && !spooling()) return null
            if (!out) missing = true
            pieces.push(out)
        }
        parts.push(pieces.join(' '))
    }
    return missing ? null : parts.join('\n\n')
}

/** Refaz por parágrafo, sem o cache de traduções, cada campo que perdeu número, classe ou ficou em inglês. */
async function repair(en, pt) {
    const { translationPending, ...fixed } = pt
    let missing = false
    for (const field of textFields(en)) {
        const meta = field !== 'description' && en.name
        if (textOk(en[field], pt[field], meta)) continue
        const out = await retranslate(en[field], meta)
        if (!out && !spooling()) return null
        if (!out) missing = true
        fixed[field] = out
    }
    const he = en.heightenedEntries ?? []
    if (he.length) {
        const hp = pt.heightenedEntries ?? []
        fixed.heightenedEntries = []
        for (const [i, h] of he.entries()) {
            const current = hp[i]?.level === h.level ? hp[i].text : null
            const text = textOk(h.text, current) ? current : await retranslate(h.text)
            if (!text && !spooling()) return null
            if (!text) missing = true
            fixed.heightenedEntries.push({ level: h.level, text })
        }
    }
    return missing ? null : fixed
}

export async function warmCatalogChecked(kind, names, { version, lang, list, coverage, limit, translate, ritual = false }) {
    const resolve = RESOLVE[kind]
    const stored = await readStoredDescriptions(version, lang, kind, names)
    const english = lang === 'pt' ? await readStoredDescriptions(version, 'en', kind, names) : null
    if (english) {
        const without = names.filter((n) => !completeEnglish(english[n], { ritual, key: n }))
        if (without.length && !coverage) throw new Error(`Grave o inglês antes: faltam ${without.length} em en (${without.slice(0, 5).join(' · ')})`)
    }
    const good = (name) => (english ? acceptable(english[name], stored[name], { ritual })
        : completeEnglish(stored[name], { ritual, key: name }))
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
            // No spool, lote ainda sem resposta não vai ao reparo: enfileiraria o mesmo texto duas vezes.
            const unanswered = spooling() && payload?.translationPending
            if (english && payload && !unanswered && !acceptable(english[name], payload, { ritual }) && payload.sourceBook === english[name].sourceBook) {
                payload = await repair(english[name], payload)
            }
            if (english ? !acceptable(english[name], payload, { ritual }) : !completeEnglish(payload, { ritual, key: name })) {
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
