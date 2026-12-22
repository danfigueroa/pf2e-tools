// Regras do Kineticist que o catálogo não estrutura (Rage of Elements pp. 13–23 e 57): a rajada elemental, as junções do
// portão, os elementos que cada impulso pede e a dedicação.
import { tr } from '../../../i18n'
import type { RuleEntry } from '../rules/types'
import type { Strike } from './equipment'
import type { SkillKey } from './types'

export const KINETICIST_DEDICATION = 'feat-4333'
const ADD_ELEMENT = 'feat-4338'
const ELEMENTAL_OVERLAP = 'feat-4194'
const VERSATILE_BLASTS = 'feat-4185'
const IMPROVED_BLAST = 'feat-4337'
const EXPERT_CONTROL = 'feat-4339'
const APOTHEOSIS = 'feat-4203'

interface KineticElement {
    /** Rajada (pg. 16): dado, tipos de dano, alcance e o tipo que o Versatile Blasts soma (pg. 21). */
    die: 'd6' | 'd8'; types: [string, string]; range: 30 | 60; versatile: string
    /** Junções (pp. 13–14): resistência, perícia com o talento dela e a explosão crítica. */
    resists: [string, string]; skill: SkillKey; feat: { id: string; name: string }; critical: string
    /** Deslocamentos da elemental form (Player Core pg. 328), que a Elemental Apotheosis dá. */
    land?: number; speeds?: Record<string, number>
}
export const KINETIC_ELEMENTS: Record<string, KineticElement> = {
    Air: { die: 'd6', types: ['Electricity', 'Slashing'], range: 60, versatile: 'Cold', resists: ['air', 'electricity'], skill: 'stealth',
        feat: { id: 'feat:feat-5145', name: 'Experienced Smuggler' }, critical: tr('empurra o alvo até 10 pés', 'pushes the target up to 10 feet'), speeds: { fly: 80 } },
    Earth: { die: 'd8', types: ['Bludgeoning', 'Piercing'], range: 30, versatile: 'Poison', resists: ['earth', 'poison'], skill: 'athletics',
        feat: { id: 'feat:feat-5156', name: 'Hefty Hauler' }, critical: tr('derruba o alvo', 'knocks the target prone'), land: 20, speeds: { burrow: 20 } },
    Fire: { die: 'd6', types: ['Fire', 'Fire'], range: 60, versatile: 'Cold', resists: ['cold', 'fire'], skill: 'intimidation',
        feat: { id: 'feat:feat-5162', name: 'Intimidating Glare' }, critical: tr('1d6 de fogo persistente', '1d6 persistent fire damage'), land: 50 },
    Metal: { die: 'd8', types: ['Piercing', 'Slashing'], range: 30, versatile: 'Electricity', resists: ['electricity', 'metal'], skill: 'crafting',
        feat: { id: 'feat:feat-5198', name: 'Quick Repair' }, critical: tr('1d6 de sangramento persistente', '1d6 persistent bleed damage'), land: 40, speeds: { fly: 20 } },
    Water: { die: 'd8', types: ['Bludgeoning', 'Cold'], range: 30, versatile: 'Acid', resists: ['fire', 'water'], skill: 'athletics',
        feat: { id: 'feat:feat-5230', name: 'Underwater Marauder' }, critical: tr('2 de respingo por dado', '2 splash damage per die'), land: 20, speeds: { swim: 60 } },
    Wood: { die: 'd8', types: ['Bludgeoning', 'Vitality'], range: 30, versatile: 'Poison', resists: ['poison', 'wood'], skill: 'survival',
        feat: { id: 'feat:feat-5223', name: 'Terrain Expertise' }, critical: tr('imobiliza o alvo', 'immobilizes the target'), land: 20, speeds: { climb: 30 } },
}
const NAMES = Object.keys(KINETIC_ELEMENTS)
const nameOf = (slug: string) => slug.charAt(0).toUpperCase() + slug.slice(1)
const aonOf = (e: RuleEntry) => e.aon?.id ?? ''

/* ---------- Elementos de cada impulso ---------- */

/** Os elementos (minúsculas) de um impulso; vazio em talento comum e em impulso que serve a qualquer elemento. */
export function impulseElements(traits: readonly string[] | undefined): string[] {
    const own = (traits ?? []).map((t) => t.toLowerCase())
    return own.includes('impulse') ? NAMES.map((n) => n.toLowerCase()).filter((n) => own.includes(n)) : []
}

