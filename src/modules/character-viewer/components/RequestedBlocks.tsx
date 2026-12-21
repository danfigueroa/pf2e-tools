import { useState } from 'react'
import { Alert, Button, Stack, Typography } from '@mui/material'
import { tr } from '../../../i18n'
import type { BuildInfo } from '../../../pathbuilder/types'
import { answerBlock, useBlockRequests, type BlockAnswer } from '../../../services/combatBlocks'
import { charSlug } from '../charId'

/**
 * O mestre perguntou se este personagem bloqueia um golpe com o escudo (Shield Block, reação). A primeira resposta
 * vale; o mestre pode assumir. O dano mostrado já tem fraqueza e resistência, antes da Dureza.
 */
export function RequestedBlocks({ build }: { build: BuildInfo }) {
    const requests = useBlockRequests(charSlug(build))
    const [busy, setBusy] = useState(false)
    const [failed, setFailed] = useState(false)
    const [answered, setAnswered] = useState<Record<string, BlockAnswer>>({})
    if (!requests.length) return null
    const reply = async (key: string, target: string, answer: BlockAnswer) => {
        setBusy(true)
        const final = await answerBlock(key, target, answer)
        setFailed(!final)
        if (final) setAnswered((prev) => ({ ...prev, [key + '/' + target]: final }))
        setBusy(false)
    }
    return <Stack spacing={1} mb={1.5}>
        {failed && <Alert severity="warning">{tr('Não foi possível confirmar a resposta. Confira com o mestre.', 'Could not confirm your response. Check with the GM.')}</Alert>}
        {requests.map((r) => {
            const answer = answered[r.key + '/' + r.target_id] ?? r.answer
            return <Alert key={r.key + '/' + r.target_id} severity={answer ? 'success' : 'warning'}
                sx={{ '& .MuiAlert-message': { minWidth: 0, overflowWrap: 'anywhere', width: 1 } }}>
                <Typography variant="body2">
                    {tr(`${r.title}: ${r.damage} de dano. Bloquear com o escudo (reação)?`, `${r.title}: ${r.damage} damage. Block with your shield (reaction)?`)}
                </Typography>
                {answer ? <strong>{answer === 'block' ? tr('Bloqueou.', 'Blocked.') : tr('Recebeu o golpe.', 'Took the hit.')}</strong> :
                    <Stack direction="row" spacing={1} sx={{ mt: 1, flexWrap: 'wrap', rowGap: 1 }}>
                        <Button disabled={busy} variant="contained" onClick={() => void reply(r.key, r.target_id, 'block')}>
                            {tr('Bloquear', 'Block')}</Button>
                        <Button disabled={busy} variant="outlined" onClick={() => void reply(r.key, r.target_id, 'take')}>
                            {tr('Receber', 'Take it')}</Button>
                    </Stack>}
            </Alert>
        })}
    </Stack>
}
