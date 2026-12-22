/**
 * A inovação do Inventor nos números (Guns & Gears Remastered pp. 16–20): o traje como armadura vestida, a arma do
 * inventário que é a inovação, o que as modificações mudam neles e o Offensive Boost. O constructo fica em `construct.ts`.
 */
import { tr } from '../../../i18n'
import type { RuleEntry } from '../rules/types'
import type { BuildState, InventoryEntry } from '../types'
import { grantInventoryKey } from './itemPredicate'
import type { RulesIndex } from './types'

export const SUIT_KEY = 'class-choice:feature-innovation-suit'
export const INNOVATION_WEAPON_KEY = 'class-choice:feature-innovation-weapon'
export const BOOST_WEAPON_KEY = 'class-choice:feature-boost-weapon'
export const MANIFOLD = 'feat:feat-3066'

/* ---------- Traje (Table 2–2, pg. 16) ---------- */

type ArmorStats = NonNullable<NonNullable<RuleEntry['item']>['armor']>
const SUIT_ARMOR: Record<string, { name: string; bulk: number; armor: ArmorStats }> = {
    power: { name: 'Power Suit', bulk: 2, armor: { ac: 5, dexCap: 1, checkPenalty: -2, speedPenalty: -5, strength: 3, category: 'Medium', group: 'Composite' } },
    subterfuge: { name: 'Subterfuge Suit', bulk: 1, armor: { ac: 2, dexCap: 4, checkPenalty: -1, speedPenalty: 0, strength: 0, category: 'Medium', group: 'Composite' } },
}
const SUIT_ITEM = /^custom:(power|subterfuge)-suit$/
export const SUIT_ROW = grantInventoryKey(SUIT_KEY)

/** A entrada do traje, que a AON só publica dentro da inovação. Heavy Construction (pg. 16) troca os números do Power Suit. */
export function suitEntry(item: string, heavy = false): RuleEntry | null {
    const kind = SUIT_ITEM.exec(item)?.[1]
    if (!kind) return null
    const base = SUIT_ARMOR[kind]
    const plated = heavy && kind === 'power'
    return {
        id: item, name: base.name, type: 'armor', level: 0, rarity: 'common', source: { id: 'source:source-98', page: 16 },
        aon: { id: 'innovation-1', url: '/Innovations.aspx?ID=1' }, remaster: true, ...(plated ? { traits: ['Bulwark', 'Entrench Melee', 'Entrench Ranged'] } : {}),
        item: { category: 'Armor', subcategory: 'Base Armor', bulk: plated ? 3 : base.bulk,
            armor: plated ? { ...base.armor, speedPenalty: -10, category: 'Heavy', group: 'Plate' } : base.armor },
    }
}

/** Grava a escolha de característica; a do traje leva junto a linha do inventário, ganha e vestida, onde ele recebe as runas. */
export function pickFeature(state: BuildState, key: string, value: string | null): BuildState {
    const choices = { ...state.choices }
    if (value === null) delete choices[key]
    else choices[key] = { value }
    if (key !== SUIT_KEY) return { ...state, choices }
    const old = state.inventory.find((i) => i.key === SUIT_ROW)
    const rest = state.inventory.filter((i) => i !== old)
    if (!value) return { ...state, choices, inventory: rest }
    const { name, armor } = SUIT_ARMOR[value]
    const row: InventoryEntry = { ...(old ?? { key: SUIT_ROW, qty: 1, acquired: 'given' as const, worn: true }), item: `custom:${value}-suit`, customName: name,
        custom: { armor: { category: 'medium', ac: armor.ac!, dexCap: armor.dexCap } } }
    // Na frente: com outra armadura também vestida, vale a primeira.
    return { ...state, choices, inventory: [row, ...rest] }
}

/* ---------- Arma ---------- */

type WeaponStats = NonNullable<NonNullable<RuleEntry['item']>['weapon']>
const low = (w: WeaponStats) => (w.traitsRaw ?? []).map((t) => t.toLowerCase().replace(/\s+/g, ' '))
const isRanged = (w: WeaponStats) => !!w.range && !low(w).some((t) => /^thrown \d/.test(t))

