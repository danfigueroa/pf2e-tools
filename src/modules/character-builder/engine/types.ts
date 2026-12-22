/* i18n-ignore-file */
// Tipos do motor (MOTOR-DE-REGRAS). TS puro: nada de React, rede nem `character-viewer/`, para o `check-builder` rodar.
import type { AttributeKey, RuleEntry } from '../rules/types'
import type { CompanionRequirement } from './companions'
import type { BuildState, MesaRules } from '../types'
import type { BoostGroup } from './attributes'
import type { SkillSlot } from './skills'
import type { ChildSlot, TakenFeat } from './feats'
import type { FeatSlot } from './slots'
import type { ClassChoiceSlot } from './classChoices'
import type { FeatureChoice } from './featureChoices'
import type { PrereqContext } from './prereqs'
import type { Caster, FocusInfo, InnateCaster, SpellSlotTable } from './spells'
import type { EquipmentResult } from './equipment'

export type { AttributeKey } from '../rules/types'

export const ATTRIBUTES: readonly AttributeKey[] = ['str', 'dex', 'con', 'int', 'wis', 'cha']

/** As 16 perícias e o atributo de cada uma (Player Core pg. 225, "Skills"). */
export const SKILL_ATTRIBUTE = {
    acrobatics: 'dex', arcana: 'int', athletics: 'str', crafting: 'int', deception: 'cha', diplomacy: 'cha',
    intimidation: 'cha', medicine: 'wis', nature: 'wis', occultism: 'int', performance: 'cha', religion: 'wis',
    society: 'int', stealth: 'dex', survival: 'wis', thievery: 'dex',
} as const satisfies Record<string, AttributeKey>
export type SkillKey = keyof typeof SKILL_ATTRIBUTE
export const SKILL_KEYS = Object.keys(SKILL_ATTRIBUTE) as SkillKey[]

/** Catálogo que o motor recebe: as entradas já baixadas, por id (`tipo:aon_id`). */
export interface RulesIndex {
    get(id: string | undefined): RuleEntry | undefined
    /** Por nome (GrantItem do Foundry, talento do background); prefere Remaster. */
    byName(name: string, type?: string): RuleEntry | undefined
    /** Todas as entradas com o nome (a runa "Striking" é o grupo sem preço e a variante com preço). */
    named(name: string): RuleEntry[]
    /** Idiomas comuns e do catálogo, para validar escolhas. */
    languages: RuleEntry[]
}

export interface CompileContext {
    rules: RulesIndex
    mesaRules?: MesaRules
    /** Opções de escolha de classe (`core/class-features`, tipos como `doctrine`, `racket`…). */
    classOptions?: RuleEntry[]
    /** O build compilado: as exceções da mesa valem só para ele. */
    buildId?: string
    /** Tabelas curadas (`core/tables`): magias por dia. */
    tables?: { spellSlots?: SpellSlotTable }
}

export type WarningLevel = 'info' | 'warn' | 'error'

export interface Warning {
    code: string
    level: WarningLevel
    message: string
    /** Slot ou id envolvido (para o painel levar até a escolha). */
    ref?: string
    /** Entrada do catálogo que o aviso cita (o GM pode liberar só para este personagem). */
    entryId?: string
}

/** Uma escolha que falta até o nível atual. */
export interface Pending {
    key: string
    label: string
    level: number
    /** Quantas ainda faltam no slot (boosts, perícias, idiomas). */
    missing: number
}

export interface BreakdownPart {
    label: string
    value: number
}

/** Um número com a memória de cálculo ("Treinado +3 · SAB +2"). */
export interface Stat {
    total: number
    parts: BreakdownPart[]
}

/** 0 destreinado … 4 lendário. */
export type Rank = 0 | 1 | 2 | 3 | 4

export interface AttributeResult {
    /** Modificador final. */
    mod: Record<AttributeKey, number>
    /** Boost parcial pendente (Player Core pg. 17). */
    partial: Record<AttributeKey, boolean>
    /** Grupos de boosts na forma do `breakdown` do export do Pathbuilder. */
    breakdown: {
        ancestryFree: AttributeKey[]
        ancestryBoosts: AttributeKey[]
        ancestryFlaws: AttributeKey[]
        backgroundBoosts: AttributeKey[]
        classBoosts: AttributeKey[]
        mapLevelledBoosts: Record<string, AttributeKey[]>
    }
}

export interface SkillResult {
    rank: Record<SkillKey, Rank>
    /** `attribute`: o Lore que não é de Inteligência (Esoteric Lore do Thaumaturge). */
    lores: { key: string; name: string; rank: Rank; attribute?: AttributeKey }[]
}

