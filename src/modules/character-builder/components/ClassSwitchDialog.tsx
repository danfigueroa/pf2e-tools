import { Box, Button, Dialog, DialogActions, DialogContent, DialogTitle } from '@mui/material';
import { tr } from '../../../i18n';
import { ink } from '../../../theme';
import { attributeLabel } from '../engine/attributes';
import { choiceSlotLabel } from '../engine/warnText';
import type { ClassSwitch } from '../classGuide';
import { ABOVE_DIALOG } from './uiTokens';

/** Confirma a troca de classe dizendo o que fica guardado: nada é apagado, e voltar à classe antiga restaura. */
export function ClassSwitchDialog({ from, to, change, onConfirm, onCancel }: { from?: string; to: string; change: ClassSwitch; onConfirm: () => void; onCancel: () => void }) {
  return (
    <Dialog open onClose={onCancel} maxWidth="xs" fullWidth sx={ABOVE_DIALOG}>
      <DialogTitle>{tr(`Trocar a classe para ${to}?`, `Switch class to ${to}?`)}</DialogTitle>
      <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 1.5, fontSize: 14 }}>
        <Box>{from ? tr(`As escolhas de ${from} ficam no rascunho. Confira os talentos, magias e avisos depois da troca.`,
          `Your ${from} choices stay in the draft. Review feats, spells and warnings after switching.`)
          : tr('Confira os talentos e as magias depois da troca.', 'Review feats and spells after switching.')}</Box>
        {change.kept.length > 0 && (
          <Box component="ul" sx={{ m: 0, pl: 2.5, display: 'flex', flexDirection: 'column', gap: 0.5 }}>
            {change.kept.map((c) => <li key={c.key}><b>{c.name}</b> <Box component="span" sx={{ color: ink.secondary }}>{`(${choiceSlotLabel(c.key)} · ${c.owner})`}</Box></li>)}
          </Box>
        )}
        {change.keyAttribute.lost && change.keyAttribute.from && (
          <Box>{tr(`O atributo-chave ${attributeLabel(change.keyAttribute.from)} não vale para ${to}: escolha outro na aba Classe.`,
            `The key attribute ${attributeLabel(change.keyAttribute.from)} does not apply to ${to}: pick another in the Class tab.`)}</Box>
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={onCancel}>{tr('Manter a classe', 'Keep the class')}</Button>
        <Button variant="contained" onClick={onConfirm}>{tr('Trocar de classe', 'Switch class')}</Button>
      </DialogActions>
    </Dialog>
  );
}
