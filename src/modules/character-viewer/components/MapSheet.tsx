import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { Box, ButtonBase, Typography, useTheme } from '@mui/material'
import { AutoAwesome, Backpack, Bolt, Favorite, Reply, MenuBook, Shield, Star, Visibility, DirectionsRun } from '@mui/icons-material'
import type { SectionContext } from '../CharacterSheetView'
import { chrome, gold, green, greenInk, parchment, rule, DRAW_COLORS } from '../../../theme'
import { tr } from '../../../i18n'
import { Die3D } from '../../../motion/D20'
import { useArmed } from '../../../motion/motion'
import { useRollerIdentity } from '../playerDice'
import { useSheetReadOnly } from '../sheetAccess'
import { perceptionCheck, saveCheck, SAVES } from '../checks'
import { signed } from '../helpers'
import { CONDITIONS_BY_ID } from '../conditions'
import { hpKeyFor, legacyCharKey } from '../charId'
import { useHpTracker, hpBarColor } from './useHpTracker'
import { useCharacterShield } from './useShield'
import type { ActionsApi } from './useActions'
import { emblemMotion } from './sheetStyles'
import { SheetEmblem } from './SheetEmblem'
import { SheetFilter, useFavorites, type Group } from './favoriteContext'
import { SheetDicePanel } from './DiceBar'

export interface MapPanelState { mode: number; active: boolean; mine: boolean }

interface Props {
    panel: MapPanelState
    ctx: SectionContext
    maxHp: number
    actions: ActionsApi
    resources: ReactNode
    header: ReactNode
    sections: { id: string; label: string; render: (ctx: SectionContext) => ReactNode }[]
}

const groups: Group[] = ['combat', 'skills', 'specials', 'feats', 'spells', 'inventory']
const saveColors = ['blood', 'poison', 'arcane'].map(id => DRAW_COLORS.find(c => c.id === id)!.hex)
const tabs = [
    { id: 'quick', icon: Bolt, label: tr('Combate rápido', 'Quick combat') },
    { id: 'favorites', icon: Star, label: tr('Favoritos', 'Favorites') },
    { id: 'spells', icon: AutoAwesome, label: tr('Magias', 'Spells') },
    { id: 'inventory', icon: Backpack, label: tr('Inventário', 'Inventory') },
    { id: 'full', icon: MenuBook, label: tr('Ficha completa', 'Full sheet') },
]

