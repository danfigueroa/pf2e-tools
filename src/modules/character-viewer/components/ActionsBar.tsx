import { useEffect, useRef, useState } from 'react'
import { Alert, Box, Button, ButtonBase, Snackbar, Stack, Tooltip, Typography } from '@mui/material'
import { gold, ink, MAGUS_COLOR, SHIELD_COLOR, greenInk, onSolid, status } from '../../../theme'
import { ResourceCard } from './ResourceCard'
import type { ActionsApi } from './useActions'
import { useSheetReadOnly } from '../sheetAccess'
import { tr } from '../../../i18n'

interface Props {
    actions: ActionsApi
    /** Quick Shield Block: a reação extra, só para Shield Block, ganha o próprio pip. */
    shieldReaction?: boolean
}

const PIP = 34

/** Um pip: cheio = ação disponível, vazio = gasta, tracejado = perdida (Lento/Atordoado). */
const Pip = ({ state, label, color, onClick, glyph, gem }: {
    state: 'free' | 'spent' | 'lost'
    label: string
    color: string
    onClick?: () => void
    glyph?: string
    /** Losango: as ações do turno. A reação e as extras são redondas. */
    gem?: boolean
}) => {
    // Ficha de outra pessoa: os pips mostram as ações do turno, sem gastar nenhuma.
    const readOnly = useSheetReadOnly()
    return (
    <Tooltip title={label}>
        <span>
            <ButtonBase
                disabled={!onClick || state === 'lost' || readOnly}
                onClick={onClick}
                aria-label={label}
                aria-pressed={state === 'spent'}
                sx={{
                    width: PIP,
                    height: PIP,
                    borderRadius: 1,
                    '@media (pointer: coarse)': { width: 40, height: 40 },
                    '& .pip': {
                        width: gem ? 21 : 27,
                        height: gem ? 21 : 27,
                        display: 'grid',
                        placeItems: 'center',
                        borderRadius: gem ? '4px' : '50%',
                        rotate: gem ? '45deg' : undefined,
                        border: `2px ${state === 'lost' ? 'dashed' : 'solid'} ${state === 'lost' ? ink.secondary : color}`,
                        background: state === 'free' ? `linear-gradient(135deg, ${color}CC, ${color} 55%)` : 'transparent',
                        // Aro de ouro só na que ainda vale: a gasta fica vazada.
                        boxShadow: state === 'free' ? `0 0 0 1.5px ${gold.main}` : 'none',
                        color: state === 'free' ? onSolid : color,
                        fontSize: '0.8rem',
                        fontWeight: 700,
                        opacity: state === 'lost' ? 0.55 : 1,
                    },
                    '@media (prefers-reduced-motion: no-preference)': {
                        '& .pip': { transition: 'background-color 120ms, transform 180ms ease-out' },
                        '&:hover .pip, &:focus-visible .pip': { transform: 'scale(1.12)' },
                    },
                }}
            >
                <span className="pip">{glyph}</span>
            </ButtonBase>
        </span>
    </Tooltip>
    )
}

/**
 * As ações do turno: 3 pips (menos o que Lento/Atordoado tiram), a ação extra do
 * Acelerado (só Golpe ou Andar) e a reação. Fora das abas, porque o jogador gasta
 * ação de qualquer aba. O app só conta: o que a ficha rola (Golpe, magia) desconta
 * sozinho, e o resto (Andar, Interagir, Sacar) tem botão.
 *
 * Ao zerar, avisa. O aviso só dispara por mudança depois da primeira pintura: o
 * contador chega do cache e do servidor, e isso não é "acabaram as ações".
 */
