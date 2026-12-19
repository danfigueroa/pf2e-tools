// O catálogo por nome atende fichas antigas do Pathbuilder, que não exporta assinaturas.
import { isAnimistApparitionCaster, type BuildInfo, type SpellCaster } from '../../pathbuilder/types'

interface SignatureEntry {
    /** Casa pelo nome do personagem (`build.name` em minúsculas). */
    matches: (name: string) => boolean
    /** Nome do bloco de conjuração em que valem. */
    caster: string
    spells: string[]
}

const SIGNATURE_SPELLS: SignatureEntry[] = [
    {
        matches: (name) => name.startsWith('thalos'),
        caster: 'Psychic',
        spells: ['Breathe Fire', 'Blazing Bolt', 'Fireball', 'Ice Storm', 'Howling Blizzard'],
    },
]

/** Magias de assinatura do bloco, ou lista vazia (preparado e inato não têm). */
export function signatureSpellsFor(build: BuildInfo, caster: SpellCaster): string[] {
    if (caster.spellcastingType !== 'spontaneous' || caster.innate) return []
    const published = publishedSignatures(build, caster)
    if (Array.isArray(published)) return published.map((spell) => spell.name)
    if (isAnimistApparitionCaster(build, caster)) {
        return [...new Set(caster.spells.filter((row) => row.spellLevel > 0 && row.spellLevel < 10).flatMap((row) => row.list))]
    }
    const name = (build.name || '').trim().toLowerCase()
    const entry = SIGNATURE_SPELLS.find((e) => e.caster === caster.name && e.matches(name))
    return entry ? entry.spells : []
}

function publishedSignatures(build: BuildInfo, caster: SpellCaster) {
    const i = build.spellCasters?.indexOf(caster) ?? -1
    return build.covil?.spellcasting?.[i]?.signatures
}

/** Ranks que a magia pode usar e o rank em que foi aprendida. */
export function signatureRanksFor(build: BuildInfo, caster: SpellCaster) {
    if (caster.spellcastingType !== 'spontaneous' || caster.innate) return []
    const published = publishedSignatures(build, caster)
    if (Array.isArray(published)) return published
    return signatureSpellsFor(build, caster).flatMap((name) => {
        const learnedRank = caster.spells.find((l) => l.spellLevel > 0 && l.list.includes(name))?.spellLevel
        if (learnedRank == null) return []
        const ranks = caster.perDay.flatMap((total, rank) => total > 0 && rank >= learnedRank ? [rank] : [])
        return [{ name, learnedRank, ranks }]
    })
}
