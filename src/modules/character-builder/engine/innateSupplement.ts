// Magias inatas escolhidas que o leitor do texto da AON não estrutura (o catálogo as deixa em `unsupported`): a lista
// fechada vem do ChoiceSet do Foundry (`item:slug:*`) e a tradição, os usos e o rank, do texto da AON. Pela id da AON.
import type { InnateGrant } from '../rules/types'

const esoteric = ({ rank, minLevel }: { rank: number; minLevel?: number }, i: number): InnateGrant => ({ uses: 1, choose: 1, rank, attribute: 'int',
    list: { traditions: ['occult', 'divine'], rank }, ...(minLevel ? { minLevel } : {}), ...(i ? { sameTradition: true } : {}) })

/** "The rank of these spells is equal to half your level, rounded up, and the tradition can be any tradition for which you are at least … in the related skill". */
const runic = (traditionRank: 1 | 2 | 4, spells: string[], over: Partial<InnateGrant> = {}): InnateGrant => ({ uses: 1, spells, halfLevel: true, traditionRank,
    list: { traditions: ['arcane', 'divine', 'occult', 'primal'] }, ...over })

export const INNATE_SUPPLEMENT: Record<string, InnateGrant[]> = {
    // Backup Runic Enhancement (Impossible Magic pg. 47): sigil à vontade e runic body ou runic weapon uma vez por dia.
    'feat-9168': [runic(1, ['spell-1657', 'spell-1658'], { choose: 1 }), runic(1, ['spell-1673'], { uses: 0, cantrip: true, sameTradition: true })],
    // Writing on the Wall (pg. 49), embed message; Maze of Runes (pg. 53), quandary.
    'feat-9186': [runic(2, ['spell-1511'])], 'feat-9211': [runic(4, ['spell-1644'])],
    // Born of Elements (Tian Xia Character Guide pg. 84): "Choose electric arc, frostbite, ignition, needle darts, timber,
    // scatter scree, slashing gust, or spout. You can cast this spell as an innate primal cantrip at will."
    'heritage-414': [{ uses: 0, choose: 1, cantrip: true, tradition: 'primal',
        spells: ['spell-1509', 'spell-1539', 'spell-1565', 'spell-1375', 'spell-1412', 'spell-2021', 'spell-1321', 'spell-2031'] }],
    // Arcane Tattoos (Character Guide pg. 11): shield, tanglefoot, daze, electric arc, ghost sound, chill touch ou sigil,
    // "as an innate arcane spell at will"; tanglefoot e chill touch pelos sucessores Remaster (tangle vine, void warp).
    'feat-938': [{ uses: 0, choose: 1, cantrip: true, tradition: 'arcane',
        spells: ['spell-1671', 'spell-1713', 'spell-1482', 'spell-1509', 'spell-132', 'spell-1745', 'spell-1673'] }],
    // Dragon Spit (Character Guide pg. 12): acid splash, electric arc, produce flame ou ray of frost, "as an innate arcane
    // spell at will"; o Foundry soma ignition, o sucessor Remaster de produce flame.
    'feat-941': [{ uses: 0, choose: 1, cantrip: true, tradition: 'arcane',
        spells: ['spell-3', 'spell-1509', 'spell-236', 'spell-245', 'spell-1565'] }],
    // Sacral Monarch (Dark Archive Remastered pg. 177): "you can cast banishment and inevitable disaster as innate divine
    // spells, each once per day", no próprio território; as duas são de 5º rank (Player Core pg. 317, Impossible Magic pg. 148).
    'feat-8479': [{ uses: 1, rank: 5, tradition: 'divine', spells: ['spell-1448', 'spell-2747'] }],
    // Merge with the Source (Howl of the Wild pg. 33): uma vez por dia como inata de 7º rank; divina (angel, daemon, demon,
    // devil form) para Faithspeaker, primal (elemental, plant form) para Greenspeaker. A tradição é do jogador.
    'feat-5341': [{ uses: 1, rank: 7, choose: 1, list: { traditions: ['divine', 'primal'] },
        spells: ['spell-2629', 'spell-2668', 'spell-2674', 'spell-2675', 'spell-1510', 'spell-1637'] }],
    // Hag Magic (Player Core pg. 77): "one common spell of 4th rank or lower from those available to a coven", uma vez por
    // dia como inata oculta de 4º rank. As da cova e as das bruxas listadas até o 4º rank (spellwrack e mariner's curse
    // passam do teto).
    'feat-4541': [{ uses: 1, rank: 4, choose: 1, tradition: 'occult',
        spells: ['spell-1445', 'spell-1463', 'spell-1465', 'spell-1466', 'spell-1503', 'spell-1568', 'spell-1615', 'spell-1506',
            'spell-1560', 'spell-1756', 'spell-1558', 'spell-1620'] }],
    // Unseen Passage (Impossible Lands pg. 129): "heightened to a spell level equal to half your level rounded up"; vanishing tracks
    // é o nome atual de pass without trace.
    'feat-4057': [{ uses: 1, tradition: 'primal', spells: ['spell-1737'], halfLevel: true }],
    // Minor Magic (Core Rulebook pg. 184): "Choose arcane, divine, occult, or primal magic, and gain two cantrips from the
    // common cantrips available to that tradition … your key spellcasting ability is Charisma".
    'feat-556': [{ uses: 0, choose: 2, cantrip: true, attribute: 'cha', list: { traditions: ['arcane', 'divine', 'occult', 'primal'], cantrip: true } }],
    // Grown of Oak (Player Core pg. 131): oaken resilience "at will as an innate primal spell with a spell rank one lower
    // than the highest rank of spells you can cast".
    'feat-4729': [{ uses: 0, tradition: 'primal', spells: ['spell-1617'], slotOffset: -1 }],
    // Patron's Glamour (War of Immortals pg. 62): "illusory disguise as an innate spell of your patron's tradition, automatically
    // heightened to the rank of your witch cantrips"; Patron's Whisper (pg. 63), message, "innate cantrip of your former patron's tradition".
    'feat-7248': [{ uses: 1, patron: true, spells: ['spell-1568'], halfLevel: true }],
    'feat-7253': [{ uses: 0, patron: true, spells: ['spell-1598'], cantrip: true }],
    // Plant Shape (Player Core pg. 133): "If you don't have untamed form, you can cast plant form once per day, heightened to
    // the same rank as your highest-rank druid spell slot".
    'feat-4744': [{ uses: 1, tradition: 'primal', attribute: 'wis', spells: ['spell-1637'], slotOffset: 0, unless: 'feat-4713' }],
    // True Shapeshifter (Player Core pg. 135): "Once per day you can cast nature incarnate, even if you don't have it prepared".
    'feat-4767': [{ uses: 1, tradition: 'primal', attribute: 'wis', spells: ['spell-1612'] }],
    // Esoterica (Divine Mysteries pg. 288): "choose one common cantrip from the divine spell list and one common cantrip from the
    // occult spell list … innate spells at will … Intelligence is your spellcasting attribute".
    'methodology-9': [{ uses: 0, choose: 1, cantrip: true, attribute: 'int', list: { tradition: 'divine', cantrip: true } },
        { uses: 0, choose: 1, cantrip: true, attribute: 'int', list: { tradition: 'occult', cantrip: true } }],
    // Esoteric Spellcasting e Greater (Divine Mysteries pp. 288–289): uma magia de cada rank por dia, todas da tradição
    // escolhida no talento, com a INT da Esoterica.
    'feat-7558': [{ rank: 1 }, { rank: 2, minLevel: 6 }, { rank: 3, minLevel: 8 }].map(esoteric),
    'feat-7564': [{ rank: 4 }, { rank: 5, minLevel: 12 }, { rank: 6, minLevel: 14 }].map(esoteric),
}

/** As concessões inatas da entrada: as do suplemento, que completa o que o leitor não entende, ou as do catálogo. */
export const innateGrants = (entry: { innate?: InnateGrant[]; aon?: { id: string } }): InnateGrant[] | undefined =>
    INNATE_SUPPLEMENT[entry.aon?.id ?? ''] ?? (entry.innate?.length ? entry.innate : undefined)
