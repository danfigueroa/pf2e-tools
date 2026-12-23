// Slots de talento por nível (MOTOR-DE-REGRAS §9 e §14). Os níveis da classe vêm do catálogo (`featLevels`, do Foundry,
// conferidos contra a tabela de avanço da AON nas 29 classes). As variantes, conferidas na AON:
// - Free Archetype (GM Core pg. 84, "Building a Character"): um talento de classe extra no 2º nível e em todo nível par,
//   só para talentos de arquétipo.
// - Mítico (War of Immortals pg. 77, "Mythic Progression"): um talento mítico extra no 2º nível e em todo nível par; no
//   12º, obrigatoriamente o talento de destino.
// - Ancestry Paragon (Gamemastery Guide pg. 194, legado): dois talentos de ancestralidade no 1º e mais um em cada nível
//   ímpar (3º, 5º, 7º…), 11 no total — no lugar dos de 1/5/9/13/17.
import { tr } from '../../../i18n'
import type { BuildState, MesaRules } from '../types'
import type { RuleEntry } from '../rules/types'
import { impulseElements, impulseFits } from './kineticist'
import { fitsSkills } from './swashbuckler'
import type { SkillKey } from './types'

export type FeatKind = 'ancestry' | 'class' | 'general' | 'skill' | 'archetype' | 'mythic' | 'paragon'

export interface FeatSlot {
    key: string
    kind: FeatKind
    level: number
    label: string
    /** Dedicação exigida pelo arquétipo de classe no nível 2. */
    requiredFeat?: string
    /** Escolha concedida por outro talento (ChoiceSet), com o filtro dele. */
    parent?: string
    /** Teto de nível do talento quando menor que o do slot (Combat Flexibility: 8º ou menor). */
    maxLevel?: number
    /** Traço que o texto da característica exige (Evolution Feat, talento de impulso). */
    trait?: string
    /** Impulso: precisa do traço de um destes elementos. */
    elements?: string[]
    /** Elementos cinéticos do Kineticist no nível da vaga comum: o impulso de outro não serve. */
    kinetic?: string[]
    /** Impulso de um elemento só: o composto não serve. */
    noComposite?: boolean
    /** Só talento de perícia de Inteligência, Sabedoria ou Carisma (Skillful Lessons). */
    mentalSkill?: boolean
    /** Só talento de uma destas perícias (Stylish Tricks). */
    skills?: SkillKey[]
}

const PHYSICAL_SKILLS = new Set(['acrobatics', 'athletics', 'stealth', 'thievery'])
/** O talento é só de perícias de Força ou Destreza. Sem a perícia no catálogo (Assurance), não dá para afirmar. */
const physicalOnly = (feat: RuleEntry) => !!feat.feat?.skill?.length && feat.feat.skill.every((s) => PHYSICAL_SKILLS.has(s.toLowerCase()))

/** O impulso pede um elemento que o personagem não tem no nível da vaga (o composto pede todos os dele). */
export const wrongElement = (feat: RuleEntry, slot: Pick<FeatSlot, 'elements' | 'kinetic'>): boolean =>
    [slot.kinetic, slot.elements].some((own) => !!own && impulseElements(feat.traits).length > 0 && !impulseFits(feat.traits, own))

/** O traço, o elemento, a perícia e a proibição de composto que a vaga pede; vaga comum aceita qualquer um. */
export function fitsSlotTraits(feat: RuleEntry, slot: Pick<FeatSlot, 'trait' | 'elements' | 'kinetic' | 'noComposite' | 'skills' | 'mentalSkill'>): boolean {
    const traits = (feat.traits ?? []).map((t) => t.toLowerCase())
    return (!slot.trait || traits.includes(slot.trait)) && (!slot.elements || slot.elements.some((e) => traits.includes(e)))
        && !wrongElement(feat, slot) && !(slot.noComposite && traits.includes('composite')) && fitsSkills(feat, slot.skills) && !(slot.mentalSkill && physicalOnly(feat))
}

/**
 * Características que abrem slot de talento (Player Core pg. 136): Combat Flexibility, no 9º, um talento de Fighter de
 * 8º nível ou menor; Improved Flexibility, no 15º, mais um de até 14º. "Fighter feat": talento de arquétipo não cabe.
 */
