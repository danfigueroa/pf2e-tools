// Como uma magia distribui disparos, alvos, testes e dano (docs/combate/MAGIAS.md).
//
// Classifica só pelos campos canônicos em inglês da AON (alvo, área, defesa, traços, texto em inglês).
// Nunca pela descrição traduzida. A regra do catálogo diz O QUE a magia permite; `castPlan` aplica a
// escolha de ações e de círculo. O que não for inequívoco fica `assisted` (o mestre decide o efeito) ou
// `pending` (falta conferir a fonte) — nunca automático por semelhança de nome.

export type SaveKey = 'fortitude' | 'reflex' | 'will'

export type CastFamily =
    | 'single'      // um ataque contra um alvo
    | 'rays'        // ataques separados, um por disparo (Blazing Bolt)
    | 'missiles'    // projéteis que acertam sozinhos, distribuíveis (Force Barrage)
    | 'list'        // lista limitada de criaturas, uma defesa por criatura (Electric Arc)
    | 'area'        // área simultânea com dano compartilhado (Fireball)
    | 'chain'       // cadeia condicionada (Chain Lightning)
    | 'overlap'     // áreas sobrepostas, um teste por criatura (Falling Stars)
    | 'perTarget'   // dano, cura ou nada conforme o alvo (Heal)
    | 'nonBasic'    // salvaguarda não básica ou efeito por grau (Fear)
    | 'mixed'       // ataque e salvaguarda, ou várias defesas
    | 'indirect'    // dano depois, por outro gatilho (invocação, forma, muralha, aura, golpe reforçado): o mestre aplica
    | 'utility'     // sem teste nem dano: fora da resolução de combate
    | 'unknown'

export type CastSupport = 'auto' | 'assisted' | 'pending' | 'none'

export interface CastRule {
    family: CastFamily
    /** O que decide o resultado de cada impacto. */
    test: 'attack' | 'save' | 'auto' | 'none'
    save?: SaveKey
    basic: boolean
    minTargets: number
    /** null = sem limite numérico (área, cadeia). */
    maxTargets: number | null
    /** Elevações que mudam o número de alvos: [círculo, máximo]. */
    heightenTargets?: Array<[number, number]>
    /** Vários disparos no mesmo alvo. */
    repeat: boolean
    /** Dano rolado uma vez para todos, uma vez por disparo, ou somado por alvo antes da mitigação. */
    damage: 'shared' | 'perShot' | 'grouped' | 'none'
    order: 'parallel' | 'sequential'
    hasDamage: boolean
    support: CastSupport
    /** Motivos em código estável (o texto vem da interface). */
    notes: string[]
}

export interface SpellSource {
    name: string
    rank: number
    traits: string[]
    actions?: string
    target?: string
    /** "20-foot burst" — o texto da linha Area. */
    area?: string
    defense?: string
    /** Texto em inglês do corpo e das elevações. */
    text?: string
}

const WORDS: Record<string, number> = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, twelve: 12 }
const count = (s: string) => WORDS[s.toLowerCase()] ?? (/^\d+$/.test(s) ? Number(s) : NaN)

/** "basic Reflex" → reflex, básico. Duas defesas ou "see text" → nada. */
export function parseDefense(raw: string | undefined): { test: CastRule['test']; save?: SaveKey; basic: boolean; ambiguous: boolean } {
    const value = (raw ?? '').trim().toLowerCase()
    if (!value) return { test: 'none', basic: false, ambiguous: false }
    if (value === 'ac') return { test: 'attack', basic: false, ambiguous: false }
    const m = /^(basic )?(fortitude|reflex|will)$/.exec(value)
    if (m) return { test: 'save', save: m[2] as SaveKey, basic: !!m[1], ambiguous: false }
    return { test: 'none', basic: false, ambiguous: true }
}

