// O que um CRÍTICO acrescenta além do dobro e de deadly/fatal: o efeito das runas
// de propriedade e a especialização crítica do grupo da arma.
//
// O Pathbuilder não exporta nada disso — só `runes` (nomes) e o `extraDamage` do
// acerto comum. A tabela é escrita à mão a partir do texto da AON (GM Core
// pg. 237-239 para as runas, Player Core para os grupos), como `unarmed.ts` e
// `magicWeapons.ts`, e casa pelo NOME da runa e pelo GRUPO da arma (`search?gear=`).
//
// - **Runa**: vale sempre que o golpe é crítico — sem chip.
// - **Especialização**: só vale para quem a tem (característica de classe, que a
//   ficha não registra), então é chip, DESLIGADO por padrão e lembrado por arma.
// - O que vira número entra no crítico; o resto (salvaguarda, condição, empurrão)
//   sai como aviso na nota, nunca como número inventado.
// - Dano do crítico NÃO é dobrado: é somado por fora, como o deadly.

import { hasSpecial } from '../../pathbuilder/specials'
import type { DiceExpr } from '../../dice/roll'
import { parseDiceExpr } from '../../dice/roll'
import { tr } from '../../i18n'

export interface CritDamage {
    expr: DiceExpr
    /** Fixo por dado da arma (Pick: 2); soma-se ao `expr`. */
    perDie?: number
    /** Tipo em inglês canônico, para `translateDamageType`. */
    type: string
    persistent: boolean
    /** `target` = a criatura atingida; `armor` = a armadura/escudo dela (Corrosive). */
    to: 'target' | 'armor'
}

export interface CritEffect {
    key: string
    source: 'rune' | 'spec'
    /** Rótulo curto: "Flaming", "Grupo Faca". */
    label: string
    damage?: CritDamage
    /** Dano de outra criatura igual ao extra do tipo (Shock): rolado uma vez, repetido. */
    mirrors?: string
    /** O que não vira número: salvaguarda, condição, movimento. */
    note?: string
}

const PICK_PER_DIE = 2

const dice = (text: string): DiceExpr => parseDiceExpr(text) ?? { groups: [], flat: 0 }

/** "Greater Flaming", "Flaming (Greater)" → { base: 'flaming', greater: true }. */
export function runeParts(raw: string): { base: string; greater: boolean } {
    const text = raw.toLowerCase().trim()
    const greater = /\b(greater|major|true)\b/.test(text)
    return { base: text.replace(/\((greater|major|true)\)|\b(greater|major|true)\b/g, '').replace(/\s+/g, ' ').trim(), greater }
}

export function runeCritEffects(runes: string[] | undefined): CritEffect[] {
    const out: CritEffect[] = []
    for (const raw of runes ?? []) {
        const { base, greater } = runeParts(raw)
        const dc = greater ? 34 : 24
        const key = `rune:${base}`
        switch (base) {
            case 'flaming':
                out.push({
                    key, source: 'rune', label: 'Flaming',
                    damage: { expr: dice(greater ? '2d10' : '1d10'), type: 'fire', persistent: true, to: 'target' },
                })
                break
            case 'corrosive':
                out.push({
                    key, source: 'rune', label: 'Corrosive',
                    damage: { expr: dice(greater ? '6d6' : '3d6'), type: 'acid', persistent: false, to: 'armor' },
                })
                break
            case 'shock':
                out.push({ key, source: 'rune', label: 'Shock', mirrors: 'electricity' })
                break
            case 'decaying':
                // GM Core pg. 237: no crítico, 2d4 de vazio persistente (4d4 na Greater); com escudo erguido, ele toma o mesmo.
                out.push({
                    key, source: 'rune', label: 'Decaying',
                    damage: { expr: dice(greater ? '4d4' : '2d4'), type: 'void', persistent: true, to: 'target' },
                })
                break
            case 'frost':
                out.push({ key, source: 'rune', label: 'Frost', note: tr(`Fortitude CD ${dc} ou lento 1 até o fim do seu próximo turno`, `Fortitude DC ${dc} or slowed 1 until the end of your next turn`) })
                break
            case 'thundering':
                out.push({
                    key, source: 'rune', label: 'Thundering',
                    note: tr(`Fortitude CD ${dc} ou surdo ${greater ? 'permanente' : 'por 1 min (1 h na falha crítica)'}`, `Fortitude DC ${dc} or deafened ${greater ? 'permanently' : 'for 1 min (1 h on a critical failure)'}`),
                })
                break
        }
    }
    return out
}

