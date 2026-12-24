// Monta a rolagem que vai para a mesa a partir da conta já feita — teste
// (`checks.ts`), Golpe (`strikes.ts`) ou magia (`heightening.ts`).
//
// Puro de propósito: a página só decide QUANDO rolar, e o `check-rolls.mjs`
// confere estas funções com os mesmos números da ficha. A regra que vale para
// todas: o memorial (`check.parts`) soma EXATAMENTE o modificador rolado — a
// mesa confere a conta parcela por parcela.

import { translateDamageType } from '../transformation-statblock/i18n'
import type { BuildInfo, SpellCaster } from '../../pathbuilder/types'
import { CAMPAIGN_PRESETS } from './campaignPresets'
import { charSlug } from './charId'
import { abilityMod, ABILITY_LABELS, isMythicMagicCaster, MYTHIC_PROFICIENCY_BONUS, mythicProficiencyDelta, proficiencyLabel, type AbilityKey } from './helpers'
import { conditionParts, type CheckPart } from './checks'
import type { ConditionModifiers } from './conditions'
import type { DescriptionRequest } from './components/DescriptionContent'
import type { TableShare } from '../../services/tableShare'
import { rollDie, rollGroups, type DiceExpr, type RolledExpr } from '../../dice/roll'
import { addCritMath, newRollId, type RolledPart, type TableRoll } from '../../dice/tableRoll'
import { rollStrikeDamage, type DamageRoll, type Strike, type StrikePlan } from './strikes'
import { componentLabel, type ScaledComponent } from './heightening'
import { DEGREE_LABEL, GODLESS_HEALING_BONUS, treatWoundsOutcome, type Degree, type TreatVariant, type TreatWoundsOption } from './treatWounds'
import { tr } from '../../i18n'

/** Quem rola: o nome curto da mesa, o slug e a cor dos dados. */
export interface RollerIdentity {
    by: string
    slug: string
    color: string
}

/** Cores de dado legíveis no cartão escuro — sem o preto e o branco do mapa. */
const DIE_COLORS = ['#E0531F', '#3FA9F5', '#6BBF3A', '#9B59D0', '#F2D04B', '#FF6FB5', '#7DF9FF', '#C8A951']

export function rollerIdentity(build: BuildInfo): RollerIdentity {
    const slug = charSlug(build)
    const preset = CAMPAIGN_PRESETS.find((p) => p.sheetName === build.name)
    // "Brukuthur, The Barbarian Android" → "Brukuthur": o nome da mesa, não o do Pathbuilder.
    const by = preset?.name ?? build.name.split(',')[0].trim()
    let hash = 0
    for (const ch of slug) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0
    return { by, slug, color: DIE_COLORS[hash % DIE_COLORS.length] }
}

/**
 * A regra aberta no drawer, como referência para a mesa (`services/tableShare.ts`):
 * tipo, nome e rank. Da magia vai a CD e o ataque de quem conjura, sem a conta.
 */
export function shareRule(who: RollerIdentity, req: DescriptionRequest): TableShare {
    const share: TableShare = {
        id: newRollId(),
        at: Date.now(),
        by: who.by,
        slug: who.slug,
        color: who.color,
        type: req.type,
        name: req.name,
    }
    if ((req.type === 'feat' || req.type === 'spell') && req.level != null) share.level = req.level
    if (req.type === 'spell' && req.caster) {
        const { name, dc, attack, tradition } = req.caster
        share.caster = { name, dc, attack, tradition }
    }
    return share
}

const sum = (parts: CheckPart[]) => parts.reduce((s, p) => s + p.value, 0)

/** A parcela que troca a proficiência pela mítica (o delta, não +10 por cima). */
export const mythicPart = (delta: number): CheckPart => ({ label: tr('✦ proficiência mítica', '✦ mythic proficiency'), value: delta, kind: 'mythic' })

const toPart = (label: string, r: RolledExpr, persistent = false): RolledPart => ({
    label,
    dice: r.dice,
    flat: r.flat,
    total: r.total,
    ...(persistent ? { persistent: true } : {}),
})

