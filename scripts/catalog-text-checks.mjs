import { runChainedPrompt } from '../api/_lib/aon.js'

/** Os números de um texto, em ordem, para conferir que a tradução não perdeu nem trocou nenhum. */
export const numbersOf = (text) => (text.match(/\d+/g) ?? []).sort().join(',')

// O nome da classe fica em inglês ou no termo das páginas de classe já gravadas. O preâmbulo do tradutor não fixa esses
// nomes e mudá-lo trocaria a chave de todo o cache `translations`; por isso o glossário mora só nesta carga.
const CLASS_PT = {
    alchemist: 'alquimist', animist: 'animist', barbarian: 'bárbar', bard: 'bard', champion: 'campe', cleric: 'clérig',
    commander: 'comandante', druid: 'druid', exemplar: 'exemplar', fighter: 'guerreir|combatente', guardian: 'guardi',
    gunslinger: 'pistoleir', inventor: 'inventor', investigator: 'investigador', kineticist: 'cineticista', magus: 'magus',
    monk: 'monge', oracle: 'oráculo', psychic: 'psíquic', ranger: 'patrulheir', rogue: 'ladin', sorcerer: 'feiticeir',
    summoner: 'invocador', swashbuckler: 'espadachi', thaumaturge: 'taumaturg', witch: 'brux', wizard: 'mag[oa]s?\\b',
}
const count = (text, re) => text.match(re)?.length ?? 0
export const classTermsKept = (english, pt) => Object.entries(CLASS_PT).every(([name, stem]) =>
    count(pt, new RegExp(`\\b(?:${name}|${stem})`, 'gi')) >= count(english, new RegExp(`\\b${name}(?:e?s)?\\b`, 'gi')))
const GLOSSARY = Object.keys(CLASS_PT).join(', ')

// Tradução parcial ("até the next time você make…"): palavra funcional inglesa minúscula fora dos nomes próprios mantidos
// em inglês (sequência de Maiúsculas, como "Arrest its Fall" e "Glance of the Divine") e do "Cast/Sustain this Spell" ou "Sustain it".
const PROPER = /\b(?:Cast|Sustain|Dismiss) (?:this|the|a) [Ss]pell\b|\b(?:Sustain|Dismiss) it\b|\b[A-Z][\w'’-]*(?: (?:(?:of|the|and|to|in|on|at|from|this|its|a|an|your)(?: |$))*[A-Z][\w'’-]*)+/g
// A AON também escreve nome de magia em minúscula ("can cast know the way"): vale a palavra cujas três em volta estão no inglês.
const EN_WORD = /^(?:the|your|you|and|with|that|which|can|if|when|must|into|their|they|its|it|on|at|by|from|be|has|have|this|is|are|an|or|to)$/
const words = (text) => text.toLowerCase().replace(/[.,;:()“”"]/g, ' ').split(/\s+/).filter(Boolean)
export function englishLeft(pt, english = '') {
    const source = ` ${words(english).join(' ')} `
    const w = words(pt.replace(PROPER, ' '))
    return w.some((word, i) => EN_WORD.test(word) && !(i > 0 && i < w.length - 1 && source.includes(` ${w[i - 1]} ${word} ${w[i + 1]} `)))
}

// Metadado curto (alvo, área, duração, testes; não a prosa, que mantém ação e condição em inglês) vem do glossário palavra a
// palavra e sai misturado ("one item você’re holding"): palavra do inglês que reaparece no português reprova. Escapam as
// escritas igual nas duas línguas, o nome próprio (maiúscula no inglês, salvo perícia, que o português traduz) e o nome que
// a AON escreve em minúscula entre espaços duplos ("double the  bathe in blood  ritual's rank"), depois deles até o fim
// ("Strike with the  unfailing bow") ou sem eles (o da própria
// entrada, "bind undead ’s spell rank").
const SAME_IN_PT = new Set(('total cone cones animal animais eidolon familiar rank status ritual humanoide humanoid gp minion '
    + 'fortitude material mental planar natural similar horizontal elemental extra vigor mantis fey plus metal volume mythic '
    + 'interplanar extraplanar altar geas locus faerie servitor runelord thrall thralls no se a e o as os em de por ver for '
    + 'item perfume perfumes yuzu sakaki aura auras celestial tuatara bugbear').split(' '))
const SKILLS = new Set(('acrobatics arcana athletics crafting deception diplomacy intimidation lore medicine nature occultism '
    + 'religion society stealth survival thievery').split(' '))
const plainWords = (text) => text.replace(PROPER, ' ').toLowerCase().match(/\p{L}[\p{L}’']+/gu) ?? []
export function shortFieldEnglish(pt, english, entryName = '') {
    if (english.length > 150) return false
    const names = new Set([
        ...plainWords(entryName.toLowerCase()),
        ...(english.match(/ {2}[^ ].*?(?: {2}|\s*$)/g) ?? []).flatMap(plainWords),
        ...(english.match(/\b[A-Z][\p{L}’']+/gu) ?? []).map((w) => w.toLowerCase()).filter((w) => !SKILLS.has(w)),
    ])
    const kept = new Set(plainWords(pt))
    return plainWords(english).some((w) => kept.has(w) && !SAME_IN_PT.has(w) && !names.has(w))
}

/** Retradução direta com o glossário, para o trecho que o tradutor em lote entregou com número ou classe errados. */
export async function retranslateBlock(source, { field = false } = {}) {
    const prompt = 'Traduza para português brasileiro o trecho de RPG Pathfinder 2e abaixo. Traduza toda a prosa e mantenha '
        + 'todos os números. Mantenha em inglês os nomes próprios de magias, talentos, itens, criaturas, livros e ações do '
        + `sistema. Nomes de classe (${GLOSSARY}) ficam com o termo usual: patrulheiro (ranger), ladino (rogue), guerreiro `
        + '(fighter), espadachim (swashbuckler), feiticeiro (sorcerer), mago (wizard), bruxa (witch), clérigo, campeão, bárbaro, '
        + 'bardo, druida, monge, oráculo, alquimista, pistoleiro, investigador, invocador, taumaturgo, psíquico, cineticista. '
        + 'Perícias com o nome da ficha: Acrobacia, Arcanismo, Atletismo, Ofício, Engano, Diplomacia, Intimidação, Medicina, '
        + 'Natureza, Ocultismo, Performance, Religião, Sociedade, Furtividade, Sobrevivência, Roubo, Saber (Lore). '
        + `Texto puro, sem markdown. Retorne APENAS a tradução:\n\n${source}`
    // Número trocado (o Gemini às vezes converte pés em metros) passa ao próximo modelo da cadeia.
    const validate = (t) => t.length >= source.length * 0.6 && numbersOf(t) === numbersOf(source) && classTermsKept(source, t)
        && !englishLeft(t, source) && !(field && shortFieldEnglish(t, source, typeof field === 'string' ? field : ''))
    return (await runChainedPrompt(prompt, { validate }))?.trim() || null
}
