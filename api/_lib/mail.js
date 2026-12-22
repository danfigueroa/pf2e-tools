// E-mail enviado por nós (Resend, por `fetch`): só o "Adicionar e-mail" da conta antiga. Confirmação de cadastro e
// senha esquecida saem do próprio Supabase Auth (SMTP e modelos em supabase/templates/).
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

/** Manda um e-mail simples: parágrafos e, opcionalmente, um botão. Falha vira exceção (sem o endereço na mensagem). */
export async function sendMail({ to, subject, paragraphs, button }) {
    const cfg = mailConfig()
    if (!cfg) throw new Error('E-mail não configurado')
    const html = `<div style="font-family:Georgia,serif;max-width:480px;margin:auto;padding:24px;color:#2b2118">
<h1 style="font-size:20px;color:#1f3d2b">${escape(subject)}</h1>
${paragraphs.map((p) => `<p style="line-height:1.5">${escape(p)}</p>`).join('\n')}
${button ? `<p><a href="${escape(button.url)}" style="display:inline-block;background:#1f3d2b;color:#ffffff;padding:12px 20px;border-radius:6px;text-decoration:none">${escape(button.label)}</a></p>` : ''}
<p style="font-size:12px;color:#6b5d4d">Dice Lair · ${escape(cfg.origin)}</p></div>`
    const text = [...paragraphs, button ? `${button.label}: ${button.url}` : '', `Dice Lair · ${cfg.origin}`].filter(Boolean).join('\n\n')
    const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { Authorization: `Bearer ${cfg.key}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ from: cfg.from, to: [to], subject, html, text }),
        signal: AbortSignal.timeout(8000),
    })
    if (!res.ok) throw new Error(`Resend respondeu ${res.status}`)
}