/** Mínimo e máximo de criaturas pelo campo Target. */
export function parseTargets(raw: string | undefined): { min: number; max: number | null; creatures: boolean } | null {
    const t = (raw ?? '').trim().toLowerCase()
    if (!t) return null
    if (/^(you|your |the triggering|1 (object|corpse|unattended))/.test(t)) return { min: 1, max: 1, creatures: false }
    if (/\bplus any number\b|^any number|^1 or more\b|^(enemies|allies|creatures) in the area/.test(t)) return { min: 1, max: null, creatures: true }
    let m = /^(\d+|one|two|three) or (\d+|two|three|four|five) (willing |living |)?(creatures|creature)\b/.exec(t)
    if (m) return { min: count(m[1]), max: count(m[2]), creatures: true }
    m = /^up to (\d+|\w+) (willing |living |)?(creatures|creature|allies|enemies)\b/.exec(t)
    if (m && Number.isFinite(count(m[1]))) return { min: 1, max: count(m[1]), creatures: true }
    m = /^(\d+|one|two|three|four|five) (willing |living |corporeal |dying |)?(creatures?|enem(y|ies)|all(y|ies))\b/.exec(t)
    if (m && Number.isFinite(count(m[1])) && !/ and /.test(t)) return { min: count(m[1]), max: count(m[1]), creatures: true }
    return null
}

/** "**Heightened (3rd)** You can target up to five creatures." → [[3, 5]]. */
export function parseHeightenTargets(text: string | undefined): Array<[number, number]> {
    const out: Array<[number, number]> = []
    for (const m of (text ?? '').matchAll(/\*\*Heightened \((\d+)(?:st|nd|rd|th)\)\*\*([^\n]*)/g)) {
        const n = /target (?:up to )?(\d+|one|two|three|four|five|six|seven|eight|nine|ten) (?:creatures|targets)/i.exec(m[2])
        if (n && Number.isFinite(count(n[1]))) out.push([Number(m[1]), count(n[1])])
    }
    return out
}

/** Texto sem links, tags nem ênfase: "[mental](/Traits.aspx?ID=647) damage" → "mental damage". */
const plain = (text: string) => text.replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/<[^>]+>/g, ' ').replace(/[*_]/g, '')
const sentences = (text: string) => plain(text).split(/(?<=[.!?])\s+|\n+/)

/** "2d6 fire damage", "50 damage", "deals void damage" — e não "resistance 5 to fire damage" nem "+2 bonus to damage". */
const NOT_LINK = '(?!(?:to|against|from|of|or|all|the|when|if|bonus|penalty|rounds?|minutes?|feet)\\b)\\w+\\s+'
const DAMAGE = new RegExp(`(?<![+–-])\\b\\d+(?:d\\d+)?(?:\\s*\\+\\s*\\d+)?\\s+(?:${NOT_LINK}){0,3}damage\\b|\\bdeal(?:s|ing)? (?:${NOT_LINK}){0,3}damage\\b`, 'i')
const hasDamage = (text: string) => DAMAGE.test(plain(text))

/** Dano que só acontece depois, por outro gatilho: entrar ou começar o turno na área, a forma ou a invocação
 *  atacando, golpes reforçados, reações. O lançamento em si não fere ninguém. */
