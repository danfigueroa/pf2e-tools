// Evolução de nível (plano 3A): XP e marcos, avanço sem débito duplo, redução que preserva escolhas e a diferença entre
// correção histórica, troca concedida no avanço e retreino. TS puro (o `check-builder-levelup` o roda no Node).
import { tr } from '../../../i18n'
import type { BuildState, MesaRules } from '../types'
import type { Compiled } from './types'

export const MAX_LEVEL = 20
/** Player Core pg. 29 ("Leveling Up", Rules.aspx?ID=2065): 1.000 XP por nível; GM Core pg. 56–57: rápido 800, lento 1.200. */
export const DEFAULT_XP_PER_LEVEL = 1000

export type AdvanceMode = 'xp' | 'milestone'
export interface Progression { mode: AdvanceMode; xpPerLevel: number }

export const progressionOf = (rules?: Pick<MesaRules, 'progression'> | null): Progression =>
    rules?.progression ?? { mode: 'xp', xpPerLevel: DEFAULT_XP_PER_LEVEL }

export interface XpPlan {
    /** Níveis que o XP guardado paga (sem o teto de 20). */
    earned: number
    /** Níveis que dá para subir de fato (até o 20). */
    reachable: number
    newLevel: number
    /** XP que sobra depois do débito (o excedente fica para o nível seguinte). */
    remaining: number
    /** Falta para o próximo nível (0 se já alcançou). */
    toNext: number
    /** Já no 20: o XP não paga mais nada. */
    capped: boolean
}

/**
 * O que o XP guardado compra. Cada nível custa o limiar da mesa e o excedente fica (GM Core pg. 56: "reduza o XP em
 * 1.000"). No nível 20 não há o que debitar: o XP fica como está.
 */
export function xpPlan(level: number, xp: number, xpPerLevel = DEFAULT_XP_PER_LEVEL): XpPlan {
    const threshold = Math.max(1, Math.floor(xpPerLevel))
    const have = Math.max(0, Math.floor(xp))
    const earned = Math.floor(have / threshold)
    const room = Math.max(0, MAX_LEVEL - level)
    const reachable = Math.min(earned, room)
    return {
        earned, reachable, newLevel: level + reachable, remaining: have - reachable * threshold,
        toNext: level >= MAX_LEVEL || earned > 0 ? 0 : threshold - have,
        capped: level >= MAX_LEVEL,
    }
}

export interface AdvanceRequest {
    /** O nível em que o jogador estava ao abrir o assistente: o avanço só vale se o rascunho ainda estiver nele. */
    from: number
    to: number
    /** `xp` debita; `milestone` sobe sem mexer no XP (GM Core pg. 57, "story-based leveling"). */
    mode: AdvanceMode
    xpPerLevel?: number
    /** XP ganho na própria sessão do assistente (somado antes do débito). */
    addXp?: number
}

export interface AdvanceResult {
    state: BuildState
    applied: boolean
    /** Por que não aplicou (`stale`: o rascunho já mudou de nível; `xp`: falta XP; `range`: alvo inválido). */
    reason?: 'stale' | 'xp' | 'range'
    debited: number
}

/**
 * Sobe o rascunho. É uma função do estado: se o nível já não é `from` (recarregou, clicou duas vezes, outro aparelho
 * avançou), não faz nada, então o XP nunca é debitado duas vezes.
 */
export function advanceState(state: BuildState, req: AdvanceRequest): AdvanceResult {
    const threshold = Math.max(1, Math.floor(req.xpPerLevel ?? DEFAULT_XP_PER_LEVEL))
    if (state.level !== req.from) return { state, applied: false, reason: 'stale', debited: 0 }
    if (!Number.isInteger(req.to) || req.to <= req.from || req.to > MAX_LEVEL) return { state, applied: false, reason: 'range', debited: 0 }
    const xp = state.xp + Math.max(0, Math.floor(req.addXp ?? 0))
    if (req.mode === 'milestone') return { state: { ...state, level: req.to }, applied: true, debited: 0 }
    const cost = (req.to - req.from) * threshold
    if (xp < cost) return { state, applied: false, reason: 'xp', debited: 0 }
    return { state: { ...state, level: req.to, xp: xp - cost }, applied: true, debited: cost }
}

export interface ReduceResult {
    state: BuildState
    applied: boolean
    /** Escolhas de nível acima do novo nível: ficam no rascunho, só avisamos. */
    preserved: { key: string; level: number }[]
}

/** O nível de cada vaga com escolha (a partir da compilação em nível alto, que lista os slots futuros). */
export function slotLevels(c: Compiled): Map<string, number> {
    const out = new Map<string, number>()
    const put = (list: { key: string; level: number }[]) => { for (const s of list) out.set(s.key, s.level) }
    put(c.featSlots); put(c.featChildren); put(c.classChoices); put(c.saveChoices); put(c.featureChoices); put(c.groupChoices); put(c.skillSlots); put(c.boostGroups)
    return out
}

/** Escolhas guardadas cujo slot é de um nível acima de `level`. `full` é o build compilado em nível alto. */
export function choicesAbove(state: BuildState, full: Compiled, level: number): { key: string; level: number }[] {
    const levels = slotLevels(full)
    return Object.keys(state.choices)
        .flatMap((key) => { const at = levels.get(key); return at !== undefined && at > level ? [{ key, level: at }] : [] })
        .sort((a, b) => a.level - b.level || a.key.localeCompare(b.key))
}

/**
 * Reduz o nível (desfazer um avanço ou corrigir o nível errado). Nunca apaga escolha: o que é de nível acima fica em
 * `choices` e volta quando o personagem reavança. `refundXp` devolve o XP de um avanço feito por XP (o assistente não
 * guarda sessão, então a pessoa diz se aquele avanço foi pago).
 */
