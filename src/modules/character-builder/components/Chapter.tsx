import { useArmed } from '../../../motion/motion'
import { useId, useLayoutEffect, useRef, type ReactNode } from 'react'
import { Box, useTheme, ThemeProvider, keyframes } from '@mui/material'
import {
  AutoAwesome, AutoStories, Bolt, Castle, CheckCircle, Explore, HistoryEdu, LocalMall, Pets,
  Psychology, Shield, Stars, VolunteerActivism, FitnessCenter, DirectionsRun, Favorite, Visibility, TheaterComedy,
  Fort, SelfImprovement, Speed, TrackChanges, type SvgIconComponent,
} from '@mui/icons-material'
import { chrome, displayFont, gold, green, greenInk, ink, parchment, rule } from '../../../theme'
import type { BuilderTab } from '../tabs'
import { TAB_HELP, TAB_LABEL } from '../tabs'
import type { AttributeKey } from '../engine/types'

type Chapter = BuilderTab | 'start' | 'review'
const symbols: Record<Chapter, SvgIconComponent> = {
  start: AutoStories, origin: Explore, class: Shield, attributes: FitnessCenter, progression: Stars,
  skills: Psychology, spells: AutoAwesome, equipment: LocalMall, companions: Pets, details: HistoryEdu,
  actions: Bolt, summary: Castle, review: CheckCircle,
}

export function ChapterIcon({ chapter, size = 20 }: { chapter: Chapter; size?: number }) {
  const Icon = symbols[chapter]
  return <Icon aria-hidden sx={{ fontSize: size, flexShrink: 0 }} />
}

const marks = {
  str: FitnessCenter, dex: DirectionsRun, con: Favorite, int: AutoStories, wis: Visibility, cha: TheaterComedy,
  hp: VolunteerActivism, ac: Shield, perception: Visibility, fortitude: Fort, reflex: Bolt,
  will: SelfImprovement, classDC: TrackChanges, speed: Speed,
}
export function StatIcon({ mark, size = 19 }: { mark: AttributeKey | keyof typeof marks; size?: number }) {
  const Icon = marks[mark]
  return <Icon aria-hidden sx={{ fontSize: size, flexShrink: 0 }} />
}

// Emblema do capítulo sobre um livro aberto. O traço de ouro é compartilhado pelas duas páginas.
export function Grimoire({ chapter = 'start', size = 120 }: { chapter?: Chapter; size?: number }) {
  const id = useId()
  return <Box aria-hidden component="span" sx={{
    display: 'inline-grid', placeItems: 'center', width: size, aspectRatio: '1', flexShrink: 0, position: 'relative',
    color: gold.bright, '& .sigil': { transformOrigin: '80px 69px' },
    '@media (prefers-reduced-motion: no-preference)': {
      '& .sigil': { transition: 'transform 950ms cubic-bezier(.18,.72,.32,1)' },
      '& .glyph': { transition: 'transform 440ms cubic-bezier(.25,1.65,.5,1)' },
      ':is(header,button,a):hover & .sigil, &:hover .sigil': { transform: 'rotate(60deg)' },
      ':is(header,button,a):hover & .glyph, &:hover .glyph': { transform: 'translateY(-6%) scale(1.14)' },
    },
  }}>
    <svg width="100%" height="100%" viewBox="0 0 160 160" fill="none">
      <defs>
        <linearGradient id={id} x2="0" y2="1"><stop stopColor={chrome.text}/><stop offset="1" stopColor={gold.main}/></linearGradient>
        <radialGradient id={id+'halo'}><stop stopColor={gold.bright} stopOpacity=".34"/><stop offset="1" stopColor={green.mid} stopOpacity="0"/></radialGradient>
      </defs>
      <circle cx="80" cy="69" r="69" fill={`url(#${id}halo)`} />
      <g className="sigil" stroke={gold.bright}>
        <circle cx="80" cy="69" r="52" opacity=".55" />
        <circle cx="80" cy="69" r="46" strokeDasharray="1 5" />
        <path d="M80 17 125 95H35ZM80 121 35 43H125Z" opacity=".4"/>
        {Array.from({length: 6}, (_, i) => <path key={i} d="M80 9 84 17 80 25 76 17Z" fill={i%2 ? green.main : gold.bright} transform={`rotate(${60*i} 80 69)`} />)}
      </g>
      <circle cx="80" cy="69" r="30" stroke={gold.main} fill={green.deepest}/>
      {[-1,1].map(d => <g key={d} transform={`translate(80 0) scale(${d} 1)`}>
        <path d="M0 141Q20 126 69 135L62 103Q22 98 0 122Z" fill={green.deepest} stroke={gold.main} strokeWidth="3"/>
        <path d="M1 133Q24 118 62 129L54 96Q25 91 1 118Z" fill={`url(#${id})`} />
        <path d="M2 125Q20 106 59 112M2 129Q18 113 61 120" stroke={green.deepest} opacity=".6"/>
        <path d="M3 116Q22 84 45 88Q23 86 3 116M60 58l2 7 5 2-5 2-2 7-2-7-5-2 5-2Z" fill={chrome.text}/>
      </g>)}
      <path d="M80 130 86 139 80 148 74 139Z" fill={gold.bright}/>
    </svg>
    <Box component="span" className="glyph" sx={{ position: 'absolute', top: '31%', display: 'flex' }}>
      <ChapterIcon chapter={chapter} size={size*.24}/>
    </Box>
  </Box>
}

