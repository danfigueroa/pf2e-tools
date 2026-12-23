// "Role duas vezes o próximo ataque ou teste de perícia" dado a OUTRA criatura: o Guide the Timeline (Dark Archive pg. 186).
// O uso viaja no cartão do feed (`use.twice`), e quem rola o consome marcando `twiceFrom` na própria rolagem: a ficha do
// aliado e o ataque do monstro ficam em aparelhos diferentes, e o feed já chega a todos.

import { rollDie } from './roll'
import type { TableRoll } from './tableRoll'

export const GUIDE_TIMELINE = 'Guide the Timeline'

export interface Twice {
    /** Slug do personagem ou id do combatente (monstro). */
    to: string
    keep: 'high' | 'low'
    /** CD da Vontade do inimigo, que escapa se passar. */
    dc?: number
}

export interface PendingTwice extends Twice {
    /** A rolagem que deu o efeito. */
    from: string
    by: string
}

/** "Within the next round": o app não conta rodadas entre aparelhos. Vinte minutos de relógio cobrem uma rodada longa de mesa. */
const TWICE_TTL_MS = 20 * 60 * 1000

/** O efeito mais novo sobre esta criatura que ninguém gastou ainda. */
export function pendingTwice(rolls: readonly TableRoll[], to: string, now = Date.now()): PendingTwice | null {
    const hit = rolls.filter((r) => r.use?.twice?.to === to && now - r.at <= TWICE_TTL_MS).sort((a, b) => b.at - a.at)[0]
    if (!hit || rolls.some((r) => r.twiceFrom === hit.id)) return null
    return { ...hit.use!.twice!, from: hit.id, by: hit.by }
}

type Check = NonNullable<TableRoll['check']>

/** Rola o segundo d20 e fica com o maior (fortuna) ou o menor (infortúnio). O total segue `d20 + mod`. */
export function keepOfTwo(check: Check, keep: Twice['keep'], second = rollDie(20)): Check {
    const d20 = keep === 'high' ? Math.max(check.d20, second) : Math.min(check.d20, second)
    return { ...check, d20, total: d20 + check.mod, discarded: check.d20 + second - d20 }
}
