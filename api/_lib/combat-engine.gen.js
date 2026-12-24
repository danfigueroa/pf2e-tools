// GERADO por scripts/build-engine.mjs a partir de src/modules/initiative-tracker/serverCombat.ts. Não edite.
/* i18n-ignore-file */
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __esm = (fn, res) => function __init() {
  return fn && (res = (0, fn[__getOwnPropNames(fn)[0]])(fn = 0)), res;
};
var __commonJS = (cb, mod) => function __require() {
  return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));

// <define:import.meta.env>
var define_import_meta_env_default;
var init_define_import_meta_env = __esm({
  "<define:import.meta.env>"() {
    define_import_meta_env_default = {};
  }
});

// vazio:react
var require_react = __commonJS({
  "vazio:react"(exports, module) {
    init_define_import_meta_env();
    module.exports = { createContext: () => ({}), memo: (c) => c, lazy: () => null, forwardRef: (c) => c };
  }
});

// vazio:@supabase/supabase-js
var require_supabase_js = __commonJS({
  "vazio:@supabase/supabase-js"(exports, module) {
    init_define_import_meta_env();
    module.exports = { createContext: () => ({}), memo: (c) => c, lazy: () => null, forwardRef: (c) => c };
  }
});

// src/modules/initiative-tracker/serverCombat.ts
init_define_import_meta_env();

// src/modules/initiative-tracker/autoApply.ts
init_define_import_meta_env();

// src/i18n/index.ts
init_define_import_meta_env();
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
    const env2 = globalThis.process?.env;
    return env2?.PF2E_LANG === "en" ? "en" : "pt";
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

// src/modules/character-viewer/shield.ts
init_define_import_meta_env();

// src/pathbuilder/types.ts
init_define_import_meta_env();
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
    const label = (w.display || w.name || "").trim().toLowerCase();
    if (!fixes.some((f) => f.weapon === label)) return w;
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

