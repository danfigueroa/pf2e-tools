// Magias e habilidades de monstro como rolagem de dano. A Iniciativa publica (`monsterFeedRoll`) e aplica. O que não dá para ler com segurança
// (dano por grau, tipo sem nome canônico, salvaguarda não básica) fica fora da lista e segue pelo dano manual.
import type { SpellDescription } from '../../pathbuilder/types'
import { anySave, basicDefense, type Targeting } from '../../dice/targeting'
import { energyChoice } from '../../dice/perTargetSpells'
import { spellTargetRule } from '../../dice/spellRules'
import { tr } from '../../i18n'
import { actionRange, variantFor } from '../character-viewer/actionVariants'
import { defaultParts, skipsSave } from '../character-viewer/castParts'
import type { ConditionModifiers } from '../character-viewer/conditions'
import { damageComponents, formatValue, scaleSpell, type ScaledComponent } from '../character-viewer/heightening'
import type { ScaledAbility, ScaledSpellBlock, ScaledSpellGroup } from '../monster-scaler/types'
import { canonicalDamageType, DAMAGE_TYPES, type DamageType } from './defenses'
import { parseFormula, rollFormulaDetailed, rollMemorial } from './dice'
import type { DamageProposal, MonsterEffect } from './monsterAttack'

type Save = NonNullable<Targeting['save']>

/** Uma ação pronta para rolar: ou ataque, ou salvaguarda básica, ou acerto sozinho (sem nenhum dos dois). */
export interface MonsterCast {
    name: string
    formulas: string[]
    /** Tipo da primeira fórmula, e das outras quando não há `types`. */
    type: DamageType
    /** Vários tipos no mesmo efeito: o de cada fórmula, na ordem. */
    types?: DamageType[]
    /** "piercing or bludgeoning": o mestre escolhe entre estes. */
    choices?: DamageType[]
    /** Áreas sobrepostas (Falling Stars): o mestre desliga, por alvo, as parcelas que não o atingem. */
    review?: true
    attack?: number
    /** Magia (e não habilidade): a CD é a de conjuração. */
    spell?: true
    save?: { key: Save; dc: number }
    chain?: true
    /** null = sem limite de alvos. */
    maxTargets: number | null
    notes: string[]
}

export interface MonsterSpell { name: string; rank: number; dc: number | null; attack: number | null }

const isHarm = (name: string) => name.trim().toLowerCase() === 'harm'

/** Uma magia da ficha pronta para conjurar. `null` = constante (já está valendo) ou ritual. */
export const monsterSpell = (block: ScaledSpellBlock, group: ScaledSpellGroup, name: string): MonsterSpell | null =>
    block.kind === 'ritual' || group.kind === 'constant' ? null : { name, rank: group.rank, dc: block.dc, attack: block.attack }

/**
 * A magia como efeito: a salvaguarda da linha Defense, básica ou não, ou a única que o texto cita (Hallucination). Sem
 * nenhuma, fica para o mestre escolher.
 */
export function monsterSpellEffect(spell: MonsterSpell, text: SpellDescription | null): MonsterEffect {
    const key = anySave(text?.defense) ?? (text ? saveInText(text.description) : undefined)
    return {
        name: spell.name, spell: true, notes: spell.rank > 0 ? [`rank ${spell.rank}`] : [],
        ...(key && spell.dc !== null ? { save: { key, dc: spell.dc } } : {}),
        // Traço incapacitation: a magia vale para quem tem até o dobro do círculo de nível.
        ...((text?.traits ?? []).some(t => t.toLowerCase() === 'incapacitation') ? { incap: 2 * spell.rank } : {}),
    }
}

const SAVE_NAMES: ReadonlyArray<[Save, RegExp]> = [
    ['fortitude', /\bfortitude sav|\bsalvaguarda (?:básica )?de fortitude|\bteste de (?:resistência de )?fortitude/i],
    ['reflex', /\breflex sav|\bsalvaguarda (?:básica )?de reflexos?|\bteste de (?:resistência de )?reflexos?/i],
    ['will', /\bwill sav|\bsalvaguarda (?:básica )?de vontade|\bteste de (?:resistência de )?vontade/i],
]
/** A única salvaguarda que a prosa cita, nas duas línguas; duas diferentes = o mestre escolhe. */
function saveInText(text: string): Save | undefined {
    const found = SAVE_NAMES.filter(([, re]) => re.test(text))
    return found.length === 1 ? found[0][0] : undefined
}

const ANY_SAVE = /\bDC\s*(\d+)\s+(?:basic\s+)?(Reflex|Fortitude|Will)\b/gi

/**
 * A habilidade como efeito: a salvaguarda dita com a CD ("a DC 32 Will save"), quando há uma só. Frightful Presence vem só
 * com a CD e é Vontade. `level` = o do monstro, limite do incapacitation.
 */
