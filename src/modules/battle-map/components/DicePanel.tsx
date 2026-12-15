import { useState } from 'react'
import { Box, Button, IconButton, Paper, TextField, ToggleButton, ToggleButtonGroup, Typography } from '@mui/material'
import { Add as PlusIcon, Casino as DiceIcon, Remove as MinusIcon } from '@mui/icons-material'
import { Die3D } from '../../../motion/D20'
import { chrome, gold, green, parchment, rule, DRAW_COLORS, ink } from '../../../theme'
import {
    DICE,
    MAX_BONUS,
    MAX_DICE,
    clampBonus,
    clampCount,
    formulaText,
    rollDice,
    type DieFaces,
} from '../dice'
import type { TableRoll } from '../../../dice/tableRoll'
import { ColorSwatches } from './ColorSwatches'
import { tr } from '../../../i18n'

const KEY = 'pf2e:map:dice'

interface Prefs { faces: DieFaces; count: number; bonus: number; color: string; name: string }

function loadPrefs(): Prefs {
    const fallback: Prefs = { faces: 20, count: 1, bonus: 0, color: DRAW_COLORS[0].hex, name: '' }
    try {
        const raw = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Partial<Prefs> | null
        if (!raw) return fallback
        return {
            faces: DICE.find((d) => d === raw.faces) ?? fallback.faces,
            count: clampCount(Number(raw.count)),
            bonus: clampBonus(Number(raw.bonus)),
            color: DRAW_COLORS.find((c) => c.hex === raw.color)?.hex ?? fallback.color,
            name: typeof raw.name === 'string' ? raw.name.slice(0, 24) : '',
        }
    } catch {
        return fallback
    }
}

interface Props {
    onRoll: (roll: TableRoll) => void
    /**
     * Quem rola, quando já se sabe (a Ficha Virtual): o nome e a cor do personagem
     * valem, e os campos de nome e cor somem. O painel também deixa de flutuar
     * sobre o mapa e ocupa o fluxo da página.
     */
    identity?: { by: string; color: string }
}

/** Número inteiro com − / +, e rascunho só confirmado no blur/Enter (digitar "1" a caminho de "10"). */
const Stepper = ({ label, value, min, max, onChange }: {
    label: string
    value: number
    min: number
    max: number
    onChange: (n: number) => void
}) => {
    const [draft, setDraft] = useState<string | null>(null)
    const commit = () => {
        if (draft !== null) {
            const n = Number(draft)
            if (Number.isFinite(n)) onChange(Math.min(max, Math.max(min, Math.round(n))))
        }
        setDraft(null)
    }
    return (
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, justifyContent: 'space-between', flex: '1 1 150px', '& .MuiIconButton-root': { width: 36, height: 36 } }}>
            <IconButton size="small" aria-label={tr(`Diminuir ${label}`, `Decrease ${label}`)} disabled={value <= min} onClick={() => onChange(value - 1)}>
                <MinusIcon fontSize="small" />
            </IconButton>
            <TextField
                size="small"
                label={label}
                value={draft ?? String(value)}
                onChange={(e) => setDraft(e.target.value)}
                onBlur={commit}
                onKeyDown={(e) => { if (e.key === 'Enter') { e.stopPropagation(); commit() } }}
                slotProps={{ htmlInput: { inputMode: 'numeric', style: { textAlign: 'center' } } }}
                sx={{ flex: 1, minWidth: 0 }}
            />
            <IconButton size="small" aria-label={tr(`Aumentar ${label}`, `Increase ${label}`)} disabled={value >= max} onClick={() => onChange(value + 1)}>
                <PlusIcon fontSize="small" />
            </IconButton>
        </Box>
    )
}

/**
 * Rolador de dados. Não é uma ferramenta do mapa — abre por um botão da barra
 * e não troca a ferramenta ativa, para poder rolar com a régua na mão.
 * O que se rola vai para a mesa inteira (`roll:<id>`, como o ping).
 */
