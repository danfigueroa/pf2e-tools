/**
 * Características da ficha (`specials`) pelo nome que as regras do app usam.
 *
 * O Criador publica o nome da AON (o instinto é "Giant", o limite é "Precision") e o Pathbuilder usava outro ("Giant
 * Instinct", "Hunter's Edge: Precision"); algumas o Criador nem lista, porque vêm dentro de outra (Pursue a Lead, do On
 * the Case). **Toda regra pergunta por aqui**: comparar `specials` à mão desliga o recurso em silêncio numa das origens.
 */
import type { BuildInfo } from './types'

type SpecialsOf = Pick<BuildInfo, 'class' | 'specials'> & Partial<Pick<BuildInfo, 'background'>>

const norm = (s: unknown) => String(s ?? '').trim().toLowerCase()

/**
 * Nome que o app pergunta → o que também o prova. `className` limita nomes curtos, que em outra classe seriam outra coisa.
 */
const ALIASES: Record<string, { className?: string; specials?: string[]; background?: string }> = {
    'giant instinct': { className: 'barbarian', specials: ['giant'] },
    "hunter's edge: precision": { className: 'ranger', specials: ['precision'] },
    'debilitating strike': { specials: ['debilitating strikes'] },
    // Player Core 2 pg. 100: On the Case dá Pursue a Lead e Clue In. Pg. 104: Empiricism dá Expeditious Inspection.
    'pursue a lead': { specials: ['on the case'] },
    'clue in': { specials: ['on the case'] },
    'expeditious inspection': { className: 'investigator', specials: ['empiricism', 'empiricism methodology'] },
    // Secrets of Magic pg. 30: vem do antecedente.
    'wish for luck': { background: 'genie-blessed' },
}

/** A ficha tem a característica, venha ela do Criador ou do Pathbuilder. */
export function hasSpecial(build: SpecialsOf, name: string): boolean {
    const wanted = norm(name)
    // O catálogo desfaz nome repetido com a classe ou o nível: "Greater Weapon Specialization (Barbarian)", "(Level 15)".
    const isTag = (t: string) => /^level \d+$/.test(t) || t === norm(build.class)
    const owned = (build.specials ?? []).map(norm).flatMap((s) => {
        const m = /^(.+) \(([^)]*)\)$/.exec(s)
        return m && isTag(m[2]) ? [s, m[1]] : [s]
    })
    if (owned.includes(wanted)) return true
    const alias = ALIASES[wanted]
    if (!alias || (alias.className && norm(build.class) !== alias.className)) return false
    return !!alias.specials?.some((s) => owned.includes(s)) || (!!alias.background && norm(build.background) === alias.background)
}

/** O nome e os apelidos dele (para o `check-published-sheets` conferir contra o catálogo). */
export const specialNames = (name: string): string[] => [norm(name), ...(ALIASES[norm(name)]?.specials ?? [])]
