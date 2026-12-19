import { Box } from '@mui/material'
import {
  AutoAwesome, Balance, Castle, Construction, DirectionsRun, Explore, FitnessCenter, Forest,
  LocalHospital, LockOpen, MenuBook, Nightlight, RecordVoiceOver, SelfImprovement, TheaterComedy,
  VisibilityOff, Whatshot, type SvgIconComponent,
} from '@mui/icons-material'
import type { ReactNode } from 'react'
import { gold, green, greenInk, parchment } from '../../../theme'
import type { SkillKey } from '../engine/types'
import { tint } from './uiTokens'

const skills: Record<SkillKey, SvgIconComponent> = {
  acrobatics: DirectionsRun, arcana: AutoAwesome, athletics: FitnessCenter, crafting: Construction,
  deception: TheaterComedy, diplomacy: Balance, intimidation: Whatshot, medicine: LocalHospital,
  nature: Forest, occultism: Nightlight, performance: RecordVoiceOver, religion: SelfImprovement,
  society: Castle, stealth: VisibilityOff, survival: Explore, thievery: LockOpen,
}

export function SkillCrest({ skill, trained }: { skill?: SkillKey; trained: boolean }) {
  const Icon = skill ? skills[skill] : MenuBook
  return <Crest active={trained}><Icon /></Crest>
}

// Escudo esmaltado. A moldura e o desenho reagem separadamente ao toque e ao foco.
export function Crest({ children, active = true, size = 40 }: { children: ReactNode; active?: boolean; size?: number }) {
  return <Box component="span" aria-hidden data-crest="" sx={{
    position: 'relative', display: 'inline-grid', placeItems: 'center', width: size, height: size, flex: 'none',
    verticalAlign: 'middle', color: active ? gold.bright : greenInk.main,
    '& > span': { display: 'flex', position: 'relative', pb: '8%', '& svg': { fontSize: size * .48 } },
    '@media (prefers-reduced-motion: no-preference)': {
      '& > svg, & > span, & path': { transition: 'transform 340ms cubic-bezier(.2,1.6,.4,1), fill 280ms, color 280ms' },
      ':is(button:hover,button:focus-visible):not(:disabled) & > span, *:focus-within > & > span, &:hover > span': { transform: 'translateY(-5%) scale(1.16)' },
      'button:active & > svg, &:active > svg': { transform: 'scale(.9)' },
    },
  }}>
    <svg viewBox="0 0 48 48" width="100%" height="100%" style={{ position: 'absolute' }} fill="none">
      <path d="M24 2 45 9 42 29Q40 38 24 46Q8 38 6 29L3 9Z" fill={active ? green.deepest : parchment.paper} stroke={gold.main} strokeWidth="1.6"/>
      <path d="M24 6 41 12 38 28Q36 36 24 42Q12 36 10 28L7 12Z" fill={active ? green.mid : tint.green} stroke={gold.main}/>
      <path d="M24 7 40 13 8 13ZM24 35l3 3-3 3-3-3Z" fill={gold.bright}/>
    </svg>
    <span>{children}</span>
  </Box>
}
