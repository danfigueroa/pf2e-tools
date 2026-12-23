// O stat block desenhado — e o subtree que o html2canvas rasteriza no PNG.
//
// REGRA DESTE ARQUIVO: hex literal de 6 dígitos, nunca token de tema.
// O html2canvas 1.4.1 não entende `oklch`, `color-mix` nem `clamp()`, e o que
// ele não entende some em SILÊNCIO — a cor não é aplicada e ninguém vê erro.
// É o mesmo motivo pelo qual `StatBlockGenerator.tsx` mantém hex literal.

import { Box, Card, Typography } from '@mui/material'
import {
    actionGlyph,
    LABELS,
    translateDamageString,
    translateImmunity,
    translateSize,
    translateTrait,
} from '../../transformation-statblock/i18n'
import { formatSpellEntry, groupLabel } from '../spellcasting'
import { splitConditions, traitTerm } from '../ruleTerms'
import { RuleTip } from './RuleTip'
import type { ScaledAbility, ScaledMonster, ScaledSpellBlock, ScaledSpellGroup, ScaledStrike } from '../types'
import { Fragment } from 'react'
import { tr } from '../../../i18n'
import { LightTheme } from '../../../components/LightTheme'

// Paleta Remaster (pergaminho + verde + ouro), literal de propósito.
const GREEN = '#1B3B2A'
const GOLD = '#A8842C'
const GOLD_DEEP = '#7E611D' // texto dourado sobre pergaminho pede o tom escuro
const PARCHMENT = '#f7f2e7'
const TRAIT_BG = '#efe7d4'
const TRAIT_BORDER = '#C8A951'
const INK = '#1a1a1a'
const MUTED = '#6b6152'
const ITALIC = '#5a5044'

// O bloco também é lido no celular: no xs a margem interna encolhe.
const PAD_X = { xs: 1.25, sm: 2 }

const Label = ({ children }: { children: React.ReactNode }) => (
    <strong style={{ color: GREEN }}>{children}</strong>
)

const Rule = () => (
    <Box sx={{ height: '3px', bgcolor: GOLD, my: 1, borderRadius: '2px' }} />
)

const mod = (n: number) => (n >= 0 ? `+${n}` : `${n}`)

const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

/** `{ land: 25, fly: 40, max: 40 }` → "25 pés, voo 40 pés". */
function formatSpeed(speed: Record<string, number>): string {
    const parts: string[] = []
    const names: Record<string, string> = {
        land: '', climb: tr('escalada', 'climb'), swim: tr('natação', 'swim'), fly: tr('voo', 'fly'), burrow: tr('escavação', 'burrow'),
    }
    for (const [type, value] of Object.entries(speed)) {
        // `max` é derivado pela AON, não é um deslocamento de verdade.
        if (type === 'max' || !value) continue
        const name = names[type] ?? type
        parts.push(tr(`${name ? `${name} ` : ''}${value} pés`, `${name ? `${name} ` : ''}${value} feet`))
    }
    return parts.length > 0 ? parts.join(', ') : '—'
}

const formatDefense = (values: Record<string, number>): string =>
    Object.entries(values)
        .map(([type, value]) => `${translateImmunity(type)} ${value}`)
        .join(', ')

/** O que a Iniciativa deixa usar direto da ficha. */
export type MonsterUse =
    | { kind: 'strike'; strike: ScaledStrike }
    | { kind: 'spell'; block: ScaledSpellBlock; group: ScaledSpellGroup; name: string }
    | { kind: 'ability'; ability: ScaledAbility }
    /** `name`: 'perception', 'fortitude'… ou a perícia em minúsculas; vazio = uma que a ficha não lista. */
    | { kind: 'check'; name: string; action?: string }

/** `can` decide o que vira botão; sem `use` (Escalar Monstro, exportação) a ficha é só leitura. */
export interface MonsterUses { can: (use: MonsterUse) => boolean; run: (use: MonsterUse) => void }

interface Props {
    monster: ScaledMonster
    use?: MonsterUses
}

const Usable = ({ use, item, children }: { use?: MonsterUses; item: MonsterUse; children: React.ReactNode }) => {
    if (!use?.can(item)) return <>{children}</>
    return (
        <Box component="span" role="button" tabIndex={0}
            onClick={() => use.run(item)}
            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); use.run(item) } }}
            sx={{
                cursor: 'pointer', color: GREEN, fontWeight: 700, bgcolor: TRAIT_BG, border: `1px solid ${TRAIT_BORDER}`, borderRadius: '4px',
                px: 0.75, py: 0.125, lineHeight: 1.7, boxDecorationBreak: 'clone', WebkitBoxDecorationBreak: 'clone',
                '@media (pointer: coarse)': { py: 0.625, lineHeight: 2.4 },
                '&:hover': { bgcolor: TRAIT_BORDER }, '&:focus-visible': { outline: `2px solid ${GREEN}`, outlineOffset: '1px' },
            }}>
            {children}
        </Box>
    )
}

