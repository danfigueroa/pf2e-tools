import { StatsArt } from './StatsArt'
import { memo } from 'react'
import { Box, Typography } from '@mui/material'
import { useInView } from '../../../motion/useInView'
import { gold, green, onFrame } from '../../../theme'
import { d20Average, type TableTotals } from '../stats'
import { CountUp } from './ui'
import { grow, reveal, TONE } from './style'
import type { AwardTone } from '../awards'
import { tr } from '../../../i18n'

interface Props {
    totals: TableTotals
    /** Na mesa inteira entra "Sessões"; na sessão, "Quem rolou". */
    scope: 'session' | 'table'
}

interface Tile {
    art: string
    label: string
    value: number
    distribution?: boolean
    decimals?: number
    tone?: AwardTone
}

/** A faixa de números grandes do topo: contam do zero quando aparecem. */
export const StatCounters = memo(({ totals: t, scope }: Props) => {
    const [ref, shown] = useInView<HTMLDivElement>()
    const peak = Math.max(1, ...t.hist)
    const avg = d20Average(t)
    const tiles: Tile[] = [
        scope === 'table' ? { art: 'glory', label: tr('Sessões', 'Sessions'), value: t.sessions } : { art: 'legend', label: tr('Pessoas que rolaram', 'People who rolled'), value: t.people },
        { art: 'rolls', label: tr('Rolagens', 'Rolls'), value: t.rolls },
        { art: 'legend', label: tr('Testes de d20', 'd20 checks'), value: t.checks, distribution: true },
        { art: 'nat20', label: tr('Vezes que saiu 20', 'Times a 20 came up'), value: t.nat20, tone: 'gold' },
        { art: 'nat1', label: tr('Vezes que saiu 1', 'Times a 1 came up'), value: t.nat1, tone: 'bad' },
        ...(avg !== null ? [{ art: 'avg', label: tr('Média no d20', 'd20 average'), value: avg, decimals: 1 }] : []),
        { art: 'damage', label: tr('Dano rolado', 'Damage rolled'), value: t.damage, tone: 'green' },
        ...(t.mythic > 0 ? [{ art: 'mythic', label: tr('Pontos Míticos gastos', 'Mythic Points spent'), value: t.mythic, tone: 'mythic' as const }] : []),
    ]
    return (
        <Box
            ref={ref}
            sx={{
                display: 'grid',
                gridTemplateColumns: 'repeat(2,minmax(0,1fr))',
                '@container (min-width: 620px)': { gridTemplateColumns: tiles.length === 6 ? 'repeat(3,minmax(0,1fr))' : 'repeat(4,minmax(0,1fr))' },
                gap: { xs: 1, sm: 1.5 },
                p: { xs: 1, sm: 2 },
                borderRadius: 3,
                background: `linear-gradient(135deg, ${green.deepest} 0%, ${green.main} 55%, ${green.mid} 100%)`,
                borderBottom: `2px solid ${gold.main}`,
            }}
        >
            {tiles.map((tile, i) => (
                <Box key={tile.label} sx={{ ...reveal(shown, i), minWidth: 0, p: { xs: 1.5, sm: 2 }, position: 'relative', overflow: 'hidden',
                    minHeight: { xs: 128, sm: 142 }, display: 'flex', flexDirection: 'column', justifyContent: 'flex-end',
                    borderRadius: 2, bgcolor: onFrame.paper + '09', borderTop: `2px solid ${tile.tone ? TONE[tile.tone].accent : gold.main}`,
                    '@media (prefers-reduced-motion: no-preference)': { '& .stats-art': { transition: 'transform 460ms ease' }, '&:hover .stats-art': { transform: 'scale(1.1)' } },
                    gridColumn: tile.distribution && tiles.length % 2 === 1 ? 'span 2' : undefined,
                    '& > .MuiTypography-root': { position: 'relative' },
                    ...(tile.distribution && t.checks > 0 && tiles.length % 2 === 1 && {
                        '@container (min-width: 440px)': {
                            display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 2.5fr)',
                            gridTemplateRows: '1fr auto', columnGap: 2, alignItems: 'end',
                            '& figure': { gridColumn: 2, gridRow: '1 / 3', alignSelf: 'stretch', mb: 0 },
                        },
                    }),
                }}>
                    {(!tile.distribution || !t.checks) && (
                        <Box sx={{ position: 'absolute', top: 0, right: 0, width: { xs: 94, sm: 132 },
                            maskImage: 'radial-gradient(ellipse at 66% 30%, black 16%, transparent 67%)' }}>
                            <StatsArt subject={tile.art} />
                        </Box>
                    )}
                    {tile.distribution && t.checks > 0 && (
                        <Box component="figure" aria-label={tr('Faces 1 a 20', 'Faces 1 to 20')} sx={{
                            m: 0, flex: 1, display: 'grid', gridTemplateColumns: 'repeat(20,minmax(0,1fr))',
                            gap: '2px', minHeight: 78, mb: 1, containerType: 'inline-size',
                        }}>
                            {t.hist.map((count, index) => {
                                const face = index + 1
                                return (
                                    <Box key={face} title={`${face} · ${count}×`} sx={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr)', gridTemplateRows: '1fr 16px' }}>
                                        <Box sx={{ ...grow(shown, count / peak, 'y', index), '@media (prefers-reduced-motion: reduce)': { transition: 'none' }, borderRadius: '2px 2px 0 0',
                                            bgcolor: face === 20 ? gold.bright : onFrame.sunken }} />
                                        <Box aria-hidden sx={{ display: 'flex', justifyContent: 'center', alignItems: 'end',
                                            fontSize: '.68rem', lineHeight: 1, color: onFrame.paper,
                                            '@container (max-width: 290px)': { visibility: face === 1 || face % 5 === 0 ? 'visible' : 'hidden' },
                                            '@container (max-width: 145px)': { visibility: face === 1 || face === 10 || face === 20 ? 'visible' : 'hidden' },
                                        }}>{face}</Box>
                                    </Box>
                                )
                            })}
                        </Box>
                    )}
                    <Typography
                        component="div"
                        sx={{
                            fontWeight: 800, fontSize: { xs: '1.8rem', sm: '2.25rem' }, overflowWrap: 'anywhere', lineHeight: 1.1,
                            fontVariantNumeric: 'tabular-nums',
                            color: tile.tone === 'gold' ? gold.bright : tile.tone ? lighten(TONE[tile.tone].accent) : onFrame.paper,
                        }}
                    >
                        <CountUp value={tile.value} decimals={tile.decimals} shown={shown} />
                    </Typography>
                    <Typography variant="caption" sx={{ color: `${onFrame.paper}CC`, display: 'block', mt: .5, fontWeight: 600, fontSize: '.81rem', lineHeight: 1.2 }}>
                        {tile.label}
                    </Typography>
                </Box>
            ))}
        </Box>
    )
})

// Sobre o verde escuro, o vermelho e o vinho do pergaminho somem: clareia misturando com branco (em hex, como todo o tema).
function lighten(hex: string): string {
    const n = parseInt(hex.slice(1), 16)
    const mix = (c: number) => Math.round(c + (255 - c) * 0.45).toString(16).padStart(2, '0')
    return `#${mix(n >> 16)}${mix((n >> 8) & 0xff)}${mix(n & 0xff)}`
}
