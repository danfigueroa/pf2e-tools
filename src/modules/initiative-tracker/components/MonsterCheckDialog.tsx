// Percepção, salvaguarda ou perícia da ficha do monstro. Com alvo, um toque já rola contra a CD dele e aplica o grau; sem
// alvo, sai só o teste, ou a iniciativa.

import { useMemo, useState } from 'react'
import { Box, Button, Dialog, DialogActions, DialogContent, MenuItem, Stack, TextField, Typography } from '@mui/material'
import { CombatChoice as Choice, TargetGrid } from '../../../components/CombatChoices'
import { useReducedMotion } from '../../../motion/motion'
import { BackstageDialogTitle } from '../../../components/Backstage'
import { gold, greenInk, parchment } from '../../../theme'
import { defenseName } from '../../../dice/verdict'
import { tr } from '../../../i18n'
import type { ConditionModifiers } from '../../character-viewer/conditions'
import type { ScaledMonster } from '../../monster-scaler/types'
import { guideDefault, type GuideMode, type MonsterActions, type MonsterCheck } from '../monsterAttack'
import { actionResult, buildCheck, checkActions, checkStats } from '../monsterChecks'
import { effectSummary } from '../monsterOutcomes'
import { OUTCOME_LABELS } from '../damage'
import type { Degree } from '../resolution'
import { GuideChoice } from './GuideChoice'

const signed = (n: number) => (n >= 0 ? `+${n}` : `−${-n}`)
const DEGREES: Degree[] = ['critSuccess', 'success', 'fail', 'critFail']

interface Props {
    /** O que foi tocado na ficha: 'perception', 'reflex', 'athletics'… Vazio = escolher aqui. */
    name: string
    /** A ação que já vem escolhida (Grab → Grapple). */
    action?: string
    monster: ScaledMonster
    mods?: Pick<ConditionModifiers, 'total'>
    actions: MonsterActions
    last: string[]
    onLast: (ids: string[]) => void
    onClose: () => void
}

