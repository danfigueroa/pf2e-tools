// Regras do Alchemist (Player Core 2 pp. 56–69) e do arquétipo dele (pp. 173–175): quantos itens e frascos por dia, fórmulas,
// respingo das bombas e o que cada campo de pesquisa muda nos números.
import { tr } from '../../../i18n'
import type { Rank } from './types'

export const ALCHEMIST = 'class:class-56'
export const ALCHEMIST_DEDICATION = 'feat:feat-6184'
export const CHIRURGEON = 'research-field:research-field-6'
export const TOXICOLOGIST = 'research-field:research-field-8'
const BOMBER = 'research-field:research-field-5'
const MUTAGENIST = 'research-field:research-field-7'
const FIELDS = new Set([BOMBER, CHIRURGEON, MUTAGENIST, TOXICOLOGIST])

/** Os campos do pré-requisito "X research field": um só por personagem, e o arquétipo não dá nenhum (pg. 175). */
export const RESEARCH_FIELDS = ['bomber', 'chirurgeon', 'mutagenist', 'toxicologist']

export interface AlchemyContext {
    level: number
    int: number
    /** É da classe, ou só tem a dedicação. */
    own: boolean
    /** Id do campo de pesquisa escolhido na classe. */
    field?: string
    /** Talentos até o nível, pelo id do catálogo, com o nível de cada um. */
    feats: { id: string; level: number }[]
    /** CD de classe da própria classe. */
    classDC: number
    /** Modificador de Ofício. */
    crafting: number
}

const has = (ctx: AlchemyContext, n: number) => ctx.feats.some((f) => f.id === `feat:feat-${n}`)

/**
 * Itens por dia da alquimia avançada; `null`: não a tem. Classe: 4 + INT (pg. 56), 6 com Efficient Alchemy (pg. 64) e 8, ou 10 no
 * 16º, com Advanced Efficient Alchemy (pg. 67). Arquétipo: 4 com o talento Advanced Alchemy (pg. 175).
 */
export function advancedAlchemyItems(ctx: AlchemyContext): number | null {
    if (!ctx.own && !has(ctx, 6185)) return null
    if (has(ctx, 5787)) return (ctx.level >= 16 ? 10 : 8) + ctx.int
    if (has(ctx, 5771)) return 6 + ctx.int
    return ctx.own ? 4 + ctx.int : 4
}

/** Frascos versáteis: 2 + INT na classe (pg. 56); 4 no arquétipo, e mais um a cada Voluminous Vials do 6º, 12º e 18º (pg. 175). */
export function versatileVials(ctx: AlchemyContext): number {
    if (ctx.own) return 2 + ctx.int
    const levels = ctx.feats.filter((f) => f.id === 'feat:feat-6188').map((f) => f.level).sort((a, b) => a - b)
    return 4 + levels.filter((level, i) => level >= [6, 12, 18][i]).length
}

/**
 * Respingo de uma bomba: a Field Discovery do Bomber (pg. 61) e o Calculated Splash (Core Rulebook pg. 77) põem a INT no lugar
 * dele, e o Expanded Splash (pg. 67) soma a INT e alarga a área, que a Greater Field Discovery do Bomber também alarga.
 */
export function bombSplash(ctx: AlchemyContext): { of: (base: number) => number; feet: number } {
    const bomber = ctx.own && ctx.field === BOMBER
    const expanded = has(ctx, 5788)
    const instead = bomber && ctx.level >= 5 ? Math.max(1, ctx.int) : has(ctx, 99) ? Math.max(0, ctx.int) : 0
    return { of: (base) => Math.max(base, instead) + (expanded ? Math.max(0, ctx.int) : 0),
        feet: bomber && ctx.level >= 13 ? (expanded ? 15 : 10) : expanded ? 10 : 5 }
}

/** Alcance das bombas: 30 pés com Far Lobber (pg. 63), 60 com Uncanny Bombs (pg. 68). */
export const bombRange = (ctx: AlchemyContext): number | undefined => (has(ctx, 5793) ? 60 : has(ctx, 5763) ? 30 : undefined)

/**
 * Fórmulas que o personagem já devia ter: quatro do Alchemical Crafting (Player Core pg. 252), duas da classe, duas do campo e duas
 * por nível (pp. 56 e 61); a dedicação dá mais quatro (pg. 175); Improbable Elixirs e Craft Philosopher's Stone, as deles (pg. 69).
 */
export function alchemyFormulas(ctx: AlchemyContext): number {
    return 4 + (ctx.own ? 2 + (ctx.field ? 2 : 0) + 2 * (ctx.level - 1) : 4)
        + (has(ctx, 5800) ? Math.max(1, ctx.int) : 0) + (has(ctx, 5804) ? 1 : 0)
}

/** Uma fórmula serve a todos os graus do item (pg. 56): "Elixir of Life (Lesser)" e "(Moderate)" são a mesma. */
export const formulaBase = (name: string) => name.toLowerCase().replace(/\s*\((?:minor|lesser|moderate|greater|major|true)\)$/, '')
    .replace(/^(?:minor|lesser|moderate|greater|major|true) /, '')