/** O feed aceita até 8 parcelas de dano por rolagem (ou por raio); passando disso ele recusa a rolagem inteira. */
export const MAX_DAMAGE_PARTS = 8

/**
 * Cabe nas 8 parcelas: junta as últimas parcelas imediatas (nunca a primeira, que é a da arma/magia, nem as
 * persistentes, que ficam fora do total) duas a duas até caber. Os dados e o fixo vão juntos, então dados + fixo
 * = total continua fechando nos validadores.
 */
export function fitParts(parts: RolledPart[], max = MAX_DAMAGE_PARTS): RolledPart[] {
    const out = [...parts]
    while (out.length > max) {
        const idx = out.map((p, i) => (i > 0 && !p.persistent ? i : -1)).filter((i) => i >= 0)
        if (idx.length < 2) return out.slice(0, max)
        const [a, b] = idx.slice(-2)
        const pa = out[a], pb = out[b]
        const merged: RolledPart = { label: `${pa.label} + ${pb.label}`.slice(0, 80), dice: [...pa.dice, ...pb.dice], flat: pa.flat + pb.flat, total: pa.total + pb.total }
        out.splice(b, 1)
        out[a] = merged
    }
    return out
}

const CANONICAL_TYPES = ['bludgeoning', 'piercing', 'slashing', 'acid', 'cold', 'electricity', 'fire', 'sonic', 'force', 'vitality', 'void', 'spirit', 'mental', 'poison', 'bleed', 'precision', 'untyped']
const CANONICAL_TYPE = new RegExp(`^(${CANONICAL_TYPES.join('|')})$`)

/**
 * O tipo canônico de cada parcela que `spellDamage` vai rolar, na mesma ordem e com as mesmas junções de `fitParts`.
 * Tipo duplo ("cortante/perfurante") ou parcela juntada de tipos diferentes fica '' (o mestre confere).
 * O extra do jogador soma à parcela de dano e herda o tipo dela.
 */
export function partTypes(components: ScaledComponent[], extraType?: string): string[] {
    const fake = components.map((c): RolledPart => {
        const type = c.types.length === 1 ? (c.types[0] === 'extra' ? extraType ?? '' : c.types[0]) : ''
        return { label: c.kind === 'damage' && CANONICAL_TYPE.test(type) ? type : '', dice: [], flat: 0, total: 0, persistent: c.persistent }
    })
    return fitParts(fake).map((p) => {
        const set = new Set(p.label.split(' + '))
        return set.size === 1 ? [...set][0] : ''
    })
}

/** O tipo canônico do dano de um Golpe pelo rótulo da ficha, nas duas línguas ("sônico" → sonic). Tipo à escolha não tem um só. */
export const strikeType = (label: string): string | undefined => {
    const text = label.trim().toLowerCase()
    return CANONICAL_TYPES.find((t) => t === text || translateDamageType(t).toLowerCase() === text)
}

/**
 * O tipo canônico de cada parcela do Golpe (`rollStrikeDamage` + `fitParts`): a arma e cada dano extra ligado.
 * Precisão é do mesmo tipo do ataque que ela aumenta (AON 2301). Arma de tipo duplo ou desconhecido fica ''.
 */
export function strikePartTypes(weaponType: string | undefined, extras: ReadonlyArray<{ type: string; precision: boolean; persistent: boolean }>): string[] {
    const weapon = weaponType && CANONICAL_TYPE.test(weaponType) ? weaponType : ''
    const fake: RolledPart[] = [{ label: weapon, dice: [], flat: 0, total: 0 },
        ...extras.map((e): RolledPart => {
            const type = e.precision ? weapon : e.type.toLowerCase()
            return { label: CANONICAL_TYPE.test(type) ? type : '', dice: [], flat: 0, total: 0, persistent: e.persistent }
        })]
    return fitParts(fake).map((p) => {
        const set = new Set(p.label.split(' + '))
        return set.size === 1 ? [...set][0] : ''
    })
}

