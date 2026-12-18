import { tr } from '../../i18n'
import { CLASS_ARCHETYPES, CLASS_ARCHETYPE } from './engine/classArchetypes'
import { CLASS_CHOICE_TYPES, COUNTED_CHOICE_TYPES } from './engine/classChoices'
import type { RuleEntry } from './rules/types'
import type { AttributeKey, BuildState } from './types'

/*
 * Guia de classes da entrada do Criador (3C). Papel, atributo-chave e magia ficam em dado (da AON ou do catálogo);
 * a "complexidade" não existe na AON (conferido em Rules.aspx?ID=2027 e nas páginas de classe), então é uma estimativa
 * do Criador, calculada pelo catálogo, e a tela diz isso. Nada daqui escolhe classe: só a pessoa, num botão.
 */

export type ClassRole = 'frontline' | 'damage' | 'support' | 'control' | 'flexible'
export const ROLES: ClassRole[] = ['frontline', 'damage', 'support', 'control', 'flexible']
export const ROLE_LABEL: Record<ClassRole, string> = {
    frontline: tr('Linha de frente', 'Frontline'),
    damage: tr('Dano', 'Damage'),
    support: tr('Apoio e cura', 'Support and healing'),
    control: tr('Controle do campo', 'Battlefield control'),
    flexible: tr('Papel flexível', 'Flexible role'),
}

export interface ClassGuideEntry {
    roles: ClassRole[]
    /** Atributo-chave conferido na página da classe (a tela lê o do catálogo; o `check-builder-entry` compara os dois). */
    key: AttributeKey[]
    /** Por que esse papel: paráfrase do "During Combat Encounters" da página da classe. */
    why: string
    /** Livro, página e ID da classe em Classes.aspx. */
    source: { book: string; page: number; aon: number }
}

const g = (roles: ClassRole[], key: AttributeKey[], why: string, book: string, page: number, aon: number): ClassGuideEntry =>
    ({ roles, key, why, source: { book, page, aon } })

const PC = 'Player Core'
const PC2 = 'Player Core 2'
const BC = 'Battlecry!'
const IM = 'Impossible Magic'
const WoI = 'War of Immortals'
const GG = 'Guns & Gears (Remastered)'
const DA = 'Dark Archive (Remastered)'

