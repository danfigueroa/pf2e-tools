import { canonicalCompanionText as tr } from './companionText'
import type { CompanionBlock, CompanionOption } from '../../../pathbuilder/companionBlock'
import type { CompanionChoice } from '../types'

export type ConstructStage = 'prototype' | 'advanced' | 'incredible' | 'paragon'
export type ConstructModificationTier = 'initial' | 'breakthrough' | 'revolutionary' | 'manifold'

// Guns & Gears (Remastered) pp. 25–30, 33. Some catalog records use the full companion type in the title.
export function constructStage(sources: readonly string[]): ConstructStage {
    const has = (pattern: RegExp) => sources.some((name) => pattern.test(name))
    if (!has(/^advanced (construct )?companion$/i)) return 'prototype'
    if (!has(/^incredible (construct )?companion$/i)) return 'advanced'
    return has(/^paragon (construct )?companion$/i) ? 'paragon' : 'incredible'
}

const entry = (value: string, label: string) => ({ value, label })

// Guns & Gears (Remastered) p. 17, AON Innovations.aspx?ID=2.
const mods = {
    initial: [
        entry('mobility', tr('Mobilidade acelerada', 'Accelerated Mobility')),
        entry('amphibious', tr('Construção anfíbia', 'Amphibious Construction')),
        entry('increased-size', tr('Tamanho aumentado', 'Increased Size')),
        entry('dexterity', tr('Destreza manual', 'Manual Dexterity')),
        entry('launcher', tr('Lançador de projéteis', 'Projectile Launcher')),
        entry('sensory', tr('Conjunto sensorial', 'Sensory Array')),
        entry('wonder', tr('Engrenagens maravilhosas', 'Wonder Gears')),
    ],
    breakthrough: [
        entry('weaponry', tr('Armamento avançado', 'Advanced Weaponry')),
        entry('antimagic', tr('Construção antimagia', 'Antimagic Construction')),
        entry('climbing', tr('Membros escaladores', 'Climbing Limbs')),
        entry('durable', tr('Construção durável', 'Durable Construction')),
        entry('marvelous', tr('Engrenagens extraordinárias', 'Marvelous Gears')),
        entry('turret', tr('Configuração de torre', 'Turret Configuration')),
    ],
    revolutionary: [
        entry('flight', tr('Chassi de voo', 'Flight Chassis')),
        entry('miracle', tr('Engrenagens milagrosas', 'Miracle Gears')),
        entry('resistant', tr('Revestimento resistente', 'Resistant Coating')),
        entry('runic', tr('Pedra-chave rúnica', 'Runic Keystone')),
        entry('wall', tr('Configuração de muralha', 'Wall Configuration')),
    ],
}
const modLabels = {
    initial: tr('Modificação inicial', 'Initial modification'),
    manifold: tr('Modificação inicial adicional', 'Additional initial modification'),
    breakthrough: tr('Modificação de avanço', 'Breakthrough modification'),
    revolutionary: tr('Modificação revolucionária', 'Revolutionary modification'),
}
const mentalSkills = [
    entry('Arcana', tr('Arcanismo', 'Arcana')),
    entry('Crafting', tr('Manufatura', 'Crafting')),
    entry('Deception', tr('Dissimulação', 'Deception')),
    entry('Diplomacy', tr('Diplomacia', 'Diplomacy')),
    entry('Intimidation', tr('Intimidação', 'Intimidation')),
    entry('Occultism', tr('Ocultismo', 'Occultism')),
    entry('Performance', tr('Performance', 'Performance')),
    entry('Society', tr('Sociedade', 'Society')),
]
const weaponMods = [
    entry('blunt', tr('Tiro contundente', 'Blunt Shot')),
    entry('entangling', tr('Forma enredante', 'Entangling Form')),
    entry('hampering', tr('Espinhos limitantes', 'Hampering Spikes')),
    entry('hefty', tr('Composição pesada', 'Hefty Composition')),
    entry('modular', tr('Cabeça modular', 'Modular Head')),
    entry('pacification', tr('Ferramentas de pacificação', 'Pacification Tools')),
    entry('razor', tr('Pontas cortantes', 'Razor Prongs')),
    entry('segmented', tr('Estrutura segmentada', 'Segmented Frame')),
]

