import { Box } from '@mui/material';
import { ink, status } from '../../../theme';
import { tr } from '../../../i18n';
import type { SheetDiff } from '../../character-viewer/sheetDiff';
import { DiffRows, SectionHead } from './ui';
import { cardSx, signed } from './uiTokens';

export type PublishedDiff = SheetDiff | 'new' | 'error' | null;

export function PublishedChanges({ diff, level: lvl }: { diff: PublishedDiff; level: number }) {
  const appliedLevel = diff && typeof diff !== 'string' ? diff.levelFrom : null;
  return (
    <Box sx={[cardSx, { px: 2.25, py: 2, display: 'flex', flexDirection: 'column', gap: 1.5 }]}>
      <SectionHead note={appliedLevel != null && appliedLevel !== lvl ? tr(`nível ${appliedLevel} → ${lvl}`, `level ${appliedLevel} → ${lvl}`) : appliedLevel != null ? tr(`hoje: nível ${appliedLevel}`, `today: level ${appliedLevel}`) : undefined}>
        {tr('O que muda na mesa', 'What changes at the table')}
      </SectionHead>
      {diff === 'error' && <Box role="status" sx={{ fontSize: 14, color: ink.secondary }}>{tr('Não foi possível comparar com a ficha da mesa.', 'Could not compare with the table sheet.')}</Box>}
      {diff === null && <Box sx={{ fontSize: 14, color: ink.secondary }}>{tr('Comparando com a ficha da mesa…', 'Comparing with the table sheet…')}</Box>}
      {diff === 'new' && <Box sx={{ fontSize: 14 }}>{tr('Personagem novo na mesa.', 'New character at the table.')}</Box>}
      {diff && diff !== 'new' && diff !== 'error' && (
        <>
          {diff.levelFrom !== diff.levelTo && <DiffRows rows={[{ label: tr('Nível', 'Level'), from: String(diff.levelFrom), to: String(diff.levelTo), delta: signed(diff.levelTo - diff.levelFrom) }]} />}
          {diff.identical && <Box sx={{ fontSize: 14, color: ink.secondary }}>{tr('Sem mudança visível em talentos, magias e itens.', 'No visible change in feats, spells and items.')}</Box>}
          {diff.changes.map((c) => (
            <Box key={c.label} sx={{ display: 'flex', flexDirection: 'column', gap: 0.5 }}>
              <Box component="span" sx={{ fontSize: 12, fontWeight: 700, letterSpacing: '.08em', textTransform: 'uppercase', color: ink.secondary }}>{c.label}</Box>
              {c.added.map((x, i) => (
                <Box key={`+${i}-${x}`} sx={{ display: 'flex', gap: 1, alignItems: 'center', fontSize: 14 }}>
                  <Box component="span" sx={{ color: status.success, fontWeight: 700, width: 14 }}>+</Box><span>{x}</span>
                </Box>
              ))}
              {c.removed.map((x, i) => (
                <Box key={`-${i}-${x}`} sx={{ display: 'flex', gap: 1, alignItems: 'center', fontSize: 14, color: ink.secondary }}>
                  <Box component="span" sx={{ fontWeight: 700, width: 14 }}>−</Box><Box component="span" sx={{ textDecoration: 'line-through' }}>{x}</Box>
                </Box>
              ))}
            </Box>
          ))}
        </>
      )}
    </Box>
  );
}
