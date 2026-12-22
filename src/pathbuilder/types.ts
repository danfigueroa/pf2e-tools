import type { CompanionBlock } from './companionBlock'
import { tr } from '../i18n'
export interface AbilityBreakdown {
  ancestryFree?: string[];
  ancestryBoosts?: string[];
  ancestryFlaws?: string[];
  backgroundBoosts?: string[];
  classBoosts?: string[];
  mapLevelledBoosts?: Record<string, string[]>;
}

export interface Abilities {
  str: number;
  dex: number;
  con: number;
  int: number;
  wis: number;
  cha: number;
  breakdown?: AbilityBreakdown;
}

export interface Attributes {
  ancestryhp: number;
  classhp: number;
  bonushp: number;
  bonushpPerLevel: number;
  speed: number;
  speedBonus: number;
}

export interface Proficiencies {
  classDC: number;
  perception: number;
  fortitude: number;
  reflex: number;
  will: number;
  heavy: number;
  medium: number;
  light: number;
  unarmored: number;
  advanced: number;
  martial: number;
  simple: number;
  unarmed: number;
  castingArcane: number;
  castingDivine: number;
  castingOccult: number;
  castingPrimal: number;
  acrobatics: number;
  arcana: number;
  athletics: number;
  crafting: number;
  deception: number;
  diplomacy: number;
  intimidation: number;
  medicine: number;
  nature: number;
  occultism: number;
  performance: number;
  religion: number;
  society: number;
  stealth: number;
  survival: number;
  thievery: number;
}

export interface Weapon {
  name: string;
  qty: number;
  prof: string;
  die: string;
  pot: number;
  str: string | null;
  mat: string | null;
  display: string;
  runes: string[];
  damageType: string;
  attack: number;
  damageBonus: number;
  extraDamage?: string[];
  increasedDice?: boolean;
  isInventor?: boolean;
}

export interface Armor {
  name: string;
  qty: number;
  prof: string;
  pot: number;
  res: string | null;
  mat: string | null;
  display: string;
  worn: boolean;
  runes: string[];
}

export interface SpellListByLevel {
  spellLevel: number;
  list: string[];
}

// Talento / habilidade (feature de classe, heritage, ação) vindo da AON já
// estruturado e traduzido pelo backend (api/_lib/feat-core.js).
/**
 * Magias de um bastão, já filtradas pelo degrau que o personagem possui.
 *
 * O AON guarda a família inteira num documento só ("Staff of Healing" traz
 * base, Greater, Major e True), então o backend isola o degrau e acumula as
 * magias **só para baixo**, como manda a regra do bastão (GM Core p. 278).
 * Nomes de magia ficam em inglês: é por eles que a UI busca a descrição.
 */
export interface StaffInfo {
  /** Degrau que a ficha possui, ex. "Staff of Healing (Greater)". */
  tierName: string;
  tierLevel: number;
  price: string | null;
  /** Efeito próprio do degrau, ex. "O bônus de item das magias heal é +2." */
  effect: string;
  ranks: {
    /** 0 = truque (não gasta carga). */
    rank: number;
    /** `tierLevel` diz de qual degrau a magia veio (base ou o próprio). */
    spells: { name: string; tierLevel: number }[];
  }[];
  /** Degraus somados na lista (o próprio e os inferiores). */
  tiers: { name: string; level: number }[];
}

export interface FeatDescription {
  name: string;
  /** A AON não tem uma entrada com o nome pedido: esta é a descrição da entrada de nome parecido (`namesCompatible`). */
  matchedName?: string;
  level?: number | null;
  actions?: string;        // "Single Action", "Two Actions", "Reaction", "Free Action"
  traits?: string[];
  category?: string;       // 'feat' | 'class-feature' | 'heritage' | 'action' | ...
  className?: string;      // 'Fighter'
  archetype?: string[];
  sourceBook?: string;     // "Player Core, p. 141"
  prerequisites?: string;
  trigger?: string;
  requirements?: string;
  frequency?: string;
  access?: string;
  cost?: string;
  /** Só rituais: os campos próprios da AON, fora do texto. */
  secondaryCasters?: string;
  primaryCheck?: string;
  secondaryChecks?: string;
  range?: string;
  area?: string;
  targets?: string;
  duration?: string;
  /** Só rituais: o efeito elevado ("7th"), que a AON separa da prosa. */
  heightenedEntries?: { level: string; text: string }[];
  description: string | null;
  /** Só itens da categoria Staves (ver StaffInfo). */
  staff?: StaffInfo;
  translationPending?: boolean;  // ficou em EN por falha de tradução — não cachear
}