const LATER = /\b(?:any time|trigger(?:s|ed|ing)?|contingency|enters?|(?:begins?|starts?|ends?) (?:its|their) turn|moves? (?:on the ground )?(?:through|into)|each time|whenever|the first time|Sustain|(?:your|its|their) (?:\w+ )?Strikes?|Strikes? deals?|unarmed attacks?|battle form|you gain the following|summon|reaction)\b/i
/** "When you Cast or Sustain this Spell…", "when it's created": fere já no lançamento, mesmo que também depois. */
const ON_CAST = /\bwhen you cast\b|\bwhen it(?:'|’)s created\b/i
const damageNow = (text: string) => sentences(text).some(s => hasDamage(s) && (ON_CAST.test(s) || !LATER.test(s)))

/** Salvaguarda básica dita só no texto (sem linha Defense), na frase do dano que acontece no lançamento. */
function textSave(text: string): SaveKey | null {
    const found = new Set<SaveKey>()
    for (const s of sentences(text)) {
        if (!hasDamage(s) || (LATER.test(s) && !ON_CAST.test(s))) continue
        const m = /\bbasic (Fortitude|Reflex|Will)\b/i.exec(s)
        if (m) found.add(m[1].toLowerCase() as SaveKey)
    }
    return found.size === 1 ? [...found][0] : null
}

/** Os quatro graus escritos por extenso com o dano da salvaguarda básica, sem outro número de dano. */
function basicByDegree(text: string): boolean {
    const t = plain(text).replace(/\s+/g, ' ')
    const m = /Critical Success (.*?) Success (.*?) Failure (.*?) Critical Failure (.*?)(?= Heightened|$)/i.exec(t)
    if (!m) return false
    const [, none, half, full, twice] = m
    return /\bunaffected\b|\bno damage\b/i.test(none) && /\bhalf (?:the )?damage\b/i.test(half) && /\bfull damage\b/i.test(full)
        && /\bdouble (?:the )?damage\b/i.test(twice) && ![none, half, full, twice].some(hasNumber)
}
const hasNumber = (text: string) => /\b\d+d\d+\b|\bpersistent\b/i.test(text)

/** Ataque de magia dito só no texto: "make a spell attack roll… on a hit". */
const textAttack = (text: string) => /\bspell attack roll\b/i.test(plain(text)) && /\b(?:if you hit|on a hit|you hit)\b/i.test(plain(text))

/** Área dita só no texto: "all creatures in a 10-foot burst", "within a 20-foot emanation", "creatures in the area". */
const textArea = (text: string) => /\b(?:creatures?|enem(?:y|ies)) (?:in|within) (?:a|the) (?:\d+-foot )?(?:burst|cone|line|emanation|area)\b/i.test(plain(text))

/** O efeito é uma ação do familiar, companheiro ou eidolon, não do lançamento. */
const MINION = /^your (?:familiar|companion|eidolon)\b/i

/**
 * Magias sem linha Defense cujo teste, alvo e dano no lançamento foram lidos na AON e não têm escolha de efeito.
 * Só estas ficam automáticas pelo texto; as demais, inclusive as novas do catálogo, ficam com o mestre.
 */
const TEXT_CHECKED = new Set([
    'aqueous blast', 'scorching blast', 'inkshot', 'flense', 'blinding foam', 'boomerang shot',
    'untwisting iron roots', 'ember doppelgänger', 'shatter mind', 'entreat the many',
])

/**
 * Magias que o catálogo dá como "Will" simples, mas cujo texto tem o dano da salvaguarda básica (Daze: "basic Will";
 * Vision of Death: nada, metade, tudo e dobro). Lidas uma a uma na AON: sem dano que mude por alvo, que só caia depois,
 * que tenha tipo à escolha nem parcela persistente. As outras com o mesmo desenho ficam com o mestre.
 */
const BASIC_CHECKED = new Set([
    'stormburst', 'gritty wheeze', 'boneshaker', 'suffocate', 'forge', 'heaving earth', 'grasp of the deep',
    'whirlpool', 'arctic rift', 'blessed boundary', 'canticle of everlasting grief', 'daze', 'divine decree',
    'floating flame', 'invoke spirits', 'noise blast', 'phantasmagoria', 'phantasmal calamity', 'pummeling rubble',
    'vision of death', 'volcanic eruption', 'touch of undeath', 'clinging ice', 'slime spit', 'blister',
    'chilling spray', 'gale blast', 'rouse skeletons', 'spirit song', 'vampiric maiden', "shadow's web",
    'ancestral touch', 'soul siphon', 'spray of stars', 'brain drain', 'tempest touch', 'thunderburst',
    'grasping grave', "mantis's grasp", 'arcane explosion', 'fearful feast', 'incendiary ashes',
    'accelerated decomposition', 'manifold lives', 'trade death for life', 'buzzing bites', 'ancestral winds',
    "eagle's cry", 'attacked from within', 'channel arrogance', 'telekinetic bombardment', 'blazing fissure',
    'friends to foes', 'geyser', 'gravity wave', 'living terrain', 'metallic meteorite glyph', 'necrotize',
    'painful vibrations', 'shadow army', 'stop heart', 'tornadic gale', 'deathly scream', 'unsettling perspective',
    'agonizing despair', 'sepulchral mask', 'glacial heart', 'boil blood', 'draw ire', 'anathematic reprisal',
    'repelling pulse',
])

/**
 * Exceções conferidas na AON, por nome canônico (Remaster e o nome legado que a mesma entrada substitui).
 * Cada uma tem teste em scripts/check-combat.mjs.
 */
const RULES: Record<string, Partial<CastRule>> = {
    // Player Core pg. 318. Um raio por ação, alvos diferentes, a penalidade sobe só depois de todos.
    'blazing bolt': { family: 'rays', test: 'attack', repeat: false, damage: 'perShot', minTargets: 1, maxTargets: 3 },
    'scorching ray': { family: 'rays', test: 'attack', repeat: false, damage: 'perShot', minTargets: 1, maxTargets: 3 },
    // Player Core pg. 332. Acerta sozinho; dano somado por alvo antes de resistências e fraquezas.
    'force barrage': { family: 'missiles', test: 'auto', repeat: true, damage: 'grouped', minTargets: 1, maxTargets: null },
    'magic missile': { family: 'missiles', test: 'auto', repeat: true, damage: 'grouped', minTargets: 1, maxTargets: null },
    // Player Core pg. 319. Dano rolado uma vez, cada salto depende do anterior; crítico encerra.
    'chain lightning': { family: 'chain', order: 'sequential', minTargets: 1, maxTargets: null },
    // Player Core pg. 330. Um Reflexos por criatura, cada tipo no máximo uma vez.
    'falling stars': { family: 'overlap' },
    // Player Core pg. 335 / 339. Cura o vivo disposto, fere o morto-vivo (ou o inverso).
    heal: { family: 'perTarget', test: 'save', save: 'fortitude', basic: true, damage: 'shared', hasDamage: true },
    harm: { family: 'perTarget', test: 'save', save: 'fortitude', basic: true, damage: 'shared', hasDamage: true },
    // Player Core pg. 387. Acerta sozinho um alvo: um projétil só.
    'force bolt': { family: 'missiles', test: 'auto', repeat: true, damage: 'grouped', minTargets: 1, maxTargets: 1 },
    // O raio cai num inimigo à escolha no lançamento e a cada Sustentar; Reflexos básico dito só no texto.
    'for love, for lightning': { family: 'list', test: 'save', save: 'reflex', basic: true, minTargets: 1, maxTargets: 1, support: 'auto' },
    // O dano extra só vale contra alvo profano (unholy): somar ou não é do mestre.
    'moonlight ray': { family: 'single', test: 'attack', damage: 'perShot', minTargets: 1, maxTargets: 1 },
    // Ataque de magia imobiliza; só quem ficou preso faz a salvaguarda do dano.
    'unbreaking wave containment': { family: 'mixed' },
    // Golpe com a arma e salvaguarda básica no cone, no mesmo efeito.
    'thunderous strike': { family: 'mixed' },
    // Cratera na saída (não básica) e explosão na chegada (básica).
    'proximal shift': { family: 'mixed' },
    // Uma de várias opções a cada lançamento ou Sustentar.
    'dancing fountain': { family: 'mixed' }, 'storm lord': { family: 'mixed' }, 'elemental confluence': { family: 'mixed' },
    'control sand': { family: 'mixed' }, 'transmute rock and mud': { family: 'mixed' }, "ibex's harvest": { family: 'mixed' },
    'phantasmal protagonist': { family: 'mixed' },
    // Cada alvo é atacado ou protegido, à escolha.
    'call the ten': { family: 'perTarget' },
    // Só fere mortos-vivos, ou só criaturas de fogo, dentro da área.
    'hallowed ground': { family: 'perTarget' }, quench: { family: 'perTarget' },
    // 6d10 em vez de 6d6 contra quem tem a vítima nomeada: o dano varia por alvo.
    'remember the lost': { family: 'perTarget' },
    // O dano vem do desabamento, da gema destruída, da explosão do gás ou do Amp ao atravessar alguém.
    earthquake: { family: 'indirect' }, 'shattering gem': { family: 'indirect' }, 'flammable fumes': { family: 'indirect' },
    'ghostly shift': { family: 'indirect' }, 'personal runewell': { family: 'indirect' },
}

/**
 * Lidas na AON, sempre com o mestre. O nome entra aqui quando o texto engana o classificador: sem a leitura a magia
 * fica `pending`. DELAYED fere depois (golpe reforçado, muralha, invocação); COMPLEX fere no lançamento, mas com alvo,
 * tipo ou grau que a ficha não resolve; NO_DAMAGE cita dano sem ferir criatura inimiga.
 */
const DELAYED = new Set([
    "bandit's doom", "blackfinger's blades", 'blazing blade', 'bone flense', 'bonewall bulwark', 'bottle the storm',
    'celestial brand', 'chromatic image', 'chromatic wall', 'clawsong', 'clinging shadows stance', 'corrosive muck',
    'draconic barrage', 'dust storm', 'echoing weapon', 'elemental absorption', 'elemental tempest',
    'elemental zone', 'entropic wheel', 'ephemeral hazards', 'extract poison', 'flame dancer', 'flame wisp',
    'force fling', 'forceful hand', 'fractious echo', 'fulminating impact', 'fungal hyphae', 'ghostly tragedy',
    'glass shield', 'illusory creature', 'infuse vitality', 'iron gut', 'ki cutting sight', 'lashing rope',
    'manifest will', 'mystic beacon', 'necrotic radiation', 'one with the land', 'organsight', 'pollen pods',
    'precious gleam', 'precious metals', 'rebounding barrier', 'serrate', 'shadow illusion', 'shambling horror',
    'share life', 'skeletal lancers', 'spirit object', 'steel fortifications', "sun's fury", 'swallow light',
    'tacky pine sap', 'thrall charge', 'tree of seasons', "trickster's mirrors", 'umbral extraction',
    'umbral mindtheft', 'unblinking flame emblem', 'undertow', 'upheaval', 'vital luminance', 'wall of fire',
    'wall of ice', 'wall of mirrors', 'wall of virtue', 'weapon surge', 'web', 'wild winds stance',
])
const COMPLEX = new Set([
    'blood feast', 'brine dragon bile', 'crystallized vapors', 'diadem of divine radiance', 'doom mark',
    'falling sky', 'fatal aria', 'flurry of claws', 'heat metal', 'horde of underlings', 'impaling briars',
    "nature's enmity", 'pernicious poltergeist', 'pierce the sky', 'power word kill', "ranger's bramble",
    'ravenous darkness', 'retributive pain', 'rusting grasp', 'sea surge', 'sign of conviction', 'signal skyrocket',
    'slashing gust', 'song of the fallen', 'spectral blade', 'spiritual armament', 'spiritual guardian',
    'splinter volley', 'sun blade', 'torturous trauma', 'unseasonable squall', 'weapon of judgment',
    'wrathful storm',
])
const NO_DAMAGE = new Set([
    'blood duplicate', 'cauterize wounds', 'drop dead', 'ethereal jaunt', 'marvelous mount', 'prestidigitation',
    'purging toxins', 'reflective scales', 'return to essence', 'shatter', "spellmaster's ward",
])

export function classifySpell(spell: SpellSource): CastRule {
    const text = spell.text ?? ''
    const traits = spell.traits.map(t => t.toLowerCase())
    const defense = parseDefense(spell.defense)
    const targets = parseTargets(spell.target)
    const damage = hasDamage(text)
    const notes: string[] = []
    const rule: CastRule = {
        family: 'unknown', test: defense.test, save: defense.save, basic: defense.basic,
        minTargets: targets?.min ?? 1, maxTargets: targets ? targets.max : null,
        repeat: false, damage: damage ? 'shared' : 'none', order: 'parallel', hasDamage: damage,
        support: 'pending', notes,
    }
    const heightenTargets = parseHeightenTargets(text)
    if (heightenTargets.length) rule.heightenTargets = heightenTargets
    if (defense.ambiguous) notes.push('defense-text')

    const assisted = (family: CastFamily, note: string): CastRule => {
        rule.family = family
        rule.support = 'assisted'
        notes.push(note)
        return rule
    }
    const key = spell.name.trim().toLowerCase().replace(/’/g, "'")
    const special = RULES[key]
    if (special) {
        Object.assign(rule, special)
        rule.support = special.support ?? (special.family === 'rays' || special.family === 'missiles' ? 'auto' : 'assisted')
        if (special.family === 'rays') rule.damage = 'perShot'
        if (special.family === 'chain') notes.push('chain-condition')
        if (special.family === 'overlap') notes.push('overlap-once')
        if (special.family === 'perTarget') notes.push('target-kind')
        if (special.family === 'missiles') notes.push('group-before-mitigation')
        if (special.family === 'mixed') notes.push('several-effects')
        if (special.family === 'indirect') notes.push('indirect-damage')
        return rule
    }

    // Arrive no lançamento e Depart no fim do turno seguinte, cada um com o próprio teste.
    if (traits.includes('incarnate')) return assisted('mixed', 'arrive-depart')
    // Duas defesas, ou "see text" (Shadow Raid: Reflexos ou Vontade, à escolha do alvo).
    if (defense.ambiguous) return assisted('mixed', 'several-defenses')
    if (DELAYED.has(key)) return assisted('indirect', 'indirect-damage')
    if (COMPLEX.has(key)) return assisted('mixed', 'several-effects')
    if (damage && NO_DAMAGE.has(key)) {
        rule.family = 'utility'
        rule.support = 'none'
        rule.damage = 'none'
        rule.hasDamage = false
        return rule
    }
    if (damage) {
        // Cura o vivo e fere o morto-vivo (Lay on Hands, Heartbolt): como Heal.
        if (/\bliving creature or (?:1 |one )?(?:willing )?undead\b|\bundead creature or (?:1 |one )?(?:willing )?living\b/i.test(spell.target ?? ''))
            return assisted('perTarget', 'target-kind')
        // Forma de combate, garras, corpo em chamas: o dano é dos ataques seguintes.
        if (defense.test === 'none' && (traits.includes('polymorph') || traits.includes('morph') || MINION.test(spell.target ?? '')))
            return assisted('indirect', 'indirect-damage')
        // Só fere depois. Ataque contra a CA fere no lançamento (Rend Magic), e a salvaguarda não básica já fica com o mestre.
        if ((defense.test === 'none' || defense.basic) && !traits.includes('attack') && (!damageNow(text) || traits.includes('contingency')))
            return assisted('indirect', 'indirect-damage')
        // Dano ou tipo sorteado ou lido numa tabela (Rainbow Fumarole, Chthonian Wrath, Prismatic Spray).
        if (/<table/i.test(text)) return assisted('mixed', 'table-effects')
    }
    if (defense.test === 'none' && !traits.includes('attack')) {
        if (!damage) {
            rule.family = 'utility'
            rule.support = 'none'
            return rule
        }
        const checked = TEXT_CHECKED.has(key)
        const save = textSave(text)
        if (save) {
            rule.test = 'save'
            rule.save = save
            rule.basic = true
            rule.family = spell.area || textArea(text) ? 'area' : targets?.creatures ? 'list' : 'unknown'
            if (rule.family === 'area') rule.maxTargets = null
            notes.push('save-in-text')
        } else if (textAttack(text) && (!targets || targets.max === 1)) {
            rule.test = 'attack'
            rule.damage = 'perShot'
            rule.family = 'single'
            rule.maxTargets = 1
            notes.push('attack-in-text')
        } else notes.push('damage-without-defense')
        rule.support = checked && rule.family !== 'unknown' ? 'auto' : rule.family === 'unknown' ? 'pending' : 'assisted'
        return rule
    }
    if (traits.includes('attack') || defense.test === 'attack') {
        rule.test = 'attack'
        rule.damage = damage ? 'perShot' : 'none'
        const one = (targets && targets.max === 1) || (!spell.target && /\b(?:against|at|on) (?:a|one|1) (?:single )?creature\b|\bagainst the target's AC\b/i.test(plain(text)))
        rule.family = one ? 'single' : 'unknown'
        // Ataque com efeito extra além do dano (agarrar, empurrar) fica com o mestre.
        rule.support = one && damage ? 'auto' : one ? 'assisted' : 'pending'
        if (!one) notes.push('attack-targets')
        return rule
    }
    // Salvaguarda. "Will" na linha Defense, mas o texto diz básica (Daze), ou os quatro graus são nada, metade, tudo e
    // dobro (Vision of Death): o dano segue a básica, e as condições de cada grau ficam com o mestre.
    if (!defense.basic && damage && BASIC_CHECKED.has(key) && (textSave(text) === defense.save || basicByDegree(text))) {
        rule.basic = defense.basic = true
        notes.push('basic-in-text')
    }
    if (!defense.basic) {
        rule.family = 'nonBasic'
        rule.support = 'assisted'
        notes.push('degree-effects')
        if (spell.area) rule.maxTargets = null
        return rule
    }
    if (!damage) notes.push('basic-without-damage')
    if (spell.area) {
        rule.family = 'area'
        rule.maxTargets = null
        rule.support = damage ? 'auto' : 'pending'
        notes.push('area-manual')
        if (targets) notes.push('area-and-targets')
        return rule
    }
    if (!targets && textArea(text)) {
        rule.family = 'area'
        rule.maxTargets = null
        rule.support = damage ? 'auto' : 'pending'
        notes.push('area-manual')
        return rule
    }
    if (targets?.creatures || targets?.max === 1) {
        rule.family = 'list'
        // "Any number of living creatures" (Desiccate): sem limite, mas com alvos ditos.
        rule.support = damage ? 'auto' : 'pending'
        return rule
    }
    rule.support = 'pending'
    notes.push('targets-text')
    return rule
}

export interface CastChoice {
    rank: number
    /** Ações gastas (magias de 1 a 3). */
    actions?: number
    /** Disparos da variante (actionVariants: raios do Blazing Bolt, projéteis do Force Barrage). */
    shots?: number
}

export interface CastPlan {
    family: CastFamily
    test: CastRule['test']
    save?: SaveKey
    basic: boolean
    /** Quantos ataques ou projéteis; 1 nas demais. */
    shots: number
    minTargets: number
    maxTargets: number | null
    repeat: boolean
    damageRolls: 'once' | 'perShot' | 'none'
    groupBeforeMitigation: boolean
    order: CastRule['order']
    support: CastSupport
}

/** A regra do catálogo com a escolha da conjuração. */
export function castPlan(rule: CastRule, choice: CastChoice): CastPlan {
    const shots = rule.family === 'rays' || rule.family === 'missiles' ? Math.max(1, choice.shots ?? choice.actions ?? 1) : 1
    let max = rule.maxTargets
    for (const [rank, n] of rule.heightenTargets ?? []) if (choice.rank >= rank) max = Math.max(max ?? 0, n)
    if (rule.family === 'rays') max = Math.min(max ?? shots, shots)
    if (rule.family === 'missiles') max = shots
    return {
        family: rule.family, test: rule.test, save: rule.save, basic: rule.basic, shots,
        minTargets: Math.min(rule.minTargets, max ?? rule.minTargets), maxTargets: max,
        repeat: rule.repeat,
        damageRolls: !rule.hasDamage && rule.family !== 'missiles' ? 'none' : rule.damage === 'perShot' ? 'perShot' : 'once',
        groupBeforeMitigation: rule.damage === 'grouped',
        order: rule.order, support: rule.support,
    }
}

/**
 * Confere uma distribuição de disparos (índice → alvo). Devolve o código do problema ou null.
 * Raios exigem alvos diferentes; projéteis podem repetir; listas e áreas são uma entrada por alvo.
 */
export function checkDistribution(plan: CastPlan, shots: string[]): string | null {
    if (shots.some(id => !id)) return 'unassigned'
    if (shots.length > plan.shots && plan.family !== 'list' && plan.family !== 'area') return 'too-many-shots'
    const distinct = new Set(shots).size
    if (!plan.repeat && distinct !== shots.length) return 'repeated-target'
    if (distinct < plan.minTargets) return 'too-few-targets'
    if (plan.maxTargets != null && distinct > plan.maxTargets) return 'too-many-targets'
    return null
}

/** Force Barrage: soma por alvo antes de qualquer mitigação. */
export function groupByTarget(shots: string[], amounts: number[]): Map<string, number> {
    const out = new Map<string, number>()
    shots.forEach((id, i) => out.set(id, (out.get(id) ?? 0) + (amounts[i] ?? 0)))
    return out
}
