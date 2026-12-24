import { useState } from 'react'
import { chrome, displayFont, EMBLEM_ENAMEL, gold, green } from '../../../theme'
import {
    Box,
    Button,
    Card,
    Chip,
    LinearProgress,
    TextField,
} from '@mui/material'
import {
    HealthAndSafety as TempIcon,
    Restore as RestoreIcon,
} from '@mui/icons-material'
import type { BuildInfo } from '../../../pathbuilder/types'
import { ResourceTitle } from './ResourceCard'
import { SheetEmblem } from './SheetEmblem'
import { emblemMotion } from './sheetStyles'
import { useHpTracker } from './useHpTracker'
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
    const { current, temp, applyDamage, applyHealing, setTemp, resetFull } = useHpTracker(hpKeyFor(build), maxHp, legacyCharKey(build))

    const [amountInput, setAmountInput] = useState('')
    const [tempInput, setTempInput] = useState('')

    const amount = parseInt(amountInput, 10)
    const hasAmount = Number.isFinite(amount) && amount > 0
    const tempValue = parseInt(tempInput, 10)
    const hasTemp = Number.isFinite(tempValue) && tempValue >= 0

    const feedback = useHpFeedback(current, temp)

    const ratio = maxHp > 0 ? current / maxHp : 0
    // Os degraus do `hpBarColor`, com as tintas que leem sobre a faixa verde nos dois temas.
    const barColor = ratio > 0.5 ? chrome.online : ratio > 0.25 ? gold.bright : chrome.linkMissing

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
        <Card sx={{ containerType: 'inline-size', alignSelf: 'stretch', display: 'flex', flexDirection: 'column', borderRadius: 3,
            '& input::-webkit-inner-spin-button, & input::-webkit-outer-spin-button': { WebkitAppearance: 'none' },
            '& .MuiButton-root, & .MuiOutlinedInput-root': { borderRadius: 2 }, animation: feedback.animation }}>
            {/* A faixa verde da CA: emblema, título e o número em ouro. */}
            <Box sx={{ ...emblemMotion, color: chrome.text, px: { xs: 1.5, sm: 2 }, py: 1.75, flex: 1,
                display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 1.25,
                background: `radial-gradient(ellipse at 50% 0, ${green.mid}, ${green.deepest} 85%)` }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.75 }}>
                    <SheetEmblem mark="heart" color={EMBLEM_ENAMEL.hp} size={76} />
                    <Box sx={{ flex: 1, minWidth: 0 }}>
                        <ResourceTitle sx={{ color: chrome.text }}>{tr('Pontos de Vida', 'Hit Points')}</ResourceTitle>
                        <Box sx={{ display: 'flex', alignItems: 'baseline', flexWrap: 'wrap', gap: .75, fontFamily: displayFont, fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>
                            <Box component="span" sx={{ fontSize: '2.5rem', lineHeight: 1.15, color: gold.bright }}>{feedback.shown}</Box>
                            <Box component="span" sx={{ fontSize: '1.35rem', color: chrome.textSoft }}>/ {maxHp}</Box>
                            {/* Âncora de largura zero: o delta nasce à direita do máximo. */}
                            <Box sx={{ position: 'relative', alignSelf: 'flex-start' }}>
                                <FloatingDeltas deltas={feedback.deltas} onFrame />
                            </Box>
                        </Box>
                    </Box>
                </Box>

                <LinearProgress
                    variant="determinate"
                    value={Math.min(100, ratio * 100)}
                    sx={{
                        height: 12,
                        borderRadius: 5,
                        border: `1px solid ${gold.main}`,
                        backgroundColor: green.deepest,
                        '& .MuiLinearProgress-bar': { backgroundColor: barColor, borderRadius: 5, transition: 'none', '@media (prefers-reduced-motion: no-preference)': { transition: 'transform 0.6s cubic-bezier(.2,.8,.2,1), background-color 0.6s' } },
                    }}
                />

                {(current === 0 || maxHpDelta !== 0 || temp > 0) && (
                    <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: .75, '& .MuiChip-outlined': { fontWeight: 700, color: chrome.text, borderColor: gold.main } }}>
                        {current === 0 && <Chip label={tr("Inconsciente / Morrendo", 'Unconscious / Dying')} size="small" color="error" sx={{ fontWeight: 700 }} />}
                        {maxHpDelta !== 0 && <Chip label={tr(`${maxHpDelta} máx · condição`, `${maxHpDelta} max · condition`)} size="small" variant="outlined" />}
                        {temp > 0 && <Chip icon={<TempIcon sx={{ fontSize: '1rem', '&&': { color: gold.bright } }} />} label={`+${temp} temp`} size="small" variant="outlined" />}
                    </Box>
                )}
            </Box>

            <Box sx={{ p: { xs: 1.5, sm: 2 },
                '@container (max-width: 345px)': { '& .MuiTextField-root': { width: 82 }, '& .MuiButton-root': { px: .5 },
                    '& .MuiButton-startIcon': { display: 'none' } } }}>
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
            </Box>
        </Card>
    )
}