export function monsterAbilityEffect(ability: Pick<ScaledAbility, 'name' | 'text' | 'traits'>, level: number): MonsterEffect {
    const saves = new Map([...ability.text.matchAll(ANY_SAVE)].map(m => [`${m[1]} ${m[2].toLowerCase()}`, { key: m[2].toLowerCase() as Save, dc: Number(m[1]) }]))
    const fright = /^frightful presence$/i.test(ability.name.trim()) ? /\bDC\s*(\d+)/i.exec(ability.text) : null
    const save = saves.size === 1 ? [...saves.values()][0] : !saves.size && fright ? { key: 'will' as const, dc: Number(fright[1]) } : undefined
    return {
        name: ability.name, notes: [], ...(save ? { save } : {}),
        ...(ability.traits.some(t => t.toLowerCase() === 'incapacitation') ? { incap: level } : {}),
    }
}

const actionsNote = (n: number) => (n === 1 ? tr('1 ação', '1 action') : tr(`${n} ações`, `${n} actions`))

/** Componentes que a magia oferece neste rank e número de ações; o mestre pode trocar os ligados. */
export function spellParts(spell: MonsterSpell, text: SpellDescription, actions: number | null): { all: ScaledComponent[]; on: Set<number> } {
    const variant = actions != null ? variantFor(spell.name, spell.rank, actions) : null
    const scaled = scaleSpell(text, spell.rank)
    const energy = energyChoice(spell.name)
    const all = (variant?.missiles ? [variant.missiles.each] : variant?.components ?? (scaled ? damageComponents(scaled) : []))
        .map(c => energy && c.id === energy.part ? { ...c, types: energy.types } : c)
    return { all, on: defaultParts(spell.name, all, actions) }
}

/** Quantos projéteis a magia dá com estas ações (Force Barrage); 0 = não é de projéteis. */
export const missileCount = (spell: MonsterSpell, actions: number | null): number =>
    (actions != null ? variantFor(spell.name, spell.rank, actions)?.missiles?.count : 0) ?? 0

/** O tipo de um componente: o escolhido, se o texto dá opções; 'untyped' sem tipo no texto; undefined = sem nome canônico. */
function typeOf(c: ScaledComponent, picked?: DamageType): DamageType | undefined {
    const types = c.types.map(canonicalDamageType)
    if (types.some(t => t === undefined)) return undefined
    return types.find(t => t === picked) ?? types[0] ?? 'untyped'
}

/**
 * Os tipos que o mestre pode escolher (Telekinetic Projectile: contundente, perfurante OU cortante); um só = não há
 * escolha. Lista vazia = algum tipo sem nome canônico.
 */
export function damageTypes(chosen: readonly ScaledComponent[]): DamageType[] {
    if (!chosen.length || chosen.some(c => !typeOf(c))) return []
    const options = chosen.find(c => c.types.length > 1)
    return options ? options.types.map(t => canonicalDamageType(t)!) : [typeOf(chosen[0])!]
}

/** null = não dá para montar com segurança (tipo sem nome canônico, sem dano, defesa ambígua, falta a CD ou o ataque). */
export function monsterSpellCast(spell: MonsterSpell, text: SpellDescription, actions: number | null,
    on: ReadonlySet<number>, missiles = 1, picked?: DamageType): MonsterCast | null {
    const rule = spellTargetRule(spell.name, spell.rank)
    if (!rule) return null
    const chosen = spellParts(spell, text, actions).all.filter(c => on.has(c.id) && !c.uncertain && !c.persistent)
    if (!chosen.length || chosen.some(c => c.kind !== 'damage')) return null
    const types = chosen.map(c => typeOf(c, picked))
    const type = types[0]
    if (!type || types.some(t => !t)) return null
    const mixed = new Set(types).size > 1
    const range = actionRange(text.actions)
    const count = missileCount(spell, actions)
    const each = chosen.map(c => formatValue(c.value))
    const cast: MonsterCast = {
        name: spell.name, spell: true, type, maxTargets: 1, ...(mixed ? { types: types as DamageType[] } : {}),
        formulas: count ? Array.from({ length: Math.min(count, Math.max(1, missiles)) }, () => each).flat() : each,
        notes: [`rank ${spell.rank}`, ...(range && actions ? [actionsNote(actions)] : [])],
    }
    if (rule.family === 'missiles') return mixed ? null : cast
    const attacks = rule.textTest === 'attack' || (text.traits ?? []).some(t => t.toLowerCase() === 'attack')
    if (attacks) return spell.attack === null ? null : { ...cast, attack: spell.attack }
    if (skipsSave(spell.name, actions)) return { ...cast, maxTargets: null }
    const save = rule.textTest && rule.textTest !== 'attack' ? rule.textTest
        : isHarm(spell.name) ? 'fortitude' : basicDefense(text.defense)
    if (!save || spell.dc === null) return null
    if (isHarm(spell.name)) cast.notes.push(tr('só criaturas vivas; morto-vivo é curado', 'living creatures only; undead are healed'))
    return {
        ...cast, save: { key: save, dc: spell.dc },
        maxTargets: isHarm(spell.name) ? (actions === 3 ? null : 1) : rule.family === 'area' || rule.family === 'chain' || rule.family === 'overlap' ? null : rule.max,
        ...(rule.family === 'overlap' ? { review: true as const } : {}),
        ...(rule.family === 'chain' ? { chain: true as const } : {}),
    }
}

