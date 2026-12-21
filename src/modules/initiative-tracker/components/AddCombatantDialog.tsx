import { useLayoutEffect, useRef, useState } from 'react'
import {
    Alert,
    Box,
    Button,
    ButtonBase,
    CircularProgress,
    Dialog,
    DialogContent,
    DialogTitle,
    IconButton,
    InputBase,
    MenuItem,
    Stack,
    Tab,
    Tabs,
    TextField,
    Typography,
    useMediaQuery,
    useTheme,
} from '@mui/material'
import { Add, Remove, Close, Favorite, Shield, Stars, Bolt, Groups, Whatshot, ManageSearch, Check as CheckIcon, CloudUpload as UploadIcon } from '@mui/icons-material'
import { gold, green, ink, parchment, greenInk, onFrame, chrome, MAP_BACKDROP, HP_COLOR, MAGUS_COLOR, MYTHIC_COLOR } from '../../../theme'
import { loadPresetJson, presetKey, type CharacterPreset } from '../../character-viewer/campaignPresets'
import { usePublishedSheets } from '../../character-viewer/usePublishedSheets'
import { charSlugFromName } from '../../character-viewer/charId'
import { parseCharacterJson } from '../../../pathbuilder/types'
import { SAVES } from '../../character-viewer/checks'
import { npcFromManual, pcFromBuild } from '../importCharacter'
import { CREATURE_SIZES, type CreatureSize } from '../../battle-map/geometry'
import { AonCreatureSearch } from './AonCreatureSearch'
import type { Combatant } from '../types'
import { BeastMark } from './EncounterArt'
import { RecruitArt } from './RecruitArt'
import { recruitStyle } from './recruitStyle'
import { useReducedMotion } from '../../../motion/motion'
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

    const content = useRef<HTMLDivElement>(null)
    const previous = useRef(tab)
    const reduced = useReducedMotion()
    useLayoutEffect(() => {
        const direction = Math.sign(tab - previous.current)
        previous.current = tab
        if (!direction || !content.current) return
        content.current.scrollTop = 0
        if (reduced) return
        const anim = content.current.animate([{ opacity: .35, transform: 'translateX(' + direction * 16 + 'px)' }, { opacity: 1, transform: 'none' }], { duration: 230, easing: 'ease-out' })
        return () => anim.cancel()
    }, [tab, reduced])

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
        <Dialog open={open} onClose={onClose} fullScreen={fullScreen} maxWidth="md" fullWidth slotProps={{ paper: { sx: { maxWidth: 760, overflowX: "hidden" } } }}>
            <DialogTitle sx={{ fontWeight: 700, display: 'flex', gap: 1, alignItems: 'center', justifyContent: 'space-between' }}>{tr('Adicionar ao combate', 'Add to combat')}
                <IconButton onClick={onClose} aria-label={tr('Fechar', 'Close')}><Close /></IconButton>
            </DialogTitle>

            <Tabs
                value={tab}
                onChange={(_, v) => onTab(v)}
                variant="fullWidth"
                sx={{ flexShrink: 0, bgcolor: green.deepest, p: .75, '& .MuiTabs-indicator': { display: 'none' },
                    '& .MuiTab-root': { color: onFrame.page, minWidth: 0, minHeight: 48, px: .25, py: 1, fontSize: { xs: 12, sm: 14 }, textTransform: 'none',
                        borderRadius: 2, flexDirection: { xs: 'column', sm: 'row' }, gap: .65, '& svg': { m: 0 }, '&.Mui-focusVisible': { outline: '2px solid ' + chrome.text, outlineOffset: -3 } },
                    '& .MuiTab-root.Mui-selected': { bgcolor: gold.bright, color: green.deepest, fontWeight: 700 } }}
            >
                <Tab icon={<Groups />} label={tr("Personagem", 'Character')} />
                <Tab icon={<Whatshot />} label={tr("Monstro", 'Monster')} />
                <Tab icon={<ManageSearch />} label={tr("Buscar AON", 'Search AON')} />
            </Tabs>

            <DialogContent ref={content} sx={{ pb: 1.75, px: { xs: 1.5, sm: 3 }, pt: 2 }}>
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
    const importButton = <Button size="small" startIcon={<UploadIcon />} onClick={() => inputRef.current?.click()} disabled={loading}>
        {tr('Importar JSON', 'Import JSON')}
    </Button>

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

            <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(2,minmax(0,1fr))' }, gap: 1.25, mt: 1, mb: 2 }}>
                {characters.map(preset => {
                    const key = presetKey(preset)
                    const already = inCombat(preset)
                    const chosen = selected.has(key)
                    const { tint } = recruitStyle(preset.class)
                    return <ButtonBase key={key} disabled={already || loading} aria-pressed={chosen} onClick={() => toggle(key)}
                        sx={{ display: 'flex', textAlign: 'left', gap: .75, pr: 1.5, borderRadius: 3, overflow: 'hidden',
                            background: 'radial-gradient(circle at 12% 75%, ' + tint + '99, transparent 48%), linear-gradient(115deg,' + MAP_BACKDROP + ',' + green.deepest + ')',
                            color: chrome.text, opacity: already ? .62 : 1,
                            boxShadow: chosen ? '0 0 0 3px ' + gold.bright : 'none',
                            '&.Mui-focusVisible': { outline: '3px solid ' + greenInk.light, outlineOffset: 3 },
                            '@media (prefers-reduced-motion: no-preference)': {
                                transition: 'box-shadow 220ms, transform 220ms',
                                '& .portrait, & .check': { transition: 'transform 320ms cubic-bezier(.2,.8,.35,1.4)' },
                                '&:hover .portrait, &[aria-pressed=true] .portrait': { transform: 'scale(1.08)' },
                                '&[aria-pressed=true] .check': { transform: 'rotate(360deg)' },
                                '&:active': { transform: 'scale(.98)' },
                            } }}>
                        <Box className="portrait" sx={{ display: 'grid', placeItems: 'center', width: 94, minHeight: 86, flexShrink: 0, transformOrigin: 'bottom' }}>
                            <RecruitArt slug={preset.slug ?? charSlugFromName(preset.sheetName)} klass={preset.class} />
                        </Box>
                        <Box sx={{ flex: 1, py: 1, overflowWrap: 'anywhere' }}>
                            <Typography sx={{ fontWeight: 700, fontSize: 18, lineHeight: 1.15 }}>{preset.name}</Typography>
                            <Typography variant="body2" sx={{ mt: .5, color: onFrame.page }}>
                                {already ? tr('Já no combate', 'Already in combat') : tr(`${preset.class} · Nv. ${levelOf(preset)}`, `${preset.class} · Lv. ${levelOf(preset)}`)}
                            </Typography>
                        </Box>
                        <Box className="check" sx={{ borderRadius: '50%', width: 30, height: 30, display: 'grid', placeItems: 'center',
                            border: '1px solid ' + gold.bright, bgcolor: chosen ? gold.bright : 'transparent', color: chosen ? green.deepest : gold.bright }}>
                            {chosen || already ? <CheckIcon fontSize="small" /> : <Add fontSize="small" />}
                        </Box>
                    </ButtonBase>
                })}
                {characters.length % 2 === 1 && <Box sx={{ display: { xs: 'none', sm: 'grid' }, border: '1px dashed ' + gold.main, borderRadius: 3 }}>
                    {importButton}
                </Box>}
            </Box>

            {characters.length === 0 && (
                <Typography variant="body2" sx={{ color: ink.secondary, mb: 2 }}>
                    {tr('Nenhuma ficha publicada na mesa ainda. Crie o personagem no Criador e aplique na mesa.', 'No sheets published at this table yet. Build the character in the Builder and apply it to the table.')}</Typography>
            )}

            {/* Ficha fora da mesa (arquivo exportado do Criador): caminho secundário. */}
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1, position: 'sticky', bottom: -14,
                bgcolor: parchment.paper, py: 1, zIndex: 1, borderTop: '1px solid ' + gold.main + '55' }}>
                <Box sx={{ display: characters.length % 2 ? { xs: 'block', sm: 'none' } : 'block' }}>{importButton}</Box>
                <Button variant="contained" onClick={addSelected} disabled={!count || loading}
                    startIcon={loading ? <CircularProgress size={16} color="inherit" /> : <Groups />} sx={{ borderRadius: 3, px: 2, ml: "auto" }}>
                    {loading ? tr('Carregando…', 'Loading…') : !count ? tr('Adicionar', 'Add') : tr(`Adicionar (${count})`, `Add (${count})`)}
                </Button>
            </Box>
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
                            ? tr(`Arquivo de ficha inválido (aceita o JSON do Criador): ${bad.join(', ')}.`, `Invalid sheet file (takes the Builder's JSON): ${bad.join(', ')}.`)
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
    const [saves, setSaves] = useState<Record<string, string>>({})
    const [ac, setAc] = useState('')
    const [level, setLevel] = useState('')
    const [initiative, setInitiative] = useState('')
    const [quantity, setQuantity] = useState('1')
    const [size, setSize] = useState<CreatureSize>('Medium')

    const digits = (v: string) => v.replace(/\D/g, '')
    const valid = name.trim().length > 0 && parseInt(hp, 10) > 0

    const count = Math.min(20, Math.max(1, parseInt(quantity, 10) || 1))
    const handleAdd = () => {
        if (!valid) return
        const base = {
            name: name.trim(),
            maxHp: parseInt(hp, 10),
            saves: Object.fromEntries(Object.entries(saves)
                .filter(([, value]) => /^[+-]?\d+$/.test(value) && Number.isSafeInteger(Number(value)))
                .map(([key, value]) => [key, Number(value)])),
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
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, borderRadius: 3, p: 2, color: chrome.text,
                    background: 'radial-gradient(circle at 8% 110%, ' + HP_COLOR + '88, transparent 40%),linear-gradient(120deg,' + MAP_BACKDROP + ',' + green.deepest + ')' }}>
                    <Box sx={{ display: 'grid', placeItems: 'center', borderRadius: '50%', width: 68, height: 68, flex: 'none',
                        border: '2px solid ' + gold.bright, outline: '1px dashed ' + gold.bright, outlineOffset: 4,
                        '@media (prefers-reduced-motion: no-preference)': { transition: 'transform 240ms', transform: 'scale(' + (1 + Math.min(5, count - 1) * .025) + ')' } }}>
                        <BeastMark />
                    </Box>
                    <Box component="label" sx={{ flex: 1, minWidth: 0, fontWeight: 600, color: gold.bright }}>
                        {tr('Nome', 'Name')}
                        <InputBase autoFocus fullWidth value={name} placeholder={tr('Nome do monstro', 'Monster name')}
                            onChange={e => setName(e.target.value)} sx={{ color: chrome.text, fontSize: 20, fontWeight: 700, borderBottom: '1px solid ' + gold.bright }} />
                    </Box>
                </Box>
                <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'repeat(2,minmax(0,1fr))', sm: 'repeat(4,minmax(0,1fr))' }, gap: 1 }}>
                    {[
                        { label: tr('PV', 'HP'), value: hp, change: setHp, icon: Favorite, tint: HP_COLOR, hint: '—' },
                        { label: tr('CA', 'AC'), value: ac, change: setAc, icon: Shield, tint: MAGUS_COLOR, hint: '10' },
                        { label: tr('Nível', 'Level'), value: level, change: setLevel, icon: Stars, tint: gold.deep, hint: '0' },
                        { label: tr('Iniciativa', 'Initiative'), value: initiative, change: setInitiative, icon: Bolt, tint: MYTHIC_COLOR, hint: '0' },
                    ].map(({ label, value, change, icon: Icon, tint, hint }) =>
                        <Box component="label" key={label} sx={{ display: 'grid', placeItems: 'center', py: 1.25, borderRadius: 3,
                            background: 'linear-gradient(' + tint + '20,' + tint + '08)', cursor: 'text', fontWeight: 600,
                            '&:focus-within': { boxShadow: 'inset 0 0 0 2px ' + tint },
                            '@media (prefers-reduced-motion: no-preference)': { '& svg': { transition: 'transform 180ms' }, '&:focus-within svg': { transform: 'scale(1.2)' } } }}>
                            <Icon sx={{ color: tint, fontSize: 26, mb: .5 }} />
                            {label}
                            <InputBase fullWidth value={value} placeholder={hint} onChange={e => change(digits(e.target.value))}
                                inputProps={{ inputMode: 'numeric' }} sx={{ fontWeight: 700, fontSize: 24, '& input': { textAlign: 'center', py: .25 } }} />
                        </Box>)}
                </Box>
                <Stack direction="row" spacing={1}>
                    {SAVES.map(({ key, label }) => (
                        <TextField key={key} size="small" label={label} value={saves[key] ?? ''}
                            onChange={e => { if (/^[+-]?\d{0,3}$/.test(e.target.value)) setSaves({ ...saves, [key]: e.target.value }) }} />
                    ))}
                </Stack>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: .75, bgcolor: greenInk.main + '0E', px: 1.25, py: 1, borderRadius: 3 }}>
                    <Box sx={{ flex: 1, minWidth: 0, fontWeight: 600, overflowWrap: 'anywhere' }}>{tr('Quantidade', 'Amount')}</Box>
                    <IconButton disabled={count <= 1} aria-label={tr('Diminuir quantidade', 'Decrease amount')} onClick={() => setQuantity(String(count-1))}><Remove /></IconButton>
                    <TextField size="small" value={quantity} onChange={e => setQuantity(digits(e.target.value))} onBlur={() => setQuantity(String(count))}
                        sx={{ width: 56 }} inputProps={{ inputMode: 'numeric', style: { textAlign: 'center' }, 'aria-label': tr('Quantidade', 'Amount') }} />
                    <IconButton disabled={count >= 20} aria-label={tr('Aumentar quantidade', 'Increase amount')} onClick={() => setQuantity(String(count+1))}><Add /></IconButton>
                </Box>
                {/* O token no mapa ocupa o espaço do tamanho, como o de um monstro da AON. */}
                <TextField
                    select
                    fullWidth
                    label={tr("Tamanho", 'Size')}
                    value={size}
                    onChange={(e) => setSize(e.target.value as CreatureSize)}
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
                sx={{ my: 1.5, borderRadius: 3, minHeight: 44 }}
            >
                {count > 1 ? tr(`Adicionar ${count} monstros`, `Add ${count} monsters`) : tr('Adicionar', 'Add')}</Button>
        </Box>
    )
}
