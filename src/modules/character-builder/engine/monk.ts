// Regras do Monk que o catálogo não estrutura (Player Core 2 pp. 114–127 e 179).
import { tr } from '../../../i18n'
import type { RuleEntry } from '../rules/types'
import type { AttributeKey, Rank } from './types'

/** Incredible Movement (pg. 114): +10 pés de status no 3º e mais 5 a cada 4 níveis acima dele. */
export const incredibleMovement = (level: number) => (level < 3 ? 0 : 10 + 5 * Math.floor((level - 3) / 4))

/** Monk Moves (pg. 179): +10 pés de status sem armadura. */
export const MONK_MOVES = 'feat:feat-6214'
/** Perfection's Path (pg. 179): a salvaguarda escolhida, em que já se é perito, vai a mestre. */
export const PERFECTIONS_PATH = 'feat:feat-6216'
/**
 * Student of Perfection Dedication (World Guide pg. 83): treina Warfare Lore além da perícia à escolha (perito no que já era
 * treinado), as magias de qi são ocultas, e o Qi Spells que ela concede já vem com a Inner Upheaval (Ki Strike), sem escolha.
 */
export const STUDENT_OF_PERFECTION = 'feat:feat-900'
/** Talentos que põem o punho em d6: Martial Artist Dedication (Player Core 2 pg. 206) e Arcane Fists (Impossible Magic pg. 16). */
export const FIST_D6 = new Set(['feat:feat-6364', 'feat:feat-9044'])

/**
 * Advanced Monastic Weaponry (pg. 121) trata as armas avançadas de monge como marciais de monge, que pelo Monastic Weaponry
 * seguem o ataque desarmado. O catálogo as compara às marciais comuns, em que o Monk é destreinado.
 */
const ADVANCED_MONASTIC: NonNullable<RuleEntry['rules']> = [{ key: 'MartialProficiency', slug: 'advanced-monastic-weaponry', sameAs: 'unarmed', maxRank: 'master',
    definition: ['item:trait:monk', 'item:category:advanced'] }]
export const weaponRules = (entry: RuleEntry): NonNullable<RuleEntry['rules']> =>
    entry.id === 'feat:feat-7108' || entry.id === 'feat:feat-5997' ? ADVANCED_MONASTIC : entry.rules ?? []

const B = tr('concussão', 'bludgeoning')
const P = tr('perfuração', 'piercing')
const S = tr('corte', 'slashing')
const FIRE = tr('fogo', 'fire')
interface StanceStrike { strike: string; die: string; type: string; traits: string; ranged?: boolean }
/** O golpe que cada postura dá, pela id da AON do talento. */
const STANCE_STRIKES: Record<string, StanceStrike> = {
    'feat-5976': { strike: 'crane wing', die: 'd6', type: B, traits: 'agile, finesse, nonlethal, unarmed' },
    'feat-5977': { strike: 'dragon tail', die: 'd10', type: B, traits: 'backswing, nonlethal, unarmed' },
    'feat-5980': { strike: 'falling stone', die: 'd8', type: B, traits: 'forceful, nonlethal, unarmed' },
    'feat-5982': { strike: 'stumbling swing', die: 'd8', type: B, traits: 'agile, backstabber, finesse, nonlethal, unarmed' },
    'feat-5983': { strike: 'tiger claw', die: 'd8', type: S, traits: 'agile, finesse, nonlethal, unarmed' },
    'feat-5984': { strike: 'wolf jaw', die: 'd8', type: P, traits: 'agile, backstabber, finesse, nonlethal, unarmed' },
    'feat-5990': { strike: 'cobra fang', die: 'd4', type: P, traits: 'agile, deadly d10, finesse, unarmed, venomous' },
    'feat-6010': { strike: 'shadow grasp', die: 'd4', type: tr('vazio', 'void'), traits: 'agile, grapple, reach, unarmed' },
    'feat-6011': { strike: 'iron sweep', die: 'd8', type: B, traits: 'nonlethal, parry, sweep, unarmed' },
    'feat-6015': { strike: 'lashing branch', die: 'd8', type: S, traits: 'agile, finesse, nonlethal, unarmed' },
    'feat-6017': { strike: 'wind crash', die: 'd6', type: B, traits: 'agile, nonlethal, propulsive, unarmed', ranged: true },
    'feat-1733': { strike: 'gorilla slam', die: 'd8', type: B, traits: 'backswing, forceful, grapple, nonlethal, unarmed' },
    'feat-2981': { strike: 'flashing spark', die: 'd8', type: S, traits: 'forceful, nonlethal, sweep, unarmed' },
    'feat-7106': { strike: 'ramming horn', die: 'd8', type: B, traits: 'forceful, nonlethal, shove, unarmed' },
    'feat-7107': { strike: 'gale blossom', die: 'd6', type: S, traits: 'agile, finesse, nonlethal, shove, unarmed' },
    'feat-7110': { strike: 'shattering earth', die: 'd8', type: B, traits: 'backswing, fatal d12, reach, unarmed' },
    'feat-7492': { strike: 'flooded river', die: 'd8', type: B, traits: 'nonlethal, trip, unarmed, water' },
    'feat-7493': { strike: 'flowing wave', die: 'd6', type: B, traits: 'agile, disarm, finesse, nonlethal, trip, unarmed, water' },
    'feat-2269': { strike: 'fire talon', die: 'd4', type: FIRE, traits: 'agile, finesse, fire, nonlethal, unarmed' },
    'feat-936': { strike: 'fire talon', die: 'd4', type: FIRE, traits: 'agile, finesse, fire, nonlethal, unarmed' },
    'feat-4077': { strike: 'stinging lash', die: 'd6', type: S, traits: 'finesse, nonlethal, reach, unarmed' },
    'feat-2729': { strike: 'stinging lash', die: 'd8', type: S, traits: 'finesse, nonlethal, reach, unarmed' },
}

/**
 * A Ficha só lista o punho entre os desarmados: a postura avisa com o golpe dela já calculado. `rank` é a proficiência
 * desarmada, `spec` a especialização, `potency` e `dice` as das Handwraps (ou da ABP).
 */
export function stanceNote(entry: RuleEntry, ctx: { level: number; mod: Record<AttributeKey, number>; rank: Rank; spec: number; potency: number; dice: number }): string | undefined {
    const s = STANCE_STRIKES[entry.aon?.id ?? '']
    if (!s) return undefined
    const { str, dex } = ctx.mod
    const attribute = s.ranged ? dex : /\bfinesse\b/.test(s.traits) ? Math.max(str, dex) : str
    const attack = attribute + ctx.potency + (ctx.rank > 0 ? ctx.level + 2 * ctx.rank : 0)
    // Propulsive (Player Core pg. 283): metade da FOR positiva; a negativa entra inteira.
    const bonus = (s.ranged && str > 0 ? Math.floor(str / 2) : str) + ctx.spec
    const signed = (n: number) => (n < 0 ? `${n}` : `+${n}`)
    const damage = `${ctx.dice}${s.die}${bonus ? signed(bonus) : ''}`
    return tr(`${entry.name}: na postura, o golpe ${s.strike} tem ataque ${signed(attack)} e dano ${damage} de ${s.type} (${s.traits}). Ele não aparece nos Golpes, e os outros efeitos da postura não entram nos números.`,
        `${entry.name}: in the stance, the ${s.strike} Strike has ${signed(attack)} to hit and deals ${damage} ${s.type} (${s.traits}). It isn't listed among the Strikes, and the stance's other effects aren't in the numbers.`)
}