// src/modules/character-viewer/shield.ts
var hasFeat = (build, re) => (build.feats ?? []).some((f) => re.test(parseFeatEntry(f).name.trim()));
function shieldItemOf(build) {
  const worn = (build.armor ?? []).find((a) => a.prof === "shield" && a.worn) ?? (build.armor ?? []).find((a) => a.prof === "shield");
  if (!worn) return null;
  const raw = build.acTotal?.shieldBonus;
  const bonus = raw == null ? null : parseInt(String(raw), 10);
  return {
    name: worn.name,
    runes: worn.runes ?? [],
    bonus: Number.isFinite(bonus) ? bonus : null,
    canBlock: hasFeat(build, /^shield block$/i),
    destructive: hasFeat(build, /^destructive block$/i)
  };
}
var REINFORCING = {
  minor: { hardness: 3, hp: 44, bt: 22, max: [8, 64, 32] },
  lesser: { hardness: 3, hp: 52, bt: 26, max: [10, 80, 40] },
  moderate: { hardness: 3, hp: 64, bt: 32, max: [13, 104, 52] },
  greater: { hardness: 5, hp: 80, bt: 40, max: [15, 120, 60] },
  major: { hardness: 5, hp: 84, bt: 42, max: [17, 136, 68] },
  supreme: { hardness: 7, hp: 108, bt: 54, max: [20, 160, 80] }
};
function reinforcingOf(runes) {
  for (const rune of runes) {
    const m = /reinforcing\s*\(?\s*(minor|lesser|moderate|greater|major|supreme)/i.exec(rune);
    if (m) return REINFORCING[m[1].toLowerCase()];
  }
  return null;
}
function shieldStats(item, aon) {
  if (!aon) return null;
  let { hardness, hp, bt } = aon;
  const rune = aon.specific ? null : reinforcingOf(item.runes);
  if (rune) {
    hardness = Math.min(rune.max[0], hardness + rune.hardness);
    hp = Math.min(rune.max[1], hp + rune.hp);
    bt = Math.min(rune.max[2], bt + rune.bt);
  }
  if (item.runes.some((r) => /^blessed shield \(\+1/i.test(r))) hardness += 1;
  return {
    name: item.name,
    bonus: item.bonus ?? aon.bonus,
    hardness,
    maxHp: hp,
    bt,
    canBlock: item.canBlock,
    destructive: item.canBlock && !!item.destructive
  };
}
var isBroken = (hp, stats) => hp <= stats.bt;
var isDestroyed = (hp) => hp <= 0;
function raisedBonus(stats, hp, raised) {
  if (!stats || !raised || isBroken(hp, stats)) return 0;
  return stats.bonus;
}
function blockSplit(damage, hardness, destructive) {
  const dmg = Math.max(0, Math.floor(damage));
  const h = Math.max(0, hardness);
  const absorbed = Math.min(dmg, destructive ? 2 * h : h);
  return {
    absorbed,
    toCreature: dmg - absorbed,
    toShield: Math.max(0, (destructive ? 2 * dmg : dmg) - h)
  };
}
function shieldBlock(damage, stats, hp, destructive = false) {
  const useDestructive = destructive && stats.destructive;
  const { absorbed, toCreature, toShield } = blockSplit(damage, stats.hardness, useDestructive);
  const hpAfter = Math.max(0, hp - toShield);
  return {
    absorbed,
    toCreature,
    toShield,
    hpBefore: hp,
    hpAfter,
    broke: !isBroken(hp, stats) && isBroken(hpAfter, stats),
    destroyed: hp > 0 && hpAfter === 0,
    destructive: useDestructive
  };
}
var canBlockNow = (stats, hp, raised) => !!stats && stats.canBlock && raised && !isBroken(hp, stats);
var BLOCKABLE_TYPES = /* @__PURE__ */ new Set(["bludgeoning", "piercing", "slashing", "physical", "untyped"]);
function sanitizeShield(raw) {
  if (!raw || typeof raw !== "object") return null;
  const s = raw;
  const hp = typeof s.hp === "number" && Number.isFinite(s.hp) ? Math.max(0, Math.floor(s.hp)) : null;
  return { hp, raised: !!s.raised };
}

// src/modules/initiative-tracker/damage.ts
init_define_import_meta_env();

// src/modules/initiative-tracker/defenses.ts
init_define_import_meta_env();

// src/modules/transformation-statblock/i18n.ts
init_define_import_meta_env();
var LABELS = {
  perception: tr("Percep\xE7\xE3o", "Perception"),
  languages: tr("Idiomas", "Languages"),
  skills: tr("Per\xEDcias", "Skills"),
  ac: tr("CA", "AC"),
  fort: "Fort",
  ref: "Ref",
  will: tr("Von", "Will"),
  hp: tr("PV", "HP"),
  tempHp: tr("PV tempor\xE1rios", "temporary HP"),
  immunities: tr("Imunidades", "Immunities"),
  resistances: tr("Resist\xEAncias", "Resistances"),
  weaknesses: tr("Fraquezas", "Weaknesses"),
  speed: tr("Deslocamento", "Speed"),
  melee: tr("Corpo a corpo", "Melee"),
  ranged: tr("\xC0 dist\xE2ncia", "Ranged"),
  damage: tr("Dano", "Damage"),
  athletics: tr("Atletismo", "Athletics"),
  duration: tr("Dura\xE7\xE3o", "Duration"),
  traditions: tr("Tradi\xE7\xF5es", "Traditions"),
  level: tr("N\xEDvel", "Level"),
  creature: tr("Criatura", "Creature"),
  // Usados pelo bloco de criatura da AON (módulo de escalar monstro).
  items: tr("Itens", "Items"),
  senses: tr("Sentidos", "Senses"),
  recallKnowledge: tr("Rememorar Conhecimento", "Recall Knowledge"),
  source: tr("Fonte", "Source")
};
var ABILITY_ABBR = {
  strength: tr("For", "Str"),
  dexterity: tr("Des", "Dex"),
  constitution: "Con",
  intelligence: "Int",
  wisdom: tr("Sab", "Wis"),
  charisma: tr("Car", "Cha")
};
var DAMAGE_TYPES = {
  bludgeoning: "contundente",
  piercing: "perfurante",
  slashing: "cortante",
  acid: "\xE1cido",
  cold: "frio",
  electricity: "eletricidade",
  fire: "fogo",
  sonic: "s\xF4nico",
  force: "for\xE7a",
  mental: "mental",
  poison: "veneno",
  vitality: "vitalidade",
  void: "trevas",
  spirit: "esp\xEDrito",
  bleed: "sangramento",
  holy: "sagrado",
  unholy: "profano",
  precision: "precis\xE3o",
  physical: "f\xEDsico"
};
var SENSES = {
  lowLightVision: tr("vis\xE3o na penumbra", "low-light vision"),
  darkvision: tr("vis\xE3o no escuro", "darkvision"),
  scent: tr("olfato", "scent"),
  tremorsense: tr("sentido s\xEDsmico", "tremorsense"),
  truesight: tr("vis\xE3o verdadeira", "truesight"),
  blindsight: tr("percep\xE7\xE3o \xE0s cegas", "blindsight")
};
var SPEED_TYPES = {
  land: "",
  climb: tr("escalar", "climb"),
  swim: tr("nadar", "swim"),
  fly: tr("voar", "fly"),
  burrow: tr("escavar", "burrow")
};
function translateDamageType(type) {
  if (isEn) return type;
  return DAMAGE_TYPES[type.toLowerCase()] ?? type;
}

// src/modules/initiative-tracker/defenses.ts
var DAMAGE_TYPES2 = [
  "bludgeoning",
  "piercing",
  "slashing",
  "acid",
  "cold",
  "electricity",
  "fire",
  "sonic",
  "force",
  "vitality",
  "void",
  "spirit",
  "mental",
  "poison",
  "bleed",
  "precision",
  "untyped"
];
var UMBRELLAS = {
  physical: ["bludgeoning", "piercing", "slashing"],
  energy: ["acid", "cold", "electricity", "fire", "sonic", "vitality", "void"]
};
function keysFor(type) {
  const t = type.toLowerCase();
  const keys = [t, "all"];
  for (const [umbrella, members] of Object.entries(UMBRELLAS)) {
    if (members.includes(t)) keys.push(umbrella);
  }
  return keys;
}
function defenseValue(map, type) {
  let best = 0;
  for (const key of keysFor(type)) {
    const value = map[key];
    if (typeof value === "number" && value > best) best = value;
  }
  return best;
}
function isImmune(immunities, type) {
  const keys = keysFor(type);
  return immunities.some((i) => keys.includes(i.toLowerCase()));
}
function parseResistanceStrings(entries) {
  const values = {};
  const notes = [];
  for (const entry of entries) {
    const text = String(entry).trim();
    if (!text) continue;
    const m = text.match(/^([a-zA-Z-]+)\s+(\d+)$/);
    if (m) values[m[1].toLowerCase()] = parseInt(m[2], 10);
    else notes.push(text);
  }
  return { values, notes };
}
function damageTypeLabel(type) {
  const label = type === "untyped" ? tr("sem tipo", "untyped") : translateDamageType(type);
  return label.charAt(0).toUpperCase() + label.slice(1);
}
function bestKey(map, type) {
  let best = null;
  for (const key of keysFor(type)) {
    const value = map[key];
    if (typeof value === "number" && value > 0 && (!best || value > best[1])) best = [key, value];
  }
  return best;
}
var RENAMED = { positive: "vitality", negative: "void" };
var canonicalDamageType = (t) => RENAMED[t] ?? DAMAGE_TYPES2.find((d) => d === t);
function mixedDefense(parts, target) {
  const byType = /* @__PURE__ */ new Map();
  for (const { type, amount } of parts) {
    if (amount <= 0 || isImmune(target.immunities, type)) continue;
    byType.set(type, (byType.get(type) ?? 0) + amount);
  }
  if (byType.size === 0) return { immune: parts.some((p) => p.amount > 0), weakness: 0, resistance: 0, final: 0 };
  const base = [...byType.values()].reduce((n, v) => n + v, 0);
  const weak = /* @__PURE__ */ new Map();
  const resist = /* @__PURE__ */ new Map();
  for (const [type, amount] of byType) {
    const w = bestKey(target.weaknesses, type);
    if (w) weak.set(w[0], w[1]);
    const r = bestKey(target.resistances, type);
    if (r) resist.set(r[0], { value: r[1], cap: Math.max(resist.get(r[0])?.cap ?? 0, amount) });
  }
  const weakness = [...weak.values()].reduce((n, v) => n + v, 0);
  const resistance = [...resist.values()].reduce((n, r) => n + Math.min(r.value, r.cap), 0);
  return { immune: false, weakness, resistance, final: Math.max(0, base + weakness - resistance) };
}
function lifeImmunities(traits, weaknesses) {
  if (!traits?.length) return [];
  const has2 = (t) => traits.some((x) => x.toLowerCase() === t);
  const out = has2("undead") ? ["void"] : has2("construct") ? ["void", "vitality"] : ["vitality"];
  return out.filter((t) => !weaknesses[t]);
}

// src/modules/initiative-tracker/damage.ts
var OUTCOME_LABELS = {
  critFail: tr("Falha cr\xEDtica", "Critical failure"),
  fail: tr("Falha", "Failure"),
  success: tr("Sucesso", "Success"),
  critSuccess: tr("Sucesso cr\xEDtico", "Critical success"),
  none: tr("Direto", "Direct")
};
var MULTIPLIERS = {
  critFail: 2,
  fail: 1,
  success: 0.5,
  critSuccess: 0,
  none: 1
};
var multiply = (base, multiplier) => multiplier === 0.5 && base === 1 ? 1 : Math.floor(base * multiplier);
function scaleParts(parts, total) {
  const sum2 = parts.reduce((n, p) => n + p.amount, 0);
  if (total <= 0 || sum2 <= 0) return parts.map((p) => ({ ...p, amount: 0 }));
  const factor = total >= 2 * sum2 ? 2 : total < sum2 ? 0.5 : 1;
  const out = parts.map((p) => ({ ...p, amount: Math.floor(p.amount * factor) }));
  let rest = total - out.reduce((n, p) => n + p.amount, 0);
  if (factor !== 0.5) out[0].amount += rest;
  else for (let i = 0; rest > 0 && i < parts.length; i++) {
    if (parts[i].amount * factor > out[i].amount) {
      out[i].amount += 1;
      rest -= 1;
    }
  }
  return out;
}
function computeDamage(input, target) {
  const base = Math.max(0, Math.floor(input.amount));
  const multiplier = MULTIPLIERS[input.outcome];
  const afterMultiplier = multiply(base, multiplier);
  const mixed = input.parts && input.parts.length > 1 ? mixedDefense(scaleParts(input.parts, afterMultiplier), target) : null;
  const immune = mixed ? mixed.immune : isImmune(target.immunities, input.type);
  const weakness = mixed ? mixed.weakness : immune || afterMultiplier <= 0 ? 0 : defenseValue(target.weaknesses, input.type);
  const resistance = mixed ? mixed.resistance : immune || afterMultiplier <= 0 ? 0 : defenseValue(target.resistances, input.type);
  const afterDefense = mixed ? mixed.final : immune ? 0 : Math.max(0, afterMultiplier + weakness - resistance);
  const split = input.blockHardness != null ? blockSplit(afterDefense, input.blockHardness, !!input.blockDestructive) : null;
  const blocked = split?.absorbed ?? 0;
  const final = afterDefense - blocked;
  const toShield = split?.toShield ?? 0;
  const absorbedByTemp = Math.min(target.temp, final);
  const toHp = final - absorbedByTemp;
  return {
    base,
    multiplier,
    afterMultiplier,
    immune,
    weakness,
    resistance,
    blocked,
    toShield,
    final,
    absorbedByTemp,
    toHp,
    tempAfter: target.temp - absorbedByTemp,
    currentAfter: Math.max(0, target.current - toHp)
  };
}

// src/modules/initiative-tracker/healTargets.ts
init_define_import_meta_env();
function healDefault(c, heal) {
  if (!heal.type) return "heal";
  const traits = c.kind === "npc" ? (c.traits ?? []).map((t) => t.toLowerCase()) : [];
  if (traits.includes("construct") && !traits.includes("undead")) return "none";
  const cured = traits.includes("undead") === (heal.type === "void");
  return cured ? "heal" : heal.damage > 0 ? "damage" : "none";
}

// src/modules/initiative-tracker/persistentDamage.ts
init_define_import_meta_env();

// src/modules/initiative-tracker/dice.ts
init_define_import_meta_env();
var FORMULA_RE = /^\s*(?:(\d+)\s*d\s*(\d+))?\s*([+-]?\s*\d+)?\s*$/i;
function parseFormula(text) {
  const scaled = /^\s*(2|½)\s*×\s*\(([^()]*)\)\s*$/.exec(String(text ?? ""));
  if (scaled) {
    const inner = parseFormula(scaled[2]);
    return inner && { ...inner, times: scaled[1] === "2" ? 2 : 0.5 };
  }
  const m = FORMULA_RE.exec(String(text ?? ""));
  if (!m || !m[1] && !m[3]) return null;
  const count = m[1] ? parseInt(m[1], 10) : 0;
  const faces = m[2] ? parseInt(m[2], 10) : 0;
  const flat = m[3] ? parseInt(m[3].replace(/\s+/g, ""), 10) : 0;
  if (count > 100 || faces > 1e3) return null;
  return { count, faces, flat };
}
function rollFormulaDetailed(text) {
  const f = parseFormula(text);
  if (!f) return null;
  const rolls = Array.from({ length: f.count }, () => 1 + Math.floor(Math.random() * f.faces));
  const sum2 = Math.max(0, rolls.reduce((a, b) => a + b, f.flat));
  const total = f.times === 0.5 && sum2 === 1 ? 1 : Math.floor(sum2 * (f.times ?? 1));
  return { total, rolls, flat: f.flat, ...f.times ? { times: f.times } : {} };
}
function rollFormula(text) {
  return rollFormulaDetailed(text)?.total ?? 0;
}
function meanFormula(text) {
  const f = parseFormula(text);
  return f ? Math.max(0, f.count * ((f.faces + 1) / 2) + f.flat) * (f.times ?? 1) : 0;
}
var TYPE_WORDS = {
  ...Object.fromEntries(DAMAGE_TYPES2.map((t) => [t, t])),
  positive: "vitality",
  negative: "void",
  good: "spirit",
  evil: "spirit",
  lawful: "spirit",
  chaotic: "spirit"
};
var AMOUNT = String.raw`\d+\s*d\s*\d+(?:\s*[+-]\s*\d+)?|\d+`;
var TYPE = Object.keys(TYPE_WORDS).join("|");
var TYPED_RE = new RegExp(String.raw`(${AMOUNT})\s+(persistent\s+)?(${TYPE})\b(?:\s+damage)?`, "gi");
var UNTYPED_RE = new RegExp(String.raw`(${AMOUNT})\s+(persistent\s+)?damage`, "gi");
var norm = (formula) => formula.replace(/\s+/g, "");
function parseDamageEntries(text) {
  const prose = String(text ?? "");
  const out = [];
  const claimed = [];
  for (const m of prose.matchAll(TYPED_RE)) {
    claimed.push([m.index, m.index + m[0].length]);
    out.push({
      formula: norm(m[1]),
      type: TYPE_WORDS[m[3].toLowerCase()],
      persistent: !!m[2]
    });
  }
  for (const m of prose.matchAll(UNTYPED_RE)) {
    const start = m.index;
    if (claimed.some(([a, b]) => start < b && start + m[0].length > a)) continue;
    out.push({ formula: norm(m[1]), type: "untyped", persistent: !!m[2] });
  }
  return out.filter((e) => parseFormula(e.formula) !== null);
}

// src/modules/initiative-tracker/afflictions.ts
init_define_import_meta_env();

// src/modules/character-viewer/conditions.ts
init_define_import_meta_env();
var MOD_TARGETS = [
  "ac",
  "perception",
  "fortitude",
  "reflex",
  "will",
  "speed",
  "attackStr",
  "attackDex",
  "attackSpell",
  "damageStr",
  "spellDc",
  "classDc",
  "skillStr",
  "skillDex",
  "skillCon",
  "skillInt",
  "skillWis",
  "skillCha"
];
var TARGET_LABELS = {
  ac: tr("CA", "AC"),
  perception: tr("Percep\xE7\xE3o", "Perception"),
  fortitude: "Fortitude",
  reflex: tr("Reflexos", "Reflex"),
  will: tr("Vontade", "Will"),
  speed: tr("Deslocamento", "Speed"),
  attackStr: tr("Ataque (FOR)", "Attack (STR)"),
  attackDex: tr("Ataque (DES)", "Attack (DEX)"),
  attackSpell: tr("Ataque m\xE1gico", "Spell attack"),
  damageStr: tr("Dano (FOR)", "Damage (STR)"),
  spellDc: tr("CD de magia", "Spell DC"),
  classDc: tr("CD de classe", "Class DC"),
  skillStr: tr("Per\xEDcias de FOR", "STR skills"),
  skillDex: tr("Per\xEDcias de DES", "DEX skills"),
  skillCon: tr("Per\xEDcias de CON", "CON skills"),
  skillInt: tr("Per\xEDcias de INT", "INT skills"),
  skillWis: tr("Per\xEDcias de SAB", "WIS skills"),
  skillCha: tr("Per\xEDcias de CAR", "CHA skills")
};
var SKILL_TARGETS = ["skillStr", "skillDex", "skillCon", "skillInt", "skillWis", "skillCha"];
var GROUPS = {
  // "Todos os seus testes e CDs" — inclui a CA, exclui deslocamento e dano.
  all: [
    "ac",
    "perception",
    "fortitude",
    "reflex",
    "will",
    "attackStr",
    "attackDex",
    "attackSpell",
    "spellDc",
    "classDc",
    ...SKILL_TARGETS
  ],
  // Desajeitado: testes e CDs baseados em Destreza.
  dexBased: ["ac", "reflex", "attackDex", "skillDex"],
  // Enfraquecido: rolagens e CDs baseadas em Força (inclui o dano).
  strBased: ["attackStr", "damageStr", "skillStr"],
  // Drenado: testes baseados em Constituição.
  conBased: ["fortitude", "skillCon"],
  // Estupefato: INT/SAB/CAR — Percepção é um teste de Sabedoria.
  mental: ["perception", "will", "attackSpell", "spellDc", "skillInt", "skillWis", "skillCha"],
  saves: ["fortitude", "reflex", "will"],
  skills: SKILL_TARGETS
};
var GROUP_LABELS = {
  debuff: tr("Penalidades", "Penalties"),
  senses: tr("Percep\xE7\xE3o e oculta\xE7\xE3o", "Perception and concealment"),
  movement: tr("Movimento e controle", "Movement and control"),
  death: tr("Morte e recupera\xE7\xE3o", "Death and recovery"),
  attitude: tr("Atitude", "Attitude")
};
var CONDITIONS = [
  // --- Penalidades numéricas ---
  {
    id: "clumsy",
    name: tr("Desajeitado", "Clumsy"),
    en: "Clumsy",
    valued: true,
    group: "debuff",
    summary: tr("Penalidade de status igual ao valor em testes e CDs baseados em Destreza: CA, Reflexos, ataques de DES e Acrobacia, Furtividade e Roubo.", "Status penalty equal to the value to Dexterity-based checks and DCs: AC, Reflex, DEX attacks and Acrobatics, Stealth and Thievery."),
    effects: [{ type: "status", value: -1, perValue: true, targets: ["dexBased"] }]
  },
  {
    id: "enfeebled",
    name: tr("Enfraquecido", "Enfeebled"),
    en: "Enfeebled",
    valued: true,
    group: "debuff",
    summary: tr("Penalidade de status igual ao valor em rolagens e CDs baseadas em For\xE7a: ataques corpo-a-corpo de FOR, dano de FOR e Atletismo.", "Status penalty equal to the value to Strength-based rolls and DCs: STR melee attacks, STR damage and Athletics."),
    effects: [{ type: "status", value: -1, perValue: true, targets: ["strBased"] }]
  },
  {
    id: "stupefied",
    name: tr("Estupefato", "Stupefied"),
    en: "Stupefied",
    valued: true,
    group: "debuff",
    summary: tr("Penalidade de status igual ao valor em testes e CDs de INT, SAB e CAR \u2014 Vontade, Percep\xE7\xE3o, ataque e CD de magia e as per\xEDcias desses atributos.", "Status penalty equal to the value to INT, WIS and CHA checks and DCs \u2014 Will, Perception, spell attack and spell DC and those attributes' skills."),
    effects: [{ type: "status", value: -1, perValue: true, targets: ["mental"] }],
    note: tr("Para conjurar, fa\xE7a um teste plano de CD 5 + valor; falhando, a magia \xE9 perdida.", "To cast, attempt a DC 5 + value flat check; on a failure, the spell is lost.")
  },
  {
    id: "drained",
    name: tr("Drenado", "Drained"),
    en: "Drained",
    valued: true,
    group: "debuff",
    summary: tr("Penalidade de status igual ao valor em testes de Constitui\xE7\xE3o (Fortitude) e perda de PV m\xE1ximos igual a valor \xD7 n\xEDvel.", "Status penalty equal to the value to Constitution-based checks (Fortitude) and you lose max HP equal to value \xD7 level."),
    effects: [{ type: "status", value: -1, perValue: true, targets: ["conBased"] }],
    hpPerLevel: -1
  },
  {
    id: "frightened",
    name: tr("Amedrontado", "Frightened"),
    en: "Frightened",
    valued: true,
    group: "debuff",
    summary: tr("Penalidade de status igual ao valor em TODOS os seus testes e CDs \u2014 inclusive a CA.", "Status penalty equal to the value to ALL your checks and DCs \u2014 including AC."),
    effects: [{ type: "status", value: -1, perValue: true, targets: ["all"] }],
    note: tr("O valor cai em 1 ao final de cada um dos seus turnos.", "The value drops by 1 at the end of each of your turns.")
  },
  {
    id: "sickened",
    name: tr("Enjoado", "Sickened"),
    en: "Sickened",
    valued: true,
    group: "debuff",
    summary: tr("Penalidade de status igual ao valor em TODOS os seus testes e CDs \u2014 inclusive a CA. N\xE3o consegue ingerir nada de prop\xF3sito.", "Status penalty equal to the value to ALL your checks and DCs \u2014 including AC. You can't willingly ingest anything."),
    effects: [{ type: "status", value: -1, perValue: true, targets: ["all"] }],
    note: tr("A\xE7\xE3o \u25C6 para vomitar: teste de Fortitude; sucesso reduz o valor em 1 (cr\xEDtico, em 2).", "\u25C6 action to retch: Fortitude save; a success reduces the value by 1 (critical, by 2).")
  },
  {
    id: "fatigued",
    name: tr("Fatigado", "Fatigued"),
    en: "Fatigued",
    group: "debuff",
    summary: tr("Penalidade de status de \u22121 na CA e em todas as salvaguardas.", "\u22121 status penalty to AC and all saving throws."),
    effects: [{ type: "status", value: -1, targets: ["ac", "saves"] }],
    note: tr("Some ap\xF3s uma noite inteira de descanso.", "Goes away after a full night's rest.")
  },
  {
    id: "off-guard",
    name: tr("Desprevenido", "Off-Guard"),
    en: "Off-Guard",
    group: "debuff",
    summary: tr("Penalidade de circunst\xE2ncia de \u22122 na CA. (No Remaster substituiu o antigo Flat-Footed.)", "\u22122 circumstance penalty to AC. (In the Remaster it replaced the old flat-footed.)"),
    effects: [{ type: "circumstance", value: -2, targets: ["ac"] }]
  },
  {
    id: "prone",
    name: tr("Ca\xEDdo", "Prone"),
    en: "Prone",
    group: "movement",
    summary: tr("Penalidade de circunst\xE2ncia de \u22122 nas rolagens de ataque; voc\xEA fica Desprevenido.", "\u22122 circumstance penalty to attack rolls; you are off-guard."),
    effects: [{ type: "circumstance", value: -2, targets: ["attackStr", "attackDex", "attackSpell"] }],
    implies: [{ id: "off-guard" }],
    note: tr("S\xF3 se move rastejando; Levantar \u25C6 provoca rea\xE7\xF5es contra movimento.", "You can only move by Crawling; Stand \u25C6 triggers reactions to movement.")
  },
  {
    id: "fascinated",
    name: tr("Fascinado", "Fascinated"),
    en: "Fascinated",
    group: "debuff",
    summary: tr("Penalidade de status de \u22122 em Percep\xE7\xE3o e em todas as per\xEDcias.", "\u22122 status penalty to Perception and all skill checks."),
    effects: [{ type: "status", value: -2, targets: ["perception", "skills"] }],
    note: tr("N\xE3o pode usar a\xE7\xF5es de concentra\xE7\xE3o que n\xE3o envolvam o objeto da fascina\xE7\xE3o.", "You can't use concentrate actions unless they relate to the subject of your fascination.")
  },
  {
    id: "encumbered",
    name: tr("Sobrecarregado", "Encumbered"),
    en: "Encumbered",
    group: "movement",
    summary: tr("Voc\xEA fica Desajeitado 1 e sofre \u221210 p\xE9s em todos os seus deslocamentos.", "You are clumsy 1 and take a \u221210-foot penalty to all your Speeds."),
    effects: [{ type: "status", value: -10, targets: ["speed"] }],
    implies: [{ id: "clumsy", value: 1 }]
  },
  // --- Sentidos e ocultação ---
  {
    id: "blinded",
    name: tr("Cego", "Blinded"),
    en: "Blinded",
    group: "senses",
    summary: tr("N\xE3o enxerga. Falha automaticamente em testes de Percep\xE7\xE3o que dependam da vis\xE3o e, se a vis\xE3o for seu \xFAnico sentido preciso, sofre \u22124 de status em Percep\xE7\xE3o.", "You can't see. You automatically fail Perception checks that require sight and, if vision is your only precise sense, take a \u22124 status penalty to Perception."),
    effects: [{ type: "status", value: -4, targets: ["perception"] }],
    note: tr("Todo terreno normal vira terreno dif\xEDcil. A penalidade de \u22124 assume vis\xE3o como \xFAnico sentido preciso.", "All normal terrain is difficult terrain to you. The \u22124 penalty assumes vision is your only precise sense.")
  },
  {
    id: "deafened",
    name: tr("Surdo", "Deafened"),
    en: "Deafened",
    group: "senses",
    summary: tr("Falha automaticamente em testes de Percep\xE7\xE3o que dependam s\xF3 da audi\xE7\xE3o; \u22122 de status em Percep\xE7\xE3o quando o som \xE9 parte do teste.", "You automatically fail Perception checks that require only hearing; \u22122 status penalty to Perception when sound is part of the check."),
    effects: [{
      type: "status",
      value: -2,
      targets: ["perception"],
      situational: tr("s\xF3 quando o som faz parte do teste", "only when sound is part of the check")
    }],
    note: tr("Teste plano de CD 5 para conjurar magias com componente verbal.", "DC 5 flat check to cast spells with a verbal component.")
  },
  {
    id: "dazzled",
    name: tr("Ofuscado", "Dazzled"),
    en: "Dazzled",
    group: "senses",
    summary: tr("Todas as criaturas e objetos est\xE3o Ocultados para voc\xEA (teste plano de CD 5 ao mirar).", "All creatures and objects are concealed from you (DC 5 flat check when targeting).")
  },
  {
    id: "concealed",
    name: tr("Ocultado", "Concealed"),
    en: "Concealed",
    group: "senses",
    summary: tr("Quem ataca voc\xEA faz um teste plano de CD 5 antes de rolar o ataque.", "Whoever attacks you attempts a DC 5 flat check before rolling the attack.")
  },
  {
    id: "hidden",
    name: tr("Escondido", "Hidden"),
    en: "Hidden",
    group: "senses",
    summary: tr("Quem tenta afetar voc\xEA faz um teste plano de CD 11 e s\xF3 sabe sua localiza\xE7\xE3o aproximada.", "Whoever tries to affect you attempts a DC 11 flat check and only knows your approximate location.")
  },
  {
    id: "undetected",
    name: tr("N\xE3o Detectado", "Undetected"),
    en: "Undetected",
    group: "senses",
    summary: tr("Ningu\xE9m sabe onde voc\xEA est\xE1; ataques contra voc\xEA exigem escolher um quadrado e passar num teste plano de CD 11.", "Nobody knows where you are; attacks against you require picking a square and passing a DC 11 flat check.")
  },
  {
    id: "unnoticed",
    name: tr("Despercebido", "Unnoticed"),
    en: "Unnoticed",
    group: "senses",
    summary: tr("A criatura nem sabe que voc\xEA existe. Voc\xEA tamb\xE9m est\xE1 N\xE3o Detectado para ela.", "The creature doesn't even know you exist. You are also undetected by it.")
  },
  {
    id: "observed",
    name: tr("Observado", "Observed"),
    en: "Observed",
    group: "senses",
    summary: tr("Voc\xEA est\xE1 \xE0 vista \u2014 o estado padr\xE3o, sem penalidade.", "You are in plain view \u2014 the default state, no penalty.")
  },
  {
    id: "invisible",
    name: tr("Invis\xEDvel", "Invisible"),
    en: "Invisible",
    group: "senses",
    summary: tr("Voc\xEA est\xE1 N\xE3o Detectado por todos; quem Procurar e acertar consegue no m\xE1ximo deix\xE1-lo Escondido.", "You are undetected by everyone; someone who Seeks and succeeds can at most make you hidden.")
  },
  // --- Movimento e controle ---
  {
    id: "immobilized",
    name: tr("Imobilizado", "Immobilized"),
    en: "Immobilized",
    group: "movement",
    summary: tr("N\xE3o pode usar nenhuma a\xE7\xE3o com o tra\xE7o movimento.", "You can't use any action with the move trait."),
    note: tr("Se algo o mover \xE0 for\xE7a, ele consegue \u2014 a condi\xE7\xE3o impede s\xF3 o movimento volunt\xE1rio.", "If something moves you by force, it can \u2014 the condition only prevents voluntary movement.")
  },
  {
    id: "grabbed",
    name: tr("Agarrado", "Grabbed"),
    en: "Grabbed",
    group: "movement",
    summary: tr("Voc\xEA fica Desprevenido e Imobilizado.", "You are off-guard and immobilized."),
    implies: [{ id: "off-guard" }, { id: "immobilized" }],
    note: tr("A\xE7\xF5es de manipula\xE7\xE3o exigem teste plano de CD 5 ou a a\xE7\xE3o \xE9 perdida.", "Manipulate actions require a DC 5 flat check or the action is lost.")
  },
  {
    id: "restrained",
    name: tr("Restringido", "Restrained"),
    en: "Restrained",
    group: "movement",
    summary: tr("Voc\xEA fica Desprevenido e Imobilizado, e n\xE3o pode usar a\xE7\xF5es de ataque nem de manipula\xE7\xE3o (exceto Escapar ou For\xE7ar).", "You are off-guard and immobilized, and can't use attack or manipulate actions (except to Escape or Force Open)."),
    implies: [{ id: "off-guard" }, { id: "immobilized" }]
  },
  {
    id: "paralyzed",
    name: tr("Paralisado", "Paralyzed"),
    en: "Paralyzed",
    group: "movement",
    summary: tr("Voc\xEA fica Desprevenido e n\xE3o pode agir, exceto por a\xE7\xF5es puramente mentais (como Relembrar Conhecimento).", "You are off-guard and can't act, except for purely mental actions (like Recall Knowledge)."),
    implies: [{ id: "off-guard" }]
  },
  {
    id: "petrified",
    name: tr("Petrificado", "Petrified"),
    en: "Petrified",
    group: "movement",
    summary: tr("Virou pedra: n\xE3o pode agir nem perceber nada. Vira um objeto com Dureza 8 e PV iguais ao dobro dos seus.", "Turned to stone: you can't act or sense anything. You become an object with Hardness 8 and HP equal to twice yours.")
  },
  {
    id: "confused",
    name: tr("Confuso", "Confused"),
    en: "Confused",
    group: "movement",
    summary: tr("Voc\xEA fica Desprevenido, n\xE3o distingue aliados de inimigos e ataca alvos aleat\xF3rios.", "You are off-guard, can't tell allies from enemies and attack random targets."),
    implies: [{ id: "off-guard" }],
    note: tr("Sofrer dano permite um teste plano de CD 11 para se recuperar.", "Taking damage allows a DC 11 flat check to recover.")
  },
  {
    id: "controlled",
    name: tr("Controlado", "Controlled"),
    en: "Controlled",
    group: "movement",
    summary: tr("Outra criatura decide o que voc\xEA faz com suas a\xE7\xF5es.", "Another creature decides what you do with your actions.")
  },
  {
    id: "fleeing",
    name: tr("Fugindo", "Fleeing"),
    en: "Fleeing",
    group: "movement",
    summary: tr("Gaste todas as suas a\xE7\xF5es fugindo da fonte do medo, o mais longe poss\xEDvel.", "Spend all your actions fleeing from the source of the fear, as far as possible.")
  },
  {
    id: "slowed",
    name: tr("Lento", "Slowed"),
    en: "Slowed",
    valued: true,
    group: "movement",
    summary: tr("Perde um n\xFAmero de a\xE7\xF5es igual ao valor no in\xEDcio de cada turno.", "You lose a number of actions equal to the value at the start of each turn."),
    note: tr("N\xE3o afeta rea\xE7\xF5es nem a\xE7\xF5es gr\xE1tis.", "Doesn't affect reactions or free actions.")
  },
  {
    id: "stunned",
    name: tr("Atordoado", "Stunned"),
    en: "Stunned",
    valued: true,
    group: "movement",
    summary: tr("Perde a\xE7\xF5es at\xE9 esgotar o valor \u2014 cada a\xE7\xE3o perdida reduz o valor em 1.", "You lose actions until the value runs out \u2014 each lost action reduces the value by 1."),
    note: tr("Atordoado consome primeiro; a\xE7\xF5es perdidas por Lento no mesmo turno n\xE3o somam.", "Stunned is used first; actions lost to slowed on the same turn don't add up.")
  },
  {
    id: "quickened",
    name: tr("Acelerado", "Quickened"),
    en: "Quickened",
    group: "movement",
    summary: tr("Ganha 1 a\xE7\xE3o extra por turno, us\xE1vel apenas para o que o efeito descrever.", "You gain 1 extra action per turn, usable only for what the effect describes.")
  },
  // --- Morte e recuperação ---
  {
    id: "dying",
    name: tr("Morrendo", "Dying"),
    en: "Dying",
    valued: true,
    group: "death",
    summary: tr("Est\xE1 Inconsciente e \xE0 beira da morte. No in\xEDcio do turno, teste de recupera\xE7\xE3o (CD 10 + valor).", "You are unconscious and at death's door. At the start of your turn, attempt a recovery check (DC 10 + value)."),
    implies: [{ id: "unconscious" }],
    note: tr("Morre ao chegar em Morrendo 4 (ou menos, com Sentenciado). Ao se estabilizar, ganha Ferido 1 (ou +1).", "You die upon reaching dying 4 (or less, with doomed). When you stabilize, you gain wounded 1 (or +1).")
  },
  {
    id: "wounded",
    name: tr("Ferido", "Wounded"),
    en: "Wounded",
    valued: true,
    group: "death",
    summary: tr("Ao voltar a Morrendo, o valor de Morrendo j\xE1 come\xE7a somado ao valor de Ferido.", "When you become dying again, the dying value starts with your wounded value added."),
    note: tr("Some ao recuperar todos os PV ou com um sucesso em Tratar Ferimentos.", "Goes away when you're restored to full HP or with a successful Treat Wounds.")
  },
  {
    id: "doomed",
    name: tr("Sentenciado", "Doomed"),
    en: "Doomed",
    valued: true,
    group: "death",
    summary: tr("O valor de Morrendo que mata voc\xEA cai de 4 para 4 \u2212 valor.", "The dying value at which you die drops from 4 to 4 \u2212 value."),
    note: tr("O valor cai em 1 a cada noite inteira de descanso.", "The value drops by 1 after each full night's rest.")
  },
  {
    id: "unconscious",
    name: tr("Inconsciente", "Unconscious"),
    en: "Unconscious",
    group: "death",
    summary: tr("Penalidade de status de \u22124 na CA, na Percep\xE7\xE3o e em Reflexos; voc\xEA fica Cego, Desprevenido e Ca\xEDdo.", "\u22124 status penalty to AC, Perception and Reflex; you are blinded, off-guard and prone."),
    effects: [{ type: "status", value: -4, targets: ["ac", "perception", "reflex"] }],
    implies: [{ id: "blinded" }, { id: "off-guard" }, { id: "prone" }]
  },
  {
    id: "persistent-damage",
    name: tr("Dano Persistente", "Persistent Damage"),
    en: "Persistent Damage",
    group: "death",
    summary: tr("Ao final de cada turno, sofre o dano de novo e faz um teste plano de CD 15 para acabar com ele.", "At the end of each turn, you take the damage again and attempt a DC 15 flat check to end it."),
    note: tr("Ajuda apropriada baixa a CD do teste plano para 10.", "Appropriate help lowers the flat check DC to 10.")
  },
  // --- Atitude (NPCs) ---
  { id: "helpful", name: tr("Prestativo", "Helpful"), en: "Helpful", group: "attitude", summary: tr("Quer ajudar voc\xEA e age a seu favor.", "Wants to help you and acts in your favor.") },
  { id: "friendly", name: tr("Amig\xE1vel", "Friendly"), en: "Friendly", group: "attitude", summary: tr("Gosta de voc\xEA, mas ainda precisa ser convencida a se arriscar.", "Likes you, but still needs to be convinced to take risks.") },
  { id: "indifferent", name: tr("Indiferente", "Indifferent"), en: "Indifferent", group: "attitude", summary: tr("N\xE3o liga para voc\xEA \u2014 a atitude padr\xE3o.", "Doesn't care about you \u2014 the default attitude.") },
  { id: "hostile", name: tr("Hostil", "Hostile"), en: "Hostile", group: "attitude", summary: tr("Age contra voc\xEA e pode at\xE9 atacar.", "Acts against you and may even attack.") }
];
var CONDITIONS_BY_ID = Object.fromEntries(
  CONDITIONS.map((c) => [c.id, c])
);
var emptyTargets = (make) => Object.fromEntries(MOD_TARGETS.map((t) => [t, make()]));
var NO_MODIFIERS = {
  active: [],
  total: emptyTargets(() => 0),
  parts: emptyTargets(() => []),
  situational: [],
  notes: [],
  hpMaxDelta: 0,
  count: 0
};
function expandTargets(targets) {
  const out = /* @__PURE__ */ new Set();
  for (const t of targets) {
    const group = GROUPS[t];
    if (group) group.forEach((g) => out.add(g));
    else out.add(t);
  }
  return Array.from(out);
}
function resolveActive(state) {
  const resolved = /* @__PURE__ */ new Map();
  for (const [id, raw] of Object.entries(state)) {
    if (!CONDITIONS_BY_ID[id]) continue;
    const value = Math.max(1, Math.floor(raw) || 1);
    resolved.set(id, { id, value });
  }
  const queue = Array.from(resolved.values());
  while (queue.length > 0) {
    const current = queue.shift();
    const def = CONDITIONS_BY_ID[current.id];
    for (const imp of def.implies ?? []) {
      if (!CONDITIONS_BY_ID[imp.id]) continue;
      const value = imp.value ?? 1;
      const existing = resolved.get(imp.id);
      if (existing && (!existing.via || existing.value >= value)) continue;
      const next = { id: imp.id, value, via: def.name };
      resolved.set(imp.id, next);
      queue.push(next);
    }
  }
  const order = new Map(CONDITIONS.map((c, i) => [c.id, i]));
  return Array.from(resolved.values()).sort((a, b) => {
    if (!!a.via !== !!b.via) return a.via ? 1 : -1;
    return (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0);
  });
}
function computeConditionModifiers(state, level) {
  const active = resolveActive(state);
  if (active.length === 0) return { ...NO_MODIFIERS, count: 0 };
  const parts = emptyTargets(() => []);
  const situational = [];
  const notes = [];
  let hpMaxDelta = 0;
  for (const entry of active) {
    const def = CONDITIONS_BY_ID[entry.id];
    const from = def.valued ? `${def.name} ${entry.value}` : def.name;
    if (def.hpPerLevel) hpMaxDelta += def.hpPerLevel * entry.value * level;
    if (def.note) notes.push({ from, text: def.note });
    for (const effect of def.effects ?? []) {
      const value = effect.perValue ? effect.value * entry.value : effect.value;
      if (effect.situational) {
        situational.push({ from, text: `${formatSigned(value)} ${effect.situational}` });
        continue;
      }
      for (const target of expandTargets(effect.targets)) {
        parts[target].push({ from, type: effect.type, value });
      }
    }
  }
  const total = emptyTargets(() => 0);
  for (const target of MOD_TARGETS) {
    const worst = /* @__PURE__ */ new Map();
    for (const part of parts[target]) {
      const current = worst.get(part.type);
      if (current == null || part.value < current) worst.set(part.type, part.value);
    }
    total[target] = Array.from(worst.values()).reduce((sum2, v) => sum2 + v, 0);
  }
  return {
    active,
    total,
    parts,
    situational,
    notes,
    hpMaxDelta,
    count: Object.keys(state).filter((id) => CONDITIONS_BY_ID[id]).length
  };
}
function formatSigned(n) {
  return n >= 0 ? `+${n}` : `\u2212${Math.abs(n)}`;
}
function effectiveParts(mods, target) {
  const kept = /* @__PURE__ */ new Map();
  for (const part of mods.parts[target]) {
    const key = `${part.type}${part.value > 0 ? "+" : "-"}`;
    const current = kept.get(key);
    if (!current || Math.abs(part.value) > Math.abs(current.value)) kept.set(key, part);
  }
  return Array.from(kept.values());
}

// src/modules/initiative-tracker/afflictions.ts
var SAVE_DEGREES = [
  { id: "critSuccess", label: tr("Sucesso cr\xEDtico", "Critical success"), short: "C\u2713" },
  { id: "success", label: tr("Sucesso", "Success"), short: "\u2713" },
  { id: "failure", label: tr("Falha", "Failure"), short: "\u2717" },
  { id: "critFailure", label: tr("Falha cr\xEDtica", "Critical failure"), short: "C\u2717" }
];
var inOnset = (state) => state.onsetLeft !== void 0;
var lastStage = (def) => def.stages.length;
function initialStage(degree) {
  if (degree === "critSuccess" || degree === "success") return null;
  return degree === "critFailure" ? 2 : 1;
}
function stageDelta(degree, virulent, streak) {
  switch (degree) {
    case "critSuccess":
      return { delta: virulent ? -1 : -2, streak: 0 };
    case "success":
      if (!virulent) return { delta: -1, streak: 0 };
      return streak + 1 >= 2 ? { delta: -1, streak: 0 } : { delta: 0, streak: streak + 1 };
    case "failure":
      return { delta: 1, streak: 0 };
    case "critFailure":
      return { delta: 2, streak: 0 };
  }
}
function applySave(state, degree) {
  const { delta, streak } = stageDelta(degree, state.def.virulent, state.successStreak);
  const stage = state.stage + delta;
  if (stage < 1) return null;
  const capped = Math.min(stage, lastStage(state.def));
  return { ...state, stage: capped, successStreak: streak, roundsLeft: roundsFor(state.def, capped) };
}
function advanceStage(state, by = 1) {
  const stage = state.stage + by;
  if (stage < 1) return null;
  const capped = Math.min(stage, lastStage(state.def));
  const next = { ...state, stage: capped, successStreak: 0, roundsLeft: roundsFor(state.def, capped) };
  if (by === 0) delete next.onsetLeft;
  return next;
}
function stageDamage(state) {
  return inOnset(state) ? [] : parseDamageEntries(stageOf(state)?.text ?? "");
}
var MAX_UNIT_ROUNDS = { round: 1, minute: 10 };
var maxDurationRounds = (def) => combatRounds(def.maxDurationRaw);
function combatRounds(raw) {
  const m = /^(\d+)\s*(round|minute)s?\b/i.exec((raw ?? "").trim());
  return m ? parseInt(m[1], 10) * MAX_UNIT_ROUNDS[m[2].toLowerCase()] : null;
}
function roundsFor(def, stage) {
  return def.stages[stage - 1]?.durationRounds ?? null;
}
function stageOf(state) {
  return state.def.stages[state.stage - 1] ?? null;
}
function stageConditions(state) {
  const out = {};
  if (inOnset(state)) return out;
  for (const c of stageOf(state)?.conditions ?? []) {
    if (!CONDITIONS_BY_ID[c.id]) continue;
    out[c.id] = Math.max(1, c.value ?? 1);
  }
  return out;
}
function newAffliction(def, stage, exposed = false) {
  return {
    id: crypto.randomUUID(),
    def,
    stage,
    roundsLeft: roundsFor(def, stage),
    maxRoundsLeft: maxDurationRounds(def),
    successStreak: 0,
    ...exposed && def.onsetRaw ? { onsetLeft: combatRounds(def.onsetRaw) } : {}
  };
}
function mergeAfflictionConditions(base, afflictions) {
  if (afflictions.length === 0) return base;
  const out = { ...base };
  for (const affliction of afflictions) {
    for (const [id, value] of Object.entries(stageConditions(affliction))) {
      out[id] = Math.max(out[id] ?? 0, value);
    }
  }
  return out;
}
var isStage = (v) => !!v && typeof v === "object";
function sanitizeAfflictions(raw) {
  if (!Array.isArray(raw)) return [];
  const out = [];
  for (const item of raw) {
    if (!item || typeof item !== "object") continue;
    const a = item;
    const def = a.def;
    if (!def?.name || !Array.isArray(def.stages) || !def.stages.every(isStage)) continue;
    const stage = Math.floor(Number(a.stage) || 1);
    if (stage < 1) continue;
    out.push({
      id: typeof a.id === "string" ? a.id : crypto.randomUUID(),
      def: {
        ...def,
        virulent: def.virulent === true,
        stages: def.stages.map((st) => ({
          text: String(st.text ?? ""),
          conditions: Array.isArray(st.conditions) ? st.conditions : [],
          durationRounds: Number.isFinite(st.durationRounds) ? st.durationRounds : null,
          durationRaw: st.durationRaw ?? null
        }))
      },
      stage: Math.min(stage, def.stages.length),
      roundsLeft: Number.isFinite(a.roundsLeft) ? a.roundsLeft : null,
      // Aflição gravada antes desta versão não tem o campo: cai no que a
      // definição diz, em vez de virar "sem prazo" para sempre.
      maxRoundsLeft: Number.isFinite(a.maxRoundsLeft) ? a.maxRoundsLeft : maxDurationRounds(def),
      successStreak: Math.max(0, Math.floor(Number(a.successStreak) || 0)),
      ...a.onsetLeft === null || Number.isFinite(a.onsetLeft) ? { onsetLeft: a.onsetLeft } : {}
    });
  }
  return out;
}

// src/modules/initiative-tracker/persistentDamage.ts
var FLAT_DC = 15;
function newPersistent(formula, type, extra = {}) {
  return {
    id: crypto.randomUUID(),
    formula,
    type,
    dc: FLAT_DC,
    checkDue: false,
    ...extra
  };
}
function persistentFromAffliction(affliction) {
  return stageDamage(affliction).filter((entry) => entry.persistent).map(
    (entry) => newPersistent(entry.formula, entry.type, {
      fromAffliction: affliction.id,
      sourceName: affliction.def.name
    })
  );
}
function syncFromAffliction(list, afflictionId, affliction) {
  const mine = list.filter((p) => p.fromAffliction === afflictionId);
  const others = list.filter((p) => p.fromAffliction !== afflictionId);
  if (!affliction) return others;
  const wanted = persistentFromAffliction(affliction);
  const kept = wanted.map((w) => {
    const existing = mine.find((p) => p.formula === w.formula && p.type === w.type);
    return existing ?? w;
  });
  return [...others, ...kept];
}
function sanitizePersistent(raw) {
  if (!Array.isArray(raw)) return [];
  const out = [];
  for (const item of raw) {
    if (!item || typeof item !== "object") continue;
    const p = item;
    const formula = typeof p.formula === "string" ? p.formula.trim() : "";
    if (!formula) continue;
    out.push({
      id: typeof p.id === "string" ? p.id : crypto.randomUUID(),
      formula,
      type: typeof p.type === "string" && p.type ? p.type : "untyped",
      dc: Number.isFinite(p.dc) ? p.dc : FLAT_DC,
      checkDue: p.checkDue === true,
      ...typeof p.fromAffliction === "string" ? { fromAffliction: p.fromAffliction } : {},
      ...typeof p.sourceName === "string" ? { sourceName: p.sourceName } : {}
    });
  }
  return out;
}
function critPersistentFor(list, view) {
  const { combatant } = view;
  const bloodless = combatant.kind === "npc" && (combatant.traits ?? []).some((t) => /^(undead|construct)$/i.test(t));
  return (list ?? []).flatMap((p) => {
    const type = canonicalDamageType(p.type);
    if (!type || !parseFormula(p.formula) || isImmune(view.defense.immunities, type) || type === "bleed" && bloodless) return [];
    return [{ ...p, type }];
  });
}
function mergePersistent(list, incoming) {
  let out = list;
  for (const p of incoming) {
    const same = out.filter((x) => x.type === p.type);
    if (same.some((x) => meanFormula(x.formula) >= meanFormula(p.formula))) continue;
    out = [...out.filter((x) => x.type !== p.type), newPersistent(p.formula, p.type, p.source ? { sourceName: p.source } : {})];
  }
  return out;
}

// src/modules/initiative-tracker/resolution.ts
init_define_import_meta_env();
var degrees = ["critFail", "fail", "success", "critSuccess"];
function offGuardPenalty(view) {
  const worst = Math.min(0, ...(view.mods.parts?.ac ?? []).filter((p) => p.type === "circumstance").map((p) => p.value));
  return Math.min(0, -2 - worst);
}
function armorClass(view, cover = 0, offGuard = false) {
  return view.combatant.ac + view.mods.total.ac + (offGuard ? offGuardPenalty(view) : 0) + Math.max(view.shield?.acBonus ?? 0, cover);
}
function degreeOfSuccess(d20, total, dc) {
  if (![d20, total, dc].every(Number.isSafeInteger) || d20 < 1 || d20 > 20) return null;
  const delta = total - dc;
  const base = delta >= 10 ? 3 : delta >= 0 ? 2 : delta <= -10 ? 0 : 1;
  const shift = d20 === 20 ? 1 : d20 === 1 ? -1 : 0;
  return degrees[Math.max(0, Math.min(3, base + shift))];
}
function strikeDamage(degree, hit, critical = hit * 2) {
  return degree === "critSuccess" ? critical : degree === "success" ? hit : 0;
}
function uniformType(roll) {
  const types = roll.targeting?.types;
  const parts = roll.damage?.parts ?? [];
  if (!types || types.length !== parts.length || parts.some((p) => p.persistent)) return roll.targeting?.damageType;
  return types.every((t) => t && t === types[0]) ? types[0] : void 0;
}
function immediateParts(roll) {
  const types = roll.targeting?.types;
  const parts = roll.damage?.parts ?? [];
  if (!types || types.length !== parts.length) return [];
  return parts.flatMap((p, i) => p.persistent ? [] : [{ type: canonicalDamageType(types[i]) ?? "untyped", amount: p.total }]);
}
function expandRays(roll) {
  const { rays, targeting } = roll;
  if (!rays && targeting?.shots && roll.damage && !roll.check) return groupShots(roll);
  if (!rays) return [roll];
  if (!targeting?.shots || targeting.shots.length !== rays.length) return [];
  return rays.map((ray, i) => {
    const types = targeting.types && ray.damage.parts.length === targeting.types.length ? targeting.types : void 0;
    const one = {
      ...roll,
      id: `${roll.id}.${i + 1}`,
      rays: void 0,
      check: ray.check,
      damage: ray.damage,
      sub: [roll.sub, `${i + 1}/${rays.length}`].filter(Boolean).join(" \xB7 "),
      targeting: {
        combatId: targeting.combatId,
        ids: [targeting.shots[i]],
        ...types ? { types } : {},
        ...targeting.covers?.[i] ? { covers: [targeting.covers[i]] } : {},
        ...targeting.offGuard?.[i] ? { offGuard: [true] } : {},
        ...targeting.crits ? { crits: targeting.crits } : {}
      }
    };
    const type = uniformType(one);
    return type ? { ...one, targeting: { ...one.targeting, damageType: type } } : one;
  });
}
var flurryMerges = (roll) => !!roll.rays && roll.title.startsWith("Flurry") && roll.targeting?.ids.length === 1;
function groupShots(roll) {
  const { targeting, damage } = roll;
  if (!targeting?.shots || !damage || targeting.shots.length !== damage.parts.length) return [];
  return targeting.ids.map((id, i) => {
    const indexes = targeting.shots.flatMap((shot, j) => shot === id ? [j] : []);
    const parts = indexes.map((j) => damage.parts[j]);
    const types = targeting.types ? indexes.map((j) => targeting.types[j]) : void 0;
    const total = parts.reduce((n, p) => n + p.total, 0);
    const one = {
      ...roll,
      id: `${roll.id}.${i + 1}`,
      damage: { parts, total },
      sub: [roll.sub, `${indexes.length}\xD7`].filter(Boolean).join(" \xB7 "),
      targeting: { combatId: targeting.combatId, ids: [id], ...types ? { types } : {} }
    };
    const type = uniformType(one);
    return type ? { ...one, targeting: { ...one.targeting, damageType: type } } : one;
  });
}
var autoHit = (roll) => !roll.rays && !roll.check && !!roll.damage && !roll.damage.basic;

// src/modules/initiative-tracker/saveUpgrades.ts
init_define_import_meta_env();

// src/modules/initiative-tracker/saveUpgrades.json
var saveUpgrades_default = {
  "Agile Mind": [
    "will",
    "s"
  ],
  "Assured Evasion": [
    "reflex",
    "c"
  ],
  "Battle Hardened": [
    "fortitude",
    "s"
  ],
  "Battlefield Intuition": [
    "reflex",
    "s"
  ],
  "Blast Dodger": [
    "reflex",
    "s"
  ],
  "Chemical Hardiness": [
    "fortitude",
    "s"
  ],
  "Commanding Will": [
    "will",
    "s"
  ],
  "Confident Evasion": [
    "reflex",
    "s"
  ],
  "Disciplined Mind": [
    "will",
    "s"
  ],
  "Divine Will": [
    "will",
    "s"
  ],
  "Dogged Will": [
    "will",
    "s"
  ],
  "Duck!": [
    "reflex",
    "c"
  ],
  "Earned Resilience": [
    "fortitude",
    "s"
  ],
  Evasion: [
    "reflex",
    "s"
  ],
  "Evasive Reflexes": [
    "reflex",
    "s"
  ],
  "Explosion Dodger": [
    "reflex",
    "s"
  ],
  "Forged Endurance": [
    "fortitude",
    "s"
  ],
  "Greater Dogged Will": [
    "will",
    "c"
  ],
  "Greater Juggernaut": [
    "fortitude",
    "c"
  ],
  "Greater Kinetic Durability": [
    "fortitude",
    "c"
  ],
  "Greater Mysterious Resolve": [
    "will",
    "cs"
  ],
  "Greater Natural Reflexes": [
    "reflex",
    "c"
  ],
  "Greater Performer's Heart": [
    "will",
    "c"
  ],
  "Greater Resolve": [
    "will",
    "cs"
  ],
  "Greater Rogue Reflexes": [
    "reflex",
    "c"
  ],
  "Greater Unassailable Soul": [
    "will",
    "c"
  ],
  "Improved Evasion": [
    "reflex",
    "c"
  ],
  "Indomitable Will": [
    "will",
    "s"
  ],
  Juggernaut: [
    "fortitude",
    "s"
  ],
  "Kinetic Durability": [
    "fortitude",
    "s"
  ],
  "Kinetic Quickness": [
    "reflex",
    "s"
  ],
  "Lead Constitution": [
    "fortitude",
    "s"
  ],
  "Majestic Will": [
    "will",
    "s"
  ],
  "Master of Mind and Spirit": [
    "will",
    "s"
  ],
  "Mortality Reforged": [
    "fortitude",
    "s"
  ],
  "Mysterious Resolve": [
    "will",
    "s"
  ],
  "Natural Reflexes": [
    "reflex",
    "s"
  ],
  "Perfected Mind": [
    "will",
    "c"
  ],
  "Performer's Heart": [
    "will",
    "s"
  ],
  "Prodigious Will": [
    "will",
    "s"
  ],
  "Reinforced Ego": [
    "will",
    "s"
  ],
  "Resolute Faith": [
    "will",
    "s"
  ],
  Resolve: [
    "will",
    "s"
  ],
  "Rogue Resilience": [
    "fortitude",
    "s"
  ],
  "Sacred Body": [
    "fortitude",
    "s"
  ],
  "Savvy Reflexes": [
    "reflex",
    "s"
  ],
  "Shared Resolve": [
    "will",
    "s"
  ],
  "Slippery Mind": [
    "will",
    "s"
  ],
  "Spell-Tempered Body": [
    "fortitude",
    "s"
  ],
  "Tempered Reflexes": [
    "reflex",
    "s"
  ],
  "Twin Juggernauts": [
    "fortitude",
    "s"
  ],
  "Twofold Will": [
    "will",
    "s"
  ],
  "Unassailable Soul": [
    "will",
    "s"
  ],
  "Undying Resilience": [
    "fortitude",
    "c"
  ],
  "Unnatural Fortitude": [
    "fortitude",
    "s"
  ],
  "Unyielding Resolve": [
    "will",
    "s"
  ],
  "Warden's Endurance": [
    "fortitude",
    "s"
  ],
  "Wild Willpower": [
    "will",
    "s"
  ],
  "Will of the Pupil": [
    "will",
    "s"
  ]
};

// src/modules/initiative-tracker/saveUpgrades.ts
var UPGRADES = saveUpgrades_default;
function saveFeaturesOf(names) {
  return [...new Set(names.filter((n) => n in UPGRADES))].sort();
}
var defenderUpgrades = (c) => c.kind === "pc" ? c.saveFeatures : c.saveUpgrades;
var SITUATIONAL = /* @__PURE__ */ new Set(["Duck!"]);
var ORDER = ["critFail", "fail", "success", "critSuccess"];
var better = (degree) => ORDER[Math.min(3, ORDER.indexOf(degree) + 1)];
function adjustSaveDegree(degree, save, features, pc, incap = false) {
  if (!features) return pc ? { degree, review: "features" } : { degree: incap ? better(degree) : degree };
  let out = { degree: incap ? better(degree) : degree };
  for (const feature of features) {
    const name = typeof feature === "string" ? feature : feature.name;
    const [key, flags] = typeof feature === "string" ? UPGRADES[feature] ?? [] : [feature.save, feature.flags];
    if (!flags || key !== save && key !== "all") continue;
    if (flags.includes("b")) return { degree: better(degree), feature: name };
    if (flags.includes("a")) return { degree, feature: name, review: name };
    if (flags.includes("c") && (degree === "fail" || degree === "critFail")) {
      if (typeof feature !== "string" || SITUATIONAL.has(name)) return { degree, feature: name, review: name };
      return { degree: "fail", feature: name, half: true };
    }
    if (degree === "success" && flags.includes("q")) return { degree, feature: name, review: name };
    if (degree === "success" && flags.includes("s")) out = { degree: "critSuccess", feature: name };
  }
  return out;
}

// src/modules/initiative-tracker/autoApply.ts
function flatDc(view) {
  const has2 = (id) => (view.conditions[id] ?? 0) > 0;
  return has2("hidden") || has2("undetected") || has2("invisible") ? 11 : has2("concealed") ? 5 : null;
}
var fail = (reason) => ({ ok: false, reason });
var canonical = (type) => canonicalDamageType(type ?? "") ?? "untyped";
function damageParts(roll) {
  const total = roll.damage.total;
  const parts = immediateParts(roll);
  return new Set(parts.map((p) => p.type)).size > 1 ? parts : [{ type: canonical(parts[0]?.type ?? roll.targeting?.damageType), amount: total }];
}
function critByType(roll) {
  const share = roll.damage?.crit?.parts;
  const types = roll.targeting?.types;
  if (!share || !types || share.length !== types.length) return null;
  return share.flatMap((amount, i) => roll.damage.parts[i].persistent ? [] : [{ type: canonical(types[i]), amount }]);
}
function rolledPersistent(roll, scale) {
  return roll.damage.parts.flatMap((p, i) => {
    const type = roll.targeting?.types?.[i];
    if (!p.persistent || !type || new Set(p.dice.map((d) => d.faces)).size > 1) return [];
    const dice = p.dice.length ? `${p.dice.length}d${p.dice[0].faces}` : "";
    const formula = `${dice}${p.flat ? (dice && p.flat > 0 ? "+" : "") + p.flat : ""}`;
    return formula ? [{ formula: scale === 1 ? formula : `${scale === 2 ? "2" : "\xBD"} \xD7 (${formula})`, type, source: roll.title.slice(0, 60) }] : [];
  });
}
function finalDamage(parts, view, prior = [], blockHardness) {
  const of = (list, hardness) => computeDamage({
    amount: list.reduce((n, p) => n + p.amount, 0),
    type: list[0]?.type ?? "untyped",
    parts: list,
    outcome: "none",
    ...hardness === void 0 ? {} : { blockHardness: hardness }
  }, view.defense).final;
  return prior.length ? Math.max(0, of([...prior, ...parts], blockHardness) - of(prior)) : of(parts, blockHardness);
}
function downReason(view, against2, down) {
  if (view.current > 0 || view.combatant.kind !== "pc") return null;
  if (!down) return tr("alvo j\xE1 ca\xEDdo", "target already down");
  if ((against2 === "ac" || against2 === "reflex") && !view.conditions.dying && !view.conditions.unconscious) {
    return tr(
      `${view.combatant.name} est\xE1 a 0 PV sem Morrendo nem Inconsciente marcado (\u22124 na CA e em Reflexos)`,
      `${view.combatant.name} is at 0 HP without Dying or Unconscious marked (\u22124 to AC and Reflex)`
    );
  }
  return null;
}
function attackDegree(roll, view, flat) {
  const dc = flatDc(view);
  if (!roll.check || !(view.combatant.ac > 0) || dc && flat === void 0) return void 0;
  if (dc && flat < dc) return "fail";
  const degree = degreeOfSuccess(roll.check.d20, roll.check.total, armorClass(view, roll.targeting?.covers?.[0], roll.targeting?.offGuard?.[0])) ?? void 0;
  return degree === "critSuccess" && view.combatant.immunities?.some((i) => /critical hits?/i.test(i)) ? "success" : degree;
}
function autoResolve(roll, views, combatId, decisions = /* @__PURE__ */ new Map(), down = false, { flat, prior } = {}) {
  const t = roll.targeting;
  const damage = roll.damage;
  if (!t || !damage || t.combatId !== combatId) return fail(tr("fora deste combate", "outside this combat"));
  if (t.heal) return fail(tr("cura vai por alvo", "healing goes per target"));
  if (roll.rays) return fail(tr("raios v\xE3o por impacto", "rays go per hit"));
  if (damage.basic || t.save) return fail(tr("salvaguarda dos alvos", "targets roll saves"));
  const targets = t.ids.map((id) => views.get(id));
  if (!targets.length || targets.some((v) => !v)) return fail(tr("alvo fora do encontro", "target not in the encounter"));
  if (roll.check ? t.ids.length !== 1 : !autoHit(roll)) return fail(tr("sem teste conhecido", "no known check"));
  const hit = damageParts(roll);
  const lines = [];
  const entries = [];
  for (const view of targets) {
    const { id, name, kind } = view.combatant;
    const dc = flatDc(view);
    const die = dc ? flat?.(id) : void 0;
    if (dc && die === void 0) return fail(tr("teste simples pendente", "flat check pending"));
    const line = { id, name, final: 0, ...dc ? { flat: { d20: die, dc } } : {} };
    if (roll.check) {
      if (!(view.combatant.ac > 0)) return fail(tr("CA desconhecida", "unknown AC"));
      line.degree = attackDegree(roll, view, die);
      if (!line.degree) return fail(tr("d20 inv\xE1lido", "invalid d20"));
    } else if (dc && die < dc) line.degree = "fail";
    if (line.degree === "fail" || line.degree === "critFail") {
      lines.push(line);
      continue;
    }
    if (t.review) return fail(tr("o mestre decide por alvo", "the GM decides per target"));
    const fallen = downReason(view, roll.check ? "ac" : "fortitude", down);
    if (fallen) return fail(fallen);
    const crit = line.degree === "critSuccess";
    const amount = crit ? strikeDamage("critSuccess", damage.total, damage.crit?.total) : damage.total;
    const parts = crit && hit.length > 1 && critByType(roll) || (hit.length > 1 ? scaleParts(hit, amount) : [{ ...hit[0], amount }]);
    const lasting2 = critPersistentFor(crit ? damage.crit?.persistent ?? rolledPersistent(roll, 2) : rolledPersistent(roll, 1), view);
    const full = finalDamage(parts, view, prior);
    if (roll.check && kind === "pc" && full > 0 && view.current > 0 && view.shield?.canBlock && view.blockReaction !== "none" && parts.some((p) => BLOCKABLE_TYPES.has(p.type))) {
      const decision = decisions.get(id);
      if (!decision) return { ok: false, reason: tr("aguardando Bloqueio com Escudo", "waiting for Shield Block"), block: { id, damage: full } };
      if (decision === "block") {
        const final = finalDamage(parts, view, prior, view.shield.stats.hardness);
        lines.push({ ...line, final, parts });
        entries.push({ view, amount: final, blockFrom: full, ...lasting2.length ? { persistent: lasting2 } : {} });
        continue;
      }
    }
    lines.push({ ...line, final: full, parts });
    if (full > 0 && (view.current > 0 || kind === "pc")) entries.push({ view, amount: full, ...lasting2.length ? { persistent: lasting2 } : {} });
  }
  return { ok: true, entries, lines };
}
function basicSave(roll) {
  const t = roll.targeting;
  if (!t?.save || !t.dc || t.review || !roll.damage?.basic || roll.check || roll.rays || t.shots) return null;
  return { key: t.save, dc: t.dc };
}
function npcSaveBonus(view, key) {
  const base = view.combatant.saves?.[key];
  return typeof base === "number" ? base + view.mods.total[key] : null;
}
var defenseBonus = (view, key) => key !== "perception" ? npcSaveBonus(view, key) : typeof view.combatant.perception === "number" ? view.combatant.perception + view.mods.total.perception : null;
var saveDegree = (...args) => saveResult(...args)?.degree ?? null;
function saveResult(view, key, dc, d20, incap) {
  const bonus = npcSaveBonus(view, key);
  const rolled2 = bonus === null ? null : degreeOfSuccess(d20, d20 + bonus, dc);
  if (!rolled2) return null;
  return adjustSaveDegree(
    rolled2,
    key,
    defenderUpgrades(view.combatant),
    view.combatant.kind === "pc",
    incap !== void 0 && view.combatant.level > incap
  );
}
function autoResolveSave(roll, views, combatId, answers, down = false) {
  const save = basicSave(roll);
  const t = roll.targeting;
  if (!save || !t || !roll.damage) return fail(tr("salvaguarda n\xE3o b\xE1sica", "not a basic save"));
  if (t.combatId !== combatId) return fail(tr("fora deste combate", "outside this combat"));
  const parts = damageParts(roll);
  const lines = [];
  const entries = [];
  for (const id of t.ids) {
    const view = views.get(id);
    if (!view) return fail(tr("alvo fora do encontro", "target not in the encounter"));
    const fallen = downReason(view, save.key, down);
    if (fallen) return fail(fallen);
    const answer = answers.get(id);
    if (!answer) return { ok: false, waiting: true, reason: tr("aguardando salvaguarda", "waiting for a save") };
    const rolled2 = degreeOfSuccess(answer.die, answer.die + answer.bonus, save.dc);
    if (!rolled2) return fail(tr("d20 inv\xE1lido", "invalid d20"));
    const adjusted = adjustSaveDegree(rolled2, save.key, defenderUpgrades(view.combatant), view.combatant.kind === "pc");
    const outcome = adjusted.half ? "success" : adjusted.degree;
    const final = computeDamage({ amount: roll.damage.total, type: parts[0].type, parts, outcome }, view.defense).final;
    const lasting2 = outcome === "critSuccess" ? [] : critPersistentFor(rolledPersistent(roll, outcome === "critFail" ? 2 : outcome === "fail" ? 1 : 0.5), view);
    lines.push({ id: view.combatant.id, name: view.combatant.name, degree: adjusted.degree, final, ...reviewNote(adjusted) });
    if (final > 0 && (view.current > 0 || view.combatant.kind === "pc")) entries.push({ view, amount: final, ...lasting2.length ? { persistent: lasting2 } : {} });
    if (t.chain && adjusted.degree === "critSuccess") break;
  }
  return { ok: true, entries, lines };
}
var reviewNote = ({ half, feature, review }) => half ? { note: tr(`${feature}: metade do dano`, `${feature}: half damage`) } : review && review !== "features" ? { note: tr(`confira ${review}`, `check ${review}`) } : {};
function autoResolveHeal(roll, views, combatId, answers) {
  const t = roll.targeting;
  if (!t?.heal || t.combatId !== combatId) return fail(tr("fora deste combate", "outside this combat"));
  const lines = [];
  const entries = [];
  for (const id of t.ids) {
    const view = views.get(id);
    if (!view) return fail(tr("alvo fora do encontro", "target not in the encounter"));
    const { name } = view.combatant;
    const action = healDefault(view.combatant, t.heal);
    if (action === "none") {
      lines.push({ id, name, final: 0 });
      continue;
    }
    if (action === "heal") {
      const healed = Math.max(0, Math.min(t.heal.heal, view.maxHp - view.current));
      lines.push({ id, name, final: 0, healed });
      if (healed) entries.push({ view, amount: 0, heal: healed });
      continue;
    }
    const fallen = downReason(view, "fortitude", false);
    if (fallen) return fail(fallen);
    const answer = answers.get(id);
    const rolled2 = answer && t.dc ? degreeOfSuccess(answer.die, answer.die + answer.bonus, t.dc) : null;
    if (!rolled2) return fail(tr("salvaguarda desconhecida", "unknown save"));
    const adjusted = adjustSaveDegree(rolled2, "fortitude", defenderUpgrades(view.combatant), view.combatant.kind === "pc");
    const final = computeDamage({ amount: t.heal.damage, type: t.heal.type ?? "untyped", outcome: adjusted.half ? "success" : adjusted.degree }, view.defense).final;
    lines.push({ id, name, degree: adjusted.degree, final, ...reviewNote(adjusted) });
    if (final > 0 && (view.current > 0 || view.combatant.kind === "pc")) entries.push({ view, amount: final });
  }
  return { ok: true, entries, lines };
}

// src/modules/initiative-tracker/conditionPlan.ts
init_define_import_meta_env();

// src/modules/character-viewer/components/useConditions.ts
init_define_import_meta_env();

// src/modules/character-viewer/components/useSharedState.ts
init_define_import_meta_env();

// src/services/tableState.ts
init_define_import_meta_env();

// src/services/mesa.ts
init_define_import_meta_env();
var MESAS = [
  { id: "casa-do-gordo", nome: "Casa do Gordo Online", legacy: true },
  { id: "arton-1515", nome: "Arton 1515" }
];
var LEGACY = MESAS.find((m) => m.legacy);
var STORAGE_KEY = "pf2e:mesa";
var publicAccounts = (define_import_meta_env_default ?? {}).VITE_SAAS_ENABLED === "1";
var isUserMesa = (id) => /^m-[0-9a-f]{32}$/.test(id);
var byId = (id) => MESAS.find((m) => m.id === id) ?? (id && isUserMesa(id) ? { id, nome: tr("Mesa", "Table") } : null);
function readStored2() {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}
function store(id) {
  try {
    localStorage.setItem(STORAGE_KEY, id);
    return localStorage.getItem(STORAGE_KEY) === id;
  } catch {
    return false;
  }
}
var asked = false;
function resolve() {
  if (typeof window === "undefined") return LEGACY;
  const url = new URL(window.location.href);
  const fromLink = url.searchParams.get("mesa");
  if (fromLink !== null) {
    url.searchParams.delete("mesa");
    window.history.replaceState(window.history.state, "", url.pathname + url.search + url.hash);
    const mesa = byId(fromLink);
    if (mesa) {
      store(mesa.id);
      asked = true;
      return mesa;
    }
  }
  return byId(readStored2()) ?? LEGACY;
}
var currentMesa = resolve();
function stateApi(query = "", mesa = currentMesa.id) {
  if (mesa === LEGACY.id) return `/api/state${query}`;
  return `/api/state${query ? `${query}&` : "?"}mesa=${encodeURIComponent(mesa)}`;
}
function mesaKey(key) {
  if (currentMesa.legacy) return key;
  return key.replace(/^pf2e:/, `pf2e:m:${currentMesa.id}:`);
}

// src/services/supabase.ts
init_define_import_meta_env();

// src/services/deviceStorage.ts
init_define_import_meta_env();
var CACHE_RE = /^pf2e:(v\d+|gear|item|shield|rule):/;
var RESERVE = "x".repeat(64 * 1024);
var RESERVE_KEY = "pf2e:reserve";
function dropCaches() {
  try {
    const keys = Object.keys(localStorage).filter((k) => CACHE_RE.test(k));
    for (const k of keys) localStorage.removeItem(k);
    return keys.length;
  } catch {
    return 0;
  }
}
function tryWrite(key, value) {
  try {
    localStorage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}
var writeOrMakeRoom = (key, value) => tryWrite(key, value) || dropCaches() > 0 && tryWrite(key, value);
function ensureRoom() {
  writeOrMakeRoom(RESERVE_KEY, RESERVE);
  try {
    localStorage.removeItem(RESERVE_KEY);
  } catch {
  }
}
var memory = /* @__PURE__ */ new Map();
var sessionStore = {
  getItem(key) {
    if (memory.has(key)) return memory.get(key);
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  },
  setItem(key, value) {
    if (writeOrMakeRoom(key, value)) memory.delete(key);
    else memory.set(key, value);
  },
  removeItem(key) {
    memory.delete(key);
    try {
      localStorage.removeItem(key);
    } catch {
    }
  }
};

// src/services/supabase.ts
var env = define_import_meta_env_default ?? {};
var URL2 = env.VITE_SUPABASE_URL;
var KEY = env.VITE_SUPABASE_PUBLISHABLE_KEY;
var SESSION_KEY = "pf2e:supabase:auth";
var isSupabaseConfigured = Boolean(URL2 && KEY);
var authClientPromise = null;
var readyPromise = null;
var userId = null;
var accessToken = null;
function getAuthClient() {
  if (!isSupabaseConfigured) return Promise.resolve(null);
  if (!authClientPromise) {
    authClientPromise = createAuthClient().then((client) => {
      if (!client) authClientPromise = null;
      return client;
    });
  }
  return authClientPromise;
}
async function createAuthClient() {
  try {
    const { createClient } = await Promise.resolve().then(() => __toESM(require_supabase_js(), 1));
    ensureRoom();
    const client = createClient(URL2, KEY, {
      auth: { persistSession: true, autoRefreshToken: true, storage: sessionStore, storageKey: SESSION_KEY, flowType: "pkce" }
    });
    client.auth.onAuthStateChange((_event, session) => {
      accessToken = session?.access_token ?? null;
      userId = session?.user.id ?? null;
    });
    return client;
  } catch (error) {
    console.warn("[supabase] N\xE3o carregou o SDK:", error);
    return null;
  }
}
function getSupabase() {
  if (!isSupabaseConfigured) return Promise.resolve(null);
  if (!readyPromise) {
    readyPromise = openSession().then((client) => {
      if (!client) readyPromise = null;
      return client;
    });
  }
  return readyPromise;
}
async function openSession() {
  const client = await getAuthClient();
  if (!client) return null;
  try {
    const { data } = await client.auth.getSession();
    const session = data.session;
    if (!session || session.user.is_anonymous) return null;
    userId = session.user.id;
    accessToken = session.access_token;
    await client.realtime.setAuth(accessToken);
    return client;
  } catch (error) {
    console.warn("[supabase] Sem sess\xE3o neste aparelho:", error);
    return null;
  }
}
async function listenMesaChannel(name, handlers, onLive) {
  const client = await getSupabase();
  if (!client) return null;
  const channel = client.channel(`mesa:${currentMesa.id}:${name}`, { config: { private: true } });
  for (const [event, handler] of Object.entries(handlers)) {
    channel.on("broadcast", { event }, ({ payload }) => handler(payload));
  }
  channel.subscribe((state) => onLive(state === "SUBSCRIBED"));
  return () => {
    void client.removeChannel(channel);
  };
}

// src/services/tableState.ts
var CACHE_PREFIX = mesaKey("pf2e:table:v1:");
var cacheKey = (slug, field) => `${CACHE_PREFIX}${slug}:${field}`;
function readLocal(slug, field) {
  try {
    const raw = localStorage.getItem(cacheKey(slug, field));
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}
function writeLocal(slug, field, data) {
  try {
    localStorage.setItem(cacheKey(slug, field), JSON.stringify(data));
  } catch {
  }
}
var status = { phase: "idle", lastSyncedAt: null, storeReady: true, live: false };
var statusListeners = /* @__PURE__ */ new Set();
function setStatus(patch) {
  status = { ...status, ...patch };
  statusListeners.forEach((l) => l(status));
}
var snapshots = /* @__PURE__ */ new Map();
var snapshotListeners = /* @__PURE__ */ new Map();
function storedField(slug, field) {
  const snapshot = snapshots.get(slug);
  return snapshot ? snapshot[field] ?? null : readLocal(slug, field);
}
function publishSnapshot(slug, snapshot) {
  snapshots.set(slug, snapshot);
  snapshotListeners.get(slug)?.forEach((l) => l(snapshot));
}
var changeListeners = /* @__PURE__ */ new Set();
var noteChange = (slug, field, data) => changeListeners.forEach((l) => l(slug, field, data));
var inflight = /* @__PURE__ */ new Map();
function loadCharacter(slug, force = false) {
  if (!force) {
    const cached = snapshots.get(slug);
    if (cached) return Promise.resolve(cached);
    const pending2 = inflight.get(slug);
    if (pending2) return pending2;
  }
  setStatus({ phase: "loading" });
  startRealtime();
  const promise = (async () => {
    try {
      const r = await fetch(stateApi(`?char=${encodeURIComponent(slug)}`));
      if (!r.ok) throw new Error(String(r.status));
      const body = await r.json();
      const snapshot = {};
      Object.entries(body.fields ?? {}).forEach(([field, entry]) => {
        snapshot[field] = entry?.data;
        noteSeen(`${slug}/${field}`, entry?.updatedAt);
      });
      for (const entry of pending.values()) {
        if (entry.slug === slug) snapshot[entry.field] = entry.data;
      }
      publishSnapshot(slug, snapshot);
      loadedSlugs.add(slug);
      setStatus({
        phase: "idle",
        lastSyncedAt: Date.now(),
        storeReady: body.storeReady !== false
      });
      return snapshot;
    } catch {
      setStatus({ phase: "offline" });
      return snapshots.get(slug) ?? {};
    } finally {
      inflight.delete(slug);
    }
  })();
  inflight.set(slug, promise);
  return promise;
}
var pending = /* @__PURE__ */ new Map();
var loadedSlugs = /* @__PURE__ */ new Set();
var lastSeen = /* @__PURE__ */ new Map();
function noteSeen(id, updatedAt) {
  if (typeof updatedAt === "number" && updatedAt > (lastSeen.get(id) ?? 0)) lastSeen.set(id, updatedAt);
}
function applyRemote(msg) {
  const { slug, field, data, updatedAt } = msg;
  if (typeof slug !== "string" || typeof field !== "string" || typeof updatedAt !== "number") return;
  if (data === void 0 || data === null) return;
  const id = `${slug}/${field}`;
  if (pending.has(id)) return;
  if (updatedAt <= (lastSeen.get(id) ?? 0)) return;
  lastSeen.set(id, updatedAt);
  noteChange(slug, field, data);
  if (JSON.stringify(storedField(slug, field)) === JSON.stringify(data)) return;
  writeLocal(slug, field, data);
  const snapshot = snapshots.get(slug);
  if (snapshot) snapshot[field] = data;
  snapshotListeners.get(slug)?.forEach((l) => l({ [field]: data }));
}
function resync() {
  for (const slug of snapshots.keys()) void loadCharacter(slug, true);
}
var realtimeStarted = false;
var hiddenSince = null;
function startRealtime() {
  if (realtimeStarted || typeof window === "undefined") return;
  realtimeStarted = true;
  void listenMesaChannel(
    "state",
    { state: (payload) => applyRemote(payload) },
    (live) => {
      if (live !== status.live) setStatus({ live });
      if (live) resync();
    }
  ).then((stop) => {
    if (!stop) realtimeStarted = false;
  });
}
if (typeof document !== "undefined") {
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") {
      hiddenSince = Date.now();
      return;
    }
    if (status.live && hiddenSince !== null && Date.now() - hiddenSince > 1e4) resync();
    hiddenSince = null;
  });
}

// src/modules/character-viewer/sheetAccess.ts
init_define_import_meta_env();
var import_react = __toESM(require_react(), 1);
var SheetReadOnlyContext = (0, import_react.createContext)(false);
var SheetReadOnlyProvider = SheetReadOnlyContext.Provider;

// src/modules/character-viewer/charId.ts
init_define_import_meta_env();
var slugify = (value) => value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 64);
var SLUG_ALIASES = {
  "thalos-alba": "thalos"
};
var charSlugFromName = (name) => {
  const slug = slugify(name || "") || "sem-nome";
  return SLUG_ALIASES[slug] ?? slug;
};

