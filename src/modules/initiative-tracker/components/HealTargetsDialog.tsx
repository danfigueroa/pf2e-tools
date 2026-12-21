import FavoriteMark from '@mui/icons-material/Favorite'
import { useState } from 'react'
import {
    Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, MenuItem, Stack, TextField, ToggleButton, ToggleButtonGroup,
    Typography, useMediaQuery, useTheme,
} from '@mui/material'
import { greenInk, ink } from '../../../theme'
import { tr } from '../../../i18n'
import { computeDamage, describeDamage, OUTCOME_LABELS } from '../damage'
import type { DamageEntry } from '../damagePlan'
import { damageTypeLabel } from '../defenses'
import { healDefault, type HealAction } from '../healTargets'
import type { DamageProposal } from '../monsterAttack'
import { degreeOfSuccess, type Degree } from '../resolution'
import { adjustSaveDegree, defenderUpgrades } from '../saveUpgrades'
import type { CombatantView } from '../types'

const integer = (v: string) => /^[+-]?\d+$/.test(v) ? Number(v) : NaN
const FULL: Record<HealAction, string> = { heal: tr('Curar', 'Heal'), damage: tr('Ferir', 'Harm'), none: tr('Nada', 'Nothing') }

/**
 * Heal, Harm, Lay on Hands: cada alvo é curado, ferido (Fortitude básica) ou ignorado. O padrão vem dos traços da
 * criatura; quem está disposto a receber a cura, e quem o mestre não quer atingir, é decisão dele.
 */
