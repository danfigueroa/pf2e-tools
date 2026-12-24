import { useEffect, useMemo, useState } from 'react'
import type { BuildInfo } from '../../../pathbuilder/types'
import { fetchItemTraits, type ItemTraits } from '../../../services/itemTraits'
import { consumedKeyFor } from '../charId'
import { SIMPLE_POISON, isApplicablePoison, isPoison, isSimplePoison, simpleDoses, simplePoisonDice } from '../rogue'
import { useConsumables } from './useConsumables'
import { useGifts } from './useGifts'
import type { RogueApi } from './useRogue'
import { tr } from '../../../i18n'

export interface PoisonOption {
    name: string
    label: string
    left: number
    of: number
    /** Por que não dá para aplicar agora: a dose acabou ou o veneno não é de lâmina. Aparece na lista, desligado. */
    blocked?: 'spent' | 'exposure'
}

/**
 * Os venenos que o Poison Weapon pode pôr na arma: o SIMPLE do talento primeiro
 * (o padrão, N doses por dia) e depois os de contato/injeção do inventário.
 * Compartilhado pela faixa do Ladino e pelo diálogo do Golpe — os dois aplicam,
 * então a lista e o gasto têm UMA fonte.
 */
export function usePoisonOptions(build: BuildInfo, rogue: RogueApi, enabled = true) {
    const consumables = useConsumables(consumedKeyFor(build))
    // O veneno que um colega passou também serve (e o que foi passado adiante, não).
    const { rows } = useGifts(build)
    const [traits, setTraits] = useState<Record<string, ItemTraits | null>>({})
    const [choice, setChoice] = useState('')

    const equipment = useMemo(() => rows.filter((r) => r.equipment), [rows])
    const names = useMemo(() => equipment.map((r) => r.name), [equipment])
    useEffect(() => {
        if (!enabled || names.length === 0) return
        let cancelled = false
        fetchItemTraits(names).then((t) => { if (!cancelled) setTraits(t) })
        return () => { cancelled = true }
    }, [enabled, names])

    const inventory = equipment
        .filter((r) => isPoison(traits[r.name]))
        .map((r) => ({
            usable: isApplicablePoison(traits[r.name]),
            name: r.name,
            sheetQty: r.sheetQty,
            extra: r.qty - r.sheetQty,
            qty: r.qty,
            left: consumables.remaining(r.name, r.sheetQty, r.qty - r.sheetQty),
        }))

    const dose = simpleDoses(build)
    const simpleLeft = Math.max(0, dose - rogue.stored.simpleUsed)
    const dice = simplePoisonDice(build)
    const options: PoisonOption[] = [
        { name: SIMPLE_POISON, label: tr(`Veneno simples · ${dice.count}d${dice.faces} de veneno`, `Simple poison · ${dice.count}d${dice.faces} poison`), left: simpleLeft, of: dose },
        ...inventory.map((o) => ({ name: o.name, label: o.name, left: o.usable ? o.left : 0, of: o.qty,
            ...(!o.usable ? { blocked: 'exposure' as const } : o.left === 0 ? { blocked: 'spent' as const } : {}) })),
    ]

    // Padrão: o simples enquanto há dose; sem dose, o primeiro do inventário.
    const fallback = options.find((o) => o.left > 0) ?? null
    const selected = options.find((o) => o.name === choice && o.left > 0) ?? fallback

    /** Põe o veneno escolhido na arma e gasta a dose/unidade. O custo em AÇÃO é de quem chama. */
    const applyChosen = (): string | null => {
        if (!selected) return null
        if (isSimplePoison(selected.name)) {
            rogue.applySimple()
            return selected.name
        }
        const item = inventory.find((o) => o.name === selected.name && o.usable)
        if (!item) return null
        consumables.consume(item.name, item.sheetQty, item.extra)
        rogue.setPoison(item.name)
        return item.name
    }

    return { options, selected, setChoice, dose, simpleLeft, dice, applyChosen }
}

export type PoisonOptionsApi = ReturnType<typeof usePoisonOptions>
