import type { ReactElement } from 'react';
import { Box } from '@mui/material';
import { AutoAwesome, FlashOn } from '@mui/icons-material';
import { MAGUS_COLOR, RAGE_COLOR, displayFont, gold, green, greenInk, ink, onFrame, parchment, rule, status } from '../../../../theme';
import { Glint, Portrait } from '../parts';
import { pop } from '../../../../motion/motion';
import { useAnimatedNumber } from '../../../../motion/useAnimatedNumber';
import { locale, tr } from '../../../../i18n';

// A faixa de números das Estatísticas da Mesa (contam do zero) e dois cartões do Hall da fama.
// Vazio → os números contam → "Abençoado pelos dados" → "Golpe do século".

// Sobre o verde escuro, o vermelho do pergaminho some: clareia misturando com branco (como `StatCounters`).
function lighten(hex: string): string {
  const n = parseInt(hex.slice(1), 16);
  const mix = (c: number) => Math.round(c + (255 - c) * 0.45).toString(16).padStart(2, '0');
  return `#${mix(n >> 16)}${mix((n >> 8) & 0xff)}${mix(n & 0xff)}`;
}

const TILES = [
  { label: tr('Rolagens', 'Rolls'), value: 46, color: onFrame.paper },
  { label: tr('Vezes que saiu 20', 'Times a 20 came up'), value: 4, color: gold.bright },
  { label: tr('Vezes que saiu 1', 'Times a 1 came up'), value: 2, color: lighten(status.error) },
  { label: tr('Média no d20', 'd20 average'), value: 114, color: onFrame.paper, tenths: true },
] as const;

const Tile = ({ label, value, color, tenths = false, on }: { label: string; value: number; color: string; tenths?: boolean; on: boolean }) => {
  const n = useAnimatedNumber(on ? value : 0, { duration: 1200 });
  return (
    <Box sx={{ minWidth: 0, textAlign: 'center', borderRadius: 1, p: .5, bgcolor: onFrame.paper + '0d' }}>
      <Box sx={{ fontWeight: 800, fontSize: { xs: '1.15rem', sm: '1.4rem' }, lineHeight: 1.1, color, fontVariantNumeric: 'tabular-nums' }}>
        {tenths ? (n / 10).toLocaleString(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 }) : n}
      </Box>
      <Box sx={{ fontSize: '0.52rem', letterSpacing: '0.04em', textTransform: 'uppercase', color: `${onFrame.paper}CC`, lineHeight: 1.3 }}>{label}</Box>
    </Box>
  );
};

const Award = ({ icon, title, blurb, accent, text, who, initials, color, value }: {
  icon: ReactElement; title: string; blurb: string; accent: string; text: string; who: string; initials: string; color: string; value: string;
}) => (
  <Box sx={{
    position: 'relative', overflow: 'hidden', minWidth: 0, p: 1, pt: 1.25, borderRadius: '6px', border: `1px solid ${rule}`,
    background: `linear-gradient(160deg, ${parchment.paper} 40%, ${accent}1F 100%)`, animation: `${pop} 360ms ease-out`,
    '&::before': { content: '""', position: 'absolute', inset: '0 0 auto 0', height: 3, backgroundColor: accent },
    '@media (max-width: 440px)': {
      display: 'flex', justifyContent: 'space-between', alignItems: 'center', px: .75, py: .5,
      gap: 1, '& > div': { mb: 0 }, '& > div:first-of-type': { minWidth: 0 }, '& > div:last-of-type': { flexShrink: 0 }, '& .award-title': { whiteSpace: 'normal', lineHeight: 1.1, fontSize: '.64rem' }, '& .detail, & .avatar': { display: 'none' },
    },
  }}>
    <Glint />
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, mb: 0.75 }}>
      <Box aria-hidden sx={{ width: 24, height: 24, flexShrink: 0, borderRadius: '50%', display: 'grid', placeItems: 'center', color: text, bgcolor: `${accent}1F`, border: `1px solid ${accent}55`, '& svg': { fontSize: 14 } }}>
        {icon}
      </Box>
      <Box sx={{ minWidth: 0 }}>
        <Box className="award-title" sx={{ fontFamily: displayFont, fontWeight: 700, fontSize: '0.7rem', lineHeight: 1.2, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{title}</Box>
        <Box className="detail" sx={{ fontSize: '0.58rem', color: ink.secondary, lineHeight: 1.25, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{blurb}</Box>
      </Box>
    </Box>
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
      <Box className="avatar"><Portrait text={initials} color={color} size={24} /></Box>
      <Box sx={{ flex: 1, minWidth: 0, fontWeight: 700, fontSize: '0.75rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{who}</Box>
      <Box sx={{ fontWeight: 800, fontSize: '1.3rem', lineHeight: 1, color: text, fontVariantNumeric: 'tabular-nums' }}>{value}</Box>
    </Box>
  </Box>
);

export const HistoryScene = ({ step }: { step: number }) => {

  return (
    <Box sx={{ p: { xs: 1.25, sm: 1.5 }, color: ink.primary, display: 'grid', gap: 1 }}>
      <Box sx={{
        display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: 1, px: 1.25, py: 1, borderRadius: '8px',
        background: `linear-gradient(135deg, ${green.deepest} 0%, ${green.main} 55%, ${green.mid} 100%)`, borderBottom: `2px solid ${gold.main}`,
      }}>
        {TILES.map((t) => <Tile key={t.label} {...t} on={step >= 1} />)}
      </Box>
      <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 0.75 }}>
        <Box sx={{ fontWeight: 700, fontSize: '0.9rem' }}>{tr('Hall da fama', 'Hall of fame')}</Box>
        <Box sx={{ fontSize: '0.62rem', color: ink.secondary }}>{tr('Sessão de sábado', 'Saturday\'s session')}</Box>
      </Box>
      <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 0.75, minHeight: 84, '@media(max-width:440px)': { gridTemplateColumns: 'minmax(0,1fr)', gridAutoRows: '46px' } }}>
        {step >= 2 && (
          <Award icon={<AutoAwesome />} title={tr('Abençoado pelos dados', 'Blessed by the dice')} blurb={tr('Quem tirou 20 no d20 mais vezes', 'Who rolled 20 on the d20 the most')}
            accent={gold.main} text={gold.deep} who="Korvak" initials="KO" color={RAGE_COLOR} value="3×" />
        )}
        {step >= 3 && (
          <Award icon={<FlashOn />} title={tr('Golpe do século', 'Strike of the century')} blurb={tr('O maior dano rolado de uma vez só', 'The most damage rolled in a single go')}
            accent={greenInk.light} text={greenInk.mid} who="Bruma" initials="BR" color={MAGUS_COLOR} value="41" />
        )}
      </Box>
    </Box>
  );
};
