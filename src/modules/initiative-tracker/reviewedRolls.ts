import { mesaKey } from '../../services/mesa'

// Só para a lista de revisão do mestre. Quem impede aplicar duas vezes entre aparelhos é a chave da rolagem em
// `combat_applications` (`apply_combat_changes`), nunca este cache.
const key = mesaKey('pf2e:initiative:reviewed')

export function reviewedRolls(): string[] {
    try {
        const values = JSON.parse(localStorage.getItem(key) ?? '[]')
        return Array.isArray(values) ? values.filter(id => typeof id === 'string').slice(-60) : []
    } catch { return [] }
}

export function rememberReview(id: string, previous: string[]): string[] {
    const ids = [...new Set([...previous, ...reviewedRolls(), id])].slice(-60)
    try { localStorage.setItem(key, JSON.stringify(ids)) } catch { /* Continua em memória. */ }
    return ids
}

/** Nada foi aplicado (conflito no banco): a revisão volta à lista para o mestre conferir de novo. */
export function forgetReview(id: string): string[] {
    const ids = reviewedRolls().filter(other => other !== id)
    try { localStorage.setItem(key, JSON.stringify(ids)) } catch { /* Continua em memória. */ }
    return ids
}
