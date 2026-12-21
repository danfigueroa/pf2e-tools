import type { TableRoll } from '../../dice/tableRoll'
import { tr } from '../../i18n'
import { BLOCKABLE_TYPES } from '../character-viewer/shield'
import { computeDamage, scaleParts } from './damage'
import type { DamageEntry } from './damagePlan'
import { DAMAGE_TYPES, type DamagePart } from './defenses'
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

export function autoResolve(roll: TableRoll, views: ReadonlyMap<string, CombatantView>, combatId: string | null,
    decisions: BlockDecisions = new Map()): AutoResult {
    const t = roll.targeting
    const damage = roll.damage
    if (!t || !damage || t.combatId !== combatId) return fail(tr('fora deste combate', 'outside this combat'))
    if (t.heal || t.review) return fail(tr('o mestre decide por alvo', 'the GM decides per target'))
    if (roll.rays) return fail(tr('raios vão por impacto', 'rays go per hit'))
    if (damage.basic || t.save) return fail(tr('salvaguarda dos alvos', 'targets roll saves'))
    const type = t.damageType ?? uniformType(roll)
    // Vários tipos (runa de fogo num Golpe cortante): só com o tipo canônico de cada parcela e sem persistente.
    const mixed = !type ? mixedParts(roll) : null
    if (!mixed && (!type || type === 'untyped' || !(DAMAGE_TYPES as readonly string[]).includes(type))) return fail(tr('tipo de dano a conferir', 'damage type to check'))
    const hit = (amount: number) => ({ amount, type: type ?? 'untyped', ...(mixed ? { parts: scaleParts(mixed, amount) } : {}) })
    const targets = t.ids.map((id) => views.get(id))
    if (!targets.length || targets.some((v) => !v)) return fail(tr('alvo fora do encontro', 'target not in the encounter'))
    const lines: Array<{ id: string; name: string; degree?: Degree; final: number }> = []
    const entries: DamageEntry[] = []
    for (const view of targets as CombatantView[]) {
        if (view.current <= 0) return fail(tr('alvo já caído', 'target already down'))
        if (FLAT_CHECK.some((c) => (view.conditions[c] ?? 0) > 0)) return fail(tr('teste simples pendente', 'flat check pending'))
        let amount = damage.total
        let degree: Degree | undefined
        if (roll.check) {
            if (t.ids.length !== 1 || !(view.combatant.ac > 0)) return fail(tr('CA desconhecida', 'unknown AC'))
            degree = degreeOfSuccess(roll.check.d20, roll.check.total, armorClass(view, t.covers?.[0])) ?? undefined
            if (!degree) return fail(tr('d20 inválido', 'invalid d20'))
            // Imune a acertos críticos (AON: o crítico vira acerto comum, mas o dano extra exclusivo do crítico da
            // ficha não se separa daqui): o mestre confere.
            if (degree === 'critSuccess' && view.combatant.immunities.some((i) => /critical hits?/i.test(i))) return fail(tr('imune a acerto crítico', 'immune to critical hits'))
            amount = strikeDamage(degree, damage.total, damage.crit?.total)
            // O crítico da ficha traz só o total: com vários tipos, o que passa do dobro não diz de que tipo é.
            if (mixed && degree === 'critSuccess' && amount !== 2 * damage.total) return fail(tr('crítico com vários tipos', 'critical with several types'))
            // Pode bloquear: a reação é do defensor (ou do mestre), nunca automática.
            const canBlock = amount > 0 && !!view.shield?.canBlock && view.blockReaction !== 'none'
                && (mixed ? mixed.some((p) => BLOCKABLE_TYPES.has(p.type)) : BLOCKABLE_TYPES.has(type!))
            if (canBlock) {
                // Monstro: o mestre decide na revisão. Personagem: o dono da ficha decide (ou o mestre assume).
                if (view.combatant.kind !== 'pc') return fail(tr('Bloqueio com Escudo possível', 'Shield Block possible'))
                const decision = decisions.get(view.combatant.id)
                const before = computeDamage({ ...hit(amount), outcome: 'none' }, view.defense).final
                if (!decision) return { ok: false, reason: tr('aguardando Bloqueio com Escudo', 'waiting for Shield Block'), block: { id: view.combatant.id, damage: before } }
                if (decision === 'block' && before > 0) {
                    const final = computeDamage({ ...hit(amount), outcome: 'none', blockHardness: view.shield!.stats.hardness }, view.defense).final
                    lines.push({ id: view.combatant.id, name: view.combatant.name, degree, final })
                    entries.push({ view, amount: final, blockFrom: before })
                    continue
                }
            }
        } else if (!autoHit(roll)) {
            return fail(tr('sem teste conhecido', 'no known check'))
        }
        const final = computeDamage({ ...hit(amount), outcome: 'none' }, view.defense).final
        lines.push({ id: view.combatant.id, name: view.combatant.name, degree, final })
        if (final > 0) entries.push({ view, amount: final })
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

/** Bônus de salvaguarda do monstro agora (sem ele, o encontro é antigo: revisão). */
export function npcSaveBonus(view: CombatantView, key: 'fortitude' | 'reflex' | 'will'): number | null {
    const base = view.combatant.saves?.[key]
    return typeof base === 'number' ? base + view.mods.total[key] : null
}

/**
 * Salvaguarda básica em área (AON 2297): um dano para todos, cada alvo com o próprio grau, Evasion e afins
 * incluídos. Espera enquanto falta resposta de jogador; qualquer outra dúvida vai para a revisão. Cadeia: na ordem dos
 * saltos, para no primeiro sucesso crítico, sem esperar nem ferir quem viria depois.
 */
export function autoResolveSave(roll: TableRoll, views: ReadonlyMap<string, CombatantView>, combatId: string | null,
    answers: ReadonlyMap<string, SaveAnswer>): SaveResult {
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
        if (view.current <= 0) return fail(tr('alvo já caído', 'target already down'))
        const answer = answers.get(id)
        if (!answer) return { ok: false, waiting: true, reason: tr('aguardando salvaguarda', 'waiting for a save') }
        const rolled = degreeOfSuccess(answer.die, answer.die + answer.bonus, save.dc)
        if (!rolled) return fail(tr('d20 inválido', 'invalid d20'))
        const pc = view.combatant.kind === 'pc'
        const adjusted = adjustSaveDegree(rolled, save.key, defenderUpgrades(view.combatant), pc)
        if (adjusted.review) return fail(adjusted.review === 'features' ? tr('características de salvaguarda desconhecidas', 'unknown save features') : adjusted.review)
        const final = computeDamage({ amount: roll.damage.total, type: type ?? 'untyped', parts: mixed ?? undefined, outcome: adjusted.degree }, view.defense).final
        lines.push({ id: view.combatant.id, name: view.combatant.name, degree: adjusted.degree, final })
        if (final > 0) entries.push({ view, amount: final })
        if (t.chain && adjusted.degree === 'critSuccess') break
    }
    return { ok: true, entries, lines }
}
