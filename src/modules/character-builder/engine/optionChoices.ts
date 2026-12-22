/**
 * Escolhas que o catálogo traz sem `flag` (Marshal Dedication, Witch's Armaments, Natural Senses…) e as regras que dependem delas
 * ("<rollOption>:<valor>" no predicado). `chosenRules` devolve as regras da entrada já com a escolha do jogador aplicada: a escolha
 * ganha a chave dela, a regra da opção escolhida perde o predicado e a das outras sai. Também monta os golpes desarmados.
 */
import { tr } from '../../../i18n'
import type { RuleEntry } from '../rules/types'
import type { BuildState } from '../types'
import { SKILL_KEYS } from './types'

type Rule = NonNullable<RuleEntry['rules']>[number]
type Choices = BuildState['choices']
export interface ChoiceScope { choices: Choices; slot: string; heritage?: string
    /** Nível em que o talento foi pego: o teto dos "Advanced …" é o de então, mesmo depois de subir (Player Core pg. 219; retreino, Player Core pg. 440). */
    takenAt?: number }

/** Escolha sem chave que não se pergunta, e quem responde por ela. */
const ANSWERED: Record<string, string> = {
    'feat-5120': 'armorTraining', 'feat-6409': 'armorTraining', 'feat-7892': 'armorTraining', 'feat-6196': 'armorTraining',
    'feat-5897': 'featOptions', 'feat-5783': 'featOptions',
    'feat-8077': 'SPEED_RULES', 'feat-8076': 'SPEED_RULES', 'feat-7175': 'exemplarChoices',
    // Ikon vestida: item novo ou um que já tem (War of Immortals pp. 43–47) não muda nada na ficha.
    ...Object.fromEntries([1, 3, 8, 12, 16, 18, 21].map((n) => [`ikon-${n}`, 'WORN'])),
}
/** `sanctification` é a da Origem; o segundo traço da Bloodline Mutation não muda número. */
const NOT_ASKED = new Set(['sanctification', 'bloodline-mutation-traits'])
export const answeredElsewhere = (entry: RuleEntry, rule: Rule): boolean =>
    !!ANSWERED[entry.aon?.id ?? ''] || NOT_ASKED.has(typeof rule.rollOption === 'string' ? rule.rollOption : '')

/** Draconic Codex pg. 216: nadar 15 pés (o catálogo diz 20) e escalar 20; quem já tem soma 5, que fica no aviso do talento. */
const SPEED_RULES: Record<string, Rule[]> = {
    'feat-8076': [{ key: 'BaseSpeed', selector: 'swim', value: 15 }], 'feat-8077': [{ key: 'BaseSpeed', selector: 'climb', value: 20 }],
}

/* ---------- Animal Attack (Howl of the Wild pp. 24–26) ---------- */

const ANIMAL_ATTACKS: [string, string, string, string[]][] = [
    ['antler', 'd6', 'piercing', ['finesse']], ['beak', 'd6', 'piercing', ['finesse']], ['claw', 'd4', 'slashing', ['agile', 'finesse']], ['fangs', 'd6', 'piercing', ['finesse']],
    ['fist', '', '', []], ['horn', 'd6', 'piercing', ['finesse']], ['jaws', 'd6', 'piercing', ['finesse']], ['tail', 'd6', 'bludgeoning', ['finesse', 'trip']],
    ['talon', 'd4', 'piercing', ['agile', 'finesse']], ['tongue', 'd6', 'bludgeoning', ['finesse']], ['wing', 'd4', 'bludgeoning', ['agile', 'finesse']],
]
const ANIMAL_ATTACK_RULES: Rule[] = [
    { key: 'ChoiceSet', flag: 'animalAttack', rollOption: 'animal-attack', choices: ANIMAL_ATTACKS.map(([value]) => ({ value, label: `PF2E.${value}` })) },
    ...ANIMAL_ATTACKS.filter(([, die]) => die).map(([slug, die, damageType, traits]): Rule => ({ key: 'Strike', slug, category: 'unarmed', group: 'brawling',
        damage: { base: { die, dice: 1, damageType } }, traits: [...traits, 'unarmed'], predicate: [`animal-attack:${slug}`] })),
]

/* ---------- Escolhas ---------- */

const camel = (text: string) => text.toLowerCase().replace(/[^a-z0-9]+([a-z0-9])/g, (_, c: string) => c.toUpperCase())
const valueAt = (choices: Choices, key: string) => { const c = choices[key]; return c && 'value' in c ? c.value : undefined }

/** "deception-trained" e "deception-expert" são a mesma escolha: a perícia. O catálogo escreve "imtimidation-trained". */
const RANKED = /^([a-z]+)-(?:trained|expert)$/
const rankedSkill = (value: unknown) => {
    const name = typeof value === 'string' ? RANKED.exec(value)?.[1].replace('imtimidation', 'intimidation') : undefined
    return name && (SKILL_KEYS as string[]).includes(name) ? name : undefined
}

