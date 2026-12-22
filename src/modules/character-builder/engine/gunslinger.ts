// Regras do Gunslinger que o catálogo não estrutura: Slinger's Precision, armas de combinação, perícia e ações de cada caminho
// (Guns & Gears Remastered pp. 105–110 e 140; Impossible Lands pp. 107–108), munição alquímica (pp. 111 e 113) e o arquétipo (pg. 127).
import { tr } from '../../../i18n'
import type { RuleElement, RuleEntry } from '../rules/types'
import type { BuildState } from '../types'

/**
 * Grupo da arma. A AON ainda põe no grupo Bow bestas que o Remaster passou para Crossbow: a Repeating Hand Crossbow do Guns & Gears
 * Remastered pg. 64 é Crossbow no Battlecry! pg. 118, e a Alchemical Crossbow usa "their crossbow proficiency" (The Fall of Plaguestone pg. 56).
 */
export const weaponGroup = (name: string, group: string | undefined): string | undefined =>
    /^bow$/i.test(group ?? '') && /\bcrossbow\b/i.test(name) ? 'Crossbow' : group

/**
 * Slinger's Precision (pg. 105): arma de fogo sem Repeating, 1d4 de precisão (1d6 com o Gunslinging Legend); besta sem Repeating, +2
 * (+3 com ele). A parte corpo a corpo da arma de combinação é de outro grupo e não ganha.
 */
export function slingersPrecision(features: ReadonlySet<string>, group: string | undefined, traits: string[]): string | null {
    if (!features.has("slinger's precision") || traits.includes('repeating')) return null
    const legend = features.has('gunslinging legend')
    if (group === 'firearm') return legend ? '1d6 precision' : '1d4 precision'
    return group === 'crossbow' ? `${legend ? 3 : 2} precision` : null
}

/** "you use your proficiency with firearms and crossbows for attacks made with the melee portion of that weapon" (pg. 105): a id da outra parte. */
export const rangedHalf = (features: ReadonlySet<string>, id: string): string | undefined =>
    features.has("slinger's precision") && id.endsWith('--melee') ? id.slice(0, -'--melee'.length) : undefined

/** Advanced Shooter (pg. 113): "all advanced firearms as if they were martial firearms", e o mesmo com as bestas. */
export const ADVANCED_SHOOTER_ID = 'feat:feat-3169'
export const ADVANCED_SHOOTER: RuleElement[] = [{ key: 'MartialProficiency', slug: 'advanced-shooter', sameAs: 'martial',
    definition: ['item:category:advanced', { or: ['item:group:crossbow', 'item:group:firearm'] }] }]

/** Perícia do caminho escolhido na vaga `key`; a do Pistolero é à escolha (Deception ou Intimidation, pg. 109). */
export function waySkill(entry: RuleEntry | undefined, choices: BuildState['choices'], key: string): string | undefined {
    if (entry?.type !== 'way') return undefined
    const path = (entry.rules ?? []).map((r) => (r.key === 'ActiveEffectLike' && typeof r.path === 'string' ? r.path : '')).find((p) => p.startsWith('system.skills.'))
    const fixed = /^system\.skills\.([a-z]+)\.rank$/.exec(path ?? '')?.[1]
    if (fixed || !path) return fixed
    const picked = choices[`${key}/choice:skill`]
    return picked && 'value' in picked && ['deception', 'intimidation'].includes(picked.value) ? picked.value : undefined
}

/** Recarga e primeira façanha de cada caminho, que o arquétipo dá pelos talentos Practiced Reloads e Slinger's Readiness (pg. 127). */
const WAY_ACTIONS: Record<string, { reload: string; deed: string }> = {
    'way of the drifter': { reload: 'Reloading Strike', deed: 'Into the Fray' },
    'way of the pistolero': { reload: "Raconteur's Reload", deed: 'Ten Paces' },
    'way of the sniper': { reload: 'Covered Reload', deed: 'One Shot, One Kill' },
    'way of the vanguard': { reload: 'Clear a Path', deed: 'Living Fortification' },
    'way of the triggerbrand': { reload: 'Touch and Go', deed: 'Spring the Trap' },
}
/** A ação que o talento do arquétipo dá pelo caminho da dedicação. */
export function archetypeWayAction(feat: string, way: string | undefined): string | undefined {
    const own = WAY_ACTIONS[way?.toLowerCase() ?? '']
    return feat === "Slinger's Readiness" ? own?.deed : feat === 'Practiced Reloads' ? own?.reload : undefined
}

const MUNITIONS_CRAFTER = 'feat:feat-3158'
const MUNITIONS_MACHINIST = 'feat:feat-3172'
/** Pólvora e quatro tipos de munição alquímica ou bomba de 1º nível (pg. 111). */
const MUNITION_FORMULAS = 5
/** O item serve às fórmulas do Munitions Crafter? */
export const isMunition = (entry: RuleEntry | undefined) => !!entry && (/^alchemical ammunition$/i.test(entry.item?.subcategory ?? '') || !!entry.traits?.some((t) => /^bomb$/i.test(t)))

/** O que o Munitions Crafter e o Munitions Machinist dão por dia, e as fórmulas que faltam. */
export function munitionNotes(taken: ReadonlyMap<string, string>, level: number, formulas: number): { ref: string; message: string }[] {
    const notes: { ref: string; message: string }[] = []
    const crafter = taken.get(MUNITIONS_CRAFTER)
    if (crafter) {
        const daily = 4 + Math.ceil(level / 2)
        notes.push({ ref: crafter, message: tr(
            `Munitions Crafter: ${daily} consumíveis por dia pela alquimia avançada, só bombas ou munição alquímica (a munição sai em lotes de 4). O livro traz a pólvora e quatro fórmulas de 1º nível, e há ${formulas} de ${MUNITION_FORMULAS} em Equipamento (Guns & Gears Remastered pg. 111).`,
            `Munitions Crafter: ${daily} consumables per day through advanced alchemy, only bombs or alchemical ammunition (ammunition comes in batches of 4). The book holds black powder and four 1st-level formulas, and there are ${formulas} of ${MUNITION_FORMULAS} under Equipment (Guns & Gears Remastered pg. 111).`) })
    }
    const machinist = taken.get(MUNITIONS_MACHINIST)
    if (machinist) notes.push({ ref: machinist, message: tr(
        'Munitions Machinist: até 4 frascos versáteis por dia para a Quick Alchemy, só bombas ou munição alquímica (Guns & Gears Remastered pg. 113).',
        'Munitions Machinist: up to 4 versatile vials per day for Quick Alchemy, only bombs or alchemical ammunition (Guns & Gears Remastered pg. 113).') })
    return notes
}

/** "initial deed that allows you to Interact to draw a weapon" (Hair Trigger, pg. 118): a primeira façanha dos seis caminhos deixa sacar. */
export const DRAWING_DEED = 'initial deed that allows you to interact to draw a weapon'
