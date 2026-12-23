import { useEffect, useState } from 'react'
import { Alert, Button, DialogActions, DialogContent, DialogTitle, Snackbar, Stack, Typography } from '@mui/material'
import { TargetGrid } from '../../../components/CombatChoices'
import { GUIDE_TIMELINE } from '../../../dice/twice'
import { tr } from '../../../i18n'
import type { BuildInfo } from '../../../pathbuilder/types'
import { postRoll } from '../../../services/rolls'
import { listPublished } from '../../../services/sheets'
import { gold } from '../../../theme'
import { actionsKeyFor, charSlug, usesKeyFor } from '../charId'
import type { ConditionModifiers } from '../conditions'
import { chronoskimmerDc } from '../fortune'
import { useRollerIdentity } from '../playerDice'
import { powerUseRoll } from '../rolls'
import { EmbedDialog } from './EmbedDialog'
import { useActions } from './useActions'
import { availableCombats } from './useCombatTargets'
import { payTime } from './useSpellCast'
import { useUses } from './useUses'

interface Target { id: string; to: string; name: string; foe: boolean; token?: string; fit?: import('../../battle-map/tokenFit').TokenFit }

/**
 * Guide the Timeline (Dark Archive pg. 186): 1 ação, 1×/dia. O efeito cai na próxima rolagem de OUTRA criatura, então o uso
 * vai à mesa com o alvo: a ficha do aliado liga o chip de fortuna, e o ataque do monstro pergunta pela Vontade ao mestre.
 */
