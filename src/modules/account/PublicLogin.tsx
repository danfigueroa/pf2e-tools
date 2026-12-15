import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { keyframes } from '@emotion/react'
import { Alert, Box, Button, Dialog, IconButton, InputAdornment, Stack, TextField, Typography } from '@mui/material'
import { ArrowForwardRounded, EditOutlined, MailOutlineRounded, ReplayRounded, Visibility, VisibilityOff } from '@mui/icons-material'
import { locale, tr } from '../../i18n'
import { pendingInvite, signIn } from '../../services/auth'
import { getAuthClient } from '../../services/supabase'
import { useReducedMotion } from '../../motion/motion'
import { gold, greenInk, ink, parchment, rule } from '../../theme'
import { AccessHeader } from './AccessHeader'
import { PublicLanding } from './PublicLanding'

import { publicAccounts } from '../../services/mesa'

const InviteForm = lazy(() => import('./LoginPage').then(m => ({ default: m.InviteForm })))

type Pending = { email: string; sentAt: number }
type Step = 'email' | 'code' | 'legacy'
type Action = 'send' | 'resend' | 'verify' | 'password'
const PENDING_KEY = 'pf2e:pending-email'
// Espelha o intervalo e a validade local em auth.email (supabase/config.toml).
// A validade efetiva do código é sempre conferida pelo servidor.
const RESEND_MS = 60_000
const RESUME_MS = 3_600_000

function remember(pending: Pending | null) {
    try {
        if (pending) sessionStorage.setItem(PENDING_KEY, JSON.stringify(pending))
        else sessionStorage.removeItem(PENDING_KEY)
    } catch { /* A aba ainda pode confirmar o código sem armazenamento. */ }
}

function resume(): Pending | null {
    try {
        const data = JSON.parse(sessionStorage.getItem(PENDING_KEY) ?? 'null')
        const age = Date.now() - data?.sentAt
        if (typeof data?.email === 'string' && typeof data.sentAt === 'number' && age >= 0 && age < RESUME_MS) {
            return { email: data.email, sentAt: data.sentAt }
        }
    } catch { /* Ignore dados antigos ou inválidos. */ }
    remember(null)
    return null
}

const enter = keyframes`
    from { transform: translateY(6px); opacity: .4; }
    to { transform: none; opacity: 1; }
`

const secondsLeft = (since: number) => Math.max(0, Math.ceil((since + RESEND_MS - Date.now()) / 1000))

function Resend({ since, busy, onClick }: { since: number; busy: boolean; onClick: () => void }) {
    const [wait, setWait] = useState(() => secondsLeft(since))
    useEffect(() => {
        if (!wait) return
        const timer = window.setTimeout(() => setWait(secondsLeft(since)), 1000)
        return () => window.clearTimeout(timer)
    }, [wait, since])
    return (
        <Button type="button" startIcon={<ReplayRounded />} disabled={busy || wait > 0} onClick={onClick}
            sx={{ minHeight: 40, fontVariantNumeric: 'tabular-nums', '&.Mui-disabled': { color: ink.secondary } }}>
            {wait ? tr(`Reenviar em ${wait.toLocaleString(locale)} s`, `Resend in ${wait.toLocaleString(locale)} s`) : tr('Reenviar código', 'Resend code')}
        </Button>
    )
}

export function PublicLogin() {
    const [pending, setPending] = useState(() => publicAccounts ? resume() : null)
    const [invited] = useState(() => !!pendingInvite())
    const [open, setOpen] = useState(() => !!pending || invited || location.hash === '#criar-conta')
    const [creating, setCreating] = useState(true)
    const [busy, setBusy] = useState(false)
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
        if (location.hash === '#criar-conta') history.replaceState(history.state, '', location.pathname + location.search)
    }
    const close = () => {
        if (busy) return
        clearLink()
        setOpen(false)
    }
    const save = (next: Pending | null) => {
        remember(next)
        setPending(next)
    }

    return <>
        <PublicLanding open={open} show={create => { setCreating(create); setOpen(true) }} />
        <Dialog open={open} maxWidth="xs" onClose={close} aria-labelledby="access-title" transitionDuration={reduced ? 0 : undefined}
            slotProps={{ paper: { sx: { borderRadius: 3, border: `1px solid ${gold.main}`, bgcolor: parchment.paper } } }}>
            {publicAccounts ? <AccessForm creating={creating} invited={invited} pending={pending} save={save} close={close}
                setBusy={setBusy} complete={() => { save(null); clearLink(); window.location.reload() }} /> : (
                <Suspense fallback={null}>
                    <InviteForm creating={creating} close={close} busy={busy} setBusy={setBusy} />
                </Suspense>
            )}
        </Dialog>
    </>
}

interface FormProps {
    creating: boolean
    invited: boolean
    pending: Pending | null
    save: (next: Pending | null) => void
    close: () => void
    setBusy: (busy: boolean) => void
    complete: () => void
}

