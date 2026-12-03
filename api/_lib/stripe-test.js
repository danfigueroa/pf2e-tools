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
