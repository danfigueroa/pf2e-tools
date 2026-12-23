// Efeitos de fortuna que a ficha automatiza: "role duas vezes e fique com o melhor".
//
// Textos conferidos na AON (nov/2026):
//   - Sure Strike (Player Core pg. 361; True Strike no pré-Remaster), magia de 1º rank, 1 ação, traço fortune:
//     "The next time you make an attack roll before the end of your turn, roll it twice and use the better
//     result. The attack ignores circumstance penalties to the attack roll and any flat check required due to the
//     target being concealed or hidden. You are then temporarily immune to sure strike for 10 minutes."
//   - Wish for Luck (antecedente Genie-Blessed, Secrets of Magic pg. 30), ação livre, fortune, 1×/dia:
//     "Trigger You are about to roll an attack roll, saving throw, or skill check; Effect … Roll the check twice
//     and take the higher result."  (Percepção não é perícia: fica de fora.)
//   - Guide the Timeline (Chronoskimmer, Dark Archive pg. 186), 1 ação de OUTRO personagem, 1×/dia: "the next time within
//     the next round that ally makes an attack roll or skill check, they roll it twice and take the higher result". Chega
//     pelo feed (`src/dice/twice.ts`); o inimigo, que fica com o menor, é da Iniciativa.
//   - Turn Back the Clock (Chronoskimmer, Dark Archive pg. 186), reação, 1×/dia: "You fail a skill check or saving throw…
//     You reroll the triggering check with a +1 circumstance bonus… You must use the new result, even if it's worse". Vem
//     DEPOIS do resultado, como o Rewrite Fate: não é chip, é botão na tela do resultado.
//
// Efeitos de fortuna não se somam (só um vale numa rolagem): os chips se excluem, e o estratagema de ataque do
// Investigador (que também é fortuna) os desliga. O d20 descartado vai em `check.discarded`, que as estatísticas
// nunca leem.

import { hasSpecial } from '../../pathbuilder/specials'
import { parseFeatEntry, type BuildInfo } from '../../pathbuilder/types'
import type { TableRoll } from '../../dice/tableRoll'
import { rollDie } from '../../dice/roll'
import { GUIDE_TIMELINE, keepOfTwo, type PendingTwice } from '../../dice/twice'
import { withoutPenalties, type ConditionModifiers } from './conditions'
import { classDc } from './fighter'
import { spellcasterStats } from './helpers'
import { mesaKey } from '../../services/mesa'
import { slotKey, type SpellSlotsApi } from './components/useSpellSlots'
import type { CastResource } from './spellCast'
import { tr } from '../../i18n'

export type FortuneContext = 'attack' | 'save' | 'skill'
export type FortuneId = 'sure-strike' | 'wish-for-luck' | 'guide'

export interface FortuneSource {
    id: FortuneId
    label: string
    /** O que custa, para o chip. */
    cost: string
    /** O que a mesa lê junto da rolagem. */
    note: string
}

/** Nome da magia (Remaster e o pré-Remaster) — a mesma regra. */
const SURE_STRIKE_NAMES = ['sure strike', 'true strike']
export const WISH_FOR_LUCK = 'Wish for Luck'
/** Chave no campo `uses` (zerado pelo Novo dia). */
export const WISH_FOR_LUCK_USE = 'wish for luck'

/** A magia na ficha (preparada, no repertório ou no grimório), com o nome como a ficha a escreve. */
export function sureStrikeName(build: BuildInfo): string | null {
    for (const c of build.spellCasters ?? []) {
        for (const l of [...(c.spells ?? []), ...(c.prepared ?? [])]) {
            const hit = l.list.find((n) => SURE_STRIKE_NAMES.includes(n.trim().toLowerCase()))
            if (hit) return hit
        }
    }
    return null
}

export const hasWishForLuck = (build: BuildInfo): boolean =>
    hasSpecial(build, WISH_FOR_LUCK)

/** Também é a chave no campo `uses`: a mesma do botão "Usar" do talento, que devolve o uso. */
export const TURN_BACK = 'Turn Back the Clock'
export const hasTurnBack = (build: BuildInfo): boolean =>
    (build.feats ?? []).some((f) => parseFeatEntry(f).name.trim().toLowerCase() === TURN_BACK.toLowerCase())

