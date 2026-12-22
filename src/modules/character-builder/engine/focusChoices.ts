/**
 * Concessões de magia de foco que a tabela gerada (`focusGrants.gen.ts`) não alcança, porque o texto da AON não traz o
 * link da magia: domínios, magias de warden, magia da subclasse de outra classe, devoção. Cada linha leva a fonte.
 */
import type { RuleEntry } from '../rules/types'
import { DOMAIN_SPELLS, MYSTERY_DOMAINS } from './domainSpells.gen'
import { FOCUS_GRANTS } from './focusGrants.gen'

const spell = (n: number) => `spell:spell-${n}`
type Grant = (typeof FOCUS_GRANTS)[string]

const EXTRA_GRANTS: Record<string, Grant> = {
    // Ordens do druida (Player Core pp. 125–126, "Order Spell"; Core Rulebook pp. 131–132): a AON só tem o texto de abertura.
    // Cultivation e Spore são variantes de Leaf (Severed at the Root pp. 72–73).
    'druidic-order-1': { initial: [spell(474)] }, 'druidic-order-2': { initial: [spell(473)] },
    'druidic-order-3': { initial: [spell(479)] }, 'druidic-order-4': { initial: [spell(480)] },
    'druidic-order-8': { initial: [spell(1855)] }, 'druidic-order-9': { initial: [spell(1856)] },
    'druidic-order-10': { initial: [spell(1860)] }, 'druidic-order-11': { initial: [spell(1862)] },
    'druidic-order-12': { initial: [spell(1856)] }, 'druidic-order-13': { initial: [spell(2442)] },
    // "You can cast the X devotion spell": Champion's Sacrifice (Player Core 2 pg. 98) e as litanias legadas.
    'feat-5915': { initial: [spell(2050)] }, 'feat-227': { initial: [spell(397)] }, 'feat-239': { initial: [spell(396)] },
    'feat-254': { initial: [spell(398)] }, 'feat-1681': { initial: [spell(735)] }, 'feat-1689': { initial: [spell(734)] },
    // Cultivator, Rivethun Emissary e Hallowed Necromancer Dedication; Heal Animal (Beastmaster); Red Mantis School Spell.
    'feat-7085': { initial: [spell(2377)] }, 'feat-7571': { initial: [spell(2432)] }, 'feat-3459': { initial: [spell(1103)] },
    'feat-1902': { initial: [spell(1855)] }, 'feat-6522': { initial: [spell(2130)] },
    // Devout Magic (Player Core 2 pg. 177): "following the same restrictions listed there".
    'feat-6199': { choice: [spell(2049), spell(2047), spell(2048)] },
    // Jalmeri Heavenseeker: "either the Ki Rush or Ki Strike monk feat", hoje Qi Rush e Inner Upheaval.
    'feat-8805': { choice: [spell(2054), spell(2053)] },
    // Additional Shadow Magic: a magia de Shadow Magic que ainda falta.
    'feat-2070': { choice: [spell(662), spell(664)] },
    // Runelord (Rival Academies pg. 114): Personal Runewell é a avançada; a inicial vem do pecado (`arcaneSchool.ts`).
    'arcane-school-25': { advanced: [spell(2325)] },
    // Advanced Elemental Spell (Secrets of Magic pg. 199): só a da ordem de quem o pega (`ELEMENTAL_ORDER`).
    'feat-2976': {},
    // Os talentos legados que dão uma magia de warden cada (Advanced Player's Guide pp. 132–133): a AON os marca como revisados sem
    // apontar o sucessor, e a tabela gerada os deixa de fora. Vale a magia do Player Core (pp. 383–384).
    'feat-1763': { initial: [spell(1863)] }, 'feat-1764': { initial: [spell(1864)] }, 'feat-1765': { initial: [spell(1865)] },
    'feat-1767': { initial: [spell(1866)] }, 'feat-1768': { initial: [spell(1868)] }, 'feat-1769': { initial: [spell(1869)] },
    'feat-1771': { initial: [spell(1870)] }, 'feat-1772': { initial: [spell(1871)] }, 'feat-1773': { initial: [spell(1867)] },
    'feat-1774': { initial: [spell(1872)] }, 'feat-1775': { initial: [spell(1873)] },
    // Cathartic Focus Spell (Secrets of Magic pg. 195): a da emoção escolhida na dedicação, que o motor não guarda.
    'feat-2965': { choice: [1818, 1836, 1832, 1824, 1794, 1806, 1800, 1826, 1786, 1808].map(spell) },
}

export const grantOf = (aon: string): Grant | undefined => EXTRA_GRANTS[aon] ?? FOCUS_GRANTS[aon]

