import { useEffect, useState } from 'react';
import { Button } from '@mui/material';
import { ReplayRounded } from '@mui/icons-material';
import { ink } from '../../theme';
import { locale, tr } from '../../i18n';

// Espelha `max_frequency` do Auth (supabase/config.toml e painel): antes disso o servidor recusa.
const RESEND_MS = 60_000;
const secondsLeft = (since: number) => Math.max(0, Math.ceil((since + RESEND_MS - Date.now()) / 1000));

export const ResendLink = ({ since, busy, onClick }: { since: number; busy: boolean; onClick: () => void }) => {
  const [wait, setWait] = useState(() => secondsLeft(since));
  useEffect(() => {
    if (!wait) return;
    const timer = window.setTimeout(() => setWait(secondsLeft(since)), 1000);
    return () => window.clearTimeout(timer);
  }, [wait, since]);
  return (
    <Button type="button" startIcon={<ReplayRounded />} disabled={busy || wait > 0} onClick={onClick}
      sx={{ minHeight: 40, fontVariantNumeric: 'tabular-nums', '&.Mui-disabled': { color: ink.secondary } }}>
      {wait ? tr(`Reenviar em ${wait.toLocaleString(locale)} s`, `Resend in ${wait.toLocaleString(locale)} s`) : tr('Reenviar o link', 'Resend the link')}
    </Button>
  );
};
