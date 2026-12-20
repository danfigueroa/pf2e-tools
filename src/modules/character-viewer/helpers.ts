import { tr } from '../../i18n'
import { TRADITION_COLORS, ink } from '../../theme/palette'
import { parseFeatEntry, type Abilities, type BuildInfo, type SpellCaster } from '../../pathbuilder/types'

export type AbilityKey = keyof Pick<Abilities, 'str' | 'dex' | 'con' | 'int' | 'wis' | 'cha'>

export const ABILITY_LABELS: Record<AbilityKey, string> = {
    str: tr('FOR', 'STR'),
    dex: tr('DES', 'DEX'),
    con: 'CON',
    int: 'INT',
    wis: tr('SAB', 'WIS'),
    cha: tr('CAR', 'CHA'),
}

export function abilityMod(score: number): number {
    return Math.floor((score - 10) / 2)
}

// Proficiência mítica (War of Immortals): um passo acima de lendário.
// Bônus = nível + 10 (lendário é nível + 8). Usada só quando uma habilidade
// mítica manda, normalmente gastando um Ponto Mítico.
export const MYTHIC_PROFICIENCY_BONUS = 10
export { MYTHIC_COLOR } from '../../theme/palette'

/** Pool de Pontos Míticos de um personagem mítico — 3, recuperados a cada dia. */
export const MYTHIC_POINTS_MAX = 3

