// Regras do Thaumaturge que o catálogo não estrutura: Esoteric Lore, os implementos na ficha e os talentos de esoterica
// (Dark Archive Remastered pp. 31–47 e 49; Shield, Battlecry! pg. 73; Censer, Cheliax, The Infernal Inheritance pg. 200).
import { tr } from '../../../i18n'
import type { RuleEntry } from '../rules/types'
import type { BuildState } from '../types'
import type { PrereqPart } from './prereqs'
import type { Rank, RulesIndex, SkillKey } from './types'

type Choices = BuildState['choices']
const upTo = (steps: number[], level: number) => steps.filter((l) => level >= l).length

export const ESOTERIC_LORE = 'lore:esoteric'
/** "Trained… At 3rd level, you become an expert…; at 7th level, a master…; and at 15th level, legendary" (pg. 31). */
export const esotericLoreRank = (level: number) => 1 + upTo([3, 7, 15], level) as Rank

/** As quatro perícias do Thaumaturgic Expertise e Mastery (pg. 31), da dedicação e do Magical Knowledge (pg. 49). */
export const THAUMATURGE_SKILLS: SkillKey[] = ['arcana', 'nature', 'occultism', 'religion']

export const ADEPT_KEY = 'class-choice:feature-implement-adept'
export const PARAGON_KEY = 'class-choice:feature-implement-paragon'
export const INTENSE_IMPLEMENT = 'feat:feat-8387'
export const IMPLEMENT_INITIATE = 'feat:feat-8401'
export const MAGICAL_KNOWLEDGE = 'feat-8402'

const isImplement = (entry: RuleEntry | undefined): entry is RuleEntry => entry?.type === 'implement'
export const isShieldImplement = (entry: RuleEntry | undefined) => isImplement(entry) && entry.name === 'Shield'
/** Amulet's Abeyance, Ring Bell, Implement's Interruption e o Shield Block do Shield. */
const REACTIVE = new Set(['Amulet', 'Bell', 'Weapon', 'Shield'])

/** O implemento da Thaumaturge Dedication, que só dá o benefício de iniciado com o Implement Initiate (pg. 49). */
export function dedicationImplement(choices: Choices, rules: RulesIndex): RuleEntry | undefined {
    for (const [key, c] of Object.entries(choices)) {
        const entry = key.endsWith('/choice:implement') && 'id' in c ? rules.get(c.id) : undefined
        if (isImplement(entry)) return entry
    }
    return undefined
}

/**
 * Qual implemento é adept além do escolhido no 7º: no 11º, "the other implement" (Second Adept, pg. 31), e o terceiro com o
 * Intense Implement (pg. 47). `level` = quando passou a ser.
 */
export function laterAdepts(choices: Choices, classChoices: { type: string; level: number; chosen?: string }[], rules: RulesIndex): { source: string; name: string; level: number }[] {
    const own = classChoices.filter((c) => c.type === 'implement').map((c) => ({ level: c.level, name: rules.get(c.chosen)?.name }))
    const picked = choices[ADEPT_KEY]
    const first = picked && 'value' in picked ? picked.value : undefined
    const other = first ? own.filter((c) => c.level < 15 && c.name && c.name.toLowerCase() !== first) : []
    const third = own.find((c) => c.level === 15)?.name
    const intense = Object.entries(choices).find(([, c]) => 'id' in c && c.id === INTENSE_IMPLEMENT)?.[0]
    return [
        // Com os dois primeiros escolhidos sobra um só; adept fora deles não diz qual é o outro.
        ...(other.length === 1 ? [{ source: 'Second Adept', name: other[0].name!, level: 11 }] : []),
        ...(intense && third ? [{ source: 'Intense Implement', name: third, level: Number(/-(\d+)/.exec(intense)?.[1] ?? 18) }] : []),
    ]
}

/**
 * Limite de itens investidos: 12 com o Incredible Investiture (Player Core pg. 256); com o Thaumaturge's Investiture, 14, 16, 18
 * e 20 com CHA +4, +5, +6 e +7 (pg. 45).
 */
export const investedLimit = (feats: ReadonlySet<string>, cha: number) => (feats.has("thaumaturge's investiture") ? 12 + 2 * Math.min(4, Math.max(0, cha - 3))
    : feats.has('incredible investiture') ? 12 : 10)

