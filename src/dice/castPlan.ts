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

const hasDamage = (text: string) => /\b\d+d\d+(?:\s*\+\s*\d+)?\s+(?:\w+\s+){0,3}damage\b|\bdeals? (?:\w+\s+){0,3}damage\b/i.test(text)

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
}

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

    const special = RULES[spell.name.trim().toLowerCase()]
    if (special) {
        Object.assign(rule, special)
        rule.support = special.family === 'rays' || special.family === 'missiles' ? 'auto' : 'assisted'
        if (special.family === 'rays') rule.damage = 'perShot'
        if (special.family === 'chain') notes.push('chain-condition')
        if (special.family === 'overlap') notes.push('overlap-once')
        if (special.family === 'perTarget') notes.push('target-kind')
        if (special.family === 'missiles') notes.push('group-before-mitigation')
        return rule
    }

    if (defense.ambiguous) {
        rule.family = 'mixed'
        rule.support = damage ? 'pending' : 'assisted'
        return rule
    }
    if (defense.test === 'none' && !traits.includes('attack')) {
        rule.family = damage ? 'unknown' : 'utility'
        rule.support = damage ? 'pending' : 'none'
        if (damage) notes.push('damage-without-defense')
        return rule
    }
    if (traits.includes('attack') || defense.test === 'attack') {
        rule.test = 'attack'
        rule.damage = damage ? 'perShot' : 'none'
        const one = targets && targets.max === 1
        rule.family = one ? 'single' : 'unknown'
        // Ataque com efeito extra além do dano (agarrar, empurrar) fica com o mestre.
        rule.support = one && damage ? 'auto' : one ? 'assisted' : 'pending'
        if (!one) notes.push('attack-targets')
        return rule
    }
    // Salvaguarda.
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
    if (targets?.creatures || targets?.max === 1) {
        rule.family = 'list'
        rule.support = damage ? 'auto' : 'pending'
        if (rule.maxTargets == null) rule.support = 'pending'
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
