import { ItemPortrait } from '../../../components/item-portraits/ItemPortrait'
import { exprText } from '../../../dice/roll'
import type { Versus } from '../../../dice/verdict'
import { anySave, basicDefense, physicalType } from '../../../dice/targeting'
import { useCombatTargets } from './useCombatTargets'
import { energyChoice, healBranches, healsOrHarms, healTargets, pickedSave } from '../../../dice/perTargetSpells'
import { translateDamageType } from '../../transformation-statblock/i18n'
import { spellTargetRule } from '../../../dice/spellRules'
import { useRollerIdentity } from '../playerDice'
import { useEffect, useMemo, useRef, useState } from 'react'
import {
    Alert,
    Box,
    Button,
    Chip,
    IconButton,
    InputAdornment,
    DialogActions,
    DialogContent,
    FormControlLabel,
    MenuItem,
    Select,
    Stack,
    Switch,
    TextField,
    ToggleButton,
    ToggleButtonGroup,
    Typography,
} from '@mui/material'
import { useArmed, pop } from '../../../motion/motion'
import { Add, Remove, Casino as DiceIcon, WorkspacePremium, FitnessCenter, Backpack, Shield, AutoAwesome, Tune, LocalFireDepartment, TrendingDown, Stars } from '@mui/icons-material'
import type { BuildInfo, SpellDescription, Weapon } from '../../../pathbuilder/types'
import { CombatChoice } from '../../../components/CombatChoices'
import { ExpandMore } from '@mui/icons-material'
import { SpellActions } from './SpellActions'
import { StrikeEffect, StrikeSeal } from './StrikeEffect'
import { chrome, displayFont, gold, green, greenInk, ink, rule, CONDITION_COLOR, MYTHIC_COLOR, PSYCHE_COLOR } from '../../../theme'
import { characterMaxHp, signed, spellcasterStats } from '../helpers'
import { defaultParts, partsByActions, skipsSave } from '../castParts'
import { psycheApplies, psycheDamageBonus } from '../psyche'
import { ampComponents, canAmpPsiCantrips, psiAmpFor } from '../psiAmps'
import { convertTypes, hasConservation, isEnergySpell, type EnergyMode } from '../energy'
import { energyKeyFor, legacyCharKey, slotsKeyFor, usesKeyFor } from '../charId'
import { useEnergy } from './useEnergy'
import { useSpellSlots } from './useSpellSlots'
import { SKILLS, type Check, type CheckPart } from '../checks'
import type { ConditionModifiers } from '../conditions'
import type { MythicPointsApi } from './useMythicPoints'
import type { UnarmedAttack } from '../unarmed'
import { magicWeaponRules } from '../magicWeapons'
import { useGear } from '../../../services/gear'
import { homebrewGear } from '../homebrewGear'
import { postRoll } from '../../../services/rolls'
import {
    DEFAULT_STRIKE_OPTIONS,
    extraEnabled,
    SPEC_KEY,
    critEffectText,
    specActive,
    extraLabel,
    planStrike,
    gravityApplies,
    huntersAimApplies,
    dragonStrikeApplies,
    DRAGON_STRIKE_KEY,
    unarmedStrike,
    weaponStrike,
    type AttackMode,
    type StrikeOptions,
} from '../strikes'
import { damageComponents, formatValue, componentLabel, scaleSpell, type ScaledComponent } from '../heightening'
import { itemDisplayName } from '../customRunes'
import { MAX_DAMAGE_PARTS, assuranceRoll, checkRoll, powerUseRoll, partTypes, strikePartTypes, extraSpellComponents, flurryRoll, isMythicAttackSpell, mapLabel, mythicSpellAttack, raysRoll, treatWoundsRoll, spellRoll, spellstrikeRoll, strikeRoll, withSimplePoison, type SpellAttackInfo } from '../rolls'
import type { TableRoll } from '../../../dice/tableRoll'
import { RollFrame, RollTitle } from './RollFrame'
import { CASCADE_TYPES, hasLaughingShadow, hasSpellstrike, isStudiousSpell, laughingShadowDamage, withLaughingShadow } from '../magus'
import {
    DEADLY_AIM_KEY, FINISHER_KEY, IMPRESSION_KEYS, VICIOUS_SWING_KEY, deadlyAimApplies, deadlyAimBonus, finisherDice, hasRetreatingFinisher,
    impressionKey, impressionOn, impressionRunes, isPreciseStrike, viciousSwingApplies, viciousSwingDice,
} from '../strikeFeats'
import { FIRST_STRIKE_KEY, HUNTERS_AIM_KEY, gravityBonus } from '../ranger'
import {
    KNOWN_WEAKNESSES_CRIT_KEY, KNOWN_WEAKNESSES_KEY, LEAD_KEY, SHARED_STRATAGEM_KEY, STRATAGEM_KEY,
    assuranceResult, hasDeviseAStratagem, hasKnownWeaknesses, hasSharedStratagem, investigationBonus, investigationEligible, investigationParts,
    keenRecollectionBonus, readinessApplies, stratagemCost, stratagemOn,
} from '../investigator'
import { useInvestigator } from './useInvestigator'
import { DEBILITATIONS, hasDebilitatingStrike, hasPoisonWeapon, isSimplePoison, poisonNote, simplePoisonDice, type Debilitation } from '../rogue'
import { initiativeBonus } from '../initiative'
import { availableOptions, hasBattleMedicine, hasContinualRecovery, hasGodlessHealing, hasRiskySurgery, healActionCost, wardMedicTargets, type HealMode } from '../treatWounds'
import { useConditions } from './useConditions'
import { callingOptionFor, mythicOptionFor, type MythicContext, type MythicOption } from '../mythicUse'
import { emotionSurgeFor } from '../relics'
import { SKILL_DEFENSE, skillActionsFor } from '../skillActions'
import { payTime } from './useSpellCast'
import { castTimeOf, hasPrepaidStrike, NO_RESOURCE, pairCast, takePrepaidStrike, type CastResource } from '../spellCast'
import { useSpellCast } from './useSpellCast'
import { useHpTracker } from './useHpTracker'
import { actionCost, applySpend, shortfall, type ActionKind } from '../actions'
import { actionRange, variantFor } from '../actionVariants'
import { variantOptionsFor } from '../cleric'
import { usePoisonOptions } from './usePoisonOptions'
import { useActions } from './useActions'
import { classDc, fearsomeBruteBonus, hasExactingStrike, hasFearsomeBrute } from '../fighter'
import {
    FLURRY_KEY, KI_KEY, KI_TYPES, KI_TYPE_LABEL, STANCE_USE_KEY, STUNNING_KEY,
    flurryCheck, hasStunningBlows, kiStrikeApplies, kiStrikeDice, kiTypeKey, kiTypeOf, perfectStrikeApplies, stunningBlowsNote,
} from '../monk'
import { useUses } from './useUses'
import { useRogue } from './useRogue'
import { usePoisonDef } from './usePoison'
import { actionsKeyFor, conditionsKeyFor, hpKeyFor, investigatorKeyFor, magusKeyFor, rogueKeyFor } from '../charId'
import { useMagus } from './useMagus'
import { useSpellstrike } from './useSpellstrike'
import { SpellstrikePanel } from './SpellstrikePanel'
import { tr } from '../../../i18n'
import { ExtraDiceField } from './ExtraDiceField'
import { FortuneChips } from './FortuneChips'
import { hasTurnBack, isSureStrike, sureStrikeMods, sureStrikeWarnings, TURN_BACK } from '../fortune'
import { conditionParts } from '../checks'
import { useFortune } from './useFortune'
import { clearStratagem, peekStratagem, rollStratagem, useStratagemPending, withStratagemD20 } from '../stratagemPending'
import type { DiceExpr } from '../../../dice/roll'

/**
 * O Golpe aberto pelo "Usar" de um talento (Hunter's Aim, Flurry…, ver `strikeRoutes.ts`): o chip dele já
 * vem ligado. Só abre o diálogo: quem cobra as ações é o Golpe, ao rolar.
 */
export interface StrikePreset {
    feat: string
    /** Chips de situação ligados de saída (nunca gravados no `localStorage`). */
    extrasOn?: Record<string, boolean>
    /** Modo de ataque de saída (arremessar a arma, para o Hunter's Aim). */
    mode?: AttackMode
    /** O talento já pagou o Ponto Mítico e a reação (Arc of Destruction): rola com proficiência mítica sem cobrar de novo. */
    mythicPaid?: boolean
}

/** O que tocar na ficha pede para rolar. */
export type RollRequest =
    | { kind: 'check'; check: Check; note?: string }
    | { kind: 'weapon'; weapon: Weapon; /** Apelido do jogador (`attackNames.ts`): só no título. */ nickname?: string; preset?: StrikePreset }
    | { kind: 'unarmed'; attack: UnarmedAttack; nickname?: string; preset?: StrikePreset }
    | {
        kind: 'spell'
        dc?: number
        name: string
        /** `null` = o bloco não tem os números do ataque. */
        attack: SpellAttackInfo | null
        /** A descrição da AON (traços, salvaguarda, dano por rank); ausente = só o ataque. */
        spell?: SpellDescription | null
        castRank?: number
        /** Conjuração de Psíquico: a psique liberada soma ao dano. */
        psychic?: boolean
        /** De onde sai o que a conjuração gasta: o roll paga ações e recurso (ver `spellCast.ts`). */
        cast?: CastResource
    }

interface Props {
    request: RollRequest | null
    build: BuildInfo
    mods: ConditionModifiers
    mythicPoints: MythicPointsApi
    onClose: () => void
}

/**
 * Diálogo de rolagem da Ficha Virtual: mostra a conta antes de rolar, deixa
 * escolher MAP, dano extra e o mítico, e manda a rolagem para a mesa.
 *
 * O estado muda na hora e a animação só apresenta: o Ponto Mítico é gasto no
 * clique, junto com a rolagem, e o cartão aparece para todos pelo feed.
 */
export const RollDialog = ({ request, build, mods, mythicPoints, onClose }: Props) => {
    if (!request) return null
    const key = request.kind === 'check' ? request.check.label
        : request.kind === 'weapon' ? request.weapon.name
            : request.kind === 'unarmed' ? request.attack.id
                : request.name
    return (
        <RollFrame open onClose={onClose}>
            {/* A `key` zera o estado interno quando o pedido troca com o diálogo aberto. */}
            {request.kind === 'check' && <CheckBody key={key} request={request} build={build} mods={mods} mythicPoints={mythicPoints} onClose={onClose} />}
            {(request.kind === 'weapon' || request.kind === 'unarmed') && (
                <StrikeBody key={key} request={request} build={build} mods={mods} mythicPoints={mythicPoints} onClose={onClose} />
            )}
            {request.kind === 'spell' && <SpellBody key={key} request={request} build={build} mods={mods} mythicPoints={mythicPoints} onClose={onClose} />}
        </RollFrame>
    )
}

interface BodyProps<R> {
    request: R
    build: BuildInfo
    mods: ConditionModifiers
    mythicPoints: MythicPointsApi
    onClose: () => void
}

const sumParts = (parts: CheckPart[]) => parts.reduce((s, p) => s + p.value, 0)

const partIcons = { prof: WorkspacePremium, ability: FitnessCenter, item: Backpack, armor: Shield, condition: LocalFireDepartment,
    mythic: AutoAwesome, map: TrendingDown, base: Stars, other: Tune }

function Memorial({ parts, total, title }: { parts: CheckPart[]; total: number; title?: string }) {
    const armed = useArmed(150)
    return (
        <Box>
            <Box sx={{ display: 'flex', gap: 1, alignItems: 'center', mb: 1.25 }}>
                <Typography sx={{ color: greenInk.main, fontFamily: displayFont, fontWeight: 700 }}>{title ?? tr('Modificador total', 'Total modifier')}{title && parts.length === 1 && ' · ' + parts[0].label}</Typography>
                <Box sx={{ flex: 1, height: '1px', bgcolor: rule }} />
                <Box aria-live="polite" sx={{ py: .25, px: 1.75, borderRadius: 6, bgcolor: green.main, color: chrome.text }}>
                    <Typography key={total} variant="h5" sx={{ fontWeight: 700,
                        '@media (prefers-reduced-motion: no-preference)': { animation: armed ? `${pop} 300ms` : 'none' } }}>{signed(total)}</Typography>
                </Box>
            </Box>
            {(!title || parts.length !== 1) && <Box sx={{ display: 'grid', gap: .75, gridTemplateColumns: 'repeat(auto-fit,minmax(min(100%,76px),1fr))' }}>
                {parts.map((part, i) => {
                    const Icon = partIcons[part.kind]
                    const color = part.kind === 'condition' || part.kind === 'armor' ? CONDITION_COLOR
                        : part.kind === 'mythic' ? MYTHIC_COLOR : part.kind === 'prof' ? gold.deep : greenInk.main
                    return (
                        <Box key={i} sx={{ p: .75, textAlign: 'center', borderRadius: 2, overflowWrap: 'anywhere',
                            background: `linear-gradient(150deg, ${color}19, ${color}06)`, border: `1px solid ${color}33` }}>
                            <Icon sx={{ fontSize: 20, color, display: 'block', mx: 'auto' }} />
                            <Typography variant="body2" sx={{ color: ink.secondary, fontWeight: 600 }}>{part.label}</Typography>
                            <Typography sx={{ color, fontWeight: 700, fontSize: '1.2rem', lineHeight: 1.1 }}>{signed(part.value)}</Typography>
                        </Box>
                    )
                })}
            </Box>}
        </Box>
    )
}

/** Campo de ajuste livre: entra cru, sem a regra de empilhamento. */
const AdjustField = ({ label, value, onChange, compact }: { compact?: boolean; label: string; value: number; onChange: (n: number) => void }) => (
    <TextField
        label={label}
        type="number"
        size="small"
        value={value === 0 ? '' : value}
        placeholder="0"
        onChange={(e) => {
            const n = Math.round(Number(e.target.value))
            onChange(Number.isFinite(n) ? Math.max(-99, Math.min(99, n)) : 0)
        }}
        sx={{ mt: 1, '& input::-webkit-inner-spin-button, & input::-webkit-outer-spin-button': { WebkitAppearance: 'none' },
            '& .MuiOutlinedInput-root': { borderRadius: 2, px: .5 }, '& input': { textAlign: 'center', fontWeight: 700 } }}
        slotProps={{
            inputLabel: { shrink: true },
            htmlInput: { inputMode: 'numeric', step: 1 },
            input: {
                startAdornment: <InputAdornment position="start">
                    <IconButton aria-label={tr(`Diminuir ${label}`, `Decrease ${label}`)} disabled={value <= -99} onClick={() => onChange(value - 1)}><Remove /></IconButton>
                </InputAdornment>,
                endAdornment: <InputAdornment position="end">
                    <IconButton aria-label={tr(`Aumentar ${label}`, `Increase ${label}`)} disabled={value >= 99} onClick={() => onChange(value + 1)}><Add /></IconButton>
                </InputAdornment>,
            },
        }}
        helperText={!compact && tr("Entra como está — confira você se o tipo empilha (status, circunstância).", 'Goes in as is — check yourself whether the type stacks (status, circumstance).')}
        fullWidth
    />
)

function RollAdjustments({ attack, damage, dice, valid, healing, onAttack, onDamage, onDice }: {
    attack: number; damage: number; dice?: DiceExpr | null; valid: boolean; healing?: boolean
    onAttack?: (n: number) => void; onDamage?: (n: number) => void
    onDice: (dice: DiceExpr | null, valid: boolean) => void
}) {
    return (
        <Box component="details" sx={{ borderTop: '1px solid ' + rule, '&[open] .arrow': { transform: 'rotate(180deg)' } }}>
            <Box component="summary" sx={{ display: 'flex', gap: 1, alignItems: 'center', cursor: 'pointer', py: 1.5,
                color: greenInk.main, fontWeight: 700, '&::-webkit-details-marker': { display: 'none' } }}>
                <Tune />
                <Box component="span" sx={{ flex: 1 }}>
                    {tr('Ajustes e dados extras', 'Adjustments and extra dice')}
                    {onAttack && !!attack && tr(` · Ataque ${signed(attack)}`, ` · Attack ${signed(attack)}`)}
                    {onDamage && !!damage && (healing ? tr(` · Cura ${signed(damage)}`, ` · Healing ${signed(damage)}`) : tr(` · Dano ${signed(damage)}`, ` · Damage ${signed(damage)}`))}
                    {onDamage && dice && ' · ' + exprText(dice)}
                    {!valid && tr(' · Corrija os dados', ' · Check dice')}
                </Box>
                <ExpandMore className="arrow" />
            </Box>
            <Stack spacing={1.5}>
                <Box sx={{ display: 'grid', gap: 1, gridTemplateColumns: 'repeat(auto-fit,minmax(min(100%,180px),1fr))' }}>
                    {onAttack && <AdjustField compact label={tr("Ajuste no ataque", 'Attack adjustment')} value={attack} onChange={onAttack} />}
                    {onDamage && <AdjustField compact label={healing ? tr('Ajuste na cura', 'Healing adjustment') : tr("Ajuste no dano", 'Damage adjustment')} value={damage} onChange={onDamage} />}
                </Box>
                <Typography variant="caption" color="text.secondary">{tr('Confira se bônus do mesmo tipo se acumulam antes de somar.', 'Check whether bonuses of the same type stack before adding them.')}</Typography>
                {onDamage && <ExtraDiceField onChange={onDice} />}
            </Stack>
        </Box>
    )
}

/** Penalidades e notas que não viram número sozinhas (Surdo em teste de som…). */
const SituationalNotes = ({ mods }: { mods: ConditionModifiers }) =>
    mods.situational.length === 0 ? null : (
        <Box>
            {mods.situational.map((s, i) => (
                <Typography key={i} variant="caption" sx={{ display: 'block', color: CONDITION_COLOR }}>
                    {tr('Não aplicado sozinho — ', 'Not applied on its own — ')}{s.from}: {s.text}
                </Typography>
            ))}
        </Box>
    )

