import type { CritPersistent, RolledPart, TableRoll } from '../../dice/tableRoll'
import { tr } from '../../i18n'
import type { ScaledAbility, ScaledStrike } from '../monster-scaler/types'
import { parseFormula, rollFormulaDetailed, rollMemorial } from './dice'
import { canonicalDamageType, DAMAGE_TYPES, damageTypeLabel, type DamageType } from './defenses'
import { degreeOfSuccess } from './resolution'
import type { Cover, Degree } from './resolution'
import { GUIDE_TIMELINE, keepOfTwo, type PendingTwice } from '../../dice/twice'
import type { ConditionModifiers } from '../character-viewer/conditions'
import type { MonsterCast } from './monsterCast'
import type { PoisonDef } from './poisonPlan'
import { OUTCOME_LABELS } from './damage'
import { HP_COLOR } from '../../theme'
import { defenseName, OFF_GUARD_NOTE, type Defense, type Verdict, type VerdictLine } from '../../dice/verdict'
import { doublePersistent, type AbilityStrike, type Outcome, type Outcomes } from './monsterOutcomes'

/** `why`: por que a rolagem parou na revisão do mestre. */
export type DamageProposal = { why?: string } & Pick<TableRoll, 'id' | 'by' | 'title' | 'sub' | 'damage' | 'check' | 'targeting' | 'note' | 'twiceFrom'>
    & { damageType?: DamageType; /** Combatente de quem partiu: marca o prazo das condições. */ source?: string; after?: MonsterAfter }

/** O que a rolagem deixa além do dano: no acerto e no crítico do ataque, ou por grau da salvaguarda. */
export interface MonsterAfter { hit?: Outcome; crit?: Outcome; save?: Outcomes }

/** O que uma habilidade acrescenta ao Golpe ("On a hit, 4d8 more and deafened for 1 minute"). */
export interface StrikeExtra { title: string; parts: AbilityStrike<ScaledStrike>['parts']; hit: Outcome; crit: Outcome }

/** Efeito sem dano que o app reparta: só a salvaguarda (ou nem isso) e o resto fica com o mestre. */
export interface MonsterEffect {
    name: string
    /** Magia (e não habilidade): a CD é a de conjuração. */
    spell?: true
    save?: { key: Defense3; dc: number }
    /** Traço incapacitation: quem está acima deste nível fica um grau melhor. */
    incap?: number
    notes: string[]
    /** Dano e condições de cada grau, lidos do texto. */
    outcomes?: Outcomes
    /** Ataque mágico sem dano (Tangle Vine): o d20 contra a CA no lugar da salvaguarda. */
    attack?: number
    /** Marcado pelo mestre: o alvo está desprevenido contra este ataque. */
    offGuard?: boolean
    /** Teste de perícia contra a CD do alvo (Grapple, Demoralize), no lugar da salvaguarda. */
    check?: MonsterCheck & { defense: Defense; /** O que o grau faz em quem rolou. */ self?: Partial<Record<Degree, Outcome>> }
    /** Sem rolagem: já é sucesso (Drink Blood em vítima indefesa ou voluntária). */
    sure?: true
    /** Magia benéfica (Haste): quantos alvos ela alcança. */
    maxTargets?: number
    /** Drink Blood: o Drenado que a vítima ganha e os PV de quem bebeu. Depende do alvo (`feedOn`). */
    feed?: Feed
    /** O texto público de cada grau de uma MAGIA ou ação de perícia, para quem foi pego saber o que acontece. */
    texts?: Partial<Record<Degree, string>>
    /** Veneno, doença ou maldição com estágios: a salvaguarda põe o alvo no estágio (`resolveAffliction`). */
    affliction?: PoisonDef
    /** O que a elevação muda, para ler junto de `texts`. */
    raised?: string
    /** O texto tem dano que o app não leu: o mestre aplica à mão. */
    manual?: true
}
export interface Feed { drained: number; heal: number }
/** Um d20 da ficha com a conta aberta. `sub`: "2º ataque". */
export interface MonsterCheck { stat: string; mod: number; parts: { label: string; value: number }[]; sub?: string; /** Só o mestre vê. */ secret?: true }
/** Teste sem alvo: iniciativa, Recall Knowledge, salvaguarda pedida pela mesa. `dc`: só o mestre vê; a mesa lê o grau. */
export interface PlainCheck extends MonsterCheck { title: string; initiative?: true; dc?: number; save?: Defense3 }

