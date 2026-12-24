// O que uma runa ou a especialização crítica faz além do dano da arma: salvaguarda, condição, dano a mais e dano em outra
// criatura. A ficha manda só QUAL efeito a arma tem (`targeting.crits`); CD da runa, condição e prazo saem daqui, no servidor.
//
// Textos lidos na AON: GM Core pg. 236-239 (Frost, Thundering, Brilliant, Fearsome, Vitalizing, Shock, Grievous), Impossible Magic pg. 204
// (Impactful), Rage of Elements pg. 202 (Rooting), Player Core pg. 283-284 (especialização). Legado: Grand Bazaar pg. 42 e 80
// (Bloodthirsty, Crushing, Anchoring), Kingmaker Companion Guide pg. 24 e 96 (Giant-Killing, Deathdrinking), Seven Dooms for
// Sandpoint pg. 182 e 185 (Flickering, Nightmare), Pathfinder Special: Fumbus (Demolishing), Core Rulebook pg. 584 (Disrupting).
import type { CritLink } from '../../dice/targeting'
import type { CritPersistent } from '../../dice/tableRoll'
import type { Defense, FollowUp } from '../../dice/verdict'
import { tr } from '../../i18n'
import { npcSaveBonus, saveDegree } from './autoApply'
import { computeDamage } from './damage'
import { damageTypeLabel, isImmune, type DamageType } from './defenses'
import { parseFormula } from './dice'
import { effectLabels, resists } from './monsterEffects'
import type { Outcome, OutcomeCondition } from './monsterOutcomes'
import { critPersistentFor } from './persistentDamage'
import type { Degree } from './resolution'
import type { CombatantView } from './types'

/** O que cai no alvo. `dice`: dano a mais, que não dobra. `text`: o que o app só diz (empurrão). */
interface Effect { conditions?: OutcomeCondition[]; persistent?: CritPersistent[]; dice?: { formula: string; type: DamageType }; text?: string }
interface Rider {
    name: string
    /** Traços do efeito: quem é imune a um deles não o sofre. */
    traits?: string[]
    save?: { key: Exclude<Defense, 'perception'>; dc: number; incap?: number }
    /** Por grau quando há salvaguarda. */
    by?: Partial<Record<Degree, Effect>>
    sure?: Effect
}

type Lasts = NonNullable<OutcomeCondition['lasts']>
const ROUND: Lasts = { turns: 1, of: 'source', at: 'start' }
const NEXT_TURN: Lasts = { turns: 1, of: 'source', at: 'end' }
const MINUTE: Lasts = { turns: 10, of: 'source', at: 'start' }
const on = (id: string, value = 1, lasts?: Lasts): OutcomeCondition => ({ id, value, ...(lasts ? { lasts } : {}) })
const failed = (effect: Effect, worse: Effect = effect) => ({ fail: effect, critFail: worse })
const is = (view: CombatantView, trait: string) => view.combatant.kind === 'npc' && (view.combatant.traits ?? []).some((t) => t.toLowerCase() === trait)
const feet = (n: number) => tr(`${String(n * 0.3).replace('.', ',')} m`, `${n} feet`)

