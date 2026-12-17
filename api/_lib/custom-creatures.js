// Criaturas criadas pelo GM, servidas pelo MESMO caminho das criaturas da AON.
//
// Cada entrada imita o `_source` do índice da AON: campos estruturados com o degrau de benchmark ao lado
// (`ac_scale`, `strike_damage_scale`…) e o stat block no dialeto `markdown` que `creature-parse.js` lê. Assim a busca
// da Iniciativa, a ficha dentro do cartão, o Escalar Monstro (escala e edição de magias) e o planejador de encontros
// funcionam sem saber que ela não veio da AON.
//
// Os degraus são os MAIS PRÓXIMOS da tabela do GM Core no nível da criatura (a mesma regra da AON): a escala preserva a
// diferença, então um número fora da tabela (PV 520 num nível 13) continua fora dela em qualquer nível.
//
// `url` aponta para o Escalar Monstro (`?criatura=`), não para a AON — não existe página lá. Global como o resto do
// catálogo de criaturas (o pedido de criatura não carrega mesa).
//
// A prosa fica em inglês, como a da AON (não passa pela tradução).

const ESCALAR = '/escalar-monstro?criatura='

const FALSE_HYDRA_MD = `<title level="1">False Hydra (The Guest)</title>

She doesn't win through damage, she wins by erasing. The Song makes the PCs forget their allies and even the Hydra herself, and the way out is the Session 3 investigation: physical evidence (Anchors) the Song can't erase. Every severed Face weakens the Song, so the fight also shows the party's progress. As a mythic creature she shrugs off Fortitude and Will debuffs and spends Mythic Points to get back up mid-fight.

**Recall Knowledge - Aberration**
(Occultism): DC 41

**Unspecific Lore**: DC 39

**Specific Lore**: DC 36

<title level="2" right="Creature 13">False Hydra (The Guest)</title>

<traits>
<trait label="Unique" />
<trait label="Mythic" />
<trait label="Huge" />
<trait label="Aberration" />
</traits>

<column gap="tiny">

**Source** Homebrew

**Perception** +26; mindsense (imprecise) 120 feet, scent (imprecise) 60 feet; no vision

**Languages** Aklo, Common; telepathy 100 feet; mimics any voice she has heard

**Skills**
Athletics +26, Deception +29, Intimidation +26, Occultism +23, Stealth +23

<row gap="medium">
**Str** +8

**Dex** +4

**Con** +8

**Int** +5

**Wis** +5

**Cha** +9
</row>

**No Vision** She senses minds, not light. Invisibility and darkness don't help against her, and mindless creatures (such as mindless constructs) go unnoticed.

</column>

---

<column gap="tiny">

<row gap="medium">
**AC** 34

**Fort** +28

**Ref** +20

**Will** +26
</row>

<row gap="medium">
**HP** 520
</row>

**Immunities**
visual, blinded, dazzled

**Mythic Resilience** (mythic) The Hydra treats her Fortitude and Will saves as one degree of success better than she rolled. This isn't cumulative with other effects that change the degree of success (like incapacitation), except on a natural 1 or 20. Reflex is left out on purpose: it's her weak spot.

**Inaudible Song** (aura, mental) 120 feet. No one hears it, and deafness doesn't protect. At the start of each of the Hydra's turns, each creature in the aura that doesn't already have a Lacuna attempts a DC 32 Will save.
**Critical Success** Immune to the Song for 1 minute.
**Success** No effect this turn.
**Failure** Lacuna about one ally (the Hydra chooses).
**Critical Failure** Lacuna about one ally and about the Hydra herself.

**Lacuna** (condition) You can't perceive the forgotten creature: it's undetected by you and you can't choose it as the target of anything. Against the Hydra, you're off-guard. A Lacuna about the Hydra ends if she deals damage to you (the body remembers), and you become frightened 1. Remove: spend Remember (1 action; concentrate, manipulate): show or read a Memory Anchor, or an adjacent ally touches you and says your name. Anchor: any physical record (notebook, note, map, wedding ring, whistle, a name written on your arm). Mythic shortcut (optional): a mythic PC can spend 1 Mythic Point (free action) to end their own Lacuna, because "the myth remembers." It costs a resource they wanted for something else. At the table: pass the player a note, "your character forgot X." The player knows, the character doesn't.

**Faces** The Hydra starts with 7 Faces. She has 3 actions per turn, plus 1 Face action for each Face beyond the third. Face actions work like her normal actions: any Face can Bite, Cast one of her Occult Innate Spells or Swallow Whole. She can bite with all 7 Faces, or cast three spells and bite with the last. Each Face has its own multiple attack penalty: the first bite from each Face always uses her full bite bonus. She loses a Face for every 1/7 of her HP lost (about 74 HP), and the Song's DC drops by 1 for each severed Face. 7 Faces (520 to 446 HP): 3 + 4 actions, Song DC 32, the hostess: welcomes, mimics, swallows early. 6 Faces (445 to 372 HP): 3 + 3 actions, Song DC 31, still smiling, but there's an empty seat at the table. 5 Faces (371 to 298 HP): 3 + 2 actions, Song DC 30, the Faces start screaming out of sync. 4 Faces (297 to 223 HP): 3 + 1 actions, Song DC 29, half the voices fade, memories leak out. 3 Faces (222 to 149 HP): 3 actions, Song DC 28, the remaining voices fight each other. 2 Faces (148 to 75 HP): 3 actions, Song DC 27, the remaining Faces speak in the victims' voices. 1 Face (74 to 0 HP): 3 actions, Song DC 26, Final Hunger.

**Reactive Strike** <actions string="Reaction" /> Trigger A creature within reach uses a manipulate or move action, makes a ranged attack, or leaves a square during a move action. Effect The Hydra bites it. On a critical hit, she disrupts the action.

</column>

---

<column gap="tiny">

**Speed** 35 feet

**Melee**
<actions string="Single Action" />
bite +27 ([reach 30 feet](/Traits.aspx?ID=192)),
**Damage** 3d10+16 piercing plus Improved Grab

**Improved Grab** Large or smaller creature, Escape DC 34.

**Mythic Power** (mythic) The Hydra has 3 Mythic Points and spends them on Mythic Skill, Recharge and Remove a Condition. Spending the points: Recharge when 3 or more PCs are bunched together and the Chorus is recharging; Remove a Condition as soon as a PC manages to stun or slow her (she "shakes" her Faces and comes back); Mythic Skill on Demoralize or Feint, to open up an isolated PC. If any points are left when she's down to 1 Face, she spends them all during Final Hunger.

**Mythic Skill** <actions string="Free Action" /> Cost 1 Mythic Point; Effect Her next Deception or Intimidation check gains +4, with mythic proficiency.

**Recharge** <actions string="Single Action" /> (concentrate) Cost 1 Mythic Point; Effect She gains an extra use of a limited ability. In practice: she uses Chorus of Screams again right away.

**Remove a Condition** <actions string="Single Action" /> (concentrate) Cost 1 Mythic Point; Effect She ends one condition affecting her (stunned, slowed, prone, grabbed).

**Occult Innate Spells** DC 32, attack +24
- **7th**
Warp Mind
- **6th**
Dominate, Phantasmal Calamity, Vision of Death (×3)
- **5th**
Hallucination, Synaptic Pulse
- **4th**
Rewrite Memory
- **Cantrips (7th)**
Daze, Figment

**Song-Touched Spells** Any Face can cast; each spell once per day unless noted, cantrips at will. Effects follow the book. Warp Mind: the PC no longer remembers who is friend and who is foe. Phantasmal Calamity: the house collapses on everyone, and afterward no one knows if it was real. Vision of Death: the PC sees their own face among the Faces. Dominate: the guest starts serving the hostess. Synaptic Pulse: memories crack like glass. Hallucination: the table set, the family alive. Rewrite Memory: outside combat; this is how the village forgets. Daze, Figment: the voice of someone the PC loves, calling from another room.

**Chorus of Screams** <actions string="Two Actions" /> (mental) 30-foot emanation. All the Faces scream without sound: 11d6 mental damage (DC 32 basic Will save). She can't use it again for 1d4 rounds (Mythic Recharge ignores this). Never on the same turn as phantasmal calamity: one damaging area per turn.
**Failure** Stupefied 1 for 1 minute.
**Critical Failure** Stupefied 2 and stunned 1.

**Swallow Whole** <actions string="Single Action" /> She swallows a Large or smaller creature she has grabbed (up to 2 swallowed). A swallowed creature takes 2d10 acid and 2d10 mental damage at the start of its turns and can't see anything. Cut your way out: the swallowed creature can attack the interior (AC 28). If it deals 40 damage, the Hydra expels it 10 feet away and it becomes sickened 1. The damage also counts against her HP. Erased: when she swallows someone, their allies within 120 feet attempt a DC 32 Will save or gain a Lacuna about the swallowed creature. Anchors work.

**Feast** Whenever she swallows a creature, the Hydra regains 40 HP and one severed Face grows back. Saving the swallowed is as important as hitting her.

**Final Hunger** At 1 Face: Speed +10 feet and her bite deals +1d10 damage. She stops inviting and only wants to eat.

**On Death** The Song ends. Every Lacuna vanishes and the whole village remembers (optional: swallowed creatures still alive, like Orvald or Tomás, come out alive; the dead stay dead, but now everyone remembers them).

**Tactics** She talks before she bites: low, warm, motherly voice ("You're late." "Stay, the soup is still warm."). Target priority: vision of death and dominate on isolated PCs, Swallow Whole on the biggest threat, Chorus of Screams when 3 or more are bunched together. Suggested Anchors from Session 3: Bidu's notebook, Orvald's note, the list behind Nibbra's book, Selma's wedding ring, Tomás's whistle, Pip's chalk, Yuki's map. Each severed Face speaks one last time in a victim's voice. Then it smiles until the end.

</column>
`

