import { mesaKey } from '../../services/mesa'

// Só para a lista de revisão do mestre. A aplicação entre aparelhos exigirá
// reserva transacional no servidor, nunca uma decisão baseada neste cache.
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