// src/modules/character-viewer/components/useConditions.ts
function sanitizeConditions(raw) {
  if (!raw || typeof raw !== "object") return {};
  const state = {};
  Object.entries(raw).forEach(([id, v]) => {
    if (!CONDITIONS_BY_ID[id]) return;
    const n = Math.max(1, Math.floor(Number(v) || 1));
    state[id] = CONDITIONS_BY_ID[id].valued ? n : 1;
  });
  return state;
}

// src/modules/character-viewer/spellEffects.ts
init_define_import_meta_env();
var HEROISM_KEY = "on:heroism";
function spellEffectOf(name, rank) {
  const at = (base) => Math.max(base, rank ?? base);
  switch (name.trim().toLowerCase()) {
    case "heroism": {
      const bonus = at(3) >= 9 ? 3 : at(3) >= 6 ? 2 : 1;
      return { kind: "heroism", bonus, max: 1, summary: tr(`+${bonus} em ataques, Percep\xE7\xE3o, salvaguardas e per\xEDcias por 10 minutos`, `+${bonus} to attacks, Perception, saves and skills for 10 minutes`) };
    }
    case "invisibility":
      return { kind: "condition", id: "invisible", max: 1, ...at(2) >= 4 ? { turns: 10 } : {}, summary: at(2) >= 4 ? tr("Invis\xEDvel por 1 minuto, mesmo depois de agir", "Invisible for 1 minute, even after hostile actions") : tr("Invis\xEDvel por 10 minutos ou at\xE9 uma a\xE7\xE3o hostil", "Invisible for 10 minutes or until a hostile action") };
    case "blur":
      return { kind: "condition", id: "concealed", max: 1, turns: 10, summary: tr("Ocultado por 1 minuto", "Concealed for 1 minute") };
    case "haste":
      return { kind: "condition", id: "quickened", max: at(3) >= 7 ? 6 : 1, turns: 10, summary: tr("Acelerado por 1 minuto (Golpe ou Andar)", "Quickened for 1 minute (Strike or Stride)") };
    case "false vitality":
    case "false life": {
      const amount = 10 + 3 * (at(2) - 2);
      return { kind: "temp", amount, summary: tr(`${amount} PV tempor\xE1rios por 8 horas`, `${amount} temporary HP for 8 hours`) };
    }
    default:
      return null;
  }
}
var heroismOf = (uses) => {
  const n = Math.floor(Number(uses?.[HEROISM_KEY]) || 0);
  return n >= 1 && n <= 3 ? n : 0;
};
var HEROISM_TARGETS = [
  "attackStr",
  "attackDex",
  "attackSpell",
  "perception",
  "fortitude",
  "reflex",
  "will",
  "skillStr",
  "skillDex",
  "skillCon",
  "skillInt",
  "skillWis",
  "skillCha"
];
function withHeroism(mods, bonus) {
  if (!bonus) return mods;
  const total = { ...mods.total };
  const parts = { ...mods.parts };
  const mine = { from: "Heroism", type: "status", value: bonus };
  for (const t of HEROISM_TARGETS) {
    total[t] += bonus;
    parts[t] = [...parts[t], mine];
  }
  return { ...mods, total, parts };
}

