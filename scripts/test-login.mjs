// Login por senha dos roteiros `check-*` com o CAPTCHA do Supabase ligado. Basta importar.
//
// O Auth dispensa o CAPTCHA de quem usa a chave secreta. Aqui, só dentro do processo do teste, os pedidos de login por
// senha trocam a chave pública pela secreta. Todo o resto segue com a pública e o JWT da pessoa: trocar a chave do
// cliente inteiro faria os testes de permissão passarem por cima da RLS.
// Só para roteiros: nunca importe em `src/` nem em `api/`.
const base = process.env.SUPABASE_URL
const secret = process.env.SUPABASE_SECRET_KEY
const PATHS = ['/auth/v1/token?grant_type=password', '/auth/v1/signup']

/** Conta antiga tem senha de 6 letras, que o Auth não aceita mais em conta nova: ela entra já cifrada (bcrypt de 'antiga'). */
export const passwordFields = (password) => (password === 'antiga'
    ? { password_hash: '$2a$10$kL7T9Jo/aYhOy5ThBKNoJOfztPYoTDO70SdQK8JYvWql4eLkGqR0C' } : { password })

const plainFetch = globalThis.fetch
globalThis.fetch = (input, init) => {
    const url = String(input?.url ?? input)
    if (!base || !secret || !PATHS.some((path) => url.startsWith(base + path))) return plainFetch(input, init)
    const headers = new Headers(init?.headers)
    headers.set('apikey', secret)
    headers.set('Authorization', `Bearer ${secret}`)
    return plainFetch(input, { ...init, headers })
}