/** Armas do inventário que podem ser a inovação: "a level 0 … simple or martial weapon", ou avançada (pg. 17). */
export function innovationWeapons(inventory: InventoryEntry[], rules: RulesIndex, meleeOnly = false) {
    return inventory.flatMap((inv) => {
        const entry = rules.get(inv.item)
        const w = entry?.item?.weapon
        if (!entry || !w || !['simple', 'martial', 'advanced'].includes((w.category ?? '').toLowerCase())) return []
        if (meleeOnly ? isRanged(w) : (entry.level ?? 0) > 0) return []
        return [{ key: inv.key, name: inv.customName ?? entry.name, entry }]
    })
}

/** Restrição de cada modificação ("Melee Only", "One-handed Melee Weapon Only…", "Power Suit Only"). */
export type Restriction = 'power' | 'subterfuge' | 'ranged' | 'melee' | 'simple' | 'onehand' | 'light-onehand' | 'thrown'

export interface InnovationHost { suit?: string; weapon?: RuleEntry }

/** A opção cabe na inovação? Sem o traje ou a arma escolhidos, todas aparecem com a restrição no nome. */
export function modificationFits(value: string, only: Restriction | undefined, host: InnovationHost, owned: ReadonlySet<string>): boolean {
    const needs = MODIFICATION_NEEDS[value]
    if (needs && !needs.some((n) => owned.has(n))) return false
    if (only === 'power' || only === 'subterfuge') return !host.suit || host.suit === only
    const w = host.weapon?.item?.weapon
    if (!w) return true
    // "…of a level 0 advanced weapon of your choice; … but you do not gain an initial weapon modification": é o Advanced Design.
    const advanced = /^advanced$/i.test(w.category ?? '')
    if (value === 'advanced-design') return advanced
    if (advanced && WEAPON_INITIAL.has(value)) return false
    const traits = low(w)
    const has = (re: RegExp) => traits.some((t) => re.test(t))
    const oneHand = /^1\+?$/.test(String(host.weapon?.item?.hands ?? ''))
    switch (only) {
        case 'ranged': return isRanged(w)
        case 'melee': return !isRanged(w)
        case 'simple': return /^simple$/i.test(w.category ?? '')
        case 'thrown': return has(/^thrown/)
        case 'light-onehand': return oneHand && !isRanged(w) && !has(/^(agile|attached|free-hand)/)
        case 'onehand': return oneHand && !has(/^(two-hand|fatal aim)/) && !owned.has('dynamic-weighting')
        default: return true
    }
}
const WEAPON_INITIAL = new Set(['blunt-shot', 'complex-simplicity', 'dynamic-weighting', 'entangling-form', 'hampering-spikes', 'hefty-composition', 'modular-head',
    'pacification-tools', 'razor-prongs', 'segmented-frame'])

/** "You must have the … modification to select this modification" (pp. 16–17). */
const MODIFICATION_NEEDS: Record<string, string[]> = {
    'hyper-boosters': ['speed-boosters'],
    'energy-barrier': ['harmonic-oscillator', 'metallic-reactance', 'phlogistonic-regulator'],
    'incredible-resistance': ['dense-plating', 'layered-mesh', 'tensile-absorption'],
    'physical-protections': ['dense-plating', 'layered-mesh', 'tensile-absorption'],
}

/** Traços que cada modificação de arma soma (pp. 17–20). */
const WEAPON_TRAITS: Record<string, string[]> = {
    'blunt-shot': ['Concussive', 'Ranged Trip'], 'entangling-form': ['Disarm', 'Grapple', 'Trip'], 'hampering-spikes': ['Hampering', 'Trip', 'Versatile P'],
    'hefty-composition': ['Shove', 'Razing', 'Versatile B'], 'modular-head': ['Modular B, P, or S'], 'pacification-tools': ['Disarm', 'Hampering', 'Nonlethal'],
    'razor-prongs': ['Tearing', 'Trip', 'Versatile S'], 'segmented-frame': ['Modular B, P, or S'], 'dynamic-weighting': ['Versatile B'],
    'advanced-rangefinder': ['Backstabber'], 'aerodynamic-construction': ['Sweep', 'Versatile S'], 'inconspicuous-appearance': ['Backstabber', 'Versatile P'],
    'integrated-gauntlet': ['Free-Hand'], 'rope-shot': ['Climbing', 'Ranged Trip'], 'tangle-line': ['Parry', 'Ranged Trip', 'Tethered'],
    'attack-refiner': ['Backswing', 'Forceful'], 'extensible-weapon': ['Reach'], 'momentum-enhancer': ['Agile'],
}
const step = (die: string, by = 1) => `d${Math.min(12, Number(die.replace(/^\d*d/i, '')) + 2 * by)}`

