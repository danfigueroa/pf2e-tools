import { useState } from 'react'
import {
    Box,
    Button,
    Chip,
    Collapse,
    Divider,
    IconButton,
    Stack,
    Tooltip,
    Typography,
} from '@mui/material'
import {
    Add as AddIcon,
    Remove as RemoveIcon,
    Close as CloseIcon,
    ExpandMore as ExpandIcon,
    LayersClear as ClearIcon,
} from '@mui/icons-material'
import { CONDITION_COLOR, EMBLEM_ENAMEL, gold } from '../../../theme'
import { ResourceCard } from './ResourceCard'
import { signed } from '../helpers'
import { CONDITIONS_BY_ID, TARGET_LABELS, affectedTargets } from '../conditions'
import { ConditionsDialog } from './ConditionsDialog'
import type { ConditionsApi } from './useConditions'
import { pop, useArmed } from '../../../motion/motion'
import { tr } from '../../../i18n'

interface Props {
    conditions: ConditionsApi
    /** Efeitos benéficos ligados (Heroism): só a pílula com o que dão e o × que encerra. */
    effects?: Array<{ label: string; summary: string; onEnd: () => void }>
}

/**
 * Os botõezinhos de +/−/× dentro da pílula da condição são o alvo mais
 * apertado da ficha. No celular eles crescem (a pílula acompanha); no desktop,
 * onde há ponteiro, ficam compactos como antes.
 */
const TAP_PADDING = { xs: 0.6, sm: 0.25 }
const TAP_ICON = { xs: '1.15rem', sm: '0.9rem' }

/**
 * Barra de condições ativas. Fica fora das abas, logo abaixo do cabeçalho, para
 * continuar visível enquanto se navega pela ficha — as condições afetam todas
 * as abas ao mesmo tempo.
 */
