import { defenseValue, isImmune, mixedDefense, type DamagePart } from './defenses'
import { blockSplit } from '../character-viewer/shield'
import type { TargetDefense } from './types'
import { tr } from '../../i18n'

/** Resultado da salvaguarda do alvo. `none` = dano direto (ataque comum). */
export type SaveOutcome = 'critFail' | 'fail' | 'success' | 'critSuccess' | 'none'

export const OUTCOME_LABELS: Record<SaveOutcome, string> = {
    critFail: tr('Falha crítica', 'Critical failure'),
    fail: tr('Falha', 'Failure'),
    success: tr('Sucesso', 'Success'),
    critSuccess: tr('Sucesso crítico', 'Critical success'),
    none: tr('Direto', 'Direct'),
}

const MULTIPLIERS: Record<SaveOutcome, number> = {
    critFail: 2,
    fail: 1,
    success: 0.5,
    critSuccess: 0,
    none: 1,
}

/** Metade arredonda para baixo, mas 1 de dano pela metade continua 1 (Player Core pg. 407, AON 2307). */
const multiply = (base: number, multiplier: number) =>
    multiplier === 0.5 && base === 1 ? 1 : Math.floor(base * multiplier)

/**
 * Leva as parcelas para um novo total. Dobro: cada uma dobra, e o que passar do dobro (dados só do crítico) fica na
 * primeira, a da arma. Metade: a regra divide o TOTAL; o ponto que sobra dos arredondamentos volta às primeiras ímpares.
 */
export function scaleParts(parts: readonly DamagePart[], total: number): DamagePart[] {
    const sum = parts.reduce((n, p) => n + p.amount, 0)
    if (total <= 0 || sum <= 0) return parts.map(p => ({ ...p, amount: 0 }))
    const factor = total >= 2 * sum ? 2 : total < sum ? 0.5 : 1
    const out = parts.map(p => ({ ...p, amount: Math.floor(p.amount * factor) }))
    let rest = total - out.reduce((n, p) => n + p.amount, 0)
    if (factor !== 0.5) out[0].amount += rest
    else for (let i = 0; rest > 0 && i < parts.length; i++) {
        if (parts[i].amount * factor > out[i].amount) { out[i].amount += 1; rest -= 1 }
    }
    return out
}

export interface DamageBreakdown {
    base: number
    multiplier: number
    afterMultiplier: number
    immune: boolean
    weakness: number
    resistance: number
    /** Quanto a Dureza do escudo segurou (Bloqueio com Escudo); 0 sem bloqueio. */
    blocked: number
    /** O que o escudo toma — o mesmo que passa para o alvo, salvo no Destructive Block. */
    toShield: number
    /** Dano que efetivamente chega ao alvo, já com fraqueza, resistência e escudo. */
    final: number
    absorbedByTemp: number
    toHp: number
    tempAfter: number
    currentAfter: number
}

/**
 * Ordem RAW, e é ela que o memorial exibido segue:
 * base → multiplicador da salvaguarda → imunidade → fraqueza → resistência →
 * escudo → PV temporários → PV.
 *
 * O escudo entra depois das defesas: o Bloqueio com Escudo segura o dano que
 * a criatura TOMARIA, e esse já passou por resistência e fraqueza. O que sobra
 * da Dureza vai inteiro para o alvo e, de novo inteiro, para o escudo.
 *
 * A absorção por PV temporários também acontece dentro de
 * `useHpTracker.applyDamage`/`npcDamage`; aqui ela é recalculada só para a
 * prévia. Os dois usam os mesmos números, então não divergem.
 */
export function computeDamage(
    input: {
        amount: number
        type: string
        /** Vários tipos no mesmo efeito: `amount` é o total deles e `type` não conta. */
        parts?: readonly DamagePart[]
        outcome: SaveOutcome
        /** Dureza do escudo que bloqueia; `null`/ausente = sem bloqueio. */
        blockHardness?: number | null
        /** Destructive Block: o dobro da Dureza segura, e o escudo toma o dobro. */
        blockDestructive?: boolean
    },
    target: TargetDefense,
): DamageBreakdown {
    const base = Math.max(0, Math.floor(input.amount))
    const multiplier = MULTIPLIERS[input.outcome]
    const afterMultiplier = multiply(base, multiplier)
    const mixed = input.parts && input.parts.length > 1 ? mixedDefense(scaleParts(input.parts, afterMultiplier), target) : null

    const immune = mixed ? mixed.immune : isImmune(target.immunities, input.type)
    const weakness = mixed ? mixed.weakness : immune || afterMultiplier <= 0 ? 0 : defenseValue(target.weaknesses, input.type)
    const resistance = mixed ? mixed.resistance : immune || afterMultiplier <= 0 ? 0 : defenseValue(target.resistances, input.type)

    const afterDefense = mixed ? mixed.final : immune ? 0 : Math.max(0, afterMultiplier + weakness - resistance)
    const split = input.blockHardness != null
        ? blockSplit(afterDefense, input.blockHardness, !!input.blockDestructive)
        : null
    const blocked = split?.absorbed ?? 0
    const final = afterDefense - blocked
    const toShield = split?.toShield ?? 0

    const absorbedByTemp = Math.min(target.temp, final)
    const toHp = final - absorbedByTemp

    return {
        base,
        multiplier,
        afterMultiplier,
        immune,
        weakness,
        resistance,
        blocked,
        toShield,
        final,
        absorbedByTemp,
        toHp,
        tempAfter: target.temp - absorbedByTemp,
        currentAfter: Math.max(0, target.current - toHp),
    }
}

/** Memorial em uma linha: "24 → ×½ 12 → fraqueza +5 = 17 → resistência 5 = 12". */
export function describeDamage(b: DamageBreakdown, typeLabel: string): string {
    if (b.immune) return tr(`Imune a ${typeLabel} — 0 de dano`, `Immune to ${typeLabel} — 0 damage`)

    const steps: string[] = [`${b.base}`]
    if (b.multiplier !== 1) {
        steps.push(`${b.multiplier === 0.5 ? '÷2' : `×${b.multiplier}`} = ${b.afterMultiplier}`)
    }
    if (b.weakness > 0) steps.push(tr(`fraqueza ${typeLabel} +${b.weakness}`, `${typeLabel} weakness +${b.weakness}`))
    if (b.resistance > 0) steps.push(tr(`resistência ${typeLabel} −${b.resistance}`, `${typeLabel} resistance −${b.resistance}`))
    // O total só acrescenta informação quando defesa entrou na conta: depois de
    // "×2 = 48" repetir "total 48" é ruído.
    if (b.weakness > 0 || b.resistance > 0) steps.push(`total ${b.final + b.blocked}`)
    if (b.blocked > 0) steps.push(tr(`escudo segurou ${b.blocked} (escudo −${b.toShield})`, `shield absorbed ${b.blocked} (shield −${b.toShield})`))
    if (b.absorbedByTemp > 0) steps.push(tr(`${b.absorbedByTemp} absorvido por PV temporários`, `${b.absorbedByTemp} absorbed by temporary HP`))

    return steps.join(' → ')
}