const TYPES = [...DAMAGE_TYPES.filter(t => t !== 'untyped' && t !== 'precision'), 'positive', 'negative'].join('|')
const DICE = String.raw`\d+\s*d\s*\d+(?:\s*[+-]\s*\d+)?`
// "3d6 bludgeoning and 3d6 cold damage", "5d6 fire damage plus 3d12 bludgeoning damage", "2d8 piercing or slashing damage".
const PART = String.raw`(?:${DICE})\s+(?:${TYPES})(?:(?:,\s*|,?\s+or\s+)(?:${TYPES}))*`
const TYPED = new RegExp(String.raw`(${PART})(?:\s+damage)?(?:,?\s+(?:and|plus)\s+(?:an additional\s+)?(${PART}))?\s+damage\b`, 'i')
const ONE = new RegExp(String.raw`^(${DICE})\s+(.+)$`, 'i')
const PERSISTENT = new RegExp(String.raw`(?:${DICE}|\b\d+)\s+persistent\b|\bpersistent\s+(?:\w+\s+)?damage`, 'gi')
const NUMBERS = new RegExp(String.raw`${DICE}|\b\d+\s+(?:(?:${TYPES})\s+)?damage\b`, 'gi')
const TIME = /\b\d+d\d+\s+(?:rounds?|minutes?|hours?|days?|weeks?)\b/gi
const SAVE = /\bDC\s*(\d+)\s+basic\s+(Reflex|Fortitude|Will)\b/gi

type AbilityDamage = Pick<MonsterCast, 'formulas' | 'type' | 'types' | 'choices'>

/** O dano da frase (um tipo, dois somados, ou um à escolha), ou null se sobra algum número de dano sem explicação. */
function onlyDamage(sentence: string): AbilityDamage | null {
    const text = sentence.replace(PERSISTENT, ' ').replace(TIME, ' ')
    const hit = TYPED.exec(text)
    const parts = hit ? [hit[1], hit[2]].filter(Boolean).map(part => {
        const [, formula, list] = ONE.exec(part)!
        return { formula: formula.replace(/\s+/g, ''), types: list.toLowerCase().split(/,\s*or\s+|,\s*|\s+or\s+/).map(t => canonicalDamageType(t)!) }
    }) : []
    if (!hit || (text.match(NUMBERS) ?? []).length !== parts.length) return null
    // "damage depends on", "4d6 fire damage or cold damage": o número ou o tipo é escolha.
    if (/^\s*(?:or|,\s*(?:or|plus)|per|for (?:each|every))\b/i.test(text.slice(hit.index + hit[0].length))) return null
    const damage = { formulas: parts.map(p => p.formula), type: parts[0].types[0] }
    if (parts.length === 1) return parts[0].types.length > 1 ? { ...damage, choices: parts[0].types } : damage
    // Escolha dentro de uma soma: fica com o mestre.
    if (parts.some(p => p.types.length > 1)) return null
    return { ...damage, types: parts.map(p => p.types[0]) }
}

/**
 * Habilidade com um dano (de um ou dois tipos) e uma salvaguarda básica só ("deals 15d6 fire damage in a 50-foot cone (DC 36 basic Reflex
 * save)"). O dano vale se estiver na frase da CD ou na anterior; o resto do texto (condições, recarga) é do mestre.
 */
