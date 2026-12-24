import { useState } from 'react'
import { Box, Button, CircularProgress, DialogActions, DialogContent, DialogTitle, Typography } from '@mui/material'
import { CheckCircle as ReadyIcon, CloudDone as PublishedIcon, History as RestoreIcon, Undo as WithdrawIcon } from '@mui/icons-material'
import type { PublishedSheet } from '../../../services/sheets'
import { useSheetDescriptionsStatus, type SheetDescriptionsStatus } from '../../../services/descriptions'
import { canEditSheet, useRole } from '../../../services/auth'
import { EmbedDialog } from './EmbedDialog'
import { WithdrawSheetDialog } from './WithdrawSheetDialog'
import { locale, tr } from '../../../i18n'

const when = (ts: number) => new Date(ts).toLocaleString(locale, { dateStyle: 'short', timeStyle: 'short' })

/**
 * Faixa sob o cabeçalho quando a ficha aberta é a publicada pela mesa. É
 * também o caminho de volta: sem login, uma publicação errada tem de poder
 * ser desfeita por qualquer um, a qualquer hora — não só no aviso que some.
 */
export const PublishedBar = ({ sheet, onRestore }: { sheet: PublishedSheet; onRestore: () => void }) => {
    const [confirming, setConfirming] = useState(false)
    const [withdrawing, setWithdrawing] = useState(false)
    const prev = sheet.previous
    const descriptions = useSheetDescriptionsStatus(sheet.slug)
    // Restaurar altera a ficha: só o dono e o GM (o aviso de somente leitura fica no CharacterSheetView).
    const editable = canEditSheet(useRole(), sheet.ownerId)

    return (
        <Box
            sx={{
                display: 'flex',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: 1,
                mt: 0,
                px: 0.5,
            }}
        >
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flex: '1 1 220px', minWidth: 0 }}>
                <PublishedIcon fontSize="small" sx={{ color: 'primary.main', flexShrink: 0 }} />
                <Typography variant="body2" color="text.secondary" sx={{ minWidth: 0 }}>
                    {tr('Ficha da mesa · publicada em ', 'Table sheet · published on ')}{when(sheet.publishedAt)}
                </Typography>
            </Box>
            {descriptions && <DescriptionsStatus status={descriptions} />}
            {prev && editable && (
                <Button size="small" startIcon={<RestoreIcon />} onClick={() => setConfirming(true)}>
                    {tr('Versão anterior', 'Previous version')}</Button>
            )}
            {editable && (
                <Button size="small" startIcon={<WithdrawIcon />} onClick={() => setWithdrawing(true)}>
                    {tr('Retirar da mesa', 'Take off the table')}</Button>
            )}
            {/* Quem hospeda a ficha ouve o aviso `withdrawn` e fecha: aqui basta sair do diálogo. */}
            <WithdrawSheetDialog open={withdrawing} slug={sheet.slug} name={sheet.name}
                onClose={() => setWithdrawing(false)} onDone={() => setWithdrawing(false)} />

            <EmbedDialog open={confirming} onClose={() => setConfirming(false)}>
                <DialogTitle>{tr('Voltar à versão anterior?', 'Go back to the previous version?')}</DialogTitle>
                <DialogContent>
                    <Typography>
                        {tr('A ficha da mesa volta para a versão publicada em ', 'The table\'s sheet goes back to the version published on ')}{prev ? when(prev.publishedAt) : ''}
                        {prev?.level != null ? tr(` (nível ${prev.level})`, ` (level ${prev.level})`) : ''}{tr(', para todos. A versão de agora fica guardada no lugar dela, então dá para desfazer.', ', for everyone. The current version is kept in its place, so you can undo it.')}</Typography>
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setConfirming(false)}>{tr('Cancelar', 'Cancel')}</Button>
                    <Button variant="contained" onClick={() => { setConfirming(false); onRestore() }}>
                        {tr('Restaurar', 'Restore')}</Button>
                </DialogActions>
            </EmbedDialog>
        </Box>
    )
}

/**
 * A montagem das descrições traduzidas da ficha publicada (`loadSheetDescriptions`):
 * acontece logo depois de publicar, e o aviso diz quando a mesa já pode abrir
 * qualquer talento, magia ou item sem esperar.
 */
const DescriptionsStatus = ({ status }: { status: SheetDescriptionsStatus }) => (
    <Box
        role="status"
        sx={{ display: 'flex', alignItems: 'center', gap: 0.75, flexBasis: '100%', color: 'text.secondary' }}
    >
        {status.state === 'building' && <CircularProgress size={14} thickness={5} />}
        {status.state === 'done' && <ReadyIcon fontSize="small" sx={{ color: 'primary.main' }} />}
        <Typography variant="caption">
            {status.state === 'building'
                ? tr(`Preparando as descrições para a mesa${status.remaining ? ` · faltam ${status.remaining}` : '…'}`, `Preparing the descriptions for the table${status.remaining ? ` · ${status.remaining} left` : '…'}`)
                : status.state === 'done'
                    ? tr('Descrições prontas: magias, talentos e itens abrem na hora para a mesa', 'Descriptions ready: spells, feats and items open instantly for the table')
                    : tr(`${status.remaining} descrições ficaram para depois — abrem pela internet até lá`, `${status.remaining} descriptions left for later — they open over the internet until then`)}
        </Typography>
    </Box>
)