// Fonte de cada linha: https://2e.aonprd.com/Classes.aspx?ID=<aon>, seção "During Combat Encounters" (papel) e "Key Attribute".
export const CLASS_GUIDE: Record<string, ClassGuideEntry> = {
    Alchemist: g(['damage', 'support'], ['int'], tr('Lança bombas, atrapalha os inimigos e apoia o grupo com elixires.', 'Lobs bombs, harries enemies and supports the party with elixirs.'), PC2, 56, 56),
    Animist: g(['control'], ['wis'], tr('Mistura magia divina e as magias das aparições para manipular o campo de batalha.', 'Mixes divine magic with apparition spells to manipulate the battlefield.'), WoI, 10, 64),
    Barbarian: g(['frontline', 'damage'], ['str'], tr('Invoca a fúria e corre para a linha de frente para esmagar os inimigos.', 'Summons rage and rushes the front lines to smash through enemies.'), PC2, 70, 57),
    Bard: g(['support'], ['cha'], tr('Usa apresentações mágicas para virar as chances a favor dos aliados, alternando ataques, cura e magias úteis.', 'Uses magical performances to tilt the odds for allies, alternating attacks, healing and helpful spells.'), PC, 94, 32),
    Champion: g(['frontline'], ['str', 'dex'], tr('Enfrenta os inimigos corpo a corpo e se posiciona para proteger os aliados.', 'Confronts enemies in melee and positions to protect allies.'), PC2, 86, 58),
    Cleric: g(['support'], ['wis'], tr('A maior parte das magias fortalece, protege ou cura aliados; o guerreiro sagrado também ataca com a arma da divindade.', 'Most spells boost, protect or heal allies; the warpriest also attacks with the deity’s weapon.'), PC, 108, 33),
    Commander: g(['support'], ['int'], tr('Procura uma posição vantajosa para dar ordens e coordenar os aliados.', 'Seeks an advantageous position to call out orders and coordinate allies.'), BC, 21, 66),
    Druid: g(['damage', 'support'], ['wis'], tr('Chama as forças da natureza para derrotar os inimigos e proteger os aliados.', 'Calls on the forces of nature to defeat enemies and protect allies.'), PC, 122, 34),
    Exemplar: g(['frontline', 'damage'], ['str', 'dex'], tr('Luta na vanguarda e concentra a energia divina na arma ou ferramenta do momento.', 'Fights on the vanguard and focuses divine energy into the right weapon or tool.'), WoI, 28, 65),
    Fighter: g(['damage', 'frontline'], ['str', 'dex'], tr('Ataca com precisão e técnicas especializadas; o lutador corpo a corpo fica entre aliados e inimigos.', 'Strikes with accuracy and specialized techniques; a melee fighter stands between allies and enemies.'), PC, 136, 35),
    Guardian: g(['frontline'], ['str'], tr('Tira o máximo da armadura, recebe os golpes que iriam para os aliados frágeis e provoca os inimigos.', 'Squeezes every drop of protection from armor, takes hits meant for vulnerable allies and taunts foes.'), BC, 37, 67),
    Gunslinger: g(['damage'], ['dex'], tr('Ataca à distância com armas de fogo para vencer antes que o inimigo seja uma ameaça.', 'Strikes from range with firearms to win before enemies become a threat.'), GG, 105, 73),
    Inventor: g(['flexible'], ['int'], tr('Depende de suas invenções e testa o que elas fazem; o texto não fixa um papel.', 'Relies on inventions and tests what they do; the text does not fix a single role.'), GG, 15, 71),
    Investigator: g(['damage'], ['int'], tr('Os conhecimentos sobre os inimigos o tornam mais perigoso do que a força física sugere.', 'Insight into foes makes it more dangerous than its physical strength suggests.'), PC2, 100, 59),
    Kineticist: g(['damage'], ['con'], tr('Magia elemental brota o combate inteiro, sem limite de uso, e é fonte confiável de dano.', 'Elemental magic surges throughout the fight with no usage cap, a reliable source of damage.'), 'Rage of Elements', 13, 23),
    Magus: g(['damage'], ['str', 'dex'], tr('Canaliza magias pela arma ou pelo corpo para combinar golpe e magia; poucas magias por dia, então usa truques e magias de foco.', 'Channels spells through weapon or body to combine strike and spell; limited spells per day, so it leans on cantrips and focus spells.'), IM, 9, 74),
    Monk: g(['damage'], ['str', 'dex'], tr('Entra na luta com acrobacias, desfere rajadas de golpes e muda de postura conforme a situação.', 'Speeds into the fray with acrobatics, strikes in rapid flurries and shifts stances to fit the situation.'), PC2, 114, 60),
    Necromancer: g(['control', 'support'], ['int'], tr('Cria e destrói mortos-vivos para manipular o combate e drena a vida dos inimigos para curar aliados.', 'Creates and destroys undead servants to shape the fight and drains foes to heal allies.'), IM, 27, 75),
    Oracle: g(['support', 'damage'], ['cha'], tr('Usa o mistério para se fortalecer em combate e lança magias que ajudam aliados e devastam inimigos.', 'Draws on its mystery to empower itself and casts spells that aid allies and devastate foes.'), PC2, 128, 61),
    Psychic: g(['damage'], ['int', 'cha'], tr('Tem os truques psíquicos como base e os amplifica no momento certo.', 'Uses psychic cantrips as a mainstay and amplifies them at the right moment.'), DA, 9, 68),
    Ranger: g(['damage'], ['str', 'dex'], tr('Escolhe um alvo para caçar e o castiga com arco ou arma corpo a corpo, apoiando os aliados com perícias.', 'Singles out a foe to hunt and brutalizes it with a bow or melee weapon, supporting allies with skills.'), PC, 152, 36),
    Rogue: g(['damage'], ['dex'], tr('Move-se furtivamente para pegar o inimigo desprevenido; é um instrumento de precisão contra chefes e conjuradores.', 'Moves stealthily to catch foes unawares; a precision instrument against bosses and spellcasters.'), PC, 164, 37),
    Runesmith: g(['support'], ['int'], tr('Traça runas benéficas nos aliados e as ativa na hora certa.', 'Traces beneficial runes on allies and invokes them at the right moment.'), IM, 43, 76),
    Sorcerer: g(['control', 'damage'], ['cha'], tr('Usa magias para ferir os inimigos, influenciar suas mentes e atrapalhar seus movimentos, de longe.', 'Uses spells to injure enemies, influence their minds and hamper their movements, from a distance.'), PC2, 144, 62),
    Summoner: g(['damage', 'frontline'], ['cha'], tr('Luta junto com o eidolon, que resolve os desafios comuns e deixa as magias para quando importam.', 'Fights alongside the eidolon, which handles mundane challenges and saves spells for when they matter.'), IM, 63, 77),
    Swashbuckler: g(['damage'], ['dex'], tr('Exibe-se para ganhar panache e termina com golpes fortes, sempre ágil e em boa posição.', 'Shows off to gain panache and builds to powerful finishers, staying nimble and well positioned.'), PC2, 158, 63),
    Thaumaturge: g(['flexible'], ['cha'], tr('Usa implementos e um arsenal de truques místicos para explorar fraquezas ou proteger aliados.', 'Uses implements and an arsenal of mystic tricks to exploit weaknesses or shield allies.'), DA, 31, 69),
    Witch: g(['control', 'support'], ['int'], tr('Usa maldições (hexes) para atrapalhar inimigos e ajudar aliados, e magias maiores para controlar o campo.', 'Uses hexes to hamper enemies and aid allies, and bigger spells to control the battlefield.'), PC, 178, 38),
    Wizard: g(['control'], ['int'], tr('Fica fora da briga, escolhe o momento de lançar e guarda as magias fortes para incapacitar ameaças.', 'Stays out of the fray, picks its moment and saves its strongest spells to incapacitate threats.'), PC, 192, 39),
}