export const ConditionsBar = ({ conditions, effects = [] }: Props) => {
    // Condição nova entra com um estouro; a que sai some na hora, para a lista
    // não esperar animação. Ao abrir a ficha, nada estoura.
    const armed = useArmed()
    const { state, mods, toggle, adjust, clear } = conditions
    const [dialogOpen, setDialogOpen] = useState(false)
    const [showDetails, setShowDetails] = useState(false)

    const targets = affectedTargets(mods)
    const hasDetails = targets.length > 0 || mods.hpMaxDelta !== 0
        || mods.situational.length > 0 || mods.notes.length > 0

    return (
        <>
            <ResourceCard mark="condition" enamel={EMBLEM_ENAMEL.condition} title={tr('Condições', 'Conditions')}
                note={mods.active.length === 0 && !effects.length ? tr('Nenhuma ativa.', 'None active.') : undefined}
                accent={mods.active.length > 0 ? CONDITION_COLOR + '80' : undefined}
                aside={<>
                    <Button size="small" variant="outlined" startIcon={<AddIcon />} onClick={() => setDialogOpen(true)}>
                        {tr('Adicionar', 'Add')}</Button>
                    {mods.count > 0 && (
                        <Tooltip title={tr("Remover todas as condições", 'Remove all conditions')}>
                            <Button size="small" color="inherit" startIcon={<ClearIcon />} onClick={clear}>
                                {tr('Limpar', 'Clear')}</Button>
                        </Tooltip>
                    )}
                </>}
            >
                {effects.length > 0 && (
                    <Stack direction="row" sx={{ flexWrap: 'wrap', gap: 0.75, mb: mods.active.length ? 0.75 : 0 }}>
                        {effects.map((e) => (
                            <Chip key={e.label} label={e.label} title={e.summary} onDelete={e.onEnd}
                                deleteIcon={<CloseIcon aria-label={tr(`Encerrar ${e.label}`, `End ${e.label}`)} />}
                                sx={{ height: 'auto', minHeight: 32, fontWeight: 700, color: gold.deep, border: `1px solid ${gold.main}`, backgroundColor: gold.main + '1A' }} />
                        ))}
                    </Stack>
                )}
                {(mods.active.length > 0 || hasDetails) && <>
                    {mods.active.length > 0 && (
                        <Stack direction="row" sx={{ flexWrap: 'wrap', gap: 0.75 }}>
                            {mods.active.map((entry) => {
                                const def = CONDITIONS_BY_ID[entry.id]
                                // Condição vinda do estágio de uma aflição é
                                // derivada como as impostas: não está gravada,
                                // então um botão de remover não teria o que
                                // remover. Sai sozinha quando a aflição sai.
                                const fromAffliction = conditions.derived[entry.id] !== undefined
                                const implied = !!entry.via || fromAffliction
                                return (
                                    <Tooltip
                                        key={entry.id}
                                        title={
                                            fromAffliction
                                                ? tr(`${def.summary} (imposta por ${conditions.derivedSources[entry.id] ?? 'uma aflição ativa'})`, `${def.summary} (imposed by ${conditions.derivedSources[entry.id] ?? 'an active affliction'})`)
                                                : entry.via
                                                    ? tr(`${def.summary} (imposta por ${entry.via})`, `${def.summary} (imposed by ${entry.via})`)
                                                    : def.summary
                                        }
                                        enterDelay={400}
                                    >
                                        <Box
                                            sx={{
                                                display: 'flex',
                                                alignItems: 'center',
                                                gap: 0.25,
                                                pl: 1,
                                                pr: implied ? 1 : 0.25,
                                                py: { xs: 0.4, sm: 0.25 },
                                                borderRadius: 4,
                                                border: '1px solid',
                                                borderStyle: implied ? 'dashed' : 'solid',
                                                borderColor: CONDITION_COLOR + (implied ? '66' : 'FF'),
                                                backgroundColor: implied ? 'transparent' : CONDITION_COLOR + '1A',
                                                animation: armed ? `${pop} 280ms ease-out` : 'none',
                                                '@media (prefers-reduced-motion: reduce)': { animation: 'none' },
                                            }}
                                        >
                                            <Typography
                                                sx={{
                                                    fontSize: '0.82rem',
                                                    fontWeight: 700,
                                                    color: implied ? 'text.secondary' : CONDITION_COLOR,
                                                }}
                                            >
                                                {def.name}{def.valued ? ` ${entry.value}` : ''}
                                            </Typography>

                                            {!implied && def.valued && (
                                                <>
                                                    <IconButton
                                                        size="small"
                                                        aria-label={tr(`Diminuir ${def.name}`, `Decrease ${def.name}`)}
                                                        onClick={() => adjust(entry.id, -1)}
                                                        sx={{ p: TAP_PADDING }}
                                                    >
                                                        <RemoveIcon sx={{ fontSize: TAP_ICON }} />
                                                    </IconButton>
                                                    <IconButton
                                                        size="small"
                                                        aria-label={tr(`Aumentar ${def.name}`, `Increase ${def.name}`)}
                                                        onClick={() => adjust(entry.id, 1)}
                                                        sx={{ p: TAP_PADDING }}
                                                    >
                                                        <AddIcon sx={{ fontSize: TAP_ICON }} />
                                                    </IconButton>
                                                </>
                                            )}
                                            {!implied && (
                                                <IconButton
                                                    size="small"
                                                    aria-label={tr(`Remover ${def.name}`, `Remove ${def.name}`)}
                                                    onClick={() => toggle(entry.id)}
                                                    sx={{ p: TAP_PADDING }}
                                                >
                                                    <CloseIcon sx={{ fontSize: TAP_ICON }} />
                                                </IconButton>
                                            )}
                                        </Box>
                                    </Tooltip>
                                )
                            })}
                        </Stack>
                    )}

                    {hasDetails && (
                        <>
                            <Stack direction="row" alignItems="center" sx={{ mt: 1.5, flexWrap: 'wrap', gap: 0.75 }}>
                                {targets.slice(0, showDetails ? targets.length : 6).map((t) => (
                                    <Chip
                                        key={t}
                                        size="small"
                                        label={`${TARGET_LABELS[t]} ${signed(mods.total[t])}`}
                                        sx={{
                                            height: 22,
                                            fontSize: '0.72rem',
                                            fontWeight: 700,
                                            color: CONDITION_COLOR,
                                            backgroundColor: CONDITION_COLOR + '14',
                                            border: '1px solid',
                                            borderColor: CONDITION_COLOR + '44',
                                        }}
                                    />
                                ))}
                                {!showDetails && targets.length > 6 && (
                                    <Typography variant="caption" color="text.secondary">
                                        +{targets.length - 6}
                                    </Typography>
                                )}
                                <Button
                                    size="small"
                                    color="inherit"
                                    onClick={() => setShowDetails((v) => !v)}
                                    endIcon={
                                        <ExpandIcon
                                            sx={{ transform: showDetails ? 'rotate(180deg)' : 'none', transition: 'transform 150ms' }}
                                        />
                                    }
                                    sx={{ ml: 'auto' }}
                                >
                                    {showDetails ? tr('Menos', 'Less') : tr('Detalhes', 'Details')}
                                </Button>
                            </Stack>

                            <Collapse in={showDetails} unmountOnExit>
                                <Divider sx={{ my: 1.5 }} />
                                {mods.hpMaxDelta !== 0 && (
                                    <Typography variant="body2" sx={{ fontWeight: 700, color: CONDITION_COLOR, mb: 1 }}>
                                        {tr('PV máximos ', 'Max HP ')}{signed(mods.hpMaxDelta)}
                                    </Typography>
                                )}
                                {mods.situational.length > 0 && (
                                    <Box sx={{ mb: 1 }}>
                                        <SubTitle>{tr('Só em certas situações', 'Only in certain situations')}</SubTitle>
                                        {mods.situational.map((s, i) => (
                                            <Typography key={i} variant="body2" color="text.secondary">
                                                <strong>{s.from}:</strong> {s.text}
                                            </Typography>
                                        ))}
                                    </Box>
                                )}
                                {mods.notes.length > 0 && (
                                    <Box>
                                        <SubTitle>{tr('Efeitos que a ficha não calcula', 'Effects the sheet doesn\'t calculate')}</SubTitle>
                                        {mods.notes.map((n, i) => (
                                            <Typography key={i} variant="body2" color="text.secondary">
                                                <strong>{n.from}:</strong> {n.text}
                                            </Typography>
                                        ))}
                                    </Box>
                                )}
                            </Collapse>
                        </>
                    )}
                </>}
            </ResourceCard>

            <ConditionsDialog
                open={dialogOpen}
                onClose={() => setDialogOpen(false)}
                state={state}
                onToggle={toggle}
                onAdjust={adjust}
            />
        </>
    )
}

const SubTitle = ({ children }: { children: React.ReactNode }) => (
    <Typography
        variant="overline"
        sx={{ display: 'block', fontWeight: 700, letterSpacing: '0.06em', color: 'text.secondary', lineHeight: 1.6 }}
    >
        {children}
    </Typography>
)
