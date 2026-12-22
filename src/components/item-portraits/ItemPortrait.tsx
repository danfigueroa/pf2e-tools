import { useContext, useEffect, useState, type ReactNode } from 'react'
import { Box } from '@mui/material'
import { Inventory2Outlined } from '@mui/icons-material'
import { useImageUrl } from '../../services/images'
import { gold, parchment } from '../../theme'
import { ItemArtContext } from '../../modules/character-viewer/components/itemArtContext'
import { portraitIndex, portraitPath } from './lookup'

type Dictionary = Record<string, number>
let cache: Dictionary | undefined
let pending: Promise<Dictionary> | undefined

function useCatalog() {
    const [catalog, setCatalog] = useState(cache)
    useEffect(() => {
        if (catalog) return
        let active = true
        pending ??= import('./index.json').then(m => cache = m.default)
        pending.then(value => { if (active) setCatalog(value) }).catch(() => { pending = undefined })
        return () => { active = false }
    }, [catalog])
    return catalog
}

interface Props {
    name: string
    id?: string
    size?: number
    fallback?: ReactNode
    base?: string
}

export function ItemPortrait({ name, id, size = 44, fallback, base }: Props) {
    const art = useContext(ItemArtContext)
    const override = art?.artOf(name) ?? (base ? art?.artOf(base) : null)
    const catalog = useCatalog()
    const index = catalog && (portraitIndex(catalog, name, id) ?? (base ? portraitIndex(catalog, base) : undefined))
    const path = index !== undefined ? portraitPath(index) : null
    const [failedCustom, setFailedCustom] = useState<string | null>(null)
    const [failed, setFailed] = useState<string | null>(null)
    const custom = useImageUrl(override)
    const standard = useImageUrl(path)
    const src = custom && failedCustom !== custom ? custom : standard
    if ((!src || src === failed) && fallback !== undefined) return <>{fallback}</>
    return <Box component="span" aria-hidden className="item-portrait" sx={{
        display: 'inline-grid', placeItems: 'center', verticalAlign: 'middle', flex: 'none',
        width: size, height: size, maxWidth: '100%', borderRadius: 1.5, position: 'relative', overflow: 'hidden',
        color: gold.deep, bgcolor: parchment.sunken,
        '&::after': { content: '""', position: 'absolute', inset: 0, borderRadius: 'inherit', boxShadow: `inset 0 0 0 1px ${gold.main}70` },
        '@media (prefers-reduced-motion: no-preference)': {
            '& img': { transition: 'transform 260ms ease-out, filter 240ms' },
            '&:hover img, button:focus-visible & img': { transform: 'scale(1.09)', filter: 'brightness(1.14)' },
        },
    }}>
        {src && src !== failed
            ? <Box component="img" loading="lazy" decoding="async" alt="" src={src} onError={() => src === custom ? setFailedCustom(src) : setFailed(src)}
                sx={{ display: 'block', width: '100%', height: '100%', objectFit: 'cover', minHeight: 0 }} />
            : <Inventory2Outlined sx={{ fontSize: size * .55 }} />}
    </Box>
}
