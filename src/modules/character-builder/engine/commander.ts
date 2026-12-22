// Commander (Battlecry! pp. 20–35) e Commander Dedication (pg. 52): o fólio de táticas, o que cabe em cada vaga, quantas se
// preparam, os Lores do arquétipo e o que só vale à mesa. As táticas moram no catálogo (`tactic:*`), que não traz o grupo.
import { tr } from '../../../i18n'
import type { FeatTraining } from './skills'
import type { AttributeKey, SkillKey } from './types'

/** Grupo da tática: 1 mobilidade ou ofensiva, 2 expert, 3 master, 4 legendary. */
export type TacticTier = 1 | 2 | 3 | 4

const range = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => from + i)
/** Os números dos ids da AON por grupo: Battlecry! pp. 25–29; 33 a 37, Pathfinder #223: Hell's Destiny. */
const TIERS: Record<TacticTier, number[]> = {
    1: [...range(1, 14), 33], 2: [...range(15, 20), 34, 35], 3: [...range(21, 26), 36], 4: [...range(27, 32), 37],
}
const TIER_OF = new Map<string, TacticTier>(Object.entries(TIERS).flatMap(([tier, ids]) => ids.map((n) => [`tactic:tactic-${n}`, Number(tier) as TacticTier] as const)))
const TIER_LABEL: Record<TacticTier, string> = { 1: tr('de mobilidade ou ofensiva', 'mobility or offensive'), 2: 'expert', 3: 'master', 4: 'legendary' }

/** O grupo da tática; a que o motor não conhece (conteúdo novo) entra como do 1º nível. */
export const tacticTier = (id: string): TacticTier => TIER_OF.get(id) ?? 1

/** A tática cabe na vaga do talento: grupo permitido e fora do fólio. Vaga que não é de tática aceita tudo. */
export const fitsTactic = (filter: { tier?: TacticTier; taken?: string[] } | undefined, id: string) =>
    !filter?.tier || (tacticTier(id) <= filter.tier && !filter.taken?.includes(id))

export const COMMANDER_DEDICATION = 'feat-7886'
const TACTICAL_EXCELLENCE = 'feat-7888'
const TACTICAL_EXPANSION = 'feat-7802'
const EFFICIENT_PREPARATION = 'feat-7810'
const DRILLED_REFLEXES = 'feat-7816'
const PRACTICED_REFLEXES = 'feat-7828'
const GLORIOUS_BANNER = 'feat-7829'
const OFFICERS_MEDICAL_TRAINING = 'feat-7795'
const OFFICERS_EDUCATION = 'feat-7812'
const OFFICERS_EXPERTISE = 'feat-7890'
const OFFICERS_MASTERY = 'feat-7891'
const DECEPTIVE_TACTICS = 'feat-7794'

/** "You can prepare at least three tactics" (pg. 30): a AON o escreve em Requirements, e o catálogo só guarda Prerequisites. */
export const TACTICS_REQUIREMENT = 'You can prepare at least three tactics'
export const TACTICS_REQUIREMENTS: Record<string, string> = { [DECEPTIVE_TACTICS]: TACTICS_REQUIREMENT, [OFFICERS_MEDICAL_TRAINING]: TACTICS_REQUIREMENT }

/** Commander Dedication (pg. 52): "this folio contains two common mobility or offensive tactics of your choosing". */
export const DEDICATION_TACTICS = ['firstTactic', 'secondTactic'].map((flag) => ({ key: 'ChoiceSet', flag,
    choices: { itemType: 'action', filter: ['item:trait:tactic', { or: ['item:tag:commander-mobility-tactic', 'item:tag:commander-offensive-tactic'] }] } }))

/** Expert, Master e Legendary Tactician (pg. 21) abrem o grupo e somam uma tática preparada. */
const tacticianTier = (level: number): TacticTier => (level >= 19 ? 4 : level >= 15 ? 3 : level >= 7 ? 2 : 1)

/**
 * O maior grupo que a vaga de um talento aceita. Tactical Expansion (pg. 31): "tactics you qualify for", pelas características
 * de Commander; Tactical Excellence (pg. 52): "a second time at 8th level … any of the expert tactics you have access to".
 */
export function featTacticTier(aon: string | undefined, level: number, own: boolean, repeated: boolean): TacticTier {
    if (aon === TACTICAL_EXPANSION && own) return tacticianTier(level)
    return aon === TACTICAL_EXCELLENCE && repeated && level >= 8 ? 2 : 1
}

/** Quantas táticas se preparam por dia; 0 para quem não tem fólio. `aons`: os talentos já tomados, com repetição. */
export function preparedTactics(own: boolean, level: number, aons: string[]): number {
    const count = (id: string) => aons.filter((a) => a === id).length
    if (!own && !count(COMMANDER_DEDICATION)) return 0
    return (own ? 2 + tacticianTier(level) : 1 + count(TACTICAL_EXCELLENCE)) + count(EFFICIENT_PREPARATION)
}

