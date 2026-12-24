import { ItemPortrait } from '../../../components/item-portraits/ItemPortrait'
import { useFavorites } from '../components/favoriteContext'
import { Pin } from '../components/SheetFavorites'
import { useSheetReadOnly } from '../sheetAccess'
import { AttackEmblem } from '../components/AttackEmblem'
import { CollectionTitle } from '../components/SheetCollection'
import { useMemo, memo, useState } from 'react'
import { Box, Button, ButtonBase, IconButton, Card, CardContent, Typography, Stack, Chip, Divider, Link, Tooltip } from '@mui/material'
import { Casino as DiceIcon, Edit as EditIcon } from '@mui/icons-material'
import type { BuildInfo, Weapon } from '../../../pathbuilder/types'
import { weaponDamageFormula } from '../../../pathbuilder/weapon'
import {
    actionSymbol,
    signed,
    isMythicCharacter,
    mythicProficiencyDelta,
    MYTHIC_COLOR,
} from '../helpers'
import { unarmedAttacks } from '../unarmed'
import { magicWeaponRules, type MagicWeaponRules } from '../magicWeapons'
import { customRunesOf, itemDisplayName, itemRuneNames, type CustomRune } from '../customRunes'
import { relicNameOfWeapon, relicOfArmor, relicOfWeapon } from '../relics'
import type { DescriptionRequest } from '../components/DescriptionDrawer'
import type { SizeEffectApi } from '../components/useSizeEffect'
import { SIZE_EFFECTS, sizeEffectApplies, sizeLabel, type SizeEffectId } from '../sizeEffects'
import { meleeBonusParts } from '../rage'
import { sharedMod, type AppliedMod, type ConditionModifiers } from '../conditions'
import { ConditionDelta } from '../components/ConditionDelta'
import { MythicNote } from '../components/MythicNote'
import { TraitChips } from '../components/TraitChips'
import { AttackNameDialog } from '../components/AttackNameDialog'
import { unarmedNameKey, weaponNameKey } from '../attackNames'
import type { AttackNamesApi } from '../components/useAttackNames'
import { TrackChanges, Bolt } from '@mui/icons-material'
import { chrome, gold, green, greenInk, CONDITION_COLOR } from '../../../theme'

import { useCharacterShield } from '../components/useShield'
import { useGear } from '../../../services/gear'
import { homebrewGear } from '../homebrewGear'
import { DEFAULT_STRIKE_OPTIONS, planStrike, weaponStrike } from '../strikes'
import type { RollRequest } from '../components/RollDialog'
import { locale, tr } from '../../../i18n'

interface Props {
    build: BuildInfo
    mods: ConditionModifiers
    onRoll: (req: RollRequest) => void
    /** Abre a magia que a ativação de uma runa homebrew imita. */
    onSelect: (req: DescriptionRequest) => void
    /** Enlarge/Shrink da runa — o botão mora no card da armadura. */
    sizeEffect: SizeEffectApi
    /** Apelidos das armas e ataques (só apresentação). */
    attackNames: AttackNamesApi
}

/** O nome na ficha: o apelido do jogador (com o original embaixo) ou só o original, e o lápis que edita. */
const AttackTitle = ({ nickname, original, titleVariant, onEdit }: { nickname?: string; original: string; titleVariant: 'h6' | 'body1'; onEdit: () => void }) => (
    <Box sx={{ minWidth: 0 }}>
        <Typography variant={titleVariant} component="div" sx={{ fontWeight: 700, lineHeight: 1.2, overflowWrap: 'break-word' }}>
            {nickname ?? original}
            <IconButton size="small" onClick={onEdit} aria-label={tr(`Dar nome próprio a ${original}`, `Give ${original} a custom name`)} sx={{ ml: 0.5, p: 0.5, verticalAlign: 'baseline' }}>
                <EditIcon sx={{ fontSize: 16 }} />
            </IconButton>
        </Typography>
        {nickname && (
            // O nome completo (runas, material…) fica logo abaixo, legível: apelido em cima, regras claras embaixo.
            <Typography variant="body2" color="text.secondary" sx={{ display: 'block', lineHeight: 1.3, mt: 0.25, overflowWrap: 'break-word' }}>
                {original}
            </Typography>
        )}
    </Box>
)

