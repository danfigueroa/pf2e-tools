import { keyframes } from '@emotion/react'
import { gold, green, parchment, rule } from '../../../theme'

const orbit = keyframes`
    to { transform: rotate(90deg); }
`
const gleam = keyframes`
    0%,100% { opacity: .15; }
    45% { opacity: 1; }
`

export const emblemMotion = {
    '@media (prefers-reduced-motion: no-preference)': {
        '& .seal': { transition: 'transform 320ms cubic-bezier(.22,1.55,.4,1)' },
        '&:hover .seal, &:focus-visible .seal': { transform: 'translateY(-3px) scale(1.08)' },
        '&:hover .orbit, &:focus-visible .orbit': { animation: `${orbit} 850ms cubic-bezier(.25,1,.5,1)` },
        '&:hover .glint, &:focus-visible .glint': { animation: `${gleam} 850ms ease-in-out` },
    },
}

export const collectionGrid = {
    display: 'grid', gap: 1, p: { xs: 1, sm: 1.5 },
    gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 310px), 1fr))',
}

export const collectionTile = {
    minWidth: 0, overflowWrap: 'anywhere', borderRadius: 2, border: `1px solid ${rule}`,
    background: `linear-gradient(105deg, ${gold.main}10, transparent 68%)`,
    '&:hover, &:focus-within': { borderColor: gold.main, bgcolor: parchment.page },
    '@media (prefers-reduced-motion: no-preference)': {
        transition: 'transform 180ms, box-shadow 180ms, border-color 180ms',
        '&:is(button,[role="button"]):hover, &:focus-within': { transform: 'translateY(-2px)', boxShadow: `0 4px 10px ${green.deepest}1f` },
        '& .seal': { transition: 'transform 330ms cubic-bezier(.2,1.8,.4,1)' },
        '&:hover .seal, &:focus-within .seal': { transform: 'rotate(-10deg) scale(1.1)' },
    },
}
