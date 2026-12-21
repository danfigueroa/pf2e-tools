import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import {
    Alert,
    ButtonBase,
    Box,
    Button,
    Chip,
    Container,
    FormControl,
    InputLabel,
    MenuItem,
    Select,
    Skeleton,
    Stack,
    ToggleButton,
    ToggleButtonGroup,
    Typography,
} from '@mui/material'
import { Hero } from '../../components/Backstage'
import { HistoryRow } from '../../components/RollFeed'
import { diaryDayOf, fetchDiaryDays, fetchDiaryRolls, fetchDiarySummary, fetchCombatStats, type CombatDay, type DiaryDay } from '../../services/diary'
import { onFeedActivity } from '../../services/rolls'
import type { TableRoll } from '../../dice/tableRoll'
import { gold, chrome, green, greenInk, parchment, rule, displayFont } from '../../theme'
import { AutoAwesome, BarChart, CalendarMonth, Casino, EmojiEvents, Groups, History, Search } from '@mui/icons-material'
import { useReducedMotion } from '../../motion/motion'
import { useMesaInfo, useRole } from '../../services/auth'
import { sessionSince } from '../../layouts/format'
import { Link, useSearchParams } from 'react-router-dom'
import { computeAwards, type Scope } from './awards'
import { keyOf, mergePeople, sessionSeries, summarize, tableTotals, type DaySummary } from './stats'
import { AwardGrid } from './components/AwardGrid'
import { D20Histogram } from './components/D20Histogram'
import { Leaderboard } from './components/Leaderboard'
import { PersonCard } from './components/PersonCard'
import { CombatStats } from './components/CombatStats'
import { SessionTimeline } from './components/SessionTimeline'
import { StatsArt } from './components/StatsArt'
import { StatCounters } from './components/StatCounters'
import { locale, tr } from '../../i18n'

const dayLabel = (day: string) =>
    new Date(`${day}T12:00:00-03:00`).toLocaleDateString(locale, { weekday: 'short', day: '2-digit', month: '2-digit', year: 'numeric' })

const timeLabel = (at: number) => new Date(at).toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' })

/** Quantas rolagens a lista desenha de cada vez: uma noite longa passa de mil. */
const PAGE = 50

/**
 * Histórico de rolagens (`/historico`; era o "Diário da sessão", em `/diario`). Duas visões:
 * - **Todas as sessões**: os troféus, o ranking, o d20 e a linha do tempo de TODAS as sessões, a partir do
 *   resumo por (dia, pessoa) que o banco monta (`diary_summary`) — as rolagens em si não descem.
 * - **Uma sessão**: um dia de jogo (6h às 6h, `services/diary`), com os troféus da noite, cada personagem e
 *   a lista de rolagens.
 * Aberta durante a sessão, a página acompanha as rolagens novas.
 */