const FIELD_FORMULAS: Record<string, string> = {
    [BOMBER]: tr('duas bombas', 'two bombs'), [CHIRURGEON]: tr('dois elixires de cura', 'two healing elixirs'),
    [MUTAGENIST]: tr('dois mutagênicos', 'two mutagens'), [TOXICOLOGIST]: tr('dois venenos', 'two poisons'),
}
/** `extraKnown`: fórmulas de outra fonte (Alchemical Sciences do Investigator). */
export function formulaMessage(ctx: AlchemyContext, known: number, extraKnown = 0): string | null {
    const total = alchemyFormulas(ctx) + extraKnown
    if (known >= total) return null
    const field = ctx.field && FIELD_FORMULAS[ctx.field]
    const extra = field ? tr(`, entre elas ${field} de 1º nível do campo de pesquisa`, `, including ${field} of 1st level from your research field`) : ''
    return tr(`Livro de fórmulas: você tem direito a ${total} fórmulas alquímicas comuns${extra}, e há ${known}. Escolha as que faltam em Equipamento.`,
        `Formula book: you're entitled to ${total} common alchemical formulas${extra}, and there are ${known}. Choose the missing ones under Equipment.`)
}

/** Dados do frasco (`VIAL_TIERS` em `equipment.ts`): sobem no 4º, 12º e 18º. */
const vialDice = (level: number) => 1 + [4, 12, 18].filter((at) => level >= at).length

/** O que o campo de pesquisa vale em jogo no nível (pp. 61–62), que não cabe num número fixo da ficha. */
function fieldNote(ctx: AlchemyContext): string {
    const { level, int } = ctx
    const list = (...parts: (string | false)[]) => parts.filter(Boolean).join('; ')
    switch (ctx.field) {
        case BOMBER: return list(tr('Bomber: o frasco pode causar frio, eletricidade ou fogo, e o respingo pode ficar só no alvo', 'Bomber: your vials can deal cold, electricity or fire, and splash can hit only the target'),
            level >= 11 && tr('o frasco conta como adamante, ferro frio ou dawnsilver', 'your vials can count as adamantine, cold iron or dawnsilver'))
        case CHIRURGEON: return list(tr(`Chirurgeon: use Ofício (${ctx.crafting >= 0 ? '+' : ''}${ctx.crafting}) no lugar de Medicina, que a Ficha rola com SAB; o frasco cura ${vialDice(level)}d6`,
            `Chirurgeon: use Crafting (${ctx.crafting >= 0 ? '+' : ''}${ctx.crafting}) in place of Medicine, which the Sheet rolls with WIS; your vials heal ${vialDice(level)}d6`),
        level >= 5 && tr(`seus elixires de cura dão ${Math.max(0, int)} PV temporários`, `your healing elixirs grant ${Math.max(0, int)} temporary HP`),
        level >= 13 && tr('elixir of life da Quick Alchemy cura o máximo', 'elixirs of life from Quick Alchemy heal the maximum'))
        case MUTAGENIST: return list(tr(`Mutagenist: cada mutagênico dá ${Math.max(0, int) + Math.floor(level / 2)} PV temporários, e beber um frasco suspende o prejuízo dele`,
            `Mutagenist: each mutagen grants ${Math.max(0, int) + Math.floor(level / 2)} temporary HP, and drinking a vial suppresses its drawback`),
        level >= 11 && tr(`o frasco também dá resistência ${Math.floor(level / 2)} a dano físico`, `the vial also grants resistance ${Math.floor(level / 2)} to physical damage`),
        level >= 13 && tr('dois mutagênicos valem ao mesmo tempo', 'two mutagens can apply at once'))
        case TOXICOLOGIST: return list(tr(`Toxicologist: aplicar veneno de ferimento custa 1 ação, e o frasco aplicado numa arma soma ${vialDice(level)}d6 no primeiro acerto do turno`,
            `Toxicologist: applying an injury poison takes 1 action, and a vial applied to a weapon adds ${vialDice(level)}d6 to the first hit of the turn`),
        level >= 11 && tr(`mais ${vialDice(level)} de veneno persistente`, `plus ${vialDice(level)} persistent poison damage`))
        default: return ''
    }
}

/** O resumo diário da alquimia: itens, frascos e a CD, que a ficha não tem onde pôr. */
export function alchemySummary(ctx: AlchemyContext): string[] {
    const items = advancedAlchemyItems(ctx)
    const vials = versatileVials(ctx)
    const range = bombRange(ctx)
    const power = ctx.own ? ctx.level >= 5 : has(ctx, 6189)
    const rank: Rank = power ? 2 : 1
    // A CD do arquétipo é a de alquimista, por INT (treinada; especialista com Alchemical Power, pg. 175).
    const dc = ctx.own ? ctx.classDC : 10 + ctx.level + 2 * rank + ctx.int
    const parts = [
        items !== null && tr(`${items} itens de até nível ${ctx.level} por dia (alquimia avançada)`, `${items} items of up to level ${ctx.level} per day (advanced alchemy)`),
        tr(`${vials} frascos versáteis`, `${vials} versatile vials`) + (!ctx.own ? '' : ctx.level >= 9 ? tr(', 3 de volta a cada 10 minutos de exploração', ', 3 back every 10 minutes of exploration') : tr(', 2 de volta a cada 10 minutos de exploração', ', 2 back every 10 minutes of exploration')),
        ctx.own && ctx.level >= 9 && tr('a Quick Alchemy cria dois itens', 'Quick Alchemy creates two items'),
        !ctx.own && tr(`CD de classe de alquimista ${dc}`, `alchemist class DC ${dc}`),
        power && tr(`a CD dos itens infundidos pode ser ${dc}`, `infused items can use DC ${dc}`),
        range && tr(`bombas com alcance de ${range} pés`, `bombs with a ${range}-foot range increment`),
    ].filter(Boolean).join('; ')
    const page = ctx.own ? 'Player Core 2 pg. 56' : 'Player Core 2 pg. 175'
    const field = ctx.own && ctx.field && FIELDS.has(ctx.field) ? fieldNote(ctx) : ''
    return [`${tr('Alquimia', 'Alchemy')} (${page}): ${parts}.`, ...(field ? [`${field} (Player Core 2 pp. 61–62).`] : [])]
}