/** A arma com as modificações: dado, traços e alcance. `clash`: Versatile de um tipo que ela já causa, que se troca por outro. */
export function tuneWeapon(entry: RuleEntry, mods: readonly string[]): { weapon: WeaponStats; clash: string[] } {
    const w = entry.item!.weapon!
    let traits = [...(w.traitsRaw ?? [])]
    const clash: string[] = []
    const add = (t: string) => {
        const same = traits.some((x) => x.toLowerCase() === t.toLowerCase()) || t === `Versatile ${(w.damageType ?? '').charAt(0).toUpperCase()}`
        if (!same) traits.push(t)
        else if (/^versatile/i.test(t)) clash.push(t)
    }
    const thrown = low(w).some((t) => t.startsWith('thrown'))
    for (const m of mods) {
        for (const t of WEAPON_TRAITS[m] ?? []) add(t)
        if (m === 'dynamic-weighting') add(`Two-Hand ${step(w.die ?? 'd4')}`)
        if (thrown && (m === 'dynamic-weighting' || m === 'rope-shot')) add('Tethered')
        if (m === 'inconspicuous-appearance' && entry.item?.bulk === 'L') add('Concealable')
        if (m === 'deadly-strike') {
            const deadly = traits.find((t) => /^deadly/i.test(t))
            if (deadly) traits = traits.map((t) => (t === deadly ? `Deadly ${step(/d\d+/i.exec(t)?.[0] ?? 'd4', 2)}` : t))
            else add('Deadly d8')
        }
    }
    let range = w.range
    if (range && mods.includes('advanced-rangefinder')) range += 20
    if (mods.includes('omnirange-stabilizers')) {
        if (traits.some((t) => /^volley/i.test(t))) traits = traits.filter((t) => !/^volley/i.test(t))
        else if (range) range += Math.max(50, w.range ?? 0)
    }
    // "you can't increase your die by more than one size": Complex Simplicity e Enhanced Damage não somam.
    const bigger = mods.includes('complex-simplicity') || mods.includes('enhanced-damage')
    return { weapon: { ...w, range, traitsRaw: traits, die: bigger ? step(w.die ?? 'd4') : w.die }, clash }
}

/* ---------- O que vale agora ---------- */

export interface InnovationGear {
    kind: 'armor' | 'weapon' | 'mortar'
    mods: string[]
    /** Linha do inventário que é a inovação. */
    key?: string
    /** Offensive Boost: o dano, já no formato do golpe, e onde ele vale. */
    boost: string[]
    boostWeapon?: string
}

/** Offensive Boost (pg. 15) → tipo de dano, como os golpes o escrevem. */
export const BOOST_DAMAGE: Record<string, string> = { chill: 'Cold', ignition: 'Fire', jolt: 'Electricity', momentum: 'Bludgeoning', saws: 'Slashing', spike: 'Piercing', vitriol: 'Acid' }

/** A modificação do Manifold Modifications, em qualquer vaga. */
export function manifoldPick(choices: BuildState['choices']): string | undefined {
    for (const [key, c] of Object.entries(choices)) {
        const parent = /^(.+)\/choice:modification$/.exec(key)?.[1]
        const feat = parent ? choices[parent] : undefined
        if (feat && 'id' in feat && feat.id === MANIFOLD && 'value' in c) return c.value.split('Item.').pop()!.toLowerCase().replace(/[^a-z0-9]+/g, '-')
    }
    return undefined
}

