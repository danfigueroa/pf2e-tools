// Regras do Exemplar que o catálogo não estrutura (War of Immortals pp. 28–47 e 57; Pathfinder #217 pp. 78–79): a ikon de cada talento
// com o traço Ikon, os golpes (Humble Strikes, Spirit Striking), a santificação e o arquétipo.
import type { RuleElement, RuleEntry } from '../rules/types'
import type { Rank } from './types'

/* ---------- Texto da AON na forma da regra ---------- */

export const EXEMPLAR_RULES: Record<string, RuleElement[]> = {
    // Restless as the Tides (pg. 33): "You gain the Energized Spark feat for your choice of water or cold". O catálogo o traz sem regra.
    'epithet-11': [{ key: 'ChoiceSet', flag: 'energizedSpark', choices: ['cold', 'water'].map((value) => ({ value, label: value })) },
        { key: 'GrantItem', uuid: 'Compendium.pf2e.feats-srd.Item.Energized Spark', grantId: 'feat:feat-7154', preselectChoices: { energizedSpark: '{item|flags.system.rulesSelections.energizedSpark}' } }],
}

/** O valor que a entrada já escolheu e passa ao talento concedido (`preselectChoices`): o epíteto responde o Energized Spark (pg. 33). */
export function preselected(entry: RuleEntry, rule: RuleElement, selections: Record<string, string>): Record<string, string> | undefined {
    if (entry.type !== 'epithet' || !rule.preselectChoices) return undefined
    return Object.fromEntries(Object.entries(rule.preselectChoices as Record<string, unknown>).flatMap(([flag, raw]) => {
        const from = /^\{item\|flags\.system\.rulesSelections\.(\w+)\}$/.exec(String(raw))?.[1]
        return from ? [[flag, selections[from] ?? '']] : []
    }))
}

/* ---------- Golpes ---------- */

/** Humble Strikes (pg. 28): "increase the damage die size by one step" com arma simples; o ataque desarmado não é arma simples. */
export const humbleStrike = (features: ReadonlySet<string>, category: string): boolean => features.has('humble strikes') && category === 'simple'

/** Spirit Striking (pg. 28): 2 de dano de espírito com perito, 3 mestre, 4 lendário; o Greater (15º) dobra. */
export function spiritStriking(features: ReadonlySet<string>, rank: Rank): string | null {
    if (rank < 2 || !features.has('spirit striking')) return null
    return `${rank * (features.has('greater spirit striking') ? 2 : 1)} spirit`
}
