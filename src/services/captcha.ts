// Cloudflare Turnstile, o CAPTCHA que o Supabase Auth confere. Sem `VITE_TURNSTILE_SITE_KEY` não carrega nada e o token
// é `undefined`. O token vale UMA vez, então cada tentativa pede outro (`captchaToken`), inclusive depois de um erro.

interface Turnstile {
    render: (el: HTMLElement, options: Record<string, unknown>) => string
    execute: (id: string) => void
    reset: (id: string) => void
    remove: (id: string) => void
}

const SITE_KEY = (import.meta.env ?? {}).VITE_TURNSTILE_SITE_KEY as string | undefined
const SCRIPT = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'
// Folga para quem precisa resolver o desafio à mão.
const TIMEOUT_MS = 120_000

export const captchaEnabled = Boolean(SITE_KEY)

let script: Promise<Turnstile> | null = null
let widget: { api: Turnstile; id: string } | null = null
let ready: Promise<void> | null = null
let settle: ((token: string | null) => void) | null = null

function load(): Promise<Turnstile> {
    script ??= new Promise<Turnstile>((resolve, reject) => {
        const tag = document.createElement('script')
        tag.src = SCRIPT
        tag.async = true
        tag.onload = () => {
            const api = (window as { turnstile?: Turnstile }).turnstile
            if (api) resolve(api)
            else reject(new Error('turnstile'))
        }
        tag.onerror = () => { tag.remove(); reject(new Error('turnstile')) }
        document.head.append(tag)
    }).catch((error) => { script = null; throw error })
    return script
}

/** Desenha o widget no elemento (quase sempre invisível). Devolve a limpeza. */
export function mountCaptcha(el: HTMLElement, theme: 'light' | 'dark', language: string): () => void {
    if (!SITE_KEY) return () => {}
    let gone = false
    ready = load().then((api) => {
        if (gone) return
        const done = (token: string | null) => { settle?.(token); settle = null }
        const id = api.render(el, {
            sitekey: SITE_KEY, theme, language, execution: 'execute', appearance: 'interaction-only', size: 'flexible',
            callback: (token: string) => done(token),
            'error-callback': () => { done(null); return true },
            'timeout-callback': () => done(null),
        })
        widget = { api, id }
    })
    ready.catch(() => { /* `captchaToken` devolve o erro a quem pediu. */ })
    return () => {
        gone = true
        settle?.(null)
        settle = null
        if (widget) widget.api.remove(widget.id)
        widget = null
        ready = null
    }
}

/** Um token novo; `undefined` sem CAPTCHA configurado; `null` quando o desafio falhou. */
export async function captchaToken(): Promise<string | undefined | null> {
    if (!SITE_KEY) return undefined
    try { await ready } catch { return null }
    if (!widget) return null
    const { api, id } = widget
    settle?.(null)
    return new Promise((resolve) => {
        const timer = window.setTimeout(() => { settle = null; resolve(null) }, TIMEOUT_MS)
        settle = (token) => { window.clearTimeout(timer); resolve(token) }
        api.reset(id)
        api.execute(id)
    })
}
