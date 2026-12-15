import { Box } from '@mui/material'
import { gold, green, chrome, MAP_BACKDROP } from '../../../theme'
import { useImageUrl } from '../../../services/images'
import { useSharedState } from '../../character-viewer/components/useSharedState'
import { SheetReadOnlyProvider } from '../../character-viewer/sheetAccess'

import { recruitStyle } from './recruitStyle'

const sanitize = (v: unknown) => v && typeof v === 'object' && 'url' in v && typeof v.url === 'string' ? v.url : null

function Portrait({ slug, klass }: { slug: string; klass: string }) {
    const [url] = useSharedState<string | null>(slug + '/token', { empty: () => null, sanitize, isEmpty: v => v === null })
    const src = useImageUrl(url ?? undefined)
    const { shape, tint } = recruitStyle(klass)
    const armor = shape === 'helm' || shape === 'horns'
    const hood = shape === 'hood' || shape === 'mask'
    if (src) return <Box component="img" alt="" src={src} sx={{ width: 62, height: 62, borderRadius: '50%', objectFit: 'cover', border: '2px solid ' + gold.bright }} />
    return <svg width="92" height="86" viewBox="0 0 96 90" aria-hidden="true" fill={MAP_BACKDROP}>
        <circle cx="48" cy="47" r="34" fill={tint}/>
        <circle cx="48" cy="47" r="39" stroke={gold.bright} strokeDasharray="44 3 1 3" fill="none"/>
        <path fill={chrome.text} d="M15 16l1 4 4 1-4 1-1 4-1-4-4-1 4-1zm68 20 1 3 3 1-3 1-1 3-1-3-3-1 3-1z"/>
        <path d="M0 90 9 73 32 61 24 52 30 28 48 14 66 28 72 52 64 61 87 73 96 90" stroke={gold.bright}/>
        {armor ? <>
            {shape === 'horns' && <path fill={gold.bright} d="M34 41Q9 39 12 10Q18 27 34 26ZM62 41Q87 39 84 10Q78 27 62 26Z"/>}
            <path fill={gold.bright} d="M26 43 30 27 48 15 66 27 70 43 51 39 48 57 45 39ZM28 47 39 53 44 65 30 58ZM68 47 57 53 52 65 66 58Z"/>
            <path d="M48 16 48 36 30 40 33 29Z"/>
            <path fill={tint} d="M48 8 52 24 48 34 44 24Z"/>
        </> : <>
            <path fill={tint} d="M24 52 32 28 48 15 64 28 72 52 60 38 48 32 36 38Z"/>
            <path fill="none" stroke={gold.bright} strokeWidth="2" d="M28 55 37 39 48 33 59 39 68 55"/>
            {hood ? <path fill={shape === 'mask' ? tint : green.mid} d="M24 49 48 58 72 49 61 65 43 73 28 62Z"/>
                : <path fill={chrome.text} d="M48 4 51 20 63 23 51 26 48 38 45 26 33 23 45 20Z"/>}
            {shape === 'crown' && <path fill={gold.bright} d="M34 32 20 11 41 24ZM62 32 76 11 55 24Z"/>}
        </>}
        <path fill={chrome.text} d="M35 44 44 46 41 48ZM61 44 52 46 55 48Z"/>
        <path fill={tint} d="M6 90 13 75 23 69 40 90ZM90 90 83 75 73 69 56 90Z"/>
        <path stroke={gold.bright} fill="none" d="M11 74 24 67 45 81M85 74 72 67 51 81"/>
        <path fill={gold.bright} d="M48 75 53 82 48 89 43 82Z"/>
    </svg>
}

export function RecruitArt(props: { slug: string; klass: string }) {
    return <SheetReadOnlyProvider value><Portrait {...props} /></SheetReadOnlyProvider>
}
