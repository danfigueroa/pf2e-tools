import { Box } from '@mui/material'
import first from '../../../assets/spells-0.webp'
import second from '../../../assets/spells-1.webp'
import third from '../../../assets/spells-2.webp'
import strip from '../../../assets/spells-3.webp'
import presets from '../../../assets/spells-4.webp'
import { useImageUrl } from '../../../services/images'
import { gold } from '../../../theme'
import { spellArt } from '../spellArt'

const images = [first, second, third, strip, presets]

export function SpellPortrait({ name, dimmed, size, ritual }: { name: string; ritual?: boolean; dimmed?: boolean; size?: number }) {
    const { sheet, x, y, columns, rows, zoom } = spellArt(name, ritual)
    const url = useImageUrl(images[sheet] ?? `/spell-art/${sheet - images.length}.webp`)
    return <Box component="span" aria-hidden sx={{
        display: 'block', width: size ?? { xs: 68, sm: 88 }, aspectRatio: '1', flexShrink: 0, position: 'relative',
        overflow: 'hidden', borderRadius: 1.5, bgcolor: gold.main + '22',
        filter: dimmed ? 'grayscale(85%)' : undefined,
        '&::after': {
            content: '""', position: 'absolute', inset: 0, borderRadius: 'inherit',
            boxShadow: `inset 0 0 0 1px ${gold.main}88`,
        },
        '@media (prefers-reduced-motion: no-preference)': {
            '& .spell-paint': { transition: 'transform 420ms ease-out, filter 300ms' },
            '.spell-card:is(:hover,:focus-within,:active) & .spell-paint': {
                transform: 'scale(1.12) rotate(-3deg)', filter: 'brightness(1.18)',
            },
        },
    }}>
        <Box component="span" className="spell-paint" sx={{ position: 'absolute', inset: 0 }}>
            {url && <Box component="img" loading="lazy" decoding="async" alt="" src={url} sx={{
                position: 'absolute', top: '50%', left: '50%', transform: `translate(-${x}%, -${y}%)`,
                width: `${zoom ? zoom * 100 : columns * 110}%`, height: `${zoom ? zoom * 100 : rows * (sheet === 2 ? 116 : 110)}%`,
                maxWidth: 'none', pointerEvents: 'none',
            }} />}
        </Box>
    </Box>
}
