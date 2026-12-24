import type { TableRoll } from '../../dice/tableRoll'
import type { Defense } from '../../dice/verdict'
import { tr } from '../../i18n'
import { BLOCKABLE_TYPES } from '../character-viewer/shield'
import { computeDamage, scaleParts } from './damage'
import type { DamageEntry } from './damagePlan'
import { canonicalDamageType, DAMAGE_TYPES, type DamagePart } from './defenses'
import { critPersistentFor } from './persistentDamage'
import { armorClass, autoHit, degreeOfSuccess, strikeDamage, typedParts, uniformType, type Degree } from './resolution'
import { adjustSaveDegree, defenderUpgrades } from './saveUpgrades'
import type { CombatantView } from './types'

// Aplicação automática (etapa 7): só o que não pede decisão de ninguém. Qualquer dúvida devolve o motivo e a
// rolagem fica na lista de revisão do mestre, com a mesma prévia de sempre.
// AON 2286 (graus), 2301 (dano), Shield Block (Feats 5212: reação a dano físico de ataque).

/** Condições que pedem teste simples (ocultação, escondido, não detectado, invisível) antes do dano. */
const FLAT_CHECK = ['concealed', 'hidden', 'undetected', 'invisible']

export type AutoResult =
    | { ok: true; entries: DamageEntry[]; lines: Array<{ id: string; name: string; degree?: Degree; final: number }> }
    | { ok: false; reason: string; block?: { id: string; damage: number } }

/** A decisão de Bloqueio com Escudo de cada personagem (pedida ao dono da ficha). */
export type BlockDecisions = ReadonlyMap<string, 'block' | 'take'>

const fail = (reason: string): AutoResult => ({ ok: false, reason })

/** As parcelas de vários tipos, ou null se falta algum tipo ou há persistente (o mestre confere). */
function mixedParts(roll: TableRoll): DamagePart[] | null {
    if (roll.damage?.parts.some((p) => p.persistent)) return null
    const parts = typedParts(roll)
    return parts?.every((p) => p.type !== 'untyped' && (DAMAGE_TYPES as readonly string[]).includes(p.type)) ? parts : null
}

/** O crítico repartido pelas parcelas que a ficha mandou, ou null (só o total: o mestre confere). */
function critByType(roll: TableRoll): DamagePart[] | null {
    const share = roll.damage?.crit?.parts
    const types = roll.targeting?.types
    if (!share || !types || share.length !== types.length) return null
    const parts = share.flatMap((amount, i) => (roll.damage!.parts[i].persistent ? [] : [{ type: canonicalDamageType(types[i]) ?? 'untyped', amount }]))
    return parts.every((p) => (DAMAGE_TYPES as readonly string[]).includes(p.type) && p.type !== 'untyped') ? parts : null
}

/**
 * Por que um personagem a 0 PV não se resolve sozinho, ou null. O dano nele mexe em Morrendo, que é do mestre: só quem oferece
 * esse passo (`down`, a rolagem de monstro na Iniciativa) segue. CA e Reflexos levam −4 de Inconsciente (Player Core pg. 446):
 * sem a condição marcada, o grau sairia errado.
 */
export function downReason(view: CombatantView, against: 'ac' | 'fortitude' | 'reflex' | 'will', down: boolean): string | null {
    if (view.current > 0 || view.combatant.kind !== 'pc') return null
    if (!down) return tr('alvo já caído', 'target already down')
    if ((against === 'ac' || against === 'reflex') && !view.conditions.dying && !view.conditions.unconscious) {
        return tr(`${view.combatant.name} está a 0 PV sem Morrendo nem Inconsciente marcado (−4 na CA e em Reflexos)`,
            `${view.combatant.name} is at 0 HP without Dying or Unconscious marked (−4 to AC and Reflex)`)
    }
    return null
}

/** O grau do ataque contra a CA de agora, ou undefined se falta a CA ou um teste simples (ocultação) decide antes. */
export function attackDegree(roll: Pick<TableRoll, 'check' | 'targeting'>, view: CombatantView): Degree | undefined {
    if (!roll.check || !(view.combatant.ac > 0) || FLAT_CHECK.some((c) => (view.conditions[c] ?? 0) > 0)) return undefined
    return degreeOfSuccess(roll.check.d20, roll.check.total, armorClass(view, roll.targeting?.covers?.[0])) ?? undefined
}