/**
 * Os dois botões de rolar. O mítico só existe para personagem mítico, e fica
 * desabilitado sem ponto: gastar é parte do clique, não um passo à parte.
 */
const RollActions = ({ mythicOption, total, mythicDelta, mythicPoints, alreadyMythic, onRoll, onClose, disabled, label }: {
    /** O ✦ que a ficha permite NESTA rolagem (`mythicUse.ts`); `null` = o botão nem aparece. */
    mythicOption: MythicOption | null
    total: number | null
    mythicDelta: number | null
    mythicPoints: MythicPointsApi
    alreadyMythic?: boolean
    onRoll: (mythic: boolean) => void
    onClose: () => void
    disabled?: boolean
    /** Texto do botão principal quando não há número a rolar ('Conjurar'). */
    label?: string
}) => {
    const mythic = !!mythicOption && mythicDelta != null && total != null && !alreadyMythic
    const none = mythicPoints.available === 0
    return (
        <DialogActions disableSpacing sx={{ flexWrap: 'wrap', gap: 1, p: 1.5, borderTop: `1px solid ${rule}`,
            bgcolor: gold.main + '0a', '& button': { minHeight: 44, borderRadius: 2 },
            '& .MuiButton-contained': { flexGrow: 1, fontWeight: 700 },
            '@container (max-width: 460px)': { '& .MuiButton-outlined': { order: -1, width: '100%' } },
        }}>
            <Button onClick={onClose} sx={{ mr: 'auto' }}>{tr('Cancelar', 'Cancel')}</Button>
            {mythic && (
                <Button
                    variant="outlined"
                    disabled={none || disabled}
                    onClick={() => onRoll(true)}
                    sx={{ color: MYTHIC_COLOR, borderColor: MYTHIC_COLOR }}
                    title={tr(`${mythicOption?.feat}: troca a proficiência pela mítica (nível + 10) e gasta 1 Ponto Mítico`, `${mythicOption?.feat}: swaps your proficiency for mythic (level + 10) and spends 1 Mythic Point`)}
                >
                    {none ? tr(`${mythicOption?.label} · sem Pontos Míticos`, `${mythicOption?.label} · no Mythic Points`) : `${mythicOption?.label} ${signed(total! + mythicDelta!)} · ${mythicPoints.available} pt`}
                </Button>
            )}
            <Button variant="contained" startIcon={<DiceIcon />} disabled={disabled} onClick={() => onRoll(false)}>
                {label ?? (total != null ? tr(`Rolar ${signed(total)}`, `Roll ${signed(total)}`) : tr('Rolar', 'Roll'))}
            </Button>
        </DialogActions>
    )
}

/** Manda para a mesa e gasta o ponto no mesmo gesto. */
function useSend(mythicPoints: MythicPointsApi, onClose: () => void, targeting?: TableRoll['targeting'],
    /** Cura por alvo: os dois ramos saem do total rolado. */
    branches?: (total: number) => NonNullable<TableRoll['targeting']>['heal'],
    /** Alvos escolhidos: se a rolagem sair sem vínculo, a mesa ainda lê contra quem foi. */
    names: readonly string[] = [],
    /** Contra qual defesa, quando não há dano a aplicar: o servidor diz o grau. */
    versus?: Versus) {
    const free = (roll: TableRoll): TableRoll => versus && !roll.rays && !roll.initiative && !!roll.check === (versus.against !== 'save') ? { ...roll, versus } : names.length
        ? { ...roll, note: [roll.note, `${names.length > 1 ? tr('Alvos', 'Targets') : tr('Alvo', 'Target')}: ${names.join(', ')}`].filter(Boolean).join(' · ') } : roll
    /** `types`: o tipo de cada parcela, quando só se sabe ao rolar (veneno, Spellstrike). */
    return (roll: TableRoll, mythic: boolean, types?: string[]) => {
        if (mythic) mythicPoints.spend()
        if (targeting && branches) {
            const heal = roll.damage && !roll.check && !roll.rays && roll.damage.total > 0 ? branches(roll.damage.total) : undefined
            void postRoll(heal ? { ...roll, targeting: { ...targeting, heal } } : free(roll))
            onClose()
            return
        }
        // Raios só levam o vínculo quando cada raio tem destino; o servidor confere de novo.
        const targeted = targeting && (roll.rays ? targeting.shots?.length === roll.rays.length
            : targeting.shots ? roll.damage && !roll.check && !roll.damage.basic && roll.damage.parts.length === targeting.shots.length
                : roll.damage && (roll.check || roll.damage.basic))
        void postRoll(targeted ? { ...roll, targeting: { ...targeting, ...(types ? { types } : {}) } } : free(roll))
        onClose()
    }
}

// ── Teste (salvaguarda, Percepção, perícia) ──────────────────────────────────

/** Os testes que o PF2e deixa servir de iniciativa (Percepção é o padrão; o GM aceita os outros). */
const INITIATIVE_CHECKS = ['Perception', 'Stealth', 'Athletics', 'Acrobatics']

