import type { useRollerIdentity } from '../playerDice'
import { Box, Button, ButtonBase } from '@mui/material'
import { Die3D } from '../../../motion/D20'
import { ExpandMore } from '@mui/icons-material'
import { DICE, rollDice } from '../../battle-map/dice'
import { chrome, gold, green } from '../../../theme'
import { DicePanel } from '../../battle-map/components/DicePanel'
import { postRoll } from '../../../services/rolls'
import { tr } from '../../../i18n'

/**
 * Rolador de dados livre, o mesmo do Mapa de Combate: para a rolagem que a ficha
 * não monta sozinha (dano de uma habilidade, d% de tabela, um d20 qualquer).
 * Vai para o feed da mesa com o nome e a cor do personagem.
 */
export const DiceBar = ({ identity, open, onToggle }: {
    identity: ReturnType<typeof useRollerIdentity>
    open: boolean
    onToggle: () => void
}) => {
    return (
        <Box sx={{ containerType: 'inline-size' }}>
            <Box sx={{ p: 1, borderRadius: 3, display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 1,
                background: `linear-gradient(110deg, ${green.main}, ${green.deepest})` }}>
                <Button
                    aria-expanded={open}
                    onClick={onToggle}
                    endIcon={<ExpandMore sx={{ transform: open ? 'rotate(180deg)' : undefined }} />}
                    sx={{ width: open ? '100%' : 'auto', color: chrome.text, fontWeight: 700, bgcolor: chrome.active, minHeight: 44, px: 1.5, borderRadius: 2,
                        '@container (max-width: 490px)': { width: '100%' }, '&:hover, &:focus-visible': { outline: `1px solid ${gold.bright}` } }}>
                    {open ? tr('Fechar rolador', 'Close roller') : tr('Rolar dados', 'Roll dice')}
                </Button>
                {!open && <Box role="group" aria-label={tr('Rolar um dado', 'Roll one die')} sx={{
                    flex: '1 1 300px', display: 'grid', gridTemplateColumns: 'repeat(7,minmax(0,1fr))', gap: .25,
                    '@container (max-width: 320px)': { gridTemplateColumns: 'repeat(4,minmax(0,1fr))' },
                }}>
                    {DICE.map(faces => (
                        <ButtonBase key={faces} aria-label={tr(`Rolar 1d${faces}`, `Roll 1d${faces}`)}
                            title={tr(`Rolar 1d${faces} agora`, `Roll 1d${faces} now`)}
                            onClick={() => { void postRoll(rollDice(1, faces, 0, identity.by, identity.color)) }}
                            sx={{ flexDirection: 'column', color: chrome.text, fontWeight: 700, fontSize: '.79rem', borderRadius: 1.5,
                                '&:hover, &:focus-visible': { bgcolor: chrome.active, color: gold.bright, outline: `1px solid ${gold.bright}` },
                                '@media (prefers-reduced-motion: no-preference)': {
                                    '& canvas': { transition: 'transform 240ms ease' },
                                    '&:hover canvas, &:focus-visible canvas': { transform: 'translateY(-3px) rotate(14deg)' },
                                } }}>
                            <Box sx={{ width: faces === 100 ? 40 : 32, height: 32, display: 'grid', alignItems: 'center',
                                borderRadius: '50%', background: `radial-gradient(ellipse, ${chrome.text}66, transparent 72%)` }}>
                                <Die3D color={identity.color} sides={faces} value={faces} animate={false} />
                            </Box>
                            d{faces}
                        </ButtonBase>
                    ))}
                </Box>}
            </Box>
        </Box>
    )
}

export const SheetDicePanel = ({ identity }: { identity: ReturnType<typeof useRollerIdentity> }) => (
    <Box sx={{ mb: 1.5 }}>
        <DicePanel identity={identity} onRoll={roll => { void postRoll(roll) }} />
    </Box>
)
