const ATTRIBUTES = {
    Strength: 'str', Dexterity: 'dex', Constitution: 'con',
    Intelligence: 'int', Wisdom: 'wis', Charisma: 'cha', Free: 'free',
}
const RANKS = { untrained: 0, trained: 1, expert: 2, master: 3, legendary: 4 }
const SKILLS = new Set(['acrobatics', 'arcana', 'athletics', 'crafting', 'deception', 'diplomacy', 'intimidation', 'medicine',
    'nature', 'occultism', 'performance', 'religion', 'society', 'stealth', 'survival', 'thievery'])
const WEAPON_CATEGORIES = new Set(['simple', 'martial', 'advanced', 'unarmed'])
const ARMOR_CATEGORIES = { light: ['light'], medium: ['medium'], heavy: ['heavy'], unarmored: ['unarmored'], all: ['light', 'medium', 'heavy'] }
const DAMAGE_LETTERS = { B: 'Bludgeoning', P: 'Piercing', S: 'Slashing' }

const list = (value) => (Array.isArray(value) ? value : [value]).filter((part) => typeof part === 'string')
const lookup = (table, key) => Object.hasOwn(table, key) ? table[key] : undefined
const rank = (value) => typeof value === 'string' ? lookup(RANKS, value.trim().toLowerCase()) : undefined
const attributes = (value) => list(value).map((name) => lookup(ATTRIBUTES, name)).filter(Boolean)
const number = (value) => Number.isFinite(value) ? value : undefined
const compact = (value) => Object.fromEntries(Object.entries(value).filter(([, part]) =>
    part !== undefined && !(Array.isArray(part) && !part.length) && !(part && typeof part === 'object' && !Array.isArray(part) && !Object.keys(part).length)))

const RANK_WORDS = { expert: 2, master: 3, legendary: 4 }
/** Palavras do alvo da proficiência no texto da AON → alvo do motor. A ordem importa ("unarmored" antes de "unarmed"). */
const PROFICIENCY_TARGETS = [
    [/\bfortitude\b/, 'fortitude'], [/\breflex\b/, 'reflex'], [/\bwill\b/, 'will'], [/\bperception\b/, 'perception'],
    [/\bclass dc\b|\b(?!spell\b)[a-z]+ dc\b/, 'classDC'], [/\bspell (attack|dc)/, 'spell'],
    [/\bsimple\b/, 'simple'], [/\bmartial\b/, 'martial'], [/\badvanced\b/, 'advanced'], [/\bunarm(ored|ed) defense\b/, 'unarmored'],
    [/\bunarmed attacks?\b/, 'unarmed'], [/\blight\b/, 'light'], [/\bmedium\b/, 'medium'], [/\bheavy\b/, 'heavy'],
]
/** Depende de escolha ou de outro item (grupo de arma, a salvaguarda escolhida, armas de fogo, bombas): fica para o motor avisar. */
const NEEDS_CHOICE = /\b(that group|chosen|choose)\b/
/** Armas específicas listadas junto das categorias: saem do alvo (o motor avisa) sem levar as categorias junto. */
const SPECIFIC_WEAPONS = /\b(?:(?:simple|martial|advanced)(?:,? (?:and |or )?(?:simple|martial|advanced))* )?(?:firearms|crossbows)(?: and (?:firearms|crossbows))?|\balchemical bombs\b/g

/**
 * Proficiências que uma característica de classe sobe, lidas do texto da AON (Player Core e afins escrevem sempre "Your
 * proficiency rank(s) for X increase(s) to <rank>" ou "…increase(s) to <rank> for/with X"). Frase condicional ("If you have
 * … spells") ou que depende de escolha vai para `unsupported`; do companheiro (eidolon) é ignorada.
 */
