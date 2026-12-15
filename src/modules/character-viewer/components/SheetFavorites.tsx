import { useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { IconButton } from '@mui/material'
import { Star, StarBorder } from '@mui/icons-material'
import { tr } from '../../../i18n'
import { gold, ink } from '../../../theme'
import { mesaKey } from '../../../services/mesa'
import { VIEW_OK } from '../sheetAccess'
import { Favorites, type Group } from './favoriteContext'

function read(key: string) {
    try {
        const raw = JSON.parse(localStorage.getItem(key) || '[]')
        if (Array.isArray(raw)) return new Set<string>(raw.filter(x => typeof x === 'string'))
    } catch { /* sem armazenamento */ }
    return new Set<string>()
}

export function SheetFavorites({ user, slug, children }: { user: string | null; slug: string; children: ReactNode }) {
    const key = mesaKey(`pf2e:sheet:favorites:${user ?? 'local'}:${slug}`)
    return <Store key={key} storage={key}>{children}</Store>
}

function Store({ storage, children }: { storage: string; children: ReactNode }) {
    const [ids, set] = useState(() => read(storage))
    useEffect(() => {
        const sync = (e: StorageEvent) => { if (e.key === storage) set(read(storage)) }
        window.addEventListener('storage', sync)
        return () => window.removeEventListener('storage', sync)
    }, [storage])
    const value = useMemo(() => ({ ids, toggle(key: string) {
        const next = new Set(ids)
        if (!next.delete(key)) next.add(key)
        set(next)
        try { localStorage.setItem(storage, JSON.stringify([...next])) } catch { /* só nesta visita */ }
    } }), [ids, storage])
    return <Favorites.Provider value={value}>{children}</Favorites.Provider>
}

export function Pin({ group, id, label = id }: { group: Group; id: string; label?: string }) {
    const store = useContext(Favorites)
    if (!store) return null
    const key = group + ':' + id
    const selected = store.ids.has(key)
    const title = selected ? tr(`Remover ${label} dos favoritos`, `Remove ${label} from favorites`) : tr(`Favoritar ${label}`, `Favorite ${label}`)
    return <IconButton {...VIEW_OK} aria-label={title} title={title} aria-pressed={selected}
        onKeyDown={e => e.stopPropagation()} onClick={e => { e.stopPropagation(); store.toggle(key) }}
        sx={{ flexShrink: 0, color: selected ? gold.deep : ink.secondary, width: 34, height: 34,
            '@media (pointer: coarse)': { width: 40, height: 40 },
            '@media (prefers-reduced-motion: no-preference)': { '& svg': { transition: 'transform 160ms' }, '&:hover svg': { transform: 'scale(1.16)' } } }}>
        {selected ? <Star fontSize="small" /> : <StarBorder fontSize="small" />}
    </IconButton>
}
