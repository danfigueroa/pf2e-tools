import { Box, DialogTitle, type DialogProps } from '@mui/material'
import { EmbedDialog } from './EmbedDialog'
import { Die3D } from '../../../motion/D20'
import { useReducedMotion } from '../../../motion/motion'
import { chrome, displayFont, gold, green } from '../../../theme'

export function RollFrame(props: DialogProps) {
    const reduced = useReducedMotion()
    return (
        <EmbedDialog {...props} fullWidth maxWidth="sm" transitionDuration={reduced ? 0 : undefined}
            slotProps={{ paper: { sx: {
                '&&': { m: 1, width: 'calc(100% - 16px)' }, maxWidth: 520, maxHeight: 'calc(100% - 24px)',
                borderRadius: 3, containerType: 'inline-size', border: `1px solid ${gold.main}88`,
                '& .MuiDialogActions-root': { flexWrap: 'wrap', rowGap: 1 },
                '&& .MuiDialogContent-root': { p: 2.5, '@container (max-width: 400px)': { p: 1.5 } },
            } } }} />
    )
}

export function RollTitle({ color, children }: { color: string; children: React.ReactNode }) {
    return (
        <DialogTitle sx={{
            display: 'flex', gap: 1.75, alignItems: 'center', color: chrome.text, p: 2,
            background: `radial-gradient(ellipse at 0 0, ${green.mid}, ${green.deepest} 80%)`,
            borderBottom: `2px solid ${gold.main}`, fontFamily: displayFont, fontWeight: 700,
            '@container (max-width: 400px)': { p: 1.25, gap: 1, maxHeight: '25dvh', overflowY: 'auto', alignItems: 'safe center' },
            '& .MuiTypography-body2': { color: chrome.textSoft },
        }}>
            <Box sx={{ width: 62, height: 62, flexShrink: 0, filter: `drop-shadow(0 0 10px ${color}77)`,
                '@container (max-width: 400px)': { width: 40, height: 40 },
                '@media (prefers-reduced-motion: no-preference)': { transition: 'transform 300ms', '&:hover': { transform: 'rotate(18deg)' } } }}>
                <Die3D value={20} animate={false} color={color} />
            </Box>
            <Box component="span" sx={{ overflowWrap: 'anywhere', lineHeight: 1.25 }}>{children}</Box>
        </DialogTitle>
    )
}