type Defense3 = 'fortitude' | 'reflex' | 'will'

/** A salvaguarda que vem com o Golpe. `onHit`: só se ele acertar. */
export interface StrikeFollow { targets: string[]; effect: MonsterEffect; onHit: boolean }

export interface MonsterActions {
    /** `foe`: do lado oposto ao deste monstro. */
    targets: { id: string; name: string; token?: string; fit?: import('../battle-map/tokenFit').TokenFit; foe: boolean; /** O próprio monstro: só para magia benéfica. */ self?: true;
        /** Contido, paralisado ou inconsciente: Drink Blood nem rola. */ helpless?: boolean }[]
    attack: (target: string, strike: ScaledStrike, map: number, foe: { cover: Cover; offGuard: boolean }, extra?: StrikeExtra, follow?: StrikeFollow[], guide?: GuideMode) => void
    cast: (targets: string[], cast: MonsterCast, guide?: GuideMode) => void
    /** Sem alvos (ou sem salvaguarda), a mesa só lê que o monstro usou. */
    effect: (targets: string[], effect: MonsterEffect, guide?: GuideMode) => void
    check: (check: PlainCheck, guide?: GuideMode) => void
    /** O combate já começou: antes disso só há testes e iniciativa. */
    started: boolean
    /** Guide the Timeline de um jogador à espera do próximo ataque ou perícia deste combatente. `will`: o bônus de Vontade, se o app sabe. */
    guide?: PendingTwice & { will: number | null }
}

/** O que o mestre decide do Guide the Timeline: o app rola a Vontade, ela já falhou, já passou, ou o prazo venceu. */
export type GuideMode = 'roll' | 'apply' | 'resisted' | 'off'

/** O que já vem marcado: rolar a Vontade, quando o app sabe o bônus e a CD. */
export const guideDefault = (guide: MonsterActions['guide']): GuideMode => guide?.keep === 'low' && guide.will !== null && guide.dc ? 'roll' : 'apply'

/** O efeito no d20 do ataque ou da perícia. A Vontade do inimigo sai aqui (Player Core pg. 401: 20 e 1 naturais mudam um grau). */
export function guideCheck(check: NonNullable<TableRoll['check']>, guide: NonNullable<MonsterActions['guide']>, mode: GuideMode,
    die = () => 1 + Math.floor(Math.random() * 20)): Pick<TableRoll, 'check' | 'note' | 'twiceFrom'> {
    if (mode === 'off') return { check }
    const label = `${GUIDE_TIMELINE} · ${guide.by}`
    const done = { twiceFrom: guide.from }
    if (guide.keep === 'high') return { ...done, check: keepOfTwo(check, 'high', die()), note: label }
    let will = ''
    let resisted = mode === 'resisted'
    if (mode === 'roll' && guide.will !== null && guide.dc) {
        const d20 = die()
        const total = d20 + guide.will
        const degree = degreeOfSuccess(d20, total, guide.dc)
        resisted = degree === 'success' || degree === 'critSuccess'
        will = ` ${total}`
    }
    return resisted ? { ...done, check, note: `${label}: ${tr(`Vontade${will}, resistiu`, `Will${will}, resisted`)}` }
        : { ...done, check: keepOfTwo(check, 'low', die()), note: `${label}: ${tr(`Vontade${will}, falhou`, `Will${will}, failed`)}` }
}

/**
 * "plus 2d6 fire, 1d6 persistent bleed and Grab" → as parcelas com número e tipo canônico, o persistente, e o resto como nota.
 * Grab e Knockdown pedem um teste de Atletismo depois do Golpe (Rage of Elements pg. 232): nunca automáticos.
 */