/** "choose whether your wand is attuned to cold, electricity, or fire" (Wand, pg. 41). */
export const WAND_DAMAGE = ([['cold', tr('Frio', 'Cold')], ['electricity', tr('Eletricidade', 'Electricity')], ['fire', tr('Fogo', 'Fire')]] as const)
    .map(([value, label]) => ({ value, label, name: `Fling Magic: ${value.charAt(0).toUpperCase()}${value.slice(1)}` }))

/** Pré-requisitos com o texto que a AON usa (pp. 43–46 e 49). `undefined` = não é destes. */
export function thaumaturgePart(text: string, lower: string, ctx: { className?: string; has: ReadonlySet<string>; implements?: string[]; skillRank: (s: SkillKey) => Rank }): PrereqPart | undefined {
    const fail = (): PrereqPart => ({ text, result: 'fail', reason: tr(`precisa de ${text}`, `needs ${text}`) })
    // As duas fraquezas são do Exploit Vulnerability; a dedicação só dá o Glimpse Vulnerability.
    if (/^(exploit vulnerability )?(mortal weakness|personal antithesis)( or personal antithesis)?$/.test(lower) && ctx.className) {
        return ctx.has.has('exploit vulnerability') ? { text, result: 'ok' } : fail()
    }
    if (lower === 'an implement that grants a reaction' && ctx.implements) {
        return ctx.implements.some((name) => REACTIVE.has(name)) ? { text, result: 'ok' } : ctx.implements.length || ctx.className !== 'Thaumaturge' ? fail() : undefined
    }
    if (/^trained in at least one of arcana, nature, occultism, or religion and expert in at least one other$/.test(lower)) {
        const ranks = THAUMATURGE_SKILLS.map(ctx.skillRank)
        return ranks.some((r) => r >= 2) && ranks.filter((r) => r >= 1).length >= 2 ? { text, result: 'ok' } : fail()
    }
    return undefined
}

interface NoteContext {
    level: number
    /** É da classe (e não do arquétipo)? */
    own: boolean
    /** Implementos com o benefício de iniciado, e os que são adept e paragon. */
    initiate: string[]
    adept: string[]
    paragon?: string
    feats: { id?: string; slot: string }[]
    classDC: number
    speed: number
}

