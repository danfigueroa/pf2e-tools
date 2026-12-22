import { useState, type ReactNode } from 'react'
import { Box, Card, Typography, Button } from '@mui/material'
import { SwapHoriz as SwapIcon, Edit as EditIcon } from '@mui/icons-material'
import { Link as RouterLink } from 'react-router-dom'
import { DieColorPicker } from './DieColorPicker'
import { SyncStatus } from './SyncStatus'
import { TokenAvatar } from './TokenAvatar'
import { charSlug } from '../charId'
import type { BuildInfo } from '../../../pathbuilder/types'
import { sizeLabel, type SizeEffectDef } from '../sizeEffects'
import { chrome, gold, green, parchment } from '../../../theme'
import { Landscape } from '../../../components/Landscape'
import { VIEW_OK, useSheetReadOnly } from '../sheetAccess'
import { tr } from '../../../i18n'

interface Props {
    publication: ReactNode
    build: BuildInfo
    onReset: () => void
    /** Enlarge/Shrink ligado: o chip de tamanho mostra o tamanho de agora. */
    sizeEffect?: SizeEffectDef | null
    /** Painel estreito (mapa): leiaute de celular, qualquer que seja a janela. */
    compact?: boolean
    /** Modo editar no Criador: o build da ficha, ou importar a ficha publicada para ele. Só para quem edita. */
    builder?: { href: string; label: string; levelUp?: string } | null
}

export const CharacterHeader = ({ publication, build, onReset, sizeEffect, compact = false, builder }: Props) => {
    const [open, setOpen] = useState(false)
    const readOnly = useSheetReadOnly()
    const sanctification = build.covil?.sanctification
    const details = [build.background, build.deity !== 'Not set' && build.deity,
        sanctification && (sanctification === 'holy' ? tr('Sagrado (holy)', 'Holy') : tr('Profano (unholy)', 'Unholy')), build.alignment,
        sizeEffect ? sizeLabel(sizeEffect.size) + ' (' + sizeEffect.spell + ')' : build.sizeName]
    return (
        <Card sx={{ mb: 1.5, borderRadius: 2.5 }}>
            <Box sx={{ position: 'relative', isolation: 'isolate', overflow: 'hidden', bgcolor: chrome.hero,
                color: chrome.text, p: compact ? 1.75 : { xs: 2, sm: 2.75 }, display: 'flex', gap: 2, alignItems: 'center', flexWrap: 'wrap' }}>
                {!compact && <Box aria-hidden sx={{ position: 'absolute', inset: 0, zIndex: -1, opacity: { xs: .24, sm: .6 } }}>
                    <Landscape compact />
                    <Box sx={{ position: 'absolute', inset: 0, background: 'linear-gradient(90deg, ' + green.deepest + ' 25%, transparent)' }} />
                </Box>}
                <Box sx={{ flexShrink: 0 }}><TokenAvatar slug={charSlug(build)} name={build.name} /></Box>
                <Box sx={{ flex: '1 1 140px', minWidth: 0, overflowWrap: 'anywhere' }}>
                    <Typography sx={{ fontWeight: 700, fontSize: '.75rem', textTransform: 'uppercase', letterSpacing: '.1em', color: gold.bright }}>
                        {tr(`Nível ${build.level}`, `Level ${build.level}`)} · {build.class}{build.dualClass && ' / ' + build.dualClass}
                        {readOnly && tr(' · Só leitura', ' · Read only')}
                    </Typography>
                    <Typography variant={compact ? 'h3' : 'h2'} component="h1" sx={{ my: .4 }}>{build.name}</Typography>
                    <Typography variant="body2">{[build.ancestry, build.heritage, ...details].filter(Boolean).join(' · ')}</Typography>
                </Box>
                {!readOnly && <DieColorPicker build={build} />}
            </Box>
            <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1, p: 1.25, bgcolor: parchment.paper }}>
                <Button variant="contained" size="small" startIcon={<SwapIcon />} onClick={onReset} {...VIEW_OK}>
                    {tr('Trocar ficha', 'Switch sheet')}</Button>
                <Button size="small" aria-expanded={open} {...VIEW_OK} onClick={() => setOpen(value => !value)}
                    sx={{ display: compact ? 'inline-flex' : { xs: 'inline-flex', sm: 'none' }, ml: 'auto' }}>
                    {open ? tr('Fechar', 'Close') : tr('Detalhes', 'Details')}</Button>
                <Box sx={{ display: open ? 'flex' : compact ? 'none' : { xs: 'none', sm: 'flex' }, gap: 1, flex: '1 1 auto',
                    minWidth: 0, alignItems: 'center', flexWrap: 'wrap' }}>
                    {builder && <Button size="small" startIcon={<EditIcon />} component={RouterLink} to={builder.href}>
                        {builder.label}</Button>}
                    {builder?.levelUp && <Button variant="outlined" size="small" component={RouterLink} to={builder.levelUp}>
                        {tr('Subir de nível', 'Level up')}</Button>}
                    <Box sx={{ ml: 'auto', maxWidth: '100%' }}><SyncStatus build={build} /></Box>
                </Box>
            </Box>
            {publication && <Box sx={{ px: 1.75, pb: 1.25, display: open ? 'block' : compact ? 'none' : { xs: 'none', sm: 'block' } }}>{publication}</Box>}
        </Card>
    )
}