const FEATURE_SLOTS: { name: RegExp; kind: FeatKind; maxLevel: number; key: string; trait: string }[] = [
    { name: /^combat flexibility$/i, kind: 'class', maxLevel: 8, key: 'flexibility', trait: 'fighter' },
    { name: /^improved flexibility$/i, kind: 'class', maxLevel: 14, key: 'flexibility', trait: 'fighter' },
]

/**
 * Ultimate Flexibility (Player Core pg. 151; a primeira versão, Pathfinder #150 pg. 77): "you gain three fighter feats
 * instead of two", o terceiro de até 18º nível. A vaga só existe com o talento escolhido.
 */
const ULTIMATE_FLEXIBILITY = new Set(['feat:feat-4858', 'feat:feat-1732', 'feat:feat-1171'])
export function flexibilitySlots(choices: BuildState['choices']): FeatSlot[] {
    const pick = choices['class-feat-20']
    return pick && 'id' in pick && ULTIMATE_FLEXIBILITY.has(pick.id)
        ? [{ key: 'flexibility-feat-20', kind: 'class', level: 20, maxLevel: 18, trait: 'fighter', label: 'Ultimate Flexibility' }] : []
}

/** Talento trocado nas preparações diárias (Combat Flexibility): os pré-requisitos valem no nível de hoje, não no da vaga. */
export const isDailySlot = (key: string): boolean => /^flexibility-feat-\d+$/.test(key)

export interface VariantFlags {
    freeArchetype: boolean
    mythic: boolean
    ancestralParagon: boolean
    abp: boolean
}

/** Variantes valendo para este personagem: a do personagem, quando definida, senão a da mesa. */
export function variantFlags(state: BuildState, mesa?: MesaRules): VariantFlags {
    const own = state.options.variants ?? {}
    const v = mesa?.variants
    return {
        freeArchetype: own.freeArchetype ?? v?.freeArchetype ?? false,
        mythic: state.options.mythic?.enabled ?? v?.mythic.enabled ?? false,
        ancestralParagon: own.ancestralParagon ?? v?.ancestralParagon ?? false,
        abp: own.abp ?? v?.abp ?? false,
    }
}

const KIND_LABEL: Record<FeatKind, string> = {
    ancestry: tr('Talento de ancestralidade', 'Ancestry feat'),
    class: tr('Talento de classe', 'Class feat'),
    general: tr('Talento geral', 'General feat'),
    skill: tr('Talento de perícia', 'Skill feat'),
    archetype: tr('Arquétipo livre', 'Free archetype'),
    mythic: tr('Talento mítico', 'Mythic feat'),
    paragon: tr('Ancestry Paragon', 'Ancestry Paragon'),
}
export const featKindLabel = (kind: FeatKind) => KIND_LABEL[kind]

const EVEN = Array.from({ length: 10 }, (_, i) => (i + 1) * 2)
const ODD = Array.from({ length: 10 }, (_, i) => i * 2 + 1)

