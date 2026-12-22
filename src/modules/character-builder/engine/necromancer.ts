// Regras do Necromancer que o catálogo não estrutura (Impossible Magic pp. 26–41, 89 e 180–187).
import { tr } from '../../../i18n'
import type { Rank } from './types'

const upTo = (steps: number[], level: number) => steps.filter((l) => level >= l).length

/** Undead Lore (pg. 27): treinado no 1º nível, perito no 3º, mestre no 7º e lendário no 15º. */
export const UNDEAD_LORE = 'lore:undead'
export const undeadLoreRank = (level: number): Rank => (1 + upTo([3, 7, 15], level)) as Rank

const METHODS = ['puppeteer', 'reaper']
const FASCINATIONS = ['blood', 'bone', 'flesh', 'spirit']

/**
 * Pré-requisitos dos talentos (pp. 32–41). Método, fascinação e Mastery of Life and Death são só da classe: a dedicação (pg. 89)
 * não os dá. `undefined`: não é um deles; `null`: a escolha ainda não foi feita.
 */
export function necromancerPrereq(lower: string, className: string | undefined, has: ReadonlySet<string>): boolean | null | undefined {
    const own = className === 'Necromancer'
    if (lower === 'mastery of life and death') return own
    const wanted = /^(puppeteer|reaper) fatal method$|^(blood|bone|flesh|spirit) grim fascination$/.exec(lower)
    if (!wanted) return undefined
    if (!own) return false
    if (has.has(wanted[1] ?? wanted[2])) return true
    return (wanted[1] ? METHODS : FASCINATIONS).some((n) => has.has(n)) ? false : null
}

/** "You and your thralls gain the holy trait" / "the unholy trait": The Hallowed Dead e The Unholy Dead (pg. 32). */
export const deadSanctification = (has: ReadonlySet<string>): 'holy' | 'unholy' | undefined =>
    (has.has('the hallowed dead') ? 'holy' : has.has('the unholy dead') ? 'unholy' : undefined)

export const REINFORCED_SKELETON = 'feat:feat-9141'

const CONJURER = 'feat-9118', EXPANDED = 'feat-9132', RESURRECTION = 'feat-9150'

/** Magias que os talentos põem no dirge, no rank em que entram: `[magia, rank]`. */
const DIRGE_FEATS: Record<string, [string, number][]> = {
    // "You learn the summon undead spell" (Conjurer of Corpses, pg. 36).
    [CONJURER]: [['spell:spell-1706', 1]],
    // Grisly Growths, e "as soon as you gain the ability to cast necromancer spells of that rank" Execute, Desiccate e Massacre
    // (Expanded Necromancy, pg. 37).
    [EXPANDED]: [['spell:spell-1998', 5], ['spell:spell-1519', 7], ['spell:spell-1484', 8], ['spell:spell-1596', 9]],
    // "You add raise dead to your dirge and can cast it as an occult spell" (Unholy Resurrection, pg. 39).
    [RESURRECTION]: [['spell:spell-1645', 6]],
}
/** `own`: o que o jogador já escreveu no dirge. Summon Undead é oculta comum, então segue contando como escolha dele. */
export const dirgeSpells = (taken: { id: string; name: string }[], perDay: number[], own: ReadonlySet<string>) =>
    taken.flatMap((feat) => (DIRGE_FEATS[feat.id] ?? [])
        .filter(([id, rank]) => (perDay[rank] ?? 0) > 0 && !(feat.id === CONJURER && own.has(id)))
        .map(([id, rank]) => ({ id, rank, from: feat.name })))

/**
 * "an additional spell slot each day at your highest" rank: Conjurer of Corpses (pg. 36) e Unholy Resurrection (pg. 39). O 10º fica
 * fora: "you can’t use 10th-level slots with abilities that give you more spell slots" (Epitaph, pg. 27).
 */
export function addDirgeSlots(taken: ReadonlySet<string>, perDay: number[]) {
    const top = perDay.reduce((high, n, rank) => (rank > 0 && rank < 10 && n > 0 ? rank : high), 0)
    for (const id of [CONJURER, RESURRECTION]) if (top && taken.has(id)) perDay[top]++
}