/**
 * "You can select an impulse feat only if it matches one of your kinetic elements"; o composto tem o traço de cada elemento
 * e pede todos (Rage of Elements pg. 13).
 */
export function impulseFits(traits: readonly string[] | undefined, elements: readonly string[]): boolean {
    const own = elements.map((e) => e.toLowerCase())
    return impulseElements(traits).every((e) => own.includes(e))
}

/** Teto de nível do talento que estes dois talentos concedem: o do Elemental Overlap é menor que o nível dele (pg. 22). */
export const kineticChildCap = (aon: string | undefined, slotLevel: number): number | undefined =>
    aon === ELEMENTAL_OVERLAP ? slotLevel - 1 : aon === ADD_ELEMENT ? Math.floor(slotLevel / 2) : undefined

interface Taken { slot: string; level: number; entry: RuleEntry; kind: string }

/** Os elementos cinéticos (nomes) até o nível, da classe ou da dedicação, na ordem em que vieram. */
export const kineticElements = (taken: Taken[], level: number): string[] =>
    [...new Set(taken.filter((t) => t.entry.type === 'element' && t.level <= level).sort((a, b) => a.level - b.level).map((t) => t.entry.name))]
        .filter((n) => KINETIC_ELEMENTS[n])

/** Impulso concedido por outro talento que não casa com os elementos, e o segundo elemento repetido. */
export function kineticChildIssues(taken: Taken[], level: number): { ref: string; message: string }[] {
    const bySlot = new Map(taken.map((t) => [t.slot, t]))
    return taken.flatMap((t) => {
        const parent = t.kind === 'child' && t.level <= level ? bySlot.get(t.slot.slice(0, t.slot.lastIndexOf('/choice:'))) : undefined
        if (!parent) return []
        const from = aonOf(parent.entry)
        const issue = (message: string) => [{ ref: t.slot, message: `${parent.entry.name}: ${message}` }]
        if (t.entry.type === 'element') {
            const first = taken.find((x) => x !== t && x.entry.type === 'element' && x.level <= t.level)
            return from === ADD_ELEMENT && first?.entry.name === t.entry.name
                ? issue(tr(`você já tem ${t.entry.name}; escolha outro elemento (Rage of Elements pg. 57).`, `you already have ${t.entry.name}; choose another element (Rage of Elements pg. 57).`)) : []
        }
        const cap = kineticChildCap(from, parent.level)
        if (cap !== undefined && (t.entry.level ?? 1) > cap) {
            return issue(tr(`${t.entry.name} é de nível ${t.entry.level}, acima do limite (${cap}).`, `${t.entry.name} is level ${t.entry.level}, above the limit (${cap}).`))
        }
        const wanted = impulseElements(t.entry.traits)
        if (!wanted.length) return []
        const own = kineticElements(taken, t.level).map((e) => e.toLowerCase())
        if (!own.length) return []
        if (from === ELEMENTAL_OVERLAP) {
            return wanted.length > 1 && wanted.some((e) => own.includes(e)) ? []
                : issue(tr('escolha um impulso composto que inclua o seu elemento (Rage of Elements pg. 22).', 'choose a composite impulse that includes your element (Rage of Elements pg. 22).'))
        }
        // Add Element (pg. 57): "You gain an impulse feat for that element".
        const added = from === ADD_ELEMENT ? taken.find((x) => x.entry.type === 'element' && x.slot.startsWith(`${parent.slot}/`))?.entry.name.toLowerCase() : undefined
        if (impulseFits(t.entry.traits, own) && (!added || wanted.includes(added))) return []
        return issue(tr(`${t.entry.name} é impulso de ${wanted.map(nameOf).join(' + ')}, que não casa com os seus elementos (Rage of Elements pg. 13).`,
            `${t.entry.name} is a ${wanted.map(nameOf).join(' + ')} impulse, which doesn't match your elements (Rage of Elements pg. 13).`))
    })
}

/* ---------- Junções do portão ---------- */

/** "air-skill" → a perícia que a junção treina e o talento que ela dá (pg. 13). */
export function skillJunction(value: string | undefined): { element: string; skill: SkillKey; feat: { id: string; name: string } } | undefined {
    const m = /^([a-z]+)-skill$/.exec(value ?? '')
    const element = m && nameOf(m[1])
    const data = element ? KINETIC_ELEMENTS[element] : undefined
    return data && { element: element as string, skill: data.skill, feat: data.feat }
}