export function autoResolve(roll: TableRoll, views: ReadonlyMap<string, CombatantView>, combatId: string | null,
    decisions: BlockDecisions = new Map(), down = false): AutoResult {
    const t = roll.targeting
    const damage = roll.damage
    if (!t || !damage || t.combatId !== combatId) return fail(tr('fora deste combate', 'outside this combat'))
    if (t.heal || t.review) return fail(tr('o mestre decide por alvo', 'the GM decides per target'))
    if (roll.rays) return fail(tr('raios vão por impacto', 'rays go per hit'))
    if (damage.basic || t.save) return fail(tr('salvaguarda dos alvos', 'targets roll saves'))
    // Errou: não importa o tipo do dano nem o escudo.
    const only = roll.check && t.ids.length === 1 ? views.get(t.ids[0]) : undefined
    const missed = only && attackDegree(roll, only)
    if (missed === 'fail' || missed === 'critFail') return { ok: true, entries: [], lines: [{ id: only!.combatant.id, name: only!.combatant.name, degree: missed, final: 0 }] }
    const type = t.damageType ?? uniformType(roll)
    // Vários tipos (runa de fogo num Golpe cortante): só com o tipo canônico de cada parcela e sem persistente.
    const mixed = !type ? mixedParts(roll) : null
    if (!mixed && (!type || type === 'untyped' || !(DAMAGE_TYPES as readonly string[]).includes(type))) return fail(tr('tipo de dano a conferir', 'damage type to check'))
    const critical = mixed ? critByType(roll) : null
    const hit = (amount: number, crit = false) => ({ amount, type: type ?? 'untyped', ...(mixed ? { parts: crit && critical ? critical : scaleParts(mixed, amount) } : {}) })
    const targets = t.ids.map((id) => views.get(id))
    if (!targets.length || targets.some((v) => !v)) return fail(tr('alvo fora do encontro', 'target not in the encounter'))
    const lines: Array<{ id: string; name: string; degree?: Degree; final: number }> = []
    const entries: DamageEntry[] = []
    for (const view of targets as CombatantView[]) {
        // Monstro caído: a rolagem vale, e não há PV a tirar.
        const fallen = downReason(view, roll.check ? 'ac' : 'fortitude', down)
        if (fallen) return fail(fallen)
        if (FLAT_CHECK.some((c) => (view.conditions[c] ?? 0) > 0)) return fail(tr('teste simples pendente', 'flat check pending'))
        let amount = damage.total
        let degree: Degree | undefined
        let lasting: DamageEntry['persistent'] = []
        if (roll.check) {
            if (t.ids.length !== 1 || !(view.combatant.ac > 0)) return fail(tr('CA desconhecida', 'unknown AC'))
            degree = degreeOfSuccess(roll.check.d20, roll.check.total, armorClass(view, t.covers?.[0])) ?? undefined
            if (!degree) return fail(tr('d20 inválido', 'invalid d20'))
            // Imune a acertos críticos (AON: o crítico vira acerto comum, mas o dano extra exclusivo do crítico da
            // ficha não se separa daqui): o mestre confere.
            if (degree === 'critSuccess' && view.combatant.immunities.some((i) => /critical hits?/i.test(i))) return fail(tr('imune a acerto crítico', 'immune to critical hits'))
            amount = strikeDamage(degree, damage.total, damage.crit?.total)
            // Sem a repartição por parcela (ficha antiga), o que passa do dobro não diz de que tipo é.
            if (mixed && !critical && degree === 'critSuccess' && amount !== 2 * damage.total) return fail(tr('crítico com vários tipos', 'critical with several types'))
            // Pode bloquear: a reação é do defensor (ou do mestre), nunca automática.
            if (degree === 'critSuccess') lasting = critPersistentFor(damage.crit?.persistent, view)
            const canBlock = amount > 0 && view.current > 0 && !!view.shield?.canBlock && view.blockReaction !== 'none'
                && (mixed ? mixed.some((p) => BLOCKABLE_TYPES.has(p.type)) : BLOCKABLE_TYPES.has(type!))
            if (canBlock) {
                // Monstro: o mestre decide na revisão. Personagem: o dono da ficha decide (ou o mestre assume).
                if (view.combatant.kind !== 'pc') return fail(tr('Bloqueio com Escudo possível', 'Shield Block possible'))
                const decision = decisions.get(view.combatant.id)
                const before = computeDamage({ ...hit(amount, degree === 'critSuccess'), outcome: 'none' }, view.defense).final
                if (!decision) return { ok: false, reason: tr('aguardando Bloqueio com Escudo', 'waiting for Shield Block'), block: { id: view.combatant.id, damage: before } }
                if (decision === 'block' && before > 0) {
                    const final = computeDamage({ ...hit(amount, degree === 'critSuccess'), outcome: 'none', blockHardness: view.shield!.stats.hardness }, view.defense).final
                    lines.push({ id: view.combatant.id, name: view.combatant.name, degree, final })
                    entries.push({ view, amount: final, blockFrom: before, ...(lasting.length ? { persistent: lasting } : {}) })
                    continue
                }
            }
        } else if (!autoHit(roll)) {
            return fail(tr('sem teste conhecido', 'no known check'))
        }
        const final = computeDamage({ ...hit(amount, degree === 'critSuccess'), outcome: 'none' }, view.defense).final
        lines.push({ id: view.combatant.id, name: view.combatant.name, degree, final })
        if (final > 0 && (view.current > 0 || view.combatant.kind === 'pc')) entries.push({ view, amount: final, ...(lasting.length ? { persistent: lasting } : {}) })
    }
    return { ok: true, entries, lines }
}