/** O que vale só com o implemento na mão ou muda a cada dia: a ficha não soma, e o aviso traz os números do nível. */
export function thaumaturgeNotes({ level, own, initiate, adept, paragon, feats, classDC, speed }: NoteContext): { ref: string; message: string }[] {
    const notes: { ref: string; message: string }[] = []
    const note = (ref: string, message: string) => notes.push({ ref, message })
    if (own) note('class', tr("Implement's Empowerment: com um implemento na mão e a outra só com arma de uma mão, implementos ou esoterica, o Strike com a arma de uma mão causa +2 de dano por dado da arma. Some em jogo (Dark Archive Remastered pg. 31).",
        "Implement's Empowerment: with an implement in hand and only a one-handed weapon, implements or esoterica in the other, Strikes with the one-handed weapon deal +2 damage per weapon damage die. Add it in play (Dark Archive Remastered pg. 31)."))
    const dedication = feats.find((f) => f.id === 'feat-8398')
    if (dedication) note(dedication.slot, tr('Glimpse Vulnerability: uma ação, uma vez por rodada, com o implemento na mão; o alvo ganha fraqueza 2 contra os seus Strikes. Some em jogo (Dark Archive Remastered pg. 49).',
        'Glimpse Vulnerability: one action, once per round, while holding your implement; the target gains weakness 2 against your Strikes. Add it in play (Dark Archive Remastered pg. 49).'))
    if (initiate.includes('Tome')) {
        const ranks = paragon === 'Tome' ? tr('lendário nas duas', 'legendary in both')
            : adept.includes('Tome') ? (level >= 9 ? tr('mestre nas duas', 'master in both') : tr('mestre em uma e perito na outra', 'master in one and expert in the other'))
                : level >= 5 ? tr('perito nas duas', 'expert in both') : level >= 3 ? tr('perito em uma e treinado na outra', 'expert in one and trained in the other') : tr('treinado nas duas', 'trained in both')
        const bonus = paragon === 'Tome' ? 2 : 1
        note('class', tr(`Tome: nos preparativos do dia, escolha duas perícias e fique ${ranks} até o dia seguinte (não vale como pré-requisito); com o tomo na mão, +${bonus} de circunstância para Recall Knowledge (Dark Archive Remastered pg. 40).`,
            `Tome: during daily preparations, choose two skills and become ${ranks} until the next day (it doesn't count for prerequisites); while holding the tome, +${bonus} circumstance to Recall Knowledge (Dark Archive Remastered pg. 40).`))
    }
    if (initiate.includes('Regalia')) {
        const better = adept.includes('Regalia')
        note('class', tr(`Regalia: na mão, +1 de circunstância em Engano, Diplomacia e Intimidação${better ? ' (+2 na perícia em que for mestre)' : ''}; você e os aliados a 15 pés têm +1 de status nas salvaguardas contra ${better ? 'efeitos mentais' : 'medo'}${better ? ` e +${2 + upTo([11, 17], level)} de status no dano` : ''} (Dark Archive Remastered pg. 39).`,
            `Regalia: while held, +1 circumstance to Deception, Diplomacy and Intimidation${better ? ' (+2 in a skill you are a master of)' : ''}; you and allies within 15 feet gain +1 status to saves against ${better ? 'mental effects' : 'fear'}${better ? ` and +${2 + upTo([11, 17], level)} status to damage` : ''} (Dark Archive Remastered pg. 39).`))
    }
    if (initiate.includes('Wand')) {
        const dice = 3 + Math.floor((level - 1) / 2)
        const range = paragon === 'Wand' ? 180 : adept.includes('Wand') ? 120 : 60
        note('class', tr(`Wand: Fling Magic causa ${dice}d4 (${dice}d6 com a carga extra) a até ${range} pés, Reflexos básico contra CD ${classDC} (Dark Archive Remastered pg. 41).`,
            `Wand: Fling Magic deals ${dice}d4 (${dice}d6 when boosted) within ${range} feet, basic Reflex against DC ${classDC} (Dark Archive Remastered pg. 41).`))
    }
    const slotOf = (id: string) => feats.find((f) => f.id === id)?.slot
    const count = (id: string) => feats.filter((f) => f.id === id).length
    // Scroll Esoterica (pg. 44), Elaborate (pg. 46) e Grand (pg. 47): um pergaminho por dia de cada rank.
    const scroll = slotOf('feat-8368')
    if (scroll) {
        const top = slotOf('feat-8385') ? 6 + upTo([20], level) : slotOf('feat-8375') ? 3 + upTo([14, 16], level) : 1 + upTo([8], level)
        note(scroll, tr(`Scroll Esoterica: por dia, um pergaminho temporário de cada rank, do 1 ao ${top}, com magias comuns de qualquer tradição (Dark Archive Remastered pp. 44–47).`,
            `Scroll Esoterica: each day, one temporary scroll of each rank from 1 to ${top}, with common spells of any tradition (Dark Archive Remastered pp. 44–47).`))
    }
    const talisman = slotOf('feat-8361')
    if (talisman) {
        const n = 2 + 2 * Math.min(2, count('feat-8371'))
        note(talisman, tr(`Talisman Esoterica: por dia, ${n} talismãs temporários de nível ${Math.floor(level / 2)} ou menor (Dark Archive Remastered pp. 43 e 45).`,
            `Talisman Esoterica: each day, ${n} temporary talismans of level ${Math.floor(level / 2)} or lower (Dark Archive Remastered pp. 43 and 45).`))
    }
    const ritual = slotOf('feat-8366')
    if (ritual) {
        const n = 2 + upTo([8, 12, 16, 20], level)
        note(ritual, tr(`Thaumaturgic Ritualist: você aprende ${n} rituais incomuns de rank ${Math.floor(level / 2)} ou menor; marque-os na aba Magias (Dark Archive Remastered pg. 44).`,
            `Thaumaturgic Ritualist: you learn ${n} uncommon rituals of rank ${Math.floor(level / 2)} or lower; mark them on the Spells tab (Dark Archive Remastered pg. 44).`))
    }
    const flight = slotOf('feat-8382')
    if (flight) note(flight, tr(`Implement's Flight: com um implemento na mão, voo de ${speed} pés (Dark Archive Remastered pg. 47).`, `Implement's Flight: while holding an implement, fly Speed ${speed} feet (Dark Archive Remastered pg. 47).`))
    return notes
}
