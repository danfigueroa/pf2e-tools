import type { ReactNode } from 'react'
import { Box, Button, Paper } from '@mui/material'
import { BlurCircular, Brush, Close, Image } from '@mui/icons-material'
import { chrome, gold, green } from '../../../theme'
import { tr } from '../../../i18n'

const panels = {
    draw: { icon: Brush, label: tr('Desenhar', 'Draw') },
    area: { icon: BlurCircular, label: tr('Área de efeito', 'Area of effect') },
    image: { icon: Image, label: tr('Imagem do mapa', 'Map image') },
}

export function MapToolPanel({ tool, children, onClose }: { tool: keyof typeof panels; children: ReactNode; onClose: () => void }) {
    const { icon: Icon, label } = panels[tool]
    return (
        <Paper elevation={6} onPointerDown={e => e.stopPropagation()} sx={{
            mt: 'auto', flexShrink: 0, p: 1.5, width: tool === 'area' ? 372 : 320,
            maxWidth: '100%', maxHeight: 'calc(100% - 60px)', overflow: 'auto',
            display: 'flex', flexDirection: 'column', gap: 1.5, borderRadius: 3,
            '& .MuiToggleButton-root': { textTransform: 'none', fontWeight: 700 },
            '& .MuiToggleButton-root.Mui-selected': { bgcolor: green.main, color: chrome.text },
            '@media (prefers-reduced-motion: no-preference)': {
                '@keyframes mapPanelIn': { from: { opacity: .4, transform: 'translateY(10px)' }, to: { opacity: 1, transform: 'none' } },
                animation: 'mapPanelIn 180ms ease-out',
            },
        }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mx: -1.5, mt: -1.5, px: 1.5, py: .5,
                bgcolor: green.main, color: chrome.text, fontWeight: 700, borderBottom: `2px solid ${gold.main}` }}>
                <Icon sx={{ color: gold.bright }} fontSize="small" />{label}
                <Button size="small" aria-label={tr('Voltar a mover', 'Back to move')} onClick={onClose} endIcon={<Close />}
                    sx={{ ml: 'auto', color: chrome.text, '&:hover': { bgcolor: green.mid } }}>Esc</Button>
            </Box>
            {children}
        </Paper>
    )
}
