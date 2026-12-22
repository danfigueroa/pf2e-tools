/**
 * Fúria (Rage) do bárbaro, e o que ela faz com os números da ficha.
 *
 * Regra do Remaster (Player Core 2, pg. 72): ao entrar, PV temporários iguais
 * ao nível + modificador de CON; enquanto dura, +2 de dano nos Golpes corpo a
 * corpo (metade se a arma ou o ataque desarmado é ágil) e nenhuma ação com o
 * traço concentrar, a não ser as de Fúria. **Não há mais o −1 na CA** do Core
 * antigo — quem lembra dele está lendo a regra errada. Dura 1 minuto, até o
 * encontro acabar ou a queda à inconsciência, e não se encerra por vontade.
 * Depois dela, a Fúria seguinte não dá PV temporários por 1 minuto.
 *
 * Do instinto vem o resto: o dano no lugar do +2, que sobe com a Weapon Specialization e a Greater, e os tipos da
 * Raging Resistance (nível 9, 3 + CON; Player Core 2 pp. 70 e 74–75). O Criador publica o instinto e a escolha dele em
 * `specials` ("Giant", "Giant Instinct Resistance: Fire"), e os números saem da tabela do motor (`RAGE_DAMAGE`). No
 * **Giant** (Titan Mauler) o dano maior pede a arma Grande em mãos, em troca de Desajeitado 1 que não sai enquanto ela
 * está lá, com Fúria ou sem.
 *
 * O Pathbuilder não exporta o tamanho da arma nem a energia escolhida, então `GIANT_BARBARIANS` completa a ficha antiga
 * pelo NOME do personagem, como `customRunes.ts` e `magicWeapons.ts`.
 *
 * O estado é da MESA (campo `rage`): o PV temporário já é da mesa, e a
 * Iniciativa lê a resistência e o Desajeitado daqui. Como o Enlarge, o
 * Desajeitado do Titan Mauler é DERIVADO, nunca gravado.
 */
import { DRAGON_BREATH, RAGE_DAMAGE } from '../character-builder/engine/barbarian'
import { hasSpecial } from '../../pathbuilder/specials'
import type { BuildInfo } from '../../pathbuilder/types'
import type { ConditionState } from './components/useConditions'
import type { AppliedMod, ConditionModifiers } from './conditions'
import { abilityMod } from './helpers'
import { tr } from '../../i18n'

/** Quanto dura a "ressaca": nova Fúria dentro disso não dá PV temporários. */
export const RAGE_COOLDOWN_MS = 60_000

/** O que fica gravado na mesa. */
export interface RageStored {
    active: boolean
    /** Quando começou (ms). */
    since?: number
    /** Quando terminou (ms) — decide se a próxima Fúria dá PV temporários. */
    endedAt?: number
    /** PV temporários que ESTA Fúria pôs (0 se não pôs nenhum): é só o que sai ao acabar. */
    granted?: number
    /** Arma Grande do Titan Mauler em mãos. Só vale para quem tem uma (`RageSpec.titan`). */
    titan: boolean
}

export const NO_RAGE: RageStored = { active: false, titan: true }

const finite = (n: unknown): n is number => typeof n === 'number' && Number.isFinite(n)

export function sanitizeRage(raw: unknown): RageStored {
    if (!raw || typeof raw !== 'object') return NO_RAGE
    const r = raw as Partial<RageStored>
    const active = !!r.active
    return {
        active,
        titan: r.titan !== false,
        ...(active && finite(r.since) ? { since: r.since } : {}),
        ...(finite(r.endedAt) && r.endedAt > 0 ? { endedAt: r.endedAt } : {}),
        ...(finite(r.granted) && r.granted > 0 ? { granted: Math.floor(r.granted) } : {}),
    }
}

export const isRageEmpty = (s: RageStored) => !s.active && !s.endedAt && s.titan

// ---------------------------------------------------------------------------
// O que a ficha permite
// ---------------------------------------------------------------------------

interface GiantEntry {
    character: (build: BuildInfo) => boolean
    /** Armas (pelo `name` do Pathbuilder) que são a Grande do Titan Mauler. */
    weapons: string[]
    /** A energia escolhida na Raging Resistance, além de contundente. */
    energy: string
}

const nameStarts = (prefix: string) => (b: BuildInfo) =>
    (b.name || '').trim().toLowerCase().startsWith(prefix)

const GIANT_BARBARIANS: GiantEntry[] = [
    // O Pathbuilder exporta "Brukuthur, The Barbarian Android".
    { character: nameStarts('brukuthur'), weapons: ['Greataxe'], energy: 'fire' },
]

