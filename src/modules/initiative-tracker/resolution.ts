import type { SaveOutcome } from './damage'
import type { CombatantView } from './types'

export type Degree = Exclude<SaveOutcome, 'none'>
const degrees: Degree[] = ['critFail', 'fail', 'success', 'critSuccess']

export function armorClass(view: CombatantView) {
    return view.combatant.ac + view.mods.total.ac + (view.shield?.acBonus ?? 0)
}

/** AON 2286. Usar o d20 mantido. Ajustes de habilidades vêm depois do natural. */
export function degreeOfSuccess(d20: number, total: number, dc: number): Degree | null {
    if (![d20, total, dc].every(Number.isSafeInteger) || d20 < 1 || d20 > 20) return null
    const delta = total - dc
    const base = delta >= 10 ? 3 : delta >= 0 ? 2 : delta <= -10 ? 0 : 1
    const shift = d20 === 20 ? 1 : d20 === 1 ? -1 : 0
    return degrees[Math.max(0, Math.min(3, base + shift))]
}

/** Golpe simples. O crítico da ficha já inclui os dados exclusivos do crítico. */
export function strikeDamage(degree: Degree, hit: number, critical = hit * 2) {
    return degree === 'critSuccess' ? critical : degree === 'success' ? hit : 0
}

type Roll = import('../../dice/tableRoll').TableRoll

/** O tipo único das parcelas, quando a ficha mandou o tipo canônico de todas e não há persistente. */
export function uniformType(roll: Pick<Roll, 'damage' | 'targeting'>): string | undefined {
    const types = roll.targeting?.types
    const parts = roll.damage?.parts ?? []
    if (!types || types.length !== parts.length || parts.some(p => p.persistent)) return roll.targeting?.damageType
    return types.every(t => t && t === types[0]) ? types[0] : undefined
}

/**
 * Uma revisão por raio: o raio i vai contra `shots[i]`, com o próprio d20 e o próprio dano.
 * O id do raio (`<rolagem>.<n>`) marca a revisão de cada um separadamente.
 */
export function expandRays(roll: Roll): Roll[] {
    const { rays, targeting } = roll
    if (!rays && targeting?.shots && roll.damage && !roll.check) return groupShots(roll)
    if (!rays) return [roll]
    if (!targeting?.shots || targeting.shots.length !== rays.length) return []
    return rays.map((ray, i) => {
        const types = targeting.types && ray.damage.parts.length === targeting.types.length ? targeting.types : undefined
        const one = { ...roll, id: `${roll.id}.${i + 1}`, rays: undefined, check: ray.check, damage: ray.damage,
            sub: [roll.sub, `${i + 1}/${rays.length}`].filter(Boolean).join(' · '),
            targeting: { combatId: targeting.combatId, ids: [targeting.shots![i]], ...(types ? { types } : {}) } }
        const type = uniformType(one)
        return type ? { ...one, targeting: { ...one.targeting, damageType: type } } : one
    })
}

/**
 * Projéteis automáticos (Force Barrage): uma revisão por alvo com a soma das parcelas dele, antes de qualquer
 * mitigação (Player Core pg. 332). Sem teste: o diálogo aplica o dano direto.
 */
function groupShots(roll: Roll): Roll[] {
    const { targeting, damage } = roll
    if (!targeting?.shots || !damage || targeting.shots.length !== damage.parts.length) return []
    return targeting.ids.map((id, i) => {
        const indexes = targeting.shots!.flatMap((shot, j) => (shot === id ? [j] : []))
        const parts = indexes.map(j => damage.parts[j])
        const types = targeting.types ? indexes.map(j => targeting.types![j]) : undefined
        const total = parts.reduce((n, p) => n + p.total, 0)
        const one = { ...roll, id: `${roll.id}.${i + 1}`, damage: { parts, total },
            sub: [roll.sub, `${indexes.length}×`].filter(Boolean).join(' · '),
            targeting: { combatId: targeting.combatId, ids: [id], ...(types ? { types } : {}) } }
        const type = uniformType(one)
        return type ? { ...one, targeting: { ...one.targeting, damageType: type } } : one
    })
}

/**
 * Quantos alvos a cadeia alcança, na ordem dos saltos (Player Core pg. 319): "The chain ends if any one of the targets
 * critically succeeds at its save". Quem teve o sucesso crítico foi alcançado; os seguintes, não.
 */
export function chainReach(degrees: ReadonlyArray<Degree | undefined>): number {
    const end = degrees.indexOf('critSuccess')
    return end < 0 ? degrees.length : end + 1
}

/** Rolagem de projéteis já agrupada por alvo: sem ataque nem salvaguarda. */
export const autoHit = (roll: Pick<Roll, 'check' | 'damage' | 'rays'>) => !roll.rays && !roll.check && !!roll.damage && !roll.damage.basic

/** O feed antigo não identifica tipos canônicos. O mestre confere o tipo e a CD. */
export function recentDamage(rolls: readonly Roll[], attack: boolean, now: number) {
    return rolls.flatMap(({ id, at, by, title, check, damage, initiative, rays, targeting }) => {
        if (initiative || rays || !damage || damage.total <= 0 || now - at > 600_000 || at > now + 60_000) return []
        // Várias parcelas só com o tipo canônico de cada uma, todas iguais (o diálogo aplica um tipo).
        if (damage.parts.length !== 1 ? !uniformType({ damage, targeting }) : damage.parts[0].persistent) return []
        if (attack ? !check || !damage.crit || damage.basic : check || !damage.basic) return []
        return [{ id, at, by, title, check, damage }]
    }).slice(0, 5)
}
