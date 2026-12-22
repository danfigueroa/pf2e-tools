import type { AnimalAttack } from './barbarian'
import type { NaturalAttack } from './optionChoices'
import { relicRuneCapacity, chosenGifts } from '../../../pathbuilder/playerRelic'
// Equipamento (MOTOR-DE-REGRAS §6, §7 e §12). Regras conferidas na AON, Remaster:
// - Volume: 5 + FOR sem penalidade; acima disso, sobrecarregado; nunca mais que 10 + FOR (Player Core pg. 269). Dez itens
//   leves = 1 Volume, e a sobra de leves não conta (Player Core pg. 269).
//   Moedas: mil de qualquer tipo = 1 Volume, frações de mil arredondadas para baixo (Player Core pg. 269).
// - Investidos: no máximo 10 (GM Core pg. 219).
// - CA = 10 + DES (até o teto da armadura) + proficiência da categoria + bônus de item (armadura + potência) (Player Core
//   pg. 271). Força da armadura: com FOR igual ou maior, some a penalidade de teste e a de deslocamento cai 5 pés (pg. 271).
// - Escudo: não soma na CA até ser erguido (a Ficha soma); o export leva `shieldBonus` à parte.
// - Resiliente: bônus de item nas salvaguardas; potência de armadura: bônus de item na CA (GM Core pg. 226).
// - Potência de arma: bônus de item no ataque e uma runa de propriedade por ponto; striking soma dados (GM Core pg. 236).
// - Ataque corpo a corpo: FOR, ou DES com acuidade; à distância, inclusive de arremesso: DES. Dano corpo a corpo: + FOR; arremesso: + FOR;
//   propulsiva: + metade da FOR (a FOR inteira se negativa) (Player Core pg. 275).
// - Especialização: +2/+3/+4 (perito/mestre/lendário); a maior dobra para 4/6/8 (texto das características na AON).
// - Preço de runa: o item vale a base mais o preço de cada runa gravada, no degrau em que está (GM Core pg. 223–224,
//   upgrade custa a diferença de preço); os preços vêm do catálogo (Weapon Potency (+N), Striking, Resilient, Reinforcing Rune…).
// - Dano extra no acerto (o `extraDamage` do export, que a Ficha soma): runas de propriedade com dano fixo no acerto
//   (GM Core pg. 236–239: Flaming, Frost, Shock, Thundering, Corrosive, Astral e Impactful 1d6; Decaying, Holy, Unholy e
//   Brilliant 1d4); Hunter's Edge: Precision 1d8, 2d8 no 11º e 3d8 no 19º (Player Core pg. 154); Sneak Attack 1d6, +1d6 no
//   5º, 11º e 17º, com arma ágil ou de acuidade corpo a corpo, ou à distância (Player Core pg. 164); os rackets e o arquétipo em `rogue.ts`. Os dois valem no punho.
// - Powerful Fist (Monk, e Monk Dedication): punho d6 em vez de d4 (Player Core 2 pg. 114 e 179).
// - Thief: com arma corpo a corpo de acuidade, DES no dano no lugar da FOR (Player Core pg. 167).
// - Bands of Force: +1/+2/+3 de item na CA e nas salvaguardas, DES máx. +5 como armadura (GM Core pg. 286).
// - Riqueza inicial: 15 po no nível 1 (Player Core pg. 10); acima, a tabela Character Wealth do GM Core é referência (D6).
import { tr } from '../../../i18n'
import type { BuildState, InventoryEntry } from '../types'
import { nextDie, simplicityDie } from './favoredWeapon'
import { suitEntry, tuneWeapon, type InnovationGear } from './inventor'
import { sneakAttackDice } from './rogue'
import { optimizationDamage } from './runesmith'
import { preciseStrikeDamage } from './swashbuckler'
import { humbleStrike, spiritStriking } from './exemplar'
import { rangedHalf, slingersPrecision, weaponGroup } from './gunslinger'
import type { RuleEntry } from '../rules/types'
import type { AttributeKey, Rank, RulesIndex, Stat, Warning } from './types'

/** GM Core pp. 224, 228 e 240: armas e armaduras de oricalco comportam quatro propriedades em vez de três. */
export function propertyRuneSlots(potency: number, materialId: string | undefined, rules: RulesIndex) {
    return potency === 3 && (materialId === 'item:equipment-2919' || rules.get(materialId)?.name === 'Orichalcum') ? 4 : potency
}

export type FundamentalKind = 'potency' | 'striking' | 'armorPotency' | 'resilient' | 'reinforcing'

/** Uma runa gravada no item, com o preço do catálogo (`known: false` = a runa não está nas listas carregadas). */
export interface RuneLine {
    kind: FundamentalKind | 'property'
    tier: number
    id?: string
    name: string
    level?: number
    price: number
    known: boolean
}

export interface ResolvedItem {
    key: string
    entry: RuleEntry | null
    /** Entrada com os números (a base, quando o item é específico: Hero's Plate → Full Plate). */
    base: RuleEntry | null
    name: string
    qty: number
    bulk: number
    price: number
    /** Runas gravadas (fundamentais e de propriedade) e o preço delas, já vezes a quantidade. */
    runes: RuneLine[]
    runePrice: number
    inv: InventoryEntry
    /** Runas de propriedade além da potência (Rune Capacity do Inventor). */
    extraSlots?: number
}

export interface Strike {
    key: string
    name: string
    display: string
    category: string
    group?: string
    die: string
    dice: number
    damageType: string
    attack: number
    damageBonus: number
    traits: string[]
    attackParts: { label: string; value: number }[]
    damageParts: { label: string; value: number }[]
    range?: number
    potency: number
    striking: number
    runes: string[]
    material?: string
    /** Dano extra no acerto, no formato do Pathbuilder ("1d6 Fire", "1d8 precision"). */
    extraDamage: string[]
}

