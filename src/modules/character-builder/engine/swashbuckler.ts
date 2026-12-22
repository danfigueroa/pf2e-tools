// Regras do Swashbuckler que o catálogo não estrutura: Precise Strike, Stylish Combatant, Vivacious Speed e o talento de
// perícia do Stylish Tricks (Player Core 2 pp. 158–161) e o que o arquétipo leva delas (pg. 182).
import { tr } from '../../../i18n'
import type { RuleEntry } from '../rules/types'
import type { FeatSlot } from './slots'
import type { SkillKey } from './types'

const steps = (levels: number[], level: number) => levels.filter((l) => level >= l).length

/**
 * Precise Strike (pg. 158): 2 de precisão e, no finisher, 2d6; +1 e +1d6 no 5º, 9º, 13º e 17º. O Finishing Precision do
 * arquétipo (pg. 182) dá a característica com 1 e 1d6, que não sobem. `null` = não tem.
 */
export function preciseStrike(features: ReadonlySet<string>, level: number): number | null {
    if (features.has('precise strike')) return 2 + steps([5, 9, 13, 17], level)
    return features.has('finishing precision') ? 1 : null
}

/**
 * O dano fixo do golpe comum: arma ou desarmado corpo a corpo, ágil ou de acuidade; com Flying Blade (pg. 163), também a de
 * arremesso à distância. Os dados do finisher ficam no aviso, porque entram no lugar deste dano, e não junto.
 */
export function preciseStrikeDamage(features: ReadonlySet<string>, level: number,
    strike: { ranged: boolean; finesse: boolean; agile: boolean; thrown: boolean }): string | null {
    const value = preciseStrike(features, level)
    if (value === null || !(strike.finesse || strike.agile) || (strike.ranged && !(strike.thrown && features.has('flying blade')))) return null
    return `${value} precision`
}

/**
 * Bônus de status no Deslocamento: com panache, +5 do Stylish Combatant; +10 do Vivacious Speed (3º), +5 no 7º, 11º, 15º e
 * 19º. Sem panache, do 3º em diante, a metade, "rounded down to the nearest 5-foot increment" (pg. 158).
 */
export function vivaciousSpeed(level: number): { panache: number; always: number } {
    const panache = level < 3 ? 5 : 10 + 5 * steps([7, 11, 15, 19], level)
    return { panache, always: level < 3 ? 0 : Math.floor(panache / 10) * 5 }
}

export const STYLISH_TRICKS = 'class-feature:class-feature-1016'
/** Os talentos de perícia do 3º, 7º e 15º são do Stylish Tricks: "must be for Acrobatics or the trained skill from your style". */
export function markStylishTricks(slots: FeatSlot[], styleSkills: string[]): void {
    for (const slot of slots) {
        if (slot.key !== `skill-feat-${slot.level}` || ![3, 7, 15].includes(slot.level)) continue
        slot.label = 'Stylish Tricks'
        slot.skills = [...new Set(['acrobatics', ...styleSkills])] as SkillKey[]
    }
}

/** O que muda com o panache e no finisher, com os números do nível. `speed` = Deslocamento sem e com panache. */
export function swashbucklerNotes(features: ReadonlySet<string>, level: number, speed: { now: number; panache: number }): string[] {
    const notes: string[] = []
    const archetype = !features.has('stylish combatant')
    const dice = preciseStrike(features, level)
    if (dice !== null) {
        const page = archetype ? 182 : 158
        notes.push(tr(`Precise Strike: no finisher, o golpe causa ${dice}d6 de precisão no lugar de ${dice}; role os dados em jogo (Player Core 2 pg. ${page}).`,
            `Precise Strike: on a finisher, the Strike deals ${dice}d6 precision damage instead of ${dice}; roll the dice in play (Player Core 2 pg. ${page}).`))
    }
    const bravado = !archetype && level >= 9 ? 2 : 1
    const more = !archetype && level >= 11 ? tr(' (também em exploração)', ' (in exploration too)') : ''
    const faster = speed.panache > speed.now ? tr(`o Deslocamento sobe de ${speed.now} para ${speed.panache} pés, e `, `your Speed goes from ${speed.now} to ${speed.panache} feet, and `) : ''
    notes.push(tr(`Panache: ${faster ? `com ele, ${faster}` : ''}as ações com bravado têm +${bravado} de circunstância no teste de perícia em combate${more} (Player Core 2 pp. 158 e 182).`,
        `Panache: ${faster ? `with it, ${faster}` : ''}bravado actions get a +${bravado} circumstance bonus to the skill check in combat${more} (Player Core 2 pp. 158 and 182).`))
    return notes
}

/** Rolling Landing (Player Core 2 pg. 233) é de Acrobatics pelo Cat Fall que pede; a AON não repete a perícia nela. */
const ROLLING_LANDING = 'feat:feat-6500'
/** Aceita o talento a vaga que só vale para certas perícias? Talento de arquétipo sem perícia na AON fica por conta da mesa. */
export function fitsSkills(feat: RuleEntry, skills: string[] | undefined): boolean {
    if (!skills || feat.homebrew || feat.id.startsWith('custom:')) return true
    const own = feat.id === ROLLING_LANDING ? ['acrobatics'] : (feat.feat?.skill ?? []).map((s) => s.toLowerCase())
    if (own.length) return own.some((s) => skills.includes(s))
    const text = (feat.prerequisites?.text ?? '').toLowerCase()
    // Assurance: "trained in at least one skill", à escolha.
    return /at least one skill/.test(text) || skills.some((s) => text.includes(s)) || !!feat.traits?.some((t) => /^archetype$/i.test(t))
}