/** Um número da prosa de uma magia (`api/_lib/spell-scaling.js`), lido do EN canônico. */
export interface SpellComponent {
  id: number;
  kind: 'damage' | 'healing' | 'healingExtra' | 'hardness' | 'resistance' | 'weakness' | 'tempHp';
  /** Como está escrito na prosa ("2d4", "1d6+2", "5"). */
  formula: string;
  types: string[];         // tipos de dano em inglês canônico
  persistent: boolean;
  count: number;           // 0 = número fixo, sem dado
  faces: number;
  flat: number;
  /** Posição desta fórmula entre as IGUAIS na prosa, e quantas há — é como o
   *  cliente acha o mesmo número no texto traduzido. */
  nth: number;
  occurrences: number;
}

export interface SpellHeightenRule {
  level: string;           // "+1", "+2", "4th"
  adds: { id: number; mode: 'add' | 'set'; count: number; faces: number; flat: number }[];
  /** Todo número da entrada achou dono — os `adds` valem. */
  safe: boolean;
  /** Além de `safe`, não sobrou efeito em texto — a entrada não precisa mais aparecer. */
  resolved: boolean;
}

/** Números da magia e o que o heightening faz com cada um. */
export interface SpellScaling {
  components: SpellComponent[];
  /** Mesma ordem de `heightenedEntries`. */
  rules: SpellHeightenRule[];
}

export interface SpellDescription {
  name: string;
  level?: number | null;   // rank base da magia no AON (null quando não achada)
  heighten?: string[];     // padrão de heighten do AON, ex. ["+1"]
  sourceBook?: string;     // "Player Core, p. 341"
  heightenedEntries?: { level: string; text: string }[];  // estruturado do backend
  scaling?: SpellScaling;  // números da prosa e regra de cada entrada (ver heightening.ts)
  translationPending?: boolean;  // ficou em EN por falha de tradução — não cachear
  actions?: string;        // "1", "2", "3", "reaction", "free", "1 to 3"
  traits?: string[];       // ["healing", "vitality"] — sem tradições
  traditions?: string[]    // ["divine", "primal"] — separado de traits
  castComponents?: string  // "somatic, verbal"
  range?: string;          // "30 feet", "touch", "120 feet"
  area?: string;           // "15-foot emanation", "30-foot cone"
  targets?: string;        // "1 creature", "you"
  duration?: string;       // "1 minute", "sustained up to 1 minute"
  defense?: string;        // "basic Fortitude", "Will"
  description: string;     // Descrição completa
  damage?: string;         // "1d8" (dado base)
  damageType?: string;     // "vitality", "fire", "cold"
  heightened?: Record<string, string>;  // { "+1": "damage increases by 1d8" }
}

export interface SpellCaster {
  name: string;
  magicTradition: 'arcane' | 'divine' | 'occult' | 'primal' | string;
  spellcastingType: 'prepared' | 'spontaneous' | string;
  ability: 'str' | 'dex' | 'con' | 'int' | 'wis' | 'cha' | string;
  proficiency: number;
  focusPoints: number;
  innate: boolean;
  perDay: number[];
  spells: SpellListByLevel[];
  /**
   * Magias preparadas do dia, por rank. Só vem preenchido em conjurador de
   * GRIMÓRIO (magus, mago, arquétipo de mago): aí `spells` é o grimório — que
   * pode vir vazio — e o que ocupa os slots está aqui. `parseCharacterJson`
   * copia isto para `spells`, que é o que o resto do app lê.
   */
  prepared: SpellListByLevel[];
  blendedSpells: string[];
  /** Grimório original de uma ficha importada e normalizada. */
  spellbook?: SpellListByLevel[];
}

// Ataque na forma CANÔNICA do AON (companheiro jovem: 1 dado, sem modificadores).
// Os números finais saem de computeCompanion(), em character-viewer/companionStats.ts.
export interface CompanionAttack {
  category: string;      // 'melee' | 'ranged'
  actions: string;       // "Single Action"
  name: string;          // "jaws" — canônico EN, traduzido no render
  traits: string[];      // ["Agile"]
  damageDice: string;    // "1d8" — dado base do companheiro jovem
  damageType: string;    // "piercing" — canônico EN
}

