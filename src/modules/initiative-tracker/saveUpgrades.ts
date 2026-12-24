import type { Degree } from './resolution'
import type { Combatant } from './types'
import TABLE from './saveUpgrades.json' with { type: 'json' }

// Evasion, Juggernaut, Resolve e equivalentes do Remaster (gerado por scripts/fetch-save-upgrades.mjs a partir da AON).
// 's': sucesso vira sucesso crítico. 'c': mexe na falha crítica ou no dano da falha. 'q': o sucesso só melhora sob
// condição. No personagem, 'c' é sempre a mesma regra, lida uma a uma na AON (Greater Juggernaut, Improved Evasion…): a falha
// crítica vira falha, e a falha contra dano toma metade (`half`). 'q' e as da criatura seguem com aviso para o mestre.
type SaveKey = 'fortitude' | 'reflex' | 'will'
const UPGRADES = TABLE as unknown as Record<string, [SaveKey, string]>

/** As características do personagem que mudam o grau de alguma salvaguarda. */
export function saveFeaturesOf(names: readonly string[]): string[] {
    return [...new Set(names.filter((n) => n in UPGRADES))].sort()
}

/** A mesma informação da criatura, lida da prosa dela (`api/_lib/creature-parse.js`). 'a' = muda qualquer grau sob condição; 'b' = sempre um grau melhor. */
export interface SaveUpgrade { name: string; save: SaveKey | 'all'; flags: string }

/** O que muda o grau das salvaguardas deste combatente. */
export const defenderUpgrades = (c: Combatant): ReadonlyArray<string | SaveUpgrade> | undefined =>
    c.kind === 'pc' ? c.saveFeatures : c.saveUpgrades

export interface SaveDegree { degree: Degree; feature?: string; /** O app não sabe se vale aqui: o grau é o sem ela, com aviso. */ review?: string
    /** Falhou, mas toma metade do dano. */ half?: true }

/** Só vale contra área de criatura Enorme ou maior: o app não sabe quem causou. */
const SITUATIONAL = new Set(['Duck!'])

const ORDER: readonly Degree[] = ['critFail', 'fail', 'success', 'critSuccess']
const better = (degree: Degree): Degree => ORDER[Math.min(3, ORDER.indexOf(degree) + 1)]

/**
 * O grau depois das características do defensor. `features` ausente (encontro antigo, monstro) só pesa no PC: sem a
 * lista não se sabe se um sucesso viraria crítico, então o automático manda para a revisão.
 * `incap`: o efeito tem o traço incapacitation e o defensor está acima do nível dele (um grau melhor, sem somar com
 * outra melhora: Mythic Resilience diz isso na própria regra).
 */
export function adjustSaveDegree(degree: Degree, save: SaveKey, features: ReadonlyArray<string | SaveUpgrade> | undefined, pc: boolean, incap = false): SaveDegree {
    if (!features) return pc ? { degree, review: 'features' } : { degree: incap ? better(degree) : degree }
    let out: SaveDegree = { degree: incap ? better(degree) : degree }
    for (const feature of features) {
        const name = typeof feature === 'string' ? feature : feature.name
        const [key, flags] = typeof feature === 'string' ? UPGRADES[feature] ?? [] : [feature.save, feature.flags]
        if (!flags || (key !== save && key !== 'all')) continue
        if (flags.includes('b')) return { degree: better(degree), feature: name }
        if (flags.includes('a')) return { degree, feature: name, review: name }
        if (flags.includes('c') && (degree === 'fail' || degree === 'critFail')) {
            if (typeof feature !== 'string' || SITUATIONAL.has(name)) return { degree, feature: name, review: name }
            return { degree: 'fail', feature: name, half: true }
        }
        if (degree === 'success' && flags.includes('q')) return { degree, feature: name, review: name }
        if (degree === 'success' && flags.includes('s')) out = { degree: 'critSuccess', feature: name }
    }
    return out
}
