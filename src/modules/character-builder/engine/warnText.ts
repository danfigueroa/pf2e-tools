import { tr } from '../../../i18n'
import type { BuildState } from '../types'
import { featKindLabel, type FeatKind } from './slots'
import type { RulesIndex } from './types'

/**
 * Elementos de regra do Foundry que o motor não aplica. Vêm crus no `unsupported` da entrada ("ItemAlteration"): na tela
 * viram uma frase, porque o nome técnico não diz nada a quem monta a ficha.
 */
const RULE_ELEMENTS = new Set(['Aura', 'Strike', 'Resistance', 'Weakness', 'Immunity', 'Note', 'RollOption', 'Sense', 'Speed'])
const isRuleElement = (effect: string) => {
    const head = effect.trim().split(/[:(\s]/)[0]
    return RULE_ELEMENTS.has(head) || /^[A-Z][a-z]+(?:[A-Z][a-z]*)+$/.test(head)
}

/**
 * Efeito do Foundry que não pede aviso: marcação interna (`flags.*`, como a doutrina do Cleric e o Explode do Inventor,
 * sem número de ficha), o número de habilidades de familiar, que `compileCompanions` já calcula (Pet, Enhanced Familiar),
 * o limite de itens investidos (`investedLimit`), o Bardic Lore e o Warfare Lore do Commander, que o compilador aplica, e a troca de nome de um item (`ItemAlteration:name`), que não muda conta.
 */
export const silentEffect = (effect: string): boolean =>
    /^(ActiveEffectLike:(flags\.|system\.attributes\.familiarAbilities|system\.resources\.investiture|system\.skills\.(bardic|warfare)-lore$)|ItemAlteration:name$)/.test(effect.trim())

/** "Poison Weapon tem um efeito que o app não soma…"; texto da regra (não técnico) vai entre aspas. */
export function effectMessage(name: string, effect: string): string {
    if (isRuleElement(effect)) {
        return tr(`${name} tem um efeito que o app não soma nos números (situacional, de item ou de condição). Leia a descrição para usá-lo em jogo.`,
            `${name} has an effect the app doesn't add to the numbers (situational, item or condition). Read its description to use it in play.`)
    }
    return tr(`${name}: o app não calcula "${effect.trim()}". Confira na descrição e, se precisar, ajuste em Detalhes.`,
        `${name}: the app doesn't calculate "${effect.trim()}". Check the description and, if needed, adjust it in Details.`)
}

const KINDS = new Set<FeatKind>(['ancestry', 'class', 'general', 'skill', 'archetype', 'mythic', 'paragon'])

/** O nome da vaga a partir da chave da escolha ("class-feat-4" → "Talento de classe do nível 4"). */
export function choiceSlotLabel(key: string): string {
    const feat = /^([a-z]+)-feat-(\d+)$/.exec(key)
    if (feat && KINDS.has(feat[1] as FeatKind)) return tr(`${featKindLabel(feat[1] as FeatKind)} do nível ${feat[2]}`, `${featKindLabel(feat[1] as FeatKind)} at level ${feat[2]}`)
    if (key.startsWith('boosts')) return tr('Aumentos de atributo', 'Attribute boosts')
    if (key.startsWith('skills') || key.startsWith('class-skill') || key.startsWith('lore')) return tr('Escolha de perícia', 'Skill choice')
    if (key.startsWith('class-choice:')) return tr('Opção de classe', 'Class option')
    if (key.startsWith('companion')) return tr('Escolha do companheiro', 'Companion choice')
    if (key.includes('/choice:')) return tr('Opção de talento', 'Feat option')
    if (key.startsWith('innate')) return tr('Magia inata', 'Innate spell')
    return tr(`Escolha "${key}"`, `Choice "${key}"`)
}

/** "Talento de classe do nível 4 (Power Attack) ficou sem vaga…". */
export function orphanMessage(key: string, choice: BuildState['choices'][string] | undefined, rules: RulesIndex): string {
    const value = !choice ? '' : 'id' in choice ? rules.get(choice.id)?.name ?? choice.id
        : 'skills' in choice ? choice.skills.join(', ') : 'boosts' in choice ? choice.boosts.join(', ') : 'lore' in choice ? choice.lore : 'value' in choice ? String(choice.value) : ''
    const slot = choiceSlotLabel(key)
    return tr(`${slot}${value ? ` (${value})` : ''} ficou sem vaga: o nível, a classe ou uma regra mudou. Descarte, ou volte ao que era para recuperar.`,
        `${slot}${value ? ` (${value})` : ''} no longer has a slot: the level, class or a rule changed. Discard it, or change back to recover it.`)
}
