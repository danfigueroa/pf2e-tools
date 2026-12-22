import { keyframes } from '@emotion/react'
import { Box, ButtonBase, Typography } from '@mui/material'
import { AutoAwesome, CheckCircle } from '@mui/icons-material'
import { tr } from '../../../i18n'
import { useState } from 'react'
import { chrome, gold, green, greenInk, ink, parchment, rule, TROPHY_TIERS } from '../../../theme'
import { variantFor, type ActionRange, type VariantOptions } from '../actionVariants'
import { formatValue } from '../heightening'

const trace = keyframes`
    from { transform: translateX(-20px) scale(.65); opacity: .1 }
    70% { transform: translateX(2px) scale(1.08) }
    to { transform: none; opacity: 1 }
`

/** Uma chama por raio possível. As outras magias mostram o custo em losangos. */
function CastMark({ count, rays, active }: { count: number; rays: boolean; active: boolean }) {
    const bright = active ? TROPHY_TIERS.ouro.hi : gold.deep
    return <svg aria-hidden viewBox="0 0 92 42" width="82" height="38" style={{ maxWidth: '100%' }}>
        {Array.from({ length: count }, (_, i) => {
            const offset = i - (count - 1) / 2
            return rays ? <g key={i} transform={`translate(48 ${21 + offset * 11}) rotate(${offset * 9}) scale(${count === 1 ? 1 : .75})`}>
                <g className="spark" style={{ animationDelay: i * 65 + 'ms' }}>
                    <path d="M-37 0Q-18-1 -6-5L-13-1Q3-7 10-5L3-9Q27-10 31 0Q26 11 6 8L12 5Q-7 7-37 0Z" fill={active ? chrome.linkMissing : TROPHY_TIERS.bronze.ink} />
                    <path d="M-16 1Q-2 1 16-4L11 0Q20-7 27 0Q21 8-16 1" fill={TROPHY_TIERS.ouro.hi} />
                    <path d="M-29-4l9-1M-19 5l4 1" stroke={bright} strokeLinecap="round" />
                </g>
            </g> : <g key={i} transform={`translate(${46 + offset * 25} 21)`}>
                <path className="spark" style={{ animationDelay: i * 65 + 'ms' }} fill={bright} fillRule="evenodd"
                    d="M0-13 12 0 0 13-12 0Z M-2-6 4 0-2 6-8 0Z" />
            </g>
        })}
    </svg>
}

export function SpellActions({ range, name, rank, opts, value, onChange }: {
    range: ActionRange; name: string; rank: number | null | undefined; opts: VariantOptions; value: number; onChange: (n: number) => void
}) {
    const [changed, setChanged] = useState(false)
    const choices = Array.from({ length: range.max - range.min + 1 }, (_, i) => {
        const n = range.min + i
        return { n, plan: rank == null ? null : variantFor(name, rank, n, opts) }
    })
    const rays = choices.some(c => (c.plan?.rays ?? 0) > 1)
    const label = tr('Ações para conjurar', 'Actions to cast')
    return <Box role="group" aria-label={label}>
        <Typography variant="body2" sx={{ display: 'flex', alignItems: 'center', gap: .75, fontWeight: 700, mb: .75 }}>
            <AutoAwesome sx={{ fontSize: 18, color: gold.deep }} />{label}
        </Typography>
        <Box sx={{ display: 'grid', gap: 1, gridTemplateColumns: `repeat(${choices.length},minmax(0,1fr))` }}>
            {choices.map(({ n, plan }) => {
                const active = n === value
                const first = plan?.components?.length === 1 ? plan.components[0] : null
                const preview = first && !first.uncertain ? formatValue(first.value) : null
                const count = plan?.rays ?? 1
                return <ButtonBase key={n} aria-pressed={active} onClick={() => { setChanged(true); onChange(n) }}
                    sx={{ flexDirection: 'column', justifyContent: 'flex-start', py: .9, px: .25, borderRadius: 2, overflow: 'hidden',
                        border: '1px solid ' + (active ? gold.main : rule), color: active ? chrome.text : greenInk.main,
                        background: active ? `radial-gradient(ellipse at top, ${green.mid}, ${green.deepest})` : parchment.page,
                        '&.Mui-focusVisible, &:hover': { outline: '2px solid ' + gold.main, outlineOffset: 1 },
                        '@media (prefers-reduced-motion: no-preference)': {
                            transition: 'transform 160ms', '&:hover': { transform: 'translateY(-2px)' },
                            '&[aria-pressed=true] .spark': { transformOrigin: 'center', transformBox: 'fill-box',
                                animation: changed ? `${trace} 350ms ease-out backwards` : 'none' },
                        } }}>
                    {active && <CheckCircle sx={{ position: 'absolute', right: 4, top: 4, color: gold.bright, fontSize: 15 }} />}
                    <CastMark count={rays ? count : n} rays={rays} active={active} />
                    <Typography component="span" sx={{ fontWeight: 700 }}>{n === 1 ? tr('1 ação', '1 action') : tr(`${n} ações`, `${n} actions`)}</Typography>
                    {preview && <Typography component="span" variant="body2" sx={{ color: active ? chrome.textSoft : ink.secondary, lineHeight: 1.25 }}>
                        {rays ? `${count} × ${preview}` : preview}
                    </Typography>}
                </ButtonBase>
            })}
        </Box>
    </Box>
}
