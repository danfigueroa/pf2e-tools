// AON Rules.aspx?ID=3682, Impossible Magic p. 69. Progressão: Classes.aspx?ID=77, Impossible Magic pp. 63–69.
import { canonicalCompanionText as tr, portugueseCompanionText as ptLabel } from './companionText'
import type { CompanionBlock, CompanionOption } from '../../../pathbuilder/companionBlock'
import type { CompanionChoice } from '../types'
import { EIDOLONS, ELEMENT_LANGUAGES, LANGUAGES, MORTAL_SPEAKERS, PUBLISHED_FORMS } from './eidolonData'
import { SKILL_LABEL } from './skills'
import { SKILL_KEYS } from './types'

type Choices = CompanionChoice['choices']
const ATTRIBUTES = ['str', 'dex', 'con', 'int', 'wis', 'cha'] as const
type Attribute = typeof ATTRIBUTES[number]
const attributeLabels = [
    tr('Força', 'Strength'), tr('Destreza', 'Dexterity'), tr('Constituição', 'Constitution'),
    tr('Inteligência', 'Intelligence'), tr('Sabedoria', 'Wisdom'), tr('Carisma', 'Charisma'),
]
const skillAttributes: Record<string, Attribute> = {
    acrobatics: 'dex', arcana: 'int', athletics: 'str', crafting: 'int', deception: 'cha', diplomacy: 'cha',
    intimidation: 'cha', medicine: 'wis', nature: 'wis', occultism: 'int', performance: 'cha',
    religion: 'wis', society: 'int', stealth: 'dex', survival: 'wis', thievery: 'dex',
}
const traditions: Record<string, string> = { arcane: 'arcana', divine: 'religion', occult: 'occultism', primal: 'nature' }
const boostLevels = [5, 10, 15, 20]
const physicalDamage = ['bludgeoning', 'piercing', 'slashing']
const damageLabels = [tr('Contundente', 'Bludgeoning'), tr('Perfurante', 'Piercing'), tr('Cortante', 'Slashing')]
const energyTypes = ['acid', 'cold', 'electricity', 'fire']
const energyLabels = [tr('Ácido', 'Acid'), tr('Frio', 'Cold'), tr('Eletricidade', 'Electricity'), tr('Fogo', 'Fire')]
const DAMAGE_LABEL: Record<string, string> = {
    ...Object.fromEntries(physicalDamage.map((type, i) => [type, damageLabels[i]])), ...Object.fromEntries(energyTypes.map((type, i) => [type, energyLabels[i]])),
    poison: tr('Veneno', 'Poison'), sonic: tr('Sônico', 'Sonic'), spirit: tr('Espírito', 'Spirit'), vitality: tr('Vitalidade', 'Vitality'),
    void: tr('Vácuo', 'Void'), force: tr('Força mágica', 'Force'), mental: tr('Mental', 'Mental'),
}
/** "Force if your eidolon has the arcane trait, spirit if divine, or mental if occult" (Dragon Breath, Impossible Magic pg. 75). */
const BREATH_BY_TRADITION: Record<string, string> = { arcane: 'force', divine: 'spirit', occult: 'mental' }
/** Tipos das defesas do bloco que não são de dano. */
const DEFENSE_LABEL: Record<string, string> = {
    physical: tr('Físico', 'Physical'), critical: tr('Acertos críticos', 'Critical hits'), precision: tr('Precisão', 'Precision'),
    water: tr('Água', 'Water'), area: tr('Dano em área', 'Area damage'),
}
/** Os tipos com o valor, no texto canônico e na tradução; `null` sem nenhum. */
function defenseList(values: Map<string, number>): { pt: string; en: string } | null {
    if (!values.size) return null
    const list = (side: (en: string) => string) => [...values].map(([type, n]) => `${side(DEFENSE_LABEL[type] ?? DAMAGE_LABEL[type]).toLowerCase()} ${n}`).join(', ')
    return { pt: list(ptLabel), en: list((en) => en) }
}