export interface Compiled {
    companions: BuildState['companions']
    companionRequirements: CompanionRequirement[]
    level: number
    attributes: AttributeResult
    skills: SkillResult
    stats: {
        hp: Stat
        ac: Stat
        fortitude: Stat
        reflex: Stat
        will: Stat
        perception: Stat
        classDC: Stat | null
        speed: Stat
    }
    proficiency: {
        perception: Rank
        fortitude: Rank
        reflex: Rank
        will: Rank
        classDC: Rank
        /** Ataque e CD de magia da classe (magias entram na F5). */
        spell: Rank
        attacks: Partial<Record<'simple' | 'martial' | 'advanced' | 'unarmed', Rank>>
        defenses: Partial<Record<'light' | 'medium' | 'heavy' | 'unarmored', Rank>>
        /** Proficiência numa arma só, pelo nome em minúsculas (arma da divindade, ajuste `weapon:<nome>`). */
        weapons?: Record<string, Rank>
    }
    size: string | null
    /** PV da ancestralidade, já com a escolha de tamanho quando ela existe. */
    ancestryHp: number | null
    senses: string[]
    /** Deslocamentos além do terrestre (nado, voo, escalada). */
    speeds: Record<string, number>
    resistances: string[]
    weaknesses: string[]
    immunities: string[]
    languages: string[]
    /** Idiomas à escolha (INT do 1º nível + aumentos de INT). */
    languageSlots: number
    keyAttribute: AttributeKey | null
    /** Atributo da CD de classe quando não é o atributo-chave (Spellshot: Inteligência). */
    classDcAttribute?: AttributeKey
    pending: Pending[]
    warnings: Warning[]
    /** Chaves de `choices` que algum slot usa (as outras são órfãs). */
    usedChoices: string[]
    /** Para a tela: grupos de boosts, slots de perícia e treinos automáticos (de onde vieram). */
    boostGroups: BoostGroup[]
    skillSlots: SkillSlot[]
    automaticSkills: { ref: string; source: string }[]
    /** Plano 1–20: slots de talento (inclusive futuros), escolhas filhas, o que foi tomado e as características. */
    featSlots: FeatSlot[]
    featChildren: ChildSlot[]
    taken: TakenFeat[]
    /** Ids que o motor procurou e não estão nas listas carregadas (talento concedido): quem carrega busca e recompila. */
    missingRefs: string[]
    classFeatures: { level: number; name: string; id?: string }[]
    /** A classe ou a subclasse pede uma divindade (característica Deity; racket Avenger). */
    deityRequired?: boolean
    /** Santificação em vigor, a obrigatória da divindade inclusive (Player Core 2 pg. 86). */
    sanctification?: 'holy' | 'unholy' | null
    /** Grau da runa reinforcing que a bênção Blessed Shield dá ao escudo (0: sem a bênção). */
    blessedShield?: number
    /** Escolhas de classe (subclasse) e de salvaguarda (Path to Perfection). */
    classChoices: (ClassChoiceSlot & { chosen?: string; fixed?: boolean })[]
    saveChoices: { key: string; level: number; label: string; rank: Rank; chosen?: string }[]
    /** Escolhas pedidas pelo texto de uma característica (bênção, modificação, junção…). */
    featureChoices: FeatureChoice[]
    /** Para avaliar a elegibilidade de candidatos no seletor (o mesmo contexto do motor). */
    prereq: PrereqContext
    featEligibility: (slot: string, level: number, entry: RuleEntry) => TakenFeat['prereq']
    /** Traços que valem para talentos de ancestralidade (ancestralidade e herança versátil). */
    ancestryTraits: string[]
    /** Conjuradores e foco (F5). */
    casters: Caster[]
    /** Magias inatas de talento e herança, uma entrada por fonte (e tradição). */
    innate: InnateCaster[]
    focus: FocusInfo
    /** Equipamento (F6): itens, volume, dinheiro, armadura, escudo e golpes. */
    equipment: EquipmentResult
    /** Grupo de arma escolhido (Fighter Weapon Mastery, Weapon Legend). */
    groupChoices: { key: string; level: number; label: string; chosen?: string }[]
    /** Bônus fixos de talento por perícia (Incredible Initiative não: é situacional). */
    skillBonus: Partial<Record<SkillKey, number>>
    /** Perícia que usa outro atributo (Officer's Medical Training: INT em Medicina). */
    skillAttribute: Partial<Record<SkillKey, AttributeKey>>
    /** Penalidade de armadura por perícia (Player Core pg. 271), à parte do bônus: a Ficha calcula a dela. */
    skillPenalty: Partial<Record<SkillKey, number>>
}
