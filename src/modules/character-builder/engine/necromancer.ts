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
    'feat:feat-9118': tr('Summon Undead já está no dirge, e o espaço a mais do rank mais alto (até o 9º) já entra na conta, mas só prepara Summon Undead (Impossible Magic pg. 36).',
        'Summon Undead is already in your dirge, and the extra slot of your highest rank (up to 9th) is already counted, but it prepares only Summon Undead (Impossible Magic pg. 36).'),
    'feat:feat-9141': tr('o +5 de status no Deslocamento já entra na conta; ao destruir um thrall ele vira +10 por 1 rodada, e isso se soma em jogo (Impossible Magic pg. 39).',
        'the +5 status bonus to Speed is already counted; when you destroy a thrall it becomes +10 for 1 round, which you add in play (Impossible Magic pg. 39).'),
    'feat:feat-9150': tr('Raise Dead já está no dirge, e o espaço a mais do rank mais alto (até o 9º) já entra na conta, mas só prepara Raise Dead; quem volta ganha o traço undead (Impossible Magic pg. 39).',
        'Raise Dead is already in your dirge, and the extra slot of your highest rank (up to 9th) is already counted, but it prepares only Raise Dead; the returned creature gains the undead trait (Impossible Magic pg. 39).'),
}