/** "[lay on hands] if your deity allows heal, [touch of the void] if your deity allows harm" (Player Core 2 pg. 86). */
const DEVOTION = new Set(['class-feature-873', 'feat-6199'])
const devotionAllowed = (id: string, deity?: RuleEntry) => {
    const font = deity?.deity?.font
    if (!font?.length) return true
    return id === spell(2047) ? font.includes('heal') : id === spell(2048) ? font.includes('harm') : true
}

/** Talento que sobe o degrau da magia da subclasse, e de que tipo de subclasse. */
export const TIER_FEATS: Record<string, { tier: 'advanced' | 'greater'; type: string }> = {
    'feat-6099': { tier: 'advanced', type: 'bloodline' }, 'feat-6108': { tier: 'greater', type: 'bloodline' },
    'feat-6063': { tier: 'advanced', type: 'mystery' }, 'feat-6076': { tier: 'greater', type: 'mystery' },
    'feat-5036': { tier: 'advanced', type: 'arcane-school' },
}

/** Dedicação multiclasse só dá a magia da subclasse com este talento: Order Spell, Arcane School Spell, First Revelation, Basic Bloodline Spell. */
export const DEDICATION_INITIAL: Record<string, string> = {
    'feat-5076': 'druidic-order', 'feat-5107': 'arcane-school', 'feat-6220': 'mystery', 'feat-6228': 'bloodline',
}

export const typeOfAon = (aon: string) => aon.replace(/-\d+$/, '')

export interface FocusContext {
    deity?: RuleEntry
    /** Subclasses da classe (não as da dedicação). */
    subclasses: string[]
    /** Subclasses escolhidas numa dedicação multiclasse. */
    dedication: string[]
    /** Ordens de Order Explorer. */
    orders: string[]
    remaster: (id: string) => boolean
    /** Splinter Faith (Divine Mysteries pg. 9): os domínios da divindade são quatro à escolha, um deles de fora das listas. */
    splinter?: boolean
}

type Domains = (ctx: FocusContext) => string[]
const ANY = Object.keys(DOMAIN_SPELLS)
const lower = (list?: string[]) => (list ?? []).map((d) => d.toLowerCase())
// Sem divindade no catálogo (ou da mesa) não há lista para filtrar: qualquer domínio.
const deityDomains: Domains = ({ deity, splinter }) => !splinter && deity?.deity?.domains?.length ? lower(deity.deity.domains) : ANY
const alternateDomains: Domains = ({ deity }) => deity ? lower(deity.deity?.alternateDomains) : ANY
const mysteryDomains: Domains = ({ subclasses, dedication }) => {
    const own = [...subclasses, ...dedication].flatMap((id) => MYSTERY_DOMAINS[id] ?? [])
    return own.length ? own : ANY
}
const only = (...names: string[]): Domains => () => names

const HOLY_BLOOM = only('freedom', 'zeal')
const LIBERTY = only('freedom', 'truth', 'zeal')
const USURPATION = only('fire', 'trickery', 'tyranny')
const SEEKER = only('knowledge', 'secrecy', 'truth')
const SUN_GODS = only('ambition', 'cities', 'darkness', 'dreams', 'family', 'fire', 'freedom', 'healing', 'moon', 'passion', 'sun')
const DOMAIN_SPIRIT = only('healing', 'soul', 'ambition', 'confidence', 'family', 'might', 'protection', 'trickery', 'air', 'cities',
    'darkness', 'earth', 'nature', 'travel', 'water', 'wood')

/** Talento → domínios em que ele deixa escolher a magia inicial. */
const INITIAL_DOMAIN: Record<string, Domains> = {
    'feat-5883': deityDomains, // Deity's Domain, Player Core 2 pg. 93
    'feat-4644': deityDomains, // Domain Initiate, Player Core pg. 113
    'feat-7595': alternateDomains, // Expanded Domain Initiate, Divine Mysteries pg. 9
    'feat-6059': mysteryDomains, // Domain Acumen, Player Core 2 pg. 138
    'feat-8908': HOLY_BLOOM, 'feat-8851': LIBERTY, 'feat-9491': USURPATION, 'feat-2659': SEEKER, 'feat-3410': SUN_GODS,
    'feat-7440': only('fire', 'knowledge', 'protection', 'travel'), // Listener's Boon
    'feat-7573': DOMAIN_SPIRIT, 'feat-7392': () => ANY,
}
/** Talento → de quais domínios, entre os que o personagem já tem, vem a magia avançada. */
const ADVANCED_DOMAIN: Record<string, Domains> = {
    'feat-5902': deityDomains, 'feat-4666': () => ANY, 'feat-6074': mysteryDomains, 'feat-8913': HOLY_BLOOM, 'feat-8855': LIBERTY,
    'feat-9498': USURPATION, 'feat-2665': SEEKER, 'feat-3413': SUN_GODS, 'feat-7576': DOMAIN_SPIRIT,
}
/** Talentos que concedem Domain Initiate por regra do catálogo, mas com a lista própria acima. */
export const OWN_DOMAIN_LIST = new Set(['feat-8851', 'feat-9491', 'feat-2659'])