function d20Check(parts: CheckPart[], mythic: boolean): NonNullable<TableRoll['check']> {
    const d20 = rollDie(20)
    const mod = sum(parts)
    return { d20, mod, total: d20 + mod, mythic, parts: parts.map(({ label, value }) => ({ label, value })) }
}

const base = (who: RollerIdentity, title: string, sub?: string): TableRoll => ({
    id: newRollId(),
    at: Date.now(),
    by: who.by,
    slug: who.slug,
    color: who.color,
    title,
    ...(sub ? { sub } : {}),
})

/**
 * Teste de d20: salvaguarda, Percepção, perícia, ataque de magia. `parts` é o
 * memorial já com o ajuste; `mythicDelta` (quando rolado no mítico) entra como
 * mais uma parcela.
 */
export function checkRoll(
    who: RollerIdentity,
    title: string,
    parts: CheckPart[],
    mythicDelta: number | null,
    sub?: string,
    initiative = false,
): TableRoll {
    const all = mythicDelta != null ? [...parts, mythicPart(mythicDelta)] : parts
    return { ...base(who, title, sub), check: d20Check(all, mythicDelta != null), ...(initiative ? { initiative: true as const } : {}) }
}

/**
 * Scrap Shot (Miranda's Arm): ataque de magia com a relíquia + `dice`d6 perfurante. Dobra no crítico,
 * como todo dano rolado. `attackParts` já leva o ataque de magia, o +1 contra metal e o MAP.
 */
export function scrapShotRoll(who: RollerIdentity, title: string, attackParts: CheckPart[], dice: number, sub?: string, note?: string): TableRoll {
    const rolled = rollGroups([{ count: dice, faces: 6 }], 0)
    const total = Math.max(1, rolled.total)
    return {
        ...base(who, title, sub),
        check: d20Check(attackParts, false),
        damage: {
            parts: [toPart(tr('perfurante', 'piercing'), rolled)],
            total,
            crit: { total: 2 * total, note: `2 × ${total} = ${2 * total}` },
        },
        ...(note ? { note } : {}),
    }
}

/**
 * O crítico de um Golpe com o quanto é de cada parcela: as extras dobram, e a da arma leva o resto (fatal, deadly, o +2 por
 * dado do grupo Pick). Efeito
 * de crítico com dano de outro tipo não tem parcela onde entrar: aí vai só o total, e o mestre confere.
 */
function strikeCrit(plan: StrikePlan, parts: RolledPart[], crit: DamageRoll['crit']): NonNullable<NonNullable<TableRoll['damage']>['crit']> {
    const base = { total: crit.total, note: crit.note, ...(crit.persistent.length ? { persistent: crit.persistent } : {}) }
    if (plan.critEffects.some((c) => c.source !== 'spec' && c.damage && !c.damage.persistent && c.damage.to !== 'armor')) return base
    const share = parts.map((p, i) => (i === 0 || p.persistent ? 0 : 2 * p.total))
    share[0] = crit.total - share.reduce((s, n) => s + n, 0)
    return share.every((n) => n >= 0) ? { ...base, parts: share } : base
}

/**
 * Flurry of Blows: dois Golpes numa rolagem só (um bloco por Golpe, cada um com o d20 e o dano), no
 * formato `rays`. O 2º plano já vem com o MAP um degrau acima. A mesa vê o total dos dois no fim.
 */
export function flurryRoll(who: RollerIdentity, strike: Strike, plans: [StrikePlan, StrikePlan], sub?: string, note?: string): TableRoll {
    const rays = plans.map((plan) => {
        const dmg = rollStrikeDamage(plan, strike.damageType)
        const parts = fitParts(dmg.parts.map((p) => toPart(p.label, p.rolled, p.persistent)))
        return {
            check: d20Check(plan.attackParts, false),
            damage: {
                parts,
                total: dmg.total,
                crit: strikeCrit(plan, parts, dmg.crit),
            },
        }
    })
    return { ...base(who, `Flurry of Blows — ${strike.label ?? strike.name}`, strikeSub(strike, sub)), rays, ...(note ? { note } : {}) }
}

