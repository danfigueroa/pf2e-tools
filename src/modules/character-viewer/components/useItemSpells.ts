import { useEffect, useMemo, useState } from 'react'
import type { BuildInfo } from '../../../pathbuilder/types'
import { fetchItemTraits, type ItemTraits } from '../../../services/itemTraits'
import { itemNames, itemSpells, type ItemSpell } from '../itemSpells'

/** As magias que os itens da ficha conjuram; vazio até a AON (ou o cache) responder. */
export function useItemSpells(build: BuildInfo): ItemSpell[] {
    const [traits, setTraits] = useState<Record<string, ItemTraits | null>>({})
    const names = useMemo(() => itemNames(build).join('|'), [build])
    useEffect(() => {
        if (!names) return
        let cancelled = false
        void fetchItemTraits(names.split('|')).then((found) => { if (!cancelled) setTraits(found) })
        return () => { cancelled = true }
    }, [names])
    return useMemo(() => itemSpells(build, traits), [build, traits])
}
