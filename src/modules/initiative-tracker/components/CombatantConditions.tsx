import { Box, Chip, IconButton, Stack, Tooltip, Typography } from '@mui/material'
import { Add as AddIcon, Close as CloseIcon, Remove as RemoveIcon } from '@mui/icons-material'
import { CONDITION_COLOR, ink } from '../../../theme'
import { CONDITIONS_BY_ID } from '../../character-viewer/conditions'
import { stageConditions } from '../afflictions'
import type { ConditionTimer } from '../timers'
import type { CombatantView } from '../types'
import { pop, useArmed } from '../../../motion/motion'
import { tr } from '../../../i18n'

/** Mesmos alvos de toque da barra de condições da Ficha Virtual. */
const TAP_PADDING = { xs: 0.6, sm: 0.25 }
const TAP_ICON = { xs: '1.15rem', sm: '0.9rem' }

const timerTitle = ({ by, at }: ConditionTimer, own: string) => {
    const when = at === 'end' ? tr('no fim', 'at the end') : tr('no início', 'at the start')
    return by === own ? tr(`Acaba ${when} do turno deste combatente`, `Ends ${when} of this combatant's turn`)
        : tr(`Acaba ${when} do turno de quem causou`, `Ends ${when} of the turn of whoever caused it`)
}

/**
 * Condições ativas de um combatente, com o contador de rodadas ao lado.
 *
 * Percorre `mods.active` e não o estado cru: assim as condições **impostas**
 * (Inconsciente → Cego, Desprevenido, Caído) aparecem, marcadas com borda
 * tracejada e sem botões — elas somem sozinhas quando a origem sai.
 *
 * Condição vinda do estágio de uma AFLIÇÃO entra pelo mesmo caminho, e pela
 * mesma razão: ela é derivada, não está gravada, e um botão de remover ali não
 * teria o que remover — o clique não faria nada e pareceria defeito. Some
 * sozinha quando o estágio muda ou a aflição acaba. Se a mesma condição também
 * estiver marcada à mão, ela reaparece com botões quando a aflição sai.
 */
export const CombatantConditions = ({ view }: { view: CombatantView }) => {
    const { mods, combatant, afflictions, sizeEffect, rageConditions, adjustCondition, toggleCondition, setDuration, setTimer } = view
    const durations = combatant.durations
    const armed = useArmed()

    /** id da condição → de onde ela vem agora ("do estágio de X", "do Enlarge 4º"). */
    const fromAffliction = new Map<string, string>()
    for (const a of afflictions) {
        for (const id of Object.keys(stageConditions(a))) fromAffliction.set(id, tr(`do estágio de ${a.def.name}`, `from ${a.def.name}'s stage`))
    }
    // O Desajeitado do Enlarge ligado na Ficha Virtual: derivado do mesmo jeito.
    if (sizeEffect) {
        for (const id of Object.keys(sizeEffect.conditions)) {
            if (!fromAffliction.has(id)) fromAffliction.set(id, tr(`do ${sizeEffect.spell} ${sizeEffect.rank}º`, `from ${sizeEffect.spell} rank ${sizeEffect.rank}`))
        }
    }

    // O Desajeitado do Titan Mauler (Fúria do bárbaro): idem.
    for (const id of Object.keys(rageConditions)) {
        if (!fromAffliction.has(id)) fromAffliction.set(id, tr('do Titan Mauler', 'from Titan Mauler'))
    }

    // Nada a dizer quando não há condição: o "Sem condições" existia como
    // rótulo do ⚡ mudo que abria o diálogo. Com o botão escrito na fileira de
    // ações, repetir isso é só ruído numa lista de dez combatentes.
    if (mods.active.length === 0) return null

    return (
        <Stack direction="row" sx={{ flexWrap: 'wrap', gap: 0.75, mt: 0.75 }}>
            {mods.active.map((entry) => {
                const def = CONDITIONS_BY_ID[entry.id]
                if (!def) return null
                const viaAffliction = fromAffliction.get(entry.id)
                const imposed = !!entry.via || viaAffliction !== undefined
                const rounds = durations[entry.id]
                const timer = combatant.timers?.[entry.id]

                return (
                    <Tooltip
                        key={entry.id}
                        title={
                            viaAffliction
                                ? `${def.summary} (${viaAffliction})`
                                : entry.via
                                    ? tr(`${def.summary} (imposta por ${entry.via})`, `${def.summary} (imposed by ${entry.via})`)
                                    : def.summary
                        }
                    >
                        <Box
                            sx={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: 0.25,
                                borderRadius: 4,
                                border: `1px ${imposed ? 'dashed' : 'solid'} ${CONDITION_COLOR}${imposed ? '80' : ''}`,
                                backgroundColor: imposed ? 'transparent' : CONDITION_COLOR + '18',
                                animation: armed ? `${pop} 280ms ease-out` : 'none',
                                '@media (prefers-reduced-motion: reduce)': { animation: 'none' },
                                pl: 1,
                                pr: imposed ? 1 : 0.25,
                                py: { xs: 0.25, sm: 0 },
                            }}
                        >
                            <Typography
                                variant="caption"
                                sx={{ fontWeight: 600, color: imposed ? ink.secondary : ink.primary }}
                            >
                                {def.name}{def.valued ? ` ${entry.value}` : ''}
                            </Typography>

                            {rounds !== undefined && (
                                <Chip
                                    size="small"
                                    label={`${rounds}r`}
                                    onClick={() => setDuration(entry.id, rounds - 1)}
                                    sx={{
                                        height: 18,
                                        ml: 0.5,
                                        fontSize: '0.65rem',
                                        backgroundColor: CONDITION_COLOR + '33',
                                    }}
                                />
                            )}

                            {timer && (
                                <Chip
                                    size="small"
                                    label={`${timer.left}r`}
                                    title={timerTitle(timer, combatant.id)}
                                    onClick={() => setTimer(entry.id, { ...timer, left: timer.left - 1 })}
                                    sx={{ height: 18, ml: 0.5, fontSize: '0.65rem', backgroundColor: CONDITION_COLOR + '33' }}
                                />
                            )}

                            {!imposed && (
                                <>
                                    {def.valued && (
                                        <>
                                            <IconButton
                                                size="small"
                                                sx={{ p: TAP_PADDING }}
                                                onClick={() => adjustCondition(entry.id, -1)}
                                                aria-label={tr(`Diminuir ${def.name}`, `Decrease ${def.name}`)}
                                            >
                                                <RemoveIcon sx={{ fontSize: TAP_ICON }} />
                                            </IconButton>
                                            <IconButton
                                                size="small"
                                                sx={{ p: TAP_PADDING }}
                                                onClick={() => adjustCondition(entry.id, 1)}
                                                aria-label={tr(`Aumentar ${def.name}`, `Increase ${def.name}`)}
                                            >
                                                <AddIcon sx={{ fontSize: TAP_ICON }} />
                                            </IconButton>
                                        </>
                                    )}
                                    <IconButton
                                        size="small"
                                        sx={{ p: TAP_PADDING }}
                                        onClick={() => toggleCondition(entry.id)}
                                        aria-label={tr(`Remover ${def.name}`, `Remove ${def.name}`)}
                                    >
                                        <CloseIcon sx={{ fontSize: TAP_ICON }} />
                                    </IconButton>
                                </>
                            )}
                        </Box>
                    </Tooltip>
                )
            })}
        </Stack>
    )
}