export default function MonsterCheckDialog({ name, action: asked, monster, mods, actions, last, onLast, onClose }: Props) {
    const reduced = useReducedMotion()
    const stats = useMemo(() => checkStats(monster), [monster])
    const [statId, setStatId] = useState(() => stats.find(s => s.id === name)?.id ?? stats.find(s => s.untrained)?.id ?? 'perception')
    const stat = stats.find(s => s.id === statId)!
    const list = checkActions(stat, monster)
    // Antes do combate, a rolagem que se quer é a iniciativa; depois, a manobra mais comum da perícia.
    const firstOf = (id: string): string => {
        const found = stats.find(s => s.id === id)!
        if (found.save) return ''
        if (!actions.started) return 'initiative'
        return id === 'athletics' ? 'grapple' : id === 'intimidation' ? 'demoralize' : ''
    }
    const [actionId, setActionId] = useState(() => asked && actions.started ? asked : firstOf(statId))
    const action = list.find(a => a.id === actionId) ?? null
    const initiative = actionId === 'initiative'

    const [map, setMap] = useState(0)
    const [adjust, setAdjust] = useState('')
    const [dcText, setDcText] = useState('')
    const [secretPick, setSecretPick] = useState<boolean | null>(null)
    const secret = !initiative && (secretPick ?? !!action?.secret)
    const [guideMode, setGuideMode] = useState<GuideMode>(() => guideDefault(actions.guide))
    const [others, setOthers] = useState(false)
    const [picked, setPicked] = useState(() => last.filter(id => actions.targets.some(t => t.id === id && t.foe)))

    const extra = /^[+-]?\d{1,2}$/.test(adjust) ? Number(adjust) : 0
    const dc = /^\d{1,3}$/.test(dcText) ? Number(dcText) : undefined
    const built = buildCheck(stat, action, mods?.total[stat.target] ?? 0, map, extra)
    // Guide the Timeline vale para perícia; Percepção, salvaguarda e iniciativa ficam de fora. Em segredo, a mesa não veria o gasto.
    const guide = stat.save || stat.id === 'perception' || initiative || secret ? undefined : actions.guide
    const check: MonsterCheck = {
        stat: stat.label, ...built, ...(secret ? { secret: true } : {}),
        ...(action?.attack && map ? { sub: tr(`${map + 1}º ataque`, `${map === 1 ? '2nd' : '3rd'} attack`) } : {}),
    }
    const defense = actions.started ? action?.defense : undefined
    const result = action ? actionResult(action.id, monster) : {}
    const run = (ids: string[]) => {
        const mode = guide && guideMode
        if (ids.length && action && defense) {
            actions.effect(ids, { name: action.label, notes: [], outcomes: result.outcomes, texts: result.texts, check: { ...check, defense, self: result.self } }, mode)
            onLast(ids)
        } else actions.check({ ...check, title: initiative ? tr('Iniciativa', 'Initiative') : action?.label ?? stat.label,
            ...(initiative ? { initiative: true } : dc !== undefined && !defense ? { dc } : {}), ...(stat.save ? { save: stat.save } : {}) }, mode)
        onClose()
    }
    const pickStat = (id: string) => { setStatId(id); setActionId(firstOf(id)); setMap(0); setSecretPick(null) }

    const targets = actions.targets.filter(t => t.foe || others || picked.includes(t.id))
    const single = !action?.many
    const cost = (n: number) => n ? tr(` · ${n} ${n > 1 ? 'ações' : 'ação'}`, ` · ${n} ${n > 1 ? 'actions' : 'action'}`) : ''

    return (
        <Dialog open transitionDuration={reduced ? 0 : undefined} onClose={onClose} fullWidth maxWidth="sm" PaperProps={{ sx: { containerType: 'inline-size', maxWidth: 520, m: 1.5, width: 'calc(100% - 24px)' } }}>
            <BackstageDialogTitle art="creature">
                <Typography component="span" variant="overline" sx={{ display: 'block', color: gold.bright, lineHeight: 1.4 }}>
                    {monster.source.name}
                </Typography>
                {action ? `${action.label} · ${stat.label}` : initiative ? `${tr('Iniciativa', 'Initiative')} · ${stat.label}` : stat.label}
            </BackstageDialogTitle>
            <DialogContent sx={{ px: { xs: 1.75, sm: 2.5 }, pt: 1 }}>
                <Stack spacing={2}>
                    <Typography aria-live="polite" sx={{ overflowWrap: 'anywhere', color: greenInk.main, fontWeight: 700,
                        px: 1.5, py: 1, borderLeft: '3px solid ' + gold.main, bgcolor: parchment.page }}>
                        d20 {signed(built.mod)}{defense ? tr(` contra a CD de ${defenseName(defense)}`, ` against ${defenseName(defense)} DC`) : ''}
                        {built.parts.length > 1 && <Typography component="span" variant="body2" sx={{ display: 'block' }}>
                            {built.parts.map(p => `${p.label} ${signed(p.value)}`).join(' · ')}
                        </Typography>}
                    </Typography>

                    <Box sx={{ display: 'grid', gap: 1.5, gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))' }}>
                        <TextField select size="small" label={tr('Teste', 'Check')} value={statId} onChange={e => pickStat(e.target.value)}>
                            {stats.map(s => <MenuItem key={s.id} value={s.id}>{s.label} {signed(s.bonus)}{s.untrained ? tr(' (sem treino)', ' (untrained)') : ''}</MenuItem>)}
                        </TextField>
                        {!stat.save && <TextField select size="small" label={tr('Para quê', 'What for')} value={actionId}
                            onChange={e => { setActionId(e.target.value); setMap(0); setSecretPick(null) }} slotProps={{ select: { displayEmpty: true }, inputLabel: { shrink: true } }}>
                            <MenuItem value="">{tr('Só o teste', 'Just the check')}</MenuItem>
                            <MenuItem value="initiative">{tr('Iniciativa', 'Initiative')}</MenuItem>
                            {list.map(a => <MenuItem key={a.id} value={a.id}>{a.label}{cost(a.actions)}</MenuItem>)}
                        </TextField>}
                    </Box>

                    {action?.attack && <Choice label={tr('Ataque', 'Attack')} value={map} onChange={setMap}
                        options={[0, 1, 2].map(n => [n, `${tr(`${n + 1}º`, ['1st', '2nd', '3rd'][n])}${n ? ` (−${n * 5})` : ''}`])} />}
                    {guide && <GuideChoice guide={guide} value={guideMode} onChange={setGuideMode} />}

                    {defense && <Stack spacing={0.75}>
                        <TargetGrid targets={targets} selected={single ? [] : picked} instant={single}
                            label={single ? tr('Toque para rolar', 'Tap to roll') : tr('Alvos', 'Targets')}
                            onPick={id => single ? run([id]) : setPicked(prev => prev.includes(id) ? prev.filter(v => v !== id) : [...prev, id])} />
                        {!others && actions.targets.some(t => !t.foe) && <Button size="small" onClick={() => setOthers(true)}>
                            {tr('Mostrar os outros combatentes', 'Show the other combatants')}
                        </Button>}
                    </Stack>}
                    <Stack direction="row" sx={{ flexWrap: 'wrap', gap: 1.5 }}>
                        <TextField size="small" label={tr('Ajuste', 'Adjustment')} placeholder="+2" value={adjust} sx={{ width: 112 }}
                            onChange={e => setAdjust(e.target.value.replace('−', '-').replace(/[^\d+-]/g, '').slice(0, 3))} />
                        {!defense && !initiative && <TextField size="small" label={tr('CD (só você vê)', 'DC (only you see)')} value={dcText} inputMode="numeric" sx={{ width: 150 }}
                            onChange={e => setDcText(e.target.value.replace(/\D/g, '').slice(0, 3))} />}
                    </Stack>
                    {!initiative && <Choice label={tr('Quem vê a rolagem', 'Who sees the roll')} value={secret ? 1 : 0} onChange={n => setSecretPick(!!n)}
                        options={[[0, tr('A mesa', 'The table')], [1, tr('Só eu', 'Only me')]]} />}
                    {(result.outcomes || result.texts) && <Stack spacing={0.25}>
                        {DEGREES.flatMap(d => {
                            const label = OUTCOME_LABELS[d]
                            const text = [effectSummary(result.outcomes?.[d] ? { [d]: result.outcomes[d] } : null, false)[0]?.[1], result.texts?.[d]].filter(Boolean).join('. ')
                            return text ? [<Typography key={d} variant="body2" sx={{ overflowWrap: 'anywhere' }}><b>{label}:</b> {text}</Typography>] : []
                        })}
                    </Stack>}
                </Stack>
            </DialogContent>
            <DialogActions sx={{ flexWrap: 'wrap', gap: 0.5, borderTop: '1px solid ' + gold.main + '55' }}>
                <Button color="inherit" onClick={onClose}>{tr('Cancelar', 'Cancel')}</Button>
                {defense && <Button onClick={() => run([])}>{tr('Rolar sem alvo', 'Roll with no target')}</Button>}
                {defense ? !single && <Button variant="contained" disabled={!picked.length} onClick={() => run(picked)}>{tr('Rolar', 'Roll')} · {picked.length}</Button>
                    : <Button variant="contained" onClick={() => run([])}>{initiative ? tr('Rolar iniciativa', 'Roll initiative') : tr('Rolar', 'Roll')}</Button>}
            </DialogActions>
        </Dialog>
    )
}