const CombatSectionView = ({ build, mods, onRoll, onSelect, sizeEffect, attackNames }: Props) => {
    // Qual arma/ataque está tendo o nome editado: a chave, o nome original e o apelido de agora.
    const [renaming, setRenaming] = useState<{ key: string; original: string; art: string; base?: string } | null>(null)
    const weapons = useMemo(() => build.weapons ?? [], [build.weapons])
    // Traços das armas (AON): dizem o atributo do ataque, o MAP e o crítico.
    // Arma caseira (o braço da relíquia): os traços vêm do catálogo, não da AON.
    const gear = useGear(useMemo(() => weapons.filter((w) => !homebrewGear(build, w.name)).map((w) => w.name), [weapons, build]))
    const pins = useFavorites()
    const quick = pins.mode !== 'all'
    const unarmed = unarmedAttacks(build).filter(u => pins.mode !== 'favorites' || pins.show('combat', unarmedNameKey(u.id)))
    const armor = build.armor ?? []
    const shieldAc = useCharacterShield(build).view?.acBonus ?? 0
    // O Pathbuilder não diz se a arma é de FOR ou de DES, então no número entra
    // só o que penaliza os dois; o resto vira aviso ao lado.
    const anyAttack = sharedMod(mods, ['attackStr', 'attackDex'])
    const extraStr = mods.total.attackStr - anyAttack
    const extraDex = mods.total.attackDex - anyAttack
    // A proficiência mítica **substitui** a da arma, não soma por cima: o
    // delta desconta o que já está embutido no ataque do Pathbuilder.
    const mythic = isMythicCharacter(build)
    const unarmedMythicDelta = mythicProficiencyDelta(build.level, build.proficiencies.unarmed ?? 0)
    const isEmpty = weapons.length === 0 && unarmed.length === 0 && armor.length === 0 && !build.acTotal

    if (isEmpty) {
        return <EmptyMsg>{tr('Sem armas ou armadura na ficha.', 'No weapons or armor on the sheet.')}</EmptyMsg>
    }

    return (
        <Stack spacing={1.5}>
            {weapons.map((w, idx) => {
                const key = weaponNameKey(build, w)
                if (pins.mode === 'favorites' && !pins.show('combat', key)) return null
                const g = homebrewGear(build, w.name) ?? gear[w.name]
                const strike = weaponStrike(build, w, g && g.kind === 'weapon' ? g : null)
                // Com os traços, o ataque é o exato (atributo certo, condição certa);
                // sem eles, só o que pesa nos dois atributos, e o resto vira aviso.
                const known = strike.traits.known
                const plan = known ? planStrike(build, strike, mods, DEFAULT_STRIKE_OPTIONS) : null
                const shown = plan ? plan.attackTotal : w.attack + anyAttack
                // Relíquia: o nome dela é o título (o do jogador, se ele renomeou); o técnico da arma fica no Inventário.
                const technical = itemDisplayName(build, w, 'weapon')
                const relicName = relicNameOfWeapon(build, w)
                const nickname = attackNames.names[weaponNameKey(build, w)] ?? (relicName && relicName !== technical ? relicName : undefined)
                if (quick) return <QuickStrike key={key} id={key} name={relicName ?? w.name} base={w.name} label={nickname ?? technical} attack={shown}
                    damage={weaponDamageFormula(w)} roll={() => onRoll({ kind: 'weapon', weapon: w, nickname })} />
                return (
                <Card className="strike-entry" key={`${w.name}-${idx}`} sx={{ borderRadius: 3, background: `linear-gradient(115deg, ${gold.main}16, transparent 60%)` }}>
                    <CardContent>
                        {/* Quebra de linha em vez de espremer: no painel do mapa a janela é larga (breakpoint `sm`), mas a coluna tem ~420px. */}
                        <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="center" alignItems="center" spacing={1} useFlexGap sx={{ flexWrap: { sm: 'wrap' } }}>
                            <Pin group="combat" id={key} label={nickname ?? technical} />
                            <StrikeButton name={relicName ?? w.name} base={w.name}
                                rollLabel={nickname ?? (w.display || w.name)}
                                onRoll={() => onRoll({ kind: 'weapon', weapon: w, nickname })}
                            />
                            <Box sx={{ flex: { xs: '1 1 auto', sm: '1 1 200px' }, minWidth: 0, maxWidth: '100%', overflowWrap: 'anywhere', textAlign: 'center' }}>
                                <AttackTitle
                                    titleVariant="h6"
                                    nickname={nickname}
                                    original={technical}
                                    onEdit={() => setRenaming({ key: weaponNameKey(build, w), original: itemDisplayName(build, w, 'weapon'), art: relicName ?? w.name, base: w.name })}
                                />
                                <Stack direction="row" spacing={0.75} sx={{ flexWrap: 'wrap', gap: 0.5, mt: 0.75, justifyContent: 'center' }}>
                                    <Chip label={tr(`Proficiência: ${capitalize(w.prof)}`, `Proficiency: ${capitalize(w.prof)}`)} size="small" variant="outlined" />
                                    {w.qty > 1 && <Chip label={`x${w.qty}`} size="small" variant="outlined" />}
                                    {itemRuneNames(build, w, 'weapon').map((r) => (
                                        <Chip key={r} icon={<ItemPortrait name={r} size={20} fallback={null} />} label={r} size="small" sx={{ textTransform: 'capitalize' }} />
                                    ))}
                                    {relicOfWeapon(build, w)?.aspects?.map((asp) => <Chip key={asp} label={asp} size="small" />)}
                                </Stack>
                                {g && g.kind === 'weapon' && <TraitChips traits={g.traits} />}
                            </Box>
                            <AttackStats
                                attack={signed(shown)}
                                attackDelta={shown - w.attack}
                                attackBase={w.attack}
                                attackHint={known ? `MAP ${strike.traits.agile ? '−4 / −8' : '−5 / −10'}` : undefined}
                                // A proficiência mítica troca a do rank que o ataque DE FATO usa
                                // (o guerreiro é Mestre no grupo, não na categoria).
                                mythicAttack={mythic && strike.profRank != null
                                    ? shown + mythicProficiencyDelta(build.level, strike.profRank)
                                    : null}
                                byAbility={known ? null : <ByAbilityHint str={extraStr} dex={extraDex} damage={mods.total.damageStr} />}
                                damage={`${weaponDamageFormula(w)} ${damageTypeLabel(w.damageType)}`.trim()}
                                bonuses={strike.traits.ranged ? [] : meleeBonusParts(mods, { agile: strike.traits.agile, name: w.name })}
                                extra={w.extraDamage?.length ? w.extraDamage.map((d) => `+ ${d}`).join(' ') : undefined}
                            />
                        </Stack>
                        <WeaponProfiles weapon={w} conditionDelta={shown - w.attack} />
                        {customRunesOf(build, w, 'weapon').map((r) => (
                            <CustomRuneBox key={r.name} rune={r} build={build} sizeEffect={sizeEffect} onSelect={onSelect} />
                        ))}
                    </CardContent>
                </Card>
                )
            })}

            {quick && unarmed.map(u => {
                const key = unarmedNameKey(u.id)
                const nickname = attackNames.names[key]
                return <QuickStrike key={key} id={key} name={u.en || u.name} label={nickname ?? u.name}
                    attack={u.attack + unarmedDelta(mods, u.usesDex)} damage={u.damage}
                    roll={() => onRoll({ kind: 'unarmed', attack: u, nickname })} />
            })}
            {!quick && <>
            {unarmed.length > 0 && (
                <Card sx={{ borderRadius: 3 }}>
                    <CollectionTitle mark="strike">{tr('Ataques Desarmados', 'Unarmed Attacks')}</CollectionTitle>
                    <CardContent>
                        <Stack spacing={0} sx={{ mt: 1 }} divider={<Divider flexItem />}>
                            {unarmed.map((u) => (
                                <Stack
                                    className="strike-entry" key={u.id}
                                    direction={{ xs: 'column', sm: 'row' }}
                                    justifyContent="center"
                                    alignItems="center"
                                    spacing={1}
                                    useFlexGap
                                    sx={{ py: 1.25, flexWrap: { sm: 'wrap' } }}
                                >
                                    <Pin group="combat" id={unarmedNameKey(u.id)} label={attackNames.names[unarmedNameKey(u.id)] ?? u.name} />
                                    <StrikeButton name={u.en || u.name}
                                        rollLabel={attackNames.names[unarmedNameKey(u.id)] ?? u.name}
                                        onRoll={() => onRoll({ kind: 'unarmed', attack: u, nickname: attackNames.names[unarmedNameKey(u.id)] })}
                                    />
                                    <Box sx={{ flex: { xs: '1 1 auto', sm: '1 1 200px' }, minWidth: 0, maxWidth: '100%', overflowWrap: 'anywhere', textAlign: 'center' }}>
                                        <AttackTitle
                                            titleVariant="body1"
                                            nickname={attackNames.names[unarmedNameKey(u.id)]}
                                            original={u.en && u.en !== u.name ? `${u.name} (${u.en})` : u.name}
                                            onEdit={() => setRenaming({ key: unarmedNameKey(u.id), original: u.name, art: u.en || u.name })}
                                        />
                                        <Stack direction="row" spacing={0.5} sx={{ flexWrap: 'wrap', gap: 0.5, mt: 0.75, justifyContent: 'center' }}>
                                            <Chip
                                                label={u.source}
                                                size="small"
                                                color={u.choice ? 'default' : 'primary'}
                                                sx={{ height: 22, fontSize: '0.7rem' }}
                                            />
                                            {u.choice && (
                                                <Chip label={tr("à escolha", 'your choice')} size="small" variant="outlined" sx={{ height: 22, fontSize: '0.7rem' }} />
                                            )}
                                        </Stack>
                                        {/* Todo ataque desarmado tem o traço Unarmed (Punho na AON; Howl of the Wild pg. 22 nos animais); a tabela só guarda os que mudam a conta. */}
                                        <TraitChips traits={[...u.traits, 'unarmed']} />
                                    </Box>
                                    <AttackStats
                                        attack={signed(u.attack + unarmedDelta(mods, u.usesDex))}
                                        attackDelta={unarmedDelta(mods, u.usesDex)}
                                        attackBase={u.attack}
                                        mythicAttack={mythic
                                            ? u.attack + unarmedDelta(mods, u.usesDex) + unarmedMythicDelta
                                            : null}
                                        attackHint={`MAP ${u.map}`}
                                        damage={`${u.damage} ${u.damageType}`}
                                        damageDelta={mods.total.damageStr}
                                        bonuses={meleeBonusParts(mods, { agile: u.agile, name: u.name })}
                                        extra={u.extraDamage?.length ? u.extraDamage.map((d) => `+ ${d}`).join(' ') : undefined}
                                    />
                                </Stack>
                            ))}
                        </Stack>
                        {distinctNotes(unarmed).map((n) => (
                            <Typography key={n} variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1, fontStyle: 'italic' }}>
                                {n}
                            </Typography>
                        ))}
                    </CardContent>
                </Card>
            )}

            {mythic && (weapons.length > 0 || unarmed.length > 0) && (
                <MythicNote sx={{ px: 0.5 }} />
            )}

            {(armor.length > 0 || build.acTotal) && (
                <Card sx={{ borderRadius: 3 }}>
                    <CollectionTitle mark="armor">{tr('Armadura', 'Armor')}</CollectionTitle>
                    <CardContent>
                        {armor.length > 0 ? (
                            <Stack spacing={1} sx={{ mt: 1 }}>
                                {armor.map((a, idx) => (
                                    <Box key={`${a.name}-${idx}`}>
                                        {/* Relíquia: o nome dela é o título; o técnico do Pathbuilder fica no Inventário. */}
                                        <Typography sx={{ fontWeight: 600, display: 'flex', alignItems: 'center', gap: 1 }}>
                                            <ItemPortrait name={relicOfArmor(build, a)?.name ?? a.name} base={a.name} />
                                            {relicOfArmor(build, a)?.name ?? itemDisplayName(build, a, 'armor')}
                                        </Typography>
                                        <Stack direction="row" spacing={0.5} sx={{ flexWrap: 'wrap', gap: 0.5, mt: 0.5 }}>
                                            <Chip label={capitalize(a.prof)} size="small" variant="outlined" />
                                            {(() => {
                                                const r = relicOfArmor(build, a)
                                                return r && (
                                                    <>
                                                        {r.on?.kind === 'armor' && r.on.clothing && <Chip label={tr('Roupa (conta como armadura)', 'Clothing (counts as armor)')} size="small" variant="outlined" />}
                                                        {r.aspects?.map((asp) => <Chip key={asp} label={asp} size="small" />)}
                                                    </>
                                                )
                                            })()}
                                            {a.pot > 0 && <Chip label={tr(`+${a.pot} potência`, `+${a.pot} potency`)} size="small" variant="outlined" />}
                                            {a.worn && <Chip label={tr("Vestida", 'Worn')} size="small" color="primary" />}
                                            {itemRuneNames(build, a, 'armor').map((r) => (
                                                <Chip key={r} icon={<ItemPortrait name={r} size={20} fallback={null} />} label={r} size="small" sx={{ textTransform: 'capitalize' }} />
                                            ))}
                                        </Stack>
                                        {customRunesOf(build, a, 'armor').map((r) => (
                                            <CustomRuneBox key={r.name} rune={r} build={build} sizeEffect={sizeEffect} onSelect={onSelect} />
                                        ))}
                                    </Box>
                                ))}
                            </Stack>
                        ) : (
                            <Typography color="text.secondary" sx={{ mt: 1, fontStyle: 'italic' }}>
                                {tr('Sem armadura — CA de desarmado.', 'No armor — unarmored AC.')}</Typography>
                        )}
                        {build.acTotal && (
                            <Box
                                sx={{
                                    // Cinco colunas fixas espremiam "CA total"
                                    // em duas linhas num celular; a grade
                                    // reflui para duas ou três por linha.
                                    display: 'grid',
                                    gridTemplateColumns: 'repeat(auto-fit, minmax(72px, 1fr))',
                                    gap: 1.5,
                                    mt: 2,
                                    pt: 2,
                                    borderTop: '1px solid',
                                    borderColor: 'divider',
                                }}
                            >
                                <MiniStat
                                    label={shieldAc ? tr('CA (escudo erguido)', 'AC (shield raised)') : tr('CA total', 'Total AC')}
                                    value={build.acTotal.acTotal + mods.total.ac + shieldAc}
                                    delta={mods.total.ac}
                                    base={build.acTotal.acTotal}
                                />
                                <MiniStat label={tr("Prof.", 'Prof.')} value={signed(build.acTotal.acProfBonus)} />
                                <MiniStat label={tr("Atr.", 'Attr.')} value={signed(build.acTotal.acAbilityBonus)} />
                                <MiniStat label="Item" value={signed(build.acTotal.acItemBonus)} />
                                {build.acTotal.shieldBonus != null && (
                                    <MiniStat label={tr("Escudo", 'Shield')} value={signed(build.acTotal.shieldBonus)} />
                                )}
                            </Box>
                        )}
                    </CardContent>
                </Card>
            )}
            <AttackNameDialog
                key={renaming?.key ?? 'none'}
                open={!!renaming}
                original={renaming?.original ?? ''}
                art={renaming?.art ?? ''}
                base={renaming?.base}
                current={renaming ? (attackNames.names[renaming.key] ?? '') : ''}
                onSave={(name) => { if (renaming) attackNames.setName(renaming.key, name) }}
                onClose={() => setRenaming(null)}
            />
            </>}
        </Stack>
    )
}

