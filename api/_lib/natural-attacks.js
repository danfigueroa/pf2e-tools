/**
 * Ataques desarmados de talento e herança que o Criador publica com a origem no nome, "Claw (Iruxi Armaments)", e que não são item da
 * AON: "Grupo|alcance|traços" (o traço Unarmed é de todos). Par de `naturalAttack` em `character-builder/engine/optionChoices.ts`; o
 * `check-builder-cases` compara os dois com o catálogo inteiro.
 */
const ATTACKS = {
  'Antler (Tooth and Claw)': 'Brawling||Finesse', 'Antler (Werecreature Dedication)': 'Brawling||Shove', 'Beak (Tooth and Claw)': 'Brawling||Finesse',
  'Beastkin Jaws (Beastkin)': 'Brawling||Agile, Finesse', 'Belly (Iron Belly)': 'Brawling||Forceful', 'Blade (Made for Combat)': 'Sword||Versatile P',
  'Boiling Spit (Scalding Spit)': '||', 'Branch (Ceremony of the Evened Hand)': 'Brawling||Backswing',
  'Claw (Automaton Armament)': 'Brawling||Agile, Finesse', 'Claw (Bestial Manifestation)': 'Brawling||Agile, Finesse, Versatile P',
  'Claw (Breaker Surki)': '||Agile, Finesse, Versatile B', 'Claw (Ceremony of the Evened Hand)': 'Brawling||Agile, Finesse',
  'Claw (Clawed Catfolk)': 'Brawling||Finesse, Agile', 'Claw (Claws of the Dragon)': 'Brawling||Agile, Finesse',
  'Claw (Draconic Aspect)': 'Brawling||Agile, Finesse', 'Claw (First World Armaments)': 'Brawling||Agile, Finesse',
  'Claw (Fuath Gremlin)': 'Brawling||Finesse, Agile', 'Claw (Ghoul Dedication)': 'Brawling||Agile, Finesse',
  'Claw (Hag Claws)': 'Brawling||Agile, Finesse', 'Claw (Living Weapon)': 'Brawling||Agile, Finesse',
  'Claw (Monstrous Skeleton)': 'Brawling||Finesse', 'Claw (Morphic Strike)': 'Brawling||Agile, Finesse',
  'Claw (My Claws are Daggers)': 'Knife||Agile, Finesse', 'Claw (Predatory Claws)': 'Brawling||Agile, Finesse',
  'Claw (Retractable Claws)': 'Brawling||Agile, Finesse', 'Claw (Slag May)': 'Brawling||Grapple', 'Claw (Tooth and Claw)': 'Brawling||Agile, Finesse',
  'Claw (Vicious Goloma)': 'Brawling||Agile, Finesse', 'Claw (Werecreature Dedication)': 'Brawling||Agile, Finesse',
  'Elemental Current (Morphic Strike)': 'Brawling||Magical, Water', 'Energy Beam': '|20|', 'Fangs': 'Brawling||Grapple',
  'Fangs (Iruxi Armaments)': 'Brawling||', 'Fangs (Tooth and Claw)': 'Brawling||Finesse', 'Fangs (Vampire Dedication)': 'Brawling||Grapple',
  'Fangs (Werecreature Dedication)': 'Brawling||', 'Fist (Accursed Clay Fist)': 'Brawling||Nonlethal', 'Foxfire': 'Sling||Magical',
  'Hooded Nagaji': '|10|', 'Hoof (Bestial Manifestation)': 'Brawling||Finesse', 'Hoof (Fiendish Arms)': 'Brawling||Agile, Finesse, Sanctified',
  'Hoof (First World Armaments)': 'Brawling||Finesse', 'Hoof (Ironhoof Centaur)': 'Brawling||Finesse',
  'Horn (Crown of the Saumen Kar)': 'Brawling||Shove, Trip', 'Horn (Fiendish Arms)': 'Brawling||Finesse, Sanctified',
  'Horn (First World Armaments)': 'Brawling||Finesse', 'Horn (Living Weapon)': 'Brawling||Versatile S',
  'Horn (Monstrous Skeleton)': 'Brawling||Finesse', 'Horn (Puncturing Horn)': 'Brawling||Finesse', 'Horn (Tooth and Claw)': 'Brawling||Finesse',
  'Horn (Xyloshi)': 'Brawling||Finesse', 'Horns (Horned Faun)': 'Brawling||', 'Horns (Hungerseed)': 'Brawling||',
  'Irongut Jaws (Fang Sharpener)': '||', 'Jaws (Bestial Manifestation)': 'Brawling||Finesse', 'Jaws (Draconic Aspect)': 'Brawling||Forceful',
  'Jaws (Earthly Wilds Kitsune)': 'Brawling||Finesse', 'Jaws (First World Armaments)': 'Brawling||Finesse',
  'Jaws (Ghoul Dedication)': 'Brawling||Finesse', 'Jaws (Lahkgyan Vanara)': 'Brawling||Finesse', 'Jaws (Living Weapon)': 'Brawling||Versatile S',
  "Jaws (Ocean's Bite)": 'Brawling||', 'Jaws (Razorsharp Bite)': 'Brawling||', 'Jaws (Razortooth Goblin)': 'Brawling||Finesse',
  'Jaws (Saber Teeth)': 'Brawling||', 'Jaws (Strongjaw Kobold)': 'Brawling||Finesse', 'Jaws (Tooth and Claw)': 'Brawling||Finesse',
  'Jaws (Tusks)': 'Brawling||', 'Jaws (Werecreature Dedication)': 'Brawling||Trip', "Jaws (Witch's Armaments)": 'Brawling||',
  'Jaws (Zombie Dedication)': 'Brawling||', 'Lash (Thlipit Contestant Dedication)': 'Flail||Grapple, Reach',
  'Leaves (Fey Ascension)': 'Dart|20|Magical', "Living Hair (Witch's Armaments)": 'Brawling||Agile, Disarm, Finesse, Trip',
  // `hairStrikes` (engine/witch.ts): o cabelo do Witch's Armaments com os talentos que o mudam, e os espinhos do Wild.
  "Living Hair (Deadly Hair)": 'Brawling||Agile, Disarm, Finesse, Trip, Grapple',
  "Living Hair (Hexed Locks)": 'Brawling||Agile, Disarm, Finesse, Trip, Reach',
  "Living Hair (Deadly Hair, Hexed Locks)": 'Brawling||Agile, Disarm, Finesse, Trip, Grapple, Reach',
  "Living Hair (Demon's Hair)": 'Brawling||Agile, Disarm, Finesse, Trip, Reach, Versatile S',
  "Living Hair (Deadly Hair, Demon's Hair)": 'Brawling||Agile, Disarm, Finesse, Trip, Grapple, Reach, Versatile S',
  "Living Hair (Hexed Locks, Demon's Hair)": 'Brawling||Agile, Disarm, Finesse, Trip, Reach, Versatile S, Sweep',
  "Living Hair (Deadly Hair, Hexed Locks, Demon's Hair)": 'Brawling||Agile, Disarm, Finesse, Trip, Grapple, Reach, Versatile S, Sweep',
  "Quills (Wild Witch's Armaments)": 'Dart|15|',
  'Magma Spike (Lavasoul)': 'Brawling||Agile, Finesse', "Nails (Witch's Armaments)": 'Brawling||Agile', 'Nectar (Caustic Nectar)': '|20|',
  'Pincer (Automaton Armament)': 'Brawling||Grapple', 'Prickly Vine (Veredram Sprite)': 'Brawling||Finesse',
  'Quill (Quilled Athamaru)': '||Agile, Finesse', 'Quills (Spine Stabber)': 'Knife||Finesse', 'Root (Morphic Strike)': 'Brawling||Reach',
  'Seedpod': '|30|', "Spark (Sprite's Spark)": 'Sling||', 'Spine (Cactus Leshy)': 'Brawling||Finesse', 'Spine (Spined Azarketi)': 'Dart|10|',
  'Spirit Touch (Morphic Strike)': 'Brawling||Magical, Sanctified, Spirit', 'Spoke (Made for Combat)': 'Knife||Agile, Finesse',
  'Sterling Dynamo (Sterling Dynamo Dedication)': 'Brawling||Agile, Finesse', 'Stone Fist (Petrified Skin)': 'Brawling||Shove',
  'Striking Surface (Morphic Strike)': 'Brawling||Sweep', 'Tail (Bestial Manifestation)': 'Brawling||Agile, Finesse',
  'Tail (Draconic Aspect)': 'Brawling||Sweep, Trip', 'Tail (Hard Tail)': 'Brawling||', 'Tail (Iruxi Armaments)': 'Brawling||Sweep',
  'Tail (Living Weapon)': 'Brawling||Backswing', 'Tail (Monstrous Skeleton)': 'Brawling||Finesse', 'Tail (Powerful Tail)': 'Brawling||',
  'Tail (Sacred Nagaji)': 'Brawling||Finesse', 'Tail (Tooth and Claw)': 'Brawling||Finesse, Trip',
  'Talon (Predator Strix)': 'Brawling||Agile, Finesse', 'Talon (Taloned Tengu)': 'Brawling||Agile, Finesse, Versatile P',
  'Talon (Tooth and Claw)': 'Brawling||Agile, Finesse', 'Thorns (Hidden Thorn)': 'Knife||Finesse', 'Tongue (Tooth and Claw)': 'Brawling||Finesse',
  'Tusk (Living Weapon)': 'Brawling||Versatile S', 'Tusk (Tusks)': 'Brawling||Finesse', 'Tusk (Werecreature Dedication)': 'Brawling||Sweep',
  'Venom Spit': '|10|', "Wild Witch's Armaments": '||', 'Wing (Battering Wings)': 'Brawling||Agile, Finesse',
  'Wing (Monstrous Skeleton)': 'Brawling||Finesse', 'Wing (Tooth and Claw)': 'Brawling||Agile, Finesse',
  'Wrap (Made for Combat)': 'Flail||Grapple, Nonlethal, Trip',
}
/** O Animal Attack das heranças de Awakened Animal tem os números do Tooth and Claw (Howl of the Wild pg. 26). */
const ANIMAL = / \((?:Climbing|Flying|Running|Swimming) Animal\)$/

export function naturalAttackEntry(name) {
  const key = name.replace(ANIMAL, ' (Tooth and Claw)')
  if (!Object.hasOwn(ATTACKS, key)) return null
  const [group, range, traits] = ATTACKS[key].split('|')
  return { kind: 'weapon', name, base: name, traits: [...(traits ? traits.split(', ') : []), 'Unarmed'], weaponType: range ? 'ranged' : 'melee', group: group || null }
}
