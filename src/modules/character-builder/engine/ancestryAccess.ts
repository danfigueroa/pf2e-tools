/* i18n-ignore-file */
// De quais ancestralidades o personagem escolhe talentos além da própria. Sem dependências do motor: o `catalog.ts`
// (listas a baixar) e o `compile.ts` (traços da vaga) usam o mesmo.
import type { BuildState } from '../types'
import type { RuleEntry } from '../rules/types'

/**
 * A ancestralidade de origem de uma herança versátil, cujos talentos ela também escolhe (Player Core pp. 82–83: "you can
 * choose from aiuvarin and elf feats"; o legado Half-Elf e Half-Orc, Core Rulebook pp. 56–57).
 */
const VERSATILE_PARENT: Record<string, string> = { aiuvarin: 'Elf', dromaar: 'Orc', 'half-elf': 'Elf', 'half-orc': 'Orc' }
export const versatileParent = (heritage: string | undefined): string | undefined => (heritage ? VERSATILE_PARENT[heritage.toLowerCase()] : undefined)

/** Ancestralidades adotadas (Adopted Ancestry, Player Core pg. 252: "You can select ancestry feats from the ancestry you chose"). */
export function adoptedAncestries(state: BuildState, ancestry: (id: string) => RuleEntry | undefined): string[] {
    return Object.entries(state.choices).flatMap(([key, v]) => (/\/choice:ancestry$/.test(key) && v && 'id' in v ? [ancestry(v.id)?.name] : []))
        .filter((n): n is string => !!n)
}