/**
 * Perfis situacionais da arma: o Pathbuilder exporta um conjunto de números só,
 * o do caso padrão. Uma Gloom Blade no escuro ataca e dana mais, e sem isto o
 * jogador não tem como saber na mesa. As regras vêm de `magicWeapons.ts`.
 */
const WeaponProfiles = ({ weapon, conditionDelta }: { weapon: Weapon; conditionDelta: number }) => {
    const rules = magicWeaponRules(weapon.name)
    if (!rules) return null

    const rows = profileRows(weapon, rules, conditionDelta)

    return (
        <Box sx={{ mt: 2, pt: 1.5, borderTop: '1px solid', borderColor: 'divider' }}>
            <Typography variant="overline" sx={{ fontWeight: 700, letterSpacing: '0.06em', color: 'primary.light' }}>
                {tr('Quando fica mais forte', 'When it gets stronger')}</Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 1.25 }}>
                {rules.summary}
            </Typography>

            <Stack spacing={1}>
                {rows.map((row) => (
                    <Box
                        key={row.when}
                        sx={{
                            px: 1.25,
                            py: 0.75,
                            borderRadius: 1,
                            border: '1px solid',
                            borderColor: 'divider',
                            // O perfil padrão é o número que já está no card
                            // acima; os melhores é que precisam saltar aos olhos.
                            backgroundColor: row.base ? 'transparent' : 'action.hover',
                        }}
                    >
                        <Typography sx={{ fontSize: '0.78rem', fontWeight: 700, lineHeight: 1.3 }}>
                            {row.when}
                        </Typography>
                        {/* Irmãos em JSX não têm ponto de quebra: flex com wrap
                            para os dois números não vazarem em 320px. */}
                        <Stack direction="row" sx={{ flexWrap: 'wrap', columnGap: 1.5, rowGap: 0.25, mt: 0.25 }}>
                            <Typography variant="body2">
                                <Box component="span" sx={{ color: 'text.secondary' }}>{tr('Ataque ', 'Attack ')}</Box>
                                <Box component="span" sx={{ fontWeight: 700 }}>{signed(row.attack)}</Box>
                            </Typography>
                            <Typography variant="body2">
                                <Box component="span" sx={{ color: 'text.secondary' }}>{tr('Dano ', 'Damage ')}</Box>
                                <Box component="span" sx={{ fontWeight: 700 }}>{row.damage}</Box>
                                {row.extra.length > 0 && (
                                    <Box component="span" sx={{ color: 'text.secondary' }}>
                                        {' '}{row.extra.map((d) => `+ ${d}`).join(' ')}
                                    </Box>
                                )}
                            </Typography>
                        </Stack>
                    </Box>
                ))}
            </Stack>

            {rules.notes?.map((n) => (
                <Typography key={n} variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1, fontStyle: 'italic' }}>
                    {n}
                </Typography>
            ))}
            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1 }}>
                {rules.source}
            </Typography>
        </Box>
    )
}

