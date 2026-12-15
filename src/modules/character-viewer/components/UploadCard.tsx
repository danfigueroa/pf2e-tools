import { useRef, useState } from 'react'
import {
    Box,
    Button,
    Card,
    CardActionArea,
    TextField,
    CircularProgress,
    Divider,
    LinearProgress,
    Typography,
    Alert,
} from '@mui/material'
import { CloudUpload as UploadIcon, PersonAddAlt1 as BuilderIcon } from '@mui/icons-material'
import { Link } from 'react-router-dom'
import { CAMPAIGN_PRESETS, loadPresetJson, type CharacterPreset } from '../campaignPresets'
import { usePublishedSheets } from '../usePublishedSheets'
import { fetchPublished, type PublishedSheet, type SheetDraft } from '../../../services/sheets'
import { usePreparation } from '../../../services/sheetPreparation'
import { canEditSheet, useRole } from '../../../services/auth'
import { charSlugFromName } from '../charId'
import { TokenBadge } from '../../battle-map/components/TokenBadge'
import { chrome, gold, green, ink, parchment, rule } from '../../../theme'
import { useMesaInfo } from '../../../services/auth'
import { Landscape } from '../../../components/Landscape'
import { tr } from '../../../i18n'

/** De onde veio o JSON: arquivo enviado agora abre o diálogo de publicar. */
export type JsonOrigin =
    | { kind: 'file' }
    | { kind: 'preset'; published: PublishedSheet | null }

interface Props {
    onJson: (data: unknown, origin: JsonOrigin) => void
    error: string | null
    /** Reabre o preparo de uma publicação (o diálogo com a barra). */
    onResume: (draft: SheetDraft) => void
}

const TOKEN_SIZE = 56

/**
 * O token do personagem no cartão — o mesmo que o jogador enviou na ficha e que
 * vai para o mapa (iniciais enquanto não há imagem). Carregando, o círculo
 * gira por cima em vez de sumir, para o cartão não pular.
 */
const CardToken = ({ loading, slug, name }: { loading: boolean; slug: string; name: string }) => (
    <Box sx={{ position: 'relative', width: TOKEN_SIZE, height: TOKEN_SIZE, flexShrink: 0 }}>
        <TokenBadge slug={slug} name={name} size={TOKEN_SIZE} />
        {loading && (
            <CircularProgress
                size={TOKEN_SIZE + 8}
                thickness={2.5}
                sx={{ position: 'absolute', top: -4, left: -4 }}
            />
        )}
    </Box>
)

/**
 * Uma publicação em preparo: o andamento e, para quem pode conduzi-la (quem enviou, o dono da ficha, o
 * GM), "Continuar" — que reabre o diálogo e retoma o preparo neste aparelho.
 */
const DraftRow = ({ draft, canDrive, onResume }: { draft: SheetDraft; canDrive: boolean; onResume: () => void }) => {
    // Rodando nesta aba, o andamento é o daqui (mais novo que o da lista).
    const live = usePreparation(draft.slug)
    // Terminou nesta aba: a lista relê e a linha sai (sem esperar o aviso da mesa).
    if (live?.phase === 'ready' || live?.phase === 'gone') return null
    const progress = live?.draft?.progress ?? draft.progress
    const pct = Math.round((100 * progress.done) / Math.max(1, progress.total))
    return (
        <Card variant="outlined" sx={{ p: 1.5, display: 'flex', alignItems: 'center', gap: 1.5 }}>
            <TokenBadge slug={draft.slug} name={draft.name} size={40} />
            <Box sx={{ flex: 1, minWidth: 0 }}>
                <Typography variant="subtitle2" sx={{ fontWeight: 700, lineHeight: 1.2, overflowWrap: 'anywhere' }}>
                    {draft.name}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                    {draft.className} {draft.level} · {tr(`em preparo · ${pct}%`, `being prepared · ${pct}%`)}
                </Typography>
                <LinearProgress variant="determinate" value={pct} sx={{ mt: 0.5, height: 4, borderRadius: 2 }} />
            </Box>
            {canDrive ? (
                <Button size="small" variant="outlined" onClick={onResume}>{tr('Continuar', 'Continue')}</Button>
            ) : null}
        </Card>
    )
}

