import { lookupPublished, type PublishedSheet } from '../../services/sheets'
import { charSlugFromName } from './charId'
import { currentMesa } from '../../services/mesa'
import { tr } from '../../i18n'

export interface CharacterPreset {
    /** Rótulo curto dos cards e botões — e o nome do combatente na Iniciativa. */
    name: string
    /**
     * O nome como o Pathbuilder exporta (`build.name`). É dele que sai o slug
     * do estado da mesa (`charSlugFromName`), então é por ele que a Iniciativa
     * sabe quem já está no combate — o `name` curto daria outro slug.
     */
    sheetName: string
    class: string
    level: number
    /** Arquivo fixo de `public/characters/`; vazio na ficha que só existe publicada (Criador ou importação). */
    filename: string
    /** Slug da ficha publicada, quando não sai do nome (fichas do Criador). */
    slug?: string
}

/** Chave estável do personagem nas listas (arquivo fixo ou slug publicado). */
export const presetKey = (p: CharacterPreset) => p.filename || `slug:${p.slug ?? charSlugFromName(p.sheetName)}`

/**
 * Os personagens fixos de cada mesa (`services/mesa.ts`). Trocar de mesa
 * recarrega a página, então `CAMPAIGN_PRESETS` já é a lista da mesa aberta e
 * quem a lê (Ficha Virtual, Iniciativa, Transformação, painel do mapa) não
 * precisa saber de mesa nenhuma.
 */
export const PRESETS_BY_MESA: Record<string, CharacterPreset[]> = {
  'casa-do-gordo': [
    { name: 'Brukuthur', sheetName: 'Brukuthur, The Barbarian Android', class: tr('Bárbaro', 'Barbarian'),     level: 10, filename: 'brukuthur10.json'           },
    { name: 'Ceros',     sheetName: 'Cerosqualhanthallas',              class: tr('Patrulheiro', 'Ranger'), level: 10, filename: 'cerosqualhanthallas10.json' },
    { name: 'Eldarion',  sheetName: 'Eldarion',                         class: tr('Ladino', 'Rogue'),      level: 10, filename: 'eldarion10.json'            },
    { name: 'Ghan Buri', sheetName: 'Ghan Buri',                        class: tr('Guerreiro', 'Fighter'),   level: 10, filename: 'ghanburi10.json'            },
    { name: 'Nathaniel', sheetName: 'Nathaniel o Magus',                class: 'Magus',       level: 10, filename: 'nathaniel10.json'           },
    { name: 'Thalos',    sheetName: 'Thalos Alba',                      class: tr('Psíquico', 'Psychic'),    level: 10, filename: 'thalos10.json'              },
  ],
  // Os outros JSONs ainda vão chegar; até lá, também as fichas publicadas pela mesa.
  'arton-1515': [
    { name: 'Loki',    sheetName: 'Loki',              class: 'Magus',        level: 7, filename: 'loki7.json'    },
    { name: 'Miranda', sheetName: 'Miranda Stormblade', class: tr('Investigadora', 'Investigator'), level: 7, filename: 'miranda7.json' },
    { name: 'Hearts Folly', sheetName: 'Hearts folly', class: tr('Monge', 'Monk'), level: 7, filename: 'heartsfolly7.json' },
    { name: 'Woyd', sheetName: 'Woyd', class: tr('Clérigo', 'Cleric'), level: 7, filename: 'woyd7.json' },
  ],
}

export const CAMPAIGN_PRESETS: CharacterPreset[] = PRESETS_BY_MESA[currentMesa.id] ?? []

/**
 * O JSON do personagem da campanha: a versão PUBLICADA pela mesa, se alguém já
 * publicou (level-up, item novo), senão o arquivo fixo de `public/characters/`.
 * Os três módulos que listam os presets carregam por aqui, para nenhum deles
 * ficar mostrando o personagem do nível anterior.
 */
export async function loadPresetJson(preset: CharacterPreset): Promise<{ json: unknown; published: PublishedSheet | null }> {
    const { sheet: published, absent } = await lookupPublished(preset.slug ?? charSlugFromName(preset.sheetName))
    if (published) return { json: published.json, published }
    // O banco disse que não está na mesa (foi retirada): o arquivo fixo não a traz de volta.
    if (absent || !preset.filename) throw new Error(tr(`Ficha de ${preset.name} não publicada`, `${preset.name}'s sheet isn't published`))
    const res = await fetch(`/characters/${preset.filename}`)
    if (!res.ok) throw new Error(tr(`Falha ao carregar ${preset.filename}`, `Failed to load ${preset.filename}`))
    return { json: await res.json(), published: null }
}