/**
 * Runa homebrew (`customRunes.ts`): não tem entrada na AON, então o texto
 * inteiro mora aqui. A ativação de mudar de tamanho é um liga/desliga: ligar
 * aplica o efeito na ficha (Desajeitado, dano), na Iniciativa e no token do
 * mapa; desligar volta tudo ao normal. As magias abrem no drawer no rank certo.
 */
const CustomRuneBox = ({ rune, build, sizeEffect, onSelect }: {
    rune: CustomRune
    build: BuildInfo
    sizeEffect: SizeEffectApi
    onSelect: (req: DescriptionRequest) => void
}) => (
    <Box sx={{ mt: 1.5, pt: 1.5, borderTop: '1px solid', borderColor: 'divider' }}>
        <Typography variant="overline" sx={{ fontWeight: 700, letterSpacing: '0.06em', color: 'primary.light' }}>
            {tr('Runa ', 'Rune ')}{rune.name} · Item {rune.level}
        </Typography>
        <Stack direction="row" sx={{ flexWrap: 'wrap', gap: 0.5, mb: 1 }}>
            {rune.traits.map((t) => (
                <Chip key={t} label={t} size="small" variant="outlined" sx={{ height: 22, fontSize: '0.7rem' }} />
            ))}
            <Chip label="Homebrew" size="small" sx={{ height: 22, fontSize: '0.7rem' }} />
        </Stack>
        <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
            {rune.source} · {rune.price} · {rune.usage}
        </Typography>
        <Typography variant="body2" sx={{ mt: 1 }}>
            {rune.description}
        </Typography>

        {rune.activations.map((act) => (
            <Box
                key={act.name}
                sx={{ mt: 1.25, px: 1.25, py: 1, borderRadius: 1, border: '1px solid', borderColor: 'divider', backgroundColor: 'action.hover' }}
            >
                <Typography variant="body2">
                    <Box component="span" sx={{ fontWeight: 700 }}>
                        {tr('Ativar — ', 'Activate — ')}{act.name} {actionSymbol(act.actions)}
                    </Box>
                    {' '}({act.traits.join(', ')})
                    {act.frequency && <>; <Box component="span" sx={{ fontWeight: 700 }}>{tr('Frequência', 'Frequency')}</Box> {act.frequency}</>}
                    ; <Box component="span" sx={{ fontWeight: 700 }}>{tr('Efeito', 'Effect')}</Box> {act.effect}
                </Typography>
                {act.sizeEffects && (
                    <SizeToggle ids={act.sizeEffects} build={build} api={sizeEffect} onSelect={onSelect} />
                )}
            </Box>
        ))}

        {rune.notes?.map((n) => (
            <Typography key={n} variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1, fontStyle: 'italic' }}>
                {n}
            </Typography>
        ))}
    </Box>
)

