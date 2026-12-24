import { tr } from '../i18n'
import type { TableRoll } from './tableRoll'

// O que o SERVIDOR concluiu de uma rolagem com alvo (`api/_lib/combat-auto.js`): acertou, foi crítico, passou na
// salvaguarda, quanto dano levou. Nunca traz a CA nem a CD de defesa do
// monstro; a CD da salvaguarda que ELE pede vai em `dc`, para a mesa conferir o grau.

export type VerdictDegree = 'critFail' | 'fail' | 'success' | 'critSuccess'
export interface VerdictLine {
    name: string
    /** Ausente: o app não sabe (CA desconhecida, personagem que ainda vai rolar) e o mestre confere. */
    degree?: VerdictDegree
    /** Dano depois das defesas do alvo. Ausente: ainda não aplicado. */
    damage?: number
    /** O d20 da salvaguarda, só de PERSONAGEM: o bônus do monstro nunca vai para a mesa. */
    save?: { d20: number; mod: number }
    /** PV devolvidos por Heal e afins. */
    healed?: number
    /** Teste simples para atingir quem está ocultado ou escondido: abaixo da CD, errou. */
    flat?: { d20: number; dc: number }
    /** Condições e persistente que pegaram, já em texto ("Surdo (1 minuto)"). */
    effects?: string[]
    /** O veneno que estava na arma: a salvaguarda e o estágio de quem foi acertado. */
    after?: FollowUp
    /** O que as runas e a especialização fizeram no crítico. */
    crits?: FollowUp[]
}
/** `state`: `applied` = sem salvaguarda, já pegou; imune; ainda no tempo de início (`onset`); `check` = faltou um número e o mestre confere. */
export interface FollowUp {
    name: string
    state?: 'immune' | 'onset' | 'check' | 'applied'
    onset?: string
    against?: Defense
    dc?: number
    degree?: VerdictDegree
    save?: { d20: number; mod: number }
    stage?: number
    damage?: number
    effects?: string[]
}
export type Defense = 'fortitude' | 'reflex' | 'will' | 'perception'
export interface Verdict {
    /** `attack`: d20 contra a CA. `save`: o alvo rolou. `check`: d20 contra uma CD do alvo. `heal`: curou, feriu (Fortitude) ou nada.
     *  `effect`: magia sem teste (Haste). */
    kind: 'attack' | 'save' | 'check' | 'heal' | 'effect'
    /** Um por alvo; em vários raios ou Golpes, um por disparo, na ordem. */
    lines: VerdictLine[]
    against?: Defense
    /** CD da salvaguarda pedida por um monstro (só em `save`). */
    dc?: number
    /** O servidor aplicou tudo sozinho: o mestre não tem o que conferir. */
    auto?: true
}

/** Rolagem sem dano a aplicar (perícia, magia de efeito): o servidor só diz o grau. */
export interface Versus {
    combatId: string
    ids: string[]
    against: 'ac' | 'dc' | 'save' | 'grant'
    defense?: Defense
    /** `ac`: quais alvos estão desprevenidos contra este ataque, na ordem de `ids`. */
    offGuard?: boolean[]
    /** CD de quem conjura, quando `against` é 'save'. */
    dc?: number
    /** Traço incapacitation: quem está ACIMA deste nível fica um grau melhor. */
    incap?: number
    /** `save`: as condições de cada grau, lidas do texto da magia. O servidor aplica. */
    effects?: Partial<Record<VerdictDegree, VersusEffect[]>>
    /** `grant`: magia sem teste que dá um efeito conhecido ao alvo (`spellEffects.ts`). */
    grant?: { spell: string; rank: number; label: string }
}
/** `label`: o texto na língua de quem conjurou. `lasts`: o prazo no turno de quem conjurou (`source`) ou de quem sofreu. */
export interface VersusEffect { id: string; value: number; label: string; lasts?: { turns: number; of: 'source' | 'target'; at: 'start' | 'end' } }