/** Uso de um poder que não rola nada (dádiva de relíquia): o cartão da mesa mostra o que foi usado e o que custou. */
export function powerUseRoll(who: RollerIdentity, title: string, text: string, sub?: string, note?: string, desc?: string): TableRoll {
    return { ...base(who, title, sub), use: { text, ...(desc ? { desc } : {}) }, ...(note ? { note } : {}) }
}

/** Uma cura que é ação do personagem (Searing Restoration, Healer's Touch): dados rolados, sem teste de d20. */
export function healRoll(who: RollerIdentity, title: string, label: string, rolled: RolledExpr, sub?: string, note?: string): TableRoll {
    return { ...base(who, title, sub), free: toPart(label, rolled), ...(note ? { note } : {}) }
}

/**
 * Assurance: o jogador abre mão de rolar e fica com 10 + proficiência, sem nenhum outro bônus.
 * O d20 é o 10 fixo e o modificador é só a proficiência, então dado + modificador = total fecha
 * como em qualquer teste (e o servidor aceita). Não há natural 20 nem 1, e o ✦ não se aplica.
 */
export function assuranceRoll(who: RollerIdentity, title: string, proficiency: number, sub?: string): TableRoll {
    const parts = [{ label: tr('Assurance: 10 + proficiência', 'Assurance: 10 + proficiency'), value: proficiency }]
    return {
        ...base(who, title, sub),
        check: { d20: 10, mod: proficiency, total: 10 + proficiency, mythic: false, parts },
    }
}

/** O `sub` de um Golpe: o nome completo da arma (quando tem apelido) e o que a rolagem já diz. */
const strikeSub = (strike: Strike, sub?: string): string | undefined =>
    [strike.detail, sub].filter(Boolean).join(' · ') || undefined

/** Golpe: o ataque e o dano saem juntos, com o crítico já montado. */
export function strikeRoll(
    who: RollerIdentity,
    strike: Strike,
    plan: StrikePlan,
    mythicDelta: number | null,
    sub?: string,
): TableRoll {
    const attackParts = mythicDelta != null ? [...plan.attackParts, mythicPart(mythicDelta)] : plan.attackParts
    const dmg = rollStrikeDamage(plan, strike.damageType)
    const parts = fitParts(dmg.parts.map((p) => toPart(p.label, p.rolled, p.persistent)))
    return {
        ...base(who, tr(`Golpe — ${strike.label ?? strike.name}`, `Strike — ${strike.label ?? strike.name}`), strikeSub(strike, sub)),
        check: d20Check(attackParts, mythicDelta != null),
        damage: {
            parts,
            total: dmg.total,
            crit: strikeCrit(plan, parts, dmg.crit),
        },
    }
}

/**
 * A explosão do Fiery Rebirth: fogo em quem está adjacente, Reflexos básico
 * contra a CD de classe. Dano fixo (2 × nível), então não há dado a rolar.
 */
export function fieryRebirthRoll(who: RollerIdentity, damage: number, dc: number): TableRoll {
    const roll = base(who, 'Fiery Rebirth', tr(`Reflexos básico · CD ${dc}`, `Basic Reflex · DC ${dc}`))
    roll.damage = {
        parts: [{ label: tr('fogo (adjacentes)', 'fire (adjacent)'), dice: [], flat: damage, total: damage }],
        total: damage,
        basic: true,
    }
    return roll
}

/**
 * O veneno simples do Poison Weapon (1d4 de veneno, 2d4 com o Improved) entra no
 * Golpe como parcela à parte. NÃO dobra no crítico: o veneno é efeito da injeção,
 * não dano do Golpe — e sem salvaguarda. Vale se o Golpe acertar; a mesa decide.
 */
