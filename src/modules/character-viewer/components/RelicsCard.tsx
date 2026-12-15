import { AttackEmblem } from './AttackEmblem'
import { collectionTile } from './sheetStyles'
import { AutoAwesome, Diamond, Lock, Whatshot, SwapHoriz } from '@mui/icons-material'
import { chrome, displayFont, gold, green, greenInk } from '../../../theme'
import { Box, Button, Card, CardContent, Chip, Stack, Typography } from '@mui/material'
import type { BuildInfo } from '../../../pathbuilder/types'
import type { ConditionModifiers } from '../conditions'
import { costLabel } from '../activities'
import {
    giftActivity, giftMinLevel, giftUnlocked, giftUseKey, houseRelicRunes, relicHealActivity, relicLevel, relicOfWeapon, relicsOf,
    type RelicEntry, type RelicRune, type RelicGift, type RelicTier,
} from '../relics'
import { ActivityBody } from './ActivityButton'
import { ScrapShotButton } from './ScrapShotButton'
import { HealActivityButton } from './HealActivityButton'
import { fetchItemDescription, fetchSpecialDescription, getCachedItem, getCachedSpecial } from '../../../services/descriptions'
import type { DescriptionRequest } from './DescriptionDrawer'
import type { MythicPointsApi } from './useMythicPoints'
import { ItemArt } from './ItemArt'
import type { ItemArtApi } from './useItemArt'
import { charSlug } from '../charId'
import { tr } from '../../../i18n'

interface Props {
    build: BuildInfo
    mods: ConditionModifiers
    mythicPoints: MythicPointsApi
    onSelect: (req: DescriptionRequest) => void
    /** As imagens do Inventário (campo `art`): a da relíquia mora junto, pela chave do nome dela. */
    art: ItemArtApi
}

/** A regra do poder para o cartão da mesa: o texto do catálogo, ou a descrição da AON (traduzida) do poder. */
const giftRule = async (gift: RelicGift): Promise<string | null> => {
    if (gift.description) return gift.description
    const lookup = gift.lookupName ?? gift.name
    const d = gift.kind === 'rune'
        ? (getCachedItem(lookup) ?? await fetchItemDescription(lookup))
        : (getCachedSpecial(lookup) ?? await fetchSpecialDescription(lookup))
    if (!d?.description || d.translationPending) return null
    return [d.requirements && tr(`Requisitos: ${d.requirements}`, `Requirements: ${d.requirements}`), d.trigger && tr(`Gatilho: ${d.trigger}`, `Trigger: ${d.trigger}`), d.description].filter(Boolean).join('\n')
}

/** "+1 · striking": as runas fundamentais da regra da mesa. */
const houseLabel = (r: RelicRune): string => [r.potency && `+${r.potency}`, r.striking].filter(Boolean).join(' · ')

const TIER_LABEL: Record<RelicTier, string> = { minor: tr('Dádiva menor', 'Minor gift'), major: tr('Dádiva maior', 'Major gift'), grand: tr('Dádiva grandiosa', 'Grand gift') }

/** O custo para mostrar — inclusive a ação livre sem limite, que não ganha botão. */
const activationLabel = (gift: RelicGift): string => {
    const info = giftActivity({ ...gift, activation: { ...gift.activation!, limited: true } })
    return info ? costLabel(info) : ''
}