const DEGREES: readonly string[] = ['critFail', 'fail', 'success', 'critSuccess']
const DEFENSES: readonly string[] = ['fortitude', 'reflex', 'will', 'perception']

function saveDie(raw: unknown): VerdictLine['save'] | null {
    const s = raw as { d20?: unknown; mod?: unknown } | null | undefined
    return s && Number.isInteger(s.d20) && (s.d20 as number) >= 1 && (s.d20 as number) <= 20 && Number.isInteger(s.mod) && Math.abs(s.mod as number) <= 99
        ? { d20: s.d20 as number, mod: s.mod as number } : null
}
function flatDie(raw: unknown): VerdictLine['flat'] | null {
    const f = raw as { d20?: unknown; dc?: unknown } | null | undefined
    return f && Number.isInteger(f.d20) && (f.d20 as number) >= 1 && (f.d20 as number) <= 20 && Number.isInteger(f.dc) && (f.dc as number) >= 1 && (f.dc as number) <= 20
        ? { d20: f.d20 as number, dc: f.dc as number } : null
}
export const effectList = (raw: unknown): string[] =>
    Array.isArray(raw) ? raw.filter((e): e is string => typeof e === 'string' && !!e).slice(0, 8).map((e) => e.slice(0, 80)) : []

/** ESPELHO em `roll-store.js`. */
function followUp(raw: unknown): FollowUp | null {
    const f = raw as Record<string, unknown> | null | undefined
    if (!f || typeof f !== 'object' || typeof f.name !== 'string' || !f.name) return null
    const save = saveDie(f.save)
    const effects = effectList(f.effects)
    const int = (v: unknown, max: number) => Number.isInteger(v) && (v as number) > 0 && (v as number) <= max
    return { name: f.name.slice(0, 120),
        ...(f.state === 'immune' || f.state === 'onset' || f.state === 'check' || f.state === 'applied' ? { state: f.state } : {}),
        ...(typeof f.onset === 'string' && f.onset ? { onset: f.onset.slice(0, 40) } : {}),
        ...(DEFENSES.includes(f.against as string) ? { against: f.against as Defense } : {}), ...(int(f.dc, 999) ? { dc: f.dc as number } : {}),
        ...(DEGREES.includes(f.degree as string) ? { degree: f.degree as VerdictDegree } : {}), ...(save ? { save } : {}),
        ...(int(f.stage, 12) ? { stage: f.stage as number } : {}), ...(int(f.damage, 99999) ? { damage: f.damage as number } : {}),
        ...(effects.length ? { effects } : {}) }
}

/** ESPELHO em `roll-store.js`. */
export function sanitizeVerdict(raw: unknown): Verdict | null {
    const v = raw as Record<string, unknown> | null
    if (!v || typeof v !== 'object' || !['attack', 'save', 'check', 'heal', 'effect'].includes(v.kind as string)
        || !Array.isArray(v.lines) || !v.lines.length || v.lines.length > 80) return null
    const lines: VerdictLine[] = []
    for (const l of v.lines as Array<Record<string, unknown> | null>) {
        if (!l || typeof l.name !== 'string' || !l.name) return null
        const save = v.kind === 'save' || v.kind === 'heal' ? saveDie(l.save) : null
        const flat = flatDie(l.flat)
        const effects = effectList(l.effects)
        const after = v.kind === 'attack' ? followUp(l.after) : null
        const crits = v.kind === 'attack' && Array.isArray(l.crits) ? l.crits.slice(0, 8).flatMap((c) => followUp(c) ?? []) : []
        lines.push({
            name: l.name.slice(0, 120),
            ...(DEGREES.includes(l.degree as string) ? { degree: l.degree as VerdictDegree } : {}),
            ...(Number.isInteger(l.damage) && (l.damage as number) >= 0 && (l.damage as number) <= 99999 ? { damage: l.damage as number } : {}),
            ...(Number.isInteger(l.healed) && (l.healed as number) >= 0 && (l.healed as number) <= 99999 ? { healed: l.healed as number } : {}),
            ...(save ? { save } : {}), ...(flat ? { flat } : {}), ...(effects.length ? { effects } : {}), ...(after ? { after } : {}), ...(crits.length ? { crits } : {}),
        })
    }
    return { kind: v.kind as Verdict['kind'], lines, ...(DEFENSES.includes(v.against as string) ? { against: v.against as Defense } : {}),
        ...(v.kind === 'save' && Number.isInteger(v.dc) && (v.dc as number) > 0 && (v.dc as number) <= 999 ? { dc: v.dc as number } : {}),
        ...(v.auto === true ? { auto: true as const } : {}) }
}