// src/modules/initiative-tracker/monsterEffects.ts
init_define_import_meta_env();

// src/modules/initiative-tracker/monsterOutcomes.ts
init_define_import_meta_env();
var TYPES = [...DAMAGE_TYPES2.filter((t) => t !== "untyped" && t !== "precision"), "positive", "negative", "good", "evil", "lawful", "chaotic"].join("|");
var AMOUNT2 = String.raw`\d+\s*d\s*\d+(?:\s*[+-]\s*\d+)?|\d+`;
var PERSISTENT = new RegExp(String.raw`(?<![+\d-])(${AMOUNT2})\s+persistent\s+(${TYPES})(?:\s+damage)?`, "gi");
var PIECE = new RegExp(String.raw`(?<![+\d-])(${AMOUNT2})\s+(${TYPES})\b(?!\s+(?:or|resistance|weakness))(?:\s+damage)?`, "gi");
var ANY_DAMAGE = new RegExp(String.raw`(?<![+\d-])(?:${AMOUNT2})\s+(?:(?:extra|additional|${TYPES})\s+)*(?:(?:${TYPES})\b|damage\b)`, "gi");
var IMPOSED = {
  blinded: "blinded",
  clumsy: "clumsy",
  confused: "confused",
  controlled: "controlled",
  dazzled: "dazzled",
  deafened: "deafened",
  doomed: "doomed",
  drained: "drained",
  enfeebled: "enfeebled",
  fascinated: "fascinated",
  fatigued: "fatigued",
  fleeing: "fleeing",
  "flat-footed": "off-guard",
  frightened: "frightened",
  grabbed: "grabbed",
  immobilized: "immobilized",
  "off-guard": "off-guard",
  paralyzed: "paralyzed",
  petrified: "petrified",
  prone: "prone",
  restrained: "restrained",
  sickened: "sickened",
  slowed: "slowed",
  stunned: "stunned",
  stupefied: "stupefied",
  unconscious: "unconscious"
};
var isImposed = (id) => Object.values(IMPOSED).includes(id);
var MENTION = new RegExp(String.raw`\b(${Object.keys(IMPOSED).join("|")})\b(?:\s+(\d+)\b(?!\s*(?:feet|rounds?|minutes?)))?`, "gi");
var WORDS = ["one", "two", "three", "four", "five", "six"];
var SPAN = String.raw`(\d+d\d+|\d+|${WORDS.join("|")})\s+(round|minute|hour|day|week|month|year)s?`;
var LASTS = new RegExp(String.raw`\b(?:for|lasts?|(?:is|to))\s+(?:up to\s+)?${SPAN}|\buntil\s+the\s+(end|start|beginning)\s+of\s+(its|their|his|her|your|that creature(?:'|’)s|[^.,;]{1,60}?(?:'|’)s?)\s+next\s+turn|\buntil\s+(its|their|his|her|your)\s+next\s+turn\s+begins`, "i");
var LEAD = new RegExp([
  String.raw`\bon a (critical failure|failure|failed save|success(?:ful save)?|critical success)\b(?! or)`,
  String.raw`\b(?:if|when) (?:it|they|he|she|(?:the|a|that) (?:creature|target|victim|save)) (critically fails?|fails?|succeeds?)\b(?! (?:the |this |that )?second\b)(?: (?:at )?(?:its|the|this|their|his|her) (?:save|saving throw))?`,
  String.raw`\b(?:a|an|any|each|the)? ?(?:creatures?|targets?|enem(?:y|ies))(?: in the area)? (?:that|who) (critically fails?|fails?|succeeds?)\b(?: (?:at )?(?:its|the|this|their) (?:save|saving throw))?`,
  String.raw`(?:succeeds?|attempts?|makes?) (?:at |on )?(?:an? )?(?:DC \d+ )?(?:basic )?(?:Reflex|Fortitude|Will)(?: save| saving throw)?(?: \([^)]*\))?,? or (?=(?:be|become|fall|take|suffer)\b)`
].join("|"), "gi");
var TOUCHES = new RegExp(String.raw`\b(?:damage|effects? lasts?|${Object.keys(IMPOSED).join("|")})\b`, "i");
var MENTION_ANY = new RegExp(MENTION.source, "i");
var lastsLabel = ({ turns, of, at }) => {
  if (of === "source" && at === "start") return turns === 1 ? tr("1 rodada", "1 round") : turns === 10 ? tr("1 minuto", "1 minute") : Number(turns) % 10 === 0 ? tr(`${Number(turns) / 10} minutos`, `${Number(turns) / 10} minutes`) : tr(`${turns} rodadas`, `${turns} rounds`);
  const when = at === "end" ? tr("fim", "end") : tr("in\xEDcio", "start");
  return of === "target" ? tr(`at\xE9 o ${when} do pr\xF3ximo turno`, `until the ${when} of its next turn`) : tr(`at\xE9 o ${when} do pr\xF3ximo turno do monstro`, `until the ${when} of the monster's next turn`);
};
var conditionLabel = ({ id, value, lasts }) => {
  const def = CONDITIONS_BY_ID[id];
  return `${def.name}${def.valued ? ` ${value}` : ""}${lasts ? ` (${lastsLabel(lasts)})` : ""}`;
};

// src/modules/initiative-tracker/timers.ts
init_define_import_meta_env();
function timerFor(lasts, source, target, activeId) {
  const by = lasts.of === "source" ? source : target;
  return { by, at: lasts.at, left: Number(lasts.turns) + (lasts.at === "end" && by === activeId ? 1 : 0) };
}
function sanitizeTimers(raw) {
  if (!raw || typeof raw !== "object") return void 0;
  const entries = Object.entries(raw).filter(([, t]) => t && typeof t.by === "string" && (t.at === "start" || t.at === "end") && Number.isInteger(t.left) && t.left > 0).map(([id, t]) => [id, { by: t.by, at: t.at, left: t.left }]);
  return entries.length ? Object.fromEntries(entries) : void 0;
}

// src/modules/initiative-tracker/monsterEffects.ts
var ALSO = { "off-guard": ["flat-footed"], frightened: ["fear", "fear effects"], unconscious: ["sleep"] };
var resists = (view, id) => {
  const immune = [...view.combatant.immunities, ...view.defense.immunities].map((i) => i.trim().toLowerCase());
  return [id, ...ALSO[id] ?? []].some((name) => immune.includes(name));
};
function planConditions(view, stored, outcome, source, activeId) {
  const { combatant } = view;
  if (!outcome || combatant.kind === "npc" && view.current <= 0) return [];
  return outcome.conditions.flatMap((c) => {
    const now = stored[c.id] ?? 0;
    if (resists(view, c.id) || (view.conditions[c.id] ?? 0) > c.value) return [];
    const timer = c.lasts ? timerFor(c.lasts, source, combatant.id, activeId) : null;
    const before = { value: now, rounds: combatant.durations[c.id] ?? null, timer: combatant.timers?.[c.id] ?? null };
    if (now === c.value) {
      const left = before.timer?.left ?? before.rounds;
      if (left === null || timer && timer.left <= left) return [];
    }
    return [{ id: c.id, value: c.value, timer, before }];
  });
}
function effectLabels(view, outcome) {
  if (!outcome || view.combatant.kind === "npc" && view.current <= 0) return [];
  return [
    ...critPersistentFor(outcome.persistent, view).map((p) => tr(`${p.formula} ${damageTypeLabel(p.type).toLowerCase()} persistente`, `${p.formula} persistent ${damageTypeLabel(p.type).toLowerCase()}`)),
    ...outcome.conditions.filter((c) => !resists(view, c.id)).map(conditionLabel)
  ];
}
function drainedLoss(view, outcome) {
  const next = outcome.conditions.find((c) => c.id === "drained")?.value ?? 0;
  if (!next || resists(view, "drained")) return 0;
  return Math.min(view.current, Math.max(1, view.combatant.level) * Math.max(0, next - (view.conditions.drained ?? 0)));
}

