import { ItemPortrait } from '../../../components/item-portraits/ItemPortrait'
import { useEffect, useState } from 'react'
import { Box, Snackbar } from '@mui/material'
import type { BuildInfo } from '../../../pathbuilder/types'
import { charSlug } from '../charId'
import { onArrival, trackIncoming } from '../../../services/gifts'
import { useRoster } from '../useRoster'
import { tr } from '../../../i18n'

/** "Fulano te enviou 2× Healing Potion" — aparece em qualquer aba da ficha. */
export const GiftArrivalNotice = ({ build }: { build: BuildInfo }) => {
    const me = charSlug(build)
    const roster = useRoster()
    const [messages, setMessages] = useState<{ name: string; text: string }[]>([])

    useEffect(() => { trackIncoming(me) }, [me])
    useEffect(() => onArrival((list) => {
        // Quem não está na lista (ficha só neste aparelho): o slug com cara de nome.
        const label = (slug: string) => roster.find((r) => r.slug === slug)?.label
            ?? slug.split('-').map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(' ')
        setMessages(list.map((a) => ({ name: a.name, text: tr(`${label(a.from)} te enviou ${a.n}× ${a.name}`, `${label(a.from)} sent you ${a.n}× ${a.name}`) })))
    }), [roster])

    return (
        <Snackbar
            open={messages.length > 0}
            autoHideDuration={8000}
            onClose={(_, reason) => { if (reason !== 'clickaway') setMessages([]) }}
            message={messages.map(({ name, text }, i) => (
                <Box key={i} sx={{ display: 'flex', alignItems: 'center', gap: 1, overflowWrap: 'anywhere' }}>
                    <ItemPortrait name={name} size={32} fallback={null} />{text}
                </Box>
            ))}
            anchorOrigin={{ vertical: 'top', horizontal: 'center' }}
        />
    )
}
