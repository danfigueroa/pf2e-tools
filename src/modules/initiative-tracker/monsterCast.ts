// Magias e habilidades de monstro como rolagem de dano. A Iniciativa publica (`monsterFeedRoll`) e aplica. O que não dá para ler com segurança
// (dano por grau, tipo sem nome canônico, salvaguarda não básica) fica fora da lista e segue pelo dano manual.
import type { SpellDescription } from '../../pathbuilder/types'
import { anySave, basicDefense, targetChoiceSaves, type Targeting } from '../../dice/targeting'
import { energyChoice, healBranches, healTargets } from '../../dice/perTargetSpells'
import { spellTargetRule, type SpellTargetRule } from '../../dice/spellRules'
import { tr } from '../../i18n'
import type { CritPersistent } from '../../dice/tableRoll'
import { actionRange, variantFor } from '../character-viewer/actionVariants'
import { defaultParts, skipsSave } from '../character-viewer/castParts'
import type { ConditionModifiers } from '../character-viewer/conditions'
import { applyHeightening, damageComponents, formatValue, scaleSpell, type ScaledComponent } from '../character-viewer/heightening'
import type { ScaledAbility, ScaledSpellBlock, ScaledSpellGroup, ScaledStrike } from '../monster-scaler/types'
import { canonicalDamageType, DAMAGE_TYPES, damageTypeLabel, type DamageType } from './defenses'
import type { Degree } from './resolution'
import { parseFormula, rollFormulaDetailed, rollMemorial } from './dice'
import { rollableStrike, type DamageProposal, type MonsterEffect } from './monsterAttack'
import { spellEffectOf } from '../character-viewer/spellEffects'
import { parseStages } from './stageParse'
import type { PoisonDef } from './poisonPlan'
import { abilityOutcomes, abilityStrike, degreeTexts, raiseOutcomes, spellOutcomes, touchesEffect, withoutDamage, type AbilityStrike, type DamagePiece, type HeightenText, type Outcome, type Outcomes } from './monsterOutcomes'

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
    /** Marcado pelo mestre: o alvo está desprevenido contra este ataque. */
    offGuard?: boolean
    /** Magia (e não habilidade): a CD é a de conjuração. */
    spell?: true
    /** `or`: a outra salvaguarda, quando o alvo escolhe (Shadow Blast). */
    save?: { key: Save; dc: number; or?: Save }
    chain?: true
    /** Heal, Harm e Soothe: cada alvo é curado ou ferido pelos traços dele (`healDefault`). */
    heal?: { rank: number; actions: number | null }
    /** null = sem limite de alvos. */
    maxTargets: number | null
    notes: string[]
    /** Condições e persistente de cada grau (o dano é o das `formulas`). No ataque, `success` é o acerto. */
    outcomes?: Outcomes
}

export interface MonsterSpell { name: string; rank: number; dc: number | null; attack: number | null }

const isHarm = (name: string) => name.trim().toLowerCase() === 'harm'
/** Só as que curam na hora em que são conjuradas, lidas na AON uma a uma. O tipo é o do ramo que fere. */
const CURES: Record<string, DamageType> = { heal: 'vitality', soothe: 'vitality' }
/** Ataque dito só no texto, com o dado e o tipo lidos na AON: fora do catálogo de alvos ou sem o teste nele. */
const TEXT_ATTACKS = new Set(['spiritual weapon', 'spiritual armament'])
const TEXT_ATTACK: SpellTargetRule = { family: 'single', support: 'assisted', max: 1, repeat: false, textTest: 'attack' }

/** Uma magia da ficha pronta para conjurar. `null` = constante (já está valendo) ou ritual. */
export const monsterSpell = (block: ScaledSpellBlock, group: ScaledSpellGroup, name: string): MonsterSpell | null =>
    block.kind === 'ritual' || group.kind === 'constant' ? null : { name, rank: group.rank, dc: block.dc, attack: block.attack }

/**
 * "The vampire can cast dominate at will as a divine innate spell (DC 26)": a habilidade É a magia, e a salvaguarda só está no
 * texto dela. `rank` 0 = a ficha não diz o círculo; vale o da própria magia, que quem carrega o texto completa.
 */