export function MapSheet({ panel, ctx, maxHp, actions, resources, header, sections }: Props) {
    const { build, mods, onRoll } = ctx
    const { active, mine, mode } = panel
    const [page, setPage] = useState(mode === 2 ? 'full' : 'quick')
    const [section, setSection] = useState('overview')
    const [detail, setDetail] = useState('')
    const root = useRef<HTMLDivElement>(null)
    const armed = useArmed()
    const readOnly = useSheetReadOnly()
    const { current, temp } = useHpTracker(hpKeyFor(build), maxHp, legacyCharKey(build))
    const theme = useTheme()
    const shield = useCharacterShield(build)
    const ac = (build.acTotal?.acTotal ?? 10) + mods.total.ac + (shield.view?.acBonus ?? 0)
    const speed = Math.max(0, build.attributes.speed + (build.attributes.speedBonus || 0) + mods.total.speed)
    const perception = perceptionCheck(build, mods)
    const roller = useRollerIdentity(build)
    const pins = useFavorites()
    const has = (id: string) => sections.some(s => s.id === id)
    const render = (id: string) => sections.find(s => s.id === id)?.render(ctx)
    const saved = groups.filter(id => has(id) && pins.hasGroup(id))
    const conditions = mods.active.map(e => {
        const def = CONDITIONS_BY_ID[e.id]
        return def.name + (def.valued ? ' ' + e.value : '')
    }).join(' · ')
    const choose = (next: string) => { setPage(next); setDetail('') }
    useLayoutEffect(() => { choose(mode === 2 ? 'full' : 'quick') }, [mode])
    useLayoutEffect(() => {
        const scroll = root.current?.closest('[data-sheet-scroll]')
        if (scroll) scroll.scrollTop = 0
    }, [page, section, detail])
    const toggle = (id: string) => setDetail(detail === id ? '' : id)
    const compact = mode === 0
    const title = (label: string) => <Typography sx={{ color: greenInk.main, fontSize: '.78rem', fontWeight: 700,
        textTransform: 'uppercase', letterSpacing: '.08em', mb: .75 }}>{label}</Typography>
    return <Box ref={root}>
        <Box sx={{ position: 'sticky', top: 0, zIndex: 10, bgcolor: green.deepest, color: chrome.text, px: 1.5, pt: .75,
            boxShadow: `0 5px 14px ${green.deepest}38`, '& button:focus-visible': { outline: `2px solid ${gold.bright}`, outlineOffset: -2 } }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <ButtonBase onClick={() => toggle('resources')} aria-expanded={detail === 'resources'}
                    sx={{ flex: 1, display: 'block', textAlign: 'left', minWidth: 0, py: .75 }}>
                    <Box component="span" sx={{ display: 'flex', alignItems: 'center', fontWeight: 700, gap: .5, fontSize: '.9rem' }}>
                        <Favorite sx={{ fontSize: 16, color: gold.bright }} />{current}/{maxHp} {tr('PV', 'HP')}{temp > 0 && ` +${temp}`}
                        <Box component="span" sx={{ ml: 'auto', fontSize: '.78rem', color: chrome.textSoft }}>{tr('Nv', 'Lv')} {build.level}</Box>
                    </Box>
                    <Box component="span" sx={{ display: 'block', height: 8, mt: .6, bgcolor: chrome.lineStrong, borderRadius: 4, overflow: 'hidden' }}>
                        <Box component="span" sx={{ display: 'block', height: 1, width: Math.min(1, current / Math.max(1, maxHp)),
                            bgcolor: hpBarColor(current, maxHp, theme.palette), '@media (prefers-reduced-motion: no-preference)': armed ? { transition: 'width 350ms ease' } : {} }} />
                    </Box>
                </ButtonBase>
                <ButtonBase onClick={() => toggle('resources')} aria-label={tr(`Ações restantes: ${actions.left.total}`, `Actions left: ${actions.left.total}`)}
                    title={actions.stored.reacted ? tr('Reação usada', 'Reaction spent') : tr('Reação disponível', 'Reaction available')}
                    sx={{ gap: .35, px: .5, py: 1, color: gold.bright, fontSize: '.88rem' }}>
                    {Array.from({ length: Math.max(3, actions.budget.base + Number(!!actions.budget.quick)) }, (_, i) =>
                        <span key={i}>{i < actions.left.total ? '◆' : '◇'}</span>)}
                    <Reply titleAccess={actions.stored.reacted ? tr('Reação usada', 'Reaction spent') : tr('Reação disponível', 'Reaction available')}
                        sx={{ opacity: actions.stored.reacted ? .35 : 1, fontSize: 20 }} />
                </ButtonBase>
                {!readOnly && <ButtonBase aria-label={tr('Rolar dados', 'Roll dice')} aria-expanded={detail === 'dice'} onClick={() => toggle('dice')}
                    sx={{ width: 44, height: 44, borderRadius: '50%', bgcolor: chrome.active }}>
                    <Die3D sides={20} value={20} color={roller.color} animate={false} />
                </ButtonBase>}
            </Box>
            {(active || readOnly || conditions) && <ButtonBase onClick={() => toggle('resources')}
                sx={{ width: 1, gap: 1, justifyContent: 'flex-start', fontSize: '.8rem', py: .5, color: gold.bright }}>
                {active && <strong role="status">{mine ? tr('Seu turno', 'Your turn') : tr('Turno atual', 'Current turn')}</strong>}
                {readOnly && tr('Somente leitura', 'Read only')}
                <Typography component="span" variant="caption" noWrap title={conditions}>{conditions}</Typography>
            </ButtonBase>}
            {!compact && <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-around', py: .75, bgcolor: chrome.active, borderRadius: 2,
                fontSize: '.9rem', fontWeight: 700, '& svg': { fontSize: 18, color: gold.bright }, '& > *': { display: 'flex', gap: .5, alignItems: 'center' } }}>
                <span><Shield />{tr('CA', 'AC')} {ac}</span>
                <ButtonBase disabled={readOnly} onClick={() => onRoll({ kind: 'check', check: perception })} sx={{ fontWeight: 700 }}>
                    <Visibility />{tr('Percepção', 'Perception')} {signed(perception.total)}
                </ButtonBase>
                <span><DirectionsRun />{speed} {tr('pés', 'ft')}</span>
            </Box>}
            <Box component="nav" sx={{ display: 'flex', mt: .5 }}>
                {tabs.filter(t => t.id !== 'spells' || has(t.id)).map(({ id, label, icon: Icon }) =>
                    <ButtonBase key={id} title={label} aria-label={label} aria-pressed={page === id && detail !== 'resources' && detail !== 'dice'} onClick={() => choose(id)}
                        sx={{ flex: 1, flexDirection: 'column', gap: .25, py: .75, fontSize: '.75rem', fontWeight: 700, borderBottom: '3px solid transparent',
                            '&:hover': { bgcolor: chrome.active }, '&[aria-pressed=true]': { color: gold.bright, borderColor: gold.bright } }}>
                        <Icon fontSize="small" />
                        {!compact && (id === 'quick' ? tr('Combate', 'Combat') : id === 'full' ? tr('Ficha', 'Sheet') : label)}
                    </ButtonBase>)}
            </Box>
        </Box>
        <Box sx={{ p: 1.5, display: 'grid', gap: 1.25, gridTemplateColumns: 'minmax(0,1fr)', '& .MuiCard-root': { borderRadius: 2.5 } }}>
            {(detail === 'resources' || detail === 'dice') && <ButtonBase onClick={() => setDetail('')}
                sx={{ justifySelf: 'start', color: greenInk.main, fontWeight: 700, py: .5 }}>
                {tr('← Voltar', '← Back')}
            </ButtonBase>}
            {detail === 'resources' ? resources : detail === 'dice' ? <SheetDicePanel identity={roller} />
                : page === 'full' ? <>
                    <Box component="select" aria-label={tr('Seção da ficha', 'Sheet section')} value={section} onChange={e => setSection(e.target.value)}
                        sx={{ width: 1, font: 'inherit', fontWeight: 700, p: 1, color: chrome.text, bgcolor: green.main, borderRadius: 2 }}>
                        {sections.map(s => <option key={s.id} value={s.id}>{s.label}</option>)}
                    </Box>
                    {section === 'overview' && header}
                    {render(section)}
                </> : page === 'favorites' ? <SheetFilter.Provider value="favorites">
                    {saved.length === 0 && <Box sx={{ p: 2, textAlign: 'center' }}>
                        <Star sx={{ color: gold.deep }} />
                        <Typography>{tr('Marque a estrela em ataques, perícias, habilidades, talentos, magias ou itens da ficha para reuni-los aqui.', 'Star attacks, skills, abilities, feats, spells or items on your sheet to collect them here.')}</Typography>
                    </Box>}
                    {saved.map(id => <Box key={id}>{title(sections.find(s => s.id === id)!.label)}{render(id)}</Box>)}
                </SheetFilter.Provider> : page !== 'quick' ? render(page) : <>
                    <Box sx={{ display: 'flex', gap: .75, flexWrap: 'wrap' }}>
                        {[
                            ['resources', tr('PV e recursos', 'HP & resources')],
                            ['inventory', tr('Consumíveis', 'Consumables')],
                            ...(has('specials') ? [['specials', tr('Habilidades', 'Abilities')]] : []),
                        ].map(([id, label]) => <ButtonBase key={id} onClick={() => toggle(id)} aria-pressed={detail === id}
                            sx={{ flex: 1, px: 1, minHeight: 36, fontSize: '.82rem', fontWeight: 700, borderRadius: 2, border: `1px solid ${rule}`,
                                bgcolor: parchment.paper, '&:hover, &[aria-pressed=true]': { color: chrome.text, bgcolor: green.main } }}>{label}</ButtonBase>)}
                    </Box>
                    {detail === 'specials' ? render('specials') : <SheetFilter.Provider value="quick">
                        {detail === 'inventory' ? render('inventory') : <>
                            {render('combat')}
                            {compact && saved.filter(id => id !== 'combat').map(id =>
                                <SheetFilter.Provider key={id} value="favorites">{render(id)}</SheetFilter.Provider>)}
                            {!compact && <>
                                <Box>{title(tr('Salvaguardas', 'Saving throws'))}
                                    <Box sx={{ display: 'flex', gap: .75 }}>
                                        {SAVES.map(({ key }, i) => {
                                            const check = saveCheck(build, key, mods)
                                            return <ButtonBase key={key} disabled={readOnly} onClick={() => onRoll({ kind: 'check', check })}
                                                sx={{ ...emblemMotion, flex: 1, py: 1, flexDirection: 'column', borderRadius: 2, bgcolor: parchment.paper, border: `1px solid ${rule}`,
                                                    '&:hover': { borderColor: gold.main }, '& .seal': { width: 42 }, fontSize: '.83rem' }}>
                                                <SheetEmblem mark={key} color={saveColors[i]} />{check.label}<strong>{signed(check.total)}</strong>
                                            </ButtonBase>
                                        })}
                                    </Box>
                                </Box>
                                {has('spells') && render('spells')}
                            </>}
                        </>}
                    </SheetFilter.Provider>}
                </>}
        </Box>
    </Box>
}