/** Talentos que treinam perícia com troca ou subida que o catálogo não traz: precisam entrar na ordem dos níveis. */
export const isOfficerTraining = (aon: string | undefined) => !!aon
    && [COMMANDER_DEDICATION, OFFICERS_MEDICAL_TRAINING, OFFICERS_EDUCATION, OFFICERS_EXPERTISE, OFFICERS_MASTERY].includes(aon)

export function officerTraining(aon: string | undefined, slot: string, level: number, source: string, picked: (flag: string) => string | undefined): FeatTraining[] {
    const base = { level, source }
    // "if you were already trained in Warfare Lore, you become trained in another Lore skill of your choice" (pg. 52).
    if (aon === COMMANDER_DEDICATION) return [{ ...base, ref: 'lore:warfare', swapKey: `${slot}/choice:swap-warfare`, swapLore: true }]
    // "If you're already an expert in Warfare Lore, you instead become an expert in another Lore skill you're trained in or
    // trained in another Lore skill of your choice" (pg. 52); a Mastery, um degrau acima.
    if (aon === OFFICERS_EXPERTISE || aon === OFFICERS_MASTERY) return [{ ...base, ref: 'lore:warfare', raiseTo: aon === OFFICERS_MASTERY ? 3 : 2, swapKey: `${slot}/choice:swap-warfare`, swapLore: true }]
    // "If you are already trained in Medicine, you instead become trained in another skill of your choosing" (pg. 30).
    if (aon === OFFICERS_MEDICAL_TRAINING) return [{ ...base, ref: 'skill:medicine', swapKey: `${slot}/choice:swap-medicine` }]
    // "You become trained in two skills you are not already trained in, become an expert in one skill you are currently
    // trained in" (pg. 32).
    return [
        ...['firstTrainedSkill', 'secondTrainedSkill'].flatMap((flag) => { const s = picked(flag); return s ? [{ ...base, ref: `skill:${s}`, exact: `${slot}/choice:${flag}` }] : [] }),
        ...[picked('expertSkill')].flatMap((s) => (s ? [{ ...base, ref: `skill:${s}`, raiseTo: 2 as const, exact: `${slot}/choice:expertSkill` }] : [])),
    ]
}

/** Officer's Education (pg. 32): "learn one common language you do not already know", a cada vez. */
export const officerLanguages = (aons: string[]) => aons.filter((a) => a === OFFICERS_EDUCATION).length

/** Officer's Medical Training (pg. 30): "you can use your Intelligence modifier in place of your Wisdom modifier for Medicine checks". */
export const officerSkillAttribute = (aons: string[], mod: Record<AttributeKey, number>): Partial<Record<SkillKey, AttributeKey>> =>
    (aons.includes(OFFICERS_MEDICAL_TRAINING) && mod.int > mod.wis ? { medicine: 'int' } : {})

/**
 * Deceptive Tactics (pg. 30): o rank de Warfare Lore serve nos pré-requisitos "of feats that modify the Create a Diversion or
 * Feint actions": Lengthy Diversion, Confabulator, Fleeing Diversion, Goading Feint, Overextending Feint e Grovel, com os legados.
 */
export const DIVERSION_FEATS = new Set(['feat-5176', 'feat-810', 'feat-5136', 'feat-769', 'feat-4122', 'feat-6132', 'feat-1517', 'feat-4917', 'feat-1780', 'feat-5619', 'feat-1277'])

/** Vagas de tática (da classe e de talento): grupo acima do que a vaga aceita e a mesma tática duas vezes viram aviso. */
export function tacticIssue(slot: { label: string; level: number }, name: string, id: string, limit: TacticTier, repeated: boolean): string | undefined {
    const tier = tacticTier(id)
    if (tier > limit) return tr(`${slot.label}: ${name} é tática ${TIER_LABEL[tier]}, e esta vaga (nível ${slot.level}) vai até ${TIER_LABEL[limit]} (Battlecry! pg. 21).`,
        `${slot.label}: ${name} is ${tier === 1 ? 'a' : 'an'} ${TIER_LABEL[tier]} tactic, and this slot (level ${slot.level}) goes up to ${TIER_LABEL[limit]} (Battlecry! pg. 21).`)
    return repeated ? tr(`${slot.label}: ${name} já está no fólio; escolha outra tática (Battlecry! pg. 21).`, `${slot.label}: ${name} is already in your folio; choose another tactic (Battlecry! pg. 21).`) : undefined
}

export interface CommanderContext {
    own: boolean
    level: number
    /** Ids da AON dos talentos até o nível atual, com repetição. */
    aons: string[]
    /** Quantas táticas o fólio comporta. */
    folio: number
    int: number
}

