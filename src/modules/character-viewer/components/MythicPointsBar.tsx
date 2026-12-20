import { useState } from 'react'
import {
    Button,
    Card,
    CardContent,
    DialogActions,
    DialogContent,
    DialogContentText,
    DialogTitle,
    Stack,
    Typography,
} from '@mui/material'
import { AutoAwesome as MythicIcon, Restore as RestoreIcon } from '@mui/icons-material'
import { MYTHIC_COLOR } from '../helpers'
import { SlotPips, SlotCount } from './SlotPips'
import type { MythicPointsApi } from './useMythicPoints'
import { EmbedDialog } from './EmbedDialog'
import { tr } from '../../../i18n'

interface Props {
    points: MythicPointsApi
    /** Novo dia: devolve as atividades de uso diário (`useUses`); os pontos são da Nova sessão. */
    onNewDay?: () => void
    /** Há uso diário marcado: o Novo dia tem o que devolver mesmo com os pontos cheios. */
    dailyUsed?: boolean
}

/**
 * Pool de Pontos Míticos. Fica fora das abas, ao lado das condições, porque o
 * ponto é gasto de qualquer aba — é ele que troca a proficiência de uma
 * salvaguarda, de uma perícia ou de um ataque pela mítica.
 *
 * Os pips funcionam como os de slot de magia: tocar num disponível gasta,
 * tocar num gasto devolve.
 */
export const MythicPointsBar = ({ points, onNewDay, dailyUsed = false }: Props) => {
    // Pontos Míticos são por SESSÃO (War of Immortals pg. 76); usos 1×/dia, pelo dia da aventura. Controles separados,
    // porque dois dias numa sessão não repõem pontos, e duas sessões no mesmo dia não renovam os usos diários.
    const [confirmReset, setConfirmReset] = useState<'session' | 'day' | null>(null)

    return (
        <>
            <Card sx={{ mb: 3, background: `linear-gradient(108deg, ${MYTHIC_COLOR}12, transparent 70%)`, borderColor: points.used > 0 ? MYTHIC_COLOR + '80' : undefined }}>
                <CardContent sx={{ py: 1.5, '&:last-child': { pb: 1.5 } }}>
                    <Stack direction="row" alignItems="center" useFlexGap sx={{ flexWrap: 'wrap', gap: 1 }}>
                        <MythicIcon sx={{ color: MYTHIC_COLOR, fontSize: 32, p: .5, borderRadius: 2, bgcolor: MYTHIC_COLOR + '1c' }} />
                        <Typography variant="h6" sx={{ fontWeight: 700, fontSize: '1rem' }}>
                            {tr('Pontos Míticos', 'Mythic Points')}</Typography>

                        <Typography variant="caption" color="text.secondary">
                            <SlotCount total={points.max} used={points.used} /> {tr('disponíveis', 'available')}</Typography>

                        <SlotPips
                            total={points.max}
                            used={points.used}
                            color={MYTHIC_COLOR}
                            onChange={points.setUsed}
                            label={tr("Ponto mítico", 'Mythic point')}
                            size={18}
                        />

                        <Stack direction="row" spacing={1} sx={{ ml: 'auto', flexWrap: 'wrap', gap: 1 }}>
                            <Button
                                size="small"
                                variant="outlined"
                                disabled={points.available === 0}
                                onClick={points.spend}
                                sx={{ color: MYTHIC_COLOR, borderColor: MYTHIC_COLOR + '80' }}
                            >
                                {tr('Gastar 1', 'Spend 1')}</Button>
                            <Button
                                size="small"
                                variant="outlined"
                                startIcon={<RestoreIcon />}
                                disabled={points.used === 0}
                                onClick={() => setConfirmReset('session')}
                            >
                                {tr('Nova sessão', 'New session')}</Button>
                            {onNewDay && (
                                <Button
                                    size="small"
                                    variant="outlined"
                                    startIcon={<RestoreIcon />}
                                    disabled={!dailyUsed}
                                    onClick={() => setConfirmReset('day')}
                                >
                                    {tr('Novo dia', 'New day')}</Button>
                            )}
                        </Stack>
                    </Stack>

                    <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1 }}>
                        {tr('Gaste um ponto para usar a proficiência mítica (✦) numa salvaguarda, perícia ou ataque. Toque num ponto gasto para devolvê-lo.', 'Spend a point to use mythic proficiency (✦) on a saving throw, skill or attack. Tap a spent point to give it back.')}</Typography>
                </CardContent>
            </Card>

            <EmbedDialog open={confirmReset !== null} onClose={() => setConfirmReset(null)}>
                <DialogTitle>{confirmReset === 'day' ? tr('Começar um novo dia?', 'Start a new day?') : tr('Começar uma nova sessão?', 'Start a new session?')}</DialogTitle>
                <DialogContent>
                    <DialogContentText>
                        {confirmReset === 'day'
                            ? tr('Os usos diários (1×/dia) voltam a ficar disponíveis. Os Pontos Míticos não: eles voltam no começo de cada sessão. Como a ficha é compartilhada, isso vale para todos os jogadores.',
                                'Daily uses (1/day) become available again. Mythic Points don\'t: they come back at the start of each session. Since the sheet is shared, this applies for every player.')
                            : tr(`Os ${points.max} Pontos Míticos voltam (War of Immortals pg. 76). Os usos diários não mudam. Como a ficha é compartilhada, isso vale para todos os jogadores.`,
                                `The ${points.max} Mythic Points come back (War of Immortals pg. 76). Daily uses don't change. Since the sheet is shared, this applies for every player.`)}</DialogContentText>
                </DialogContent>
                <DialogActions>
                    <Button color="inherit" onClick={() => setConfirmReset(null)}>{tr('Cancelar', 'Cancel')}</Button>
                    <Button
                        variant="contained"
                        onClick={() => { if (confirmReset === 'day') onNewDay?.(); else points.resetAll(); setConfirmReset(null) }}
                    >
                        {confirmReset === 'day' ? tr('Novo dia', 'New day') : tr('Nova sessão', 'New session')}</Button>
                </DialogActions>
            </EmbedDialog>
        </>
    )
}