/** Valor da opção: o texto, ou o `slug`/`constellation` do objeto. */
export const optionValue = (value: unknown): string | undefined => {
    if (typeof value === 'string') return value
    const o = (value ?? {}) as { slug?: unknown; constellation?: unknown }
    return typeof o.slug === 'string' ? o.slug : typeof o.constellation === 'string' ? o.constellation : undefined
}

type Truth = (term: string) => boolean | null
function evaluate(p: unknown, truth: Truth): boolean | null {
    const every = (list: unknown[]) => { const r = list.map((x) => evaluate(x, truth)); return r.includes(false) ? false : r.includes(null) ? null : true }
    if (typeof p === 'string') return truth(p)
    if (Array.isArray(p)) return every(p)
    const o = (p ?? {}) as Record<string, unknown>
    if (Array.isArray(o.and)) return every(o.and)
    if (Array.isArray(o.or)) { const r = o.or.map((x) => evaluate(x, truth)); return r.includes(true) ? true : r.includes(null) ? null : false }
    if ('not' in o) { const r = evaluate(o.not, truth); return r === null ? null : !r }
    return null
}

/** Red Mantis Assassin Dedication (Prey for Death pg. 108): Stealth e Assassin Lore, "if you were already trained, … expert". */
export const RED_MANTIS = 'feat:feat-6519'

/** As regras da entrada, com as escolhas dela respondidas. `origins`: as escolhas de origem do item, que `feats.ts` pergunta. */
export function chosenRules(entry: RuleEntry, source: Rule[], level: number, scope: ChoiceScope, origins: ReadonlySet<string> = new Set()): Rule[] {
    const aon = entry.aon?.id ?? ''
    if (SPEED_RULES[aon]) return SPEED_RULES[aon]
    if (entry.id === RED_MANTIS) return ['stealth', 'assassin-lore'].map((s) => ({ key: 'ActiveEffectLike', mode: 'upgrade', path: `system.skills.${s}.rank`, value: 1 }))
    let rules = source
    if (rules.some((r) => typeof r.uuid === 'string' && r.uuid.endsWith('.Item.Animal Attack'))) rules = [...rules, ...ANIMAL_ATTACK_RULES]
    // Versatile Mutation (Howl of the Wild pg. 70): uma energia, só no 8º. O catálogo repete a escolha para quem pega o talento de novo.
    if (aon === 'feat-5454') rules = level >= 8 ? rules.filter((r) => r.key === 'ChoiceSet').slice(0, 1).map((r) => ({ ...r, predicate: undefined })) : []
    if (!rules.some((r) => r.key === 'ChoiceSet')) return rules

    const answers = new Map<string, string | undefined>()
    const literal = new Map<string, boolean>()
    const out: Rule[] = []
    for (const rule of rules) {
        if (rule.key !== 'ChoiceSet') { out.push(rule); continue }
        const option = typeof rule.rollOption === 'string' ? rule.rollOption : undefined
        const own = typeof rule.flag === 'string' ? rule.flag : undefined
        if (!own && option && origins.has(option)) {
            answers.set(option, valueAt(scope.choices, `${scope.slot}/choice:${option}`))
            out.push(rule)
            continue
        }
        if ((!own && answeredElsewhere(entry, rule)) || (typeof rule.choices === 'string' && !own)) { out.push(rule); continue }
        const flag = own ?? camel(option ?? entry.name)
        const list = Array.isArray(rule.choices) ? rule.choices as { value?: unknown; predicate?: unknown }[] : undefined
        // Escolha que a herança já decide (Sprite's Spark): vale a opção dela, sem perguntar.
        const byHeritage = list?.length && list.every((c) => JSON.stringify(c.predicate ?? '').includes('self:heritage:'))
        if (byHeritage) {
            const mine = list.find((c) => evaluate(c.predicate, (t) => t === `self:heritage:${scope.heritage}`) === true)?.value as Record<string, string> | undefined
            out.push({ key: 'Fixed', flag, value: mine })
            continue
        }
        const skills = list?.map((c) => rankedSkill(c.value))
        if (option && skills?.length && skills.every(Boolean)) {
            const ref = `{item|flags.system.rulesSelections.${flag}`
            out.push({ ...rule, flag, predicate: undefined, rollOption: undefined, choices: [...new Set(skills)].map((skill) => ({ value: { skill, rank: 1 } })) },
                { key: 'ActiveEffectLike', mode: 'upgrade', path: `system.skills.${ref}.skill}.rank`, value: `${ref}.rank}` })
            for (const c of list!) literal.set(`${option}:${c.value as string}`, false)
            continue
        }
        const picked = valueAt(scope.choices, `${scope.slot}/choice:${flag}`)
        if (option && typeof rule.choices !== 'string') answers.set(option, picked)
        // A mesma escolha em outra vaga ("Each time, choose a different type of terrain").
        const taken = new Set(Object.entries(scope.choices).flatMap(([key, c]) => (/\/choice:(\w+)$/.exec(key)?.[1] === flag || key.endsWith('/choice:animalAttack'))
            && !key.startsWith(`${scope.slot}/choice:`) && 'value' in c ? [c.value] : []))
        const speaker = flag === 'centaurSpeaker' ? [...taken][0] : undefined
        const refused = (c: { value?: unknown; predicate?: unknown }) => {
            const value = optionValue(c.value)
            if (speaker) return value !== speaker
            return !!value && taken.has(value) && new RegExp(`\\{"not":"[\\w-]+:${value}"\\}`).test(JSON.stringify(c.predicate ?? ''))
        }
        out.push({ ...rule, flag, ...(list ? { choices: list.filter((c) => !refused(c)) } : {}) })
        // RollOption que repete o valor escolhido (Sterling Dynamo: "feature:dynamo:manual-power").
        if (list && rules.some((r) => r.key === 'RollOption' && r.option === `{item|flags.system.rulesSelections.${flag}}`))
            for (const c of list) if (typeof c.value === 'string') literal.set(c.value, c.value === picked)
    }
    const fixed = out.find((r) => r.key === 'Fixed')
    const truth = (strike: boolean): Truth => (term) => {
        if (literal.has(term)) return literal.get(term)!
        const sep = term.lastIndexOf(':')
        const option = sep > 0 ? term.slice(0, sep) : ''
        if (answers.has(option)) return answers.get(option) === term.slice(sep + 1)
        if (strike && option === 'self:heritage' && scope.heritage) return term === `self:heritage:${scope.heritage}`
        if (strike && option === 'self:effect') return false
        return null
    }
    return out.flatMap((rule): Rule[] => {
        if (rule.key === 'Fixed') return []
        let r = rule
        if (fixed && r.key === 'Strike') {
            const value = fixed.value as Record<string, string> | undefined
            if (!value) return []
            r = JSON.parse(JSON.stringify(r).replace(/\{item\|flags\.system\.rulesSelections\.\w+\.(\w+)\}/g, (raw, field: string) => value[field] ?? raw)) as Rule
        }
        if (Array.isArray(r.choices)) {
            const is = truth(false)
            r = { ...r, choices: (r.choices as { predicate?: unknown }[]).filter((c) => evaluate(c.predicate ?? [], is) !== false) }
        }
        if (!Array.isArray(r.predicate)) return [r]
        const result = evaluate(r.predicate, truth(r.key === 'Strike'))
        if (result === false) return []
        return result ? [{ ...r, predicate: undefined, situational: undefined }] : [r]
    })
}

