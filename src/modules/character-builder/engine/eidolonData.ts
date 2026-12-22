// AON Eidolons.aspx?ID=<chave>. Impossible Magic pp. 70–77, Rage of Elements pp. 38–39 e Battlecry! pp. 72–73.
// Formas antigas IDs 1–11: Secrets of Magic pp. 59–66 e Book of the Dead p. 36 (Undead).
type LegacyForm = [name: string, str: number, dex: number, con: number, int: number, wis: number, cha: number]
type Profile = [page: number, name: string, attributes: [number, number, number, number], skills: string[],
    sense: string, smallAllowed: boolean, features: [string, string, string], legacyForms?: LegacyForm[]]
/**
 * Elemental e Swarm não estão no Impossible Magic: cada forma tem o conjunto completo do livro dela (Rage of Elements pg. 38;
 * Battlecry! pg. 72), e a ágil não repete os outros atributos da forte.
 */
export const PUBLISHED_FORMS: Record<number, Record<string, number[]>> = {
    12: { str: [4, 2, 3, -1, 1, 0], dex: [1, 4, 3, 0, 1, 0] },
    13: { str: [4, 2, 3, 0, 0, 0], dex: [2, 4, 3, 0, 1, -1] },
}
export const EIDOLONS: Record<number, Profile> = {
    14: [70,"Aberrant",[2, 1, 1, -1], ["athletics", "occultism"], "darkvision",true,["Surprising Anatomy", "Unfathomable Mind", "Maddening Whispers"]],
    15: [71,"Angel",[1, -1, 1, 2], ["diplomacy", "religion"], "darkvision",true,["Hallowed Strikes", "Traveler’s Aura", "Angelic Mercy"], [["Angelic Avenger", 4, 2, 3, -1, 1, 0], ["Angelic Emissary", 1, 4, 1, 0, 1, 2]]],
    16: [71,"Anger Phantom",[3, 0, -1, 1], ["intimidation", "occultism"], "darkvision",true,["Furious Strike", "Seething Frenzy", "Anger Aura"], [["Enraged Assassin", 2, 4, 3, 0, -1, 1], ["Wrathful Berserker", 4, 2, 3, -1, 0, 1]]],
    17: [73,"Beast",[3, -1, 1, 0], ["intimidation", "nature"], "low-light vision",false,["Beast’s Charge", "Primal Roar", "Whirlwind Maul"], [["Brutal Beast", 4, 2, 3, -1, 1, 0], ["Fleet Beast", 2, 4, 3, -1, 1, 0]]],
    18: [73,"Construct",[3, 1, 0, -1], ["arcana", "crafting"], "darkvision",false,["Construct Heart", "Reconfigured Evolution", "Ultimate Reconfiguration"], [["Scout Construct", 2, 4, 3, 1, 0, -1], ["Warrior Construct", 4, 2, 3, 1, 0, -1]]],
    19: [74,"Demon",[3, 0, -1, 1], ["intimidation", "religion"], "darkvision",true,["Demonic Strikes", "Visions of Sin", "Blasphemous Decree"], [["Tempter Demon", 1, 4, 1, 0, 0, 3], ["Wrecker Demon", 4, 2, 3, 0, -1, 1]]],
    20: [75,"Devotion Phantom",[3, 0, 0, 0], ["medicine", "occultism"], "darkvision",true,["Dutiful Retaliation", "Steadfast Devotion", "Devotion Aura"], [["Stalwart Guardian", 4, 2, 3, 0, 0, 0], ["Swift Protector", 2, 4, 3, 0, 0, 0]]],
    21: [75,"Dragon",[1, 1, 0, 1], ["intimidation"], "darkvision",false,["Dragon Breath", "Draconic Frenzy", "Empower Breath"], [["Cunning Dragon", 1, 4, 1, 2, 0, 1], ["Marauding Dragon", 4, 2, 3, 0, 0, 0]]],
    22: [75,"Fey",[0, 1, -1, 3], ["deception", "nature"], "low-light vision",true,["Fey Gift Spells", "Fey Mischief", "Fey Chicanery"], [["Skirmisher Fey", 2, 4, 2, 0, 0, 1], ["Trickster Fey", 1, 4, 1, 1, -1, 3]]],
    23: [76,"Ooze",[3, -1, 1, 0], ["arcana", "athletics"], "motion sense (precise) 60 feet; no vision",false,["Ooze Physiology", "Stretching Pseudopods", "Flowing Engulf"]],
    24: [76,"Plant",[3, -1, 1, 0], ["nature", "survival"], "low-light vision",false,["Tendril Strike", "Growing Vines", "Field of Roots"], [["Creeping Plant", 1, 4, 3, -1, 2, 0], ["Guardian Plant", 4, 2, 3, -1, 1, 0]]],
    25: [77,"Psychopomp",[3, 0, 1, -1], ["intimidation", "religion"], "darkvision",false,["Shepherd’s Touch", "Hidden Watcher", "Spirit Taker"], [["Scribe of the Dead", 1, 4, 1, 2, 1, 0], ["Soul Guardian", 4, 2, 3, 0, 1, -1]]],
    26: [77,"Undead",[3, -1, 1, 0], ["intimidation", "religion"], "darkvision",true,["Void Essence", "Drain Life", "Rejuvenation"], [["Undead Brute", 4, 2, 3, -1, 0, 1], ["Undead Stalker", 2, 4, 3, -1, 1, 0]]],
    12: [38,"Elemental",[3, 0, 1, 0], ["nature", "survival"], "darkvision",false,["Elemental Core", "Elemental Burst", "Elemental Maelstrom"]],
    13: [72,"Swarm",[3, 0, 0, 0], ["nature", "survival"], "low-light vision",false,["Swarm Form", "Sudden Shift", "Sickening Swarm"]],
}
/** Idioma que o eidolon sabe e ensina (Impossible Magic pp. 69–77; Rage of Elements pg. 38; Battlecry! pg. 72). A Ooze não fala. */
export const LANGUAGES: Record<number, string> = {
    13: 'Common', 14: 'Aklo', 15: 'Empyrean', 17: 'Fey', 19: 'Chthonian', 21: 'Draconic', 22: 'Fey', 24: 'Muan', 25: 'Requian', 26: 'Necril',
}
export const ELEMENT_LANGUAGES: Record<string, string> = { air: 'Sussuran', earth: 'Petran', fire: 'Pyric', metal: 'Talican', water: 'Thalassic', wood: 'Muan' }
/** Fantasmas e construto: "one common mortal language", à escolha. */
export const MORTAL_SPEAKERS = [16, 18, 20]