export function withSimplePoison(roll: TableRoll, dice: { count: number; faces: number }): TableRoll {
    if (!roll.damage) return roll
    const rolled = rollGroups([dice])
    const label = tr(`veneno simples (${dice.count}d${dice.faces})`, `simple poison (${dice.count}d${dice.faces})`)
    const dmg = roll.damage
    const parts = fitParts([...dmg.parts, toPart(label, rolled)])
    const share = dmg.crit?.parts && parts.length === dmg.parts.length + 1 ? { parts: [...dmg.crit.parts, rolled.total] } : {}
    const lasting = dmg.crit?.persistent ? { persistent: dmg.crit.persistent } : {}
    return {
        ...roll,
        damage: {
            ...dmg,
            parts,
            total: dmg.total + rolled.total,
            ...(dmg.crit
                ? { crit: { ...lasting, ...share, total: dmg.crit.total + rolled.total, note: addCritMath(dmg.crit.note, tr(` + veneno ${rolled.total} (não dobra) = ${dmg.crit.total + rolled.total}`, ` + poison ${rolled.total} (not doubled) = ${dmg.crit.total + rolled.total}`)) } }
                : {}),
        },
    }
}

/** A magia que entra no Golpe do Spellstrike. */
export interface SpellstrikeInput {
    name: string
    /** Dano escolhido, já no rank em que a magia entra. */
    components: ScaledComponent[]
    /** Ataque de magia: usa o resultado do Golpe e dobra no crítico. Salvaguarda: não dobra. */
    usesAttack: boolean
}

/**
 * Spellstrike: o Golpe e a magia numa rolagem só. O ataque é o do Golpe; o dano
 * soma os dois (para resistências e fraquezas é um dano só). No crítico a magia
 * de ATAQUE dobra junto; a de salvaguarda fica como está, porque o alvo faz a
 * própria salvaguarda e o crítico do Golpe não a muda.
 */
export function spellstrikeRoll(
    who: RollerIdentity,
    strike: Strike,
    plan: StrikePlan,
    mythicDelta: number | null,
    sub: string | undefined,
    spell: SpellstrikeInput,
): TableRoll {
    const roll = strikeRoll(who, strike, plan, mythicDelta, sub)
    roll.title = `Spellstrike — ${strike.label ?? strike.name} + ${spell.name}`
    const parts = spell.components.map((c) =>
        toPart(componentLabel(c), rollGroups(c.value.count ? [{ count: c.value.count, faces: c.value.faces }] : [], c.value.flat), c.persistent))
    const spellTotal = Math.max(0, parts.filter((p) => !p.persistent).reduce((n, p) => n + p.total, 0))
    const dmg = roll.damage!
    // O feed aceita até 8 parcelas de dano; passando disso a rolagem inteira seria
    // recusada. As da magia viram uma só (a soma de tudo que não é persistente).
    const separate = dmg.parts.length + parts.length <= 8
    dmg.parts = separate
        ? [...dmg.parts, ...parts]
        : [...dmg.parts, { label: tr(`magia: ${spell.name}`, `spell: ${spell.name}`), dice: [], flat: spellTotal, total: spellTotal }]
    dmg.total += spellTotal
    if (dmg.crit) {
        const extra = spell.usesAttack ? 2 * spellTotal : spellTotal
        const share = dmg.crit.parts && separate
            ? { parts: [...dmg.crit.parts, ...parts.map((p) => (p.persistent ? 0 : (spell.usesAttack ? 2 : 1) * p.total))] } : {}
        dmg.crit = {
            ...(dmg.crit.persistent ? { persistent: dmg.crit.persistent } : {}),
            ...share,
            total: dmg.crit.total + extra,
            note: addCritMath(dmg.crit.note, tr(` + magia ${spell.usesAttack ? `2 × ${spellTotal}` : spellTotal} = ${dmg.crit.total + extra}`, ` + spell ${spell.usesAttack ? `2 × ${spellTotal}` : spellTotal} = ${dmg.crit.total + extra}`)),
        }
    }
    return roll
}

// ── Magia ────────────────────────────────────────────────────────────────────

