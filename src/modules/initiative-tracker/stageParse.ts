// Os estágios de uma aflição lidos da prosa da AON: condições, valor e duração. Uma leitura só para a ficha do monstro e para o
// servidor, que a recebe em `combat-engine.gen.js` (rode `node scripts/build-engine.mjs` depois de mexer).
import type { AfflictionStage } from './afflictions'

/** Marcadores de template do AON: `<%CONDITIONS%N%%>sickened<%END>`. */
const stripTemplates = (text: unknown) =>
    String(text || '').replace(/<%[A-Z]+%\d*%*>([^<]*)<%END>/g, '$1')

const stripLinks = (text: string) =>
    String(text || '').replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')

export const cleanAon = (text: unknown) =>
    stripLinks(stripTemplates(text))
        .replace(/<[^>]*>/g, '')
        .replace(/[*_]/g, '')
        .replace(/\s+/g, ' ')
        .trim()

/**
 * Condições do catálogo, em inglês canônico. `flat-footed` é o nome pré-Remaster
 * de `off-guard` e ainda aparece nas entradas antigas do índice.
 */
const CONDITION_WORDS: ReadonlyArray<[string, string]> = [
    ['clumsy', 'clumsy'], ['enfeebled', 'enfeebled'], ['stupefied', 'stupefied'],
    ['drained', 'drained'], ['frightened', 'frightened'], ['sickened', 'sickened'],
    ['fatigued', 'fatigued'], ['off-guard', 'off-guard'], ['flat-footed', 'off-guard'],
    ['prone', 'prone'], ['fascinated', 'fascinated'], ['encumbered', 'encumbered'],
    ['blinded', 'blinded'], ['deafened', 'deafened'], ['dazzled', 'dazzled'],
    ['concealed', 'concealed'], ['immobilized', 'immobilized'], ['grabbed', 'grabbed'],
    ['restrained', 'restrained'], ['paralyzed', 'paralyzed'], ['petrified', 'petrified'],
    ['confused', 'confused'], ['controlled', 'controlled'], ['fleeing', 'fleeing'],
    ['slowed', 'slowed'], ['stunned', 'stunned'], ['quickened', 'quickened'],
    ['dying', 'dying'], ['wounded', 'wounded'], ['doomed', 'doomed'],
    ['unconscious', 'unconscious'], ['invisible', 'invisible'],
]

/** Rodadas por unidade. Só rodada cabe no rastreador de combate. */
const UNIT_ROUNDS: Record<string, number> = { round: 1 }

/**
 * "1d4 poison damage, clumsy 1, and fatigued (1 round)" →
 *   { conditions: [{id:'clumsy',value:1},{id:'fatigued'}], durationRounds: 1 }
 *
 * Duração em minuto, hora ou dia devolve `durationRounds: null`: 65% dos
 * estágios são assim, e fingir que cabem no relógio do combate seria pior do
 * que dizer que não cabem — o GM avança esses à mão.
 */
export function parseStage(raw: unknown): AfflictionStage {
    // O índice às vezes cola o estágio seguinte no fim deste (Achaekek's Kiss): somaria o dano dos dois.
    const text = cleanAon(raw).replace(/\)\s+Stage \d+\s.*$/, ')')

    // Depois da duração só vem regra à parte ("If the victim fails … paralyzed", no Curare): não é condição do estágio.
    const durationMatch = /\((\d+)\s*(round|minute|hour|day|week|month|year)s?\)/i.exec(text)
    const effect = durationMatch ? text.slice(0, durationMatch.index) : text
    const unit = durationMatch ? durationMatch[2].toLowerCase() : null
    const amount = durationMatch ? parseInt(durationMatch[1], 10) : null

    const conditions: AfflictionStage['conditions'] = []
    const seen = new Set<string>()
    for (const [word, id] of CONDITION_WORDS) {
        // `\b` não fecha em "off-guard"/"flat-footed" por causa do hífen, então a
        // borda direita é "não-letra".
        const re = new RegExp(`\\b${word}(?![a-z])\\s*(\\d+)?`, 'i')
        const m = re.exec(effect)
        if (!m || seen.has(id)) continue
        seen.add(id)
        conditions.push(m[1] ? { id, value: parseInt(m[1], 10) } : { id })
    }

    return {
        text,
        conditions,
        durationRounds: unit && UNIT_ROUNDS[unit] ? amount! * UNIT_ROUNDS[unit] : null,
        durationRaw: durationMatch ? `${amount} ${unit}${amount! > 1 ? 's' : ''}` : null,
    }
}

/** "As stage 1" (Black Smear) repete o estágio citado; com ressalva ("as stage 1 but the DC is 10"), só as condições dele. */
function repeatStage(done: AfflictionStage[], stage: AfflictionStage): AfflictionStage[] {
    const m = /^as stage (\d+)\b\s*(.*)$/i.exec(stage.text)
    const from = m && done[parseInt(m[1], 10) - 1]
    if (!from) return [...done, stage]
    const rest = m[2].replace(/^\([^)]*\)/, '').replace(/^\.$/, '')
    if (!rest) return [...done, stage.durationRaw ? { ...stage, text: from.text, conditions: from.conditions } : from]
    const own = stage.conditions.map((c) => c.id)
    return [...done, { ...stage, conditions: [...from.conditions.filter((c) => !own.includes(c.id)), ...stage.conditions] }]
}

/** Os estágios na ordem, com "as stage N" já resolvido. */
export const parseStages = (list: readonly unknown[]): AfflictionStage[] => list.map(parseStage).reduce(repeatStage, [])
