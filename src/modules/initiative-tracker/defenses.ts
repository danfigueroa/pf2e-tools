// Resistência, fraqueza e imunidade por tipo de dano.
//
// Os tipos ficam CANÔNICOS EM INGLÊS, como o resto dos dados mecânicos do
// projeto (é o que a AON devolve e o que `translateDamageType` traduz no
// render). Aqui só entra o casamento por tipo.

import { translateDamageType } from '../transformation-statblock/i18n'
import { tr } from '../../i18n'

/** Tipos que o diálogo de dano oferece, na ordem em que aparecem. */
export const DAMAGE_TYPES = [
    'bludgeoning', 'piercing', 'slashing',
    'acid', 'cold', 'electricity', 'fire', 'sonic', 'force',
    'vitality', 'void', 'spirit', 'mental', 'poison', 'bleed', 'precision', 'untyped',
] as const

export type DamageType = (typeof DAMAGE_TYPES)[number]

/**
 * Guarda-chuvas: uma resistência a "physical" cobre contundente, perfurante e
 * cortante; "all" cobre tudo. Sem isso, "resistance physical 5" do stat block
 * nunca casaria com um golpe cortante.
 */
const UMBRELLAS: Record<string, string[]> = {
    physical: ['bludgeoning', 'piercing', 'slashing'],
    energy: ['acid', 'cold', 'electricity', 'fire', 'sonic', 'vitality', 'void'],
}

/** As chaves de defesa que se aplicam a um tipo de dano, da mais específica à mais ampla. */
export function keysFor(type: string): string[] {
    const t = type.toLowerCase()
    const keys = [t, 'all']
    for (const [umbrella, members] of Object.entries(UMBRELLAS)) {
        if (members.includes(t)) keys.push(umbrella)
    }
    return keys
}

/**
 * O maior valor aplicável — resistências e fraquezas do mesmo alvo **não
 * somam** entre si (RAW: vale a que der o melhor resultado para o defensor no
 * caso de resistência, e nunca se acumulam por serem de fontes diferentes).
 */
export function defenseValue(map: Record<string, number>, type: string): number {
    let best = 0
    for (const key of keysFor(type)) {
        const value = map[key]
        if (typeof value === 'number' && value > best) best = value
    }
    return best
}

export function isImmune(immunities: string[], type: string): boolean {
    const keys = keysFor(type)
    return immunities.some((i) => keys.includes(i.toLowerCase()))
}

/**
 * As resistências do Pathbuilder são strings livres ("fire 5", "physical 10").
 * O que casa com `<tipo> <número>` vira número; o resto vira nota, para o GM
 * decidir — a ferramenta nunca inventa um valor que ninguém conferiu.
 */
export function parseResistanceStrings(entries: string[]): {
    values: Record<string, number>
    notes: string[]
} {
    const values: Record<string, number> = {}
    const notes: string[] = []
    for (const entry of entries) {
        const text = String(entry).trim()
        if (!text) continue
        const m = text.match(/^([a-zA-Z-]+)\s+(\d+)$/)
        if (m) values[m[1].toLowerCase()] = parseInt(m[2], 10)
        else notes.push(text)
    }
    return { values, notes }
}

/**
 * Rótulo em pt-BR, capitalizado. `untyped` não existe no dicionário do módulo
 * de transformação (lá todo dano tem tipo), então entra aqui.
 */
export function damageTypeLabel(type: string): string {
    const label = type === 'untyped' ? tr('sem tipo', 'untyped') : translateDamageType(type)
    return label.charAt(0).toUpperCase() + label.slice(1)
}

/** A chave de defesa (tipo, categoria ou 'all') de maior valor que casa com o tipo, ou null. */
function bestKey(map: Record<string, number>, type: string): [string, number] | null {
    let best: [string, number] | null = null
    for (const key of keysFor(type)) {
        const value = map[key]
        if (typeof value === 'number' && value > 0 && (!best || value > best[1])) best = [key, value]
    }
    return best
}

/**
 * Dano de vários tipos num só efeito, sem multiplicador (acerto comum, projéteis). AON 2309 e 2312: imunidade, depois
 * fraqueza, depois resistência. Cada fraqueza e cada resistência do alvo vale UMA vez por efeito, a de maior valor
 * quando várias casam com o mesmo tipo; a resistência que casa com vários tipos (física contra cortante + perfurante)
 * vale contra o tipo que o alvo escolher, isto é, o que mais reduz.
 */
export function mixedDamage(parts: readonly DamagePart[], target: Defenses): number {
    return mixedDefense(parts, target).final
}

// O Remaster só renomeou estes dois; alinhamento (bem, mal…) não tem equivalente e fica com o mestre.
const RENAMED: Record<string, DamageType> = { positive: 'vitality', negative: 'void' }
export const canonicalDamageType = (t: string): DamageType | undefined => RENAMED[t] ?? DAMAGE_TYPES.find(d => d === t)

export interface DamagePart { type: string; amount: number }
interface Defenses { immunities: string[]; weaknesses: Record<string, number>; resistances: Record<string, number> }

/** A conta de `mixedDamage` aberta, para o memorial. `immune` = imune a todos os tipos. */
export function mixedDefense(parts: readonly DamagePart[], target: Defenses): { immune: boolean; weakness: number; resistance: number; final: number } {
    const byType = new Map<string, number>()
    for (const { type, amount } of parts) {
        if (amount <= 0 || isImmune(target.immunities, type)) continue
        byType.set(type, (byType.get(type) ?? 0) + amount)
    }
    if (byType.size === 0) return { immune: parts.some(p => p.amount > 0), weakness: 0, resistance: 0, final: 0 }
    const base = [...byType.values()].reduce((n, v) => n + v, 0)
    const weak = new Map<string, number>()
    const resist = new Map<string, { value: number; cap: number }>()
    for (const [type, amount] of byType) {
        const w = bestKey(target.weaknesses, type)
        if (w) weak.set(w[0], w[1])
        const r = bestKey(target.resistances, type)
        if (r) resist.set(r[0], { value: r[1], cap: Math.max(resist.get(r[0])?.cap ?? 0, amount) })
    }
    const weakness = [...weak.values()].reduce((n, v) => n + v, 0)
    const resistance = [...resist.values()].reduce((n, r) => n + Math.min(r.value, r.cap), 0)
    return { immune: false, weakness, resistance, final: Math.max(0, base + weakness - resistance) }
}

/**
 * Vitalidade só fere morto-vivo e vazio só fere vivos (Player Core pg. 407: "Vitality damage harms only undead
 * creatures", "Void damage saps life, damaging only living creatures"); construto não é nem um nem outro. Pelos traços
 * da criatura; sem traços (encontro antigo, monstro à mão) não supõe nada. Fraqueza publicada ao tipo prevalece.
 */
export function lifeImmunities(traits: readonly string[] | undefined, weaknesses: Record<string, number>): string[] {
    if (!traits?.length) return []
    const has = (t: string) => traits.some(x => x.toLowerCase() === t)
    const out = has('undead') ? ['void'] : has('construct') ? ['void', 'vitality'] : ['vitality']
    return out.filter(t => !weaknesses[t])
}
