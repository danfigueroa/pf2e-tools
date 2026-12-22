// Dados dos antecedentes que o catálogo não estrutura, conferidos na AON (ver `background.ts`, que os aplica).
import { tr } from '../../../i18n'
import type { InnateGrant, RuleElement } from '../rules/types'

export const featUuid = (name: string) => `Compendium.pf2e.feats-srd.Item.${name}`
const pick = (flag: string, values: string[]): RuleElement => ({ key: 'ChoiceSet', flag, choices: values.map((value) => ({ value, label: loreLabel(value) })) })
export const FLAG = /\{item\|flags\.system\.rulesselections\.([a-z0-9_]+)(?:\.([a-z]+))?\}/i
export const loreLabel = (slug: string) => slug.split('-').map((w) => (w === 'of' ? w : w.charAt(0).toUpperCase() + w.slice(1))).join(' ')
const trains = (flag: string): RuleElement => ({ key: 'ActiveEffectLike', mode: 'upgrade', path: `system.skills.{item|flags.system.rulesSelections.${flag}}.rank`, value: 1 })
const PLANES = ['air', 'earth', 'fire', 'metal', 'water', 'wood']
const planeLores = PLANES.map((p) => `plane-of-${p}-lore`)

export interface Extra {
    /** Quantos Saberes ele deixa à escolha livre (`lore-background`). */
    lores?: number
    skills?: string[]; feats?: string[]; clear?: boolean; rules?: RuleElement[]; innate?: InnateGrant[]; note?: string
    /** Idiomas a mais, à escolha. */
    languages?: number
    /** O Saber que acompanha a opção escolhida. */
    loreBy?: Record<string, string> }
