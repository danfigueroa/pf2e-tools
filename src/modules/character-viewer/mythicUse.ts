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
 * - **Chamados míticos** (`callingOptionFor`): cada um nas ações do texto dele (matriz em `CALLINGS`).
 * - **Feet that Stride the Sky** / **Arms that Cut the Waves**: salto e natação.
 * - **Unbelievably Believable**: Mentir, Causar Impressão, Pedir e Coletar Informações (o Loki).
 * - Ataque de magia: nenhum — o Mythic Magic já conjura com proficiência mítica.
 *
 * Quem não tem o talento do contexto não vê o botão. Onde dois valem, vence o mais específico.
 */
import { hasSpecial } from '../../pathbuilder/specials'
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
        || hasSpecial(build, name)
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

/**
 * Os 15 chamados míticos e as ações em que o Ponto Mítico dá proficiência mítica na primeira rolagem, pelo texto de
 * cada um na AON (War of Immortals pp. 79–81; Revenge of the Runelords Player's Guide pp. 17–18). `action` é o id de
 * `skillActions.ts` (Treat Wounds e Battle Medicine pelo modo de cura do diálogo); `skill`, o `check.en`.
 * Conjurar ritual (Runelord) não passa por este diálogo.
 */
const CALLINGS: { name: string; applies: (skill: string, action: string | null, trained: boolean) => boolean; note?: string }[] = [
    { name: "Acrobat's Calling", applies: (_s, a) => ['balance', 'maneuver-in-flight', 'tumble-through', 'long-jump'].includes(a ?? '') },
    { name: "Artisan's Calling", applies: (_s, a) => ['craft', 'craft-art', 'repair'].includes(a ?? '') },
    { name: "Bookkeeper's Calling", applies: (s, a, trained) => /\bLore\b/i.test(s) && trained && ['recall', 'earn-income'].includes(a ?? '') },
    { name: "Caretaker's Calling", applies: (_s, a) => ['treat-disease', 'treat-poison', 'treat-wounds', 'battle-medicine'].includes(a ?? '') },
    { name: "Demagogue's Calling", applies: (_s, a) => ['coerce', 'make-impression'].includes(a ?? '') },
    { name: "Guardian's Calling", applies: (_s, a) => ['disarm', 'reposition', 'shove'].includes(a ?? ''),
        note: tr("Guardian's Calling: com a proficiência mítica, vale contra criatura de qualquer tamanho.", "Guardian's Calling: at mythic proficiency, it works against a creature of any size.") },
    { name: "Handler's Calling", applies: (_s, a) => a === 'command-animal' },
    { name: "Hunter's Calling", applies: (_s, a) => a === 'seek' || a === 'track' },
    { name: "Sage's Calling", applies: (_s, a) => a === 'recall' },
    { name: "Thespian's Calling", applies: (s, a) => a === 'perform' || (a === 'earn-income' && s === 'Performance') },
    { name: "Thief's Calling", applies: (_s, a) => a === 'lock' || a === 'steal' },
    { name: "Doomsayer's Calling", applies: (_s, a) => ['repair', 'first-aid', 'treat-wounds'].includes(a ?? '') },
    { name: "Dreamer's Calling", applies: (s, a) => (a === 'recall' && ['Arcana', 'Nature', 'Religion', 'Occultism'].includes(s)) || a === 'craft-art' },
    { name: "Runelord's Calling", applies: (_s, a) => a === 'identify-magic' || a === 'learn-spell' },
    { name: "Saga's Calling", applies: (s, a) => s === 'Performance' || a === 'gather-information' },
]

/** Os chamados do personagem: o do Criador (`covil.mythic.calling`) e os de `specials` (Pathbuilder). */
export function callingsOf(build: BuildInfo): string[] {
    const fromBuilder = (build as BuildInfo & { covil?: { mythic?: { calling?: string } | null } }).covil?.mythic?.calling
    return CALLINGS.map((c) => c.name).filter((name) => (fromBuilder && norm(fromBuilder) === norm(name)) || has(build, name))
}

/** O chamado que dá a proficiência mítica neste teste (perícia `skill`, ação `action`), ou `null`. */
export function callingOptionFor(build: BuildInfo, skill: string, action: string | null, trained = true): MythicOption | null {
    const mine = new Set(callingsOf(build))
    const c = CALLINGS.find((x) => mine.has(x.name) && x.applies(skill, action, trained))
    return c ? { feat: c.name, label: `✦ ${c.name}`, ...(c.note ? { note: c.note } : {}) } : null
}
