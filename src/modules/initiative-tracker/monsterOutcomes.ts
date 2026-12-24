// O que cada GRAU de uma habilidade ou magia de monstro faz: dano, dano persistente e condições com prazo. Lê a prosa em
// inglês da AON, na tabela ("Failure: The creature takes 4d8 sonic damage and is deafened…") ou na frase ("On a failure, …",
// "or become sickened 1 (sickened 2 on a critical failure)"). O que o texto condiciona ("if", "while", "or", "chosen by")
// fica com o mestre: na dúvida, nada é aplicado.
import type { CritPersistent } from '../../dice/tableRoll'
import { tr } from '../../i18n'
import { CONDITIONS_BY_ID } from '../character-viewer/conditions'
import { canonicalDamageType, DAMAGE_TYPES, damageTypeLabel, type DamageType } from './defenses'
import { parseFormula } from './dice'
import type { Degree } from './resolution'

/** Até quando: `turns` vezes o início ou o fim do turno de quem causou (`source`) ou de quem sofreu (`target`). */
export interface Lasts { turns: number | string; of: 'source' | 'target'; at: 'start' | 'end' }
export interface OutcomeCondition { id: string; value: number; lasts?: Lasts }
export interface DamagePiece { formula: string; type: DamageType }
export interface Outcome {
    /** `times`: metade, cheio ou dobro destas parcelas. Dois graus com as mesmas parcelas dividem a mesma rolagem. */
    damage?: { parts: DamagePiece[]; times: 0.5 | 1 | 2 }
    persistent?: CritPersistent[]
    /** PV que recupera; o que passa do máximo vira PV temporários (Drink Blood). */
    heal?: number
    conditions: OutcomeCondition[]
}
export type Outcomes = Partial<Record<Degree, Outcome>> & {
    /** O texto tem um dano por grau que não deu para ler: o mestre aplica o dano. */
    manual?: true
}

const TYPES = [...DAMAGE_TYPES.filter(t => t !== 'untyped' && t !== 'precision'), 'positive', 'negative', 'good', 'evil', 'lawful', 'chaotic'].join('|')
const AMOUNT = String.raw`\d+\s*d\s*\d+(?:\s*[+-]\s*\d+)?|\d+`
const PERSISTENT = new RegExp(String.raw`(?<![+\d-])(${AMOUNT})\s+persistent\s+(${TYPES})(?:\s+damage)?`, 'gi')
const PIECE = new RegExp(String.raw`(?<![+\d-])(${AMOUNT})\s+(${TYPES})\b(?!\s+(?:or|resistance|weakness))(?:\s+damage)?`, 'gi')
const ANY_DAMAGE = new RegExp(String.raw`(?<![+\d-])(?:${AMOUNT})\s+(?:(?:extra|additional|${TYPES})\s+)*(?:(?:${TYPES})\b|damage\b)`, 'gi')

const formulaOf = (text: string) => text.replace(/\s+/g, '')

/** As parcelas do trecho, ou null se algum número de dano ficou sem tipo canônico. */
function pieces(text: string): DamagePiece[] | null {
    const bare = text.replace(PERSISTENT, ' ')
    const found = [...bare.matchAll(PIECE)].map(m => ({ formula: formulaOf(m[1]), type: canonicalDamageType(m[2].toLowerCase()) }))
    if (found.some(p => !p.type || !parseFormula(p.formula)) || found.length !== (bare.match(ANY_DAMAGE) ?? []).length) return null
    return found as DamagePiece[]
}

const persistentOf = (text: string): CritPersistent[] => [...text.matchAll(PERSISTENT)].flatMap(m => {
    const type = canonicalDamageType(m[2].toLowerCase())
    return type && !/^[^,.;]*\b(?:if|unless)\b/i.test(text.slice(m.index + m[0].length)) ? [{ formula: formulaOf(m[1]), type }] : []
})
export const doublePersistent = (list: readonly CritPersistent[]): CritPersistent[] => list.map(p => {
    if (p.formula.startsWith('2 ×')) return p
    return { ...p, formula: /d/i.test(p.formula) ? `2 × (${p.formula})` : String(2 * Number(p.formula)) }
})

// --- Condições ---------------------------------------------------------------

