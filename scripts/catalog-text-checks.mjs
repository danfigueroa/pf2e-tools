import { runChainedPrompt } from '../api/_lib/aon.js'
import { GLOSSARY, classTermsKept, englishLeft, numbersOf, shortFieldEnglish } from '../api/_lib/text-checks.js'

// As conferências moram em `api/_lib/text-checks.js` (o servidor também as usa); aqui fica a retradução da carga.
export { classTermsKept, englishLeft, numbersOf, shortFieldEnglish }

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
