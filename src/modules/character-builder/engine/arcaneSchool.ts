// Escolas arcanas do Wizard com segunda escolha: o ramo da School of Rooted Wisdom e o pecado da School of Thassilonian Rune
// Magic somam magias ao currículo (e, no pecado, a magia de foco inicial). A página da escola na AON só traz a parte comum;
// a lista de cada opção está nas barras laterais "Branch Curriculums" e "Sin Curriculums".
import { tr } from '../../../i18n'
import type { RuleEntry } from '../rules/types'
import type { BuildState } from '../types'
import type { FeatureOption } from './featureChoices'

interface Branch {
    name: string
    /** Magias por rank, do truque (0) ao 9º: números das páginas da AON. */
    spells: number[][]
    /** Magia de foco inicial da opção. */
    initial?: number
}

export const ROOTED_WISDOM = 'arcane-school-24'
export const THASSILONIAN = 'arcane-school-25'

const SCHOOL_BRANCHES: Record<string, { flag: string; prefix: string; options: Branch[] }> = {
    // Rival Academies pg. 68 (Branch Curriculums).
    [ROOTED_WISDOM]: { flag: 'branch', prefix: 'Magaambya Branch', options: [
        { name: 'Cascade Bearers', spells: [[1718], [1536, 1611], [1717], [1584], [1532], [1716], [1479], [1472, 1640], [1633], [1488]] },
        { name: 'Emerald Boughs', spells: [[1703], [1463, 1491], [1653], [1564], [1471], [1661], [1662], [1726], [1490], [1537]] },
        { name: 'Rain-Scribes', spells: [[1585], [1597, 1694], [1668], [1474], [1587, 1732], [1591, 1697], [1462], [1634], [1507], [1599]] },
        { name: 'Tempest-Sun Mages', spells: [[1565], [1457, 1531], [1450], [1530], [1534], [1510], [1749], [1527], [1608], [1572]] },
        { name: 'Uzunjati', spells: [[1482], [1603, 1740], [2308], [2307], [1719], [1601, 1728], [1605], [1652], [1556], [1629]] },
    ] },
    // Rival Academies pg. 114 (Sin Curriculums).
    [THASSILONIAN]: { flag: 'sin', prefix: 'Runelord Sin', options: [
        { name: 'Envy', initial: 2320, spells: [[1671, 1713], [2022, 1513], [1493, 1691], [1506, 2330], [1981, 1620], [1448, 1998], [1479, 1683], [1505, 1635], [1644], [1488]] },
        { name: 'Gluttony', initial: 2318, spells: [[1461, 1745], [1548, 1706], [1475, 1996], [2019, 1736], [2024, 2039], [1982, 1676], [1492, 1735], [2327, 1508], [1484], [1596]] },
        { name: 'Greed', initial: 2322, spells: [[2008, 1646], [1442, 2005], [1514, 2013], [1619, 2026], [1437, 1667], [1510, 1571], [1502, 1628], [2326, 2006], [1608], [1599]] },
        { name: 'Lust', initial: 2321, spells: [[1482, 1598], [1463, 1470], [1974, 1691], [1503, 1516], [1471, 1693], [1601, 1692], [1501, 1614], [2329, 1754], [1730], [2036]] },
        { name: 'Pride', initial: 2319, spells: [[1971, 1528], [1500, 1568], [1567, 1577], [1453, 1584], [1604, 1742], [1977, 1570], [1630, 1741], [1595, 1640], [1980], [1621]] },
        { name: 'Sloth', initial: 2323, spells: [[1715, 1718], [1675, 1513], [1543, 1698], [1474, 1677], [1990, 1724], [1697, 1716], [1978, 1720], [2328, 1634], [1644], [2018]] },
        { name: 'Wrath', initial: 2324, spells: [[1539, 1565], [1536, 1721], [1970, 1533], [1530, 1586], [2001, 1748], [1559, 1750], [1968, 1492], [1508, 1527], [1507], [1521]] },
    ] },
}

const valueOf = (name: string) => `Compendium.pf2e.classfeatures.Item.${name}`

/** A segunda escolha da escola, com a chave e os valores do catálogo, para a escolha já salva continuar valendo. */
export function schoolBranchOptions(aon: string | undefined): { flag: string; options: FeatureOption[] } | undefined {
    const school = SCHOOL_BRANCHES[aon ?? '']
    return school && { flag: school.flag, options: school.options.map((o) => ({ value: valueOf(o.name), name: `${school.prefix}: ${o.name}`, label: o.name })) }
}

const chosenBranch = (aon: string | undefined, choices: BuildState['choices']) => {
    const school = SCHOOL_BRANCHES[aon ?? '']
    const raw = school && choices[`awarded:${aon}/choice:${school.flag}`]
    return raw && 'value' in raw ? school.options.find((o) => valueOf(o.name) === raw.value) : undefined
}