/** Só o que um efeito impõe a um alvo. Oculto, escondido e afins dependem de quem olha. */
const IMPOSED: Record<string, string> = {
    blinded: 'blinded', clumsy: 'clumsy', confused: 'confused', controlled: 'controlled', dazzled: 'dazzled', deafened: 'deafened', doomed: 'doomed',
    drained: 'drained', enfeebled: 'enfeebled', fascinated: 'fascinated', fatigued: 'fatigued', fleeing: 'fleeing', 'flat-footed': 'off-guard',
    frightened: 'frightened', grabbed: 'grabbed', immobilized: 'immobilized', 'off-guard': 'off-guard', paralyzed: 'paralyzed', petrified: 'petrified',
    prone: 'prone', restrained: 'restrained', sickened: 'sickened', slowed: 'slowed', stunned: 'stunned', stupefied: 'stupefied', unconscious: 'unconscious',
}
/** As condições que uma magia pode impor: o servidor recusa qualquer outra vinda da ficha. */
export const isImposed = (id: string) => Object.values(IMPOSED).includes(id)
const MENTION = new RegExp(String.raw`\b(${Object.keys(IMPOSED).join('|')})\b(?:\s+(\d+)\b(?!\s*(?:feet|rounds?|minutes?)))?`, 'gi')
/** O que vem logo antes de uma condição afirmada: "is", "becomes", "knocked", "and", ou o começo do trecho. */
const AFFIRMED = /(?:^|\b(?:is|are|be|become|becomes|becoming|falls?|falling|lands?|knocked|knocks (?:it|them|the (?:target|creature))|rendered|left|remains?|but|except|and|plus|also|instead|temporarily|permanently|automatically|then|both|now)|(?:it|they|he|she|creature|target)(?:'|’)(?:s|re)|,)\s*$/i
const NEGATED = /(?:\bcan(?:no|'|’)?t|\bnot|\bnever|\bno longer|\bavoid|\bfrom|\bor|\bif|\beither)\s+(?:(?:be|being|become|becoming|is|are|also)\s*)*$/i
const CONDITIONAL = /\b(?:if|while|when|whenever|once|unless|already|immune|chosen|choose|chooses|following|either|instead of|recovers?|remov\w+|no longer|until|awakens?|on a (?:failure|failed|success|critical)|each time|as long as|must|attempts?)\b/i
/** Têm fim próprio (Amedrontado cai sozinho) ou nenhum: não herdam o prazo da condição ao lado. */
const OWN_END = new Set(['stunned', 'frightened', 'sickened', 'prone', 'drained', 'doomed', 'grabbed', 'restrained'])

const WORDS = ['one', 'two', 'three', 'four', 'five', 'six']
const SPAN = String.raw`(\d+d\d+|\d+|${WORDS.join('|')})\s+(round|minute|hour|day|week|month|year)s?`
const LASTS = new RegExp(String.raw`\b(?:for|lasts?|(?:is|to))\s+(?:up to\s+)?${SPAN}|\buntil\s+the\s+(end|start|beginning)\s+of\s+(its|their|his|her|your|that creature(?:'|’)s|[^.,;]{1,60}?(?:'|’)s?)\s+next\s+turn|\buntil\s+(its|their|his|her|your)\s+next\s+turn\s+begins`, 'i')

/** O prazo escrito no trecho. `null` = há prazo, mas não cabe no relógio do combate (1 hora). */
function lastsIn(text: string): Lasts | null | undefined {
    const m = LASTS.exec(text)
    if (!m) return undefined
    if (m[3]) return { turns: 1, of: /^(?:its|their|his|her|that creature|the (?:target|creature|victim))/i.test(m[4]) ? 'target' : 'source', at: m[3].toLowerCase() === 'end' ? 'end' : 'start' }
    if (m[5]) return { turns: 1, of: /your/i.test(m[5]) ? 'source' : 'target', at: 'start' }
    const unit = m[2].toLowerCase()
    const count = WORDS.indexOf(m[1].toLowerCase()) + 1 || Number(m[1])
    if (unit === 'round') return { turns: /\dd\d/i.test(m[1]) ? m[1].toLowerCase() : count, of: 'source', at: 'start' }
    return unit === 'minute' && count <= 10 ? { turns: 10 * count, of: 'source', at: 'start' } : null
}

const sentencesOf = (text: string) => text.split(/(?<=[.;])\s+(?=[A-Z(]|on\b)/)

/** "the revenant must", mas não "creatures within 60 feet of Fionn must". */
function savesItself(before: string, own: readonly string[]): boolean {
    const m = /((?:[\w'’-]+\s+){0,4})([\w'’-]+)\s+(?:must|can|has to)\s*$/i.exec(before)
    return !!m && own.includes(m[2].toLowerCase()) && !/\b(?:of|to|by|from|near|around|with|sees?|hits?|touch(?:es)?|non-\w+)\s/i.test(m[1])
}

const ownWords = (monster: string) => monster.toLowerCase().split(/[^a-z]+/).filter(w => w.length > 3)

function conditionsIn(text: string, monster: string): OutcomeCondition[] {
    const out = new Map<string, OutcomeCondition>()
    const own = ownWords(monster)
    for (const sentence of sentencesOf(text)) {
        const subject = /^(?:the|a|an)\s+((?:[\w'’-]+\s+){0,4}?)(?:is|becomes?|falls?|can|gains?)\b/i.exec(sentence)?.[1].toLowerCase().trim().split(/\s+/) ?? []
        // "The dragon is slowed 1": o efeito é no próprio monstro.
        if (subject.some(w => own.includes(w)) || /\bone of the following\b/i.test(sentence)) continue
        const found = [...sentence.matchAll(MENTION)]
        let next: Lasts | null | undefined
        // De trás para a frente: "blinded and stupefied 2 for 1 minute" vale para as duas.
        for (let i = found.length - 1; i >= 0; i--) {
            const m = found[i]
            const id = IMPOSED[m[1].toLowerCase()]
            const end = m.index + m[0].length
            const tail = sentence.slice(end, found[i + 1]?.index)
            const joined = found[i + 1] && /^\s*,?\s*(?:and\s+)?(?:is\s+|are\s+|also\s+)*$/i.test(tail)
            // O prazo da imunidade, da penalidade ou do que vem depois não é o da condição.
            const spelled = lastsIn(tail.split(OWN_END.has(id) ? /\b(?:immune|immunity|while|which)\b|\band (?:takes?|can(?:no|'|’)?t?|gains?|has|loses?)\b/i : /\b(?:immune|immunity|while|which)\b/i)[0])
            const lasts = spelled !== undefined ? spelled : joined && !OWN_END.has(id) ? next : undefined
            next = spelled !== undefined || joined ? lasts ?? spelled ?? next : undefined
            const before = sentence.slice(0, m.index)
            const context = before.replace(new RegExp(LASTS.source, 'gi'), ' ')
            const gains = /\bgains? the\s*$/i.test(before) && /^\s*condition\b/i.test(tail)
            // "you are stunned 1" (Banishment): é quem conjurou.
            if (/\byou(?:\s+(?:are|become)|(?:'|’)re)\s+(?:also\s+)?$/i.test(before)) continue
            if (!gains && (!AFFIRMED.test(before) || /^\s*condition\b/i.test(tail)) || NEGATED.test(before) || CONDITIONAL.test(context) || /^\s*,?\s*or\b/i.test(tail)
                // "increases by 1", "sickened condition", "stupefied value".
                || /^\s*(?:value|creature|target|by \d)/i.test(tail)
                // "slowed 1 for 1 round if the Strike dealt bludgeoning damage".
                || /^[^,.;]*\b(?:if|unless)\b/i.test(tail)) continue
            const { valued } = CONDITIONS_BY_ID[id]
            // "stunned for 1 round" perde o turno inteiro.
            const value = !valued ? 1 : m[2] ? Number(m[2]) : id === 'stunned' ? (lasts ? 3 : 0) : 1
            if (!value || value > 10) continue
            const seen = out.get(id)
            if (!seen || seen.value <= value) out.set(id, { id, value, ...(lasts ? { lasts } : {}) })
        }
    }
    return [...out.values()].reverse()
}

const mergeConditions = (base: readonly OutcomeCondition[], over: readonly OutcomeCondition[]) =>
    [...base.filter(b => !over.some(o => o.id === b.id)), ...over.map(o => {
        const same = base.find(b => b.id === o.id)
        return same?.lasts && !o.lasts ? { ...o, lasts: same.lasts } : o
    })]

// --- Um grau -----------------------------------------------------------------

const LATER = /^(?:If|When|Whenever|Each time|Every time|At the (?:end|start|beginning)|Once|While|Until|As long as)\b/
interface Base { parts: DamagePiece[]; persistent: CritPersistent[] }
const NOTHING: Outcome = { conditions: [] }

/** `null` no dano = o texto tem um número que não deu para ler. */
function readOutcome(section: string, inherited: Outcome, base: Base | null, monster: string): { outcome: Outcome; unread: boolean } {
    const said = conditionsIn(section, monster)
    // "Whenever the target…, it takes 2d12", "At the end of each of its turns…": dano de depois, não deste teste.
    const text = sentencesOf(section).filter(s => !LATER.test(s)).join(' ')
    let conditions = mergeConditions(inherited.conditions, said)
    // "As failure, but for 1 minute": muda só o prazo do que já valia.
    const longer = /\b(?:but|except)\s+(?:that\s+)?(?:for\s|(?:the\s+)?(?:duration|effects?|conditions?|penalty)\s+(?:is|are|lasts?|changes? to|increases? to)\s)/i.exec(text)
    if (longer && !said.length) {
        const lasts = lastsIn(text.slice(longer.index))
        if (lasts !== undefined) conditions = conditions.map(({ id, value }) => ({ id, value, ...(lasts ? { lasts } : {}) }))
    }

    let { damage, persistent } = inherited
    let unread = false
    const own = pieces(text)
    const also = /\b(?:also|additional|additionally|extra|plus)\b/i.test(text)
    const scale = /\b(half|full|double|twice)\s+(?:the\s+|that\s+|as much\s+)?(?:\w+\s+){0,3}?damage\b|\b(takes? the damage)\b|\bdamage is (doubled)\b/i.exec(text)
    if (!own) unread = true
    else if (own.length) {
        const same = base && own.length === base.parts.length && own.every((p, i) => p.formula === base.parts[i].formula && p.type === base.parts[i].type)
        damage = also && damage && damage.times === 1 ? { parts: [...damage.parts, ...own], times: 1 } : also && damage ? undefined : { parts: same ? base.parts : own, times: 1 }
        if (!damage) unread = true
    }
    if (scale && !own?.length) {
        const word = (scale[1] ?? scale[3] ?? 'full').toLowerCase()
        const times = word === 'half' ? 0.5 : word === 'full' ? 1 : 2
        const from = damage?.parts ?? base?.parts
        if (from?.length) damage = { parts: from, times }
        else if (!base?.persistent.length) unread = true
        if (base?.persistent.length && !persistent) persistent = times === 0.5 ? undefined : times === 2 ? doublePersistent(base.persistent) : base.persistent
        else if (persistent && times === 2) persistent = doublePersistent(persistent)
    }
    if (/\bno damage\b/i.test(text)) damage = undefined
    if (/\bno (?:\w+ )?persistent\b/i.test(text)) persistent = undefined
    const lasting = persistentOf(text)
    if (lasting.length) persistent = lasting
    return { outcome: { ...(damage ? { damage } : {}), ...(persistent?.length ? { persistent } : {}), conditions }, unread }
}

const LABEL = /\b(Critical Success|Critical Failure|Success|Failure)(?::\s+|\s+(?=[A-Z–−-]|\d))/g
const LABEL_DEGREE: Record<string, Degree> = { 'Critical Success': 'critSuccess', Success: 'success', Failure: 'fail', 'Critical Failure': 'critFail' }
const ORDER: Degree[] = ['critSuccess', 'success', 'fail', 'critFail']

/** O dano que os graus chamam de "half", "full" e "double damage": um só na introdução, fora do que é do acerto do Golpe. */
function introDamage(intro: string): Base | null {
    const found = sentencesOf(intro).filter(s => !ON_HIT.test(s)).map(s => ({ parts: pieces(s), persistent: persistentOf(s) }))
        .filter(s => !s.parts || s.parts.length || s.persistent.length)
    return found.length === 1 && found[0].parts ? { parts: found[0].parts, persistent: found[0].persistent } : null
}

/** A tabela de graus do texto. `from` = as parcelas já elevadas de uma magia, no lugar das escritas na introdução. */
function tableOutcomes(text: string, monster: string, from?: Base): Outcomes | null {
    const labels = [...text.matchAll(LABEL)]
    if (!labels.some(l => l[1] === 'Failure' || l[1] === 'Critical Failure' || l[1] === 'Critical Success')) return null
    const base = from ?? introDamage(text.slice(0, labels[0].index))
    const out: Outcomes = {}
    const sections = new Map<Degree, string>()
    labels.forEach((l, i) => {
        const degree = LABEL_DEGREE[l[1]]
        if (!sections.has(degree)) sections.set(degree, text.slice(l.index + l[0].length, labels[i + 1]?.index).trim())
    })
    // "As success" e "As failure" olham para um grau já lido, para qualquer lado.
    const read = (degree: Degree, depth = 0): Outcome => {
        if (out[degree]) return out[degree]!
        const section = sections.get(degree)
        if (section === undefined || depth > 3) return NOTHING
        const as = /^(?:As|Same as|Per)\s+(?:a\s+|for\s+)?(critical success|critical failure|success|failure)\b/i.exec(section)
        // "It then takes the effects of a failure" (Laughing Fit).
        const falls = degree === 'critFail' && /\b(?:the failure effects|the effects of a failure)\b/i.test(section)
        const label = falls ? 'Failure' : as && as[1].toLowerCase().replace(/\b\w/g, c => c.toUpperCase())
        const { outcome, unread } = readOutcome(section, label ? read(LABEL_DEGREE[label], depth + 1) : NOTHING, base, monster)
        if (unread) out.manual = true
        out[degree] = outcome
        return outcome
    }
    for (const degree of ORDER) read(degree)
    // Sem "Critical Failure" na tabela, a falha crítica é a falha; sem "Critical Success", o sucesso.
    if (!sections.has('critFail') && out.fail) out.critFail = out.fail
    if (!sections.has('critSuccess') && out.success) out.critSuccess = out.success
    return finish(out)
}

export const withoutDamage = ({ persistent, conditions }: Outcome): Outcome => ({ ...(persistent ? { persistent } : {}), conditions })

/** Dano que o app não leu inteiro não é aplicado pela metade: ficam só as condições. */
function finish(out: Outcomes): Outcomes | null {
    if (out.manual) for (const degree of ORDER) if (out[degree]) out[degree] = withoutDamage(out[degree]!)
    return ORDER.some(d => out[d] && (out[d]!.damage || out[d]!.persistent || out[d]!.conditions.length)) ? out : null
}

/** O texto de cada grau, na língua em que a descrição estiver: o que a magia faz e não é dano nem condição ("obedece à ordem"). */
export function degreeTexts(description: string): Partial<Record<Degree, string>> {
    const labels = [...description.matchAll(/(?:^|(?<=[.!?)\n*]\s*))\**(Critical Success|Critical Failure|Success|Failure|Sucesso Crítico|Falha Crítica|Fracasso Crítico|Sucesso|Falha|Fracasso)\**:?\s+(?=[A-ZÀ-Ý])/gi)]
    const out: Partial<Record<Degree, string>> = {}
    labels.forEach((l, i) => {
        const name = l[1].toLowerCase()
        const good = /succ|sucess/.test(name)
        const degree: Degree = /cr[ií]tic/.test(name) ? (good ? 'critSuccess' : 'critFail') : good ? 'success' : 'fail'
        out[degree] ??= description.slice(l.index + l[0].length, labels[i + 1]?.index).trim()
    })
    // "Como uma falha, mas…": sozinho não diz nada a quem lê.
    for (const [degree, base] of [['success', 'critSuccess'], ['critSuccess', 'success'], ['fail', 'success'], ['critFail', 'fail'], ['critFail', 'success']] as const) {
        const like = out[degree]?.match(/^(?:as|como|igual a)\s+(?:an?\s+|uma?\s+|no\s+|na\s+|em\s+)?(success|failure|sucesso|falha|fracasso)(?!\s+(?:critical|cr[ií]tic))/i)?.[1].toLowerCase()
        if (like && out[base] && /^suc/.test(like) === (base === 'success')) out[degree] = `${out[base]} ${out[degree]}`
    }
    return labels.length > 1 ? out : {}
}

const ON_CRIT = /\(([^()]*?)\s+on a critical failure\)|,?\s+or\s+([^,.;()]*?)\s+on a critical failure\b/i
const LEAD = new RegExp([
    String.raw`\bon a (critical failure|failure|failed save|success(?:ful save)?|critical success)\b(?! or)`,
    String.raw`\b(?:if|when) (?:it|they|he|she|(?:the|a|that) (?:creature|target|victim|save)) (critically fails?|fails?|succeeds?)\b(?! (?:the |this |that )?second\b)(?: (?:at )?(?:its|the|this|their|his|her) (?:save|saving throw))?`,
    String.raw`\b(?:a|an|any|each|the)? ?(?:creatures?|targets?|enem(?:y|ies))(?: in the area)? (?:that|who) (critically fails?|fails?|succeeds?)\b(?: (?:at )?(?:its|the|this|their) (?:save|saving throw))?`,
    String.raw`(?:succeeds?|attempts?|makes?) (?:at |on )?(?:an? )?(?:DC \d+ )?(?:basic )?(?:Reflex|Fortitude|Will)(?: save| saving throw)?(?: \([^)]*\))?,? or (?=(?:be|become|fall|take|suffer)\b)`,
].join('|'), 'gi')

/** "On a failure…", "or become sickened 1 (sickened 2 on a critical failure)": só falha e falha crítica. */
function proseOutcomes(text: string, monster: string): Outcomes | null {
    const out: Outcomes = {}
    const own = ownWords(monster)
    let fail: Outcome = NOTHING
    let crit: ((from: Outcome) => Outcome) | null = null
    let unread = false
    /** Na falha crítica a condição dita troca a da falha ("slowed 1; on a critical failure, stunned"), salvo "também" e "e". */
    const worse = (segment: string, was: ((from: Outcome) => Outcome) | null) => (from: Outcome) => {
        const base = was ? was(from) : from
        const text = segment.trim().replace(/^or\s+/i, '')
        const time = new RegExp(`^${SPAN}$`, 'i').test(text) ? lastsIn(`for ${text}`) : undefined
        if (time !== undefined) return { ...base, conditions: base.conditions.map(({ id, value }) => ({ id, value, ...(time ? { lasts: time } : {}) })) }
        const next = read(text, base)
        const said = conditionsIn(text, monster).map(c => c.id)
        if (!said.length || /^(?:and|plus)\b|\b(?:also|additionally|as well|in addition)\b/i.test(text)) return next
        return { ...next, conditions: next.conditions.filter(c => said.includes(c.id)) }
    }
    const read = (segment: string, from: Outcome) => {
        const r = readOutcome(segment, from, null, monster)
        unread ||= r.unread
        return r.outcome
    }
    for (const raw of sentencesOf(text)) {
        const extra = ON_CRIT.exec(raw)
        const sentence = extra ? raw.replace(ON_CRIT, ' ') : raw
        const leads = [...sentence.matchAll(new RegExp(LEAD.source, 'gi'))].filter(l => {
            // "The revolutionary must succeed at a DC 35 Will save or…": é o monstro que se salva.
            return !savesItself(sentence.slice(0, l.index), own)
        })
        leads.forEach((lead, i) => {
            const how = (lead[1] ?? lead[2] ?? lead[3] ?? 'fail').toLowerCase()
            const segment = sentence.slice(lead.index + lead[0].length, leads[i + 1]?.index).replace(/^[\s,]+/, '')
            if (/succe/.test(how) || !segment.trim()) return
            if (/critical/.test(how)) crit = worse(segment, crit)
            else fail = read(segment, fail)
        })
        if (extra && leads.length) crit = worse(extra[1] ?? extra[2], crit)
    }
    out.fail = fail
    out.critFail = crit ? (crit as (from: Outcome) => Outcome)(fail) : fail
    if (unread) out.manual = true
    return finish(out)
}

const SAVES = /\bDC\s*(\d+)\s+(?:basic\s+)?(Reflex|Fortitude|Will)\b/gi
const AFFLICTION = /\bStage 1\b/

/** A tabela ou a prosa de uma habilidade com UMA salvaguarda do alvo. Aflição (Stage 1…) é da tela de aflições. */
export function abilityOutcomes(text: string, monster: string): Outcomes | null {
    if (AFFLICTION.test(text)) return null
    const table = text.search(LABEL)
    const intro = table >= 0 ? text.slice(0, table) : text
    if (new Set([...intro.matchAll(SAVES)].map(m => m[1] + m[2].toLowerCase())).size !== 1) return null
    if (table < 0) return proseOutcomes(text, monster)
    // "after which Yobnobby must attempt a DC 17 flat check. Failure…": a tabela é do último teste citado, e ele tem de ser a salvaguarda.
    const last = [...intro.matchAll(/\b(?:flat|Acrobatics|Arcana|Athletics|Crafting|Deception|Diplomacy|Intimidation|Medicine|Nature|Occultism|Performance|Perception|Religion|Society|Stealth|Survival|Thievery|skill) check/g)].at(-1)
    const save = [...intro.matchAll(SAVES)].at(-1)!
    const before = intro.slice(0, save.index).replace(/\s+(?:attempt|succeed at|make)\s+an?\s*$/i, '')
    return last && last.index > save.index || savesItself(before, ownWords(monster)) ? null : tableOutcomes(text, monster)
}

/** O mesmo para a descrição em inglês de uma magia. `base` = o dano dela já no círculo conjurado. */
export function spellOutcomes(description: string, base: Base): Outcomes | null {
    if (AFFLICTION.test(description)) return null
    // As encarnações têm um segundo efeito ("Depart"), com a própria salvaguarda.
    const text = description.split(/\s(?:Depart\s|Heightened \()/)[0]
    return text.search(LABEL) >= 0 ? tableOutcomes(text, '', base) : proseOutcomes(text, '')
}

// --- Magia elevada -----------------------------------------------------------

/** Uma entrada "Heightened" que vale neste círculo. `counted` = o dano dela já entrou nas parcelas. */
export interface HeightenText { text: string; times: number; counted: boolean }

const TOUCHES = new RegExp(String.raw`\b(?:damage|effects? lasts?|${Object.keys(IMPOSED).join('|')})\b`, 'i')
/** A elevação mexe no que o app aplica? Mais alvos, alcance, área e duração da magia não mexem. */
export const touchesEffect = (text: string) => TOUCHES.test(text)

const BY_DEGREE = /(.*?)\s+on an? ((?:critical )?(?:success|failure))(?:,?\s*(?:and|or)\s+|,\s*|\.|$)/gi
const degreeOf = (words: string) => LABEL_DEGREE[words.toLowerCase().replace(/\b\w/g, c => c.toUpperCase())]

/** "unconscious for 1 round on a failure or 1 minute on a critical failure", "On a failure, …", "targets who critically fail are…". */
function restated(sentence: string): Partial<Record<Degree, OutcomeCondition[]>> | null {
    const out: Partial<Record<Degree, OutcomeCondition[]>> = {}
    const lead = /^On an? ((?:critical )?(?:success|failure)),\s*(.+)$/i.exec(sentence)
    const worst = /\b(?:who|that) critically fails? ((?:are|is|become)\b.+)$/i.exec(sentence)
    if (lead) out[degreeOf(lead[1])] = conditionsIn(lead[2], '')
    else if (worst) out.critFail = conditionsIn(worst[1], '')
    else {
        let last: OutcomeCondition[] = []
        for (const [, words, degree] of sentence.matchAll(BY_DEGREE)) {
            const said = conditionsIn(words, '')
            const time = said.length ? undefined : lastsIn(`for ${words}`)
            last = time !== undefined ? last.map(({ id, value }) => ({ id, value, ...(time ? { lasts: time } : {}) })) : said
            if (last.length) out[degreeOf(degree)] = last
        }
    }
    return ORDER.some(d => out[d]?.length) ? out : null
}

/** As condições no círculo conjurado. `left` = sobrou no texto algo que mexe no efeito e o app não entendeu. */
export function raiseOutcomes(base: Outcomes | null, entries: readonly HeightenText[]): { outcomes: Outcomes | null; left: boolean } {
    const out: Outcomes = { ...base }
    let left = false
    const put = (degree: Degree, conditions: OutcomeCondition[]) => {
        out[degree] = { ...(out[degree] ?? NOTHING), conditions: mergeConditions(out[degree]?.conditions ?? [], conditions) }
    }
    for (const entry of entries) {
        let named: Degree[] = []
        for (const sentence of sentencesOf(entry.text)) {
            if (!touchesEffect(sentence)) continue
            const lasts = /^the effects? lasts?\b/i.test(sentence) ? lastsIn(sentence) : undefined
            if (lasts !== undefined) {
                for (const d of ORDER) if (out[d]) out[d] = { ...out[d]!, conditions: out[d]!.conditions.map(({ id, value }) => ({ id, value, ...(lasts ? { lasts } : {}) })) }
                continue
            }
            const said = restated(sentence)
            if (said) {
                named = ORDER.filter(d => said[d]?.length)
                for (const d of named) put(d, said[d]!)
                continue
            }
            // "They fall prone and release what they're holding": vale para os graus da frase anterior.
            const more = named.length && /^They\b/.test(sentence) ? conditionsIn(sentence, '') : []
            if (more.length) { for (const d of named) put(d, more); continue }
            if (!(entry.counted && /\bdamage\b/i.test(sentence) && !MENTION_ANY.test(sentence))) left = true
        }
    }
    return { outcomes: finish(out), left }
}
const MENTION_ANY = new RegExp(MENTION.source, 'i')

// --- Golpe dentro de uma habilidade --------------------------------------------

const ON_CRIT_HIT = /\(([^()]*?)\s+on a critical hit\)/i
const ON_HIT = /\b(?:on a (?:successful )?hit|if (?:it|the strike|the attack|this strike) hits)\b(?: and deals damage)?,?/i
const MAKES_STRIKE = /\b(?:makes?|making|attempts?)\s+(?:an?|one)\s+(?:[\w'’-]+\s+){0,4}Strike\b|\bStrikes\s+(?:an?|the|one|with)\b|\battempts? to Strike\b/
const PRELUDE = /^.*?\bEffect\b/s

/** "Strikes a creature with their ranseur… On a hit, 4d8 more and deafened for 1 minute": o Golpe e o que ele acrescenta. */
export interface AbilityStrike<T> {
    strikes: T[]
    /** Dano a mais no acerto; `type` ausente = o do próprio Golpe. */
    parts: Array<{ formula: string; type?: DamageType }>
    hit: Outcome
    crit: Outcome
    /** A salvaguarda só vem se o Golpe acertar ("If the Strike hits, the target must succeed at…"). */
    saveOnHit: boolean
    /** Outras criaturas também se salvam ("each creature within 20 feet, including the target of the Strike"). */
    area: boolean
}

export function abilityStrike<T extends { name: string }>(text: string, monster: string, strikes: readonly T[]): AbilityStrike<T> | null {
    const effect = text.replace(PRELUDE, '')
    const table = effect.search(LABEL)
    const intro = table >= 0 ? effect.slice(0, table) : effect
    const at = intro.search(MAKES_STRIKE)
    // Um Golpe contra cada criatura ao alcance: rola-se um a um, pela linha do Golpe.
    if (at < 0 || !strikes.length || /\bStrike\b[^.;]{0,30}\bagainst (?:all|each|every|up to|two|three)\b/i.test(intro)) return null
    const said = intro.toLowerCase()
    const named = strikes.filter(s => said.includes(s.name.replace(/_/g, '').trim().toLowerCase()))
    const out: AbilityStrike<T> = { strikes: named.length ? named : [...strikes], parts: [], hit: NOTHING, crit: NOTHING, saveOnHit: false,
        area: /\b(?:each|every|all|any)\s+(?:[\w-]+\s+){0,4}(?:creatures?|enem(?:y|ies)|foes?|giants?|targets?)?\s*(?:with)?in\b/i.test(intro.slice(at)) }
    const sentences = sentencesOf(intro.slice(at))
    const first = sentences.findIndex(s => ON_HIT.test(s))
    if (first >= 0) {
        const hit = ON_HIT.exec(sentences[first])!
        const segment = sentences[first].slice(hit.index + hit[0].length)
        out.saveOnHit = !out.area
        // O que depende de outro teste ("must succeed at a DC 33 save or…") é da salvaguarda.
        const plain = segment.split(/\b(?:must|can|and attempts?)\b/i)[0]
        const more = ON_CRIT_HIT.exec(plain)
        const base = more ? plain.replace(ON_CRIT_HIT, ' ') : plain
        const lasting = persistentOf(base)
        if (/\b(?:additional|extra|also|plus)\b/i.test(base)) {
            const own = pieces(base)
            const same = /(\d+d\d+)\s+(?:(?:extra|additional)\s+)?damage\b/i.exec(base)
            out.parts = own?.length ? own : same ? [{ formula: same[1] }] : []
        }
        out.hit = { conditions: conditionsIn(base, monster), ...(lasting.length ? { persistent: lasting } : {}) }
        const next = /^On a critical hit,?\s*(.*)$/i.exec(sentences[first + 1] ?? '')
        const worse = conditionsIn(more?.[1] ?? next?.[1] ?? '', monster)
        out.crit = { ...out.hit, conditions: mergeConditions(out.hit.conditions, worse) }
    }
    return out
}

// --- Texto -------------------------------------------------------------------

export const lastsLabel = ({ turns, of, at }: Lasts): string => {
    if (of === 'source' && at === 'start') return turns === 1 ? tr('1 rodada', '1 round') : turns === 10 ? tr('1 minuto', '1 minute')
        : Number(turns) % 10 === 0 ? tr(`${Number(turns) / 10} minutos`, `${Number(turns) / 10} minutes`) : tr(`${turns} rodadas`, `${turns} rounds`)
    const when = at === 'end' ? tr('fim', 'end') : tr('início', 'start')
    return of === 'target' ? tr(`até o ${when} do próximo turno`, `until the ${when} of its next turn`)
        : tr(`até o ${when} do próximo turno do monstro`, `until the ${when} of the monster's next turn`)
}

/** "Surdo (1 minuto)", "Amedrontado 2". */
export const conditionLabel = ({ id, value, lasts }: OutcomeCondition): string => {
    const def = CONDITIONS_BY_ID[id]
    return `${def.name}${def.valued ? ` ${value}` : ''}${lasts ? ` (${lastsLabel(lasts)})` : ''}`
}

const pieceLabel = (p: { formula: string; type: string }) => `${p.formula} ${damageTypeLabel(p.type).toLowerCase()}`
const outcomeText = (o: Outcome): string => [
    o.damage && (o.damage.times === 1 ? '' : o.damage.times === 2 ? '2 × ' : '½ ') + (o.damage.times !== 1 && o.damage.parts.length > 1 ? `(${o.damage.parts.map(pieceLabel).join(' + ')})` : o.damage.parts.map(pieceLabel).join(' + ')),
    ...(o.persistent ?? []).map(p => tr(`${pieceLabel(p)} persistente`, `persistent ${pieceLabel(p)}`)), ...o.conditions.map(conditionLabel),
].filter(Boolean).join(', ')

/** "Falha: 4d8 sônico, Surdo (…)": o que a rolagem vai aplicar, para o mestre ler antes. Grau sem nada não aparece. */
export function effectSummary(outcomes: Outcomes | null, attack: boolean): Array<[string, string]> {
    const names: Record<Degree, string> = attack
        ? { critSuccess: tr('Acerto crítico', 'Critical hit'), success: tr('Acerto', 'Hit'), fail: tr('Erro', 'Miss'), critFail: tr('Erro crítico', 'Critical miss') }
        : { critSuccess: tr('Sucesso crítico', 'Critical success'), success: tr('Sucesso', 'Success'), fail: tr('Falha', 'Failure'), critFail: tr('Falha crítica', 'Critical failure') }
    // Do comum para o crítico, nos dois casos.
    const list = (attack ? [...ORDER].sort((a, b) => ORDER.indexOf(b) - ORDER.indexOf(a)) : ORDER).flatMap((d): Array<[string, string]> => {
        const text = outcomes?.[d] ? outcomeText(outcomes[d]!) : ''
        return text ? [[names[d], text]] : []
    })
    // Acerto e crítico (ou falha e falha crítica) iguais: uma linha só.
    return list.flatMap(([, text], i): Array<[string, string]> => {
        if (list.findIndex(([, t]) => t === text) !== i) return []
        const same = list.filter(([, t]) => t === text).map(([name]) => name)
        return [[same.map((n, k) => k ? n.toLowerCase() : n).join(tr(' e ', ' and ')), text]]
    })
}
