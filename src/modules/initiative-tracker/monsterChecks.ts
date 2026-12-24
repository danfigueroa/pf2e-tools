// Percepção, salvaguardas e perícias da ficha do monstro: o bônus, as ações de cada perícia e o que cada grau faz.
// Só conta; quem rola e publica é a Iniciativa.
import type { Defense } from '../../dice/verdict'
import { tr } from '../../i18n'
import type { ScaledAbility, ScaledMonster } from '../monster-scaler/types'
import { SKILLS } from '../character-viewer/checks'
import { SKILL_TARGET, type ModTarget } from '../character-viewer/conditions'
import { SKILL_DEFENSE, skillActionsFor } from '../character-viewer/skillActions'
import { strikeRiders, type Feed, type MonsterCheck } from './monsterAttack'
import type { Lasts, Outcome, Outcomes } from './monsterOutcomes'
import type { Degree } from './resolution'

type SaveKey = 'fortitude' | 'reflex' | 'will'

export interface CheckStat {
    /** 'perception', a salvaguarda ou a perícia em minúsculas, como na AON. */
    id: string
    label: string
    bonus: number
    /** O que as condições mexem neste teste. */
    target: ModTarget
    save?: SaveKey
    /** Fora da ficha: só o modificador de atributo (Player Core pg. 26). */
    untrained?: true
}

const ATTRIBUTE = { str: 'strength', dex: 'dexterity', con: 'constitution', int: 'intelligence', wis: 'wisdom', cha: 'charisma' } as const
const titled = (s: string) => s.replace(/\b\w/g, (c) => c.toUpperCase())

export function checkStats(monster: Pick<ScaledMonster, 'perception' | 'saves' | 'skills' | 'attributes'>): CheckStat[] {
    const known = new Map<string, (typeof SKILLS)[number]>(SKILLS.map((s) => [s.en.toLowerCase(), s]))
    const listed = Object.entries(monster.skills).map(([name, bonus]): CheckStat => {
        const id = name.toLowerCase()
        const skill = known.get(id)
        // Saber (Lore) é de Inteligência.
        return { id, label: skill?.label ?? titled(name), bonus, target: SKILL_TARGET[skill?.ability ?? 'int'] }
    })
    const rest = SKILLS.filter((s) => !listed.some((l) => l.id === s.en.toLowerCase())).map((s): CheckStat => ({
        id: s.en.toLowerCase(), label: s.label, bonus: monster.attributes[ATTRIBUTE[s.ability]], target: SKILL_TARGET[s.ability], untrained: true,
    }))
    return [
        { id: 'perception', label: tr('Percepção', 'Perception'), bonus: monster.perception, target: 'perception' },
        ...listed,
        { id: 'fortitude', label: 'Fortitude', bonus: monster.saves.fort, target: 'fortitude', save: 'fortitude' },
        { id: 'reflex', label: tr('Reflexos', 'Reflex'), bonus: monster.saves.ref, target: 'reflex', save: 'reflex' },
        { id: 'will', label: tr('Vontade', 'Will'), bonus: monster.saves.will, target: 'will', save: 'will' },
        ...rest,
    ]
}

export interface CheckAction {
    id: string
    label: string
    actions: number
    /** A CD do alvo contra a qual se rola. Sem ela, o teste não tem alvo. */
    defense?: Defense
    /** Traço Attack: sofre a penalidade de ataques múltiplos. */
    attack?: true
    /** Traço Secret: por padrão, só o mestre vê. */
    secret?: true
    /** Compara a mesma rolagem com vários alvos. */
    many?: true
}

/** Player Core pg. 233–245 e 416: as ações com o traço Attack e as de traço Secret. */
const ATTACK = new Set(['disarm', 'escape', 'force-open', 'grapple', 'reposition', 'shove', 'swallow', 'trip'])
const SECRET = new Set(['hide', 'recall', 'seek', 'sense-motive', 'sneak'])
const MANY = new Set(['diversion', 'hide', 'sneak'])