/** O que o texto da AON dá e o catálogo não estrutura, pelo id da AON. `clear`: a entrada daqui já cobre o Saber que ele deixou em aviso. */
export const EXTRA: Record<string, Extra> = {
    // Saber fixo, um entre dois ou três, ou livre, que o catálogo deixou só em aviso. Player Core pp. 86–87 (Guard, Noble); Player Core 2
    // pp. 50–51 (Pilgrim, Squire); Guns & Gears Remastered pg. 123; Agents of Edgewatch Player's Guide pp. 6–9; Rage of Elements pp. 44–45;
    // Rival Academies pp. 22–23; Pathfinder Society Year 4 Rule Updates; Hell's Destiny Player's Guide pp. 8–9; Sky King's Tomb Player's Guide pg. 12.
    ...Object.fromEntries(Object.entries({
        427: ['legal', 'warfare'], 435: ['genealogy', 'heraldry'], 460: ['heraldry', 'warfare'], 274: ['engineering', 'mining'], 48: ['darklands', 'desert', 'jungle'],
        163: ['guild', 'heraldry', 'mercantile'], 190: ['legal', 'underworld'], 192: ['labor', 'underworld'], 193: ['sailing', 'hunting'], 198: ['gladiatorial', 'genealogy'],
        354: ['genie', 'sarenrae'], 383: PLANES.map((p) => `plane-of-${p}`), 385: PLANES.map((p) => `plane-of-${p}`), 389: ['accounting', 'underworld'],
        643: ['cheliax', 'legal'], 645: ['devil', 'hellknight'], 644: ['sailing', 'warfare'], 689: ['netherworld', 'nidal'],
    }).map(([id, lores]) => [`background-${id}`, { clear: true, rules: [pick('lore', lores.map((l) => `${l}-lore`)), trains('lore')] }])),
    ...Object.fromEntries(Object.entries({
        352: ['society', 'Legal Lore'], 654: ['religion', 'Azlant Lore'], 351: ['thievery', 'Underworld Lore'], 350: ['crafting', 'Engineering Lore'],
        208: ['crafting', 'Mining Lore', 'Engineering Lore'], 390: ['Cave Lore'], 220: ['Axis Lore', 'Gladiatorial Lore', 'Goka Lore'],
    }).map(([id, skills]) => [`background-${id}`, { clear: true, skills }])),
    ...Object.fromEntries([191, 226, 279, 353, 355, 454, 483, 486, 491, 492, 493, 494, 495, 496, 497, 498, 499].map((id) => [`background-${id}`, { clear: true, lores: 1 }])),
    'background-196': { clear: true, lores: 1, languages: 1 }, 'background-245': { clear: true, lores: 3 }, // Secrets of Magic pg. 31
    'background-404': { skills: [] }, // Rusthenge pg. 61: a perícia é só a escolhida
    'background-479': { skills: ['Cooking Lore'], rules: [pick('skill', ['crafting', 'society']), trains('skill')] }, // Tian Xia Character Guide pg. 11
    // Hell's Destiny Player's Guide pg. 8: o talento segue a perícia escolhida.
    'background-641': { clear: true, feats: [], rules: [pick('lore', ['cheliax-lore', 'engineering-lore']), trains('lore')] },
    // Child of Notoriety (Sky King's Tomb Player's Guide pg. 12) e Brevic Noble (Kingmaker Adventure Path pg. 12): o Saber segue a escolha.
    'background-387': { loreBy: { diplomacy: 'genealogy', intimidation: 'underworld' } },
    'background-338': { loreBy: { garess: 'architecture', lebeda: 'mercantile', lodovka: 'fishing', medvyed: 'hunting', orlovsky: 'brevoy', surtova: 'politics' } },
    'background-66': { feats: ['Terrain Stalker'] }, // World Guide pg. 46
    'background-153': { feats: ['Combat Climber'] }, 'background-155': { feats: ['Arcane Sense'] }, 'background-156': { feats: ['Recognize Spell'] }, // Organized Play Foundation
    'background-159': { feats: ['Group Coercion'] },
    'background-161': { clear: true, feats: ['Cat Fall'], rules: [pick('lore', ['elemental-lords-lore', ...planeLores]), trains('lore')] },
    // Sally Guard Neophyte (Agents of Edgewatch Player's Guide pg. 8): "trained in the Nature skill and your choice of Hunting Lore or Stabling Lore".
    'background-197': { skills: ['nature'], rules: [pick('lore', ['hunting-lore', 'stabling-lore']), trains('lore')],
        note: tr('você começa com um cavalo de montaria, meia-armadura, espada longa e lança de má qualidade (shoddy); adicione-os no Equipamento.', 'you start with a riding horse and shoddy half plate, longsword and lance; add them in Equipment.') },
    'background-265': { feats: ['Battle Medicine'] }, 'background-272': { feats: ['Terrain Stalker'] }, // Guns & Gears Remastered pp. 47 e 122
    // Scion of Slayers (Book of the Dead pg. 16) e Tyrant Witness (Knights of Lastwall pg. 73): disrupt undead, hoje vitality lash.
    'background-307': { innate: [{ uses: 0, cantrip: true, tradition: 'divine', attribute: 'int', spells: ['spell-1744'] }] },
    'background-317': { innate: [{ uses: 0, cantrip: true, tradition: 'divine', spells: ['spell-1744'] }] },
    'background-328': { innate: [{ uses: 1, tradition: 'divine', spells: ['spell-1445'] }], note: tr('augury é uma vez por semana, e não por dia (Travel Guide pg. 122).', 'augury is once per week, not per day (Travel Guide pg. 122).') },
    'background-330': { lores: 1, innate: [{ uses: 1, tradition: 'occult', spells: ['spell-1566'] }] },
    'background-339': { feats: ['Haughty Obstinacy'] }, // Kingmaker Adventure Path pg. 12
    // Gold Falls Regular (Pathfinder Society Year 4 Rule Updates): o catálogo traz Acrobatics no lugar de Performance.
    'background-356': { skills: ['performance'], feats: ['Impressive Performance'], rules: [pick('lore', ['cooking-lore', 'volcano-lore']), trains('lore')] },
    'background-372': { innate: [{ uses: 0, choose: 1, cantrip: true, tradition: 'occult', list: { tradition: 'occult', cantrip: true } }] }, // Pathfinder #192 pg. 67
    // Concordance Researcher (Rage of Elements pg. 44): "trained in four of the following".
    'background-382': { rules: [1, 2, 3, 4].flatMap((n) => [pick(`lore${n}`, planeLores), trains(`lore${n}`)]) },
    'background-384': { rules: [pick('plane', PLANES)] }, // ver `PLANE_CANTRIPS`
    'background-388': { feats: ['Multilingual'] }, // Sky King's Tomb Player's Guide pg. 12
    'background-391': { skills: ['occultism', 'Dwarven Pantheon Lore'] },
    'background-392': { skills: ['Dwarf Lore'], rules: [{ key: 'ChoiceSet', flag: 'skill', choices: [
        { value: { feat: featUuid('Impressive Performance'), skill: 'performance' } }, { value: { feat: featUuid('Dubious Knowledge'), skill: 'society' } }] },
    { ...trains('skill'), path: 'system.skills.{item|flags.system.rulesSelections.skill.skill}.rank' }, { key: 'GrantItem', uuid: '{item|flags.system.rulesSelections.skill.feat}' }] },
    'background-464': { innate: [{ uses: 0, cantrip: true, tradition: 'divine', spells: ['spell-1549'] }] }, // Player Core 2 pg. 52
    'background-469': { feats: ['Diehard', 'Additional Lore'], note: tr('o Additional Lore é para Boneyard Lore (Player Core 2 pg. 53).', 'the Additional Lore is for Boneyard Lore (Player Core 2 pg. 53).') },
    'background-485': { lores: 2, note: tr('longe do rival você tem o Diehard, que não entra na lista de talentos (Tian Xia Character Guide pg. 12).', 'away from your rival you have Diehard, which isn\'t added to the feat list (Tian Xia Character Guide pg. 12).') },
    'background-488': { skills: ['athletics', 'Kaiju Lore'], rules: [{ key: 'ChoiceSet', flag: 'feat', choices: { itemType: 'feat', filter: ['item:category:skill', 'item:level:1'] } }],
        note: tr('o talento de perícia à escolha tem de ser de Atletismo (Tian Xia Character Guide pg. 13).', 'the skill feat of your choice must be an Athletics one (Tian Xia Character Guide pg. 13).') },
    'background-504': { feats: ['No Cause for Alarm'] }, // Wardens of Wildwood Player's Guide pg. 8
    'background-516': { clear: true, skills: ['society', 'Orc Pantheon Lore'] }, // Triumph of the Tusk Player's Guide pg. 10
    'background-530': { innate: [{ uses: 0, cantrip: true, tradition: 'arcane', spells: ['spell-2008'] }] }, // Shades of Blood Player's Guide pg. 10
    'background-707': { innate: [{ uses: 1, tradition: 'occult', spells: ['spell-1653'] }] }, // Feybound pg. 89
}
/** Elementally Infused (Rage of Elements pg. 45): o Saber do plano e o truque primal de cada um. */
export const PLANE_CANTRIPS: Record<string, string> = { air: 'spell-1994', earth: 'spell-2021', fire: 'spell-1565', metal: 'spell-1375', water: 'spell-2031', wood: 'spell-1409' }
/**
 * O signo e a magia dele: [atributo, magia, usos por dia (0 = à vontade), "w" = por semana]. Sign Bound (Travel Guide pg. 122, oculta, com
 * os nomes Remaster das magias) e Zodiac Bound (Tian Xia Character Guide pg. 13, divina).
 */