/**
 * Nomes de criatura, magia, golpe e a prosa das habilidades ficam em INGLÊS —
 * são a chave de busca na AON e, no caso da prosa, decisão de produto. O que se
 * traduz é o vocabulário mecânico: rótulos, traços, tipos de dano, tamanho.
 */
export function MonsterStatBlock({ monster, use }: Props) {
    const { source } = monster
    const statblock = source.statblock
    // As habilidades vêm do resultado da escala, não da ficha original: as CDs
    // da prosa acompanham o nível-alvo.
    const abilities = monster.abilities

    // O índice repete tamanho e raridade DENTRO de `traits`, então montar a
    // faixa somando os três produzia "MÉDIO" e "MEDIUM" lado a lado.
    const redundant = new Set(
        [source.size, source.rarity].filter(Boolean).map((t) => String(t).toLowerCase()),
    )
    // O rótulo é o que se lê (pt-BR); o termo é o que se pergunta à AON (inglês).
    const traitTags: Array<{ label: string; term: string }> = [
        ...(source.rarity && source.rarity !== 'common'
            ? [{ label: capitalize(source.rarity), term: capitalize(source.rarity) }] : []),
        ...(source.size ? [{ label: translateSize(source.size), term: capitalize(source.size) }] : []),
        ...source.traits
            .filter((t) => !redundant.has(t.toLowerCase()))
            .map((t) => ({ label: translateTrait(t), term: traitTerm(t) })),
    ]

    const skills = Object.entries(monster.skills)
    const attrs: Array<[string, number]> = [
        ['For', monster.attributes.strength],
        ['Des', monster.attributes.dexterity],
        ['Con', monster.attributes.constitution],
        ['Int', monster.attributes.intelligence],
        ['Sab', monster.attributes.wisdom],
        ['Car', monster.attributes.charisma],
    ]

    return (
        <LightTheme>
        <Card sx={{ bgcolor: PARCHMENT, color: INK, border: `1px solid ${GREEN}`, borderRadius: '4px', overflow: 'hidden', boxShadow: '0 1px 3px rgba(0,0,0,0.25)' }}>
            {/* Nome longo quebra para a linha de baixo em vez de espremer o
                "CRIATURA N", que precisa ficar inteiro. */}
            <Box sx={{ bgcolor: GREEN, color: PARCHMENT, px: PAD_X, py: 1, display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 1, flexWrap: 'wrap' }}>
                <Typography component="h2" sx={{ fontWeight: 700, fontSize: { xs: '1.05rem', sm: '1.35rem' }, letterSpacing: '0.02em', textTransform: 'uppercase', lineHeight: 1.15, minWidth: 0, overflowWrap: 'break-word' }}>
                    {source.name}
                </Typography>
                <Typography sx={{ fontWeight: 700, fontSize: { xs: '0.95rem', sm: '1.1rem' }, textTransform: 'uppercase', whiteSpace: 'nowrap' }}>
                    {LABELS.creature} {monster.level}
                </Typography>
            </Box>

            <Box sx={{ px: PAD_X, py: 1, display: 'flex', gap: 0.5, flexWrap: 'wrap', bgcolor: TRAIT_BG }}>
                {traitTags.map(({ label, term }, i) => (
                    <Box key={i} sx={{ bgcolor: GREEN, color: PARCHMENT, border: `1px solid ${TRAIT_BORDER}`, px: 1, py: 0.25, fontSize: '0.7rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.03em' }}>
                        {/* O chip já se destaca sozinho: aqui o tracejado só sujaria. */}
                        <RuleTip name={term} kind="trait" plain>{label}</RuleTip>
                    </Box>
                ))}
            </Box>

            <Box sx={{ px: PAD_X, py: 1.5 }}>
                {source.level !== monster.level && (
                    <Typography variant="body2" sx={{ fontStyle: 'italic', color: ITALIC, mb: 1 }}>
                        {tr('Adaptado do nível ', 'Adapted from level ')}{source.level} {tr('para o nível ', 'to level ')}{monster.level}
                    </Typography>
                )}

                <Typography variant="body2">
                    <Usable use={use} item={{ kind: 'check', name: 'perception' }}><Label>{LABELS.perception}</Label> {mod(monster.perception)}</Usable>
                    {statblock?.sensesRaw ? `; ${statblock.sensesRaw}` : ''}
                </Typography>

                {source.languages.length > 0 && (
                    <Typography variant="body2">
                        <Label>{LABELS.languages}</Label> {source.languages.join(', ')}
                    </Typography>
                )}

                {(skills.length > 0 || use) && (
                    <Typography variant="body2">
                        <Label>{LABELS.skills}</Label>{' '}
                        {skills.map(([name, value], i) => (
                            <Fragment key={name}>
                                {i > 0 && ', '}
                                <Usable use={use} item={{ kind: 'check', name: name.toLowerCase() }}>{capitalize(name)} {mod(value)}</Usable>
                            </Fragment>
                        ))}
                        {use && <>{skills.length > 0 && ', '}<Usable use={use} item={{ kind: 'check', name: '' }}>{tr('Outra…', 'Other…')}</Usable></>}
                    </Typography>
                )}

                <Typography variant="body2">
                    {attrs.map(([name, value], i) => (
                        <Box component="span" key={name}>
                            {i > 0 ? ', ' : ''}<Label>{name}</Label> {mod(value)}
                        </Box>
                    ))}
                </Typography>

                {source.items.length > 0 && (
                    <Typography variant="body2">
                        <Label>{LABELS.items}</Label> {source.items.join(', ')}
                    </Typography>
                )}

                <Rule />

                <Typography variant="body2">
                    <Label>{LABELS.ac}</Label> {monster.ac}; <Usable use={use} item={{ kind: 'check', name: 'fortitude' }}><Label>{LABELS.fort}</Label> {mod(monster.saves.fort)}</Usable>,{' '}
                    <Usable use={use} item={{ kind: 'check', name: 'reflex' }}><Label>{LABELS.ref}</Label> {mod(monster.saves.ref)}</Usable>,{' '}
                    <Usable use={use} item={{ kind: 'check', name: 'will' }}><Label>{LABELS.will}</Label> {mod(monster.saves.will)}</Usable>
                </Typography>
                <Typography variant="body2">
                    <Label>{LABELS.hp}</Label> {monster.hp}
                    {source.immunities.length > 0 && (
                        <> ; <Label>{LABELS.immunities}</Label> {source.immunities.map(translateImmunity).join(', ')}</>
                    )}
                    {Object.keys(monster.weaknesses).length > 0 && (
                        <> ; <Label>{LABELS.weaknesses}</Label> {formatDefense(monster.weaknesses)}</>
                    )}
                    {Object.keys(monster.resistances).length > 0 && (
                        <> ; <Label>{LABELS.resistances}</Label> {formatDefense(monster.resistances)}</>
                    )}
                </Typography>

                {/* Defesa com ressalva nunca vira número — sai como está. */}
                {source.defenseNotes.map((note, i) => (
                    <Typography key={i} variant="body2" sx={{ color: MUTED }}>{note}</Typography>
                ))}

                <Rule />

                <Typography variant="body2">
                    <Label>{LABELS.speed}</Label> {formatSpeed(source.speed)}
                </Typography>

                {monster.strikes.map((strike, i) => (
                    <Typography key={i} variant="body2" sx={{ mt: 0.5 }}>
                        <Label>{strike.category === 'melee' ? LABELS.melee : LABELS.ranged}</Label>{' '}
                        <Box component="span" sx={{ color: GOLD_DEEP, fontWeight: 700 }}>
                            {actionGlyph(strike.actions) || '◆'}
                        </Box>{' '}
                        <Usable use={use} item={{ kind: 'strike', strike }}>{strike.name} {mod(strike.bonus)}</Usable>
                        {strike.traits.length > 0 && (
                            <Box component="span" sx={{ color: MUTED }}>
                                {' ('}
                                {strike.traits.map((t, ti) => (
                                    <Box component="span" key={ti}>
                                        {ti > 0 ? ', ' : ''}
                                        {/* O nome vai para a AON sem o alcance que a ficha
                                            anexa: "reach 15 feet" é o traço "Reach". */}
                                        <RuleTip name={traitTerm(t)} kind="trait">{translateTrait(t)}</RuleTip>
                                    </Box>
                                ))}
                                {')'}
                            </Box>
                        )}
                        {strike.damageFormula && (
                            <>
                                , <Label>{LABELS.damage}</Label> {strike.damageFormula}
                                {strike.damage?.type ? ` ${translateDamageString(strike.damage.type)}` : ''}
                            </>
                        )}
                        {/* Rider fica como veio: dano extra não segue a tabela. */}
                        {strike.damage?.riders && (
                            <Box component="span" sx={{ color: MUTED }}> {strike.damage.riders}</Box>
                        )}
                    </Typography>
                ))}

                {monster.spellcasting.map((block, i) => (
                    <Box key={i} sx={{ mt: 0.5 }}>
                        <Typography variant="body2">
                            <Label>{block.label}</Label>
                            {block.dc !== null ? tr(` CD ${block.dc}`, ` DC ${block.dc}`) : ''}
                            {block.attack !== null ? tr(`, ataque ${mod(block.attack)}`, `, attack ${mod(block.attack)}`) : ''}
                        </Typography>
                        {block.groups.map((group, g) => (
                            <Typography key={g} variant="body2" sx={{ pl: 1.5 }}>
                                <Box component="span" sx={{ fontWeight: 700 }}>
                                    {groupLabel(group)}
                                </Box>
                                {/* A contagem de slots só é escrita onde a AON escreve:
                                    em espontânea. Em preparada, o número de magias
                                    preparadas JÁ é o número de slots. */}
                                {block.kind === 'spontaneous' && group.slots !== null && (
                                    <Box component="span" sx={{ color: MUTED }}>
                                        {' '}({group.slots} {group.slots === 1 ? 'slot' : 'slots'})
                                    </Box>
                                )}{' '}
                                {group.spells.map((entry, e) => (
                                    <Box component="span" key={`${entry.name}-${e}`}>
                                        {e > 0 ? ', ' : ''}
                                        <RuleTip name={entry.name} kind="spell" plain={!!use}>
                                            <Usable use={use} item={{ kind: 'spell', block, group, name: entry.name }}>{formatSpellEntry(entry)}</Usable>
                                        </RuleTip>
                                    </Box>
                                ))}
                                {/* Slot que abriu com o nível novo fica visível e vazio:
                                    a ferramenta não escolhe magia pelo GM. */}
                                {group.empty > 0 && (
                                    <Box component="span" sx={{ color: MUTED, fontStyle: 'italic' }}>
                                        {group.spells.length > 0 ? ', ' : ''}
                                        {group.empty}{' '}
                                        {/* Onde a contagem de slots já foi escrita (espontânea),
                                            repeti-la aqui viraria "4 slots — 4 slots vazios". */}
                                        {block.kind === 'spontaneous' || group.spells.length > 0
                                            ? (group.empty === 1 ? tr('vazio', 'empty') : tr('vazios', 'empty'))
                                            : (group.empty === 1 ? tr('slot vazio', 'empty slot') : tr('slots vazios', 'empty slots'))}
                                    </Box>
                                )}
                            </Typography>
                        ))}
                    </Box>
                ))}

                {abilities.length > 0 && (
                    <>
                        <Rule />
                        {abilities.map((ability, i) => (
                            <Typography key={i} variant="body2" sx={{ mb: 0.5 }}>
                                {/* "Grab", "Ferocity" e afins vêm da AON só com nome e
                                    ação: a regra inteira mora na caixinha. */}
                                <RuleTip name={ability.name} kind="creature-ability" plain={!!use?.can({ kind: 'ability', ability })}>
                                    <Usable use={use} item={{ kind: 'ability', ability }}><Label>{ability.name}</Label></Usable>
                                </RuleTip>
                                {ability.actions && (
                                    <Box component="span" sx={{ color: GOLD_DEEP, fontWeight: 700 }}> {actionGlyph(ability.actions)}</Box>
                                )}
                                {ability.traits.length > 0 && (
                                    <Box component="span" sx={{ color: MUTED }}> ({ability.traits.map(translateTrait).join(', ')})</Box>
                                )}{' '}
                                {/* Condição citada na prosa ("frightened 2") abre a
                                    regra dela sem tirar o GM da ficha. */}
                                {splitConditions(ability.text).map((seg, s) => (
                                    seg.term
                                        ? <RuleTip key={s} name={seg.term} kind="condition">{seg.text}</RuleTip>
                                        : <Box component="span" key={s}>{seg.text}</Box>
                                ))}
                            </Typography>
                        ))}
                    </>
                )}

                <Rule />

                <Typography variant="caption" sx={{ color: MUTED, display: 'block' }}>
                    {LABELS.source}: {source.source ?? 'Archives of Nethys'}
                    {source.family ? ` • ${source.family}` : ''}
                    {source.level !== monster.level ? tr(` • ficha original de nível ${source.level}`, ` • original sheet at level ${source.level}`) : ''}
                </Typography>
            </Box>
        </Card>
        </LightTheme>
    )
}