export function strikeRiders(riders: string | null | undefined): { parts: Array<{ formula: string; type: DamageType }>; persistent: CritPersistent[]; notes: string[] } {
    const parts: Array<{ formula: string; type: DamageType }> = []
    const persistent: CritPersistent[] = []
    const notes: string[] = []
    for (const token of (riders ?? '').split(/\s*(?:,|;|\bplus\b|\band\b)\s*/i).filter(Boolean)) {
        const hit = /^(\d+d\d+(?:\s*[+-]\s*\d+)?|\d+)\s+([a-z]+)(?:\s+damage)?$/i.exec(token)
        const type = hit && canonicalDamageType(hit[2].toLowerCase())
        const lasting = /^(\d+d\d+(?:\s*[+-]\s*\d+)?|\d+)\s+persistent\s+([a-z]+)(?:\s+damage)?$/i.exec(token)
        const lastingType = lasting && canonicalDamageType(lasting[2].toLowerCase())
        if (lastingType) persistent.push({ formula: lasting![1].replace(/\s+/g, ''), type: lastingType })
        else if (type) parts.push({ formula: hit![1].replace(/\s+/g, ''), type })
        else notes.push(token)
    }
    return { parts, persistent, notes }
}

/** O dano do acerto crítico com deadly e fatal (Player Core pg. 282), ou null se é só o dobro. */
function critTotal(strike: ScaledStrike, main: { count: number; flat: number }, total: number, mainTotal: number): number | null {
    const roll = (n: number, faces: number) => Array.from({ length: n }, () => 1 + Math.floor(Math.random() * faces)).reduce((a, b) => a + b, 0)
    let extra: number | null = null
    let base = total
    for (const trait of strike.traits ?? []) {
        const deadly = /^deadly (\d*)d(\d+)$/i.exec(trait.trim())
        if (deadly) extra = (extra ?? 0) + roll(Number(deadly[1] || 1), Number(deadly[2]))
        const fatal = /^fatal d(\d+)$/i.exec(trait.trim())
        if (fatal && main.count) {
            base = total - mainTotal + roll(main.count, Number(fatal[1])) + main.flat
            extra = (extra ?? 0) + roll(1, Number(fatal[1]))
        }
    }
    return extra === null ? null : 2 * base + extra
}

/** O golpe pode ser rolado: dano principal com fórmula e tipo canônico. */
export const rollableStrike = (strike: ScaledStrike) =>
    !!strike.damageFormula && !!parseFormula(strike.damageFormula) && DAMAGE_TYPES.some(t => t === strike.damage?.type)

/** Dá para usar pela ficha: tem custo de ação, pede salvaguarda ou é só uma CD (Frightful Presence). Passiva (sentidos, resiliência) é só leitura. */
export const usableAbility = (ability: Pick<ScaledAbility, 'actions' | 'text'>) => !!ability.actions || /\bDC\s*\d+\s+(?:basic\s+)?(?:Reflex|Fortitude|Will)\b|^(?:[^.]*,\s*)?DC\s*\d+\s*$/i.test(ability.text)

/** Penalidade de ataques múltiplos deste golpe: `map` 0, 1 ou 2; ágil −4/−8 (Player Core pg. 275). */
export const mapPenalty = (strike: Pick<ScaledStrike, 'traits'>, map: number) =>
    -map * ((strike.traits ?? []).some(t => t.trim().toLowerCase() === 'agile') ? 4 : 5)

/**
 * O que as condições do monstro mudam neste golpe. Ataque à distância ou de acuidade usa Destreza (Desajeitado); o resto,
 * Força (Enfraquecido), que também tira do dano corpo a corpo (Player Core pg. 404 e 442).
 */
export function strikeModifiers(strike: Pick<ScaledStrike, 'category' | 'traits'>, mods?: Pick<ConditionModifiers, 'total'>) {
    const dex = strike.category === 'ranged' || (strike.traits ?? []).some(t => /^finesse$/i.test(t.trim()))
    return { attack: mods?.total[dex ? 'attackDex' : 'attackStr'] ?? 0, damage: strike.category === 'ranged' ? 0 : mods?.total.damageStr ?? 0 }
}