/** O que a junção faz, em uma linha, para o seletor. */
export function junctionHint(element: string, kind: string): string | undefined {
    const e = KINETIC_ELEMENTS[element]
    if (!e) return undefined
    if (kind === 'critical') return tr(`Acerto crítico da rajada: ${e.critical}.`, `Critical hit with the blast: ${e.critical}.`)
    if (kind === 'resistance') return tr(`Com a aura ativa, resistência igual ao nível: ${e.resists.join(', ')}.`, `While your aura is active, resistance equal to your level: ${e.resists.join(', ')}.`)
    if (kind === 'skill') return `${nameOf(e.skill)} + ${e.feat.name}`
    return undefined
}

/* ---------- Rajada elemental ---------- */

export interface KineticContext {
    level: number
    mod: { con: number; str: number }
    /** Kineticist de classe; senão, é a dedicação. */
    own: boolean
    /** Graduação da CD de classe de Kineticist; na dedicação sai do Expert Kinetic Control. */
    classRank: number
    taken: Taken[]
    /** Entradas dos itens investidos. */
    invested: RuleEntry[]
    /** Valores das junções escolhidas até o nível ("air-critical"). */
    junctions: string[]
}

/** Gate Attenuator investido (pg. 224): bônus de item no ataque de impulso, que não entra na CD. */
const attenuator = (items: RuleEntry[]) => Math.max(0, ...items.filter((i) => /^equipment-2654\b/.test(aonOf(i))).map((i) => (/\((greater|major)\)$/i.test(i.name) ? 2 : 1)))

function kineticNumbers(ctx: KineticContext) {
    const has = (aon: string) => ctx.taken.filter((t) => t.level <= ctx.level && aonOf(t.entry) === aon).length
    const rank = ctx.own ? ctx.classRank : has(EXPERT_CONTROL) ? 2 : 1
    // "Level (+4)": um dado a mais no 5º, 9º, 13º e 17º. Na dedicação, só pelo Improved Elemental Blast (pg. 57).
    const dice = ctx.own ? 1 + Math.floor((ctx.level - 1) / 4) : 1 + Math.min(3, has(IMPROVED_BLAST))
    const base = ctx.level + 2 * rank + ctx.mod.con
    return { rank, dice, item: attenuator(ctx.invested), dc: 10 + base, attack: base + attenuator(ctx.invested), versatile: has(VERSATILE_BLASTS) > 0, elements: kineticElements(ctx.taken, ctx.level) }
}

const blastTypes = (e: KineticElement, versatile: boolean) => [...new Set([...e.types, ...(versatile ? [e.versatile] : [])])]

/**
 * Uma rajada por elemento (pg. 16), como golpe à distância de uma ação: ataque de impulso (proficiência da CD de classe + CON)
 * e nenhum atributo no dano. A especialização em arma não vale: a rajada não é arma nem ataque desarmado.
 */
export function blastStrikes(ctx: KineticContext, rankLabel: string): Strike[] {
    const n = kineticNumbers(ctx)
    return n.elements.map((element) => {
        const e = KINETIC_ELEMENTS[element]
        const types = blastTypes(e, n.versatile)
        // A Ficha conta até quatro dados na arma; o quinto, do 17º, vai como dano extra do mesmo tipo.
        const dice = Math.min(4, n.dice)
        return {
            key: `blast:${element}`, name: `Elemental Blast (${element})`, category: 'impulse', die: e.die, dice, damageType: types[0], attack: n.attack, damageBonus: 0,
            display: `Elemental Blast (${element}) · ${types.join('/').toLowerCase()} · ${tr(`${e.range} pés`, `${e.range} feet`)}${ctx.mod.con > 0 ? ` · ${tr(`2 ações: +${ctx.mod.con} de dano`, `2 actions: +${ctx.mod.con} damage`)}` : ''}`,
            traits: [element, 'Impulse', 'Primal'], range: e.range, potency: n.item, striking: dice - 1, runes: [],
            attackParts: [{ label: rankLabel, value: ctx.level + 2 * n.rank }, { label: 'CON', value: ctx.mod.con }, ...(n.item ? [{ label: tr('Item', 'Item'), value: n.item }] : [])],
            damageParts: [], extraDamage: n.dice > 4 ? [`${n.dice - 4}${e.die} ${types[0]}`] : [],
        }
    })
}

