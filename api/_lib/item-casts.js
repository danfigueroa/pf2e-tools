// Magias que um item conjura, lidas do texto da AON ("**Activate—Personal Legend** … You cast
// [_heroism_](/Spells.aspx?ID=1555) on yourself"). Serve ao botão de conjurar do Inventário e à lista
// "Magias de itens" da aba Magias.
//
// A AON não estrutura isto: a entrada é a FAMÍLIA inteira (base, Greater, Major) num documento, com as
// ativações na base e só a diferença nos degraus de cima. Aqui valem a base e os degraus até o que o
// personagem tem, em ordem, e o degrau de cima troca o rank do que já existia.
//
// Conservador: só entra a magia LIGADA (link de Spells.aspx) numa frase que diz que ela é conjurada.
// "Counteract", "as if you had cast" e "when you cast" citam magia sem conjurar.

import { isStaff, staffForTier } from './staff-parse.js'

const LINK_RE = /_?\[_?([^\]]+?)_?\]\(\/Spells\.aspx\?ID=(\d+)\)_?/g
const RANK_RE = /(\d+)(?:st|nd|rd|th)[\s‑–-]*(?:rank|level)/i
const CASTS_RE = /\b(?:casts?|choose(?= *_*$)|casting|gains? the (?:effects?|benefits?) of|gain the effects?|targeted by|affected by|effects? of)\b/i
const NOT_CASTING_RE = /\b(?:counteract|counters?|dispel an|extant|benefiting from|as if|instead of|end(?:s|ing)? the|saving throw against|(?:when|whenever|if|after|each time|while|once) you(?:'ve|’ve| have)? cast|(?:last|next) action|similar to|treat|works? like|functions? like)\b/i
const SELF_RE = /\b(?:on (?:yourself|you|the wearer)|(?:you|wearer) (?:gains?|are|is)|you(?:'|’)re|gains? the effects?)\b/i

const COUNT = { once: 1, one: 1, twice: 2, two: 2, three: 3, four: 4, five: 5 }

const norm = (s) => String(s || '').toLowerCase().replace(/[’‘]/g, "'").replace(/[_*]/g, '').replace(/\s+/g, ' ').trim()
/** "Greater Hero's Plate" e "Hero's Plate (Greater)" são o mesmo degrau. */
const nameKey = (s) => norm(s).replace(/[^a-z0-9' ]/g, ' ').split(/\s+/).filter(Boolean).sort().join(' ')

/** "once per day, plus overcharge" → { count: 1, per: 'day' }. Sem frequência = à vontade. */
export function parseFrequency(text) {
  const t = norm(text)
  const m = t.match(/\b(once|twice|one|two|three|four|five|\d+)\s*(?:times?\s*)?(?:per|a|an|every|each)\s+(?:(\d+)\s+)?(round|minute|hour|day|week|month|year)s?/)
  if (!m) return null
  return { count: COUNT[m[1]] ?? (Number(m[1]) || 1), per: `${m[2] && m[2] !== '1' ? `${m[2]} ` : ''}${m[3]}`, each: /\b(?:for each|per spell|each once|per bead)\b/.test(t) }
}

function sections(markdown) {
  const heads = [...markdown.matchAll(/<title\s*([^>]*?)>\s*([\s\S]*?)\s*<\/title>/gi)]
  if (heads.length === 0) return [{ name: '', level: null, tier: false, body: markdown }]
  return heads.map((h, i) => ({
    name: h[2].replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/[*_]/g, '').trim(),
    level: Number(/right\s*=\s*"[^"]*?Item\s+(-?\d+)/i.exec(h[1])?.[1] ?? NaN),
    tier: Number(/level\s*=\s*"(\d)"/i.exec(h[1])?.[1] ?? 1) >= 2,
    body: markdown.slice(h.index + h[0].length, heads[i + 1]?.index ?? markdown.length),
  }))
}

/** A base e os degraus até o que o personagem tem. */
function ownedSections(markdown, name, itemLevel) {
  const all = sections(markdown)
  const tiers = all.filter((s) => s.tier && !Number.isNaN(s.level))
  const mine = tiers.find((s) => nameKey(s.name) === nameKey(name)) ?? tiers.find((s) => s.level === itemLevel) ?? tiers[0]
  return [all[0], ...tiers.filter((s) => s === mine || s.level < mine.level).sort((a, b) => a.level - b.level)]
}

const dcOf = (text) => {
  const m = /\bDC\s+(\d{2})\b/.exec(text) ?? /\bDC (?:is|of|increases to|becomes)\s+(\d{2})\b/i.exec(text)
  return m ? Number(m[1]) : null
}
const attackOf = (text) => {
  const m = /spell attack (?:roll|modifier|bonus)[^.]{0,40}?\+(\d+)/i.exec(text) ?? /\+(\d+)[^.]{0,20}spell attack/i.exec(text)
  return m ? Number(m[1]) : null
}

/** Frases do texto; o "." dentro do link (`Spells.aspx`) não separa nada. */
const sentences = (text) => text.replace(/<br\s*\/?>/g, ' ').split(/(?<=[.!?]['"’”_)]*)\s+(?=[A-Z_[])/)

function castsIn(text, named) {
  const out = []
  for (const sentence of sentences(text)) {
    let casting = false
    let from = 0
    // "one of the following spells at 9th level (DC 41): x, y, or z": o rank vale para a lista.
    const listed = /following spells? at (?=\d)|depends on/i.test(sentence) ? RANK_RE.exec(sentence) : null
    for (const m of sentence.matchAll(LINK_RE)) {
      const before = sentence.slice(from, m.index)
      const lead = sentence.slice(0, m.index)
      casting = (casting || CASTS_RE.test(before)) && !NOT_CASTING_RE.test(lead)
      from = m.index + m[0].length
      if (!casting) continue
      const after = sentence.slice(from).split('](')[0]
      const rank = RANK_RE.exec(before.slice(-60)) ?? listed ?? /^[^.;[]{0,60}?\b(?:as an?|at|heightened to)\s+(\d+)(?:st|nd|rd|th)/i.exec(after)
        ?? RANK_RE.exec(named) // "Wand of Crackling Lightning (4th-Rank Spell)"
      out.push({ spell: m[1].replace(/[_*]/g, '').trim(), id: Number(m[2]), rank: rank ? Number(rank[1]) : null, dc: dcOf(sentence), attack: attackOf(sentence), self: SELF_RE.test(sentence) })
    }
  }
  return out
}

/** As conjurações do item, ainda com o nome e o id que o texto traz (`nameCasts` troca pelos canônicos). */
export function parseItemCasts(source, name) {
  const markdown = String(source?.markdown || '')
  if (!markdown.includes('/Spells.aspx')) return []

  if (isStaff(source)) {
    const ids = new Map([...markdown.matchAll(LINK_RE)].map((m) => [norm(m[1]), Number(m[2])]))
    return (staffForTier(source, name)?.ranks ?? []).flatMap(({ rank, spells }) => spells.map((s) => (
      { spell: s.name, id: ids.get(norm(s.name)) ?? null, rank: rank || null, dc: null, attack: null, self: false, label: null, actions: null, castASpell: true, count: null, per: null, use: 'staff', charges: rank }
    )))
  }

  const found = new Map()
  let itemDc = null
  let itemAttack = null
  let index = 0
  for (const section of ownedSections(markdown, name, source.level)) {
    const [prose, ...blocks] = `\n${section.body}`.split(/(?<!<row>)(?=\*\*Activate\b)/)
    itemDc = dcOf(prose.replace(/\([^)]*\)/g, '')) ?? itemDc
    itemAttack = attackOf(prose) ?? itemAttack

    // O degrau de cima só diz o que mudou: "_heroism_ is heightened to 6th-rank", "4th-rank _invisibility_".
    if (section.tier) for (const sentence of sentences(prose)) for (const [key, cast] of found) {
      const plain = norm(sentence.replace(/\]\([^)]*\)/g, '').replace(/\[/g, ''))
      if (!plain.includes(norm(cast.spell))) continue
      const at = plain.indexOf(norm(cast.spell))
      const rank = RANK_RE.exec(plain.slice(Math.max(0, at - 25), at)) ?? /(\d+)(?:st|nd|rd|th)/.exec(plain.slice(at, at + norm(cast.spell).length + 45))
      if (rank) found.set(key, { ...cast, rank: Number(rank[1]) })
    }

    // Conjuração fora de ativação: "The cloak allows you to cast figment as an occult innate cantrip".
    for (const sentence of sentences(prose)) {
      if (!/\b(?:can|allows? (?:you|the \w+) to|ability to) cast\b/i.test(sentence)) continue
      const f = parseFrequency(sentence)
      for (const c of castsIn(sentence, name)) {
        found.set(norm(c.spell), { ...c, label: null, actions: null, castASpell: true, count: f?.count ?? null, per: f?.per ?? null, use: `p${norm(c.spell).slice(0, 24)}`, charges: null })
      }
    }

    // Poção não tem ativação escrita: "Upon drinking it, you gain the effects of 2nd-rank invisibility".
    if (!section.tier && (source.trait ?? []).some((t) => norm(t) === 'consumable')) {
      for (const c of castsIn(prose, name).filter((x) => x.self)) {
        found.set(norm(c.spell), { ...c, label: null, actions: null, castASpell: false, count: null, per: null, use: 'drink', charges: null })
      }
    }

    for (const block of blocks) {
      // O bloco acaba no parágrafo; a lista `<ul>` que o segue ainda é dele.
      const text = block.split(/\n\s*\n|<column|<title/)[0]
      const effect = text.split(/\*\*Effect\*\*/)[1] ?? text.replace(/\*\*(?:Frequency|Trigger|Requirements)\*\*[^;]*;/g, '')
      const frequency = parseFrequency(/\*\*Frequency\*\*\s*([^;*]+)/.exec(text)?.[1])
      const label = /^\*\*Activate\s*[—–-]\s*([^*]+)\*\*/.exec(text)?.[1].trim() ?? null
      const actions = /<actions string="([^"]*)"/.exec(text)?.[1].trim() || null
      index += 1
      for (const c of castsIn(effect, name)) {
        const key = norm(c.spell)
        const kept = found.get(key)
        found.set(key, {
          ...c, rank: c.rank ?? kept?.rank ?? null, label, actions,
          castASpell: /Cast a Spell/i.test(text.split('**Effect**')[0]),
          count: frequency?.count ?? null, per: frequency?.per ?? null,
          use: frequency?.each ? `${index}.${key.slice(0, 24)}` : String(index), charges: null,
        })
      }
    }
  }
  return [...found.values()].map((c) => ({ ...c, dc: c.dc ?? itemDc, attack: c.attack ?? itemAttack }))
}

/**
 * Troca o nome do texto pelo canônico da AON (o do Remaster, quando há) e completa o rank com o da
 * magia. `lookup(ids)` devolve os documentos das magias por id. Truque fica sem rank: vale o automático.
 */
export async function nameCasts(items, lookup) {
  const ids = [...new Set(items.flatMap((i) => i.casts).map((c) => c.id).filter(Boolean))]
  if (ids.length === 0) return
  const first = await lookup(ids)
  const heirs = [...new Set([...first.values()].flatMap((s) => s.remaster_id ?? []).map((id) => Number(String(id).replace(/\D/g, ''))).filter((id) => id && !first.has(id)))]
  const second = heirs.length ? await lookup(heirs) : new Map()
  for (const item of items) {
    item.casts = item.casts.flatMap(({ id, ...c }) => {
      const old = first.get(id)
      if (!old) return []
      const heir = Number(String(old.remaster_id?.[0] ?? '').replace(/\D/g, ''))
      const spell = first.get(heir) ?? second.get(heir) ?? old
      const cantrip = (spell.trait ?? []).some((t) => norm(t) === 'cantrip')
      const rank = c.rank != null ? Math.min(10, Math.max(c.rank, cantrip ? 1 : spell.level ?? 1)) : cantrip ? null : spell.level ?? 1
      return [{ ...c, spell: spell.name, rank, cantrip }]
    })
  }
}
