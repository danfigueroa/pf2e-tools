import type { TableRoll } from '../../dice/tableRoll'
import { tr } from '../../i18n'
import type { ScaledStrike } from '../monster-scaler/types'
import { parseFormula, rollFormulaDetailed, rollMemorial } from './dice'
import { canonicalDamageType, DAMAGE_TYPES, damageTypeLabel, type DamageType } from './defenses'
import type { Degree } from './resolution'
import type { MonsterCast } from './monsterCast'
import { OUTCOME_LABELS } from './damage'
import { HP_COLOR } from '../../theme'

export type DamageProposal = Pick<TableRoll, 'id' | 'by' | 'title' | 'sub' | 'damage' | 'check' | 'targeting'>
    & { damageType?: DamageType }

export interface MonsterActions {
    targets: { id: string; name: string }[]
    attack: (target: string, strike: ScaledStrike, map: number) => void
    cast: (targets: string[], cast: MonsterCast) => void
}

/** "plus 2d6 fire and Grab" → as parcelas com número e tipo canônico, e o resto (agarrar, persistente, mal) como nota. */
export function strikeRiders(riders: string | null | undefined): { parts: Array<{ formula: string; type: DamageType }>; notes: string[] } {
    const parts: Array<{ formula: string; type: DamageType }> = []
    const notes: string[] = []
    for (const token of (riders ?? '').split(/\s*(?:,|;|\bplus\b|\band\b)\s*/i).filter(Boolean)) {
        const hit = /^(\d+d\d+(?:\s*[+-]\s*\d+)?|\d+)\s+([a-z]+)(?:\s+damage)?$/i.exec(token)
        const type = hit && canonicalDamageType(hit[2].toLowerCase())
        if (type) parts.push({ formula: hit![1].replace(/\s+/g, ''), type })
        else notes.push(token)
    }
    return { parts, notes }
}

/** O dano do acerto crítico com deadly e fatal (Player Core pg. 282), ou null se é só o dobro. */
function critTotal(strike: ScaledStrike, main: { count: number; flat: number }, total: number, mainTotal: number): number | null {
    const roll = (n: number, faces: number) => Array.from({ length: n }, () => 1 + Math.floor(Math.random() * faces)).reduce((a, b) => a + b, 0)
    let extra: number | null = null
    let base = total
    for (const trait of strike.traits ?? []) {
        const deadly = /^deadly (\d*)d(\d+)$/i.exec(trait.trim())
        if (deadly) extra = (extra ?? 0) + roll(Number(deadly[1] || 1), Number(deadly[2]))
        const fatal = /^fatal d(\d+)$/i.exec(trait.trim())
        if (fatal && main.count) {
            base = total - mainTotal + roll(main.count, Number(fatal[1])) + main.flat
            extra = (extra ?? 0) + roll(1, Number(fatal[1]))
        }
    }
    return extra === null ? null : 2 * base + extra
}

/** O golpe pode ser rolado: dano principal com fórmula e tipo canônico. */
export const rollableStrike = (strike: ScaledStrike) =>
    !!strike.damageFormula && !!parseFormula(strike.damageFormula) && DAMAGE_TYPES.some(t => t === strike.damage?.type)

/** Penalidade de ataques múltiplos deste golpe: `map` 0, 1 ou 2; ágil −4/−8 (Player Core pg. 275). */
export const mapPenalty = (strike: Pick<ScaledStrike, 'traits'>, map: number) =>
    -map * ((strike.traits ?? []).some(t => t.trim().toLowerCase() === 'agile') ? 4 : 5)

