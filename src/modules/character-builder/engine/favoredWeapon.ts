// A arma favorecida da divindade (Player Core pg. 108) e o Deadly Simplicity, que depende dela.
import type { BuildState } from '../types'
import type { RulesIndex } from './types'
import { BATTLE_CREED, VINDICATION } from './classArchetypes'

/** Deadly Simplicity (Player Core pg. 113) e a versão legada (Core Rulebook pg. 121). */
export const DEADLY_SIMPLICITY = 'feat:feat-4642'
const DEADLY_SIMPLICITY_IDS = new Set([DEADLY_SIMPLICITY, 'feat:feat-264'])
export const isDeadlySimplicity = (id: string): boolean => DEADLY_SIMPLICITY_IDS.has(id)

/**
 * Subclasses que dão o talento quando a arma favorecida é simples ou ataque desarmado. `smallUnarmed`: o desarmado só conta
 * com dado menor que d6 ("a simple weapon or unarmed attack with a damage die smaller than d6").
 */
export const SIMPLICITY_GRANTS: Record<string, { className: string; source: string; smallUnarmed?: boolean }> = {
    'doctrine:doctrine-5': { className: 'Cleric', source: 'Warpriest (Player Core pg. 112)' },
    'doctrine:doctrine-3': { className: 'Cleric', source: 'Warpriest (Core Rulebook pg. 120)' },
    [BATTLE_CREED]: { className: 'Cleric', source: 'Battle Creed (Divine Mysteries pg. 272)' },
    [VINDICATION]: { className: 'Ranger', source: 'Vindicator (War of Immortals pg. 64)', smallUnarmed: true },
}

/** Ataques desarmados que a divindade cita sem existir como arma no catálogo; o dado varia com a origem do ataque. */
const NATURAL_ATTACK = /^(claws?|fangs?|jaws?|nails|tail)$/i

/** Todas as armas que a divindade lista ("claw or kukri"); na da mesa, a que o jogador informou. */
export function favoredWeapons(state: BuildState, rules: RulesIndex): string[] {
    const listed = rules.get(state.origin.deity)?.deity?.favoredWeapon
    if (listed) return listed
    const custom = state.origin.deity?.startsWith('custom:') ? state.origin.custom?.deity?.weapon : undefined
    return custom ? [custom] : []
}

/** Categoria da arma favorecida; `undefined` quando o nome não está no catálogo (não se supõe). */
export function favoredCategory(name: string, rules: RulesIndex): { category: string; die?: string } | undefined {
    const weapon = rules.byName(name, 'weapon')?.item?.weapon
    if (weapon?.category) return { category: weapon.category.toLowerCase(), die: weapon.die }
    return NATURAL_ATTACK.test(name.trim()) ? { category: 'unarmed' } : undefined
}

/**
 * A divindade dá direito ao talento? `unknown`: há arma que o catálogo não reconhece, ou desarmado sem dado conhecido onde
 * a regra pede menor que d6. Uma arma que serve basta.
 */
export function simplicityApplies(favored: string[], rules: RulesIndex, smallUnarmed = false): 'yes' | 'no' | 'unknown' {
    const results = favored.map((name) => {
        const found = favoredCategory(name, rules)
        if (!found) return 'unknown'
        if (found.category === 'simple') return 'yes'
        if (found.category !== 'unarmed') return 'no'
        if (!smallUnarmed) return 'yes'
        return found.die ? (dieFaces(found.die) < 6 ? 'yes' : 'no') : 'unknown'
    })
    return results.includes('yes') ? 'yes' : results.includes('unknown') ? 'unknown' : 'no'
}

const dieFaces = (die: string) => Number(/d(\d+)/.exec(die)?.[1] ?? 0)
const DIE_STEPS = [4, 6, 8, 10, 12]

/**
 * Dado com Deadly Simplicity (Player Core pg. 113): "increase the damage die size of that weapon by one step"; no ataque
 * desarmado menor que d6, "instead increase its damage die size to d6".
 */
export function simplicityDie(die: string, category: string): string {
    const at = DIE_STEPS.indexOf(dieFaces(die))
    // Arma marcial favorecida não muda: o pré-requisito é uma arma simples ou um ataque desarmado.
    if (at < 0 || !['simple', 'unarmed'].includes(category)) return die
    if (category === 'unarmed' && DIE_STEPS[at] < 6) return 'd6'
    return nextDie(die)
}

/** O dado seguinte da arma, até o d12 (Player Core pg. 406). */
export function nextDie(die: string): string {
    const at = DIE_STEPS.indexOf(dieFaces(die))
    return at < 0 ? die : `d${DIE_STEPS[Math.min(at + 1, DIE_STEPS.length - 1)]}`
}