export function monsterAbilityCast(ability: Pick<ScaledAbility, 'name' | 'text'>): MonsterCast | null {
    const saves = [...ability.text.matchAll(SAVE)]
    if (!saves.length || new Set(saves.map(m => `${m[1]} ${m[2].toLowerCase()}`)).size !== 1) return null
    const sentences = ability.text.split(/(?<=[.;])\s+(?=[A-Z])/)
    const at = sentences.findIndex(s => s.search(SAVE) >= 0)
    const inSave = sentences[at].replace(TIME, ' ').match(NUMBERS)
    const damage = onlyDamage(sentences[at]) ?? (!inSave && at > 0 ? onlyDamage(sentences[at - 1]) : null)
    if (!damage) return null
    return {
        name: ability.name, ...damage, maxTargets: null,
        save: { key: saves[0][2].toLowerCase() as Save, dc: Number(saves[0][1]) },
        notes: [
            ...(/\bpersistent\b/i.test(ability.text) ? [tr('persistente à parte', 'persistent damage separately')] : []),
            ...(/\bcan(?:'|’)t [^.]*\b(?:again|for \d)/i.test(ability.text) ? [tr('tem recarga', 'has a recharge')] : []),
        ],
    }
}

/**
 * As opções roláveis de uma habilidade. Tropa ("The damage depends on the number of actions" e uma fórmula por quantidade
 * no fim, em ordem crescente) dá uma opção por quantidade de ações.
 */
export function monsterAbilityCasts(ability: Pick<ScaledAbility, 'name' | 'text' | 'actions'>): MonsterCast[] {
    const depends = /\bdamage(?: dealt)? depends on the number of actions\b[^.]*\./i.exec(ability.text)
    if (!depends) return [monsterAbilityCast(ability)].filter(c => c !== null)
    const range = actionRange(ability.actions)
    if (!range) return []
    const steps = range.max - range.min + 1
    const table = ability.text.slice(depends.index + depends[0].length)
    // Qualquer outro número de dano no texto (gelo + fogo, dano extra) torna a leitura incerta.
    if ((ability.text.replace(TIME, ' ').match(NUMBERS) ?? []).length !== steps) return []
    const rows = table.split(/(?<=\bdamage)\s+(?=\d)/)
    const casts = rows.map(step => monsterAbilityCast({ name: ability.name, text: `${step.trim()} (${ability.text.match(SAVE)?.[0] ?? ''} save)` }))
    if (casts.length !== steps || casts.some(c => !c) || new Set(casts.map(c => c!.type)).size !== 1) return []
    return casts.map((c, i) => ({ ...c!, notes: [actionsNote(range.min + i), ...c!.notes] }))
}

/** As condições do monstro (Amedrontado, Estupefato) no ataque mágico e na CD. */
export const withCastModifiers = <T extends MonsterCast | MonsterEffect>(cast: T, mods: Pick<ConditionModifiers, 'total'>): T => ({
    ...cast,
    ...('attack' in cast && cast.attack !== undefined ? { attack: cast.attack + mods.total.attackSpell } : {}),
    ...(cast.save ? { save: { ...cast.save, dc: cast.save.dc + (cast.spell ? mods.total.spellDc : mods.total.classDc) } } : {}),
})

/** Rola o dano (e o d20, se for ataque). Quem publica e aplica é a Iniciativa. */
export function castProposal(combatId: string, by: string, cast: MonsterCast, ids: string[]): DamageProposal | null {
    if (!ids.length || (cast.maxTargets !== null && ids.length > cast.maxTargets)) return null
    const rolls = cast.formulas.map(formula => ({ faces: parseFormula(formula)?.faces ?? 0, roll: rollFormulaDetailed(formula) }))
    if (!rolls.length || rolls.some(r => !r.roll)) return null
    const dice = rolls.flatMap(r => r.roll!.rolls.map(value => ({ faces: r.faces, value })))
    const flat = rolls.reduce((n, r) => n + r.roll!.flat, 0)
    const split = !!cast.types && new Set(cast.types).size > 1
    const total = split ? rolls.reduce((n, r) => n + r.roll!.total, 0) : Math.max(1, dice.reduce((n, d) => n + d.value, flat))
    const d20 = 1 + Math.floor(Math.random() * 20)
    return {
        id: crypto.randomUUID(), by, title: cast.name, ...(split ? {} : { damageType: cast.type }),
        sub: [...cast.notes, tr('confira efeitos extras na ficha', 'check extra effects on the sheet')].join(' · '),
        targeting: { combatId, ids, ...(split ? { types: cast.types } : { damageType: cast.type }), ...(cast.review ? { review: true as const } : {}), ...(cast.save ? { save: cast.save.key, dc: cast.save.dc } : {}), ...(cast.chain ? { chain: true as const } : {}) },
        ...(cast.attack !== undefined ? { check: { d20, mod: cast.attack, total: d20 + cast.attack, parts: [], mythic: false } } : {}),
        damage: {
            total, ...(cast.save ? { basic: true } : {}),
            parts: split ? rolls.map((r, i) => ({ label: `${cast.formulas[i]} · ${rollMemorial(r.roll!)}`, total: r.roll!.total, flat: r.roll!.flat,
                dice: r.roll!.rolls.map(value => ({ faces: r.faces, value })) }))
                : [{ label: cast.formulas.join(' + ') + ' · ' + rollMemorial({ total, rolls: dice.map(d => d.value), flat }), total, flat, dice }],
        },
    }
}