/** Só o que cabe no turno; Swallow Whole entra se a ficha a tem. */
export function checkActions(stat: CheckStat, monster: Pick<ScaledMonster, 'abilities'>): CheckAction[] {
    if (stat.save) return []
    const list: Array<{ id: string; label: string; actions: number }> = skillActionsFor(titled(stat.id)).filter((a) => a.actions > 0)
    if (stat.id === 'athletics' || stat.id === 'acrobatics') list.push({ id: 'escape', label: 'Escape', actions: 1 })
    if (stat.id === 'athletics' && monster.abilities.some((a) => isSwallow(a.name))) list.push({ id: 'swallow', label: 'Swallow Whole', actions: 1 })
    return list.map(({ id, label, actions }) => {
        const defense = id === 'swallow' ? 'reflex' : SKILL_DEFENSE[id]
        return { id, label, actions, ...(defense ? { defense } : {}), ...(ATTACK.has(id) ? { attack: true } : {}),
            ...(SECRET.has(id) ? { secret: true } : {}), ...(MANY.has(id) ? { many: true } : {}) } as CheckAction
    })
}

const isSwallow = (name: string) => /^swallow whole\b/i.test(name.trim())

/** Grab, Knockdown e Push: um teste de Atletismo sem penalidade de ataques múltiplos (Rage of Elements pg. 232–233). */
export interface Maneuver { action: 'grapple' | 'trip' | 'shove'; name: string; /** Improved: ação livre depois do acerto (Monster Core pg. 359). */ free: boolean; /** Push com distância própria, em pés. */ feet?: number }
export function maneuverOf(note: string): Maneuver | null {
    const hit = /^(improved )?(grab|knockdown|push)(?:\s+(\d+)\s*(?:feet|ft\.?))?$/i.exec(note.trim())
    if (!hit) return null
    const kind = hit[2].toLowerCase() as 'grab' | 'knockdown' | 'push'
    return { action: ({ grab: 'grapple', knockdown: 'trip', push: 'shove' } as const)[kind], name: titled(`${hit[1] ?? ''}${kind}`), free: !!hit[1],
        ...(kind === 'push' && hit[3] ? { feet: Number(hit[3]) } : {}) }
}

/** O teste que uma habilidade da ficha pede no lugar da salvaguarda. */
export const abilityCheckAction = (name: string): string | null => isSwallow(name) ? 'swallow' : maneuverOf(name)?.action ?? null

const VICTIM = String.raw`(?:(?:the|a|an|that|each|its)\s+(?:[\w-]+\s+(?:or\s+[\w-]+\s+)?)?(?:creature|target|victim|foe|enemy|opponent)\s?['’]s?|the)`
const OWN_CHECK = new RegExp(String.raw`\b([A-Z]\w+)(?: skill)? check against ${VICTIM} (Fortitude|Reflex|Will|Perception) DC\b`)
const isDrink = (name: string) => /^drink blood\b/i.test(name.trim())

/**
 * "attempts an Athletics check against the target's Fortitude DC": é o monstro que rola, e o alvo não faz salvaguarda. Teste contra a
 * CD do próprio monstro ("the kappa's Fortitude DC") é de quem tenta escapar; o de Medicina, de quem trata a ferida.
 */
export function abilityCheck(ability: Pick<ScaledAbility, 'name' | 'text'>, monster: Parameters<typeof checkStats>[0]): { stat: CheckStat; defense: Defense } | null {
    const hit = OWN_CHECK.exec(ability.text)
    // "As vampire, but…": a ficha não repete o teste.
    const [skill, defense] = hit ? [hit[1].toLowerCase(), hit[2].toLowerCase()] : isDrink(ability.name) ? ['athletics', 'fortitude'] : []
    const stat = skill && skill !== 'medicine' ? checkStats(monster).find((s) => s.id === skill && !s.save) : undefined
    return stat ? { stat, defense: defense as Defense } : null
}

