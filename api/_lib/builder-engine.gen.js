// GERADO por scripts/build-engine.mjs a partir de src/modules/character-builder/engine/. Não edite.
/* i18n-ignore-file */

// src/modules/character-builder/engine/rulesIndex.ts
function buildRulesIndex(lists, languages) {
  const byId2 = /* @__PURE__ */ new Map();
  const byName = /* @__PURE__ */ new Map();
  for (const list2 of lists) {
    for (const entry2 of list2) {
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
    get: (id2) => id2 ? byId2.get(id2) : void 0,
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
  const id2 = typeof rule.grantId === "string" ? rule.grantId : void 0;
  const byId2 = id2 ? rules.get(id2) : void 0;
  if (byId2) return byId2;
  const name = /^Compendium\.pf2e\.feats-srd\.Item\.(.+)$/.exec(rule.uuid)?.[1];
  const byName = name ? rules.byName(name, "feat") : void 0;
  if (!byName && id2) missing?.add(id2);
  return byName;
}
function grantedActionName(rule) {
  if (rule.key !== "GrantItem" || rule.situational || typeof rule.uuid !== "string") return void 0;
  if (rule.predicate && !(Array.isArray(rule.predicate) && rule.predicate.length === 0)) return void 0;
  return /^Compendium\.pf2e\.actionspf2e\.Item\.(.+)$/.exec(rule.uuid)?.[1];
}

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
var APPARITION_CASTER = "class:apparition";
var apparitionSpellId = (id2) => `spell:spell-${id2}`;
var PRIMARY_APPARITION = "animist-primary";
var SECOND_PRIMARY_APPARITION = "animist-primary-second";
function primaryApparitions(state, attuned, dual) {
  const first = state.choices[PRIMARY_APPARITION];
  const primary = (first && "id" in first ? attuned.find((e) => e.id === first.id) : void 0) ?? attuned[0];
  const second = state.choices[SECOND_PRIMARY_APPARITION];
  const secondary = dual && second && "id" in second ? attuned.find((e) => e.id !== primary?.id && e.id === second.id) : void 0;
  return [primary, secondary].filter((entry2) => !!entry2);
}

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

// src/modules/character-builder/engine/companions.ts
var companionLabels = {
  animal: tr("Companheiro animal", "Animal companion"),
  familiar: tr("Familiar", "Familiar"),
  eidolon: tr("Eidolon", "Eidolon"),
  construct: tr("Companheiro construto", "Construct companion"),
  other: tr("Outro companheiro", "Other companion")
};
var companionKey = (kind) => `companion:${kind}`;
var suffix = "(?: \\((?:druid|ranger|witch|wizard)\\))?";
var names = (body) => new RegExp(`^(?:${body})${suffix}$`, "i");
var animalSources = names("animal companion|beastmaster dedication|cavalier dedication|undead master dedication|steed ally");
var familiarSources = names("familiar|familiar master dedication|improved familiar attunement|leshy familiar");
var matureSources = names("mature (?:animal companion|beastmaster companion|companion|undead companion)|impressive mount");
var incredibleSources = names("incredible (?:animal companion|beastmaster companion|companion|undead companion|mount)|nimble companion|savage companion");
var specialSources = names("specialized (?:animal companion|beastmaster companion|companion|undead companion|mount)");
var orderGrants = { animal: ["animal", "Animal Companion"], leaf: ["familiar", "Leshy Familiar"] };
function compileCompanions(state, cls, taken, classChoices, rules, pending, warnings) {
  const requirements = /* @__PURE__ */ new Map();
  const grant = (kind, origin, type) => {
    const key = companionKey(kind);
    const current = requirements.get(kind) ?? { key, kind, origins: [], abilities: 0, granted: null, optional: false, mature: false, incredible: false, specializations: 0, type };
    if (type) current.type = type;
    if (!current.origins.some((o) => o.ref === origin.ref || o.name.toLowerCase() === origin.name.toLowerCase())) current.origins.push(origin);
    requirements.set(kind, current);
  };
  const sources = [
    ...(cls?.class?.features ?? []).filter((f) => f.level <= state.level).map((f) => ({ name: f.name, level: f.level, ref: "class" })),
    ...taken.filter((f) => !f.limited && f.prereq.result !== "fail").map((f) => ({ name: f.entry.name, level: f.level, ref: f.slot }))
  ];
  for (const source of sources) {
    if (animalSources.test(source.name)) grant("animal", source);
    if (familiarSources.test(source.name)) grant("familiar", source);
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
  const familiar = requirements.get("familiar");
  if (familiar) {
    const improved = sources.some((s) => names("enhanced familiar").test(s.name));
    const witch = cls?.name === "Witch" && familiar.origins.some((o) => o.ref === "class");
    const attunement = sources.some((s) => /^improved familiar attunement$/i.test(s.name));
    const milestones = Math.min(3, Math.floor(state.level / 6));
    const extra = witch ? (cls?.remaster === false ? 1 : 2) + milestones : attunement ? 1 + milestones : 0;
    familiar.abilities = (improved ? 4 : 2) + extra;
    familiar.granted = witch && cls?.remaster !== false ? { count: 1, label: patron ?? tr("a escolher", "to be chosen") } : null;
    familiar.optional = !witch && !attunement && !familiar.origins.some((o) => o.ref === "class" || o.ref.startsWith("class-choice:"));
  }
  const animal = requirements.get("animal");
  if (animal) {
    animal.mature = sources.some((s) => matureSources.test(s.name));
    animal.incredible = animal.mature && sources.some((s) => incredibleSources.test(s.name));
    animal.specializations = animal.incredible ? Math.min(3, sources.filter((s) => specialSources.test(s.name)).length) : 0;
  }
  const active = state.companions.filter((c) => !c.key.startsWith("companion:"));
  const issue = (key, message) => warnings.push({ code: "COMPANION_CONFIGURATION", level: "warn", ref: key, message });
  for (const c of state.companions.filter((choice) => choice.key.startsWith("companion:"))) {
    if (c.kind === "other" || requirements.get(c.kind)?.key !== c.key) {
      issue(c.key, tr(
        "A origem deste companheiro foi removida. A configura\xE7\xE3o est\xE1 guardada e seus efeitos est\xE3o suspensos.",
        "This companion\u2019s source was removed. Its configuration is saved and its effects are suspended."
      ));
    }
  }
  for (const r of requirements.values()) {
    const bound = state.companions.find((c2) => c2.key === r.key && c2.kind === r.kind);
    const old = active.find((c2) => c2.kind === r.kind);
    const c = bound ?? old;
    if (old && !bound) active.splice(active.indexOf(old), 1);
    const level = Math.min(...r.origins.map((o) => o.level));
    const need = (label2, missing = 1) => {
      if (!r.optional) pending.push({ key: r.key, label: label2, level, missing });
    };
    if (!c || r.kind === "animal" && !c.type) {
      need(companionLabels[r.kind]);
      continue;
    }
    const selected = Object.entries(c.choices).filter(([, value]) => "id" in value);
    const take = (type, limit) => [...new Map(selected.filter(([, v]) => "id" in v && rules.get(v.id)?.type === type).map((pair) => ["id" in pair[1] ? pair[1].id : "", pair])).values()].slice(0, limit);
    let choices = c.choices;
    if (r.kind === "familiar" && !c.type) {
      const wanted = r.abilities - (r.granted?.count ?? 0);
      const abilities = take("familiar-ability", wanted);
      if (abilities.length < wanted) need(tr("Habilidades do familiar", "Familiar abilities"), wanted - abilities.length);
      choices = Object.fromEntries(abilities);
    } else if (r.kind === "animal") {
      const advanceChoices = take("animal-companion-advanced", selected.length);
      const named = (pattern) => advanceChoices.find(([, value]) => "id" in value && pattern.test(rules.get(value.id)?.name ?? ""));
      const incredible = r.incredible ? named(/^(nimble|savage)/i) : void 0;
      const specializations = take("animal-companion-specialization", incredible ? r.specializations : 0);
      const missing = Number(r.incredible && !incredible) + r.specializations - specializations.length;
      if (missing > 0) need(tr("Avan\xE7os do companheiro animal", "Animal companion advancements"), missing);
      choices = {
        ...Object.fromEntries([...incredible ? [incredible] : [], ...specializations]),
        ...r.mature ? { mature: { value: "true" } } : {},
        ...c.choices.barding && "value" in c.choices.barding ? { barding: c.choices.barding } : {}
      };
    }
    if (selected.some(([key, v]) => !(key in choices) && !("id" in v && r.mature && /^mature/i.test(rules.get(v.id)?.name ?? "")))) issue(r.key, tr(
      "Escolhas excedentes ou sem concess\xE3o ficam guardadas para revis\xE3o.",
      "Choices over the limit or without a grant stay saved for review."
    ));
    active.push({ ...c, type: r.type ?? c.type, choices });
  }
  for (const c of active) {
    if ((c.kind === "animal" || c.kind === "familiar") && !c.key.startsWith("companion:") && !requirements.has(c.kind)) {
      warnings.push({ code: "COMPANION_NO_SOURCE", level: "info", ref: c.key, message: tr(
        `${c.name}: nenhuma classe, talento ou arqu\xE9tipo concede este companheiro. Confirme com o mestre.`,
        `${c.name}: no class, feat, or archetype grants this companion. Confirm with your GM.`
      ) });
    }
  }
  return { companions: active, companionRequirements: [...requirements.values()] };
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
function localizeCompanion(result) {
  const block = result.block;
  if (block) {
    const texts = [...block.features, ...block.strikes.map((s) => s.name), ...block.senses ?? []];
    block.pt = Object.fromEntries(texts.filter((s) => portuguese.has(s)).map((s) => [s, portuguese.get(s)]));
  }
  const label2 = (s) => tr(portuguese.get(s) ?? s, s);
  for (const option of result.options) {
    if (option.key === "invest-weapon") continue;
    option.label = label2(option.label);
    option.values = option.values.map((v) => ({ ...v, label: label2(v.label) }));
  }
  result.notes = result.notes?.map(label2);
}

// src/modules/character-builder/engine/construct.ts
function constructStage(sources) {
  const has = (pattern) => sources.some((name) => pattern.test(name));
  if (!has(/^advanced (construct )?companion$/i)) return "prototype";
  if (!has(/^incredible (construct )?companion$/i)) return "advanced";
  return has(/^paragon (construct )?companion$/i) ? "paragon" : "incredible";
}
var entry = (value, label2) => ({ value, label: label2 });
var mods = {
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
  const pick = (key, label2, values) => {
    options.push({ key, label: label2, values, required: true });
    return values.find(({ value }) => value === read(key))?.value;
  };
  const advanced = stage !== "prototype";
  const incredible = stage === "incredible" || stage === "paragon";
  const paragon = stage === "paragon";
  for (const tier of ["initial", "breakthrough", "manifold", "revolutionary"]) {
    if (!modificationTiers.includes(tier)) continue;
    const available = (mod) => {
      if (mod === "marvelous") return selected.has("wonder");
      if (mod === "turret") return selected.has("launcher");
      if (mod === "miracle") return selected.has("marvelous");
      return true;
    };
    const offered = [
      ...mods.initial,
      ...tier === "initial" || tier === "manifold" ? [] : mods.breakthrough,
      ...tier === "revolutionary" ? mods.revolutionary : []
    ];
    const values = offered.filter(({ value: value2 }) => available(value2) && !selected.has(value2));
    const key = "construct-" + tier;
    const saved = read(key);
    if (saved && !available(saved)) notes.push(canonicalCompanionText(
      "Uma modifica\xE7\xE3o guardada tem um pr\xE9-requisito pendente.",
      "A saved modification has an unmet prerequisite."
    ));
    const value = pick(key, modLabels[tier], values);
    if (value) {
      selected.add(value);
      features.push(values.find((mod) => mod.value === value).label);
    }
  }
  const has = (value) => selected.has(value);
  const sizes = [entry("small", canonicalCompanionText("Pequeno", "Small")), entry("medium", canonicalCompanionText("M\xE9dio", "Medium"))];
  if (advanced) sizes.push(entry("large", canonicalCompanionText("Grande", "Large")));
  const size = has("increased-size") ? "large" : pick("construct-size", canonicalCompanionText("Tamanho", "Size"), sizes);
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
  const boost = offensiveBoost && pick("construct-offensive-boost", canonicalCompanionText("Impulso ofensivo", "Offensive Boost"), boostTypes);
  const agile = pick("construct-agile-damage", canonicalCompanionText("Dano do golpe \xE1gil", "Agile Strike damage"), damage.slice(1));
  const ranged = has("launcher") ? pick("construct-launcher-damage", canonicalCompanionText("Dano do lan\xE7ador", "Launcher damage"), damage.slice(0, 2)) : void 0;
  const increase = Number(advanced) + 2 * Number(incredible) + Number(paragon);
  const str = 3 + increase;
  const dex = 3 + increase;
  const con = 2 + increase;
  const wis = 1 + increase;
  const int2 = has("miracle") ? -2 : -4;
  const rank = (degree) => level + degree * 2;
  const defense = rank(paragon ? 2 : 1);
  const saves = rank(paragon ? 3 : advanced ? 2 : 1);
  const physicalSkill = rank(paragon ? 3 : incredible ? 2 : 1);
  const skills = { Acrobatics: physicalSkill + dex, Athletics: physicalSkill + str };
  if (advanced || has("wonder")) {
    const degree = 1 + Number(advanced && has("wonder")) + Number(has("marvelous")) + Number(has("marvelous") && modificationTiers.includes("revolutionary"));
    skills.Intimidation = rank(degree);
    skills.Stealth = rank(degree) + dex;
    skills.Survival = rank(degree) + wis;
  }
  if (has("miracle")) {
    const label2 = canonicalCompanionText("Per\xEDcia lend\xE1ria", "Legendary skill");
    const first = pick("construct-miracle-skill-1", label2, mentalSkills);
    const second = pick("construct-miracle-skill-2", label2, mentalSkills.filter(({ value }) => value !== first));
    for (const skill of [first, second]) {
      if (skill) skills[skill] = rank(4) + (["Deception", "Diplomacy", "Intimidation", "Performance"].includes(skill) ? 0 : int2);
    }
    features.push(canonicalCompanionText(
      "Pode usar a\xE7\xF5es que exigem maior Intelig\xEAncia e aprende um idioma conhecido pelo inventor.",
      "Can use actions that require greater Intelligence and learns a language known by the inventor."
    ));
  }
  const speeds = { land: has("mobility") ? 40 : 25 };
  if (has("amphibious")) speeds.swim = 25;
  if (has("climbing")) speeds.climb = Math.floor(speeds.land / 2);
  if (has("flight")) speeds.fly = 25;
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
  if (has("launcher")) {
    strikes.push(strike(strikeTypes[2].label, 4, Math.floor(str / 2), dex, ranged, ["propulsive", "range increment 30 feet"]));
    if (has("turret")) strikes.push(strike(
      canonicalCompanionText("Lan\xE7ador em modo torre", "Launcher in turret form"),
      6,
      Math.floor(str / 2),
      dex,
      ranged,
      ["propulsive", "range increment 60 feet"]
    ));
  }
  if (has("weaponry")) {
    const target = pick(
      "construct-weaponry-target",
      canonicalCompanionText("Golpe a modificar", "Strike to modify"),
      has("launcher") ? strikeTypes : strikeTypes.slice(0, 2)
    );
    const modification = target && pick(
      "construct-weaponry-mod",
      canonicalCompanionText("Modifica\xE7\xE3o de arma", "Weapon modification"),
      weaponMods.filter(({ value }) => target === "launcher" ? ["blunt", "modular"].includes(value) : value !== "blunt")
    );
    const versatile = (value, primary) => {
      const alternate = value === primary ? pick(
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
      for (const line of strikes.slice(2)) line.traits.push(...applied);
    }
  }
  if (has("antimagic")) features.push(canonicalCompanionText(
    "+2 de circunst\xE2ncia na CA e nas salvaguardas contra magias.",
    "+2 circumstance bonus to AC and saves against spells."
  ));
  if (has("dexterity")) features.push(canonicalCompanionText(
    "Pode realizar a\xE7\xF5es de manipula\xE7\xE3o com at\xE9 dois membros.",
    "Can use up to two limbs to perform manipulate actions."
  ));
  const senses = [
    canonicalCompanionText("Vis\xE3o precisa", "Precise vision"),
    canonicalCompanionText("Audi\xE7\xE3o imprecisa", "Imprecise hearing"),
    canonicalCompanionText("Tato vago", "Vague touch")
  ];
  if (has("sensory")) senses.push(
    canonicalCompanionText("Vis\xE3o na penumbra", "Low-light vision"),
    canonicalCompanionText("Vis\xE3o no escuro", "Darkvision"),
    canonicalCompanionText("Percep\xE7\xE3o s\xEDsmica imprecisa a 30 p\xE9s", "Imprecise tremorsense 30 feet")
  );
  if (modificationTiers.includes("initial")) features.push(canonicalCompanionText(
    "Ao Comandar o Construto, pode gastar duas a\xE7\xF5es para conceder tr\xEAs. A inova\xE7\xE3o compartilha os efeitos de Sobrecarga.",
    "When you Command a Construct, you can spend two actions to grant three. The innovation shares your Overdrive effects."
  ));
  if (has("resistant")) features.push(canonicalCompanionText("Resist\xEAncia 5 a todo dano, exceto adamante.", "Resistance 5 to all damage except adamantine."));
  if (has("runic")) notes.push(canonicalCompanionText(
    "Pedra-chave r\xFAnica: aplique os efeitos da runa de propriedade na mesa.",
    "Runic Keystone: apply the property rune effects at the table."
  ));
  if (has("turret")) features.push(canonicalCompanionText(
    "Transformar em torre, ou voltar, custa uma a\xE7\xE3o de manipula\xE7\xE3o. Em modo torre, fica imobilizado.",
    "Transforming into or out of turret form costs one manipulate action. In turret form it is immobilized."
  ));
  if (has("wall")) features.push(canonicalCompanionText(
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
      hp: 10 + level * (6 + con + Number(has("durable"))),
      perception: saves + wis,
      fortitude: saves + con,
      reflex: saves + dex,
      will: saves + wis,
      size,
      senses,
      strikes,
      skills,
      speeds,
      abilities: { str, dex, con, int: int2, wis, cha: 0 },
      features
    },
    options,
    ...notes.length ? { notes } : {}
  };
}

// src/modules/character-builder/engine/eidolonData.ts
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

// src/modules/character-builder/engine/classArchetypes.ts
var CLASS_ARCHETYPE = "class-archetype";
var BLOODRAGER = "archetype:archetype-283";
var WAR_MAGE = "archetype:archetype-331";
var PALATINE_DETECTIVE = "archetype:archetype-306";
var RUNELORD = "archetype:archetype-303";
var ADVANCED_SCHOOL_SPELL = "feat:feat-5036";
var QUICK_IDENTIFICATION = "feat:feat-5195";
var CLASS_ARCHETYPES = {
  // War of Immortals pg. 60 (Archetypes.aspx?ID=283).
  [BLOODRAGER]: { className: "Barbarian", dedication: "feat:feat-7239", subclass: "instinct:instinct-14" },
  // Battlecry! pg. 68 (Archetypes.aspx?ID=331).
  [WAR_MAGE]: { className: "Wizard", dedication: "feat:feat-7976", subclass: "arcane-school:arcane-school-22" },
  // Divine Mysteries pg. 288 (Archetypes.aspx?ID=306): a metodologia Esoterica no lugar das outras.
  [PALATINE_DETECTIVE]: { className: "Investigator", dedication: "feat:feat-7557", subclass: "methodology:methodology-9" },
  // Rival Academies pg. 114 (Archetypes.aspx?ID=303): a School of Thassilonian Rune Magic como escola arcana.
  [RUNELORD]: { className: "Wizard", dedication: "feat:feat-7482", subclass: "arcane-school:arcane-school-25" }
};
var archetypeOfSubclass = (id2) => id2 ? Object.entries(CLASS_ARCHETYPES).find(([, a]) => a.subclass === id2)?.[0] : void 0;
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
  { feature: "class-feature:class-feature-1016", name: "Stylish Tricks", slug: "stylish", levels: [3, 7, 15], options: ["skill:acrobatics"], subclassSkill: true }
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
function loreName(ref, names2 = {}) {
  const key = ref.replace(/^lore:/, "");
  return names2[key] ?? key.split("-").map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(" ");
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
      const label2 = warfareLore ? "War Mage Dedication" : "Bloodrager Dedication";
      if (get(ref) === 0) train(ref, label2, true);
      else {
        const key = "skills-dedication-2";
        const chosen = choiceSkills(state, key);
        const valid = chosen.filter((s) => (!warfareLore || s.startsWith("lore:")) && get(s) === 0);
        slots.push({ key, label: label2, level: 2, count: 1, kind: "train", options: [], loreOnly: warfareLore, chosen });
        if (valid[0]) train(valid[0], label2, false);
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
  const resolvedFeatTrained = featTrained.flatMap((t) => {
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
      if (get(t.ref) === 0) set(t.ref, 1);
      else if (t.expertIfTrained && get(t.ref) === 1) set(t.ref, 2);
      else if (t.swapKey) {
        const blocked = trainedNow();
        const chosen = choiceSkills(state, t.swapKey).slice(0, 1);
        slots.push({ key: t.swapKey, label: tr(`${t.source}: per\xEDcia \xE0 escolha (j\xE1 treinado em ${t.ref.replace(/^\w+:/, "")})`, `${t.source}: skill of your choice (already trained in ${t.ref.replace(/^\w+:/, "")})`), level: t.level, count: 1, options: [], kind: "train", chosen, blocked });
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
  increases.sort((a, b) => a.level - b.level);
  for (const { level, key, label: label2, options, loreOnly, auto } of increases) {
    if (level > state.level) break;
    featTrainUpTo(level);
    intTrainUpTo(level);
    if (auto) {
      const cap = SKILL_INCREASE_CAP.find((c) => level >= c.level)?.rank ?? 2;
      if (get(options[0]) >= cap) {
        warnings.push({ code: "SKILL_RANK_CAP", level: "warn", ref: `skill-increase-${level}`, message: tr(`${label2}: o aumento autom\xE1tico do n\xEDvel ${level} se perdeu, porque o Lore j\xE1 est\xE1 no teto do n\xEDvel. Use o aumento da classe em outra per\xEDcia.`, `${label2}: the automatic increase at level ${level} was lost because the Lore is already at the level's cap. Use the class increase on another skill.`) });
      } else set(options[0], get(options[0]) + 1);
      continue;
    }
    const chosen = choiceSkills(state, key).slice(0, 1);
    slots.push({ key, label: label2, level, count: 1, options, kind: "increase", chosen, ...loreOnly ? { loreOnly } : {} });
    for (const ref of chosen) {
      if ((options.length || loreOnly) && !options.includes(ref)) {
        warnings.push({ code: "SKILL_NOT_ALLOWED", level: "warn", ref: key, message: tr(`${label2}: per\xEDcia fora das op\xE7\xF5es.`, `${label2}: skill outside the options.`) });
      }
      const cap = SKILL_INCREASE_CAP.find((c) => level >= c.level)?.rank ?? 2;
      const next = Math.min(4, get(ref) + 1);
      if (next > cap) {
        warnings.push({ code: "SKILL_RANK_CAP", level: "warn", ref: key, message: tr(`N\xEDvel ${level}: ${next === 3 ? "mestre s\xF3 a partir do 7" : "lend\xE1rio s\xF3 a partir do 15"} (Player Core pg. 92).`, `Level ${level}: ${next === 3 ? "master only from 7th" : "legendary only from 15th"} (Player Core pg. 92).`) });
      }
      set(ref, next);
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
  wave: "medicine"
};
var subclassSkill = (entry2) => entry2?.type === "druidic-order" ? ORDER_SKILLS[entry2.name.toLowerCase()] : void 0;
var FEAT_LORES = { "additional lore": { increases: [3, 7, 15] } };
var featLoreGrant = (feat) => FEAT_LORES[feat.name.toLowerCase()];
var backgroundLoreGrant = (background) => background ? BACKGROUND_LORES[background.name.toLowerCase()] : void 0;
function backgroundSkillOptions(background) {
  const rules = background?.rules ?? [];
  const set = rules.find((r) => r.key === "ChoiceSet" && r.flag === "skill" && Array.isArray(r.choices));
  const trains = rules.some((r) => r.key === "ActiveEffectLike" && r.mode === "upgrade" && r.value === 1 && r.path === "system.skills.{item|flags.system.rulesSelections.skill}.rank");
  if (!set || !trains) return void 0;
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
  const id2 = Number(type?.match(/^(?:eidolon:)?(?:eidolon-)?(\d+)$/)?.[1]);
  const byName = Object.entries(EIDOLONS).find(([, profile2]) => profile2[1].toLowerCase() === (typeName ?? type ?? "").toLowerCase().replace(/ eidolon$/, ""));
  const modernId = id2 >= 1 && id2 <= 11 ? id2 + (id2 <= 8 ? 14 : 15) : id2 || Number(byName?.[0]);
  const profile = EIDOLONS[modernId];
  return profile && { id: modernId, profile, legacy: id2 >= 1 && id2 <= 11 };
}
function valueOf(choices, key) {
  const choice = choices[key];
  return choice && "value" in choice ? choice.value : void 0;
}
function eidolonGrantedSkills(type, choices, typeName) {
  const entry2 = resolve(type, typeName);
  if (!entry2) return [];
  const tradition = entry2.legacy ? "arcane" : valueOf(choices, "tradition") ?? "";
  return entry2.id === 21 && traditions[tradition] ? [...entry2.profile[3], traditions[tradition]] : entry2.profile[3];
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
  const { id: id2, profile, legacy } = entry2;
  const [, , baseAttributes, , sense, smallAllowed, abilities, legacyForms] = profile;
  const selected = (key, label2, values, labels = values, defaultValue) => {
    options.push({ key, label: label2, values: values.map((value, index) => ({ value, label: labels[index] })), required: defaultValue === void 0, defaultValue });
    const current = valueOf(choices, key);
    return current && values.includes(current) ? current : defaultValue;
  };
  const form = legacy && legacyForms ? selected("form", canonicalCompanionText("Forma", "Form"), legacyForms.map(([name]) => name)) : selected("form", canonicalCompanionText("Atributo-chave", "Key attribute"), ["str", "dex"], attributeLabels);
  const initial = legacy && legacyForms ? legacyForms.find(([name]) => name === form)?.slice(1) : form && [form === "str" ? 4 : 2, form === "dex" ? 4 : 2, ...baseAttributes];
  const size = smallAllowed ? selected("size", canonicalCompanionText("Tamanho", "Size"), ["medium", "small"], [canonicalCompanionText("M\xE9dio", "Medium"), canonicalCompanionText("Pequeno", "Small")], "medium") : "medium";
  if (id2 === 21 && !legacy) {
    selected("tradition", canonicalCompanionText("Tradi\xE7\xE3o do drag\xE3o", "Dragon tradition"), Object.keys(traditions), [
      canonicalCompanionText("Arcana", "Arcane"),
      canonicalCompanionText("Divina", "Divine"),
      canonicalCompanionText("Oculta", "Occult"),
      canonicalCompanionText("Primal", "Primal")
    ]);
  }
  const element = id2 === 12 ? selected("element", canonicalCompanionText("N\xFAcleo elemental", "Elemental Core"), ["air", "earth", "fire", "metal", "water", "wood"], [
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
  const activeFeats = new Set((input.feats ?? []).map((feat) => feat.toLowerCase()));
  const has = (name) => activeFeats.has(name.toLowerCase());
  const hasInitial = !archetype || has("Initial Eidolon Ability");
  const advancedAttack = has("Advanced Weaponry") ? selected(
    "advanced-weaponry-attack",
    canonicalCompanionText("Golpe de Armamento Avan\xE7ado", "Advanced Weaponry Strike"),
    attackKeys,
    strikeNames
  ) : void 0;
  const advancedTrait = has("Advanced Weaponry") ? selected(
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
  const energyAttack = has("Energy Heart") ? selected(
    "energy-heart-attack",
    canonicalCompanionText("Golpe de Cora\xE7\xE3o de Energia", "Energy Heart Strike"),
    attackKeys,
    strikeNames
  ) : void 0;
  const energy = has("Energy Heart") ? selected(
    "energy-heart-type",
    canonicalCompanionText("Energia de Cora\xE7\xE3o de Energia", "Energy Heart damage"),
    energyTypes,
    energyLabels
  ) : void 0;
  const dualEnergy = has("Dual Energy Heart") && energy ? selected(
    "dual-energy-heart-type",
    canonicalCompanionText("Segunda energia de Cora\xE7\xE3o de Energia Duplo", "Dual Energy Heart\u2019s second damage type"),
    energyTypes.filter((type) => type !== energy),
    energyLabels.filter((_, index) => energyTypes[index] !== energy)
  ) : void 0;
  const rangedDamage = has("Ranged Combatant") ? selected(
    "ranged-damage",
    canonicalCompanionText("Dano do golpe \xE0 dist\xE2ncia", "Ranged Strike damage"),
    [...physicalDamage, ...energyTypes, "spirit", "vitality", "void"],
    [...damageLabels, ...energyLabels, canonicalCompanionText("Esp\xEDrito", "Spirit"), canonicalCompanionText("Vitalidade", "Vitality"), canonicalCompanionText("V\xE1cuo", "Void")]
  ) : void 0;
  const dualStudy = has("Dual Studies") ? selected(
    "dual-studies-skill",
    canonicalCompanionText("Per\xEDcia do eidolon em Estudos Duplos", "Eidolon skill from Dual Studies"),
    [...SKILL_KEYS],
    SKILL_KEYS.map((skill) => SKILL_LABEL[skill])
  ) : void 0;
  const hasVersatile = hasInitial && (element === "metal" || id2 === 19 && !legacy);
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
    return choice && "boosts" in choice ? [...new Set(choice.boosts)].filter((attr2) => ATTRIBUTES2.includes(attr2)).slice(0, 4) : [];
  });
  const transcendence = level >= 17 && !archetype ? selected(
    "transcendence",
    canonicalCompanionText("Atributo da transcend\xEAncia", "Transcendence attribute"),
    [...ATTRIBUTES2],
    attributeLabels
  ) : void 0;
  if (!initial) return { options, notes };
  const attributes = Object.fromEntries(ATTRIBUTES2.map((attr2, index) => [attr2, initial[index]]));
  const strengthForm = attributes.str === 4;
  if (archetype && level < 5) attributes[strengthForm ? "str" : "dex"]--;
  const partial = /* @__PURE__ */ new Set();
  for (const [index, milestone] of boosts.entries()) {
    if (index === 3 && transcendence) attributes[transcendence]++;
    for (const attr2 of milestone) {
      if (attributes[attr2] < 4 || partial.delete(attr2)) attributes[attr2]++;
      else partial.add(attr2);
    }
  }
  if (transcendence && level < 20) attributes[transcendence]++;
  const proficiency = (rank) => 2 * rank + (rank && !input.proficiencyWithoutLevel ? level : 0);
  const expertCombat = has("Expert Combat Eidolon");
  const attackRank = archetype ? expertCombat ? 2 : 1 : level >= 13 ? 3 : level >= 5 ? 2 : 1;
  const defenseRank = archetype ? expertCombat && archetype.unarmored >= 2 ? 2 : 1 : level >= 19 ? 3 : level >= 11 ? 2 : 1;
  const specialization = archetype ? expertCombat && archetype.weaponSpecialization ? attackRank : 0 : level >= 15 ? 2 * attackRank : level >= 7 ? attackRank : 0;
  const dexCap = strengthForm ? 3 : 4;
  const inherentAc = strengthForm ? 2 : 1;
  const ac = 10 + proficiency(defenseRank) + Math.min(dexCap, attributes.dex) + inherentAc + (input.defensePotency ?? 0);
  const saving = (rank, attr2) => proficiency(rank) + attributes[attr2] + (input.resilient ?? 0);
  const features = [
    ...hasInitial ? [abilities[0]] : [],
    ...!archetype && level >= 7 ? [abilities[1]] : [],
    ...!archetype && level >= 17 ? [abilities[2]] : [],
    ...input.feats ?? []
  ];
  const speeds = { land: id2 === 23 ? 20 : element === "water" && hasInitial && !has("Amphibious Form") ? 15 : 25 };
  if (has("Alacritous Action")) speeds.land += 10;
  const amphibious = element === "water" && hasInitial || has("Amphibious Form");
  if (amphibious) speeds.swim = Math.min(speeds.land, 25);
  if (element === "water" && hasInitial) speeds.swim = 25;
  if (has("Burrowing Form")) speeds.burrow = 15;
  if (has("Airborne Form")) speeds.fly = speeds.land;
  if (has("Glider Form") && !has("Airborne Form")) {
    features.push(canonicalCompanionText("Planar: at\xE9 25 p\xE9s \xE0 frente e 5 p\xE9s de descida por a\xE7\xE3o.", "Glide: up to 25 feet forward and 5 feet down per action."));
  }
  if (has("Climbing Form")) notes.push(canonicalCompanionText(
    "Confira a velocidade de escalada concedida pela regra, que precisa de revis\xE3o no bloco.",
    "Check the climbing Speed granted by the rule, which needs review in the block."
  ));
  if (has("Skilled Partner") || has("Magical Understudy") || has("Magical Adept") || has("Magical Master")) {
    notes.push(canonicalCompanionText(
      "As escolhas de talentos de per\xEDcia e magias do eidolon s\xE3o consultadas nas evolu\xE7\xF5es correspondentes.",
      "Use the relevant evolutions to look up the eidolon\u2019s skill feat and spell choices."
    ));
  }
  if (id2 === 13 && hasInitial) features.push(canonicalCompanionText(
    "Forma dispersa: aumenta um tamanho e perde os Golpes.",
    "Dispersed form: increases one size category and loses Strikes."
  ));
  if (hasInitial && !legacy && id2 === 15) features.push(canonicalCompanionText(
    "Golpes: +1 de esp\xEDrito contra alvos profanos ou com fraqueza a sagrado.",
    "Strikes: +1 spirit against unholy targets or creatures with weakness to holy."
  ));
  if (hasInitial && !legacy && id2 === 19) features.push(canonicalCompanionText(
    "Golpes: +1 de esp\xEDrito contra alvos sagrados ou com fraqueza a profano.",
    "Strikes: +1 spirit against holy targets or creatures with weakness to unholy."
  ));
  if (hasInitial && id2 === 25) features.push(canonicalCompanionText(
    "Golpes: toque fantasma, +1 de v\xE1cuo contra vivos e +1 de vitalidade contra mortos-vivos.",
    "Strikes: ghost touch, +1 void against living creatures, and +1 vitality against undead."
  ));
  const initialStrikeTraits = [
    ...element && hasInitial ? [element] : [],
    ...hasInitial && !legacy && id2 === 15 ? ["holy"] : [],
    ...hasInitial && !legacy && id2 === 19 ? ["unholy"] : []
  ];
  const senses = [sense];
  if (has("Vibration Sense")) {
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
    if ((id2 === 23 || id2 === 24) && !archetype && level >= 7) traits.add("reach");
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
    perception: proficiency(archetype?.perception ?? (level >= 3 ? 2 : 1)) + attributes.wis + (input.perceptionItemBonus ?? 0) + (has("Ever-Vigilant Senses") ? 2 : 0),
    fortitude: saving(archetype?.fortitude ?? (level >= 11 ? 3 : 2), "con"),
    reflex: saving(archetype?.reflex ?? (level >= 9 ? 2 : 1), "dex"),
    will: saving(archetype?.will ?? (level >= 15 ? 3 : 2), "wis"),
    strikes,
    skills,
    speeds,
    abilities: attributes,
    features,
    senses,
    size: has("Towering Size") ? "huge" : has("Hulking Size") ? "large" : size
  } };
}

// src/modules/character-builder/engine/abp.ts
var step = (level, levels) => levels.filter((l) => level >= l).length;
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
    attack: step(level, [2, 10, 16]),
    dice: 1 + step(level, [4, 12, 19]),
    defense: step(level, [5, 11, 18]),
    perception: step(level, [7, 13, 19]),
    save: step(level, [8, 14, 20]),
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

// src/modules/character-builder/engine/slots.ts
var FEATURE_SLOTS = [
  { name: /^combat flexibility$/i, kind: "class", maxLevel: 8, key: "flexibility" },
  { name: /^improved flexibility$/i, kind: "class", maxLevel: 14, key: "flexibility" }
];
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
function featSlots(cls, flags) {
  const slots = [];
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
    if (spec) slots.push({ key: `${spec.key}-feat-${feature.level}`, kind: spec.kind, level: feature.level, maxLevel: spec.maxLevel, label: feature.name });
  }
  if (flags.freeArchetype) add("archetype", EVEN);
  if (flags.mythic) add("mythic", EVEN);
  if (flags.ancestralParagon) add("paragon", [1, ...ODD.filter((l) => l > 1 && !ancestryLevels.includes(l))]);
  const order = ["ancestry", "paragon", "class", "archetype", "skill", "general", "mythic"];
  return slots.sort((a, b) => a.level - b.level || order.indexOf(a.kind) - order.indexOf(b.kind));
}
function fitsSlot(feat, kind, ctx) {
  const traits = new Set((feat.traits ?? []).map((t) => t.toLowerCase()));
  switch (kind) {
    case "class":
      return !!ctx.className && traits.has(ctx.className.toLowerCase()) || traits.has("archetype");
    case "archetype":
      return traits.has("archetype") || !!feat.feat?.archetype?.length;
    case "ancestry":
    case "paragon":
      return ctx.ancestryTraits.some((t) => traits.has(t.toLowerCase()));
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
  const bonuses = abp && order && "skills" in order ? abpSkillBonus(order.skills, abp.skillSlots) : {};
  for (const adjustment of state.manual.adjustments ?? []) {
    const { kind, target, value } = adjustment.effect;
    if (kind === "itemBonus" && target && typeof value === "number") {
      const key = target.toLowerCase().replace(/^skill:/, "");
      bonuses[key] = Math.max(bonuses[key] ?? 0, value);
    }
  }
  const result = compileEidolon({
    type: choice.type,
    typeName: ctx.rules.get(choice.type)?.name,
    level: state.level,
    choices: choice.choices,
    skills,
    feats,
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
    result.block.propertyRunes = source.inv.runes.property.map((id2) => ctx.rules.get(id2)?.name ?? id2);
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
      const feats = taken.filter((f) => f.entry.traits?.some((trait) => trait.toLowerCase() === "evolution")).map((f) => f.entry.name);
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
    const listed = ancestry.ancestry?.boosts ?? [];
    const alternate = state.origin.alternateBoosts === true;
    const fixed = alternate ? [] : listed.filter((b) => b !== "free");
    const free = alternate ? 2 : listed.filter((b) => b === "free").length;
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
  for (const [lvl, list2] of Object.entries(state.manual.extraBoosts ?? {})) {
    if (Number(lvl) > state.level) continue;
    for (const a of new Set(list2)) boost(a);
    warnings.push({ code: "MANUAL_BOOST", level: "info", ref: "manual", message: tr(`Boosts extras \xE0 m\xE3o no n\xEDvel ${lvl}: ${list2.map(attributeLabel).join(", ")}.`, `Extra boosts by hand at level ${lvl}: ${list2.map(attributeLabel).join(", ")}.`) });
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

// src/modules/character-builder/engine/ancestryAccess.ts
var VERSATILE_PARENT = { aiuvarin: "Elf", dromaar: "Orc", "half-elf": "Elf", "half-orc": "Orc" };
var versatileParent = (heritage) => heritage ? VERSATILE_PARENT[heritage.toLowerCase()] : void 0;
function adoptedAncestries(state, ancestry) {
  return Object.entries(state.choices).flatMap(([key, v]) => /\/choice:ancestry$/.test(key) && v && "id" in v ? [ancestry(v.id)?.name] : []).filter((n) => !!n);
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
  "witch's armaments"
]);

// src/modules/character-builder/engine/prereqs.ts
var SUBCLASS_WORDS = /^(.+?) (instinct|order|muse|mystery|patron|racket|bloodline|doctrine|style|way|methodology|school|cause|innovation|implement|research field|hunter['’]s edge|edge|conscious mind|subconscious mind|ikon|lesson|practice|hybrid study)$/;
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
  if (/^unarmed attacks?$/.test(target)) return "unarmed";
  if (/^unarmored defense$/.test(target)) return "unarmored";
  return void 0;
}
function combine(text2, parts) {
  const failed = parts.find((p) => p.result === "fail");
  if (failed) return { text: text2, result: "fail", reason: failed.reason ?? failed.text };
  return { text: text2, result: parts.every((p) => p.result === "ok") ? "ok" : "unknown" };
}
function splitParts(text2) {
  return text2.split(";").flatMap((group) => {
    const items = group.split(/,(?![^()]*\))/).map((p) => p.trim()).filter(Boolean);
    return items.length > 1 && /^or\b/i.test(items[items.length - 1]) ? [items.join(", ")] : items;
  });
}
function evalOne(raw, ctx) {
  const text2 = raw.trim();
  const lower2 = text2.toLowerCase().replace(/\.$/, "");
  if (/^(harmful font or healing font|healing font or harmful font)$/.test(lower2) && ctx.has.has("divine font")) return { text: text2, result: "ok" };
  if (/\bor\b/.test(lower2) && !/^(trained|expert|master|legendary) in \w+ or \w+$/.test(lower2)) {
    const alts = lower2.split(/\s*,\s*(?:or\b\s*)?|\s+\bor\b\s*/).map((a) => a.trim()).filter(Boolean);
    let prefix = "";
    const results = alts.map((a) => {
      const m = /^((?:trained|expert|master|legendary) in )/.exec(a);
      if (m) prefix = m[1];
      return evalOne(!m && prefix && !/\bin\b/.test(a) ? prefix + a : a, ctx).result;
    });
    const result = results.includes("ok") ? "ok" : results.every((r) => r === "fail") ? "fail" : "unknown";
    return { text: text2, result, ...result === "fail" ? { reason: tr(`nenhuma das op\xE7\xF5es: ${text2}`, `none of: ${text2}`) } : {} };
  }
  const both = lower2.split(/\s+and\s+(?=(?:trained|expert|master|legendary) in )/);
  if (both.length > 1) return combine(text2, both.map((b) => evalOne(b, ctx)));
  const rank = /^(trained|expert|master|legendary) in (?:the )?(.+)$/.exec(lower2);
  if (rank && / and /.test(rank[2]) && !/ or /.test(rank[2])) return combine(text2, rank[2].split(/\s+and\s+/).map((t) => evalOne(`${rank[1]} in ${t}`, ctx)));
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
      else if (t === "at least one skill") have = Math.max(...SKILL_KEYS.map((s) => ctx.skillRank(s)));
      else if (ctx.proficiency && proficiencyKey(t)) have = ctx.proficiency[proficiencyKey(t)] ?? 0;
      if (have === null) continue;
      anyKnown = true;
      if (have >= need) return { text: text2, result: "ok" };
    }
    if (!anyKnown) return { text: text2, result: "unknown" };
    const named = targets.map(targetLabel).join(tr(" ou ", " or "));
    return { text: text2, result: "fail", reason: tr(`precisa ser ${RANK_PT[rank[1]]} em ${named}`, `needs ${RANK_PT[rank[1]]} in ${named}`) };
  }
  const attr2 = /^(strength|dexterity|constitution|intelligence|wisdom|charisma) (?:\+?(\d)|(\d{2}))$/.exec(lower2);
  if (attr2) {
    const have = ctx.attribute[ATTR[attr2[1]]];
    const need = attr2[2] !== void 0 ? Number(attr2[2]) : Math.floor((Number(attr2[3]) - 10) / 2);
    return have >= need ? { text: text2, result: "ok" } : { text: text2, result: "fail", reason: tr(`${text2} (tem ${have >= 0 ? "+" : ""}${have})`, `${text2} (has ${have >= 0 ? "+" : ""}${have})`) };
  }
  if (/^(the )?ability to cast spells$/.test(lower2) && ctx.casting?.any) return { text: text2, result: "ok" };
  if (/^(the )?ability to cast spells from spell slots$/.test(lower2) && ctx.casting?.slots) return { text: text2, result: "ok" };
  if (/^you have a spellcasting class feature$/.test(lower2) && ctx.casting?.classFeature) return { text: text2, result: "ok" };
  if (/^(the )?ability to cast focus spells$/.test(lower2) && ctx.focusPool) return { text: text2, result: "ok" };
  const heritage = /^(.+?) (heritage|ancestry)$/.exec(lower2);
  if (heritage) {
    const name = heritage[1];
    const mine = [ctx.heritageName, ctx.ancestryName].filter(Boolean).map((n) => n.toLowerCase());
    return mine.includes(name) ? { text: text2, result: "ok" } : { text: text2, result: "fail", reason: tr(`precisa de ${text2}`, `needs ${text2}`) };
  }
  if (ctx.ancestryName && lower2 === ctx.ancestryName.toLowerCase()) return { text: text2, result: "ok" };
  if (/^(you )?(follow|worship) a deity$/.test(lower2)) return ctx.deity ? { text: text2, result: "ok" } : { text: text2, result: "fail", reason: tr("precisa de uma divindade", "needs a deity") };
  if (ctx.has.has(lower2)) return { text: text2, result: "ok" };
  const sub = SUBCLASS_WORDS.exec(lower2);
  if (sub && ctx.has.has(sub[1])) return { text: text2, result: "ok" };
  if (lower2 === "focus pool" && ctx.focusPool) return { text: text2, result: "ok" };
  if (/^(low-light vision|darkvision|greater darkvision|scent|tremorsense)$/.test(lower2) && (ctx.senses ?? []).some((s) => s.toLowerCase().startsWith(lower2))) return { text: text2, result: "ok" };
  if (/^(you )?can['’]?t have a (patron )?deity$/.test(lower2)) return ctx.deity ? { text: text2, result: "fail", reason: tr("n\xE3o pode ter divindade", "can't have a deity") } : { text: text2, result: "ok" };
  if (ctx.known?.(lower2) || /^[A-Z][\w'’-]*( [A-Z(][\w'’()-]*)*$/.test(text2) && text2.split(" ").length <= 5) {
    return { text: text2, result: "fail", reason: tr(`precisa de ${text2}`, `needs ${text2}`) };
  }
  return { text: text2, result: "unknown" };
}
function evaluatePrereqs(text2, ctx) {
  if (!text2?.trim()) return { result: "ok", parts: [] };
  const parts = splitParts(text2).map((p) => evalOne(p, ctx));
  const result = parts.some((p) => p.result === "fail") ? "fail" : parts.some((p) => p.result === "unknown") ? "unknown" : "ok";
  return { result, parts };
}

// src/modules/character-builder/engine/warnText.ts
var RULE_ELEMENTS = /* @__PURE__ */ new Set(["Aura", "Strike", "Resistance", "Weakness", "Immunity", "Note", "RollOption", "Sense", "Speed"]);
var isRuleElement = (effect) => {
  const head = effect.trim().split(/[:(\s]/)[0];
  return RULE_ELEMENTS.has(head) || /^[A-Z][a-z]+(?:[A-Z][a-z]*)+$/.test(head);
};
var silentEffect = (effect) => /^ActiveEffectLike:(flags\.|system\.attributes\.familiarAbilities|system\.skills\.bardic-lore$)/.test(effect.trim());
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

// src/modules/character-builder/engine/feats.ts
var BOUNTY_HUNTER_DEDICATION = "feat:feat-6281";
var MONSTER_HUNTER = "feat:feat-4863";
var STAT_SELECTORS = /* @__PURE__ */ new Set(["perception", "fortitude", "reflex", "will"]);
function numeric(value, level) {
  if (typeof value === "number") return value;
  if (value === "@actor.level") return level;
  const t = typeof value === "string" ? /^ternary\(gte\(@actor\.level,(\d+)\),(-?\d+),(-?\d+)\)$/.exec(value.replace(/\s+/g, "")) : null;
  if (t) return level >= Number(t[1]) ? Number(t[2]) : Number(t[3]);
  return null;
}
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
var slugOf = (name) => name.toLowerCase().replace(/['’]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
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
  const all = (list2) => {
    const r = list2.map(atom);
    return r.includes(null) ? null : r.every(Boolean);
  };
  return atom(predicate);
}
var choiceKey = (slot, flag) => `${slot}/choice:${flag}`;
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
  "exemplar-ikon": "ikon"
};
function parseFilter(filter) {
  const out = { traits: [] };
  const tags = (x) => typeof x === "string" ? [x] : x && typeof x === "object" ? Object.values(x).flatMap((v) => Array.isArray(v) ? v.flatMap(tags) : tags(v)) : [];
  for (const tag of filter.flatMap(tags)) {
    const m = /^item:tag:([a-z-]+)$/.exec(tag);
    if (m) out.optionType ??= TAG_OPTION[m[1]] ?? (/^commander-.*-tactic$/.test(m[1]) ? "tactic" : void 0);
  }
  for (const part of filter) {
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
function compileFeats(state, slots, rules, ctx, warnings) {
  const mods2 = { hp: 0, hpPerLevel: 0, speed: 0, stat: {}, skill: {}, ranks: {}, sources: [], senses: [], speeds: {}, resistances: [], weaknesses: [], immunities: [] };
  const taken = [];
  const children = [];
  const has = ctx.has;
  let hasHuntPrey = has.has("hunt prey");
  const level = ctx.level;
  const upgrade = (target, value) => {
    const rank = Math.max(0, Math.min(4, value));
    if ((mods2.ranks[target] ?? 0) < rank) mods2.ranks[target] = rank;
  };
  const owned = [];
  const apply = (entry2, slot, slotLevel, depth, limited = false) => {
    const selections = {};
    const hadHuntPrey = hasHuntPrey;
    for (const rule of entry2.rules ?? []) {
      if (rule.key === "ActiveEffectLike" && rule.mode === "upgrade" && typeof rule.path === "string" && rule.predicate && !limited && ownedPredicate(rule.predicate, /* @__PURE__ */ new Set()) !== null) {
        owned.push({ path: rule.path, value: rule.value, predicate: rule.predicate });
        continue;
      }
      if (rule.situational) continue;
      if (limited && !(rule.key === "ActiveEffectLike" && typeof rule.path === "string" && /^system\.skills\./.test(rule.path))) continue;
      if (rule.key === "ChoiceSet" && typeof rule.flag === "string") {
        const key = choiceKey(slot, rule.flag);
        const raw = state.choices[key];
        const chosen = raw && ("value" in raw ? raw.value : "id" in raw ? raw.id : void 0);
        const child = { key, parent: slot, label: `${entry2.name}: ${tr("escolha", "choice")}`, level: slotLevel, kind: "value", chosen };
        const skillOf = (c) => c.value && typeof c.value === "object" && typeof c.value.skill === "string" ? c.value.skill : void 0;
        if (Array.isArray(rule.choices) && rule.choices.length && rule.choices.every((c) => skillOf(c) && SKILL_KEYS.includes(skillOf(c)))) {
          child.kind = "skill";
          child.options = [...new Set(rule.choices.map((c) => skillOf(c)))].map((v) => ({ value: v, label: v }));
        } else if (Array.isArray(rule.choices)) {
          child.options = rule.choices.filter((c) => typeof c.value === "string").map((c) => ({ value: c.value, label: typeof c.label === "string" ? c.label : c.value }));
        } else if (rule.choices && typeof rule.choices === "object") {
          const spec = rule.choices;
          if (spec.config === "skills") {
            child.kind = "skill";
            child.options = SKILL_KEYS.map((s) => ({ value: s, label: s }));
          } else if (Array.isArray(spec.filter)) {
            child.kind = "feat";
            child.filter = parseFilter(spec.filter);
          } else continue;
        } else continue;
        children.push(child);
        if (chosen) selections[rule.flag] = chosen;
        if (chosen && child.kind === "feat" && depth < 2) {
          const feat = rules.get(chosen);
          const multiclass = (entry2.traits ?? []).some((t) => /^multiclass$/i.test(t)) && (entry2.traits ?? []).some((t) => /^dedication$/i.test(t));
          if (feat) take(feat, key, slotLevel, "child", depth + 1, multiclass && feat.type !== "feat");
        }
        continue;
      }
      if (rule.key === "GrantItem" && typeof rule.uuid === "string" && depth < 2) {
        if (grantedActionName(rule)?.toLowerCase() === "hunt prey") hasHuntPrey = true;
        if (entry2.id === CLASS_ARCHETYPES[BLOODRAGER].subclass && rule.flag === "bloodragerDedication") continue;
        const granted = grantedFeat(rule, rules, ctx.missing);
        if (entry2.id === BOUNTY_HUNTER_DEDICATION && granted?.id === MONSTER_HUNTER && !hadHuntPrey) continue;
        if (granted && !has.has(granted.name.toLowerCase())) take(granted, `${slot}/grant:${granted.aon.id}`, slotLevel, "granted", depth + 1);
        continue;
      }
      if (rule.predicate) continue;
      if (rule.key === "Sense" && typeof rule.selector === "string") {
        const name = rule.selector.split("-").map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(" ");
        const range = numeric(rule.range, level);
        const label2 = range ? `${name} ${range} ft` : name;
        if (!mods2.senses.some((x) => x.toLowerCase().startsWith(name.toLowerCase()))) mods2.senses.push(label2);
        continue;
      }
      if (rule.key === "BaseSpeed" && typeof rule.selector === "string") {
        const value = numeric(rule.value, level);
        if (value !== null) mods2.speeds[rule.selector] = Math.max(mods2.speeds[rule.selector] ?? 0, value);
        continue;
      }
      if ((rule.key === "Resistance" || rule.key === "Weakness" || rule.key === "Immunity") && typeof rule.type === "string") {
        const value = rule.key === "Immunity" ? 0 : numeric(rule.value, level);
        if (value === null) continue;
        const list2 = rule.key === "Resistance" ? mods2.resistances : rule.key === "Weakness" ? mods2.weaknesses : mods2.immunities;
        list2.push(rule.key === "Immunity" ? rule.type : `${rule.type} ${value}`);
        continue;
      }
      if (rule.key === "FlatModifier" && typeof rule.selector === "string") {
        const value = numeric(rule.value, level);
        const type = typeof rule.type === "string" ? rule.type : "untyped";
        if (value === null || !["untyped", "item"].includes(type)) continue;
        const sel = rule.selector;
        if (sel === "hp") mods2.hp += value;
        else if (sel === "hp-per-level") mods2.hpPerLevel += value;
        else if (sel === "land-speed" || sel === "speed") mods2.speed += value;
        else if (STAT_SELECTORS.has(sel)) mods2.stat[sel] = (mods2.stat[sel] ?? 0) + value;
        else if (SKILL_KEYS.includes(sel)) mods2.skill[sel] = (mods2.skill[sel] ?? 0) + value;
        else continue;
        mods2.sources.push({ label: entry2.name, target: sel, value });
        continue;
      }
      if (rule.key === "ActiveEffectLike" && rule.mode === "upgrade" && typeof rule.path === "string") {
        const path = rule.path.replace(/\{item\|flags\.system\.rulesSelections\.([\w-]+)\}/g, (_, flag) => selections[flag] ?? "?");
        const target = path.includes("?") ? null : rankTarget(path);
        const value = numeric(rule.value, level);
        if (target && value !== null) upgrade(target, value);
      }
    }
    const pathChoice = PATH_CHOICE_GRANTS[entry2.name.toLowerCase()];
    if (pathChoice && !limited) {
      const target = selections[pathChoice.flag] ? rankTarget(selections[pathChoice.flag]) : null;
      const value = [...pathChoice.ranks].reverse().find(([at]) => level >= at)?.[1];
      if (target && value) upgrade(target, value);
    }
  };
  const take = (entry2, slot, slotLevel, kind, depth, limited = false) => {
    const prereq = { result: "ok", parts: [] };
    taken.push({ slot, level: slotLevel, entry: entry2, kind, prereq, ...limited ? { limited: true } : {} });
    has.add(entry2.name.toLowerCase());
    apply(entry2, slot, slotLevel, depth, limited);
  };
  for (const award of ctx.awarded) if (award.level <= level) take(award.entry, `awarded:${award.entry.aon.id}`, award.level, "granted", 0);
  const seen = /* @__PURE__ */ new Map();
  for (const slot of slots) {
    if (slot.level > level) continue;
    const raw = state.choices[slot.key];
    if (!raw || !("id" in raw)) continue;
    const entry2 = rules.get(raw.id);
    if (!entry2) {
      warnings.push({ code: "ENTRY_NOT_FOUND", level: "error", ref: slot.key, message: tr(`${slot.label} ${slot.level}: talento fora do cat\xE1logo atual (${raw.id}).`, `${slot.label} ${slot.level}: feat not in the current catalog (${raw.id}).`) });
      continue;
    }
    const cap = slot.maxLevel ?? slot.level;
    if ((entry2.level ?? 0) > cap) {
      warnings.push({ code: "LEVEL_TOO_LOW", level: "warn", ref: slot.key, message: tr(`${entry2.name} \xE9 de n\xEDvel ${entry2.level}, acima do limite do slot (${cap}).`, `${entry2.name} is level ${entry2.level}, above the slot limit (${cap}).`) });
    }
    if (!fitsSlot(entry2, slot.kind, { className: ctx.className, ancestryTraits: ctx.ancestryTraits })) {
      warnings.push({ code: "WRONG_SLOT", level: "warn", ref: slot.key, message: tr(`${entry2.name} n\xE3o \xE9 ${slot.label.toLowerCase()}.`, `${entry2.name} is not a ${slot.label.toLowerCase()}.`) });
    }
    const before = seen.get(entry2.id);
    if (before && !REPEATABLE_FEATS.has(entry2.name.toLowerCase()) && !/\b(special|more than once|multiple times)\b/i.test(entry2.summary ?? "")) {
      warnings.push({ code: "DUPLICATE_FEAT", level: "info", ref: slot.key, message: tr(`${entry2.name} j\xE1 foi escolhido (${before}); confira se pode repetir.`, `${entry2.name} was already chosen (${before}); check that it can repeat.`) });
    }
    seen.set(entry2.id, `${slot.label} ${slot.level}`);
    take(entry2, slot.key, slot.level, slot.kind, 0);
  }
  for (const feat of taken) {
    for (const effect of feat.entry.unsupported ?? []) {
      if (silentEffect(effect)) continue;
      warnings.push({ code: "UNSUPPORTED_EFFECT", level: "info", ref: feat.slot, message: effectMessage(feat.entry.name, effect) });
    }
  }
  if (owned.length) {
    const slugs = new Set([...has].map(slugOf));
    for (const o of owned) {
      const target = rankTarget(o.path);
      const value = numeric(o.value, level);
      if (target && value !== null && ownedPredicate(o.predicate, slugs)) upgrade(target, value);
    }
  }
  return { taken, children, mods: mods2, has };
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
function acquisition(entry2, { prereq, taken }, bypassLock = false, family = archetypeFamily(void 0)) {
  const result = evaluatePrereqs(entry2.prerequisites?.text, prereq);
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
  const needsContext = (entry2) => !!entry2.prerequisites?.text?.trim() || isDedication(entry2);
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
        if (available2) result = needsContext(feat.entry) ? acquisition(feat.entry, read(), bypass.has(feat.slot), family) : feat.prereq;
        else {
          const text2 = tr("A escolha que concede esta vaga precisa ser eleg\xEDvel.", "The choice that grants this slot must be eligible.");
          result = { result: "fail", parts: [{ text: text2, result: "fail" }] };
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
  for (const [level, group] of [...byLevel].sort(([a], [b]) => a - b)) {
    earlier.set(level, accepted);
    const next = resolve2(level, accepted);
    accepted = next.selected;
    for (const feat of group) {
      const result = next.results.get(feat.slot);
      if (result) feat.prereq = result;
      for (const part of feat.prereq.parts) {
        if (part.result === "fail") warnings.push({
          code: part.code ?? "PREREQ_FAIL",
          level: "warn",
          ref: feat.slot,
          message: `${feat.entry.name}: ${part.reason ?? part.text}`
        });
        else if (part.result === "unknown") warnings.push({ code: part.code ?? "PREREQ_UNKNOWN", level: "info", ref: feat.slot, message: part.code ? `${feat.entry.name}: ${part.text}` : tr(`${feat.entry.name}: confira o pr\xE9-requisito "${part.text}".`, `${feat.entry.name}: check the prerequisite "${part.text}".`) });
      }
    }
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
    return acquisition(entry2, context, bypass.has(slot), family);
  };
}
var PATH_CHOICE_GRANTS = {
  "canny acumen": { flag: "cannyAcumen", ranks: [[1, 2], [17, 3]] }
};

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
  "feat-4576": {
    "choice": [
      "spell:spell-1773",
      "spell:spell-1775"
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
  sorcerer: tr("Em cada rank novo, a primeira magia \xE9 o dom da linhagem, que entra sozinho e ocupa uma das vagas (Player Core 2 pg. 147).", "At each new rank, the first spell is your bloodline's gift, added automatically and filling one of the spaces (Player Core 2 pg. 147)."),
  psychic: tr("A mente consciente soma magias ao repert\xF3rio, fora desta conta (Dark Archive pg. 9).", "Your conscious mind adds spells to the repertoire, outside this count (Dark Archive pg. 9)."),
  oracle: tr("O mist\xE9rio soma magias ao repert\xF3rio, fora desta conta (Player Core 2 pg. 134).", "Your mystery adds spells to the repertoire, outside this count (Player Core 2 pg. 134).")
};
var GIFTS_IN_TABLE = /* @__PURE__ */ new Set(["sorcerer"]);
var TRADITION_LIST = {
  arcane: tr("Lista arcana", "Arcane list"),
  divine: tr("Lista divina", "Divine list"),
  occult: tr("Lista oculta", "Occult list"),
  primal: tr("Lista primal", "Primal list")
};
function knownSpells(cls, type, tradition, perDay, level, source) {
  const slug = cls.name.toLowerCase();
  if (type === "spontaneous") {
    return { kind: "repertoire", name: tr("Repert\xF3rio", "Repertoire"), source: source ?? "", perRank: [...perDay], note: REPERTOIRE_NOTE[slug] };
  }
  const book = BOOKS[slug];
  if (book) return { kind: "book", name: book.name, source: book.source, cantrips: book.cantrips, spells: book.spells + 2 * Math.max(0, level - 1), note: book.note };
  if (WHOLE_LIST[slug]) return { kind: "list", name: tradition ? TRADITION_LIST[tradition] : tr("Lista da tradi\xE7\xE3o", "Tradition list"), source: WHOLE_LIST[slug] };
  return void 0;
}
var FOCUS_TRADITION_CHOICE = { monk: ["divine", "occult"] };
var TIER_FEATS = {
  "feat-6099": "advanced",
  "feat-6108": "greater",
  "feat-6063": "advanced",
  "feat-6076": "greater",
  "feat-5036": "advanced"
};
function focusGrants(state, sources, level, rules, pending, used, missing) {
  const granted = [];
  const choices = [];
  const taken = new Set(sources.map((s) => s.aon));
  const tiers = new Set(Object.entries(TIER_FEATS).filter(([id2]) => taken.has(id2)).map(([, tier]) => tier));
  const add = (id2, from) => {
    if (!rules(id2)) missing.add(id2);
    if (!granted.some((g) => g.id === id2)) granted.push({ id: id2, from });
  };
  for (const { aon, name, level: at, subclass } of sources) {
    const g = aon ? FOCUS_GRANTS[aon] : void 0;
    if (!g || at > level) continue;
    const reached = (id2) => (g.atLevel?.[id2] ?? 0) <= level;
    for (const id2 of g.initial ?? []) if (reached(id2)) add(id2, name);
    if (subclass) for (const tier of tiers) for (const id2 of g[tier] ?? []) add(id2, name);
    if (g.choice?.length) {
      const key = `focus-choice:${aon}`;
      used.add(key);
      const raw = state.choices[key];
      const chosen = raw && "id" in raw && g.choice.includes(raw.id) ? raw.id : void 0;
      for (const id2 of g.choice) if (!rules(id2)) missing.add(id2);
      choices.push({ key, from: name, level: at, options: g.choice, chosen });
      if (chosen) add(chosen, name);
      else pending.push({ key, label: tr(`Magia de foco: ${name}`, `Focus spell: ${name}`), level: at, missing: 1 });
    }
  }
  return { granted, choices };
}
var TRADITIONS = ["arcane", "divine", "occult", "primal"];
var SKILL_TRADITION = { arcana: "arcane", nature: "primal", occultism: "occult", religion: "divine" };
var SPELLBOOK_CLASSES = /* @__PURE__ */ new Set(["wizard", "magus"]);
var SUBCLASS_TRADITION = {
  "bloodline-19": "occult",
  "bloodline-20": "divine",
  "bloodline-21": "divine",
  "bloodline-22": "divine",
  "bloodline-24": "primal",
  "bloodline-25": "primal",
  "bloodline-26": "occult",
  "bloodline-27": "arcane",
  "bloodline-28": "divine",
  "bloodline-29": "divine",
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
function subclassTradition(entry2, state, slot) {
  const id2 = entry2.aon?.id ?? entry2.id.split(":")[1];
  if (id2 === "eidolon-7") return "arcane";
  if (id2 === "eidolon-21") {
    const chosen = state.companions?.find((c) => c.kind === "eidolon")?.choices.tradition;
    if (chosen && "value" in chosen && TRADITIONS.includes(chosen.value)) return chosen.value;
  }
  if (id2 === "bloodline-23") {
    const rule = entry2.rules?.find((r) => r.key === "ChoiceSet" && r.flag === "dragonBloodline");
    const raw = state.choices[slot ? `${slot}/choice:dragonBloodline` : "class-choice:bloodline/choice:dragonBloodline"];
    if (raw && "value" in raw && Array.isArray(rule?.choices)) {
      const values = rule.choices.flatMap((c) => c && typeof c === "object" && "value" in c ? [c.value] : []);
      const matched = values.find((v) => v && typeof v === "object" && "slug" in v && v.slug === raw.value);
      if (matched && typeof matched === "object" && "tradition" in matched && TRADITIONS.includes(matched.tradition)) {
        return matched.tradition;
      }
    }
  }
  const alias = entry2.rules?.find((r) => r.path === "system.proficiencies.aliases.witch")?.value;
  if (TRADITIONS.includes(alias)) return alias;
  return SUBCLASS_TRADITION[id2];
}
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
    else pending.push({ key, label: tr("Tradi\xE7\xE3o das magias (pela subclasse)", "Spell tradition (from the subclass)"), level: 1, missing: 1 });
  }
  used.add("spell-tradition");
  const attribute = casting.attribute ?? ctx.keyAttribute ?? "int";
  const perDay = Array.from({ length: 11 }, (_, r) => {
    const n = row.perDay[String(ctx.level)]?.[r] ?? 0;
    return Array.isArray(n) ? n[0] : n;
  });
  const known = knownSpells(cls, type, tradition, perDay, ctx.level, row.source);
  const granted = [];
  if (type === "spontaneous") {
    for (const sub of ctx.subclasses ?? []) {
      for (const g of sub.grantedSpells ?? []) {
        if (g.tradition && g.tradition !== tradition) continue;
        if ((perDay[g.rank] ?? 0) <= 0) continue;
        granted.push({ id: `spell:${g.spell}`, rank: g.rank, from: sub.name });
      }
    }
    if (known?.perRank && GIFTS_IN_TABLE.has(cls.name.toLowerCase())) {
      for (const g of granted) known.perRank[g.rank] = Math.max(0, (known.perRank[g.rank] ?? 0) - 1);
    }
  }
  const book = known?.kind === "book" ? known : void 0;
  let restricted;
  const school = subclasses.find((e) => e.type === "arcane-school");
  if (book && school?.id === "arcane-school:arcane-school-21") book.spells = (book.spells ?? 0) + 1;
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
    const optionsByRank = Object.fromEntries(school.curriculum.map(({ rank, spells }) => [rank, spells.map((id2) => `spell:${id2}`)]));
    const learnByRank = { 1: 2 };
    for (const [r, n] of perDay.entries()) if (r > 1 && r < 10 && n > 0) learnByRank[r] = 1;
    book.curriculum = { ids: Object.values(optionsByRank).flat(), spells: Object.values(learnByRank).reduce((a, b) => a + b, 0), learnByRank, optionsByRank };
    const eligible = Object.fromEntries(perDay.map((_, r) => [r, r === 0 ? optionsByRank[0] ?? [] : Object.entries(optionsByRank).filter(([rank]) => Number(rank) > 0 && Number(rank) <= r).flatMap(([, ids]) => ids)]));
    restricted = { kind: "curriculum", perDay: perDay.map((n, r) => n > 0 && r < 10 && eligible[r].length ? 1 : 0), optionsByRank: eligible };
  }
  const accessible = [];
  let patronChoice;
  if (slug === "witch") {
    const patron = subclasses.find((e) => e.type === "patron");
    const options2 = (PATRON_SPELLS[patron?.aon?.id ?? ""] ?? []).map((id2) => `spell:spell-${id2}`);
    if (patron && options2.length) {
      const key = `spells:class:patron:${patron.id}`;
      used.add(key);
      const raw = state.choices[key];
      const id2 = options2.length === 1 ? options2[0] : raw && "id" in raw && options2.includes(raw.id) ? raw.id : void 0;
      if (options2.length > 1) patronChoice = { key, options: options2, chosen: id2, from: patron.name };
      if (id2) granted.push({ id: id2, rank: 1, from: patron.name });
      else pending.push({ key, label: tr("Magia da li\xE7\xE3o do patrono", "Patron lesson spell"), level: 1, missing: 1 });
    }
  }
  if (slug === "necromancer") {
    granted.push({ id: "spell:spell-1552", rank: 1, from: cls.name });
    if (book) book.spells = (book.spells ?? 1) - 1;
  }
  if (slug === "cleric") {
    const legacyRefs = { Charm: "spell:spell-1463", Enthrall: "spell:spell-1516", Mislead: "spell:spell-1605" };
    for (const name of ctx.deity?.deity?.clericSpells ?? []) {
      const id2 = ctx.spellByName?.(name)?.id ?? legacyRefs[name];
      if (id2) accessible.push(id2);
      else warnings.push({ code: "DEITY_SPELL_UNKNOWN", level: "info", ref: "spells:class", message: tr(
        `Magia da divindade sem refer\xEAncia de cat\xE1logo: ${name}.`,
        `Deity spell without a catalog reference: ${name}.`
      ) });
    }
  }
  if (restricted) for (const [r, count] of restricted.perDay.entries()) perDay[r] += count;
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
    patronChoice
  };
  const signatureFeature = cls.class?.features?.find((f) => /signature spells/i.test(f.name));
  const signatureLevel = signatureFeature?.level ?? 3;
  if (caster.type === "spontaneous" && ctx.level >= signatureLevel) {
    caster.signatureRanks = castableRanks(caster);
    resolveSignatures(caster, state, ctx.spells, warnings, /unlimited signature/i.test(signatureFeature?.name ?? ""));
  }
  const font = slug === "cleric" ? divineFont(caster, state, ctx.deity, ctx.level, ctx.taken ?? [], ctx.spells, pending, warnings, used) : void 0;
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
      const data = APPARITIONS[sub.aon?.id ?? sub.id.split(":")[1]];
      if (!data) {
        warnings.push({ code: "APPARITION_DATA", level: "warn", ref: `spells:${APPARITION_CASTER}`, message: tr(
          `O cat\xE1logo ainda n\xE3o tem as magias de ${sub.name}.`,
          `The catalog does not yet have spell data for ${sub.name}.`
        ) });
        continue;
      }
      for (const [rank, spell] of data.spells.entries()) {
        if (!apparition.perDay[rank]) continue;
        const id2 = apparitionSpellId(spell);
        if (!repertoire.has(id2)) repertoire.set(id2, { id: id2, rank, from: sub.name });
      }
    }
    if (apparition.perDay[10] && repertoire.size) {
      const id2 = apparitionSpellId(1446);
      repertoire.set(id2, { id: id2, rank: 10, from: "Supreme Incarnation" });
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
function resolveSignatures(caster, state, spells, warnings, unlimited = false) {
  const choices = state.spellcasting?.[caster.key];
  if (!unlimited && choices?.signature === void 0) return;
  const rankMap = /* @__PURE__ */ new Map();
  for (const rank of caster.signatureRanks ?? castableRanks(caster)) {
    rankMap.set(rank, [...choices?.repertoire?.[rank] ?? [], ...(caster.granted ?? []).filter((g) => g.rank === rank).map((g) => g.id)]);
  }
  const ids = unlimited ? [...rankMap.values()].flat() : choices?.signature ?? [];
  caster.signatures = [];
  const used = /* @__PURE__ */ new Set();
  for (const id2 of new Set(ids)) {
    const learned = [...rankMap].find(([rank, list2]) => list2.includes(id2) && (caster.signatureCount !== void 0 || unlimited || !used.has(rank)))?.[0];
    const max = caster.signatureCount ?? Infinity;
    if (!learned || caster.signatures.length >= max) {
      warnings.push({ code: "SIGNATURE_INVALID", level: "warn", ref: `spells:${caster.key}:signature`, message: tr(
        "H\xE1 uma assinatura sem vaga ou fora do repert\xF3rio neste n\xEDvel.",
        "A signature spell has no available choice or is outside the repertoire at this level."
      ) });
      continue;
    }
    used.add(learned);
    const entry2 = spells?.(id2);
    caster.signatures.push({ id: id2, learnedRank: learned, ranks: castableRanks(caster).filter((r) => r >= (entry2?.spell?.rank ?? entry2?.level ?? learned)) });
  }
}
function divineFont(caster, state, deity, level, taken, spells, pending, warnings, used) {
  const key = "class-divine-font";
  const raw = state.choices[key];
  const ids = { heal: "spell:spell-1554", harm: "spell:spell-1552" };
  const options = (deity?.deity?.font ?? []).filter((f) => f === "heal" || f === "harm");
  const imported = raw && "value" in raw && (raw.value === "heal" || raw.value === "harm") ? raw.value : void 0;
  const customDeity = String(state.origin?.deity ?? "").startsWith("custom:");
  if (!deity?.deity && imported && (customDeity || Object.values(state.spellcasting?.["class:font"]?.prepared ?? {}).flat().some(
    (id2) => id2 === ids[imported] || spells?.(id2)?.name.toLowerCase() === imported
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
function heightenGain(spell, rank) {
  const base2 = spell.spell?.rank ?? spell.level ?? 1;
  const entries = spell.spell?.heighten ?? [];
  if (spell.spell?.cantrip || rank <= base2 || !entries.length) return null;
  const steps = entries.flatMap((h) => {
    const m = /^\+(\d+)$/.exec(h);
    return m ? [Number(m[1])] : [];
  });
  const fixed = entries.flatMap((h) => {
    const m = /^(\d+)(?:st|nd|rd|th)$/.exec(h);
    return m ? [Number(m[1])] : [];
  });
  const gains = steps.some((n) => rank - base2 >= n) || fixed.some((r) => r <= rank);
  const nexts = [...steps.map((n) => base2 + n * (Math.floor((rank - base2) / n) + 1)), ...fixed.filter((r) => r > rank)].filter((r) => r <= 10);
  return { gains, next: nexts.length ? Math.min(...nexts) : void 0 };
}
function checkSpellChoices(state, casters, spells, pending, warnings, level = 1) {
  for (const caster of casters) {
    const choices = state.spellcasting?.[caster.key] ?? {};
    const lists = caster.type === "spontaneous" ? choices.repertoire ?? {} : caster.automaticPrepared ?? choices.prepared ?? {};
    const bookIds = /* @__PURE__ */ new Set([...choices.spellbook ?? [], ...(caster.granted ?? []).map((g) => g.id)]);
    const curriculumKey = `${caster.key}:curriculum`;
    const curriculum = state.spellcasting[curriculumKey]?.prepared ?? {};
    for (let rank = 0; rank <= 10; rank++) {
      const slots = (caster.perDay[rank] ?? 0) - (caster.restricted?.kind === "curriculum" ? caster.restricted.perDay[rank] ?? 0 : 0);
      const chosen = lists[String(rank)] ?? [];
      const ref = `spells:${caster.key}:${rank}`;
      const unique = new Set(chosen.map((id2) => spells(id2)?.id ?? id2));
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
        label: tr(`Curr\xEDculo: rank ${rank}`, `Curriculum: rank ${rank}`),
        level,
        missing: restrictedCount - restrictedChoices.length
      });
      if (restrictedChoices.length > restrictedCount || restrictedChoices.some((id2) => !restricted?.optionsByRank[rank]?.includes(spells(id2)?.id ?? id2))) {
        warnings.push({ code: "SPELL_CURRICULUM", level: "warn", ref: restrictedRef, message: tr(
          "Confira as vagas e a lista do curr\xEDculo para este rank.",
          "Check the curriculum slots and spell list for this rank."
        ) });
      }
      for (const id2 of restrictedChoices) if (!bookIds.has(id2) && spells(id2)) warnings.push({ code: "SPELL_NOT_KNOWN", level: "warn", ref: restrictedRef, message: tr(
        `${spells(id2)?.name} ainda n\xE3o est\xE1 no grim\xF3rio.`,
        `${spells(id2)?.name} is not in the spellbook yet.`
      ) });
      const filled = rank === 0 ? unique.size : chosen.length;
      if (caster.type === "prepared" && slots > filled) {
        pending.push({ key: `spells:${caster.key}:${rank}`, label: tr(`${caster.name}: magias de rank ${rank}`, `${caster.name}: rank ${rank} spells`), level, missing: slots - filled });
      }
      for (const id2 of chosen) {
        const spell = spells(id2);
        if (!spell) continue;
        const sr = spell.spell?.rank ?? spell.level ?? 0;
        const cantrip = spell.spell?.cantrip ?? false;
        if (rank === 0 !== cantrip || rank > 0 && sr > rank) {
          warnings.push({ code: "SPELL_RANK", level: "warn", ref: `spells:${caster.key}:${rank}`, message: tr(`${spell.name} n\xE3o cabe no rank ${rank}.`, `${spell.name} does not fit rank ${rank}.`) });
        }
        const gain = heightenGain(spell, rank);
        if (gain && !gain.gains) {
          warnings.push({ code: "HEIGHTEN_NO_GAIN", level: "info", ref: `spells:${caster.key}:${rank}`, message: tr(
            `${spell.name} no rank ${rank} n\xE3o ganha nada da eleva\xE7\xE3o${gain.next ? ` (o pr\xF3ximo ganho \xE9 no rank ${gain.next})` : ""}; o rank da magia sobe mesmo assim (Player Core pg. 297).`,
            `${spell.name} at rank ${rank} gets nothing from heightening${gain.next ? ` (the next benefit is at rank ${gain.next})` : ""}; the spell's rank still rises (Player Core pg. 297).`
          ) });
        }
        const granted = caster.granted?.some((g) => g.id === spell.id && (caster.type === "prepared" || g.rank === rank));
        if (caster.known?.kind === "book" && !bookIds.has(id2) && !bookIds.has(spell.id)) warnings.push({
          code: "SPELL_NOT_KNOWN",
          level: "warn",
          ref,
          message: tr(
            `${spell.name} ainda n\xE3o est\xE1 em ${caster.known.name}.`,
            `${spell.name} is not in ${caster.known.name} yet.`
          )
        });
        if (caster.restricted?.kind === "font" && !caster.restricted.optionsByRank[rank]?.includes(spell.id)) warnings.push({
          code: "SPELL_FONT",
          level: "warn",
          ref,
          message: tr("Esta magia n\xE3o cabe na Fonte Divina.", "This spell does not fit the Divine Font.")
        });
        if (!granted && !caster.accessible?.includes(spell.id) && caster.tradition && !(spell.spell?.traditions ?? []).some((t) => t.toLowerCase() === caster.tradition)) {
          warnings.push({ code: "SPELL_TRADITION", level: "warn", ref: `spells:${caster.key}:${rank}`, message: tr(`${spell.name} n\xE3o \xE9 da tradi\xE7\xE3o ${caster.tradition}.`, `${spell.name} is not on the ${caster.tradition} list.`) });
        }
      }
    }
    if (caster.key === "archetype:bloodrager") {
      const cantrips = lists["0"] ?? [];
      if (cantrips.length < 2) pending.push({ key: "spells:archetype:bloodrager:0", label: tr("Truques de Bloodrager", "Bloodrager cantrips"), level: 2, missing: 2 - cantrips.length });
      if (cantrips.length > 2 || !cantrips.some((id2) => spells(id2)?.traits?.includes("Attack"))) {
        warnings.push({ code: "BLOODRAGER_CANTRIPS", level: "warn", ref: "spells", message: tr(
          "Escolha dois truques de Bloodrager e confira se pelo menos um exige uma rolagem de ataque de magia.",
          "Choose two Bloodrager cantrips and check that at least one requires a spell attack roll."
        ) });
      }
    } else if (caster.type === "spontaneous" && caster.known?.perRank) {
      for (let rank = 0; rank <= 10; rank++) {
        const want = caster.known.perRank[rank] ?? 0;
        const have = new Set((lists[String(rank)] ?? []).map((id2) => spells(id2)?.id ?? id2).filter((id2) => !caster.granted?.some((g) => g.id === id2 && g.rank === rank))).size;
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
      const missing = caster.signatureCount - (caster.signatures?.length ?? 0);
      if (missing > 0) pending.push({ key: `spells:${caster.key}:signature`, label: tr("Magias de assinatura", "Signature spells"), level, missing });
    } else if (caster.signatureRanks) {
      for (const rank of caster.signatureRanks) if (!caster.signatures?.some((entry2) => entry2.learnedRank === rank)) pending.push({
        key: `spells:${caster.key}:signature:${rank}`,
        label: tr(`Assinatura de rank ${rank}`, `Rank ${rank} signature spell`),
        level,
        missing: 1
      });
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
          label: tr(`Aprender curr\xEDculo do rank ${c.rank}`, `Learn rank ${c.rank} curriculum spells`),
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
        ) : known.name,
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
  const book = [...new Set((choices.spellbook ?? []).map((id2) => spells(id2)?.id ?? id2))].filter((id2) => !caster.granted?.some((g) => g.id === id2));
  const cantrips = book.filter((id2) => spells(id2)?.spell?.cantrip).length;
  const fromCurriculum = /* @__PURE__ */ new Set();
  const curriculum = [];
  for (const [rank, want] of Object.entries(known.curriculum?.learnByRank ?? {})) {
    const options = known.curriculum?.optionsByRank[Number(rank)] ?? [];
    const matching = book.filter((id2) => options.includes(id2) && !fromCurriculum.has(id2));
    const have = matching.length;
    for (const id2 of matching.slice(0, want)) fromCurriculum.add(id2);
    curriculum.push({ rank: Number(rank), have, want, options: options.length });
  }
  const leveled = book.length - cantrips - fromCurriculum.size;
  let credited = leveled;
  let neededRank = 0;
  if (known.learnSlots) {
    const byRank2 = Array(11).fill(0);
    for (const id2 of book) {
      const entry2 = spells(id2);
      const rank = entry2?.spell?.rank;
      if (!fromCurriculum.has(id2) && !entry2?.spell?.cantrip && rank && rank <= 10) byRank2[rank]++;
    }
    let available = 0;
    credited = 0;
    for (const [rank, slots] of known.learnSlots.entries()) {
      available += byRank2[rank];
      const learned = Math.min(available, slots);
      credited += learned;
      available -= learned;
      if (!neededRank && learned < slots) neededRank = rank;
    }
  }
  return { total: book.length, cantrips, leveled, curriculum, credited, neededRank };
}
function orphanSpellChoices(state, casters, spells, warnings) {
  const live = new Set(casters.map((c) => c.key));
  for (const [key, c] of Object.entries(state.spellcasting ?? {})) {
    if (!key.startsWith("archetype:") || live.has(key)) continue;
    const ids = [...Object.values(c.repertoire ?? {}).flat(), ...Object.values(c.prepared ?? {}).flat(), ...c.spellbook ?? [], ...c.signature ?? []];
    if (!ids.length || ids.some((id2) => !spells(id2))) continue;
    const names2 = [...new Set(ids)].slice(0, 4).map((id2) => spells(id2)?.name ?? id2).join(", ");
    warnings.push({ code: "SPELL_ORPHAN", level: "warn", ref: `spells:orphan:${key}`, message: tr(
      `H\xE1 ${ids.length} magia(s) guardadas para uma fonte que o personagem n\xE3o tem mais (${key}): ${names2}. Elas voltam se a fonte voltar; sen\xE3o, remova.`,
      `${ids.length} spell(s) are stored for a source the character no longer has (${key}): ${names2}. They return if the source returns; otherwise remove them.`
    ) });
  }
}
function mismatchedFields(caster, choices) {
  const out = [];
  const has = (v) => !!v && (Array.isArray(v) ? v.length > 0 : Object.values(v).some((l) => l.length > 0));
  if (caster.key === "class:font") return out;
  if (caster.type === "spontaneous") {
    if (has(choices.prepared)) out.push("prepared");
    if (has(choices.spellbook)) out.push("spellbook");
  } else {
    if (has(choices.repertoire)) out.push("repertoire");
    if (has(choices.signature)) out.push("signature");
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
  const unique = [...new Map(granted.filter((s) => s.spell?.focus || (s.traits ?? []).includes("Focus")).map((s) => [s.id, s])).values()];
  const cantrips = unique.filter((s) => s.spell?.cantrip || (s.traits ?? []).includes("Cantrip"));
  const spells = unique.filter((s) => !cantrips.includes(s));
  const points = Math.min(3, Math.max(extra.minimum ?? 0, (extra.pool ?? 0) + spells.length));
  return { spells, cantrips, points, heightened: Math.ceil(level / 2), granted: [], choices: [] };
}
function focusPoolExtras(features, featNames, level) {
  const has = (n) => features.some((f) => f.level <= level && f.name.toLowerCase() === n);
  const pool = (has("psi cantrips and amps") ? 2 : 0) + (has("clarity of focus") ? 1 : 0);
  return { pool, minimum: featNames.has("psi development") ? 1 : 0 };
}
var ATTRIBUTE_WORDS = { strength: "str", dexterity: "dex", constitution: "con", intelligence: "int", wisdom: "wis", charisma: "cha" };
function prerequisiteAttributes(text2) {
  return [...new Set([...(text2 ?? "").toLowerCase().matchAll(/strength|dexterity|constitution|intelligence|wisdom|charisma/g)].map((m) => ATTRIBUTE_WORDS[m[0]]))];
}
function compileArchetypeCasters(state, taken, ctx, pending, warnings, used) {
  const names2 = new Set(taken.map((t) => t.entry.name.toLowerCase()));
  const out = [];
  const takenIds = new Set(taken.map((t) => t.entry.id));
  for (const { entry: entry2, slot } of taken) {
    const bloodrager = ctx.classArchetype === BLOODRAGER && entry2.id === CLASS_ARCHETYPES[BLOODRAGER].dedication;
    const casting = bloodrager ? { className: "Bloodrager", type: "spontaneous", attribute: "cha", cantrips: 2, tradition: void 0 } : entry2.feat?.casting;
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
      const subclass = ctx.subclassFor?.(slot);
      if (subclass) tradition = subclassTradition(subclass, state, slot) ?? null;
      const options = casting.traditions ?? ctx.classByName(cls)?.class?.casting?.traditions ?? [];
      const choiceKey2 = `spell-tradition-${slug}`;
      used.add(choiceKey2);
      if (!tradition && options.length === 1) tradition = options[0];
      if (!tradition) {
        const raw = state.choices[choiceKey2];
        if (raw && "value" in raw && TRADITIONS.includes(raw.value)) tradition = raw.value;
        else pending.push({ key: choiceKey2, label: tr(`Tradi\xE7\xE3o do arqu\xE9tipo ${cls}`, `${cls} archetype tradition`), level: 1, missing: 1 });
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
      const hasTier = bloodrager ? takenIds.has(bloodMagic[tier]) : names2.has(`${tier} ${cls.toLowerCase()} spellcasting`) || taken.some((t) => (t.entry.feat?.archetype ?? []).some((a) => a.toLowerCase() === archetype) && new RegExp(`^${tier} [a-z' -]+ spellcasting$`, "i").test(t.entry.name));
      if (!hasTier) continue;
      if (tier === "expert") rank = Math.max(rank, 2);
      if (tier === "master") rank = Math.max(rank, 3);
      for (const [lvl, r] of Object.entries(ctx.table?.[tier] ?? {})) if (Number(lvl) <= ctx.level) perDay[r] = Math.max(perDay[r], 1);
    }
    if (bloodrager && takenIds.has(bloodMagic.master)) {
      for (let r = 1; r < perDay.length; r++) if (perDay[r]) perDay[r]++;
    }
    const repertoire = casting.type === "spontaneous" ? perDay.map((n, r) => r === 0 ? n : n > 0 ? 1 : 0) : void 0;
    const breadth = taken.find((t) => t.entry.feat?.breadth?.className.toLowerCase() === cls.toLowerCase())?.entry.feat?.breadth;
    if (breadth) {
      const ranks = perDay.map((n, r) => r > 0 && n > 0 ? r : 0).filter(Boolean);
      for (const r of ranks.slice(0, -2)) {
        perDay[r]++;
        if (repertoire && breadth.repertoire) repertoire[r]++;
      }
    }
    rank = Math.max(rank, ctx.spellRank ?? 0);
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
      spellbook: casting.type === "prepared" && SPELLBOOK_CLASSES.has(cls.toLowerCase()),
      source: "Player Core pg. 215",
      ...attributeChoice ? { attributeChoice } : {},
      ...casting.traditions?.length ? { traditionOptions: casting.traditions } : {},
      ...repertoire && !bloodrager ? { known: { kind: "repertoire", name: tr("Repert\xF3rio", "Repertoire"), source: "Player Core pg. 215", perRank: repertoire } } : {}
    };
    if (repertoire && !bloodrager) {
      const count = [2, 4, 7].filter((r) => perDay[r] > 0).length;
      if (count) {
        caster.signatureCount = count;
        resolveSignatures(caster, state, ctx.spells, warnings);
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
    if (!entry2.innate?.length || seen.has(entry2.id)) continue;
    seen.add(entry2.id);
    const byTradition = /* @__PURE__ */ new Map();
    entry2.innate.forEach((grant, g) => {
      if (grant.minLevel !== void 0 && ctx.level < grant.minLevel) return;
      const base2 = `${entry2.id}:${g}`;
      let tradition = grant.tradition ?? grant.list?.tradition ?? null;
      let traditionChoice;
      const options = (grant.list?.traditions ?? []).filter((t) => TRADITIONS.includes(t));
      if (!tradition && options.length) {
        const key = `innate-tradition:${base2}`;
        used.add(key);
        const raw = state.choices[key];
        const chosen = raw && "value" in raw && options.includes(raw.value) ? raw.value : void 0;
        tradition = chosen ?? null;
        traditionChoice = { key, options, chosen };
        if (!chosen) pending.push({ key, label: tr(`${entry2.name}: tradi\xE7\xE3o da magia inata`, `${entry2.name}: innate spell tradition`), level: at, missing: 1 });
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
      if (grant.spells?.length && !grant.choose) ids = grant.spells.map((s) => `spell:${s}`);
      else {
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
        for (const id2 of chosen) {
          const spell = ctx.spells(id2);
          if (!spell) continue;
          if (choice.options && !choice.options.some((o) => ctx.spells(o)?.id === spell.id)) {
            warnings.push({ code: "INNATE_CHOICE", level: "warn", ref: choice.key, message: tr(`${spell.name} n\xE3o est\xE1 entre as op\xE7\xF5es de ${entry2.name}.`, `${spell.name} is not one of ${entry2.name}'s options.`) });
          }
          if (choice.list) {
            const cantrip = spell.spell?.cantrip ?? false;
            const wrongKind = choice.list.cantrip ? !cantrip : cantrip;
            const base3 = spell.spell?.rank ?? spell.level ?? 0;
            const wrongRank = choice.list.rank !== void 0 && base3 !== choice.list.rank || choice.list.maxRank !== void 0 && base3 > choice.list.maxRank;
            const wrongList = tradition && !(spell.spell?.traditions ?? []).some((t) => t.toLowerCase() === tradition);
            if (wrongKind || wrongRank || wrongList) {
              warnings.push({ code: "INNATE_CHOICE", level: "warn", ref: choice.key, message: tr(
                `${spell.name} n\xE3o cabe em ${entry2.name} (${choice.list.cantrip ? "um truque" : choice.list.rank ? `uma magia de rank ${choice.list.rank}` : choice.list.maxRank ? `uma magia de rank at\xE9 ${choice.list.maxRank}` : "uma magia"}${tradition ? ` da lista ${tradition}` : ""}).`,
                `${spell.name} doesn't fit ${entry2.name} (${choice.list.cantrip ? "a cantrip" : choice.list.rank ? `a rank ${choice.list.rank} spell` : choice.list.maxRank ? `a spell of rank ${choice.list.maxRank} or lower` : "a spell"}${tradition ? ` from the ${tradition} list` : ""}).`
              ) });
            }
          }
        }
        ids = chosen;
      }
      for (const id2 of ids) {
        const spell = ctx.spells(id2);
        if (!spell) {
          missing.add(id2);
          continue;
        }
        const cantrip = spell.spell?.cantrip ?? false;
        let r = grant.rank ?? (cantrip || grant.mythic ? Math.ceil(ctx.level / 2) : spell.spell?.rank ?? spell.level ?? 1);
        for (const h of grant.heighten ?? []) {
          if (h.level !== void 0 && ctx.level >= h.level) r = Math.max(r, h.rank);
          if (h.skill && h.skillRank !== void 0 && ctx.skillRank(h.skill) >= h.skillRank) r = Math.max(r, h.rank);
        }
        caster.spells.push({ id: spell.id, rank: r, uses: grant.uses });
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
function publishedRelics(build) {
  const rows = build.covil?.relics;
  if (!Array.isArray(rows)) return [];
  return rows.slice(0, 300).filter((r) => r && typeof r.key === "string" && typeof r.name === "string" && ["weapons", "armor", "equipment"].includes(r.section) && Number.isInteger(r.index) && r.index >= 0 && Array.isArray(build[r.section]) && r.index < build[r.section].length && (r.seed?.legacyId === void 0 || typeof r.seed.legacyId === "string") && (!r.seed?.levels || typeof r.seed.levels === "object" && Object.values(r.seed.levels).every((l) => Number.isInteger(l) && l >= 1 && l <= 20)) && Array.isArray(r.seed?.aspects) && r.seed.aspects.every((a) => typeof a === "string") && r.seed.gifts && typeof r.seed.gifts === "object" && !Array.isArray(r.seed.gifts) && Array.isArray(r.etched) && r.etched.every((id2) => typeof id2 === "string"));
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
    for (const id2 of r.property ?? []) {
      const got = rules.get(id2);
      const e = got && !got.item?.price ? rules.named(got.name).find((x) => x.item?.price && /^runes?$/i.test(x.item?.category ?? "")) ?? got : got;
      out.push({ kind: "property", tier: 0, id: id2, name: e?.name ?? id2, level: e?.level, price: e?.item?.price?.gp ?? 0, known: !!e?.item?.price });
    }
  }
  return out;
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
function resolveItems(state, rules, warnings) {
  return state.inventory.map((inv) => {
    const entry2 = rules.get(inv.item) ?? null;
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
      const names2 = manualGifts.map(({ gift }) => gift.name).join(", ");
      warnings.push({ code: "UNSUPPORTED_EFFECT", level: "info", ref: "equipment", message: tr(`Consulte os efeitos da rel\xEDquia: ${names2}.`, `Resolve these relic effects from their descriptions: ${names2}.`) });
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
      inv
    };
  });
}
var GRADES = ["Minor", "Lesser", "Moderate", "Greater", "Major", "True", "Low-Grade", "Standard-Grade", "High-Grade"];
function compileEquipment(state, rules, ctx, warnings) {
  const items = resolveItems(state, rules, warnings);
  const str = ctx.mod.str;
  const features = new Set(ctx.features ?? []);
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
  if (invested > 10) warnings.push({ code: "INVESTED_LIMIT", level: "warn", ref: "equipment", message: tr(`${invested} itens investidos; o limite \xE9 10 (GM Core pg. 219).`, `${invested} invested items; the limit is 10 (GM Core pg. 219).`) });
  const spent = Math.round(items.filter((i) => i.inv.acquired === "bought").reduce((sum, i) => sum + i.price + i.runePrice, 0) * 100) / 100;
  const start = COINS_GP(state.money);
  const remaining = Math.round((start - spent) * 100) / 100;
  if (remaining < 0) warnings.push({ code: "NEGATIVE_MONEY", level: "warn", ref: "equipment", message: tr(`Compras passam do dinheiro em ${-remaining} po.`, `Purchases exceed the money by ${-remaining} gp.`) });
  const wornArmor = items.find((i) => i.inv.worn && i.base?.item?.armor);
  let armor = null;
  if (wornArmor) {
    const a = wornArmor.base.item.armor;
    const strengthMet = (a.strength ?? 0) <= str;
    const rawSpeed = typeof a.speedPenalty === "number" ? a.speedPenalty : Number(String(a.speedPenalty ?? "0").replace(/[^-\d]/g, "")) || 0;
    armor = {
      item: wornArmor,
      category: (a.category ?? "unarmored").toLowerCase(),
      ac: a.ac ?? 0,
      dexCap: a.dexCap ?? 99,
      potency: wornArmor.inv.runes?.potency ?? 0,
      resilient: wornArmor.inv.runes?.resilient ?? 0,
      checkPenalty: strengthMet ? 0 : a.checkPenalty ?? 0,
      speedPenalty: strengthMet ? Math.min(0, rawSpeed + 5) : rawSpeed,
      strengthMet,
      rawCheckPenalty: a.checkPenalty ?? 0,
      traits: [...wornArmor.base?.traits ?? [], ...wornArmor.entry?.traits ?? []]
    };
    const slots = propertyRuneSlots(armor.potency, wornArmor.inv.material?.id, rules);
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
    const w = base2.item?.weapon;
    if (!w) return null;
    const traits = (w.traitsRaw ?? []).map((t) => t);
    const low = traits.map(TRAIT);
    const category = (w.category ?? "simple").toLowerCase();
    const group = w.group?.toLowerCase();
    const rank = Math.max(
      ctx.attacks[category] ?? 0,
      (group ? ctx.groupRanks[group]?.[category] : 0) ?? 0,
      ctx.weaponRanks?.[base2.name.toLowerCase()] ?? 0,
      ctx.weaponRanks?.[name.toLowerCase()] ?? 0
    );
    const prof = rank > 0 ? ctx.level + 2 * rank : 0;
    const ranged = !!w.range && !low.includes("thrown");
    const finesse = low.includes("finesse");
    const attr2 = inv?.weapon?.attackAttribute ?? (ranged ? "dex" : finesse && ctx.mod.dex > ctx.mod.str ? "dex" : "str");
    const potency = ctx.abp ? ctx.abp.attack : inv?.runes?.potency ?? 0;
    const striking = ctx.abp ? ctx.abp.dice - 1 : inv?.runes?.striking ?? 0;
    const thiefDex = !ranged && finesse && features.has("thief") && ctx.mod.dex > str;
    const strDamage = ranged ? low.includes("propulsive") ? str > 0 ? Math.floor(str / 2) : str : 0 : thiefDex ? ctx.mod.dex : str;
    const spec = specBonus(rank);
    const attackParts = [{ label: tr("Profici\xEAncia", "Proficiency"), value: prof }, { label: ATTR_LABEL2[attr2], value: ctx.mod[attr2] }, ...potency ? [{ label: tr("Pot\xEAncia", "Potency"), value: potency }] : []];
    const damageParts = [...strDamage ? [{ label: thiefDex ? tr("DES (Thief)", "DEX (Thief)") : tr("FOR", "STR"), value: strDamage }] : [], ...spec ? [{ label: tr("Especializa\xE7\xE3o", "Specialization"), value: spec }] : []];
    let attack = attackParts.reduce((s, p) => s + p.value, 0);
    let damageBonus = damageParts.reduce((s, p) => s + p.value, 0);
    const o = inv?.weapon?.overrides;
    if (o?.attack !== void 0 || o?.damage !== void 0) {
      warnings.push({ code: "WEAPON_OVERRIDE", level: "info", ref: "equipment", message: tr(`${name}: valor definido \xE0 m\xE3o.`, `${name}: value set by hand.`) });
      if (o.attack !== void 0) attack = o.attack;
      if (o.damage !== void 0) damageBonus = o.damage;
    }
    const etched = (inv?.runes?.property ?? []).map((id2) => rules.get(id2)?.name ?? id2);
    const slots = propertyRuneSlots(inv?.relic ? inv.runes?.potency ?? 0 : potency, inv?.material?.id, rules);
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
    if (features.has("sneak attack") && (ranged || finesse || low.includes("agile"))) {
      extraDamage.push(`${1 + [5, 11, 17].filter((l) => ctx.level >= l).length}d6 precision`);
    }
    for (const extra2 of inv?.weapon?.extraDamage ?? []) if (!extraDamage.includes(extra2)) extraDamage.push(extra2);
    const matEntry = inv?.material ? rules.get(inv.material.id) : void 0;
    const material = matEntry ? inv?.material?.grade ? `${matEntry.name} (${GRADE_LABEL[inv.material.grade]})` : matEntry.name : void 0;
    const display = [potency ? `+${potency}` : "", STRIKING_NAME[striking] ?? "", ...runes, material ?? "", name].filter(Boolean).join(" ");
    const die = key === "fist" && features.has("powerful fist") ? "d6" : (w.die ?? "d4").replace(/^1/, "");
    return {
      key,
      name,
      display,
      category,
      group: w.group,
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
  for (const item of items) {
    if (!item.base?.item?.weapon) continue;
    const strike = weaponStrike(item.key, item.name, item.base, item.inv);
    if (strike) strikes.push(strike);
  }
  const fist = rules.byName("Fist", "weapon") ?? rules.byName("Fist");
  if (fist?.item?.weapon) {
    const strike = weaponStrike("fist", fist.name, fist);
    if (strike) strikes.unshift(strike);
  }
  return { items, bulk: { total, light, encumberedAt, max, coins, size, bonuses }, invested, money: { start, spent, remaining }, armor, shield, strikes };
}
function armorClass(eq, ctx) {
  const cat = eq.armor?.category ?? "unarmored";
  const rank = ctx.defenses[cat] ?? 0;
  const prof = rank > 0 ? ctx.level + 2 * rank : 0;
  const dex = eq.armor ? Math.min(ctx.dex, eq.armor.dexCap) : ctx.dex;
  const parts = [{ label: tr("Base", "Base"), value: 10 }, { label: tr("DES", "DEX"), value: dex }, { label: ctx.label(rank), value: prof }];
  if (eq.armor && eq.armor.ac + eq.armor.potency) parts.push({ label: tr("Item", "Item"), value: eq.armor.ac + eq.armor.potency });
  if (!eq.armor && ctx.unarmoredPotency) parts.push({ label: tr("Item", "Item"), value: ctx.unarmoredPotency });
  return { total: parts.reduce((s, p) => s + p.value, 0), parts };
}

// src/modules/character-builder/engine/custom.ts
function customLabel(id2) {
  if (!id2.startsWith("custom:")) return void 0;
  return id2.slice(7).split("-").filter(Boolean).map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(" ") || void 0;
}
var base = (id2, name, type) => ({ id: id2, name, type, source: { id: "mesa" }, aon: { id: id2 }, remaster: true, traits: [] });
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
  const spell = (id2, rank) => {
    if (!id2.startsWith("custom:") || seen.has(id2) || rules.get(id2)) return;
    seen.add(id2);
    const name = id2.slice(7).split("-").map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(" ");
    out.push({ ...base(id2, name, "spell"), level: rank, spell: { rank, cantrip: rank === 0, traditions: ["arcane", "divine", "occult", "primal"] }, unsupported: ["magia caseira"] });
  };
  for (const caster of Object.values(state.spellcasting)) {
    for (const byRank2 of [caster.repertoire, caster.prepared]) for (const [r, ids] of Object.entries(byRank2 ?? {})) for (const id2 of ids) spell(id2, Number(r) || 0);
    for (const id2 of [...caster.spellbook ?? [], ...caster.signature ?? []]) spell(id2, 1);
  }
  return out;
}
function withCustom(rules, state) {
  const extra = customEntries(state, rules);
  if (!extra.length) return rules;
  const byId2 = new Map(extra.map((e) => [e.id, e]));
  return {
    get: (id2) => id2 ? byId2.get(id2) ?? rules.get(id2) : void 0,
    byName: (name, type) => rules.byName(name, type) ?? extra.find((e) => e.name.toLowerCase() === name.toLowerCase() && (!type || e.type === type)),
    named: (name) => {
      const a = rules.named(name);
      return a.length ? a : extra.filter((e) => e.name.toLowerCase() === name.toLowerCase());
    },
    languages: rules.languages
  };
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
  "arcane-thesis": { className: "Wizard", label: tr("Tese arcana", "Arcane thesis"), feature: /arcane thesis/i }
};
var COUNTED_CHOICE_TYPES = {
  // War of Immortals pg. 28: "Select three ikons".
  ikon: { className: "Exemplar", label: tr("Ikon", "Ikon"), steps: [{ feature: /ikons/i, count: 3 }] },
  // War of Immortals pg. 28: Root, Dominion e Sovereignty Epithet, uma de cada.
  epithet: { className: "Exemplar", label: tr("Ep\xEDteto", "Epithet"), steps: [
    { feature: /^root epithet$/i, count: 1, sameLevel: true },
    { feature: /^dominion epithet$/i, count: 1, sameLevel: true },
    { feature: /^sovereignty epithet$/i, count: 1, sameLevel: true }
  ] },
  // Battlecry! pg. 21: folio com cinco táticas; Expert, Master e Legendary Tactician somam duas cada.
  tactic: { className: "Commander", label: tr("T\xE1tica", "Tactic"), steps: [
    { feature: /^tactics$/i, count: 5 },
    { feature: /^expert tactician$/i, count: 2 },
    { feature: /^master tactician$/i, count: 2 },
    { feature: /^legendary tactician$/i, count: 2 }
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
var UNCOUNTED_CHOICE_TYPES = {
  lesson: "Witch"
};
function classChoiceSlots(cls, options) {
  if (!cls) return [];
  const features = cls.class?.features ?? [];
  const out = [];
  for (const [type, spec] of Object.entries(CLASS_CHOICE_TYPES)) {
    if (spec.className.toLowerCase() !== cls.name.toLowerCase()) continue;
    const level = features.find((f) => spec.feature.test(f.name))?.level ?? 1;
    const list2 = options.filter((o) => o.type === type);
    if (list2.length) out.push({ key: `class-choice:${type}`, type, level, label: spec.label, options: list2 });
  }
  for (const [type, spec] of Object.entries(COUNTED_CHOICE_TYPES)) {
    if (spec.className.toLowerCase() !== cls.name.toLowerCase()) continue;
    const list2 = options.filter((o) => o.type === type);
    if (!list2.length) continue;
    let n = 0;
    for (const step2 of spec.steps) {
      const level = step2.level ?? (step2.feature ? features.find((f) => step2.feature.test(f.name))?.level : void 0);
      if (level === void 0) continue;
      const opts = step2.sameLevel ? list2.filter((o) => o.level === level) : spec.upToLevel ? list2.filter((o) => (o.level ?? 0) <= level) : list2;
      for (let i = 0; i < step2.count; i++) {
        n++;
        out.push({ key: `class-choice:${type}:${n}`, type, level, label: `${spec.label} ${n}`, options: opts.length ? opts : list2, counted: true });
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
  for (const [skill, attr2] of Object.entries(SKILL_ATTRIBUTE)) {
    if (attr2 !== "str" && attr2 !== "dex") continue;
    let penalty = armor.checkPenalty;
    if (traits.has("flexible") && (skill === "acrobatics" || skill === "athletics")) penalty = 0;
    if (traits.has("noisy") && skill === "stealth") penalty = armor.rawCheckPenalty ?? armor.checkPenalty;
    if (penalty < 0) out[skill] = penalty;
  }
  return out;
}
var proficiencyBonus = (rank, level) => rank > 0 ? level + 2 * rank : 0;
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
  for (const effect of entry2.unsupported ?? []) {
    if (entry2.background && backgroundLoreChoice(entry2) && (/^Lore\b/i.test(effect.trim()) || /\bLore for\b/i.test(effect))) continue;
    if (entry2.class && (/^attribute:/i.test(effect) || /skills? determined by your/i.test(effect))) continue;
    if (entry2.class && /\bfirearms and crossbows\b/i.test(effect) && (entry2.rules ?? []).some((r) => r.key === "MartialProficiency")) continue;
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
var SUBCLASS_DEDICATIONS = {
  "racket:racket-10": { dedication: "feat:feat-7232", source: "War of Immortals pg. 58" },
  "doctrine:doctrine-6": { dedication: "feat:feat-7505", source: "Divine Mysteries pg. 272" },
  "innovation:innovation-4": { dedication: "feat:feat-7958", source: "Battlecry! pg. 64" },
  "way:way-5": { dedication: "feat:feat-3267", source: "Guns & Gears pg. 140" },
  "way:way-11": { dedication: "feat:feat-8772", source: "Guns & Gears pg. 140" }
};
var UNCALCULATED_VARIANTS = [
  ["pwl", "Proficiency without Level", "GM Core pg. 85"],
  ["dualClass", "Dual-Class PCs", "Gamemastery Guide pg. 192"],
  ["gradualBoosts", "Gradual Ability Boosts", "Gamemastery Guide pg. 182"]
];
var BARDIC_LORE = /* @__PURE__ */ new Set(["feat:feat-4573", "feat:feat-179"]);
var SUBCLASS_PROFICIENCIES = {
  "racket:racket-7": [{ target: "medium", rank: 1 }]
};
var DOCTRINE_SUPPLEMENT = {
  "doctrine:doctrine-5": [{ level: 13, requires: "divine defense", proficiencies: [{ target: "light", rank: 2 }, { target: "medium", rank: 2 }] }]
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
  const state = relinkCustomFeats(input, baseCtx.rules);
  const compiled = compileSnapshot(state, baseCtx);
  const featEligibility = featHistory(
    compiled.taken,
    compiled.featChildren,
    state,
    compiled.warnings,
    (at) => compileSnapshot({ ...at, inventory: [], formulas: [], companions: [] }, baseCtx),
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
  const background = rules.get(state.origin.background);
  const baseClass = rules.get(state.class.id);
  const choice = state.choices[CLASS_ARCHETYPE];
  const archetypeId = selectedClassArchetype(choice, baseClass);
  const spec = archetypeId ? CLASS_ARCHETYPES[archetypeId] : void 0;
  const archetype = rules.get(archetypeId);
  const cls = adjustedClass(baseClass, archetypeId);
  if (archetypeId) {
    used.add(CLASS_ARCHETYPE);
    if (archetype) sourceWarnings(archetype, ctx, CLASS_ARCHETYPE, warnings);
  }
  const missing = (id2, entry2, key, label2) => {
    if (!id2) pending.push({ key, label: label2, level: 1, missing: 1 });
    else if (!entry2) warnings.push({ code: "ENTRY_NOT_FOUND", level: "error", ref: key, message: tr(`${label2}: n\xE3o est\xE1 no cat\xE1logo atual (${id2}).`, `${label2}: not in the current catalog (${id2}).`) });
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
  const has = /* @__PURE__ */ new Set();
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
  for (const ref of c?.features ?? []) {
    const entry2 = ref.id ? rules.get(ref.id) : void 0;
    features.push({ level: ref.level, name: ref.name, id: ref.id });
    if (ref.level > level) continue;
    has.add(ref.name.toLowerCase());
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
    for (const note of handled ? [] : (entry2.unsupported ?? []).filter((u) => u.startsWith("proficiency:") && !coveredByCustomUpgrade(u.slice(12), customUpgrades))) {
      warnings.push({ code: "UNSUPPORTED_EFFECT", level: "info", ref: "class", message: effectMessage(entry2.name, note.slice(13)) });
    }
    for (const rule of entry2.rules ?? []) {
      const feat = grantedFeat(rule, rules, missingRefs);
      if (feat) awarded.push({ entry: feat, level: ref.level, source: entry2.name });
    }
  }
  if (archetypeId === WAR_MAGE) {
    upgrade("martial", proficiency.attacks.simple ?? 0);
    if (level >= 11) for (const target of ["light", "medium", "unarmored"]) upgrade(target, 2);
    const shieldBlock = rules.get("feat:feat-5212");
    if (shieldBlock) awarded.push({ entry: shieldBlock, level: 1, source: "War Magic" });
    else warnings.push({ code: "ENTRY_NOT_FOUND", level: "warn", ref: CLASS_ARCHETYPE, message: tr("Shield Block ainda n\xE3o foi carregado.", "Shield Block has not loaded yet.") });
  }
  const grant = (id2, at, source) => {
    const entry2 = rules.get(id2);
    if (entry2) awarded.push({ entry: entry2, level: at, source });
    else warnings.push({ code: "ENTRY_NOT_FOUND", level: "warn", ref: CLASS_ARCHETYPE, message: tr(`${source}: talento concedido fora das listas carregadas (${id2}).`, `${source}: granted feat not in the loaded lists (${id2}).`) });
  };
  if (archetypeId === RUNELORD) grant(ADVANCED_SCHOOL_SPELL, 8, "Runelord");
  if (archetypeId === PALATINE_DETECTIVE) grant(QUICK_IDENTIFICATION, 1, "Esoterica");
  const classChoices = classChoiceSlots(cls, ctx.classOptions ?? []).map((slot) => {
    const raw = state.choices[slot.key];
    const fixed = spec?.subclass.startsWith(slot.type + ":") ? spec.subclass : void 0;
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
        has.add(entry2.name.toLowerCase());
        for (const p2 of SUBCLASS_PROFICIENCIES[entry2.id] ?? []) upgrade(p2.target, p2.rank);
        if (slot.type === "doctrine") {
          if (entry2.doctrine?.steps?.length) {
            for (const stepDef of entry2.doctrine.steps) if (stepDef.level <= level) for (const p2 of stepDef.proficiencies) upgrade(p2.target, p2.rank);
            for (const extra of DOCTRINE_SUPPLEMENT[entry2.id] ?? []) {
              if (extra.level <= level && has.has(extra.requires)) for (const p2 of extra.proficiencies) upgrade(p2.target, p2.rank);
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
        has.add(entry2.name.toLowerCase());
      }
    }
    if (ctx.mesaRules?.variants.mythic.progression === "trials") {
      warnings.push({ code: "VARIANT_UNSUPPORTED", level: "warn", ref: "mythic-calling", message: tr(
        "Progress\xE3o m\xEDtica por prova\xE7\xF5es (War of Immortals Alternate Mythic Rules pg. 3): o Criador abre os talentos m\xEDticos por n\xEDvel; deixe vazios os das prova\xE7\xF5es que ainda n\xE3o vieram.",
        "Mythic progression by trials (War of Immortals Alternate Mythic Rules pg. 3): the Builder opens mythic feats by level; leave empty the ones for trials not yet completed."
      ) });
    }
  }
  for (const [type, owner] of Object.entries(UNCOUNTED_CHOICE_TYPES)) {
    if ((archetypeId === WAR_MAGE || archetypeId === RUNELORD) && type === "arcane-thesis") continue;
    if (cls && owner.toLowerCase() === cls.name.toLowerCase()) {
      warnings.push({ code: "UNSUPPORTED_CHOICE", level: "info", ref: "class", message: tr(`Escolhas de ${type} ainda n\xE3o entram no Criador: anote \xE0 parte.`, `${type} choices are not in the Builder yet: note them separately.`) });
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
  const picked = saveChoices.filter((s) => s.level <= level && s.chosen);
  if (picked.length >= 2 && picked[0].chosen === picked[1].chosen) {
    warnings.push({ code: "SAVE_CHOICE_REPEAT", level: "warn", ref: picked[1].key, message: tr(`${picked[1].label}: escolha uma salvaguarda diferente da primeira (Player Core 2 pg. 114).`, `${picked[1].label}: choose a different save than the first (Player Core 2 pg. 114).`) });
  }
  if (picked.length >= 3 && !picked.slice(0, 2).some((s) => s.chosen === picked[2].chosen)) {
    warnings.push({ code: "SAVE_CHOICE_REPEAT", level: "warn", ref: picked[2].key, message: tr(`${picked[2].label}: precisa ser uma das duas j\xE1 escolhidas (Player Core 2 pg. 114).`, `${picked[2].label}: must be one of the two already chosen (Player Core 2 pg. 114).`) });
  }
  for (const entry2 of [ancestry, heritage]) if (entry2?.rules?.length) awarded.push({ entry: entry2, level: 1, source: entry2.name });
  for (const name of background?.background?.feats ?? []) {
    const feat = rules.byName(name, "feat");
    if (feat) awarded.push({ entry: feat, level: 1, source: background.name });
    else warnings.push({ code: "ENTRY_NOT_FOUND", level: "info", ref: "background", message: tr(`Talento do background fora das listas carregadas: ${name}.`, `Background feat not in the loaded lists: ${name}.`) });
  }
  const subclassTrained = classChoices.filter((c2) => c2.level === 1 && c2.chosen).flatMap((c2) => {
    const entry2 = rules.get(c2.chosen) ?? c2.options.find((o) => o.id === c2.chosen);
    if (c2.type === "eidolon" && entry2) {
      const companion = state.companions.find((pet) => pet.kind === "eidolon");
      const choices = { tradition: state.choices["spell-tradition"], ...companion?.choices };
      return eidolonGrantedSkills(entry2.id, choices, entry2.name).map((skill) => ({ ref: `skill:${skill}`, source: entry2.name }));
    }
    const fixed = subclassSkill(entry2);
    if (fixed) return [{ ref: `skill:${fixed}`, source: entry2.name }];
    return (entry2?.rules ?? []).flatMap((r2) => {
      const path = typeof r2.path === "string" ? /^system\.skills\.([a-z]+)\.rank$/.exec(r2.path) : null;
      return r2.key === "ActiveEffectLike" && r2.mode === "upgrade" && r2.value === 1 && path && !r2.predicate && !r2.situational ? [{ ref: `skill:${path[1]}`, source: entry2.name }] : [];
    });
  });
  const deityFeature = (cls?.class?.features ?? []).some((f) => f.level <= level && /^deity\b/i.test(f.name));
  const deity = rules.get(state.origin.deity);
  const customDeity = state.origin.deity?.startsWith("custom:") ? state.origin.custom?.deity : void 0;
  if (state.origin.deity && !deity && !customDeity) warnings.push({ code: "ENTRY_NOT_FOUND", level: "error", ref: "class-deity", message: tr(`Divindade: n\xE3o est\xE1 no cat\xE1logo atual (${state.origin.deity}).`, `Deity: not in the current catalog (${state.origin.deity}).`) });
  if (deityFeature) {
    if (!state.origin.deity) pending.push({ key: "class-deity", label: tr("Divindade", "Deity"), level: 1, missing: 1 });
    if (deity?.deity?.skill) subclassTrained.push({ ref: `skill:${deity.deity.skill}`, source: deity.name });
    if (customDeity?.skill) subclassTrained.push({ ref: `skill:${customDeity.skill}`, source: customDeity.name });
    if (customDeity) warnings.push({ code: "CUSTOM_DEITY", level: "info", ref: "class-deity", message: tr(
      `${customDeity.name}: divindade da mesa. O Criador usa a per\xEDcia divina e a arma favorita informadas; a fonte divina, a santifica\xE7\xE3o e os dom\xEDnios ficam por conta da mesa.`,
      `${customDeity.name}: table deity. The Builder uses the divine skill and favored weapon given; the divine font, sanctification and domains are up to the table.`
    ) });
  }
  const sanctification = deity?.deity?.sanctification;
  if (deity && state.origin.sanctification && !(sanctification?.options ?? []).includes(state.origin.sanctification)) {
    warnings.push({ code: "SANCTIFICATION", level: "warn", ref: "class-deity", message: tr(`${deity.name} n\xE3o permite essa santifica\xE7\xE3o.`, `${deity.name} doesn't allow that sanctification.`) });
  }
  const flags = variantFlags(state, ctx.mesaRules);
  for (const [key, name, source] of UNCALCULATED_VARIANTS) {
    if (!(state.options.variants?.[key] ?? ctx.mesaRules?.variants[key])) continue;
    warnings.push({ code: "VARIANT_UNSUPPORTED", level: "warn", ref: "mesa", message: tr(
      `${name} (${source}) est\xE1 ligada, mas o Criador n\xE3o a calcula: os n\xFAmeros saem sem ela.`,
      `${name} (${source}) is on, but the Builder doesn't calculate it: numbers come out without it.`
    ) });
  }
  const slots = featSlots(cls, flags);
  const dedicationSlot = slots.find((s) => s.key === "class-feat-2");
  if (dedicationSlot && spec) {
    dedicationSlot.requiredFeat = spec.dedication;
    const pick = state.choices[dedicationSlot.key];
    if (level >= 2 && pick && (!("id" in pick) || pick.id !== spec.dedication)) {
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
      const pick = state.choices[dedicationSlot.key];
      if (level >= 2 && pick && (!("id" in pick) || (rules.get(pick.id)?.id ?? pick.id) !== want)) {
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
  const sources = [
    ...[["heritage", heritage], ["ancestry", ancestry]].flatMap(([key, e]) => e && typeof e !== "string" ? [{ key, level: 1, entry: e }] : []),
    ...slots.map(({ key, level: at }) => {
      const c2 = state.choices[key];
      return { key, level: at, entry: c2 && "id" in c2 ? rules.get(c2.id) : void 0 };
    }),
    // A ordem que a Druid Dedication escolhe (filha do slot) treina a perícia dela.
    ...slots.flatMap(({ key, level: at }) => Object.entries(state.choices).flatMap(([k, c2]) => {
      const e = k.startsWith(`${key}/choice:`) && "id" in c2 ? rules.get(c2.id) : void 0;
      return e && subclassSkill(e) ? [{ key: k, level: at, entry: e }] : [];
    }))
  ];
  const featTrained = sources.flatMap(({ key, level: at, entry: entry2 }) => {
    if (at > level || !entry2) return [];
    const featLore = entry2 ? featLoreGrant(entry2) : void 0;
    if (featLore) return [{ ref: "", level: at, source: entry2.name, loreKey: `${key}/choice:lore`, increases: featLore.increases }];
    const order = subclassSkill(entry2);
    if (order) return [{ ref: `skill:${order}`, level: at, source: entry2.name, swapKey: `${key}/choice:swap-${order}` }];
    return (entry2?.rules ?? []).flatMap((r2) => {
      if (r2.key !== "ActiveEffectLike" || r2.mode !== "upgrade" || r2.predicate || r2.situational || typeof r2.path !== "string") return [];
      const paired = /^system\.skills\.\{item\|flags\.system\.rulesSelections\.([A-Za-z]+)\.skill\}\.rank$/.exec(r2.path)?.[1];
      if (paired && r2.value === `{item|flags.system.rulesSelections.${paired}.rank}`) {
        const picked3 = state.choices[`${key}/choice:${paired}`];
        return picked3 && "value" in picked3 ? [{ ref: `skill:${picked3.value}`, level: at, source: entry2.name, expertIfTrained: true }] : [];
      }
      if (r2.value !== 1) return [];
      const fixed = /^system\.skills\.([a-z]+)\.rank$/.exec(r2.path)?.[1];
      const flag = /^system\.skills\.\{item\|flags\.system\.rulesSelections\.([A-Za-z]+)\}\.rank$/.exec(r2.path)?.[1];
      const picked2 = flag ? state.choices[`${key}/choice:${flag}`] : void 0;
      const skill = fixed ?? (picked2 && "value" in picked2 ? picked2.value : void 0);
      const dedication = (entry2.traits ?? []).some((t) => t.toLowerCase() === "dedication") || entry2.type === "heritage" || entry2.type === "ancestry";
      return skill ? [{ ref: `skill:${skill}`, level: at, source: entry2.name, ...dedication ? { swapKey: `${key}/choice:swap-${skill}` } : {} }] : [];
    });
  });
  const skills = compileSkills(state, background, cls, attrs.intAt1, attrs.intGains, cls?.class?.skillIncreaseLevels ?? [], pending, warnings, archetypeId, subclassTrained, featTrained);
  for (const s of skills.slots) used.add(s.key);
  const ancestryTraits = [
    ancestry?.name,
    ...heritage && !heritage.heritage?.ancestry ? [heritage.name, versatileParent(heritage.name)] : [],
    ...adoptedAncestries(state, (id2) => {
      const e = rules.get(id2);
      return e?.type === "ancestry" ? e : void 0;
    })
  ].filter((t) => !!t);
  const prereqContext = () => ({
    level,
    className: cls?.name,
    ancestryName: ancestry?.name,
    heritageName: heritage?.name,
    has,
    known: (name) => !!rules.byName(name, "feat") || (c?.features ?? []).some((f) => f.name.toLowerCase() === name),
    skillRank: (s) => skills.result.rank[s],
    loreRank: (l) => skills.result.lores.find((x) => x.key === `lore:${l.replace(/\s+/g, "-")}`)?.rank ?? 0,
    stat: { perception: proficiency.perception, fortitude: proficiency.fortitude, reflex: proficiency.reflex, will: proficiency.will },
    attribute: mod,
    deity: state.origin.deity
  });
  const feats = compileFeats(state, slots, rules, { level, className: cls?.name, ancestryTraits, awarded, has, missing: missingRefs }, warnings);
  if (flags.mythic) mythicDestinyWarnings(state, feats.taken, level, warnings);
  const classDedications = feats.taken.filter((t) => t.kind !== "granted" && ["class", "dedication", "archetype"].every((x) => (t.entry.traits ?? []).some((y) => y.toLowerCase() === x)));
  for (const t of classDedications.filter((t2) => t2.slot !== "class-feat-2")) {
    warnings.push({ code: "CLASS_ARCHETYPE_SLOT", level: "warn", ref: t.slot, message: tr(
      `${t.entry.name}: dedica\xE7\xE3o de arqu\xE9tipo de classe, vai no talento de classe do n\xEDvel 2 (Core Rulebook pg. 219).`,
      `${t.entry.name}: class archetype dedication, it goes in the 2nd-level class feat (Core Rulebook pg. 219).`
    ) });
  }
  for (const t of classDedications.filter((t2) => !Object.values(CLASS_ARCHETYPES).some((a) => a.dedication === t2.entry.id))) {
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
  for (const child of feats.children) {
    used.add(child.key);
    if (!child.chosen) pending.push({ key: child.key, label: child.label, level: child.level, missing: 1 });
  }
  if (archetypeId === RUNELORD) {
    warnings.push({ code: "UNSUPPORTED_EFFECT", level: "info", ref: CLASS_ARCHETYPE, message: tr(
      "Runelord: o v\xEDnculo arcano \xE9 uma polearm ou spear, e a personal rune (cajado com as magias do pecado) n\xE3o entra nas magias; anote \xE0 parte.",
      "Runelord: your arcane bond is a polearm or spear, and the personal rune (a staff with your sin spells) is not in the spell lists; note it separately."
    ) });
  }
  if (archetypeId === PALATINE_DETECTIVE) {
    warnings.push({ code: "UNSUPPORTED_EFFECT", level: "info", ref: CLASS_ARCHETYPE, message: tr(
      "Esoterica: os dois truques inatos (um divino, um oculto) e o treino em ataque e CD de magia (INT) ainda n\xE3o entram nas magias; anote \xE0 parte.",
      "Esoterica: the two innate cantrips (one divine, one occult) and trained spell attack and DC (INT) are not in the spell lists yet; note them separately."
    ) });
  }
  if (archetypeId === BLOODRAGER) {
    warnings.push({ code: "UNSUPPORTED_EFFECT", level: "info", ref: CLASS_ARCHETYPE, message: tr(
      "Aplique na mesa os efeitos de f\xFAria e de Harvest Blood que dependem do alvo.",
      "Apply the target-dependent rage and Harvest Blood effects at the table."
    ) });
  }
  if (featureOwned.length) {
    const slugs = new Set([...has, ...feats.taken.map((t) => t.entry.name.toLowerCase())].map(slugOf));
    for (const o of featureOwned) {
      const target = rankTarget(o.path);
      const value = typeof o.value === "number" ? o.value : Number(o.value);
      if (target && Number.isFinite(value) && ownedPredicate(o.predicate, slugs)) upgrade(target, value);
    }
  }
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
  const ancestryLanguages = ancestry?.ancestry?.languages ?? [];
  const extraLanguages = [];
  if (archetypeId === RUNELORD) extraLanguages.push("Thassilonian");
  for (const t of feats.taken) {
    const l = LANGUAGE_GRANTS[t.entry.name.toLowerCase()];
    if (l) extraLanguages.push(l);
  }
  const granted = new Set([...extraLanguages, ...ancestryLanguages].map((l) => l.toLowerCase()));
  const chosenLanguages = (state.origin.languages ?? []).map((id2) => rules.get(id2)?.name ?? id2);
  const countedLanguages = chosenLanguages.filter((n) => !granted.has(n.toLowerCase()));
  const society = skills.result.rank.society;
  const multilingual = feats.taken.filter((t) => t.entry.name.toLowerCase() === "multilingual").length;
  const languageSlots = skills.languageSlots + (/^human$/i.test(ancestry?.name ?? "") ? 1 : 0) + multilingual * (2 + (society >= 3 ? 1 : 0) + (society >= 4 ? 1 : 0));
  if (ancestry) {
    if (countedLanguages.length < languageSlots) {
      pending.push({ key: "languages", label: tr("Idiomas", "Languages"), level: 1, missing: languageSlots - countedLanguages.length });
    } else if (countedLanguages.length > languageSlots) {
      warnings.push({ code: "LANGUAGE_TOO_MANY", level: "warn", ref: "languages", message: tr(`Idiomas a mais: a regra d\xE1 ${languageSlots} (INT, ancestralidade e talentos; Player Core pg. 89).`, `Too many languages: the rules grant ${languageSlots} (INT, ancestry and feats; Player Core pg. 89).`) });
    }
  }
  for (const id2 of state.origin.languages ?? []) {
    const entry2 = rules.get(id2);
    if (entry2) sourceWarnings(entry2, ctx, "languages", warnings);
  }
  const groupRanks = {};
  for (const def of [...customDefs, ...feats.taken.flatMap((t) => (t.entry.rules ?? []).filter((r2) => r2.key === "MartialProficiency" && !r2.predicate))]) {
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
    if (!plain || !groups.length || !rank) continue;
    for (const g of groups) {
      const cur = groupRanks[g] ?? {};
      cur[cats[0]] = Math.max(cur[cats[0]] ?? 0, rank);
      groupRanks[g] = cur;
    }
  }
  const groupChoices = [];
  for (const ref of c?.features ?? []) {
    const spec2 = GROUP_FEATURES.find((g) => g.name.test(ref.name));
    if (!spec2) continue;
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
  const reached = (re) => (c?.features ?? []).some((f) => f.level <= level && re.test(f.name));
  const specialization = reached(/^greater weapon specialization$/i) ? 2 : reached(/^weapon specialization$/i) ? 1 : 0;
  const abp = flags.abp ? abpAt(level) : null;
  const weaponRanks = {};
  const favored = rules.get(state.origin.deity)?.deity?.favoredWeapon ?? (state.origin.deity?.startsWith("custom:") && state.origin.custom?.deity?.weapon ? [state.origin.custom.deity.weapon] : []);
  if (deityWeaponRank > 0) for (const w of favored) weaponRanks[w.toLowerCase()] = deityWeaponRank;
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
    // Monk Dedication concede a característica Powerful Fist (Player Core 2 pg. 179).
    ...feats.taken.some((t) => t.level <= level && /^monk dedication$/i.test(t.entry.name)) ? ["powerful fist"] : []
  ];
  if (Object.keys(weaponRanks).length) proficiency.weapons = { ...weaponRanks };
  const bulkBonuses = [
    .../^centaur$/i.test(ancestry?.name ?? "") ? [{ label: "Robust", value: BULK_LIMIT_BONUS.robust }] : [],
    ...feats.taken.filter((t) => t.level <= level && BULK_LIMIT_BONUS[t.entry.name.toLowerCase()]).map((t) => ({ label: t.entry.name, value: BULK_LIMIT_BONUS[t.entry.name.toLowerCase()] }))
  ];
  const equipment = compileEquipment(state, rules, {
    level,
    mod,
    attacks: proficiency.attacks,
    groupRanks,
    specialization,
    abp,
    features: strikeFeatures,
    weaponRanks,
    size: ancestrySize,
    bulkBonuses
  }, warnings);
  if (abp && equipment.armor) {
    equipment.armor.potency = abp.defense;
    equipment.armor.resilient = 0;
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
  const checkIds = (ids, ref) => {
    for (const id2 of new Set(ids)) {
      const entry2 = rules.get(id2);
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
  const subclasses = classChoices.filter((slot) => slot.chosen && slot.level <= level).map((slot) => rules.get(slot.chosen)).filter((e) => !!e);
  const spells = (id2) => rules.get(id2);
  const subclassSlots = Object.fromEntries(classChoices.flatMap((slot) => slot.chosen ? [[slot.chosen, slot.key]] : []));
  const casters = compileCasters(state, cls, {
    level,
    keyAttribute,
    mod,
    spellRank: proficiency.spell,
    table: ctx.tables?.spellSlots,
    subclasses,
    subclassSlots,
    deity,
    spells,
    spellByName: (name) => rules.byName(name, "spell"),
    taken: feats.taken.map((t) => t.entry)
  }, pending, warnings, used);
  casters.push(...compileArchetypeCasters(state, feats.taken, {
    level,
    mod,
    keyAttribute,
    spellRank: proficiency.spell,
    classArchetype: archetypeId,
    table: ctx.tables?.spellSlots?.archetype,
    classByName: (n) => rules.byName(n, "class"),
    spells,
    subclassFor: (slot) => feats.taken.find((t) => t.limited && t.slot.startsWith(`${slot}/`))?.entry
  }, pending, warnings, used));
  for (const caster of casters) for (const id2 of [
    ...(caster.granted ?? []).map((g) => g.id),
    ...caster.accessible ?? [],
    ...Object.values(caster.restricted?.optionsByRank ?? {}).flat()
  ]) if (!spells(id2)) missingRefs.add(id2);
  checkSpellChoices(state, casters, (id2) => rules.get(id2), pending, warnings, level);
  const animist = cls?.name === "Animist";
  const attuned = [...new Map(subclasses.filter((e) => e.type === "apparition").map((e) => [e.id, e])).values()];
  const dualInvocation = level >= 9 && subclasses.some((e) => e.type === "practice" && e.name === "Medium");
  const primary = animist ? primaryApparitions(state, attuned, dualInvocation) : [];
  if (animist) {
    used.add(PRIMARY_APPARITION);
    used.add(SECOND_PRIMARY_APPARITION);
    const loreRank = level >= 16 ? 3 : level >= 8 ? 2 : 1;
    for (const e of attuned) for (const name of APPARITIONS[e.aon?.id ?? e.id.split(":")[1]]?.lores ?? []) {
      const key = `lore:${slugOf(name)}`;
      const lore = skills.result.lores.find((l) => l.key === key);
      if (lore) lore.rank = Math.max(loreRank, lore.rank);
      else skills.result.lores.push({ key, name, rank: loreRank });
    }
  }
  const focusSources = [
    // O id do catálogo é `tipo:aon_id`: a característica vale mesmo fora das listas carregadas.
    ...(c?.features ?? []).map((f) => ({ aon: f.id?.split(":")[1], name: f.name, level: f.level })),
    ...classChoices.flatMap((slot) => slot.chosen && slot.type !== "apparition" ? [{ aon: slot.chosen.split(":")[1], name: rules.get(slot.chosen)?.name ?? slot.chosen, level: slot.level, subclass: true }] : []),
    ...feats.taken.filter((t) => t.entry.type !== "apparition").map((t) => ({ aon: t.entry.aon?.id, name: t.entry.name, level: 0 }))
  ];
  const grants = focusGrants(state, focusSources, level, (id2) => rules.get(id2), pending, used, missingRefs);
  for (const e of primary) {
    const vessel = APPARITIONS[e.aon?.id ?? e.id.split(":")[1]]?.vessel;
    if (!vessel) continue;
    const id2 = apparitionSpellId(vessel);
    if (!rules.get(id2)) missingRefs.add(id2);
    if (!grants.granted.some((g) => g.id === id2)) grants.granted.push({ id: id2, from: e.name });
  }
  const focusIds = [...grants.granted.map((g) => g.id), ...Object.values(state.spellcasting.focus?.repertoire ?? {}).flat()];
  const poolExtras = focusPoolExtras(c?.features ?? [], new Set(feats.taken.map((t) => t.entry.name.toLowerCase())), level);
  const focus = { ...compileFocus(focusIds.map((id2) => rules.get(id2)).filter((e) => !!e), level, poolExtras), granted: grants.granted, choices: grants.choices };
  const focusOptions = FOCUS_TRADITION_CHOICE[(cls?.name ?? "").toLowerCase()];
  if (focusOptions && (focus.spells.length || focus.cantrips.length)) {
    used.add("focus-tradition");
    const raw = state.choices["focus-tradition"];
    focus.traditionOptions = focusOptions;
    focus.tradition = raw && "value" in raw && focusOptions.includes(raw.value) ? raw.value : null;
    if (!focus.tradition) pending.push({ key: "focus-tradition", label: tr("Tradi\xE7\xE3o das magias de foco", "Focus spell tradition"), level: 1, missing: 1 });
  }
  if (primary.length) {
    const extra = level >= 15 ? 2 : level >= 7 ? 1 : 0;
    focus.points = Math.min(3, Math.max(focus.points + extra, primary.length));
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
      spells: (id2) => rules.get(id2),
      castingAttribute: casters[0]?.attribute ?? null,
      spellRank: Math.max(proficiency.spell, ...casters.map((x) => x.rank))
    },
    pending,
    warnings,
    used,
    missingRefs
  );
  const part = (label2, value) => ({ label: label2, value });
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
    reflex: stat([p(proficiency.reflex), attrPart("dex"), ...featPart("reflex")]),
    will: stat([p(proficiency.will), attrPart("wis"), ...featPart("will")]),
    perception: stat([p(proficiency.perception), attrPart("wis"), ...featPart("perception")]),
    classDC: cls && keyAttribute ? stat([p(proficiency.classDC), attrPart(keyAttribute)], 10) : null,
    speed: stat([
      ...ancestry?.ancestry?.speed !== void 0 ? [part(tr("Ancestralidade", "Ancestry"), ancestry.ancestry.speed)] : [],
      ...feats.mods.speed ? [part(tr("Talentos", "Feats"), feats.mods.speed)] : [],
      ...equipment.armor?.speedPenalty ? [part(tr("Armadura", "Armor"), equipment.armor.speedPenalty)] : [],
      ...adjust.speed ? [part(tr("Ajuste", "Adjustment"), adjust.speed)] : []
    ])
  };
  const senses = [...ancestry?.ancestry?.senses ?? []];
  for (const sense of feats.mods.senses) if (!senses.some((x) => sense.toLowerCase().startsWith(x.toLowerCase()))) senses.push(sense);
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
    resistances: feats.mods.resistances,
    weaknesses: feats.mods.weaknesses,
    immunities: feats.mods.immunities,
    languages: [.../* @__PURE__ */ new Set([...ancestryLanguages, ...chosenLanguages, ...extraLanguages])],
    languageSlots: languageSlots + chosenLanguages.length - countedLanguages.length,
    keyAttribute,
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
    classChoices,
    saveChoices,
    prereq: {
      ...prereqContext(),
      focusPool: focus.points > 0,
      proficiency: { ...proficiency.attacks, ...proficiency.defenses },
      casting: { any: casters.length > 0, slots: casters.some((x) => x.perDay.slice(1).some((n) => n > 0)), classFeature: casters.some((x) => x.key === "class") },
      senses: [...ancestry?.ancestry?.senses ?? [], ...heritage?.ancestry?.senses ?? [], ...feats.mods.senses]
    },
    ancestryTraits,
    casters,
    innate,
    focus,
    equipment,
    groupChoices,
    skillBonus: feats.mods.skill,
    skillPenalty: armorSkillPenalty(equipment.armor)
  };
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
var spellLists = (byRank2, name) => Object.entries(byRank2 ?? {}).map(([rank, ids]) => ({ spellLevel: Number(rank), list: ids.map(name) })).sort((a, b) => a.spellLevel - b.spellLevel);
function exportBuild(state, compiled, ctx) {
  const rules = withCustom(ctx.rules, state);
  const name = (id2) => rules.get(id2)?.name ?? customLabel(id2) ?? id2;
  const ancestry = rules.get(state.origin.ancestry);
  const heritage = rules.get(state.origin.heritage);
  const background = rules.get(state.origin.background);
  const cls = rules.get(state.class.id);
  const className = cls?.name ?? "";
  const ancestryName = ancestry?.name ?? "";
  const { mod, partial, breakdown } = compiled.attributes;
  const label2 = (list2) => list2.map((a) => ATTR_LABEL3[a]);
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
    if (t.kind === "granted") {
      if (["ancestry", "heritage", "class-feature"].includes(t.entry.type) || t.entry.type !== "feat") continue;
      feats.push([t.entry.name, null, "Awarded Feat", t.level]);
      continue;
    }
    if (t.kind === "child") {
      const parentKey = t.slot.split("/")[0];
      const parent = slotByKey.get(parentKey);
      feats.push([t.entry.name, null, featType(t.entry, void 0, className), t.level, `${t.entry.name}`, "childChoice", parent ? slotLabel(parent, className, ancestryName) : null]);
      continue;
    }
    const choice = state.choices[t.slot];
    const qualifier = choice && "qualifier" in choice && choice.qualifier && !choice.qualifier.startsWith("archetype:") ? choice.qualifier.split(":")[1].replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()) : null;
    const hasChild = compiled.taken.some((x) => x.kind === "child" && x.slot.startsWith(`${t.slot}/`));
    feats.push([t.entry.name, qualifier, featType(t.entry, slot, className), t.level, slot ? slotLabel(slot, className, ancestryName) : "", hasChild ? "parentChoice" : "standardChoice", null]);
  }
  const specials = [
    ...compiled.classFeatures.filter((f) => f.level <= level).map((f) => {
      const save = compiled.saveChoices.find((s) => s.label === f.name && s.chosen);
      return save ? `${f.name} (${save.chosen.charAt(0).toUpperCase()}${save.chosen.slice(1)})` : f.name;
    }),
    ...compiled.classChoices.filter((c) => c.chosen && c.level <= level).map((c) => name(c.chosen)),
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
    const slots = propertyRuneSlots(i.inv.runes?.potency ?? 0, i.inv.material?.id, rules);
    const capacity = relicRuneCapacity(i.inv.relic, state.level, i.base?.item?.armor ? "armor" : void 0, slots, i.inv.runes?.property ?? []);
    return {
      name: i.entry?.name ?? i.name,
      qty: i.qty,
      prof: i.base?.item?.shield ? "shield" : (i.base?.item?.armor?.category ?? "unarmored").toLowerCase(),
      pot: i.inv.runes?.potency ?? 0,
      res: RESILIENT[i.inv.runes?.resilient ?? 0] ?? "",
      mat: i.inv.material ? i.inv.material.grade ? `${name(i.inv.material.id)} (${GRADE_LABEL[i.inv.material.grade]})` : name(i.inv.material.id) : null,
      display: i.inv.customName ?? "",
      worn: !!i.inv.worn,
      runes: [...i.inv.runes?.reinforcing ? [`Reinforcing (${REINFORCING_NAME[i.inv.runes.reinforcing]})`] : [], ...capacity.activeEtched.map(name), ...capacity.activeGifts.map((g) => g.name)],
      grade: ""
    };
  });
  const equipment = eq.items.filter((i) => !i.base?.item?.weapon && !i.base?.item?.armor && !i.base?.item?.shield).map((i, idx) => {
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
    const spellName = (id2) => rules.get(id2)?.name ?? {
      "spell:spell-1554": "Heal",
      "spell:spell-1552": "Harm"
    }[id2] ?? name(id2);
    const prepared = spellLists(c.automaticPrepared ?? choices.prepared, spellName);
    spellcasting[i] = {
      key: c.key,
      ...c.spellbook ? { spellbook: choices.spellbook ?? [] } : {},
      ...c.type === "spontaneous" ? {
        repertoire: choices.repertoire ?? {},
        ...choices.signature !== void 0 ? { signature: choices.signature } : {},
        ...c.signatures !== void 0 || choices.signature !== void 0 ? {
          signatures: (c.signatures ?? []).map(({ id: id2, learnedRank, ranks }) => ({ name: spellName(id2), learnedRank, ranks }))
        } : {}
      } : {}
    };
    const repertoire = c.key === APPARITION_CASTER ? {} : { ...choices.repertoire ?? {} };
    for (const g of c.granted ?? []) {
      const list2 = repertoire[String(g.rank)] ?? [];
      if (!list2.includes(g.id)) repertoire[String(g.rank)] = [...list2, g.id];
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
  const focusTradition = compiled.casters[0]?.tradition ?? cls?.class?.casting?.traditions?.[0] ?? compiled.focus.tradition ?? null;
  const focusAttr = compiled.casters[0]?.attribute ?? compiled.keyAttribute ?? "cha";
  const focus = focusTradition && (compiled.focus.spells.length || compiled.focus.cantrips.length) ? { [focusTradition]: { [focusAttr]: {
    abilityBonus: mod[focusAttr],
    proficiency: (compiled.casters[0]?.rank ?? pr.spell) * 2,
    itemBonus: 0,
    focusCantrips: compiled.focus.cantrips.map((s) => s.name),
    focusSpells: compiled.focus.spells.map((s) => s.name)
  } } } : void 0;
  if (focus && focusTradition) {
    const k = `casting${focusTradition.charAt(0).toUpperCase()}${focusTradition.slice(1)}`;
    proficiencies[k] = Math.max(proficiencies[k] ?? 0, Math.max(compiled.focus.tradition ? 1 : 0, pr.spell) * 2);
  }
  const specialCompanions = compiled.companions.flatMap((c) => c.kind === "eidolon" || c.kind === "construct" ? [{ ...c, kind: c.kind, typeName: c.type ? name(c.type) : void 0, block: compiled.companionRequirements.find((r) => r.activeKey === c.key)?.special?.block }] : []);
  const pets = compiled.companions.filter((c) => c.kind === "animal").map((c) => companionPet(c, (id2) => rules.get(id2)));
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
        ancestryFree: label2(breakdown.ancestryFree),
        ancestryBoosts: label2(breakdown.ancestryBoosts),
        ancestryFlaws: label2(breakdown.ancestryFlaws),
        backgroundBoosts: label2(breakdown.backgroundBoosts),
        classBoosts: label2(breakdown.classBoosts),
        mapLevelledBoosts: Object.fromEntries(Object.entries(breakdown.mapLevelledBoosts).map(([k, v]) => [k, label2(v)]))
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
      const names2 = ["", "trained", "expert", "master", "legendary"];
      for (const [w, r] of Object.entries(compiled.proficiency.weapons ?? {})) if (r > 0) out[names2[r]].push(w.replace(/\b\w/g, (ch) => ch.toUpperCase()));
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
      const percPot = compiled.stats.perception.parts.find((p) => /ABP/.test(p.label))?.value;
      if (percPot) m.Perception = { "Item Bonus": percPot };
      for (const [skill, bonus] of Object.entries(compiled.skillBonus)) if (bonus) m[skill.charAt(0).toUpperCase() + skill.slice(1)] = { "Item Bonus": bonus };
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
    const id2 = owner[key];
    if (!id2) return;
    const next = visit(id2);
    if (next && next !== id2) owner[key] = next;
  }
  const choices = (values) => {
    for (const choice of Object.values(values)) if ("id" in choice) field(choice, "id");
  };
  const list2 = (ids, repeats = false) => {
    if (!ids) return;
    const mapped = ids.map((id2) => visit(id2) ?? id2);
    if (mapped.some((id2, i) => id2 !== ids[i])) ids.splice(0, ids.length, ...repeats ? mapped : new Set(mapped));
  };
  for (const key of ["ancestry", "heritage", "background", "deity"]) {
    field(state.origin, key);
  }
  list2(state.origin.languages);
  field(state.class, "id");
  field(state.class, "dual");
  choices(state.choices);
  for (const item of state.inventory) {
    field(item, "item");
    if (item.material) field(item.material, "id");
    list2(item.runes?.property);
  }
  list2(state.formulas);
  for (const caster of Object.values(state.spellcasting)) {
    list2(caster.signature);
    list2(caster.spellbook);
    for (const rank of Object.values(caster.repertoire ?? {})) list2(rank);
    for (const rank of Object.values(caster.prepared ?? {})) list2(rank, true);
  }
  for (const companion of state.companions) {
    field(companion, "type");
    choices(companion.choices);
  }
}
function chosenRuleIds(state) {
  const ids = /* @__PURE__ */ new Set();
  visitRuleIds(state, (id2) => {
    ids.add(id2);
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
    needs.ancestryName ? `feats/ancestry/${ruleListSlug(needs.ancestryName)}` : null,
    needs.versatileHeritage ? `feats/ancestry/${ruleListSlug(needs.versatileHeritage)}` : null,
    ...[versatileParent(needs.versatileHeritage), ...needs.extraAncestries ?? []].filter((a) => !!a && a !== needs.ancestryName).map((a) => `feats/ancestry/${ruleListSlug(a)}`),
    ...needs.archetypes.map((a) => `feats/archetype/${ruleListSlug(a)}`),
    ...(needs.traditions ?? []).map((t) => `spells/${t}`),
    "spells/focus",
    "spells/rituals",
    ...needs.items ? ITEM_LISTS.map((l) => `items/${l}`) : [],
    ...needs.companions ? ["companions/animal", "companions/familiar"] : []
  ].filter((p) => Boolean(p));
}
function spellTraditions(compiled) {
  const own = [...compiled.casters, ...compiled.innate].map((c) => c.tradition).filter((t) => !!t);
  const open = compiled.innate.some((c) => c.choices.some((x) => x.list && !x.list.tradition && !x.tradition?.options.length));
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
  const list2 = cls?.class?.casting?.traditions ?? [];
  const chosen = state.choices["spell-tradition"];
  const own = list2.length === 1 ? list2 : chosen && "value" in chosen ? [chosen.value] : [];
  return {
    references: [.../* @__PURE__ */ new Set([...chosenRuleIds(state), ...extra.references ?? []])].sort(),
    className: cls?.name,
    ancestryName: anc?.name,
    versatileHeritage: her && !her.heritage?.ancestry ? her.name : void 0,
    extraAncestries: adoptedAncestries(state, (id2) => core.ancestries.find((a) => a.id === id2)),
    mythic: variantFlags(state, mesaRules ?? void 0).mythic,
    archetypes: [...archetypes].sort(),
    items: state.inventory.length > 0 || state.formulas.length > 0 || !!extra.itemsWanted,
    companions: state.companions.length > 0 || !!extra.itemsWanted,
    traditions: [.../* @__PURE__ */ new Set([...own, ...extra.traditions ?? []])].map((t) => t.toLowerCase())
  };
}
async function locate(ids, reader, read) {
  const paths = /* @__PURE__ */ new Set();
  const locations = await reader.read("core/locations");
  for (const id2 of ids) if (locations?.[id2]) paths.add(locations[id2]);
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
    const missing = new Set((needs.references ?? []).filter((id2) => !id2.startsWith("custom:") && !id2.startsWith("mesa:") && !index.get(id2)));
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
    const granted = new Set(compiled.missingRefs.filter((id2) => !grantsTried.has(id2)));
    if (granted.size) {
      for (const id2 of granted) grantsTried.add(id2);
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

// src/pathbuilder/types.ts
function parseFeatEntry(f) {
  if (Array.isArray(f)) {
    return {
      name: String(f[0] ?? ""),
      type: String(f[2] ?? tr("Outro", "Other")),
      level: Number(f[3] ?? 1)
    };
  }
  return {
    name: String(f.name ?? ""),
    type: String(f.type ?? tr("Outro", "Other")),
    level: Number(f.level ?? 1)
  };
}
function parseCharacterJson(json) {
  const obj = json;
  if (!obj || !obj.success || !obj.build) {
    throw new Error(tr('JSON de personagem inv\xE1lido: campo "build" ausente.', 'Invalid character JSON: missing "build" field.'));
  }
  return normalizeBuild(obj.build);
}
var hasSpells = (lists) => Array.isArray(lists) && lists.some((l) => Array.isArray(l?.list) && l.list.length > 0);
function normalizeSpellCasters(build) {
  if (!build.spellCasters?.some((c) => hasSpells(c.prepared))) return build;
  return {
    ...build,
    spellCasters: build.spellCasters.map(
      (c) => hasSpells(c.prepared) && c.spells !== c.prepared ? { ...c, spellbook: c.spellbook ?? c.spells, spells: c.prepared } : c
    )
  };
}
var WEAPON_EXPORT_FIXES = [
  // Longsword +1 striking do Nathaniel: o export dá 18 (10 + Perito 4 + FOR 4); o certo é 19.
  { character: /^nathaniel/i, weapon: "zarroc sheilvean" }
  // i18n-ok: nome
];
function fixWeaponExports(build) {
  const fixes = WEAPON_EXPORT_FIXES.filter((f) => f.character.test(build.name ?? ""));
  if (fixes.length === 0 || !Array.isArray(build.weapons)) return build;
  let changed = false;
  const weapons = build.weapons.map((w) => {
    const label2 = (w.display || w.name || "").trim().toLowerCase();
    if (!fixes.some((f) => f.weapon === label2)) return w;
    const prof = build.proficiencies[w.prof] ?? 0;
    const str = Math.floor(((build.abilities?.str ?? 10) - 10) / 2);
    const expected = build.level + (prof > 0 ? prof : 0) + str + (w.pot || 0);
    if (w.attack !== expected - 1) return w;
    changed = true;
    return { ...w, attack: expected };
  });
  return changed ? { ...build, weapons } : build;
}
var SIZE_SPECIALS = /* @__PURE__ */ new Set(["Tiny", "Small", "Medium", "Large", "Huge", "Gargantuan"]);
function dropSizeSpecials(build) {
  if (!build.specials?.some((s) => SIZE_SPECIALS.has(s))) return build;
  return { ...build, specials: build.specials.filter((s) => !SIZE_SPECIALS.has(s)) };
}
var PATHS = ["Path to Perfection", "Second Path to Perfection", "Third Path to Perfection"];
var SAVE_NAMES = /* @__PURE__ */ new Set(["Fortitude", "Reflex", "Will"]);
function fixPathToPerfection(build) {
  if (!/^monk$/i.test(build.class ?? "") || !build.specials) return build;
  if (build.specials.some((s) => /path to perfection/i.test(s))) return build;
  const allowed = build.level >= 15 ? 3 : build.level >= 11 ? 2 : build.level >= 7 ? 1 : 0;
  let used = 0;
  let changed = false;
  const specials = build.specials.map((s) => {
    if (!SAVE_NAMES.has(s) || used >= allowed) return s;
    changed = true;
    return `${PATHS[used++]} (${s})`;
  });
  return changed ? { ...build, specials } : build;
}
function isAnimistApparitionCaster(build, caster) {
  const index = build.spellCasters?.indexOf(caster) ?? -1;
  return /^animist$/i.test(build.class) && caster.spellcastingType === "spontaneous" && !caster.innate && (build.covil?.spellcasting?.[index]?.key === "class:apparition" || /^(?:animist|apparition)\b/i.test(caster.name));
}
function fixFocusPool(build) {
  if (!build.focusPoints || /^(?:psychic|animist)$/i.test(build.class ?? "")) return build;
  let spells = 0;
  for (const byAttr of Object.values(build.focus ?? {})) {
    for (const group of Object.values(byAttr ?? {})) spells += group?.focusSpells?.length ?? 0;
  }
  const pool = Math.min(3, spells);
  if (spells === 0 || build.focusPoints <= pool) return build;
  return { ...build, focusPoints: pool };
}
var ITEM_RESISTANCES = {
  "arachnid harness": "poison 2"
  // Treasure Vault (Remastered) pg. 14
};
function addItemResistances(build) {
  const have = new Set((build.resistances ?? []).map((r) => String(r).trim().toLowerCase()));
  const add = (build.armor ?? []).filter((a) => a.worn).map((a) => ITEM_RESISTANCES[String(a.name ?? "").trim().toLowerCase()]).filter((r) => !!r && !have.has(r));
  return add.length ? { ...build, resistances: [...build.resistances ?? [], ...add] } : build;
}
function normalizeBuild(build) {
  return addItemResistances(fixFocusPool(fixPathToPerfection(dropSizeSpecials(fixWeaponExports(normalizeSpellCasters(build))))));
}

// src/modules/character-builder/sanitize.ts
var BUILD_SCHEMA = 2;
var MAX_BUILD_BYTES = 64 * 1024;
var ATTRS = ["str", "dex", "con", "int", "wis", "cha"];
var VARIANTS = ["freeArchetype", "ancestralParagon", "abp", "pwl", "dualClass", "gradualBoosts"];
var FEAT_KINDS = ["general", "class", "ancestry", "skill"];
var EFFECT_KINDS = ["resistance", "speed", "hp", "itemBonus", "proficiency", "sense", "language", "innateSpell"];
var HISTORY_KINDS = ["retrain", "override", "gm-grant"];
var COMPANION_KINDS = ["animal", "familiar", "eidolon", "construct", "other"];
var DETAILS = ["age", "gender", "pronouns", "ethnicity", "nationality", "portrait"];
var ID_RE = /^[a-z][a-z-]{0,30}:[a-z0-9][a-z0-9-]{0,60}$/;
var REF_RE = ID_RE;
var SLOT_RE = /^[a-z0-9][a-zA-Z0-9:/_-]{0,95}$/;
var KEY_RE = /^[a-z0-9][a-z0-9:_-]{0,59}$/;
var VERSION_RE = /^[0-9]{4}\.[0-9]{2}\.[0-9]{1,4}$/;
var isObj = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
var text = (v, max) => {
  if (typeof v !== "string") return void 0;
  const t = v.trim();
  return t && t.length <= max ? t : void 0;
};
var int = (v, min, max) => typeof v === "number" && Number.isInteger(v) && v >= min && v <= max ? v : void 0;
var id = (v) => typeof v === "string" && ID_RE.test(v) ? v : void 0;
var attr = (v) => typeof v === "string" && ATTRS.includes(v) ? v : void 0;
var bool = (v) => typeof v === "boolean" ? v : void 0;
function compact(o) {
  const out = {};
  for (const [k, v] of Object.entries(o)) if (v !== void 0) out[k] = v;
  return out;
}
function list(v, max, each) {
  if (!Array.isArray(v)) return void 0;
  const out = [];
  for (const item of v.slice(0, max)) {
    const clean = each(item);
    if (clean !== void 0) out.push(clean);
  }
  return out;
}
function uniq(v, max, each) {
  const out = list(v, max, each);
  return out && [...new Set(out)];
}
function record(v, keyOk, limit, each) {
  if (!isObj(v)) return void 0;
  const out = {};
  let n = 0;
  for (const [k, value] of Object.entries(v)) {
    if (n >= limit) break;
    if (!keyOk(k)) continue;
    const clean = each(value);
    if (clean === void 0) continue;
    out[k] = clean;
    n += 1;
  }
  return out;
}
var levelKey = (k) => /^(?:[1-9]|1[0-9]|20)$/.test(k);
var rankKey = (k) => /^(?:[0-9]|10)$/.test(k);
var nonEmpty = (o) => o && Object.keys(o).length ? o : void 0;
function cleanChoice(v) {
  if (!isObj(v)) return void 0;
  if (v.id !== void 0) {
    const choiceId = id(v.id);
    if (!choiceId) return void 0;
    const qualifier = typeof v.qualifier === "string" && REF_RE.test(v.qualifier) ? v.qualifier : void 0;
    const name = choiceId.startsWith("custom:") ? text(v.name, 80) : void 0;
    return compact({ id: choiceId, qualifier, name });
  }
  if (v.boosts !== void 0) {
    const boosts = list(v.boosts, 6, attr);
    return boosts ? { boosts } : void 0;
  }
  if (v.skills !== void 0) {
    const skills = uniq(v.skills, 20, (s) => typeof s === "string" && REF_RE.test(s) ? s : void 0);
    return skills ? { skills } : void 0;
  }
  if (v.lore !== void 0) {
    const lore = text(v.lore, 60);
    return lore ? { lore } : void 0;
  }
  if (v.value !== void 0) {
    const value = text(v.value, 60);
    return value ? { value } : void 0;
  }
  return void 0;
}
var cleanChoices = (v, limit) => record(v, (k) => SLOT_RE.test(k), limit, cleanChoice) ?? {};
function cleanOptions(v) {
  if (!isObj(v)) return {};
  const variants = record(v.variants, (k) => VARIANTS.includes(k), VARIANTS.length, bool);
  const m = isObj(v.mythic) ? v.mythic : null;
  const mythic = m && typeof m.enabled === "boolean" ? compact({ enabled: m.enabled, startLevel: int(m.startLevel, 1, 20), rank: int(m.rank, 0, 10) }) : void 0;
  return compact({
    variants: variants && Object.keys(variants).length ? variants : void 0,
    mythic,
    legacyRelics: bool(v.legacyRelics),
    separateKits: bool(v.separateKits)
  });
}
var SIZES = ["tiny", "small", "medium", "large", "huge", "gargantuan"];
var DEITY_SKILLS = ["acrobatics", "arcana", "athletics", "crafting", "deception", "diplomacy", "intimidation", "medicine", "nature", "occultism", "performance", "religion", "society", "stealth", "survival", "thievery"];
function cleanCustomOrigin(v) {
  if (!isObj(v)) return void 0;
  const named = (x) => isObj(x) && text(x.name, 80) ? x : null;
  const a = named(v.ancestry);
  const h = named(v.heritage);
  const b = named(v.background);
  const d = named(v.deity);
  const out = compact({
    ancestry: a ? compact({ name: text(a.name, 80), hp: int(a.hp, 0, 20), size: typeof a.size === "string" && SIZES.includes(a.size) ? a.size : void 0, speed: int(a.speed, 0, 120) }) : void 0,
    heritage: h ? { name: text(h.name, 80) } : void 0,
    background: b ? { name: text(b.name, 80) } : void 0,
    deity: d ? compact({ name: text(d.name, 80), skill: typeof d.skill === "string" && DEITY_SKILLS.includes(d.skill) ? d.skill : void 0, weapon: text(d.weapon, 40) }) : void 0
  });
  return Object.keys(out).length ? out : void 0;
}
function cleanOrigin(v) {
  if (!isObj(v)) return {};
  return compact({
    ancestry: id(v.ancestry),
    heritage: id(v.heritage),
    background: id(v.background),
    alternateBoosts: bool(v.alternateBoosts),
    voluntaryFlaws: uniq(v.voluntaryFlaws, 6, attr),
    languages: uniq(v.languages, 30, id),
    deity: id(v.deity),
    sanctification: v.sanctification === "holy" || v.sanctification === "unholy" || v.sanctification === null ? v.sanctification : void 0,
    custom: cleanCustomOrigin(v.custom)
  });
}
function cleanClass(v) {
  if (!isObj(v)) return {};
  return compact({ id: id(v.id), keyAttribute: attr(v.keyAttribute), dual: id(v.dual) });
}
function cleanAdjustment(v) {
  if (!isObj(v) || !isObj(v.effect) || typeof v.effect.kind !== "string" || !EFFECT_KINDS.includes(v.effect.kind)) return void 0;
  const adjId = typeof v.id === "string" && KEY_RE.test(v.id) ? v.id : void 0;
  const label2 = text(v.label, 80);
  const reason = text(v.reason, 200);
  if (!adjId || !label2 || !reason) return void 0;
  const value = typeof v.effect.value === "number" && Number.isFinite(v.effect.value) ? v.effect.value : text(v.effect.value, 60);
  const kind = v.effect.kind;
  return { id: adjId, label: label2, reason, effect: compact({ kind, target: text(v.effect.target, 60), value }) };
}
function cleanManual(v) {
  if (!isObj(v)) return {};
  const override = record(v.attributeOverride, (k) => ATTRS.includes(k), 6, (n) => int(n, -5, 15));
  const extraBoosts = record(v.extraBoosts, levelKey, 20, (b) => list(b, 6, attr));
  const extraSkillIncreases = record(v.extraSkillIncreases, levelKey, 20, (n) => int(n, 0, 10));
  const extraFeatSlots = list(v.extraFeatSlots, 40, (s) => isObj(s) && int(s.level, 1, 20) && typeof s.kind === "string" && FEAT_KINDS.includes(s.kind) ? { level: s.level, kind: s.kind } : void 0);
  const adjustments = list(v.adjustments, 50, cleanAdjustment);
  return compact({
    attributeOverride: nonEmpty(override),
    extraBoosts: nonEmpty(extraBoosts),
    extraSkillIncreases: nonEmpty(extraSkillIncreases),
    extraFeatSlots: extraFeatSlots?.length ? extraFeatSlots : void 0,
    adjustments: adjustments?.length ? adjustments : void 0
  });
}
function cleanRunes(v) {
  if (!isObj(v)) return void 0;
  return nonEmpty(compact({
    potency: int(v.potency, 0, 4),
    striking: int(v.striking, 0, 3),
    resilient: int(v.resilient, 0, 3),
    reinforcing: int(v.reinforcing, 0, 6),
    property: uniq(v.property, 4, id)
  }));
}
function cleanWeaponOptions(v) {
  if (!isObj(v)) return void 0;
  const o = isObj(v.overrides) ? compact({
    attack: int(v.overrides.attack, -20, 60),
    damage: int(v.overrides.damage, -20, 60),
    proficiency: int(v.overrides.proficiency, 0, 4)
  }) : void 0;
  return nonEmpty(compact({
    attackAttribute: attr(v.attackAttribute),
    extraTraits: uniq(v.extraTraits, 10, (t) => text(t, 40)),
    extraDamage: list(v.extraDamage, 6, (t) => text(t, 40)),
    large: bool(v.large),
    increaseDice: bool(v.increaseDice),
    overrides: nonEmpty(o)
  }));
}
var WEAPON_CATEGORIES = ["simple", "martial", "advanced", "unarmed"];
var ARMOR_CATEGORIES = ["unarmored", "light", "medium", "heavy"];
function cleanCustomStats(v) {
  if (!isObj(v)) return void 0;
  const w = isObj(v.weapon) ? v.weapon : null;
  const a = isObj(v.armor) ? v.armor : null;
  const die = w && typeof w.die === "string" && /^d(4|6|8|10|12)$/.test(w.die) ? w.die : void 0;
  const wcat = w && WEAPON_CATEGORIES.includes(w.category) ? w.category : void 0;
  const acat = a && ARMOR_CATEGORIES.includes(a.category) ? a.category : void 0;
  const ac = a ? int(a.ac, 0, 10) : void 0;
  return nonEmpty(compact({
    weapon: w && die && wcat ? compact({ name: text(w.name, 80), die, damageType: text(w.damageType, 20) ?? "", category: wcat, range: int(w.range, 1, 1e3) }) : void 0,
    armor: a && acat && ac !== void 0 ? compact({ category: acat, ac, dexCap: int(a.dexCap, 0, 10) }) : void 0
  }));
}
function cleanPlayerRelic(v) {
  if (!isObj(v)) return void 0;
  return compact({
    id: typeof v.id === "string" && KEY_RE.test(v.id) ? v.id : void 0,
    legacyId: text(v.legacyId, 60),
    aspects: uniq(v.aspects, 32, (a) => text(a, 40)) ?? [],
    gifts: record(v.gifts, (key) => ["1", "5", "9", "13", "17"].includes(key), 5, (g) => text(g, 96)) ?? {},
    levels: nonEmpty(record(v.levels, (key) => ["1", "5", "9", "13", "17"].includes(key), 5, (level) => int(level, 1, 20))),
    allowEtching: bool(v.allowEtching)
  });
}
function cleanInventoryEntry(v) {
  if (!isObj(v)) return void 0;
  const key = typeof v.key === "string" && KEY_RE.test(v.key) ? v.key : void 0;
  const item = id(v.item);
  const qty = int(v.qty, 0, 9999);
  if (!key || !item || qty === void 0) return void 0;
  const mat = isObj(v.material) ? v.material : null;
  const grade = mat && (mat.grade === "low" || mat.grade === "standard" || mat.grade === "high") ? mat.grade : void 0;
  const material = mat && id(mat.id) ? compact({ id: mat.id, grade }) : void 0;
  return compact({
    key,
    item,
    qty,
    container: typeof v.container === "string" && KEY_RE.test(v.container) && v.container !== key ? v.container : void 0,
    worn: bool(v.worn),
    invested: bool(v.invested),
    equipped: bool(v.equipped),
    acquired: v.acquired === "given" ? "given" : "bought",
    runes: cleanRunes(v.runes),
    material,
    weapon: cleanWeaponOptions(v.weapon),
    customName: text(v.customName, 80),
    relic: cleanPlayerRelic(v.relic),
    custom: cleanCustomStats(v.custom)
  });
}
function cleanInventory(v) {
  const entries = list(v, 300, cleanInventoryEntry) ?? [];
  const seen = /* @__PURE__ */ new Set();
  return entries.filter((e) => !seen.has(e.key) && seen.add(e.key));
}
function cleanMoney(v) {
  const m = isObj(v) ? v : {};
  const coin = (n) => int(n, 0, 1e7) ?? 0;
  return { pp: coin(m.pp), gp: coin(m.gp), sp: coin(m.sp), cp: coin(m.cp) };
}
var spellIds = (v) => uniq(v, 80, id);
var byRank = (v) => record(v, rankKey, 11, spellIds);
function cleanCaster(v) {
  if (!isObj(v)) return void 0;
  return compact({
    repertoire: byRank(v.repertoire),
    signature: spellIds(v.signature),
    spellbook: uniq(v.spellbook, 300, id),
    // Preparadas repetem de propósito (várias cópias da mesma magia).
    prepared: record(v.prepared, rankKey, 11, (s) => list(s, 40, id)),
    bonusSlots: record(v.bonusSlots, rankKey, 11, (n) => int(n, 0, 10))
  });
}
function cleanCompanion(v) {
  if (!isObj(v)) return void 0;
  const key = typeof v.key === "string" && KEY_RE.test(v.key) ? v.key : void 0;
  const name = text(v.name, 80);
  if (!key || !name || typeof v.kind !== "string" || !COMPANION_KINDS.includes(v.kind)) return void 0;
  const kind = v.kind;
  return compact({ key, kind, name, type: id(v.type), choices: cleanChoices(v.choices, 100) });
}
function cleanDetails(v) {
  if (!isObj(v)) return {};
  const out = {};
  for (const k of DETAILS) {
    const t = text(v[k], k === "portrait" ? 500 : 80);
    if (t) out[k] = t;
  }
  return out;
}
function cleanHistory(v) {
  return list(v, 100, (h) => {
    if (!isObj(h) || typeof h.kind !== "string" || !HISTORY_KINDS.includes(h.kind)) return void 0;
    const at = typeof h.at === "string" && !Number.isNaN(Date.parse(h.at)) && h.at.length <= 40 ? h.at : void 0;
    const by = text(h.by, 60);
    const note = text(h.note, 200);
    return at && by && note ? { at, by, note, kind: h.kind } : void 0;
  }) ?? [];
}
function migrateBuildState(state) {
  if (state.schema === 1) return { ...state, schema: BUILD_SCHEMA, options: { ...isObj(state.options) ? state.options : {}, legacyRelics: true } };
  return state;
}
function sanitizeBuildState(input) {
  if (!isObj(input)) return null;
  const v = migrateBuildState(input);
  const name = text(v.name, 80);
  if (!name) return null;
  return {
    schema: BUILD_SCHEMA,
    rulesVersion: typeof v.rulesVersion === "string" && VERSION_RE.test(v.rulesVersion) ? v.rulesVersion : "",
    name,
    level: int(v.level, 1, 20) ?? 1,
    xp: int(v.xp, 0, 1e6) ?? 0,
    options: cleanOptions(v.options),
    origin: cleanOrigin(v.origin),
    class: cleanClass(v.class),
    choices: cleanChoices(v.choices, 600),
    manual: cleanManual(v.manual),
    inventory: cleanInventory(v.inventory),
    money: cleanMoney(v.money),
    // Livro de fórmulas: ids de item do catálogo, sem repetir.
    formulas: uniq(v.formulas, 300, id) ?? [],
    spellcasting: record(v.spellcasting, (k) => KEY_RE.test(k), 12, cleanCaster) ?? {},
    companions: list(v.companions, 10, cleanCompanion) ?? [],
    details: cleanDetails(v.details),
    history: cleanHistory(v.history)
  };
}

// src/modules/character-builder/engine/import.ts
var ATTR2 = { Str: "str", Dex: "dex", Con: "con", Int: "int", Wis: "wis", Cha: "cha" };
var STRIKING2 = { "": 0, striking: 1, greaterStriking: 2, majorStriking: 3 };
var RESILIENT2 = { "": 0, resilient: 1, greaterResilient: 2, majorResilient: 3 };
var SIZES2 = ["tiny", "small", "medium", "large", "huge", "gargantuan"];
var customId = (name) => `custom:${name.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "item"}`;
var lower = (list2) => (list2 ?? []).map((a) => ATTR2[a]).filter(Boolean);
function slotKeyFromLabel(label2, className, level) {
  let m = /^Free Archetype (\d+)$/.exec(label2);
  if (m) return `archetype-feat-${m[1]}`;
  m = /^Mythic Feat (\d+)$/.exec(label2);
  if (m) return `mythic-feat-${m[1]}`;
  m = /^(?:Skill Feat|Skill Lessons) (\d+)$/.exec(label2);
  if (m) return `skill-feat-${m[1]}`;
  m = /^General Feat (\d+)$/.exec(label2);
  if (m) return `general-feat-${m[1]}`;
  if (label2 === "Combat Flexibility" || label2 === "Improved Flexibility") return `flexibility-feat-${level}`;
  m = new RegExp(`^${className.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")} Feat (\\d+)$`).exec(label2);
  if (m) return `class-feat-${m[1]}`;
  m = /^Ancestral Paragon Feat (\d+)$/.exec(label2);
  if (m) return `paragon-feat-${m[1]}`;
  m = /^(.+) Feat (\d+)$/.exec(label2);
  if (m) return `ancestry-feat-${m[2]}`;
  return null;
}
function importPathbuilder(b, ctx, opts = {}) {
  const { rules } = ctx;
  const notFound = [];
  const guesses = [];
  const find = (name, type) => {
    if (!name || name === "Not set" || name === "None selected") return void 0;
    const e = rules.byName(name, type) ?? (PATHBUILDER_NAMES[name.toLowerCase()] ? rules.byName(PATHBUILDER_NAMES[name.toLowerCase()], type) : void 0) ?? (b.class && type !== "class" ? rules.byName(`${name} (${b.class})`, type) : void 0);
    if (!e) notFound.push(name);
    return e;
  };
  const ancestry = find(b.ancestry, "ancestry");
  const heritage = find(b.heritage, "heritage");
  const background = find(b.background, "background") ?? (/\(.+\)$/.test(b.background ?? "") ? rules.byName(b.background.replace(/\s*\(.+\)$/, ""), "background") : void 0);
  const valid = (n2) => !!n2 && n2 !== "Not set" && n2 !== "None selected" && n2 !== "None";
  const customOrigin = {};
  const attrs = b.attributes ?? {};
  if (!ancestry && valid(b.ancestry)) {
    const size = String(b.sizeName ?? "").toLowerCase();
    customOrigin.ancestry = { name: b.ancestry, ...attrs.ancestryhp !== void 0 ? { hp: attrs.ancestryhp } : {}, ...SIZES2.includes(size) ? { size } : {}, ...attrs.speed ? { speed: attrs.speed } : {} };
  }
  if (!heritage && valid(b.heritage)) customOrigin.heritage = { name: b.heritage };
  if (!background && valid(b.background)) customOrigin.background = { name: b.background };
  const deityEntry = valid(b.deity) ? find(b.deity, "deity") : void 0;
  if (!deityEntry && valid(b.deity)) customOrigin.deity = { name: b.deity };
  const cls = find(b.class, "class");
  const bd = b.abilities.breakdown;
  const listedFlaws = ancestry?.ancestry?.flaws ?? [];
  const alternate = !!bd && (bd.ancestryBoosts ?? []).length === 0 && (ancestry?.ancestry?.boosts ?? []).some((x) => x !== "free");
  const choices = {};
  if (bd) {
    if (bd.ancestryFree?.length) choices["boosts-ancestry"] = { boosts: lower(bd.ancestryFree) };
    if (bd.backgroundBoosts?.length) choices["boosts-background"] = { boosts: lower(bd.backgroundBoosts) };
    for (const [lvl, list2] of Object.entries(bd.mapLevelledBoosts ?? {})) choices[`boosts-${lvl}`] = { boosts: lower(list2) };
  } else guesses.push("atributos sem mem\xF3ria dos boosts no export");
  const exportedSize = String(b.sizeName ?? "").toLowerCase();
  if (ancestrySizeOptions(ancestry).some((o) => o.size === exportedSize)) choices[ANCESTRY_SIZE] = { value: exportedSize };
  const languages = (b.languages ?? []).filter((l) => l !== "None selected" && !(ancestry?.ancestry?.languages ?? []).includes(l)).map((l) => rules.languages.find((x) => x.name === l || (x.legacyNames ?? []).includes(l))?.id).filter((x) => !!x);
  const parentByLabel = /* @__PURE__ */ new Map();
  for (const f of b.feats) {
    if (!Array.isArray(f)) continue;
    const [name, qualifier, , level, label2, kind] = f;
    if (!label2 || kind === "childChoice" || label2.startsWith("BACKGROUND_")) continue;
    if (label2 === "Heritage Feat") {
      if (heritage) parentByLabel.set(label2, { key: `awarded:${heritage.aon.id}`, entry: heritage });
      continue;
    }
    const key2 = slotKeyFromLabel(label2, b.class, Number(level));
    const entry2 = find(name, "feat");
    if (!key2) continue;
    if (!entry2) {
      if (valid(name)) choices[key2] = { id: customId(name), name: String(name).slice(0, 80) };
      continue;
    }
    const q = qualifier ? `skill:${qualifier.toLowerCase().replace(/[^a-z0-9]+/g, "-")}` : void 0;
    const archetype = entry2.feat?.archetype?.[0];
    choices[key2] = { id: entry2.id, ...q && /^skill:[a-z0-9-]+$/.test(q) ? { qualifier: q } : archetype ? { qualifier: `archetype:${archetype.toLowerCase().replace(/[^a-z0-9]+/g, "-")}` } : {} };
    parentByLabel.set(label2, { key: key2, entry: entry2 });
  }
  for (const f of b.feats) {
    if (!Array.isArray(f) || f[5] !== "childChoice") continue;
    const parentLabel = String(f[6] ?? "");
    const parent = parentByLabel.get(parentLabel);
    const child = rules.byName(String(f[0]), "feat") ?? find(String(f[0]));
    if (!parent || !child) continue;
    const flag = (parent.entry.rules ?? []).find((r) => r.key === "ChoiceSet" && r.choices && typeof r.choices === "object" && !Array.isArray(r.choices))?.flag;
    if (typeof flag === "string") choices[`${parent.key}/choice:${flag}`] = { id: child.id };
    else guesses.push(`escolha filha sem lugar: ${f[0]} (de ${parentLabel})`);
  }
  const specialKeys = new Set((b.specials ?? []).map((sp) => sp.toLowerCase().replace(/^hunter['’]s edge:\s*/, "").replace(/\s+(racket|instinct|methodology|muse|bloodline|order|mystery|patron|school|style|way|research field|doctrine)$/, "")));
  const types = Object.entries(CLASS_CHOICE_TYPES).filter(([, spec]) => spec.className.toLowerCase() === b.class.toLowerCase()).map(([t]) => t);
  for (const type of [...types, "mythic-calling"]) {
    const named = (ctx.classOptions ?? []).filter((o) => o.type === type && (specialKeys.has(o.name.toLowerCase()) || (b.specials ?? []).includes(o.name)));
    const option = named.find((o) => !o.superseded) ?? named[0];
    if (option) choices[`class-choice:${type}`] = { id: option.id };
  }
  const covil = b.covil;
  if (b.class === "Animist") {
    const options = (ctx.classOptions ?? []).filter((o) => o.type === "apparition");
    const vessels = new Set(Object.values(b.focus ?? {}).flatMap((groups) => Object.values(groups)).flatMap((group) => group.focusSpells ?? []).map((name) => rules.byName(name, "spell")?.aon?.id));
    const primary = (o) => vessels.has(`spell-${APPARITIONS[o.aon?.id ?? o.id.split(":")[1]]?.vessel}`);
    const named = options.filter((o) => specialKeys.has(o.name.toLowerCase()) || primary(o));
    const ordered = [...named.filter(primary), ...named.filter((o) => !primary(o))];
    for (let i = 1; i <= 4; i++) {
      const key2 = `class-choice:apparition:${i}`;
      const id2 = covil?.ids ? covil.ids[key2] : ordered[i - 1]?.id;
      if (id2) choices[key2] = { id: id2 };
    }
    const primaries = named.filter(primary);
    for (const [i, key2] of [PRIMARY_APPARITION, SECOND_PRIMARY_APPARITION].entries()) {
      const id2 = covil?.ids ? covil.ids[key2] : primaries[i]?.id;
      if (id2) choices[key2] = { id: id2 };
    }
    if (covil?.ids?.["class-choice:practice"]) choices["class-choice:practice"] = { id: covil.ids["class-choice:practice"] };
  }
  const archetypeId = covil?.ids ? covil.ids[CLASS_ARCHETYPE] : Object.entries(CLASS_ARCHETYPES).find(([id2, spec]) => spec.className === cls?.name && (Object.values(choices).some((c) => "id" in c && c.id === spec.dedication) || id2 === BLOODRAGER && specialKeys.has("bloodrager") || id2 === WAR_MAGE && specialKeys.has("war magic") || id2 === PALATINE_DETECTIVE && specialKeys.has("esoterica") || id2 === RUNELORD && specialKeys.has("school of thassilonian rune magic")))?.[0];
  if (archetypeId && cls && CLASS_ARCHETYPES[archetypeId]?.className === cls.name) {
    choices[CLASS_ARCHETYPE] = { id: archetypeId };
    const fixed = CLASS_ARCHETYPES[archetypeId].subclass;
    const key2 = `class-choice:${fixed.split(":")[0]}`;
    if (covil?.ids?.[key2]) choices[key2] = { id: covil.ids[key2] };
    else if (choices[key2] && "id" in choices[key2] && choices[key2].id === fixed) delete choices[key2];
  }
  if (archetypeId === BLOODRAGER) {
    const caster = b.spellCasters?.find((c) => c.name === "Archetype Bloodrager");
    const slot = Object.keys(choices).find((k) => {
      const c = choices[k];
      return "id" in c && c.id === CLASS_ARCHETYPES[BLOODRAGER].dedication;
    });
    if (slot && (caster?.magicTradition === "arcane" || caster?.magicTradition === "divine")) {
      choices[`${slot}/choice:skill`] = { value: caster.magicTradition === "arcane" ? "arcana" : "religion" };
    }
  }
  for (const sp of b.specials ?? []) {
    const m = /^(Path to Perfection|Second Path to Perfection|Third Path to Perfection) \((Fortitude|Reflex|Will)\)$/.exec(sp);
    const ref = m && cls?.class?.features?.find((x) => x.name === m[1]);
    if (ref) choices[`class-choice:save-${ref.level}`] = { value: m[2].toLowerCase() };
  }
  for (const spec of SAVE_CHOICE_FEATURES) {
    for (const ref of (cls?.class?.features ?? []).filter((x) => spec.name.test(x.name) && x.level <= b.level)) {
      const key2 = `class-choice:save-${ref.level}`;
      if (choices[key2]) continue;
      const taken = new Set(Object.entries(choices).filter(([k]) => k.startsWith("class-choice:save-")).map(([, c]) => "value" in c ? c.value : ""));
      const pick = ["fortitude", "reflex", "will"].filter((s) => !taken.has(s) && (b.proficiencies[s] ?? 0) >= spec.rank * 2).sort((x, y) => (b.proficiencies[y] ?? 0) - (b.proficiencies[x] ?? 0))[0];
      if (pick) {
        choices[key2] = { value: pick };
        guesses.push(`${ref.name}: salvaguarda deduzida da ficha (${pick})`);
      }
    }
  }
  const groupFeatures = (cls?.class?.features ?? []).filter((x) => /^(fighter weapon mastery|weapon legend)$/i.test(x.name) && x.level <= b.level);
  for (const [i, ref] of groupFeatures.entries()) {
    const names2 = i === 0 ? [...b.specificProficiencies?.master ?? [], ...b.specificProficiencies?.legendary ?? []] : b.specificProficiencies?.legendary ?? [];
    const group = names2.map((n2) => rules.byName(n2)?.item?.weapon?.group).find(Boolean);
    if (group) choices[`class-choice:weapon-group-${ref.level}`] = { value: group.toLowerCase() };
    else guesses.push(`${ref.name}: grupo de arma n\xE3o identificado no export`);
  }
  const base2 = {
    schema: 2,
    rulesVersion: "",
    name: b.name,
    level: b.level,
    xp: b.xp ?? 0,
    options: { legacyRelics: b.covil?.legacyRelics ?? true },
    origin: {
      ancestry: ancestry?.id ?? (customOrigin.ancestry ? customId(customOrigin.ancestry.name) : void 0),
      heritage: heritage?.id ?? (customOrigin.heritage ? customId(customOrigin.heritage.name) : void 0),
      background: background?.id ?? (customOrigin.background ? customId(customOrigin.background.name) : void 0),
      ...Object.keys(customOrigin).length ? { custom: customOrigin } : {},
      alternateBoosts: alternate || void 0,
      voluntaryFlaws: lower(bd?.ancestryFlaws).filter((f) => !listedFlaws.includes(f)),
      languages,
      deity: deityEntry?.id ?? (customOrigin.deity ? customId(customOrigin.deity.name) : void 0)
    },
    class: { id: cls?.id, keyAttribute: lower(bd?.classBoosts)[0] ?? b.keyability },
    choices,
    manual: {},
    inventory: [],
    money: { ...b.money },
    formulas: [],
    spellcasting: {},
    companions: [],
    details: (() => {
      const x = b;
      return { ...x.gender && x.gender !== "Not set" ? { gender: x.gender } : {}, ...x.age && x.age !== "Not set" ? { age: String(x.age) } : {} };
    })(),
    history: [{ at: (/* @__PURE__ */ new Date()).toISOString(), by: "import", note: "Importado do Pathbuilder", kind: "override" }]
  };
  if (!b.feats.some((f) => Array.isArray(f) && /^Free Archetype/.test(String(f[4] ?? "")))) base2.options.variants = { ...base2.options.variants, freeArchetype: false };
  if (!b.feats.some((f) => Array.isArray(f) && f[5] !== "childChoice" && /^Ancestral Paragon Feat \d+$/.test(String(f[4] ?? "")))) base2.options.variants = { ...base2.options.variants, ancestralParagon: false };
  const want = Object.fromEntries(SKILL_KEYS.map((s) => [s, Math.round((b.proficiencies[s] ?? 0) / 2)]));
  const children = compileBuild(base2, ctx).featChildren.filter((c) => !choices[c.key]);
  const specialNames = new Set((b.specials ?? []).map((sp) => sp.toLowerCase()));
  for (const k of specialKeys) specialNames.add(k.replace(/\s+innovation$/, ""));
  const sizeName = String(b.sizeName ?? "").toLowerCase();
  if (sizeName) specialNames.add(sizeName);
  const keyByLabel = new Map([...parentByLabel].map(([label2, v]) => [v.key, label2]));
  const qualifierOf = (slotKey) => {
    const label2 = keyByLabel.get(slotKey);
    const row = label2 ? b.feats.find((f) => Array.isArray(f) && f[4] === label2) : void 0;
    return row && typeof row[1] === "string" ? row[1].toLowerCase() : null;
  };
  const usedSpecials = /* @__PURE__ */ new Set();
  for (let pass = 0; pass < 3; pass++) {
    const open = pass === 0 ? children : compileBuild(base2, ctx).featChildren.filter((c) => !choices[c.key]);
    if (!open.length) break;
    for (const child of open) {
      const parts = child.key.split("/choice:");
      const flag = parts[parts.length - 1].toLowerCase();
      const q = parts.length === 2 ? qualifierOf(parts[0]) : null;
      if (child.kind === "feat") {
        const option = (ctx.classOptions ?? []).find((o) => specialNames.has(o.name.toLowerCase()) && flag.includes(o.type.toLowerCase().replace(/-/g, "")));
        if (option) {
          choices[child.key] = { id: option.id };
          continue;
        }
        const named = q ? rules.byName(q, flag === "ancestry" ? "ancestry" : void 0) : void 0;
        if (named && (flag !== "ancestry" || named.type === "ancestry")) {
          choices[child.key] = { id: named.id };
          continue;
        }
        const parentLabel = parts.length === 2 ? keyByLabel.get(parts[0]) : void 0;
        const childRow = parentLabel ? b.feats.find((f) => Array.isArray(f) && f[5] === "childChoice" && f[6] === parentLabel) : void 0;
        const childEntry = childRow ? find(String(childRow[0]), "feat") : void 0;
        if (childEntry) {
          choices[child.key] = { id: childEntry.id };
          continue;
        }
        const traits = (child.filter?.traits ?? []).filter((t) => !t.includes("{"));
        const row = traits.length ? b.feats.find((f) => Array.isArray(f) && Number(f[3]) === child.level && traits.some((t) => String(f[2] ?? "").toLowerCase() === `${t.toLowerCase()} feat`)) : void 0;
        const entry2 = row ? rules.byName(String(row[0]), "feat") : void 0;
        if (entry2) choices[child.key] = { id: entry2.id };
      } else if (child.options?.length) {
        const opts2 = child.options;
        const norm = (x) => x.toLowerCase();
        const byQualifier = q ? opts2.find((o) => norm(o.value) === q || norm(o.value).includes(`.${q}.`) || norm(o.label ?? "") === q) : void 0;
        const labelWords = (o) => (o.label ?? "").split(".").pop().replace(/([a-z])([A-Z])/g, "$1 $2").toLowerCase();
        const bySpecial = byQualifier ? void 0 : opts2.find((o) => !usedSpecials.has(norm(o.value)) && (specialNames.has(norm(o.value)) || specialNames.has(norm(o.label ?? "")))) ?? opts2.find((o) => /^PF2E\./.test(o.label ?? "") && labelWords(o).includes(" ") && [...specialNames].some((n2) => n2.startsWith(labelWords(o))));
        const bySize = sizeName ? opts2.find((o) => /ActorSize/.test(o.label ?? "") && labelWords(o).endsWith(` ${sizeName}`)) : void 0;
        const attrScore = (a) => b.abilities[a] ?? 0;
        const byAttribute = flag === "attribute" && opts2.every((o) => Object.values(ATTR2).includes(o.value)) ? [...opts2].sort((x, y) => attrScore(y.value) - attrScore(x.value))[0] : void 0;
        const pick = byQualifier ?? bySpecial ?? bySize ?? byAttribute ?? (opts2.every((o) => SKILL_KEYS.includes(o.value)) ? opts2.find((o) => want[o.value] >= 1 && !usedSpecials.has(o.value)) : void 0);
        if (pick) {
          usedSpecials.add(norm(pick.value));
          choices[child.key] = { value: pick.value };
          if (!byQualifier && !bySpecial && !bySize) guesses.push(`escolha deduzida da ficha (${byAttribute ? "atributo maior" : "per\xEDcia treinada"}): ${child.key}`);
        }
      }
    }
  }
  const bgOptions = backgroundSkillOptions(background);
  if (bgOptions) {
    const q = /\(([^)]+)\)$/.exec(b.background ?? "")?.[1]?.toLowerCase();
    const pick = bgOptions.find((o) => o === `skill:${q}`) ?? bgOptions.find((o) => want[o.slice(6)] >= 1);
    if (pick) choices["background-skill"] = { skills: [pick] };
    if (pick && !q) guesses.push(`per\xEDcia do background deduzida da ficha: ${pick}`);
  }
  const auto = compileBuild(base2, ctx);
  const have = auto.skills.rank;
  const classSlots = auto.skillSlots.filter((s) => s.key.startsWith("class-skill-"));
  for (const slot of classSlots) {
    const pick = slot.options.find((o) => o.startsWith("skill:") && want[o.slice(6)] >= 1);
    if (pick) choices[slot.key] = { skills: [pick] };
  }
  const trained = new Set(Object.entries(have).filter(([, r]) => r >= 1).map(([k]) => k));
  for (const slot of classSlots) for (const s of choices[slot.key]?.skills ?? []) trained.add(s.slice(6));
  const toTrain = SKILL_KEYS.filter((s) => want[s] >= 1 && !trained.has(s)).map((s) => `skill:${s}`);
  const lores = (b.lores ?? []).map(([n2, bonus]) => ({ ref: skillRef(`${n2} Lore`), rank: Math.round(bonus / 2) })).filter((l) => !auto.skills.lores.some((x) => x.key === l.ref));
  const freeSlots = auto.skillSlots.filter((s) => s.kind === "train" && !s.key.startsWith("class-skill-") && s.key !== "background-skill");
  const queue = [...toTrain, ...lores.filter((l) => l.rank >= 1).map((l) => l.ref)];
  const rankOf = (ref) => lores.find((l) => l.ref === ref)?.rank ?? 0;
  const loreSlots = freeSlots.filter((s) => s.loreOnly).sort((x, y) => Number(x.key.includes("/choice:lore")) - Number(y.key.includes("/choice:lore")));
  for (const slot of loreSlots) {
    const avail = queue.filter((r) => r.startsWith("lore:"));
    const take = (slot.key.includes("/choice:lore") ? [...avail].sort((x, y) => rankOf(y) - rankOf(x)) : avail).slice(0, slot.count);
    for (const r of take) queue.splice(queue.indexOf(r), 1);
    if (take.length) choices[slot.key] = { skills: take };
  }
  const deityTrains = customOrigin.deity && (cls?.class?.features ?? []).some((f) => /^deity\b/i.test(f.name));
  const freeCount = freeSlots.filter((s) => !s.loreOnly).reduce((n2, s2) => n2 + s2.count, 0);
  if (deityTrains && customOrigin.deity) {
    const extra = queue.filter((r) => r.startsWith("skill:"))[freeCount];
    if (extra) {
      customOrigin.deity.skill = extra.slice(6);
      queue.splice(queue.indexOf(extra), 1);
      guesses.push(`per\xEDcia divina de ${customOrigin.deity.name} deduzida da ficha: ${extra.slice(6)}`);
    }
    const classCats = Object.entries(cls?.class?.attacks ?? {}).filter(([, r]) => (r ?? 0) >= 1).map(([k]) => k);
    const favored = b.weapons.find((w) => w.prof && !classCats.includes(w.prof));
    if (favored) {
      customOrigin.deity.weapon = favored.name;
      guesses.push(`arma favorita de ${customOrigin.deity.name} deduzida da ficha: ${favored.name}`);
    }
  }
  for (const slot of freeSlots.filter((s) => !s.loreOnly)) {
    const take = queue.splice(0, slot.count);
    if (take.length) choices[slot.key] = { skills: take };
  }
  const increases = (cls?.class?.skillIncreaseLevels ?? []).filter((l) => l <= b.level);
  const steps = [];
  for (const s of SKILL_KEYS) for (let r = Math.max(2, have[s] + 1); r <= want[s]; r++) steps.push({ ref: `skill:${s}`, to: r });
  for (const l of lores) for (let r = 2; r <= l.rank; r++) steps.push({ ref: l.ref, to: r });
  for (const ref of queue) steps.unshift({ ref, to: 1 });
  const need = /* @__PURE__ */ new Map();
  for (const f of b.feats) {
    if (!Array.isArray(f)) continue;
    const text2 = rules.byName(String(f[0]), "feat")?.prerequisites?.text?.toLowerCase() ?? "";
    for (const m of text2.matchAll(/\b(trained|expert|master|legendary) in ([a-z]+)\b(?! or)/g)) {
      const s = m[2];
      if (!SKILL_KEYS.includes(s)) continue;
      const k = `skill:${s}:${["trained", "expert", "master", "legendary"].indexOf(m[1]) + 1}`;
      need.set(k, Math.min(need.get(k) ?? 99, Number(f[3]) || 99));
    }
  }
  const deadline = (st) => Math.min(99, ...[1, 2, 3, 4].filter((r) => r >= st.to).map((r) => need.get(`${st.ref}:${r}`) ?? 99));
  steps.sort((a, b2) => deadline(a) - deadline(b2) || a.to - b2.to);
  const used = /* @__PURE__ */ new Set();
  const autoSteps = /* @__PURE__ */ new Map();
  const bgAuto = (backgroundLoreGrant(background)?.increases ?? []).filter((l) => l <= b.level).length;
  for (const ref of choices["lore-background"]?.skills ?? []) autoSteps.set(ref, bgAuto);
  for (const slot of loreSlots.filter((s) => s.key.includes("/choice:lore"))) {
    const featAuto = [3, 7, 15].filter((l) => l <= b.level).length;
    for (const ref of choices[slot.key]?.skills ?? []) autoSteps.set(ref, (autoSteps.get(ref) ?? 0) + featAuto);
  }
  for (const step2 of steps) {
    const minLevel = step2.to === 4 ? 15 : step2.to === 3 ? 7 : 1;
    if (step2.to <= 1 + (autoSteps.get(step2.ref) ?? 0)) continue;
    const lvl = increases.find((l) => l >= minLevel && !used.has(l));
    if (lvl === void 0) {
      guesses.push(`aumento sem lugar: ${step2.ref} \u2192 ${step2.to}`);
      continue;
    }
    used.add(lvl);
    choices[`skill-increase-${lvl}`] = { skills: [step2.ref] };
  }
  if (steps.length) guesses.push("ordem dos aumentos de per\xEDcia deduzida (do n\xEDvel mais baixo)");
  let n = 0;
  const key = () => `inv-imp${(n++).toString(36)}`;
  const inventory = [];
  const runeIds = (names2) => (names2 ?? []).filter((r) => !/^reinforcing\b/i.test(r)).map((r) => {
    const all = rules.named(r).filter((x) => /^runes?$/i.test(x.item?.category ?? ""));
    return (all.find((x) => x.item?.price && x.remaster) ?? all.find((x) => x.item?.price) ?? rules.byName(r))?.id;
  }).filter((x) => !!x);
  const reinforcing = (names2) => {
    const m = (names2 ?? []).map((r) => /^Reinforcing(?: Rune)? \((\w+)\)$/i.exec(r)?.[1]).find(Boolean);
    return m ? Math.max(0, REINFORCING_NAME.findIndex((x) => x.toLowerCase() === m.toLowerCase())) : 0;
  };
  const material = (mat) => {
    const m = mat ? /^(.+?)(?: \((Low|Standard|High)-Grade\))?$/.exec(mat) : null;
    if (!m) return void 0;
    const e = rules.named(m[1]).find((x) => /^materials?$/i.test(x.item?.category ?? "") && !x.item?.parent);
    if (!e) {
      notFound.push(mat);
      return void 0;
    }
    return { id: e.id, ...m[2] ? { grade: m[2].toLowerCase() } : {} };
  };
  const nickname = (display, name) => {
    const d = (display ?? "").toLowerCase();
    const n2 = name.toLowerCase();
    return display && !d.includes(n2) && !d.includes(n2.replace(/\s+armor$/, "")) ? display : void 0;
  };
  const LETTER = { B: "Bludgeoning", P: "Piercing", S: "Slashing" };
  const itemByName = (name) => {
    const all = rules.named(name).filter((x) => x.name.toLowerCase() === name.toLowerCase() && x.item && !x.superseded);
    return all.find((x) => x.item?.price && x.remaster) ?? all.find((x) => x.item?.price) ?? all.find((x) => x.remaster) ?? all[0] ?? rules.byName(name);
  };
  const dexMod = Math.floor((b.abilities.dex - 10) / 2);
  const sheetWeapon = /* @__PURE__ */ new Map();
  for (const w of b.weapons ?? []) {
    const e = itemByName(w.name);
    const k = key();
    sheetWeapon.set(k, w);
    const runes = { potency: w.pot || 0, striking: STRIKING2[w.str ?? ""] ?? 0, property: runeIds(w.runes) };
    if (e) {
      inventory.push({ key: k, item: e.id, qty: w.qty || 1, acquired: "given", equipped: true, runes, material: material(w.mat), customName: nickname(w.display, w.name) });
      continue;
    }
    notFound.push(w.name);
    const category = ["simple", "martial", "advanced", "unarmed"].find((c) => c === w.prof) ?? "simple";
    inventory.push({
      key: k,
      item: customId(w.name),
      qty: w.qty || 1,
      acquired: "given",
      equipped: true,
      runes,
      material: material(w.mat),
      customName: nickname(w.display, w.name) ?? w.name,
      custom: { weapon: { name: w.name.slice(0, 80), die: /^d(4|6|8|10|12)$/.test(w.die) ? w.die : "d4", damageType: (LETTER[w.damageType] ?? w.damageType ?? "").slice(0, 20), category } }
    });
  }
  for (const a of b.armor ?? []) {
    const e = itemByName(a.name);
    const runes = { potency: a.pot || 0, resilient: RESILIENT2[a.res ?? ""] ?? 0, reinforcing: reinforcing(a.runes), property: runeIds(a.runes) };
    if (e) {
      const invested = !!a.worn && (e.traits ?? []).includes("Invested");
      inventory.push({ key: key(), item: e.id, qty: a.qty || 1, acquired: "given", worn: !!a.worn, ...invested ? { invested } : {}, runes, material: material(a.mat), customName: nickname(a.display, a.name) });
      continue;
    }
    notFound.push(a.name);
    const category = ["unarmored", "light", "medium", "heavy"].find((c) => c === a.prof);
    const ac = a.worn ? Math.max(0, (b.acTotal?.acItemBonus ?? 0) - (a.pot || 0)) : 0;
    const cap = a.worn && (b.acTotal?.acAbilityBonus ?? dexMod) < dexMod ? b.acTotal.acAbilityBonus : void 0;
    inventory.push({
      key: key(),
      item: customId(a.name),
      qty: a.qty || 1,
      acquired: "given",
      worn: !!a.worn,
      runes,
      customName: a.name,
      ...category ? { custom: { armor: { category, ac, ...cap !== void 0 ? { dexCap: cap } : {} } } } : {}
    });
  }
  for (const [name, qty, ...rest] of b.equipment ?? []) {
    const e = itemByName(name);
    if (!e) {
      notFound.push(name);
      inventory.push({ key: key(), item: customId(name), qty: qty || 1, acquired: "given", customName: name });
      continue;
    }
    inventory.push({ key: key(), item: e.id, qty: qty || 1, acquired: "given", invested: rest.includes("Invested") && (e.traits ?? []).includes("Invested") });
  }
  for (const row of publishedRelics(b)) {
    const offset = row.section === "weapons" ? 0 : b.weapons.length + (row.section === "equipment" ? b.armor.length : 0);
    const item = inventory[offset + row.index];
    if (!item) continue;
    item.relic = { ...row.seed, id: row.key };
    item.customName = row.name;
    if (item.runes) item.runes.property = row.etched;
  }
  const spellcasting = {};
  const spellId = (name) => find(name.replace(/ \(Amped\)$/, ""), "spell")?.id ?? (valid(name) ? customId(name.replace(/ \(Amped\)$/, "")) : void 0);
  const byRank2 = (lists) => Object.fromEntries((lists ?? []).filter((l) => l.list.length).map((l) => [String(l.spellLevel), l.list.map(spellId).filter((x) => !!x)]));
  const roster = b.spellCasters ?? [];
  for (const [index, caster] of roster.entries()) {
    if (caster.innate) continue;
    const meta = b.covil?.spellcasting?.[index];
    const fallbackKey = isAnimistApparitionCaster(b, caster) ? APPARITION_CASTER : caster.name === b.class ? "class" : caster.name === "Cleric Font" ? "class:font" : /^Archetype /.test(caster.name) ? `archetype:${caster.name.slice(10).toLowerCase().replace(/[^a-z0-9]+/g, "-")}` : void 0;
    const key2 = typeof meta?.key === "string" && /^(?:class(?::(?:font|curriculum|apparition))?|archetype:[a-z0-9-]+)$/.test(meta.key) ? meta.key : fallbackKey;
    if (!key2 || key2 === APPARITION_CASTER) continue;
    if (key2 === "class" && (cls?.class?.casting?.traditions.length ?? 0) > 1) {
      choices["spell-tradition"] = { value: caster.magicTradition };
    }
    if (key2.startsWith("archetype:") && /^(?:str|dex|con|int|wis|cha)$/.test(String(caster.ability))) {
      const dedication = find(`${key2.slice(10).replace(/(^|-)([a-z])/g, (_, d, c) => (d ? " " : "") + c.toUpperCase())} Dedication`, "feat");
      if (dedication?.feat?.casting && !dedication.feat.casting.attribute) choices[`spell-attribute-${key2.slice(10)}`] = { value: caster.ability };
    }
    if (key2 === "class:font") {
      const fontSpell = (caster.prepared?.length ? caster.prepared : caster.spells).flatMap((l) => l.list).map((name) => name.toLowerCase()).find((name) => name === "heal" || name === "harm");
      if (fontSpell) choices["class-divine-font"] = { value: fontSpell };
    }
    if (caster.spellcastingType === "spontaneous") {
      spellcasting[key2] = { repertoire: meta?.repertoire ?? byRank2(caster.spells), signature: meta?.signature };
    } else {
      const prepared = byRank2(caster.prepared?.length ? caster.prepared : caster.spells);
      const listed = Object.values(byRank2(caster.spellbook ?? caster.spells)).flat();
      const book = meta?.spellbook ?? (listed.length ? listed : [...new Set(Object.values(prepared).flat())]);
      spellcasting[key2] = { prepared, ...key2 === "class:font" || key2.endsWith(":curriculum") ? {} : { spellbook: book } };
    }
  }
  const focusNames = Object.values(b.focus ?? {}).flatMap((byAttr) => Object.values(byAttr));
  const focusCantrips = focusNames.flatMap((f) => f.focusCantrips ?? []).map(spellId).filter((x) => !!x);
  const vesselIds = b.class === "Animist" ? new Set(Object.values(APPARITIONS).map((a) => `spell:spell-${a.vessel}`)) : /* @__PURE__ */ new Set();
  const focusSpells = focusNames.flatMap((f) => f.focusSpells ?? []).map(spellId).filter((x) => !!x && !vesselIds.has(x));
  if (focusCantrips.length || focusSpells.length) spellcasting.focus = { repertoire: { 0: focusCantrips, 1: focusSpells } };
  const rituals = (b.rituals ?? []).map((r) => find(r, "spell")?.id ?? find(r)?.id).filter((x) => !!x);
  if (rituals.length) spellcasting.rituals = { spellbook: rituals };
  const companions = [];
  for (const p of b.pets ?? []) {
    if (p.type !== "Animal Companion") continue;
    const type = p.animal ? (rules.byName(p.animal, "animal-companion") ?? rules.byName(p.animal, "animal-companion-unique"))?.id : void 0;
    const choices2 = {};
    const addChoice = (key2, name, kind) => {
      const id2 = rules.byName(name, kind)?.id;
      if (id2) choices2[key2] = { id: id2 };
    };
    if (p.mature || p.incredible) choices2.mature = { value: "true" };
    if (p.armor) choices2.barding = { value: p.armor };
    if (p.incredible && p.incredibleType) addChoice("advance-2", p.incredibleType.split(",")[0].trim(), "animal-companion-advanced");
    p.specializations?.forEach((name, i) => addChoice(`specialization-${i + 1}`, name, "animal-companion-specialization"));
    companions.push({ key: `pet-imp${companions.length}`, kind: "animal", name: p.name || p.animal || "Companion", ...type ? { type } : {}, choices: choices2 });
  }
  for (const f of b.familiars ?? []) {
    const abilities = (f.abilities ?? []).map((a) => rules.byName(a)?.id).filter((x) => !!x);
    companions.push({ key: `pet-imp${companions.length}`, kind: "familiar", name: f.name || "Familiar", choices: Object.fromEntries(abilities.map((id2, i) => [`ability-${i + 1}`, { id: id2 }])) });
  }
  const cleanSpellcasting = sanitizeBuildState({ name: base2.name, spellcasting })?.spellcasting ?? {};
  const specialCompanions = Array.isArray(b.covil?.companions) ? b.covil.companions.filter((c) => c && (c.kind === "eidolon" || c.kind === "construct")) : [];
  const cleanCompanions = sanitizeBuildState({ name: base2.name, companions: [...companions, ...specialCompanions] })?.companions ?? [];
  const draft = { ...base2, choices, inventory, spellcasting: cleanSpellcasting, companions: cleanCompanions };
  if (opts.reconcile !== false) reconcileWithSheet(draft, b, ctx, guesses);
  reconcileWeapons(draft, ctx, sheetWeapon, opts.reconcile !== false);
  return {
    state: draft,
    report: { notFound: [...new Set(notFound)].sort(), guesses }
  };
}
var SAVE_KEYS = ["perception", "fortitude", "reflex", "will", "classDC"];
var LABEL = {
  ...SKILL_LABEL,
  ...SAVE_LABEL,
  classDC: tr("CD de classe", "Class DC"),
  simple: tr("Armas simples", "Simple weapons"),
  martial: tr("Armas marciais", "Martial weapons"),
  advanced: tr("Armas avan\xE7adas", "Advanced weapons"),
  unarmed: tr("Ataques desarmados", "Unarmed attacks"),
  unarmored: tr("Sem armadura", "Unarmored"),
  light: tr("Armadura leve", "Light armor"),
  medium: tr("Armadura m\xE9dia", "Medium armor"),
  heavy: tr("Armadura pesada", "Heavy armor"),
  castingArcane: tr("Conjura\xE7\xE3o arcana", "Arcane spellcasting"),
  castingDivine: tr("Conjura\xE7\xE3o divina", "Divine spellcasting"),
  castingOccult: tr("Conjura\xE7\xE3o oculta", "Occult spellcasting"),
  castingPrimal: tr("Conjura\xE7\xE3o primal", "Primal spellcasting")
};
var label = (k) => tr(`${LABEL[k] ?? k} (da Ficha)`, `${LABEL[k] ?? k} (from the Sheet)`);
var CATEGORY_KEYS = ["simple", "martial", "advanced", "unarmed", "unarmored", "light", "medium", "heavy"];
function reconcileWithSheet(state, b, ctx, guesses) {
  const reason = tr("Importado da Ficha Virtual: o Criador ainda n\xE3o calcula isto sozinho", "Imported from the Virtual Sheet: the Builder does not calculate this on its own yet");
  const adjustments = [];
  const add = (id2, label2, kind, target, value) => adjustments.push({ id: `imp-${id2}`.toLowerCase().replace(/[^a-z0-9:_-]+/g, "-").slice(0, 60), label: label2, reason, effect: { kind, target, value } });
  const score = (a) => b.abilities[a] ?? 10;
  for (const g of compileBuild(state, ctx).boostGroups) {
    if (!["boosts-ancestry", "boosts-background"].includes(g.key) || g.chosen.length >= g.count) continue;
    const order = Object.values(ATTR2).filter((a) => !g.fixed.includes(a)).sort((x, y) => score(y) - score(x));
    const picks = [];
    if (g.oneOf && g.options.length) picks.push([...g.options].sort((x, y) => score(y) - score(x))[0]);
    for (const a of order) if (picks.length < g.count && !picks.includes(a) && (g.oneOf || !g.options.length || g.options.includes(a))) picks.push(a);
    state.choices = { ...state.choices, [g.key]: { boosts: picks } };
    guesses.push(`aumentos deduzidos dos atributos da ficha: ${g.key}`);
  }
  for (const c of compileBuild(state, ctx).innate) {
    const source = (b.spellCasters ?? []).find((x) => (x.innate ? x.name.replace(/^Caster /, "") : x.name).toLowerCase() === c.name.toLowerCase() && (x.innate || c.choices.some((choice) => choice.key.startsWith("innate:") && !choice.list?.tradition)));
    if (!source) continue;
    const names2 = source.spells.flatMap((l) => l.list);
    for (const choice of c.choices) {
      const t = choice.tradition;
      if (t && !t.chosen && t.options.includes(source.magicTradition)) {
        state.choices = { ...state.choices, [t.key]: { value: source.magicTradition } };
        if (choice.list) choice.list.tradition = source.magicTradition;
      }
      for (let n = choice.chosen.length; n < choice.count; n++) {
        const key = `${choice.key}:${n}`;
        if (state.choices[key]) continue;
        const pick = names2.map((nm) => ctx.rules.byName(nm, "spell")).find((e) => e && !choice.chosen.includes(e.id) && (!choice.options || choice.options.some((o) => ctx.rules.get(o)?.id === e.id)) && (!choice.list?.tradition || (e.spell?.traditions ?? []).some((t2) => t2.toLowerCase() === choice.list?.tradition)));
        if (!pick) break;
        state.choices = { ...state.choices, [key]: { id: pick.id } };
        choice.chosen.push(pick.id);
      }
    }
  }
  const exportedFocus = new Set(Object.values(b.focus ?? {}).flatMap((byAttr) => Object.values(byAttr)).flatMap((f) => [...f.focusCantrips ?? [], ...f.focusSpells ?? []]).map((n) => n.replace(/ \(Amped\)$/, "").toLowerCase()));
  const sameSpell = (id2) => {
    const e = ctx.rules.get(id2);
    return !!e && (exportedFocus.has(e.name.toLowerCase()) || ctx.rules.named(e.name).some((x) => x.id !== e.id && exportedFocus.has(x.name.toLowerCase())));
  };
  const focusNow = compileBuild(state, ctx).focus;
  const exportedTradition = Object.keys(b.focus ?? {}).find((t) => focusNow.traditionOptions?.includes(t));
  if (exportedTradition && !focusNow.tradition) state.choices = { ...state.choices, "focus-tradition": { value: exportedTradition } };
  for (const fc of focusNow.choices) {
    if (fc.chosen) continue;
    const pick = fc.options.find(sameSpell) ?? fc.options.find((id2) => (ctx.rules.get(id2)?.replaces ?? "") !== "" && [...exportedFocus].some((n) => ctx.rules.byName(n, "spell")?.aon?.id === ctx.rules.get(id2)?.replaces));
    if (pick) state.choices = { ...state.choices, [fc.key]: { id: pick } };
  }
  let out = compileBuild(state, ctx);
  const override = {};
  for (const [short, a] of Object.entries(ATTR2)) {
    const score2 = b.abilities[a];
    if (typeof score2 !== "number") continue;
    const want = Math.floor((score2 - 10) / 2);
    if (out.attributes.mod[a] !== want) override[a] = want;
  }
  if (Object.keys(override).length) state.manual = { ...state.manual, attributeOverride: { ...state.manual.attributeOverride, ...override } };
  out = compileBuild(state, ctx);
  const prof = b.proficiencies;
  for (const s of SKILL_KEYS) {
    const want = Math.round((prof[s] ?? 0) / 2);
    if (want > out.skills.rank[s]) add(`skill-${s}`, label(s), "proficiency", `skill:${s}`, want);
  }
  for (const k of SAVE_KEYS) {
    const want = Math.round((prof[k] ?? 0) / 2);
    if (want > out.proficiency[k]) add(k, label(k), "proficiency", k, want);
  }
  for (const k of CATEGORY_KEYS) {
    const want = Math.round((prof[k] ?? 0) / 2);
    const have = (k in out.proficiency.attacks ? out.proficiency.attacks[k] : out.proficiency.defenses[k]) ?? 0;
    if (want > have) add(k, label(k), "proficiency", k, want);
  }
  const casters = /* @__PURE__ */ new Map();
  for (const c of [...out.casters, ...out.innate]) if (c.tradition) casters.set(c.tradition, Math.max(casters.get(c.tradition) ?? 0, c.rank));
  for (const t of ["arcane", "divine", "occult", "primal"]) {
    const k = `casting${t[0].toUpperCase()}${t.slice(1)}`;
    const want = Math.round((prof[k] ?? 0) / 2);
    if (want > (casters.get(t) ?? 0)) add(k, label(k), "proficiency", k, want);
  }
  const specific = b.specificProficiencies ?? {};
  for (const [rankName2, rank] of [["trained", 1], ["expert", 2], ["master", 3], ["legendary", 4]]) {
    for (const name of specific[rankName2] ?? []) {
      const st = out.equipment.strikes.find((x) => x.name.toLowerCase() === name.toLowerCase() || out.equipment.items.find((i) => i.key === x.key)?.base?.name.toLowerCase() === name.toLowerCase());
      const have = st ? Math.max(0, Math.round(((st.attackParts.find((p) => p.label === "Profici\xEAncia" || p.label === "Proficiency")?.value ?? 0) - out.level) / 2)) : 0;
      if (!st || have < rank) add(`weapon-${name}`, tr(`${name} (da Ficha)`, `${name} (from the Sheet)`), "proficiency", `weapon:${name.toLowerCase()}`, rank);
    }
  }
  if (adjustments.length) state.manual = { ...state.manual, adjustments: [...state.manual.adjustments ?? [], ...adjustments] };
  out = compileBuild(state, ctx);
  const acWant = b.acTotal?.acTotal;
  if (typeof acWant === "number" && acWant > out.stats.ac.total) {
    state.manual = { ...state.manual, adjustments: [
      ...state.manual.adjustments ?? [],
      { id: "imp-ac", label: tr("CA (da Ficha)", "AC (from the Sheet)"), reason, effect: { kind: "itemBonus", target: "ac", value: acWant - out.stats.ac.total } }
    ] };
  }
}
function reconcileWeapons(draft, ctx, sheetWeapon, exact) {
  const strikesOf = (st) => compileBuild(st, ctx).equipment.strikes;
  const strikes = strikesOf(draft);
  for (const inv of draft.inventory) {
    const w = sheetWeapon.get(inv.key);
    const st = strikes.find((x) => x.key === inv.key);
    if (!w || !st) continue;
    if (st.attack !== w.attack) {
      for (const alt of ["dex", "str"]) {
        const tried = strikesOf({ ...draft, inventory: draft.inventory.map((i) => i.key === inv.key ? { ...i, weapon: { ...i.weapon, attackAttribute: alt } } : i) });
        if (tried.find((x) => x.key === inv.key)?.attack === w.attack) {
          inv.weapon = { ...inv.weapon, attackAttribute: alt };
          break;
        }
      }
    }
    const extra = (w.extraDamage ?? []).filter((d) => !st.extraDamage.some((x) => x.toLowerCase() === d.toLowerCase()));
    if (extra.length) inv.weapon = { ...inv.weapon, extraDamage: extra.slice(0, 6).map((d) => d.slice(0, 40)) };
  }
  if (!exact) return;
  const after = strikesOf(draft);
  for (const inv of draft.inventory) {
    const w = sheetWeapon.get(inv.key);
    const st = after.find((x) => x.key === inv.key);
    if (!w || !st) continue;
    const overrides = { ...st.attack !== w.attack ? { attack: w.attack } : {}, ...st.damageBonus !== w.damageBonus ? { damage: w.damageBonus } : {} };
    if (Object.keys(overrides).length) inv.weapon = { ...inv.weapon, overrides: { ...inv.weapon?.overrides, ...overrides } };
  }
}

// src/modules/character-builder/engine/importCatalog.ts
async function importFromCatalog(json, ctx) {
  const b = parseCharacterJson(json);
  const read = async (path) => {
    const raw = await ctx.reader.read(path).catch(() => null);
    return Array.isArray(raw) ? raw : [];
  };
  const [a, h, bg, c, l, cf, ar] = await Promise.all(
    ["core/ancestries", "core/heritages", "core/backgrounds", "core/classes", "core/languages", "core/class-features", "core/archetypes"].map(read)
  );
  const tables = await ctx.reader.read("core/tables").catch(() => null);
  const her = h.find((x) => x.name === b.heritage);
  const dedications = b.feats.map((f) => parseFeatEntry(f).name).filter((n) => / Dedication$/.test(n)).map((n) => n.replace(/ Dedication$/, ""));
  const traditions2 = [...new Set(b.spellCasters.map((x) => x.magicTradition).filter((t) => ["arcane", "divine", "occult", "primal"].includes(t)))];
  const flairNames = new Set(b.feats.filter((f) => Array.isArray(f) && / Feat$/.test(String(f[2] ?? "")) && dedications.some((d) => String(f[2]).toLowerCase() === `${d.toLowerCase()} feat`)).map((f) => String(f[0])));
  const dedicatedClasses = dedications.filter((d) => c.some((x) => x.name.toLowerCase() === d.toLowerCase())).map((d) => `feats/class/${ruleListSlug(d)}`);
  const flair = (await Promise.all(dedicatedClasses.map(read))).flat().filter((e) => flairNames.has(e.name));
  const paths = [
    ...featListPaths({
      className: b.class,
      ancestryName: b.ancestry,
      versatileHeritage: her && !her.heritage?.ancestry ? her.name : void 0,
      mythic: true,
      // Adopted Ancestry: o export traz a ancestralidade adotada como qualificador ("Automaton").
      extraAncestries: b.feats.map((f) => Array.isArray(f) ? f : []).filter((f) => f[0] === "Adopted Ancestry" && typeof f[1] === "string").map((f) => String(f[1])),
      archetypes: dedications.map(ruleListSlug),
      traditions: traditions2
    }),
    ...ITEM_LISTS.map((x) => `items/${x}`),
    "companions/animal",
    "companions/familiar",
    "core/deities"
  ];
  const extra = await Promise.all(paths.map(read));
  const homebrew = ctx.homebrew ?? [];
  const index = buildRulesIndex([a, h, bg, c, l, cf, ...extra, ar, homebrew, flair], l);
  const base2 = { mesaRules: ctx.mesaRules ?? void 0, classOptions: cf, tables: tables ?? void 0 };
  const first = importPathbuilder(b, { rules: index, ...base2 }, { reconcile: false });
  const compiled = await compileFromCatalog(first.state, { reader: ctx.reader, mesaRules: ctx.mesaRules, homebrew });
  const merged = {
    get: (id2) => compiled.index.get(id2) ?? index.get(id2),
    byName: (name, type) => compiled.index.byName(name, type) ?? index.byName(name, type),
    named: (name) => {
      const a2 = compiled.index.named(name);
      return a2.length ? a2 : index.named(name);
    },
    languages: index.languages
  };
  const { state, report } = importPathbuilder(b, { rules: merged, ...base2 });
  return { state, report, className: b.class || null, name: b.name };
}
export {
  compileFromCatalog,
  exportBuild,
  featListPaths,
  importFromCatalog,
  needsOf
};