/** O que a Fúria deste personagem dá, calculado da ficha. */
export interface RageSpec {
    /** PV temporários ao entrar: nível + CON. */
    tempHp: number
    /** Dano extra base nos Golpes corpo a corpo, já com o do instinto. */
    damage: number
    /** Instinto Animal: só os ataques do animal ("Jaws (Bear)") levam o dano do instinto. */
    animal?: { name: string; damage: number }
    /** Titan Mauler: a arma Grande, o dano com ela e o Desajeitado que ela custa. */
    titan: { weapons: string[]; damage: number } | null
    /** Raging Resistance: tipo → valor. Vazio antes do nível 9 ou com instinto desconhecido. */
    resist: Record<string, number>
    /** Brutality: especialização crítica nos Golpes corpo a corpo durante a Fúria. */
    brutality: boolean
    /** Quick-Tempered: Fúria como ação livre ao rolar iniciativa. */
    quickTempered: boolean
}

/** Os instintos com dano próprio, pela id do Remaster na tabela do motor. */
const INSTINCTS: Record<string, string> = {
    Animal: 'instinct-8', Dragon: 'instinct-9', Fury: 'instinct-10', Giant: 'instinct-11', Spirit: 'instinct-12', Superstition: 'instinct-13',
    Elemental: 'instinct-7', Bloodrager: 'instinct-14', Decay: 'instinct-15', Ligneous: 'instinct-16',
}

/** O instinto do bárbaro. Nome curto só vale na classe: "Dragon" em outra é outra coisa. */
const instinctOf = (build: BuildInfo): string | undefined => build.class?.trim().toLowerCase() !== 'barbarian' ? undefined
    : Object.keys(INSTINCTS).find((name) => hasSpecial(build, name) || hasSpecial(build, `${name} Instinct`))

/** A escolha que o Criador publica depois do instinto: "Dragon Instinct: Mirage" → "mirage". */
const instinctChoice = (build: BuildInfo, prefix: string): string | undefined =>
    build.specials.find((s) => s.startsWith(`${prefix}: `))?.slice(prefix.length + 2).toLowerCase()

/**
 * Tipos da Raging Resistance (Player Core 2 pp. 74–75; War of Immortals pg. 60; Pathfinder #202 pp. 70–71). Fury, Superstition
 * e Elemental resistem por origem do dano, que a mesa não sabe: ficam sem número.
 */
function ragingTypes(build: BuildInfo, instinct: string | undefined, energy: string | undefined): string[] {
    switch (instinct) {
        case 'Animal': case 'Ligneous': return ['piercing', 'slashing']
        case 'Dragon': return ['piercing', DRAGON_BREATH[instinctChoice(build, 'Dragon Instinct') ?? '']].filter(Boolean)
        case 'Giant': return energy ? ['bludgeoning', energy] : ['bludgeoning']
        case 'Spirit': return ['void']
        case 'Bloodrager': return ['slashing']
        case 'Decay': return ['poison']
        default: return []
    }
}

/** `null` = não é uma ficha com Fúria. */
export function rageSpec(build: BuildInfo): RageSpec | null {
    if (!hasSpecial(build, 'Rage')) return null
    const con = abilityMod(build.abilities.con)
    const instinct = instinctOf(build)
    const known = instinct === 'Giant' ? GIANT_BARBARIANS.find((e) => e.character(build)) : undefined

    // Dano do instinto: sobe no nível 7 (Weapon Specialization) e de novo com a Greater Weapon Specialization.
    const tier = hasSpecial(build, 'Greater Weapon Specialization') ? 2 : build.level >= 7 ? 1 : 0
    const damage = instinct ? RAGE_DAMAGE[INSTINCTS[instinct]].damage[tier] : 2
    const animal = instinct === 'Animal' ? instinctChoice(build, 'Animal Instinct') : undefined

    const resist: Record<string, number> = {}
    if (hasSpecial(build, 'Raging Resistance')) {
        const energy = instinctChoice(build, 'Giant Instinct Resistance') ?? known?.energy
        for (const type of ragingTypes(build, instinct, energy)) resist[type] = Math.max(0, 3 + con)
    }

    return {
        tempHp: Math.max(0, build.level + con),
        damage: instinct === 'Giant' || instinct === 'Animal' ? 2 : damage,
        ...(animal ? { animal: { name: animal, damage } } : {}),
        titan: instinct === 'Giant' ? { weapons: known?.weapons ?? [...new Set(build.weapons.map((w) => w.name))], damage } : null,
        resist,
        brutality: hasSpecial(build, 'Brutality'),
        quickTempered: hasSpecial(build, 'Quick-Tempered'),
    }
}

/** O que o encontro guardou da Fúria, relido do banco ou do aparelho. */
export function sanitizeRageSpec(raw: unknown): RageSpec | undefined {
    if (!raw || typeof raw !== 'object') return undefined
    const r = raw as Record<string, unknown>
    const int = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(0, Math.floor(v)) : 0)
    const t = r.titan && typeof r.titan === 'object' ? r.titan as Record<string, unknown> : null
    const resist = r.resist && typeof r.resist === 'object' ? Object.entries(r.resist).filter(([, v]) => int(v) > 0).slice(0, 10) : []
    return {
        tempHp: int(r.tempHp),
        damage: int(r.damage),
        titan: t ? { weapons: (Array.isArray(t.weapons) ? t.weapons : []).filter((w): w is string => typeof w === 'string').slice(0, 10), damage: int(t.damage) } : null,
        resist: Object.fromEntries(resist.map(([k, v]) => [k, int(v)])),
        brutality: r.brutality === true,
        quickTempered: r.quickTempered === true,
    }
}

