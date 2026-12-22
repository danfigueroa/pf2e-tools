import { ItemPortrait } from '../../../components/item-portraits/ItemPortrait';
import { lazy, Suspense, type ReactNode } from 'react';
import { Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, Drawer, IconButton, useMediaQuery, useTheme } from '@mui/material';
import { Close as CloseIcon } from '@mui/icons-material';
import { displayFont, gold, ink, parchment, rule } from '../../../theme';
import { tr } from '../../../i18n';
import type { DescriptionRequest } from './descriptionRequest';
import { ABOVE_DIALOG } from './uiTokens';

const DescriptionContent = lazy(() =>
  import('../../character-viewer/components/DescriptionContent').then((m) => ({ default: m.DescriptionContent })));

export interface Reading {
  title: string;
  /** O pedido de descrição do banco; sem ele, só o texto de `text`. */
  request?: DescriptionRequest;
  /** Texto próprio (conteúdo da mesa ou regra resumida), mostrado acima da descrição. */
  text?: string;
  /** Conteúdo montado pela tela (as ações de uma perícia), abaixo do texto. */
  extra?: ReactNode;
}

/**
 * Ler uma regra sem sair do que se está fazendo: característica de classe, ação, item da mochila, divindade… Celular:
 * folha que sobe, acima de qualquer diálogo aberto; desktop: diálogo.
 */
export function RuleDialog({ reading, onClose }: { reading: Reading | null; onClose: () => void }) {
  const theme = useTheme();
  const wide = useMediaQuery(theme.breakpoints.up('md'));
  if (!reading) return null;
  const picture = reading.request?.type === 'item' && <ItemPortrait name={reading.request.name} size={52} />;
  const body = (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5, minWidth: 0 }}>
      {reading.text && <Box component="p" sx={{ m: 0, fontSize: 15, whiteSpace: 'pre-line' }}>{reading.text}</Box>}
      {reading.extra}
      {reading.request && (
        <Suspense fallback={<Box sx={{ fontSize: 14, color: ink.secondary }}>{tr('Carregando…', 'Loading…')}</Box>}>
          <DescriptionContent key={reading.request.name} embedded request={reading.request} onClose={onClose} />
        </Suspense>
      )}
    </Box>
  );
  if (wide) {
    return (
      <Dialog open onClose={onClose} fullWidth maxWidth="sm" sx={ABOVE_DIALOG}>
        <DialogTitle sx={{ display: 'flex', alignItems: 'center', gap: 1.25, overflowWrap: 'anywhere', font: `700 22px ${displayFont}` }}>{picture}{reading.title}</DialogTitle>
        <DialogContent dividers>{body}</DialogContent>
        <DialogActions><Button onClick={onClose}>{tr('Fechar', 'Close')}</Button></DialogActions>
      </Dialog>
    );
  }
  return (
    <Drawer anchor="bottom" open onClose={onClose} sx={ABOVE_DIALOG}
      slotProps={{ paper: { sx: { maxHeight: '88vh', bgcolor: parchment.paper, borderRadius: '16px 16px 0 0', borderTop: `2px solid ${gold.main}`, display: 'flex', flexDirection: 'column' } } }}>
      <Box aria-hidden sx={{ width: 40, height: 4, borderRadius: 2, bgcolor: rule, mx: 'auto', mt: 1, mb: 0.5, flex: 'none' }} />
      <Box sx={{ display: 'flex', alignItems: 'center', pl: 2.25, pr: 1, flex: 'none' }}>
        {picture}
        <Box component="h3" sx={{ m: 0, ml: picture ? 1 : 0, flex: 1, minWidth: 0, overflowWrap: 'anywhere', font: `700 20px ${displayFont}` }}>{reading.title}</Box>
        <IconButton aria-label={tr('Fechar', 'Close')} onClick={onClose}><CloseIcon /></IconButton>
      </Box>
      <Box sx={{ overflowY: 'auto', px: 2.25, pb: 'calc(16px + env(safe-area-inset-bottom))' }}>{body}</Box>
    </Drawer>
  );
}
