// Talentos que dão a especialização crítica de armas específicas. Escrito a partir do texto da AON de cada talento: as
// armas citadas pelo nome e o traço de ancestralidade. O talento de arma sem a frase (Jotunborn, Battlecry! pg. 13) não
// entra; o que depende de uma escolha que a ficha não guarda (Samsaran Weapon Memory…) vira chip desligado.

import { parseFeatEntry, type BuildInfo } from '../../pathbuilder/types'
import { tr } from '../../i18n'

export interface CritWeapon {
    name?: string
    group: string | null | undefined
    /** Traços como a AON escreve ("Elf", "Two-Hand d12"). */
    traitNames?: readonly string[]
    unarmed?: boolean
    rank?: number | null
}

interface CritFeat {
    /** Armas pelo nome base. */
    weapons?: string
    /** Traço de ancestralidade das armas. */
    trait?: string
    groups?: string[]
    /** Nível em que a especialização chega (5 nos talentos de familiaridade). */
    level?: number
    /** Rank mínimo com a arma (4 = perito). */
    rank?: number
    /** A ficha não sabe se esta é a arma escolhida: chip desligado, com o que conferir. */
    ask?: string
}

const CHOSEN = tr('só na arma escolhida no talento', 'only with the weapon chosen in the feat')

const CRIT_FEATS: Record<string, CritFeat> = {
    // Player Core pg. 44, 48, 52, 56, 60 e 72.
    'Dwarven Weapon Familiarity': { trait: 'dwarf', weapons: 'battle axe, pick, warhammer', level: 5 },
    'Elven Weapon Familiarity': { trait: 'elf', weapons: 'longbow, composite longbow, rapier, shortbow, composite shortbow', level: 5 },
    'Gnome Weapon Familiarity': { trait: 'gnome', weapons: 'glaive, kukri', level: 5 },
    'Goblin Weapon Familiarity': { trait: 'goblin', level: 5 },
    'Halfling Weapon Familiarity': { trait: 'halfling', weapons: 'sling, shortsword', level: 5 },
    'Orc Weapon Familiarity': { trait: 'orc', weapons: 'falchion, greataxe', level: 5 },
    // Player Core 2 pg. 10, 14, 18, 22, 34, 38 e 49.
    'Catfolk Weapon Familiarity': { trait: 'catfolk', weapons: 'kama, kukri, scimitar, sickle', level: 5 },
    'Hobgoblin Weapon Familiarity': { trait: 'hobgoblin', weapons: 'composite longbow, composite shortbow, glaive, longbow, longsword, shortbow', level: 5 },
    'Kholo Weapon Familiarity': { trait: 'kholo', weapons: 'flail, khopesh, mambele, war flail', level: 5 },
    'Kobold Weapon Familiarity': { trait: 'kobold', weapons: 'greatpick, light pick, pick', level: 5 },
    'Tengu Weapon Familiarity': { trait: 'tengu', weapons: 'katana, khakkara, temple sword, wakizashi', level: 5 },
    'Tripkee Weapon Familiarity': { trait: 'tripkee', weapons: 'blowgun, dart, hatchet, scythe, shortbow', level: 5 },
    'Duskwalker Weapon Familiarity': { weapons: 'bo staff, longbow, composite longbow, scythe, staff', level: 5 },
    // Howl of the Wild pg. 18, 31, 36, 43 e 50.
    'Athamaru Weapon Familiarity': { trait: 'athamaru', weapons: 'crossbow, heavy crossbow, longspear, spear, trident', level: 5 },
    'Centaur Weapon Familiarity': { weapons: 'lance, longbow, longspear, shortbow, spear', level: 5 },
    'Merfolk Weapon Familiarity': { weapons: 'crossbow, heavy crossbow, longspear, spear, trident', level: 5 },
    'Minotaur Weapon Familiarity': { weapons: 'battle axe, falchion, glaive, greataxe', level: 5 },
    'Surki Weapon Familiarity': { weapons: 'pick, light hammer, sickle, scythe', level: 5 },
    // Tian Xia Character Guide pg. 36, 56, 73 e 86; Cheliax, Infernal Inheritance pg. 29.
    'Oni Weapon Familiarity': { weapons: 'khakkhara, nodachi, ogre hook, tetsubo', level: 5 },
    'Samsaran Weapon Memory': { level: 5, ask: CHOSEN },
    'Wayang Weapon Familiarity': { weapons: 'blowgun, fighting fan, kris, longspear, machete, sai, trident', level: 5 }, // i18n-ok
    'Signature Weapon': { level: 5, ask: CHOSEN },
    'Bugbear Weapon Familiarity': { weapons: 'bastard sword, capturing spetum, falchion, scourge, scythe, whip', level: 5 },
    // Legado: Ancestry Guide pg. 10 e 99, The Mwangi Expanse pg. 109, Impossible Lands pg. 38, 56 e 62.
    "Garuda's Squall": { groups: ['bow'], level: 5 },
    'Genie Weapon Flourish': { trait: 'geniekin', weapons: 'falchion, ranseur, scimitar, trident', level: 5 },
    'Conrasu Weapon Understanding': { trait: 'conrasu', weapons: 'composite shortbow, glaive, longspear, longsword, shortbow, spear', level: 5 },
    'Ghoran Weapon Practice': { trait: 'ghoran', weapons: 'glaive, greatclub, hatchet, scythe, sickle', level: 5 },
    'Vanara Weapon Trickery': { trait: 'vanara', weapons: 'bo staff, chakram, katar, panabas, urumi', level: 5 },
    'Vishkanya Weapon Arts': { trait: 'vishkanya', weapons: 'blowgun, fighting fan, kris, kukri, shuriken', level: 5 },
    // Arquétipos: Player Core 2 pg. 185, 201, 207, 209 e 220; Battlecry! pg. 56; High Seas pg. 106; Secrets of Magic pg. 240.
    'Archer Dedication': { groups: ['bow', 'crossbow'], rank: 4 },
    'Performative Weapons Training': { weapons: 'bo staff, dueling cape, spiked chain, sword cane, trident, war flail, whip' },
    'Mauler Dedication': { rank: 4, ask: tr('só com arma corpo a corpo de duas mãos ou com o traço two-hand', 'only with a melee weapon that needs two hands or has the two-hand trait') },
    'Pirate Combat Training': { weapons: 'hatchet, rapier, scimitar, whip', level: 5 },
    'Viking Weapon Familiarity': { weapons: 'battle axe, hatchet, longsword, shield boss, shield spikes, shortsword', level: 5 },
    'Crossbow Infiltrator Dedication': { weapons: 'gauntlet bow, hand crossbow, repeating hand crossbow', rank: 4 },
    'Marine Combat Training': { weapons: 'harpoon, trident', level: 5 },
    'Undersea Privateer Dedication': { rank: 4, ask: tr('só lutando dentro ou debaixo d\'água', 'only when fighting in or underwater') },
    'Polearm Tricks': { groups: ['polearm'] },
    'Rod of Rule': { ask: tr('só na arma do vínculo arcano', 'only with your arcane bonded weapon') },
    'Aristocratic Arms': { rank: 4, ask: CHOSEN },
    // Impossible Magic pg. 16.
    'Arcane Fists': { groups: ['brawling'], level: 5 },
}

const fold = (s: string) => s.trim().toLowerCase()

/** O talento da ficha que dá a especialização desta arma, ou null. `ask` = o jogador confirma no chip. */
export function critFeatFor(
    build: { level?: number; feats?: BuildInfo['feats'] }, weapon: CritWeapon,
): { feat: string; ask?: string } | null {
    const owned = new Set((build.feats ?? []).map((f) => fold(parseFeatEntry(f).name)))
    const name = fold(weapon.name ?? '')
    const group = fold(weapon.group ?? '')
    const traits = new Set((weapon.traitNames ?? []).map(fold))
    let ask: { feat: string; ask?: string } | null = null
    for (const [feat, rule] of Object.entries(CRIT_FEATS)) {
        if (!owned.has(fold(feat)) || (build.level ?? 0) < (rule.level ?? 1) || (weapon.rank ?? 0) < (rule.rank ?? 0)) continue
        if (rule.ask) {
            if (!weapon.unarmed) ask ??= { feat, ask: rule.ask }
            continue
        }
        if ((rule.trait && traits.has(rule.trait)) || rule.groups?.includes(group) || (name && rule.weapons?.split(', ').includes(name))) return { feat }
    }
    return ask
}