const sinceText = (ms?: number) =>
    ms ? tr(` desde ${new Date(ms).toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' })}`, ` since ${new Date(ms).toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' })}`) : ''

/**
 * Os botões da ativação. Ligado, mostra o que vale agora e o "Voltar ao
 * normal"; desligado, um botão por efeito — travados depois do uso do dia.
 */
const SizeToggle = ({ ids, build, api, onSelect }: {
    ids: SizeEffectId[]
    build: BuildInfo
    api: SizeEffectApi
    onSelect: (req: DescriptionRequest) => void
}) => {
    const { stored, effect } = api
    const base = build.sizeName

    if (effect) {
        return (
            <Box
                sx={{
                    mt: 1.25,
                    px: 1.25,
                    py: 1,
                    borderRadius: 1,
                    border: '2px solid',
                    borderColor: 'primary.main',
                    backgroundColor: 'background.paper',
                }}
            >
                <Typography sx={{ fontWeight: 700 }}>
                    {tr('Ativo: ', 'Active: ')}{effect.label} — {sizeLabel(effect.size)}{sinceText(stored.since)}
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mt: 0.25 }}>
                    {effect.summary}
                </Typography>
                <Stack direction="row" sx={{ flexWrap: 'wrap', gap: 1, mt: 1 }}>
                    <Button size="small" variant="contained" onClick={api.deactivate}>
                        {tr('Voltar ao normal', 'Back to normal')}</Button>
                    <Button size="small" onClick={() => onSelect({ type: 'spell', name: effect.spell, level: effect.rank })}>
                        {tr('Ver ', 'See ')}{effect.spell}
                    </Button>
                </Stack>
            </Box>
        )
    }

    return (
        <Box sx={{ mt: 1.25 }}>
            <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 1 }}>
                {ids.map((id) => {
                    const def = SIZE_EFFECTS[id]
                    const applies = sizeEffectApplies(id, base)
                    return (
                        <Box key={id}>
                            <Button
                                fullWidth
                                variant="contained"
                                disabled={stored.used || !applies}
                                onClick={() => api.activate(id)}
                                aria-label={tr(`Ativar ${def.label} (${def.spell})`, `Activate ${def.label} (${def.spell})`)}
                            >
                                {def.label} · {def.spell}{def.rank > 2 ? ` ${def.rank}º` : ''}
                            </Button>
                            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                                {applies ? def.summary : tr(`Sem efeito: você já é ${sizeLabel(base)}.`, `No effect: you are already ${sizeLabel(base)}.`)}
                                {' '}
                                <Link
                                    component="button"
                                    variant="body2"
                                    onClick={() => onSelect({ type: 'spell', name: def.spell, level: def.rank })}
                                    sx={{ verticalAlign: 'baseline' }}
                                >
                                    {tr('Ver magia', 'See spell')}</Link>
                            </Typography>
                        </Box>
                    )
                })}
            </Box>
            {stored.used && (
                <Stack direction="row" alignItems="center" sx={{ flexWrap: 'wrap', gap: 1, mt: 1 }}>
                    <Typography variant="body2" color="text.secondary">
                        {tr('Ativação de hoje já usada.', 'Today\'s activation already used.')}</Typography>
                    <Button size="small" onClick={api.recharge}>
                        {tr('Novo dia', 'New day')}</Button>
                </Stack>
            )}
        </Box>
    )
}