export const aonClassUrl = (guide: ClassGuideEntry) => `https://2e.aonprd.com/Classes.aspx?ID=${guide.source.aon}`

export type MagicKind = 'prepared' | 'spontaneous' | 'mixed' | 'none'
export type Complexity = 'low' | 'medium' | 'high'
export const COMPLEXITY_LABEL: Record<Complexity, string> = {
    low: tr('Poucas decisões', 'Few decisions'),
    medium: tr('Algumas decisões', 'Some decisions'),
    high: tr('Muitas decisões', 'Many decisions'),
}
export const MAGIC_LABEL: Record<MagicKind, string> = {
    none: tr('Sem conjuração própria', 'No spellcasting of its own'),
    prepared: tr('Preparada', 'Prepared'),
    spontaneous: tr('Espontânea', 'Spontaneous'),
    mixed: tr('Preparada e espontânea', 'Prepared and spontaneous'),
}

export interface ClassProfile {
    id: string
    name: string
    hp?: number
    key: AttributeKey[]
    magic: { kind: MagicKind; traditions: string[]; attribute?: AttributeKey }
    complexity: { level: Complexity; score: number; reasons: string[] }
    guide?: ClassGuideEntry
    roles: ClassRole[]
}

/**
 * Estimativa de complexidade (não é da AON): conjuração preparada soma 2, espontânea 1, mista 3; cada subclasse de 1º
 * nível soma 1; escolha em várias vagas (ikons, táticas, runas, aparições) soma 2. 0–1 poucas, 2–3 algumas, 4+ muitas.
 */
export function classProfile(entry: RuleEntry): ClassProfile {
    const c = entry.class
    const kind: MagicKind = c?.casting?.type ?? 'none'
    const subclasses = Object.values(CLASS_CHOICE_TYPES).filter((t) => t.className.toLowerCase() === entry.name.toLowerCase()).length
    const counted = Object.values(COUNTED_CHOICE_TYPES).filter((t) => t.className.toLowerCase() === entry.name.toLowerCase()).length
    const reasons: string[] = []
    let score = 0
    if (kind === 'prepared') { score += 2; reasons.push(tr('prepara magias a cada dia', 'prepares spells each day')) }
    if (kind === 'spontaneous') { score += 1; reasons.push(tr('repertório fixo de magias', 'fixed spell repertoire')) }
    if (kind === 'mixed') { score += 3; reasons.push(tr('combina magias preparadas e espontâneas', 'combines prepared and spontaneous spells')) }
    if (subclasses) { score += subclasses; reasons.push(tr(`${subclasses} tipo(s) de escolha de classe no catálogo`, `${subclasses} class choice type(s) in the catalog`)) }
    if (counted) { score += 2 * counted; reasons.push(tr('várias escolhas do mesmo tipo (ikons, táticas, runas ou aparições)', 'several picks of one kind (ikons, tactics, runes or apparitions)')) }
    if (!reasons.length) reasons.push(tr('sem magia nem subclasse para escolher no nível 1', 'no spellcasting or level 1 subclass to choose'))
    const guide = CLASS_GUIDE[entry.name]
    return {
        id: entry.id, name: entry.name, hp: c?.hp, key: c?.keyAttribute ?? guide?.key ?? [],
        magic: { kind, traditions: c?.casting?.traditions ?? [], attribute: c?.casting?.attribute },
        complexity: { level: score >= 4 ? 'high' : score >= 2 ? 'medium' : 'low', score, reasons },
        guide, roles: guide?.roles ?? [],
    }
}