/** Desajeitado 1 do Titan Mauler: vale com a arma Grande em mãos, em Fúria ou não. */
export function titanConditions(stored: RageStored, spec: RageSpec | null): ConditionState {
    return spec?.titan && stored.titan ? { clumsy: 1 } : {}
}

/** Rótulo da origem do Desajeitado, para o tooltip da condição derivada. */
export const TITAN_SOURCE = 'Titan Mauler'

// ---------------------------------------------------------------------------
// Efeito ativo — o que viaja até as seções
// ---------------------------------------------------------------------------

/** A Fúria como as seções a leem: só existe com a Fúria ligada. */
export interface RageEffect {
    base: number
    animal?: RageSpec['animal']
    /** Armas Grandes e o dano com elas; `null` sem Titan Mauler ou com a arma guardada. */
    titan: { weapons: string[]; damage: number } | null
    resist: Record<string, number>
    brutality: boolean
}

export function activeRage(stored: RageStored, spec: RageSpec | null): RageEffect | null {
    if (!stored.active || !spec) return null
    return {
        base: spec.damage,
        ...(spec.animal ? { animal: spec.animal } : {}),
        titan: spec.titan && stored.titan ? spec.titan : null,
        resist: spec.resist,
        brutality: spec.brutality,
    }
}

/** Os modificadores da ficha com a Fúria. A identidade se mantém sem ela — as seções são `memo`. */
export function withRage(mods: ConditionModifiers, effect: RageEffect | null): ConditionModifiers {
    return effect ? { ...mods, rage: effect } : mods
}

const sameName = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase()

/**
 * Tudo que soma ao dano de um Golpe corpo a corpo FORA da fórmula do
 * Pathbuilder: o bônus de efeito (Enlarge) e a Fúria. A Fúria depende da arma —
 * ágil leva metade, a Grande leva o dano do Titan Mauler —, por isso viaja como
 * regra e é resolvida aqui, golpe a golpe.
 */
export function meleeBonusParts(mods: ConditionModifiers, weapon: { agile: boolean; name: string }): AppliedMod[] {
    const parts: AppliedMod[] = [...(mods.meleeDamage ?? [])]
    const rage = mods.rage
    if (!rage) return parts
    const large = rage.titan?.weapons.some((w) => sameName(w, weapon.name)) ? rage.titan.damage : undefined
    const animal = rage.animal && weapon.name.trim().toLowerCase().endsWith(`(${rage.animal.name})`) ? rage.animal.damage : undefined
    const full = large ?? animal ?? rage.base
    const from = large !== undefined ? tr('Fúria (arma Grande)', 'Rage (Large weapon)')
        : weapon.agile ? tr('Fúria (ágil, metade)', 'Rage (agile, half)') : tr('Fúria', 'Rage')
    parts.push({ from, type: 'untyped', value: weapon.agile ? Math.floor(full / 2) : full })
    return parts
}

/**
 * As resistências do combatente com a Raging Resistance somada. No mesmo tipo
 * vale a MAIOR, nunca a soma — toda resistência é assim. Sem Fúria, devolve a
 * mesma referência.
 */
export function withRageResistance(
    resistances: Record<string, number>,
    spec: Pick<RageSpec, 'resist'> | null | undefined,
    raging: boolean,
): Record<string, number> {
    if (!raging || !spec) return resistances
    const out = { ...resistances }
    for (const [type, value] of Object.entries(spec.resist)) out[type] = Math.max(out[type] ?? 0, value)
    return out
}

/** A Fúria nova ainda dá PV temporários? Não, se a anterior acabou há menos de 1 minuto. */
export const rageGivesTempHp = (stored: RageStored, now: number): boolean =>
    !stored.endedAt || now - stored.endedAt >= RAGE_COOLDOWN_MS

/** "contundente 7, fogo 7" — o que a Raging Resistance dá. */
export const RESIST_LABEL: Record<string, string> = {
    bludgeoning: tr('contundente', 'bludgeoning'),
    piercing: tr('perfurante', 'piercing'),
    slashing: tr('cortante', 'slashing'),
    fire: tr('fogo', 'fire'),
    cold: tr('frio', 'cold'),
    electricity: tr('eletricidade', 'electricity'),
    acid: tr('ácido', 'acid'),
    force: tr('força', 'force'),
    mental: tr('mental', 'mental'),
    poison: tr('veneno', 'poison'),
    sonic: tr('sônico', 'sonic'),
    spirit: tr('espírito', 'spirit'),
    void: tr('vazio', 'void'),
}
