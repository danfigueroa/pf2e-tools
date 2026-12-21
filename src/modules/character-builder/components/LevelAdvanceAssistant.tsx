import { useMemo, useState } from 'react';
import { Box, Button, Checkbox, Dialog, FormControlLabel, IconButton, MenuItem, TextField, ToggleButton, ToggleButtonGroup, useMediaQuery, useTheme } from '@mui/material';
import { Close as CloseIcon, InfoOutlined as InfoIcon, WarningAmberRounded as WarnIcon } from '@mui/icons-material';
import { chrome, displayFont, gold, ink, parchment, rule } from '../../../theme';
import { tr } from '../../../i18n';
import { compileBuild } from '../engine/compile';
import { advanceState, changePolicy, choicesAbove, MAX_LEVEL, reduceState, xpPlan, type Progression } from '../engine/levelup';
import type { CompileContext } from '../engine/types';
import type { BuildState } from '../types';
import { planAdvance } from './levelPlan';
import { ContentBadge, DiffRows, Notice, Pill, SectionHead } from './ui';
import { cardSx } from './uiTokens';

/**
 * Assistente de evolução (plano 3A): sobe um ou vários níveis por XP (debita o limiar da mesa e guarda o excedente) ou
 * por marco (sem débito), percorrendo cada nível intermediário com o que muda sozinho, as decisões novas e as
 * consequências. Só confirma uma função do estado (`advanceState`), que se recusa a rodar duas vezes. Também reduz o
 * nível sem apagar escolha de nível acima. Nada vai para a mesa: é o rascunho.
 */