const CheckBody = ({ request, build, mods, mythicPoints, onClose }: BodyProps<Extract<RollRequest, { kind: 'check' }>>) => {
    const [adjust, setAdjust] = useState(0)
    const [initiative, setInitiative] = useState(false)
    // Cura com Medicina: Tratar Ferimentos (10 min, sem ações) ou Battle Medicine (1 ação).
    const [healMode, setHealMode] = useState<HealMode | null>(null)
    const [treatDc, setTreatDc] = useState<number | null>(null)
    const [onSelf, setOnSelf] = useState(true)
    const [hour, setHour] = useState(false)
    const [risky, setRisky] = useState(false)
    // Perícia que é uma AÇÃO (Demoralize, Trip, Seek…): gasta as ações dela. Desligado por padrão.
    const [skillActionId, setSkillActionId] = useState<string | null>(null)
    const { check } = request
    const hp = useHpTracker(hpKeyFor(build), characterMaxHp(build, mods.hpMaxDelta), legacyCharKey(build))
    const conditions = useConditions(conditionsKeyFor(build), build.level ?? 1, legacyCharKey(build))
    const actions = useActions(actionsKeyFor(build), mods)
    // Tratar Ferimentos: Medicina Treinada ou melhor. A CD que a proficiência
    // permite é escolha do jogador; a mais alta vem marcada.
    const treatOptions = check.en === 'Medicine' ? availableOptions(check.rank) : []
    const canTreat = treatOptions.length > 0
    const treatOption = treatOptions.find((o) => o.dc === treatDc) ?? treatOptions[treatOptions.length - 1]
    const skillActionList = skillActionsFor(check.en, build)
    const skillAction = skillActionList.find((a) => a.id === skillActionId) ?? null
    const skillLacking = skillAction && !healMode ? actions.missing(skillAction.actions, 'any') : 0
    const canBattle = canTreat && hasBattleMedicine(build)
    const canRisky = canTreat && hasRiskySurgery(build)
    const riskyOn = healMode === 'treat' && canRisky && risky
    const wounded = mods.active.find((c) => c.id === 'wounded')?.value ?? 0
    const healCost = healMode ? healActionCost(healMode) : 0
    const healLacking = healCost > 0 ? actions.missing(healCost, 'any') : 0
    // Prescience (War of Immortals pg. 82) vale para a iniciativa, e o GM pode pedir a iniciativa por outra perícia: quem tem
    // o talento marca qualquer perícia como iniciativa.
    const canInitiative = INITIATIVE_CHECKS.includes(check.en) || (mythicOptionFor(build, 'initiative-skill')?.feat === 'Prescience' && !['Fortitude', 'Reflex', 'Will'].includes(check.en))
    // Iniciativa: Incredible Initiative e afins (circunstância, não empilham) entram na conta
    // só quando o teste está marcado como iniciativa — o memorial mostra de onde veio.
    const iniBonus = initiative && canInitiative ? initiativeBonus(build, check.en) : null
    // Investigador: o +1 da investigação ativa, o estratagema de perícia, Assurance e Keen Recollection.
    const investigator = useInvestigator(investigatorKeyFor(build))
    const [investigate, setInvestigate] = useState(false)
    const [skillStrat, setSkillStrat] = useState(false)
    const [stratFree, setStratFree] = useState(false)
    const [assurance, setAssurance] = useState(false)
    const hasLeads = investigator.stored.leads.length > 0
    const isSave = check.en === 'Fortitude' || check.en === 'Reflex' || check.en === 'Will'
    const skillAbility = SKILLS.find((k) => k.en === check.en)?.ability ?? null
    const eligible = investigationEligible(check.en, skillAbility)
    const canInvestigate = hasLeads && (eligible || readinessApplies(build, isSave))
    const canSkillStrat = hasDeviseAStratagem(build) && eligible
    const investigating = canInvestigate && investigate
    const stratagemSkill = canSkillStrat && skillStrat
    const stratagemPay = stratagemSkill && !stratFree ? 1 : 0
    const keen = skillAction?.id === 'recall' ? keenRecollectionBonus(build, check.rank) : 0
    // Emotion Surge da relíquia (+1 de status por 1 minuto nos testes da emoção dela): chip, não lembrado — o app não conta o minuto.
    const surge = emotionSurgeFor(build, check.en, skillAction?.id === 'recall')
    const [surgeOn, setSurgeOn] = useState(false)
    const assur = assuranceResult(build, check.en, check.rank)
    const assuranceOn = !!assur && assurance
    const parts = assuranceOn
        ? [{ label: tr(`Assurance: 10 + proficiência (${assur.proficiency})`, `Assurance: 10 + proficiency (${assur.proficiency})`), value: assur.total, kind: 'base' as const }]
        : [
        ...check.parts,
        ...investigationParts(investigating, stratagemSkill, investigationBonus(build)),
        ...(keen ? [{ label: tr('Keen Recollection (nível, destreinada)', 'Keen Recollection (level, untrained)'), value: keen, kind: 'other' as const }] : []),
        ...(surge && surgeOn ? [{ label: `Emotion Surge · ${surge.emotion} (status)`, value: 1, kind: 'other' as const }] : []),
        ...(iniBonus && iniBonus.value ? [{ label: tr(`Iniciativa: ${iniBonus.from.join(' / ')} (circunstância)`, `Initiative: ${iniBonus.from.join(' / ')} (circumstance)`), value: iniBonus.value, kind: 'other' as const }] : []),
        ...(riskyOn ? [{ label: tr('Risky Surgery (circunstância)', 'Risky Surgery (circumstance)'), value: 2, kind: 'other' as const }] : []),
        ...(adjust ? [{ label: tr('Ajuste', 'Adjustment'), value: adjust, kind: 'other' as const }] : []),
    ]
    const total = sumParts(parts)
    const who = useRollerIdentity(build)
    const skillDefense = skillAction ? SKILL_DEFENSE[skillAction.id] : undefined
    const targets = useCombatTargets(who.slug, skillAction && skillAction.actions > 0 && !healMode ? 'mention' : null, null, false, !!skillDefense)
    const send = useSend(mythicPoints, onClose, undefined, undefined, targets.names,
        skillDefense && targets.link ? { ...targets.link, against: 'dc', defense: skillDefense } : undefined)
    // Qual talento libera o ✦ desta rolagem: Ears na Percepção de iniciativa e no Sense Motive,
    // Feet/Arms no salto e na natação, Prescience na iniciativa, os chamados nas ações deles (abaixo),
    // Rewrite Fate nos demais testes.
    // Percepção não é perícia nem salvaguarda: o Rewrite Fate não vale nela (War of Immortals pg. 78).
    const mythicContext: MythicContext = healMode ? 'check'
        : skillAction?.mythic ?? (initiative && canInitiative ? (check.en === 'Perception' ? 'initiative' : 'initiative-skill') : check.en === 'Perception' ? 'perception' : 'check')
    // Assurance não rola: não há o que o ✦ refazer.
    // Wish for Luck: salvaguarda e perícia (Percepção não é perícia). Fora do Tratar Ferimentos (o grau da cura sai
    // do d20 lá dentro) e do Assurance (não rola). Fortuna não soma com o Rewrite Fate (que também é): com o chip, sem ✦.
    const fortune = useFortune(build, mods, mythicPoints, check.en === 'Perception' || healMode || assuranceOn ? null : isSave ? 'save' : 'skill')
    // Talento específico (Ears, Prescience, Feet…) primeiro; depois o chamado mítico da ação; por último o Rewrite Fate.
    const actionId = healMode ? (healMode === 'battle' ? 'battle-medicine' : 'treat-wounds') : skillAction?.id ?? null
    const baseOption = mythicOptionFor(build, mythicContext)
    const callingOption = callingOptionFor(build, check.en, actionId, (check.rank ?? 0) > 0)
    const mythicOption = assuranceOn || fortune.active ? null
        : baseOption && baseOption.feat !== 'Rewrite Fate' ? baseOption : callingOption ?? baseOption
    // Rewrite Fate (War of Immortals pg. 78): ação livre DEPOIS de ver o resultado — rerrola com proficiência mítica e fica
    // com o novo, mesmo pior. Então o ✦ não vem antes do d20: o resultado espera a escolha e só um vai para a mesa.
    const rewrite = mythicOption?.feat === 'Rewrite Fate' ? mythicOption : null
    const firstOption = rewrite ? null : mythicOption
    // Turn Back the Clock: reação DEPOIS de falhar, com o mesmo caminho. Iniciativa não tem falha.
    const turnUses = useUses(usesKeyFor(build))
    const canTurnBack = hasTurnBack(build) && turnUses.usedOf(TURN_BACK) === 0 && check.en !== 'Perception' && !assuranceOn && !fortune.active && !(initiative && canInitiative)
    // Bônus de circunstância não soma com outro: com o da investigação ou o do escudo, o +1 não muda nada.
    const turnBonus = investigating || stratagemSkill || (check.en === 'Reflex' && mods.reflexShield) ? 0 : 1
    type Rolled = { roll: TableRoll; heal?: ReturnType<typeof treatWoundsRoll> }
    const [rolled, setRolled] = useState<Rolled | null>(null)
    const committed = useRef(false)
    const sub = [skillAction?.label, initiative && canInitiative ? tr('iniciativa', 'initiative') : null].filter(Boolean).join(' · ') || undefined
    const make = (mythic: boolean, turnBack = false): Rolled => {
        const used = turnBack && turnBonus ? [...parts, { label: tr('Turn Back the Clock (circunstância)', 'Turn Back the Clock (circumstance)'), value: turnBonus, kind: 'other' as const }] : parts
        if (healMode && canTreat) {
            const heal = treatWoundsRoll(who, used, treatOption, mythic ? check.mythicDelta : null, { mode: healMode, hour, risky: riskyOn, godless: onSelf && hasGodlessHealing(build), assurance: assuranceOn ? assur.proficiency : undefined })
            return { roll: heal.roll, heal }
        }
        return {
            roll: assuranceOn
                ? assuranceRoll(who, check.label, assur.proficiency, [sub, 'Assurance'].filter(Boolean).join(' · '))
                : fortune.apply({
                    ...checkRoll(who, check.label, used, mythic ? check.mythicDelta : null, sub, initiative && canInitiative),
                    ...(mythic && mythicOption?.note ? { note: mythicOption.note } : {}),
                }),
        }
    }
    // Custos (ações, estratagema) e a cura saem uma vez só, com o resultado que vale.
    const commit = ({ roll, heal }: Rolled, mythic: boolean) => {
        if (committed.current) return
        committed.current = true
        if (stratagemPay > 0) actions.spend(stratagemPay, 'any')
        if (heal) {
            if (healCost > 0) actions.spend(healCost, 'any')
            if (onSelf) {
                // Risky Surgery corta ANTES da cura, e o PV temporário absorve o corte. Duas
                // escritas seguidas no hook se atropelariam (cada uma parte do PV de antes do
                // clique), então a conta inteira vai numa só.
                let { current, temp } = hp
                const cut = heal.selfDamage + Math.max(0, -heal.delta)
                const absorbed = Math.min(temp, cut)
                temp -= absorbed
                current = Math.max(0, current - (cut - absorbed))
                if (heal.delta > 0) current = Math.min(characterMaxHp(build, mods.hpMaxDelta), current + heal.delta)
                if (current !== hp.current || temp !== hp.temp) hp.restoreHp({ current, temp })
                if (heal.removesWounded && wounded > 0) conditions.setCondition('wounded', 0)
            }
        } else if (skillAction && skillAction.actions > 0) payTime(actions, { kind: 'actions', n: skillAction.actions }, undefined, [], [])
        send(roll, mythic)
    }
    // Fechar com o resultado na tela não o esconde da mesa: vale o que saiu.
    const pendingRef = useRef<Rolled | null>(null)
    pendingRef.current = rolled
    const commitRef = useRef(commit)
    commitRef.current = commit
    useEffect(() => () => { if (pendingRef.current) commitRef.current(pendingRef.current, false) }, [])
    if (rolled) {
        const c = rolled.roll.check
        const canRewrite = !!rewrite && check.mythicDelta != null && mythicPoints.available > 0
        return (
            <>
                <RollTitle color={who.color}>{check.label}</RollTitle>
                <DialogContent>
                    <Stack spacing={1.25} sx={{ pt: 0.5 }}>
                        <Typography sx={{ fontSize: 28, fontWeight: 800, fontVariantNumeric: 'tabular-nums' }}>{c ? c.total : '—'}</Typography>
                        {c && <Typography variant="body2" color="text.secondary">{tr(`d20 = ${c.d20}, ${signed(c.mod)}`, `d20 = ${c.d20}, ${signed(c.mod)}`)}</Typography>}
                        {canTurnBack && <Typography variant="body2" color="text.secondary">
                            {tr('Turn Back the Clock (reação, 1×/dia, fortuna): só se você falhou. Rerrole com +1 de circunstância. Vale o novo resultado, mesmo que seja pior.',
                                'Turn Back the Clock (reaction, 1/day, fortune): only if you failed. Reroll with a +1 circumstance bonus. The new result applies, even if it is worse.')}
                        </Typography>}
                        {canTurnBack && actions.stored.reacted && <Alert severity="warning" sx={{ py: 0 }}>{tr('A reação desta rodada já foi usada.', 'This round\'s reaction was already used.')}</Alert>}
                        {canRewrite && <Typography variant="body2" color="text.secondary">
                            {tr('Rewrite Fate (ação livre, fortuna): gaste 1 Ponto Mítico para rerrolar com proficiência mítica. Vale o novo resultado, mesmo que seja pior.',
                                'Rewrite Fate (free action, fortune): spend 1 Mythic Point to reroll with mythic proficiency. The new result applies, even if it is worse.')}
                        </Typography>}
                    </Stack>
                </DialogContent>
                <DialogActions disableSpacing sx={{ flexWrap: 'wrap', gap: 1, p: 1.5, borderTop: `1px solid ${rule}`, '& button': { minHeight: 44, borderRadius: 2 } }}>
                    {canTurnBack && <Button variant="outlined" sx={{ mr: 'auto' }}
                        onClick={() => {
                            setRolled(null)
                            pendingRef.current = null
                            const again = make(false, true)
                            const was = c ? tr(`${TURN_BACK}: rerrolou ${c.total} (d20 ${c.d20}); vale este`, `${TURN_BACK}: rerolled ${c.total} (d20 ${c.d20}); this one applies`) : TURN_BACK
                            actions.spendReaction()
                            turnUses.mark(TURN_BACK)
                            commit({ ...again, roll: { ...again.roll, note: [again.roll.note, was].filter(Boolean).join(' · ') } }, false)
                        }}>
                        {`Turn Back the Clock ${signed(total + turnBonus)}`}
                    </Button>}
                    {canRewrite && <Button variant="outlined" sx={{ color: MYTHIC_COLOR, borderColor: MYTHIC_COLOR, mr: 'auto' }}
                        onClick={() => {
                            setRolled(null)
                            pendingRef.current = null
                            const again = make(true)
                            const was = c ? tr(`Rewrite Fate: rerrolou ${c.total} (d20 ${c.d20}); vale este`, `Rewrite Fate: rerolled ${c.total} (d20 ${c.d20}); this one applies`) : 'Rewrite Fate'
                            commit({ ...again, roll: { ...again.roll, note: [again.roll.note, was].filter(Boolean).join(' · ') } }, true)
                        }}>
                        {tr(`✦ Rewrite Fate ${signed(total + (check.mythicDelta ?? 0))} · ${mythicPoints.available} pt`, `✦ Rewrite Fate ${signed(total + (check.mythicDelta ?? 0))} · ${mythicPoints.available} pt`)}
                    </Button>}
                    <Button variant="contained" onClick={() => { const r = rolled; setRolled(null); pendingRef.current = null; commit(r, false) }}>
                        {tr('Manter e enviar à mesa', 'Keep and send to the table')}
                    </Button>
                </DialogActions>
            </>
        )
    }
    return (
        <>
            <RollTitle color={who.color}>{tr('Rolar ', 'Roll ')}{check.label}</RollTitle>
            <DialogContent>
                <Stack spacing={1.5} sx={{ pt: 0.5 }}>
                    <Memorial parts={parts} total={total} />
                    {request.note && <Typography variant="caption" color="text.secondary">{request.note}</Typography>}
                    <SituationalNotes mods={mods} />
                    <AdjustField label={tr("Outros bônus/penalidades", 'Other bonuses/penalties')} value={adjust} onChange={setAdjust} />
                    <FortuneChips fortune={fortune} />
                    {canTreat && (
                        <Box>
                            <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                                <Chip
                                    label={tr("Tratar Ferimentos · 10 min", 'Treat Wounds · 10 min')}
                                    color={healMode === 'treat' ? 'primary' : 'default'}
                                    variant={healMode === 'treat' ? 'filled' : 'outlined'}
                                    onClick={() => setHealMode(healMode === 'treat' ? null : 'treat')}
                                    aria-pressed={healMode === 'treat'}
                                    sx={{ minHeight: 32 }}
                                />
                                {canBattle && (
                                    <Chip
                                        label={tr("Battle Medicine · 1 ação", 'Battle Medicine · 1 action')}
                                        color={healMode === 'battle' ? 'primary' : 'default'}
                                        variant={healMode === 'battle' ? 'filled' : 'outlined'}
                                        onClick={() => setHealMode(healMode === 'battle' ? null : 'battle')}
                                        aria-pressed={healMode === 'battle'}
                                        sx={{ minHeight: 32 }}
                                    />
                                )}
                            </Box>
                            {healMode ? (
                                <Stack spacing={1} sx={{ mt: 1 }}>
                                    <ToggleButtonGroup
                                        size="small"
                                        exclusive
                                        fullWidth
                                        value={treatOption.dc}
                                        onChange={(_, v: number | null) => { if (v) setTreatDc(v) }}
                                    >
                                        {treatOptions.map((o) => (
                                            <ToggleButton key={o.dc} value={o.dc} sx={{ flexDirection: 'column', textTransform: 'none', lineHeight: 1.2, py: 0.75 }}>
                                                <b>{tr('CD ', 'DC ')}{o.dc}</b>
                                                <span style={{ fontSize: '0.7rem' }}>2d8{o.bonus ? `+${o.bonus}` : ''}</span>
                                            </ToggleButton>
                                        ))}
                                    </ToggleButtonGroup>
                                    {healMode === 'treat' && (
                                        <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                                            <Chip
                                                size="small"
                                                label={tr("Tratar por 1 hora · cura em dobro", 'Treat for 1 hour · double healing')}
                                                color={hour ? 'primary' : 'default'}
                                                variant={hour ? 'filled' : 'outlined'}
                                                onClick={() => setHour(!hour)}
                                                aria-pressed={hour}
                                            />
                                            {canRisky && (
                                                <Chip
                                                    size="small"
                                                    label="Risky Surgery"
                                                    color={risky ? 'primary' : 'default'}
                                                    variant={risky ? 'filled' : 'outlined'}
                                                    onClick={() => setRisky(!risky)}
                                                    aria-pressed={risky}
                                                />
                                            )}
                                        </Box>
                                    )}
                                    <FormControlLabel
                                        control={<Switch size="small" checked={onSelf} onChange={(e) => setOnSelf(e.target.checked)} />}
                                        label={tr("Em mim mesmo (soma ao meu PV)", 'On myself (adds to my HP)')}
                                    />
                                    {healLacking > 0 && (
                                        <Alert severity="warning" sx={{ py: 0 }}>
                                            {tr('Você não tem ações suficientes neste turno (faltam ', 'You don\'t have enough actions this turn (missing ')}{healLacking}{tr('). Dá para rolar mesmo assim.', '). You can roll anyway.')}</Alert>
                                    )}
                                    <Typography variant="caption" color="text.secondary">
                                        {tr('Sucesso: 2d8', 'Success: 2d8')}{treatOption.bonus ? ` + ${treatOption.bonus}` : ''} {tr(' PV · crítico: 4d8', ' HP · critical: 4d8')}{treatOption.bonus ? ` + ${treatOption.bonus}` : ''} {tr(' · falha crítica: 1d8 de dano.', ' · critical failure: 1d8 damage.')}{healMode === 'battle'
                                            ? tr(' Gasta 1 ação (manipular, exige o kit de curandeiro). Não tira Ferido. O alvo fica imune ao seu Battle Medicine por 1 dia — não ao Tratar Ferimentos.', ' Spends 1 action (manipulate, requires a healer\'s toolkit). Doesn\'t remove wounded. The target becomes immune to your Battle Medicine for 1 day — not to Treat Wounds.')
                                            : tr(` Sem custo em ações (são 10 minutos, fora do combate). Sucesso tira Ferido${wounded ? ` (você tem Ferido ${wounded})` : ''}. O alvo fica imune a Tratar Ferimentos por ${hasContinualRecovery(build) ? '10 minutos (Continual Recovery)' : '1 hora'}.`, ` No action cost (it takes 10 minutes, out of combat). A success removes wounded${wounded ? ` (you have wounded ${wounded})` : ''}. The target becomes immune to Treat Wounds for ${hasContinualRecovery(build) ? '10 minutes (Continual Recovery)' : '1 hour'}.`)}
                                        {healMode === 'treat' && wardMedicTargets(build, check.rank) > 1 ? tr(` Ward Medic: até ${wardMedicTargets(build, check.rank)} alvos com a mesma rolagem.`, ` Ward Medic: up to ${wardMedicTargets(build, check.rank)} targets with the same roll.`) : ''}
                                        {onSelf && hasGodlessHealing(build) ? tr(' Godless Healing: +5 PV quando a cura funciona em você', ' Godless Healing: +5 HP when the healing works on you') + (healMode === 'battle' ? tr(' e a imunidade ao Battle Medicine cai para 1 hora.', ' and the Battle Medicine immunity drops to 1 hour.') : '.') : ''}
                                        {riskyOn ? tr(' Risky Surgery: +2 no teste, sucesso vira crítico e o paciente toma 1d8 cortante antes da cura.', ' Risky Surgery: +2 to the check, a success becomes a critical and the patient takes 1d8 slashing before the healing.') : ''}
                                    </Typography>
                                </Stack>
                            ) : (
                                <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5 }}>
                                    {tr('Escolhe a CD, rola a cura e soma ao PV.', 'Choose the DC, roll the healing and add it to HP.')}</Typography>
                            )}
                        </Box>
                    )}
                    {surge && !assuranceOn && (
                        <Box>
                            <Typography variant="caption" color="text.secondary">{tr('Relíquia', 'Relic')}</Typography>
                            <Box sx={{ display: 'flex', gap: 0.75, flexWrap: 'wrap', mt: 0.5 }}>
                                <Chip
                                    size="small"
                                    label={tr(`Emotion Surge ativa (${surge.emotion}) · +1`, `Emotion Surge active (${surge.emotion}) · +1`)}
                                    color={surgeOn ? 'primary' : 'default'}
                                    variant={surgeOn ? 'filled' : 'outlined'}
                                    onClick={() => setSurgeOn(!surgeOn)}
                                    aria-pressed={surgeOn}
                                    sx={{ minHeight: 28 }}
                                    title={tr("Ligue no minuto depois de ativar a dádiva no cartão da Relíquia (Inventário)", 'Turn it on during the minute after activating the gift on the Relic card (Inventory)')}
                                />
                            </Box>
                        </Box>
                    )}
                    {(canInvestigate || canSkillStrat || assur) && (
                        <Box>
                            <Typography variant="caption" color="text.secondary">{tr('Investigador', 'Investigator')}</Typography>
                            <Box sx={{ display: 'flex', gap: 0.75, flexWrap: 'wrap', mt: 0.5 }}>
                                {canInvestigate && (
                                    <Chip
                                        size="small"
                                        label={isSave ? tr(`Detective's Readiness · +${investigationBonus(build)} (contra o alvo da investigação)`, `Detective's Readiness · +${investigationBonus(build)} (against the investigation's target)`) : tr(`Investigação ativa · +${investigationBonus(build)}`, `Active investigation · +${investigationBonus(build)}`)}
                                        color={investigating ? 'primary' : 'default'}
                                        variant={investigating ? 'filled' : 'outlined'}
                                        onClick={() => setInvestigate(!investigate)}
                                        aria-pressed={investigating}
                                        sx={{ minHeight: 28 }}
                                        title={tr(`Aberta: ${investigator.stored.leads.map((l) => l.name).join(' · ')}`, `Open: ${investigator.stored.leads.map((l) => l.name).join(' · ')}`)}
                                    />
                                )}
                                {canSkillStrat && (
                                    <Chip
                                        size="small"
                                        label={tr(`Estratagema de perícia · ${stratagemSkill && stratFree ? 'ação livre' : '+1 ação'} · +1`, `Skill stratagem · ${stratagemSkill && stratFree ? 'free action' : '+1 action'} · +1`)}
                                        color={stratagemSkill ? 'primary' : 'default'}
                                        variant={stratagemSkill ? 'filled' : 'outlined'}
                                        onClick={() => setSkillStrat(!skillStrat)}
                                        aria-pressed={stratagemSkill}
                                        sx={{ minHeight: 28 }}
                                    />
                                )}
                                {stratagemSkill && (
                                    <Chip
                                        size="small"
                                        label={tr("Criatura da investigação · ação livre", 'Investigation\'s creature · free action')}
                                        color={stratFree ? 'primary' : 'default'}
                                        variant={stratFree ? 'filled' : 'outlined'}
                                        onClick={() => setStratFree(!stratFree)}
                                        aria-pressed={stratFree}
                                        sx={{ minHeight: 28 }}
                                    />
                                )}
                                {assur && (
                                    <Chip
                                        size="small"
                                        label={tr(`Assurance · resultado fixo ${assur.total} (sem rolar)`, `Assurance · fixed result ${assur.total} (no roll)`)}
                                        color={assuranceOn ? 'primary' : 'default'}
                                        variant={assuranceOn ? 'filled' : 'outlined'}
                                        onClick={() => setAssurance(!assurance)}
                                        aria-pressed={assuranceOn}
                                        sx={{ minHeight: 28 }}
                                    />
                                )}
                            </Box>
                            {stratagemSkill && (
                                <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5 }}>
                                    {tr('Estratagema de perícia: +1 no teste de INT, SAB, CAR ou Percepção sobre a criatura escolhida (com a investigação, o bônus dela sobe 1). Você não pode atacar essa criatura até o início do seu próximo turno. Vale uma vez por rodada.', 'Skill stratagem: +1 to the INT, WIS, CHA or Perception check about the chosen creature (with the investigation, its bonus goes up by 1). You can\'t attack that creature until the start of your next turn. Once per round.')}</Typography>
                            )}
                            {assuranceOn && (
                                <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5 }}>
                                    {tr('Assurance: 10 + a proficiência, sem nenhum outro bônus ou penalidade. Não há d20, então não há 20 nem 1 natural nem ✦.', 'Assurance: 10 + your proficiency, with no other bonus or penalty. There\'s no d20, so no natural 20 or 1 and no ✦.')}</Typography>
                            )}
                        </Box>
                    )}
                    {skillActionList.length > 0 && !healMode && (
                        <Box>
                            <Typography variant="caption" color="text.secondary">{tr('Esta rolagem é uma ação de perícia?', 'Is this roll a skill action?')}</Typography>
                            <Box sx={{ display: 'flex', gap: 0.75, flexWrap: 'wrap', mt: 0.5 }}>
                                {skillActionList.map((a) => (
                                    <Chip
                                        key={a.id}
                                        size="small"
                                        label={`${a.label} · ${a.time ?? `${a.actions} ${a.actions === 1 ? tr('ação', 'action') : tr('ações', 'actions')}`}`}
                                        color={skillActionId === a.id ? 'primary' : 'default'}
                                        variant={skillActionId === a.id ? 'filled' : 'outlined'}
                                        onClick={() => setSkillActionId(skillActionId === a.id ? null : a.id)}
                                        aria-pressed={skillActionId === a.id}
                                        sx={{ minHeight: 28 }}
                                    />
                                ))}
                            </Box>
                            {skillLacking > 0 && (
                                <Alert severity="warning" sx={{ py: 0, mt: 0.75 }}>
                                    {tr('Você não tem ações suficientes neste turno (faltam ', 'You don\'t have enough actions this turn (missing ')}{skillLacking}{tr('). Dá para rolar mesmo assim.', '). You can roll anyway.')}</Alert>
                            )}
                        </Box>
                    )}
                    {canInitiative && (
                        <Box>
                            <Chip
                                label={tr("Usar como iniciativa", 'Use as initiative')}
                                color={initiative ? 'primary' : 'default'}
                                variant={initiative ? 'filled' : 'outlined'}
                                onClick={() => setInitiative(!initiative)}
                                aria-pressed={initiative}
                                sx={{ minHeight: 32 }}
                            />
                            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5 }}>
                                {tr('O total vira a sua iniciativa no encontro do mestre.', 'The total becomes your initiative in the GM\'s encounter.')}{initiativeBonus(build, check.en)?.value ? tr(' Seus bônus de iniciativa entram na conta ao ligar.', ' Your initiative bonuses are added when you turn it on.') : ''}
                                {initiativeBonus(build, check.en)?.winsTies ? tr(' Elven Instincts: num empate com oponente, você age primeiro.', ' Elven Instincts: on a tie with an opponent, you act first.') : ''}
                            </Typography>
                        </Box>
                    )}
                </Stack>
            </DialogContent>
            <RollActions
                mythicOption={firstOption}
                total={total}
                mythicDelta={check.mythicDelta}
                mythicPoints={mythicPoints}
                onClose={onClose}
                label={assuranceOn ? tr(`Usar Assurance · ${assur.total}`, `Use Assurance · ${assur.total}`) : undefined}
                onRoll={(mythic) => {
                    const r = make(mythic)
                    // Com o Turn Back the Clock, ou o Rewrite Fate e ponto para gastar, o resultado espera a escolha antes de ir à mesa.
                    if (!mythic && r.roll.check && (canTurnBack || (rewrite && check.mythicDelta != null && mythicPoints.available > 0))) setRolled(r)
                    else commit(r, mythic)
                }}
            />
        </>
    )
}

// ── Golpe (arma ou desarmado) ────────────────────────────────────────────────

const extrasKey = (slug: string, strikeKey: string) => `pf2e:roll:extras:v1:${slug}:${strikeKey}`

function loadExtras(key: string): Record<string, boolean> {
    try {
        const raw = JSON.parse(localStorage.getItem(key) ?? 'null')
        // Aparelho antigo pode ter guardado uma escolha da situação junto das da arma.
        return raw && typeof raw === 'object' ? withoutSituational(raw as Record<string, boolean>) : {}
    } catch {
        return {}
    }
}

