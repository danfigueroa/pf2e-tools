import { catalogAllowed, publicAccounts } from './_lib/saas.js'
// Busca genérica na AON. Dois modos:
//
//   ?name=       → descrição de item/habilidade, TRADUZIDA (comportamento legado)
//   ?affliction= → venenos e doenças com estágios, SEM tradução
//   ?spells=1    → lista de magias por tradição e rank, SEM tradução
//   ?traitRules=a|b → as regras dos traços das armas (em lote, cacheadas no banco), SEM tradução
//   ?rule=       → a regra de um termo (condição, habilidade, traço, magia), SEM tradução
//   ?items=a|b   → traços dos itens do inventário (consumível? cura?), SEM tradução
//   ?shields=a|b → bônus, Dureza, PV e BT dos escudos, SEM tradução
//   ?gear=a|b    → traços das armas e penalidade das armaduras (rolagens), SEM tradução
//   ?rules=<lista>&v=<versão> → pacote do catálogo do Criador (reserva do Storage); ?rules=search&q= → busca no catálogo
//
// O modo de aflição mora aqui porque o plano Hobby da Vercel permite 12 funções
// serverless por deploy e `api/*.js` já está em 12 — arquivo novo passaria do
// limite e o deploy falharia DEPOIS do build, como já aconteceu uma vez. Quando
// precisar de mais espaço, o caminho é fundir os pares singular/plural
// (feat/feats, spell/spells…) num arquivo só por método.
//
// Aflição não é traduzida pela mesma razão de `creature-core.js`: o índice já
// traz tudo estruturado e traduzir a cada tecla estoura o rate limit.
import { resolveSpecial } from './_lib/feat-core.js'
import { resolveAfflictions } from './_lib/affliction-core.js'
import { resolveSpellList } from './_lib/spell-list-core.js'
import { resolveRule, resolveTraitRules } from './_lib/rule-core.js'
import { resolveItemTraits } from './_lib/item-traits-core.js'
import { resolveShields } from './_lib/shield-core.js'
import { resolveGear } from './_lib/gear-core.js'
import { hasTranslationKey } from './_lib/aon.js'
import { apiLang } from './_lib/i18n.js'
import { resolveRulesRequest } from './_lib/rules-core.js'

export default async function handler(req, res) {
  // CORS
  res.setHeader('Access-Control-Allow-Origin', '*')
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS')
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization')

  if (req.method === 'OPTIONS') {
    return res.status(200).end()
  }
  if (!await catalogAllowed(req, res)) return
  const lang = apiLang(req, res)

  // Modo catálogo do Criador: o pacote da lista (reserva do Storage) ou a busca pelo nome, do nosso banco.
  if (req.query?.rules) {
    try {
      const { status, body, cache } = await resolveRulesRequest({
        rules: String(req.query.rules), v: req.query.v, q: req.query.q, limit: req.query.limit,
      })
      if (cache && !publicAccounts()) res.setHeader('Cache-Control', cache)
      return res.status(status).json(body)
    } catch (error) {
      console.error('Rules API error:', error)
      return res.status(500).json({ error: 'Erro ao buscar regras' })
    }
  }

  // Modo aflição: lista de venenos/doenças com estágios.
  const affliction = req.query?.affliction ? String(req.query.affliction).trim() : ''
  if (affliction) {
    try {
      return res.status(200).json(await resolveAfflictions(affliction, parseInt(req.query.limit, 10) || 10))
    } catch (error) {
      console.error('Affliction API error:', error)
      return res.status(500).json({ error: 'Erro ao buscar aflição' })
    }
  }

  // Modo regras de traço em lote (?traitRules=a|b): as regras dos traços das armas, já no banco.
  const traitRules = req.query?.traitRules ? String(req.query.traitRules) : ''
  if (traitRules) {
    try {
      return res.status(200).json({ rules: await resolveTraitRules(traitRules.split('|'), lang) })
    } catch (error) {
      console.error('Trait rules API error:', error)
      return res.status(500).json({ error: 'Erro ao buscar regras' })
    }
  }

  // Modo regra: o texto de um termo, em inglês, para a caixinha da ficha.
  const rule = req.query?.rule ? String(req.query.rule).trim() : ''
  if (rule) {
    try {
      const entry = await resolveRule(rule, req.query.kind ? String(req.query.kind) : null)
      if (!entry) return res.status(404).json({ error: 'Regra não encontrada' })
      return res.status(200).json(entry)
    } catch (error) {
      console.error('Rule API error:', error)
      return res.status(500).json({ error: 'Erro ao buscar regra' })
    }
  }

  // Modo traços de item: quais itens do inventário são consumíveis, e a cura.
  const items = req.query?.items ? String(req.query.items) : ''
  if (items) {
    try {
      return res.status(200).json({ items: await resolveItemTraits(items.split('|')) })
    } catch (error) {
      console.error('Item traits API error:', error)
      return res.status(500).json({ error: 'Erro ao buscar itens' })
    }
  }

  // Modo equipamento: traços de arma e penalidade de armadura, para as rolagens.
  const gear = req.query?.gear ? String(req.query.gear) : ''
  if (gear) {
    try {
      return res.status(200).json({ gear: await resolveGear(gear.split('|')) })
    } catch (error) {
      console.error('Gear API error:', error)
      return res.status(500).json({ error: 'Erro ao buscar equipamento' })
    }
  }

  // Modo escudo: os números do Bloqueio com Escudo, que o Pathbuilder não exporta.
  const shields = req.query?.shields ? String(req.query.shields) : ''
  if (shields) {
    try {
      return res.status(200).json({ shields: await resolveShields(shields.split('|')) })
    } catch (error) {
      console.error('Shields API error:', error)
      return res.status(500).json({ error: 'Erro ao buscar escudos' })
    }
  }

  // Modo lista de magias: escolher as magias de um monstro no escalar monstro.
  if (req.query?.spells) {
    try {
      const num = (key) => {
        const n = parseInt(req.query[key], 10)
        return Number.isFinite(n) ? n : null
      }
      return res.status(200).json(await resolveSpellList(
        req.query.q ? String(req.query.q) : '',
        parseInt(req.query.limit, 10) || 20,
        {
          tradition: req.query.tradition ? String(req.query.tradition) : null,
          maxRank: num('maxRank'),
          minRank: num('minRank'),
          kind: req.query.kind ? String(req.query.kind) : 'spell',
          offset: num('offset') ?? 0,
        },
      ))
    } catch (error) {
      console.error('Spell list API error:', error)
      return res.status(500).json({ error: 'Erro ao buscar magias' })
    }
  }

  const { name } = req.query

  if (!name) {
    return res.status(400).json({ error: 'Nome é obrigatório' })
  }

  try {
    const entry = await resolveSpecial(name, lang === 'en' ? false : hasTranslationKey(), lang)
    if (!entry.description) {
      return res.status(404).json({ error: 'Item não encontrado' })
    }
    return res.status(200).json(entry)
  } catch (error) {
    console.error('Search API error:', error)
    return res.status(500).json({ error: 'Erro ao buscar item' })
  }
}
