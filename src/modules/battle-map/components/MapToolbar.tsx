import { useState } from 'react'
import { Box, Button, IconButton, Paper, Popover, Tooltip } from '@mui/material'
import { BlurCircular, Brush, Casino, ExpandMore, HelpOutline, Image, Layers, Menu, PanTool, Straighten } from '@mui/icons-material'
import { useLayoutMenu } from '../../../layouts/menuContext'
import { chrome, gold, green } from '../../../theme'
import { tr } from '../../../i18n'
import type { MapTool } from './MapCanvas'

const tools = [
    { id: 'select', icon: PanTool, label: tr('Mover', 'Move'), title: tr('Mover tokens', 'Move tokens') },
    { id: 'ruler', icon: Straighten, label: tr('Régua', 'Ruler'), title: tr('Régua', 'Ruler') },
    { id: 'draw', icon: Brush, label: tr('Desenhar', 'Draw'), title: tr('Desenhar', 'Draw') },
    { id: 'area', icon: BlurCircular, label: tr('Área', 'Area'), title: tr('Área de efeito', 'Area of effect') },
    { id: 'image', icon: Image, label: tr('Mapa', 'Map'), title: tr('Camada do mapa', 'Map layer') },
] as const

interface Props {
    gm: boolean
    name?: string
    tool: MapTool
    select: (tool: MapTool) => void
    openMaps: () => void
    diceOpen: boolean
    toggleDice: () => void
}

export function MapToolbar({ gm, name, tool, select, openMaps, diceOpen, toggleDice }: Props) {
    const menu = useLayoutMenu()
    const [anchor, setAnchor] = useState<HTMLElement | null>(null)
    const help = tr('Clique duplo no mapa para sinalizar à mesa. F vira seu token sob o ponteiro. Esc fecha os dados ou volta a Mover.',
        'Double-click the map to ping the table. F flips your token under the pointer. Esc closes dice or returns to Move.')
    return (
        <Paper elevation={5} sx={{
            alignSelf: 'stretch', display: 'flex', alignItems: 'center', p: .75, gap: .75, borderRadius: 3,
            background: `linear-gradient(115deg, ${green.main}, ${green.deepest})`, border: `1px solid ${gold.main}88`,
            '& .MuiButtonBase-root': { color: chrome.text, minWidth: 38, height: 38, borderRadius: 2, p: .875, gap: .75, fontWeight: 700,
                '&:hover': { bgcolor: chrome.active }, '&:focus-visible': { outline: `2px solid ${gold.bright}` },
                '&[aria-pressed="true"]': { bgcolor: gold.bright, color: green.deepest },
                '@media (prefers-reduced-motion: no-preference)': {
                    transition: 'background-color 180ms, color 180ms', '& svg': { transition: 'transform 180ms' },
                    '&:hover svg': { transform: 'translateY(-2px)' },
                },
            },
            '@container (max-width: 980px)': { '& .MuiButtonBase-root:not([aria-pressed="true"]) .tool-label': { display: 'none' } },
            '@container (max-width: 700px)': { '& .tool-label': { display: 'none' } },
            '@container (max-width: 640px)': { gap: .25, '& .map-caret, & .map-help': { display: 'none' } },
            '@container (max-width: 470px)': { '& .map-name': { display: 'none' } },
            '@container (max-width: 390px)': { overflowX: 'auto' },
        }}>
            {menu && <IconButton onClick={menu.openMenu} aria-label={tr('Abrir o menu de navegação', 'Open the navigation menu')}><Menu /></IconButton>}
            <Button onClick={openMaps} aria-label={tr('Mapas da sessão', 'Session maps')} title={name}
                sx={{ maxWidth: 255, flex: '1 1 160px', justifyContent: 'flex-start', bgcolor: chrome.active }}>
                <Layers sx={{ color: gold.bright }} fontSize="small" />
                <Box className="map-name" component="span" sx={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {name ?? tr('Mapas', 'Maps')}
                </Box>
                <ExpandMore className="map-caret" fontSize="small" sx={{ ml: 'auto' }} />
            </Button>
            <Box role="group" aria-label={tr('Ferramentas do mapa', 'Map tools')}
                sx={{ display: 'flex', gap: .5, mx: 'auto', bgcolor: green.deepest, borderRadius: 2 }}>
                {tools.map(({ id, icon: Icon, label, title }) => id === 'image' && !gm ? null : (
                    <Tooltip key={id} title={title}>
                        <Button aria-pressed={tool === id} aria-label={title} onClick={() => select(id)}>
                            <Icon fontSize="small" /><span className="tool-label">{label}</span>
                        </Button>
                    </Tooltip>
                ))}
            </Box>
            <IconButton className="map-help" aria-label={tr('Atalhos do mapa', 'Map shortcuts')}
                onClick={e => setAnchor(e.currentTarget)}><HelpOutline fontSize="small" /></IconButton>
            <Popover open={!!anchor} anchorEl={anchor} onClose={() => setAnchor(null)}
                anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }} transformOrigin={{ vertical: 'top', horizontal: 'right' }}>
                <Box sx={{ p: 2, maxWidth: 300 }}>{help}</Box>
            </Popover>
            <Button aria-label={tr('Dados', 'Dice')} aria-pressed={diceOpen} onClick={toggleDice}
                sx={{ border: `1px solid ${gold.main}88` }}>
                <Casino fontSize="small" /><span className="tool-label">{tr('Dados', 'Dice')}</span>
            </Button>
        </Paper>
    )
}