/* ---------- Rótulos ---------- */

const OPTION_LABELS: Record<string, string> = {
    darkvision: tr('Visão no escuro', 'Darkvision'), 'greater-darkvision': tr('Visão no escuro maior', 'Greater darkvision'), echolocation: tr('Ecolocalização', 'Echolocation'),
    'low-light-vision': tr('Visão na penumbra', 'Low-light vision'), scent: tr('Faro', 'Scent'), tremorsense: tr('Sentido sísmico', 'Tremorsense'),
    antler: tr('Galhada', 'Antler'), beak: tr('Bico', 'Beak'), claw: tr('Garra', 'Claw'), fangs: tr('Presas', 'Fangs'), fist: tr('Punho', 'Fist'), horn: tr('Chifre', 'Horn'),
    jaws: tr('Mandíbulas', 'Jaws'), tail: tr('Cauda', 'Tail'), talon: tr('Garra de ave', 'Talon'), tongue: tr('Língua', 'Tongue'), wing: tr('Asa', 'Wing'), hoof: tr('Casco', 'Hoof'),
    pincer: tr('Pinça', 'Pincer'), nails: tr('Unhas', 'Nails'), teeth: tr('Dentes', 'Teeth'), hair: tr('Cabelo', 'Hair'), blade: tr('Lâmina', 'Blade'), spoke: tr('Raio de roda', 'Spoke'), wrap: tr('Correia', 'Wrap'),
    rubble: tr('Escombros', 'Rubble'), snow: tr('Neve', 'Snow'), underbrush: tr('Vegetação rasteira', 'Underbrush'),
    climb: tr('Escalada', 'Climb'), swim: tr('Natação', 'Swim'), fly: tr('Voo', 'Fly'), amphibious: tr('Anfíbio', 'Amphibious'), resistance: tr('Resistência a energia', 'Energy resistance'),
    aquatic: tr('Aquático (30 pés; respira só na água)', 'Aquatic (30 feet; breathes only water)'), 'water-dwelling': tr('Vive na água (20 pés; prende o fôlego)', 'Water-dwelling (20 feet; holds breath)'),
    faithspeaker: 'Faithspeaker', greenspeaker: 'Greenspeaker', // i18n-ok
    holy: tr('Sagrado', 'Holy'), unholy: tr('Profano', 'Unholy'), splash: tr('Dano de respingo', 'Splash damage'), persistent: tr('Dano persistente', 'Persistent damage'),
    acid: tr('Ácido', 'Acid'), cold: tr('Frio', 'Cold'), electricity: tr('Eletricidade', 'Electricity'), fire: tr('Fogo', 'Fire'), sonic: tr('Sônico', 'Sonic'), void: tr('Vazio', 'Void'), poison: tr('Veneno', 'Poison'),
    'burning-sun': 'Burning Sun (Diplomacy)', 'deaths-head': "Death's Head (Survival)", 'defiled-corpse': 'Defiled Corpse (Religion)', 'empty-hand': 'Empty Hand (Intimidation)', // i18n-ok
    'feature:dynamo:manual-power': tr('Manual, potente (1d8, shove)', 'Manual, power (1d8, shove)'), 'feature:dynamo:automatic-power': tr('Automático, potente (1d6, shove)', 'Automatic, power (1d6, shove)'),
    'feature:dynamo:manual-percussive': tr('Manual, percussivo (1d6, agile, finesse)', 'Manual, percussive (1d6, agile, finesse)'),
    'feature:dynamo:automatic-percussive': tr('Automático, percussivo', 'Automatic, percussive'),
}
const words = (slug: string) => slug.split(/[-_ ]/).map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(' ')
/** O nome de uma opção cujo rótulo é chave de tradução do Foundry; as de perícia, tradição e elemento a tela já nomeia. */
export function optionLabel(value: string, label: unknown): string {
    if (typeof label === 'string' && !label.startsWith('PF2E.')) return label
    return OPTION_LABELS[value] ?? (/^[a-z]+(-[a-z]+)+$/.test(value) ? words(value) : typeof label === 'string' ? label : value)
}