function sanitizeEffects(raw: unknown): Versus['effects'] {
    const out: NonNullable<Versus['effects']> = {}
    for (const degree of DEGREES) {
        const list = (raw as Record<string, unknown> | null | undefined)?.[degree]
        if (!Array.isArray(list)) continue
        const kept = (list as Array<Record<string, unknown> | null>).slice(0, 8).flatMap((e): VersusEffect[] => {
            if (!e || typeof e.id !== 'string' || !/^[a-z-]{2,24}$/.test(e.id) || !Number.isInteger(e.value) || (e.value as number) < 1 || (e.value as number) > 10
                || typeof e.label !== 'string' || !e.label) return []
            const l = e.lasts as Record<string, unknown> | null | undefined
            const lasts = l && Number.isInteger(l.turns) && (l.turns as number) >= 1 && (l.turns as number) <= 100
                && (l.of === 'source' || l.of === 'target') && (l.at === 'start' || l.at === 'end')
                ? { turns: l.turns as number, of: l.of as 'source' | 'target', at: l.at as 'start' | 'end' } : null
            return [{ id: e.id, value: e.value as number, label: e.label.slice(0, 80), ...(lasts ? { lasts } : {}) }]
        })
        if (kept.length) out[degree as VerdictDegree] = kept
    }
    return Object.keys(out).length ? out : undefined
}

/** ESPELHO em `roll-store.js`. Um sim ou não por ataque; todos "não" é o mesmo que nada. */
export const sanitizeOffGuard = (raw: unknown, size: number): boolean[] | null =>
    Array.isArray(raw) && raw.length === size && raw.every(v => typeof v === 'boolean') && raw.includes(true) ? [...raw] as boolean[] : null

/** A mesa lê que o −2 entrou; a CA não aparece. */
export const OFF_GUARD_NOTE = tr('Alvo desprevenido: −2 na CA', 'Off-guard target: −2 AC')

/** ESPELHO em `roll-store.js`. `null` = recusada. */
export function sanitizeVersus(raw: unknown, hasCheck: boolean): Versus | null {
    const v = raw as Record<string, unknown> | null
    const ids = Array.isArray(v?.ids) ? v.ids as unknown[] : []
    if (!v || typeof v.combatId !== 'string' || !/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(v.combatId)
        || !ids.length || ids.length > 80 || new Set(ids).size !== ids.length
        || ids.some(id => typeof id !== 'string' || !/^[a-z0-9-]{1,64}$/i.test(id))) return null
    const base = { combatId: v.combatId, ids: [...ids] as string[] }
    const offGuard = sanitizeOffGuard(v.offGuard, ids.length)
    if (v.against === 'ac') return hasCheck ? { ...base, against: 'ac', ...(offGuard ? { offGuard } : {}) } : null
    if (v.against === 'grant') {
        const g = v.grant as Record<string, unknown> | null | undefined
        return !hasCheck && g && typeof g.spell === 'string' && !!g.spell && typeof g.label === 'string' && Number.isInteger(g.rank) && (g.rank as number) >= 0 && (g.rank as number) <= 10
            ? { ...base, against: 'grant', grant: { spell: g.spell.slice(0, 60), rank: g.rank as number, label: g.label.slice(0, 80) } } : null
    }
    if (!DEFENSES.includes(v.defense as string)) return null
    const defense = v.defense as Defense
    if (v.against === 'dc') return hasCheck ? { ...base, against: 'dc', defense } : null
    if (v.against !== 'save' || hasCheck || defense === 'perception') return null
    const effects = sanitizeEffects(v.effects)
    return Number.isInteger(v.dc) && (v.dc as number) > 0 && (v.dc as number) <= 999
        ? { ...base, against: 'save', defense, dc: v.dc as number, ...(Number.isInteger(v.incap) && (v.incap as number) >= 0 && (v.incap as number) <= 60 ? { incap: v.incap as number } : {}), ...(effects ? { effects } : {}) } : null
}