/**
 * O d20 do Devise a Stratagem, rolado antes do Golpe. Sem ele, o botão para rolar; com ele, o resultado e a
 * escolha: "Usar no Golpe" é o botão de rolar de baixo (que usa este d20), "Não usar" o descarta — e um d20
 * descartado não vai à mesa nem às estatísticas.
 */
const StratagemD20Box = ({ d20, attack, plainAttack, strategicDice, cost, lacking, onRoll, onDiscard }: {
    d20: number | null
    attack: number
    plainAttack: number | null
    strategicDice: number | null
    cost: number
    lacking: number
    onRoll: () => void
    onDiscard: () => void
}) => {
    if (d20 == null) {
        return (
            <Box sx={{ mt: 1 }}>
                <Button variant="outlined" size="small" startIcon={<DiceIcon />} onClick={onRoll}>
                    {tr(`Rolar o d20 do estratagema · ${cost ? '1 ação' : 'ação livre'}`, `Roll the stratagem d20 · ${cost ? '1 action' : 'free action'}`)}</Button>
                {lacking > 0 && (
                    <Typography variant="caption" color="warning.main" sx={{ display: 'block', mt: 0.5 }}>
                        {tr('Sem ações neste turno para o estratagema. Dá para rolar mesmo assim.', 'No actions left this turn for the stratagem. You can roll anyway.')}</Typography>
                )}
            </Box>
        )
    }
    return (
        <Box sx={{ mt: 1, p: 1.25, borderRadius: 1, border: '1px solid', borderColor: 'primary.main', backgroundColor: 'action.hover' }}>
            <Typography sx={{ fontWeight: 700 }}>
                {tr('d20 do estratagema: ', 'Stratagem d20: ')}<Box component="span" sx={{ fontSize: '1.2rem' }}>{d20}</Box>
                {' → '}{tr('no Golpe: ', 'on the Strike: ')}{d20 + attack} ({signed(attack)})
            </Typography>
            <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
                {strategicDice ? tr(`Soma INT e leva o Strategic Strike (${strategicDice}d6 de precisão).`, `Adds INT and gets Strategic Strike (${strategicDice}d6 precision).`) : tr('Esta arma não soma INT: só o d20 vale.', 'This weapon doesn\'t add INT: only the d20 applies.')}
                {plainAttack != null && plainAttack !== attack ? tr(` Sem o estratagema o ataque seria ${signed(plainAttack)}, com um d20 novo.`, ` Without the stratagem the attack would be ${signed(plainAttack)}, with a new d20.`) : ''}
            </Typography>
            <Stack direction="row" spacing={1} sx={{ mt: 1, flexWrap: 'wrap', gap: 1 }}>
                <Button size="small" color="inherit" variant="outlined" onClick={onDiscard}>
                    {tr('Não usar (estratagema de perícia)', 'Don\'t use it (skill stratagem)')}</Button>
            </Stack>
            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5 }}>
                {tr('Para usar, role o Golpe abaixo: ele sai com este d20. Sem usar, o d20 não vai à mesa nem às estatísticas; o +1 do estratagema de perícia fica no diálogo do teste.', 'To use it, roll the Strike below: it goes out with this d20. If unused, the d20 doesn\'t go to the table or the stats; the skill stratagem +1 is in the check dialog.')}</Typography>
        </Box>
    )
}

// O estratagema do Investigador e o que vem com ele são da rodada, não da arma: nada disso fica lembrado.
// Cada um destes é a própria ação do Golpe: ligar um desliga os outros.
const ACTIVITY_KEYS = [HUNTERS_AIM_KEY, DEADLY_AIM_KEY, VICIOUS_SWING_KEY, FINISHER_KEY, FLURRY_KEY]
const SITUATIONAL_KEYS = [...ACTIVITY_KEYS, ...IMPRESSION_KEYS, FIRST_STRIKE_KEY, STRATAGEM_KEY, LEAD_KEY, KNOWN_WEAKNESSES_KEY, KNOWN_WEAKNESSES_CRIT_KEY, SHARED_STRATAGEM_KEY, DRAGON_STRIKE_KEY, KI_KEY, STUNNING_KEY, ...KI_TYPES.map(kiTypeKey)]
const withoutSituational = (on: Record<string, boolean>) => Object.fromEntries(Object.entries(on).filter(([k]) => !SITUATIONAL_KEYS.includes(k)))

/** Flurry of Blows: dois Golpes, no mesmo alvo ou em dois. */
const FLURRY_SHOTS = { shots: 2, repeat: true, strikes: true }

