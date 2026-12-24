import type { ReactNode } from 'react'
import { Box, Card, type SxProps, type Theme } from '@mui/material'
import { displayFont, gold, greenInk, ink } from '../../../theme'
import { SheetEmblem, type EmblemMark } from './SheetEmblem'
import { emblemMotion } from './sheetStyles'

/**
 * O cartão das faixas de recurso (ações, condições, míticos, classe): emblema, título em Cinzel com o filete de ouro e,
 * à direita, os botões. É a mesma linguagem das Salvaguardas e da CA na Visão geral.
 */
export const ResourceCard = ({ mark, enamel, title, note, status, aside, accent, children }: {
    mark: EmblemMark
    /** Esmalte do emblema (`EMBLEM_ENAMEL`), igual nos dois temas. */
    enamel?: string
    title: ReactNode
    /** Linha curta sob o título. */
    note?: ReactNode
    /** Selo ou pips ao lado do título. */
    status?: ReactNode
    /** Botões do cabeçalho. */
    aside?: ReactNode
    /** Cor da borda enquanto o recurso está ligado. */
    accent?: string
    children?: ReactNode
}) => (
    <Card sx={{ mb: 1.5, borderRadius: 3, p: { xs: 1.25, sm: 1.75 }, ...emblemMotion,
        // Anel por dentro: ligar o recurso não muda a altura do cartão.
        ...(accent && { borderColor: accent, boxShadow: `inset 0 0 0 1px ${accent}` }) }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
            <SheetEmblem mark={mark} color={enamel} size={50} />
            <Box sx={{ flex: 1, minWidth: 0, display: 'flex', flexWrap: 'wrap', alignItems: 'center', columnGap: 1.5, rowGap: 1 }}>
                <Box sx={{ flex: '1 1 150px', minWidth: 0 }}>
                    <ResourceTitle>{title}</ResourceTitle>
                    {note && <Box sx={{ fontSize: '.8125rem', color: ink.secondary, lineHeight: 1.35, mt: .25 }}>{note}</Box>}
                </Box>
                {status}
                {aside && <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>{aside}</Box>}
            </Box>
        </Box>
        {children && <Box sx={{ mt: 1.25 }}>{children}</Box>}
    </Card>
)

export const ResourceTitle = ({ children, sx }: { children: ReactNode; sx?: SxProps<Theme> }) => (
    <Box component="h3" sx={[{ m: 0, display: 'flex', alignItems: 'center', gap: 1.5, fontFamily: displayFont, fontWeight: 700,
        fontSize: '1.0625rem', lineHeight: 1.25, letterSpacing: '.03em', color: greenInk.main,
        '&:after': { content: '""', height: '1px', flex: 1, minWidth: 0, background: `linear-gradient(90deg, ${gold.main}88, transparent)` },
    }, ...(Array.isArray(sx) ? sx : [sx])]}>{children}</Box>
)

/** Fileira de habilidades: a última linha se estica, para não sobrar buraco ao lado de um cartão sozinho. */
export const FeatureGrid = ({ children }: { children: ReactNode }) => (
    <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.25, '& > *': { flex: '1 1 min(100%, 290px)', minWidth: 0 } }}>{children}</Box>
)