/** Resistências do traje vestido, a maior de cada tipo (pp. 16–17). O +2 em Overdrive fica no texto. */
export function suitResistances(mods: readonly string[], level: number, body: { voidHealing: boolean; sanctification?: string | null }): string[] {
    const half = Math.floor(level / 2)
    const has = (m: string) => mods.includes(m)
    const best = new Map<string, number>()
    const put = (types: string[], value: number) => { for (const t of types) if (value > (best.get(t) ?? 0)) best.set(t, value) }
    const initial: Record<string, [string[], number]> = {
        'harmonic-oscillator': [['force', 'sonic'], 3], 'metallic-reactance': [['acid', 'electricity'], 3], 'phlogistonic-regulator': [['cold', 'fire'], 0],
        'otherworldly-protection': [[body.voidHealing ? 'vitality' : 'void', 'spirit', ...(body.sanctification ? [body.sanctification === 'holy' ? 'unholy' : 'holy'] : [])], 3],
    }
    // Enhanced Resistance: "adds your full level, instead of half", numa modificação inicial só.
    let enhanced = has('enhanced-resistance')
    for (const m of mods) {
        if (!initial[m]) continue
        put(initial[m][0], initial[m][1] + (enhanced ? level : half))
        enhanced = false
    }
    let incredible = has('incredible-resistance')
    for (const [m, type] of [['dense-plating', 'slashing'], ['layered-mesh', 'piercing'], ['tensile-absorption', 'bludgeoning']]) {
        if (!has(m)) continue
        put([type], incredible ? level : half)
        incredible = false
    }
    if (has('energy-barrier')) put(['acid', 'cold', 'electricity', 'fire', 'force', 'sonic', 'vitality', 'void'], 2 + half)
    if (has('physical-protections')) put(['physical', 'bleed'], half)
    if (has('perfect-fortification')) put(['precision'], 2 + half)
    return [...best].map(([type, value]) => `${type} ${value}`)
}

/** Speed Boosters e Hyper Boosters (pg. 16): bônus de status, fora do Overdrive. */
export const suitSpeed = (mods: readonly string[]) => (mods.includes('hyper-boosters') ? 10 : mods.includes('speed-boosters') ? 5 : 0)

/** O que a modificação da arma muda e a Ficha não tem de onde ler. */
export function weaponNote(name: string, entry: RuleEntry, mods: readonly string[]): string {
    const { weapon, clash } = tuneWeapon(entry, mods)
    const before = new Set((entry.item?.weapon?.traitsRaw ?? []).map((t) => t.toLowerCase()))
    const added = (weapon.traitsRaw ?? []).filter((t) => !before.has(t.toLowerCase()))
    return [
        added.length ? tr(`${name}: a inovação ganha ${added.join(', ')} (Guns & Gears Remastered pp. 17–20). A Ficha lê os traços da arma base; anote estes.`,
            `${name}: the innovation gains ${added.join(', ')} (Guns & Gears Remastered pp. 17–20). The Sheet reads the base weapon's traits; note these.`) : '',
        mods.includes('complex-simplicity') ? tr('Complex Simplicity dá ainda dois traços à escolha: versatile B, P ou S, ou razing.', 'Complex Simplicity also grants two traits of your choice: versatile B, P or S, or razing.') : '',
        clash.length ? tr(`A arma já causa esse dano (${clash.join(', ')}): escolha outro tipo para o Versatile.`, `The weapon already deals that damage (${clash.join(', ')}): choose another type for Versatile.`) : '',
    ].filter(Boolean).join(' ')
}

/** Fórmulas de gadget do Gadget Specialist (pg. 26): três, e mais três com Crafting mestre e lendário. */
export const gadgetFormulas = (has: ReadonlySet<string>, crafting: number) => (has.has('gadget specialist') ? 3 * Math.max(1, crafting - 1) : 0)
/** Gadgets temporários por dia: 2, 3 ou 4; Ubiquitous Gadgets soma 2 cada (pg. 28). */
export const gadgetsPerDay = (crafting: number, ubiquitous: number) => Math.max(2, crafting) + 2 * ubiquitous

export const PERSISTENT_BOOST = 'feat:feat-3083'
export const UBIQUITOUS = 'feat:feat-3068'
export const VISUAL_FIDELITY = 'feat:feat-3063'
export const ARMOR_SPEEDS: Record<string, string> = { 'feat:feat-3056': 'swim', 'feat:feat-3080': 'fly' }
/** Dedicações que dão void healing (Otherworldly Protection, pg. 16). */
export const UNDEAD_DEDICATION = /^(ghost|ghoul|lich|mummy|vampire|zombie) dedication$/i