/** Efeitos que o servidor resolve no alvo. `null` = não vale neste alvo (Vitalizing em vivo). */
const RIDERS: Record<string, (view: CombatantView, greater: boolean, link: CritLink) => Rider | null> = {
    frost: (_, greater) => ({ name: 'Frost', save: { key: 'fortitude', dc: greater ? 34 : 24 }, by: failed({ conditions: [on('slowed', 1, NEXT_TURN)] }) }),
    // "Deafened for 1 minute (or 1 hour on a critical failure)"; na Greater, permanente. Sem prazo = fica até o mestre tirar.
    thundering: (_, greater) => ({ name: 'Thundering', save: { key: 'fortitude', dc: greater ? 34 : 24 },
        by: failed({ conditions: [on('deafened', 1, greater ? undefined : MINUTE)] }, { conditions: [on('deafened')] }) }),
    brilliant: (_, greater) => ({ name: 'Brilliant', save: { key: 'fortitude', dc: greater ? 41 : 29 }, by: failed({ conditions: [on('blinded', 1, ROUND)] }) }),
    fearsome: (_, greater) => ({ name: 'Fearsome', traits: ['emotion', 'fear', 'mental'], sure: { conditions: [on('frightened', greater ? 2 : 1)] } }),
    vitalizing: (view, greater) => !is(view, 'undead') ? null : { name: 'Vitalizing',
        sure: { conditions: greater ? [on('enfeebled'), on('stupefied')] : [on('enfeebled', 1, NEXT_TURN)] } },
    impactful: (_, greater) => ({ name: 'Impactful', save: { key: 'fortitude', dc: greater ? 37 : 27 },
        by: failed({ text: tr(`Você pode empurrá-lo ${feet(greater ? 10 : 5)}`, `You can push it ${feet(greater ? 10 : 5)}`) }) }),
    rooting: () => ({ name: 'Rooting', sure: { conditions: [on('immobilized', 1, ROUND), on('clumsy', 1, ROUND)] } }),
    disrupting: (view, greater) => !is(view, 'undead') ? null : !greater ? { name: 'Disrupting', sure: { conditions: [on('enfeebled', 1, NEXT_TURN)] } }
        : { name: 'Disrupting', save: { key: 'fortitude', dc: 34, incap: 14 }, by: { critSuccess: { conditions: [on('enfeebled', 1, NEXT_TURN)] }, success: { conditions: [on('enfeebled', 2, NEXT_TURN)] },
            fail: { conditions: [on('enfeebled', 3, NEXT_TURN)] }, critFail: { text: tr('Destruído (o mestre marca)', 'Destroyed (the GM marks it)') } } },
    crushing: (_, greater) => ({ name: 'Crushing', sure: { conditions: [on('clumsy', greater ? 2 : 1, NEXT_TURN), on('enfeebled', greater ? 2 : 1, NEXT_TURN)] } }),
    bloodthirsty: (view) => view.persistent.some((p) => p.type === 'bleed') ? { name: 'Bloodthirsty', sure: { conditions: [on('drained')] } } : null,
    flickering: () => ({ name: 'Flickering', traits: ['visual'], sure: { conditions: [on('dazzled', 1, ROUND)] } }),
    nightmare: (view) => ({ name: 'Nightmare', traits: ['emotion', 'fear', 'mental'], sure: { conditions: [on('stupefied'), ...(view.conditions.stupefied ? [on('frightened', 2)] : [])] } }),
    'giant-killing': (view, greater) => !is(view, 'giant') ? null : !greater ? { name: 'Giant-Killing', sure: { conditions: [on('enfeebled', 1, NEXT_TURN)] } }
        : { name: 'Giant-Killing', save: { key: 'fortitude', dc: 34 }, by: { critSuccess: { conditions: [on('enfeebled', 1, NEXT_TURN)] },
            success: { conditions: [on('enfeebled', 2, NEXT_TURN)], dice: { formula: '1d10', type: 'mental' } },
            fail: { conditions: [on('enfeebled', 2, MINUTE)], dice: { formula: '2d10', type: 'mental' } },
            critFail: { conditions: [on('enfeebled', 4, MINUTE)], dice: { formula: '4d10', type: 'mental' } } } },
    // "Whichever type of damage would harm the creature": nada fere assim um constructo.
    deathdrinking: (view) => is(view, 'construct') ? null : { name: 'Deathdrinking', sure: { dice: { formula: '1d6', type: is(view, 'undead') ? 'vitality' : 'void' } } },
    demolishing: (view) => !is(view, 'construct') ? null : { name: 'Demolishing', sure: { persistent: [{ formula: '1d12', type: 'force', source: 'Demolishing' }] } },
    anchoring: (_, greater) => ({ name: 'Anchoring', save: { key: 'will', dc: greater ? 38 : 27 }, by: {
        ...(greater ? { critSuccess: { text: tr('Preso a este plano por 1 rodada', 'Anchored to this plane for 1 round') } } : {}),
        success: { text: tr('Preso a este plano por 1 minuto', 'Anchored to this plane for 1 minute') }, fail: { text: tr('Preso a este plano por 10 minutos', 'Anchored to this plane for 10 minutes') },
        critFail: { text: tr('Preso a este plano por 1 hora', 'Anchored to this plane for 1 hour') } } }),
    // Especialização crítica. A salvaguarda é contra a CD de classe de quem atacou.
    'spec sword': (_, grievous) => ({ name: spec('Sword'), sure: { conditions: [on('off-guard', 1, grievous ? NEXT_TURN : ROUND)] } }),
    'spec spear': (_, grievous) => ({ name: spec('Spear'), sure: { conditions: [on('clumsy', 1, { ...ROUND, turns: grievous ? 2 : 1 })] } }),
    'spec brawling': (_, _g, link) => against('Brawling', 'fortitude', link, on('slowed', 1, NEXT_TURN)),
    'spec firearm': (_, _g, link) => against('Firearm', 'fortitude', link, on('stunned')),
    'spec sling': (_, _g, link) => against('Sling', 'fortitude', link, on('stunned')),
    'spec flail': (_, _g, link) => against('Flail', 'reflex', link, on('prone')),
    'spec hammer': (_, _g, link) => against('Hammer', 'fortitude', link, on('prone')),
}
const spec = (group: string) => tr(`Especialização · ${group}`, `Specialization · ${group}`)
const against = (group: string, key: 'fortitude' | 'reflex', link: CritLink, condition: OutcomeCondition): Rider | null =>
    link.dc ? { name: spec(group), save: { key, dc: link.dc }, by: failed({ conditions: [condition] }) } : null