/** Os campos que `monster-core.js`/`creature-core.js` leem do índice, com o `markdown` no fim. */
const CUSTOM_CREATURES = [
  {
    aliases: ['false hydra', 'the guest'],
    source: {
      name: 'False Hydra (The Guest)',
      level: 13,
      rarity: 'unique',
      size: ['Huge'],
      trait: ['Unique', 'Mythic', 'Aberration', 'Huge'],
      primary_source: 'Homebrew',
      url: `${ESCALAR}${encodeURIComponent('False Hydra (The Guest)')}`,
      summary: 'A many-faced aberration whose inaudible Song makes everyone forget her and their allies.',

      ac: 34, ac_scale: 'High',
      hp: 520, hp_scale: 'High',
      perception: 26, perception_scale: 'High',
      fortitude_save: 28, fortitude_save_scale: 'Extreme',
      reflex_save: 20, reflex_save_scale: 'Low',
      will_save: 26, will_save_scale: 'High',

      strength: 8, strength_scale: 'High',
      dexterity: 4, dexterity_scale: 'Low',
      constitution: 8, constitution_scale: 'High',
      intelligence: 5, intelligence_scale: 'Moderate',
      wisdom: 5, wisdom_scale: 'Moderate',
      charisma: 9, charisma_scale: 'Extreme',

      skill_mod: { athletics: 26, deception: 29, intimidation: 26, occultism: 23, stealth: 23 },

      attack_bonus: [27], attack_bonus_scale: ['High'],
      strike_damage_average: [32], strike_damage_scale: ['High'],
      spell_dc: 32, spell_dc_scale: 'High',
      spell_attack_bonus: 24, spell_attack_bonus_scale: 'High',

      language: ['Aklo', 'Common', 'telepathy 100 feet', 'mimics any voice she has heard'],
      sense: 'mindsense (imprecise) 120 feet, scent (imprecise) 60 feet, no vision',
      speed: { land: 35, max: 35 },
      immunity: ['visual', 'blinded', 'dazzled'],
      resistance: {},
      weakness: {},
      item: [],

      markdown: FALSE_HYDRA_MD,
    },
  },
]