/** O ataque de magia de um bloco de conjuração, com a conta e o ✦. */
export interface SpellAttackInfo {
    parts: CheckPart[]
    total: number
    /** Somar para rolar no mítico; `null` = já é mítico (Mythic Magic) ou sem rank. */
    mythicDelta: number | null
    /** O bloco já usa a proficiência mítica — e o ponto saiu ao conjurar. */
    alreadyMythic: boolean
}

export function casterAttack(build: BuildInfo, caster: SpellCaster, mods: ConditionModifiers): SpellAttackInfo {
    const ability = (caster.ability || '').toLowerCase() as AbilityKey
    const mythicMagic = isMythicMagicCaster(caster)
    const rank = caster.proficiency ?? 0
    const parts: CheckPart[] = [
        mythicMagic
            ? { label: tr('Mítica', 'Mythic'), value: build.level + MYTHIC_PROFICIENCY_BONUS, kind: 'prof' }
            // Mesma conta de `spellcasterStats` (o "Atq" do cartão): bloco de
            // conjuração nunca é destreinado, e os dois números têm de bater.
            : { label: proficiencyLabel(rank), value: build.level + rank, kind: 'prof' },
        { label: ABILITY_LABELS[ability] ?? ability.toUpperCase(), value: abilityMod(build.abilities[ability] || 10), kind: 'ability' },
        ...conditionParts(mods, 'attackSpell'),
    ]
    return {
        parts,
        total: sum(parts),
        mythicDelta: mythicMagic ? null : mythicProficiencyDelta(build.level, rank),
        alreadyMythic: mythicMagic,
    }
}

/**
 * Magias MÍTICAS cujo ataque a própria AON manda fazer "at mythic proficiency", fora do bloco Mythic Magic:
 * Banishing Touch (War of Immortals pg. 154). Conferidas uma a uma — o traço Mythic sozinho não diz isso.
 */
const MYTHIC_ATTACK_SPELLS = new Set(['banishing touch'])

export const isMythicAttackSpell = (name: string) => MYTHIC_ATTACK_SPELLS.has(name.trim().toLowerCase())

/** O ataque de magia com a proficiência mítica no lugar da do bloco (o ✦ não se aplica: já é mítico). */
export function mythicSpellAttack(build: BuildInfo, attack: SpellAttackInfo): SpellAttackInfo {
    if (attack.alreadyMythic) return attack
    const parts = attack.parts.map((p): CheckPart => (p.kind === 'prof' ? { label: tr('Mítica', 'Mythic'), value: build.level + MYTHIC_PROFICIENCY_BONUS, kind: 'prof' } : p))
    return { parts, total: sum(parts), mythicDelta: null, alreadyMythic: false }
}

/** Ataque das magias de foco, pelos números que o Pathbuilder dá no `build.focus`. */
export function focusAttack(
    build: BuildInfo,
    group: { proficiency?: number; abilityBonus?: number; itemBonus?: number },
    mods: ConditionModifiers,
): SpellAttackInfo | null {
    const { proficiency, abilityBonus, itemBonus } = group
    if (proficiency == null || abilityBonus == null) return null
    const parts: CheckPart[] = [
        { label: proficiencyLabel(proficiency), value: proficiency > 0 ? build.level + proficiency : 0, kind: 'prof' },
        { label: tr('Atributo', 'Attribute'), value: abilityBonus, kind: 'ability' },
        ...(itemBonus ? [{ label: 'Item', value: itemBonus, kind: 'item' as const }] : []),
        ...conditionParts(mods, 'attackSpell'),
    ]
    return { parts, total: sum(parts), mythicDelta: mythicProficiencyDelta(build.level, proficiency), alreadyMythic: false }
}

export const mapLabel = (map: 0 | 1 | 2, agile = false) =>
    map === 0 ? tr('1º ataque', '1st attack') : tr(`${map + 1}º ataque (${agile ? (map === 1 ? '−4' : '−8') : (map === 1 ? '−5' : '−10')})`, `${map === 1 ? '2nd' : '3rd'} attack (${agile ? (map === 1 ? '−4' : '−8') : (map === 1 ? '−5' : '−10')})`)