/* ---------- Golpes desarmados ---------- */

export interface NaturalAttack { name: string; source: RuleEntry; die: string; damageType: string; traits: string[]; group: string; range?: number }

const ATTACK_NAMES: Record<string, string> = { 'razortooth-jaws': 'Jaws', 'slag-may-claw': 'Claw', 'sprites-spark': 'Spark', nails: 'Nails' } // i18n-ok: nome da AON
const attackName = (rule: Rule, entry: RuleEntry): string => {
    const key = typeof rule.slug === 'string' ? rule.slug : typeof rule.baseType === 'string' ? rule.baseType : undefined
    if (key) return ATTACK_NAMES[key] ?? words(key)
    const label = typeof rule.label === 'string' ? rule.label.split('.').pop()! : ''
    return /^(|Label|StrikeLabel)$/.test(label) ? entry.name.replace(/ Dedication$/, '') : label.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/^./, (c) => c.toUpperCase())
}
/** "versatile-p" → "Versatile P", "deadly-d8" → "Deadly d8". */
const traitText = (slug: string) => { const [head, ...rest] = slug.split('-'); return [words(head), ...rest.map((r) => (/^d\d/.test(r) ? r : r.toUpperCase()))].join(' ') }

/**
 * O golpe de um `Strike` do catálogo. O nome leva a origem, "Claw (Iruxi Armaments)": "Claw" sozinho é de muitas fontes, e a Ficha
 * busca os traços por ele em `api/_lib/natural-attacks.js`. O punho (`fist`) tem a regra dele em `D6_FIST`.
 */
export function naturalAttack(rule: Rule, entry: RuleEntry): NaturalAttack | null {
    const base = (rule.damage as { base?: { die?: unknown; dice?: unknown; damageType?: unknown } } | undefined)?.base
    if (rule.key !== 'Strike' || rule.fist || rule.predicate || typeof base?.die !== 'string' || base.dice !== 1 || typeof base.damageType !== 'string') return null
    const traits = (Array.isArray(rule.traits) ? rule.traits as string[] : []).map(traitText)
    const name = attackName(rule, entry)
    const range = (rule.range as { increment?: unknown } | null | undefined)?.increment
    return { name: name === entry.name ? name : `${name} (${entry.name})`, source: entry, die: base.die,
        damageType: words(base.damageType), traits: traits.includes('Unarmed') ? traits : [...traits, 'Unarmed'],
        group: typeof rule.group === 'string' ? words(rule.group) : '', ...(typeof range === 'number' ? { range } : {}) }
}
