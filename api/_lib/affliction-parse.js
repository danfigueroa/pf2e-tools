// Parse de aflições (venenos, doenças, maldições) do índice da AON.
//
// O índice já traz o essencial estruturado — `stage`, `saving_throw`,
// `onset_raw`, `duration_raw` —, então aqui não há scraping de prosa: só a
// leitura dos campos e a extração do que está DENTRO do texto de cada estágio
// (condições, valor e duração).
//
// A armadilha que define o arquivo: **só a primeira ocorrência de uma condição
// vira link**. No Giant Centipede Venom o estágio 2 traz
// `[fatigued](/Conditions.aspx?ID=15)` e o estágio 3 traz `clumsy 1, and
// fatigued`, cru. Casar por link perderia metade das condições, então o casamento
// é por TEXTO contra a lista canônica de `character-viewer/conditions.ts`.

// A leitura dos estágios vem de `src/modules/initiative-tracker/stageParse.ts` pelo pacote do motor: a ficha do monstro usa a mesma.
import { cleanAon as clean, parseStages } from './combat-engine.gen.js'

/**
 * "DC 17 Fortitude" → { dc: 17, save: 'fortitude' }
 *
 * O campo varia mais do que parece: aparece invertido ("Fortitude DC 22"), sem
 * a salvaguarda ("DC 20"), sem a CD ("Fortitude (DC equals that of the drug)")
 * e com marcadores de template. O que não der para ler vira `null` em vez de
 * número inventado — o GM confere na hora.
 */
export function parseSavingThrow(raw) {
  const text = clean(raw)
  if (!text) return { dc: null, save: null, raw: null }
  const dc = /DC\s*(\d+)/i.exec(text)
  const save = /\b(fortitude|reflex|will)\b/i.exec(text)
  return {
    dc: dc ? parseInt(dc[1], 10) : null,
    save: save ? save[1].toLowerCase() : null,
    raw: text,
  }
}

/** Entradas pré-Remaster apontam para a versão nova por `remaster_id`. */
const isLegacy = (s) =>
  (Array.isArray(s?.remaster_id) && s.remaster_id.length > 0)
  || (Array.isArray(s?.remaster_name) && s.remaster_name.length > 0)

const AON_BASE = 'https://2e.aonprd.com'

/**
 * @returns {object|null} aflição normalizada, ou `null` se o documento não tem
 *   estágio nenhum — sem estágios não é aflição rastreável.
 */
export function normalizeAffliction(hit) {
  const s = hit?._source
  if (!s?.name || !Array.isArray(s.stage) || s.stage.length === 0) return null

  const traits = Array.isArray(s.trait) ? s.trait : []
  const url = String(s.url || '')

  return {
    name: s.name,
    category: s.category || null,
    level: Number.isFinite(s.level) ? s.level : null,
    ...parseSavingThrow(s.saving_throw),
    // Virulento muda a regra de recuperação (ver applySave em afflictions.ts).
    virulent: traits.some((t) => /virulent/i.test(t)),
    traits,
    onsetRaw: s.onset_raw ? clean(s.onset_raw) : null,
    maxDurationRaw: s.duration_raw ? clean(s.duration_raw) : null,
    stages: parseStages(s.stage),
    source: s.primary_source || null,
    url: url.startsWith('http') ? url : AON_BASE + url,
  }
}

export { isLegacy }
