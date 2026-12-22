// Pré-requisitos (MOTOR-DE-REGRAS §11). O texto vem da AON ("trained in Athletics; Power Attack"). Cada parte sai
// `ok | fail | unknown`; `unknown` vira aviso "confira", nunca reprova (regra global 8: avisa, não trava).
import { tr } from '../../../i18n'
import { RESEARCH_FIELDS } from './alchemist'
import { RETYPES_RAGE } from './barbarian'
import { MUSES } from './bard'
import { animalLine, familiarSource, stageOf } from './companionSources'
import { SAVE_LABEL, SKILL_LABEL } from './skills'
import { animistPrereq } from './animist'
import { necromancerPrereq } from './necromancer'
import { oraclePrereq } from './oracle'
import { diacriticPrereq } from './runesmith'
import { preciseStrike } from './swashbuckler'
import { DRAWING_DEED } from './gunslinger'
import { TACTICS_REQUIREMENT } from './commander'
import { thaumaturgePart } from './thaumaturge'
import { isArmamentName } from './witch'
import { SKILL_KEYS, type AttributeKey, type Rank, type SkillKey } from './types'

export type PrereqResult = 'ok' | 'fail' | 'unknown'

export interface PrereqPart {
    text: string
    result: PrereqResult
    /** Motivo legível quando reprova. */
    reason?: string
    code?: 'DEDICATION_LOCK'
}

export interface PrereqContext {
    level: number
    className?: string
    ancestryName?: string
    heritageName?: string
    /** Nomes (minúsculas) de talentos e características que o personagem tem até o nível do slot. */
    has: Set<string>
    /** Nomes conhecidos no catálogo, inclusive quando usados numa alternativa. */
    known?: (name: string) => boolean
    /** Nomes atuais (minúsculas) dos talentos que já tiveram esse nome. */
    renamed?: (name: string) => string[]
    skillRank: (skill: SkillKey) => Rank
    /** Implementos do Thaumaturge com o benefício de iniciado. */
    implements?: string[]
    loreRank: (lore: string) => Rank
    stat: Partial<Record<'perception' | 'fortitude' | 'reflex' | 'will', Rank>>
    attribute: Record<AttributeKey, number>
    deity?: string
    /** Saberes das aparições sintonizadas do Animist (minúsculas). */
    apparitionLores?: string[]
    /** PV por nível da classe. */
    classHp?: number
    /** Instinto escolhido na classe Barbarian (minúsculas). */
    instinct?: string
    /** Fontes de foco e sentidos já concedidos no retrato da aquisição. */
    focusPool?: boolean
    /** Nomes (minúsculas) das magias de foco que o personagem tem. */
    focusSpells?: ReadonlySet<string>
    /** Tem magia de warden (Ranger, Player Core pg. 152). */
    wardenSpells?: boolean
    senses?: string[]
    /** Proficiência em categoria de arma e armadura (simple, martial, advanced, unarmed, light, medium, heavy, unarmored). */
    proficiency?: Partial<Record<string, Rank>>
    /** Conjurador de classe ou arquétipo; `slots`: algum conjura por espaço de magia. Só aprova (inata não entra). */
    casting?: { any: boolean; slots: boolean; classFeature: boolean }
    /** Tradições em que o personagem conjura e nomes (minúsculas) das magias do repertório. */
    traditions?: string[]
    repertoire?: Set<string>
    /** Linhagem do Sorcerer (da classe ou da dedicação): a tradição dela e se é a da classe, que dá a magia de linhagem. */
    bloodline?: { tradition: string | null; own: boolean }
    /** Eidolon da classe ou da dedicação: a tradição dele, se é um fantasma e os traços dos ataques já escolhidos (sem o perfil, não se sabe). */
    eidolon?: { tradition: string | null; phantom: boolean; attackTraits?: ReadonlySet<string> }
    /** Tradição do patrono da Witch (da classe ou da dedicação). */
    patronTradition?: string
    /** O que a divindade escolhida dá; campo ausente = o motor não sabe, e o requisito fica para conferir. */
    cult?: {
        /** Fontes divinas que a divindade permite e a que o personagem tem. */
        fonts?: string[]
        font?: 'heal' | 'harm'
        /** Santificações que a divindade permite e a do personagem. */
        sanctions?: string[]
        sanctification?: 'holy' | 'unholy'
        /** A arma favorecida é simples ou ataque desarmado? */
        simpleWeapon?: boolean
        weaponRank?: Rank
        skill?: SkillKey
    }
    /** Santificação em vigor; `null`: nenhuma. Ausente: não se sabe (sem divindade, ou divindade da mesa). */
    sanctification?: 'holy' | 'unholy' | null
    /** Causa do Champion (nome atual e os legados, minúsculas), da classe ou da dedicação. Ausente: sem causa escolhida. */
    cause?: string[]
    /** Ainda falta escolher uma magia de foco: não ter a pedida não reprova. */
    focusOpen?: boolean
    /** Quantas posturas o personagem conhece (talentos e magias de foco com o traço Stance). */
    stances?: number
    /** Elementos cinéticos do Kineticist (da classe ou da dedicação) e se há postura de impulso que mexa na aura. */
    kinetic?: { elements: string[]; stance: boolean }
    /** Quantas táticas o personagem prepara por dia (`preparedTactics`). */
    tactics?: number
    /** Traços (minúsculas) dos talentos que o personagem tem. */
    featTraits?: Set<string>
}

/** Perícia de cada tradição (Player Core pg. 299, "Magical Traditions"). */
const TRADITION_SKILL: Record<string, string> = { arcane: 'arcana', primal: 'nature', occult: 'occultism', divine: 'religion' }