/** Efeitos que o Criador não calcula, no aviso do talento. */
export const NECROMANCER_NOTES: Record<string, string> = {
    'feat:feat-9105': tr('você aprende o ritual Create Undead e o lança sem conjurador secundário; marque-o nos rituais da aba Magias (Impossible Magic pg. 35).',
        'you learn the Create Undead ritual and cast it without a secondary caster; mark it under rituals on the Spells tab (Impossible Magic pg. 35).'),
    'feat:feat-9109': tr('cada thrall que você cria ganha escalada ou natação (ou voo, do 8º nível em diante), igual ao Deslocamento dele (Impossible Magic pg. 35).',
        'each thrall you create gains a climb or swim Speed (or a fly Speed, from 8th level), equal to its land Speed (Impossible Magic pg. 35).'),
    'feat:feat-9110': tr('a arma de osso não entra no inventário: +1 striking; +2 striking no 10º, +2 greater striking no 12º, +3 greater striking no 16º e +3 major striking no 19º (Impossible Magic pg. 35).',
        'the bone weapon is not in the inventory: +1 striking; +2 striking at 10th, +2 greater striking at 12th, +3 greater striking at 16th, and +3 major striking at 19th (Impossible Magic pg. 35).'),
    'feat:feat-9118': tr('Summon Undead já está no dirge, e o espaço a mais do rank mais alto (até o 9º) já entra na conta, mas só prepara Summon Undead (Impossible Magic pg. 36).',
        'Summon Undead is already in your dirge, and the extra slot of your highest rank (up to 9th) is already counted, but it prepares only Summon Undead (Impossible Magic pg. 36).'),
    'feat:feat-9129': tr('ao destruir um thrall, voo de 30 pés por 1 minuto, uma vez por hora (sem limite de uso nem de duração do 16º nível em diante); a ficha não lista esse Deslocamento (Impossible Magic pg. 37).',
        'when you destroy a thrall, fly Speed 30 feet for 1 minute, once per hour (no use or duration limit from 16th level); the sheet does not list this Speed (Impossible Magic pg. 37).'),
    'feat:feat-9141': tr('o +5 de status no Deslocamento já entra na conta; ao destruir um thrall ele vira +10 por 1 rodada, e isso se soma em jogo (Impossible Magic pg. 39).',
        'the +5 status bonus to Speed is already counted; when you destroy a thrall it becomes +10 for 1 round, which you add in play (Impossible Magic pg. 39).'),
    'feat:feat-9150': tr('Raise Dead já está no dirge, e o espaço a mais do rank mais alto (até o 9º) já entra na conta, mas só prepara Raise Dead; quem volta ganha o traço undead (Impossible Magic pg. 39).',
        'Raise Dead is already in your dirge, and the extra slot of your highest rank (up to 9th) is already counted, but it prepares only Raise Dead; the returned creature gains the undead trait (Impossible Magic pg. 39).'),
    'feat:feat-9162': tr('você está sempre sob Bind Heroic Spirit de 10º rank: +2 de status em ataques e salvaguardas; os números não incluem isso, então some-o em jogo (Impossible Magic pp. 41 e 180).',
        'you are always under a 10th-rank Bind Heroic Spirit: +2 status to attack rolls and saves; the numbers do not include it, so add it in play (Impossible Magic pp. 41 and 180).'),
}

/** Os números dos thralls (pp. 27, 29, 30, 89 e 181): a ficha não tem bloco para eles. `own`: da classe, e não do arquétipo. */
export function thrallNote({ level, own, has, attack }: { level: number; own: boolean; has: ReadonlySet<string>; attack: number }): string {
    const dice = 1 + upTo([5, 9, 13, 17], level)
    const mine = (name: string) => own && has.has(name)
    const holy = deadSanctification(has)
    const extra = level >= 10 ? 2 : 1
    const speed = mine('bone') ? 20 : 15
    const hit = attack >= 0 ? `+${attack}` : `${attack}`
    const parts = [
        own ? tr('Create Thrall cria 2 thralls, ou 1 que já age com Command a Thrall; a quantidade não sobe com o nível',
            'Create Thrall makes 2 thralls, or 1 that acts at once with Command a Thrall; the number does not rise with level')
            : tr('uma ação, uma vez por turno, cria 1 thrall a até 30 pés', 'a single action, once per turn, creates 1 thrall within 30 feet'),
        tr(`cada um dura 1 minuto, tem 1 PV e Deslocamento ${speed} pés, e o Strike dele é ${hit} para ${dice}d6${holy ? ` + ${extra} espiritual (${holy})` : ''}`,
            `each lasts 1 minute, has 1 HP and Speed ${speed} feet, and its Strike is ${hit} for ${dice}d6${holy ? ` + ${extra} spirit (${holy})` : ''}`),
        ...(mine('puppeteer') ? [tr('Puppeteer: uma vez por rodada, 1 thrall a mais; Consume Thrall, uma vez por dia com 0 Pontos de Foco, dá 1 ponto só para grave spells',
            'Puppeteer: once per round, 1 more thrall; Consume Thrall, once per day at 0 Focus Points, gives 1 point only for grave spells')] : []),
        ...(mine('reaper') ? [tr('Reaper: uma vez por rodada, depois de Create Thrall, um Strike corpo a corpo como ação livre contra uma criatura adjacente a um thrall seu',
            'Reaper: once per round, after Create Thrall, a melee Strike as a free action against a creature adjacent to one of your thralls')] : []),
        // Os PV do Blood sobem nos mesmos níveis que os dados do Strike.
        ...(mine('blood') ? [tr(`Blood: você recupera ${dice} PV sempre que um thrall seu é destruído`, `Blood: you regain ${dice} HP whenever one of your thralls is destroyed`)] : []),
        ...(mine('flesh') ? [tr('Flesh: o thrall destruído pode deixar terreno difícil no espaço dele por 10 minutos', 'Flesh: a destroyed thrall can leave difficult terrain in its space for 10 minutes')] : []),
        ...(mine('spirit') ? [tr('Spirit: o Strike dos thralls pode causar dano espiritual ou de vazio', "Spirit: the thralls' Strikes can deal spirit or void damage")] : []),
    ].join('; ')
    return own ? tr(`Thralls: ${parts} (Impossible Magic pp. 27–30 e 181).`, `Thralls: ${parts} (Impossible Magic pp. 27–30 and 181).`)
        : tr(`Thralls: ${parts} (Impossible Magic pp. 27 e 89).`, `Thralls: ${parts} (Impossible Magic pp. 27 and 89).`)
}