export interface ConceptFilter {
    roles: ClassRole[]
    magic: 'any' | 'with' | 'without'
    complexity: 'any' | 'low' | 'medium'
}
export const NO_FILTER: ConceptFilter = { roles: [], magic: 'any', complexity: 'any' }

const RANK: Record<Complexity, number> = { low: 0, medium: 1, high: 2 }

/** Classes que cabem no conceito, as que casam mais papéis primeiro. Sem filtro devolve todas por nome. Não escolhe nada. */
export function suggestClasses(profiles: readonly ClassProfile[], filter: ConceptFilter): { profile: ClassProfile; matched: ClassRole[] }[] {
    return profiles
        .filter((p) => filter.magic === 'any' || (filter.magic === 'with') === (p.magic.kind !== 'none'))
        .filter((p) => filter.complexity === 'any' || RANK[p.complexity.level] <= (filter.complexity === 'low' ? 0 : 1))
        .map((profile) => ({ profile, matched: filter.roles.filter((r) => profile.roles.includes(r)) }))
        .filter(({ matched }) => !filter.roles.length || matched.length > 0)
        .sort((a, b) => b.matched.length - a.matched.length || a.profile.complexity.score - b.profile.complexity.score || a.profile.name.localeCompare(b.profile.name))
}

export function hasContent(state: Pick<BuildState, 'class' | 'origin'>): boolean {
    return !!state.class.id || !!state.origin.ancestry || !!state.origin.background
}

/** Ids de um nome de classe (para achar o dono de um talento ou opção de classe). */
const classNameSet = (classes: readonly RuleEntry[]) => new Set(classes.map((c) => c.name.toLowerCase()))

const CLASS_SLOT = /^class-feat-\d+$|^class-choice:/

export interface KeptChoice { key: string; id: string; name: string; owner: string }

/**
 * Escolhas guardadas que pertencem a outra classe que não `next`: talentos de classe, opções de subclasse e o arquétipo de
 * classe. Mudar de classe não apaga nada (voltar à antiga restaura); o motor as mostra como aviso, e a tela as lista.
 * Ids que o índice ainda não carregou não entram (não dá para saber de quem são).
 */
export function foreignClassChoices(state: Pick<BuildState, 'choices'>, next: RuleEntry | undefined, classes: readonly RuleEntry[], get: (id: string) => RuleEntry | undefined): KeptChoice[] {
    if (!next) return []
    const names = classNameSet(classes)
    const out: KeptChoice[] = []
    for (const [key, choice] of Object.entries(state.choices)) {
        if (!('id' in choice)) continue
        let owner: string | undefined
        if (key === CLASS_ARCHETYPE) owner = CLASS_ARCHETYPES[choice.id]?.className
        else if (CLASS_SLOT.test(key)) {
            const entry = get(choice.id)
            if (!entry) continue
            if (entry.traits?.some((t) => t.toLowerCase() === next.name.toLowerCase())) continue
            owner = entry.classOption?.class ?? (entry.traits ?? []).find((t) => names.has(t.toLowerCase()))
        }
        if (owner && owner.toLowerCase() !== next.name.toLowerCase()) out.push({ key, id: choice.id, name: get(choice.id)?.name ?? choice.id, owner })
    }
    return out.sort((a, b) => a.key.localeCompare(b.key))
}

export interface ClassSwitch {
    /** O estado com a classe nova; `choices` fica intacto. */
    state: BuildState
    /** Escolhas que ficam guardadas e deixam de valer com a classe nova. */
    kept: KeptChoice[]
    /** O atributo-chave só se mantém quando a classe nova o aceita. */
    keyAttribute: { from?: AttributeKey; to?: AttributeKey; lost: boolean }
}

/** Troca a classe sem perder nada em silêncio: as escolhas ficam no estado e o que muda vem listado para a pessoa confirmar. */
export function switchClass(state: BuildState, next: RuleEntry, classes: readonly RuleEntry[], get: (id: string) => RuleEntry | undefined): ClassSwitch {
    const from = state.class.keyAttribute
    const keeps = from && next.class?.keyAttribute?.includes(from) ? from : undefined
    return {
        state: { ...state, class: { ...state.class, id: next.id, keyAttribute: keeps } },
        kept: foreignClassChoices(state, next, classes, get),
        keyAttribute: { from, to: keeps, lost: !!from && !keeps },
    }
}
