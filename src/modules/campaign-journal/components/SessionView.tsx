import { memo, useCallback, useMemo, useState } from 'react'
import { Link as RouterLink, useNavigate } from 'react-router-dom'
import {
    Alert, Autocomplete, Avatar, Box, Button, Chip, IconButton, Paper, Stack, Tab, Tabs, TextField,
    ToggleButton, ToggleButtonGroup, Typography,
} from '@mui/material'
import {
    Add as AddIcon, ArrowUpward, ArrowDownward, Delete as DeleteIcon, PlayArrow as StartIcon, Stop as StopIcon,
    Close as CloseIcon, History as HistoryIcon, EditNote, MovieFilter, Shield, Groups, AutoStories, MenuBook,
} from '@mui/icons-material'
import { useMesaInfo } from '../../../services/auth'
import { saveMesaSettings } from '../../../services/members'
import { diaryDayOf } from '../../../services/diary'
import { useImageUrl } from '../../../services/images'
import { bodyFont, displayFont, gold, green, parchment, rule, greenInk, onFrame } from '../../../theme'
import { foldName, linkName, wikiNames } from '../../../components/markdown/blocks'
import { useWikiIndex, type WikiSummary } from '../../../services/wiki'
import { KIND_LABEL as WIKI_KIND_LABEL } from '../../wiki/kinds'
import { ChronicleButton } from './ChronicleDialog'
import {
    CATALOG_KINDS, KIND_LABEL, newId, WIKI_LINK_PREFIX, type CatalogKind, type DocKind, type JournalSummary, type PlannedEncounter,
    type Scene, type SceneStatus, type SessionData, type SessionDoc, type ThreadStatus,
} from '../doc'
import { TEMPLATES } from '../templates'
import { JournalEditor } from './JournalEditor'
import { EncounterPlanner } from './EncounterPlanner'
import { SessionLog } from './SessionLog'
import { ThreadsPanel } from './ThreadsPanel'
import { tr } from '../../../i18n'

// Uma página por sessão: a preparação, as cenas (com o que já foi feito), os
// encontros planejados, o elenco que aparece (do catálogo da campanha), o
// registro do que acontece na mesa e o resumo do fim.

type TabKey = 'prep' | 'scenes' | 'encounters' | 'cast' | 'log' | 'recap'

const tabIcons = { prep: <EditNote />, scenes: <MovieFilter />, encounters: <Shield />, cast: <Groups />, log: <MenuBook />, recap: <AutoStories /> }

const NO_PAGES: WikiSummary[] = []

const SCENE_STATUS: Record<SceneStatus, string> = { planned: tr('Planejada', 'Planned'), done: tr('Feita', 'Done'), skipped: tr('Pulada', 'Skipped') }

interface Props {
    doc: SessionDoc
    version: number
    update: (fn: (d: SessionDoc) => SessionDoc) => void
    docs: JournalSummary[]
    /** O grupo das fichas publicadas (o padrão do planejador). */
    publishedParty: { level: number; size: number } | null
    onOpen: (id: string) => void
    /** Cria sem sair daqui; `from` = a sessão de origem (o gancho nasce "introduzido" nela). */
    onCreate: (kind: DocKind, title: string, from?: string) => Promise<string | null>
    onThreadStatus: (id: string, status: ThreadStatus) => void
}

function Thumb({ url, name }: { url: string | null; name: string }) {
    const src = useImageUrl(url)
    return <Avatar src={src ?? undefined} variant="rounded" sx={{ width: 32, height: 32, bgcolor: green.mid, fontSize: '0.8rem' }}>{name.slice(0, 2).toUpperCase()}</Avatar>
}

