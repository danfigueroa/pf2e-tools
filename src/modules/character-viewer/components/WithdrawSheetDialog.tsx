import { useState } from 'react'
import { Alert, Button, DialogActions, DialogContent, DialogTitle, Typography } from '@mui/material'
import { withdrawSheet } from '../../../services/sheets'
import { EmbedDialog } from './EmbedDialog'
import { tr } from '../../../i18n'

interface Props {
    open: boolean
    slug: string
    name: string
    onClose: () => void
    /** A ficha saiu da mesa. */
    onDone: () => void
}

/** "Retirar da mesa": a ficha sai da lista da mesa e o personagem volta a ser só o rascunho no Criador. */
export const WithdrawSheetDialog = ({ open, slug, name, onClose, onDone }: Props) => {
    const [busy, setBusy] = useState(false)
    const [error, setError] = useState<string | null>(null)
    const close = () => { setError(null); onClose() }

    const confirm = async () => {
        setBusy(true)
        setError(null)
        try {
            await withdrawSheet(slug)
            onDone()
        } catch (e) {
            setError(e instanceof Error ? e.message : tr('Não deu certo', 'That didn\'t work'))
        } finally {
            setBusy(false)
        }
    }

    return (
        <EmbedDialog open={open} onClose={busy ? undefined : close} fullWidth maxWidth="xs">
            <DialogTitle>{tr(`Retirar ${name} da mesa?`, `Take ${name} off the table?`)}</DialogTitle>
            <DialogContent>
                {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
                <Typography sx={{ mb: 1.5 }}>
                    {tr('O personagem sai da lista da mesa e volta a ser um rascunho no Criador, com todas as escolhas. Dá para aplicar de novo quando quiser.', 'The character leaves the table\'s list and goes back to being a draft in the Builder, with every choice intact. You can apply it again whenever you want.')}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                    {tr('Se ele já está num combate ou num mapa, tire-o de lá também.', 'If it\'s already in a combat or on a map, remove it from there too.')}
                </Typography>
            </DialogContent>
            <DialogActions>
                <Button onClick={close} disabled={busy}>{tr('Cancelar', 'Cancel')}</Button>
                <Button variant="contained" onClick={() => void confirm()} disabled={busy}>{tr('Retirar da mesa', 'Take off the table')}</Button>
            </DialogActions>
        </EmbedDialog>
    )
}