export const isMiss = (degree?: VerdictDegree) => degree === 'fail' || degree === 'critFail'

const DEFENSE_NAME: Record<Defense, string> = {
    fortitude: 'Fortitude', reflex: tr('Reflexos', 'Reflex'), will: tr('Vontade', 'Will'), perception: tr('Percepção', 'Perception'),
}
export const defenseName = (d: Defense | undefined): string => (d ? DEFENSE_NAME[d] : tr('defesa', 'defense'))
const SAVED: Record<VerdictDegree, string> = {
    critSuccess: tr('teve SUCESSO CRÍTICO', 'CRITICALLY SUCCEEDED'), success: tr('passou', 'succeeded'),
    fail: tr('falhou', 'failed'), critFail: tr('teve FALHA CRÍTICA', 'CRITICALLY FAILED'),
}

type Source = Pick<TableRoll, 'title' | 'by'> & { check?: Pick<NonNullable<TableRoll['check']>, 'd20' | 'total'> }

/** A frase que a mesa lê: quem acertou ou errou quem, quem passou em qual efeito. Nunca diz a CA nem a CD do alvo. */
export function verdictText(verdict: Verdict, line: VerdictLine, roll: Source): string {
    const { name, degree } = line
    const { check } = roll
    const n = check?.total ?? ''
    const { flat } = line
    if (flat && flat.d20 < flat.dc) return tr(`${roll.title} não atingiu ${name}: teste simples ${flat.d20} contra CD ${flat.dc}`, `${roll.title} missed ${name}: flat check ${flat.d20} vs DC ${flat.dc}`)
    if (verdict.kind === 'attack') {
        if (!check) return tr(`${roll.title} acertou ${name}`, `${roll.title} hit ${name}`)
        if (degree === 'critSuccess') return tr(`ACERTO CRÍTICO! Ataque ${n} em ${name}`, `CRITICAL HIT! Attack ${n} on ${name}`)
            + (check.d20 === 20 ? tr(' (20 natural)', ' (natural 20)') : tr(' (10 ou mais acima da CA)', ' (10 or more over the AC)'))
        if (degree === 'success') return tr(`Ataque ${n} acertou ${name}`, `Attack ${n} hit ${name}`)
        if (degree === 'fail') return tr(`Ataque ${n} errou ${name}`, `Attack ${n} missed ${name}`)
        if (degree === 'critFail') return tr(`Ataque ${n} errou ${name} (erro crítico)`, `Attack ${n} missed ${name} (critical miss)`)
        return tr(`Ataque ${n} em ${name}: o mestre confere`, `Attack ${n} on ${name}: the GM checks`)
    }
    const defense = defenseName(verdict.against)
    const effect = roll.by ? tr(`${roll.title} de ${roll.by}`, `${roll.by}'s ${roll.title}`) : roll.title
    if (verdict.kind === 'heal' && !degree) return line.healed ? tr(`${effect} curou ${line.healed} PV de ${name}`, `${effect} healed ${name} for ${line.healed} HP`)
        : line.healed === 0 ? tr(`${name} já estava com os PV cheios`, `${name} was already at full HP`) : tr(`${effect} não afeta ${name}`, `${effect} doesn't affect ${name}`)
    if (verdict.kind === 'effect') return tr(`${effect} em ${name}`, `${effect} on ${name}`)
    if (verdict.kind === 'check') {
        if (!degree) return tr(`${n} contra ${defense} de ${name}: o mestre confere`, `${n} against ${name}'s ${defense}: the GM checks`)
        const who = roll.by || tr('O teste', 'The check')
        return tr(`${who} ${SAVED[degree]} contra ${name} (${defense})`, `${who} ${SAVED[degree]} against ${name} (${defense})`)
    }
    // Sem grau e com efeito escrito ("Imune"): não houve salvaguarda a fazer.
    if (!degree && line.effects?.length) return tr(`${effect} não afeta ${name}`, `${effect} doesn't affect ${name}`)
    return degree
        ? tr(`${name} ${SAVED[degree]} no teste de ${defense} contra ${effect}`, `${name} ${SAVED[degree]} on the ${defense} save against ${effect}`)
        : tr(`${name}: falta o teste de ${defense} contra ${effect}`, `${name}: ${defense} save against ${effect} pending`)
}

