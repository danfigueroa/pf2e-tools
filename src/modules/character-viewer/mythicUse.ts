/**
 * Onde o Ponto Mítico pode virar proficiência mítica (✦) numa rolagem — e QUAL talento permite.
 *
 * O ✦ aparecia em toda rolagem de personagem mítico, mas pelas regras (War of Immortals) cada
 * uso depende de um talento:
 * - **Rewrite Fate** (todo personagem mítico ganha, War of Immortals pg. 77–78 — vale mesmo quando a ficha
 *   não traz a habilidade, como as exportadas pelo Criador): ação livre DEPOIS do resultado; rerrola um teste de perícia
 *   ou uma salvaguarda com proficiência mítica e fica com o novo. Não vale para ataque nem Percepção.
 * - **Mythic Strike** (1 ação — o próprio Golpe): o único ✦ de ataque com arma. Brukuthur,
 *   Nathaniel e Thalos não têm.
 * - **Ears that Hear the Truth**: Sense Motive e a Percepção da iniciativa.
 * - **Prescience** (ação livre, ao rolar iniciativa): a iniciativa com proficiência mítica, por qualquer
 *   perícia, e +1 de status na CA e nas salvaguardas até o fim do primeiro turno. Vence o Ears na
 *   Percepção de iniciativa — o mesmo ponto rende mais. (O Woyd tem os dois.)
 * - **Sage's Calling** (chamado mítico): Recall Knowledge com proficiência mítica.
 * - **Feet that Stride the Sky** / **Arms that Cut the Waves**: salto e natação.
 * - **Unbelievably Believable**: Mentir, Causar Impressão, Pedir e Coletar Informações (o Loki).
 * - Ataque de magia: nenhum — o Mythic Magic já conjura com proficiência mítica.
 *
 * Quem não tem o talento do contexto não vê o botão. Onde dois valem, vence o mais específico.
 */
import { parseFeatEntry, type BuildInfo } from '../../pathbuilder/types'
import { tr } from '../../i18n'
import { isMythicCharacter } from './helpers'

export type MythicContext = 'check' | 'perception' | 'strike' | 'spell-attack' | 'initiative' | 'initiative-skill' | 'sense-motive' | 'jump' | 'swim' | 'influence' | 'recall'

export interface MythicOption {
    /** O talento que permite. */
    feat: string
    /** Texto do botão: "✦ Mythic Strike". */
    label: string
    /** O que o talento dá além da proficiência, para a anotação da rolagem. */
    note?: string
}

const norm = (s: string) => s.trim().toLowerCase()

/** Talento ou habilidade pelo nome (Rewrite Fate vem em `specials`; os demais em `feats`). */
function has(build: BuildInfo, name: string): boolean {
    const n = norm(name)
    return (build.feats ?? []).some((f) => norm(parseFeatEntry(f).name) === n)
        || (build.specials ?? []).some((s) => norm(String(s)) === n)
}

/** Em ordem de preferência: vale o primeiro que a ficha tiver. */
const SPECIFIC: Partial<Record<MythicContext, string[]>> = {
    'strike': ['Mythic Strike'],
    'initiative': ['Prescience', 'Ears that Hear the Truth'],
    'initiative-skill': ['Prescience'],
    'sense-motive': ['Ears that Hear the Truth'],
    'jump': ['Feet that Stride the Sky'],
    'swim': ['Arms that Cut the Waves'],
    'influence': ['Unbelievably Believable'],
    'recall': ["Sage's Calling"],
}

const NOTES: Record<string, string> = {
    'Prescience': tr('Prescience: +1 de status na CA e em todas as salvaguardas até o fim do primeiro turno.', 'Prescience: +1 status bonus to AC and all saving throws until the end of the first turn.'),
}

/**
 * Contextos que são teste de perícia ou salvaguarda, onde o Rewrite Fate serve de reserva (War of Immortals pg. 78).
 * Percepção fica de fora: a da iniciativa e o Sense Motive só pelo Ears that Hear the Truth.
 */
const SKILL_CONTEXTS: ReadonlySet<MythicContext> = new Set(['check', 'initiative-skill', 'jump', 'swim', 'influence', 'recall'])

export function mythicOptionFor(build: BuildInfo, context: MythicContext): MythicOption | null {
    const specific = SPECIFIC[context]?.find((name) => has(build, name))
    if (specific) return { feat: specific, label: `✦ ${specific}`, ...(NOTES[specific] ? { note: NOTES[specific] } : {}) }
    if (SKILL_CONTEXTS.has(context) && (has(build, 'Rewrite Fate') || isMythicCharacter(build))) return { feat: 'Rewrite Fate', label: '✦ Rewrite Fate' }
    return null
}
