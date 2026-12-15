import { keyframes } from '@emotion/react';
import { Box } from '@mui/material';
import { Check, ChevronRight, Done as DoneIcon } from '@mui/icons-material';
import { chrome, displayFont, gold, green, ink, parchment, rule, status } from '../../../../theme';
import { pop } from '../../../../motion/motion';

const cardIn = keyframes`
  0% { opacity: 0; transform: translateY(6px); }
  100% { opacity: 1; transform: none; }
`;
import { useAnimatedNumber } from '../../../../motion/useAnimatedNumber';
import { tr } from '../../../../i18n';
import { Glint, Portrait, Tap } from '../parts';

// O editor do Criador: o cabeçalho verde com a faixa de atributos, as pílulas das seções e os cartões
// de escolha (rótulo em versalete, o escolhido embaixo; pendente é tracejado em ouro).
// Origem → Classe → um talento pendente → escolhido → "Aplicar na mesa".
const SECTIONS = [tr('Origem', 'Origin'), tr('Classe', 'Class'), tr('Atributos', 'Attributes'), tr('Talentos', 'Feats')];
const SECTION_AT = [0, 1, 3, 3, 3] as const;
const ATTRS = [tr('FOR', 'STR'), tr('DES', 'DEX'), 'CON', 'INT', tr('SAB', 'WIS'), tr('CAR', 'CHA')]; // i18n-ok
const BASE = [0, 1, 0, 1, 1, 0];
const BUILT = [0, 1, 1, 1, 4, 1];

const Stat = ({ label, value, sign = true, hot = false }: { label: string; value: number; sign?: boolean; hot?: boolean }) => {
  const shown = useAnimatedNumber(value);
  return (
    <Box sx={{ py: 0.4, textAlign: 'center', minWidth: 0, bgcolor: hot ? chrome.active : 'transparent', borderBottom: `2px solid ${hot ? gold.bright : 'transparent'}`, transition: 'background-color 300ms, border-color 300ms' }}>
      <Box sx={{ fontFamily: displayFont, fontSize: '0.55rem', letterSpacing: '0.08em', color: hot ? gold.bright : chrome.label }}>{label}</Box>
      <Box sx={{ fontSize: '0.82rem', fontWeight: 700, color: hot ? gold.bright : chrome.text, fontVariantNumeric: 'tabular-nums' }}>
        {sign ? (shown >= 0 ? `+${shown}` : `−${-shown}`) : shown || '—'}
      </Box>
    </Box>
  );
};

