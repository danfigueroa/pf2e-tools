// E-mail enviado por nós (Resend, por `fetch`): só o "Adicionar e-mail" da conta antiga. Confirmação de cadastro e
// senha esquecida saem do próprio Supabase Auth (SMTP e modelos em supabase/templates/, gerados da mesma moldura).
//
// O endereço do link vem de `APP_ORIGIN`, nunca do pedido: um `Host` forjado mandaria o token para outro site.

export function mailConfig() {
    const key = process.env.RESEND_API_KEY
    const from = process.env.MAIL_FROM
    if (!key || !from || !process.env.APP_ORIGIN) return null
    try {
        const origin = new URL(process.env.APP_ORIGIN)
        if (origin.protocol !== 'https:' && !['localhost', '127.0.0.1'].includes(origin.hostname)) return null
        return { key, from, origin: origin.origin }
    } catch {
        return null
    }
}

const escape = (text) => String(text).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)

const FONT = "font-family:'Segoe UI',Helvetica,Arial,sans-serif"

/** Botão com o endereço por extenso embaixo: há cliente de e-mail que não abre o botão. `url` já escapada. */
export const mailButton = (label, url, fallback) => `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:24px 0"><tr><td bgcolor="#1f3d2b" style="border-radius:8px"><a href="${url}" style="display:inline-block;padding:14px 26px;${FONT};font-size:16px;font-weight:bold;color:#ffffff;text-decoration:none">${label}</a></td></tr></table>
<p style="margin:0 0 16px;font-size:13px;line-height:1.5;color:#6b5d4d">${fallback}<br><a href="${url}" style="color:#1f3d2b;word-break:break-all">${url}</a></p>`

export const mailParagraph = (text) => `<p style="margin:0 0 16px;font-size:16px;line-height:1.55">${text}</p>`

/**
 * A moldura de todos os e-mails. Tabelas e estilo na linha, porque o Outlook ignora o resto; a marca também em texto,
 * porque muita caixa de entrada bloqueia imagem. `scripts/build-mail-templates.mjs` a usa nos modelos do Supabase.
 */
export const mailLayout = ({ title, body, origin }) => `<!DOCTYPE html>
<html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"></head>
<body style="margin:0;padding:0;background:#ece3d0">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="#ece3d0"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#fbf6ea;border-radius:12px;overflow:hidden">
<tr><td bgcolor="#14291d" style="padding:18px 24px;border-bottom:3px solid #b8923a">
<table role="presentation" cellpadding="0" cellspacing="0"><tr><td><img src="${origin}/icon-192.png" width="40" height="40" alt="" style="display:block;border:0;border-radius:8px"></td>
<td style="padding-left:12px;font-family:Georgia,serif;font-size:20px;font-weight:bold;letter-spacing:1px;color:#f3e7c9">DICE LAIR</td></tr></table></td></tr>
<tr><td style="padding:28px 24px 12px;${FONT};color:#2b2118">
<h1 style="margin:0 0 16px;font-family:Georgia,serif;font-size:22px;line-height:1.3;color:#1f3d2b">${title}</h1>
${body}
</td></tr>
<tr><td style="padding:16px 24px 22px;border-top:1px solid #ddcfb2;${FONT};font-size:12px;color:#6b5d4d">Dice Lair · <a href="${origin}" style="color:#6b5d4d">${origin}</a></td></tr>
</table></td></tr></table></body></html>
`

/** Manda um e-mail simples: parágrafos e, opcionalmente, um botão. Falha vira exceção (sem o endereço na mensagem). */
export async function sendMail({ to, subject, paragraphs, button }) {
    const cfg = mailConfig()
    if (!cfg) throw new Error('E-mail não configurado')
    const [first, ...rest] = paragraphs.map((p) => mailParagraph(escape(p)))
    const html = mailLayout({
        title: escape(subject), origin: escape(cfg.origin),
        body: [first, button ? mailButton(escape(button.label), escape(button.url), escape(button.fallback)) : '', ...rest].filter(Boolean).join('\n'),
    })
    const text = [...paragraphs, button ? `${button.label}: ${button.url}` : '', `Dice Lair · ${cfg.origin}`].filter(Boolean).join('\n\n')
    const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { Authorization: `Bearer ${cfg.key}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ from: cfg.from, to: [to], subject, html, text }),
        signal: AbortSignal.timeout(8000),
    })
    if (!res.ok) throw new Error(`Resend respondeu ${res.status}`)
}