const StrikeBody = ({ request, build, mods, mythicPoints, onClose }: BodyProps<Extract<RollRequest, { kind: 'weapon' | 'unarmed' }>>) => {
    const who = useRollerIdentity(build)
    const weapon = request.kind === 'weapon' ? request.weapon : null
    const homebrew = weapon ? homebrewGear(build, weapon.name) : null
    const gearNames = useMemo(() => (weapon && !homebrew ? [weapon.name] : []), [weapon, homebrew])
    const gear = useGear(gearNames)
    const rules = weapon ? magicWeaponRules(weapon.name) : null
    const [profile, setProfile] = useState(0)

    const entry = weapon ? (homebrew ?? gear[weapon.name]) : null
    const loading = !!weapon && entry === undefined
    const plainStrike = weapon
        ? weaponStrike(build, weapon, entry && entry.kind === 'weapon' ? entry : null, rules, profile)
        : unarmedStrike(build, (request as Extract<RollRequest, { kind: 'unarmed' }>).attack)
    // O apelido só vai ao que a mesa lê; o `name` segue casando traços, runas e regras.
    const fullName = weapon ? itemDisplayName(build, weapon, 'weapon') : plainStrike.name
    const strike = request.nickname ? { ...plainStrike, label: request.nickname, detail: fullName } : plainStrike

    // Por arma, não por perfil: o 2d6 de precisão da Gloom Blade é o mesmo nos três perfis.
    const storeKey = extrasKey(who.slug, weapon ? `w:${weapon.name}` : strike.key)
    // Com um d20 de estratagema guardado (rolado e o diálogo fechado), o Golpe abre com o estratagema ligado.
    const [opts, setOpts] = useState<StrikeOptions>(() => ({
        ...DEFAULT_STRIKE_OPTIONS,
        ...(request.preset?.mode ? { mode: request.preset.mode } : {}),
        extrasOn: { ...loadExtras(storeKey), ...(hasDeviseAStratagem(build) && peekStratagem(who.slug) ? { [STRATAGEM_KEY]: true } : {}), ...request.preset?.extrasOn },
    }))
    // Dados extras com texto inválido travam o rolar (rolaria sem eles, em silêncio).
    const [diceValid, setDiceValid] = useState(true)
    const toggleExtra = (k: string, on: boolean) => {
        const extrasOn = { ...opts.extrasOn, [k]: on }
        for (const group of [ACTIVITY_KEYS, IMPRESSION_KEYS]) if (on && group.includes(k)) group.forEach((x) => { if (x !== k) extrasOn[x] = false })
        if (on && ACTIVITY_KEYS.includes(k)) setExacting(false)
        setOpts({ ...opts, extrasOn })
        // Primeiro Golpe da rodada e Hunter's Aim são da SITUAÇÃO, não da arma: lembrar
        // um "desligado" derrubaria o dano do primeiro Golpe da rodada seguinte em silêncio.
        if (SITUATIONAL_KEYS.includes(k)) return
        try { localStorage.setItem(storeKey, JSON.stringify(withoutSituational(extrasOn))) } catch { /* cota cheia */ }
    }

    // Laughing Shadow: alvo desprevenido e a outra mão livre sobem o dano da postura (2 → 5). É da SITUAÇÃO,
    // como o Hunter's Aim: não fica lembrado de um Golpe para o outro.
    const [laughing, setLaughing] = useState(false)
    const laughingApplies = hasLaughingShadow(build) && !!mods.cascade && !strike.traits.ranged && opts.mode !== 'thrown'
    // Reação (Reactive Strike) não gasta ação — gasta a reação da rodada, e é fora do turno.
    const [asReaction, setAsReaction] = useState(false)
    // Devise a Stratagem: 1 ação à parte (paga antes do Golpe), ou livre com uma investigação sobre a criatura.
    const devising = stratagemOn(build, opts.extrasOn)
    // Sure Strike / Wish for Luck: fortuna no ataque. O estratagema de ataque também é fortuna — não somam.
    const fortune = useFortune(build, mods, mythicPoints, 'attack', asReaction)
    const fortuneBlocked = devising ? tr('O Golpe do estratagema já é fortuna: outro efeito de fortuna não soma.', 'The stratagem Strike is already fortune: another fortune effect doesn\'t stack.') : null
    const strikeMods = withLaughingShadow(mods, build, laughing && laughingApplies)
    // Só este Golpe ignora as penalidades de circunstância; o 2º do Flurry, não.
    const plan = planStrike(build, strike, fortune.active?.id === 'sure-strike' && !fortuneBlocked ? sureStrikeMods(strikeMods) : strikeMods, opts)
    const { traits } = strike

    // Monge: Flurry of Blows, Ki Strike / Inner Upheaval, Stunning Blows, Perfect Strike e a postura do arqueiro.
    const monkUses = useUses(usesKeyFor(build))
    const monkSlots = useSpellSlots(slotsKeyFor(build), build.focusPoints ?? 0, legacyCharKey(build))
    const stanceOn = monkUses.usedOf(STANCE_USE_KEY) > 0
    const flurryOk = flurryCheck(build, strike, stanceOn)
    const flurrying = flurryOk.ok && opts.extrasOn[FLURRY_KEY] === true
    const kiAvailable = kiStrikeApplies(build, strike)
    const kiOn = kiAvailable && opts.extrasOn[KI_KEY] === true
    const focusLeft = Math.max(0, monkSlots.focusMax - monkSlots.focusUsed)
    const stunning = flurrying && hasStunningBlows(build) && opts.extrasOn[STUNNING_KEY] === true
    // O 2º Golpe do Flurry leva a penalidade de ataques múltiplos um degrau acima do 1º.
    const secondPlan = flurrying
        ? planStrike(build, strike, strikeMods, { ...opts, map: Math.min(2, opts.map + 1) as 0 | 1 | 2 })
        : null

    // Spellstrike: só em Golpe corpo a corpo. A magia escolhida entra no mesmo
    // clique que rola o Golpe, gasta o slot e marca o Spellstrike como gasto.
    const magus = useMagus(magusKeyFor(build), build)
    const canSpellstrike = hasSpellstrike(build) && !traits.ranged && opts.mode !== 'thrown'
    const ss = useSpellstrike(build, canSpellstrike, mythicPoints)
    const spellstriking = canSpellstrike && ss.ready

    // Veneno na arma (Poison Weapon) e Debilitating Strike do Ladino: viram anotação da
    // rolagem — o app não sabe se o Golpe acertou, e o efeito é do GM.
    const rogue = useRogue(rogueKeyFor(build))
    // Arma ainda limpa e o personagem tem Poison Weapon: dá para aplicar o veneno AQUI, no
    // mesmo clique do Golpe (e a ação da aplicação entra na conta sozinha).
    const canApplyPoison = hasPoisonWeapon(build) && !!weapon && !rogue.stored.poison
    const po = usePoisonOptions(build, rogue, canApplyPoison)
    const presetFeat = request.preset?.feat.trim().toLowerCase()
    const [applyNow, setApplyNow] = useState(presetFeat === 'poison weapon')
    const applying = canApplyPoison && applyNow && !!po.selected
    // O veneno desta rolagem: o que já está na lâmina, ou o que vai ser aplicado agora.
    const poisonName = weapon ? (rogue.stored.poison ?? (applying ? po.selected!.name : null)) : null
    const simplePoison = isSimplePoison(poisonName)
    const simpleDice = simplePoisonDice(build)
    const poisonDef = usePoisonDef(simplePoison ? null : poisonName)
    const [poisonOn, setPoisonOn] = useState(true)
    // Aplicando agora, o veneno entra por definição; o chip liga/desliga só o que já estava na lâmina.
    const poisonUsed = !!poisonName && (rogue.stored.poison ? poisonOn : true)
    const canDebilitate = hasDebilitatingStrike(build)
    const [debil, setDebil] = useState<Debilitation | null>(null)
    // Guerreiro: Exacting Strike (anotação) e Fearsome Brute (entra na conta do dano, ver planStrike).
    const [exacting, setExacting] = useState(presetFeat === 'exacting strike')

    // Ações do turno: um Golpe custa 1 (2 com Hunter's Aim ou Spellstrike). Reação (Reactive
    // Strike) não gasta ação — gasta a reação da rodada.
    const actions = useActions(actionsKeyFor(build), mods)
    const aiming = huntersAimApplies(build, strike, opts) && opts.extrasOn[HUNTERS_AIM_KEY] === true
    const deadlyAiming = deadlyAimApplies(build, strike, opts) && opts.extrasOn[DEADLY_AIM_KEY] === true
    const swinging = viciousSwingApplies(build, strike, opts) && opts.extrasOn[VICIOUS_SWING_KEY] === true
    const finishDice = finisherDice(build, strike, opts)
    const finishing = finishDice > 0 && opts.extrasOn[FINISHER_KEY] === true
    const impression = impressionOn(build, strike, opts.extrasOn)
    const deviseCost = devising ? stratagemCost(opts.extrasOn) : 0
    // O d20 do estratagema é rolado ANTES (e pago ali): o Golpe só o usa. Sem ele, o botão de rolar fica travado.
    const pendingStrat = useStratagemPending(who.slug, actions.stored.turn)
    const stratD20 = devising ? pendingStrat?.d20 ?? null : null
    // Para comparar: o ataque sem o estratagema (FOR/DES, sem Strategic Strike) — que rolaria um d20 novo.
    const plainAttack = devising
        ? planStrike(build, strike, strikeMods, { ...opts, extrasOn: { ...opts.extrasOn, [STRATAGEM_KEY]: false } }).attackTotal
        : null
    const actionCostNow = asReaction ? 0 : spellstriking || aiming || swinging ? 2 : 1
    // O Flurry e o Ki Strike são ações próprias (não são "Golpe ou Andar"): a ação extra do Acelerado não os paga.
    const targets = useCombatTargets(who.slug, flurrying ? FLURRY_SHOTS : 'strike', null, false, true)
    // Com dano extra (runa, Ataque Furtivo), o tipo de cada parcela: a Iniciativa aplica cada fraqueza e resistência.
    const strikeTypes = plan.extras.length ? strikePartTypes(physicalType(strike.damageType), plan.extras) : undefined
    const send = useSend(mythicPoints, onClose, targets.targeting && {
        ...targets.targeting, damageType: physicalType(strike.damageType),
        ...(strikeTypes?.some(Boolean) ? { types: strikeTypes } : {}),
    }, undefined, targets.names)
    const actionKind: ActionKind = spellstriking || aiming || deadlyAiming || swinging || finishing || flurrying || kiOn ? 'any' : 'move-attack'
    // Aplicar o veneno custa 1 ação à parte (paga primeiro, de qualquer tipo); o Golpe vem depois.
    // Uma atividade que inclui o Golpe (Sudden Charge, Slam Down…) já o pagou: este Golpe não cobra.
    const strikePaid = !asReaction && hasPrepaidStrike()
    // O veneno é pago antes, de qualquer tipo; o Golpe vem depois. (O estratagema já foi pago ao rolar o d20 dele.)
    const prepay = applying ? 1 : 0
    const lacking = strikePaid
        ? (prepay ? actions.missing(prepay, 'any') : 0)
        : prepay
            ? actions.missing(prepay, 'any')
                + shortfall(applySpend(actions.stored, actions.budget, prepay, 'any'), actions.budget, actionCostNow, actionKind)
            : actions.missing(actionCostNow, actionKind)
    const reactionUsed = asReaction && actions.stored.reacted
    const rollNote = [
        poisonName && poisonUsed ? (simplePoison ? tr(`veneno simples: ${simpleDice.count}d${simpleDice.faces} de veneno, sem salvaguarda`, `simple poison: ${simpleDice.count}d${simpleDice.faces} poison, no saving throw`) : poisonNote(poisonName, poisonDef)) : null,
        debil ? DEBILITATIONS.find((d) => d.id === debil)?.note : null,
        exacting ? tr('Exacting Strike: se errar, não conta para a penalidade de ataques múltiplos', 'Exacting Strike: if it misses, it doesn\'t count toward the multiple attack penalty') : null,
        swinging ? tr('Vicious Swing: conta como dois ataques para a penalidade de ataques múltiplos', 'Vicious Swing: counts as two attacks for the multiple attack penalty') : null,
        finishing ? tr(`Finalizador: gasta o panache${hasRetreatingFinisher(build) ? '; Retreating Finisher: se errar, um Passo como ação livre' : ''}`, `Finisher: spends your panache${hasRetreatingFinisher(build) ? '; Retreating Finisher: on a failure, Step as a free action' : ''}`) : null,
        flurrying ? tr('Flurry of Blows: se os dois Golpes acertarem a mesma criatura, o dano se combina para resistências e fraquezas', 'Flurry of Blows: if both Strikes hit the same creature, the damage is combined for resistances and weaknesses') : null,
        stunning ? stunningBlowsNote(classDc(build)) : null,
        devising ? tr(`Devise a Stratagem (fortune): o d20 é o do estratagema${plan.stratagem ? `; Strategic Strike ${plan.stratagem.dice}d6 de precisão` : ''}`, `Devise a Stratagem (fortune): the d20 is the stratagem's${plan.stratagem ? `; Strategic Strike ${plan.stratagem.dice}d6 precision` : ''}`) : null,
        devising && opts.extrasOn[KNOWN_WEAKNESSES_KEY] === true ? tr('Known Weaknesses: Recall Knowledge antes do d20 — no crítico, aliados têm +1 de circunstância no ataque contra o alvo até o próximo turno', 'Known Weaknesses: Recall Knowledge before the d20 — on a critical, allies get a +1 circumstance bonus to attacks against the target until the next turn') : null,
        devising && opts.extrasOn[SHARED_STRATAGEM_KEY] === true ? tr('Shared Stratagem: se acertar, o alvo fica desprevenido para o próximo ataque de um aliado, até o próximo turno', 'Shared Stratagem: on a hit, the target is off-guard to an ally\'s next attack, until the next turn') : null,
    ].filter(Boolean).join(' · ')
    const damageText = [
        `${formatValue({ count: plan.weapon.groups[0]?.count ?? 0, faces: plan.weapon.groups[0]?.faces ?? 0, flat: plan.weapon.flat })} ${strike.damageType}`,
        ...plan.extras.map(extraLabel),
    ].join(' + ')
    const critExtras = [
        plan.deadly ? `deadly ${plan.deadly.count}d${plan.deadly.faces}` : null,
        plan.fatal ? tr(`fatal: dados da arma em d${plan.fatal} e +1d${plan.fatal}`, `fatal: weapon dice at d${plan.fatal} and +1d${plan.fatal}`) : null,
        ...plan.critEffects.filter(c => c.source !== 'spec' || c.damage).map(c => critEffectText(c, strike.weaponDice.count)),
    ].filter(Boolean)
    const spec = strike.spec
    const specOn = specActive(strike, mods, opts.extrasOn)

    // Cada talento só aparece no Golpe em que vale (à distância, corpo a corpo, arma ágil ou de acuidade).
    const swingDice = viciousSwingDice(build.level)
    const strikeFeats = [
        huntersAimApplies(build, strike, opts) && { key: HUNTERS_AIM_KEY, kind: 'precision', title: tr("Hunter's Aim · +2 no ataque", "Hunter's Aim · +2 to the attack"),
            hint: tr('2 ações, contra a presa. Ignora ocultação e cobertura leve.', '2 actions, against your prey. Ignores concealed and lesser cover.') },
        deadlyAimApplies(build, strike, opts) && { key: DEADLY_AIM_KEY, kind: 'critical', title: tr(`Deadly Aim · −2 no ataque, +${deadlyAimBonus(build.level)} no dano`, `Deadly Aim · −2 to the attack, +${deadlyAimBonus(build.level)} damage`),
            hint: tr('1 ação, contra a presa. Um Flourish por turno.', '1 action, against your prey. One flourish per turn.') },
        viciousSwingApplies(build, strike, opts) && { key: VICIOUS_SWING_KEY, kind: 'critical', title: `Vicious Swing · +${swingDice}d${strike.weaponDice.faces}`,
            hint: tr('2 ações. Conta como 2 ataques. Um Flourish por turno.', '2 actions. Counts as 2 attacks. One flourish per turn.') },
        finishDice > 0 && { key: FINISHER_KEY, kind: 'precision', title: tr(`Finalizador · ${finishDice}d6 de precisão`, `Finisher · ${finishDice}d6 precision`),
            hint: tr('1 ação. Exige panache e o gasta. Depois dele, nenhum outro ataque no turno.', '1 action. Requires panache and spends it. No other attacks this turn afterwards.') },
    ].filter((f) => !!f)
    const runes = impressionRunes(build, strike)

    const sub = [
        flurrying ? 'Flurry of Blows' : null,
        deadlyAiming ? 'Deadly Aim' : null,
        swinging ? 'Vicious Swing' : null,
        finishing ? tr('Finalizador', 'Finisher') : null,
        impression ? `Runic Impression (${impression.name})` : null,
        mapLabel(opts.map, traits.agile),
        profile > 0 && rules ? rules.profiles[profile - 1].when : null,
        opts.mode === 'thrown' ? 'arremesso' : null,
    ].filter(Boolean).join(' · ')

    return (
        <>
            <RollTitle color={who.color}>
                {weapon && <ItemPortrait name={weapon.name} size={40} />} {tr('Golpe — ', 'Strike — ')}{request.nickname ?? fullName}
                {request.nickname && (
                    <Typography variant="body2" color="text.secondary" sx={{ fontWeight: 400, lineHeight: 1.3 }}>{fullName}</Typography>
                )}
                {request.preset && (
                    <Typography variant="body2" color="text.secondary" sx={{ fontWeight: 400, lineHeight: 1.3 }}>{tr(`com ${request.preset.feat}`, `with ${request.preset.feat}`)}</Typography>
                )}
            </RollTitle>
            <DialogContent>
                <Stack spacing={1.5} sx={{ pt: 0.5 }}>
                    {targets.picker}
                    {rules && rules.profiles.length > 0 && (
                        <CombatChoice vertical label={tr('Condição do golpe', 'Strike condition')} value={profile} onChange={setProfile}
                            options={[[0, rules.baseLabel], ...rules.profiles.map((p, i): [number, string] => [i + 1, p.when])]} />
                    )}

                    <CombatChoice<0 | 1 | 2> label={tr('Ataque', 'Attack') + (traits.agile ? tr(' (ágil)', ' (agile)') : '')}
                        value={opts.map} onChange={map => setOpts({ ...opts, map })}
                        options={[[0, tr('1º', '1st')], [1, tr('2º', '2nd') + (traits.agile ? ' (−4)' : ' (−5)')], [2, tr('3º', '3rd') + (traits.agile ? ' (−8)' : ' (−10)')]]} />

                    {/* Arremesso muda o atributo do ataque; sem traços, quem rola diz qual vale. */}
                    {(traits.thrown && !traits.ranged) && (
                        <ToggleButtonGroup
                            exclusive
                            size="small"
                            value={opts.mode === 'thrown' ? 'thrown' : 'auto'}
                            onChange={(_, v: AttackMode | null) => { if (v) setOpts({ ...opts, mode: v }) }}
                            fullWidth
                        >
                            <ToggleButton value="auto">{tr('Corpo a corpo', 'Melee')}</ToggleButton>
                            <ToggleButton value="thrown">{tr('Arremesso', 'Thrown')}</ToggleButton>
                        </ToggleButtonGroup>
                    )}
                    {!traits.known && !loading && (
                        <ToggleButtonGroup
                            exclusive
                            size="small"
                            value={opts.mode === 'auto' ? strike.baseAbility : opts.mode}
                            onChange={(_, v: AttackMode | null) => { if (v) setOpts({ ...opts, mode: v }) }}
                            fullWidth
                        >
                            <ToggleButton value="str">{tr('Ataque de FOR', 'STR attack')}</ToggleButton>
                            <ToggleButton value="dex">{tr('Ataque de DES', 'DEX attack')}</ToggleButton>
                        </ToggleButtonGroup>
                    )}

                    <Box>
                        <Chip
                            label={tr("É uma reação (Reactive Strike, Stand Still…)", 'It\'s a reaction (Reactive Strike, Stand Still…)')}
                            color={asReaction ? 'primary' : 'default'}
                            variant={asReaction ? 'filled' : 'outlined'}
                            onClick={() => setAsReaction(!asReaction)}
                            aria-pressed={asReaction}
                            size="small"
                            sx={{ minHeight: 28 }}
                        />
                    </Box>
                    {lacking > 0 && (
                        <Alert severity="warning" sx={{ py: 0 }}>
                            {tr('Você não tem ações suficientes neste turno (faltam ', 'You don\'t have enough actions this turn (missing ')}{lacking}{tr('). Dá para rolar mesmo assim.', '). You can roll anyway.')}</Alert>
                    )}
                    {reactionUsed && (
                        <Alert severity="warning" sx={{ py: 0 }}>{tr('A reação desta rodada já foi usada.', 'This round\'s reaction was already used.')}</Alert>
                    )}

                    {canSpellstrike && ss.options.length > 0 && <SpellstrikePanel ss={ss} magus={magus} />}

                    <Memorial title={tr("Ataque", 'Attack')} parts={plan.attackParts} total={plan.attackTotal} />

                    <Box sx={{ p: 1.75, borderRadius: 2.5, color: chrome.text, background: `linear-gradient(115deg, ${green.mid}, ${green.deepest})` }}>
                        <Stack direction="row" alignItems="center" spacing={1}>
                            <DiceIcon sx={{ color: gold.bright }} />
                            <Typography sx={{ fontFamily: displayFont, fontWeight: 700 }}>{tr('Dano no acerto', 'Damage on hit')}</Typography>
                        </Stack>
                        <Typography aria-live="polite" sx={{ my: .5, textWrap: 'balance', fontSize: '1.12rem', lineHeight: 1.25, fontWeight: 700 }}>
                            {damageText}
                            {simplePoison && poisonUsed && tr(` + ${simpleDice.count}d${simpleDice.faces} veneno`, ` + ${simpleDice.count}d${simpleDice.faces} poison`)}
                        </Typography>
                        {plan.damageParts.length > 1 && <Typography variant="body2">
                            {tr('Fixo: ', 'Flat: ')}{plan.damageParts.map((p) => `${p.label} ${signed(p.value)}`).join(' · ')}
                        </Typography>}
                        <Typography variant="body2" sx={{ color: chrome.textSoft }}>
                            {tr('Crítico: dobra o rolado', 'Critical: doubles what\'s rolled')}{critExtras.length ? tr(`, mais ${critExtras.join(' e ')} por fora do dobro`, `, plus ${critExtras.join(' and ')} outside the doubling`) : ''}.
                            {simplePoison && poisonUsed && tr(' O veneno não dobra.', ' Poison is not doubled.')}
                        </Typography>
                    </Box>

                    {strike.extras.length > 0 && <Stack spacing={1}>
                        <Typography variant="body2" sx={{ fontWeight: 700 }}>{tr('Escolha o dano extra deste golpe', 'Choose extra damage for this Strike')}</Typography>
                        <Box sx={{ display: 'grid', gap: 1, gridTemplateColumns: 'repeat(auto-fit,minmax(min(100%,205px),1fr))' }}>
                            {strike.extras.filter(e => !(finishing && isPreciseStrike(e))).map(e => {
                                const on = extraEnabled(e, opts.extrasOn, mods)
                                return <StrikeEffect key={e.key} kind={e.type} title={extraLabel(e)} active={on}
                                    hint={e.precision ? e.defaultOn ? tr('Da arma', 'From weapon') : tr('Da ficha', 'From sheet') : undefined}
                                    onToggle={() => toggleExtra(e.key, !on)} />
                            })}
                        </Box>
                        {strike.extras.some(e => e.precision) && <Typography variant="body2" color="text.secondary">
                            {tr('Use precisão apenas se a condição se cumprir. Alvos imunes ignoram esse dano.', 'Use precision only when the condition is met. Immune targets ignore this damage.')}
                        </Typography>}
                    </Stack>}

                    {strikeFeats.length > 0 && <Stack spacing={1}>
                        <Typography variant="body2" sx={{ fontWeight: 700 }}>{tr('Talentos neste golpe', 'Feats on this Strike')}</Typography>
                        <Box sx={{ display: 'grid', gap: 1, gridTemplateColumns: 'repeat(auto-fit,minmax(min(100%,205px),1fr))' }}>
                            {strikeFeats.map(f => {
                                const on = opts.extrasOn[f.key] === true
                                return <StrikeEffect key={f.key} kind={f.kind} title={f.title} hint={f.hint} active={on} onToggle={() => toggleExtra(f.key, !on)} />
                            })}
                        </Box>
                    </Stack>}
                    {runes.length > 0 && <Stack spacing={1}>
                        <Typography variant="body2">{tr('Runic Impression · Se a magia está ativa nesta arma, escolha a runa.', 'Runic Impression · If the spell is active on this weapon, choose the rune.')}</Typography>
                        <Box sx={{ display: 'grid', gap: 1, gridTemplateColumns: 'repeat(auto-fit,minmax(min(100%,205px),1fr))' }}>
                            {runes.map(r => {
                                const key = impressionKey(r.rune)
                                const on = opts.extrasOn[key] === true
                                return <StrikeEffect key={key} kind={r.type} title={`${r.rune} · 1d6 ${translateDamageType(r.type)}`} active={on} onToggle={() => toggleExtra(key, !on)} />
                            })}
                        </Box>
                    </Stack>}

                    {hasFearsomeBrute(build) && (
                        <Box>
                            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 0.5 }}>
                                {tr('Fearsome Brute — alvo amedrontado', 'Fearsome Brute — frightened target')}</Typography>
                            <ToggleButtonGroup
                                exclusive
                                size="small"
                                value={opts.frightened ?? 0}
                                onChange={(_, v) => { if (v !== null) setOpts({ ...opts, frightened: v }) }}
                                fullWidth
                            >
                                {[0, 1, 2, 3, 4].map((n) => (
                                    <ToggleButton key={n} value={n}>
                                        {n === 0 ? tr('Não', 'No') : `${n} (+${fearsomeBruteBonus(build, n)})`}
                                    </ToggleButton>
                                ))}
                            </ToggleButtonGroup>
                        </Box>
                    )}
                    {laughingApplies && (
                        <Box>
                            <Chip
                                label={tr(`Laughing Shadow · alvo desprevenido, outra mão livre (${laughingShadowDamage(build)} de dano da postura)`, `Laughing Shadow · off-guard target, other hand free (${laughingShadowDamage(build)} stance damage)`)}
                                color={laughing ? 'primary' : 'default'}
                                variant={laughing ? 'filled' : 'outlined'}
                                onClick={() => setLaughing(!laughing)}
                                aria-pressed={laughing}
                                sx={{ minHeight: 32, height: 'auto', '& .MuiChip-label': { whiteSpace: 'normal' } }}
                            />
                            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5 }}>
                                {tr('Só com a outra mão completamente vazia (nada de arma de mão livre ou item nela) e contra alvo desprevenido — Finta, flanco, invisibilidade.', 'Only with your other hand completely empty (no free-hand weapon or item in it) and against an off-guard target — Feint, flanking, invisibility.')}</Typography>
                        </Box>
                    )}
                    {hasDeviseAStratagem(build) && (
                        <Box>
                            <Chip
                                label={tr(`Devise a Stratagem · ${stratagemCost(opts.extrasOn) === 0 && devising ? 'ação livre' : '+1 ação'} · 1× por rodada`, `Devise a Stratagem · ${stratagemCost(opts.extrasOn) === 0 && devising ? 'free action' : '+1 action'} · 1× per round`)}
                                color={devising ? 'primary' : 'default'}
                                variant={devising ? 'filled' : 'outlined'}
                                onClick={() => toggleExtra(STRATAGEM_KEY, !devising)}
                                aria-pressed={devising}
                                sx={{ minHeight: 32 }}
                            />
                            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5 }}>
                                {tr('Primeiro o d20, depois a escolha: usar no Golpe (fortune; com arma ágil, de acuidade ou à distância soma INT e leva o Strategic Strike — só o primeiro Golpe na criatura, até o seu próximo turno) ou não usar e ficar com o estratagema de perícia.', 'First the d20, then the choice: use it on the Strike (fortune; with an agile, finesse or ranged weapon it adds INT and gets Strategic Strike — only the first Strike against the creature, until your next turn) or don\'t use it and keep the skill stratagem.')}</Typography>
                            {devising && (
                                <StratagemD20Box
                                    d20={stratD20}
                                    attack={plan.attackTotal}
                                    plainAttack={plainAttack}
                                    strategicDice={plan.stratagem?.dice ?? null}
                                    cost={deviseCost}
                                    lacking={deviseCost ? actions.missing(deviseCost, 'any') : 0}
                                    onRoll={() => {
                                        if (deviseCost) actions.spend(deviseCost, 'any')
                                        rollStratagem(who.slug, actions.stored.turn)
                                    }}
                                    onDiscard={() => { clearStratagem(who.slug); toggleExtra(STRATAGEM_KEY, false) }}
                                />
                            )}
                            {devising && (
                                <Stack direction="row" sx={{ flexWrap: 'wrap', gap: 0.75, mt: 0.75 }}>
                                    <Chip
                                        label={tr("Investigação ativa sobre o alvo · ação livre", 'Active investigation on the target · free action')}
                                        color={opts.extrasOn[LEAD_KEY] === true ? 'primary' : 'default'}
                                        variant={opts.extrasOn[LEAD_KEY] === true ? 'filled' : 'outlined'}
                                        onClick={() => toggleExtra(LEAD_KEY, opts.extrasOn[LEAD_KEY] !== true)}
                                        aria-pressed={opts.extrasOn[LEAD_KEY] === true}
                                        sx={{ minHeight: 32 }}
                                    />
                                    {hasKnownWeaknesses(build) && (
                                        <Chip
                                            label={tr("Known Weaknesses · Recall Knowledge antes", 'Known Weaknesses · Recall Knowledge first')}
                                            color={opts.extrasOn[KNOWN_WEAKNESSES_KEY] === true ? 'primary' : 'default'}
                                            variant={opts.extrasOn[KNOWN_WEAKNESSES_KEY] === true ? 'filled' : 'outlined'}
                                            onClick={() => {
                                                const on = opts.extrasOn[KNOWN_WEAKNESSES_KEY] !== true
                                                setOpts({ ...opts, extrasOn: { ...opts.extrasOn, [KNOWN_WEAKNESSES_KEY]: on, ...(on ? {} : { [KNOWN_WEAKNESSES_CRIT_KEY]: false }) } })
                                            }}
                                            aria-pressed={opts.extrasOn[KNOWN_WEAKNESSES_KEY] === true}
                                            sx={{ minHeight: 32 }}
                                        />
                                    )}
                                    {hasKnownWeaknesses(build) && opts.extrasOn[KNOWN_WEAKNESSES_KEY] === true && (
                                        <Chip
                                            label={tr('Recall Knowledge crítico · +1 no ataque', 'Critical Recall Knowledge · +1 to the attack')}
                                            color={opts.extrasOn[KNOWN_WEAKNESSES_CRIT_KEY] === true ? 'primary' : 'default'}
                                            variant={opts.extrasOn[KNOWN_WEAKNESSES_CRIT_KEY] === true ? 'filled' : 'outlined'}
                                            onClick={() => toggleExtra(KNOWN_WEAKNESSES_CRIT_KEY, opts.extrasOn[KNOWN_WEAKNESSES_CRIT_KEY] !== true)}
                                            aria-pressed={opts.extrasOn[KNOWN_WEAKNESSES_CRIT_KEY] === true}
                                            sx={{ minHeight: 32 }}
                                        />
                                    )}
                                    {hasSharedStratagem(build) && (
                                        <Chip
                                            label={tr("Shared Stratagem · aliado aproveita", 'Shared Stratagem · an ally benefits')}
                                            color={opts.extrasOn[SHARED_STRATAGEM_KEY] === true ? 'primary' : 'default'}
                                            variant={opts.extrasOn[SHARED_STRATAGEM_KEY] === true ? 'filled' : 'outlined'}
                                            onClick={() => toggleExtra(SHARED_STRATAGEM_KEY, opts.extrasOn[SHARED_STRATAGEM_KEY] !== true)}
                                            aria-pressed={opts.extrasOn[SHARED_STRATAGEM_KEY] === true}
                                            sx={{ minHeight: 32 }}
                                        />
                                    )}
                                </Stack>
                            )}
                        </Box>
                    )}
                    {dragonStrikeApplies(build, strike, opts) && (
                        <Box>
                            <Chip
                                label={tr("Dragon Strike ativa · +1d6 cortante", 'Dragon Strike active · +1d6 slashing')}
                                color={opts.extrasOn[DRAGON_STRIKE_KEY] === true ? 'primary' : 'default'}
                                variant={opts.extrasOn[DRAGON_STRIKE_KEY] === true ? 'filled' : 'outlined'}
                                onClick={() => toggleExtra(DRAGON_STRIKE_KEY, opts.extrasOn[DRAGON_STRIKE_KEY] !== true)}
                                aria-pressed={opts.extrasOn[DRAGON_STRIKE_KEY] === true}
                                sx={{ minHeight: 32 }}
                            />
                            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5 }}>
                                {tr('Miranda\'s Arm: por 1 minuto depois de ativar na aba Inventário, Golpe corpo a corpo desarmado acertado soma 1d6 cortante. O app não conta o minuto; se o braço conta como desarmado, o mestre decide.', 'Miranda\'s Arm: for 1 minute after activating it in the Inventory tab, a melee unarmed Strike that hits adds 1d6 slashing. The app doesn\'t count the minute; whether the arm counts as unarmed is up to the GM.')}</Typography>
                        </Box>
                    )}
                    {(flurryOk.ok || flurryOk.reason) && (
                        <Box>
                            <Chip
                                label={tr("Flurry of Blows · 1 ação · 2 Golpes", 'Flurry of Blows · 1 action · 2 Strikes')}
                                color={flurrying ? 'primary' : 'default'}
                                variant={flurrying ? 'filled' : 'outlined'}
                                disabled={!flurryOk.ok}
                                onClick={() => toggleExtra(FLURRY_KEY, !flurrying)}
                                aria-pressed={flurrying}
                                sx={{ minHeight: 32 }}
                            />
                            {flurryOk.reason && (
                                <Typography variant="caption" color="warning.main" sx={{ display: 'block', mt: 0.5 }}>{flurryOk.reason}</Typography>
                            )}
                            {flurrying && (
                                <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5 }}>
                                    {tr('Os dois Golpes saem juntos; o 2º já leva a penalidade de ataques múltiplos de um degrau acima. É flourish: uma vez por turno.', 'Both Strikes go out together; the 2nd already takes the multiple attack penalty one step higher. It\'s a flourish: once per turn.')}{stanceOn && !strike.unarmed ? tr(' Com arco, vale dentro de metade do incremento de distância.', ' With a bow, it applies within half the range increment.') : ''}
                                </Typography>
                            )}
                            {flurrying && hasStunningBlows(build) && (
                                <Chip
                                    label={tr(`Stunning Blows · mesma criatura (CD ${classDc(build)})`, `Stunning Blows · same creature (DC ${classDc(build)})`)}
                                    color={stunning ? 'primary' : 'default'}
                                    variant={stunning ? 'filled' : 'outlined'}
                                    onClick={() => toggleExtra(STUNNING_KEY, !stunning)}
                                    aria-pressed={stunning}
                                    size="small"
                                    sx={{ mt: 0.75, minHeight: 28 }}
                                />
                            )}
                        </Box>
                    )}
                    {kiAvailable && (
                        <Box>
                            <Chip
                                label={tr(`Ki Strike / Inner Upheaval · 1 ponto de foco · +1 ataque · +${kiStrikeDice(build.level)}d6`, `Ki Strike / Inner Upheaval · 1 focus point · +1 attack · +${kiStrikeDice(build.level)}d6`)}
                                color={kiOn ? 'primary' : 'default'}
                                variant={kiOn ? 'filled' : 'outlined'}
                                onClick={() => toggleExtra(KI_KEY, !kiOn)}
                                aria-pressed={kiOn}
                                sx={{ minHeight: 32, height: 'auto', '& .MuiChip-label': { whiteSpace: 'normal' } }}
                            />
                            {kiOn && (
                                <ToggleButtonGroup
                                    exclusive
                                    size="small"
                                    fullWidth
                                    value={kiTypeOf(opts.extrasOn)}
                                    onChange={(_, v) => {
                                        if (!v) return
                                        const extrasOn = { ...opts.extrasOn }
                                        KI_TYPES.forEach((t) => { extrasOn[kiTypeKey(t)] = t === v })
                                        setOpts({ ...opts, extrasOn })
                                    }}
                                    sx={{ mt: 0.75 }}
                                >
                                    {KI_TYPES.map((t) => <ToggleButton key={t} value={t}>{KI_TYPE_LABEL[t]}</ToggleButton>)}
                                </ToggleButtonGroup>
                            )}
                            <Typography variant="caption" color={kiOn && focusLeft === 0 ? 'warning.main' : 'text.secondary'} sx={{ display: 'block', mt: 0.5 }}>
                                {kiOn && focusLeft === 0
                                    ? tr('Sem Pontos de Foco: dá para rolar mesmo assim.', 'No Focus Points: you can roll anyway.')
                                    : tr(`A ação é a do próprio Golpe ou Flurry. Gasta 1 Ponto de Foco (${focusLeft} restante${focusLeft === 1 ? '' : 's'}); o tipo do dano extra é à escolha a cada Golpe.`, `The action is the Strike's or Flurry's own. Spends 1 Focus Point (${focusLeft} left); the extra damage type is your choice on each Strike.`)}
                            </Typography>
                        </Box>
                    )}
                    {hasExactingStrike(build) && (
                        <Box>
                            <Chip
                                label={tr("Exacting Strike · 1 ação (Pressionar)", 'Exacting Strike · 1 action (Press)')}
                                color={exacting ? 'primary' : 'default'}
                                variant={exacting ? 'filled' : 'outlined'}
                                onClick={() => {
                                    if (!exacting) setOpts({ ...opts, extrasOn: { ...opts.extrasOn, ...Object.fromEntries(ACTIVITY_KEYS.map((k) => [k, false])) } })
                                    setExacting(!exacting)
                                }}
                                aria-pressed={exacting}
                                sx={{ minHeight: 32 }}
                            />
                            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5 }}>
                                {tr('Se este Golpe errar, ele não conta para a penalidade de ataques múltiplos — marque o próximo ataque de acordo.', 'If this Strike misses, it doesn\'t count toward the multiple attack penalty — mark the next attack accordingly.')}</Typography>
                        </Box>
                    )}
                    {canApplyPoison && (
                        <Box>
                            <StrikeEffect kind="poison" title={tr('Aplicar veneno', 'Apply poison')} active={applyNow}
                                hint={tr('Antes do golpe · +1 ação', 'Before the Strike · +1 action')} onToggle={() => setApplyNow(!applyNow)} />
                            {applyNow && (
                                <Stack spacing={0.5} sx={{ mt: 0.75 }}>
                                    <Select
                                        size="small"
                                        value={po.selected?.name ?? ''}
                                        onChange={(e) => po.setChoice(e.target.value)}
                                        inputProps={{ 'aria-label': tr('Veneno a aplicar', 'Poison to apply') }}
                                        displayEmpty
                                        fullWidth
                                    >
                                        {po.options.map((o) => (
                                            <MenuItem key={o.name} value={o.name} disabled={o.left === 0} sx={{ gap: 1 }}>
                                                <ItemPortrait name={o.name} size={28} />
                                                {o.label} · {isSimplePoison(o.name) ? tr(`${o.left}/${o.of} por dia`, `${o.left}/${o.of} per day`) : `×${o.left}`}
                                            </MenuItem>
                                        ))}
                                    </Select>
                                    <Typography variant="caption" color="text.secondary">
                                        {po.selected
                                            ? tr('Ao rolar: aplica (Interagir, 1 ação), gasta a dose e o Golpe já leva o veneno.', 'On rolling: applies it (Interact, 1 action), spends the dose and the Strike already carries the poison.')
                                            : tr('Sem veneno para aplicar.', 'No poison to apply.')}
                                    </Typography>
                                    {rogue.stored.simpleUsed > 0 && (
                                        <Typography variant="caption" color="text.secondary">
                                            {tr('Veneno simples: ', 'Simple poison: ')}{po.simpleLeft} {tr(' de ', ' of ')}{po.dose} {tr(' doses hoje.', ' doses today.')}{' '}
                                            <Button size="small" onClick={rogue.newDay} sx={{ minWidth: 0, p: 0, verticalAlign: 'baseline' }}>
                                                {tr('Nova preparação', 'New preparation')}</Button>
                                        </Typography>
                                    )}
                                </Stack>
                            )}
                        </Box>
                    )}
                    {weapon && rogue.stored.poison && <Box>
                        <StrikeEffect kind="poison" active={poisonOn} onToggle={() => setPoisonOn(!poisonOn)}
                            title={simplePoison ? tr(`Veneno simples · ${simpleDice.count}d${simpleDice.faces}`, `Simple poison · ${simpleDice.count}d${simpleDice.faces}`) : poisonNote(rogue.stored.poison, poisonDef)}
                            hint={poisonOn ? simplePoison ? tr('No acerto, sem salvaguarda. Não dobra no crítico.', 'On hit, no save. Not doubled on a critical hit.')
                                : tr('No acerto, confira o efeito do veneno.', 'On hit, check the poison effect.')
                                : tr('Na arma, fora desta rolagem.', 'On the weapon, excluded from this roll.')} />
                        <Stack direction="row" sx={{ justifyContent: 'flex-end', alignItems: 'center', flexWrap: 'wrap', gap: 1, mt: .5 }}>
                            <Typography variant="body2">{tr('Após acertar com veneno', 'After a poisoned hit')}</Typography>
                            <Button size="small" variant="outlined" onClick={rogue.clearPoison}>{tr('Marcar veneno usado', 'Mark poison used')}</Button>
                        </Stack>
                    </Box>}
                    {canDebilitate && <Stack spacing={1}>
                        <Typography variant="body2">{tr('Debilitating Strike · Se acertar um alvo desprevenido, escolha um efeito como ação livre.', 'Debilitating Strike · On hitting an off-guard target, choose an effect as a free action.')}</Typography>
                        <Box sx={{ display: 'grid', gap: 1, gridTemplateColumns: 'repeat(auto-fit,minmax(min(100%,205px),1fr))' }}>
                            {DEBILITATIONS.map(d => <StrikeEffect key={d.id} kind={d.id === 'speed' ? 'slow' : 'weaken'} title={d.label.replace(/ (m|feet)$/, '\u00a0$1')}
                                active={debil === d.id} onToggle={() => setDebil(debil === d.id ? null : d.id)} />)}
                        </Box>
                    </Stack>}
                    {gravityApplies(strike, mods) && (
                        <Box>
                            <Chip
                                label={tr(`Primeiro Golpe da rodada · Gravity Weapon +${gravityBonus(strike.weaponDice.count)}`, `First Strike of the round · Gravity Weapon +${gravityBonus(strike.weaponDice.count)}`)}
                                color={opts.extrasOn[FIRST_STRIKE_KEY] !== false ? 'primary' : 'default'}
                                variant={opts.extrasOn[FIRST_STRIKE_KEY] !== false ? 'filled' : 'outlined'}
                                onClick={() => toggleExtra(FIRST_STRIKE_KEY, opts.extrasOn[FIRST_STRIKE_KEY] === false)}
                                aria-pressed={opts.extrasOn[FIRST_STRIKE_KEY] !== false}
                                sx={{ minHeight: 32 }}
                            />
                            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5 }}>
                                {tr('Bônus de status igual a 2 × os dados da arma, só no primeiro Golpe com arma de cada rodada. Desligue nos seguintes.', 'Status bonus equal to 2 × the weapon dice, only on the first Strike with a weapon each round. Turn it off on the following ones.')}</Typography>
                        </Box>
                    )}
                    {spec && <StrikeEffect kind="critical" active={specOn}
                        title={tr('No crítico · ', 'On critical hit · ') + spec.effect.label}
                        hint={[spec.source.kind === 'raging' && !specOn && tr('Inativo', 'Inactive'), spec.source.reason, spec.effect.note,
                            !spec.effect.damage && tr('Aplique o efeito à mão.', 'Apply the effect manually.')].filter(Boolean).join(' · ')}
                        onToggle={spec.source.kind === 'prey' || spec.source.kind === 'situational' ? () => toggleExtra(SPEC_KEY, !specOn) : undefined} />}

                    {plan.warnings.map((w) => <Alert key={w} severity="warning" sx={{ py: 0 }}>{w}</Alert>)}
                    {loading && <Typography variant="caption" color="text.secondary">{tr('Buscando os traços da arma no AON…', 'Looking up the weapon\'s traits on AON…')}</Typography>}
                    <SituationalNotes mods={mods} />
                    <FortuneChips fortune={fortune} blocked={fortuneBlocked} />
                    {stanceOn && strike.unarmed && (
                        <Alert severity="warning" sx={{ py: 0 }}>{tr('Na Monastic Archer Stance os únicos Golpes possíveis são os de arco: desligue a postura na faixa do Monge para atacar desarmado.', 'In Monastic Archer Stance the only possible Strikes are bow Strikes: turn the stance off in the Monk bar to attack unarmed.')}</Alert>
                    )}
                    {perfectStrikeApplies(build, strike) && (
                        <Box>
                            <Button
                                size="small"
                                variant="outlined"
                                onClick={() => {
                                    actions.spendReaction()
                                    monkSlots.spendFocus()
                                    send(checkRoll(who, `Perfect Strike — ${strike.label ?? strike.name}`, plan.attackParts, null, tr('rerrola o ataque que errou (fortuna): vale o novo resultado', 'rerolls the attack that missed (fortune): the new result applies')), false)
                                }}
                            >
                                {tr('Perfect Strike · rerrolar o ataque que errou (reação + 1 ponto de foco)', 'Perfect Strike · reroll the attack that missed (reaction + 1 focus point)')}</Button>
                            <Typography variant="caption" color={focusLeft === 0 || actions.stored.reacted ? 'warning.main' : 'text.secondary'} sx={{ display: 'block', mt: 0.5 }}>
                                {focusLeft === 0 ? tr('Sem Pontos de Foco. ', 'No Focus Points. ') : ''}{actions.stored.reacted ? tr('A reação desta rodada já foi usada. ', 'This round\'s reaction was already used. ') : ''}
                                {tr('Rola o ataque de novo com a mesma conta acima (MAP incluído) e vale o novo resultado. O dano é rolado à parte, se acertar.', 'Rolls the attack again with the same math above (MAP included) and the new result applies. The damage is rolled separately, if it hits.')}</Typography>
                        </Box>
                    )}

                    <RollAdjustments attack={opts.attackAdjust} onAttack={attackAdjust => setOpts({ ...opts, attackAdjust })}
                        damage={opts.damageAdjust} onDamage={damageAdjust => setOpts({ ...opts, damageAdjust })}
                        dice={opts.extraDice} valid={diceValid}
                        onDice={(expr, valid) => { setOpts(o => ({ ...o, extraDice: expr })); setDiceValid(valid) }} />
                </Stack>
            </DialogContent>
            <RollActions
                mythicOption={request.preset?.mythicPaid ? null : mythicOptionFor(build, 'strike')}
                label={request.preset?.mythicPaid ? tr(`Rolar ✦ ${signed(plan.attackTotal + (plan.mythicDelta ?? 0))}`, `Roll ✦ ${signed(plan.attackTotal + (plan.mythicDelta ?? 0))}`) : undefined}
                total={plan.attackTotal}
                mythicDelta={plan.mythicDelta}
                mythicPoints={mythicPoints}
                onClose={onClose}
                // Magia escolhida e ainda não pronta (buscando, sem slot, regra): o jogador
                // precisa trocar por "Só o Golpe" — rolar sem ela em silêncio enganaria.
                disabled={loading || !diceValid || (devising && stratD20 == null) || (canSpellstrike && !!ss.option && !ss.ready)}
                onRoll={(mythic) => {
                    if (prepay) actions.spend(prepay)
                    if (applying) po.applyChosen()
                    const paid = !!request.preset?.mythicPaid
                    if (paid) { /* a reação e o ponto já saíram pelo talento */ }
                    else if (asReaction) { if (!actions.stored.reacted) actions.toggleReaction() }
                    else if (!takePrepaidStrike()) actions.spend(actionCostNow, actionKind)
                    const mythicDelta = mythic || paid ? plan.mythicDelta : null
                    const noted = (r: TableRoll): TableRoll => {
                        const poisoned = simplePoison && poisonUsed ? withSimplePoison(r, simpleDice) : r
                        const withNote = rollNote ? { ...poisoned, note: rollNote } : poisoned
                        if (devising && stratD20 != null) {
                            // O d20 do estratagema vira o do Golpe e sai da memória: vale uma vez.
                            clearStratagem(who.slug)
                            return withStratagemD20(withNote, stratD20)
                        }
                        return fortune.apply(withNote)
                    }
                    if (kiOn) monkSlots.spendFocus()
                    // Uma por parcela da rolagem, na mesma ordem.
                    const partList = strikePartTypes(physicalType(strike.damageType), plan.extras)
                    if (flurrying && secondPlan) {
                        send(noted(flurryRoll(who, strike, [plan, secondPlan], sub)), false)
                        return
                    }
                    if (!spellstriking || !ss.option || !ss.spell) {
                        send(noted(strikeRoll(who, strike, plan, mythicDelta, sub)), mythic,
                            simplePoison && poisonUsed ? [...partList, 'poison'] : undefined)
                        return
                    }
                    ss.spend()
                    // A magia do Spellstrike já saiu do slot: marcar o slot na lista depois não conta de novo.
                    pairCast(ss.option.name, 'roll')
                    magus.spendSpellstrike()
                    if (ss.enterCascade && magus.canCascade && !magus.stored.cascade) {
                        // O tipo da postura é o da última magia: a primeira parcela de dano ligada.
                        const type = ss.chosen.flatMap((c) => c.types).find((t) => (CASCADE_TYPES as readonly string[]).includes(t))
                        magus.setCascadeType(type ?? 'force')
                        magus.setCascade(true)
                        actions.spend(1)
                    }
                    // Magia de salvaguarda: a CD é a do BLOCO de onde ela vem (a do Mythic Magic é a mítica), ou a do
                    // grupo de foco no truque de foco; a de ataque usa o Golpe.
                    const caster = build.spellCasters?.[ss.option.casterIndex]
                    const baseDc = ss.option.focus ? ss.option.focus.dc : caster ? spellcasterStats(build, caster).dc : null
                    const dc = baseDc != null ? baseDc + mods.total.spellDc : null
                    const defense = !ss.usesAttack && ss.spell.defense ? tr(`salvaguarda: ${ss.spell.defense}${dc ? ` (CD ${dc})` : ''}`, `save: ${ss.spell.defense}${dc ? ` (DC ${dc})` : ''}`) : null
                    const amped = ss.ampOn ? tr('amplificada', 'amped') : null
                    send(noted(spellstrikeRoll(who, strike, plan, mythicDelta, [sub, `rank ${ss.option.rank}`, amped, defense].filter(Boolean).join(' · '), {
                        name: ss.option.name,
                        components: ss.chosen,
                        usesAttack: ss.usesAttack,
                    })), mythic, [
                        ...partList,
                        // Magia de salvaguarda: sem tipo, o automático não aplica e o mestre confere a salvaguarda.
                        ...(ss.usesAttack ? partTypes(ss.chosen) : ss.chosen.map(() => '')),
                        ...(simplePoison && poisonUsed ? ['poison'] : []),
                    ])
                }}
            />
        </>
    )
}

