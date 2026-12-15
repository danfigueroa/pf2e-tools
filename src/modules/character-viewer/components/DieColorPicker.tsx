import { useContext, useState } from 'react'
import { Box, ButtonBase, Collapse, Typography } from '@mui/material'
import { Check, ExpandMore } from '@mui/icons-material'
import { dieColors, PlayerDice, useRollerIdentity } from '../playerDice'
import { Die3D } from '../../../motion/D20'
import { useReducedMotion } from '../../../motion/motion'
import { inkOn } from '../../../motion/diceShapes'
import { chrome, gold, green, ink, rule } from '../../../theme'
import { tr } from '../../../i18n'
import type { BuildInfo } from '../../../pathbuilder/types'

export function DieColorPicker({ build }: { build: BuildInfo }) {
    const pref = useContext(PlayerDice)
    const { color } = useRollerIdentity(build)
    const [open, setOpen] = useState(false)
    const [changed, setChanged] = useState(false)
    const reduced = useReducedMotion()
    const label = tr('Cor do dado', 'Dice color')
    return (
        <Box sx={{ flexShrink: 0, maxWidth: '100%' }}>
            <ButtonBase aria-expanded={open} onClick={() => setOpen(!open)} sx={{
                bgcolor: green.main, color: chrome.text, borderRadius: 2, p: .75, pr: 1.5, gap: 1,
                '&:focus-visible, &:hover': { outline: `2px solid ${gold.bright}` },
            }}>
                <Box key={color} sx={{ width: 46, height: 46, filter: `drop-shadow(0 0 7px ${color}66)` }}>
                    <Die3D animate={changed} value={20} color={color} duration={650} />
                </Box>
                <Box sx={{ textAlign: 'left' }}>
                    <Typography component="span" sx={{ display: 'block', fontWeight: 700 }}>{label}</Typography>
                    <Typography component="span" sx={{ color: chrome.textSoft, fontSize: '.8125rem' }}>
                        {dieColors.find(c => c.hex === pref.color)?.label ?? tr('Automática', 'Automatic')}
                    </Typography>
                </Box>
                <ExpandMore sx={{ transform: open ? 'rotate(180deg)' : 'none', color: gold.bright }} />
            </ButtonBase>
            <Collapse in={open} timeout={reduced ? 0 : 200} unmountOnExit>
                <Box role="group" aria-label={label} sx={{ display: 'grid', gridTemplateColumns: 'repeat(5, 40px)', mt: 1 }}>
                    {dieColors.map(c => (
                        <ButtonBase key={c.hex} aria-pressed={pref.color === c.hex} aria-label={c.label} title={c.label}
                            onClick={() => { setChanged(true); pref.choose(c.hex) }}
                            sx={{ height: 40, borderRadius: '50%', '&:focus-visible': { outline: `2px solid ${gold.bright}` },
                                '@media (prefers-reduced-motion: no-preference)': {
                                    transition: 'transform 160ms', '&:hover': { transform: 'scale(1.15)' },
                                } }}>
                            <Box sx={{ display: 'grid', placeItems: 'center', borderRadius: '50%', bgcolor: c.hex,
                                color: inkOn(c.hex), width: 30, height: 30, border: `1px solid ${rule}`,
                                boxShadow: pref.color === c.hex ? `0 0 0 2px ${ink.primary}, 0 0 0 4px ${gold.bright}` : 'none' }}>
                                {pref.color === c.hex && <Check fontSize="small" />}
                            </Box>
                        </ButtonBase>
                    ))}
                </Box>
                <ButtonBase onClick={() => { setChanged(true); pref.choose(null) }} sx={{ minHeight: 40, color: chrome.text, fontSize: '.875rem', textDecoration: 'underline' }}>
                    {tr('Usar a cor do personagem', 'Use character color')}
                </ButtonBase>
            </Collapse>
        </Box>
    )
}