export function HealTargetsDialog({ proposal, open, onClose, targets, onApply }: {
    proposal: DamageProposal; open: boolean; onClose: () => void; targets: CombatantView[]
    onApply: (entries: DamageEntry[], summary: Array<{ id: string; degree?: Degree; damage: number; healed?: number }>) => void
}) {
    const fullScreen = useMediaQuery(useTheme().breakpoints.down('sm'))
    const branch = proposal.targeting!.heal!
    const type = branch.type ?? 'untyped'
    const [actions, setActions] = useState<Record<string, HealAction>>({})
    const [checks, setChecks] = useState<Record<string, { die?: string; bonus?: string; override?: Degree }>>({})
    const [dc, setDc] = useState(proposal.targeting?.dc ? String(proposal.targeting.dc) : '')

    const rows = targets.map(view => {
        const id = view.combatant.id
        const action = actions[id] ?? healDefault(view.combatant, branch)
        const base = view.combatant.saves?.fortitude
        const check = checks[id] ?? {}
        const bonus = check.bonus ?? (base == null ? '' : String(base + view.mods.total.fortitude))
        const die = integer(check.die ?? '')
        const rolled = action === 'damage' ? degreeOfSuccess(die, die + integer(bonus), integer(dc)) : null
        const adjusted = rolled && adjustSaveDegree(rolled, 'fortitude', defenderUpgrades(view.combatant), view.combatant.kind === 'pc')
        const degree = check.override ?? (adjusted ? adjusted.degree : undefined)
        const breakdown = computeDamage({ amount: branch.damage, type, outcome: degree ?? 'none' }, view.defense)
        const healed = action === 'heal' ? Math.max(0, Math.min(branch.heal, view.maxHp - view.current)) : 0
        return { view, id, action, bonus, die: check.die ?? '', check, adjusted, degree, breakdown, healed,
            damage: action === 'damage' && degree ? breakdown.final : 0, ready: action !== 'damage' || !!degree }
    })
    const harmed = rows.filter(r => r.action === 'damage')
    const ready = rows.length > 0 && rows.every(r => r.ready)
    const update = (id: string, patch: { die?: string; bonus?: string; override?: Degree }) =>
        setChecks(prev => ({ ...prev, [id]: { ...prev[id], override: undefined, ...patch } }))

    return <Dialog open={open} onClose={onClose} fullScreen={fullScreen} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ fontWeight: 700 }}><FavoriteMark sx={{ verticalAlign: 'middle', mr: 1 }} />{tr('Curar ou ferir', 'Heal or harm')}</DialogTitle>
        <DialogContent dividers sx={{ px: { xs: 1.5, sm: 3 } }}>
            <Typography sx={{ mb: 1.5, overflowWrap: 'anywhere' }}>
                {proposal.by} · {proposal.title} · {tr(`cura ${branch.heal}`, `heals ${branch.heal}`)}
                {branch.damage > 0 && tr(` · fere ${branch.damage} de ${damageTypeLabel(type).toLowerCase()}`, ` · deals ${branch.damage} ${damageTypeLabel(type).toLowerCase()}`)}
            </Typography>
            {harmed.length > 0 && <Stack direction="row" spacing={1} sx={{ mb: 1.5 }}>
                <TextField size="small" label={tr('CD de Fortitude', 'Fortitude DC')} value={dc} sx={{ width: 130 }}
                    inputProps={{ inputMode: 'numeric', maxLength: 3 }} onChange={e => setDc(e.target.value.replace(/\D/g, ''))} />
                <Button variant="outlined" onClick={() => harmed.forEach(r => update(r.id, { die: String(1 + Math.floor(Math.random() * 20)) }))}>
                    {tr('Rolar salvaguardas', 'Roll saves')}
                </Button>
            </Stack>}
            <Stack spacing={1}>
                {rows.map(({ view, id, action, bonus, die, check, adjusted, degree, breakdown, healed }) =>
                    <Box key={id} sx={{ px: 1.5, py: 1, borderRadius: 3, bgcolor: greenInk.mid + '15' }}>
                        <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1 }}>
                            <Box sx={{ flex: '1 1 120px', overflowWrap: 'anywhere', fontWeight: 600 }}>{view.combatant.name}</Box>
                            <Box sx={{ fontWeight: 700 }}>{view.current} → {action === 'heal' ? view.current + healed : action === 'damage' ? degree ? breakdown.currentAfter : '—' : view.current}</Box>
                        </Box>
                        <ToggleButtonGroup exclusive fullWidth size="small" value={action} sx={{ my: 1 }} aria-label={view.combatant.name}
                            onChange={(_, v: HealAction | null) => v && setActions(prev => ({ ...prev, [id]: v }))}>
                            {(['heal', 'damage', 'none'] as const).map(a => <ToggleButton key={a} value={a} disabled={a === 'damage' && !branch.damage}>{FULL[a]}</ToggleButton>)}
                        </ToggleButtonGroup>
                        {action === 'damage' && <>
                            <Box sx={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1.4fr)', gap: 1 }}>
                                <TextField size="small" label="d20" value={die} inputProps={{ inputMode: 'numeric', maxLength: 2 }}
                                    onChange={e => update(id, { die: e.target.value.replace(/\D/g, '') })} />
                                <TextField size="small" label={tr('Bônus total', 'Total modifier')} value={bonus}
                                    onChange={e => { if (/^[+-]?\d{0,3}$/.test(e.target.value)) update(id, { bonus: e.target.value }) }} />
                                <TextField select size="small" label={tr('Grau', 'Degree')} value={check.override ?? ''} sx={{ gridColumn: '1 / -1' }}
                                    SelectProps={{ displayEmpty: true }} InputLabelProps={{ shrink: true }}
                                    onChange={e => update(id, { override: (e.target.value || undefined) as Degree | undefined })}>
                                    <MenuItem value="">{adjusted ? OUTCOME_LABELS[adjusted.degree] : '—'}</MenuItem>
                                    {(['critFail', 'fail', 'success', 'critSuccess'] as const).map(d => <MenuItem key={d} value={d}>{OUTCOME_LABELS[d]}</MenuItem>)}
                                </TextField>
                            </Box>
                            {adjusted?.review && <Typography variant="caption" color="warning.main" sx={{ display: 'block' }}>
                                {adjusted.review === 'features' ? tr('Confira Evasion e afins na ficha.', 'Check Evasion and similar features on the sheet.')
                                    : tr(`${adjusted.review} muda esta salvaguarda: confira o grau.`, `${adjusted.review} changes this save: check the degree.`)}
                            </Typography>}
                            {degree && <Typography variant="caption" sx={{ color: ink.secondary, display: 'block', mt: 0.5 }}>
                                {describeDamage(breakdown, damageTypeLabel(type).toLowerCase())}
                            </Typography>}
                        </>}
                    </Box>)}
            </Stack>
            <Typography variant="caption" sx={{ color: ink.secondary, display: 'block', mt: 1.5 }}>
                {tr('A cura exige um alvo disposto. Efeitos extras (bônus na CA, fim de dano persistente) ficam à parte.',
                    'Healing requires a willing target. Extra effects (AC bonus, ending persistent damage) are handled separately.')}
            </Typography>
        </DialogContent>
        <DialogActions sx={{ px: { xs: 1.5, sm: 3 } }}>
            <Button onClick={onClose}>{tr('Cancelar', 'Cancel')}</Button>
            <Button variant="contained" disabled={!ready} onClick={() => {
                onApply(rows.flatMap((r): DamageEntry[] => r.healed > 0 ? [{ view: r.view, amount: 0, heal: r.healed }]
                    : r.damage > 0 ? [{ view: r.view, amount: r.damage }] : []),
                rows.filter(r => r.action !== 'none').map(r => ({ id: r.id, degree: r.action === 'damage' ? r.degree : undefined, damage: r.damage,
                    ...(r.action === 'heal' ? { healed: r.healed } : {}) })))
                onClose()
            }}>{tr('Aplicar', 'Apply')}</Button>
        </DialogActions>
    </Dialog>
}
