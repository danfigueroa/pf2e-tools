// Regras do Exemplar que o catálogo não estrutura (War of Immortals pp. 28–47 e 57; Pathfinder #217 pp. 78–79): a ikon de cada talento
// com o traço Ikon, os golpes (Humble Strikes, Spirit Striking), a santificação e o arquétipo.
import { tr } from '../../../i18n'
import type { RuleElement, RuleEntry } from '../rules/types'
import type { BuildState } from '../types'
import type { ChildSlot, TakenFeat } from './feats'
import type { Rank, RulesIndex, Warning } from './types'

type Choices = BuildState['choices']
const valueOf = (choices: Choices, key: string) => { const c = choices[key]; return c && 'value' in c ? c.value : undefined }

/* ---------- Texto da AON na forma da regra ---------- */

const IKON_CHOICE: RuleElement[] = [{ key: 'ChoiceSet', flag: 'ikon', choices: { filter: ['item:tag:exemplar-ikon'] } }]
export const EXEMPLAR_RULES: Record<string, RuleElement[]> = {
    // Restless as the Tides (pg. 33): "You gain the Energized Spark feat for your choice of water or cold". O catálogo o traz sem regra.
    'epithet-11': [{ key: 'ChoiceSet', flag: 'energizedSpark', choices: ['cold', 'water'].map((value) => ({ value, label: value })) },
        { key: 'GrantItem', uuid: 'Compendium.pf2e.feats-srd.Item.Energized Spark', grantId: 'feat:feat-7154', preselectChoices: { energizedSpark: '{item|flags.system.rulesSelections.energizedSpark}' } }],
    // Exemplar Dedication (pg. 57): "You become trained in martial weapons. You gain one ikon".
    'feat-7226': [...IKON_CHOICE, { key: 'ActiveEffectLike', mode: 'upgrade', path: 'system.proficiencies.attacks.martial.rank', value: 1 }],
    // Extract Vow of Nonviolence (pg. 39): "When you gain this feat, choose cold iron, duskwood, dawnsilver, or silver".
    'feat-7177': [{ key: 'ChoiceSet', flag: 'vowMaterial', choices: [
        { value: 'cold-iron', label: tr('Ferro frio', 'Cold iron') }, { value: 'duskwood', label: tr('Madeira crepuscular (duskwood)', 'Duskwood') },
        { value: 'dawnsilver', label: tr('Prata do alvorecer (dawnsilver)', 'Dawnsilver') }, { value: 'silver', label: tr('Prata', 'Silver') }] }],
}
export const EXEMPLAR_NOTES: Record<string, string> = {
    'feat:feat-7159': tr('com a centelha nessa ikon você tem Powerful Leap e Quick Jump; os dois não entram na lista de talentos (War of Immortals pg. 35).',
        'while that ikon is empowered you have Powerful Leap and Quick Jump; they aren\'t added to the feat list (War of Immortals pg. 35).'),
    'feat:feat-7230': tr('a CD de classe de Exemplar vira perito; o Criador guarda uma CD de classe só, a da sua classe (War of Immortals pg. 57).',
        'your exemplar class DC becomes expert; the Builder keeps a single class DC, your own class\'s (War of Immortals pg. 57).'),
}

/** O valor que a entrada já escolheu e passa ao talento concedido (`preselectChoices`): o epíteto responde o Energized Spark (pg. 33). */
export function preselected(entry: RuleEntry, rule: RuleElement, selections: Record<string, string>): Record<string, string> | undefined {
    if (entry.type !== 'epithet' || !rule.preselectChoices) return undefined
    return Object.fromEntries(Object.entries(rule.preselectChoices as Record<string, unknown>).flatMap(([flag, raw]) => {
        const from = /^\{item\|flags\.system\.rulesSelections\.(\w+)\}$/.exec(String(raw))?.[1]
        return from ? [[flag, selections[from] ?? '']] : []
    }))
}

/* ---------- Golpes ---------- */

/** Humble Strikes (pg. 28): "increase the damage die size by one step" com arma simples; o ataque desarmado não é arma simples. */
export const humbleStrike = (features: ReadonlySet<string>, category: string): boolean => features.has('humble strikes') && category === 'simple'