export const SessionDiaryPage = () => {
    // `?dia=AAAA-MM-DD` abre aquela sessão (o Diário de Campanha leva para cá).
    const [params] = useSearchParams()
    const linked = /^\d{4}-\d{2}-\d{2}$/.test(params.get('dia') ?? '') ? params.get('dia') : null // i18n-ok: chave
    const [days, setDays] = useState<DiaryDay[] | null>(null)
    const [summary, setSummary] = useState<DaySummary[] | null>(null)
    const [combat, setCombat] = useState<CombatDay[]>([])
    const [scope, setScope] = useState<Scope | null>(linked ? 'session' : null)
    const [day, setDay] = useState<string | null>(linked)
    const [rolls, setRolls] = useState<TableRoll[] | null>(null)
    const [failed, setFailed] = useState(false)
    const [summaryError, setSummaryError] = useState(false)
    const [dayError, setDayError] = useState(false)
    const sectionRef = useRef<HTMLDivElement>(null)
    const [panel, setPanel] = useState<'highlights' | 'people' | 'dice' | 'history'>('highlights')
    const reduced = useReducedMotion()
    const [query, setQuery] = useState('')
    const [who, setWho] = useState<string | null>(null)
    const [visible, setVisible] = useState(PAGE)

    useEffect(() => {
        let cancelled = false
        void fetchDiaryDays().then((list) => {
            if (cancelled) return
            if (!list) { setFailed(true); setDays([]); return }
            setDays(list)
            setDay((current) => current ?? list[0]?.day ?? null)
            // Com rolagem hoje, a mesa está jogando: abre na sessão. Senão, no histórico da mesa.
            setScope((current) => current ?? (list[0]?.day === diaryDayOf(Date.now()) ? 'session' : 'table'))
        })
        void fetchDiarySummary().then((rows) => { if (!cancelled) { setSummaryError(!rows); setSummary(rows ?? []) } })
        void fetchCombatStats().then((rows) => { if (!cancelled && rows) setCombat(rows) })
        return () => { cancelled = true }
    }, [])

    const dayRef = useRef(day)
    dayRef.current = day
    const sessionOpen = scope === 'session'
    useEffect(() => {
        if (!day || !sessionOpen) return
        let cancelled = false
        setRolls(null)
        setQuery('')
        setWho(null)
        setVisible(PAGE)
        void fetchDiaryRolls(day).then((list) => {
            if (cancelled) return
            setDayError(!list)
            setRolls(list ?? [])
        })
        return () => { cancelled = true }
    }, [day, sessionOpen])

    // Rolagem nova na mesa: relê os dias e o resumo e, se é a sessão de hoje que está aberta, as rolagens
    // (com junção — uma rodada rola muito).
    useEffect(() => {
        let timer: ReturnType<typeof setTimeout> | null = null
        const stop = onFeedActivity(() => {
            if (timer) clearTimeout(timer)
            timer = setTimeout(() => {
                const today = diaryDayOf(Date.now())
                void fetchDiaryDays().then((list) => { if (list) setDays(list) })
                void fetchDiarySummary().then((rows) => { if (rows) { setSummary(rows); setSummaryError(false) } })
                void fetchCombatStats().then((rows) => { if (rows) setCombat(rows) })
                if (dayRef.current === today) {
                    void fetchDiaryRolls(today).then((list) => { if (list && dayRef.current === today) { setRolls(list); setDayError(false) } })
                } else if (dayRef.current === null) {
                    setDay(today)
                }
            }, 1200)
        })
        return () => { stop(); if (timer) clearTimeout(timer) }
    }, [])

    // Todas as sessões.
    const tablePeople = useMemo(() => mergePeople(summary ?? []), [summary])
    const tableAwards = useMemo(() => computeAwards(tablePeople, 'table'), [tablePeople])
    const tableSum = useMemo(() => tableTotals(summary ?? []), [summary])
    const series = useMemo(() => sessionSeries(summary ?? []), [summary])

    // A sessão aberta.
    const sessionRows = useMemo(() => summarize(rolls ?? []), [rolls])
    const people = useMemo(() => mergePeople(sessionRows), [sessionRows])
    const sessionAwards = useMemo(() => computeAwards(people, 'session'), [people])
    const sessionSum = useMemo(() => tableTotals(sessionRows), [sessionRows])
    const filtered = useMemo(() => {
        const list = rolls ?? []
        const mine = who ? list.filter((r) => keyOf(r) === who) : list
        // A mais recente primeiro: no meio da sessão, é a que se quer conferir.
        const term = query.trim().toLocaleLowerCase(locale)
        return mine.filter(r => !term || r.title.toLocaleLowerCase(locale).includes(term)).reverse()
    }, [rolls, who, query])
    const info = days?.find((d) => d.day === day) ?? null

    const openDay = useCallback((d: string) => {
        setDay(d)
        setScope('session')
        setPanel('highlights')
        window.scrollTo({ top: 0, behavior: reduced ? 'instant' : 'smooth' })
    }, [reduced])

    const sections = [
        { id: 'highlights', icon: EmojiEvents, label: tr('Destaques', 'Highlights') },
        { id: 'people', icon: scope === 'table' ? BarChart : Groups, label: scope === 'table' ? 'Ranking' : tr('Personagens', 'Characters') },
        { id: 'dice', icon: Casino, label: tr('Análise do d20', 'd20 analysis') },
        { id: 'history', icon: scope === 'table' ? CalendarMonth : History, label: scope === 'table' ? tr('Sessões', 'Sessions') : tr('Rolagens', 'Rolls') },
    ] as const
    const navigation = (
        <Box ref={sectionRef} role="group" aria-label={tr('Seções de estatísticas', 'Stats sections')} sx={{
            display: 'grid', scrollMarginTop: { xs: 74, md: 12 }, gap: .5, p: .5, borderRadius: 2.5, bgcolor: parchment.sunken,
            gridTemplateColumns: 'repeat(2, minmax(0,1fr))', '@container (min-width: 590px)': { gridTemplateColumns: 'repeat(4,minmax(0,1fr))' },
        }}>
            {sections.map(({ id, icon: Icon, label }) => (
                <ButtonBase key={id} aria-pressed={panel === id} onClick={() => setPanel(id)}
                    sx={{ px: .5, gap: .75, minHeight: 68, flexDirection: 'column', fontSize: '.9rem', fontWeight: 700, borderRadius: 2,
                        bgcolor: panel === id ? green.main : 'transparent', color: panel === id ? chrome.text : greenInk.main,
                        '&:focus-visible, &:hover': { outline: `2px solid ${gold.main}`, outlineOffset: -2 },
                        '@media (prefers-reduced-motion: no-preference)': { transition: 'background-color 200ms', '&:hover svg': { transform: 'scale(1.1)' } },
                    }}>
                    <Icon sx={{ color: panel === id ? gold.bright : gold.deep, fontSize: 23 }} />{label}
                </ButtonBase>
            ))}
        </Box>
    )

    return (
        <Container maxWidth="lg" disableGutters sx={{ pb: 4, containerType: 'inline-size' }}>
            <Hero label={tr('Estatísticas da Mesa', 'Table Stats')} sx={{ mb: 2, minHeight: { sm: 144 } }}>
                <Box sx={{ position: 'absolute', right: 0, top: '50%', transform: 'translateY(-50%)',
                    width: { xs: 180, sm: 245 }, opacity: { xs: .32, sm: 1 },
                    maskImage: 'linear-gradient(90deg, transparent, black 44%)' }}>
                    <StatsArt subject="glory" />
                </Box>
                <Box sx={{ position: 'relative', maxWidth: { sm: '68%' } }}>
                    <Typography component="h1" variant="h2" sx={{ fontFamily: displayFont, color: chrome.text }}>
                        {tr('Estatísticas da Mesa', 'Table Stats')}
                    </Typography>
                    <Typography sx={{ mt: 1, color: gold.bright, fontWeight: 700 }}>
                        {scope === 'session' && day ? dayLabel(day) : tr('Todas as sessões', 'All sessions')}
                    </Typography>
                </Box>
            </Hero>
            <SessionNotice />

            {days === null ? (
                <Skeleton variant="rounded" height={40} sx={{ minWidth: 0, maxWidth: 420 }} />
            ) : days.length === 0 ? (
                <Typography color="text.secondary" sx={{ fontStyle: 'italic' }}>
                    {failed ? tr('Não deu para ler as estatísticas. Confira a conexão e recarregue.', 'Couldn\'t read the stats. Check the connection and reload.') : tr('Nenhuma rolagem na mesa ainda. As da próxima sessão aparecem aqui.', 'No rolls at the table yet. The next session\'s ones show up here.')}
                </Typography>
            ) : (
                <Box sx={{ display: 'flex', gap: 1.5, alignItems: 'center', flexWrap: 'wrap', mb: 2 }}>
                    <ToggleButtonGroup sx={{ p: .5, bgcolor: parchment.paper, borderRadius: 2.5, border: `1px solid ${rule}`,
                        '& .MuiToggleButton-root': { border: 0, borderRadius: '12px !important', minHeight: 42, fontWeight: 700, px: 1.5, lineHeight: 1.25 },
                        '&& .MuiToggleButton-root.Mui-selected, && .MuiToggleButton-root.Mui-selected:hover': { bgcolor: green.main, color: chrome.text } }}
                        exclusive size="small" color="primary" value={scope}
                        onChange={(_, v: Scope | null) => { if (v && v !== scope) { setScope(v); setPanel('highlights') } }}
                        aria-label={tr("O que ver", 'What to see')}
                    >
                        <ToggleButton value="table" sx={{ px: 2 }}>{tr('Todas as sessões', 'All sessions')}</ToggleButton>
                        <ToggleButton value="session" sx={{ px: 2 }}>{tr('Uma sessão', 'One session')}</ToggleButton>
                    </ToggleButtonGroup>
                    {scope === 'table' && days[0] && (
                        <Button startIcon={<CalendarMonth />} onClick={() => openDay(days[0].day)} sx={{ ml: 'auto', color: greenInk.main }}>
                            {tr('Última sessão', 'Latest session')} · {dayLabel(days[0].day)}
                        </Button>
                    )}
                    {scope === 'session' && (
                        <>
                            <FormControl size="small" sx={{ flex: '1 1 240px', minWidth: 0, maxWidth: 420 }}>
                                <InputLabel id="diary-day">{tr('Sessão', 'Session')}</InputLabel>
                                <Select labelId="diary-day" label={tr("Sessão", 'Session')} value={info ? day : ''} onChange={(e) => setDay(String(e.target.value))}>
                                    {days.map((d) => (
                                        <MenuItem key={d.day} value={d.day}>
                                            {dayLabel(d.day)} · {d.count} {d.count === 1 ? tr('rolagem', 'roll') : tr('rolagens', 'rolls')}
                                        </MenuItem>
                                    ))}
                                </Select>
                            </FormControl>
                            {info && (
                                <Typography variant="body2" color="text.secondary">
                                    {timeLabel(info.first)}–{timeLabel(info.last)} · {info.people} {info.people === 1 ? tr('pessoa rolou', 'person rolled') : tr('pessoas rolaram', 'people rolled')}
                                </Typography>
                            )}
                        </>
                    )}
                </Box>
            )}

            {scope === 'table' && summaryError && !!days?.length && (
                <Alert severity="warning">{tr('Não foi possível carregar o resumo. Escolha uma sessão para ver as rolagens.', 'Could not load the summary. Choose a session to view the rolls.')}</Alert>
            )}
            {scope === 'table' && (summary === null ? <Skeleton variant="rounded" height={220} /> : summary.length > 0 && (
                <Stack spacing={2}>
                    {navigation}
                    {panel === 'highlights' && <StatCounters totals={tableSum} scope="table" />}
                    {panel === 'highlights' && <Section title={tr("Hall da fama", 'Hall of fame')} hint={tr("Somando todas as sessões da mesa.", 'Adding up all of the table\'s sessions.')}>
                        <AwardGrid awards={tableAwards} onOpenDay={openDay} />
                    </Section>}
                    {panel === 'people' && <Section title="Ranking" hint={tr("Escolha o que comparar.", 'Choose what to compare.')}>
                        <Leaderboard people={tablePeople} scope="table" />
                    </Section>}
                    {panel === 'people' && combat.length > 0 && <Section title={tr('Combate aplicado', 'Applied combat')}
                        hint={tr('O que o mestre aplicou com alvos, sem o que foi desfeito.', 'What the GM applied with targets, minus anything undone.')}>
                        <CombatStats rows={combat} day={null} people={tablePeople} />
                    </Section>}
                    {panel === 'dice' && <Section title={tr("O d20 é justo?", 'Is the d20 fair?')}>
                        <D20Histogram people={tablePeople} tableHist={tableSum.hist} />
                    </Section>}
                    {panel === 'history' && <Section hint={tr('Selecione uma barra para abrir a sessão.', 'Choose a bar to open the session.')} title={tr("Sessão a sessão", 'Session by session')}>
                        <SessionTimeline series={series} onOpenDay={openDay} />
                    </Section>}
                    <DamageNote />
                </Stack>
            ))}

            {scope === 'session' && day && rolls === null && <Skeleton variant="rounded" height={220} />}

            {scope === 'session' && rolls?.length === 0 && !!days?.length && (
                <Alert severity="info">{dayError ? tr('Falha ao carregar a sessão.', 'Could not load this session.') : tr('Nenhuma rolagem registrada nesta data.', 'No rolls recorded on this date.')}</Alert>
            )}
            {scope === 'session' && rolls && rolls.length > 0 && (
                <Stack spacing={2}>
                    {navigation}
                    {panel === 'highlights' && <StatCounters totals={sessionSum} scope="session" />}
                    {panel === 'highlights' && <Section title={tr("Destaques da noite", 'Highlights of the night')}>
                        <AwardGrid awards={sessionAwards} />
                    </Section>}
                    {panel === 'people' && <Section title={tr("Por personagem", 'By character')}>
                        <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%,310px), 1fr))', gap: 1.5 }}>
                            {people.map((p, i) => <PersonCard key={p.key} person={p} index={i} onRolls={() => {
                                setWho(p.key)
                                setQuery('')
                                setVisible(PAGE)
                                setPanel('history')
                                sectionRef.current?.scrollIntoView({ block: 'start', behavior: reduced ? 'instant' : 'smooth' })
                            }} />)}
                        </Box>
                    </Section>}
                    {panel === 'people' && day && combat.some(r => r.day === day) && <Section title={tr('Combate aplicado', 'Applied combat')}
                        hint={tr('O que o mestre aplicou com alvos, sem o que foi desfeito.', 'What the GM applied with targets, minus anything undone.')}>
                        <CombatStats rows={combat} day={day} people={people} />
                    </Section>}
                    {panel === 'dice' && <Section title={tr("O d20 da noite", 'The night\'s d20')}>
                        <D20Histogram people={people} tableHist={sessionSum.hist} />
                    </Section>}
                    {panel === 'history' && <Section title={tr("Rolagens", 'Rolls')}>
                        <Box component="label" sx={{ display: 'flex', alignItems: 'center', gap: 1, bgcolor: parchment.paper,
                            borderRadius: 2, border: `1px solid ${rule}`, px: 1.25, mb: 1.5, '&:focus-within': { borderColor: greenInk.main } }}>
                            <Search sx={{ color: greenInk.main }} />
                            <Box component="input" type="search" value={query} onChange={e => { setQuery(e.target.value); setVisible(PAGE) }}
                                placeholder={tr('Buscar pelo nome da rolagem', 'Search by roll name')} aria-label={tr('Buscar rolagens', 'Search rolls')}
                                sx={{ flex: 1, minWidth: 0, py: 1.5, border: 0, outline: 0, font: 'inherit', color: 'inherit', bgcolor: 'transparent' }} />
                            <Typography role="status" sx={{ fontWeight: 700 }}>{filtered.length}</Typography>
                        </Box>
                        {!filtered.length && <Typography sx={{ mb: 1 }}>{tr('Nenhuma rolagem encontrada.', 'No matching rolls.')}</Typography>}
                        <Stack direction="row"  sx={{ flexWrap: 'wrap', gap: 0.75, mb: 1 }}>
                            <Chip label={tr(`Todos · ${rolls.length}`, `All · ${rolls.length}`)} onClick={() => { setWho(null); setVisible(PAGE) }} color={who === null ? 'primary' : 'default'} variant={who === null ? 'filled' : 'outlined'} />
                            {people.map((p) => (
                                <Chip key={p.key} label={`${p.name} · ${p.rolls}`} onClick={() => { setWho(p.key); setVisible(PAGE) }}
                                    color={who === p.key ? 'primary' : 'default'} variant={who === p.key ? 'filled' : 'outlined'} />
                            ))}
                        </Stack>
                        <Stack spacing={1}>
                            {filtered.slice(0, visible).map(r => (
                                <Box key={r.id} sx={{ px: 1.5, py: .5, bgcolor: parchment.paper, borderRadius: 2,
                                    border: `1px solid ${rule}`, borderLeft: `4px solid ${r.color}`, overflowWrap: 'anywhere' }}>
                                    <HistoryRow roll={r} />
                                </Box>
                            ))}
                        </Stack>
                        {filtered.length > visible && (
                            <Button onClick={() => setVisible((v) => v + PAGE)} sx={{ mt: 1 }}>
                                {tr(`Mostrar mais (${filtered.length - visible} restantes)`, `Show more (${filtered.length - visible} left)`)}
                            </Button>
                        )}
                    </Section>}
                    <DamageNote />
                </Stack>
            )}
        </Container>
    )
}

