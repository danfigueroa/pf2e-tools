import { useEffect, useMemo, useRef, useState } from 'react'
import { Box, IconButton, Paper, Typography } from '@mui/material'
import ExpandLessIcon from '@mui/icons-material/ExpandLess'
import ExpandMoreIcon from '@mui/icons-material/ExpandMore'
import type { TokenDescriptor } from '../../../services/maps'
import { gold, green, chrome, TOKEN_PC, TOKEN_NPC, onFrame } from '../../../theme'
import { tr } from '../../../i18n'
import { useImageUrl } from '../../../services/images'
import { initials } from '../geometry'
import type { TokenView } from './MapCanvas'
import { useArmed } from '../../../motion/motion'

function Portrait({ token, image }: { token: TokenDescriptor; image?: string | null }) {
    const url = useImageUrl(image)
    return <Box component="span" aria-hidden sx={{
        width: 30, height: 30, flexShrink: 0, display: 'grid', placeItems: 'center', overflow: 'hidden',
        borderRadius: '50%', color: chrome.text, fontSize: '.72rem', fontWeight: 700, bgcolor: green.deepest,
        border: `2px solid ${token.kind === 'pc' ? TOKEN_PC : TOKEN_NPC}`,
    }}>
        {url ? <Box component="img" src={url} alt="" sx={{ width: 1, height: 1, objectFit: 'cover' }} /> : initials(token.name)}
    </Box>
}

interface Props {
    views: Map<string, TokenView>
    tokens: Record<string, TokenDescriptor>
    /** Id do token que está no turno (`null` = encontro não iniciado). */
    turn: string | null
}

const OPEN_KEY = 'pf2e:map:turns-open'

/** Tokens na ordem da Iniciativa. Sem `order` (gravado antes do campo), vai para o fim, por nome. */
function ordered(tokens: Record<string, TokenDescriptor>): Array<{ id: string; token: TokenDescriptor }> {
    return Object.entries(tokens)
        .map(([id, token]) => ({ id, token }))
        .sort((a, b) =>
            (a.token.order ?? Infinity) - (b.token.order ?? Infinity)
            || a.token.name.localeCompare(b.token.name))
}

/**
 * Resumo da ordem de turnos do encontro ligado ao mapa: só os nomes, na ordem
 * da Iniciativa, com o turno ativo em destaque. Somente leitura — quem muda o
 * turno é a Iniciativa.
 */
export const TurnOrder = ({ tokens, turn, views }: Props) => {
    const armed = useArmed()
    const [open, setOpen] = useState(() => {
        try { return localStorage.getItem(OPEN_KEY) !== '0' } catch { return true }
    })
    const toggle = () => {
        setOpen((value) => {
            try { localStorage.setItem(OPEN_KEY, value ? '0' : '1') } catch { /* noop */ }
            return !value
        })
    }

    const list = useMemo(() => ordered(tokens), [tokens])
    const activeRef = useRef<HTMLLIElement | null>(null)
    useEffect(() => {
        activeRef.current?.scrollIntoView({ block: 'nearest' })
    }, [turn, open])

    if (list.length === 0) return null

    return (
        <Paper
            elevation={4}
            onPointerDown={(e) => e.stopPropagation()}
            sx={{
                width: 210, borderRadius: 3, minHeight: 40,
                maxHeight: 'calc(100% - 100px)',
                display: 'flex',
                flexDirection: 'column',
                overflow: 'hidden',
                backgroundColor: green.deepest,
                color: onFrame.page,
                borderTop: `2px solid ${gold.main}`,
            }}
        >
            <Box sx={{ display: 'flex', alignItems: 'center', pl: 1.25, pr: 0.25 }}>
                <Typography
                    component="h2"
                    variant="overline"
                    noWrap sx={{ flex: 1, color: gold.bright, fontWeight: 700, lineHeight: 2.2 }}
                >
                    {open ? tr('Turnos', 'Turns') : (turn && tokens[turn]?.name) || tr('Turnos', 'Turns')}</Typography>
                {open && <Box component="span" sx={{ fontSize: '.75rem', px: 1, borderRadius: 3, bgcolor: chrome.active }}>{list.length}</Box>}
                <IconButton
                    size="small"
                    aria-label={open ? tr('Recolher a ordem de turnos', 'Collapse the turn order') : tr('Mostrar a ordem de turnos', 'Show the turn order')}
                    aria-expanded={open}
                    onClick={toggle}
                    sx={{ color: gold.bright }}
                >
                    {open ? <ExpandLessIcon fontSize="small" /> : <ExpandMoreIcon fontSize="small" />}
                </IconButton>
            </Box>
            {open && (
                <Box
                    component="ol"
                    sx={{ listStyle: 'none', m: 0, p: 0, pb: 0.5, overflowY: 'auto' }}
                >
                    {list.map(({ id, token }, i) => {
                        const active = id === turn
                        return (
                            <Box
                                component="li"
                                key={id}
                                ref={active ? activeRef : undefined}
                                aria-current={active ? 'step' : undefined}
                                sx={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: 0.75,
                                    px: 1.25,
                                    py: .65,
                                    fontSize: '0.85rem',
                                    borderLeft: `3px solid ${active ? gold.bright : 'transparent'}`,
                                    backgroundColor: active ? green.mid : 'transparent',
                                    color: active ? gold.bright : chrome.text,
                                    '@media (prefers-reduced-motion: no-preference)': armed ? {
                                        transition: 'background-color 300ms, color 300ms, border-color 300ms',
                                        '& [aria-hidden]': { transition: 'transform 300ms', transform: active ? 'scale(1.1)' : 'none' },
                                    } : {},
                                    opacity: token.defeated ? 0.5 : 1,
                                }}
                            >
                                <Box
                                    component="span"
                                    sx={{ width: 18, flex: '0 0 auto', textAlign: 'right', color: gold.bright, fontVariantNumeric: 'tabular-nums' }}
                                >
                                    {i + 1}
                                </Box>
                                <Portrait token={token} image={views.get(id)?.image} />
                                <Box
                                    component="span"
                                    sx={{
                                        minWidth: 0,
                                        overflow: 'hidden',
                                        textOverflow: 'ellipsis',
                                        whiteSpace: 'nowrap',
                                        fontWeight: active ? 700 : 400,
                                        textDecoration: token.defeated ? 'line-through' : 'none',
                                    }}
                                    title={token.name}
                                >
                                    {token.name}
                                </Box>
                            </Box>
                        )
                    })}
                </Box>
            )}
        </Paper>
    )
}
