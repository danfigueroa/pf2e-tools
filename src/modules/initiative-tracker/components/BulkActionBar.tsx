import { Box, Button, Stack, Typography } from '@mui/material'
import {
    Bolt as ConditionIcon,
    Close as ClearIcon,
    Favorite as HealIcon,
    LocalFireDepartment as DamageIcon,
} from '@mui/icons-material'
import { gold, HP_COLOR, ink, parchment, HP_HOVER } from '../../../theme'
import { tr } from '../../../i18n'

interface Props {
    count: number
    onDamage: () => void
    onHeal: () => void
    onCondition: () => void
    onClear: () => void
}

/**
 * Barra de ações em lote. Fica presa no rodapé (`sticky`) porque na mesa a
 * ficha é usada no celular, com o polegar: subir até o topo para aplicar um
 * fireball em quatro alvos seria o gesto mais repetido da ferramenta.
 */
export const BulkActionBar = ({ count, onDamage, onHeal, onCondition, onClear }: Props) => (
    <Box
        sx={{
            position: 'sticky',
            // Acima da barra de abas do celular (`--tabbar-h`, do MainLayout).
            bottom: 'var(--tabbar-h, 0px)',
            zIndex: 5,
            mt: 2,
            borderRadius: '16px 16px 0 0',
            px: { xs: 1.5, sm: 3 },
            py: 1.25,
            backgroundColor: parchment.paper,
            borderTop: `2px solid ${gold.main}`,
            boxShadow: '0 -4px 12px rgba(35, 32, 26, 0.12)',
        }}
    >
        <Stack direction="row" alignItems="center" sx={{ flexWrap: 'wrap', gap: 1 }}>
            <Typography variant="body2" sx={{ fontWeight: 700, color: ink.primary, bgcolor: gold.main + '25', px: 1.5, py: .75, borderRadius: 5 }}>
                {count} {count === 1 ? tr('alvo', 'target') : tr('alvos', 'targets')}
            </Typography>

            <Button
                variant="contained"
                size="small"
                onClick={onDamage}
                startIcon={<DamageIcon />}
                sx={{ backgroundColor: HP_COLOR, '&:hover': { backgroundColor: HP_HOVER } }}
            >
                {tr('Dano', 'Damage')}</Button>
            <Button variant="outlined" size="small" onClick={onHeal} startIcon={<HealIcon />}>
                {tr('Cura', 'Healing')}</Button>
            <Button variant="outlined" size="small" onClick={onCondition} startIcon={<ConditionIcon />}>
                {tr('Condição', 'Condition')}</Button>

            <Box sx={{ flex: 1 }} />

            <Button size="small" onClick={onClear} startIcon={<ClearIcon />} sx={{ color: ink.secondary }}>
                {tr('Limpar', 'Clear')}</Button>
        </Stack>
    </Box>
)
