// Magias e habilidades de monstro como proposta de dano PRIVADA do mestre. Nada daqui vai ao feed antes de aplicado
// (`monsterFeedRoll`), e nada se aplica sozinho: tudo abre no diálogo de dano. O que não dá para ler com segurança
// (dois tipos, dano por grau, salvaguarda não básica) fica fora da lista e segue pelo dano manual.
import type { SpellDescription } from '../../pathbuilder/types'
import type { CastFamily } from '../../dice/castPlan'
import { basicDefense, type Targeting } from '../../dice/targeting'
import { spellTargetRule } from '../../dice/spellRules'
import { tr } from '../../i18n'
import { actionRange, variantFor } from '../character-viewer/actionVariants'
import { defaultParts, skipsSave } from '../character-viewer/castParts'
import { damageComponents, formatValue, scaleSpell, type ScaledComponent } from '../character-viewer/heightening'
import type { ScaledAbility, ScaledSpellBlock } from '../monster-scaler/types'
import { DAMAGE_TYPES, type DamageType } from './defenses'
import { parseFormula, rollFormulaDetailed, rollMemorial } from './dice'
import type { DamageProposal } from './monsterAttack'

type Save = NonNullable<Targeting['save']>

/** Uma ação pronta para rolar: ou ataque, ou salvaguarda básica, ou acerto sozinho (sem nenhum dos dois). */
export interface MonsterCast {
    name: string
    /** Fórmulas somadas, todas do mesmo tipo. */
    formulas: string[]
    type: DamageType
    attack?: number
    save?: { key: Save; dc: number }
    chain?: true
    /** null = sem limite de alvos. */
    maxTargets: number | null
    notes: string[]
}

export interface MonsterSpell { name: string; rank: number; dc: number | null; attack: number | null }

const DAMAGE_FAMILIES: ReadonlySet<CastFamily> = new Set(['single', 'rays', 'missiles', 'list', 'area', 'chain'])
const isHarm = (name: string) => name.trim().toLowerCase() === 'harm'

/** As magias da ficha que podem virar proposta de dano. Constante, ritual e grupo sem rank lido ficam de fora. */
export function monsterSpells(blocks: readonly ScaledSpellBlock[]): MonsterSpell[] {
    const seen = new Set<string>()
    return blocks.filter(b => b.kind !== 'ritual' && (b.dc !== null || b.attack !== null)).flatMap(b => b.groups
        .filter(g => g.kind !== 'constant' && !g.label && g.rank > 0)
        .flatMap(g => g.spells.flatMap(({ name }) => {
            const rule = spellTargetRule(name, g.rank)
            if (!rule || !(DAMAGE_FAMILIES.has(rule.family) || isHarm(name))) return []
            const key = [name.toLowerCase(), g.rank, b.dc, b.attack].join('|')
            if (seen.has(key)) return []
            seen.add(key)
            return [{ name, rank: g.rank, dc: b.dc, attack: b.attack }]
        })))
}

const actionsNote = (n: number) => (n === 1 ? tr('1 ação', '1 action') : tr(`${n} ações`, `${n} actions`))
// O Remaster só renomeou estes dois; alinhamento (bem, mal…) não tem equivalente e fica com o mestre.
const RENAMED: Record<string, DamageType> = { positive: 'vitality', negative: 'void' }
const canonicalType = (t: string): DamageType | undefined => RENAMED[t] ?? DAMAGE_TYPES.find(d => d === t)

/** Componentes que a magia oferece neste rank e número de ações; o mestre pode trocar os ligados. */
export function spellParts(spell: MonsterSpell, text: SpellDescription, actions: number | null): { all: ScaledComponent[]; on: Set<number> } {
    const variant = actions != null ? variantFor(spell.name, spell.rank, actions) : null
    const scaled = scaleSpell(text, spell.rank)
    const all = variant?.missiles ? [variant.missiles.each] : variant?.components ?? (scaled ? damageComponents(scaled) : [])
    return { all, on: defaultParts(spell.name, all, actions) }
}

/** Quantos projéteis a magia dá com estas ações (Force Barrage); 0 = não é de projéteis. */
export const missileCount = (spell: MonsterSpell, actions: number | null): number =>
    (actions != null ? variantFor(spell.name, spell.rank, actions)?.missiles?.count : 0) ?? 0

/**
 * O tipo do dano ligado: um só, uma escolha (Telekinetic Projectile: contundente, perfurante OU cortante) ou, sem tipo
 * no texto, "sem tipo". Lista vazia = parcelas de tipos diferentes, que o diálogo de um tipo só não resolve.
 */
export function damageTypes(chosen: readonly ScaledComponent[]): DamageType[] {
    const lists = new Set(chosen.map(c => c.types.join('|')))
    if (lists.size !== 1) return []
    const types = chosen[0].types.map(canonicalType)
    return !types.length ? ['untyped'] : types.every(t => t !== undefined) ? types : []
}