function SceneCard({ scene, version, first, last, onChange, onMove, onRemove }: {
    scene: Scene; version: number; first: boolean; last: boolean
    onChange: (s: Scene) => void; onMove: (d: -1 | 1) => void; onRemove: () => void
}) {
    return (
        <Paper variant="outlined" sx={{ p: { xs: 1.5, sm: 2 }, borderRadius: 2, borderLeft: `3px solid ${scene.status === 'done' ? greenInk.mid : gold.main}`, opacity: scene.status === 'skipped' ? 0.7 : 1 }}>
            <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap sx={{ mb: 1.5 }}>
                <TextField
                    size="small"
                    label={tr("Cena", 'Scene')}
                    value={scene.title}
                    onChange={(e) => onChange({ ...scene, title: e.target.value.slice(0, 120) })}
                    sx={{ flex: '1 1 200px', minWidth: 0 }}
                />
                <ToggleButtonGroup
                    size="small"
                    exclusive
                    value={scene.status}
                    onChange={(_, v: SceneStatus | null) => { if (v) onChange({ ...scene, status: v }) }}
                    sx={{ '& .MuiToggleButton-root': { py: 0.25, px: 1, textTransform: 'none' } }}
                >
                    {(Object.keys(SCENE_STATUS) as SceneStatus[]).map((s) => <ToggleButton key={s} value={s}>{SCENE_STATUS[s]}</ToggleButton>)}
                </ToggleButtonGroup>
                <Box>
                    <IconButton size="small" aria-label={tr(`Subir a cena ${scene.title}`, `Move the scene ${scene.title} up`)} disabled={first} onClick={() => onMove(-1)}><ArrowUpward fontSize="small" /></IconButton>
                    <IconButton size="small" aria-label={tr(`Descer a cena ${scene.title}`, `Move the scene ${scene.title} down`)} disabled={last} onClick={() => onMove(1)}><ArrowDownward fontSize="small" /></IconButton>
                    <IconButton size="small" aria-label={tr(`Apagar a cena ${scene.title}`, `Delete the scene ${scene.title}`)} onClick={onRemove}><DeleteIcon fontSize="small" /></IconButton>
                </Box>
            </Stack>
            <JournalEditor
                key={`${scene.id}-${version}`}
                value={scene.md}
                onChange={(md) => onChange({ ...scene, md })}
                imageName={scene.title || tr('cena', 'scene')}
                template={TEMPLATES.scene}
                minRows={5}
                aria-label={tr(`Texto da cena ${scene.title}`, `Text of the scene ${scene.title}`)}
            />
        </Paper>
    )
}

const move = <T,>(list: T[], i: number, d: -1 | 1): T[] => {
    const j = i + d
    if (j < 0 || j >= list.length) return list
    const next = [...list]
    ;[next[i], next[j]] = [next[j], next[i]]
    return next
}