/** Tudo que veio depois do acerto, na ordem de leitura: as runas, depois o veneno. */
export const followUps = (line: VerdictLine): FollowUp[] => [...(line.crits ?? []), ...(line.after ? [line.after] : [])]

/** "Cloud Giant falhou no teste de Fortitude contra Toxic Effluence · estágio 1". */
export function followUpText(who: string, f: FollowUp): string {
    if (f.state === 'immune') return tr(`${who} é imune a ${f.name}`, `${who} is immune to ${f.name}`)
    if (f.state === 'applied') return tr(`${f.name} em ${who}`, `${f.name} on ${who}`)
    if (!f.degree) return tr(`${f.name} em ${who}: o mestre confere a salvaguarda`, `${f.name} on ${who}: the GM checks the save`)
    const save = tr(`${who} ${SAVED[f.degree]} no teste de ${defenseName(f.against)} contra ${f.name}`, `${who} ${SAVED[f.degree]} on the ${defenseName(f.against)} save against ${f.name}`)
    return save + (f.state === 'onset' ? tr(`: o efeito começa em ${f.onset}`, `: the effect starts after ${f.onset}`)
        : f.stage ? tr(` · estágio ${f.stage}`, ` · stage ${f.stage}`) : '')
}

/** O grau não é o que d20, total e CD dão sozinhos: a mesa precisa saber que algo o mudou (incapacitação, Evasion). */
export function adjustedSave({ dc }: Pick<Verdict, 'dc'>, { degree, save }: Pick<VerdictLine, 'degree' | 'save'>): boolean {
    if (!dc || !degree || !save) return false
    const over = save.d20 + save.mod - dc
    const base = (over >= 10 ? 3 : over >= 0 ? 2 : over > -10 ? 1 : 0) + (save.d20 === 20 ? 1 : save.d20 === 1 ? -1 : 0)
    return DEGREES[Math.max(0, Math.min(3, base))] !== degree
}

/** "False Hydra recebeu 27 de dano", ou null se ainda não caiu nada. */
export const verdictDamage = (line: VerdictLine): string | null =>
    line.damage === undefined || line.damage === 0 && (isMiss(line.degree) || line.degree === 'critSuccess') ? null
        : line.damage === 0 ? tr(`${line.name} não sofreu dano`, `${line.name} took no damage`)
            : tr(`${line.name} recebeu ${line.damage} de dano`, `${line.name} took ${line.damage} damage`)

/** Bom para quem rolou? Acerto e falha do alvo, sim. `null` = ainda não se sabe. */
export const favors = (verdict: Verdict, line: VerdictLine): boolean | null =>
    line.healed || verdict.kind === 'effect' ? true : !line.degree ? (verdict.kind === 'attack' && line.damage !== undefined ? true : null)
        : verdict.kind === 'save' || verdict.kind === 'heal' ? isMiss(line.degree) : !isMiss(line.degree)