export const DicePanel = ({ onRoll, identity }: Props) => {
    const [prefs, setPrefs] = useState<Prefs>(loadPrefs)
    const [last, setLast] = useState<TableRoll | null>(null)
    const patch = (p: Partial<Prefs>) => {
        if ('color' in p || 'count' in p || 'bonus' in p || 'faces' in p) setLast(null)
        const next = { ...prefs, ...p }
        setPrefs(next)
        try { localStorage.setItem(KEY, JSON.stringify(next)) } catch { /* só nesta aba */ }
    }
    const roll = () => {
        const result = rollDice(
            prefs.count,
            prefs.faces,
            prefs.bonus,
            identity?.by ?? (prefs.name.trim() || tr('Jogador', 'Player')),
            identity?.color ?? prefs.color,
        )
        onRoll(result)
        setLast(result)
    }
    const formula = formulaText(prefs.count, prefs.faces, prefs.bonus)
    const result = last?.title === formula && last.color === (identity?.color ?? prefs.color) ? last.free : null

    return (
        <Paper
            elevation={6}
            onPointerDown={(e) => e.stopPropagation()}
            onDoubleClick={(e) => e.stopPropagation()}
            sx={{
                ...(identity
                    ? { width: '100%' }
                    : { position: 'absolute', right: 76, bottom: 12, width: 370, zIndex: 3, maxHeight: 'calc(100% - 24px)', overflowY: 'auto' }),
                p: 1.5, borderRadius: 2.5, bgcolor: parchment.paper, border: `1px solid ${rule}`,
                display: 'flex',
                flexDirection: 'column',
                gap: 1.25,
            }}
        >
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, p: 1.5, borderRadius: 2, color: chrome.text,
                background: `radial-gradient(circle at 14% 45%, ${green.light}, ${green.main} 27%, ${chrome.hero} 76%)` }}>
                <Box key={result ? last?.id : prefs.faces} sx={{ width: prefs.faces === 100 ? 118 : 80, height: 80, flexShrink: 0 }}>
                    <Die3D color={identity?.color ?? prefs.color} value={result?.dice[0]?.value ?? prefs.faces} sides={prefs.faces} animate={!!result} duration={700} />
                </Box>
                <Box role="status" sx={{ minWidth: 0, overflowWrap: 'anywhere' }}>
                    <Typography sx={{ color: gold.bright, fontWeight: 700, letterSpacing: '.1em', fontSize: '.75rem', textTransform: 'uppercase' }}>
                        {result ? tr('Total', 'Total') : tr('Rolagem livre', 'Free roll')}
                    </Typography>
                    <Typography variant="h3" component="p">{result ? result.total : formula}</Typography>
                    <Typography variant="body2" sx={{ color: chrome.textSoft }}>
                        {result ? formula + ' · ' + result.dice.slice(0, 8).map(d => d.value).join(', ') + (result.dice.length > 8 ? '…' : '') : tr('Visível para a mesa', 'Visible to the table')}
                    </Typography>
                </Box>
            </Box>
            <ToggleButtonGroup
                size="small"
                exclusive
                fullWidth
                value={prefs.faces}
                onChange={(_, v: DieFaces | null) => { if (v) patch({ faces: v }) }}
            >
                {DICE.map((d) => (
                    <ToggleButton key={d} value={d} aria-label={`d${d}`} sx={{ px: .25, fontWeight: 700, minHeight: 42, flex: 1,
                        '&.Mui-selected, &.Mui-selected:hover': { bgcolor: green.main, color: chrome.text } }}>
                        d{d}
                    </ToggleButton>
                ))}
            </ToggleButtonGroup>

            <Box sx={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 1 }}>
                <Stepper label={tr("Dados", 'Dice')} value={prefs.count} min={1} max={MAX_DICE} onChange={(count) => patch({ count })} />
                <Stepper label={tr("Bônus", 'Bonus')} value={prefs.bonus} min={-MAX_BONUS} max={MAX_BONUS} onChange={(bonus) => patch({ bonus })} />
            </Box>

            {!identity && (
                <>
                    <Box>
                        <Typography variant="caption" sx={{ color: ink.secondary }}>{tr('Cor dos dados', 'Dice color')}</Typography>
                        <ColorSwatches value={prefs.color} onChange={(color) => patch({ color })} />
                    </Box>

                    <TextField
                        size="small"
                        label={tr("Seu nome (aparece para a mesa)", 'Your name (shown to the table)')}
                        value={prefs.name}
                        onChange={(e) => patch({ name: e.target.value.slice(0, 24) })}
                        onKeyDown={(e) => { if (e.key === 'Enter') roll() }}
                    />
                </>
            )}

            <Button variant="contained" startIcon={<DiceIcon />} onClick={roll} sx={{ fontWeight: 700, minHeight: 46 }}>
                {tr('Rolar ', 'Roll ')}{formula}
            </Button>
        </Paper>
    )
}