/**
 * Magia: o ataque (se tiver o traço ataque) e o dano dos componentes escolhidos,
 * no rank conjurado. Os componentes vêm do `scaleSpell` — o mesmo número que a
 * linha e o drawer mostram.
 */
export function spellRoll(
    who: RollerIdentity,
    input: {
        name: string
        sub?: string
        /** Memorial do ataque, já com MAP e ajuste; `null` = magia sem ataque. */
        attackParts: CheckPart[] | null
        mythicDelta: number | null
        components: ScaledComponent[]
        basic: boolean
    },
): TableRoll {
    const roll = base(who, input.name, input.sub)
    if (input.attackParts) {
        const parts = input.mythicDelta != null ? [...input.attackParts, mythicPart(input.mythicDelta)] : input.attackParts
        roll.check = d20Check(parts, input.mythicDelta != null)
    }
    if (input.components.length > 0) roll.damage = spellDamage(input.components, !!input.attackParts, input.basic)
    return roll
}

/**
 * O que o jogador somou ao dano da magia no diálogo, como componentes a mais: um por tamanho de dado e um para o
 * ajuste fixo. São do mesmo `kind` da parcela que somam (dano ou cura), sem tipo próprio — o rótulo diz "extra".
 */
export function extraSpellComponents(kind: ScaledComponent['kind'], dice: DiceExpr | null, flat: number): ScaledComponent[] {
    const make = (i: number, count: number, faces: number, f: number): ScaledComponent => ({
        id: 9900 + i, kind, formula: count ? `${count}d${faces}` : String(f), types: ['extra'], persistent: false,
        count, faces, flat: f, nth: 0, occurrences: 1, value: { count, faces, flat: f }, changed: false, uncertain: false,
    })
    const out = (dice?.groups ?? []).map((g, i) => make(i, g.count, g.faces, 0))
    if (flat) out.push(make(out.length, 0, 0, flat))
    return out
}

/** O dano rolado dos componentes escolhidos; magia de ataque ganha o crítico (dobro). */
function spellDamage(components: ScaledComponent[], withCrit: boolean, basic: boolean): NonNullable<TableRoll['damage']> {
    const parts = fitParts(components.map((c) =>
        toPart(componentLabel(c), rollGroups(c.value.count ? [{ count: c.value.count, faces: c.value.faces }] : [], c.value.flat), c.persistent)))
    const total = Math.max(0, parts.filter((p) => !p.persistent).reduce((s, p) => s + p.total, 0))
    const damage: NonNullable<TableRoll['damage']> = { parts, total }
    // Persistente de magia fica fora do dobro: costuma ser de um grau só
    // (o 5d4 da Ignition só existe no crítico), e a prosa decide.
    if (withCrit) damage.crit = { total: 2 * total, note: `2 × ${total} = ${2 * total}`, parts: parts.map((p) => (p.persistent ? 0 : 2 * p.total)) }
    if (basic) damage.basic = true
    return damage
}

/**
 * Magia que dispara VÁRIOS raios (Blazing Bolt): um ataque e um dano por raio, todos
 * numa rolagem só — o cartão da mesa mostra os raios e o total, em vez de um popup por raio.
 */
export function raysRoll(
    who: RollerIdentity,
    input: {
        name: string
        sub?: string
        /** Um item por raio: o memorial do ataque (igual para todos) e o ✦, se houver. */
        rays: Array<{ attackParts: CheckPart[]; mythicDelta: number | null }>
        components: ScaledComponent[]
        /** O que o jogador somou (ajuste e dados extras): entra só no PRIMEIRO raio — é um bônus da magia, não de cada raio. */
        firstRayExtra?: ScaledComponent[]
    },
): TableRoll {
    const roll = base(who, input.name, input.sub)
    roll.rays = input.rays.map((ray, i) => {
        const parts = ray.mythicDelta != null ? [...ray.attackParts, mythicPart(ray.mythicDelta)] : ray.attackParts
        return {
            check: d20Check(parts, ray.mythicDelta != null),
            damage: spellDamage(i === 0 && input.firstRayExtra ? [...input.components, ...input.firstRayExtra] : input.components, true, false),
        }
    })
    return roll
}