/** O que só vale em parte das situações: vai em aviso, não nos números fixos. */
export function kineticNotes(ctx: KineticContext): string[] {
    const n = kineticNumbers(ctx)
    if (!n.elements.length) return []
    const s = (v: number) => (v < 0 ? `${v}` : `+${v}`)
    const notes = [tr(
        `Elemental Blast (Rage of Elements pg. 16): ataque ${s(n.attack)}, ${n.dice} ${n.dice > 1 ? 'dados' : 'dado'}. O golpe da lista é o de 1 ação à distância; corpo a corpo soma FOR (${s(ctx.mod.str)}) ao dano, e com 2 ações, CON (${s(ctx.mod.con)}, status).${ctx.own ? '' : ` CD de classe de Kineticist: ${n.dc} (pg. 57).`}`,
        `Elemental Blast (Rage of Elements pg. 16): attack ${s(n.attack)}, ${n.dice} ${n.dice > 1 ? 'dice' : 'die'}. The listed strike is the 1-action ranged one; melee adds STR (${s(ctx.mod.str)}) to damage, and 2 actions add CON (${s(ctx.mod.con)}, status).${ctx.own ? '' : ` Kineticist class DC: ${n.dc} (pg. 57).`}`)]
    const of = (kind: string) => ctx.junctions.flatMap((j) => (j.endsWith(`-${kind}`) ? [nameOf(j.slice(0, -kind.length - 1))] : [])).filter((name) => KINETIC_ELEMENTS[name])
    const resisted = [...new Set(of('resistance').flatMap((name) => KINETIC_ELEMENTS[name].resists))]
    if (resisted.length) notes.push(tr(
        `Com a aura cinética ativa, resistência ${ctx.level} a ${resisted.join(', ')}${ctx.level >= 17 ? ', e imunidade a efeitos com esses traços' : ''} (Rage of Elements pg. 13).`,
        `While your kinetic aura is active, resistance ${ctx.level} to ${resisted.join(', ')}${ctx.level >= 17 ? ', and immunity to effects with those traits' : ''} (Rage of Elements pg. 13).`))
    const skills = [...new Set(of('skill').map((name) => nameOf(KINETIC_ELEMENTS[name].skill)))]
    const bonus = ctx.level >= 17 ? 3 : ctx.level >= 10 ? 2 : 1
    if (skills.length) notes.push(tr(`Com a aura cinética ativa, +${bonus} de status em ${skills.join(', ')} (Rage of Elements pg. 13).`,
        `While your kinetic aura is active, +${bonus} status bonus to ${skills.join(', ')} (Rage of Elements pg. 13).`))
    const critical = of('critical').map((name) => `${name}: ${KINETIC_ELEMENTS[name].critical}`)
    if (critical.length) notes.push(tr(`Acerto crítico com a rajada: ${critical.join('; ')} (Rage of Elements pg. 14).`, `Critical hit with the blast: ${critical.join('; ')} (Rage of Elements pg. 14).`))
    if (ctx.invested.some((i) => /^equipment-2654\b/.test(aonOf(i)) && /\(major\)$/i.test(i.name))) notes.push(tr(
        'Gate Attenuator (Major): a Constituição que ele aumenta (+1, ou até +4) não entra nos números (Rage of Elements pg. 224).',
        'Gate Attenuator (Major): the Constitution it increases (by 1, or to +4) is not in the numbers (Rage of Elements pg. 224).'))
    return notes
}

/** Elemental Apotheosis (pg. 23): "You gain any Speeds listed in the elemental form spell for your element and gain darkvision". */
export function apotheosis(taken: Taken[], level: number): { land: number; speeds: Record<string, number> } | undefined {
    if (!taken.some((t) => aonOf(t.entry) === APOTHEOSIS && t.level <= level)) return undefined
    const [only, ...rest] = kineticElements(taken, level)
    const e = only && !rest.length ? KINETIC_ELEMENTS[only] : undefined
    return e && { land: e.land ?? 0, speeds: e.speeds ?? {} }
}

/** Postura de impulso que mexe na aura (Imperious Aura, pg. 23): todas, menos a Assume Earth's Mantle (pg. 27), que só a cobre de pedra. */
export const hasAuraStance = (taken: Taken[]): boolean => taken.some((t) => ['impulse', 'stance'].every((x) => t.entry.traits?.some((y) => y.toLowerCase() === x))
    && !/^assume earth.s mantle$/i.test(t.entry.name))
