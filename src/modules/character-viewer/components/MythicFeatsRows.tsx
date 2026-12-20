import { useState } from 'react'
import { Alert, Button, Chip, DialogActions, DialogContent, DialogContentText, DialogTitle, Snackbar, Stack, TextField, Typography } from '@mui/material'
import type { BuildInfo } from '../../../pathbuilder/types'
import { CONDITIONS_BY_ID } from '../conditions'
import { costLabel } from '../activities'
import { mythicFeatsOf, type MythicFeatDef } from '../mythicFeats'
import { EmbedDialog } from './EmbedDialog'
import { FeatureRow } from './FeatureRow'
import type { ConditionsApi } from './useConditions'
import type { MagusApi } from './useMagus'
import type { MythicPointsApi } from './useMythicPoints'
import { useActivity } from './useActivity'
import { locale, tr } from '../../../i18n'
import { mesaKey } from '../../../services/mesa'
import { charSlug } from '../charId'
import { loreCheck } from '../checks'
import { MYTHIC_PROFICIENCY_BONUS } from '../helpers'
import type { RollRequest } from './RollDialog'

interface Props {
    build: BuildInfo
    magus: MagusApi
    mythicPoints: MythicPointsApi
    conditions: ConditionsApi
    onRoll?: (req: RollRequest) => void
}

/** O Saber do We've Met Before (War of Immortals pg. 81): a criatura e até quando vale (24 h). Do aparelho, por mesa. */
interface MetLore { creature: string; until: number }
const metKey = (b: BuildInfo) => mesaKey(`pf2e:met-before:${charSlug(b)}`)
function loadMet(b: BuildInfo): MetLore | null {
    try {
        const v = JSON.parse(localStorage.getItem(metKey(b)) ?? 'null') as MetLore | null
        return v && typeof v.creature === 'string' && typeof v.until === 'number' && v.until > Date.now() ? v : null
    } catch { return null }
}

/**
 * As linhas dos talentos míticos que gastam Ponto Mítico no turno (`mythicFeats.ts`). Cada uma
 * paga o tempo (ação, reação ou livre) e o ponto pelo mesmo `useActivity` dos botões "Usar" das
 * abas — só que aqui há um efeito na ficha (Acelerado do Godspeed) ou uma escolha (Become Destiny).
 */
