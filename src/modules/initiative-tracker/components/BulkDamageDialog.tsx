import type { DamageProposal } from '../monsterAttack'
import LocalFireDepartmentMark from '@mui/icons-material/LocalFireDepartment'
import { useTargetChecks } from './useTargetChecks'
import { useEffect, useState } from 'react'
import { fetchBlocksFor, requestBlock } from '../../../services/combatBlocks'
import { onSaveActivity } from '../../../services/combatSaves'
import { applyKey } from '../damagePlan'
import {
    Box,
    Button,
    Checkbox,
    Chip,
    Dialog,
    DialogActions,
    DialogContent,
    DialogTitle,
    Divider,
    FormControlLabel,
    MenuItem,
    Stack,
    TextField,
    ToggleButton,
    ToggleButtonGroup,
    Tooltip,
    Typography,
    useMediaQuery,
    useTheme,
} from '@mui/material'
import { gold, HP_COLOR, rule, ink, parchment, SHIELD_COLOR, HP_HOVER } from '../../../theme'
import { BLOCKABLE_TYPES, isBroken } from '../../character-viewer/shield'
import { DAMAGE_TYPES, damageTypeLabel } from '../defenses'
import { chainReach, immediateParts, typedParts, uniformType, type Degree } from '../resolution'
import { computeDamage, describeDamage, scaleParts, OUTCOME_LABELS, type SaveOutcome } from '../damage'
import type { CombatantView } from '../types'
import type { DamageEntry } from '../damagePlan'
import { critPersistentFor } from '../persistentDamage'
import { tr } from '../../../i18n'

interface Props {
    proposal?: DamageProposal
    open: boolean
    onClose: () => void
    targets: CombatantView[]
    /**
     * `blockFrom` é o dano ANTES do escudo, quando o alvo bloqueou — quem aplica
     * refaz a conta do bloqueio (`view.blockDamage`) para gastar o escudo junto.
     * `destructive` é o Destructive Block.
     */
    onApply: (entries: DamageEntry[],
        /** Todos os alvos, inclusive os que não tomaram dano: o grau e o dano aplicado, para o resultado público. */
        summary: Array<{ id: string; degree?: Degree; damage: number }>) => void
}

/** Botões curtos: no celular "Sucesso crítico" não cabe em quatro colunas. */
const OUTCOME_SHORT: Record<SaveOutcome, string> = {
    critFail: tr('Falha cr.', 'Crit fail'),
    fail: tr('Falha', 'Failure'),
    success: tr('Sucesso', 'Success'),
    critSuccess: tr('Suc. cr.', 'Crit success'),
    none: tr('Direto', 'Direct'),
}

const OUTCOME_ORDER: SaveOutcome[] = ['critFail', 'fail', 'success', 'critSuccess']

/**
 * Dano em área do PF2e: um valor de dano só, e cada alvo com o seu resultado de
 * salvaguarda. A prévia por alvo mostra a conta inteira antes de aplicar —
 * resistência, fraqueza e absorção por PV temporários — porque errar a conta
 * de um fireball em quatro alvos é caro de desfazer sem log.
 */
