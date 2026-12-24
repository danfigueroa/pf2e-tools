// Gera os modelos de e-mail do Supabase Auth (`supabase/templates/`) com a moldura de `api/_lib/mail.js`. O projeto
// hospedado não os lê do repositório: depois de gerar, cole cada um no painel (Authentication → Email Templates).
//
//   node scripts/build-mail-templates.mjs
import { writeFileSync } from 'node:fs'
import { mailButton, mailLayout, mailParagraph as p } from '../api/_lib/mail.js'

const both = (pt, en) => `{{ if eq .Data.language "pt" }}${pt}{{ else }}${en}{{ end }}`
const MAILS = {
    confirmation: { type: 'signup',
        pt: ['Confirme seu e-mail', 'Falta um toque para abrir a sua conta no Dice Lair.', 'Confirmar e-mail', 'O link vale por uma hora. Se não foi você, ignore esta mensagem.'],
        en: ['Confirm your email', 'One tap left to open your Dice Lair account.', 'Confirm email', 'The link works for one hour. If this was not you, ignore this message.'] },
    recovery: { type: 'recovery',
        pt: ['Crie uma senha nova', 'Recebemos um pedido para trocar a senha da sua conta.', 'Criar senha nova', 'O link vale por uma hora. Se não foi você, ignore esta mensagem: a senha continua a mesma.'],
        en: ['Set a new password', 'We received a request to change your account password.', 'Set new password', 'The link works for one hour. If this was not you, ignore this message: your password stays the same.'] },
    email_change: { type: 'email_change',
        pt: ['Confirme a troca de e-mail', 'A conta vai passar de {{ .Email }} para {{ .NewEmail }}. O link chega aos dois endereços, e é preciso abrir os dois.', 'Confirmar troca', 'Se não foi você, não abra o link e troque a sua senha.'],
        en: ['Confirm the email change', 'The account will move from {{ .Email }} to {{ .NewEmail }}. Both addresses get a link, and both must be opened.', 'Confirm change', 'If this was not you, do not open the link and change your password.'] },
}
for (const [name, { type, pt, en }] of Object.entries(MAILS)) {
    const url = `{{ .SiteURL }}/confirmar?type=${type}&token_hash={{ .TokenHash }}`
    const body = ([, intro, label, note], fallback) => [p(intro), mailButton(label, url, fallback), p(note)].join('\n')
    writeFileSync(new URL(`../supabase/templates/${name}.html`, import.meta.url), mailLayout({
        title: both(pt[0], en[0]), origin: '{{ .SiteURL }}',
        body: both(`\n${body(pt, 'Se o botão não funcionar, abra este endereço:')}\n`, `\n${body(en, 'If the button does not work, open this address:')}\n`),
    }))
}
console.log(`${Object.keys(MAILS).length} modelos gerados.`)