// Trocar de capítulo não remonta o formulário nem move o foco durante uma edição.
export function ChapterBody({ chapter, remaining, children }: { chapter: Chapter; remaining?: number; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  const armed = useArmed()
  const lastCount = useRef(remaining)
  const previous = useRef(chapter)
  useLayoutEffect(() => {
    const changed = previous.current !== chapter
    const progress = !changed && armed && remaining !== undefined && lastCount.current !== undefined && remaining < lastCount.current
    previous.current = chapter
    lastCount.current = remaining
    if ((!changed && !progress) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const page = ref.current
    if (progress) {
      page?.querySelector('header')?.animate([
        { boxShadow: `inset 0 0 0 2px ${gold.bright}, 0 0 24px ${gold.main}77` },
        { boxShadow: 'none' },
      ], { duration: 720, easing: 'ease-out' })
      page?.querySelector('.sigil')?.animate([{ transform: 'rotate(-120deg)' }, { transform: 'none' }], { duration: 850, easing: 'ease-out' })
      page?.querySelector('.glyph')?.animate([{ transform: 'scale(.65)' }, { transform: 'scale(1.32)' }, { transform: 'none' }], { duration: 520 })
      return
    }
    // Só os primeiros brasões entram em sequência, mesmo em personagens de nível alto.
    page?.querySelectorAll('[data-crest]').forEach((crest, i) => {
      if (i < 8) crest.animate([
        { transform: 'translateY(-6px) rotate(-12deg) scale(.72)', opacity: .4 },
        { transform: 'scale(1.08)', offset: .68 },
        { transform: 'none', opacity: 1 },
      ], { duration: 410, delay: i * 36, fill: 'backwards', easing: 'ease-out' })
    })
    if (chapter === 'details') {
      page?.querySelector('.orbit')?.animate([{ transform: 'rotate(-90deg)' }, { transform: 'none' }], { duration: 920, easing: 'ease-out' })
      page?.querySelectorAll('.wing').forEach(wing => wing.animate([
        { opacity: 0, transform: 'translate(14px,10px)' }, { opacity: 1, transform: 'translate(-3px,-2px)' }, { transform: 'none' },
      ], { duration: 650, easing: 'ease-out' }))
    }
    page?.animate([{ opacity: .55, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 240, easing: 'ease-out' })
    page?.querySelector('.sigil')?.animate([{ transform: 'rotate(-75deg)' }, { transform: 'rotate(0deg)' }], { duration: 780, easing: 'ease-out' })
    page?.querySelector('.glyph')?.animate([{ transform: 'translateY(18%) scale(.7)' }, { transform: 'scale(1.12)', offset: .7 }, { transform: 'none' }], { duration: 480 })
  }, [chapter, remaining, armed])
  return <Box ref={ref} sx={{ minWidth: 0 }}>
    {chapter !== 'start' && chapter !== 'review' && chapter !== 'details' && <Box component="header" sx={{
      mb: 1.5, px: 1.5, py: 1.25, borderRadius: 3, display: 'flex', gap: 1.5, alignItems: 'center',
      background: `radial-gradient(ellipse at left top, ${green.mid}, ${green.deepest} 90%)`,
      color: chrome.text, borderBottom: `2px solid ${gold.main}`,
      '& > span': { width: { xs: 52, sm: 78 }, '& .glyph svg': { fontSize: { xs: 13, sm: 19 } } },
    }}>
      <Grimoire chapter={chapter} size={78}/>
      <Box>
        <Box component="h2" sx={{ m: 0, font: `700 19px ${displayFont}`, color: gold.bright }}>{TAB_LABEL[chapter]}</Box>
        <Box component="p" sx={{ m: 0, mt: .35, fontSize: 14, lineHeight: 1.45 }}>{TAB_HELP[chapter]}</Box>
      </Box>
    </Box>}
    {chapter === 'details' && <Box sx={{ fontSize: 14, color: ink.secondary, mb: 1.25 }}>{TAB_HELP.details}</Box>}
    {children}
  </Box>
}

// Os portais dos seletores e diálogos herdam o tema local, inclusive na edição somente leitura.
export function BuilderSkin({ children }: { children: ReactNode }) {
  const outer = useTheme()
  const components = outer.components
  return <ThemeProvider theme={{ ...outer, components: {
    ...components,
    MuiDialog: { ...components?.MuiDialog, styleOverrides: { ...components?.MuiDialog?.styleOverrides,
      paper: { borderRadius: 18, backgroundImage: 'none', border: `1px solid ${rule}`,
        '&.MuiDialog-paperFullScreen': { borderRadius: 0, border: 0 },
        '& .MuiDialogActions-root': { background: parchment.paper, padding: 14, gap: 6, flexWrap: 'wrap', borderTop: `1px solid ${rule}` },
        '& .MuiDialogActions-root > *': { marginLeft: 0 },
        '& .MuiDialogTitle-root': { color: chrome.text, background: `linear-gradient(115deg, ${green.mid}, ${green.deepest})`,
          borderBottom: `2px solid ${gold.main}`, fontFamily: displayFont,
          '& .MuiIconButton-root': { color: gold.bright }, '& + .MuiDialogContent-root': { paddingTop: 18 } },
      },
    } },
    MuiOutlinedInput: { ...components?.MuiOutlinedInput, styleOverrides: { ...components?.MuiOutlinedInput?.styleOverrides,
      root: {
        borderRadius: 11, backgroundColor: parchment.paper, color: ink.primary,
        '&:not(.folio-trigger)': {
          '&:not(.Mui-error,.Mui-disabled) fieldset': { borderColor: rule },
          '&:is(:hover,.Mui-focused):not(.Mui-error,.Mui-disabled) fieldset': { borderColor: gold.main },
          '&:has(.MuiSelect-select)': { backgroundImage: `linear-gradient(105deg, ${greenInk.main}0D, transparent)`, fontWeight: 600 },
          '& .MuiSelect-icon': { color: greenInk.main },
          '@media (prefers-reduced-motion: no-preference)': {
            '& fieldset': { transition: 'border-color 180ms' },
            '& .MuiSelect-icon': { transition: 'transform 180ms' },
          },
        },
      } } },
    MuiMenuItem: { ...components?.MuiMenuItem, styleOverrides: { ...components?.MuiMenuItem?.styleOverrides, root: {
      borderRadius: 8, marginInline: 5, whiteSpace: 'normal', overflowWrap: 'anywhere',
      '&.Mui-selected': { color: greenInk.main, fontWeight: 700, boxShadow: `inset 3px 0 ${gold.main}` },
    } } },
  } }}>{children}</ThemeProvider>
}

const bloom = keyframes`
  from { opacity: 0; transform: rotate(-18deg) scale(.65) }
  65% { opacity: 1; transform: rotate(4deg) scale(1.09) }
  to { transform: none }
`
const spark = keyframes`
  from { opacity: 0; transform: translateY(0) scale(.3) }
  30% { opacity: 1 }
  to { opacity: 0; transform: translateY(-38px) scale(1.4) }
`

// Celebrações disparadas pela abertura do diálogo ou pela confirmação do servidor.
export function Seal({ children }: { children: ReactNode }) {
  return <Box sx={{ position: 'relative', display: 'inline-flex', flexShrink: 0,
    '@media (prefers-reduced-motion: no-preference)': { animation: `${bloom} 540ms ease-out` },
  }}>
    {children}
    {Array.from({ length: 12 }, (_, i) => <Box key={i} aria-hidden component="span" sx={{
      position: 'absolute', inset: 0, pointerEvents: 'none', transform: `rotate(${30*i}deg)`,
      '@media (prefers-reduced-motion: no-preference)': {
        '&::before': { content: '"✦"', position: 'absolute', left: '46%', top: 0, color: gold.bright, fontSize: i%2 ? 10 : 18,
          animation: `${spark} 840ms ${220 + i%3 * 60}ms ease-out both` },
      },
    }}/>)}
  </Box>
}

export function BookTitle({ children, chapter }: { children: ReactNode; chapter: Chapter }) {
  return <Box component="header" sx={{ display: 'flex', alignItems: 'center', gap: 1.5, borderRadius: 3, p: 1.5, mb: 1.5,
    color: chrome.text, background: `linear-gradient(120deg, ${green.mid}, ${green.deepest})`, borderBottom: `2px solid ${gold.main}` }}>
    <Grimoire chapter={chapter} size={64} />
    <Box component={chapter === 'start' ? 'h1' : 'h2'} sx={{ fontFamily: displayFont, fontWeight: 700, m: 0, overflowWrap: 'anywhere' }}>{children}</Box>
  </Box>
}
