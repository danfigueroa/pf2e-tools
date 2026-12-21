export interface Targeting {
    combatId: string
    /** Conjunto de alvos, sem repetição. */
    ids: string[]
    /** Rolagem com `rays`: o alvo de cada raio, pelo índice. */
    shots?: string[]
    /** Tipo canônico de uma parcela única (formato antigo). */
    damageType?: string
    /** Tipo canônico por parcela de dano, na ordem; '' = não identificado. */
    types?: string[]
    save?: 'fortitude' | 'reflex' | 'will'
    dc?: number
    /** Cadeia (Chain Lightning): `ids` na ordem dos saltos; um sucesso crítico encerra e os seguintes não são atingidos. */
    chain?: true
}

/** Só as formas inequívocas. Um texto com duas defesas fica para o mestre. */
export function basicDefense(text: string | undefined): Targeting['save'] {
    const value = text?.trim().toLowerCase()
    if (!value) return undefined
    if (/^(basic reflex|reflexos básic[oa]s?)$/.test(value)) return 'reflex'
    if (/^(basic fortitude|fortitude básic[oa])$/.test(value)) return 'fortitude'
    if (/^(basic will|vontade básic[oa])$/.test(value)) return 'will'
}

export function physicalType(label: string): string | undefined {
    switch (label.toLowerCase()) {
        case 'contundente': case 'bludgeoning': return 'bludgeoning' // i18n-ok
        case 'perfurante': case 'piercing': return 'piercing' // i18n-ok
        case 'cortante': case 'slashing': return 'slashing' // i18n-ok
    }
}