/** "greater frost" → ['frost', true]. */
const parse = (id: string): [string, boolean] => id.startsWith('greater ') ? [id.slice(8), true] : [id, false]

/** Runas maiores de energia: o dano da arma ignora a resistência do alvo àquele tipo (GM Core pg. 236-239), em todo acerto. */
const IGNORES: Record<string, string> = { flaming: 'fire', frost: 'cold', shock: 'electricity', corrosive: 'acid', thundering: 'sonic', astral: 'spirit', decaying: 'void', 'giant-killing': 'mental' }

/** O alvo como a arma o vê: sem a resistência que uma runa maior ignora (a Decaying ignora também a imunidade). */
export function piercing(view: CombatantView, links: readonly CritLink[] | undefined): CombatantView {
    const types = (links ?? []).flatMap(({ id }) => { const [base, greater] = parse(id); return greater && IGNORES[base] ? [IGNORES[base]] : [] })
    if (!types.length) return view
    const resistances = Object.fromEntries(Object.entries(view.defense.resistances).filter(([type]) => !types.includes(type)))
    const immunities = types.includes('void') ? view.defense.immunities.filter((i) => i.toLowerCase() !== 'void') : view.defense.immunities
    return { ...view, defense: { ...view.defense, resistances, immunities } }
}

export interface RiderResult {
    lines: FollowUp[]
    /** Condições a pôr depois do dano. */
    conditions: OutcomeCondition[]
    persistent: CritPersistent[]
    /** PV a mais que o alvo perde, já com as defesas. */
    damage: number
    /** Dano em outras criaturas (Shock, grupo Axe). */
    splash: Array<{ view: CombatantView; amount: number }>
}

