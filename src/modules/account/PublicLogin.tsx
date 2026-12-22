import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { keyframes } from '@emotion/react';
import { Alert, Box, Button, Checkbox, Dialog, Divider, FormControlLabel, Link, Snackbar, Stack, TextField, Typography } from '@mui/material';
import { ArrowForwardRounded } from '@mui/icons-material';
import { tr } from '../../i18n';
import { NOT_CONFIRMED, pendingInvite, signIn, signInNotice, validPassword } from '../../services/auth';
import { continueWithGoogle, googleLogin, sendLink, signUp } from '../../services/account';
import { useReducedMotion } from '../../motion/motion';
import { gold, ink, parchment, rule } from '../../theme';
import { AccessHeader } from './AccessHeader';
import { Captcha } from './Captcha';
import { ForgotPassword } from './ForgotPassword';
import { GoogleMark } from './GoogleMark';
import { PasswordField } from './PasswordField';
import { PublicLanding } from './PublicLanding';
import { ResendLink } from './ResendLink';

import { publicAccounts } from '../../services/mesa';

const InviteForm = lazy(() => import('./LoginPage').then(m => ({ default: m.InviteForm })))

const EMAIL = /^\S+@\S+\.\S+$/

const enter = keyframes`
    from { transform: translateY(6px); opacity: .4; }
    to { transform: none; opacity: 1; }
`

export function PublicLogin() {
    const [invited] = useState(() => !!pendingInvite())
    const [open, setOpen] = useState(() => invited || location.hash === '#criar-conta' || location.hash === '#esqueci-a-senha')
    const [creating, setCreating] = useState(true)
    const [busy, setBusy] = useState(false)
    const [notice, setNotice] = useState(signInNotice)
    const reduced = useReducedMotion()

    useEffect(() => {
        const showRegistration = () => {
            if (location.hash !== '#criar-conta') return
            setCreating(true)
            setOpen(true)
        }
        window.addEventListener('hashchange', showRegistration)
        return () => window.removeEventListener('hashchange', showRegistration)
    }, [])

    const clearLink = () => {
        if (['#criar-conta', '#esqueci-a-senha'].includes(location.hash)) history.replaceState(history.state, '', location.pathname + location.search) // i18n-ok
    }
    const close = () => {
        if (busy) return
        clearLink()
        setOpen(false)
    }

    return <>
        <PublicLanding open={open} show={create => { setCreating(create); setOpen(true) }} />
        <Dialog open={open} maxWidth="xs" fullWidth onClose={close} aria-labelledby="access-title" transitionDuration={reduced ? 0 : undefined}
            slotProps={{ paper: { sx: { borderRadius: 3, border: `1px solid ${gold.main}`, bgcolor: parchment.paper } } }}>
            {publicAccounts ? <AccessForm creating={creating} invited={invited} close={close} busy={busy}
                setBusy={setBusy} complete={() => { clearLink(); window.location.reload() }} /> : (
                <Suspense fallback={null}>
                    <InviteForm creating={creating} close={close} busy={busy} setBusy={setBusy} />
                </Suspense>
            )}
        </Dialog>
        <Snackbar open={!!notice} autoHideDuration={8000} onClose={() => setNotice(null)} anchorOrigin={{ vertical: 'top', horizontal: 'center' }}>
            <Alert severity="warning" variant="filled" onClose={() => setNotice(null)}>{notice}</Alert>
        </Snackbar>
    </>
}

interface FormProps {
    creating: boolean
    invited: boolean
    close: () => void
    busy: boolean
    setBusy: (busy: boolean) => void
    complete: () => void
}

type Step = 'signin' | 'signup' | 'forgot' | 'sent'