/**
 * Tratar Ferimentos ou Battle Medicine: o teste de Medicina contra a CD escolhida
 * e, conforme o grau, a cura (`free`, 2d8 ou 4d8 + bônus da CD) ou 1d8 de dano na
 * falha crítica. `delta` é quanto o PV de quem foi tratado muda (negativo = dano);
 * `selfDamage` é o 1d8 cortante da Risky Surgery, que cai ANTES da cura.
 */
export function treatWoundsRoll(
    who: RollerIdentity,
    parts: CheckPart[],
    option: TreatWoundsOption,
    mythicDelta: number | null = null,
    variant: TreatVariant = { mode: 'treat' },
): { roll: TableRoll; degree: Degree; delta: number; selfDamage: number; removesWounded: boolean } {
    const battle = variant.mode === 'battle'
    const sub = [tr(`Medicina · CD ${option.dc}`, `Medicine · DC ${option.dc}`), variant.hour && !battle ? tr('1 hora', '1 hour') : null, variant.risky && !battle ? 'Risky Surgery' : null]
        .filter(Boolean).join(' · ')
    const title = battle ? 'Battle Medicine' : tr('Tratar Ferimentos', 'Treat Wounds')
    const roll = variant.assurance != null
        ? assuranceRoll(who, title, variant.assurance, [sub, 'Assurance'].join(' · '))
        : checkRoll(who, title, parts, mythicDelta, sub)
    const check = roll.check!
    const out = treatWoundsOutcome({ total: check.mod }, check.d20, option, variant)
    let delta = 0
    if (out.dice) {
        const rolled = rollGroups([{ count: out.dice.count, faces: 8 }], out.flat)
        if (out.doubled) {
            // A cura em dobro cabe numa parcela só: o fixo leva o que falta (dados + 2×bônus), e o total fecha.
            const sumDice = rolled.dice.reduce((n, d) => n + d.value, 0)
            rolled.flat = 2 * out.flat + sumDice
            rolled.total = 2 * sumDice + 2 * out.flat
        }
        const godless = !!variant.godless && out.dice.heals
        if (godless) {
            // O +5 entra no fixo da mesma parcela: dados + fixo = total, como o servidor confere.
            rolled.flat += GODLESS_HEALING_BONUS
            rolled.total += GODLESS_HEALING_BONUS
        }
        roll.free = toPart(out.dice.heals ? `${out.doubled ? tr('Cura em dobro (1 h)', 'Double healing (1 h)') : tr('Cura', 'Healing')}${godless ? ' + Godless Healing' : ''}` : tr('Dano', 'Damage'), rolled)
        delta = out.dice.heals ? rolled.total : -rolled.total
    }
    let selfDamage = 0
    if (variant.risky && !battle) {
        const cut = rollGroups([{ count: 1, faces: 8 }], 0)
        selfDamage = cut.total
        roll.damage = { parts: [toPart(tr('Risky Surgery (cortante)', 'Risky Surgery (slashing)'), cut)], total: cut.total }
    }
    roll.note = [
        DEGREE_LABEL[out.degree] + (delta === 0 ? tr(' — nenhuma cura', ' — no healing') : ''),
        out.removesWounded ? tr('tira Ferido', 'removes wounded') : null,
        battle ? (variant.godless ? tr('Imune ao Battle Medicine por 1 hora (Godless Healing)', 'Immune to Battle Medicine for 1 hour (Godless Healing)') : tr('Alvo imune ao seu Battle Medicine por 1 dia', 'Target immune to your Battle Medicine for 1 day')) : tr('Alvo imune a Tratar Ferimentos por 1 hora', 'Target immune to Treat Wounds for 1 hour'),
    ].filter(Boolean).join('. ') + '.'
    return { roll, degree: out.degree, delta, selfDamage, removesWounded: out.removesWounded }
}
