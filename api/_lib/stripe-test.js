// Integração exclusiva da sandbox. A chave da Stripe e os preços nunca vêm do cliente.
import Stripe from 'stripe'
import { publicAccounts } from './saas.js'
import { supabase } from './supabase.js'

const fail = (status, error) => ({ status, body: { error } })
const planKeys = { monthly: 'STRIPE_PRICE_MONTHLY', quarterly: 'STRIPE_PRICE_QUARTERLY', annual: 'STRIPE_PRICE_ANNUAL' }
function config() {
    const key = process.env.STRIPE_TEST_SECRET_KEY ?? ''
    if (!publicAccounts() || process.env.STRIPE_TEST_ENABLED !== '1' || process.env.VERCEL_ENV === 'production' || !key.startsWith('sk_test_')) return null
    const origin = new URL(process.env.APP_ORIGIN)
    if (origin.protocol !== 'https:' && !['localhost','127.0.0.1'].includes(origin.hostname)) return null
    const prices = Object.fromEntries(Object.entries(planKeys).map(([plan, env]) => [plan, process.env[env]]))
    if (!process.env.STRIPE_TEST_WEBHOOK_SECRET || Object.values(prices).some(p => !p?.startsWith('price_')) || new Set(Object.values(prices)).size !== 3) return null
    return { stripe: new Stripe(key, { timeout: 8000, maxNetworkRetries: 1 }), prices, back: origin.origin + '/conta' }
}
const check = ({ data, error }) => { if (error) throw error; return data }

export async function billingLink(access, body) {
    const cfg = config()
    if (!cfg) return fail(503, 'Cobrança de teste indisponível')
    const { stripe, prices, back } = cfg
    const db = supabase()
    const id = access.userId
    const row = check(await db.from('account_access').select('stripe_customer').eq('user_id', id).single())
    let customer = row.stripe_customer
    if (body.action === 'subscription-portal') {
        if (!customer) return fail(409, 'Nenhuma assinatura para gerenciar')
        const session = await stripe.billingPortal.sessions.create({ customer, return_url: back })
        return { status: 200, body: { url: session.url } }
    }
    if (!Object.hasOwn(prices, body.plan)) return fail(400, 'Plano inválido')
    if (access.account.active) return fail(409, 'Sua conta já tem acesso')
    const reserve = check(await db.rpc('reserve_test_checkout', { p_user: id, p_plan: body.plan }))
    if (!reserve) return fail(409, 'Já existe uma tentativa de assinatura')
    if (!customer) {
        const created = await stripe.customers.create({ metadata: { account_id: id } }, { idempotencyKey: 'covil-customer-' + id })
        check(await db.from('account_access').update({ stripe_customer: created.id }).eq('user_id', id).is('stripe_customer', null))
        customer = check(await db.from('account_access').select('stripe_customer').eq('user_id', id).single()).stripe_customer
    }
    const subscriptions = await stripe.subscriptions.list({ customer, status: 'all', limit: 100 })
    if (subscriptions.data.some(s => !['canceled','incomplete_expired'].includes(s.status))) return fail(409, 'Gerencie a assinatura existente no portal')
    const session = await stripe.checkout.sessions.create({
        mode: 'subscription', customer, payment_method_types: ['card'], line_items: [{ price: prices[body.plan], quantity: 1 }],
        success_url: back, cancel_url: back, expires_at: reserve.until,
    }, { idempotencyKey: reserve.key })
    return { status: 200, body: { url: session.url } }
}

/** Cancela na hora o que estiver vivo (exclusão de conta). `false` = não deu para garantir. */
export async function cancelSubscriptions(customer) {
    const cfg = config()
    if (!cfg) return false
    try {
        for await (const sub of cfg.stripe.subscriptions.list({ customer, status: 'all', limit: 100 })) {
            if (!['canceled', 'incomplete_expired'].includes(sub.status)) await cfg.stripe.subscriptions.cancel(sub.id)
        }
        return true
    } catch (error) {
        console.error('[stripe-test] Cancelamento na exclusão:', error.message)
        return false
    }
}

