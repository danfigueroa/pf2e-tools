import { Die3D } from '../../../motion/D20'
import { useReducedMotion } from '../../../motion/motion'
import { ChevronLeft, ChevronRight } from '@mui/icons-material'
import { memo, useMemo, useState } from 'react'
import { Box, IconButton, FormControl, MenuItem, Select, Typography } from '@mui/material'
import { useInView } from '../../../motion/useInView'
import { chrome, gold, ink, parchment, rule, status, greenInk } from '../../../theme'
import { fairness, VERDICT_TEXT } from '../fairness'
import type { PersonStats } from '../stats'
import { locale, tr } from '../../../i18n'

interface Props {
    people: PersonStats[]
    /** A distribuição de todo mundo junto (a opção padrão). */
    tableHist: number[]
}

const W = 400
const H = 150
const PAD_X = 4
const BASE = H - 18
const SLOT = (W - PAD_X * 2) / 20
const LABELED = new Set([1, 5, 10, 15, 20])

const barColor = (face: number) => (face === 20 ? gold.main : face === 1 ? status.error : greenInk.light)

/**
 * As 20 faces do d20 contra o esperado (a linha tracejada, 5% cada) e o
 * veredito do qui-quadrado (`fairness.ts`). SVG à mão: 20 retângulos que
 * crescem com `transform`, sem biblioteca de gráfico.
 */