export const ActionsBar = ({ actions, shieldReaction }: Props) => {
    const { stored, budget, left } = actions
    const [notice, setNotice] = useState(false)
    const previous = useRef<number | null>(null)
    const armedAt = useRef(Date.now())

    useEffect(() => {
        const before = previous.current
        previous.current = left.total
        if (before !== null && before > 0 && left.total === 0 && Date.now() - armedAt.current > 1000) setNotice(true)
    }, [left.total])

    const spentBase = Math.min(stored.used, budget.base)
    const out = left.total === 0
    const lostLabel = budget.lost > 0
        ? [budget.stunned > 0 ? tr(`Atordoado ${budget.stunned}`, `Stunned ${budget.stunned}`) : null, budget.slowed > 0 ? tr(`Lento ${budget.slowed}`, `Slowed ${budget.slowed}`) : null]
            .filter(Boolean).join(' / ')
        : null

    return (
        <>
            <ResourceCard mark="turn" title={tr('Ações', 'Actions')}
                accent={out ? status.error : undefined}
                note={out ? <Box component="span" sx={{ color: status.error, fontWeight: 700 }}>{tr("Sem ações neste turno", 'No actions this turn')}</Box> : undefined}
                status={<Stack direction="row" alignItems="center" sx={{ flexWrap: 'wrap', gap: 1 }}>
                        <Stack direction="row" spacing={0.25} alignItems="center">
                            {Array.from({ length: budget.base }, (_, i) => (
                                <Pip
                                    key={i}
                                    state={i < spentBase ? 'spent' : 'free'}
                                    color={greenInk.main}
                                    label={i < spentBase ? tr('Ação gasta — toque para devolver', 'Action spent — tap to give it back') : tr('Ação disponível — toque para gastar', 'Action available — tap to spend')}
                                    // Tocar num pip gasto devolve até ele; num livre, gasta até ele.
                                    onClick={() => actions.setUsed(i < spentBase ? i : i + 1)}
                                    gem
                                />
                            ))}
                            {Array.from({ length: budget.lost }, (_, i) => (
                                <Pip key={`lost-${i}`} state="lost" gem color={ink.secondary} label={tr(`Ação perdida (${lostLabel})`, `Action lost (${lostLabel})`)} />
                            ))}
                            {budget.quick && (
                                <Pip
                                    state={stored.quickUsed ? 'spent' : 'free'}
                                    color={MAGUS_COLOR}
                                    label={tr("Ação extra do Acelerado: só para Golpe ou Andar", 'Quickened\'s extra action: only for Strike or Stride')}
                                    onClick={actions.toggleQuick}
                                    glyph="+"
                                />
                            )}
                        </Stack>

                        <Pip
                            state={stored.reacted ? 'spent' : 'free'}
                            color={gold.deep}
                            label={stored.reacted ? tr('Reação usada nesta rodada — toque para devolver', 'Reaction used this round — tap to give it back') : tr('Reação disponível', 'Reaction available')}
                            onClick={actions.toggleReaction}
                            glyph="⤴"
                        />
                        {shieldReaction && (
                            <Pip
                                state={stored.shieldReacted ? 'spent' : 'free'}
                                color={SHIELD_COLOR}
                                label={stored.shieldReacted
                                    ? tr('Reação extra do Quick Shield Block usada — toque para devolver', 'Quick Shield Block\'s extra reaction used — tap to give it back')
                                    : tr('Reação extra do Quick Shield Block: só para Shield Block', 'Quick Shield Block\'s extra reaction: only for Shield Block')}
                                onClick={actions.toggleShieldReaction}
                                glyph="🛡"
                            />
                        )}
                </Stack>}
            >
                <Stack spacing={1}>
                    <Stack direction="row" sx={{ flexWrap: 'wrap', gap: .75,
                        '& .MuiButton-root': { flexGrow: 1, minHeight: 34, borderRadius: 1.5 },
                        '@container (max-width: 440px)': {
                            display: 'grid', gridTemplateColumns: '1.3fr 1.5fr 1fr 1fr',
                            '& .MuiButton-root': { minWidth: 0, px: .5, minHeight: 40 },
                            '& .MuiButton-contained': { gridColumn: '1 / -1', width: '100%' },
                        },
                    }} alignItems="center">
                        <Tooltip title={budget.quick ? tr('Usa a ação extra do Acelerado primeiro', 'Uses Quickened\'s extra action first') : tr('Andar (Stride)', 'Stride')}>
                            <Button size="small" variant="outlined" onClick={() => actions.spend(1, 'move-attack')}>{tr('Andar', 'Stride')}</Button>
                        </Tooltip>
                        <Button size="small" variant="outlined" onClick={() => actions.spend(1)}>{tr('−1 ação', '−1 action')}</Button>
                        <Button size="small" variant="outlined" onClick={() => actions.spend(2)}>−2</Button>
                        <Button size="small" variant="outlined" onClick={() => actions.spend(3)}>−3</Button>
                        <Button size="small" variant="contained" onClick={actions.startTurn} sx={{ ml: 'auto' }}>
                            {tr('Novo turno', 'New turn')}</Button>
                    </Stack>

                    {lostLabel && (
                        <Typography variant="caption" color="text.secondary">
                            {lostLabel}: {tr(`${budget.base} ${budget.base === 1 ? 'ação' : 'ações'} neste turno.`, `${budget.base} ${budget.base === 1 ? 'action' : 'actions'} this turn.`)}
                        </Typography>
                    )}
                    {budget.quick && (
                        <Typography variant="caption" color="text.secondary">
                            {tr('Acelerado: +1 ação, só para Golpe ou Andar.', 'Quickened: +1 action, only for Strike or Stride.')}</Typography>
                    )}
                </Stack>
            </ResourceCard>

            <Snackbar
                open={notice}
                autoHideDuration={5000}
                onClose={(_, reason) => { if (reason !== 'clickaway') setNotice(false) }}
                anchorOrigin={{ vertical: 'top', horizontal: 'center' }}
            >
                <Alert severity="warning" variant="filled" onClose={() => setNotice(false)}>
                    {tr('Sem ações neste turno.', 'No actions this turn.')}</Alert>
            </Snackbar>
        </>
    )
}
