// A rolagem do jogador resolvida na hora, sem depender da tela do mestre: o servidor sabe a CA, as salvaguardas e os PV
// (`combat-engine.gen.js`, a mesma regra da Iniciativa), escreve o veredito na rolagem e aplica o dano na MESMA
// transação que a publica (`add_combat_roll`). A mesa recebe pelo canal a rolagem já com o resultado.
//
// Tudo ou nada: o que pede decisão de alguém não é aplicado e segue para "Conferir" na Iniciativa.

import { randomInt } from 'node:crypto'
import { supabase } from './supabase.js'
import { readEncounter } from './encounter-store.js'
import { readCharacterSlices } from './table-store.js'
import { readSheet } from './sheet-store.js'
import { resolveCreatures } from './creature-core.js'
import { resolveAfflictions } from './affliction-core.js'

const engine = () => import('./combat-engine.gen.js')
const TRIES = 4

/** Salvaguardas que o encontro antigo não guardou, só dos alvos: da ficha publicada ou da criatura de mesmo nome e nível. */
const creatures = new Map()
async function fillsFor(mesa, targets, m) {
  const out = {}
  await Promise.all(targets.filter((c) => m.needsFill(c)).map(async (c) => {
    try {
      if (c.kind === 'pc') {
        const sheet = await readSheet(mesa, c.slug)
        if (sheet?.json) out[c.id] = m.pcFill(sheet.json, c)
        return
      }
      const key = `${c.aonName}|${c.level}`
      if (!creatures.has(key)) {
        const { results } = await resolveCreatures(c.aonName, 6)
        creatures.set(key, results.find((r) => r.name === c.aonName && r.level === c.level) ?? null)
      }
      const found = creatures.get(key)
      if (found) out[c.id] = m.npcFill(found)
    } catch (error) {
      console.error('combat fill', error?.message)
    }
  }))
  return out
}

/** A CD e os estágios do veneno na arma, pelo nome: o que a ficha diz deles não é confiável. Sem ele, o Golpe vale e o mestre confere. */
const poisons = new Map()
async function poisonFor(link) {
  const name = link.poison?.name.toLowerCase()
  if (!name) return null
  if (!poisons.has(name)) {
    try {
      const { results } = await resolveAfflictions(link.poison.name, 10)
      const found = results.find((r) => r.name.toLowerCase() === name)
      if (!found) return null
      poisons.set(name, found)
    } catch (error) {
      console.error('combat poison', error?.message)
      return null
    }
  }
  return poisons.get(name)
}

/**
 * Publica a rolagem já resolvida. Devolve `{ rev, roll }`, ou null se ela não tem o que resolver (quem chama publica do
 * jeito de sempre). `map` = a linha do encontro ('' = sem mapa).
 */
export async function publishResolved(mesa, roll, map, userId) {
  const db = supabase()
  if (!db) return null
  const m = await engine()
  const link = roll.targeting ?? roll.versus
  // Cada dado (salvaguarda, dano do veneno) é sorteado UMA vez: repetir por conflito não rola de novo.
  const dice = new Map()
  const die = (id, faces = 20) => { if (!dice.has(id)) dice.set(id, randomInt(1, faces + 1)); return dice.get(id) }
  const poison = await poisonFor(link)
  let fills
  for (let i = 0; i < TRIES; i++) {
    const row = await readEncounter(mesa, map)
    const list = Array.isArray(row?.state?.combatants) ? row.state.combatants : []
    // As outras criaturas de um crítico (Shock, grupo Axe) também perdem PV.
    const involved = [...link.ids, ...(link.crits ?? []).flatMap((c) => c.ids ?? [])]
    const targets = list.filter((c) => involved.includes(c?.id))
    fills ??= await fillsFor(mesa, targets, m)
    const slugs = targets.flatMap((c) => (c.kind === 'pc' && c.slug ? [c.slug] : []))
    const slices = await readCharacterSlices(mesa, slugs, m.PC_FIELDS)
    const { verdict, impacts } = m.resolveRoll({ roll, encounter: row?.state, slices, fills, die, poison })
    if (!verdict) return null
    const resolved = { ...roll, verdict }
    if (!verdict.auto) return { roll: resolved }
    const { data, error } = await db.rpc('add_combat_roll', {
      p_mesa: mesa, p_user: userId, p_roll: resolved, p_map: map, p_impacts: impacts,
    })
    // Deadlock entre rolagens simultâneas: o banco desfez esta por inteiro, e repetir com os mesmos dados é seguro.
    if (error?.code === '40P01') continue
    if (error) throw error
    if (data?.status === 'applied') return { roll: resolved, rev: Number(data.seq) }
    // Os PV mudaram entre a leitura e a gravação: relê e refaz a conta, com os mesmos dados.
    if (data?.status !== 'conflict') return null
  }
  return null
}