// src/modules/initiative-tracker/conditionPlan.ts
var nullable = (v) => v === void 0 ? null : v;
var without = (raw, ids) => Object.fromEntries(Object.entries(raw ?? {}).filter(([id]) => !ids.includes(id)));
function conditionChanges(view, raw, slice, outcome, source, activeId) {
  const { combatant } = view;
  const stored = sanitizeConditions(slice ? slice.conditions : raw.conditions);
  const plans = planConditions(view, stored, outcome, source, activeId);
  if (!plans.length) return [];
  const ids = plans.map((p) => p.id);
  const conditions = { ...stored, ...Object.fromEntries(plans.map((p) => [p.id, p.value])) };
  const before = {};
  const after = {};
  const timed = Object.fromEntries(plans.flatMap((p) => p.timer && p.timer.left > 0 ? [[p.id, p.timer]] : []));
  if (Object.keys(timed).length || ids.some((id) => raw.timers?.[id])) {
    before.timers = nullable(raw.timers);
    after.timers = { ...without(raw.timers, ids), ...timed };
  }
  if (ids.some((id) => raw.durations?.[id] !== void 0)) {
    before.durations = nullable(raw.durations);
    after.durations = without(raw.durations, ids);
  }
  const lost = drainedLoss(view, { conditions: plans });
  if (!slice) {
    Object.assign(before, { conditions: nullable(raw.conditions) }, lost ? { current: raw.current } : {});
    Object.assign(after, { conditions }, lost ? { current: view.current - lost } : {});
    return [{ kind: "npc", id: combatant.id, before, after }];
  }
  const { slug } = combatant;
  return [
    ...Object.keys(after).length ? [{ kind: "npc", id: combatant.id, before, after }] : [],
    pcChange(slug, "conditions", slice.conditions, conditions, {}),
    ...lost ? [pcChange(slug, "hp", slice.hp, { current: view.current - lost, temp: view.temp }, { current: view.current, temp: view.temp })] : []
  ];
}
var pcChange = (slug, field, before, after, empty) => ({ kind: "pc", slug, field, before: nullable(before), after, ...before == null ? { restore: empty } : {} });
function grantChanges(view, raw, slice, effect, source, activeId) {
  if (effect.kind === "condition") {
    return conditionChanges(view, raw, slice, { conditions: [{ id: effect.id, value: 1, ...effect.turns ? { lasts: { turns: effect.turns, of: "source", at: "start" } } : {} }] }, source, activeId);
  }
  if (effect.kind !== "heroism" || !slice || view.combatant.kind !== "pc") return null;
  return heroismOf(slice.uses) >= effect.bonus ? [] : [pcChange(view.combatant.slug, "uses", slice.uses, { ...slice.uses, [HEROISM_KEY]: effect.bonus }, {})];
}
function mergeChanges(first, then) {
  const out = [...first];
  for (const b of then) {
    const i = out.findIndex((a2) => a2.kind === "npc" ? b.kind === "npc" && a2.id === b.id : b.kind === "pc" && a2.slug === b.slug && a2.field === b.field);
    const a = out[i];
    if (!a) out.push(b);
    else if (a.kind === "npc" && b.kind === "npc") out[i] = { ...a, before: { ...b.before, ...a.before }, after: { ...a.after, ...b.after } };
    else out[i] = { ...a, after: b.after };
  }
  return out;
}

// src/modules/initiative-tracker/critRiders.ts
init_define_import_meta_env();
var ROUND = { turns: 1, of: "source", at: "start" };
var NEXT_TURN = { turns: 1, of: "source", at: "end" };
var MINUTE = { turns: 10, of: "source", at: "start" };
var on = (id, value = 1, lasts) => ({ id, value, ...lasts ? { lasts } : {} });
var failed = (effect, worse = effect) => ({ fail: effect, critFail: worse });
var is = (view, trait) => view.combatant.kind === "npc" && (view.combatant.traits ?? []).some((t) => t.toLowerCase() === trait);
var feet = (n) => tr(`${String(n * 0.3).replace(".", ",")} m`, `${n} feet`);
var RIDERS = {
  frost: (_, greater) => ({ name: "Frost", save: { key: "fortitude", dc: greater ? 34 : 24 }, by: failed({ conditions: [on("slowed", 1, NEXT_TURN)] }) }),
  // "Deafened for 1 minute (or 1 hour on a critical failure)"; na Greater, permanente. Sem prazo = fica até o mestre tirar.
  thundering: (_, greater) => ({
    name: "Thundering",
    save: { key: "fortitude", dc: greater ? 34 : 24 },
    by: failed({ conditions: [on("deafened", 1, greater ? void 0 : MINUTE)] }, { conditions: [on("deafened")] })
  }),
  brilliant: (_, greater) => ({ name: "Brilliant", save: { key: "fortitude", dc: greater ? 41 : 29 }, by: failed({ conditions: [on("blinded", 1, ROUND)] }) }),
  fearsome: (_, greater) => ({ name: "Fearsome", traits: ["emotion", "fear", "mental"], sure: { conditions: [on("frightened", greater ? 2 : 1)] } }),
  vitalizing: (view, greater) => !is(view, "undead") ? null : {
    name: "Vitalizing",
    sure: { conditions: greater ? [on("enfeebled"), on("stupefied")] : [on("enfeebled", 1, NEXT_TURN)] }
  },
  impactful: (_, greater) => ({
    name: "Impactful",
    save: { key: "fortitude", dc: greater ? 37 : 27 },
    by: failed({ text: tr(`Voc\xEA pode empurr\xE1-lo ${feet(greater ? 10 : 5)}`, `You can push it ${feet(greater ? 10 : 5)}`) })
  }),
  rooting: () => ({ name: "Rooting", sure: { conditions: [on("immobilized", 1, ROUND), on("clumsy", 1, ROUND)] } }),
  disrupting: (view, greater) => !is(view, "undead") ? null : !greater ? { name: "Disrupting", sure: { conditions: [on("enfeebled", 1, NEXT_TURN)] } } : { name: "Disrupting", save: { key: "fortitude", dc: 34, incap: 14 }, by: {
    critSuccess: { conditions: [on("enfeebled", 1, NEXT_TURN)] },
    success: { conditions: [on("enfeebled", 2, NEXT_TURN)] },
    fail: { conditions: [on("enfeebled", 3, NEXT_TURN)] },
    critFail: { text: tr("Destru\xEDdo (o mestre marca)", "Destroyed (the GM marks it)") }
  } },
  crushing: (_, greater) => ({ name: "Crushing", sure: { conditions: [on("clumsy", greater ? 2 : 1, NEXT_TURN), on("enfeebled", greater ? 2 : 1, NEXT_TURN)] } }),
  bloodthirsty: (view) => view.persistent.some((p) => p.type === "bleed") ? { name: "Bloodthirsty", sure: { conditions: [on("drained")] } } : null,
  flickering: () => ({ name: "Flickering", traits: ["visual"], sure: { conditions: [on("dazzled", 1, ROUND)] } }),
  nightmare: (view) => ({ name: "Nightmare", traits: ["emotion", "fear", "mental"], sure: { conditions: [on("stupefied"), ...view.conditions.stupefied ? [on("frightened", 2)] : []] } }),
  "giant-killing": (view, greater) => !is(view, "giant") ? null : !greater ? { name: "Giant-Killing", sure: { conditions: [on("enfeebled", 1, NEXT_TURN)] } } : { name: "Giant-Killing", save: { key: "fortitude", dc: 34 }, by: {
    critSuccess: { conditions: [on("enfeebled", 1, NEXT_TURN)] },
    success: { conditions: [on("enfeebled", 2, NEXT_TURN)], dice: { formula: "1d10", type: "mental" } },
    fail: { conditions: [on("enfeebled", 2, MINUTE)], dice: { formula: "2d10", type: "mental" } },
    critFail: { conditions: [on("enfeebled", 4, MINUTE)], dice: { formula: "4d10", type: "mental" } }
  } },
  // "Whichever type of damage would harm the creature": nada fere assim um constructo.
  deathdrinking: (view) => is(view, "construct") ? null : { name: "Deathdrinking", sure: { dice: { formula: "1d6", type: is(view, "undead") ? "vitality" : "void" } } },
  demolishing: (view) => !is(view, "construct") ? null : { name: "Demolishing", sure: { persistent: [{ formula: "1d12", type: "force", source: "Demolishing" }] } },
  anchoring: (_, greater) => ({ name: "Anchoring", save: { key: "will", dc: greater ? 38 : 27 }, by: {
    ...greater ? { critSuccess: { text: tr("Preso a este plano por 1 rodada", "Anchored to this plane for 1 round") } } : {},
    success: { text: tr("Preso a este plano por 1 minuto", "Anchored to this plane for 1 minute") },
    fail: { text: tr("Preso a este plano por 10 minutos", "Anchored to this plane for 10 minutes") },
    critFail: { text: tr("Preso a este plano por 1 hora", "Anchored to this plane for 1 hour") }
  } }),
  // Especialização crítica. A salvaguarda é contra a CD de classe de quem atacou.
  "spec sword": (_, grievous) => ({ name: spec("Sword"), sure: { conditions: [on("off-guard", 1, grievous ? NEXT_TURN : ROUND)] } }),
  "spec spear": (_, grievous) => ({ name: spec("Spear"), sure: { conditions: [on("clumsy", 1, { ...ROUND, turns: grievous ? 2 : 1 })] } }),
  "spec brawling": (_, _g, link) => against("Brawling", "fortitude", link, on("slowed", 1, NEXT_TURN)),
  "spec firearm": (_, _g, link) => against("Firearm", "fortitude", link, on("stunned")),
  "spec sling": (_, _g, link) => against("Sling", "fortitude", link, on("stunned")),
  "spec flail": (_, _g, link) => against("Flail", "reflex", link, on("prone")),
  "spec hammer": (_, _g, link) => against("Hammer", "fortitude", link, on("prone"))
};
var spec = (group) => tr(`Especializa\xE7\xE3o \xB7 ${group}`, `Specialization \xB7 ${group}`);
var against = (group, key, link, condition) => link.dc ? { name: spec(group), save: { key, dc: link.dc }, by: failed({ conditions: [condition] }) } : null;
var parse = (id) => id.startsWith("greater ") ? [id.slice(8), true] : [id, false];
var IGNORES = { flaming: "fire", frost: "cold", shock: "electricity", corrosive: "acid", thundering: "sonic", astral: "spirit", decaying: "void", "giant-killing": "mental" };
function piercing(view, links) {
  const types = (links ?? []).flatMap(({ id }) => {
    const [base, greater] = parse(id);
    return greater && IGNORES[base] ? [IGNORES[base]] : [];
  });
  if (!types.length) return view;
  const resistances = Object.fromEntries(Object.entries(view.defense.resistances).filter(([type]) => !types.includes(type)));
  const immunities = types.includes("void") ? view.defense.immunities.filter((i) => i.toLowerCase() !== "void") : view.defense.immunities;
  return { ...view, defense: { ...view.defense, resistances, immunities } };
}
function critRiders(links, view, views, strike, die) {
  const out = { lines: [], conditions: [], persistent: [], damage: 0, splash: [] };
  for (const link of links) {
    const [base, greater] = parse(link.id);
    if (base === "shock" || base === "spec axe") {
      const axe = base === "spec axe";
      const [amount, type] = axe ? [strike.weapon, strike.weaponType] : [strike.arc, "electricity"];
      const effects = [...new Set(link.ids ?? [])].slice(0, axe && !link.grievous ? 1 : 2).flatMap((id) => {
        const other = views.get(id);
        if (!other || id === view.combatant.id || amount <= 0 || other.combatant.kind === "npc" && other.current <= 0) return [];
        if (axe && !(other.combatant.ac > 0 && strike.ac(other) < strike.attack)) return [tr(`${other.combatant.name}: n\xE3o atingido`, `${other.combatant.name}: not hit`)];
        const hurt = computeDamage({ amount, type, outcome: "none" }, piercing(other, axe ? [] : [link]).defense).final;
        if (hurt) out.splash.push({ view: other, amount: hurt });
        return [`${other.combatant.name} \u2212${hurt} ${damageTypeLabel(type).toLowerCase()}`];
      });
      if (effects.length) out.lines.push({ name: axe ? spec("Axe") : "Shock", state: "applied", effects });
      continue;
    }
    const rider = strike.down ? null : RIDERS[base]?.(view, base.startsWith("spec ") ? !!link.grievous : greater, link);
    if (!rider) continue;
    const line = { name: rider.name };
    out.lines.push(line);
    if (rider.traits?.some((t) => isImmune(view.defense.immunities, t))) {
      line.state = "immune";
      continue;
    }
    let effect = rider.sure;
    if (rider.save) {
      const { key, dc, incap } = rider.save;
      const bonus = npcSaveBonus(view, key);
      if (bonus === null) {
        line.state = "check";
        continue;
      }
      const mod = bonus - (link.grievous && (base === "spec brawling" || base === "spec firearm") ? 4 : 0);
      const d20 = die(`${link.id}:save`, 20);
      const degree = saveDegree(view, key, dc + bonus - mod, d20, incap);
      Object.assign(line, { against: key, dc, degree, save: { d20, mod } });
      effect = rider.by?.[degree];
    } else line.state = "applied";
    if (!effect) continue;
    const outcome = { conditions: effect.conditions ?? [], ...effect.persistent ? { persistent: effect.persistent } : {} };
    const labels = [...effectLabels(view, outcome), ...effect.text ? [effect.text] : []];
    if (labels.length) line.effects = labels;
    else if (!effect.dice) {
      line.effects = [tr("Imune", "Immune")];
    }
    out.conditions.push(...outcome.conditions.filter((c) => !resists(view, c.id)));
    out.persistent.push(...critPersistentFor(effect.persistent, view));
    const f = effect.dice && parseFormula(effect.dice.formula);
    if (f) {
      const rolled2 = Array.from({ length: f.count }, (_, n) => die(`${link.id}:${n}`, f.faces)).reduce((a, b) => a + b, f.flat);
      const hurt = computeDamage({ amount: rolled2, type: effect.dice.type, outcome: "none" }, piercing(view, [link]).defense).final;
      if (hurt) line.damage = hurt;
      out.damage += hurt;
    }
  }
  const worst = /* @__PURE__ */ new Map();
  const span = (c) => c.lasts ? Number(c.lasts.turns) + (c.lasts.at === "end" ? 0.5 : 0) : Infinity;
  for (const c of out.conditions) {
    const seen = worst.get(c.id);
    if (!seen || c.value > seen.value || c.value === seen.value && span(c) > span(seen)) worst.set(c.id, c);
  }
  out.conditions = [...worst.values()];
  return out;
}

// src/modules/initiative-tracker/stageParse.ts
init_define_import_meta_env();
var stripTemplates = (text) => String(text || "").replace(/<%[A-Z]+%\d*%*>([^<]*)<%END>/g, "$1");
var stripLinks = (text) => String(text || "").replace(/\[([^\]]*)\]\([^)]*\)/g, "$1");
var cleanAon = (text) => stripLinks(stripTemplates(text)).replace(/<[^>]*>/g, "").replace(/[*_]/g, "").replace(/\s+/g, " ").trim();
var CONDITION_WORDS = [
  ["clumsy", "clumsy"],
  ["enfeebled", "enfeebled"],
  ["stupefied", "stupefied"],
  ["drained", "drained"],
  ["frightened", "frightened"],
  ["sickened", "sickened"],
  ["fatigued", "fatigued"],
  ["off-guard", "off-guard"],
  ["flat-footed", "off-guard"],
  ["prone", "prone"],
  ["fascinated", "fascinated"],
  ["encumbered", "encumbered"],
  ["blinded", "blinded"],
  ["deafened", "deafened"],
  ["dazzled", "dazzled"],
  ["concealed", "concealed"],
  ["immobilized", "immobilized"],
  ["grabbed", "grabbed"],
  ["restrained", "restrained"],
  ["paralyzed", "paralyzed"],
  ["petrified", "petrified"],
  ["confused", "confused"],
  ["controlled", "controlled"],
  ["fleeing", "fleeing"],
  ["slowed", "slowed"],
  ["stunned", "stunned"],
  ["quickened", "quickened"],
  ["dying", "dying"],
  ["wounded", "wounded"],
  ["doomed", "doomed"],
  ["unconscious", "unconscious"],
  ["invisible", "invisible"]
];
var UNIT_ROUNDS = { round: 1 };
function parseStage(raw) {
  const text = cleanAon(raw).replace(/\)\s+Stage \d+\s.*$/, ")");
  const durationMatch = /\((\d+)\s*(round|minute|hour|day|week|month|year)s?\)/i.exec(text);
  const effect = durationMatch ? text.slice(0, durationMatch.index) : text;
  const unit = durationMatch ? durationMatch[2].toLowerCase() : null;
  const amount = durationMatch ? parseInt(durationMatch[1], 10) : null;
  const conditions = [];
  const seen = /* @__PURE__ */ new Set();
  for (const [word, id] of CONDITION_WORDS) {
    const re = new RegExp(`\\b${word}(?![a-z])\\s*(\\d+)?`, "i");
    const m = re.exec(effect);
    if (!m || seen.has(id)) continue;
    seen.add(id);
    conditions.push(m[1] ? { id, value: parseInt(m[1], 10) } : { id });
  }
  return {
    text,
    conditions,
    durationRounds: unit && UNIT_ROUNDS[unit] ? amount * UNIT_ROUNDS[unit] : null,
    durationRaw: durationMatch ? `${amount} ${unit}${amount > 1 ? "s" : ""}` : null
  };
}
function repeatStage(done, stage) {
  const m = /^as stage (\d+)\b\s*(.*)$/i.exec(stage.text);
  const from = m && done[parseInt(m[1], 10) - 1];
  if (!from) return [...done, stage];
  const rest = m[2].replace(/^\([^)]*\)/, "").replace(/^\.$/, "");
  if (!rest) return [...done, stage.durationRaw ? { ...stage, text: from.text, conditions: from.conditions } : from];
  const own = stage.conditions.map((c) => c.id);
  return [...done, { ...stage, conditions: [...from.conditions.filter((c) => !own.includes(c.id)), ...stage.conditions] }];
}
var parseStages = (list) => list.map(parseStage).reduce(repeatStage, []);

// src/modules/initiative-tracker/poisonPlan.ts
init_define_import_meta_env();
var DEGREE = { critFail: "critFailure", fail: "failure", success: "success", critSuccess: "critSuccess" };
var has = (def, trait) => !!def.traits?.some((t) => t.toLowerCase() === trait);
function expose(link, def, view, hit, die) {
  if (view.combatant.kind === "npc" && view.current + view.temp <= hit.damage) return null;
  const line = { name: link.name };
  if (!def) return { line: { ...line, state: "check" }, damage: 0 };
  if (has(def, "injury") && (hit.damage <= 0 || !hit.types.some((t) => t === "piercing" || t === "slashing" || t === "untyped"))) return null;
  if (["poison", "disease", "curse"].some((t) => has(def, t) && (isImmune(view.defense.immunities, t) || isImmune(view.defense.immunities, t + "s")))) return { line: { ...line, state: "immune" }, damage: 0 };
  const bonus = def.save ? npcSaveBonus(view, def.save) : null;
  if (!def.save || !def.dc || bonus === null) return { line: { ...line, state: "check" }, damage: 0 };
  const d20 = die("save", 20);
  const degree = saveDegree(view, def.save, def.dc, d20, has(def, "incapacitation") && def.level != null ? def.level : void 0);
  Object.assign(line, { against: def.save, dc: def.dc, degree, save: { d20, mod: bonus } });
  const entered = initialStage(DEGREE[degree]);
  if (entered === null) return { line, damage: 0 };
  const current = view.afflictions.find((a) => a.def.name.toLowerCase() === def.name.toLowerCase());
  const affliction = current ? advanceStage(current, entered) : newAffliction(def, Math.min(entered, def.stages.length), true);
  if (inOnset(affliction)) return { line: { ...line, state: "onset", onset: def.onsetRaw }, damage: 0, affliction };
  line.stage = affliction.stage;
  const labels = link.stages?.[affliction.stage - 1];
  if (labels?.length) line.effects = labels;
  if (current?.stage === affliction.stage) return { line, damage: 0, affliction };
  let damage = 0;
  for (const [i, entry] of stageDamage(affliction).entries()) {
    const f = entry.persistent ? null : parseFormula(entry.formula);
    if (!f) continue;
    const rolled2 = Array.from({ length: f.count }, (_, n) => die(`${i}.${n}`, f.faces)).reduce((a, b) => a + b, f.flat);
    damage += computeDamage({ amount: Math.max(0, rolled2), type: entry.type, outcome: "none" }, view.defense).final;
  }
  if (damage) line.damage = damage;
  const drained = stageConditions(affliction).drained;
  return { line, affliction, damage: damage + (drained ? drainedLoss(view, { conditions: [{ id: "drained", value: drained }] }) : 0) };
}
function withAffliction(changes, view, raw, affliction) {
  const { combatant } = view;
  const list = view.afflictions.some((a) => a.id === affliction.id) ? view.afflictions.map((a) => a.id === affliction.id ? affliction : a) : [...view.afflictions, affliction];
  if (combatant.kind === "npc") {
    const mine2 = changes.find((c) => c.kind === "npc" && c.id === combatant.id);
    const persistent2 = lasting(mine2?.after.persistent, view, affliction);
    const next = {
      kind: "npc",
      id: combatant.id,
      before: { ...mine2?.before, afflictions: raw.afflictions ?? [], ...persistent2 ? { persistent: mine2?.before.persistent ?? raw.persistent ?? [] } : {} },
      after: { ...mine2?.after, afflictions: list, ...persistent2 ? { persistent: persistent2 } : {} }
    };
    return [...changes.filter((c) => c !== mine2), next];
  }
  const { slug } = combatant;
  const mine = changes.find((c) => c.kind === "pc" && c.field === "persistent");
  const persistent = lasting(mine?.after, view, affliction);
  const field = (name, after) => ({ kind: "pc", slug, field: name, before: raw[name] ?? null, after, ...raw[name] == null ? { restore: [] } : {} });
  return [...changes.filter((c) => c !== mine || !persistent), field("afflictions", list), ...persistent ? [field("persistent", persistent)] : []];
}
function lasting(fromStrike, view, affliction) {
  const base = fromStrike ?? view.persistent;
  const next = syncFromAffliction(base, affliction.id, affliction);
  return next.length === base.length && next.every((p) => base.includes(p)) ? null : next;
}

// src/modules/initiative-tracker/damagePlan.ts
init_define_import_meta_env();

// src/modules/character-viewer/actions.ts
init_define_import_meta_env();
var BASE_ACTIONS = 3;
var NO_ACTIONS = { used: 0, quickUsed: false, reacted: false, shieldReacted: false, turn: 0 };
var finite = (n) => typeof n === "number" && Number.isFinite(n);
function sanitizeActions(raw) {
  if (!raw || typeof raw !== "object") return NO_ACTIONS;
  const r = raw;
  return {
    used: finite(r.used) ? Math.min(9, Math.max(0, Math.floor(r.used))) : 0,
    quickUsed: !!r.quickUsed,
    reacted: !!r.reacted,
    shieldReacted: !!r.shieldReacted,
    turn: finite(r.turn) && r.turn > 0 ? r.turn : 0
  };
}
function actionBudget(mods) {
  const value = (id) => mods.active.find((c) => c.id === id)?.value ?? 0;
  const slowed = value("slowed");
  const stunned = value("stunned");
  const lost = Math.max(slowed, stunned);
  return {
    base: Math.max(0, BASE_ACTIONS - lost),
    lost,
    slowed,
    stunned,
    quick: mods.active.some((c) => c.id === "quickened")
  };
}
var usesQuick = (stored, budget, cost, kind) => kind === "move-attack" && cost === 1 && budget.quick && !stored.quickUsed;
function applySpend(stored, budget, cost, kind) {
  if (cost <= 0) return stored;
  if (usesQuick(stored, budget, cost, kind)) return { ...stored, quickUsed: true };
  return { ...stored, used: Math.min(9, stored.used + cost) };
}
function blockReactionSource(stored, hasQuickShieldBlock2) {
  if (hasQuickShieldBlock2 && !stored.shieldReacted) return "shield";
  if (!stored.reacted) return "normal";
  return "none";
}
function spendBlockReaction(stored, hasQuickShieldBlock2) {
  const source = blockReactionSource(stored, hasQuickShieldBlock2);
  if (source === "shield") return { stored: { ...stored, shieldReacted: true }, source };
  if (source === "normal") return { stored: { ...stored, reacted: true }, source };
  return { stored, source };
}