// ── Magia ────────────────────────────────────────────────────────────────────

/** O mesmo texto da linha Defense traduzida, para a magia que só diz a salvaguarda no corpo. */
const BASIC_SAVE_LABEL = {
    fortitude: tr('Fortitude básico', 'basic Fortitude'),
    reflex: tr('Reflexos básico', 'basic Reflex'),
    will: tr('Vontade básico', 'basic Will'),
}

const SpellBody = ({ request, build, mods, mythicPoints, onClose }: BodyProps<Extract<RollRequest, { kind: 'spell' }>>) => {
    const who = useRollerIdentity(build)
    const { spell, castRank } = request
    // Magia mítica que manda atacar com proficiência mítica (Banishing Touch): o bloco não sabe disso.
    const attack = useMemo(
        () => (request.attack && isMythicAttackSpell(request.name) ? mythicSpellAttack(build, request.attack) : request.attack),
        [build, request.attack, request.name],
    )
    const traits = (spell?.traits ?? []).map((t) => t.toLowerCase())
    // Limite de alvos pelo catálogo (Electric Arc: 2; Fear elevada: 5) e o teste que só o texto diz (Shatter Mind, Inkshot).
    const targetRule = useMemo(() => spellTargetRule(request.name, castRank ?? null), [request.name, castRank])
    const textSave = (targetRule?.textTest !== 'attack' ? targetRule?.textTest : undefined) ?? pickedSave(request.name)
    // Sem descrição (o "Atq" do cartão do conjurador): é o ataque genérico.
    const hasAttack = !!attack && (!spell || traits.includes('attack') || targetRule?.textTest === 'attack')
    const defenseText = spell?.defense || (textSave ? BASIC_SAVE_LABEL[textSave] : null)

    const scaled = spell && castRank != null ? scaleSpell(spell, castRank) : null
    // Falling Stars: a energia das estrelas é escolha de quem conjura, dita em outra frase.
    const energyPick = energyChoice(request.name)
    const [energyType, setEnergyType] = useState(energyPick?.types[0])
    const baseComponents = (scaled ? damageComponents(scaled) : []).map((c) => (energyPick && c.id === energyPick.part ? { ...c, types: [energyType!] } : c))

    // Amp do psi cantrip (1 Ponto de Foco) e Conservation of Energy: os dois
    // mexem no dano antes de qualquer outra coisa.
    const slots = useSpellSlots(slotsKeyFor(build), build.focusPoints ?? 0, legacyCharKey(build))
    const energy = useEnergy(energyKeyFor(build))
    // Ações do turno: a magia custa o que a AON diz (reação, ação livre e "1 a 3" não gastam sozinhas).
    const actions = useActions(actionsKeyFor(build), mods)
    // Magia de ação variável: o jogador escolhe quantas ações gasta, e o custo, o dano e o efeito seguem a escolha.
    const range = spell ? actionRange(spell.actions) : null
    const [chosenActions, setChosenActions] = useState<number | null>(null)
    const nActions = range ? Math.min(range.max, Math.max(range.min, chosenActions ?? range.min)) : null
    // A salvaguarda chega TRADUZIDA ("Reflexos básico") — casa as duas línguas.
    const basic = (!!textSave || /\bbasic\b|básic/i.test(spell?.defense ?? '')) && !skipsSave(request.name, nActions)
    const variantOpts = useMemo(() => variantOptionsFor(build), [build])
    const variant = nActions != null && castRank != null ? variantFor(request.name, castRank, nActions, variantOpts) : null
    // Blazing Bolt: um raio por ação, cada um contra um alvo diferente; o jogador pode disparar menos (um alvo só, com
    // o dano da versão de 2 ou 3 ações). `null` = todos os raios da versão (Player Core pg. 318).
    const [rayChoice, setRayChoice] = useState<number | null>(null)
    const maxRays = variant?.rays ?? 1
    // Force Barrage: um destino por projétil, repetível. Mais projéteis que parcelas cabem na rolagem = rolagem livre.
    const missiles = variant?.missiles && variant.missiles.count > 1 && variant.missiles.count <= MAX_DAMAGE_PARTS ? variant.missiles : null
    // Force Bolt: acerta sozinho um alvo, como um projétil só.
    const bolt = !variant && targetRule?.family === 'missiles' && targetRule.max === 1
    const shotMode = { shots: missiles?.count ?? 1, repeat: true, missiles: true }
    // Cura ou PV temporários (Heal, Harm, Lay on Hands) nunca viram proposta de dano: num aliado, o automático
    // pediria a salvaguarda e tiraria PV. O alvo do tipo errado (morto-vivo) fica com o mestre, pelo dano manual.
    // Cura vai com os dois ramos (`targeting.heal`): o mestre decide por alvo quem é curado, ferido ou ignorado.
    const healOne = healsOrHarms(request.name)
    const pureHeal = baseComponents.length > 0 && baseComponents.every((c) => c.kind === 'healing')
    const healing = healOne || pureHeal
    const heals = baseComponents.some((c) => c.kind !== 'damage')
    // Salvaguarda não básica (Fear): sem dano a repartir, mas o app rola por quem se defende.
    const saveKey = anySave(spell?.defense ?? undefined)
    const targets = useCombatTargets(who.slug, healing ? 'area' : heals ? 'mention' : missiles || bolt ? shotMode : hasAttack ? (maxRays === 1 ? 'strike' : 'rays') : basic ? 'area' : spell ? 'mention' : null,
        hasAttack && maxRays > 1 ? maxRays : healOne ? healTargets(request.name, nActions) : pureHeal ? request.name.toLowerCase() === 'rebuke death' ? nActions : null
            : targetRule?.family === 'list' || targetRule?.family === 'perTarget' ? targetRule.max : targetRule?.family === 'nonBasic' ? targetRule.max : null, targetRule?.family === 'chain',
        !healing && !heals && (hasAttack || basic || !!missiles || bolt || !!saveKey))
    // Com um alvo, a mesma rolagem de ataque de magia simples (sem shots).
    // Escolher menos alvos não muda a potência nem o custo da versão conjurada.
    const rayCount = maxRays > 1 && targets.targeting ? targets.targeting.ids.length : Math.min(rayChoice ?? maxRays, maxRays)
    const versus: Versus | undefined = !targets.link || healing || heals || basic ? undefined
        : hasAttack ? { ...targets.link, against: 'ac' }
            : saveKey && request.dc ? { ...targets.link, against: 'save', defense: saveKey, dc: request.dc,
                ...(traits.includes('incapacitation') && castRank != null ? { incap: 2 * castRank } : {}) } : undefined
    const spellActions = range ? (nActions ?? range.min) : spell ? (actionCost(spell.actions) ?? 0) : 0
    const lackingSpell = actions.missing(spellActions)
    // Rolar também CONJURA: paga as ações e o recurso (slot, foco, Ponto Mítico). Marcar o slot
    // à mão depois da rolagem não paga de novo — `pairCast` casa as duas (ver `spellCast.ts`).
    const spellCast = useSpellCast(build, mods, mythicPoints, slots)
    // Magia estudiosa: a Arcane Cascade pode vir logo depois, como ação livre (em vez da ação de sempre).
    const magus = useMagus(magusKeyFor(build), build)
    const studious = !!spell && magus.canCascade && !magus.stored.cascade && isStudiousSpell(build, request.name)
    const [studiousCascade, setStudiousCascade] = useState(true)
    const resource: CastResource = spell ? (request.cast ?? NO_RESOURCE) : NO_RESOURCE
    const castTime = spell ? castTimeOf(spell.actions) : null
    const resourceLacking =
        resource.kind === 'slot' || resource.kind === 'spontaneous' ? slots.usedOf(resource.key) >= resource.total
            : resource.kind === 'focus' ? slots.focusUsed >= slots.focusMax
                : resource.kind === 'mythic' ? mythicPoints.available <= 0
                    : false
    const resourceText =
        resource.kind === 'slot' || resource.kind === 'spontaneous' ? tr(`1 slot de rank ${castRank ?? '?'}`, `1 rank ${castRank ?? '?'} slot`)
            : resource.kind === 'focus' ? tr('1 ponto de foco', '1 focus point')
                : resource.kind === 'mythic' ? tr('1 Ponto Mítico (Mythic Magic)', '1 Mythic Point (Mythic Magic)')
                    : null
    const costText = [
        castTime?.kind === 'reaction' ? tr('a reação', 'the reaction') : spellActions > 0 ? `${spellActions} ${spellActions === 1 ? tr('ação', 'action') : tr('ações', 'actions')}` : null,
        resourceText,
    ].filter(Boolean).join(tr(' e ', ' and '))
    const ampDef = request.psychic && canAmpPsiCantrips(build) ? psiAmpFor(request.name) : null
    const focusLeft = Math.max(0, (build.focusPoints ?? 0) - slots.focusUsed)
    const [ampOn, setAmpOn] = useState(false)
    const [melee, setMelee] = useState(false)
    const conserve = !!request.psychic && hasConservation(build) && isEnergySpell(request.name)
    const [picked, setPicked] = useState<EnergyMode | null>(null)
    const mode: EnergyMode | null = conserve ? (picked && energy.allowed.includes(picked) ? picked : energy.allowed[0]) : null

    const buildComponents = (amped: boolean): ScaledComponent[] => {
        const amp = amped && ampDef?.damage && castRank != null ? ampDef.damage(castRank, melee) : null
        const swapped: ScaledComponent[] = amp
            ? [...ampComponents(amp), ...baseComponents.filter((c) => c.kind !== 'damage')]
            : baseComponents
        return mode ? swapped.map((c) => (c.kind === 'damage' ? { ...c, types: convertTypes(c.types, mode) } : c)) : swapped
    }
    const components = variant?.components ?? buildComponents(ampOn)
    const [selected, setSelected] = useState<Set<number>>(() => defaultParts(request.name, components, nActions))
    const [map, setMap] = useState<0 | 1 | 2>(0)
    const [adjust, setAdjust] = useState(0)

    const fortune = useFortune(build, mods, mythicPoints, hasAttack ? 'attack' : null)
    // Sure Strike vale para qualquer ataque: as penalidades de circunstância (Caído) saem também do ataque de magia.
    const baseAttack = attack && fortune.active?.id === 'sure-strike'
        ? [...attack.parts.filter((p) => p.kind !== 'condition'), ...conditionParts(sureStrikeMods(mods), 'attackSpell')] : attack?.parts ?? []
    const attackParts: CheckPart[] | null = hasAttack ? [
        ...baseAttack,
        ...(map ? [{ label: tr(`${map + 1}º ataque`, `${['1st', '2nd', '3rd'][map] ?? `${map + 1}th`} attack`), value: -5 * map, kind: 'map' as const }] : []),
        ...(adjust ? [{ label: tr('Ajuste', 'Adjustment'), value: adjust, kind: 'other' as const }] : []),
    ] : null
    const total = attackParts ? sumParts(attackParts) : null
    const chosen = components.filter((c) => selected.has(c.id) && !c.uncertain)
    // Sem ataque nem dano (Guidance, Bless…): não há o que rolar, mas ainda se conjura.
    const nothing = !attackParts && chosen.length === 0
    const castOnly = nothing && !!spell

    // Psique liberada: bônus de status igual ao dobro do rank, uma vez só, no dano
    // inicial (a primeira parcela imediata de dano) — nunca no persistente.
    const psycheBonus = psycheApplies(mods, spell, request.psychic) && castRank != null ? psycheDamageBonus(castRank) : 0
    const psycheTarget = psycheBonus ? chosen.find((c) => c.kind === 'damage' && !c.persistent) : undefined
    const rolled = psycheTarget
        ? chosen.map((c) => (c === psycheTarget ? { ...c, value: { ...c.value, flat: c.value.flat + psycheBonus } } : c))
        : chosen
    // O que o jogador soma ao dano/cura (ajuste fixo e dados extras), como parcelas a mais da mesma natureza da
    // primeira parcela imediata. Ataque de magia: dobram no crítico junto com o resto.
    const [damageAdjust, setDamageAdjust] = useState(0)
    const [extraDice, setExtraDice] = useState<DiceExpr | null>(null)
    const [diceValid, setDiceValid] = useState(true)
    const extraTarget = chosen.find((c) => (c.kind === 'damage' || c.kind === 'healing') && !c.persistent)
    const userExtra = extraTarget ? extraSpellComponents(extraTarget.kind, extraDice, damageAdjust) : []
    // Projéteis distribuídos: uma parcela de 1d4+1 por projétil, na ordem dos destinos. Com extra do jogador, vai sem alvo.
    const shards = missiles && targets.targeting?.shots && !userExtra.length
        ? Array.from({ length: missiles.count }, (_, i): ScaledComponent => ({ ...missiles.each, id: 9800 + i })) : null
    const rollComponents = shards ?? [...rolled, ...userExtra]
    // Cura e dano ligados juntos somariam os dois ramos num total só: aí a rolagem vai sem alvo.
    const oneBranch = new Set(rollComponents.filter((c) => !c.persistent).map((c) => c.kind)).size === 1
    const picksTargets = targetRule?.family === 'overlap' || !!pickedSave(request.name)
    const sendHeal = useSend(mythicPoints, onClose, oneBranch && targets.targeting ? { ...targets.targeting, save: 'fortitude', dc: request.dc } : undefined,
        (total) => healBranches(request.name, castRank ?? spell?.level ?? 1, nActions, total), targets.names)
    const sendDamage = useSend(mythicPoints, onClose, targets.targeting && {
        ...targets.targeting,
        ...(picksTargets ? { review: true as const } : {}),
        save: basic ? textSave ?? basicDefense(spell?.defense ?? undefined) : undefined,
        dc: basic ? request.dc : undefined,
        damageType: extraTarget?.kind === 'damage' && extraTarget.types.length === 1 ? extraTarget.types[0] : undefined,
        types: partTypes(rollComponents, extraTarget?.types.length === 1 ? extraTarget.types[0] : undefined),
    }, undefined, targets.names, versus)

    const send = healing ? sendHeal : sendDamage

    const sub = [
        castRank != null ? `rank ${castRank}` : null,
        attackParts && map ? mapLabel(map) : null,
        basic && defenseText ? tr(`salvaguarda: ${defenseText}`, `save: ${defenseText}`) : null,
        ampOn && ampDef ? tr('amplificada', 'amped') : null,
        mode ? tr('energia: ', 'energy: ') + (mode === 'add' ? tr('adicionando (fogo)', 'adding (fire)') : tr('removendo (frio)', 'removing (cold)')) : null,
        psycheTarget ? tr(`psique liberada +${psycheBonus}`, `psyche unleashed +${psycheBonus}`) : null,
    ].filter(Boolean).join(' · ')

    return (
        <>
            <RollTitle color={who.color}>{request.name}{castRank != null ? ` (rank ${castRank})` : ''}</RollTitle>
            <DialogContent>
                <Stack spacing={1.5} sx={{ pt: 0.5 }}>
                    {range && <SpellActions range={range} name={request.name} rank={castRank} opts={variantOpts} value={nActions!}
                        onChange={n => {
                            if (n === nActions) return
                            setChosenActions(n)
                            const next = castRank == null ? null : variantFor(request.name, castRank, n, variantOpts)
                            targets.limitRays(next?.rays ?? 1)
                            if (next?.components || partsByActions(request.name)) setSelected(defaultParts(request.name, next?.components ?? components, n))
                        }} />}
                    {spell && <Box sx={{ p: 1.5, color: chrome.text, borderRadius: 2.5, overflowWrap: 'anywhere',
                        background: `radial-gradient(ellipse at 0 0, ${green.mid}, ${green.deepest} 85%)` }}>
                        <Stack direction="row" alignItems="center" spacing={1.25}>
                            <StrikeSeal kind={chosen[0]?.kind === 'damage' ? chosen[0].types[0] : chosen[0]?.kind ?? 'force'} />
                            <Box sx={{ flex: 1, minWidth: 0 }} aria-live="polite">
                                <Typography variant="body2" sx={{ color: gold.bright, fontWeight: 700 }}>
                                    {attackParts ? tr('Ataque de magia', 'Spell attack') : defenseText || (healing ? tr('Cura', 'Healing') : tr('Efeito', 'Effect'))}
                                    {!attackParts && defenseText && request.dc ? tr(` · CD ${request.dc}`, ` · DC ${request.dc}`) : ''}
                                </Typography>
                                <Typography sx={{ fontWeight: 700, fontSize: '1.12rem', lineHeight: 1.25 }}>
                                    {rayCount > 1 && rolled.length > 0 && `${rayCount} × `}
                                    {rolled.length ? rolled.map(componentLabel).join(' + ') : castOnly ? tr('Só conjurar', 'Cast only') : tr('Só ataque', 'Attack only')}
                                </Typography>
                                {userExtra.length > 0 && <Typography variant="body2" sx={{ color: chrome.textSoft }}>
                                    {rayCount > 1 ? tr('No primeiro raio', 'On first ray') : tr('Ajustes', 'Adjustments')}
                                    {' · '}{[damageAdjust ? signed(damageAdjust) : '', extraDice ? exprText(extraDice) : ''].filter(Boolean).join(' · ')}
                                </Typography>}
                            </Box>
                            {total != null && <Typography key={total} sx={{ fontFamily: displayFont, fontWeight: 700, fontSize: '1.45rem',
                                '@media (prefers-reduced-motion: no-preference)': { animation: (map || adjust) ? `${pop} 280ms` : 'none' } }}>{signed(total)}</Typography>}
                        </Stack>
                        {costText && <Typography variant="body2" sx={{ color: chrome.textSoft, borderTop: '1px solid ' + chrome.lineStrong, mt: 1, pt: .75 }}>
                            {castOnly ? tr('Conjurar', 'Cast') : tr('Rolar', 'Roll')} {tr(' gasta ', ' spends ')}{costText}.
                            {resource.kind === 'slot' || resource.kind === 'spontaneous' ? tr(' Um slot já marcado não é gasto de novo.', ' A marked slot is not spent again.') : ''}
                        </Typography>}
                    </Box>}
                    {range && (maxRays > 1 ? <Typography variant="body2" color="text.secondary">
                        {tr(`Até ${maxRays} raios, um por alvo. A penalidade de ataques múltiplos só aumenta depois de todos os raios.`,
                            `Up to ${maxRays} rays, one per target. Your multiple attack penalty increases only after all rays.`)}
                    </Typography> : variant ? variant.notes.map(note => <Typography key={note} variant="body2" color="text.secondary">{note}</Typography>)
                        : <Alert severity="info">{tr('Confira na descrição como as ações mudam o alcance, os alvos e o dano.', 'Check the description for how actions affect range, targets, and damage.')}</Alert>)}
                    {targets.picker}
                    {attackParts && maxRays > 1 && !targets.targeting && <CombatChoice
                        label={tr('Raios na rolagem livre', 'Rays for untargeted roll')} value={rayCount} onChange={setRayChoice}
                        options={Array.from({ length: maxRays }, (_, i) => [i + 1, i ? tr(`${i + 1} raios`, `${i + 1} rays`) : tr('1 raio', '1 ray')])} />}
                    {energyPick && (
                        <TextField select size="small" label={tr('Energia escolhida', 'Chosen energy')} value={energyType} onChange={(e) => setEnergyType(e.target.value)}>
                            {energyPick.types.map((t) => <MenuItem key={t} value={t}>{translateDamageType(t)}</MenuItem>)}
                        </TextField>
                    )}
                    {attackParts && (
                        <>
                            <CombatChoice<0 | 1 | 2> label={tr('Ataque', 'Attack')} value={map} onChange={setMap}
                                options={[[0, tr('1º', '1st')], [1, tr('2º (−5)', '2nd (−5)')], [2, tr('3º (−10)', '3rd (−10)')]]} />
                            {spell ? <Typography variant="body2" color="text.secondary">
                                {attackParts.map(p => `${p.label} ${signed(p.value)}`).join(' · ')}
                            </Typography> : <Memorial title={tr("Ataque de magia", 'Spell attack')} parts={attackParts} total={total!} />}
                            {isMythicAttackSpell(request.name) && !attack!.alreadyMythic && (
                                <Typography variant="caption" sx={{ color: MYTHIC_COLOR }}>
                                    {tr('Magia mítica: o ataque usa a proficiência mítica (nível + 10), como a AON manda.', 'Mythic spell: the attack uses mythic proficiency (level + 10), as AON says.')}</Typography>
                            )}
                            {attack!.alreadyMythic && (
                                <Typography variant="caption" sx={{ color: MYTHIC_COLOR }}>
                                    {tr('Mythic Magic: o ataque já usa a proficiência mítica, e o Ponto Mítico sai ao conjurar.', 'Mythic Magic: the attack already uses mythic proficiency, and the Mythic Point is spent when casting.')}</Typography>
                            )}
                        </>
                    )}

                    {ampDef && castRank != null && (
                        <Box>
                            <Chip
                                label={tr(`Amplificar · 1 Ponto de Foco (${focusLeft} restante${focusLeft === 1 ? '' : 's'})`, `Amp · 1 Focus Point (${focusLeft} left)`)}
                                color={ampOn ? 'primary' : 'default'}
                                variant={ampOn ? 'filled' : 'outlined'}
                                disabled={!ampOn && focusLeft === 0}
                                aria-pressed={ampOn}
                                onClick={() => {
                                    const next = !ampOn
                                    setAmpOn(next)
                                    setSelected(defaultParts(request.name, buildComponents(next), nActions))
                                }}
                                sx={{ minHeight: 32 }}
                            />
                            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5 }}>
                                {ampDef.summary} {tr(' O ponto é gasto ao rolar.', ' The point is spent when rolling.')}</Typography>
                            {ampOn && ampDef.meleeOption && (
                                <Chip
                                    size="small"
                                    label={tr("Ataque corpo a corpo (d12)", 'Melee attack (d12)')}
                                    color={melee ? 'primary' : 'default'}
                                    variant={melee ? 'filled' : 'outlined'}
                                    aria-pressed={melee}
                                    onClick={() => setMelee(!melee)}
                                    sx={{ mt: 0.5 }}
                                />
                            )}
                            {ampOn && ampDef.notes(castRank, melee).map((n) => (
                                <Typography key={n} variant="caption" sx={{ display: 'block', color: PSYCHE_COLOR }}>{n}</Typography>
                            ))}
                        </Box>
                    )}

                    {conserve && (
                        <Box>
                            <Typography variant="caption" color="text.secondary">Conservation of Energy</Typography>
                            <ToggleButtonGroup exclusive size="small" value={mode} fullWidth onChange={(_, v: EnergyMode | null) => { if (v) setPicked(v) }}>
                                <ToggleButton value="add" disabled={!energy.allowed.includes('add')} sx={{ textTransform: 'none' }}>{tr('Adicionar (fogo)', 'Add (fire)')}</ToggleButton>
                                <ToggleButton value="remove" disabled={!energy.allowed.includes('remove')} sx={{ textTransform: 'none' }}>{tr('Remover (frio)', 'Remove (cold)')}</ToggleButton>
                            </ToggleButtonGroup>
                            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5 }}>
                                {energy.stored.last ? tr('A última foi a oposta: esta tem de ser a outra.', 'The last one was the opposite: this one has to be the other.') : tr('Neutro: a primeira escolha é livre.', 'Neutral: the first choice is free.')} {tr(' Rolar registra a escolha.', ' Rolling records the choice.')}</Typography>
                        </Box>
                    )}

                    {components.length > 0 && (
                        <Box>
                            <Typography variant="body2" sx={{ fontWeight: 700, mb: .75 }}>
                                {components.length > 1 ? tr('Escolha os efeitos que se aplicam', 'Choose the effects that apply') : tr('Efeito da magia', 'Spell effect')}
                            </Typography>
                            <Box sx={{ display: 'grid', gap: 1, gridTemplateColumns: 'repeat(auto-fit,minmax(min(100%,205px),1fr))' }}>
                                {components.map(c => <StrikeEffect key={c.id} kind={c.kind === 'damage' ? c.types[0] : c.kind}
                                    title={componentLabel(c)} active={selected.has(c.id) && !c.uncertain} disabled={c.uncertain}
                                    hint={c.uncertain ? tr('Role à mão', 'Roll manually') : c.persistent ? tr('No fim do turno', 'At end of turn')
                                        : maxRays > 1 ? tr('Por raio que acertar', 'Per ray that hits') : undefined}
                                    onToggle={() => setSelected(prev => {
                                        const next = new Set(prev)
                                        if (!next.delete(c.id)) next.add(c.id)
                                        return next
                                    })} />)}
                            </Box>
                            {components.some((c) => c.uncertain) && (
                                <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5 }}>
                                    {tr('"(?)": o número deste rank não pôde ser lido com segurança — role à mão.', '"(?)": this rank\'s number couldn\'t be read safely — roll it by hand.')}</Typography>
                            )}
                            {basic && (
                                <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5 }}>
                                    {tr('Salvaguarda básica: a mesa vê o dano de cada grau (sucesso ½, falha crítica ×2).', 'Basic save: the table sees the damage for each degree (success ½, critical failure ×2).')}</Typography>
                            )}
                            {attackParts && chosen.length > 0 && (
                                <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5 }}>
                                    {tr('Crítico: dobra o rolado (o persistente entra à parte, como a magia mandar).', 'Critical: doubles what\'s rolled (persistent damage goes separately, as the spell says).')}</Typography>
                            )}
                        </Box>
                    )}

                    {psycheTarget && (
                        <Typography variant="caption" sx={{ color: PSYCHE_COLOR, display: 'block' }}>
                            {tr('Psique liberada: +', 'Psyche unleashed: +')}{psycheBonus}{tr(' de dano (status, o dobro do rank ', ' damage (status, twice the rank ')}{castRank}{tr(') na primeira parcela de dano.', ') on the first damage part.')}</Typography>
                    )}

                    {spell && castRank != null && !scaled && (
                        <Alert severity="info" sx={{ py: 0 }}>
                            {tr('O dano desta magia ainda não está no formato que dá para rolar. Feche e abra a magia de novo.', 'This spell\'s damage isn\'t in a rollable format yet. Close the spell and open it again.')}</Alert>
                    )}
                    {spell && components.length === 0 && scaled && !attackParts && (
                        <Alert severity="info" sx={{ py: 0 }}>{tr('Esta magia não tem ataque nem dano para rolar: "Conjurar" só registra o gasto.', 'This spell has no attack or damage to roll: "Cast" only records the spending.')}</Alert>
                    )}
                    {spell && resourceLacking && (
                        <Alert severity="warning" sx={{ py: 0 }}>
                            {resource.kind === 'mythic' ? tr('Você não tem Pontos Míticos.', 'You have no Mythic Points.') : resource.kind === 'focus' ? tr('Você não tem pontos de foco.', 'You have no focus points.') : tr('Não há slot disponível deste rank.', 'There\'s no slot available at this rank.')} {tr(' Dá para conjurar mesmo assim, mas nada é descontado.', ' You can cast anyway, but nothing is deducted.')}</Alert>
                    )}

                    {lackingSpell > 0 && (
                        <Alert severity="warning" sx={{ py: 0 }}>
                            {tr('Você não tem ações suficientes neste turno (faltam ', 'You don\'t have enough actions this turn (missing ')}{lackingSpell}{tr('). Dá para rolar mesmo assim.', '). You can roll anyway.')}</Alert>
                    )}
                    {studious && (
                        <Chip
                            label={tr("Magia estudiosa: entrar na Arcane Cascade como ação livre", 'Studious spell: enter Arcane Cascade as a free action')}
                            color={studiousCascade ? 'primary' : 'default'}
                            variant={studiousCascade ? 'filled' : 'outlined'}
                            aria-pressed={studiousCascade}
                            onClick={() => setStudiousCascade(!studiousCascade)}
                            sx={{ minHeight: 32, height: 'auto', alignSelf: 'flex-start', '& .MuiChip-label': { whiteSpace: 'normal' } }}
                        />
                    )}
                    {attackParts && <SituationalNotes mods={mods} />}
                    {attackParts && <FortuneChips fortune={fortune} />}
                    {spell && isSureStrike(request.name) && sureStrikeWarnings(who.slug, mods).map((w) => (
                        <Alert key={w} severity="warning" sx={{ py: 0 }}>{w[0].toUpperCase() + w.slice(1)}.</Alert>
                    ))}
                    {(attackParts || extraTarget) && <RollAdjustments attack={adjust} damage={damageAdjust} valid={diceValid} dice={extraDice}
                        healing={extraTarget?.kind === 'healing'} onAttack={attackParts ? setAdjust : undefined} onDamage={extraTarget ? setDamageAdjust : undefined}
                        onDice={(expr, valid) => { setExtraDice(expr); setDiceValid(valid) }} />}
                    {rayCount > 1 && extraTarget && (damageAdjust !== 0 || extraDice) && (
                        <Typography variant="caption" color="text.secondary">
                            {tr('Com vários raios, o que você somou entra só no primeiro.', 'With several rays, what you added goes only into the first one.')}</Typography>
                    )}
                </Stack>
            </DialogContent>
            <RollActions
                mythicOption={mythicOptionFor(build, 'spell-attack')}
                total={total}
                mythicDelta={attack?.mythicDelta ?? null}
                alreadyMythic={attack?.alreadyMythic}
                mythicPoints={mythicPoints}
                onClose={onClose}
                disabled={(nothing && !castOnly) || !diceValid}
                label={castOnly ? tr('Conjurar', 'Cast') : attackParts && maxRays > 1
                    ? !targets.targeting ? tr(`Rolar sem alvo (${rayCount})`, `Roll untargeted (${rayCount})`)
                        : tr(`Rolar ${rayCount} ${rayCount === 1 ? 'raio' : 'raios'} · ${signed(total!)}`, `Roll ${rayCount} ${rayCount === 1 ? 'ray' : 'rays'} · ${signed(total!)}`)
                    : undefined}
                onRoll={(mythic) => {
                    if (spell) {
                        spellCast.cast({ name: request.name, actionsText: spell.actions, resource, via: 'roll', chosenActions: range ? nActions : undefined, traits: spell.traits })
                    } else {
                        actions.spend(spellActions)
                    }
                    // Antes do "Conjurar" fechar: o Shield amplificado não tem o que rolar, mas gasta o ponto.
                    if (ampOn && ampDef) slots.spendFocus()
                    if (studious && studiousCascade) {
                        // A postura pega o tipo de dano da magia; magia estudiosa sem dano (Blur) deixa a de força.
                        const type = chosen.flatMap((c) => c.types).find((t) => (CASCADE_TYPES as readonly string[]).includes(t))
                        magus.setCascadeType(type ?? 'force')
                        magus.setCascade(true)
                    }
                    if (castOnly) {
                        // Sem dado a rolar, a mesa ainda vê a conjuração: contra quem, qual defesa e a CD.
                        void postRoll({ ...powerUseRoll(who, request.name,
                            targets.names.length ? `→ ${targets.names.join(', ')}`.slice(0, 120) : tr('conjurou', 'cast'),
                            [sub, defenseText && !basic ? `${defenseText}${request.dc ? tr(` · CD ${request.dc}`, ` · DC ${request.dc}`) : ''}` : null].filter(Boolean).join(' · ') || undefined), ...(versus?.against === 'save' ? { versus } : {}) })
                        onClose()
                        return
                    }
                    if (mode) energy.record(mode)
                    // Um raio por ação (Blazing Bolt): cada um com o próprio ataque e dano, mas numa
                    // rolagem só — um cartão com os raios e o total, não um popup por raio.
                    const rays = attackParts ? rayCount : 1
                    if (attackParts && rays > 1) {
                        send(fortune.apply(raysRoll(who, {
                            name: request.name,
                            sub: sub || undefined,
                            rays: Array.from({ length: rays }, () => ({ attackParts, mythicDelta: mythic ? attack!.mythicDelta : null })),
                            components: rolled,
                            firstRayExtra: userExtra,
                        })), mythic)
                        return
                    }
                    send(fortune.apply(spellRoll(who, {
                        name: request.name,
                        sub: sub || undefined,
                        attackParts,
                        mythicDelta: mythic && attackParts ? attack!.mythicDelta : null,
                        components: rollComponents,
                        // Com alvos, quem é ferido e com que salvaguarda o mestre decide por alvo.
                        basic: basic && !(healing && targets.targeting && oneBranch),
                    })), mythic && !!attackParts)
                }}
            />
        </>
    )
}
