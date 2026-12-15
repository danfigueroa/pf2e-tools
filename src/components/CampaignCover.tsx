import type { ReactNode } from 'react'
import { Box, DialogTitle, Typography, type SxProps, type Theme } from '@mui/material'
import { useImageUrl } from '../services/images'
import { chrome, displayFont, gold } from '../theme'
import atlas from '../assets/campaign-atlas.webp'
import journal from '../assets/campaign-journal.webp'

type Volume = 'wiki' | 'journal'

/** Gravura ao fundo, à direita, sumindo para a esquerda. O pai precisa de `position: relative` e `isolation: isolate`. */
export function Engraving({ src, sx }: { src: string; sx?: SxProps<Theme> }) {
    const url = useImageUrl(src)
    return <Box component="img" src={url ?? undefined} alt="" aria-hidden sx={[{
        position: 'absolute', inset: '0 0 0 auto', height: 1, width: { xs: '62%', sm: '54%' },
        objectFit: 'cover', objectPosition: 'center', pointerEvents: 'none', zIndex: -1,
        maskImage: 'linear-gradient(90deg, transparent, black 48%)',
    }, ...(Array.isArray(sx) ? sx : [sx])]} />
}

export function CampaignEngraving({ volume }: { volume: Volume }) {
    return <Engraving src={volume === 'wiki' ? atlas : journal} />
}

export function CampaignCover({ volume, label, title, children }: {
    volume: Volume; label?: string; title: string; children?: ReactNode
}) {
    return <Box component="header" sx={{
        position: 'relative', isolation: 'isolate', overflow: 'hidden', bgcolor: chrome.hero, color: chrome.text,
        border: `1px solid ${chrome.lineStrong}`, borderBottom: `3px solid ${gold.main}`, borderRadius: 3,
        px: { xs: 2, sm: 3.5 }, py: { xs: 2.5, sm: 4 }, minHeight: { xs: 150, sm: 195 },
        display: 'flex', flexDirection: 'column', justifyContent: 'center',
    }}>
        <CampaignEngraving volume={volume} />
        <Box sx={{ maxWidth: '66%', overflowWrap: 'anywhere' }}>
            {label && <Typography variant="overline" sx={{ color: gold.bright }}>{label}</Typography>}
            <Typography component="h1" variant="h2" sx={{ color: chrome.text }}>{title}</Typography>
            {children && <Box sx={{ mt: 1.5, display: 'grid', justifyItems: 'start', gap: 1, '& .campaign-cover-action': { bgcolor: gold.bright, color: chrome.hero, borderRadius: 2, '&:hover': { bgcolor: chrome.text } } }}>{children}</Box>}
        </Box>
    </Box>
}

export function CampaignDialogTitle({ volume, children }: { volume: Volume; children: ReactNode }) {
    return <EngravedDialogTitle src={volume === 'wiki' ? atlas : journal}>{children}</EngravedDialogTitle>
}

/** Título de diálogo sobre a faixa escura, com a gravura de `src` à direita. */
export function EngravedDialogTitle({ src, children }: { src: string; children: ReactNode }) {
    return <DialogTitle sx={{
        position: 'relative', isolation: 'isolate', overflow: 'hidden', pr: '25%', mb: 1,
        bgcolor: chrome.hero, color: chrome.text, borderBottom: `2px solid ${gold.main}`,
        fontFamily: displayFont, overflowWrap: 'anywhere', '& img': { width: '30%', opacity: 0.6 },
    }}>
        <Engraving src={src} />{children}
    </DialogTitle>
}
