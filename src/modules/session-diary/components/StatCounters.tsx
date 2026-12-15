import { CalendarMonth, Groups, Casino, QueryStats, AutoAwesome, LocalFireDepartment, Stars, TrendingDown, CheckCircleOutline } from '@mui/icons-material'
import { memo } from 'react'
import { Box, Typography } from '@mui/material'
import { useInView } from '../../../motion/useInView'
import { gold, green, onFrame } from '../../../theme'
import { d20Average, type TableTotals } from '../stats'
import { CountUp } from './ui'
import { reveal, TONE } from './style'
import type { AwardTone } from '../awards'
import { tr } from '../../../i18n'

interface Props {
    totals: TableTotals
    /** Na mesa inteira entra "Sessões"; na sessão, "Quem rolou". */
    scope: 'session' | 'table'
}

interface Tile {
    icon: typeof Casino
    label: string
    value: number
    decimals?: number
    tone?: AwardTone
}

/** A faixa de números grandes do topo: contam do zero quando aparecem. */
export const StatCounters = memo(({ totals: t, scope }: Props) => {
    const [ref, shown] = useInView<HTMLDivElement>()
    const avg = d20Average(t)
    const tiles: Tile[] = [
        scope === 'table' ? { icon: CalendarMonth, label: tr('Sessões', 'Sessions'), value: t.sessions } : { icon: Groups, label: tr('Pessoas que rolaram', 'People who rolled'), value: t.people },
        { icon: Casino, label: tr('Rolagens', 'Rolls'), value: t.rolls },
        { icon: CheckCircleOutline, label: tr('Testes de d20', 'd20 checks'), value: t.checks },
        { icon: Stars, label: tr('Vezes que saiu 20', 'Times a 20 came up'), value: t.nat20, tone: 'gold' },
        { icon: TrendingDown, label: tr('Vezes que saiu 1', 'Times a 1 came up'), value: t.nat1, tone: 'bad' },
        ...(avg !== null ? [{ icon: QueryStats, label: tr('Média no d20', 'd20 average'), value: avg, decimals: 1 }] : []),
        { icon: LocalFireDepartment, label: tr('Dano rolado', 'Damage rolled'), value: t.damage, tone: 'green' },
        ...(t.mythic > 0 ? [{ icon: AutoAwesome, label: tr('Pontos Míticos gastos', 'Mythic Points spent'), value: t.mythic, tone: 'mythic' as const }] : []),
    ]
    return (
        <Box
            ref={ref}
            sx={{
                display: 'grid',
                gridTemplateColumns: 'repeat(2,minmax(0,1fr))',
                '@container (min-width: 480px)': { gridTemplateColumns: 'repeat(4,minmax(0,1fr))' },
                '@container (min-width: 980px)': { gridTemplateColumns: `repeat(${tiles.length},minmax(0,1fr))` },
                gap: .75,
                p: { xs: 1, sm: 2 },
                borderRadius: 3,
                background: `linear-gradient(135deg, ${green.deepest} 0%, ${green.main} 55%, ${green.mid} 100%)`,
                borderBottom: `2px solid ${gold.main}`,
            }}
        >
            {tiles.map((tile, i) => (
                <Box key={tile.label} sx={{ ...reveal(shown, i), minWidth: 0, py: 1, px: .75, textAlign: 'center',
                    borderRadius: 2, bgcolor: onFrame.paper + '09', border: `1px solid ${onFrame.paper}15`,
                    '@media (prefers-reduced-motion: no-preference)': { '& svg': { transition: 'transform 260ms' }, '&:hover svg': { transform: 'translateY(-2px) rotate(10deg)' } },
                    '@container (max-width: 479px)': {
                        display: 'grid', gridTemplateColumns: '22px minmax(0,1fr)', alignItems: 'center', columnGap: .5,
                        textAlign: 'left', py: .625, '& > svg': { gridRow: '1 / 3', fontSize: 18 },
                        '& > div': { fontSize: '1.15rem' }, '& > span': { mt: 0, fontSize: '.75rem' },
                        '&:last-child:nth-child(odd)': { gridColumn: '1 / -1' },
                    } }}>
                    <tile.icon sx={{ color: gold.bright, fontSize: 22 }} />
                    <Typography
                        component="div"
                        sx={{
                            fontWeight: 800, fontSize: '1.55rem', overflowWrap: 'anywhere', lineHeight: 1.1,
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