/** A escola com o currículo da opção escolhida somado ao dela ("You add your sin's spells … to your curriculum"). */
export function withSchoolBranch(entry: RuleEntry, choices: BuildState['choices']): RuleEntry {
    const branch = chosenBranch(entry.aon?.id, choices)
    if (!branch) return entry
    const curriculum = branch.spells.map((own, rank) => ({ rank,
        spells: [...new Set([...(entry.curriculum?.find((c) => c.rank === rank)?.spells ?? []), ...own.map((n) => `spell-${n}`)])] }))
    return { ...entry, curriculum }
}

/** Magia de foco inicial que vem da opção, e não da escola. */
export function schoolBranchFocus(aon: string | undefined, choices: BuildState['choices']): { id: string; from: string } | undefined {
    const branch = chosenBranch(aon, choices)
    return branch?.initial ? { id: `spell:spell-${branch.initial}`, from: branch.name } : undefined
}

/** Escolas do Core Rulebook (pp. 207–210) sem sucessora no Remaster, que não tem escola nas magias; a 9 é a Universalist. */
const LEGACY_SCHOOL = /^arcane-school-[1-8]$/

/** O que a escola, a tese ou o talento muda nas magias do dia e o motor não soma: `[ref, mensagem]`. */
export function wizardNotes(chosen: { entry: RuleEntry; ref: string }[], level: number): { ref: string; message: string }[] {
    const out: { ref: string; message: string }[] = []
    for (const { entry, ref } of chosen) {
        const aon = entry.aon?.id ?? ''
        const note = (text: string) => out.push({ ref, message: `${entry.name}: ${text}` })
        if (LEGACY_SCHOOL.test(aon)) note(tr(
            'escola legada, sem currículo. O truque e o espaço a mais por rank para magias da escola, a magia a mais no grimório e a magia de foco avançada não entram; anote à parte ou escolha uma escola do Player Core.',
            'legacy school, without a curriculum. The extra cantrip and slot per rank for school spells, the extra spellbook spell and the advanced focus spell are not included; note them separately or choose a Player Core school.'))
        if (aon === 'arcane-school-9') note(tr(
            'escola legada. Some em Detalhes o talento de classe a mais (Core Rulebook pg. 210).',
            'legacy school. Add the extra class feat in Details (Core Rulebook pg. 210).'))
        if (/^arcane-thesis-[38]$/.test(aon)) note(tr(
            'nas preparações diárias, dois espaços do mesmo rank viram um de até dois ranks acima, ou um espaço vira dois truques. A aba Magias mostra as vagas sem a troca (Player Core pg. 195).',
            'during daily preparations, two slots of the same rank become one of up to two ranks higher, or one slot becomes two cantrips. The Spells tab shows the slots without the trade (Player Core pg. 195).'))
        if (/^arcane-thesis-(5|10)$/.test(aon)) {
            const spells = level >= 16 ? 3 : level >= 8 ? 2 : 1
            note(tr(`o cajado improvisado (um truque e uma magia de 1º rank do grimório) não entra no Equipamento; anote as duas magias. Cargas: gaste até ${spells} ${spells > 1 ? 'magias' : 'magia'} por dia, com o rank de cada uma (Player Core pg. 195).`,
                `the makeshift staff (one cantrip and one 1st-rank spell from your spellbook) is not in Equipment; note both spells. Charges: expend up to ${spells} ${spells > 1 ? 'spells' : 'spell'} per day, adding each one's rank (Player Core pg. 195).`))
        }
        if (/^arcane-thesis-[26]$/.test(aon) && level >= 4) note(tr(
            `o talento spellshape de cada dia (até o nível ${Math.floor(level / 2)}) muda nas preparações e não entra na ficha (Player Core pg. 195).`,
            `the daily spellshape feat (up to level ${Math.floor(level / 2)}) changes during preparations and is not on the sheet (Player Core pg. 195).`))
        if (aon === 'feat-5055' || aon === 'feat-1169') note(tr(
            'as quatro magias dominadas, cada uma de um rank até o 9º, têm espaço próprio, que a aba Magias não soma (Player Core pg. 205).',
            'the four mastered spells, each of a different rank up to 9th, have their own slots, which the Spells tab does not add (Player Core pg. 205).'))
        if (aon === 'feat-7487') note(tr(
            'o espaço a mais para uma magia do currículo, até dois ranks abaixo do mais alto, não entra nas vagas (Rival Academies pg. 117).',
            'the extra slot for a curriculum spell, up to two ranks below your highest, is not in the slot count (Rival Academies pg. 117).'))
    }
    return out
}