/**
 * Magias de warden pelo rank: iniciais (1), avançadas (2), mestras (3) e inigualáveis (5) (talentos: Player Core pp. 157–161). O
 * texto admite "or another you have access to", então as de degrau menor também aparecem.
 */
const WARDEN: [number, number[]][] = [
    [1, [776, 1863, 1864, 1865, 1928, 1929, 1930]], [2, [1866, 1867, 1868, 1869, 1931, 1932]],
    [3, [1870, 1871, 1933, 1934]], [5, [1872, 1873, 1935, 1936, 1937]],
]
/** Magia de warden: as dos quatro degraus e as duas do Vindicator (War of Immortals pp. 64–65). */
const WARDEN_SPELLS = new Set([...WARDEN.flatMap(([, ids]) => ids), 2148, 2149].map(spell))
export const isWardenSpell = (id: string) => WARDEN_SPELLS.has(id)
const WARDEN_FEATS: Record<string, number> = { 'feat-4862': 1, 'feat-4870': 2, 'feat-4878': 3, 'feat-4890': 5 }

/** "if you're a member of the flame order, you gain combustion; … stone lance; … powerful inhalation; … pulverizing cascade". */
const ELEMENTAL_ORDER: Record<string, string> = {
    'druidic-order-5': spell(1052), 'druidic-order-6': spell(1057), 'druidic-order-3': spell(1054), 'druidic-order-10': spell(1054),
    'druidic-order-7': spell(1055),
}

const initialsOf = (type: string, except: string[], remaster: (id: string) => boolean) => Object.keys({ ...FOCUS_GRANTS, ...EXTRA_GRANTS })
    .filter((id) => typeOfAon(id) === type && !except.includes(id) && remaster(`${type}:${id}`)).flatMap((id) => grantOf(id)?.initial ?? [])

export const isAdvancedDomain = (aon: string) => aon in ADVANCED_DOMAIN

/**
 * Opções de um talento que dá magia de foco à escolha. `null`: não é um destes. `auto`: com uma opção só, não há o que
 * perguntar. `have` são as magias que o personagem já tem.
 */
export function focusOptions(aon: string, ctx: FocusContext, have: ReadonlySet<string>): { options: string[]; auto?: boolean } | null {
    const fresh = (ids: string[]) => [...new Set(ids)].filter((id) => !have.has(id))
    const choice = grantOf(aon)?.choice
    if (choice?.length) return { options: DEVOTION.has(aon) ? fresh(choice.filter((id) => devotionAllowed(id, ctx.deity))) : fresh(choice) }
    if (INITIAL_DOMAIN[aon]) return { options: fresh(INITIAL_DOMAIN[aon](ctx).flatMap((d) => DOMAIN_SPELLS[d]?.slice(0, 1) ?? [])) }
    if (ADVANCED_DOMAIN[aon]) {
        const pairs = ADVANCED_DOMAIN[aon](ctx).flatMap((d) => DOMAIN_SPELLS[d] ? [DOMAIN_SPELLS[d]] : [])
        return { options: fresh(pairs.filter(([initial]) => have.has(initial)).map(([, advanced]) => advanced)), auto: true }
    }
    if (WARDEN_FEATS[aon]) {
        const top = WARDEN_FEATS[aon]
        return { options: fresh(WARDEN.filter(([rank]) => rank <= top).reverse().flatMap(([, ids]) => ids.map(spell))) }
    }
    // Order Magic (Player Core pg. 131): "Choose an order you have selected with Order Explorer".
    if (aon === 'feat-4726') return ctx.orders.length
        ? { options: fresh(ctx.orders.flatMap((id) => grantOf(id)?.initial ?? [])), auto: true }
        : { options: fresh(initialsOf('druidic-order', ctx.subclasses, ctx.remaster)) }
    if (aon === 'feat-2976') return { options: fresh([...ctx.subclasses, ...ctx.dedication, ...ctx.orders].flatMap((id) => ELEMENTAL_ORDER[id] ?? [])), auto: true }
    // Hybrid Study Spell (Impossible Magic pg. 88): "the conflux spell from a hybrid study of your choice". Widespread Fascination: a de outra fascinação.
    if (aon === 'feat-9287') return { options: fresh(initialsOf('hybrid-study', [], ctx.remaster)) }
    if (aon === 'feat-9097') return { options: fresh(initialsOf('grim-fascination', ctx.subclasses, ctx.remaster)) }
    return null
}

/** Dão acesso a magias de foco por dia ou por domínio reivindicado: o jogador põe à mão em "+ Escolher". */
export const MANUAL_FOCUS = new Set(['feat-6088', 'feat-7393'])