/** Cadastro e entrada por e-mail. A mesma tela de entrada aceita o usuário e a senha das contas antigas. */
function AccessForm({ creating, invited, close, busy, setBusy, complete }: FormProps) {
    const [step, setStep] = useState<Step>(() => location.hash === '#esqueci-a-senha' ? 'forgot' : creating ? 'signup' : 'signin')
    const [login, setLogin] = useState('')
    const [name, setName] = useState('')
    const [password, setPassword] = useState('')
    const [confirm, setConfirm] = useState('')
    const [agreed, setAgreed] = useState(false)
    const [sentAt, setSentAt] = useState(0)
    const [error, setError] = useState('')
    const [notice, setNotice] = useState('')
    const loginRef = useRef<HTMLInputElement>(null)
    const passwordRef = useRef<HTMLInputElement>(null)
    const reduced = useReducedMotion()
    const [animated, setAnimated] = useState(false)
    const signup = step === 'signup'
    const address = login.trim().toLowerCase()

    const change = (next: Step) => {
        setAnimated(true)
        setStep(next)
        setPassword('')
        setConfirm('')
        setError('')
        setNotice('')
    }

    const work = async (job: () => Promise<string | null>) => {
        if (busy) return false
        setError('')
        setNotice('')
        setBusy(true)
        const problem = await job().catch(() => tr('Não foi possível continuar. Confira sua conexão e tente novamente.', 'Could not continue. Check your connection and try again.'))
        setBusy(false)
        if (problem) setError(problem)
        return !problem
    }

    const submit = async () => {
        if (step === 'signin') {
            if (!address || !password) {
                setError(tr('Preencha o e-mail (ou usuário) e a senha.', 'Enter your email (or username) and password.'))
                return (address ? passwordRef : loginRef).current?.focus()
            }
            if (await work(() => signIn(login, password, { reload: false }))) complete()
            else passwordRef.current?.select()
            return
        }
        if (!EMAIL.test(address)) {
            setError(tr('Confira o endereço de e-mail.', 'Check the email address.'))
            return loginRef.current?.focus()
        }
        if (!validPassword(password)) {
            setError(tr('A senha precisa ter pelo menos 8 caracteres.', 'The password must be at least 8 characters long.'))
            return passwordRef.current?.focus()
        }
        if (password !== confirm) return setError(tr('As senhas não são iguais.', 'The passwords don\'t match.'))
        if (!agreed) return setError(tr('É preciso aceitar os Termos de Uso para criar a conta.', 'You must accept the Terms of Use to create an account.'))
        if (await work(() => signUp({ email: address, password, name }))) {
            change('sent')
            setSentAt(Date.now())
        }
    }

    const resend = async () => {
        if (await work(() => sendLink('signup', address))) {
            setSentAt(Date.now())
            setNotice(tr('Link reenviado. Use o e-mail mais recente.', 'Link sent again. Use the latest email.'))
        }
    }

    if (step === 'forgot') return <ForgotPassword close={close} back={() => change('signin')} busy={busy} setBusy={setBusy} initial={login} />

    const title = step === 'sent' ? tr('Confira seu e-mail', 'Check your email')
        : signup ? tr('Criar conta', 'Create account') : tr('Entrar', 'Sign in')

    return <>
        <AccessHeader title={title} sent={step === 'sent'} steps={step !== 'signin'} busy={busy} close={close} animate={!reduced && animated} />
        <Stack component="form" noValidate spacing={2} aria-busy={busy}
            onSubmit={e => { e.preventDefault(); if (step !== 'sent') void submit() }}
            sx={{ p: { xs: 2.25, sm: 3.5 }, '& .MuiOutlinedInput-root': { borderRadius: 1.5 } }}>
            {invited && <Alert severity="info" sx={{ py: 0 }}>
                {tr('Seu convite será aplicado ao entrar neste aparelho.', 'Your invite will be applied when you sign in on this device.')}
            </Alert>}
            {step !== 'sent' && googleLogin && <>
                <Button type="button" variant="outlined" size="large" startIcon={<GoogleMark />} disabled={busy}
                    onClick={() => void work(continueWithGoogle)} sx={{ minHeight: 48, borderRadius: 1.5 }}>
                    {tr('Continuar com o Google', 'Continue with Google')}
                </Button>
                <Divider sx={{ color: ink.secondary, fontSize: '.875rem' }}>{tr('ou', 'or')}</Divider>
            </>}
            <Stack key={step} spacing={2} sx={{ animation: !reduced && animated ? `${enter} 240ms ease-out` : undefined }}>
                {step === 'sent' ? (
                    <Box role="status" sx={{ textAlign: 'center' }}>
                        <Typography sx={{ color: ink.secondary }}>{tr('Abra o link que enviamos para', 'Open the link we sent to')}</Typography>
                        <Typography sx={{ fontWeight: 700, overflowWrap: 'anywhere' }}>{address}</Typography>
                        <Typography variant="body2" sx={{ color: ink.secondary, mt: 1.5 }}>
                            {tr('Vale abrir em outro aparelho. Não chegou? Confira o spam. Se você já tinha conta com esse e-mail, use "Esqueci a senha".',
                                'You can open it on another device. No email? Check your spam folder. If you already had an account with this email, use "Forgot password".')}
                        </Typography>
                    </Box>
                ) : <>
                    {signup && <TextField label={tr('Como quer ser chamado', 'What should we call you')} autoComplete="nickname" autoFocus
                        helperText={tr('Os outros jogadores veem este nome, nunca o seu e-mail', 'Other players see this name, never your email')}
                        value={name} onChange={e => setName(e.target.value.slice(0, 40))} slotProps={{ input: { readOnly: busy } }} />}
                    <TextField required autoFocus={!signup} inputRef={loginRef} type={signup ? 'email' : 'text'}
                        label={signup ? tr('E-mail', 'Email') : tr('E-mail ou usuário', 'Email or username')}
                        autoComplete={signup ? 'email' : 'username'} autoCapitalize="none" autoCorrect="off" spellCheck={false}
                        value={login} onChange={e => { setLogin(e.target.value); setError('') }} slotProps={{ input: { readOnly: busy } }} />
                    <PasswordField required inputRef={passwordRef} label={tr('Senha', 'Password')} autoComplete={signup ? 'new-password' : 'current-password'}
                        value={password} onChange={e => { setPassword(e.target.value); setError('') }}
                        error={signup && password.length > 0 && !validPassword(password)}
                        helperText={signup ? tr('Pelo menos 8 caracteres', 'At least 8 characters') : undefined} />
                    {signup && <PasswordField required label={tr('Repita a senha', 'Repeat the password')} autoComplete="new-password"
                        value={confirm} onChange={e => { setConfirm(e.target.value); setError('') }} error={confirm.length > 0 && confirm !== password}
                        helperText={confirm.length > 0 && confirm !== password ? tr('As senhas não são iguais', 'The passwords don\'t match') : undefined} />}
                    {signup && <FormControlLabel sx={{ alignItems: 'flex-start', mr: 0 }}
                        control={<Checkbox checked={agreed} onChange={e => { setAgreed(e.target.checked); setError('') }} sx={{ mt: -1 }} />}
                        label={<Typography variant="body2">
                            {tr('Tenho 13 anos ou mais e aceito os ', 'I am at least 13 years old and accept the ')}
                            <Link href="/termos" target="_blank">{tr('Termos de Uso', 'Terms of Use')}</Link>
                            {tr(' e a ', ' and the ')}
                            <Link href="/privacidade" target="_blank">{tr('Política de Privacidade', 'Privacy Policy')}</Link>.
                        </Typography>} />}
                </>}
            </Stack>
            <Captcha />
            {error && <Alert id="access-error" severity="error" action={error === NOT_CONFIRMED && address.includes('@')
                ? <Button color="inherit" size="small" disabled={busy} onClick={() => void resend()}>{tr('Reenviar', 'Resend')}</Button> : undefined}>{error}</Alert>}
            {notice && <Alert role="status" severity="success">{notice}</Alert>}
            {step === 'sent' ? <ResendLink key={sentAt} since={sentAt} busy={busy} onClick={() => void resend()} /> : (
                <Button variant="contained" size="large" type="submit" disabled={busy} endIcon={!busy && <ArrowForwardRounded />}
                    sx={{ minHeight: 48, borderRadius: 1.5, fontWeight: 700 }}>
                    {busy ? tr('Aguarde…', 'Please wait…') : title}
                </Button>
            )}
            <Box sx={{ borderTop: `1px solid ${rule}`, pt: 1, display: 'grid' }}>
                {step === 'signin' && <Button type="button" disabled={busy} onClick={() => change('forgot')}>{tr('Esqueci a senha', 'Forgot password')}</Button>}
                <Button type="button" disabled={busy} onClick={() => change(step === 'signin' ? 'signup' : step === 'sent' ? 'signup' : 'signin')}>
                    {step === 'signin' ? tr('Não tenho conta', 'I don\'t have an account') : step === 'sent' ? tr('Usar outro e-mail', 'Use another email') : tr('Já tenho conta', 'I already have an account')}
                </Button>
            </Box>
        </Stack>
    </>
}
