import { useEffect, useState, type ReactNode } from 'react';
import { Alert, Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, Skeleton, Stack, TextField, Typography } from '@mui/material';
import { addEmail, changeEmail, changePassword, deleteAccount, fetchAccount, signOutEverywhere, type AccountInfo } from '../../services/account';
import { validPassword } from '../../services/auth';
import { publicAccounts } from '../../services/mesa';
import { ink, rule } from '../../theme';
import { tr } from '../../i18n';
import { PasswordField } from './PasswordField';

type Problem = string | null;

const Section = ({ title, children }: { title: string; children: ReactNode }) => (
  <Box component="section" sx={{ py: 2, borderTop: `1px solid ${rule}`, '&:first-of-type': { borderTop: 0, pt: 0.5 } }}>
    <Typography component="h3" sx={{ fontWeight: 700, mb: 1 }}>{title}</Typography>
    {children}
  </Box>
);

/** Um formulário da janela: cuida do envio, do erro e do aviso de sucesso. */
function useForm() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<Problem>(null);
  const [done, setDone] = useState<string | null>(null);
  const run = async (job: () => Promise<Problem>, success: string) => {
    setBusy(true);
    setError(null);
    setDone(null);
    const problem = await job();
    setBusy(false);
    setError(problem);
    if (!problem) setDone(success);
    return !problem;
  };
  const feedback = error ? <Alert severity="error">{error}</Alert> : done ? <Alert severity="success">{done}</Alert> : null;
  return { busy, run, feedback };
}

const EmailSection = ({ info }: { info: AccountInfo }) => {
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const { busy, run, feedback } = useForm();
  const address = email.trim().toLowerCase();
  const send = async () => {
    const sent = await run(() => info.legacy ? addEmail(address, password) : changeEmail(address), info.legacy
      ? tr(`Enviamos um link para ${address}. Ele vale por uma hora.`, `We sent a link to ${address}. It works for one hour.`)
      : tr('Enviamos um link ao e-mail atual e outro ao novo. A troca vale depois dos dois.', 'We sent one link to your current email and one to the new one. The change takes effect after both.'));
    if (sent) { setOpen(false); setPassword(''); }
  };
  const canEdit = info.legacy ? info.mail : publicAccounts;
  return (
    <Section title={tr('E-mail', 'Email')}>
      <Stack spacing={1.5} component="form" onSubmit={(e) => { e.preventDefault(); if (!busy) void send(); }}>
        <Typography variant="body2" sx={{ overflowWrap: 'anywhere' }}>
          {info.legacy ? tr('Sua conta ainda não tem e-mail. Sem ele, não há como recuperar a senha.', 'Your account has no email yet. Without one, there is no way to recover your password.') : info.email}
        </Typography>
        {info.username && <Typography variant="body2" sx={{ color: ink.secondary, overflowWrap: 'anywhere' }}>
          {tr(`Você também entra com o usuário ${info.username}.`, `You can also sign in with the username ${info.username}.`)}
        </Typography>}
        {open && <>
          <TextField autoFocus size="small" type="email" autoComplete="email" label={info.legacy ? tr('Seu e-mail', 'Your email') : tr('E-mail novo', 'New email')}
            value={email} onChange={(e) => setEmail(e.target.value)} />
          {info.legacy && <PasswordField size="small" autoComplete="current-password" label={tr('Senha atual', 'Current password')}
            value={password} onChange={(e) => setPassword(e.target.value)} />}
        </>}
        {feedback}
        {canEdit && (open
          ? <Button type="submit" variant="contained" disabled={busy || !/^\S+@\S+\.\S+$/.test(address) || (info.legacy && !password)}>{tr('Enviar link', 'Send link')}</Button>
          : <Button type="button" key="open" variant="outlined" onClick={() => setOpen(true)}>{info.legacy ? tr('Adicionar e-mail', 'Add email') : tr('Trocar e-mail', 'Change email')}</Button>)}
      </Stack>
    </Section>
  );
};