/** Prévia privada do GM. O bônus publicado nunca vai ao feed da mesa. */
export function monsterAttack(combatId: string, by: string, target: string, strike: ScaledStrike, map = 0): DamageProposal | null {
    if (!rollableStrike(strike)) return null
    const riders = strikeRiders(strike.damage?.riders)
    const list = [{ formula: strike.damageFormula!, type: strike.damage!.type as DamageType }, ...riders.parts]
    const rolls = list.map(part => ({ ...part, roll: rollFormulaDetailed(part.formula), parsed: parseFormula(part.formula) }))
    if (rolls.some(r => !r.roll || !r.parsed)) return null
    const mixed = new Set(list.map(p => p.type)).size > 1
    // Dano mínimo 1 (Player Core pg. 407): a parcela da arma carrega o ajuste.
    const totals = rolls.map((r, i) => (i === 0 ? Math.max(1, r.roll!.total) : r.roll!.total))
    const total = totals.reduce((a, b) => a + b, 0)
    const crit = critTotal(strike, rolls[0].parsed!, total, totals[0])
    const d20 = 1 + Math.floor(Math.random() * 20)
    const bonus = strike.bonus + mapPenalty(strike, map)
    return {
        id: crypto.randomUUID(), by, title: strike.name, ...(mixed ? {} : { damageType: list[0].type }),
        sub: [
            map ? tr(`${map + 1}º ataque (${mapPenalty(strike, map)})`, `${map === 1 ? '2nd' : '3rd'} attack (${mapPenalty(strike, map)})`) : null,
            riders.notes.length ? tr('à parte: ', 'separately: ') + riders.notes.join(', ') : null,
            tr('Confira as condições do atacante e efeitos especiais.', 'Check the attacker\'s conditions and special effects.'),
        ].filter(Boolean).join(' · '),
        targeting: { combatId, ids: [target], ...(mixed ? { types: list.map(p => p.type) } : {}) },
        check: { d20, mod: bonus, total: d20 + bonus, parts: [], mythic: false },
        damage: {
            total, ...(crit !== null ? { crit: { total: crit, note: '' } } : {}),
            parts: rolls.map((r, i) => ({ label: r.formula + ' · ' + rollMemorial(r.roll!), total: totals[i], flat: r.roll!.flat,
                dice: r.roll!.rolls.map(value => ({ faces: r.parsed!.faces, value })) })),
        },
    }
}

const typeLabel = (t: string | undefined) => t && damageTypeLabel(t).toLowerCase()

const ATTACK_DEGREE: Record<Degree, string> = {
    critSuccess: tr('acerto crítico', 'critical hit'), success: tr('acerto', 'hit'), fail: tr('erro', 'miss'), critFail: tr('erro crítico', 'critical miss'),
}

/**
 * O ataque, a magia ou a habilidade de monstro já aplicada, como a mesa o vê no feed: bônus, dados, alvo, grau e dano aplicado (decisão da mesa:
 * o bônus pode aparecer). Sem `targeting` nem `slug`: não vira ação de combate nem conta para personagem.
 */
export function monsterFeedRoll(proposal: DamageProposal, lines: Array<{ name: string; degree?: Degree; damage: number }>): TableRoll {
    // Na salvaguarda o grau é o de quem se defende: "sucesso crítico", nunca "acerto crítico".
    const degree = (d: Degree) => proposal.check ? ATTACK_DEGREE[d] : OUTCOME_LABELS[d].toLowerCase()
    const note = '→ ' + lines.map(l => `${l.name}${l.degree ? ` (${degree(l.degree)})` : ''}: ${l.damage}`).join(' · ')
    return {
        id: proposal.id, at: Date.now(), by: proposal.by.slice(0, 40), color: HP_COLOR, title: proposal.title.slice(0, 60),
        note: note.slice(0, 300),
        ...(proposal.check ? { check: proposal.check } : {}),
        // No feed, o rótulo é a fórmula e o tipo: os dados já aparecem como dados (o memorial é da prévia do mestre).
        ...(proposal.damage ? { damage: { ...proposal.damage, parts: proposal.damage.parts.map((p, i) => ({
            ...p, label: [p.label.split(' · ')[0], typeLabel(proposal.damageType ?? proposal.targeting?.types?.[i])].filter(Boolean).join(' '),
        })) } } : {}),
    }
}