/** Todos os slots de talento do 1 ao 20 (o plano mostra os futuros esmaecidos). */
export function featSlots(cls: RuleEntry | undefined, flags: VariantFlags, extra: FeatSlot[] = []): FeatSlot[] {
    const slots: FeatSlot[] = [...extra]
    const add = (kind: FeatKind, levels: number[]) => {
        for (const level of levels) slots.push({ key: `${kind}-feat-${level}`, kind, level, label: KIND_LABEL[kind] })
    }
    const fl = cls?.class?.featLevels
    const ancestryLevels = fl?.ancestry ?? [1, 5, 9, 13, 17]
    add('ancestry', ancestryLevels)
    if (cls) {
        add('class', fl?.class ?? [])
        add('general', fl?.general ?? [])
        add('skill', fl?.skill ?? [])
    }
    for (const feature of cls?.class?.features ?? []) {
        const spec = FEATURE_SLOTS.find((f) => f.name.test(feature.name))
        if (spec) slots.push({ key: `${spec.key}-feat-${feature.level}`, kind: spec.kind, level: feature.level, maxLevel: spec.maxLevel, trait: spec.trait, label: feature.name })
    }
    // Skillful Lessons (Player Core 2 pg. 100): o talento de perícia dos níveis ímpares, do 3º em diante, é "for an Intelligence-,
    // Wisdom-, or Charisma-based skill, or for the skill you gained from your methodology" (que também é sempre de uma delas).
    if (cls?.class?.features?.some((f) => /^skillful lessons$/i.test(f.name))) {
        for (const slot of slots) if (slot.kind === 'skill' && slot.level >= 3 && slot.level % 2) {
            slot.mentalSkill = true
            slot.label = tr('Talento de perícia (INT, SAB ou CAR)', 'Skill feat (INT, WIS, or CHA)')
        }
    }
    if (flags.freeArchetype) add('archetype', EVEN)
    if (flags.mythic) add('mythic', EVEN)
    // Paragon: completa os de ancestralidade até "dois no 1º e um em cada ímpar".
    if (flags.ancestralParagon) add('paragon', [1, ...ODD.filter((l) => l > 1 && !ancestryLevels.includes(l))])
    const order: FeatKind[] = ['ancestry', 'paragon', 'class', 'archetype', 'skill', 'general', 'mythic']
    return slots.sort((a, b) => a.level - b.level || order.indexOf(a.kind) - order.indexOf(b.kind)
        || Number(isDailySlot(a.key)) - Number(isDailySlot(b.key)))
}

/**
 * O seletor oferece o talento nesta vaga? Talento de arquétipo, e tudo o que entra na vaga de arquétipo, só com a dedicação
 * de um arquétipo que o liste (Player Core pg. 215). Sem isso, a vaga mostrava os talentos de Fighter que o Archer ou o
 * Hellknight listam a quem só tem a Fighter Dedication. `adopted`: o personagem já tem a dedicação desse arquétipo no nível da vaga.
 */
export function offeredInSlot(feat: RuleEntry, kind: FeatKind, adopted: (archetype: string) => boolean): boolean {
    if (kind !== 'archetype' && !feat.traits?.some((t) => /^archetype$/i.test(t))) return true
    return !!feat.feat?.archetype?.some(adopted)
}

/** O talento serve para o slot? (pelos traços; o motor avisa, não trava). */
export function fitsSlot(feat: RuleEntry, kind: FeatKind, ctx: { className?: string; ancestryTraits: string[]; archetypes?: ReadonlySet<string> }): boolean {
    // Magia e item também têm o traço da classe (Lay on Hands é "Champion") e entram no índice: só talento ocupa a vaga.
    if (feat.type !== 'feat') return false
    const traits = new Set((feat.traits ?? []).map((t) => t.toLowerCase()))
    switch (kind) {
    // Talento de arquétipo também ocupa slot de classe (Player Core pg. 215: "archetype feats … class feat").
    case 'class': return (!!ctx.className && traits.has(ctx.className.toLowerCase())) || traits.has('archetype')
        // "Additional Feats" do arquétipo que o personagem já tem: Domain Initiate no Vindicator, Twin Parry no Avenger.
        || (feat.feat?.archetype ?? []).some((a) => ctx.archetypes?.has(a.toLowerCase()))
    // Talento de classe que a página do arquétipo lista (Bastion: Shielded Stride, Reflexive Shield) é talento dele
    // ("Additional Feats" do arquétipo, Bastion: Player Core 2, Archetypes.aspx?ID=240).
    case 'archetype': return traits.has('archetype') || !!feat.feat?.archetype?.length
    // Universal Ancestry (Traits.aspx?ID=467): "A feat with this trait is available to all ancestries" (os reencarnados de
    // Season of Ghosts pg. 318, Weight of Experience…); o catálogo os publica em `feats/other`.
    case 'ancestry':
    case 'paragon': return traits.has('universal ancestry') || ctx.ancestryTraits.some((t) => traits.has(t.toLowerCase()))
    case 'general': return traits.has('general')
    case 'skill': return traits.has('skill')
    case 'mythic': return traits.has('mythic')
    }
}