// Personagem "mítico" = possui ao menos um talento do tipo Mythic Feat.
/** Os 15 chamados míticos (War of Immortals pp. 79–81; Revenge of the Runelords Player's Guide pp. 17–18): ter um já é ter o poder mítico. */
const MYTHIC_CALLING_RE = /^(acrobat|artisan|bookkeeper|caretaker|demagogue|doomsayer|dreamer|guardian|handler|hunter|runelord|saga|sage|thespian|thief)['’]s calling$/i

/**
 * Personagem mítico: tem um talento mítico, o chamado que o Criador marca em `covil.mythic` ou um chamado em `specials`
 * (Pathbuilder). O primeiro chamado e os pontos vêm com o poder mítico (War of Immortals pp. 76–78), antes de qualquer talento.
 */
export function isMythicCharacter(build: BuildInfo): boolean {
    if ((build.feats ?? []).some((f) => /mythic/i.test(parseFeatEntry(f).type))) return true
    if ((build as BuildInfo & { covil?: { mythic?: { calling?: string } | null } }).covil?.mythic?.calling) return true
    return (build.specials ?? []).some((s) => MYTHIC_CALLING_RE.test(String(s).trim()))
}

/**
 * Quanto somar a um bônus já pronto (o `attack` da arma, o total do save…)
 * para **trocar** a proficiência normal pela mítica. É subtração da parte de
 * proficiência que já está no número, não um bônus por cima.
 *
 * Destreinado não soma o nível no PF2e Remaster — por isso o nível só sai da
 * conta quando o rank é maior que zero, e a proficiência mítica sempre o traz.
 */
export function mythicProficiencyDelta(level: number, rank: number): number {
    const current = rank > 0 ? level + rank : 0
    return level + MYTHIC_PROFICIENCY_BONUS - current
}

/**
 * Rank de proficiência que uma arma usa. O Pathbuilder exporta a categoria da
 * arma (`simple`, `martial`, …) em `weapon.prof`; categoria desconhecida
 * devolve `null` para não inventar número mítico errado.
 */
export function weaponProficiencyRank(build: BuildInfo, prof: string): number | null {
    const key = (prof || '').toLowerCase()
    if (key !== 'unarmed' && key !== 'simple' && key !== 'martial' && key !== 'advanced') return null
    return build.proficiencies[key] ?? 0
}

export function signed(n: number): string {
    return n >= 0 ? `+${n}` : `${n}`
}

export function proficiencyLabel(rank: number): string {
    switch (rank) {
        case 0: return tr('Destreinado', 'Untrained')
        case 2: return tr('Treinado', 'Trained')
        case 4: return tr('Especialista', 'Expert')
        case 6: return tr('Mestre', 'Master')
        case 8: return tr('Lendário', 'Legendary')
        default: return rank > 0 ? `+${rank}` : tr('Destreinado', 'Untrained')
    }
}

// Símbolo Unicode para ações Pathfinder. Cobre formatos do AON
// ("Three Actions", "OneAction", "1") e do JSON Pathbuilder.
export function actionSymbol(actions?: string | number): string {
    if (actions == null) return ''
    // Normaliza: lowercase + remove espaços para casar "Three Actions" e "ThreeActions" igual.
    const s = String(actions).toLowerCase().replace(/\s+/g, '').trim()
    if (s === '1' || s === 'oneaction' || s === 'singleaction' || s === 'one') return '◆'
    if (s === '2' || s === 'twoactions' || s === 'two') return '◆◆'
    if (s === '3' || s === 'threeactions' || s === 'three') return '◆◆◆'
    if (s === 'reaction' || s === 'r') return '⤴'
    if (s === 'free' || s === 'freeaction' || s === '0') return '◇'
    if (s.includes('to')) return '◆—◆◆◆' // "1 to 3 actions"
    return ''
}

// Cores temáticas por tradição mágica (PF2e canônico) — os tons vivem em
// src/theme/palette.ts, entonados para ler sobre pergaminho.
export { TRADITION_COLORS } from '../../theme/palette'

export function traditionColor(tradition: string): string {
    return TRADITION_COLORS[tradition?.toLowerCase()] || ink.disabled
}

export function traditionLabel(tradition: string): string {
    const map: Record<string, string> = {
        arcane: tr('Arcano', 'Arcane'),
        divine: tr('Divino', 'Divine'),
        occult: tr('Oculto', 'Occult'),
        primal: 'Primal',
    }
    return map[tradition?.toLowerCase()] || tradition
}

// CD e bônus de ataque de conjuração de um caster (proficiency já vem
// resolvida do Pathbuilder como bônus 2/4/6/8).
/**
 * O talento **Mythic Magic** (War of Immortals pg. 83). O Pathbuilder o exporta
 * como um conjurador espontâneo com slots no rank de metade do nível, mas esses
 * slots não existem: cada conjuração gasta um **Ponto Mítico** e usa a
 * proficiência mítica no ataque e na CD. Casa pelo nome do bloco, que é o nome
 * do talento.
 */
export function isMythicMagicCaster(caster: SpellCaster): boolean {
    return caster.name === 'Mythic Magic'
}

export function spellcasterStats(build: BuildInfo, caster: SpellCaster): { dc: number; attack: number } {
    const abilityScore = (build.abilities as unknown as Record<string, number>)[caster.ability] || 10
    const proficiency = isMythicMagicCaster(caster) ? MYTHIC_PROFICIENCY_BONUS : caster.proficiency
    const attack = build.level + proficiency + abilityMod(abilityScore)
    return { dc: 10 + attack, attack }
}

export function getAonSearchUrl(name: string): string {
    return `https://2e.aonprd.com/Search.aspx?q=${encodeURIComponent(name)}`
}

// Total HP: ancestralidade + classe*nível + bonusHpPerLevel*nível + bonusHp + CON*nível
export function totalHp(opts: {
    ancestryHp: number
    classHp: number
    bonusHp: number
    bonusHpPerLevel: number
    level: number
    conScore: number
}): number {
    const conMod = abilityMod(opts.conScore)
    return opts.ancestryHp
        + (opts.classHp + opts.bonusHpPerLevel + conMod) * opts.level
        + opts.bonusHp
}

/**
 * PV máximo do personagem já com o corte de Drenado (`hpMaxDelta`), nunca
 * abaixo de 1. A Visão Geral e o Inventário (que cura com poção) precisam do
 * MESMO número, senão o teto da cura divergiria da barra.
 */
export function characterMaxHp(build: BuildInfo, hpMaxDelta: number): number {
    const base = totalHp({
        ancestryHp: build.attributes.ancestryhp,
        classHp: build.attributes.classhp,
        bonusHp: build.attributes.bonushp,
        bonusHpPerLevel: build.attributes.bonushpPerLevel,
        level: build.level,
        conScore: build.abilities.con,
    })
    return Math.max(1, base + hpMaxDelta)
}