export const UploadCard = ({ onJson, error, onResume }: Props) => {
    const inputRef = useRef<HTMLInputElement>(null)
    const [loadingPreset, setLoadingPreset] = useState<string | null>(null)
    const [showImport, setShowImport] = useState(false)

    const { ready, levelOf, find, extras, drafts, draftOf, ownerOf } = usePublishedSheets()
    const role = useRole()
    // O mesmo portão do servidor (`draft-step`): quem enviou, o dono da ficha que já existe, o GM.
    const canDrive = (d: SheetDraft) =>
        (role.userId !== null && d.createdBy === role.userId) || canEditSheet(role, ownerOf(d.slug))

    const handleFile = async (file: File) => {
        try {
            const text = await file.text()
            const json = JSON.parse(text)
            onJson(json, { kind: 'file' })
        } catch {
            onJson({ __invalid: true }, { kind: 'file' })
        }
    }

    const handlePreset = async (preset: CharacterPreset) => {
        setLoadingPreset(preset.filename)
        try {
            const { json, published } = await loadPresetJson(preset)
            onJson(json, { kind: 'preset', published })
        } catch {
            onJson({ __invalid: true }, { kind: 'preset', published: null })
        } finally {
            setLoadingPreset(null)
        }
    }

    // Personagem novo que alguém publicou — não existe arquivo fixo dele.
    const handlePublished = async (slug: string) => {
        setLoadingPreset(slug)
        try {
            const published = await fetchPublished(slug)
            onJson(published?.json ?? { __invalid: true }, { kind: 'preset', published })
        } finally {
            setLoadingPreset(null)
        }
    }

    const [query, setQuery] = useState('')
    const mesa = useMesaInfo()
    const characters = [
        ...CAMPAIGN_PRESETS.map(preset => ({
            slug: charSlugFromName(preset.sheetName), name: preset.name, className: preset.class,
            level: levelOf(preset), key: preset.filename, open: () => handlePreset(preset), published: !!find(preset),
        })),
        ...extras.map(sheet => ({ ...sheet, key: sheet.slug, open: () => handlePublished(sheet.slug), published: true })),
    ].map(c => ({ ...c, mine: !!role.userId && ownerOf(c.slug) === role.userId }))
        .sort((a, b) => Number(b.mine) - Number(a.mine))
    const fold = (value: string) => value.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
    const shown = characters.filter(c => fold(c.name + ' ' + c.className).includes(fold(query.trim())))

    return (
        <Box sx={{ maxWidth: 1100, mx: 'auto' }}>
            <Box sx={{ position: 'relative', overflow: 'hidden', isolation: 'isolate', borderRadius: 3,
                p: { xs: 2.25, sm: 3.5 }, mb: 3, bgcolor: green.deepest, color: chrome.text }}>
                <Box sx={{ position: 'absolute', inset: 0, zIndex: -1, opacity: { xs: .35, sm: .82 } }}><Landscape compact /></Box>
                <Typography sx={{ color: gold.bright, fontWeight: 700, fontSize: '.8rem', letterSpacing: '.1em', textTransform: 'uppercase', overflowWrap: 'anywhere' }}>{mesa.name}</Typography>
                <Typography variant="h2" component="h1" sx={{ mt: .5, mb: 2 }}>{tr('Ficha Virtual', 'Virtual Sheet')}</Typography>
                <Button component={Link} to="/personagens" variant="contained" startIcon={<BuilderIcon />}
                    sx={{ bgcolor: gold.bright, color: green.deepest, '&:hover': { bgcolor: chrome.text } }}>
                    {tr('Criar ou editar personagem', 'Create or edit character')}</Button>
            </Box>
                {drafts.length > 0 && (
                    <>
                        <Typography variant="overline" sx={{ color: 'text.secondary', display: 'block', mb: 1.5 }}>
                            {tr('Em preparo', 'Being prepared')}</Typography>
                        <Box sx={{ display: 'grid', gap: 1, mb: 3 }}>
                            {drafts.map((d) => (
                                <DraftRow key={d.slug} draft={d} canDrive={canDrive(d)} onResume={() => onResume(d)} />
                            ))}
                        </Box>
                    </>
                )}

            <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1.5, mb: 2 }}>
                <Typography variant="h3" sx={{ flexGrow: 1 }}>{tr('Personagens da mesa', 'Table characters')}</Typography>
                {characters.length > 0 && <TextField size="small" type="search" label={tr('Nome ou classe', 'Name or class')}
                    value={query} onChange={e => setQuery(e.target.value)} sx={{ width: { xs: '100%', sm: 260 } }} />}
            </Box>
            {!ready && <LinearProgress />}
            {ready && !shown.length && <Typography role="status" sx={{ color: ink.secondary }}>
                {characters.length ? tr('Nenhum personagem encontrado.', 'No matching characters.')
                    : tr('Crie seu personagem no Criador e aplique a ficha nesta mesa ou importe um arquivo do Pathbuilder.', 'Build a character and apply the sheet to this table or import a Pathbuilder file.')}
            </Typography>}
            <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 290px), 1fr))', gap: 1.5, mb: 3 }}>
                {shown.map(c => (
                    <Card key={c.slug} variant="outlined" sx={{ borderRadius: 2.5, bgcolor: parchment.paper,
                        borderColor: c.mine ? gold.main : rule, '&:hover': { borderColor: gold.main },
                        '@media (prefers-reduced-motion: no-preference)': { transition: 'transform 180ms', '&:hover': { transform: 'translateY(-3px)' } } }}>
                        <CardActionArea onClick={c.open} disabled={loadingPreset !== null}
                            sx={{ p: 2, height: '100%', display: 'flex', gap: 2, justifyContent: 'flex-start' }}>
                            <CardToken loading={loadingPreset === c.key} slug={c.slug} name={c.name} />
                            <Box sx={{ minWidth: 0, overflowWrap: 'anywhere' }}>
                                <Typography variant="caption" sx={{ color: gold.deep, fontWeight: 700, letterSpacing: '.06em', textTransform: 'uppercase' }}>
                                    {draftOf(c.slug) ? tr('Nova versão em preparo', 'New version in progress')
                                        : c.mine ? tr('Minha ficha', 'My sheet')
                                        : !canEditSheet(role, ownerOf(c.slug)) ? tr('Só leitura', 'Read only')
                                        : c.published ? tr('Publicada', 'Published') : tr('Ficha inicial', 'Starter sheet')}
                                </Typography>
                                <Typography variant="h4" component="h3">{c.name}</Typography>
                                <Typography variant="body2" sx={{ color: ink.secondary }}>{c.className} · {tr('Nível', 'Level')} {c.level}</Typography>
                            </Box>
                        </CardActionArea>
                    </Card>
                ))}
            </Box>
                <input
                    ref={inputRef}
                    type="file"
                    accept="application/json,.json"
                    style={{ display: 'none' }}
                    onChange={(e) => {
                        const f = e.target.files?.[0]
                        if (f) handleFile(f)
                        if (inputRef.current) inputRef.current.value = ''
                    }}
                />

                <Divider sx={{ mb: 1.5 }} />
                <Box sx={{ textAlign: 'center' }}>
                    <Button size="small" onClick={() => setShowImport((v) => !v)} aria-expanded={showImport}>
                        {tr('Trazer uma ficha do Pathbuilder', 'Bring a sheet from Pathbuilder')}</Button>
                </Box>
                {showImport && (
                    <Box sx={{ mt: 1.5, textAlign: 'center' }}>
                        <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5, textAlign: 'left' }}>
                            {tr('Para quem já tem o personagem no Pathbuilder: envie o export (JSON) uma vez. Ele vira um personagem do Criador, e daí em diante a ficha muda por lá.',
                                'For a character you already have in Pathbuilder: upload its export (JSON) once. It becomes a Builder character, and from then on the sheet changes there.')}</Typography>
                        <Button
                            variant="outlined"
                            startIcon={<UploadIcon />}
                            onClick={() => inputRef.current?.click()}
                            disabled={loadingPreset !== null}
                        >
                            {tr('Escolher arquivo JSON', 'Choose JSON file')}</Button>
                    </Box>
                )}

                {error && (
                    <Alert severity="error" sx={{ mt: 3, textAlign: 'left' }}>
                        {error}
                    </Alert>
                )}

        </Box>
    )
}
