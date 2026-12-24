import { useState } from 'react'
import { Box, Button, Stack, Typography } from '@mui/material'
import { AdsClick, Casino, Check, Shield, Tune } from '@mui/icons-material'
import { sanitizeFit, fitStyle, type TokenFit } from '../modules/battle-map/tokenFit'
import { useImageUrl } from '../services/images'
import { tr } from '../i18n'
import { pop, useArmed } from '../motion/motion'
import { displayFont, gold, green, greenInk, onFrame, parchment, rule } from '../theme'

const option = {
    minWidth: 0, minHeight: 42, px: 1, py: .75, borderRadius: 2, lineHeight: 1.2,
    textTransform: 'none', overflowWrap: 'anywhere', border: '1px solid', borderColor: rule,
    bgcolor: parchment.paper, color: greenInk.main,
    '&:hover, &:focus-visible': { borderColor: gold.main, bgcolor: parchment.page },
    '&[aria-pressed=true]': { bgcolor: green.main, color: onFrame.paper, borderColor: gold.main },
    '@media (prefers-reduced-motion: no-preference)': {
        transition: 'background-color 160ms, border-color 160ms, transform 160ms',
        '&:active': { transform: 'scale(.96)' },
        '&:hover .aim, &:focus-visible .aim': { transform: 'rotate(12deg) scale(1.2)' },
        '& .aim': { transition: 'transform 180ms' },
    },
} as const

type Cover = 0 | 1 | 2 | 4
export function CombatChoice<T extends string | number>({ label, value, options, onChange, shield, vertical, columns: fixed }: {
    label: string; value: T; options: Array<[T, string]>; onChange: (v: T) => void; shield?: boolean; vertical?: boolean; columns?: number
}) {
    const Icon = shield ? Shield : Tune
    const columns = fixed ? `repeat(${fixed},minmax(0,1fr))` : vertical ? '1fr' : options.length === 3 ? 'repeat(3,minmax(0,1fr))' : 'repeat(auto-fit,minmax(min(100%,96px),1fr))'
    return <Box role="group" aria-label={label}>
        <Typography variant="body2" sx={{ display: 'flex', alignItems: 'center', gap: .75, mb: .75, fontWeight: 700 }}>
            <Icon sx={{ color: gold.deep, fontSize: 17 }} />{label}
        </Typography>
        <Box sx={{ display: 'grid', gap: .625, gridTemplateColumns: columns }}>
            {options.map(([v, text]) => <Button key={v} aria-pressed={v === value} onClick={() => onChange(v)}
                sx={{ ...option, ...(vertical && { justifyContent: 'flex-start', textAlign: 'left' }) }}>
                {vertical && <Check sx={{ fontSize: 18, mr: 1, opacity: v === value ? 1 : 0 }} />}
                {text}
            </Button>)}
        </Box>
    </Box>
}

export const CoverChoice = ({ value, onChange, label = tr('Cobertura do alvo', "Target's cover") }: {
    value: Cover; onChange: (value: Cover) => void; label?: string
}) => <CombatChoice<Cover> shield label={label} value={value} onChange={onChange}
    options={[[0, tr('Nenhuma', 'None')], [1, tr('Parcial +1', 'Lesser +1')], [2, tr('Padrão +2', 'Standard +2')], [4, tr('Maior +4', 'Greater +4')]]} />

export function TargetGrid({ targets, selected, label, onPick, instant, disabled, chain, compact }: {
    targets: { id: string; name: string; token?: string; fit?: TokenFit }[]; selected: string[]; label: string; onPick: (id: string) => void
    instant?: boolean; disabled?: boolean; chain?: boolean; compact?: boolean
}) {
    const armed = useArmed(150)
    const [lastPick, setLastPick] = useState('')
    const [expanded, setExpanded] = useState(false)
    const foldable = compact && selected.length === 1 && targets.length > 1
    const list = foldable && !expanded ? targets.filter(t => selected.includes(t.id)) : targets
    return <Stack spacing={1} role="group" aria-label={label}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, color: greenInk.main }}>
            <AdsClick sx={{ color: gold.deep }} />
            <Typography sx={{ flex: 1, fontFamily: displayFont, fontWeight: 700, lineHeight: 1.25 }}>{label}</Typography>
            {compact && selected.length === 1 && <Button size="small" onClick={() => onPick(selected[0])}>
                {tr('Sem alvo', 'No target')}
            </Button>}
            {foldable && <Button size="small" onClick={() => setExpanded(!expanded)}>
                {expanded ? tr('Recolher', 'Collapse') : tr('Trocar', 'Change')}
            </Button>}
        </Box>
        <Box sx={{ display: 'grid', gap: 1, gridTemplateColumns: 'repeat(auto-fit,minmax(min(100%,180px),1fr))',
            '@container (max-width: 375px)': {
                gridTemplateColumns: 'repeat(auto-fit,minmax(min(100%,150px),1fr))',
                '& button': { gap: .5, px: .5, minHeight: 48 },
                '& button > span': { fontSize: '.9rem' },
                '& .aim': { display: 'none' },
            } }}>
            {list.map(({ id, name, token, fit }) => {
                const index = selected.indexOf(id)
                const active = index >= 0
                return <Button key={id} disabled={disabled} aria-pressed={instant ? undefined : active}
                    onClick={() => { setLastPick(id); onPick(id); setExpanded(false) }}
                    sx={{ ...option, gap: 1, textAlign: 'left', minHeight: 56, backgroundImage: 'linear-gradient(110deg,' + gold.bright + '22,transparent)' }}>
                    <TargetPortrait name={name} token={token} fit={fit} />
                    <Box component="span" sx={{ flex: 1, fontSize: '1rem' }}>{active && chain ? `${index + 1}. ` : ''}{name}</Box>
                    {instant ? <Casino className="aim" sx={{ color: gold.deep, fontSize: 19 }} /> : active ?
                        <Check sx={{ color: gold.bright, '@media (prefers-reduced-motion: no-preference)': { animation: armed && lastPick === id ? `${pop} 240ms` : 'none' } }} /> : null}
                </Button>
            })}
        </Box>
    </Stack>
}

export function TargetPortrait({ name, token, fit }: { name: string; token?: string; fit?: TokenFit }) {
    const src = useImageUrl(token)
    const [aspect, setAspect] = useState(1)
    const [broken, setBroken] = useState<string>()
    return <Box aria-hidden sx={{ display: 'grid', placeItems: 'center', position: 'relative', width: 44, height: 44, flexShrink: 0,
        borderRadius: '50%', overflow: 'hidden', fontFamily: displayFont, fontWeight: 700, fontSize: 17,
        color: gold.bright, bgcolor: green.deepest, border: '1px solid ' + gold.main, boxShadow: 'inset 0 0 0 3px ' + green.mid }}>
        {src && src !== broken
            ? <img src={src} alt="" referrerPolicy="no-referrer" onError={() => setBroken(src)}
                onLoad={({ currentTarget: img }) => setAspect(img.naturalWidth / img.naturalHeight)}
                style={{ position: 'absolute', maxWidth: 'none', ...fitStyle(sanitizeFit(fit), aspect) }} />
            : Array.from(name.trim())[0]?.toUpperCase()}
    </Box>
}
