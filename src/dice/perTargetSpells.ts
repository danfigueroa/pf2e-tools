import type { Targeting } from './targeting'

// Magias que curam, ferem ou ignoram conforme o alvo. Conferidas na AON uma a uma; nome canônico em inglês.

interface HealRule {
    /** Vitalidade cura vivo e fere morto-vivo; vazio, o contrário. */
    type: 'vitality' | 'void'
    /** O que só a CURA soma ao total rolado (Heal e Harm de 2 ações: +8 por rank). */
    bonus?: (rank: number, actions: number) => number
    /** Cura fixa, sem dado (Lay on Hands: 6 por rank); a rolagem é só a do dano. */
    fixed?: (rank: number) => number
    /** A rolagem da ficha é a da cura (com o bônus dentro) ou a do dano. */
    rolled: 'heal' | 'damage'
}

const twoActions = (rank: number, actions: number) => (actions === 2 ? 8 * rank : 0)
const six = (rank: number) => 6 * rank

const HEALS: Record<string, HealRule> = {
    // Player Core pg. 335 e 334: 1d8 por rank; 2 ações, +8 por rank só ao curar; 3 ações, emanação.
    heal: { type: 'vitality', bonus: twoActions, rolled: 'heal' },
    harm: { type: 'void', bonus: twoActions, rolled: 'damage' },
    // Player Core 2 pg. 255; Advanced Player's Guide pg. 229.
    'lay on hands': { type: 'vitality', fixed: six, rolled: 'damage' },
    'touch of the void': { type: 'void', fixed: six, rolled: 'damage' },
    'touch of corruption': { type: 'void', fixed: six, rolled: 'damage' },
    // Impossible Magic pg. 143 (a emanação de 6 m é à parte) e Player Core pg. 383.
    heartbolt: { type: 'vitality', rolled: 'heal' },
    'soothing mist': { type: 'vitality', rolled: 'heal' },
}

const key = (name: string) => name.trim().toLowerCase()

export const healsOrHarms = (name: string): boolean => key(name) in HEALS

/** Quantos alvos a cura alcança: Heal e Harm de 3 ações, a área toda; as outras da tabela, um. */
export const healTargets = (name: string, actions: number | null): number | null =>
    (key(name) === 'heal' || key(name) === 'harm') && actions === 3 ? null : 1

/** Os dois ramos da rolagem. Magia fora da tabela só cura. */
export function healBranches(name: string, rank: number, actions: number | null, total: number): NonNullable<Targeting['heal']> {
    const rule = HEALS[key(name)]
    if (!rule) return { heal: total, damage: 0 }
    const bonus = rule.bonus?.(rank, actions ?? 1) ?? 0
    return rule.rolled === 'heal' ? { heal: total, damage: Math.max(0, total - bonus), type: rule.type }
        : { heal: rule.fixed?.(rank) ?? total + bonus, damage: total, type: rule.type }
}

/** Só ferem alguns alvos da área, com a salvaguarda básica dita só no texto: quem conjura escolhe só quem sofre. */
export const PICKED_SAVES: Record<string, NonNullable<Targeting['save']>> = {
    'call the ten': 'fortitude', 'hallowed ground': 'fortitude', quench: 'fortitude', 'remember the lost': 'will',
}
export const pickedSave = (name: string) => PICKED_SAVES[key(name)]

/** Tipo à escolha de quem conjura, que o texto dá em outra frase: parcela → opções. */
const ENERGY: Record<string, { part: number; types: string[] }> = {
    // Player Core pg. 330: "each star deals 14d6 damage of a type you choose".
    'falling stars': { part: 1, types: ['cold', 'electricity', 'fire', 'sonic'] },
    // Player Core pg. 356: "Choose acid, bludgeoning, … or spirit damage".
    'shadow blast': { part: 0, types: ['acid', 'bludgeoning', 'cold', 'electricity', 'fire', 'force', 'piercing', 'slashing', 'sonic', 'spirit'] },
    // Core Rulebook pg. 373: força, ou o tipo da arma. Player Core pg. 359: o da arma, ou espírito se for pior para o alvo.
    'spiritual weapon': { part: 0, types: ['force', 'bludgeoning', 'piercing', 'slashing'] },
    'spiritual armament': { part: 0, types: ['slashing', 'piercing', 'bludgeoning', 'spirit'] },
}
export const energyChoice = (name: string) => ENERGY[key(name)]
