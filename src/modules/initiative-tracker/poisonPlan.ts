// O veneno que estava na arma (Poison Weapon), depois do acerto: o alvo faz a salvaguarda e, se falhar, entra no estágio com o
// dano, as condições e o persistente dele. A conta é a mesma da aflição posta à mão (`addAffliction`), sem gravar nada.
//
// GM Core pg. 248: só o acerto expõe o alvo, e o veneno de injeção exige dano perfurante ou cortante. Player Core pg. 430: quem já
// está com o MESMO veneno sobe 1 estágio na falha (2 na crítica), sem mexer na duração máxima.
import type { CombatChange } from '../../services/combatApply'
import type { Targeting } from '../../dice/targeting'
import type { FollowUp } from '../../dice/verdict'
import { tr } from '../../i18n'
import { advanceStage, initialStage, newAffliction, stageConditions, stageDamage, type AfflictionDef, type AfflictionState } from './afflictions'
import { npcSaveBonus, saveDegree } from './autoApply'
import { computeDamage } from './damage'
import { damageTypeLabel, isImmune } from './defenses'
import { parseFormula } from './dice'
import type { MonsterEffect, MonsterLine } from './monsterAttack'
import { drainedLoss, type ResolvedEffect } from './monsterEffects'
import { conditionLabel } from './monsterOutcomes'
import { syncFromAffliction, type PersistentDamage } from './persistentDamage'
import type { CombatantView } from './types'

export type PoisonDef = AfflictionDef & { traits?: string[]; level?: number | null }
type PoisonLink = NonNullable<Targeting['poison']>

export interface Exposure {
    line: FollowUp
    /** PV que o estágio tira, já com as defesas. */
    damage: number
    /** Ausente: passou, ou nada a gravar. */
    affliction?: AfflictionState
}

const DEGREE = { critFail: 'critFailure', fail: 'failure', success: 'success', critSuccess: 'critSuccess' } as const
const has = (def: PoisonDef, trait: string) => !!def.traits?.some((t) => t.toLowerCase() === trait)

/**
 * O que acontece com quem levou o Golpe envenenado. `null` = o veneno nem chegou a ele.
 * `types`: os tipos do dano que entrou ('untyped' = a ficha não disse). `die`: um dado de N faces, o mesmo a cada nova tentativa.
 */
export function expose(link: PoisonLink, def: PoisonDef | null, view: CombatantView, hit: { damage: number; types: readonly string[] },
    die: (key: string, faces: number) => number): Exposure | null {
    // Monstro que caiu com o Golpe não precisa mais da salvaguarda.
    if (view.combatant.kind === 'npc' && view.current + view.temp <= hit.damage) return null
    const line: FollowUp = { name: link.name }
    if (!def) return { line: { ...line, state: 'check' }, damage: 0 }
    if (has(def, 'injury') && (hit.damage <= 0 || !hit.types.some((t) => t === 'piercing' || t === 'slashing' || t === 'untyped'))) return null
    if (['poison', 'disease', 'curse'].some((t) => has(def, t) && (isImmune(view.defense.immunities, t) || isImmune(view.defense.immunities, t + 's')))) return { line: { ...line, state: 'immune' }, damage: 0 }
    const bonus = def.save ? npcSaveBonus(view, def.save) : null
    if (!def.save || !def.dc || bonus === null) return { line: { ...line, state: 'check' }, damage: 0 }

    const d20 = die('save', 20)
    const degree = saveDegree(view, def.save, def.dc, d20, has(def, 'incapacitation') && def.level != null ? def.level : undefined)!
    Object.assign(line, { against: def.save, dc: def.dc, degree, save: { d20, mod: bonus } })
    const entered = initialStage(DEGREE[degree])
    if (entered === null) return { line, damage: 0 }

    const current = view.afflictions.find((a) => a.def.name.toLowerCase() === def.name.toLowerCase())
    // O combate não conta o início: o mestre aplica a aflição quando o tempo passar.
    if (def.onsetRaw && !current) return { line: { ...line, state: 'onset', onset: def.onsetRaw }, damage: 0 }
    const affliction = current ? advanceStage(current, entered)! : newAffliction(def, Math.min(entered, def.stages.length))
    line.stage = affliction.stage
    const labels = link.stages?.[affliction.stage - 1]
    if (labels?.length) line.effects = labels
    // Já estava no último estágio: não entrou em outro, e o dano não se repete.
    if (current?.stage === affliction.stage) return { line, damage: 0, affliction }

    let damage = 0
    for (const [i, entry] of stageDamage(affliction).entries()) {
        const f = entry.persistent ? null : parseFormula(entry.formula)
        if (!f) continue
        const rolled = Array.from({ length: f.count }, (_, n) => die(`${i}.${n}`, f.faces)).reduce((a, b) => a + b, f.flat)
        damage += computeDamage({ amount: Math.max(0, rolled), type: entry.type, outcome: 'none' }, view.defense).final
    }
    if (damage) line.damage = damage
    const drained = stageConditions(affliction).drained
    return { line, affliction, damage: damage + (drained ? drainedLoss(view, { conditions: [{ id: 'drained', value: drained }] }) : 0) }
}