/** Especialização crítica por grupo de arma (Player Core). `bonus` = bônus de item de ataque. */
export function specCritEffect(group: string | null | undefined, bonus: number): CritEffect | null {
    const g = (group || '').toLowerCase().trim()
    if (!g) return null
    const label = tr(`Especialização · ${group}`, `Specialization · ${group}`)
    const key = 'spec'
    const bleed = (die: string): CritEffect => ({
        key, source: 'spec', label,
        // O bônus de item do ataque soma ao sangramento (regra do grupo).
        damage: { expr: { ...dice(die), flat: Math.max(0, bonus) }, type: 'bleed', persistent: true, to: 'target' },
    })
    const note = (text: string): CritEffect => ({ key, source: 'spec', label, note: text })
    switch (g) {
        case 'knife': case 'dart': return bleed('1d6')
        case 'crossbow': return bleed('1d8')
        case 'pick':
            return { key, source: 'spec', label, damage: { expr: dice('0'), perDie: PICK_PER_DIE, type: 'piercing', persistent: false, to: 'target' } }
        case 'axe': return note(tr('Outra criatura adjacente ao alvo e ao alcance, com CA menor que o ataque, sofre dano igual ao nº de dados da arma', 'Another creature adjacent to the target and within reach, with AC lower than the attack, takes damage equal to the number of weapon damage dice'))
        case 'bomb': return note(tr('Raio do respingo vai a 3 m', 'The splash radius increases to 10 feet'))
        case 'bow': return note(tr('Alvo preso a uma superfície adjacente fica imobilizado (Atletismo/Fuga para soltar)', 'Target pinned to an adjacent surface is immobilized (Athletics/Escape to break free)'))
        case 'brawling': return note(tr('Fortitude contra sua CD de classe ou lento 1 até o fim do seu próximo turno', 'Fortitude against your class DC or slowed 1 until the end of your next turn'))
        case 'club': return note(tr('Empurra o alvo até 3 m (movimento forçado)', 'Pushes the target up to 10 feet (forced movement)'))
        case 'firearm': case 'sling': return note(tr('Fortitude contra sua CD de classe ou atordoado 1', 'Fortitude against your class DC or stunned 1'))
        case 'flail': return note(tr('Reflexos contra sua CD de classe ou cai caído', 'Reflex against your class DC or knocked prone'))
        case 'hammer': return note(tr('Fortitude contra sua CD de classe ou cai caído', 'Fortitude against your class DC or knocked prone'))
        case 'polearm': return note(tr('Move o alvo 1,5 m numa direção à sua escolha (movimento forçado)', 'Moves the target 5 feet in a direction of your choice (forced movement)'))
        case 'shield': return note(tr('Empurra o alvo 1,5 m para longe de você (movimento forçado)', 'Pushes the target 5 feet away from you (forced movement)'))
        case 'spear': return note(tr('Alvo fica desajeitado 1 até o início do seu próximo turno', 'Target is clumsy 1 until the start of your next turn'))
        case 'sword': return note(tr('Alvo fica desprevenido até o início do seu próximo turno', 'Target is off-guard until the start of your next turn'))
    }
    return null
}

/**
 * De onde a ficha tira a especialização crítica, lido das características de
 * classe (`build.specials`) — para o jogador não ter de ligar o chip a cada golpe.
 *
 * - `always`: vale em todo golpe desta arma (Fighter Weapon Mastery, Swashbuckler).
 * - `raging`: vale em Fúria (Brutality, corpo a corpo).
 * - `prey`: vale contra a presa caçada (Ranger Weapon Expertise) — o caso comum,
 *   então começa ligada, com o chip para desligar.
 * - `situational`: depende do alvo ou de um efeito (Rogue contra desprevenido,
 *   Bard com composição) que a ficha não vê — chip desligado.
 * `null` = nada na ficha dá a especialização, e o chip nem aparece.
 */
export type SpecSource =
    | { kind: 'always' | 'raging' | 'prey' | 'situational'; reason: string }

export interface SpecContext {
    group: string | null | undefined
    ranged: boolean
    thrown: boolean
    agile: boolean
    finesse: boolean
    /** Rank de proficiência do ataque (2 treinado … 8 lendário). */
    rank?: number | null
}

export function specSourceFor(
    build: { class: string; specials: string[] },
    ctx: SpecContext,
): SpecSource | null {
    const has = (name: string) => hasSpecial(build, name)
    const cls = build.class.toLowerCase()
    const group = (ctx.group || '').toLowerCase()
    // Player Core pg. 136: vale em toda arma em que o Fighter é mestre. O Pathbuilder lista o grupo escolhido; a ficha do
    // Criador não, mas o rank do ataque diz.
    if (cls === 'fighter' && group && (has(group) || (has('Fighter Weapon Mastery') && (ctx.rank ?? 0) >= 6))) {
        return { kind: 'always', reason: `Fighter Weapon Mastery (${ctx.group})` }
    }
    if (cls === 'swashbuckler' && has('Weapon Expertise')) {
        return { kind: 'always', reason: 'Weapon Expertise' }
    }
    if (cls === 'gunslinger' && has('Gunslinger Weapon Mastery') && ['firearm', 'crossbow'].includes(group)) {
        return { kind: 'always', reason: 'Gunslinger Weapon Mastery' }
    }
    if (cls === 'barbarian' && has('Brutality') && !ctx.ranged && !ctx.thrown) {
        return { kind: 'raging', reason: tr('Brutality, em Fúria', 'Brutality, while raging') }
    }
    if (cls === 'monk' && has('Expert Strikes') && group === 'brawling') {
        return { kind: 'always', reason: tr('Expert Strikes (ataque desarmado do grupo brawling)', 'Expert Strikes (brawling group unarmed attack)') }
    }
    if (cls === 'ranger' && has('Ranger Weapon Expertise')) {
        return { kind: 'prey', reason: tr('Ranger Weapon Expertise, contra a presa caçada', 'Ranger Weapon Expertise, against the hunted prey') }
    }
    if (cls === 'rogue' && has('Weapon Tricks') && (ctx.agile || ctx.finesse)) {
        return { kind: 'situational', reason: tr('Weapon Tricks, contra alvo desprevenido', 'Weapon Tricks, against an off-guard target') }
    }
    if (cls === 'bard' && has('Bard Weapon Expertise')) {
        return { kind: 'situational', reason: tr('Bard Weapon Expertise, com uma composição ativa', 'Bard Weapon Expertise, with an active composition') }
    }
    return null
}