/** Rola o golpe: d20, dano e crítico. Quem publica e aplica é a Iniciativa. */
export function monsterAttack(combatId: string, by: string, target: string, strike: ScaledStrike, map = 0,
    { mods, cover = 0, offGuard, extra }: { mods?: Pick<ConditionModifiers, 'total'>; cover?: Cover; offGuard?: boolean; extra?: StrikeExtra } = {}): DamageProposal | null {
    if (!rollableStrike(strike)) return null
    const riders = strikeRiders(strike.damage?.riders)
    const list = [{ formula: strike.damageFormula!, type: strike.damage!.type as DamageType }, ...riders.parts,
        ...(extra?.parts ?? []).map(p => ({ formula: p.formula, type: p.type ?? strike.damage!.type as DamageType }))]
    // Um por tipo, na hora de aplicar, vale o maior; no crítico o persistente dobra junto (Player Core pg. 407).
    const hit: Outcome = { conditions: extra?.hit.conditions ?? [], persistent: [...riders.persistent, ...(extra?.hit.persistent ?? [])] }
    const crit2: Outcome = { conditions: extra?.crit.conditions ?? [], persistent: doublePersistent([...riders.persistent, ...(extra?.crit.persistent ?? [])]) }
    const change = strikeModifiers(strike, mods)
    const rolls = list.map(part => ({ ...part, roll: rollFormulaDetailed(part.formula), parsed: parseFormula(part.formula) }))
    if (rolls.some(r => !r.roll || !r.parsed)) return null
    if (change.damage) {
        const main = rolls[0]
        main.roll = { ...main.roll!, flat: main.roll!.flat + change.damage, total: main.roll!.total + change.damage }
        main.parsed = { ...main.parsed!, flat: main.parsed!.flat + change.damage }
    }
    const mixed = new Set(list.map(p => p.type)).size > 1
    // Dano mínimo 1 (Player Core pg. 407): a parcela da arma carrega o ajuste.
    const totals = rolls.map((r, i) => (i === 0 ? Math.max(1, r.roll!.total) : r.roll!.total))
    const total = totals.reduce((a, b) => a + b, 0)
    const crit = critTotal(strike, rolls[0].parsed!, total, totals[0])
    const d20 = 1 + Math.floor(Math.random() * 20)
    const bonus = strike.bonus + mapPenalty(strike, map) + change.attack
    return {
        id: crypto.randomUUID(), by, title: extra ? extra.title : strike.name, ...(mixed ? {} : { damageType: list[0].type }),
        ...(hit.conditions.length || hit.persistent!.length || crit2.conditions.length ? { after: { hit, crit: crit2 } } : {}),
        sub: [
            extra ? strike.name : null,
            map ? tr(`${map + 1}º ataque (${mapPenalty(strike, map)})`, `${map === 1 ? '2nd' : '3rd'} attack (${mapPenalty(strike, map)})`) : null,
            riders.notes.length ? tr('à parte: ', 'separately: ') + riders.notes.join(', ') : null,
        ].filter(Boolean).join(' · '),
        targeting: { combatId, ids: [target], ...(cover ? { covers: [cover] } : {}), ...(offGuard ? { offGuard: [true] } : {}), ...(mixed ? { types: list.map(p => p.type) } : { damageType: list[0].type }) },
        check: { d20, mod: bonus, total: d20 + bonus, parts: [], mythic: false },
        damage: {
            total, ...(crit !== null ? { crit: { total: crit, note: '' } } : {}),
            parts: rolls.map((r, i) => ({ label: r.formula + ' · ' + rollMemorial(r.roll!), total: totals[i], flat: r.roll!.flat,
                dice: r.roll!.rolls.map(value => ({ faces: r.parsed!.faces, value })) })),
        },
    }
}

const typeLabel = (t: string | undefined) => t && damageTypeLabel(t).toLowerCase()

export const ATTACK_DEGREE: Record<Degree, string> = {
    critSuccess: tr('acerto crítico', 'critical hit'), success: tr('acerto', 'hit'), fail: tr('erro', 'miss'), critFail: tr('erro crítico', 'critical miss'),
}

/** O resultado de um alvo. Sem `damage`: ainda não se sabe (bloqueio ou salvaguarda pendente). */
export interface MonsterLine { name: string; degree?: Degree; damage?: number; /** PV devolvidos por Heal e afins. */ healed?: number; save?: VerdictLine['save']; flat?: VerdictLine['flat']; effects?: string[] }

const resultText = (attack: boolean, lines: readonly MonsterLine[]) => lines.map(l =>
    // Na salvaguarda o grau é o de quem se defende: "sucesso crítico", nunca "acerto crítico".
    l.name + (l.degree ? ` (${attack ? ATTACK_DEGREE[l.degree] : OUTCOME_LABELS[l.degree].toLowerCase()})` : '')
        + (l.healed !== undefined ? `: +${l.healed} ${tr('PV', 'HP')}` : l.damage === undefined ? '' : `: −${l.damage} ${tr('PV', 'HP')}`) + (l.effects?.length ? ` · ${l.effects.join(', ')}` : '')).join(' · ')