// src/modules/initiative-tracker/damagePlan.ts
var nullable2 = (v) => v === void 0 ? null : v;
function planDamage(entry, pc) {
  const { view, blockFrom, destructive } = entry;
  const { combatant, shield } = view;
  let block = null;
  let dmg = Math.max(0, Math.floor(entry.amount));
  if (blockFrom !== void 0) {
    dmg = Math.max(0, Math.floor(blockFrom));
    if (shield?.canBlock && dmg > 0) {
      block = shieldBlock(dmg, shield.stats, shield.hp, destructive);
      dmg = block.toCreature;
    }
  }
  const absorbed = Math.min(view.temp, dmg);
  const current = entry.heal ? Math.max(view.current, Math.min(view.maxHp, view.current + Math.floor(entry.heal))) : Math.max(0, view.current - (dmg - absorbed));
  const temp = view.temp - absorbed;
  const downed = view.current > 0 && current === 0;
  const lasting2 = entry.persistent?.length && dmg > 0 && (combatant.kind === "pc" || current > 0) ? mergePersistent(view.persistent, entry.persistent) : view.persistent;
  const persistent = lasting2 === view.persistent ? null : { before: view.persistent, after: lasting2 };
  const changes = [];
  if (combatant.kind === "npc") {
    const before = {};
    const after = {};
    if (current !== combatant.current || temp !== combatant.temp) {
      Object.assign(before, { current: combatant.current, temp: combatant.temp });
      Object.assign(after, { current, temp });
    }
    if (block && combatant.shield) {
      Object.assign(before, { shieldHp: combatant.shield.hp, shieldRaised: combatant.shield.raised, blockSpent: nullable2(combatant.blockSpent) });
      Object.assign(after, { shieldHp: block.hpAfter, shieldRaised: !isBroken(block.hpAfter, shield.stats), blockSpent: true });
    }
    if (persistent) {
      before.persistent = persistent.before;
      after.persistent = persistent.after;
    }
    if (Object.keys(after).length) changes.push({ kind: "npc", id: combatant.id, before, after });
  } else if (pc) {
    const slug = combatant.slug;
    if (current !== view.current || temp !== view.temp) {
      changes.push({
        kind: "pc",
        slug,
        field: "hp",
        before: nullable2(pc.hp),
        after: { current, temp },
        ...pc.hp == null ? { restore: { current: view.current, temp: view.temp } } : {}
      });
    }
    if (persistent) {
      changes.push({
        kind: "pc",
        slug,
        field: "persistent",
        before: nullable2(pc.persistent),
        after: persistent.after,
        ...pc.persistent == null ? { restore: [] } : {}
      });
    }
    if (view.current === 0 && current > 0) {
      const { dying, unconscious, ...rest } = sanitizeConditions(pc.conditions);
      if (dying || unconscious) changes.push({
        kind: "pc",
        slug,
        field: "conditions",
        before: pc.conditions,
        after: dying ? { ...rest, wounded: (rest.wounded ?? 0) + 1 } : rest
      });
    }
    if (block) {
      changes.push({
        kind: "pc",
        slug,
        field: "shield",
        before: nullable2(pc.shield),
        after: { hp: block.hpAfter, raised: !isBroken(block.hpAfter, shield.stats) },
        ...pc.shield == null ? { restore: { hp: shield.hp, raised: shield.raised } } : {}
      });
      const spent = spendBlockReaction(sanitizeActions(pc.actions), !!combatant.quickShieldBlock);
      if (spent.source !== "none") changes.push({
        kind: "pc",
        slug,
        field: "actions",
        before: nullable2(pc.actions),
        after: spent.stored,
        ...pc.actions == null ? { restore: sanitizeActions(pc.actions) } : {}
      });
    }
  }
  return { changes, toCreature: dmg, block, downed, lost: view.current - current, persistent };
}

// src/modules/initiative-tracker/encounterStorage.ts
init_define_import_meta_env();

// src/modules/character-viewer/rage.ts
init_define_import_meta_env();

// src/modules/character-builder/engine/barbarian.ts
init_define_import_meta_env();
var ANIMAL_KEY = "class-choice:feature-animal";
var DRAGON_KEY = "class-choice:feature-dragon";
var ELEMENT_KEY = "class-choice:feature-element";
var GIANT_KEY = "class-choice:feature-giant-resistance";
var TRADITIONS_KEY = "class-choice:feature-superstition-traditions";
var slugOf = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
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

// src/pathbuilder/specials.ts
init_define_import_meta_env();
var norm2 = (s) => String(s ?? "").trim().toLowerCase();
var ALIASES = {
  "giant instinct": { className: "barbarian", specials: ["giant"] },
  "hunter's edge: precision": { className: "ranger", specials: ["precision"] },
  "debilitating strike": { specials: ["debilitating strikes"] },
  // Player Core 2 pg. 100: On the Case dá Pursue a Lead e Clue In. Pg. 104: Empiricism dá Expeditious Inspection.
  "pursue a lead": { specials: ["on the case"] },
  "clue in": { specials: ["on the case"] },
  "expeditious inspection": { className: "investigator", specials: ["empiricism", "empiricism methodology"] },
  // Secrets of Magic pg. 30: vem do antecedente.
  "wish for luck": { background: "genie-blessed" }
};
function hasSpecial(build, name) {
  const wanted = norm2(name);
  const isTag = (t) => /^level \d+$/.test(t) || t === norm2(build.class);
  const owned = (build.specials ?? []).map(norm2).flatMap((s) => {
    const m = /^(.+) \(([^)]*)\)$/.exec(s);
    return m && isTag(m[2]) ? [s, m[1]] : [s];
  });
  if (owned.includes(wanted)) return true;
  const alias = ALIASES[wanted];
  if (!alias || alias.className && norm2(build.class) !== alias.className) return false;
  return !!alias.specials?.some((s) => owned.includes(s)) || !!alias.background && norm2(build.background) === alias.background;
}

// src/modules/character-viewer/helpers.ts
init_define_import_meta_env();

// src/theme/palette.ts
init_define_import_meta_env();

// src/theme/mode.ts
init_define_import_meta_env();
var THEME_KEY = "pf2e:theme";
var isPref = (v) => v === "light" || v === "dark" || v === "system";
function readStored3() {
  try {
    const v = typeof localStorage === "undefined" ? null : localStorage.getItem(THEME_KEY);
    return isPref(v) ? v : null;
  } catch {
    return null;
  }
}
function systemDark() {
  try {
    return typeof matchMedia === "function" && matchMedia("(prefers-color-scheme: dark)").matches;
  } catch {
    return false;
  }
}
function detect2() {
  if (typeof window === "undefined") {
    const env2 = globalThis.process?.env;
    return env2?.PF2E_THEME === "dark" ? "dark" : "light";
  }
  const pref = readStored3() ?? "system";
  if (pref === "system") return systemDark() ? "dark" : "light";
  return pref;
}
var themePref = readStored3() ?? "system";
var themeMode = detect2();
var isDark = themeMode === "dark";
if (typeof document !== "undefined") {
  document.documentElement.dataset.theme = themeMode;
  document.documentElement.style.colorScheme = themeMode;
}

// src/theme/palette.ts
var pick = (light, dark) => isDark ? dark : light;
var lightCore = {
  // Verde Remaster — moldura, chrome, cabeçalhos. É MOLDURA: igual nos dois temas.
  green: { deepest: "#14281D", main: "#1B3B2A", mid: "#2A5540", light: "#3D7357" },
  // O verde como TINTA/acento sobre o conteúdo (texto, borda, ícone). No claro é o próprio
  // `green`; no escuro clareia, senão some sobre o pergaminho escuro.
  greenInk: { main: "#1B3B2A", mid: "#2A5540", light: "#3D7357" },
  // Pergaminho — superfícies de conteúdo
  parchment: { page: "#EDE3CC", paper: "#F7F1E1", sunken: "#E3D7BC" },
  // Ouro/latão — filetes, rótulos e destaques. `deep` é o ouro de TEXTO.
  gold: { deep: "#7E611D", main: "#A8842C", bright: "#C8A951" },
  // Tinta
  ink: { primary: "#23201A", secondary: "#5A5044", disabled: "#8A8072" },
  // Filete / divisória
  rule: "#CDBE9E",
  // Estados (entonados para fundo claro)
  status: { error: "#A62A21", warning: "#B0761A", success: "#2F7D46", info: "#2B5FA8" },
  // Sombras e véus do tema do MUI (cartão, hover de lista, item selecionado).
  fx: {
    shadow: "rgba(35, 32, 26, 0.06)",
    shadowSoft: "rgba(35, 32, 26, 0.05)",
    shadowHover: "rgba(35, 32, 26, 0.08)",
    shadowHoverTint: "rgba(27, 59, 42, 0.10)",
    button: "rgba(20, 40, 29, 0.28)",
    buttonHover: "rgba(20, 40, 29, 0.32)",
    outlinedHover: "rgba(27, 59, 42, 0.06)",
    selected: "rgba(27, 59, 42, 0.10)",
    selectedHover: "rgba(27, 59, 42, 0.16)",
    hover: "rgba(35, 32, 26, 0.05)"
  }
};
var darkCore = {
  green: lightCore.green,
  greenInk: { main: "#7DBB93", mid: "#6FAE86", light: "#95CCA8" },
  parchment: { page: "#15130F", paper: "#1E1B15", sunken: "#29251D" },
  gold: { deep: "#D4B565", main: "#A8842C", bright: "#C8A951" },
  ink: { primary: "#EDE3CC", secondary: "#B8AC95", disabled: "#8F8576" },
  rule: "#3D372C",
  status: { error: "#F07A6E", warning: "#E8A84A", success: "#6FC587", info: "#7FAEEA" },
  fx: {
    shadow: "rgba(0, 0, 0, 0.30)",
    shadowSoft: "rgba(0, 0, 0, 0.22)",
    shadowHover: "rgba(0, 0, 0, 0.36)",
    shadowHoverTint: "rgba(0, 0, 0, 0.28)",
    button: "rgba(0, 0, 0, 0.40)",
    buttonHover: "rgba(0, 0, 0, 0.50)",
    outlinedHover: "rgba(125, 187, 147, 0.10)",
    selected: "rgba(125, 187, 147, 0.14)",
    selectedHover: "rgba(125, 187, 147, 0.20)",
    hover: "rgba(237, 227, 204, 0.06)"
  }
};
var core = pick(lightCore, darkCore);
var green = core.green;
var greenInk = core.greenInk;
var parchment = core.parchment;
var gold = core.gold;
var ink = core.ink;
var rule = core.rule;
var status2 = core.status;
var onFrame = lightCore.parchment;
var onSolid = pick("#FFFFFF", darkCore.parchment.paper);
var textHalo = pick("#FFFFFF", "#000000");
var ONLINE_BADGE = pick(
  { bg: "#E3F0E6", text: "#22603A", dot: "#2F8A52" },
  { bg: "#1F3327", text: "#7FD69A", dot: "#6FCF8E" }
);
var TRADITION_COLORS = pick({
  arcane: "#2B5FA8",
  // azul
  divine: "#9A6B12",
  // âmbar
  occult: "#6B3FA0",
  // roxo
  primal: "#3E7A33"
  // verde
}, {
  arcane: "#7FAEEA",
  divine: "#E0B252",
  occult: "#B993E6",
  primal: "#86C57A"
});
var MYTHIC_COLOR = pick("#B03356", "#F2A0B6");
var HP_COLOR = pick("#B4442A", "#F08A6E");
var HP_HOVER = pick("#8F3622", "#F4A28B");
var WARNING_HOVER = pick("#8E5F14", "#EDBC6E");
var RAGE_COLOR = pick("#A02A18", "#F27A62");
var PSYCHE_COLOR = pick("#5B3A8C", "#B79BE8");
var ROGUE_COLOR = pick("#6A3F7A", "#CB97DA");
var RANGER_COLOR = pick("#3A6B35", "#8CC683");
var MONK_COLOR = pick("#8A5A1E", "#DDA35E");
var INVESTIGATOR_COLOR = pick("#1F6A73", "#6CC3CD");
var MAGUS_COLOR = pick("#2F4F8F", "#8FAEEB");
var SHIELD_COLOR = pick("#4A6572", "#9DB8C5");
var TROPHY_TIERS = {
  bronze: { medal: "#B0723F", hi: "#E3AE7C", lo: "#74431D", engrave: "#3A2210", ink: pick("#7A4A24", "#D9A577"), tint: pick("#F1E2D2", "#33261B"), label: "Bronze" },
  prata: { medal: "#9AA3AA", hi: "#E4E9EC", lo: "#5E686F", engrave: "#2B3238", ink: pick("#4F5960", "#BFC7CD"), tint: pick("#E8EAEB", "#2A2D2F"), label: tr("Prata", "Silver") },
  ouro: { medal: "#C8A951", hi: "#F3E09A", lo: "#8A6A1E", engrave: "#4A3810", ink: pick("#7E611D", "#D4B565"), tint: pick("#F3E8C6", "#332B17"), label: tr("Ouro", "Gold") },
  platina: { medal: "#7FA0B8", hi: "#D6E6F1", lo: "#3F6480", engrave: "#17303F", ink: pick("#2F5470", "#9EC3DE"), tint: pick("#DDE8EF", "#1F2B33"), label: tr("Platina", "Platinum") }
  // i18n-ok (hex)
};
var DRAW_COLORS = [
  { id: "fire", label: tr("Fogo", "Fire"), hex: "#E0531F" },
  { id: "cold", label: tr("Gelo", "Ice"), hex: "#3FA9F5" },
  { id: "acid", label: tr("\xC1cido", "Acid"), hex: "#6BBF3A" },
  { id: "arcane", label: tr("Arcano", "Arcane"), hex: "#9B59D0" },
  { id: "light", label: tr("Luz", "Light"), hex: "#F2D04B" },
  { id: "shadow", label: tr("Sombra", "Shadow"), hex: "#1C1C1C" },
  { id: "electricity", label: tr("El\xE9trico", "Electric"), hex: "#7DF9FF" },
  { id: "poison", label: tr("Veneno", "Poison"), hex: "#2E7D32" },
  { id: "blood", label: tr("Sangue", "Blood"), hex: "#8E1B1B" },
  { id: "sonic", label: tr("S\xF4nico", "Sonic"), hex: "#FF6FB5" },
  { id: "terrain", label: tr("Terreno dif\xEDcil", "Difficult terrain"), hex: "#8B5A2B" },
  { id: "vital", label: "Vital", hex: "#FFFFFF" }
];
var CONDITION_COLOR = pick("#5E4B8B", "#B4A2E3");
var COIN_COLORS = pick(
  { pp: "#7C8FA8", gp: "#9A6B12", sp: "#6E7175", cp: "#8A4B22" },
  { pp: "#AEBFD4", gp: "#E0B252", sp: "#B5B8BC", cp: "#DC9767" }
);
var RANK_COLORS = {
  0: ink.disabled,
  // destreinado
  2: greenInk.main,
  // treinado
  4: TRADITION_COLORS.arcane,
  // perito (azul)
  6: TRADITION_COLORS.occult,
  // mestre (roxo)
  8: TRADITION_COLORS.divine
  // lendário (âmbar)
};
var RARITY_COLORS = {
  common: ink.secondary,
  uncommon: pick("#A84800", "#F09A5A"),
  rare: pick("#0C1466", "#8F9DF5"),
  unique: pick("#800080", "#E08AE0")
};
var TYPE_ACCENT = {
  feat: greenInk.main,
  special: TRADITION_COLORS.occult,
  spell: TRADITION_COLORS.arcane,
  item: TRADITION_COLORS.divine
};

// src/modules/character-viewer/helpers.ts
var ABILITY_LABELS = {
  str: tr("FOR", "STR"),
  dex: tr("DES", "DEX"),
  con: "CON",
  int: "INT",
  wis: tr("SAB", "WIS"),
  cha: tr("CAR", "CHA")
};
function abilityMod(score) {
  return Math.floor((score - 10) / 2);
}
var MYTHIC_PROFICIENCY_BONUS = 10;
function mythicProficiencyDelta(level, rank) {
  const current = rank > 0 ? level + rank : 0;
  return level + MYTHIC_PROFICIENCY_BONUS - current;
}
function proficiencyLabel(rank) {
  switch (rank) {
    case 0:
      return tr("Destreinado", "Untrained");
    case 2:
      return tr("Treinado", "Trained");
    case 4:
      return tr("Especialista", "Expert");
    case 6:
      return tr("Mestre", "Master");
    case 8:
      return tr("Lend\xE1rio", "Legendary");
    default:
      return rank > 0 ? `+${rank}` : tr("Destreinado", "Untrained");
  }
}
function totalHp(opts) {
  const conMod = abilityMod(opts.conScore);
  return opts.ancestryHp + (opts.classHp + opts.bonusHpPerLevel + conMod) * opts.level + opts.bonusHp;
}

// src/modules/character-viewer/rage.ts
var NO_RAGE = { active: false, titan: true };
var finite2 = (n) => typeof n === "number" && Number.isFinite(n);
function sanitizeRage(raw) {
  if (!raw || typeof raw !== "object") return NO_RAGE;
  const r = raw;
  const active = !!r.active;
  return {
    active,
    titan: r.titan !== false,
    ...active && finite2(r.since) ? { since: r.since } : {},
    ...finite2(r.endedAt) && r.endedAt > 0 ? { endedAt: r.endedAt } : {},
    ...finite2(r.granted) && r.granted > 0 ? { granted: Math.floor(r.granted) } : {}
  };
}
var nameStarts = (prefix) => (b) => (b.name || "").trim().toLowerCase().startsWith(prefix);
var GIANT_BARBARIANS = [
  // O Pathbuilder exporta "Brukuthur, The Barbarian Android".
  { character: nameStarts("brukuthur"), weapons: ["Greataxe"], energy: "fire" }
];
var INSTINCTS = {
  Animal: "instinct-8",
  Dragon: "instinct-9",
  Fury: "instinct-10",
  Giant: "instinct-11",
  Spirit: "instinct-12",
  Superstition: "instinct-13",
  Elemental: "instinct-7",
  Bloodrager: "instinct-14",
  Decay: "instinct-15",
  Ligneous: "instinct-16"
};
var instinctOf = (build) => build.class?.trim().toLowerCase() !== "barbarian" ? void 0 : Object.keys(INSTINCTS).find((name) => hasSpecial(build, name) || hasSpecial(build, `${name} Instinct`));
var instinctChoice = (build, prefix) => build.specials.find((s) => s.startsWith(`${prefix}: `))?.slice(prefix.length + 2).toLowerCase();
function ragingTypes(build, instinct, energy) {
  switch (instinct) {
    case "Animal":
    case "Ligneous":
      return ["piercing", "slashing"];
    case "Dragon":
      return ["piercing", DRAGON_BREATH[instinctChoice(build, "Dragon Instinct") ?? ""]].filter(Boolean);
    case "Giant":
      return energy ? ["bludgeoning", energy] : ["bludgeoning"];
    case "Spirit":
      return ["void"];
    case "Bloodrager":
      return ["slashing"];
    case "Decay":
      return ["poison"];
    default:
      return [];
  }
}
function rageSpec(build) {
  if (!hasSpecial(build, "Rage")) return null;
  const con = abilityMod(build.abilities.con);
  const instinct = instinctOf(build);
  const known = instinct === "Giant" ? GIANT_BARBARIANS.find((e) => e.character(build)) : void 0;
  const tier = hasSpecial(build, "Greater Weapon Specialization") ? 2 : build.level >= 7 ? 1 : 0;
  const damage = instinct ? RAGE_DAMAGE[INSTINCTS[instinct]].damage[tier] : 2;
  const animal = instinct === "Animal" ? instinctChoice(build, "Animal Instinct") : void 0;
  const resist = {};
  if (hasSpecial(build, "Raging Resistance")) {
    const energy = instinctChoice(build, "Giant Instinct Resistance") ?? known?.energy;
    for (const type of ragingTypes(build, instinct, energy)) resist[type] = Math.max(0, 3 + con);
  }
  return {
    tempHp: Math.max(0, build.level + con),
    damage: instinct === "Giant" || instinct === "Animal" ? 2 : damage,
    ...animal ? { animal: { name: animal, damage } } : {},
    titan: instinct === "Giant" ? { weapons: known?.weapons ?? [...new Set(build.weapons.map((w) => w.name))], damage } : null,
    resist,
    brutality: hasSpecial(build, "Brutality"),
    quickTempered: hasSpecial(build, "Quick-Tempered")
  };
}
function sanitizeRageSpec(raw) {
  if (!raw || typeof raw !== "object") return void 0;
  const r = raw;
  const int = (v) => typeof v === "number" && Number.isFinite(v) ? Math.max(0, Math.floor(v)) : 0;
  const t = r.titan && typeof r.titan === "object" ? r.titan : null;
  const resist = r.resist && typeof r.resist === "object" ? Object.entries(r.resist).filter(([, v]) => int(v) > 0).slice(0, 10) : [];
  return {
    tempHp: int(r.tempHp),
    damage: int(r.damage),
    titan: t ? { weapons: (Array.isArray(t.weapons) ? t.weapons : []).filter((w) => typeof w === "string").slice(0, 10), damage: int(t.damage) } : null,
    resist: Object.fromEntries(resist.map(([k, v]) => [k, int(v)])),
    brutality: r.brutality === true,
    quickTempered: r.quickTempered === true
  };
}
function titanConditions(stored, spec2) {
  return spec2?.titan && stored.titan ? { clumsy: 1 } : {};
}
function withRageResistance(resistances, spec2, raging) {
  if (!raging || !spec2) return resistances;
  const out = { ...resistances };
  for (const [type, value] of Object.entries(spec2.resist)) out[type] = Math.max(out[type] ?? 0, value);
  return out;
}
var RESIST_LABEL = {
  bludgeoning: tr("contundente", "bludgeoning"),
  piercing: tr("perfurante", "piercing"),
  slashing: tr("cortante", "slashing"),
  fire: tr("fogo", "fire"),
  cold: tr("frio", "cold"),
  electricity: tr("eletricidade", "electricity"),
  acid: tr("\xE1cido", "acid"),
  force: tr("for\xE7a", "force"),
  mental: tr("mental", "mental"),
  poison: tr("veneno", "poison"),
  sonic: tr("s\xF4nico", "sonic"),
  spirit: tr("esp\xEDrito", "spirit"),
  void: tr("vazio", "void")
};

// src/modules/initiative-tracker/encounterReducer.ts
init_define_import_meta_env();
var emptyEncounter = () => ({
  version: 1,
  round: 0,
  activeId: null,
  combatants: []
});

// src/modules/battle-map/tokenFit.ts
init_define_import_meta_env();
var DEFAULT_FIT = { x: 0.5, y: 0.5, z: 1 };
var MIN_ZOOM = 1;
var MAX_ZOOM = 4;
var num = (v, lo, hi, fallback) => typeof v === "number" && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : fallback;
function sanitizeFit(raw) {
  if (!raw || typeof raw !== "object") return DEFAULT_FIT;
  const r = raw;
  const url = typeof r.url === "string" && r.url.length > 0 && r.url.length < 600 ? r.url : void 0;
  return { x: num(r.x, 0, 1, 0.5), y: num(r.y, 0, 1, 0.5), z: num(r.z, MIN_ZOOM, MAX_ZOOM, 1), ...url ? { url } : {} };
}