/** Spirit Striking (pg. 28): 2 de dano de espírito com perito, 3 mestre, 4 lendário; o Greater (15º) dobra. */
export function spiritStriking(features: ReadonlySet<string>, rank: Rank): string | null {
    if (rank < 2 || !features.has('spirit striking')) return null
    return `${rank * (features.has('greater spirit striking') ? 2 : 1)} spirit`
}

/* ---------- Santificação ---------- */

const SANCTIFIED_SOUL = 'feat:feat-7155'
const MORTAL_DEFIANCE = 'feat:feat-7157'
/** Sanctified Soul (pg. 35): "You gain either the holy trait or the unholy trait", sem divindade. */
export function sanctifiedSoul(choices: Choices, level: number): 'holy' | 'unholy' | undefined {
    for (const [key, c] of Object.entries(choices)) {
        if (!('id' in c) || c.id !== SANCTIFIED_SOUL || Number(/-(\d+)/.exec(key)?.[1] ?? 1) > level) continue
        const side = valueOf(choices, `${key}/choice:sanctification`)
        if (side === 'holy' || side === 'unholy') return side
    }
    return undefined
}

/* ---------- A ikon de cada talento ---------- */

type Kind = 'weapon' | 'body' | 'worn'
const BODY = new Set(['ikon-4', 'ikon-5', 'ikon-13', 'ikon-15'])
const WORN = new Set(['ikon-1', 'ikon-3', 'ikon-8', 'ikon-9', 'ikon-12', 'ikon-16', 'ikon-18', 'ikon-21'])
const kindOf = (ikon: RuleEntry): Kind => (BODY.has(ikon.aon.id) ? 'body' : WORN.has(ikon.aon.id) ? 'worn' : 'weapon')

/** O que se sabe da arma da ikon; `undefined` = o jogador usa uma que já tem, e só ele sabe. */
interface Arm { ranged?: boolean; thrown?: boolean; hands?: number; damage?: string[] }
/** Uso da própria ikon (pp. 44–46), quando a arma ainda não foi dita. */
const IKON_ARM: Record<string, Arm> = {
    'ikon-2': { ranged: false }, 'ikon-6': { ranged: false }, 'ikon-7': { ranged: false }, 'ikon-10': { ranged: false }, 'ikon-11': { ranged: false }, 'ikon-19': { ranged: false },
    'ikon-14': { thrown: true, hands: 1 }, 'ikon-17': { ranged: true }, 'ikon-20': { ranged: true },
}
const UNARMED: Record<string, { flag: string; damage?: string[] }> = {
    'ikon-6': { flag: 'gleaming-blade', damage: ['slashing'] }, 'ikon-7': { flag: 'hands-of-the-wildling' }, 'ikon-19': { flag: 'titans-breaker', damage: ['bludgeoning'] },
}
const VERSATILE: Record<string, string> = { p: 'piercing', s: 'slashing', b: 'bludgeoning' }

function armOf(ikon: TakenFeat, choices: Choices, rules: RulesIndex): Arm {
    const aon = ikon.entry.aon.id
    const unarmed = UNARMED[aon]
    if (unarmed && valueOf(choices, `${ikon.slot}/choice:${unarmed.flag}`) === 'unarmed') return { ranged: false, thrown: false, damage: unarmed.damage }
    const picked = choices[`${ikon.slot}/choice:grantedIkon`]
    const origin = Object.entries(choices).some(([k, c]) => k.startsWith(`${ikon.slot}/choice:`) && k.endsWith('-origin') && 'value' in c && c.value === 'granted')
    const item = origin && picked && 'id' in picked ? rules.get(picked.id)?.item : undefined
    const w = item?.weapon
    if (!w) return IKON_ARM[aon] ?? {}
    const traits = (w.traitsRaw ?? []).map((t) => t.toLowerCase())
    return {
        ranged: !!w.range && !traits.some((t) => /^thrown \d/.test(t)), thrown: traits.some((t) => t.startsWith('thrown')), hands: Number.parseInt(String(item?.hands ?? '')) || undefined,
        damage: [(w.damageType ?? '').toLowerCase(), ...traits.flatMap((t) => VERSATILE[/^versatile ([psb])$/.exec(t)?.[1] ?? ''] ?? [])],
    }
}