/** "Your chronoskimmer DC": a maior entre a CD de classe e a de magia, com as condições de agora. */
export const chronoskimmerDc = (build: BuildInfo, mods: ConditionModifiers): number =>
    Math.max(classDc(build) + mods.total.classDc, ...(build.spellCasters ?? []).map((c) => spellcasterStats(build, c).dc + mods.total.spellDc))

/** As fontes de fortuna que a ficha tem para esta rolagem. */
export function fortuneSourcesFor(build: BuildInfo, ctx: FortuneContext, sureCast = false, guide: PendingTwice | null = null): FortuneSource[] {
    const out: FortuneSource[] = []
    // Já conjurada, o chip aparece mesmo fora das listas da ficha (bastão, pergaminho).
    const sure = ctx === 'attack' ? sureStrikeName(build) ?? (sureCast ? 'Sure Strike' : null) : null
    if (sure) {
        out.push({
            id: 'sure-strike',
            label: sure,
            cost: tr('magia · 1 ação + slot', 'spell · 1 action + slot'),
            note: tr(
                `${sure} (fortuna): o maior de 2d20; ignora penalidades de circunstância no ataque e o teste simples de alvo oculto ou escondido. Imune a ${sure} por 10 min.`,
                `${sure} (fortune): the higher of 2d20; ignores circumstance penalties to the attack and the flat check for a concealed or hidden target. Immune to ${sure} for 10 min.`,
            ),
        })
    }
    if (guide?.keep === 'high' && ctx !== 'save') {
        out.push({
            id: 'guide',
            label: GUIDE_TIMELINE,
            cost: tr(`de ${guide.by}`, `from ${guide.by}`),
            note: tr(`${GUIDE_TIMELINE} de ${guide.by} (fortuna): o maior de 2d20.`, `${guide.by}'s ${GUIDE_TIMELINE} (fortune): the higher of 2d20.`),
        })
    }
    if (hasWishForLuck(build)) {
        out.push({
            id: 'wish-for-luck',
            label: WISH_FOR_LUCK,
            cost: tr('ação livre · 1×/dia', 'free action · 1/day'),
            note: tr(`${WISH_FOR_LUCK} (fortuna, 1×/dia): o maior de 2d20.`, `${WISH_FOR_LUCK} (fortune, 1/day): the higher of 2d20.`),
        })
    }
    return out
}

/**
 * Rola o segundo d20 e fica com o maior: o mesmo que rolar os dois juntos. Vale no `check` (ou no primeiro raio —
 * "the next attack roll"). O total segue `d20 + mod`, que os dois validadores conferem.
 */
export function withFortune(roll: TableRoll, note: string, second = rollDie(20)): TableRoll {
    const apply = (c: NonNullable<TableRoll['check']>) => keepOfTwo(c, 'high', second)
    const noted = (roll.note ? `${roll.note} · ${note}` : note).slice(0, 300)
    if (roll.check) return { ...roll, check: apply(roll.check), note: noted }
    if (roll.rays?.length) return { ...roll, rays: roll.rays.map((r, i) => (i === 0 ? { ...r, check: apply(r.check) } : r)), note: noted }
    return roll
}

/**
 * De onde sai a conjuração do Sure Strike, quando ela é paga pelo chip do Golpe: a cópia preparada ainda livre
 * (preparado) ou o slot do rank (espontâneo), do rank mais baixo que tiver. `null` = nada livre (o app avisa e
 * não desconta, como toda conjuração).
 */
export function sureStrikeResource(build: BuildInfo, slots: Pick<SpellSlotsApi, 'usedOf'>, name: string): CastResource | null {
    const casters = build.spellCasters ?? []
    for (let idx = 0; idx < casters.length; idx++) {
        const c = casters[idx]
        const levels = [...(c.spells ?? [])].filter((l) => l.spellLevel > 0).sort((a, b) => a.spellLevel - b.spellLevel)
        for (const l of levels) {
            const copies = l.list.filter((n) => n === name).length
            if (!copies) continue
            if (c.spellcastingType === 'spontaneous') {
                const total = c.perDay?.[l.spellLevel] ?? 0
                const key = slotKey(idx, c.name, l.spellLevel)
                if (total > slots.usedOf(key)) return { kind: 'spontaneous', key, total }
            } else {
                const key = slotKey(idx, c.name, l.spellLevel, name)
                if (copies > slots.usedOf(key)) return { kind: 'slot', key, total: copies }
            }
        }
    }
    return null
}

