// A Iniciativa de quem joga: rodada, de quem é a vez e a ordem. Só leitura; quem conduz é o mestre.

import { Box, Button, Container, LinearProgress, Stack, Typography, useTheme } from '@mui/material'
import { Link } from 'react-router-dom'
import { hpBarColor } from '../../character-viewer/components/useHpTracker'
import { useParty } from '../../../pages/home/party'
import { useCombatStatus, type CombatEntry } from '../../../services/combatStatus'
import { displayFont, gold, greenInk, ink, rule } from '../../../theme'
import { tr } from '../../../i18n'
import { EncounterSkin } from './EncounterArt'

export const PlayerInitiative = () => {
    const theme = useTheme()
    const combat = useCombatStatus()
    const { members } = useParty()
    const row = (c: CombatEntry) => {
        const hp = c.slug ? members.find((m) => m.slug === c.slug)?.hp ?? null : c.hp
        const active = c.id === combat?.activeId
        return (
            <Box component="li" key={c.id} aria-current={active || undefined} sx={{
                display: 'grid', gridTemplateColumns: '40px minmax(0, 1fr)', gap: 1.5, alignItems: 'center', p: 1.5, borderRadius: 3,
                border: `1px solid ${active ? gold.main : rule}`, borderLeftWidth: active ? 5 : 1, bgcolor: active ? gold.main + '22' : 'transparent',
                opacity: c.defeated ? 0.55 : 1,
            }}>
                <Typography sx={{ fontWeight: 700, fontSize: 19, textAlign: 'center', color: greenInk.main }}>{c.initiative}</Typography>
                <Box sx={{ minWidth: 0 }}>
                    <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'baseline', gap: 1 }}>
                        <Typography sx={{ flex: '1 1 120px', minWidth: 0, overflowWrap: 'anywhere', fontWeight: 700, textDecoration: c.defeated ? 'line-through' : 'none' }}>{c.name}</Typography>
                        {active && <Typography variant="caption" sx={{ fontWeight: 700 }}>{tr('Turno atual', 'Acting now')}</Typography>}
                        {c.kind === 'pc' && hp && <Typography variant="body2" sx={{ color: ink.secondary, fontVariantNumeric: 'tabular-nums' }}>{hp.current}/{hp.max} {tr('PV', 'HP')}</Typography>}
                    </Box>
                    {hp && <LinearProgress variant="determinate" value={Math.min(100, 100 * hp.current / hp.max)} aria-label={tr(`Estado de ${c.name}`, `${c.name}'s health`)}
                        sx={{ mt: 0.75, height: 7, borderRadius: 3, '& .MuiLinearProgress-bar': { bgcolor: hpBarColor(hp.current, hp.max, theme.palette) } }} />}
                </Box>
            </Box>
        )
    }
    return (
        <EncounterSkin>
            <Container maxWidth="sm" disableGutters sx={{ pb: 2 }}>
                <Typography variant="h3" component="h1" sx={{ fontFamily: displayFont, fontWeight: 700, mb: 1 }}>{tr('Iniciativa', 'Initiative')}</Typography>
                {!combat ? <Typography sx={{ color: ink.secondary }}>
                    {combat === undefined ? tr('Carregando…', 'Loading…') : tr('Nenhum combate no momento. Quando o mestre montar um, a ordem aparece aqui.', 'No combat right now. When the GM sets one up, the order appears here.')}
                </Typography> : <>
                    <Typography sx={{ mb: 1.5, fontWeight: 600 }} aria-live="polite">
                        {combat.round > 0 ? tr(`Rodada ${combat.round}`, `Round ${combat.round}`) : tr('O combate ainda não começou', 'Combat hasn\'t started yet')}
                    </Typography>
                    <Stack component="ol" spacing={1} sx={{ p: 0, m: 0, listStyle: 'none' }}>{combat.order.map(row)}</Stack>
                    <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mt: 2 }}>
                        <Button component={Link} to="/ficha-virtual" variant="contained">{tr('Abrir a ficha', 'Open the sheet')}</Button>
                        {combat.mapId && <Button component={Link} to={`/mapa/${combat.mapId}`} variant="outlined">{tr('Abrir mapa', 'Open map')}</Button>}
                    </Box>
                </>}
            </Container>
        </EncounterSkin>
    )
}
