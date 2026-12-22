// Escolas arcanas do Wizard com segunda escolha: o ramo da School of Rooted Wisdom e o pecado da School of Thassilonian Rune
// Magic somam magias ao currículo (e, no pecado, a magia de foco inicial). A página da escola na AON só traz a parte comum;
// a lista de cada opção está nas barras laterais "Branch Curriculums" e "Sin Curriculums".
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
