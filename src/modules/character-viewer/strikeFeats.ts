/**
 * Talentos e magias que o jogador liga ou desliga NUM Golpe e que mudam a conta dele. Textos conferidos na AON:
 *
 * - **Deadly Aim** (Player Core pg. 161, 1 ação, Flourish): Golpe à distância contra a presa com −2 no ataque e +4 de
 *   circunstância no dano (+6 no 11º, +8 no 15º).
 * - **Vicious Swing** (Player Core pg. 141, 2 ações, Flourish): Golpe corpo a corpo com 1 dado de arma a mais (2 no 10º,
 *   3 no 18º); conta como dois ataques para a penalidade de ataques múltiplos.
 * - **Finalizador** (Player Core 2 pg. 158 e 182, 1 ação): os dados do Precise Strike entram NO LUGAR do fixo. O fixo já
 *   vem na arma ("1 precision", "3 precision") e o número é o mesmo dos dados (1d6, 3d6). Exige panache e o gasta.
 * - **Runic Impression** (Impossible Magic pg. 179, magia de foco, 1 minuto): a arma ganha uma runa à escolha. Conjurar
 *   (ação e foco) é na aba Magias; o app não conta o minuto, então a runa se liga em cada Golpe, como o Dragon Strike.
 *
 * Quem tem cada um vem da ficha. São da situação: nenhum fica lembrado de um Golpe para o outro.
 */
import { hasSpecial } from '../../pathbuilder/specials'
import { parseFeatEntry, type BuildInfo } from '../../pathbuilder/types'
import type { ExtraDamage, Strike, StrikeOptions } from './strikes'

export const DEADLY_AIM_KEY = 'deadly-aim'
export const VICIOUS_SWING_KEY = 'vicious-swing'
export const FINISHER_KEY = 'finisher'

const norm = (s: string) => s.trim().toLowerCase()
const hasFeat = (b: BuildInfo, ...names: string[]) => (b.feats ?? []).some((f) => names.includes(norm(parseFeatEntry(f).name)))
const steps = (level: number, at: number[]) => at.filter((l) => level >= l).length

type Mode = Pick<StrikeOptions, 'mode'>
const isMelee = (s: Strike, { mode }: Mode) => !s.traits.ranged && mode !== 'thrown'

export const DEADLY_AIM_PENALTY = -2
export const deadlyAimBonus = (level: number): number => 4 + 2 * steps(level, [11, 15])
export const deadlyAimApplies = (b: BuildInfo, s: Strike, opts: Mode): boolean => hasFeat(b, 'deadly aim') && !isMelee(s, opts)

export const viciousSwingDice = (level: number): number => 1 + steps(level, [10, 18])
/** "Power Attack" é o nome legado. */
export const viciousSwingApplies = (b: BuildInfo, s: Strike, opts: Mode): boolean => hasFeat(b, 'vicious swing', 'power attack') && isMelee(s, opts)

/** O fixo do Precise Strike na arma: precisão sem dado nenhum. */
export const isPreciseStrike = (e: ExtraDamage): boolean => e.precision && e.expr.groups.length === 0 && e.expr.flat > 0

/** Quantos d6 o finalizador dá neste Golpe; 0 = não vale (sem a característica, ou arma sem ágil nem acuidade). */
export function finisherDice(b: BuildInfo, s: Strike, opts: Mode): number {
    if (!isMelee(s, opts) || !(hasFeat(b, 'finishing precision') || hasSpecial(b, 'Precise Strike'))) return 0
    return s.extras.find(isPreciseStrike)?.expr.flat ?? 0
}
/** Retreating Finisher (Player Core 2 pg. 165): se errar, um Passo como ação livre. */
export const hasRetreatingFinisher = (b: BuildInfo): boolean => hasFeat(b, 'retreating finisher')

export const IMPRESSION_RUNES = [
    { rune: 'Flaming', type: 'fire' },
    { rune: 'Frost', type: 'cold' },
    { rune: 'Shock', type: 'electricity' },
    { rune: 'Corrosive', type: 'acid' },
    { rune: 'Thundering', type: 'sonic' },
] as const
export const impressionKey = (rune: string): string => `runic-impression:${rune.toLowerCase()}`
export const IMPRESSION_KEYS: readonly string[] = IMPRESSION_RUNES.map((r) => impressionKey(r.rune))

const hasRunicImpression = (b: BuildInfo) => Object.values(b.focus ?? {}).some((tradition) =>
    Object.values(tradition ?? {}).some((group) => (group?.focusSpells ?? []).some((n) => norm(n) === 'runic impression')))

/** As runas de dano que a magia pode dar a este Golpe: as que a arma já tem ficam de fora. */
export const impressionRunes = (b: BuildInfo, s: Strike) =>
    hasRunicImpression(b) ? IMPRESSION_RUNES.filter((r) => !s.critEffects.some((c) => c.key === `rune:${r.rune.toLowerCase()}`)) : []

/** A runa ligada; no 8º rank (15º nível) vale a versão Greater. */
export function impressionOn(b: BuildInfo, s: Strike, on: Record<string, boolean>) {
    const found = impressionRunes(b, s).find((r) => on[impressionKey(r.rune)] === true)
    return found ? { ...found, name: b.level >= 15 ? `Greater ${found.rune}` : found.rune } : null
}