const Gift = ({ relic, gift, index, build, mods, mythicPoints, onSelect }: Props & { relic: RelicEntry; gift: RelicGift; index: number }) => {
    const level = relicLevel(build)
    const unlocked = giftUnlocked(gift, index, level)
    const info = unlocked ? giftActivity(gift) : null
    const Glyph = !unlocked ? Lock : gift.name.startsWith('Flaming') ? Whatshot : gift.name === 'Shifting' ? SwapHoriz
        : gift.kind === 'rune' ? Diamond : AutoAwesome
    const act = gift.activation
    const heal = unlocked ? relicHealActivity(build, relic, gift) : null

    return (
        <Box sx={{ ...collectionTile, p: 1.75, display: 'flex', flexDirection: 'column', gap: .75,
            '& .MuiButton-root': { minHeight: 38 }, borderStyle: unlocked ? 'solid' : 'dashed' }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <Glyph className="seal" sx={{ borderRadius: 2, p: .875, bgcolor: green.main, color: gold.bright, fontSize: 36 }} />
                <Typography sx={{ fontWeight: 700, color: greenInk.main }}>{gift.name}</Typography>
            </Box>
            <Stack direction="row" alignItems="center" sx={{ flexWrap: 'wrap', gap: 0.75 }}>
                <Chip label={TIER_LABEL[gift.tier]} size="small" variant="outlined" />
                <Chip label={gift.kind === 'rune' ? tr('Runa', 'Rune') : tr('Poder', 'Power')} size="small" />
                {!unlocked && <Chip label={tr(`libera no nível ${giftMinLevel(gift, index)}`, `unlocks at level ${giftMinLevel(gift, index)}`)} size="small" />}
            </Stack>
            {act && (
                <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                    {[
                        activationLabel(gift),
                        act.frequency,
                        act.trigger ? tr(`gatilho: ${act.trigger}`, `trigger: ${act.trigger}`) : null,
                    ].filter(Boolean).join(' · ')}
                </Typography>
            )}
            {gift.facts && unlocked && (
                <Typography variant="body2" sx={{ mt: 0.5, fontWeight: 600 }}>{gift.facts(level)}</Typography>
            )}
            {gift.description && (
                <Typography variant="body2" sx={{ mt: 0.75, whiteSpace: 'pre-line' }}>{gift.description}</Typography>
            )}
            <Stack direction="row" alignItems="center" sx={{ mt: 'auto', pt: .75, flexWrap: 'wrap', gap: 1, '&:empty': { display: 'none' } }}>
                {!gift.description && (
                    <Button
                        size="small"
                        variant="outlined"
                        onClick={() => onSelect({ type: gift.kind === 'rune' ? 'item' : 'special', name: gift.lookupName ?? gift.name })}
                    >
                        {tr('Ver descrição', 'See description')}</Button>
                )}
                {info && gift.special === 'scrap-shot' && <ScrapShotButton build={build} mods={mods} relic={relic} gift={gift} />}
                {heal && <HealActivityButton build={build} mods={mods} activity={heal} />}
                {info && !heal && gift.special !== 'scrap-shot' && (
                    <ActivityBody
                        build={build}
                        mods={mods}
                        mythicPoints={mythicPoints}
                        name={`${relic.name}: ${gift.name}`}
                        usedKey={giftUseKey(relic, gift)}
                        info={info}
                        announce={{ title: gift.name, sub: relic.name, describe: () => giftRule(gift) }}
                    />
                )}
            </Stack>
        </Box>
    )
}

/** A relíquia do personagem, com as dádivas (poderes e runas) e o botão de usar cada ativação. */
export const RelicsCard = (props: Props) => {
    const relics = relicsOf(props.build)
    if (relics.length === 0) return null
    const level = relicLevel(props.build)

    return (
        <>
            {relics.map((relic) => (
                <Card key={relic.id} sx={{ containerType: 'inline-size', borderRadius: 3, borderColor: gold.main }}>
                    <Box className="strike-entry" sx={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 1.5, p: 2, justifyContent: 'space-between',
                        color: chrome.text, background: `radial-gradient(ellipse at left, ${green.mid}, ${green.deepest} 85%)`,
                        '& .MuiChip-root': { color: chrome.text, border: `1px solid ${gold.bright}66`, bgcolor: chrome.active, maxWidth: '100%' },
                        '& .MuiButtonBase-root': { color: chrome.textSoft, bgcolor: chrome.active, ml: 0, opacity: 1 },
                    }}>
                            {!props.art.artOf(relic.name) && <AttackEmblem name={props.build.weapons?.find(w => relicOfWeapon(props.build, w)?.id === relic.id)?.name} />}
                            {props.art.artOf(relic.name) && <ItemArt slug={charSlug(props.build)} name={relic.name} label={relic.name} art={props.art} reserve={false} size={88} />}
                            <Box sx={{ minWidth: 0, flex: 1, '@container (max-width: 500px)': { order: 1, flexBasis: '100%' } }}>
                                <Typography variant="overline" color={gold.bright} sx={{ fontWeight: 700, letterSpacing: '0.06em' }}>
                                    {tr('Relíquia · nível ', 'Relic · level ')}{level}
                                </Typography>
                                <Typography variant="h5" sx={{ fontFamily: displayFont, overflowWrap: 'anywhere', fontWeight: 700, lineHeight: 1.2 }}>{relic.name}</Typography>
                                <Stack direction="row" sx={{ flexWrap: 'wrap', gap: 0.5, mt: 0.75 }}>
                                    {relic.on?.kind === 'weapon' && relic.on.weapon !== relic.name && <Chip label={relic.on.weapon} size="small" variant="outlined" />}
                                    {relic.on?.kind === 'armor' && <Chip label={tr("Armadura", 'Armor')} size="small" variant="outlined" />}
                                    {relic.on?.kind === 'armor' && relic.on.clothing && <Chip label={tr('Roupa (conta como armadura)', 'Clothing (counts as armor)')} size="small" variant="outlined" />}
                                    {relic.on?.kind === 'item' && <Chip label={relic.on.name} size="small" variant="outlined" />}
                                    {relic.aspects?.map((a) => <Chip key={a} label={a} size="small" />)}
                                </Stack>
                            </Box>
                            {!props.art.artOf(relic.name) && <ItemArt slug={charSlug(props.build)} name={relic.name} label={relic.name} art={props.art} reserve={false} size={42} />}
                    </Box>
                    <CardContent>
                        {relic.description && (
                            <Typography variant="body2" sx={{ lineHeight: 1.6, whiteSpace: 'pre-line' }}>{relic.description}</Typography>
                        )}
                        {houseRelicRunes(relic) && (
                            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.75 }}>
                                {tr(`Concessão da mesa para esta arma: ${houseLabel(houseRelicRunes(relic)!)} (já no ataque e no dano da aba Combate).`, `Table grant for this weapon: ${houseLabel(houseRelicRunes(relic)!)} (already in the Combat tab's attack and damage).`)}
                            </Typography>
                        )}
                        <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(min(100%,275px),1fr))', gap: 1.5, mt: 2 }}>
                            {relic.gifts.map((gift, idx) => (
                                <Gift key={gift.id} {...props} relic={relic} gift={gift} index={idx} />
                            ))}
                        </Box>
                    </CardContent>
                </Card>
            ))}
        </>
    )
}