// src/modules/initiative-tracker/encounterStorage.ts
var STORAGE_KEY2 = mesaKey("pf2e:initiative:v1");
var MAP_KEY_PREFIX = mesaKey("pf2e:initiative:v1:map:");
var CURRENT_MAP_KEY = mesaKey("pf2e:initiative:map");
var SYNC_KEY_PREFIX = mesaKey("pf2e:initiative:sync:");
var num2 = (value, fallback = 0) => {
  const n = typeof value === "string" ? parseInt(value, 10) : value;
  return typeof n === "number" && Number.isFinite(n) ? Math.floor(n) : fallback;
};
var strings = (value) => Array.isArray(value) ? value.filter((v) => typeof v === "string") : [];
function numberMap(value) {
  if (!value || typeof value !== "object") return {};
  const out = {};
  for (const [key, raw] of Object.entries(value)) {
    const n = num2(raw, NaN);
    if (Number.isFinite(n)) out[key.toLowerCase()] = n;
  }
  return out;
}
function conditionMap(value) {
  const out = {};
  for (const [id, raw] of Object.entries(numberMap(value))) {
    if (!CONDITIONS_BY_ID[id]) continue;
    out[id] = Math.max(1, raw);
  }
  return out;
}
function scaleOverrides(value) {
  if (!value || typeof value !== "object") return void 0;
  const out = {};
  for (const [key, raw] of Object.entries(value)) {
    if (typeof raw === "string") out[key] = raw;
  }
  return Object.keys(out).length > 0 ? out : void 0;
}
function npcShield(value) {
  if (!value || typeof value !== "object") return void 0;
  const v = value;
  const maxHp = num2(v.maxHp, 0);
  if (maxHp <= 0) return void 0;
  return {
    name: typeof v.name === "string" ? v.name : tr("Escudo", "Shield"),
    bonus: Math.max(0, num2(v.bonus, 2)),
    hardness: Math.max(0, num2(v.hardness)),
    maxHp,
    bt: Math.max(0, Math.min(maxHp, num2(v.bt, Math.floor(maxHp / 2)))),
    canBlock: v.canBlock !== false,
    hp: Math.max(0, Math.min(maxHp, num2(v.hp, maxHp))),
    raised: v.raised === true
  };
}
function shieldItem(value) {
  if (!value || typeof value !== "object") return void 0;
  const v = value;
  if (typeof v.name !== "string" || !v.name) return void 0;
  const bonus = v.bonus == null ? null : num2(v.bonus, NaN);
  return {
    name: v.name,
    runes: strings(v.runes),
    bonus: bonus === null || Number.isFinite(bonus) ? bonus : null,
    canBlock: v.canBlock === true,
    destructive: v.destructive === true
  };
}
function saveUpgradeList(raw) {
  if (!Array.isArray(raw)) return void 0;
  const list = raw.filter((u) => typeof u?.name === "string" && ["fortitude", "reflex", "will", "all"].includes(u.save) && typeof u.flags === "string").slice(0, 20).map(({ name, save, flags }) => ({ name, save, flags }));
  return list.length ? list : void 0;
}
function sanitizeCombatant(raw) {
  if (!raw || typeof raw !== "object") return null;
  const c = raw;
  if (typeof c.id !== "string" || typeof c.name !== "string") return null;
  const saves = Object.fromEntries(Object.entries(numberMap(c.saves)).filter(([key, value]) => ["fortitude", "reflex", "will"].includes(key) && Number.isSafeInteger(value)));
  const base = {
    id: c.id,
    saves: Object.keys(saves).length ? saves : void 0,
    name: c.name,
    initiative: num2(c.initiative),
    level: num2(c.level),
    ac: num2(c.ac),
    perception: c.perception === void 0 ? void 0 : num2(c.perception),
    delayed: c.delayed === true,
    defeated: c.defeated === true,
    durations: numberMap(c.durations),
    timers: sanitizeTimers(c.timers),
    resistances: numberMap(c.resistances),
    weaknesses: numberMap(c.weaknesses),
    immunities: strings(c.immunities).map((i) => i.toLowerCase()),
    defenseNotes: strings(c.defenseNotes),
    size: typeof c.size === "string" ? c.size : void 0,
    speed: typeof c.speed === "number" && c.speed > 0 ? Math.floor(c.speed) : void 0
  };
  if (c.kind === "npc") {
    const maxHp = Math.max(1, num2(c.maxHp, 1));
    const npc = {
      ...base,
      kind: "npc",
      maxHp,
      current: Math.min(maxHp, Math.max(0, num2(c.current, maxHp))),
      temp: Math.max(0, num2(c.temp)),
      conditions: conditionMap(c.conditions),
      afflictions: sanitizeAfflictions(c.afflictions),
      persistent: sanitizePersistent(c.persistent),
      traits: strings(c.traits),
      aonUrl: typeof c.aonUrl === "string" ? c.aonUrl : void 0,
      aonName: typeof c.aonName === "string" ? c.aonName : void 0,
      scaleOverrides: scaleOverrides(c.scaleOverrides),
      blockSpent: c.blockSpent === true,
      saveUpgrades: saveUpgradeList(c.saveUpgrades),
      shield: npcShield(c.shield),
      tokenImage: typeof c.tokenImage === "string" ? c.tokenImage : void 0,
      companionOf: typeof c.companionOf === "string" ? c.companionOf : void 0,
      companionId: typeof c.companionId === "string" ? c.companionId : void 0,
      tokenFit: c.tokenFit && typeof c.tokenFit === "object" ? (({ x, y, z }) => ({ x, y, z }))(sanitizeFit(c.tokenFit)) : void 0
    };
    return npc;
  }
  if (typeof c.slug !== "string" || !c.slug) return null;
  const pc = {
    ...base,
    kind: "pc",
    slug: c.slug,
    baseMaxHp: Math.max(1, num2(c.baseMaxHp, 1)),
    klass: typeof c.klass === "string" ? c.klass : void 0,
    presetFile: typeof c.presetFile === "string" ? c.presetFile : void 0,
    quickShieldBlock: c.quickShieldBlock === true,
    saveFeatures: Array.isArray(c.saveFeatures) ? saveFeaturesOf(c.saveFeatures.filter((n) => typeof n === "string").slice(0, 40)) : void 0,
    shieldItem: shieldItem(c.shieldItem),
    rage: sanitizeRageSpec(c.rage)
  };
  return pc;
}
function sanitizeEncounter(raw) {
  const parsed = raw;
  if (!parsed || typeof parsed !== "object" || parsed.version !== 1) return emptyEncounter();
  const combatants = (Array.isArray(parsed.combatants) ? parsed.combatants : []).map(sanitizeCombatant).filter((c) => c !== null);
  const activeId = typeof parsed.activeId === "string" ? parsed.activeId : null;
  return {
    version: 1,
    combatId: num2(parsed.round) > 0 && typeof parsed.combatId === "string" && /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(parsed.combatId) ? parsed.combatId : void 0,
    ...parsed.manual === true ? { manual: true } : {},
    round: Math.max(0, num2(parsed.round)),
    // Um `activeId` que não existe mais deixaria o encontro sem turno ativo
    // e sem forma de avançar.
    activeId: combatants.some((c) => c.id === activeId) ? activeId : null,
    combatants
  };
}

// src/modules/initiative-tracker/partySlice.ts
init_define_import_meta_env();

// src/modules/character-viewer/components/useHpTracker.ts
init_define_import_meta_env();
function sanitizeHp(raw) {
  if (!raw || typeof raw !== "object") return null;
  const saved = raw;
  if (typeof saved.current !== "number" || !Number.isFinite(saved.current)) return null;
  return {
    current: Math.max(0, Math.floor(saved.current)),
    temp: Math.max(0, Math.floor(Number(saved.temp) || 0))
  };
}

// src/modules/character-viewer/sizeEffects.ts
init_define_import_meta_env();
var NO_SIZE_EFFECT = { active: null, used: false };
function sanitizeSizeEffect(raw) {
  if (!raw || typeof raw !== "object") return NO_SIZE_EFFECT;
  const r = raw;
  const active = r.active === "enlarge" || r.active === "shrink" ? r.active : null;
  const since = typeof r.since === "number" && Number.isFinite(r.since) ? r.since : void 0;
  return { active, used: !!r.used || !!active, ...active && since ? { since } : {} };
}
var SIZES = ["tiny", "small", "medium", "large", "huge", "gargantuan"];
var SIZE_LABEL = {
  tiny: tr("Mi\xFAdo", "Tiny"),
  small: tr("Pequeno", "Small"),
  medium: tr("M\xE9dio", "Medium"),
  large: tr("Grande", "Large"),
  huge: tr("Enorme", "Huge"),
  gargantuan: tr("Imenso", "Gargantuan")
};
var sizeKey = (size) => {
  const s = (size ?? "").trim().toLowerCase();
  return SIZES.includes(s) ? s : "medium";
};
var SIZE_EFFECTS = {
  enlarge: {
    id: "enlarge",
    spell: "Enlarge",
    rank: 4,
    label: tr("Aumentar", "Enlarge"),
    size: "huge",
    conditions: { clumsy: 1 },
    meleeDamage: 4,
    summary: tr(
      "Enorme por 5 minutos: desajeitado 1, alcance +10 ft e +4 de b\xF4nus de estado no dano dos Golpes corpo a corpo. Sem efeito em quem j\xE1 \xE9 Enorme ou maior.",
      "Huge for 5 minutes: clumsy 1, reach +10 ft and a +4 status bonus to melee Strike damage. No effect on someone already Huge or larger."
    )
  },
  shrink: {
    id: "shrink",
    spell: "Shrink",
    rank: 2,
    label: tr("Encolher", "Shrink"),
    size: "tiny",
    conditions: {},
    meleeDamage: 0,
    summary: tr(
      "Mi\xFAdo por 5 minutos e alcance 0. O equipamento encolhe junto e volta ao tamanho original se for removido. Sem efeito em quem j\xE1 \xE9 Mi\xFAdo.",
      "Tiny for 5 minutes and reach 0. Your gear shrinks along and returns to its original size if removed. No effect on someone already Tiny."
    )
  }
};
function sizeEffectApplies(id, baseSize) {
  const from = SIZES.indexOf(sizeKey(baseSize));
  const to = SIZES.indexOf(SIZE_EFFECTS[id].size);
  return id === "enlarge" ? from < to : from > to;
}
function activeSizeEffect(stored, baseSize) {
  if (!stored.active || !sizeEffectApplies(stored.active, baseSize)) return null;
  return SIZE_EFFECTS[stored.active];
}
function sizeEffectConditions(effect) {
  return effect ? effect.conditions : {};
}

// src/modules/initiative-tracker/partySlice.ts
var portrait = (value) => {
  const url = value?.url;
  return typeof url === "string" ? url : void 0;
};
var sliceFrom = (read) => ({
  token: portrait(read("token")),
  hp: sanitizeHp(read("hp")),
  conditions: sanitizeConditions(read("conditions") ?? {}),
  afflictions: sanitizeAfflictions(read("afflictions") ?? []),
  persistent: sanitizePersistent(read("persistent") ?? []),
  actions: sanitizeActions(read("actions")),
  shield: sanitizeShield(read("shield")),
  size: sanitizeSizeEffect(read("size")),
  rage: sanitizeRage(read("rage")),
  heroism: heroismOf(read("uses"))
});

// src/modules/initiative-tracker/useCombatantViews.ts
init_define_import_meta_env();

// src/modules/character-viewer/components/useShield.ts
init_define_import_meta_env();

// src/services/shields.ts
init_define_import_meta_env();

// src/modules/character-viewer/components/useShield.ts
function shieldView(stats, stored) {
  const hp = Math.min(stats.maxHp, Math.max(0, stored?.hp ?? stats.maxHp));
  const raised = !!stored?.raised;
  return {
    stats,
    hp,
    raised,
    broken: isBroken(hp, stats),
    destroyed: isDestroyed(hp),
    acBonus: raisedBonus(stats, hp, raised),
    canBlock: canBlockNow(stats, hp, raised)
  };
}

// src/modules/initiative-tracker/useCombatantViews.ts
function rollDamage(entries, defense) {
  const rolls = [];
  let total = 0;
  for (const entry of entries) {
    const rolled2 = rollFormula(entry.formula);
    const b = computeDamage({ amount: rolled2, type: entry.type, outcome: "none" }, defense);
    total += b.final;
    rolls.push({ formula: entry.formula, rolled: rolled2, type: entry.type, final: b.final, immune: b.immune });
  }
  return { rolls, total };
}
function buildView(combatant, state, party, dispatch, onDowned, onAutoDamage, shieldCatalog) {
  const isActive = state.activeId === combatant.id;
  const slice = combatant.kind === "pc" ? party.get(combatant.slug) : null;
  const npc = combatant.kind === "npc" ? combatant : null;
  const afflictions = slice ? slice.afflictions : npc?.afflictions ?? [];
  const persistent = slice ? slice.persistent : npc?.persistent ?? [];
  const stored = slice ? slice.conditions : npc?.conditions ?? {};
  const sizeEffect = slice ? activeSizeEffect(slice.size, combatant.size) : null;
  const rageSpec2 = combatant.kind === "pc" ? combatant.rage ?? null : null;
  const rageConditions = slice && rageSpec2 ? titanConditions(slice.rage, rageSpec2) : {};
  const raging = !!(slice && rageSpec2 && slice.rage.active);
  const conditions = { ...mergeAfflictionConditions(stored, afflictions) };
  for (const imposed of [sizeEffectConditions(sizeEffect), rageConditions]) {
    for (const [id, value] of Object.entries(imposed)) {
      conditions[id] = Math.max(conditions[id] ?? 0, value);
    }
  }
  const mods = withHeroism(computeConditionModifiers(conditions, combatant.level), slice?.heroism ?? 0);
  const baseMax = combatant.kind === "pc" ? combatant.baseMaxHp : combatant.maxHp;
  const maxHp = Math.max(1, baseMax + mods.hpMaxDelta);
  const vitals = combatant.kind === "pc" ? party.vitals(combatant.slug, maxHp) : { current: Math.min(maxHp, combatant.current), temp: combatant.temp };
  const resistances = withRageResistance(combatant.resistances, rageSpec2, raging);
  const defense = {
    resistances,
    weaknesses: combatant.weaknesses,
    immunities: combatant.kind === "npc" ? [...combatant.immunities, ...lifeImmunities(combatant.traits, combatant.weaknesses)] : combatant.immunities,
    current: vitals.current,
    temp: vitals.temp
  };
  const shared = {
    combatant,
    isActive,
    current: vitals.current,
    temp: vitals.temp,
    maxHp,
    maxHpDelta: mods.hpMaxDelta,
    conditions,
    afflictions,
    sizeEffect,
    raging,
    rageConditions,
    persistent,
    mods,
    defense,
    setDuration: (id, rounds) => dispatch({ type: "setDuration", id: combatant.id, conditionId: id, rounds }),
    setTimer: (id, timer) => dispatch({ type: "setTimer", id: combatant.id, conditionId: id, timer })
  };
  const core2 = combatant.kind === "pc" ? pcCore(combatant, party, dispatch, maxHp, vitals, stored, onDowned) : npcCore(combatant, dispatch, vitals, stored, onDowned);
  let stats = null;
  let shieldStored = null;
  let writeShield = () => {
  };
  if (combatant.kind === "pc" && combatant.shieldItem) {
    stats = shieldStats(combatant.shieldItem, shieldCatalog[combatant.shieldItem.name] ?? null);
    shieldStored = slice?.shield ?? null;
    writeShield = (next) => party.setShield(combatant.slug, next);
  } else if (npc?.shield) {
    const own = npc.shield;
    stats = { name: own.name, bonus: own.bonus, hardness: own.hardness, maxHp: own.maxHp, bt: own.bt, canBlock: own.canBlock, destructive: false };
    shieldStored = { hp: own.hp, raised: own.raised };
    writeShield = (next) => dispatch({
      type: "patch",
      id: npc.id,
      patch: { shield: { ...own, hp: next.hp ?? own.maxHp, raised: next.raised } }
    });
  }
  const shield = stats ? shieldView(stats, shieldStored) : null;
  const quick = combatant.kind === "pc" && !!combatant.quickShieldBlock;
  const blockReaction = slice ? blockReactionSource(slice.actions, quick) : npc?.blockSpent ? "none" : "normal";
  const shieldApi = {
    blockReaction,
    shield,
    setShieldRaised: (raised) => {
      if (!shield || raised && shield.broken || shield.raised === raised) return;
      if (raised && combatant.kind === "pc") {
        party.changeActions(combatant.slug, (s) => applySpend(s, actionBudget(mods), 1, "any"));
      }
      writeShield({ hp: shield.hp, raised });
    },
    blockDamage: (amount, destructive = false) => {
      if (!shield?.canBlock || amount <= 0) return null;
      if (combatant.kind === "pc") {
        party.changeActions(combatant.slug, (s) => spendBlockReaction(s, quick).stored);
      } else {
        dispatch({ type: "patch", id: combatant.id, patch: { blockSpent: true } });
      }
      const result = shieldBlock(amount, shield.stats, shield.hp, destructive);
      writeShield({ hp: result.hpAfter, raised: !isBroken(result.hpAfter, shield.stats) });
      if (result.toCreature > 0) core2.applyDamage(result.toCreature);
      return result;
    },
    restoreShield: (prev) => {
      writeShield(prev);
      if (combatant.kind === "pc") {
        party.changeActions(combatant.slug, (s) => {
          if (s.turn !== slice?.actions.turn || blockReaction === "none") return s;
          return blockReaction === "shield" ? { ...s, shieldReacted: false } : { ...s, reacted: false };
        });
      } else {
        dispatch({ type: "patch", id: combatant.id, patch: { blockSpent: combatant.blockSpent } });
      }
    }
  };
  const applyTypedDamage = (amount, type) => {
    const breakdown = computeDamage({ amount, type, outcome: "none" }, defense);
    if (breakdown.final > 0) core2.applyDamage(breakdown.final);
    return breakdown;
  };
  const enterStage = (before, after) => {
    if (!after || inOnset(after) || after.stage === before.stage && !inOnset(before)) return;
    const entries = stageDamage(after).filter((e) => !e.persistent);
    if (entries.length === 0) return;
    const { rolls, total } = rollDamage(entries, defense);
    if (total > 0) core2.applyDamage(total);
    onAutoDamage.current?.({
      combatantId: combatant.id,
      name: combatant.name,
      source: tr(`${after.def.name} \xB7 est\xE1gio ${after.stage}`, `${after.def.name} \xB7 stage ${after.stage}`),
      rolls,
      total,
      undo: () => core2.setVitals(vitals.current, vitals.temp)
    });
  };
  return {
    ...shared,
    ...core2,
    ...shieldApi,
    applyTypedDamage,
    setPersistent: core2.setPersistent,
    addAffliction: (affliction) => {
      core2.addAffliction(affliction);
      enterStage({ ...affliction, stage: 0 }, affliction);
    },
    enterAffliction: (affliction) => {
      core2.removeAffliction(affliction.id);
      core2.addAffliction(affliction);
    },
    removeAffliction: (afflictionId) => core2.removeAffliction(afflictionId),
    // O estado muda primeiro e o dano vem depois: as duas escritas caem no
    // mesmo handler, e nessa ordem o "Desfazer" do dano não desfaz o estágio.
    saveAffliction: (afflictionId, degree) => {
      const before = afflictions.find((a) => a.id === afflictionId);
      core2.saveAffliction(afflictionId, degree);
      if (before) enterStage(before, applySave(before, degree));
    },
    advanceAffliction: (afflictionId, by) => {
      const before = afflictions.find((a) => a.id === afflictionId);
      core2.advanceAffliction(afflictionId, by);
      if (before) enterStage(before, advanceStage(before, by));
    }
  };
}
function pcCore(combatant, party, dispatch, maxHp, vitals, stored, onDowned) {
  const { slug, id } = combatant;
  const setCondition = (conditionId, value) => {
    party.setCondition(slug, conditionId, value);
    if (value <= 0) dispatch({ type: "setDuration", id, conditionId, rounds: null });
  };
  return {
    applyDamage: (amount) => {
      party.applyDamage(slug, amount, maxHp);
      reportIfDowned(vitals, amount, id, onDowned);
    },
    applyHealing: (amount) => party.applyHealing(slug, amount, maxHp),
    setTemp: (amount) => party.setTemp(slug, amount, maxHp),
    setVitals: (current, temp) => party.setVitals(slug, current, temp, maxHp),
    setCondition,
    toggleCondition: (conditionId) => setCondition(conditionId, stored[conditionId] ? 0 : 1),
    adjustCondition: (conditionId, delta) => setCondition(conditionId, (stored[conditionId] ?? 0) + delta),
    clearConditions: () => party.clearConditions(slug),
    setPersistent: (list) => party.setPersistent(slug, list),
    addAffliction: (a) => party.addAffliction(slug, a),
    removeAffliction: (afflictionId) => party.removeAffliction(slug, afflictionId),
    saveAffliction: (afflictionId, degree) => party.saveAffliction(slug, afflictionId, degree),
    advanceAffliction: (afflictionId, by) => party.advanceAffliction(slug, afflictionId, by)
  };
}
function npcCore(combatant, dispatch, vitals, stored, onDowned) {
  const { id } = combatant;
  const setCondition = (conditionId, value) => dispatch({ type: "setNpcCondition", id, conditionId, value });
  return {
    applyDamage: (amount) => {
      dispatch({ type: "npcDamage", entries: [{ id, amount }] });
      reportIfDowned(vitals, amount, id, onDowned);
    },
    applyHealing: (amount) => dispatch({ type: "npcHeal", entries: [{ id, amount }] }),
    setTemp: (amount) => dispatch({ type: "npcSetTemp", id, amount }),
    setVitals: (current, temp) => dispatch({ type: "npcSetVitals", id, current, temp }),
    setCondition,
    toggleCondition: (conditionId) => setCondition(conditionId, stored[conditionId] ? 0 : 1),
    adjustCondition: (conditionId, delta) => setCondition(conditionId, (stored[conditionId] ?? 0) + delta),
    clearConditions: () => {
      for (const conditionId of Object.keys(combatant.conditions)) setCondition(conditionId, 0);
    },
    setPersistent: (list) => dispatch({ type: "setPersistent", id, list }),
    addAffliction: (affliction) => dispatch({ type: "addAffliction", id, affliction }),
    removeAffliction: (afflictionId) => dispatch({ type: "removeAffliction", id, afflictionId }),
    saveAffliction: (afflictionId, degree) => dispatch({ type: "saveAffliction", id, afflictionId, degree }),
    advanceAffliction: (afflictionId, by) => dispatch({ type: "advanceAffliction", id, afflictionId, by })
  };
}
function reportIfDowned(before, amount, id, onDowned) {
  const dmg = Math.max(0, Math.floor(amount));
  if (before.current <= 0 || dmg <= 0) return;
  if (before.current - Math.max(0, dmg - before.temp) <= 0) onDowned.current?.(id);
}

// src/modules/initiative-tracker/fills.ts
init_define_import_meta_env();

// src/modules/initiative-tracker/importCharacter.ts
init_define_import_meta_env();