export const MythicFeatsRows = ({ build, magus, mythicPoints, conditions, onRoll }: Props) => {
    const feats = mythicFeatsOf(build)
    const { activate } = useActivity(build, conditions.mods, mythicPoints)
    const [note, setNote] = useState<{ text: string; warn: boolean } | null>(null)
    const [destiny, setDestiny] = useState(false)
    // Arc of Destruction: depois de pagar, 'ask' pergunta se o Golpe inimigo errou; 'strike' escolhe a arma do contra-ataque.
    const [arc, setArc] = useState<'ask' | 'strike' | null>(null)
    const [metOpen, setMetOpen] = useState(false)
    const [metName, setMetName] = useState('')
    const [met, setMet] = useState<MetLore | null>(() => loadMet(build))
    if (feats.length === 0) return null

    /** O teste do Saber da criatura com proficiência mítica (nível + 10, INT), já paga: repete sem novo ponto. */
    const rollMet = (m: MetLore) => {
        const base = loreCheck(build, [m.creature, 0], conditions.mods)
        const prof = (build.level ?? 1) + MYTHIC_PROFICIENCY_BONUS
        onRoll?.({ kind: 'check', note: tr(`We've Met Before: proficiência mítica até ${new Date(m.until).toLocaleString(locale)}.`, `We've Met Before: mythic proficiency until ${new Date(m.until).toLocaleString(locale)}.`),
            check: { ...base, rank: 2, total: base.total + prof, base: base.base + prof, mythicDelta: 0,
                parts: [...base.parts.filter((p) => p.kind !== 'prof'), { label: tr("Proficiência mítica (We've Met Before)", "Mythic proficiency (We've Met Before)"), value: prof, kind: 'mythic' }] } })
    }
    const endMet = () => { localStorage.removeItem(metKey(build)); setMet(null) }

    const canSpend = mythicPoints.available > 0

    /** Paga e avisa o que foi gasto; devolve se pagou (para os efeitos só valerem com o custo pago). */
    const pay = (feat: MythicFeatDef, extra?: string) => {
        const r = activate(feat.name, feat.info)
        const spent = r.spent.length ? tr(`gastou ${r.spent.join(' e ')}`, `spent ${r.spent.join(' and ')}`) : tr('nada a gastar', 'nothing to spend')
        setNote({
            text: `${feat.name}: ${spent}${r.warnings.length ? tr(` — atenção: ${r.warnings.join('; ')}`, ` — warning: ${r.warnings.join('; ')}`) : ''}.${extra ? ` ${extra}` : ''}`,
            warn: r.warnings.length > 0,
        })
    }

    // Só o que o jogador marcou pode ser tirado: condição imposta por aflição ou pelo Enlarge some quando a origem some.
    const removable = Object.keys(conditions.state).filter((id) => CONDITIONS_BY_ID[id])

    return (
        <>
            {feats.map((feat) => (
                <FeatureRow key={feat.id} title={feat.name}>
                    {feat.id === 'godspeed' && magus.stored.godspeed ? (
                        <>
                            <Chip label={tr("Ativo · +3 m · Acelerado", 'Active · +10 ft · Quickened')} size="small" color="primary" sx={{ height: 24, fontSize: '0.75rem', fontWeight: 600 }} />
                            <Typography variant="body2" color="text.secondary" sx={{ flex: 1, minWidth: 140 }}>
                                {tr('Dura 1 minuto; encerre quando acabar.', 'Lasts 1 minute; end it when it\'s over.')}</Typography>
                            <Button size="small" variant="outlined" onClick={() => magus.setGodspeed(false)}>{tr('Encerrar', 'End')}</Button>
                        </>
                    ) : (
                        <>
                            <Typography variant="body2" color="text.secondary" sx={{ flex: 1, minWidth: 160 }}>
                                {feat.summary}
                            </Typography>
                            <Button
                                size="small"
                                variant="outlined"
                                disabled={!canSpend}
                                title={feat.info.trigger ? tr(`Gatilho: ${feat.info.trigger}`, `Trigger: ${feat.info.trigger}`) : undefined}
                                onClick={() => {
                                    if (feat.id === 'become-destiny') { setDestiny(true); return }
                                    if (feat.id === 'weve-met-before') { setMetName(''); setMetOpen(true); return }
                                    if (feat.id === 'arc-of-destruction') {
                                        pay(feat, tr('+4 de status na CA contra esse Golpe.', '+4 status bonus to AC against that Strike.'))
                                        setArc('ask')
                                        return
                                    }
                                    pay(feat, feat.id === 'godspeed' ? tr('Acelerado ligado e +3 m nos Deslocamentos.', 'Quickened on and +10 feet to Speeds.') : undefined)
                                    if (feat.id === 'godspeed') magus.setGodspeed(true)
                                }}
                            >
                                {canSpend ? tr(`Usar · ${costLabel(feat.info)}`, `Use · ${costLabel(feat.info)}`) : tr('Sem pontos', 'No points')}
                            </Button>
                        </>
                    )}
                </FeatureRow>
            ))}
            {met && feats.some((f) => f.id === 'weve-met-before') && (
                <FeatureRow title={tr(`Saber: ${met.creature}`, `${met.creature} Lore`)}>
                    <Typography variant="body2" color="text.secondary" sx={{ flex: 1, minWidth: 160 }}>
                        {tr(`Mítico até ${new Date(met.until).toLocaleString(locale)} (We've Met Before).`, `Mythic until ${new Date(met.until).toLocaleString(locale)} (We've Met Before).`)}</Typography>
                    {onRoll && <Button size="small" variant="outlined" onClick={() => rollMet(met)}>{tr('Rolar', 'Roll')}</Button>}
                    <Button size="small" onClick={endMet}>{tr('Encerrar', 'End')}</Button>
                </FeatureRow>
            )}

            <EmbedDialog open={destiny} onClose={() => setDestiny(false)}>
                <DialogTitle>Become Destiny</DialogTitle>
                <DialogContent>
                    <DialogContentText sx={{ mb: 1.5 }}>
                        {tr('Gasta 1 Ponto Mítico (ação livre). Escolha a condição que ', 'Spends 1 Mythic Point (free action). Choose the condition that ')}{build.name} {tr('remove — ou use o botão sem escolher se o efeito é de magia, armadilha ou perigo, que o app não acompanha.', 'removes — or use the button without choosing if the effect is from a spell, trap or hazard, which the app doesn\'t track.')}</DialogContentText>
                    {removable.length > 0 ? (
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                            {removable.map((id) => (
                                <Chip
                                    key={id}
                                    label={`${CONDITIONS_BY_ID[id].name}${conditions.state[id] > 1 ? ` ${conditions.state[id]}` : ''}`}
                                    onClick={() => {
                                        const feat = feats.find((f) => f.id === 'become-destiny')!
                                        pay(feat, tr(`${CONDITIONS_BY_ID[id].name} removida.`, `${CONDITIONS_BY_ID[id].name} removed.`))
                                        conditions.setCondition(id, 0)
                                        setDestiny(false)
                                    }}
                                    sx={{ minHeight: 32 }}
                                />
                            ))}
                        </div>
                    ) : (
                        <Typography variant="body2" color="text.secondary">{tr('Nenhuma condição marcada na ficha.', 'No condition marked on the sheet.')}</Typography>
                    )}
                </DialogContent>
                <DialogActions>
                    <Button color="inherit" onClick={() => setDestiny(false)}>{tr('Cancelar', 'Cancel')}</Button>
                    <Button
                        variant="contained"
                        onClick={() => {
                            pay(feats.find((f) => f.id === 'become-destiny')!, tr('Efeito de magia, armadilha ou perigo: aplique à mão.', 'Effect from a spell, trap or hazard: apply it by hand.'))
                            setDestiny(false)
                        }}
                    >
                        {tr('Gastar sem remover condição', 'Spend without removing a condition')}</Button>
                </DialogActions>
            </EmbedDialog>

            <EmbedDialog open={arc !== null} onClose={() => setArc(null)}>
                <DialogTitle>Arc of Destruction</DialogTitle>
                <DialogContent>
                    {arc === 'ask' ? (
                        <DialogContentText>{tr('O Golpe à distância do inimigo, contra a sua CA com +4, errou?', 'Did the enemy\'s ranged Strike, against your AC with +4, miss?')}</DialogContentText>
                    ) : (
                        <Stack spacing={1}>
                            <DialogContentText>{tr('Você pega a arma ou a munição e devolve o ataque com proficiência mítica, sem outro ponto nem ação. Com munição, use a arma que a dispara (as runas dela valem). Arma de arremesso do inimigo leva as runas dela: role à mão com o ajuste.',
                                'You snatch the weapon or ammunition and send the attack back with mythic proficiency, with no other point or action. With ammunition, use the weapon that fires it (its runes apply). An enemy\'s thrown weapon carries its own runes: roll it with the adjustment.')}</DialogContentText>
                            {(build.weapons ?? []).map((w, i) => (
                                <Button key={`${w.name}-${i}`} variant="outlined" onClick={() => { setArc(null); onRoll?.({ kind: 'weapon', weapon: w, preset: { feat: 'Arc of Destruction', mythicPaid: true } }) }}>{w.display || w.name}</Button>
                            ))}
                        </Stack>
                    )}
                </DialogContent>
                <DialogActions>
                    {arc === 'ask' ? (
                        <>
                            <Button color="inherit" onClick={() => setArc(null)}>{tr('Acertou', 'It hit')}</Button>
                            <Button variant="contained" disabled={!onRoll} onClick={() => setArc('strike')}>{tr('Errou: devolver', 'It missed: send it back')}</Button>
                        </>
                    ) : <Button color="inherit" onClick={() => setArc(null)}>{tr('Fechar', 'Close')}</Button>}
                </DialogActions>
            </EmbedDialog>

            <EmbedDialog open={metOpen} onClose={() => setMetOpen(false)}>
                <DialogTitle>We've Met Before</DialogTitle>
                <DialogContent>
                    <DialogContentText sx={{ mb: 1.5 }}>
                        {tr('Exige 1 minuto de conversa com a criatura. Gasta 1 ação e 1 Ponto Mítico: por 24 horas você tem um Saber dela com proficiência mítica (Recall Knowledge, Decipher Writing, Earn Income, Subsist e o que o GM aceitar).',
                            'Requires 1 minute of conversation with the creature. Spends 1 action and 1 Mythic Point: for 24 hours you have a Lore about it with mythic proficiency (Recall Knowledge, Decipher Writing, Earn Income, Subsist and what the GM allows).')}</DialogContentText>
                    <TextField autoFocus fullWidth size="small" label={tr('Criatura', 'Creature')} value={metName} onChange={(e) => setMetName(e.target.value)} slotProps={{ htmlInput: { maxLength: 60 } }} />
                </DialogContent>
                <DialogActions>
                    <Button color="inherit" onClick={() => setMetOpen(false)}>{tr('Cancelar', 'Cancel')}</Button>
                    <Button variant="contained" disabled={!metName.trim()} onClick={() => {
                        const m = { creature: metName.trim(), until: Date.now() + 24 * 3600 * 1000 }
                        pay(feats.find((f) => f.id === 'weve-met-before')!, tr(`Saber de ${m.creature} por 24 h.`, `${m.creature} Lore for 24 h.`))
                        localStorage.setItem(metKey(build), JSON.stringify(m))
                        setMet(m)
                        setMetOpen(false)
                    }}>{tr('Gastar e ganhar o Saber', 'Spend and gain the Lore')}</Button>
                </DialogActions>
            </EmbedDialog>

            <Snackbar
                open={!!note}
                autoHideDuration={8000}
                onClose={(_, reason) => { if (reason !== 'clickaway') setNote(null) }}
                anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
            >
                {note ? <Alert severity={note.warn ? 'warning' : 'success'} onClose={() => setNote(null)}>{note.text}</Alert> : undefined}
            </Snackbar>
        </>
    )
}