const fold = (s) => String(s || '').trim().toLowerCase()

/** Conserta o `url`: os normalizadores da AON prefixam o domínio dela em todo caminho relativo. */
const withUrl = (entry, creature) => (creature ? { ...creature, url: entry.source.url } : null)

/** A criatura da mesa com este nome (ou apelido), já normalizada por `normalize`. */
export function findCustomCreature(name, normalize) {
  const wanted = fold(name)
  if (!wanted) return null
  const entry = CUSTOM_CREATURES.find((c) => fold(c.source.name) === wanted || c.aliases.includes(wanted))
  return entry ? withUrl(entry, normalize({ _source: entry.source })) : null
}

/** As da mesa que casam com a busca (nome contém o termo, nos dois sentidos de apelido) e a faixa de nível. */
export function searchCustomCreatures(term, { minLevel = null, maxLevel = null } = {}, normalize) {
  const q = fold(term)
  return CUSTOM_CREATURES
    .filter((c) => {
      const { level } = c.source
      if (Number.isFinite(minLevel) && level < minLevel) return false
      if (Number.isFinite(maxLevel) && level > maxLevel) return false
      if (!q) return true
      return fold(c.source.name).includes(q) || c.aliases.some((a) => a.includes(q))
    })
    .map((c) => withUrl(c, normalize({ _source: c.source })))
    .filter(Boolean)
}