/**
 * Base canônica do companheiro JOVEM, vinda dos campos estruturados do AON.
 * Vocabulário mecânico (tamanho, tipos de dano, perícias, sentidos) fica em
 * inglês e é traduzido no render; só a prosa (summary, supportBenefit) chega
 * traduzida do backend. A progressão (mature/nimble/savage) e o nível são
 * aplicados no frontend, porque dependem da ficha.
 */
export interface CompanionStats {
  name: string;
  summary: string;
  sourceBook?: string;
  size: string;          // "Small"
  speed: number;         // velocidade terrestre em pés
  speeds: Record<string, number>;   // { land: 35, swim: 25 }
  ancestryHp: number;    // PV de ancestralidade do tipo
  abilities: { str: number; dex: number; con: number; int: number; wis: number; cha: number };
  skills: string[];      // perícia extra treinada que vem do tipo
  senses: string;
  attacks: CompanionAttack[];
  supportBenefit: string;
  advancedManeuver: string | null;
  mount?: boolean;
  translationPending?: boolean;
}

export interface Pet {
  type: 'Animal Companion' | 'Familiar' | string;
  name: string;
  animal?: string;          // Tipo do animal (Bear, Wolf, etc.)
  mature?: boolean;         // Companheiro maduro
  incredible?: boolean;     // Companheiro incrível
  incredibleType?: string;  // Tipo do incrível (Savage, Nimble, etc.)
  specializations?: string[];
  armor?: string;           // Armadura do companheiro
  equipment?: string[];
}

export interface Familiar {
  name: string;
  type: string;
  abilities?: string[];
}

// Formato de talento vindo do JSON do Pathbuilder/exportador
// Array: [nome, qualificador|null, tipo, nível, ...campos extras]
export type FeatArray = [string, string | null, string?, number?, ...unknown[]]
// Objeto (formato alternativo menos comum)
export interface FeatObject { name: string; type?: string; level?: number }
export type FeatEntry = FeatArray | FeatObject

/** Extrai nome, tipo e nível de qualquer formato de entrada de talento */
export function parseFeatEntry(f: FeatEntry): { name: string; type: string; level: number } {
  if (Array.isArray(f)) {
    return {
      name: String(f[0] ?? ''),
      type: String(f[2] ?? tr('Outro', 'Other')),
      level: Number(f[3] ?? 1),
    }
  }
  return {
    name: String(f.name ?? ''),
    type: String(f.type ?? tr('Outro', 'Other')),
    level: Number(f.level ?? 1),
  }
}

export interface FocusAbility {
  abilityBonus?: number;
  proficiency?: number;
  itemBonus?: number;
  focusCantrips?: string[];
  focusSpells?: string[];
}

export type FocusTradition = Record<string, FocusAbility>

export interface HomebrewFeatRef {
  id: string
  name: string
  slot?: string
}

export interface BuildInfo {
  covil?: {
    buildId?: string
    /** Atributo da CD de classe quando não é o `keyability` (Spellshot: Inteligência). */
    classDcAttribute?: string
    /** Holy ou unholy, pela divindade (Player Core pg. 35). */
    sanctification?: 'holy' | 'unholy'
    companions?: { key: string; kind: 'eidolon' | 'construct'; name: string; type?: string; typeName?: string; block?: CompanionBlock; choices?: Record<string, unknown> }[]
    ids?: Record<string, string>
    slots?: Record<string, string>
    legacyRelics?: boolean
    relics?: import('./playerRelic').PublishedRelic[]
    homebrewFeats?: Record<string, HomebrewFeatRef>
    spellcasting?: Record<number, {
      key: string
      spellbook?: string[]
      repertoire?: Record<string, string[]>
      signature?: string[]
      signatures?: { name: string; learnedRank: number; ranks: number[] }[]
    }>
    [key: string]: unknown
  }
  name: string;
  class: string;
  dualClass: string | null;
  level: number;
  xp: number;
  ancestry: string;
  heritage: string;
  background: string;
  alignment: string;
  deity: string;
  sizeName: string;
  keyability: string;
  languages: string[];
  abilities: Abilities;
  attributes: Attributes;
  proficiencies: Proficiencies;
  feats: FeatEntry[];
  featDescriptions?: Record<string, string>;
  specials: string[];
  specialDescriptions?: Record<string, string>;
  spellDescriptions?: Record<string, SpellDescription>;
  lores: [string, number][];
  equipment: [string, number, string?][];
  specificProficiencies: {
    trained: string[];
    expert: string[];
    master: string[];
    legendary: string[];
  };
  weapons: Weapon[];
  armor: Armor[];
  money: { cp: number; sp: number; gp: number; pp: number };
  spellCasters: SpellCaster[];
  focusPoints?: number;
  focus?: Record<string, FocusTradition>;
  mods?: Record<string, Record<string, number>>;
  acTotal?: {
    acProfBonus: number;
    acAbilityBonus: number;
    acItemBonus: number;
    acTotal: number;
    shieldBonus: number | null;
  };
  pets?: Pet[];
  petDescriptions?: Record<string, CompanionStats>;
  familiars?: Familiar[];
  rituals?: string[];
  resistances?: string[];
}