/** Tudo que o crítico acrescenta. `down`: o Golpe já derrubou o monstro; só o dano nas outras criaturas ainda importa. */
export function critRiders(links: readonly CritLink[], view: CombatantView, views: ReadonlyMap<string, CombatantView>, strike: { down: boolean; attack: number; ac: (v: CombatantView) => number
    /** O dano de cada tipo que pode saltar para outra criatura. */ arc: number; weapon: number; weaponType: string }, die: (key: string, faces: number) => number): RiderResult {
    const out: RiderResult = { lines: [], conditions: [], persistent: [], damage: 0, splash: [] }
    for (const link of links) {
        const [base, greater] = parse(link.id)
        if (base === 'shock' || base === 'spec axe') {
            const axe = base === 'spec axe'
            const [amount, type] = axe ? [strike.weapon, strike.weaponType] : [strike.arc, 'electricity']
            const effects = [...new Set(link.ids ?? [])].slice(0, axe && !link.grievous ? 1 : 2).flatMap((id) => {
                const other = views.get(id)
                if (!other || id === view.combatant.id || amount <= 0 || other.combatant.kind === 'npc' && other.current <= 0) return []
                // O machado só pega quem tem CA menor que o ataque (Player Core pg. 283).
                if (axe && !(other.combatant.ac > 0 && strike.ac(other) < strike.attack)) return [tr(`${other.combatant.name}: não atingido`, `${other.combatant.name}: not hit`)]
                const hurt = computeDamage({ amount, type, outcome: 'none' }, piercing(other, axe ? [] : [link]).defense).final
                if (hurt) out.splash.push({ view: other, amount: hurt })
                return [`${other.combatant.name} −${hurt} ${damageTypeLabel(type).toLowerCase()}`]
            })
            if (effects.length) out.lines.push({ name: axe ? spec('Axe') : 'Shock', state: 'applied', effects })
            continue
        }
        const rider = strike.down ? null : RIDERS[base]?.(view, base.startsWith('spec ') ? !!link.grievous : greater, link)
        if (!rider) continue
        const line: FollowUp = { name: rider.name }
        out.lines.push(line)
        if (rider.traits?.some((t) => isImmune(view.defense.immunities, t))) { line.state = 'immune'; continue }
        let effect = rider.sure
        if (rider.save) {
            const { key, dc, incap } = rider.save
            const bonus = npcSaveBonus(view, key)
            if (bonus === null) { line.state = 'check'; continue }
            // Grievous: −4 de circunstância na salvaguarda contra briga e armas de fogo.
            const mod = bonus - (link.grievous && (base === 'spec brawling' || base === 'spec firearm') ? 4 : 0)
            const d20 = die(`${link.id}:save`, 20)
            const degree = saveDegree(view, key, dc + bonus - mod, d20, incap)!
            Object.assign(line, { against: key, dc, degree, save: { d20, mod } })
            effect = rider.by?.[degree]
        } else line.state = 'applied'
        if (!effect) continue
        const outcome: Outcome = { conditions: effect.conditions ?? [], ...(effect.persistent ? { persistent: effect.persistent } : {}) }
        const labels = [...effectLabels(view, outcome), ...(effect.text ? [effect.text] : [])]
        if (labels.length) line.effects = labels
        else if (!effect.dice) { line.effects = [tr('Imune', 'Immune')] }
        out.conditions.push(...outcome.conditions.filter((c) => !resists(view, c.id)))
        out.persistent.push(...critPersistentFor(effect.persistent, view))
        const f = effect.dice && parseFormula(effect.dice.formula)
        if (f) {
            const rolled = Array.from({ length: f.count }, (_, n) => die(`${link.id}:${n}`, f.faces)).reduce((a, b) => a + b, f.flat)
            const hurt = computeDamage({ amount: rolled, type: effect.dice!.type, outcome: 'none' }, piercing(view, [link]).defense).final
            if (hurt) line.damage = hurt
            out.damage += hurt
        }
    }
    // Duas fontes da mesma condição: fica a pior; empate, a que dura mais (Player Core pg. 426).
    const worst = new Map<string, OutcomeCondition>()
    const span = (c: OutcomeCondition) => c.lasts ? Number(c.lasts.turns) + (c.lasts.at === 'end' ? 0.5 : 0) : Infinity
    for (const c of out.conditions) {
        const seen = worst.get(c.id)
        if (!seen || c.value > seen.value || c.value === seen.value && span(c) > span(seen)) worst.set(c.id, c)
    }
    out.conditions = [...worst.values()]
    return out
}