/** NPCs, locais, itens e facções desta sessão — escolhidos do catálogo, ou criados aqui. */
function CastPanel({ data, docs, onLinks, onOpen, onCreate }: {
    data: SessionData; docs: JournalSummary[]
    onLinks: (links: string[]) => void; onOpen: (id: string) => void
    onCreate: (kind: DocKind, title: string) => Promise<string | null>
}) {
    const navigate = useNavigate()
    const [kind, setKind] = useState<CatalogKind>('npc')
    const [name, setName] = useState('')
    const catalog = docs.filter((d) => (CATALOG_KINDS as readonly string[]).includes(d.kind))
    const wikiPages = useWikiIndex().list?.pages ?? NO_PAGES
    const wikiByName = useMemo(() => {
        const map = new Map<string, WikiSummary>()
        for (const p of wikiPages) for (const n of [p.title, ...p.aliases]) if (!map.has(foldName(n))) map.set(foldName(n), p)
        return map
    }, [wikiPages])
    const wikiLinked = data.links
        .filter((l) => l.startsWith(WIKI_LINK_PREFIX))
        .map((l) => wikiPages.find((p) => p.id === l.slice(WIKI_LINK_PREFIX.length)))
        .filter((p): p is WikiSummary => !!p)
    const wikiOptions = wikiPages.filter((p) => !data.links.includes(WIKI_LINK_PREFIX + p.id)).sort((a, b) => a.title.localeCompare(b.title))
    const linked = data.links.map((id) => catalog.find((d) => d.id === id)).filter((d): d is JournalSummary => !!d)
    const options = catalog.filter((d) => !data.links.includes(d.id)).sort((a, b) => a.title.localeCompare(b.title))

    // Nomes citados com [[…]] na sessão que ainda não estão no elenco.
    const cited = useMemo(() => {
        const text = [data.prep, data.recap, ...data.scenes.map((s) => s.md), ...data.encounters.map((e) => e.md)].join('\n')
        return wikiNames(text)
    }, [data.prep, data.recap, data.scenes, data.encounters])
    const byName = new Map(catalog.map((d) => [d.title.toLowerCase(), d]))
    const forced = (n: string) => /^wiki:/i.test(n)
    const toLink = cited.filter((n) => !forced(n)).map((n) => byName.get(n.toLowerCase())).filter((d): d is JournalSummary => !!d && !data.links.includes(d.id))
    // Citados que não estão no catálogo, mas são páginas da Wiki da Mesa.
    const toLinkWiki = [...new Map(cited
        .filter((n) => forced(n) || !byName.has(n.toLowerCase()))
        .map((n) => wikiByName.get(foldName(linkName(n))))
        .filter((p): p is WikiSummary => !!p && !data.links.includes(WIKI_LINK_PREFIX + p.id))
        .map((p) => [p.id, p])).values()]
    const toCreate = cited.filter((n) => !forced(n) && !byName.has(n.toLowerCase()) && !wikiByName.has(foldName(n)))

    const create = async (title: string, k: CatalogKind) => {
        const id = await onCreate(k, title)
        if (id) onLinks([...data.links, id])
    }

    return (
        <Stack spacing={2}>
            {(toLink.length > 0 || toLinkWiki.length > 0 || toCreate.length > 0) && (
                <Alert severity="info" icon={false}>
                    <Typography variant="body2" sx={{ mb: 1 }}>{tr('Citados no texto desta sessão:', 'Mentioned in this session\'s text:')}</Typography>
                    <Stack direction="row" spacing={0.75} flexWrap="wrap" useFlexGap>
                        {toLink.map((d) => (
                            <Chip key={d.id} size="small" icon={<AddIcon />} label={tr(`Pôr no elenco: ${d.title}`, `Add to the cast: ${d.title}`)} onClick={() => onLinks([...data.links, d.id])} />
                        ))}
                        {toLinkWiki.map((p) => (
                            <Chip key={p.id} size="small" icon={<AddIcon />} label={tr(`Pôr no elenco (Wiki): ${p.title}`, `Add to the cast (wiki): ${p.title}`)} onClick={() => onLinks([...data.links, WIKI_LINK_PREFIX + p.id])} />
                        ))}
                        {toCreate.map((n) => (
                            <Chip key={n} size="small" variant="outlined" icon={<AddIcon />} label={tr(`Criar NPC: ${n}`, `Create NPC: ${n}`)} onClick={() => void create(n, 'npc')} />
                        ))}
                    </Stack>
                </Alert>
            )}

            {CATALOG_KINDS.map((k) => {
                const list = linked.filter((d) => d.kind === k)
                if (list.length === 0) return null
                return (
                    <Box key={k}>
                        <Typography sx={{ fontFamily: displayFont, fontWeight: 700, color: greenInk.main, mb: 0.75 }}>{KIND_LABEL[k].many}</Typography>
                        <Box sx={{ display: 'grid', gap: 1, gridTemplateColumns: 'repeat(auto-fill, minmax(min(220px, 100%), 1fr))' }}>
                            {list.map((d) => (
                                <Box key={d.id} sx={{
                                    display: 'flex', alignItems: 'center', gap: 1, p: 0.75, pl: 1,
                                    border: `1px solid ${rule}`, borderRadius: 1, bgcolor: parchment.paper,
                                }}>
                                    <Thumb url={d.image} name={d.title} />
                                    <Button onClick={() => onOpen(d.id)} sx={{ flex: 1, minWidth: 0, justifyContent: 'flex-start', textTransform: 'none', color: 'text.primary', px: 0.5 }}>
                                        <Typography noWrap sx={{ fontWeight: 600 }}>{d.title}</Typography>
                                    </Button>
                                    <IconButton size="small" aria-label={tr(`Tirar ${d.title} do elenco`, `Remove ${d.title} from the cast`)} onClick={() => onLinks(data.links.filter((x) => x !== d.id))}>
                                        <CloseIcon fontSize="small" />
                                    </IconButton>
                                </Box>
                            ))}
                        </Box>
                    </Box>
                )
            })}
            {wikiLinked.length > 0 && (
                <Box>
                    <Typography sx={{ fontFamily: displayFont, fontWeight: 700, color: greenInk.main, mb: 0.75 }}>{tr('Da Wiki da Mesa', 'From the Table Wiki')}</Typography>
                    <Box sx={{ display: 'grid', gap: 1, gridTemplateColumns: 'repeat(auto-fill, minmax(min(220px, 100%), 1fr))' }}>
                        {wikiLinked.map((p) => (
                            <Box key={p.id} sx={{
                                display: 'flex', alignItems: 'center', gap: 1, p: 0.75, pl: 1,
                                border: `1px solid ${rule}`, borderRadius: 1, bgcolor: parchment.paper,
                            }}>
                                <Thumb url={p.image} name={p.title} />
                                <Button onClick={() => navigate(`/wiki/${p.id}`)} sx={{ flex: 1, minWidth: 0, justifyContent: 'flex-start', textTransform: 'none', color: 'text.primary', px: 0.5, display: 'block', textAlign: 'left' }}>
                                    <Typography noWrap sx={{ fontWeight: 600 }}>{p.title}</Typography>
                                    <Typography noWrap variant="caption" color="text.secondary" component="div">{WIKI_KIND_LABEL[p.kind].one}</Typography>
                                </Button>
                                <IconButton size="small" aria-label={tr(`Tirar ${p.title} do elenco`, `Remove ${p.title} from the cast`)} onClick={() => onLinks(data.links.filter((x) => x !== WIKI_LINK_PREFIX + p.id))}>
                                    <CloseIcon fontSize="small" />
                                </IconButton>
                            </Box>
                        ))}
                    </Box>
                </Box>
            )}
            {linked.length === 0 && wikiLinked.length === 0 && (
                <Typography color="text.secondary" sx={{ fontStyle: 'italic' }}>
                    {tr('Ninguém no elenco ainda. Escolha do catálogo da campanha ou crie aqui.', 'Nobody in the cast yet. Pick from the campaign catalog or create one here.')}</Typography>
            )}

            <Paper variant="outlined" sx={{ p: 1.5 }}>
                <Typography variant="body2" sx={{ fontWeight: 600, mb: 1 }}>{tr('Do catálogo', 'From the catalog')}</Typography>
                <Autocomplete
                    size="small"
                    options={options}
                    groupBy={(o) => KIND_LABEL[o.kind].many}
                    getOptionLabel={(o) => o.title}
                    value={null}
                    onChange={(_, v) => { if (v) onLinks([...data.links, v.id]) }}
                    renderInput={(params) => <TextField {...params} placeholder={tr("Buscar NPC, local, item…", 'Search NPC, place, item…')} />}
                    noOptionsText={tr("Nada no catálogo com esse nome", 'Nothing in the catalog with that name')}
                    blurOnSelect
                    clearOnBlur
                />
                {wikiOptions.length > 0 && (
                    <>
                        <Typography variant="body2" sx={{ fontWeight: 600, mt: 2, mb: 1 }}>{tr('Da Wiki da Mesa', 'From the Table Wiki')}</Typography>
                        <Autocomplete
                            size="small"
                            options={wikiOptions}
                            groupBy={(o) => WIKI_KIND_LABEL[o.kind].many}
                            getOptionLabel={(o) => o.title}
                            value={null}
                            onChange={(_, v) => { if (v) onLinks([...data.links, WIKI_LINK_PREFIX + v.id]) }}
                            renderInput={(params) => <TextField {...params} placeholder={tr('Buscar na Wiki…', 'Search the wiki…')} />}
                            noOptionsText={tr('Nada na Wiki com esse nome', 'Nothing on the wiki with that name')}
                            blurOnSelect
                            clearOnBlur
                        />
                    </>
                )}
                <Typography variant="body2" sx={{ fontWeight: 600, mt: 2, mb: 1 }}>{tr('Novo', 'New')}</Typography>
                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1}>
                    <TextField
                        size="small"
                        select
                        value={kind}
                        onChange={(e) => setKind(e.target.value as CatalogKind)}
                        slotProps={{ select: { native: true }, htmlInput: { 'aria-label': tr('Tipo', 'Kind') } }}
                        sx={{ minWidth: 120 }}
                    >
                        {CATALOG_KINDS.map((k) => <option key={k} value={k}>{KIND_LABEL[k].one}</option>)}
                    </TextField>
                    <TextField
                        size="small"
                        placeholder={tr("Nome", 'Name')}
                        value={name}
                        onChange={(e) => setName(e.target.value.slice(0, 200))}
                        onKeyDown={(e) => { if (e.key === 'Enter' && name.trim()) { void create(name.trim(), kind); setName('') } }}
                        sx={{ flex: 1 }}
                    />
                    <Button variant="outlined" startIcon={<AddIcon />} disabled={!name.trim()} onClick={() => { void create(name.trim(), kind); setName('') }}>
                        {tr('Criar', 'Create')}</Button>
                </Stack>
            </Paper>
        </Stack>
    )
}

