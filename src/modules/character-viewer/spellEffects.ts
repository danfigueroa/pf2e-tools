/**
 * O que uma magia faz em QUEM a recebe, quando cabe nos números da ficha. Vale para a magia que um item
 * conjura no próprio dono (Hero's Plate → *heroism*) e para a que o personagem conjura em si mesmo.
 * Texto conferido na AON (Player Core):
 *
 * - **Heroism** (pg. 335): +1 de status em ataques, Percepção, salvaguardas e perícias; +2 no 6º rank, +3 no 9º. 10 minutos.
 * - **Invisibility**: Invisível por 10 minutos, até uma ação hostil; no 4º rank dura 1 minuto e não acaba com ela.
 * - **Blur** (pg. 318): Ocultado por 1 minuto, sem poder usar isso para se Esconder.
 * - **Haste** (pg. 335): Acelerado por 1 minuto, só para Golpe e Andar.
 * - **False Vitality** (pg. 331, só em si): 10 PV temporários, +3 por rank acima do 2º. 8 horas.
 *
 * O Heroism mora no campo `uses` da mesa (`on:heroism` = o bônus): some no "Novo dia" como o resto, e a
 * Iniciativa o lê para as salvaguardas. O tempo não é contado: a pílula em Condições encerra.
 */
import type { AppliedMod, ConditionModifiers, ModTarget } from './conditions'
import { tr } from '../../i18n'

export const HEROISM_KEY = 'on:heroism'

/** `max`: quantas criaturas a magia alcança. `turns`: rodadas até acabar, quando cabe no combate. */
export type SpellEffect =
    | { kind: 'heroism'; bonus: number; summary: string; max: number }
    | { kind: 'condition'; id: string; summary: string; max: number; turns?: number }
    | { kind: 'temp'; amount: number; summary: string }

export function spellEffectOf(name: string, rank: number | null | undefined): SpellEffect | null {
    const at = (base: number) => Math.max(base, rank ?? base)
    switch (name.trim().toLowerCase()) {
        case 'heroism': {
            const bonus = at(3) >= 9 ? 3 : at(3) >= 6 ? 2 : 1
            return { kind: 'heroism', bonus, max: 1, summary: tr(`+${bonus} em ataques, Percepção, salvaguardas e perícias por 10 minutos`, `+${bonus} to attacks, Perception, saves and skills for 10 minutes`) }
        }
        case 'invisibility':
            return { kind: 'condition', id: 'invisible', max: 1, ...(at(2) >= 4 ? { turns: 10 } : {}), summary: at(2) >= 4
                ? tr('Invisível por 1 minuto, mesmo depois de agir', 'Invisible for 1 minute, even after hostile actions')
                : tr('Invisível por 10 minutos ou até uma ação hostil', 'Invisible for 10 minutes or until a hostile action') }
        case 'blur':
            return { kind: 'condition', id: 'concealed', max: 1, turns: 10, summary: tr('Ocultado por 1 minuto', 'Concealed for 1 minute') }
        case 'haste':
            return { kind: 'condition', id: 'quickened', max: at(3) >= 7 ? 6 : 1, turns: 10, summary: tr('Acelerado por 1 minuto (Golpe ou Andar)', 'Quickened for 1 minute (Strike or Stride)') }
        case 'false vitality':
        case 'false life': {
            const amount = 10 + 3 * (at(2) - 2)
            return { kind: 'temp', amount, summary: tr(`${amount} PV temporários por 8 horas`, `${amount} temporary HP for 8 hours`) }
        }
        default: return null
    }
}

export const heroismOf = (uses: unknown): number => {
    const n = Math.floor(Number((uses as Record<string, unknown> | null)?.[HEROISM_KEY]) || 0)
    return n >= 1 && n <= 3 ? n : 0
}

const HEROISM_TARGETS: ModTarget[] = [
    'attackStr', 'attackDex', 'attackSpell', 'perception', 'fortitude', 'reflex', 'will',
    'skillStr', 'skillDex', 'skillCon', 'skillInt', 'skillWis', 'skillCha',
]

/** Bônus e penalidade do mesmo tipo somam entre si (Player Core pg. 399): o Amedrontado segue valendo. */
export function withHeroism(mods: ConditionModifiers, bonus: number): ConditionModifiers {
    if (!bonus) return mods
    const total = { ...mods.total }
    const parts = { ...mods.parts }
    const mine: AppliedMod = { from: 'Heroism', type: 'status', value: bonus }
    for (const t of HEROISM_TARGETS) {
        total[t] += bonus
        parts[t] = [...parts[t], mine]
    }
    return { ...mods, total, parts }
}
