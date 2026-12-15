import { createContext, useContext, useMemo } from 'react'

export type Group = 'combat' | 'skills' | 'specials' | 'feats' | 'spells' | 'inventory'
export const Favorites = createContext<{ ids: Set<string>; toggle: (key: string) => void } | null>(null)
export const SheetFilter = createContext<'all' | 'favorites' | 'quick'>('all')

export function useFavorites() {
    const store = useContext(Favorites)
    const mode = useContext(SheetFilter)
    return useMemo(() => ({
        mode,
        hasGroup: (group: Group) => !!store && [...store.ids].some(id => id.startsWith(group + ':')),
        show: (group: Group, id: string) => mode === 'all' || !!store?.ids.has(group + ':' + id),
    }), [mode, store])
}