const PasswordSection = ({ info }: { info: AccountInfo }) => {
  const [current, setCurrent] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const { busy, run, feedback } = useForm();
  const mismatch = confirm.length > 0 && confirm !== password;
  const ready = !busy && validPassword(password) && confirm === password && (!info.hasPassword || !!current);
  const save = async () => {
    const saved = await run(() => changePassword(current, password),
      tr('Senha trocada. Os outros aparelhos saíram da conta.', 'Password changed. Your other devices were signed out.'));
    if (saved) { setCurrent(''); setPassword(''); setConfirm(''); }
  };
  return (
    <Section title={info.hasPassword ? tr('Trocar senha', 'Change password') : tr('Criar senha', 'Create password')}>
      <Stack spacing={1.5} component="form" onSubmit={(e) => { e.preventDefault(); if (ready) void save(); }}>
        {info.hasPassword && <PasswordField size="small" label={tr('Senha atual', 'Current password')} autoComplete="current-password"
          value={current} onChange={(e) => setCurrent(e.target.value)} />}
        <PasswordField size="small" label={tr('Senha nova', 'New password')} autoComplete="new-password" value={password}
          onChange={(e) => setPassword(e.target.value)} error={password.length > 0 && !validPassword(password)}
          helperText={tr('Pelo menos 8 caracteres', 'At least 8 characters')} />
        <PasswordField size="small" label={tr('Repita a senha nova', 'Repeat the new password')} autoComplete="new-password" value={confirm}
          onChange={(e) => setConfirm(e.target.value)} error={mismatch} helperText={mismatch ? tr('As senhas não são iguais', 'The passwords don\'t match') : undefined} />
        {feedback}
        <Button type="submit" variant="outlined" disabled={!ready}>{tr('Salvar senha', 'Save password')}</Button>
      </Stack>
    </Section>
  );
};

const DeleteSection = ({ info }: { info: AccountInfo }) => {
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState('');
  const [word, setWord] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<Problem>(null);
  const [tables, setTables] = useState<string[]>([]);
  const expected = tr('EXCLUIR', 'DELETE');
  const ready = !busy && word.trim().toUpperCase() === expected && (!info.hasPassword || !!password);
  const remove = async () => {
    setBusy(true);
    const result = await deleteAccount(password, word.trim());
    setBusy(false);
    setError(result.error);
    setTables(result.tables);
  };
  return (
    <Section title={tr('Excluir conta', 'Delete account')}>
      <Stack spacing={1.5} component="form" onSubmit={(e) => { e.preventDefault(); if (ready) void remove(); }}>
        <Typography variant="body2" sx={{ color: ink.secondary }}>
          {tr('Não dá para desfazer. Seu acesso, seus troféus e as mesas em que só você participa são apagados. Fichas e textos em mesas com outras pessoas ficam lá, sem dono.',
            'This cannot be undone. Your access, your trophies and any table only you belong to are deleted. Sheets and texts in tables with other people stay there, without an owner.')}
        </Typography>
        {open && <>
          {info.hasPassword && <PasswordField size="small" autoFocus label={tr('Senha atual', 'Current password')} autoComplete="current-password"
            value={password} onChange={(e) => setPassword(e.target.value)} />}
          <TextField size="small" label={tr(`Digite ${expected} para confirmar`, `Type ${expected} to confirm`)} autoComplete="off"
            value={word} onChange={(e) => setWord(e.target.value)} />
        </>}
        {error && <Alert severity="error">{error}{tables.length > 0 && `: ${tables.join(', ')}`}</Alert>}
        {open
          ? <Button type="submit" color="error" variant="contained" disabled={!ready}>{tr('Excluir para sempre', 'Delete forever')}</Button>
          : <Button type="button" key="open" color="error" onClick={() => setOpen(true)}>{tr('Quero excluir minha conta', 'I want to delete my account')}</Button>}
      </Stack>
    </Section>
  );
};

/** Conta e segurança: e-mail, senha, sair de todos os aparelhos e, no cadastro público, excluir a conta. */
export const AccountDialog = ({ open, onClose }: { open: boolean; onClose: () => void }) => {
  const [info, setInfo] = useState<AccountInfo | null | undefined>(undefined);
  useEffect(() => {
    let alive = true;
    void fetchAccount().then((data) => { if (alive) setInfo(data); });
    return () => { alive = false; };
  }, []);
  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="xs">
      <DialogTitle>{tr('Conta e segurança', 'Account and security')}</DialogTitle>
      <DialogContent>
        {info === undefined ? <Skeleton variant="rounded" height={260} /> : info === null ? (
          <Alert severity="warning">{tr('Não consegui falar com o servidor.', 'Could not reach the server.')}</Alert>
        ) : <>
          <EmailSection info={info} />
          <PasswordSection info={info} />
          <Section title={tr('Aparelhos', 'Devices')}>
            <Button variant="outlined" fullWidth onClick={() => void signOutEverywhere()}>{tr('Sair de todos os aparelhos', 'Sign out of all devices')}</Button>
          </Section>
          {publicAccounts && <DeleteSection info={info} />}
        </>}
      </DialogContent>
      <DialogActions><Button onClick={onClose}>{tr('Fechar', 'Close')}</Button></DialogActions>
    </Dialog>
  );
};