interface Use { kinds: Kind[]; only?: string; fits?: (arm: Arm) => boolean; text: string }
const melee = (a: Arm) => a.ranged !== true
const deals = (a: Arm, types: string[]) => !a.damage || a.damage.some((d) => types.includes(d))
const ARM = (text: string, fits?: Use['fits']): Use => ({ kinds: ['weapon'], text, fits })
const ANY_ARM = ARM(tr('uma ikon de arma', 'a weapon ikon'))
const MELEE = ARM(tr('uma ikon de arma corpo a corpo', 'a melee weapon ikon'), melee)
const ON_BODY: Use = { kinds: ['body'], text: tr('uma ikon do corpo', 'a body ikon') }
const ON_WORN: Use = { kinds: ['worn'], text: tr('uma ikon vestida', 'a worn ikon') }
const BODY_OR_WORN: Use = { kinds: ['body', 'worn'], text: tr('uma ikon do corpo ou vestida', 'a body or worn ikon') }
/** "Usage imbued into…" de cada talento (War of Immortals pp. 35–42; Pathfinder #217 pg. 79). */
const USES: Record<string, Use> = {
    'feat-7156': ARM(tr('uma ikon de arma de uma mão', 'a one-handed weapon ikon'), (a) => (a.hands ?? 1) === 1),
    // Arma à distância só serve se for de arremesso.
    'feat-7158': ARM(tr('uma ikon de arma corpo a corpo ou de arremesso', 'a melee or thrown weapon ikon'), (a) => a.ranged !== true || a.thrown !== false),
    'feat-7159': ON_BODY, 'feat-7160': ANY_ARM,
    'feat-7162': { kinds: ['weapon', 'worn'], fits: melee, text: tr('uma ikon de arma corpo a corpo, ou vestida de metal ou pedra', 'a melee weapon ikon, or a worn ikon of metal or stone') },
    'feat-7163': ANY_ARM,
    'feat-8008': { kinds: ['weapon', 'worn'], text: tr('uma ikon vestida de pano, ou de arma com borla ou faixa', 'a worn ikon made of cloth, or a weapon ikon with a tassel or wrapping') },
    'feat-7164': ARM(tr('uma ikon de arma à distância ou de arremesso', 'a ranged or thrown weapon ikon'), (a) => a.ranged !== false || a.thrown !== false),
    'feat-7166': ARM(tr('uma ikon de arma corpo a corpo cortante', 'a melee weapon ikon that deals slashing damage'), (a) => melee(a) && deals(a, ['slashing'])),
    'feat-8010': ON_BODY,
    'feat-8011': { kinds: ['worn'], only: 'ikon-9', text: 'Mirrored Aegis' }, // i18n-ok
    'feat-7171': ON_BODY, 'feat-7174': BODY_OR_WORN,
    'feat-7175': ARM(tr('uma ou duas ikons de arma de arremesso', 'one or two thrown weapon ikons'), (a) => a.thrown !== false),
    'feat-7176': MELEE, 'feat-7179': BODY_OR_WORN, 'feat-7181': ON_WORN,
    'feat-7182': ARM(tr('uma ikon de arma à distância', 'a ranged weapon ikon'), (a) => a.ranged !== false),
    'feat-7183': BODY_OR_WORN, 'feat-7184': ON_BODY, 'feat-7185': ON_WORN, 'feat-7186': ON_WORN,
    'feat-7188': ARM(tr('uma ikon de arma perfurante ou cortante', 'a weapon ikon that deals piercing or slashing damage'), (a) => deals(a, ['piercing', 'slashing'])),
    'feat-7189': ANY_ARM, 'feat-7190': MELEE, 'feat-7191': ANY_ARM,
}
/** Talento que se repete, um por ikon: "you can take the feat multiple times to apply its effects to another one of your ikons" (pg. 28). */
export const isIkonFeat = (entry: RuleEntry): boolean => !!USES[entry.aon?.id ?? '']
/** A ikon que o talento da vaga `slot` recebeu, pelo nome, para a Ficha. */
export function imbuedIkon(entry: RuleEntry, slot: string, choices: Choices, rules: RulesIndex): string | null {
    if (!isIkonFeat(entry)) return null
    const names = ['ikon', 'secondIkon'].flatMap((flag) => rules.get(valueOf(choices, `${slot}/choice:${flag}`))?.name ?? [])
    return names.length ? names.join(', ') : null
}