export interface EquipmentResult {
    items: ResolvedItem[]
    /** `total` é o Volume efetivo, inteiro: dez itens leves fazem 1, e a sobra de leves (`light`, 0–9) não conta. */
    bulk: { total: number; light: number; encumberedAt: number; max: number; coins: number; size: string
        /** Aumentos dos dois limites (Robust, Hefty Hauler…), somados depois do multiplicador de tamanho. */
        bonuses: { label: string; value: number }[] }
    invested: number
    /** 10, ou mais com Incredible Investiture e Thaumaturge's Investiture. */
    investedMax: number
    money: { start: number; spent: number; remaining: number }
    armor: { item: ResolvedItem; category: string; ac: number; dexCap: number; potency: number; resilient: number; checkPenalty: number; speedPenalty: number; strengthMet: boolean; saveLabel?: string
        /** A penalidade da tabela, mesmo com a Força exigida (o traço Noisy a mantém em Furtividade). */
        rawCheckPenalty?: number; traits?: string[]
        /** Categoria cuja proficiência também vale (Heavy Construction do Inventor: a da armadura média). */
        rankAs?: string } | null
    shield: { item: ResolvedItem; ac: number; hardness?: number; hp?: number } | null
    strikes: Strike[]
}

const ATTR_LABEL: Record<AttributeKey, string> = { str: tr('FOR', 'STR'), dex: tr('DES', 'DEX'), con: 'CON', int: 'INT', wis: tr('SAB', 'WIS'), cha: tr('CAR', 'CHA') }
const COINS_GP = (m: BuildState['money']) => m.pp * 10 + m.gp + m.sp / 10 + m.cp / 100
export const STARTING_GOLD = 15

const bulkOf = (b: number | 'L' | undefined) => (b === 'L' ? 0.1 : typeof b === 'number' ? b : 0)

/**
 * Tabela 6-19 (Player Core pg. 270): o limite de Volume muda com o tamanho e criaturas grandes tratam itens volumosos como
 * leves ou desprezíveis (Large: 1 → L, L → desprezível; Huge: 2 → L, 1 e L → desprezível; Gargantuan: 4 → L, 2 e menos
 * → desprezível). Tiny tem metade do limite e trata o desprezível como L. Volume por unidade, em décimos (L = 1).
 */
const SIZE_BULK: Record<string, { limit: number; light?: number; negligible?: number }> = {
    tiny: { limit: 0.5 }, large: { limit: 2, light: 1, negligible: 0.1 }, huge: { limit: 4, light: 2, negligible: 1 },
    gargantuan: { limit: 8, light: 4, negligible: 2 },
}
function unitTenths(bulk: number | 'L' | undefined, size: string): number {
    const b = bulkOf(bulk)
    const conv = SIZE_BULK[size]
    if (size === 'tiny') return bulk === 0 ? 1 : Math.round(b * 10)
    if (conv?.negligible !== undefined && b <= conv.negligible) return 0
    if (conv?.light !== undefined && b === conv.light) return 1
    return Math.round(b * 10)
}

/** Aumentos dos dois limites de Volume, pelo nome na AON: Robust do Centaur (Howl of the Wild pg. 29), Hefty Hauler
 *  (Player Core pg. 256), Hardy Traveler (Player Core pg. 65) e Beast of Burden (Howl of the Wild pg. 43). */
export const BULK_LIMIT_BONUS: Record<string, number> = { robust: 2, 'hefty hauler': 2, 'hardy traveler': 1, 'beast of burden': 4 }
const TRAIT = (t: string) => t.toLowerCase().split(' ')[0]

export const VERSATILE_VIAL = 'Versatile Vial'
const VIAL_TRAITS = ['Acid', 'Alchemical', 'Bomb', 'Consumable', 'Infused', 'Splash']
/** O do Toxicologist tem o traço e o dano de veneno (Player Core 2 pg. 62). Nome próprio, porque `gear-core.js` lê os traços por ele. */
export const POISON_VIAL = 'Versatile Vial (Poison)'
/** O quadro do frasco versátil como bomba (Player Core 2, classe Alchemist), na frase das bombas da AON. */
const VIAL_TIERS = [
    { level: 1, name: 'Lesser', text: 'The bomb deals 1d6 acid damage and 1 acid splash damage.' },
    { level: 4, name: 'Moderate', text: 'You gain a +1 item bonus to attack rolls. The bomb deals 2d6 acid damage and 2 acid splash damage.' },
    { level: 12, name: 'Greater', text: 'You gain a +2 item bonus to attack rolls. The bomb deals 3d6 acid damage and 3 acid splash damage.' },
    { level: 18, name: 'Major', text: 'You gain a +3 item bonus to attack rolls. The bomb deals 4d6 acid damage and 4 acid splash damage.' },
]

/**
 * Números de uma bomba alquímica, lidos da frase fixa da versão na AON ("You gain a +1 item bonus to attack rolls. The
 * bomb deals 2d8 fire damage, 2 persistent fire damage, and 2 fire splash damage."; GM Core pg. 244). A entrada sem versão
 * (o item-mãe) e a bomba sem dano (Glue Bomb) devolvem `null`.
 */
export function bombStats(summary: string): { count: number; faces: number; type: string; item: number; persistent?: number; splash?: number } | null {
    const hit = /\bdeals (\d+)d(\d+) ([a-z]+) damage/i.exec(summary)
    if (!hit) return null
    const type = hit[3].toLowerCase()
    const persistent = /(\d+) persistent ([a-z]+) damage/i.exec(summary)
    const splash = /(\d+) ([a-z]+ )?splash damage/i.exec(summary)
    return { count: Number(hit[1]), faces: Number(hit[2]), type, item: Number(/\+(\d+) item bonus to attack/i.exec(summary)?.[1] ?? 0),
        persistent: persistent ? Number(persistent[1]) : undefined, splash: splash ? Number(splash[1]) : undefined }
}
const STRIKING_NAME = ['', 'Striking', 'Greater Striking', 'Major Striking']
const RESILIENT_NAME = ['', 'resilient', 'greater resilient', 'major resilient']

/** Graus de material como o Pathbuilder escreve ("Cold Iron (Standard-Grade)"). */
export const GRADE_LABEL: Record<'low' | 'standard' | 'high', string> = { low: 'Low-Grade', standard: 'Standard-Grade', high: 'High-Grade' }
export const REINFORCING_NAME = ['', 'Minor', 'Lesser', 'Moderate', 'Greater', 'Major', 'Supreme']

/** Dano no acerto das runas de propriedade (GM Core pg. 236–239); a versão maior não muda esse dano. */
const RUNE_HIT: Record<string, string> = {
    flaming: '1d6 Fire', frost: '1d6 Cold', shock: '1d6 Electricity', thundering: '1d6 Sonic', corrosive: '1d6 Acid',
    astral: '1d6 Spirit', impactful: '1d6 Force', decaying: '1d4 Void', holy: '1d4 Spirit', unholy: '1d4 Spirit', brilliant: '1d4 Fire',
}
export const runeBase = (name: string) => name.toLowerCase().replace(/\((greater|major|true)\)|\b(greater|major|true)\b/g, '').replace(/\s+/g, ' ').trim()

