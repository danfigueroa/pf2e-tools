import { catalogAllowed } from './_lib/saas.js'
import { clearCache } from './_lib/aon.js'

export const config = { api: { bodyParser: false } }

export default async function handler(req, res) {
  if (req.query?.stripe === '1') {
    const { stripeWebhook } = await import('./_lib/stripe-test.js')
    const out = await stripeWebhook(req)
    return res.status(out.status).json(out.body)
  }
  // CORS
  res.setHeader('Access-Control-Allow-Origin', '*')
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS')
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization')
  
  if (req.method === 'OPTIONS') {
    return res.status(200).end()
  }
  if (!await catalogAllowed(req, res, true)) return
  
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Método não permitido' })
  }
  
  clearCache()
  return res.status(200).json({ status: 'ok', message: 'Cache limpo' })
}