/** Drink Blood: "The victim is drained 1 and the vampire regains 13 HP". `null` = a ficha não diz os números. */
export function drinkBlood(ability: Pick<ScaledAbility, 'name' | 'text'>): Feed | null {
    if (!isDrink(ability.name)) return null
    const drained = /\b(?:is|becomes) drained (\d+)/i.exec(ability.text)
    const heal = /\bregains (\d+) (?:HP|Hit Points)/i.exec(ability.text)
    return drained && heal ? { drained: Number(drained[1]), heal: Number(heal[1]) } : null
}

const NEXT_END: Lasts = { turns: 1, of: 'source', at: 'end' }
const NEXT_START: Lasts = { turns: 1, of: 'source', at: 'start' }
const cond = (id: string, value = 1, lasts?: Lasts): Outcome => ({ conditions: [{ id, value, ...(lasts ? { lasts } : {}) }] })
const PRONE = cond('prone')

export interface ActionResult {
    /** No alvo, pelo grau de QUEM ROLA. */
    outcomes?: Outcomes
    /** Em quem rolou (cair ao falhar criticamente em Trip). */
    self?: Partial<Record<Degree, Outcome>>
    /** O que não é condição: a mesa lê no cartão. */
    texts?: Partial<Record<Degree, string>>
}