const Section = ({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) => (
    <Box component="section" sx={{ minWidth: 0 }}>
        <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 1, flexWrap: 'wrap', mb: 1.5 }}>
            <Typography variant="h5" component="h2" sx={{ fontWeight: 700, fontFamily: displayFont, color: greenInk.main, display: 'flex', alignItems: 'center', gap: 1 }}><AutoAwesome sx={{ color: gold.deep, fontSize: 18 }} />{title}</Typography>
            {hint && <Typography variant="caption" color="text.secondary">{hint}</Typography>}
        </Box>
        {children}
    </Box>
)

const DamageNote = () => (
    <Typography variant="caption" color="text.secondary">
        {tr('O dano soma tudo o que foi rolado, mesmo quando o golpe errou: o app não sabe se acertou. Dano persistente não entra.', 'Damage adds up everything rolled, even when the Strike missed: the app doesn\'t know if it hit. Persistent damage isn\'t counted.')}</Typography>
)

/**
 * Só conta o que foi rolado com a sessão iniciada (o banco marca cada rolagem; ver a migration
 * `rolagens_da_sessao`). O aviso diz isso, para ninguém estranhar a rolagem de teste que não entrou.
 */
const SessionNotice = () => {
    const mesa = useMesaInfo()
    const { isGm } = useRole()
    return (
        <Box sx={{ mb: 2, display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 1, color: greenInk.main }}>
            <Typography variant="body2" sx={{ flex: '1 1 270px' }}>
                {mesa.sessionStartedAt
                    ? tr(`Sessão em andamento, ${sessionSince(mesa.sessionStartedAt)}. As rolagens de agora contam.`, `Session in progress, ${sessionSince(mesa.sessionStartedAt)}. Rolls count now.`)
                    : tr('Só contamos rolagens feitas durante uma sessão iniciada pelo GM.', 'Only rolls made during a session started by the GM count.')}
            </Typography>
            {isGm && !mesa.sessionStartedAt && <Button component={Link} to="/mesa" variant="outlined" size="small">{tr('Iniciar sessão', 'Start session')}</Button>}
        </Box>
    )
}