type Sign = [string, string, 0 | 1, 'w'?]
export const SIGNS: Record<string, { tradition: string; signs: Record<string, Sign> }> = {
    'background-332': { tradition: 'occult', signs: {
        'The Thrush': ['dex', 'spell-1528', 0], 'The Lantern Bearer': ['wis', 'spell-1585', 0], 'The Newlyweds': ['cha', 'spell-1463', 1], 'The Bridge': ['con', 'spell-1517', 1, 'w'],
        'The Daughter': ['cha', 'spell-1549', 0], 'The Rider': ['str', 'spell-1594', 1, 'w'], 'The Patriarch': ['str', 'spell-1582', 0], 'The Wagon': ['con', 'spell-1711', 1, 'w'],
        'The Pack': ['dex', 'spell-1680', 1, 'w'], 'The Mother': ['wis', 'spell-1469', 1, 'w'], 'The Star Gazer': ['int', 'spell-1709', 1, 'w'], 'The Stranger': ['cha', 'spell-1598', 0],
        'The Follower': ['int', 'spell-1689', 0] } },
    'background-490': { tradition: 'divine', signs: {
        'The Underworld Dragon': ['int', 'spell-1565', 0], 'The Swordswoman': ['dex', 'spell-1994', 0], 'The Sea Dragon': ['con', 'spell-1755', 1, 'w'], 'The Swallow': ['dex', 'spell-1580', 1],
        'The Ox': ['str', 'spell-1442', 1], 'The Sovereign Dragon': ['cha', 'spell-1470', 1], 'The Ogre': ['str', 'spell-1524', 1], 'The Forest Dragon': ['wis', 'spell-1713', 0],
        'The Blossom': ['cha', 'spell-1500', 1], 'The Dog': ['con', 'spell-1469', 1, 'w'], 'The Sky Dragon': ['int', 'spell-1451', 1], 'The Archer': ['dex', 'spell-1709', 1] } },
}
