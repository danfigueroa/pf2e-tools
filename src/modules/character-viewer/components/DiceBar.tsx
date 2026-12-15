import { useRollerIdentity } from '../playerDice'
import { useState } from 'react'
import { Box, Button } from '@mui/material'
import { Die3D } from '../../../motion/D20'
import { gold, green } from '../../../theme'
import type { BuildInfo } from '../../../pathbuilder/types'
import { DicePanel } from '../../battle-map/components/DicePanel'
import { postRoll } from '../../../services/rolls'
import type { TableRoll } from '../../../dice/tableRoll'
import { tr } from '../../../i18n'

/**
 * Rolador de dados livre, o mesmo do Mapa de Combate: para a rolagem que a ficha
 * não monta sozinha (dano de uma habilidade, d% de tabela, um d20 qualquer).
 * Vai para o feed da mesa com o nome e a cor do personagem.
 */
export const DiceBar = ({ build }: { build: BuildInfo }) => {
    const [open, setOpen] = useState(false)
    const identity = useRollerIdentity(build)
    return (
        <Box sx={{ mb: 2 }}>
            <Button
                size="small"
                variant={open ? 'contained' : 'outlined'}
                aria-expanded={open}
                onClick={() => setOpen((o) => !o)}
                startIcon={<Box sx={{ width: 30, height: 30 }}><Die3D color={identity.color} value={20} animate={false} /></Box>}
                sx={open ? { bgcolor: green.main, color: gold.bright, '&:hover': { bgcolor: green.main } } : undefined}
                style={{ marginBottom: open ? 8 : 0 }}
            >
                {open ? tr('Fechar rolador', 'Close roller') : tr('Rolar dados', 'Roll dice')}</Button>
            {open && <DicePanel identity={identity} onRoll={(roll: TableRoll) => { void postRoll(roll) }} />}
        </Box>
    )
}
