/* i18n-ignore-file: nomes de página da AON (a chave da descrição traduzida). */

/** Uma página de regra da AON pelo ID (Remaster), para abrir a descrição traduzida. */
export interface RuleTerm { name: string; id: string }

/** O sentido pela página do Player Core (pg. 432-433); o que não casa abre a regra geral de sentidos. */
export function senseRule(sense: string): RuleTerm {
    if (/darkvision/i.test(sense)) return { name: 'Darkvision and Greater Darkvision', id: 'rules-2410' }
    if (/low-light/i.test(sense)) return { name: 'Low-Light Vision', id: 'rules-2411' }
    if (/^scent\b/i.test(sense)) return { name: 'Scent', id: 'rules-2412' }
    if (/tremorsense/i.test(sense)) return { name: 'Tremorsense', id: 'rules-2413' }
    if (/\bimprecise\b/i.test(sense)) return { name: 'Imprecise Senses', id: 'rules-2407' }
    return { name: 'Senses', id: 'rules-2405' }
}

/** Tamanho, espaço e alcance (Player Core pg. 421). */
export const SIZE_RULE: RuleTerm = { name: 'Size, Space, and Reach', id: 'rules-2359' }

/**
 * Regras variantes pelo ID da AON: Free Archetype e ABP do GM Core (pg. 84 e 83); Ancestry Paragon só existe no
 * Gamemastery Guide (pg. 194, Legado: o GM Core não a reimprimiu).
 */
export const VARIANT_RULES = {
    freeArchetype: { name: 'Free Archetype', id: 'rules-2751' },
    abp: { name: 'Automatic Bonus Progression', id: 'rules-2741' },
    ancestralParagon: { name: 'Ancestry Paragon', id: 'rules-1336', legacy: true },
    pwl: { name: 'Proficiency without Level', id: 'rules-2762' },
    dualClass: { name: 'Dual-Class PCs', id: 'rules-1328', legacy: true },
    gradualBoosts: { name: 'Gradual Ability Boosts', id: 'rules-1300', legacy: true },
} satisfies Record<string, RuleTerm & { legacy?: boolean }>