/** Uma linha por perfil, começando pelo que a ficha já mostra. */
function profileRows(weapon: Weapon, rules: MagicWeaponRules, conditionDelta: number) {
    const base = weapon.extraDamage ?? []
    return [
        {
            when: rules.baseLabel,
            base: true,
            attack: weapon.attack + conditionDelta,
            damage: weaponDamageFormula(weapon),
            extra: base,
        },
        ...rules.profiles.map((p) => ({
            when: p.when,
            base: false,
            attack: weapon.attack + conditionDelta + (p.attackDelta ?? 0),
            // A runa striking do perfil substitui a da ficha; o resto do dano
            // (dado base, bônus de Força, runas) continua o mesmo.
            damage: weaponDamageFormula({ ...weapon, str: p.striking ?? weapon.str }),
            extra: [...base, ...(p.extraDamage ?? [])],
        })),
    ]
}

function QuickStrike({ id, name, base, label, attack, damage, roll }: {
    id: string; /** De quem é a imagem: a relíquia ou, sem ela, a arma (`base`). */ name: string; base?: string; label: string; attack: number; damage: string; roll: () => void
}) {
    const readOnly = useSheetReadOnly()
    return <Card className="strike-entry" sx={{ display: 'flex', alignItems: 'center', borderRadius: 3, pr: .5 }}>
        <ButtonBase disabled={readOnly} onClick={roll} aria-label={tr(`Rolar golpe com ${label}`, `Roll Strike with ${label}`)}
            sx={{ p: .875, gap: 1.25, textAlign: 'left', flex: 1, minWidth: 0,
                '& .attack-emblem': { width: 52, height: 52 }, '&:hover, &:focus-visible': { bgcolor: gold.main + '22' } }}>
            <ItemPortrait name={name} base={base} size={52} fallback={<AttackEmblem name={base ?? name} />} />
            <Box component="span" sx={{ flex: 1, minWidth: 0, overflowWrap: 'anywhere', fontWeight: 700 }}>
                {label}
                <Typography component="span" variant="body2" sx={{ display: 'block', color: greenInk.main }}>
                    {tr('Ataque', 'Attack')} {signed(attack)} · {tr('Dano', 'Damage')} {damage}
                </Typography>
            </Box>
            {!readOnly && <DiceIcon sx={{ color: greenInk.main }} />}
        </ButtonBase>
        <Pin group="combat" id={id} label={label} />
    </Card>
}