export function classFeatureProficiencies(markdown, unsupported) {
    const text = String(markdown ?? '').replace(/<[^>]+>/g, ' ').replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/\s+/g, ' ')
    const out = []
    for (const [sentence] of text.matchAll(/[^.]*\bproficiency ranks?\b[^.]*\bincreases? to (?:expert|master|legendary)\b[^.]*\./gi)) {
        // Cabeçalho colado na frase ("114 **Class** Monk --- Your…"): começa no "your proficiency".
        const lower = sentence.toLowerCase().trim().replace(/^(?!if\b).*?---\s*(?=(?:in addition, )?your\b)/, '')
        if (!/^(your|you|in addition, your|if you have)\b/.test(lower)) continue
        const conditional = /^if\b|\bif you have\b/.test(lower)
        // Cláusulas: "…for X increase to R, and your proficiency rank for Y increases to S" / "…to R with X and to S with Y".
        const clauses = lower.split(/,? and (?=your proficiency|to (?:expert|master|legendary))/)
        for (const clause of clauses) {
            // "Your … and your eidolon's … increase to R": vale o seu alvo, com o rank do fim da frase.
            const own = clause.replace(/^your and your eidolon[’']s\b/, 'your').replace(/\band your eidolon[’']s proficiency ranks? (for|in) [^,]*?(?=\bincreases? to\b)/, ' ')
            const rankMatch = /\bto (expert|master|legendary)\b/.exec(own)
            if (!rankMatch) continue
            const rankWord = rankMatch[1]
            // "…rank for X increases to R" (alvo antes) ou "…increases to R with/for X" (alvo depois, até a próxima vírgula de frase).
            const before = own.slice(0, rankMatch.index)
            const after = own.slice(rankMatch.index + rankMatch[0].length)
            const phrase = /\branks? (for|in|with)\b/.test(before) ? before : after.split(/,(?= (?:and|or) you\b)|;/)[0]
            if (NEEDS_CHOICE.test(phrase) || conditional) {
                unsupported.push(`proficiency: ${sentence.trim().slice(0, 140)}`)
                continue
            }
            const specific = phrase.match(SPECIFIC_WEAPONS) ?? []
            if (specific.length) unsupported.push(`proficiency: ${specific.join(', ')} → ${rankWord}`)
            const general = phrase.replace(SPECIFIC_WEAPONS, ' ')
            const targets = PROFICIENCY_TARGETS.filter(([re]) => re.test(general)).map(([, target]) => target)
            for (const skill of SKILLS) if (new RegExp(`\\b${skill}\\b`).test(general)) targets.push(`skill:${skill}`)
            for (const [, lore] of general.matchAll(/\b([a-z]+) lore\b/g)) targets.push(`lore:${lore}`)
            // "light, medium, and heavy armor" sem a palavra "armor" em cada um: as categorias só valem perto de "armor".
            const armorless = !/\barmor\b/.test(general)
            const kept = targets.filter((t) => !(armorless && ['light', 'medium', 'heavy'].includes(t)))
            if (!kept.length) {
                if (!specific.length) unsupported.push(`proficiency: ${sentence.trim().slice(0, 140)}`)
                continue
            }
            for (const target of kept) out.push({ target, rank: RANK_WORDS[rankWord] })
        }
    }
    // "You gain expert proficiency in X" (Weapon Tricks) e "You become an expert in X" (Expert Overdrive). Frases de
    // aumento de perícia ("you can use this increase…") e as que escalonam por nível ("At 3rd level, you become…") ficam de fora.
    for (const [sentence] of text.matchAll(/[^.]*\b(?:gain (?:expert|master|legendary) proficiency (?:in|with)|become (?:an expert|a master|legendary) in)\b[^.]*\./gi)) {
        const lower = sentence.toLowerCase().trim().replace(/^(?!if\b).*?---\s*(?=you\b)/, '')
        if (!/^(?:in addition, )?you (gain|become)\b/.test(lower)) continue
        if (/\b(can use|either)\b/.test(lower)) continue
        if (/\bat \d+(st|nd|rd|th) level\b/.test(lower)) {
            unsupported.push(`proficiency: ${sentence.trim().slice(0, 140)}`)
            continue
        }
        const m = /\b(?:gain (expert|master|legendary) proficiency (?:in|with)|become (?:an |a )?(expert|master|legendary) in) (.+?)(?:;| when\b| and on\b| on a\b|\.|$)/.exec(lower)
        if (!m) continue
        const rankWord = m[1] ?? m[2]
        const phrase = m[3]
        if (NEEDS_CHOICE.test(phrase)) {
            unsupported.push(`proficiency: ${sentence.trim().slice(0, 140)}`)
            continue
        }
        const targets = PROFICIENCY_TARGETS.filter(([re]) => re.test(phrase)).map(([, target]) => target)
        for (const skill of SKILLS) if (new RegExp(`\\b${skill}\\b`).test(phrase)) targets.push(`skill:${skill}`)
        // "You gain expert proficiency in Warfare Lore" (Commander, Battlecry! pg. 21), como na forma "rank in X Lore".
        for (const [, lore] of phrase.matchAll(/\b([a-z]+) lore\b/g)) targets.push(`lore:${lore}`)
        for (const target of targets.filter((t) => !(!/\barmor\b/.test(phrase) && ['light', 'medium', 'heavy'].includes(t)))) {
            out.push({ target, rank: RANK_WORDS[rankWord] })
        }
    }
    return out
}

/**
 * Conjuração da classe, lida da AON: tradições em `tradition_markdown` (mais de uma = depende da subclasse: linhagem,
 * patrono, eidolon); o tipo pela seção "Spellcasting" ("repertoire" = espontâneo, "prepare" = preparado; o Animist tem os
 * dois e fica `mixed`); o atributo pela frase "…spell DC use(s)/calculated using your X modifier" (sem ela, o atributo-chave).
 */
function classCasting(entry, unsupported) {
    const traditions = [...String(entry?.tradition_markdown ?? '').matchAll(/\[(arcane|divine|occult|primal)\]/gi)].map((m) => m[1].toLowerCase())
    if (!traditions.length) return undefined
    const text = String(entry?.markdown ?? '').replace(/<[^>]+>/g, ' ').replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/\s+/g, ' ')
    const start = text.search(/Spellcasting /)
    const section = start >= 0 ? text.slice(start, start + 4000).toLowerCase() : ''
    const spontaneous = /\brepertoire\b/.test(section)
    const prepared = /\bprepare/.test(section)
    const type = spontaneous && prepared && /\bapparition/.test(section) ? 'mixed' : spontaneous ? 'spontaneous' : prepared ? 'prepared' : undefined
    if (!type || type === 'mixed') unsupported.push(`casting: ${type ?? 'tipo não identificado'}`)
    const named = /spell dcs? (?:use|are calculated using) your (strength|dexterity|constitution|intelligence|wisdom|charisma) modifier/.exec(section)?.[1]
    const attribute = named ? ATTRIBUTES[named.charAt(0).toUpperCase() + named.slice(1)] : undefined
    return compact({ traditions, type, attribute })
}