// src/modules/character-viewer/checks.ts
init_define_import_meta_env();
var SAVES = [
  { key: "fortitude", label: "Fortitude", en: "Fortitude", ability: "con" },
  { key: "reflex", label: tr("Reflexos", "Reflex"), en: "Reflex", ability: "dex" },
  { key: "will", label: tr("Vontade", "Will"), en: "Will", ability: "wis" }
];
var SKILLS = [
  { key: "acrobatics", label: tr("Acrobacia", "Acrobatics"), en: "Acrobatics", ability: "dex" },
  { key: "arcana", label: tr("Arcanismo", "Arcana"), en: "Arcana", ability: "int" },
  { key: "athletics", label: tr("Atletismo", "Athletics"), en: "Athletics", ability: "str" },
  { key: "crafting", label: tr("Of\xEDcio", "Crafting"), en: "Crafting", ability: "int" },
  { key: "deception", label: tr("Engano", "Deception"), en: "Deception", ability: "cha" },
  { key: "diplomacy", label: tr("Diplomacia", "Diplomacy"), en: "Diplomacy", ability: "cha" },
  { key: "intimidation", label: tr("Intimida\xE7\xE3o", "Intimidation"), en: "Intimidation", ability: "cha" },
  { key: "medicine", label: tr("Medicina", "Medicine"), en: "Medicine", ability: "wis" },
  { key: "nature", label: tr("Natureza", "Nature"), en: "Nature", ability: "wis" },
  { key: "occultism", label: tr("Ocultismo", "Occultism"), en: "Occultism", ability: "int" },
  { key: "performance", label: "Performance", en: "Performance", ability: "cha" },
  { key: "religion", label: tr("Religi\xE3o", "Religion"), en: "Religion", ability: "wis" },
  { key: "society", label: tr("Sociedade", "Society"), en: "Society", ability: "int" },
  { key: "stealth", label: tr("Furtividade", "Stealth"), en: "Stealth", ability: "dex" },
  { key: "survival", label: tr("Sobreviv\xEAncia", "Survival"), en: "Survival", ability: "wis" },
  { key: "thievery", label: tr("Roubo", "Thievery"), en: "Thievery", ability: "dex" }
];
var BONUS_TYPE_LABEL = {
  "item bonus": "Item",
  "item penalty": "Item",
  "status bonus": tr("Estado", "Status"),
  "status penalty": tr("Estado", "Status"),
  "circumstance bonus": tr("Circunst\xE2ncia", "Circumstance"),
  "circumstance penalty": tr("Circunst\xE2ncia", "Circumstance"),
  "untyped bonus": tr("B\xF4nus", "Bonus"),
  "untyped penalty": tr("Penalidade", "Penalty")
};
function pathbuilderBonuses(build, names) {
  const mods = build.mods ?? {};
  const wanted = new Set(names.map((n) => n.toLowerCase()));
  const out = [];
  for (const [key, byType] of Object.entries(mods)) {
    if (!wanted.has(key.toLowerCase()) || !byType || typeof byType !== "object") continue;
    for (const [type, value] of Object.entries(byType)) {
      if (typeof value !== "number" || !Number.isFinite(value) || value === 0) continue;
      out.push({ label: BONUS_TYPE_LABEL[type.toLowerCase()] ?? type, value, kind: "item" });
    }
  }
  return out;
}
function conditionParts(mods, target) {
  return effectiveParts(mods, target).filter((p) => p.value !== 0).map((p) => ({ label: p.from, value: p.value, kind: "condition" }));
}
var sum = (parts) => parts.reduce((s, p) => s + p.value, 0);
function untrainedImprovisation(build) {
  const has2 = (name) => (build.feats ?? []).some((f) => parseFeatEntry(f).name.trim().toLowerCase() === name);
  if (!has2("untrained improvisation") && !has2("clever improviser")) return null;
  const level = build.level ?? 1;
  return level >= 7 ? level : level >= 5 ? level - 1 : Math.max(0, level - 2);
}
function buildCheck(build, mods, input) {
  const { level } = build;
  const { rank, ability } = input;
  const improv = input.improvise && rank === 0 ? untrainedImprovisation(build) : null;
  const profValue = improv != null ? improv : rank > 0 ? level + rank : 0;
  const parts = [
    { label: improv != null ? tr("Improvisa\xE7\xE3o (destreinada)", "Improvisation (untrained)") : proficiencyLabel(rank), value: profValue, kind: "prof" },
    { label: ABILITY_LABELS[ability], value: abilityMod(build.abilities[ability]), kind: "ability" },
    ...pathbuilderBonuses(build, input.modNames)
  ];
  const acp = armorCheckPenalty(build, ability, input.armor);
  if (acp) parts.push({ label: tr("Armadura", "Armor"), value: acp, kind: "armor" });
  const base = sum(parts);
  const cond = conditionParts(mods, input.target);
  if (input.target === "reflex" && mods.reflexShield) {
    cond.push({ label: tr("Reflexive Shield (escudo erguido)", "Reflexive Shield (shield raised)"), value: mods.reflexShield, kind: "condition" });
  }
  const conditionDelta = sum(cond);
  return {
    label: input.label,
    en: input.en,
    rank,
    total: base + conditionDelta,
    base,
    conditionDelta,
    parts: [...parts, ...cond],
    // O ✦ TROCA a proficiência: desconta o que já está embutido (inclusive a improvisação).
    mythicDelta: improv != null ? level + MYTHIC_PROFICIENCY_BONUS - improv : mythicProficiencyDelta(level, rank)
  };
}
function armorCheckPenalty(build, ability, armor) {
  if (!armor || armor.checkPenalty >= 0) return 0;
  if (ability !== "str" && ability !== "dex") return 0;
  if (armor.strength != null && abilityMod(build.abilities.str) >= armor.strength) return 0;
  return armor.checkPenalty;
}
function saveCheck(build, key, mods) {
  const def = SAVES.find((s) => s.key === key);
  return buildCheck(build, mods, {
    label: def.label,
    en: def.en,
    modNames: [def.en],
    rank: build.proficiencies[key] ?? 0,
    ability: def.ability,
    target: key
  });
}
function perceptionCheck(build, mods) {
  return buildCheck(build, mods, {
    label: tr("Percep\xE7\xE3o", "Perception"),
    en: "Perception",
    modNames: ["Perception"],
    rank: build.proficiencies.perception ?? 0,
    ability: "wis",
    target: "perception"
  });
}

// src/modules/character-viewer/fighter.ts
init_define_import_meta_env();
var norm3 = (s) => s.trim().toLowerCase();
var hasFeat2 = (b, name) => (b.feats ?? []).some((f) => norm3(parseFeatEntry(f).name) === norm3(name));
var hasQuickShieldBlock = (b) => hasFeat2(b, "Quick Shield Block");

// src/modules/initiative-tracker/importCharacter.ts
function pcSpeed(build) {
  return build.attributes.speed + Math.max(0, build.attributes.speedBonus || 0);
}
function creatureSpeed(speed) {
  if (!speed) return void 0;
  const value = speed.land ?? speed.max ?? Math.max(0, ...Object.values(speed));
  return value > 0 ? value : void 0;
}
function pcFromBuild(build, preset) {
  const { values, notes } = parseResistanceStrings(build.resistances ?? []);
  return {
    id: crypto.randomUUID(),
    kind: "pc",
    // O preset tem o nome curto ("Ceros"), que cabe no cartão; o slug continua
    // saindo do nome da ficha, senão o combatente não acharia o estado da mesa.
    name: preset?.name ?? build.name,
    slug: charSlugFromName(build.name),
    // A ficha do Pathbuilder traz a classe em inglês; o preset já tem o rótulo pt-BR.
    klass: preset?.klass ?? build.class,
    level: build.level,
    initiative: 0,
    saves: {
      fortitude: saveCheck(build, "fortitude", NO_MODIFIERS).total,
      reflex: saveCheck(build, "reflex", NO_MODIFIERS).total,
      will: saveCheck(build, "will", NO_MODIFIERS).total
    },
    ac: build.acTotal?.acTotal ?? 10,
    // Mesmo número da Ficha Virtual, bônus de item incluído (sem condições:
    // as do combatente são aplicadas no cartão).
    perception: perceptionCheck(build, NO_MODIFIERS).total,
    baseMaxHp: totalHp({
      ancestryHp: build.attributes.ancestryhp,
      classHp: build.attributes.classhp,
      bonusHp: build.attributes.bonushp,
      bonusHpPerLevel: build.attributes.bonushpPerLevel,
      level: build.level,
      conScore: build.abilities.con
    }),
    delayed: false,
    defeated: false,
    durations: {},
    // O Pathbuilder praticamente não exporta resistência (as fichas de
    // exemplo vêm com a lista vazia), então isto é uma semente editável.
    resistances: values,
    weaknesses: {},
    immunities: [],
    defenseNotes: notes,
    presetFile: preset?.filename,
    quickShieldBlock: hasQuickShieldBlock(build),
    saveFeatures: saveFeaturesOf([...build.specials ?? [], ...(build.feats ?? []).map((f) => parseFeatEntry(f).name)]),
    shieldItem: shieldItemOf(build) ?? void 0,
    rage: rageSpec(build) ?? void 0,
    size: build.sizeName || void 0,
    speed: pcSpeed(build)
  };
}
function npcFromCreature(creature, index = 0) {
  const maxHp = Math.max(1, creature.hp);
  return {
    id: crypto.randomUUID(),
    kind: "npc",
    name: index > 0 ? `${creature.name} ${index + 1}` : creature.name,
    aonName: creature.name,
    level: creature.level,
    initiative: 0,
    ac: creature.ac,
    saves: { fortitude: creature.saves.fort, reflex: creature.saves.ref, will: creature.saves.will },
    perception: creature.perception,
    maxHp,
    current: maxHp,
    temp: 0,
    conditions: {},
    delayed: false,
    defeated: false,
    durations: {},
    resistances: creature.resistances,
    weaknesses: creature.weaknesses,
    immunities: creature.immunities,
    defenseNotes: creature.defenseNotes,
    traits: creature.traits,
    aonUrl: creature.url,
    ...creature.saveUpgrades?.length ? { saveUpgrades: creature.saveUpgrades } : {},
    shield: creature.shield ? npcShieldFrom(creature.shield) : void 0,
    size: creature.size ?? void 0,
    speed: creatureSpeed(creature.speed)
  };
}
function npcShieldFrom(s, name = tr("Escudo", "Shield")) {
  return {
    name,
    bonus: s.bonus,
    hardness: s.hardness,
    maxHp: s.hp,
    bt: s.bt,
    canBlock: s.block,
    hp: s.hp,
    raised: false
  };
}

// src/modules/initiative-tracker/fills.ts
var lacksRage = (c) => /^b[aá]rbar/i.test(c.klass ?? "") && (!c.rage || !c.rage.titan && c.level >= 9 && !Object.keys(c.rage.resist).length);
var needsFill = (c) => c.kind === "pc" ? !c.saves || !c.saveFeatures || lacksRage(c) : !!c.aonName && !c.scaleOverrides && (!c.saves || c.perception === void 0 || !!c.saveUpgrades?.some((u) => u.name === "Mythic Resilience" && !u.flags.includes("b")));
var npcFill = (creature) => {
  const { saves, saveUpgrades, perception } = npcFromCreature(creature);
  return { saves, perception, ...saveUpgrades ? { saveUpgrades } : {} };
};
var pcFill = (sheet, have) => {
  const { saves, saveFeatures, perception, rage } = pcFromBuild(parseCharacterJson(sheet));
  return have?.saves && have.saveFeatures ? { rage } : { saves, saveFeatures, perception, rage };
};

// src/modules/initiative-tracker/serverCombat.ts
var PC_FIELDS = ["hp", "conditions", "afflictions", "persistent", "actions", "shield", "size", "rage", "uses"];
function viewsOf(state, slices) {
  const cache = /* @__PURE__ */ new Map();
  const get = (slug) => {
    if (!cache.has(slug)) cache.set(slug, sliceFrom((field) => slices[slug]?.[field] ?? null));
    return cache.get(slug);
  };
  const party = { get, vitals: (slug, maxHp) => {
    const hp = get(slug).hp;
    return { current: Math.min(maxHp, Math.max(0, hp?.current ?? maxHp)), temp: Math.max(0, hp?.temp ?? 0) };
  } };
  const none = { current: void 0 };
  return new Map(state.combatants.map((c) => [c.id, buildView(c, state, party, () => {
  }, none, none, {})]));
}
function advance(state, slices, raw, changes) {
  for (const c of changes) {
    if (c.kind === "pc") {
      slices[c.slug] = { ...slices[c.slug], [c.field]: c.after };
      continue;
    }
    const after = c.after;
    const plain = Object.fromEntries(Object.entries(after).filter(([field]) => !["shieldHp", "shieldRaised", "blockSpent"].includes(field)));
    raw.set(c.id, { ...raw.get(c.id), ...plain });
    const timed = { ..."timers" in after ? { timers: sanitizeTimers(after.timers) } : {}, ..."durations" in after ? { durations: after.durations ?? {} } : {} };
    state.combatants = state.combatants.map((x) => x.id !== c.id ? x : x.kind !== "npc" ? { ...x, ...timed } : {
      ...x,
      ...timed,
      ..."conditions" in after ? { conditions: after.conditions ?? {} } : {},
      ..."afflictions" in after ? { afflictions: after.afflictions } : {},
      ..."current" in after ? { current: after.current, temp: after.temp } : {},
      ..."persistent" in after ? { persistent: after.persistent } : {}
    });
  }
}
var saveBonus = (view, key) => npcSaveBonus(view, key);
var rolled = (answer, targets) => answer && targets <= 20 ? { save: { d20: answer.die, mod: answer.bonus } } : {};
function resolveRoll({ roll, encounter, slices: raw, fills = {}, die, poison = null }) {
  const none = { verdict: null, impacts: [] };
  const link = roll.targeting ?? roll.versus;
  const state = sanitizeEncounter(encounter);
  if (!link || !state.activeId || state.combatId !== link.combatId) return none;
  state.combatants = state.combatants.map((c) => fills[c.id] ? { ...c, ...fills[c.id] } : c);
  const slices = { ...raw };
  let views = viewsOf(state, slices);
  if (link.ids.some((id) => !views.has(id))) return none;
  const raws = new Map(encounter.combatants.map((x) => [x?.id, x]));
  const rawOf = (id) => raws.get(id);
  const nameOf = (id) => views.get(id).combatant.name;
  if (roll.versus) {
    const applied = state.manual ? null : applyVersus(roll, encounter, state, slices, views, die);
    if (applied) return applied;
  }
  if (roll.versus) return { verdict: versusVerdict(roll, views, die, hasRaisedShield(roll, views, slices)), impacts: [] };
  const t = roll.targeting;
  if (t.review && !roll.check) return none;
  const impacts = [];
  const lines = [];
  const settle = (key, resolved, answers, after = null, target = t.ids[0], crits = null) => {
    const extra = (after?.damage ?? 0) + (crits?.damage ?? 0);
    const entries = (after?.affliction || extra) && !resolved.entries.length ? [{ view: views.get(target), amount: 0 }] : resolved.entries;
    const plan = (hit) => {
      const entry = { ...hit, amount: hit.amount + extra, ...crits?.persistent.length ? { persistent: [...hit.persistent ?? [], ...crits.persistent] } : {} };
      const c = entry.view.combatant;
      const slice = c.kind === "pc" ? slices[c.slug] ?? {} : null;
      const planned = planDamage(entry, slice && { hp: slice.hp, shield: slice.shield, actions: slice.actions, persistent: slice.persistent, conditions: slice.conditions }).changes;
      return after?.affliction ? withAffliction(planned, entry.view, slice ?? rawOf(c.id), after.affliction) : planned;
    };
    let changes = entries.flatMap(plan);
    const step = (more) => {
      advance(state, slices, raws, more);
      views = viewsOf(state, slices);
    };
    step(changes);
    if (crits) {
      const source = state.combatants.find((c) => c.kind === "pc" && c.slug === roll.slug)?.id ?? state.activeId;
      const struck = views.get(target);
      const raw2 = rawOf(target);
      const more = conditionChanges(struck, raw2, struck.combatant.kind === "pc" ? slices[struck.combatant.slug] ?? {} : null, { conditions: crits.conditions }, source, state.activeId);
      changes = mergeChanges(changes, more);
      step(more);
      for (const { view, amount } of crits.splash) {
        const now = views.get(view.combatant.id);
        const slice = now.combatant.kind === "pc" ? slices[now.combatant.slug] ?? {} : null;
        const hurt = planDamage({ view: now, amount }, slice && { hp: slice.hp, shield: slice.shield, actions: slice.actions, persistent: slice.persistent, conditions: slice.conditions }).changes;
        changes = mergeChanges(changes, hurt);
        step(hurt);
      }
    }
    impacts.push({ key, changes, targets: resolved.lines.map((l) => ({ id: l.id, ...l.degree ? { degree: l.degree } : {}, damage: l.final + extra, ...l.healed === void 0 ? {} : { healed: l.healed } })) });
    lines.push(...resolved.lines.map((l) => ({ ...lineOf(l), ...l.degree ? rolled(answers?.get(l.id), t.ids.length) : {}, ...after ? { after: after.line } : {}, ...crits?.lines.length ? { crits: crits.lines } : {} })));
  };
  const answersFor = (key) => new Map(t.ids.flatMap((id) => {
    const bonus = saveBonus(views.get(id), key);
    return bonus === null ? [] : [[id, { die: die(id), bonus }]];
  }));
  if (t.heal) {
    if (state.manual) return none;
    const answers = answersFor("fortitude");
    const resolved = autoResolveHeal(roll, views, state.combatId, answers);
    if (!resolved.ok) return none;
    settle(roll.id, resolved, answers);
    return { verdict: { kind: "heal", against: "fortitude", lines, auto: true }, impacts };
  }
  const save = basicSave(roll);
  if (roll.damage?.basic) {
    if (!save || state.manual) return none;
    const answers = answersFor(save.key);
    if (answers.size < t.ids.length) return none;
    const resolved = autoResolveSave(roll, views, state.combatId, answers);
    if (!resolved.ok) return none;
    settle(roll.id, resolved, answers);
    return { verdict: { kind: "save", against: save.key, lines, auto: true }, impacts };
  }
  let auto = !state.manual;
  let prior = [];
  const hits = expandRays(roll);
  if (!hits.length) return none;
  for (const hit of hits) {
    const view = views.get(hit.targeting.ids[0]);
    const flat = (id) => die(`${hit.id}:${id}`);
    const shielded = hasRaisedShield(hit, views, slices);
    const seen = piercing(view, t.crits);
    const resolved = auto && !shielded ? autoResolve(hit, seen === view ? views : new Map(views).set(view.combatant.id, seen), state.combatId, void 0, false, { flat, prior }) : null;
    if (resolved?.ok) {
      if (flurryMerges(roll)) prior = [...prior, ...resolved.lines.flatMap((l) => l.parts ?? [])];
      const [line] = resolved.lines;
      const struck = t.poison && (line.degree === "success" || line.degree === "critSuccess");
      const crits = t.crits && line.degree === "critSuccess" ? critRiders(t.crits, view, views, strikeOf(hit, view, line.final), (key, faces) => die(`${hit.id}:crit:${key}`, faces)) : null;
      settle(hit.id, resolved, void 0, struck ? expose(
        t.poison,
        poison,
        view,
        { damage: line.final, types: (line.parts ?? []).map((p) => p.type) },
        (key, faces) => die(`${hit.id}:poison:${key}`, faces)
      ) : null, view.combatant.id, crits);
      continue;
    }
    auto = false;
    const degree = shielded ? void 0 : attackDegree(hit, view, flat(view.combatant.id));
    lines.push(...hit.targeting.ids.map((id) => ({ name: nameOf(id), ...degree ? { degree } : {}, ...degree ? flatOf(view, flat(id)) : {} })));
  }
  if (auto) return { verdict: { kind: "attack", lines, auto: true }, impacts };
  return lines.some((l) => l.degree) ? { verdict: { kind: "attack", lines: lines.map(({ name, degree, flat }) => ({ name, ...degree ? { degree } : {}, ...flat ? { flat } : {} })) }, impacts: [] } : none;
}
function strikeOf(hit, view, final) {
  const { types, damageType, crits } = hit.targeting;
  const parts = hit.damage.parts;
  const at = types?.findIndex((type, i) => type === "electricity" && i > 0) ?? -1;
  const dice = parts[0]?.dice ?? [];
  return {
    down: view.combatant.kind === "npc" && view.current + view.temp <= final,
    attack: hit.check.total,
    ac: armorClass,
    arc: at > 0 ? 2 * parts[at].total : 0,
    weapon: dice.slice(0, crits?.find((c) => c.id === "spec axe")?.dice ?? dice.length).reduce((n, d) => n + d.value, 0),
    weaponType: types?.[0] || damageType || "untyped"
  };
}
var flatOf = (view, d20) => {
  const dc = flatDc(view);
  return dc ? { flat: { d20, dc } } : {};
};
var lineOf = (l) => ({
  name: l.name,
  ...l.degree ? { degree: l.degree } : {},
  // Curado ou imune não "recebeu 0 de dano".
  ...l.healed !== void 0 ? { healed: l.healed } : l.degree || l.parts ? { damage: l.final } : {},
  ...l.flat ? { flat: l.flat } : {},
  ...l.note ? { effects: [l.note] } : {}
});
function applyVersus(roll, encounter, state, slices, views, die) {
  const v = roll.versus;
  const source = state.combatants.find((c) => c.kind === "pc" && c.slug === roll.slug)?.id;
  const effect = v.against === "grant" ? spellEffectOf(v.grant.spell, v.grant.rank) : null;
  if (!source || (effect ? v.ids.length > ("max" in effect ? effect.max : 0) : !v.effects)) return null;
  const known = effect ? null : versusVerdict(roll, views, die, false);
  if (known?.lines.some((l) => !l.degree)) return null;
  const stored = encounter.combatants;
  const changes = [];
  const lines = [];
  for (const [i, id] of v.ids.entries()) {
    const view = views.get(id);
    const c = view.combatant;
    const raw = stored.find((x) => x?.id === id);
    const slice = c.kind === "pc" ? slices[c.slug] ?? {} : null;
    if (effect) {
      const made = grantChanges(view, raw, slice, effect, source, state.activeId);
      if (!made) return null;
      changes.push(...made);
      lines.push({ name: c.name, effects: [v.grant.label] });
      continue;
    }
    const { degree } = known.lines[i];
    const conditions = (v.effects[degree] ?? []).filter((e) => isImposed(e.id) && !resists(view, e.id));
    changes.push(...conditionChanges(view, raw, slice, { conditions }, source, state.activeId));
    lines.push({ ...known.lines[i], ...conditions.length ? { effects: conditions.map((e) => e.label) } : {} });
  }
  if (changes.length > 80) return null;
  return {
    verdict: { kind: effect ? "effect" : "save", lines, ...v.defense ? { against: v.defense } : {}, auto: true },
    impacts: [{ key: roll.id, changes, targets: v.ids.map((id, i) => ({ id, ...lines[i].degree ? { degree: lines[i].degree } : {}, damage: 0 })) }]
  };
}
var hasRaisedShield = (roll, views, slices) => !!roll.check && (roll.targeting ?? roll.versus).ids.some((id) => {
  const c = views.get(id).combatant;
  return c.kind === "pc" && !!c.shieldItem && sliceFrom((field) => slices[c.slug]?.[field] ?? null).shield?.raised === true;
});
function versusVerdict(roll, views, die, shielded) {
  const v = roll.versus;
  if (v.against === "grant") return null;
  const { against: against2 } = v;
  const lines = v.ids.map((id, i) => {
    const view = views.get(id);
    const { name } = view.combatant;
    if (v.against === "ac") {
      const flat = die(`${roll.id}:${id}`);
      const degree2 = shielded ? void 0 : attackDegree({ check: roll.check, targeting: { combatId: v.combatId, ids: [id], ...v.offGuard?.[i] ? { offGuard: [true] } : {} } }, view, flat);
      return { name, ...degree2 ? { degree: degree2, ...flatOf(view, flat) } : {} };
    }
    const bonus = defenseBonus(view, v.defense);
    if (bonus === null) return { name };
    if (v.against === "dc") {
      const degree2 = roll.check && degreeOfSuccess(roll.check.d20, roll.check.total, 10 + bonus);
      return { name, ...degree2 ? { degree: degree2 } : {} };
    }
    if (v.defense === "perception") return { name };
    const degree = saveDegree(view, v.defense, v.dc, die(id), v.incap);
    return { name, ...degree ? { degree, ...rolled({ die: die(id), bonus }, v.ids.length) } : {} };
  });
  return { kind: against2 === "ac" ? "attack" : against2 === "dc" ? "check" : "save", lines, ...v.defense ? { against: v.defense } : {} };
}
export {
  PC_FIELDS,
  cleanAon,
  needsFill,
  npcFill,
  parseStages,
  pcFill,
  resolveRoll
};
