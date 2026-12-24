import { useState } from 'react'
import {
    Box, Button, Dialog, DialogActions, DialogContent, Stack, TextField, Typography, useMediaQuery, useTheme,
} from '@mui/material'
import { BackstageDialogTitle } from '../../../components/Backstage'
import { CombatChoice, TargetPortrait } from '../../../components/CombatChoices'
import { useReducedMotion } from '../../../motion/motion'
import { displayFont, gold, greenInk, ink, parchment, rule } from '../../../theme'
import type { TokenFit } from '../../battle-map/tokenFit'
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
export function HealTargetsDialog({ proposal, open, onClose, targets, portraitOf, onApply }: {
    proposal: DamageProposal; open: boolean; onClose: () => void; targets: CombatantView[]
    /** O retrato do alvo, no enquadramento do tabuleiro. */
    portraitOf: (view: CombatantView) => { token?: string; fit?: TokenFit }
    onApply: (entries: DamageEntry[], summary: Array<{ id: string; degree?: Degree; damage: number; healed?: number }>) => void
}) {
    const fullScreen = useMediaQuery(useTheme().breakpoints.down('sm'))
    const reduced = useReducedMotion()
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
        const breakdown = computeDamage({ amount: branch.damage, type, outcome: degree === 'fail' && adjusted?.half ? 'success' : degree ?? 'none' }, view.defense)
        const healed = action === 'heal' ? Math.max(0, Math.min(branch.heal, view.maxHp - view.current)) : 0
        return { view, id, action, bonus, die: check.die ?? '', check, adjusted, degree, breakdown, healed,
            damage: action === 'damage' && degree ? breakdown.final : 0, ready: action !== 'damage' || !!degree }
    })
    const harmed = rows.filter(r => r.action === 'damage')
    const ready = rows.length > 0 && rows.every(r => r.ready)
    const update = (id: string, patch: { die?: string; bonus?: string; override?: Degree }) =>
        setChecks(prev => ({ ...prev, [id]: { ...prev[id], override: undefined, ...patch } }))

    return <Dialog open={open} onClose={onClose} fullScreen={fullScreen} maxWidth="sm" fullWidth transitionDuration={reduced ? 0 : undefined}>
        <BackstageDialogTitle art="deity">
            <Typography component="span" variant="overline" sx={{ display: 'block', color: gold.bright, lineHeight: 1.4 }}>{proposal.by}</Typography>
            {proposal.title || tr('Curar ou ferir', 'Heal or harm')}
        </BackstageDialogTitle>
        <DialogContent sx={{ px: { xs: 1.75, sm: 2.5 }, pt: 1 }}>
            <Typography sx={{ mb: 2, px: 1.5, py: 1, borderLeft: '3px solid ' + gold.main, bgcolor: parchment.page, color: greenInk.main, fontWeight: 700, overflowWrap: 'anywhere' }}>
                {tr(`Cura ${branch.heal}`, `Heals ${branch.heal}`)}
                {branch.damage > 0 && tr(` · fere ${branch.damage} de ${damageTypeLabel(type).toLowerCase()}`, ` · deals ${branch.damage} ${damageTypeLabel(type).toLowerCase()}`)}
            </Typography>
            {harmed.length > 0 && <Stack direction="row" spacing={1} sx={{ mb: 1.5 }}>
                <TextField size="small" label={tr('CD de Fortitude', 'Fortitude DC')} value={dc} sx={{ width: 130 }}
                    inputProps={{ inputMode: 'numeric', maxLength: 3 }} onChange={e => setDc(e.target.value.replace(/\D/g, ''))} />
                <Button variant="contained" sx={{ flex: 1 }} onClick={() => harmed.forEach(r => update(r.id, { die: String(1 + Math.floor(Math.random() * 20)) }))}>
                    {tr('Rolar salvaguardas', 'Roll saves')}
                </Button>
            </Stack>}
            <Stack spacing={1}>
                {rows.map(({ view, id, action, bonus, die, adjusted, degree, breakdown, healed }) =>
                    <Box key={id} sx={{ p: 1.5, borderRadius: 3, border: `1px solid ${rule}`, bgcolor: parchment.page }}>
                        <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1.25, mb: 1.25 }}>
                            <TargetPortrait name={view.combatant.name} {...portraitOf(view)} />
                            <Box sx={{ flex: '1 1 100px', overflowWrap: 'anywhere', fontFamily: displayFont, fontWeight: 700 }}>{view.combatant.name}</Box>
                            <Box sx={{ fontWeight: 700 }}>{view.current} → {action === 'heal' ? view.current + healed : action === 'damage' ? degree ? breakdown.currentAfter : '—' : view.current}</Box>
                        </Box>
                        <CombatChoice label={tr('O que acontece', 'What happens')} value={action}
                            onChange={v => setActions(prev => ({ ...prev, [id]: v }))}
                            options={(['heal', 'damage', 'none'] as const).filter(a => a !== 'damage' || branch.damage > 0).map(a => [a, FULL[a]])} />
                        {action === 'damage' && <>
                            <Box sx={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1.4fr)', gap: 1, mt: 1.5 }}>
                                <TextField size="small" label="d20" value={die} inputProps={{ inputMode: 'numeric', maxLength: 2 }}
                                    onChange={e => update(id, { die: e.target.value.replace(/\D/g, '') })} />
                                <TextField size="small" label={tr('Bônus total', 'Total modifier')} value={bonus}
                                    onChange={e => { if (/^[+-]?\d{0,3}$/.test(e.target.value)) update(id, { bonus: e.target.value }) }} />
                            </Box>
                            <Box sx={{ mt: 1.25 }}><CombatChoice<Degree | ''> label={tr('Grau', 'Degree')} value={degree ?? ''} columns={2}
                                onChange={d => update(id, { override: !d || d === adjusted?.degree ? undefined : d })}
                                options={(['critFail', 'fail', 'success', 'critSuccess'] as const).map(d => [d, OUTCOME_LABELS[d]])} /></Box>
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
        <DialogActions sx={{ px: { xs: 1.75, sm: 2.5 }, py: 1.5, borderTop: '1px solid ' + gold.main + '55' }}>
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
