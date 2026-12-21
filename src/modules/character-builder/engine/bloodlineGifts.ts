import type { RuleEntry } from '../rules/types'

/**
 * Dons da linhagem que dependem de uma escolha dela, por rank. Elemental (Player Core 2 pg. 151, "Elemental Influences"):
 * truque, 1º, 3º e 6º pelo elemento. Genie (Advanced Player's Guide pg. 138, legado, "Genie Type"): 2º, 5º e 8º pelo
 * gênio, nas versões do Remaster (Scintillating Pattern → Confusing Colors, Glitterdust → Revealing Light, Maze →
 * Quandary, Horrid Wilting → Desiccate). As chaves são os valores do ChoiceSet do Foundry: jaathoom é o djinni, jabali o
 * shaitan, ifrit o efreeti e faydhaan o marid.
 */
export const BLOODLINE_VARIABLE: Record<string, { flag: string; byChoice: Record<string, Record<number, string>> }> = {
    'bloodline-24': { flag: 'elementalBloodline', byChoice: {
        air: { 0: 'spell-1994', 1: 'spell-1711', 3: 'spell-1753', 6: 'spell-1462' },
        earth: { 0: 'spell-2021', 1: 'spell-1642', 3: 'spell-1506', 6: 'spell-1628' },
        fire: { 0: 'spell-1565', 1: 'spell-1457', 3: 'spell-1530', 6: 'spell-1725' },
        metal: { 0: 'spell-1509', 1: 'spell-1721', 3: 'spell-1586', 6: 'spell-1462' },
        water: { 0: 'spell-1539', 1: 'spell-1561', 3: 'spell-1443', 6: 'spell-2023' },
        wood: { 0: 'spell-1713', 1: 'spell-1468', 3: 'spell-1752', 6: 'spell-1714' },
    } },
    'bloodline-11': { flag: 'genie', byChoice: {
        janni: { 2: 'spell-1475', 5: 'spell-1448', 8: 'spell-1980' },
        jaathoom: { 2: 'spell-1577', 5: 'spell-1570', 8: 'spell-1643' },
        ifrit: { 2: 'spell-1514', 5: 'spell-1510', 8: 'spell-1644' },
        faydhaan: { 2: 'spell-1756', 5: 'spell-1473', 8: 'spell-1484' },
        jabali: { 2: 'spell-1653', 5: 'spell-1751', 8: 'spell-1507' },
    } },
}

/** A nota "2nd: variable" / "Cantrip: see Elemental Influences below" da linhagem que `BLOODLINE_VARIABLE` já resolve. */
export const variableGiftNote = (entry: RuleEntry, effect: string) =>
    !!BLOODLINE_VARIABLE[entry.aon?.id ?? ''] && /^(cantrip|\d+(st|nd|rd|th)): (variable|see elemental influences)/i.test(effect.trim())