const StrikeButton = ({ name, base, rollLabel, onRoll }: { name: string; base?: string; rollLabel: string; onRoll: () => void }) => (
    <ButtonBase
        disabled={useSheetReadOnly()}
        onClick={onRoll}
        aria-label={tr(`Rolar golpe com ${rollLabel}`, `Roll Strike with ${rollLabel}`)}
        aria-haspopup="dialog"
        sx={{
            flexDirection: 'column', borderRadius: 4, p: .5,
            '&:focus-visible': { outline: `3px solid ${greenInk.main}`, outlineOffset: 2 },
            '&:hover .roll-label, &:focus-visible .roll-label': { bgcolor: green.deepest, color: gold.bright },
            '@media (prefers-reduced-motion: no-preference)': {
                transition: 'transform 180ms ease',
                '&:hover, &:focus-visible': { transform: 'translateY(-2px)' },
                '&:active': { transform: 'scale(.96)' },
            },
        }}
    >
        <ItemPortrait name={name} base={base} size={84} fallback={<AttackEmblem name={base ?? name} />} />
        <Box component="span" className="roll-label" sx={{
            position: 'relative', mt: -1, px: 1.75, py: .5, borderRadius: 5, display: 'flex', gap: .75, alignItems: 'center',
            border: `1px solid ${gold.main}`, bgcolor: green.main, color: chrome.text, fontWeight: 700, fontSize: '.875rem',
        }}>
            <DiceIcon fontSize="small" />{tr('Rolar', 'Roll')}
        </Box>
    </ButtonBase>
)

/** Bloco ataque/dano à direita do card, igual para armas e desarmados. */
const AttackStats = ({ attack, attackHint, attackDelta = 0, attackBase, mythicAttack, byAbility, damage, damageDelta = 0, bonuses = [], extra }: {
    attack: string
    attackHint?: string
    attackDelta?: number
    attackBase?: number
    /** Ataque com proficiência mítica; `null` quando não se aplica. */
    mythicAttack?: number | null
    /** Aviso das penalidades que dependem do atributo do ataque. */
    byAbility?: React.ReactNode
    damage: string
    damageDelta?: number
    /** Bônus de efeito no dano (Enlarge, Fúria), fora da fórmula do Pathbuilder. */
    bonuses?: AppliedMod[]
    extra?: string
}) => (
    <Box
        sx={{
            textAlign: 'center', display: 'flex', flexWrap: 'wrap', gap: 1, width: 'min(100%, 430px)', maxWidth: '100%',
            '& > div': { flex: '1 1 92px', p: 1, minWidth: 0, overflowWrap: 'anywhere', borderRadius: 2,
                bgcolor: greenInk.main + '0c', border: `1px solid ${greenInk.main}33` },
            '& > div:last-child': { bgcolor: gold.main + '0e', borderColor: gold.main + '55' },
            '@media (prefers-reduced-motion: no-preference)': {
                '& .strike-icon': { transition: 'transform 260ms' },
                '& > div:hover .strike-icon': { transform: 'scale(1.2) rotate(-12deg)' },
            },
        }}
    >
        <Box sx={{ flex: 1 }}>
            <StatRow label={tr("Ataque", 'Attack')} value={attack} highlight extra={attackHint} />
            <ConditionDelta delta={attackDelta} base={attackBase} />
            {mythicAttack != null && (
                <Typography sx={{ fontSize: '0.72rem', fontWeight: 700, color: MYTHIC_COLOR }}>
                    ✦ {signed(mythicAttack)}
                </Typography>
            )}
            {byAbility}
        </Box>
        <Box sx={{ flex: 1 }}>
            <StatRow label={tr("Dano", 'Damage')} value={damage} extra={extra} />
            {damageDelta !== 0 && (
                <Typography
                    component="span"
                    sx={{ display: 'block', fontSize: '0.68rem', fontWeight: 700, color: CONDITION_COLOR }}
                >
                    {signed(damageDelta)} {tr('no dano de FOR', 'to STR damage')}</Typography>
            )}
            {bonuses.map((b) => (
                <Typography key={b.from} component="span" sx={{ display: 'block', fontSize: '0.68rem', fontWeight: 700, color: 'primary.light' }}>
                    {signed(b.value)} {b.from}
                </Typography>
            ))}
        </Box>
    </Box>
)