/** A escolha da ikon de cada talento Ikon ("choose which of your ikons gains that ability", pg. 28) e os avisos da classe. */
export function exemplarChoices(taken: TakenFeat[], choices: Choices, rules: RulesIndex): { children: ChildSlot[]; warnings: Warning[] } {
    const children: ChildSlot[] = []
    const warnings: Warning[] = []
    const ikons = taken.filter((t) => t.entry.type === 'ikon' && !t.limited)
    ikons.forEach((t, i) => {
        if (ikons.findIndex((x) => x.entry.id === t.entry.id) < i) warnings.push({ code: 'IKON_REPEATED', level: 'warn', ref: t.slot, message: tr(
            `${t.entry.name} já é uma das suas ikons; escolha outra (War of Immortals pp. 37 e 57).`, `${t.entry.name} is already one of your ikons; choose another (War of Immortals pp. 37 and 57).`) })
    })
    const used = new Set<string>()
    for (const t of taken) {
        const use = USES[t.entry.aon?.id ?? '']
        if (!use) continue
        const fit = ikons.filter((x, i) => ikons.findIndex((y) => y.entry.id === x.entry.id) === i && x.level <= t.level && use.kinds.includes(kindOf(x.entry))
            && (!use.only || use.only === x.entry.aon.id) && (kindOf(x.entry) !== 'weapon' || !use.fits || use.fits(armOf(x, choices, rules))))
        const options = fit.filter((x) => !used.has(`${t.entry.id}|${x.entry.id}`)).map((x) => ({ value: x.entry.id, label: x.entry.name }))
        if (!options.length) {
            warnings.push({ code: 'IKON_USAGE', level: 'warn', ref: t.slot, message: fit.length
                ? tr(`${t.entry.name}: as ikons que servem já têm este talento (War of Immortals pg. 28).`, `${t.entry.name}: every ikon that fits already has this feat (War of Immortals pg. 28).`)
                : tr(`${t.entry.name} pede ${use.text}, e nenhuma das suas ikons serve.`, `${t.entry.name} needs ${use.text}, and none of your ikons fits.`) })
            continue
        }
        const ask = (flag: string, label: string, list: ChildSlot['options']) => {
            const key = `${t.slot}/choice:${flag}`
            const value = valueOf(choices, key)
            const chosen = list!.some((o) => o.value === value) ? value : undefined
            children.push({ key, parent: t.slot, label: `${t.entry.name}: ${label}`, level: t.level, kind: 'value', options: list, chosen })
            return chosen
        }
        const first = ask('ikon', use.text, options)
        if (first) used.add(`${t.entry.id}|${first}`)
        // Mated Birds in Paired Flight (pg. 39): numa ikon com cópias ou em duas ("one or two weapon ikons").
        const rest = options.filter((o) => o.value !== first)
        if (t.entry.aon.id !== 'feat-7175' || !first || !rest.length) continue
        if (ask('matedBirds', tr('quantas ikons', 'how many ikons'), [{ value: 'single', label: tr('Uma, com cópias', 'One, with copies') }, { value: 'pair', label: tr('Duas', 'Two') }]) === 'pair') {
            const second = ask('secondIkon', tr('segunda ikon', 'second ikon'), rest)
            if (second) used.add(`${t.entry.id}|${second}`)
        }
    }
    const vow = taken.find((t) => t.entry.id === MORTAL_DEFIANCE)
    const soul = taken.find((t) => t.entry.id === SANCTIFIED_SOUL)
    if (vow && soul && soul.level >= vow.level) warnings.push({ code: 'SANCTIFICATION', level: 'warn', ref: soul.slot, message: tr(
        'Sanctified Soul: quem tem o Vow of Mortal Defiance não pode se santificar (War of Immortals pg. 35).', 'Sanctified Soul: with Vow of Mortal Defiance you can\'t become sanctified (War of Immortals pg. 35).') })
    return { children, warnings }
}
