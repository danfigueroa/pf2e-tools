import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { Box, ButtonBase, Tab, Tabs, useMediaQuery, useTheme } from '@mui/material'
import { ExpandMore, FavoriteRounded } from '@mui/icons-material'
import { MOBILE_HEADER_HEIGHT } from '../../../layouts/navigation'
import { chrome, green, gold } from '../../../theme'
import { tr } from '../../../i18n'
import { useHpTracker } from './useHpTracker'
import { hpKeyFor, legacyCharKey } from '../charId'
import type { BuildInfo } from '../../../pathbuilder/types'

interface Section {
    id: string
    label: string
    icon: React.ReactElement
}

interface Props {
    build: BuildInfo
    maxHp: number
    left: number
    conditions: number
    sections: Section[]
    resources: ReactNode
    render: (id: string) => ReactNode
}

// O deslocamento é relativo à barra, pois o cabeçalho pode mudar de altura
// quando a publicação termina. Cada ficha monta o seu próprio espaço.
export function SheetWorkspace({ build, maxHp, left, conditions, sections, resources, render }: Props) {
    const theme = useTheme()
    const top = useMediaQuery(theme.breakpoints.down('md')) ? MOBILE_HEADER_HEIGHT : 0
    const { current, temp } = useHpTracker(hpKeyFor(build), maxHp, legacyCharKey(build))
    const [id, setId] = useState('overview')
    const [expanded, setExpanded] = useState(true)
    const anchor = useRef<HTMLDivElement>(null)
    const offsets = useRef(new Map<string, { scroll: number; expanded: boolean }>())
    const beforeResources = useRef(0)
    const target = useRef<number | null>(null)
    const active = sections.find(s => s.id === id) ?? sections[0]
    const [changed, setChanged] = useState(false)
    const position = () => (anchor.current?.getBoundingClientRect().top ?? top) - top
    const select = (next: string) => {
        if (next === active.id) return
        offsets.current.set(active.id, { scroll: Math.max(0, -position()), expanded })
        target.current = offsets.current.get(next)?.scroll ?? 0
        setExpanded(offsets.current.get(next)?.expanded ?? (next === 'overview'))
        beforeResources.current = 0
        setChanged(true)
        setId(next)
    }
    useLayoutEffect(() => {
        if (target.current === null || !anchor.current) return
        window.scrollBy(0, anchor.current.getBoundingClientRect().top - top + target.current)
        target.current = null
    }, [id, expanded, top])

    return (
        <Box ref={anchor}>
            <Box sx={{ position: 'sticky', zIndex: 10, top, mb: 1.5, borderRadius: 2, bgcolor: chrome.hero,
                color: chrome.text, boxShadow: `0 4px 12px ${green.deepest}25`, overflow: 'hidden' }}>
                <ButtonBase aria-expanded={expanded} aria-controls="sheet-resources" onClick={() => {
                    if (!expanded) beforeResources.current = Math.max(0, -position())
                    target.current = expanded ? beforeResources.current : 0
                    setExpanded(!expanded)
                }} sx={{ width: '100%', px: { xs: 1.25, sm: 2 }, py: 1, minHeight: 44, gap: { xs: .75, sm: 2 },
                    flexWrap: 'wrap', justifyContent: 'flex-start', fontWeight: 600, fontSize: { xs: '.825rem', sm: '.9375rem' },
                    '&:hover, &:focus-visible': { bgcolor: chrome.active } }}>
                    <Box component="span" sx={{ display: 'flex', alignItems: 'center', gap: .5, fontVariantNumeric: 'tabular-nums' }}>
                        <FavoriteRounded sx={{ fontSize: 17, color: chrome.online }} />
                        {current}/{maxHp}{temp > 0 && ` +${temp}`} {tr('PV', 'HP')}
                    </Box>
                    <span>{tr(left === 1 ? '1 ação' : `${left} ações`, left === 1 ? '1 action' : `${left} actions`)}</span>
                    <Box component="span" sx={{ color: conditions ? gold.bright : chrome.textSoft, display: conditions ? 'inline' : { xs: 'none', sm: 'inline' } }}>
                        {conditions ? tr(`Condições · ${conditions}`, `Conditions · ${conditions}`) : tr('Sem condições', 'No conditions')}
                    </Box>
                    <Box component="span" sx={{ ml: 'auto', color: gold.bright, display: 'flex', alignItems: 'center' }}>
                        {tr('Recursos', 'Resources')}
                        <ExpandMore sx={{ transform: expanded ? 'rotate(180deg)' : 'none', '@media (prefers-reduced-motion: no-preference)': { transition: 'transform 180ms' } }} />
                    </Box>
                </ButtonBase>
                <Tabs value={active.id} onChange={(_, next: string) => select(next)} variant="scrollable" scrollButtons="auto"
                    allowScrollButtonsMobile aria-label={tr('Seções da ficha', 'Sheet sections')}
                    sx={{ display: { xs: 'none', sm: 'flex' }, bgcolor: green.main, minHeight: 46,
                        '& .MuiTabs-indicator': { bgcolor: gold.bright, height: 3 },
                        '& .MuiTab-root': { color: chrome.textSoft, minHeight: 46, px: 1.5, textTransform: 'none',
                            '&.Mui-selected': { color: gold.bright, bgcolor: chrome.active }, '&:focus-visible': { outline: `2px solid ${gold.bright}`, outlineOffset: -3 } },
                        '& .MuiTabs-scrollButtons': { color: chrome.text, width: 32 } }}>
                    {sections.map(s => <Tab key={s.id} value={s.id} icon={s.icon} iconPosition="start" label={s.label} />)}
                </Tabs>
                <Box sx={{ display: { xs: 'flex', sm: 'none' }, alignItems: 'center', position: 'relative', bgcolor: green.main, color: gold.bright }}>
                    <Box sx={{ position: 'absolute', left: 12, display: 'flex', pointerEvents: 'none' }}>{active.icon}</Box>
                    <Box component="select" aria-label={tr('Seção da ficha', 'Sheet section')} value={active.id}
                        onChange={e => select(e.target.value)} sx={{ width: '100%', height: 44, pl: 6, pr: 5, appearance: 'none',
                            bgcolor: 'transparent', color: chrome.text, font: 'inherit', fontWeight: 700, border: 0,
                            '& option': { bgcolor: green.main }, '&:focus-visible': { outlineOffset: -3 } }}>
                        {sections.map(s => <option key={s.id} value={s.id}>{s.label}</option>)}
                    </Box>
                    <ExpandMore sx={{ position: 'absolute', right: 12, pointerEvents: 'none' }} />
                </Box>
            </Box>
            <Box id="sheet-resources" sx={{ display: expanded ? 'block' : 'none' }}>{resources}</Box>
            <Box key={active.id} role="region" aria-label={active.label} sx={{
                '@media (prefers-reduced-motion: no-preference)': {
                    '@keyframes sheetReveal': { from: { opacity: .6, transform: 'translateY(5px)' }, to: { opacity: 1, transform: 'none' } },
                    '@keyframes crestReveal': { from: { transform: 'perspective(400px) rotateY(-65deg) scale(.8)' }, to: { transform: 'none' } },
                    '& .attack-emblem': { animation: changed ? 'crestReveal 550ms ease-out' : 'none' },
                    animation: changed ? 'sheetReveal 170ms ease-out' : 'none',
                },
            }}>{render(active.id)}</Box>
        </Box>
    )
}
