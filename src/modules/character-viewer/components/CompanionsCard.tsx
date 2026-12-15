import { CollectionTitle } from './SheetCollection'
import { collectionTile } from './sheetStyles'
import { Pets } from '@mui/icons-material'
import { gold, greenInk } from '../../../theme'
import { useRef, useState } from 'react'
import { Alert, Box, Button, ButtonBase, Card, CardContent, Chip, CircularProgress, IconButton, Stack, TextField, Tooltip, Typography } from '@mui/material'
import { Add as AddIcon, Close as RemoveIcon, Crop as CropIcon, PhotoCamera as CameraIcon } from '@mui/icons-material'
import type { BuildInfo } from '../../../pathbuilder/types'
import { NPC_TOKEN_MAX_SIDE, deleteImage, imageErrorText, shrinkImage, uploadImage, useImageUrl } from '../../../services/images'
import { searchCreatures } from '../../../services/creatures'
import { initials } from '../../battle-map/geometry'
import { MAP_BACKDROP, TOKEN_NPC, onFrame } from '../../../theme'
import { MAX_COMPANIONS, type Companion } from '../companions'
import { DEFAULT_FIT, fitStyle, isDefaultFit, sanitizeFit, type TokenFit } from '../../battle-map/tokenFit'
import { TokenFitDialog } from '../../battle-map/components/TokenFitDialog'
import { charSlug, companionsKeyFor } from '../charId'
import { useCompanions } from './useCompanions'
import { useSheetReadOnly } from '../sheetAccess'
import { tr } from '../../../i18n'

/** O token da criatura: toque para enviar ou trocar a imagem (permanente, pasta `tokens/`); o lápis enquadra. */
const CompanionToken = ({ slug, companion, onChange, onFit }: {
    slug: string
    companion: Companion
    onChange: (url: string | null) => void
    onFit: (fit: TokenFit | null) => void
}) => {
    const src = useImageUrl(companion.token?.url)
    const input = useRef<HTMLInputElement>(null)
    const readOnly = useSheetReadOnly()
    const [busy, setBusy] = useState(false)
    const [error, setError] = useState<string | null>(null)
    const [fitting, setFitting] = useState(false)
    const [aspect, setAspect] = useState<{ src: string; value: number } | null>(null)
    const known = src && aspect?.src === src ? aspect.value : null
    const fit = companion.fit ? sanitizeFit(companion.fit) : DEFAULT_FIT

    const upload = async (file: File) => {
        setBusy(true)
        setError(null)
        try {
            // A imagem inteira: o recorte é só o enquadramento, e dá para mudá-lo depois.
            const { blob } = await shrinkImage(file, NPC_TOKEN_MAX_SIDE, false)
            const url = await uploadImage(blob, 'tokens', `${slug}-${companion.name}`)
            const old = companion.token?.url
            onChange(url)
            if (old && old !== url) void deleteImage(old)
        } catch (e) {
            setError(imageErrorText(e))
        } finally {
            setBusy(false)
            if (input.current) input.current.value = ''
        }
    }

    return (
        <Box sx={{ flexShrink: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 0.5 }}>
            <Tooltip title={companion.token ? tr('Trocar o token', 'Change the token') : tr('Enviar o token', 'Upload the token')}>
                <ButtonBase
                    onClick={() => input.current?.click()}
                    // Ficha alheia: enviar subiria a imagem ao Storage antes de a mesa recusar a escrita.
                    disabled={busy || readOnly}
                    aria-label={tr(`${companion.token ? 'Trocar' : 'Enviar'} o token de ${companion.name}`, `${companion.token ? 'Change' : 'Upload'} ${companion.name}'s token`)}
                    sx={{
                        position: 'relative',
                        width: 64,
                        height: 64,
                        borderRadius: '50%',
                        border: `3px solid ${TOKEN_NPC}`,
                        backgroundColor: MAP_BACKDROP,
                        overflow: 'hidden',
                        color: onFrame.page,
                        fontWeight: 700,
                        fontSize: '1.3rem',
                    }}
                >
                    {src
                        ? (
                            <Box
                                component="img"
                                src={src}
                                alt=""
                                onLoad={(e) => {
                                    const { naturalWidth: w, naturalHeight: h } = e.currentTarget
                                    if (w > 0 && h > 0) setAspect({ src, value: w / h })
                                }}
                                sx={known === null
                                    ? { width: '100%', height: '100%', objectFit: 'cover' }
                                    : { position: 'absolute', maxWidth: 'none', ...fitStyle(fit, known) }}
                            />
                        )
                        : initials(companion.name)}
                    <Box sx={{
                        position: 'absolute', right: 0, bottom: 0, width: 22, height: 22, borderRadius: '50%',
                        bgcolor: 'rgba(0,0,0,0.65)', display: 'flex', alignItems: 'center', justifyContent: 'center',
                    }}>
                        {busy ? <CircularProgress size={12} sx={{ color: '#fff' }} /> : <CameraIcon sx={{ fontSize: 14 }} />}
                    </Box>
                </ButtonBase>
            </Tooltip>
            {src && (
                <Button size="small" startIcon={<CropIcon sx={{ fontSize: 14 }} />} onClick={() => setFitting(true)} sx={{ minWidth: 0, py: 0, fontSize: '0.7rem' }}>
                    {tr('Enquadrar', 'Frame')}</Button>
            )}
            <input
                ref={input}
                type="file"
                accept="image/*"
                hidden
                onChange={(e) => { const f = e.target.files?.[0]; if (f) void upload(f) }}
            />
            {error && <Typography variant="caption" color="error" sx={{ display: 'block', maxWidth: 90 }}>{error}</Typography>}
            {fitting && src && (
                <TokenFitDialog
                    name={companion.name}
                    src={src}
                    initial={fit}
                    copies={0}
                    pc={false}
                    onSave={(next) => { onFit(isDefaultFit(next) ? null : { x: next.x, y: next.y, z: next.z }); setFitting(false) }}
                    onClose={() => setFitting(false)}
                />
            )}
        </Box>
    )
}