export function reduceState(state: BuildState, to: number, opts: { full: Compiled; refundXp?: boolean; xpPerLevel?: number }): ReduceResult {
    if (!Number.isInteger(to) || to < 1 || to >= state.level) return { state, applied: false, preserved: [] }
    const threshold = Math.max(1, Math.floor(opts.xpPerLevel ?? DEFAULT_XP_PER_LEVEL))
    const xp = opts.refundXp ? state.xp + (state.level - to) * threshold : state.xp
    return { state: { ...state, level: to, xp }, applied: true, preserved: choicesAbove(state, opts.full, to) }
}

// --- Correção, troca no avanço e retreino --------------------------------------------------------------------

export type ChangeKind = 'correction' | 'advance-swap' | 'retrain'

export interface ChangePolicy {
    kind: ChangeKind
    /** A partir de que nível a mudança vale: a correção reescreve o nível original; troca e retreino valem do nível atual em diante. */
    effectiveLevel: number
    needsGm: boolean
    /** Tempo de recesso (só retreino). */
    downtime?: string
    restrictions: string[]
    source: string
    allowed: boolean
    /** Por que não pode (retreino de ancestralidade, classe…). */
    blocked?: string
}

/** Chaves de vaga que o retreino não alcança (Player Core pg. 440: ancestralidade, herança, antecedente, classe e atributos). */
const NOT_RETRAINABLE = /^(boosts-|ancestry-boosts|background-|ancestry$|heritage$|class$)/
const LARGE_CHOICE = /^class-choice:/

/** A regra de cada tipo de mudança, para o aviso na tela e o registro no histórico. */
export function changePolicy(kind: ChangeKind, o: { currentLevel: number; slotLevel?: number; slotKey?: string; published?: boolean; spontaneous?: boolean }): ChangePolicy {
    if (kind === 'correction') {
        return {
            kind, effectiveLevel: o.slotLevel ?? o.currentLevel, needsGm: !!o.published, allowed: true,
            source: tr('Rascunho do Criador; Player Core pg. 440 (o GM confere pré-requisitos que ninguém lembra)', 'Builder draft; Player Core pg. 440 (the GM checks prerequisites nobody remembers)'),
            restrictions: [tr('Vale desde o nível em que a escolha foi feita, como se sempre tivesse sido assim.', 'Applies from the level the choice was made, as if it had always been so.'),
                o.published ? tr('A ficha já está na mesa: combine com o GM antes de aplicar.', 'The sheet is already on the table: agree with the GM before applying.')
                    : tr('Ainda não foi para a mesa: corrija à vontade.', 'Not on the table yet: fix freely.')],
        }
    }
    if (kind === 'advance-swap') {
        const ok = o.spontaneous !== false
        return {
            kind, effectiveLevel: o.currentLevel, needsGm: false, allowed: ok,
            source: tr('Player Core pg. 94 (Bardo, repertório); Rules.aspx?ID=2065', 'Player Core pg. 94 (Bard, repertoire); Rules.aspx?ID=2065'),
            ...(ok ? {} : { blocked: tr('Só conjuradores espontâneos trocam magia do repertório ao subir de nível.', 'Only spontaneous casters swap repertoire spells on level up.') }),
            restrictions: [tr('Uma troca por avanço de nível, no momento de subir.', 'One swap per level up, at the moment you level.'),
                tr('A magia nova é do mesmo rank da trocada.', 'The new spell is the same rank as the swapped one.')],
        }
    }
    const blocked = o.slotKey && NOT_RETRAINABLE.test(o.slotKey)
        ? tr('Ancestralidade, herança, antecedente, classe e atributos não se retreinam.', 'Ancestry, heritage, background, class and attribute modifiers cannot be retrained.') : undefined
    return {
        kind, effectiveLevel: o.currentLevel, needsGm: true, allowed: !blocked, ...(blocked ? { blocked } : {}),
        downtime: o.slotKey && LARGE_CHOICE.test(o.slotKey) ? tr('Pelo menos 1 mês, a critério do GM', 'At least 1 month, GM decides') : tr('1 semana de recesso', '1 week of downtime'),
        source: 'Player Core pg. 440; Rules.aspx?ID=2447',
        restrictions: [
            tr('O GM decide se há quem ensine, se dá para retreinar e o pagamento do instrutor.', 'The GM decides whether a teacher exists, whether it can be retrained and any instructor fee.'),
            tr('Talento por talento do mesmo tipo; aumento de perícia por aumento, sem passar do grau trocado.', 'Feat for a feat of the same type; skill increase for a skill increase, not above the traded rank.'),
            tr('Não vale opção que não era possível no nível da escolha original.', 'You cannot pick options that were unavailable at the original level.'),
            tr('Quem perde um pré-requisito perde o uso do que dependia dele.', 'Losing a prerequisite loses what depended on it.'),
        ],
    }
}

/** Registra no histórico do rascunho que uma troca por retreino/exceção foi combinada (nota curta, limite do sanitizador). */
export function recordChange(state: BuildState, o: { kind: 'retrain' | 'override'; by: string; slot: string; level: number; note?: string; at?: string }): BuildState {
    const note = `${o.slot} · ${tr('vale do nível', 'effective from level')} ${o.level}${o.note ? ` · ${o.note}` : ''}`.slice(0, 200)
    return { ...state, history: [...state.history, { at: o.at ?? new Date().toISOString(), by: o.by.slice(0, 60) || '—', note, kind: o.kind }].slice(-100) }
}