/** Nome da runa fundamental no catálogo da AON, por degrau (o índice 0 é "sem runa"). */
const FUNDAMENTAL_NAMES: Record<FundamentalKind, string[]> = {
    potency: ['', 'Weapon Potency (+1)', 'Weapon Potency (+2)', 'Weapon Potency (+3)'],
    striking: ['', 'Striking', 'Striking (Greater)', 'Striking (Major)'],
    armorPotency: ['', 'Armor Potency (+1)', 'Armor Potency (+2)', 'Armor Potency (+3)'],
    resilient: ['', 'Resilient', 'Resilient (Greater)', 'Resilient (Major)'],
    reinforcing: ['', 'Reinforcing Rune (Minor)', 'Reinforcing Rune (Lesser)', 'Reinforcing Rune (Moderate)', 'Reinforcing Rune (Greater)',
        'Reinforcing Rune (Major)', 'Reinforcing Rune (Supreme)'],
}
export const FUNDAMENTAL_TIERS = (kind: FundamentalKind) => FUNDAMENTAL_NAMES[kind].length - 1

/** A entrada da runa fundamental no degrau: a variante com preço ("Striking" também é o grupo, sem preço). */
export function fundamentalRune(rules: Pick<RulesIndex, 'named'>, kind: FundamentalKind, tier: number): RuleEntry | undefined {
    const name = FUNDAMENTAL_NAMES[kind][tier]
    if (!name) return undefined
    const all = rules.named(name).filter((e) => /^runes?$/i.test(e.item?.category ?? ''))
    return all.find((e) => e.item?.price && e.remaster) ?? all.find((e) => e.item?.price) ?? all[0]
}

/** As runas gravadas no item: arma (potência, striking), armadura (potência, resiliente), escudo (reforço) e propriedade. */
export function itemRunes(inv: InventoryEntry, base: RuleEntry | null, rules: RulesIndex): RuneLine[] {
    const r = inv.runes
    if (!r || !base?.item) return []
    const out: RuneLine[] = []
    const fundamental = (kind: FundamentalKind, tier: number | undefined) => {
        if (!tier) return
        const e = fundamentalRune(rules, kind, tier)
        out.push({ kind, tier, id: e?.id, name: e?.name ?? FUNDAMENTAL_NAMES[kind][tier] ?? '', level: e?.level, price: e?.item?.price?.gp ?? 0, known: !!e?.item?.price })
    }
    if (base.item.weapon) { fundamental('potency', r.potency); fundamental('striking', r.striking) }
    else if (base.item.armor) { fundamental('armorPotency', r.potency); fundamental('resilient', r.resilient) }
    else if (base.item.shield) fundamental('reinforcing', r.reinforcing)
    if (base.item.weapon || base.item.armor) {
        for (const id of r.property ?? []) {
            // A runa "Shock" é também o grupo sem preço: vale a variante com preço de mesmo nome.
            const got = rules.get(id)
            const e = got && !got.item?.price ? rules.named(got.name).find((x) => x.item?.price && /^runes?$/i.test(x.item?.category ?? '')) ?? got : got
            out.push({ kind: 'property', tier: 0, id, name: e?.name ?? id, level: e?.level, price: e?.item?.price?.gp ?? 0, known: !!e?.item?.price })
        }
    }
    return out
}

/**
 * Runas que já vêm no item comprado pronto e estão no nome dele: "Handwraps of Mighty Blows (+2 greater striking)" (GM
 * Core pg. 290). As gravadas à mão valem quando são maiores.
 */
function builtInRunes(entry: RuleEntry | null): { potency: number; striking: number } {
    const m = /\(\+([1-3])(?: (greater |major )?(striking))?\)$/i.exec(entry?.name ?? '')
    return { potency: Number(m?.[1] ?? 0), striking: !m?.[3] ? 0 : /major/i.test(m[2] ?? '') ? 3 : /greater/i.test(m[2] ?? '') ? 2 : 1 }
}

/** Grupo escolhido nas características de grupo de arma (Player Core pg. 136). */
export const GROUP_FEATURES: { name: RegExp; ranks: { simple: Rank; martial: Rank; unarmed: Rank; advanced: Rank } }[] = [
    { name: /^fighter weapon mastery$/i, ranks: { simple: 3, martial: 3, unarmed: 3, advanced: 2 } },
    { name: /^weapon legend$/i, ranks: { simple: 4, martial: 4, unarmed: 4, advanced: 3 } },
]

/** Item caseiro com números (arma ou armadura importada do Pathbuilder): uma entrada sintética para o motor. */
function customBase(inv: InventoryEntry): RuleEntry | null {
    const c = inv.custom
    if (!c?.weapon && !c?.armor) return null
    return {
        id: inv.item, name: c.weapon?.name ?? inv.customName ?? inv.item, type: c.weapon ? 'weapon' : 'armor', source: { id: 'custom' }, aon: { id: inv.item }, remaster: true,
        item: c.weapon
            ? { category: 'Weapons', weapon: { die: c.weapon.die, damageType: c.weapon.damageType, category: c.weapon.category, range: c.weapon.range, traitsRaw: inv.weapon?.extraTraits } }
            : { category: 'Armor', armor: { ac: c.armor!.ac, dexCap: c.armor!.dexCap, category: c.armor!.category } },
    }
}

const FIST: RuleEntry = { id: 'item:weapon-356', name: 'Fist', type: 'weapon', level: 0, source: { id: 'source:source-216', page: 277 }, remaster: true, aon: { id: 'weapon-356', url: '/Weapons.aspx?ID=356' },
    item: { weapon: { category: 'Unarmed', group: 'Brawling', die: '1d4', damageType: 'Bludgeoning', traitsRaw: ['Agile', 'Finesse', 'Nonlethal', 'Unarmed'] } } }

