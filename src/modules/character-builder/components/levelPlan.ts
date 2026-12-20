// Prévia de um avanço de vários níveis: compila o rascunho em cada nível do caminho e compara com o anterior
// (`levelDiff`), para mostrar o que muda sozinho, o que passa a pedir escolha e o que vira aviso, antes de confirmar.
import { compileBuild } from '../engine/compile'
import type { Compiled, CompileContext, Pending, Warning } from '../engine/types'
import type { BuildState } from '../types'
import { slotGains, statDiff, type DiffRow } from './levelDiff'

export interface LevelStep {
    level: number
    /** Números que mudam sozinhos em relação ao nível anterior. */
    stats: DiffRow[]
    slotGains: string[]
    /** Características de classe do nível. */
    features: { name: string; id?: string }[]
    /** Decisões novas do nível (slots de talento, escolhas de classe, perícias, boosts); `missing` = só o acréscimo. */
    asks: Pending[]
    /** Pendências que já existiam antes deste nível e continuam em aberto. */
    carried: Pending[]
    /** Avisos que não existiam no nível anterior (consequências: pré-requisito perdido, escolha órfã…). */
    newWarnings: Warning[]
    /** Avisos que sumiram neste nível. */
    resolvedWarnings: Warning[]
    pendingCount: number
}

export interface LevelPlan {
    from: number
    to: number
    steps: LevelStep[]
    /** A diferença líquida entre o nível de partida e o final. */
    total: DiffRow[]
    totalAsks: number
}

const warnKey = (w: Warning) => `${w.code}|${w.ref ?? ''}|${w.entryId ?? ''}`

/**
 * O que o nível acrescenta, pela chave estável e pela variação de `missing` entre os dois compilados: o campo `level` das
 * pendências de magia é o nível atual, então uma dívida antiga (assinatura do rank 1) não pode passar por decisão nova.
 */
function newAsks(prev: Compiled, next: Compiled): { asks: Pending[]; carried: Pending[] } {
    const before = new Map<string, number>()
    for (const p of prev.pending) before.set(p.key, (before.get(p.key) ?? 0) + p.missing)
    const asks: Pending[] = []
    const carried: Pending[] = []
    for (const p of next.pending) {
        const had = before.get(p.key) ?? 0
        before.set(p.key, Math.max(0, had - p.missing))
        if (p.missing > had) asks.push({ ...p, missing: p.missing - had })
        if (had > 0) carried.push({ ...p, missing: Math.min(had, p.missing) })
    }
    return { asks, carried }
}

/** Compila `state` em cada nível de `from + 1` até `to` (sem alterar o estado). */
export function planAdvance(state: BuildState, ctx: CompileContext, to: number): LevelPlan {
    const from = state.level
    const steps: LevelStep[] = []
    let prev: Compiled = compileBuild(state, ctx)
    const start = prev
    for (let level = from + 1; level <= to; level++) {
        const next = compileBuild({ ...state, level }, ctx)
        const before = new Set(prev.warnings.map(warnKey))
        const after = new Set(next.warnings.map(warnKey))
        steps.push({
            level,
            stats: statDiff(prev, next).filter((d) => d.label !== 'Nível' && d.label !== 'Level'),
            slotGains: slotGains(prev, next),
            features: next.classFeatures.filter((f) => f.level === level),
            ...newAsks(prev, next),
            newWarnings: next.warnings.filter((w) => !before.has(warnKey(w))),
            resolvedWarnings: prev.warnings.filter((w) => !after.has(warnKey(w))),
            pendingCount: next.pending.length,
        })
        prev = next
    }
    return { from, to, steps, total: statDiff(start, prev), totalAsks: steps.reduce((n, s) => n + s.asks.reduce((count, p) => count + p.missing, 0), 0) }
}
