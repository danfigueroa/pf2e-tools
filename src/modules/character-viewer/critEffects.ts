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
// - Persistente é FÓRMULA, nunca número: os dados rolam de novo no fim de cada turno do alvo (Player Core pg. 445).

import { hasSpecial } from '../../pathbuilder/specials'
import { critFeatFor, type CritWeapon } from './critFeats'
import type { DiceExpr } from '../../dice/roll'
import { parseDiceExpr } from '../../dice/roll'
import { parseFeatEntry, type BuildInfo } from '../../pathbuilder/types'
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
    /** Dano de outra criatura igual ao extra do tipo (Shock): o que o alvo sofreu dele no crítico. */
    mirrors?: string
    /** Outra criatura sofre o resultado dos dados da arma, sem dobrar nem somar nada (grupo Axe). */
    weaponDice?: true
    /** O efeito que o servidor resolve no alvo (`critRiders.ts`), com ou sem "greater ". Ausente = só o texto. */
    rider?: string
    /** A arma tem a runa Grievous, que melhora a especialização (GM Core pg. 238). */
    grievous?: true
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

/** Rooting (Rage of Elements pg. 202): a CD de Escapar por versão. */
const rootingDc = (raw: string) => (/\btrue\b/i.test(raw) ? 41 : /\bmajor\b/i.test(raw) ? 34 : /\bgreater\b/i.test(raw) ? 28 : 23)

/**
 * O aviso das runas cujo crítico é salvaguarda, condição ou depende do alvo. Runa cujo efeito é reação, ativação ou só do
 * acerto (Holy, Vorpal, Wounding) fica de fora: já tem lugar próprio na ficha.
 */
function runeCritNote(base: string, greater: boolean, raw: string): string | null {
    const until = tr('até o fim do seu próximo turno', 'until the end of your next turn')
    switch (base) {
        // GM Core pg. 236-239.
        case 'astral': return tr(`Se o alvo possui outra criatura: Vontade CD ${greater ? 36 : 26} ou é expulso e não possui ninguém por 1d4 rodadas`, `If the target is possessing a creature: Will DC ${greater ? 36 : 26} or it is expelled and can't possess for 1d4 rounds`)
        case 'brilliant': return tr(`Fortitude CD ${greater ? 41 : 29} ou cego por 1 rodada`, `Fortitude DC ${greater ? 41 : 29} or blinded for 1 round`)
        case 'fearsome': return tr(`Alvo fica amedrontado ${greater ? 2 : 1}`, `Target is frightened ${greater ? 2 : 1}`)
        case 'vitalizing': return greater
            ? tr('Morto-vivo fica enfraquecido 1 e estupefato 1 enquanto durar o persistente da runa', 'Undead is enfeebled 1 and stupefied 1 while it has the rune\'s persistent damage')
            : tr(`Morto-vivo fica enfraquecido 1 ${until}`, `Undead is enfeebled 1 ${until}`)
        // Impossible Magic pg. 204.
        case 'impactful': return tr(`À sua escolha, Fortitude CD ${greater ? 37 : 27} ou empurrado ${greater ? '3 m' : '1,5 m'}`, `Your choice: Fortitude DC ${greater ? 37 : 27} or pushed ${greater ? 10 : 5} feet`)
        case 'energy vulnerability': return tr(`Alvo ganha fraqueza ${greater ? 10 : 5} à energia da runa ${until}`, `Target gains weakness ${greater ? 10 : 5} to the rune's energy ${until}`)
        // Rage of Elements pg. 202; Treasure Vault (Remastered) pg. 33.
        case 'rooting': return tr(`Alvo fica imobilizado por 1 rodada (Escapar CD ${rootingDc(raw)}) e desajeitado 1`, `Target is immobilized for 1 round (Escape DC ${rootingDc(raw)}) and clumsy 1`)
        case 'merciful': return tr('Alvo fica fascinado por você por 1 min (no lugar da especialização, à sua escolha)', 'Target is fascinated with you for 1 min (instead of the specialization, your choice)')
        // Legado: Grand Bazaar pg. 42, 80 e 84; Kingmaker Companion Guide pg. 24 e 96; Seven Dooms for Sandpoint pg. 182 e 185;
        // Ancestry Guide pg. 139; Pathfinder Special: Fumbus.
        case 'bloodthirsty': return tr('Se o alvo tem sangramento persistente, fica drenado 1', 'If the target has persistent bleed damage, it is drained 1')
        // Core Rulebook pg. 584 (a Vitalizing a substituiu).
        case 'disrupting': return greater
            ? tr('Morto-vivo: Fortitude CD 34 contra enfraquecido 1 a 3; na falha crítica, destruído', 'Undead: Fortitude DC 34 against enfeebled 1 to 3; destroyed on a critical failure')
            : tr(`Morto-vivo fica enfraquecido 1 ${until}`, `Undead is enfeebled 1 ${until}`)
        case 'crushing': return tr(`Alvo fica desajeitado ${greater ? 2 : 1} e enfraquecido ${greater ? 2 : 1} ${until}`, `Target is clumsy ${greater ? 2 : 1} and enfeebled ${greater ? 2 : 1} ${until}`)
        case 'anchoring': return tr(`Dimensional Anchor no alvo (CD ${greater ? 38 : 27})`, `Dimensional anchor on the target (DC ${greater ? 38 : 27})`)
        case 'hopeful': return tr(`Aliados a até 9 m que compartilham seus valores têm +1 de estado no ataque ${until}`, `Allies within 30 feet who share your values get +1 status to attack rolls ${until}`)
        case 'giant-killing': return greater
            ? tr('Gigante: Fortitude CD 34 contra enfraquecido e dano mental extra', 'Giant: Fortitude DC 34 against enfeebled and extra mental damage')
            : tr(`Gigante fica enfraquecido 1 ${until}`, `A giant is enfeebled 1 ${until}`)
        case 'deathdrinking': return tr('+1d6 de vitalidade ou vazio, o que ferir a criatura', '+1d6 vitality or void, whichever harms the creature')
        case 'flickering': return tr('Alvo fica ofuscado por 1 rodada', 'Target is dazzled for 1 round')
        case 'nightmare': return tr('Alvo fica estupefato 1; se já estava, também amedrontado 2', 'Target is stupefied 1; if it already was, also frightened 2')
        case 'conducting': return tr('1d8 persistente do tipo canalizado, se você usou Conduct Energy', '1d8 persistent of the channeled type, if you used Conduct Energy')
        case 'demolishing': return tr('Constructo: 1d12 de força persistente no lugar do 1d6', 'Construct: 1d12 persistent force instead of the 1d6')
        // GM Core pg. 238: muda o grau, e o grau é de quem confere a CA.
        case 'keen': return tr('19 no dado que acerta também é crítico', 'A 19 on the die that hits is also a critical hit')
    }
    return null
}