const primaryProfiles: Record<string, { die: number; traits: string[] }> = {
    disarm: { die: 8, traits: ['disarm'] }, nonlethal: { die: 8, traits: ['nonlethal'] },
    shove: { die: 8, traits: ['shove'] }, trip: { die: 8, traits: ['trip'] },
    fatal: { die: 6, traits: ['fatal d10'] }, forceful: { die: 6, traits: ['forceful', 'sweep'] },
    deadly: { die: 6, traits: ['deadly d8', 'finesse'] },
}
const primaryLabels = [
    tr('d8 · Desarmar', 'd8 · Disarm'), tr('d8 · Não letal', 'd8 · Nonlethal'),
    tr('d8 · Empurrar', 'd8 · Shove'), tr('d8 · Derrubar', 'd8 · Trip'),
    tr('d6 · Fatal d10', 'd6 · Fatal d10'), tr('d6 · Poderoso e Varredura', 'd6 · Forceful and Sweep'),
    tr('d6 · Mortal d8 e Acuidade', 'd6 · Deadly d8 and Finesse'),
]

function resolve(type?: string, typeName?: string) {
    const id = Number(type?.match(/^(?:eidolon:)?(?:eidolon-)?(\d+)$/)?.[1])
    const byName = Object.entries(EIDOLONS).find(([, profile]) => profile[1].toLowerCase()
        === (typeName ?? type ?? '').toLowerCase().replace(/ eidolon$/, ''))
    const modernId = id >= 1 && id <= 11 ? id + (id <= 8 ? 14 : 15) : id || Number(byName?.[0])
    const profile = EIDOLONS[modernId]
    return profile && { id: modernId, profile, legacy: id >= 1 && id <= 11 }
}

function valueOf(choices: Choices, key: string): string | undefined {
    const choice = choices[key]
    return choice && 'value' in choice ? choice.value : undefined
}

export function eidolonGrantedSkills(type: string | undefined, choices: Choices, typeName?: string): string[] {
    const entry = resolve(type, typeName)
    if (!entry) return []
    const tradition = entry.legacy ? 'arcane' : valueOf(choices, 'tradition') ?? ''
    return entry.id === 21 && traditions[tradition] ? [...entry.profile[3], traditions[tradition]] : entry.profile[3]
}

/** Traços dos golpes já escolhidos; sem o perfil do primário, não se sabe. */
export function eidolonAttackTraits(choices: Choices, advanced: boolean): Set<string> | undefined {
    const primary = primaryProfiles[valueOf(choices, 'primary') ?? '']
    const extra = advanced ? valueOf(choices, 'advanced-weaponry-trait') : undefined
    return primary && new Set([...primary.traits, 'agile', 'finesse', ...(extra ? [extra] : [])])
}

/** Um idioma mortal comum, à escolha: vira uma vaga a mais. */
export const MORTAL_LANGUAGE = 'mortal'
/** Idiomas que o eidolon ensina; vazio para a Ooze e para o Elemental sem elemento. */
export function eidolonLanguages(type: string | undefined, choices: Choices, typeName?: string): string[] {
    const id = resolve(type, typeName)?.id ?? 0
    const language = MORTAL_SPEAKERS.includes(id) ? MORTAL_LANGUAGE : id === 12 ? ELEMENT_LANGUAGES[valueOf(choices, 'element') ?? ''] : LANGUAGES[id]
    return language ? [language] : []
}

interface EidolonInput {
    type?: string
    typeName?: string
    level: number
    choices: Choices
    skills?: Record<string, number>
    proficiencyWithoutLevel?: boolean
    attackPotency?: number
    strikingDice?: number
    defensePotency?: number
    resilient?: number
    perceptionItemBonus?: number
    skillItemBonuses?: Record<string, number>
    feats?: string[]
    /** Resposta dada em outro lugar antes de o bloco a pedir; vale até o jogador escolher no bloco. */
    defaults?: Record<string, string | undefined>
    /** Talentos do arquétipo Summoner que mudam os números, sem aparecer entre as habilidades. */
    links?: string[]
    archetype?: { fortitude: number; reflex: number; will: number; perception: number; unarmored: number; weaponSpecialization: boolean }
}

