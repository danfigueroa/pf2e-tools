import { useState } from 'react'
import { Alert, Button, Stack, Typography } from '@mui/material'
import { tr } from '../../../i18n'
import type { BuildInfo } from '../../../pathbuilder/types'
import { answerCombatSave, useCombatSaves } from '../../../services/combatSaves'
import { saveCheck } from '../checks'
import type { ConditionModifiers } from '../conditions'
import { charSlug } from '../charId'
import { signed } from '../helpers'

export function RequestedSaves({ build, mods }: { build: BuildInfo; mods: ConditionModifiers }) {
    const requests = useCombatSaves(charSlug(build))
    const [busy, setBusy] = useState(false)
    const [failed, setFailed] = useState(false)
    if (!requests?.length) return null
    return <Stack spacing={1} mb={1.5}>
        {failed && <Alert severity="warning">{tr('Não foi possível confirmar a resposta. Confira com o mestre.', 'Could not confirm your response. Check with the GM.')}</Alert>}
        {requests.map(r => {
            const check = saveCheck(build, r.save_key, mods)
            const answer = r.response
            return <Alert severity={answer ? 'success' : 'info'} key={r.roll_id + '/' + r.target_id}
                sx={{ '& .MuiAlert-message': { minWidth: 0, overflowWrap: 'anywhere' } }}>
                <Typography variant="body2">{r.title} · {check.label}{r.dc !== null && ` · ${tr('CD', 'DC')} ${r.dc}`}</Typography>
                {answer ? <strong>{answer.die} {signed(answer.bonus)} = {answer.die + answer.bonus}</strong> :
                    <Button disabled={busy} variant="contained" sx={{ mt: 1 }} onClick={async () => {
                        setBusy(true)
                        setFailed(!await answerCombatSave(r, check.total))
                        setBusy(false)
                    }}>{tr('Rolar', 'Roll')} {check.label} {signed(check.total)}</Button>}
            </Alert>
        })}
    </Stack>
}