const isMiss = (degree?: Degree) => degree === 'fail' || degree === 'critFail'

const SAVE_NAME: Record<Defense3, string> = { fortitude: 'Fortitude', reflex: tr('Reflexos', 'Reflex'), will: tr('Vontade', 'Will') }
const verdictOf = (kind: Verdict['kind'], lines: readonly MonsterLine[], against?: Defense, dc?: number): Verdict => ({
    kind, lines: lines.map(l => ({ name: l.name.slice(0, 120), ...(l.degree ? { degree: l.degree } : {}), ...(l.healed !== undefined ? { healed: l.healed } : l.damage === undefined ? {} : { damage: l.damage }),
        // Área com gente demais: o cartão tem teto de tamanho, e sem o grau ele não serve.
        ...(lines.length > 20 ? {} : { ...(l.save ? { save: l.save } : {}), ...(l.effects?.length ? { effects: l.effects } : {}) }) })),
    ...(against ? { against } : {}), ...(dc ? { dc } : {}),
})

/** O servidor só aceita dados comuns e parcela que fecha a conta: o dano mínimo de 1 e o d3 viram ajuste fixo, sem sumir da mesa. */
const feedPart = (p: RolledPart): RolledPart => {
    const dice = p.dice.filter(d => [4, 6, 8, 10, 12, 20, 100].includes(d.faces))
    return { ...p, dice, flat: p.total - dice.reduce((n, d) => n + d.value, 0) }
}

/**
 * A rolagem do monstro como a mesa a vê, no instante em que o mestre rola: d20, bônus (decisão da mesa: pode aparecer),
 * o veredito de cada alvo ("Ataque 31 acertou Ana", "Ana falhou no teste de Vontade") e, só no acerto, o dano. A CD da salvaguarda vai junto. Sem `targeting` nem `slug`: não vira ação de
 * combate nem conta para personagem.
 */
export function monsterFeedRoll(proposal: DamageProposal, lines: readonly MonsterLine[]): TableRoll {
    const degree = proposal.check ? lines[0]?.degree : undefined
    const cure = proposal.targeting?.heal
    const save = cure ? undefined : proposal.targeting?.save
    const { crit, ...hit } = proposal.damage ?? { parts: [], total: 0 }
    // O crítico que o app dobrou não traz `crit`: a mesa precisa do número que vale.
    const damage = !proposal.damage || isMiss(degree) ? undefined
        : degree === 'critSuccess' ? { ...hit, crit: crit ?? { total: 2 * hit.total, note: '×2' } }
            : degree === 'success' ? hit : proposal.damage
    return {
        id: proposal.id, at: Date.now(), by: proposal.by.slice(0, 40), color: HP_COLOR, title: proposal.title.slice(0, 60),
        ...(save ? { sub: tr('salvaguarda básica: ', 'basic save: ') + SAVE_NAME[save] } : {}),
        ...(proposal.note || proposal.targeting?.offGuard ? { note: [proposal.note, proposal.targeting?.offGuard && OFF_GUARD_NOTE].filter(Boolean).join(' · ') } : {}), ...(proposal.twiceFrom ? { twiceFrom: proposal.twiceFrom } : {}),
        verdict: cure ? verdictOf('heal', lines, 'fortitude') : verdictOf(save ? 'save' : 'attack', lines, save, save && proposal.targeting?.dc),
        ...(proposal.check ? { check: proposal.check } : {}),
        // No feed, o rótulo é a fórmula e o tipo: os dados já aparecem como dados (o memorial é da prévia do mestre).
        ...(damage ? { damage: { ...damage, parts: damage.parts.map((p, i) => ({
            ...feedPart(p), label: [p.label.split(' · ')[0], cure && lines.every(l => !l.degree) ? tr('de cura', 'healing') : typeLabel(proposal.damageType ?? proposal.targeting?.types?.[i])].filter(Boolean).join(' '),
        })) } } : {}),
    }
}