const StatRow = ({ label, value, highlight, extra }: { label: string; value: string; highlight?: boolean; extra?: string }) => (
    <Box sx={{ flex: 1 }}>
        {highlight ? <TrackChanges className="strike-icon" sx={{ color: greenInk.main }} /> : <Bolt className="strike-icon" sx={{ color: gold.deep }} />}
        <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>{label}</Typography>
        <Typography
            variant="h5"
            sx={{ fontWeight: 700, color: highlight ? 'primary.light' : 'text.primary', lineHeight: 1.2 }}
        >
            {value.split(' ')[0]}
            {value.includes(' ') && <Box component="span" sx={{ display: 'block', fontSize: '.9rem', fontWeight: 600 }}>{value.slice(value.indexOf(' ') + 1)}</Box>}
        </Typography>
        {extra && (
            <Typography variant="body2" color="text.secondary" sx={{ lineHeight: 1.3 }}>
                {extra}
            </Typography>
        )}
    </Box>
)

const MiniStat = ({ label, value, delta = 0, base }: {
    label: string
    value: string | number
    delta?: number
    base?: number
}) => (
    <Box sx={{ flex: 1 }}>
        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', fontSize: '0.7rem' }}>
            {label}
        </Typography>
        <Typography sx={{ fontWeight: 600 }}>{value}</Typography>
        <ConditionDelta delta={delta} base={base} align="left" />
    </Box>
)

/**
 * Penalidades que só valem para um dos atributos de ataque. Aparecem à parte
 * porque a arma na ficha não diz se o ataque é de Força ou de Destreza.
 */
const ByAbilityHint = ({ str, dex, damage }: { str: number; dex: number; damage: number }) => {
    const bits = [
        str !== 0 ? `FOR ${signed(str)}` : null,
        dex !== 0 ? `DES ${signed(dex)}` : null,
        damage !== 0 ? tr(`dano de FOR ${signed(damage)}`, `STR damage ${signed(damage)}`) : null,
    ].filter(Boolean) as string[]
    if (bits.length === 0) return null
    return (
        <Tooltip title={tr("Penalidade extra conforme o atributo que a arma usa — a ficha publicada não registra isso.", 'Extra penalty depending on the attribute the weapon uses — the published sheet doesn\'t record that.')}>
            <Typography
                component="span"
                sx={{ display: 'block', fontSize: '0.68rem', fontWeight: 700, color: CONDITION_COLOR, cursor: 'help' }}
            >
                {bits.join(' · ')} {tr('a mais', 'more')}</Typography>
        </Tooltip>
    )
}

/** Desarmado sempre é corpo-a-corpo; o atributo do ataque a gente conhece. */
function unarmedDelta(mods: ConditionModifiers, usesDex: boolean): number {
    return usesDex ? mods.total.attackDex : mods.total.attackStr
}

const EmptyMsg = ({ children }: { children: React.ReactNode }) => (
    <Card>
        <CardContent>
            <Typography color="text.secondary" sx={{ fontStyle: 'italic' }}>
                {children}
            </Typography>
        </CardContent>
    </Card>
)

/** Notas sem repetição — as opções de um mesmo ataque à escolha compartilham a nota. */
function distinctNotes(list: Array<{ note?: string }>): string[] {
    return Array.from(new Set(list.map((u) => u.note).filter((n): n is string => !!n)))
}

const DAMAGE_TYPES: Record<string, string> = {
    B: tr('contundente', 'bludgeoning'),
    P: tr('perfurante', 'piercing'),
    S: tr('cortante', 'slashing'),
}

function damageTypeLabel(type: string): string {
    // "B, P or S": ataque com o tipo de dano à escolha de quem bate (o desarmado do Monge).
    if (/^[bps]\s*(,|or|ou)\s*[bps]/i.test((type || '').trim())) return tr('contundente, perfurante ou cortante', 'bludgeoning, piercing or slashing')
    return DAMAGE_TYPES[(type || '').toUpperCase()] ?? type
}

function capitalize(s: string) {
    return s ? s[0].toUpperCase() + s.slice(1) : s
}

export const CombatSection = memo(CombatSectionView)
