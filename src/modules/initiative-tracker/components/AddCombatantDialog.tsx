import { useRef, useState } from 'react'
import {
    Alert,
    Box,
    Button,
    Card,
    CardActionArea,
    CardContent,
    CircularProgress,
    Dialog,
    DialogContent,
    DialogTitle,
    MenuItem,
    Stack,
    Tab,
    Tabs,
    TextField,
    Typography,
    useMediaQuery,
    useTheme,
} from '@mui/material'
import { Check as CheckIcon, CloudUpload as UploadIcon, Person as PersonIcon } from '@mui/icons-material'
import { gold, green, ink, parchment, greenInk, onFrame } from '../../../theme'
import { loadPresetJson, presetKey, type CharacterPreset } from '../../character-viewer/campaignPresets'
import { usePublishedSheets } from '../../character-viewer/usePublishedSheets'
import { charSlugFromName } from '../../character-viewer/charId'
import { parseCharacterJson } from '../../../pathbuilder/types'
import { npcFromManual, pcFromBuild } from '../importCharacter'
import { CREATURE_SIZES, type CreatureSize } from '../../battle-map/geometry'
import { AonCreatureSearch } from './AonCreatureSearch'
import type { Combatant } from '../types'
import { tr } from '../../../i18n'

interface Props {
    tab: number
    onTab: (tab: number) => void
    open: boolean
    onClose: () => void
    onAdd: (combatants: Combatant[]) => void
    /** Slugs já no encontro, para não importar o mesmo personagem duas vezes. */
    existingSlugs: string[]
}

export const AddCombatantDialog = ({ open, onClose, onAdd, existingSlugs, tab, onTab }: Props) => {
    const theme = useTheme()
    const fullScreen = useMediaQuery(theme.breakpoints.down('sm'))

    /**
     * `close: false` serve para adicionar mantendo o diálogo aberto — é o que a
     * aba de personagens usa quando parte da seleção falhou: as fichas que
     * carregaram entram e a mensagem sobre as que faltaram continua à vista.
     */
    const add = (combatants: Combatant[], close = true) => {
        if (combatants.length > 0) onAdd(combatants)
        if (close) onClose()
    }

    return (
        <Dialog open={open} onClose={onClose} fullScreen={fullScreen} maxWidth="sm" fullWidth>
            <DialogTitle sx={{ fontWeight: 700, pb: 0 }}>{tr('Adicionar ao combate', 'Add to combat')}</DialogTitle>

            <Tabs
                value={tab}
                onChange={(_, v) => onTab(v)}
                variant="fullWidth"
                sx={{ borderBottom: `2px solid ${gold.main}`, mt: 1 }}
            >
                <Tab label={tr("Personagem", 'Character')} />
                <Tab label={tr("Monstro", 'Monster')} />
                <Tab label={tr("Buscar AON", 'Search AON')} />
            </Tabs>

            <DialogContent sx={{ px: { xs: 1.5, sm: 3 }, pt: 2 }}>
                {tab === 0 && <CharacterTab onAdd={add} existingSlugs={existingSlugs} />}
                {tab === 1 && <ManualTab onAdd={add} />}
                {tab === 2 && <AonCreatureSearch onAdd={add} />}
            </DialogContent>
        </Dialog>
    )
}

// --- Aba 1: personagens da mesa (fixos e publicados) ou arquivo de ficha -------------------

