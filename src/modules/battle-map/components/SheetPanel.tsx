import { lazy, Suspense, useCallback, useEffect, useState } from 'react'
import { Box, ButtonBase, CircularProgress, IconButton, MenuItem, Select, Tooltip, Typography } from '@mui/material'
import { ChevronRight as CollapseIcon, ViewSidebar, ViewWeek, ViewAgenda } from '@mui/icons-material'
import { green, gold, displayFont, onFrame, parchment, chrome } from '../../../theme'
import { parseCharacterJson, type BuildInfo } from '../../../pathbuilder/types'
import { CAMPAIGN_PRESETS, loadPresetJson } from '../../character-viewer/campaignPresets'
import { charSlugFromName } from '../../character-viewer/charId'
import { EmbedContext } from '../../character-viewer/embedContext'
import { usePublication } from '../../character-viewer/components/usePublication'
import { useRoster } from '../../character-viewer/useRoster'
import { fetchPublished } from '../../../services/sheets'
import { onSheetNotice } from '../../../services/sheetNotices'
import { writeSheetChoice } from '../sheetChoice'
import { TokenBadge } from './TokenBadge'
import { tr } from '../../../i18n'
import { useArmed } from '../../../motion/motion'

// A ficha é um chunk à parte: só baixa quando o painel abre.
const CharacterSheetView = lazy(() =>
    import('../../character-viewer/CharacterSheetView').then((m) => ({ default: m.CharacterSheetView })),
)

const WIDTH_KEY = 'pf2e:map:sheet-width'
const sizes = [
    { width: 324, label: tr('Compacto', 'Compact'), icon: ViewSidebar },
    { width: 440, label: tr('Normal', 'Normal'), icon: ViewWeek },
    { width: 720, label: tr('Expandido', 'Expanded'), icon: ViewAgenda },
]
const MODE_KEY = 'pf2e:map:sheet-mode'
// O mapa guarda 480 px no desktop; no tablet, só 40% da tela (senão os três tamanhos davam a mesma largura).
const mapReserve = () => Math.min(480, Math.max(240, window.innerWidth * 0.4))
const bound = (px: number) => Math.round(Math.max(324, Math.min(900, px, window.innerWidth - mapReserve())))
function initialWidth() {
    try { return bound(Number(localStorage.getItem(WIDTH_KEY)) || 440) } catch { return 440 }
}
/** Modo que a largura arrastada sugere. */
const modeFor = (width: number) => width < 380 ? 0 : width >= Math.max(460, bound(600)) ? 2 : 1
/** O modo escolhido é guardado à parte: tela estreita limita a largura, nunca o modo. */
function initialMode() {
    try {
        const saved = Number(localStorage.getItem(MODE_KEY))
        if (localStorage.getItem(MODE_KEY) !== null && [0, 1, 2].includes(saved)) return saved
    } catch { /* sem storage */ }
    return modeFor(initialWidth())
}

interface Props {
    active: boolean
    mine: boolean
    /** Slug da ficha a mostrar; mudar de fora (token tocado) troca a ficha. */
    slug: string | null
    onSlugChange: (slug: string | null) => void
    onCollapse: () => void
}

