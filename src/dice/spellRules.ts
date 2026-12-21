import rules from './combatSpellRules.json' with { type: 'json' }
import type { CastFamily, CastSupport, SaveKey } from './castPlan'

// Gerado por scripts/combat-spell-matrix.mjs. Nome canônico em inglês, nunca o traduzido.
type Entry = [CastFamily, CastSupport, number | null, 0 | 1, (Array<[number, number]> | 0)?, ('attack' | SaveKey)?]
const table = rules as unknown as Record<string, Entry>

export interface SpellTargetRule {
    family: CastFamily; support: CastSupport; max: number | null; repeat: boolean
    /** Ataque de magia ou salvaguarda básica que só o texto da magia diz (sem traço attack nem linha Defense). */
    textTest?: 'attack' | SaveKey
}

/** A regra de alvos da magia no círculo conjurado, ou null se o catálogo não a classificou. */
export function spellTargetRule(name: string, rank: number | null): SpellTargetRule | null {
    const entry = table[name.trim().toLowerCase()]
    if (!entry) return null
    const [family, support, base, repeat, heighten, textTest] = entry
    let max = base
    for (const [from, n] of heighten || []) if (rank != null && rank >= from) max = Math.max(max ?? 0, n)
    return { family, support, max, repeat: !!repeat, textTest }
}
