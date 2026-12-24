import { useState } from 'react'
import { Alert, Box, Button, MenuItem, Stack, TextField, Typography } from '@mui/material'
import { tr } from '../../../i18n'
import type { BuildInfo } from '../../../pathbuilder/types'
import { answerCombatSave, useCombatSaves, type SaveRequest } from '../../../services/combatSaves'
import { saveCheck } from '../checks'
import type { ConditionModifiers } from '../conditions'
import { charSlug } from '../charId'
import { signed } from '../helpers'
import { mythicOptionFor } from '../mythicUse'
import { hasTurnBack, TURN_BACK } from '../fortune'
import { actionsKeyFor, usesKeyFor } from '../charId'
import { useActions } from './useActions'
import { useUses } from './useUses'
import type { MythicPointsApi } from './useMythicPoints'

export function RequestedSaves({ build, mods, mythicPoints }: { build: BuildInfo; mods: ConditionModifiers; mythicPoints: MythicPointsApi }) {
    const requests = useCombatSaves(charSlug(build))
    const [busy, setBusy] = useState(false)
    const [failed, setFailed] = useState(false)
    const uses = useUses(usesKeyFor(build))
    const actions = useActions(actionsKeyFor(build), mods)
    const canTurnBack = hasTurnBack(build) && uses.usedOf(TURN_BACK) === 0
    // Reflexos contra ÁREA (Player Core pg. 424): cobertura padrão +2, maior +4.
    const [cover, setCover] = useState<Record<string, number>>({})
    if (!requests?.length) return null
    const mythic = mythicOptionFor(build, 'check')
    const send = async (r: SaveRequest, bonus: number, reroll = false) => {
        setBusy(true)
        const ok = await answerCombatSave(r, bonus, reroll)
        setFailed(!ok)
        setBusy(false)
        return ok
    }
    return <Stack spacing={1} mb={1.5}>
        {failed && <Alert severity="warning">{tr('Não foi possível confirmar a resposta. Confira com o mestre.', 'Could not confirm your response. Check with the GM.')}</Alert>}
        {requests.map(r => {
            const check = saveCheck(build, r.save_key, mods)
            const answer = r.response
            const key = r.roll_id + '/' + r.target_id
            const turnBonus = r.save_key === 'reflex' && ((cover[key] ?? 0) > 0 || mods.reflexShield) ? 0 : 1
            const total = check.total + (r.save_key === 'reflex' ? cover[key] ?? 0 : 0)
            return <Alert severity={answer ? 'success' : 'info'} key={key}
                sx={{ '& .MuiAlert-message': { minWidth: 0, overflowWrap: 'anywhere' } }}>
                <Typography variant="body2">{r.title} · {check.label}{r.dc !== null && ` · ${tr('CD', 'DC')} ${r.dc}`}</Typography>
                {answer ? <>
                    <strong>{answer.die} {signed(answer.bonus)} = {answer.die + answer.bonus}</strong>
                    {answer.was ? <Typography variant="caption" sx={{ display: 'block' }}>
                        {tr(`Rerrolado: antes ${answer.was.die + answer.was.bonus}. Vale o novo.`, `Rerolled: it was ${answer.was.die + answer.was.bonus}. The new one applies.`)}
                    </Typography> : <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mt: 1 }}>
                        <Button size="small" variant="outlined" disabled={busy} onClick={() => void send(r, answer.bonus, true)}>
                            {tr('Rerrolar (Ponto Heroico ou fortuna)', 'Reroll (Hero Point or fortune)')}
                        </Button>
                        {/* Só depois de falhar; sem a CD (magia de outro jogador), quem sabe é o jogador. O +1 é de circunstância: não soma com a cobertura nem com o escudo. */}
                        {canTurnBack && (r.dc === null || answer.die === 1 || answer.die + answer.bonus < r.dc) && <Button size="small" variant="outlined" disabled={busy}
                            onClick={() => void send(r, answer.bonus + turnBonus, true).then(ok => { if (ok) { uses.mark(TURN_BACK); actions.spendReaction() } })}>
                            {TURN_BACK} {signed(answer.bonus + turnBonus)} · {tr('reação, 1×/dia', 'reaction, 1/day')}
                        </Button>}
                        {mythic && check.mythicDelta != null && mythicPoints.available > 0 && <Button size="small" variant="outlined" disabled={busy}
                            onClick={() => void send(r, answer.bonus + check.mythicDelta!, true).then(ok => { if (ok) mythicPoints.spend() })}>
                            {mythic.label} {signed(answer.bonus + check.mythicDelta)} · {mythicPoints.available} pt
                        </Button>}
                        <Typography variant="caption" sx={{ flexBasis: '100%' }}>
                            {tr('Só antes de o mestre aplicar. Vale o novo resultado, mesmo pior.', 'Only before the GM applies it. The new result applies, even if worse.')}
                        </Typography>
                    </Box>}
                </> : <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mt: 1 }}>
                    {r.save_key === 'reflex' && <TextField select size="small" label={tr('Cobertura', 'Cover')} value={cover[key] ?? 0} sx={{ minWidth: 130 }}
                        onChange={e => setCover(prev => ({ ...prev, [key]: Number(e.target.value) }))}>
                        <MenuItem value={0}>{tr('Nenhuma', 'None')}</MenuItem>
                        <MenuItem value={2}>{tr('Padrão (+2)', 'Standard (+2)')}</MenuItem>
                        <MenuItem value={4}>{tr('Maior (+4)', 'Greater (+4)')}</MenuItem>
                    </TextField>}
                    <Button disabled={busy} variant="contained" onClick={() => void send(r, total)}>
                        {tr('Rolar', 'Roll')} {check.label} {signed(total)}
                    </Button>
                </Box>}
            </Alert>
        })}
    </Stack>
}
