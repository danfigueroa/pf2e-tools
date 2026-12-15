import { useId, useLayoutEffect, useRef, type ReactNode } from 'react'
import { Box, ThemeProvider, useTheme } from '@mui/material'
import { Castle, Pets, Person } from '@mui/icons-material'
import { chrome, displayFont, gold, green, parchment, rule, status } from '../../../theme'
import { useImageUrl } from '../../../services/images'
import { useArmed, useReducedMotion } from '../../../motion/motion'
import type { Combatant } from '../types'

/** O giro acompanha o turno já confirmado. A ampulheta não mede nem limita o tempo do jogador. */
export function TurnGlass({ turn }: { turn: string }) {
    const id = useId()
    const ref = useRef<SVGSVGElement>(null)
    const prev = useRef(turn)
    const armed = useArmed()
    const reduced = useReducedMotion()
    useLayoutEffect(() => {
        const changed = prev.current !== turn
        prev.current = turn
        if (!changed || !armed || reduced) return
        const glass = ref.current
        glass?.querySelector('.glass')?.animate([
            { transform: 'rotate(-180deg)' }, { transform: 'rotate(9deg)', offset: .78 }, { transform: 'none' },
        ], { duration: 640, easing: 'ease-out' })
        glass?.querySelector('.ring')?.animate([{ transform: 'rotate(90deg)' }, { transform: 'none' }], { duration: 940, easing: 'ease-out' })
        glass?.querySelectorAll('.spark').forEach((star, i) => star.animate([
            { opacity: 0, transform: 'translateY(5px)' }, { opacity: 1 }, { opacity: 0, transform: 'translateY(-19px)' },
        ], { duration: 720, delay: i * 55 }))
    }, [turn, armed, reduced])
    return <Box aria-hidden sx={{ flex: 'none', width: { xs: 68, sm: 106 }, display: 'flex', '& .ring, & .glass': { transformOrigin: '60px 60px' },
        '@media (prefers-reduced-motion: no-preference)': { '& .ring': { transition: 'transform 650ms' }, '&:hover .ring': { transform: 'rotate(45deg)' } } }}>
        <svg ref={ref} viewBox="0 0 120 120" width="100%" fill="none">
            <defs>
                <linearGradient id={id}><stop stopColor={gold.main}/><stop offset=".46" stopColor={chrome.text}/><stop offset="1" stopColor={gold.bright}/></linearGradient>
                <radialGradient id={id+'g'}><stop stopColor={green.mid}/><stop offset="1" stopColor={green.deepest}/></radialGradient>
            </defs>
            <circle cx="60" cy="60" r="50" fill={`url(#${id}g)`} stroke={gold.main}/>
            <g className="ring" stroke={gold.bright}>
                <circle cx="60" cy="60" r="45" strokeDasharray="1 4" />
                <circle cx="60" cy="60" r="40" opacity=".42"/>
                {Array.from({length:8},(_,i)=><path key={i} d="M60 2l4 9-4 7-4-7Z" fill={i%2?green.mid:gold.bright} transform={`rotate(${i*45} 60 60)`} />)}
            </g>
            <g className="glass">
                {[0,180].map(deg=><g key={deg} transform={`rotate(${deg} 60 60)`}>
                    <rect x="37" y="29" width="46" height="6" rx="3" fill={`url(#${id})`}/>
                    <path d="M41 36v24m38-24v24M44 36Q44 49 57 57V60M76 36Q76 49 63 57V60" stroke={gold.bright} strokeWidth="2"/>
                    <path d="M49 39Q50 45 54 48" stroke={chrome.text} strokeLinecap="round" strokeWidth="2"/>
                </g>)}
                <path d="M50 45Q60 42 70 45L60 57Z M47 83Q60 64 73 83Z" fill={`url(#${id})`}/>
                <path d="M60 55v19" stroke={gold.bright} strokeWidth="2" strokeDasharray="2 2"/>
            </g>
            {[19,94,28,103,36,83].map((x,i)=><g key={x} transform={`translate(${x} ${42+i*7})`}>
                <path className="spark" d="M0-6 2-1 5 0 2 1 0 6-2 1-5 0-2-1Z" fill={chrome.text} opacity=".55"/>
            </g>)}
        </svg>
    </Box>
}

