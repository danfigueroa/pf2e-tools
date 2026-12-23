/**
 * Talentos que gastam ações NUM Golpe (Hunter's Aim, Flurry of Blows, Spellstrike…): estão em `DEDICATED`
 * porque o diálogo do Golpe é quem cobra (o chip muda o custo do Golpe), então o "Usar" genérico cobraria em
 * dobro. Na linha do talento eles ganham um botão que LEVA ao Golpe com o talento já ligado.
 *
 * O custo vem da AON (`actions` do pacote); `fallback` só vale quando o pacote não traz o campo (a habilidade
 * de classe Flurry of Blows vem sem, a ação tem). Conferido na AON: Hunter's Aim e Spellstrike 2 ações;
 * Flurry, Ki Strike, Inner Upheaval, Exacting Strike e Poison Weapon 1. Perfect Strike (reação) e Debilitating
 * Strike (ação livre) não gastam ações no turno e ficam de fora.
 */
import type { BuildInfo, FeatDescription } from '../../pathbuilder/types'
import { castTimeOf, type CastTime } from './spellCast'
import { huntersAimApplies, type Strike } from './strikes'
import { HUNTERS_AIM_KEY } from './ranger'
import { DEADLY_AIM_KEY, FINISHER_KEY, VICIOUS_SWING_KEY, deadlyAimApplies, finisherDice, viciousSwingApplies } from './strikeFeats'
import { FLURRY_KEY, KI_KEY, flurryCheck, kiStrikeApplies } from './monk'
import { hasSpellstrike } from './magus'

export interface StrikeRoute {
    /** Custo quando o pacote vem sem `actions` (conferido na AON). */
    fallback: number
    /** Chip do diálogo do Golpe que o talento liga (`extrasOn`). */
    preset?: string
    /** Golpes em que o talento vale; sem filtro = qualquer um. */
    applies?: (build: BuildInfo, s: Strike) => boolean
    /** Só armas (Poison Weapon aplica o veneno numa arma). */
    weaponsOnly?: boolean
    /** Golpe à distância: arma de arremesso corpo a corpo já abre arremessando. */
    ranged?: boolean
}

/** Hunter's Aim: à distância, ou arremessando a arma de arremesso. */
const aimable = (build: BuildInfo, s: Strike) => huntersAimApplies(build, s, { mode: s.traits.thrown ? 'thrown' : 'auto' })

/** Nome em minúsculas → como o Golpe trata o talento. As chaves precisam estar em `DEDICATED`. */
export const STRIKE_ROUTES: Readonly<Record<string, StrikeRoute>> = {
    "hunter's aim": { fallback: 2, preset: HUNTERS_AIM_KEY, applies: aimable, ranged: true },
    'deadly aim': { fallback: 1, preset: DEADLY_AIM_KEY, applies: (b, s) => deadlyAimApplies(b, s, { mode: s.traits.thrown ? 'thrown' : 'auto' }), ranged: true },
    'vicious swing': { fallback: 2, preset: VICIOUS_SWING_KEY, applies: (b, s) => viciousSwingApplies(b, s, { mode: 'auto' }) },
    'retreating finisher': { fallback: 1, preset: FINISHER_KEY, applies: (b, s) => finisherDice(b, s, { mode: 'auto' }) > 0 },
    'flurry of blows': { fallback: 1, preset: FLURRY_KEY, applies: (b, s) => flurryCheck(b, s, true).ok },
    'ki strike': { fallback: 1, preset: KI_KEY, applies: kiStrikeApplies },
    'inner upheaval': { fallback: 1, preset: KI_KEY, applies: kiStrikeApplies },
    'spellstrike': { fallback: 2, applies: (b, s) => hasSpellstrike(b) && !s.traits.ranged },
    'exacting strike': { fallback: 1 },
    'poison weapon': { fallback: 1, weaponsOnly: true },
}

export interface StrikeRouteInfo extends StrikeRoute {
    /** O nome do talento, como está na ficha. */
    feat: string
    time: Extract<CastTime, { kind: 'actions' }>
}

/** A rota do talento para o Golpe, com o custo da AON; `null` quando o talento não é desses. */
export function strikeRouteOf(name: string, desc: Pick<FeatDescription, 'actions'> | null | undefined): StrikeRouteInfo | null {
    const route = STRIKE_ROUTES[name.trim().toLowerCase()]
    if (!route) return null
    const aon = castTimeOf(desc?.actions)
    const time = aon.kind === 'actions' ? aon : { kind: 'actions' as const, n: route.fallback }
    return { ...route, feat: name, time }
}