function AccessForm({ creating, invited, pending, save, close, setBusy, complete }: FormProps) {
    const [step, setStep] = useState<Step>(pending ? 'code' : 'email')
    const [email, setEmail] = useState(pending?.email ?? '')
    const [username, setUsername] = useState('')
    const [secret, setSecret] = useState('')
    const [showPassword, setShowPassword] = useState(false)
    const [action, setAction] = useState<Action | null>(null)
    const [error, setError] = useState('')
    const [notice, setNotice] = useState('')
    const identityRef = useRef<HTMLInputElement>(null)
    const secretRef = useRef<HTMLInputElement>(null)
    const reduced = useReducedMotion()
    const [animated, setAnimated] = useState(false)
    const busy = !!action
    const code = step === 'code'
    const legacy = step === 'legacy'
    const change = (next: Step) => {
        setAnimated(true)
        setStep(next)
        setSecret('')
        setShowPassword(false)
        setError('')
        setNotice('')
    }

    const submit = async (request: Action) => {
        if (busy) return
        setError('')
        setNotice('')
        const address = email.trim().toLowerCase()
        if (request === 'send') {
            if (!address || !identityRef.current?.validity.valid) {
                setError(tr('Confira o endereço de e-mail.', 'Check the email address.'))
                identityRef.current?.focus()
                return
            }
            if (pending?.email === address && secondsLeft(pending.sentAt)) {
                change('code')
                return
            }
        }
        if (request === 'verify' && !/^\d+$/.test(secret)) {
            setError(tr('Digite o código numérico do e-mail.', 'Enter the numeric code from your email.'))
            secretRef.current?.focus()
            return
        }
        if (request === 'password' && (!username.trim() || !secret)) {
            setError(tr('Preencha o usuário e a senha.', 'Enter your username and password.'))
            const missing = username.trim() ? secretRef : identityRef
            missing.current?.focus()
            return
        }
        setAction(request)
        setBusy(true)
        try {
            if (request === 'password') {
                const problem = await signIn(username, secret, { reload: false })
                if (problem) {
                    setError(problem)
                    secretRef.current?.select()
                } else complete()
                return
            }
            const client = await getAuthClient()
            if (!client) throw new Error()
            if (request === 'verify') {
                const result = await client.auth.verifyOtp({ email: address, token: secret, type: 'email' })
                if (result.error) throw result.error
                if (!result.data.session) throw new Error()
                complete()
                return
            }
            const result = await client.auth.signInWithOtp({ email: address, options: { shouldCreateUser: true } })
            if (result.error) throw result.error
            save({ email: address, sentAt: Date.now() })
            setEmail(address)
            change('code')
            if (request === 'resend') {
                setNotice(tr('Código reenviado. Use o e-mail mais recente.', 'Code sent again. Use the latest email.'))
                secretRef.current?.focus()
            }
        } catch (problem) {
            const status = problem && typeof problem === 'object' && 'status' in problem ? problem.status : null
            if (status === 429) {
                setError(tr('Muitas tentativas. Aguarde um pouco e tente novamente.', 'Too many attempts. Wait a moment and try again.'))
            } else if (request === 'verify' && (status === 400 || status === 403)) {
                setError(tr('Código inválido ou expirado. Confira o último e-mail.', 'Invalid or expired code. Check your latest email.'))
                secretRef.current?.select()
            } else if ((request === 'send' || request === 'resend') && (status === 400 || status === 422)) {
                setError(tr('Não foi possível enviar o código. Confira o endereço de e-mail.', 'Could not send a code. Check the email address.'))
            } else {
                setError(tr('Não foi possível continuar. Confira sua conexão e tente novamente.', 'Could not continue. Check your connection and try again.'))
            }
        } finally {
            setAction(null)
            setBusy(false)
        }
    }

    const title = code ? tr('Confira seu e-mail', 'Check your email')
        : legacy ? tr('Entrar com senha', 'Sign in with a password')
        : invited ? tr('Entrar na mesa', 'Join the table')
        : creating ? tr('Criar conta', 'Create account') : tr('Entrar', 'Sign in')
    const primary = code ? tr('Confirmar e entrar', 'Verify and sign in') : legacy ? tr('Entrar', 'Sign in') : tr('Enviar código', 'Send code')
    const waiting = action === 'verify' ? tr('Confirmando…', 'Verifying…') : action === 'password'
        ? tr('Entrando…', 'Signing in…') : tr('Enviando…', 'Sending…')

    return <>
        <AccessHeader title={title} step={step} busy={busy} close={close} animate={!reduced && animated} />
        <Stack component="form" noValidate spacing={2} aria-busy={busy}
            onSubmit={e => { e.preventDefault(); void submit(code ? 'verify' : legacy ? 'password' : 'send') }}
            sx={{ p: { xs: 2.25, sm: 3.5 }, '& .MuiOutlinedInput-root': { borderRadius: 1.5 },
                '@media (max-height: 590px)': {
                    py: 1.5, '& > :not(style) ~ :not(style)': { mt: 1.25 },
                    '& .MuiAlert-root': { py: 0, px: 1 }, '& .MuiAlert-message': { py: .75 },
                },
            }}>
            {invited && <Alert severity="info" sx={{ py: 0 }}>
                {tr('Seu convite será aplicado ao entrar.', 'Your invite will be applied when you sign in.')}
            </Alert>}
            <Stack key={step} spacing={2} sx={{ animation: !reduced && animated ? `${enter} 240ms ease-out` : undefined }}>
                {code ? (
                    <Box sx={{ textAlign: 'center' }}>
                        <Typography sx={{ color: ink.secondary }}>{tr('Digite o código enviado para', 'Enter the code sent to')}</Typography>
                        <Typography sx={{ fontWeight: 700, overflowWrap: 'anywhere' }}>{email}</Typography>
                        <Button size="small" type="button" startIcon={<EditOutlined />} disabled={busy} onClick={() => change('email')}>
                            {tr('Alterar e-mail', 'Change email')}
                        </Button>
                    </Box>
                ) : <>
                    <Typography sx={{ color: ink.secondary, lineHeight: 1.45 }}>
                        {legacy ? tr('Use o usuário e a senha da sua conta original.', 'Use your original username and password.')
                            : invited ? tr('Use o e-mail da sua conta ou confirme um novo endereço para se cadastrar.', 'Use your account email or verify a new address to sign up.')
                            : creating ? tr('Confirme seu e-mail com um código. Você pode criar sua própria mesa sem convite.', 'Verify your email with a code. You can create your own table without an invite.')
                            : tr('Use o e-mail da sua conta para receber um código. No primeiro acesso, a confirmação cria sua conta.', 'Use your account email to receive a code. Verifying it for the first time creates your account.')}
                    </Typography>
                    <TextField required autoFocus inputRef={identityRef} label={legacy ? tr('Usuário ou e-mail', 'Username or email') : tr('E-mail', 'Email')}
                        type={legacy ? 'text' : 'email'} autoComplete={legacy ? 'username' : 'email'} autoCapitalize="none" autoCorrect="off"
                        value={legacy ? username : email} onChange={e => { (legacy ? setUsername : setEmail)(e.target.value); setError('') }}
                        slotProps={{ input: { readOnly: busy, startAdornment: <InputAdornment position="start"><MailOutlineRounded sx={{ color: greenInk.mid }} /></InputAdornment> } }} />
                </>}
                {code && <TextField required autoFocus inputRef={secretRef} error={!!error} label={tr('Código do e-mail', 'Email code')}
                    autoComplete="one-time-code" value={secret} onChange={e => { setSecret(e.target.value.replace(/[\s-]/g, '')); setError(''); setNotice('') }}
                    slotProps={{ input: { readOnly: busy }, htmlInput: { inputMode: 'numeric', spellCheck: false, 'aria-describedby': error ? 'access-error' : undefined } }}
                    sx={{ '& input': { textAlign: 'center', fontSize: '1.35rem', letterSpacing: '.24em', fontWeight: 700, fontVariantNumeric: 'tabular-nums' } }} />}
                {legacy && <TextField required inputRef={secretRef} label={tr('Senha', 'Password')} type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password" value={secret} onChange={e => { setSecret(e.target.value); setError('') }}
                    slotProps={{ input: { readOnly: busy, endAdornment: <InputAdornment position="end">
                        <IconButton edge="end" aria-label={showPassword ? tr('Esconder a senha', 'Hide password') : tr('Mostrar a senha', 'Show password')}
                            onClick={() => setShowPassword(v => !v)}>{showPassword ? <VisibilityOff /> : <Visibility />}</IconButton>
                    </InputAdornment> } }} />}
            </Stack>
            {error && <Alert id="access-error" severity="error">{error}</Alert>}
            {notice && <Alert role="status" severity="success">{notice}</Alert>}
            <Button variant="contained" size="large" type="submit" disabled={busy} endIcon={!busy && <ArrowForwardRounded />}
                sx={{ minHeight: 48, borderRadius: 1.5, fontWeight: 700 }}>
                {busy ? waiting : primary}
            </Button>
            {code && pending && <Box sx={{ textAlign: 'center' }}>
                {!invited && <Typography variant="body2" sx={{ color: ink.secondary }}>
                    {tr('Não chegou? Confira também a pasta de spam.', 'No email? Check your spam folder too.')}
                </Typography>}
                <Resend key={pending.sentAt} since={pending.sentAt} busy={busy} onClick={() => void submit('resend')} />
            </Box>}
            {!code && (!creating || invited) && <Box sx={{ borderTop: `1px solid ${rule}`, pt: 1, display: 'grid' }}>
                <Button type="button" disabled={busy} onClick={() => change(legacy ? 'email' : 'legacy')}>
                    {legacy ? tr('Voltar ao e-mail', 'Back to email') : tr('Já tenho usuário e senha', 'I have a username and password')}
                </Button>
            </Box>}
        </Stack>
    </>
}