/** Tipos de subclasse que o texto do pré-requisito põe depois do nome ("Giant instinct", "storm order"). */
const SUBCLASS_WORDS = /^(.+?) (instinct|order|muse|mystery|patron|racket|bloodline|doctrine|style|way|methodology|school|cause|innovation|implement|research field|hunter['’]s edge|edge|conscious mind|subconscious mind|ikon|lesson|practice|hybrid study)$/

const WAY = /^way of the \w+$/
const SUBCONSCIOUS = ['emotional acceptance', 'gathered lore', 'precise discipline', 'wandering reverie']

/** Característica que o Remaster renomeou e o talento legado cita pelo nome antigo (Impassable Wall Stance, Character Guide pg. 90). */
const RENAMED: Record<string, string> = { 'attack of opportunity': 'reactive strike',
    // A tabela do Rogue diz "Debilitating Strikes" (Player Core pg. 164) e os talentos, "Debilitating Strike" (pg. 175).
    'debilitating strike': 'debilitating strikes' }

/** Os rackets do Rogue (Player Core pp. 166–167; War of Immortals pg. 58; Advanced Player's Guide pg. 134): lista fechada, um só por personagem. */
const RACKETS = ['avenger', 'eldritch trickster', 'mastermind', 'ruffian', 'scoundrel', 'thief']

/**
 * "leaf order" dos pré-requisitos: a ordem do druida e as de que ela é variante. "If you have the cultivation order, you
 * count as a member of the leaf order" (Severed at the Root pg. 72, também a Spore); a Untamed é a Wild do legado.
 */
const ORDER_ALSO: Record<string, string[]> = { cultivation: ['leaf'], spore: ['leaf'], untamed: ['wild'], wild: ['untamed'] }
export const orderNames = (name: string): string[] => [name.toLowerCase(), ...(ORDER_ALSO[name.toLowerCase()] ?? [])].map((n) => `${n} order`)
const METHODOLOGY = /^(alchemical sciences|empiricism|esoterica|forensic medicine|interrogation)( methodology)?$/
const DRUID_ORDER = /^(animal|cultivation|flame|leaf|spore|stone|storm|untamed|wave|wild) order$/

/** Estudos híbridos do Magus (Impossible Magic pp. 13–14, Tian Xia Character Guide pg. 112, Rival Academies pg. 82): lista fechada. */
const HYBRID_STUDY = /^(aloof firmament|inexorable iron|laughing shadow|resurgent maelstrom|sparkling targe|starlit span|twisting tree|twofold tine|unfurling brocade|volatile spark)( hybrid study)?$/

/** Inovações do Inventor (Guns & Gears Remastered pp. 16–17; Battlecry! pg. 64): uma só por personagem. */
const INNOVATIONS = ['armor', 'construct', 'weapon', 'light mortar']

/** "armor innovation", "armor, construct, or weapon innovation", "construct companion" e "initial modification" (Guns & Gears Remastered pp. 24–32). */
function inventorPart(text: string, lower: string, ctx: PrereqContext): PrereqPart | null {
    const ok = { text, result: 'ok' as const }
    const fail: PrereqPart = { text, result: 'fail', reason: tr(`precisa de: ${text}`, `needs: ${text}`) }
    const own = ctx.className === 'Inventor'
    if (/\binnovation$/.test(lower)) {
        const wanted = lower.replace(/ innovation\b/g, '').split(/,\s*(?:or\s+)?|\s+or\s+/)
        if (!wanted.every((n) => INNOVATIONS.includes(n))) return null
        if (!own && !ctx.has.has('inventor dedication')) return ctx.className ? fail : null
        const mine = INNOVATIONS.filter((n) => ctx.has.has(n))
        // Sem inovação escolhida ainda, fica para conferir.
        return !mine.length ? null : mine.some((n) => wanted.includes(n)) ? ok : fail
    }
    if (lower === 'construct companion') {
        if (ctx.has.has('prototype companion') || ((own || ctx.has.has('inventor dedication')) && ctx.has.has('construct'))) return ok
        return own && INNOVATIONS.some((n) => ctx.has.has(n)) ? fail : null
    }
    // Toda inovação da classe já traz uma modificação inicial.
    if (lower === 'initial modification' && own) return ok
    return null
}

/** Requisitos dos talentos de Kineticist (Rage of Elements pp. 20–23); sem elemento escolhido, fica para conferir. */
function kineticistPart(text: string, lower: string, ctx: PrereqContext): PrereqPart | null {
    const own = ctx.className === 'Kineticist'
    if (lower === 'base kinesis') return own ? { text, result: 'ok' } : null
    if (!ctx.kinetic || (!own && !ctx.has.has('kineticist dedication'))) return null
    const count = ctx.kinetic.elements.length
    const met = lower === 'exactly one kinetic element' ? (count ? count === 1 : undefined)
        : lower === 'two or more kinetic elements' ? (count ? count > 1 : undefined)
        : /^one or more stance impulses that affect your kinetic aura$/.test(lower) ? ctx.kinetic.stance : undefined
    if (met === undefined) return null
    return met ? { text, result: 'ok' } : { text, result: 'fail', reason: tr(`precisa de: ${text}`, `needs: ${text}`) }
}

const RANKS: Record<string, Rank> = { trained: 1, expert: 2, master: 3, legendary: 4 }
const RANK_PT: Record<string, string> = {
    trained: tr('treinado', 'trained'), expert: tr('perito', 'expert'), master: tr('mestre', 'master'), legendary: tr('lendário', 'legendary'),
}
/** "medicine" → "Medicina"; "circus lore" → "Lore (Circus)"; o que não é perícia fica como a AON escreve. */
function targetLabel(raw: string): string {
    const t = raw.trim()
    if ((SKILL_KEYS as string[]).includes(t)) return SKILL_LABEL[t as SkillKey]
    const save = /^(perception|fortitude|reflex|will)( saves?)?$/.exec(t)
    if (save) return SAVE_LABEL[save[1]] + (save[2] ? tr(' (salvamento)', ' save') : '')
    const lore = / lore$/.exec(t) && !/\ba lore\b|\bany\b/.test(t) ? t.replace(/ lore$/, '') : null
    return lore ? tr(`Lore (${lore.replace(/\b\w/g, (c) => c.toUpperCase())})`, `${lore.replace(/\b\w/g, (c) => c.toUpperCase())} Lore`) : t
}
const ATTR: Record<string, AttributeKey> = {
    strength: 'str', dexterity: 'dex', constitution: 'con', intelligence: 'int', wisdom: 'wis', charisma: 'cha',
}

/** Categoria de arma ou armadura no texto do pré-requisito → chave de proficiência ("martial weapons" → martial). */
function proficiencyKey(target: string): string | undefined {
    const m = /^(simple|martial|advanced) weapons?$|^(light|medium|heavy) armor$/.exec(target)
    if (m) return m[1] ?? m[2]
    // "expert in unarmed strikes" é o texto do Cobra Envenom (Player Core 2).
    if (/^unarmed (attacks?|strikes?)$/.test(target)) return 'unarmed'
    if (/^unarmored defense$/.test(target)) return 'unarmored'
    return undefined
}

/** Junta requisitos que valem todos: reprova se algum reprova; "confira" se algum não foi entendido. */
function combine(text: string, parts: PrereqPart[]): PrereqPart {
    const failed = parts.find((p) => p.result === 'fail')
    if (failed) return { text, result: 'fail', reason: failed.reason ?? failed.text }
    return { text, result: parts.every((p) => p.result === 'ok') ? 'ok' : 'unknown' }
}

/** Divide "A; B" e "A, B" (mas não "A or B", que é alternativa). */
function splitParts(text: string): string[] {
    // ";" separa sempre; a vírgula separa requisitos ("trained in Athletics, expert in Crafting"), salvo numa série que
    // termina em "or" ("Master in Occultism, Master in Nature, or Master in Religion"), que é uma alternativa só.
    return text.split(';').flatMap((group) => {
        const items = group.split(/,(?![^()]*\))/).map((p) => p.trim()).filter(Boolean)
        return items.length > 1 && /^or\b/i.test(items[items.length - 1]) ? [items.join(', ')] : items
    })
}

/**
 * Requisitos que dependem da divindade (Player Core pg. 108–109): fonte divina, santificação e arma favorecida.
 * `undefined` = não é um deles. Sem o dado, fica para conferir.
 */
function evalCult(text: string, lower: string, ctx: PrereqContext): PrereqPart | undefined {
    const cult = ctx.cult ?? {}
    const decide = (met: boolean | undefined): PrereqPart => (met === undefined ? { text, result: 'unknown' }
        : met ? { text, result: 'ok' } : { text, result: 'fail', reason: tr(`precisa de: ${text}`, `needs: ${text}`) })
    const font = /^(harmful|healing) font$/.exec(lower)
    if (font) return decide(cult.font && cult.font === (font[1] === 'healing' ? 'heal' : 'harm'))
    if (/^deity that allows clerics to have both fonts$/.test(lower)) return decide(cult.fonts && cult.fonts.length > 1)
    if (/^you follow a deity with [“"]holy[”"] or [“"]unholy[”"] sanctification$/.test(lower)) return decide(cult.sanctions && cult.sanctions.length > 0)
    if (/^you (are not|aren['’]t) sanctified with the holy or unholy trait$/.test(lower)) return decide(!cult.sanctification)
    const not = /^you (?:are not|aren['’]t|do not have the|don['’]t have the) (holy|unholy)(?: trait)?$/.exec(lower)
    if (not) return decide(cult.sanctification !== not[1])
    const trait = /^(?:\[champion\] |you are )?(holy|unholy)(?: trait)?$/.exec(lower)
    // Ainda sem santificação escolhida: só reprova quando a divindade não a permite.
    if (trait) return decide(cult.sanctification ? cult.sanctification === trait[1] : cult.sanctions && !cult.sanctions.includes(trait[1]) ? false : undefined)
    if (/^deity with a simple or unarmed attack favored weapon$/.test(lower)) return decide(cult.simpleWeapon)
    if (/^trained with your deity['’]s favored weapon$/.test(lower)) return decide(cult.weaponRank === undefined ? undefined : cult.weaponRank >= 1)
    // "can't be an aberration, undead, or unholy": o "or" nega todos, não é alternativa.
    if (/^can['’]t be .*\bor\b/.test(lower)) return decide(undefined)
    return undefined
}

const DEVOTION_SPELLS = ['lay on hands', 'shields of the spirit', 'touch of the void']

/** Santificação: "holy", "holy or unholy trait", "you aren't unholy", "You do not have the holy trait". */
function sanctificationPart(text: string, lower: string, ctx: PrereqContext): PrereqPart | null {
    const m = /^(you aren['’]t |you are |you do not have the |you are not sanctified with the )?(holy|unholy|holy or unholy)( trait)?$/.exec(lower)
    if (!m) return null
    if (ctx.sanctification === undefined) return null
    const has = ctx.sanctification !== null && m[2].split(' or ').includes(ctx.sanctification)
    if (/\b(?:aren['’]t|not)\b/.test(m[1] ?? '')) return has ? { text, result: 'fail', reason: tr(`não vale para quem é ${ctx.sanctification}`, `not available if you're ${ctx.sanctification}`) } : { text, result: 'ok' }
    const want = m[2].replace(' or ', tr(' ou ', ' or '))
    return has ? { text, result: 'ok' } : { text, result: 'fail', reason: tr(`precisa ser ${want} (santificação da divindade)`, `needs to be ${want} (your deity's sanctification)`) }
}

/**
 * Causa, aura, reação, bênção e magia de devoção do Champion (Player Core 2 pp. 86–93). A classe tem aura e reação desde a
 * causa; a dedicação dá só a aura (pg. 177), e a reação vem do talento Champion's Reaction.
 */
function championPart(text: string, lower: string, ctx: PrereqContext): PrereqPart | null {
    const own = ctx.className === 'Champion'
    const ok = { text, result: 'ok' as const }
    const plain = lower.replace(/’/g, "'")
    if (plain === "champion's aura") return own || ctx.has.has('champion dedication') ? ok : null
    const fail = (reason: string): PrereqPart => ({ text, result: 'fail', reason })
    const mine = ctx.cause?.[0]
    if (/^champion's reaction\b/.test(plain)) {
        if (!own && !ctx.has.has("champion's reaction")) return null
        const listed = /\(including the (.+?) causes\)/.exec(plain)?.[1].split(/,\s*(?:and\s+)?|\s+and\s+/)
        if (!listed) return ok
        if (!mine) return null
        return listed.includes(mine) ? ok : fail(tr(`a reação da causa ${mine} não serve (${listed.join(', ')})`, `the ${mine} cause's reaction doesn't qualify (${listed.join(', ')})`))
    }
    const cause = /^(.+) cause$/.exec(plain)?.[1]
    if (cause && mine) return ctx.cause!.includes(cause) ? ok : fail(tr(`precisa da causa ${cause}`, `needs the ${cause} cause`))
    // A reação da causa Justice (Instrument of Zeal, pg. 99).
    if (plain === 'retributive strike' && mine) return mine === 'justice' && (own || ctx.has.has("champion's reaction")) ? ok : fail(tr('precisa da causa justice', 'needs the justice cause'))
    // Nome legado das bênçãos ("divine ally (shield)") e da montaria: só aprova.
    const ally = /^divine ally \((blade|shield|steed)\)$/.exec(plain)?.[1]
    if (ally) return ctx.has.has({ blade: 'blessed armament', shield: 'blessed shield', steed: 'faithful steed' }[ally]!) ? ok : null
    if (/^blessed (armament|shield|swiftness)$/.test(plain) && !ctx.has.has(plain) && [...ctx.has].some((n) => /^blessed (armament|shield|swiftness)$/.test(n))) {
        return fail(tr(`precisa da bênção ${text}`, `needs the ${text} blessing`))
    }
    const spell = /^(?:devotion spell )?\(?_([^_]+)_\)?$/.exec(plain)?.[1]
    if (spell && ctx.focusSpells) {
        if (ctx.focusSpells.has(spell)) return ok
        if (DEVOTION_SPELLS.includes(spell) && !ctx.focusOpen) return fail(tr(`precisa da magia de devoção ${spell}`, `needs the ${spell} devotion spell`))
    }
    if (/^any feat with the oath\s+trait$/.test(plain) && ctx.featTraits) return ctx.featTraits.has('oath') ? ok : fail(tr('precisa de um talento com o traço Oath', 'needs a feat with the oath trait'))
    return null
}

/** Requisitos do Animist (War of Immortals pp. 25–26): Saber da aparição, prática e postura. `undefined` = não é um deles. */
function animistPart(text: string, lower: string, ctx: PrereqContext): PrereqPart | undefined {
    const need = animistPrereq(lower, ctx.apparitionLores, ctx.has)
    return need && { text, result: need.ok === null ? 'unknown' : need.ok ? 'ok' : 'fail', ...(need.ok === false ? { reason: need.reason } : {}) }
}

function evalOne(raw: string, ctx: PrereqContext): PrereqPart {
    const text = raw.trim()
    // "[Druid] animal order" (Animal Companion, Player Core pg. 127): só vale para quem o pega por aquela classe.
    const only = /^\[([A-Za-z]+)\]\s+(.+)$/.exec(text)
    if (only) {
        const inner = evalOne(only[2], ctx)
        const mine = ctx.className?.toLowerCase() === only[1].toLowerCase() || ctx.has.has(`${only[1].toLowerCase()} dedication`)
        return mine ? { ...inner, text } : { text, result: 'ok' }
    }
    const lower = text.toLowerCase().replace(/\.$/, '')
    const special = sanctificationPart(text, lower, ctx) ?? evalCult(text, lower, ctx) ?? championPart(text, lower, ctx) ?? inventorPart(text, lower, ctx) ?? kineticistPart(text, lower, ctx) ?? thaumaturgePart(text, lower, ctx) ?? animistPart(text, lower, ctx)
    if (special) return special
    // Summoner (Impossible Magic pp. 81 e 83): Phase Out e Weighty Impact olham o eidolon. Antes das alternativas: o "or" é dos traços.
    if (ctx.eidolon && lower === 'your eidolon is a phantom') return ctx.eidolon.phantom ? { text, result: 'ok' } : { text, result: 'fail', reason: tr('o eidolon não é um fantasma', 'the eidolon is not a phantom') }
    if (ctx.eidolon?.attackTraits && lower === 'your eidolon has an unarmed attack with the shove or trip trait') {
        return ['shove', 'trip'].some((t) => ctx.eidolon!.attackTraits!.has(t)) ? { text, result: 'ok' } : { text, result: 'fail', reason: tr('nenhum ataque do eidolon tem Shove ou Trip', 'no eidolon attack has shove or trip') }
    }
    // Antes das alternativas: o "or" de "one or more" não separa opções.
    const diacritic = diacriticPrereq(lower, ctx.has)
    if (diacritic !== undefined) return diacritic ? { text, result: 'ok' } : { text, result: 'fail', reason: tr('precisa de uma runa diacrítica no repertório', 'needs a diacritic rune in your repertoire') }
    if (lower === TACTICS_REQUIREMENT.toLowerCase() && ctx.tactics !== undefined) return ctx.tactics >= 3 ? { text, result: 'ok' }
        : { text, result: 'fail', reason: tr(`você prepara ${ctx.tactics} tática(s) por dia e o talento pede três (Battlecry! pg. 30)`, `you prepare ${ctx.tactics} tactic(s) a day and the feat asks for three (Battlecry! pg. 30)`) }
    // Fonte divina do clérigo: qualquer uma das duas basta (Divine Font, Player Core pg. 108).
    if (/^(harmful font or healing font|healing font or harmful font)$/.test(lower) && ctx.has.has('divine font')) return { text, result: 'ok' }
    // Spirit e Stitched Familiar (Player Core pg. 188): a tradição do patrono.
    const patron = /^(arcane|divine|occult|primal) or (arcane|divine|occult|primal) patron$/.exec(lower)
    if (patron && ctx.patronTradition) return patron.slice(1).includes(ctx.patronTradition) ? { text, result: 'ok' } : { text, result: 'fail', reason: tr(`precisa de ${text}`, `needs ${text}`) }
    // Alternativas: basta uma.
    // O "or" que sobra no começo ("Musetouched, or or another lineage feat", erro de digitação da AON em Celestial Magic)
    // sai; sem duas alternativas, segue como requisito único, senão a mesma frase voltaria para cá sem fim.
    const alts = /\bor\b/.test(lower) && !/^(trained|expert|master|legendary) in \w+ or \w+$/.test(lower)
        ? lower.split(/\s*,\s*(?:or\b\s*)?|\s+\bor\b\s*/).map((a) => a.trim().replace(/^or\s+/, '')).filter(Boolean) : []
    if (alts.length > 1) {
        // "master in Nature, Occultism, or Religion": a opção sem rank herda o da anterior.
        let prefix = ''
        const results = alts.map((a) => {
            const m = /^((?:trained|expert|master|legendary) in )/.exec(a)
            if (m) prefix = m[1]
            return evalOne(!m && prefix && !/\bin\b/.test(a) ? prefix + a : a, ctx).result
        })
        const result: PrereqResult = results.includes('ok') ? 'ok' : results.every((r) => r === 'fail') ? 'fail' : 'unknown'
        return { text, result, ...(result === 'fail' ? { reason: tr(`nenhuma das opções: ${text}`, `none of: ${text}`) } : {}) }
    }
    // Dois requisitos de rank ligados por "and": "expert in unarmored defense and trained in unarmed attack".
    const both = lower.split(/\s+and\s+(?=(?:trained|expert|master|legendary) in )/)
    if (both.length > 1) return combine(text, both.map((b) => evalOne(b, ctx)))
    // Rank: "trained in Athletics", "expert in Perception", "master in Arcana or Occultism", "trained in Circus Lore".
    const rank = /^(trained|expert|master|legendary) in (?:the )?(.+)$/.exec(lower)
    // Mesmo rank em duas categorias: "trained in light armor and simple weapons" (Duelist Dedication).
    if (rank && / and /.test(rank[2]) && !/ or /.test(rank[2])) return combine(text, rank[2].split(/\s+and\s+/).map((t) => evalOne(`${rank[1]} in ${t}`, ctx)))
    if (rank) {
        const need = RANKS[rank[1]]
        const targets = rank[2].split(/\s+or\s+/)
        let anyKnown = false
        for (const target of targets) {
            const t = target.trim()
            let have: Rank | null = null
            if ((SKILL_KEYS as string[]).includes(t)) have = ctx.skillRank(t as SkillKey)
            else if (t === 'perception') have = ctx.stat.perception ?? 0
            else if (/^(fortitude|reflex|will)( saves?)?$/.test(t)) have = ctx.stat[t.split(' ')[0] as 'fortitude'] ?? 0
            else if (/ lore$/.test(t) && !/\ba lore\b|\bany\b/.test(t)) have = ctx.loreRank(t.replace(/ lore$/, ''))
            else if (/^your deity['’]s favored weapon$/.test(t)) have = ctx.cult?.weaponRank ?? null
            else if (/^your deity['’]s divine skill$/.test(t)) have = ctx.cult?.skill ? ctx.skillRank(ctx.cult.skill) : null
            else if (t === 'at least one saving throw') have = Math.max(ctx.stat.fortitude ?? 0, ctx.stat.reflex ?? 0, ctx.stat.will ?? 0) as Rank
            else if (t === 'at least one skill') have = Math.max(...SKILL_KEYS.map((s) => ctx.skillRank(s))) as Rank
            // "expert in any kind of weapon or unarmed attack" (Advanced Firearm Familiarity, Guns & Gears Remastered pg. 127).
            else if (ctx.proficiency && t === 'any kind of weapon') have = Math.max(...['simple', 'martial', 'advanced'].map((k) => ctx.proficiency![k] ?? 0)) as Rank
            else if (ctx.proficiency && proficiencyKey(t)) have = ctx.proficiency[proficiencyKey(t)!] ?? 0
            if (have === null) continue
            anyKnown = true
            if (have >= need) return { text, result: 'ok' }
        }
        if (!anyKnown) return { text, result: 'unknown' }
        const named = targets.map(targetLabel).join(tr(' ou ', ' or '))
        return { text, result: 'fail', reason: tr(`precisa ser ${RANK_PT[rank[1]]} em ${named}`, `needs ${RANK_PT[rank[1]]} in ${named}`) }
    }
    // Atributo: "Strength +2", "Intelligence +3"; o legado dá o valor ("Charisma 14" = +2: modificador = (valor - 10) / 2, arredondado para baixo).
    const attr = /^(strength|dexterity|constitution|intelligence|wisdom|charisma) (?:\+?(\d)|(\d{2}))$/.exec(lower)
    if (attr) {
        const have = ctx.attribute[ATTR[attr[1]]]
        const need = attr[2] !== undefined ? Number(attr[2]) : Math.floor((Number(attr[3]) - 10) / 2)
        return have >= need ? { text, result: 'ok' } : { text, result: 'fail', reason: tr(`${text} (tem ${have >= 0 ? '+' : ''}${have})`, `${text} (has ${have >= 0 ? '+' : ''}${have})`) }
    }
    // Conjuração: só aprova, porque magia inata e outras fontes podem valer conforme o texto do talento.
    if (/^(the )?ability to cast spells$/.test(lower) && ctx.casting?.any) return { text, result: 'ok' }
    // Spell Crash (Impossible Magic pg. 21): são condições de uso, que a AON põe no pré-requisito.
    if (lower === 'your spellstrike is charged' && ctx.has.has('spellstrike')) return { text, result: 'ok' }
    if (/^(and )?you have at least one spell prepared in a spell slot\.?$/.test(lower) && ctx.casting?.slots) return { text, result: 'ok' }
    if (/^(the )?ability to cast spells from spell slots$/.test(lower) && ctx.casting?.slots) return { text, result: 'ok' }
    if (/^you have a spellcasting class feature$/.test(lower) && ctx.casting?.classFeature) return { text, result: 'ok' }
    if (/^(the )?ability to cast focus spells$/.test(lower) && ctx.focusPool) return { text, result: 'ok' }
    // Sorcerer (Player Core 2 pp. 153–156): magia de linhagem, tradição da linhagem e magia no repertório.
    if (lower === 'bloodline spell' && ctx.bloodline?.own) return { text, result: 'ok' }
    const grants = /^bloodline that grants (arcane|divine|occult|primal) spells$/.exec(lower)
    if (grants && ctx.bloodline?.tradition) return ctx.bloodline.tradition === grants[1] ? { text, result: 'ok' } : { text, result: 'fail', reason: tr(`precisa de ${text}`, `needs ${text}`) }
    const tradition = /^(arcane|divine|occult|primal) spells$/.exec(lower)
    if (tradition && ctx.traditions?.includes(tradition[1])) return { text, result: 'ok' }
    const known = /^_(.+)_ in your spell repertoire$/.exec(lower)
    if (known && ctx.repertoire?.has(known[1])) return { text, result: 'ok' }
    // Mistério e magia de revelação do Oracle (Player Core 2 pp. 140–143).
    const oracle = oraclePrereq(lower, ctx.className, ctx.has)
    if (oracle !== undefined) return oracle === null ? { text, result: 'unknown' } : oracle ? { text, result: 'ok' } : { text, result: 'fail', reason: tr(`precisa de ${text}`, `needs ${text}`) }
    // Método, fascinação e Mastery of Life and Death do Necromancer (Impossible Magic pp. 32–41).
    const necromancer = necromancerPrereq(lower, ctx.className, ctx.has)
    if (necromancer !== undefined) return necromancer === null ? { text, result: 'unknown' } : necromancer ? { text, result: 'ok' } : { text, result: 'fail', reason: tr(`precisa de ${text}`, `needs ${text}`) }
    // Herança/ancestralidade: "elf", "dwarf heritage", "Cavern Elf heritage".
    const heritage = /^(.+?) (heritage|ancestry)$/.exec(lower)
    if (heritage) {
        const name = heritage[1]
        const mine = [ctx.heritageName, ctx.ancestryName].filter(Boolean).map((n) => n!.toLowerCase())
        return mine.includes(name) ? { text, result: 'ok' } : { text, result: 'fail', reason: tr(`precisa de ${text}`, `needs ${text}`) }
    }
    if (ctx.ancestryName && lower === ctx.ancestryName.toLowerCase()) return { text, result: 'ok' }
    // Divindade.
    if (/^(you )?(follow|worship) a deity$|^worshiper of a specific deity$/.test(lower)) return ctx.deity ? { text, result: 'ok' } : { text, result: 'fail', reason: tr('precisa de uma divindade', 'needs a deity') }
    // Talento ou característica possuída, pelo nome (inclui dedicação: "Wizard Dedication").
    if (ctx.has.has(lower) || (RENAMED[lower] && ctx.has.has(RENAMED[lower]))) return { text, result: 'ok' }
    // "Living Hair" (Pathfinder #166 pg. 74): o ataque escolhido no Witch's Armaments, não o talento inteiro.
    if (isArmamentName(lower)) return { text, result: 'fail', reason: tr(`precisa de ${text} (Witch's Armaments)`, `needs ${text} (Witch's Armaments)`) }
    // Talento que o Remaster renomeou: "Green Empathy" (Green Tongue, Core Rulebook pg. 138) é a Plant Empathy.
    if (ctx.renamed?.(lower).some((name) => ctx.has.has(name))) return { text, result: 'ok' }
    // "This counts as the wizard archetype" (Spellshot Dedication, Guns & Gears Remastered pg. 140).
    if (lower === 'wizard dedication' && ctx.has.has('spellshot dedication')) return { text, result: 'ok' }
    // Caminho: um só, do Gunslinger ou da dedicação (Guns & Gears Remastered pp. 105 e 127). Sem escolha ainda, fica para conferir.
    const slinger = ctx.className === 'Gunslinger' || ctx.has.has('gunslinger dedication')
    if (WAY.test(lower) && ctx.className && (!slinger || [...ctx.has].some((n) => WAY.test(n)))) return { text, result: 'fail', reason: tr(`precisa de ${text}`, `needs ${text}`) }
    if (lower === DRAWING_DEED && ctx.className) return ctx.className === 'Gunslinger' || ctx.has.has("slinger's readiness")
        ? { text, result: 'ok' } : { text, result: 'fail', reason: tr("precisa da primeira façanha de um caminho (Slinger's Readiness)", "needs a way's initial deed (Slinger's Readiness)") }
    // Subclasse pelo nome da opção: "Giant instinct" = a opção Giant escolhida. Só aprova; não achar fica para conferir.
    // A ordem do druida é uma lista fechada: quem tem outra reprova; sem ordem nenhuma ainda, fica para conferir.
    if (DRUID_ORDER.test(lower) && [...ctx.has].some((n) => DRUID_ORDER.test(n))) return { text, result: 'fail', reason: tr(`precisa de ${text}`, `needs ${text}`) }
    const sub = SUBCLASS_WORDS.exec(lower)
    // Estudo híbrido: um só, e só do Magus (o arquétipo não dá estudo, Impossible Magic pg. 88). Sem escolha ainda, fica para conferir.
    if (sub?.[2] === 'hybrid study' && HYBRID_STUDY.test(lower) && !ctx.has.has(sub[1])
        && ((ctx.className && ctx.className !== 'Magus') || [...ctx.has].some((n) => HYBRID_STUDY.test(n)))) return { text, result: 'fail', reason: tr(`precisa de ${text}`, `needs ${text}`) }
    // "animal instinct" não é a ordem Animal do druida, que tem o mesmo nome.
    if (sub && ctx.has.has(sub[1]) && !(sub[2] === 'instinct' && ctx.has.has(`${sub[1]} order`))) return { text, result: 'ok' }
    // A metodologia do Investigator é uma só (Player Core 2 pg. 102): quem tem outra reprova; sem nenhuma, fica para conferir.
    // A lista "empiricism or interrogation methodology" (Lie Detector, pg. 107) chega partida, sem a palavra na primeira.
    if (METHODOLOGY.test(lower) && [...ctx.has].some((n) => METHODOLOGY.test(n))) return { text, result: 'fail', reason: tr(`precisa de ${text}`, `needs ${text}`) }
    // Outro racket já escolhido, ou outra classe (a Rogue Dedication não dá racket, Player Core pg. 221): reprova.
    if (sub?.[2] === 'racket' && RACKETS.includes(sub[1]) && ctx.className && (ctx.className !== 'Rogue' || RACKETS.some((r) => ctx.has.has(r)))) return { text, result: 'fail', reason: tr(`precisa de ${text}`, `needs ${text}`) }
    // "sneak attack 2d6" (Analyze Weakness, Player Core pg. 172): os dados do Rogue; o Sneak Attacker fica num só (pg. 221).
    const sneak = /^sneak attack (\d)d6$/.exec(lower)
    if (sneak && ctx.className) return ctx.className === 'Rogue' && 1 + [5, 11, 17].filter((l) => ctx.level >= l).length >= Number(sneak[1])
        ? { text, result: 'ok' } : { text, result: 'fail', reason: tr(`precisa de ${text}`, `needs ${text}`) }
    // "precise strike" (Flying Blade), "precise strike 6d6" (Lethal Finisher) e "vivacious speed" (Player Core 2 pp. 158, 163 e
    // 169): do Swashbuckler; o Finishing Precision do arquétipo dá o precise strike, parado em 1d6 (pg. 182).
    const precise = /^precise strike(?: (\d)d6)?$/.exec(lower)
    if ((precise || lower === 'vivacious speed') && ctx.className) return precise && (preciseStrike(ctx.has, ctx.level) ?? 0) >= Number(precise[1] ?? 1)
        ? { text, result: 'ok' } : { text, result: 'fail', reason: tr(`precisa de ${text}`, `needs ${text}`) }
    // Musa: a do Bard, a da Bard Dedication e as do Multifarious Muse (Player Core pp. 98, 101 e 216). Sem nenhuma ainda, fica para conferir.
    if (sub?.[2] === 'muse' && MUSES.includes(sub[1]) && ctx.className
        && ((ctx.className !== 'Bard' && !ctx.has.has('bard dedication')) || MUSES.some((m) => ctx.has.has(m)))) return { text, result: 'fail', reason: tr(`precisa de ${text}`, `needs ${text}`) }
    // Instinto é só do Barbarian: sem a classe nem a dedicação, reprova.
    if (sub?.[2] === 'instinct' && ctx.className && ctx.className !== 'Barbarian' && !ctx.has.has('barbarian dedication')) return { text, result: 'fail', reason: tr(`precisa de ${text}`, `needs ${text}`) }
    // Campo de pesquisa: um só, e o arquétipo não dá nenhum (Player Core 2 pp. 61 e 175). Sem escolha ainda, fica para conferir.
    if (sub?.[2] === 'research field' && RESEARCH_FIELDS.includes(sub[1]) && ctx.className && (ctx.className !== 'Alchemist' || RESEARCH_FIELDS.some((f) => ctx.has.has(f)))) return { text, result: 'fail', reason: tr(`precisa de ${text}`, `needs ${text}`) }
    // "advanced alchemy" (Efficient Alchemy, pg. 64) é parte da característica Alchemy; o arquétipo a dá no talento de mesmo nome.
    if (lower === 'advanced alchemy' && ctx.className === 'Alchemist') return { text, result: 'ok' }
    // Perpetual Infusions era do Alchemist da Core Rulebook (pg. 66), que o Remaster não tem.
    if (lower === 'perpetual infusions' && ctx.className) return { text, result: 'fail', reason: tr('é característica do Alchemist legado', 'is a feature of the legacy Alchemist') }
    // Mente subconsciente é escolha única do Psychic, e a dedicação não dá nenhuma (Dark Archive Remastered pp. 9 e 48).
    if (sub?.[2] === 'subconscious mind' && ctx.className && (ctx.className !== 'Psychic' || SUBCONSCIOUS.some((n) => ctx.has.has(n)))) return { text, result: 'fail', reason: tr(`precisa de ${text}`, `needs ${text}`) }
    // Só há um instinto (Player Core 2 pg. 74): com outro já escolhido na classe, o talento é de outro.
    if (sub?.[2] === 'instinct' && ctx.instinct && ctx.instinct !== sub[1]) return { text, result: 'fail', reason: tr(`precisa de ${text}`, `needs ${text}`) }
    // Scouring Rage (Player Core 2 pg. 80): o instinto que troca o tipo do dano da Fúria.
    if (/^an instinct that allows you to change your additional damage\b/.test(lower) && ctx.instinct) {
        return RETYPES_RAGE.has(ctx.instinct) ? { text, result: 'ok' } : { text, result: 'fail', reason: tr('precisa de um instinto que troque o tipo do dano da Fúria', 'needs an instinct that changes the Rage damage type') }
    }
    // Magia de foco que já se tem: "_tempest surge_ order spell" (Storm Retribution, Player Core pg. 131).
    const focusSpell = /^_?([^_]+?)_? (?:order|focus|warden) spell$/.exec(lower)
    if (focusSpell && ctx.focusSpells?.has(focusSpell[1])) return { text, result: 'ok' }
    // "a familiar" (Enhanced Familiar, Player Core pg. 129): qualquer talento ou característica que dá um.
    if (lower === 'a familiar' && [...ctx.has].some((n) => familiarSource(n))) return { text, result: 'ok' }
    // "an animal companion" (Companion's Cry, Player Core pg. 159): qualquer talento que dá um. Sem origem, o mestre pode ter dado.
    if (/^an? animal companion$/.test(lower) && [...ctx.has].some((n) => animalLine(n, ctx.className))) return { text, result: 'ok' }
    // Chorus Companion (Howl of the Wild pg. 65) e Beast Lord Dedication (War of Immortals pg. 118).
    if (/^(?:a )?mature animal companion$/.test(lower) && [...ctx.has].some((n) => stageOf(n) === 'mature' || animalLine(n, ctx.className)?.starts?.includes('mature'))) return { text, result: 'ok' }
    // "_Courageous Anthem_" (Discordant Voice, Player Core pg. 107): a magia ou truque de foco que já se tem.
    const italic = /^_([^_]+)_$/.exec(lower)
    if (italic && ctx.focusSpells?.has(italic[1])) return { text, result: 'ok' }
    // "warden spells" (Warden's Focus, Player Core pg. 162): sem nenhuma magia de foco, falta com certeza.
    if (lower === 'warden spells') {
        if (ctx.wardenSpells) return { text, result: 'ok' }
        if (ctx.focusPool === false) return { text, result: 'fail', reason: tr('precisa de uma magia de warden (Initiate Warden)', 'needs a warden spell (Initiate Warden)') }
    }
    // Qi do Monk: "ki spells" do legado e "_Inner Upheaval_" (Elemental Fist).
    const qi = lower === 'ki spells' ? /^(qi|ki) |^inner upheaval$/ : lower === '_inner upheaval_' ? /^inner upheaval$/ : null
    if (qi && ctx.focusSpells) {
        if ([...ctx.focusSpells].some((s) => qi.test(s))) return { text, result: 'ok' }
        if (!ctx.focusOpen) return { text, result: 'fail', reason: tr(`precisa de ${text.replace(/_/g, '')} (Qi Spells)`, `needs ${text.replace(/_/g, '')} (Qi Spells)`) }
    }
    if (lower === 'at least two stances' && ctx.stances !== undefined) {
        return ctx.stances >= 2 ? { text, result: 'ok' } : { text, result: 'fail', reason: tr('precisa conhecer duas posturas', 'needs two known stances') }
    }
    // Talentos Resiliency de multiclasse (Player Core pg. 219).
    const hp = /^class granting no more hit points(?: per level)? than (\d+) \+ your constitution modifier$/.exec(lower)
    if (hp && ctx.classHp !== undefined) {
        return ctx.classHp <= Number(hp[1]) ? { text, result: 'ok' }
            : { text, result: 'fail', reason: tr(`a classe dá ${ctx.classHp} PV por nível; o limite é ${hp[1]}`, `your class grants ${ctx.classHp} HP per level; the limit is ${hp[1]}`) }
    }
    // Só aprovam (o motor pode não ver toda fonte de foco ou de sentido): o que não achar fica para conferir.
    if (lower === 'focus pool' && ctx.focusPool) return { text, result: 'ok' }
    if (/^(low-light vision|darkvision|greater darkvision|scent|tremorsense)$/.test(lower) && (ctx.senses ?? []).some((s) => s.toLowerCase().startsWith(lower))) return { text, result: 'ok' }
    // "can't have a patron deity" (Godless Healing): a divindade é escolha do build.
    if (/^(you )?can['’]?t have a (patron )?deity$/.test(lower)) return ctx.deity ? { text, result: 'fail', reason: tr('não pode ter divindade', "can't have a deity") } : { text, result: 'ok' }
    // Nome com cara de talento (palavras com inicial maiúscula, sem verbo) que o personagem não tem: reprova.
    if (ctx.known?.(lower) || /^[A-Z][\w'’-]*( [A-Z(][\w'’()-]*)*$/.test(text) && text.split(' ').length <= 5) {
        return { text, result: 'fail', reason: tr(`precisa de ${text}`, `needs ${text}`) }
    }
    return { text, result: 'unknown' }
}

/** Avalia o texto inteiro. Resultado geral: fail se alguma parte reprova; unknown se alguma não foi entendida. */
export function evaluatePrereqs(text: string | undefined, ctx: PrereqContext): { result: PrereqResult; parts: PrereqPart[] } {
    if (!text?.trim()) return { result: 'ok', parts: [] }
    // "[Fighter] Opening Stance (Fighter); [Monk] Reflexive Stance" (Master of Many Styles, Player Core pg. 150): cada classe
    // tem o seu requisito, e só o da classe do personagem vale. Sem a classe dele na lista, seguem todos para conferir.
    const own = (p: string) => /^\[(\w+)\]\s*(.+)$/.exec(p)
    // "master in Arcana, Nature, Occultism, or Religion, depending on bloodline" (Expert Sorcerer Spellcasting, Player Core 2
    // pg. 182): vale só a perícia da tradição; sem ela, qualquer uma das quatro.
    const skill = TRADITION_SKILL[ctx.bloodline?.tradition ?? '']
    const plain = text.replace(/((?:expert|master|legendary) in )(Arcana, Nature, Occultism, or Religion), depending on bloodline/i,
        (_, rank: string, all: string) => rank + (skill ? skill.charAt(0).toUpperCase() + skill.slice(1) : all))
    // A perícia da tradição do eidolon ou do patrono: "master in the skill associated with your eidolon's tradition" (Expert Summoner
    // Spellcasting, Impossible Magic pg. 91) e "… with your patron's tradition" (Expert Witch Spellcasting, Player Core pg. 222).
    const bonded = [['eidolon', ctx.eidolon?.tradition], ['patron', ctx.patronTradition]].reduce((out, [who, tradition]) => {
        const skill = TRADITION_SKILL[tradition ?? '']
        return skill ? out.replace(new RegExp(`the skill associated with your ${who}['’]s tradition`, 'i'), skill.charAt(0).toUpperCase() + skill.slice(1)) : out
    }, plain)
    const all = splitParts(bonded)
    const mine = all.some((p) => own(p)?.[1] === ctx.className)
    const parts = all.filter((p) => !mine || !own(p) || own(p)![1] === ctx.className).map((p) => evalOne(mine ? own(p)?.[2] ?? p : p, ctx))
    const result: PrereqResult = parts.some((p) => p.result === 'fail') ? 'fail' : parts.some((p) => p.result === 'unknown') ? 'unknown' : 'ok'
    return { result, parts }
}