const CharacterTab = ({
    onAdd,
    existingSlugs,
}: {
    onAdd: (c: Combatant[], close?: boolean) => void
    existingSlugs: string[]
}) => {
    const inputRef = useRef<HTMLInputElement>(null)
    const { levelOf, characters } = usePublishedSheets()
    const [selected, setSelected] = useState<Set<string>>(new Set())
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState<string | null>(null)

    // Quem já está no combate não entra na seleção nem no "selecionar todos".
    // Pelo nome da FICHA, não pelo rótulo: "Ceros" e "Cerosqualhanthallas" dão slugs diferentes.
    const inCombat = (p: CharacterPreset) => existingSlugs.includes(charSlugFromName(p.sheetName))
    const available = characters.filter((p) => !inCombat(p))
    const allSelected = available.length > 0 && available.every((p) => selected.has(presetKey(p)))

    const toggle = (key: string) => {
        setSelected((prev) => {
            const next = new Set(prev)
            if (next.has(key)) next.delete(key)
            else next.add(key)
            return next
        })
    }

    const toggleAll = () => {
        setSelected(allSelected ? new Set() : new Set(available.map(presetKey)))
    }

    const buildFrom = (json: unknown, preset?: { filename: string; klass: string; name: string }) =>
        pcFromBuild(parseCharacterJson(json), preset)

    /**
     * Carrega as fichas em paralelo. Uma que falhe NÃO derruba as outras: as que
     * vieram entram no combate e só as que faltaram viram mensagem — refazer a
     * seleção inteira por causa de um arquivo seria pior do que o problema.
     */
    const addSelected = async () => {
        const chosen = characters.filter((p) => selected.has(presetKey(p)))
        if (chosen.length === 0) return
        setLoading(true)
        setError(null)

        const results = await Promise.all(chosen.map(async (preset) => {
            try {
                // A versão publicada pela mesa, se houver — senão o combatente
                // entraria com o PV e a CA do nível anterior.
                const { json } = await loadPresetJson(preset)
                const combatant = buildFrom(json, {
                    filename: preset.filename,
                    klass: preset.class,
                    name: preset.name,
                })
                return { preset, combatant }
            } catch {
                return { preset, combatant: null }
            }
        }))
        setLoading(false)

        const ok = results.filter((r) => r.combatant !== null).map((r) => r.combatant as Combatant)
        const failed = results.filter((r) => r.combatant === null).map((r) => r.preset)

        if (failed.length === 0) {
            onAdd(ok)
            return
        }
        // Mantém o diálogo aberto para a mensagem não sumir junto com ele.
        onAdd(ok, false)
        setSelected(new Set(failed.map(presetKey)))
        setError(
            failed.length === 1
                ? tr(`Não foi possível carregar a ficha de ${failed[0].name}.`, `Couldn't load ${failed[0].name}'s sheet.`)
                : tr(`Não foi possível carregar: ${failed.map((p) => p.name).join(', ')}.`, `Couldn't load: ${failed.map((p) => p.name).join(', ')}.`),
        )
    }

    const count = selected.size

    return (
        <Box>
            {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1, flexWrap: 'wrap' }}>
                <Typography variant="overline" sx={{ color: ink.secondary }}>
                    {tr('Personagens da mesa', 'Table characters')}</Typography>
                <Button size="small" onClick={toggleAll} disabled={available.length === 0 || loading}>
                    {allSelected ? tr('Limpar seleção', 'Clear selection') : tr('Selecionar todos', 'Select all')}
                </Button>
            </Box>

            <Box
                sx={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))',
                    gap: 1,
                    mt: 0.5,
                    mb: 1.5,
                }}
            >
                {characters.map((preset) => {
                    const already = inCombat(preset)
                    const isSelected = selected.has(presetKey(preset))
                    return (
                        <Card
                            key={presetKey(preset)}
                            sx={{
                                opacity: already ? 0.5 : 1,
                                borderColor: isSelected ? gold.main : undefined,
                                borderWidth: isSelected ? 2 : 1,
                            }}
                        >
                            <CardActionArea
                                disabled={already || loading}
                                onClick={() => toggle(presetKey(preset))}
                                aria-pressed={isSelected}
                                sx={{ backgroundColor: isSelected ? parchment.sunken : undefined }}
                            >
                                <CardContent sx={{ p: 1.5, '&:last-child': { pb: 1.5 }, textAlign: 'center' }}>
                                    {isSelected
                                        ? <CheckIcon sx={{ color: gold.deep }} />
                                        : <PersonIcon sx={{ color: greenInk.main }} />}
                                    <Typography sx={{ fontWeight: 700, overflowWrap: 'anywhere' }}>{preset.name}</Typography>
                                    <Typography variant="caption" sx={{ color: ink.secondary }}>
                                        {already ? tr('já no combate', 'already in combat') : `${preset.class} ${levelOf(preset)}`}
                                    </Typography>
                                </CardContent>
                            </CardActionArea>
                        </Card>
                    )
                })}
            </Box>

            <Button
                fullWidth
                variant="contained"
                onClick={addSelected}
                disabled={count === 0 || loading}
                startIcon={loading ? <CircularProgress size={16} color="inherit" /> : undefined}
                sx={{ mb: 2.5 }}
            >
                {loading
                    ? tr('Carregando…', 'Loading…')
                    : count === 0
                        ? tr('Selecione ao menos um personagem', 'Select at least one character')
                        : tr(`Adicionar ${count} ${count > 1 ? 'personagens' : 'personagem'}`, `Add ${count} ${count > 1 ? 'characters' : 'character'}`)}
            </Button>

            {characters.length === 0 && (
                <Typography variant="body2" sx={{ color: ink.secondary, mb: 2 }}>
                    {tr('Nenhuma ficha publicada na mesa ainda. Crie o personagem no Criador e aplique na mesa.', 'No sheets published at this table yet. Build the character in the Builder and apply it to the table.')}</Typography>
            )}

            {/* Ficha fora da mesa (arquivo antigo do Pathbuilder): caminho secundário. */}
            <Button
                fullWidth
                variant="text"
                size="small"
                startIcon={<UploadIcon />}
                onClick={() => inputRef.current?.click()}
                disabled={loading}
            >
                {tr('Carregar arquivo de ficha (JSON)', 'Load a sheet file (JSON)')}</Button>
            <input
                ref={inputRef}
                type="file"
                accept="application/json,.json"
                // Vários de uma vez, pela mesma razão dos presets: um grupo
                // inteiro é o caso normal no começo da sessão.
                multiple
                hidden
                onChange={async (e) => {
                    const files = Array.from(e.target.files ?? [])
                    e.target.value = ''
                    if (files.length === 0) return
                    setError(null)

                    const built: Combatant[] = []
                    const bad: string[] = []
                    const repeated: string[] = []
                    // Quem já está no combate, ou veio duas vezes na mesma seleção,
                    // não entra de novo: os dois cartões dividiriam o mesmo PV da mesa.
                    const seen = new Set(existingSlugs)
                    for (const file of files) {
                        try {
                            const pc = buildFrom(JSON.parse(await file.text()))
                            if (seen.has(pc.slug)) {
                                repeated.push(pc.name)
                                continue
                            }
                            seen.add(pc.slug)
                            built.push(pc)
                        } catch {
                            bad.push(file.name)
                        }
                    }

                    if (bad.length === 0 && repeated.length === 0) {
                        onAdd(built)
                        return
                    }
                    onAdd(built, false)
                    setError([
                        bad.length > 0
                            ? tr(`Arquivo de ficha inválido (aceita o JSON do Criador ou do Pathbuilder): ${bad.join(', ')}.`, `Invalid sheet file (takes the Builder's or Pathbuilder's JSON): ${bad.join(', ')}.`)
                            : null,
                        repeated.length > 0 ? tr(`Já está no combate: ${repeated.join(', ')}.`, `Already in combat: ${repeated.join(', ')}.`) : null,
                    ].filter(Boolean).join(' '))
                }}
            />
        </Box>
    )
}

