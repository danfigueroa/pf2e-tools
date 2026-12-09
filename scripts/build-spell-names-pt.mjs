// Atualiza os nomes de exibição em português com o catálogo publicado. Preserva as traduções já revisadas no arquivo.
// node --env-file=.env scripts/build-spell-names-pt.mjs           (magias e rituais → spellNames.pt.json)
// node --env-file=.env scripts/build-spell-names-pt.mjs --items   (itens → itemNames.pt.json)
// `--spool <pasta>`: traduz pela fila em disco em vez de Gemini/Groq (scripts/translation-spool.mjs).
import { readFile, writeFile } from 'node:fs/promises'
import { runChainedPrompt, hasTranslationKey } from '../api/_lib/aon.js'
import { currentRulesVersion } from '../api/_lib/rules-core.js'
import { readPublishedRuleFile } from '../api/_lib/rules-store.js'

const ITEMS = process.argv.includes('--items')
const cli = process.argv.slice(2)
const SPOOL = cli.includes('--spool') ? cli[cli.indexOf('--spool') + 1] : null
if (SPOOL) await (await import('./translation-spool.mjs')).installSpool(SPOOL)
const output = new URL(`../src/modules/character-builder/components/${ITEMS ? 'itemNames' : 'spellNames'}.pt.json`, import.meta.url)
const previous = JSON.parse(await readFile(output, 'utf8').catch((e) => {
    if (e.code === 'ENOENT') return '{}'
    throw e
}))
const version = await currentRulesVersion()
const manifest = await readPublishedRuleFile(version, 'manifest.json')
const paths = Object.keys(manifest.files).filter((path) => path.startsWith(ITEMS ? 'items/' : 'spells/'))
const lists = await Promise.all(paths.map((path) => readPublishedRuleFile(version, `${path}.json`)))
const names = [...new Set(lists.flat().filter((e) => ITEMS ? !e.homebrew : e.type === 'spell' || e.type === 'ritual').map((e) => e.name))].sort()
if (!names.length) throw new Error(ITEMS ? 'Catálogo sem itens' : 'Catálogo sem magias ou rituais')
const missing = names.filter((name) => !Object.hasOwn(previous, name))
if (missing.length && !hasTranslationKey()) throw new Error('Sem chave de tradução')

function decode(text, length) {
    try {
        const data = JSON.parse(String(text ?? '').trim().replace(/^```(?:json)?\s*|\s*```$/gi, ''))
        return Array.isArray(data) && data.length === length && data.every((name) => typeof name === 'string' &&
            name.trim() === name && name.length > 0 && name.length <= 120 && !/[\r\n<>*]/.test(name)) ? data : null
    } catch { return null }
}

const ITEM_PROMPT = (batch) => `Traduza os nomes de itens de Pathfinder 2e para português brasileiro. Traduza o sentido, mantendo nomes próprios de pessoas, lugares, deuses e organizações. Use linguagem natural e concisa, como numa loja de RPG. Mantenha os parênteses e os números do original. Convenções: Minor = Mínimo(a), Lesser = Menor, Moderate = Moderado(a), Greater = Maior, Major = Superior, True = Verdadeiro(a), sempre no fim e entre parênteses (Greater Bomb = Bomba (Maior)), Potion = Poção, Elixir = Elixir, Scroll = Pergaminho, Wand = Varinha, Staff = Cajado, Talisman = Talismã, Oil = Óleo, Rune = Runa, Striking = Impactante, Impactful = Impacto, Lance = Lança de Justa, Scythe = Gadanha, Sickle = Foice, Resilient = Resiliente, Reinforcing = Reforçador(a), Healing Potion = Poção de Cura, Adventurer's Pack = Kit de Aventureiro, Backpack = Mochila, Longsword = Espada Longa, Shortsword = Espada Curta, Full Plate = Armadura de Placas Completa, Nth-rank Scroll = Pergaminho de Rank N, Aeon Stone = Pedra Éon, Bane = Ruína, Robes = Túnica. Materiais: Adamantine = Adamante, Cold Iron = Ferro Frio, Silver = Prata, Dawnsilver = Prata-da-Aurora, Duskwood = Madeira-do-Crepúsculo, Orichalcum = Oricalco, Sovereign Steel = Aço Soberano; Djezet, Noqual, Siccatite e Inubrix ficam como estão. Qualidade: Low-Grade = Baixa Qualidade, Standard-Grade = Qualidade Padrão, High-Grade = Alta Qualidade, Sterling = Refinado, Type III = Tipo III. Buckler = Broquel, Blinders = Antolhos, (5th-rank spell) = (magia de rank 5). Palavra ambígua tem o sentido de objeto ou equipamento (Animal Blind = Esconderijo de Caça, Pack = kit, Draft = poção). Use sempre a mesma tradução para a mesma palavra. Retorne apenas um array JSON de ${batch.length} strings, na mesma ordem da entrada, sem índices, explicações ou marcação.\n\n${JSON.stringify(batch)}`

async function translate(batch) {
    const prompt = ITEMS ? ITEM_PROMPT(batch) : `Traduza os títulos de magias e rituais de Pathfinder 2e para português brasileiro. Traduza o sentido do título, mantendo nomes próprios de pessoas e lugares. Use linguagem natural e concisa. Convenções: Cantrip = Truque, Fireball = Bola de Fogo, Force Barrage = Barragem de Força, Heal = Curar, Harm = Ferir, Void = Vazio. Retorne apenas um array JSON de ${batch.length} strings, na mesma ordem da entrada, sem índices, explicações ou marcação.\n\n${JSON.stringify(batch)}`
    const response = await runChainedPrompt(prompt, { clean: false, maxTokens: 4096, validate: (text) => !!decode(text, batch.length) })
    const translations = decode(response, batch.length)
    if (translations) {
        for (const [j, name] of batch.entries()) previous[name] = translations[j]
    } else if (batch.length > 1 && (!SPOOL || response)) {
        // Na fila, sem resposta ainda é só "esperando": dividir enfileiraria o mesmo lote em metades.
        const half = Math.ceil(batch.length / 2)
        await translate(batch.slice(0, half))
        await translate(batch.slice(half))
    }
}

for (let i = 0; i < missing.length; i += 50) {
    await translate(missing.slice(i, i + 50))
    const sorted = Object.fromEntries(Object.entries(previous).sort(([a], [b]) => a < b ? -1 : a === b ? 0 : 1))
    await writeFile(output, JSON.stringify(sorted, null, 2) + '\n')
    console.log(`${names.filter((name) => Object.hasOwn(previous, name)).length}/${names.length} títulos disponíveis`)
}
const unresolved = names.filter((name) => !Object.hasOwn(previous, name))
if (unresolved.length && SPOOL) {
    console.log(`Faltam ${unresolved.length} títulos; responda a fila e rode de novo.`)
    process.exit(0)
}
if (unresolved.length) throw new Error(`Faltam ${unresolved.length} títulos: ${unresolved.join(', ')}`)
console.log(`${names.length} nomes cobertos no catálogo ${version}`)