export function BeastMark() {
    return <svg viewBox="0 0 48 48" width="84%" aria-hidden="true" fill={chrome.text}>
        <path d="M3 6Q5 17 16 15L24 8 32 15Q43 17 45 6 47 18 39 22L40 29 31 34 29 40H19L17 34 8 29 9 22Q1 18 3 6Z"/>
        <path d="M11 21 21 24 19 28 14 26ZM37 21 27 24 29 28 34 26ZM18 32 22 34 21 36ZM30 32 26 34 27 36Z" fill={green.deepest}/>
        <path d="M24 11 27 17 24 22 21 17Z" fill={gold.main}/>
    </svg>
}

export function EncounterPortrait({ combatant, token, size = 48 }: { combatant: Combatant; token?: string; size?: number }) {
    const pc = combatant.kind === 'pc'
    const pet = !pc && combatant.companionOf
    const url = useImageUrl(pc ? token : combatant.tokenImage)
    const Icon = pc ? Person : pet ? Pets : combatant.traits?.some(t => t.toLowerCase() === 'construct') ? Castle : null
    const color = pc ? green.main : pet ? green.mid : status.error
    return <Box aria-hidden sx={{ width: size, height: size, flex: 'none', borderRadius: '50%', display: 'grid', placeItems: 'center',
        background: `radial-gradient(circle at 36% 20%, ${color}, ${green.deepest} 105%)`, color: chrome.text,
        border: `2px solid ${pc || pet ? gold.bright : status.error}`, overflow: 'hidden', boxShadow: `inset 0 0 0 2px ${green.deepest}` }}>
        {url ? <img alt="" src={url} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            : pc && combatant.name.trim() ? <Box sx={{ font: `700 ${size*.37}px ${displayFont}` }}>{combatant.name.trim()[0]}</Box>
            : Icon ? <Icon sx={{ fontSize: size*.53, color: chrome.text }} /> : <BeastMark />}
    </Box>
}

export function EncounterSkin({ children }: { children: ReactNode }) {
    const theme = useTheme()
    const base = theme.components
    return <ThemeProvider theme={{ ...theme, components: {
        ...base,
        MuiDialog: { ...base?.MuiDialog, styleOverrides: { ...base?.MuiDialog?.styleOverrides, paper: {
            borderRadius: 18, backgroundImage: 'none', border: `1px solid ${rule}`,
            '&.MuiDialog-paperFullScreen': { border: 0, borderRadius: 0 },
            '& .MuiDialogTitle-root': { fontFamily: displayFont, color: chrome.text, background: `linear-gradient(115deg,${green.mid},${green.deepest})`,
                borderBottom: `2px solid ${gold.main}`, '& + .MuiDialogContent-root': { paddingTop: 18 }, '& .MuiIconButton-root': { color: gold.bright } },
            '& .MuiToggleButtonGroup-root': { gap: 3, display: 'grid', gridAutoFlow: 'column', gridAutoColumns: 'minmax(0,1fr)', '& .MuiToggleButton-root': {
                borderRadius: 9, border: `1px solid ${rule}`, margin: 0, width: '100%', minWidth: 0, paddingInline: 2, minHeight: 40, lineHeight: 1.2, overflowWrap: 'anywhere', fontSize: 12, textTransform: 'none', letterSpacing: 0,
                '&.Mui-selected': { backgroundColor: green.main, color: chrome.text },
            } },
            '& .MuiDialogActions-root': { padding: 12, gap: 6, flexWrap: 'wrap', background: parchment.paper, borderTop: `1px solid ${rule}` },
            '& .MuiDialogActions-root > *': { marginLeft: 0 },
        } } },
        MuiOutlinedInput: { ...base?.MuiOutlinedInput, styleOverrides: { ...base?.MuiOutlinedInput?.styleOverrides, root: { borderRadius: 11 } } },
    } }}>{children}</ThemeProvider>
}