// Guns & Gears (Remastered) pp. 32–33, AON Rules.aspx?ID=1602, 1612–1614.
export function computeConstruct(level: number, stage: ConstructStage, choice: CompanionChoice,
    modificationTiers: readonly ConstructModificationTier[] = [], offensiveBoost = false,
): { block: CompanionBlock; options: CompanionOption[]; notes?: string[] } {
    const options: CompanionOption[] = []
    const notes: string[] = []
    const selected = new Set<string>()
    const features: string[] = []
    const read = (key: string) => {
        const saved = choice.choices[key]
        return saved && 'value' in saved ? saved.value : undefined
    }
    const pick = (key: string, label: string, values: CompanionOption['values']) => {
        options.push({ key, label, values, required: true })
        return values.find(({ value }) => value === read(key))?.value
    }
    const advanced = stage !== 'prototype'
    const incredible = stage === 'incredible' || stage === 'paragon'
    const paragon = stage === 'paragon'
    for (const tier of ['initial', 'manifold', 'breakthrough', 'revolutionary'] as const) {
        if (!modificationTiers.includes(tier)) continue
        const available = (mod: string) => {
            if (mod === 'marvelous') return selected.has('wonder')
            if (mod === 'turret') return selected.has('launcher')
            if (mod === 'miracle') return selected.has('marvelous')
            return true
        }
        // Guns & Gears (Remastered) pp. 19–20: a higher-tier slot can take a lower-tier modification.
        const offered = [
            ...mods.initial, ...(tier === 'initial' || tier === 'manifold' ? [] : mods.breakthrough),
            ...(tier === 'revolutionary' ? mods.revolutionary : []),
        ]
        const values = offered.filter(({ value }) => available(value) && !selected.has(value))
        const key = 'construct-' + tier
        const saved = read(key)
        if (saved && !available(saved)) notes.push(tr('Uma modificação guardada tem um pré-requisito pendente.',
            'A saved modification has an unmet prerequisite.'))
        const value = pick(key, modLabels[tier], values)
        if (value) {
            selected.add(value)
            features.push(values.find((mod) => mod.value === value)!.label)
        }
    }
    const has = (value: string) => selected.has(value)
    const sizes = [entry('small', tr('Pequeno', 'Small')), entry('medium', tr('Médio', 'Medium'))]
    if (advanced) sizes.push(entry('large', tr('Grande', 'Large')))
    const size = has('increased-size') ? 'large' : pick('construct-size', tr('Tamanho', 'Size'), sizes)
    const damage = [
        entry('bludgeoning', tr('Contundente', 'Bludgeoning')),
        entry('piercing', tr('Perfurante', 'Piercing')),
        entry('slashing', tr('Cortante', 'Slashing')),
    ]
    // Guns & Gears (Remastered) p. 19: the innovation's Strikes gain 1d6 in the chosen type.
    const boostTypes = [
        entry('cold', tr('Frio', 'Cold')), entry('fire', tr('Fogo', 'Fire')),
        entry('electricity', tr('Eletricidade', 'Electricity')), ...damage, entry('acid', tr('Ácido', 'Acid')),
    ]
    const boost = offensiveBoost && pick('construct-offensive-boost', tr('Impulso ofensivo', 'Offensive Boost'), boostTypes)
    const agile = pick('construct-agile-damage', tr('Dano do golpe ágil', 'Agile Strike damage'), damage.slice(1))
    const ranged = has('launcher')
        ? pick('construct-launcher-damage', tr('Dano do lançador', 'Launcher damage'), damage.slice(0, 2))
        : undefined
    const increase = Number(advanced) + 2 * Number(incredible) + Number(paragon)
    const str = 3 + increase
    const dex = 3 + increase
    const con = 2 + increase
    const wis = 1 + increase
    const int = has('miracle') ? -2 : -4
    const rank = (degree: number) => level + degree * 2
    const defense = rank(paragon ? 2 : 1)
    const saves = rank(paragon ? 3 : advanced ? 2 : 1)
    const physicalSkill = rank(paragon ? 3 : incredible ? 2 : 1)
    const skills: Record<string, number> = { Acrobatics: physicalSkill + dex, Athletics: physicalSkill + str }
    if (advanced || has('wonder')) {
        const degree = 1 + Number(advanced && has('wonder')) + Number(has('marvelous'))
            + Number(has('marvelous') && modificationTiers.includes('revolutionary'))
        skills.Intimidation = rank(degree)
        skills.Stealth = rank(degree) + dex
        skills.Survival = rank(degree) + wis
    }
    if (has('miracle')) {
        const label = tr('Perícia lendária', 'Legendary skill')
        const first = pick('construct-miracle-skill-1', label, mentalSkills)
        const second = pick('construct-miracle-skill-2', label, mentalSkills.filter(({ value }) => value !== first))
        for (const skill of [first, second]) {
            if (skill) skills[skill] = rank(4) + (['Deception', 'Diplomacy', 'Intimidation', 'Performance'].includes(skill) ? 0 : int)
        }
        features.push(tr('Pode usar ações que exigem maior Inteligência e aprende um idioma conhecido pelo inventor.',
            'Can use actions that require greater Intelligence and learns a language known by the inventor.'))
    }
    const speeds: Record<string, number> = { land: has('mobility') ? 40 : 25 }
    if (has('amphibious')) speeds.swim = 25
    if (has('climbing')) speeds.climb = Math.floor(speeds.land / 2)
    if (has('flight')) speeds.fly = 25
    const numDice = paragon ? 3 : advanced ? 2 : 1
    const extra = paragon ? 4 : incredible ? 2 : 0
    const attackType = (type: string | undefined) => damage.find(({ value }) => value === type)?.label ?? ''
    const strike = (name: string, die: number, bonus: number, attribute: number, type: string | undefined, traits: string[]) => ({
        name, attack: defense + attribute, damage: (`${numDice}d${die}+${bonus + extra} ${attackType(type)}`
            + (boost ? ` + 1d6 ${boostTypes.find(({ value }) => value === boost)?.label}` : '')).trim(),
        traits: [...traits, ...(incredible ? ['magical'] : [])],
    })
    const strikeTypes = [
        entry('heavy', tr('Golpe contundente', 'Bludgeoning Strike')),
        entry('agile', tr('Golpe ágil', 'Agile Strike')),
        entry('launcher', tr('Lançador de projéteis', 'Projectile Launcher')),
    ]
    const strikes = [
        strike(strikeTypes[0].label, 8, str, str, 'bludgeoning', []),
        strike(strikeTypes[1].label, 6, str, Math.max(str, dex), agile, ['agile', 'finesse']),
    ]
    if (has('launcher')) {
        strikes.push(strike(strikeTypes[2].label, 4, Math.floor(str / 2), dex, ranged, ['propulsive', 'range increment 30 feet']))
        if (has('turret')) strikes.push(strike(tr('Lançador em modo torre', 'Launcher in turret form'), 6, Math.floor(str / 2),
            dex, ranged, ['propulsive', 'range increment 60 feet']))
    }
    if (has('weaponry')) {
        const target = pick('construct-weaponry-target', tr('Golpe a modificar', 'Strike to modify'),
            has('launcher') ? strikeTypes : strikeTypes.slice(0, 2))
        const modification = target && pick('construct-weaponry-mod', tr('Modificação de arma', 'Weapon modification'),
            weaponMods.filter(({ value }) => target === 'launcher' ? ['blunt', 'modular', 'segmented'].includes(value) : value !== 'blunt'))
        const versatile = (value: string, primary: string | undefined) => {
            const alternate = value === primary ? pick('construct-weaponry-versatile', tr('Dano versátil', 'Versatile damage'),
                damage.filter((option) => option.value !== primary)) : value
            return alternate ? ['versatile ' + alternate[0].toUpperCase()] : []
        }
        const traits = (primary: string | undefined) => {
            switch (modification) {
                case 'blunt': return ['concussive', 'ranged trip']
                case 'entangling': return ['disarm', 'grapple', 'trip']
                case 'hampering': return ['hampering', 'trip', ...versatile('piercing', primary)]
                case 'hefty': return ['shove', 'razing', ...versatile('bludgeoning', primary)]
                case 'modular':
                case 'segmented': return ['modular']
                case 'pacification': return ['disarm', 'hampering', 'nonlethal']
                case 'razor': return ['tearing', 'trip', ...versatile('slashing', primary)]
                default: return []
            }
        }
        if (target === 'heavy') strikes[0].traits.push(...traits('bludgeoning'))
        if (target === 'agile') strikes[1].traits.push(...traits(agile))
        if (target === 'launcher') {
            const applied = traits(ranged)
            for (const line of strikes.slice(2)) line.traits.push(...applied)
        }
    }
    if (has('antimagic')) features.push(tr('+2 de circunstância na CA e nas salvaguardas contra magias.',
        '+2 circumstance bonus to AC and saves against spells.'))
    if (has('dexterity')) features.push(tr('Pode realizar ações de manipulação com até dois membros.',
        'Can use up to two limbs to perform manipulate actions.'))
    const senses = [
        tr('Visão precisa', 'Precise vision'), tr('Audição imprecisa', 'Imprecise hearing'), tr('Tato vago', 'Vague touch'),
    ]
    if (has('sensory')) senses.push(tr('Visão na penumbra', 'Low-light vision'), tr('Visão no escuro', 'Darkvision'),
        tr('Percepção sísmica imprecisa a 30 pés', 'Imprecise tremorsense 30 feet'))
    if (modificationTiers.includes('initial')) features.push(tr(
        'Ao Comandar o Construto, pode gastar duas ações para conceder três. A inovação compartilha os efeitos de Sobrecarga.',
        'When you Command a Construct, you can spend two actions to grant three. The innovation shares your Overdrive effects.'))
    if (has('resistant')) features.push(tr('Resistência 5 a todo dano, exceto adamante.', 'Resistance 5 to all damage except adamantine.'))
    if (has('runic')) notes.push(tr('Pedra-chave rúnica: aplique os efeitos da runa de propriedade na mesa.',
        'Runic Keystone: apply the property rune effects at the table.'))
    if (has('turret')) features.push(tr('Transformar em torre, ou voltar, custa uma ação de manipulação. Em modo torre, fica imobilizado.',
        'Transforming into or out of turret form costs one manipulate action. In turret form it is immobilized.'))
    if (has('wall')) features.push(tr('Modo muralha: duas ações de manipulação para transformar, desprevenido e –2 de estado na CA.',
        'Wall form: two manipulate actions to transform, off-guard and –2 status penalty to AC.'))
    features.push(tr(
        'Imune a sangramento, efeitos de morte, doença, condenado, drenado, fatigado, cura, ataques não letais, paralisado, veneno, enjoado, inconsciente, vitalidade e vazio.',
        'Immune to bleed, death effects, disease, doomed, drained, fatigued, healing, nonlethal attacks, paralyzed, poison, sickened, unconscious, vitality, and void.'))
    return {
        block: {
            ac: 10 + defense + dex,
            hp: 10 + level * (6 + con + Number(has('durable'))),
            perception: saves + wis, fortitude: saves + con, reflex: saves + dex, will: saves + wis,
            size, senses, strikes, skills, speeds, abilities: { str, dex, con, int, wis, cha: 0 }, features,
        },
        options,
        ...(notes.length ? { notes } : {}),
    }
}
