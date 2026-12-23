import { useEffect, useRef, useState } from 'react'
import { Box, Button, ButtonBase, IconButton, Typography } from '@mui/material'
import {
    Casino, ViewCompact, PendingActions, Groups, ManageSearch, NavigateBefore, NavigateNext, PersonAdd, PlayArrow, Refresh, Sort, Stop, Whatshot,
} from '@mui/icons-material'
import { chrome, displayFont, gold, green, greenInk, ink, parchment, rule } from '../../../theme'
import { Landscape } from '../../../components/Landscape'
import { pop, useArmed, useReducedMotion } from '../../../motion/motion'
import { tr } from '../../../i18n'
import type { Combatant, CombatantView } from '../types'
import { BeastMark, EncounterPortrait, TurnGlass } from './EncounterArt'

interface Props {
    round: number
    active: Combatant | null
    next: Combatant | null
    wraps: boolean
    order: Combatant[]
    total: number
    compact: boolean
    onCompact: () => void
    pending: CombatantView[]
    onReveal: (id: string) => void
    tokenOf: (c: Combatant) => string | undefined
    onAdd: (tab: number) => void
    onStart: () => void
    /** Monstros ainda sem iniciativa, com Percepção conhecida. */
    unrolled: number
    onRollInitiative: () => void
    onNext: () => void
    onPrev: () => void
    onSort: () => void
    onRefresh: () => void
    onEnd: () => void
}

const paths = [
    { icon: Groups, label: tr('Personagens', 'Characters'), hint: tr('Trazer fichas da mesa', 'Import sheets from the table') },
    { icon: Whatshot, label: tr('Monstro', 'Monster'), hint: tr('Definir os valores à mão', 'Set the stats manually') },
    { icon: ManageSearch, label: tr('Buscar na AON', 'Search AON'), hint: tr('Explorar o bestiário', 'Browse the bestiary') },
]

const primary = {
    bgcolor: gold.bright, color: green.deepest, fontWeight: 700, minHeight: 44, borderRadius: 3,
    '&:hover': { bgcolor: gold.bright, filter: 'brightness(1.08)' },
    '&.Mui-disabled': { bgcolor: chrome.active, color: chrome.textMuted },
}

