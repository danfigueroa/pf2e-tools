import { memo } from 'react'
import { Box, Button, Paper, Typography } from '@mui/material'
import { useInView } from '../../../motion/useInView'
import { gold, MYTHIC_COLOR, parchment, rule, status, greenInk } from '../../../theme'
import { d20Average, type PersonStats } from '../stats'
import { CountUp, PersonAvatar } from './ui'
import { grow, reveal } from './style'
import { tr } from '../../../i18n'

const Stat = ({ label, value, tone, shown, decimals }: { label: string; value: number | null; tone?: string; shown: boolean; decimals?: number }) => (
    <Box sx={{ minWidth: 0 }}>
        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', lineHeight: 1.2 }}>{label}</Typography>
        <Typography sx={{ fontWeight: 700, color: tone, fontVariantNumeric: 'tabular-nums' }}>
            {value === null ? '—' : <CountUp value={value} decimals={decimals} shown={shown} duration={800} />}
        </Typography>
    </Box>
)

/** As 20 faces em miniatura: o 1 em vermelho, o 20 em ouro. */
const MiniHist = ({ hist, shown }: { hist: number[]; shown: boolean }) => {
    const max = Math.max(1, ...hist)
    return (
        <Box aria-hidden sx={{ display: 'flex', alignItems: 'flex-end', gap: '2px', height: 28, mt: 1.25 }}>
            {hist.map((n, i) => (
                <Box
                    key={i}
                    sx={{
                        ...grow(shown, n / max, 'y', i),
                        flex: '1 1 0', height: '100%', borderRadius: '2px 2px 0 0',
                        backgroundColor: i === 19 ? gold.main : i === 0 ? status.error : n > 0 ? greenInk.light : rule,
                        opacity: n > 0 ? 1 : 0.4,
                    }}
                />
            ))}
        </Box>
    )
}

/** O resumo de uma pessoa na sessão aberta. */
export const PersonCard = memo(({ person: p, index, onRolls }: { person: PersonStats; index: number; onRolls: () => void }) => {
    const [ref, shown] = useInView<HTMLDivElement>()
    return (
        <Paper ref={ref} variant="outlined" sx={{ ...reveal(shown, index), p: 2, borderRadius: 3, background: `linear-gradient(135deg,${p.color}14,transparent)`, backgroundColor: parchment.paper, minWidth: 0 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1.25, minWidth: 0 }}>
                <PersonAvatar slug={p.slug} name={p.name} color={p.color} size={32} />
                <Typography sx={{ fontWeight: 700, minWidth: 0 }} noWrap>{p.name}</Typography>
            </Box>
            <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 1 }}>
                <Stat label={tr("Rolagens", 'Rolls')} value={p.rolls} shown={shown} />
                <Stat label={tr("Testes", 'Checks')} value={p.checks} shown={shown} />
                <Stat label={tr("Média no d20", 'd20 average')} value={d20Average(p)} decimals={1} shown={shown} />
                <Stat label={tr("Tirou 20", 'Rolled 20')} value={p.nat20} tone={p.nat20 ? gold.deep : undefined} shown={shown} />
                <Stat label={tr("Tirou 1", 'Rolled 1')} value={p.nat1} tone={p.nat1 ? status.error : undefined} shown={shown} />
                <Stat label={tr("Pontos Míticos", 'Mythic Points')} value={p.mythic} tone={p.mythic ? MYTHIC_COLOR : undefined} shown={shown} />
            </Box>
            {(p.damage > 0 || p.best) && (
                <Box sx={{ mt: 1, display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 1 }}>
                    {p.best && <Stat label={tr("Maior teste", 'Highest check')} value={p.best.total} shown={shown} />}
                    {p.damage > 0 && <Stat label={tr("Dano rolado", 'Damage rolled')} value={p.damage} shown={shown} />}
                    {p.biggestHit && <Stat label={tr("Maior dano", 'Biggest damage')} value={p.biggestHit.total} shown={shown} />}
                </Box>
            )}
            {p.checks > 0 && <MiniHist hist={p.hist} shown={shown} />}
            <Button fullWidth variant="outlined" sx={{ mt: 1.5 }} onClick={onRolls}>{tr('Ver rolagens', 'View rolls')}</Button>
        </Paper>
    )
})
