// GERADO por scripts/build-engine.mjs a partir de src/modules/character-builder/engine/. Não edite.
/* i18n-ignore-file */

// src/i18n/index.ts
var LANG_KEY = "pf2e:language";
var isLang = (v) => v === "pt" || v === "en";
function readStored() {
  try {
    const v = typeof localStorage === "undefined" ? null : localStorage.getItem(LANG_KEY);
    return isLang(v) ? v : null;
  } catch {
    return null;
  }
}
function detect() {
  if (typeof window === "undefined") {
    const env = globalThis.process?.env;
    return env?.PF2E_LANG === "en" ? "en" : "pt";
  }
  const stored = readStored();
  if (stored) return stored;
  const nav = typeof navigator === "undefined" ? "" : navigator.language || "";
  return /^en\b/i.test(nav) ? "en" : "pt";
}
var lang = detect();
var isEn = lang === "en";
function tr(pt, en) {
  return isEn ? en : pt;
}
if (typeof document !== "undefined") document.documentElement.lang = isEn ? "en" : "pt-BR";

// src/modules/character-builder/engine/alchemist.ts
var ALCHEMIST = "class:class-56";
var ALCHEMIST_DEDICATION = "feat:feat-6184";
var CHIRURGEON = "research-field:research-field-6";
var TOXICOLOGIST = "research-field:research-field-8";
var BOMBER = "research-field:research-field-5";
var MUTAGENIST = "research-field:research-field-7";
var FIELDS = /* @__PURE__ */ new Set([BOMBER, CHIRURGEON, MUTAGENIST, TOXICOLOGIST]);
var RESEARCH_FIELDS = ["bomber", "chirurgeon", "mutagenist", "toxicologist"];
var has = (ctx, n) => ctx.feats.some((f) => f.id === `feat:feat-${n}`);
function advancedAlchemyItems(ctx) {
  if (!ctx.own && !has(ctx, 6185)) return null;
  if (has(ctx, 5787)) return (ctx.level >= 16 ? 10 : 8) + ctx.int;
  if (has(ctx, 5771)) return 6 + ctx.int;
  return ctx.own ? 4 + ctx.int : 4;
}
function versatileVials(ctx) {
  if (ctx.own) return 2 + ctx.int;
  const levels = ctx.feats.filter((f) => f.id === "feat:feat-6188").map((f) => f.level).sort((a, b) => a - b);
  return 4 + levels.filter((level, i) => level >= [6, 12, 18][i]).length;
}
function bombSplash(ctx) {
  const bomber = ctx.own && ctx.field === BOMBER;
  const expanded = has(ctx, 5788);
  const instead = bomber && ctx.level >= 5 ? Math.max(1, ctx.int) : has(ctx, 99) ? Math.max(0, ctx.int) : 0;
  return {
    of: (base2) => Math.max(base2, instead) + (expanded ? Math.max(0, ctx.int) : 0),
    feet: bomber && ctx.level >= 13 ? expanded ? 15 : 10 : expanded ? 10 : 5
  };
}
var bombRange = (ctx) => has(ctx, 5793) ? 60 : has(ctx, 5763) ? 30 : void 0;
function alchemyFormulas(ctx) {
  return 4 + (ctx.own ? 2 + (ctx.field ? 2 : 0) + 2 * (ctx.level - 1) : 4) + (has(ctx, 5800) ? Math.max(1, ctx.int) : 0) + (has(ctx, 5804) ? 1 : 0);
}
var formulaBase = (name) => name.toLowerCase().replace(/\s*\((?:minor|lesser|moderate|greater|major|true)\)$/, "").replace(/^(?:minor|lesser|moderate|greater|major|true) /, "");
var FIELD_FORMULAS = {
  [BOMBER]: tr("duas bombas", "two bombs"),
  [CHIRURGEON]: tr("dois elixires de cura", "two healing elixirs"),
  [MUTAGENIST]: tr("dois mutag\xEAnicos", "two mutagens"),
  [TOXICOLOGIST]: tr("dois venenos", "two poisons")
};
function formulaMessage(ctx, known, extraKnown = 0) {
  const total = alchemyFormulas(ctx) + extraKnown;
  if (known >= total) return null;
  const field = ctx.field && FIELD_FORMULAS[ctx.field];
  const extra = field ? tr(`, entre elas ${field} de 1\xBA n\xEDvel do campo de pesquisa`, `, including ${field} of 1st level from your research field`) : "";
  return tr(
    `Livro de f\xF3rmulas: voc\xEA tem direito a ${total} f\xF3rmulas alqu\xEDmicas comuns${extra}, e h\xE1 ${known}. Escolha as que faltam em Equipamento.`,
    `Formula book: you're entitled to ${total} common alchemical formulas${extra}, and there are ${known}. Choose the missing ones under Equipment.`
  );
}
var vialDice = (level) => 1 + [4, 12, 18].filter((at) => level >= at).length;
function fieldNote(ctx) {
  const { level, int } = ctx;
  const list = (...parts) => parts.filter(Boolean).join("; ");
  switch (ctx.field) {
    case BOMBER:
      return list(
        tr("Bomber: o frasco pode causar frio, eletricidade ou fogo, e o respingo pode ficar s\xF3 no alvo", "Bomber: your vials can deal cold, electricity or fire, and splash can hit only the target"),
        level >= 11 && tr("o frasco conta como adamante, ferro frio ou dawnsilver", "your vials can count as adamantine, cold iron or dawnsilver")
      );
    case CHIRURGEON:
      return list(
        tr(
          `Chirurgeon: use Of\xEDcio (${ctx.crafting >= 0 ? "+" : ""}${ctx.crafting}) no lugar de Medicina, que a Ficha rola com SAB; o frasco cura ${vialDice(level)}d6`,
          `Chirurgeon: use Crafting (${ctx.crafting >= 0 ? "+" : ""}${ctx.crafting}) in place of Medicine, which the Sheet rolls with WIS; your vials heal ${vialDice(level)}d6`
        ),
        level >= 5 && tr(`seus elixires de cura d\xE3o ${Math.max(0, int)} PV tempor\xE1rios`, `your healing elixirs grant ${Math.max(0, int)} temporary HP`),
        level >= 13 && tr("elixir of life da Quick Alchemy cura o m\xE1ximo", "elixirs of life from Quick Alchemy heal the maximum")
      );
    case MUTAGENIST:
      return list(
        tr(
          `Mutagenist: cada mutag\xEAnico d\xE1 ${Math.max(0, int) + Math.floor(level / 2)} PV tempor\xE1rios, e beber um frasco suspende o preju\xEDzo dele`,
          `Mutagenist: each mutagen grants ${Math.max(0, int) + Math.floor(level / 2)} temporary HP, and drinking a vial suppresses its drawback`
        ),
        level >= 11 && tr(`o frasco tamb\xE9m d\xE1 resist\xEAncia ${Math.floor(level / 2)} a dano f\xEDsico`, `the vial also grants resistance ${Math.floor(level / 2)} to physical damage`),
        level >= 13 && tr("dois mutag\xEAnicos valem ao mesmo tempo", "two mutagens can apply at once")
      );
    case TOXICOLOGIST:
      return list(
        tr(
          `Toxicologist: aplicar veneno de ferimento custa 1 a\xE7\xE3o, e o frasco aplicado numa arma soma ${vialDice(level)}d6 no primeiro acerto do turno`,
          `Toxicologist: applying an injury poison takes 1 action, and a vial applied to a weapon adds ${vialDice(level)}d6 to the first hit of the turn`
        ),
        level >= 11 && tr(`mais ${vialDice(level)} de veneno persistente`, `plus ${vialDice(level)} persistent poison damage`)
      );
    default:
      return "";
  }
}
function alchemySummary(ctx) {
  const items = advancedAlchemyItems(ctx);
  const vials = versatileVials(ctx);
  const range2 = bombRange(ctx);
  const power = ctx.own ? ctx.level >= 5 : has(ctx, 6189);
  const rank = power ? 2 : 1;
  const dc = ctx.own ? ctx.classDC : 10 + ctx.level + 2 * rank + ctx.int;
  const parts = [
    items !== null && tr(`${items} itens de at\xE9 n\xEDvel ${ctx.level} por dia (alquimia avan\xE7ada)`, `${items} items of up to level ${ctx.level} per day (advanced alchemy)`),
    tr(`${vials} frascos vers\xE1teis`, `${vials} versatile vials`) + (!ctx.own ? "" : ctx.level >= 9 ? tr(", 3 de volta a cada 10 minutos de explora\xE7\xE3o", ", 3 back every 10 minutes of exploration") : tr(", 2 de volta a cada 10 minutos de explora\xE7\xE3o", ", 2 back every 10 minutes of exploration")),
    ctx.own && ctx.level >= 9 && tr("a Quick Alchemy cria dois itens", "Quick Alchemy creates two items"),
    !ctx.own && tr(`CD de classe de alquimista ${dc}`, `alchemist class DC ${dc}`),
    power && tr(`a CD dos itens infundidos pode ser ${dc}`, `infused items can use DC ${dc}`),
    range2 && tr(`bombas com alcance de ${range2} p\xE9s`, `bombs with a ${range2}-foot range increment`)
  ].filter(Boolean).join("; ");
  const page = ctx.own ? "Player Core 2 pg. 56" : "Player Core 2 pg. 175";
  const field = ctx.own && ctx.field && FIELDS.has(ctx.field) ? fieldNote(ctx) : "";
  return [`${tr("Alquimia", "Alchemy")} (${page}): ${parts}.`, ...field ? [`${field} (Player Core 2 pp. 61\u201362).`] : []];
}

// src/modules/character-builder/engine/summoner.ts
var mixedBloodline = (entry2) => entry2.type === "eidolon";
var RANGED_COMBATANT = "feat:feat-9232";
var rangedCombatantKey = (taken) => `${taken.find((t) => t.entry.id === RANGED_COMBATANT)?.slot}/choice:rangedCombatant`;
var EIDOLON_FEATS = /* @__PURE__ */ new Set(["Dual Studies", "Skilled Partner"]);
function ownStudies({ taken, skillSlots, automaticSkills }, choices) {
  return taken.filter((t) => t.entry.name === "Dual Studies").flatMap((t) => {
    const picked = choices[`${t.slot}/choice:skill`];
    if (!picked || !("value" in picked)) return [];
    const ref = `skill:${picked.value}`;
    return automaticSkills.some((s) => s.ref === ref) || skillSlots.some((s) => s.chosen.includes(ref)) ? [] : [picked.value];
  });
}
var CONSTRUCT_EIDOLONS = /* @__PURE__ */ new Set(["eidolon:eidolon-18", "eidolon:eidolon-4"]);
var FEY_EIDOLONS = /* @__PURE__ */ new Set(["eidolon:eidolon-22", "eidolon:eidolon-8"]);
var FEY_GIFT = { tradition: "arcane", traits: ["illusion", "mental"], from: "Fey Gift Spells" };
var SUMMONER_NOTES = {
  "feat:feat-9241": tr(
    "o eidolon ganha um talento de per\xEDcia de 1\xBA n\xEDvel e outro de at\xE9 2\xBA, e no 7\xBA mais um de at\xE9 7\xBA; anote-os, porque o Criador n\xE3o os pede (Impossible Magic pg. 81).",
    "your eidolon gains a 1st-level skill feat and another of 2nd level or lower, plus one of 7th level or lower at 7th; note them, as the Builder doesn't ask for them (Impossible Magic pg. 81)."
  ),
  "feat:feat-9247": tr(
    "a cada dia, um espa\xE7o de magia pode virar dois do mesmo rank s\xF3 para magias com o tra\xE7o Summon ou Incarnate; as magias por dia n\xE3o mudam na ficha (Impossible Magic pg. 81).",
    "each day, one spell slot can become two of the same rank for spells with the summon or incarnate trait only; the sheet's spells per day don't change (Impossible Magic pg. 81)."
  ),
  "feat:feat-9266": tr(
    "o talento de evolu\xE7\xE3o do dia (at\xE9 o 6\xBA n\xEDvel) n\xE3o entra no bloco do eidolon; anote-o (Impossible Magic pg. 83).",
    "the evolution feat of the day (6th level or lower) is not added to the eidolon's block; note it (Impossible Magic pg. 83)."
  ),
  "feat:feat-9280": tr(
    "as trocas di\xE1rias de talentos de evolu\xE7\xE3o n\xE3o entram no bloco do eidolon; anote-as (Impossible Magic pg. 85).",
    "the daily evolution feat swaps are not added to the eidolon's block; note them (Impossible Magic pg. 85)."
  ),
  "feat:feat-9281": tr(
    "voc\xEA fica acelerado (quickened) para sempre, com uma a\xE7\xE3o extra s\xF3 para boost eidolon ou reinforce eidolon; a Ficha n\xE3o marca isso (Impossible Magic pg. 85).",
    "you are permanently quickened, with an extra action only to cast boost eidolon or reinforce eidolon; the sheet does not track it (Impossible Magic pg. 85)."
  ),
  "feat:feat-9282": tr(
    "os dois espa\xE7os do Master Summoner, gastos do 9\xBA rank, lan\xE7am Summon ou Incarnate no 10\xBA rank; a ficha n\xE3o mostra espa\xE7o de 10\xBA (Impossible Magic pg. 85).",
    "the two Master Summoner slots from a 9th-rank slot cast summon or incarnate spells at 10th rank; the sheet shows no 10th-rank slot (Impossible Magic pg. 85)."
  )
};
var INITIAL_ABILITY = /* @__PURE__ */ new Set(["feat:feat-9310", "feat:feat-2955"]);
var MAGICAL_UNDERSTUDY = "feat:feat-9231";
var dedicationEidolon = (taken) => taken.find((t) => t.limited && t.entry.type === "eidolon");
var BASIC_SPELLCASTING = "feat:feat-9308";
var ARCHETYPE_CASTING = { className: "Summoner", type: "spontaneous", attribute: "cha", cantrips: 2 };
var ARCHETYPE_LINKS = /* @__PURE__ */ new Set(["Initial Eidolon Ability", "Expert Combat Eidolon"]);

// src/modules/character-builder/engine/witch.ts
var LESSONS = {
  "lesson-12": { level: 2, spells: [1566] },
  "lesson-16": { level: 2, spells: [1675] },
  "lesson-17": { level: 2, spells: [1457, 1550, 1561, 1642] },
  "lesson-18": { level: 2, spells: [1686] },
  "lesson-19": { level: 2, spells: [1611] },
  "lesson-20": { level: 2, spells: [1632] },
  "lesson-21": { level: 6, spells: [1590] },
  "lesson-22": { level: 6, spells: [1464] },
  "lesson-23": { level: 6, spells: [1753] },
  "lesson-26": { level: 6, spells: [1575] },
  "lesson-27": { level: 6, spells: [1584] },
  "lesson-28": { level: 6, spells: [1525] },
  "lesson-31": { level: 6, spells: [1563] },
  "lesson-32": { level: 6, spells: [1656] },
  "lesson-33": { level: 6, spells: [2769] },
  "lesson-11": { level: 10, spells: [1750] },
  "lesson-24": { level: 10, spells: [1645] },
  "lesson-25": { level: 10, spells: [1526] },
  "lesson-34": { level: 10, spells: [1692] }
};
var lessonOf = (entry2) => entry2.type === "lesson" ? LESSONS[entry2.aon?.id ?? ""] : void 0;
var lessonFits = (entry2, maxLevel) => (lessonOf(entry2)?.level ?? 0) <= (maxLevel ?? Infinity);
function lessonWarnings(lesson, slot, maxLevel, taken) {
  const out = [];
  if (!lessonFits(lesson, maxLevel)) out.push({ code: "LESSON_LEVEL", level: "warn", ref: slot, message: lessonOf(lesson)?.level === 10 ? tr(`${lesson.name} \xE9 uma li\xE7\xE3o principal (major): s\xF3 o Major Lesson a ensina (Player Core pg. 189).`, `${lesson.name} is a major lesson: only Major Lesson teaches it (Player Core pg. 189).`) : tr(`${lesson.name} \xE9 uma li\xE7\xE3o maior (greater): o Basic Lesson s\xF3 ensina as b\xE1sicas (Player Core pg. 186).`, `${lesson.name} is a greater lesson: Basic Lesson teaches only basic ones (Player Core pg. 186).`) });
  if (taken.some((t) => t.slot !== slot && t.entry.id === lesson.id)) out.push({ code: "LESSON_REPEATED", level: "warn", ref: slot, message: tr(
    `Voc\xEA j\xE1 tem a ${lesson.name}; escolha outra li\xE7\xE3o (Player Core pg. 189).`,
    `You already have the ${lesson.name}; choose a different lesson (Player Core pg. 189).`
  ) });
  return out;
}
var MAJOR_LESSON = "feat:feat-5010";
function majorLessonWarning(slot, level, before) {
  const need = [0, 14, 18][before];
  if (need !== void 0 && level >= need) return void 0;
  return { code: "MAJOR_LESSON_REPEAT", level: "warn", ref: slot, message: need === void 0 ? tr("Major Lesson: no m\xE1ximo tr\xEAs vezes (Player Core pg. 189).", "Major Lesson: three times at most (Player Core pg. 189).") : tr(`Major Lesson: a ${before + 1}\xAA vez pede o n\xEDvel ${need} (Player Core pg. 189).`, `Major Lesson: taking it again (time ${before + 1}) requires level ${need} (Player Core pg. 189).`) };
}
var LESSON_SPELL = "lessonSpell";
var lessonSpellOptions = (aon, name) => {
  const spells = LESSONS[aon ?? ""]?.spells ?? [];
  return spells.length < 2 ? void 0 : { flag: LESSON_SPELL, options: spells.map((n) => `spell:spell-${n}`).map((id) => ({ value: id, name: "", label: name(id) ?? ELEMENT_SPELLS[id] ?? id })) };
};
var ELEMENT_SPELLS = {
  // i18n-ok: nome da AON
  "spell:spell-1457": "Breathe Fire",
  "spell:spell-1550": "Gust of Wind",
  "spell:spell-1561": "Hydraulic Push",
  "spell:spell-1642": "Pummeling Rubble"
};
var SPELL_RANK = {
  1566: 1,
  1675: 1,
  1457: 1,
  1550: 1,
  1561: 1,
  1642: 1,
  1686: 1,
  1611: 1,
  1632: 1,
  1590: 3,
  1464: 3,
  1753: 3,
  1575: 3,
  1584: 3,
  1525: 3,
  1563: 3,
  1656: 3,
  2769: 3,
  1750: 5,
  1645: 6,
  1526: 6,
  1692: 5,
  1479: 6
};
function taughtByFeats(taken, choices) {
  return taken.flatMap(({ entry: entry2, slot }) => {
    const spells = entry2.id === "feat:feat-5017" ? [1479] : lessonOf(entry2)?.spells ?? [];
    const raw = choices[`${slot}/choice:${LESSON_SPELL}`];
    const n = spells.length > 1 ? spells.find((s) => raw && "value" in raw && raw.value === `spell:spell-${s}`) : spells[0];
    return n ? [{ id: `spell:spell-${n}`, rank: SPELL_RANK[n], from: entry2.name }] : [];
  });
}
var patronSkill = (entry2) => entry2.type !== "patron" ? void 0 : (entry2.rules ?? []).flatMap((r) => r.key === "ActiveEffectLike" && r.value === 1 && typeof r.path === "string" ? /^system\.skills\.([a-z]+)\.rank$/.exec(r.path)?.[1] ?? [] : [])[0];
var ARMAMENTS = "feat:feat-4995";
var ARMAMENT_NAMES = { nails: "eldritch nails", teeth: "iron teeth", hair: "living hair" };
var armamentName = (choices, slot) => {
  const raw = choices[`${slot}/choice:witchsArmaments`];
  return raw && "value" in raw ? ARMAMENT_NAMES[raw.value] : void 0;
};
var isArmamentName = (lower2) => Object.values(ARMAMENT_NAMES).includes(lower2);
var HAIR = "Living Hair (Witch's Armaments)";
var DEADLY_HAIR = "feat:feat-2690";
var HEXED_LOCKS = "feat:feat-2691";
var DEMONS_HAIR = "feat:feat-2746";
var WILD_ARMAMENTS = "feat:feat-5414";
function hairStrikes(attacks, taken) {
  const got = (id) => taken.find((t) => t.entry.id === id)?.entry;
  const deadly = got(DEADLY_HAIR), locks = got(HEXED_LOCKS), demon = got(DEMONS_HAIR), wild = got(WILD_ARMAMENTS);
  return attacks.flatMap((a) => {
    if (a.name !== HAIR) return [a];
    const from = [...deadly ? ["Deadly Hair"] : [], ...locks ? ["Hexed Locks"] : [], ...demon ? ["Demon's Hair"] : []];
    const die = deadly ? "d6" : a.die;
    const hair = !from.length ? a : {
      ...a,
      name: `Living Hair (${from.join(", ")})`,
      die: demon ? die === "d6" ? "d8" : "d6" : die,
      traits: [
        ...a.traits.filter((t) => t !== "Unarmed"),
        ...deadly ? ["Grapple"] : [],
        ...locks || demon ? ["Reach"] : [],
        ...demon ? ["Versatile S"] : [],
        ...demon && locks ? ["Sweep"] : [],
        "Unarmed"
      ]
    };
    return [hair, ...wild ? [{ name: `Quills (${wild.name})`, source: wild, die: "d4", damageType: "Piercing", traits: ["Unarmed"], group: "Dart", range: 15 }] : []];
  });
}
function cauldron(taken, level, spellRank) {
  const at = taken.find((t) => t.entry.id === "feat:feat-4993")?.level;
  if (at === void 0 || at > level) return void 0;
  let formulas = 4;
  for (let l = Math.max(4, at + at % 2); l <= level; l += 2) formulas++;
  const batch = spellRank >= 4 ? 3 : spellRank >= 3 ? 2 : 1;
  return { formulas, daily: batch * (taken.some((t) => t.entry.id === "feat:feat-5009") ? 2 : 1) };
}
var WITCH_NOTES = {
  [WILD_ARMAMENTS]: tr(
    "os espinhos do Living Hair j\xE1 entram nos golpes; com Eldritch Nails, o segundo acerto seguido no mesmo inimigo soma metade do n\xEDvel em dano cortante, e um cr\xEDtico com Iron Teeth pede Fortitude ou enjoado 1 (Howl of the Wild pg. 63).",
    "the Living Hair quills are already in your strikes; with Eldritch Nails, the second consecutive hit on the same enemy adds half your level in slashing damage, and an Iron Teeth critical calls for Fortitude or sickened 1 (Howl of the Wild pg. 63)."
  ),
  [DEMONS_HAIR]: tr(
    "com o familiar vivo a at\xE9 30 p\xE9s, voc\xEA fica acelerado (quickened), com a a\xE7\xE3o extra s\xF3 para um golpe de cabelo; a Ficha n\xE3o marca isso (Pathfinder #168 pg. 75).",
    "while your familiar is alive within 30 feet, you are quickened, with the extra action only for a hair Strike; the sheet does not track it (Pathfinder #168 pg. 75)."
  ),
  "feat:feat-3633": tr(
    "por dia, o familiar ganha mais uma habilidade, fora do limite: Erudite, Luminous, Medic ou Radiant; anote a do dia (Knights of Lastwall pg. 83).",
    "each day, your familiar gains one more ability, outside the limit: Erudite, Luminous, Medic, or Radiant; note the one for the day (Knights of Lastwall pg. 83)."
  ),
  "feat:feat-7255": tr(
    "truesight constante, a vis\xE3o dos planos transitivos e o ritual wish n\xE3o entram na conta; anote-os (War of Immortals pg. 63).",
    "constant truesight, sight into transitive planes, and the wish ritual are not counted; note them (War of Immortals pg. 63)."
  )
};

// src/modules/character-builder/engine/arcaneSchool.ts
var ROOTED_WISDOM = "arcane-school-24";
var THASSILONIAN = "arcane-school-25";
var SCHOOL_BRANCHES = {
  // Rival Academies pg. 68 (Branch Curriculums).
  [ROOTED_WISDOM]: { flag: "branch", prefix: "Magaambya Branch", options: [
    { name: "Cascade Bearers", spells: [[1718], [1536, 1611], [1717], [1584], [1532], [1716], [1479], [1472, 1640], [1633], [1488]] },
    { name: "Emerald Boughs", spells: [[1703], [1463, 1491], [1653], [1564], [1471], [1661], [1662], [1726], [1490], [1537]] },
    { name: "Rain-Scribes", spells: [[1585], [1597, 1694], [1668], [1474], [1587, 1732], [1591, 1697], [1462], [1634], [1507], [1599]] },
    { name: "Tempest-Sun Mages", spells: [[1565], [1457, 1531], [1450], [1530], [1534], [1510], [1749], [1527], [1608], [1572]] },
    { name: "Uzunjati", spells: [[1482], [1603, 1740], [2308], [2307], [1719], [1601, 1728], [1605], [1652], [1556], [1629]] }
  ] },
  // Rival Academies pg. 114 (Sin Curriculums).
  [THASSILONIAN]: { flag: "sin", prefix: "Runelord Sin", options: [
    { name: "Envy", initial: 2320, spells: [[1671, 1713], [2022, 1513], [1493, 1691], [1506, 2330], [1981, 1620], [1448, 1998], [1479, 1683], [1505, 1635], [1644], [1488]] },
    { name: "Gluttony", initial: 2318, spells: [[1461, 1745], [1548, 1706], [1475, 1996], [2019, 1736], [2024, 2039], [1982, 1676], [1492, 1735], [2327, 1508], [1484], [1596]] },
    { name: "Greed", initial: 2322, spells: [[2008, 1646], [1442, 2005], [1514, 2013], [1619, 2026], [1437, 1667], [1510, 1571], [1502, 1628], [2326, 2006], [1608], [1599]] },
    { name: "Lust", initial: 2321, spells: [[1482, 1598], [1463, 1470], [1974, 1691], [1503, 1516], [1471, 1693], [1601, 1692], [1501, 1614], [2329, 1754], [1730], [2036]] },
    { name: "Pride", initial: 2319, spells: [[1971, 1528], [1500, 1568], [1567, 1577], [1453, 1584], [1604, 1742], [1977, 1570], [1630, 1741], [1595, 1640], [1980], [1621]] },
    { name: "Sloth", initial: 2323, spells: [[1715, 1718], [1675, 1513], [1543, 1698], [1474, 1677], [1990, 1724], [1697, 1716], [1978, 1720], [2328, 1634], [1644], [2018]] },
    { name: "Wrath", initial: 2324, spells: [[1539, 1565], [1536, 1721], [1970, 1533], [1530, 1586], [2001, 1748], [1559, 1750], [1968, 1492], [1508, 1527], [1507], [1521]] }
  ] }
};
var valueOf = (name) => `Compendium.pf2e.classfeatures.Item.${name}`;
function schoolBranchOptions(aon) {
  const school = SCHOOL_BRANCHES[aon ?? ""];
  return school && { flag: school.flag, options: school.options.map((o) => ({ value: valueOf(o.name), name: `${school.prefix}: ${o.name}`, label: o.name })) };
}
var chosenBranch = (aon, choices) => {
  const school = SCHOOL_BRANCHES[aon ?? ""];
  const raw = school && choices[`awarded:${aon}/choice:${school.flag}`];
  return raw && "value" in raw ? school.options.find((o) => valueOf(o.name) === raw.value) : void 0;
};
function withSchoolBranch(entry2, choices) {
  const branch = chosenBranch(entry2.aon?.id, choices);
  if (!branch) return entry2;
  const curriculum = branch.spells.map((own, rank) => ({
    rank,
    spells: [.../* @__PURE__ */ new Set([...entry2.curriculum?.find((c) => c.rank === rank)?.spells ?? [], ...own.map((n) => `spell-${n}`)])]
  }));
  return { ...entry2, curriculum };
}
function schoolBranchFocus(aon, choices) {
  const branch = chosenBranch(aon, choices);
  return branch?.initial ? { id: `spell:spell-${branch.initial}`, from: branch.name } : void 0;
}
var LEGACY_SCHOOL = /^arcane-school-[1-8]$/;
function wizardNotes(chosen, level) {
  const out = [];
  for (const { entry: entry2, ref } of chosen) {
    const aon = entry2.aon?.id ?? "";
    const note = (text) => out.push({ ref, message: `${entry2.name}: ${text}` });
    if (LEGACY_SCHOOL.test(aon)) note(tr(
      "escola legada, sem curr\xEDculo. O truque e o espa\xE7o a mais por rank para magias da escola, a magia a mais no grim\xF3rio e a magia de foco avan\xE7ada n\xE3o entram; anote \xE0 parte ou escolha uma escola do Player Core.",
      "legacy school, without a curriculum. The extra cantrip and slot per rank for school spells, the extra spellbook spell and the advanced focus spell are not included; note them separately or choose a Player Core school."
    ));
    if (aon === "arcane-school-9") note(tr(
      "escola legada. Some em Detalhes o talento de classe a mais (Core Rulebook pg. 210).",
      "legacy school. Add the extra class feat in Details (Core Rulebook pg. 210)."
    ));
    if (/^arcane-thesis-[38]$/.test(aon)) note(tr(
      "nas prepara\xE7\xF5es di\xE1rias, dois espa\xE7os do mesmo rank viram um de at\xE9 dois ranks acima, ou um espa\xE7o vira dois truques. A aba Magias mostra as vagas sem a troca (Player Core pg. 195).",
      "during daily preparations, two slots of the same rank become one of up to two ranks higher, or one slot becomes two cantrips. The Spells tab shows the slots without the trade (Player Core pg. 195)."
    ));
    if (/^arcane-thesis-(5|10)$/.test(aon)) {
      const spells = level >= 16 ? 3 : level >= 8 ? 2 : 1;
      note(tr(
        `o cajado improvisado (um truque e uma magia de 1\xBA rank do grim\xF3rio) n\xE3o entra no Equipamento; anote as duas magias. Cargas: gaste at\xE9 ${spells} ${spells > 1 ? "magias" : "magia"} por dia, com o rank de cada uma (Player Core pg. 195).`,
        `the makeshift staff (one cantrip and one 1st-rank spell from your spellbook) is not in Equipment; note both spells. Charges: expend up to ${spells} ${spells > 1 ? "spells" : "spell"} per day, adding each one's rank (Player Core pg. 195).`
      ));
    }
    if (/^arcane-thesis-[26]$/.test(aon) && level >= 4) note(tr(
      `o talento spellshape de cada dia (at\xE9 o n\xEDvel ${Math.floor(level / 2)}) muda nas prepara\xE7\xF5es e n\xE3o entra na ficha (Player Core pg. 195).`,
      `the daily spellshape feat (up to level ${Math.floor(level / 2)}) changes during preparations and is not on the sheet (Player Core pg. 195).`
    ));
    if (aon === "feat-5055" || aon === "feat-1169") note(tr(
      "as quatro magias dominadas, cada uma de um rank at\xE9 o 9\xBA, t\xEAm espa\xE7o pr\xF3prio, que a aba Magias n\xE3o soma (Player Core pg. 205).",
      "the four mastered spells, each of a different rank up to 9th, have their own slots, which the Spells tab does not add (Player Core pg. 205)."
    ));
    if (aon === "feat-7487") note(tr(
      "o espa\xE7o a mais para uma magia do curr\xEDculo, at\xE9 dois ranks abaixo do mais alto, n\xE3o entra nas vagas (Rival Academies pg. 117).",
      "the extra slot for a curriculum spell, up to two ranks below your highest, is not in the slot count (Rival Academies pg. 117)."
    ));
  }
  return out;
}

// src/modules/character-builder/engine/barbarian.ts
var INSTINCT_KEY = "class-choice:instinct";
var ANIMAL_KEY = "class-choice:feature-animal";
var DRAGON_KEY = "class-choice:feature-dragon";
var ELEMENT_KEY = "class-choice:feature-element";
var GIANT_KEY = "class-choice:feature-giant-resistance";
var TRADITIONS_KEY = "class-choice:feature-superstition-traditions";
var slugOf = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
var valueOf2 = (choices, key) => {
  const raw = choices[key];
  return raw && "value" in raw ? raw.value : void 0;
};
var DAMAGE = {
  acid: tr("\xE1cido", "acid"),
  bludgeoning: tr("contundente", "bludgeoning"),
  cold: tr("frio", "cold"),
  electricity: tr("eletricidade", "electricity"),
  fire: tr("fogo", "fire"),
  force: tr("for\xE7a", "force"),
  mental: tr("mental", "mental"),
  piercing: tr("perfurante", "piercing"),
  poison: tr("veneno", "poison"),
  slashing: tr("cortante", "slashing"),
  sonic: tr("s\xF4nico", "sonic"),
  spirit: tr("esp\xEDrito", "spirit"),
  void: tr("vazio", "void")
};
var TRADITION = { arcane: tr("arcana", "arcane"), divine: tr("divina", "divine"), occult: tr("oculta", "occult"), primal: tr("primal", "primal") };
var cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
var ANIMALS = {
  Ape: [["Fist", "d10", "Bludgeoning", "Grapple"]],
  Bear: [["Jaws", "d10", "Piercing"], ["Claw", "d6", "Slashing", "Agile"]],
  Bull: [["Horn", "d10", "Piercing", "Shove"]],
  Cat: [["Jaws", "d10", "Piercing"], ["Claw", "d6", "Slashing", "Agile"]],
  Deer: [["Antler", "d10", "Piercing", "Grapple"]],
  Frog: [["Jaws", "d10", "Bludgeoning"], ["Tongue", "d6", "Bludgeoning", "Agile"]],
  Shark: [["Jaws", "d10", "Piercing", "Grapple"]],
  Snake: [["Fangs", "d10", "Piercing", "Grapple"]],
  Wolf: [["Jaws", "d10", "Piercing", "Trip"]],
  Ankylosaurus: [["Tail", "d10", "Bludgeoning", "Razing"]],
  Ant: [["Mandibles", "d10", "Piercing", "Grapple"]],
  Bat: [["Fangs", "d10", "Piercing"], ["Wings", "d4", "Piercing", "Parry"]],
  Bird: [["Beak", "d10", "Piercing"], ["Talon", "d6", "Slashing", "Agile"]],
  Brontosaurus: [["Tail", "d10", "Bludgeoning", "Trip"]],
  Crab: [["Big Claw", "d10", "Bludgeoning", "Razing"], ["Claw", "d4", "Slashing", "Parry"]],
  Crocodile: [["Jaws", "d10", "Piercing"], ["Tail", "d6", "Bludgeoning", "Agile"]],
  Orca: [["Jaws", "d8", "Piercing", "Forceful"]],
  Scorpion: [["Stinger", "d6", "Piercing", "Reach, Venomous"], ["Pincer", "d4", "Slashing", "Parry"]],
  Seal: [["Jaws", "d10", "Piercing", "Grapple"]],
  // A teia do Spider não causa dano (Special): fica na dica da opção.
  Spider: [["Fangs", "d8", "Piercing", "Grapple, Venomous"]],
  Tyrannosaurus: [["Jaws", "d8", "Piercing", "Deadly d12"], ["Tail", "d6", "Bludgeoning", "Agile"]],
  Wasp: [["Stinger", "d4", "Piercing", "Backstabber, Deadly d8, Venomous"]]
};
var WEB = tr("; teia (4,5 m) sem dano, \u221210 p\xE9s nos Deslocamentos do alvo por 1 rodada", "; web (15 feet) with no damage, \u201310 feet to the target\u2019s Speeds for 1 round");
var ANIMAL_OPTIONS = Object.entries(ANIMALS).map(([animal, rows]) => ({
  value: slugOf(animal),
  name: `Animal Instinct: ${animal}`,
  label: animal,
  hint: rows.map(([name, die, type, traits]) => `${name} 1${die} ${DAMAGE[type.toLowerCase()]}${traits ? ` (${traits.toLowerCase()})` : ""}`).join("; ") + (animal === "Spider" ? WEB : "")
}));
var STEP = { d4: "d6", d6: "d8", d8: "d10", d10: "d12" };
var CORE_DRAGONS = {
  Adamantine: ["primal", "bludgeoning"],
  Conspirator: ["occult", "poison"],
  Diabolic: ["divine", "fire"],
  Empyreal: ["divine", "spirit"],
  Fortune: ["arcane", "force"],
  Horned: ["primal", "poison"],
  Mirage: ["arcane", "mental"],
  Omen: ["occult", "mental"]
};
var CODEX_DRAGONS = {
  Barrage: ["arcane", "force"],
  Bog: ["primal", "acid"],
  Brine: ["primal", "bludgeoning"],
  Cinder: ["primal", "fire"],
  Cloud: ["primal", "electricity"],
  Coral: ["primal", "bludgeoning"],
  Crystal: ["primal", "piercing"],
  Delight: ["divine", "spirit"],
  Despair: ["occult", "sonic"],
  Executor: ["divine", "sonic"],
  Forest: ["primal", "piercing"],
  Magma: ["primal", "fire"],
  Mocking: ["occult", "bludgeoning"],
  Oath: ["divine", "spirit"],
  Phase: ["arcane", "force"],
  Requiem: ["divine", "spirit"],
  Resurrection: ["divine", "void"],
  Rime: ["primal", "cold"],
  Rune: ["arcane", "fire"],
  Sage: ["occult", "mental"],
  Sea: ["arcane", "bludgeoning"],
  Sky: ["divine", "electricity"],
  Sovereign: ["occult", "mental"],
  Stormcrown: ["primal", "electricity"],
  Time: ["arcane", "force"],
  Umbral: ["occult", "void"],
  Underworld: ["arcane", "fire"],
  Vizier: ["occult", "fire"],
  Vorpal: ["arcane", "void"],
  Wailing: ["arcane", "sonic"],
  Whisper: ["occult", "mental"],
  Wish: ["arcane", "mental"]
};
var LEGACY_DRAGONS = {
  Black: "acid",
  Blue: "electricity",
  Green: "poison",
  Red: "fire",
  White: "cold",
  Brass: "fire",
  Bronze: "electricity",
  Copper: "acid",
  Gold: "fire",
  Silver: "cold"
};
var dragon = (name, tradition, type, note = "") => ({
  value: slugOf(name),
  name: `Dragon Instinct: ${name}`,
  label: name,
  hint: tr(`Tradi\xE7\xE3o ${TRADITION[tradition]}, sopro de ${DAMAGE[type]}.${note}`, `${cap(tradition)} tradition, ${type} dragon breath.${note}`)
});
var DRAGON_OPTIONS = [
  ...Object.entries(CORE_DRAGONS).map(([n, [t, d]]) => dragon(n, t, d)),
  ...Object.entries(CODEX_DRAGONS).map(([n, [t, d]]) => dragon(n, t, d, tr(" Com aval do Mestre (Draconic Codex pg. 206).", " With GM permission (Draconic Codex pg. 206)."))),
  ...Object.entries(LEGACY_DRAGONS).map(([n, d]) => dragon(n, "arcane", d, tr(" Legado (Core Rulebook pg. 86).", " Legacy (Core Rulebook pg. 86).")))
];
var DRAGON_BREATH = Object.fromEntries([
  ...Object.entries({ ...CORE_DRAGONS, ...CODEX_DRAGONS }).map(([n, [, d]]) => [slugOf(n), d]),
  ...Object.entries(LEGACY_DRAGONS).map(([n, d]) => [slugOf(n), d])
]);
var ELEMENTS = {
  Air: ["electricity", "slashing"],
  Earth: ["bludgeoning", "piercing"],
  Fire: ["fire"],
  Metal: ["piercing", "slashing"],
  Water: ["bludgeoning", "cold"],
  Wood: ["bludgeoning", "piercing"]
};
var ELEMENT_OPTIONS = Object.entries(ELEMENTS).flatMap(([element, types]) => types.map((type) => ({
  value: `${slugOf(element)}-${type}`,
  name: `Elemental Instinct: ${element} (${cap(type)})`,
  label: `${element}: ${DAMAGE[type]}`
})));
var EVOLUTION = { air: "cold", earth: "poison", fire: "cold", metal: "electricity", water: "acid", wood: "poison" };
function evolutionOptions(choices) {
  const picked = [valueOf2(choices, ELEMENT_KEY), ...Object.entries(choices).filter(([k]) => k.endsWith(`/choice:${INSTINCT_DETAIL}`)).map(([, c]) => "value" in c ? c.value : void 0)].find((v) => v && ELEMENT_OPTIONS.some((o) => o.value === v));
  const [element, damage] = picked?.split("-") ?? [];
  const types = element ? [...ELEMENTS[cap(element)].filter((t) => t !== damage), EVOLUTION[element]] : [.../* @__PURE__ */ new Set([...Object.values(ELEMENTS).flat(), ...Object.values(EVOLUTION)])];
  return types.map((type) => ({ value: type, name: `Elemental Evolution: ${cap(type)}`, label: DAMAGE[type] }));
}
var GIANT_OPTIONS = ["cold", "electricity", "fire"].map((type) => ({ value: type, name: `Giant Instinct Resistance: ${cap(type)}`, label: cap(DAMAGE[type]) }));
var TRADITION_OPTIONS = [["arcane", "occult"], ["arcane", "primal"], ["divine", "occult"], ["divine", "primal"]].map(([a, b]) => ({
  value: `${a}-${b}`,
  name: `Superstition Instinct Resistance: ${cap(a)} and ${cap(b)}`,
  label: tr(`${cap(TRADITION[a])} e ${TRADITION[b]}`, `${cap(a)} and ${b}`)
}));
var INSTINCT_CHOICES = {
  Animal: { key: ANIMAL_KEY, at: "instinct", label: tr("Animal do instinto", "Instinct animal"), options: ANIMAL_OPTIONS },
  Dragon: { key: DRAGON_KEY, at: "instinct", label: tr("Tipo de drag\xE3o", "Dragon type"), options: DRAGON_OPTIONS },
  Elemental: { key: ELEMENT_KEY, at: "instinct", label: tr("Elemento e tipo de dano", "Element and damage type"), options: ELEMENT_OPTIONS },
  Giant: { key: GIANT_KEY, at: "resistance", label: tr("Raging Resistance: tipo de dano", "Raging Resistance: damage type"), options: GIANT_OPTIONS },
  Superstition: { key: TRADITIONS_KEY, at: "resistance", label: tr("Raging Resistance: tradi\xE7\xF5es", "Raging Resistance: traditions"), options: TRADITION_OPTIONS }
};
var INSTINCT_DETAIL = "instinctDetail";
var dedicationInstinct = (choices, rules) => Object.entries(choices).flatMap(([k, c]) => k.endsWith("/choice:instinct") && "id" in c ? [rules.get(c.id)?.name ?? ""] : "value" in c && k.endsWith("/choice:instinct") ? [rules.get(c.value)?.name ?? ""] : [])[0];
var instinctAbilityOptions = (choices, rules) => {
  const own = INSTINCT_CHOICES[dedicationInstinct(choices, rules) ?? ""];
  return own?.at === "instinct" ? own.options : [];
};
function animalAttacks(animal, specialized) {
  const entry2 = Object.entries(ANIMALS).find(([name]) => slugOf(name) === animal);
  return (entry2?.[1] ?? []).map(([name, die, damageType, traits]) => ({
    // O nome leva o animal: "Jaws" e "Claw" sozinhos são de muitas ancestralidades, e `gear-core.js` lê os traços por ele.
    name: `${name} (${entry2[0]})`,
    die: specialized ? STEP[die] : die,
    damageType,
    traits: [...traits ? traits.split(", ") : [], "Unarmed"]
  }));
}
var RAGE_DAMAGE = {
  // Player Core 2 pp. 74–75.
  "instinct-8": { damage: [2, 5, 12], note: tr("com os ataques do animal", "with your animal attacks") },
  "instinct-9": { damage: [4, 8, 16], note: tr("do tipo do sopro do drag\xE3o", "of your dragon breath type") },
  "instinct-10": { damage: [3, 7, 13], note: "" },
  "instinct-11": { damage: [6, 10, 18], note: tr("com arma de um tamanho maior, desajeitado 1", "with a larger weapon, clumsy 1") },
  "instinct-12": { damage: [3, 7, 13], note: tr("de esp\xEDrito, com ghost touch", "spirit, with ghost touch") },
  "instinct-13": { damage: [3, 7, 13], note: "" },
  // Rage of Elements pg. 54.
  "instinct-7": { damage: [4, 6, 12], note: tr("do tipo do elemento", "of your element type") },
  // War of Immortals pg. 60.
  "instinct-14": { damage: [2, 4, 8], note: tr("mais metade em sangramento persistente", "plus half as persistent bleed") },
  // Pathfinder #202 pp. 70–71.
  "instinct-15": { damage: [6, 10, 18], note: tr("de veneno", "poison") },
  "instinct-16": { damage: [6, 10, 18], note: tr("com \u221210 p\xE9s de Deslocamento", "with \u201310 feet to Speed") }
};
var SEEN_CASTING = [4, 8, 16];
var ROT = [1, 5, 10];
function resisted(id, choices) {
  switch (id) {
    case "instinct-8":
      return tr("perfurante e cortante", "piercing and slashing");
    case "instinct-9": {
      const breath = DRAGON_BREATH[valueOf2(choices, DRAGON_KEY) ?? ""];
      return breath ? tr(`perfurante e ${DAMAGE[breath]}`, `piercing and ${breath}`) : tr("perfurante e o tipo do sopro", "piercing and your dragon breath type");
    }
    case "instinct-10":
      return tr("dano f\xEDsico de armas", "physical weapon damage");
    case "instinct-11": {
      const type = valueOf2(choices, GIANT_KEY);
      return type ? tr(`contundente e ${DAMAGE[type]}`, `bludgeoning and ${type}`) : tr("contundente e o tipo escolhido", "bludgeoning and the chosen type");
    }
    case "instinct-12":
      return tr("vazio e o dano de mortos-vivos", "void and damage from undead");
    case "instinct-13":
      return tr("dano de magias das duas tradi\xE7\xF5es escolhidas", "damage from spells of the two chosen traditions");
    case "instinct-7":
      return tr("dano de criaturas do elemento e de efeitos com o tra\xE7o dele", "damage from creatures of your element and effects with its trait");
    case "instinct-14":
      return tr("cortante, sangramento persistente e o dano da criatura do \xFAltimo Harvest Blood", "slashing, persistent bleed, and damage from the creature of your last Harvest Blood");
    case "instinct-15":
      return tr("veneno e o dano de fungos", "poison and damage from fungus creatures");
    default:
      return tr("perfurante e cortante (e fraqueza a fogo no mesmo valor)", "piercing and slashing (and weakness to fire of the same value)");
  }
}
function rageSummary(instinct, choices, ctx) {
  const row = RAGE_DAMAGE[instinct.aon];
  if (!row) return null;
  const tier = Math.min(2, ctx.specialization);
  const n = row.damage[tier];
  const extra = instinct.aon === "instinct-13" ? tr(` (${SEEN_CASTING[tier]} contra quem voc\xEA viu conjurar na \xFAltima hora)`, ` (${SEEN_CASTING[tier]} against creatures you've witnessed Casting a Spell within the last hour)`) : instinct.aon === "instinct-15" ? tr(` (voc\xEA sofre ${ROT[tier]} no fim de cada turno)`, ` (you take ${ROT[tier]} at the end of each turn)`) : "";
  const resist = ctx.resistance === null ? "" : tr(`; Raging Resistance ${ctx.resistance}: ${resisted(instinct.aon, choices)}`, `; Raging Resistance ${ctx.resistance}: ${resisted(instinct.aon, choices)}`);
  return tr(
    `F\xFAria do instinto ${instinct.name}: +${n} de dano corpo a corpo${row.note && ` ${row.note}`}${extra}, metade com arma \xE1gil${resist}. Some na mesa enquanto estiver em F\xFAria.`,
    `${instinct.name} instinct Rage: +${n} melee damage${row.note && ` ${row.note}`}${extra}, halved with agile weapons${resist}. Add it at the table while raging.`
  );
}
var RETYPES_RAGE = /* @__PURE__ */ new Set(["dragon", "elemental", "spirit", "decay"]);

// src/modules/character-builder/engine/kineticist.ts
var KINETICIST_DEDICATION = "feat-4333";
var ADD_ELEMENT = "feat-4338";
var ELEMENTAL_OVERLAP = "feat-4194";
var VERSATILE_BLASTS = "feat-4185";
var IMPROVED_BLAST = "feat-4337";
var EXPERT_CONTROL = "feat-4339";
var APOTHEOSIS = "feat-4203";
var KINETIC_ELEMENTS = {
  Air: {
    die: "d6",
    types: ["Electricity", "Slashing"],
    range: 60,
    versatile: "Cold",
    resists: ["air", "electricity"],
    skill: "stealth",
    feat: { id: "feat:feat-5145", name: "Experienced Smuggler" },
    critical: tr("empurra o alvo at\xE9 10 p\xE9s", "pushes the target up to 10 feet"),
    speeds: { fly: 80 }
  },
  Earth: {
    die: "d8",
    types: ["Bludgeoning", "Piercing"],
    range: 30,
    versatile: "Poison",
    resists: ["earth", "poison"],
    skill: "athletics",
    feat: { id: "feat:feat-5156", name: "Hefty Hauler" },
    critical: tr("derruba o alvo", "knocks the target prone"),
    land: 20,
    speeds: { burrow: 20 }
  },
  Fire: {
    die: "d6",
    types: ["Fire", "Fire"],
    range: 60,
    versatile: "Cold",
    resists: ["cold", "fire"],
    skill: "intimidation",
    feat: { id: "feat:feat-5162", name: "Intimidating Glare" },
    critical: tr("1d6 de fogo persistente", "1d6 persistent fire damage"),
    land: 50
  },
  Metal: {
    die: "d8",
    types: ["Piercing", "Slashing"],
    range: 30,
    versatile: "Electricity",
    resists: ["electricity", "metal"],
    skill: "crafting",
    feat: { id: "feat:feat-5198", name: "Quick Repair" },
    critical: tr("1d6 de sangramento persistente", "1d6 persistent bleed damage"),
    land: 40,
    speeds: { fly: 20 }
  },
  Water: {
    die: "d8",
    types: ["Bludgeoning", "Cold"],
    range: 30,
    versatile: "Acid",
    resists: ["fire", "water"],
    skill: "athletics",
    feat: { id: "feat:feat-5230", name: "Underwater Marauder" },
    critical: tr("2 de respingo por dado", "2 splash damage per die"),
    land: 20,
    speeds: { swim: 60 }
  },
  Wood: {
    die: "d8",
    types: ["Bludgeoning", "Vitality"],
    range: 30,
    versatile: "Poison",
    resists: ["poison", "wood"],
    skill: "survival",
    feat: { id: "feat:feat-5223", name: "Terrain Expertise" },
    critical: tr("imobiliza o alvo", "immobilizes the target"),
    land: 20,
    speeds: { climb: 30 }
  }
};
var NAMES = Object.keys(KINETIC_ELEMENTS);
var nameOf = (slug) => slug.charAt(0).toUpperCase() + slug.slice(1);
var aonOf = (e) => e.aon?.id ?? "";
function impulseElements(traits) {
  const own = (traits ?? []).map((t) => t.toLowerCase());
  return own.includes("impulse") ? NAMES.map((n) => n.toLowerCase()).filter((n) => own.includes(n)) : [];
}
function impulseFits(traits, elements) {
  const own = elements.map((e) => e.toLowerCase());
  return impulseElements(traits).every((e) => own.includes(e));
}
var kineticChildCap = (aon, slotLevel) => aon === ELEMENTAL_OVERLAP ? slotLevel - 1 : aon === ADD_ELEMENT ? Math.floor(slotLevel / 2) : void 0;
var kineticElements = (taken, level) => [...new Set(taken.filter((t) => t.entry.type === "element" && t.level <= level).sort((a, b) => a.level - b.level).map((t) => t.entry.name))].filter((n) => KINETIC_ELEMENTS[n]);
function kineticChildIssues(taken, level) {
  const bySlot = new Map(taken.map((t) => [t.slot, t]));
  return taken.flatMap((t) => {
    const parent = t.kind === "child" && t.level <= level ? bySlot.get(t.slot.slice(0, t.slot.lastIndexOf("/choice:"))) : void 0;
    if (!parent) return [];
    const from = aonOf(parent.entry);
    const issue = (message) => [{ ref: t.slot, message: `${parent.entry.name}: ${message}` }];
    if (t.entry.type === "element") {
      const first = taken.find((x) => x !== t && x.entry.type === "element" && x.level <= t.level);
      return from === ADD_ELEMENT && first?.entry.name === t.entry.name ? issue(tr(`voc\xEA j\xE1 tem ${t.entry.name}; escolha outro elemento (Rage of Elements pg. 57).`, `you already have ${t.entry.name}; choose another element (Rage of Elements pg. 57).`)) : [];
    }
    const cap2 = kineticChildCap(from, parent.level);
    if (cap2 !== void 0 && (t.entry.level ?? 1) > cap2) {
      return issue(tr(`${t.entry.name} \xE9 de n\xEDvel ${t.entry.level}, acima do limite (${cap2}).`, `${t.entry.name} is level ${t.entry.level}, above the limit (${cap2}).`));
    }
    const wanted = impulseElements(t.entry.traits);
    if (!wanted.length) return [];
    const own = kineticElements(taken, t.level).map((e) => e.toLowerCase());
    if (!own.length) return [];
    if (from === ELEMENTAL_OVERLAP) {
      return wanted.length > 1 && wanted.some((e) => own.includes(e)) ? [] : issue(tr("escolha um impulso composto que inclua o seu elemento (Rage of Elements pg. 22).", "choose a composite impulse that includes your element (Rage of Elements pg. 22)."));
    }
    const added = from === ADD_ELEMENT ? taken.find((x) => x.entry.type === "element" && x.slot.startsWith(`${parent.slot}/`))?.entry.name.toLowerCase() : void 0;
    if (impulseFits(t.entry.traits, own) && (!added || wanted.includes(added))) return [];
    return issue(tr(
      `${t.entry.name} \xE9 impulso de ${wanted.map(nameOf).join(" + ")}, que n\xE3o casa com os seus elementos (Rage of Elements pg. 13).`,
      `${t.entry.name} is a ${wanted.map(nameOf).join(" + ")} impulse, which doesn't match your elements (Rage of Elements pg. 13).`
    ));
  });
}
function skillJunction(value) {
  const m = /^([a-z]+)-skill$/.exec(value ?? "");
  const element = m && nameOf(m[1]);
  const data = element ? KINETIC_ELEMENTS[element] : void 0;
  return data && { element, skill: data.skill, feat: data.feat };
}
function junctionHint(element, kind) {
  const e = KINETIC_ELEMENTS[element];
  if (!e) return void 0;
  if (kind === "critical") return tr(`Acerto cr\xEDtico da rajada: ${e.critical}.`, `Critical hit with the blast: ${e.critical}.`);
  if (kind === "resistance") return tr(`Com a aura ativa, resist\xEAncia igual ao n\xEDvel: ${e.resists.join(", ")}.`, `While your aura is active, resistance equal to your level: ${e.resists.join(", ")}.`);
  if (kind === "skill") return `${nameOf(e.skill)} + ${e.feat.name}`;
  return void 0;
}
var attenuator = (items) => Math.max(0, ...items.filter((i) => /^equipment-2654\b/.test(aonOf(i))).map((i) => /\((greater|major)\)$/i.test(i.name) ? 2 : 1));
function kineticNumbers(ctx) {
  const has2 = (aon) => ctx.taken.filter((t) => t.level <= ctx.level && aonOf(t.entry) === aon).length;
  const rank = ctx.own ? ctx.classRank : has2(EXPERT_CONTROL) ? 2 : 1;
  const dice = ctx.own ? 1 + Math.floor((ctx.level - 1) / 4) : 1 + Math.min(3, has2(IMPROVED_BLAST));
  const base2 = ctx.level + 2 * rank + ctx.mod.con;
  return { rank, dice, item: attenuator(ctx.invested), dc: 10 + base2, attack: base2 + attenuator(ctx.invested), versatile: has2(VERSATILE_BLASTS) > 0, elements: kineticElements(ctx.taken, ctx.level) };
}
var blastTypes = (e, versatile) => [.../* @__PURE__ */ new Set([...e.types, ...versatile ? [e.versatile] : []])];
function blastStrikes(ctx, rankLabel) {
  const n = kineticNumbers(ctx);
  return n.elements.map((element) => {
    const e = KINETIC_ELEMENTS[element];
    const types = blastTypes(e, n.versatile);
    const dice = Math.min(4, n.dice);
    return {
      key: `blast:${element}`,
      name: `Elemental Blast (${element})`,
      category: "impulse",
      die: e.die,
      dice,
      damageType: types[0],
      attack: n.attack,
      damageBonus: 0,
      display: `Elemental Blast (${element}) \xB7 ${types.join("/").toLowerCase()} \xB7 ${tr(`${e.range} p\xE9s`, `${e.range} feet`)}${ctx.mod.con > 0 ? ` \xB7 ${tr(`2 a\xE7\xF5es: +${ctx.mod.con} de dano`, `2 actions: +${ctx.mod.con} damage`)}` : ""}`,
      traits: [element, "Impulse", "Primal"],
      range: e.range,
      potency: n.item,
      striking: dice - 1,
      runes: [],
      attackParts: [{ label: rankLabel, value: ctx.level + 2 * n.rank }, { label: "CON", value: ctx.mod.con }, ...n.item ? [{ label: tr("Item", "Item"), value: n.item }] : []],
      damageParts: [],
      extraDamage: n.dice > 4 ? [`${n.dice - 4}${e.die} ${types[0]}`] : []
    };
  });
}
function kineticNotes(ctx) {
  const n = kineticNumbers(ctx);
  if (!n.elements.length) return [];
  const s = (v) => v < 0 ? `${v}` : `+${v}`;
  const notes = [tr(
    `Elemental Blast (Rage of Elements pg. 16): ataque ${s(n.attack)}, ${n.dice} ${n.dice > 1 ? "dados" : "dado"}. O golpe da lista \xE9 o de 1 a\xE7\xE3o \xE0 dist\xE2ncia; corpo a corpo soma FOR (${s(ctx.mod.str)}) ao dano, e com 2 a\xE7\xF5es, CON (${s(ctx.mod.con)}, status).${ctx.own ? "" : ` CD de classe de Kineticist: ${n.dc} (pg. 57).`}`,
    `Elemental Blast (Rage of Elements pg. 16): attack ${s(n.attack)}, ${n.dice} ${n.dice > 1 ? "dice" : "die"}. The listed strike is the 1-action ranged one; melee adds STR (${s(ctx.mod.str)}) to damage, and 2 actions add CON (${s(ctx.mod.con)}, status).${ctx.own ? "" : ` Kineticist class DC: ${n.dc} (pg. 57).`}`
  )];
  const of = (kind) => ctx.junctions.flatMap((j) => j.endsWith(`-${kind}`) ? [nameOf(j.slice(0, -kind.length - 1))] : []).filter((name) => KINETIC_ELEMENTS[name]);
  const resisted2 = [...new Set(of("resistance").flatMap((name) => KINETIC_ELEMENTS[name].resists))];
  if (resisted2.length) notes.push(tr(
    `Com a aura cin\xE9tica ativa, resist\xEAncia ${ctx.level} a ${resisted2.join(", ")}${ctx.level >= 17 ? ", e imunidade a efeitos com esses tra\xE7os" : ""} (Rage of Elements pg. 13).`,
    `While your kinetic aura is active, resistance ${ctx.level} to ${resisted2.join(", ")}${ctx.level >= 17 ? ", and immunity to effects with those traits" : ""} (Rage of Elements pg. 13).`
  ));
  const skills = [...new Set(of("skill").map((name) => nameOf(KINETIC_ELEMENTS[name].skill)))];
  const bonus = ctx.level >= 17 ? 3 : ctx.level >= 10 ? 2 : 1;
  if (skills.length) notes.push(tr(
    `Com a aura cin\xE9tica ativa, +${bonus} de status em ${skills.join(", ")} (Rage of Elements pg. 13).`,
    `While your kinetic aura is active, +${bonus} status bonus to ${skills.join(", ")} (Rage of Elements pg. 13).`
  ));
  const critical = of("critical").map((name) => `${name}: ${KINETIC_ELEMENTS[name].critical}`);
  if (critical.length) notes.push(tr(`Acerto cr\xEDtico com a rajada: ${critical.join("; ")} (Rage of Elements pg. 14).`, `Critical hit with the blast: ${critical.join("; ")} (Rage of Elements pg. 14).`));
  if (ctx.invested.some((i) => /^equipment-2654\b/.test(aonOf(i)) && /\(major\)$/i.test(i.name))) notes.push(tr(
    "Gate Attenuator (Major): a Constitui\xE7\xE3o que ele aumenta (+1, ou at\xE9 +4) n\xE3o entra nos n\xFAmeros (Rage of Elements pg. 224).",
    "Gate Attenuator (Major): the Constitution it increases (by 1, or to +4) is not in the numbers (Rage of Elements pg. 224)."
  ));
  return notes;
}
function apotheosis(taken, level) {
  if (!taken.some((t) => aonOf(t.entry) === APOTHEOSIS && t.level <= level)) return void 0;
  const [only2, ...rest] = kineticElements(taken, level);
  const e = only2 && !rest.length ? KINETIC_ELEMENTS[only2] : void 0;
  return e && { land: e.land ?? 0, speeds: e.speeds ?? {} };
}
var hasAuraStance = (taken) => taken.some((t) => ["impulse", "stance"].every((x) => t.entry.traits?.some((y) => y.toLowerCase() === x)) && !/^assume earth.s mantle$/i.test(t.entry.name));

// src/modules/character-builder/engine/thaumaturge.ts
var upTo = (steps2, level) => steps2.filter((l) => level >= l).length;
var ESOTERIC_LORE = "lore:esoteric";
var esotericLoreRank = (level) => 1 + upTo([3, 7, 15], level);
var THAUMATURGE_SKILLS = ["arcana", "nature", "occultism", "religion"];
var ADEPT_KEY = "class-choice:feature-implement-adept";
var PARAGON_KEY = "class-choice:feature-implement-paragon";
var INTENSE_IMPLEMENT = "feat:feat-8387";
var IMPLEMENT_INITIATE = "feat:feat-8401";
var MAGICAL_KNOWLEDGE = "feat-8402";
var isImplement = (entry2) => entry2?.type === "implement";
var isShieldImplement = (entry2) => isImplement(entry2) && entry2.name === "Shield";
var REACTIVE = /* @__PURE__ */ new Set(["Amulet", "Bell", "Weapon", "Shield"]);
function dedicationImplement(choices, rules) {
  for (const [key, c] of Object.entries(choices)) {
    const entry2 = key.endsWith("/choice:implement") && "id" in c ? rules.get(c.id) : void 0;
    if (isImplement(entry2)) return entry2;
  }
  return void 0;
}
function laterAdepts(choices, classChoices, rules) {
  const own = classChoices.filter((c) => c.type === "implement").map((c) => ({ level: c.level, name: rules.get(c.chosen)?.name }));
  const picked = choices[ADEPT_KEY];
  const first = picked && "value" in picked ? picked.value : void 0;
  const other = first ? own.filter((c) => c.level < 15 && c.name && c.name.toLowerCase() !== first) : [];
  const third = own.find((c) => c.level === 15)?.name;
  const intense = Object.entries(choices).find(([, c]) => "id" in c && c.id === INTENSE_IMPLEMENT)?.[0];
  return [
    // Com os dois primeiros escolhidos sobra um só; adept fora deles não diz qual é o outro.
    ...other.length === 1 ? [{ source: "Second Adept", name: other[0].name, level: 11 }] : [],
    ...intense && third ? [{ source: "Intense Implement", name: third, level: Number(/-(\d+)/.exec(intense)?.[1] ?? 18) }] : []
  ];
}
var investedLimit = (feats, cha) => feats.has("thaumaturge's investiture") ? 12 + 2 * Math.min(4, Math.max(0, cha - 3)) : feats.has("incredible investiture") ? 12 : 10;
var WAND_DAMAGE = [["cold", tr("Frio", "Cold")], ["electricity", tr("Eletricidade", "Electricity")], ["fire", tr("Fogo", "Fire")]].map(([value, label]) => ({ value, label, name: `Fling Magic: ${value.charAt(0).toUpperCase()}${value.slice(1)}` }));
function thaumaturgePart(text, lower2, ctx) {
  const fail = () => ({ text, result: "fail", reason: tr(`precisa de ${text}`, `needs ${text}`) });
  if (/^(exploit vulnerability )?(mortal weakness|personal antithesis)( or personal antithesis)?$/.test(lower2) && ctx.className) {
    return ctx.has.has("exploit vulnerability") ? { text, result: "ok" } : fail();
  }
  if (lower2 === "an implement that grants a reaction" && ctx.implements) {
    return ctx.implements.some((name) => REACTIVE.has(name)) ? { text, result: "ok" } : ctx.implements.length || ctx.className !== "Thaumaturge" ? fail() : void 0;
  }
  if (/^trained in at least one of arcana, nature, occultism, or religion and expert in at least one other$/.test(lower2)) {
    const ranks = THAUMATURGE_SKILLS.map(ctx.skillRank);
    return ranks.some((r) => r >= 2) && ranks.filter((r) => r >= 1).length >= 2 ? { text, result: "ok" } : fail();
  }
  return void 0;
}
function thaumaturgeNotes({ level, own, initiate, adept, paragon, feats, classDC, speed }) {
  const notes = [];
  const note = (ref, message) => notes.push({ ref, message });
  if (own) note("class", tr(
    "Implement's Empowerment: com um implemento na m\xE3o e a outra s\xF3 com arma de uma m\xE3o, implementos ou esoterica, o Strike com a arma de uma m\xE3o causa +2 de dano por dado da arma. Some em jogo (Dark Archive Remastered pg. 31).",
    "Implement's Empowerment: with an implement in hand and only a one-handed weapon, implements or esoterica in the other, Strikes with the one-handed weapon deal +2 damage per weapon damage die. Add it in play (Dark Archive Remastered pg. 31)."
  ));
  const dedication = feats.find((f) => f.id === "feat-8398");
  if (dedication) note(dedication.slot, tr(
    "Glimpse Vulnerability: uma a\xE7\xE3o, uma vez por rodada, com o implemento na m\xE3o; o alvo ganha fraqueza 2 contra os seus Strikes. Some em jogo (Dark Archive Remastered pg. 49).",
    "Glimpse Vulnerability: one action, once per round, while holding your implement; the target gains weakness 2 against your Strikes. Add it in play (Dark Archive Remastered pg. 49)."
  ));
  if (initiate.includes("Tome")) {
    const ranks = paragon === "Tome" ? tr("lend\xE1rio nas duas", "legendary in both") : adept.includes("Tome") ? level >= 9 ? tr("mestre nas duas", "master in both") : tr("mestre em uma e perito na outra", "master in one and expert in the other") : level >= 5 ? tr("perito nas duas", "expert in both") : level >= 3 ? tr("perito em uma e treinado na outra", "expert in one and trained in the other") : tr("treinado nas duas", "trained in both");
    const bonus = paragon === "Tome" ? 2 : 1;
    note("class", tr(
      `Tome: nos preparativos do dia, escolha duas per\xEDcias e fique ${ranks} at\xE9 o dia seguinte (n\xE3o vale como pr\xE9-requisito); com o tomo na m\xE3o, +${bonus} de circunst\xE2ncia para Recall Knowledge (Dark Archive Remastered pg. 40).`,
      `Tome: during daily preparations, choose two skills and become ${ranks} until the next day (it doesn't count for prerequisites); while holding the tome, +${bonus} circumstance to Recall Knowledge (Dark Archive Remastered pg. 40).`
    ));
  }
  if (initiate.includes("Regalia")) {
    const better = adept.includes("Regalia");
    note("class", tr(
      `Regalia: na m\xE3o, +1 de circunst\xE2ncia em Engano, Diplomacia e Intimida\xE7\xE3o${better ? " (+2 na per\xEDcia em que for mestre)" : ""}; voc\xEA e os aliados a 15 p\xE9s t\xEAm +1 de status nas salvaguardas contra ${better ? "efeitos mentais" : "medo"}${better ? ` e +${2 + upTo([11, 17], level)} de status no dano` : ""} (Dark Archive Remastered pg. 39).`,
      `Regalia: while held, +1 circumstance to Deception, Diplomacy and Intimidation${better ? " (+2 in a skill you are a master of)" : ""}; you and allies within 15 feet gain +1 status to saves against ${better ? "mental effects" : "fear"}${better ? ` and +${2 + upTo([11, 17], level)} status to damage` : ""} (Dark Archive Remastered pg. 39).`
    ));
  }
  if (initiate.includes("Wand")) {
    const dice = 3 + Math.floor((level - 1) / 2);
    const range2 = paragon === "Wand" ? 180 : adept.includes("Wand") ? 120 : 60;
    note("class", tr(
      `Wand: Fling Magic causa ${dice}d4 (${dice}d6 com a carga extra) a at\xE9 ${range2} p\xE9s, Reflexos b\xE1sico contra CD ${classDC} (Dark Archive Remastered pg. 41).`,
      `Wand: Fling Magic deals ${dice}d4 (${dice}d6 when boosted) within ${range2} feet, basic Reflex against DC ${classDC} (Dark Archive Remastered pg. 41).`
    ));
  }
  const slotOf = (id) => feats.find((f) => f.id === id)?.slot;
  const count = (id) => feats.filter((f) => f.id === id).length;
  const scroll = slotOf("feat-8368");
  if (scroll) {
    const top = slotOf("feat-8385") ? 6 + upTo([20], level) : slotOf("feat-8375") ? 3 + upTo([14, 16], level) : 1 + upTo([8], level);
    note(scroll, tr(
      `Scroll Esoterica: por dia, um pergaminho tempor\xE1rio de cada rank, do 1 ao ${top}, com magias comuns de qualquer tradi\xE7\xE3o (Dark Archive Remastered pp. 44\u201347).`,
      `Scroll Esoterica: each day, one temporary scroll of each rank from 1 to ${top}, with common spells of any tradition (Dark Archive Remastered pp. 44\u201347).`
    ));
  }
  const talisman = slotOf("feat-8361");
  if (talisman) {
    const n = 2 + 2 * Math.min(2, count("feat-8371"));
    note(talisman, tr(
      `Talisman Esoterica: por dia, ${n} talism\xE3s tempor\xE1rios de n\xEDvel ${Math.floor(level / 2)} ou menor (Dark Archive Remastered pp. 43 e 45).`,
      `Talisman Esoterica: each day, ${n} temporary talismans of level ${Math.floor(level / 2)} or lower (Dark Archive Remastered pp. 43 and 45).`
    ));
  }
  const ritual = slotOf("feat-8366");
  if (ritual) {
    const n = 2 + upTo([8, 12, 16, 20], level);
    note(ritual, tr(
      `Thaumaturgic Ritualist: voc\xEA aprende ${n} rituais incomuns de rank ${Math.floor(level / 2)} ou menor; marque-os na aba Magias (Dark Archive Remastered pg. 44).`,
      `Thaumaturgic Ritualist: you learn ${n} uncommon rituals of rank ${Math.floor(level / 2)} or lower; mark them on the Spells tab (Dark Archive Remastered pg. 44).`
    ));
  }
  const flight = slotOf("feat-8382");
  if (flight) note(flight, tr(`Implement's Flight: com um implemento na m\xE3o, voo de ${speed} p\xE9s (Dark Archive Remastered pg. 47).`, `Implement's Flight: while holding an implement, fly Speed ${speed} feet (Dark Archive Remastered pg. 47).`));
  return notes;
}

// src/modules/character-builder/engine/runesmith.ts
var upTo2 = (steps2, level) => steps2.filter((l) => level >= l).length;
var RUNESMITH_DEDICATION = "feat:feat-9301";
var RUNIC_EXPERTISE = "feat:feat-9418";
var RUNE = "runesmith-rune";
var RUNE_PREFIX = `class-choice:${RUNE}:`;
var RUNE_FEATS = {
  [RUNESMITH_DEDICATION]: { name: "Runesmith Dedication", count: 2, max: 1 },
  // pg. 90
  "feat:feat-9305": { name: "Expanded Repertoire", count: 2, max: 5 },
  // pg. 90
  "feat:feat-9306": { name: "Greater Expanded Repertoire", count: 2, max: 9 },
  // pg. 90
  "feat:feat-9204": { name: "Expanded Glossary", count: 2, max: 9 },
  // pg. 52
  "feat:feat-9215": { name: "Living Lexicon", count: 1, max: 20 }
  // pg. 53
};
function runeSlots(choices, options, freeArchetype, heritage) {
  const list = options.filter((o) => o.type === RUNE);
  return Object.entries(choices).flatMap(([key, c]) => {
    const feat = "id" in c ? RUNE_FEATS[c.id] : void 0;
    const level = heritage && key.startsWith(`awarded:${heritage.split(":")[1]}/`) ? 1 : Number(/^[a-z-]*feat-(\d+)/.exec(key)?.[1]);
    if (!feat || !level || key.startsWith("archetype-feat-") && !freeArchetype) return [];
    const { name } = feat;
    return Array.from({ length: feat.count }, (_, i) => ({
      key: `${RUNE_PREFIX}${"id" in c ? c.id.split(":")[1] : ""}:${i + 1}`,
      type: RUNE,
      level,
      counted: true,
      label: feat.count > 1 ? tr(`${name}: runa ${i + 1}`, `${name}: rune ${i + 1}`) : tr(`${name}: runa`, `${name}: rune`),
      options: list.filter((o) => (o.level ?? 0) <= feat.max)
    }));
  }).sort((a, b) => a.level - b.level);
}
var DIACRITIC = /, diacritic rune of /i;
var diacriticPrereq = (lower2, has2) => lower2 === "one or more diacritic runes" ? [...has2].some((n) => DIACRITIC.test(n)) : void 0;
var NOT_ON_BODY = new Set([5, 9, 26, 31, 35, 36, 44].map((n) => `${RUNE}-${n}`));
var RUNIC_TATTOO = "feat-9180";
function tattooOptions(choices, rules) {
  const taken = new Set(Object.values(choices).flatMap((c) => "id" in c ? [c.id] : []));
  const known = Object.entries(choices).flatMap(([key, c]) => {
    const feat = key.startsWith(RUNE_PREFIX) ? /^feat-\d+/.exec(key.slice(RUNE_PREFIX.length))?.[0] : void 0;
    return key.startsWith(RUNE_PREFIX) && "id" in c && (!feat || taken.has(`feat:${feat}`)) ? rules.get(c.id) ?? [] : [];
  });
  return known.filter((r, i) => known.indexOf(r) === i && !DIACRITIC.test(r.name) && !NOT_ON_BODY.has(r.aon.id)).map((r) => ({ value: r.aon.id, name: `Runic Tattoo: ${r.name}`, label: r.name }));
}
var optimizationDamage = (tier, striking) => striking > 0 ? (striking + 1) * tier : 0;
var isPropertyRune = (entry2, level) => /^(armor|weapon) property runes?$/i.test(entry2?.item?.subcategory ?? "") && (entry2?.level ?? 0) <= level;
function runesmithNotes({ level, own, int, classRank, abp, feats, formulas }) {
  const notes = [];
  const note = (ref, message, code = "UNSUPPORTED_EFFECT") => notes.push({ code, ref, message });
  const slotOf = (id) => feats.find((f) => f.id === id)?.slot;
  const rank = own ? classRank : slotOf(RUNIC_EXPERTISE) ? 2 : 1;
  const dc = 10 + level + 2 * rank + int;
  const counteract = Math.ceil(level / 2);
  if (own) {
    const etched = 2 + upTo2([5, 9, 13, 17], level);
    note("class", tr(
      `Runas: at\xE9 ${etched} gravadas (etched) ao mesmo tempo, com CD ${dc}; todas t\xEAm o seu n\xEDvel, rank ${counteract} para neutralizar (Impossible Magic pg. 43).`,
      `Runes: up to ${etched} etched at a time, with DC ${dc}; all have your level, counteract rank ${counteract} (Impossible Magic pg. 43).`
    ));
    const wanted = level >= 4 ? Math.floor(level / 2) - 1 : 0;
    const known = formulas.filter((f) => isPropertyRune(f, level)).length;
    if (known < wanted) note("equipment", tr(
      `Runic Crafter: at\xE9 este n\xEDvel voc\xEA aprende ${wanted} f\xF3rmula(s) de runa de propriedade de arma ou armadura, de at\xE9 o seu n\xEDvel; no livro de f\xF3rmulas h\xE1 ${known}. Escolha o que falta em Equipamento; as fundamentais voc\xEA j\xE1 sabe (Impossible Magic pg. 43).`,
      `Runic Crafter: by this level you learn ${wanted} weapon or armor property rune formula(s), of up to your level; your formula book has ${known}. Choose what's missing under Equipment; you already know the fundamental ones (Impossible Magic pg. 43).`
    ), "RUNE_FORMULAS");
    if (abp && level >= 7) note("class", tr(
      "Runic Optimization: o dano extra pede uma runa striking na arma, que a Automatic Bonus Progression tira do jogo; combine com o mestre (Impossible Magic pg. 43).",
      "Runic Optimization: the extra damage needs a striking rune on the weapon, which Automatic Bonus Progression removes; settle it with your GM (Impossible Magic pg. 43)."
    ));
  } else {
    const etched = 1 + upTo2([9, 17], level);
    note(slotOf(RUNESMITH_DEDICATION) ?? "class", tr(
      `Runesmith Dedication: CD de classe de Runesmith ${dc}; ${etched > 1 ? `at\xE9 ${etched} runas gravadas (etched) ao mesmo tempo` : "uma runa gravada (etched) por vez"}. Solitary Invocation (1 a\xE7\xE3o): invoca uma runa sua a at\xE9 30 p\xE9s (Impossible Magic pg. 90).`,
      `Runesmith Dedication: Runesmith class DC ${dc}; ${etched > 1 ? `up to ${etched} etched runes at a time` : "one etched rune at a time"}. Solitary Invocation (1 action): invoke one of your runes within 30 feet (Impossible Magic pg. 90).`
    ));
  }
  const lexicon = slotOf("feat:feat-9215");
  if (lexicon) note(lexicon, tr(
    "Living Lexicon: a cada dia voc\xEA pode trocar uma runa do repert\xF3rio por outra do mesmo n\xEDvel; a ficha mostra as escolhidas aqui (Impossible Magic pg. 53).",
    "Living Lexicon: each day you can swap one rune in your repertoire for another of the same level; the sheet shows the ones chosen here (Impossible Magic pg. 53)."
  ));
  const ammunition = slotOf("feat:feat-9199");
  if (ammunition) note(ammunition, tr(
    `Overloaded Ammunition: por dia, duas muni\xE7\xF5es viram ${level >= 14 ? "greater explosive ammunition" : "explosive ammunition"} com CD ${dc}; elas n\xE3o entram no Equipamento (Impossible Magic pg. 51).`,
    `Overloaded Ammunition: each day, two pieces of ammunition become ${level >= 14 ? "greater explosive ammunition" : "explosive ammunition"} with DC ${dc}; they are not added to Equipment (Impossible Magic pg. 51).`
  ));
  const word = slotOf("feat:feat-9217");
  if (word) note(word, tr(
    "Forge New Word: escolha uma magia de at\xE9 4\xBA rank que se lance com 1 ou 2 a\xE7\xF5es e d\xEA nome \xE0 runa; o Criador n\xE3o a pede, ent\xE3o anote-a (Impossible Magic pg. 53).",
    "Forge New Word: choose a spell of 4th rank or lower that takes 1 or 2 actions to cast and name your rune; the Builder doesn't ask for it, so note it (Impossible Magic pg. 53)."
  ));
  return notes;
}

// src/modules/character-builder/engine/itemPredicate.ts
var itemSlug = (value) => value.normalize("NFKD").replace(new RegExp("\\p{M}", "gu"), "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
function facts(entry2) {
  const w = entry2.item?.weapon;
  const traits = (entry2.traits ?? []).map(itemSlug);
  const range2 = typeof w?.range === "number" ? w.range : 0;
  return {
    level: entry2.level ?? 0,
    type: entry2.type,
    traits,
    rarity: (entry2.rarity ?? "common").toLowerCase(),
    group: w?.group ? itemSlug(w.group) : void 0,
    base: itemSlug(entry2.name),
    damage: w?.damageType ? itemSlug(w.damageType) : void 0,
    hands: String(entry2.item?.hands ?? ""),
    range: range2,
    // Arma ou escudo base não tem runa nem traço mágico; os específicos têm nível ou o traço.
    magical: traits.includes("magical") || !/^base /i.test(entry2.item?.subcategory ?? "base ")
  };
}
function term(f, t) {
  const [, ...parts] = t.split(":");
  const [kind, ...rest] = parts;
  const value = rest.join(":");
  switch (kind) {
    case "category":
      return f.category === void 0 || f.category === value;
    case "id":
      return f.category === void 0;
    case "level":
      return f.level === Number(value);
    case "melee":
      return f.type === "weapon" && !f.range;
    case "ranged":
      return f.range > 0;
    case "magical":
      return f.magical;
    case "trait":
      return f.traits.includes(value);
    case "group":
      return f.group === value;
    case "base":
      return f.base === value;
    case "rarity":
      return f.rarity === value;
    case "type":
      return f.type === value;
    case "damage":
      return rest[0] === "type" && f.damage === rest[1];
    case "usage":
      return rest[0] === "hands" && f.hands === rest[1];
    default:
      return true;
  }
}
function holds(f, p) {
  if (typeof p === "string") return p.startsWith("item:") ? term(f, p) : true;
  if (!p || typeof p !== "object") return true;
  const o = p;
  if ("not" in o) return !holds(f, o.not);
  if (Array.isArray(o.nor)) return !o.nor.some((x) => holds(f, x));
  if (Array.isArray(o.or)) return o.or.some((x) => holds(f, x));
  if (Array.isArray(o.and)) return o.and.every((x) => holds(f, x));
  if (Array.isArray(o.gte) && o.gte[0] === "item:range-increment") return f.range >= Number(o.gte[1]);
  return true;
}
function itemMatches(entry2, filter) {
  if (entry2.type !== filter.itemType) return false;
  const f = facts(entry2);
  return filter.terms.every((p) => holds(f, p));
}
function weaponFits(entry2, definition) {
  if (!Array.isArray(definition) || !definition.length) return false;
  const w = entry2.item?.weapon;
  const f = { ...facts(entry2), category: (w?.category ?? "simple").toLowerCase(), traits: [...entry2.traits ?? [], ...w?.traitsRaw ?? []].map(itemSlug) };
  return definition.every((p) => holds(f, p));
}
var grantInventoryKey = (choiceKey2) => `grant:${choiceKey2.toLowerCase().replace(/[^a-z0-9:_-]+/g, ":")}`.slice(0, 60);

// src/modules/character-builder/engine/inventor.ts
var SUIT_KEY = "class-choice:feature-innovation-suit";
var INNOVATION_WEAPON_KEY = "class-choice:feature-innovation-weapon";
var BOOST_WEAPON_KEY = "class-choice:feature-boost-weapon";
var MANIFOLD = "feat:feat-3066";
var SUIT_ARMOR = {
  power: { name: "Power Suit", bulk: 2, armor: { ac: 5, dexCap: 1, checkPenalty: -2, speedPenalty: -5, strength: 3, category: "Medium", group: "Composite" } },
  subterfuge: { name: "Subterfuge Suit", bulk: 1, armor: { ac: 2, dexCap: 4, checkPenalty: -1, speedPenalty: 0, strength: 0, category: "Medium", group: "Composite" } }
};
var SUIT_ITEM = /^custom:(power|subterfuge)-suit$/;
var SUIT_ROW = grantInventoryKey(SUIT_KEY);
function suitEntry(item, heavy = false) {
  const kind = SUIT_ITEM.exec(item)?.[1];
  if (!kind) return null;
  const base2 = SUIT_ARMOR[kind];
  const plated = heavy && kind === "power";
  return {
    id: item,
    name: base2.name,
    type: "armor",
    level: 0,
    rarity: "common",
    source: { id: "source:source-98", page: 16 },
    aon: { id: "innovation-1", url: "/Innovations.aspx?ID=1" },
    remaster: true,
    ...plated ? { traits: ["Bulwark", "Entrench Melee", "Entrench Ranged"] } : {},
    item: {
      category: "Armor",
      subcategory: "Base Armor",
      bulk: plated ? 3 : base2.bulk,
      armor: plated ? { ...base2.armor, speedPenalty: -10, category: "Heavy", group: "Plate" } : base2.armor
    }
  };
}
var low = (w) => (w.traitsRaw ?? []).map((t) => t.toLowerCase().replace(/\s+/g, " "));
var isRanged = (w) => !!w.range && !low(w).some((t) => /^thrown \d/.test(t));
function innovationWeapons(inventory, rules, meleeOnly = false) {
  return inventory.flatMap((inv) => {
    const entry2 = rules.get(inv.item);
    const w = entry2?.item?.weapon;
    if (!entry2 || !w || !["simple", "martial", "advanced"].includes((w.category ?? "").toLowerCase())) return [];
    if (meleeOnly ? isRanged(w) : (entry2.level ?? 0) > 0) return [];
    return [{ key: inv.key, name: inv.customName ?? entry2.name, entry: entry2 }];
  });
}
function modificationFits(value, only2, host, owned) {
  const needs = MODIFICATION_NEEDS[value];
  if (needs && !needs.some((n) => owned.has(n))) return false;
  if (only2 === "power" || only2 === "subterfuge") return !host.suit || host.suit === only2;
  const w = host.weapon?.item?.weapon;
  if (!w) return true;
  const advanced = /^advanced$/i.test(w.category ?? "");
  if (value === "advanced-design") return advanced;
  if (advanced && WEAPON_INITIAL.has(value)) return false;
  const traits = low(w);
  const has2 = (re) => traits.some((t) => re.test(t));
  const oneHand = /^1\+?$/.test(String(host.weapon?.item?.hands ?? ""));
  switch (only2) {
    case "ranged":
      return isRanged(w);
    case "melee":
      return !isRanged(w);
    case "simple":
      return /^simple$/i.test(w.category ?? "");
    case "thrown":
      return has2(/^thrown/);
    case "light-onehand":
      return oneHand && !isRanged(w) && !has2(/^(agile|attached|free-hand)/);
    case "onehand":
      return oneHand && !has2(/^(two-hand|fatal aim)/) && !owned.has("dynamic-weighting");
    default:
      return true;
  }
}
var WEAPON_INITIAL = /* @__PURE__ */ new Set([
  "blunt-shot",
  "complex-simplicity",
  "dynamic-weighting",
  "entangling-form",
  "hampering-spikes",
  "hefty-composition",
  "modular-head",
  "pacification-tools",
  "razor-prongs",
  "segmented-frame"
]);
var MODIFICATION_NEEDS = {
  "hyper-boosters": ["speed-boosters"],
  "energy-barrier": ["harmonic-oscillator", "metallic-reactance", "phlogistonic-regulator"],
  "incredible-resistance": ["dense-plating", "layered-mesh", "tensile-absorption"],
  "physical-protections": ["dense-plating", "layered-mesh", "tensile-absorption"]
};
var WEAPON_TRAITS = {
  "blunt-shot": ["Concussive", "Ranged Trip"],
  "entangling-form": ["Disarm", "Grapple", "Trip"],
  "hampering-spikes": ["Hampering", "Trip", "Versatile P"],
  "hefty-composition": ["Shove", "Razing", "Versatile B"],
  "modular-head": ["Modular B, P, or S"],
  "pacification-tools": ["Disarm", "Hampering", "Nonlethal"],
  "razor-prongs": ["Tearing", "Trip", "Versatile S"],
  "segmented-frame": ["Modular B, P, or S"],
  "dynamic-weighting": ["Versatile B"],
  "advanced-rangefinder": ["Backstabber"],
  "aerodynamic-construction": ["Sweep", "Versatile S"],
  "inconspicuous-appearance": ["Backstabber", "Versatile P"],
  "integrated-gauntlet": ["Free-Hand"],
  "rope-shot": ["Climbing", "Ranged Trip"],
  "tangle-line": ["Parry", "Ranged Trip", "Tethered"],
  "attack-refiner": ["Backswing", "Forceful"],
  "extensible-weapon": ["Reach"],
  "momentum-enhancer": ["Agile"]
};
var step = (die, by = 1) => `d${Math.min(12, Number(die.replace(/^\d*d/i, "")) + 2 * by)}`;
function tuneWeapon(entry2, mods3) {
  const w = entry2.item.weapon;
  let traits = [...w.traitsRaw ?? []];
  const clash = [];
  const add = (t) => {
    const same2 = traits.some((x) => x.toLowerCase() === t.toLowerCase()) || t === `Versatile ${(w.damageType ?? "").charAt(0).toUpperCase()}`;
    if (!same2) traits.push(t);
    else if (/^versatile/i.test(t)) clash.push(t);
  };
  const thrown = low(w).some((t) => t.startsWith("thrown"));
  for (const m of mods3) {
    for (const t of WEAPON_TRAITS[m] ?? []) add(t);
    if (m === "dynamic-weighting") add(`Two-Hand ${step(w.die ?? "d4")}`);
    if (thrown && (m === "dynamic-weighting" || m === "rope-shot")) add("Tethered");
    if (m === "inconspicuous-appearance" && entry2.item?.bulk === "L") add("Concealable");
    if (m === "deadly-strike") {
      const deadly = traits.find((t) => /^deadly/i.test(t));
      if (deadly) traits = traits.map((t) => t === deadly ? `Deadly ${step(/d\d+/i.exec(t)?.[0] ?? "d4", 2)}` : t);
      else add("Deadly d8");
    }
  }
  let range2 = w.range;
  if (range2 && mods3.includes("advanced-rangefinder")) range2 += 20;
  if (mods3.includes("omnirange-stabilizers")) {
    if (traits.some((t) => /^volley/i.test(t))) traits = traits.filter((t) => !/^volley/i.test(t));
    else if (range2) range2 += Math.max(50, w.range ?? 0);
  }
  const bigger = mods3.includes("complex-simplicity") || mods3.includes("enhanced-damage");
  return { weapon: { ...w, range: range2, traitsRaw: traits, die: bigger ? step(w.die ?? "d4") : w.die }, clash };
}
var BOOST_DAMAGE = { chill: "Cold", ignition: "Fire", jolt: "Electricity", momentum: "Bludgeoning", saws: "Slashing", spike: "Piercing", vitriol: "Acid" };
function manifoldPick(choices) {
  for (const [key, c] of Object.entries(choices)) {
    const parent = /^(.+)\/choice:modification$/.exec(key)?.[1];
    const feat = parent ? choices[parent] : void 0;
    if (feat && "id" in feat && feat.id === MANIFOLD && "value" in c) return c.value.split("Item.").pop().toLowerCase().replace(/[^a-z0-9]+/g, "-");
  }
  return void 0;
}
function suitResistances(mods3, level, body) {
  const half = Math.floor(level / 2);
  const has2 = (m) => mods3.includes(m);
  const best = /* @__PURE__ */ new Map();
  const put = (types, value) => {
    for (const t of types) if (value > (best.get(t) ?? 0)) best.set(t, value);
  };
  const initial = {
    "harmonic-oscillator": [["force", "sonic"], 3],
    "metallic-reactance": [["acid", "electricity"], 3],
    "phlogistonic-regulator": [["cold", "fire"], 0],
    "otherworldly-protection": [[body.voidHealing ? "vitality" : "void", "spirit", ...body.sanctification ? [body.sanctification === "holy" ? "unholy" : "holy"] : []], 3]
  };
  let enhanced = has2("enhanced-resistance");
  for (const m of mods3) {
    if (!initial[m]) continue;
    put(initial[m][0], initial[m][1] + (enhanced ? level : half));
    enhanced = false;
  }
  let incredible = has2("incredible-resistance");
  for (const [m, type] of [["dense-plating", "slashing"], ["layered-mesh", "piercing"], ["tensile-absorption", "bludgeoning"]]) {
    if (!has2(m)) continue;
    put([type], incredible ? level : half);
    incredible = false;
  }
  if (has2("energy-barrier")) put(["acid", "cold", "electricity", "fire", "force", "sonic", "vitality", "void"], 2 + half);
  if (has2("physical-protections")) put(["physical", "bleed"], half);
  if (has2("perfect-fortification")) put(["precision"], 2 + half);
  return [...best].map(([type, value]) => `${type} ${value}`);
}
var suitSpeed = (mods3) => mods3.includes("hyper-boosters") ? 10 : mods3.includes("speed-boosters") ? 5 : 0;
function weaponNote(name, entry2, mods3) {
  const { weapon, clash } = tuneWeapon(entry2, mods3);
  const before = new Set((entry2.item?.weapon?.traitsRaw ?? []).map((t) => t.toLowerCase()));
  const added = (weapon.traitsRaw ?? []).filter((t) => !before.has(t.toLowerCase()));
  return [
    added.length ? tr(
      `${name}: a inova\xE7\xE3o ganha ${added.join(", ")} (Guns & Gears Remastered pp. 17\u201320). A Ficha l\xEA os tra\xE7os da arma base; anote estes.`,
      `${name}: the innovation gains ${added.join(", ")} (Guns & Gears Remastered pp. 17\u201320). The Sheet reads the base weapon's traits; note these.`
    ) : "",
    mods3.includes("complex-simplicity") ? tr("Complex Simplicity d\xE1 ainda dois tra\xE7os \xE0 escolha: versatile B, P ou S, ou razing.", "Complex Simplicity also grants two traits of your choice: versatile B, P or S, or razing.") : "",
    clash.length ? tr(`A arma j\xE1 causa esse dano (${clash.join(", ")}): escolha outro tipo para o Versatile.`, `The weapon already deals that damage (${clash.join(", ")}): choose another type for Versatile.`) : ""
  ].filter(Boolean).join(" ");
}
var gadgetFormulas = (has2, crafting) => has2.has("gadget specialist") ? 3 * Math.max(1, crafting - 1) : 0;
var gadgetsPerDay = (crafting, ubiquitous) => Math.max(2, crafting) + 2 * ubiquitous;
var PERSISTENT_BOOST = "feat:feat-3083";
var UBIQUITOUS = "feat:feat-3068";
var VISUAL_FIDELITY = "feat:feat-3063";
var ARMOR_SPEEDS = { "feat:feat-3056": "swim", "feat:feat-3080": "fly" };
var UNDEAD_DEDICATION = /^(ghost|ghoul|lich|mummy|vampire|zombie) dedication$/i;
function innovationGear({ innovation, featureChoices: featureChoices2, level, choices, manifold, persistent }) {
  const kind = { Armor: "armor", Weapon: "weapon", "Light Mortar": "mortar" }[innovation ?? ""];
  if (!kind) return void 0;
  const now = featureChoices2.filter((f) => f.level <= level && f.chosen);
  const pick2 = (key) => now.find((f) => f.key === key)?.chosen;
  const extra = manifold ? manifoldPick(choices) : void 0;
  const type = BOOST_DAMAGE[pick2("class-choice:feature-offensive-boost") ?? ""];
  return {
    kind,
    mods: [...now.filter((f) => f.key.startsWith("class-choice:feature-modification-")).map((f) => f.chosen), ...extra ? [extra] : []],
    key: kind === "armor" ? pick2(SUIT_KEY) ? SUIT_ROW : void 0 : kind === "weapon" ? pick2(INNOVATION_WEAPON_KEY) : void 0,
    // Persistent Boost (pg. 31): "that foe also takes 1d8 persistent damage of the same damage type".
    boost: type ? [`1d6 ${type}`, ...persistent ? [`1d8 persistent ${type}`] : []] : [],
    boostWeapon: pick2(BOOST_WEAPON_KEY)
  };
}
function innovationNotes({ innovation, suited, row, weapon, has: has2, crafting, ubiquitous, formulas, choices }) {
  const out = [];
  const effect = (ref, message) => out.push({ code: "UNSUPPORTED_EFFECT", ref, message });
  if (innovation?.kind === "armor" && innovation.key && !row) out.push({ code: "ITEM_CHOICE_MISSING", ref: SUIT_KEY, message: tr(
    "O traje da inova\xE7\xE3o n\xE3o est\xE1 no Equipamento; escolha-o de novo na aba Classe para adicion\xE1-lo.",
    "Your innovation suit is not in Equipment; choose it again in the Class tab to add it."
  ) });
  else if (innovation?.kind === "armor" && innovation.key && !suited) effect(SUIT_KEY, tr(
    "O traje da inova\xE7\xE3o n\xE3o \xE9 a armadura vestida: as modifica\xE7\xF5es dele n\xE3o entram nos n\xFAmeros.",
    "Your innovation suit is not the armor you are wearing: its modifications are not in the numbers."
  ));
  if (innovation?.kind === "weapon" && !innovation.key) effect("equipment", tr(
    "Inova\xE7\xE3o de arma: ponha a arma (n\xEDvel 0) no Equipamento e marque-a na aba Classe, para as modifica\xE7\xF5es e o Offensive Boost entrarem no golpe (Guns & Gears Remastered pg. 17).",
    "Weapon innovation: add the weapon (level 0) to Equipment and mark it in the Class tab, so its modifications and Offensive Boost apply to the Strike (Guns & Gears Remastered pg. 17)."
  ));
  if (innovation?.kind === "weapon" && row && weapon?.item?.weapon) {
    const note = weaponNote(row.customName ?? weapon.name, weapon, innovation.mods);
    if (note) effect(INNOVATION_WEAPON_KEY, note);
  }
  const need = gadgetFormulas(has2, crafting);
  if (need) effect("equipment", tr(
    `Gadget Specialist: ${gadgetsPerDay(crafting, ubiquitous)} gadgets tempor\xE1rios por dia. O talento d\xE1 ${need} f\xF3rmulas de gadget, e h\xE1 ${formulas} no livro de f\xF3rmulas (Guns & Gears Remastered pg. 26).`,
    `Gadget Specialist: ${gadgetsPerDay(crafting, ubiquitous)} temporary gadgets per day. The feat grants ${need} gadget formulas, and there are ${formulas} in the formula book (Guns & Gears Remastered pg. 26).`
  ));
  const modulated = Object.entries(choices).flatMap(([key, c]) => /\/choice:boostModulation(First|Second)$/.test(key) && "value" in c ? [c.value] : []);
  const main = innovation?.boost[0]?.split(" ")[1].toLowerCase();
  if (has2.has("boost modulation") && (/* @__PURE__ */ new Set([...modulated, ...main ? [main] : []])).size < modulated.length + (main ? 1 : 0)) out.push({ code: "DUPLICATE_FEAT", ref: "class", message: tr(
    "Boost Modulation: escolha dois impulsos diferentes entre si e do seu Offensive Boost.",
    "Boost Modulation: choose two boosts different from each other and from your Offensive Boost."
  ) });
  return out;
}

// src/modules/character-builder/engine/featureChoices.ts
var valueOf3 = (choices, key) => {
  const raw = choices[key];
  return raw && "value" in raw ? raw.value : void 0;
};
var slugOf2 = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
var BLESSINGS = [
  { value: "armament", name: "Blessed Armament", label: "Blessed Armament", hint: tr(
    "Uma arma ganha o efeito de especializa\xE7\xE3o cr\xEDtica e uma runa: fearsome, ghost touch, returning, shifting ou vitalizing. Arma e runa mudam nas prepara\xE7\xF5es di\xE1rias.",
    "One weapon gains its critical specialization effect and a rune: fearsome, ghost touch, returning, shifting, or vitalizing. You can change both during daily preparations."
  ) },
  { value: "shield", name: "Blessed Shield", label: "Blessed Shield", hint: tr(
    "Nas suas m\xE3os, o escudo tem a runa reinforcing do seu n\xEDvel; se j\xE1 tem, a Dureza sobe 1.",
    "In your hands, a shield has the reinforcing rune for your level; if it already does, its Hardness increases by 1."
  ) },
  { value: "swiftness", name: "Blessed Swiftness", label: "Blessed Swiftness", hint: tr(
    "+5 p\xE9s de Deslocamento (status), ou para a montaria; aliados na aura t\xEAm +2 nas defesas contra rea\xE7\xF5es ao movimento deles.",
    "+5-foot status bonus to Speed, or to your mount; allies in your aura get +2 to defenses against reactions triggered by their movement."
  ) }
];
var RESTRICTION = {
  power: tr("s\xF3 Power Suit", "Power Suit only"),
  subterfuge: tr("s\xF3 Subterfuge Suit", "Subterfuge Suit only"),
  ranged: tr("s\xF3 \xE0 dist\xE2ncia", "ranged only"),
  melee: tr("s\xF3 corpo a corpo", "melee only"),
  simple: tr("s\xF3 arma simples", "simple weapon only"),
  onehand: tr("s\xF3 arma de uma m\xE3o", "one-handed weapon only"),
  "light-onehand": tr("s\xF3 corpo a corpo de uma m\xE3o", "one-handed melee only"),
  thrown: tr("s\xF3 de arremesso", "thrown only")
};
var mods = (...list) => list.map((m) => {
  const [name, only2] = typeof m === "string" ? [m, void 0] : m;
  return { value: slugOf2(name), name, label: only2 ? `${name} (${RESTRICTION[only2]})` : name, ...only2 ? { only: only2 } : {} };
});
var MODIFICATIONS = {
  Armor: {
    initial: mods("Harmonic Oscillator", "Metallic Reactance", ["Muscular Exoskeleton", "power"], "Otherworldly Protection", "Phlogistonic Regulator", "Speed Boosters", ["Subtle Dampeners", "subterfuge"]),
    breakthrough: mods("Antimagic Plating", ["Camouflage Pigmentation", "subterfuge"], "Dense Plating", "Enhanced Resistance", ["Heavy Construction", "power"], "Hyper Boosters", "Layered Mesh", "Tensile Absorption"),
    revolutionary: mods("Automated Impediments", "Energy Barrier", "Incredible Resistance", ["Multisensory Mask", "subterfuge"], ["Perfect Fortification", "power"], "Physical Protections", "Rune Capacity")
  },
  Weapon: {
    initial: mods(
      ["Blunt Shot", "ranged"],
      ["Complex Simplicity", "simple"],
      ["Dynamic Weighting", "light-onehand"],
      ["Entangling Form", "melee"],
      ["Hampering Spikes", "melee"],
      ["Hefty Composition", "melee"],
      "Modular Head",
      ["Pacification Tools", "melee"],
      ["Razor Prongs", "melee"],
      "Segmented Frame",
      "Advanced Design"
    ),
    breakthrough: mods(["Advanced Rangefinder", "ranged"], ["Aerodynamic Construction", "melee"], ["Inconspicuous Appearance", "melee"], ["Integrated Gauntlet", "onehand"], "Manifold Alloy", ["Rope Shot", "ranged"], ["Tangle Line", "thrown"]),
    revolutionary: mods("Attack Refiner", "Deadly Strike", "Enhanced Damage", ["Extensible Weapon", "melee"], "Impossible Alloy", "Momentum Enhancer", ["Omnirange Stabilizers", "ranged"], "Rune Capacity")
  },
  "Light Mortar": {
    initial: mods("Contained Shrapnel", "Enhanced Shrapnel", "Spring-Loaded"),
    breakthrough: mods("Blanching Chamber", "Earthbreaker", "Narrow Blast"),
    revolutionary: mods("Enhanced Damage", "Impossible Alloy", "Precise Blast")
  }
};
var OFFENSIVE_BOOSTS = [
  ["Chill", tr("frio", "cold")],
  ["Ignition", tr("fogo", "fire")],
  ["Jolt", tr("eletricidade", "electricity")],
  ["Momentum", tr("contundente", "bludgeoning")],
  ["Saws", tr("cortante", "slashing")],
  ["Spike", tr("perfurante", "piercing")],
  ["Vitriol", tr("\xE1cido", "acid")]
].map(([name, type]) => ({ value: slugOf2(name), name: `Offensive Boost: ${name}`, label: `${name} (${type})` }));
var innovationOf = (choices, rules) => {
  const raw = choices["class-choice:innovation"];
  return raw && "id" in raw ? rules.get(raw.id) : void 0;
};
var SUITS = [
  { value: "power", name: "Power Suit", label: "Power Suit", hint: tr("CA +5, DES m\xE1x. +1, testes \u22122, \u22125 p\xE9s, For\xE7a +3, Volume 2.", "AC +5, Dex cap +1, check \u22122, \u22125 feet, Strength +3, Bulk 2.") },
  { value: "subterfuge", name: "Subterfuge Suit", label: "Subterfuge Suit", hint: tr("CA +2, DES m\xE1x. +4, testes \u22121, sem penalidade de Deslocamento, Volume 1.", "AC +2, Dex cap +4, check \u22121, no Speed penalty, Bulk 1.") }
];
var hostOf = (choices, rules, inventory) => {
  const kind = innovationOf(choices, rules)?.name;
  const key = valueOf3(choices, INNOVATION_WEAPON_KEY);
  return { suit: kind === "Armor" ? valueOf3(choices, SUIT_KEY) : void 0, weapon: kind === "Weapon" ? innovationWeapons(inventory, rules).find((w) => w.key === key)?.entry : void 0 };
};
var MODIFICATION_KEYS = [["initial", "class-choice:feature-modification-initial"], ["breakthrough", "class-choice:feature-modification-breakthrough"], ["revolutionary", "class-choice:feature-modification-revolutionary"]];
var JUNCTIONS = [
  ["critical", "Critical Blast", tr("Explos\xE3o cr\xEDtica", "Critical blast")],
  ["resistance", "Elemental Resistance", tr("Resist\xEAncia elemental", "Elemental resistance")],
  ["impulse", "Impulse Junction", tr("Jun\xE7\xE3o de impulso", "Impulse junction")],
  ["aura", "Aura Junction", tr("Jun\xE7\xE3o de aura", "Aura junction")],
  ["skill", "Skill Junction", tr("Jun\xE7\xE3o de per\xEDcia", "Skill junction")]
];
var THRESHOLD = /gate's threshold$/i;
var thresholdKey = (level) => `class-choice:feature-threshold-${level}`;
var MERCIES = [
  { value: "body", name: "Mercy of the Body", label: tr("Do corpo (blinded, dazzled, deafened, enfeebled, sickened)", "Of the Body (blinded, dazzled, deafened, enfeebled, sickened)") },
  { value: "grace", name: "Mercy of Grace", label: tr("Da gra\xE7a (clumsy, grabbed, paralyzed)", "Of Grace (clumsy, grabbed, paralyzed)") },
  { value: "mind", name: "Mercy of the Mind", label: tr("Da mente (fleeing, frightened, stupefied)", "Of the Mind (fleeing, frightened, stupefied)") }
];
var MOUNT_TERRAINS = [
  ["aquatic", tr("Aqu\xE1tico", "Aquatic")],
  ["arctic", tr("\xC1rtico", "Arctic")],
  ["desert", tr("Deserto", "Desert")],
  ["forest", tr("Floresta", "Forest")],
  ["mountain", tr("Montanha", "Mountain")],
  ["plains", tr("Plan\xEDcie", "Plains")],
  ["sky", tr("C\xE9u", "Sky")],
  ["swamp", tr("P\xE2ntano", "Swamp")],
  ["underground", tr("Subterr\xE2neo", "Underground")]
].map(([value, label]) => ({ value, label, name: `Acclimated Mount: ${value.charAt(0).toUpperCase()}${value.slice(1)}` }));
var GATE_KEY = "class-choice:feature-gate";
var JUNCTION_KEY = "class-choice:feature-junction-";
var thresholds = (cls) => (cls.class?.features ?? []).filter((f) => THRESHOLD.test(f.name)).map((f) => f.level);
function elementSlots(cls, choices, options) {
  if (cls?.name !== "Kineticist") return [];
  const list = options.filter((o) => o.type === "element");
  const slot = (n, level) => ({
    key: `class-choice:element:${n}`,
    type: "element",
    level,
    counted: true,
    options: list,
    label: level === 1 ? tr("Segundo elemento", "Second element") : tr("Elemento novo", "New element")
  });
  return [
    ...valueOf3(choices, GATE_KEY) === "dual" ? [slot(2, 1)] : [],
    ...thresholds(cls).filter((l) => valueOf3(choices, thresholdKey(l)) === "fork").map((l) => slot(l, l))
  ];
}
function featureChoices({ cls, choices, classChoices, rules, inventory = [] }) {
  if (!cls) return [];
  const out = [];
  const feature = (re) => (cls.class?.features ?? []).find((f) => re.test(f.name));
  const add = (re, key, options, over = {}) => {
    const f = feature(re);
    if (!f || !options.length) return;
    out.push({ key, level: f.level, label: f.name, options, chosen: valueOf3(choices, key), read: { name: f.name, id: f.id }, ...over });
  };
  const without = (options, used) => options.filter((o) => !used.includes(o.value));
  if (cls.name === "Champion") add(/^blessing of the devoted$/i, "class-choice:feature-blessing", BLESSINGS);
  if (cls.name === "Barbarian") {
    const instinct = rules.get(classChoices.find((c) => c.key === INSTINCT_KEY)?.chosen);
    const own = INSTINCT_CHOICES[instinct?.name ?? ""];
    if (own) add(own.at === "instinct" ? /^instinct$/i : /^raging resistance$/i, own.key, own.options, { label: own.label, read: { name: instinct.name, id: instinct.id } });
  }
  if (cls.name === "Druid") add(/^voice of nature$/i, "class-choice:feature-voice-of-nature", [
    { value: "animal", name: "Voice of Nature: Animal Empathy", label: "Animal Empathy", hint: tr("Fala com animais e pode fazer Request.", "You can communicate with animals and Request from them.") },
    { value: "plant", name: "Voice of Nature: Plant Empathy", label: "Plant Empathy", hint: tr("Fala com plantas e pode fazer Request.", "You can communicate with plants and Request from them.") }
  ]);
  if (cls.name === "Necromancer") add(/^fatal method$/i, "class-choice:feature-fatal-method", [
    { value: "puppeteer", name: "Puppeteer", label: "Puppeteer", hint: tr("A\xE7\xE3o Consume Thrall (recupera 1 Ponto de Foco por dia) e um thrall a mais por create thrall.", "Consume Thrall action (regain 1 Focus Point per day) and one extra thrall when you cast create thrall.") },
    { value: "reaper", name: "Reaper", label: "Reaper", hint: tr("Treino em armas marciais e armadura m\xE9dia (especialista no 11\xBA e no 13\xBA) e Strike gr\xE1tis depois de create thrall.", "Trained in martial weapons and medium armor (expert at 11th and 13th) and a free Strike after create thrall.") }
  ]);
  if (cls.name === "Thaumaturge") {
    const implementsNow = classChoices.filter((c) => c.type === "implement" && c.level < 15 && c.chosen).map((c) => rules.get(c.chosen)).filter((e) => !!e).map((e) => ({ value: slugOf2(e.name), name: e.name, label: e.name }));
    add(/^implement adept$/i, ADEPT_KEY, implementsNow, { prefix: "Implement Adept" });
    add(/^implement paragon$/i, PARAGON_KEY, implementsNow, { prefix: "Implement Paragon" });
    const wand = classChoices.find((c) => c.type === "implement" && rules.get(c.chosen)?.name === "Wand");
    if (wand) {
      const read = { name: "Wand", id: wand.chosen };
      const first = "class-choice:feature-wand-damage", second = "class-choice:feature-wand-damage-2";
      out.push({ key: first, level: wand.level, label: tr("Wand: tipo de dano", "Wand: damage type"), options: WAND_DAMAGE, chosen: valueOf3(choices, first), read });
      const adept = valueOf3(choices, ADEPT_KEY) === "wand" ? feature(/^implement adept$/i)?.level : laterAdepts(choices, classChoices, rules).find((a) => a.name === "Wand")?.level;
      if (adept) out.push({
        key: second,
        level: adept,
        label: tr("Wand: segundo tipo de dano", "Wand: second damage type"),
        options: without(WAND_DAMAGE, [valueOf3(choices, first)]),
        chosen: valueOf3(choices, second),
        read
      });
    }
  }
  if (cls.name === "Inventor") {
    const innovation = innovationOf(choices, rules);
    const own = MODIFICATIONS[innovation?.name ?? ""];
    if (own) {
      const read = { name: innovation.name, id: innovation.id };
      const manifold = manifoldPick(choices);
      const host = hostOf(choices, rules, inventory);
      const tier = (at, options) => {
        const others = [...MODIFICATION_KEYS.filter((_, i) => i !== at).map(([, key]) => valueOf3(choices, key)), manifold];
        const owned = new Set(others.filter((v) => !!v));
        const below = [...MODIFICATION_KEYS.slice(0, at).map(([, key]) => valueOf3(choices, key)), ...at ? [manifold] : []];
        return without(options, below).filter((o) => modificationFits(o.value, o.only, host, owned));
      };
      if (innovation.name === "Armor") add(/^innovation$/i, SUIT_KEY, SUITS, { label: tr("Traje da inova\xE7\xE3o", "Innovation suit"), read });
      if (innovation.name === "Weapon") {
        const weapons = innovationWeapons(inventory, rules).map((w) => ({ value: w.key, name: `Innovation: ${w.name}`, label: w.name }));
        add(/^innovation$/i, INNOVATION_WEAPON_KEY, weapons, { label: tr("Arma que \xE9 a inova\xE7\xE3o", "Weapon that is your innovation"), read });
      }
      add(/^innovation$/i, MODIFICATION_KEYS[0][1], tier(0, own.initial), { label: tr("Modifica\xE7\xE3o inicial", "Initial modification"), read });
      add(/^breakthrough innovation$/i, MODIFICATION_KEYS[1][1], tier(1, [...own.breakthrough, ...own.initial]), { label: tr("Modifica\xE7\xE3o de avan\xE7o", "Breakthrough modification"), read });
      add(
        /^revolutionary innovation$/i,
        MODIFICATION_KEYS[2][1],
        tier(2, [...own.revolutionary, ...own.breakthrough, ...own.initial]),
        { label: tr("Modifica\xE7\xE3o revolucion\xE1ria", "Revolutionary modification"), read }
      );
      add(/^offensive boost$/i, "class-choice:feature-offensive-boost", OFFENSIVE_BOOSTS);
      if (innovation.name === "Armor") add(/^offensive boost$/i, BOOST_WEAPON_KEY, innovationWeapons(inventory, rules, true).map((w) => ({ value: w.key, name: `Offensive Boost: ${w.name}`, label: w.name })), { label: tr("Arma com o Offensive Boost", "Weapon with the Offensive Boost") });
    }
  }
  if (cls.name === "Kineticist") {
    add(/^kinetic gate$/i, GATE_KEY, [
      { value: "single", name: "Single Gate", label: tr("Port\xE3o \xFAnico", "Single Gate"), hint: tr("Um elemento, dois talentos de impulso dele e a jun\xE7\xE3o de impulso.", "One element, two of its impulse feats, and its impulse junction.") },
      { value: "dual", name: "Dual Gate", label: tr("Port\xE3o duplo", "Dual Gate"), hint: tr("Dois elementos e um talento de impulso de cada.", "Two elements and one impulse feat for each.") }
    ]);
    const used = [];
    for (const f of (cls.class?.features ?? []).filter((x) => THRESHOLD.test(x.name))) {
      const key = thresholdKey(f.level);
      const read = { name: f.name, id: f.id ?? feature(/^gate's threshold$/i)?.id };
      const chosen = valueOf3(choices, key);
      out.push({ key, level: f.level, label: f.name, chosen, read, options: [
        { value: "expand", name: "Expand the Portal", label: "Expand the Portal", hint: tr("Um talento de impulso e uma jun\xE7\xE3o de um elemento que voc\xEA j\xE1 tem.", "An impulse feat and a gate junction for an element you already have.") },
        { value: "fork", name: "Fork the Path", label: "Fork the Path", hint: tr("Um elemento novo e um talento de impulso dele.", "A new element and one of its impulse feats.") }
      ] });
      if (chosen !== "expand") continue;
      const junction = `${JUNCTION_KEY}${f.level}`;
      const options = elementsAt(classChoices, rules, f.level).flatMap((e) => JUNCTIONS.filter(([id]) => !(id === "impulse" && valueOf3(choices, GATE_KEY) === "single" && e === elementsAt(classChoices, rules, 1)[0])).map(([id, name, label]) => ({ value: `${slugOf2(e)}-${id}`, name: `${name}: ${e}`, label: `${e}: ${label}`, hint: junctionHint(e, id) })));
      if (options.length) out.push({ key: junction, level: f.level, label: tr("Jun\xE7\xE3o do port\xE3o", "Gate junction"), options: without(options, used), chosen: valueOf3(choices, junction), read });
      used.push(valueOf3(choices, junction));
    }
  }
  return out;
}
var elementsAt = (classChoices, rules, level) => classChoices.filter((c) => c.type === "element" && c.level <= level && c.chosen).sort((a, b) => a.level - b.level).flatMap((c) => rules.get(c.chosen)?.name ?? []);
function featureFeatSlots({ cls, choices, classChoices, rules }) {
  if (!cls) return [];
  const evolution = cls.class?.features?.find((f) => /^evolution feat$/i.test(f.name));
  if (evolution) {
    const slot2 = (level, maxLevel, label) => ({ key: `evolution-feat-${level}`, kind: "class", level, maxLevel, label, trait: "evolution" });
    const construct = CONSTRUCT_EIDOLONS.has(classChoices.find((c) => c.type === "eidolon")?.chosen ?? "");
    return [slot2(evolution.level, evolution.level, evolution.name), ...construct ? [slot2(7, 6, "Reconfigured Evolution"), slot2(17, 16, "Ultimate Reconfiguration")] : []];
  }
  if (cls.name === "Barbarian" && rules.get(classChoices.find((c) => c.key === INSTINCT_KEY)?.chosen)?.name === "Fury") {
    return [{ key: "instinct-feat-1", kind: "class", level: 1, maxLevel: 1, trait: "barbarian", label: tr("Talento do instinto Fury", "Fury instinct feat") }];
  }
  if (cls.name !== "Kineticist") return [];
  const slot = (key, level, elements, plain) => ({
    key,
    kind: "class",
    level,
    maxLevel: level,
    trait: "impulse",
    label: tr("Talento de impulso", "Impulse feat"),
    ...elements.length ? { elements: elements.map((e) => e.toLowerCase()) } : {},
    ...plain ? { noComposite: true } : {}
  });
  const [first, second] = elementsAt(classChoices, rules, 1);
  const dual = valueOf3(choices, GATE_KEY) === "dual";
  return [
    slot("impulse-feat-1", 1, first ? [first] : [], true),
    slot("gate-feat-1", 1, dual ? second ? [second] : [] : first ? [first] : [], true),
    ...thresholds(cls).map((l) => {
      const fork = valueOf3(choices, thresholdKey(l)) === "fork";
      const fresh = classChoices.filter((c) => c.type === "element" && c.level === l && c.chosen).flatMap((c) => rules.get(c.chosen)?.name ?? []);
      return slot(`impulse-feat-${l}`, l, fork ? fresh : elementsAt(classChoices, rules, l), fork);
    })
  ];
}
var FEATURE_EFFECTS = {
  "class-choice:feature-fatal-method=reaper": { proficiencies: [
    { target: "martial", rank: 1, level: 1 },
    { target: "medium", rank: 1, level: 1 },
    { target: "martial", rank: 2, level: 11 },
    { target: "medium", rank: 2, level: 13 }
  ] },
  "class-choice:feature-voice-of-nature=animal": { feat: "feat:feat-4709" },
  "class-choice:feature-voice-of-nature=plant": { feat: "feat:feat-4711" }
};
var listed = (prefix, ...list) => list.map(([name, label]) => ({ value: slugOf2(name), name: `${prefix}: ${name}`, label }));
var FAVORED_TERRAINS = listed(
  "Favored Terrain",
  ["Aquatic", tr("Aqu\xE1tico", "Aquatic")],
  ["Arctic", tr("\xC1rtico", "Arctic")],
  ["Desert", tr("Deserto", "Desert")],
  ["Forest", tr("Floresta", "Forest")],
  ["Mountain", tr("Montanha", "Mountain")],
  ["Plains", tr("Plan\xEDcie", "Plains")],
  ["Sky", tr("C\xE9u", "Sky")],
  ["Swamp", tr("P\xE2ntano", "Swamp")],
  ["Underground", tr("Subterr\xE2neo", "Underground")]
);
var FAVORED_PREY = listed("Favored Prey", ["Animals", tr("Animais", "Animals")], ["Beasts", tr("Feras", "Beasts")], ["Dragons", tr("Drag\xF5es", "Dragons")], ["Fungi and Plants", tr("Fungos e plantas", "Fungi and Plants")]);
var INVIGORATIONS = listed(
  "Improved Invigorating Elixir",
  ["Physical", tr("F\xEDsica (cego, surdo, drenado, paralisado, lento)", "Physical (blinded, deafened, drained, paralyzed, slowed)")],
  ["Mental", tr("Mental (confuso, controlado, fugindo, amedrontado, paralisado, lento)", "Mental (confused, controlled, fleeing, frightened, paralyzed, slowed)")]
);
function featOptions(aon, choices, rules, slot = "", inventory = []) {
  const native = (flag, options = []) => ({ flag, options: options.map((o) => ({ ...o, value: `Compendium.pf2e.classfeatures.Item.${o.name}` })) });
  if (aon === "feat-5907") return native("blessing", BLESSINGS.filter((b) => b.value !== valueOf3(choices, "class-choice:feature-blessing")));
  if (aon === "feat-6202") return native("divineAlly", BLESSINGS);
  if (aon === "feat-5223" && slot === "awarded:feat-5223" && Object.entries(choices).some(([key, c]) => key.startsWith(JUNCTION_KEY) && "value" in c && c.value === "wood-skill")) {
    return { flag: "terrain", options: [{ value: "forest", name: "Terrain Expertise: Forest", label: tr("Floresta", "Forest") }] };
  }
  if (aon === "feat-4866") return { flag: "favoredTerrain", options: FAVORED_TERRAINS };
  if (aon === "feat-4874") return { flag: "favoredPrey", options: FAVORED_PREY };
  if (aon === "feat-4353") return { flag: "damage", options: evolutionOptions(choices) };
  if (aon === "feat-6194") return { flag: INSTINCT_DETAIL, options: instinctAbilityOptions(choices, rules) };
  const lessonSpell = lessonSpellOptions(aon, (id) => rules.get(id)?.name);
  if (lessonSpell) return lessonSpell;
  const branch = schoolBranchOptions(aon);
  if (branch) return branch;
  if (aon === "feat-5897") {
    const used = Object.entries(choices).flatMap(([key, c]) => {
      const parent = /^(.+)\/choice:mercy$/.exec(key)?.[1];
      const feat = parent && parent !== slot ? choices[parent] : void 0;
      return feat && "id" in feat && feat.id === "feat:feat-5897" && "value" in c ? [c.value] : [];
    });
    return { flag: "mercy", options: MERCIES.filter((m) => !used.includes(m.value)) };
  }
  if (aon === "feat-5783") {
    const used = Object.entries(choices).flatMap(([key, c]) => key.endsWith("/choice:invigoration") && !key.startsWith(`${slot}/`) && "value" in c ? [c.value] : []);
    return { flag: "invigoration", options: INVIGORATIONS.filter((o) => !used.includes(o.value)) };
  }
  if (aon === IMPLEMENT_INITIATE.slice(5) && dedicationImplement(choices, rules)?.name === "Wand") return { flag: "wandDamage", options: WAND_DAMAGE };
  if (aon === RUNIC_TATTOO) return { flag: "tattoo", options: tattooOptions(choices, rules) };
  if (aon === "feat-7991") return { flag: "terrain", options: MOUNT_TERRAINS };
  if (aon === "feat-3066") {
    const used = MODIFICATION_KEYS.map(([, key]) => valueOf3(choices, key));
    const own = MODIFICATIONS[innovationOf(choices, rules)?.name ?? ""];
    const host = hostOf(choices, rules, inventory);
    return native("modification", own?.initial.filter((m) => !used.includes(m.value) && modificationFits(m.value, m.only, host, /* @__PURE__ */ new Set())));
  }
  if (aon === "feat-3117") {
    const picked = Object.entries(choices).find(([key]) => key.endsWith("/choice:innovation"))?.[1];
    const own = picked && "id" in picked ? MODIFICATIONS[rules.get(picked.id)?.name ?? ""] : void 0;
    return { flag: "modification", options: own?.initial ?? [] };
  }
  return void 0;
}
var DIVINE_ACCESS = "class-choice:divine-access";
var DIVINE_ACCESS_SPELLS = 3;
function divineAccessChoices(deity, level, choices) {
  const spells = [...new Set(deity?.deity?.clericSpells ?? [])];
  if (spells.length <= DIVINE_ACCESS_SPELLS) return [];
  const keys = Array.from({ length: DIVINE_ACCESS_SPELLS }, (_, i) => `class-choice:feature-divine-access-${i + 1}`);
  return keys.map((key, i) => {
    const others = keys.filter((k) => k !== key).map((k) => valueOf3(choices, k));
    return {
      key,
      level,
      label: tr(`Divine Access: magia ${i + 1}`, `Divine Access: spell ${i + 1}`),
      chosen: valueOf3(choices, key),
      read: { name: deity.name, id: deity.id },
      prefix: "Divine Access",
      options: spells.map((name) => ({ value: slugOf2(name), name, label: name })).filter((o) => !others.includes(o.value))
    };
  });
}

// src/modules/character-builder/engine/rulesIndex.ts
function buildRulesIndex(lists, languages) {
  const byId2 = /* @__PURE__ */ new Map();
  const byName = /* @__PURE__ */ new Map();
  for (const list of lists) {
    for (const entry2 of list) {
      if (byId2.has(entry2.id)) continue;
      byId2.set(entry2.id, entry2);
      for (const name of [entry2.name, ...entry2.legacyNames ?? []]) {
        const key = name.toLowerCase();
        byName.set(key, [...byName.get(key) ?? [], entry2]);
      }
    }
  }
  for (const entry2 of [...byId2.values()]) {
    if (!entry2.replaces || !entry2.remaster) continue;
    const legacy = `${entry2.id.split(":")[0]}:${entry2.replaces}`;
    const old = byId2.get(legacy);
    if (!old || !old.remaster && old.type === entry2.type) byId2.set(legacy, entry2);
  }
  return {
    get: (id) => id ? byId2.get(id) : void 0,
    byName: (name, type) => {
      const all = (byName.get(name.toLowerCase()) ?? []).filter((e) => !type || e.type === type);
      return all.find((e) => e.remaster) ?? all[0];
    },
    named: (name) => byName.get(name.toLowerCase()) ?? [],
    languages
  };
}
function grantedFeat(rule, rules, missing) {
  if (rule.key !== "GrantItem" || typeof rule.uuid !== "string") return void 0;
  const id = typeof rule.grantId === "string" ? rule.grantId : void 0;
  const byId2 = id ? rules.get(id) : void 0;
  if (byId2) return byId2;
  const name = /^Compendium\.pf2e\.feats-srd\.Item\.(.+)$/.exec(rule.uuid)?.[1];
  const byName = name ? rules.byName(name, "feat") : void 0;
  if (!byName && id) missing?.add(id);
  return byName;
}
function grantedActionName(rule) {
  if (rule.key !== "GrantItem" || rule.situational || typeof rule.uuid !== "string") return void 0;
  if (rule.predicate && !(Array.isArray(rule.predicate) && rule.predicate.length === 0)) return void 0;
  return /^Compendium\.pf2e\.actionspf2e\.Item\.(.+)$/.exec(rule.uuid)?.[1];
}
var PREREQ_ACTIONS = /* @__PURE__ */ new Set(["spellstrike", "intercept attack"]);

// src/modules/character-builder/engine/animist.ts
var APPARITIONS = {
  "apparition-3": { spells: [1673, 1597, 1581, 1544, 1477, 1571, 1379, 1365, 1369, 2018], vessel: 2137, lores: ["Architecture", "Engineering"] },
  // Crafter in the Vault
  "apparition-4": { spells: [1713, 2015, 1316, 1659, 1624, 1728, 1526, 2006, 1607, 2010], vessel: 2166, lores: ["Farming", "Herbalism"] },
  // Custodian of Groves and Gardens
  "apparition-5": { spells: [1528, 1986, 1493, 1985, 1742, 1570, 1630, 1652, 1644, 1537], vessel: 2138, lores: ["Fortune-Telling", "Genealogy"] },
  // Echo of Lost Moments
  "apparition-6": { spells: [1715, 1566, 1577, 1739, 1587, 2032, 1605, 1634, 1490, 1629], vessel: 2139, lores: ["Fortune-Telling", "Underworld"] },
  // Impostor in Hidden Places
  "apparition-16": { spells: [1598, 1709, 1970, 1563, 1558, 1456, 2020, 1472, 1607, 2018], vessel: 2620, lores: ["Legal", "Scribing"] },
  // Lamentation of Sinister Deals
  "apparition-7": { spells: [1461, 1548, 1436, 1443, 1390, 1750, 1389, 1391, 1444, 1572], vessel: 2140, lores: ["Ocean", "Sailing"] },
  // Lurker in Devouring Dark
  "apparition-8": { spells: [1713, 1463, 1475, 1516, 1693, 1551, 1501, 1595, 1730, 1731], vessel: 2141, lores: ["Art", "Fey"] },
  // Monarch of the Fey Courts
  "apparition-9": { spells: [1639, 1500, 1583, 1564, 1471, 1570, 1741, 1754, 1644, 1747], vessel: 2142, lores: ["Circus", "Fortune-Telling"] },
  // Reveler in Lost Glee
  "apparition-14": { spells: [1321, 1711, 1319, 1753, 1738, 1661, 1605, 1324, 1643, 1759], vessel: 2522, lores: ["Sailing", "Scouting"] },
  // Shepherd of Errant Winds
  "apparition-15": { spells: [2016, 1566, 1691, 1563, 1959, 1676, 1628, 1595, 1734, 1731], vessel: 2521, lores: ["Fortune-Telling", "Mountain"] },
  // Speaker in Sibilance
  "apparition-10": { spells: [1546, 1657, 2041, 1752, 1966, 1609, 1714, 1733, 1608, 1759], vessel: 2143, lores: ["Forest", "Hunting"] },
  // Stalker in Darkened Boughs
  "apparition-11": { spells: [1565, 1337, 1331, 1530, 1748, 1751, 1628, 1746, 1507, 1521], vessel: 2144, lores: ["Mountain", "Volcano"] },
  // Steward of Stone and Fire
  "apparition-12": { spells: [1395, 1561, 1606, 1984, 1562, 1473, 1393, 1385, 1398, 1759], vessel: 2145, lores: ["Mountain", "River"] },
  // Vanguard of Roaring Waters
  "apparition-13": { spells: [1671, 1709, 1514, 1544, 1758, 1578, 1630, 1726, 1459, 2044], vessel: 2146, lores: ["Battlegrounds", "Heraldry"] }
  // Witness to Ancient Battles
};
var apparitionData = (entry2) => APPARITIONS[entry2?.aon?.id ?? entry2?.id.split(":")[1] ?? ""];
var APPARITION_FEAT_SPELLS = {
  "feat-7124": [{ spell: 1554, rank: 1 }, { spell: 1552, rank: 1 }],
  "feat-7129": [{ spell: 1440, rank: 2 }],
  "feat-7138": [{ spell: 1437, rank: 4 }],
  "feat-7148": [{ spell: 1608, rank: 8 }]
};
var APPARITION_CASTER = "class:apparition";
var apparitionSpellId = (id) => `spell:spell-${id}`;
var TRUE_CHANNEL = "feat-7153";
var CIRCLE_OF_SPIRITS = "feat:feat-7121";
var LORE_FEATS = {
  "feat-7131": ["Battlegrounds", "Volcano"],
  "feat-7132": ["Heraldry", "Underworld"],
  "feat-7134": ["Mountain"],
  "feat-7142": ["Hunting", "Underworld"],
  "feat-7146": ["Forest", "Herbalism"],
  "feat-7147": ["Circus", "Fey"],
  "feat-7148": ["Forest", "Ocean"]
};
var APPARITION_LORE = /^an apparition that grants (\w+)(?: or (\w+))? lore$/;
var apparitionRequirement = (aonId) => {
  const lores = LORE_FEATS[aonId ?? ""];
  return lores && `an apparition that grants ${lores.filter(Boolean).join(" or ")} Lore`;
};
function attunedLores(state, entry2) {
  return Object.entries(state.choices).flatMap(([key, v]) => key.startsWith("class-choice:apparition:") && "id" in v ? apparitionData(entry2(v.id))?.lores.map((l) => l.toLowerCase()) ?? [] : []);
}
var PRACTICES = ["liturgist", "medium", "seer", "shaman"];
var ANIMIST_STANCES = ["channeler's stance", "forest's heart", "jester's gambol", "spiritual spellshape stance"];
function animistPrereq(lower2, lores, has2) {
  const cap2 = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  const wanted = APPARITION_LORE.exec(lower2)?.slice(1).filter(Boolean);
  if (wanted) {
    const names = wanted.map(cap2).join("/");
    return { ok: lores?.length ? wanted.some((w) => lores.includes(w)) : null, reason: tr(`precisa de uma apari\xE7\xE3o que d\xEA o Saber ${names}`, `needs an apparition that grants ${names} Lore`) };
  }
  const practice = /^(liturgist|medium|seer|shaman) practice$/.exec(lower2)?.[1];
  if (practice) return { ok: has2.has(practice) || (PRACTICES.some((p) => has2.has(p)) ? false : null), reason: tr(`precisa da pr\xE1tica ${cap2(practice)}`, `needs the ${cap2(practice)} practice`) };
  if (lower2 === "at least one animist stance") return { ok: ANIMIST_STANCES.some((s) => has2.has(s)), reason: tr("precisa conhecer uma postura de Animist", "needs a known animist stance") };
  return void 0;
}
var PRIMARY_APPARITION = "animist-primary";
var SECOND_PRIMARY_APPARITION = "animist-primary-second";
function primaryApparitions(state, attuned, dual) {
  const first = state.choices[PRIMARY_APPARITION];
  const primary = (first && "id" in first ? attuned.find((e) => e.id === first.id) : void 0) ?? attuned[0];
  const second = state.choices[SECOND_PRIMARY_APPARITION];
  const secondary = dual && second && "id" in second ? attuned.find((e) => e.id !== primary?.id && e.id === second.id) : void 0;
  return [primary, secondary].filter((entry2) => !!entry2);
}

// src/modules/character-builder/engine/companionSources.ts
var bareName = (name) => name.replace(/\s*\([^)]*\)\s*$/, "").trim().toLowerCase();
var line = (mature, incredible, specialized) => [
  { stage: "mature", feat: mature[0], level: mature[1] },
  { stage: "incredible", feat: incredible[0], level: incredible[1] },
  ...specialized ? [{ stage: "specialized", feat: specialized[0], level: specialized[1] }] : []
];
var DRUID = line(["Mature Animal Companion (Druid)", 4], ["Incredible Companion (Druid)", 8], ["Specialized Companion (Druid)", 14]);
var RANGER = line(["Mature Animal Companion (Ranger)", 6], ["Incredible Companion (Ranger)", 10], ["Specialized Companion (Ranger)", 16]);
var BEASTMASTER = line(["Mature Beastmaster Companion", 4], ["Incredible Beastmaster Companion", 8], ["Specialized Beastmaster Companion", 14]);
var ANIMAL = {
  "animal companion": { steps: DRUID },
  "spirit companion": { steps: [...DRUID.slice(0, 2), { stage: "specialized", feat: "Specialized Spirit Companion", level: 14 }] },
  "demon-hunting companion": { steps: RANGER },
  // o Wylderheart usa os talentos do Ranger
  "beastmaster dedication": { steps: BEASTMASTER, extra: true },
  "undead master dedication": { steps: BEASTMASTER, extra: true },
  "additional companion": { steps: BEASTMASTER, extra: true },
  "cavalier dedication": { steps: line(["Impressive Mount", 4], ["Incredible Mount", 8], ["Specialized Mount", 14]) },
  "unicorn rider dedication": { steps: line(["Impressive Unicorn", 4], ["Incredible Mount", 8], ["Specialized Mount", 14]) },
  "faithful steed": { steps: line(["Loyal Warhorse", 6], ["Imposing Destrier", 10], ["Auspicious Mount", 16]) },
  "steed ally": { steps: line(["Loyal Warhorse", 6], ["Imposing Destrier", 10], ["Auspicious Mount", 16]) },
  "commander's companion": { steps: line(["Battle-Tested Companion", 6], ["Battle-Hardened Companion", 10], ["Peerless Mascot Companion", 16]) },
  "animal trainer dedication": { steps: line(["Mature Trained Companion", 6], ["Splendid Companion", 12], ["Specialized Companion", 18]) },
  "mammoth lord dedication": { steps: line(["Mature Megafauna Companion", 6], ["Incredible Megafauna Companion", 8], ["Specialized Megafauna Companion", 14]), extra: true },
  "drake rider dedication": { steps: line(["Mature Dragon Companion", 4], ["Incredible Dragon Companion", 8]) },
  "apocalypse rider dedication": { steps: [], starts: ["mature", "incredible"] }
};
var animalLine = (origin, className) => {
  const name = bareName(origin);
  return name === "animal companion" && className === "Ranger" ? { steps: RANGER } : ANIMAL[name];
};
var MAX_ANIMALS = 4;
var FOR_ALL = new Set(BEASTMASTER.map((s) => bareName(s.feat)));
var advancesAll = (feat) => FOR_ALL.has(bareName(feat));
var STAGE_FEATS = {
  mature: /^(?:mature (?:animal companion|beastmaster companion|companion|undead companion|trained companion|megafauna companion|dragon companion)|impressive (?:mount|unicorn)|loyal warhorse|battle-tested companion)$/,
  incredible: /^(?:incredible (?:animal companion|beastmaster companion|companion|undead companion|mount|megafauna companion|dragon companion)|nimble companion|savage companion|splendid companion|imposing destrier|battle-hardened companion)$/,
  specialized: /^(?:specialized (?:animal companion|beastmaster companion|companion|undead companion|mount|megafauna companion|spirit companion)|auspicious mount|peerless mascot companion)$/
};
var stageOf = (feat) => Object.keys(STAGE_FEATS).find((s) => STAGE_FEATS[s].test(bareName(feat)));
var FREE_ANIMAL_LEVELS = { mature: 4, incredible: 8, specialized: 14 };
var FAMILIAR = {
  "familiar": {},
  "witch dedication": {},
  "improved familiar attunement": {},
  "marine ally": {},
  "mask familiar": {},
  "animal accomplice": {},
  "rat familiar": {},
  "hyena familiar": {},
  "corgi mount": {},
  "bonded companion": {},
  "bug friends": {},
  "crocodile's twin": {},
  "wortwitch": { freeOne: ["Plant", "Fungus"] },
  "elemental familiar (kineticist)": {},
  "spirit familiar (animist)": {},
  // Player Core pg. 127: "your choice of either the plant or fungus familiar ability; this doesn't count against your usual limit".
  "leshy familiar": { freeOne: ["Plant", "Fungus"] },
  // Player Core 2 pg. 63: construct permanente, fora do limite.
  "alchemical familiar": { always: ["Construct"] },
  "familiar master dedication": { enhances: true },
  "emissary familiar": { enhances: true, extra: 2, note: tr("Uma das habilidades tem de ser Synchronize Spirit.", "One of the abilities must be Synchronize Spirit.") },
  "draconic familiar": { base: 4, note: tr("Uma das habilidades tem de ser Dragon.", "One of the abilities must be Dragon.") },
  "star orb": { note: tr("Innate Surge est\xE1 sempre entre as habilidades e conta no limite.", "Innate Surge is always one of the abilities and counts toward the limit.") },
  "glyph familiar": { base: 1, always: ["Construct", "Flier", "Tough"] },
  "undead familiar": { base: 1, note: tr("N\xE3o pode ter habilidade que troque o tra\xE7o da criatura (Construct, Dragon\u2026).", "It can\u2019t have an ability that changes the creature\u2019s trait (Construct, Dragon\u2026).") }
};
var familiarSource = (origin) => FAMILIAR[origin.trim().toLowerCase()] ?? (/^(?:elemental|spirit) familiar\b/i.test(origin.trim()) ? void 0 : FAMILIAR[bareName(origin)]);
var FAMILIAR_BASE = {
  "enhanced familiar": 4,
  "familiar sage dedication": 4,
  "adaptive mask familiar": 4,
  "enhanced psychopomp familiar": 4,
  "basic witchcraft": 3,
  "incredible familiar": 6,
  "enhanced glyph familiar": 2,
  "enhanced undead familiar": 3
};
function familiarBase(origins, feats) {
  const sources = origins.flatMap((o) => familiarSource(o) ?? []);
  const start = sources.length ? Math.max(...sources.map((s) => s.base ?? 2)) : 2;
  const enhanced = sources.length > 1 && sources.some((s) => s.enhances) ? 4 : 0;
  const extra = sources.reduce((n, s) => n + (s.extra ?? 0), 0) + (feats.some((f) => bareName(f) === "reincarnated companion") ? 2 : 0);
  return Math.max(start, enhanced, ...feats.map((f) => FAMILIAR_BASE[bareName(f)] ?? 0)) + extra;
}
var ABILITY_NEEDS = {
  "construct": { abilities: ["Tough"] },
  "elemental": { abilities: ["Resistance"] },
  "kinspeech": { abilities: ["Speech"], level: 6 },
  "major resistance": { abilities: ["Resistance"], level: 8 },
  "master's form": { abilities: ["Manual Dexterity", "Speech"] },
  // i18n-ok: nome de habilidade da AON
  "toolbearer": { abilities: ["Manual Dexterity"] },
  "item delivery": { abilities: ["Manual Dexterity"] },
  "lab assistant": { abilities: ["Manual Dexterity"] }
  // i18n-ok: nome de habilidade da AON
};
var TRAIT_ABILITIES = /* @__PURE__ */ new Set(["construct", "dragon", "elemental", "fungus", "plant"]);

// src/modules/character-builder/engine/familiarRules.gen.ts
var SPECIFIC_REQUIRED = {
  "familiar-specific-1": 6,
  "familiar-specific-2": 8,
  "familiar-specific-3": 4,
  "familiar-specific-4": 3,
  "familiar-specific-5": 6,
  "familiar-specific-6": 4,
  "familiar-specific-7": 1,
  "familiar-specific-8": 7,
  "familiar-specific-9": 3,
  "familiar-specific-10": 3,
  "familiar-specific-11": 5,
  "familiar-specific-12": 5,
  "familiar-specific-17": 5,
  "familiar-specific-18": 4,
  "familiar-specific-19": 8,
  "familiar-specific-20": 3,
  "familiar-specific-21": 6,
  "familiar-specific-22": 4,
  "familiar-specific-23": 3,
  "familiar-specific-24": 3,
  "familiar-specific-25": 3,
  "familiar-specific-26": 3,
  "familiar-specific-27": 5,
  "familiar-specific-28": 5,
  "familiar-specific-30": 3,
  "familiar-specific-31": 3,
  "familiar-specific-32": 3,
  "familiar-specific-34": 3,
  "familiar-specific-35": 5,
  "familiar-specific-36": 6,
  "familiar-specific-37": 7,
  "familiar-specific-38": 5,
  "familiar-specific-39": 1,
  "familiar-specific-40": 4,
  "familiar-specific-46": 6,
  "familiar-specific-47": 6,
  "familiar-specific-48": 8,
  "familiar-specific-49": 6,
  "familiar-specific-50": 6,
  "familiar-specific-52": 6,
  "familiar-specific-53": 4,
  "familiar-specific-54": 4,
  "familiar-specific-55": 4,
  "familiar-specific-56": 3,
  "familiar-specific-57": 4,
  "familiar-specific-58": 2,
  "familiar-specific-59": 6,
  "familiar-specific-60": 3,
  "familiar-specific-61": 4,
  "familiar-specific-62": 5
};
var SPECIFIC_ONLY = /* @__PURE__ */ new Set(["familiar-ability-19", "familiar-ability-20", "familiar-ability-21", "familiar-ability-22", "familiar-ability-23", "familiar-ability-24", "familiar-ability-41", "familiar-ability-42", "familiar-ability-43", "familiar-ability-44", "familiar-ability-45", "familiar-ability-46", "familiar-ability-47", "familiar-ability-48", "familiar-ability-49", "familiar-ability-50", "familiar-ability-53", "familiar-ability-54", "familiar-ability-55", "familiar-ability-56", "familiar-ability-57", "familiar-ability-58", "familiar-ability-59", "familiar-ability-60", "familiar-ability-73", "familiar-ability-74", "familiar-ability-75", "familiar-ability-76", "familiar-ability-77", "familiar-ability-78", "familiar-ability-79", "familiar-ability-80", "familiar-ability-81", "familiar-ability-82", "familiar-ability-83", "familiar-ability-84", "familiar-ability-85", "familiar-ability-86", "familiar-ability-87", "familiar-ability-88", "familiar-ability-89", "familiar-ability-91", "familiar-ability-92", "familiar-ability-96", "familiar-ability-97", "familiar-ability-98", "familiar-ability-99", "familiar-ability-100", "familiar-ability-101", "familiar-ability-102", "familiar-ability-103", "familiar-ability-104", "familiar-ability-105", "familiar-ability-106", "familiar-ability-107", "familiar-ability-154", "familiar-ability-155", "familiar-ability-156", "familiar-ability-157", "familiar-ability-158", "familiar-ability-159", "familiar-ability-160", "familiar-ability-161", "familiar-ability-162", "familiar-ability-163", "familiar-ability-164", "familiar-ability-165", "familiar-ability-166", "familiar-ability-170", "familiar-ability-171", "familiar-ability-172", "familiar-ability-173", "familiar-ability-174", "familiar-ability-175", "familiar-ability-176", "familiar-ability-177", "familiar-ability-178", "familiar-ability-179", "familiar-ability-180", "familiar-ability-181", "familiar-ability-184", "familiar-ability-185", "familiar-ability-186", "familiar-ability-187", "familiar-ability-188", "familiar-ability-190", "familiar-ability-191", "familiar-ability-192", "familiar-ability-193", "familiar-ability-194", "familiar-ability-195", "familiar-ability-196"]);

// src/modules/character-builder/engine/companions.ts
var companionLabels = {
  animal: tr("Companheiro animal", "Animal companion"),
  familiar: tr("Familiar", "Familiar"),
  eidolon: tr("Eidolon", "Eidolon"),
  construct: tr("Companheiro construto", "Construct companion"),
  other: tr("Outro companheiro", "Other companion")
};
var companionKey = (kind, n = 1) => `companion:${kind}${n > 1 ? `:${n}` : ""}`;
var newRequirement = (kind, n = 1, type) => ({
  key: companionKey(kind, n),
  kind,
  origins: [],
  abilities: 0,
  granted: null,
  optional: false,
  mature: false,
  incredible: false,
  specializations: 0,
  steps: [],
  always: [],
  freeOne: [],
  relief: 0,
  notes: [],
  ...type ? { type } : {}
});
var orderGrants = {
  animal: ["animal", "Animal Companion"],
  leaf: ["familiar", "Leshy Familiar"],
  // Variantes de Leaf (Severed at the Root pg. 72).
  cultivation: ["familiar", "Leshy Familiar"],
  spore: ["familiar", "Leshy Familiar"]
};
function animalRequirements(origins, sources, className) {
  const out = [];
  const lineOf = (o) => animalLine(o.name, className);
  for (const origin of [...origins.filter((o) => !lineOf(o).extra), ...origins.filter((o) => lineOf(o).extra)]) {
    const extra = !!lineOf(origin).extra;
    if (out.length && (!extra || out.length >= MAX_ANIMALS)) {
      out[0].origins.push(origin);
      continue;
    }
    const r = newRequirement("animal", out.length + 1);
    r.origins.push(origin);
    r.optional = extra && out.length > 0;
    out.push(r);
  }
  const advances = sources.flatMap((s) => {
    const stage = stageOf(s.name);
    return stage ? [{ ...s, stage }] : [];
  });
  const extraSpecialization = sources.filter((s) => bareName(s.name) === "reincarnated companion").length;
  for (const r of out) {
    const steps2 = r.origins.map(lineOf).find((l) => l.steps.length)?.steps ?? [];
    const mine = advances.filter((a) => out.length === 1 || advancesAll(a.name) || r.origins.some((o) => lineOf(o).steps.some((s) => bareName(s.feat) === bareName(a.name))) || r === out[0] && !out.some((x) => x.origins.some((o) => lineOf(o).steps.some((s) => bareName(s.feat) === bareName(a.name)))));
    const has2 = (stage) => mine.some((a) => a.stage === stage) || r.origins.some((o) => lineOf(o).starts?.includes(stage));
    r.mature = has2("mature");
    r.incredible = r.mature && has2("incredible");
    r.specializations = Math.min(3, (r.incredible ? mine.filter((a) => a.stage === "specialized").length : 0) + extraSpecialization);
    r.steps = steps2.map((s) => {
      const by = mine.find((a) => a.stage === s.stage);
      return { ...s, ...by ? { feat: by.name, level: by.level } : {}, done: s.stage === "mature" ? r.mature : s.stage === "incredible" ? r.incredible : r.specializations > 0 };
    });
  }
  return out;
}
var isAdvance = (e) => e?.type === "animal-companion-advanced" && !/^mature/i.test(e.name);
var same = (list, name) => !!name && list.some((x) => x.toLowerCase() === name.toLowerCase());
function familiarLimit(r, c) {
  const daily = r?.abilities ?? 2;
  if (!c.type) return { limit: Math.max(0, daily - (r?.granted?.count ?? 0)), short: 0 };
  const required = Math.max(0, (SPECIFIC_REQUIRED[c.type.split(":")[1]] ?? daily) - (r?.relief ?? 0));
  return { limit: Math.max(0, daily - required), required, short: Math.max(0, required - daily) };
}
function countedAbilities(r, c, get) {
  let free = !!r?.freeOne.length;
  return [...new Map(Object.entries(c.choices).flatMap(([key, v]) => {
    const entry2 = "id" in v ? get(v.id) : void 0;
    if (entry2?.type !== "familiar-ability" || SPECIFIC_ONLY.has(entry2.aon?.id ?? "") || same(r?.always ?? [], entry2.name)) return [];
    if (free && same(r.freeOne, entry2.name)) {
      free = false;
      return [];
    }
    return [[entry2.id, { key, entry: entry2 }]];
  })).values()];
}
function animalLimits(r, level) {
  return r ? { mature: r.mature, incredible: r.incredible, specializations: r.specializations } : { mature: level >= FREE_ANIMAL_LEVELS.mature, incredible: level >= FREE_ANIMAL_LEVELS.incredible, specializations: level >= FREE_ANIMAL_LEVELS.specialized ? 1 : 0 };
}
function compileCompanions(state, cls, taken, classChoices, rules, pending, warnings) {
  const special = /* @__PURE__ */ new Map();
  const animals = [], familiars = [];
  const add = (list, origin) => {
    if (/^additional companion$/i.test(origin.name) ? !list.some((o) => o.ref === origin.ref) : !list.some((o) => o.ref === origin.ref || o.name.toLowerCase() === origin.name.toLowerCase())) list.push(origin);
    else {
      const known = list.find((o) => o.name.toLowerCase() === origin.name.toLowerCase());
      if (known && origin.ref.startsWith("class-choice:")) known.ref = origin.ref;
    }
  };
  const grant = (kind, origin, type) => {
    if (kind === "animal") return add(animals, origin);
    if (kind === "familiar") return add(familiars, origin);
    const current = special.get(kind) ?? newRequirement(kind, 1, type);
    if (type) current.type = type;
    add(current.origins, origin);
    special.set(kind, current);
  };
  const sources = [
    ...(cls?.class?.features ?? []).filter((f) => f.level <= state.level).map((f) => ({ name: f.name, level: f.level, ref: "class" })),
    // Talento com pré-requisito em falta já tem o aviso dele e concede assim mesmo, como o resto do motor.
    ...taken.filter((f) => !f.limited).map((f) => ({ name: f.entry.name, level: f.level, ref: f.slot }))
  ];
  for (const source of sources) {
    if (animalLine(source.name, cls?.name)) grant("animal", source);
    if (familiarSource(source.name)) grant("familiar", source);
    if (/^prototype companion$/i.test(source.name)) grant("construct", source);
  }
  let patron;
  for (const slot of classChoices) {
    if (slot.level > state.level || !slot.chosen) continue;
    const type = rules.get(slot.chosen);
    if (slot.type === "arcane-thesis" && type?.name === "Improved Familiar Attunement") {
      const origin = { name: type.name, level: slot.level, ref: slot.key };
      grant("familiar", origin);
      sources.push(origin);
    }
    if (slot.type === "patron") patron = type?.name;
    const order = slot.type === "druidic-order" ? orderGrants[(type?.name ?? "").toLowerCase()] : void 0;
    if (order) grant(order[0], { name: order[1], level: slot.level, ref: slot.key });
    if (slot.type === "eidolon") grant("eidolon", { name: type?.name ?? companionLabels.eidolon, level: slot.level, ref: slot.key }, slot.chosen);
    if (slot.type === "innovation" && /^construct( innovation)?$/i.test(type?.name ?? "")) {
      grant("construct", { name: type.name, level: slot.level, ref: slot.key }, slot.chosen);
    }
  }
  const bonded = dedicationEidolon(taken);
  if (bonded && bonded.level <= state.level && !special.has("eidolon")) grant("eidolon", { name: bonded.entry.name, level: bonded.level, ref: bonded.slot }, bonded.entry.id);
  const byRanger = cls?.name !== "Druid" && sources.some((s) => /^ranger dedication$/i.test(s.name)) && !sources.some((s) => /^druid dedication$/i.test(s.name));
  const requirements = [...animalRequirements(animals, sources, byRanger ? "Ranger" : cls?.name)];
  if (familiars.length) {
    const r = newRequirement("familiar");
    r.origins = familiars;
    const witch = cls?.name === "Witch" && familiars.some((o) => o.ref === "class");
    const attunement = familiars.some((o) => /^improved familiar attunement$/i.test(o.name));
    const milestones = Math.min(3, Math.floor(state.level / 6));
    const extra = witch ? (cls?.remaster === false ? 1 : 2) + milestones : attunement ? 1 + milestones : 0;
    r.abilities = familiarBase(familiars.map((o) => o.name), sources.map((s) => s.name)) + extra;
    r.granted = witch && cls?.remaster !== false ? { count: 1, label: patron ?? tr("a escolher", "to be chosen") } : null;
    r.optional = !witch && !attunement && !familiars.some((o) => o.ref === "class" || o.ref.startsWith("class-choice:"));
    if ((witch || attunement) && milestones < 3) r.nextLevel = (milestones + 1) * 6;
    const from = familiars.flatMap((o) => familiarSource(o.name) ?? []);
    r.always = [...new Set(from.flatMap((f) => f.always ?? []))];
    r.freeOne = [...new Set(from.flatMap((f) => f.freeOne ?? []))];
    r.notes = from.flatMap((f) => f.note ?? []);
    if (classChoices.some((s) => s.type === "druidic-order" && s.chosen && rules.get(s.chosen)?.name === "Spore")) {
      r.freeOne = ["Fungus"];
      r.notes.push(tr("Pela ordem Spore, o familiar \xE9 um leshy de fungo.", "The Spore order makes your familiar a fungus leshy."));
    }
    if (sources.some((s) => /^leshy familiar secrets$/i.test(s.name))) r.notes.push(tr(
      "Leshy Familiar Secrets: por dia, mais uma entre Grasping Tendrils, Purify Air e Verdant Burst, fora do limite (Player Core pg. 130). Anote a do dia.",
      "Leshy Familiar Secrets: each day, one more from Grasping Tendrils, Purify Air, and Verdant Burst, outside the limit (Player Core pg. 130). Note the one for the day."
    ));
    r.relief = sources.some((s) => bareName(s.name) === "improved familiar") ? 2 : 0;
    requirements.push(r);
  }
  requirements.push(...special.values());
  const active = state.companions.filter((c) => !c.key.startsWith("companion:"));
  const issue = (key, message) => warnings.push({ code: "COMPANION_CONFIGURATION", level: "warn", ref: key, message });
  for (const c of state.companions.filter((choice) => choice.key.startsWith("companion:"))) {
    if (!requirements.some((r) => r.key === c.key && r.kind === c.kind)) {
      issue(c.key, tr(
        "A origem deste companheiro foi removida. A configura\xE7\xE3o est\xE1 guardada e seus efeitos est\xE3o suspensos.",
        "This companion\u2019s source was removed. Its configuration is saved and its effects are suspended."
      ));
    }
  }
  for (const r of requirements) {
    const bound = state.companions.find((c2) => c2.key === r.key && c2.kind === r.kind);
    const old = active.find((c2) => c2.kind === r.kind);
    const c = bound ?? old;
    if (old && !bound) active.splice(active.indexOf(old), 1);
    const level = Math.min(...r.origins.map((o) => o.level));
    const need = (label, missing = 1) => {
      if (!r.optional) pending.push({ key: r.key, label, level, missing });
    };
    if (!c || r.kind === "animal" && !c.type) {
      need(companionLabels[r.kind]);
      continue;
    }
    const selected = Object.entries(c.choices).filter(([, value]) => "id" in value);
    const take = (type, limit) => [...new Map(selected.filter(([, v]) => "id" in v && rules.get(v.id)?.type === type).map((pair) => ["id" in pair[1] ? pair[1].id : "", pair])).values()].slice(0, limit);
    let choices = c.choices;
    if (r.kind === "familiar") {
      const { limit, required, short } = familiarLimit(r, c);
      const counted = countedAbilities(r, c, (id) => rules.get(id));
      const kept = c.type ? counted : counted.slice(0, limit);
      const free = r.freeOne.length > 0 && !selected.some(([, v]) => "id" in v && same(r.freeOne, rules.get(v.id)?.name));
      if (!c.type && free) need(r.freeOne.join(tr(" ou ", " or ")));
      if (!c.type && kept.length < limit) need(tr("Habilidades do familiar", "Familiar abilities"), limit - kept.length);
      if (short) issue(r.key, tr(
        `${rules.get(c.type)?.name ?? c.name} exige ${required} habilidades por dia; este familiar tem ${r.abilities}.`,
        `${rules.get(c.type)?.name ?? c.name} requires ${required} abilities per day; this familiar has ${r.abilities}.`
      ));
      else if (c.type && counted.length > limit) issue(r.key, tr(
        `${rules.get(c.type)?.name ?? c.name} j\xE1 ocupa ${required} das ${r.abilities} habilidades: cabem mais ${limit}, e h\xE1 ${counted.length}.`,
        `${rules.get(c.type)?.name ?? c.name} already uses ${required} of ${r.abilities} abilities: ${limit} more fit, and there are ${counted.length}.`
      ));
      const over = new Set(counted.slice(kept.length).map((x) => x.key));
      const always = r.always.flatMap((name) => {
        const e = rules.byName(name, "familiar-ability");
        return e ? [[`always-${name.toLowerCase()}`, { id: e.id }]] : [];
      });
      const seen = new Set(always.map(([, v]) => v.id));
      choices = Object.fromEntries([...always, ...Object.entries(c.choices).filter(([key, v]) => {
        if (!("id" in v)) return !!c.type;
        const type = rules.get(v.id)?.type;
        if (over.has(key) || seen.has(v.id) || !c.type && type !== "familiar-ability") return false;
        seen.add(v.id);
        return true;
      })]);
      if (!c.type) familiarNeeds(Object.values(choices).flatMap((v) => "id" in v ? rules.get(v.id)?.name ?? [] : []), state.level, (message) => issue(r.key, message));
    } else if (r.kind === "animal") {
      const incredible = r.incredible ? take("animal-companion-advanced", selected.length).find(([, v]) => "id" in v && isAdvance(rules.get(v.id))) : void 0;
      const specializations = take("animal-companion-specialization", r.specializations);
      const missing = Number(r.incredible && !incredible) + r.specializations - specializations.length;
      if (missing > 0) need(tr("Avan\xE7os do companheiro animal", "Animal companion advancements"), missing);
      choices = {
        ...Object.fromEntries([...incredible ? [incredible] : [], ...specializations]),
        ...r.mature ? { mature: { value: "true" } } : {},
        ...c.choices.barding && "value" in c.choices.barding ? { barding: c.choices.barding } : {}
      };
    }
    const duplicate = (v) => "id" in v && Object.values(choices).some((x) => "id" in x && x.id === v.id);
    if (selected.some(([key, v]) => !(key in choices) && !duplicate(v) && !("id" in v && r.mature && /^mature/i.test(rules.get(v.id)?.name ?? "")))) issue(r.key, tr(
      "Escolhas excedentes ou sem concess\xE3o ficam guardadas para revis\xE3o.",
      "Choices over the limit or without a grant stay saved for review."
    ));
    active.push({ ...c, type: r.type ?? c.type, choices });
  }
  for (const c of active) {
    if ((c.kind === "animal" || c.kind === "familiar") && !c.key.startsWith("companion:") && !requirements.some((r) => r.kind === c.kind)) {
      warnings.push({ code: "COMPANION_NO_SOURCE", level: "info", ref: c.key, message: tr(
        `${c.name}: nenhuma classe, talento ou arqu\xE9tipo concede este companheiro. Confirme com o mestre.`,
        `${c.name}: no class, feat, or archetype grants this companion. Confirm with your GM.`
      ) });
      const picks = Object.values(c.choices).flatMap((v) => "id" in v ? rules.get(v.id) ?? [] : []);
      const limits = animalLimits(void 0, state.level);
      const over = c.kind === "familiar" ? countedAbilities(void 0, c, (id) => rules.get(id)).length > familiarLimit(void 0, c).limit : picks.filter(isAdvance).length > Number(limits.incredible) || picks.filter((e) => e.type === "animal-companion-specialization").length > limits.specializations;
      if (over) issue(c.key, tr(`${c.name}: h\xE1 escolhas al\xE9m do que a regra d\xE1 neste n\xEDvel.`, `${c.name}: there are more choices than the rules give at this level.`));
    }
  }
  return { companions: active, companionRequirements: requirements };
}
function familiarNeeds(names, level, issue) {
  for (const name of names) {
    const need = ABILITY_NEEDS[name.toLowerCase()];
    const missing = need?.abilities?.filter((a) => !same(names, a)) ?? [];
    if (missing.length) issue(tr(`${name} exige tamb\xE9m a habilidade ${missing.join(" e ")}.`, `${name} also requires the ${missing.join(" and ")} ability.`));
    if (need?.level && level < need.level) issue(tr(`${name} exige o n\xEDvel ${need.level}.`, `${name} requires level ${need.level}.`));
  }
  const traits = names.filter((n) => TRAIT_ABILITIES.has(n.toLowerCase()));
  if (traits.length > 1) issue(tr(`S\xF3 uma habilidade pode trocar o tra\xE7o do familiar: ${traits.join(", ")}.`, `Only one ability can change the familiar\u2019s trait: ${traits.join(", ")}.`));
}
function companionValues(option, choice) {
  const saved = choice && "value" in choice ? [choice.value] : choice && "boosts" in choice ? choice.boosts : choice && "skills" in choice ? choice.skills : option.defaultValue ? [option.defaultValue] : [];
  return [...new Set(saved)].filter((value) => option.values.some((entry2) => entry2.value === value));
}

// src/modules/character-builder/engine/companionText.ts
var portuguese = /* @__PURE__ */ new Map();
function canonicalCompanionText(pt, en) {
  if (pt !== en) portuguese.set(en, pt);
  return en;
}
var portugueseCompanionText = (en) => portuguese.get(en) ?? en;
function localizeCompanion(result) {
  const block = result.block;
  if (block) {
    const texts = [...block.features, ...block.strikes.map((s) => s.name), ...block.senses ?? []];
    block.pt = Object.fromEntries(texts.filter((s) => portuguese.has(s)).map((s) => [s, portuguese.get(s)]));
  }
  const label = (s) => tr(portuguese.get(s) ?? s, s);
  for (const option of result.options) {
    if (option.key === "invest-weapon") continue;
    option.label = label(option.label);
    option.values = option.values.map((v) => ({ ...v, label: label(v.label) }));
  }
  result.notes = result.notes?.map(label);
}

// src/modules/character-builder/engine/construct.ts
function constructStage(sources) {
  const has2 = (pattern) => sources.some((name) => pattern.test(name));
  if (!has2(/^advanced (construct )?companion$/i)) return "prototype";
  if (!has2(/^incredible (construct )?companion$/i)) return "advanced";
  return has2(/^paragon (construct )?companion$/i) ? "paragon" : "incredible";
}
var entry = (value, label) => ({ value, label });
var mods2 = {
  initial: [
    entry("mobility", canonicalCompanionText("Mobilidade acelerada", "Accelerated Mobility")),
    entry("amphibious", canonicalCompanionText("Constru\xE7\xE3o anf\xEDbia", "Amphibious Construction")),
    entry("increased-size", canonicalCompanionText("Tamanho aumentado", "Increased Size")),
    entry("dexterity", canonicalCompanionText("Destreza manual", "Manual Dexterity")),
    entry("launcher", canonicalCompanionText("Lan\xE7ador de proj\xE9teis", "Projectile Launcher")),
    entry("sensory", canonicalCompanionText("Conjunto sensorial", "Sensory Array")),
    entry("wonder", canonicalCompanionText("Engrenagens maravilhosas", "Wonder Gears"))
  ],
  breakthrough: [
    entry("weaponry", canonicalCompanionText("Armamento avan\xE7ado", "Advanced Weaponry")),
    entry("antimagic", canonicalCompanionText("Constru\xE7\xE3o antimagia", "Antimagic Construction")),
    entry("climbing", canonicalCompanionText("Membros escaladores", "Climbing Limbs")),
    entry("durable", canonicalCompanionText("Constru\xE7\xE3o dur\xE1vel", "Durable Construction")),
    entry("marvelous", canonicalCompanionText("Engrenagens extraordin\xE1rias", "Marvelous Gears")),
    entry("turret", canonicalCompanionText("Configura\xE7\xE3o de torre", "Turret Configuration"))
  ],
  revolutionary: [
    entry("flight", canonicalCompanionText("Chassi de voo", "Flight Chassis")),
    entry("miracle", canonicalCompanionText("Engrenagens milagrosas", "Miracle Gears")),
    entry("resistant", canonicalCompanionText("Revestimento resistente", "Resistant Coating")),
    entry("runic", canonicalCompanionText("Pedra-chave r\xFAnica", "Runic Keystone")),
    entry("wall", canonicalCompanionText("Configura\xE7\xE3o de muralha", "Wall Configuration"))
  ]
};
var modLabels = {
  initial: canonicalCompanionText("Modifica\xE7\xE3o inicial", "Initial modification"),
  manifold: canonicalCompanionText("Modifica\xE7\xE3o inicial adicional", "Additional initial modification"),
  breakthrough: canonicalCompanionText("Modifica\xE7\xE3o de avan\xE7o", "Breakthrough modification"),
  revolutionary: canonicalCompanionText("Modifica\xE7\xE3o revolucion\xE1ria", "Revolutionary modification")
};
var mentalSkills = [
  entry("Arcana", canonicalCompanionText("Arcanismo", "Arcana")),
  entry("Crafting", canonicalCompanionText("Manufatura", "Crafting")),
  entry("Deception", canonicalCompanionText("Dissimula\xE7\xE3o", "Deception")),
  entry("Diplomacy", canonicalCompanionText("Diplomacia", "Diplomacy")),
  entry("Intimidation", canonicalCompanionText("Intimida\xE7\xE3o", "Intimidation")),
  entry("Occultism", canonicalCompanionText("Ocultismo", "Occultism")),
  entry("Performance", canonicalCompanionText("Performance", "Performance")),
  entry("Society", canonicalCompanionText("Sociedade", "Society"))
];
var weaponMods = [
  entry("blunt", canonicalCompanionText("Tiro contundente", "Blunt Shot")),
  entry("entangling", canonicalCompanionText("Forma enredante", "Entangling Form")),
  entry("hampering", canonicalCompanionText("Espinhos limitantes", "Hampering Spikes")),
  entry("hefty", canonicalCompanionText("Composi\xE7\xE3o pesada", "Hefty Composition")),
  entry("modular", canonicalCompanionText("Cabe\xE7a modular", "Modular Head")),
  entry("pacification", canonicalCompanionText("Ferramentas de pacifica\xE7\xE3o", "Pacification Tools")),
  entry("razor", canonicalCompanionText("Pontas cortantes", "Razor Prongs")),
  entry("segmented", canonicalCompanionText("Estrutura segmentada", "Segmented Frame"))
];
function computeConstruct(level, stage, choice, modificationTiers = [], offensiveBoost = false) {
  const options = [];
  const notes = [];
  const selected = /* @__PURE__ */ new Set();
  const features = [];
  const read = (key) => {
    const saved = choice.choices[key];
    return saved && "value" in saved ? saved.value : void 0;
  };
  const pick2 = (key, label, values) => {
    options.push({ key, label, values, required: true });
    return values.find(({ value }) => value === read(key))?.value;
  };
  const advanced = stage !== "prototype";
  const incredible = stage === "incredible" || stage === "paragon";
  const paragon = stage === "paragon";
  for (const tier of ["initial", "manifold", "breakthrough", "revolutionary"]) {
    if (!modificationTiers.includes(tier)) continue;
    const available = (mod) => {
      if (mod === "marvelous") return selected.has("wonder");
      if (mod === "turret") return selected.has("launcher");
      if (mod === "miracle") return selected.has("marvelous");
      return true;
    };
    const offered = [
      ...mods2.initial,
      ...tier === "initial" || tier === "manifold" ? [] : mods2.breakthrough,
      ...tier === "revolutionary" ? mods2.revolutionary : []
    ];
    const values = offered.filter(({ value: value2 }) => available(value2) && !selected.has(value2));
    const key = "construct-" + tier;
    const saved = read(key);
    if (saved && !available(saved)) notes.push(canonicalCompanionText(
      "Uma modifica\xE7\xE3o guardada tem um pr\xE9-requisito pendente.",
      "A saved modification has an unmet prerequisite."
    ));
    const value = pick2(key, modLabels[tier], values);
    if (value) {
      selected.add(value);
      features.push(values.find((mod) => mod.value === value).label);
    }
  }
  const has2 = (value) => selected.has(value);
  const sizes = [entry("small", canonicalCompanionText("Pequeno", "Small")), entry("medium", canonicalCompanionText("M\xE9dio", "Medium"))];
  if (advanced) sizes.push(entry("large", canonicalCompanionText("Grande", "Large")));
  const size = has2("increased-size") ? "large" : pick2("construct-size", canonicalCompanionText("Tamanho", "Size"), sizes);
  const damage = [
    entry("bludgeoning", canonicalCompanionText("Contundente", "Bludgeoning")),
    entry("piercing", canonicalCompanionText("Perfurante", "Piercing")),
    entry("slashing", canonicalCompanionText("Cortante", "Slashing"))
  ];
  const boostTypes = [
    entry("cold", canonicalCompanionText("Frio", "Cold")),
    entry("fire", canonicalCompanionText("Fogo", "Fire")),
    entry("electricity", canonicalCompanionText("Eletricidade", "Electricity")),
    ...damage,
    entry("acid", canonicalCompanionText("\xC1cido", "Acid"))
  ];
  const boost = offensiveBoost && pick2("construct-offensive-boost", canonicalCompanionText("Impulso ofensivo", "Offensive Boost"), boostTypes);
  const agile = pick2("construct-agile-damage", canonicalCompanionText("Dano do golpe \xE1gil", "Agile Strike damage"), damage.slice(1));
  const ranged = has2("launcher") ? pick2("construct-launcher-damage", canonicalCompanionText("Dano do lan\xE7ador", "Launcher damage"), damage.slice(0, 2)) : void 0;
  const increase = Number(advanced) + 2 * Number(incredible) + Number(paragon);
  const str = 3 + increase;
  const dex = 3 + increase;
  const con = 2 + increase;
  const wis = 1 + increase;
  const int = has2("miracle") ? -2 : -4;
  const rank = (degree) => level + degree * 2;
  const defense = rank(paragon ? 2 : 1);
  const saves = rank(paragon ? 3 : advanced ? 2 : 1);
  const physicalSkill = rank(paragon ? 3 : incredible ? 2 : 1);
  const skills = { Acrobatics: physicalSkill + dex, Athletics: physicalSkill + str };
  if (advanced || has2("wonder")) {
    const degree = 1 + Number(advanced && has2("wonder")) + Number(has2("marvelous")) + Number(has2("marvelous") && modificationTiers.includes("revolutionary"));
    skills.Intimidation = rank(degree);
    skills.Stealth = rank(degree) + dex;
    skills.Survival = rank(degree) + wis;
  }
  if (has2("miracle")) {
    const label = canonicalCompanionText("Per\xEDcia lend\xE1ria", "Legendary skill");
    const first = pick2("construct-miracle-skill-1", label, mentalSkills);
    const second = pick2("construct-miracle-skill-2", label, mentalSkills.filter(({ value }) => value !== first));
    for (const skill of [first, second]) {
      if (skill) skills[skill] = rank(4) + (["Deception", "Diplomacy", "Intimidation", "Performance"].includes(skill) ? 0 : int);
    }
    features.push(canonicalCompanionText(
      "Pode usar a\xE7\xF5es que exigem maior Intelig\xEAncia e aprende um idioma conhecido pelo inventor.",
      "Can use actions that require greater Intelligence and learns a language known by the inventor."
    ));
  }
  const speeds = { land: has2("mobility") ? 40 : 25 };
  if (has2("amphibious")) speeds.swim = 25;
  if (has2("climbing")) speeds.climb = Math.floor(speeds.land / 2);
  if (has2("flight")) speeds.fly = 25;
  const numDice = paragon ? 3 : advanced ? 2 : 1;
  const extra = paragon ? 4 : incredible ? 2 : 0;
  const attackType = (type) => damage.find(({ value }) => value === type)?.label ?? "";
  const strike = (name, die, bonus, attribute, type, traits) => ({
    name,
    attack: defense + attribute,
    damage: (`${numDice}d${die}+${bonus + extra} ${attackType(type)}` + (boost ? ` + 1d6 ${boostTypes.find(({ value }) => value === boost)?.label}` : "")).trim(),
    traits: [...traits, ...incredible ? ["magical"] : []]
  });
  const strikeTypes = [
    entry("heavy", canonicalCompanionText("Golpe contundente", "Bludgeoning Strike")),
    entry("agile", canonicalCompanionText("Golpe \xE1gil", "Agile Strike")),
    entry("launcher", canonicalCompanionText("Lan\xE7ador de proj\xE9teis", "Projectile Launcher"))
  ];
  const strikes = [
    strike(strikeTypes[0].label, 8, str, str, "bludgeoning", []),
    strike(strikeTypes[1].label, 6, str, Math.max(str, dex), agile, ["agile", "finesse"])
  ];
  if (has2("launcher")) {
    strikes.push(strike(strikeTypes[2].label, 4, Math.floor(str / 2), dex, ranged, ["propulsive", "range increment 30 feet"]));
    if (has2("turret")) strikes.push(strike(
      canonicalCompanionText("Lan\xE7ador em modo torre", "Launcher in turret form"),
      6,
      Math.floor(str / 2),
      dex,
      ranged,
      ["propulsive", "range increment 60 feet"]
    ));
  }
  if (has2("weaponry")) {
    const target = pick2(
      "construct-weaponry-target",
      canonicalCompanionText("Golpe a modificar", "Strike to modify"),
      has2("launcher") ? strikeTypes : strikeTypes.slice(0, 2)
    );
    const modification = target && pick2(
      "construct-weaponry-mod",
      canonicalCompanionText("Modifica\xE7\xE3o de arma", "Weapon modification"),
      weaponMods.filter(({ value }) => target === "launcher" ? ["blunt", "modular", "segmented"].includes(value) : value !== "blunt")
    );
    const versatile = (value, primary) => {
      const alternate = value === primary ? pick2(
        "construct-weaponry-versatile",
        canonicalCompanionText("Dano vers\xE1til", "Versatile damage"),
        damage.filter((option) => option.value !== primary)
      ) : value;
      return alternate ? ["versatile " + alternate[0].toUpperCase()] : [];
    };
    const traits = (primary) => {
      switch (modification) {
        case "blunt":
          return ["concussive", "ranged trip"];
        case "entangling":
          return ["disarm", "grapple", "trip"];
        case "hampering":
          return ["hampering", "trip", ...versatile("piercing", primary)];
        case "hefty":
          return ["shove", "razing", ...versatile("bludgeoning", primary)];
        case "modular":
        case "segmented":
          return ["modular"];
        case "pacification":
          return ["disarm", "hampering", "nonlethal"];
        case "razor":
          return ["tearing", "trip", ...versatile("slashing", primary)];
        default:
          return [];
      }
    };
    if (target === "heavy") strikes[0].traits.push(...traits("bludgeoning"));
    if (target === "agile") strikes[1].traits.push(...traits(agile));
    if (target === "launcher") {
      const applied = traits(ranged);
      for (const line2 of strikes.slice(2)) line2.traits.push(...applied);
    }
  }
  if (has2("antimagic")) features.push(canonicalCompanionText(
    "+2 de circunst\xE2ncia na CA e nas salvaguardas contra magias.",
    "+2 circumstance bonus to AC and saves against spells."
  ));
  if (has2("dexterity")) features.push(canonicalCompanionText(
    "Pode realizar a\xE7\xF5es de manipula\xE7\xE3o com at\xE9 dois membros.",
    "Can use up to two limbs to perform manipulate actions."
  ));
  const senses = [
    canonicalCompanionText("Vis\xE3o precisa", "Precise vision"),
    canonicalCompanionText("Audi\xE7\xE3o imprecisa", "Imprecise hearing"),
    canonicalCompanionText("Tato vago", "Vague touch")
  ];
  if (has2("sensory")) senses.push(
    canonicalCompanionText("Vis\xE3o na penumbra", "Low-light vision"),
    canonicalCompanionText("Vis\xE3o no escuro", "Darkvision"),
    canonicalCompanionText("Percep\xE7\xE3o s\xEDsmica imprecisa a 30 p\xE9s", "Imprecise tremorsense 30 feet")
  );
  if (modificationTiers.includes("initial")) features.push(canonicalCompanionText(
    "Ao Comandar o Construto, pode gastar duas a\xE7\xF5es para conceder tr\xEAs. A inova\xE7\xE3o compartilha os efeitos de Sobrecarga.",
    "When you Command a Construct, you can spend two actions to grant three. The innovation shares your Overdrive effects."
  ));
  if (has2("resistant")) features.push(canonicalCompanionText("Resist\xEAncia 5 a todo dano, exceto adamante.", "Resistance 5 to all damage except adamantine."));
  if (has2("runic")) notes.push(canonicalCompanionText(
    "Pedra-chave r\xFAnica: aplique os efeitos da runa de propriedade na mesa.",
    "Runic Keystone: apply the property rune effects at the table."
  ));
  if (has2("turret")) features.push(canonicalCompanionText(
    "Transformar em torre, ou voltar, custa uma a\xE7\xE3o de manipula\xE7\xE3o. Em modo torre, fica imobilizado.",
    "Transforming into or out of turret form costs one manipulate action. In turret form it is immobilized."
  ));
  if (has2("wall")) features.push(canonicalCompanionText(
    "Modo muralha: duas a\xE7\xF5es de manipula\xE7\xE3o para transformar, desprevenido e \u20132 de estado na CA.",
    "Wall form: two manipulate actions to transform, off-guard and \u20132 status penalty to AC."
  ));
  features.push(canonicalCompanionText(
    "Imune a sangramento, efeitos de morte, doen\xE7a, condenado, drenado, fatigado, cura, ataques n\xE3o letais, paralisado, veneno, enjoado, inconsciente, vitalidade e vazio.",
    "Immune to bleed, death effects, disease, doomed, drained, fatigued, healing, nonlethal attacks, paralyzed, poison, sickened, unconscious, vitality, and void."
  ));
  return {
    block: {
      ac: 10 + defense + dex,
      hp: 10 + level * (6 + con + Number(has2("durable"))),
      perception: saves + wis,
      fortitude: saves + con,
      reflex: saves + dex,
      will: saves + wis,
      size,
      senses,
      strikes,
      skills,
      speeds,
      abilities: { str, dex, con, int, wis, cha: 0 },
      features
    },
    options,
    ...notes.length ? { notes } : {}
  };
}

// src/modules/character-builder/engine/eidolonData.ts
var PUBLISHED_FORMS = {
  12: { str: [4, 2, 3, -1, 1, 0], dex: [1, 4, 3, 0, 1, 0] },
  13: { str: [4, 2, 3, 0, 0, 0], dex: [2, 4, 3, 0, 1, -1] }
};
var EIDOLONS = {
  14: [70, "Aberrant", [2, 1, 1, -1], ["athletics", "occultism"], "darkvision", true, ["Surprising Anatomy", "Unfathomable Mind", "Maddening Whispers"]],
  15: [71, "Angel", [1, -1, 1, 2], ["diplomacy", "religion"], "darkvision", true, ["Hallowed Strikes", "Traveler\u2019s Aura", "Angelic Mercy"], [["Angelic Avenger", 4, 2, 3, -1, 1, 0], ["Angelic Emissary", 1, 4, 1, 0, 1, 2]]],
  16: [71, "Anger Phantom", [3, 0, -1, 1], ["intimidation", "occultism"], "darkvision", true, ["Furious Strike", "Seething Frenzy", "Anger Aura"], [["Enraged Assassin", 2, 4, 3, 0, -1, 1], ["Wrathful Berserker", 4, 2, 3, -1, 0, 1]]],
  17: [73, "Beast", [3, -1, 1, 0], ["intimidation", "nature"], "low-light vision", false, ["Beast\u2019s Charge", "Primal Roar", "Whirlwind Maul"], [["Brutal Beast", 4, 2, 3, -1, 1, 0], ["Fleet Beast", 2, 4, 3, -1, 1, 0]]],
  18: [73, "Construct", [3, 1, 0, -1], ["arcana", "crafting"], "darkvision", false, ["Construct Heart", "Reconfigured Evolution", "Ultimate Reconfiguration"], [["Scout Construct", 2, 4, 3, 1, 0, -1], ["Warrior Construct", 4, 2, 3, 1, 0, -1]]],
  19: [74, "Demon", [3, 0, -1, 1], ["intimidation", "religion"], "darkvision", true, ["Demonic Strikes", "Visions of Sin", "Blasphemous Decree"], [["Tempter Demon", 1, 4, 1, 0, 0, 3], ["Wrecker Demon", 4, 2, 3, 0, -1, 1]]],
  20: [75, "Devotion Phantom", [3, 0, 0, 0], ["medicine", "occultism"], "darkvision", true, ["Dutiful Retaliation", "Steadfast Devotion", "Devotion Aura"], [["Stalwart Guardian", 4, 2, 3, 0, 0, 0], ["Swift Protector", 2, 4, 3, 0, 0, 0]]],
  21: [75, "Dragon", [1, 1, 0, 1], ["intimidation"], "darkvision", false, ["Dragon Breath", "Draconic Frenzy", "Empower Breath"], [["Cunning Dragon", 1, 4, 1, 2, 0, 1], ["Marauding Dragon", 4, 2, 3, 0, 0, 0]]],
  22: [75, "Fey", [0, 1, -1, 3], ["deception", "nature"], "low-light vision", true, ["Fey Gift Spells", "Fey Mischief", "Fey Chicanery"], [["Skirmisher Fey", 2, 4, 2, 0, 0, 1], ["Trickster Fey", 1, 4, 1, 1, -1, 3]]],
  23: [76, "Ooze", [3, -1, 1, 0], ["arcana", "athletics"], "motion sense (precise) 60 feet; no vision", false, ["Ooze Physiology", "Stretching Pseudopods", "Flowing Engulf"]],
  24: [76, "Plant", [3, -1, 1, 0], ["nature", "survival"], "low-light vision", false, ["Tendril Strike", "Growing Vines", "Field of Roots"], [["Creeping Plant", 1, 4, 3, -1, 2, 0], ["Guardian Plant", 4, 2, 3, -1, 1, 0]]],
  25: [77, "Psychopomp", [3, 0, 1, -1], ["intimidation", "religion"], "darkvision", false, ["Shepherd\u2019s Touch", "Hidden Watcher", "Spirit Taker"], [["Scribe of the Dead", 1, 4, 1, 2, 1, 0], ["Soul Guardian", 4, 2, 3, 0, 1, -1]]],
  26: [77, "Undead", [3, -1, 1, 0], ["intimidation", "religion"], "darkvision", true, ["Void Essence", "Drain Life", "Rejuvenation"], [["Undead Brute", 4, 2, 3, -1, 0, 1], ["Undead Stalker", 2, 4, 3, -1, 1, 0]]],
  12: [38, "Elemental", [3, 0, 1, 0], ["nature", "survival"], "darkvision", false, ["Elemental Core", "Elemental Burst", "Elemental Maelstrom"]],
  13: [72, "Swarm", [3, 0, 0, 0], ["nature", "survival"], "low-light vision", false, ["Swarm Form", "Sudden Shift", "Sickening Swarm"]]
};
var LANGUAGES = {
  13: "Common",
  14: "Aklo",
  15: "Empyrean",
  17: "Fey",
  19: "Chthonian",
  21: "Draconic",
  22: "Fey",
  24: "Muan",
  25: "Requian",
  26: "Necril"
};
var ELEMENT_LANGUAGES = { air: "Sussuran", earth: "Petran", fire: "Pyric", metal: "Talican", water: "Thalassic", wood: "Muan" };
var MORTAL_SPEAKERS = [16, 18, 20];

// src/modules/character-builder/engine/commander.ts
var range = (from, to) => Array.from({ length: to - from + 1 }, (_, i) => from + i);
var TIERS = {
  1: [...range(1, 14), 33],
  2: [...range(15, 20), 34, 35],
  3: [...range(21, 26), 36],
  4: [...range(27, 32), 37]
};
var TIER_OF = new Map(Object.entries(TIERS).flatMap(([tier, ids]) => ids.map((n) => [`tactic:tactic-${n}`, Number(tier)])));
var TIER_LABEL = { 1: tr("de mobilidade ou ofensiva", "mobility or offensive"), 2: "expert", 3: "master", 4: "legendary" };
var tacticTier = (id) => TIER_OF.get(id) ?? 1;
var COMMANDER_DEDICATION = "feat-7886";
var TACTICAL_EXCELLENCE = "feat-7888";
var TACTICAL_EXPANSION = "feat-7802";
var EFFICIENT_PREPARATION = "feat-7810";
var DRILLED_REFLEXES = "feat-7816";
var PRACTICED_REFLEXES = "feat-7828";
var GLORIOUS_BANNER = "feat-7829";
var OFFICERS_MEDICAL_TRAINING = "feat-7795";
var OFFICERS_EDUCATION = "feat-7812";
var OFFICERS_EXPERTISE = "feat-7890";
var OFFICERS_MASTERY = "feat-7891";
var DECEPTIVE_TACTICS = "feat-7794";
var TACTICS_REQUIREMENT = "You can prepare at least three tactics";
var TACTICS_REQUIREMENTS = { [DECEPTIVE_TACTICS]: TACTICS_REQUIREMENT, [OFFICERS_MEDICAL_TRAINING]: TACTICS_REQUIREMENT };
var DEDICATION_TACTICS = ["firstTactic", "secondTactic"].map((flag) => ({
  key: "ChoiceSet",
  flag,
  choices: { itemType: "action", filter: ["item:trait:tactic", { or: ["item:tag:commander-mobility-tactic", "item:tag:commander-offensive-tactic"] }] }
}));
var tacticianTier = (level) => level >= 19 ? 4 : level >= 15 ? 3 : level >= 7 ? 2 : 1;
function featTacticTier(aon, level, own, repeated) {
  if (aon === TACTICAL_EXPANSION && own) return tacticianTier(level);
  return aon === TACTICAL_EXCELLENCE && repeated && level >= 8 ? 2 : 1;
}
function preparedTactics(own, level, aons) {
  const count = (id) => aons.filter((a) => a === id).length;
  if (!own && !count(COMMANDER_DEDICATION)) return 0;
  return (own ? 2 + tacticianTier(level) : 1 + count(TACTICAL_EXCELLENCE)) + count(EFFICIENT_PREPARATION);
}
var isOfficerTraining = (aon) => !!aon && [COMMANDER_DEDICATION, OFFICERS_MEDICAL_TRAINING, OFFICERS_EDUCATION, OFFICERS_EXPERTISE, OFFICERS_MASTERY].includes(aon);
function officerTraining(aon, slot, level, source, picked) {
  const base2 = { level, source };
  if (aon === COMMANDER_DEDICATION) return [{ ...base2, ref: "lore:warfare", swapKey: `${slot}/choice:swap-warfare`, swapLore: true }];
  if (aon === OFFICERS_EXPERTISE || aon === OFFICERS_MASTERY) return [{ ...base2, ref: "lore:warfare", raiseTo: aon === OFFICERS_MASTERY ? 3 : 2, swapKey: `${slot}/choice:swap-warfare`, swapLore: true }];
  if (aon === OFFICERS_MEDICAL_TRAINING) return [{ ...base2, ref: "skill:medicine", swapKey: `${slot}/choice:swap-medicine` }];
  return [
    ...["firstTrainedSkill", "secondTrainedSkill"].flatMap((flag) => {
      const s = picked(flag);
      return s ? [{ ...base2, ref: `skill:${s}`, exact: `${slot}/choice:${flag}` }] : [];
    }),
    ...[picked("expertSkill")].flatMap((s) => s ? [{ ...base2, ref: `skill:${s}`, raiseTo: 2, exact: `${slot}/choice:expertSkill` }] : [])
  ];
}
var officerLanguages = (aons) => aons.filter((a) => a === OFFICERS_EDUCATION).length;
var officerSkillAttribute = (aons, mod) => aons.includes(OFFICERS_MEDICAL_TRAINING) && mod.int > mod.wis ? { medicine: "int" } : {};
var DIVERSION_FEATS = /* @__PURE__ */ new Set(["feat-5176", "feat-810", "feat-5136", "feat-769", "feat-4122", "feat-6132", "feat-1517", "feat-4917", "feat-1780", "feat-5619", "feat-1277"]);
function tacticIssue(slot, name, id, limit, repeated) {
  const tier = tacticTier(id);
  if (tier > limit) return tr(
    `${slot.label}: ${name} \xE9 t\xE1tica ${TIER_LABEL[tier]}, e esta vaga (n\xEDvel ${slot.level}) vai at\xE9 ${TIER_LABEL[limit]} (Battlecry! pg. 21).`,
    `${slot.label}: ${name} is ${tier === 1 ? "a" : "an"} ${TIER_LABEL[tier]} tactic, and this slot (level ${slot.level}) goes up to ${TIER_LABEL[limit]} (Battlecry! pg. 21).`
  );
  return repeated ? tr(`${slot.label}: ${name} j\xE1 est\xE1 no f\xF3lio; escolha outra t\xE1tica (Battlecry! pg. 21).`, `${slot.label}: ${name} is already in your folio; choose another tactic (Battlecry! pg. 21).`) : void 0;
}
function commanderNotes({ own, level, aons, folio, int }) {
  const prepared = preparedTactics(own, level, aons);
  if (!prepared) return [];
  const squad = Math.max(0, 2 + int);
  const glorious = aons.includes(GLORIOUS_BANNER);
  const allies = aons.includes(PRACTICED_REFLEXES) ? 4 : aons.includes(DRILLED_REFLEXES) ? 2 : 1;
  const rank = aons.includes(OFFICERS_MASTERY) ? 3 : aons.includes(OFFICERS_EXPERTISE) ? 2 : 1;
  const notes = [tr(
    `T\xE1ticas (Battlecry! pg. ${own ? 21 : 52}): ${folio} no f\xF3lio, ${prepared} preparada(s) por dia, para at\xE9 ${squad} companheiros de esquadr\xE3o (2 + INT). Dez minutos de treino trocam as preparadas; a Ficha lista o f\xF3lio inteiro.`,
    `Tactics (Battlecry! pg. ${own ? 21 : 52}): ${folio} in your folio, ${prepared} prepared each day, for up to ${squad} squadmates (2 + INT). Ten minutes of drilling change the prepared ones; the sheet lists the whole folio.`
  )];
  if (own) notes.push(tr(
    `Drilled Reactions (Battlecry! pg. 21): uma vez por rodada, ao usar uma t\xE1tica, d\xEA uma rea\xE7\xE3o extra a at\xE9 ${allies} aliado(s), s\xF3 para ela.`,
    `Drilled Reactions (Battlecry! pg. 21): once per round when you use a tactic, give up to ${allies} ally(ies) an extra reaction, only for that tactic.`
  ));
  else notes.push(tr(
    `CD de classe de Commander: ${10 + level + 2 * rank + int} (10 + n\xEDvel + rank + INT; Battlecry! pg. 52). Use-a nas t\xE1ticas e nos talentos de Commander; a CD da ficha \xE9 a da sua classe.`,
    `Commander class DC: ${10 + level + 2 * rank + int} (10 + level + rank + INT; Battlecry! pg. 52). Use it for tactics and commander feats; the DC on the sheet is your own class's.`
  ));
  if (glorious) notes.push(tr(
    "Estandarte com Glorious Banner (Battlecry! pg. 35): aura de 18 m; voc\xEA e aliados, +2 de status em Vontade e CD contra medo e +1 em CA, Fortitude e Reflexos; inimigos, \u22122 em Vontade. Nada disso entra nos n\xFAmeros da ficha.",
    "Banner with Glorious Banner (Battlecry! pg. 35): 60-foot aura; you and allies get a +2 status bonus to Will saves and DCs against fear and +1 to AC, Fortitude, and Reflex; enemies take \u20132 to Will. None of it is in the sheet's numbers."
  ));
  else if (own) notes.push(tr(
    "Commander's Banner (Battlecry! pg. 21): \xE0 vista e com voc\xEA, aura de 9 m; voc\xEA e aliados, +1 de status em Vontade e CD contra medo. O b\xF4nus n\xE3o entra nos n\xFAmeros da ficha.",
    "Commander's Banner (Battlecry! pg. 21): while visible and in your possession, a 30-foot aura; you and allies get a +1 status bonus to Will saves and DCs against fear. The bonus is not in the sheet's numbers."
  ));
  else notes.push(tr(
    "O estandarte da dedica\xE7\xE3o tem aura de 9 m s\xF3 para as t\xE1ticas, sem o b\xF4nus contra medo (Battlecry! pg. 52).",
    "The dedication's banner has a 30-foot aura only for your tactics, without the bonus against fear (Battlecry! pg. 52)."
  ));
  return notes;
}
var COMMANDER_NOTES = {
  "feat:feat-7792": tr(
    "a armadura pesada conta como 1 de Volume a menos; o total do Equipamento n\xE3o desconta (Battlecry! pg. 30).",
    "heavy armor counts as 1 Bulk lighter; the Equipment total does not subtract it (Battlecry! pg. 30)."
  ),
  "feat:feat-7794": tr(
    "use o modificador de Warfare Lore no lugar de Engana\xE7\xE3o em Create a Diversion e Feint; o total de Engana\xE7\xE3o da ficha n\xE3o muda (Battlecry! pg. 30).",
    "use your Warfare Lore modifier instead of Deception to Create a Diversion and Feint; the Deception total on the sheet does not change (Battlecry! pg. 30)."
  ),
  "feat:feat-7825": tr(
    "no lugar da especializa\xE7\xE3o da lista, o companheiro pode ser um peerless mascot: aura igual \xE0 do estandarte, tra\xE7o beast, INT +2, SAB +1, perito em Warfare Lore, um idioma, PV +20 (+25 no 18\xBA, +30 no 20\xBA) e escalada e nata\xE7\xE3o iguais ao Deslocamento. O Criador n\xE3o o oferece; anote-o (Battlecry! pg. 35).",
    "instead of a listed specialization, your companion can be a peerless mascot: an aura like your banner's, the beast trait, INT +2, WIS +1, expert in Warfare Lore, one language, +20 HP (+25 at 18th, +30 at 20th), and climb and swim Speeds equal to its land Speed. The Builder doesn't offer it; note it (Battlecry! pg. 35)."
  )
};

// src/modules/character-builder/engine/classChoices.ts
var CLASS_CHOICE_TYPES = {
  "arcane-school": { className: "Wizard", label: tr("Escola arcana", "Arcane school"), feature: /arcane school/i },
  bloodline: { className: "Sorcerer", label: tr("Linhagem", "Bloodline"), feature: /bloodline/i },
  cause: { className: "Champion", label: tr("Causa", "Cause"), feature: /cause/i },
  "conscious-mind": { className: "Psychic", label: tr("Mente consciente", "Conscious mind"), feature: /conscious mind/i },
  "subconscious-mind": { className: "Psychic", label: tr("Mente subconsciente", "Subconscious mind"), feature: /subconscious mind/i },
  doctrine: { className: "Cleric", label: tr("Doutrina", "Doctrine"), feature: /doctrine/i },
  "druidic-order": { className: "Druid", label: tr("Ordem dru\xEDdica", "Druidic order"), feature: /order/i },
  eidolon: { className: "Summoner", label: tr("Eidolon", "Eidolon"), feature: /eidolon/i },
  "grim-fascination": { className: "Necromancer", label: tr("Fasc\xEDnio sombrio", "Grim fascination"), feature: /fascination/i },
  "hunters-edge": { className: "Ranger", label: tr("Hunter's Edge", "Hunter's Edge"), feature: /hunter's edge/i },
  "hybrid-study": { className: "Magus", label: tr("Estudo h\xEDbrido", "Hybrid study"), feature: /hybrid study/i },
  implement: { className: "Thaumaturge", label: tr("Implemento", "Implement"), feature: /implement/i },
  innovation: { className: "Inventor", label: tr("Inova\xE7\xE3o", "Innovation"), feature: /innovation/i },
  instinct: { className: "Barbarian", label: tr("Instinto", "Instinct"), feature: /instinct/i },
  methodology: { className: "Investigator", label: tr("Metodologia", "Methodology"), feature: /methodology/i },
  muse: { className: "Bard", label: tr("Musa", "Muse"), feature: /muse/i },
  mystery: { className: "Oracle", label: tr("Mist\xE9rio", "Mystery"), feature: /myster/i },
  patron: { className: "Witch", label: tr("Patrono", "Patron"), feature: /patron/i },
  practice: { className: "Animist", label: tr("Pr\xE1tica", "Practice"), feature: /practice/i },
  racket: { className: "Rogue", label: tr("Racket", "Racket"), feature: /racket/i },
  "research-field": { className: "Alchemist", label: tr("Campo de pesquisa", "Research field"), feature: /research field/i },
  style: { className: "Swashbuckler", label: tr("Estilo", "Style"), feature: /style/i },
  way: { className: "Gunslinger", label: tr("Caminho", "Way"), feature: /\bway\b/i },
  // Player Core pg. 192: uma tese no 1º nível.
  // Rage of Elements pg. 13: o primeiro elemento; os outros vêm do portão duplo e do Fork the Path (`featureChoices.ts`).
  element: { className: "Kineticist", label: tr("Elemento", "Element"), feature: /kinetic gate/i },
  "arcane-thesis": { className: "Wizard", label: tr("Tese arcana", "Arcane thesis"), feature: /arcane thesis/i }
};
var COUNTED_CHOICE_TYPES = {
  // Dark Archive (Remastered) pg. 31: Second e Third Implement, de tipos diferentes dos anteriores.
  implement: { className: "Thaumaturge", label: tr("Implemento", "Implement"), after: 1, steps: [
    { feature: /^second implement$/i, count: 1 },
    { feature: /^third implement$/i, count: 1 }
  ] },
  // War of Immortals pg. 28: "Select three ikons".
  ikon: { className: "Exemplar", label: tr("Ikon", "Ikon"), steps: [{ feature: /ikons/i, count: 3 }] },
  // War of Immortals pg. 28: Root, Dominion e Sovereignty Epithet, uma de cada.
  epithet: { className: "Exemplar", label: tr("Ep\xEDteto", "Epithet"), steps: [
    { feature: /^root epithet$/i, count: 1, sameLevel: true },
    { feature: /^dominion epithet$/i, count: 1, sameLevel: true },
    { feature: /^sovereignty epithet$/i, count: 1, sameLevel: true }
  ] },
  // Battlecry! pg. 21: folio com cinco táticas; Expert, Master e Legendary Tactician somam duas cada e abrem o grupo delas.
  tactic: { className: "Commander", label: tr("T\xE1tica", "Tactic"), steps: [
    { feature: /^tactics$/i, count: 5, tier: 1 },
    { feature: /^expert tactician$/i, count: 2, tier: 2 },
    { feature: /^master tactician$/i, count: 2, tier: 3 },
    { feature: /^legendary tactician$/i, count: 2, tier: 4 }
  ] },
  // Impossible Magic pg. 43 (Runic Repertoire): 4 runas no 1º, 6 no 5º, 8 no 9º, 10 no 13º e 12 no 17º; runa até o nível.
  "runesmith-rune": { className: "Runesmith", label: tr("Runa", "Rune"), upToLevel: true, steps: [
    { level: 1, count: 4 },
    { level: 5, count: 2 },
    { level: 9, count: 2 },
    { level: 13, count: 2 },
    { level: 17, count: 2 }
  ] },
  // War of Immortals pg. 10: duas aparições; Third e Fourth Apparition somam uma cada (escolha das preparações diárias).
  apparition: { className: "Animist", label: tr("Apari\xE7\xE3o", "Apparition"), steps: [
    { feature: /^apparition attunement$/i, count: 2 },
    { feature: /^third apparition$/i, count: 1 },
    { feature: /^fourth apparition$/i, count: 1 }
  ] }
};
function classChoiceSlots(cls, options) {
  if (!cls) return [];
  const features = cls.class?.features ?? [];
  const out = [];
  for (const [type, spec] of Object.entries(CLASS_CHOICE_TYPES)) {
    if (spec.className.toLowerCase() !== cls.name.toLowerCase()) continue;
    const level = features.find((f) => spec.feature.test(f.name))?.level ?? 1;
    const list = options.filter((o) => o.type === type);
    if (list.length) out.push({ key: `class-choice:${type}`, type, level, label: spec.label, options: list });
  }
  for (const [type, spec] of Object.entries(COUNTED_CHOICE_TYPES)) {
    if (spec.className.toLowerCase() !== cls.name.toLowerCase()) continue;
    const list = options.filter((o) => o.type === type);
    if (!list.length) continue;
    let n = spec.after ?? 0;
    for (const step3 of spec.steps) {
      const level = step3.level ?? (step3.feature ? features.find((f) => step3.feature.test(f.name))?.level : void 0);
      if (level === void 0) continue;
      const opts = step3.sameLevel ? list.filter((o) => o.level === level) : spec.upToLevel ? list.filter((o) => (o.level ?? 0) <= level) : step3.tier ? list.filter((o) => tacticTier(o.id) <= step3.tier) : list;
      for (let i = 0; i < step3.count; i++) {
        n++;
        out.push({ key: `class-choice:${type}:${n}`, type, level, label: `${spec.label} ${n}`, options: opts.length ? opts : list, counted: true, ...step3.tier ? { tier: step3.tier } : {} });
      }
    }
  }
  return out;
}
var SAVE_CHOICE_FEATURES = [
  { name: /^path to perfection$/i, rank: 3 },
  { name: /^second path to perfection$/i, rank: 3 },
  { name: /^third path to perfection$/i, rank: 4 }
];

// src/modules/character-builder/engine/classArchetypes.ts
var CLASS_ARCHETYPE = "class-archetype";
var BLOODRAGER = "archetype:archetype-283";
var WAR_MAGE = "archetype:archetype-331";
var PALATINE_DETECTIVE = "archetype:archetype-306";
var RUNELORD = "archetype:archetype-303";
var WARRIOR_OF_LEGEND = "archetype:archetype-286";
var SENESCHAL = "archetype:archetype-284";
var MANIFEST_WILL = "spell:spell-2147";
var CURSED_WEAKNESS = "class-archetype:weakness";
var CURSED_WEAKNESS_TYPES = ["bludgeoning", "piercing", "slashing"];
var DIEHARD = "feat:feat-5140";
var ADVANCED_SCHOOL_SPELL = "feat:feat-5036";
var QUICK_IDENTIFICATION = "feat:feat-5195";
var CLASS_ARCHETYPES = {
  // War of Immortals pg. 60 (Archetypes.aspx?ID=283).
  [BLOODRAGER]: { className: "Barbarian", dedication: "feat:feat-7239", subclass: "instinct:instinct-14" },
  // Battlecry! pg. 68 (Archetypes.aspx?ID=331).
  [WAR_MAGE]: { className: "Wizard", dedication: "feat:feat-7976", subclass: "arcane-school:arcane-school-22", drops: "arcane-thesis" },
  // Divine Mysteries pg. 288 (Archetypes.aspx?ID=306): a metodologia Esoterica no lugar das outras.
  [PALATINE_DETECTIVE]: { className: "Investigator", dedication: "feat:feat-7557", subclass: "methodology:methodology-9" },
  // Rival Academies pg. 114 (Archetypes.aspx?ID=303): a School of Thassilonian Rune Magic como escola arcana.
  [RUNELORD]: { className: "Wizard", dedication: "feat:feat-7482", subclass: "arcane-school:arcane-school-25", drops: "arcane-thesis" },
  // War of Immortals pg. 66 (Archetypes.aspx?ID=286).
  [WARRIOR_OF_LEGEND]: { className: "Fighter", dedication: "feat:feat-7261" },
  // War of Immortals pg. 62 (Archetypes.aspx?ID=284).
  [SENESCHAL]: { className: "Witch", dedication: "feat:feat-7247" }
};
var archetypeOfSubclass = (id) => id ? Object.entries(CLASS_ARCHETYPES).find(([, a]) => a.subclass === id)?.[0] : void 0;
function selectedClassArchetype(choice, cls) {
  if (!choice || !("id" in choice) || !cls || CLASS_ARCHETYPES[choice.id]?.className !== cls.name) return void 0;
  return choice.id;
}
function adjustedClass(cls, archetype) {
  if (!cls?.class) return cls;
  const c = cls.class;
  if (archetype === BLOODRAGER) {
    return { ...cls, class: { ...c, trainedSkills: { fixed: ["athletics", "medicine"], additional: 2 } } };
  }
  if (archetype === WARRIOR_OF_LEGEND) {
    const skills = { ...c.trainedSkills, fixed: [.../* @__PURE__ */ new Set([...c.trainedSkills?.fixed ?? [], "acrobatics", "athletics"])] };
    delete skills.choices;
    return { ...cls, class: {
      ...c,
      defenses: { ...c.defenses, heavy: 0 },
      trainedSkills: skills,
      features: (c.features ?? []).filter((f) => f.name !== "Shield Block")
    } };
  }
  if (archetype === RUNELORD) {
    const features2 = (c.features ?? []).map((f) => f.name === "Arcane Thesis" ? { ...f, name: "Personal Rune" } : f);
    return { ...cls, class: { ...c, features: features2 } };
  }
  if (archetype !== WAR_MAGE) return cls;
  const replaced = ["Arcane Bond", "Arcane Thesis", "Defensive Robes"];
  const features = (c.features ?? []).filter((f) => !replaced.includes(f.name));
  return { ...cls, class: {
    ...c,
    defenses: { ...c.defenses, light: 1, medium: 1 },
    attacks: { ...c.attacks, martial: c.attacks?.simple },
    features: [{ level: 1, name: "War Magic" }, ...features]
  } };
}
var AVENGER = "racket:racket-10";
var SUBCLASS_KEY_ATTRIBUTES = {
  "racket:racket-1": ["str"],
  "racket:racket-7": ["str"],
  "racket:racket-2": ["cha"],
  "racket:racket-8": ["cha"],
  "racket:racket-5": ["int"],
  "racket:racket-6": ["int"],
  "racket:racket-4": ["int", "wis", "cha"],
  [AVENGER]: ["str"]
};
var SUBCONSCIOUS_KEY = Object.fromEntries(
  ["cha", "int", "int", "cha"].flatMap((key, i) => [i + 1, i + 5].map((n) => [`subconscious-mind:subconscious-mind-${n}`, key]))
);
var BATTLE_CREED = "doctrine:doctrine-6";
var LIGHT_MORTAR = "innovation:innovation-4";
var VINDICATION = "hunters-edge:hunters-edge-7";
var DEITY_SUBCLASSES = /* @__PURE__ */ new Set([AVENGER, VINDICATION]);
var DEITY_DEDICATIONS = /* @__PURE__ */ new Set(["feat:feat-5066", "feat:feat-694", "feat:feat-6196", "feat:feat-686"]);
var chosenSubclasses = (choices, className) => new Set(Object.entries(choices).flatMap(([k, c]) => {
  const type = k.startsWith("class-choice:") ? k.slice(13) : void 0;
  return type && "id" in c && CLASS_CHOICE_TYPES[type]?.className === className ? [c.id] : [];
}));
var FEATURE_NAMES = {
  "class-feature:class-feature-498": "Resolve",
  "class-feature:class-feature-499": "Alertness",
  "class-feature:class-feature-506": "Juggernaut"
};
function namedFeatures(cls) {
  if (!cls?.class?.features) return cls;
  const features = cls.class.features.map((f) => {
    const name = FEATURE_NAMES[f.id ?? ""] ?? f.name.replace(/^(Greater Weapon Specialization|Light Armor Mastery) \(.+\)$/, "$1");
    return name === f.name ? f : { ...f, name };
  });
  return { ...cls, class: { ...cls.class, features } };
}
function subclassAdjustedClass(cls, subclasses) {
  if (!cls?.class) return cls;
  let c = cls.class;
  const keys = [...subclasses].flatMap((id) => SUBCLASS_KEY_ATTRIBUTES[id] ?? []);
  if (keys.length && c.keyAttribute?.length) c = { ...c, keyAttribute: [.../* @__PURE__ */ new Set([...c.keyAttribute, ...keys])] };
  const fixed = [...subclasses].map((id) => SUBCONSCIOUS_KEY[id]).find(Boolean);
  if (fixed) c = { ...c, keyAttribute: [fixed] };
  if (subclasses.has(AVENGER) && cls.name === "Rogue") {
    c = { ...c, trainedSkills: { ...c.trainedSkills, additional: 3 }, features: (c.features ?? []).filter((f) => f.name !== "Surprise Attack") };
  }
  if (subclasses.has(BATTLE_CREED) && cls.name === "Cleric") {
    c = { ...c, features: (c.features ?? []).filter((f) => f.name !== "Resolute Faith" && f.name !== "Miraculous Spell") };
  }
  if (subclasses.has(LIGHT_MORTAR) && cls.name === "Inventor") {
    const moved = { "Inventive Expertise": 7, "Inventive Mastery": 15 };
    c = { ...c, features: (c.features ?? []).map((f) => moved[f.name] ? { ...f, level: moved[f.name] } : f).sort((a, b) => a.level - b.level) };
  }
  if (subclasses.has(VINDICATION) && cls.name === "Ranger") {
    const fixed2 = (c.trainedSkills?.fixed ?? []).map((k) => k === "nature" ? "religion" : k);
    c = { ...c, trainedSkills: { ...c.trainedSkills, fixed: fixed2 } };
  }
  return c === cls.class ? cls : { ...cls, class: c };
}
var SUBCLASS_DEDICATIONS = {
  "racket:racket-10": { archetype: "Avenger", dedication: "feat:feat-7232", source: "War of Immortals pg. 58" },
  "hunters-edge:hunters-edge-7": { archetype: "Vindicator", dedication: "feat:feat-7256", source: "War of Immortals pg. 64" },
  "doctrine:doctrine-6": { archetype: "Battle Harbinger", dedication: "feat:feat-7505", source: "Divine Mysteries pg. 272" },
  "innovation:innovation-4": { archetype: "Munitions Master", dedication: "feat:feat-7958", source: "Battlecry! pg. 64" },
  "way:way-5": { archetype: "Spellshot", dedication: "feat:feat-3267", source: "Guns & Gears pg. 140" },
  "way:way-11": { archetype: "Spellshot", dedication: "feat:feat-8772", source: "Guns & Gears pg. 140" }
};
var given = (source, options) => Object.fromEntries(Object.entries(options).map(([id, feats]) => [id, feats.map((n) => ({ id: `feat:feat-${n}`, level: 1, source }))]));
var SUBCLASS_GRANTS = {
  // Moderate Creed: "You gain Reactive Strike as a cleric feat" (Divine Mysteries pg. 272; Reactive Strike, Player Core pg. 144).
  [BATTLE_CREED]: [{ id: "feat:feat-5832", level: 9, source: "Moderate Creed" }],
  // O texto da opção diz "You gain the X feat" e o catálogo vem sem a regra. Legado / Remaster.
  // Methodologies: Advanced Player's Guide pp. 57–58; Player Core 2 pp. 103–104.
  ...given("Alchemical Sciences", { "methodology:methodology-1": [752], "methodology:methodology-5": [5117] }),
  ...given("Empiricism", { "methodology:methodology-2": [1449], "methodology:methodology-6": [5938] }),
  ...given("Forensic Medicine", { "methodology:methodology-3": [2128, 760], "methodology:methodology-7": [6483, 5125] }),
  ...given("Interrogation", { "methodology:methodology-4": [2139], "methodology:methodology-8": [5184] }),
  // Musa Warrior: Advanced Player's Guide pg. 112; Player Core pg. 98. Doutrinas: Core Rulebook pp. 119–120; Player Core pg. 112.
  ...given("Warrior", { "muse:muse-4": [1633], "muse:muse-8": [4576] }),
  ...given("Cloistered Cleric", { "doctrine:doctrine-2": [265], "doctrine:doctrine-4": [4644] }),
  ...given("Warpriest", { "doctrine:doctrine-3": [839], "doctrine:doctrine-5": [5212] }),
  // Ordens druídicas legadas ("You also gain the X druid feat") e do Remaster (Player Core pp. 125–126; Severed at the Root pg. 72).
  ...given("Animal", { "druidic-order:druidic-order-1": [311], "druidic-order:druidic-order-8": [4708] }),
  ...given("Leaf", { "druidic-order:druidic-order-2": [312], "druidic-order:druidic-order-9": [4710] }),
  ...given("Storm", { "druidic-order:druidic-order-3": [314], "druidic-order:druidic-order-10": [4712] }),
  ...given("Wild", { "druidic-order:druidic-order-4": [316] }),
  ...given("Untamed", { "druidic-order:druidic-order-11": [4713] }),
  ...given("Cultivation", { "druidic-order:druidic-order-12": [4710] }),
  ...given("Spore", { "druidic-order:druidic-order-13": [4710] }),
  ...given("Flame", { "druidic-order:druidic-order-5": [2970] }),
  ...given("Stone", { "druidic-order:druidic-order-6": [2972] }),
  ...given("Wave", { "druidic-order:druidic-order-7": [2971] }),
  // Divine Mysteries pp. 284 e 286; Secrets of Magic pg. 39.
  ...given("Ash", { "mystery:mystery-20": [6057] }),
  ...given("Time", { "mystery:mystery-22": [6056] }),
  // Fey: Fey Gift Spells (1º) dá Magical Understudy e Fey Mischief (7º), Magical Adept, "despite not meeting the prerequisite
  // level" (Impossible Magic pg. 75; legado, Secrets of Magic pg. 65).
  "eidolon:eidolon-22": [{ id: "feat:feat-9231", level: 1, source: "Fey Gift Spells" }, { id: "feat:feat-9255", level: 7, source: "Fey Mischief" }],
  "eidolon:eidolon-8": [{ id: "feat:feat-2896", level: 1, source: "Fey Gift Spells" }, { id: "feat:feat-2920", level: 7, source: "Fey Mischief" }],
  ...given("Sparkling Targe", { "hybrid-study:hybrid-study-3": [839] })
};
var SUBCLASS_CLASS_DC = { "way:way-5": "int", "way:way-11": "int" };

// src/modules/character-builder/engine/backgroundData.ts
var featUuid = (name) => `Compendium.pf2e.feats-srd.Item.${name}`;
var pick = (flag, values) => ({ key: "ChoiceSet", flag, choices: values.map((value) => ({ value, label: loreLabel(value) })) });
var FLAG = /\{item\|flags\.system\.rulesselections\.([a-z0-9_]+)(?:\.([a-z]+))?\}/i;
var loreLabel = (slug) => slug.split("-").map((w) => w === "of" ? w : w.charAt(0).toUpperCase() + w.slice(1)).join(" ");
var trains = (flag) => ({ key: "ActiveEffectLike", mode: "upgrade", path: `system.skills.{item|flags.system.rulesSelections.${flag}}.rank`, value: 1 });
var PLANES = ["air", "earth", "fire", "metal", "water", "wood"];
var planeLores = PLANES.map((p) => `plane-of-${p}-lore`);
var EXTRA = {
  // Saber fixo, um entre dois ou três, ou livre, que o catálogo deixou só em aviso. Player Core pp. 86–87 (Guard, Noble); Player Core 2
  // pp. 50–51 (Pilgrim, Squire); Guns & Gears Remastered pg. 123; Agents of Edgewatch Player's Guide pp. 6–9; Rage of Elements pp. 44–45;
  // Rival Academies pp. 22–23; Pathfinder Society Year 4 Rule Updates; Hell's Destiny Player's Guide pp. 8–9; Sky King's Tomb Player's Guide pg. 12.
  ...Object.fromEntries(Object.entries({
    427: ["legal", "warfare"],
    435: ["genealogy", "heraldry"],
    460: ["heraldry", "warfare"],
    274: ["engineering", "mining"],
    48: ["darklands", "desert", "jungle"],
    163: ["guild", "heraldry", "mercantile"],
    190: ["legal", "underworld"],
    192: ["labor", "underworld"],
    193: ["sailing", "hunting"],
    198: ["gladiatorial", "genealogy"],
    354: ["genie", "sarenrae"],
    383: PLANES.map((p) => `plane-of-${p}`),
    385: PLANES.map((p) => `plane-of-${p}`),
    389: ["accounting", "underworld"],
    643: ["cheliax", "legal"],
    645: ["devil", "hellknight"],
    644: ["sailing", "warfare"],
    689: ["netherworld", "nidal"]
  }).map(([id, lores]) => [`background-${id}`, { clear: true, rules: [pick("lore", lores.map((l) => `${l}-lore`)), trains("lore")] }])),
  ...Object.fromEntries(Object.entries({
    352: ["society", "Legal Lore"],
    654: ["religion", "Azlant Lore"],
    351: ["thievery", "Underworld Lore"],
    350: ["crafting", "Engineering Lore"],
    208: ["crafting", "Mining Lore", "Engineering Lore"],
    390: ["Cave Lore"],
    220: ["Axis Lore", "Gladiatorial Lore", "Goka Lore"]
  }).map(([id, skills]) => [`background-${id}`, { clear: true, skills }])),
  ...Object.fromEntries([191, 226, 279, 353, 355, 454, 483, 486, 491, 492, 493, 494, 495, 496, 497, 498, 499].map((id) => [`background-${id}`, { clear: true, lores: 1 }])),
  "background-196": { clear: true, lores: 1, languages: 1 },
  "background-245": { clear: true, lores: 3 },
  // Secrets of Magic pg. 31
  "background-404": { skills: [] },
  // Rusthenge pg. 61: a perícia é só a escolhida
  "background-479": { skills: ["Cooking Lore"], rules: [pick("skill", ["crafting", "society"]), trains("skill")] },
  // Tian Xia Character Guide pg. 11
  // Hell's Destiny Player's Guide pg. 8: o talento segue a perícia escolhida.
  "background-641": { clear: true, feats: [], rules: [pick("lore", ["cheliax-lore", "engineering-lore"]), trains("lore")] },
  // Child of Notoriety (Sky King's Tomb Player's Guide pg. 12) e Brevic Noble (Kingmaker Adventure Path pg. 12): o Saber segue a escolha.
  "background-387": { loreBy: { diplomacy: "genealogy", intimidation: "underworld" } },
  "background-338": { loreBy: { garess: "architecture", lebeda: "mercantile", lodovka: "fishing", medvyed: "hunting", orlovsky: "brevoy", surtova: "politics" } },
  "background-66": { feats: ["Terrain Stalker"] },
  // World Guide pg. 46
  "background-153": { feats: ["Combat Climber"] },
  "background-155": { feats: ["Arcane Sense"] },
  "background-156": { feats: ["Recognize Spell"] },
  // Organized Play Foundation
  "background-159": { feats: ["Group Coercion"] },
  "background-161": { clear: true, feats: ["Cat Fall"], rules: [pick("lore", ["elemental-lords-lore", ...planeLores]), trains("lore")] },
  // Sally Guard Neophyte (Agents of Edgewatch Player's Guide pg. 8): "trained in the Nature skill and your choice of Hunting Lore or Stabling Lore".
  "background-197": {
    skills: ["nature"],
    rules: [pick("lore", ["hunting-lore", "stabling-lore"]), trains("lore")],
    note: tr("voc\xEA come\xE7a com um cavalo de montaria, meia-armadura, espada longa e lan\xE7a de m\xE1 qualidade (shoddy); adicione-os no Equipamento.", "you start with a riding horse and shoddy half plate, longsword and lance; add them in Equipment.")
  },
  "background-265": { feats: ["Battle Medicine"] },
  "background-272": { feats: ["Terrain Stalker"] },
  // Guns & Gears Remastered pp. 47 e 122
  // Scion of Slayers (Book of the Dead pg. 16) e Tyrant Witness (Knights of Lastwall pg. 73): disrupt undead, hoje vitality lash.
  "background-307": { innate: [{ uses: 0, cantrip: true, tradition: "divine", attribute: "int", spells: ["spell-1744"] }] },
  "background-317": { innate: [{ uses: 0, cantrip: true, tradition: "divine", spells: ["spell-1744"] }] },
  "background-328": { innate: [{ uses: 1, tradition: "divine", spells: ["spell-1445"] }], note: tr("augury \xE9 uma vez por semana, e n\xE3o por dia (Travel Guide pg. 122).", "augury is once per week, not per day (Travel Guide pg. 122).") },
  "background-330": { lores: 1, innate: [{ uses: 1, tradition: "occult", spells: ["spell-1566"] }] },
  "background-339": { feats: ["Haughty Obstinacy"] },
  // Kingmaker Adventure Path pg. 12
  // Gold Falls Regular (Pathfinder Society Year 4 Rule Updates): o catálogo traz Acrobatics no lugar de Performance.
  "background-356": { skills: ["performance"], feats: ["Impressive Performance"], rules: [pick("lore", ["cooking-lore", "volcano-lore"]), trains("lore")] },
  "background-372": { innate: [{ uses: 0, choose: 1, cantrip: true, tradition: "occult", list: { tradition: "occult", cantrip: true } }] },
  // Pathfinder #192 pg. 67
  // Concordance Researcher (Rage of Elements pg. 44): "trained in four of the following".
  "background-382": { rules: [1, 2, 3, 4].flatMap((n) => [pick(`lore${n}`, planeLores), trains(`lore${n}`)]) },
  "background-384": { rules: [pick("plane", PLANES)] },
  // ver `PLANE_CANTRIPS`
  "background-388": { feats: ["Multilingual"] },
  // Sky King's Tomb Player's Guide pg. 12
  "background-391": { skills: ["occultism", "Dwarven Pantheon Lore"] },
  "background-392": { skills: ["Dwarf Lore"], rules: [
    { key: "ChoiceSet", flag: "skill", choices: [
      { value: { feat: featUuid("Impressive Performance"), skill: "performance" } },
      { value: { feat: featUuid("Dubious Knowledge"), skill: "society" } }
    ] },
    { ...trains("skill"), path: "system.skills.{item|flags.system.rulesSelections.skill.skill}.rank" },
    { key: "GrantItem", uuid: "{item|flags.system.rulesSelections.skill.feat}" }
  ] },
  "background-464": { innate: [{ uses: 0, cantrip: true, tradition: "divine", spells: ["spell-1549"] }] },
  // Player Core 2 pg. 52
  "background-469": { feats: ["Diehard", "Additional Lore"], note: tr("o Additional Lore \xE9 para Boneyard Lore (Player Core 2 pg. 53).", "the Additional Lore is for Boneyard Lore (Player Core 2 pg. 53).") },
  "background-485": { lores: 2, note: tr("longe do rival voc\xEA tem o Diehard, que n\xE3o entra na lista de talentos (Tian Xia Character Guide pg. 12).", "away from your rival you have Diehard, which isn't added to the feat list (Tian Xia Character Guide pg. 12).") },
  "background-488": {
    skills: ["athletics", "Kaiju Lore"],
    rules: [{ key: "ChoiceSet", flag: "feat", choices: { itemType: "feat", filter: ["item:category:skill", "item:level:1"] } }],
    note: tr("o talento de per\xEDcia \xE0 escolha tem de ser de Atletismo (Tian Xia Character Guide pg. 13).", "the skill feat of your choice must be an Athletics one (Tian Xia Character Guide pg. 13).")
  },
  "background-504": { feats: ["No Cause for Alarm"] },
  // Wardens of Wildwood Player's Guide pg. 8
  "background-516": { clear: true, skills: ["society", "Orc Pantheon Lore"] },
  // Triumph of the Tusk Player's Guide pg. 10
  "background-530": { innate: [{ uses: 0, cantrip: true, tradition: "arcane", spells: ["spell-2008"] }] },
  // Shades of Blood Player's Guide pg. 10
  "background-707": { innate: [{ uses: 1, tradition: "occult", spells: ["spell-1653"] }] }
  // Feybound pg. 89
};
var PLANE_CANTRIPS = { air: "spell-1994", earth: "spell-2021", fire: "spell-1565", metal: "spell-1375", water: "spell-2031", wood: "spell-1409" };
var SIGNS = {
  "background-332": { tradition: "occult", signs: {
    "The Thrush": ["dex", "spell-1528", 0],
    "The Lantern Bearer": ["wis", "spell-1585", 0],
    "The Newlyweds": ["cha", "spell-1463", 1],
    "The Bridge": ["con", "spell-1517", 1, "w"],
    "The Daughter": ["cha", "spell-1549", 0],
    "The Rider": ["str", "spell-1594", 1, "w"],
    "The Patriarch": ["str", "spell-1582", 0],
    "The Wagon": ["con", "spell-1711", 1, "w"],
    "The Pack": ["dex", "spell-1680", 1, "w"],
    "The Mother": ["wis", "spell-1469", 1, "w"],
    "The Star Gazer": ["int", "spell-1709", 1, "w"],
    "The Stranger": ["cha", "spell-1598", 0],
    "The Follower": ["int", "spell-1689", 0]
  } },
  "background-490": { tradition: "divine", signs: {
    "The Underworld Dragon": ["int", "spell-1565", 0],
    "The Swordswoman": ["dex", "spell-1994", 0],
    "The Sea Dragon": ["con", "spell-1755", 1, "w"],
    "The Swallow": ["dex", "spell-1580", 1],
    "The Ox": ["str", "spell-1442", 1],
    "The Sovereign Dragon": ["cha", "spell-1470", 1],
    "The Ogre": ["str", "spell-1524", 1],
    "The Forest Dragon": ["wis", "spell-1713", 0],
    "The Blossom": ["cha", "spell-1500", 1],
    "The Dog": ["con", "spell-1469", 1, "w"],
    "The Sky Dragon": ["int", "spell-1451", 1],
    "The Archer": ["dex", "spell-1709", 1]
  } }
};

// src/modules/character-builder/engine/types.ts
var ATTRIBUTES = ["str", "dex", "con", "int", "wis", "cha"];
var SKILL_ATTRIBUTE = {
  acrobatics: "dex",
  arcana: "int",
  athletics: "str",
  crafting: "int",
  deception: "cha",
  diplomacy: "cha",
  intimidation: "cha",
  medicine: "wis",
  nature: "wis",
  occultism: "int",
  performance: "cha",
  religion: "wis",
  society: "int",
  stealth: "dex",
  survival: "wis",
  thievery: "dex"
};
var SKILL_KEYS = Object.keys(SKILL_ATTRIBUTE);

// src/modules/character-builder/engine/skills.ts
var SKILL_SET = new Set(SKILL_KEYS);
var FEATURE_INCREASES = [
  { feature: "class-feature:class-feature-1016", name: "Stylish Tricks", slug: "stylish", levels: [3, 7, 15], options: ["skill:acrobatics"], subclassSkill: true },
  // "You also gain an additional skill increase, which you can apply only to Arcana, Nature, Occultism, or Religion" (Dark
  // Archive Remastered pg. 31).
  { feature: "class-feature:class-feature-1184", name: "Thaumaturgic Expertise", slug: "thaumaturgic", levels: [9], options: THAUMATURGE_SKILLS.map((s) => `skill:${s}`), subclassSkill: false },
  { feature: "class-feature:class-feature-1193", name: "Thaumaturgic Mastery", slug: "thaumaturgic", levels: [17], options: THAUMATURGE_SKILLS.map((s) => `skill:${s}`), subclassSkill: false }
];
var SKILL_INCREASE_CAP = [{ level: 15, rank: 4 }, { level: 7, rank: 3 }, { level: 1, rank: 2 }];
function skillRef(name) {
  const raw = name.trim();
  const lower2 = raw.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  if (SKILL_SET.has(lower2)) return `skill:${lower2}`;
  const lore = lower2.replace(/\s*lore$/, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  return `lore:${lore || "lore"}`;
}
var SKILL_LABEL = {
  acrobatics: tr("Acrobacia", "Acrobatics"),
  arcana: tr("Arcanismo", "Arcana"),
  athletics: tr("Atletismo", "Athletics"),
  crafting: tr("Of\xEDcio", "Crafting"),
  deception: tr("Engano", "Deception"),
  diplomacy: tr("Diplomacia", "Diplomacy"),
  intimidation: tr("Intimida\xE7\xE3o", "Intimidation"),
  medicine: tr("Medicina", "Medicine"),
  nature: tr("Natureza", "Nature"),
  occultism: tr("Ocultismo", "Occultism"),
  performance: "Performance",
  religion: tr("Religi\xE3o", "Religion"),
  society: tr("Sociedade", "Society"),
  stealth: tr("Furtividade", "Stealth"),
  survival: tr("Sobreviv\xEAncia", "Survival"),
  thievery: tr("Roubo", "Thievery")
};
var SAVE_LABEL = { perception: tr("Percep\xE7\xE3o", "Perception"), fortitude: tr("Fortitude", "Fortitude"), reflex: tr("Reflexos", "Reflex"), will: tr("Vontade", "Will") };
function loreName(ref, names = {}) {
  const key = ref.replace(/^lore:/, "");
  return names[key] ?? key.split("-").map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(" ");
}
var choiceSkills = (state, key) => {
  const choice = state.choices[key];
  return choice && "skills" in choice ? choice.skills : [];
};
function compileSkills(state, background, cls, intMod1, intGains, skillIncreaseLevels, pending, warnings, classArchetype, subclassTrained = [], featTrained = []) {
  const rank = Object.fromEntries(SKILL_KEYS.map((s) => [s, 0]));
  const lores = /* @__PURE__ */ new Map();
  const loreNames = {};
  const get = (ref) => ref.startsWith("skill:") ? rank[ref.slice(6)] ?? 0 : lores.get(ref) ?? 0;
  const trainedNow = () => [...SKILL_KEYS.filter((k) => rank[k] >= 1).map((k) => `skill:${k}`), ...[...lores].filter(([, r]) => r >= 1).map(([k]) => k)];
  const set = (ref, value) => {
    if (ref.startsWith("skill:")) {
      const key = ref.slice(6);
      if (SKILL_SET.has(key)) rank[key] = value;
    } else lores.set(ref, value);
  };
  const slots = [];
  const automatic = [];
  let overlaps = 0;
  const overlapRefs = [];
  const train = (ref, source, auto) => {
    if (get(ref) >= 1) {
      overlaps += 1;
      overlapRefs.push(ref);
      return;
    }
    set(ref, 1);
    if (auto) automatic.push({ ref, source });
  };
  for (const name of background?.background?.skills ?? []) {
    const ref = skillRef(name);
    if (ref.startsWith("lore:")) loreNames[ref.slice(5)] = name.replace(/\s*Lore$/i, "");
    train(ref, background?.name ?? "", true);
  }
  const bgOptions = backgroundSkillOptions(background);
  if (bgOptions) {
    const key = "background-skill";
    const chosen = choiceSkills(state, key).filter((s) => bgOptions.includes(s)).slice(0, 1);
    slots.push({ key, label: tr(`${background.name}: per\xEDcia`, `${background.name}: skill`), level: 1, count: 1, options: bgOptions, kind: "train", chosen });
    for (const ref of chosen) train(ref, background.name, true);
  }
  for (const skill of cls?.class?.trainedSkills?.fixed ?? []) train(skillRef(skill), cls?.name ?? "", true);
  for (const t of subclassTrained) train(t.ref, t.source, true);
  const loreGrant = backgroundLoreGrant(background);
  let backgroundLores = [];
  if (backgroundLoreChoice(background)) {
    const key = "lore-background";
    const count = loreGrant?.lores ?? 1;
    const chosen = choiceSkills(state, key).filter((s) => s.startsWith("lore:")).slice(0, count);
    backgroundLores = chosen;
    slots.push({ key, label: tr(`${background.name}: Lore`, `${background.name}: Lore`), level: 1, count, options: [], loreOnly: true, kind: "train", chosen });
    for (const ref of chosen) train(ref, background.name, false);
  }
  ;
  (cls?.class?.trainedSkills?.choices ?? []).forEach((options, i) => {
    const key = `class-skill-${i + 1}`;
    const chosen = choiceSkills(state, key).slice(0, 1);
    slots.push({ key, label: tr(`${cls?.name}: per\xEDcia \xE0 escolha`, `${cls?.name}: skill choice`), level: 1, count: 1, options: options.map(skillRef), kind: "train", chosen });
    if (chosen[0] && !options.map(skillRef).includes(chosen[0])) {
      warnings.push({ code: "SKILL_NOT_ALLOWED", level: "warn", ref: key, message: tr("Per\xEDcia fora das op\xE7\xF5es da classe.", "Skill outside the class options.") });
    }
    for (const ref of chosen) train(ref, cls?.name ?? "", false);
  });
  if (classArchetype === PALATINE_DETECTIVE) {
    const key = "skills-esoterica";
    const options = ["skill:occultism", "skill:religion"];
    const chosen = choiceSkills(state, key).filter((s) => options.includes(s)).slice(0, 1);
    slots.push({ key, label: "Esoterica", level: 1, count: 1, options, kind: "train", chosen });
    if (chosen[0]) train(chosen[0], "Esoterica", false);
  }
  const methodology = cls?.name === "Investigator" && classArchetype !== PALATINE_DETECTIVE ? state.choices["class-choice:methodology"] : void 0;
  if (methodology && "id" in methodology && EMPIRICISM.has(methodology.id)) {
    const key = "skills-empiricism";
    const chosen = choiceSkills(state, key).filter((s) => INT_SKILLS.includes(s) || s.startsWith("lore:")).slice(0, 1);
    slots.push({ key, label: tr("Empiricism: per\xEDcia de Intelig\xEAncia", "Empiricism: Intelligence-based skill"), level: 1, count: 1, options: INT_SKILLS, kind: "train", chosen, blocked: trainedNow() });
    for (const ref of chosen) train(ref, "Empiricism", false);
  }
  if (cls) {
    const base2 = cls.class?.trainedSkills?.additional ?? 0;
    const additional = base2 + intMod1;
    const count = Math.max(0, additional) + overlaps;
    const chosen = choiceSkills(state, "skills-1");
    const sources = [
      { kind: "class", n: base2 },
      { kind: "int", n: Math.max(intMod1, -base2) },
      ...overlaps ? [{ kind: "overlap", n: overlaps, refs: [...overlapRefs] }] : []
    ];
    slots.push({ key: "skills-1", label: tr("Per\xEDcias treinadas", "Trained skills"), level: 1, count, options: [], kind: "train", chosen, sources, blocked: trainedNow() });
    for (const ref of chosen.slice(0, count)) train(ref, "", false);
  }
  const dedication = state.choices["class-feat-2"];
  const hasDedication = classArchetype && state.level >= 2 && dedication && "id" in dedication && dedication.id === CLASS_ARCHETYPES[classArchetype]?.dedication;
  let warfareLore = false;
  if (hasDedication) {
    const skill = state.choices["class-feat-2/choice:skill"];
    let ref;
    if (classArchetype === WAR_MAGE) ref = "lore:warfare";
    if (classArchetype === BLOODRAGER && skill && "value" in skill && ["arcana", "religion"].includes(skill.value)) ref = skillRef(skill.value);
    if (ref) {
      warfareLore = classArchetype === WAR_MAGE;
      const label = warfareLore ? "War Mage Dedication" : "Bloodrager Dedication";
      if (get(ref) === 0) train(ref, label, true);
      else {
        const key = "skills-dedication-2";
        const chosen = choiceSkills(state, key);
        const valid = chosen.filter((s) => (!warfareLore || s.startsWith("lore:")) && get(s) === 0);
        slots.push({ key, label, level: 2, count: 1, kind: "train", options: [], loreOnly: warfareLore, chosen });
        if (valid[0]) train(valid[0], label, false);
        if (chosen.length && !valid.length) warnings.push({
          code: "SKILL_NOT_ALLOWED",
          level: "warn",
          ref: key,
          message: tr("Escolha um novo treino para a dedica\xE7\xE3o.", "Choose a new trained skill for your dedication.")
        });
      }
    }
  }
  const intSlots = [];
  for (const [level, gain] of Object.entries(intGains)) {
    const key = `skills-int-${level}`;
    const slot = { key, label: tr(`Per\xEDcia pela INT (n\xEDvel ${level})`, `Skill from INT (level ${level})`), level: Number(level), count: gain, options: [], kind: "train", chosen: choiceSkills(state, key) };
    slots.push(slot);
    intSlots.push(slot);
  }
  intSlots.sort((a, b) => a.level - b.level);
  const intTrainUpTo = (level) => {
    while (intSlots.length && intSlots[0].level <= level) {
      const slot = intSlots.shift();
      slot.blocked = trainedNow();
      for (const ref of slot.chosen.slice(0, slot.count)) {
        if (get(ref) >= 1) {
          warnings.push({ code: "SKILL_TRAIN_WASTED", level: "warn", ref: slot.key, message: tr(
            `${slot.label}: ${ref.replace(/^\w+:/, "")} j\xE1 estava treinada neste n\xEDvel; o treino da INT \xE9 uma per\xEDcia nova (Player Core pg. 29).`,
            `${slot.label}: ${ref.replace(/^\w+:/, "")} was already trained at this level; the INT training is a new skill (Player Core pg. 29).`
          ) });
        } else set(ref, 1);
      }
    }
  };
  const featLores = [];
  const masteries = featTrained.filter((t) => t.mastery && t.level <= state.level);
  const resolvedFeatTrained = featTrained.filter((t) => !t.mastery).flatMap((t) => {
    if (!t.loreKey) return [t];
    if (t.level > state.level) return [];
    const chosen = choiceSkills(state, t.loreKey).filter((x) => x.startsWith("lore:")).slice(0, 1);
    slots.push({ key: t.loreKey, label: tr(`${t.source}: Lore (n\xEDvel ${t.level})`, `${t.source}: Lore (level ${t.level})`), level: t.level, count: 1, options: [], loreOnly: true, kind: "train", chosen });
    if (!chosen.length) return [];
    featLores.push({ ref: chosen[0], level: t.level, source: t.source, increases: t.increases ?? [] });
    return [{ ref: chosen[0], level: t.level, source: t.source }];
  });
  const pendingFeatTraining = [...resolvedFeatTrained].filter((t) => t.level <= state.level).sort((a, b) => a.level - b.level);
  const featTrainUpTo = (level) => {
    while (pendingFeatTraining.length && pendingFeatTraining[0].level <= level) {
      const t = pendingFeatTraining.shift();
      if (t.exact) {
        const need = t.raiseTo ? 1 : 0;
        if (get(t.ref) === need) set(t.ref, need + 1);
        else warnings.push({ code: "SKILL_TRAIN_WASTED", level: "warn", ref: t.exact, message: need ? tr(`${t.source}: ${t.ref.replace(/^\w+:/, "")} precisa estar treinada, e s\xF3 treinada, para subir a perita.`, `${t.source}: ${t.ref.replace(/^\w+:/, "")} must be trained, and only trained, to become expert.`) : tr(`${t.source}: ${t.ref.replace(/^\w+:/, "")} j\xE1 estava treinada; escolha uma per\xEDcia nova.`, `${t.source}: ${t.ref.replace(/^\w+:/, "")} was already trained; choose a new skill.`) });
      } else if (t.raiseTo && get(t.ref) < t.raiseTo) set(t.ref, t.raiseTo);
      else if (t.swapKey && t.swapLore && get(t.ref) > 0) {
        const top = t.raiseTo ?? 1;
        const chosen = choiceSkills(state, t.swapKey).filter((ref) => ref.startsWith("lore:")).slice(0, 1);
        slots.push({ key: t.swapKey, label: tr(`${t.source}: outro Lore (Warfare Lore j\xE1 tem o rank)`, `${t.source}: another Lore (Warfare Lore already has the rank)`), level: t.level, count: 1, options: [], loreOnly: true, kind: "train", chosen });
        for (const ref of chosen) {
          if (get(ref) >= top) warnings.push({ code: "SKILL_TRAIN_WASTED", level: "warn", ref: t.swapKey, message: tr(`${t.source}: o Lore ${loreName(ref)} j\xE1 tem esse rank; escolha outro.`, `${t.source}: ${loreName(ref)} Lore already has that rank; choose another.`) });
          else set(ref, get(ref) + 1);
        }
      } else if (!t.free && get(t.ref) === 0) set(t.ref, 1);
      else if (t.expertIfTrained && get(t.ref) === 1) set(t.ref, 2);
      else if (t.swapKey && t.oneOf?.some((ref) => get(ref) === 0)) {
        const left = t.oneOf.filter((ref) => get(ref) === 0).map((ref) => ref.replace(/^\w+:/, "")).join(", ");
        warnings.push({ code: "SKILL_TRAIN_WASTED", level: "warn", ref: t.swapKey, message: tr(`${t.source}: ${t.ref.replace(/^\w+:/, "")} j\xE1 estava treinada; escolha ${left}.`, `${t.source}: ${t.ref.replace(/^\w+:/, "")} was already trained; choose ${left}.`) });
      } else if (t.swapKey) {
        const blocked = trainedNow();
        const chosen = choiceSkills(state, t.swapKey).slice(0, 1);
        slots.push({ key: t.swapKey, label: t.free ? tr(`${t.source}: per\xEDcia \xE0 escolha`, `${t.source}: skill of your choice`) : tr(`${t.source}: per\xEDcia \xE0 escolha (j\xE1 treinado em ${t.ref.replace(/^\w+:/, "")})`, `${t.source}: skill of your choice (already trained in ${t.ref.replace(/^\w+:/, "")})`), level: t.level, count: 1, options: [], kind: "train", chosen, blocked });
        for (const ref of chosen) {
          if (get(ref) >= 1) warnings.push({ code: "SKILL_TRAIN_WASTED", level: "warn", ref: t.swapKey, message: tr(`${t.source}: ${ref.replace(/^\w+:/, "")} j\xE1 estava treinada; escolha uma per\xEDcia nova.`, `${t.source}: ${ref.replace(/^\w+:/, "")} was already trained; choose a new skill.`) });
          else set(ref, 1);
        }
      }
    }
  };
  const increases = skillIncreaseLevels.map((level) => ({ level, key: `skill-increase-${level}`, label: tr(`Aumento de per\xEDcia (n\xEDvel ${level})`, `Skill increase (level ${level})`), options: [] }));
  for (const extra of FEATURE_INCREASES) {
    if (!(cls?.class?.features ?? []).some((f) => f.id === extra.feature)) continue;
    const options = [.../* @__PURE__ */ new Set([...extra.options, ...extra.subclassSkill ? subclassTrained.map((t) => t.ref) : []])];
    for (const level of extra.levels) increases.push({ level, key: `skill-increase-${level}-${extra.slug}`, label: tr(`${extra.name} (n\xEDvel ${level})`, `${extra.name} (level ${level})`), options });
  }
  for (const level of loreGrant?.increases ?? []) {
    for (const ref of backgroundLores) increases.push({ level, key: `auto:${ref}`, label: background.name, options: [ref], auto: true });
  }
  for (const fl of featLores) {
    for (const level of fl.increases) increases.push({ level: Math.max(level, fl.level), key: `auto:${fl.ref}`, label: fl.source, options: [fl.ref], auto: true });
  }
  for (const t of masteries) for (const [from, name] of [[2, tr("de perito a mestre", "from expert to master")], [1, tr("de treinado a perito", "from trained to expert")]]) {
    increases.push({ level: t.level, key: `${t.mastery}/choice:mastery-${from}`, label: `${t.source}: ${name}`, options: t.masteryOptions ?? [], from });
  }
  if (cls?.name === "Commander" || warfareLore) increases.unshift(...[3, 7, 15].map((level) => ({ level, key: "auto:lore:warfare", label: "Warfare Lore", options: ["lore:warfare"], auto: true })));
  increases.sort((a, b) => a.level - b.level);
  for (const { level, key, label, options, loreOnly, auto, from } of increases) {
    if (level > state.level) break;
    featTrainUpTo(level);
    intTrainUpTo(level);
    if (auto) {
      const cap3 = SKILL_INCREASE_CAP.find((c) => level >= c.level)?.rank ?? 2;
      if (get(options[0]) >= cap3) {
        warnings.push({ code: "SKILL_RANK_CAP", level: "warn", ref: `skill-increase-${level}`, message: tr(`${label}: o aumento autom\xE1tico do n\xEDvel ${level} se perdeu, porque o Lore j\xE1 est\xE1 no teto do n\xEDvel. Use o aumento da classe em outra per\xEDcia.`, `${label}: the automatic increase at level ${level} was lost because the Lore is already at the level's cap. Use the class increase on another skill.`) });
      } else set(options[0], get(options[0]) + 1);
      continue;
    }
    const cap2 = SKILL_INCREASE_CAP.find((c) => level >= c.level)?.rank ?? 2;
    const atCap = (ref) => get(ref) >= cap2 || from !== void 0 && get(ref) !== from;
    const blocked = [...SKILL_KEYS.map((k) => `skill:${k}`), ...lores.keys()].filter(atCap);
    const picked = choiceSkills(state, key).slice(0, 1);
    const chosen = picked.filter((ref) => !atCap(ref));
    for (const ref of picked.filter(atCap)) {
      const next = Math.min(4, get(ref) + 1);
      const name = ref.replace(/^\w+:/, "");
      if (from !== void 0) {
        warnings.push({ code: "SKILL_NOT_ALLOWED", level: "warn", ref: key, message: tr(`${label}: ${name} n\xE3o est\xE1 nesse rank; escolha outra per\xEDcia.`, `${label}: ${name} is not at that rank; choose another skill.`) });
        continue;
      }
      warnings.push({ code: "SKILL_RANK_CAP", level: "warn", ref: key, message: next > 4 || get(ref) >= 4 ? tr(`${label}: ${name} j\xE1 \xE9 lend\xE1ria; escolha outra per\xEDcia.`, `${label}: ${name} is already legendary; choose another skill.`) : tr(
        `${label}: ${name} n\xE3o sobe no n\xEDvel ${level} \u2014 ${next === 3 ? "mestre s\xF3 a partir do 7\xBA" : "lend\xE1rio s\xF3 a partir do 15\xBA"} (Player Core pg. 164). Escolha outra per\xEDcia.`,
        `${label}: ${name} can't go up at level ${level} \u2014 ${next === 3 ? "master only from 7th" : "legendary only from 15th"} (Player Core pg. 164). Choose another skill.`
      ) });
    }
    slots.push({ key, label, level, count: 1, options, kind: "increase", chosen, ...blocked.length ? { blocked } : {}, ...loreOnly ? { loreOnly } : {} });
    for (const ref of chosen) {
      if ((options.length || loreOnly) && !options.includes(ref)) {
        warnings.push({ code: "SKILL_NOT_ALLOWED", level: "warn", ref: key, message: tr(`${label}: per\xEDcia fora das op\xE7\xF5es.`, `${label}: skill outside the options.`) });
      }
      set(ref, Math.min(4, get(ref) + 1));
    }
  }
  featTrainUpTo(20);
  intTrainUpTo(20);
  if (warfareLore) {
    const rank2 = 1 + [3, 7, 15].filter((l) => state.level >= l).length;
    set("lore:warfare", Math.max(rank2, get("lore:warfare")));
  }
  for (const [lvl, count] of Object.entries(state.manual.extraSkillIncreases ?? {})) {
    const level = Number(lvl);
    if (level > state.level) continue;
    for (let i = 1; i <= count; i++) {
      const key = `skill-increase-${level}-extra-${i}`;
      const chosen = choiceSkills(state, key).slice(0, 1);
      slots.push({ key, label: tr(`Aumento extra (n\xEDvel ${level}, ajuste)`, `Extra increase (level ${level}, adjustment)`), level, count: 1, options: [], kind: "increase", chosen });
      for (const ref of chosen) set(ref, Math.min(4, get(ref) + 1));
    }
    warnings.push({ code: "MANUAL_SKILL", level: "info", ref: "manual", message: tr(`${count} aumento(s) de per\xEDcia extra(s) \xE0 m\xE3o no n\xEDvel ${level}.`, `${count} extra skill increase(s) by hand at level ${level}.`) });
  }
  for (const slot of slots) {
    const missing = slot.count - Math.min(slot.count, slot.chosen.length);
    if (missing > 0) pending.push({ key: slot.key, label: slot.label, level: slot.level, missing });
    if (slot.chosen.length > slot.count) {
      warnings.push({ code: "SKILL_TOO_MANY", level: "warn", ref: slot.key, message: tr(`${slot.label}: escolhas a mais foram ignoradas.`, `${slot.label}: extra choices were ignored.`) });
    }
  }
  return {
    result: {
      rank,
      lores: [...lores].filter(([, r]) => r > 0).map(([key, r]) => ({ key, name: loreName(key, loreNames), rank: r }))
    },
    slots,
    automatic,
    languageSlots: Math.max(0, intMod1) + Object.values(intGains).reduce((a, b) => a + b, 0)
  };
}
var BACKGROUND_LORES = { "reborn soul": { lores: 2, increases: [3, 7, 15] } };
var ORDER_SKILLS = {
  animal: "athletics",
  leaf: "diplomacy",
  storm: "acrobatics",
  untamed: "intimidation",
  wild: "intimidation",
  flame: "acrobatics",
  stone: "crafting",
  wave: "medicine",
  // Variantes de Leaf com perícia própria (Severed at the Root pg. 72).
  cultivation: "crafting",
  spore: "intimidation"
};
var METHODOLOGY_SKILLS = { "alchemical sciences": "crafting", "forensic medicine": "medicine", interrogation: "diplomacy" };
var subclassSkill = (entry2) => entry2?.type === "druidic-order" ? ORDER_SKILLS[entry2.name.toLowerCase()] : entry2?.type === "methodology" ? METHODOLOGY_SKILLS[entry2.name.toLowerCase()] : void 0;
var EMPIRICISM = /* @__PURE__ */ new Set(["methodology:methodology-6", "methodology:methodology-2"]);
var INT_SKILLS = ["skill:arcana", "skill:crafting", "skill:occultism", "skill:society"];
var FEAT_LORES = {
  "additional lore": { increases: [3, 7, 15] },
  // "You gain the Additional Lore feat for a topic the spirit knew in life" (Final Union, Impossible Magic pg. 41).
  "final union": { increases: [3, 7, 15] }
};
var featLoreGrant = (feat) => FEAT_LORES[feat.name.toLowerCase()];
var backgroundLoreGrant = (background) => background && (BACKGROUND_LORES[background.name.toLowerCase()] ?? (EXTRA[background.aon?.id]?.lores ? { lores: EXTRA[background.aon.id].lores, increases: [] } : void 0));
function backgroundSkillOptions(background) {
  const rules = background?.rules ?? [];
  const set = rules.find((r) => r.key === "ChoiceSet" && r.flag === "skill" && Array.isArray(r.choices));
  const trains2 = rules.some((r) => r.key === "ActiveEffectLike" && r.mode === "upgrade" && r.value === 1 && r.path === "system.skills.{item|flags.system.rulesSelections.skill}.rank");
  if (!set || !trains2) return void 0;
  const options = set.choices.map((c) => typeof c.value === "string" && SKILL_SET.has(c.value) ? `skill:${c.value}` : "").filter(Boolean);
  return options.length ? options : void 0;
}
function backgroundLoreChoice(background) {
  if (!background) return false;
  if (backgroundLoreGrant(background)) return true;
  if ((background.background?.skills ?? []).some((n) => /lore/i.test(n))) return false;
  return (background.unsupported ?? []).some((u) => /^Lore\b/i.test(u.trim()) || /\bLore for\b/i.test(u));
}

// src/modules/character-builder/engine/eidolon.ts
var ATTRIBUTES2 = ["str", "dex", "con", "int", "wis", "cha"];
var attributeLabels = [
  canonicalCompanionText("For\xE7a", "Strength"),
  canonicalCompanionText("Destreza", "Dexterity"),
  canonicalCompanionText("Constitui\xE7\xE3o", "Constitution"),
  canonicalCompanionText("Intelig\xEAncia", "Intelligence"),
  canonicalCompanionText("Sabedoria", "Wisdom"),
  canonicalCompanionText("Carisma", "Charisma")
];
var skillAttributes = {
  acrobatics: "dex",
  arcana: "int",
  athletics: "str",
  crafting: "int",
  deception: "cha",
  diplomacy: "cha",
  intimidation: "cha",
  medicine: "wis",
  nature: "wis",
  occultism: "int",
  performance: "cha",
  religion: "wis",
  society: "int",
  stealth: "dex",
  survival: "wis",
  thievery: "dex"
};
var traditions = { arcane: "arcana", divine: "religion", occult: "occultism", primal: "nature" };
var boostLevels = [5, 10, 15, 20];
var physicalDamage = ["bludgeoning", "piercing", "slashing"];
var damageLabels = [canonicalCompanionText("Contundente", "Bludgeoning"), canonicalCompanionText("Perfurante", "Piercing"), canonicalCompanionText("Cortante", "Slashing")];
var energyTypes = ["acid", "cold", "electricity", "fire"];
var energyLabels = [canonicalCompanionText("\xC1cido", "Acid"), canonicalCompanionText("Frio", "Cold"), canonicalCompanionText("Eletricidade", "Electricity"), canonicalCompanionText("Fogo", "Fire")];
var DAMAGE_LABEL = {
  ...Object.fromEntries(physicalDamage.map((type, i) => [type, damageLabels[i]])),
  ...Object.fromEntries(energyTypes.map((type, i) => [type, energyLabels[i]])),
  poison: canonicalCompanionText("Veneno", "Poison"),
  sonic: canonicalCompanionText("S\xF4nico", "Sonic"),
  spirit: canonicalCompanionText("Esp\xEDrito", "Spirit"),
  vitality: canonicalCompanionText("Vitalidade", "Vitality"),
  void: canonicalCompanionText("V\xE1cuo", "Void"),
  force: canonicalCompanionText("For\xE7a m\xE1gica", "Force"),
  mental: canonicalCompanionText("Mental", "Mental")
};
var BREATH_BY_TRADITION = { arcane: "force", divine: "spirit", occult: "mental" };
var DEFENSE_LABEL = {
  physical: canonicalCompanionText("F\xEDsico", "Physical"),
  critical: canonicalCompanionText("Acertos cr\xEDticos", "Critical hits"),
  precision: canonicalCompanionText("Precis\xE3o", "Precision"),
  water: canonicalCompanionText("\xC1gua", "Water"),
  area: canonicalCompanionText("Dano em \xE1rea", "Area damage")
};
function defenseList(values) {
  if (!values.size) return null;
  const list = (side) => [...values].map(([type, n]) => `${side(DEFENSE_LABEL[type] ?? DAMAGE_LABEL[type]).toLowerCase()} ${n}`).join(", ");
  return { pt: list(portugueseCompanionText), en: list((en) => en) };
}
var primaryProfiles = {
  disarm: { die: 8, traits: ["disarm"] },
  nonlethal: { die: 8, traits: ["nonlethal"] },
  shove: { die: 8, traits: ["shove"] },
  trip: { die: 8, traits: ["trip"] },
  fatal: { die: 6, traits: ["fatal d10"] },
  forceful: { die: 6, traits: ["forceful", "sweep"] },
  deadly: { die: 6, traits: ["deadly d8", "finesse"] }
};
var primaryLabels = [
  canonicalCompanionText("d8 \xB7 Desarmar", "d8 \xB7 Disarm"),
  canonicalCompanionText("d8 \xB7 N\xE3o letal", "d8 \xB7 Nonlethal"),
  canonicalCompanionText("d8 \xB7 Empurrar", "d8 \xB7 Shove"),
  canonicalCompanionText("d8 \xB7 Derrubar", "d8 \xB7 Trip"),
  canonicalCompanionText("d6 \xB7 Fatal d10", "d6 \xB7 Fatal d10"),
  canonicalCompanionText("d6 \xB7 Poderoso e Varredura", "d6 \xB7 Forceful and Sweep"),
  canonicalCompanionText("d6 \xB7 Mortal d8 e Acuidade", "d6 \xB7 Deadly d8 and Finesse")
];
function resolve(type, typeName) {
  const id = Number(type?.match(/^(?:eidolon:)?(?:eidolon-)?(\d+)$/)?.[1]);
  const byName = Object.entries(EIDOLONS).find(([, profile2]) => profile2[1].toLowerCase() === (typeName ?? type ?? "").toLowerCase().replace(/ eidolon$/, ""));
  const modernId = id >= 1 && id <= 11 ? id + (id <= 8 ? 14 : 15) : id || Number(byName?.[0]);
  const profile = EIDOLONS[modernId];
  return profile && { id: modernId, profile, legacy: id >= 1 && id <= 11 };
}
function valueOf4(choices, key) {
  const choice = choices[key];
  return choice && "value" in choice ? choice.value : void 0;
}
function eidolonGrantedSkills(type, choices, typeName) {
  const entry2 = resolve(type, typeName);
  if (!entry2) return [];
  const tradition = entry2.legacy ? "arcane" : valueOf4(choices, "tradition") ?? "";
  return entry2.id === 21 && traditions[tradition] ? [...entry2.profile[3], traditions[tradition]] : entry2.profile[3];
}
function eidolonAttackTraits(choices, advanced) {
  const primary = primaryProfiles[valueOf4(choices, "primary") ?? ""];
  const extra = advanced ? valueOf4(choices, "advanced-weaponry-trait") : void 0;
  return primary && /* @__PURE__ */ new Set([...primary.traits, "agile", "finesse", ...extra ? [extra] : []]);
}
var MORTAL_LANGUAGE = "mortal";
function eidolonLanguages(type, choices, typeName) {
  const id = resolve(type, typeName)?.id ?? 0;
  const language = MORTAL_SPEAKERS.includes(id) ? MORTAL_LANGUAGE : id === 12 ? ELEMENT_LANGUAGES[valueOf4(choices, "element") ?? ""] : LANGUAGES[id];
  return language ? [language] : [];
}
function compileEidolon(input) {
  const { level, choices, archetype } = input;
  const entry2 = resolve(input.type, input.typeName);
  const options = [];
  const notes = [];
  if (!entry2) {
    if (input.type) notes.push(canonicalCompanionText("O tipo deste eidolon n\xE3o tem um bloco conferido.", "This eidolon type has no verified stat block."));
    return { options, notes };
  }
  const { id, profile, legacy } = entry2;
  const [, , baseAttributes, , sense, smallAllowed, abilities, legacyForms] = profile;
  const selected = (key, label, values, labels = values, ownDefault) => {
    const answered = input.defaults?.[key];
    const defaultValue = answered && values.includes(answered) ? answered : ownDefault;
    options.push({ key, label, values: values.map((value, index) => ({ value, label: labels[index] })), required: defaultValue === void 0, defaultValue });
    const current = valueOf4(choices, key);
    return current && values.includes(current) ? current : defaultValue;
  };
  const form = legacy && legacyForms ? selected("form", canonicalCompanionText("Forma", "Form"), legacyForms.map(([name]) => name)) : selected("form", canonicalCompanionText("Atributo-chave", "Key attribute"), ["str", "dex"], attributeLabels);
  const initial = legacy && legacyForms ? legacyForms.find(([name]) => name === form)?.slice(1) : form && PUBLISHED_FORMS[id]?.[form] || form && [form === "str" ? 4 : 2, form === "dex" ? 4 : 2, ...baseAttributes];
  const size = smallAllowed ? selected("size", canonicalCompanionText("Tamanho", "Size"), ["medium", "small"], [canonicalCompanionText("M\xE9dio", "Medium"), canonicalCompanionText("Pequeno", "Small")], "medium") : "medium";
  const dragon2 = id === 21 && !legacy;
  const dragonTradition = dragon2 ? selected("tradition", canonicalCompanionText("Tradi\xE7\xE3o do drag\xE3o", "Dragon tradition"), Object.keys(traditions), [
    canonicalCompanionText("Arcana", "Arcane"),
    canonicalCompanionText("Divina", "Divine"),
    canonicalCompanionText("Oculta", "Occult"),
    canonicalCompanionText("Primal", "Primal")
  ]) : void 0;
  const element = id === 12 ? selected("element", canonicalCompanionText("N\xFAcleo elemental", "Elemental Core"), ["air", "earth", "fire", "metal", "water", "wood"], [
    canonicalCompanionText("Ar", "Air"),
    canonicalCompanionText("Terra", "Earth"),
    canonicalCompanionText("Fogo", "Fire"),
    canonicalCompanionText("Metal", "Metal"),
    canonicalCompanionText("\xC1gua", "Water"),
    canonicalCompanionText("Madeira", "Wood")
  ]) : void 0;
  const strikeNames = [canonicalCompanionText("Golpe prim\xE1rio", "Primary Strike"), canonicalCompanionText("Golpe secund\xE1rio", "Secondary Strike")];
  const attackKeys = ["primary", "secondary"];
  const primary = selected("primary", canonicalCompanionText("Perfil do golpe prim\xE1rio", "Primary Strike profile"), Object.keys(primaryProfiles), primaryLabels);
  const chosenDamage = attackKeys.map((key, index) => selected(`${key}-damage`, strikeNames[index], physicalDamage, damageLabels));
  const activeFeats = new Set([...input.feats ?? [], ...input.links ?? []].map((feat) => feat.toLowerCase().replace("\u2019", "'")));
  const has2 = (name) => activeFeats.has(name.toLowerCase());
  const hasInitial = !archetype || has2("Initial Eidolon Ability");
  const advancedAttack = has2("Advanced Weaponry") ? selected(
    "advanced-weaponry-attack",
    canonicalCompanionText("Golpe de Armamento Avan\xE7ado", "Advanced Weaponry Strike"),
    attackKeys,
    strikeNames
  ) : void 0;
  const advancedTrait = has2("Advanced Weaponry") ? selected(
    "advanced-weaponry-trait",
    canonicalCompanionText("Tra\xE7o de Armamento Avan\xE7ado", "Advanced Weaponry trait"),
    ["disarm", "grapple", "nonlethal", "shove", "trip", "versatile b", "versatile p", "versatile s"],
    [
      canonicalCompanionText("Desarmar", "Disarm"),
      canonicalCompanionText("Agarrar", "Grapple"),
      canonicalCompanionText("N\xE3o letal", "Nonlethal"),
      canonicalCompanionText("Empurrar", "Shove"),
      canonicalCompanionText("Derrubar", "Trip"),
      canonicalCompanionText("Vers\xE1til C", "Versatile B"),
      canonicalCompanionText("Vers\xE1til P", "Versatile P"),
      canonicalCompanionText("Vers\xE1til Cte", "Versatile S")
    ]
  ) : void 0;
  const energyAttack = has2("Energy Heart") ? selected(
    "energy-heart-attack",
    canonicalCompanionText("Golpe de Cora\xE7\xE3o de Energia", "Energy Heart Strike"),
    attackKeys,
    strikeNames
  ) : void 0;
  const energy = has2("Energy Heart") ? selected(
    "energy-heart-type",
    canonicalCompanionText("Energia de Cora\xE7\xE3o de Energia", "Energy Heart damage"),
    energyTypes,
    energyLabels
  ) : void 0;
  const dualEnergy = has2("Dual Energy Heart") && energy ? selected(
    "dual-energy-heart-type",
    canonicalCompanionText("Segunda energia de Cora\xE7\xE3o de Energia Duplo", "Dual Energy Heart\u2019s second damage type"),
    energyTypes.filter((type) => type !== energy),
    energyLabels.filter((_, index) => energyTypes[index] !== energy)
  ) : void 0;
  const rangedDamage = has2("Ranged Combatant") ? selected(
    "ranged-damage",
    canonicalCompanionText("Dano do golpe \xE0 dist\xE2ncia", "Ranged Strike damage"),
    [...physicalDamage, ...energyTypes, "spirit", "vitality", "void"],
    [...damageLabels, ...energyLabels, canonicalCompanionText("Esp\xEDrito", "Spirit"), canonicalCompanionText("Vitalidade", "Vitality"), canonicalCompanionText("V\xE1cuo", "Void")]
  ) : void 0;
  const dualStudy = has2("Dual Studies") ? selected(
    "dual-studies-skill",
    canonicalCompanionText("Per\xEDcia do eidolon em Estudos Duplos", "Eidolon skill from Dual Studies"),
    [...SKILL_KEYS],
    SKILL_KEYS.map((skill) => SKILL_LABEL[skill])
  ) : void 0;
  const typed = (key, label, types) => selected(key, label, types, types.map((type) => DAMAGE_LABEL[type]));
  const breathArea = dragon2 && hasInitial ? selected(
    "dragon-breath-area",
    canonicalCompanionText("\xC1rea do Dragon Breath", "Dragon Breath area"),
    ["line", "cone"],
    [canonicalCompanionText("Linha de 60 p\xE9s", "60-foot line"), canonicalCompanionText("Cone de 30 p\xE9s", "30-foot cone")]
  ) : void 0;
  const breathDamage = dragon2 && hasInitial ? typed("dragon-breath-damage", canonicalCompanionText("Dano do Dragon Breath", "Dragon Breath damage"), [
    ...energyTypes,
    "piercing",
    "poison",
    "void",
    ...BREATH_BY_TRADITION[dragonTradition ?? ""] ? [BREATH_BY_TRADITION[dragonTradition]] : []
  ]) : void 0;
  const wrath = has2("Eidolon's Wrath") ? typed(
    "eidolons-wrath-damage",
    canonicalCompanionText("Dano do eidolon\u2019s wrath", "Eidolon\u2019s wrath damage"),
    [...energyTypes, "sonic", "spirit", "vitality", "void"]
  ) : void 0;
  const hasVersatile = hasInitial && (element === "metal" || id === 19 && !legacy);
  const versatileAttack = hasVersatile ? selected("versatile-attack", canonicalCompanionText("Golpe vers\xE1til da habilidade inicial", "Initial ability\u2019s versatile Strike"), attackKeys, strikeNames) : void 0;
  const versatileDamage = hasVersatile ? selected(
    "versatile-damage",
    canonicalCompanionText("Dano vers\xE1til da habilidade inicial", "Initial ability\u2019s versatile damage"),
    physicalDamage,
    damageLabels
  ) : void 0;
  const boosts = boostLevels.filter((milestone) => level >= milestone).map((milestone) => {
    const key = `boosts-${milestone}`;
    options.push({
      key,
      label: canonicalCompanionText(`Aumentos do n\xEDvel ${milestone}`, `Level ${milestone} boosts`),
      required: true,
      multi: true,
      count: 4,
      values: ATTRIBUTES2.map((attribute, index) => ({ value: attribute, label: attributeLabels[index] }))
    });
    const choice = choices[key];
    return choice && "boosts" in choice ? [...new Set(choice.boosts)].filter((attr) => ATTRIBUTES2.includes(attr)).slice(0, 4) : [];
  });
  const transcendence = level >= 17 && !archetype ? selected(
    "transcendence",
    canonicalCompanionText("Atributo da transcend\xEAncia", "Transcendence attribute"),
    [...ATTRIBUTES2],
    attributeLabels
  ) : void 0;
  if (!initial) return { options, notes };
  const attributes = Object.fromEntries(ATTRIBUTES2.map((attr, index) => [attr, initial[index]]));
  const strengthForm = attributes.str === 4;
  if (archetype && level < 5) attributes[strengthForm ? "str" : "dex"]--;
  const partial = /* @__PURE__ */ new Set();
  for (const [index, milestone] of boosts.entries()) {
    if (index === 3 && transcendence) attributes[transcendence]++;
    for (const attr of milestone) {
      if (attributes[attr] < 4 || partial.delete(attr)) attributes[attr]++;
      else partial.add(attr);
    }
  }
  if (transcendence && level < 20) attributes[transcendence]++;
  const proficiency = (rank) => 2 * rank + (rank && !input.proficiencyWithoutLevel ? level : 0);
  const expertCombat = has2("Expert Combat Eidolon");
  const attackRank = archetype ? expertCombat ? 2 : 1 : level >= 13 ? 3 : level >= 5 ? 2 : 1;
  const defenseRank = archetype ? expertCombat && archetype.unarmored >= 2 ? 2 : 1 : level >= 19 ? 3 : level >= 11 ? 2 : 1;
  const specialization = archetype ? expertCombat && archetype.weaponSpecialization ? attackRank : 0 : level >= 15 ? 2 * attackRank : level >= 7 ? attackRank : 0;
  const dexCap = strengthForm ? 3 : 4;
  const inherentAc = strengthForm ? 2 : 1;
  const ac = 10 + proficiency(defenseRank) + Math.min(dexCap, attributes.dex) + inherentAc + (input.defensePotency ?? 0);
  const saving = (rank, attr) => proficiency(rank) + attributes[attr] + (input.resilient ?? 0);
  const features = [
    ...hasInitial ? [abilities[0]] : [],
    ...!archetype && level >= 7 ? [abilities[1]] : [],
    ...!archetype && level >= 17 ? [abilities[2]] : [],
    ...input.feats ?? []
  ];
  const speeds = { land: id === 23 ? 20 : element === "water" && hasInitial && !has2("Amphibious Form") ? 15 : 25 };
  if (has2("Alacritous Action")) speeds.land += 10;
  const amphibious = element === "water" && hasInitial || has2("Amphibious Form");
  if (amphibious) speeds.swim = Math.min(speeds.land, 25);
  if (element === "water" && hasInitial) speeds.swim = 25;
  if (has2("Burrowing Form")) speeds.burrow = 15;
  if (has2("Airborne Form")) speeds.fly = speeds.land;
  if (has2("Glider Form") && !has2("Airborne Form")) {
    features.push(canonicalCompanionText("Planar: at\xE9 25 p\xE9s \xE0 frente e 5 p\xE9s de descida por a\xE7\xE3o.", "Glide: up to 25 feet forward and 5 feet down per action."));
  }
  if (has2("Climbing Form")) notes.push(canonicalCompanionText(
    "Confira a velocidade de escalada concedida pela regra, que precisa de revis\xE3o no bloco.",
    "Check the climbing Speed granted by the rule, which needs review in the block."
  ));
  if (has2("Skilled Partner") || has2("Magical Understudy") || has2("Magical Adept") || has2("Magical Master")) {
    notes.push(canonicalCompanionText(
      "As escolhas de talentos de per\xEDcia e magias do eidolon s\xE3o consultadas nas evolu\xE7\xF5es correspondentes.",
      "Use the relevant evolutions to look up the eidolon\u2019s skill feat and spell choices."
    ));
  }
  if (id === 13 && hasInitial) features.push(canonicalCompanionText(
    "Forma dispersa: aumenta um tamanho e perde os Golpes.",
    "Dispersed form: increases one size category and loses Strikes."
  ));
  if (hasInitial && !legacy && id === 15) features.push(canonicalCompanionText(
    "Golpes: +1 de esp\xEDrito contra alvos profanos ou com fraqueza a sagrado.",
    "Strikes: +1 spirit against unholy targets or creatures with weakness to holy."
  ));
  if (hasInitial && !legacy && id === 19) features.push(canonicalCompanionText(
    "Golpes: +1 de esp\xEDrito contra alvos sagrados ou com fraqueza a profano.",
    "Strikes: +1 spirit against holy targets or creatures with weakness to unholy."
  ));
  if (hasInitial && id === 25) features.push(canonicalCompanionText(
    "Golpes: toque fantasma, +1 de v\xE1cuo contra vivos e +1 de vitalidade contra mortos-vivos.",
    "Strikes: ghost touch, +1 void against living creatures, and +1 vitality against undead."
  ));
  if (breathArea && breathDamage) {
    const dice = Math.floor((level + 1) / 2), en = DAMAGE_LABEL[breathDamage], line2 = breathArea === "line";
    features.push(canonicalCompanionText(
      `Dragon Breath: ${dice}d6 de ${portugueseCompanionText(en).toLowerCase()} em ${line2 ? "linha de 60 p\xE9s" : "cone de 30 p\xE9s"}, Reflexos b\xE1sico; recarrega em 1d4 rodadas.`,
      `Dragon Breath: ${dice}d6 ${en.toLowerCase()} in a ${line2 ? "60-foot line" : "30-foot cone"}, basic Reflex; recharges in 1d4 rounds.`
    ));
  }
  if (wrath) features.push(canonicalCompanionText(`Eidolon\u2019s wrath: dano de ${portugueseCompanionText(DAMAGE_LABEL[wrath]).toLowerCase()}.`, `Eidolon\u2019s wrath: ${DAMAGE_LABEL[wrath].toLowerCase()} damage.`));
  const half = Math.max(1, Math.floor(level / 2));
  const resistances = /* @__PURE__ */ new Map(), weaknesses = /* @__PURE__ */ new Map();
  const resist = (type, n) => resistances.set(type, Math.max(n, resistances.get(type) ?? 0));
  if (hasInitial && id === 23) for (const type of ["acid", "critical", "precision"]) resist(type, half);
  if (hasInitial && element === "fire") {
    resist("fire", half);
    for (const type of ["cold", "water"]) weaknesses.set(type, half);
  }
  if (hasInitial && id === 13) weaknesses.set("area", level);
  for (const type of [energy, dualEnergy]) if (type) resist(type, has2("Energy Resistance") ? level : half);
  if (has2("Resilient Shell")) resist("physical", level >= 17 ? 6 : 5);
  const resisted2 = defenseList(resistances), weak = defenseList(weaknesses);
  if (resisted2) features.push(canonicalCompanionText(`Resist\xEAncias: ${resisted2.pt}.`, `Resistances: ${resisted2.en}.`));
  if (weak) features.push(canonicalCompanionText(`Fraquezas: ${weak.pt}.`, `Weaknesses: ${weak.en}.`));
  if (has2("Spell-Repelling Form")) features.push(canonicalCompanionText("Salvaguardas contra magia: +1 de status.", "Saving throws against magic: +1 status."));
  if (has2("Towering Size") || has2("Hulking Size")) {
    const reach = has2("Towering Size") ? 15 : 10;
    features.push(canonicalCompanionText(`Alcance de ${reach} p\xE9s.`, `Reach ${reach} feet.`));
  }
  const initialStrikeTraits = [
    ...element && hasInitial ? [element] : [],
    ...hasInitial && !legacy && id === 15 ? ["holy"] : [],
    ...hasInitial && !legacy && id === 19 ? ["unholy"] : []
  ];
  const senses = [sense];
  if (has2("Expanded Senses")) senses.push(...["low-light vision", "darkvision"].filter((s) => s !== sense), canonicalCompanionText("Faro (impreciso) 30 p\xE9s", "Scent (imprecise) 30 feet"));
  if (has2("Vibration Sense")) {
    senses.push(canonicalCompanionText("Sentido s\xEDsmico (impreciso) 30 p\xE9s", "Tremorsense (imprecise) 30 feet"));
    if (amphibious) senses.push(canonicalCompanionText("Sentido de ondas (impreciso) 30 p\xE9s", "Wavesense (imprecise) 30 feet"));
  }
  const ranks = { ...input.skills };
  for (const skill of eidolonGrantedSkills(input.type, choices, input.typeName)) ranks[skill] = Math.max(1, ranks[skill] ?? 0);
  if (dualStudy) ranks[dualStudy] = Math.max(level >= 7 ? 2 : 1, ranks[dualStudy] ?? 0);
  const skills = Object.fromEntries(Object.entries(ranks).map(([skill, rank]) => [
    skill,
    proficiency(rank) + attributes[skillAttributes[skill] ?? "int"] + (input.skillItemBonuses?.[skill] ?? 0)
  ]));
  const strikeProfiles = [primary ? primaryProfiles[primary] : void 0, { die: 6, traits: ["agile", "finesse"] }];
  const strikes = strikeProfiles.flatMap((strike, index) => {
    const chosenType = energyAttack === attackKeys[index] && energy ? energy : chosenDamage[index];
    if (!strike || !chosenType) return [];
    const traits = new Set(strike.traits);
    if (advancedAttack === attackKeys[index] && advancedTrait) traits.add(advancedTrait);
    if (energyAttack === attackKeys[index] && dualEnergy) traits.add(`versatile ${dualEnergy}`);
    initialStrikeTraits.forEach((trait) => traits.add(trait));
    if (versatileAttack === attackKeys[index] && versatileDamage && versatileDamage !== chosenType && physicalDamage.includes(chosenType)) {
      traits.add(`versatile ${versatileDamage[0]}`);
    }
    if ((id === 23 || id === 24) && !archetype && level >= 7) traits.add("reach");
    const modifier = attributes.str + specialization;
    const extraFire = element === "fire" && hasInitial ? " + 1 fire" : "";
    const attack = proficiency(attackRank) + (input.attackPotency ?? 0) + (traits.has("finesse") ? Math.max(attributes.str, attributes.dex) : attributes.str);
    return [{
      name: strikeNames[index],
      attack,
      damage: `${input.strikingDice ?? 1}d${strike.die}${modifier ? (modifier > 0 ? "+" : "") + modifier : ""} ${chosenType}${extraFire}`,
      traits: [...traits]
    }];
  });
  if (rangedDamage) {
    const strength = attributes.str;
    const modifier = (strength < 0 ? strength : Math.floor(strength / 2)) + specialization;
    strikes.push({
      name: canonicalCompanionText("Golpe \xE0 dist\xE2ncia", "Ranged Strike"),
      attack: proficiency(attackRank) + (input.attackPotency ?? 0) + attributes.dex,
      damage: `${input.strikingDice ?? 1}d4${modifier ? (modifier > 0 ? "+" : "") + modifier : ""} ${rangedDamage}`,
      traits: ["magical", "propulsive", "range increment 30 feet", ...initialStrikeTraits]
    });
  }
  return { options, notes, block: {
    ac,
    perception: proficiency(archetype?.perception ?? (level >= 3 ? 2 : 1)) + attributes.wis + (input.perceptionItemBonus ?? 0) + (has2("Ever-Vigilant Senses") ? 2 : 0),
    fortitude: saving(archetype?.fortitude ?? (level >= 11 ? 3 : 2), "con"),
    reflex: saving(archetype?.reflex ?? (level >= 9 ? 2 : 1), "dex"),
    will: saving(archetype?.will ?? (level >= 15 ? 3 : 2), "wis"),
    strikes,
    skills,
    speeds,
    abilities: attributes,
    features,
    senses,
    size: has2("Towering Size") ? "huge" : has2("Hulking Size") ? "large" : size
  } };
}

// src/modules/character-builder/engine/abp.ts
var step2 = (level, levels) => levels.filter((l) => level >= l).length;
var SKILL_POTENCY = [
  [20, [3, 3, 2, 2, 1, 1]],
  [17, [3, 2, 2, 1, 1]],
  [15, [2, 2, 2, 1]],
  [13, [2, 2, 1]],
  [9, [2, 1]],
  [6, [1, 1]],
  [3, [1]]
];
function abpAt(level) {
  return {
    attack: step2(level, [2, 10, 16]),
    dice: 1 + step2(level, [4, 12, 19]),
    defense: step2(level, [5, 11, 18]),
    perception: step2(level, [7, 13, 19]),
    save: step2(level, [8, 14, 20]),
    skillSlots: SKILL_POTENCY.find(([l]) => level >= l)?.[1] ?? [],
    apex: level >= 17
  };
}
function abpSkillBonus(order, slots) {
  const out = {};
  order.slice(0, slots.length).forEach((ref, i) => {
    if (ref.startsWith("skill:")) out[ref.slice(6)] = slots[i];
  });
  return out;
}

// src/modules/character-builder/engine/swashbuckler.ts
var steps = (levels, level) => levels.filter((l) => level >= l).length;
function preciseStrike(features, level) {
  if (features.has("precise strike")) return 2 + steps([5, 9, 13, 17], level);
  return features.has("finishing precision") ? 1 : null;
}
function preciseStrikeDamage(features, level, strike) {
  const value = preciseStrike(features, level);
  if (value === null || !(strike.finesse || strike.agile) || strike.ranged && !(strike.thrown && features.has("flying blade"))) return null;
  return `${value} precision`;
}
function vivaciousSpeed(level) {
  const panache = level < 3 ? 5 : 10 + 5 * steps([7, 11, 15, 19], level);
  return { panache, always: level < 3 ? 0 : Math.floor(panache / 10) * 5 };
}
var STYLISH_TRICKS = "class-feature:class-feature-1016";
function markStylishTricks(slots, styleSkills) {
  for (const slot of slots) {
    if (slot.key !== `skill-feat-${slot.level}` || ![3, 7, 15].includes(slot.level)) continue;
    slot.label = "Stylish Tricks";
    slot.skills = [.../* @__PURE__ */ new Set(["acrobatics", ...styleSkills])];
  }
}
function swashbucklerNotes(features, level, speed) {
  const notes = [];
  const archetype = !features.has("stylish combatant");
  const dice = preciseStrike(features, level);
  if (dice !== null) {
    const page = archetype ? 182 : 158;
    notes.push(tr(
      `Precise Strike: no finisher, o golpe causa ${dice}d6 de precis\xE3o no lugar de ${dice}; role os dados em jogo (Player Core 2 pg. ${page}).`,
      `Precise Strike: on a finisher, the Strike deals ${dice}d6 precision damage instead of ${dice}; roll the dice in play (Player Core 2 pg. ${page}).`
    ));
  }
  const bravado = !archetype && level >= 9 ? 2 : 1;
  const more = !archetype && level >= 11 ? tr(" (tamb\xE9m em explora\xE7\xE3o)", " (in exploration too)") : "";
  const faster = speed.panache > speed.now ? tr(`o Deslocamento sobe de ${speed.now} para ${speed.panache} p\xE9s, e `, `your Speed goes from ${speed.now} to ${speed.panache} feet, and `) : "";
  notes.push(tr(
    `Panache: ${faster ? `com ele, ${faster}` : ""}as a\xE7\xF5es com bravado t\xEAm +${bravado} de circunst\xE2ncia no teste de per\xEDcia em combate${more} (Player Core 2 pp. 158 e 182).`,
    `Panache: ${faster ? `with it, ${faster}` : ""}bravado actions get a +${bravado} circumstance bonus to the skill check in combat${more} (Player Core 2 pp. 158 and 182).`
  ));
  return notes;
}
var ROLLING_LANDING = "feat:feat-6500";
function fitsSkills(feat, skills) {
  if (!skills || feat.homebrew || feat.id.startsWith("custom:")) return true;
  const own = feat.id === ROLLING_LANDING ? ["acrobatics"] : (feat.feat?.skill ?? []).map((s) => s.toLowerCase());
  if (own.length) return own.some((s) => skills.includes(s));
  const text = (feat.prerequisites?.text ?? "").toLowerCase();
  return /at least one skill/.test(text) || skills.some((s) => text.includes(s)) || !!feat.traits?.some((t) => /^archetype$/i.test(t));
}

// src/modules/character-builder/engine/slots.ts
var PHYSICAL_SKILLS = /* @__PURE__ */ new Set(["acrobatics", "athletics", "stealth", "thievery"]);
var physicalOnly = (feat) => !!feat.feat?.skill?.length && feat.feat.skill.every((s) => PHYSICAL_SKILLS.has(s.toLowerCase()));
var wrongElement = (feat, slot) => [slot.kinetic, slot.elements].some((own) => !!own && impulseElements(feat.traits).length > 0 && !impulseFits(feat.traits, own));
function fitsSlotTraits(feat, slot) {
  const traits = (feat.traits ?? []).map((t) => t.toLowerCase());
  return (!slot.trait || traits.includes(slot.trait)) && (!slot.elements || slot.elements.some((e) => traits.includes(e))) && !wrongElement(feat, slot) && !(slot.noComposite && traits.includes("composite")) && fitsSkills(feat, slot.skills) && !(slot.mentalSkill && physicalOnly(feat));
}
var FEATURE_SLOTS = [
  { name: /^combat flexibility$/i, kind: "class", maxLevel: 8, key: "flexibility", trait: "fighter" },
  { name: /^improved flexibility$/i, kind: "class", maxLevel: 14, key: "flexibility", trait: "fighter" }
];
var ULTIMATE_FLEXIBILITY = /* @__PURE__ */ new Set(["feat:feat-4858", "feat:feat-1732", "feat:feat-1171"]);
function flexibilitySlots(choices) {
  const pick2 = choices["class-feat-20"];
  return pick2 && "id" in pick2 && ULTIMATE_FLEXIBILITY.has(pick2.id) ? [{ key: "flexibility-feat-20", kind: "class", level: 20, maxLevel: 18, trait: "fighter", label: "Ultimate Flexibility" }] : [];
}
var isDailySlot = (key) => /^flexibility-feat-\d+$/.test(key);
function variantFlags(state, mesa) {
  const own = state.options.variants ?? {};
  const v = mesa?.variants;
  return {
    freeArchetype: own.freeArchetype ?? v?.freeArchetype ?? false,
    mythic: state.options.mythic?.enabled ?? v?.mythic.enabled ?? false,
    ancestralParagon: own.ancestralParagon ?? v?.ancestralParagon ?? false,
    abp: own.abp ?? v?.abp ?? false
  };
}
var KIND_LABEL = {
  ancestry: tr("Talento de ancestralidade", "Ancestry feat"),
  class: tr("Talento de classe", "Class feat"),
  general: tr("Talento geral", "General feat"),
  skill: tr("Talento de per\xEDcia", "Skill feat"),
  archetype: tr("Arqu\xE9tipo livre", "Free archetype"),
  mythic: tr("Talento m\xEDtico", "Mythic feat"),
  paragon: tr("Ancestry Paragon", "Ancestry Paragon")
};
var featKindLabel = (kind) => KIND_LABEL[kind];
var EVEN = Array.from({ length: 10 }, (_, i) => (i + 1) * 2);
var ODD = Array.from({ length: 10 }, (_, i) => i * 2 + 1);
function featSlots(cls, flags, extra = []) {
  const slots = [...extra];
  const add = (kind, levels) => {
    for (const level of levels) slots.push({ key: `${kind}-feat-${level}`, kind, level, label: KIND_LABEL[kind] });
  };
  const fl = cls?.class?.featLevels;
  const ancestryLevels = fl?.ancestry ?? [1, 5, 9, 13, 17];
  add("ancestry", ancestryLevels);
  if (cls) {
    add("class", fl?.class ?? []);
    add("general", fl?.general ?? []);
    add("skill", fl?.skill ?? []);
  }
  for (const feature of cls?.class?.features ?? []) {
    const spec = FEATURE_SLOTS.find((f) => f.name.test(feature.name));
    if (spec) slots.push({ key: `${spec.key}-feat-${feature.level}`, kind: spec.kind, level: feature.level, maxLevel: spec.maxLevel, trait: spec.trait, label: feature.name });
  }
  if (cls?.class?.features?.some((f) => /^skillful lessons$/i.test(f.name))) {
    for (const slot of slots) if (slot.kind === "skill" && slot.level >= 3 && slot.level % 2) {
      slot.mentalSkill = true;
      slot.label = tr("Talento de per\xEDcia (INT, SAB ou CAR)", "Skill feat (INT, WIS, or CHA)");
    }
  }
  if (flags.freeArchetype) add("archetype", EVEN);
  if (flags.mythic) add("mythic", EVEN);
  if (flags.ancestralParagon) add("paragon", [1, ...ODD.filter((l) => l > 1 && !ancestryLevels.includes(l))]);
  const order = ["ancestry", "paragon", "class", "archetype", "skill", "general", "mythic"];
  return slots.sort((a, b) => a.level - b.level || order.indexOf(a.kind) - order.indexOf(b.kind) || Number(isDailySlot(a.key)) - Number(isDailySlot(b.key)));
}
function fitsSlot(feat, kind, ctx) {
  if (feat.type !== "feat") return false;
  const traits = new Set((feat.traits ?? []).map((t) => t.toLowerCase()));
  switch (kind) {
    case "class":
      return !!ctx.className && traits.has(ctx.className.toLowerCase()) || traits.has("archetype") || (feat.feat?.archetype ?? []).some((a) => ctx.archetypes?.has(a.toLowerCase()));
    case "archetype":
      return traits.has("archetype") || !!feat.feat?.archetype?.length;
    case "ancestry":
    case "paragon":
      return traits.has("universal ancestry") || ctx.ancestryTraits.some((t) => traits.has(t.toLowerCase()));
    case "general":
      return traits.has("general");
    case "skill":
      return traits.has("skill");
    case "mythic":
      return traits.has("mythic");
  }
}

// src/modules/character-builder/engine/specialCompanions.ts
function eidolonBlock(state, choice, ctx, snapshot, feats) {
  const { equipment } = snapshot;
  const abp = variantFlags(state, ctx.mesaRules).abp ? abpAt(state.level) : void 0;
  const order = state.choices["abp-skills"];
  const weapons = equipment.items.filter((it) => it.base?.item?.weapon && (it.inv.runes?.potency || it.inv.runes?.striking || it.inv.runes?.property?.length || it.entry?.traits?.some((t) => /^(magical|arcane|primal|divine|occult)$/i.test(t))));
  const picked = choice.choices["invest-weapon"];
  const weapon = weapons.find((it) => picked && "value" in picked && picked.value === it.key);
  const wraps = equipment.items.find((it) => it.inv.invested && /handwraps of mighty blows/i.test(it.entry?.name ?? it.name));
  const source = weapon ? weapon.inv.equipped ? weapon : void 0 : wraps;
  const sourceName = source?.entry?.name ?? "";
  const potency = source?.inv.runes?.potency ?? Number(sourceName.match(/\+(\d)/)?.[1] ?? 0);
  const striking = source?.inv.runes?.striking ?? (/major striking/i.test(sourceName) ? 3 : /greater striking/i.test(sourceName) ? 2 : /striking/i.test(sourceName) ? 1 : 0);
  const skills = { ...snapshot.skills.rank, ...Object.fromEntries(snapshot.skills.lores.map((lore) => [lore.name + " Lore", lore.rank])) };
  for (const skill of ownStudies(snapshot, state.choices)) skills[skill] = 0;
  const bonuses = abp && order && "skills" in order ? abpSkillBonus(order.skills, abp.skillSlots) : {};
  for (const adjustment of state.manual.adjustments ?? []) {
    const { kind, target, value } = adjustment.effect;
    if (kind === "itemBonus" && target && typeof value === "number") {
      const key = target.toLowerCase().replace(/^skill:/, "");
      bonuses[key] = Math.max(bonuses[key] ?? 0, value);
    }
  }
  const { perception, fortitude, reflex, will } = snapshot.proficiency;
  const ranks = { perception, fortitude, reflex, will };
  const answer = (key) => {
    const c = state.choices[key];
    return c && "value" in c ? c.value : void 0;
  };
  const result = compileEidolon({
    type: choice.type,
    typeName: ctx.rules.get(choice.type)?.name,
    level: state.level,
    choices: choice.choices,
    skills,
    feats,
    ...dedicationEidolon(snapshot.taken) ? {
      links: snapshot.taken.filter((t) => t.level <= state.level && ARCHETYPE_LINKS.has(t.entry.name)).map((t) => t.entry.name),
      // "Shares your proficiency rank for Perception, saving throws, and skill checks" (Impossible Magic pg. 91).
      archetype: {
        ...ranks,
        unarmored: snapshot.proficiency.defenses.unarmored ?? 0,
        weaponSpecialization: snapshot.classFeatures.some((f) => f.level <= state.level && /weapon specialization/i.test(f.name))
      }
    } : {},
    defaults: { tradition: answer("spell-tradition") ?? answer("spell-tradition-summoner"), "ranged-damage": answer(rangedCombatantKey(snapshot.taken)) },
    attackPotency: abp?.attack ?? potency,
    strikingDice: abp?.dice ?? 1 + striking,
    defensePotency: abp?.defense ?? equipment.armor?.potency,
    resilient: abp?.save ?? equipment.armor?.resilient,
    perceptionItemBonus: Math.max(bonuses.perception ?? 0, abp?.perception ?? 0),
    skillItemBonuses: bonuses
  });
  if (weapons.length) result.options.push({
    key: "invest-weapon",
    label: tr("Arma investida para o eidolon", "Weapon invested for the eidolon"),
    values: weapons.map((it) => ({ value: it.key, label: it.name }))
  });
  if (weapon && !weapon.inv.invested) {
    equipment.invested++;
    if (equipment.invested === 11) snapshot.warnings.push({
      ref: "equipment",
      code: "INVESTED_LIMIT",
      level: "warn",
      message: tr("A arma do eidolon excede o limite de 10 itens investidos.", "The eidolon weapon exceeds the limit of 10 invested items.")
    });
  }
  if (result.block && source?.inv.runes?.property?.length) {
    result.block.propertyRunes = source.inv.runes.property.map((id) => ctx.rules.get(id)?.name ?? id);
  }
  return result;
}
function configureSpecialCompanions(state, ctx, snapshot, requirements, active) {
  const taken = snapshot.taken.filter((f) => !f.limited && f.prereq.result !== "fail" && f.level <= state.level);
  const classFeatures = snapshot.classFeatures.filter((f) => f.level <= state.level).map((f) => f.name);
  for (const r of requirements) {
    if (r.kind !== "eidolon" && r.kind !== "construct") continue;
    const choice = active.find((c) => c.kind === r.kind && c.key === r.key) ?? active.find((c) => c.kind === r.kind);
    if (!choice) continue;
    let result;
    if (r.kind === "construct") {
      const tiers = [];
      if (r.type) {
        tiers.push("initial");
        if (taken.some((f) => f.entry.name === "Manifold Modifications")) tiers.push("manifold");
        if (classFeatures.includes("Breakthrough Innovation")) tiers.push("breakthrough");
        if (classFeatures.includes("Revolutionary Innovation")) tiers.push("revolutionary");
      }
      result = computeConstruct(state.level, constructStage(taken.map((f) => f.entry.name)), choice, tiers, !!r.type && classFeatures.includes("Offensive Boost"));
    } else {
      const feats = taken.filter((f) => EIDOLON_FEATS.has(f.entry.name) || f.entry.traits?.some((trait) => trait.toLowerCase() === "evolution")).map((f) => f.entry.name);
      result = eidolonBlock(state, choice, ctx, snapshot, feats);
    }
    localizeCompanion(result);
    r.activeKey = choice.key;
    r.special = result;
    for (const option of result.options) {
      const missing = (option.count ?? 1) - companionValues(option, choice.choices[option.key]).length;
      if (option.required && missing > 0) snapshot.pending.push({
        key: `${r.key}/${option.key}`,
        label: option.label,
        level: state.level,
        missing
      });
    }
    for (const message of result.notes ?? []) snapshot.warnings.push({ code: "COMPANION_CONFIGURATION", ref: r.key, level: "info", message });
  }
}

// src/modules/character-builder/engine/attributes.ts
var LEVELLED_BOOST_LEVELS = [5, 10, 15, 20];
var ATTR_LABEL = {
  str: tr("FOR", "STR"),
  dex: tr("DES", "DEX"),
  con: tr("CON", "CON"),
  int: tr("INT", "INT"),
  wis: tr("SAB", "WIS"),
  cha: tr("CAR", "CHA")
};
var attributeLabel = (key) => ATTR_LABEL[key];
var boostsOf = (state, key) => {
  const choice = state.choices[key];
  return choice && "boosts" in choice ? choice.boosts : [];
};
function boostGroups(state, ancestry, background, cls) {
  const groups = [];
  if (ancestry) {
    const listed2 = ancestry.ancestry?.boosts ?? [];
    const alternate = state.origin.alternateBoosts === true;
    const fixed = alternate ? [] : listed2.filter((b) => b !== "free");
    const free = alternate ? 2 : listed2.filter((b) => b === "free").length;
    groups.push({ key: "boosts-ancestry", label: tr("Ancestralidade", "Ancestry"), level: 1, count: free, options: [], fixed, chosen: boostsOf(state, "boosts-ancestry") });
  }
  if (background) {
    const options = (background.background?.boosts ?? []).filter((b) => b !== "free");
    groups.push({ key: "boosts-background", label: tr("Background", "Background"), level: 1, count: 2, options, oneOf: options.length > 0, fixed: [], chosen: boostsOf(state, "boosts-background") });
  }
  if (cls) {
    const keys = cls.class?.keyAttribute ?? [];
    const chosen = keys.length === 1 ? [keys[0]] : state.class.keyAttribute && keys.includes(state.class.keyAttribute) ? [state.class.keyAttribute] : [];
    groups.push({ key: "class-key", label: tr("Classe (atributo-chave)", "Class (key attribute)"), level: 1, count: keys.length > 1 ? 1 : 0, options: keys, fixed: keys.length === 1 ? [keys[0]] : [], chosen: keys.length === 1 ? [] : chosen });
  }
  groups.push({ key: "boosts-1", label: tr("Quatro boosts livres", "Four free boosts"), level: 1, count: 4, options: [], fixed: [], chosen: boostsOf(state, "boosts-1") });
  for (const level of LEVELLED_BOOST_LEVELS) {
    if (level > state.level) break;
    groups.push({ key: `boosts-${level}`, label: tr(`Boosts do n\xEDvel ${level}`, `Level ${level} boosts`), level, count: 4, options: [], fixed: [], chosen: boostsOf(state, `boosts-${level}`) });
  }
  return groups;
}
function compileAttributes(state, ancestry, background, cls, pending, warnings) {
  const mod = Object.fromEntries(ATTRIBUTES.map((a) => [a, 0]));
  const partial = Object.fromEntries(ATTRIBUTES.map((a) => [a, false]));
  const boost = (a) => {
    if (mod[a] >= 4) {
      if (partial[a]) {
        mod[a] += 1;
        partial[a] = false;
      } else partial[a] = true;
    } else mod[a] += 1;
  };
  const groups = boostGroups(state, ancestry, background, cls);
  const intGains = {};
  let intAt1 = 0;
  const breakdown = {
    ancestryFree: [],
    ancestryBoosts: [],
    ancestryFlaws: [],
    backgroundBoosts: [],
    classBoosts: [],
    mapLevelledBoosts: {}
  };
  const flaws = state.origin.alternateBoosts ? [] : ancestry?.ancestry?.flaws ?? [];
  for (const flaw of [...flaws, ...state.origin.voluntaryFlaws ?? []]) mod[flaw] -= 1;
  const voluntary = state.origin.voluntaryFlaws ?? [];
  if (voluntary.some((f) => flaws.includes(f))) {
    warnings.push({ code: "FLAW_TWICE", level: "warn", ref: "origin", message: tr("Mais de um flaw no mesmo atributo (Player Core pg. 23).", "More than one flaw on the same attribute (Player Core pg. 23).") });
  }
  breakdown.ancestryFlaws = [...flaws, ...voluntary];
  for (const group of groups) {
    const picks = group.chosen.slice(0, group.count);
    const all = [...group.fixed, ...picks];
    if (new Set(all).size !== all.length) {
      warnings.push({ code: "BOOST_DUPLICATE", level: "warn", ref: group.key, message: tr(`${group.label}: boosts do mesmo grupo v\xE3o para atributos diferentes.`, `${group.label}: boosts in the same group go to different attributes.`) });
    }
    if (group.oneOf && picks.length === 2 && !picks.some((p) => group.options.includes(p))) {
      warnings.push({ code: "BOOST_NOT_ALLOWED", level: "warn", ref: group.key, message: tr(`Background: um dos boosts precisa ser ${group.options.map(attributeLabel).join(" ou ")}.`, `Background: one boost must be ${group.options.map(attributeLabel).join(" or ")}.`) });
    }
    if (!group.oneOf && group.options.length && picks.some((p) => !group.options.includes(p))) {
      warnings.push({ code: "BOOST_NOT_ALLOWED", level: "warn", ref: group.key, message: tr(`${group.label}: escolha fora das op\xE7\xF5es.`, `${group.label}: choice outside the options.`) });
    }
    if (group.chosen.length > group.count) {
      warnings.push({ code: "BOOST_TOO_MANY", level: "warn", ref: group.key, message: tr(`${group.label}: boosts a mais foram ignorados.`, `${group.label}: extra boosts were ignored.`) });
    }
    if (picks.length < group.count) pending.push({ key: group.key, label: group.label, level: group.level, missing: group.count - picks.length });
    const intBefore = mod.int;
    for (const a of new Set(all)) boost(a);
    if (group.level > 1 && mod.int > intBefore) intGains[group.level] = (intGains[group.level] ?? 0) + (mod.int - intBefore);
    if (group.level === 1) intAt1 = mod.int;
    if (group.key === "boosts-ancestry") {
      breakdown.ancestryBoosts = group.fixed;
      breakdown.ancestryFree = picks;
    } else if (group.key === "boosts-background") breakdown.backgroundBoosts = picks;
    else if (group.key === "class-key") breakdown.classBoosts = all;
    else breakdown.mapLevelledBoosts[String(group.level)] = picks;
  }
  for (const [lvl, list] of Object.entries(state.manual.extraBoosts ?? {})) {
    if (Number(lvl) > state.level) continue;
    for (const a of new Set(list)) boost(a);
    warnings.push({ code: "MANUAL_BOOST", level: "info", ref: "manual", message: tr(`Boosts extras \xE0 m\xE3o no n\xEDvel ${lvl}: ${list.map(attributeLabel).join(", ")}.`, `Extra boosts by hand at level ${lvl}: ${list.map(attributeLabel).join(", ")}.`) });
  }
  if (Object.values(mod).some((v) => v > 4) && state.level === 1) {
    warnings.push({ code: "ATTR_OVER_4", level: "warn", message: tr("No n\xEDvel 1, nenhum modificador passa de +4 (Player Core pg. 17).", "At 1st level, no modifier goes above +4 (Player Core pg. 17).") });
  }
  for (const [a, value] of Object.entries(state.manual.attributeOverride ?? {})) {
    mod[a] = value;
    partial[a] = false;
    warnings.push({ code: "ATTR_OVERRIDE", level: "info", ref: a, message: tr(`${attributeLabel(a)} definido \xE0 m\xE3o: ${value >= 0 ? "+" : ""}${value}.`, `${attributeLabel(a)} set by hand: ${value >= 0 ? "+" : ""}${value}.`) });
  }
  return { result: { mod, partial, breakdown }, groups, intGains, intAt1 };
}
var attributeScore = (mod, partial) => 10 + 2 * mod + (partial ? 1 : 0);

// src/modules/character-builder/engine/bloodlineGifts.ts
var BLOODLINE_VARIABLE = {
  "bloodline-24": { flag: "elementalBloodline", byChoice: {
    air: { 0: "spell-1994", 1: "spell-1711", 3: "spell-1753", 6: "spell-1462" },
    earth: { 0: "spell-2021", 1: "spell-1642", 3: "spell-1506", 6: "spell-1628" },
    fire: { 0: "spell-1565", 1: "spell-1457", 3: "spell-1530", 6: "spell-1725" },
    metal: { 0: "spell-1509", 1: "spell-1721", 3: "spell-1586", 6: "spell-1462" },
    water: { 0: "spell-1539", 1: "spell-1561", 3: "spell-1443", 6: "spell-2023" },
    wood: { 0: "spell-1713", 1: "spell-1468", 3: "spell-1752", 6: "spell-1714" }
  } },
  "bloodline-11": { flag: "genie", byChoice: {
    janni: { 2: "spell-1475", 5: "spell-1448", 8: "spell-1980" },
    jaathoom: { 2: "spell-1577", 5: "spell-1570", 8: "spell-1643" },
    ifrit: { 2: "spell-1514", 5: "spell-1510", 8: "spell-1644" },
    faydhaan: { 2: "spell-1756", 5: "spell-1473", 8: "spell-1484" },
    jabali: { 2: "spell-1653", 5: "spell-1751", 8: "spell-1507" }
  } }
};
var variableGiftNote = (entry2, effect) => !!BLOODLINE_VARIABLE[entry2.aon?.id ?? ""] && /^(cantrip|\d+(st|nd|rd|th)): (variable|see elemental influences)/i.test(effect.trim());
var BLOODLINES = {
  "bloodline-11": { tradition: "arcane", skills: ["arcana", "deception"] },
  "bloodline-12": { tradition: "primal", skills: ["diplomacy", "nature"] },
  "bloodline-13": { tradition: "divine", skills: ["intimidation", "religion"] },
  "bloodline-14": { tradition: "occult", skills: ["occultism", "stealth"] },
  "bloodline-15": { tradition: "primal", skills: ["diplomacy", "nature"] },
  "bloodline-17": { tradition: "divine", skills: ["intimidation", "religion"] },
  "bloodline-18": { tradition: "occult", skills: ["occultism", "performance"] },
  "bloodline-19": { tradition: "occult", skills: ["intimidation", "occultism"] },
  "bloodline-20": { tradition: "divine", skills: ["diplomacy", "religion"] },
  "bloodline-21": { tradition: "divine", skills: ["intimidation", "religion"] },
  "bloodline-22": { tradition: "divine", skills: ["deception", "religion"] },
  "bloodline-23": { skills: ["intimidation"] },
  "bloodline-24": { tradition: "primal", skills: ["intimidation", "nature"] },
  "bloodline-25": { tradition: "primal", skills: ["deception", "nature"] },
  "bloodline-26": { tradition: "occult", skills: ["deception", "occultism"] },
  "bloodline-27": { tradition: "arcane", skills: ["arcana", "society"] },
  "bloodline-28": { tradition: "divine", skills: ["intimidation", "religion"] },
  "bloodline-29": { tradition: "divine", skills: ["intimidation", "religion"] }
};
var DRACONIC = "bloodline-23";
var DRAGON_FLAG = "dragonBloodline";
var DRAGON_BY_SKILL = { arcana: "arcane", religion: "divine", occultism: "occult", nature: "primal" };
var dragonSlug = (value) => DRAGON_BY_SKILL[value] ?? value;
function dragonOf(entry2, choices, slot) {
  const raw = [`${slot}/choice:bloodline/choice:${DRAGON_FLAG}`, `awarded:${DRACONIC}/choice:${DRAGON_FLAG}`, `class-choice:bloodline/choice:${DRAGON_FLAG}`].map((key) => choices[key]).find((c) => c && "value" in c);
  const rule = entry2.rules?.find((r) => r.key === "ChoiceSet" && r.flag === DRAGON_FLAG);
  if (!raw || !("value" in raw) || !Array.isArray(rule?.choices)) return void 0;
  return rule.choices.find((c) => c.value?.slug === dragonSlug(raw.value))?.value;
}
var bloodlineTradition = (entry2, choices, slot) => entry2.aon?.id === DRACONIC ? dragonOf(entry2, choices, slot)?.tradition : BLOODLINES[entry2.aon?.id ?? ""]?.tradition;
function bloodlineSkills(entry2, choices, slot) {
  const own = BLOODLINES[entry2?.aon?.id ?? ""]?.skills;
  const dragon2 = own && entry2.aon.id === DRACONIC ? dragonOf(entry2, choices, slot) : void 0;
  return dragon2 ? [...own, dragon2.skill] : own;
}
function sorcererNotes(taken, own) {
  const TEXT = {
    "feat-6094": tr(
      "a assinatura (ou a magia tempor\xE1ria) escolhida a cada dia n\xE3o entra no repert\xF3rio; anote-a \xE0 parte (Player Core 2 pg. 153).",
      "the signature (or temporary) spell chosen each day is not added to the repertoire; note it separately (Player Core 2 pg. 153)."
    ),
    "feat-6096": tr(
      "a magia oculta mental escolhida a cada dia n\xE3o entra no repert\xF3rio; anote-a \xE0 parte (Player Core 2 pg. 153).",
      "the mental occult spell chosen each day is not added to the repertoire; note it separately (Player Core 2 pg. 153)."
    ),
    "feat-6095": tr(
      "o espa\xE7o a mais do rank mais alto, s\xF3 para heal ou harm, n\xE3o entra nas vagas da aba Magias (Player Core 2 pg. 153).",
      "the extra slot of your highest rank, only for heal or harm, is not in the Spells tab slot count (Player Core 2 pg. 153)."
    ),
    "feat-6097": tr(
      "o espa\xE7o a mais do rank mais alto, s\xF3 para summon animal ou summon plant or fungus, n\xE3o entra nas vagas da aba Magias (Player Core 2 pg. 153).",
      "the extra slot of your highest rank, only for summon animal or summon plant or fungus, is not in the Spells tab slot count (Player Core 2 pg. 153)."
    ),
    "feat-6122": tr(
      "as at\xE9 tr\xEAs magias de dom da linhagem secund\xE1ria n\xE3o entram sozinhas no repert\xF3rio; anote-as no rank mais alto que conjura (Player Core 2 pg. 157).",
      "the up to three gift spells of your secondary bloodline are not added to the repertoire; note them at the highest rank you can cast (Player Core 2 pg. 157)."
    ),
    "feat-1820": tr(
      "as magias inatas de ancestralidade e heran\xE7a n\xE3o entram sozinhas no repert\xF3rio; elas tamb\xE9m saem pelos seus espa\xE7os (Advanced Player's Guide pg. 140).",
      "innate spells from your ancestry and heritage are not added to the repertoire; you can also cast them with your slots (Advanced Player's Guide pg. 140)."
    ),
    "feat-1177": tr(
      "a lista aceita as magias da sua divindade; escolha at\xE9 tr\xEAs (Gods & Magic pg. 104).",
      "your list accepts your deity's spells; choose up to three (Gods & Magic pg. 104)."
    )
  };
  return taken.flatMap(({ entry: entry2, ref }) => {
    const text = TEXT[entry2.aon?.id ?? ""];
    if (text) return [{ code: "UNSUPPORTED_EFFECT", ref, message: `${entry2.name}: ${text}` }];
    if (entry2.type === "bloodline" && ref.endsWith("/choice:bloodline") && own.has(entry2.id)) return [{ code: "SAME_BLOODLINE", level: "warn", ref, message: tr(
      `Crossblooded Evolution: ${entry2.name} j\xE1 \xE9 a sua linhagem; escolha outra (Player Core 2 pg. 154).`,
      `Crossblooded Evolution: ${entry2.name} is already your bloodline; choose another (Player Core 2 pg. 154).`
    ) }];
    return [];
  });
}
var GENIES = { jaathoom: "Djinni", jabali: "Shaitan", ifrit: "Efreeti", faydhaan: "Marid" };
function bloodlineOptionNames(choices, bloodline) {
  return [[DRACONIC, DRAGON_FLAG, "Draconic Exemplar"], ["bloodline-24", "elementalBloodline", "Elemental Influence"], ["bloodline-11", "genie", "Genie Type"]].flatMap(([id, flag, prefix]) => {
    const raw = bloodline === id ? choices[`awarded:${id}/choice:${flag}`] : void 0;
    if (!raw || !("value" in raw)) return [];
    const value = dragonSlug(raw.value);
    return [`${prefix}: ${GENIES[value] ?? value.charAt(0).toUpperCase() + value.slice(1)}`];
  });
}

// src/modules/character-builder/engine/repeatableFeats.ts
var REPEATABLE_FEATS = /* @__PURE__ */ new Set([
  "additional companion",
  "additional follower",
  "additional lore",
  "advanced arcana",
  "advanced blood potency",
  "advanced breakthrough",
  "advanced concoction",
  "advanced death dealing",
  "advanced deduction",
  "advanced defender",
  "advanced devotion",
  "advanced dogma",
  "advanced domain",
  "advanced element control",
  "advanced field training",
  "advanced flair",
  "advanced fury",
  "advanced general training",
  "advanced glory",
  "advanced hunter's trick",
  "advanced kata",
  "advanced maneuver",
  "advanced martial magic",
  "advanced muse's whispers",
  "advanced mysteries",
  "advanced qi spells",
  "advanced rune magic",
  "advanced shooting",
  "advanced synergy",
  "advanced thaumaturgy",
  "advanced thoughtform",
  "advanced trickery",
  "advanced warden",
  "advanced wilding",
  "advanced witchcraft",
  "ancillary motes",
  "animal senses",
  "animist's power",
  "armor proficiency",
  "assurance",
  "automatic knowledge",
  "awakened power",
  "blessing of the sun gods",
  "consult the spirits",
  "deathly secrets",
  "divine access",
  "domain acumen",
  "domain initiate",
  "elemental overlap",
  "improved elemental blast",
  "energized spark",
  "general training",
  "grand metamorphosis",
  "grandmaster qi spells",
  "greater animal senses",
  "greater awakened power",
  "greater deathly secrets",
  "greater sun blessing",
  "harrow ritualist",
  "heightened captivation",
  "hellknight order cross-training",
  "initiate warden",
  "iruxi armaments",
  "liberty's devotion",
  "liberty's promise",
  "listener's boon",
  "living weapon",
  "macabre virtuoso",
  "magic ammunition",
  "magic arrow",
  "master qi spells",
  "masterful warden",
  "modular dynamo",
  "multifarious muse",
  "multilingual",
  "natural senses",
  "order cross-training",
  "order explorer",
  "order magic",
  "peerless warden",
  "qi spells",
  "secret speech",
  "skill training",
  "specialized beastmaster companion",
  "stronger debilitating venom",
  "tactical expansion",
  "terrain expertise",
  "terrain stalker",
  "weapon proficiency",
  "widespread fascination",
  "wilderness spotter",
  "witch's armaments",
  // "You can select this feat up to three times" (Skill Mastery, cinco).
  "specialized companion (druid)",
  "specialized companion (ranger)",
  "specialized mount",
  "specialized megafauna companion",
  "specialized spirit companion",
  "skill mastery",
  "skill mastery (rogue)",
  "behold, a pale horse",
  "diabolic usurpation",
  "archdiabolic usurpation",
  "seeker of truths",
  "advanced seeker of truths",
  "wormskin",
  "mercy",
  // Os que o Special limita a duas ou mais vezes ("a second time", "twice", "take this feat again", "up to three times").
  "additional servings",
  "advanced hallowed spell",
  "advanced herbalism",
  "advanced poisoncraft",
  "aeon resonance",
  "align armament",
  "arcane shroud",
  "ceremony of the evened hand",
  "chronomancer's secrets",
  "crystal luminescence",
  "debilitating venom",
  "deeper dabbler",
  "dream magic",
  "elaborate talisman esoterica",
  "esoteric spellcasting",
  "eyes of night (midnight illusionist)",
  "fighting horn",
  "fully flighted",
  "ganzi gaze",
  "greater esoteric spellcasting",
  "hallowed initiate",
  "holy bloom",
  "holy flower",
  "hungry eyes",
  "improved invigorating elixir",
  "major lesson",
  "night's glow",
  "night's shine",
  "officer's education",
  "primal guardian",
  "reclaimant plea",
  "rupture stomp",
  "sea gremlin",
  "settlement scholastics",
  "skill mastery (investigator)",
  "soul arsenal",
  "special sentinel technique",
  "stargazer's eyes",
  "tactical excellence",
  "twilight dweller",
  "ubiquitous gadgets",
  "vigilant benediction",
  "voluminous vials",
  "wyldsinger"
]);

// src/modules/character-builder/engine/innateSupplement.ts
var esoteric = ({ rank, minLevel }, i) => ({
  uses: 1,
  choose: 1,
  rank,
  attribute: "int",
  list: { traditions: ["occult", "divine"], rank },
  ...minLevel ? { minLevel } : {},
  ...i ? { sameTradition: true } : {}
});
var runic = (traditionRank, spells, over = {}) => ({
  uses: 1,
  spells,
  halfLevel: true,
  traditionRank,
  list: { traditions: ["arcane", "divine", "occult", "primal"] },
  ...over
});
var INNATE_SUPPLEMENT = {
  // Backup Runic Enhancement (Impossible Magic pg. 47): sigil à vontade e runic body ou runic weapon uma vez por dia.
  "feat-9168": [runic(1, ["spell-1657", "spell-1658"], { choose: 1 }), runic(1, ["spell-1673"], { uses: 0, cantrip: true, sameTradition: true })],
  // Writing on the Wall (pg. 49), embed message; Maze of Runes (pg. 53), quandary.
  "feat-9186": [runic(2, ["spell-1511"])],
  "feat-9211": [runic(4, ["spell-1644"])],
  // Born of Elements (Tian Xia Character Guide pg. 84): "Choose electric arc, frostbite, ignition, needle darts, timber,
  // scatter scree, slashing gust, or spout. You can cast this spell as an innate primal cantrip at will."
  "heritage-414": [{
    uses: 0,
    choose: 1,
    cantrip: true,
    tradition: "primal",
    spells: ["spell-1509", "spell-1539", "spell-1565", "spell-1375", "spell-1412", "spell-2021", "spell-1321", "spell-2031"]
  }],
  // Arcane Tattoos (Character Guide pg. 11): shield, tanglefoot, daze, electric arc, ghost sound, chill touch ou sigil,
  // "as an innate arcane spell at will"; tanglefoot e chill touch pelos sucessores Remaster (tangle vine, void warp).
  "feat-938": [{
    uses: 0,
    choose: 1,
    cantrip: true,
    tradition: "arcane",
    spells: ["spell-1671", "spell-1713", "spell-1482", "spell-1509", "spell-132", "spell-1745", "spell-1673"]
  }],
  // Dragon Spit (Character Guide pg. 12): acid splash, electric arc, produce flame ou ray of frost, "as an innate arcane
  // spell at will"; o Foundry soma ignition, o sucessor Remaster de produce flame.
  "feat-941": [{
    uses: 0,
    choose: 1,
    cantrip: true,
    tradition: "arcane",
    spells: ["spell-3", "spell-1509", "spell-236", "spell-245", "spell-1565"]
  }],
  // Sacral Monarch (Dark Archive Remastered pg. 177): "you can cast banishment and inevitable disaster as innate divine
  // spells, each once per day", no próprio território; as duas são de 5º rank (Player Core pg. 317, Impossible Magic pg. 148).
  "feat-8479": [{ uses: 1, rank: 5, tradition: "divine", spells: ["spell-1448", "spell-2747"] }],
  // Merge with the Source (Howl of the Wild pg. 33): uma vez por dia como inata de 7º rank; divina (angel, daemon, demon,
  // devil form) para Faithspeaker, primal (elemental, plant form) para Greenspeaker. A tradição é do jogador.
  "feat-5341": [{
    uses: 1,
    rank: 7,
    choose: 1,
    list: { traditions: ["divine", "primal"] },
    spells: ["spell-2629", "spell-2668", "spell-2674", "spell-2675", "spell-1510", "spell-1637"]
  }],
  // Hag Magic (Player Core pg. 77): "one common spell of 4th rank or lower from those available to a coven", uma vez por
  // dia como inata oculta de 4º rank. As da cova e as das bruxas listadas até o 4º rank (spellwrack e mariner's curse
  // passam do teto).
  "feat-4541": [{
    uses: 1,
    rank: 4,
    choose: 1,
    tradition: "occult",
    spells: [
      "spell-1445",
      "spell-1463",
      "spell-1465",
      "spell-1466",
      "spell-1503",
      "spell-1568",
      "spell-1615",
      "spell-1506",
      "spell-1560",
      "spell-1756",
      "spell-1558",
      "spell-1620"
    ]
  }],
  // Unseen Passage (Impossible Lands pg. 129): "heightened to a spell level equal to half your level rounded up"; vanishing tracks
  // é o nome atual de pass without trace.
  "feat-4057": [{ uses: 1, tradition: "primal", spells: ["spell-1737"], halfLevel: true }],
  // Minor Magic (Core Rulebook pg. 184): "Choose arcane, divine, occult, or primal magic, and gain two cantrips from the
  // common cantrips available to that tradition … your key spellcasting ability is Charisma".
  "feat-556": [{ uses: 0, choose: 2, cantrip: true, attribute: "cha", list: { traditions: ["arcane", "divine", "occult", "primal"], cantrip: true } }],
  // Grown of Oak (Player Core pg. 131): oaken resilience "at will as an innate primal spell with a spell rank one lower
  // than the highest rank of spells you can cast".
  "feat-4729": [{ uses: 0, tradition: "primal", spells: ["spell-1617"], slotOffset: -1 }],
  // Patron's Glamour (War of Immortals pg. 62): "illusory disguise as an innate spell of your patron's tradition, automatically
  // heightened to the rank of your witch cantrips"; Patron's Whisper (pg. 63), message, "innate cantrip of your former patron's tradition".
  "feat-7248": [{ uses: 1, patron: true, spells: ["spell-1568"], halfLevel: true }],
  "feat-7253": [{ uses: 0, patron: true, spells: ["spell-1598"], cantrip: true }],
  // Plant Shape (Player Core pg. 133): "If you don't have untamed form, you can cast plant form once per day, heightened to
  // the same rank as your highest-rank druid spell slot".
  "feat-4744": [{ uses: 1, tradition: "primal", attribute: "wis", spells: ["spell-1637"], slotOffset: 0, unless: "feat-4713" }],
  // True Shapeshifter (Player Core pg. 135): "Once per day you can cast nature incarnate, even if you don't have it prepared".
  "feat-4767": [{ uses: 1, tradition: "primal", attribute: "wis", spells: ["spell-1612"] }],
  // Esoterica (Divine Mysteries pg. 288): "choose one common cantrip from the divine spell list and one common cantrip from the
  // occult spell list … innate spells at will … Intelligence is your spellcasting attribute".
  "methodology-9": [
    { uses: 0, choose: 1, cantrip: true, attribute: "int", list: { tradition: "divine", cantrip: true } },
    { uses: 0, choose: 1, cantrip: true, attribute: "int", list: { tradition: "occult", cantrip: true } }
  ],
  // Esoteric Spellcasting e Greater (Divine Mysteries pp. 288–289): uma magia de cada rank por dia, todas da tradição
  // escolhida no talento, com a INT da Esoterica.
  "feat-7558": [{ rank: 1 }, { rank: 2, minLevel: 6 }, { rank: 3, minLevel: 8 }].map(esoteric),
  "feat-7564": [{ rank: 4 }, { rank: 5, minLevel: 12 }, { rank: 6, minLevel: 14 }].map(esoteric)
};
var innateGrants = (entry2) => INNATE_SUPPLEMENT[entry2.aon?.id ?? ""] ?? (entry2.innate?.length ? entry2.innate : void 0);

// src/modules/character-builder/engine/bard.ts
var MUSES = ["enigma", "maestro", "polymath", "warrior", "zoophonia", "trickster"];
var MUSE_SPELLS = {
  "muse-5": "spell:spell-1709",
  "muse-6": "spell:spell-1678",
  "muse-7": "spell:spell-1631",
  "muse-8": "spell:spell-1524",
  "muse-9": "spell:spell-1694",
  "muse-10": "spell:spell-2636"
};
var MULTIFARIOUS = /* @__PURE__ */ new Set(["feat:feat-4585", "feat:feat-187"]);
var MARTIAL_PERFORMANCE = "feat:feat-4576";
var PERFORMANCE_FOR = /* @__PURE__ */ new Set(["deception", "diplomacy", "intimidation"]);
var ALL_SIGNATURE = "feat:feat-4641";
var FACELESS_TRICKSTER = "feat:feat-9565";
var FACELESS_SPELLS = [{ id: "spell:spell-1626", rank: 1 }, { id: "spell:spell-1440", rank: 2 }];
var BARD_NOTES = {
  "feat:feat-4583": tr(
    "o livro de magias ocultas e a magia do dia (a mais no repert\xF3rio, ou uma assinatura a mais) n\xE3o entram no Criador; anote-os (Player Core pg. 101).",
    "the book of occult spells and the daily spell (added to your repertoire, or an extra signature spell) are not in the Builder; note them (Player Core pg. 101)."
  ),
  "feat:feat-4636": tr(
    "as magias de outras tradi\xE7\xF5es entram no livro do Esoteric Polymath, que n\xE3o est\xE1 no Criador; anote-as (Player Core pg. 107).",
    "spells from other traditions go in the Esoteric Polymath book, which is not in the Builder; note them (Player Core pg. 107)."
  ),
  "feat:feat-4605": tr(
    "per\xEDcia destreinada soma o seu n\xEDvel como b\xF4nus de profici\xEAncia; os n\xFAmeros de per\xEDcia n\xE3o incluem isso, ent\xE3o some-o em jogo (Player Core pg. 104).",
    "untrained skills add your level as a proficiency bonus; the skill numbers do not include it, so add it in play (Player Core pg. 104)."
  ),
  "feat:feat-4631": tr(
    "uma vez por dia, lan\xE7a uma magia sem gastar espa\xE7o, menos do seu rank mais alto; a conta de magias por dia n\xE3o muda (Player Core pg. 107).",
    "once per day, you cast a spell without a slot, except at your highest rank; spells per day do not change (Player Core pg. 107)."
  ),
  "feat:feat-4635": tr(
    "voc\xEA fica acelerado (quickened) para sempre, com a a\xE7\xE3o extra s\xF3 para truques de composi\xE7\xE3o de uma a\xE7\xE3o; a Ficha n\xE3o marca isso (Player Core pg. 107).",
    "you are permanently quickened, with the extra action only for 1-action composition cantrips; the sheet does not track it (Player Core pg. 107)."
  ),
  "feat:feat-4044": tr(
    "na postura, resist\xEAncia 5 (metade do n\xEDvel a partir do 12\xBA) a \xE1gua, fogo, negativo ou frio, \xE0 sua escolha; ela n\xE3o entra nas resist\xEAncias (Impossible Lands pg. 126).",
    "in the stance, resistance 5 (half your level from 12th) to water, fire, negative, or cold, your choice; it is not in the resistances (Impossible Lands pg. 126)."
  ),
  "feat:feat-5420": tr(
    "o companheiro animal vira treinado em Performance (perito se j\xE1 era); o bloco dele n\xE3o mostra isso (Howl of the Wild pg. 65).",
    "your animal companion becomes trained in Performance (expert if already trained); its stat block does not show it (Howl of the Wild pg. 65)."
  )
};

// src/modules/character-builder/engine/necromancer.ts
var upTo3 = (steps2, level) => steps2.filter((l) => level >= l).length;
var UNDEAD_LORE = "lore:undead";
var undeadLoreRank = (level) => 1 + upTo3([3, 7, 15], level);
var METHODS = ["puppeteer", "reaper"];
var FASCINATIONS = ["blood", "bone", "flesh", "spirit"];
function necromancerPrereq(lower2, className, has2) {
  const own = className === "Necromancer";
  if (lower2 === "mastery of life and death") return own;
  const wanted = /^(puppeteer|reaper) fatal method$|^(blood|bone|flesh|spirit) grim fascination$/.exec(lower2);
  if (!wanted) return void 0;
  if (!own) return false;
  if (has2.has(wanted[1] ?? wanted[2])) return true;
  return (wanted[1] ? METHODS : FASCINATIONS).some((n) => has2.has(n)) ? false : null;
}
var deadSanctification = (has2) => has2.has("the hallowed dead") ? "holy" : has2.has("the unholy dead") ? "unholy" : void 0;
var REINFORCED_SKELETON = "feat:feat-9141";
var CONJURER = "feat-9118";
var EXPANDED = "feat-9132";
var RESURRECTION = "feat-9150";
var DIRGE_FEATS = {
  // "You learn the summon undead spell" (Conjurer of Corpses, pg. 36).
  [CONJURER]: [["spell:spell-1706", 1]],
  // Grisly Growths, e "as soon as you gain the ability to cast necromancer spells of that rank" Execute, Desiccate e Massacre
  // (Expanded Necromancy, pg. 37).
  [EXPANDED]: [["spell:spell-1998", 5], ["spell:spell-1519", 7], ["spell:spell-1484", 8], ["spell:spell-1596", 9]],
  // "You add raise dead to your dirge and can cast it as an occult spell" (Unholy Resurrection, pg. 39).
  [RESURRECTION]: [["spell:spell-1645", 6]]
};
var dirgeSpells = (taken, perDay, own) => taken.flatMap((feat) => (DIRGE_FEATS[feat.id] ?? []).filter(([id, rank]) => (perDay[rank] ?? 0) > 0 && !(feat.id === CONJURER && own.has(id))).map(([id, rank]) => ({ id, rank, from: feat.name })));
function addDirgeSlots(taken, perDay) {
  const top = perDay.reduce((high, n, rank) => rank > 0 && rank < 10 && n > 0 ? rank : high, 0);
  for (const id of [CONJURER, RESURRECTION]) if (top && taken.has(id)) perDay[top]++;
}
var NECROMANCER_NOTES = {
  "feat:feat-9105": tr(
    "voc\xEA aprende o ritual Create Undead e o lan\xE7a sem conjurador secund\xE1rio; marque-o nos rituais da aba Magias (Impossible Magic pg. 35).",
    "you learn the Create Undead ritual and cast it without a secondary caster; mark it under rituals on the Spells tab (Impossible Magic pg. 35)."
  ),
  "feat:feat-9109": tr(
    "cada thrall que voc\xEA cria ganha escalada ou nata\xE7\xE3o (ou voo, do 8\xBA n\xEDvel em diante), igual ao Deslocamento dele (Impossible Magic pg. 35).",
    "each thrall you create gains a climb or swim Speed (or a fly Speed, from 8th level), equal to its land Speed (Impossible Magic pg. 35)."
  ),
  "feat:feat-9110": tr(
    "a arma de osso n\xE3o entra no invent\xE1rio: +1 striking; +2 striking no 10\xBA, +2 greater striking no 12\xBA, +3 greater striking no 16\xBA e +3 major striking no 19\xBA (Impossible Magic pg. 35).",
    "the bone weapon is not in the inventory: +1 striking; +2 striking at 10th, +2 greater striking at 12th, +3 greater striking at 16th, and +3 major striking at 19th (Impossible Magic pg. 35)."
  ),
  "feat:feat-9118": tr(
    "Summon Undead j\xE1 est\xE1 no dirge, e o espa\xE7o a mais do rank mais alto (at\xE9 o 9\xBA) j\xE1 entra na conta, mas s\xF3 prepara Summon Undead (Impossible Magic pg. 36).",
    "Summon Undead is already in your dirge, and the extra slot of your highest rank (up to 9th) is already counted, but it prepares only Summon Undead (Impossible Magic pg. 36)."
  ),
  "feat:feat-9129": tr(
    "ao destruir um thrall, voo de 30 p\xE9s por 1 minuto, uma vez por hora (sem limite de uso nem de dura\xE7\xE3o do 16\xBA n\xEDvel em diante); a ficha n\xE3o lista esse Deslocamento (Impossible Magic pg. 37).",
    "when you destroy a thrall, fly Speed 30 feet for 1 minute, once per hour (no use or duration limit from 16th level); the sheet does not list this Speed (Impossible Magic pg. 37)."
  ),
  "feat:feat-9141": tr(
    "o +5 de status no Deslocamento j\xE1 entra na conta; ao destruir um thrall ele vira +10 por 1 rodada, e isso se soma em jogo (Impossible Magic pg. 39).",
    "the +5 status bonus to Speed is already counted; when you destroy a thrall it becomes +10 for 1 round, which you add in play (Impossible Magic pg. 39)."
  ),
  "feat:feat-9150": tr(
    "Raise Dead j\xE1 est\xE1 no dirge, e o espa\xE7o a mais do rank mais alto (at\xE9 o 9\xBA) j\xE1 entra na conta, mas s\xF3 prepara Raise Dead; quem volta ganha o tra\xE7o undead (Impossible Magic pg. 39).",
    "Raise Dead is already in your dirge, and the extra slot of your highest rank (up to 9th) is already counted, but it prepares only Raise Dead; the returned creature gains the undead trait (Impossible Magic pg. 39)."
  ),
  "feat:feat-9162": tr(
    "voc\xEA est\xE1 sempre sob Bind Heroic Spirit de 10\xBA rank: +2 de status em ataques e salvaguardas; os n\xFAmeros n\xE3o incluem isso, ent\xE3o some-o em jogo (Impossible Magic pp. 41 e 180).",
    "you are always under a 10th-rank Bind Heroic Spirit: +2 status to attack rolls and saves; the numbers do not include it, so add it in play (Impossible Magic pp. 41 and 180)."
  )
};
function thrallNote({ level, own, has: has2, attack }) {
  const dice = 1 + upTo3([5, 9, 13, 17], level);
  const mine = (name) => own && has2.has(name);
  const holy = deadSanctification(has2);
  const extra = level >= 10 ? 2 : 1;
  const speed = mine("bone") ? 20 : 15;
  const hit = attack >= 0 ? `+${attack}` : `${attack}`;
  const parts = [
    own ? tr(
      "Create Thrall cria 2 thralls, ou 1 que j\xE1 age com Command a Thrall; a quantidade n\xE3o sobe com o n\xEDvel",
      "Create Thrall makes 2 thralls, or 1 that acts at once with Command a Thrall; the number does not rise with level"
    ) : tr("uma a\xE7\xE3o, uma vez por turno, cria 1 thrall a at\xE9 30 p\xE9s", "a single action, once per turn, creates 1 thrall within 30 feet"),
    tr(
      `cada um dura 1 minuto, tem 1 PV e Deslocamento ${speed} p\xE9s, e o Strike dele \xE9 ${hit} para ${dice}d6${holy ? ` + ${extra} espiritual (${holy})` : ""}`,
      `each lasts 1 minute, has 1 HP and Speed ${speed} feet, and its Strike is ${hit} for ${dice}d6${holy ? ` + ${extra} spirit (${holy})` : ""}`
    ),
    ...mine("puppeteer") ? [tr(
      "Puppeteer: uma vez por rodada, 1 thrall a mais; Consume Thrall, uma vez por dia com 0 Pontos de Foco, d\xE1 1 ponto s\xF3 para grave spells",
      "Puppeteer: once per round, 1 more thrall; Consume Thrall, once per day at 0 Focus Points, gives 1 point only for grave spells"
    )] : [],
    ...mine("reaper") ? [tr(
      "Reaper: uma vez por rodada, depois de Create Thrall, um Strike corpo a corpo como a\xE7\xE3o livre contra uma criatura adjacente a um thrall seu",
      "Reaper: once per round, after Create Thrall, a melee Strike as a free action against a creature adjacent to one of your thralls"
    )] : [],
    // Os PV do Blood sobem nos mesmos níveis que os dados do Strike.
    ...mine("blood") ? [tr(`Blood: voc\xEA recupera ${dice} PV sempre que um thrall seu \xE9 destru\xEDdo`, `Blood: you regain ${dice} HP whenever one of your thralls is destroyed`)] : [],
    ...mine("flesh") ? [tr("Flesh: o thrall destru\xEDdo pode deixar terreno dif\xEDcil no espa\xE7o dele por 10 minutos", "Flesh: a destroyed thrall can leave difficult terrain in its space for 10 minutes")] : [],
    ...mine("spirit") ? [tr("Spirit: o Strike dos thralls pode causar dano espiritual ou de vazio", "Spirit: the thralls' Strikes can deal spirit or void damage")] : []
  ].join("; ");
  return own ? tr(`Thralls: ${parts} (Impossible Magic pp. 27\u201330 e 181).`, `Thralls: ${parts} (Impossible Magic pp. 27\u201330 and 181).`) : tr(`Thralls: ${parts} (Impossible Magic pp. 27 e 89).`, `Thralls: ${parts} (Impossible Magic pp. 27 and 89).`);
}

// src/modules/character-builder/engine/favoredWeapon.ts
var DEADLY_SIMPLICITY = "feat:feat-4642";
var DEADLY_SIMPLICITY_IDS = /* @__PURE__ */ new Set([DEADLY_SIMPLICITY, "feat:feat-264"]);
var isDeadlySimplicity = (id) => DEADLY_SIMPLICITY_IDS.has(id);
var SIMPLICITY_GRANTS = {
  "doctrine:doctrine-5": { className: "Cleric", source: "Warpriest (Player Core pg. 112)" },
  "doctrine:doctrine-3": { className: "Cleric", source: "Warpriest (Core Rulebook pg. 120)" },
  [BATTLE_CREED]: { className: "Cleric", source: "Battle Creed (Divine Mysteries pg. 272)" },
  [VINDICATION]: { className: "Ranger", source: "Vindicator (War of Immortals pg. 64)", smallUnarmed: true }
};
var NATURAL_ATTACK = /^(claws?|fangs?|jaws?|nails|tail)$/i;
function favoredWeapons(state, rules) {
  const listed2 = rules.get(state.origin.deity)?.deity?.favoredWeapon;
  if (listed2) return listed2;
  const custom = state.origin.deity?.startsWith("custom:") ? state.origin.custom?.deity?.weapon : void 0;
  return custom ? [custom] : [];
}
function favoredCategory(name, rules) {
  const weapon = rules.byName(name, "weapon")?.item?.weapon;
  if (weapon?.category) return { category: weapon.category.toLowerCase(), die: weapon.die };
  return NATURAL_ATTACK.test(name.trim()) ? { category: "unarmed" } : void 0;
}
function simplicityApplies(favored, rules, smallUnarmed = false) {
  const results = favored.map((name) => {
    const found = favoredCategory(name, rules);
    if (!found) return "unknown";
    if (found.category === "simple") return "yes";
    if (found.category !== "unarmed") return "no";
    if (!smallUnarmed) return "yes";
    return found.die ? dieFaces(found.die) < 6 ? "yes" : "no" : "unknown";
  });
  return results.includes("yes") ? "yes" : results.includes("unknown") ? "unknown" : "no";
}
var dieFaces = (die) => Number(/d(\d+)/.exec(die)?.[1] ?? 0);
var DIE_STEPS = [4, 6, 8, 10, 12];
function simplicityDie(die, category) {
  const at = DIE_STEPS.indexOf(dieFaces(die));
  if (at < 0 || !["simple", "unarmed"].includes(category)) return die;
  if (category === "unarmed" && DIE_STEPS[at] < 6) return "d6";
  return nextDie(die);
}
function nextDie(die) {
  const at = DIE_STEPS.indexOf(dieFaces(die));
  return at < 0 ? die : `d${DIE_STEPS[Math.min(at + 1, DIE_STEPS.length - 1)]}`;
}

// src/modules/character-builder/engine/rogue.ts
var ELDRITCH_TRICKSTER = "racket:racket-4";
var TRICKSTER_DEDICATION = "awarded:racket-4/choice:eldritchTrickster";
var SKILL_MASTERY = /* @__PURE__ */ new Set(["feat-5096", "feat-6208", MAGICAL_KNOWLEDGE]);
var SPELLCASTING_DEDICATIONS = {
  animist: "feat:feat-7219",
  bard: "feat:feat-5057",
  cleric: "feat:feat-5066",
  druid: "feat:feat-5073",
  magus: "feat:feat-9284",
  necromancer: "feat:feat-9292",
  oracle: "feat:feat-6217",
  psychic: "feat:feat-8391",
  sorcerer: "feat:feat-6225",
  summoner: "feat:feat-9307",
  witch: "feat:feat-5099",
  wizard: "feat:feat-5106"
};
var isSpellcastingDedication = (entry2) => (entry2.traits ?? []).some((t) => /^dedication$/i.test(t)) && entry2.name.replace(/ Dedication$/i, "").toLowerCase() in SPELLCASTING_DEDICATIONS;
var featLevel = (entry2, has2) => entry2.id === "feat:feat-562" && has2.has("eldritch trickster") ? 2 : entry2.level ?? 0;
function sneakAttackDice(features, level, strike) {
  const own = features.has("sneak attack");
  if (!own && !features.has("sneak attacker")) return null;
  const ruffian = features.has("ruffian") && strike.category !== "unarmed" && Number(strike.die.replace(/^\d*d/, "")) <= (strike.category === "simple" ? 8 : 6);
  const avenger = features.has("avenger") && strike.favored;
  if (!strike.ranged && !strike.finesse && !strike.agile && !(own && (ruffian || avenger))) return null;
  return own ? `${1 + [5, 11, 17].filter((l) => level >= l).length}d6 precision` : `1d${level >= 6 ? 6 : 4} precision`;
}
var reflexMaster = [{ key: "ActiveEffectLike", mode: "upgrade", path: "system.saves.reflex.rank", value: 3 }];
var skillFeat = [{ key: "ChoiceSet", flag: "skillFeat", choices: { itemType: "feat", filter: ["item:trait:skill", { lte: ["item:level", "self:level"] }] } }];
var ROGUE_RULES = {
  // Evasiveness: "Your proficiency rank for Reflex saves increases to master" (Player Core pg. 221; Player Core 2 pg. 182).
  "feat-5098": reflexMaster,
  "feat-6239": reflexMaster,
  // Skill Mastery: "You gain a skill feat associated with one of the skills you chose". Os dois aumentos estão em `skills.ts`.
  "feat-5096": skillFeat,
  "feat-6208": skillFeat,
  // Magical Knowledge: "a skill feat associated with each of the skills you chose" (Dark Archive Remastered pg. 49).
  [MAGICAL_KNOWLEDGE]: [...skillFeat, { ...skillFeat[0], flag: "skillFeat2" }]
};
var SWASHBUCKLER_DEDICATION = "feat-6233";
var SWASHBUCKLERS_SPEED = "feat:feat-6238";
var withRascal = (rules) => rules.map((r) => r.key === "ChoiceSet" && r.flag === "skill" && Array.isArray(r.choices) ? { ...r, choices: [...r.choices, { label: "PF2E.Skill.Thievery", value: "thievery", predicate: ["feature:rascal"] }] } : r);

// src/modules/character-builder/engine/oracle.ts
var MYSTERY_SKILLS = {
  "mystery-12": "society",
  "mystery-13": "athletics",
  "mystery-14": "medicine",
  "mystery-15": "nature",
  "mystery-16": "acrobatics",
  "mystery-17": "medicine",
  "mystery-18": "occultism",
  "mystery-19": "nature",
  "mystery-20": "occultism",
  "mystery-21": "nature",
  "mystery-22": "occultism",
  "mystery-23": "occultism"
};
var mysterySkill = (entry2) => MYSTERY_SKILLS[entry2?.aon?.id ?? ""];
var mysteryLore = (entry2) => entry2?.aon?.id === "mystery-18";
var MYSTERY = /^(?:(ancestors|ash|battle|blight|bones|cosmos|flames?|life|lore|tempest|time) mystery|oracle of (bones))$/;
function oraclePrereq(lower2, className, has2) {
  const wanted = MYSTERY.exec(lower2);
  const own = className === "Oracle", oracle = own || has2.has("oracle dedication");
  if (lower2 === "any oracle mystery") return oracle;
  if (lower2 === "initial revelation spell") return own || has2.has("first revelation");
  if (!wanted) return void 0;
  const name = (wanted[1] ?? wanted[2]).replace(/^flame$/, "flames");
  if (!oracle) return false;
  if (has2.has(name)) return true;
  return ["ancestors", "ash", "battle", "blight", "bones", "cosmos", "flames", "life", "lore", "tempest", "time"].some((n) => has2.has(n)) ? false : null;
}
var GIFTED_POWER = "feat-6064";
function addGiftedPower(perDay) {
  const top = perDay.reduce((high, n, rank) => rank > 0 && rank < 10 && n > 0 ? rank : high, 0);
  if (top) perDay[top]++;
}
var MYSTERIOUS_REPERTOIRE = "feat-6079";

// src/modules/character-builder/engine/gunslinger.ts
var weaponGroup = (name, group) => /^bow$/i.test(group ?? "") && /\bcrossbow\b/i.test(name) ? "Crossbow" : group;
function slingersPrecision(features, group, traits) {
  if (!features.has("slinger's precision") || traits.includes("repeating")) return null;
  const legend = features.has("gunslinging legend");
  if (group === "firearm") return legend ? "1d6 precision" : "1d4 precision";
  return group === "crossbow" ? `${legend ? 3 : 2} precision` : null;
}
var rangedHalf = (features, id) => features.has("slinger's precision") && id.endsWith("--melee") ? id.slice(0, -"--melee".length) : void 0;
var ADVANCED_SHOOTER_ID = "feat:feat-3169";
var ADVANCED_SHOOTER = [{
  key: "MartialProficiency",
  slug: "advanced-shooter",
  sameAs: "martial",
  definition: ["item:category:advanced", { or: ["item:group:crossbow", "item:group:firearm"] }]
}];
function waySkill(entry2, choices, key) {
  if (entry2?.type !== "way") return void 0;
  const path = (entry2.rules ?? []).map((r) => r.key === "ActiveEffectLike" && typeof r.path === "string" ? r.path : "").find((p) => p.startsWith("system.skills."));
  const fixed = /^system\.skills\.([a-z]+)\.rank$/.exec(path ?? "")?.[1];
  if (fixed || !path) return fixed;
  const picked = choices[`${key}/choice:skill`];
  return picked && "value" in picked && ["deception", "intimidation"].includes(picked.value) ? picked.value : void 0;
}
var MUNITIONS_CRAFTER = "feat:feat-3158";
var MUNITIONS_MACHINIST = "feat:feat-3172";
var MUNITION_FORMULAS = 5;
var isMunition = (entry2) => !!entry2 && (/^alchemical ammunition$/i.test(entry2.item?.subcategory ?? "") || !!entry2.traits?.some((t) => /^bomb$/i.test(t)));
function munitionNotes(taken, level, formulas) {
  const notes = [];
  const crafter = taken.get(MUNITIONS_CRAFTER);
  if (crafter) {
    const daily = 4 + Math.ceil(level / 2);
    notes.push({ ref: crafter, message: tr(
      `Munitions Crafter: ${daily} consum\xEDveis por dia pela alquimia avan\xE7ada, s\xF3 bombas ou muni\xE7\xE3o alqu\xEDmica (a muni\xE7\xE3o sai em lotes de 4). O livro traz a p\xF3lvora e quatro f\xF3rmulas de 1\xBA n\xEDvel, e h\xE1 ${formulas} de ${MUNITION_FORMULAS} em Equipamento (Guns & Gears Remastered pg. 111).`,
      `Munitions Crafter: ${daily} consumables per day through advanced alchemy, only bombs or alchemical ammunition (ammunition comes in batches of 4). The book holds black powder and four 1st-level formulas, and there are ${formulas} of ${MUNITION_FORMULAS} under Equipment (Guns & Gears Remastered pg. 111).`
    ) });
  }
  const machinist = taken.get(MUNITIONS_MACHINIST);
  if (machinist) notes.push({ ref: machinist, message: tr(
    "Munitions Machinist: at\xE9 4 frascos vers\xE1teis por dia para a Quick Alchemy, s\xF3 bombas ou muni\xE7\xE3o alqu\xEDmica (Guns & Gears Remastered pg. 113).",
    "Munitions Machinist: up to 4 versatile vials per day for Quick Alchemy, only bombs or alchemical ammunition (Guns & Gears Remastered pg. 113)."
  ) });
  return notes;
}
var DRAWING_DEED = "initial deed that allows you to interact to draw a weapon";

// src/modules/character-builder/engine/prereqs.ts
var TRADITION_SKILL = { arcane: "arcana", primal: "nature", occult: "occultism", divine: "religion" };
var SUBCLASS_WORDS = /^(.+?) (instinct|order|muse|mystery|patron|racket|bloodline|doctrine|style|way|methodology|school|cause|innovation|implement|research field|hunter['’]s edge|edge|conscious mind|subconscious mind|ikon|lesson|practice|hybrid study)$/;
var WAY = /^way of the \w+$/;
var SUBCONSCIOUS = ["emotional acceptance", "gathered lore", "precise discipline", "wandering reverie"];
var RENAMED = {
  "attack of opportunity": "reactive strike",
  // A tabela do Rogue diz "Debilitating Strikes" (Player Core pg. 164) e os talentos, "Debilitating Strike" (pg. 175).
  "debilitating strike": "debilitating strikes"
};
var RACKETS = ["avenger", "eldritch trickster", "mastermind", "ruffian", "scoundrel", "thief"];
var ORDER_ALSO = { cultivation: ["leaf"], spore: ["leaf"], untamed: ["wild"], wild: ["untamed"] };
var orderNames = (name) => [name.toLowerCase(), ...ORDER_ALSO[name.toLowerCase()] ?? []].map((n) => `${n} order`);
var METHODOLOGY = /^(alchemical sciences|empiricism|esoterica|forensic medicine|interrogation)( methodology)?$/;
var DRUID_ORDER = /^(animal|cultivation|flame|leaf|spore|stone|storm|untamed|wave|wild) order$/;
var HYBRID_STUDY = /^(aloof firmament|inexorable iron|laughing shadow|resurgent maelstrom|sparkling targe|starlit span|twisting tree|twofold tine|unfurling brocade|volatile spark)( hybrid study)?$/;
var INNOVATIONS = ["armor", "construct", "weapon", "light mortar"];
function inventorPart(text, lower2, ctx) {
  const ok = { text, result: "ok" };
  const fail = { text, result: "fail", reason: tr(`precisa de: ${text}`, `needs: ${text}`) };
  const own = ctx.className === "Inventor";
  if (/\binnovation$/.test(lower2)) {
    const wanted = lower2.replace(/ innovation\b/g, "").split(/,\s*(?:or\s+)?|\s+or\s+/);
    if (!wanted.every((n) => INNOVATIONS.includes(n))) return null;
    if (!own && !ctx.has.has("inventor dedication")) return ctx.className ? fail : null;
    const mine = INNOVATIONS.filter((n) => ctx.has.has(n));
    return !mine.length ? null : mine.some((n) => wanted.includes(n)) ? ok : fail;
  }
  if (lower2 === "construct companion") {
    if (ctx.has.has("prototype companion") || (own || ctx.has.has("inventor dedication")) && ctx.has.has("construct")) return ok;
    return own && INNOVATIONS.some((n) => ctx.has.has(n)) ? fail : null;
  }
  if (lower2 === "initial modification" && own) return ok;
  return null;
}
function kineticistPart(text, lower2, ctx) {
  const own = ctx.className === "Kineticist";
  if (lower2 === "base kinesis") return own ? { text, result: "ok" } : null;
  if (!ctx.kinetic || !own && !ctx.has.has("kineticist dedication")) return null;
  const count = ctx.kinetic.elements.length;
  const met = lower2 === "exactly one kinetic element" ? count ? count === 1 : void 0 : lower2 === "two or more kinetic elements" ? count ? count > 1 : void 0 : /^one or more stance impulses that affect your kinetic aura$/.test(lower2) ? ctx.kinetic.stance : void 0;
  if (met === void 0) return null;
  return met ? { text, result: "ok" } : { text, result: "fail", reason: tr(`precisa de: ${text}`, `needs: ${text}`) };
}
var RANKS = { trained: 1, expert: 2, master: 3, legendary: 4 };
var RANK_PT = {
  trained: tr("treinado", "trained"),
  expert: tr("perito", "expert"),
  master: tr("mestre", "master"),
  legendary: tr("lend\xE1rio", "legendary")
};
function targetLabel(raw) {
  const t = raw.trim();
  if (SKILL_KEYS.includes(t)) return SKILL_LABEL[t];
  const save = /^(perception|fortitude|reflex|will)( saves?)?$/.exec(t);
  if (save) return SAVE_LABEL[save[1]] + (save[2] ? tr(" (salvamento)", " save") : "");
  const lore = / lore$/.exec(t) && !/\ba lore\b|\bany\b/.test(t) ? t.replace(/ lore$/, "") : null;
  return lore ? tr(`Lore (${lore.replace(/\b\w/g, (c) => c.toUpperCase())})`, `${lore.replace(/\b\w/g, (c) => c.toUpperCase())} Lore`) : t;
}
var ATTR = {
  strength: "str",
  dexterity: "dex",
  constitution: "con",
  intelligence: "int",
  wisdom: "wis",
  charisma: "cha"
};
function proficiencyKey(target) {
  const m = /^(simple|martial|advanced) weapons?$|^(light|medium|heavy) armor$/.exec(target);
  if (m) return m[1] ?? m[2];
  if (/^unarmed (attacks?|strikes?)$/.test(target)) return "unarmed";
  if (/^unarmored defense$/.test(target)) return "unarmored";
  return void 0;
}
function combine(text, parts) {
  const failed = parts.find((p) => p.result === "fail");
  if (failed) return { text, result: "fail", reason: failed.reason ?? failed.text };
  return { text, result: parts.every((p) => p.result === "ok") ? "ok" : "unknown" };
}
function splitParts(text) {
  return text.split(";").flatMap((group) => {
    const items = group.split(/,(?![^()]*\))/).map((p) => p.trim()).filter(Boolean);
    return items.length > 1 && /^or\b/i.test(items[items.length - 1]) ? [items.join(", ")] : items;
  });
}
function evalCult(text, lower2, ctx) {
  const cult = ctx.cult ?? {};
  const decide = (met) => met === void 0 ? { text, result: "unknown" } : met ? { text, result: "ok" } : { text, result: "fail", reason: tr(`precisa de: ${text}`, `needs: ${text}`) };
  const font = /^(harmful|healing) font$/.exec(lower2);
  if (font) return decide(cult.font && cult.font === (font[1] === "healing" ? "heal" : "harm"));
  if (/^deity that allows clerics to have both fonts$/.test(lower2)) return decide(cult.fonts && cult.fonts.length > 1);
  if (/^you follow a deity with [“"]holy[”"] or [“"]unholy[”"] sanctification$/.test(lower2)) return decide(cult.sanctions && cult.sanctions.length > 0);
  if (/^you (are not|aren['’]t) sanctified with the holy or unholy trait$/.test(lower2)) return decide(!cult.sanctification);
  const not = /^you (?:are not|aren['’]t|do not have the|don['’]t have the) (holy|unholy)(?: trait)?$/.exec(lower2);
  if (not) return decide(cult.sanctification !== not[1]);
  const trait = /^(?:\[champion\] |you are )?(holy|unholy)(?: trait)?$/.exec(lower2);
  if (trait) return decide(cult.sanctification ? cult.sanctification === trait[1] : cult.sanctions && !cult.sanctions.includes(trait[1]) ? false : void 0);
  if (/^deity with a simple or unarmed attack favored weapon$/.test(lower2)) return decide(cult.simpleWeapon);
  if (/^trained with your deity['’]s favored weapon$/.test(lower2)) return decide(cult.weaponRank === void 0 ? void 0 : cult.weaponRank >= 1);
  if (/^can['’]t be .*\bor\b/.test(lower2)) return decide(void 0);
  return void 0;
}
var DEVOTION_SPELLS = ["lay on hands", "shields of the spirit", "touch of the void"];
function sanctificationPart(text, lower2, ctx) {
  const m = /^(you aren['’]t |you are |you do not have the |you are not sanctified with the )?(holy|unholy|holy or unholy)( trait)?$/.exec(lower2);
  if (!m) return null;
  if (ctx.sanctification === void 0) return null;
  const has2 = ctx.sanctification !== null && m[2].split(" or ").includes(ctx.sanctification);
  if (/\b(?:aren['’]t|not)\b/.test(m[1] ?? "")) return has2 ? { text, result: "fail", reason: tr(`n\xE3o vale para quem \xE9 ${ctx.sanctification}`, `not available if you're ${ctx.sanctification}`) } : { text, result: "ok" };
  const want = m[2].replace(" or ", tr(" ou ", " or "));
  return has2 ? { text, result: "ok" } : { text, result: "fail", reason: tr(`precisa ser ${want} (santifica\xE7\xE3o da divindade)`, `needs to be ${want} (your deity's sanctification)`) };
}
function championPart(text, lower2, ctx) {
  const own = ctx.className === "Champion";
  const ok = { text, result: "ok" };
  const plain = lower2.replace(/’/g, "'");
  if (plain === "champion's aura") return own || ctx.has.has("champion dedication") ? ok : null;
  const fail = (reason) => ({ text, result: "fail", reason });
  const mine = ctx.cause?.[0];
  if (/^champion's reaction\b/.test(plain)) {
    if (!own && !ctx.has.has("champion's reaction")) return null;
    const listed2 = /\(including the (.+?) causes\)/.exec(plain)?.[1].split(/,\s*(?:and\s+)?|\s+and\s+/);
    if (!listed2) return ok;
    if (!mine) return null;
    return listed2.includes(mine) ? ok : fail(tr(`a rea\xE7\xE3o da causa ${mine} n\xE3o serve (${listed2.join(", ")})`, `the ${mine} cause's reaction doesn't qualify (${listed2.join(", ")})`));
  }
  const cause = /^(.+) cause$/.exec(plain)?.[1];
  if (cause && mine) return ctx.cause.includes(cause) ? ok : fail(tr(`precisa da causa ${cause}`, `needs the ${cause} cause`));
  if (plain === "retributive strike" && mine) return mine === "justice" && (own || ctx.has.has("champion's reaction")) ? ok : fail(tr("precisa da causa justice", "needs the justice cause"));
  const ally = /^divine ally \((blade|shield|steed)\)$/.exec(plain)?.[1];
  if (ally) return ctx.has.has({ blade: "blessed armament", shield: "blessed shield", steed: "faithful steed" }[ally]) ? ok : null;
  if (/^blessed (armament|shield|swiftness)$/.test(plain) && !ctx.has.has(plain) && [...ctx.has].some((n) => /^blessed (armament|shield|swiftness)$/.test(n))) {
    return fail(tr(`precisa da b\xEAn\xE7\xE3o ${text}`, `needs the ${text} blessing`));
  }
  const spell2 = /^(?:devotion spell )?\(?_([^_]+)_\)?$/.exec(plain)?.[1];
  if (spell2 && ctx.focusSpells) {
    if (ctx.focusSpells.has(spell2)) return ok;
    if (DEVOTION_SPELLS.includes(spell2) && !ctx.focusOpen) return fail(tr(`precisa da magia de devo\xE7\xE3o ${spell2}`, `needs the ${spell2} devotion spell`));
  }
  if (/^any feat with the oath\s+trait$/.test(plain) && ctx.featTraits) return ctx.featTraits.has("oath") ? ok : fail(tr("precisa de um talento com o tra\xE7o Oath", "needs a feat with the oath trait"));
  return null;
}
function animistPart(text, lower2, ctx) {
  const need = animistPrereq(lower2, ctx.apparitionLores, ctx.has);
  return need && { text, result: need.ok === null ? "unknown" : need.ok ? "ok" : "fail", ...need.ok === false ? { reason: need.reason } : {} };
}
function evalOne(raw, ctx) {
  const text = raw.trim();
  const only2 = /^\[([A-Za-z]+)\]\s+(.+)$/.exec(text);
  if (only2) {
    const inner = evalOne(only2[2], ctx);
    const mine = ctx.className?.toLowerCase() === only2[1].toLowerCase() || ctx.has.has(`${only2[1].toLowerCase()} dedication`);
    return mine ? { ...inner, text } : { text, result: "ok" };
  }
  const lower2 = text.toLowerCase().replace(/\.$/, "");
  const special = sanctificationPart(text, lower2, ctx) ?? evalCult(text, lower2, ctx) ?? championPart(text, lower2, ctx) ?? inventorPart(text, lower2, ctx) ?? kineticistPart(text, lower2, ctx) ?? thaumaturgePart(text, lower2, ctx) ?? animistPart(text, lower2, ctx);
  if (special) return special;
  if (ctx.eidolon && lower2 === "your eidolon is a phantom") return ctx.eidolon.phantom ? { text, result: "ok" } : { text, result: "fail", reason: tr("o eidolon n\xE3o \xE9 um fantasma", "the eidolon is not a phantom") };
  if (ctx.eidolon?.attackTraits && lower2 === "your eidolon has an unarmed attack with the shove or trip trait") {
    return ["shove", "trip"].some((t) => ctx.eidolon.attackTraits.has(t)) ? { text, result: "ok" } : { text, result: "fail", reason: tr("nenhum ataque do eidolon tem Shove ou Trip", "no eidolon attack has shove or trip") };
  }
  const diacritic = diacriticPrereq(lower2, ctx.has);
  if (diacritic !== void 0) return diacritic ? { text, result: "ok" } : { text, result: "fail", reason: tr("precisa de uma runa diacr\xEDtica no repert\xF3rio", "needs a diacritic rune in your repertoire") };
  if (lower2 === TACTICS_REQUIREMENT.toLowerCase() && ctx.tactics !== void 0) return ctx.tactics >= 3 ? { text, result: "ok" } : { text, result: "fail", reason: tr(`voc\xEA prepara ${ctx.tactics} t\xE1tica(s) por dia e o talento pede tr\xEAs (Battlecry! pg. 30)`, `you prepare ${ctx.tactics} tactic(s) a day and the feat asks for three (Battlecry! pg. 30)`) };
  if (/^(harmful font or healing font|healing font or harmful font)$/.test(lower2) && ctx.has.has("divine font")) return { text, result: "ok" };
  const patron = /^(arcane|divine|occult|primal) or (arcane|divine|occult|primal) patron$/.exec(lower2);
  if (patron && ctx.patronTradition) return patron.slice(1).includes(ctx.patronTradition) ? { text, result: "ok" } : { text, result: "fail", reason: tr(`precisa de ${text}`, `needs ${text}`) };
  const alts = /\bor\b/.test(lower2) && !/^(trained|expert|master|legendary) in \w+ or \w+$/.test(lower2) ? lower2.split(/\s*,\s*(?:or\b\s*)?|\s+\bor\b\s*/).map((a) => a.trim().replace(/^or\s+/, "")).filter(Boolean) : [];
  if (alts.length > 1) {
    let prefix = "";
    const results = alts.map((a) => {
      const m = /^((?:trained|expert|master|legendary) in )/.exec(a);
      if (m) prefix = m[1];
      return evalOne(!m && prefix && !/\bin\b/.test(a) ? prefix + a : a, ctx).result;
    });
    const result = results.includes("ok") ? "ok" : results.every((r) => r === "fail") ? "fail" : "unknown";
    return { text, result, ...result === "fail" ? { reason: tr(`nenhuma das op\xE7\xF5es: ${text}`, `none of: ${text}`) } : {} };
  }
  const both = lower2.split(/\s+and\s+(?=(?:trained|expert|master|legendary) in )/);
  if (both.length > 1) return combine(text, both.map((b) => evalOne(b, ctx)));
  const rank = /^(trained|expert|master|legendary) in (?:the )?(.+)$/.exec(lower2);
  if (rank && / and /.test(rank[2]) && !/ or /.test(rank[2])) return combine(text, rank[2].split(/\s+and\s+/).map((t) => evalOne(`${rank[1]} in ${t}`, ctx)));
  if (rank) {
    const need = RANKS[rank[1]];
    const targets = rank[2].split(/\s+or\s+/);
    let anyKnown = false;
    for (const target of targets) {
      const t = target.trim();
      let have = null;
      if (SKILL_KEYS.includes(t)) have = ctx.skillRank(t);
      else if (t === "perception") have = ctx.stat.perception ?? 0;
      else if (/^(fortitude|reflex|will)( saves?)?$/.test(t)) have = ctx.stat[t.split(" ")[0]] ?? 0;
      else if (/ lore$/.test(t) && !/\ba lore\b|\bany\b/.test(t)) have = ctx.loreRank(t.replace(/ lore$/, ""));
      else if (/^your deity['’]s favored weapon$/.test(t)) have = ctx.cult?.weaponRank ?? null;
      else if (/^your deity['’]s divine skill$/.test(t)) have = ctx.cult?.skill ? ctx.skillRank(ctx.cult.skill) : null;
      else if (t === "at least one saving throw") have = Math.max(ctx.stat.fortitude ?? 0, ctx.stat.reflex ?? 0, ctx.stat.will ?? 0);
      else if (t === "at least one skill") have = Math.max(...SKILL_KEYS.map((s) => ctx.skillRank(s)));
      else if (ctx.proficiency && t === "any kind of weapon") have = Math.max(...["simple", "martial", "advanced"].map((k) => ctx.proficiency[k] ?? 0));
      else if (ctx.proficiency && proficiencyKey(t)) have = ctx.proficiency[proficiencyKey(t)] ?? 0;
      if (have === null) continue;
      anyKnown = true;
      if (have >= need) return { text, result: "ok" };
    }
    if (!anyKnown) return { text, result: "unknown" };
    const named = targets.map(targetLabel).join(tr(" ou ", " or "));
    return { text, result: "fail", reason: tr(`precisa ser ${RANK_PT[rank[1]]} em ${named}`, `needs ${RANK_PT[rank[1]]} in ${named}`) };
  }
  const attr = /^(strength|dexterity|constitution|intelligence|wisdom|charisma) (?:\+?(\d)|(\d{2}))$/.exec(lower2);
  if (attr) {
    const have = ctx.attribute[ATTR[attr[1]]];
    const need = attr[2] !== void 0 ? Number(attr[2]) : Math.floor((Number(attr[3]) - 10) / 2);
    return have >= need ? { text, result: "ok" } : { text, result: "fail", reason: tr(`${text} (tem ${have >= 0 ? "+" : ""}${have})`, `${text} (has ${have >= 0 ? "+" : ""}${have})`) };
  }
  if (/^(the )?ability to cast spells$/.test(lower2) && ctx.casting?.any) return { text, result: "ok" };
  if (lower2 === "your spellstrike is charged" && ctx.has.has("spellstrike")) return { text, result: "ok" };
  if (/^(and )?you have at least one spell prepared in a spell slot\.?$/.test(lower2) && ctx.casting?.slots) return { text, result: "ok" };
  if (/^(the )?ability to cast spells from spell slots$/.test(lower2) && ctx.casting?.slots) return { text, result: "ok" };
  if (/^you have a spellcasting class feature$/.test(lower2) && ctx.casting?.classFeature) return { text, result: "ok" };
  if (/^(the )?ability to cast focus spells$/.test(lower2) && ctx.focusPool) return { text, result: "ok" };
  if (lower2 === "bloodline spell" && ctx.bloodline?.own) return { text, result: "ok" };
  const grants = /^bloodline that grants (arcane|divine|occult|primal) spells$/.exec(lower2);
  if (grants && ctx.bloodline?.tradition) return ctx.bloodline.tradition === grants[1] ? { text, result: "ok" } : { text, result: "fail", reason: tr(`precisa de ${text}`, `needs ${text}`) };
  const tradition = /^(arcane|divine|occult|primal) spells$/.exec(lower2);
  if (tradition && ctx.traditions?.includes(tradition[1])) return { text, result: "ok" };
  const known = /^_(.+)_ in your spell repertoire$/.exec(lower2);
  if (known && ctx.repertoire?.has(known[1])) return { text, result: "ok" };
  const oracle = oraclePrereq(lower2, ctx.className, ctx.has);
  if (oracle !== void 0) return oracle === null ? { text, result: "unknown" } : oracle ? { text, result: "ok" } : { text, result: "fail", reason: tr(`precisa de ${text}`, `needs ${text}`) };
  const necromancer = necromancerPrereq(lower2, ctx.className, ctx.has);
  if (necromancer !== void 0) return necromancer === null ? { text, result: "unknown" } : necromancer ? { text, result: "ok" } : { text, result: "fail", reason: tr(`precisa de ${text}`, `needs ${text}`) };
  const heritage = /^(.+?) (heritage|ancestry)$/.exec(lower2);
  if (heritage) {
    const name = heritage[1];
    const mine = [ctx.heritageName, ctx.ancestryName].filter(Boolean).map((n) => n.toLowerCase());
    return mine.includes(name) ? { text, result: "ok" } : { text, result: "fail", reason: tr(`precisa de ${text}`, `needs ${text}`) };
  }
  if (ctx.ancestryName && lower2 === ctx.ancestryName.toLowerCase()) return { text, result: "ok" };
  if (/^(you )?(follow|worship) a deity$|^worshiper of a specific deity$/.test(lower2)) return ctx.deity ? { text, result: "ok" } : { text, result: "fail", reason: tr("precisa de uma divindade", "needs a deity") };
  if (ctx.has.has(lower2) || RENAMED[lower2] && ctx.has.has(RENAMED[lower2])) return { text, result: "ok" };
  if (isArmamentName(lower2)) return { text, result: "fail", reason: tr(`precisa de ${text} (Witch's Armaments)`, `needs ${text} (Witch's Armaments)`) };
  if (ctx.renamed?.(lower2).some((name) => ctx.has.has(name))) return { text, result: "ok" };
  if (lower2 === "wizard dedication" && ctx.has.has("spellshot dedication")) return { text, result: "ok" };
  const slinger = ctx.className === "Gunslinger" || ctx.has.has("gunslinger dedication");
  if (WAY.test(lower2) && ctx.className && (!slinger || [...ctx.has].some((n) => WAY.test(n)))) return { text, result: "fail", reason: tr(`precisa de ${text}`, `needs ${text}`) };
  if (lower2 === DRAWING_DEED && ctx.className) return ctx.className === "Gunslinger" || ctx.has.has("slinger's readiness") ? { text, result: "ok" } : { text, result: "fail", reason: tr("precisa da primeira fa\xE7anha de um caminho (Slinger's Readiness)", "needs a way's initial deed (Slinger's Readiness)") };
  if (DRUID_ORDER.test(lower2) && [...ctx.has].some((n) => DRUID_ORDER.test(n))) return { text, result: "fail", reason: tr(`precisa de ${text}`, `needs ${text}`) };
  const sub = SUBCLASS_WORDS.exec(lower2);
  if (sub?.[2] === "hybrid study" && HYBRID_STUDY.test(lower2) && !ctx.has.has(sub[1]) && (ctx.className && ctx.className !== "Magus" || [...ctx.has].some((n) => HYBRID_STUDY.test(n)))) return { text, result: "fail", reason: tr(`precisa de ${text}`, `needs ${text}`) };
  if (sub && ctx.has.has(sub[1]) && !(sub[2] === "instinct" && ctx.has.has(`${sub[1]} order`))) return { text, result: "ok" };
  if (METHODOLOGY.test(lower2) && [...ctx.has].some((n) => METHODOLOGY.test(n))) return { text, result: "fail", reason: tr(`precisa de ${text}`, `needs ${text}`) };
  if (sub?.[2] === "racket" && RACKETS.includes(sub[1]) && ctx.className && (ctx.className !== "Rogue" || RACKETS.some((r) => ctx.has.has(r)))) return { text, result: "fail", reason: tr(`precisa de ${text}`, `needs ${text}`) };
  const sneak = /^sneak attack (\d)d6$/.exec(lower2);
  if (sneak && ctx.className) return ctx.className === "Rogue" && 1 + [5, 11, 17].filter((l) => ctx.level >= l).length >= Number(sneak[1]) ? { text, result: "ok" } : { text, result: "fail", reason: tr(`precisa de ${text}`, `needs ${text}`) };
  const precise = /^precise strike(?: (\d)d6)?$/.exec(lower2);
  if ((precise || lower2 === "vivacious speed") && ctx.className) return precise && (preciseStrike(ctx.has, ctx.level) ?? 0) >= Number(precise[1] ?? 1) ? { text, result: "ok" } : { text, result: "fail", reason: tr(`precisa de ${text}`, `needs ${text}`) };
  if (sub?.[2] === "muse" && MUSES.includes(sub[1]) && ctx.className && (ctx.className !== "Bard" && !ctx.has.has("bard dedication") || MUSES.some((m) => ctx.has.has(m)))) return { text, result: "fail", reason: tr(`precisa de ${text}`, `needs ${text}`) };
  if (sub?.[2] === "instinct" && ctx.className && ctx.className !== "Barbarian" && !ctx.has.has("barbarian dedication")) return { text, result: "fail", reason: tr(`precisa de ${text}`, `needs ${text}`) };
  if (sub?.[2] === "research field" && RESEARCH_FIELDS.includes(sub[1]) && ctx.className && (ctx.className !== "Alchemist" || RESEARCH_FIELDS.some((f) => ctx.has.has(f)))) return { text, result: "fail", reason: tr(`precisa de ${text}`, `needs ${text}`) };
  if (lower2 === "advanced alchemy" && ctx.className === "Alchemist") return { text, result: "ok" };
  if (lower2 === "perpetual infusions" && ctx.className) return { text, result: "fail", reason: tr("\xE9 caracter\xEDstica do Alchemist legado", "is a feature of the legacy Alchemist") };
  if (sub?.[2] === "subconscious mind" && ctx.className && (ctx.className !== "Psychic" || SUBCONSCIOUS.some((n) => ctx.has.has(n)))) return { text, result: "fail", reason: tr(`precisa de ${text}`, `needs ${text}`) };
  if (sub?.[2] === "instinct" && ctx.instinct && ctx.instinct !== sub[1]) return { text, result: "fail", reason: tr(`precisa de ${text}`, `needs ${text}`) };
  if (/^an instinct that allows you to change your additional damage\b/.test(lower2) && ctx.instinct) {
    return RETYPES_RAGE.has(ctx.instinct) ? { text, result: "ok" } : { text, result: "fail", reason: tr("precisa de um instinto que troque o tipo do dano da F\xFAria", "needs an instinct that changes the Rage damage type") };
  }
  const focusSpell = /^_?([^_]+?)_? (?:order|focus|warden) spell$/.exec(lower2);
  if (focusSpell && ctx.focusSpells?.has(focusSpell[1])) return { text, result: "ok" };
  if (lower2 === "a familiar" && [...ctx.has].some((n) => familiarSource(n))) return { text, result: "ok" };
  if (/^an? animal companion$/.test(lower2) && [...ctx.has].some((n) => animalLine(n, ctx.className))) return { text, result: "ok" };
  if (/^(?:a )?mature animal companion$/.test(lower2) && [...ctx.has].some((n) => stageOf(n) === "mature" || animalLine(n, ctx.className)?.starts?.includes("mature"))) return { text, result: "ok" };
  const italic = /^_([^_]+)_$/.exec(lower2);
  if (italic && ctx.focusSpells?.has(italic[1])) return { text, result: "ok" };
  if (lower2 === "warden spells") {
    if (ctx.wardenSpells) return { text, result: "ok" };
    if (ctx.focusPool === false) return { text, result: "fail", reason: tr("precisa de uma magia de warden (Initiate Warden)", "needs a warden spell (Initiate Warden)") };
  }
  const qi = lower2 === "ki spells" ? /^(qi|ki) |^inner upheaval$/ : lower2 === "_inner upheaval_" ? /^inner upheaval$/ : null;
  if (qi && ctx.focusSpells) {
    if ([...ctx.focusSpells].some((s) => qi.test(s))) return { text, result: "ok" };
    if (!ctx.focusOpen) return { text, result: "fail", reason: tr(`precisa de ${text.replace(/_/g, "")} (Qi Spells)`, `needs ${text.replace(/_/g, "")} (Qi Spells)`) };
  }
  if (lower2 === "at least two stances" && ctx.stances !== void 0) {
    return ctx.stances >= 2 ? { text, result: "ok" } : { text, result: "fail", reason: tr("precisa conhecer duas posturas", "needs two known stances") };
  }
  const hp = /^class granting no more hit points(?: per level)? than (\d+) \+ your constitution modifier$/.exec(lower2);
  if (hp && ctx.classHp !== void 0) {
    return ctx.classHp <= Number(hp[1]) ? { text, result: "ok" } : { text, result: "fail", reason: tr(`a classe d\xE1 ${ctx.classHp} PV por n\xEDvel; o limite \xE9 ${hp[1]}`, `your class grants ${ctx.classHp} HP per level; the limit is ${hp[1]}`) };
  }
  if (lower2 === "focus pool" && ctx.focusPool) return { text, result: "ok" };
  if (/^(low-light vision|darkvision|greater darkvision|scent|tremorsense)$/.test(lower2) && (ctx.senses ?? []).some((s) => s.toLowerCase().startsWith(lower2))) return { text, result: "ok" };
  if (/^(you )?can['’]?t have a (patron )?deity$/.test(lower2)) return ctx.deity ? { text, result: "fail", reason: tr("n\xE3o pode ter divindade", "can't have a deity") } : { text, result: "ok" };
  if (ctx.known?.(lower2) || /^[A-Z][\w'’-]*( [A-Z(][\w'’()-]*)*$/.test(text) && text.split(" ").length <= 5) {
    return { text, result: "fail", reason: tr(`precisa de ${text}`, `needs ${text}`) };
  }
  return { text, result: "unknown" };
}
function evaluatePrereqs(text, ctx) {
  if (!text?.trim()) return { result: "ok", parts: [] };
  const own = (p) => /^\[(\w+)\]\s*(.+)$/.exec(p);
  const skill = TRADITION_SKILL[ctx.bloodline?.tradition ?? ""];
  const plain = text.replace(
    /((?:expert|master|legendary) in )(Arcana, Nature, Occultism, or Religion), depending on bloodline/i,
    (_, rank, all2) => rank + (skill ? skill.charAt(0).toUpperCase() + skill.slice(1) : all2)
  );
  const bonded = [["eidolon", ctx.eidolon?.tradition], ["patron", ctx.patronTradition]].reduce((out, [who, tradition]) => {
    const skill2 = TRADITION_SKILL[tradition ?? ""];
    return skill2 ? out.replace(new RegExp(`the skill associated with your ${who}['\u2019]s tradition`, "i"), skill2.charAt(0).toUpperCase() + skill2.slice(1)) : out;
  }, plain);
  const all = splitParts(bonded);
  const mine = all.some((p) => own(p)?.[1] === ctx.className);
  const parts = all.filter((p) => !mine || !own(p) || own(p)[1] === ctx.className).map((p) => evalOne(mine ? own(p)?.[2] ?? p : p, ctx));
  const result = parts.some((p) => p.result === "fail") ? "fail" : parts.some((p) => p.result === "unknown") ? "unknown" : "ok";
  return { result, parts };
}

// src/modules/character-builder/engine/warnText.ts
var RULE_ELEMENTS = /* @__PURE__ */ new Set(["Aura", "Strike", "Resistance", "Weakness", "Immunity", "Note", "RollOption", "Sense", "Speed"]);
var isRuleElement = (effect) => {
  const head = effect.trim().split(/[:(\s]/)[0];
  return RULE_ELEMENTS.has(head) || /^[A-Z][a-z]+(?:[A-Z][a-z]*)+$/.test(head);
};
var silentEffect = (effect) => /^(ActiveEffectLike:(flags\.|system\.attributes\.familiarAbilities|system\.resources\.investiture|system\.skills\.(bardic|warfare)-lore$)|ItemAlteration:name$)/.test(effect.trim());
function effectMessage(name, effect) {
  if (isRuleElement(effect)) {
    return tr(
      `${name} tem um efeito que o app n\xE3o soma nos n\xFAmeros (situacional, de item ou de condi\xE7\xE3o). Leia a descri\xE7\xE3o para us\xE1-lo em jogo.`,
      `${name} has an effect the app doesn't add to the numbers (situational, item or condition). Read its description to use it in play.`
    );
  }
  return tr(
    `${name}: o app n\xE3o calcula "${effect.trim()}". Confira na descri\xE7\xE3o e, se precisar, ajuste em Detalhes.`,
    `${name}: the app doesn't calculate "${effect.trim()}". Check the description and, if needed, adjust it in Details.`
  );
}
var KINDS = /* @__PURE__ */ new Set(["ancestry", "class", "general", "skill", "archetype", "mythic", "paragon"]);
function choiceSlotLabel(key) {
  const feat = /^([a-z]+)-feat-(\d+)$/.exec(key);
  if (feat && KINDS.has(feat[1])) return tr(`${featKindLabel(feat[1])} do n\xEDvel ${feat[2]}`, `${featKindLabel(feat[1])} at level ${feat[2]}`);
  if (key.startsWith("boosts")) return tr("Aumentos de atributo", "Attribute boosts");
  if (key.startsWith("skills") || key.startsWith("class-skill") || key.startsWith("lore")) return tr("Escolha de per\xEDcia", "Skill choice");
  if (key.startsWith("class-choice:")) return tr("Op\xE7\xE3o de classe", "Class option");
  if (key.startsWith("companion")) return tr("Escolha do companheiro", "Companion choice");
  if (key.includes("/choice:")) return tr("Op\xE7\xE3o de talento", "Feat option");
  if (key.startsWith("innate")) return tr("Magia inata", "Innate spell");
  return tr(`Escolha "${key}"`, `Choice "${key}"`);
}
function orphanMessage(key, choice, rules) {
  const value = !choice ? "" : "id" in choice ? rules.get(choice.id)?.name ?? choice.id : "skills" in choice ? choice.skills.join(", ") : "boosts" in choice ? choice.boosts.join(", ") : "lore" in choice ? choice.lore : "value" in choice ? String(choice.value) : "";
  const slot = choiceSlotLabel(key);
  return tr(
    `${slot}${value ? ` (${value})` : ""} ficou sem vaga: o n\xEDvel, a classe ou uma regra mudou. Descarte, ou volte ao que era para recuperar.`,
    `${slot}${value ? ` (${value})` : ""} no longer has a slot: the level, class or a rule changed. Discard it, or change back to recover it.`
  );
}

// src/modules/character-builder/engine/optionChoices.ts
var ANSWERED = {
  "feat-5120": "armorTraining",
  "feat-6409": "armorTraining",
  "feat-7892": "armorTraining",
  "feat-6196": "armorTraining",
  "feat-5897": "featOptions",
  "feat-5783": "featOptions",
  "feat-8077": "SPEED_RULES",
  "feat-8076": "SPEED_RULES",
  "feat-7175": "exemplarChoices",
  // Ikon vestida: item novo ou um que já tem (War of Immortals pp. 43–47) não muda nada na ficha.
  ...Object.fromEntries([1, 3, 8, 12, 16, 18, 21].map((n) => [`ikon-${n}`, "WORN"]))
};
var NOT_ASKED = /* @__PURE__ */ new Set(["sanctification", "bloodline-mutation-traits"]);
var answeredElsewhere = (entry2, rule) => !!ANSWERED[entry2.aon?.id ?? ""] || NOT_ASKED.has(typeof rule.rollOption === "string" ? rule.rollOption : "");
var SPEED_RULES = {
  "feat-8076": [{ key: "BaseSpeed", selector: "swim", value: 15 }],
  "feat-8077": [{ key: "BaseSpeed", selector: "climb", value: 20 }]
};
var ANIMAL_ATTACKS = [
  ["antler", "d6", "piercing", ["finesse"]],
  ["beak", "d6", "piercing", ["finesse"]],
  ["claw", "d4", "slashing", ["agile", "finesse"]],
  ["fangs", "d6", "piercing", ["finesse"]],
  ["fist", "", "", []],
  ["horn", "d6", "piercing", ["finesse"]],
  ["jaws", "d6", "piercing", ["finesse"]],
  ["tail", "d6", "bludgeoning", ["finesse", "trip"]],
  ["talon", "d4", "piercing", ["agile", "finesse"]],
  ["tongue", "d6", "bludgeoning", ["finesse"]],
  ["wing", "d4", "bludgeoning", ["agile", "finesse"]]
];
var ANIMAL_ATTACK_RULES = [
  { key: "ChoiceSet", flag: "animalAttack", rollOption: "animal-attack", choices: ANIMAL_ATTACKS.map(([value]) => ({ value, label: `PF2E.${value}` })) },
  ...ANIMAL_ATTACKS.filter(([, die]) => die).map(([slug, die, damageType, traits]) => ({
    key: "Strike",
    slug,
    category: "unarmed",
    group: "brawling",
    damage: { base: { die, dice: 1, damageType } },
    traits: [...traits, "unarmed"],
    predicate: [`animal-attack:${slug}`]
  }))
];
var camel = (text) => text.toLowerCase().replace(/[^a-z0-9]+([a-z0-9])/g, (_, c) => c.toUpperCase());
var valueAt = (choices, key) => {
  const c = choices[key];
  return c && "value" in c ? c.value : void 0;
};
var RANKED = /^([a-z]+)-(?:trained|expert)$/;
var rankedSkill = (value) => {
  const name = typeof value === "string" ? RANKED.exec(value)?.[1].replace("imtimidation", "intimidation") : void 0;
  return name && SKILL_KEYS.includes(name) ? name : void 0;
};
var optionValue = (value) => {
  if (typeof value === "string") return value;
  const o = value ?? {};
  return typeof o.slug === "string" ? o.slug : typeof o.constellation === "string" ? o.constellation : void 0;
};
function evaluate(p, truth) {
  const every = (list) => {
    const r = list.map((x) => evaluate(x, truth));
    return r.includes(false) ? false : r.includes(null) ? null : true;
  };
  if (typeof p === "string") return truth(p);
  if (Array.isArray(p)) return every(p);
  const o = p ?? {};
  if (Array.isArray(o.and)) return every(o.and);
  if (Array.isArray(o.or)) {
    const r = o.or.map((x) => evaluate(x, truth));
    return r.includes(true) ? true : r.includes(null) ? null : false;
  }
  if ("not" in o) {
    const r = evaluate(o.not, truth);
    return r === null ? null : !r;
  }
  return null;
}
var RED_MANTIS = "feat:feat-6519";
function chosenRules(entry2, source, level, scope, origins = /* @__PURE__ */ new Set()) {
  const aon = entry2.aon?.id ?? "";
  if (SPEED_RULES[aon]) return SPEED_RULES[aon];
  if (entry2.id === RED_MANTIS) return ["stealth", "assassin-lore"].map((s) => ({ key: "ActiveEffectLike", mode: "upgrade", path: `system.skills.${s}.rank`, value: 1 }));
  let rules = source;
  if (rules.some((r) => typeof r.uuid === "string" && r.uuid.endsWith(".Item.Animal Attack"))) rules = [...rules, ...ANIMAL_ATTACK_RULES];
  if (aon === "feat-5454") rules = level >= 8 ? rules.filter((r) => r.key === "ChoiceSet").slice(0, 1).map((r) => ({ ...r, predicate: void 0 })) : [];
  if (!rules.some((r) => r.key === "ChoiceSet")) return rules;
  const answers = /* @__PURE__ */ new Map();
  const literal = /* @__PURE__ */ new Map();
  const out = [];
  for (const rule of rules) {
    if (rule.key !== "ChoiceSet") {
      out.push(rule);
      continue;
    }
    const option = typeof rule.rollOption === "string" ? rule.rollOption : void 0;
    const own = typeof rule.flag === "string" ? rule.flag : void 0;
    if (!own && option && origins.has(option)) {
      answers.set(option, valueAt(scope.choices, `${scope.slot}/choice:${option}`));
      out.push(rule);
      continue;
    }
    if (!own && answeredElsewhere(entry2, rule) || typeof rule.choices === "string" && !own) {
      out.push(rule);
      continue;
    }
    const flag = own ?? camel(option ?? entry2.name);
    const list = Array.isArray(rule.choices) ? rule.choices : void 0;
    const byHeritage = list?.length && list.every((c) => JSON.stringify(c.predicate ?? "").includes("self:heritage:"));
    if (byHeritage) {
      const mine = list.find((c) => evaluate(c.predicate, (t) => t === `self:heritage:${scope.heritage}`) === true)?.value;
      out.push({ key: "Fixed", flag, value: mine });
      continue;
    }
    const skills = list?.map((c) => rankedSkill(c.value));
    if (option && skills?.length && skills.every(Boolean)) {
      const ref = `{item|flags.system.rulesSelections.${flag}`;
      out.push(
        { ...rule, flag, predicate: void 0, rollOption: void 0, choices: [...new Set(skills)].map((skill) => ({ value: { skill, rank: 1 } })) },
        { key: "ActiveEffectLike", mode: "upgrade", path: `system.skills.${ref}.skill}.rank`, value: `${ref}.rank}` }
      );
      for (const c of list) literal.set(`${option}:${c.value}`, false);
      continue;
    }
    const picked = valueAt(scope.choices, `${scope.slot}/choice:${flag}`);
    if (option && typeof rule.choices !== "string") answers.set(option, picked);
    const taken = new Set(Object.entries(scope.choices).flatMap(([key, c]) => (/\/choice:(\w+)$/.exec(key)?.[1] === flag || key.endsWith("/choice:animalAttack")) && !key.startsWith(`${scope.slot}/choice:`) && "value" in c ? [c.value] : []));
    const speaker = flag === "centaurSpeaker" ? [...taken][0] : void 0;
    const refused = (c) => {
      const value = optionValue(c.value);
      if (speaker) return value !== speaker;
      return !!value && taken.has(value) && new RegExp(`\\{"not":"[\\w-]+:${value}"\\}`).test(JSON.stringify(c.predicate ?? ""));
    };
    out.push({ ...rule, flag, ...list ? { choices: list.filter((c) => !refused(c)) } : {} });
    if (list && rules.some((r) => r.key === "RollOption" && r.option === `{item|flags.system.rulesSelections.${flag}}`)) {
      for (const c of list) if (typeof c.value === "string") literal.set(c.value, c.value === picked);
    }
  }
  const fixed = out.find((r) => r.key === "Fixed");
  const truth = (strike) => (term2) => {
    if (literal.has(term2)) return literal.get(term2);
    const sep = term2.lastIndexOf(":");
    const option = sep > 0 ? term2.slice(0, sep) : "";
    if (answers.has(option)) return answers.get(option) === term2.slice(sep + 1);
    if (strike && option === "self:heritage" && scope.heritage) return term2 === `self:heritage:${scope.heritage}`;
    if (strike && option === "self:effect") return false;
    return null;
  };
  return out.flatMap((rule) => {
    if (rule.key === "Fixed") return [];
    let r = rule;
    if (fixed && r.key === "Strike") {
      const value = fixed.value;
      if (!value) return [];
      r = JSON.parse(JSON.stringify(r).replace(/\{item\|flags\.system\.rulesSelections\.\w+\.(\w+)\}/g, (raw, field) => value[field] ?? raw));
    }
    if (Array.isArray(r.choices)) {
      const is = truth(false);
      r = { ...r, choices: r.choices.filter((c) => evaluate(c.predicate ?? [], is) !== false) };
    }
    if (!Array.isArray(r.predicate)) return [r];
    const result = evaluate(r.predicate, truth(r.key === "Strike"));
    if (result === false) return [];
    return result ? [{ ...r, predicate: void 0, situational: void 0 }] : [r];
  });
}
var OPTION_LABELS = {
  darkvision: tr("Vis\xE3o no escuro", "Darkvision"),
  "greater-darkvision": tr("Vis\xE3o no escuro maior", "Greater darkvision"),
  echolocation: tr("Ecolocaliza\xE7\xE3o", "Echolocation"),
  "low-light-vision": tr("Vis\xE3o na penumbra", "Low-light vision"),
  scent: tr("Faro", "Scent"),
  tremorsense: tr("Sentido s\xEDsmico", "Tremorsense"),
  antler: tr("Galhada", "Antler"),
  beak: tr("Bico", "Beak"),
  claw: tr("Garra", "Claw"),
  fangs: tr("Presas", "Fangs"),
  fist: tr("Punho", "Fist"),
  horn: tr("Chifre", "Horn"),
  jaws: tr("Mand\xEDbulas", "Jaws"),
  tail: tr("Cauda", "Tail"),
  talon: tr("Garra de ave", "Talon"),
  tongue: tr("L\xEDngua", "Tongue"),
  wing: tr("Asa", "Wing"),
  hoof: tr("Casco", "Hoof"),
  pincer: tr("Pin\xE7a", "Pincer"),
  nails: tr("Unhas", "Nails"),
  teeth: tr("Dentes", "Teeth"),
  hair: tr("Cabelo", "Hair"),
  blade: tr("L\xE2mina", "Blade"),
  spoke: tr("Raio de roda", "Spoke"),
  wrap: tr("Correia", "Wrap"),
  rubble: tr("Escombros", "Rubble"),
  snow: tr("Neve", "Snow"),
  underbrush: tr("Vegeta\xE7\xE3o rasteira", "Underbrush"),
  climb: tr("Escalada", "Climb"),
  swim: tr("Nata\xE7\xE3o", "Swim"),
  fly: tr("Voo", "Fly"),
  amphibious: tr("Anf\xEDbio", "Amphibious"),
  resistance: tr("Resist\xEAncia a energia", "Energy resistance"),
  aquatic: tr("Aqu\xE1tico (30 p\xE9s; respira s\xF3 na \xE1gua)", "Aquatic (30 feet; breathes only water)"),
  "water-dwelling": tr("Vive na \xE1gua (20 p\xE9s; prende o f\xF4lego)", "Water-dwelling (20 feet; holds breath)"),
  faithspeaker: "Faithspeaker",
  greenspeaker: "Greenspeaker",
  // i18n-ok
  holy: tr("Sagrado", "Holy"),
  unholy: tr("Profano", "Unholy"),
  splash: tr("Dano de respingo", "Splash damage"),
  persistent: tr("Dano persistente", "Persistent damage"),
  acid: tr("\xC1cido", "Acid"),
  cold: tr("Frio", "Cold"),
  electricity: tr("Eletricidade", "Electricity"),
  fire: tr("Fogo", "Fire"),
  sonic: tr("S\xF4nico", "Sonic"),
  void: tr("Vazio", "Void"),
  poison: tr("Veneno", "Poison"),
  "burning-sun": "Burning Sun (Diplomacy)",
  "deaths-head": "Death's Head (Survival)",
  "defiled-corpse": "Defiled Corpse (Religion)",
  "empty-hand": "Empty Hand (Intimidation)",
  // i18n-ok
  "feature:dynamo:manual-power": tr("Manual, potente (1d8, shove)", "Manual, power (1d8, shove)"),
  "feature:dynamo:automatic-power": tr("Autom\xE1tico, potente (1d6, shove)", "Automatic, power (1d6, shove)"),
  "feature:dynamo:manual-percussive": tr("Manual, percussivo (1d6, agile, finesse)", "Manual, percussive (1d6, agile, finesse)"),
  "feature:dynamo:automatic-percussive": tr("Autom\xE1tico, percussivo", "Automatic, percussive")
};
var words = (slug) => slug.split(/[-_ ]/).map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(" ");
function optionLabel(value, label) {
  if (typeof label === "string" && !label.startsWith("PF2E.")) return label;
  return OPTION_LABELS[value] ?? (/^[a-z]+(-[a-z]+)+$/.test(value) ? words(value) : typeof label === "string" ? label : value);
}
var ATTACK_NAMES = { "razortooth-jaws": "Jaws", "slag-may-claw": "Claw", "sprites-spark": "Spark", nails: "Nails" };
var attackName = (rule, entry2) => {
  const key = typeof rule.slug === "string" ? rule.slug : typeof rule.baseType === "string" ? rule.baseType : void 0;
  if (key) return ATTACK_NAMES[key] ?? words(key);
  const label = typeof rule.label === "string" ? rule.label.split(".").pop() : "";
  return /^(|Label|StrikeLabel)$/.test(label) ? entry2.name.replace(/ Dedication$/, "") : label.replace(/([a-z])([A-Z])/g, "$1 $2").replace(/^./, (c) => c.toUpperCase());
};
var traitText = (slug) => {
  const [head, ...rest] = slug.split("-");
  return [words(head), ...rest.map((r) => /^d\d/.test(r) ? r : r.toUpperCase())].join(" ");
};
function naturalAttack(rule, entry2) {
  const base2 = rule.damage?.base;
  if (rule.key !== "Strike" || rule.fist || rule.predicate || typeof base2?.die !== "string" || base2.dice !== 1 || typeof base2.damageType !== "string") return null;
  const traits = (Array.isArray(rule.traits) ? rule.traits : []).map(traitText);
  const name = attackName(rule, entry2);
  const range2 = rule.range?.increment;
  return {
    name: name === entry2.name ? name : `${name} (${entry2.name})`,
    source: entry2,
    die: base2.die,
    damageType: words(base2.damageType),
    traits: traits.includes("Unarmed") ? traits : [...traits, "Unarmed"],
    group: typeof rule.group === "string" ? words(rule.group) : "",
    ...typeof range2 === "number" ? { range: range2 } : {}
  };
}

// src/modules/character-builder/engine/exemplar.ts
var valueOf5 = (choices, key) => {
  const c = choices[key];
  return c && "value" in c ? c.value : void 0;
};
var IKON_CHOICE = [{ key: "ChoiceSet", flag: "ikon", choices: { filter: ["item:tag:exemplar-ikon"] } }];
var EXEMPLAR_RULES = {
  // Restless as the Tides (pg. 33): "You gain the Energized Spark feat for your choice of water or cold". O catálogo o traz sem regra.
  "epithet-11": [
    { key: "ChoiceSet", flag: "energizedSpark", choices: ["cold", "water"].map((value) => ({ value, label: value })) },
    { key: "GrantItem", uuid: "Compendium.pf2e.feats-srd.Item.Energized Spark", grantId: "feat:feat-7154", preselectChoices: { energizedSpark: "{item|flags.system.rulesSelections.energizedSpark}" } }
  ],
  // Exemplar Dedication (pg. 57): "You become trained in martial weapons. You gain one ikon".
  "feat-7226": [...IKON_CHOICE, { key: "ActiveEffectLike", mode: "upgrade", path: "system.proficiencies.attacks.martial.rank", value: 1 }],
  // Extract Vow of Nonviolence (pg. 39): "When you gain this feat, choose cold iron, duskwood, dawnsilver, or silver".
  "feat-7177": [{ key: "ChoiceSet", flag: "vowMaterial", choices: [
    { value: "cold-iron", label: tr("Ferro frio", "Cold iron") },
    { value: "duskwood", label: tr("Madeira crepuscular (duskwood)", "Duskwood") },
    { value: "dawnsilver", label: tr("Prata do alvorecer (dawnsilver)", "Dawnsilver") },
    { value: "silver", label: tr("Prata", "Silver") }
  ] }]
};
var EXEMPLAR_NOTES = {
  "feat:feat-7159": tr(
    "com a centelha nessa ikon voc\xEA tem Powerful Leap e Quick Jump; os dois n\xE3o entram na lista de talentos (War of Immortals pg. 35).",
    "while that ikon is empowered you have Powerful Leap and Quick Jump; they aren't added to the feat list (War of Immortals pg. 35)."
  ),
  "feat:feat-7230": tr(
    "a CD de classe de Exemplar vira perito; o Criador guarda uma CD de classe s\xF3, a da sua classe (War of Immortals pg. 57).",
    "your exemplar class DC becomes expert; the Builder keeps a single class DC, your own class's (War of Immortals pg. 57)."
  )
};
var humbleStrike = (features, category) => features.has("humble strikes") && category === "simple";
function spiritStriking(features, rank) {
  if (rank < 2 || !features.has("spirit striking")) return null;
  return `${rank * (features.has("greater spirit striking") ? 2 : 1)} spirit`;
}
var SANCTIFIED_SOUL = "feat:feat-7155";
var MORTAL_DEFIANCE = "feat:feat-7157";
function sanctifiedSoul(choices, level) {
  for (const [key, c] of Object.entries(choices)) {
    if (!("id" in c) || c.id !== SANCTIFIED_SOUL || Number(/-(\d+)/.exec(key)?.[1] ?? 1) > level) continue;
    const side = valueOf5(choices, `${key}/choice:sanctification`);
    if (side === "holy" || side === "unholy") return side;
  }
  return void 0;
}
var BODY = /* @__PURE__ */ new Set(["ikon-4", "ikon-5", "ikon-13", "ikon-15"]);
var WORN = /* @__PURE__ */ new Set(["ikon-1", "ikon-3", "ikon-8", "ikon-9", "ikon-12", "ikon-16", "ikon-18", "ikon-21"]);
var kindOf = (ikon) => BODY.has(ikon.aon.id) ? "body" : WORN.has(ikon.aon.id) ? "worn" : "weapon";
var IKON_ARM = {
  "ikon-2": { ranged: false },
  "ikon-6": { ranged: false },
  "ikon-7": { ranged: false },
  "ikon-10": { ranged: false },
  "ikon-11": { ranged: false },
  "ikon-19": { ranged: false },
  "ikon-14": { thrown: true, hands: 1 },
  "ikon-17": { ranged: true },
  "ikon-20": { ranged: true }
};
var UNARMED = {
  "ikon-6": { flag: "gleaming-blade", damage: ["slashing"] },
  "ikon-7": { flag: "hands-of-the-wildling" },
  "ikon-19": { flag: "titans-breaker", damage: ["bludgeoning"] }
};
var VERSATILE = { p: "piercing", s: "slashing", b: "bludgeoning" };
function armOf(ikon, choices, rules) {
  const aon = ikon.entry.aon.id;
  const unarmed = UNARMED[aon];
  if (unarmed && valueOf5(choices, `${ikon.slot}/choice:${unarmed.flag}`) === "unarmed") return { ranged: false, thrown: false, damage: unarmed.damage };
  const picked = choices[`${ikon.slot}/choice:grantedIkon`];
  const origin = Object.entries(choices).some(([k, c]) => k.startsWith(`${ikon.slot}/choice:`) && k.endsWith("-origin") && "value" in c && c.value === "granted");
  const item = origin && picked && "id" in picked ? rules.get(picked.id)?.item : void 0;
  const w = item?.weapon;
  if (!w) return IKON_ARM[aon] ?? {};
  const traits = (w.traitsRaw ?? []).map((t) => t.toLowerCase());
  return {
    ranged: !!w.range && !traits.some((t) => /^thrown \d/.test(t)),
    thrown: traits.some((t) => t.startsWith("thrown")),
    hands: Number.parseInt(String(item?.hands ?? "")) || void 0,
    damage: [(w.damageType ?? "").toLowerCase(), ...traits.flatMap((t) => VERSATILE[/^versatile ([psb])$/.exec(t)?.[1] ?? ""] ?? [])]
  };
}
var melee = (a) => a.ranged !== true;
var deals = (a, types) => !a.damage || a.damage.some((d) => types.includes(d));
var ARM = (text, fits) => ({ kinds: ["weapon"], text, fits });
var ANY_ARM = ARM(tr("uma ikon de arma", "a weapon ikon"));
var MELEE = ARM(tr("uma ikon de arma corpo a corpo", "a melee weapon ikon"), melee);
var ON_BODY = { kinds: ["body"], text: tr("uma ikon do corpo", "a body ikon") };
var ON_WORN = { kinds: ["worn"], text: tr("uma ikon vestida", "a worn ikon") };
var BODY_OR_WORN = { kinds: ["body", "worn"], text: tr("uma ikon do corpo ou vestida", "a body or worn ikon") };
var USES = {
  "feat-7156": ARM(tr("uma ikon de arma de uma m\xE3o", "a one-handed weapon ikon"), (a) => (a.hands ?? 1) === 1),
  // Arma à distância só serve se for de arremesso.
  "feat-7158": ARM(tr("uma ikon de arma corpo a corpo ou de arremesso", "a melee or thrown weapon ikon"), (a) => a.ranged !== true || a.thrown !== false),
  "feat-7159": ON_BODY,
  "feat-7160": ANY_ARM,
  "feat-7162": { kinds: ["weapon", "worn"], fits: melee, text: tr("uma ikon de arma corpo a corpo, ou vestida de metal ou pedra", "a melee weapon ikon, or a worn ikon of metal or stone") },
  "feat-7163": ANY_ARM,
  "feat-8008": { kinds: ["weapon", "worn"], text: tr("uma ikon vestida de pano, ou de arma com borla ou faixa", "a worn ikon made of cloth, or a weapon ikon with a tassel or wrapping") },
  "feat-7164": ARM(tr("uma ikon de arma \xE0 dist\xE2ncia ou de arremesso", "a ranged or thrown weapon ikon"), (a) => a.ranged !== false || a.thrown !== false),
  "feat-7166": ARM(tr("uma ikon de arma corpo a corpo cortante", "a melee weapon ikon that deals slashing damage"), (a) => melee(a) && deals(a, ["slashing"])),
  "feat-8010": ON_BODY,
  "feat-8011": { kinds: ["worn"], only: "ikon-9", text: "Mirrored Aegis" },
  // i18n-ok
  "feat-7171": ON_BODY,
  "feat-7174": BODY_OR_WORN,
  "feat-7175": ARM(tr("uma ou duas ikons de arma de arremesso", "one or two thrown weapon ikons"), (a) => a.thrown !== false),
  "feat-7176": MELEE,
  "feat-7179": BODY_OR_WORN,
  "feat-7181": ON_WORN,
  "feat-7182": ARM(tr("uma ikon de arma \xE0 dist\xE2ncia", "a ranged weapon ikon"), (a) => a.ranged !== false),
  "feat-7183": BODY_OR_WORN,
  "feat-7184": ON_BODY,
  "feat-7185": ON_WORN,
  "feat-7186": ON_WORN,
  "feat-7188": ARM(tr("uma ikon de arma perfurante ou cortante", "a weapon ikon that deals piercing or slashing damage"), (a) => deals(a, ["piercing", "slashing"])),
  "feat-7189": ANY_ARM,
  "feat-7190": MELEE,
  "feat-7191": ANY_ARM
};
var isIkonFeat = (entry2) => !!USES[entry2.aon?.id ?? ""];
function imbuedIkon(entry2, slot, choices, rules) {
  if (!isIkonFeat(entry2)) return null;
  const names = ["ikon", "secondIkon"].flatMap((flag) => rules.get(valueOf5(choices, `${slot}/choice:${flag}`))?.name ?? []);
  return names.length ? names.join(", ") : null;
}
function exemplarChoices(taken, choices, rules) {
  const children = [];
  const warnings = [];
  const ikons = taken.filter((t) => t.entry.type === "ikon" && !t.limited);
  ikons.forEach((t, i) => {
    if (ikons.findIndex((x) => x.entry.id === t.entry.id) < i) warnings.push({ code: "IKON_REPEATED", level: "warn", ref: t.slot, message: tr(
      `${t.entry.name} j\xE1 \xE9 uma das suas ikons; escolha outra (War of Immortals pp. 37 e 57).`,
      `${t.entry.name} is already one of your ikons; choose another (War of Immortals pp. 37 and 57).`
    ) });
  });
  const used = /* @__PURE__ */ new Set();
  for (const t of taken) {
    const use = USES[t.entry.aon?.id ?? ""];
    if (!use) continue;
    const fit = ikons.filter((x, i) => ikons.findIndex((y) => y.entry.id === x.entry.id) === i && x.level <= t.level && use.kinds.includes(kindOf(x.entry)) && (!use.only || use.only === x.entry.aon.id) && (kindOf(x.entry) !== "weapon" || !use.fits || use.fits(armOf(x, choices, rules))));
    const options = fit.filter((x) => !used.has(`${t.entry.id}|${x.entry.id}`)).map((x) => ({ value: x.entry.id, label: x.entry.name }));
    if (!options.length) {
      warnings.push({ code: "IKON_USAGE", level: "warn", ref: t.slot, message: fit.length ? tr(`${t.entry.name}: as ikons que servem j\xE1 t\xEAm este talento (War of Immortals pg. 28).`, `${t.entry.name}: every ikon that fits already has this feat (War of Immortals pg. 28).`) : tr(`${t.entry.name} pede ${use.text}, e nenhuma das suas ikons serve.`, `${t.entry.name} needs ${use.text}, and none of your ikons fits.`) });
      continue;
    }
    const ask = (flag, label, list) => {
      const key = `${t.slot}/choice:${flag}`;
      const value = valueOf5(choices, key);
      const chosen = list.some((o) => o.value === value) ? value : void 0;
      children.push({ key, parent: t.slot, label: `${t.entry.name}: ${label}`, level: t.level, kind: "value", options: list, chosen });
      return chosen;
    };
    const first = ask("ikon", use.text, options);
    if (first) used.add(`${t.entry.id}|${first}`);
    const rest = options.filter((o) => o.value !== first);
    if (t.entry.aon.id !== "feat-7175" || !first || !rest.length) continue;
    if (ask("matedBirds", tr("quantas ikons", "how many ikons"), [{ value: "single", label: tr("Uma, com c\xF3pias", "One, with copies") }, { value: "pair", label: tr("Duas", "Two") }]) === "pair") {
      const second = ask("secondIkon", tr("segunda ikon", "second ikon"), rest);
      if (second) used.add(`${t.entry.id}|${second}`);
    }
  }
  const vow = taken.find((t) => t.entry.id === MORTAL_DEFIANCE);
  const soul = taken.find((t) => t.entry.id === SANCTIFIED_SOUL);
  if (vow && soul && soul.level >= vow.level) warnings.push({ code: "SANCTIFICATION", level: "warn", ref: soul.slot, message: tr(
    "Sanctified Soul: quem tem o Vow of Mortal Defiance n\xE3o pode se santificar (War of Immortals pg. 35).",
    "Sanctified Soul: with Vow of Mortal Defiance you can't become sanctified (War of Immortals pg. 35)."
  ) });
  return { children, warnings };
}

// src/modules/character-builder/engine/feats.ts
var BOUNTY_HUNTER_DEDICATION = "feat:feat-6281";
var MONSTER_HUNTER = "feat:feat-4863";
var ORDER_EXPLORER = /* @__PURE__ */ new Set(["feat-4718", "feat-319"]);
var WEAPON_GROUPS = ["axe", "bomb", "bow", "brawling", "club", "crossbow", "dart", "firearm", "flail", "hammer", "knife", "pick", "polearm", "shield", "sling", "spear", "sword"];
var STAT_SELECTORS = /* @__PURE__ */ new Set(["perception", "fortitude", "reflex", "will"]);
function damageTypes(rule, selections) {
  const list = (Array.isArray(rule.type) ? rule.type : [rule.type]).filter((t) => typeof t === "string").map((t) => t.replace(/\{item\|flags\.system\.rulesSelections\.([\w-]+)\}/g, (raw, flag) => selections[flag] ?? raw).replace(/^all-damage$/, "all damage")).filter((t) => !t.includes("{"));
  if (list[0] !== "custom") return list;
  const [only2, ...rest] = Array.isArray(rule.definition) ? rule.definition : [];
  const any = only2 && typeof only2 === "object" ? only2.or : void 0;
  const types = (Array.isArray(any) ? any : []).map((x) => typeof x === "string" ? /^damage:type:([a-z]+)$/.exec(x)?.[1] : void 0);
  return rest.length || types.some((t) => !t) ? [] : types;
}
var FEAT_SENSES = {
  "feat-7525": "Darkvision",
  "feat-7526": "Darkvision",
  "feat-7255": "Darkvision",
  // Patron Reborn (War of Immortals pg. 63)
  // Sense Ki (Pathfinder #167 pg. 75): lifesense impreciso de 30 pés.
  "feat-2730": "Lifesense (imprecise) 30 ft",
  // Runesight (Impossible Magic pg. 53): "sense the presence of all rune-bearers within 60 feet as a precise sense".
  "feat-9213": "Runesight (precise) 60 ft"
};
var APPLIED = {
  "feat:feat-5227": /dying$/,
  "feat:feat-855": /dying$/,
  // Toughness (`FEAT_NOTES`)
  "feat:feat-5130": /rulesSelections$/,
  "feat:feat-764": /rulesSelections$/,
  // Canny Acumen (`PATH_CHOICE_GRANTS`)
  "feat:feat-6034": /^FlatModifier:(fortitude|will)/,
  // Peerless Form
  "feat:feat-6214": /^FlatModifier:land-speed/,
  // Monk Moves
  "feat:feat-6216": /^ActiveEffectLike:system\.saves/,
  // Perfection's Path
  "way:way-5": /^FlatModifier:gunslinger$/,
  "way:way-11": /^FlatModifier:gunslinger$/,
  // INT na CD de classe (`SUBCLASS_CLASS_DC`)
  "feat:feat-3158": /^CraftingAbility$/,
  "feat:feat-3172": /^(CraftingAbility|SpecialResource)$/,
  // `munitionNotes`
  "feat:feat-4185": /^ActiveEffectLike:flags/,
  "feat:feat-4337": /^DamageAlteration/,
  // tipos e dados da rajada (`kineticist.ts`)
  "feat:feat-6413": /^AdjustModifier$/,
  // Mighty Bulwark (`armorDefense.ts`)
  "feat:feat-7835": /damage-dice-faces/,
  // Shield Warfare (`shieldStep`)
  "feat:feat-4995": /^ItemAlteration:/,
  "feat:feat-5414": /^ItemAlteration:/,
  "feat:feat-2690": /^ItemAlteration:/,
  // `hairStrikes`
  "feat:feat-4993": /^CraftingAbility$/,
  "feat:feat-5009": /crafting/,
  // `cauldron`
  // Familiar's Language, Witch's Charge e Siphon Power: o talento só ganha o traço da tradição (Player Core pp. 187, 188 e 191).
  "feat:feat-4998": /^ItemAlteration:traits$/,
  "feat:feat-5003": /^ItemAlteration:traits$/,
  "feat:feat-5018": /^ItemAlteration:traits$/,
  "feat:feat-7795": /^FlatModifier:medicine$/,
  "feat:feat-7812": /^ActiveEffectLike:system\.skills/,
  "feat:feat-7829": /^Aura$/,
  "feat:feat-7886": /^Aura$/,
  // `commander.ts`
  "feat:feat-6364": /damage-dice-faces/,
  "feat:feat-9044": /damage-dice-faces/
  // punho em d6 (`D6_FIST`)
};
var RESILIENCY = /^(Barbarian|Champion|Exemplar|Fighter|Guardian|Monk|Ranger) Resili?ency$/i;
function numeric(value, level) {
  if (typeof value === "number") return value;
  if (value === "@actor.level") return level;
  const half = typeof value === "string" ? /^(?:max\(1,floor\(@actor\.level\/2\)\)|max\(floor\(@actor\.level\/2\),1\)|floor\(@actor\.level\/2\))$/.exec(value.replace(/\s+/g, "")) : null;
  if (half) return half[0].startsWith("max") ? Math.max(1, Math.floor(level / 2)) : Math.floor(level / 2);
  const t = typeof value === "string" ? /^ternary\(gte\(@actor\.level,(\d+)\),(-?\d+),(-?\d+|ternary\(.+\))\)$/.exec(value.replace(/\s+/g, "")) : null;
  if (t) return level >= Number(t[1]) ? Number(t[2]) : t[3].startsWith("t") ? numeric(t[3], level) : Number(t[3]);
  return null;
}
function rankSources(value) {
  if (typeof value !== "string") return null;
  const list = (/^max\(([^()]*)\)$/.exec(value.replace(/\s+/g, ""))?.[1] ?? value).split(",");
  const from = list.map((v) => /^@actor\.system\.proficiencies\.(attacks|defenses)\.(\w+)\.rank$/.exec(v));
  return from.every(Boolean) ? from.map((m) => `${m[1] === "attacks" ? "attack" : "defense"}:${m[2]}`) : null;
}
var predicateLevel = (predicate) => Math.max(0, ...(Array.isArray(predicate) ? predicate : []).map((p) => {
  const gte = p && typeof p === "object" ? p.gte : void 0;
  return Array.isArray(gte) && gte[0] === "self:level" && typeof gte[1] === "number" ? gte[1] : 0;
}));
function preselected(entry2, rule, selections) {
  if (entry2.type === "class-feature" || !rule.preselectChoices) return void 0;
  return Object.fromEntries(Object.entries(rule.preselectChoices).flatMap(([flag, raw]) => {
    const from = /^\{item\|flags\.system\.rulesSelections\.(\w+)\}$/.exec(String(raw))?.[1];
    const value = from ? selections[from] ?? (entry2.type === "epithet" ? "" : void 0) : String(raw);
    return value === void 0 || value.includes("{") ? [] : [[flag, value]];
  }));
}
function answeredFlags(entry2, answered) {
  const sets = (entry2.rules ?? []).filter((r) => r.key === "ChoiceSet");
  const given2 = Object.entries(answered ?? {});
  if (!sets.length || !given2.length) return void 0;
  const flags = sets.flatMap((r) => typeof r.flag === "string" ? [r.flag] : []);
  if (!flags.length) return answered;
  if (flags.length === 1 && given2.length === 1) return { [flags[0]]: given2[0][1] };
  return Object.fromEntries(given2.filter(([flag]) => flags.includes(flag)));
}
var levelReached = (predicate, level) => Array.isArray(predicate) && predicate.length > 0 && predicate.every((p) => predicateLevel([p]) > 0) && predicateLevel(predicate) <= level;
function rankTarget(path) {
  let m = /^system\.skills\.([a-z-]+)\.rank$/.exec(path);
  if (m) return SKILL_KEYS.includes(m[1]) ? `skill:${m[1]}` : `lore:${m[1].replace(/-lore$/, "")}`;
  m = /^system\.saves\.(fortitude|reflex|will)\.rank$/.exec(path);
  if (m) return m[1];
  if (path === "system.perception.rank" || path === "system.attributes.perception.rank") return "perception";
  m = /^system\.proficiencies\.(attacks|defenses)\.([a-z-]+)\.rank$/.exec(path);
  if (m) return `${m[1] === "attacks" ? "attack" : "defense"}:${m[2]}`;
  m = /^system\.proficiencies\.classDCs?\.[a-z-]+\.rank$/.exec(path);
  if (m) return "classDC";
  if (path === "system.proficiencies.spellcasting.rank") return "spell";
  return null;
}
var slugOf3 = (name) => name.toLowerCase().replace(/['’]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
function ownedPredicate(predicate, owned) {
  const atom = (p) => {
    if (typeof p === "string") {
      const m = /^(?:feat|feature):([a-z0-9-]+)$/.exec(p);
      return m ? owned.has(m[1]) : null;
    }
    if (Array.isArray(p)) return all(p);
    if (p && typeof p === "object") {
      const o = p;
      if (Array.isArray(o.or)) {
        const r = o.or.map(atom);
        return r.includes(null) ? null : r.some(Boolean);
      }
      if (Array.isArray(o.and)) return all(o.and);
      if ("not" in o) {
        const r = atom(o.not);
        return r === null ? null : !r;
      }
    }
    return null;
  };
  const all = (list) => {
    const r = list.map(atom);
    return r.includes(null) ? null : r.every(Boolean);
  };
  return atom(predicate);
}
function rankPredicate(predicate, rankOf) {
  if (!Array.isArray(predicate) || !predicate.length) return null;
  const results = predicate.map((p) => {
    const gte = p && typeof p === "object" ? p.gte : void 0;
    const m = typeof p === "string" ? /^skill:([a-z]+):rank:(\d)$/.exec(p) : Array.isArray(gte) && typeof gte[0] === "string" ? /^skill:([a-z]+):rank$/.exec(gte[0]) : null;
    if (!m || !SKILL_KEYS.includes(m[1])) return null;
    const rank = rankOf(m[1]);
    return typeof p === "string" ? rank === Number(m[2]) : rank >= Number(gte[1]);
  });
  return results.includes(null) ? null : results.every(Boolean);
}
var SPELL_CHOICE_ELSEWHERE = /* @__PURE__ */ new Set(["feat-6082", "feat-1505", "feat-8323", "feat-3669"]);
var choiceKey = (slot, flag) => `${slot}/choice:${flag}`;
function grantedItemFilter(entry2, rule) {
  if (rule.key !== "ChoiceSet" || typeof rule.flag !== "string" || !rule.choices || typeof rule.choices !== "object" || Array.isArray(rule.choices)) return null;
  const spec = rule.choices;
  if (spec.itemType !== "weapon" && spec.itemType !== "shield" || !Array.isArray(spec.filter)) return null;
  const ref = `{item|flags.system.rulesSelections.${rule.flag}}`;
  return (entry2.rules ?? []).some((r) => r.key === "GrantItem" && r.uuid === ref) ? { itemType: spec.itemType, terms: spec.filter } : null;
}
function itemOrigins(entry2) {
  const rules = entry2.rules ?? [];
  const wanted = /* @__PURE__ */ new Set();
  const add = (predicate) => {
    if (Array.isArray(predicate)) {
      for (const t of predicate) if (typeof t === "string" && t.includes(":")) wanted.add(t.slice(0, t.lastIndexOf(":")));
    }
  };
  for (const r of rules) if (grantedItemFilter(entry2, r)) add(r.predicate);
  for (let grew = true; grew; ) {
    grew = false;
    for (const r of rules) {
      if (r.key === "ChoiceSet" && typeof r.rollOption === "string" && wanted.has(r.rollOption) && Array.isArray(r.predicate)) {
        const before = wanted.size;
        add(r.predicate);
        if (wanted.size > before) grew = true;
      }
    }
  }
  return new Set(rules.filter((r) => r.key === "ChoiceSet" && typeof r.flag !== "string" && typeof r.rollOption === "string" && wanted.has(r.rollOption) && Array.isArray(r.choices)).map((r) => r.rollOption));
}
var ORIGIN_LABELS = {
  granted: () => tr("Item novo, concedido", "New item, granted"),
  existing: () => tr("Um item que j\xE1 tenho", "An item I already own"),
  unarmed: () => tr("Ataque desarmado", "Unarmed attack"),
  weapon: () => tr("Arma", "Weapon")
};
var TAG_OPTION = {
  "wizard-arcane-school": "arcane-school",
  "druid-order": "druidic-order",
  "sorcerer-bloodline": "bloodline",
  "bard-muse": "muse",
  "witch-patron": "patron",
  "witch-lesson": "lesson",
  "oracle-mystery": "mystery",
  "swashbuckler-style": "style",
  "inventor-innovation": "innovation",
  "gunslinger-way": "way",
  "psychic-conscious-mind": "conscious-mind",
  "barbarian-instinct": "instinct",
  "champion-cause": "cause",
  "thaumaturge-implement": "implement",
  "kineticist-kinetic-gate": "element",
  "exemplar-ikon": "ikon",
  "animist-apparition": "apparition",
  "summoner-eidolon": "eidolon"
};
function parseFilter(filter) {
  const out = { traits: [] };
  const tags = (x) => typeof x === "string" ? [x] : x && typeof x === "object" ? Object.values(x).flatMap((v) => Array.isArray(v) ? v.flatMap(tags) : tags(v)) : [];
  for (const tag of filter.flatMap(tags)) {
    const m = /^item:tag:([a-z-]+)$/.exec(tag);
    if (m?.[1] === "class-archetype") out.ownClassOnly = true;
    if (m?.[1] === "spellcasting-multiclass-archetype") out.spellcastingDedication = true;
    if (m) out.optionType ??= TAG_OPTION[m[1]] ?? (/^commander-.*-tactic$/.test(m[1]) ? "tactic" : void 0);
  }
  for (const part of filter) {
    const lte = part && typeof part === "object" ? part.lte : void 0;
    if (Array.isArray(lte) && lte[0] === "item:level" && typeof lte[1] === "number") out.maxLevel = lte[1];
    const not = part && typeof part === "object" ? part.not : void 0;
    const barred = typeof not === "string" ? /^item:trait:([a-z-]+)$/.exec(not)?.[1] : void 0;
    if (barred) (out.without ??= []).push(barred);
    if (typeof part !== "string") continue;
    let m = /^item:level:(\d+)$/.exec(part);
    if (m) out.maxLevel = Number(m[1]);
    m = /^item:category:([a-z]+)$/.exec(part);
    if (m) out.category = m[1];
    m = /^item:trait:([a-z-]+)$/.exec(part);
    if (m) out.traits.push(m[1]);
  }
  return out;
}
var SKILL_PATH = /^system\.skills\.([a-z]+)\.rank$/;
function skillPathFlag(entry2) {
  if (!entry2.unsupported?.includes(CHOSEN_PATH_EFFECT)) return void 0;
  const set = (entry2.rules ?? []).find((r) => r.key === "ChoiceSet" && typeof r.flag === "string" && skillPathOptions(r).length);
  return set?.flag;
}
function skillPathOptions(rule) {
  const list = Array.isArray(rule.choices) ? rule.choices.map((c) => typeof c.value === "string" ? SKILL_PATH.exec(c.value)?.[1] : void 0) : [];
  return list.every(Boolean) ? list : [];
}
var CHOSEN_PATH_EFFECT = "ActiveEffectLike:{item|flags.system.rulesSelections";
var ADVANCED_FEAT = /^you gain (?:an?|one) ([a-z]+) feat\.?$/i;
var ANIMISTS_POWER = "feat:feat-7222";
var ANY_SKILL = [
  { key: "ChoiceSet", flag: "skill", choices: { config: "skills" } },
  { key: "ActiveEffectLike", mode: "upgrade", path: "system.skills.{item|flags.system.rulesSelections.skill}.rank", value: 1 }
];
var CHOOSE_EIDOLON = [{ key: "ChoiceSet", flag: "eidolon", choices: { filter: ["item:tag:summoner-eidolon"] } }];
var DUAL_STUDIES = [...ANY_SKILL, { ...ANY_SKILL[1], value: "ternary(gte(@actor.level,7),2,1)" }];
var rankUp = (path, value) => ({ key: "ActiveEffectLike", mode: "upgrade", path: `system.proficiencies.${path}.rank`, value });
var WEAPON_EXPERT = [rankUp("attacks.simple", 2), rankUp("attacks.martial", 2), rankUp("attacks.advanced", 1)];
var FEAT_SUPPLEMENT = {
  ...EXEMPLAR_RULES,
  // Arcane Evolution e Occult Evolution (Player Core 2 pg. 153): "You become trained in one skill of your choice".
  "feat-6094": ANY_SKILL,
  "feat-6096": ANY_SKILL,
  // Summoner Dedication (Impossible Magic pg. 91): "Choose an eidolon type".
  "feat-9307": CHOOSE_EIDOLON,
  "feat-2953": CHOOSE_EIDOLON,
  "feat-9222": DUAL_STUDIES,
  "feat-2887": DUAL_STUDIES,
  // Investigator Dedication (Player Core 2 pg. 178): "trained in Society and another skill of your choice"; o catálogo só traz Society.
  "feat-6203": ANY_SKILL,
  // Animist Dedication (War of Immortals pg. 56): "Choose a single apparition from those available to the animist".
  "feat-7219": [{ key: "ChoiceSet", flag: "apparition", choices: { filter: ["item:tag:animist-apparition"] } }],
  // Diverse Weapon Expert (Player Core pg. 219): simples e marciais peritas, avançadas treinadas; Diverse Armor Expert (Core Rulebook
  // pg. 223): armaduras leves, médias e pesadas e defesa sem armadura peritas.
  "feat-5086": WEAPON_EXPERT,
  "feat-714": WEAPON_EXPERT,
  "feat-693": ["light", "medium", "heavy", "unarmored"].map((k) => rankUp(`defenses.${k}`, 2)),
  // Ghostly Resistance (Book of the Dead pg. 47): −nível nos PV; resistência a tudo 1, 2 no 10º e 3 no 16º.
  "feat-3498": [
    { key: "FlatModifier", selector: "hp-per-level", value: -1 },
    { key: "Resistance", type: "all-damage", value: "ternary(gte(@actor.level,16),3,ternary(gte(@actor.level,10),2,1))" }
  ],
  // Master Spotter do arquétipo (Player Core 2 pg. 178): "Your proficiency rank in Perception increases to master".
  "feat-6209": [{ key: "ActiveEffectLike", mode: "upgrade", path: "system.perception.rank", value: 3 }],
  // Underworld Investigator (Player Core 2 pg. 107): "You become trained in Underworld Lore".
  "feat-5939": [{ key: "ActiveEffectLike", mode: "upgrade", path: "system.skills.underworld-lore.rank", value: 1 }],
  // Soulsight (Player Core pg. 105): "spiritsense as an imprecise sense with a range of 60 feet".
  "feat-4609": [{ key: "Sense", selector: "spiritsense", range: 60 }],
  // Uncanny Awareness (Ancestry Guide pg. 93): "motion sense as an imprecise sense out to 30 feet".
  "feat-2524": [{ key: "Sense", selector: "motion-sense", range: 30 }],
  // Thoughtsense (Dark Archive Remastered pg. 27): "thoughtsense as a vague sense that has a range of 30 feet". O Foundry só
  // traz o sentido impreciso da psique liberada.
  "feat-8330": [{ key: "Sense", selector: "thoughtsense", range: 30 }],
  // Elemental Overlap (Rage of Elements pg. 22): "Gain a composite impulse feat that includes your kinetic element"; Add Element
  // (pg. 57): "You gain an impulse feat for that element". O teto de nível é o de `kineticChildCap`.
  "feat-4194": [{ key: "ChoiceSet", flag: "impulse", choices: { itemType: "feat", filter: ["item:category:class", "item:trait:impulse", "item:trait:composite"] } }],
  "feat-4338": [{ key: "ChoiceSet", flag: "impulse", choices: { itemType: "feat", filter: ["item:category:class", "item:trait:impulse"] } }],
  // Kineticist Dedication (pg. 57): "You gain the Elemental Blast action", que o Foundry dá pela característica Impulses.
  "feat-4333": [{ key: "GrantItem", uuid: "Compendium.pf2e.actionspf2e.Item.Elemental Blast" }],
  [COMMANDER_DEDICATION]: DEDICATION_TACTICS,
  // Constant Levitation (Dark Archive Remastered pg. 29): "a constant fly spell"; fly: "a fly Speed equal to its Speed or 20
  // feet, whichever is greater" (Player Core pg. 332).
  "feat-8343": [{ key: "BaseSpeed", selector: "fly", value: "@actor.system.movement.speeds.land.value" }, { key: "BaseSpeed", selector: "fly", value: 20 }]
};
function rulesOf(entry2, level, scope) {
  const rules = catalogRules(entry2, scope?.takenAt ?? level);
  return scope ? chosenRules(entry2, rules, level, scope, itemOrigins(entry2)) : rules;
}
function catalogRules(entry2, level) {
  if (mixedBloodline(entry2)) return [];
  if (entry2.aon?.id === SWASHBUCKLER_DEDICATION) return withRascal(entry2.rules ?? []);
  const own = ROGUE_RULES[entry2.aon?.id ?? ""] ?? FEAT_SUPPLEMENT[entry2.aon?.id ?? ""];
  const flag = skillPathFlag(entry2);
  const rules = own ? [...entry2.rules ?? [], ...own] : flag ? [...entry2.rules ?? [], { key: "ActiveEffectLike", mode: "upgrade", path: `{item|flags.system.rulesSelections.${flag}}`, value: 1 }] : entry2.rules ?? [];
  const className = rules.length || !entry2.feat?.archetype?.length ? void 0 : ADVANCED_FEAT.exec((entry2.summary ?? "").trim())?.[1];
  if (!className) return rules;
  return [{ key: "ChoiceSet", flag: "advancedFeat", choices: {
    itemType: "feat",
    filter: [
      "item:category:class",
      `item:trait:${className.toLowerCase()}`,
      `item:level:${Math.floor(level / 2)}`,
      // "You can't gain or use tandem actions" (Summoner Dedication, Impossible Magic pg. 91).
      .../^summoner$/i.test(className) ? [{ not: "item:trait:tandem" }] : [],
      ...entry2.id === ANIMISTS_POWER ? [{ not: "item:trait:wandering" }] : []
    ]
  } }];
}
var SPLINTER_FAITH = tr(
  "os quatro dom\xEDnios escolhidos passam a ser os da divindade; o Criador segue oferecendo os originais, ent\xE3o anote os seus (Divine Mysteries pg. 9).",
  "your four chosen domains become your deity\u2019s domains; the Builder still offers the original ones, so note yours (Divine Mysteries pg. 9)."
);
var TOUGHNESS = tr(
  "os PV j\xE1 entram na conta; em jogo, a CD do teste de recupera\xE7\xE3o \xE9 9 + o valor de morrendo (Player Core pg. 263).",
  "the Hit Points are already counted; in play, your recovery check DC is 9 + your dying value (Player Core pg. 263)."
);
var FEAT_NOTES = {
  "feat:feat-5227": TOUGHNESS,
  "feat:feat-855": TOUGHNESS,
  ...BARD_NOTES,
  ...EXEMPLAR_NOTES,
  ...SUMMONER_NOTES,
  ...WITCH_NOTES,
  ...COMMANDER_NOTES,
  ...NECROMANCER_NOTES,
  "feat:feat-3498": tr(
    "a resist\xEAncia n\xE3o vale contra for\xE7a, vitalidade nem arma com a runa ghost touch, e sobe para 2, 4 ou 5 (4\xBA, 10\xBA e 16\xBA) contra fonte n\xE3o m\xE1gica (Book of the Dead pg. 47).",
    "the resistance does not apply to force, vitality or a weapon with the ghost touch rune, and rises to 2, 4 or 5 (4th, 10th and 16th) against a non-magical source (Book of the Dead pg. 47)."
  ),
  "feat:feat-477": tr("voc\xEA fala e entende todos os idiomas falados; a lista de idiomas n\xE3o muda (Core Rulebook pg. 165).", "you speak and understand all spoken languages; the language list does not change (Core Rulebook pg. 165)."),
  "feat:feat-6048": tr(
    "voc\xEA fica acelerado (quickened) para sempre, com uma a\xE7\xE3o extra restrita; a Ficha n\xE3o marca isso (Player Core 2 pg. 127).",
    "you are permanently quickened, with a restricted extra action; the sheet does not track it (Player Core 2 pg. 127)."
  ),
  "feat:feat-3212": tr(
    "voc\xEA fica acelerado (quickened) para sempre, com uma a\xE7\xE3o extra s\xF3 para Step ou Interact de recarga; a Ficha n\xE3o marca isso (Guns & Gears Remastered pg. 119).",
    "you are permanently quickened, with an extra action only to Step or Interact to reload; the sheet does not track it (Guns & Gears Remastered pg. 119)."
  ),
  "feat:feat-4204": tr(
    "voc\xEA fica acelerado (quickened) para sempre, com uma a\xE7\xE3o extra s\xF3 para Channel Elements, Elemental Blast de 1 a\xE7\xE3o ou postura de impulso de 1 a\xE7\xE3o; a Ficha n\xE3o marca isso (Rage of Elements pg. 23).",
    "you are permanently quickened, with an extra action only for Channel Elements, a 1-action Elemental Blast, or a 1-action stance impulse; the sheet does not track it (Rage of Elements pg. 23)."
  ),
  "feat:feat-8340": tr(
    "os espa\xE7os a mais j\xE1 entram na conta, mas s\xF3 lan\xE7am as magias da sua mente consciente (Dark Archive Remastered pg. 28).",
    "the extra slots are already counted, but they cast only the spells granted by your conscious mind (Dark Archive Remastered pg. 28)."
  ),
  "feat:feat-7897": tr(
    "com armadura m\xE9dia ou pesada, resist\xEAncia a dano f\xEDsico igual \xE0 metade do n\xEDvel, s\xF3 no dano que voc\xEA sofre pelo Intercept Attack; ela n\xE3o entra nas resist\xEAncias da ficha (Battlecry! pg. 53).",
    "in medium or heavy armor, resistance to physical damage equal to half your level, only against damage you take from Intercept Attack; it is not in the sheet's resistances (Battlecry! pg. 53)."
  ),
  "feat:feat-7596": SPLINTER_FAITH,
  "feat:feat-7122": tr(
    "escolha uma apari\xE7\xE3o para este v\xEDnculo; todo dia ela tem de estar entre as sintonizadas (War of Immortals pg. 22).",
    "choose one apparition for this bond; it must be among those you attune to every day (War of Immortals pg. 22)."
  ),
  "feat:feat-7223": tr(
    "os espa\xE7os a mais j\xE1 entram na conta, mas s\xF3 preparam magias da sua apari\xE7\xE3o (War of Immortals pg. 56).",
    "the extra slots are already counted, but they can only hold your apparition\u2019s spells (War of Immortals pg. 56)."
  ),
  "feat:feat-6064": tr(
    "o espa\xE7o a mais do rank mais alto (at\xE9 o 9\xBA) j\xE1 entra na conta, mas s\xF3 lan\xE7a as magias concedidas pelo mist\xE9rio, pelo Divine Access ou pelo Mysterious Repertoire (Player Core 2 pg. 140).",
    "the extra slot of your highest rank (up to 9th) is already counted, but it casts only spells granted by your mystery, Divine Access, or Mysterious Repertoire (Player Core 2 pg. 140)."
  ),
  "feat:feat-6078": tr(
    "voc\xEA s\xF3 voa enquanto est\xE1 cursebound; a ficha n\xE3o lista o Deslocamento de voo (Player Core 2 pg. 142).",
    "you fly only while cursebound; the sheet does not list the fly Speed (Player Core 2 pg. 142)."
  ),
  "feat:feat-1490": tr(
    "as at\xE9 tr\xEAs magias da divindade n\xE3o entram na lista; anote-as. No Remaster isso \xE9 a caracter\xEDstica do 11\xBA n\xEDvel (Advanced Player's Guide pg. 79; Player Core 2 pg. 128).",
    "the up to three deity spells are not added to your list; note them. In the Remaster this is the 11th-level class feature (Advanced Player's Guide pg. 79; Player Core 2 pg. 128)."
  ),
  "feat:feat-1173": SPLINTER_FAITH,
  "feat:feat-1186": tr(
    "a segunda divindade n\xE3o entra no Criador; anote o dom\xEDnio dela (Cloistered Cleric) ou a segunda arma favorecida (Warpriest) (Gods & Magic pg. 105).",
    "the second deity is not in the Builder; note its domain (Cloistered Cleric) or the second favored weapon (Warpriest) (Gods & Magic pg. 105)."
  ),
  "feat:feat-7510": tr(
    "os dois espa\xE7os de creed (2\xBA rank; 3\xBA no 10\xBA n\xEDvel; 4\xBA no 14\xBA) e as magias deles n\xE3o entram na conta; anote-os (Divine Mysteries pg. 274).",
    "the two creed spell slots (2nd rank; 3rd at 10th level; 4th at 14th) and their spells are not counted; note them (Divine Mysteries pg. 274)."
  ),
  "feat:feat-5935": tr(
    "a cada dia, voc\xEA fica treinado em uma per\xEDcia \xE0 escolha at\xE9 a pr\xF3xima prepara\xE7\xE3o; ela n\xE3o entra na conta nem serve de pr\xE9-requisito (Player Core 2 pg. 106).",
    "each day you become trained in one skill of your choice until you next prepare; it is not counted and cannot meet prerequisites (Player Core 2 pg. 106)."
  ),
  "feat:feat-6146": tr(
    "com panache, voc\xEA tem escalada e nata\xE7\xE3o iguais \xE0 metade do Deslocamento; a ficha n\xE3o os lista (Player Core 2 pg. 165).",
    "while you have panache, you have climb and swim Speeds equal to half your land Speed; the sheet does not list them (Player Core 2 pg. 165)."
  ),
  "feat:feat-6183": tr(
    "voc\xEA fica acelerado (quickened) para sempre, com uma a\xE7\xE3o extra s\xF3 para a\xE7\xE3o com bravado; a Ficha n\xE3o marca isso (Player Core 2 pg. 169).",
    "you are permanently quickened, with an extra action only for bravado actions; the sheet does not track it (Player Core 2 pg. 169)."
  ),
  "feat:feat-4654": tr(
    "a armadura de 2 de Volume ou mais conta como 1 a menos; o total do Equipamento n\xE3o desconta (Player Core pg. 116).",
    "armor of 2 Bulk or higher counts as 1 Bulk lighter; the Equipment total does not subtract it (Player Core pg. 116)."
  ),
  "feat:feat-9070": tr(
    "escolha uma magia do seu livro que sirva para o Spellstrike, at\xE9 o maior rank dos seus espa\xE7os, e anote-a: o Criador n\xE3o a pede (Impossible Magic pg. 22).",
    "choose a spell in your spellbook that you could use with Spellstrike, up to your highest-rank slot, and note it: the Builder doesn't ask for it (Impossible Magic pg. 22)."
  ),
  "feat:feat-9083": tr(
    "escolha tr\xEAs entre False Vitality, Fleet Step, Invisibility, Mountain Resilience, Resist Energy e See the Unseen e anote-as; o talento de novo d\xE1 as outras tr\xEAs (Impossible Magic pg. 24).",
    "choose three of False Vitality, Fleet Step, Invisibility, Mountain Resilience, Resist Energy, and See the Unseen and note them; taking the feat again adds the other three (Impossible Magic pg. 24)."
  )
};
function compileFeats(state, slots, rules, ctx, warnings) {
  const mods3 = { hp: 0, hpPerLevel: 0, speed: 0, stat: {}, skill: {}, ranks: {}, rankRefs: [], sources: [], senses: [], speeds: {}, landSpeeds: [], resistances: [], weaknesses: [], immunities: [] };
  const taken = [];
  const children = [];
  const attacks = [];
  const has2 = ctx.has;
  let hasHuntPrey = has2.has("hunt prey");
  const level = ctx.level;
  const upgrade = (target, value) => {
    const rank = Math.max(0, Math.min(4, value));
    if ((mods3.ranks[target] ?? 0) < rank) mods3.ranks[target] = rank;
  };
  const owned = [];
  const siblingPredicateHolds = (predicate, entry2, slot) => {
    if (!Array.isArray(predicate)) return true;
    return predicate.every((term2) => {
      if (typeof term2 !== "string") return true;
      const instinct = /^feature:([a-z]+)-instinct$/.exec(term2);
      if (instinct) return dedicationInstinct(state.choices, rules)?.toLowerCase() === instinct[1];
      const sep = term2.lastIndexOf(":");
      const sibling = sep > 0 ? (entry2.rules ?? []).find((r) => r.key === "ChoiceSet" && r.rollOption === term2.slice(0, sep)) : void 0;
      const flag = typeof sibling?.flag === "string" ? sibling.flag : sibling && itemOrigins(entry2).has(sibling.rollOption) ? sibling.rollOption : null;
      if (!flag) return true;
      const raw = state.choices[choiceKey(slot, flag)];
      return !!raw && "value" in raw && raw.value === term2.slice(sep + 1);
    });
  };
  const apply = (entry2, slot, slotLevel, depth, limited = false, answered = {}) => {
    const selections = { ...answered };
    const hadHuntPrey = hasHuntPrey;
    const asked = limited ? void 0 : featOptions(entry2.aon?.id, state.choices, rules, slot, state.inventory);
    if (asked?.options.length) {
      const key = choiceKey(slot, asked.flag);
      const raw = state.choices[key];
      const chosen = raw && "value" in raw && asked.options.some((o) => o.value === raw.value) ? raw.value : void 0;
      children.push({ key, parent: slot, label: `${entry2.name}: ${tr("escolha", "choice")}`, level: slotLevel, kind: "value", chosen, options: asked.options.map(({ value, label }) => ({ value, label })) });
      const name = asked.options.find((o) => o.value === chosen)?.name;
      if (name) has2.add(name.toLowerCase());
    }
    const rulesNow = rulesOf(entry2, level, { choices: state.choices, slot, takenAt: slotLevel, heritage: ctx.heritageName && slugOf3(ctx.heritageName) });
    for (const rule of rulesNow) {
      if (rule.key === "ChoiceSet" && typeof rule.flag === "string" && rule.flag in answered) continue;
      if (asked && rule.key === "ChoiceSet" && rule.flag === asked.flag) continue;
      if (MULTIFARIOUS.has(entry2.id) && rule.key === "ChoiceSet" && rule.flag === "feat") continue;
      if (entry2.id === RANGED_COMBATANT && rule.key === "ChoiceSet") continue;
      if (rule.key === "ActiveEffectLike" && rule.mode === "upgrade" && typeof rule.path === "string" && rule.predicate && !limited && ownedPredicate(rule.predicate, /* @__PURE__ */ new Set()) !== null) {
        owned.push({ path: rule.path, value: rule.value, predicate: rule.predicate });
        continue;
      }
      if (rule.situational) continue;
      if (limited && !(rule.key === "ChoiceSet" && (rule.flag === DRAGON_FLAG || entry2.type === "way")) && !(rule.key === "ActiveEffectLike" && typeof rule.path === "string" && /^system\.skills\./.test(rule.path))) continue;
      if (rule.key === "ChoiceSet" && typeof rule.flag !== "string" && answeredElsewhere(entry2, rule)) continue;
      if (rule.key === "ChoiceSet" && typeof rule.flag !== "string" && typeof rule.rollOption === "string" && itemOrigins(entry2).has(rule.rollOption)) {
        if (!siblingPredicateHolds(rule.predicate, entry2, slot)) continue;
        const key = choiceKey(slot, rule.rollOption);
        const raw = state.choices[key];
        const options = rule.choices.filter((c) => typeof c.value === "string").map((c) => ({ value: c.value, label: ORIGIN_LABELS[c.value]?.() ?? c.value }));
        children.push({
          key,
          parent: slot,
          label: `${entry2.name}: ${tr("origem", "origin")}`,
          level: slotLevel,
          kind: "value",
          options,
          chosen: raw && "value" in raw ? raw.value : void 0
        });
        continue;
      }
      const itemFilter = grantedItemFilter(entry2, rule);
      if (itemFilter && typeof rule.flag === "string") {
        if (!siblingPredicateHolds(rule.predicate, entry2, slot)) continue;
        const key = choiceKey(slot, rule.flag);
        const raw = state.choices[key];
        children.push({
          key,
          parent: slot,
          level: slotLevel,
          kind: "item",
          itemFilter,
          grants: true,
          label: `${entry2.name}: ${itemFilter.itemType === "shield" ? tr("escudo concedido", "granted shield") : tr("arma concedida", "granted weapon")}`,
          chosen: raw && "id" in raw ? raw.id : void 0
        });
        continue;
      }
      if (rule.key === "ChoiceSet" && typeof rule.flag === "string") {
        if (!siblingPredicateHolds(rule.predicate, entry2, slot)) continue;
        const itemType = rule.choices && typeof rule.choices === "object" && !Array.isArray(rule.choices) ? rule.choices.itemType : void 0;
        if (itemType === "deity") {
          if (!state.origin.deity && entry2.type === "feat") warnings.push({ code: "UNSUPPORTED_EFFECT", level: "info", ref: slot, message: tr(
            `${entry2.name}: escolha a divindade.`,
            `${entry2.name}: choose a deity.`
          ) });
          continue;
        }
        const weaponFilter = rule.choices;
        if (itemType === "weapon" && weaponFilter?.slugsAsValues === true && Array.isArray(weaponFilter.filter)) {
          if (!siblingPredicateHolds(rule.predicate, entry2, slot)) continue;
          const key2 = choiceKey(slot, rule.flag);
          const raw2 = state.choices[key2];
          children.push({
            key: key2,
            parent: slot,
            level: slotLevel,
            kind: "item",
            grants: false,
            itemFilter: { itemType: "weapon", terms: weaponFilter.filter },
            label: `${entry2.name}: ${tr("arma", "weapon")}`,
            chosen: raw2 && "id" in raw2 ? raw2.id : void 0
          });
          continue;
        }
        if (itemType === "spell" && (innateGrants(entry2)?.length || SPELL_CHOICE_ELSEWHERE.has(entry2.aon?.id ?? ""))) continue;
        if (itemType === "spell" || itemType === "weapon" || itemType === "shield") {
          warnings.push({ code: "UNSUPPORTED_EFFECT", level: "info", ref: slot, message: itemType === "spell" ? tr(`${entry2.name}: a magia escolhida n\xE3o entra sozinha; anote-a na Ficha.`, `${entry2.name}: the chosen spell isn't added automatically; note it on the sheet.`) : tr(`${entry2.name}: o item escolhido n\xE3o entra sozinho; adicione-o no Equipamento.`, `${entry2.name}: the chosen item isn't added automatically; add it in Equipment.`) });
          continue;
        }
        const key = choiceKey(slot, rule.flag);
        const raw = state.choices[key];
        let chosen = raw && ("value" in raw ? raw.value : "id" in raw ? raw.id : void 0);
        const child = { key, parent: slot, label: `${entry2.name}: ${tr("escolha", "choice")}`, level: slotLevel, kind: "value", chosen };
        const skillOf = (c) => c.value && typeof c.value === "object" && typeof c.value.skill === "string" ? c.value.skill : void 0;
        const dragon2 = rule.flag === DRAGON_FLAG;
        if (dragon2 && chosen) chosen = child.chosen = dragonSlug(chosen);
        if (!dragon2 && Array.isArray(rule.choices) && rule.choices.length && rule.choices.every((c) => skillOf(c) && SKILL_KEYS.includes(skillOf(c)))) {
          child.kind = "skill";
          child.options = [...new Set(rule.choices.map((c) => skillOf(c)))].map((v) => ({ value: v, label: v }));
        } else if (Array.isArray(rule.choices)) {
          const valueOf6 = (c) => optionValue(c.value);
          const fits = (c) => entry2.aon?.id !== SWASHBUCKLER_DEDICATION || !c.predicate || ownedPredicate(c.predicate, new Set([...has2].map(slugOf3))) !== false;
          child.options = rule.choices.filter((c, i, all) => valueOf6(c) && fits(c) && (!dragon2 || all.findIndex((x) => valueOf6(x) === valueOf6(c)) === i)).map((c) => ({ value: valueOf6(c), label: optionLabel(valueOf6(c), typeof c.value === "string" || valueOf6(c).includes("-") ? c.label : valueOf6(c)) }));
        } else if (rule.choices && typeof rule.choices === "object") {
          const spec = rule.choices;
          if (spec.config === "skills") {
            child.kind = "skill";
            child.options = SKILL_KEYS.map((s) => ({ value: s, label: s }));
          } else if (spec.config === "saves") {
            child.options = ["fortitude", "reflex", "will"].map((s) => ({ value: s, label: SAVE_LABEL[s] }));
          } else if (spec.config === "weaponGroups") {
            child.weaponGroups = true;
            child.options = WEAPON_GROUPS.map((g) => ({ value: g, label: g.charAt(0).toUpperCase() + g.slice(1) }));
          } else if (Array.isArray(spec.filter)) {
            child.kind = "feat";
            child.filter = parseFilter(spec.filter);
            const cap2 = child.filter?.optionType ? void 0 : kineticChildCap(entry2.aon?.id, slotLevel);
            if (cap2 !== void 0) child.filter.maxLevel = cap2;
            if (child.filter?.optionType === "tactic") child.filter.tier = featTacticTier(
              entry2.aon?.id,
              slotLevel,
              ctx.className === "Commander",
              slots.some((s) => {
                const c = state.choices[s.key];
                return s.level < slotLevel && c && "id" in c && c.id === entry2.id;
              })
            );
          } else continue;
        } else continue;
        const wrong = child.kind === "feat" && !child.filter?.optionType && chosen ? rules.get(chosen) : void 0;
        if (wrong?.type === "spell") {
          warnings.push({ code: "WRONG_SLOT", level: "warn", ref: key, message: tr(`${wrong.name} \xE9 magia, n\xE3o talento: escolha o talento em ${entry2.name}.`, `${wrong.name} is a spell, not a feat: choose the feat for ${entry2.name}.`) });
          chosen = child.chosen = void 0;
        }
        const own = child.filter?.ownClassOnly && chosen ? SUBCLASS_DEDICATIONS[chosen] : void 0;
        if (own) {
          warnings.push({ code: "WRONG_SLOT", level: "warn", ref: key, message: tr(`${own.archetype} \xE9 um arqu\xE9tipo da pr\xF3pria classe (${own.source}): escolha outra op\xE7\xE3o em ${entry2.name}.`, `${own.archetype} is an archetype of the class itself (${own.source}): choose another option for ${entry2.name}.`) });
          chosen = child.chosen = void 0;
        }
        if (child.filter?.spellcastingDedication && chosen) {
          const dedication = rules.get(chosen);
          if (dedication && !isSpellcastingDedication(dedication)) warnings.push({ code: "WRONG_SLOT", level: "warn", ref: key, message: tr(
            `${dedication.name}: ${entry2.name} pede a dedica\xE7\xE3o de um arqu\xE9tipo multiclasse com talentos de conjura\xE7\xE3o b\xE1sico, perito e mestre (Advanced Player's Guide pg. 134).`,
            `${dedication.name}: ${entry2.name} asks for the dedication of a multiclass archetype with basic, expert and master spellcasting feats (Advanced Player's Guide pg. 134).`
          ) });
        }
        const barred = child.filter?.without?.find((t) => wrong?.traits?.some((x) => x.toLowerCase() === t));
        if (barred && wrong) warnings.push({ code: "WRONG_SLOT", level: "warn", ref: key, message: tr(
          `${wrong.name} tem o tra\xE7o ${barred}: ${entry2.name} n\xE3o o d\xE1.`,
          `${wrong.name} has the ${barred} trait: ${entry2.name} can't grant it.`
        ) });
        children.push(child);
        if (chosen) selections[rule.flag] = chosen;
        if (chosen && child.kind === "feat" && depth < 2) {
          const feat = rules.get(chosen);
          const multiclass = (entry2.traits ?? []).some((t) => /^multiclass$/i.test(t)) && (entry2.traits ?? []).some((t) => /^dedication$/i.test(t));
          if (feat) take(feat, key, slotLevel, "child", depth + 1, multiclass && feat.type !== "feat" && feat.type !== "ikon");
          if (feat?.type === "lesson") warnings.push(...lessonWarnings(feat, key, child.filter?.maxLevel, taken));
          if (feat && ORDER_EXPLORER.has(entry2.aon?.id)) exploreOrder(feat, key, slotLevel);
          if (feat && MULTIFARIOUS.has(entry2.id)) exploreMuse(feat, key, slotLevel);
        }
        continue;
      }
      if (rule.key === "GrantItem" && typeof rule.uuid === "string" && depth < 2) {
        const action = grantedActionName(rule)?.toLowerCase();
        if (action === "hunt prey") hasHuntPrey = true;
        if (action && PREREQ_ACTIONS.has(action)) has2.add(action);
        if (entry2.id === CLASS_ARCHETYPES[BLOODRAGER].subclass && rule.flag === "bloodragerDedication") continue;
        if (rankPredicate(rule.predicate, ctx.skillRank) === false) continue;
        const from = predicateLevel(rule.predicate);
        if (from > level) continue;
        const granted = grantedFeat(rule, rules, ctx.missing);
        if (granted && SUBCLASS_DEDICATIONS[entry2.id]?.dedication === granted.id) continue;
        if (entry2.id === BOUNTY_HUNTER_DEDICATION && granted?.id === MONSTER_HUNTER && !hadHuntPrey) continue;
        if (granted && !has2.has(granted.name.toLowerCase())) take(granted, `${slot}/grant:${granted.aon.id}`, Math.max(slotLevel, from), "granted", depth + 1, false, answeredFlags(granted, preselected(entry2, rule, selections)));
        continue;
      }
      if (rule.predicate && !(rule.key === "Resistance" && rule.type !== "custom" && levelReached(rule.predicate, level))) continue;
      if (rule.key === "Strike") {
        const attack = entry2.traits?.some((t) => /^stance$/i.test(t)) ? null : naturalAttack(rule, entry2);
        if (attack && !attacks.some((a) => a.name === attack.name)) attacks.push(attack);
        continue;
      }
      if (rule.key === "Sense" && typeof rule.selector === "string") {
        const name = rule.selector.split("-").map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(" ").replace("Low Light", "Low-Light");
        const range2 = numeric(rule.range, level);
        const label = range2 ? `${name} ${range2} ft` : name;
        if (!mods3.senses.some((x) => x.toLowerCase().startsWith(name.toLowerCase()))) mods3.senses.push(label);
        continue;
      }
      if (rule.key === "BaseSpeed" && typeof rule.selector === "string") {
        if (rule.value === "@actor.system.movement.speeds.land.value" && /^[a-z]+$/.test(rule.selector)) mods3.landSpeeds.push(rule.selector);
        const value = numeric(rule.value, level);
        if (value !== null) mods3.speeds[rule.selector] = Math.max(mods3.speeds[rule.selector] ?? 0, value);
        continue;
      }
      if (rule.key === "Resistance" || rule.key === "Weakness" || rule.key === "Immunity") {
        const types = damageTypes(rule, selections);
        if (!types.length) warnings.push({ code: "UNSUPPORTED_EFFECT", level: "info", ref: slot, message: effectMessage(entry2.name, rule.key) });
        const con = typeof rule.value === "string" ? /^@actor\.abilities\.con\.mod\+(\d+)$/.exec(rule.value.replace(/\s+/g, "")) : null;
        const value = rule.key === "Immunity" ? 0 : con ? Math.max(0, ctx.con + Number(con[1])) : numeric(rule.value, level);
        if (value === null || value === 0 && rule.key !== "Immunity") continue;
        const list = rule.key === "Resistance" ? mods3.resistances : rule.key === "Weakness" ? mods3.weaknesses : mods3.immunities;
        for (const type of types) list.push(rule.key === "Immunity" ? type : `${type} ${value}`);
        continue;
      }
      if (rule.key === "FlatModifier" && typeof rule.selector === "string") {
        const value = numeric(rule.value, level);
        const type = typeof rule.type === "string" ? rule.type : "untyped";
        if (value === null || !["untyped", "item"].includes(type)) continue;
        const sel = rule.selector;
        if (sel === "hp") mods3.hp += value;
        else if (sel === "hp-per-level") mods3.hpPerLevel += value;
        else if (sel === "land-speed" || sel === "speed") mods3.speed += value;
        else if (STAT_SELECTORS.has(sel)) mods3.stat[sel] = (mods3.stat[sel] ?? 0) + value;
        else if (SKILL_KEYS.includes(sel)) mods3.skill[sel] = (mods3.skill[sel] ?? 0) + value;
        else continue;
        mods3.sources.push({ label: entry2.name, target: sel, value });
        continue;
      }
      if (rule.key === "ActiveEffectLike" && rule.mode === "upgrade" && typeof rule.path === "string") {
        const path = rule.path.replace(/\{item\|flags\.system\.rulesSelections\.([\w-]+)\}/g, (_, flag) => selections[flag] ?? "?");
        const target = path.includes("?") ? null : rankTarget(path);
        const value = numeric(rule.value, level);
        if (target && value !== null) upgrade(target, value);
        else if (target && !target.includes("-weapons")) {
          const from = rankSources(rule.value);
          if (from) mods3.rankRefs.push({ target, from });
        }
      }
    }
    if (!limited && rulesNow.some((r) => r.key === "Strike" && r.predicate && !r.fist) && !WITCH_NOTES[entry2.id]) warnings.push({ code: "UNSUPPORTED_EFFECT", level: "info", ref: slot, message: effectMessage(entry2.name, "Strike") });
    const sense = FEAT_SENSES[entry2.aon?.id ?? ""];
    if (sense && !mods3.senses.includes(sense)) mods3.senses.push(sense);
    if (entry2.id === "feat:feat-7120") mods3.senses.push(level >= 17 && has2.has("seer") ? "Apparition Sight (precise) 30 ft" : "Apparition Sight (imprecise) 30 ft");
    if (entry2.id === "feat:feat-6034") for (const s of ["fortitude", "will"]) mods3.stat[s] = (mods3.stat[s] ?? 0) + 2;
    const pathChoice = PATH_CHOICE_GRANTS[entry2.name.toLowerCase()];
    if (pathChoice && !limited) {
      const target = selections[pathChoice.flag] ? rankTarget(selections[pathChoice.flag]) : null;
      const value = [...pathChoice.ranks].reverse().find(([at]) => level >= at)?.[1];
      if (target && value) upgrade(target, value);
    }
    const fixed = RANK_GRANTS[entry2.aon?.id ?? ""];
    if (fixed && !limited) upgrade(...fixed);
  };
  const exploreOrder = (order, slot, slotLevel) => {
    if (taken.some((t) => t.slot !== slot && t.entry.type === order.type && t.entry.name === order.name)) {
      warnings.push({ code: "ORDER_REPEATED", level: "warn", ref: slot, message: tr(
        `Order Explorer: voc\xEA j\xE1 \xE9 da ordem ${order.name}; escolha outra (Player Core pg. 129).`,
        `Order Explorer: you're already in the ${order.name} order; choose another (Player Core pg. 129).`
      ) });
      return;
    }
    for (const { id } of SUBCLASS_GRANTS[order.id] ?? []) {
      const feat = rules.get(id);
      if (!feat) ctx.missing?.add(id);
      else if (!has2.has(feat.name.toLowerCase())) take(feat, `${slot}/grant:${feat.aon.id}`, slotLevel, "granted", 1);
    }
  };
  const exploreMuse = (muse, slot, slotLevel) => {
    if (taken.some((t) => t.slot !== slot && t.entry.type === muse.type && t.entry.name === muse.name)) {
      warnings.push({ code: "MUSE_REPEATED", level: "warn", ref: slot, message: tr(
        `Multifarious Muse: ${muse.name} j\xE1 \xE9 a sua musa; escolha outra (Player Core pg. 101).`,
        `Multifarious Muse: ${muse.name} is already your muse; choose another (Player Core pg. 101).`
      ) });
      return;
    }
    const own = (muse.rules ?? []).flatMap((r) => r.key === "GrantItem" && typeof r.grantId === "string" ? [r.grantId] : []);
    for (const id of [...own, ...(SUBCLASS_GRANTS[muse.id] ?? []).map((g) => g.id)]) {
      const feat = rules.get(id);
      if (!feat) ctx.missing?.add(id);
      else if (!has2.has(feat.name.toLowerCase())) take(feat, `${slot}/grant:${feat.aon.id}`, slotLevel, "granted", 1);
    }
  };
  const take = (entry2, slot, slotLevel, kind, depth, limited = false, answered) => {
    const prereq = { result: "ok", parts: [] };
    const majors = entry2.id === MAJOR_LESSON ? taken.filter((t) => t.entry.id === entry2.id).length : 0;
    const again = majors ? majorLessonWarning(slot, slotLevel, majors) : void 0;
    if (again) warnings.push(again);
    taken.push({ slot, level: slotLevel, entry: entry2, kind, prereq, ...limited ? { limited: true } : {}, ...answered && Object.keys(answered).length ? { answered } : {} });
    has2.add(entry2.name.toLowerCase());
    const armament = entry2.id === ARMAMENTS ? armamentName(state.choices, slot) : void 0;
    if (armament) has2.add(armament);
    else if (entry2.type === "feat" && entry2.id !== ARMAMENTS) for (const old of entry2.legacyNames ?? []) has2.add(old.toLowerCase());
    if (entry2.type === "druidic-order") for (const order of orderNames(entry2.name)) has2.add(order);
    apply(entry2, slot, slotLevel, depth, limited, answered);
  };
  for (const award of ctx.awarded) if (award.level <= level) take(award.entry, `awarded:${award.entry.aon.id}`, award.level, "granted", 0, false, award.answered && answeredFlags(award.entry, award.answered));
  const dedications = slots.flatMap((slot) => {
    const raw = state.choices[slot.key];
    const entry2 = raw && "id" in raw ? rules.get(raw.id) : void 0;
    return entry2 && isDedication(entry2) ? [{ level: slot.level, names: archetypesOf(entry2) }] : [];
  });
  const archetypesAt = (at) => new Set([...ctx.archetypes ?? [], ...dedications.flatMap((d) => d.level <= at ? d.names : [])].map((n) => n.toLowerCase()));
  const seen = new Map(taken.flatMap((t) => t.entry.type === "feat" ? [[t.entry.id, tr("concedido", "granted")]] : []));
  for (const slot of slots) {
    if (slot.level > level) continue;
    const raw = state.choices[slot.key];
    if (!raw || !("id" in raw)) continue;
    const entry2 = rules.get(raw.id);
    if (!entry2) {
      warnings.push({ code: "ENTRY_NOT_FOUND", level: "error", ref: slot.key, message: tr(`${slot.label} ${slot.level}: talento fora do cat\xE1logo atual (${raw.id}).`, `${slot.label} ${slot.level}: feat not in the current catalog (${raw.id}).`) });
      continue;
    }
    const cap2 = slot.maxLevel ?? slot.level;
    if (featLevel(entry2, has2) > cap2) {
      warnings.push({ code: "LEVEL_TOO_LOW", level: "warn", ref: slot.key, message: tr(`${entry2.name} \xE9 de n\xEDvel ${entry2.level}, acima do limite do slot (${cap2}).`, `${entry2.name} is level ${entry2.level}, above the slot limit (${cap2}).`) });
    }
    if (!fitsSlot(entry2, slot.kind, { className: ctx.className, ancestryTraits: ctx.ancestryTraits, archetypes: archetypesAt(slot.level) }) || !fitsSlotTraits(entry2, slot)) {
      warnings.push({ code: "WRONG_SLOT", level: "warn", ref: slot.key, message: isDailySlot(slot.key) ? tr(`${entry2.name} n\xE3o \xE9 talento de Fighter e n\xE3o cabe em ${slot.label}.`, `${entry2.name} is not a fighter feat and doesn't fit ${slot.label}.`) : slot.mentalSkill && fitsSlotTraits(entry2, { ...slot, mentalSkill: false }) && entry2.traits?.some((t) => /^skill$/i.test(t)) ? tr(
        `${entry2.name}: neste n\xEDvel o talento \xE9 de uma per\xEDcia de Intelig\xEAncia, Sabedoria ou Carisma (Skillful Lessons, Player Core 2 pg. 100).`,
        `${entry2.name}: at this level the feat must be for an Intelligence-, Wisdom-, or Charisma-based skill (Skillful Lessons, Player Core 2 pg. 100).`
      ) : wrongElement(entry2, slot) ? tr(`${entry2.name}: impulso de elemento que voc\xEA n\xE3o tem no n\xEDvel ${slot.level} (Rage of Elements pg. 13).`, `${entry2.name}: impulse of an element you don't have at level ${slot.level} (Rage of Elements pg. 13).`) : slot.skills && fitsSlot(entry2, "skill", { ancestryTraits: [] }) ? tr(`${slot.label}: ${entry2.name} n\xE3o \xE9 talento de ${slot.skills.map((s) => SKILL_LABEL[s]).join(" nem de ")}.`, `${slot.label}: ${entry2.name} is not a feat for ${slot.skills.map((s) => SKILL_LABEL[s]).join(" or ")}.`) : tr(`${entry2.name} n\xE3o \xE9 ${slot.label.toLowerCase()}.`, `${entry2.name} is not a ${slot.label.toLowerCase()}.`) });
    }
    const before = seen.get(entry2.id);
    if (before && !isIkonFeat(entry2) && !REPEATABLE_FEATS.has(entry2.name.toLowerCase()) && !/\b(special|more than once|multiple times)\b/i.test(entry2.summary ?? "")) {
      warnings.push({ code: "DUPLICATE_FEAT", level: "info", ref: slot.key, message: tr(`${entry2.name} j\xE1 foi escolhido (${before}); confira se pode repetir.`, `${entry2.name} was already chosen (${before}); check that it can repeat.`) });
    }
    seen.set(entry2.id, `${slot.label} ${slot.level}`);
    take(entry2, slot.key, slot.level, slot.kind, 0);
  }
  const initial = taken.find((t) => INITIAL_ABILITY.has(t.entry.id));
  if (initial && !has2.has("magical understudy") && taken.some((t) => t.limited && FEY_EIDOLONS.has(t.entry.id))) {
    const feat = rules.get(MAGICAL_UNDERSTUDY);
    if (feat) take(feat, `${initial.slot}/grant:${feat.aon.id}`, initial.level, "granted", 1);
    else ctx.missing?.add(MAGICAL_UNDERSTUDY);
  }
  for (const feat of taken) {
    if (feat.kind !== "archetype" || isDedication(feat.entry) || feat.entry.traits?.some((t) => /^archetype$/i.test(t))) continue;
    const listed2 = new Set(archetypesOf(feat.entry));
    if (taken.some((t) => isDedication(t.entry) && t.level <= feat.level && archetypesOf(t.entry).some((name) => listed2.has(name)))) continue;
    const names = feat.entry.feat?.archetype?.join(", ") ?? "";
    warnings.push({ code: "ARCHETYPE_NO_DEDICATION", level: "warn", ref: feat.slot, message: tr(
      `${feat.entry.name} s\xF3 conta como talento de arqu\xE9tipo com a dedica\xE7\xE3o de ${names}.`,
      `${feat.entry.name} only counts as an archetype feat with the ${names} dedication.`
    ) });
  }
  const exemplar = exemplarChoices(taken, state.choices, rules);
  children.push(...exemplar.children);
  warnings.push(...exemplar.warnings);
  for (const feat of taken) {
    const source = RESILIENCY.exec(feat.entry.name)?.[1].toLowerCase();
    if (!source || feat.level > level || feat.limited) continue;
    const is = (t, trait) => t.entry.traits?.some((x) => x.toLowerCase() === trait) ?? false;
    const value = 3 * taken.filter((t) => t.level <= level && !t.limited && is(t, "archetype") && !is(t, "skill") && archetypesOf(t.entry).includes(source)).length;
    mods3.hp += value;
    mods3.sources.push({ label: feat.entry.name, target: "hp", value });
  }
  for (const feat of taken) {
    const note = FEAT_NOTES[feat.entry.id];
    if (note) warnings.push({ code: "UNSUPPORTED_EFFECT", level: "info", ref: feat.slot, message: `${feat.entry.name}: ${note}` });
    for (const effect of mixedBloodline(feat.entry) ? [] : feat.entry.unsupported ?? []) {
      if (silentEffect(effect) || APPLIED[feat.entry.id]?.test(effect) || variableGiftNote(feat.entry, effect)) continue;
      if (effect === CHOSEN_PATH_EFFECT && skillPathFlag(feat.entry)) continue;
      if (isDeadlySimplicity(feat.entry.id) && effect === "ItemAlteration:damage-dice-faces") continue;
      if (INNATE_SUPPLEMENT[feat.entry.aon?.id ?? ""] && !/^[A-Z]\w+:/.test(effect)) continue;
      warnings.push({ code: "UNSUPPORTED_EFFECT", level: "info", ref: feat.slot, message: effectMessage(feat.entry.name, effect) });
    }
  }
  if (owned.length) {
    const slugs = new Set([...has2].map(slugOf3));
    for (const o of owned) {
      const target = rankTarget(o.path);
      const value = numeric(o.value, level);
      if (target && value !== null && ownedPredicate(o.predicate, slugs)) upgrade(target, value);
    }
  }
  return { taken, children, mods: mods3, attacks: hairStrikes(attacks, taken), has: has2 };
}
var isDedication = (entry2) => entry2.traits?.some((trait) => /^dedication$/i.test(trait)) ?? false;
var archetypeOf = (entry2) => (entry2.feat?.archetype?.[0] ?? entry2.name.replace(/ Dedication$/i, "")).trim().toLowerCase();
var archetypesOf = (entry2) => (entry2.feat?.archetype?.length ? entry2.feat.archetype : [entry2.name.replace(/ Dedication$/i, "")]).map((n) => n.trim().toLowerCase());
var DEDICATION_LOCK = {
  // Pathfinder #151 pg. 74: "until you have gained one other feat from the juggler archetype".
  juggler: { need: 1 },
  // Guns & Gears pg. 140: "other than Beast Gunner Dedication … from the spellshot or beast gunner archetypes".
  spellshot: { counts: ["beast gunner"], allows: ["beast gunner"] },
  // Tian Xia Character Guide pg. 116 e Gatewalkers pg. 240: contam os talentos de familiar master.
  "familiar sage": { counts: ["familiar master"] },
  "scion of domora": { counts: ["familiar master"] },
  // Impossible Lands pg. 224 (a versão do Pathfinder #158 segue o padrão).
  "feat:feat-2198": { counts: ["student of perfection"] },
  // Character Guide pg. 101: "other than Halcyon Speaker Dedication … Magaambyan Attendant or halcyon speaker".
  "magaambyan attendant": { counts: ["halcyon speaker"], allows: ["halcyon speaker"] },
  // Hellfire Dispatches pg. 35 (Gray Corsair Training): "feats from the Pirate archetype as if they were Steel Falcon".
  "steel falcon": { counts: ["pirate"] },
  // Player Core 2 pg. 192: uma segunda dedicação "closely tied to that cause" dispensa os dois talentos.
  "feat:feat-6286": { gm: tr(
    "se a nova dedica\xE7\xE3o for ligada \xE0 causa do Cavalier, o mestre pode liber\xE1-la antes (Player Core 2 pg. 192)",
    "if the new dedication is closely tied to your cavalier cause, the GM can allow it early (Player Core 2 pg. 192)"
  ) }
};
var lockRule = (entry2) => DEDICATION_LOCK[entry2.id] ?? DEDICATION_LOCK[archetypeOf(entry2)];
var LOCK_BYPASS = /* @__PURE__ */ new Set(["multitalented", "social purview", "speak for the gravelands"]);
var MERGED_GRANT = /* @__PURE__ */ new Set(["gray corsair training"]);
var mergedGrant = (feat, taken) => feat.kind === "granted" && feat.slot.includes("/grant:") && MERGED_GRANT.has(taken.find((t) => t.slot === feat.slot.slice(0, feat.slot.indexOf("/grant:")))?.entry.name.toLowerCase() ?? "");
function archetypeFamily(rules) {
  const cache = /* @__PURE__ */ new Map();
  return (name) => {
    const key = name.trim().toLowerCase();
    let family = cache.get(key);
    if (!family) {
      family = /* @__PURE__ */ new Set([key]);
      for (const entry2 of rules?.named(name.trim()) ?? []) {
        if (entry2.type !== "archetype") continue;
        const successor = rules?.get(entry2.id);
        if (successor) family.add(successor.name.toLowerCase());
      }
      cache.set(key, family);
    }
    return family;
  };
}
var REQUIREMENT_FEATS = {
  ...TACTICS_REQUIREMENTS,
  "feat-8332": "wandering reverie subconscious mind",
  "feat-8333": "emotional acceptance subconscious mind",
  "feat-8334": "precise discipline subconscious mind",
  "feat-8335": "gathered lore subconscious mind"
};
var prerequisiteOf = (entry2) => entry2.prerequisites?.text ?? apparitionRequirement(entry2.aon?.id) ?? REQUIREMENT_FEATS[entry2.aon?.id ?? ""];
var GUARDIAN_AND_ARCHETYPE = /* @__PURE__ */ new Set(["feat-6413", "feat-6266"]);
var asGuardianFeat = (entry2, slot, className) => GUARDIAN_AND_ARCHETYPE.has(entry2.aon?.id ?? "") && (/^class-feat-\d+$/.test(slot) ? className === "Guardian" : /\/choice:(feat|advancedFeat)$/.test(slot));
function acquisition(entry2, { prereq, taken }, bypassLock = false, family = archetypeFamily(void 0), slot = "") {
  if (asGuardianFeat(entry2, slot, prereq.className)) return { result: "ok", parts: [] };
  const loremaster = prereq.has.has("loremaster dedication") && entry2.feat?.archetype?.includes("Loremaster");
  const text = loremaster ? prerequisiteOf(entry2)?.split(";").filter((p) => p.trim().toLowerCase() !== "enigma muse").join(";") : prerequisiteOf(entry2);
  const versatile = prereq.has.has("versatile performance") && entry2.traits?.some((t) => /^skill$/i.test(t));
  const deceptive = prereq.has.has("deceptive tactics") && DIVERSION_FEATS.has(entry2.aon?.id ?? "");
  const result = evaluatePrereqs(text, versatile || deceptive ? {
    ...prereq,
    skillRank: (s) => Math.max(
      prereq.skillRank(s),
      versatile && PERFORMANCE_FOR.has(s) ? prereq.skillRank("performance") : 0,
      deceptive && s === "deception" ? prereq.loreRank("warfare") : 0
    )
  } : prereq);
  if (isDedication(entry2) && !bypassLock) for (const dedication of taken.filter((feat) => isDedication(feat.entry) && feat.entry.id !== entry2.id && !mergedGrant(feat, taken))) {
    const rule = lockRule(dedication.entry);
    if (rule?.allows?.includes(archetypeOf(entry2))) continue;
    const counted = new Set([...archetypesOf(dedication.entry), ...rule?.counts ?? []].flatMap((name) => [...family(name)]));
    const other = new Set(taken.filter((feat) => !isDedication(feat.entry) && feat.level >= dedication.level && feat.entry.feat?.archetype?.some((name) => [...family(name)].some((n) => counted.has(n)))).map((feat) => feat.entry.id));
    const need = rule?.need ?? 2;
    if (other.size < need) {
      const missing = need - other.size;
      const text2 = tr(
        `Faltam ${missing} talento(s) de ${dedication.entry.name} antes de outra dedica\xE7\xE3o${rule?.gm ? `; ${rule.gm}` : ""}.`,
        `${missing} more ${dedication.entry.name} feat(s) are needed before another dedication${rule?.gm ? `; ${rule.gm}` : ""}.`
      );
      if (rule?.gm) {
        result.parts.push({ text: text2, result: "unknown", code: "DEDICATION_LOCK" });
        if (result.result === "ok") result.result = "unknown";
      } else {
        result.parts.push({ text: text2, result: "fail", code: "DEDICATION_LOCK" });
        result.result = "fail";
      }
    }
  }
  return result;
}
function featHistory(taken, children, state, warnings, snapshot, family = archetypeFamily(void 0)) {
  const choices = taken.filter((feat) => feat.kind !== "granted");
  const parents = new Map(children.map((child) => [child.key, child.parent]));
  const bypass = new Set(children.filter((child) => LOCK_BYPASS.has(taken.find((t) => t.slot === child.parent)?.entry.name.toLowerCase() ?? "")).map((child) => child.key));
  const disallowed = /* @__PURE__ */ new Set(["LEVEL_TOO_LOW", "WRONG_SLOT", "CLASS_DEDICATION", "SOURCE_NOT_ALLOWED", "LEGACY_NOT_ALLOWED", "RARITY_DENIED"]);
  const invalid = new Set(warnings.filter((w) => disallowed.has(w.code)).map((w) => w.ref));
  const byLevel = /* @__PURE__ */ new Map();
  for (const feat of choices) {
    const group = byLevel.get(feat.level) ?? [];
    group.push(feat);
    byLevel.set(feat.level, group);
  }
  const initial = { ...state.choices };
  for (const feat of choices) delete initial[feat.slot];
  const earlier = /* @__PURE__ */ new Map();
  let accepted = initial;
  const needsContext = (entry2) => !!prerequisiteOf(entry2)?.trim() || isDedication(entry2);
  const resolve2 = (level, previous, skipped) => {
    const pending = (byLevel.get(level) ?? []).filter((feat) => feat.slot !== skipped).sort((a, b) => Number(needsContext(a.entry)) - Number(needsContext(b.entry)));
    const ordinary = pending.filter((feat) => !isDedication(feat.entry));
    const dedications = pending.filter((feat) => isDedication(feat.entry));
    const visit = (selected, results) => {
      let current;
      const read = () => current ??= snapshot({ ...state, level, choices: selected });
      const tryChoice = (feat) => {
        const parent = parents.get(feat.slot);
        const available2 = parent === void 0 || !!selected[parent] || read().taken.some((t) => t.slot === parent);
        let result;
        if (available2) result = needsContext(feat.entry) ? acquisition(feat.entry, read(), bypass.has(feat.slot), family, feat.slot) : feat.prereq;
        else {
          const text = tr("A escolha que concede esta vaga precisa ser eleg\xEDvel.", "The choice that grants this slot must be eligible.");
          result = { result: "fail", parts: [{ text, result: "fail" }] };
        }
        results.set(feat.slot, result);
        return result.result !== "fail" && !invalid.has(feat.slot);
      };
      let changed = true;
      while (changed) {
        changed = false;
        for (const feat of ordinary) {
          if (selected[feat.slot] || !tryChoice(feat)) continue;
          selected[feat.slot] = state.choices[feat.slot];
          current = void 0;
          changed = true;
        }
      }
      const available = dedications.filter((feat) => !selected[feat.slot] && tryChoice(feat));
      let best = { selected, results, read, count: pending.filter((feat) => selected[feat.slot]).length };
      for (const feat of available) {
        const branch = visit({ ...selected, [feat.slot]: state.choices[feat.slot] }, new Map(results));
        if (branch.count > best.count) best = branch;
        if (best.count === pending.length) break;
      }
      return best;
    };
    return visit({ ...previous }, /* @__PURE__ */ new Map());
  };
  const warnPrereq = (feat) => {
    for (const part of feat.prereq.parts) {
      if (part.result === "fail") warnings.push({
        code: part.code ?? "PREREQ_FAIL",
        level: "warn",
        ref: feat.slot,
        message: `${feat.entry.name}: ${part.reason ?? part.text}`
      });
      else if (part.result === "unknown") warnings.push({ code: part.code ?? "PREREQ_UNKNOWN", level: "info", ref: feat.slot, message: part.code ? `${feat.entry.name}: ${part.text}` : tr(`${feat.entry.name}: confira o pr\xE9-requisito "${part.text}".`, `${feat.entry.name}: check the prerequisite "${part.text}".`) });
    }
  };
  const daily = [];
  for (const [level, group] of [...byLevel].sort(([a], [b]) => a - b)) {
    earlier.set(level, accepted);
    const next = resolve2(level, accepted);
    accepted = next.selected;
    for (const feat of group) {
      const result = next.results.get(feat.slot);
      if (result) feat.prereq = result;
      if (isDailySlot(feat.slot) && feat.prereq.result === "fail") {
        daily.push(feat);
        continue;
      }
      warnPrereq(feat);
    }
  }
  for (const feat of daily) {
    const today = acquisition(feat.entry, snapshot({ ...state, choices: accepted }), bypass.has(feat.slot), family, feat.slot);
    if (today.result !== "fail") {
      feat.prereq = today;
      if (!invalid.has(feat.slot)) accepted = { ...accepted, [feat.slot]: state.choices[feat.slot] };
    }
    warnPrereq(feat);
  }
  const picker = /* @__PURE__ */ new Map();
  return (slot, level, entry2) => {
    const saved = byLevel.get(level)?.find((feat) => feat.slot === slot && feat.entry.id === entry2.id);
    if (saved) return saved.prereq;
    if (!needsContext(entry2)) return { result: "ok", parts: [] };
    const at = picker.get(level) ?? /* @__PURE__ */ new Map();
    if (!picker.has(level)) picker.set(level, at);
    let context = at.get(slot);
    if (!context) {
      const next = [...earlier].find(([chosenAt]) => chosenAt >= level)?.[1] ?? accepted;
      context = resolve2(level, next, slot).read();
      at.set(slot, context);
    }
    const result = acquisition(entry2, context, bypass.has(slot), family, slot);
    if (result.result !== "fail" || !isDailySlot(slot)) return result;
    const key = `${slot}@today`;
    let today = at.get(key);
    if (!today) {
      const others = { ...accepted };
      delete others[slot];
      today = snapshot({ ...state, choices: others });
      at.set(key, today);
    }
    return acquisition(entry2, today, bypass.has(slot), family, slot);
  };
}
var PATH_CHOICE_GRANTS = {
  "canny acumen": { flag: "cannyAcumen", ranks: [[1, 2], [17, 3]] }
};
var RANK_GRANTS = {
  // Animal Skin (Player Core 2 pg. 78): "Your proficiency in unarmored defense increases to expert".
  "feat-5824": ["defense:unarmored", 2],
  // Juggernaut's Fortitude (Player Core 2 pg. 176): "Your proficiency rank in Fortitude saves increases to master".
  "feat-6195": ["fortitude", 3],
  // Eagle Eye (Guns & Gears Remastered pg. 127): "You become a master in Perception".
  "feat-3220": ["perception", 3],
  // Resolute (Dark Archive Remastered pg. 49): "Your proficiency rank in Will saves increases to master".
  "feat-8403": ["will", 3],
  // Ironclad Fortitude (Battlecry! pg. 53): "Your proficiency rank in Fortitude saves increases to master".
  "feat-7898": ["fortitude", 3]
};

// src/modules/character-builder/engine/background.ts
var keyOf = (background, flag) => `awarded:${background.aon.id}/choice:${flag}`;
var skillIn = (value) => {
  const o = value ?? {};
  return o.skill ?? o.slug;
};
function optionalSkills(entry2) {
  const flags = (entry2.rules ?? []).flatMap((r) => r.key === "ActiveEffectLike" && typeof r.path === "string" && r.path.startsWith("system.skills.") ? FLAG.exec(r.path)?.[1] ?? [] : []);
  return new Set((entry2.rules ?? []).flatMap((r) => r.key === "ChoiceSet" && flags.includes(String(r.flag)) && Array.isArray(r.choices) ? r.choices.map((c) => typeof c.value === "string" ? c.value : skillIn(c.value) ?? "") : []));
}
function completeBackground(entry2) {
  if (!entry2) return entry2;
  const extra = EXTRA[entry2.aon.id] ?? (SIGNS[entry2.aon.id] ? { skills: ["Astrology Lore"] } : {});
  const optional = optionalSkills(entry2);
  const skills = extra.skills ?? entry2.background?.skills?.filter((s) => !optional.has(s.toLowerCase()));
  return {
    ...entry2,
    rules: [...entry2.rules ?? [], ...extra.rules ?? []],
    ...extra.clear ? { unsupported: (entry2.unsupported ?? []).filter((u) => !/lore/i.test(u)) } : {},
    background: { ...entry2.background, ...skills ? { skills } : {}, ...extra.feats ? { feats: extra.feats } : {} }
  };
}
var LOW_LIGHT = "self:low-light-vision:from-ancestry";
function backgroundGrants(background, choices, lowLightVision) {
  const answers = /* @__PURE__ */ new Map();
  const picked = /* @__PURE__ */ new Map();
  const facts2 = /* @__PURE__ */ new Map();
  const fixedFeats = background.background?.feats ?? [];
  const own = new Set((background.background?.skills ?? []).map((s) => s.toLowerCase()));
  const out = [];
  const actions = [];
  const languages = [];
  let languageSlots = EXTRA[background.aon.id]?.languages ?? 0;
  const warnings = [];
  const note = (message) => warnings.push({ code: "BACKGROUND_NOTE", level: "info", ref: "background", message: `${background.name}: ${message}` });
  const chosenAt = (flag) => {
    const raw = choices[keyOf(background, flag)];
    return raw && ("value" in raw ? raw.value : "id" in raw ? raw.id : void 0);
  };
  const holds2 = (predicate) => !predicate || Array.isArray(predicate) && predicate.every((term2) => {
    if (term2 === LOW_LIGHT) return lowLightVision;
    if (typeof term2 !== "string") return false;
    const at = term2.lastIndexOf(":");
    return at > 0 && facts2.get(term2.slice(0, at)) === term2.slice(at + 1);
  });
  const fill = (text) => {
    const m = FLAG.exec(text);
    if (!m) return text;
    const p = [...picked].find(([flag]) => flag.toLowerCase() === m[1].toLowerCase())?.[1];
    const value = p && (m[2] === "feat" ? p.feat : m[2] === "skill" || text.startsWith("system.") ? p.skill ?? p.value : p.feat ?? p.value);
    return value === void 0 ? void 0 : text.replace(m[0], value);
  };
  const skillFlag = backgroundSkillOptions(background) ? "skill" : void 0;
  const sign = SIGNS[background.aon.id];
  const source = sign ? [{ key: "ChoiceSet", flag: "sign", choices: Object.entries(sign.signs).map(([name, [attr]]) => ({ value: slugOf3(name), label: `${name} (${attr.toUpperCase()})` })) }] : background.rules ?? [];
  for (const rule of source) {
    const option = typeof rule.rollOption === "string" ? rule.rollOption : void 0;
    if (rule.key === "ChoiceSet") {
      const flag = typeof rule.flag === "string" ? rule.flag : "option";
      const spec = rule.choices;
      if (option === "background-variant" || flag === "variant" || spec && !Array.isArray(spec) && spec.itemType === "weapon") continue;
      if (flag === skillFlag) {
        const raw = choices["background-skill"];
        const ref = raw && "skills" in raw ? raw.skills[0]?.replace(/^skill:/, "") : void 0;
        if (ref) picked.set(flag, { value: ref });
        if (option) facts2.set(option, ref);
        continue;
      }
      if (!holds2(rule.predicate)) continue;
      if (!Array.isArray(spec)) {
        out.push({ ...rule, predicate: void 0 });
        continue;
      }
      const taken = [...picked].filter(([f]) => /^lore\d$/.test(f) && /^lore\d$/.test(flag)).map(([, p]) => p.value);
      const options = spec.flatMap((c) => {
        if (typeof c.value === "string") {
          const feat = c.value.startsWith(featUuid("")) ? c.value : void 0;
          const name2 = feat?.slice(featUuid("").length);
          return taken.includes(c.value) ? [] : [{ value: name2 ? slugOf3(name2) : c.value, label: name2 ?? c.label ?? c.value, feat }];
        }
        const o = c.value ?? {};
        const skill = skillIn(c.value);
        if (!skill) return [];
        const name = o.feat?.slice(featUuid("").length);
        return [{ value: skill, label: `${loreLabel(skill)}${name ? ` (${name})` : ""}`, feat: o.feat, skill }];
      });
      out.push({ key: "ChoiceSet", flag, choices: options.map(({ value, label }) => ({ value, label })) });
      const now = options.find((o) => o.value === chosenAt(flag));
      if (now) picked.set(flag, now);
      if (option) facts2.set(option, now?.value);
    } else if (rule.key === "GrantItem" && typeof rule.uuid === "string") {
      if (!holds2(rule.predicate)) continue;
      const uuid = fill(rule.uuid);
      const [, pack, name] = /^Compendium\.pf2e\.([a-z0-9-]+)\.Item\.(.+)$/.exec(uuid ?? "") ?? [];
      if (pack === "actionspf2e") actions.push(name);
      if (pack !== "feats-srd") continue;
      const pre = Object.fromEntries(Object.entries(rule.preselectChoices ?? {}).flatMap(([flag, raw]) => {
        const v = fill(String(raw));
        return [[flag, v ?? ""]];
      }));
      if (fixedFeats.some((f) => f.toLowerCase() === name.toLowerCase())) {
        if (Object.keys(pre).length) answers.set(name.toLowerCase(), pre);
      } else out.push({ key: "GrantItem", uuid, ...rule.uuid === uuid && rule.grantId ? { grantId: rule.grantId } : {}, ...Object.keys(pre).length ? { preselectChoices: pre } : {} });
    } else if (rule.key === "ActiveEffectLike" && typeof rule.path === "string" && rule.value === 1 && rule.path.startsWith("system.skills.")) {
      if (skillFlag && /rulesSelections\.skill\}/.test(rule.path)) continue;
      const path = holds2(rule.predicate) ? fill(rule.path) : void 0;
      const skill = path && /^system\.skills\.([a-z-]+)\.rank$/.exec(path)?.[1];
      if (skill && !own.has(skill) && !own.has(skill.replace(/-/g, " "))) out.push({ key: "ActiveEffectLike", mode: "upgrade", path, value: 1 });
    } else if (rule.key === "ActiveEffectLike" && rule.path === "system.build.languages.granted") {
      const slug = rule.value?.slug;
      if (slug) languages.push(loreLabel(slug));
    } else if (rule.key === "ActiveEffectLike" && rule.path === "system.build.languages.max" && typeof rule.value === "number") {
      languageSlots += rule.value;
    } else if (rule.key === "Sense" || rule.key === "Resistance") {
      const type = typeof rule.type === "string" ? fill(rule.type) : void 0;
      if (holds2(rule.predicate) && (rule.key === "Sense" || type)) out.push({ ...rule, ...type ? { type } : {}, predicate: void 0 });
    }
  }
  const loreBy = EXTRA[background.aon.id]?.loreBy;
  const paired = loreBy && [...picked.values()].map((p) => loreBy[p.value]).find(Boolean);
  if (paired) out.push({ key: "ActiveEffectLike", mode: "upgrade", path: `system.skills.${paired}-lore.rank`, value: 1 });
  let innate = EXTRA[background.aon.id]?.innate;
  const plane = background.aon.id === "background-384" ? picked.get("plane")?.value : void 0;
  if (plane) {
    out.push({ key: "ActiveEffectLike", mode: "upgrade", path: `system.skills.plane-of-${plane}-lore.rank`, value: 1 });
    innate = [{ uses: 0, cantrip: true, tradition: "primal", spells: [PLANE_CANTRIPS[plane]] }];
  }
  if (background.aon.id === "background-66") answers.set("terrain stalker", { terrainStalker: "underbrush" });
  const chosenSign = sign && Object.entries(sign.signs).find(([name]) => slugOf3(name) === picked.get("sign")?.value);
  if (chosenSign) {
    const [name, [attr, spell2, uses, weekly]] = chosenSign;
    innate = [{ uses, ...uses ? {} : { cantrip: true }, tradition: sign.tradition, spells: [spell2] }];
    note(tr(
      `um dos dois boosts do background tem de ser em ${attr.toUpperCase()}, o atributo de ${name}${weekly ? "; a magia \xE9 uma vez por semana, e n\xE3o por dia" : ""}.`,
      `one of the two background boosts must go to ${attr.toUpperCase()}, the attribute of ${name}${weekly ? "; the spell is once per week, not per day" : ""}.`
    ));
  }
  if (actions.length) note(tr(
    `d\xE1 a a\xE7\xE3o ${actions.join(", ")}; leia-a na descri\xE7\xE3o do background, porque ela n\xE3o entra na lista de talentos.`,
    `grants the ${actions.join(", ")} action; read it in the background's description, as it isn't in the feat list.`
  ));
  const extraNote = EXTRA[background.aon.id]?.note;
  if (extraNote) note(extraNote);
  const given2 = (background.rules ?? []).some((r) => r.key === "GrantItem" && !/campaign-effects/.test(String(r.uuid)) || r.key === "MartialProficiency" || r.key === "ChoiceSet" && r.flag !== skillFlag);
  if (!given2 && !fixedFeats.length && !extraNote && !innate && !sign && !background.homebrew && background.aon.id !== "background-590") {
    note(tr(
      "n\xE3o d\xE1 talento de per\xEDcia; leia na descri\xE7\xE3o o que ele d\xE1 al\xE9m de boosts e per\xEDcias, porque o Criador n\xE3o o calcula.",
      "gives no skill feat; read in the description what it gives besides boosts and skills, as the Builder doesn't compute it."
    ));
  }
  return { ...out.length || innate ? { entry: { ...background, rules: out, unsupported: void 0, innate } } : {}, answers, warnings, languages, languageSlots };
}

// src/modules/character-builder/engine/ancestryAccess.ts
var VERSATILE_PARENT = { aiuvarin: "Elf", dromaar: "Orc", "half-elf": "Elf", "half-orc": "Orc" };
var versatileParent = (heritage) => heritage ? VERSATILE_PARENT[heritage.toLowerCase()] : void 0;
function adoptedAncestries(state, ancestry) {
  return Object.entries(state.choices).flatMap(([key, v]) => /\/choice:ancestry$/.test(key) && v && "id" in v ? [ancestry(v.id)?.name] : []).filter((n) => !!n);
}

// src/modules/character-builder/engine/armorDefense.ts
var GUARDIANS_ARMOR = "class-feature-1115";
var UNYIELDING_FORCE = "feat-7885";
var GUARDIAN_MASTERY = "class-feature-1136";
var MIGHTY_BULWARK = ["feat-6413", "feat-2066"];
var SPECIALIZATION = ["class-feature-704", "class-feature-882", "class-feature-1102", "feat-6411", "feat-2064", "feat-4179"];
var HELLKNIGHT = "feat-8818";
var HELLKNIGHT_ARMOR = /^hellknight (breastplate|half plate|plate)$/i;
var SLAIN = "feat-9555";
var GROUP_EFFECTS = {
  chain: ["critical hits", 4, 6],
  composite: ["piercing", 1, 2],
  leather: ["bludgeoning", 1, 2],
  plate: ["slashing", 1, 2],
  skeletal: ["precision", 3, 5],
  wood: ["", 3, 5]
};
var sturdy = (armor) => armor.category === "medium" || armor.category === "heavy";
function armorResistances(armor, { level, owned, rank }) {
  const resistances = [];
  const notes = [];
  if (!sturdy(armor)) return { resistances, notes };
  if (owned.has(GUARDIANS_ARMOR)) resistances.push(`physical ${(owned.has(UNYIELDING_FORCE) ? 6 : 1) + Math.floor(level / 2)}`);
  const group = (armor.group ?? "").toLowerCase();
  const effect = GROUP_EFFECTS[group];
  const hellknight = owned.has(HELLKNIGHT) && HELLKNIGHT_ARMOR.test(armor.base);
  const specialized = hellknight || rank(armor.category) > 0 && SPECIALIZATION.some((id) => owned.has(id)) || owned.has(SLAIN) && armor.category === "medium" && ["leather", "skeletal", "wood"].includes(group);
  if (!effect || !specialized) return { resistances, notes };
  const value = effect[armor.category === "heavy" ? 2 : 1] + armor.potency + (hellknight ? 1 : 0);
  if (effect[0]) resistances.push(`${effect[0]} ${value}`);
  else notes.push(tr(
    `Especializa\xE7\xE3o da armadura de madeira: quem acertar um cr\xEDtico corpo a corpo adjacente a voc\xEA, ou com ataque desarmado, sofre ${value} de dano perfurante (Treasure Vault pg. 9).`,
    `Wood armor specialization: a foe that critically hits you in melee while adjacent, or with an unarmed attack, takes ${value} piercing damage (Treasure Vault pg. 9).`
  ));
  return { resistances, notes };
}
var mightyBulwark = (armor, owned, dex) => armor?.bulwark && MIGHTY_BULWARK.some((id) => owned.has(id)) ? Math.max(0, 4 - dex) : 0;
function damagingReflexNote(armor, owned, reflex) {
  if (!armor || armor.category === "unarmored") return null;
  if (owned.has(GUARDIAN_MASTERY)) {
    const bonus = armor.itemBonus + (armor.bulwark ? 1 : 0);
    return tr(
      `Guardian Mastery: contra efeito que causa dano, voc\xEA pode usar +${bonus} da armadura no lugar da DES, e os Reflexos ficam em +${reflex.without + bonus}; o sucesso vira sucesso cr\xEDtico (Battlecry! pg. 37).`,
      `Guardian Mastery: against a damaging effect, you can use your armor's +${bonus} instead of DEX, for a Reflex save of +${reflex.without + bonus}; a success becomes a critical success (Battlecry! pg. 37).`
    );
  }
  return armor.bulwark && reflex.without + 3 > reflex.total ? tr(
    `Bulwark: contra efeito que causa dano, os Reflexos ficam em +${reflex.without + 3} (+3 no lugar da DES, Player Core pg. 271).`,
    `Bulwark: against a damaging effect, your Reflex save is +${reflex.without + 3} (+3 instead of DEX, Player Core pg. 271).`
  ) : null;
}
function strongest(resistances) {
  const best = /* @__PURE__ */ new Map();
  for (const text of resistances) {
    const m = /^(.+) (\d+)$/.exec(text);
    best.set(m?.[1] ?? text, Math.max(best.get(m?.[1] ?? text) ?? 0, Number(m?.[2] ?? 0)));
  }
  return [...best].map(([type, value]) => value ? `${type} ${value}` : type);
}

// src/modules/character-builder/engine/custom.ts
function customLabel(id) {
  if (!id.startsWith("custom:")) return void 0;
  return id.slice(7).split("-").filter(Boolean).map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(" ") || void 0;
}
var base = (id, name, type) => ({ id, name, type, source: { id: "mesa" }, aon: { id }, remaster: true, traits: [] });
function slotTraits(key, ancestryTraits, className) {
  const m = /^([a-z]+)-feat-(\d+)$/.exec(key);
  if (!m) return { traits: [] };
  const level = Number(m[2]);
  const traits = {
    ancestry: ancestryTraits.slice(0, 1),
    paragon: ancestryTraits.slice(0, 1),
    class: className ? [className] : [],
    skill: ["General", "Skill"],
    general: ["General"],
    archetype: ["Archetype"],
    mythic: ["Mythic"],
    flexibility: className ? [className] : []
  }[m[1]] ?? [];
  return { traits, level };
}
var PATHBUILDER_NAMES = {
  // O Pathbuilder corta o prefixo regional do nome (Character Guide pp. 14 e 16; Pathfinder Society Guide).
  aeromancer: "Shory Aeromancer",
  astrology: "Saoc Astrology",
  flip: "Farabellus Flip",
  "cognitive crossover": "Kreighton's Cognitive Crossover"
};
function relinkCustomFeats(state, rules) {
  let choices;
  for (const [key, choice] of Object.entries(state.choices)) {
    if (!("id" in choice) || !choice.id.startsWith("custom:") || !choice.name || !/-feat-\d+$/.test(key)) continue;
    const name = choice.name.toLowerCase();
    const className = rules.get(state.class.id)?.name?.toLowerCase();
    const hits = [...new Set([name, PATHBUILDER_NAMES[name]?.toLowerCase(), className ? `${name} (${className})` : void 0].filter(Boolean))].flatMap((n) => rules.named(n).filter((e) => e.type === "feat" && !e.superseded));
    const ids = [...new Set(hits.map((e) => e.id))];
    if (ids.length !== 1) continue;
    choices ??= { ...state.choices };
    choices[key] = { id: ids[0] };
  }
  return choices ? { ...state, choices } : state;
}
function relinkCustomItems(state, rules) {
  let changed = false;
  const inventory = state.inventory.map((inv) => {
    if (!inv.item.startsWith("custom:") || !inv.customName || inv.custom || inv.relic) return inv;
    const hits = new Set(rules.named(inv.customName.trim()).filter((e) => e.item && !e.superseded).map((e) => e.id));
    if (hits.size !== 1) return inv;
    changed = true;
    return { ...inv, item: [...hits][0], customName: void 0 };
  });
  return changed ? { ...state, inventory } : state;
}
function customEntries(state, rules) {
  const out = [];
  const o = state.origin;
  const c = o.custom;
  if (c?.ancestry && o.ancestry?.startsWith("custom:")) {
    const chosen = state.choices["boosts-ancestry"];
    const free = chosen && "boosts" in chosen ? chosen.boosts.length : 2;
    out.push({
      ...base(o.ancestry, c.ancestry.name, "ancestry"),
      traits: [c.ancestry.name],
      ancestry: { hp: c.ancestry.hp, size: c.ancestry.size, speed: c.ancestry.speed, boosts: Array.from({ length: free }, () => "free"), flaws: [] }
    });
  }
  const ancestryName = c?.ancestry?.name ?? rules.get(o.ancestry)?.name;
  if (c?.heritage && o.heritage?.startsWith("custom:")) out.push({ ...base(o.heritage, c.heritage.name, "heritage"), heritage: { ancestry: ancestryName } });
  if (c?.background && o.background?.startsWith("custom:")) out.push({ ...base(o.background, c.background.name, "background"), background: { boosts: [], skills: [] } });
  const ancestryTraits = ancestryName ? [ancestryName] : [];
  const className = rules.get(state.class.id)?.name;
  for (const [key, choice] of Object.entries(state.choices)) {
    if (!("id" in choice) || !choice.id.startsWith("custom:") || !choice.name) continue;
    const { traits, level } = slotTraits(key, ancestryTraits, className);
    out.push({ ...base(choice.id, choice.name, "feat"), level, traits, unsupported: ["efeitos do talento caseiro"] });
  }
  const seen = new Set(out.map((e) => e.id));
  const spell2 = (id, rank) => {
    if (!id.startsWith("custom:") || seen.has(id) || rules.get(id)) return;
    seen.add(id);
    const name = id.slice(7).split("-").map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(" ");
    out.push({ ...base(id, name, "spell"), level: rank, spell: { rank, cantrip: rank === 0, traditions: ["arcane", "divine", "occult", "primal"] }, unsupported: ["magia caseira"] });
  };
  for (const caster of Object.values(state.spellcasting)) {
    for (const byRank of [caster.repertoire, caster.prepared]) for (const [r, ids] of Object.entries(byRank ?? {})) for (const id of ids) spell2(id, Number(r) || 0);
    for (const id of [...caster.spellbook ?? [], ...caster.signature ?? []]) spell2(id, 1);
  }
  return out;
}
function withCustom(rules, state) {
  const extra = customEntries(state, rules);
  if (!extra.length) return rules;
  const byId2 = new Map(extra.map((e) => [e.id, e]));
  return {
    get: (id) => id ? byId2.get(id) ?? rules.get(id) : void 0,
    byName: (name, type) => rules.byName(name, type) ?? extra.find((e) => e.name.toLowerCase() === name.toLowerCase() && (!type || e.type === type)),
    named: (name) => {
      const a = rules.named(name);
      return a.length ? a : extra.filter((e) => e.name.toLowerCase() === name.toLowerCase());
    },
    languages: rules.languages
  };
}

// src/modules/character-builder/engine/focusGrants.gen.ts
var FOCUS_GRANTS = {
  "apparition-3": {
    "initial": [
      "spell:spell-2137"
    ]
  },
  "apparition-4": {
    "initial": [
      "spell:spell-2166"
    ]
  },
  "apparition-5": {
    "initial": [
      "spell:spell-2138"
    ]
  },
  "apparition-6": {
    "initial": [
      "spell:spell-2139"
    ]
  },
  "apparition-7": {
    "initial": [
      "spell:spell-2140"
    ]
  },
  "apparition-8": {
    "initial": [
      "spell:spell-2141"
    ]
  },
  "apparition-9": {
    "initial": [
      "spell:spell-2142"
    ]
  },
  "apparition-10": {
    "initial": [
      "spell:spell-2143"
    ]
  },
  "apparition-11": {
    "initial": [
      "spell:spell-2144"
    ]
  },
  "apparition-12": {
    "initial": [
      "spell:spell-2145"
    ]
  },
  "apparition-13": {
    "initial": [
      "spell:spell-2146"
    ]
  },
  "apparition-14": {
    "initial": [
      "spell:spell-2522"
    ]
  },
  "apparition-15": {
    "initial": [
      "spell:spell-2521"
    ]
  },
  "apparition-16": {
    "initial": [
      "spell:spell-2620"
    ]
  },
  "arcane-school-1": {
    "initial": [
      "spell:spell-1894"
    ]
  },
  "arcane-school-2": {
    "initial": [
      "spell:spell-1898"
    ]
  },
  "arcane-school-3": {
    "initial": [
      "spell:spell-525"
    ]
  },
  "arcane-school-4": {
    "initial": [
      "spell:spell-1902"
    ]
  },
  "arcane-school-5": {
    "initial": [
      "spell:spell-1896"
    ]
  },
  "arcane-school-6": {
    "initial": [
      "spell:spell-537"
    ]
  },
  "arcane-school-7": {
    "initial": [
      "spell:spell-1904"
    ]
  },
  "arcane-school-8": {
    "initial": [
      "spell:spell-533"
    ]
  },
  "arcane-school-16": {
    "initial": [
      "spell:spell-1894"
    ],
    "advanced": [
      "spell:spell-1895"
    ]
  },
  "arcane-school-17": {
    "initial": [
      "spell:spell-1898"
    ],
    "advanced": [
      "spell:spell-1899"
    ]
  },
  "arcane-school-18": {
    "initial": [
      "spell:spell-1900"
    ],
    "advanced": [
      "spell:spell-1901"
    ]
  },
  "arcane-school-19": {
    "initial": [
      "spell:spell-1902"
    ],
    "advanced": [
      "spell:spell-1903"
    ]
  },
  "arcane-school-20": {
    "initial": [
      "spell:spell-1904"
    ],
    "advanced": [
      "spell:spell-1905"
    ]
  },
  "arcane-school-21": {
    "initial": [
      "spell:spell-1906"
    ],
    "advanced": [
      "spell:spell-1907"
    ]
  },
  "arcane-school-22": {
    "initial": [
      "spell:spell-1896"
    ],
    "advanced": [
      "spell:spell-1897"
    ]
  },
  "arcane-school-23": {
    "initial": [
      "spell:spell-2130"
    ],
    "advanced": [
      "spell:spell-2131"
    ]
  },
  "arcane-school-24": {
    "initial": [
      "spell:spell-2303"
    ],
    "advanced": [
      "spell:spell-2304"
    ]
  },
  "arcane-school-25": {
    "initial": [
      "spell:spell-2325"
    ]
  },
  "arcane-school-26": {
    "initial": [
      "spell:spell-2292"
    ],
    "advanced": [
      "spell:spell-2293"
    ]
  },
  "arcane-school-27": {
    "initial": [
      "spell:spell-2465"
    ],
    "advanced": [
      "spell:spell-2466"
    ]
  },
  "arcane-school-28": {
    "initial": [
      "spell:spell-2479"
    ],
    "advanced": [
      "spell:spell-2480"
    ]
  },
  "arcane-school-29": {
    "initial": [
      "spell:spell-2488"
    ],
    "advanced": [
      "spell:spell-2487"
    ]
  },
  "arcane-school-31": {
    "initial": [
      "spell:spell-2920"
    ],
    "advanced": [
      "spell:spell-2921"
    ]
  },
  "arcane-school-32": {
    "initial": [
      "spell:spell-2922"
    ],
    "advanced": [
      "spell:spell-2923"
    ]
  },
  "arcane-school-33": {
    "initial": [
      "spell:spell-2924"
    ],
    "advanced": [
      "spell:spell-2925"
    ]
  },
  "arcane-school-34": {
    "initial": [
      "spell:spell-2926"
    ],
    "advanced": [
      "spell:spell-2927"
    ]
  },
  "arcane-school-35": {
    "initial": [
      "spell:spell-2938"
    ],
    "advanced": [
      "spell:spell-2939"
    ]
  },
  "arcane-school-36": {
    "initial": [
      "spell:spell-2950"
    ],
    "advanced": [
      "spell:spell-2951"
    ]
  },
  "bloodline-11": {
    "initial": [
      "spell:spell-783"
    ],
    "advanced": [
      "spell:spell-784"
    ],
    "greater": [
      "spell:spell-790"
    ]
  },
  "bloodline-12": {
    "initial": [
      "spell:spell-785"
    ],
    "advanced": [
      "spell:spell-779"
    ],
    "greater": [
      "spell:spell-782"
    ]
  },
  "bloodline-13": {
    "initial": [
      "spell:spell-786"
    ],
    "advanced": [
      "spell:spell-788"
    ],
    "greater": [
      "spell:spell-787"
    ]
  },
  "bloodline-14": {
    "initial": [
      "spell:spell-781"
    ],
    "advanced": [
      "spell:spell-789"
    ],
    "greater": [
      "spell:spell-780"
    ]
  },
  "bloodline-15": {
    "initial": [
      "spell:spell-850"
    ],
    "advanced": [
      "spell:spell-851"
    ],
    "greater": [
      "spell:spell-852"
    ]
  },
  "bloodline-17": {
    "initial": [
      "spell:spell-500"
    ],
    "advanced": [
      "spell:spell-2103"
    ],
    "greater": [
      "spell:spell-2104"
    ]
  },
  "bloodline-18": {
    "initial": [
      "spell:spell-1297"
    ],
    "advanced": [
      "spell:spell-1298"
    ],
    "greater": [
      "spell:spell-1299"
    ]
  },
  "bloodline-19": {
    "initial": [
      "spell:spell-2090"
    ],
    "advanced": [
      "spell:spell-2091"
    ],
    "greater": [
      "spell:spell-2092"
    ]
  },
  "bloodline-20": {
    "initial": [
      "spell:spell-2093"
    ],
    "advanced": [
      "spell:spell-2094"
    ],
    "greater": [
      "spell:spell-2095"
    ]
  },
  "bloodline-21": {
    "initial": [
      "spell:spell-2096"
    ],
    "advanced": [
      "spell:spell-2097"
    ],
    "greater": [
      "spell:spell-2098"
    ]
  },
  "bloodline-22": {
    "initial": [
      "spell:spell-2099"
    ],
    "advanced": [
      "spell:spell-2100"
    ],
    "greater": [
      "spell:spell-2101"
    ]
  },
  "bloodline-23": {
    "initial": [
      "spell:spell-2102"
    ],
    "advanced": [
      "spell:spell-2103"
    ],
    "greater": [
      "spell:spell-2104"
    ]
  },
  "bloodline-24": {
    "initial": [
      "spell:spell-2105"
    ],
    "advanced": [
      "spell:spell-2106"
    ],
    "greater": [
      "spell:spell-2107"
    ]
  },
  "bloodline-25": {
    "initial": [
      "spell:spell-2108"
    ],
    "advanced": [
      "spell:spell-2109"
    ],
    "greater": [
      "spell:spell-2110"
    ]
  },
  "bloodline-26": {
    "initial": [
      "spell:spell-2111"
    ],
    "advanced": [
      "spell:spell-2112"
    ],
    "greater": [
      "spell:spell-2113"
    ]
  },
  "bloodline-27": {
    "initial": [
      "spell:spell-2114"
    ],
    "advanced": [
      "spell:spell-2115"
    ],
    "greater": [
      "spell:spell-2116"
    ]
  },
  "bloodline-28": {
    "initial": [
      "spell:spell-2117"
    ],
    "advanced": [
      "spell:spell-2118"
    ],
    "greater": [
      "spell:spell-2119"
    ]
  },
  "bloodline-29": {
    "initial": [
      "spell:spell-2490"
    ],
    "advanced": [
      "spell:spell-2491"
    ],
    "greater": [
      "spell:spell-2492"
    ]
  },
  "class-feature-626": {
    "initial": [
      "spell:spell-1762",
      "spell:spell-1763"
    ]
  },
  "class-feature-773": {
    "choice": [
      "spell:spell-1882",
      "spell:spell-1884"
    ]
  },
  "class-feature-873": {
    "choice": [
      "spell:spell-2049",
      "spell:spell-2047",
      "spell:spell-2048"
    ]
  },
  "class-feature-896": {
    "initial": [
      "spell:spell-2051"
    ]
  },
  "class-feature-1286": {
    "initial": [
      "spell:spell-2903",
      "spell:spell-2895",
      "spell:spell-2911"
    ]
  },
  "class-feature-1340": {
    "initial": [
      "spell:spell-2915",
      "spell:spell-2913"
    ]
  },
  "conscious-mind-7": {
    "initial": [
      "spell:spell-2547",
      "spell:spell-2548",
      "spell:spell-2549"
    ],
    "atLevel": {
      "spell:spell-2548": 6,
      "spell:spell-2549": 10
    }
  },
  "conscious-mind-8": {
    "initial": [
      "spell:spell-2550",
      "spell:spell-2551",
      "spell:spell-2552"
    ],
    "atLevel": {
      "spell:spell-2551": 6,
      "spell:spell-2552": 10
    }
  },
  "conscious-mind-9": {
    "initial": [
      "spell:spell-2553",
      "spell:spell-2554",
      "spell:spell-2555"
    ],
    "atLevel": {
      "spell:spell-2554": 6,
      "spell:spell-2555": 10
    }
  },
  "conscious-mind-10": {
    "initial": [
      "spell:spell-2556",
      "spell:spell-2557",
      "spell:spell-2558"
    ],
    "atLevel": {
      "spell:spell-2557": 6,
      "spell:spell-2558": 10
    }
  },
  "conscious-mind-11": {
    "initial": [
      "spell:spell-2559",
      "spell:spell-2560",
      "spell:spell-2561"
    ],
    "atLevel": {
      "spell:spell-2560": 6,
      "spell:spell-2561": 10
    }
  },
  "conscious-mind-12": {
    "initial": [
      "spell:spell-2562",
      "spell:spell-2563",
      "spell:spell-2564"
    ],
    "atLevel": {
      "spell:spell-2563": 6,
      "spell:spell-2564": 10
    }
  },
  "domain-39": {
    "initial": [
      "spell:spell-559"
    ],
    "advanced": [
      "spell:spell-560"
    ]
  },
  "domain-64": {
    "initial": [
      "spell:spell-1782",
      "spell:spell-2587"
    ],
    "advanced": [
      "spell:spell-1783"
    ]
  },
  "domain-65": {
    "initial": [
      "spell:spell-1780"
    ],
    "advanced": [
      "spell:spell-1781",
      "spell:spell-2595"
    ]
  },
  "domain-66": {
    "initial": [
      "spell:spell-1784"
    ],
    "advanced": [
      "spell:spell-1785"
    ]
  },
  "domain-67": {
    "initial": [
      "spell:spell-1786"
    ],
    "advanced": [
      "spell:spell-1787",
      "spell:spell-2591"
    ]
  },
  "domain-68": {
    "initial": [
      "spell:spell-1788"
    ],
    "advanced": [
      "spell:spell-1789"
    ]
  },
  "domain-69": {
    "initial": [
      "spell:spell-1790"
    ],
    "advanced": [
      "spell:spell-1791",
      "spell:spell-2588"
    ]
  },
  "domain-70": {
    "initial": [
      "spell:spell-1792"
    ],
    "advanced": [
      "spell:spell-1793",
      "spell:spell-2585"
    ]
  },
  "domain-71": {
    "initial": [
      "spell:spell-1794"
    ],
    "advanced": [
      "spell:spell-1795"
    ]
  },
  "domain-72": {
    "initial": [
      "spell:spell-1796"
    ],
    "advanced": [
      "spell:spell-1797"
    ]
  },
  "domain-73": {
    "initial": [
      "spell:spell-1798"
    ],
    "advanced": [
      "spell:spell-1799"
    ]
  },
  "domain-74": {
    "initial": [
      "spell:spell-1800"
    ],
    "advanced": [
      "spell:spell-1801"
    ]
  },
  "domain-75": {
    "initial": [
      "spell:spell-1802",
      "spell:spell-2592"
    ],
    "advanced": [
      "spell:spell-1803"
    ]
  },
  "domain-76": {
    "initial": [
      "spell:spell-1804",
      "spell:spell-2584"
    ],
    "advanced": [
      "spell:spell-1805"
    ]
  },
  "domain-77": {
    "initial": [
      "spell:spell-1806"
    ],
    "advanced": [
      "spell:spell-1807"
    ]
  },
  "domain-78": {
    "initial": [
      "spell:spell-1808"
    ],
    "advanced": [
      "spell:spell-1809"
    ]
  },
  "domain-79": {
    "initial": [
      "spell:spell-1810",
      "spell:spell-2586"
    ],
    "advanced": [
      "spell:spell-1811"
    ]
  },
  "domain-80": {
    "initial": [
      "spell:spell-1812"
    ],
    "advanced": [
      "spell:spell-1813",
      "spell:spell-2596"
    ]
  },
  "domain-81": {
    "initial": [
      "spell:spell-1814"
    ],
    "advanced": [
      "spell:spell-1815"
    ]
  },
  "domain-82": {
    "initial": [
      "spell:spell-1816"
    ],
    "advanced": [
      "spell:spell-1817"
    ]
  },
  "domain-83": {
    "initial": [
      "spell:spell-1818",
      "spell:spell-2593"
    ],
    "advanced": [
      "spell:spell-1819"
    ]
  },
  "domain-84": {
    "initial": [
      "spell:spell-1820"
    ],
    "advanced": [
      "spell:spell-1821"
    ]
  },
  "domain-86": {
    "initial": [
      "spell:spell-1824"
    ],
    "advanced": [
      "spell:spell-1825"
    ]
  },
  "domain-87": {
    "initial": [
      "spell:spell-1826"
    ],
    "advanced": [
      "spell:spell-1827"
    ]
  },
  "domain-88": {
    "initial": [
      "spell:spell-1828"
    ],
    "advanced": [
      "spell:spell-1829"
    ]
  },
  "domain-89": {
    "initial": [
      "spell:spell-1830"
    ],
    "advanced": [
      "spell:spell-1831"
    ]
  },
  "domain-91": {
    "initial": [
      "spell:spell-1834"
    ],
    "advanced": [
      "spell:spell-1835",
      "spell:spell-2594"
    ]
  },
  "domain-92": {
    "initial": [
      "spell:spell-1836"
    ],
    "advanced": [
      "spell:spell-1837"
    ]
  },
  "domain-93": {
    "initial": [
      "spell:spell-1838"
    ],
    "advanced": [
      "spell:spell-1839",
      "spell:spell-2589"
    ]
  },
  "domain-94": {
    "initial": [
      "spell:spell-1840"
    ],
    "advanced": [
      "spell:spell-1841"
    ]
  },
  "domain-95": {
    "initial": [
      "spell:spell-1842"
    ],
    "advanced": [
      "spell:spell-1843"
    ]
  },
  "domain-96": {
    "initial": [
      "spell:spell-1844"
    ],
    "advanced": [
      "spell:spell-1845"
    ]
  },
  "domain-97": {
    "initial": [
      "spell:spell-1846"
    ],
    "advanced": [
      "spell:spell-1847"
    ]
  },
  "domain-98": {
    "initial": [
      "spell:spell-1848"
    ],
    "advanced": [
      "spell:spell-1849",
      "spell:spell-2590"
    ]
  },
  "domain-99": {
    "initial": [
      "spell:spell-1850"
    ],
    "advanced": [
      "spell:spell-1851"
    ]
  },
  "domain-100": {
    "initial": [
      "spell:spell-1852"
    ],
    "advanced": [
      "spell:spell-1853"
    ]
  },
  "domain-101": {
    "initial": [
      "spell:spell-2375"
    ],
    "advanced": [
      "spell:spell-2376"
    ]
  },
  "domain-102": {
    "initial": [
      "spell:spell-2377"
    ],
    "advanced": [
      "spell:spell-2378"
    ]
  },
  "domain-103": {
    "initial": [
      "spell:spell-2379"
    ],
    "advanced": [
      "spell:spell-2380"
    ]
  },
  "domain-104": {
    "initial": [
      "spell:spell-2381"
    ],
    "advanced": [
      "spell:spell-2382"
    ]
  },
  "domain-105": {
    "initial": [
      "spell:spell-2383"
    ],
    "advanced": [
      "spell:spell-2384"
    ]
  },
  "domain-106": {
    "initial": [
      "spell:spell-2385"
    ],
    "advanced": [
      "spell:spell-2386"
    ]
  },
  "domain-107": {
    "initial": [
      "spell:spell-2387"
    ],
    "advanced": [
      "spell:spell-2388"
    ]
  },
  "domain-108": {
    "initial": [
      "spell:spell-2389"
    ],
    "advanced": [
      "spell:spell-2390"
    ]
  },
  "domain-109": {
    "initial": [
      "spell:spell-2391"
    ],
    "advanced": [
      "spell:spell-2392"
    ]
  },
  "domain-110": {
    "initial": [
      "spell:spell-2393"
    ],
    "advanced": [
      "spell:spell-2394"
    ]
  },
  "domain-111": {
    "initial": [
      "spell:spell-2395"
    ],
    "advanced": [
      "spell:spell-2396"
    ]
  },
  "domain-112": {
    "initial": [
      "spell:spell-2397"
    ],
    "advanced": [
      "spell:spell-2398"
    ]
  },
  "domain-113": {
    "initial": [
      "spell:spell-2399"
    ],
    "advanced": [
      "spell:spell-2400"
    ]
  },
  "domain-114": {
    "initial": [
      "spell:spell-2401"
    ],
    "advanced": [
      "spell:spell-2402"
    ]
  },
  "domain-115": {
    "initial": [
      "spell:spell-2403"
    ],
    "advanced": [
      "spell:spell-2404"
    ]
  },
  "domain-116": {
    "initial": [
      "spell:spell-2405"
    ],
    "advanced": [
      "spell:spell-2406"
    ]
  },
  "domain-117": {
    "initial": [
      "spell:spell-2407"
    ],
    "advanced": [
      "spell:spell-2408"
    ]
  },
  "domain-118": {
    "initial": [
      "spell:spell-2409"
    ],
    "advanced": [
      "spell:spell-2410"
    ]
  },
  "domain-119": {
    "initial": [
      "spell:spell-2411"
    ],
    "advanced": [
      "spell:spell-2412"
    ]
  },
  "domain-120": {
    "initial": [
      "spell:spell-2413"
    ],
    "advanced": [
      "spell:spell-2414"
    ]
  },
  "domain-121": {
    "initial": [
      "spell:spell-2415"
    ],
    "advanced": [
      "spell:spell-2416"
    ]
  },
  "domain-122": {
    "initial": [
      "spell:spell-2417"
    ],
    "advanced": [
      "spell:spell-2418"
    ]
  },
  "domain-123": {
    "initial": [
      "spell:spell-2419"
    ],
    "advanced": [
      "spell:spell-2420"
    ]
  },
  "domain-124": {
    "initial": [
      "spell:spell-2421"
    ],
    "advanced": [
      "spell:spell-2422"
    ]
  },
  "druidic-order-5": {
    "initial": [
      "spell:spell-1059"
    ]
  },
  "druidic-order-6": {
    "initial": [
      "spell:spell-1053"
    ]
  },
  "druidic-order-7": {
    "initial": [
      "spell:spell-1056"
    ]
  },
  "feat-484": {
    "initial": [
      "spell:spell-2059"
    ]
  },
  "feat-900": {
    "initial": [
      "spell:spell-2053"
    ]
  },
  "feat-901": {
    "initial": [
      "spell:spell-542"
    ]
  },
  "feat-902": {
    "choice": [
      "spell:spell-543",
      "spell:spell-544",
      "spell:spell-545",
      "spell:spell-546"
    ]
  },
  "feat-904": {
    "initial": [
      "spell:spell-547"
    ]
  },
  "feat-905": {
    "initial": [
      "spell:spell-548"
    ]
  },
  "feat-926": {
    "initial": [
      "spell:spell-555"
    ]
  },
  "feat-1089": {
    "initial": [
      "spell:spell-557"
    ]
  },
  "feat-1090": {
    "initial": [
      "spell:spell-558"
    ]
  },
  "feat-1098": {
    "initial": [
      "spell:spell-556"
    ]
  },
  "feat-1147": {
    "initial": [
      "spell:spell-561"
    ]
  },
  "feat-1160": {
    "initial": [
      "spell:spell-562"
    ]
  },
  "feat-1168": {
    "initial": [
      "spell:spell-563"
    ]
  },
  "feat-1760": {
    "initial": [
      "spell:spell-2060"
    ]
  },
  "feat-1766": {
    "initial": [
      "spell:spell-776"
    ]
  },
  "feat-1945": {
    "initial": [
      "spell:spell-2103"
    ]
  },
  "feat-1946": {
    "initial": [
      "spell:spell-2104"
    ]
  },
  "feat-2069": {
    "choice": [
      "spell:spell-662",
      "spell:spell-664"
    ]
  },
  "feat-2071": {
    "initial": [
      "spell:spell-663"
    ]
  },
  "feat-2168": {
    "initial": [
      "spell:spell-817"
    ]
  },
  "feat-2174": {
    "initial": [
      "spell:spell-818"
    ]
  },
  "feat-2202": {
    "initial": [
      "spell:spell-825"
    ]
  },
  "feat-2204": {
    "initial": [
      "spell:spell-824"
    ]
  },
  "feat-2235": {
    "initial": [
      "spell:spell-831"
    ]
  },
  "feat-2241": {
    "initial": [
      "spell:spell-832"
    ]
  },
  "feat-2244": {
    "initial": [
      "spell:spell-833"
    ]
  },
  "feat-2693": {
    "initial": [
      "spell:spell-849"
    ]
  },
  "feat-2976": {
    "initial": [
      "spell:spell-1052",
      "spell:spell-1057",
      "spell:spell-1054",
      "spell:spell-1055"
    ]
  },
  "feat-3009": {
    "initial": [
      "spell:spell-1790"
    ]
  },
  "feat-3011": {
    "initial": [
      "spell:spell-1061"
    ]
  },
  "feat-3015": {
    "initial": [
      "spell:spell-1060"
    ]
  },
  "feat-3409": {
    "initial": [
      "spell:spell-500"
    ]
  },
  "feat-3460": {
    "choice": [
      "spell:spell-1904",
      "spell:spell-1792"
    ]
  },
  "feat-3463": {
    "choice": [
      "spell:spell-532",
      "spell:spell-1793"
    ]
  },
  "feat-3464": {
    "initial": [
      "spell:spell-1837"
    ]
  },
  "feat-3487": {
    "choice": [
      "spell:spell-1104",
      "spell:spell-1106"
    ]
  },
  "feat-3490": {
    "choice": [
      "spell:spell-1847",
      "spell:spell-2119"
    ]
  },
  "feat-3491": {
    "initial": [
      "spell:spell-1105"
    ]
  },
  "feat-3577": {
    "initial": [
      "spell:spell-2047"
    ]
  },
  "feat-3592": {
    "initial": [
      "spell:spell-1108"
    ]
  },
  "feat-4050": {
    "initial": [
      "spell:spell-2110"
    ]
  },
  "feat-4061": {
    "choice": [
      "spell:spell-1244",
      "spell:spell-1249",
      "spell:spell-1251",
      "spell:spell-1255"
    ]
  },
  "feat-4062": {
    "choice": [
      "spell:spell-1245",
      "spell:spell-1247",
      "spell:spell-1250",
      "spell:spell-1253"
    ]
  },
  "feat-4063": {
    "choice": [
      "spell:spell-1246",
      "spell:spell-1248",
      "spell:spell-1252",
      "spell:spell-1254"
    ]
  },
  "feat-4096": {
    "initial": [
      "spell:spell-1274"
    ]
  },
  "feat-4355": {
    "initial": [
      "spell:spell-1424"
    ]
  },
  "feat-4574": {
    "initial": [
      "spell:spell-1768"
    ]
  },
  "feat-4575": {
    "initial": [
      "spell:spell-1769"
    ]
  },
  "feat-4584": {
    "initial": [
      "spell:spell-1770"
    ]
  },
  "feat-4586": {
    "initial": [
      "spell:spell-1775"
    ]
  },
  "feat-4587": {
    "initial": [
      "spell:spell-1779"
    ]
  },
  "feat-4592": {
    "initial": [
      "spell:spell-1773"
    ]
  },
  "feat-4594": {
    "initial": [
      "spell:spell-1778"
    ]
  },
  "feat-4598": {
    "initial": [
      "spell:spell-1764"
    ]
  },
  "feat-4601": {
    "initial": [
      "spell:spell-1774"
    ]
  },
  "feat-4606": {
    "initial": [
      "spell:spell-1766"
    ]
  },
  "feat-4612": {
    "initial": [
      "spell:spell-1767"
    ]
  },
  "feat-4613": {
    "initial": [
      "spell:spell-1771"
    ]
  },
  "feat-4615": {
    "initial": [
      "spell:spell-1777"
    ]
  },
  "feat-4622": {
    "initial": [
      "spell:spell-1761"
    ]
  },
  "feat-4624": {
    "initial": [
      "spell:spell-1776"
    ]
  },
  "feat-4637": {
    "initial": [
      "spell:spell-1765"
    ]
  },
  "feat-4639": {
    "initial": [
      "spell:spell-1772"
    ]
  },
  "feat-4713": {
    "initial": [
      "spell:spell-1861"
    ]
  },
  "feat-4740": {
    "initial": [
      "spell:spell-1859"
    ]
  },
  "feat-4752": {
    "initial": [
      "spell:spell-1854"
    ]
  },
  "feat-4759": {
    "initial": [
      "spell:spell-1857"
    ]
  },
  "feat-4762": {
    "initial": [
      "spell:spell-1858"
    ]
  },
  "feat-4992": {
    "initial": [
      "spell:spell-1875"
    ]
  },
  "feat-5061": {
    "initial": [
      "spell:spell-1762"
    ]
  },
  "feat-5062": {
    "initial": [
      "spell:spell-1763"
    ]
  },
  "feat-5419": {
    "initial": [
      "spell:spell-1944"
    ]
  },
  "feat-5423": {
    "initial": [
      "spell:spell-1945"
    ]
  },
  "feat-5911": {
    "initial": [
      "spell:spell-2052"
    ]
  },
  "feat-5981": {
    "choice": [
      "spell:spell-2053",
      "spell:spell-2054"
    ]
  },
  "feat-5995": {
    "initial": [
      "spell:spell-2064"
    ]
  },
  "feat-5998": {
    "choice": [
      "spell:spell-2055",
      "spell:spell-2056"
    ]
  },
  "feat-6010": {
    "initial": [
      "spell:spell-2061"
    ]
  },
  "feat-6017": {
    "initial": [
      "spell:spell-2062"
    ]
  },
  "feat-6022": {
    "initial": [
      "spell:spell-2065"
    ]
  },
  "feat-6035": {
    "initial": [
      "spell:spell-2063"
    ]
  },
  "feat-6040": {
    "choice": [
      "spell:spell-2057",
      "spell:spell-2058"
    ]
  },
  "feat-6044": {
    "choice": [
      "spell:spell-2059",
      "spell:spell-2060"
    ]
  },
  "feat-6270": {
    "initial": [
      "spell:spell-1962"
    ]
  },
  "feat-6277": {
    "initial": [
      "spell:spell-2047"
    ]
  },
  "feat-6278": {
    "initial": [
      "spell:spell-1832"
    ]
  },
  "feat-6523": {
    "initial": [
      "spell:spell-2128"
    ]
  },
  "feat-6524": {
    "initial": [
      "spell:spell-2129"
    ]
  },
  "feat-7034": {
    "choice": [
      "spell:spell-2132",
      "spell:spell-2133"
    ]
  },
  "feat-7086": {
    "initial": [
      "spell:spell-1818"
    ]
  },
  "feat-7259": {
    "initial": [
      "spell:spell-2149"
    ]
  },
  "feat-7361": {
    "initial": [
      "spell:spell-1806",
      "spell:spell-1807"
    ]
  },
  "feat-7418": {
    "initial": [
      "spell:spell-2150"
    ]
  },
  "feat-7430": {
    "initial": [
      "spell:spell-2151"
    ]
  },
  "feat-7578": {
    "initial": [
      "spell:spell-2433"
    ]
  },
  "feat-7622": {
    "initial": [
      "spell:spell-2440"
    ]
  },
  "feat-7623": {
    "initial": [
      "spell:spell-2441"
    ]
  },
  "feat-7716": {
    "choice": [
      "spell:spell-2475",
      "spell:spell-2476"
    ]
  },
  "feat-7718": {
    "choice": [
      "spell:spell-2477",
      "spell:spell-2478"
    ]
  },
  "feat-7982": {
    "initial": [
      "spell:spell-2489"
    ]
  },
  "feat-8115": {
    "choice": [
      "spell:spell-1820",
      "spell:spell-2411"
    ]
  },
  "feat-8120": {
    "choice": [
      "spell:spell-2412",
      "spell:spell-1821"
    ]
  },
  "feat-8409": {
    "initial": [
      "spell:spell-2103"
    ]
  },
  "feat-8480": {
    "initial": [
      "spell:spell-2415"
    ]
  },
  "feat-8482": {
    "choice": [
      "spell:spell-2416",
      "spell:spell-2612"
    ]
  },
  "feat-8519": {
    "initial": [
      "spell:spell-2616"
    ]
  },
  "feat-8809": {
    "initial": [
      "spell:spell-2618"
    ]
  },
  "feat-8810": {
    "initial": [
      "spell:spell-2617"
    ]
  },
  "feat-8825": {
    "initial": [
      "spell:spell-1843"
    ]
  },
  "feat-9048": {
    "initial": [
      "spell:spell-2878"
    ]
  },
  "feat-9061": {
    "initial": [
      "spell:spell-2876"
    ]
  },
  "feat-9068": {
    "initial": [
      "spell:spell-2881"
    ]
  },
  "feat-9084": {
    "initial": [
      "spell:spell-2880"
    ]
  },
  "feat-9099": {
    "initial": [
      "spell:spell-2897"
    ]
  },
  "feat-9103": {
    "initial": [
      "spell:spell-2902"
    ]
  },
  "feat-9104": {
    "initial": [
      "spell:spell-2909"
    ]
  },
  "feat-9107": {
    "initial": [
      "spell:spell-2891"
    ]
  },
  "feat-9114": {
    "initial": [
      "spell:spell-2886"
    ]
  },
  "feat-9115": {
    "initial": [
      "spell:spell-2888"
    ]
  },
  "feat-9122": {
    "initial": [
      "spell:spell-2912"
    ]
  },
  "feat-9123": {
    "initial": [
      "spell:spell-2894"
    ]
  },
  "feat-9128": {
    "initial": [
      "spell:spell-2907"
    ]
  },
  "feat-9130": {
    "initial": [
      "spell:spell-2889"
    ]
  },
  "feat-9138": {
    "initial": [
      "spell:spell-2892"
    ]
  },
  "feat-9148": {
    "initial": [
      "spell:spell-2906"
    ]
  },
  "feat-9149": {
    "initial": [
      "spell:spell-2908"
    ]
  },
  "feat-9155": {
    "initial": [
      "spell:spell-2899"
    ]
  },
  "feat-9156": {
    "initial": [
      "spell:spell-2910"
    ]
  },
  "feat-9157": {
    "initial": [
      "spell:spell-2893"
    ]
  },
  "feat-9158": {
    "initial": [
      "spell:spell-2898"
    ]
  },
  "feat-9161": {
    "initial": [
      "spell:spell-2905"
    ]
  },
  "feat-9164": {
    "initial": [
      "spell:spell-2901"
    ]
  },
  "feat-9166": {
    "initial": [
      "spell:spell-2904"
    ]
  },
  "feat-9225": {
    "initial": [
      "spell:spell-2916"
    ]
  },
  "feat-9228": {
    "initial": [
      "spell:spell-2919"
    ]
  },
  "feat-9233": {
    "initial": [
      "spell:spell-2918"
    ]
  },
  "feat-9238": {
    "initial": [
      "spell:spell-2917"
    ]
  },
  "feat-9246": {
    "initial": [
      "spell:spell-2914"
    ]
  },
  "feat-9295": {
    "initial": [
      "spell:spell-2903"
    ]
  },
  "feat-9296": {
    "initial": [
      "spell:spell-2911"
    ]
  },
  "feat-9505": {
    "initial": [
      "spell:spell-2945"
    ]
  },
  "feat-9507": {
    "initial": [
      "spell:spell-2946"
    ]
  },
  "feat-9537": {
    "initial": [
      "spell:spell-2411"
    ]
  },
  "feat-9543": {
    "initial": [
      "spell:spell-2412"
    ]
  },
  "feat-9567": {
    "initial": [
      "spell:spell-2952"
    ]
  },
  "grim-fascination-1": {
    "initial": [
      "spell:spell-2887"
    ]
  },
  "grim-fascination-2": {
    "initial": [
      "spell:spell-2890"
    ]
  },
  "grim-fascination-3": {
    "initial": [
      "spell:spell-2896"
    ]
  },
  "grim-fascination-4": {
    "initial": [
      "spell:spell-2900"
    ]
  },
  "hunters-edge-7": {
    "initial": [
      "spell:spell-2148"
    ]
  },
  "hybrid-study-1": {
    "initial": [
      "spell:spell-2885"
    ]
  },
  "hybrid-study-2": {
    "initial": [
      "spell:spell-2877"
    ]
  },
  "hybrid-study-3": {
    "initial": [
      "spell:spell-2882"
    ]
  },
  "hybrid-study-4": {
    "initial": [
      "spell:spell-2883"
    ]
  },
  "hybrid-study-5": {
    "initial": [
      "spell:spell-2884"
    ]
  },
  "hybrid-study-7": {
    "initial": [
      "spell:spell-2135"
    ]
  },
  "hybrid-study-8": {
    "initial": [
      "spell:spell-2134"
    ]
  },
  "hybrid-study-9": {
    "initial": [
      "spell:spell-2311"
    ]
  },
  "hybrid-study-10": {
    "initial": [
      "spell:spell-2885"
    ]
  },
  "hybrid-study-11": {
    "initial": [
      "spell:spell-2877"
    ]
  },
  "hybrid-study-12": {
    "initial": [
      "spell:spell-2882"
    ]
  },
  "hybrid-study-13": {
    "initial": [
      "spell:spell-2883"
    ]
  },
  "hybrid-study-14": {
    "initial": [
      "spell:spell-2884"
    ]
  },
  "hybrid-study-15": {
    "initial": [
      "spell:spell-2879"
    ]
  },
  "hybrid-study-16": {
    "initial": [
      "spell:spell-2875"
    ]
  },
  "lesson-11": {
    "initial": [
      "spell:spell-811"
    ]
  },
  "lesson-12": {
    "initial": [
      "spell:spell-854"
    ]
  },
  "lesson-16": {
    "initial": [
      "spell:spell-1886"
    ]
  },
  "lesson-17": {
    "initial": [
      "spell:spell-1878"
    ]
  },
  "lesson-18": {
    "initial": [
      "spell:spell-1879"
    ]
  },
  "lesson-19": {
    "initial": [
      "spell:spell-1874"
    ]
  },
  "lesson-20": {
    "initial": [
      "spell:spell-1881"
    ]
  },
  "lesson-21": {
    "initial": [
      "spell:spell-1877"
    ]
  },
  "lesson-22": {
    "initial": [
      "spell:spell-1880"
    ]
  },
  "lesson-23": {
    "initial": [
      "spell:spell-1883"
    ]
  },
  "lesson-24": {
    "initial": [
      "spell:spell-1876"
    ]
  },
  "lesson-25": {
    "initial": [
      "spell:spell-1885"
    ]
  },
  "lesson-26": {
    "initial": [
      "spell:spell-1942"
    ]
  },
  "lesson-27": {
    "initial": [
      "spell:spell-1943"
    ]
  },
  "lesson-28": {
    "initial": [
      "spell:spell-1941"
    ]
  },
  "lesson-31": {
    "initial": [
      "spell:spell-2301"
    ]
  },
  "lesson-32": {
    "initial": [
      "spell:spell-2302"
    ]
  },
  "lesson-33": {
    "initial": [
      "spell:spell-2598"
    ]
  },
  "lesson-34": {
    "initial": [
      "spell:spell-2599"
    ]
  },
  "mystery-12": {
    "initial": [
      "spell:spell-2066"
    ],
    "advanced": [
      "spell:spell-2067"
    ],
    "greater": [
      "spell:spell-2068"
    ]
  },
  "mystery-13": {
    "initial": [
      "spell:spell-2069"
    ],
    "advanced": [
      "spell:spell-2070"
    ],
    "greater": [
      "spell:spell-2071"
    ]
  },
  "mystery-14": {
    "initial": [
      "spell:spell-2072"
    ],
    "advanced": [
      "spell:spell-2073"
    ],
    "greater": [
      "spell:spell-2074"
    ]
  },
  "mystery-15": {
    "initial": [
      "spell:spell-2075"
    ],
    "advanced": [
      "spell:spell-2076"
    ],
    "greater": [
      "spell:spell-2077"
    ]
  },
  "mystery-16": {
    "initial": [
      "spell:spell-2078"
    ],
    "advanced": [
      "spell:spell-2079"
    ],
    "greater": [
      "spell:spell-2080"
    ]
  },
  "mystery-17": {
    "initial": [
      "spell:spell-2081"
    ],
    "advanced": [
      "spell:spell-2082"
    ],
    "greater": [
      "spell:spell-2083"
    ]
  },
  "mystery-18": {
    "initial": [
      "spell:spell-2084"
    ],
    "advanced": [
      "spell:spell-2085"
    ],
    "greater": [
      "spell:spell-2086"
    ]
  },
  "mystery-19": {
    "initial": [
      "spell:spell-2087"
    ],
    "advanced": [
      "spell:spell-2088"
    ],
    "greater": [
      "spell:spell-2089"
    ]
  },
  "mystery-20": {
    "initial": [
      "spell:spell-2423"
    ],
    "advanced": [
      "spell:spell-2424"
    ],
    "greater": [
      "spell:spell-2425"
    ]
  },
  "mystery-21": {
    "initial": [
      "spell:spell-2426"
    ],
    "advanced": [
      "spell:spell-2427"
    ],
    "greater": [
      "spell:spell-2428"
    ]
  },
  "mystery-22": {
    "initial": [
      "spell:spell-2613"
    ],
    "advanced": [
      "spell:spell-2614"
    ],
    "greater": [
      "spell:spell-2615"
    ]
  },
  "mystery-23": {
    "initial": [
      "spell:spell-2429"
    ],
    "advanced": [
      "spell:spell-2430"
    ],
    "greater": [
      "spell:spell-2431"
    ]
  },
  "patron-12": {
    "initial": [
      "spell:spell-1892"
    ]
  },
  "patron-13": {
    "initial": [
      "spell:spell-1888"
    ]
  },
  "patron-14": {
    "initial": [
      "spell:spell-1889"
    ]
  },
  "patron-15": {
    "initial": [
      "spell:spell-1887"
    ]
  },
  "patron-16": {
    "initial": [
      "spell:spell-1890"
    ]
  },
  "patron-17": {
    "initial": [
      "spell:spell-1891"
    ]
  },
  "patron-18": {
    "initial": [
      "spell:spell-1893"
    ]
  },
  "patron-19": {
    "initial": [
      "spell:spell-1938"
    ]
  },
  "patron-20": {
    "initial": [
      "spell:spell-1939"
    ]
  },
  "patron-21": {
    "initial": [
      "spell:spell-1940"
    ]
  },
  "patron-23": {
    "initial": [
      "spell:spell-2300"
    ]
  },
  "patron-24": {
    "initial": [
      "spell:spell-2434"
    ]
  },
  "patron-25": {
    "initial": [
      "spell:spell-2435"
    ]
  },
  "patron-26": {
    "initial": [
      "spell:spell-2597"
    ]
  },
  "patron-27": {
    "initial": [
      "spell:spell-2437"
    ]
  },
  "patron-28": {
    "initial": [
      "spell:spell-2438"
    ]
  },
  "patron-29": {
    "initial": [
      "spell:spell-2597"
    ]
  }
};

// src/modules/character-builder/engine/domainSpells.gen.ts
var DOMAIN_SPELLS = {
  "abomination": ["spell:spell-2375", "spell:spell-2376"],
  "air": ["spell:spell-1780", "spell:spell-1781"],
  "ambition": ["spell:spell-1782", "spell:spell-1783"],
  "change": ["spell:spell-2377", "spell:spell-2378"],
  "cities": ["spell:spell-1784", "spell:spell-1785"],
  "cold": ["spell:spell-2379", "spell:spell-2380"],
  "confidence": ["spell:spell-1786", "spell:spell-1787"],
  "creation": ["spell:spell-1788", "spell:spell-1789"],
  "darkness": ["spell:spell-1790", "spell:spell-1791"],
  "death": ["spell:spell-1792", "spell:spell-1793"],
  "decay": ["spell:spell-2381", "spell:spell-2382"],
  "delirium": ["spell:spell-2383", "spell:spell-2384"],
  "destruction": ["spell:spell-1794", "spell:spell-1795"],
  "disorientation": ["spell:spell-2383", "spell:spell-2384"],
  "dragon": ["spell:spell-2385", "spell:spell-2386"],
  "dreams": ["spell:spell-1796", "spell:spell-1797"],
  "dust": ["spell:spell-2387", "spell:spell-2388"],
  "duty": ["spell:spell-2389", "spell:spell-2390"],
  "earth": ["spell:spell-1798", "spell:spell-1799"],
  "family": ["spell:spell-1800", "spell:spell-1801"],
  "fate": ["spell:spell-1802", "spell:spell-1803"],
  "fire": ["spell:spell-1804", "spell:spell-1805"],
  "freedom": ["spell:spell-1806", "spell:spell-1807"],
  "glyph": ["spell:spell-2391", "spell:spell-2392"],
  "healing": ["spell:spell-1808", "spell:spell-1809"],
  "indulgence": ["spell:spell-1810", "spell:spell-1811"],
  "introspection": ["spell:spell-2393", "spell:spell-2394"],
  "knowledge": ["spell:spell-1812", "spell:spell-1813"],
  "lightning": ["spell:spell-2395", "spell:spell-2396"],
  "luck": ["spell:spell-1814", "spell:spell-1815"],
  "magic": ["spell:spell-1816", "spell:spell-1817"],
  "metal": ["spell:spell-2397", "spell:spell-2398"],
  "might": ["spell:spell-1818", "spell:spell-1819"],
  "moon": ["spell:spell-1820", "spell:spell-1821"],
  "naga": ["spell:spell-2399", "spell:spell-2400"],
  "nature": ["spell:spell-1822", "spell:spell-1823"],
  "nightmares": ["spell:spell-1824", "spell:spell-1825"],
  "nothingness": ["spell:spell-2401", "spell:spell-2402"],
  "pain": ["spell:spell-1826", "spell:spell-1827"],
  "passion": ["spell:spell-1828", "spell:spell-1829"],
  "perfection": ["spell:spell-1830", "spell:spell-1831"],
  "plague": ["spell:spell-2403", "spell:spell-2404"],
  "protection": ["spell:spell-1832", "spell:spell-1833"],
  "repose": ["spell:spell-2405", "spell:spell-2406"],
  "secrecy": ["spell:spell-1834", "spell:spell-1835"],
  "sorrow": ["spell:spell-2407", "spell:spell-2408"],
  "soul": ["spell:spell-2409", "spell:spell-2410"],
  "star": ["spell:spell-2411", "spell:spell-2412"],
  "sun": ["spell:spell-1836", "spell:spell-1837"],
  "swarm": ["spell:spell-2413", "spell:spell-2414"],
  "time": ["spell:spell-2415", "spell:spell-2416"],
  "toil": ["spell:spell-2417", "spell:spell-2418"],
  "travel": ["spell:spell-1838", "spell:spell-1839"],
  "trickery": ["spell:spell-1840", "spell:spell-1841"],
  "truth": ["spell:spell-1842", "spell:spell-1843"],
  "tyranny": ["spell:spell-1844", "spell:spell-1845"],
  "undeath": ["spell:spell-1846", "spell:spell-1847"],
  "vigil": ["spell:spell-2419", "spell:spell-2420"],
  "void": ["spell:spell-2401", "spell:spell-2402"],
  "water": ["spell:spell-1848", "spell:spell-1849"],
  "wealth": ["spell:spell-1850", "spell:spell-1851"],
  "wood": ["spell:spell-2421", "spell:spell-2422"],
  "wyrmkin": ["spell:spell-2385", "spell:spell-2386"],
  "zeal": ["spell:spell-1852", "spell:spell-1853"]
};
var MYSTERY_DOMAINS = {
  "mystery-12": ["death", "duty", "family", "soul"],
  "mystery-13": ["destruction", "might", "protection", "zeal"],
  "mystery-14": ["death", "decay", "undeath", "vigil"],
  "mystery-15": ["darkness", "moon", "star", "nothingness"],
  "mystery-16": ["dust", "fire", "star", "sun"],
  "mystery-17": ["death", "healing", "pain", "soul"],
  "mystery-18": ["knowledge", "magic", "secrecy", "truth"],
  "mystery-19": ["air", "cold", "lightning", "water"],
  "mystery-20": ["destruction", "dust", "fire", "nothingness"],
  "mystery-21": ["death", "decay", "disorientation", "plague"],
  "mystery-22": ["change", "fate", "nothingness", "time"],
  "mystery-23": ["change", "fate", "nothingness", "time"]
};

// src/modules/character-builder/engine/focusChoices.ts
var spell = (n) => `spell:spell-${n}`;
var EXTRA_GRANTS = {
  // Ordens do druida (Player Core pp. 125–126, "Order Spell"; Core Rulebook pp. 131–132): a AON só tem o texto de abertura.
  // Cultivation e Spore são variantes de Leaf (Severed at the Root pp. 72–73).
  "druidic-order-1": { initial: [spell(474)] },
  "druidic-order-2": { initial: [spell(473)] },
  "druidic-order-3": { initial: [spell(479)] },
  "druidic-order-4": { initial: [spell(480)] },
  "druidic-order-8": { initial: [spell(1855)] },
  "druidic-order-9": { initial: [spell(1856)] },
  "druidic-order-10": { initial: [spell(1860)] },
  "druidic-order-11": { initial: [spell(1862)] },
  "druidic-order-12": { initial: [spell(1856)] },
  "druidic-order-13": { initial: [spell(2442)] },
  // "You can cast the X devotion spell": Champion's Sacrifice (Player Core 2 pg. 98) e as litanias legadas.
  "feat-5915": { initial: [spell(2050)] },
  "feat-227": { initial: [spell(397)] },
  "feat-239": { initial: [spell(396)] },
  "feat-254": { initial: [spell(398)] },
  "feat-1681": { initial: [spell(735)] },
  "feat-1689": { initial: [spell(734)] },
  // Cultivator, Rivethun Emissary e Hallowed Necromancer Dedication; Heal Animal (Beastmaster); Red Mantis School Spell.
  "feat-7085": { initial: [spell(2377)] },
  "feat-7571": { initial: [spell(2432)] },
  "feat-3459": { initial: [spell(1103)] },
  "feat-1902": { initial: [spell(1855)] },
  "feat-6522": { initial: [spell(2130)] },
  // Devout Magic (Player Core 2 pg. 177): "following the same restrictions listed there".
  "feat-6199": { choice: [spell(2049), spell(2047), spell(2048)] },
  // Jalmeri Heavenseeker: "either the Ki Rush or Ki Strike monk feat", hoje Qi Rush e Inner Upheaval.
  "feat-8805": { choice: [spell(2054), spell(2053)] },
  // Additional Shadow Magic: a magia de Shadow Magic que ainda falta.
  "feat-2070": { choice: [spell(662), spell(664)] },
  // Runelord (Rival Academies pg. 114): Personal Runewell é a avançada; a inicial vem do pecado (`arcaneSchool.ts`).
  "arcane-school-25": { advanced: [spell(2325)] },
  // Advanced Elemental Spell (Secrets of Magic pg. 199): só a da ordem de quem o pega (`ELEMENTAL_ORDER`).
  "feat-2976": {},
  // Os talentos legados que dão uma magia de warden cada (Advanced Player's Guide pp. 132–133): a AON os marca como revisados sem
  // apontar o sucessor, e a tabela gerada os deixa de fora. Vale a magia do Player Core (pp. 383–384).
  "feat-1763": { initial: [spell(1863)] },
  "feat-1764": { initial: [spell(1864)] },
  "feat-1765": { initial: [spell(1865)] },
  "feat-1767": { initial: [spell(1866)] },
  "feat-1768": { initial: [spell(1868)] },
  "feat-1769": { initial: [spell(1869)] },
  "feat-1771": { initial: [spell(1870)] },
  "feat-1772": { initial: [spell(1871)] },
  "feat-1773": { initial: [spell(1867)] },
  "feat-1774": { initial: [spell(1872)] },
  "feat-1775": { initial: [spell(1873)] },
  // Cathartic Focus Spell (Secrets of Magic pg. 195): a da emoção escolhida na dedicação, que o motor não guarda.
  "feat-2965": { choice: [1818, 1836, 1832, 1824, 1794, 1806, 1800, 1826, 1786, 1808].map(spell) }
};
var grantOf = (aon) => EXTRA_GRANTS[aon] ?? FOCUS_GRANTS[aon];
var DEVOTION = /* @__PURE__ */ new Set(["class-feature-873", "feat-6199"]);
var devotionAllowed = (id, deity) => {
  const font = deity?.deity?.font;
  if (!font?.length) return true;
  return id === spell(2047) ? font.includes("heal") : id === spell(2048) ? font.includes("harm") : true;
};
var TIER_FEATS = {
  "feat-6099": { tier: "advanced", type: "bloodline" },
  "feat-6108": { tier: "greater", type: "bloodline" },
  "feat-6063": { tier: "advanced", type: "mystery" },
  "feat-6076": { tier: "greater", type: "mystery" },
  "feat-5036": { tier: "advanced", type: "arcane-school" }
};
var DEDICATION_INITIAL = {
  "feat-5076": "druidic-order",
  "feat-5107": "arcane-school",
  "feat-6220": "mystery",
  "feat-6228": "bloodline"
};
var typeOfAon = (aon) => aon.replace(/-\d+$/, "");
var ANY = Object.keys(DOMAIN_SPELLS);
var lower = (list) => (list ?? []).map((d) => d.toLowerCase());
var deityDomains = ({ deity, splinter }) => !splinter && deity?.deity?.domains?.length ? lower(deity.deity.domains) : ANY;
var alternateDomains = ({ deity }) => deity ? lower(deity.deity?.alternateDomains) : ANY;
var mysteryDomains = ({ subclasses, dedication }) => {
  const own = [...subclasses, ...dedication].flatMap((id) => MYSTERY_DOMAINS[id] ?? []);
  return own.length ? own : ANY;
};
var only = (...names) => () => names;
var HOLY_BLOOM = only("freedom", "zeal");
var LIBERTY = only("freedom", "truth", "zeal");
var USURPATION = only("fire", "trickery", "tyranny");
var SEEKER = only("knowledge", "secrecy", "truth");
var SUN_GODS = only("ambition", "cities", "darkness", "dreams", "family", "fire", "freedom", "healing", "moon", "passion", "sun");
var DOMAIN_SPIRIT = only(
  "healing",
  "soul",
  "ambition",
  "confidence",
  "family",
  "might",
  "protection",
  "trickery",
  "air",
  "cities",
  "darkness",
  "earth",
  "nature",
  "travel",
  "water",
  "wood"
);
var INITIAL_DOMAIN = {
  "feat-5883": deityDomains,
  // Deity's Domain, Player Core 2 pg. 93
  "feat-4644": deityDomains,
  // Domain Initiate, Player Core pg. 113
  "feat-7595": alternateDomains,
  // Expanded Domain Initiate, Divine Mysteries pg. 9
  "feat-6059": mysteryDomains,
  // Domain Acumen, Player Core 2 pg. 138
  "feat-8908": HOLY_BLOOM,
  "feat-8851": LIBERTY,
  "feat-9491": USURPATION,
  "feat-2659": SEEKER,
  "feat-3410": SUN_GODS,
  "feat-7440": only("fire", "knowledge", "protection", "travel"),
  // Listener's Boon
  "feat-7573": DOMAIN_SPIRIT,
  "feat-7392": () => ANY
};
var ADVANCED_DOMAIN = {
  "feat-5902": deityDomains,
  "feat-4666": () => ANY,
  "feat-6074": mysteryDomains,
  "feat-8913": HOLY_BLOOM,
  "feat-8855": LIBERTY,
  "feat-9498": USURPATION,
  "feat-2665": SEEKER,
  "feat-3413": SUN_GODS,
  "feat-7576": DOMAIN_SPIRIT
};
var OWN_DOMAIN_LIST = /* @__PURE__ */ new Set(["feat-8851", "feat-9491", "feat-2659"]);
var WARDEN = [
  [1, [776, 1863, 1864, 1865, 1928, 1929, 1930]],
  [2, [1866, 1867, 1868, 1869, 1931, 1932]],
  [3, [1870, 1871, 1933, 1934]],
  [5, [1872, 1873, 1935, 1936, 1937]]
];
var WARDEN_SPELLS = new Set([...WARDEN.flatMap(([, ids]) => ids), 2148, 2149].map(spell));
var isWardenSpell = (id) => WARDEN_SPELLS.has(id);
var WARDEN_FEATS = { "feat-4862": 1, "feat-4870": 2, "feat-4878": 3, "feat-4890": 5 };
var ELEMENTAL_ORDER = {
  "druidic-order-5": spell(1052),
  "druidic-order-6": spell(1057),
  "druidic-order-3": spell(1054),
  "druidic-order-10": spell(1054),
  "druidic-order-7": spell(1055)
};
var initialsOf = (type, except, remaster) => Object.keys({ ...FOCUS_GRANTS, ...EXTRA_GRANTS }).filter((id) => typeOfAon(id) === type && !except.includes(id) && remaster(`${type}:${id}`)).flatMap((id) => grantOf(id)?.initial ?? []);
var isAdvancedDomain = (aon) => aon in ADVANCED_DOMAIN;
function focusOptions(aon, ctx, have) {
  const fresh = (ids) => [...new Set(ids)].filter((id) => !have.has(id));
  const choice = grantOf(aon)?.choice;
  if (choice?.length) return { options: DEVOTION.has(aon) ? fresh(choice.filter((id) => devotionAllowed(id, ctx.deity))) : fresh(choice) };
  if (INITIAL_DOMAIN[aon]) return { options: fresh(INITIAL_DOMAIN[aon](ctx).flatMap((d) => DOMAIN_SPELLS[d]?.slice(0, 1) ?? [])) };
  if (ADVANCED_DOMAIN[aon]) {
    const pairs = ADVANCED_DOMAIN[aon](ctx).flatMap((d) => DOMAIN_SPELLS[d] ? [DOMAIN_SPELLS[d]] : []);
    return { options: fresh(pairs.filter(([initial]) => have.has(initial)).map(([, advanced]) => advanced)), auto: true };
  }
  if (WARDEN_FEATS[aon]) {
    const top = WARDEN_FEATS[aon];
    return { options: fresh(WARDEN.filter(([rank]) => rank <= top).reverse().flatMap(([, ids]) => ids.map(spell))) };
  }
  if (aon === "feat-4726") return ctx.orders.length ? { options: fresh(ctx.orders.flatMap((id) => grantOf(id)?.initial ?? [])), auto: true } : { options: fresh(initialsOf("druidic-order", ctx.subclasses, ctx.remaster)) };
  if (aon === "feat-2976") return { options: fresh([...ctx.subclasses, ...ctx.dedication, ...ctx.orders].flatMap((id) => ELEMENTAL_ORDER[id] ?? [])), auto: true };
  if (aon === "feat-9287") return { options: fresh(initialsOf("hybrid-study", [], ctx.remaster)) };
  if (aon === "feat-9097") return { options: fresh(initialsOf("grim-fascination", ctx.subclasses, ctx.remaster)) };
  return null;
}
var MANUAL_FOCUS = /* @__PURE__ */ new Set(["feat-6088", "feat-7393"]);

// src/modules/character-builder/engine/spells.ts
var BOOKS = {
  // Player Core pg. 192, "Spellbook": 10 truques e cinco de 1º rank, mais duas do currículo da escola.
  wizard: {
    name: tr("Grim\xF3rio", "Spellbook"),
    source: "Player Core pg. 192",
    cantrips: 10,
    spells: 5,
    note: tr("Mais as magias do curr\xEDculo da escola (duas no 1\xBA n\xEDvel e uma a cada rank novo), fora desta conta.", "Plus your school's curriculum spells (two at 1st level and one per new rank), outside this count.")
  },
  // Impossible Magic pg. 9, "Spellbook": oito truques e cinco de 1º rank.
  magus: { name: tr("Grim\xF3rio", "Spellbook"), source: "Impossible Magic pg. 9", cantrips: 8, spells: 5 },
  // Player Core pg. 178, "Familiar": 10 truques, cinco de 1º rank e uma da lição inicial do patrono.
  witch: {
    name: tr("Familiar", "Familiar"),
    source: "Player Core pg. 178",
    cantrips: 10,
    spells: 5,
    note: tr("Mais a magia da li\xE7\xE3o inicial do patrono e as de talentos, fora desta conta.", "Plus the spell from your patron's initial lesson and any from feats, outside this count.")
  },
  // Impossible Magic pg. 27, "Dirge": oito truques, Harm e quatro outras de 1º rank.
  necromancer: {
    name: tr("Dirge", "Dirge"),
    source: "Impossible Magic pg. 27",
    cantrips: 8,
    spells: 5,
    note: tr("As cinco de 1\xBA rank incluem Harm, que a dirge sempre tem.", "The five 1st-rank spells include harm, which the dirge always has.")
  }
};
var WHOLE_LIST = { cleric: "Player Core pg. 108", druid: "Player Core pg. 122", animist: "War of Immortals pg. 10" };
var REPERTOIRE_NOTE = {
  bard: tr("A musa soma uma magia de 1\xBA rank ao repert\xF3rio, fora desta conta (Player Core pg. 94).", "Your muse adds a 1st-rank spell to the repertoire, outside this count (Player Core pg. 94)."),
  sorcerer: tr("Em cada rank novo, a primeira magia \xE9 o dom da linhagem, que entra sozinho e ocupa uma das vagas (Player Core 2 pg. 147).", "At each new rank, the first spell is your bloodline's gift, added automatically and filling one of the spaces (Player Core 2 pg. 147)."),
  psychic: tr("A mente consciente soma magias ao repert\xF3rio, fora desta conta (Dark Archive Remastered pg. 9).", "Your conscious mind adds spells to the repertoire, outside this count (Dark Archive Remastered pg. 9)."),
  oracle: tr("O mist\xE9rio soma magias ao repert\xF3rio, fora desta conta (Player Core 2 pg. 134).", "Your mystery adds spells to the repertoire, outside this count (Player Core 2 pg. 134).")
};
var GIFTS_IN_TABLE = /* @__PURE__ */ new Set(["sorcerer"]);
var LIST_ADDITIONS = {
  "feat-4735": ["spell:spell-1568", "spell:spell-1569", "spell:spell-1570"],
  "feat-8421": ["spell:spell-1655"]
};
var TRADITION_LIST = {
  arcane: tr("Lista arcana", "Arcane list"),
  divine: tr("Lista divina", "Divine list"),
  occult: tr("Lista oculta", "Occult list"),
  primal: tr("Lista primal", "Primal list")
};
function knownSpells(cls, type, tradition, perDay, level, source) {
  const slug = cls.name.toLowerCase();
  if (type === "spontaneous") {
    const perRank = perDay.map((n, rank) => rank === 10 && n > 0 ? 2 : n);
    return { kind: "repertoire", name: tr("Repert\xF3rio", "Repertoire"), source: source ?? "", perRank, note: REPERTOIRE_NOTE[slug] };
  }
  const book = BOOKS[slug];
  if (book) return { kind: "book", name: book.name, source: book.source, cantrips: book.cantrips, spells: book.spells + 2 * Math.max(0, level - 1), note: book.note };
  if (WHOLE_LIST[slug]) return { kind: "list", name: tradition ? TRADITION_LIST[tradition] : tr("Lista da tradi\xE7\xE3o", "Tradition list"), source: WHOLE_LIST[slug] };
  return void 0;
}
var FOCUS_TRADITION_CHOICE = { monk: ["divine", "occult"] };
var CLASS_FOCUS = {
  ranger: { tradition: "primal", attribute: "wis" },
  monk: { attribute: "wis" },
  champion: { tradition: "divine", attribute: "cha" }
};
function focusGrants(state, sources, level, rules, pending, used, missing, dedicationMind, context = {}) {
  const granted = [];
  const choices = [];
  const ctx = {
    deity: context.deity,
    orders: context.orders ?? [],
    dedication: context.dedication ?? [],
    subclasses: sources.flatMap((s) => s.subclass && s.aon ? [s.aon] : []),
    remaster: (id) => rules(id)?.remaster !== false
  };
  const active = sources.filter((s) => s.aon && s.level <= level);
  const taken = new Set(active.map((s) => s.aon));
  ctx.splinter = taken.has("feat-7596");
  const tiers = Object.entries(TIER_FEATS).filter(([id]) => taken.has(id)).map(([, t]) => t);
  const add = (id, from) => {
    if (!rules(id)) missing.add(id);
    if (!granted.some((g) => g.id === id)) granted.push({ id, from });
  };
  const listed2 = new Set(Object.values(state.spellcasting.focus?.repertoire ?? {}).flat().map((id) => focusName(rules(id)?.name ?? customLabel(id) ?? id)));
  const tierSpells = (aon, name) => {
    for (const t of tiers) if (t.type === typeOfAon(aon)) for (const id of grantOf(aon)?.[t.tier] ?? []) add(id, name);
  };
  for (const { aon, name, subclass } of active) {
    const g = grantOf(aon);
    for (const id of g?.initial ?? []) if ((g?.atLevel?.[id] ?? 0) <= level) add(id, name);
    if (subclass) {
      tierSpells(aon, name);
      for (const id of PSI_STANDARD[aon] ?? []) add(id, name);
    }
    const type = DEDICATION_INITIAL[aon];
    if (type) {
      for (const id of ctx.dedication) if (typeOfAon(id) === type) for (const x of grantOf(id)?.initial ?? []) add(x, name);
    }
  }
  for (const id of ctx.dedication) tierSpells(id, rules(`${typeOfAon(id)}:${id}`)?.name ?? id);
  const times = /* @__PURE__ */ new Map();
  for (const { aon, name, level: at } of [...active].sort((a, b) => Number(isAdvancedDomain(a.aon)) - Number(isAdvancedDomain(b.aon)))) {
    const own = new Set(Object.values(state.spellcasting.focus?.repertoire ?? {}).flat());
    const found = focusOptions(aon, ctx, /* @__PURE__ */ new Set([...granted.map((g) => g.id), ...isAdvancedDomain(aon) ? own : []]));
    if (!found) continue;
    const n = (times.get(aon) ?? 0) + 1;
    times.set(aon, n);
    const key = `focus-choice:${aon}${n > 1 ? `:${n}` : ""}`;
    used.add(key);
    const { options } = found;
    if (!options.length) continue;
    for (const id of options) if (!rules(id)) missing.add(id);
    if (found.auto && options.length === 1) {
      add(options[0], name);
      continue;
    }
    const raw = state.choices[key];
    const picked2 = raw && "id" in raw && options.includes(raw.id) ? raw.id : void 0;
    const fromList = picked2 ? void 0 : options.find((id) => listed2.has(focusName(rules(id)?.name ?? "")));
    const chosen = picked2 ?? fromList;
    if (fromList) listed2.delete(focusName(rules(fromList)?.name ?? ""));
    choices.push({ key, from: name, level: at, options, chosen, ...fromList ? { listed: true } : {} });
    if (chosen) add(chosen, name);
    else pending.push({ key, label: tr(`Magia de foco: ${name}`, `Focus spell: ${name}`), level: at, missing: 1 });
  }
  for (const { aon, name, level: at } of sources) {
    const remaster = aon && DIVERSE_MYSTERY[aon];
    if (remaster === void 0 || at > level) continue;
    const nameOf2 = (id) => rules(`mystery:${id}`)?.name ?? id;
    const own = new Set(sources.flatMap((x) => x.subclass && x.aon?.startsWith("mystery-") ? [nameOf2(x.aon)] : []));
    const mysteries = new Map(Object.entries(FOCUS_GRANTS).flatMap(([id, g]) => id.startsWith("mystery-") && !own.has(nameOf2(id)) ? [[nameOf2(id), g]] : []));
    const options = [...mysteries.values()].flatMap((g) => [...g.initial ?? [], ...g.advanced ?? []]).filter((id) => {
      const e = rules(id);
      return !e || e.remaster !== false === remaster;
    });
    const key = `focus-choice:${aon}`;
    used.add(key);
    const raw = state.choices[key];
    const chosen = raw && "id" in raw ? raw.id : void 0;
    choices.push({ key, from: name, level: at, options: [...new Set(options)], chosen });
    if (chosen) add(chosen, name);
    else pending.push({ key, label: tr(`Magia de foco: ${name}`, `Focus spell: ${name}`), level: at, missing: 1 });
  }
  for (const { aon, name, level: at } of sources) {
    const remaster = aon && PARALLEL_BREAKTHROUGH[aon];
    if (remaster === void 0 || at > level) continue;
    const own = new Set(sources.filter((x) => x.subclass && x.aon?.startsWith("conscious-mind-")).map((x) => x.aon));
    if (dedicationMind) own.add(dedicationMind);
    const options = Object.entries(FOCUS_GRANTS).filter(([id]) => id.startsWith("conscious-mind-") && !own.has(id) && rules(`conscious-mind:${id}`)?.remaster !== false === remaster).flatMap(([mind, g]) => [...(g.initial ?? []).filter((id) => !g.atLevel?.[id]), ...PSI_STANDARD[mind] ?? []]);
    for (const id of options) if (!rules(id)) missing.add(id);
    const key = `focus-choice:${aon}`;
    used.add(key);
    const raw = state.choices[key];
    const chosen = raw && "id" in raw ? raw.id : void 0;
    choices.push({ key, from: name, level: at, options, chosen });
    if (chosen) add(chosen, name);
    else pending.push({ key, label: tr(`Magia de foco: ${name}`, `Focus spell: ${name}`), level: at, missing: 1 });
  }
  const surface = dedicationMind ? (FOCUS_GRANTS[dedicationMind]?.initial ?? []).filter((id) => !FOCUS_GRANTS[dedicationMind]?.atLevel?.[id]) : [];
  const standard = dedicationMind ? PSI_STANDARD[dedicationMind] ?? [] : [];
  const picked = /* @__PURE__ */ new Set();
  for (const { aon, name, level: at } of sources) {
    const development = aon ? PSI_DEDICATION[aon] : void 0;
    if (development === void 0 || !standard.length || at > level) continue;
    const options = (development ? [...standard, ...surface] : standard).filter((id) => !picked.has(id));
    for (const id of options) if (!rules(id)) missing.add(id);
    const key = `focus-choice:${aon}`;
    used.add(key);
    const raw = state.choices[key];
    const direct = raw && "id" in raw && options.includes(raw.id) ? raw.id : void 0;
    const chosen = direct ?? options.find((id) => listed2.has(focusName(rules(id)?.name ?? "")));
    choices.push({ key, from: name, level: at, options, chosen, ...chosen && !direct ? { listed: true } : {} });
    if (chosen) {
      picked.add(chosen);
      add(chosen, name);
    } else pending.push({ key, label: tr(`Psi cantrip: ${name}`, `Psi cantrip: ${name}`), level: at, missing: 1 });
  }
  return { granted, choices };
}
var PSI_STANDARD = Object.fromEntries(Object.entries({
  1: [177, 334],
  2: [66, 142],
  3: [1539, 1565],
  4: [61, 190],
  5: [1528, 280],
  6: [1159, 1166],
  7: [1715, 1718],
  8: [1485, 1549],
  9: [1539, 1565],
  10: [1482, 1598],
  11: [1528, 1671],
  12: [2576, 2583]
}).map(([mind, ids]) => [`conscious-mind-${mind}`, ids.map((id) => `spell:spell-${id}`)]));
var PSI_DEDICATION = { "feat-8391": false, "feat-3736": false, "feat-8395": true, "feat-3740": true };
var focusName = (name) => name.replace(/\s*\(?\b(archetype|amped)\b\)?\s*$/i, "").trim().toLowerCase();
var PARALLEL_BREAKTHROUGH = { "feat-8323": true, "feat-3669": false };
var DIVERSE_MYSTERY = { "feat-6082": true, "feat-1505": false };
var TRADITIONS = ["arcane", "divine", "occult", "primal"];
var SKILL_TRADITION = { arcana: "arcane", nature: "primal", occultism: "occult", religion: "divine" };
var TRADITION_SKILL2 = Object.fromEntries(Object.entries(SKILL_TRADITION).map(([skill, t]) => [t, skill]));
var SPELLBOOK_CLASSES = /* @__PURE__ */ new Set(["wizard", "magus"]);
var AS_WIZARD = (cls) => cls.toLowerCase() === "spellshot" ? "wizard" : cls.toLowerCase();
var SUBCLASS_TRADITION = {
  "eidolon-12": "primal",
  "eidolon-13": "primal",
  "eidolon-14": "occult",
  "eidolon-15": "divine",
  "eidolon-16": "occult",
  "eidolon-17": "primal",
  "eidolon-18": "arcane",
  "eidolon-19": "divine",
  "eidolon-20": "occult",
  "eidolon-22": "primal",
  "eidolon-23": "arcane",
  "eidolon-24": "primal",
  "eidolon-25": "divine",
  "eidolon-26": "divine",
  "patron-26": "occult"
};
var TRADITION_ELSEWHERE = /* @__PURE__ */ new Set([DRACONIC, "eidolon-21"]);
function subclassTradition(entry2, state, slot) {
  const id = entry2.aon?.id ?? entry2.id.split(":")[1];
  if (id === "eidolon-7") return "arcane";
  if (id === "eidolon-21") {
    const chosen = state.companions?.find((c) => c.kind === "eidolon")?.choices.tradition;
    if (chosen && "value" in chosen && TRADITIONS.includes(chosen.value)) return chosen.value;
  }
  if (entry2.type === "bloodline") return bloodlineTradition(entry2, state.choices, slot);
  const alias = entry2.rules?.find((r) => r.path === "system.proficiencies.aliases.witch")?.value;
  if (TRADITIONS.includes(alias)) return alias;
  return SUBCLASS_TRADITION[id];
}
var STUDIOUS_LEVELS = [7, 11, 13];
var STUDIOUS_ALL = [1541, 1553, 1534];
var STUDIOUS_SPELLS = {
  "hybrid-study-7": [1756, 1753, 1026],
  "hybrid-study-8": [2045, 2374, 1636],
  "hybrid-study-9": [1756, 1443, 1732],
  "hybrid-study-10": [1514, 1506, 1636],
  "hybrid-study-11": [1455, 1544, 1724],
  "hybrid-study-12": [1651, 2860, 1610],
  "hybrid-study-13": [1717, 1753, 1732],
  "hybrid-study-14": [1617, 1677, 1532],
  "hybrid-study-15": [1455, 1997, 1732],
  "hybrid-study-16": [1515, 1506, 2024]
};
for (const n of [1, 2, 3, 4, 5]) STUDIOUS_SPELLS[`hybrid-study-${n}`] = STUDIOUS_SPELLS[`hybrid-study-${n + 9}`];
var PATRON_SPELLS = {
  "patron-12": [1470],
  "patron-13": [1658],
  "patron-14": [1513],
  "patron-15": [1550],
  "patron-16": [1709],
  "patron-17": [1524],
  "patron-18": [1694, 1705],
  "patron-19": [1513],
  "patron-20": [1500, 1547],
  "patron-21": [1542],
  "patron-23": [1986],
  "patron-24": [2363],
  "patron-25": [1675],
  "patron-26": [1470],
  "patron-27": [1975],
  "patron-28": [1626],
  "patron-29": [1470]
};
var CANTRIP_EXPANSION = /* @__PURE__ */ new Set(["feat-183", "feat-4580"]);
var FEAT_SLOTS = {
  // Cantrip Expansion (Player Core pg. 101): "You can prepare two additional cantrips each day" ou "Add two additional cantrips".
  "feat-183": [0, 2],
  "feat-4580": [0, 2],
  // "You gain an additional 10th-rank spell slot": Perfect Encore (Player Core pg. 107), Maker of Miracles (pg. 121),
  // Hierophant's Power (pg. 135), Patron's Truth (pg. 191), Archwizard's Might (pg. 205), Oracular Providence e Bloodline
  // Perfection (Player Core 2 pp. 143 e 157), Mind over Matter (Dark Archive Remastered pg. 29), Mortem Ultimatum (Impossible Magic pg. 41).
  ...Object.fromEntries([212, 4638, 309, 4706, 353, 4765, 1591, 5022, 662, 5053, 1510, 6087, 631, 6125, 3695, 8349, 9165].map((n) => [`feat-${n}`, [10, 1]]))
};
var CONSCIOUS_SPECIALIZATION = /* @__PURE__ */ new Set(["feat-8340", "feat-3685"]);
var REPERTOIRE_PER_RANK = /* @__PURE__ */ new Set(["feat-6119", "feat-4633"]);
var SIGNATURE_EXTRA = { "feat-6109": { count: 2, maxRank: 3 } };
function deitySpells(names, byName, ref, warnings) {
  const legacyRefs = { Charm: "spell:spell-1463", Enthrall: "spell:spell-1516", Mislead: "spell:spell-1605" };
  return (names ?? []).flatMap((name) => {
    const id = byName?.(name)?.id ?? legacyRefs[name];
    if (id) return [id];
    warnings.push({ code: "DEITY_SPELL_UNKNOWN", level: "info", ref, message: tr(
      `Magia da divindade sem refer\xEAncia de cat\xE1logo: ${name}.`,
      `Deity spell without a catalog reference: ${name}.`
    ) });
    return [];
  });
}
function compileCasters(state, cls, ctx, pending, warnings, used) {
  const casting = cls?.class?.casting;
  if (!cls || !casting) return [];
  const row = ctx.table?.classes[cls.name];
  const animist = cls.name === "Animist";
  const type = animist ? "prepared" : casting.type;
  if (type === "mixed" || !type) {
    warnings.push({ code: "UNSUPPORTED_CASTING", level: "info", ref: "spells", message: tr(`Conjura\xE7\xE3o de ${cls.name} ainda n\xE3o calculada (preparado e repert\xF3rio juntos).`, `${cls.name} spellcasting is not calculated yet (prepared and repertoire together).`) });
    return [];
  }
  if (!row) {
    warnings.push({ code: "UNSUPPORTED_CASTING", level: "info", ref: "spells", message: tr(`Sem tabela de magias por dia para ${cls.name}.`, `No spell slot table for ${cls.name}.`) });
    return [];
  }
  const slug = cls.name.toLowerCase();
  const subclasses = ctx.subclasses ?? [];
  const options = casting.traditions;
  let tradition = options.length === 1 ? options[0] : subclasses.map((entry2) => subclassTradition(entry2, state, ctx.subclassSlots?.[entry2.id])).find((t) => t && options.includes(t)) ?? null;
  if (!tradition) {
    const key = "spell-tradition";
    used.add(key);
    const raw = state.choices[key];
    const chosen = raw && "value" in raw && TRADITIONS.includes(raw.value) ? raw.value : null;
    if (chosen && (!options.length || options.includes(chosen))) tradition = chosen;
    else if (!subclasses.some((e) => TRADITION_ELSEWHERE.has(e.aon?.id))) pending.push({ key, label: tr("Tradi\xE7\xE3o das magias (pela subclasse)", "Spell tradition (from the subclass)"), level: 1, missing: 1 });
  }
  used.add("spell-tradition");
  const attribute = casting.attribute ?? ctx.keyAttribute ?? "int";
  const battle = slug === "cleric" && subclasses.some((e) => e.id === BATTLE_CREED);
  const perDay = battle ? battleHarbingerSlots(ctx.level) : Array.from({ length: 11 }, (_, r) => {
    const n = row.perDay[String(ctx.level)]?.[r] ?? 0;
    return Array.isArray(n) ? n[0] : n;
  });
  const known = knownSpells(cls, type, tradition, perDay, ctx.level, battle ? "Divine Mysteries pg. 272" : row.source);
  const granted = [];
  if (type === "spontaneous") {
    for (const sub of ctx.subclasses ?? []) {
      for (const g of sub.grantedSpells ?? []) {
        if (g.tradition && g.tradition !== tradition) continue;
        if ((perDay[g.rank] ?? 0) <= 0) continue;
        granted.push({ id: `spell:${g.spell}`, rank: g.rank, from: sub.name });
      }
      const museSpell = MUSE_SPELLS[sub.aon?.id ?? ""];
      if (museSpell && !granted.some((g) => g.id === museSpell)) granted.push({ id: museSpell, rank: 1, from: sub.name });
      const variable = BLOODLINE_VARIABLE[sub.aon?.id ?? ""];
      if (!variable) continue;
      const raw = state.choices[`awarded:${sub.aon.id}/choice:${variable.flag}`];
      const byRank = raw && "value" in raw ? variable.byChoice[raw.value] : void 0;
      for (const [rank, id] of Object.entries(byRank ?? {})) {
        if ((perDay[Number(rank)] ?? 0) > 0) granted.push({ id: `spell:${id}`, rank: Number(rank), from: sub.name });
      }
    }
    if (slug === "bard" && (ctx.taken ?? []).some((e) => e.id === FACELESS_TRICKSTER)) granted.push(...facelessSpells(perDay));
    const access = [];
    for (const name of ctx.divineAccess?.spells ?? []) {
      const spell2 = ctx.spellByName?.(name);
      const rank = spell2?.level ?? 0;
      if (spell2 && (perDay[rank] ?? 0) > 0) access.push({ id: spell2.id, rank, from: ctx.divineAccess.deity });
      else if (!spell2) warnings.push({ code: "DEITY_SPELL_UNKNOWN", level: "info", ref: "spells:class", message: tr(
        `Magia da divindade sem refer\xEAncia de cat\xE1logo: ${name}.`,
        `Deity spell without a catalog reference: ${name}.`
      ) });
    }
    if (known?.perRank && GIFTS_IN_TABLE.has(cls.name.toLowerCase())) {
      for (const g of granted) known.perRank[g.rank] = Math.max(0, (known.perRank[g.rank] ?? 0) - 1);
    }
    for (const g of access) if (!granted.some((x) => x.id === g.id && x.rank === g.rank)) granted.push(g);
  }
  const book = known?.kind === "book" ? known : void 0;
  let restricted;
  const accessible = [];
  const school = subclasses.find((e) => e.type === "arcane-school");
  if (book && (school?.id === "arcane-school:arcane-school-21" || school?.id === "arcane-school:arcane-school-9")) {
    book.spells = (book.spells ?? 0) + 1;
    book.note = tr(
      "Sem curr\xEDculo: a magia de 1\xBA rank a mais da escola j\xE1 est\xE1 nesta conta. Drain Bonded Item: uma vez por dia para cada rank de magia que voc\xEA conjura.",
      "No curriculum: the school's extra 1st-rank spell is already in this count. Drain Bonded Item: once per day for each rank of spell you can cast."
    );
  } else if (book && school && !school.curriculum?.length) book.note = void 0;
  if (slug === "wizard" && book) {
    const slots = Array(11).fill(0);
    slots[1] = (book.spells ?? 0) - 2 * (ctx.level - 1);
    for (let level = 2; level <= ctx.level; level++) {
      const day = row.perDay[String(level)] ?? [];
      const top = day.reduce((highest, value, rank) => Number(value) > 0 ? rank : highest, 0);
      if (top > 0) slots[top] += 2;
    }
    book.learnSlots = slots;
  }
  if (slug === "wizard" && book && school?.curriculum?.length) {
    const optionsByRank = Object.fromEntries(school.curriculum.map(({ rank, spells }) => [rank, spells.map((id) => `spell:${id}`)]));
    const learnByRank = { 1: 2 };
    for (const [r, n] of perDay.entries()) if (r > 1 && r < 10 && n > 0) learnByRank[r] = 1;
    book.curriculum = { ids: Object.values(optionsByRank).flat(), spells: Object.values(learnByRank).reduce((a, b) => a + b, 0), learnByRank, optionsByRank };
    const eligible = Object.fromEntries(perDay.map((_, r) => [r, r === 0 ? optionsByRank[0] ?? [] : Object.entries(optionsByRank).filter(([rank]) => Number(rank) > 0 && Number(rank) <= r).flatMap(([, ids]) => ids)]));
    accessible.push(...book.curriculum.ids);
    restricted = { kind: "curriculum", perDay: perDay.map((n, r) => n > 0 && r < 10 && eligible[r].length ? 1 : 0), optionsByRank: eligible };
  }
  let patronChoice;
  if (slug === "witch" && ctx.classArchetype === SENESCHAL) {
    if (book) {
      book.spells = (book.spells ?? 0) + 1;
      book.note = tr(
        "Uma das magias de 1\xBA rank \xE9 a que o familiar aprende no lugar da li\xE7\xE3o do patrono (comum, \xE0 sua escolha).",
        "One of the 1st-rank spells is the one your familiar learns instead of your patron's lesson (common, your choice)."
      );
    }
  } else if (slug === "witch") {
    const patron = subclasses.find((e) => e.type === "patron");
    const options2 = (PATRON_SPELLS[patron?.aon?.id ?? ""] ?? []).map((id) => `spell:spell-${id}`);
    if (patron && options2.length) {
      const key = `spells:class:patron:${patron.id}`;
      used.add(key);
      const raw = state.choices[key];
      const id = options2.length === 1 ? options2[0] : raw && "id" in raw && options2.includes(raw.id) ? raw.id : void 0;
      if (options2.length > 1) patronChoice = { key, options: options2, chosen: id, from: patron.name };
      if (id) granted.push({ id, rank: 1, from: patron.name });
      else pending.push({ key, label: tr("Magia da li\xE7\xE3o do patrono", "Patron lesson spell"), level: 1, missing: 1 });
    }
  }
  granted.push(...ctx.taught ?? []);
  if (slug === "necromancer") {
    granted.push({ id: "spell:spell-1552", rank: 1, from: cls.name });
    if (book) book.spells = (book.spells ?? 1) - 1;
    const own = new Set((state.spellcasting?.class?.spellbook ?? []).map((id) => ctx.spells?.(id)?.id ?? id));
    granted.push(...dirgeSpells((ctx.taken ?? []).map((e) => ({ id: e.aon?.id ?? "", name: e.name })), perDay, own));
  }
  if (slug === "magus") {
    const own = new Set((state.spellcasting?.class?.spellbook ?? []).map((id) => ctx.spells?.(id)?.id ?? id));
    const study = subclasses.find((e) => e.type === "hybrid-study");
    STUDIOUS_LEVELS.forEach((at, i) => {
      if (ctx.level < at) return;
      for (const [n, from] of [[STUDIOUS_ALL[i], "Studious Spells"], [STUDIOUS_SPELLS[study?.aon?.id ?? ""]?.[i], study?.name]]) {
        const id = `spell:spell-${n}`;
        if (n && from && !own.has(id)) granted.push({ id, rank: i + 2, from });
      }
    });
  }
  if (slug === "cleric") {
    accessible.push(...deitySpells(ctx.deity?.deity?.clericSpells, ctx.spellByName, "spells:class", warnings));
  }
  if (slug === "sorcerer" && (ctx.taken ?? []).some((e) => e.aon?.id === "feat-1177")) {
    accessible.push(...deitySpells(ctx.deity?.deity?.clericSpells, ctx.spellByName, "spells:class", warnings));
  }
  const added = (ctx.taken ?? []).filter((e) => LIST_ADDITIONS[e.aon?.id ?? ""] && e.traits?.includes(cls.name));
  accessible.push(...added.flatMap((e) => LIST_ADDITIONS[e.aon.id]));
  if (restricted) for (const [r, count] of restricted.perDay.entries()) perDay[r] += count;
  for (const id of new Set((ctx.taken ?? []).map((e) => e.aon?.id ?? ""))) {
    const [rank, extra] = FEAT_SLOTS[id] ?? [];
    if (rank === void 0 || !extra || !perDay[rank]) continue;
    perDay[rank] += extra;
    if (rank === 0 && known?.perRank) known.perRank[0] += extra;
  }
  if (animist && ctx.level >= 20 && (ctx.taken ?? []).some((e) => e.aon?.id === TRUE_CHANNEL)) perDay[10] = 1;
  if ((ctx.taken ?? []).some((e) => e.aon?.id === GIFTED_POWER) && slug === "oracle") addGiftedPower(perDay);
  if (slug === "necromancer") addDirgeSlots(new Set((ctx.taken ?? []).map((e) => e.aon?.id ?? "")), perDay);
  if ((ctx.taken ?? []).some((e) => CONSCIOUS_SPECIALIZATION.has(e.aon?.id ?? ""))) {
    for (let r = 1; r <= (ctx.level >= 18 ? 5 : 4); r++) if (perDay[r]) perDay[r]++;
  }
  if (known?.perRank && (ctx.taken ?? []).some((e) => REPERTOIRE_PER_RANK.has(e.aon?.id ?? ""))) {
    for (const [rank, n] of perDay.entries()) if (rank > 0 && n > 0) known.perRank[rank] = (known.perRank[rank] ?? 0) + 1;
  }
  const bonus = state.spellcasting?.class?.bonusSlots ?? {};
  for (const [rank, extra] of Object.entries(bonus)) perDay[Number(rank)] = (perDay[Number(rank)] ?? 0) + extra;
  const prof = ctx.spellRank > 0 ? ctx.level + 2 * ctx.spellRank : 0;
  const caster = {
    key: "class",
    name: cls.name,
    tradition,
    type,
    attribute,
    rank: ctx.spellRank,
    perDay,
    dc: 10 + prof + ctx.mod[attribute],
    attack: prof + ctx.mod[attribute],
    spellbook: type === "prepared" && SPELLBOOK_CLASSES.has(slug),
    source: row.source,
    known,
    ...granted.length ? { granted } : {},
    restricted,
    accessible,
    patronChoice,
    ...subclasses.some((e) => FEY_EIDOLONS.has(e.id)) ? { accessTraits: FEY_GIFT } : {},
    ...slug === "oracle" && (ctx.taken ?? []).some((e) => e.aon?.id === MYSTERIOUS_REPERTOIRE) ? { offList: 1 } : {},
    ...added.length ? { accessFrom: added.map((e) => e.name).join(", ") } : {}
  };
  const signatureFeature = cls.class?.features?.find((f) => /signature spells/i.test(f.name));
  const signatureLevel = signatureFeature?.level ?? 3;
  if (caster.type === "spontaneous" && ctx.level >= signatureLevel) {
    caster.signatureRanks = castableRanks(caster);
    caster.signatureExtra = (ctx.taken ?? []).map((e) => SIGNATURE_EXTRA[e.aon?.id ?? ""]).find(Boolean);
    caster.signatureAll = /unlimited signature/i.test(signatureFeature?.name ?? "") || (ctx.taken ?? []).some((e) => e.id === ALL_SIGNATURE) || void 0;
    resolveSignatures(caster, state, ctx.spells, warnings, caster.signatureAll);
    fixSignatures(caster, ctx.spells);
  }
  const font = battle ? battleFont(caster, ctx.level, warnings) : slug === "cleric" ? divineFont(caster, state, ctx.deity, ctx.level, ctx.taken ?? [], ctx.spells, pending, warnings, used) : void 0;
  if (animist) {
    const apparition = {
      ...caster,
      key: APPARITION_CASTER,
      name: "Animist Apparition",
      type: "spontaneous",
      accessible: [],
      perDay: Array.from({ length: 11 }, (_, rank) => {
        const cell = row.perDay[String(ctx.level)]?.[rank];
        return Array.isArray(cell) ? cell[1] ?? 0 : rank === 10 && ctx.level >= 19 ? 1 : 0;
      }),
      known: {
        kind: "repertoire",
        name: tr("Repert\xF3rio das apari\xE7\xF5es", "Apparition repertoire"),
        source: "War of Immortals pg. 10\u201311",
        perRank: Array(11).fill(0),
        note: tr("As apari\xE7\xF5es sintonizadas concedem o repert\xF3rio. Todas as suas magias de rank podem ser elevadas a qualquer rank de espa\xE7o de apari\xE7\xE3o superior.", "Attuned apparitions grant the repertoire. Their ranked spells can be heightened to any higher apparition slot rank.")
      }
    };
    const repertoire = /* @__PURE__ */ new Map();
    for (const sub of subclasses.filter((entry2) => entry2.type === "apparition")) {
      const data = apparitionData(sub);
      if (!data) {
        warnings.push({ code: "APPARITION_DATA", level: "warn", ref: `spells:${APPARITION_CASTER}`, message: tr(
          `O cat\xE1logo ainda n\xE3o tem as magias de ${sub.name}.`,
          `The catalog does not yet have spell data for ${sub.name}.`
        ) });
        continue;
      }
      for (const [rank, spell2] of data.spells.entries()) {
        if (!apparition.perDay[rank]) continue;
        const id = apparitionSpellId(spell2);
        if (!repertoire.has(id)) repertoire.set(id, { id, rank, from: sub.name });
      }
    }
    for (const t of ctx.taken ?? []) for (const { spell: spell2, rank } of APPARITION_FEAT_SPELLS[t.aon?.id ?? ""] ?? []) {
      const id = apparitionSpellId(spell2);
      if (apparition.perDay[rank] && !repertoire.has(id)) repertoire.set(id, { id, rank, from: t.name });
    }
    if (apparition.perDay[10] && repertoire.size) {
      const id = apparitionSpellId(1446);
      repertoire.set(id, { id, rank: 10, from: "Supreme Incarnation" });
    }
    apparition.granted = [...repertoire.values()];
    apparition.signatures = apparition.granted.filter((g) => g.rank > 0 && g.rank < 10).map((g) => ({
      id: g.id,
      learnedRank: g.rank,
      ranks: castableRanks(apparition).filter((r) => r >= g.rank)
    }));
    return [caster, apparition];
  }
  return font ? [caster, font] : [caster];
}
function castableRanks(caster) {
  return caster.perDay.flatMap((n, rank) => n > 0 && rank > 0 ? [rank] : []);
}
var FACELESS = "Faceless Trickster";
var facelessSpells = (perDay) => FACELESS_SPELLS.filter((s) => perDay[s.rank] > 0).map((s) => ({ ...s, from: FACELESS }));
function fixSignatures(caster, spells) {
  if (caster.signatureAll) return;
  const fixed = (caster.granted ?? []).filter((g) => g.from === FACELESS);
  if (!fixed.length) return;
  caster.signatures = [...caster.signatures ?? [], ...fixed.map((g) => ({
    id: g.id,
    learnedRank: g.rank,
    fixed: true,
    ranks: castableRanks(caster).filter((r) => r >= (spells?.(g.id)?.spell?.rank ?? g.rank))
  }))];
}
function resolveSignatures(caster, state, spells, warnings, unlimited = false) {
  const choices = state.spellcasting?.[caster.key];
  if (!unlimited && choices?.signature === void 0) return;
  const rankMap = /* @__PURE__ */ new Map();
  for (const rank of caster.signatureRanks ?? castableRanks(caster)) {
    rankMap.set(rank, [...choices?.repertoire?.[rank] ?? [], ...(caster.granted ?? []).filter((g) => g.rank === rank).map((g) => g.id)]);
  }
  const fixed = new Set((caster.granted ?? []).filter((g) => g.from === FACELESS).map((g) => g.id));
  const ids = unlimited ? [...rankMap.values()].flat() : (choices?.signature ?? []).filter((id) => !fixed.has(id));
  caster.signatures = [];
  const used = /* @__PURE__ */ new Set();
  for (const id of new Set(ids)) {
    const entry2 = spells?.(id);
    const own = [...rankMap].find(([rank, list]) => list.includes(id) && (caster.signatureCount !== void 0 || unlimited || !used.has(rank)))?.[0];
    const spare = own === void 0 && caster.signatureExtra && caster.signatures.filter((s) => s.extra).length < caster.signatureExtra.count ? [...rankMap].find(([rank, list]) => list.includes(id) && (entry2?.spell?.rank ?? entry2?.level ?? rank) <= caster.signatureExtra.maxRank)?.[0] : void 0;
    const learned = own ?? spare;
    const max = caster.signatureCount ?? Infinity;
    if (!learned || caster.signatures.length >= max) {
      warnings.push({ code: "SIGNATURE_INVALID", level: "warn", ref: `spells:${caster.key}:signature`, message: tr(
        "H\xE1 uma assinatura sem vaga ou fora do repert\xF3rio neste n\xEDvel.",
        "A signature spell has no available choice or is outside the repertoire at this level."
      ) });
      continue;
    }
    used.add(learned);
    caster.signatures.push({ id, learnedRank: learned, ranks: castableRanks(caster).filter((r) => r >= (entry2?.spell?.rank ?? entry2?.level ?? learned)), ...own === void 0 ? { extra: true } : {} });
  }
}
function battleHarbingerSlots(level) {
  const perDay = Array(11).fill(0);
  perDay[0] = 5;
  if (level <= 4) {
    perDay[1] = level === 1 ? 1 : 2;
    if (level >= 3) perDay[2] = level === 3 ? 1 : 2;
    return perDay;
  }
  const top = Math.min(9, Math.ceil(level / 2));
  perDay[top] = 2;
  perDay[top - 1] = 2;
  return perDay;
}
function battleFont(caster, level, warnings) {
  const rank = castableRanks(caster).at(-1);
  if (!rank) return;
  const count = level >= 15 ? 6 : level >= 5 ? 5 : 4;
  const perDay = caster.perDay.map((_, r) => r === rank ? count : 0);
  const allowed = ["spell:spell-1447", "spell:spell-1451"];
  warnings.push({ code: "UNSUPPORTED_EFFECT", level: "info", ref: "spells:class:font", message: tr(
    "Battle font: as auras de batalha (bane e bless) usam a CD de classe, n\xE3o a de magia (Divine Mysteries pg. 272).",
    "Battle font: battle auras (bane and bless) use your class DC, not your spell DC (Divine Mysteries pg. 272)."
  ) });
  return {
    key: "class:font",
    name: "Battle Font",
    attribute: caster.attribute,
    tradition: caster.tradition,
    type: "prepared",
    spellbook: false,
    rank: caster.rank,
    dc: caster.dc,
    attack: caster.attack,
    perDay,
    source: "Divine Mysteries pg. 272",
    restricted: { kind: "font", perDay, optionsByRank: { [rank]: allowed } },
    accessible: allowed
  };
}
function divineFont(caster, state, deity, level, taken, spells, pending, warnings, used) {
  const key = "class-divine-font";
  const raw = state.choices[key];
  const ids = { heal: "spell:spell-1554", harm: "spell:spell-1552" };
  const options = (deity?.deity?.font ?? []).filter((f) => f === "heal" || f === "harm");
  const imported = raw && "value" in raw && (raw.value === "heal" || raw.value === "harm") ? raw.value : void 0;
  const customDeity = String(state.origin?.deity ?? "").startsWith("custom:");
  if (!deity?.deity && imported && (customDeity || Object.values(state.spellcasting?.["class:font"]?.prepared ?? {}).flat().some(
    (id) => id === ids[imported] || spells?.(id)?.name.toLowerCase() === imported
  ))) {
    options.push(imported);
    warnings.push({ code: "SPELL_FONT_IMPORTED", level: "info", ref: "spells:class:font", message: tr(
      "Fonte preservada da ficha importada. Confira a divindade com o GM.",
      "Font preserved from the imported sheet. Check the deity with your GM."
    ) });
  }
  if (!options.length) return;
  used.add(key);
  const chosen = options.length === 1 ? options[0] : raw && "value" in raw ? options.find((option) => option === raw.value) : void 0;
  caster.fontChoice = { key, options, chosen };
  if (!chosen) {
    pending.push({ key, label: tr("Fonte Divina", "Divine Font"), level: 1, missing: 1 });
    return;
  }
  const rank = castableRanks(caster).at(-1);
  if (!rank) return;
  const count = level >= 15 ? 6 : level >= 5 ? 5 : 4;
  const perDay = caster.perDay.map((_, r) => r === rank ? count : 0);
  const versatile = taken.some((feat) => feat.name === "Versatile Font") && options.length === 2;
  const allowed = versatile ? options.map((f) => ids[f]) : [ids[chosen]];
  return {
    key: "class:font",
    name: "Cleric Font",
    attribute: caster.attribute,
    tradition: caster.tradition,
    type: "prepared",
    spellbook: false,
    rank: caster.rank,
    dc: caster.dc,
    attack: caster.attack,
    perDay,
    source: "Player Core pg. 109",
    restricted: { kind: "font", perDay, optionsByRank: { [rank]: allowed } },
    automaticPrepared: versatile ? void 0 : { [rank]: Array.from({ length: count }, () => ids[chosen]) },
    accessible: allowed
  };
}
function heightenGain(spell2, rank) {
  const base2 = spell2.spell?.rank ?? spell2.level ?? 1;
  const entries = spell2.spell?.heighten ?? [];
  if (spell2.spell?.cantrip || rank <= base2 || !entries.length) return null;
  const steps2 = entries.flatMap((h) => {
    const m = /^\+(\d+)$/.exec(h);
    return m ? [Number(m[1])] : [];
  });
  const fixed = entries.flatMap((h) => {
    const m = /^(\d+)(?:st|nd|rd|th)$/.exec(h);
    return m ? [Number(m[1])] : [];
  });
  const gains = steps2.some((n) => rank - base2 >= n) || fixed.some((r) => r <= rank);
  const nexts = [...steps2.map((n) => base2 + n * (Math.floor((rank - base2) / n) + 1)), ...fixed.filter((r) => r > rank)].filter((r) => r <= 10);
  return { gains, next: nexts.length ? Math.min(...nexts) : void 0 };
}
var offTradition = (caster, spell2) => !onSpellList(caster, spell2);
function onSpellList(caster, spell2) {
  const lists = (spell2.spell?.traditions ?? []).map((t) => t.toLowerCase());
  const extra = caster.accessTraits;
  return !caster.tradition || lists.includes(caster.tradition) || !!caster.accessible?.includes(spell2.id) || !!extra && lists.includes(extra.tradition) && !!spell2.traits?.some((t) => extra.traits.includes(t.toLowerCase()));
}
function checkSpellChoices(state, casters, spells, pending, warnings, level = 1) {
  for (const caster of casters) {
    const choices = state.spellcasting?.[caster.key] ?? {};
    const lists = caster.type === "spontaneous" ? choices.repertoire ?? {} : caster.automaticPrepared ?? choices.prepared ?? {};
    const bookIds = /* @__PURE__ */ new Set([...choices.spellbook ?? [], ...(caster.granted ?? []).map((g) => g.id)]);
    const curriculumKey = `${caster.key}:curriculum`;
    const curriculum = state.spellcasting[curriculumKey]?.prepared ?? {};
    let offList = 0;
    for (let rank = 0; rank <= 10; rank++) {
      const slots = (caster.perDay[rank] ?? 0) - (caster.restricted?.kind === "curriculum" ? caster.restricted.perDay[rank] ?? 0 : 0);
      const chosen = lists[String(rank)] ?? [];
      const ref = `spells:${caster.key}:${rank}`;
      const unique = new Set(chosen.map((id) => spells(id)?.id ?? id));
      const noDuplicates = rank === 0 || caster.type === "spontaneous";
      if (noDuplicates && unique.size < chosen.length) warnings.push({ code: "SPELL_DUPLICATE", level: "warn", ref, message: tr(
        "A mesma magia aparece mais de uma vez neste rank.",
        "The same spell appears more than once at this rank."
      ) });
      if (caster.type === "prepared" && chosen.length > slots) warnings.push({ code: "SPELL_PREPARED_SIZE", level: "warn", ref, message: tr(
        `${chosen.length} prepara\xE7\xF5es para ${slots} vagas.`,
        `${chosen.length} preparations for ${slots} slots.`
      ) });
      const restricted = caster.restricted?.kind === "curriculum" ? caster.restricted : void 0;
      const restrictedCount = restricted?.perDay[rank] ?? 0;
      const restrictedChoices = curriculum[rank] ?? [];
      const restrictedRef = `spells:${curriculumKey}:${rank}`;
      if (restrictedChoices.length < restrictedCount) pending.push({
        key: restrictedRef,
        label: rank ? tr(`Preparar magia da escola, rank ${rank}`, `Prepare school spell, rank ${rank}`) : tr("Preparar truque da escola", "Prepare school cantrip"),
        level,
        missing: restrictedCount - restrictedChoices.length
      });
      if (restrictedChoices.length > restrictedCount || restrictedChoices.some((id) => !restricted?.optionsByRank[rank]?.includes(spells(id)?.id ?? id))) {
        warnings.push({ code: "SPELL_CURRICULUM", level: "warn", ref: restrictedRef, message: tr(
          "Confira as vagas e a lista do curr\xEDculo para este rank.",
          "Check the curriculum slots and spell list for this rank."
        ) });
      }
      for (const id of restrictedChoices) if (!bookIds.has(id) && spells(id)) warnings.push({ code: "SPELL_NOT_KNOWN", level: "warn", ref: restrictedRef, message: tr(
        `${spells(id)?.name} ainda n\xE3o est\xE1 no grim\xF3rio.`,
        `${spells(id)?.name} is not in the spellbook yet.`
      ) });
      const filled = rank === 0 ? unique.size : chosen.length;
      if (caster.type === "prepared" && slots > filled) {
        pending.push({ key: `spells:${caster.key}:${rank}`, label: tr(`${caster.name}: magias de rank ${rank}`, `${caster.name}: rank ${rank} spells`), level, missing: slots - filled });
      }
      for (const id of chosen) {
        const spell2 = spells(id);
        if (!spell2) continue;
        const sr = spell2.spell?.rank ?? spell2.level ?? 0;
        const cantrip = spell2.spell?.cantrip ?? false;
        if (rank === 0 !== cantrip || rank > 0 && sr > rank) {
          warnings.push({ code: "SPELL_RANK", level: "warn", ref: `spells:${caster.key}:${rank}`, message: tr(`${spell2.name} n\xE3o cabe no rank ${rank}.`, `${spell2.name} does not fit rank ${rank}.`) });
        }
        const gain = heightenGain(spell2, rank);
        if (gain && !gain.gains) {
          warnings.push({ code: "HEIGHTEN_NO_GAIN", level: "info", ref: `spells:${caster.key}:${rank}`, message: tr(
            `${spell2.name} no rank ${rank} n\xE3o ganha nada da eleva\xE7\xE3o${gain.next ? ` (o pr\xF3ximo ganho \xE9 no rank ${gain.next})` : ""}; o rank da magia sobe mesmo assim (Player Core pg. 297).`,
            `${spell2.name} at rank ${rank} gets nothing from heightening${gain.next ? ` (the next benefit is at rank ${gain.next})` : ""}; the spell's rank still rises (Player Core pg. 297).`
          ) });
        }
        const granted = caster.granted?.some((g) => g.id === spell2.id && (caster.type === "prepared" || g.rank === rank));
        if (caster.known?.kind === "book" && !bookIds.has(id) && !bookIds.has(spell2.id)) warnings.push({
          code: "SPELL_NOT_KNOWN",
          level: "warn",
          ref,
          message: tr(
            `${spell2.name} ainda n\xE3o est\xE1 em ${caster.known.name}.`,
            `${spell2.name} is not in ${caster.known.name} yet.`
          )
        });
        if (caster.restricted?.kind === "font" && !caster.restricted.optionsByRank[rank]?.includes(spell2.id)) warnings.push({
          code: "SPELL_FONT",
          level: "warn",
          ref,
          message: tr("Esta magia n\xE3o cabe na Fonte Divina.", "This spell does not fit the Divine Font.")
        });
        if (!granted && offTradition(caster, spell2) && ++offList > (caster.offList ?? 0)) {
          warnings.push({ code: "SPELL_TRADITION", level: "warn", ref: `spells:${caster.key}:${rank}`, message: tr(`${spell2.name} n\xE3o \xE9 da tradi\xE7\xE3o ${caster.tradition}.`, `${spell2.name} is not on the ${caster.tradition} list.`) });
        }
      }
    }
    if (caster.key === "archetype:bloodrager") {
      const cantrips = lists["0"] ?? [];
      if (cantrips.length < 2) pending.push({ key: "spells:archetype:bloodrager:0", label: tr("Truques de Bloodrager", "Bloodrager cantrips"), level: 2, missing: 2 - cantrips.length });
      if (cantrips.length > 2 || !cantrips.some((id) => spells(id)?.traits?.includes("Attack"))) {
        warnings.push({ code: "BLOODRAGER_CANTRIPS", level: "warn", ref: "spells", message: tr(
          "Escolha dois truques de Bloodrager e confira se pelo menos um exige uma rolagem de ataque de magia.",
          "Choose two Bloodrager cantrips and check that at least one requires a spell attack roll."
        ) });
      }
    } else if (caster.type === "spontaneous" && caster.known?.perRank) {
      for (let rank = 0; rank <= 10; rank++) {
        const want = caster.known.perRank[rank] ?? 0;
        const have = new Set((lists[String(rank)] ?? []).map((id) => spells(id)?.id ?? id).filter((id) => !caster.granted?.some((g) => g.id === id && g.rank === rank))).size;
        if (have < want) pending.push({ key: `spells:${caster.key}:${rank}`, label: tr(
          `${caster.name}: repert\xF3rio de rank ${rank}`,
          `${caster.name}: rank ${rank} repertoire`
        ), level, missing: want - have });
        if (have > want) warnings.push({ code: "REPERTOIRE_SIZE", level: "info", ref: `spells:${caster.key}:${rank}`, message: tr(`${caster.name}: ${have} magias de rank ${rank} no repert\xF3rio; a tabela d\xE1 ${want}. Confira se o resto vem de talento ou da subclasse.`, `${caster.name}: ${have} rank ${rank} spells in the repertoire; the table gives ${want}. Check that the rest come from a feat or the subclass.`) });
      }
    } else if (caster.type === "spontaneous") {
      warnings.push({ code: "REPERTOIRE_SIZE", level: "info", ref: `spells:${caster.key}`, message: tr(`${caster.name}: o tamanho do repert\xF3rio por rank ainda n\xE3o \xE9 conferido (veja a tabela da classe).`, `${caster.name}: repertoire size per rank is not checked yet (see the class table).`) });
    }
    if (caster.signatureCount !== void 0) {
      const missing = caster.signatureCount - (caster.signatures?.filter((s) => !s.fixed).length ?? 0);
      if (missing > 0) pending.push({ key: `spells:${caster.key}:signature`, label: tr("Magias de assinatura", "Signature spells"), level, missing });
    } else if (caster.signatureRanks && !caster.signatureAll) {
      for (const rank of caster.signatureRanks) if (!caster.signatures?.some((entry2) => entry2.learnedRank === rank && !entry2.fixed)) pending.push({
        key: `spells:${caster.key}:signature:${rank}`,
        label: tr(`Assinatura de rank ${rank}`, `Rank ${rank} signature spell`),
        level,
        missing: 1
      });
      const spare = (caster.signatureExtra?.count ?? 0) - (caster.signatures?.filter((s) => s.extra).length ?? 0);
      if (spare > 0) pending.push({ key: `spells:${caster.key}:signature:extra`, label: tr("Assinaturas extras", "Extra signature spells"), level, missing: spare });
    }
    const counts = bookCounts(caster, choices, spells);
    if (counts && caster.known) {
      const known = caster.known;
      for (const c of counts.curriculum) {
        if (!c.options) warnings.push({
          code: "SPELL_CURRICULUM_DATA",
          level: "info",
          ref: `spells:${caster.key}:book:curriculum:${c.rank}`,
          message: tr(`O cat\xE1logo ainda n\xE3o lista o curr\xEDculo de rank ${c.rank}.`, `The catalog does not list the rank ${c.rank} curriculum yet.`)
        });
        else if (c.have < c.want) pending.push({
          key: `spells:${caster.key}:book:curriculum:${c.rank}`,
          label: tr(`${known.name}: magias da escola, rank ${c.rank}`, `${known.name}: school spells, rank ${c.rank}`),
          level,
          missing: c.want - c.have
        });
      }
      for (const [key, have, want] of [
        ["cantrips", counts.cantrips, known.cantrips ?? 0],
        ["spells", counts.credited, known.spells ?? 0]
      ]) if (have < want) pending.push({
        key: `spells:${caster.key}:book:${key}`,
        label: key === "spells" && counts.neededRank ? tr(
          `${known.name}: aprender magias de rank ${counts.neededRank} ou menor`,
          `${known.name}: learn spells of rank ${counts.neededRank} or lower`
        ) : key === "cantrips" ? tr(`${known.name}: truques`, `${known.name}: cantrips`) : tr(`${known.name}: magias`, `${known.name}: spells`),
        level,
        missing: want - have
      });
      if (counts.cantrips > (known.cantrips ?? 0) || counts.leveled > (known.spells ?? 0)) {
        warnings.push({ code: "SPELLBOOK_SIZE", level: "info", ref: `spells:${caster.key}`, message: tr(
          `${known.name}: ${counts.cantrips} truques e ${counts.leveled} magias; a regra d\xE1 ${known.cantrips} e ${known.spells}. O resto precisa vir de Aprender Magia, talento ou subclasse.`,
          `${known.name}: ${counts.cantrips} cantrips and ${counts.leveled} spells; the rule gives ${known.cantrips} and ${known.spells}. The rest must come from Learn a Spell, a feat or the subclass.`
        ) });
      }
    }
  }
  orphanSpellChoices(state, casters, spells, warnings);
  checkFieldMismatch(state, casters, warnings);
}
function bookCounts(caster, choices, spells) {
  const known = caster.known;
  if (known?.kind !== "book") return void 0;
  const book = [...new Set((choices.spellbook ?? []).map((id) => spells(id)?.id ?? id))].filter((id) => !caster.granted?.some((g) => g.id === id));
  const cantrips = book.filter((id) => spells(id)?.spell?.cantrip).length;
  const fromCurriculum = /* @__PURE__ */ new Set();
  const curriculum = [];
  for (const [rank, want] of Object.entries(known.curriculum?.learnByRank ?? {})) {
    const options = known.curriculum?.optionsByRank[Number(rank)] ?? [];
    const matching = book.filter((id) => options.includes(id) && !fromCurriculum.has(id));
    const have = matching.length;
    const ids = matching.slice(0, want);
    for (const id of ids) fromCurriculum.add(id);
    curriculum.push({ rank: Number(rank), have, want, options: options.length, ids });
  }
  const leveled = book.length - cantrips - fromCurriculum.size;
  let credited = leveled;
  let neededRank = 0;
  const learned = [];
  if (known.learnSlots) {
    const byRank = Array(11).fill(0);
    for (const id of book) {
      const entry2 = spells(id);
      const rank = entry2?.spell?.rank;
      if (!fromCurriculum.has(id) && !entry2?.spell?.cantrip && rank && rank <= 10) byRank[rank]++;
    }
    let available = 0;
    credited = 0;
    for (const [rank, slots] of known.learnSlots.entries()) {
      available += byRank[rank];
      const have = Math.min(available, slots);
      credited += have;
      available -= have;
      if (slots) learned.push({ rank, have, want: slots });
      if (!neededRank && have < slots) neededRank = rank;
    }
  }
  return { total: book.length, cantrips, leveled, curriculum, credited, neededRank, learned };
}
function orphanSpellChoices(state, casters, spells, warnings) {
  const live = new Set(casters.map((c) => c.key));
  for (const [key, c] of Object.entries(state.spellcasting ?? {})) {
    if (!key.startsWith("archetype:") || live.has(key)) continue;
    const ids = [...Object.values(c.repertoire ?? {}).flat(), ...Object.values(c.prepared ?? {}).flat(), ...c.spellbook ?? [], ...c.signature ?? []];
    if (!ids.length || ids.some((id) => !spells(id))) continue;
    const names = [...new Set(ids)].slice(0, 4).map((id) => spells(id)?.name ?? id).join(", ");
    warnings.push({ code: "SPELL_ORPHAN", level: "warn", ref: `spells:orphan:${key}`, message: tr(
      `H\xE1 ${ids.length} magia(s) guardadas para uma fonte que o personagem n\xE3o tem mais (${key}): ${names}. Elas voltam se a fonte voltar; sen\xE3o, remova.`,
      `${ids.length} spell(s) are stored for a source the character no longer has (${key}): ${names}. They return if the source returns; otherwise remove them.`
    ) });
  }
}
function mismatchedFields(caster, choices) {
  const out = [];
  const has2 = (v) => !!v && (Array.isArray(v) ? v.length > 0 : Object.values(v).some((l) => l.length > 0));
  if (caster.key === "class:font") return out;
  if (caster.type === "spontaneous") {
    if (has2(choices.prepared)) out.push("prepared");
    if (has2(choices.spellbook)) out.push("spellbook");
  } else {
    if (has2(choices.repertoire)) out.push("repertoire");
    if (has2(choices.signature)) out.push("signature");
  }
  return out;
}
function checkFieldMismatch(state, casters, warnings) {
  for (const caster of casters) {
    const choices = state.spellcasting?.[caster.key] ?? {};
    for (const field of mismatchedFields(caster, choices)) warnings.push({ code: "SPELL_FIELD_MISMATCH", level: "warn", ref: `spells:${caster.key}:field:${field}`, message: tr(
      `${caster.name}: h\xE1 magias guardadas em "${field}", que ${caster.type === "spontaneous" ? "conjurador espont\xE2neo" : "conjurador preparado"} n\xE3o usa. Elas n\xE3o contam; remova-as ou volte a classe.`,
      `${caster.name}: spells are stored under "${field}", which a ${caster.type === "spontaneous" ? "spontaneous" : "prepared"} caster does not use. They don't count; remove them or restore the class.`
    ) });
    const curriculum = state.spellcasting?.[`${caster.key}:curriculum`]?.prepared;
    if (caster.restricted?.kind !== "curriculum" && curriculum && Object.values(curriculum).some((l) => l.length)) warnings.push({
      code: "SPELL_FIELD_MISMATCH",
      level: "warn",
      ref: `spells:${caster.key}:field:curriculum`,
      message: tr(
        `${caster.name}: h\xE1 prepara\xE7\xF5es de curr\xEDculo, mas a fonte n\xE3o tem escola com curr\xEDculo. Elas n\xE3o contam; remova-as ou volte a escola.`,
        `${caster.name}: curriculum preparations are stored, but the source has no school with a curriculum. They don't count; remove them or restore the school.`
      )
    });
  }
}
function compileFocus(granted, level, extra = {}) {
  const hexCantrip = (s) => (s.traits ?? []).includes("Hex") && (s.spell?.cantrip || (s.traits ?? []).includes("Cantrip"));
  const byName = /* @__PURE__ */ new Map();
  for (const s of granted) {
    const focal = s.spell?.focus || (s.traits ?? []).includes("Focus") || hexCantrip(s) || extra.keep?.has(s.id);
    if (focal && !byName.has(focusName(s.name))) byName.set(focusName(s.name), s);
  }
  const unique = [...byName.values()];
  const cantrips = unique.filter((s) => s.spell?.cantrip || (s.traits ?? []).includes("Cantrip"));
  const spells = unique.filter((s) => !cantrips.includes(s));
  const points = Math.min(3, Math.max(extra.minimum ?? 0, (extra.pool ?? 0) + spells.length));
  return { spells, cantrips, points, heightened: Math.ceil(level / 2), granted: [], choices: [] };
}
function focusPoolExtras(features, featNames, level) {
  const has2 = (n) => features.some((f) => f.level <= level && f.name.toLowerCase() === n);
  const pool = (has2("psi cantrips and amps") ? 2 : 0) + (has2("clarity of focus") ? 1 : 0);
  return { pool, minimum: featNames.has("psi development") ? 1 : 0 };
}
var ATTRIBUTE_WORDS = { strength: "str", dexterity: "dex", constitution: "con", intelligence: "int", wisdom: "wis", charisma: "cha" };
function prerequisiteAttributes(text) {
  return [...new Set([...(text ?? "").toLowerCase().matchAll(/strength|dexterity|constitution|intelligence|wisdom|charisma/g)].map((m) => ATTRIBUTE_WORDS[m[0]]))];
}
function compileArchetypeCasters(state, taken, ctx, pending, warnings, used) {
  const names = new Set(taken.map((t) => t.entry.name.toLowerCase()));
  const out = [];
  const takenIds = new Set(taken.map((t) => t.entry.id));
  for (const { entry: entry2, slot } of taken) {
    const bloodrager = ctx.classArchetype === BLOODRAGER && entry2.id === CLASS_ARCHETYPES[BLOODRAGER].dedication;
    const casting = bloodrager ? { className: "Bloodrager", type: "spontaneous", attribute: "cha", cantrips: 2, tradition: void 0 } : entry2.id === BASIC_SPELLCASTING ? ARCHETYPE_CASTING : entry2.feat?.casting;
    if (!casting?.type || !casting.className) continue;
    const cls = casting.className;
    const slug = cls.toLowerCase().replace(/[^a-z0-9]+/g, "-");
    const key = `archetype:${slug}`;
    let tradition = casting.tradition ?? null;
    if (bloodrager) {
      const skill = state.choices[`${slot}/choice:skill`];
      if (skill && "value" in skill) tradition = skill.value === "arcana" ? "arcane" : skill.value === "religion" ? "divine" : null;
    } else if (!tradition && casting.traditionSkill) {
      const flag = entry2.rules?.find((r) => r.key === "ChoiceSet" && typeof r.flag === "string")?.flag;
      const skill = flag ? state.choices[`${slot}/choice:${flag}`] : void 0;
      tradition = skill && "value" in skill ? SKILL_TRADITION[skill.value] ?? null : null;
      if (!tradition) pending.push({ key: flag ? `${slot}/choice:${flag}` : `spells:${key}`, label: tr(`Per\xEDcia da dedica\xE7\xE3o ${cls} (define a tradi\xE7\xE3o)`, `${cls} dedication skill (sets the tradition)`), level: 1, missing: 1 });
    } else if (!tradition) {
      const subclass = ctx.subclassFor?.(slot) ?? (entry2.id === BASIC_SPELLCASTING ? dedicationEidolon(taken)?.entry : void 0);
      if (subclass) tradition = subclassTradition(subclass, state, slot) ?? null;
      const options = casting.traditions ?? ctx.classByName(cls)?.class?.casting?.traditions ?? [];
      const choiceKey2 = `spell-tradition-${slug}`;
      used.add(choiceKey2);
      if (!tradition && options.length === 1) tradition = options[0];
      if (!tradition) {
        const raw = state.choices[choiceKey2];
        if (raw && "value" in raw && TRADITIONS.includes(raw.value)) tradition = raw.value;
        else if (!TRADITION_ELSEWHERE.has(subclass?.aon?.id ?? "")) pending.push({ key: choiceKey2, label: tr(`Tradi\xE7\xE3o do arqu\xE9tipo ${cls}`, `${cls} archetype tradition`), level: 1, missing: 1 });
      }
    }
    let attribute;
    let attributeChoice;
    if (casting.attribute) attribute = casting.attribute;
    else if (casting.attributes?.length) {
      const pool = casting.attributes;
      const choiceKey2 = `spell-attribute-${slug}`;
      used.add(choiceKey2);
      const raw = state.choices[choiceKey2];
      const picked = raw && "value" in raw ? pool.find((a) => a === raw.value) : void 0;
      const best = Math.max(...pool.map((a) => ctx.mod[a]));
      attribute = picked ?? (ctx.keyAttribute && pool.includes(ctx.keyAttribute) && ctx.mod[ctx.keyAttribute] === best ? ctx.keyAttribute : pool.find((a) => ctx.mod[a] === best));
      attributeChoice = { key: choiceKey2, options: pool, chosen: picked };
    } else {
      const options = prerequisiteAttributes(entry2.prerequisites?.text);
      if (options.length) {
        const qualified = options.filter((a) => ctx.mod[a] >= 2);
        const pool = qualified.length ? qualified : options;
        const best = Math.max(...pool.map((a) => ctx.mod[a]));
        const top = pool.filter((a) => ctx.mod[a] === best);
        const choiceKey2 = `spell-attribute-${slug}`;
        used.add(choiceKey2);
        const raw = state.choices[choiceKey2];
        const picked = raw && "value" in raw ? pool.find((a) => a === raw.value) : void 0;
        if (raw && "value" in raw && !picked) warnings.push({ code: "SPELL_ATTRIBUTE_CHOICE", level: "warn", ref: choiceKey2, message: tr(
          `${cls} (arqu\xE9tipo): o atributo escolhido (${String(raw.value).toUpperCase()}) j\xE1 n\xE3o satisfaz o pr\xE9-requisito; a conta usa outro.`,
          `${cls} (archetype): the chosen attribute (${String(raw.value).toUpperCase()}) no longer meets the prerequisite; the math uses another.`
        ) });
        attribute = picked ?? (ctx.keyAttribute && top.includes(ctx.keyAttribute) ? ctx.keyAttribute : top[0]);
        if (pool.length > 1) attributeChoice = { key: choiceKey2, options: pool, chosen: picked };
        if (!qualified.length) warnings.push({ code: "ARCHETYPE_ATTRIBUTE", level: "warn", ref: pool.length > 1 ? choiceKey2 : `spells:${key}`, message: tr(
          `${cls} (arqu\xE9tipo): nenhum atributo do pr\xE9-requisito chega a +2; a conta usa ${attribute.toUpperCase()}.`,
          `${cls} (archetype): no prerequisite attribute reaches +2; the math uses ${attribute.toUpperCase()}.`
        ) });
      } else {
        attribute = ctx.keyAttribute ?? "cha";
        warnings.push({ code: "ARCHETYPE_ATTRIBUTE", level: "info", ref: "spells", message: tr(`${cls} (arqu\xE9tipo): atributo de conjura\xE7\xE3o assumido como o atributo-chave; confira.`, `${cls} (archetype): spellcasting attribute assumed to be the key attribute; check it.`) });
      }
    }
    const archetype = (entry2.feat?.archetype?.[0] ?? entry2.name.replace(/ Dedication$/i, "")).toLowerCase();
    const tiers = ["basic", "expert", "master"];
    const bloodMagic = { basic: "feat:feat-7241", expert: "feat:feat-7245", master: "feat:feat-7246" };
    const perDay = Array.from({ length: 11 }, () => 0);
    perDay[0] = casting.cantrips ?? 0;
    let rank = 1;
    for (const tier of tiers) {
      const hasTier = bloodrager ? takenIds.has(bloodMagic[tier]) : names.has(`${tier} ${cls.toLowerCase()} spellcasting`) || taken.some((t) => (t.entry.feat?.archetype ?? []).some((a) => a.toLowerCase() === archetype) && new RegExp(`^${tier} [a-z' -]+ spellcasting$`, "i").test(t.entry.name));
      if (!hasTier) continue;
      if (tier === "expert") rank = Math.max(rank, 2);
      if (tier === "master") rank = Math.max(rank, 3);
      for (const [lvl, r] of Object.entries(ctx.table?.[tier] ?? {})) if (Number(lvl) <= ctx.level) perDay[r] = Math.max(perDay[r], 1);
    }
    if (bloodrager && takenIds.has(bloodMagic.master)) {
      for (let r = 1; r < perDay.length; r++) if (perDay[r]) perDay[r]++;
    }
    if (!ctx.classCasts && taken.some((t) => CANTRIP_EXPANSION.has(t.entry.aon?.id ?? "") && taken.some((p) => t.slot.startsWith(`${p.slot}/`) && p.entry.feat?.archetype?.some((a) => a.toLowerCase() === archetype)))) perDay[0] += 2;
    const repertoire = casting.type === "spontaneous" ? perDay.map((n, r) => r === 0 ? n : n > 0 ? 1 : 0) : void 0;
    const breadth = taken.find((t) => t.entry.feat?.breadth?.className.toLowerCase() === AS_WIZARD(cls))?.entry.feat?.breadth ?? (slug === "animist" && takenIds.has("feat:feat-7223") ? { className: cls, repertoire: false } : void 0);
    if (breadth) {
      const ranks = perDay.map((n, r) => r > 0 && n > 0 ? r : 0).filter(Boolean);
      for (const r of ranks.slice(0, -2)) {
        perDay[r]++;
        if (repertoire && breadth.repertoire) repertoire[r]++;
      }
    }
    if (slug === "oracle" && takenIds.has(`feat:${GIFTED_POWER}`)) addGiftedPower(perDay);
    rank = Math.max(rank, ctx.spellRank ?? 0);
    const fromDeity = slug === "cleric" && perDay.slice(1).some((n) => n > 0) ? deitySpells(ctx.deitySpells, ctx.spellByName, `spells:${key}`, warnings) : [];
    const mind = slug === "psychic" || slug === "oracle" || slug === "animist" ? ctx.subclassFor?.(slot) : void 0;
    const fromMind = slug === "animist" ? (apparitionData(mind)?.spells ?? []).flatMap((id, r) => perDay[r] > 0 ? [apparitionSpellId(id)] : []) : (mind?.grantedSpells ?? []).filter((g) => perDay[g.rank] > 0 && (g.rank > 0 || slug === "psychic")).map((g) => `spell:${g.spell}`);
    const faceless = slug === "bard" && takenIds.has(FACELESS_TRICKSTER) ? facelessSpells(perDay) : [];
    const taught = slug === "witch" && !ctx.ownWitch ? taughtByFeats(taken, state.choices) : [];
    const prof = ctx.level + 2 * rank;
    const caster = {
      key,
      name: `Archetype ${cls}`,
      tradition,
      type: casting.type,
      attribute,
      rank,
      perDay,
      dc: 10 + prof + ctx.mod[attribute],
      attack: prof + ctx.mod[attribute],
      spellbook: casting.type === "prepared" && SPELLBOOK_CLASSES.has(AS_WIZARD(cls)),
      source: "Player Core pg. 215",
      ...attributeChoice ? { attributeChoice } : {},
      ...slug === "summoner" && FEY_EIDOLONS.has(dedicationEidolon(taken)?.entry.id ?? "") && taken.some((t) => INITIAL_ABILITY.has(t.entry.id)) ? { accessTraits: FEY_GIFT } : {},
      ...faceless.length || taught.length ? { granted: [...faceless, ...taught] } : {},
      ...fromDeity.length ? { accessible: fromDeity } : {},
      ...fromMind.length ? { accessible: fromMind, accessFrom: mind.name } : {},
      ...casting.traditions?.length ? { traditionOptions: casting.traditions } : {},
      ...repertoire && !bloodrager ? { known: { kind: "repertoire", name: tr("Repert\xF3rio", "Repertoire"), source: "Player Core pg. 215", perRank: repertoire } } : {}
    };
    if (repertoire && !bloodrager) {
      const count = [2, 4, 7].filter((r) => perDay[r] > 0).length;
      if (count) {
        caster.signatureCount = count;
        resolveSignatures(caster, state, ctx.spells, warnings);
        fixSignatures(caster, ctx.spells);
      }
    }
    out.push(caster);
  }
  return out;
}
function compileInnate(sources, state, ctx, pending, warnings, used, missing) {
  const rank = Math.max(ctx.level >= 12 ? 2 : 1, ctx.spellRank ?? 0);
  const out = [];
  const seen = /* @__PURE__ */ new Set();
  for (const { entry: entry2, level: at } of sources) {
    const grants = innateGrants(entry2);
    if (!grants?.length || seen.has(entry2.id)) continue;
    seen.add(entry2.id);
    const byTradition = /* @__PURE__ */ new Map();
    grants.forEach((grant, g) => {
      if (grant.minLevel !== void 0 && ctx.level < grant.minLevel) return;
      if (grant.unless && sources.some((s) => s.entry.aon?.id === grant.unless)) return;
      const base2 = `${entry2.id}:${g}`;
      let tradition = grant.tradition ?? grant.list?.tradition ?? (grant.patron ? ctx.patronTradition : null) ?? null;
      let traditionChoice;
      const options = (grant.list?.traditions ?? []).filter((t) => TRADITIONS.includes(t) && (!grant.traditionRank || ctx.skillRank(TRADITION_SKILL2[t]) >= grant.traditionRank));
      if (!tradition && options.length) {
        const key = `innate-tradition:${grant.sameTradition ? `${entry2.id}:0` : base2}`;
        used.add(key);
        const raw = state.choices[key];
        const chosen = raw && "value" in raw && options.includes(raw.value) ? raw.value : grant.traditionRank && options.length === 1 ? options[0] : void 0;
        tradition = chosen ?? null;
        if (!grant.sameTradition) traditionChoice = { key, options, chosen };
        if (!chosen && !grant.sameTradition) pending.push({ key, label: tr(`${entry2.name}: tradi\xE7\xE3o da magia inata`, `${entry2.name}: innate spell tradition`), level: at, missing: 1 });
      }
      const attribute = grant.attribute ?? (grant.mythic ? ctx.castingAttribute ?? "cha" : "cha");
      const tKey = `${tradition ?? "-"}:${attribute}${grant.mythic ? ":mythic" : ""}`;
      let caster = byTradition.get(tKey);
      if (!caster) {
        const prof = grant.mythic ? ctx.level + 10 : ctx.level + 2 * rank;
        caster = {
          key: `innate:${entry2.id}${byTradition.size ? `:${byTradition.size}` : ""}`,
          name: entry2.name,
          from: entry2.id,
          tradition,
          attribute,
          rank,
          dc: 10 + prof + ctx.mod[attribute],
          attack: prof + ctx.mod[attribute],
          spells: [],
          choices: []
        };
        byTradition.set(tKey, caster);
        out.push(caster);
      }
      let ids = [];
      const count = grant.choose ?? (grant.spells?.length ? 0 : 1);
      if (grant.spells?.length && !grant.choose) {
        ids = grant.spells.map((s) => `spell:${s}`);
        if (traditionChoice) caster.choices.push({ key: `innate:${base2}`, label: entry2.name, level: at, count: 0, options: ids, chosen: [], tradition: traditionChoice });
      } else {
        const chosen = [];
        for (let n = 0; n < count; n++) {
          const key = `innate:${base2}:${n}`;
          used.add(key);
          const raw = state.choices[key];
          if (raw && "id" in raw) chosen.push(raw.id);
        }
        const choice = {
          key: `innate:${base2}`,
          label: entry2.name,
          level: at,
          count,
          chosen,
          tradition: traditionChoice,
          ...grant.spells?.length ? { options: grant.spells.map((s) => `spell:${s}`) } : { list: { tradition, cantrip: grant.list?.cantrip, rank: grant.list?.rank, maxRank: grant.list?.maxRank } }
        };
        caster.choices.push(choice);
        if (chosen.length < count) pending.push({ key: choice.key, label: tr(`${entry2.name}: magia inata`, `${entry2.name}: innate spell`), level: at, missing: count - chosen.length });
        for (const id of chosen) {
          const spell2 = ctx.spells(id);
          if (!spell2) continue;
          if (choice.options && !choice.options.some((o) => ctx.spells(o)?.id === spell2.id)) {
            warnings.push({ code: "INNATE_CHOICE", level: "warn", ref: choice.key, message: tr(`${spell2.name} n\xE3o est\xE1 entre as op\xE7\xF5es de ${entry2.name}.`, `${spell2.name} is not one of ${entry2.name}'s options.`) });
          }
          if (choice.list) {
            const cantrip = spell2.spell?.cantrip ?? false;
            const wrongKind = choice.list.cantrip ? !cantrip : cantrip;
            const base3 = spell2.spell?.rank ?? spell2.level ?? 0;
            const wrongRank = choice.list.rank !== void 0 && base3 !== choice.list.rank || choice.list.maxRank !== void 0 && base3 > choice.list.maxRank;
            const wrongList = tradition && !(spell2.spell?.traditions ?? []).some((t) => t.toLowerCase() === tradition);
            if (wrongKind || wrongRank || wrongList) {
              warnings.push({ code: "INNATE_CHOICE", level: "warn", ref: choice.key, message: tr(
                `${spell2.name} n\xE3o cabe em ${entry2.name} (${choice.list.cantrip ? "um truque" : choice.list.rank ? `uma magia de rank ${choice.list.rank}` : choice.list.maxRank ? `uma magia de rank at\xE9 ${choice.list.maxRank}` : "uma magia"}${tradition ? ` da lista ${tradition}` : ""}).`,
                `${spell2.name} doesn't fit ${entry2.name} (${choice.list.cantrip ? "a cantrip" : choice.list.rank ? `a rank ${choice.list.rank} spell` : choice.list.maxRank ? `a spell of rank ${choice.list.maxRank} or lower` : "a spell"}${tradition ? ` from the ${tradition} list` : ""}).`
              ) });
            }
          }
        }
        ids = chosen;
      }
      for (const id of ids) {
        const spell2 = ctx.spells(id);
        if (!spell2) {
          missing.add(id);
          continue;
        }
        const cantrip = spell2.spell?.cantrip ?? false;
        let r = grant.rank ?? (cantrip || grant.mythic || grant.halfLevel ? Math.ceil(ctx.level / 2) : spell2.spell?.rank ?? spell2.level ?? 1);
        for (const h of grant.heighten ?? []) {
          if (h.level !== void 0 && ctx.level >= h.level) r = Math.max(r, h.rank);
          if (h.skill && h.skillRank !== void 0 && ctx.skillRank(h.skill) >= h.skillRank) r = Math.max(r, h.rank);
        }
        if (grant.slotOffset !== void 0) r = Math.max(r, (ctx.topRank ?? 0) + grant.slotOffset);
        caster.spells.push({ id: spell2.id, rank: r, uses: grant.uses });
      }
    });
  }
  return out;
}

// src/pathbuilder/relicOptions.ts
var RELIC_BOOKS = {
  218: { name: "GM Core", legacy: false },
  191: { name: "Treasure Vault (Remastered)", legacy: false },
  204: { name: "Highhelm", legacy: true },
  205: { name: "Rage of Elements", legacy: false },
  96: { name: "Secrets of Magic", legacy: true },
  206: { name: "Pathfinder #193: Mantle of Gold", legacy: true },
  229: { name: "Pathfinder #200: Seven Dooms for Sandpoint", legacy: true }
};
var RELIC_OPTIONS = [
  { "id": "relic:relic-124", "name": "Deadly Spark", "tier": "minor", "aspects": ["Air"], "page": 309 },
  { "id": "relic:relic-125", "name": "Feather Steps", "tier": "minor", "aspects": ["Air"], "page": 310, "prerequisite": "The relic is a worn item." },
  { "id": "relic:relic-126", "name": "Wind Barrier", "tier": "minor", "aspects": ["Air"], "page": 310 },
  { "id": "relic:relic-127", "name": "Lightning Storm", "tier": "major", "aspects": ["Air"], "page": 310 },
  { "id": "relic:relic-128", "name": "Propelling Winds", "tier": "major", "aspects": ["Air"], "page": 310 },
  { "id": "relic:relic-129", "name": "Living Storm", "tier": "grand", "aspects": ["Air"], "page": 310 },
  { "id": "relic:relic-130", "name": "Beast Senses", "tier": "minor", "aspects": ["Beast"], "page": 310, "prerequisite": "The relic is a worn item." },
  { "id": "relic:relic-131", "name": "Call of the Wild", "tier": "minor", "aspects": ["Beast"], "page": 310 },
  { "id": "relic:relic-132", "name": "Feral Claws", "tier": "minor", "aspects": ["Beast"], "page": 310, "prerequisite": "The relic is a worn item." },
  { "id": "relic:relic-133", "name": "Form of Fury", "tier": "major", "aspects": ["Beast"], "page": 310, "prerequisite": "The relic is a worn item." },
  { "id": "relic:relic-134", "name": "Track of the Beast", "tier": "major", "aspects": ["Beast"], "page": 310 },
  { "id": "relic:relic-135", "name": "Form of Vengeance", "tier": "grand", "aspects": ["Beast"], "page": 310, "prerequisite": "form of fury gift" },
  { "id": "relic:relic-136", "name": "Divine Retribution", "tier": "minor", "aspects": ["Celestial"], "page": 310, "prerequisite": "The relic is a weapon." },
  { "id": "relic:relic-137", "name": "Heaven's Grace", "tier": "minor", "aspects": ["Celestial"], "page": 311, "prerequisite": "The relic is a worn item." },
  { "id": "relic:relic-138", "name": "Word of Faith", "tier": "minor", "aspects": ["Celestial"], "page": 311 },
  { "id": "relic:relic-139", "name": "Righteous Call", "tier": "major", "aspects": ["Celestial"], "page": 311 },
  { "id": "relic:relic-140", "name": "Sacred Glow", "tier": "major", "aspects": ["Celestial"], "page": 311 },
  { "id": "relic:relic-141", "name": "Angelic Vessel", "tier": "grand", "aspects": ["Celestial"], "page": 311 },
  { "id": "relic:relic-142", "name": "Death Gaze", "tier": "minor", "aspects": ["Death"], "page": 312 },
  { "id": "relic:relic-143", "name": "Living Death", "tier": "minor", "aspects": ["Death"], "page": 312 },
  { "id": "relic:relic-144", "name": "Shroud of the Afterlife", "tier": "minor", "aspects": ["Death"], "page": 312 },
  { "id": "relic:relic-145", "name": "Pierce the Veil", "tier": "major", "aspects": ["Death"], "page": 312, "prerequisite": "living death gift" },
  { "id": "relic:relic-146", "name": "Tide of Death", "tier": "major", "aspects": ["Death"], "page": 312, "prerequisite": "death gaze gift" },
  { "id": "relic:relic-147", "name": "Grim Specter", "tier": "grand", "aspects": ["Death"], "page": 312 },
  { "id": "relic:relic-148", "name": "Ease Burden", "tier": "minor", "aspects": ["Earth"], "page": 312 },
  { "id": "relic:relic-149", "name": "Rolling Geode", "tier": "minor", "aspects": ["Earth"], "page": 312 },
  { "id": "relic:relic-150", "name": "Shattered Earth", "tier": "minor", "aspects": ["Earth"], "page": 313 },
  { "id": "relic:relic-151", "name": "Raise Ramparts", "tier": "major", "aspects": ["Earth"], "page": 313 },
  { "id": "relic:relic-152", "name": "Underground Bounty", "tier": "major", "aspects": ["Earth"], "page": 313 },
  { "id": "relic:relic-153", "name": "Living Statue", "tier": "grand", "aspects": ["Earth"], "page": 313 },
  { "id": "relic:relic-154", "name": "Curse Wound", "tier": "minor", "aspects": ["Fiend"], "page": 313, "prerequisite": "The relic is a weapon." },
  { "id": "relic:relic-155", "name": "Fiendish Defiance", "tier": "minor", "aspects": ["Fiend"], "page": 313, "prerequisite": "The relic is a worn item." },
  { "id": "relic:relic-156", "name": "Little Helper", "tier": "minor", "aspects": ["Fiend"], "page": 313 },
  { "id": "relic:relic-157", "name": "Fiendish Bargain", "tier": "major", "aspects": ["Fiend"], "page": 313 },
  { "id": "relic:relic-158", "name": "Profane Fervor", "tier": "major", "aspects": ["Fiend"], "page": 314 },
  { "id": "relic:relic-159", "name": "Command Legion", "tier": "grand", "aspects": ["Fiend"], "page": 314 },
  { "id": "relic:relic-160", "name": "Flare Bolt", "tier": "minor", "aspects": ["Fire"], "page": 314 },
  { "id": "relic:relic-161", "name": "Heat Haze", "tier": "minor", "aspects": ["Fire"], "page": 314 },
  { "id": "relic:relic-162", "name": "Incandescent Sight", "tier": "minor", "aspects": ["Fire"], "page": 314 },
  { "id": "relic:relic-163", "name": "Jet Propulsion", "tier": "major", "aspects": ["Fire"], "page": 314 },
  { "id": "relic:relic-164", "name": "Searing Wave", "tier": "major", "aspects": ["Fire"], "page": 314 },
  { "id": "relic:relic-165", "name": "Blazing Soul", "tier": "grand", "aspects": ["Fire"], "page": 314 },
  { "id": "relic:relic-166", "name": "Bestow Life", "tier": "minor", "aspects": ["Life"], "page": 315 },
  { "id": "relic:relic-167", "name": "Healing Wave", "tier": "minor", "aspects": ["Life"], "page": 315 },
  { "id": "relic:relic-168", "name": "Overflowing Life", "tier": "minor", "aspects": ["Life"], "page": 315 },
  { "id": "relic:relic-169", "name": "Inextinguishable", "tier": "major", "aspects": ["Life"], "page": 315 },
  { "id": "relic:relic-170", "name": "Vitality Siphon", "tier": "major", "aspects": ["Life"], "page": 315 },
  { "id": "relic:relic-171", "name": "Life Everlasting", "tier": "grand", "aspects": ["Life"], "page": 316 },
  { "id": "relic:relic-172", "name": "Linguistic Nexus", "tier": "minor", "aspects": ["Mind"], "page": 316 },
  { "id": "relic:relic-173", "name": "Recalculate", "tier": "minor", "aspects": ["Mind"], "page": 316 },
  { "id": "relic:relic-174", "name": "Repository of Knowledge", "tier": "minor", "aspects": ["Mind"], "page": 316 },
  { "id": "relic:relic-175", "name": "Perception Filter", "tier": "major", "aspects": ["Mind"], "page": 316 },
  { "id": "relic:relic-176", "name": "Psychic Scream", "tier": "major", "aspects": ["Mind"], "page": 316 },
  { "id": "relic:relic-177", "name": "Mental Bastion", "tier": "grand", "aspects": ["Mind"], "page": 316 },
  { "id": "relic:relic-178", "name": "Apothecary's Garden", "tier": "minor", "aspects": ["Plant"], "page": 316 },
  { "id": "relic:relic-179", "name": "Pollen Spray", "tier": "minor", "aspects": ["Plant"], "page": 317 },
  { "id": "relic:relic-180", "name": "Sprout Ally", "tier": "minor", "aspects": ["Plant"], "page": 317 },
  { "id": "relic:relic-181", "name": "Grappling Vine", "tier": "major", "aspects": ["Plant"], "page": 317 },
  { "id": "relic:relic-182", "name": "Petal Dance", "tier": "major", "aspects": ["Plant"], "page": 317 },
  { "id": "relic:relic-183", "name": "Megaflora", "tier": "grand", "aspects": ["Plant"], "page": 317 },
  { "id": "relic:relic-184", "name": "Encompassing Darkness", "tier": "minor", "aspects": ["Shadow"], "page": 317 },
  { "id": "relic:relic-185", "name": "Obscure", "tier": "minor", "aspects": ["Shadow"], "page": 317 },
  { "id": "relic:relic-186", "name": "Shadow Smith", "tier": "minor", "aspects": ["Shadow"], "page": 317 },
  { "id": "relic:relic-187", "name": "Dancing Shadow", "tier": "major", "aspects": ["Shadow"], "page": 318, "prerequisite": "The relic is a weapon." },
  { "id": "relic:relic-188", "name": "Dark Roads", "tier": "major", "aspects": ["Shadow"], "page": 318 },
  { "id": "relic:relic-189", "name": "Umbral Body", "tier": "grand", "aspects": ["Shadow"], "page": 318 },
  { "id": "relic:relic-190", "name": "Lashing Currents", "tier": "minor", "aspects": ["Water"], "page": 318, "prerequisite": "The relic is a weapon." },
  { "id": "relic:relic-191", "name": "Monsoon Curtain", "tier": "minor", "aspects": ["Water"], "page": 318 },
  { "id": "relic:relic-192", "name": "Tidal Crash", "tier": "minor", "aspects": ["Water"], "page": 318 },
  { "id": "relic:relic-193", "name": "Bottomless Reservoir", "tier": "major", "aspects": ["Water"], "page": 319 },
  { "id": "relic:relic-194", "name": "Flowing Footsteps", "tier": "major", "aspects": ["Water"], "page": 319 },
  { "id": "relic:relic-195", "name": "Ripples and Waves", "tier": "grand", "aspects": ["Water"], "page": 319 },
  { "id": "relic:relic-73", "name": "Breath of Dragons", "tier": "minor", "aspects": ["Dragon"], "page": 230, "sourceId": 96 },
  { "id": "relic:relic-74", "name": "Draconic Resistance", "tier": "minor", "aspects": ["Dragon"], "page": 230, "sourceId": 96 },
  { "id": "relic:relic-75", "name": "Dragon Strike", "tier": "minor", "aspects": ["Dragon"], "page": 230, "sourceId": 96 },
  { "id": "relic:relic-76", "name": "Draconic Arrogance", "tier": "major", "aspects": ["Dragon"], "page": 230, "sourceId": 96 },
  { "id": "relic:relic-77", "name": "Wyrm's Flight", "tier": "major", "aspects": ["Dragon"], "page": 230, "sourceId": 96 },
  { "id": "relic:relic-78", "name": "Draconic Ascendance", "tier": "grand", "aspects": ["Dragon"], "page": 231, "sourceId": 96 },
  { "id": "relic:relic-79", "name": "Absorb Injury", "tier": "minor", "aspects": ["Soul"], "page": 231, "sourceId": 96 },
  { "id": "relic:relic-80", "name": "Force Blast", "tier": "minor", "aspects": ["Soul"], "page": 231, "sourceId": 96 },
  { "id": "relic:relic-81", "name": "Soul Puppet", "tier": "minor", "aspects": ["Soul"], "page": 231, "sourceId": 96 },
  { "id": "relic:relic-82", "name": "Cleanse Soul", "tier": "major", "aspects": ["Soul"], "page": 231, "sourceId": 96 },
  { "id": "relic:relic-83", "name": "Spirit Blink", "tier": "major", "aspects": ["Soul"], "page": 231, "sourceId": 96 },
  { "id": "relic:relic-84", "name": "Soul Magic", "tier": "grand", "aspects": ["Soul"], "page": 231, "sourceId": 96 },
  { "id": "relic:relic-85", "name": "Fascinating", "tier": "minor", "aspects": ["Artistry"], "page": 198, "sourceId": 191 },
  { "id": "relic:relic-86", "name": "Inspiring", "tier": "minor", "aspects": ["Artistry"], "page": 198, "sourceId": 191 },
  { "id": "relic:relic-87", "name": "Muse", "tier": "minor", "aspects": ["Artistry"], "page": 198, "sourceId": 191, "prerequisite": "The relic is 3rd level or higher." },
  { "id": "relic:relic-88", "name": "Charming", "tier": "major", "aspects": ["Artistry"], "page": 198, "sourceId": 191 },
  { "id": "relic:relic-89", "name": "Enthralling", "tier": "major", "aspects": ["Artistry"], "page": 198, "sourceId": 191 },
  { "id": "relic:relic-90", "name": "Artistic Perfection", "tier": "grand", "aspects": ["Artistry"], "page": 198, "sourceId": 191 },
  { "id": "relic:relic-91", "name": "Dominant Emotion", "tier": "minor", "aspects": ["Emotion"], "page": 198, "sourceId": 191 },
  { "id": "relic:relic-92", "name": "Emotion Surge", "tier": "minor", "aspects": ["Emotion"], "page": 199, "sourceId": 191 },
  { "id": "relic:relic-93", "name": "Fervor", "tier": "minor", "aspects": ["Emotion"], "page": 199, "sourceId": 191 },
  { "id": "relic:relic-94", "name": "Emotion Conduit", "tier": "major", "aspects": ["Emotion"], "page": 199, "sourceId": 191 },
  { "id": "relic:relic-95", "name": "Fervent Spell", "tier": "major", "aspects": ["Emotion"], "page": 199, "sourceId": 191, "prerequisite": "fervor gift" },
  { "id": "relic:relic-96", "name": "Quickening Emotion", "tier": "grand", "aspects": ["Emotion"], "page": 199, "sourceId": 191 },
  { "id": "relic:relic-97", "name": "Beginner's Luck", "tier": "minor", "aspects": ["Luck"], "page": 199, "sourceId": 191 },
  { "id": "relic:relic-98", "name": "Swap Luck", "tier": "minor", "aspects": ["Luck"], "page": 199, "sourceId": 191 },
  { "id": "relic:relic-99", "name": "Whammy", "tier": "minor", "aspects": ["Luck"], "page": 199, "sourceId": 191 },
  { "id": "relic:relic-100", "name": "Clean Luck", "tier": "major", "aspects": ["Luck"], "page": 199, "sourceId": 191 },
  { "id": "relic:relic-101", "name": "Steal Luck", "tier": "major", "aspects": ["Luck"], "page": 199, "sourceId": 191 },
  { "id": "relic:relic-102", "name": "Against All Odds", "tier": "grand", "aspects": ["Luck"], "page": 200, "sourceId": 191 },
  { "id": "relic:relic-103", "name": "Borrow Time", "tier": "minor", "aspects": ["Time"], "page": 200, "sourceId": 191 },
  { "id": "relic:relic-104", "name": "Sands of the Hourglass", "tier": "minor", "aspects": ["Time"], "page": 200, "sourceId": 191, "prerequisite": "The relic is 5th level or higher." },
  { "id": "relic:relic-105", "name": "Precognition", "tier": "major", "aspects": ["Time"], "page": 200, "sourceId": 191 },
  { "id": "relic:relic-106", "name": "Temporal Pulse", "tier": "major", "aspects": ["Time"], "page": 200, "sourceId": 191 },
  { "id": "relic:relic-107", "name": "Time Jump", "tier": "major", "aspects": ["Time"], "page": 200, "sourceId": 191 },
  { "id": "relic:relic-108", "name": "Time Reversal", "tier": "grand", "aspects": ["Time"], "page": 200, "sourceId": 191 },
  { "id": "relic:relic-109", "name": "Intelligent Relic", "tier": "minor", "aspects": ["Intelligent Relic"], "page": 200, "sourceId": 191 },
  { "id": "relic:relic-110", "name": "Creative Spark", "tier": "minor", "aspects": ["Forge"], "page": 114, "sourceId": 204 },
  { "id": "relic:relic-111", "name": "Forge Weld", "tier": "minor", "aspects": ["Forge"], "page": 114, "sourceId": 204 },
  { "id": "relic:relic-112", "name": "Work Harden", "tier": "minor", "aspects": ["Forge"], "page": 114, "sourceId": 204 },
  { "id": "relic:relic-113", "name": "Elements of Creation", "tier": "major", "aspects": ["Forge"], "page": 114, "sourceId": 204, "prerequisite": "creative spark gift" },
  { "id": "relic:relic-114", "name": "Molten Crucible", "tier": "major", "aspects": ["Forge"], "page": 114, "sourceId": 204 },
  { "id": "relic:relic-115", "name": "Living Forge", "tier": "grand", "aspects": ["Forge"], "page": 114, "sourceId": 204 },
  { "id": "relic:relic-116", "name": "Enhancing Circuitry", "tier": "minor", "aspects": ["Metal"], "page": 148, "sourceId": 205 },
  { "id": "relic:relic-117", "name": "Scrap Shot", "tier": "minor", "aspects": ["Metal"], "page": 148, "sourceId": 205 },
  { "id": "relic:relic-118", "name": "Precious Anodization", "tier": "major", "aspects": ["Metal"], "page": 148, "sourceId": 205 },
  { "id": "relic:relic-120", "name": "Rail Dash", "tier": "major", "aspects": ["Metal"], "page": 148, "sourceId": 205 },
  { "id": "relic:relic-121", "name": "All Will Decay", "tier": "grand", "aspects": ["Metal"], "page": 148, "sourceId": 205 },
  { "id": "relic:relic-123", "name": "Ancestors' Call", "tier": "minor", "aspects": ["Mind"], "page": 85, "sourceId": 206 },
  { "id": "relic:relic-196", "name": "Azata's Grace", "tier": "grand", "aspects": ["Celestial"], "page": 185, "sourceId": 229 },
  { "id": "item:equipment-2788-2576-cold-major", "name": "Energy-Resistant \xB7 Cold", "tier": "major", "aspects": ["Air"], "host": "armor", "rune": "Energy-Resistant", "catalogId": "item:equipment-2788-2576" },
  { "id": "item:equipment-2788-2576-electricity-major", "name": "Energy-Resistant \xB7 Electricity", "tier": "major", "aspects": ["Air"], "host": "armor", "rune": "Energy-Resistant", "catalogId": "item:equipment-2788-2576" },
  { "id": "item:equipment-2788-2577-cold-major", "name": "Energy-Resistant (Greater) \xB7 Cold", "tier": "major", "aspects": ["Air"], "host": "armor", "rune": "Energy-Resistant (Greater)", "catalogId": "item:equipment-2788-2577" },
  { "id": "item:equipment-2788-2577-electricity-major", "name": "Energy-Resistant (Greater) \xB7 Electricity", "tier": "major", "aspects": ["Air"], "host": "armor", "rune": "Energy-Resistant (Greater)", "catalogId": "item:equipment-2788-2577" },
  { "id": "item:equipment-2790-2580-major", "name": "Invisibility", "tier": "major", "aspects": ["Air", "Mind"], "host": "armor", "rune": "Invisibility", "catalogId": "item:equipment-2790-2580" },
  { "id": "item:equipment-2796-2590-grand", "name": "Winged", "tier": "grand", "aspects": ["Air"], "host": "armor", "rune": "Winged", "catalogId": "item:equipment-2796-2590" },
  { "id": "item:equipment-2845-minor", "name": "Returning", "tier": "minor", "aspects": ["Air"], "host": "weapon", "rune": "Returning", "catalogId": "item:equipment-2845" },
  { "id": "item:equipment-2831-major", "name": "Animated", "tier": "major", "aspects": ["Air"], "host": "weapon", "rune": "Animated", "catalogId": "item:equipment-2831" },
  { "id": "item:equipment-2847-2679-major", "name": "Shock", "tier": "major", "aspects": ["Air"], "host": "weapon", "rune": "Shock", "catalogId": "item:equipment-2847-2679" },
  { "id": "item:equipment-2850-2681-major", "name": "Thundering", "tier": "major", "aspects": ["Air"], "host": "weapon", "rune": "Thundering", "catalogId": "item:equipment-2850-2681" },
  { "id": "item:equipment-2847-2680-grand", "name": "Shock (Greater)", "tier": "grand", "aspects": ["Air"], "host": "weapon", "rune": "Shock (Greater)", "catalogId": "item:equipment-2847-2680" },
  { "id": "item:equipment-2850-2682-grand", "name": "Thundering (Greater)", "tier": "grand", "aspects": ["Air"], "host": "weapon", "rune": "Thundering (Greater)", "catalogId": "item:equipment-2850-2682" },
  { "id": "item:equipment-2837-2673-minor", "name": "Fearsome", "tier": "minor", "aspects": ["Beast"], "host": "weapon", "rune": "Fearsome", "catalogId": "item:equipment-2837-2673" },
  { "id": "item:equipment-2854-minor", "name": "Wounding", "tier": "minor", "aspects": ["Beast", "Death"], "host": "weapon", "rune": "Wounding", "catalogId": "item:equipment-2854" },
  { "id": "item:equipment-2837-2674-major", "name": "Fearsome (Greater)", "tier": "major", "aspects": ["Beast"], "host": "weapon", "rune": "Fearsome (Greater)", "catalogId": "item:equipment-2837-2674" },
  { "id": "item:equipment-2844-major", "name": "Quickstrike", "tier": "major", "aspects": ["Beast"], "host": "weapon", "rune": "Quickstrike", "catalogId": "item:equipment-2844" },
  { "id": "item:equipment-2842-major", "name": "Holy", "tier": "major", "aspects": ["Celestial"], "host": "weapon", "rune": "Holy", "catalogId": "item:equipment-2842" },
  { "id": "item:equipment-2840-minor", "name": "Ghost Touch", "tier": "minor", "aspects": ["Death"], "host": "weapon", "rune": "Ghost Touch", "catalogId": "item:equipment-2840" },
  { "id": "item:equipment-2788-2576-acid-minor", "name": "Energy-Resistant \xB7 Acid", "tier": "minor", "aspects": ["Earth", "Fiend"], "host": "armor", "rune": "Energy-Resistant", "catalogId": "item:equipment-2788-2576" },
  { "id": "item:equipment-2788-2577-acid-minor", "name": "Energy-Resistant (Greater) \xB7 Acid", "tier": "minor", "aspects": ["Earth", "Fiend"], "host": "armor", "rune": "Energy-Resistant (Greater)", "catalogId": "item:equipment-2788-2577" },
  { "id": "item:equipment-2789-2578-major", "name": "Fortification", "tier": "major", "aspects": ["Earth"], "host": "armor", "rune": "Fortification", "catalogId": "item:equipment-2789-2578" },
  { "id": "item:equipment-2789-2579-grand", "name": "Fortification (Greater)", "tier": "grand", "aspects": ["Earth"], "host": "armor", "rune": "Fortification (Greater)", "catalogId": "item:equipment-2789-2579" },
  { "id": "item:equipment-2846-minor", "name": "Shifting", "tier": "minor", "aspects": ["Earth", "Plant", "Water"], "host": "weapon", "rune": "Shifting", "catalogId": "item:equipment-2846" },
  { "id": "item:equipment-2788-2576-cold-minor", "name": "Energy-Resistant \xB7 Cold", "tier": "minor", "aspects": ["Fiend", "Water"], "host": "armor", "rune": "Energy-Resistant", "catalogId": "item:equipment-2788-2576" },
  { "id": "item:equipment-2788-2576-fire-minor", "name": "Energy-Resistant \xB7 Fire", "tier": "minor", "aspects": ["Fiend", "Fire", "Water"], "host": "armor", "rune": "Energy-Resistant", "catalogId": "item:equipment-2788-2576" },
  { "id": "item:equipment-2788-2577-cold-minor", "name": "Energy-Resistant (Greater) \xB7 Cold", "tier": "minor", "aspects": ["Fiend", "Water"], "host": "armor", "rune": "Energy-Resistant (Greater)", "catalogId": "item:equipment-2788-2577" },
  { "id": "item:equipment-2788-2577-fire-minor", "name": "Energy-Resistant (Greater) \xB7 Fire", "tier": "minor", "aspects": ["Fiend", "Fire", "Water"], "host": "armor", "rune": "Energy-Resistant (Greater)", "catalogId": "item:equipment-2788-2577" },
  { "id": "item:equipment-2851-major", "name": "Unholy", "tier": "major", "aspects": ["Fiend"], "host": "weapon", "rune": "Unholy", "catalogId": "item:equipment-2851" },
  { "id": "item:equipment-2838-2675-minor", "name": "Flaming", "tier": "minor", "aspects": ["Fire"], "host": "weapon", "rune": "Flaming", "catalogId": "item:equipment-2838-2675" },
  { "id": "item:equipment-2838-2676-major", "name": "Flaming (Greater)", "tier": "major", "aspects": ["Fire"], "host": "weapon", "rune": "Flaming (Greater)", "catalogId": "item:equipment-2838-2676" },
  { "id": "item:equipment-2852-2683-minor", "name": "Vitalizing", "tier": "minor", "aspects": ["Life"], "host": "weapon", "rune": "Vitalizing", "catalogId": "item:equipment-2852-2683" },
  { "id": "item:equipment-2852-2684-major", "name": "Vitalizing (Greater)", "tier": "major", "aspects": ["Life"], "host": "weapon", "rune": "Vitalizing (Greater)", "catalogId": "item:equipment-2852-2684" },
  { "id": "item:equipment-2791-minor", "name": "Raiment", "tier": "minor", "aspects": ["Mind"], "host": "armor", "rune": "Raiment", "catalogId": "item:equipment-2791" },
  { "id": "item:equipment-2793-2584-minor", "name": "Shadow", "tier": "minor", "aspects": ["Shadow"], "host": "armor", "rune": "Shadow", "catalogId": "item:equipment-2793-2584" },
  { "id": "item:equipment-2793-2585-major", "name": "Shadow (Greater)", "tier": "major", "aspects": ["Shadow"], "host": "armor", "rune": "Shadow (Greater)", "catalogId": "item:equipment-2793-2585" },
  { "id": "item:equipment-2793-2586-grand", "name": "Shadow (Major)", "tier": "grand", "aspects": ["Shadow"], "host": "armor", "rune": "Shadow (Major)", "catalogId": "item:equipment-2793-2586" },
  { "id": "item:equipment-2794-2587-minor", "name": "Slick", "tier": "minor", "aspects": ["Water"], "host": "armor", "rune": "Slick", "catalogId": "item:equipment-2794-2587" },
  { "id": "item:equipment-2794-2588-major", "name": "Slick (Greater)", "tier": "major", "aspects": ["Water"], "host": "armor", "rune": "Slick (Greater)", "catalogId": "item:equipment-2794-2588" },
  { "id": "item:equipment-2794-2589-major", "name": "Slick (Major)", "tier": "major", "aspects": ["Water"], "host": "armor", "rune": "Slick (Major)", "catalogId": "item:equipment-2794-2589" }
];

// src/pathbuilder/playerRelic.ts
var RELIC_STAGES = [
  { level: 1, tier: "minor", gp: 20 },
  { level: 5, tier: "minor", gp: 160 },
  { level: 9, tier: "major", gp: 700 },
  { level: 13, tier: "major", gp: 3e3 },
  { level: 17, tier: "grand", gp: 15e3 }
];
var RELIC_ASPECTS = [...new Set(RELIC_OPTIONS.flatMap((g) => g.aspects))].sort();
var LEGACY_RELIC_ASPECTS = new Set(RELIC_ASPECTS.filter((aspect) => RELIC_OPTIONS.filter((g) => g.aspects.includes(aspect)).every((g) => RELIC_BOOKS[g.sourceId ?? 218].legacy)));
var byId = new Map(RELIC_OPTIONS.map((g) => [g.id, g]));
function chosenGifts(seed) {
  return RELIC_STAGES.flatMap((stage) => {
    const gift = byId.get(seed?.gifts?.[stage.level] ?? "");
    return gift ? [{ ...stage, slot: stage.level, level: seed?.levels?.[stage.level] ?? stage.level, gift }] : [];
  });
}
function activeRuneGifts(seed, level, host) {
  return chosenGifts(seed).flatMap((s) => s.level <= level && s.gift.rune && s.gift.host === host ? [s.gift] : []);
}
function relicRuneCapacity(seed, level, host, slots, etched) {
  const gifts = activeRuneGifts(seed, level, host);
  const used = etched.length + (seed?.allowEtching ? gifts.length : 0);
  const permittedEtched = !seed || seed.allowEtching || seed.legacyId;
  return {
    gifts,
    used,
    activeEtched: !permittedEtched ? [] : seed ? etched.slice(0, slots) : etched,
    activeGifts: seed?.allowEtching ? gifts.slice(0, Math.max(0, slots - etched.length)) : gifts
  };
}

// src/modules/character-builder/engine/equipment.ts
function propertyRuneSlots(potency, materialId, rules) {
  return potency === 3 && (materialId === "item:equipment-2919" || rules.get(materialId)?.name === "Orichalcum") ? 4 : potency;
}
var ATTR_LABEL2 = { str: tr("FOR", "STR"), dex: tr("DES", "DEX"), con: "CON", int: "INT", wis: tr("SAB", "WIS"), cha: tr("CAR", "CHA") };
var COINS_GP = (m) => m.pp * 10 + m.gp + m.sp / 10 + m.cp / 100;
var bulkOf = (b) => b === "L" ? 0.1 : typeof b === "number" ? b : 0;
var SIZE_BULK = {
  tiny: { limit: 0.5 },
  large: { limit: 2, light: 1, negligible: 0.1 },
  huge: { limit: 4, light: 2, negligible: 1 },
  gargantuan: { limit: 8, light: 4, negligible: 2 }
};
function unitTenths(bulk, size) {
  const b = bulkOf(bulk);
  const conv = SIZE_BULK[size];
  if (size === "tiny") return bulk === 0 ? 1 : Math.round(b * 10);
  if (conv?.negligible !== void 0 && b <= conv.negligible) return 0;
  if (conv?.light !== void 0 && b === conv.light) return 1;
  return Math.round(b * 10);
}
var BULK_LIMIT_BONUS = { robust: 2, "hefty hauler": 2, "hardy traveler": 1, "beast of burden": 4 };
var TRAIT = (t) => t.toLowerCase().split(" ")[0];
var VERSATILE_VIAL = "Versatile Vial";
var VIAL_TRAITS = ["Acid", "Alchemical", "Bomb", "Consumable", "Infused", "Splash"];
var POISON_VIAL = "Versatile Vial (Poison)";
var VIAL_TIERS = [
  { level: 1, name: "Lesser", text: "The bomb deals 1d6 acid damage and 1 acid splash damage." },
  { level: 4, name: "Moderate", text: "You gain a +1 item bonus to attack rolls. The bomb deals 2d6 acid damage and 2 acid splash damage." },
  { level: 12, name: "Greater", text: "You gain a +2 item bonus to attack rolls. The bomb deals 3d6 acid damage and 3 acid splash damage." },
  { level: 18, name: "Major", text: "You gain a +3 item bonus to attack rolls. The bomb deals 4d6 acid damage and 4 acid splash damage." }
];
function bombStats(summary) {
  const hit = /\bdeals (\d+)d(\d+) ([a-z]+) damage/i.exec(summary);
  if (!hit) return null;
  const type = hit[3].toLowerCase();
  const persistent = /(\d+) persistent ([a-z]+) damage/i.exec(summary);
  const splash = /(\d+) ([a-z]+ )?splash damage/i.exec(summary);
  return {
    count: Number(hit[1]),
    faces: Number(hit[2]),
    type,
    item: Number(/\+(\d+) item bonus to attack/i.exec(summary)?.[1] ?? 0),
    persistent: persistent ? Number(persistent[1]) : void 0,
    splash: splash ? Number(splash[1]) : void 0
  };
}
var STRIKING_NAME = ["", "Striking", "Greater Striking", "Major Striking"];
var GRADE_LABEL = { low: "Low-Grade", standard: "Standard-Grade", high: "High-Grade" };
var REINFORCING_NAME = ["", "Minor", "Lesser", "Moderate", "Greater", "Major", "Supreme"];
var RUNE_HIT = {
  flaming: "1d6 Fire",
  frost: "1d6 Cold",
  shock: "1d6 Electricity",
  thundering: "1d6 Sonic",
  corrosive: "1d6 Acid",
  astral: "1d6 Spirit",
  impactful: "1d6 Force",
  decaying: "1d4 Void",
  holy: "1d4 Spirit",
  unholy: "1d4 Spirit",
  brilliant: "1d4 Fire"
};
var runeBase = (name) => name.toLowerCase().replace(/\((greater|major|true)\)|\b(greater|major|true)\b/g, "").replace(/\s+/g, " ").trim();
var FUNDAMENTAL_NAMES = {
  potency: ["", "Weapon Potency (+1)", "Weapon Potency (+2)", "Weapon Potency (+3)"],
  striking: ["", "Striking", "Striking (Greater)", "Striking (Major)"],
  armorPotency: ["", "Armor Potency (+1)", "Armor Potency (+2)", "Armor Potency (+3)"],
  resilient: ["", "Resilient", "Resilient (Greater)", "Resilient (Major)"],
  reinforcing: [
    "",
    "Reinforcing Rune (Minor)",
    "Reinforcing Rune (Lesser)",
    "Reinforcing Rune (Moderate)",
    "Reinforcing Rune (Greater)",
    "Reinforcing Rune (Major)",
    "Reinforcing Rune (Supreme)"
  ]
};
function fundamentalRune(rules, kind, tier) {
  const name = FUNDAMENTAL_NAMES[kind][tier];
  if (!name) return void 0;
  const all = rules.named(name).filter((e) => /^runes?$/i.test(e.item?.category ?? ""));
  return all.find((e) => e.item?.price && e.remaster) ?? all.find((e) => e.item?.price) ?? all[0];
}
function itemRunes(inv, base2, rules) {
  const r = inv.runes;
  if (!r || !base2?.item) return [];
  const out = [];
  const fundamental = (kind, tier) => {
    if (!tier) return;
    const e = fundamentalRune(rules, kind, tier);
    out.push({ kind, tier, id: e?.id, name: e?.name ?? FUNDAMENTAL_NAMES[kind][tier] ?? "", level: e?.level, price: e?.item?.price?.gp ?? 0, known: !!e?.item?.price });
  };
  if (base2.item.weapon) {
    fundamental("potency", r.potency);
    fundamental("striking", r.striking);
  } else if (base2.item.armor) {
    fundamental("armorPotency", r.potency);
    fundamental("resilient", r.resilient);
  } else if (base2.item.shield) fundamental("reinforcing", r.reinforcing);
  if (base2.item.weapon || base2.item.armor) {
    for (const id of r.property ?? []) {
      const got = rules.get(id);
      const e = got && !got.item?.price ? rules.named(got.name).find((x) => x.item?.price && /^runes?$/i.test(x.item?.category ?? "")) ?? got : got;
      out.push({ kind: "property", tier: 0, id, name: e?.name ?? id, level: e?.level, price: e?.item?.price?.gp ?? 0, known: !!e?.item?.price });
    }
  }
  return out;
}
function builtInRunes(entry2) {
  const m = /\(\+([1-3])(?: (greater |major )?(striking))?\)$/i.exec(entry2?.name ?? "");
  return { potency: Number(m?.[1] ?? 0), striking: !m?.[3] ? 0 : /major/i.test(m[2] ?? "") ? 3 : /greater/i.test(m[2] ?? "") ? 2 : 1 };
}
var GROUP_FEATURES = [
  { name: /^fighter weapon mastery$/i, ranks: { simple: 3, martial: 3, unarmed: 3, advanced: 2 } },
  { name: /^weapon legend$/i, ranks: { simple: 4, martial: 4, unarmed: 4, advanced: 3 } }
];
function customBase(inv) {
  const c = inv.custom;
  if (!c?.weapon && !c?.armor) return null;
  return {
    id: inv.item,
    name: c.weapon?.name ?? inv.customName ?? inv.item,
    type: c.weapon ? "weapon" : "armor",
    source: { id: "custom" },
    aon: { id: inv.item },
    remaster: true,
    item: c.weapon ? { category: "Weapons", weapon: { die: c.weapon.die, damageType: c.weapon.damageType, category: c.weapon.category, range: c.weapon.range, traitsRaw: inv.weapon?.extraTraits } } : { category: "Armor", armor: { ac: c.armor.ac, dexCap: c.armor.dexCap, category: c.armor.category } }
  };
}
var FIST = {
  id: "item:weapon-356",
  name: "Fist",
  type: "weapon",
  level: 0,
  source: { id: "source:source-216", page: 277 },
  remaster: true,
  aon: { id: "weapon-356", url: "/Weapons.aspx?ID=356" },
  item: { weapon: { category: "Unarmed", group: "Brawling", die: "1d4", damageType: "Bludgeoning", traitsRaw: ["Agile", "Finesse", "Nonlethal", "Unarmed"] } }
};
function resolveItems(state, rules, warnings, innovation) {
  return state.inventory.map((inv) => {
    const entry2 = rules.get(inv.item) ?? suitEntry(inv.item, innovation?.mods.includes("heavy-construction"));
    const baseName = entry2?.item?.baseItem ? [entry2.item.baseItem].flat()[0] : void 0;
    const base2 = entry2 && (entry2.item?.weapon || entry2.item?.armor || entry2.item?.shield) ? entry2 : baseName ? rules.byName(baseName) ?? null : !entry2 && inv.custom ? customBase(inv) : null;
    if (!entry2 && inv.item.startsWith("custom:") && inv.custom) {
      warnings.push({ code: "CUSTOM_ITEM", level: "info", ref: "equipment", message: tr(`${inv.customName ?? inv.item}: item caseiro \u2014 os n\xFAmeros v\xEAm dos dados dele; pre\xE7o, volume e efeitos n\xE3o entram.`, `${inv.customName ?? inv.item}: homebrew item \u2014 numbers come from its stats; price, bulk and effects are not in.`) });
    } else if (!entry2 && inv.item.startsWith("custom:")) {
      warnings.push({ code: "CUSTOM_ITEM", level: "info", ref: "equipment", message: tr(`${inv.customName ?? inv.item}: item caseiro \u2014 pre\xE7o, volume e efeitos n\xE3o entram nos n\xFAmeros.`, `${inv.customName ?? inv.item}: homebrew item \u2014 price, bulk and effects are not in the numbers.`) });
    } else if (!entry2) warnings.push({ code: "ENTRY_NOT_FOUND", level: "warn", ref: "equipment", message: tr(`Item fora do cat\xE1logo atual: ${inv.customName ?? inv.item}.`, `Item not in the current catalog: ${inv.customName ?? inv.item}.`) });
    if (entry2 && baseName && entry2.item?.subcategory?.startsWith("Specific")) {
      warnings.push({ code: "SPECIFIC_ITEM", level: "info", ref: "equipment", message: tr(`${entry2.name}: item espec\xEDfico \u2014 confira as runas e efeitos pr\xF3prios dele.`, `${entry2.name}: specific item \u2014 check its own runes and effects.`) });
    }
    if (inv.relic && !inv.relic.allowEtching && inv.runes?.property?.length) {
      warnings.push({ code: "RUNE_SLOTS", level: "warn", ref: "equipment", message: tr(`${entry2?.name ?? inv.customName}: gravar propriedades em rel\xEDquias exige permiss\xE3o do GM.`, `${entry2?.name ?? inv.customName}: etching properties on relics requires GM permission.`) });
    }
    const manualGifts = chosenGifts(inv.relic).filter(({ level, gift }) => level <= state.level && (!gift.rune || !base2?.item?.weapon || !RUNE_HIT[runeBase(gift.rune)]));
    if (manualGifts.length) {
      const names = manualGifts.map(({ gift }) => gift.name).join(", ");
      warnings.push({ code: "UNSUPPORTED_EFFECT", level: "info", ref: "equipment", message: tr(`Consulte os efeitos da rel\xEDquia: ${names}.`, `Resolve these relic effects from their descriptions: ${names}.`) });
    }
    const runes = itemRunes(inv, base2, rules);
    return {
      key: inv.key,
      entry: entry2,
      base: base2,
      name: inv.customName ?? entry2?.name ?? inv.item,
      qty: inv.qty,
      bulk: bulkOf(entry2?.item?.bulk) * inv.qty,
      price: (entry2?.item?.price?.gp ?? 0) * inv.qty,
      runes,
      runePrice: runes.reduce((sum, rune) => sum + rune.price, 0) * inv.qty,
      inv,
      ...innovation?.key === inv.key && innovation.mods.includes("rune-capacity") ? { extraSlots: 1 } : {}
    };
  });
}
var GRADES = ["Minor", "Lesser", "Moderate", "Greater", "Major", "True", "Low-Grade", "Standard-Grade", "High-Grade"];
function compileEquipment(state, rules, ctx, warnings) {
  const { innovation } = ctx;
  const items = resolveItems(state, rules, warnings, innovation);
  const str = ctx.mod.str;
  const features = new Set(ctx.features ?? []);
  const stepped = new Set((ctx.dieStepWeapons ?? []).map((w) => w.toLowerCase()));
  const coins = Math.floor((state.money.pp + state.money.gp + state.money.sp + state.money.cp) / 1e3);
  const size = (ctx.size ?? "medium").toLowerCase();
  const tenths = items.reduce((sum, i) => sum + (i.entry?.item ? unitTenths(i.entry.item.bulk, size) * i.qty : Math.round(i.bulk * 10)), 0);
  const total = Math.floor(tenths / 10) + coins;
  const light = tenths % 10;
  const factor = SIZE_BULK[size]?.limit ?? 1;
  const bonuses = ctx.bulkBonuses ?? [];
  const extra = bonuses.reduce((sum, b) => sum + b.value, 0);
  const encumberedAt = Math.floor((5 + str) * factor) + extra;
  const max = Math.floor((10 + str) * factor) + extra;
  if (total > max) warnings.push({ code: "OVER_BULK", level: "warn", ref: "equipment", message: tr(`Volume ${total} passa do m\xE1ximo de ${max} (Player Core pg. 269).`, `Bulk ${total} is over the maximum of ${max} (Player Core pg. 269).`) });
  else if (total > encumberedAt) warnings.push({ code: "ENCUMBERED", level: "warn", ref: "equipment", message: tr(`Volume ${total} acima de ${encumberedAt}: sobrecarregado (desajeitado 1, \u221210 p\xE9s).`, `Bulk ${total} over ${encumberedAt}: encumbered (clumsy 1, \u221210 feet).`) });
  const ungraded = items.filter((i) => i.entry?.item && !i.entry.item.price && !i.inv.customName && GRADES.some((g) => rules.named(`${i.entry.name} (${g})`).some((e) => e.name === `${i.entry.name} (${g})` && !!e.item?.price)));
  for (const i of ungraded) warnings.push({ code: "ITEM_NO_GRADE", level: "warn", ref: "equipment", message: tr(
    `${i.name} est\xE1 sem grau: troque pelo grau certo (Minor, Lesser\u2026), que tem pre\xE7o e efeito.`,
    `${i.name} has no grade: replace it with the right grade (Minor, Lesser\u2026), which has a price and an effect.`
  ) });
  const invested = items.filter((i) => i.inv.invested).length;
  const investedMax = ctx.investedMax ?? 10;
  if (invested > investedMax) warnings.push({ code: "INVESTED_LIMIT", level: "warn", ref: "equipment", message: tr(`${invested} itens investidos; o limite \xE9 ${investedMax} (GM Core pg. 219).`, `${invested} invested items; the limit is ${investedMax} (GM Core pg. 219).`) });
  const spent = Math.round(items.filter((i) => i.inv.acquired === "bought").reduce((sum, i) => sum + i.price + i.runePrice, 0) * 100) / 100;
  const start = COINS_GP(state.money);
  const remaining = Math.round((start - spent) * 100) / 100;
  if (remaining < 0) warnings.push({ code: "NEGATIVE_MONEY", level: "warn", ref: "equipment", message: tr(`Compras passam do dinheiro em ${-remaining} po.`, `Purchases exceed the money by ${-remaining} gp.`) });
  const wornArmor = items.find((i) => i.inv.worn && i.base?.item?.armor);
  let armor = null;
  if (wornArmor) {
    const a = wornArmor.base.item.armor;
    const strengthMet = (a.strength ?? 0) <= str;
    const plated = innovation?.kind === "armor" && innovation.key === wornArmor.key && innovation.mods.includes("heavy-construction") && a.category === "Heavy";
    const rawSpeed = typeof a.speedPenalty === "number" ? a.speedPenalty : Number(String(a.speedPenalty ?? "0").replace(/[^-\d]/g, "")) || 0;
    armor = {
      item: wornArmor,
      category: (a.category ?? "unarmored").toLowerCase(),
      ac: a.ac ?? 0,
      dexCap: a.dexCap ?? 99,
      potency: wornArmor.inv.runes?.potency ?? 0,
      resilient: wornArmor.inv.runes?.resilient ?? 0,
      checkPenalty: strengthMet ? 0 : a.checkPenalty ?? 0,
      speedPenalty: strengthMet ? plated ? 0 : Math.min(0, rawSpeed + 5) : rawSpeed,
      strengthMet,
      ...plated ? { rankAs: "medium" } : {},
      rawCheckPenalty: a.checkPenalty ?? 0,
      traits: [...wornArmor.base?.traits ?? [], ...wornArmor.entry?.traits ?? []]
    };
    const slots = Math.min(4, propertyRuneSlots(armor.potency, wornArmor.inv.material?.id, rules) + (wornArmor.extraSlots ?? 0));
    if (relicRuneCapacity(wornArmor.inv.relic, ctx.level, "armor", slots, wornArmor.inv.runes?.property ?? []).used > slots) {
      warnings.push({ code: "RUNE_SLOTS", level: "warn", ref: "equipment", message: tr(`${wornArmor.name}: mais runas de propriedade que a pot\xEAncia permite.`, `${wornArmor.name}: more property runes than the potency allows.`) });
    }
  }
  const bands = armor ? void 0 : items.find((i) => i.inv.invested && /^bands of force\b/i.test(i.entry?.name ?? ""));
  if (bands) {
    const tier = /\(major\)/i.test(bands.entry.name) ? 3 : /\(greater\)/i.test(bands.entry.name) ? 2 : 1;
    armor = { item: bands, category: "unarmored", ac: 0, dexCap: 5, potency: tier, resilient: tier, checkPenalty: 0, speedPenalty: 0, strengthMet: true, saveLabel: bands.entry.name };
  }
  if (items.filter((i) => i.inv.worn && i.base?.item?.armor).length > 1) {
    warnings.push({ code: "TWO_ARMORS", level: "warn", ref: "equipment", message: tr("Mais de uma armadura vestida; vale a primeira.", "More than one armor worn; the first one counts.") });
  }
  const shieldItem = items.find((i) => (i.inv.worn || i.inv.equipped) && i.base?.item?.shield);
  const shield = shieldItem ? { item: shieldItem, ac: shieldItem.base.item.shield.ac ?? 0, hardness: shieldItem.base.item.shield.hardness, hp: shieldItem.base.item.shield.hp } : null;
  const strikes = [];
  const specBonus = (rank) => ctx.specialization === 0 || rank < 2 ? 0 : [0, 0, 2, 3, 4][rank] * ctx.specialization;
  const weaponStrike = (key, name, base2, inv) => {
    const owned2 = innovation?.kind === "weapon" && !!inv && innovation.key === inv.key ? innovation : void 0;
    const w = owned2 && base2.item?.weapon ? tuneWeapon(base2, owned2.mods).weapon : base2.item?.weapon;
    if (!w) return null;
    const traits = (w.traitsRaw ?? []).map((t) => t);
    const low2 = traits.map(TRAIT);
    const category = (w.category ?? "simple").toLowerCase();
    const group = weaponGroup(base2.name, w.group)?.toLowerCase();
    const half = rules.get(rangedHalf(features, base2.id));
    const halfGroup = half && weaponGroup(half.name, half.item?.weapon?.group)?.toLowerCase();
    const rank = Math.max(
      ctx.attacks[category] ?? 0,
      owned2 && category === "advanced" ? ctx.attacks.martial ?? 0 : 0,
      (group ? ctx.groupRanks[group]?.[category] : 0) ?? 0,
      (halfGroup ? ctx.groupRanks[halfGroup]?.[category] : 0) ?? 0,
      ctx.traitRank?.(base2) ?? 0,
      ctx.weaponRanks?.[base2.name.toLowerCase()] ?? 0,
      ctx.weaponRanks?.[name.toLowerCase()] ?? 0
    );
    const prof = rank > 0 ? ctx.level + 2 * rank : 0;
    const ranged = !!w.range && !traits.some((t) => /^thrown \d/i.test(t));
    const finesse = low2.includes("finesse");
    const attr = inv?.weapon?.attackAttribute ?? (ranged ? "dex" : finesse && ctx.mod.dex > ctx.mod.str ? "dex" : "str");
    const builtIn = builtInRunes(inv ? rules.get(inv.item) ?? null : null);
    const potency = ctx.abp ? ctx.abp.attack : Math.max(inv?.runes?.potency ?? 0, builtIn.potency);
    const striking = ctx.abp ? ctx.abp.dice - 1 : Math.max(inv?.runes?.striking ?? 0, builtIn.striking);
    const thiefDex = !ranged && finesse && features.has("thief") && ctx.mod.dex > str;
    const strDamage = ranged && !low2.includes("thrown") ? low2.includes("propulsive") ? str > 0 ? Math.floor(str / 2) : str : 0 : thiefDex ? ctx.mod.dex : str;
    const spec = specBonus(rank);
    const optimized = category === "unarmed" || ctx.abp ? 0 : optimizationDamage(ctx.runicOptimization ?? 0, striking);
    const attackParts = [{ label: tr("Profici\xEAncia", "Proficiency"), value: prof }, { label: ATTR_LABEL2[attr], value: ctx.mod[attr] }, ...potency ? [{ label: tr("Pot\xEAncia", "Potency"), value: potency }] : []];
    const damageParts = [
      ...strDamage ? [{ label: thiefDex ? tr("DES (Thief)", "DEX (Thief)") : tr("FOR", "STR"), value: strDamage }] : [],
      ...spec ? [{ label: tr("Especializa\xE7\xE3o", "Specialization"), value: spec }] : [],
      ...optimized ? [{ label: "Runic Optimization", value: optimized }] : []
    ];
    let attack = attackParts.reduce((s, p) => s + p.value, 0);
    let damageBonus = damageParts.reduce((s, p) => s + p.value, 0);
    const o = inv?.weapon?.overrides;
    if (o?.attack !== void 0 || o?.damage !== void 0) {
      warnings.push({ code: "WEAPON_OVERRIDE", level: "info", ref: "equipment", message: tr(`${name}: valor definido \xE0 m\xE3o.`, `${name}: value set by hand.`) });
      if (o.attack !== void 0) attack = o.attack;
      if (o.damage !== void 0) damageBonus = o.damage;
    }
    const etched = (inv?.runes?.property ?? []).map((id) => rules.get(id)?.name ?? id);
    const slots = Math.min(4, propertyRuneSlots(inv?.relic ? inv.runes?.potency ?? 0 : potency, inv?.material?.id, rules) + (owned2?.mods.includes("rune-capacity") ? 1 : 0));
    const capacity = relicRuneCapacity(inv?.relic, ctx.level, "weapon", slots, etched);
    const runes = capacity.activeGifts.length ? [.../* @__PURE__ */ new Set([...capacity.activeEtched, ...capacity.activeGifts.map((g) => g.rune)])] : capacity.activeEtched;
    if (capacity.used > slots) warnings.push({ code: "RUNE_SLOTS", level: "warn", ref: "equipment", message: tr(`${name}: mais runas de propriedade que a pot\xEAncia permite (GM Core pp. 224\u2013225).`, `${name}: more property runes than the potency allows (GM Core pp. 224\u2013225).`) });
    const extraDamage = [];
    const noHit = runes.filter((r) => !RUNE_HIT[runeBase(r)]);
    for (const r of runes) {
      const hit = RUNE_HIT[runeBase(r)];
      if (hit && !extraDamage.includes(hit)) extraDamage.push(hit);
    }
    if (noHit.length) warnings.push({ code: "UNSUPPORTED_EFFECT", level: "info", ref: "equipment", message: tr(`Efeito n\xE3o calculado: runas de ${name} sem dano fixo no acerto (${noHit.join(", ")}).`, `Effect not calculated: ${name}'s runes without flat hit damage (${noHit.join(", ")}).`) });
    if (features.has("precision")) extraDamage.push(`${ctx.level >= 19 ? 3 : ctx.level >= 11 ? 2 : 1}d8 precision`);
    const own = base2.name === "Fist" && features.has("powerful fist") ? "d6" : (w.die ?? "d4").replace(/^1/, "");
    const die = stepped.has(base2.name.toLowerCase()) || humbleStrike(features, category) ? simplicityDie(own, category) : ctx.shieldStep && /^shield (bash|boss|spikes)$/i.test(base2.name) ? nextDie(own) : own;
    const spirit = spiritStriking(features, rank);
    if (spirit) extraDamage.push(spirit);
    const sneak = sneakAttackDice(features, ctx.level, {
      ranged,
      finesse,
      agile: low2.includes("agile"),
      category,
      die,
      favored: (ctx.favoredWeapons ?? []).some((f) => f.toLowerCase() === base2.name.toLowerCase())
    });
    if (sneak) extraDamage.push(sneak);
    const precise = preciseStrikeDamage(features, ctx.level, { ranged, finesse, agile: low2.includes("agile"), thrown: low2.includes("thrown") });
    if (precise) extraDamage.push(precise);
    const slinger = slingersPrecision(features, group, low2);
    if (slinger) extraDamage.push(slinger);
    const boosted = innovation?.kind === "armor" ? category === "unarmed" ? !ranged : !!inv && !ranged && innovation.boostWeapon === inv.key : !!owned2;
    if (boosted) extraDamage.push(...innovation.boost);
    for (const extra2 of inv?.weapon?.extraDamage ?? []) if (!extraDamage.includes(extra2)) extraDamage.push(extra2);
    const matEntry = inv?.material ? rules.get(inv.material.id) : void 0;
    const material = matEntry ? inv?.material?.grade ? `${matEntry.name} (${GRADE_LABEL[inv.material.grade]})` : matEntry.name : void 0;
    const display = [potency ? `+${potency}` : "", STRIKING_NAME[striking] ?? "", ...runes, material ?? "", name].filter(Boolean).join(" ");
    return {
      key,
      name,
      display,
      category,
      group: weaponGroup(base2.name, w.group),
      die,
      dice: 1 + striking,
      damageType: w.damageType ?? "",
      attack,
      damageBonus,
      traits,
      attackParts,
      damageParts,
      range: w.range,
      potency,
      striking,
      runes,
      material,
      extraDamage
    };
  };
  const plainBomb = rules.byName("Alchemical Bomb", "weapon");
  const bombWeapon = plainBomb?.item?.weapon && ctx.alchemy?.range ? { ...plainBomb, item: { ...plainBomb.item, weapon: { ...plainBomb.item.weapon, range: ctx.alchemy.range } } } : plainBomb;
  const splashOf = (name, base2) => {
    const total2 = ctx.alchemy?.splash.of(base2) ?? base2;
    return `${name}: ${total2}${total2 === base2 ? "" : ` (base ${base2})`}`;
  };
  const splashes = [];
  for (const item of items) {
    if (!item.base?.item?.weapon) {
      if (!item.entry?.traits?.some((t) => /^bomb$/i.test(t)) || !bombWeapon?.item?.weapon) continue;
      const bomb = bombStats(item.entry.summary ?? "");
      if (!bomb) continue;
      const base2 = { ...bombWeapon, item: { ...bombWeapon.item, weapon: {
        ...bombWeapon.item.weapon,
        die: `d${bomb.faces}`,
        damageType: bomb.type.replace(/\b\w/, (c) => c.toUpperCase()),
        traitsRaw: item.entry.traits ?? []
      } } };
      const strike2 = weaponStrike(item.key, item.name, base2, item.inv);
      if (!strike2) continue;
      if (bomb.item > strike2.potency) {
        strike2.attack += bomb.item - strike2.potency;
        strike2.attackParts = [...strike2.attackParts.filter((p) => p.label !== tr("Pot\xEAncia", "Potency")), { label: tr("Item", "Item"), value: bomb.item }];
      }
      strike2.dice = bomb.count;
      strike2.striking = bomb.count - 1;
      strike2.potency = Math.max(bomb.item, strike2.potency);
      strike2.display = item.inv.customName ?? item.name;
      if (bomb.persistent) strike2.extraDamage = [`${bomb.persistent} persistent ${bomb.type}`, ...strike2.extraDamage];
      if (bomb.splash) splashes.push(splashOf(item.name, bomb.splash));
      strikes.push(strike2);
      continue;
    }
    const strike = weaponStrike(item.key, item.name, item.base, item.inv);
    if (strike) strikes.push(strike);
  }
  if (ctx.alchemy && bombWeapon?.item?.weapon) {
    const vialName = ctx.alchemy.poison ? POISON_VIAL : VERSATILE_VIAL;
    const tier = VIAL_TIERS.filter((t) => ctx.level >= t.level).at(-1);
    const bomb = bombStats(tier.text);
    const base2 = { ...bombWeapon, item: { ...bombWeapon.item, weapon: {
      ...bombWeapon.item.weapon,
      die: `d${bomb.faces}`,
      damageType: ctx.alchemy.poison ? "Poison" : "Acid",
      traitsRaw: ctx.alchemy.poison ? VIAL_TRAITS.map((t) => t === "Acid" ? "Poison" : t) : VIAL_TRAITS
    } } };
    const strike = weaponStrike("versatile-vial", vialName, base2);
    if (strike) {
      if (bomb.item > strike.potency) {
        strike.attack += bomb.item - strike.potency;
        strike.attackParts = [...strike.attackParts.filter((p) => p.label !== tr("Pot\xEAncia", "Potency")), { label: tr("Item", "Item"), value: bomb.item }];
      }
      strike.dice = bomb.count;
      strike.striking = bomb.count - 1;
      strike.potency = Math.max(bomb.item, strike.potency);
      strike.display = `${VERSATILE_VIAL} (${tier.name})`;
      splashes.push(splashOf(vialName, bomb.splash));
      strikes.push(strike);
    }
  }
  if (splashes.length) warnings.push({ code: "UNSUPPORTED_EFFECT", level: "info", ref: "equipment", message: tr(
    `Respingo das bombas, que a Ficha n\xE3o soma (acerta o alvo e quem est\xE1 a ${String((ctx.alchemy?.splash.feet ?? 5) * 0.3).replace(".", ",")} m, tamb\xE9m no erro por pouco): ${splashes.join("; ")}.`,
    `Bomb splash, which the Sheet does not add (hits the target and anyone within ${ctx.alchemy?.splash.feet ?? 5} feet, also on a near miss): ${splashes.join("; ")}.`
  ) });
  const wraps = items.find((i) => i.inv.invested && /handwraps of mighty blows/i.test(i.entry?.name ?? ""));
  const wrapRunes = wraps && { ...wraps.inv, weapon: void 0, material: void 0, relic: void 0 };
  const unarmedStrike = (key, name, source, weapon) => weaponStrike(key, name, { id: key, name, type: "weapon", source: source.source, remaster: source.remaster, aon: { id: "", url: "" }, item: { weapon: { category: "unarmed", ...weapon } } }, wrapRunes);
  for (const a of ctx.animalAttacks ?? []) {
    const strike = unarmedStrike(`animal:${a.name}`, a.name, { source: { id: "source:source-227", page: 74 }, remaster: true }, { group: "Brawling", die: a.die, damageType: a.damageType, traitsRaw: a.traits });
    if (strike) strikes.push({ ...strike, display: `${strike.display} \xB7 ${tr("em F\xFAria", "while raging")}` });
  }
  const owned = new Set(state.inventory.map((i) => (i.customName ?? rules.get(i.item)?.name ?? "").toLowerCase()));
  for (const a of ctx.naturalAttacks ?? []) {
    if (owned.has(a.name.toLowerCase()) || owned.has(a.name.replace(/ \(.+\)$/, "").toLowerCase())) continue;
    const strike = unarmedStrike(`natural:${a.name}`, a.name, a.source, { group: a.group || void 0, die: a.die, damageType: a.damageType, traitsRaw: a.traits, ...a.range ? { range: a.range } : {} });
    if (strike) strikes.push(strike);
  }
  const fist = rules.byName("Fist", "weapon") ?? rules.byName("Fist") ?? FIST;
  if (fist.item?.weapon) {
    const strike = weaponStrike("fist", fist.name, fist);
    if (strike) strikes.unshift(strike);
  }
  return { items, bulk: { total, light, encumberedAt, max, coins, size, bonuses }, invested, investedMax, money: { start, spent, remaining }, armor, shield, strikes };
}
function armorClass(eq, ctx) {
  const cat = eq.armor?.category ?? "unarmored";
  const rank = Math.max(ctx.defenses[cat] ?? 0, eq.armor?.rankAs ? ctx.defenses[eq.armor.rankAs] ?? 0 : 0);
  const prof = rank > 0 ? ctx.level + 2 * rank : 0;
  const dex = eq.armor ? Math.min(ctx.dex, eq.armor.dexCap) : ctx.dex;
  const parts = [{ label: tr("Base", "Base"), value: 10 }, { label: tr("DES", "DEX"), value: dex }, { label: ctx.label(rank), value: prof }];
  if (eq.armor && eq.armor.ac + eq.armor.potency) parts.push({ label: tr("Item", "Item"), value: eq.armor.ac + eq.armor.potency });
  if (!eq.armor && ctx.unarmoredPotency) parts.push({ label: tr("Item", "Item"), value: ctx.unarmoredPotency });
  return { total: parts.reduce((s, p) => s + p.value, 0), parts };
}

// src/modules/character-builder/mesaRules.ts
var DEFAULT_MESA_RULES = Object.freeze({
  sources: { allow: [] },
  legacy: false,
  rarity: { uncommon: "ask", rare: "ask" },
  variants: {
    freeArchetype: false,
    mythic: { enabled: false, progression: "level" },
    ancestralParagon: false,
    abp: false,
    pwl: false,
    dualClass: false,
    gradualBoosts: false
  },
  startingLevel: 1,
  wealth: "table",
  progression: { mode: "xp", xpPerLevel: 1e3 },
  exceptions: []
});
var restrictsSources = (rules) => rules.sources.allow.length > 0;
function allowsLegacyBook(rules, source) {
  return !(rules.sources.deny ?? []).includes(source);
}
function allowsBook(entry2, rules) {
  if (!entry2.remaster) return allowsLegacyBook(rules, entry2.source.id);
  return (!restrictsSources(rules) || rules.sources.allow.includes(entry2.source.id)) && !(rules.sources.deny ?? []).includes(entry2.source.id);
}

// src/modules/character-builder/engine/armorTraining.ts
var ARMORS = ["light", "medium", "heavy"];
var TRAINING = {
  "feat-5120": "next",
  // Armor Proficiency, Player Core pg. 252: perito no 13º
  "feat-6196": "pair",
  "feat-7892": "pair",
  "feat-6409": "pair",
  // Champion, Guardian e Sentinel Dedication
  "feat-5092": { adds: ["light"], follows: [] },
  // Rogue Dedication, Player Core pg. 221
  "feat-5841": { adds: ["heavy"], follows: ["medium"] },
  // Invulnerable Rager, Player Core 2 pg. 81
  "feat-4173": { adds: ["medium", "heavy"], follows: ARMORS }
  // Mountain Skin, Highhelm pg. 110
};
function armorTraining(feats, base2, level) {
  const now = { ...base2 };
  const best = (keys) => Math.max(0, ...keys.map((k) => base2[k] ?? 0));
  const out = [];
  const give = (key, rank) => {
    out.push([key, rank]);
    now[key] = Math.max(now[key] ?? 0, rank);
  };
  for (const { aon } of [...feats].sort((a, b) => a.level - b.level)) {
    const kind = TRAINING[aon ?? ""];
    if (!kind) continue;
    if (kind === "next") {
      const key = ARMORS.find((k) => !now[k]);
      if (key) give(key, level >= 13 ? 2 : 1);
    } else if (kind === "pair") {
      const rank = Math.max(1, best(ARMORS), level >= 13 ? Math.min(base2.unarmored ?? 0, 2) : 0);
      for (const key of now.light && now.medium ? ["heavy"] : ["light", "medium"]) give(key, rank);
    } else for (const key of kind.adds) give(key, Math.max(1, best(kind.follows)));
  }
  return out;
}

// src/modules/character-builder/engine/champion.ts
var BLESSED_SHIELD_LEVELS = [1, 7, 10, 13, 16, 19];
var BLESSED_HARDNESS = "Blessed Shield (+1 Hardness)";
var FEAT_NOTES2 = {
  "feat-5923": tr(
    "Auspicious Mount: a especializa\xE7\xE3o auspice (Player Core 2 pg. 98) n\xE3o est\xE1 na lista; se for ela, deixe a vaga da especializa\xE7\xE3o vazia e anote os efeitos da descri\xE7\xE3o.",
    "Auspicious Mount: the auspice specialization (Player Core 2 pg. 98) is not in the list; if you want it, leave the specialization empty and note its effects from the description."
  )
};

// src/modules/character-builder/engine/monk.ts
var incredibleMovement = (level) => level < 3 ? 0 : 10 + 5 * Math.floor((level - 3) / 4);
var MONK_MOVES = "feat:feat-6214";
var PERFECTIONS_PATH = "feat:feat-6216";
var STUDENT_OF_PERFECTION = "feat:feat-900";
var ADVANCED_MONASTIC = [{
  key: "MartialProficiency",
  slug: "advanced-monastic-weaponry",
  sameAs: "unarmed",
  maxRank: "master",
  definition: ["item:trait:monk", "item:category:advanced"]
}];
var weaponRules = (entry2) => entry2.id === "feat:feat-7108" || entry2.id === "feat:feat-5997" ? ADVANCED_MONASTIC : entry2.rules ?? [];
var B = tr("concuss\xE3o", "bludgeoning");
var P = tr("perfura\xE7\xE3o", "piercing");
var S = tr("corte", "slashing");
var FIRE = tr("fogo", "fire");
var STANCE_STRIKES = {
  "feat-5976": { strike: "crane wing", die: "d6", type: B, traits: "agile, finesse, nonlethal, unarmed" },
  "feat-5977": { strike: "dragon tail", die: "d10", type: B, traits: "backswing, nonlethal, unarmed" },
  "feat-5980": { strike: "falling stone", die: "d8", type: B, traits: "forceful, nonlethal, unarmed" },
  "feat-5982": { strike: "stumbling swing", die: "d8", type: B, traits: "agile, backstabber, finesse, nonlethal, unarmed" },
  "feat-5983": { strike: "tiger claw", die: "d8", type: S, traits: "agile, finesse, nonlethal, unarmed" },
  "feat-5984": { strike: "wolf jaw", die: "d8", type: P, traits: "agile, backstabber, finesse, nonlethal, unarmed" },
  "feat-5990": { strike: "cobra fang", die: "d4", type: P, traits: "agile, deadly d10, finesse, unarmed, venomous" },
  "feat-6010": { strike: "shadow grasp", die: "d4", type: tr("vazio", "void"), traits: "agile, grapple, reach, unarmed" },
  "feat-6011": { strike: "iron sweep", die: "d8", type: B, traits: "nonlethal, parry, sweep, unarmed" },
  "feat-6015": { strike: "lashing branch", die: "d8", type: S, traits: "agile, finesse, nonlethal, unarmed" },
  "feat-6017": { strike: "wind crash", die: "d6", type: B, traits: "agile, nonlethal, propulsive, unarmed", ranged: true },
  "feat-1733": { strike: "gorilla slam", die: "d8", type: B, traits: "backswing, forceful, grapple, nonlethal, unarmed" },
  "feat-2981": { strike: "flashing spark", die: "d8", type: S, traits: "forceful, nonlethal, sweep, unarmed" },
  "feat-7106": { strike: "ramming horn", die: "d8", type: B, traits: "forceful, nonlethal, shove, unarmed" },
  "feat-7107": { strike: "gale blossom", die: "d6", type: S, traits: "agile, finesse, nonlethal, shove, unarmed" },
  "feat-7110": { strike: "shattering earth", die: "d8", type: B, traits: "backswing, fatal d12, reach, unarmed" },
  "feat-7492": { strike: "flooded river", die: "d8", type: B, traits: "nonlethal, trip, unarmed, water" },
  "feat-7493": { strike: "flowing wave", die: "d6", type: B, traits: "agile, disarm, finesse, nonlethal, trip, unarmed, water" },
  "feat-2269": { strike: "fire talon", die: "d4", type: FIRE, traits: "agile, finesse, fire, nonlethal, unarmed" },
  "feat-936": { strike: "fire talon", die: "d4", type: FIRE, traits: "agile, finesse, fire, nonlethal, unarmed" },
  "feat-4077": { strike: "stinging lash", die: "d6", type: S, traits: "finesse, nonlethal, reach, unarmed" },
  "feat-2729": { strike: "stinging lash", die: "d8", type: S, traits: "finesse, nonlethal, reach, unarmed" }
};
function stanceNote(entry2, ctx) {
  const s = STANCE_STRIKES[entry2.aon?.id ?? ""];
  if (!s) return void 0;
  const { str, dex } = ctx.mod;
  const attribute = s.ranged ? dex : /\bfinesse\b/.test(s.traits) ? Math.max(str, dex) : str;
  const attack = attribute + ctx.potency + (ctx.rank > 0 ? ctx.level + 2 * ctx.rank : 0);
  const bonus = (s.ranged && str > 0 ? Math.floor(str / 2) : str) + ctx.spec;
  const signed = (n) => n < 0 ? `${n}` : `+${n}`;
  const damage = `${ctx.dice}${s.die}${bonus ? signed(bonus) : ""}`;
  return tr(
    `${entry2.name}: na postura, o golpe ${s.strike} tem ataque ${signed(attack)} e dano ${damage} de ${s.type} (${s.traits}). Ele n\xE3o aparece nos Golpes, e os outros efeitos da postura n\xE3o entram nos n\xFAmeros.`,
    `${entry2.name}: in the stance, the ${s.strike} Strike has ${signed(attack)} to hit and deals ${damage} ${s.type} (${s.traits}). It isn't listed among the Strikes, and the stance's other effects aren't in the numbers.`
  );
}

// src/modules/character-builder/engine/compile.ts
var CLASS_DC_RANK = 1;
var RANK_NAME = {
  0: tr("Destreinado", "Untrained"),
  1: tr("Treinado", "Trained"),
  2: tr("Perito", "Expert"),
  3: tr("Mestre", "Master"),
  4: tr("Lend\xE1rio", "Legendary")
};
var rankName = (rank) => RANK_NAME[rank];
function armorSkillPenalty(armor) {
  const out = {};
  if (!armor) return out;
  const traits = new Set((armor.traits ?? []).map((t) => t.toLowerCase()));
  for (const [skill, attr] of Object.entries(SKILL_ATTRIBUTE)) {
    if (attr !== "str" && attr !== "dex") continue;
    let penalty = armor.checkPenalty;
    if (traits.has("flexible") && (skill === "acrobatics" || skill === "athletics")) penalty = 0;
    if (traits.has("noisy") && skill === "stealth") penalty = armor.rawCheckPenalty ?? armor.checkPenalty;
    if (penalty < 0) out[skill] = penalty;
  }
  return out;
}
var proficiencyBonus = (rank, level) => rank > 0 ? level + 2 * rank : 0;
var SHIELD_BLOCK_GRANT = { key: "GrantItem", uuid: "Compendium.pf2e.feats-srd.Item.Shield Block", grantId: "feat:feat-5212" };
var stat = (parts, base2 = 0) => ({
  total: base2 + parts.reduce((sum, p) => sum + p.value, 0),
  parts: base2 ? [{ label: tr("Base", "Base"), value: base2 }, ...parts] : parts
});
function sourceWarnings(entry2, ctx, ref, warnings) {
  const rules = ctx.mesaRules;
  if (rules && entry2.source.id !== "mesa") {
    const allowed = allowsBook(entry2, rules);
    const exception = rules.exceptions.some((e) => e.buildId === ctx.buildId && e.ids.includes(entry2.id));
    if (entry2.remaster && !allowed && !exception) {
      warnings.push({ code: "SOURCE_NOT_ALLOWED", level: "warn", ref, entryId: entry2.id, message: tr(`${entry2.name}: livro n\xE3o liberado nesta mesa.`, `${entry2.name}: book not allowed at this table.`) });
    }
    if (!entry2.remaster && !allowed && !exception) {
      warnings.push({ code: "LEGACY_NOT_ALLOWED", level: "warn", ref, entryId: entry2.id, message: tr(`${entry2.name}: conte\xFAdo pr\xE9-Remaster n\xE3o liberado nesta mesa.`, `${entry2.name}: pre-Remaster content not allowed at this table.`) });
    }
    const rarity = entry2.rarity === "uncommon" ? rules.rarity.uncommon : entry2.rarity === "rare" || entry2.rarity === "unique" ? rules.rarity.rare : "allow";
    if (rarity !== "allow" && !exception) {
      warnings.push({
        code: rarity === "deny" ? "RARITY_DENIED" : "RARITY_ASK",
        level: "warn",
        ref,
        entryId: entry2.id,
        message: rarity === "deny" ? tr(`${entry2.name}: raridade n\xE3o permitida nesta mesa.`, `${entry2.name}: rarity not allowed at this table.`) : tr(`${entry2.name}: ${entry2.rarity === "uncommon" ? "incomum" : "raro"} \u2014 combine com o GM.`, `${entry2.name}: ${entry2.rarity} \u2014 check with the GM.`)
      });
    }
  }
  for (const effect of mixedBloodline(entry2) ? [] : entry2.unsupported ?? []) {
    if (variableGiftNote(entry2, effect)) continue;
    if (entry2.background && backgroundLoreChoice(entry2) && (/^Lore\b/i.test(effect.trim()) || /\bLore for\b/i.test(effect))) continue;
    if (entry2.class && (/^attribute:/i.test(effect) || /skills? determined by your/i.test(effect))) continue;
    if (entry2.class && /\bfirearms and crossbows\b/i.test(effect) && (entry2.rules ?? []).some((r) => r.key === "MartialProficiency")) continue;
    if (entry2.class && /^trained in alchemical bombs$/i.test(effect.trim()) && (entry2.rules ?? []).some((r) => typeof r.path === "string" && r.path.includes(".weapon-base-alchemical-bomb."))) continue;
    if (entry2.class && effect === "casting: mixed" && entry2.name === "Animist") continue;
    if (entry2.ancestry && effect === "CreatureSize" && ancestrySizeOptions(entry2).length) continue;
    if (silentEffect(effect)) continue;
    warnings.push({ code: "UNSUPPORTED_EFFECT", level: "info", ref, message: effectMessage(entry2.name, effect) });
  }
}
var ANCESTRY_SIZE = "ancestry-size";
function ancestrySizeOptions(ancestry) {
  for (const rule of ancestry?.rules ?? []) {
    if (rule.key !== "ChoiceSet" || !Array.isArray(rule.choices)) continue;
    const opts = rule.choices.filter((c) => typeof c.value?.size === "string" && typeof c.value?.hitPoints === "number").map((c) => {
      const size = String(c.value.size).toLowerCase();
      return { size, label: size[0].toUpperCase() + size.slice(1), hp: c.value.hitPoints };
    });
    if (opts.length) return opts;
  }
  return [];
}
function mythicDestinyWarnings(state, taken, level, warnings) {
  const destiny = (t) => (t.entry.traits ?? []).some((x) => /^destiny$/i.test(x));
  const at12 = taken.find((t) => t.slot === "mythic-feat-12");
  if (level >= 12 && at12 && !destiny(at12)) {
    warnings.push({ code: "MYTHIC_DESTINY", level: "warn", ref: "mythic-feat-12", message: tr(
      `${at12.entry.name}: no 12\xBA, o talento m\xEDtico precisa ser a dedica\xE7\xE3o de um destino m\xEDtico (War of Immortals pg. 77).`,
      `${at12.entry.name}: at 12th level, the mythic feat must be a mythic destiny dedication (War of Immortals pg. 77).`
    ) });
  } else if (level >= 12 && !at12 && !state.choices["mythic-feat-12"]) {
    warnings.push({ code: "MYTHIC_DESTINY", level: "info", ref: "mythic-feat-12", message: tr("N\xEDvel 12: o talento m\xEDtico precisa ser o de um destino m\xEDtico (War of Immortals pg. 77).", "Level 12: the mythic feat must be a mythic destiny feat (War of Immortals pg. 77).") });
  }
  const destinies = new Set(taken.filter((t) => destiny(t) && /dedication$/i.test(t.entry.name)).map((t) => t.entry.name));
  if (destinies.size > 1) {
    warnings.push({ code: "MYTHIC_DESTINY", level: "warn", ref: "mythic-feat-12", message: tr(
      `S\xF3 um destino m\xEDtico por personagem (War of Immortals pg. 77): ${[...destinies].join(", ")}.`,
      `Only one mythic destiny per character (War of Immortals pg. 77): ${[...destinies].join(", ")}.`
    ) });
  }
}
var MODELED_SUBCLASS_DEDICATIONS = /* @__PURE__ */ new Set(["feat:feat-7232", "feat:feat-7256", "feat:feat-7505", "feat:feat-3267", "feat:feat-7958"]);
var UNCALCULATED_VARIANTS = [
  ["pwl", "Proficiency without Level", "GM Core pg. 85"],
  ["dualClass", "Dual-Class PCs", "Gamemastery Guide pg. 192"],
  ["gradualBoosts", "Gradual Ability Boosts", "Gamemastery Guide pg. 182"]
];
var snareFormulas = (has2, crafting) => (has2.has("snare crafting") ? 4 : 0) + (has2.has("snare specialist") ? 3 * Math.max(0, crafting - 1) : 0);
var ALCHEMICAL_SCIENCES = /* @__PURE__ */ new Set(["methodology:methodology-5", "methodology:methodology-1"]);
var ALCHEMICAL_DISCOVERIES = "feat:feat-5946";
var alchemicalFormulas = (has2, sciencesLevel, discoveriesAt) => (has2.has("alchemical crafting") ? 4 : 0) + (sciencesLevel ? 2 + (sciencesLevel - 1) + (discoveriesAt ? Math.max(0, sciencesLevel - discoveriesAt) : 0) : 0);
var D6_FIST = /* @__PURE__ */ new Set([
  "monk dedication",
  "arcane fists",
  "martial artist dedication",
  "spirit warrior dedication",
  "mummy dedication",
  "hand of the lich",
  "ferrousoul",
  "warrior automaton",
  "warrior jotunborn"
]);
var BARDIC_LORE = /* @__PURE__ */ new Set(["feat:feat-4573", "feat:feat-179"]);
var SUBCLASS_PROFICIENCIES = {
  "racket:racket-7": [{ target: "medium", rank: 1 }],
  // War of Immortals pg. 58: "You're trained in … medium armor"; as subidas acompanham a armadura leve (abaixo).
  [AVENGER]: [{ target: "medium", rank: 1 }]
};
var DOCTRINE_SUPPLEMENT = {
  "doctrine:doctrine-5": [{ level: 13, requires: "divine defense", proficiencies: [{ target: "light", rank: 2 }, { target: "medium", rank: 2 }] }],
  // Battle Harbinger, Initial Creed: "At 13th level when you gain the Divine Defense class feature, you also gain expert
  // proficiency in light and medium armor" (Divine Mysteries pg. 272).
  "doctrine:doctrine-6": [{ level: 13, requires: "divine defense", proficiencies: [{ target: "light", rank: 2 }, { target: "medium", rank: 2 }] }]
};
var DOCTRINE_STEPS = {
  "doctrine:doctrine-6": [
    { level: 1, proficiencies: [{ target: "light", rank: 1 }, { target: "medium", rank: 1 }, { target: "fortitude", rank: 2 }, { target: "martial", rank: 1 }] },
    { level: 5, proficiencies: [{ target: "deity-weapon", rank: 2 }, { target: "martial", rank: 2 }, { target: "simple", rank: 2 }, { target: "unarmed", rank: 2 }, { target: "classDC", rank: 2 }] },
    { level: 11, proficiencies: [{ target: "spell", rank: 2 }] },
    { level: 13, proficiencies: [{ target: "deity-weapon", rank: 3 }, { target: "fortitude", rank: 3 }] },
    { level: 15, proficiencies: [{ target: "classDC", rank: 3 }, { target: "will", rank: 3 }] },
    { level: 19, proficiencies: [{ target: "light", rank: 3 }, { target: "medium", rank: 3 }, { target: "unarmored", rank: 3 }, { target: "classDC", rank: 4 }] }
  ]
};
var OWNED_SUPPLEMENT = {
  "class-feature:class-feature-736": [{
    key: "ActiveEffectLike",
    mode: "upgrade",
    path: "system.proficiencies.spellcasting.rank",
    value: 3,
    predicate: [{ or: ["feat:initiate-warden", "feature:vindicator"] }]
  }]
};
var RANK_WORD = { trained: 1, expert: 2, master: 3, legendary: 4 };
function coveredByCustomUpgrade(note, upgrades) {
  const m = /^\s*((?:simple|martial|advanced)(?:(?:,| and|, and) (?:simple|martial|advanced))*) (firearms and crossbows) → (trained|expert|master|legendary)\s*$/i.exec(note);
  if (!m) return false;
  const cats = m[1].toLowerCase().match(/simple|martial|advanced/g) ?? [];
  const rank = RANK_WORD[m[3].toLowerCase()];
  return cats.length > 0 && cats.every((c) => (upgrades[`${c}-firearms-crossbows`] ?? 0) >= rank);
}
var LANGUAGE_GRANTS = { "druid dedication": "Wildsong" };
function compileBuild(input, baseCtx) {
  const state = relinkCustomItems(relinkCustomFeats(input, baseCtx.rules), baseCtx.rules);
  const compiled = compileSnapshot(state, baseCtx);
  const featEligibility = featHistory(
    compiled.taken,
    compiled.featChildren,
    state,
    compiled.warnings,
    (at) => compileSnapshot({ ...at, inventory: [], formulas: [], companions: at.companions.filter((pet) => pet.kind === "eidolon") }, baseCtx),
    archetypeFamily(baseCtx.rules)
  );
  const companionConfig = compileCompanions(
    state,
    adjustedClass(
      baseCtx.rules.get(state.class.id),
      selectedClassArchetype(state.choices[CLASS_ARCHETYPE], baseCtx.rules.get(state.class.id))
    ),
    compiled.taken,
    compiled.classChoices,
    baseCtx.rules,
    compiled.pending,
    compiled.warnings
  );
  configureSpecialCompanions(state, baseCtx, compiled, companionConfig.companionRequirements, companionConfig.companions);
  compiled.pending.sort((a, b) => a.level - b.level);
  return { ...compiled, ...companionConfig, featEligibility };
}
var witchCaster = (casters) => casters.find((c) => c.key === "class" && c.name === "Witch") ?? casters.find((c) => c.key === "archetype:witch");
function bloodlineOf(casters) {
  const own = casters.find((c) => c.key === "class" && c.name === "Sorcerer");
  const caster = own ?? casters.find((c) => c.key === "archetype:sorcerer");
  return caster && { tradition: caster.tradition, own: !!own };
}
function eidolonOf(type, casters, state, has2) {
  if (!type) return void 0;
  const caster = casters.find((c) => c.key === "class" && c.name === "Summoner") ?? casters.find((c) => c.key === "archetype:summoner");
  const own = state.companions.find((pet) => pet.kind === "eidolon")?.choices;
  return { tradition: caster?.tradition ?? null, phantom: / phantom$/i.test(type.name), attackTraits: own && eidolonAttackTraits(own, has2.has("advanced weaponry")) };
}
function compileSnapshot(state, baseCtx) {
  const ctx = { ...baseCtx, rules: withCustom(baseCtx.rules, state) };
  const { rules } = ctx;
  const level = Math.min(20, Math.max(1, state.level));
  const pending = [];
  const warnings = [];
  const used = /* @__PURE__ */ new Set();
  const missingRefs = /* @__PURE__ */ new Set();
  const ancestry = rules.get(state.origin.ancestry);
  const heritage = rules.get(state.origin.heritage);
  const background = completeBackground(rules.get(state.origin.background));
  const baseClass = rules.get(state.class.id);
  const choice = state.choices[CLASS_ARCHETYPE];
  const archetypeId = selectedClassArchetype(choice, baseClass);
  const spec = archetypeId ? CLASS_ARCHETYPES[archetypeId] : void 0;
  const archetype = rules.get(archetypeId);
  const subclassIds = chosenSubclasses(state.choices, baseClass?.name);
  const cls = subclassAdjustedClass(adjustedClass(namedFeatures(baseClass), archetypeId), subclassIds);
  if (archetypeId) {
    used.add(CLASS_ARCHETYPE);
    if (archetype) sourceWarnings(archetype, ctx, CLASS_ARCHETYPE, warnings);
  }
  const missing = (id, entry2, key, label) => {
    if (!id) pending.push({ key, label, level: 1, missing: 1 });
    else if (!entry2) warnings.push({ code: "ENTRY_NOT_FOUND", level: "error", ref: key, message: tr(`${label}: n\xE3o est\xE1 no cat\xE1logo atual (${id}).`, `${label}: not in the current catalog (${id}).`) });
  };
  missing(state.origin.ancestry, ancestry, "ancestry", tr("Ancestralidade", "Ancestry"));
  missing(state.origin.heritage, heritage, "heritage", tr("Heran\xE7a", "Heritage"));
  missing(state.origin.background, background, "background", tr("Background", "Background"));
  missing(state.class.id, cls, "class", tr("Classe", "Class"));
  for (const [entry2, ref] of [[ancestry, "ancestry"], [heritage, "heritage"], [background, "background"], [cls, "class"]]) {
    if (entry2) sourceWarnings(entry2, ctx, ref, warnings);
  }
  const heritageOf = heritage?.heritage?.ancestry;
  if (heritage && ancestry && heritageOf && heritageOf.toLowerCase() !== ancestry.name.toLowerCase()) {
    warnings.push({ code: "HERITAGE_MISMATCH", level: "warn", ref: "heritage", message: tr(`${heritage.name} \xE9 heran\xE7a de ${heritageOf}, n\xE3o de ${ancestry.name}.`, `${heritage.name} is a ${heritageOf} heritage, not ${ancestry.name}.`) });
  }
  const sizeOptions = ancestrySizeOptions(ancestry);
  const sizeChoice = state.choices[ANCESTRY_SIZE];
  const chosenSize = sizeOptions.length && sizeChoice && "value" in sizeChoice ? sizeOptions.find((o) => o.size === sizeChoice.value) : void 0;
  if (sizeOptions.length) {
    if (chosenSize) used.add(ANCESTRY_SIZE);
    else pending.push({ key: ANCESTRY_SIZE, label: tr(`${ancestry.name}: tamanho`, `${ancestry.name}: size`), level: 1, missing: 1 });
  }
  const ancestryHp = chosenSize ? chosenSize.hp : ancestry?.ancestry?.hp;
  const ancestrySize = chosenSize ? chosenSize.label : ancestry?.ancestry?.size ?? null;
  if (ancestry && ancestryHp === void 0 && !sizeOptions.length) {
    warnings.push({ code: "ANCESTRY_HP_UNKNOWN", level: "warn", ref: "ancestry", message: tr(`${ancestry.name}: o cat\xE1logo n\xE3o traz os PV da ancestralidade; o total sai sem eles.`, `${ancestry.name}: the catalog has no ancestry HP; the total leaves them out.`) });
  }
  const attrs = compileAttributes(state, ancestry, background, cls, pending, warnings);
  for (const g of attrs.groups) if (g.key !== "class-key") used.add(g.key);
  const mod = attrs.result.mod;
  const keyAttribute = attrs.groups.find((g) => g.key === "class-key")?.fixed[0] ?? attrs.groups.find((g) => g.key === "class-key")?.chosen[0] ?? null;
  const classDcAttribute = [...subclassIds].map((id) => SUBCLASS_CLASS_DC[id]).find(Boolean) ?? keyAttribute;
  const c = cls?.class;
  const r = (v) => v ?? 0;
  const proficiency = {
    perception: r(c?.perception),
    fortitude: r(c?.saves?.fortitude),
    reflex: r(c?.saves?.reflex),
    will: r(c?.saves?.will),
    classDC: cls ? CLASS_DC_RANK : 0,
    spell: c?.spellcasting ?? 0,
    attacks: Object.fromEntries(Object.entries(c?.attacks ?? {}).filter(([k]) => k !== "deity")),
    defenses: { ...c?.defenses ?? {} }
  };
  const has2 = /* @__PURE__ */ new Set();
  if (archetype && baseClass) for (const n of [archetype.name, `${archetype.name} ${baseClass.name}`]) has2.add(n.toLowerCase());
  const awarded = [];
  const features = [];
  const extraRanks = {};
  let deityWeaponRank = c?.attacks?.deity ?? 0;
  const upgrade = (target, rank) => {
    if (target === "deity-weapon") {
      if (deityWeaponRank < rank) deityWeaponRank = rank;
    } else if (target === "perception" || target === "fortitude" || target === "reflex" || target === "will" || target === "classDC") {
      if (proficiency[target] < rank) proficiency[target] = rank;
    } else if (["simple", "martial", "advanced", "unarmed"].includes(target)) {
      const k = target;
      if ((proficiency.attacks[k] ?? 0) < rank) proficiency.attacks[k] = rank;
    } else if (["light", "medium", "heavy", "unarmored"].includes(target)) {
      const k = target;
      if ((proficiency.defenses[k] ?? 0) < rank) proficiency.defenses[k] = rank;
    } else if (target === "spell") {
      if (proficiency.spell < rank) proficiency.spell = rank;
    } else extraRanks[target] = Math.max(extraRanks[target] ?? 0, rank);
  };
  const featureOwned = [];
  const customDefs = [...(cls?.rules ?? []).filter((r2) => r2.key === "MartialProficiency")];
  for (const r2 of cls?.rules ?? []) {
    const slug = r2.key === "ActiveEffectLike" && r2.mode === "upgrade" && !r2.predicate && typeof r2.path === "string" ? /^system\.proficiencies\.attacks\.(weapon-base-[a-z-]+)\.rank$/.exec(r2.path)?.[1] : void 0;
    const v = typeof r2.value === "number" ? r2.value : Number(r2.value);
    if (slug && Number.isFinite(v)) upgrade(slug, v);
  }
  for (const ref of c?.features ?? []) {
    const entry2 = ref.id ? rules.get(ref.id) : void 0;
    const name = ref.name.replace(/^\(Choice\) /, "");
    features.push({ level: ref.level, name, id: ref.id });
    if (ref.level > level) continue;
    has2.add(name.toLowerCase());
    if (!entry2) continue;
    for (const p2 of entry2.classFeature?.proficiencies ?? []) upgrade(p2.target, p2.rank);
    const ownedRules = [...entry2.rules ?? [], ...OWNED_SUPPLEMENT[entry2.id] ?? []].filter((r2) => r2.key === "ActiveEffectLike" && r2.mode === "upgrade" && typeof r2.path === "string" && r2.predicate && ownedPredicate(r2.predicate, /* @__PURE__ */ new Set()) !== null && rankTarget(r2.path));
    for (const r2 of ownedRules) featureOwned.push({ path: r2.path, value: r2.value, predicate: r2.predicate });
    const customUpgrades = {};
    for (const r2 of entry2.rules ?? []) {
      if (r2.key === "MartialProficiency") customDefs.push(r2);
      else if (r2.key === "ActiveEffectLike" && r2.mode === "upgrade" && !r2.predicate && typeof r2.path === "string") {
        const slug = /^system\.proficiencies\.attacks\.([a-z-]+)\.rank$/.exec(r2.path)?.[1];
        const v = typeof r2.value === "number" ? r2.value : Number(r2.value);
        if (slug && !["simple", "martial", "advanced", "unarmed"].includes(slug) && Number.isFinite(v)) {
          upgrade(slug, v);
          customUpgrades[slug] = Math.max(customUpgrades[slug] ?? 0, v);
        }
      }
    }
    const handled = GROUP_FEATURES.some((g) => g.name.test(ref.name)) || SAVE_CHOICE_FEATURES.some((f) => f.name.test(ref.name)) || ownedRules.length > 0;
    for (const note of handled ? [] : (entry2.unsupported ?? []).filter((u) => u.startsWith("proficiency:") && !coveredByCustomUpgrade(u.slice(12), customUpgrades) && !(/^\s*alchemical bombs → /i.test(u.slice(12)) && customUpgrades["weapon-base-alchemical-bomb"]))) {
      warnings.push({ code: "UNSUPPORTED_EFFECT", level: "info", ref: "class", message: effectMessage(entry2.name, note.slice(13)) });
    }
    for (const rule of entry2.rules ?? (entry2.name === "Shield Block" ? [SHIELD_BLOCK_GRANT] : [])) {
      const feat = grantedFeat(rule, rules, missingRefs);
      if (feat) awarded.push({ entry: feat, level: ref.level, source: entry2.name });
      const action = grantedActionName(rule)?.toLowerCase();
      if (action && PREREQ_ACTIONS.has(action)) has2.add(action);
    }
  }
  if (archetypeId === WAR_MAGE) {
    upgrade("martial", proficiency.attacks.simple ?? 0);
    if (level >= 11) for (const target of ["light", "medium", "unarmored"]) upgrade(target, 2);
    const shieldBlock = rules.get("feat:feat-5212");
    if (shieldBlock) awarded.push({ entry: shieldBlock, level: 1, source: "War Magic" });
    else warnings.push({ code: "ENTRY_NOT_FOUND", level: "warn", ref: CLASS_ARCHETYPE, message: tr("Shield Block ainda n\xE3o foi carregado.", "Shield Block has not loaded yet.") });
  }
  const grant = (id, at, source) => {
    const entry2 = rules.get(id);
    if (entry2) awarded.push({ entry: entry2, level: at, source });
    else warnings.push({ code: "ENTRY_NOT_FOUND", level: "warn", ref: CLASS_ARCHETYPE, message: tr(`${source}: talento concedido fora das listas carregadas (${id}).`, `${source}: granted feat not in the loaded lists (${id}).`) });
  };
  if (archetypeId === RUNELORD) grant(ADVANCED_SCHOOL_SPELL, 8, "Runelord");
  if (archetypeId === PALATINE_DETECTIVE) grant(QUICK_IDENTIFICATION, 1, "Esoterica");
  if (archetypeId === WARRIOR_OF_LEGEND) grant(DIEHARD, 1, "Warrior of Legend");
  for (const id of subclassIds) for (const g of SUBCLASS_GRANTS[id] ?? []) if (g.level <= level) grant(g.id, g.level, g.source);
  const favored = favoredWeapons(state, rules);
  const simplicity = [...subclassIds].map((id) => SIMPLICITY_GRANTS[id]).find((g) => g?.className === cls?.name);
  const simplicityNoted = Object.entries(state.choices).some(([key, c2]) => key.startsWith("extra-") && "id" in c2 && isDeadlySimplicity(c2.id));
  if (simplicity && favored.length && !simplicityNoted) {
    const applies = simplicityApplies(favored, rules, simplicity.smallUnarmed);
    if (applies === "yes") grant(DEADLY_SIMPLICITY, 1, simplicity.source);
    else if (applies === "unknown") warnings.push({ code: "UNSUPPORTED_EFFECT", level: "info", ref: "class-deity", message: tr(
      `${simplicity.source}: confira se a arma favorecida (${favored.join(", ")}) d\xE1 Deadly Simplicity; se der, anote-o como talento concedido.`,
      `${simplicity.source}: check whether the favored weapon (${favored.join(", ")}) grants Deadly Simplicity; if so, add it as a granted feat.`
    ) });
  }
  if (spec?.drops) used.add(`class-choice:${spec.drops}`);
  const classChoices = [
    ...classChoiceSlots(cls, ctx.classOptions ?? []).filter((slot) => slot.type !== spec?.drops),
    ...elementSlots(cls, state.choices, ctx.classOptions ?? []),
    ...runeSlots(state.choices, ctx.classOptions ?? [], !!variantFlags(state, ctx.mesaRules).freeArchetype, state.origin.heritage)
  ].map((slot) => {
    const raw = state.choices[slot.key];
    const fixed = spec?.subclass?.startsWith(slot.type + ":") ? spec.subclass : void 0;
    const saved = raw && "id" in raw ? raw.id : void 0;
    const chosen = fixed ?? saved;
    if (fixed && saved && fixed !== saved) {
      warnings.push({
        code: "REPLACED_SUBCLASS",
        level: "info",
        ref: CLASS_ARCHETYPE,
        message: tr("A subclasse anterior fica guardada enquanto o arqu\xE9tipo de classe estiver ativo.", "Your previous subclass is saved while the class archetype is active.")
      });
    }
    if (slot.level <= level) {
      used.add(slot.key);
      if (!chosen) pending.push({ key: slot.key, label: slot.label, level: slot.level, missing: 1 });
      const entry2 = chosen ? rules.get(chosen) ?? slot.options.find((o) => o.id === chosen) : void 0;
      const owner = archetypeOfSubclass(chosen);
      if (owner && archetypeId !== owner) {
        const ownerName = rules.get(owner)?.name ?? owner;
        warnings.push({
          code: "CLASS_ARCHETYPE_REQUIRED",
          level: "warn",
          ref: CLASS_ARCHETYPE,
          message: tr(`Escolha ${ownerName} na aba Classe para aplicar os ajustes desta escolha.`, `Choose ${ownerName} on the Class tab to apply this choice\u2019s adjustments.`)
        });
      }
      if (entry2) {
        awarded.push({ entry: entry2, level: slot.level, source: slot.label });
        has2.add(entry2.name.toLowerCase());
        if (isShieldImplement(entry2)) grant("feat:feat-5212", slot.level, "Shield");
        if (SUBCLASS_DEDICATIONS[entry2.id]) has2.add(SUBCLASS_DEDICATIONS[entry2.id].archetype.toLowerCase());
        for (const p2 of SUBCLASS_PROFICIENCIES[entry2.id] ?? []) upgrade(p2.target, p2.rank);
        if (slot.type === "doctrine") {
          const steps2 = DOCTRINE_STEPS[entry2.id] ?? entry2.doctrine?.steps;
          if (steps2?.length) {
            for (const stepDef of steps2) if (stepDef.level <= level) for (const p2 of stepDef.proficiencies) upgrade(p2.target, p2.rank);
            for (const extra of DOCTRINE_SUPPLEMENT[entry2.id] ?? []) {
              if (extra.level <= level && has2.has(extra.requires)) for (const p2 of extra.proficiencies) upgrade(p2.target, p2.rank);
            }
          } else {
            warnings.push({ code: "UNSUPPORTED_EFFECT", level: "info", ref: slot.key, message: tr(`Efeito n\xE3o calculado: a progress\xE3o da doutrina ${entry2.name} (salvaguardas e armas por n\xEDvel).`, `Effect not calculated: the ${entry2.name} doctrine progression (saves and weapons by level).`) });
          }
        }
      }
    }
    return { ...slot, chosen, fixed: !!fixed };
  });
  for (const slot of classChoices) {
    if (!slot.counted) continue;
    const others = new Set(classChoices.filter((o) => o.type === slot.type && o.key !== slot.key && o.chosen).map((o) => o.chosen));
    slot.options = slot.options.filter((o) => !others.has(o.id));
    if (slot.chosen && others.has(slot.chosen)) warnings.push({ code: "DUPLICATE_FEAT", level: "warn", ref: slot.key, message: tr(`${slot.label}: a mesma op\xE7\xE3o foi escolhida duas vezes.`, `${slot.label}: the same option was chosen twice.`) });
  }
  const features20 = c?.features ?? [];
  const featureCtx = { cls, choices: state.choices, classChoices, rules, inventory: state.inventory };
  const featureChoices2 = featureChoices(featureCtx);
  const accessFeature = cls?.name === "Oracle" ? features20.find((f) => /^divine access$/i.test(f.name)) : void 0;
  let accessSpells = [];
  let accessDeity;
  if (accessFeature) {
    const raw = state.choices[DIVINE_ACCESS];
    const chosen = raw && "id" in raw ? raw.id : void 0;
    const mystery = classChoices.find((x) => x.type === "mystery")?.chosen;
    const domains = MYSTERY_DOMAINS[mystery?.split(":")[1] ?? ""] ?? [];
    classChoices.push({ key: DIVINE_ACCESS, type: "divine-access", level: accessFeature.level, label: "Divine Access", options: [], chosen, domains, counted: true });
    if (accessFeature.level <= level) {
      used.add(DIVINE_ACCESS);
      accessDeity = rules.get(chosen);
      if (!chosen) pending.push({ key: DIVINE_ACCESS, label: "Divine Access", level: accessFeature.level, missing: 1 });
      else if (accessDeity && domains.length && ![...accessDeity.deity?.domains ?? [], ...accessDeity.deity?.alternateDomains ?? []].some((d) => domains.includes(d.toLowerCase()))) {
        warnings.push({ code: "DIVINE_ACCESS", level: "warn", ref: DIVINE_ACCESS, message: tr(
          `Divine Access: ${accessDeity.name} n\xE3o concede nenhum dom\xEDnio do seu mist\xE9rio (Player Core 2 pg. 128).`,
          `Divine Access: ${accessDeity.name} grants none of your mystery's domains (Player Core 2 pg. 128).`
        ) });
      }
    }
    const picks = divineAccessChoices(rules.get(chosen), accessFeature.level, state.choices);
    featureChoices2.push(...picks);
    accessSpells = picks.length ? picks.flatMap((p2) => p2.options.find((o) => o.value === p2.chosen)?.name ?? []) : (accessDeity?.deity?.clericSpells ?? []).slice(0, DIVINE_ACCESS_SPELLS);
  }
  for (const choice2 of featureChoices2) {
    const option = choice2.options.find((o) => o.value === choice2.chosen);
    if (!option) choice2.chosen = void 0;
    if (choice2.level > level) continue;
    used.add(choice2.key);
    if (!option) {
      pending.push({ key: choice2.key, label: choice2.label, level: choice2.level, missing: 1 });
      continue;
    }
    has2.add(option.name.toLowerCase());
    const effect = FEATURE_EFFECTS[`${choice2.key}=${option.value}`];
    for (const p2 of effect?.proficiencies ?? []) if (p2.level <= level) upgrade(p2.target, p2.rank);
    if (effect?.feat) grant(effect.feat, choice2.level, choice2.label);
    const junction = choice2.key.startsWith(JUNCTION_KEY) ? skillJunction(option.value) : void 0;
    if (junction && !(background?.background?.feats ?? []).includes(junction.feat.name)) grant(junction.feat.id, choice2.level, option.name);
  }
  const mythicOn = variantFlags(state, ctx.mesaRules).mythic;
  if (mythicOn) {
    const callingLevel = state.options.mythic?.startLevel ?? 1;
    const options = (ctx.classOptions ?? []).filter((o) => o.type === "mythic-calling");
    const key = "class-choice:mythic-calling";
    const raw = state.choices[key];
    const chosen = raw && "id" in raw ? raw.id : void 0;
    if (options.length) classChoices.push({ key, type: "mythic-calling", level: callingLevel, label: tr("Chamado m\xEDtico", "Mythic calling"), options, chosen });
    if (options.length && callingLevel <= level) {
      used.add(key);
      if (!chosen) pending.push({ key, label: tr("Chamado m\xEDtico", "Mythic calling"), level: callingLevel, missing: 1 });
      const entry2 = chosen ? options.find((o) => o.id === chosen) : void 0;
      if (entry2) {
        awarded.push({ entry: entry2, level: callingLevel, source: tr("Chamado m\xEDtico", "Mythic calling") });
        has2.add(entry2.name.toLowerCase());
      }
    }
    if (ctx.mesaRules?.variants.mythic.progression === "trials") {
      warnings.push({ code: "VARIANT_UNSUPPORTED", level: "warn", ref: "mythic-calling", message: tr(
        "Progress\xE3o m\xEDtica por prova\xE7\xF5es (War of Immortals Alternate Mythic Rules pg. 3): o Criador abre os talentos m\xEDticos por n\xEDvel; deixe vazios os das prova\xE7\xF5es que ainda n\xE3o vieram.",
        "Mythic progression by trials (War of Immortals Alternate Mythic Rules pg. 3): the Builder opens mythic feats by level; leave empty the ones for trials not yet completed."
      ) });
    }
  }
  const saveChoices = [];
  for (const ref of c?.features ?? []) {
    const spec2 = SAVE_CHOICE_FEATURES.find((f) => f.name.test(ref.name));
    if (!spec2) continue;
    const key = `class-choice:save-${ref.level}`;
    const raw = state.choices[key];
    const chosen = raw && "value" in raw ? raw.value : void 0;
    saveChoices.push({ key, level: ref.level, label: ref.name, rank: spec2.rank, chosen });
    if (ref.level > level) continue;
    used.add(key);
    if (!chosen) pending.push({ key, label: ref.name, level: ref.level, missing: 1 });
    else if (chosen === "fortitude" || chosen === "reflex" || chosen === "will") upgrade(chosen, spec2.rank);
  }
  const picked = saveChoices.filter((s) => s.level <= level);
  if (picked[1]?.chosen && picked[0].chosen === picked[1].chosen) {
    warnings.push({ code: "SAVE_CHOICE_REPEAT", level: "warn", ref: picked[1].key, message: tr(`${picked[1].label}: escolha uma salvaguarda diferente da primeira (Player Core 2 pg. 114).`, `${picked[1].label}: choose a different save than the first (Player Core 2 pg. 114).`) });
  }
  if (picked[2]?.chosen && picked.slice(0, 2).every((s) => s.chosen && s.chosen !== picked[2].chosen)) {
    warnings.push({ code: "SAVE_CHOICE_REPEAT", level: "warn", ref: picked[2].key, message: tr(`${picked[2].label}: precisa ser uma das duas j\xE1 escolhidas (Player Core 2 pg. 114).`, `${picked[2].label}: must be one of the two already chosen (Player Core 2 pg. 114).`) });
  }
  for (const entry2 of [ancestry, heritage]) if (entry2?.rules?.length) awarded.push({ entry: entry2, level: 1, source: entry2.name });
  const origin = background && backgroundGrants(background, state.choices, (ancestry?.ancestry?.senses ?? []).some((s) => /low-light/i.test(s)));
  if (origin) warnings.push(...origin.warnings);
  for (const name of background?.background?.feats ?? []) {
    const feat = rules.byName(name, "feat");
    if (feat) awarded.push({ entry: feat, level: 1, source: background.name, answered: origin?.answers.get(name.toLowerCase()) });
    else warnings.push({ code: "ENTRY_NOT_FOUND", level: "info", ref: "background", message: tr(`Talento do background fora das listas carregadas: ${name}.`, `Background feat not in the loaded lists: ${name}.`) });
  }
  if (origin?.entry) awarded.push({ entry: origin.entry, level: 1, source: background.name });
  const chosenPathSkill = (entry2, key) => {
    const flag = skillPathFlag(entry2);
    const raw = flag ? state.choices[`${key}/choice:${flag}`] : void 0;
    const options = flag ? skillPathOptions(entry2.rules.find((r2) => r2.flag === flag)) : [];
    const skill = raw && "value" in raw ? options.find((o) => raw.value === `system.skills.${o}.rank`) : void 0;
    return skill ? { skill, options } : void 0;
  };
  const eidolonSkills = (entry2, traditionKey) => eidolonGrantedSkills(
    entry2.id,
    { tradition: state.choices[traditionKey], ...state.companions.find((pet) => pet.kind === "eidolon")?.choices },
    entry2.name
  );
  const subclassTrained = classChoices.filter((c2) => c2.level === 1 && c2.chosen).flatMap((c2) => {
    const entry2 = rules.get(c2.chosen) ?? c2.options.find((o) => o.id === c2.chosen);
    if (c2.type === "eidolon" && entry2) {
      return eidolonSkills(entry2, "spell-tradition").map((skill) => ({ ref: `skill:${skill}`, source: entry2.name }));
    }
    const blood = bloodlineSkills(entry2, state.choices);
    if (blood) return blood.map((skill) => ({ ref: `skill:${skill}`, source: entry2.name }));
    const fixed = subclassSkill(entry2) ?? waySkill(entry2, state.choices, `awarded:${entry2?.aon.id}`) ?? mysterySkill(entry2);
    if (fixed) return [{ ref: `skill:${fixed}`, source: entry2.name }];
    const pathSkill = entry2 && chosenPathSkill(entry2, `awarded:${entry2.aon.id}`);
    return (pathSkill ? [{ ref: `skill:${pathSkill.skill}`, source: entry2.name }] : []).concat((entry2?.rules ?? []).flatMap((r2) => {
      const path = typeof r2.path === "string" ? /^system\.skills\.([a-z]+)\.rank$/.exec(r2.path) : null;
      return r2.key === "ActiveEffectLike" && r2.mode === "upgrade" && r2.value === 1 && path && subclassTrainingApplies(r2.predicate, cls?.name) ? [{ ref: `skill:${path[1]}`, source: entry2.name }] : [];
    }));
  });
  const deityFeature = (cls?.class?.features ?? []).some((f) => f.level <= level && /^deity\b/i.test(f.name)) || [...subclassIds].some((id) => DEITY_SUBCLASSES.has(id));
  const deity = rules.get(state.origin.deity);
  const customDeity = state.origin.deity?.startsWith("custom:") ? state.origin.custom?.deity : void 0;
  if (state.origin.deity && !deity && !customDeity) warnings.push({ code: "ENTRY_NOT_FOUND", level: "error", ref: "class-deity", message: tr(`Divindade: n\xE3o est\xE1 no cat\xE1logo atual (${state.origin.deity}).`, `Deity: not in the current catalog (${state.origin.deity}).`) });
  if (deityFeature) {
    if (!state.origin.deity) pending.push({ key: "class-deity", label: tr("Divindade", "Deity"), level: 1, missing: 1 });
    const divineSkill = !subclassIds.has(VINDICATION);
    if (divineSkill && deity?.deity?.skill) subclassTrained.push({ ref: `skill:${deity.deity.skill}`, source: deity.name });
    if (divineSkill && customDeity?.skill) subclassTrained.push({ ref: `skill:${customDeity.skill}`, source: customDeity.name });
    if (customDeity) warnings.push({ code: "CUSTOM_DEITY", level: "info", ref: "class-deity", message: tr(
      `${customDeity.name}: divindade da mesa. O Criador usa a per\xEDcia divina e a arma favorita informadas; a fonte divina, a santifica\xE7\xE3o e os dom\xEDnios ficam por conta da mesa.`,
      `${customDeity.name}: table deity. The Builder uses the divine skill and favored weapon given; the divine font, sanctification and domains are up to the table.`
    ) });
  }
  const sanctification = deity?.deity?.sanctification;
  if (deity && state.origin.sanctification && !(sanctification?.options ?? []).includes(state.origin.sanctification)) {
    warnings.push({ code: "SANCTIFICATION", level: "warn", ref: "class-deity", message: tr(`${deity.name} n\xE3o permite essa santifica\xE7\xE3o.`, `${deity.name} doesn't allow that sanctification.`) });
  }
  const sanctified = sanctifiedSoul(state.choices, level) ?? (!deity || deity.remaster === false && !sanctification ? void 0 : sanctification?.required && sanctification.options.length === 1 ? sanctification.options[0] : state.origin.sanctification && sanctification?.options.includes(state.origin.sanctification) ? state.origin.sanctification : null);
  const flags = variantFlags(state, ctx.mesaRules);
  for (const [key, name, source] of UNCALCULATED_VARIANTS) {
    if (!(state.options.variants?.[key] ?? ctx.mesaRules?.variants[key])) continue;
    warnings.push({ code: "VARIANT_UNSUPPORTED", level: "warn", ref: "mesa", message: tr(
      `${name} (${source}) est\xE1 ligada, mas o Criador n\xE3o a calcula: os n\xFAmeros saem sem ela.`,
      `${name} (${source}) is on, but the Builder doesn't calculate it: numbers come out without it.`
    ) });
  }
  const slots = featSlots(cls, flags, [...featureFeatSlots(featureCtx), ...cls?.name === "Fighter" ? flexibilitySlots(state.choices) : []]);
  if (cls?.name === "Kineticist") for (const slot of slots) {
    const own = slot.kind === "class" && !slot.trait ? elementsAt(classChoices, rules, slot.level) : [];
    if (own.length) slot.kinetic = own;
  }
  if (cls?.class?.features?.some((f) => f.id === STYLISH_TRICKS)) markStylishTricks(slots, subclassTrained.map((t) => t.ref.replace(/^skill:/, "")));
  const dedicationSlot = slots.find((s) => s.key === "class-feat-2");
  if (dedicationSlot && spec) {
    dedicationSlot.requiredFeat = spec.dedication;
    const pick2 = state.choices[dedicationSlot.key];
    if (level >= 2 && pick2 && (!("id" in pick2) || pick2.id !== spec.dedication)) {
      warnings.push({
        code: "CLASS_DEDICATION",
        level: "warn",
        ref: dedicationSlot.key,
        message: tr("O arqu\xE9tipo exige sua dedica\xE7\xE3o no talento de classe do n\xEDvel 2.", "This archetype requires its dedication in the 2nd-level class feat slot.")
      });
    }
    dedicationSlot.label = rules.get(spec.dedication)?.name ?? tr("Dedica\xE7\xE3o do arqu\xE9tipo de classe", "Class archetype dedication");
  } else if (dedicationSlot) {
    const chosen = new Set(classChoices.map((c2) => c2.chosen).filter(Boolean));
    const required = Object.entries(SUBCLASS_DEDICATIONS).find(([sub]) => chosen.has(sub))?.[1];
    if (required) {
      const want = rules.get(required.dedication)?.id ?? required.dedication;
      dedicationSlot.requiredFeat = want;
      dedicationSlot.label = rules.get(want)?.name ?? dedicationSlot.label;
      const pick2 = state.choices[dedicationSlot.key];
      if (level >= 2 && pick2 && (!("id" in pick2) || (rules.get(pick2.id)?.id ?? pick2.id) !== want)) {
        warnings.push({ code: "CLASS_DEDICATION", level: "warn", ref: dedicationSlot.key, message: tr(
          `${rules.get(want)?.name ?? "A dedica\xE7\xE3o"} precisa ser o talento de classe do n\xEDvel 2 (${required.source}).`,
          `${rules.get(want)?.name ?? "The dedication"} must be your 2nd-level class feat (${required.source}).`
        ) });
      }
    }
  }
  for (const [i, extra] of (state.manual.extraFeatSlots ?? []).entries()) {
    slots.push({ key: `extra-${extra.kind}-feat-${extra.level}-${i + 1}`, kind: extra.kind, level: extra.level, label: tr("Talento concedido (ajuste)", "Granted feat (adjustment)") });
    if (extra.level <= level) warnings.push({ code: "MANUAL_FEAT_SLOT", level: "info", ref: "manual", message: tr(`Slot de talento extra \xE0 m\xE3o no n\xEDvel ${extra.level}.`, `Extra feat slot by hand at level ${extra.level}.`) });
  }
  const initiateSlot = slots.find((s) => {
    const c2 = state.choices[s.key];
    return s.level <= level && c2 && "id" in c2 && c2.id === IMPLEMENT_INITIATE;
  });
  const initiate = initiateSlot && dedicationImplement(state.choices, rules);
  if (initiateSlot && isShieldImplement(initiate)) grant("feat:feat-5212", initiateSlot.level, "Implement Initiate");
  const ownImplements = [...classChoices.filter((x) => x.type === "implement" && x.level <= level).flatMap((x) => rules.get(x.chosen)?.name ?? []), ...initiate ? [initiate.name] : []];
  const featKeys = [...subclassIds.has(ELDRITCH_TRICKSTER) ? [{ key: TRICKSTER_DEDICATION, level: 1 }] : [], ...slots];
  const sources = [
    ...[["heritage", heritage], ["ancestry", ancestry]].flatMap(([key, e]) => e && typeof e !== "string" ? [{ key, level: 1, entry: e }] : []),
    ...origin?.entry ? [{ key: `awarded:${origin.entry.aon.id}`, level: 1, entry: origin.entry }] : [],
    // O mistério da classe: a perícia dele já está nos treinos da classe (`subclassTrained`); aqui, só o Lore à escolha.
    ...classChoices.flatMap((c2) => c2.type === "mystery" && c2.chosen ? [{ key: `awarded:${rules.get(c2.chosen)?.aon.id}`, level: c2.level, entry: rules.get(c2.chosen) }] : []),
    // Epíteto raiz do Exemplar: "If you are already trained in the granted skill, you become trained in a different skill" (War of Immortals pg. 28).
    ...classChoices.flatMap((c2) => c2.type === "epithet" && c2.chosen ? [{ key: `awarded:${rules.get(c2.chosen)?.aon.id}`, level: c2.level, entry: rules.get(c2.chosen) }] : []),
    ...featKeys.map(({ key, level: at }) => {
      const c2 = state.choices[key];
      return { key, level: at, entry: c2 && "id" in c2 ? rules.get(c2.id) : void 0 };
    }),
    // A ordem que a Druid Dedication escolhe (filha do slot) treina a perícia dela. A de Order Explorer não: "You don't
    // gain any of the other benefits of the order you chose" (Player Core pg. 129). A linhagem também só treina pela Sorcerer
    // Dedication: o Crossblooded Evolution dá apenas a blood magic.
    ...featKeys.flatMap(({ key, level: at }) => Object.entries(state.choices).flatMap(([k, c2]) => {
      const e = k.startsWith(`${key}/choice:`) && "id" in c2 ? rules.get(c2.id) : void 0;
      const parent = state.choices[k.slice(0, k.lastIndexOf("/choice:"))];
      const dedication = parent && "id" in parent && rules.get(parent.id)?.traits?.some((t) => /^dedication$/i.test(t));
      if (isOfficerTraining(e?.aon?.id)) return [{ key: k, level: at, entry: e }];
      if (e?.traits?.some((t) => /^dedication$/i.test(t))) return [{ key: k, level: at, entry: e }];
      return e && dedication && !SUBCLASS_DEDICATIONS[e.id] && (e.type === "eidolon" || subclassSkill(e) || patronSkill(e) || mysterySkill(e) || waySkill(e, state.choices, k) || bloodlineSkills(e, state.choices, key)) ? [{ key: k, level: at, entry: e }] : [];
    }))
  ];
  const featTrained = sources.flatMap(({ key, level: at, entry: entry2 }) => {
    if (at > level || !entry2) return [];
    if (isOfficerTraining(entry2.aon?.id)) return officerTraining(entry2.aon?.id, key, at, entry2.name, (flag) => {
      const c2 = state.choices[`${key}/choice:${flag}`];
      return c2 && "value" in c2 ? c2.value : void 0;
    });
    const mystery = mysterySkill(entry2);
    if (mystery) return [
      ...cls?.name === "Oracle" ? [] : [{ ref: `skill:${mystery}`, level: at, source: entry2.name, swapKey: `${key}/choice:swap-${mystery}` }],
      ...mysteryLore(entry2) ? [{ ref: "", level: at, source: tr("Mist\xE9rio Lore", "Lore mystery"), loreKey: `${key}/choice:lore` }] : []
    ];
    const featLore = entry2 ? featLoreGrant(entry2) : void 0;
    if (featLore) return [{ ref: "", level: at, source: entry2.name, loreKey: `${key}/choice:lore`, increases: featLore.increases }];
    const blood = bloodlineSkills(entry2, state.choices, key.split("/")[0]);
    if (blood) return blood.map((skill) => ({ ref: `skill:${skill}`, level: at, source: entry2.name, swapKey: `${key}/choice:swap-${skill}` }));
    if (entry2.type === "eidolon") return eidolonSkills(entry2, "spell-tradition-summoner").map((skill) => ({ ref: `skill:${skill}`, level: at, source: entry2.name, swapKey: `${key}/choice:swap-${skill}` }));
    const order = subclassSkill(entry2) ?? patronSkill(entry2) ?? waySkill(entry2, state.choices, key);
    if (order) return [{ ref: `skill:${order}`, level: at, source: entry2.name, swapKey: `${key}/choice:swap-${order}` }];
    if (SKILL_MASTERY.has(entry2.aon?.id)) return [{
      ref: "",
      level: at,
      source: entry2.name,
      mastery: key,
      ...entry2.aon?.id === MAGICAL_KNOWLEDGE ? { masteryOptions: THAUMATURGE_SKILLS.map((s) => `skill:${s}`) } : {}
    }];
    const path = chosenPathSkill(entry2, key);
    const rogue = entry2.aon?.id === "feat-5092";
    if (path || rogue) {
      const swaps = rogue || entry2.aon?.id === "feat-4325";
      return [
        ...path ? [{
          ref: `skill:${path.skill}`,
          level: at,
          source: entry2.name,
          ...swaps ? { swapKey: `${key}/choice:swap-${path.skill}`, oneOf: path.options.map((o) => `skill:${o}`) } : {}
        }] : [],
        ...rogue ? [{ ref: "", level: at, source: entry2.name, swapKey: `${key}/choice:swap-any`, free: true }] : []
      ];
    }
    const deitySkill = DEITY_DEDICATIONS.has(entry2.id) ? deity?.deity?.skill ?? customDeity?.skill : void 0;
    const fromDeity = deitySkill ? [{ ref: `skill:${deitySkill}`, level: at, source: entry2.name, swapKey: `${key}/choice:swap-${deitySkill}` }] : [];
    const perfection = entry2.id === STUDENT_OF_PERFECTION;
    if (perfection) fromDeity.push({ ref: "lore:warfare", level: at, source: entry2.name, expertIfTrained: true });
    return fromDeity.concat(rulesOf(entry2, level, { choices: state.choices, slot: key }).flatMap((r2) => {
      if (r2.key !== "ActiveEffectLike" || r2.mode !== "upgrade" || r2.predicate || r2.situational || typeof r2.path !== "string") return [];
      const paired = /^system\.skills\.\{item\|flags\.system\.rulesSelections\.([A-Za-z]+)\.skill\}\.rank$/.exec(r2.path)?.[1];
      if (paired && r2.value === `{item|flags.system.rulesSelections.${paired}.rank}`) {
        const picked3 = state.choices[`${key}/choice:${paired}`];
        return picked3 && "value" in picked3 ? [{ ref: `skill:${picked3.value}`, level: at, source: entry2.name, expertIfTrained: true }] : [];
      }
      const steps2 = Array.from({ length: level - at + 1 }, (_, i) => ({ level: at + i, rank: numeric(r2.value, at + i) ?? 0 })).filter((x, i, all) => x.rank > (all[i - 1]?.rank ?? 0));
      if (r2.value !== 1 && steps2.length) {
        const flag2 = /^system\.skills\.\{item\|flags\.system\.rulesSelections\.([A-Za-z]+)\}\.rank$/.exec(r2.path)?.[1];
        const picked3 = flag2 ? state.choices[`${key}/choice:${flag2}`] : void 0;
        const skill2 = /^system\.skills\.([a-z]+)\.rank$/.exec(r2.path)?.[1] ?? (picked3 && "value" in picked3 ? picked3.value : void 0);
        return skill2 && SKILL_KEYS.includes(skill2) ? steps2.map((x) => ({ ref: `skill:${skill2}`, level: x.level, source: entry2.name, ...x.rank > 1 ? { raiseTo: x.rank } : {} })) : [];
      }
      if (r2.value !== 1) return [];
      const lore = /^system\.skills\.([a-z-]+)-lore\.rank$/.exec(r2.path)?.[1];
      if (lore) return [{ ref: `lore:${lore}`, level: at, source: entry2.name, ...entry2.id === RED_MANTIS ? { expertIfTrained: true } : {} }];
      const fixed = /^system\.skills\.([a-z]+)\.rank$/.exec(r2.path)?.[1];
      const flag = /^system\.skills\.\{item\|flags\.system\.rulesSelections\.([A-Za-z]+)\}\.rank$/.exec(r2.path)?.[1];
      const picked2 = flag ? state.choices[`${key}/choice:${flag}`] : void 0;
      const skill = fixed ?? (picked2 && "value" in picked2 ? picked2.value : void 0);
      const dedication = (entry2.traits ?? []).some((t) => t.toLowerCase() === "dedication") || entry2.type === "heritage" || entry2.type === "ancestry" || entry2.type === "epithet" || entry2.type === "background";
      return skill ? [{ ref: `skill:${skill}`, level: at, source: entry2.name, ...perfection || entry2.id === RED_MANTIS ? { expertIfTrained: true } : dedication ? { swapKey: `${key}/choice:swap-${skill}` } : {} }] : [];
    }));
  });
  for (const choice2 of featureChoices2) {
    const junction = choice2.level <= level && choice2.key.startsWith(JUNCTION_KEY) ? skillJunction(choice2.chosen) : void 0;
    if (junction) featTrained.push({ ref: `skill:${junction.skill}`, level: choice2.level, source: `Skill Junction: ${junction.element}`, swapKey: `${choice2.key}/choice:swap-${junction.skill}` });
  }
  const deityDedication = sources.find((x) => x.level <= level && x.entry && DEITY_DEDICATIONS.has(x.entry.id));
  if (deityDedication && !deityFeature && !state.origin.deity) {
    pending.push({ key: "deity", label: tr(`Divindade (${deityDedication.entry.name})`, `Deity (${deityDedication.entry.name})`), level: deityDedication.level, missing: 1 });
  }
  const skills = compileSkills(state, background, cls, attrs.intAt1, attrs.intGains, cls?.class?.skillIncreaseLevels ?? [], pending, warnings, archetypeId, subclassTrained, featTrained);
  for (const s of skills.slots) used.add(s.key);
  if (cls?.name === "Thaumaturge") {
    const rank = esotericLoreRank(level);
    skills.result.lores = [...skills.result.lores.filter((l) => l.key !== ESOTERIC_LORE), { key: ESOTERIC_LORE, name: "Esoteric", rank, attribute: "cha" }];
    for (const s of skills.slots) if (s.kind === "increase") s.blocked = [...s.blocked ?? [], ESOTERIC_LORE];
  }
  if (cls?.name === "Necromancer") {
    skills.result.lores = [...skills.result.lores.filter((l) => l.key !== UNDEAD_LORE), { key: UNDEAD_LORE, name: "Undead", rank: undeadLoreRank(level) }];
    for (const s of skills.slots) if (s.kind === "increase") s.blocked = [...s.blocked ?? [], UNDEAD_LORE];
  }
  const ancestryTraits = [
    ancestry?.name,
    ...heritage && !heritage.heritage?.ancestry ? [heritage.name, versatileParent(heritage.name)] : [],
    ...adoptedAncestries(state, (id) => {
      const e = rules.get(id);
      return e?.type === "ancestry" ? e : void 0;
    })
  ].filter((t) => !!t);
  const instinct = cls?.name === "Barbarian" ? rules.get(classChoices.find((x) => x.key === INSTINCT_KEY)?.chosen) : void 0;
  const cultContext = () => {
    const data = deity?.deity;
    const sanctions = data ? sanctification?.options ?? [] : void 0;
    const forced = sanctification?.required && sanctification.options.length === 1 && (deityFeature || has2.has("cleric dedication") || has2.has("champion dedication")) ? sanctification.options[0] : void 0;
    const chosenFont = state.choices["class-divine-font"];
    const pickedFont = chosenFont && "value" in chosenFont ? chosenFont.value : void 0;
    const font = !has2.has("divine font") ? void 0 : !data?.font ? customDeity ? pickedFont : void 0 : data.font.length === 1 ? data.font[0] : pickedFont && data.font.includes(pickedFont) ? pickedFont : void 0;
    const simple = favored.length ? simplicityApplies(favored, rules) : "unknown";
    const ranks = favored.map((w) => proficiency.attacks[favoredCategory(w, rules)?.category] ?? 0);
    return {
      sanctions,
      sanctification: forced ?? (state.origin.sanctification && sanctions?.includes(state.origin.sanctification) ? state.origin.sanctification : deadSanctification(has2)),
      fonts: data?.font,
      font: font === "heal" || font === "harm" ? font : void 0,
      simpleWeapon: simple === "unknown" ? void 0 : simple === "yes",
      weaponRank: favored.length ? Math.max(deityWeaponRank, ...ranks) : void 0,
      skill: data?.skill ?? customDeity?.skill
    };
  };
  const causeSlot = [
    ...classChoices.filter((x) => x.type === "cause" && x.chosen).map((x) => ({ key: x.key, id: x.chosen })),
    ...Object.entries(state.choices).flatMap(([key, v]) => /^(?:class|archetype|extra-\w+)-feat-\d+(?:-\d+)?\/choice:cause$/.test(key) && "id" in v ? [{ key, id: v.id }] : [])
  ][0];
  const cause = causeSlot ? rules.get(causeSlot.id) : void 0;
  const causeNeeds = (cause?.traits ?? []).map((t) => t.toLowerCase()).find((t) => t === "holy" || t === "unholy");
  if (causeNeeds && sanctified !== void 0 && sanctified !== causeNeeds) {
    const allowed = !sanctification || sanctification.options.includes(causeNeeds);
    warnings.push({ code: "CAUSE_SANCTIFICATION", level: "warn", ref: causeSlot.key, message: allowed && sanctification ? tr(`${cause.name} exige a santifica\xE7\xE3o ${causeNeeds}: escolha-a junto da divindade.`, `${cause.name} requires ${causeNeeds} sanctification: choose it with your deity.`) : !deity ? tr(`${cause.name} exige a santifica\xE7\xE3o ${causeNeeds}, e a sua \xE9 outra.`, `${cause.name} requires ${causeNeeds} sanctification, and yours is different.`) : tr(`${cause.name} exige a santifica\xE7\xE3o ${causeNeeds}, que ${deity.name} n\xE3o d\xE1.`, `${cause.name} requires ${causeNeeds} sanctification, which ${deity.name} doesn't grant.`) });
  }
  const holiness = () => sanctified ?? deadSanctification(has2) ?? sanctified;
  const prereqContext = () => ({
    cult: cultContext(),
    level,
    className: cls?.name,
    ancestryName: ancestry?.name,
    heritageName: heritage?.name,
    has: has2,
    known: (name) => !!rules.byName(name, "feat") || !!rules.byName(name, "epithet") || [...c?.features ?? [], ...baseClass?.class?.features ?? []].some((f) => f.name.toLowerCase() === name),
    renamed: (name) => rules.named(name).flatMap((e) => e.type === "feat" ? [e.name.toLowerCase()] : []),
    // Chirurgeon (Player Core 2 pg. 61): "You can use your proficiency rank in Crafting for anything that requires a
    // proficiency rank in Medicine (such as prerequisites)".
    skillRank: (s) => s === "medicine" && subclassIds.has(CHIRURGEON) ? Math.max(skills.result.rank.medicine, skills.result.rank.crafting) : skills.result.rank[s],
    loreRank: (l) => skills.result.lores.find((x) => x.key === `lore:${l.replace(/\s+/g, "-")}`)?.rank ?? 0,
    stat: { perception: proficiency.perception, fortitude: proficiency.fortitude, reflex: proficiency.reflex, will: proficiency.will },
    implements: ownImplements,
    ...cls?.name === "Animist" ? { apparitionLores: attunedLores(state, rules.get) } : {},
    attribute: mod,
    deity: state.origin.deity,
    instinct: instinct?.name.toLowerCase(),
    classHp: c?.hp,
    ...holiness() !== void 0 ? { sanctification: holiness() } : {},
    ...cause ? { cause: [cause.name, ...cause.legacyNames ?? []].map((n) => n.toLowerCase()) } : {}
  });
  const feats = compileFeats(state, slots, rules, {
    level,
    className: cls?.name,
    ancestryTraits,
    awarded,
    has: has2,
    archetypes: [...subclassIds].flatMap((id) => SUBCLASS_DEDICATIONS[id]?.archetype ?? []),
    missing: missingRefs,
    con: mod.con,
    skillRank: (s) => skills.result.rank[s] ?? 0
  }, warnings);
  const antidote = `poison ${Math.floor(level / 2)}`;
  if (subclassIds.has(TOXICOLOGIST) && level >= 5 && !feats.mods.resistances.includes(antidote)) feats.mods.resistances.push(antidote);
  if (flags.mythic) mythicDestinyWarnings(state, feats.taken, level, warnings);
  const classDedications = feats.taken.filter((t) => t.kind !== "granted" && ["class", "dedication", "archetype"].every((x) => (t.entry.traits ?? []).some((y) => y.toLowerCase() === x)));
  for (const t of classDedications.filter((t2) => t2.slot !== "class-feat-2")) {
    warnings.push({ code: "CLASS_ARCHETYPE_SLOT", level: "warn", ref: t.slot, message: tr(
      `${t.entry.name}: dedica\xE7\xE3o de arqu\xE9tipo de classe, vai no talento de classe do n\xEDvel 2 (Core Rulebook pg. 219).`,
      `${t.entry.name}: class archetype dedication, it goes in the 2nd-level class feat (Core Rulebook pg. 219).`
    ) });
  }
  for (const t of classDedications.filter((t2) => !Object.values(CLASS_ARCHETYPES).some((a) => a.dedication === t2.entry.id) && !MODELED_SUBCLASS_DEDICATIONS.has(t2.entry.id))) {
    warnings.push({ code: "UNSUPPORTED_EFFECT", level: "info", ref: t.slot, message: tr(
      `${t.entry.name}: o arqu\xE9tipo de classe troca caracter\xEDsticas da classe que o Criador n\xE3o aplica; confira a p\xE1gina do arqu\xE9tipo.`,
      `${t.entry.name}: the class archetype changes class features the Builder doesn't apply; check the archetype's page.`
    ) });
  }
  if (new Set(classDedications.map((t) => t.entry.name)).size > 1) {
    warnings.push({ code: "CLASS_ARCHETYPE_SLOT", level: "warn", ref: classDedications[1].slot, message: tr(
      "S\xF3 um arqu\xE9tipo de classe por personagem (Core Rulebook pg. 219).",
      "Only one class archetype per character (Core Rulebook pg. 219)."
    ) });
  }
  for (const t of feats.taken) {
    const required = Object.entries(CLASS_ARCHETYPES).find(([, a]) => a.dedication === t.entry.id);
    if (required && archetypeId !== required[0]) {
      warnings.push({
        code: "CLASS_ARCHETYPE_REQUIRED",
        level: "warn",
        ref: CLASS_ARCHETYPE,
        message: tr(`${t.entry.name} exige o arqu\xE9tipo correspondente desde o n\xEDvel 1.`, `${t.entry.name} requires its class archetype from 1st level.`)
      });
    }
  }
  for (const slot of slots) {
    if (slot.level > level) continue;
    used.add(slot.key);
    const choice2 = state.choices[slot.key];
    if (!choice2) pending.push({ key: slot.key, label: slot.label, level: slot.level, missing: 1 });
  }
  for (const rule of background?.rules ?? []) {
    const spec2 = rule.choices;
    if (rule.key !== "ChoiceSet" || typeof rule.flag !== "string" || spec2?.itemType !== "weapon" || spec2.slugsAsValues !== true || !Array.isArray(spec2.filter)) continue;
    const key = `background/choice:${rule.flag}`;
    const raw = state.choices[key];
    feats.children.push({
      key,
      parent: "background",
      label: `${background.name}: ${tr("arma", "weapon")}`,
      level: 1,
      kind: "item",
      grants: false,
      itemFilter: { itemType: "weapon", terms: spec2.filter },
      chosen: raw && "id" in raw ? raw.id : void 0
    });
  }
  for (const child of feats.children) {
    used.add(child.key);
    if (!child.chosen) pending.push({ key: child.key, label: child.label, level: child.level, missing: 1 });
    if (child.kind !== "item" || !child.chosen || !child.itemFilter || child.level > level) continue;
    const item = rules.get(child.chosen);
    if (item && !itemMatches(item, child.itemFilter)) {
      warnings.push({ code: "ITEM_CHOICE_FILTER", level: "warn", ref: child.key, message: tr(
        `${child.label}: ${item.name} n\xE3o est\xE1 entre as op\xE7\xF5es da regra.`,
        `${child.label}: ${item.name} is not among the rule's options.`
      ) });
    }
    const forImplement = feats.taken.some((t) => t.slot === child.parent && isShieldImplement(t.entry));
    if (item && forImplement && item.type === "shield" && (Number(item.item?.bulk) || 0) > 1) {
      warnings.push({ code: "ITEM_CHOICE_FILTER", level: "warn", ref: child.key, message: tr(
        `${child.label}: ${item.name} tem Volume ${item.item?.bulk}; o implemento Shield s\xF3 aceita escudo de Volume 1 ou menor (Battlecry! pg. 73).`,
        `${child.label}: ${item.name} has Bulk ${item.item?.bulk}; the Shield implement only takes shields of Bulk 1 or less (Battlecry! pg. 73).`
      ) });
    }
    if (child.grants && !state.inventory.some((i) => i.key === grantInventoryKey(child.key))) {
      warnings.push({ code: "ITEM_CHOICE_MISSING", level: "info", ref: child.key, message: tr(
        `${child.label}: o item escolhido n\xE3o est\xE1 no Equipamento; escolha-o de novo para adicion\xE1-lo.`,
        `${child.label}: the chosen item is not in Equipment; choose it again to add it.`
      ) });
    }
  }
  const grantKeys = new Set(feats.children.filter((c2) => c2.kind === "item" && c2.grants && c2.chosen).map((c2) => grantInventoryKey(c2.key)));
  if (featureChoices2.some((f) => f.key === SUIT_KEY && f.chosen)) grantKeys.add(SUIT_ROW);
  for (const inv of state.inventory) {
    if (!inv.key.startsWith("grant:") || grantKeys.has(inv.key)) continue;
    const name = inv.customName ?? rules.get(inv.item)?.name ?? inv.item;
    warnings.push({ code: "ITEM_CHOICE_ORPHAN", level: "info", ref: inv.key, message: tr(
      `${name} foi concedido por uma escolha que n\xE3o existe mais; apague-o no Equipamento se n\xE3o for ficar.`,
      `${name} was granted by a choice that no longer exists; delete it in Equipment if it should go.`
    ) });
  }
  if (cls?.name === "Wizard") for (const n of wizardNotes(feats.taken.filter((t) => !t.limited).map((t) => ({ entry: t.entry, ref: t.slot })), level)) {
    warnings.push({ code: "UNSUPPORTED_EFFECT", level: "info", ...n });
  }
  for (const n of sorcererNotes(feats.taken.map((t) => ({ entry: t.entry, ref: t.slot })), subclassIds)) warnings.push({ level: "info", ...n });
  if (archetypeId === RUNELORD) {
    warnings.push({ code: "UNSUPPORTED_EFFECT", level: "info", ref: CLASS_ARCHETYPE, message: tr(
      "Runelord: o v\xEDnculo arcano \xE9 uma polearm ou spear, e a personal rune (cajado com as magias do pecado) n\xE3o entra nas magias; anote \xE0 parte.",
      "Runelord: your arcane bond is a polearm or spear, and the personal rune (a staff with your sin spells) is not in the spell lists; note it separately."
    ) });
  }
  if (archetypeId === BLOODRAGER) {
    warnings.push({ code: "UNSUPPORTED_EFFECT", level: "info", ref: CLASS_ARCHETYPE, message: tr(
      "Aplique na mesa os efeitos de f\xFAria e de Harvest Blood que dependem do alvo.",
      "Apply the target-dependent rage and Harvest Blood effects at the table."
    ) });
  }
  if (featureOwned.length) {
    const slugs = new Set([...has2, ...feats.taken.map((t) => t.entry.name.toLowerCase())].map(slugOf3));
    if (feats.taken.some((t) => grantOf(t.entry.aon?.id ?? "")?.initial?.some(isWardenSpell))) slugs.add("initiate-warden");
    for (const o of featureOwned) {
      const target = rankTarget(o.path);
      const value = typeof o.value === "number" ? o.value : Number(o.value);
      if (target && Number.isFinite(value) && ownedPredicate(o.predicate, slugs)) upgrade(target, value);
    }
  }
  for (const [key, rank] of armorTraining(feats.taken.map((t) => ({ aon: t.entry.aon?.id, level: t.level })), proficiency.defenses, level)) upgrade(key, rank);
  for (const [target, rank] of Object.entries({ ...extraRanks, ...feats.mods.ranks })) {
    const best = Math.max(rank, extraRanks[target] ?? 0, feats.mods.ranks[target] ?? 0);
    if (target.startsWith("skill:")) {
      const k = target.slice(6);
      if (k in skills.result.rank && skills.result.rank[k] < best) skills.result.rank[k] = best;
    } else if (target.startsWith("lore:")) {
      const lore = skills.result.lores.find((l) => l.key === target);
      if (lore) lore.rank = Math.max(lore.rank, best);
      else skills.result.lores.push({ key: target, name: target.slice(5).split("-").map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(" "), rank: best });
    } else if (target.startsWith("attack:")) upgrade(target.slice(7), best);
    else if (target.startsWith("defense:")) upgrade(target.slice(8), best);
    else upgrade(target, best);
  }
  for (const t of feats.taken) if (t.entry.id === PERFECTIONS_PATH && t.level <= level) {
    const raw = Object.entries(state.choices).find(([k]) => k.startsWith(`${t.slot}/choice:`))?.[1];
    const save = raw && "value" in raw ? ["fortitude", "reflex", "will"].find((s) => s === raw.value) : void 0;
    if (!save) continue;
    if (proficiency[save] >= 2) upgrade(save, 3);
    else warnings.push({ code: "SAVE_NOT_EXPERT", level: "warn", ref: t.slot, message: tr(
      "Perfection's Path: escolha uma salvaguarda em que voc\xEA j\xE1 \xE9 perito (Player Core 2 pg. 179).",
      "Perfection's Path: choose a saving throw in which you're already an expert (Player Core 2 pg. 179)."
    ) });
  }
  if (subclassIds.has(AVENGER) && cls?.name === "Rogue") {
    upgrade("medium", proficiency.defenses.light ?? 0);
    upgrade("deity-weapon", Math.max(1, proficiency.attacks.simple ?? 0, proficiency.attacks.martial ?? 0));
  }
  if (archetypeId === WARRIOR_OF_LEGEND) proficiency.defenses.heavy = 0;
  if (subclassIds.has(VINDICATION) && cls?.name === "Ranger") {
    upgrade("deity-weapon", Math.max(1, proficiency.attacks.martial ?? 0));
  }
  for (const { target, from } of feats.mods.rankRefs) {
    const best = Math.max(0, ...from.map((f) => (f.startsWith("attack:") ? proficiency.attacks[f.slice(7)] : proficiency.defenses[f.slice(8)]) ?? 0));
    if (target.startsWith("defense:")) upgrade(target.slice(8), best);
    else if ((feats.mods.ranks[target] ?? 0) < best) feats.mods.ranks[target] = best;
  }
  const featAons = feats.taken.flatMap((t) => t.level <= level && !t.limited && t.entry.aon?.id ? [t.entry.aon.id] : []);
  const ownTactics = cls?.name === "Commander";
  const folio = [...classChoices.filter((x) => x.type === "tactic" && x.level <= level), ...feats.children.filter((x) => x.filter?.optionType === "tactic")];
  for (const slot of folio) {
    const others = folio.flatMap((x) => x !== slot && x.chosen ? [x.chosen] : []);
    const child = "parent" in slot ? slot : void 0;
    if (child) child.filter.taken = others;
    else if ("tier" in slot) slot.options = slot.options.filter((o) => !others.includes(o.id));
    const limit = child ? child.filter.tier : "tier" in slot ? slot.tier : void 0;
    const issue = slot.chosen && limit ? tacticIssue(slot, rules.get(slot.chosen)?.name ?? slot.chosen, slot.chosen, limit, !!child && others.includes(slot.chosen)) : void 0;
    if (issue) warnings.push({ code: "TACTIC_CHOICE", level: "warn", ref: slot.key, message: issue });
  }
  for (const message of commanderNotes({ own: ownTactics, level, aons: featAons, folio: folio.length, int: mod.int })) warnings.push({ code: "UNSUPPORTED_EFFECT", level: "info", ref: "class", message });
  const ancestryLanguages = ancestry?.ancestry?.languages ?? [];
  const extraLanguages = [...origin?.languages ?? []];
  if (archetypeId === RUNELORD) extraLanguages.push("Thassilonian");
  if ((c?.features ?? []).some((f) => /^wildsong$/i.test(f.name) && f.level <= level)) extraLanguages.push("Wildsong");
  for (const t of feats.taken) {
    const l = LANGUAGE_GRANTS[t.entry.name.toLowerCase()];
    if (l) extraLanguages.push(l);
  }
  const eidolonType = rules.get(classChoices.find((x) => x.type === "eidolon")?.chosen) ?? dedicationEidolon(feats.taken)?.entry;
  const eidolonSpeaks = eidolonType ? eidolonLanguages(eidolonType.id, state.companions.find((pet) => pet.kind === "eidolon")?.choices ?? {}, eidolonType.name) : [];
  extraLanguages.push(...eidolonSpeaks.filter((l) => l !== MORTAL_LANGUAGE));
  const granted = new Set([...extraLanguages, ...ancestryLanguages].map((l) => l.toLowerCase()));
  const chosenLanguages = (state.origin.languages ?? []).map((id) => rules.get(id)?.name ?? id);
  const countedLanguages = chosenLanguages.filter((n) => !granted.has(n.toLowerCase()));
  const society = skills.result.rank.society;
  const multilingual = feats.taken.filter((t) => t.entry.name.toLowerCase() === "multilingual").length;
  const languageSlots = skills.languageSlots + (origin?.languageSlots ?? 0) + (/^human$/i.test(ancestry?.name ?? "") ? 1 : 0) + officerLanguages(featAons) + (eidolonSpeaks.includes(MORTAL_LANGUAGE) ? 1 : 0) + multilingual * (2 + (society >= 3 ? 1 : 0) + (society >= 4 ? 1 : 0));
  if (ancestry) {
    if (countedLanguages.length < languageSlots) {
      pending.push({ key: "languages", label: tr("Idiomas", "Languages"), level: 1, missing: languageSlots - countedLanguages.length });
    } else if (countedLanguages.length > languageSlots) {
      warnings.push({ code: "LANGUAGE_TOO_MANY", level: "warn", ref: "languages", message: tr(`Idiomas a mais: a regra d\xE1 ${languageSlots} (INT, ancestralidade e talentos; Player Core pg. 89).`, `Too many languages: the rules grant ${languageSlots} (INT, ancestry and feats; Player Core pg. 89).`) });
    }
  }
  for (const id of state.origin.languages ?? []) {
    const entry2 = rules.get(id);
    if (entry2) sourceWarnings(entry2, ctx, "languages", warnings);
  }
  const groupRanks = {};
  const martialSources = [...feats.taken.map((t) => ({ slot: t.slot, rules: t.entry.id === ADVANCED_SHOOTER_ID ? ADVANCED_SHOOTER : weaponRules(t.entry) })), { slot: "background", rules: background?.rules ?? [] }];
  const martialDefs = martialSources.flatMap((t) => t.rules.filter((r2) => r2.key === "MartialProficiency" && !r2.predicate).map((r2) => {
    const text = JSON.stringify(r2);
    if (!text.includes("{item|flags.system.rulesSelections.")) return r2;
    return JSON.parse(text.replace(/\{item\|flags\.system\.rulesSelections\.([\w-]+)\}/g, (_, flag) => {
      const raw = state.choices[`${t.slot}/choice:${flag}`];
      const name = raw && "id" in raw ? rules.get(raw.id)?.name : raw && "value" in raw ? raw.value : void 0;
      return name ? itemSlug(name) : `{${flag}}`;
    }));
  }));
  const applyGroupDef = (def) => {
    const parts = Array.isArray(def.definition) ? def.definition : [];
    const cats = parts.flatMap((p2) => typeof p2 === "string" ? [/^item:category:(simple|martial|advanced|unarmed)$/.exec(p2)?.[1]] : []).filter(Boolean);
    const groups = [];
    let plain = cats.length === 1;
    for (const p2 of parts) {
      if (typeof p2 === "string") {
        if (/^item:category:/.test(p2)) continue;
        const g = /^item:group:([a-z-]+)$/.exec(p2)?.[1];
        if (g) groups.push(g);
        else plain = false;
      } else if (p2 && typeof p2 === "object" && Array.isArray(p2.or)) {
        for (const q of p2.or) {
          const g = typeof q === "string" ? /^item:group:([a-z-]+)$/.exec(q)?.[1] : void 0;
          if (g) groups.push(g);
          else plain = false;
        }
      } else plain = false;
    }
    const slug = typeof def.slug === "string" ? def.slug : "";
    const base2 = typeof def.value === "number" ? def.value : 0;
    const rank = Math.max(base2, feats.mods.ranks[`attack:${slug}`] ?? 0, extraRanks[slug] ?? 0);
    const same2 = ["simple", "martial", "advanced", "unarmed"].includes(def.sameAs) ? def.sameAs : void 0;
    if (!plain || !groups.length || !rank && !same2) return;
    for (const g of groups) {
      const cur = groupRanks[g] ?? {};
      cur[cats[0]] = Math.max(cur[cats[0]] ?? 0, rank, same2 ? proficiency.attacks[same2] ?? 0 : 0, same2 ? cur[same2] ?? 0 : 0);
      groupRanks[g] = cur;
    }
  };
  const groupChoices = [];
  for (const ref of c?.features ?? []) {
    const spec2 = GROUP_FEATURES.find((g) => g.name.test(ref.name));
    if (!spec2) continue;
    if (archetypeId === WARRIOR_OF_LEGEND) {
      if (ref.level > level) continue;
      for (const group of ["spear", "polearm"]) {
        const cur = groupRanks[group] ?? {};
        for (const [cat, r2] of Object.entries(spec2.ranks)) cur[cat] = Math.max(cur[cat] ?? 0, r2);
        groupRanks[group] = cur;
      }
      continue;
    }
    const key = `class-choice:weapon-group-${ref.level}`;
    const raw = state.choices[key];
    const chosen = raw && "value" in raw ? raw.value.toLowerCase() : void 0;
    groupChoices.push({ key, level: ref.level, label: ref.name, chosen });
    if (ref.level > level) continue;
    used.add(key);
    if (!chosen) pending.push({ key, label: ref.name, level: ref.level, missing: 1 });
    else {
      const cur = groupRanks[chosen] ?? {};
      for (const [cat, r2] of Object.entries(spec2.ranks)) cur[cat] = Math.max(cur[cat] ?? 0, r2);
      groupRanks[chosen] = cur;
    }
  }
  if (archetypeId === RUNELORD && (proficiency.attacks.simple ?? 0) > 0) {
    for (const group of ["polearm", "spear"]) {
      const cur = groupRanks[group] ?? {};
      cur.martial = Math.max(cur.martial ?? 0, proficiency.attacks.simple ?? 0);
      groupRanks[group] = cur;
    }
  }
  for (const def of [...customDefs, ...martialDefs]) applyGroupDef(def);
  const reached = (re) => (c?.features ?? []).some((f) => f.level <= level && re.test(f.name));
  const specialization = reached(/^greater weapon specialization\b/i) ? 2 : reached(/^(psychic )?weapon specialization$/i) ? 1 : 0;
  const runicOptimization = reached(/^greater runic optimization$/i) ? 2 : reached(/^runic optimization$/i) ? 1 : 0;
  const abp = flags.abp ? abpAt(level) : null;
  const weaponRanks = {};
  if (deityWeaponRank > 0) for (const w of favored) weaponRanks[w.toLowerCase()] = deityWeaponRank;
  for (const def of [...customDefs, ...martialDefs]) {
    const bases = [];
    const walk = (p2) => {
      if (typeof p2 === "string") {
        const b = /^item:base:([a-z-]+)$/.exec(p2)?.[1];
        if (b) bases.push(b.replace(/-/g, " "));
      } else if (Array.isArray(p2)) p2.forEach(walk);
      else if (p2 && typeof p2 === "object") Object.values(p2).forEach(walk);
    };
    walk(def.definition);
    if (!bases.length) continue;
    const slug = typeof def.slug === "string" ? def.slug : "";
    const same2 = typeof def.sameAs === "string" && ["simple", "martial", "advanced", "unarmed"].includes(def.sameAs) ? proficiency.attacks[def.sameAs] ?? 0 : 0;
    const rank = Math.max(same2, def.sameAs ? 0 : typeof def.value === "number" ? def.value : 1, feats.mods.ranks[`attack:${slug}`] ?? 0, extraRanks[slug] ?? 0);
    for (const b of bases) if (rank > (weaponRanks[b] ?? 0)) weaponRanks[b] = rank;
  }
  const baseRanks = [
    ...Object.entries(extraRanks),
    ...Object.entries(feats.mods.ranks).filter(([k]) => k.startsWith("attack:")).map(([k, v]) => [k.slice(7), v])
  ];
  for (const [slug, rank] of baseRanks) {
    const base2 = /^weapon-base-([a-z-]+)$/.exec(slug)?.[1]?.replace(/-/g, " ");
    if (base2 && rank > (weaponRanks[base2] ?? 0)) weaponRanks[base2] = rank;
  }
  for (const a of state.manual.adjustments ?? []) {
    const v = typeof a.effect.value === "number" ? a.effect.value : Number(a.effect.value);
    const t = (a.effect.target ?? "").toLowerCase();
    if (a.effect.kind !== "proficiency" || !t || !Number.isFinite(v)) continue;
    const r2 = Math.max(0, Math.min(4, v));
    if (t.startsWith("weapon:")) weaponRanks[t.slice(7)] = Math.max(weaponRanks[t.slice(7)] ?? 0, r2);
    else upgrade(t, r2);
  }
  const strikeFeatures = [
    ...(c?.features ?? []).filter((f) => f.level <= level).map((f) => f.name.toLowerCase()),
    ...classChoices.filter((x) => x.chosen && x.level <= level).map((x) => (rules.get(x.chosen)?.name ?? "").toLowerCase()),
    ...feats.taken.some((t) => t.level <= level && !t.limited && D6_FIST.has(t.entry.name.toLowerCase())) ? ["powerful fist"] : [],
    ...feats.taken.some((t) => t.level <= level && t.entry.aon?.id === "feat-5094") ? ["sneak attacker"] : [],
    // Mudam o alcance do Precise Strike ou o dão a quem é de outra classe (Player Core 2 pp. 163 e 182).
    ...feats.taken.filter((t) => t.level <= level && /^(flying blade|finishing precision)$/i.test(t.entry.name)).map((t) => t.entry.name.toLowerCase())
  ];
  if (Object.keys(weaponRanks).length) proficiency.weapons = { ...weaponRanks };
  const traitDefs = martialDefs.filter((d) => JSON.stringify(d.definition ?? "").includes('"item:trait:'));
  const traitRank = (base2) => Math.max(0, ...traitDefs.filter((d) => weaponFits(base2, d.definition)).map((d) => {
    const same2 = d.sameAs;
    if (!same2) return Math.max(typeof d.value === "number" ? d.value : 1, feats.mods.ranks[`attack:${d.slug}`] ?? 0, extraRanks[String(d.slug)] ?? 0);
    const rank = Math.max(proficiency.attacks[same2] ?? 0, groupRanks[base2.item?.weapon?.group?.toLowerCase() ?? ""]?.[same2] ?? 0);
    return d.maxRank === "master" ? Math.min(3, rank) : rank;
  }));
  const bulkBonuses = [
    .../^centaur$/i.test(ancestry?.name ?? "") ? [{ label: "Robust", value: BULK_LIMIT_BONUS.robust }] : [],
    ...feats.taken.filter((t, i, all) => t.level <= level && BULK_LIMIT_BONUS[t.entry.name.toLowerCase()] && all.findIndex((x) => x.entry.id === t.entry.id) === i).map((t) => ({ label: t.entry.name, value: BULK_LIMIT_BONUS[t.entry.name.toLowerCase()] }))
  ];
  const innovation = innovationGear({
    innovation: cls?.name === "Inventor" ? rules.get(classChoices.find((x) => x.type === "innovation")?.chosen)?.name : void 0,
    featureChoices: featureChoices2,
    level,
    choices: state.choices,
    manifold: feats.taken.some((t) => t.entry.id === MANIFOLD && !t.limited && t.level <= level),
    persistent: feats.taken.some((t) => t.entry.id === PERSISTENT_BOOST && t.level <= level)
  });
  const animalPick = instinct ? instinct.name === "Animal" ? state.choices[ANIMAL_KEY] : void 0 : feats.taken.filter((t) => t.entry.aon?.id === "feat-6194" && t.level <= level).map((t) => state.choices[`${t.slot}/choice:${INSTINCT_DETAIL}`])[0];
  const animals = animalAttacks(animalPick && "value" in animalPick ? animalPick.value : void 0, !!instinct && specialization > 0);
  const ownAlchemy = cls?.id === ALCHEMIST;
  const alchemyDc = proficiency.classDC > 0 ? 10 + level + 2 * proficiency.classDC + mod.int : 0;
  const craftingRank = skills.result.rank.crafting;
  const alchemy = ownAlchemy || feats.taken.some((t) => t.level <= level && t.entry.id === ALCHEMIST_DEDICATION) ? {
    level,
    int: mod.int,
    own: ownAlchemy,
    field: [...subclassIds].find((id) => id.startsWith("research-field:")),
    feats: feats.taken.filter((t) => t.level <= level).map((t) => ({ id: t.entry.id, level: t.level })),
    classDC: alchemyDc,
    crafting: (craftingRank ? level + 2 * craftingRank : 0) + mod.int + (feats.mods.skill.crafting ?? 0)
  } : null;
  const equipment = compileEquipment(state, rules, {
    animalAttacks: animals,
    naturalAttacks: feats.attacks,
    alchemy: alchemy ? { splash: bombSplash(alchemy), range: bombRange(alchemy), poison: subclassIds.has(TOXICOLOGIST) } : void 0,
    level,
    mod,
    attacks: proficiency.attacks,
    groupRanks,
    specialization,
    runicOptimization,
    abp,
    features: strikeFeatures,
    weaponRanks,
    traitRank,
    dieStepWeapons: feats.taken.some((t) => t.level <= level && isDeadlySimplicity(t.entry.id)) ? favored : [],
    favoredWeapons: favored,
    shieldStep: feats.taken.some((t) => t.level <= level && t.entry.aon?.id === "feat-7835"),
    size: ancestrySize,
    bulkBonuses,
    innovation,
    investedMax: investedLimit(new Set(feats.taken.filter((t) => t.level <= level).map((t) => t.entry.name.toLowerCase())), mod.cha)
  }, warnings);
  const ownGate = cls?.name === "Kineticist";
  const kinetic = ownGate || feats.taken.some((t) => t.level <= level && t.entry.aon?.id === KINETICIST_DEDICATION) ? {
    level,
    mod,
    own: ownGate,
    classRank: proficiency.classDC,
    taken: feats.taken,
    invested: state.inventory.flatMap((i) => i.invested ? rules.get(i.item) ?? [] : []),
    junctions: featureChoices2.flatMap((x) => x.level <= level && x.key.startsWith(JUNCTION_KEY) && x.chosen ? [x.chosen] : [])
  } : null;
  if (kinetic) {
    const blasts = blastStrikes(kinetic, tr("Impulso", "Impulse"));
    if (ownGate) equipment.strikes.splice(equipment.strikes.findIndex((s) => s.key === "fist") + 1, 0, ...blasts);
    else equipment.strikes.push(...blasts);
    for (const message of kineticNotes(kinetic)) warnings.push({ code: "UNSUPPORTED_EFFECT", level: "info", ref: "class", message });
    for (const issue of kineticChildIssues(feats.taken, level)) warnings.push({ code: "WRONG_SLOT", level: "warn", ...issue });
  }
  const suited = innovation?.kind === "armor" && equipment.armor?.item.key === SUIT_ROW;
  if (cls?.name === "Inventor") {
    const row = innovation && state.inventory.find((i) => i.key === innovation.key);
    const entry2 = row && rules.get(row.item);
    const has3 = new Set(feats.taken.filter((t) => t.level <= level).map((t) => t.entry.name.toLowerCase()));
    for (const n of innovationNotes({
      innovation,
      suited,
      row,
      weapon: entry2,
      has: has3,
      crafting: skills.result.rank.crafting,
      choices: state.choices,
      ubiquitous: feats.taken.filter((t) => t.entry.id === UBIQUITOUS && t.level <= level).length,
      formulas: state.formulas.filter((id) => rules.get(id)?.traits?.includes("Gadget")).length
    })) warnings.push({ level: "info", ...n });
  }
  if (abp && equipment.armor) {
    equipment.armor.potency = abp.defense;
    equipment.armor.resilient = 0;
  }
  const unarmed = equipment.strikes.filter((s) => s.category === "unarmed");
  const unarmedRank = Math.max(proficiency.attacks.unarmed ?? 0, groupRanks.brawling?.unarmed ?? 0);
  for (const t of feats.taken) {
    const note = t.level <= level && stanceNote(t.entry, {
      level,
      mod,
      rank: unarmedRank,
      spec: unarmedRank < 2 ? 0 : unarmedRank * specialization,
      potency: abp?.attack ?? Math.max(0, ...unarmed.map((s) => s.potency)),
      dice: abp?.dice ?? Math.max(1, ...unarmed.map((s) => s.dice))
    });
    if (note) warnings.push({ code: "UNSUPPORTED_EFFECT", level: "info", ref: t.slot, message: note });
  }
  const abpOrder = (() => {
    const c2 = state.choices["abp-skills"];
    return c2 && "skills" in c2 ? c2.skills : [];
  })();
  if (abp) {
    used.add("abp-skills");
    if (abp.skillSlots.length > abpOrder.length) pending.push({ key: "abp-skills", label: tr("Pot\xEAncia de per\xEDcia (ABP)", "Skill potency (ABP)"), level, missing: abp.skillSlots.length - abpOrder.length });
    if (abp.apex) warnings.push({ code: "UNSUPPORTED_EFFECT", level: "info", ref: "abp", message: tr("Efeito n\xE3o calculado: attribute apex da ABP (n\xEDvel 17).", "Effect not calculated: ABP attribute apex (level 17).") });
    for (const [skill, bonus] of Object.entries(abpSkillBonus(abpOrder, abp.skillSlots))) feats.mods.skill[skill] = Math.max(feats.mods.skill[skill] ?? 0, bonus ?? 0);
  }
  const checkTable = (entry2, ref) => {
    const before = warnings.length;
    sourceWarnings(entry2, ctx, ref, warnings);
    for (let i = warnings.length - 1; i >= before; i--) if (warnings[i].code === "UNSUPPORTED_EFFECT") warnings.splice(i, 1);
  };
  for (const t of feats.taken) if (t.kind !== "granted") checkTable(t.entry, t.slot);
  for (const item of equipment.items) if (item.entry) checkTable(item.entry, "equipment");
  const snares = snareFormulas(has2, skills.result.rank.crafting);
  const knownSnares = state.formulas.filter((id) => rules.get(id)?.traits?.includes("Snare")).length;
  if (knownSnares < snares) warnings.push({ code: "SNARE_FORMULAS", level: "info", ref: "equipment", message: tr(
    `Livro de f\xF3rmulas: seus talentos d\xE3o ${snares} f\xF3rmulas de armadilha (snare), e h\xE1 ${knownSnares}. Escolha as que faltam em Equipamento.`,
    `Formula book: your feats grant ${snares} snare formulas, and there are ${knownSnares}. Choose the missing ones under Equipment.`
  ) });
  const knownFormulas = new Set(state.formulas.flatMap((id) => {
    const e = rules.get(id);
    return e?.traits?.includes("Snare") ? [] : [formulaBase(e?.name ?? id)];
  })).size;
  if (alchemy) for (const message of alchemySummary(alchemy)) warnings.push({ code: "UNSUPPORTED_EFFECT", level: "info", ref: "class", message });
  if (alchemy && ownAlchemy) {
    const formulas = formulaMessage(alchemy, knownFormulas);
    if (formulas) warnings.push({ code: "ALCHEMY_FORMULAS", level: "info", ref: "equipment", message: formulas });
  } else {
    const discoveries = feats.taken.find((t) => t.entry.id === ALCHEMICAL_DISCOVERIES);
    const sciences = [...subclassIds].some((id) => ALCHEMICAL_SCIENCES.has(id));
    const wanted = alchemicalFormulas(alchemy ? /* @__PURE__ */ new Set() : has2, sciences ? level : 0, discoveries?.level);
    if (alchemy) {
      const formulas = formulaMessage(alchemy, knownFormulas, wanted);
      if (formulas) warnings.push({ code: "ALCHEMY_FORMULAS", level: "info", ref: "equipment", message: formulas });
    } else if (knownFormulas < wanted) warnings.push({ code: "ALCHEMICAL_FORMULAS", level: "info", ref: "equipment", message: tr(
      `Livro de f\xF3rmulas: seu personagem conhece ${wanted} f\xF3rmulas alqu\xEDmicas, e h\xE1 ${knownFormulas}. Escolha as que faltam em Equipamento.`,
      `Formula book: your character knows ${wanted} alchemical formulas, and there are ${knownFormulas}. Choose the missing ones under Equipment.`
    ) });
    if (sciences) {
      const vials = Math.max(0, mod.int + (discoveries ? Math.max(0, skills.result.rank.crafting - 1) : 0));
      warnings.push({ code: "VERSATILE_VIALS", level: "info", ref: "equipment", message: tr(
        `Alchemical Sciences: ${vials} versatile vials por dia (Player Core 2 pp. 103 e 108); cada um vira, com Quick Tincture, um elixir ou ferramenta do seu livro.`,
        `Alchemical Sciences: ${vials} versatile vials per day (Player Core 2 pp. 103 and 108); Quick Tincture turns each into an elixir or tool from your book.`
      ) });
    }
  }
  const checkIds = (ids, ref) => {
    for (const id of new Set(ids)) {
      const entry2 = rules.get(id);
      if (entry2) checkTable(entry2, ref);
    }
  };
  for (const slot of classChoices) if (!slot.fixed && slot.level <= level) checkIds([slot.chosen], slot.key);
  checkIds([
    ...state.formulas,
    ...state.inventory.flatMap((i) => [i.material?.id, ...i.runes?.property ?? []]),
    ...state.companions.flatMap((c2) => [c2.type, ...Object.values(c2.choices).flatMap((v) => "id" in v ? [v.id] : [])])
  ], "equipment");
  checkIds(Object.values(state.spellcasting).flatMap((c2) => [
    ...c2.spellbook ?? [],
    ...c2.signature ?? [],
    ...Object.values(c2.repertoire ?? {}).flat(),
    ...Object.values(c2.prepared ?? {}).flat()
  ]), "spells");
  const subclasses = classChoices.filter((slot) => slot.chosen && slot.level <= level).map((slot) => rules.get(slot.chosen)).filter((e) => !!e).map((e) => withSchoolBranch(e, state.choices));
  const spells = (id) => rules.get(id);
  const subclassSlots = Object.fromEntries(classChoices.flatMap((slot) => slot.chosen ? [[slot.chosen, slot.key]] : []));
  const casters = compileCasters(state, cls, {
    level,
    keyAttribute,
    mod,
    spellRank: proficiency.spell,
    table: ctx.tables?.spellSlots,
    subclasses,
    subclassSlots,
    divineAccess: accessDeity && accessSpells.length ? { deity: accessDeity.name, spells: accessSpells } : void 0,
    deity,
    spells,
    spellByName: (name) => rules.byName(name, "spell"),
    taken: feats.taken.map((t) => t.entry),
    taught: cls?.name === "Witch" ? taughtByFeats(feats.taken, state.choices) : [],
    classArchetype: archetypeId
  }, pending, warnings, used);
  casters.push(...compileArchetypeCasters(state, feats.taken, {
    level,
    mod,
    keyAttribute,
    spellRank: proficiency.spell,
    classArchetype: archetypeId,
    table: ctx.tables?.spellSlots?.archetype,
    classCasts: casters.length > 0,
    classByName: (n) => rules.byName(n, "class"),
    ownWitch: cls?.name === "Witch",
    spells,
    deitySpells: deity?.deity?.clericSpells,
    spellByName: (name) => rules.byName(name, "spell"),
    subclassFor: (slot) => feats.taken.find((t) => t.limited && t.slot.startsWith(`${slot}/`))?.entry
  }, pending, warnings, used));
  for (const caster of casters) for (const id of [
    ...(caster.granted ?? []).map((g) => g.id),
    ...caster.accessible ?? [],
    ...Object.values(caster.restricted?.optionsByRank ?? {}).flat()
  ]) if (!spells(id)) missingRefs.add(id);
  checkSpellChoices(state, casters, (id) => rules.get(id), pending, warnings, level);
  const brew = cauldron(feats.taken, level, Math.max(proficiency.spell, ...casters.map((x) => x.rank)));
  if (brew) {
    const known = state.formulas.filter((id) => rules.get(id)?.traits?.some((t) => t === "Oil" || t === "Potion")).length;
    warnings.push({ code: "CAULDRON_FORMULAS", level: "info", ref: "equipment", message: tr(
      `Cauldron: ${brew.formulas} f\xF3rmulas comuns de \xF3leo ou po\xE7\xE3o (h\xE1 ${known} em Equipamento) e ${brew.daily} tempor\xE1rio(s) por dia, que o app n\xE3o cria (Player Core pp. 186 e 189).`,
      `Cauldron: ${brew.formulas} common oil or potion formulas (${known} under Equipment) and ${brew.daily} temporary item(s) per day, which the app doesn't create (Player Core pp. 186 and 189).`
    ) });
  }
  const animist = cls?.name === "Animist";
  const attuned = [...new Map(subclasses.filter((e) => e.type === "apparition").map((e) => [e.id, e])).values()];
  const dualInvocation = level >= 9 && subclasses.some((e) => e.type === "practice" && e.name === "Medium");
  const primary = animist ? primaryApparitions(state, attuned, dualInvocation) : [];
  if (animist) {
    used.add(PRIMARY_APPARITION);
    used.add(SECOND_PRIMARY_APPARITION);
  }
  const loreRank = level >= 16 ? 3 : level >= 8 ? 2 : 1;
  for (const e of animist ? attuned : feats.taken.filter((t) => t.entry.type === "apparition").map((t) => t.entry)) for (const name of apparitionData(e)?.lores ?? []) {
    const key = `lore:${slugOf3(name)}`;
    const lore = skills.result.lores.find((l) => l.key === key);
    if (lore) lore.rank = Math.max(loreRank, lore.rank);
    else skills.result.lores.push({ key, name, rank: loreRank });
  }
  const perfectionQi = (t) => t.slot.endsWith("/grant:feat-5981") && feats.taken.some((p2) => p2.entry.id === STUDENT_OF_PERFECTION && t.slot.startsWith(`${p2.slot}/`));
  if (feats.taken.some(perfectionQi)) used.add("focus-choice:feat-5981");
  if (feats.taken.some((t) => t.entry.id === MARTIAL_PERFORMANCE)) used.add(`focus-choice:${MARTIAL_PERFORMANCE.split(":")[1]}`);
  for (const t of feats.taken) if (t.entry.id === RANGED_COMBATANT) used.add(`${t.slot}/choice:rangedCombatant`);
  for (const t of feats.taken) if (MULTIFARIOUS.has(t.entry.id)) {
    const answer = state.choices[`${t.slot}/choice:feat`];
    const id = answer && "id" in answer ? rules.get(answer.id)?.id : void 0;
    if (id && feats.taken.some((x) => x.entry.id === id && x.kind === "granted")) used.add(`${t.slot}/choice:feat`);
  }
  const focusSources = [
    // O id do catálogo é `tipo:aon_id`: a característica vale mesmo fora das listas carregadas.
    ...(c?.features ?? []).map((f) => ({ aon: f.id?.split(":")[1], name: f.name, level: f.level })),
    // O Seneschal perde o truque de maldição do patrono (War of Immortals pg. 62); o manifest will entra abaixo.
    ...classChoices.flatMap((slot) => slot.chosen && slot.type !== "apparition" && !(archetypeId === SENESCHAL && slot.type === "patron") ? [{ aon: rules.get(slot.chosen)?.aon?.id ?? slot.chosen.split(":")[1], name: rules.get(slot.chosen)?.name ?? slot.chosen, level: slot.level, subclass: true }] : []),
    // A subclasse da dedicação multiclasse e a ordem de Order Explorer não dão magia sozinhas (vão no contexto abaixo), e
    // o Domain Initiate de quem tem lista própria de domínios já conta pelo talento que o concede.
    // A linhagem do Crossblooded Evolution dá só a blood magic (Player Core 2 pg. 154).
    ...feats.taken.filter((t) => !(t.entry.type === "bloodline" && t.kind === "child") && t.entry.type !== "apparition" && t.entry.type !== "conscious-mind" && t.entry.type !== "druidic-order" && !t.limited && !(t.slot.endsWith("/grant:feat-4644") && feats.taken.some((p2) => t.slot.startsWith(`${p2.slot}/`) && OWN_DOMAIN_LIST.has(p2.entry.aon?.id ?? ""))) && !(archetypeId === SENESCHAL && t.entry.type === "patron") && !perfectionQi(t)).map((t) => ({ aon: t.entry.aon?.id, name: t.entry.name, level: t.level }))
  ];
  const grants = focusGrants(
    state,
    focusSources,
    level,
    (id) => rules.get(id),
    pending,
    used,
    missingRefs,
    feats.taken.find((t) => t.entry.type === "conscious-mind")?.entry.aon?.id,
    {
      deity,
      dedication: feats.taken.flatMap((t) => t.limited && t.entry.aon?.id ? [t.entry.aon.id] : []),
      orders: feats.taken.flatMap((t) => t.entry.type === "druidic-order" && !t.limited && /\/choice:/.test(t.slot) ? [t.entry.aon.id] : [])
    }
  );
  for (const t of feats.taken) if (MANUAL_FOCUS.has(t.entry.aon?.id ?? "")) warnings.push({ code: "UNSUPPORTED_EFFECT", level: "info", ref: "spells:focus", message: tr(
    `${t.entry.name}: as magias de dom\xEDnio deste talento mudam no jogo; ponha as suas em Magias de foco, "+ Escolher".`,
    `${t.entry.name}: this feat's domain spells change during play; add yours under Focus spells, "+ Choose".`
  ) });
  for (const slot of classChoices) {
    const focus2 = slot.type === "arcane-school" ? schoolBranchFocus(slot.chosen?.split(":")[1], state.choices) : void 0;
    if (!focus2) continue;
    if (!rules.get(focus2.id)) missingRefs.add(focus2.id);
    grants.granted.push(focus2);
  }
  if (archetypeId === SENESCHAL) {
    if (!rules.get(MANIFEST_WILL)) missingRefs.add(MANIFEST_WILL);
    grants.granted.push({ id: MANIFEST_WILL, from: "Seneschal" });
  }
  for (const e of primary) {
    const vessel = apparitionData(e)?.vessel;
    if (!vessel) continue;
    const id = apparitionSpellId(vessel);
    if (!rules.get(id)) missingRefs.add(id);
    if (!grants.granted.some((g) => g.id === id)) grants.granted.push({ id, from: e.name });
  }
  const focusIds = [...grants.granted.map((g) => g.id), ...Object.values(state.spellcasting.focus?.repertoire ?? {}).flat()];
  const poolExtras = focusPoolExtras(c?.features ?? [], new Set(feats.taken.map((t) => t.entry.name.toLowerCase())), level);
  const focus = { ...compileFocus(focusIds.map((id) => rules.get(id)).filter((e) => !!e), level, { ...poolExtras, keep: new Set(focusIds) }), granted: grants.granted, choices: grants.choices };
  for (const t of feats.taken) {
    if (t.level > level) continue;
    const note = FEAT_NOTES2[t.entry.aon?.id ?? ""];
    if (note) warnings.push({ code: "UNSUPPORTED_EFFECT", level: "info", ref: t.slot, message: note });
  }
  const ownFocus = (cls?.name ?? "").toLowerCase();
  const focusClass = CLASS_FOCUS[ownFocus] || casters.length ? ownFocus : Object.keys(CLASS_FOCUS).find((k) => focus.spells.some((s) => s.traits?.some((t) => t.toLowerCase() === k))) ?? ownFocus;
  const occultQi = ownFocus !== "monk" && has2.has("student of perfection dedication") && !has2.has("monk dedication");
  const focusOptions2 = occultQi ? void 0 : FOCUS_TRADITION_CHOICE[focusClass];
  if (focusOptions2 && (focus.spells.length || focus.cantrips.length)) {
    used.add("focus-tradition");
    const raw = state.choices["focus-tradition"];
    focus.traditionOptions = focusOptions2;
    focus.tradition = raw && "value" in raw && focusOptions2.includes(raw.value) ? raw.value : null;
    if (!focus.tradition) pending.push({ key: "focus-tradition", label: tr("Tradi\xE7\xE3o das magias de foco", "Focus spell tradition"), level: 1, missing: 1 });
  }
  const classFocus = CLASS_FOCUS[focusClass];
  if (classFocus && (focus.spells.length || focus.cantrips.length)) {
    focus.attribute = classFocus.attribute;
    if (occultQi && focusClass === "monk") focus.tradition = "occult";
    if (classFocus.tradition) focus.tradition = subclassIds.has(VINDICATION) && cls?.name === "Ranger" ? "divine" : classFocus.tradition;
  }
  if (primary.length) {
    const extra = level >= 15 ? 2 : level >= 7 ? 1 : 0;
    const circle = feats.taken.some((t) => t.entry.id === CIRCLE_OF_SPIRITS && t.level <= level) ? attuned.length : 0;
    focus.points = Math.min(3, Math.max(focus.points + extra, primary.length, circle));
  }
  const adjust = { hp: 0, speed: 0, items: {} };
  for (const a of state.manual.adjustments ?? []) {
    const v = typeof a.effect.value === "number" ? a.effect.value : Number(a.effect.value);
    const t = (a.effect.target ?? "").toLowerCase();
    if (a.effect.kind === "hp" && Number.isFinite(v)) adjust.hp += v;
    else if (a.effect.kind === "speed" && Number.isFinite(v)) adjust.speed += v;
    else if (a.effect.kind === "resistance" && t) feats.mods.resistances.push(Number.isFinite(v) ? `${t} ${v}` : t);
    else if (a.effect.kind === "sense" && t) feats.mods.senses.push(a.effect.target);
    else if (a.effect.kind === "language" && t) extraLanguages.push(a.effect.target);
    else if (a.effect.kind === "itemBonus" && t && Number.isFinite(v)) adjust.items[t] = Math.max(adjust.items[t] ?? 0, v);
    warnings.push({ code: "MANUAL_ADJUSTMENT", level: "info", ref: "manual", message: tr(`Ajuste \xE0 m\xE3o: ${a.label} (${a.reason}).`, `Adjustment by hand: ${a.label} (${a.reason}).`) });
  }
  for (const [target, rank] of Object.entries(extraRanks)) {
    if (!target.startsWith("skill:")) continue;
    const k = target.slice(6);
    if (k in skills.result.rank && skills.result.rank[k] < rank) skills.result.rank[k] = rank;
  }
  if (feats.taken.some((t) => BARDIC_LORE.has(t.entry.id))) {
    const rank = skills.result.rank.occultism >= 4 ? 2 : 1;
    const lore = skills.result.lores.find((l) => l.key === "lore:bardic");
    if (lore) lore.rank = rank;
    else skills.result.lores.push({ key: "lore:bardic", name: "Bardic", rank });
  }
  const innate = compileInnate(
    [...heritage ? [{ entry: heritage, level: 1 }] : [], ...feats.taken.map((t) => ({ entry: t.entry, level: t.level }))],
    state,
    {
      level,
      mod,
      skillRank: (s) => skills.result.rank[s] ?? 0,
      spells: (id) => rules.get(id),
      castingAttribute: casters[0]?.attribute ?? null,
      spellRank: Math.max(proficiency.spell, ...casters.map((x) => x.rank)),
      patronTradition: witchCaster(casters)?.tradition ?? null,
      topRank: Math.max(0, ...casters.flatMap((x) => x.perDay.map((n, rank) => n > 0 ? rank : 0)))
    },
    pending,
    warnings,
    used,
    missingRefs
  );
  const part = (label, value) => ({ label, value });
  const attrPart = (key) => part(attributeLabel(key), mod[key]);
  const hpParts = [
    ...ancestry ? [part(tr("Ancestralidade", "Ancestry"), ancestryHp ?? 0)] : [],
    ...cls ? [part(tr(`Classe \xD7 ${level}`, `Class \xD7 ${level}`), (c?.hp ?? 0) * level), part(tr(`CON \xD7 ${level}`, `CON \xD7 ${level}`), mod.con * level)] : []
  ];
  const p = (rank) => part(rankName(rank), proficiencyBonus(rank, level));
  const resilient = abp ? abp.save : equipment.armor?.resilient ?? 0;
  const featPart = (key) => [
    ...feats.mods.stat[key] ? [part(tr("Talentos", "Feats"), feats.mods.stat[key] ?? 0)] : [],
    ...resilient && key !== "perception" ? [part(abp ? tr("Pot\xEAncia (ABP)", "Potency (ABP)") : equipment.armor?.saveLabel ?? tr("Resiliente", "Resilient"), resilient)] : [],
    ...abp?.perception && key === "perception" ? [part(tr("Pot\xEAncia (ABP)", "Potency (ABP)"), abp.perception)] : [],
    ...adjust.items[key] ? [part(tr("Item (ajuste)", "Item (adjustment)"), adjust.items[key])] : []
  ];
  const cursedWeakness = [];
  if (archetypeId === WARRIOR_OF_LEGEND) {
    used.add(CURSED_WEAKNESS);
    const raw = state.choices[CURSED_WEAKNESS];
    const type = raw && "value" in raw && CURSED_WEAKNESS_TYPES.includes(raw.value) ? raw.value : void 0;
    if (type) cursedWeakness.push(`${type} ${Math.max(1, Math.floor(level / 2))}`);
    else pending.push({ key: CURSED_WEAKNESS, label: tr("Fraqueza amaldi\xE7oada", "Cursed weakness"), level: 1, missing: 1 });
  }
  const elemental = apotheosis(feats.taken, level);
  const elementalLand = Math.max(0, (elemental?.land ?? 0) - (ancestry?.ancestry?.speed ?? 0));
  for (const [kind, value] of Object.entries(elemental?.speeds ?? {})) feats.mods.speeds[kind] = Math.max(feats.mods.speeds[kind] ?? 0, value);
  if (elemental) feats.mods.senses.push("Darkvision");
  const unarmored = !equipment.armor || equipment.armor.category === "unarmored";
  const statusSpeed = [
    // Bênção do Champion (Player Core 2 pg. 86): +5 de status; montado, o bônus é da montaria.
    ...has2.has("blessed swiftness") ? [part("Blessed Swiftness", 5)] : [],
    // Furious Footfalls (Player Core 2 pg. 70): os +10 em Fúria são da mesa.
    ...reached(/^furious footfalls$/i) ? [part("Furious Footfalls", 5)] : [],
    ...unarmored && reached(/^incredible movement$/i) ? [part("Incredible Movement", incredibleMovement(level))] : [],
    ...unarmored && feats.taken.some((t) => t.entry.id === MONK_MOVES && t.level <= level) ? [part("Monk Moves", 10)] : [],
    ...feats.taken.some((t) => t.entry.id === SWASHBUCKLERS_SPEED && t.level <= level) ? [part("Swashbuckler's Speed", 5)] : [],
    ...reached(/^vivacious speed$/i) ? [part("Vivacious Speed", vivaciousSpeed(level).always)] : [],
    // Reinforced Skeleton (Impossible Magic pg. 39): os +10 da rodada em que um thrall é destruído são da mesa.
    ...feats.taken.some((t) => t.entry.id === REINFORCED_SKELETON && t.level <= level) ? [part("Reinforced Skeleton", 5)] : [],
    ...suited && suitSpeed(innovation.mods) ? [part(innovation.mods.includes("hyper-boosters") ? "Hyper Boosters" : "Speed Boosters", suitSpeed(innovation.mods))] : []
  ].sort((a, b) => b.value - a.value).slice(0, 1);
  const worn = equipment.armor;
  const armor = worn && {
    category: worn.category,
    group: worn.item.base?.item?.armor?.group,
    base: worn.item.base?.name ?? "",
    potency: worn.potency,
    bulwark: !!worn.traits?.some((t) => /^bulwark$/i.test(t)),
    itemBonus: worn.ac + worn.potency
  };
  const ownedIds = /* @__PURE__ */ new Set([
    ...(c?.features ?? []).filter((f) => f.level <= level).flatMap((f) => f.id?.split(":")[1] ?? []),
    ...feats.taken.filter((t) => t.level <= level && !t.limited).map((t) => t.entry.aon?.id ?? "")
  ]);
  const bulwark = mightyBulwark(armor, ownedIds, mod.dex);
  const stats = {
    hp: stat([
      ...hpParts,
      ...adjust.hp ? [part(tr("Ajuste", "Adjustment"), adjust.hp)] : [],
      ...feats.mods.hp ? [part(tr("Talentos", "Feats"), feats.mods.hp)] : [],
      ...feats.mods.hpPerLevel ? [part(tr(`Talentos \xD7 ${level}`, `Feats \xD7 ${level}`), feats.mods.hpPerLevel * level)] : []
    ]),
    ac: (() => {
      const ac = armorClass(equipment, { dex: mod.dex, level, defenses: proficiency.defenses, label: rankName, unarmoredPotency: abp && !equipment.armor ? abp.defense : 0 });
      return adjust.items.ac ? { total: ac.total + adjust.items.ac, parts: [...ac.parts, part(tr("Item (ajuste)", "Item (adjustment)"), adjust.items.ac)] } : ac;
    })(),
    fortitude: stat([p(proficiency.fortitude), attrPart("con"), ...featPart("fortitude")]),
    reflex: stat([p(proficiency.reflex), attrPart("dex"), ...bulwark ? [part("Mighty Bulwark", bulwark)] : [], ...featPart("reflex")]),
    will: stat([p(proficiency.will), attrPart("wis"), ...featPart("will")]),
    perception: stat([p(proficiency.perception), attrPart("wis"), ...featPart("perception")]),
    classDC: cls && classDcAttribute ? stat([p(proficiency.classDC), attrPart(classDcAttribute)], 10) : null,
    speed: stat([
      ...ancestry?.ancestry?.speed !== void 0 ? [part(tr("Ancestralidade", "Ancestry"), ancestry.ancestry.speed)] : [],
      ...elementalLand ? [part("Elemental Apotheosis", elementalLand)] : [],
      ...feats.mods.speed ? [part(tr("Talentos", "Feats"), feats.mods.speed)] : [],
      ...statusSpeed,
      ...equipment.armor?.speedPenalty ? [part(tr("Armadura", "Armor"), equipment.armor.speedPenalty)] : [],
      ...adjust.speed ? [part(tr("Ajuste", "Adjustment"), adjust.speed)] : []
    ])
  };
  if (armor) {
    const { resistances, notes } = armorResistances(armor, { level, owned: ownedIds, rank: (k) => proficiency.defenses[k] ?? 0 });
    feats.mods.resistances.push(...resistances);
    const reflexNote = damagingReflexNote(armor, ownedIds, { without: stats.reflex.total - mod.dex - bulwark, total: stats.reflex.total });
    for (const message of [...notes, ...reflexNote ? [reflexNote] : []]) warnings.push({ code: "UNSUPPORTED_EFFECT", level: "info", ref: "equipment", message });
  }
  const swashbuckler = cls?.name === "Swashbuckler";
  if (swashbuckler || has2.has("swashbuckler dedication")) {
    const always = statusSpeed[0]?.value ?? 0;
    const panache = swashbuckler ? vivaciousSpeed(level).panache : has2.has("swashbuckler's speed") ? 10 : 5;
    const base2 = stats.speed.total;
    for (const message of swashbucklerNotes(new Set(strikeFeatures), level, { now: base2, panache: base2 - always + Math.max(always, panache) })) {
      warnings.push({ code: "UNSUPPORTED_EFFECT", level: "info", ref: "class", message });
    }
  }
  const thralls = casters.find((x) => x.key === (cls?.name === "Necromancer" ? "class" : "archetype:necromancer"));
  if (thralls) warnings.push({ code: "UNSUPPORTED_EFFECT", level: "info", ref: "class", message: thrallNote({ level, own: thralls.key === "class", has: has2, attack: thralls.attack }) });
  const munitions = munitionNotes(new Map(feats.taken.filter((t) => t.level <= level).map((t) => [t.entry.id, t.slot])), level, state.formulas.filter((id) => isMunition(rules.get(id))).length);
  for (const n of munitions) warnings.push({ code: "UNSUPPORTED_EFFECT", level: "info", ...n });
  if (cls?.name === "Thaumaturge" || has2.has("thaumaturge dedication")) {
    const taken = feats.taken.filter((t) => t.level <= level);
    const value = (key) => {
      const pick2 = featureChoices2.find((f) => f.key === key && f.level <= level);
      return pick2?.options.find((o) => o.value === pick2.chosen)?.name;
    };
    const own = classChoices.filter((x) => x.type === "implement" && x.level <= level);
    const adept = [value(ADEPT_KEY), ...laterAdepts(state.choices, own, rules).filter((a) => a.level <= level).map((a) => a.name)].filter((n) => !!n);
    for (const n of thaumaturgeNotes({
      level,
      own: cls?.name === "Thaumaturge",
      initiate: ownImplements,
      adept,
      paragon: value(PARAGON_KEY),
      feats: taken.map((t) => ({ id: t.entry.aon?.id, slot: t.slot })),
      classDC: stats.classDC?.total ?? 0,
      speed: stats.speed.total
    })) {
      warnings.push({ code: "UNSUPPORTED_EFFECT", level: "info", ...n });
    }
  }
  if (cls?.name === "Runesmith" || has2.has("runesmith dedication")) for (const n of runesmithNotes({
    level,
    own: cls?.name === "Runesmith",
    int: mod.int,
    classRank: proficiency.classDC,
    abp: !!abp,
    feats: feats.taken.filter((t) => t.level <= level).map((t) => ({ id: t.entry.id, slot: t.slot })),
    formulas: state.formulas.map((id) => rules.get(id))
  })) warnings.push({ level: "info", ...n });
  if (subclassIds.has(LIGHT_MORTAR) && cls?.name === "Inventor" && stats.classDC) {
    const hp = 10 + (2 + mod.int) * level;
    const hardness = level >= 15 ? 20 : level >= 10 ? 15 : level >= 5 ? 10 : 5;
    const save = mod.int + level + 2 * (level >= 15 ? 3 : level >= 10 ? 2 : 1);
    const dice = 2 + [5, 9, 13, 17].filter((l) => level >= l).length;
    const dc = stats.classDC.total;
    const boost = innovation?.boost.length ? ` + ${innovation.boost.join(" + ")}` : "";
    const launch = `${dice}d${innovation?.mods.includes("enhanced-damage") ? 8 : 6}`;
    warnings.push({ code: "UNSUPPORTED_EFFECT", level: "info", ref: "class", message: tr(
      `Light mortar (Battlecry! pg. 64): CA ${dc}, PV ${hp} (limiar ${Math.floor(hp / 2)}), Dureza ${hardness}, Fortitude e Reflexos +${save}; Launch ${launch} de concuss\xE3o${boost} em explos\xE3o de 3 m, Reflexos b\xE1sico CD ${dc}. A Ficha n\xE3o tem bloco de arma de cerco: anote-o l\xE1.`,
      `Light mortar (Battlecry! pg. 64): AC ${dc}, HP ${hp} (BT ${Math.floor(hp / 2)}), Hardness ${hardness}, Fortitude and Reflex +${save}; Launch ${launch} bludgeoning${boost} in a 10-foot burst, basic Reflex DC ${dc}. The Sheet has no siege weapon block: note it there.`
    ) });
  }
  if (instinct) {
    const juggernaut = feats.taken.some((t) => t.level <= level && t.entry.name === "Unstoppable Juggernaut");
    const summary = rageSummary({ aon: instinct.aon.id, name: instinct.name }, state.choices, {
      specialization,
      resistance: reached(/^raging resistance$/i) ? Math.max(0, (juggernaut ? 8 : 3) + mod.con) : null
    });
    if (summary) warnings.push({ code: "UNSUPPORTED_EFFECT", level: "info", ref: "class", message: summary });
    if (instinct.aon.id === "instinct-11") warnings.push({ code: "UNSUPPORTED_EFFECT", level: "info", ref: "equipment", message: tr(
      "Titan Mauler (Player Core 2 pg. 75): voc\xEA come\xE7a com uma arma comum de at\xE9 9 po, de um tamanho maior, de gra\xE7a. Adicione-a em Equipamento como recebida.",
      "Titan Mauler (Player Core 2 pg. 75): you start with one common weapon of 9 gp or less, one size larger, for free. Add it in Equipment as given."
    ) });
  }
  if (suited) {
    feats.mods.resistances.push(...suitResistances(innovation.mods, level, {
      sanctification: sanctified,
      voidHealing: /^dhampir$/i.test(heritage?.name ?? "") || /^skeleton$/i.test(ancestry?.name ?? "") || feats.taken.some((t) => UNDEAD_DEDICATION.test(t.entry.name))
    }));
    for (const [id, kind] of Object.entries(ARMOR_SPEEDS)) if (feats.taken.some((t) => t.entry.id === id && t.level <= level)) feats.mods.landSpeeds.push(kind);
  }
  for (const kind of feats.mods.landSpeeds) feats.mods.speeds[kind] = Math.max(feats.mods.speeds[kind] ?? 0, stats.speed.total);
  const senses = [...ancestry?.ancestry?.senses ?? []];
  for (const sense of feats.mods.senses) if (!senses.some((x) => sense.toLowerCase().startsWith(x.toLowerCase()))) senses.push(sense);
  if (feats.taken.some((t) => t.entry.id === VISUAL_FIDELITY && t.level <= level)) {
    for (const sense of ["Low-Light Vision", "Darkvision"]) if (!senses.some((s) => s.toLowerCase().startsWith(sense.toLowerCase()))) senses.push(sense);
  }
  if (feats.taken.some((t) => t.entry.aon?.id === "feat-1170")) {
    const has3 = (sense) => senses.some((s) => s.toLowerCase().startsWith(sense));
    if (!has3("darkvision") && !has3("greater darkvision")) senses.push(has3("low-light") ? "Darkvision" : "Low-Light Vision");
  }
  for (const key of Object.keys(state.choices)) {
    if (!used.has(key)) warnings.push({ code: "ORPHAN_CHOICE", level: "info", ref: key, message: orphanMessage(key, state.choices[key], rules) });
  }
  return {
    level,
    missingRefs: [...missingRefs].sort(),
    attributes: attrs.result,
    skills: skills.result,
    stats,
    proficiency,
    size: ancestrySize,
    ancestryHp: ancestryHp ?? null,
    senses,
    speeds: feats.mods.speeds,
    resistances: strongest(feats.mods.resistances),
    weaknesses: [...feats.mods.weaknesses, ...cursedWeakness],
    immunities: feats.mods.immunities,
    languages: [.../* @__PURE__ */ new Set([...ancestryLanguages, ...chosenLanguages, ...extraLanguages])],
    languageSlots: languageSlots + chosenLanguages.length - countedLanguages.length,
    keyAttribute,
    ...classDcAttribute && classDcAttribute !== keyAttribute ? { classDcAttribute } : {},
    pending: pending.sort((a, b) => a.level - b.level),
    // A ancestralidade e a herança passam pelos dois caminhos (origem e concessões): um aviso igual sai uma vez só.
    warnings: warnings.filter((w, i) => warnings.findIndex((x) => x.code === w.code && x.message === w.message) === i),
    usedChoices: [...used],
    boostGroups: attrs.groups,
    skillSlots: skills.slots,
    automaticSkills: skills.automatic,
    featSlots: slots,
    featChildren: feats.children,
    taken: feats.taken,
    classFeatures: features,
    deityRequired: deityFeature,
    sanctification: holiness() ?? null,
    blessedShield: has2.has("blessed shield") ? BLESSED_SHIELD_LEVELS.filter((at) => level >= at).length : 0,
    classChoices,
    saveChoices,
    featureChoices: featureChoices2,
    prereq: {
      ...prereqContext(),
      focusPool: focus.points > 0,
      focusSpells: new Set([...focus.spells, ...focus.cantrips].map((x) => x.name.toLowerCase())),
      wardenSpells: has2.has("initiate warden") || focus.spells.some((s) => isWardenSpell(s.id)),
      focusOpen: focus.choices.some((x) => !x.chosen),
      stances: feats.taken.filter((t) => t.entry.traits?.some((x) => /^stance$/i.test(x))).length + focus.spells.filter((s) => s.traits?.some((x) => /^stance$/i.test(x))).length,
      tactics: preparedTactics(ownTactics, level, featAons),
      kinetic: { elements: kineticElements(feats.taken, level), stance: hasAuraStance(feats.taken) },
      featTraits: new Set(feats.taken.flatMap((t) => (t.entry.traits ?? []).map((x) => x.toLowerCase()))),
      proficiency: { ...proficiency.attacks, ...proficiency.defenses },
      casting: { any: casters.length > 0, slots: casters.some((x) => x.perDay.slice(1).some((n) => n > 0)), classFeature: casters.some((x) => x.key === "class") },
      traditions: casters.flatMap((x) => x.tradition ?? []),
      repertoire: new Set(casters.filter((x) => x.type === "spontaneous").flatMap((x) => [...Object.values(state.spellcasting[x.key]?.repertoire ?? {}).flat(), ...(x.granted ?? []).map((g) => g.id)]).flatMap((id) => rules.get(id)?.name.toLowerCase() ?? [])),
      bloodline: bloodlineOf(casters),
      eidolon: eidolonOf(eidolonType, casters, state, has2),
      patronTradition: witchCaster(casters)?.tradition ?? void 0,
      senses: [...ancestry?.ancestry?.senses ?? [], ...heritage?.ancestry?.senses ?? [], ...feats.mods.senses]
    },
    ancestryTraits,
    casters,
    innate,
    focus,
    equipment,
    groupChoices,
    skillBonus: feats.mods.skill,
    skillAttribute: officerSkillAttribute(featAons, mod),
    skillPenalty: armorSkillPenalty(equipment.armor)
  };
}
function subclassTrainingApplies(predicate, className) {
  if (predicate === void 0 || predicate === null) return true;
  if (!Array.isArray(predicate)) return false;
  const slug = (className ?? "").toLowerCase().replace(/[^a-z0-9]+/g, "-");
  return predicate.every((p) => typeof p === "string" && p === `class:${slug}` || !!p && typeof p === "object" && typeof p.not === "string" && /^parent:granter:slug:crossblooded-evolution/.test(p.not));
}

// src/modules/character-builder/engine/export.ts
var ATTR_LABEL3 = { str: "Str", dex: "Dex", con: "Con", int: "Int", wis: "Wis", cha: "Cha" };
var SIZE = { tiny: 0, small: 1, medium: 2, large: 3, huge: 4, gargantuan: 5 };
var STRIKING = ["", "striking", "greaterStriking", "majorStriking"];
var RESILIENT = ["", "resilient", "greaterResilient", "majorResilient"];
var DAMAGE_LETTER = { Bludgeoning: "B", Piercing: "P", Slashing: "S" };
function weaponDisplay(item, built) {
  const custom = item?.inv.custom?.weapon?.name;
  if (item?.inv.customName && (item.entry || custom && custom !== item.inv.customName)) return item.inv.customName;
  if (item?.entry?.item?.baseItem) return item.entry.name;
  return built.replace(/\b(Greater|Major) Striking\b/, "Striking ($1)");
}
var ARCHETYPE_FEATURES = {
  "feat:feat-6203": "On the Case",
  "feat:feat-6207": "Keen Recollection",
  // Thaumaturge Dedication (Dark Archive Remastered pg. 49).
  "feat:feat-8398": "Glimpse Vulnerability"
};
function slotLabel(slot, className, ancestryName) {
  switch (slot.kind) {
    case "class":
      return slot.maxLevel ? slot.label : `${className} Feat ${slot.level}`;
    case "ancestry":
      return `${ancestryName} Feat ${slot.level}`;
    case "paragon":
      return `Ancestral Paragon Feat ${slot.level}`;
    case "general":
      return `General Feat ${slot.level}`;
    case "skill":
      return `Skill Feat ${slot.level}`;
    case "archetype":
      return `Free Archetype ${slot.level}`;
    case "mythic":
      return `Mythic Feat ${slot.level}`;
  }
}
function featType(entry2, slot, className) {
  const t = new Set((entry2.traits ?? []).map((x) => x.toLowerCase()));
  if (t.has("mythic")) return "Mythic Feat";
  if (t.has("archetype")) return "Archetype Feat";
  if (t.has(className.toLowerCase())) return "Class Feat";
  if (slot?.kind === "ancestry" || slot?.kind === "paragon") return "Ancestry Feat";
  if (t.has("skill")) return "Skill Feat";
  if (t.has("general")) return "General Feat";
  return slot ? featKindLabel(slot.kind) : "Feat";
}
var titleCase = (slug) => slug.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
var spellLists = (byRank, name) => Object.entries(byRank ?? {}).map(([rank, ids]) => ({ spellLevel: Number(rank), list: ids.map(name) })).sort((a, b) => a.spellLevel - b.spellLevel);
function exportBuild(state, compiled, ctx) {
  const rules = withCustom(ctx.rules, state);
  const name = (id) => rules.get(id)?.name ?? customLabel(id) ?? id;
  const ancestry = rules.get(state.origin.ancestry);
  const heritage = rules.get(state.origin.heritage);
  const background = rules.get(state.origin.background);
  const cls = rules.get(state.class.id);
  const className = cls?.name ?? "";
  const ancestryName = ancestry?.name ?? "";
  const { mod, partial, breakdown } = compiled.attributes;
  const label = (list) => list.map((a) => ATTR_LABEL3[a]);
  const level = compiled.level;
  const pr = compiled.proficiency;
  const slotByKey = new Map(compiled.featSlots.map((s) => [s.key, s]));
  const feats = [];
  const homebrewFeats = {};
  if (heritage) feats.push([heritage.name, null, "Heritage", 1, "Heritage Feat", "standardChoice", null]);
  for (const t of compiled.taken) {
    if (t.entry.type === "feat" && t.entry.homebrew === "feat") {
      homebrewFeats[feats.length] = { id: t.entry.id, name: t.entry.name, ...t.kind === "granted" ? {} : { slot: t.slot } };
    }
    const slot = slotByKey.get(t.slot);
    const picked = state.choices[`${t.slot}/choice:assurance`];
    const assurance = picked && "value" in picked ? titleCase(picked.value) : t.answered?.assurance ? titleCase(t.answered.assurance) : imbuedIkon(t.entry, t.slot, state.choices, rules);
    if (t.kind === "granted") {
      if (["ancestry", "heritage", "class-feature"].includes(t.entry.type) || t.entry.type !== "feat") continue;
      feats.push([t.entry.name, assurance, "Awarded Feat", t.level]);
      continue;
    }
    if (t.entry.type === "tactic") continue;
    if (t.kind === "child") {
      const parentKey = t.slot.split("/")[0];
      const parent = slotByKey.get(parentKey);
      feats.push([t.entry.name, assurance, featType(t.entry, void 0, className), t.level, `${t.entry.name}`, "childChoice", parent ? slotLabel(parent, className, ancestryName) : null]);
      continue;
    }
    const choice = state.choices[t.slot];
    const qualifier = choice && "qualifier" in choice && choice.qualifier && !choice.qualifier.startsWith("archetype:") ? titleCase(choice.qualifier.split(":")[1]) : assurance;
    const hasChild = compiled.taken.some((x) => x.kind === "child" && x.slot.startsWith(`${t.slot}/`));
    feats.push([t.entry.name, qualifier, featType(t.entry, slot, className), t.level, slot ? slotLabel(slot, className, ancestryName) : "", hasChild ? "parentChoice" : "standardChoice", null]);
  }
  const specials = [
    ...compiled.classFeatures.filter((f) => f.level <= level).map((f) => {
      const save = compiled.saveChoices.find((s) => s.label === f.name && s.chosen);
      return save ? `${f.name} (${save.chosen.charAt(0).toUpperCase()}${save.chosen.slice(1)})` : f.name;
    }),
    ...compiled.classChoices.filter((c) => c.chosen && c.level <= level).map((c) => name(c.chosen)),
    ...compiled.featureChoices.filter((f) => f.chosen && f.level <= level).map((f) => {
      const option = f.options.find((o) => o.value === f.chosen);
      return f.prefix ? `${f.prefix}: ${option.name}` : option.name;
    }),
    ...bloodlineOptionNames(state.choices, rules.get(compiled.classChoices.find((c) => c.type === "bloodline")?.chosen)?.aon?.id),
    ...compiled.taken.flatMap((t) => {
      const asked = t.limited ? void 0 : featOptions(t.entry.aon?.id, state.choices, rules, t.slot, state.inventory);
      const raw = asked && state.choices[`${t.slot}/choice:${asked.flag}`];
      return raw && "value" in raw ? asked.options.find((o) => o.value === raw.value)?.name ?? [] : [];
    }),
    ...compiled.taken.filter((t) => t.kind === "child" && t.entry.type === "tactic" && t.level <= level).map((t) => t.entry.name),
    ...compiled.taken.flatMap((t) => ARCHETYPE_FEATURES[t.entry.id] ?? []),
    // Os implementos: o adept do 11º e do Intense Implement; o da dedicação, com o benefício só pelo Implement Initiate.
    ...laterAdepts(state.choices, compiled.classChoices.filter((c) => c.level <= level), rules).filter((a) => a.level <= level).map((a) => `${a.source}: ${a.name}`),
    ...compiled.taken.filter((t) => t.limited && t.entry.type === "implement").map((t) => `${compiled.taken.some((x) => x.entry.id === IMPLEMENT_INITIATE) ? "Implement Initiate" : "Implement"}: ${t.entry.name}`),
    ...compiled.senses,
    ...heritage ? [heritage.name] : []
  ];
  const proficiencies = {
    classDC: pr.classDC * 2,
    perception: pr.perception * 2,
    fortitude: pr.fortitude * 2,
    reflex: pr.reflex * 2,
    will: pr.will * 2,
    heavy: (pr.defenses.heavy ?? 0) * 2,
    medium: (pr.defenses.medium ?? 0) * 2,
    light: (pr.defenses.light ?? 0) * 2,
    unarmored: (pr.defenses.unarmored ?? 0) * 2,
    advanced: (pr.attacks.advanced ?? 0) * 2,
    martial: (pr.attacks.martial ?? 0) * 2,
    simple: (pr.attacks.simple ?? 0) * 2,
    unarmed: (pr.attacks.unarmed ?? 0) * 2,
    castingArcane: 0,
    castingDivine: 0,
    castingOccult: 0,
    castingPrimal: 0,
    piloting: 0,
    computers: 0
  };
  for (const c of compiled.casters) if (c.tradition) {
    const k = `casting${c.tradition.charAt(0).toUpperCase()}${c.tradition.slice(1)}`;
    proficiencies[k] = Math.max(proficiencies[k] ?? 0, c.rank * 2);
  }
  for (const c of compiled.innate) if (c.tradition && c.spells.length) {
    const k = `casting${c.tradition.charAt(0).toUpperCase()}${c.tradition.slice(1)}`;
    proficiencies[k] = Math.max(proficiencies[k] ?? 0, Math.max(1, c.rank) * 2);
  }
  for (const s of SKILL_KEYS) proficiencies[s] = compiled.skills.rank[s] * 2;
  for (const a of state.manual.adjustments ?? []) {
    const t = a.effect.target ?? "";
    if (a.effect.kind === "proficiency" && /^casting(arcane|divine|occult|primal)$/i.test(t)) {
      const k = `casting${t.slice(7, 8).toUpperCase()}${t.slice(8).toLowerCase()}`;
      proficiencies[k] = Math.max(proficiencies[k] ?? 0, Math.max(0, Math.min(4, Number(a.effect.value) || 0)) * 2);
    }
  }
  const eq = compiled.equipment;
  const relics = [];
  const recordRelic = (item, section, index) => {
    if (item?.inv.relic) relics.push({
      key: item.inv.relic.id ?? item.key,
      section,
      index,
      name: item.inv.customName ?? item.name,
      seed: item.inv.relic,
      etched: item.inv.runes?.property ?? []
    });
  };
  const weapons = eq.strikes.filter((s) => s.key !== "fist").map((s, i) => {
    const item = eq.items.find((i2) => i2.key === s.key);
    recordRelic(item, "weapons", i);
    return {
      name: item?.entry?.name ?? item?.base?.name ?? s.name,
      qty: item?.qty ?? 1,
      prof: s.category,
      die: s.die,
      pot: s.potency,
      str: STRIKING[s.striking] ?? "",
      // O nome que o jogador deu (o Pathbuilder põe em `display`) é o que a Ficha usa para achar a relíquia.
      mat: s.material ?? null,
      display: weaponDisplay(item, s.display),
      runes: s.runes,
      damageType: DAMAGE_LETTER[s.damageType] ?? s.damageType,
      attack: s.attack,
      damageBonus: s.damageBonus,
      extraDamage: s.extraDamage,
      increasedDice: false,
      isInventor: false,
      grade: ""
    };
  });
  const armor = eq.items.filter((i) => i.base?.item?.armor || i.base?.item?.shield).map((i, idx) => {
    recordRelic(i, "armor", idx);
    const slots = propertyRuneSlots(i.inv.runes?.potency ?? 0, i.inv.material?.id, rules) + (i.extraSlots ?? 0);
    const capacity = relicRuneCapacity(i.inv.relic, state.level, i.base?.item?.armor ? "armor" : void 0, slots, i.inv.runes?.property ?? []);
    const etched = i.inv.runes?.reinforcing ?? 0;
    const blessed = i.base?.item?.shield ? compiled.blessedShield ?? 0 : 0;
    const already = blessed > 0 && (etched >= blessed || new RegExp(`^sturdy shield \\(${REINFORCING_NAME[blessed]}\\)$`, "i").test(i.entry?.name ?? ""));
    const reinforcing = already ? etched : Math.max(etched, blessed);
    return {
      name: i.entry?.name ?? i.name,
      qty: i.qty,
      prof: i.base?.item?.shield ? "shield" : (i.base?.item?.armor?.category ?? "unarmored").toLowerCase(),
      pot: i.inv.runes?.potency ?? 0,
      res: RESILIENT[i.inv.runes?.resilient ?? 0] ?? "",
      mat: i.inv.material ? i.inv.material.grade ? `${name(i.inv.material.id)} (${GRADE_LABEL[i.inv.material.grade]})` : name(i.inv.material.id) : null,
      display: i.inv.customName ?? "",
      worn: !!i.inv.worn,
      runes: [...reinforcing ? [`Reinforcing (${REINFORCING_NAME[reinforcing]})`] : [], ...already ? [BLESSED_HARDNESS] : [], ...capacity.activeEtched.map(name), ...capacity.activeGifts.map((g) => g.name)],
      grade: ""
    };
  });
  const equipment = eq.items.filter((i) => !i.base?.item?.weapon && !i.base?.item?.armor && !i.base?.item?.shield && !eq.strikes.some((s) => s.key === i.key)).map((i, idx) => {
    recordRelic(i, "equipment", idx);
    return i.inv.invested ? [i.name, i.qty, "Invested"] : [i.name, i.qty];
  });
  const gp = Math.max(0, eq.money.remaining);
  const money = { pp: 0, gp: Math.floor(gp), sp: Math.floor(gp * 10 % 10), cp: Math.round(gp * 100 % 10) };
  const spellcasting = {};
  const font = compiled.casters.find((c) => c.key === "class:font");
  const casters = font ? [font, ...compiled.casters.filter((c) => c !== font)] : compiled.casters;
  const spellCasters = casters.map((c, i) => {
    const choices = state.spellcasting[c.key] ?? {};
    const spellName = (id) => rules.get(id)?.name ?? {
      "spell:spell-1554": "Heal",
      "spell:spell-1552": "Harm"
    }[id] ?? name(id);
    const prepared = spellLists(c.automaticPrepared ?? choices.prepared, spellName);
    spellcasting[i] = {
      key: c.key,
      ...c.spellbook ? { spellbook: choices.spellbook ?? [] } : {},
      ...c.type === "spontaneous" ? {
        repertoire: choices.repertoire ?? {},
        ...choices.signature !== void 0 ? { signature: choices.signature } : {},
        ...c.signatures !== void 0 || choices.signature !== void 0 ? {
          signatures: (c.signatures ?? []).map(({ id, learnedRank, ranks }) => ({ name: spellName(id), learnedRank, ranks }))
        } : {}
      } : {}
    };
    const repertoire = c.key === APPARITION_CASTER ? {} : { ...choices.repertoire ?? {} };
    for (const g of c.granted ?? []) {
      const list = repertoire[String(g.rank)] ?? [];
      if (!list.includes(g.id)) repertoire[String(g.rank)] = [...list, g.id];
    }
    const spells = c.type === "spontaneous" ? spellLists(repertoire, spellName) : prepared;
    return {
      name: c.name,
      magicTradition: c.tradition ?? "",
      spellcastingType: c.type,
      ability: c.attribute,
      proficiency: c.rank * 2,
      focusPoints: 0,
      innate: false,
      spells,
      prepared: [],
      blendedSpells: [],
      perDay: c.perDay.map((count, rank) => count - (c.restricted?.kind === "curriculum" ? c.restricted.perDay[rank] ?? 0 : 0))
    };
  });
  for (const c of compiled.innate) {
    const lists = {};
    const perDay = Array.from({ length: 11 }, () => 0);
    for (const s of c.spells) {
      const e = rules.get(s.id);
      const r = e?.spell?.cantrip ? 0 : s.rank;
      const copies = r === 0 ? 1 : Math.max(1, s.uses);
      lists[String(r)] = [...lists[String(r)] ?? [], ...Array.from({ length: copies }, () => name(s.id))];
      perDay[r] += copies;
    }
    spellCasters.push({
      name: c.name,
      magicTradition: c.tradition ?? "",
      spellcastingType: "prepared",
      ability: c.attribute,
      proficiency: c.rank * 2,
      focusPoints: 0,
      innate: true,
      perDay,
      spells: spellLists(lists, (n) => n),
      prepared: [],
      blendedSpells: []
    });
  }
  casters.forEach((c, i) => {
    if (c.restricted?.kind !== "curriculum") return;
    const key = `${c.key}:curriculum`;
    spellcasting[spellCasters.length] = { key };
    spellCasters.push({
      ...spellCasters[i],
      name: `${c.name} Curriculum`,
      perDay: c.restricted.perDay,
      spells: spellLists(state.spellcasting[key]?.prepared, name)
    });
  });
  const classFocus = compiled.focus.attribute;
  const focusTradition = classFocus ? compiled.focus.tradition ?? null : compiled.casters[0]?.tradition ?? cls?.class?.casting?.traditions?.[0] ?? compiled.focus.tradition ?? null;
  const focusAttr = compiled.focus.attribute ?? compiled.casters[0]?.attribute ?? compiled.keyAttribute ?? "cha";
  const focusRank = classFocus ? Math.max(1, pr.spell) : compiled.casters[0]?.rank ?? pr.spell;
  const psychic = className === "Psychic" ? void 0 : compiled.casters.find((c) => c.key === "archetype:psychic");
  const hexer = className === "Witch" ? void 0 : compiled.casters.find((c) => c.key === "archetype:witch" && c.tradition);
  const isHex = (s) => !!hexer && !!s.traits?.includes("Hex");
  const hexes = compiled.focus.spells.filter(isHex).map((s) => s.name);
  const isPsi = (s) => !!psychic && !(s.traits ?? []).some((t) => t === "Focus" || t === "Hex");
  const group = (attr, rank, cantrips, spells) => ({ abilityBonus: mod[attr], proficiency: rank * 2, itemBonus: 0, focusCantrips: cantrips, focusSpells: spells });
  const isWarden = (s) => className !== "Ranger" && isWardenSpell(s.id);
  const wardenSpells = compiled.focus.spells.filter(isWarden).map((s) => s.name);
  const ownSpells = compiled.focus.spells.filter((s) => !isWarden(s) && !isHex(s)).map((s) => s.name);
  const ownCantrips = compiled.focus.cantrips.filter((s) => !isPsi(s)).map((s) => s.name);
  const psiCantrips = compiled.focus.cantrips.filter(isPsi).map((s) => s.name);
  let focus = focusTradition && (ownSpells.length || ownCantrips.length) ? { [focusTradition]: { [focusAttr]: group(focusAttr, focusRank, ownCantrips, ownSpells) } } : void 0;
  if (psychic && psiCantrips.length) {
    const attr = psychic.attribute ?? "cha";
    const same2 = focus?.occult?.[attr];
    focus = { ...focus, occult: { ...focus?.occult, [attr]: same2 ? { ...same2, proficiency: Math.max(same2.proficiency, psychic.rank * 2), focusCantrips: [...same2.focusCantrips, ...psiCantrips] } : group(attr, psychic.rank, psiCantrips, []) } };
  }
  if (hexer && hexes.length) {
    const attr = hexer.attribute ?? "int";
    const same2 = focus?.[hexer.tradition]?.[attr];
    focus = { ...focus, [hexer.tradition]: { ...focus?.[hexer.tradition], [attr]: same2 ? { ...same2, proficiency: Math.max(same2.proficiency, hexer.rank * 2), focusSpells: [...same2.focusSpells, ...hexes] } : group(attr, hexer.rank, [], hexes) } };
  }
  if (wardenSpells.length) {
    const same2 = focus?.primal?.wis;
    const rank = Math.max(1, pr.spell, ...compiled.casters.map((c) => c.rank));
    focus = { ...focus, primal: { ...focus?.primal, wis: same2 ? { ...same2, focusSpells: [...same2.focusSpells, ...wardenSpells] } : group("wis", rank, [], wardenSpells) } };
    proficiencies.castingPrimal = Math.max(proficiencies.castingPrimal, rank * 2);
  }
  if (focusTradition && focus?.[focusTradition]) {
    const k = `casting${focusTradition.charAt(0).toUpperCase()}${focusTradition.slice(1)}`;
    proficiencies[k] = Math.max(proficiencies[k] ?? 0, Math.max(compiled.focus.tradition ? 1 : 0, pr.spell) * 2);
  }
  const specialCompanions = compiled.companions.flatMap((c) => c.kind === "eidolon" || c.kind === "construct" ? [{ ...c, kind: c.kind, typeName: c.type ? name(c.type) : void 0, block: compiled.companionRequirements.find((r) => r.activeKey === c.key)?.special?.block }] : []);
  const pets = compiled.companions.filter((c) => c.kind === "animal").map((c) => companionPet(c, (id) => rules.get(id)));
  const familiars = compiled.companions.filter((c) => c.kind === "familiar").map((c) => ({
    name: c.name,
    type: c.type ? name(c.type) : "Familiar",
    abilities: Object.values(c.choices).flatMap((v) => "id" in v ? [name(v.id)] : [])
  }));
  const ac = compiled.stats.ac;
  const partOf = (re) => ac.parts.filter((p) => re.test(p.label)).reduce((s, p) => s + p.value, 0);
  const acItem = partOf(/^item$/i);
  const acAbility = ac.parts.find((p) => /^(DES|DEX)$/.test(p.label))?.value ?? mod.dex;
  const acProf = ac.total - 10 - acItem - acAbility;
  const resilient = eq.armor?.resilient ?? 0;
  const build = {
    name: state.name,
    class: className,
    dualClass: null,
    level,
    xp: state.xp,
    ancestry: ancestryName,
    heritage: heritage?.name ?? "",
    background: background?.name ?? "",
    alignment: "N",
    gender: state.details.gender ?? "Not set",
    age: state.details.age ?? "Not set",
    deity: state.origin.deity ? name(state.origin.deity) : "Not set",
    size: SIZE[(compiled.size ?? "medium").toLowerCase()] ?? 2,
    sizeName: compiled.size ?? "Medium",
    keyability: compiled.keyAttribute ?? "",
    languages: compiled.languages.length ? compiled.languages : ["None selected"],
    abilities: {
      ...Object.fromEntries(ATTRIBUTES.map((a) => [a, attributeScore(mod[a], partial[a])])),
      breakdown: {
        ancestryFree: label(breakdown.ancestryFree),
        ancestryBoosts: label(breakdown.ancestryBoosts),
        ancestryFlaws: label(breakdown.ancestryFlaws),
        backgroundBoosts: label(breakdown.backgroundBoosts),
        classBoosts: label(breakdown.classBoosts),
        mapLevelledBoosts: Object.fromEntries(Object.entries(breakdown.mapLevelledBoosts).map(([k, v]) => [k, label(v)]))
      }
    },
    attributes: {
      ancestryhp: compiled.ancestryHp ?? ancestry?.ancestry?.hp ?? 0,
      classhp: cls?.class?.hp ?? 0,
      bonushp: compiled.stats.hp.parts.filter((p) => /^(Talentos|Feats)$/.test(p.label)).reduce((s, p) => s + p.value, 0),
      bonushpPerLevel: 0,
      speed: ancestry?.ancestry?.speed ?? 0,
      speedBonus: compiled.stats.speed.total - (ancestry?.ancestry?.speed ?? 0)
    },
    proficiencies,
    feats,
    specials,
    lores: compiled.skills.lores.map((l) => [l.name, l.rank * 2]),
    equipment,
    specificProficiencies: (() => {
      const out = { trained: [], expert: [], master: [], legendary: [] };
      const names = ["", "trained", "expert", "master", "legendary"];
      for (const [w, r] of Object.entries(compiled.proficiency.weapons ?? {})) if (r > 0) out[names[r]].push(w.replace(/\b\w/g, (ch) => ch.toUpperCase()));
      return out;
    })(),
    weapons,
    armor,
    money,
    spellCasters,
    focusPoints: compiled.focus.points,
    ...focus ? { focus } : {},
    mods: (() => {
      const m = {};
      const savePot = compiled.stats.fortitude.parts.find((p) => /resil|ABP/i.test(p.label))?.value ?? resilient;
      if (savePot) for (const k of ["Fortitude", "Reflex", "Will"]) m[k] = { "Item Bonus": savePot };
      const mighty = compiled.stats.reflex.parts.find((p) => p.label === "Mighty Bulwark")?.value;
      if (mighty) m.Reflex = { ...m.Reflex, "Mighty Bulwark": mighty };
      const percPot = compiled.stats.perception.parts.find((p) => /ABP/.test(p.label))?.value;
      if (percPot) m.Perception = { "Item Bonus": percPot };
      for (const [skill, bonus] of Object.entries(compiled.skillBonus)) if (bonus) m[skill.charAt(0).toUpperCase() + skill.slice(1)] = { "Item Bonus": bonus };
      for (const [skill, attr] of Object.entries(compiled.skillAttribute)) {
        const usual = SKILL_ATTRIBUTE[skill], k = skill.charAt(0).toUpperCase() + skill.slice(1);
        m[k] = { ...m[k], [`${ATTR_LABEL3[attr]} \u2212 ${ATTR_LABEL3[usual]}`]: mod[attr] - mod[usual] };
      }
      for (const l of compiled.skills.lores) if (l.attribute && mod[l.attribute] !== mod.int) m[`${l.name} Lore`] = { [`${ATTR_LABEL3[l.attribute]} \u2212 Int`]: mod[l.attribute] - mod.int };
      return m;
    })(),
    acTotal: { acProfBonus: acProf, acAbilityBonus: acAbility, acItemBonus: acItem, acTotal: ac.total, shieldBonus: eq.shield ? eq.shield.ac : null },
    pets,
    familiars,
    rituals: (state.spellcasting.rituals?.spellbook ?? []).map(name),
    resistances: compiled.resistances,
    formula: state.formulas.length ? [{ type: "other", known: state.formulas.map(name) }] : [],
    inventorMods: [],
    equipmentContainers: {},
    covil: {
      ...specialCompanions.length ? { companions: specialCompanions } : {},
      ...spellCasters.length ? { spellcasting } : {},
      legacyRelics: state.options.legacyRelics ?? Number(state.schema) === 1,
      ...relics.length ? { relics } : {},
      schema: 1,
      buildId: ctx.buildId,
      rulesVersion: state.rulesVersion,
      // CD de classe por outro atributo que o chave (Spellshot, Guns & Gears pg. 140).
      ...compiled.classDcAttribute ? { classDcAttribute: compiled.classDcAttribute } : {},
      ...compiled.sanctification ? { sanctification: compiled.sanctification } : {},
      warnings: compiled.warnings.filter((w) => w.level !== "info").slice(0, 40).map((w) => ({ code: w.code, message: w.message })),
      ...Object.keys(homebrewFeats).length ? { homebrewFeats } : {},
      ids: Object.fromEntries(Object.entries(state.choices).flatMap(([k, v]) => "id" in v ? [[k, v.id]] : [])),
      // Slot de cada talento escolhido (nome → chave), para "Trocar talento" na Ficha.
      slots: Object.fromEntries(compiled.taken.filter((t) => t.kind !== "granted").map((t) => [t.entry.name, t.slot])),
      variants: compiled.featSlots.some((s) => s.kind === "archetype") ? ["freeArchetype"] : [],
      // Só o chamado já adquirido (o poder mítico pode começar acima do nível atual, War of Immortals pg. 77).
      mythic: (() => {
        const calling = compiled.classChoices.find((c) => c.type === "mythic-calling" && c.level <= compiled.level);
        return calling?.chosen ? { calling: name(calling.chosen) } : null;
      })(),
      unarmed: eq.strikes.filter((s) => s.key === "fist").map((s) => ({ name: s.name, die: s.die, attack: s.attack, damageBonus: s.damageBonus, damageType: s.damageType, traits: s.traits, ...s.extraDamage.length ? { extraDamage: s.extraDamage } : {} }))
    }
  };
  return { success: true, build };
}
function companionPet(c, get) {
  const chosen = Object.values(c.choices).flatMap((v) => "id" in v ? [get(v.id)] : []).filter((e) => !!e);
  const advanced = chosen.filter((e) => e.type === "animal-companion-advanced").map((e) => e.name);
  const incredible = advanced.filter((name) => !/^mature/i.test(name));
  const barding = c.choices.barding;
  return {
    ...barding && "value" in barding ? { armor: barding.value } : {},
    type: "Animal Companion",
    name: c.name,
    animal: c.type ? get(c.type)?.name ?? c.type : void 0,
    mature: advanced.length > 0 || !!c.choices.mature && "value" in c.choices.mature && c.choices.mature.value === "true",
    incredible: incredible.length > 0,
    incredibleType: incredible.join(", ") || void 0,
    specializations: chosen.filter((e) => e.type === "animal-companion-specialization").map((e) => e.name),
    equipment: []
  };
}

// src/modules/character-builder/remaster.ts
function visitRuleIds(state, visit) {
  function field(owner, key) {
    const id = owner[key];
    if (!id) return;
    const next = visit(id);
    if (next && next !== id) owner[key] = next;
  }
  const choices = (values) => {
    for (const choice of Object.values(values)) if ("id" in choice) field(choice, "id");
  };
  const list = (ids, repeats = false) => {
    if (!ids) return;
    const mapped = ids.map((id) => visit(id) ?? id);
    if (mapped.some((id, i) => id !== ids[i])) ids.splice(0, ids.length, ...repeats ? mapped : new Set(mapped));
  };
  for (const key of ["ancestry", "heritage", "background", "deity"]) {
    field(state.origin, key);
  }
  list(state.origin.languages);
  field(state.class, "id");
  field(state.class, "dual");
  choices(state.choices);
  for (const item of state.inventory) {
    field(item, "item");
    if (item.material) field(item.material, "id");
    list(item.runes?.property);
  }
  list(state.formulas);
  for (const caster of Object.values(state.spellcasting)) {
    list(caster.signature);
    list(caster.spellbook);
    for (const rank of Object.values(caster.repertoire ?? {})) list(rank);
    for (const rank of Object.values(caster.prepared ?? {})) list(rank, true);
  }
  for (const companion of state.companions) {
    field(companion, "type");
    choices(companion.choices);
  }
}
function chosenRuleIds(state) {
  const ids = /* @__PURE__ */ new Set();
  visitRuleIds(state, (id) => {
    ids.add(id);
    return void 0;
  });
  return ids;
}

// src/modules/character-builder/engine/catalog.ts
var ruleListSlug = (value) => value.normalize("NFKD").replace(new RegExp("\\p{M}", "gu"), "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
var ITEM_LISTS = ["weapons", "armor", "shields", "runes", "materials", "worn", "held", "consumables", "gear", "staves-wands", "relics"];
function featListPaths(needs) {
  return [
    "feats/general",
    "feats/skill",
    needs.mythic ? "feats/mythic" : null,
    needs.className ? `feats/class/${ruleListSlug(needs.className)}` : null,
    ...(needs.multiclass ?? []).filter((c) => c !== needs.className).map((c) => `feats/class/${ruleListSlug(c)}`),
    needs.ancestryName ? `feats/ancestry/${ruleListSlug(needs.ancestryName)}` : null,
    // Os talentos de Universal Ancestry, que servem a qualquer ancestralidade, ficam na lista dos sem classe nem ancestralidade.
    needs.ancestryName ? "feats/other" : null,
    needs.versatileHeritage ? `feats/ancestry/${ruleListSlug(needs.versatileHeritage)}` : null,
    ...[versatileParent(needs.versatileHeritage), ...needs.extraAncestries ?? []].filter((a) => !!a && a !== needs.ancestryName).map((a) => `feats/ancestry/${ruleListSlug(a)}`),
    ...needs.archetypes.map((a) => `feats/archetype/${ruleListSlug(a)}`),
    ...(needs.traditions ?? []).map((t) => `spells/${t}`),
    "spells/focus",
    "spells/rituals",
    ...needs.items ? ITEM_LISTS.map((l) => `items/${l}`) : needs.weapons ? ["items/weapons"] : [],
    ...needs.companions ? ["companions/animal", "companions/familiar"] : []
  ].filter((p) => Boolean(p));
}
function spellTraditions(compiled) {
  const own = [...compiled.casters.flatMap((c) => c.accessTraits ?? []), ...compiled.casters, ...compiled.innate].map((c) => c.tradition).filter((t) => !!t);
  const open = compiled.casters.some((c) => c.offList) || compiled.innate.some((c) => c.choices.some((x) => x.list && !x.list.tradition && !x.tradition?.options.length));
  return [.../* @__PURE__ */ new Set([...own, ...open ? ["arcane", "divine", "occult", "primal"] : []])].sort();
}
function needsOf(state, core, mesaRules, extra = {}) {
  const cls = core.classes.find((c) => c.id === state.class.id);
  const anc = core.ancestries.find((a) => a.id === state.origin.ancestry);
  const her = core.heritages.find((h) => h.id === state.origin.heritage);
  const archetypes = new Set(extra.browseArchetype ? [extra.browseArchetype] : []);
  const selected = selectedClassArchetype(state.choices[CLASS_ARCHETYPE], cls);
  const archetype = core.archetypes.find((a) => a.id === selected);
  if (archetype) archetypes.add(archetype.name);
  for (const choice of Object.values(state.choices)) {
    if ("qualifier" in choice && choice.qualifier?.startsWith("archetype:")) archetypes.add(choice.qualifier.slice(10));
  }
  for (const id of chosenSubclasses(state.choices, cls?.name)) if (SUBCLASS_DEDICATIONS[id]) archetypes.add(SUBCLASS_DEDICATIONS[id].archetype);
  const list = cls?.class?.casting?.traditions ?? [];
  const chosen = state.choices["spell-tradition"];
  const own = list.length === 1 ? list : chosen && "value" in chosen ? [chosen.value] : [];
  const subclasses = chosenSubclasses(state.choices, cls?.name);
  const deitySpells2 = cls?.name === "Cleric" || archetypes.has("cleric") ? !!state.origin.deity : cls?.name === "Oracle" && !!state.choices[DIVINE_ACCESS];
  return {
    // A dedicação que a subclasse exige no 2º nível (Vindicator, Battle Harbinger…) vem com a lista dela, para o botão de escolher.
    references: [.../* @__PURE__ */ new Set([
      ...chosenRuleIds(state),
      ...extra.references ?? [],
      ...subclasses.has(ELDRITCH_TRICKSTER) ? Object.values(SPELLCASTING_DEDICATIONS) : [],
      ...[...subclasses].flatMap((id) => [...SIMPLICITY_GRANTS[id] ? [DEADLY_SIMPLICITY] : [], ...SUBCLASS_DEDICATIONS[id] ? [SUBCLASS_DEDICATIONS[id].dedication] : [], ...(SUBCLASS_GRANTS[id] ?? []).map((g) => g.id)])
    ])].sort(),
    className: cls?.name,
    ancestryName: anc?.name,
    versatileHeritage: her && !her.heritage?.ancestry ? her.name : void 0,
    extraAncestries: adoptedAncestries(state, (id) => core.ancestries.find((a) => a.id === id)),
    mythic: variantFlags(state, mesaRules ?? void 0).mythic,
    archetypes: [...archetypes].sort(),
    multiclass: [...new Set(core.classes.map((c) => c.name))].filter((c) => [...archetypes].some((a) => ruleListSlug(a) === ruleListSlug(c))).sort(),
    items: state.inventory.length > 0 || state.formulas.length > 0 || !!extra.itemsWanted,
    // O clérigo sempre: o Deadly Simplicity também é talento de classe, e o pré-requisito olha a arma da divindade.
    // O Alchemist (classe ou dedicação) também: o golpe do frasco versátil sai da arma Alchemical Bomb.
    weapons: cls?.id === ALCHEMIST || chosenRuleIds(state).has(ALCHEMIST_DEDICATION) || !!state.origin.deity && (cls?.name === "Cleric" || [...subclasses].some((id) => SIMPLICITY_GRANTS[id]?.className === cls?.name)),
    companions: state.companions.length > 0 || !!extra.itemsWanted,
    // As magias que a divindade dá são quase sempre de outras tradições (Cleric, "Deity", Player Core pg. 108; Divine
    // Access, Player Core 2 pg. 128): sem as quatro listas, o nome delas não acha a magia.
    traditions: [.../* @__PURE__ */ new Set([...own, ...deitySpells2 ? ["arcane", "divine", "occult", "primal"] : [], ...extra.traditions ?? []])].map((t) => t.toLowerCase())
  };
}
async function locate(ids, reader, read) {
  const paths = /* @__PURE__ */ new Set();
  const locations = await reader.read("core/locations");
  for (const id of ids) if (locations?.[id]) paths.add(locations[id]);
  const rows = await reader.read("core/remaster") ?? [];
  for (const row of rows) {
    if (ids.has(row.id) && row.list) paths.add(row.list);
    for (const target of row.targets ?? []) if (ids.has(target.id) && target.list) paths.add(target.list);
  }
  return (await Promise.all([...paths].map(read))).flat().filter((e) => ids.has(e.id));
}
async function compileFromCatalog(state, ctx) {
  const lists = /* @__PURE__ */ new Map();
  const read = async (path) => {
    if (!lists.has(path)) {
      const raw = await ctx.reader.read(path);
      lists.set(path, Array.isArray(raw) ? raw : []);
    }
    return lists.get(path);
  };
  const [ancestries, heritages, backgrounds, classes, languages, classFeatures, archetypes] = await Promise.all(
    ["core/ancestries", "core/heritages", "core/backgrounds", "core/classes", "core/languages", "core/class-features", "core/archetypes"].map(read)
  );
  const tables = await ctx.reader.read("core/tables");
  const homebrew = ctx.homebrew ?? [];
  const of = (type) => homebrew.filter((e) => e.type === type);
  const core = {
    ancestries,
    heritages: [...heritages, ...of("heritage")],
    backgrounds: [...backgrounds, ...of("background")],
    classes,
    languages,
    classFeatures,
    archetypes
  };
  const loose = homebrew.filter((e) => e.type !== "background" && e.type !== "heritage");
  const supplement = [];
  let traditions2 = [];
  let result = null;
  let remasterTried = false;
  const grantsTried = /* @__PURE__ */ new Set();
  for (let round = 0; round < 6; round += 1) {
    const needs = needsOf(state, core, ctx.mesaRules, { traditions: traditions2 });
    const loaded = await Promise.all(featListPaths(needs).map(read));
    const index = buildRulesIndex([
      core.ancestries,
      core.heritages,
      core.backgrounds,
      core.classes,
      core.languages,
      core.classFeatures,
      loaded.flat(),
      loose,
      core.archetypes,
      supplement
    ], core.languages);
    const missing = new Set((needs.references ?? []).filter((id) => !id.startsWith("custom:") && !id.startsWith("mesa:") && !index.get(id)));
    if (missing.size && !remasterTried) {
      remasterTried = true;
      const found = await locate(missing, ctx.reader, read);
      if (found.length) {
        supplement.push(...found);
        continue;
      }
    }
    const compiled = compileBuild(state, {
      rules: index,
      mesaRules: ctx.mesaRules ?? void 0,
      classOptions: core.classFeatures,
      tables: tables ?? void 0,
      buildId: ctx.buildId
    });
    const granted = new Set(compiled.missingRefs.filter((id) => !grantsTried.has(id)));
    if (granted.size) {
      for (const id of granted) grantsTried.add(id);
      const found = await locate(granted, ctx.reader, read);
      if (found.length) {
        supplement.push(...found);
        continue;
      }
    }
    result = { compiled, index, sheet: exportBuild(state, compiled, { rules: index, buildId: ctx.buildId }) };
    const next = [.../* @__PURE__ */ new Set([...traditions2, ...spellTraditions(compiled)])].sort();
    if (next.length === traditions2.length) break;
    traditions2 = next;
  }
  return result;
}
export {
  compileFromCatalog,
  exportBuild,
  featListPaths,
  needsOf
};