/**
 * Veneno, doença ou maldição de monstro (`MonsterEffect.affliction`): cada alvo faz a salvaguarda e entra no estágio. `die`: um dado
 * de N faces. O que não é condição nem dano fica no texto do estágio, no cartão do alvo.
 */
export function resolveAffliction(effect: MonsterEffect, views: readonly CombatantView[], die: (faces: number) => number): ResolvedEffect {
    // O mestre pode ter trocado a salvaguarda ou a CD no diálogo. Sem Golpe no meio, "injury" não tem o que conferir.
    const def: PoisonDef = { ...effect.affliction!, save: effect.save?.key ?? null, dc: effect.save?.dc ?? null, traits: effect.affliction!.traits?.filter((t) => !/^injury$/i.test(t)) }
    const lines: MonsterLine[] = []
    const entries: ResolvedEffect['entries'] = []
    const outcomes: ResolvedEffect['outcomes'] = []
    const later: NonNullable<ResolvedEffect['later']> = []
    for (const view of views) {
        const { id, name } = view.combatant
        const hit = expose({ name: def.name, stages: def.stages.map((s) => s.conditions.map((c) => conditionLabel({ id: c.id, value: c.value ?? 1 }))) },
            def, view, { damage: 0, types: [] }, (_, faces) => die(faces))
        if (!hit) continue
        const { state, degree, save, stage, onset } = hit.line
        const effects = [
            ...(state === 'immune' ? [tr('Imune', 'Immune')] : state === 'onset' ? [tr(`começa em ${onset}`, `starts after ${onset}`)] : []),
            ...(stage ? [tr(`Estágio ${stage}`, `Stage ${stage}`)] : []), ...(hit.line.effects ?? []),
            ...(hit.affliction ? stageDamage(hit.affliction).filter((e) => e.persistent).map((e) => tr(`${e.formula} ${damageTypeLabel(e.type).toLowerCase()} persistente`, `${e.formula} persistent ${damageTypeLabel(e.type).toLowerCase()}`)) : []),
        ]
        lines.push({ name, ...(degree ? { degree } : {}), ...(save ? { save } : {}), ...(hit.line.damage ? { damage: hit.line.damage } : {}), ...(effects.length ? { effects } : {}) })
        outcomes.push({ id, ...(degree ? { degree } : {}) })
        if (hit.affliction) entries.push({ view, amount: hit.damage, affliction: hit.affliction })
        if (state === 'onset' && degree) later.push({ id, affliction: newAffliction(def, Math.min(initialStage(DEGREE[degree])!, def.stages.length)) })
    }
    return { cards: [{ lines }], entries, outcomes, ...(later.length ? { later } : {}) }
}

/** Junta a aflição às mudanças do Golpe. O "antes" sai do que está gravado (cru): o banco compara byte a byte. */
export function withAffliction(changes: CombatChange[], view: CombatantView, raw: Record<string, unknown>, affliction: AfflictionState): CombatChange[] {
    const { combatant } = view
    const list = view.afflictions.some((a) => a.id === affliction.id)
        ? view.afflictions.map((a) => (a.id === affliction.id ? affliction : a)) : [...view.afflictions, affliction]
    if (combatant.kind === 'npc') {
        const mine = changes.find((c) => c.kind === 'npc' && c.id === combatant.id) as Extract<CombatChange, { kind: 'npc' }> | undefined
        const persistent = lasting(mine?.after.persistent as PersistentDamage[] | undefined, view, affliction)
        const next: CombatChange = { kind: 'npc', id: combatant.id,
            before: { ...mine?.before, afflictions: (raw.afflictions as unknown[] | null | undefined) ?? [], ...(persistent ? { persistent: mine?.before.persistent ?? (raw.persistent as unknown[] | null | undefined) ?? [] } : {}) },
            after: { ...mine?.after, afflictions: list, ...(persistent ? { persistent } : {}) } }
        return [...changes.filter((c) => c !== mine), next]
    }
    const { slug } = combatant
    const mine = changes.find((c) => c.kind === 'pc' && c.field === 'persistent') as Extract<CombatChange, { kind: 'pc' }> | undefined
    const persistent = lasting(mine?.after as PersistentDamage[] | undefined, view, affliction)
    const field = (name: 'afflictions' | 'persistent', after: unknown): CombatChange =>
        ({ kind: 'pc', slug, field: name, before: raw[name] ?? null, after, ...(raw[name] == null ? { restore: [] } : {}) })
    return [...changes.filter((c) => c !== mine || !persistent), field('afflictions', list), ...(persistent ? [field('persistent', persistent)] : [])]
}

/** O persistente do estágio somado ao que o Golpe deixou, ou null se nada muda. */
function lasting(fromStrike: PersistentDamage[] | undefined, view: CombatantView, affliction: AfflictionState): PersistentDamage[] | null {
    const base = fromStrike ?? view.persistent
    const next = syncFromAffliction(base, affliction.id, affliction)
    return next.length === base.length && next.every((p) => base.includes(p)) ? null : next
}
