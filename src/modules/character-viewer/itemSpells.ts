/**
 * Magias que os itens do personagem conjuram: Hero's Plate, Cloak of Illusions, spellhearts, bastões…
 * O que cada item conjura vem da AON, lido no servidor (`api/_lib/item-casts.js`); aqui só se casa com a
 * ficha. Consumível fica de fora: ele é usado (e gasto) pelo "Usar" do Inventário.
 *
 * CD e ataque: os do texto do item; sem ataque escrito, CD − 10. Sem nenhum dos dois, os do melhor
 * bloco de conjuração do personagem. Quem não conjura fica sem CD, e o diálogo avisa.
 */
import type { BuildInfo } from '../../pathbuilder/types'
import type { ItemCast, ItemTraits } from '../../services/itemTraits'
import type { SpellCasterInfo } from './components/DescriptionContent'
import type { ConditionModifiers } from './conditions'
import { isMythicMagicCaster, spellcasterStats } from './helpers'
import { castRankForSlot } from './heightening'
import { inventoryRows } from './inventory'
import { casterAttack } from './rolls'
import type { CastResource } from './spellCast'
import { tr } from '../../i18n'

export interface ItemSpell {
    id: string
    /** O nome como a ficha mostra e o da AON. */
    item: string
    itemName: string
    spell: string
    rank: number
    cast: ItemCast
    resource: Extract<CastResource, { kind: 'item' }>
}

export const itemNames = (build: BuildInfo): string[] => [...new Set(inventoryRows(build).map((r) => r.name))]

/** Cargas do bastão no dia: o rank do slot mais alto (GM Core pg. 278). */
export const staffCharges = (build: BuildInfo): number => Math.max(0, ...(build.spellCasters ?? [])
    .filter((c) => !isMythicMagicCaster(c))
    .flatMap((c) => [...c.spells.filter((l) => l.list.length).map((l) => l.spellLevel), ...(c.perDay ?? []).map((n, rank) => (n > 0 ? rank : 0))]))

export function itemSpells(build: BuildInfo, traits: Record<string, ItemTraits | null>): ItemSpell[] {
    const seen = new Set<string>()
    return inventoryRows(build).flatMap((row) => {
        const info = traits[row.name]
        if (!info?.casts?.length || info.consumable || seen.has(row.name)) return []
        seen.add(row.name)
        return info.casts.map((cast): ItemSpell => {
            const rank = cast.rank ?? castRankForSlot(0, build.level)
            const staff = cast.charges != null
            return {
                id: `${row.name}:${cast.spell}:${rank}`, item: row.label, itemName: row.name, spell: cast.spell, rank, cast,
                resource: {
                    kind: 'item', item: row.label, key: `cast:${row.name.slice(0, 44)}:${cast.use}`.slice(0, 80),
                    // Truque do bastão e magia sem frequência são à vontade.
                    total: staff ? (cast.charges ? staffCharges(build) : null) : cast.count,
                    cost: cast.charges || 1, per: staff ? tr('cargas', 'charges') : perLabel(cast.per),
                    actions: cast.actions, self: cast.self,
                },
            }
        })
    })
}

const PER: Record<string, string> = {
    round: tr('rodada', 'round'), minute: tr('minuto', 'minute'), hour: tr('hora', 'hour'), day: tr('dia', 'day'),
    week: tr('semana', 'week'), month: tr('mês', 'month'), year: tr('ano', 'year'),
}
function perLabel(per: string | null): string {
    const [, n, unit] = /^(?:(\d+) )?(\w+)$/.exec(per ?? '') ?? []
    if (!PER[unit]) return ''
    const span = n ? `${n} ${PER[unit]}s` : PER[unit]
    return tr(`por ${span}`, `per ${span}`)
}

/** "1× por dia", "3 de 4 cargas", "à vontade". */
export function usesText(s: ItemSpell, used: number): string {
    const { total, cost, per } = s.resource
    if (total == null) return tr('à vontade', 'at will')
    if (s.cast.charges != null) return tr(`${cost} de ${Math.max(0, total - used)} cargas`, `${cost} of ${Math.max(0, total - used)} charges`)
    return `${total}× ${per}`
}

export function itemCasterInfo(build: BuildInfo, s: ItemSpell, mods: ConditionModifiers): SpellCasterInfo {
    const { dc, attack } = s.cast
    const base = { name: s.item, tradition: '' }
    if (dc != null || attack != null) {
        const value = attack ?? dc! - 10
        return { ...base, dc: dc ?? 10 + attack!, attack: value, attackInfo: { parts: [{ label: s.item, value, kind: 'item' }], total: value, mythicDelta: null, alreadyMythic: false } }
    }
    const best = (build.spellCasters ?? []).filter((c) => !isMythicMagicCaster(c) && c.proficiency > 0)
        .sort((a, b) => spellcasterStats(build, b).dc - spellcasterStats(build, a).dc)[0]
    if (!best) return { ...base, dc: 0, attack: 0, attackInfo: null }
    const stats = spellcasterStats(build, best)
    return { ...base, dc: stats.dc + mods.total.spellDc, attack: stats.attack + mods.total.attackSpell, tradition: best.magicTradition, attackInfo: casterAttack(build, best, mods) }
}
