import { useState } from 'react'
import { Alert, Button, Stack, TextField, Typography } from '@mui/material'
import { tr } from '../../i18n'
import { signIn } from '../../services/auth'
import { getAuthClient } from '../../services/supabase'
import { LoginLayout } from './LoginLayout'

export function PublicLogin() {
    const [step, setStep] = useState<'email' | 'code' | 'legacy'>('email')
    const [identity, setIdentity] = useState('')
    const [secret, setSecret] = useState('')
    const [busy, setBusy] = useState(false)
    const [error, setError] = useState('')
    const change = (next: typeof step) => {
        setStep(next)
        setSecret('')
        setError('')
    }
    const submit = async () => {
        setBusy(true)
        setError('')
        try {
            if (step === 'legacy') {
                setError(await signIn(identity, secret) ?? '')
                return
            }
            const client = await getAuthClient()
            if (!client) throw new Error()
            const email = identity.trim().toLowerCase()
            if (step === 'email') {
                const result = await client.auth.signInWithOtp({ email, options: { shouldCreateUser: true } })
                if (result.error) throw result.error
                change('code')
            } else {
                const result = await client.auth.verifyOtp({ email, token: secret.trim(), type: 'email' })
                if (result.error || !result.data.session) throw new Error()
                window.location.reload()
            }
        } catch {
            setError(step === 'code' ? tr('Código inválido ou expirado. Confira a mensagem ou solicite outro código.', 'Invalid or expired code. Check your email or request a new code.')
                : tr('Não foi possível entrar agora. Aguarde um instante e tente novamente.', 'Unable to sign in right now. Wait a moment and try again.'))
        } finally { setBusy(false) }
    }

    return <LoginLayout><Stack component="form" spacing={2} onSubmit={e => { e.preventDefault(); if (!busy) void submit() }}>
        <Typography variant="h4" component="h2">{tr('Entre no Dice Lair', 'Enter the Dice Lair')}</Typography>
        <Typography>{step === 'code' ? tr(`Digite o código enviado para ${identity}.`, `Enter the code sent to ${identity}.`)
            : step === 'legacy' ? tr('Use o usuário e a senha da sua conta original.', 'Use your original account username and password.')
            : tr('Use seu e-mail para entrar ou criar sua conta. Depois você pode criar uma mesa ou aceitar um convite.', 'Use your email to sign in or create an account. Then create a table or accept an invite.')}</Typography>
        {step !== 'code' && <TextField required label={step === 'legacy' ? tr('Usuário ou e-mail', 'Username or email') : tr('E-mail', 'Email')}
            type={step === 'legacy' ? 'text' : 'email'} autoComplete={step === 'legacy' ? 'username' : 'email'}
            value={identity} onChange={e => setIdentity(e.target.value)} />}
        {step !== 'email' && <TextField required label={step === 'code' ? tr('Código do e-mail', 'Email code') : tr('Senha', 'Password')}
            type={step === 'code' ? 'text' : 'password'} autoComplete={step === 'code' ? 'one-time-code' : 'current-password'}
            value={secret} onChange={e => setSecret(e.target.value)} />}
        {error && <Alert severity="error">{error}</Alert>}
        <Button variant="contained" type="submit" disabled={busy}>{step === 'email' ? tr('Enviar código', 'Send code') : tr('Entrar', 'Sign in')}</Button>
        <Button disabled={busy} onClick={() => { if (step !== 'code') setIdentity(''); change(step === 'email' ? 'legacy' : 'email') }}>
            {step === 'email' ? tr('Já tenho usuário e senha', 'I have a username and password') : tr('Voltar ao e-mail', 'Back to email')}
        </Button>
    </Stack></LoginLayout>
}
