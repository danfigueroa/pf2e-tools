/**
 * Treino de armadura que vem de talento. O catálogo o traz com o rank em fórmula do Foundry ("max(@actor…medium.rank, …)")
 * ou numa escolha sem chave, que o motor não lê: sem esta tabela o talento não mudava a CA. Pela id da AON; `feat-6196`
 * (Player Core 2 pg. 177), `feat-7892` (Battlecry! pg. 53) e `feat-6409` (Player Core 2 pg. 215) têm o mesmo texto.
 */
import type { Rank } from './types'

export type ArmorKey = 'light' | 'medium' | 'heavy' | 'unarmored'
type Defenses = Partial<Record<ArmorKey, Rank>>

const ARMORS = ['light', 'medium', 'heavy'] as const
/** "next": uma categoria por vez; "pair": leve e média, ou pesada; a lista: as categorias, que acompanham `follows`. */
const TRAINING: Record<string, 'next' | 'pair' | { adds: ArmorKey[]; follows: readonly ArmorKey[] }> = {
    'feat-5120': 'next', // Armor Proficiency, Player Core pg. 252: perito no 13º
    'feat-6196': 'pair', 'feat-7892': 'pair', 'feat-6409': 'pair', // Champion, Guardian e Sentinel Dedication
    'feat-5092': { adds: ['light'], follows: [] }, // Rogue Dedication, Player Core pg. 221
    'feat-5841': { adds: ['heavy'], follows: ['medium'] }, // Invulnerable Rager, Player Core 2 pg. 81
    'feat-4173': { adds: ['medium', 'heavy'], follows: ARMORS }, // Mountain Skin, Highhelm pg. 110
}

/** Os ranks que os talentos dão, sobre os que a classe já dá (`base`), na ordem em que foram pegos. */
export function armorTraining(feats: { aon?: string; level: number }[], base: Defenses, level: number): [ArmorKey, Rank][] {
    const now: Defenses = { ...base }
    const best = (keys: readonly ArmorKey[]) => Math.max(0, ...keys.map((k) => base[k] ?? 0))
    const out: [ArmorKey, Rank][] = []
    const give = (key: ArmorKey, rank: number) => {
        out.push([key, rank as Rank])
        now[key] = Math.max(now[key] ?? 0, rank) as Rank
    }
    for (const { aon } of [...feats].sort((a, b) => a.level - b.level)) {
        const kind = TRAINING[aon ?? '']
        if (!kind) continue
        if (kind === 'next') {
            const key = ARMORS.find((k) => !now[k])
            if (key) give(key, level >= 13 ? 2 : 1)
        } else if (kind === 'pair') {
            // "Whenever you gain a class feature that grants you expert or greater proficiency in any type of armor (but not
            // unarmored defense), you also gain that proficiency"; 13º com defesa sem armadura perita: perito.
            const rank = Math.max(1, best(ARMORS), level >= 13 ? Math.min(base.unarmored ?? 0, 2) : 0)
            for (const key of now.light && now.medium ? ['heavy'] as const : ['light', 'medium'] as const) give(key, rank)
        } else for (const key of kind.adds) give(key, Math.max(1, best(kind.follows)))
    }
    return out
}