export function resolveItems(state: BuildState, rules: RulesIndex, warnings: Warning[], innovation?: InnovationGear): ResolvedItem[] {
    return state.inventory.map((inv) => {
        const entry = rules.get(inv.item) ?? suitEntry(inv.item, innovation?.mods.includes('heavy-construction'))
        const baseName = entry?.item?.baseItem ? [entry.item.baseItem].flat()[0] : undefined
        const base = entry && (entry.item?.weapon || entry.item?.armor || entry.item?.shield) ? entry : baseName ? rules.byName(baseName) ?? null
            : !entry && inv.custom ? customBase(inv) : null
        // Item caseiro (F8.12): só o nome; preço, volume e efeitos não entram nos números.
        if (!entry && inv.item.startsWith('custom:') && inv.custom) {
            warnings.push({ code: 'CUSTOM_ITEM', level: 'info', ref: 'equipment', message: tr(`${inv.customName ?? inv.item}: item caseiro — os números vêm dos dados dele; preço, volume e efeitos não entram.`, `${inv.customName ?? inv.item}: homebrew item — numbers come from its stats; price, bulk and effects are not in.`) })
        } else if (!entry && inv.item.startsWith('custom:')) {
            warnings.push({ code: 'CUSTOM_ITEM', level: 'info', ref: 'equipment', message: tr(`${inv.customName ?? inv.item}: item caseiro — preço, volume e efeitos não entram nos números.`, `${inv.customName ?? inv.item}: homebrew item — price, bulk and effects are not in the numbers.`) })
        } else if (!entry) warnings.push({ code: 'ENTRY_NOT_FOUND', level: 'warn', ref: 'equipment', message: tr(`Item fora do catálogo atual: ${inv.customName ?? inv.item}.`, `Item not in the current catalog: ${inv.customName ?? inv.item}.`) })
        if (entry && baseName && entry.item?.subcategory?.startsWith('Specific')) {
            warnings.push({ code: 'SPECIFIC_ITEM', level: 'info', ref: 'equipment', message: tr(`${entry.name}: item específico — confira as runas e efeitos próprios dele.`, `${entry.name}: specific item — check its own runes and effects.`) })
        }
        if (inv.relic && !inv.relic.allowEtching && inv.runes?.property?.length) {
            warnings.push({ code: 'RUNE_SLOTS', level: 'warn', ref: 'equipment', message: tr(`${entry?.name ?? inv.customName}: gravar propriedades em relíquias exige permissão do GM.`, `${entry?.name ?? inv.customName}: etching properties on relics requires GM permission.`) })
        }
        const manualGifts = chosenGifts(inv.relic).filter(({ level, gift }) => level <= state.level &&
            (!gift.rune || !base?.item?.weapon || !RUNE_HIT[runeBase(gift.rune)]))
        if (manualGifts.length) {
            const names = manualGifts.map(({ gift }) => gift.name).join(', ')
            warnings.push({ code: 'UNSUPPORTED_EFFECT', level: 'info', ref: 'equipment', message: tr(`Consulte os efeitos da relíquia: ${names}.`, `Resolve these relic effects from their descriptions: ${names}.`) })
        }
        const runes = itemRunes(inv, base, rules)
        return {
            key: inv.key, entry, base, name: inv.customName ?? entry?.name ?? inv.item, qty: inv.qty,
            bulk: bulkOf(entry?.item?.bulk) * inv.qty, price: (entry?.item?.price?.gp ?? 0) * inv.qty,
            runes, runePrice: runes.reduce((sum, rune) => sum + rune.price, 0) * inv.qty, inv,
            ...(innovation?.key === inv.key && innovation.mods.includes('rune-capacity') ? { extraSlots: 1 } : {}),
        }
    })
}

/** Graus de uma família de itens na AON ("Elixir of Life (Lesser)", "Peachwood Weapon (Standard-Grade)"). */
const GRADES = ['Minor', 'Lesser', 'Moderate', 'Greater', 'Major', 'True', 'Low-Grade', 'Standard-Grade', 'High-Grade']