export const SessionView = memo(function SessionView({ doc, version, update, docs, publishedParty, onOpen, onCreate, onThreadStatus }: Props) {
    const [tab, setTab] = useState<TabKey>('prep')
    const mesa = useMesaInfo()
    const [busy, setBusy] = useState(false)
    const [error, setError] = useState<string | null>(null)
    const data = doc.data

    const setData = useCallback((patch: Partial<SessionData> | ((d: SessionData) => Partial<SessionData>)) => {
        update((d) => ({ ...d, data: { ...d.data, ...(typeof patch === 'function' ? patch(d.data) : patch) } }))
    }, [update])

    const party = data.party ?? publishedParty ?? { level: 1, size: 4 }

    const setScene = (id: string, next: Scene) => setData((d) => ({ scenes: d.scenes.map((s) => (s.id === id ? next : s)) }))
    const setEncounter = (id: string, next: PlannedEncounter) =>
        setData((d) => ({ encounters: d.encounters.map((e) => (e.id === id ? next : e)) }))

    const today = diaryDayOf(Date.now())
    const startSession = async () => {
        setBusy(true)
        setError(null)
        if (!mesa.sessionStartedAt) {
            const out = await saveMesaSettings({ session: 'start' })
            if (!out.ok) { setError(out.error); setBusy(false); return }
        }
        setData({ playedOn: today, status: 'played' })
        setTab('log')
        setBusy(false)
    }
    const endSession = async () => {
        setBusy(true)
        const out = await saveMesaSettings({ session: 'end' })
        if (!out.ok) setError(out.error)
        setBusy(false)
    }

    const doneScenes = data.scenes.filter((s) => s.status === 'done').length
    const tabs: { key: TabKey; label: string; count?: number }[] = [
        { key: 'prep', label: tr('Preparação', 'Prep') },
        { key: 'scenes', label: tr('Cenas', 'Scenes'), count: data.scenes.length },
        { key: 'encounters', label: tr('Encontros', 'Encounters'), count: data.encounters.length },
        { key: 'cast', label: tr('Elenco', 'Cast'), count: data.links.filter((id) => id.startsWith(WIKI_LINK_PREFIX) || docs.some((d) => d.id === id && d.kind !== 'thread')).length },
        { key: 'log', label: tr('Registro', 'Log'), count: data.log.length },
        { key: 'recap', label: tr('Resumo', 'Summary') },
    ]

    return (
        <Box>
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} alignItems={{ sm: 'center' }} flexWrap="wrap" useFlexGap sx={{ mb: 2 }}>
                <TextField
                    size="small"
                    type="number"
                    label={tr("Nº", 'No.')}
                    value={data.number}
                    onChange={(e) => {
                        const n = Math.max(0, Math.min(9999, parseInt(e.target.value, 10) || 0))
                        update((d) => ({ ...d, sort: n, data: { ...d.data, number: n } }))
                    }}
                    sx={{ width: 90 }}
                />
                <TextField
                    size="small"
                    type="date"
                    label={tr("Marcada para", 'Scheduled for')}
                    value={data.plannedFor ?? ''}
                    onChange={(e) => setData({ plannedFor: e.target.value || null })}
                    slotProps={{ inputLabel: { shrink: true } }}
                    sx={{ width: { xs: '100%', sm: 180 } }}
                />
                <Chip
                    label={data.status === 'played' ? tr(`Jogada${data.playedOn ? ` em ${data.playedOn.split('-').reverse().join('/')}` : ''}`, `Played${data.playedOn ? ` on ${data.playedOn}` : ''}`) : tr('Planejada', 'Planned')}
                    onDelete={data.status === 'played' ? () => setData({ status: 'planned', playedOn: null }) : undefined}
                    sx={{ alignSelf: { xs: 'flex-start', sm: 'center' }, ...(data.status === 'played' ? { bgcolor: green.mid, color: onFrame.paper } : {}) }}
                />
                <Box sx={{ flex: 1 }} />
                {mesa.sessionStartedAt && data.playedOn === today ? (
                    <Button variant="outlined" color="error" startIcon={<StopIcon />} disabled={busy} onClick={() => void endSession()}>
                        {tr('Encerrar a sessão', 'End the session')}</Button>
                ) : (
                    <Button variant="contained" startIcon={<StartIcon />} disabled={busy} onClick={() => void startSession()}>
                        {tr('Começar a sessão', 'Start the session')}</Button>
                )}
                {data.playedOn && (
                    <Button component={RouterLink} to={`/historico?dia=${data.playedOn}`} startIcon={<HistoryIcon />}>
                        {tr('Rolagens deste dia', 'This day\'s rolls')}</Button>
                )}
            </Stack>
            {error && <Alert severity="error" onClose={() => setError(null)} sx={{ mb: 2 }}>{error}</Alert>}

            <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: 'minmax(0, 1fr)', xl: 'minmax(0, 1fr) 260px' }, alignItems: 'start' }}>
                <Box sx={{ minWidth: 0 }}>
                    <Tabs
                        value={tab}
                        onChange={(_, v: TabKey) => setTab(v)}
                        variant="scrollable"
                        scrollButtons="auto"
                        allowScrollButtonsMobile
                        aria-label={tr('Seções da sessão', 'Session sections')}
                        sx={{ mb: 2, bgcolor: parchment.sunken, borderRadius: 2, p: 0.5, '& .MuiTabs-indicator': { display: 'none' } }}
                    >
                        {tabs.map((t) => (
                            <Tab
                                key={t.key}
                                value={t.key}
                                icon={tabIcons[t.key]}
                                iconPosition="top"
                                sx={{ textTransform: 'none', minWidth: 0, minHeight: 58, px: 1.5, borderRadius: 1.5, '&.Mui-selected': { bgcolor: green.main, color: onFrame.paper }, '&.Mui-selected span': { color: 'inherit' } }}
                                label={(
                                    <Box component="span">
                                        {t.label}
                                        {!!t.count && (
                                            <Box component="span" sx={{ ml: 0.75, color: gold.deep, fontWeight: 700, fontSize: '0.8em', fontFamily: bodyFont }}>
                                                {t.key === 'scenes' ? `${doneScenes}/${t.count}` : t.count}
                                            </Box>
                                        )}
                                    </Box>
                                )}
                            />
                        ))}
                    </Tabs>

                    {tab === 'prep' && (
                        <JournalEditor
                            key={`prep-${version}`}
                            value={data.prep}
                            onChange={(prep) => setData({ prep })}
                            imageName={doc.title}
                            template={TEMPLATES.prep}
                            minRows={16}
                            placeholder={tr("Onde paramos, o objetivo da sessão, segredos e pistas…", 'Where we stopped, the session\'s goal, secrets and clues…')}
                            aria-label={tr("Preparação da sessão", 'Session prep')}
                        />
                    )}

                    {tab === 'scenes' && (
                        <Stack spacing={2}>
                            {data.scenes.map((s, i) => (
                                <SceneCard
                                    key={s.id}
                                    scene={s}
                                    version={version}
                                    first={i === 0}
                                    last={i === data.scenes.length - 1}
                                    onChange={(next) => setScene(s.id, next)}
                                    onMove={(d) => setData((cur) => ({ scenes: move(cur.scenes, cur.scenes.findIndex((x) => x.id === s.id), d) }))}
                                    onRemove={() => {
                                        if (window.confirm(tr(`Apagar a cena "${s.title || 'sem título'}"?`, `Delete the scene "${s.title || 'untitled'}"?`))) setData((cur) => ({ scenes: cur.scenes.filter((x) => x.id !== s.id) }))
                                    }}
                                />
                            ))}
                            <Button
                                variant="outlined"
                                startIcon={<AddIcon />}
                                onClick={() => setData((cur) => ({ scenes: [...cur.scenes, { id: newId('c'), title: tr(`Cena ${cur.scenes.length + 1}`, `Scene ${cur.scenes.length + 1}`), md: '', status: 'planned' }] }))}
                                sx={{ alignSelf: 'flex-start' }}
                            >
                                {tr('Nova cena', 'New scene')}</Button>
                        </Stack>
                    )}

                    {tab === 'encounters' && (
                        <Stack spacing={2}>
                            <Paper variant="outlined" sx={{ p: 1.5 }}>
                                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} alignItems={{ sm: 'center' }}>
                                    <Typography variant="body2" sx={{ fontWeight: 600 }}>{tr('Grupo', 'Group')}</Typography>
                                    <Stack direction="row" spacing={1.5}>
                                        <TextField
                                            size="small" type="number" label={tr("Nível", 'Level')} value={party.level}
                                            onChange={(e) => setData({ party: { ...party, level: Math.max(-1, Math.min(25, parseInt(e.target.value, 10) || 1)) } })}
                                            sx={{ width: 90 }}
                                        />
                                        <TextField
                                            size="small" type="number" label={tr("Personagens", 'Characters')} value={party.size}
                                            onChange={(e) => setData({ party: { ...party, size: Math.max(1, Math.min(12, parseInt(e.target.value, 10) || 4)) } })}
                                            sx={{ width: 120 }}
                                        />
                                    </Stack>
                                    <Typography variant="caption" color="text.secondary" sx={{ flex: 1 }}>
                                        {data.party
                                            ? tr('Definido à mão para esta sessão.', 'Set by hand for this session.')
                                            : publishedParty ? tr('Pelas fichas publicadas da mesa.', 'From the table\'s published sheets.') : tr('Sem fichas publicadas: ajuste à mão.', 'No published sheets: adjust by hand.')}
                                    </Typography>
                                    {data.party && publishedParty && (
                                        <Button size="small" onClick={() => setData({ party: null })}>{tr('Usar as fichas da mesa', 'Use the table\'s sheets')}</Button>
                                    )}
                                </Stack>
                            </Paper>
                            {data.encounters.map((e) => (
                                <EncounterPlanner
                                    key={e.id}
                                    encounter={e}
                                    party={party}
                                    version={version}
                                    onChange={(next) => setEncounter(e.id, next)}
                                    onRemove={() => {
                                        if (window.confirm(tr(`Apagar o encontro "${e.title || 'sem título'}"?`, `Delete the encounter "${e.title || 'untitled'}"?`))) setData((cur) => ({ encounters: cur.encounters.filter((x) => x.id !== e.id) }))
                                    }}
                                />
                            ))}
                            <Button
                                variant="outlined"
                                startIcon={<AddIcon />}
                                onClick={() => setData((cur) => ({ encounters: [...cur.encounters, { id: newId('e'), title: tr(`Encontro ${cur.encounters.length + 1}`, `Encounter ${cur.encounters.length + 1}`), md: '', creatures: [], status: 'planned' }] }))}
                                sx={{ alignSelf: 'flex-start' }}
                            >
                                {tr('Novo encontro', 'New encounter')}</Button>
                        </Stack>
                    )}

                    {tab === 'cast' && (
                        <CastPanel data={data} docs={docs} onLinks={(links) => setData({ links })} onOpen={onOpen} onCreate={onCreate} />
                    )}

                    {tab === 'log' && <SessionLog log={data.log} onChange={(log) => setData({ log })} />}

                    {tab === 'recap' && (
                        <Stack spacing={1.5}>
                            <JournalEditor
                                key={`recap-${version}`}
                                value={data.recap}
                                onChange={(recap) => setData({ recap })}
                                imageName={doc.title}
                                template={TEMPLATES.recap}
                                minRows={12}
                                placeholder={tr("O que aconteceu, ganchos para a próxima, recompensas dadas…", 'What happened, hooks for next time, rewards given…')}
                                aria-label={tr("Resumo da sessão", 'Session summary')}
                            />
                            <ChronicleButton session={doc} onPublished={(id) => setData({ chronicle: id })} />
                        </Stack>
                    )}
                </Box>
                <ThreadsPanel
                    docs={docs}
                    sessionId={doc.id}
                    linked={data.links}
                    onOpen={onOpen}
                    onLink={(id) => setData((d) => ({ links: d.links.includes(id) ? d.links : [...d.links, id] }))}
                    onStatus={onThreadStatus}
                    onCreate={async (title) => {
                        const id = await onCreate('thread', title, doc.id)
                        if (id) setData((d) => ({ links: [...d.links, id] }))
                    }}
                />
            </Box>
        </Box>
    )
})