export function compileEidolon(input: EidolonInput): { block?: CompanionBlock; options: CompanionOption[]; notes: string[] } {
    const { level, choices, archetype } = input
    const entry = resolve(input.type, input.typeName)
    const options: CompanionOption[] = []
    const notes: string[] = []
    if (!entry) {
        if (input.type) notes.push(tr('O tipo deste eidolon não tem um bloco conferido.', 'This eidolon type has no verified stat block.'))
        return { options, notes }
    }
    const { id, profile, legacy } = entry
    const [, , baseAttributes, , sense, smallAllowed, abilities, legacyForms] = profile
    const selected = (key: string, label: string, values: string[], labels = values, ownDefault?: string) => {
        const answered = input.defaults?.[key]
        const defaultValue = answered && values.includes(answered) ? answered : ownDefault
        options.push({ key, label, values: values.map((value, index) => ({ value, label: labels[index] })), required: defaultValue === undefined, defaultValue })
        const current = valueOf(choices, key)
        return current && values.includes(current) ? current : defaultValue
    }
    const form = legacy && legacyForms
        ? selected('form', tr('Forma', 'Form'), legacyForms.map(([name]) => name))
        : selected('form', tr('Atributo-chave', 'Key attribute'), ['str', 'dex'], attributeLabels)
    const initial = legacy && legacyForms
        ? legacyForms.find(([name]) => name === form)?.slice(1) as number[] | undefined
        : form && PUBLISHED_FORMS[id]?.[form] || form && [form === 'str' ? 4 : 2, form === 'dex' ? 4 : 2, ...baseAttributes]
    const size = smallAllowed
        ? selected('size', tr('Tamanho', 'Size'), ['medium', 'small'], [tr('Médio', 'Medium'), tr('Pequeno', 'Small')], 'medium')
        : 'medium'
    const dragon = id === 21 && !legacy
    const dragonTradition = dragon ?
        selected('tradition', tr('Tradição do dragão', 'Dragon tradition'), Object.keys(traditions), [
            tr('Arcana', 'Arcane'), tr('Divina', 'Divine'), tr('Oculta', 'Occult'), tr('Primal', 'Primal'),
        ]) : undefined
    const element = id === 12 ? selected('element', tr('Núcleo elemental', 'Elemental Core'), ['air', 'earth', 'fire', 'metal', 'water', 'wood'], [
        tr('Ar', 'Air'), tr('Terra', 'Earth'), tr('Fogo', 'Fire'), tr('Metal', 'Metal'), tr('Água', 'Water'), tr('Madeira', 'Wood'),
    ]) : undefined
    const strikeNames = [tr('Golpe primário', 'Primary Strike'), tr('Golpe secundário', 'Secondary Strike')]
    const attackKeys = ['primary', 'secondary']
    const primary = selected('primary', tr('Perfil do golpe primário', 'Primary Strike profile'), Object.keys(primaryProfiles), primaryLabels)
    const chosenDamage = attackKeys.map((key, index) => selected(`${key}-damage`, strikeNames[index], physicalDamage, damageLabels))
    const activeFeats = new Set([...(input.feats ?? []), ...(input.links ?? [])].map((feat) => feat.toLowerCase().replace('’', "'")))
    const has = (name: string) => activeFeats.has(name.toLowerCase())
    const hasInitial = !archetype || has('Initial Eidolon Ability')
    // Evoluções permanentes e escolhas que afetam o bloco (Impossible Magic pp. 78–85).
    const advancedAttack = has('Advanced Weaponry') ? selected('advanced-weaponry-attack',
        tr('Golpe de Armamento Avançado', 'Advanced Weaponry Strike'), attackKeys, strikeNames) : undefined
    const advancedTrait = has('Advanced Weaponry') ? selected('advanced-weaponry-trait',
        tr('Traço de Armamento Avançado', 'Advanced Weaponry trait'),
        ['disarm', 'grapple', 'nonlethal', 'shove', 'trip', 'versatile b', 'versatile p', 'versatile s'],
        [tr('Desarmar', 'Disarm'), tr('Agarrar', 'Grapple'), tr('Não letal', 'Nonlethal'), tr('Empurrar', 'Shove'),
            tr('Derrubar', 'Trip'), tr('Versátil C', 'Versatile B'), tr('Versátil P', 'Versatile P'), tr('Versátil Cte', 'Versatile S')]) : undefined
    const energyAttack = has('Energy Heart') ? selected('energy-heart-attack',
        tr('Golpe de Coração de Energia', 'Energy Heart Strike'), attackKeys, strikeNames) : undefined
    const energy = has('Energy Heart') ? selected('energy-heart-type', tr('Energia de Coração de Energia', 'Energy Heart damage'),
        energyTypes, energyLabels) : undefined
    const dualEnergy = has('Dual Energy Heart') && energy ? selected('dual-energy-heart-type',
        tr('Segunda energia de Coração de Energia Duplo', 'Dual Energy Heart’s second damage type'),
        energyTypes.filter((type) => type !== energy), energyLabels.filter((_, index) => energyTypes[index] !== energy)) : undefined
    const rangedDamage = has('Ranged Combatant') ? selected('ranged-damage', tr('Dano do golpe à distância', 'Ranged Strike damage'),
        [...physicalDamage, ...energyTypes, 'spirit', 'vitality', 'void'],
        [...damageLabels, ...energyLabels, tr('Espírito', 'Spirit'), tr('Vitalidade', 'Vitality'), tr('Vácuo', 'Void')]) : undefined
    const dualStudy = has('Dual Studies') ? selected('dual-studies-skill', tr('Perícia do eidolon em Estudos Duplos', 'Eidolon skill from Dual Studies'),
        [...SKILL_KEYS], SKILL_KEYS.map((skill) => SKILL_LABEL[skill])) : undefined
    const typed = (key: string, label: string, types: string[]) => selected(key, label, types, types.map((type) => DAMAGE_LABEL[type]))
    const breathArea = dragon && hasInitial ? selected('dragon-breath-area', tr('Área do Dragon Breath', 'Dragon Breath area'), ['line', 'cone'],
        [tr('Linha de 60 pés', '60-foot line'), tr('Cone de 30 pés', '30-foot cone')]) : undefined
    const breathDamage = dragon && hasInitial ? typed('dragon-breath-damage', tr('Dano do Dragon Breath', 'Dragon Breath damage'), [
        ...energyTypes, 'piercing', 'poison', 'void', ...(BREATH_BY_TRADITION[dragonTradition ?? ''] ? [BREATH_BY_TRADITION[dragonTradition!]] : [])]) : undefined
    const wrath = has("Eidolon's Wrath") ? typed('eidolons-wrath-damage', tr('Dano do eidolon’s wrath', 'Eidolon’s wrath damage'),
        [...energyTypes, 'sonic', 'spirit', 'vitality', 'void']) : undefined
    const hasVersatile = hasInitial && (element === 'metal' || (id === 19 && !legacy))
    const versatileAttack = hasVersatile ? selected('versatile-attack', tr('Golpe versátil da habilidade inicial', 'Initial ability’s versatile Strike'), attackKeys, strikeNames) : undefined
    const versatileDamage = hasVersatile ? selected('versatile-damage', tr('Dano versátil da habilidade inicial', 'Initial ability’s versatile damage'),
        physicalDamage, damageLabels) : undefined
    const boosts = boostLevels.filter((milestone) => level >= milestone).map((milestone) => {
        const key = `boosts-${milestone}`
        options.push({ key, label: tr(`Aumentos do nível ${milestone}`, `Level ${milestone} boosts`), required: true, multi: true, count: 4,
            values: ATTRIBUTES.map((attribute, index) => ({ value: attribute, label: attributeLabels[index] })) })
        const choice = choices[key]
        return choice && 'boosts' in choice ? [...new Set(choice.boosts)].filter((attr) => ATTRIBUTES.includes(attr)).slice(0, 4) : []
    })
    const transcendence = level >= 17 && !archetype ? selected('transcendence', tr('Atributo da transcendência', 'Transcendence attribute'),
        [...ATTRIBUTES], attributeLabels) as Attribute | undefined : undefined
    if (!initial) return { options, notes }

    const attributes = Object.fromEntries(ATTRIBUTES.map((attr, index) => [attr, initial[index]])) as Record<Attribute, number>
    const strengthForm = attributes.str === 4
    if (archetype && level < 5) attributes[strengthForm ? 'str' : 'dex']--
    const partial = new Set<Attribute>()
    for (const [index, milestone] of boosts.entries()) {
        if (index === 3 && transcendence) attributes[transcendence]++
        for (const attr of milestone) {
            if (attributes[attr] < 4 || partial.delete(attr)) attributes[attr]++
            else partial.add(attr)
        }
    }
    if (transcendence && level < 20) attributes[transcendence]++

    const proficiency = (rank: number) => 2 * rank + (rank && !input.proficiencyWithoutLevel ? level : 0)
    const expertCombat = has('Expert Combat Eidolon')
    const attackRank = archetype ? (expertCombat ? 2 : 1) : level >= 13 ? 3 : level >= 5 ? 2 : 1
    const defenseRank = archetype ? (expertCombat && archetype.unarmored >= 2 ? 2 : 1) : level >= 19 ? 3 : level >= 11 ? 2 : 1
    const specialization = archetype ? (expertCombat && archetype.weaponSpecialization ? attackRank : 0)
        : level >= 15 ? 2 * attackRank : level >= 7 ? attackRank : 0
    const dexCap = strengthForm ? 3 : 4
    const inherentAc = strengthForm ? 2 : 1
    const ac = 10 + proficiency(defenseRank) + Math.min(dexCap, attributes.dex) + inherentAc + (input.defensePotency ?? 0)
    const saving = (rank: number, attr: Attribute) => proficiency(rank) + attributes[attr] + (input.resilient ?? 0)
    const features = [
        ...(hasInitial ? [abilities[0]] : []),
        ...(!archetype && level >= 7 ? [abilities[1]] : []),
        ...(!archetype && level >= 17 ? [abilities[2]] : []),
        ...(input.feats ?? []),
    ]
    const speeds: Record<string, number> = { land: id === 23 ? 20 : element === 'water' && hasInitial && !has('Amphibious Form') ? 15 : 25 }
    if (has('Alacritous Action')) speeds.land += 10
    const amphibious = (element === 'water' && hasInitial) || has('Amphibious Form')
    if (amphibious) speeds.swim = Math.min(speeds.land, 25)
    if (element === 'water' && hasInitial) speeds.swim = 25
    if (has('Burrowing Form')) speeds.burrow = 15
    if (has('Airborne Form')) speeds.fly = speeds.land
    if (has('Glider Form') && !has('Airborne Form')) {
        features.push(tr('Planar: até 25 pés à frente e 5 pés de descida por ação.', 'Glide: up to 25 feet forward and 5 feet down per action.'))
    }
    if (has('Climbing Form')) notes.push(tr('Confira a velocidade de escalada concedida pela regra, que precisa de revisão no bloco.',
        'Check the climbing Speed granted by the rule, which needs review in the block.'))
    if (has('Skilled Partner') || has('Magical Understudy') || has('Magical Adept') || has('Magical Master')) {
        notes.push(tr('As escolhas de talentos de perícia e magias do eidolon são consultadas nas evoluções correspondentes.',
            'Use the relevant evolutions to look up the eidolon’s skill feat and spell choices.'))
    }
    if (id === 13 && hasInitial) features.push(tr('Forma dispersa: aumenta um tamanho e perde os Golpes.',
        'Dispersed form: increases one size category and loses Strikes.'))
    if (hasInitial && !legacy && id === 15) features.push(tr('Golpes: +1 de espírito contra alvos profanos ou com fraqueza a sagrado.',
        'Strikes: +1 spirit against unholy targets or creatures with weakness to holy.'))
    if (hasInitial && !legacy && id === 19) features.push(tr('Golpes: +1 de espírito contra alvos sagrados ou com fraqueza a profano.',
        'Strikes: +1 spirit against holy targets or creatures with weakness to unholy.'))
    if (hasInitial && id === 25) features.push(tr('Golpes: toque fantasma, +1 de vácuo contra vivos e +1 de vitalidade contra mortos-vivos.',
        'Strikes: ghost touch, +1 void against living creatures, and +1 vitality against undead.'))
    // Dragon Breath (Impossible Magic pg. 75): 1d6, mais 1d6 no 3º nível e a cada dois; Empower Breath (17º) dobra dados e área.
    if (breathArea && breathDamage) {
        const dice = Math.floor((level + 1) / 2), en = DAMAGE_LABEL[breathDamage], line = breathArea === 'line'
        features.push(tr(`Dragon Breath: ${dice}d6 de ${ptLabel(en).toLowerCase()} em ${line ? 'linha de 60 pés' : 'cone de 30 pés'}, Reflexos básico; recarrega em 1d4 rodadas.`,
            `Dragon Breath: ${dice}d6 ${en.toLowerCase()} in a ${line ? '60-foot line' : '30-foot cone'}, basic Reflex; recharges in 1d4 rounds.`))
    }
    if (wrath) features.push(tr(`Eidolon’s wrath: dano de ${ptLabel(DAMAGE_LABEL[wrath]).toLowerCase()}.`, `Eidolon’s wrath: ${DAMAGE_LABEL[wrath].toLowerCase()} damage.`))
    // Defesas que não cabem nos números do bloco (Impossible Magic pp. 76, 78, 80, 82 e 84; Rage of Elements pg. 38; Battlecry! pg. 72).
    const half = Math.max(1, Math.floor(level / 2))
    const resistances = new Map<string, number>(), weaknesses = new Map<string, number>()
    const resist = (type: string, n: number) => resistances.set(type, Math.max(n, resistances.get(type) ?? 0))
    if (hasInitial && id === 23) for (const type of ['acid', 'critical', 'precision']) resist(type, half)
    if (hasInitial && element === 'fire') {
        resist('fire', half)
        for (const type of ['cold', 'water']) weaknesses.set(type, half)
    }
    if (hasInitial && id === 13) weaknesses.set('area', level)
    for (const type of [energy, dualEnergy]) if (type) resist(type, has('Energy Resistance') ? level : half)
    if (has('Resilient Shell')) resist('physical', level >= 17 ? 6 : 5)
    const resisted = defenseList(resistances), weak = defenseList(weaknesses)
    if (resisted) features.push(tr(`Resistências: ${resisted.pt}.`, `Resistances: ${resisted.en}.`))
    if (weak) features.push(tr(`Fraquezas: ${weak.pt}.`, `Weaknesses: ${weak.en}.`))
    if (has('Spell-Repelling Form')) features.push(tr('Salvaguardas contra magia: +1 de status.', 'Saving throws against magic: +1 status.'))
    if (has('Towering Size') || has('Hulking Size')) {
        const reach = has('Towering Size') ? 15 : 10
        features.push(tr(`Alcance de ${reach} pés.`, `Reach ${reach} feet.`))
    }
    const initialStrikeTraits = [
        ...(element && hasInitial ? [element] : []),
        ...(hasInitial && !legacy && id === 15 ? ['holy'] : []),
        ...(hasInitial && !legacy && id === 19 ? ['unholy'] : []),
    ]
    const senses = [sense]
    // "Low-light vision and darkvision, as well as scent as an imprecise sense with a range of 30 feet" (Impossible Magic pg. 78).
    if (has('Expanded Senses')) senses.push(...['low-light vision', 'darkvision'].filter((s) => s !== sense), tr('Faro (impreciso) 30 pés', 'Scent (imprecise) 30 feet'))
    if (has('Vibration Sense')) {
        senses.push(tr('Sentido sísmico (impreciso) 30 pés', 'Tremorsense (imprecise) 30 feet'))
        if (amphibious) senses.push(tr('Sentido de ondas (impreciso) 30 pés', 'Wavesense (imprecise) 30 feet'))
    }
    const ranks = { ...input.skills }
    for (const skill of eidolonGrantedSkills(input.type, choices, input.typeName)) ranks[skill] = Math.max(1, ranks[skill] ?? 0)
    if (dualStudy) ranks[dualStudy] = Math.max(level >= 7 ? 2 : 1, ranks[dualStudy] ?? 0)
    const skills = Object.fromEntries(Object.entries(ranks).map(([skill, rank]) => [
        skill, proficiency(rank) + attributes[skillAttributes[skill] ?? 'int'] + (input.skillItemBonuses?.[skill] ?? 0),
    ]))
    const strikeProfiles = [primary ? primaryProfiles[primary] : undefined, { die: 6, traits: ['agile', 'finesse'] }]
    const strikes = strikeProfiles.flatMap((strike, index) => {
        const chosenType = energyAttack === attackKeys[index] && energy ? energy : chosenDamage[index]
        if (!strike || !chosenType) return []
        const traits = new Set(strike.traits)
        if (advancedAttack === attackKeys[index] && advancedTrait) traits.add(advancedTrait)
        if (energyAttack === attackKeys[index] && dualEnergy) traits.add(`versatile ${dualEnergy}`)
        initialStrikeTraits.forEach((trait) => traits.add(trait))
        if (versatileAttack === attackKeys[index] && versatileDamage && versatileDamage !== chosenType && physicalDamage.includes(chosenType)) {
            traits.add(`versatile ${versatileDamage[0]}`)
        }
        if ((id === 23 || id === 24) && !archetype && level >= 7) traits.add('reach')
        const modifier = attributes.str + specialization
        const extraFire = element === 'fire' && hasInitial ? ' + 1 fire' : ''
        const attack = proficiency(attackRank) + (input.attackPotency ?? 0)
            + (traits.has('finesse') ? Math.max(attributes.str, attributes.dex) : attributes.str)
        return [{ name: strikeNames[index], attack,
            damage: `${input.strikingDice ?? 1}d${strike.die}${modifier ? (modifier > 0 ? '+' : '') + modifier : ''} ${chosenType}${extraFire}`,
            traits: [...traits] }]
    })
    if (rangedDamage) {
        const strength = attributes.str
        const modifier = (strength < 0 ? strength : Math.floor(strength / 2)) + specialization
        strikes.push({
            name: tr('Golpe à distância', 'Ranged Strike'),
            attack: proficiency(attackRank) + (input.attackPotency ?? 0) + attributes.dex,
            damage: `${input.strikingDice ?? 1}d4${modifier ? (modifier > 0 ? '+' : '') + modifier : ''} ${rangedDamage}`,
            traits: ['magical', 'propulsive', 'range increment 30 feet', ...initialStrikeTraits],
        })
    }
    return { options, notes, block: {
        ac, perception: proficiency(archetype?.perception ?? (level >= 3 ? 2 : 1)) + attributes.wis
            + (input.perceptionItemBonus ?? 0) + (has('Ever-Vigilant Senses') ? 2 : 0),
        fortitude: saving(archetype?.fortitude ?? (level >= 11 ? 3 : 2), 'con'),
        reflex: saving(archetype?.reflex ?? (level >= 9 ? 2 : 1), 'dex'),
        will: saving(archetype?.will ?? (level >= 15 ? 3 : 2), 'wis'),
        strikes, skills, speeds, abilities: attributes, features, senses,
        size: has('Towering Size') ? 'huge' : has('Hulking Size') ? 'large' : size,
    } }
}
