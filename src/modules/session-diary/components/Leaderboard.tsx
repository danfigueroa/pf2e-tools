import { memo, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Box, ButtonBase, Typography } from '@mui/material'
import { useInView } from '../../../motion/useInView'
import { useReducedMotion } from '../../../motion/motion'
import { StatsArt } from './StatsArt'
import { chrome, gold, greenInk, parchment, rule } from '../../../theme'
import { METRICS, MIN_CHECKS, type Scope } from '../awards'
import type { PersonStats } from '../stats'
import { CountUp, PersonAvatar } from './ui'
import { grow, reveal, TONE } from './style'
import { tr } from '../../../i18n'

interface Props {
    people: PersonStats[]
    scope: Scope
}

/**
 * O ranking por métrica: as barras crescem e, ao trocar de métrica, as linhas
 * deslizam até a posição nova (FLIP — mede antes e depois e anima só o
 * `transform`, sem refazer o layout a cada quadro).
 */
export const Leaderboard = memo(({ people, scope }: Props) => {
    const [metricId, setMetricId] = useState(METRICS[0].id)
    const metric = METRICS.find((m) => m.id === metricId) ?? METRICS[0]
    const [ref, shown] = useInView<HTMLDivElement>()
    const reduced = useReducedMotion()

    const rows = useMemo(() => {
        const list = people
            .map((p) => ({ p, value: metric.value(p, scope) }))
            .filter((r): r is { p: PersonStats; value: number } => r.value !== null)
            .sort((a, b) => b.value - a.value || a.p.name.localeCompare(b.p.name))
        const max = Math.max(1, ...list.map((r) => Math.abs(r.value)))
        let place = 0
        return list.map((r, index) => {
            if (r.value !== list[index - 1]?.value) place = index + 1
            return { ...r, place, fraction: Math.abs(r.value) / max }
        })
    }, [people, metric, scope])

    const nodes = useRef(new Map<string, HTMLElement>())
    const tops = useRef(new Map<string, number>())
    useLayoutEffect(() => {
        const moved: HTMLElement[] = []
        for (const [key, el] of nodes.current) {
            const before = tops.current.get(key)
            const now = el.offsetTop
            tops.current.set(key, now)
            if (reduced || before === undefined || before === now) continue
            el.style.transition = 'none'
            el.style.transform = `translateY(${before - now}px)`
            moved.push(el)
        }
        if (moved.length === 0) return
        const raf = requestAnimationFrame(() => {
            for (const el of moved) {
                el.style.transition = 'transform 520ms cubic-bezier(0.22, 1, 0.36, 1)'
                el.style.transform = ''
            }
        })
        return () => cancelAnimationFrame(raf)
    }, [rows, reduced])

    const tone = TONE[metric.tone]
    const decimals = metric.id === 'avg' ? 1 : 0
    return (
        <Box ref={ref}>
            <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(2,minmax(0,1fr))', gap: 1, mb: 2,
                '@container (min-width: 580px)': { gridTemplateColumns: 'repeat(3,minmax(0,1fr))' } }}>
                {METRICS.map(m => (
                    <ButtonBase key={m.id} aria-pressed={m.id === metricId} onClick={() => setMetricId(m.id)}
                        sx={{ justifyContent: 'start', gap: 1.25, pr: 1, textAlign: 'left', fontWeight: 700,
                            overflow: 'hidden', borderRadius: 2, lineHeight: 1.2, fontSize: '.9rem',
                            border: `1px solid ${rule}`, bgcolor: parchment.paper, color: greenInk.main,
                            '&[aria-pressed=true]': { bgcolor: chrome.hero, color: chrome.text, borderColor: gold.main },
                            '&:focus-visible': { outline: `2px solid ${gold.main}` },
                            '@media (prefers-reduced-motion: no-preference)': {
                                '& .stats-art': { transition: 'transform 340ms ease' },
                                '&:hover .stats-art': { transform: 'scale(1.12)' },
                            } }}>
                        <Box sx={{ width: { xs: 44, sm: 64 }, flexShrink: 0, overflow: 'hidden' }}><StatsArt subject={m.id} /></Box>
                        {m.label}
                    </ButtonBase>
                ))}
            </Box>
            {rows.length === 0 ? (
                <Typography color="text.secondary" sx={{ fontStyle: 'italic' }}>
                    {metric.id === 'avg' ? tr(`Ninguém fez ${MIN_CHECKS[scope]} testes ainda.`, `Nobody made ${MIN_CHECKS[scope]} checks yet.`) : tr('Ninguém ainda.', 'Nobody yet.')}
                </Typography>
            ) : (
                <Box sx={{ display: 'grid', gap: 0.75 }}>
                    {rows.map((r, i) => (
                        <Box
                            key={r.p.key}
                            ref={(el: HTMLElement | null) => { if (el) nodes.current.set(r.p.key, el); else nodes.current.delete(r.p.key) }}
                            sx={{
                                ...reveal(shown, i),
                                display: 'grid', gridTemplateColumns: '28px 44px minmax(0, 1fr) auto', alignItems: 'center', gap: 1,
                                p: 1.75, borderRadius: 2.5, backgroundColor: parchment.paper, border: `1px solid ${rule}`, borderLeft: `4px solid ${r.place === 1 ? gold.main : r.p.color}`,
                            }}
                        >
                            <Typography sx={{ fontWeight: 800, textAlign: 'center', color: r.place === 1 ? tone.text : 'text.secondary' }}>
                                {r.place}
                            </Typography>
                            <PersonAvatar slug={r.p.slug} name={r.p.name} color={r.p.color} size={40} />
                            <Box sx={{ minWidth: 0 }}>
                                <Typography sx={{ fontWeight: 600, lineHeight: 1.2, overflowWrap: 'anywhere' }}>{r.p.name}</Typography>
                                <Box sx={{ height: 10, mt: 1, borderRadius: 3, backgroundColor: parchment.sunken, overflow: 'hidden' }}>
                                    <Box
                                        sx={{
                                            ...grow(shown, r.fraction, 'x', i),
                                            height: '100%', borderRadius: 3,
                                            backgroundColor: r.value < 0 ? TONE.bad.accent : tone.accent,
                                        }}
                                    />
                                </Box>
                            </Box>
                            <Typography sx={{ fontWeight: 800, fontVariantNumeric: 'tabular-nums', color: r.value < 0 ? TONE.bad.text : tone.text }}>
                                <CountUp value={r.value} decimals={decimals} shown={shown} duration={700} format={(n) => metric.format(n)} />
                            </Typography>
                        </Box>
                    ))}
                </Box>
            )}
            {metric.id === 'avg' && (
                <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1 }}>
                    {tr('Só aparece quem fez pelo menos ', 'Only those who made at least ')}{MIN_CHECKS[scope]} {tr('testes de d20: com poucos testes, a média não diz nada.', 'd20 checks show up: with few checks, the average says nothing.')}</Typography>
            )}
        </Box>
    )
})
