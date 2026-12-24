// O que já está configurado para os e-mails de conta: DNS do remetente, domínio no Resend, Supabase Auth e modelos. Só leitura.
//
//   node --env-file=.env scripts/check-mail.mjs [--domain mail.exemplo.com] [--send]
//
// `--send` manda um e-mail de verdade para `delivered@resend.dev`, a caixa de teste do Resend. Nunca imprime a chave.
import { execFileSync } from 'node:child_process'
import { resolveMx, resolveTxt } from 'node:dns/promises'

const args = process.argv.slice(2)
const env = process.env
const from = env.MAIL_FROM?.match(/@([^>\s]+)/)?.[1]
const domain = args.includes('--domain') ? args[args.indexOf('--domain') + 1] : from
let missing = 0
const line = (ok, name, hint = '') => { if (!ok) missing += 1; console.log(`  ${ok ? 'ok   ' : 'FALTA'} ${name}${!ok && hint ? ` — ${hint}` : ''}`) }
const txt = async (host) => (await resolveTxt(host).catch(() => [])).map((r) => r.join(''))

console.log('Servidor (.env deste computador; a Vercel tem as dela)')
for (const name of ['RESEND_API_KEY', 'MAIL_FROM', 'APP_ORIGIN']) line(!!env[name], name)

console.log(`DNS de ${domain ?? '(sem domínio: use --domain)'}`)
if (domain) {
    line((await txt(`resend._domainkey.${domain}`)).some((t) => t.includes('p=')), 'DKIM', `TXT resend._domainkey.${domain}`)
    line((await txt(`send.${domain}`)).some((t) => t.startsWith('v=spf1')), 'SPF', `TXT send.${domain}`)
    line((await resolveMx(`send.${domain}`).catch(() => [])).length > 0, 'MX de retorno', `MX send.${domain}`)
    const root = domain.split('.').slice(-2).join('.')
    line([...await txt(`_dmarc.${domain}`), ...await txt(`_dmarc.${root}`)].some((t) => t.startsWith('v=DMARC1')), 'DMARC', `TXT _dmarc.${root}`)
}

if (env.RESEND_API_KEY) {
    console.log('Resend')
    const res = await fetch('https://api.resend.com/domains', { headers: { Authorization: `Bearer ${env.RESEND_API_KEY}` } })
    // A chave certa para a Vercel só envia, e o Resend responde 401 a ela aqui: não é defeito.
    if (res.ok) line((await res.json()).data?.some((d) => d.name === domain && d.status === 'verified'), 'domínio verificado')
    else console.log(`  --    a chave não lista domínios (${res.status}); normal na chave só de envio`)
}

console.log('Supabase Auth')
const auth = await (await fetch(`${env.SUPABASE_URL}/auth/v1/settings`, { headers: { apikey: env.VITE_SUPABASE_PUBLISHABLE_KEY } })).json()
line(auth.mailer_autoconfirm === false, 'confirmação de e-mail exigida')
console.log(`  --    cadastro direto no Supabase: ${auth.disable_signup ? 'fechado' : 'ABERTO (feche até o corte)'}`)
const bot = await (await fetch(`${env.SUPABASE_URL}/auth/v1/token?grant_type=password`, {
    method: 'POST', headers: { apikey: env.VITE_SUPABASE_PUBLISHABLE_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'teste-inexistente@covil.local', password: 'sem-captcha' }),
})).json()
console.log(`  --    proteção contra robôs: ${bot.error_code === 'captcha_failed' ? 'ligada' : 'DESLIGADA (Attack Protection)'}`)
console.log(`  --    Google: ${auth.external?.google ? 'ligado' : 'desligado'}`)
console.log('  --    SMTP, Site URL e modelos só aparecem no painel: confira lá')

console.log('Modelos')
execFileSync('node', [new URL('./build-mail-templates.mjs', import.meta.url).pathname])
line(!execFileSync('git', ['status', '--short', 'supabase/templates'], { encoding: 'utf8' }).trim(), 'iguais ao gerador e commitados')

if (args.includes('--send')) {
    const { sendMail } = await import('../api/_lib/mail.js')
    await sendMail({ to: 'delivered@resend.dev', subject: 'Dice Lair: teste', paragraphs: ['Teste de envio.'] })
        .then(() => line(true, 'envio aceito pelo Resend'), (e) => line(false, 'envio', e.message))
}
console.log(missing ? `\nFaltam ${missing}.` : '\nTudo pronto.')
process.exit(missing ? 1 : 0)