// ── A conjuração recente do Sure Strike ────────────────────────────────────────
//
// Quem conjura (pelo "Conjurar", pela lista ou pelo próprio chip) deixa um crédito: o próximo Golpe abre com o chip
// ligado e não paga a magia de novo. Vale no turno em que foi conjurada (`actions.turn`, que a Iniciativa e o "Novo
// turno" trocam) e, sem turno contado, por 10 minutos de relógio. Fica no aparelho, por personagem, para sobreviver a
// recarregar a página. Usado o crédito, o registro continua: é dele que sai o aviso da imunidade.

const CAST_TTL_MS = 10 * 60 * 1000
/** A imunidade são 10 minutos NO JOGO (100 rodadas): um combate inteiro, que na mesa leva horas. */
const IMMUNE_NOTICE_MS = 4 * 60 * 60 * 1000

interface SureStrikeCast {
    at: number
    turn: number
    used: boolean
}

const castMemory = new Map<string, SureStrikeCast>()
const castKey = (slug: string) => mesaKey(`pf2e:sure-strike:${slug}`)

function readCast(slug: string): SureStrikeCast | null {
    try {
        const raw = JSON.parse(localStorage.getItem(castKey(slug)) ?? 'null') as Partial<SureStrikeCast> | null
        if (raw && Number.isFinite(raw.at) && Number.isFinite(raw.turn)) return { at: raw.at!, turn: raw.turn!, used: !!raw.used }
    } catch { /* sem storage: vale a memória */ }
    return castMemory.get(slug) ?? null
}

function writeCast(slug: string, cast: SureStrikeCast): void {
    castMemory.set(slug, cast)
    try { localStorage.setItem(castKey(slug), JSON.stringify(cast)) } catch { /* cota cheia: vale a memória */ }
}

export const isSureStrike = (name: string): boolean => SURE_STRIKE_NAMES.includes(name.trim().toLowerCase())

/** `useSpellCast` chama ao registrar uma conjuração nova de Sure Strike. */
export function noteSureStrikeCast(slug: string, turn: number, name: string, now = Date.now()): void {
    if (isSureStrike(name)) writeCast(slug, { at: now, turn, used: false })
}

/** Conjurada neste turno e ainda não usada num ataque. */
export function hasSureStrikeCast(slug: string, turn: number, now = Date.now()): boolean {
    const c = readCast(slug)
    return !!c && !c.used && c.turn === turn && now - c.at <= CAST_TTL_MS
}

/** Gasta a conjuração no ataque, se houver. `true` = já paga. */
export function takeSureStrikeCast(slug: string, turn: number, now = Date.now()): boolean {
    if (!hasSureStrikeCast(slug, turn, now)) return false
    writeCast(slug, { ...readCast(slug)!, used: true })
    return true
}

/** Novo dia: a imunidade já passou. */
export function clearSureStrike(slug: string): void {
    castMemory.delete(slug)
    try { localStorage.removeItem(castKey(slug)) } catch { /* sem storage */ }
}

/** Por que talvez não dê para conjurar Sure Strike agora. Só avisa: o app não sabe quanto tempo passou no jogo. */
export function sureStrikeWarnings(slug: string, mods: Pick<ConditionModifiers, 'rage'>, now = Date.now()): string[] {
    const out: string[] = []
    if (mods.rage) out.push(tr('em Fúria não dá para conjurar Sure Strike (traço concentrar), salvo com algo que libere, como o Moment of Clarity', 'you can\'t cast Sure Strike while raging (concentrate trait), unless something allows it, like Moment of Clarity'))
    const c = readCast(slug)
    if (c && now - c.at <= IMMUNE_NOTICE_MS) {
        const minutes = Math.max(1, Math.round((now - c.at) / 60000))
        out.push(tr(`Sure Strike já conjurada há ${minutes} min de relógio: a imunidade dura 10 minutos no jogo, em geral o combate todo`, `Sure Strike was already cast ${minutes} min ago (real time): the immunity lasts 10 in-game minutes, usually the whole fight`))
    }
    return out
}

/** "The attack ignores circumstance penalties to the attack roll": as condições sem elas, só no ataque. */
export function sureStrikeMods(mods: ConditionModifiers): ConditionModifiers {
    return withoutPenalties(mods, 'circumstance', ['attackStr', 'attackDex', 'attackSpell'])
}