interface Props { build: BuildInfo }

/**
 * Criaturas que entram no combate junto com o personagem. O nome é o da AON — é
 * por ele que a Iniciativa busca a ficha — e o token fica guardado aqui, uma vez
 * só, como o do personagem.
 */
export const CompanionsCard = ({ build }: Props) => {
    const slug = charSlug(build)
    const readOnly = useSheetReadOnly()
    const companions = useCompanions(companionsKeyFor(build))
    const [name, setName] = useState('')
    const [busy, setBusy] = useState(false)
    const [error, setError] = useState<string | null>(null)
    const [suggestions, setSuggestions] = useState<string[]>([])

    const full = companions.list.length >= MAX_COMPANIONS

    const submit = async (typed = name) => {
        const wanted = typed.trim()
        if (wanted.length < 2) return
        setBusy(true)
        setError(null)
        setSuggestions([])
        const { results } = await searchCreatures(wanted, 6)
        setBusy(false)
        // O nome tem de ser o da AON, senão a Iniciativa não acha a ficha na hora de entrar.
        const exact = results.find((r) => r.name.toLowerCase() === wanted.toLowerCase())
        if (exact) {
            companions.add(exact.name)
            setName('')
            return
        }
        setError(results.length === 0 ? tr(`Não achei "${wanted}" na AON.`, `Couldn't find "${wanted}" on AON.`) : tr(`Não achei exatamente "${wanted}". Quis dizer:`, `Couldn't find exactly "${wanted}". Did you mean:`))
        setSuggestions(results.map((r) => r.name))
    }

    return (
        <Card sx={{ borderRadius: 3 }}>
            <CollectionTitle mark="pet" count={companions.list.length}>{tr('Companheiros de combate', 'Combat companions')}</CollectionTitle>
            <CardContent>
                <Box sx={{ display: 'grid', gap: 2, alignItems: 'center',
                    '@container (min-width: 810px)': !readOnly ? { gridTemplateColumns: '1fr 1fr' } : {} }}>
                    <Box sx={{ display: 'flex', gap: 1.5, alignItems: 'center' }}>
                        <Pets sx={{ color: gold.deep, bgcolor: gold.main + '1c', borderRadius: '50%', fontSize: 52, p: 1.25 }} />
                        <Box sx={{ minWidth: 0 }}>
                            {!companions.list.length && <Typography sx={{ fontWeight: 700, color: greenInk.main }}>
                                {tr('Nenhum companheiro ainda', 'No companions yet')}
                            </Typography>}
                            <Typography variant="body2" color="text.secondary">
                                {tr('Os companheiros entram no encontro e no mapa junto com ', 'Companions join the encounter and map alongside ')}{build.name}.
                                {' '}{tr('O token e o enquadramento ficam salvos.', 'The token and crop are saved.')}
                            </Typography>
                        </Box>
                    </Box>
                    {!readOnly && <Box sx={{ display: 'flex', gap: 1, alignItems: 'center', flexWrap: 'wrap' }}>
                        <TextField
                            size="small" sx={{ flex: '1 1 190px' }}
                            label={tr('Nome na AON', 'AON name')} placeholder={tr('Ex. Animated Armor', 'E.g. Animated Armor')}
                            value={name} disabled={full || busy}
                            onChange={(e) => { setName(e.target.value); setError(null) }}
                            onKeyDown={(e) => { if (e.key === 'Enter') void submit() }}
                        />
                        <Button variant="contained" startIcon={<AddIcon />} disabled={full || busy || name.trim().length < 2} onClick={() => void submit()} sx={{ flex: '1 1 108px', minHeight: 40 }}>
                            {tr('Adicionar', 'Add')}</Button>
                    </Box>}
                </Box>
                <Box sx={{ display: 'grid', gap: 1.25, mt: companions.list.length ? 2 : 0,
                    gridTemplateColumns: 'repeat(auto-fit,minmax(min(100%,260px),1fr))' }}>
                    {companions.list.map((c) => (
                        <Box key={c.id} sx={{ ...collectionTile, p: 1.5, display: 'flex', alignItems: 'center', gap: 1.5 }}>
                            <CompanionToken slug={slug} companion={c} onChange={(url) => companions.setToken(c.id, url)} onFit={(f) => companions.setFit(c.id, f)} />
                            <Typography sx={{ flex: 1, fontWeight: 700, minWidth: 0 }}>{c.name}</Typography>
                            {!readOnly && <Tooltip title={tr("Remover", 'Remove')}>
                                <IconButton
                                    size="small"
                                    aria-label={tr(`Remover ${c.name}`, `Remove ${c.name}`)}
                                    onClick={() => { companions.remove(c.id); if (c.token?.url) void deleteImage(c.token.url) }}
                                >
                                    <RemoveIcon fontSize="small" />
                                </IconButton>
                            </Tooltip>}
                        </Box>
                    ))}
                </Box>
                {error && (
                    <Alert severity="warning" sx={{ mt: 1, py: 0 }}>
                        {error}
                        {suggestions.length > 0 && (
                            <Stack direction="row" sx={{ flexWrap: 'wrap', gap: 0.5, mt: 0.5 }}>
                                {suggestions.map((s) => (
                                    <Chip key={s} label={s} size="small" onClick={() => void submit(s)} />
                                ))}
                            </Stack>
                        )}
                    </Alert>
                )}
                {full && <Typography variant="caption" color="text.secondary">{tr('Limite de ', 'Limit of ')}{MAX_COMPANIONS} {tr('companheiros.', 'companions.')}</Typography>}
            </CardContent>
        </Card>
    )
}