/** Ficha compacta ao lado do mapa: o jogador acompanha o mapa e rola sem trocar de aba. */
export const SheetPanel = ({ slug, onSlugChange, onCollapse, active, mine }: Props) => {
    const [width, setWidth] = useState(initialWidth)
    const [mode, setModeState] = useState(initialMode)
    const armed = useArmed()
    const setMode = (next: number) => {
        setModeState(next)
        try { localStorage.setItem(MODE_KEY, String(next)) } catch { /* só nesta visita */ }
    }
    /** Arrastar ou setas: a largura manda e o modo acompanha. */
    const resize = (px: number) => {
        const next = bound(px)
        setWidth(next)
        setMode(modeFor(next))
        try { localStorage.setItem(WIDTH_KEY, String(next)) } catch { /* só nesta visita */ }
    }
    /** Botão de tamanho: o modo vale mesmo quando a tela não comporta a largura dele. */
    const pick = (i: number) => {
        const next = bound(sizes[i].width)
        setWidth(next)
        setMode(i)
        try { localStorage.setItem(WIDTH_KEY, String(next)) } catch { /* só nesta visita */ }
    }
    useEffect(() => {
        const clamp = () => setWidth(initialWidth())
        window.addEventListener('resize', clamp)
        return () => window.removeEventListener('resize', clamp)
    }, [])
    const publication = usePublication()
    const { attach } = publication
    const [build, setBuild] = useState<BuildInfo | null>(null)
    const [loading, setLoading] = useState(false)
    const [failed, setFailed] = useState(false)
    // Os overlays da ficha se prendem a este elemento (ver `embedContext`).
    const [host, setHost] = useState<HTMLElement | null>(null)

    useEffect(() => {
        if (!slug) { setBuild(null); attach(null); return }
        let cancelled = false
        setLoading(true)
        setFailed(false)
        ;(async () => {
            try {
                const preset = CAMPAIGN_PRESETS.find((p) => charSlugFromName(p.sheetName) === slug)
                // A versão da mesa vence; o preset fixo é o plano B de quando não dá para saber (`loadPresetJson`).
                const sheet = preset ? null : await fetchPublished(slug)
                const res = preset ? await loadPresetJson(preset)
                    : sheet ? { json: sheet.json, published: sheet } : null
                if (cancelled) return
                if (!res) { setFailed(true); setBuild(null); attach(null); return }
                setBuild(parseCharacterJson(res.json))
                attach(res.published)
            } catch {
                if (!cancelled) { setFailed(true); setBuild(null) }
            } finally {
                if (!cancelled) setLoading(false)
            }
        })()
        return () => { cancelled = true }
    }, [slug, attach])

    // A ficha saiu da mesa: o painel volta à escolha de personagem.
    useEffect(() => onSheetNotice((notice) => {
        if (notice.kind === 'withdrawn' && notice.slug === slug) onSlugChange(null)
    }), [slug, onSlugChange])

    const choose = useCallback((next: string) => {
        const value = next || null
        writeSheetChoice(value)
        onSlugChange(value)
    }, [onSlugChange])

    // Presets primeiro (com classe e nível), depois quem foi publicado e não é da campanha.
    const options = useRoster()

    return (
        <Box
            ref={setHost}
            sx={{
                position: 'relative',
                width, maxWidth: '100vw',
                flex: '0 0 auto',
                display: 'flex',
                flexDirection: 'column',
                height: '100%',
                overflow: 'hidden',
                backgroundColor: parchment.page,
                borderLeft: `2px solid ${active ? gold.bright : gold.main}`,
                boxShadow: active ? `-5px 0 22px ${gold.bright}77` : undefined,
                zIndex: 3,
                '@media (prefers-reduced-motion: no-preference)': armed ? { transition: 'box-shadow 350ms ease' } : {},
            }}
        >
            <Box role="separator" aria-label={tr('Largura da ficha', 'Sheet width')} aria-orientation="vertical" tabIndex={0}
                aria-valuenow={width} aria-valuemin={324} aria-valuemax={bound(900)}
                onPointerDown={e => { e.currentTarget.setPointerCapture(e.pointerId); e.preventDefault() }}
                onPointerMove={e => {
                    if (!e.currentTarget.hasPointerCapture(e.pointerId)) return
                    const next = bound(window.innerWidth - e.clientX)
                    setWidth(next)
                    setModeState(modeFor(next))
                }}
                onPointerUp={e => resize(window.innerWidth - e.clientX)}
                onPointerCancel={() => { setWidth(initialWidth()); setModeState(initialMode()) }}
                onKeyDown={e => {
                    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return
                    e.preventDefault()
                    resize(width + (e.key === 'ArrowLeft' ? 24 : -24))
                }}
                sx={{ position: 'absolute', left: 0, insetBlock: 0, width: 8, zIndex: 15, cursor: 'ew-resize', touchAction: 'none',
                    '&:hover, &:focus-visible': { bgcolor: gold.bright + '55' }, '&:after': { content: '""', position: 'absolute',
                        top: '45%', left: 1, width: 4, height: 60, borderRadius: 3, bgcolor: gold.main } }} />
            <Box
                sx={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: .5,
                    px: 1.25,
                    py: 0.75,
                    backgroundColor: green.deepest,
                    borderBottom: `2px solid ${gold.main}`,
                    flexShrink: 0,
                }}
            >
                <Tooltip title={tr("Recolher a ficha", 'Collapse the sheet')}>
                    <IconButton size="small" onClick={onCollapse} aria-label={tr("Recolher a ficha", 'Collapse the sheet')} sx={{ color: gold.bright }}>
                        <CollapseIcon fontSize="small" />
                    </IconButton>
                </Tooltip>
                <Select
                    size="small"
                    displayEmpty
                    value={slug ?? ''}
                    onChange={(e) => choose(e.target.value)}
                    inputProps={{ 'aria-label': tr('Personagem', 'Character') }}
                    renderValue={(value) => {
                        const o = options.find((x) => x.slug === value)
                        if (!o) return <Typography sx={{ opacity: 0.8 }}>{tr('Escolha o personagem…', 'Choose the character…')}</Typography>
                        return (
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25, minWidth: 0 }}>
                                <Box sx={{ flexShrink: 0, borderRadius: '50%', outline: active ? `2px solid ${gold.bright}` : undefined,
                                    boxShadow: active ? `0 0 12px ${gold.bright}99` : undefined,
                                    transform: active ? 'scale(1.07)' : 'none',
                                    '@media (prefers-reduced-motion: no-preference)': armed ? {
                                        transition: 'transform 420ms cubic-bezier(.2,1.8,.5,1), box-shadow 400ms',
                                    } : {} }}>
                                    <TokenBadge slug={o.slug} name={o.label} size={32} />
                                </Box>
                                <Typography noWrap sx={{ fontWeight: 700, fontFamily: displayFont, letterSpacing: '0.04em' }}>
                                    {o.label}
                                </Typography>
                            </Box>
                        )
                    }}
                    sx={{
                        flex: 1,
                        minWidth: 0,
                        color: onFrame.page,
                        '& .MuiSelect-icon': { color: gold.bright },
                        '& fieldset': { borderColor: gold.bright + '80' },
                        '& .MuiSelect-select': { py: 0.75 },
                    }}
                >
                    {options.map((o) => (
                        <MenuItem key={o.slug} value={o.slug} sx={{ gap: 1.5, py: 1 }}>
                            <TokenBadge slug={o.slug} name={o.label} size={40} />
                            <Box sx={{ minWidth: 0 }}>
                                <Typography sx={{ fontWeight: 700, lineHeight: 1.2 }}>{o.label}</Typography>
                                {o.meta && <Typography variant="caption" color="text.secondary">{o.meta}</Typography>}
                            </Box>
                        </MenuItem>
                    ))}
                </Select>
                {sizes.map(({ width: px, label, icon: Icon }, i) => (
                    <Tooltip key={px} title={label}>
                        <IconButton size="small" aria-label={label} aria-pressed={mode === i} onClick={() => pick(i)}
                            sx={{ color: mode === i ? green.deepest : chrome.text, bgcolor: mode === i ? gold.bright : undefined,
                                borderRadius: 1.5, '&:hover': { bgcolor: mode === i ? gold.bright : chrome.active } }}>
                            <Icon fontSize="small" />
                        </IconButton>
                    </Tooltip>
                ))}
            </Box>

            <Box data-sheet-scroll sx={{ flex: 1, minHeight: 0, overflowY: 'auto', p: slug ? 0 : 1.5, containerType: 'inline-size' }}>
                {!slug && (
                    <Box>
                        <Typography sx={{ color: 'text.secondary', textAlign: 'center', mt: 1, mb: 2 }}>
                            {tr('Quem é você? Toque no seu personagem para ver a ficha ao lado do mapa.', 'Who are you? Tap your character to see the sheet next to the map.')}</Typography>
                        <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(112px, 1fr))', gap: 1.25 }}>
                            {options.map((o) => (
                                <ButtonBase
                                    key={o.slug}
                                    onClick={() => choose(o.slug)}
                                    aria-label={tr(`Abrir a ficha de ${o.label}`, `Open ${o.label}'s sheet`)}
                                    sx={{
                                        flexDirection: 'column',
                                        gap: 0.75,
                                        p: 1.25,
                                        borderRadius: 2,
                                        border: '1px solid',
                                        borderColor: 'divider',
                                        backgroundColor: 'background.paper',
                                        transition: 'border-color 120ms, box-shadow 120ms',
                                        '&:hover, &:focus-visible': { borderColor: gold.main, boxShadow: `0 0 0 2px ${gold.main}55` },
                                    }}
                                >
                                    <TokenBadge slug={o.slug} name={o.label} size={64} />
                                    <Typography sx={{ fontWeight: 700, fontSize: '0.9rem', lineHeight: 1.2, textAlign: 'center' }}>{o.label}</Typography>
                                    {o.meta && <Typography variant="caption" color="text.secondary" sx={{ textAlign: 'center', lineHeight: 1.2 }}>{o.meta}</Typography>}
                                </ButtonBase>
                            ))}
                        </Box>
                    </Box>
                )}
                {slug && loading && (
                    <Box sx={{ display: 'flex', justifyContent: 'center', mt: 4 }}><CircularProgress /></Box>
                )}
                {slug && failed && !loading && (
                    <Typography sx={{ color: 'error.main', textAlign: 'center', mt: 4 }}>
                        {tr('Não achei a ficha desse personagem.', 'Couldn\'t find that character\'s sheet.')}</Typography>
                )}
                {slug && build && !loading && (
                    <EmbedContext.Provider value={host}>
                        <Suspense fallback={<Box sx={{ display: 'flex', justifyContent: 'center', mt: 4 }}><CircularProgress /></Box>}>
                            <CharacterSheetView
                                key={slug}
                                build={build}
                                publication={publication}
                                onReset={() => choose('')}
                                mapPanel={{ mode, active, mine }}
                                onOpenPublished={(sheet) => { setBuild(parseCharacterJson(sheet.json)); attach(sheet) }}
                            />
                        </Suspense>
                    </EmbedContext.Provider>
                )}
            </Box>
        </Box>
    )
}