export function abilitySpell(ability: Pick<ScaledAbility, 'text'>): MonsterSpell | null {
    const hit = /\bcan cast ([a-z][a-z'’ ]*?)\s*(?:\(DC \d+\)\s*)?at will as an? (?:arcane|divine|occult|primal) innate spell\b/.exec(ability.text)
    const dcs = new Set([...ability.text.matchAll(/\bDC\s*(\d+)/g)].map(m => Number(m[1])))
    return hit && dcs.size === 1 ? { name: hit[1].replace(/^./, c => c.toUpperCase()), rank: 0, dc: [...dcs][0], attack: null } : null
}

/**
 * A magia como efeito: a salvaguarda da linha Defense, básica ou não, ou a única que o texto cita (Hallucination). Sem
 * nenhuma, fica para o mestre escolher.
 */
export function monsterSpellEffect(spell: MonsterSpell, text: SpellDescription | null, english?: string, actions: number | null = null, raises?: Heightened): MonsterEffect {
    const { outcomes: read, left, base } = text ? readSpell(spell, text, english, actions, null, raises) : UNREAD
    const key = anySave(text?.defense) ?? (text ? saveInText(text.description) : undefined)
    // "with a basic Fortitude save", sem tabela de graus (Disrupt Undead): metade, inteiro e dobro. Dano que só cai rodadas
    // depois (Inevitable Disaster) fica com o mestre.
    const basic = !!key && !!base?.parts.length && !read?.manual && !dealsDamage(read)
        && (/^basic\b/i.test(text!.defense ?? '') || /\bbasic (?:Reflex|Fortitude|Will) sav/i.test(english!)) && !/\brounds? later\b/i.test(english!)
    const outcomes = basic ? basicOutcomes(base!, read) : read
    const texts = text ? degreeTexts(text.description) : {}
    const attacks = !!text && !key && spell.attack !== null && (text.traits ?? []).some(t => t.toLowerCase() === 'attack')
    const raised = text ? raisedText(spell, text, raises) : ''
    // Haste, Blur e Invisibility: sem teste, o alvo recebe a condição.
    const given = key || attacks ? null : spellEffectOf(spell.name, spell.rank)
    if (given?.kind === 'condition') {
        const outcome: Outcome = { conditions: [{ id: given.id, value: 1, ...(given.turns ? { lasts: { turns: given.turns, of: 'source', at: 'start' } } : {}) }] }
        return { name: spell.name, spell: true, notes: spell.rank > 0 ? [`rank ${spell.rank}`] : [], sure: true, outcomes: { success: outcome }, maxTargets: given.max }
    }
    return {
        name: spell.name, spell: true, notes: [...(spell.rank > 0 ? [`rank ${spell.rank}`] : []),
            ...(left ? [CHECK_RAISED] : [])],
        ...(key && spell.dc !== null ? { save: { key, dc: spell.dc } } : {}),
        // Traço incapacitation: a magia vale para quem tem até o dobro do círculo de nível.
        ...((text?.traits ?? []).some(t => t.toLowerCase() === 'incapacitation') ? { incap: 2 * spell.rank } : {}),
        ...(outcomes ? { outcomes } : {}),
        ...(attacks ? { attack: spell.attack! } : {}),
        ...(Object.keys(texts).length ? { texts } : {}), ...(raised ? { raised } : {}),
        ...(text && spellParts(spell, text, actions).all.length && (outcomes?.manual || !dealsDamage(outcomes)) ? { manual: true as const } : {}),
    }
}

/** As entradas "Heightened" da AON, em inglês (as do texto traduzido só servem para mostrar). */
export type Heightened = ReadonlyArray<{ level: string; text: string }>
const UNREAD: SpellReading = { outcomes: null, left: false }
interface SpellReading { outcomes: Outcomes | null; left: boolean; base?: { parts: DamagePiece[]; persistent: CritPersistent[] } }

/** A salvaguarda básica somada às condições que o texto dá a cada grau. */
function basicOutcomes(base: { parts: DamagePiece[] }, said: Outcomes | null): Outcomes {
    const at = (d: Degree, times: 0.5 | 1 | 2): Outcome => ({ conditions: [], ...said?.[d], damage: { parts: base.parts, times } })
    return { critSuccess: said?.critSuccess ?? { conditions: [] }, success: at('success', 0.5), fail: at('fail', 1), critFail: at('critFail', 2) }
}
const CHECK_RAISED = tr('elevada: confira o que muda no texto', 'heightened: check what changes in the text')

/** As que valem no círculo conjurado, com o índice da entrada. */
function heightenedNow(spell: MonsterSpell, text: SpellDescription, raises: Heightened = text.heightenedEntries ?? []): Array<HeightenText & { index: number; level: string }> {
    return applyHeightening([...raises], text.level, spell.rank).flatMap((h, index) => h.applies
        ? [{ index, level: h.level, text: h.text, times: h.times, counted: !!text.scaling?.rules[index]?.safe }] : [])
}

/** "Elevada (4º): …", na língua da tela, só do que muda o efeito: o texto do grau traz os números do círculo de base. */
function raisedText(spell: MonsterSpell, text: SpellDescription, raises?: Heightened): string {
    return heightenedNow(spell, text, raises).filter(h => touchesEffect(h.text)).map(h => {
        const level = h.level.replace(/(\d)(?:st|nd|rd|th)$/, tr('$1º', '$&')) + (h.times > 1 ? ` ×${h.times}` : '')
        return `${tr('Elevada', 'Heightened')} (${level}): ${text.heightenedEntries?.[h.index]?.text ?? h.text}`
    }).join('\n')
}

const dealsDamage = (o: Outcomes | null) => !!o && DEGREES.some(d => o[d]?.damage || o[d]?.persistent)
const DEGREES = ['critSuccess', 'success', 'fail', 'critFail'] as const
const mapOutcomes = (all: Outcomes, change: (o: Outcome) => Outcome): Outcomes => {
    const out: Outcomes = { ...all }
    for (const d of DEGREES) if (all[d]) out[d] = change(all[d]!)
    return out
}
const effectsOnly = (all: Outcomes | null): Outcomes | null => all && mapOutcomes(all, withoutDamage)

/**
 * O efeito por grau da descrição em inglês, com o dano já no círculo conjurado. Magia elevada com um número que a elevação
 * não explica fica com o dano para o mestre. `on` = as parcelas ligadas pelo mestre (null = as de sempre).
 */
function readSpell(spell: MonsterSpell, text: SpellDescription, english: string | undefined, actions: number | null, on: ReadonlySet<number> | null, raises?: Heightened): SpellReading {
    if (!english) return { outcomes: null, left: heightenedNow(spell, text, raises).length > 0 }
    const parts = spellParts(spell, text, actions)
    const known = parts.all.filter(c => c.kind === 'damage' && !c.uncertain && typeOf(c))
    const piece = (c: ScaledComponent): DamagePiece => ({ formula: formatValue(c.value), type: typeOf(c)! })
    const used = known.filter(c => (on ?? parts.on).has(c.id) || c.persistent)
    const base = { parts: used.filter(c => !c.persistent).map(piece), persistent: used.filter(c => c.persistent).map(piece) }
    const read = spellOutcomes(english, base)
    const entries = heightenedNow(spell, text, raises)
    if (!read || text.level == null || spell.rank <= text.level) return { ...(entries.length ? raiseOutcomes(read, entries) : { outcomes: read, left: false }), base }
    let lost = false
    const raise = (p: DamagePiece, persistent: boolean): DamagePiece => {
        const from = known.find(c => !!c.persistent === persistent && formatValue(c) === p.formula && typeOf(c) === p.type)
        if (!from) lost = true
        return from ? piece(from) : p
    }
    const raised = mapOutcomes(read, o => ({
        ...o,
        ...(o.damage && o.damage.parts !== base.parts ? { damage: { ...o.damage, parts: o.damage.parts.map(p => raise(p, false)) } } : {}),
    }))
    return { ...raiseOutcomes(lost ? { ...mapOutcomes(read, withoutDamage), manual: true } : raised, entries), base }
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
 * O veneno, a doença ou a maldição com estágios do texto da habilidade: "Saving Throw DC 28 Fortitude; Maximum Duration 6 rounds;
 * Stage 1 …". A CD também vem invertida ("Fortitude DC 26"). `null` = não tem estágios.
 */
export function monsterAffliction({ name, text, traits }: Pick<ScaledAbility, 'name' | 'text' | 'traits'>, level: number): PoisonDef | null {
    const starts: number[] = []
    for (const m of text.matchAll(/\bStage (\d+)/g)) if (Number(m[1]) === starts.length + 1) starts.push(m.index)
    if (!starts.length) return null
    const head = text.slice(0, starts[0])
    // Com maiúscula: "succeeds at a saving throw against this curse" é prosa. Sem o rótulo, o mestre preenche no diálogo.
    const saving = /Saving Throws?[\s:;]*([^;]*)/.exec(head)?.[1] ?? /^DC[^;]*/.exec(head)?.[0] ?? ''
    const dc = /DC\s*(\d+)/i.exec(saving)
    const save = /fortitude|reflex|will(?=\b|DC)/i.exec(saving)
    const field = (re: RegExp) => re.exec(head)?.[1].trim() || null
    const has = (trait: string) => traits.some(t => t.toLowerCase() === trait)
    return {
        name, level, traits: [...traits], virulent: has('virulent'),
        dc: dc ? Number(dc[1]) : null, save: save ? save[0].toLowerCase() as Save : null,
        onsetRaw: field(/\bOnset\s+([^;]+)/), maxDurationRaw: field(/\bMaximum Duration\s+([^;]+)/i),
        stages: parseStages(starts.map((from, i) => {
            const stage = text.slice(from, starts[i + 1]).replace(/^Stage \d+\s*:?\s*/, '').replace(/[;\s]+$/, '')
            // Depois da duração (ou, sem ela, da primeira frase) é regra à parte, não efeito do estágio.
            const end = /\([^()]*\b(?:round|minute|hour|day|week|month|year)s?\)/i.exec(stage)
            return end ? stage.slice(0, end.index + end[0].length) : stage.split(/\.\s+(?=[A-Z])/)[0]
        })),
    }
}

/**
 * A habilidade como efeito: a salvaguarda dita com a CD ("a DC 32 Will save"), quando há uma só. Frightful Presence vem só
 * com a CD e é Vontade. `level` = o do monstro, limite do incapacitation.
 */
export function monsterAbilityEffect(ability: Pick<ScaledAbility, 'name' | 'text' | 'traits'>, level: number, monster = '', withStrike = false): MonsterEffect {
    const affliction = monsterAffliction(ability, level)
    if (affliction) return { name: ability.name, notes: [], affliction, ...(affliction.save && affliction.dc ? { save: { key: affliction.save, dc: affliction.dc } } : {}) }
    const saves = new Map([...ability.text.matchAll(ANY_SAVE)].map(m => [`${m[1]} ${m[2].toLowerCase()}`, { key: m[2].toLowerCase() as Save, dc: Number(m[1]) }]))
    const fright = /^frightful presence$/i.test(ability.name.trim()) ? /\bDC\s*(\d+)/i.exec(ability.text) : null
    const save = saves.size === 1 ? [...saves.values()][0] : !saves.size && fright ? { key: 'will' as const, dc: Number(fright[1]) } : undefined
    const outcomes = save ? abilityOutcomes(ability.text, monster) ?? (!saves.size ? FRIGHTFUL : null) : null
    const unread = outcomes?.manual || !withStrike && !dealsDamage(outcomes) && !!ability.text.replace(TIME, ' ').match(NUMBERS)
    return {
        name: ability.name, notes: [], ...(save ? { save } : {}), ...(outcomes ? { outcomes } : {}), ...(save && unread ? { manual: true as const } : {}),
        ...(ability.traits.some(t => t.toLowerCase() === 'incapacitation') ? { incap: level } : {}),
    }
}

/** Monster Core pg. 359: a ficha traz só a CD. */
const FRIGHTFUL: Outcomes = {
    critSuccess: { conditions: [] }, success: { conditions: [{ id: 'frightened', value: 1 }] },
    fail: { conditions: [{ id: 'frightened', value: 2 }] }, critFail: { conditions: [{ id: 'frightened', value: 4 }] },
}

/** O Golpe que a habilidade manda dar e o que ele acrescenta. */
export const monsterAbilityStrike = (ability: Pick<ScaledAbility, 'text'>, monster: string, strikes: readonly ScaledStrike[]): AbilityStrike<ScaledStrike> | null =>
    abilityStrike(ability.text, monster, strikes.filter(rollableStrike))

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
    on: ReadonlySet<number>, missiles = 1, picked?: DamageType, english?: string, raises?: Heightened): MonsterCast | null {
    const cure = CURES[spell.name.trim().toLowerCase()]
    if (cure) {
        const healing = spellParts(spell, text, actions).all.filter(c => on.has(c.id) && !c.uncertain && c.kind === 'healing')
        if (!healing.length) return null
        return {
            name: spell.name, spell: true, type: cure, heal: { rank: spell.rank, actions }, maxTargets: healTargets(spell.name, actions),
            formulas: healing.map(c => formatValue(c.value)), notes: [`rank ${spell.rank}`, ...(actions ? [actionsNote(actions)] : [])],
            // Sem CD na ficha ainda cura; só o morto-vivo ferido vai à revisão.
            ...(spell.dc !== null ? { save: { key: 'fortitude' as const, dc: spell.dc } } : {}),
        }
    }
    const rule = TEXT_ATTACKS.has(spell.name.trim().toLowerCase()) ? TEXT_ATTACK : spellTargetRule(spell.name, spell.rank)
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
    const read = readSpell(spell, text, english, actions, on, raises)
    const outcomes = effectsOnly(read.outcomes)
    if (outcomes) cast.outcomes = outcomes
    if (english && read.left) cast.notes.push(CHECK_RAISED)
    if (rule.family === 'missiles') return mixed ? null : cast
    const attacks = rule.textTest === 'attack' || (text.traits ?? []).some(t => t.toLowerCase() === 'attack')
    if (attacks) return spell.attack === null ? null : { ...cast, attack: spell.attack }
    if (skipsSave(spell.name, actions)) return { ...cast, maxTargets: null }
    const choice = targetChoiceSaves(text.defense)
    const save = choice ? choice[0] : rule.textTest && rule.textTest !== 'attack' ? rule.textTest
        : isHarm(spell.name) ? 'fortitude' : basicDefense(text.defense)
    if (!save || spell.dc === null) return null
    if (isHarm(spell.name)) cast.notes.push(tr('só criaturas vivas; morto-vivo é curado', 'living creatures only; undead are healed'))
    return {
        ...cast, save: { key: save, dc: spell.dc, ...(choice ? { or: choice[1] } : {}) },
        maxTargets: isHarm(spell.name) ? (actions === 3 ? null : 1) : rule.family === 'area' || rule.family === 'chain' || rule.family === 'overlap' ? null : rule.max,
        ...(isHarm(spell.name) ? { heal: { rank: spell.rank, actions } } : {}),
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
export function monsterAbilityCast(ability: Pick<ScaledAbility, 'name' | 'text'>, monster = ''): MonsterCast | null {
    const saves = [...ability.text.matchAll(SAVE)]
    if (!saves.length || new Set(saves.map(m => `${m[1]} ${m[2].toLowerCase()}`)).size !== 1) return null
    const sentences = ability.text.split(/(?<=[.;])\s+(?=[A-Z])/)
    const at = sentences.findIndex(s => s.search(SAVE) >= 0)
    const inSave = sentences[at].replace(TIME, ' ').match(NUMBERS)
    const damage = onlyDamage(sentences[at]) ?? (!inSave && at > 0 ? onlyDamage(sentences[at - 1]) : null)
    if (!damage) return null
    const outcomes = effectsOnly(abilityOutcomes(ability.text, monster))
    return {
        name: ability.name, ...(outcomes ? { outcomes } : {}), ...damage, maxTargets: null,
        save: { key: saves[0][2].toLowerCase() as Save, dc: Number(saves[0][1]) },
        notes: [
            ...(/\bpersistent\b/i.test(ability.text) && !DEGREES.some(d => outcomes?.[d]?.persistent) ? [tr('persistente à parte', 'persistent damage separately')] : []),
            ...(/\bcan(?:'|’)t [^.]*\b(?:again|for \d)/i.test(ability.text) ? [tr('tem recarga', 'has a recharge')] : []),
        ],
    }
}

/**
 * As opções roláveis de uma habilidade. Tropa ("The damage depends on the number of actions" e uma fórmula por quantidade
 * no fim, em ordem crescente) dá uma opção por quantidade de ações.
 */
export function monsterAbilityCasts(ability: Pick<ScaledAbility, 'name' | 'text' | 'actions'>, monster = ''): MonsterCast[] {
    const depends = /\bdamage(?: dealt)? depends on the number of actions\b[^.]*\./i.exec(ability.text)
    if (!depends) return [monsterAbilityCast(ability, monster)].filter(c => c !== null)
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

/** Um jeito de usar a habilidade: o sopro de ácido ou o de gás, ou o tipo de dano do sopro. */
export interface AbilityMode { label: string; ability: ScaledAbility }

const MODE = /(?:^|(?<=[.)\s]))([A-Z][\w'’-]*(?:\s+[A-Z][\w'’-]*){0,3})\s+\(([a-z]+(?:,\s*[a-z][a-z ]*)*)\);?\s+(?=[A-Z])/g
const TYPE_SAVE = new RegExp(String.raw`\b((?:${TYPES})(?:(?:,\s*or\s+|,\s*|\s+or\s+)(?:${TYPES}))*)\s+\((Fortitude|Reflex|Will)\)`, 'gi')

/** As magias que um sopro cita pelo nome, com o texto da AON (Laughing Fit, Player Core pg. 340; Grease, pg. 333). */
const LAUGHING = /This has the effect of laughing fit \(Will DC (\d+)\) with a duration of 1 round\./i
const LAUGHING_FIT = 'Each creature in the area must attempt a DC $1 Will save. Critical Success: The creature is unaffected. Success: The creature can\'t use reactions for 1 round. '
    + 'Failure: The creature is slowed 1 for 1 round and can\'t use reactions. Critical Failure: As failure, and the creature falls prone and can\'t use actions or reactions for 1 round. '
const GREASE = /\.?\s*Slippery Puddle (The dragon [^.]*\.) This creates a 15-foot burst with the area effect of grease \(DC (\d+)\)\./i
const GREASED = ' Slippery Puddle (water); $1 Each creature in the 15-foot burst must succeed at a DC $2 Reflex save or fall prone.'

/**
 * "The dragon breathes in one of two ways. Acid (…); … Slowing Gas (…); …" e "9d6 damage (DC 26 basic save of a type
 * indicated below) … 60-foot line of acid (Reflex)": cada opção vira uma habilidade inteira. Vazio = um modo só.
 */
export function abilityModes(ability: ScaledAbility, others: readonly ScaledAbility[] = []): AbilityMode[] {
    // Restos de marcação da AON (`2297"basic"`) e o sopro do Mocking Dragon, que só cita as magias.
    const text = ability.text.replace(/\b\d+"(basic)"/gi, '$1').replace(LAUGHING, LAUGHING_FIT).replace(GREASE, GREASED)
    const recharge = /[^.]*\bcan(?:'|’)t use [^.]*\bagain\b[^.]*\./i.exec(text)?.[0].trim() ?? ''
    const mode = (label: string, said: string, traits: string[] = []): AbilityMode =>
        ({ label, ability: { ...ability, name: `${ability.name} · ${label}`, text: `${said} ${recharge}`.trim(), traits: [...ability.traits, ...traits] } })
    if (/\bin one of (?:two|three|four|five) ways\b/i.test(text)) {
        const found = [...text.matchAll(MODE)]
        return found.length < 2 ? [] : found.map((m, i) => mode(m[1], text.slice(m.index + m[0].length, found[i + 1]?.index).trim(), m[2].split(/,\s*/)))
    }
    const dc = /\bDC\s*(\d+)\s+basic sav(?:e|ing throw)\b(?!\s*\))/i.exec(text)?.[1]
    const formula = new RegExp(String.raw`\bdeals\s+(${DICE})\s+damage\b`, 'i').exec(text)?.[1]
    if (!dc || !formula) return []
    const options = new Map<string, AbilityMode>()
    // No Dracolisk, cada cor virou uma "habilidade" ao lado ("Black: 60-foot line of acid (Reflex)").
    const colors = others.filter(o => /^\d+-foot (?:line|cone) of [^.]*\((?:Reflex|Fortitude|Will)\)/i.test(o.text)).map(o => o.text)
    for (const [, list, save] of [text, ...colors].join(' ').matchAll(TYPE_SAVE)) for (const raw of list.toLowerCase().split(/,\s*or\s+|,\s*|\s+or\s+/)) {
        const type = canonicalDamageType(raw)
        if (type) options.set(type + save, mode(damageTypeLabel(type), `It deals ${formula} ${raw} damage (DC ${dc} basic ${save} save).`))
    }
    return options.size > 1 ? [...options.values()] : []
}

/** As condições do monstro (Amedrontado, Estupefato) no ataque mágico e na CD. */
export const withCastModifiers = <T extends MonsterCast | MonsterEffect>(cast: T, mods: Pick<ConditionModifiers, 'total'>): T => ({
    ...cast,
    ...(cast.attack !== undefined ? { attack: cast.attack + mods.total.attackSpell } : {}),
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
        ...(cast.outcomes ? { after: cast.attack === undefined ? { save: cast.outcomes }
            : { hit: cast.outcomes.success, crit: cast.outcomes.critSuccess ?? cast.outcomes.success } } : {}),
        sub: [...cast.notes, tr('confira efeitos extras na ficha', 'check extra effects on the sheet')].join(' · '),
        targeting: { combatId, ids, ...(split ? { types: cast.types } : { damageType: cast.type }), ...(cast.review ? { review: true as const } : {}), ...(cast.save ? { save: cast.save.key, dc: cast.save.dc } : {}), ...(cast.heal ? { heal: healBranches(cast.name, cast.heal.rank, cast.heal.actions, total) } : {}), ...(cast.chain ? { chain: true as const } : {}),
            ...(cast.attack !== undefined && cast.offGuard ? { offGuard: [true] } : {}) },
        ...(cast.attack !== undefined ? { check: { d20, mod: cast.attack, total: d20 + cast.attack, parts: [], mythic: false } } : {}),
        damage: {
            total, ...(cast.save && !cast.heal ? { basic: true } : {}),
            parts: split ? rolls.map((r, i) => ({ label: `${cast.formulas[i]} · ${rollMemorial(r.roll!)}`, total: r.roll!.total, flat: r.roll!.flat,
                dice: r.roll!.rolls.map(value => ({ faces: r.faces, value })) }))
                : [{ label: cast.formulas.join(' + ') + ' · ' + rollMemorial({ total, rolls: dice.map(d => d.value), flat }), total, flat, dice }],
        },
    }
}

/**
 * O alvo escolhe a salvaguarda: cada um usa a de maior bônus. O dano é um só, então quem usa a outra recebe a MESMA rolagem,
 * num cartão à parte (um cartão diz uma salvaguarda só).
 */
export function splitByChoice(proposal: DamageProposal, or: Save | undefined, bonus: (id: string, key: Save) => number | null): DamageProposal[] {
    const t = proposal.targeting
    if (!or || !t?.save) return [proposal]
    const other = t.ids.filter(id => (bonus(id, or) ?? -Infinity) > (bonus(id, t.save!) ?? -Infinity))
    const first = t.ids.filter(id => !other.includes(id))
    return [
        ...(first.length ? [{ ...proposal, targeting: { ...t, ids: first } }] : []),
        ...(other.length ? [{ ...proposal, ...(first.length ? { id: crypto.randomUUID() } : {}), targeting: { ...t, ids: other, save: or } }] : []),
    ]
}

/** O dano que já vem escrito para o mestre rolar: o único dado de dano do texto, quando o app não sabe quando ele cai. */
export function handDamage(spell: MonsterSpell, text: SpellDescription, actions: number | null): Array<{ formula: string; type: DamageType }> {
    return spellParts(spell, text, actions).all.filter(c => c.kind === 'damage' && !c.persistent && !c.uncertain)
        .map(c => ({ formula: formatValue(c.value), type: typeOf(c) ?? 'untyped' }))
}

/**
 * A saída de toda magia que o app não resolve inteira (Wall of Fire, Black Tentacles, Chill Touch): o mestre confirma a fórmula, o tipo e,
 * se houver, a salvaguarda, que vale como básica. `null` = fórmula ilegível.
 */
export function handCast(spell: MonsterSpell, formula: string, type: DamageType, save?: { key: Save; dc: number }, outcomes?: Outcomes): MonsterCast | null {
    const read = parseFormula(formula)
    if (!read || read.times || (!read.count || !read.faces) && read.flat <= 0) return null
    const effects = save ? effectsOnly(outcomes ?? null) : null
    return { name: spell.name, spell: true, formulas: [formula.replace(/\s+/g, '')], type, maxTargets: null, notes: [`rank ${spell.rank}`],
        ...(save ? { save } : {}), ...(effects ? { outcomes: effects } : {}) }
}