/** O que se faz com o fólio e o estandarte: a Ficha não tem campo para isso, então vai em aviso. */
export function commanderNotes({ own, level, aons, folio, int }: CommanderContext): string[] {
    const prepared = preparedTactics(own, level, aons)
    if (!prepared) return []
    const squad = Math.max(0, 2 + int)
    const glorious = aons.includes(GLORIOUS_BANNER)
    const allies = aons.includes(PRACTICED_REFLEXES) ? 4 : aons.includes(DRILLED_REFLEXES) ? 2 : 1
    const rank = aons.includes(OFFICERS_MASTERY) ? 3 : aons.includes(OFFICERS_EXPERTISE) ? 2 : 1
    const notes = [tr(
        `Táticas (Battlecry! pg. ${own ? 21 : 52}): ${folio} no fólio, ${prepared} preparada(s) por dia, para até ${squad} companheiros de esquadrão (2 + INT). Dez minutos de treino trocam as preparadas; a Ficha lista o fólio inteiro.`,
        `Tactics (Battlecry! pg. ${own ? 21 : 52}): ${folio} in your folio, ${prepared} prepared each day, for up to ${squad} squadmates (2 + INT). Ten minutes of drilling change the prepared ones; the sheet lists the whole folio.`)]
    if (own) notes.push(tr(
        `Drilled Reactions (Battlecry! pg. 21): uma vez por rodada, ao usar uma tática, dê uma reação extra a até ${allies} aliado(s), só para ela.`,
        `Drilled Reactions (Battlecry! pg. 21): once per round when you use a tactic, give up to ${allies} ally(ies) an extra reaction, only for that tactic.`))
    else notes.push(tr(
        `CD de classe de Commander: ${10 + level + 2 * rank + int} (10 + nível + rank + INT; Battlecry! pg. 52). Use-a nas táticas e nos talentos de Commander; a CD da ficha é a da sua classe.`,
        `Commander class DC: ${10 + level + 2 * rank + int} (10 + level + rank + INT; Battlecry! pg. 52). Use it for tactics and commander feats; the DC on the sheet is your own class's.`))
    if (glorious) notes.push(tr(
        'Estandarte com Glorious Banner (Battlecry! pg. 35): aura de 18 m; você e aliados, +2 de status em Vontade e CD contra medo e +1 em CA, Fortitude e Reflexos; inimigos, −2 em Vontade. Nada disso entra nos números da ficha.',
        'Banner with Glorious Banner (Battlecry! pg. 35): 60-foot aura; you and allies get a +2 status bonus to Will saves and DCs against fear and +1 to AC, Fortitude, and Reflex; enemies take –2 to Will. None of it is in the sheet\'s numbers.'))
    else if (own) notes.push(tr(
        "Commander's Banner (Battlecry! pg. 21): à vista e com você, aura de 9 m; você e aliados, +1 de status em Vontade e CD contra medo. O bônus não entra nos números da ficha.",
        "Commander's Banner (Battlecry! pg. 21): while visible and in your possession, a 30-foot aura; you and allies get a +1 status bonus to Will saves and DCs against fear. The bonus is not in the sheet's numbers."))
    else notes.push(tr(
        'O estandarte da dedicação tem aura de 9 m só para as táticas, sem o bônus contra medo (Battlecry! pg. 52).',
        'The dedication\'s banner has a 30-foot aura only for your tactics, without the bonus against fear (Battlecry! pg. 52).'))
    return notes
}

/** Talentos cujo efeito não vira número (`FEAT_NOTES`). */
export const COMMANDER_NOTES: Record<string, string> = {
    'feat:feat-7792': tr('a armadura pesada conta como 1 de Volume a menos; o total do Equipamento não desconta (Battlecry! pg. 30).',
        'heavy armor counts as 1 Bulk lighter; the Equipment total does not subtract it (Battlecry! pg. 30).'),
    'feat:feat-7794': tr('use o modificador de Warfare Lore no lugar de Enganação em Create a Diversion e Feint; o total de Enganação da ficha não muda (Battlecry! pg. 30).',
        'use your Warfare Lore modifier instead of Deception to Create a Diversion and Feint; the Deception total on the sheet does not change (Battlecry! pg. 30).'),
    'feat:feat-7825': tr('no lugar da especialização da lista, o companheiro pode ser um peerless mascot: aura igual à do estandarte, traço beast, INT +2, SAB +1, perito em Warfare Lore, um idioma, PV +20 (+25 no 18º, +30 no 20º) e escalada e natação iguais ao Deslocamento. O Criador não o oferece; anote-o (Battlecry! pg. 35).',
        'instead of a listed specialization, your companion can be a peerless mascot: an aura like your banner\'s, the beast trait, INT +2, WIS +1, expert in Warfare Lore, one language, +20 HP (+25 at 18th, +30 at 20th), and climb and swim Speeds equal to its land Speed. The Builder doesn\'t offer it; note it (Battlecry! pg. 35).'),
}