// Cada entrega relê a Stripe. A revisão impede que uma leitura mais antiga termine por último.
async function reconcile(db, cfg, customer) {
    const row = check(await db.from('account_access').select('user_id,revision').eq('stripe_customer', customer).maybeSingle())
    if (!row) return
    const subs = await cfg.stripe.subscriptions.list({ customer, status: 'active', limit: 100, expand: ['data.latest_invoice'] })
    let until = 0, plan = null
    for (const sub of subs.data) {
        if (sub.livemode || sub.latest_invoice?.status !== 'paid') continue
        for (const item of sub.items.data) {
            const match = Object.keys(cfg.prices).find(p => cfg.prices[p] === item.price.id)
            if (match && item.current_period_end > until) { until = item.current_period_end; plan = match }
        }
    }
    const changed = check(await db.from('account_access').update({
        paid_until: until ? new Date(until * 1000).toISOString() : null, plan, revision: row.revision + 1,
    }).eq('user_id', row.user_id).eq('revision', row.revision).select('revision'))
    if (!changed.length) throw new Error('Concurrent subscription reconciliation')
}

export async function stripeWebhook(req) {
    const cfg = config()
    if (!cfg || req.method !== 'POST') return { status: 404, body: {} }
    const pieces = []
    let size = 0
    for await (const chunk of req) {
        size += chunk.length
        if (size > 512 * 1024) return { status: 413, body: {} }
        pieces.push(Buffer.from(chunk))
    }
    let event
    try {
        event = cfg.stripe.webhooks.constructEvent(Buffer.concat(pieces), req.headers['stripe-signature'], process.env.STRIPE_TEST_WEBHOOK_SECRET)
    } catch { return { status: 400, body: {} } }
    if (event.livemode) return { status: 400, body: {} }
    try {
        const db = supabase()
        const settings = check(await db.from('saas_settings').select('billing_test').single())
        if (!settings.billing_test) return { status: 503, body: {} }
        if (event.type.startsWith('customer.subscription.') || ['invoice.paid','invoice.payment_failed'].includes(event.type)) {
            await reconcile(db, cfg, event.data.object.customer)
        }
        return { status: 200, body: { received: true } }
    } catch {
        console.error('[stripe-test] Reconciliar novamente', event.id)
        return { status: 503, body: {} }
    }
}

/** Receita para o painel da plataforma, lida da Stripe (valores em centavos, por moeda). Só a sandbox, por ora. */
export async function revenueSummary() {
    const cfg = config()
    if (!cfg) return { available: false }
    const since = Math.floor(Date.now() / 1000) - 30 * 86400
    const currencies = {}
    const of = (c) => (currencies[c] ??= { total: 0, last30: 0, invoices: 0, mrr: 0 })
    const LIMIT = 2000
    let invoices = 0, subscriptions = 0
    for await (const inv of cfg.stripe.invoices.list({ status: 'paid', limit: 100 })) {
        if (inv.livemode) continue
        const t = of(inv.currency)
        t.total += inv.amount_paid
        t.invoices += 1
        if (inv.created >= since) t.last30 += inv.amount_paid
        if (++invoices >= LIMIT) break
    }
    // Receita recorrente mensal: cada assinatura ativa vale o preço dividido pelos meses do intervalo.
    for await (const sub of cfg.stripe.subscriptions.list({ status: 'active', limit: 100 })) {
        if (sub.livemode) continue
        for (const item of sub.items.data) {
            const price = item.price
            const months = price.recurring?.interval === 'year' ? 12 * price.recurring.interval_count
                : price.recurring?.interval === 'month' ? price.recurring.interval_count : null
            if (months && price.unit_amount != null) of(price.currency).mrr += (price.unit_amount * (item.quantity ?? 1)) / months
        }
        if (++subscriptions >= LIMIT) break
    }
    return { available: true, mode: 'test', currencies, activeSubscriptions: subscriptions, truncated: invoices >= LIMIT || subscriptions >= LIMIT }
}
