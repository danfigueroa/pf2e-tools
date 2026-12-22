import { useState } from 'react';
import { Alert, Button } from '@mui/material';
import { tr } from '../../i18n';
import { OPEN_ACCOUNT } from './openAccount';

const key = (userId: string) => `pf2e:add-email-later:${userId}`;
const DAYS_14 = 14 * 86_400_000;
const hidden = (userId: string) => {
  try { return Date.now() - Number(localStorage.getItem(key(userId)) ?? 0) < DAYS_14; } catch { return false; }
};

/** Conta antiga, sem e-mail: sem ele não há como recuperar a senha. "Depois" cala o aviso por 14 dias neste aparelho. */
export const AddEmailNotice = ({ userId }: { userId: string }) => {
  const [gone, setGone] = useState(() => hidden(userId));
  if (gone) return null;
  const later = () => {
    try { localStorage.setItem(key(userId), String(Date.now())); } catch { /* volta na próxima visita */ }
    setGone(true);
  };
  return (
    <Alert severity="info" sx={{ flexWrap: 'wrap', '& .MuiAlert-action': { pt: 0, alignItems: 'center' } }} action={<>
      <Button size="small" color="inherit" onClick={later}>{tr('Depois', 'Later')}</Button>
      <Button size="small" color="inherit" onClick={() => window.dispatchEvent(new Event(OPEN_ACCOUNT))}>{tr('Adicionar', 'Add')}</Button>
    </>}>
      {tr('Adicione um e-mail à sua conta para poder recuperar a senha.', 'Add an email to your account so you can recover your password.')}
    </Alert>
  );
};