export function EncounterToolbar({ round, active, next, wraps, order, total, compact, onCompact, pending, onReveal, tokenOf, onAdd, onStart, unrolled, onRollInitiative, onNext, onPrev, onSort, onRefresh, onEnd }: Props) {
    const started = round > 0 && active !== null
    const armed = useArmed()
    const reduced = useReducedMotion()
    const rail = useRef<HTMLDivElement>(null)
    const banner = useRef<HTMLDivElement>(null)
    const [past, setPast] = useState(false)
    const turn = `${round}-${active?.id ?? ''}`
    const index = order.findIndex(c => c.id === active?.id)
    useEffect(() => {
        const el = banner.current
        if (!el || !started) { setPast(false); return }
        const observer = new IntersectionObserver(([entry]) => setPast(entry.boundingClientRect.bottom <= 0))
        observer.observe(el)
        return () => observer.disconnect()
    }, [started])
    useEffect(() => {
        const row = rail.current
        const item = row?.querySelector<HTMLElement>('[aria-current]')
        if (!row || !item) return
        const x = item.getBoundingClientRect().left - row.getBoundingClientRect().left
        if (x < 0 || x + item.offsetWidth > row.clientWidth) row.scrollLeft += x - (row.clientWidth - item.offsetWidth) / 2
    }, [turn, index])
    // Só leva o foco ao cartão. Nunca altera a iniciativa nem passa o turno.
    const locate = (c: Combatant, reveal = false) => {
        if (reveal && compact) onReveal(c.id)
        const card = document.getElementById('combatant-' + c.id)
        card?.focus({ preventScroll: true })
        card?.scrollIntoView({ block: 'center', behavior: reduced ? 'instant' : 'smooth' })
    }
    const controls = started && <>
        <IconButton onClick={onPrev} aria-label={tr('Turno anterior', 'Previous turn')} title={tr('Anterior', 'Previous')}
            sx={{ color: chrome.text, border: `1px solid ${chrome.lineStrong}` }}><NavigateBefore /></IconButton>
        <Button variant="contained" onClick={onNext} endIcon={<NavigateNext />} sx={primary}>
            {tr('Próximo turno', 'Next turn')}
        </Button>
    </>
    return <>
        <Box ref={banner} sx={{ position: 'relative', isolation: 'isolate', overflow: 'hidden', borderRadius: 4, mb: 1.5,
            background: `linear-gradient(125deg,${green.mid},${green.deepest})`, color: chrome.text, borderBottom: `3px solid ${gold.main}` }}>
            <Box sx={{ position: 'absolute', inset: 0, zIndex: -1, opacity: .5 }}>
                <Landscape compact />
                <Box sx={{ position: 'absolute', inset: 0, background: `linear-gradient(90deg,${green.deepest} 5%,${green.deepest}BB 42%,transparent 85%)` }}/>
            </Box>
            <Box sx={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 2, p: { xs: 1.75, sm: 2.5 } }}>
                <Box sx={{ flex: '1 1 320px', display: 'flex', alignItems: 'center', minWidth: 0, gap: { xs: 1, sm: 2 } }}>
                    <TurnGlass turn={turn} />
                    <Box aria-live="polite" aria-atomic="true" sx={{ flex: 1, minWidth: 0 }}>
                        <Box sx={{ fontSize: 12, fontWeight: 700, letterSpacing: '.13em', textTransform: 'uppercase', color: gold.bright }}>
                            {started ? tr(`Rodada ${round} · Turno ${index + 1} de ${order.length}`, `Round ${round} · Turn ${index + 1} of ${order.length}`) : tr('Preparação', 'Setup')}
                        </Box>
                        <Typography component="h2" variant="h5" key={turn} sx={{ my: .5, lineHeight: 1.15, fontFamily: displayFont, fontWeight: 700,
                            overflowWrap: 'anywhere', transformOrigin: 'left', animation: armed && !reduced ? `${pop} 300ms ease-out` : 'none' }}>
                            {started ? active.name : total ? tr('Ordem de iniciativa', 'Initiative order') : tr('Monte seu encontro', 'Build your encounter')}
                        </Typography>
                        <Box sx={{ fontSize: 14, color: chrome.textSoft, overflowWrap: 'anywhere' }}>
                            {started && next ? <>{wraps ? tr(`Rodada ${round+1}`, `Round ${round+1}`) : tr('A seguir', 'Up next')} · <b>{next.name}</b></>
                                : total ? tr('Confira os valores de iniciativa e ajuste a ordem antes de começar.', 'Check initiative scores and adjust the order before starting.')
                                : tr('Escolha quem vai participar. Você pode jogar com ou sem mapa.', 'Choose who will take part. Play with or without a map.')}
                        </Box>
                    </Box>
                </Box>
                {total > 0 && <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center' }}>
                    {started ? controls : <>
                        {unrolled > 0 && <Button variant="outlined" onClick={onRollInitiative} startIcon={<Casino />}
                            sx={{ color: chrome.text, borderColor: chrome.lineStrong, minHeight: 44, borderRadius: 3, bgcolor: green.deepest }}>
                            {tr(`Rolar iniciativa dos monstros (${unrolled})`, `Roll monster initiative (${unrolled})`)}
                        </Button>}
                        <Button variant="contained" disabled={!order.length} onClick={onStart} startIcon={<PlayArrow />} sx={primary}>
                            {tr('Iniciar combate', 'Start combat')}
                        </Button>
                    </>}
                </Box>}
            </Box>
            {started && <Box aria-hidden sx={{ height: 3, bgcolor: chrome.line }}>
                <Box sx={{ height: 1, width: `${100 * (index + 1) / Math.max(order.length,1)}%`, bgcolor: gold.bright, boxShadow: `0 0 9px ${gold.bright}`,
                    '@media (prefers-reduced-motion: no-preference)': { transition: 'width 320ms ease-out' } }} />
            </Box>}
            {!!order.length && <Box ref={rail} role="navigation" aria-label={tr('Ir ao combatente', 'Go to combatant')}
                sx={{ display: 'flex', gap: 1, p: 1.25, bgcolor: green.deepest + 'CC', overflowX: 'auto', scrollbarWidth: 'thin' }}>
                {order.map(c => {
                    const current = started && active.id === c.id
                    return <ButtonBase key={c.id} onClick={() => locate(c)} aria-current={current ? 'step' : undefined}
                        title={tr(`Ir ao cartão de ${c.name}`, `Go to ${c.name}’s card`)}
                        sx={{ flex: '1 0 140px', maxWidth: 220, gap: 1, p: 1, borderRadius: 3, minWidth: 0, justifyContent: 'flex-start',
                            bgcolor: current ? gold.bright : chrome.raised, color: current ? green.deepest : chrome.text,
                            '&:hover, &:focus-visible': { boxShadow: `inset 0 0 0 2px ${gold.bright}` },
                            '@media (prefers-reduced-motion: no-preference)': { transition: 'background-color 260ms, color 260ms, transform 180ms', '&:hover': { transform: 'translateY(-2px)' } } }}>
                        <EncounterPortrait combatant={c} token={tokenOf(c)} size={32} />
                        <Box component="span" sx={{ flex: 1, fontWeight: 600, fontSize: 14, textAlign: 'left', overflow: 'hidden', whiteSpace: 'nowrap', textOverflow: 'ellipsis' }}>{c.name}</Box>
                        <b>{c.initiative}</b>
                    </ButtonBase>
                })}
            </Box>}
        </Box>
        {!total ? <Box sx={{ display: 'grid', gap: 1.5, gridTemplateColumns: 'repeat(auto-fit,minmax(min(100%,205px),1fr))' }}>
            {paths.map(({icon: Icon, label, hint}, tab) => <ButtonBase key={tab} onClick={() => onAdd(tab)} sx={{
                display: 'flex', flexDirection: { xs: 'row', sm: 'column' }, gap: 1.5, p: 2.5, borderRadius: 4, textAlign: { xs: 'left', sm: 'center' },
                bgcolor: parchment.paper, border: `1px solid ${rule}`, '&:hover, &:focus-visible': { borderColor: gold.main },
                '@media (prefers-reduced-motion: no-preference)': { '& svg': { transition: 'transform 350ms' }, '&:hover svg': { transform: 'rotate(-8deg) scale(1.15)' } },
            }}>
                <Box sx={{ flex: 'none', bgcolor: green.main, color: gold.bright, border: `2px solid ${gold.bright}`, borderRadius: '50%', display: 'grid', placeItems: 'center', width: 58, height: 58 }}>{tab === 1 ? <BeastMark /> : <Icon sx={{ fontSize: 30 }}/>}</Box>
                <Box sx={{ flex: 1 }}><Box sx={{ fontFamily: displayFont, fontSize: 18, fontWeight: 700 }}>{label}</Box><Box sx={{ fontSize: 14, color: ink.secondary, mt: .5 }}>{hint}</Box></Box>
            </ButtonBase>)}
        </Box> : <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap', mb: 1.5 }}>
            <Button variant="contained" aria-label={tr('Adicionar combatente', 'Add combatant')} startIcon={<PersonAdd />} onClick={() => onAdd(0)}>
                <Box component="span" sx={{ display: { xs: 'none', sm: 'inline' } }}>{tr('Adicionar combatente', 'Add combatant')}</Box>
                <Box component="span" sx={{ display: { sm: 'none' } }}>{tr('Adicionar', 'Add')}</Box>
            </Button>
            <Button size="small" variant={compact ? 'contained' : 'outlined'} aria-pressed={compact} onClick={onCompact} startIcon={<ViewCompact />}>
                {tr('Compacto', 'Compact')}
            </Button>
            <Box sx={{ display: 'flex', ml: 'auto', flexWrap: 'wrap', gap: .5, '& button': { minWidth: 0, fontSize: 13, px: .75, color: greenInk.main }, '& .MuiButton-startIcon': { mr: .5 } }}>
                <Button size="small" onClick={onSort} startIcon={<Sort />}>{tr('Reordenar', 'Reorder')}</Button>
                <Button size="small" title={tr('Puxar PV e condições da mesa', 'Pull HP and conditions from the table')} onClick={onRefresh} startIcon={<Refresh />}>{tr('Atualizar', 'Refresh')}</Button>
                <Button size="small" onClick={onEnd} startIcon={<Stop />}>{tr('Encerrar', 'End')}</Button>
            </Box>
        </Box>}
        {pending.length > 0 && <Box sx={{ display: 'flex', gap: 1, alignItems: 'center', flexWrap: 'wrap', mb: 1.5 }}>
            <Box sx={{ display: 'flex', gap: .75, fontWeight: 700, alignItems: 'center', fontSize: 14, color: gold.deep }}>
                <PendingActions fontSize="small" />{tr('A resolver', 'Pending checks')}
            </Box>
            {pending.map(v => <Button key={v.combatant.id} size="small" onClick={() => locate(v.combatant, true)}
                sx={{ color: gold.deep, bgcolor: gold.main + '22', borderRadius: 6, overflowWrap: 'anywhere', textAlign: 'left' }}>
                {v.combatant.name} · {[v.afflictions.some(a => a.roundsLeft === 0) && tr('Aflição', 'Affliction'),
                    v.persistent.some(p => p.checkDue) && tr('Teste plano', 'Flat check')].filter(Boolean).join(' · ')}
            </Button>)}
        </Box>}
        {started && past && <Box sx={{ position: 'sticky', top: { xs: 60, md: 8 }, zIndex: 4, height: 0, '& button.MuiButton-contained': { px: { xs: 1, sm: 2 }, fontSize: 13 } }}>
            <Box sx={{ display: 'flex', gap: 1, p: 1, alignItems: 'center', bgcolor: green.deepest, color: chrome.text, borderRadius: 3, boxShadow: 3 }}>
                <ButtonBase onClick={() => locate(active)} sx={{ flex: 1, minWidth: 0, display: 'block', textAlign: 'left', px: .5 }}>
                    <Box sx={{ color: gold.bright, fontSize: 12 }}>{tr(`Rodada ${round}`, `Round ${round}`)}</Box>
                    <Typography noWrap sx={{ fontWeight: 700 }}>{active.name}</Typography>
                </ButtonBase>
                {controls}
            </Box>
        </Box>}
    </>
}