/** null = não dá para montar com segurança (dois tipos, sem dano, defesa ambígua, falta a CD ou o ataque). */
export function monsterSpellCast(spell: MonsterSpell, text: SpellDescription, actions: number | null,
    on: ReadonlySet<number>, missiles = 1, picked?: DamageType): MonsterCast | null {
    const rule = spellTargetRule(spell.name, spell.rank)
    if (!rule) return null
    const chosen = spellParts(spell, text, actions).all.filter(c => on.has(c.id) && !c.uncertain && !c.persistent)
    if (!chosen.length || chosen.some(c => c.kind !== 'damage')) return null
    const types = damageTypes(chosen)
    const type = types.find(t => t === picked) ?? types[0]
    if (!type) return null
    const range = actionRange(text.actions)
    const count = missileCount(spell, actions)
    const each = chosen.map(c => formatValue(c.value))
    const cast: MonsterCast = {
        name: spell.name, type, maxTargets: 1,
        formulas: count ? Array.from({ length: Math.min(count, Math.max(1, missiles)) }, () => each).flat() : each,
        notes: [`rank ${spell.rank}`, ...(range && actions ? [actionsNote(actions)] : [])],
    }
    if (rule.family === 'missiles') return cast
    const attacks = rule.textTest === 'attack' || (text.traits ?? []).some(t => t.toLowerCase() === 'attack')
    if (attacks) return spell.attack === null ? null : { ...cast, attack: spell.attack }
    if (skipsSave(spell.name, actions)) return { ...cast, maxTargets: null }
    const save = rule.textTest && rule.textTest !== 'attack' ? rule.textTest
        : isHarm(spell.name) ? 'fortitude' : basicDefense(text.defense)
    if (!save || spell.dc === null) return null
    if (isHarm(spell.name)) cast.notes.push(tr('só criaturas vivas; morto-vivo é curado', 'living creatures only; undead are healed'))
    return {
        ...cast, save: { key: save, dc: spell.dc },
        maxTargets: isHarm(spell.name) ? (actions === 3 ? null : 1) : rule.family === 'area' || rule.family === 'chain' ? null : rule.max,
        ...(rule.family === 'chain' ? { chain: true as const } : {}),
    }
}

const TYPES = [...DAMAGE_TYPES.filter(t => t !== 'untyped' && t !== 'precision'), ...Object.keys(RENAMED)].join('|')
const DICE = String.raw`\d+\s*d\s*\d+(?:\s*[+-]\s*\d+)?`
const TYPED = new RegExp(String.raw`(${DICE})\s+(${TYPES})\s+damage\b`, 'i')
const PERSISTENT = new RegExp(String.raw`(?:${DICE}|\b\d+)\s+persistent\b|\bpersistent\s+(?:\w+\s+)?damage`, 'gi')
const NUMBERS = new RegExp(String.raw`${DICE}|\b\d+\s+(?:(?:${TYPES})\s+)?damage\b`, 'gi')
const TIME = /\b\d+d\d+\s+(?:rounds?|minutes?|hours?|days?|weeks?)\b/gi
const SAVE = /\bDC\s*(\d+)\s+basic\s+(Reflex|Fortitude|Will)\b/gi

/** O único dano tipado da frase, ou null se não houver ou houver mais de um número de dano. */
function onlyDamage(sentence: string): { formula: string; type: DamageType } | null {
    const text = sentence.replace(PERSISTENT, ' ').replace(TIME, ' ')
    const hit = TYPED.exec(text)
    if (!hit || (text.match(NUMBERS) ?? []).length !== 1) return null
    // "damage depends on", "4d6 fire damage or cold damage": o número ou o tipo é escolha.
    if (/^\s*(?:or|,\s*(?:or|plus)|per|for (?:each|every))\b/i.test(text.slice(hit.index + hit[0].length))) return null
    const type = hit[2].toLowerCase()
    return { formula: hit[1].replace(/\s+/g, ''), type: RENAMED[type] ?? type as DamageType }
}

/**
 * Habilidade com um dano só e uma salvaguarda básica só ("deals 15d6 fire damage in a 50-foot cone (DC 36 basic Reflex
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
        name: ability.name, formulas: [damage.formula], type: damage.type, maxTargets: null,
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

/** Rola o dano (e o d20, se for ataque) na prévia privada. */
export function castProposal(combatId: string, by: string, cast: MonsterCast, ids: string[]): DamageProposal | null {
    if (!ids.length || (cast.maxTargets !== null && ids.length > cast.maxTargets)) return null
    const rolls = cast.formulas.map(formula => ({ faces: parseFormula(formula)?.faces ?? 0, roll: rollFormulaDetailed(formula) }))
    if (!rolls.length || rolls.some(r => !r.roll)) return null
    const dice = rolls.flatMap(r => r.roll!.rolls.map(value => ({ faces: r.faces, value })))
    const flat = rolls.reduce((n, r) => n + r.roll!.flat, 0)
    const total = Math.max(1, dice.reduce((n, d) => n + d.value, flat))
    const d20 = 1 + Math.floor(Math.random() * 20)
    return {
        id: crypto.randomUUID(), by, title: cast.name, damageType: cast.type,
        sub: [...cast.notes, tr('confira efeitos extras na ficha', 'check extra effects on the sheet')].join(' · '),
        targeting: { combatId, ids, ...(cast.save ? { save: cast.save.key, dc: cast.save.dc } : {}), ...(cast.chain ? { chain: true as const } : {}) },
        ...(cast.attack !== undefined ? { check: { d20, mod: cast.attack, total: d20 + cast.attack, parts: [], mythic: false } } : {}),
        damage: {
            total, ...(cast.save ? { basic: true } : {}),
            parts: [{ label: cast.formulas.join(' + ') + ' · ' + rollMemorial({ total, rolls: dice.map(d => d.value), flat }), total, flat, dice }],
        },
    }
}