/** Magia ou habilidade: quem passou, quem falhou, o dano e as condições de cada um, ou só o anúncio do uso. O texto não vai (é do mestre). */
export function monsterEffectRoll(by: string, effect: MonsterEffect, lines: readonly MonsterLine[], damage?: Pick<NonNullable<TableRoll['damage']>, 'total' | 'parts'>,
    check?: TableRoll['check']): TableRoll {
    const { save, texts, raised, check: skill } = effect
    // Só dos graus que saíram; "não é afetado" não precisa de explicação.
    const said = (['critFail', 'fail', 'success', 'critSuccess'] as const).filter(d => texts?.[d] && lines.some(l => l.degree === d)
        && !/^[^.]{0,30}\b(?:unaffected|não (?:é|será) afetad[oa])[^.]*\.?$/i.test(texts[d]!))
    const desc = said.map(d => `${check && !skill ? ATTACK_DEGREE[d].replace(/^./, c => c.toUpperCase()) : OUTCOME_LABELS[d]}: ${texts![d]}`).join('\n').slice(0, raised ? 450 : 700) + (said.length && raised ? `\n${raised.slice(0, 249)}` : '')
    return {
        id: crypto.randomUUID(), at: Date.now(), by: by.slice(0, 40), color: HP_COLOR, title: effect.name.slice(0, 60),
        use: { text: save && lines.length ? tr(`Salvaguarda: ${SAVE_NAME[save.key]}`, `Save: ${SAVE_NAME[save.key]}`)
            : lines.length ? `→ ${lines.map(l => l.name).join(', ')}`.slice(0, 120) : tr('usou', 'used'), ...(desc ? { desc } : {}) },
        ...(skill ? { sub: [skill.stat, defenseName(skill.defense), skill.sub].filter(Boolean).join(' · ').slice(0, 120) } : {}),
        ...(check && effect.offGuard && !skill ? { note: OFF_GUARD_NOTE } : {}),
        ...(check ? { check, verdict: skill ? verdictOf('check', lines, skill.defense) : verdictOf('attack', lines) } : {}),
        ...(save && lines.length ? { verdict: verdictOf('save', lines, save.key, save.dc) } : {}),
        ...(effect.sure && !effect.feed && lines.length ? { verdict: verdictOf('effect', lines.map(({ name, effects }) => ({ name, effects }))) } : {}),
        ...(damage ? { damage: { total: damage.total, parts: damage.parts.map(feedPart) } } : {}),
    }
}

/** Teste sem alvo: o dado, a conta e, com CD, o grau. */
export function monsterCheckRoll(by: string, { title, stat, sub, dc, save }: PlainCheck, check: NonNullable<TableRoll['check']>,
    gradeSave?: (d20: number) => Degree | null): { roll: TableRoll; degree: Degree | null } {
    const degree = dc === undefined ? null : save && gradeSave ? gradeSave(check.d20) : degreeOfSuccess(check.d20, check.total, dc)
    const roll: TableRoll = {
        id: crypto.randomUUID(), at: Date.now(), by: by.slice(0, 40), color: HP_COLOR, title: title.slice(0, 60), check,
        ...(title === stat && !sub ? {} : { sub: [title === stat ? '' : stat, sub].filter(Boolean).join(' · ').slice(0, 120) }),
        ...(degree ? { note: OUTCOME_LABELS[degree] } : {}),
    }
    return { roll, degree }
}

/** O desfecho que só se soube depois (salvaguardas, bloqueio, revisão do mestre): um cartão curto, sem dados. */
export function monsterResultRoll(proposal: DamageProposal, lines: readonly MonsterLine[]): TableRoll {
    const text = resultText(!!proposal.check, lines)
    const total = lines.reduce((n, l) => n + (l.damage ?? 0), 0)
    const { save, dc, heal } = proposal.targeting ?? {}
    return {
        id: crypto.randomUUID(), at: Date.now(), by: proposal.by.slice(0, 40), color: HP_COLOR,
        title: tr(`${proposal.title.slice(0, 45)} · resultado`, `${proposal.title.slice(0, 45)} · result`),
        ...(save && dc && (!heal || lines.some(l => l.degree)) ? { sub: `${SAVE_NAME[save]} · ${tr('CD', 'DC')} ${dc}` } : {}),
        use: text.length <= 120 ? { text } : { text: tr(`${lines.length} alvos · −${total} PV`, `${lines.length} targets · −${total} HP`), desc: text.slice(0, 700) },
    }
}
