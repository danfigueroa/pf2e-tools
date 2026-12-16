import { memo, useEffect, useRef, useState } from 'react'
import { Box, ButtonBase, Paper, Typography } from '@mui/material'
import { StatsArt } from './StatsArt'
import { useInView } from '../../../motion/useInView'
import { pulseAnimation, useReducedMotion, type Pulse } from '../../../motion/motion'
import { chrome, displayFont, ink, parchment, rule } from '../../../theme'
import type { Award } from '../awards'
import { CountUp, PersonAvatar } from './ui'
import { reveal, TONE } from './style'
import { locale, tr } from '../../../i18n'

/** Os dois primeiros ganham cartão maior: são o "quem tirou mais 20" e "o mais azarado". */
const FEATURED = 2

interface Props {
    awards: Award[]
    /** Troféu de uma noite: tocar abre aquela sessão. */
    onOpenDay?: (day: string) => void
}

/** O hall da fama: um cartão por troféu, entrando em sequência quando a grade aparece. */
export const AwardGrid = memo(({ awards, onOpenDay }: Props) => {
    const featured = awards.slice(0, FEATURED)
    const rest = awards.slice(FEATURED)
    return (
        <Box sx={{ display: 'grid', gap: 1.5 }}>
            <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%,260px), 1fr))', gap: 1.5 }}>
                {featured.map((a, i) => <AwardCard key={a.id} award={a} big index={i} onOpenDay={onOpenDay} />)}
            </Box>
            <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%,260px), 1fr))', gap: 1.5 }}>
                {rest.map((a, i) => <AwardCard key={a.id} award={a} index={i + FEATURED} onOpenDay={onOpenDay} />)}
            </Box>
        </Box>
    )
})

interface CardProps {
    award: Award
    big?: boolean
    index: number
    onOpenDay?: (day: string) => void
}

const AwardCard = memo(({ award: a, big, index, onOpenDay }: CardProps) => {
    const [ref, shown] = useInView<HTMLDivElement>()
    const tone = TONE[a.tone]
    const w = a.winner
    const pulse = useWinnerPulse(w?.person.key ?? null)
    const decimals = w && !Number.isInteger(w.value) ? 1 : 0
    const openDay = w?.day && onOpenDay ? () => onOpenDay(w.day!) : undefined
    return (
        <Paper
            ref={ref}
            variant="outlined"
            sx={{
                ...reveal(shown, index % 3),
                position: 'relative', overflow: 'hidden', minWidth: 0, borderRadius: 3,
                '@media (prefers-reduced-motion: no-preference)': {
                    '& .stats-art': { transition: 'transform 500ms ease' },
                    '&:hover .stats-art, &:focus-within .stats-art': { transform: 'scale(1.1) rotate(-4deg)' },
                },
                p: 2, overflowWrap: 'anywhere', borderColor: rule, bgcolor: parchment.paper,
                animation: pulseAnimation(pulse),
            }}
        >
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, m: -2, mb: 2, pr: 1.5,
                bgcolor: chrome.hero, borderBottom: `3px solid ${tone.accent}`, overflow: 'hidden' }}>
                <Box sx={{ width: big ? { xs: 100, sm: 145 } : 94, flexShrink: 0, alignSelf: 'stretch',
                    display: 'grid', alignContent: 'center', maskImage: 'linear-gradient(90deg, black 74%, transparent)' }}>
                    <StatsArt subject={a.id} />
                </Box>
                <Box sx={{ minWidth: 0, py: 1.5 }}>
                    <Typography sx={{ fontFamily: displayFont, fontWeight: 700, color: chrome.text,
                        fontSize: big ? '1.15rem' : '1rem', lineHeight: 1.2 }}>
                        {a.title}
                    </Typography>
                    <Typography variant="caption" sx={{ display: 'block', color: chrome.textSoft, lineHeight: 1.35, mt: .5 }}>{a.blurb}</Typography>
                </Box>
            </Box>

            {w ? (
                <>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25, minWidth: 0 }}>
                        <PersonAvatar slug={w.person.slug} name={w.person.name} color={w.person.color} size={big ? 48 : 40} />
                        <Box sx={{ minWidth: 0, flex: 1 }}>
                            <Typography sx={{ fontWeight: 700, lineHeight: 1.2 }}>{w.person.name}</Typography>
                            {w.detail && (openDay ? (
                                <ButtonBase onClick={openDay} sx={{ typography: 'caption', color: tone.text, textDecoration: 'underline', textAlign: 'left' }}>
                                    {w.detail}
                                </ButtonBase>
                            ) : (
                                <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }} noWrap>{w.detail}</Typography>
                            ))}
                        </Box>
                        <Typography
                            component="div"
                            sx={{ fontWeight: 800, fontSize: big ? '2.2rem' : '1.6rem', lineHeight: 1, color: tone.text, fontVariantNumeric: 'tabular-nums', maxWidth: '45%' }}
                        >
                            <CountUp value={w.value} decimals={decimals} shown={shown} format={(n) => (n === w.value ? w.label : formatLike(w.label, n, decimals))} />
                        </Typography>
                    </Box>
                    {a.runnerUp && (
                        <Typography variant="caption" sx={{ display: 'block', mt: 1, color: ink.secondary }}>
                            {tr('2º lugar: ', '2nd place: ')}{a.runnerUp.person.name} ({a.runnerUp.label})
                        </Typography>
                    )}
                </>
            ) : a.tie ? (
                <Typography variant="body2" sx={{ color: ink.secondary }}>
                    <b>{tr('Empate', 'Tie')}</b> {tr('entre ', 'between ')}{joinNames(a.tie.names)}{tr(', com ', ', with ')}{a.tie.label} {tr('cada.', 'each.')}</Typography>
            ) : (
                <Typography variant="body2" sx={{ color: ink.secondary, fontStyle: 'italic' }}>
                    {tr('Ninguém ainda: falta rolar mais.', 'Nobody yet: more rolling needed.')}</Typography>
            )}
        </Paper>
    )
})

const joinNames = (names: string[]) =>
    names.length <= 1 ? names.join('') : `${names.slice(0, -1).join(', ')}${tr(' e ', ' and ')}${names[names.length - 1]}`

/** Durante a contagem, o rótulo acompanha o número: "7×" passa por "3×", "+2" por "+1". */
function formatLike(label: string, n: number, decimals: number): string {
    const text = n.toLocaleString(locale, { minimumFractionDigits: decimals, maximumFractionDigits: decimals })
    if (label.endsWith('×')) return `${text}×`
    if (label.startsWith('+')) return n > 0 ? `+${text}` : text
    const unit = label.match(/^\S+\s+(.+)$/)
    return unit ? `${text} ${unit[1]}` : text
}

/**
 * Brilho dourado quando o troféu troca de dono com a página aberta (a sessão ao
 * vivo). O primeiro vencedor não brilha: é só a página carregando.
 */
function useWinnerPulse(key: string | null): Pulse | null {
    const reduced = useReducedMotion()
    const prev = useRef(key)
    const [pulse, setPulse] = useState<Pulse | null>(null)
    useEffect(() => {
        if (prev.current === key) return
        const had = prev.current !== null
        prev.current = key
        if (had && key !== null && !reduced) setPulse((p) => ({ kind: 'turn', id: (p?.id ?? 0) + 1 }))
    }, [key, reduced])
    return pulse
}
