// Regras do Bard que o catálogo não estrutura (Player Core pp. 94–107; Howl of the Wild pg. 65; Feybound pp. 36–37).
import { tr } from '../../../i18n'

/** As musas publicadas: lista fechada, para o pré-requisito de musa reprovar em vez de ficar para conferir. */
export const MUSES = ['enigma', 'maestro', 'polymath', 'warrior', 'zoophonia', 'trickster']

/**
 * "your 1st-level muse grants you a specific 1st-level bard feat and adds a spell to your repertoire" (Player Core pg. 94): Sure
 * Strike, Soothe, Phantasmal Minion e Fear (pg. 98), Summon Animal (Howl of the Wild pg. 65) e Biting Words (Feybound pg. 36).
 * Soma às da tabela. A musa legada chega aqui já trocada pela do Remaster.
 */
export const MUSE_SPELLS: Record<string, string> = {
    'muse-5': 'spell:spell-1709', 'muse-6': 'spell:spell-1678', 'muse-7': 'spell:spell-1631',
    'muse-8': 'spell:spell-1524', 'muse-9': 'spell:spell-1694', 'muse-10': 'spell:spell-2636',
}

/**
 * Multifarious Muse (Player Core pg. 101): "Choose a type of muse other than that of your own. You gain a 1st-level feat that requires
 * that muse". Cada musa tem um só, o mesmo que ela concede, então a segunda escolha do Foundry não é pedida.
 */
export const MULTIFARIOUS = new Set(['feat:feat-4585', 'feat:feat-187'])
export const MARTIAL_PERFORMANCE = 'feat:feat-4576'

/** Versatile Performance (Player Core pg. 101): Performance vale por estas nos pré-requisitos dos talentos de perícia. */
export const PERFORMANCE_FOR = new Set(['deception', 'diplomacy', 'intimidation'])

/** Ultimate Polymath (Player Core pg. 107): "All of the spells in your repertoire are signature spells for you". */
export const ALL_SIGNATURE = 'feat:feat-4641'

/** Faceless Trickster (Feybound pg. 37): Pest Form e Animal Form no repertório, assinaturas além das escolhidas. */
export const FACELESS_TRICKSTER = 'feat:feat-9565'
export const FACELESS_SPELLS = [{ id: 'spell:spell-1626', rank: 1 }, { id: 'spell:spell-1440', rank: 2 }]

/** Efeitos que o Criador não calcula, no aviso do talento. */
export const BARD_NOTES: Record<string, string> = {
    'feat:feat-4583': tr('o livro de magias ocultas e a magia do dia (a mais no repertório, ou uma assinatura a mais) não entram no Criador; anote-os (Player Core pg. 101).',
        'the book of occult spells and the daily spell (added to your repertoire, or an extra signature spell) are not in the Builder; note them (Player Core pg. 101).'),
    'feat:feat-4636': tr('as magias de outras tradições entram no livro do Esoteric Polymath, que não está no Criador; anote-as (Player Core pg. 107).',
        'spells from other traditions go in the Esoteric Polymath book, which is not in the Builder; note them (Player Core pg. 107).'),
    'feat:feat-4605': tr('perícia destreinada soma o seu nível como bônus de proficiência; os números de perícia não incluem isso, então some-o em jogo (Player Core pg. 104).',
        'untrained skills add your level as a proficiency bonus; the skill numbers do not include it, so add it in play (Player Core pg. 104).'),
    'feat:feat-4631': tr('uma vez por dia, lança uma magia sem gastar espaço, menos do seu rank mais alto; a conta de magias por dia não muda (Player Core pg. 107).',
        'once per day, you cast a spell without a slot, except at your highest rank; spells per day do not change (Player Core pg. 107).'),
    'feat:feat-4635': tr('você fica acelerado (quickened) para sempre, com a ação extra só para truques de composição de uma ação; a Ficha não marca isso (Player Core pg. 107).',
        'you are permanently quickened, with the extra action only for 1-action composition cantrips; the sheet does not track it (Player Core pg. 107).'),
    'feat:feat-4044': tr('na postura, resistência 5 (metade do nível a partir do 12º) a água, fogo, negativo ou frio, à sua escolha; ela não entra nas resistências (Impossible Lands pg. 126).',
        'in the stance, resistance 5 (half your level from 12th) to water, fire, negative, or cold, your choice; it is not in the resistances (Impossible Lands pg. 126).'),
    'feat:feat-5420': tr('o companheiro animal vira treinado em Performance (perito se já era); o bloco dele não mostra isso (Howl of the Wild pg. 65).',
        'your animal companion becomes trained in Performance (expert if already trained); its stat block does not show it (Howl of the Wild pg. 65).'),
}