export interface CharacterFile {
  success: boolean;
  build: BuildInfo;
}

export function parseCharacterJson(json: unknown): BuildInfo {
  const obj = json as CharacterFile;
  if (!obj || !obj.success || !obj.build) {
    throw new Error(tr('JSON de personagem inválido: campo "build" ausente.', 'Invalid character JSON: missing "build" field.'));
  }
  return normalizeBuild(obj.build);
}

const hasSpells = (lists: SpellListByLevel[] | undefined) =>
  Array.isArray(lists) && lists.some((l) => Array.isArray(l?.list) && l.list.length > 0);

/**
 * Conjurador de grimório chega do Pathbuilder com as magias do dia em
 * `prepared` e o grimório em `spells` (vazio quando o jogador não o
 * preencheu). Todo o app lê `spells`, então sem isto o bloco inteiro do
 * Magus e do arquétipo de Mago sumia da aba de Magias. Os slots do dia são
 * as preparadas — cada cópia é um slot —, por isso elas substituem o
 * grimório. Idempotente: pode rodar de novo sobre uma ficha já normalizada.
 */
export function normalizeSpellCasters(build: BuildInfo): BuildInfo {
  if (!build.spellCasters?.some((c) => hasSpells(c.prepared))) return build;
  return {
    ...build,
    spellCasters: build.spellCasters.map((c) =>
      hasSpells(c.prepared) && c.spells !== c.prepared
        ? { ...c, spellbook: c.spellbook ?? c.spells, spells: c.prepared } : c,
    ),
  };
}

/**
 * Armas cujo ataque o Pathbuilder exporta SEM o bônus de potência, e que o jogador não
 * corrigiu na origem. Casa pelo nome do personagem e da arma (o `display`, que é o nome
 * dado pelo jogador) — como `magicWeapons.ts` e `customRunes.ts`.
 *
 * Só corrige quando o número exportado é EXATAMENTE 1 abaixo da conta da ficha
 * (nível + proficiência + atributo + potência): se o jogador reexportar com o valor
 * certo, a conta fecha e a correção deixa de agir, em vez de somar o +1 duas vezes.
 */
const WEAPON_EXPORT_FIXES: Array<{ character: RegExp; weapon: string }> = [
  // Longsword +1 striking do Nathaniel: o export dá 18 (10 + Perito 4 + FOR 4); o certo é 19.
  { character: /^nathaniel/i, weapon: 'zarroc sheilvean' }, // i18n-ok: nome
];

export function fixWeaponExports(build: BuildInfo): BuildInfo {
  const fixes = WEAPON_EXPORT_FIXES.filter((f) => f.character.test(build.name ?? ''));
  if (fixes.length === 0 || !Array.isArray(build.weapons)) return build;
  let changed = false;
  const weapons = build.weapons.map((w) => {
    const label = (w.display || w.name || '').trim().toLowerCase();
    if (!fixes.some((f) => f.weapon === label)) return w;
    const prof = (build.proficiencies as unknown as Record<string, number>)[w.prof] ?? 0;
    const str = Math.floor(((build.abilities?.str ?? 10) - 10) / 2);
    const expected = build.level + (prof > 0 ? prof : 0) + str + (w.pot || 0);
    if (w.attack !== expected - 1) return w;
    changed = true;
    return { ...w, attack: expected };
  });
  return changed ? { ...build, weapons } : build;
}

// O Pathbuilder passou a listar o TAMANHO entre as características ("Medium" no `specials` do Loki), e na
// AON "Medium" é a classe do médium espiritual: a aba Habilidades mostraria a descrição errada. O tamanho
// já vem no campo próprio (`sizeName`).
const SIZE_SPECIALS = new Set(['Tiny', 'Small', 'Medium', 'Large', 'Huge', 'Gargantuan']);