export function compileEquipment(state: BuildState, rules: RulesIndex, ctx: {
    level: number
    mod: Record<AttributeKey, number>
    investedMax?: number
    attacks: Partial<Record<'simple' | 'martial' | 'advanced' | 'unarmed', Rank>>
    groupRanks: Record<string, Partial<Record<'simple' | 'martial' | 'advanced' | 'unarmed', Rank>>>
    specialization: 0 | 1 | 2
    /** Runic Optimization e Greater (Impossible Magic pg. 43): dano a mais na arma com runa striking. */
    runicOptimization?: 0 | 1 | 2
    /** ABP (GM Core pg. 83): potência de ataque e dados devastadores no lugar das runas. */
    abp?: { attack: number; dice: number } | null
    /** Nomes (minúsculos) das características e subclasses que mudam o golpe: "sneak attack", "thief", "precision". */
    features?: string[]
    /** Proficiência numa arma só (nome minúsculo), por ajuste: vale o maior entre ela e a da categoria. */
    weaponRanks?: Record<string, Rank>
    /** Proficiência que um talento dá pelo traço da arma (Monastic Weaponry, familiaridades de ancestralidade). */
    traitRank?: (base: RuleEntry) => Rank
    /** Frascos versáteis e bombas do Alchemist, da classe ou da dedicação. */
    alchemy?: { splash: { of: (base: number) => number; feet: number }; range?: number; poison: boolean }
    /** Ataques desarmados do instinto Animal do Barbarian. */
    animalAttacks?: AnimalAttack[]
    /** Ataques desarmados de talento e herança. */
    naturalAttacks?: NaturalAttack[]
    /** Armas favorecidas com o dado aumentado pelo Deadly Simplicity (Player Core pg. 113). */
    dieStepWeapons?: string[]
    /** Shield Warfare (Battlecry! pg. 41): "Increase the weapon damage die of any shield bash, shield boss, or shield spikes". */
    shieldStep?: boolean
    /** Armas favorecidas da divindade: o Sneak Attack do Avenger vale nelas. */
    favoredWeapons?: string[]
    /** Tamanho efetivo do personagem (Medium sem ancestralidade). */
    size?: string | null
    /** Aumentos dos limites de Volume já resolvidos (nome da fonte e valor). */
    bulkBonuses?: { label: string; value: number }[]
    /** Armadura ou arma que é a inovação do Inventor, com as modificações e o Offensive Boost. */
    innovation?: InnovationGear
}, warnings: Warning[]): EquipmentResult {
    const { innovation } = ctx
    const items = resolveItems(state, rules, warnings, innovation)
    const str = ctx.mod.str
    const features = new Set(ctx.features ?? [])
    const stepped = new Set((ctx.dieStepWeapons ?? []).map((w) => w.toLowerCase()))

    // Volume e moedas.
    const coins = Math.floor((state.money.pp + state.money.gp + state.money.sp + state.money.cp) / 1000)
    // Em décimos inteiros (L = 1), para somar leves sem erro de ponto flutuante; a fração de Volume não conta (Player Core
    // pg. 269: dez itens leves = 1 Volume, frações arredondadas para baixo).
    const size = (ctx.size ?? 'medium').toLowerCase()
    const tenths = items.reduce((sum, i) => sum + (i.entry?.item ? unitTenths(i.entry.item.bulk, size) * i.qty : Math.round(i.bulk * 10)), 0)
    const total = Math.floor(tenths / 10) + coins
    const light = tenths % 10
    // Tamanho multiplica o limite (Tiny: metade, para baixo); os aumentos somam depois, nos dois limites.
    const factor = SIZE_BULK[size]?.limit ?? 1
    const bonuses = ctx.bulkBonuses ?? []
    const extra = bonuses.reduce((sum, b) => sum + b.value, 0)
    const encumberedAt = Math.floor((5 + str) * factor) + extra
    const max = Math.floor((10 + str) * factor) + extra
    if (total > max) warnings.push({ code: 'OVER_BULK', level: 'warn', ref: 'equipment', message: tr(`Volume ${total} passa do máximo de ${max} (Player Core pg. 269).`, `Bulk ${total} is over the maximum of ${max} (Player Core pg. 269).`) })
    else if (total > encumberedAt) warnings.push({ code: 'ENCUMBERED', level: 'warn', ref: 'equipment', message: tr(`Volume ${total} acima de ${encumberedAt}: sobrecarregado (desajeitado 1, −10 pés).`, `Bulk ${total} over ${encumberedAt}: encumbered (clumsy 1, −10 feet).`) })

    // Página do grupo sem grau (GM Core: "Elixir of Life" sem Minor, Lesser…): não tem preço nem efeito, e a Ficha não sabe
    // quanto cura. O catálogo já a esconde; a que entrou antes pede a troca pelo grau.
    const ungraded = items.filter((i) => i.entry?.item && !i.entry.item.price && !i.inv.customName
        && GRADES.some((g) => rules.named(`${i.entry!.name} (${g})`).some((e) => e.name === `${i.entry!.name} (${g})` && !!e.item?.price)))
    for (const i of ungraded) warnings.push({ code: 'ITEM_NO_GRADE', level: 'warn', ref: 'equipment', message: tr(
        `${i.name} está sem grau: troque pelo grau certo (Minor, Lesser…), que tem preço e efeito.`, `${i.name} has no grade: replace it with the right grade (Minor, Lesser…), which has a price and an effect.`) })

    const invested = items.filter((i) => i.inv.invested).length
    const investedMax = ctx.investedMax ?? 10
    if (invested > investedMax) warnings.push({ code: 'INVESTED_LIMIT', level: 'warn', ref: 'equipment', message: tr(`${invested} itens investidos; o limite é ${investedMax} (GM Core pg. 219).`, `${invested} invested items; the limit is ${investedMax} (GM Core pg. 219).`) })

    const spent = Math.round(items.filter((i) => i.inv.acquired === 'bought').reduce((sum, i) => sum + i.price + i.runePrice, 0) * 100) / 100
    const start = COINS_GP(state.money)
    const remaining = Math.round((start - spent) * 100) / 100
    if (remaining < 0) warnings.push({ code: 'NEGATIVE_MONEY', level: 'warn', ref: 'equipment', message: tr(`Compras passam do dinheiro em ${-remaining} po.`, `Purchases exceed the money by ${-remaining} gp.`) })

    // Armadura vestida (a primeira) e escudo.
    const wornArmor = items.find((i) => i.inv.worn && i.base?.item?.armor)
    let armor: EquipmentResult['armor'] = null
    if (wornArmor) {
        const a = wornArmor.base!.item!.armor!
        const strengthMet = (a.strength ?? 0) <= str
        // Heavy Construction (Guns & Gears Remastered pg. 16): a proficiência é a da armadura média e, com Força +3, a penalidade
        // de Deslocamento some em vez de cair 5 pés.
        const plated = innovation?.kind === 'armor' && innovation.key === wornArmor.key && innovation.mods.includes('heavy-construction') && a.category === 'Heavy'
        const rawSpeed = typeof a.speedPenalty === 'number' ? a.speedPenalty : Number(String(a.speedPenalty ?? '0').replace(/[^-\d]/g, '')) || 0
        armor = {
            item: wornArmor, category: (a.category ?? 'unarmored').toLowerCase(), ac: a.ac ?? 0, dexCap: a.dexCap ?? 99,
            potency: wornArmor.inv.runes?.potency ?? 0, resilient: wornArmor.inv.runes?.resilient ?? 0,
            checkPenalty: strengthMet ? 0 : a.checkPenalty ?? 0,
            speedPenalty: strengthMet ? (plated ? 0 : Math.min(0, rawSpeed + 5)) : rawSpeed, strengthMet, ...(plated ? { rankAs: 'medium' } : {}),
            rawCheckPenalty: a.checkPenalty ?? 0, traits: [...(wornArmor.base?.traits ?? []), ...(wornArmor.entry?.traits ?? [])],
        }
        const slots = Math.min(4, propertyRuneSlots(armor.potency, wornArmor.inv.material?.id, rules) + (wornArmor.extraSlots ?? 0))
        if (relicRuneCapacity(wornArmor.inv.relic, ctx.level, 'armor', slots, wornArmor.inv.runes?.property ?? []).used > slots) {
            warnings.push({ code: 'RUNE_SLOTS', level: 'warn', ref: 'equipment', message: tr(`${wornArmor.name}: mais runas de propriedade que a potência permite.`, `${wornArmor.name}: more property runes than the potency allows.`) })
        }
    }
    // Bands of Force investidas, sem armadura vestida: bônus de item na CA e nas salvaguardas, DES máx. +5 (GM Core pg. 286).
    const bands = armor ? undefined : items.find((i) => i.inv.invested && /^bands of force\b/i.test(i.entry?.name ?? ''))
    if (bands) {
        const tier = /\(major\)/i.test(bands.entry!.name) ? 3 : /\(greater\)/i.test(bands.entry!.name) ? 2 : 1
        armor = { item: bands, category: 'unarmored', ac: 0, dexCap: 5, potency: tier, resilient: tier, checkPenalty: 0, speedPenalty: 0, strengthMet: true, saveLabel: bands.entry!.name }
    }
    if (items.filter((i) => i.inv.worn && i.base?.item?.armor).length > 1) {
        warnings.push({ code: 'TWO_ARMORS', level: 'warn', ref: 'equipment', message: tr('Mais de uma armadura vestida; vale a primeira.', 'More than one armor worn; the first one counts.') })
    }
    const shieldItem = items.find((i) => (i.inv.worn || i.inv.equipped) && i.base?.item?.shield)
    const shield = shieldItem ? { item: shieldItem, ac: shieldItem.base!.item!.shield!.ac ?? 0, hardness: shieldItem.base!.item!.shield!.hardness, hp: shieldItem.base!.item!.shield!.hp } : null

    // Golpes: as armas do inventário e o punho (do catálogo).
    const strikes: Strike[] = []
    const specBonus = (rank: Rank) => (ctx.specialization === 0 || rank < 2 ? 0 : [0, 0, 2, 3, 4][rank] * ctx.specialization)
    const weaponStrike = (key: string, name: string, base: RuleEntry, inv?: InventoryEntry): Strike | null => {
        const owned = innovation?.kind === 'weapon' && !!inv && innovation.key === inv.key ? innovation : undefined
        const w = owned && base.item?.weapon ? tuneWeapon(base, owned.mods).weapon : base.item?.weapon
        if (!w) return null
        const traits = (w.traitsRaw ?? []).map((t) => t)
        const low = traits.map(TRAIT)
        const category = (w.category ?? 'simple').toLowerCase() as 'simple' | 'martial' | 'advanced' | 'unarmed'
        const group = weaponGroup(base.name, w.group)?.toLowerCase()
        // Parte corpo a corpo da arma de combinação: o Gunslinger usa a proficiência da parte à distância.
        const half = rules.get(rangedHalf(features, base.id))
        const halfGroup = half && weaponGroup(half.name, half.item?.weapon?.group)?.toLowerCase()
        // Arma avançada que é a inovação: "you treat this as a martial weapon for the purposes of proficiency" (Guns & Gears Remastered pg. 17).
        const rank = Math.max(ctx.attacks[category] ?? 0, owned && category === 'advanced' ? ctx.attacks.martial ?? 0 : 0, (group ? ctx.groupRanks[group]?.[category] : 0) ?? 0,
            (halfGroup ? ctx.groupRanks[halfGroup]?.[category] : 0) ?? 0,
            ctx.traitRank?.(base) ?? 0, ctx.weaponRanks?.[base.name.toLowerCase()] ?? 0, ctx.weaponRanks?.[name.toLowerCase()] ?? 0) as Rank
        const prof = rank > 0 ? ctx.level + 2 * rank : 0
        // Arma à distância de arremesso (Javelin, Dart, Shuriken: alcance na tabela e "Thrown" sem distância) ataca com DES e
        // soma a FOR no dano (Player Core pg. 275 e 283); a corpo a corpo de arremesso traz a distância no traço ("Thrown 10 ft.").
        const ranged = !!w.range && !traits.some((t) => /^thrown \d/i.test(t))
        const finesse = low.includes('finesse')
        const attr: AttributeKey = inv?.weapon?.attackAttribute ?? (ranged ? 'dex' : finesse && ctx.mod.dex > ctx.mod.str ? 'dex' : 'str')
        const builtIn = builtInRunes(inv ? rules.get(inv.item) ?? null : null)
        const potency = ctx.abp ? ctx.abp.attack : Math.max(inv?.runes?.potency ?? 0, builtIn.potency)
        const striking = ctx.abp ? ctx.abp.dice - 1 : Math.max(inv?.runes?.striking ?? 0, builtIn.striking)
        // Thief (Player Core pg. 167): corpo a corpo com acuidade, DES no dano no lugar da FOR.
        const thiefDex = !ranged && finesse && features.has('thief') && ctx.mod.dex > str
        const strDamage = ranged && !low.includes('thrown') ? (low.includes('propulsive') ? (str > 0 ? Math.floor(str / 2) : str) : 0) : thiefDex ? ctx.mod.dex : str
        const spec = specBonus(rank)
        // "Weapons bearing a striking rune": ataque desarmado não é arma (Player Core pg. 275), e a ABP não tem a runa.
        const optimized = category === 'unarmed' || ctx.abp ? 0 : optimizationDamage(ctx.runicOptimization ?? 0, striking)
        const attackParts = [{ label: tr('Proficiência', 'Proficiency'), value: prof }, { label: ATTR_LABEL[attr], value: ctx.mod[attr] }, ...(potency ? [{ label: tr('Potência', 'Potency'), value: potency }] : [])]
        const damageParts = [...(strDamage ? [{ label: thiefDex ? tr('DES (Thief)', 'DEX (Thief)') : tr('FOR', 'STR'), value: strDamage }] : []), ...(spec ? [{ label: tr('Especialização', 'Specialization'), value: spec }] : []),
            ...(optimized ? [{ label: 'Runic Optimization', value: optimized }] : [])]
        let attack = attackParts.reduce((s, p) => s + p.value, 0)
        let damageBonus = damageParts.reduce((s, p) => s + p.value, 0)
        const o = inv?.weapon?.overrides
        if (o?.attack !== undefined || o?.damage !== undefined) {
            warnings.push({ code: 'WEAPON_OVERRIDE', level: 'info', ref: 'equipment', message: tr(`${name}: valor definido à mão.`, `${name}: value set by hand.`) })
            if (o.attack !== undefined) attack = o.attack
            if (o.damage !== undefined) damageBonus = o.damage
        }
        const etched = (inv?.runes?.property ?? []).map((id) => rules.get(id)?.name ?? id)
        const slots = Math.min(4, propertyRuneSlots(inv?.relic ? inv.runes?.potency ?? 0 : potency, inv?.material?.id, rules) + (owned?.mods.includes('rune-capacity') ? 1 : 0))
        const capacity = relicRuneCapacity(inv?.relic, ctx.level, 'weapon', slots, etched)
        const runes = capacity.activeGifts.length ? [...new Set([...capacity.activeEtched, ...capacity.activeGifts.map((g) => g.rune!)])] : capacity.activeEtched
        if (capacity.used > slots) warnings.push({ code: 'RUNE_SLOTS', level: 'warn', ref: 'equipment', message: tr(`${name}: mais runas de propriedade que a potência permite (GM Core pp. 224–225).`, `${name}: more property runes than the potency allows (GM Core pp. 224–225).`) })
        // Dano extra no acerto: runas com dano fixo, Precision e Sneak Attack (o que a Ficha soma pelo `extraDamage`).
        const extraDamage: string[] = []
        const noHit = runes.filter((r) => !RUNE_HIT[runeBase(r)])
        for (const r of runes) { const hit = RUNE_HIT[runeBase(r)]; if (hit && !extraDamage.includes(hit)) extraDamage.push(hit) }
        if (noHit.length) warnings.push({ code: 'UNSUPPORTED_EFFECT', level: 'info', ref: 'equipment', message: tr(`Efeito não calculado: runas de ${name} sem dano fixo no acerto (${noHit.join(', ')}).`, `Effect not calculated: ${name}'s runes without flat hit damage (${noHit.join(', ')}).`) })
        // Os dois valem também para o ataque desarmado (o punho é ágil e de acuidade).
        if (features.has('precision')) extraDamage.push(`${ctx.level >= 19 ? 3 : ctx.level >= 11 ? 2 : 1}d8 precision`)
        // Powerful Fist (Player Core 2 pg. 114): o punho passa de d4 para d6, também o das Handwraps, cuja base é ele.
        const own = base.name === 'Fist' && features.has('powerful fist') ? 'd6' : (w.die ?? 'd4').replace(/^1/, '')
        const die = stepped.has(base.name.toLowerCase()) || humbleStrike(features, category) ? simplicityDie(own, category)
            : ctx.shieldStep && /^shield (bash|boss|spikes)$/i.test(base.name) ? nextDie(own) : own
        const spirit = spiritStriking(features, rank)
        if (spirit) extraDamage.push(spirit)
        const sneak = sneakAttackDice(features, ctx.level, { ranged, finesse, agile: low.includes('agile'), category, die,
            favored: (ctx.favoredWeapons ?? []).some((f) => f.toLowerCase() === base.name.toLowerCase()) })
        if (sneak) extraDamage.push(sneak)
        const precise = preciseStrikeDamage(features, ctx.level, { ranged, finesse, agile: low.includes('agile'), thrown: low.includes('thrown') })
        if (precise) extraDamage.push(precise)
        const slinger = slingersPrecision(features, group, low)
        if (slinger) extraDamage.push(slinger)
        // Offensive Boost (Guns & Gears Remastered pg. 15): na arma da inovação; na armadura, nos golpes desarmados corpo a corpo e numa arma.
        const boosted = innovation?.kind === 'armor' ? (category === 'unarmed' ? !ranged : !!inv && !ranged && innovation.boostWeapon === inv.key) : !!owned
        if (boosted) extraDamage.push(...innovation!.boost)
        for (const extra of inv?.weapon?.extraDamage ?? []) if (!extraDamage.includes(extra)) extraDamage.push(extra)
        const matEntry = inv?.material ? rules.get(inv.material.id) : undefined
        const material = matEntry ? (inv?.material?.grade ? `${matEntry.name} (${GRADE_LABEL[inv.material.grade]})` : matEntry.name) : undefined
        const display = [potency ? `+${potency}` : '', STRIKING_NAME[striking] ?? '', ...runes, material ?? '', name].filter(Boolean).join(' ')
        return {
            key, name, display, category, group: weaponGroup(base.name, w.group), die, dice: 1 + striking,
            damageType: w.damageType ?? '', attack, damageBonus, traits, attackParts, damageParts, range: w.range,
            potency, striking, runes, material, extraDamage,
        }
    }
    // Bombas alquímicas (Player Core pg. 280): o golpe da arma Alchemical Bomb (marcial, grupo Bomb, 20 pés, sem Thrown:
    // DES no ataque e nada de FOR no dano), com o dano e o bônus de item da versão.
    const plainBomb = rules.byName('Alchemical Bomb', 'weapon')
    const bombWeapon = plainBomb?.item?.weapon && ctx.alchemy?.range
        ? { ...plainBomb, item: { ...plainBomb.item, weapon: { ...plainBomb.item.weapon, range: ctx.alchemy.range } } } : plainBomb
    const splashOf = (name: string, base: number) => {
        const total = ctx.alchemy?.splash.of(base) ?? base
        return `${name}: ${total}${total === base ? '' : ` (base ${base})`}`
    }
    const splashes: string[] = []
    for (const item of items) {
        if (!item.base?.item?.weapon) {
            if (!item.entry?.traits?.some((t) => /^bomb$/i.test(t)) || !bombWeapon?.item?.weapon) continue
            const bomb = bombStats(item.entry.summary ?? '')
            if (!bomb) continue
            const base: RuleEntry = { ...bombWeapon, item: { ...bombWeapon.item, weapon: { ...bombWeapon.item.weapon,
                die: `d${bomb.faces}`, damageType: bomb.type.replace(/\b\w/, (c) => c.toUpperCase()), traitsRaw: item.entry.traits ?? [] } } }
            const strike = weaponStrike(item.key, item.name, base, item.inv)
            if (!strike) continue
            // Bônus de item da bomba: não soma com a potência (ABP ou runa), vale o maior.
            if (bomb.item > strike.potency) {
                strike.attack += bomb.item - strike.potency
                strike.attackParts = [...strike.attackParts.filter((p) => p.label !== tr('Potência', 'Potency')), { label: tr('Item', 'Item'), value: bomb.item }]
            }
            strike.dice = bomb.count
            strike.striking = bomb.count - 1
            // O bônus de item vai como potência: a Ficha deduz a graduação de ataque − nível − atributo − potência.
            strike.potency = Math.max(bomb.item, strike.potency)
            strike.display = item.inv.customName ?? item.name
            if (bomb.persistent) strike.extraDamage = [`${bomb.persistent} persistent ${bomb.type}`, ...strike.extraDamage]
            if (bomb.splash) splashes.push(splashOf(item.name, bomb.splash))
            strikes.push(strike)
            continue
        }
        const strike = weaponStrike(item.key, item.name, item.base, item.inv)
        if (strike) strikes.push(strike)
    }
    // Versatile Vials (Player Core 2 pg. 56, na característica Alchemy): o frasco é lançado como bomba de ácido, no grau
    // mais alto que o Alchemist sabe criar (menor 1º, moderado 4º, maior 12º, superior 18º). A dedicação também dá frascos (pg. 175).
    if (ctx.alchemy && bombWeapon?.item?.weapon) {
        const vialName = ctx.alchemy.poison ? POISON_VIAL : VERSATILE_VIAL
        const tier = VIAL_TIERS.filter((t) => ctx.level >= t.level).at(-1)!
        const bomb = bombStats(tier.text)!
        const base: RuleEntry = { ...bombWeapon, item: { ...bombWeapon.item, weapon: { ...bombWeapon.item.weapon, die: `d${bomb.faces}`, damageType: ctx.alchemy.poison ? 'Poison' : 'Acid',
            traitsRaw: ctx.alchemy.poison ? VIAL_TRAITS.map((t) => (t === 'Acid' ? 'Poison' : t)) : VIAL_TRAITS } } }
        const strike = weaponStrike('versatile-vial', vialName, base)
        if (strike) {
            if (bomb.item > strike.potency) {
                strike.attack += bomb.item - strike.potency
                strike.attackParts = [...strike.attackParts.filter((p) => p.label !== tr('Potência', 'Potency')), { label: tr('Item', 'Item'), value: bomb.item }]
            }
            strike.dice = bomb.count
            strike.striking = bomb.count - 1
            strike.potency = Math.max(bomb.item, strike.potency)
            strike.display = `${VERSATILE_VIAL} (${tier.name})`
            splashes.push(splashOf(vialName, bomb.splash!))
            strikes.push(strike)
        }
    }
    if (splashes.length) warnings.push({ code: 'UNSUPPORTED_EFFECT', level: 'info', ref: 'equipment', message: tr(
        `Respingo das bombas, que a Ficha não soma (acerta o alvo e quem está a ${String((ctx.alchemy?.splash.feet ?? 5) * 0.3).replace('.', ',')} m, também no erro por pouco): ${splashes.join('; ')}.`,
        `Bomb splash, which the Sheet does not add (hits the target and anyone within ${ctx.alchemy?.splash.feet ?? 5} feet, also on a near miss): ${splashes.join('; ')}.`) })
    // Ataques desarmados que não são item: os do instinto Animal (Player Core 2 pg. 74), só em Fúria, e os de talento e herança. As
    // runas são as das Handwraps of Mighty Blows investidas (GM Core pg. 290). A entrada só carrega os números do golpe.
    const wraps = items.find((i) => i.inv.invested && /handwraps of mighty blows/i.test(i.entry?.name ?? ''))
    const wrapRunes = wraps && { ...wraps.inv, weapon: undefined, material: undefined, relic: undefined }
    const unarmedStrike = (key: string, name: string, source: Pick<RuleEntry, 'source' | 'remaster'>, weapon: NonNullable<NonNullable<RuleEntry['item']>['weapon']>) =>
        weaponStrike(key, name, { id: key, name, type: 'weapon', source: source.source, remaster: source.remaster, aon: { id: '', url: '' }, item: { weapon: { category: 'unarmed', ...weapon } } }, wrapRunes)
    for (const a of ctx.animalAttacks ?? []) {
        const strike = unarmedStrike(`animal:${a.name}`, a.name, { source: { id: 'source:source-227', page: 74 }, remaster: true }, { group: 'Brawling', die: a.die, damageType: a.damageType, traitsRaw: a.traits })
        if (strike) strikes.push({ ...strike, display: `${strike.display} · ${tr('em Fúria', 'while raging')}` })
    }
    const owned = new Set(state.inventory.map((i) => (i.customName ?? rules.get(i.item)?.name ?? '').toLowerCase()))
    for (const a of ctx.naturalAttacks ?? []) {
        // Quem já tinha anotado o golpe à mão no inventário fica com o dele.
        if (owned.has(a.name.toLowerCase()) || owned.has(a.name.replace(/ \(.+\)$/, '').toLowerCase())) continue
        const strike = unarmedStrike(`natural:${a.name}`, a.name, a.source, { group: a.group || undefined, die: a.die, damageType: a.damageType, traitsRaw: a.traits, ...(a.range ? { range: a.range } : {}) })
        if (strike) strikes.push(strike)
    }
    // Sem arma no inventário o catálogo de armas nem é lido: o punho sai da tabela (Player Core pg. 277).
    const fist = rules.byName('Fist', 'weapon') ?? rules.byName('Fist') ?? FIST
    if (fist.item?.weapon) {
        const strike = weaponStrike('fist', fist.name, fist)
        if (strike) strikes.unshift(strike)
    }

    return { items, bulk: { total, light, encumberedAt, max, coins, size, bonuses }, invested, investedMax, money: { start, spent, remaining }, armor, shield, strikes }
}

