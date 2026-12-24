import { StrikeEffect } from './StrikeEffect'
import { Alert, Box, Typography } from '@mui/material'
import type { FortuneApi } from './useFortune'
import { tr } from '../../../i18n'

/** Os chips de fortuna do diálogo (o estado e o pagamento ficam no `useFortune`). */
interface Props {
    fortune: FortuneApi
    /** Outro efeito de fortuna já vale nesta rolagem (o estratagema de ataque): os chips ficam desligados. */
    blocked?: string | null
}

export function FortuneChips({ fortune, blocked }: Props) {
    if (fortune.sources.length === 0) return null
    return (
        <Box>
            <Typography variant="caption" color="text.secondary">{tr('Fortuna · role 2d20 e fique com o maior', 'Fortune · roll 2d20 and keep the higher')}</Typography>
            <Box sx={{ display: 'flex', gap: 0.75, flexWrap: 'wrap', mt: 0.5 }}>
                {fortune.sources.map((s) => {
                    const used = s.id === 'wish-for-luck' && fortune.wishUsed
                    const on = fortune.picked === s.id && !blocked
                    const cost = s.id === 'sure-strike' && fortune.sureCast ? tr('já conjurada', 'already cast') : used ? tr('usado hoje ↺', 'used today ↺') : s.cost
                    const title = `${s.label} · ${cost}`
                    // Devolver o uso é uma ação imediata. Só o próximo toque liga a fortuna.
                    if (used) return <StrikeEffect key={s.id} kind="discard" title={title} disabled={!!blocked}
                        onAction={() => fortune.restoreWish()}
                        tooltip={tr('Devolver o uso de hoje (marcado por engano, ou já é outro dia)', 'Give today\'s use back (marked by mistake, or it\'s already another day)')} />
                    return <StrikeEffect key={s.id} kind="fortune" title={title} disabled={!!blocked}
                        active={on} onToggle={() => fortune.setPicked(on ? null : s.id)} />
                })}
            </Box>
            {blocked ? (
                <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5 }}>{blocked}</Typography>
            ) : fortune.active && (
                <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5 }}>
                    {fortune.active.id === 'guide' ? tr('Vale para o próximo ataque ou teste de perícia dentro de uma rodada. Se o prazo passou, desligue. Não soma com outro efeito de fortuna.', 'Applies to the next attack roll or skill check within one round. If that time has passed, turn it off. Doesn\'t stack with another fortune effect.')
                    : fortune.active.id === 'sure-strike'
                        ? (fortune.sureCast
                            ? tr('Rolar não cobra a magia de novo. ', 'Rolling doesn\'t charge the spell again. ')
                            : tr('Rolar conjura a magia (1 ação + o slot). ', 'Rolling casts the spell (1 action + the slot). '))
                            + tr('As penalidades de circunstância das condições já saíram do ataque (as do ajuste, tire à mão). Sem teste simples contra alvo oculto ou escondido.', 'Circumstance penalties from conditions are already out of the attack (take out any in the adjustment by hand). No flat check against a concealed or hidden target.')
                        : tr('Gasta o uso do dia ao rolar. Não soma com outro efeito de fortuna.', 'Spends the daily use when rolling. Doesn\'t stack with another fortune effect.')}
                </Typography>
            )}
            {!blocked && fortune.warnings.map((w) => (
                <Alert key={w} severity="warning" sx={{ py: 0, mt: 0.5 }}>{w[0].toUpperCase() + w.slice(1)}.</Alert>
            ))}
        </Box>
    )
}
