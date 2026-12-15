import type { ReactNode } from 'react'
import { Box, Typography } from '@mui/material'
import { AutoAwesome, Backpack, EmojiEvents, MenuBook } from '@mui/icons-material'
import { chrome, displayFont, gold, green } from '../../../theme'

const marks = { spell: MenuBook, feat: EmojiEvents, special: AutoAwesome, item: Backpack }

export function DetailBanner({ kind, label, children, controls }: {
    kind: keyof typeof marks
    label: string
    children: ReactNode
    controls?: ReactNode
}) {
    const Mark = marks[kind]
    return (
        <Box sx={{
            color: chrome.text, position: 'relative', isolation: 'isolate', overflow: 'hidden',
            background: `radial-gradient(ellipse at top left, ${green.mid}, ${green.deepest} 85%)`,
            borderBottom: `2px solid ${gold.bright}`, px: { xs: 2, sm: 3 }, pt: 1.5, pb: 2.5,
            '@media (prefers-reduced-motion: no-preference)': {
                '& .insignia': { transition: 'transform 650ms cubic-bezier(.2,.85,.2,1)' },
                '&:hover .insignia, &:focus-within .insignia': { transform: 'rotate(45deg)' },
            },
        }}>
            <Box aria-hidden className="insignia" sx={{ position: 'absolute', zIndex: -1, right: 16, bottom: -82,
                width: 176, height: 176, borderRadius: '50%', border: `4px double ${gold.bright}44`,
                '&:before, &:after': { content: '""', position: 'absolute', inset: '14%', border: `1px solid ${gold.bright}55` },
                '&:after': { transform: 'rotate(45deg)' },
            }} />
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1, color: gold.bright }}>
                <Mark />
                <Typography sx={{ flex: 1, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.14em', fontSize: '.78rem' }}>
                    {label}
                </Typography>
                <Box sx={{ display: 'flex', gap: .75, '& .MuiIconButton-root': { width: 40, height: 40, color: chrome.text,
                    bgcolor: chrome.active, '&:hover, &:focus-visible': { outline: `1px solid ${gold.bright}` } } }}>
                    {controls}
                </Box>
            </Box>
            <Typography component="h2" variant="h5" sx={{ fontFamily: displayFont, fontWeight: 700, lineHeight: 1.25, overflowWrap: 'anywhere' }}>
                {children}
            </Typography>
        </Box>
    )
}