export function LevelAdvanceAssistant({ open, onClose, state, ctx, progression, published, onApply }: {
  open: boolean;
  onClose: () => void;
  state: BuildState;
  ctx: CompileContext;
  progression: Progression;
  /** A ficha já foi aplicada na mesa (a correção histórica pede combinar com o GM). */
  published?: boolean;
  /** Recebe a mudança do estado (aplique com `update`) e a primeira decisão nova, para o destino. */
  onApply: (change: (s: BuildState) => BuildState, firstKey?: string, level?: number) => void;
}) {
  const theme = useTheme();
  const wide = useMediaQuery(theme.breakpoints.up('sm'));
  const from = state.level;
  const [dir, setDir] = useState<'up' | 'down'>(from === MAX_LEVEL ? 'down' : 'up');
  const mode = progression.mode;
  const [addXp, setAddXp] = useState(0);
  const xpTotal = state.xp + addXp;
  const plan = xpPlan(from, xpTotal, progression.xpPerLevel);
  const defaultTo = Math.min(MAX_LEVEL, mode === 'xp' && plan.reachable > 0 ? plan.newLevel : from + 1);
  const [pickedTo, setPickedTo] = useState<number | null>(null);
  const to = Math.min(MAX_LEVEL, Math.max(from + 1, pickedTo ?? defaultTo));
  const [step, setStep] = useState(0);
  const [downTo, setDownTo] = useState(Math.max(1, from - 1));
  const [refund, setRefund] = useState(false);

  const preview = useMemo(() => (open && dir === 'up' && from < MAX_LEVEL ? planAdvance(state, ctx, to) : null), [open, dir, state, ctx, from, to]);
  const full = useMemo(() => (open && dir === 'down' ? compileBuild({ ...state, level: MAX_LEVEL }, ctx) : null), [open, dir, state, ctx]);
  const above = useMemo(() => (full ? choicesAbove(state, full, downTo) : []), [full, state, downTo]);
  // A escolha guardada pelo nome do slot e do que foi escolhido, não pela chave interna ("class-feat-2").
  const aboveLabel = (key: string) => {
    if (!full) return key;
    const slot = full.featSlots.find((s) => s.key === key)?.label ?? full.skillSlots.find((s) => s.key === key)?.label
      ?? full.classChoices.find((c) => c.key === key)?.label ?? full.featChildren.find((c) => c.key === key)?.label;
    const chosen = full.taken.find((t) => t.slot === key)?.entry.name;
    return slot && chosen ? `${slot}: ${chosen}` : chosen ?? slot ?? key;
  };

  const cost = (to - from) * progression.xpPerLevel;
  const lacksXp = mode === 'xp' && xpTotal < cost;
  const current = preview?.steps[step - 1];
  const last = preview ? step > preview.steps.length : false;
  const firstAsk = preview?.steps.flatMap((s) => s.asks)[0];
  const levelsOpts = Array.from({ length: MAX_LEVEL - from }, (_, i) => from + 1 + i);

  const confirmUp = () => {
    onApply((s) => advanceState(s, { from, to, mode, xpPerLevel: progression.xpPerLevel, addXp }).state, firstAsk?.key, firstAsk?.level);
    onClose();
  };
  const confirmDown = () => {
    if (!full) return;
    onApply((s) => s.level !== from ? s : reduceState(s, downTo, { full, refundXp: refund, xpPerLevel: progression.xpPerLevel }).state);
    onClose();
  };
  const swap = changePolicy('advance-swap', { currentLevel: to });
  const retrain = changePolicy('retrain', { currentLevel: from });
  const fix = changePolicy('correction', { currentLevel: from, published });

  return (
    <Dialog aria-labelledby="advance-title" open={open} onClose={onClose} fullScreen={!wide} fullWidth maxWidth="sm"
      slotProps={{ paper: { sx: { bgcolor: parchment.page, borderRadius: { sm: '18px' }, overflow: 'hidden', display: 'flex', flexDirection: 'column' } } }}>
      <Box sx={{ background: `radial-gradient(circle at 12% 50%, ${chrome.active}, ${chrome.hero} 64%)`, color: chrome.text, borderBottom: `2px solid ${gold.main}`, display: 'flex', alignItems: 'center', gap: 1.5, px: 2, py: 2, flex: 'none' }}>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Box sx={{ fontSize: 13, color: chrome.textSoft }}>{state.name}</Box>
          <Box id="advance-title" component="h2" sx={{ m: 0, font: `700 26px/1.1 ${displayFont}`, color: chrome.text }}>
            {tr('Evolução', 'Advancement')} · {from} <Box component="span" sx={{ color: gold.bright }}>→</Box> {dir === 'up' ? to : downTo}
          </Box>
        </Box>
        <IconButton aria-label={tr('Cancelar', 'Cancel')} onClick={onClose} sx={{ color: chrome.text }}><CloseIcon /></IconButton>
      </Box>

      <Box sx={{ flex: 1, overflowY: 'auto', p: 2, display: 'flex', flexDirection: 'column', gap: 2 }}>
        <ToggleButtonGroup exclusive size="small" value={dir} onChange={(_, v) => { if (v) { setDir(v); setStep(0); } }} fullWidth>
          <ToggleButton value="up" disabled={from >= MAX_LEVEL}>{tr('Subir de nível', 'Level up')}</ToggleButton>
          <ToggleButton value="down" disabled={from <= 1}>{tr('Reduzir nível', 'Reduce level')}</ToggleButton>
        </ToggleButtonGroup>

        {dir === 'up' && from < MAX_LEVEL && (
          <>
            <Box sx={[cardSx, { p: 1.5, display: 'flex', flexDirection: 'column', gap: 1.25 }]}>
              <b>{mode === 'xp' ? tr('Avanço por XP', 'XP advancement') : tr('Avanço por marco', 'Milestone advancement')}</b>
              {mode === 'xp' ? (
                <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 1.5, alignItems: 'center' }}>
                  <Box sx={{ fontSize: 14 }}>
                    <b>{xpTotal}</b> XP · {tr('limiar', 'threshold')} {progression.xpPerLevel}
                    <Box sx={{ fontSize: 12, color: ink.secondary }}>
                      {plan.reachable > 0
                        ? tr(`Paga ${plan.reachable} nível(is); sobra ${plan.remaining} XP.`, `Pays ${plan.reachable} level(s); ${plan.remaining} XP left over.`)
                        : tr(`Faltam ${plan.toNext} XP para o próximo nível.`, `${plan.toNext} XP to the next level.`)}
                    </Box>
                  </Box>
                  <TextField size="small" type="number" label={tr('Somar XP', 'Add XP')} value={addXp || ''} slotProps={{ htmlInput: { min: 0, step: 50, inputMode: 'numeric' } }}
                    onChange={(e) => { setAddXp(Math.max(0, Math.min(1_000_000, Math.floor(Number(e.target.value) || 0)))); setPickedTo(null); setStep(0); }} />
                </Box>
              ) : (
                <Box sx={{ fontSize: 13, color: ink.secondary }}>
                  {tr('O GM decide o avanço depois de um evento importante e o XP não é tocado (GM Core pg. 57, avanço por história).', 'The GM advances the party after a major event and XP is untouched (GM Core pg. 57, story-based leveling).')}
                </Box>
              )}
              <TextField select size="small" label={tr('Subir até o nível', 'Level up to')} value={to} onChange={(e) => { setPickedTo(Number(e.target.value)); setStep(0); }}>
                {levelsOpts.map((n) => <MenuItem key={n} value={n}>{n}</MenuItem>)}
              </TextField>
              {lacksXp && <Notice tone="warn" icon={<WarnIcon />}>{tr(`Faltam ${cost - xpTotal} XP para chegar ao nível ${to}. Some XP.`, `${cost - xpTotal} XP short of level ${to}. Add XP.`)}</Notice>}
            </Box>

            {preview && (
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.25 }}>
                <SectionHead note={last ? tr('resumo', 'summary') : tr(`passo ${step + 1} de ${preview.steps.length + 1}`, `step ${step + 1} of ${preview.steps.length + 1}`)}>
                  {last ? tr('Antes de confirmar', 'Before you confirm') : step === 0 ? tr('Do nível atual ao alvo', 'From now to the target') : tr(`Nível ${current?.level}`, `Level ${current?.level}`)}
                </SectionHead>
                {step === 0 && (
                  <Box sx={[cardSx, { px: 1.75, py: 1.5, display: 'flex', flexDirection: 'column', gap: 1.25 }]}>
                    {preview.total.length ? <DiffRows rows={preview.total} /> : <Box sx={{ fontSize: 14, color: ink.secondary }}>{tr('Nenhum número muda.', 'No number changes.')}</Box>}
                    <Box sx={{ fontSize: 13, color: ink.secondary }}>
                      {tr(`${preview.steps.length} nível(is) a percorrer, ${preview.totalAsks} decisão(ões) nova(s).`, `${preview.steps.length} level(s) to walk through, ${preview.totalAsks} new decision(s).`)}
                    </Box>
                  </Box>
                )}
                {current && (
                  <Box sx={[cardSx, { px: 1.75, py: 1.5, display: 'flex', flexDirection: 'column', gap: 1.25 }]}>
                    {current.stats.length ? <DiffRows rows={current.stats} /> : <Box sx={{ fontSize: 14, color: ink.secondary }}>{tr('Nenhum número muda neste nível.', 'No number changes at this level.')}</Box>}
                    {(current.slotGains.length > 0 || current.features.length > 0) && (
                      <Box sx={{ display: 'flex', gap: 0.75, flexWrap: 'wrap', pt: 1.25, borderTop: `1px solid ${rule}` }}>
                        {current.slotGains.map((g) => <ContentBadge key={g} kind="trait">{g}</ContentBadge>)}
                        {current.features.map((f) => <Pill key={f.name}>{f.name}</Pill>)}
                      </Box>
                    )}
                    <Box sx={{ fontSize: 14 }}>
                      <b>{tr('Decisões novas', 'New decisions')}:</b>{' '}
                      {current.asks.length ? current.asks.map((a) => (a.missing > 1 ? `${a.label} (+${a.missing})` : a.label)).join(' · ') : tr('nenhuma', 'none')}
                    </Box>
                    {current.carried.length > 0 && (
                      <Box sx={{ fontSize: 13, color: ink.secondary }}>
                        <b>{tr('Continua em aberto', 'Still open')}:</b>{' '}
                        {current.carried.map((a) => (a.missing > 1 ? `${a.label} (${a.missing})` : a.label)).join(' · ')}
                      </Box>
                    )}
                    {current.newWarnings.map((w) => <Notice key={`${w.code}${w.ref}`} tone="warn" icon={<WarnIcon />}>{w.message}</Notice>)}
                    {current.resolvedWarnings.length > 0 && (
                      <Box sx={{ fontSize: 13, color: ink.secondary }}>{tr(`${current.resolvedWarnings.length} aviso(s) resolvido(s) neste nível.`, `${current.resolvedWarnings.length} warning(s) resolved at this level.`)}</Box>
                    )}
                  </Box>
                )}
                {last && (
                  <Notice tone="info" icon={<InfoIcon />}>
                    {mode === 'xp'
                      ? tr(`Serão debitados ${cost} XP e ficam ${xpTotal - cost}. Se você recarregar ou cancelar antes de confirmar, nada é debitado.`, `${cost} XP will be debited, leaving ${xpTotal - cost}. Reloading or cancelling before you confirm debits nothing.`)
                      : tr('O XP não muda. Se você recarregar ou cancelar antes de confirmar, nada acontece.', 'XP does not change. Reloading or cancelling before you confirm does nothing.')}
                    {' '}{tr('As decisões novas ficam em aberto na trilha até você escolher.', 'The new decisions stay open on the track until you choose.')}
                  </Notice>
                )}
              </Box>
            )}

            <Notice tone="info" icon={<InfoIcon />}>
              <b>{tr('Corrigir, trocar ou retreinar?', 'Fix, swap or retrain?')}</b>
              <span>{tr('Correção histórica: ', 'Historical fix: ')}{fix.restrictions.join(' ')}</span>
              <span>{tr('Troca ao subir (espontâneo): ', 'Swap on level up (spontaneous): ')}{swap.restrictions.join(' ')}</span>
              <span>{tr('Retreino (vale do nível atual, exige o GM; ', 'Retraining (applies from the current level, needs the GM; ')}{retrain.downtime}): {retrain.restrictions.join(' ')}</span>
            </Notice>
          </>
        )}

        {dir === 'down' && (
          <Box sx={[cardSx, { p: 1.5, display: 'flex', flexDirection: 'column', gap: 1.25 }]}>
            <TextField select size="small" label={tr('Reduzir para o nível', 'Reduce to level')} value={downTo} onChange={(e) => setDownTo(Number(e.target.value))}>
              {Array.from({ length: from - 1 }, (_, i) => i + 1).map((n) => <MenuItem key={n} value={n}>{n}</MenuItem>)}
            </TextField>
            <FormControlLabel control={<Checkbox checked={refund} onChange={(e) => setRefund(e.target.checked)} />}
              label={tr(`Devolver ${(from - downTo) * progression.xpPerLevel} XP (este avanço foi pago por XP)`, `Give back ${(from - downTo) * progression.xpPerLevel} XP (this advance was paid in XP)`)} />
            {above.length > 0 ? (
              <Notice tone="warn" icon={<WarnIcon />}>
                {tr(`${above.length} escolha(s) de nível acima ficam guardadas, não são apagadas. Elas voltam quando você subir de novo.`, `${above.length} choice(s) above this level stay saved, not deleted. They return when you level up again.`)}
                <Box component="span" sx={{ fontSize: 12 }}>{above.map((a) => `${aboveLabel(a.key)} (${tr('nível', 'level')} ${a.level})`).join(' · ')}</Box>
              </Notice>
            ) : <Box sx={{ fontSize: 14, color: ink.secondary }}>{tr('Nenhuma escolha de nível acima.', 'No choice above that level.')}</Box>}
          </Box>
        )}
      </Box>

      <Box sx={{ flex: 'none', px: 2, py: 1.25, pb: { xs: 'calc(10px + env(safe-area-inset-bottom))', sm: 1.25 }, bgcolor: parchment.paper, borderTop: `1px solid ${rule}`, display: 'flex', gap: 1, flexWrap: 'wrap' }}>
        <Button variant="outlined" sx={{ flex: 1 }} onClick={onClose}>{tr('Cancelar', 'Cancel')}</Button>
        {dir === 'up' && preview && (
          <>
            <Button variant="outlined" sx={{ flex: 1 }} disabled={step === 0} onClick={() => setStep((n) => Math.max(0, n - 1))}>{tr('Voltar', 'Back')}</Button>
            {!last
              ? <Button variant="contained" sx={{ flex: 1.4 }} onClick={() => setStep((n) => n + 1)}>{step === preview.steps.length ? tr('Ver resumo', 'See summary') : tr('Próximo nível', 'Next level')}</Button>
              : <Button variant="contained" sx={{ flex: 1.4 }} disabled={lacksXp} onClick={confirmUp}>{tr(`Subir para o nível ${to}`, `Level up to ${to}`)}</Button>}
          </>
        )}
        {dir === 'down' && <Button variant="contained" sx={{ flex: 1.4 }} disabled={!full} onClick={confirmDown}>{tr(`Reduzir para o nível ${downTo}`, `Reduce to level ${downTo}`)}</Button>}
      </Box>
    </Dialog>
  );
}