const Choice = ({ label, value, pending = false }: { label: string; value: string; pending?: boolean }) => (
  <Box sx={{
    position: 'relative', display: 'flex', alignItems: 'center', gap: 0.5, px: 1, py: 0.6, minWidth: 0, borderRadius: '6px',
    border: pending ? `1px dashed ${gold.main}` : `1px solid ${rule}`, bgcolor: pending ? `${gold.main}14` : parchment.paper,
    animation: `${cardIn} 300ms ease-out`,
  }}>
    <Box sx={{ flex: 1, minWidth: 0 }}>
      <Box sx={{ fontSize: '0.55rem', fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: ink.secondary, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{label}</Box>
      <Box sx={{ fontSize: '0.78rem', fontWeight: 600, color: pending ? gold.deep : ink.primary, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{value}</Box>
    </Box>
    {pending && <Tap id="feat" left="85%" />}
    {pending
      ? <Box sx={{ width: 16, height: 16, borderRadius: '50%', display: 'grid', placeItems: 'center', fontSize: '0.6rem', fontWeight: 700, bgcolor: gold.bright, color: green.deepest }}>1</Box>
      : <ChevronRight sx={{ fontSize: 16, color: ink.secondary }} />}
  </Box>
);

export function BuilderScene({ step }: { step: number }) {
  const classed = step >= 1;
  const applied = step === 4;
  const attrs = classed ? BUILT : BASE;
  const section = SECTION_AT[step];

  const cards = step === 0
    ? [[tr('Ancestralidade', 'Ancestry'), tr('Humana', 'Human')], [tr('Background', 'Background'), tr('Acólita', 'Acolyte')]]
    : step === 1
      ? [[tr('Classe', 'Class'), tr('Clériga', 'Cleric')], [tr('Doutrina', 'Doctrine'), 'Cloistered Cleric']]
      : [[tr('Talento de ancestralidade', 'Ancestry feat'), 'Natural Ambition'], [tr('Talento de classe', 'Class feat'), step === 2 ? tr('Escolher', 'Choose') : 'Domain Initiate']];

  return (
    <Box sx={{ p: { xs: 1.25, sm: 1.5 }, color: ink.primary }}>
      <Box sx={{ borderRadius: '6px', overflow: 'hidden', bgcolor: green.deepest, color: chrome.text, borderBottom: `2px solid ${gold.main}` }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25, px: 1.25, py: 0.9 }}>
          <Portrait text="SE" color={green.light} size={38} ring={gold.bright} />
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Box sx={{ fontFamily: displayFont, fontWeight: 700, fontSize: '1rem', lineHeight: 1.15, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>Seraphine</Box>
            <Box sx={{ fontSize: '0.68rem', color: chrome.textMuted, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {classed ? tr('Clériga 1 · Humana · Acólita', 'Cleric 1 · Human · Acolyte') : tr('Humana · Acólita', 'Human · Acolyte')}
            </Box>
          </Box>
          {applied ? (
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, px: 1, py: 0.25, borderRadius: 4, fontSize: '0.64rem', fontWeight: 700, whiteSpace: 'nowrap', bgcolor: chrome.active, color: chrome.online, '@media(max-width:359px)': { '& span': { display: 'none' } }, animation: `${pop} 320ms ease-out` }}>
              <Box sx={{ width: 6, height: 6, borderRadius: '50%', bgcolor: chrome.online }} /><span>{tr('Aplicado na mesa', 'Applied to the table')}</span>
            </Box>
          ) : (
            <Box sx={{ px: 1, py: 0.25, borderRadius: 4, fontSize: '0.64rem', fontWeight: 700, border: `1px solid ${chrome.lineStrong}`, color: chrome.textSoft }}>{tr('Rascunho', 'Draft')}</Box>
          )}
        </Box>
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'repeat(6, minmax(0, 1fr))', sm: 'repeat(7, minmax(0, 1fr))' }, borderTop: `1px solid ${chrome.line}` }}>
          {ATTRS.map((a, i) => <Stat key={a} label={a} value={attrs[i]} hot={classed && i === 4} />)}
          <Box sx={{ display: { xs: 'none', sm: 'block' }, borderLeft: `1px solid ${chrome.line}` }}>
            <Stat label={tr('PV', 'HP')} value={classed ? 17 : 8} sign={false} />
          </Box>
        </Box>
      </Box>

      <Box sx={{ display: 'flex', gap: 0.5, mt: 1, overflow: 'hidden' }}>
        {SECTIONS.map((s, i) => {
          const on = i === section;
          const done = i < section || (applied && i === section);
          return (
            <Box key={s} sx={{
              display: 'flex', alignItems: 'center', gap: 0.25, px: { xs: .5, sm: 1 }, py: 0.3, '@media(max-width:359px)': { '& svg': { display: 'none' } }, borderRadius: 4, fontSize: '0.7rem', whiteSpace: 'nowrap',
              fontWeight: on ? 700 : 500, bgcolor: on ? green.main : parchment.paper, color: on ? chrome.text : ink.primary,
              border: `1px solid ${on ? green.main : rule}`, transition: 'background-color 250ms, color 250ms',
            }}>
              {s}{done && <Check sx={{ fontSize: 12, color: on ? chrome.text : status.success }} />}
            </Box>
          );
        })}
      </Box>

      <Box key={Math.min(step, 2)} sx={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 0.75, mt: 1 }}>
        {cards.map(([label, value]) => <Choice key={label} label={label} value={value} pending={step === 2 && value === tr('Escolher', 'Choose')} />)}
      </Box>

      <Box sx={{ display: 'flex', justifyContent: 'flex-end', mt: 1 }}>
        <Box sx={{
          position: 'relative', overflow: 'hidden', display: 'flex', alignItems: 'center', gap: 0.5, px: 1.25, py: 0.5, borderRadius: '6px', fontSize: '0.72rem', fontWeight: 600,
          bgcolor: step >= 3 ? green.main : parchment.sunken, color: step >= 3 ? chrome.text : ink.disabled, transition: 'background-color 300ms, color 300ms',
        }}>
          <DoneIcon sx={{ fontSize: 14 }} />{tr('Aplicar na mesa', 'Apply to the table')}
          {step === 3 && <Tap id="apply" />}
          {applied && <Glint />}
        </Box>
      </Box>
    </Box>
  );
}
