import { tr } from '../../../i18n'
import type { BuildState } from '../types'
import type { RuleEntry } from '../rules/types'

// Archives of Nethys: https://2e.aonprd.com/Apparitions.aspx
// Each array lists the granted spells in order from cantrip through rank 9.
export const APPARITIONS: Record<string, { spells: number[]; vessel: number; lores: string[] }> = {
    'apparition-3': { spells: [1673, 1597, 1581, 1544, 1477, 1571, 1379, 1365, 1369, 2018], vessel: 2137, lores: ['Architecture', 'Engineering'] }, // Crafter in the Vault
    'apparition-4': { spells: [1713, 2015, 1316, 1659, 1624, 1728, 1526, 2006, 1607, 2010], vessel: 2166, lores: ['Farming', 'Herbalism'] }, // Custodian of Groves and Gardens
    'apparition-5': { spells: [1528, 1986, 1493, 1985, 1742, 1570, 1630, 1652, 1644, 1537], vessel: 2138, lores: ['Fortune-Telling', 'Genealogy'] }, // Echo of Lost Moments
    'apparition-6': { spells: [1715, 1566, 1577, 1739, 1587, 2032, 1605, 1634, 1490, 1629], vessel: 2139, lores: ['Fortune-Telling', 'Underworld'] }, // Impostor in Hidden Places
    'apparition-16': { spells: [1598, 1709, 1970, 1563, 1558, 1456, 2020, 1472, 1607, 2018], vessel: 2620, lores: ['Legal', 'Scribing'] }, // Lamentation of Sinister Deals
    'apparition-7': { spells: [1461, 1548, 1436, 1443, 1390, 1750, 1389, 1391, 1444, 1572], vessel: 2140, lores: ['Ocean', 'Sailing'] }, // Lurker in Devouring Dark
    'apparition-8': { spells: [1713, 1463, 1475, 1516, 1693, 1551, 1501, 1595, 1730, 1731], vessel: 2141, lores: ['Art', 'Fey'] }, // Monarch of the Fey Courts
    'apparition-9': { spells: [1639, 1500, 1583, 1564, 1471, 1570, 1741, 1754, 1644, 1747], vessel: 2142, lores: ['Circus', 'Fortune-Telling'] }, // Reveler in Lost Glee
    'apparition-14': { spells: [1321, 1711, 1319, 1753, 1738, 1661, 1605, 1324, 1643, 1759], vessel: 2522, lores: ['Sailing', 'Scouting'] }, // Shepherd of Errant Winds
    'apparition-15': { spells: [2016, 1566, 1691, 1563, 1959, 1676, 1628, 1595, 1734, 1731], vessel: 2521, lores: ['Fortune-Telling', 'Mountain'] }, // Speaker in Sibilance
    'apparition-10': { spells: [1546, 1657, 2041, 1752, 1966, 1609, 1714, 1733, 1608, 1759], vessel: 2143, lores: ['Forest', 'Hunting'] }, // Stalker in Darkened Boughs
    'apparition-11': { spells: [1565, 1337, 1331, 1530, 1748, 1751, 1628, 1746, 1507, 1521], vessel: 2144, lores: ['Mountain', 'Volcano'] }, // Steward of Stone and Fire
    'apparition-12': { spells: [1395, 1561, 1606, 1984, 1562, 1473, 1393, 1385, 1398, 1759], vessel: 2145, lores: ['Mountain', 'River'] }, // Vanguard of Roaring Waters
    'apparition-13': { spells: [1671, 1709, 1514, 1544, 1758, 1578, 1630, 1726, 1459, 2044], vessel: 2146, lores: ['Battlegrounds', 'Heraldry'] }, // Witness to Ancient Battles
}

/** Os dados da aparição escolhida, na classe ou na Animist Dedication. */
export const apparitionData = (entry: RuleEntry | undefined) => APPARITIONS[entry?.aon?.id ?? entry?.id.split(':')[1] ?? '']

/**
 * "You add … to your apparition spell repertoire" (War of Immortals pp. 23–26): Embodiment of the Balance (heal e harm), Walk
 * the Wilds (animal form), Wind Seeker (aerial form) e Monstrous Inclinations (monstrosity form).
 */
export const APPARITION_FEAT_SPELLS: Record<string, { spell: number; rank: number }[]> = {
    'feat-7124': [{ spell: 1554, rank: 1 }, { spell: 1552, rank: 1 }], 'feat-7129': [{ spell: 1440, rank: 2 }],
    'feat-7138': [{ spell: 1437, rank: 4 }], 'feat-7148': [{ spell: 1608, rank: 8 }],
}