/**
 * Progressão da doutrina do Cleric (Player Core pg. 112): uma lista "**<Nome> Doctrine (Nº)** <texto>". Cada degrau
 * vira `{ level, proficiencies }`, lidas pelas mesmas formas das características de classe e por "You're trained in X" e
 * "you have expert proficiency in X". O que não casa vai para `unsupported`.
 */
export function doctrineProgression(markdown, unsupported) {
    const text = String(markdown ?? '').replace(/<[^>]+>/g, ' ').replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/\s+/g, ' ')
    const steps = []
    for (const m of text.matchAll(/\*\*[A-Za-z ]*Doctrine \((\d+)(?:st|nd|rd|th)\)\*\*(.*?)(?=- \*\*[A-Za-z ]*Doctrine \(|$)/g)) {
        const level = Number(m[1])
        const body = m[2].trim()
        const own = []
        const proficiencies = classFeatureProficiencies(body, own)
        // "You're trained in light and medium armor" / "you have expert proficiency in Fortitude saves".
        const clauses = body.split(/\.\s*/).flatMap((sentence) => sentence.split(/,? and (?=you have\b|you['’]re\b|you are\b)/i))
        for (const sentence of clauses.filter((c) => /\b(?:you['’]re|you are) trained in\b|\byou have (?:expert|master|legendary) proficiency in\b/i.test(c))) {
            const lower = sentence.toLowerCase()
            if (/\bif\b|\bat \d+(st|nd|rd|th) level\b/.test(lower)) { own.push(`proficiency: ${sentence.trim().slice(0, 140)}`); continue }
            const rank = /trained in/.test(lower) && !/proficiency in/.test(lower) ? 1 : RANK_WORDS[/(expert|master|legendary) proficiency/.exec(lower)?.[1]]
            const phrase = lower.replace(/^.*?(?:trained in|proficiency in)/, '')
            const armorless = !/\barmor\b/.test(phrase)
            for (const [re, target] of PROFICIENCY_TARGETS) {
                if (re.test(phrase) && !(armorless && ['light', 'medium', 'heavy'].includes(target))) proficiencies.push({ target, rank })
            }
        }
        // "You gain expert proficiency with your deity's favored weapon, …" (Player Core pg. 112): o motor aplica na arma da divindade.
        for (const sentence of body.split(/\.\s*/)) {
            const fav = /\b(trained|expert|master|legendary)\b[^.]*?\byour deity['’]s favored weapon\b/i.exec(sentence)
            if (fav && !/\bif\b/i.test(sentence)) proficiencies.push({ target: 'deity-weapon', rank: RANKS[fav[1].toLowerCase()] })
        }
        unsupported.push(...own.map((u) => `${level}: ${u}`))
        steps.push({ level, proficiencies })
    }
    return steps
}

const NUMBER_WORDS = { one: 1, two: 2, three: 3, four: 4 }

/**
 * Mythic Magic (War of Immortals pg. 83): "choose up to three spells of 1st or 2nd rank", com proficiência mítica e
 * elevadas à metade do nível; "At 14th level, add one spell of 3rd rank … At 20th level, add one 4th-rank spell". Vira
 * concessão inata `mythic` (sem tradição: a AON não limita a lista).
 */
export function mythicMagic(markdown) {
    const text = String(markdown ?? '').replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/[_*]/g, '').replace(/\s+/g, ' ')
    const m = /choose up to (one|two|three) spells of 1st or 2nd rank[^.]*\.[^.]*mythic proficiency/i.exec(text)
    if (!m) return []
    const grants = [{ choose: NUMBER_WORDS[m[1].toLowerCase()], list: { maxRank: 2 }, uses: 1, mythic: true }]
    for (const x of text.matchAll(/at (\d+)th level, add one (?:spell of )?(\d)(?:st|nd|rd|th)[- ]rank(?: spell)?/gi)) {
        grants.push({ choose: 1, list: { rank: Number(x[2]) }, uses: 1, mythic: true, minLevel: Number(x[1]) })
    }
    return grants
}

/**
 * Currículo da escola arcana (Player Core pg. 192 e 197-199): "**Curriculum** - Cantrips: [x](/Spells.aspx?ID=n), … - 1st:
 * …". Cada linha vira `{ rank, spells }` (rank 0 = truques), com os IDs da AON.
 */
export function schoolCurriculum(markdown) {
    const text = String(markdown ?? '')
    const start = text.search(/\*\*Curriculum\*\*/)
    if (start < 0) return []
    const body = text.slice(start + 14).split(/\*\*(?!Curriculum)[A-Z][^*]*\*\*/)[0]
    const out = []
    for (const m of body.matchAll(/-\s*(Cantrips|(\d+)(?:st|nd|rd|th)):\s*([^\n-]*(?:-(?![^\n]*:)[^\n-]*)*)/g)) {
        const rank = m[1] === 'Cantrips' ? 0 : Number(m[2])
        const spells = [...m[3].matchAll(/\/Spells\.aspx\?ID=(\d+)/g)].map((x) => `spell-${x[1]}`)
        if (spells.length) out.push({ rank, spells })
    }
    return out
}

/**
 * Talentos "Breadth" de arquétipo (Arcane Breadth, Player Core pg. 223, e os de cada classe): "Increase [the number of
 * spells in your repertoire and] the spell slots you gain from <classe> archetype feats by 1 for each spell rank other than
 * your two highest <classe> spell slots".
 */
export function archetypeBreadth(markdown) {
    const text = String(markdown ?? '').replace(/<[^>]+>/g, ' ').replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/[_*]/g, '').replace(/\s+/g, ' ')
    const m = /Increase (the number of spells in your repertoire and )?(?:the )?(?:number of )?spell slots you gain from ([a-z ]+?) archetype feats by 1 for each spell (?:rank|level) other than your two highest/i.exec(text)
    if (!m) return undefined
    const className = m[2].trim().split(' ').map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(' ')
    return compact({ className, repertoire: m[1] ? true : undefined })
}

/**
 * Conjuração de arquétipo (Player Core pg. 215), lida do texto da dedicação: "Your key spellcasting attribute for X
 * archetype spells is Y, and they are <tradição> X spells"; "You can prepare two cantrips each day" (preparado) ou
 * "a spell repertoire with two … cantrips" (espontâneo). Psi cantrip não conta como truque de espaço.
 * Também as formas fora do molde, todas da AON: nome de duas palavras e atributo à escolha ("for hedge mage archetype
 * spells is your choice of Intelligence or Wisdom", Impossible Magic pg. 94), sem "archetype" ("for infernal
 * pactbreaker spells", Cheliax pg. 126) e "for these spells" com repertório ou truques preparados (Prophet of
 * Kalistrade, Beast Gunner, Oatia Skysage, Eldritch Archer), em que a classe é o nome da dedicação. A tradição sai do
 * texto, de uma lista fechada ("from either the arcane or primal spell list") ou da perícia escolhida na dedicação
 * ("a tradition associated with the skill chosen", Hedge Mage); sem nenhuma, o motor pede a escolha.
 */
export function dedicationCasting(markdown, name = '') {
    const text = String(markdown ?? '').replace(/<[^>]+>/g, ' ').replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/\s+/g, ' ').replace(/’/g, "'")
    const key = /key spellcasting (?:attribute|ability) for (?:the )?([a-z][a-z' -]*?) (?:archetype )?spells is ((?:your choice of |either )?[A-Za-z]+(?: or [A-Za-z]+)?)/i.exec(text)
    if (!key || /^(?:[a-z]+ )?focus$/i.test(key[1])) return undefined
    const these = /^these$/i.test(key[1])
    const prepared = /prepare (one|two|three|four) (?:common )?cantrips?\b/i.exec(text)
    const repertoire = /repertoire with (one|two|three|four) (?:of the following |standard psi |common (?:[a-z]+ )?)?cantrips?\b/i.exec(text)
    const psi = /psi cantrip/i.test(text)
    const type = prepared ? 'prepared' : repertoire ? 'spontaneous' : undefined
    // "These spells" sem repertório nem truques preparados é magia de foco ou inata (Cultivator, Razmiran Priest).
    if (these && !type) return undefined
    const named = these ? String(name).replace(/ Dedication$/i, '') : key[1]
    const attributes = [...key[2].replace(/^(?:your choice of|either) /i, '').matchAll(/[A-Za-z]+/g)].map((m) => m[0]).filter((w) => !/^or$/i.test(w))
        .map((w) => ATTRIBUTES[w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()]).filter((a) => a && a !== 'free')
    const T = '(arcane|divine|occult|primal)'
    const either = new RegExp(`from either the ${T} or ${T} spell list`, 'i').exec(text)
    const tradition = (new RegExp(`they(?: are|'re) ${T} `, 'i').exec(text) ?? new RegExp(`cast these spells as ${T} spells`, 'i').exec(text)
        ?? new RegExp(`common ${T} cantrips`, 'i').exec(text) ?? new RegExp(`cantrips from the ${T} spell list`, 'i').exec(text)
        ?? new RegExp(`trained in ${T} spell attack`, 'i').exec(text))?.[1]?.toLowerCase()
    const traditionSkill = /tradition associated with the skill chosen/i.test(text)
    const count = prepared ? NUMBER_WORDS[prepared[1].toLowerCase()] : repertoire && !psi ? NUMBER_WORDS[repertoire[1].toLowerCase()] : 0
    const own = String(name).replace(/ Dedication$/i, '').trim()
    const className = own.toLowerCase() === named.trim().toLowerCase() ? own
        : named.trim().split(/\s+/).map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join(' ')
    return compact({
        className, attribute: attributes.length === 1 ? attributes[0] : undefined, attributes: attributes.length > 1 ? attributes : undefined,
        tradition: either ? undefined : tradition, traditions: either ? [either[1].toLowerCase(), either[2].toLowerCase()] : undefined,
        traditionSkill: traditionSkill || undefined, type, cantrips: count,
    })
}

const USES = [[/\bat will\b/, 0], [/\bonce (?:per|a|each) day\b|\bonce before your next daily preparations\b|^once per day\b/, 1],
    [/\btwice (?:per|a|each) day\b/, 2], [/\bthree times (?:per|a|each) day\b/, 3]]
const ORDINAL = '(\\d+)(?:st|nd|rd|th)'

/**
 * Magias inatas (Player Core pg. 298), lidas do texto da AON de talentos e heranças. Formas reconhecidas:
 * "You can cast [x](/Spells…) [and|or|your choice of] … as an? <tradição> innate spell/cantrip <frequência>", com rank
 * ("2nd-rank", "1st-rank x"); "Choose one cantrip/one 2nd-rank spell from the <tradição> spell list" seguida de "You can
 * cast this … as an innate spell"; elevação "At 9th level, … heightened to 3rd rank" e "If you're a master in Arcana, the
 * spell is heightened to 3rd rank"; atributo "your spellcasting attribute for these spells is Wisdom". Texto com
 * benefício a escolher ("Select one of the following") ou frase de concessão sem magia reconhecida vai para `unsupported`.
 */
export function innateSpells(markdown, unsupported = []) {
    const md = String(markdown ?? '')
    // Talento: o corpo vem depois do "---"; herança não tem o separador, e o corpo vem depois da linha do livro.
    const head = /^---$/m.test(md) ? md.split(/^---$/m).slice(1).join('\n') : md.replace(/^[\s\S]*?\*\*Source\*\*[^\n]*\n/, '')
    const body = head
        .split(/\n\*\*Special\*\*|\n[^\n]* leads to\.\.\./)[0]
        .replace(/<[^>]+>/g, ' ')
    const plain = (s) => s.replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/[_*]/g, '').replace(/\s+/g, ' ').trim()
    if (!/\binnate\b/i.test(plain(body))) return []
    const benefit = /[^.]*\b(?:select|choose) one of the following\b[^.]*\./i.exec(plain(body))
    if (benefit) {
        unsupported.push(benefit[0].trim().slice(0, 160))
        return []
    }
    const grants = []
    let list = null
    let traditions
    let attribute
    const sentences = body.replace(/\s+/g, ' ').split(/(?<=[.;])\s+(?=[A-Z_[])/)
    for (const raw of sentences) {
        const text = plain(raw)
        const lower = text.toLowerCase()
        const attr = /spellcasting (?:attribute|ability)(?: modifier)? for (?:these|this|the) (?:spells?|cantrips?) is (\w+)/i.exec(text)
        if (attr) attribute = ATTRIBUTES[attr[1].charAt(0).toUpperCase() + attr[1].slice(1).toLowerCase()]
        const among = /^choose (one|two|three) of the following (?:spells|cantrips)\b/i.exec(text)
        if (among) {
            const spells = [...raw.matchAll(/\(\/Spells\.aspx\?ID=(\d+)\)/g)].map((m) => `spell-${m[1]}`)
            if (spells.length) {
                list = { spells, choose: NUMBER_WORDS[among[1].toLowerCase()] }
                continue
            }
        }
        // "Choose arcane, divine, or occult." / "Select divine or primal.": a tradição é do jogador.
        const traditionPick = /^(?:choose|select) ((?:arcane|divine|occult|primal)(?:,? (?:or )?(?:arcane|divine|occult|primal))+)\.?$/i.exec(text)
        if (traditionPick) {
            traditions = [...traditionPick[1].toLowerCase().matchAll(/arcane|divine|occult|primal/g)].map((m) => m[0])
            continue
        }
        const pick = new RegExp(`\\b(?:choose|gain) (?:one|a) (?:common )?(?:${ORDINAL}-rank )?(cantrip|spell)s? from (?:the )?(arcane|divine|occult|primal|chosen|that magical tradition['’]s) (?:spell )?list`, 'i').exec(text)
        if (pick) {
            const named = /^(arcane|divine|occult|primal)$/i.test(pick[3]) ? pick[3].toLowerCase() : undefined
            list = compact({ tradition: named, traditions: named ? undefined : traditions, cantrip: pick[2].toLowerCase() === 'cantrip' || undefined, rank: pick[1] ? Number(pick[1]) : undefined })
            continue
        }
        const last = grants[grants.length - 1]
        const atLevel = new RegExp(`^at ${ORDINAL} level, (?:these|this|the) (?:spells?|cantrips?) (?:is|are) heightened to ${ORDINAL} rank`, 'i').exec(text)
        if (atLevel && last) {
            last.heighten = [...(last.heighten ?? []), { level: Number(atLevel[1]), rank: Number(atLevel[2]) }]
            continue
        }
        // "If you're a master in Arcana, …heightened to 3rd rank; if you're legendary, …4th rank": a perícia vale da cláusula anterior.
        let skill
        for (const m of lower.matchAll(new RegExp(`you(?:'re|’re| are) (?:an? )?(master|legendary)(?: in (\\w+))?[^;.]*?heightened to ${ORDINAL} rank`, 'g'))) {
            skill = m[2] ?? skill
            if (last && SKILLS.has(skill)) last.heighten = [...(last.heighten ?? []), { skill, skillRank: RANK_WORDS[m[1]], rank: Number(m[3]) }]
        }
        if (!/\binnate\b/.test(lower) || !/\b(cast|gain|learn|use)\b/.test(lower) || /^(if|when|while|whenever)\b/.test(lower)) continue
        const spells = [...raw.matchAll(/\(\/Spells\.aspx\?ID=(\d+)\)/g)].map((m) => `spell-${m[1]}`)
        const tradition = /\b(arcane|divine|occult|primal)\b/.exec(lower)?.[1]
        const rankMatch = new RegExp(`${ORDINAL}[- ]rank`).exec(lower)
        const uses = USES.find(([re]) => re.test(lower))?.[1] ?? (/\bcantrips?\b/.test(lower) ? 0 : 1)
        const grant = compact({
            text, tradition, rank: rankMatch ? Number(rankMatch[1]) : undefined, uses,
            cantrip: /\bcantrips?\b/.test(lower) || undefined,
        })
        if (spells.length) {
            const choose = spells.length > 1 && /\b(your choice of|either|choose)\b/.test(lower) ? 1 : undefined
            grants.push(compact({ spells: [...new Set(spells)], choose, ...grant }))
        } else if (list?.spells && /\b(the chosen|these|each of the chosen) (spells?|cantrips?)\b/.test(lower)) {
            grants.push(compact({ spells: list.spells, choose: list.choose, ...grant }))
            list = null
        } else if (list && !list.spells && /\b(this|that|the chosen) (spell|cantrip)\b/.test(lower)) {
            grants.push(compact({ list, ...grant, tradition: grant.tradition ?? list.tradition, cantrip: list.cantrip ?? grant.cantrip }))
            list = null
        } else if (last && /\b(each of these|these|this|the) (?:\w+ )?(?:innate )?(spells?|cantrips?)\b/.test(lower)) {
            // "You can cast each of these primal innate spells once per day": volta à concessão anterior.
            const explicit = USES.find(([re]) => re.test(lower))
            if (explicit) last.uses = explicit[1]
        } else if (/\b(cast|gain|learn)\b[^.]*\binnate\b/.test(lower)) {
            unsupported.push(text.slice(0, 160))
        }
    }
    for (const g of grants) {
        if (attribute) g.attribute = attribute
        // Sem tradição no texto (a do patrono, a do benfeitor dracônico): a frase vira aviso, e a magia aparece sem tradição.
        if (!g.tradition && !g.list?.tradition && !g.list?.traditions) unsupported.push(g.text.slice(0, 160))
        delete g.text
    }
    return grants
}

/**
 * Magias que a subclasse põe no repertório: "Sorcerous Gifts" da linhagem (Player Core 2 pg. 149), "Granted Spells" do
 * mistério (Player Core 2 pg. 134) e da mente consciente (Dark Archive). Cada linha "- **Cantrip|1st…** [magia](/Spells…)"
 * vira `{ rank, spell }` (rank 0 = truque). Linha sem magia ("see Draconic Exemplars below") vai para `unsupported`.
 */
export function grantedRepertoire(markdown, unsupported = []) {
    const md = String(markdown ?? '')
    const head = /\*\*(?:Sorcerous Gifts|Granted Spells)\*\*\s*\n/.exec(md)
    if (!head) return []
    const out = []
    for (const line of md.slice(head.index + head[0].length).split('\n')) {
        const m = /^-\s*\*\*(Cantrip|(\d+)(?:st|nd|rd|th))\*\*\s*(.*)$/i.exec(line.trim())
        if (!m) break
        const rank = m[2] ? Number(m[2]) : 0
        const ids = [...m[3].matchAll(/\(\/Spells\.aspx\?ID=(\d+)\)/g)].map((x) => `spell-${x[1]}`)
        if (ids.length === 1) out.push({ rank, spell: ids[0] })
        else if (!byTradition(md).some((g) => g.rank === rank)) unsupported.push(`${m[1]}: ${m[3].replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').trim()}`.slice(0, 160))
    }
    return [...out, ...byTradition(md)]
}

/**
 * Tabela de exemplar com coluna "Tradition" (Draconic Exemplars, Player Core 2 pg. 150): a magia do rank depende da
 * tradição escolhida. Só vale se cada tradição tem uma linha (Elemental Influences é por elemento: fica de fora).
 */
function byTradition(md) {
    const table = /<table>[\s\S]*?<\/table>/.exec(md.slice(md.search(/Exemplar/i)))?.[0]
    if (!table || !/<th>\s*Tradition\s*<\/th>/.test(table) || !/Sorcerous Gifts/.test(table)) return []
    const out = []
    const seen = new Set()
    for (const row of table.split(/<tr>/).slice(2)) {
        const cells = [...row.matchAll(/<td>([\s\S]*?)<\/td>/g)].map((c) => c[1].trim())
        const tradition = cells[1]?.toLowerCase()
        if (!/^(arcane|divine|occult|primal)$/.test(tradition ?? '') || seen.has(tradition)) return []
        seen.add(tradition)
        for (const g of (cells[cells.length - 1] ?? '').matchAll(/(\d+)(?:st|nd|rd|th): \[[^\]]*\]\(\/Spells\.aspx\?ID=(\d+)\)/g)) {
            out.push({ rank: Number(g[1]), spell: `spell-${g[2]}`, tradition })
        }
    }
    return out
}

/**
 * Boosts da ancestralidade. A AON escreve o Humano (e afins) como "Two free ability boosts" (Player Core pg. 62:
 * "Attribute Boosts: Two free ability boosts"); o resto vem como nomes de atributo e "Free". Texto desconhecido vai para
 * `unsupported`, nunca some.
 */
function ancestryBoosts(value, unsupported) {
    return list(value).flatMap((name) => {
        const key = lookup(ATTRIBUTES, name)
        if (key) return [key]
        if (/^two free (ability|attribute) boosts$/i.test(name.trim())) return ['free', 'free']
        unsupported.push(`attribute: ${name}`)
        return []
    })
}

/** "A, B, and C" / "A and B" / "A or B" → ['A', 'B', 'C']. */
const splitList = (value) => value.split(/\s*,\s*(?:and\s+|or\s+)?|\s+(?:and|or)\s+/).map((part) => part.trim()).filter(Boolean)

/**
 * Divindade (Player Core pp. 35-39 e Divine Mysteries): o que o Cleric e o Champion tiram dela. A santificação vem como
 * a AON escreve ("must choose holy", "can choose holy or unholy", "none"): `required` diz se é obrigatória.
 */
function deityData(data, unsupported) {
    const raw = (typeof data.sanctification_raw === 'string' ? data.sanctification_raw : '').toLowerCase()
    const options = ['holy', 'unholy'].filter((s) => list(data.sanctification).some((v) => v.toLowerCase() === s) || new RegExp(`\\b${s}\\b`).test(raw))
    const skills = list(data.skill).map((value) => skillName(value) ?? (unsupported.push(`skill: ${value}`), undefined)).filter(Boolean)
    const primary = list(data.domain_primary)
    const text = (value) => (typeof value === 'string' && value.trim() ? value.trim() : undefined)
    return compact({
        attributes: attributes(data.attribute),
        skill: skills[0],
        favoredWeapon: list(data.favored_weapon),
        font: list(data.divine_font).map((f) => f.toLowerCase()),
        domains: primary.length ? primary : list(data.domain),
        alternateDomains: list(data.domain_alternate),
        clericSpells: list(data.cleric_spell),
        sanctification: options.length ? { options, required: /\bmust\b/.test(raw) } : undefined,
        edicts: text(data.edict),
        anathema: text(data.anathema),
    })
}

/** Perícia ou Lore com o nome canônico; undefined quando não é uma perícia. */
function skillName(value) {
    const name = value.trim().replace(/\.$/, '')
    if (SKILLS.has(name.toLowerCase())) return name.toLowerCase()
    return /^[A-Z][\w' -]* Lore$/.test(name) ? name : undefined
}

function skillList(value) {
    const names = splitList(value).map(skillName)
    return names.length && names.every(Boolean) ? names : undefined
}

/** "Expert in simple and martial weapons" → { simple: 2, martial: 2 }; o resto vai para `unsupported`. */
function attackProficiencies(values, unsupported) {
    const result = {}
    for (const value of list(values)) {
        // Cleric (Player Core pg. 108): "Trained in the favored weapon of your deity. If … uncommon, you also gain access":
        // o motor treina a arma da divindade escolhida (`deity`).
        const deity = /^(\w+) in the favored weapon of your deity\b/i.exec(value.trim())
        if (deity && rank(deity[1]) !== undefined) { result.deity = rank(deity[1]); continue }
        const match = /^(\w+) in (.+?) (?:weapons|attacks?)\.?$/i.exec(value.trim())
        const proficiency = match && rank(match[1])
        const categories = match && splitList(match[2].toLowerCase())
        if (proficiency === undefined || !categories?.length || !categories.every((part) => WEAPON_CATEGORIES.has(part))) {
            unsupported.push(value)
            continue
        }
        for (const category of categories) result[category] = proficiency
    }
    return result
}

/** "Trained in all armor" → light/medium/heavy; uma ressalva após a vírgula fica registrada em `unsupported`. */
function defenseProficiencies(values, unsupported) {
    const result = {}
    for (const value of list(values)) {
        const match = /^(\w+) in (.+?) (?:armor|defense)(?:,\s*(.+?))?\.?$/i.exec(value.trim())
        const proficiency = match && rank(match[1])
        const categories = match && splitList(match[2].toLowerCase())
        if (proficiency === undefined || !categories?.length || !categories.every((part) => lookup(ARMOR_CATEGORIES, part))) {
            unsupported.push(value)
            continue
        }
        for (const category of categories) for (const key of ARMOR_CATEGORIES[category]) result[key] = proficiency
        // "…, though your doctrine might alter this": a doutrina sobe a armadura (`doctrineProgression`).
        if (match[3] && !/^though your doctrine might alter this$/i.test(match[3].trim())) unsupported.push(value)
    }
    return result
}

/** Perícias treinadas da classe: fixas, escolhas e adicionais; o que depende de subclasse vai para `unsupported`. */
function trainedSkills(values, unsupported) {
    const fixed = []
    const choices = []
    let additional
    for (const raw of list(values)) {
        const value = raw.trim().replace(/\.$/, '')
        const extra = /^Trained in a number of (additional )?skills equal to (\d+) plus your Intelligence modifier$/i.exec(value)
        if (extra) {
            additional = Number(extra[2])
            continue
        }
        const body = /^Trained in (.+)$/i.exec(value)?.[1]
        const choice = body && /^(?:your choice of|either) (.+)$/i.exec(body)
        const withChoice = body && /^(.+?) and either (.+)$/i.exec(body)
        if (choice && skillList(choice[1])) {
            choices.push(skillList(choice[1]))
        } else if (withChoice && skillList(withChoice[1]) && skillList(withChoice[2])) {
            fixed.push(...skillList(withChoice[1]))
            choices.push(skillList(withChoice[2]))
        } else if (body && skillList(body)) {
            fixed.push(...skillList(body))
        } else {
            unsupported.push(raw)
        }
    }
    return compact({ fixed, choices, additional })
}

function damageType(data) {
    const letter = /^\d+d\d+\s+([BPS])\b/.exec(data.damage ?? '')?.[1]
    if (letter) return DAMAGE_LETTERS[letter]
    const types = list(data.damage_type)
    return types.length === 1 ? types[0] : undefined
}

/**
 * Projeção dos campos estruturados da AON. Valor ausente fica sem derivação; texto que o parser não entende vai para
 * `unsupported`, para virar aviso no motor em vez de sumir.
 */
export function deriveRuleData(category, data, entry) {
    const unsupported = []
    const withNotes = (key, value) => ({ [key]: value, ...(unsupported.length ? { unsupported } : {}) })
    switch (category) {
    case 'ancestry':
        return withNotes('ancestry', compact({
            hp: number(data.hp),
            size: list(data.size)[0],
            speed: number(entry.speed?.land),
            boosts: ancestryBoosts(data.attribute, unsupported),
            flaws: attributes(data.attribute_flaw),
            languages: list(data.language),
            senses: list(data.vision),
        }))
    case 'background': {
        const skills = list(data.skill).map((value) => skillName(value) ?? (unsupported.push(value), undefined)).filter(Boolean)
        return withNotes('background', compact({
            boosts: attributes(data.attribute),
            skills,
            feats: list(data.feat),
        }))
    }
    case 'class': {
        const keys = list(data.attribute)
        const keyAttribute = attributes(keys).filter((key) => key !== 'free')
        if (keyAttribute.length !== keys.length) unsupported.push(`attribute: ${keys.join(', ')}`)
        return withNotes('class', compact({
            hp: number(data.hp),
            keyAttribute,
            perception: rank(data.perception_proficiency),
            saves: compact({
                fortitude: rank(data.fortitude_proficiency),
                reflex: rank(data.reflex_proficiency),
                will: rank(data.will_proficiency),
            }),
            attacks: attackProficiencies(data.attack_proficiency, unsupported),
            defenses: defenseProficiencies(data.defense_proficiency, unsupported),
            trainedSkills: trainedSkills(data.skill_proficiency, unsupported),
            casting: classCasting(entry, unsupported),
        }))
    }
    case 'doctrine': {
        const steps = doctrineProgression(entry?.markdown, unsupported)
        return steps.length ? withNotes('doctrine', { steps }) : null
    }
    case 'feat': {
        const casting = /dedication$/i.test(String(entry?.name ?? '')) ? dedicationCasting(entry?.markdown, entry?.name) : undefined
        const breadth = archetypeBreadth(entry?.markdown)
        const innate = [...innateSpells(entry?.markdown, unsupported), ...mythicMagic(entry?.markdown)]
        if (!casting && !breadth && !innate.length && !unsupported.length) return null
        return { ...withNotes('feat', compact({ casting, breadth })), ...(innate.length ? { innate } : {}) }
    }
    case 'heritage': {
        const innate = innateSpells(entry?.markdown, unsupported)
        return innate.length || unsupported.length ? withNotes('innate', innate) : null
    }
    case 'arcane-school': {
        const curriculum = schoolCurriculum(entry?.markdown)
        return curriculum.length ? { curriculum } : null
    }
    case 'bloodline':
    case 'mystery':
    case 'conscious-mind': {
        const granted = grantedRepertoire(entry?.markdown, unsupported)
        return granted.length || unsupported.length ? withNotes('grantedSpells', granted) : null
    }
    case 'deity':
        return withNotes('deity', deityData(data, unsupported))
    case 'class-feature': {
        const proficiencies = classFeatureProficiencies(entry?.markdown, unsupported)
        return proficiencies.length || unsupported.length ? withNotes('classFeature', compact({ proficiencies })) : null
    }
    case 'weapon':
        return withNotes('weapon', compact({
            die: /^\d+d\d+\b/i.exec(data.damage ?? '')?.[0],
            damageType: damageType(data),
            group: data.weapon_group,
            category: data.weapon_category,
            range: data.range,
            reload: data.reload,
        }))
    case 'spell': {
        const tags = new Set([...list(entry.trait), ...list(data.spell_type)].map((value) => value.toLowerCase()))
        return withNotes('spell', compact({
            rank: Number.isInteger(entry.level) ? entry.level : undefined,
            traditions: list(data.tradition),
            cantrip: tags.has('cantrip'),
            focus: tags.has('focus') || tags.has('focus spell'),
            heighten: list(data.heighten),
        }))
    }
    default:
        return undefined
    }
}
