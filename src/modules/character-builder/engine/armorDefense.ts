// Defesas que dependem da armadura vestida: a resistência do Guardian, a especialização de armadura (Champion, Fighter,
// Commander e os arquétipos que a dão) e o Bulwark nos Reflexos. O catálogo as traz com predicado de armadura
// ("armor:category:heavy"), que `feats.ts` não avalia; a do Commander e o traço nem regra têm.
import { tr } from '../../../i18n'
import type { Rank } from './types'

interface WornArmor {
    category: string
    group?: string
    /** Nome da armadura base ("Hellknight Plate"). */
    base: string
    potency: number
    bulwark: boolean
    /** Bônus de item na CA (armadura + potência). */
    itemBonus: number
}
interface DefenseContext {
    level: number
    /** Ids da AON das características de classe já alcançadas e dos talentos que o personagem tem. */
    owned: ReadonlySet<string>
    rank: (category: string) => Rank
}

const GUARDIANS_ARMOR = 'class-feature-1115'
const UNYIELDING_FORCE = 'feat-7885'
const GUARDIAN_MASTERY = 'class-feature-1136'
/** Mighty Bulwark (Battlecry! pg. 45; Player Core 2 pg. 215) e a versão do Advanced Player's Guide pg. 191. */
const MIGHTY_BULWARK = ['feat-6413', 'feat-2066']

/**
 * Quem ganha "the armor specialization effects of medium and heavy armor": Armor Expertise do Fighter (Player Core pg. 136),
 * do Champion (Player Core 2 pg. 86) e do Commander (Battlecry! pg. 21); Armor Specialist (Player Core 2 pg. 215, "all armors
 * you are proficient with"; Advanced Player's Guide pg. 191) e Unshaken in Iron (Highhelm pg. 111, com o treino).
 */
const SPECIALIZATION = ['class-feature-704', 'class-feature-882', 'class-feature-1102', 'feat-6411', 'feat-2064', 'feat-4179']
/** Hellknight Preferment (Hellfire Dispatches pg. 25): só nas três armaduras Hellknight, com 1 a mais. */
const HELLKNIGHT = 'feat-8818'
const HELLKNIGHT_ARMOR = /^hellknight (breastplate|half plate|plate)$/i
/** Skins of the Slain (Feybound pg. 30): leve e média, só destes grupos. */
const SLAIN = 'feat-9555'

/** Grupo → [tipo, valor na média, valor na pesada], mais a potência (Player Core pg. 272; Skeletal e Wood, Treasure Vault pp. 8–9). */
const GROUP_EFFECTS: Record<string, [string, number, number]> = {
    chain: ['critical hits', 4, 6], composite: ['piercing', 1, 2], leather: ['bludgeoning', 1, 2], plate: ['slashing', 1, 2],
    skeletal: ['precision', 3, 5], wood: ['', 3, 5],
}

/** A armadura vestida é média ou pesada? */
const sturdy = (armor: WornArmor) => armor.category === 'medium' || armor.category === 'heavy'

export function armorResistances(armor: WornArmor, { level, owned, rank }: DefenseContext): { resistances: string[]; notes: string[] } {
    const resistances: string[] = []
    const notes: string[] = []
    if (!sturdy(armor)) return { resistances, notes }
    // Guardian's Armor (Battlecry! pg. 37): "resistance to physical damage equal to 1 + half your level"; Unyielding Force
    // (pg. 49): "increases to 6 + half your level".
    if (owned.has(GUARDIANS_ARMOR)) resistances.push(`physical ${(owned.has(UNYIELDING_FORCE) ? 6 : 1) + Math.floor(level / 2)}`)
    const group = (armor.group ?? '').toLowerCase()
    const effect = GROUP_EFFECTS[group]
    const hellknight = owned.has(HELLKNIGHT) && HELLKNIGHT_ARMOR.test(armor.base)
    const specialized = hellknight || (rank(armor.category) > 0 && SPECIALIZATION.some((id) => owned.has(id)))
        || (owned.has(SLAIN) && armor.category === 'medium' && ['leather', 'skeletal', 'wood'].includes(group))
    if (!effect || !specialized) return { resistances, notes }
    const value = effect[armor.category === 'heavy' ? 2 : 1] as number + armor.potency + (hellknight ? 1 : 0)
    if (effect[0]) resistances.push(`${effect[0]} ${value}`)
    else notes.push(tr(`Especialização da armadura de madeira: quem acertar um crítico corpo a corpo adjacente a você, ou com ataque desarmado, sofre ${value} de dano perfurante (Treasure Vault pg. 9).`,
        `Wood armor specialization: a foe that critically hits you in melee while adjacent, or with an unarmed attack, takes ${value} piercing damage (Treasure Vault pg. 9).`))
    return { resistances, notes }
}

/** O que a Mighty Bulwark soma aos Reflexos: "+3 to +4, and it applies on all Reflex saves", no lugar da DES menor. */
export const mightyBulwark = (armor: WornArmor | null, owned: ReadonlySet<string>, dex: number): number =>
    (armor?.bulwark && MIGHTY_BULWARK.some((id) => owned.has(id)) ? Math.max(0, 4 - dex) : 0)

/**
 * Reflexos contra efeito que causa dano, quando a armadura entra no lugar da DES: Bulwark, +3 (Player Core pg. 271), e
 * Guardian Mastery, o bônus de item da armadura, +1 com Bulwark (Battlecry! pg. 37). `without`: os Reflexos sem a DES.
 */
export function damagingReflexNote(armor: WornArmor | null, owned: ReadonlySet<string>, reflex: { without: number; total: number }): string | null {
    if (!armor || armor.category === 'unarmored') return null
    if (owned.has(GUARDIAN_MASTERY)) {
        const bonus = armor.itemBonus + (armor.bulwark ? 1 : 0)
        return tr(`Guardian Mastery: contra efeito que causa dano, você pode usar +${bonus} da armadura no lugar da DES, e os Reflexos ficam em +${reflex.without + bonus}; o sucesso vira sucesso crítico (Battlecry! pg. 37).`,
            `Guardian Mastery: against a damaging effect, you can use your armor's +${bonus} instead of DEX, for a Reflex save of +${reflex.without + bonus}; a success becomes a critical success (Battlecry! pg. 37).`)
    }
    return armor.bulwark && reflex.without + 3 > reflex.total ? tr(`Bulwark: contra efeito que causa dano, os Reflexos ficam em +${reflex.without + 3} (+3 no lugar da DES, Player Core pg. 271).`,
        `Bulwark: against a damaging effect, your Reflex save is +${reflex.without + 3} (+3 instead of DEX, Player Core pg. 271).`) : null
}

/** Uma resistência por tipo, a maior: "they apply only one, usually the highest" (Player Core pg. 408). */
export function strongest(resistances: readonly string[]): string[] {
    const best = new Map<string, number>()
    for (const text of resistances) {
        const m = /^(.+) (\d+)$/.exec(text)
        best.set(m?.[1] ?? text, Math.max(best.get(m?.[1] ?? text) ?? 0, Number(m?.[2] ?? 0)))
    }
    return [...best].map(([type, value]) => (value ? `${type} ${value}` : type))
}
