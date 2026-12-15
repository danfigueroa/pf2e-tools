import { useState } from 'react'
import { CONDITION_COLOR, HP_COLOR } from '../../../theme/palette'
import {
    Box,
    Button,
    Card,
    CardContent,
    Chip,
    LinearProgress,
    TextField,
    Typography,
    useTheme,
} from '@mui/material'
import {
    Favorite as HpIcon,
    HealthAndSafety as TempIcon,
    Restore as RestoreIcon,
} from '@mui/icons-material'
import type { BuildInfo } from '../../../pathbuilder/types'
import { hpBarColor, useHpTracker } from './useHpTracker'
import { hpKeyFor, legacyCharKey } from '../charId'
import { useHpFeedback } from '../../../motion/useHpFeedback'
import { FloatingDeltas } from '../../../motion/FloatingDeltas'
import { tr } from '../../../i18n'

interface Props {
    build: BuildInfo
    /** Máximo já com o corte de Drenado aplicado. */
    maxHp: number
    /** Quanto do máximo veio de condições (Drenado), só para exibir. */
    maxHpDelta?: number
}

export const HpTracker = ({ build, maxHp, maxHpDelta = 0 }: Props) => {
    const theme = useTheme()
    const { current, temp, applyDamage, applyHealing, setTemp, resetFull } = useHpTracker(hpKeyFor(build), maxHp, legacyCharKey(build))

    const [amountInput, setAmountInput] = useState('')
    const [tempInput, setTempInput] = useState('')

    const amount = parseInt(amountInput, 10)
    const hasAmount = Number.isFinite(amount) && amount > 0
    const tempValue = parseInt(tempInput, 10)
    const hasTemp = Number.isFinite(tempValue) && tempValue >= 0

    const feedback = useHpFeedback(current, temp)

    const ratio = maxHp > 0 ? current / maxHp : 0
    const barColor = hpBarColor(current, maxHp, theme.palette)

    const handleDamage = () => {
        if (!hasAmount) return
        applyDamage(amount)
        setAmountInput('')
    }
    const handleHeal = () => {
        if (!hasAmount) return
        applyHealing(amount)
        setAmountInput('')
    }
    const handleSetTemp = () => {
        if (!hasTemp) return
        setTemp(tempValue)
        setTempInput('')
    }

    return (
        <Card sx={{ containerType: 'inline-size', alignSelf: 'stretch', background: `linear-gradient(135deg, ${barColor}11, transparent 75%)`,
            '& input::-webkit-inner-spin-button, & input::-webkit-outer-spin-button': { WebkitAppearance: 'none' },
            '& .MuiButton-root, & .MuiOutlinedInput-root': { borderRadius: 2 },
            borderColor: HP_COLOR + '60', animation: feedback.animation }}>
            <CardContent sx={{ '&:last-child': { pb: 2 }, height: '100%', display: 'flex', flexDirection: 'column',
                justifyContent: 'space-evenly', '& > *': { flexShrink: 0 },
                '@container (max-width: 345px)': { '& .MuiTextField-root': { width: 82 }, '& .MuiButton-root': { px: .5 },
                    '& .MuiButton-startIcon': { display: 'none' } } }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1.5, flexWrap: 'wrap' }}>
                    <HpIcon sx={{ color: HP_COLOR, fontSize: 30, borderRadius: '50%', p: .5, bgcolor: HP_COLOR + '18' }} />
                    <Typography variant="h6" sx={{ fontWeight: 700 }}>
                        {tr('Pontos de Vida', 'Hit Points')}</Typography>
                    {current === 0 && (
                        <Chip
                            label={tr("Inconsciente / Morrendo", 'Unconscious / Dying')}
                            size="small"
                            color="error"
                            sx={{ ml: 'auto', fontWeight: 700 }}
                        />
                    )}
                </Box>

                {/* Números grandes */}
                <Box sx={{ display: 'flex', alignItems: 'baseline', flexWrap: 'wrap', gap: 1, mb: 1 }}>
                    <Typography variant="h3" sx={{ fontWeight: 800, color: barColor, lineHeight: 1, fontVariantNumeric: 'tabular-nums' }}>
                        {feedback.shown}
                    </Typography>
                    <Typography variant="h5" color="text.secondary" sx={{ fontWeight: 600 }}>
                        / {maxHp}
                    </Typography>
                    {/* Âncora de largura zero: o delta nasce à direita do máximo. */}
                    <Box sx={{ position: 'relative', alignSelf: 'flex-start' }}>
                        <FloatingDeltas deltas={feedback.deltas} />
                    </Box>
                    {maxHpDelta !== 0 && (
                        <Chip
                            label={tr(`${maxHpDelta} máx · condição`, `${maxHpDelta} max · condition`)}
                            size="small"
                            variant="outlined"
                            sx={{ ml: 1, fontWeight: 700, color: CONDITION_COLOR, borderColor: CONDITION_COLOR }}
                        />
                    )}
                    {temp > 0 && (
                        <Chip
                            icon={<TempIcon sx={{ fontSize: '1rem' }} />}
                            label={`+${temp} temp`}
                            size="small"
                            sx={{
                                ml: 1,
                                fontWeight: 700,
                                color: theme.palette.info.main,
                                borderColor: theme.palette.info.main,
                            }}
                            variant="outlined"
                        />
                    )}
                </Box>

                {/* Barra */}
                <LinearProgress
                    variant="determinate"
                    value={Math.min(100, ratio * 100)}
                    sx={{
                        height: 12,
                        borderRadius: 5,
                        mb: 2,
                        backgroundColor: theme.palette.action.hover,
                        '& .MuiLinearProgress-bar': { backgroundColor: barColor, borderRadius: 5, transition: 'none', '@media (prefers-reduced-motion: no-preference)': { transition: 'transform 0.6s cubic-bezier(.2,.8,.2,1), background-color 0.6s' } },
                    }}
                />

                {/* Dano / Cura — empilhar em coluna no celular gastava cinco
                    linhas cheias de rolagem; campo e botões dividem a linha. */}
                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mb: 1.5 }}>
                    <TextField
                        type="number"
                        size="small"
                        label={tr("Valor", 'Amount')}
                        value={amountInput}
                        onChange={(e) => setAmountInput(e.target.value)}
                        onKeyDown={(e) => { if (e.key === 'Enter') handleDamage() }}
                        inputProps={{ min: 0, inputMode: 'numeric' }}
                        sx={{ width: 100, flexShrink: 0 }}
                    />
                    <Button
                        variant="contained"
                        color="error"
                        disabled={!hasAmount}
                        onClick={handleDamage}
                        sx={{ fontWeight: 700, flex: '1 1 60px' }}
                    >
                        {tr('Dano', 'Damage')}</Button>
                    <Button
                        variant="contained"
                        color="success"
                        disabled={!hasAmount}
                        onClick={handleHeal}
                        sx={{ fontWeight: 700, flex: '1 1 60px' }}
                    >
                        {tr('Curar', 'Heal')}</Button>
                </Box>

                {/* PV temporários + Restaurar */}
                <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1 }}>
                    <TextField
                        type="number"
                        size="small"
                        label={tr("PV temp", 'Temp HP')}
                        value={tempInput}
                        onChange={(e) => setTempInput(e.target.value)}
                        onKeyDown={(e) => { if (e.key === 'Enter') handleSetTemp() }}
                        inputProps={{ min: 0, inputMode: 'numeric' }}
                        sx={{ width: 100, flexShrink: 0 }}
                    />
                    <Button
                        variant="outlined"
                        color="info"
                        disabled={!hasTemp}
                        onClick={handleSetTemp}
                        sx={{ flex: '1 1 60px' }}
                    >
                        {tr('Definir', 'Set')}</Button>
                    <Button
                        variant="text"
                        color="inherit"
                        startIcon={<RestoreIcon />}
                        onClick={resetFull}
                        sx={{ flex: '1 1 60px', ml: 'auto' }}
                    >
                        {tr('Restaurar', 'Restore')}</Button>
                </Box>
            </CardContent>
        </Card>
    )
}
