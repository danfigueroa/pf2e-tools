// Retrato publicado do companheiro especial. As escolhas editáveis ficam no rascunho.
export interface CompanionBlock {
    pt?: Record<string, string>
    propertyRunes?: string[]
    ac: number
    hp?: number
    perception: number
    fortitude: number
    reflex: number
    will: number
    strikes: { name: string; attack: number; damage: string; traits?: string[] }[]
    skills: Record<string, number>
    speeds: Record<string, number>
    abilities: Record<string, number>
    features: string[]
    size?: string
    senses?: string[]
}

export interface CompanionOption {
    key: string
    label: string
    values: { value: string; label: string }[]
    defaultValue?: string
    required?: boolean
    multi?: boolean
    count?: number
}

export interface SpecialCompanionResult {
    block?: CompanionBlock
    options: CompanionOption[]
    notes?: string[]
}