/** Player Core pg. 228 (PC2), 233–245. O que depende de quem olha ou de quem ataca (Feint, Hide) fica no texto. */
export function actionResult(id: string, monster: Pick<ScaledMonster, 'abilities'>, push?: number): ActionResult {
    const fall = tr('Quem tentou cai.', 'The one attempting it falls prone.')
    switch (id) {
        case 'grapple': return {
            outcomes: { critSuccess: cond('restrained', 1, NEXT_END), success: cond('grabbed', 1, NEXT_END) },
            texts: { fail: tr('Se já o agarrava, solta.', 'If it was already grabbing the target, it lets go.'),
                critFail: tr('Se já o agarrava, solta. O alvo pode agarrar quem tentou ou derrubá-lo.', 'If it was already grabbing the target, it lets go. The target can grab the attacker or knock it prone.') },
        }
        case 'trip': return {
            outcomes: { critSuccess: { ...PRONE, damage: { parts: [{ formula: '1d6', type: 'bludgeoning' }], times: 1 } }, success: PRONE },
            self: { critFail: PRONE }, texts: { critFail: fall },
        }
        case 'shove': return {
            self: { critFail: PRONE },
            texts: { critSuccess: tr(`Empurra até ${Math.max(10, push ?? 0)} pés e pode acompanhar.`, `Pushed up to ${Math.max(10, push ?? 0)} feet; the attacker can follow.`),
                success: tr(`Empurra ${push ?? 5} pés e pode acompanhar.`, `Pushed ${push ?? 5} feet; the attacker can follow.`), critFail: fall },
        }
        case 'reposition': return { texts: {
            critSuccess: tr('Move o alvo até 10 pés, dentro do alcance.', 'Moves the target up to 10 feet, within reach.'),
            success: tr('Move o alvo até 5 pés, dentro do alcance.', 'Moves the target up to 5 feet, within reach.'),
            critFail: tr('O alvo pode mover quem tentou até 5 pés.', 'The target can move the attacker up to 5 feet.') } }
        case 'disarm': return {
            self: { critFail: cond('off-guard', 1, NEXT_START) },
            texts: { critSuccess: tr('O item cai no espaço do alvo.', 'The item falls to the ground in the target\'s space.'),
                success: tr('−2 de circunstância nos ataques e testes com o item, até o alvo usar Interagir para firmar a pegada. Novas tentativas de desarmar ganham +2.',
                    '−2 circumstance penalty to attacks and checks with the item until the target Interacts to fix its grip. Further Disarm attempts gain +2.'),
                critFail: tr('Quem tentou fica Desprevenido até o começo do próximo turno.', 'The attacker is off-guard until the start of its next turn.') },
        }
        case 'swallow': {
            const text = monster.abilities.find((a) => isSwallow(a.name))?.text ?? ''
            // "(attack) Medium, 2d6+5 bludgeoning plus 1d6 acid, Rupture 20": as parcelas saem como as do Golpe.
            const parts = strikeRiders(text.split(/\brupture\b/i)[0].replace(/^\s*\([^)]*\)\s*/, '')).parts
            const hit: Outcome = { conditions: [{ id: 'grabbed', value: 1 }, { id: 'slowed', value: 1 }], ...(parts.length ? { damage: { parts, times: 1 } } : {}) }
            return { outcomes: { critSuccess: hit, success: hit },
                texts: { critSuccess: tr('Engolido.', 'Swallowed.'), success: tr('Engolido.', 'Swallowed.') } }
        }
        case 'demoralize': return { outcomes: { critSuccess: cond('frightened', 2), success: cond('frightened', 1) } }
        case 'bon-mot': {
            const less = (n: number) => tr(`−${n} de estado em Percepção e Vontade por 1 minuto, ou até retrucar.`, `−${n} status penalty to Perception and Will for 1 minute, or until a retort.`)
            return { texts: { critSuccess: less(3), success: less(2), critFail: tr('Quem tentou sofre a penalidade de −2.', 'The one attempting it takes the −2 penalty.') } }
        }
        case 'feint': return { texts: {
            critSuccess: tr('Desprevenido contra os ataques corpo a corpo de quem fintou, até o fim do próximo turno dele.', 'Off-guard against the feinter\'s melee attacks until the end of its next turn.'),
            success: tr('Desprevenido contra o próximo ataque corpo a corpo de quem fintou, neste turno.', 'Off-guard against the feinter\'s next melee attack this turn.'),
            critFail: tr('Quem fintou fica Desprevenido contra os ataques corpo a corpo do alvo, até o fim do próximo turno.', 'The feinter is off-guard against the target\'s melee attacks until the end of its next turn.') } }
        case 'tumble-through': return { texts: { critSuccess: tr('Atravessa o espaço, como terreno difícil.', 'Moves through the space, as difficult terrain.'),
            success: tr('Atravessa o espaço, como terreno difícil.', 'Moves through the space, as difficult terrain.'),
            fail: tr('O movimento acaba ali e provoca reações.', 'Movement ends there and triggers reactions.'), critFail: tr('O movimento acaba ali e provoca reações.', 'Movement ends there and triggers reactions.') } }
        case 'diversion': case 'hide': {
            const text = tr('Fica Escondido para o alvo.', 'Hidden from the target.')
            return { texts: { critSuccess: text, success: text } }
        }
        case 'sneak': {
            const text = tr('Continua Não Detectado pelo alvo.', 'Stays undetected by the target.')
            return { texts: { critSuccess: text, success: text } }
        }
        default: return {}
    }
}

/** O teste pronto para rolar: bônus, condições, penalidade de ataques múltiplos e ajuste do mestre. */
export function buildCheck(stat: CheckStat, action: CheckAction | null, conditions: number, map = 0, adjust = 0): Pick<MonsterCheck, 'mod' | 'parts'> {
    const penalty = action?.attack ? map * -5 : 0
    const parts = [
        { label: stat.label, value: stat.bonus }, { label: tr('Condições', 'Conditions'), value: conditions },
        { label: tr('Ataques múltiplos', 'Multiple attacks'), value: penalty }, { label: tr('Ajuste', 'Adjustment'), value: adjust },
    ].filter((p, i) => !i || p.value)
    return { mod: parts.reduce((n, p) => n + p.value, 0), parts }
}