export const APPARITION_CASTER = 'class:apparition'
export const apparitionSpellId = (id: number) => `spell:spell-${id}`

/** True Channel Spell (War of Immortals pg. 26): "You gain a single 10th-rank spell slot and can prepare a spell in that slot". */
export const TRUE_CHANNEL = 'feat-7153'
/** Circle of Spirits (War of Immortals pg. 22): reserva de foco igual ao maior entre magias de foco e aparições sintonizadas. */
export const CIRCLE_OF_SPIRITS = 'feat:feat-7121'

/**
 * Talentos cujo "Requirements" pede uma aparição que dê certo Saber (War of Immortals pp. 25–26). O traço wandering (pg. 222)
 * manda conferir isso ao escolher o talento: "require you to have attuned to an apparition who matches".
 */
const LORE_FEATS: Record<string, [string, string?]> = {
    'feat-7131': ['Battlegrounds', 'Volcano'], 'feat-7132': ['Heraldry', 'Underworld'], 'feat-7134': ['Mountain'], 'feat-7142': ['Hunting', 'Underworld'],
    'feat-7146': ['Forest', 'Herbalism'], 'feat-7147': ['Circus', 'Fey'], 'feat-7148': ['Forest', 'Ocean'],
}
const APPARITION_LORE = /^an apparition that grants (\w+)(?: or (\w+))? lore$/
/** O requisito de aparição do talento, na forma de pré-requisito. */
export const apparitionRequirement = (aonId: string | undefined): string | undefined => {
    const lores = LORE_FEATS[aonId ?? '']
    return lores && `an apparition that grants ${lores.filter(Boolean).join(' or ')} Lore`
}
/** Saberes (minúsculas) das aparições sintonizadas hoje: o talento wandering troca a cada preparação, então não importa o nível da vaga. */
export function attunedLores(state: BuildState, entry: (id: string) => RuleEntry | undefined): string[] {
    return Object.entries(state.choices).flatMap(([key, v]) => (key.startsWith('class-choice:apparition:') && 'id' in v
        ? apparitionData(entry(v.id))?.lores.map((l) => l.toLowerCase()) ?? [] : []))
}
const PRACTICES = ['liturgist', 'medium', 'seer', 'shaman']
const ANIMIST_STANCES = ["channeler's stance", "forest's heart", "jester's gambol", 'spiritual spellshape stance']
/** Requisitos dos talentos do Animist. `undefined`: não é um deles; `ok: null`: a aparição ou a prática ainda não foi escolhida. */
export function animistPrereq(lower: string, lores: string[] | undefined, has: ReadonlySet<string>): { ok: boolean | null; reason: string } | undefined {
    const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)
    const wanted = APPARITION_LORE.exec(lower)?.slice(1).filter(Boolean)
    if (wanted) {
        const names = wanted.map(cap).join('/')
        return { ok: lores?.length ? wanted.some((w) => lores.includes(w)) : null, reason: tr(`precisa de uma aparição que dê o Saber ${names}`, `needs an apparition that grants ${names} Lore`) }
    }
    // Cycle of Souls (War of Immortals pg. 26): "liturgist practice; at least one animist stance".
    const practice = /^(liturgist|medium|seer|shaman) practice$/.exec(lower)?.[1]
    if (practice) return { ok: has.has(practice) || (PRACTICES.some((p) => has.has(p)) ? false : null), reason: tr(`precisa da prática ${cap(practice)}`, `needs the ${cap(practice)} practice`) }
    if (lower === 'at least one animist stance') return { ok: ANIMIST_STANCES.some((s) => has.has(s)), reason: tr('precisa conhecer uma postura de Animist', 'needs a known animist stance') }
    return undefined
}

export const PRIMARY_APPARITION = 'animist-primary'
export const SECOND_PRIMARY_APPARITION = 'animist-primary-second'

export function primaryApparitions(state: BuildState, attuned: RuleEntry[], dual: boolean): RuleEntry[] {
    const first = state.choices[PRIMARY_APPARITION]
    const primary = (first && 'id' in first ? attuned.find((e) => e.id === first.id) : undefined) ?? attuned[0]
    const second = state.choices[SECOND_PRIMARY_APPARITION]
    const secondary = dual && second && 'id' in second ? attuned.find((e) => e.id !== primary?.id && e.id === second.id) : undefined
    return [primary, secondary].filter((entry): entry is RuleEntry => !!entry)
}