/** As que o servidor sabe resolver. As de energia sem condição entram pela versão maior, que ignora a resistência. */
const RIDER_RUNES = new Set(['frost', 'thundering', 'brilliant', 'fearsome', 'vitalizing', 'impactful', 'rooting', 'disrupting', 'crushing', 'bloodthirsty',
    'flickering', 'nightmare', 'giant-killing', 'deathdrinking', 'demolishing', 'anchoring', 'shock', 'flaming', 'corrosive', 'astral', 'decaying'])

export function runeCritEffects(runes: string[] | undefined): CritEffect[] {
    const out: CritEffect[] = []
    for (const raw of runes ?? []) {
        const { base, greater } = runeParts(raw)
        const dc = greater ? 34 : 24
        const key = `rune:${base}`
        const from = out.length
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
            default: {
                const note = runeCritNote(base, greater, raw)
                if (note) out.push({ key, source: 'rune', label: raw.replace(/\s*\((greater|major|true)\)|\b(greater|major|true)\b\s*/gi, '').trim(), note })
            }
        }
        if (out.length > from && RIDER_RUNES.has(base)) out[from].rider = greater ? `greater ${base}` : base
    }
    return out
}

/** Especialização crítica por grupo de arma (Player Core). `bonus` = bônus de item de ataque. */
export function specCritEffect(group: string | null | undefined, bonus: number, grievous = false): CritEffect | null {
    const effect = baseSpecEffect(group, bonus, grievous)
    const g = (group || '').toLowerCase().trim()
    const more = grievous && GRIEVOUS_NOTE[g]
    return effect && { ...effect, ...(SPEC_RIDERS.has(g) ? { rider: `spec ${g}` } : {}), ...(grievous ? { grievous: true as const } : {}),
        ...(more ? { note: [effect.note, `Grievous: ${more}`].filter(Boolean).join('; ') } : {}) }
}
const SPEC_RIDERS = new Set(['sword', 'spear', 'brawling', 'firearm', 'sling', 'flail', 'hammer', 'axe'])
/** Grievous (GM Core pg. 238) no que não é número nem condição do app. */
const GRIEVOUS_NOTE: Record<string, string> = {
    axe: tr('pode atingir uma terceira criatura', 'can damage a third creature'), bow: tr('Atletismo CD 20 para soltar', 'the Athletics check is DC 20'),
    brawling: tr('−4 na salvaguarda', '−4 to the save'), firearm: tr('−4 na salvaguarda', '−4 to the save'), club: tr('empurra até 4,5 m', 'up to 15 feet'),
    crossbow: tr('preso à superfície adjacente, como o arco', 'stuck to an adjacent surface, as the bow'), flail: tr('move o alvo 1,5 m, sem afastar', 'moves the target 5 feet, not away'),
    hammer: tr('empurra 1,5 m', 'knocks it 5 feet away'), knife: tr('−1,5 m de Velocidade enquanto sangrar', '−5-foot Speed while bleeding'), polearm: tr('move até 3 m', 'up to 10 feet'),
    shield: tr('empurra até 3 m', 'up to 10 feet'), sling: tr('−3 m de Velocidade por 1 rodada se falhar', '−10-foot Speed for 1 round on a failure'),
    spear: tr('dura 2 rodadas', 'lasts 2 rounds'), sword: tr('até o fim do seu próximo turno', 'until the end of your next turn'),
}
function baseSpecEffect(group: string | null | undefined, bonus: number, grievous: boolean): CritEffect | null {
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
        case 'knife': return bleed('1d6')
        case 'dart': return bleed(grievous ? '2d6' : '1d6')
        case 'crossbow': return bleed('1d8')
        case 'pick':
            return { key, source: 'spec', label, damage: { expr: dice('0'), perDie: PICK_PER_DIE * (grievous ? 2 : 1), type: 'piercing', persistent: false, to: 'target' } }
        // Player Core pg. 283: o RESULTADO dos dados da arma (com os do striking), sem dobrar nem somar nada.
        case 'axe': return { ...note(tr('Outra criatura adjacente ao alvo e ao alcance, com CA menor que o ataque, sofre o resultado dos dados da arma, sem dobrar', 'Another creature adjacent to the target and within reach, with AC lower than the attack, takes the result of the weapon damage dice, not doubled')), weaponDice: true }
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

export interface SpecContext extends CritWeapon {
    ranged: boolean
    thrown: boolean
    agile: boolean
    finesse: boolean
}

export function specSourceFor(
    build: { class: string; specials: string[]; level?: number; feats?: BuildInfo['feats'] },
    ctx: SpecContext,
): SpecSource | null {
    const byClass = classSpecSource(build, ctx)
    if (byClass && byClass.kind !== 'situational') return byClass
    // O talento que vale sempre ganha do que a classe dá só em certa situação.
    const feat = critFeatFor(build, ctx)
    if (feat && !feat.ask) return { kind: 'always', reason: feat.feat }
    return byClass ?? (feat ? { kind: 'situational', reason: `${feat.feat}: ${feat.ask}` } : null)
}

function classSpecSource(build: { class: string; specials: string[]; level?: number; feats?: BuildInfo['feats'] }, ctx: SpecContext): SpecSource | null {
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
    // Player Core 2 pg. 118: o Monastic Weaponry leva a especialização do desarmado às armas com o traço monk.
    if (cls === 'monk' && has('Expert Strikes') && (build.feats ?? []).some((f) => parseFeatEntry(f).name === 'Monastic Weaponry')
        && ctx.traitNames?.some((t) => t.trim().toLowerCase() === 'monk')) {
        return { kind: 'always', reason: 'Monastic Weaponry' }
    }
    // Battlecry! pg. 21: toda arma em que é perito.
    if (cls === 'commander' && has('Military Expertise') && (ctx.rank ?? 0) >= 4) {
        return { kind: 'always', reason: 'Military Expertise' }
    }
    // Player Core pg. 112: o Warpriest no 7º nível e o Cloistered Cleric no 11º, com a arma da divindade; Battle Creed no 5º
    // (Lesser Creed, Divine Mysteries pg. 272).
    const level = build.level ?? 0
    if (cls === 'cleric' && ((has('Warpriest') && level >= 7) || (has('Battle Creed') && level >= 5) || (has('Cloistered Cleric') && level >= 11))) {
        return { kind: 'situational', reason: tr('Doutrina, só com a arma favorecida da sua divindade', 'Doctrine, only with your deity\'s favored weapon') }
    }
    // Player Core 2 pg. 86; Guns & Gears (Remastered) pg. 15; Dark Archive (Remastered) pg. 41.
    if (cls === 'champion' && (has('Blessed Armament') || has('Blessing of the Devoted: Blessed Armament'))) {
        return { kind: 'situational', reason: tr('Blessed Armament, só na arma abençoada', 'Blessed Armament, only with the blessed weapon') }
    }
    if (cls === 'inventor' && has('Inventor Weapon Expertise')) {
        return { kind: 'situational', reason: tr('Inventor Weapon Expertise, só com a arma da inovação', 'Inventor Weapon Expertise, only with your weapon innovation') }
    }
    if (cls === 'thaumaturge' && level >= 5 && !ctx.unarmed) {
        return { kind: 'situational', reason: tr('Só com o implemento Arma', 'Only with the weapon implement') }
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