/** As escolhas da inovação que já valem no nível, para o equipamento. */
export function innovationGear({ innovation, featureChoices, level, choices, manifold, persistent }: {
    innovation: string | undefined; featureChoices: { key: string; level: number; chosen?: string }[]; level: number; choices: BuildState['choices']
    /** Tem Manifold Modifications e Persistent Boost. */
    manifold: boolean; persistent: boolean
}): InnovationGear | undefined {
    const kind = ({ Armor: 'armor', Weapon: 'weapon', 'Light Mortar': 'mortar' } as const)[innovation ?? '']
    if (!kind) return undefined
    const now = featureChoices.filter((f) => f.level <= level && f.chosen)
    const pick = (key: string) => now.find((f) => f.key === key)?.chosen
    const extra = manifold ? manifoldPick(choices) : undefined
    const type = BOOST_DAMAGE[pick('class-choice:feature-offensive-boost') ?? '']
    return {
        kind, mods: [...now.filter((f) => f.key.startsWith('class-choice:feature-modification-')).map((f) => f.chosen!), ...(extra ? [extra] : [])],
        key: kind === 'armor' ? (pick(SUIT_KEY) ? SUIT_ROW : undefined) : kind === 'weapon' ? pick(INNOVATION_WEAPON_KEY) : undefined,
        // Persistent Boost (pg. 31): "that foe also takes 1d8 persistent damage of the same damage type".
        boost: type ? [`1d6 ${type}`, ...(persistent ? [`1d8 persistent ${type}`] : [])] : [], boostWeapon: pick(BOOST_WEAPON_KEY),
    }
}

/** O que falta no Equipamento e o que as modificações deixam para a mesa. */
export function innovationNotes({ innovation, suited, row, weapon, has, crafting, ubiquitous, formulas, choices }: {
    innovation: InnovationGear | undefined; suited: boolean; row?: InventoryEntry; weapon?: RuleEntry; has: ReadonlySet<string>; crafting: number; ubiquitous: number
    formulas: number; choices: BuildState['choices']
}): { code: string; ref: string; message: string }[] {
    const out: { code: string; ref: string; message: string }[] = []
    const effect = (ref: string, message: string) => out.push({ code: 'UNSUPPORTED_EFFECT', ref, message })
    if (innovation?.kind === 'armor' && innovation.key && !row) out.push({ code: 'ITEM_CHOICE_MISSING', ref: SUIT_KEY, message: tr(
        'O traje da inovação não está no Equipamento; escolha-o de novo na aba Classe para adicioná-lo.', 'Your innovation suit is not in Equipment; choose it again in the Class tab to add it.') })
    else if (innovation?.kind === 'armor' && innovation.key && !suited) effect(SUIT_KEY, tr(
        'O traje da inovação não é a armadura vestida: as modificações dele não entram nos números.', 'Your innovation suit is not the armor you are wearing: its modifications are not in the numbers.'))
    if (innovation?.kind === 'weapon' && !innovation.key) effect('equipment', tr(
        'Inovação de arma: ponha a arma (nível 0) no Equipamento e marque-a na aba Classe, para as modificações e o Offensive Boost entrarem no golpe (Guns & Gears Remastered pg. 17).',
        'Weapon innovation: add the weapon (level 0) to Equipment and mark it in the Class tab, so its modifications and Offensive Boost apply to the Strike (Guns & Gears Remastered pg. 17).'))
    if (innovation?.kind === 'weapon' && row && weapon?.item?.weapon) {
        const note = weaponNote(row.customName ?? weapon.name, weapon, innovation.mods)
        if (note) effect(INNOVATION_WEAPON_KEY, note)
    }
    const need = gadgetFormulas(has, crafting)
    if (need) effect('equipment', tr(
        `Gadget Specialist: ${gadgetsPerDay(crafting, ubiquitous)} gadgets temporários por dia. O talento dá ${need} fórmulas de gadget, e há ${formulas} no livro de fórmulas (Guns & Gears Remastered pg. 26).`,
        `Gadget Specialist: ${gadgetsPerDay(crafting, ubiquitous)} temporary gadgets per day. The feat grants ${need} gadget formulas, and there are ${formulas} in the formula book (Guns & Gears Remastered pg. 26).`))
    // Boost Modulation (pg. 29): "Choose two additional offensive boosts".
    const modulated = Object.entries(choices).flatMap(([key, c]) => (/\/choice:boostModulation(First|Second)$/.test(key) && 'value' in c ? [c.value] : []))
    const main = innovation?.boost[0]?.split(' ')[1].toLowerCase()
    if (has.has('boost modulation') && new Set([...modulated, ...(main ? [main] : [])]).size < modulated.length + (main ? 1 : 0)) out.push({ code: 'DUPLICATE_FEAT', ref: 'class', message: tr(
        'Boost Modulation: escolha dois impulsos diferentes entre si e do seu Offensive Boost.', 'Boost Modulation: choose two boosts different from each other and from your Offensive Boost.') })
    return out
}