export const BulkDamageDialog = ({ open, onClose, targets: chosen, onApply, proposal }: Props) => {
    // Cadeia: os cartões seguem a ordem dos saltos, não a da iniciativa.
    const jumps = proposal?.targeting?.chain ? proposal.targeting.ids : null
    const targets = jumps ? [...chosen].sort((a, b) => jumps.indexOf(a.combatant.id) - jumps.indexOf(b.combatant.id)) : chosen
    const theme = useTheme()
    const fullScreen = useMediaQuery(theme.breakpoints.down('sm'))

    // Vários tipos no mesmo efeito: a primeira linha é `amount`/`type`, as outras ficam em `extra`.
    const mixed = proposal ? typedParts(proposal) : null
    const [amount, setAmount] = useState(mixed ? String(mixed[0].amount) : proposal?.damage ? String(proposal.damage.total) : '')
    const [extra, setExtra] = useState<Array<{ amount: string; type: string }>>(() => mixed?.slice(1).map(p => ({ amount: String(p.amount), type: p.type })) ?? [])
    /** Parcelas que NÃO atingem o alvo (Falling Stars: quem está fora do centro; extra só contra certo traço). */
    const [spared, setSpared] = useState<Record<string, number[]>>({})
    const [type, setType] = useState<string>(mixed?.[0].type ?? proposal?.damageType ?? DAMAGE_TYPES.find(t => proposal && t === uniformType(proposal)) ?? (proposal && immediateParts(proposal)[0]?.type) ?? 'untyped')
    const [defaultOutcome, setDefaultOutcome] = useState<SaveOutcome>('none')
    const [outcomes, setOutcomes] = useState<Record<string, SaveOutcome>>({})
    const [blocks, setBlocks] = useState<Record<string, boolean>>({})
    // Bloqueio perguntado ao dono da ficha: a primeira resposta (dele ou do mestre, por aqui) vale.
    const [asked, setAsked] = useState<Record<string, 'waiting' | 'failed'>>({})
    const askKey = proposal ? applyKey(proposal.id) : null
    const waiting = Object.values(asked).includes('waiting')
    useEffect(() => {
        if (!open || !askKey || !waiting) return
        let cancelled = false
        const read = () => void fetchBlocksFor(askKey).then(list => {
            if (cancelled || !list) return
            const answered = list.filter(b => b.answer)
            if (!answered.length) return
            setBlocks(prev => ({ ...prev, ...Object.fromEntries(answered.map(b => [b.target_id, b.answer === 'block'])) }))
            setAsked(prev => Object.fromEntries(Object.entries(prev).filter(([id]) => !answered.some(b => b.target_id === id))))
        })
        const stop = onSaveActivity(read)
        const timer = window.setInterval(read, 3000)
        return () => { cancelled = true; stop(); window.clearInterval(timer) }
    }, [open, askKey, waiting])
    /** Persistente do crítico que o mestre tirou de um alvo (`alvo/posição`). */
    const [cleared, setCleared] = useState<Record<string, boolean>>({})
    const [destroys, setDestroys] = useState<Record<string, boolean>>({})

    const parts = [{ amount, type }, ...extra].map(p => ({ type: p.type, amount: parseInt(p.amount, 10) }))
    const value = parts.reduce((n, p) => n + p.amount, 0)
    const valid = parts.every(p => Number.isSafeInteger(p.amount) && p.amount >= 0) && value > 0
    const typeLabel = [...new Set(parts.map(p => damageTypeLabel(p.type).toLowerCase()))].join(' + ')
    const setPart = (i: number, patch: { amount?: string; type?: string }) => {
        if (patch.type !== undefined) { setBlocks({}); setDestroys({}) }
        if (i > 0) { setExtra(prev => prev.map((p, j) => (j === i - 1 ? { ...p, ...patch } : p))); return }
        if (patch.amount !== undefined) setAmount(patch.amount)
        if (patch.type !== undefined) setType(patch.type)
    }

    const checks = useTargetChecks(targets, v => { setAmount(v); setExtra([]); setSpared({}) }, proposal)
    // A salvaguarda básica não é um ataque. Sem tipo só vale como atalho no modo manual.
    const physical = (list: typeof parts) => list.some(p => BLOCKABLE_TYPES.has(p.type) && (checks.manual || (checks.attack && p.type !== 'untyped')))
    const all = targets.map((view) => {
        const mine = parts.filter((_, i) => !spared[view.combatant.id]?.includes(i))
        const sum = valid ? mine.reduce((n, p) => n + p.amount, 0) : 0
        const blockable = physical(mine)
        const result = checks.resolve(view, sum)
        const dealt = result?.amount ?? sum
        const outcome = result?.outcome ?? outcomes[view.combatant.id] ?? defaultOutcome
        const blocking = blockable && !!view.shield?.canBlock && !!blocks[view.combatant.id]
        const destructive = blocking && !!view.shield?.stats.destructive && !!destroys[view.combatant.id]
        const breakdown = computeDamage(
            {
                amount: dealt,
                type: mine[0]?.type ?? type,
                parts: valid && mine.length > 1 ? scaleParts(mine, dealt) : undefined,
                outcome,
                blockHardness: blocking ? view.shield!.stats.hardness : null,
                blockDestructive: destructive,
            },
            view.defense,
        )
        const needsDecision = checks.attack && blockable && view.shield?.canBlock
            && breakdown.afterMultiplier > 0 && breakdown.final + breakdown.blocked > 0
            && blocks[view.combatant.id] === undefined
        const lasting = checks.attack && result?.degree === 'critSuccess' && breakdown.final > 0
            ? critPersistentFor(proposal?.damage?.crit?.persistent, view) : []
        return { view, outcome, breakdown, blocking, destructive, result, needsDecision, blockable, lasting }
    })
    // Depois de um sucesso crítico a cadeia acaba: os seguintes não rolam, não sofrem dano nem entram no resultado.
    const rows = jumps ? all.slice(0, chainReach(all.map(r => r.result?.degree))) : all
    const matches = !proposal || (proposal.targeting?.ids.length === targets.length
        && targets.every(t => proposal.targeting?.ids.includes(t.combatant.id)))
    const ready = matches && valid && rows.length > 0 && rows.every(r => !r.needsDecision && (r.result?.ready ?? true))

    const total = rows.reduce((sum, r) => sum + r.breakdown.final, 0)

    const reset = () => {
        checks.reset()
        setAmount('')
        setExtra([])
        setSpared({})
        setType('untyped')
        setDefaultOutcome('none')
        setOutcomes({})
        setBlocks({})
        setAsked({})
        setDestroys({})
        setCleared({})
    }

    const handleApply = () => {
        if (!ready) return
        onApply(rows.filter(r => r.breakdown.final + r.breakdown.blocked > 0).map((r) => ({
            view: r.view,
            amount: r.breakdown.final,
            blockFrom: r.blocking ? r.breakdown.final + r.breakdown.blocked : undefined,
            destructive: r.destructive,
            persistent: r.lasting.filter((_, i) => !cleared[`${r.view.combatant.id}/${i}`]),
        })), rows.map(r => ({ id: r.view.combatant.id, degree: r.result?.degree, damage: r.breakdown.final })))
        reset()
        onClose()
    }

    return (
        <Dialog open={open} onClose={() => { reset(); onClose() }} fullScreen={fullScreen} maxWidth="sm" fullWidth>
            <DialogTitle sx={{ fontWeight: 700 }}><LocalFireDepartmentMark sx={{ verticalAlign: 'middle', mr: 1 }} />{tr('Aplicar dano', 'Apply damage')}</DialogTitle>

            <DialogContent dividers sx={{ px: { xs: 1.5, sm: 3 } }}>
                {[{ amount, type }, ...extra].map((part, i) => <Stack key={i} direction="row" spacing={1.5} sx={{ mb: i === extra.length ? 1 : 1.5 }}>
                    <TextField
                        autoFocus={!fullScreen && i === 0}
                        label={tr("Dano", 'Damage')}
                        value={part.amount}
                        onChange={(e) => setPart(i, { amount: e.target.value.replace(/\D/g, '') })}
                        inputProps={{ inputMode: 'numeric', maxLength: 6 }}
                        sx={{ width: 110 }}
                    />
                    <TextField
                        select
                        label={tr("Tipo", 'Type')}
                        value={part.type}
                        onChange={(e) => setPart(i, { type: e.target.value })}
                        sx={{ flex: 1, minWidth: 0 }}
                    >
                        {DAMAGE_TYPES.map((t) => (
                            <MenuItem key={t} value={t}>{damageTypeLabel(t)}</MenuItem>
                        ))}
                    </TextField>
                    {i > 0 && <Button aria-label={tr('Remover parcela', 'Remove part')} sx={{ minWidth: 40, px: 0 }}
                        onClick={() => { setExtra(prev => prev.filter((_, j) => j !== i - 1)); setSpared({}) }}>×</Button>}
                </Stack>)}
                {extra.length < 7 && <Button size="small" sx={{ mb: 1.5 }} onClick={() => setExtra(prev => [...prev, { amount: '', type: 'untyped' }])}>
                    {tr('Somar outro tipo de dano', 'Add another damage type')}
                </Button>}

                {proposal && <Typography sx={{ mb: 2, overflowWrap: 'anywhere' }}>
                    {proposal.by} · {proposal.title} · {proposal.damage?.parts.map(p => p.label).join(' + ')} · {proposal.sub}
                    {!matches && tr(' Alvos alterados. Reabra a ação.', ' Targets changed. Reopen the action.')}
                </Typography>}
                {jumps && <Typography variant="body2" sx={{ mb: 2, overflowWrap: 'anywhere' }}>
                    {tr('Cadeia: ', 'Chain: ')}{targets.map(t => t.combatant.name).join(' → ')}
                    {rows.length < all.length && tr(`. Encerrada em ${rows[rows.length - 1].view.combatant.name}, que teve sucesso crítico.`,
                        `. Ended at ${rows[rows.length - 1].view.combatant.name}, who critically succeeded.`)}
                </Typography>}
                {checks.controls}
                {checks.manual && <>
                <Typography variant="overline" sx={{ color: ink.secondary }}>
                    {tr('Resultado para todos', 'Result for everyone')}</Typography>
                <ToggleButtonGroup
                    exclusive
                    fullWidth
                    size="small"
                    value={defaultOutcome}
                    onChange={(_, v: SaveOutcome | null) => {
                        if (!v) return
                        setDefaultOutcome(v)
                        setOutcomes({})
                    }}
                    sx={{ mb: 1 }}
                >
                    <ToggleButton value="none" aria-label={OUTCOME_LABELS.none}>{tr('Direto', 'Direct')}</ToggleButton>
                    {OUTCOME_ORDER.map((o) => (
                        <ToggleButton key={o} value={o} aria-label={OUTCOME_LABELS[o]}>
                            {OUTCOME_SHORT[o]}
                        </ToggleButton>
                    ))}
                </ToggleButtonGroup>

                </>}
                <Divider sx={{ my: 1.5 }} />

                <Stack spacing={1}>
                    {rows.map(({ view, outcome, breakdown, blocking, destructive, result, needsDecision, blockable, lasting }) => (
                        <Box
                            key={view.combatant.id}
                            sx={{
                                p: 1.25, borderRadius: 3, border: `1px solid ${rule}`,
                                borderLeft: `4px solid ${breakdown.final > 0 ? HP_COLOR : gold.main}`,
                                backgroundColor: parchment.sunken,
                            }}
                        >
                            <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 0.5 }}>
                                <Typography sx={{ fontWeight: 700, flex: 1, minWidth: 0, overflowWrap: 'anywhere' }}>
                                    {view.combatant.name}
                                </Typography>
                                <Tooltip title={describeDamage(breakdown, typeLabel)}>
                                    <Typography
                                        sx={{ fontWeight: 700, color: breakdown.final > 0 ? HP_COLOR : ink.disabled }}
                                    >
                                        −{view.current - breakdown.currentAfter} {tr('PV', 'HP')}</Typography>
                                </Tooltip>
                                <Typography variant="caption" sx={{ color: ink.secondary, whiteSpace: 'nowrap' }}>
                                    {view.current} → {breakdown.currentAfter}
                                </Typography>
                            </Stack>

                            {parts.length > 1 && !checks.attack && <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.75, my: 0.75 }}
                                role="group" aria-label={tr('Parcelas que atingem este alvo', 'Parts that hit this target')}>
                                {parts.map((p, i) => {
                                    const off = spared[view.combatant.id]?.includes(i) ?? false
                                    return <Chip key={i} size="small" aria-pressed={!off} color={off ? 'default' : 'primary'} variant={off ? 'outlined' : 'filled'}
                                        label={`${Number.isFinite(p.amount) ? p.amount : '—'} ${damageTypeLabel(p.type).toLowerCase()}`} sx={{ minHeight: 32 }}
                                        onClick={() => setSpared(prev => {
                                            const old = prev[view.combatant.id] ?? []
                                            return { ...prev, [view.combatant.id]: off ? old.filter(x => x !== i) : [...old, i] }
                                        })} />
                                })}
                            </Box>}
                            {result ? result.fields : <ToggleButtonGroup
                                exclusive
                                fullWidth
                                size="small"
                                value={outcome}
                                onChange={(_, v: SaveOutcome | null) =>
                                    v && setOutcomes((prev) => ({ ...prev, [view.combatant.id]: v }))
                                }
                            >
                                <ToggleButton value="none" aria-label={OUTCOME_LABELS.none} sx={{ fontSize: '0.7rem', py: 0.25 }}>
                                    {tr('Direto', 'Direct')}</ToggleButton>
                                {OUTCOME_ORDER.map((o) => (
                                    <ToggleButton
                                        key={o}
                                        value={o}
                                        aria-label={OUTCOME_LABELS[o]}
                                        sx={{ fontSize: '0.7rem', py: 0.25 }}
                                    >
                                        {OUTCOME_SHORT[o]}
                                    </ToggleButton>
                                ))}
                            </ToggleButtonGroup>}

                            {breakdown.final + breakdown.blocked > 0 && view.shield?.canBlock && blockable && (
                                <Stack>
                                    {view.blockReaction === 'none' && <Typography color="warning.main" variant="caption">
                                        {tr('Reação já usada. Confira se há uma exceção.', 'Reaction already used. Check for an exception.')}
                                    </Typography>}
                                    {view.blockReaction === 'shield' && <Typography variant="caption">
                                        {tr('Reação extra de Bloqueio Rápido disponível.', 'Quick Shield Block reaction available.')}
                                    </Typography>}
                                    {needsDecision && <Button variant="outlined" onClick={() => setBlocks(prev => ({ ...prev, [view.combatant.id]: false }))}>
                                        {tr('Receber sem bloquear', 'Take damage without blocking')}
                                    </Button>}
                                    {needsDecision && askKey && view.combatant.kind === 'pc' && view.blockReaction !== 'none' && (
                                        asked[view.combatant.id] === 'waiting'
                                            ? <Typography variant="caption" role="status">{tr('Aguardando a resposta do jogador na ficha…', 'Waiting for the player to answer on their sheet…')}</Typography>
                                            : <Button variant="text" onClick={async () => {
                                                const id = view.combatant.id
                                                const slug = view.combatant.kind === 'pc' ? view.combatant.slug : ''
                                                setAsked(prev => ({ ...prev, [id]: 'waiting' }))
                                                const ok = await requestBlock(askKey, id, breakdown.final, { slug, title: (proposal?.title || tr('Ataque', 'Attack')).slice(0, 120) })
                                                if (!ok) setAsked(prev => ({ ...prev, [id]: 'failed' }))
                                            }}>{asked[view.combatant.id] === 'failed'
                                                ? tr('Não deu para perguntar. Tentar de novo', 'Could not ask. Try again')
                                                : tr('Perguntar ao jogador', 'Ask the player')}</Button>)}
                                </Stack>
                            )}
                            {breakdown.final + breakdown.blocked > 0 && view.shield?.canBlock && (blockable || checks.manual) && (
                                <Tooltip title={blockable ? '' : tr('Bloqueio com Escudo só segura dano físico.', 'Shield Block only absorbs physical damage.')}>
                                    <FormControlLabel
                                        sx={{ mt: 0.25, mr: 0, '& .MuiFormControlLabel-label': { fontSize: '0.8rem' } }}
                                        control={
                                            <Checkbox
                                                size="small"
                                                checked={blocking}
                                                disabled={!blockable}
                                                onChange={(e) => setBlocks((prev) => ({ ...prev, [view.combatant.id]: e.target.checked }))}
                                                sx={{ color: SHIELD_COLOR, '&.Mui-checked': { color: SHIELD_COLOR } }}
                                            />
                                        }
                                        label={blocking && valid
                                            ? tr(`Bloquear com escudo · escudo ${view.shield.hp} → ${Math.max(0, view.shield.hp - breakdown.toShield)}${isBroken(Math.max(0, view.shield.hp - breakdown.toShield), view.shield.stats) ? ' (quebra)' : ''}`, `Block with shield · shield ${view.shield.hp} → ${Math.max(0, view.shield.hp - breakdown.toShield)}${isBroken(Math.max(0, view.shield.hp - breakdown.toShield), view.shield.stats) ? ' (breaks)' : ''}`)
                                            : tr(`Bloquear com escudo (Dureza ${view.shield.stats.hardness})`, `Block with shield (Hardness ${view.shield.stats.hardness})`)}
                                    />
                                </Tooltip>
                            )}

                            {breakdown.final + breakdown.blocked > 0 && blocking && view.shield?.stats.destructive && (
                                <Tooltip title={tr(`Destructive Block: o dobro da Dureza (${2 * view.shield.stats.hardness}) segura o dano, mas o escudo toma o dobro do dano antes da Dureza.`, `Destructive Block: twice the Hardness (${2 * view.shield.stats.hardness}) absorbs the damage, but the shield takes double the damage before Hardness.`)}>
                                    <FormControlLabel
                                        sx={{ ml: 2, mr: 0, '& .MuiFormControlLabel-label': { fontSize: '0.8rem' } }}
                                        control={
                                            <Checkbox
                                                size="small"
                                                checked={destructive}
                                                onChange={(e) => setDestroys((prev) => ({ ...prev, [view.combatant.id]: e.target.checked }))}
                                                sx={{ color: HP_COLOR, '&.Mui-checked': { color: HP_COLOR } }}
                                            />
                                        }
                                        label={tr(`Bloqueio Destrutivo (segura ${2 * view.shield.stats.hardness})`, `Destructive Block (absorbs ${2 * view.shield.stats.hardness})`)}
                                    />
                                </Tooltip>
                            )}

                            {lasting.length > 0 && <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.75, my: 0.75 }}
                                role="group" aria-label={tr('Dano persistente do crítico neste alvo', 'Persistent damage from the critical hit on this target')}>
                                {lasting.map((p, i) => {
                                    const key = `${view.combatant.id}/${i}`
                                    const on = !cleared[key]
                                    return <Chip key={key} size="small" aria-pressed={on} color={on ? 'primary' : 'default'} variant={on ? 'filled' : 'outlined'}
                                        label={tr(`${p.formula} ${damageTypeLabel(p.type).toLowerCase()} persistente`, `${p.formula} persistent ${damageTypeLabel(p.type).toLowerCase()}`)}
                                        sx={{ minHeight: 32 }} onClick={() => setCleared(prev => ({ ...prev, [key]: on }))} />
                                })}
                            </Box>}
                            {valid && (result?.ready ?? true) && (
                                <Typography variant="caption" sx={{ color: ink.secondary, display: 'block', mt: 0.5 }}>
                                    {describeDamage(breakdown, typeLabel)}
                                </Typography>
                            )}
                        </Box>
                    ))}
                </Stack>
            </DialogContent>

            <DialogActions sx={{ px: { xs: 1.5, sm: 3 }, py: 1.5 }}>
                <Typography variant="body2" sx={{ flex: 1, color: ink.secondary }}>
                    Total: <strong style={{ color: gold.deep }}>{total}</strong>
                </Typography>
                <Button onClick={() => { reset(); onClose() }}>{tr('Cancelar', 'Cancel')}</Button>
                <Button
                    variant="contained"
                    disabled={!ready}
                    onClick={handleApply}
                    sx={{ backgroundColor: HP_COLOR, '&:hover': { backgroundColor: HP_HOVER } }}
                >
                    {tr('Aplicar a ', 'Apply to ')}{rows.length} {rows.length === 1 ? tr('alvo', 'target') : tr('alvos', 'targets')}
                </Button>
            </DialogActions>
        </Dialog>
    )
}