/** O d20 e o bônus de um defensor: o do jogador vem do servidor; o do monstro, o mestre rolou na chegada. */
export type SaveAnswer = { die: number; bonus: number }

export type SaveResult = AutoResult | { ok: false; waiting: true; reason: string }

/** A salvaguarda básica que a rolagem pede, ou null se não é uma que o automático conheça. */
export function basicSave(roll: TableRoll) {
    const t = roll.targeting
    if (!t?.save || !t.dc || t.review || !roll.damage?.basic || roll.check || roll.rays || t.shots) return null
    return { key: t.save, dc: t.dc }
}

/** Bônus de salvaguarda do alvo agora, com as condições (sem ele, o encontro é antigo: revisão). */
export function npcSaveBonus(view: CombatantView, key: 'fortitude' | 'reflex' | 'will'): number | null {
    const base = view.combatant.saves?.[key]
    return typeof base === 'number' ? base + view.mods.total[key] : null
}

/** O mesmo com a Percepção: a CD que uma perícia enfrenta é 10 mais isto (Player Core pg. 226). */
export const defenseBonus = (view: CombatantView, key: Defense): number | null => key !== 'perception' ? npcSaveBonus(view, key)
    : typeof view.combatant.perception === 'number' ? view.combatant.perception + view.mods.total.perception : null

/**
 * O grau da salvaguarda de um alvo com o d20 dado, já com Evasion, Mythic Resilience e incapacitation (`incap`: o nível a
 * partir do qual o alvo fica um grau melhor). `null` = falta o bônus ou alguma característica pede decisão do mestre.
 */
export function saveDegree(view: CombatantView, key: 'fortitude' | 'reflex' | 'will', dc: number, d20: number, incap?: number): Degree | null {
    const bonus = npcSaveBonus(view, key)
    const rolled = bonus === null ? null : degreeOfSuccess(d20, d20 + bonus, dc)
    if (!rolled) return null
    const adjusted = adjustSaveDegree(rolled, key, defenderUpgrades(view.combatant), view.combatant.kind === 'pc',
        incap !== undefined && view.combatant.level > incap)
    return adjusted.review ? null : adjusted.degree
}

/**
 * Salvaguarda básica em área (AON 2297): um dano para todos, cada alvo com o próprio grau, Evasion e afins
 * incluídos. Espera enquanto falta resposta de jogador; qualquer outra dúvida vai para a revisão. Cadeia: na ordem dos
 * saltos, para no primeiro sucesso crítico, sem esperar nem ferir quem viria depois.
 */
export function autoResolveSave(roll: TableRoll, views: ReadonlyMap<string, CombatantView>, combatId: string | null,
    answers: ReadonlyMap<string, SaveAnswer>, down = false): SaveResult {
    const save = basicSave(roll)
    const t = roll.targeting
    if (!save || !t || !roll.damage) return fail(tr('salvaguarda não básica', 'not a basic save'))
    if (t.combatId !== combatId) return fail(tr('fora deste combate', 'outside this combat'))
    const type = t.damageType ?? uniformType(roll)
    const mixed = !type ? mixedParts(roll) : null
    if (!mixed && (!type || type === 'untyped' || !(DAMAGE_TYPES as readonly string[]).includes(type))) return fail(tr('tipo de dano a conferir', 'damage type to check'))
    const lines: Array<{ id: string; name: string; degree?: Degree; final: number }> = []
    const entries: DamageEntry[] = []
    for (const id of t.ids) {
        const view = views.get(id)
        if (!view) return fail(tr('alvo fora do encontro', 'target not in the encounter'))
        const fallen = downReason(view, save.key, down)
        if (fallen) return fail(fallen)
        const answer = answers.get(id)
        if (!answer) return { ok: false, waiting: true, reason: tr('aguardando salvaguarda', 'waiting for a save') }
        const rolled = degreeOfSuccess(answer.die, answer.die + answer.bonus, save.dc)
        if (!rolled) return fail(tr('d20 inválido', 'invalid d20'))
        const pc = view.combatant.kind === 'pc'
        const adjusted = adjustSaveDegree(rolled, save.key, defenderUpgrades(view.combatant), pc)
        if (adjusted.review) return fail(adjusted.review === 'features' ? tr('características de salvaguarda desconhecidas', 'unknown save features') : adjusted.review)
        const final = computeDamage({ amount: roll.damage.total, type: type ?? 'untyped', parts: mixed ?? undefined, outcome: adjusted.degree }, view.defense).final
        lines.push({ id: view.combatant.id, name: view.combatant.name, degree: adjusted.degree, final })
        if (final > 0 && (view.current > 0 || view.combatant.kind === 'pc')) entries.push({ view, amount: final })
        if (t.chain && adjusted.degree === 'critSuccess') break
    }
    return { ok: true, entries, lines }
}