// --- Aba 2: monstro digitado à mão ------------------------------------------

const ManualTab = ({ onAdd }: { onAdd: (c: Combatant[]) => void }) => {
    const [name, setName] = useState('')
    const [hp, setHp] = useState('')
    const [ac, setAc] = useState('')
    const [level, setLevel] = useState('')
    const [initiative, setInitiative] = useState('')
    const [quantity, setQuantity] = useState('1')
    const [size, setSize] = useState<CreatureSize>('Medium')

    const digits = (v: string) => v.replace(/\D/g, '')
    const valid = name.trim().length > 0 && parseInt(hp, 10) > 0

    const handleAdd = () => {
        if (!valid) return
        const count = Math.min(20, Math.max(1, parseInt(quantity, 10) || 1))
        const base = {
            name: name.trim(),
            maxHp: parseInt(hp, 10),
            ac: parseInt(ac, 10) || 10,
            level: parseInt(level, 10) || 0,
            initiative: parseInt(initiative, 10) || 0,
            size,
        }
        onAdd(Array.from({ length: count }, (_, i) =>
            npcFromManual({ ...base, name: count > 1 ? `${base.name} ${i + 1}` : base.name }),
        ))
    }

    return (
        <Box>
            <Stack spacing={2}>
                <TextField
                    autoFocus
                    fullWidth
                    label={tr("Nome", 'Name')}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                />
                <Box
                    sx={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fit, minmax(110px, 1fr))',
                        gap: 1.5,
                    }}
                >
                    <TextField label={tr("PV", 'HP')} value={hp} onChange={(e) => setHp(digits(e.target.value))}
                        inputProps={{ inputMode: 'numeric' }} />
                    <TextField label={tr("CA", 'AC')} value={ac} onChange={(e) => setAc(digits(e.target.value))}
                        inputProps={{ inputMode: 'numeric' }} />
                    <TextField label={tr("Nível", 'Level')} value={level} onChange={(e) => setLevel(digits(e.target.value))}
                        inputProps={{ inputMode: 'numeric' }} />
                    <TextField label={tr("Iniciativa", 'Initiative')} value={initiative}
                        onChange={(e) => setInitiative(digits(e.target.value))}
                        inputProps={{ inputMode: 'numeric' }} />
                    <TextField label={tr("Quantidade", 'Amount')} value={quantity}
                        onChange={(e) => setQuantity(digits(e.target.value))}
                        inputProps={{ inputMode: 'numeric' }} />
                </Box>
                {/* O token no mapa ocupa o espaço do tamanho, como o de um monstro da AON. */}
                <TextField
                    select
                    fullWidth
                    label={tr("Tamanho", 'Size')}
                    value={size}
                    onChange={(e) => setSize(e.target.value as CreatureSize)}
                    helperText={tr(`Espaço no mapa: ${CREATURE_SIZES.find((s) => s.value === size)?.space}`, `Space on the map: ${CREATURE_SIZES.find((s) => s.value === size)?.space}`)}
                >
                    {CREATURE_SIZES.map((s) => (
                        <MenuItem key={s.value} value={s.value}>
                            <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'baseline', columnGap: 1 }}>
                                <span>{s.label}</span>
                                <Typography component="span" variant="caption" sx={{ color: ink.secondary }}>
                                    {s.space}
                                </Typography>
                            </Box>
                        </MenuItem>
                    ))}
                </TextField>
                <Typography variant="caption" sx={{ color: ink.secondary }}>
                    {tr('Resistências e fraquezas podem ser ajustadas depois, no cartão do combatente.', 'Resistances and weaknesses can be adjusted later, on the combatant\'s card.')}</Typography>
            </Stack>

            <Button
                fullWidth
                variant="contained"
                disabled={!valid}
                onClick={handleAdd}
                sx={{ mt: 2.5, backgroundColor: green.main, color: onFrame.page }}
            >
                {tr('Adicionar', 'Add')}</Button>
        </Box>
    )
}