/** Partes da CA com a armadura (ou sem ela), para o resumo. */
export function armorClass(eq: EquipmentResult, ctx: { dex: number; level: number; defenses: Partial<Record<string, Rank>>; label: (r: Rank) => string; unarmoredPotency?: number }): Stat {
    const cat = eq.armor?.category ?? 'unarmored'
    const rank = Math.max(ctx.defenses[cat] ?? 0, eq.armor?.rankAs ? ctx.defenses[eq.armor.rankAs] ?? 0 : 0) as Rank
    const prof = rank > 0 ? ctx.level + 2 * rank : 0
    const dex = eq.armor ? Math.min(ctx.dex, eq.armor.dexCap) : ctx.dex
    const parts = [{ label: tr('Base', 'Base'), value: 10 }, { label: tr('DES', 'DEX'), value: dex }, { label: ctx.label(rank), value: prof }]
    if (eq.armor && eq.armor.ac + eq.armor.potency) parts.push({ label: tr('Item', 'Item'), value: eq.armor.ac + eq.armor.potency })
    if (!eq.armor && ctx.unarmoredPotency) parts.push({ label: tr('Item', 'Item'), value: ctx.unarmoredPotency })
    return { total: parts.reduce((s, p) => s + p.value, 0), parts }
}

export const resilientName = (n: number) => RESILIENT_NAME[n] ?? ''
export const strikingName = (n: number) => STRIKING_NAME[n] ?? ''
