import type { TableRoll } from '../../dice/tableRoll'
import { tr } from '../../i18n'
import { BLOCKABLE_TYPES } from '../character-viewer/shield'
import { computeDamage } from './damage'
import type { DamageEntry } from './damagePlan'
import { DAMAGE_TYPES } from './defenses'
import { armorClass, autoHit, degreeOfSuccess, strikeDamage, uniformType, type Degree } from './resolution'
import type { CombatantView } from './types'

// Aplicação automática (etapa 7): só o que não pede decisão de ninguém. Qualquer dúvida devolve o motivo e a
// rolagem fica na lista de revisão do mestre, com a mesma prévia de sempre.
// AON 2286 (graus), 2301 (dano), Shield Block (Feats 5212: reação a dano físico de ataque).

/** Condições que pedem teste simples (ocultação, escondido, não detectado, invisível) antes do dano. */
const FLAT_CHECK = ['concealed', 'hidden', 'undetected', 'invisible']

export type AutoResult =
    | { ok: true; entries: DamageEntry[]; lines: Array<{ name: string; degree?: Degree; final: number }> }
    | { ok: false; reason: string }

const fail = (reason: string): AutoResult => ({ ok: false, reason })

export function autoResolve(roll: TableRoll, views: ReadonlyMap<string, CombatantView>, combatId: string | null): AutoResult {
    const t = roll.targeting
    const damage = roll.damage
    if (!t || !damage || t.combatId !== combatId) return fail(tr('fora deste combate', 'outside this combat'))
    if (roll.rays) return fail(tr('raios vão por impacto', 'rays go per hit'))
    if (damage.basic || t.save) return fail(tr('salvaguarda dos alvos', 'targets roll saves'))
    const type = t.damageType ?? uniformType(roll)
    if (!type || type === 'untyped' || !(DAMAGE_TYPES as readonly string[]).includes(type)) return fail(tr('tipo de dano a conferir', 'damage type to check'))
    const targets = t.ids.map((id) => views.get(id))
    if (!targets.length || targets.some((v) => !v)) return fail(tr('alvo fora do encontro', 'target not in the encounter'))
    const lines: Array<{ name: string; degree?: Degree; final: number }> = []
    const entries: DamageEntry[] = []
    for (const view of targets as CombatantView[]) {
        if (view.current <= 0) return fail(tr('alvo já caído', 'target already down'))
        if (FLAT_CHECK.some((c) => (view.conditions[c] ?? 0) > 0)) return fail(tr('teste simples pendente', 'flat check pending'))
        let amount = damage.total
        let degree: Degree | undefined
        if (roll.check) {
            if (t.ids.length !== 1 || !(view.combatant.ac > 0)) return fail(tr('CA desconhecida', 'unknown AC'))
            degree = degreeOfSuccess(roll.check.d20, roll.check.total, armorClass(view)) ?? undefined
            if (!degree) return fail(tr('d20 inválido', 'invalid d20'))
            amount = strikeDamage(degree, damage.total, damage.crit?.total)
            // Pode bloquear: a reação é do defensor (ou do mestre), nunca automática.
            if (amount > 0 && BLOCKABLE_TYPES.has(type) && view.shield?.canBlock) return fail(tr('Bloqueio com Escudo possível', 'Shield Block possible'))
        } else if (!autoHit(roll)) {
            return fail(tr('sem teste conhecido', 'no known check'))
        }
        const final = computeDamage({ amount, type, outcome: 'none' }, view.defense).final
        lines.push({ name: view.combatant.name, degree, final })
        if (final > 0) entries.push({ view, amount: final })
    }
    return { ok: true, entries, lines }
}