export const D20Histogram = memo(({ people, tableHist }: Props) => {
    const [selected, setSelected] = useState<number | null>(null)
    const reduced = useReducedMotion()
    const [who, setWho] = useState('')
    const [ref, shown] = useInView<HTMLDivElement>()
    const rolled = useMemo(() => people.filter((p) => p.checks > 0), [people])
    const person = rolled.find((p) => p.key === who)
    const hist = person?.hist ?? tableHist
    const f = useMemo(() => fairness(hist), [hist])
    const faceNumber = selected ?? f.hot ?? 20
    const occurrences = hist[faceNumber - 1]
    const max = Math.max(1, ...hist, f.checks / 20)
    const expectedY = BASE - (f.checks / 20 / max) * (BASE - 8)

    return (
        <Box ref={ref}>
            <Box sx={{ display: 'flex', gap: 1.5, alignItems: 'center', flexWrap: 'wrap', mb: 1 }}>
                <FormControl size="small" sx={{ minWidth: 0, flex: '0 1 260px' }}>
                    <Select value={person?.key ?? ''} onChange={(e) => setWho(String(e.target.value))} displayEmpty inputProps={{ 'aria-label': tr('De quem', 'Whose') }}>
                        <MenuItem value="">{tr('Todo mundo', 'Everyone')}</MenuItem>
                        {rolled.map((p) => <MenuItem key={p.key} value={p.key}>{p.name}</MenuItem>)}
                    </Select>
                </FormControl>
                <Typography variant="body2" color="text.secondary">
                    {f.checks.toLocaleString(locale)} {f.checks === 1 ? tr('teste', 'check') : tr('testes', 'checks')}
                    {f.hot !== null && f.checks >= 20 && <> {tr('· o número que mais saiu foi o ', '· the most rolled number was ')}<b>{f.hot}</b>{tr(', e o que menos saiu, o ', ', and the least rolled, ')}<b>{f.cold}</b></>}
                </Typography>
            </Box>

            <Box sx={{ backgroundColor: parchment.paper, border: `1px solid ${rule}`, borderRadius: 3, p: { xs: 1, sm: 2 },
                display: 'grid', gap: 2, alignItems: 'center', '@container (min-width: 680px)': { gridTemplateColumns: 'minmax(0,1fr) 264px' } }}>
                <Box sx={{ gridRow: 1, '@container (min-width: 680px)': { gridColumn: 2 }, textAlign: 'center', p: 1.5, borderRadius: 2,
                    color: chrome.text, bgcolor: chrome.hero, borderBottom: `3px solid ${gold.main}`,
                    '& .MuiIconButton-root': { color: gold.bright },
                    backgroundImage: `radial-gradient(ellipse at top, ${gold.main}38, transparent)` }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 1 }}>
                        <IconButton aria-label={tr('Face anterior', 'Previous face')} onClick={() => setSelected(faceNumber === 1 ? 20 : faceNumber - 1)}><ChevronLeft /></IconButton>
                        <Box sx={{ width: 120, height: 120 }}>
                            <Die3D value={faceNumber} animate={selected !== null} duration={500} />
                        </Box>
                        <IconButton aria-label={tr('Próxima face', 'Next face')} onClick={() => setSelected(faceNumber % 20 + 1)}><ChevronRight /></IconButton>
                    </Box>
                    <Typography aria-live="polite" sx={{ fontWeight: 700, color: gold.bright, fontSize: '1.25rem' }}>
                        {tr(`Face ${faceNumber}`, `Face ${faceNumber}`)} · {occurrences.toLocaleString(locale)}×
                    </Typography>
                    <Typography variant="body2">{f.checks ? (occurrences / f.checks).toLocaleString(locale, { style: 'percent', maximumFractionDigits: 1 }) : '—'} {tr('dos testes', 'of checks')}</Typography>
                </Box>
                <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label={tr("Quantas vezes cada face do d20 saiu", 'How many times each d20 face came up')} style={{ display: 'block' }}>
                    {hist.map((n, i) => {
                        const face = i + 1
                        const x = PAD_X + i * SLOT + SLOT * 0.14
                        return (
                            <g key={face} onClick={() => setSelected(face)} style={{ cursor: 'pointer' }}>
                                <rect x={PAD_X + i * SLOT} width={SLOT} height={H} rx={3}
                                    fill={face === faceNumber ? gold.main + '30' : 'transparent'} />
                                <rect
                                    x={x} y={8} width={SLOT * 0.72} height={BASE - 8}
                                    fill={barColor(face)}
                                    style={{
                                        transformBox: 'fill-box', transformOrigin: 'center bottom',
                                        // Altura cheia encolhida pela escala: trocar de pessoa anima a barra até a altura nova.
                                        transform: `scaleY(${shown ? n / max : 0})`,
                                        transition: reduced ? 'none' : `transform 650ms cubic-bezier(0.22, 1, 0.36, 1) ${i * 28}ms`,
                                    }}
                                >
                                    <title>{`${face}: ${n}×`}</title>
                                </rect>
                                {(LABELED.has(face) || face === faceNumber) && (
                                    <text x={x + SLOT * 0.36} y={H - 4} textAnchor="middle" fontSize={11} fill={ink.secondary}>{face}</text>
                                )}
                            </g>
                        )
                    })}
                    <line x1={0} x2={W} y1={BASE} y2={BASE} stroke={rule} />
                    {f.checks > 0 && (
                        <line x1={0} x2={W} y1={expectedY} y2={expectedY} pointerEvents="none" stroke={ink.secondary} strokeDasharray="4 4" strokeWidth={1}
                            style={{ opacity: shown ? 0.8 : 0, transition: 'opacity 400ms ease 700ms' }} />
                    )}
                </svg>
            </Box>
            <Typography sx={{ mt: 1, fontWeight: 600, color: f.verdict === 'fair' ? greenInk.mid : f.verdict === 'few' ? ink.secondary : status.error }}>
                {VERDICT_TEXT[f.verdict]}
            </Typography>
            <Typography variant="caption" color="text.secondary">
                {tr('Cada barra mostra quantas vezes aquele número saiu no d20. A linha tracejada é quantas vezes cada número deveria ter saído num dado justo.', 'Each bar shows how many times that number came up on the d20. The dashed line is how many times each number should have come up on a fair die.')}</Typography>
        </Box>
    )
})