function dropSizeSpecials(build: BuildInfo): BuildInfo {
  if (!build.specials?.some((s) => SIZE_SPECIALS.has(s))) return build;
  return { ...build, specials: build.specials.filter((s) => !SIZE_SPECIALS.has(s)) };
}

// O Pathbuilder lista a ESCOLHA do Path to Perfection do Monge ("Will", "Reflex", "Fortitude") em `specials`
// no lugar do nome da habilidade — a Hearts Folly (Monge 7) tinha só "Will", e a aba Habilidades nunca
// mostrava Path to Perfection. Vira "Path to Perfection (Will)": a AON resolve pelo nome sem o parêntese
// (`cleanSearchName`) e a escolha fica à vista. Conferido na AON: Path to Perfection (nível 7), Second (11)
// e Third (15). Pela ordem da lista; só até quantos o nível dá, e não mexe se o export já trouxer o nome.
const PATHS = ['Path to Perfection', 'Second Path to Perfection', 'Third Path to Perfection'];
const SAVE_NAMES = new Set(['Fortitude', 'Reflex', 'Will']);

function fixPathToPerfection(build: BuildInfo): BuildInfo {
  if (!/^monk$/i.test(build.class ?? '') || !build.specials) return build;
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

/** O Pathbuilder usa nomes diferentes para o bloco espontâneo do Animist conforme a versão. */
export function isAnimistApparitionCaster(build: BuildInfo, caster: SpellCaster): boolean {
  const index = build.spellCasters?.indexOf(caster) ?? -1;
  return /^animist$/i.test(build.class) && caster.spellcastingType === 'spontaneous' && !caster.innate
    && (build.covil?.spellcasting?.[index]?.key === 'class:apparition' || /^(?:animist|apparition)\b/i.test(caster.name));
}

// O Pathbuilder ainda conta o Ponto de Foco pela regra antiga, uma fonte a mais: o Loki (Magus 7 com o
// arquétipo de Psíquico) sai com 3. No Remaster o pool é o número de magias de foco, até 3 (Player Core
// pg. 298) — truque de foco não conta —, e o Psi Development só dá 1 ponto a quem não tem pool nenhum.
// Psíquico e Animist têm progressões de foco próprias da classe.
function fixFocusPool(build: BuildInfo): BuildInfo {
  if (!build.focusPoints || /^(?:psychic|animist)$/i.test(build.class ?? '')) return build;
  let spells = 0;
  for (const byAttr of Object.values(build.focus ?? {})) {
    for (const group of Object.values(byAttr ?? {})) spells += group?.focusSpells?.length ?? 0;
  }
  const pool = Math.min(3, spells);
  if (spells === 0 || build.focusPoints <= pool) return build;
  return { ...build, focusPoints: pool };
}

/** Tudo que se acerta na ficha logo depois de ler o JSON do Pathbuilder (e ao restaurar a da sessão). */
/**
 * Resistências que o ITEM dá e o Pathbuilder não exporta (`resistances` vem vazio): conferidas na
 * AON e casadas pelo nome do item VESTIDO. Entram em `resistances` no formato "tipo valor", que a
 * Visão Geral mostra e a Iniciativa lê. Idempotente — se o export já trouxer, não duplica.
 */
const ITEM_RESISTANCES: Record<string, string> = {
  'arachnid harness': 'poison 2', // Treasure Vault (Remastered) pg. 14
};

export function addItemResistances(build: BuildInfo): BuildInfo {
  const have = new Set((build.resistances ?? []).map((r) => String(r).trim().toLowerCase()));
  const add = (build.armor ?? [])
    .filter((a) => a.worn)
    .map((a) => ITEM_RESISTANCES[String(a.name ?? '').trim().toLowerCase()])
    .filter((r): r is string => !!r && !have.has(r));
  return add.length ? { ...build, resistances: [...(build.resistances ?? []), ...add] } : build;
}

export function normalizeBuild(build: BuildInfo): BuildInfo {
  return addItemResistances(fixFocusPool(fixPathToPerfection(dropSizeSpecials(fixWeaponExports(normalizeSpellCasters(build))))));
}

export function formatAbilityScore(name: string, value: number) {
  const mod = Math.floor((value - 10) / 2);
  return `${name.toUpperCase()}: ${value} (mod ${mod >= 0 ? '+' + mod : mod})`;
}

export function getAonSearchUrl(name: string) {
  const q = encodeURIComponent(name);
  return `https://2e.aonprd.com/Search.aspx?q=${q}`;
}