export const GuideTimelineButton = ({ build, mods, fullWidth }: { build: BuildInfo; mods: ConditionModifiers; fullWidth?: boolean }) => {
    const who = useRollerIdentity(build)
    const slug = charSlug(build)
    const actions = useActions(actionsKeyFor(build), mods)
    const uses = useUses(usesKeyFor(build))
    const [open, setOpen] = useState(false)
    const [targets, setTargets] = useState<Target[] | null>(null)
    const [picked, setPicked] = useState('')
    const [note, setNote] = useState<{ text: string; warn: boolean } | null>(null)
    const usedToday = uses.usedOf(GUIDE_TIMELINE) > 0
    const target = targets?.find((t) => t.id === picked)
    const dc = chronoskimmerDc(build, mods)

    useEffect(() => {
        if (!open) return
        let cancelled = false
        void (async () => {
            const combats = await availableCombats(slug).catch(() => [])
            const fighting = combats.flatMap((c) => c.targets).filter((t) => t.slug !== slug)
                .map((t): Target => ({ id: t.id, to: t.slug ?? t.id, name: t.name, foe: !!t.foe, token: t.token, fit: t.fit }))
            // Fora de combate só há aliados: teste de perícia de alguém da mesa.
            const list = fighting.length ? fighting : (await listPublished().catch(() => [])).filter((s) => s.slug !== slug)
                .map((s): Target => ({ id: s.slug, to: s.slug, name: s.name, foe: false }))
            if (!cancelled) setTargets(list)
        })()
        return () => { cancelled = true }
    }, [open, slug])

    const confirm = () => {
        if (!target) return
        const spent: string[] = []
        const warnings: string[] = []
        payTime(actions, { kind: 'actions', n: 1 }, undefined, spent, warnings)
        uses.mark(GUIDE_TIMELINE)
        const text = target.foe
            ? tr(`→ ${target.name.slice(0, 50)}: 2d20 e vale o menor, salvo Vontade CD ${dc}`, `→ ${target.name.slice(0, 50)}: 2d20, keep the lower, unless Will DC ${dc}`)
            : tr(`→ ${target.name.slice(0, 50)}: 2d20 e vale o maior`, `→ ${target.name.slice(0, 50)}: 2d20, keep the higher`)
        const roll = powerUseRoll(who, GUIDE_TIMELINE, text, undefined,
            tr('Próximo ataque ou teste de perícia, dentro de 1 rodada. Depois, imune por 24 horas.', 'Next attack roll or skill check, within 1 round. Then immune for 24 hours.'))
        void postRoll({ ...roll, use: { ...roll.use!, twice: { to: target.to, keep: target.foe ? 'low' : 'high', ...(target.foe ? { dc } : {}) } } })
        setOpen(false)
        setNote({ text: `${GUIDE_TIMELINE} → ${target.name}${warnings.length ? tr(` — atenção: ${warnings.join('; ')}`, ` — warning: ${warnings.join('; ')}`) : ''}.`, warn: warnings.length > 0 })
    }

    return (
        <>
            <Button
                size="small"
                variant={usedToday ? 'outlined' : 'contained'}
                onClick={(e) => { e.stopPropagation(); if (usedToday) uses.unmark(GUIDE_TIMELINE); else { setPicked(''); setTargets(null); setOpen(true) } }}
                onKeyDown={(e) => e.stopPropagation()}
                aria-label={usedToday ? tr(`${GUIDE_TIMELINE} já usada hoje — devolver`, `${GUIDE_TIMELINE} already used today — give it back`) : tr(`Usar ${GUIDE_TIMELINE}`, `Use ${GUIDE_TIMELINE}`)}
                fullWidth={fullWidth}
                sx={{
                    flexShrink: 0,
                    fontWeight: 700,
                    ...(fullWidth ? { mb: 2, minHeight: 40 } : { minHeight: 30, px: 1.25, fontSize: '0.75rem' }),
                    ...(usedToday ? { color: gold.deep, borderColor: gold.main } : {}),
                }}
            >
                {usedToday ? tr('Usada hoje ↺', 'Used today ↺') : tr('Usar · 1 ação', 'Use · 1 action')}
            </Button>
            <EmbedDialog open={open} onClose={() => setOpen(false)} fullWidth maxWidth="xs" onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()}>
                <DialogTitle sx={{ pb: 1 }}>{GUIDE_TIMELINE}</DialogTitle>
                <DialogContent>
                    <Stack spacing={1.5}>
                        <Typography variant="body2">
                            {tr('No próximo ataque ou teste de perícia, dentro de 1 rodada, o alvo rola duas vezes. Aliado fica com o maior; inimigo, com o menor, salvo se passar em Vontade contra a sua CD ',
                                'On its next attack roll or skill check within 1 round, the target rolls twice. An ally keeps the higher; a foe keeps the lower, unless it succeeds at a Will save against your DC ')}{dc}.
                        </Typography>
                        {targets === null ? <Typography variant="body2" color="text.secondary">{tr('Carregando os alvos…', 'Loading targets…')}</Typography>
                            : targets.length === 0 ? <Alert severity="info">{tr('Nenhum alvo encontrado na mesa.', 'No targets found at the table.')}</Alert>
                                : ([[tr('Aliados · fica com o maior', 'Allies · keep the higher'), false], [tr('Inimigos · fica com o menor', 'Foes · keep the lower'), true]] as const).map(([label, foe]) => {
                                    const list = targets.filter((t) => t.foe === foe)
                                    return list.length > 0 && <TargetGrid key={label} label={label} targets={list} selected={list.some((t) => t.id === picked) ? [picked] : []} onPick={(id) => setPicked(id === picked ? '' : id)} />
                                })}
                    </Stack>
                </DialogContent>
                <DialogActions sx={{ px: 3, pb: 2 }}>
                    <Button onClick={() => setOpen(false)} sx={{ mr: 'auto' }}>{tr('Cancelar', 'Cancel')}</Button>
                    <Button variant="contained" disabled={!target} onClick={confirm}>{tr('Usar · 1 ação', 'Use · 1 action')}</Button>
                </DialogActions>
            </EmbedDialog>
            <Snackbar open={!!note} autoHideDuration={7000} onClose={(_, reason) => { if (reason !== 'clickaway') setNote(null) }} anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}>
                {note ? <Alert severity={note.warn ? 'warning' : 'success'} onClose={() => setNote(null)}>{note.text}</Alert> : undefined}
            </Snackbar>
        </>
    )
}
