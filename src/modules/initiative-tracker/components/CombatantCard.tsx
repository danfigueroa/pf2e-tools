import type { MonsterActions } from '../monsterAttack'
import { armorClass } from '../resolution'
import { useEffect, useRef, useState } from 'react'
import {
    Box, ButtonBase, LinearProgress,
    Card,
    CardContent,
    Checkbox,
    Chip,
    IconButton,
    Menu,
    MenuItem,
    Stack,
    TextField,
    Tooltip,
    Typography,
    useMediaQuery,
    useTheme,
} from '@mui/material'
import {
    Casino,
    ExpandMore,
    ArrowDownward as DownIcon,
    ArrowUpward as UpIcon,
    ContentCopy as DuplicateIcon,
    Delete as DeleteIcon,
    HourglassEmpty as DelayIcon,
    AccountCircle as TokenIcon,
    MoreVert as MoreIcon,
    OpenInNew as LinkIcon,
    PlayArrow as RejoinIcon,
    Shield as AcIcon,
    Visibility as PerceptionIcon,
} from '@mui/icons-material'
import { EncounterPortrait } from './EncounterArt'
import { chrome, green, RAGE_COLOR, gold, ink, parchment, rule, greenInk } from '../../../theme'
import { hpBarColor } from '../../character-viewer/components/useHpTracker'
import { signed } from '../../character-viewer/helpers'
import { translateTrait } from '../../transformation-statblock/i18n'
import { aonNameOf } from '../importCharacter'
import { CombatantActions } from './CombatantActions'
import { CombatantSheet } from './CombatantSheet'
import { CombatantConditions } from './CombatantConditions'
import { sizeLabel } from '../../character-viewer/sizeEffects'
import { CombatantAfflictions } from './CombatantAfflictions'
import { CombatantPersistent } from './CombatantPersistent'
import { CombatantVitals, type ShieldBefore } from './CombatantVitals'
import { NpcShieldDialog } from './NpcShieldDialog'
import { NPC_TOKEN_MAX_SIDE, imageErrorText, shrinkImage, uploadImage } from '../../../services/images'
import type { BlockResult } from '../../character-viewer/shield'
import type { CombatantView, NpcShield } from '../types'
import { pop, pulseAnimation, useArmed, useReducedMotion, type Pulse } from '../../../motion/motion'
import { tr } from '../../../i18n'

interface Props {
    monsterActions?: MonsterActions
    /** Só monstro com Percepção conhecida: rola e já grava. */
    onRollInitiative?: () => void
    view: CombatantView
    token?: string
    compact: boolean
    expanded: boolean
    onExpand: () => void
    selected: boolean
    onToggleSelect: () => void
    onSetInitiative: (value: number) => void
    onMove: (dir: -1 | 1) => void
    onDelay: () => void
    onRejoin: () => void
    onToggleDefeated: () => void
    onDuplicate: () => void
    onRemove: () => void
    onOpenConditions: () => void
    onOpenAfflictions: () => void
    onOpenPersistent: () => void
    onShieldBlocked: (view: CombatantView, result: BlockResult, before: ShieldBefore) => void
    /** Só monstro: grava (ou remove, com `undefined`) o escudo. */
    onSaveShield: (shield: NpcShield | undefined) => void
    /** Só monstro: a imagem do token no mapa, já enviada. */
    onTokenImage: (url: string) => void
    /** Envio da imagem falhou — o texto diz por quê. */
    onTokenError: (message: string) => void
    /**
     * O encontro está num mapa. Sem mapa, imagem de monstro não tem dono: ela
     * só existe para o mapa e é apagada junto com ele.
     */
    hasMap: boolean
}

export const CombatantCard = ({
    monsterActions, onRollInitiative, view, token, compact, expanded, onExpand,
    selected,
    onToggleSelect,
    onSetInitiative,
    onMove,
    onDelay,
    onRejoin,
    onToggleDefeated,
    onDuplicate,
    onRemove,
    onOpenConditions,
    onOpenAfflictions,
    onOpenPersistent,
    onShieldBlocked,
    onSaveShield,
    onTokenImage,
    onTokenError,
    hasMap,
}: Props) => {
    const { combatant, isActive } = view

    // Quem acabou de ganhar o turno brilha em dourado uma vez. Só na TROCA:
    // recarregar a página com o encontro em andamento não pulsa ninguém.
    const reduced = useReducedMotion()
    const armed = useArmed()
    const [shieldDialog, setShieldDialog] = useState(false)
    const shieldAc = view.shield?.acBonus ?? 0
    const wasActive = useRef(isActive)
    const [turnPulse, setTurnPulse] = useState<Pulse | null>(null)
    useEffect(() => {
        if (armed && isActive && !wasActive.current && !reduced) setTurnPulse((p) => ({ kind: 'turn', id: (p?.id ?? 0) + 1 }))
        wasActive.current = isActive
    }, [isActive, reduced, armed])
    const npc = combatant.kind === 'npc' ? combatant : null
    const theme = useTheme()
    // O bloco de controles muda de lugar conforme a largura. Renderizar nos dois
    // pontos com `display: none` deixaria dois botões de mesmo rótulo no DOM —
    // ruim para leitor de teclado e leitor de tela. Só um existe por vez.
    const isPhone = useMediaQuery(theme.breakpoints.down('sm'))
    const [menuAnchor, setMenuAnchor] = useState<null | HTMLElement>(null)
    // A gaveta da ficha é local ao cartão e some ao recarregar de propósito: é
    // uma consulta, não estado do encontro. O componente só monta enquanto
    // aberta, então a busca acontece na abertura e reabrir bate no cache.
    const [sheetOpen, setSheetOpen] = useState(false)
    const [initiative, setInitiative] = useState(String(combatant.initiative))

    // O campo é local para não despachar a cada tecla, mas a iniciativa também
    // muda por fora: voltar de Adiar reescreve o valor (regra RAW). Sem esta
    // sincronia o cartão continuaria mostrando o número antigo.
    useEffect(() => setInitiative(String(combatant.initiative)), [combatant.initiative])

    const closeMenu = () => setMenuAnchor(null)

    // Imagem do token: recortada no quadrado do meio e reduzida a 256 px antes
    // de subir — um token nunca aparece maior que isso no mapa.
    const tokenInput = useRef<HTMLInputElement>(null)
    const [tokenBusy, setTokenBusy] = useState(false)
    const uploadToken = async (file: File) => {
        setTokenBusy(true)
        try {
            // A imagem inteira (sem recortar no centro): o GM escolhe o enquadramento depois, no mapa.
            const { blob } = await shrinkImage(file, NPC_TOKEN_MAX_SIDE, false)
            onTokenImage(await uploadImage(blob, 'monsters', combatant.name))
        } catch (error) {
            onTokenError(imageErrorText(error))
        } finally {
            setTokenBusy(false)
            if (tokenInput.current) tokenInput.current.value = ''
        }
    }
    const commitInitiative = () => {
        const parsed = parseInt(initiative, 10)
        onSetInitiative(Number.isFinite(parsed) ? parsed : 0)
    }

    const folded = compact && !expanded
    const due = view.afflictions.some(a => a.roundsLeft === 0) || view.persistent.some(p => p.checkDue)
    const dimmed = combatant.defeated || combatant.delayed
    const aonName = npc ? aonNameOf(npc) : null
    // Criatura criada pelo GM aponta para o Escalar Monstro (`/escalar-monstro?criatura=`), não para a AON.
    const linkLabel = npc?.aonUrl?.startsWith('/')
        ? tr('Abrir no Escalar Monstro', 'Open in Scale Monster')
        : tr('Abrir no Archives of Nethys', 'Open on Archives of Nethys')

    // No celular acompanha o nome; no desktop fecha a faixa à direita.
    const controls = (
        <Stack direction="row" spacing={0} sx={{ flexShrink: 0 }}>
            <Tooltip title={tr("Subir na ordem", 'Move up in the order')}>
                <IconButton size="small" onClick={() => onMove(-1)} sx={{ p: 0.4 }} aria-label={tr("Subir na ordem", 'Move up in the order')}>
                    <UpIcon sx={{ fontSize: '1rem' }} />
                </IconButton>
            </Tooltip>
            <Tooltip title={tr("Descer na ordem", 'Move down in the order')}>
                <IconButton size="small" onClick={() => onMove(1)} sx={{ p: 0.4 }} aria-label={tr("Descer na ordem", 'Move down in the order')}>
                    <DownIcon sx={{ fontSize: '1rem' }} />
                </IconButton>
            </Tooltip>
            <IconButton
                size="small"
                onClick={(e) => setMenuAnchor(e.currentTarget)}
                sx={{ p: 0.4 }}
                aria-label={tr(`Mais ações para ${combatant.name}`, `More actions for ${combatant.name}`)}
            >
                <MoreIcon sx={{ fontSize: '1.1rem' }} />
            </IconButton>
        </Stack>
    )

    return (
        <Card
            component="article"
            id={'combatant-' + combatant.id}
            tabIndex={-1}
            aria-label={combatant.name}
            sx={{
                borderRadius: 4, position: 'relative', scrollMarginBlock: '135px',
                border: `1px solid ${rule}`, boxShadow: `0 3px 12px ${green.deepest}0D`,
                '&:focus': { outline: `2px solid ${gold.main}`, outlineOffset: 2 },
                '@media (prefers-reduced-motion: reduce)': { animation: 'none', transition: 'none' },
                opacity: dimmed ? 0.6 : 1,
                borderLeftWidth: isActive || selected ? 5 : 1,
                backgroundImage: `linear-gradient(112deg, ${isActive ? gold.main + '28' : selected ? greenInk.mid + '22' : 'transparent'}, transparent 60%)`,
                backgroundColor: parchment.paper,
                borderColor: selected ? greenInk.mid : isActive ? gold.main : rule,
                transition: 'background-color 300ms, border-color 300ms, opacity 300ms',
                animation: pulseAnimation(turnPulse),
            }}
        >
            <CardContent sx={{ p: folded ? 1 : { xs: 1.25, sm: 1.75 }, '&:last-child': { pb: folded ? 1 : 1.5 } }}>
                <Box sx={{
                    display: 'grid', alignItems: 'center', gap: { xs: 1, sm: 1.5 }, rowGap: 0,
                    gridTemplateColumns: { xs: 'minmax(0,1fr)', sm: 'minmax(0,1fr) 240px auto' },
                    gridTemplateAreas: { xs: '"who" "hp" "actions"', sm: '"who hp controls" "actions actions actions"', lg: '"who hp controls" "actions hp controls"' },
                }}>
                    {/* Identidade — no celular carrega os controles junto, para
                        eles não caírem no rodapé do cartão quando a faixa vira coluna. */}
                    <Box sx={{ display: 'grid', gridArea: 'who', minWidth: 0, alignItems: 'center', gap: { xs: .5, sm: 1 },
                        gridTemplateColumns: { xs: 'auto auto 1fr auto', sm: 'auto auto auto minmax(0,1fr)' } }}>
                        <Checkbox
                            checked={selected}
                            onChange={onToggleSelect}
                            size="small"
                            sx={{ p: 0.5, mt: -0.25 }}
                            inputProps={{ 'aria-label': tr(`Selecionar ${combatant.name}`, `Select ${combatant.name}`) }}
                        />

                        <Box sx={{ display: 'flex', alignItems: 'center' }}>
                        <TextField
                            title={tr('Editar iniciativa', 'Edit initiative')}
                            size="small"
                            value={initiative}
                            onChange={(e) => setInitiative(e.target.value.replace(/[^\d-]/g, ''))}
                            onBlur={commitInitiative}
                            onKeyDown={(e) => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur() }}
                            inputProps={{ inputMode: 'numeric', 'aria-label': tr(`Iniciativa de ${combatant.name}`, `${combatant.name}'s initiative`) }}
                            sx={{
                                width: 52,
                                '& .MuiOutlinedInput-root': { color: isActive ? green.deepest : greenInk.main, bgcolor: isActive ? gold.bright : greenInk.mid + '12',
                                    fontSize: 19, height: 42, borderRadius: 3 },
                                '& fieldset': { borderColor: isActive ? gold.main : rule },
                                '& .MuiInputBase-input': { py: 0.4, textAlign: 'center', fontWeight: 700 },
                            }}
                        />
                        {onRollInitiative && !folded && <IconButton size="small" onClick={onRollInitiative} sx={{ color: greenInk.main, p: 0.5 }}
                            title={tr('Rolar iniciativa (Percepção)', 'Roll initiative (Perception)')}
                            aria-label={tr(`Rolar iniciativa de ${combatant.name}`, `Roll initiative for ${combatant.name}`)}>
                            <Casino sx={{ fontSize: 20 }} />
                        </IconButton>}
                        </Box>

                        <Box sx={{ gridArea: { xs: '1 / 3', sm: 'auto' }, ml: .5 }}>
                            <EncounterPortrait combatant={combatant} token={token} size={isPhone || folded ? 40 : 54} />
                        </Box>
                        <Box sx={{ minWidth: 0, gridColumn: { xs: '1 / -1', sm: 'auto' } }}>
                            <Stack direction="row" alignItems="center" spacing={0.75} sx={{ flexWrap: 'wrap' }}>
                                <Typography
                                    sx={{
                                        fontWeight: 700,
                                        fontSize: folded ? 16 : 18, overflowWrap: 'anywhere',
                                        textDecoration: combatant.defeated ? 'line-through' : undefined,
                                    }}
                                >
                                    {combatant.name}
                                </Typography>
                                {isActive && <Chip size="small" label={tr('Turno atual', 'Acting now')}
                                    sx={{ bgcolor: green.main, color: chrome.text, fontSize: 12, fontWeight: 700, height: 23 }} />}
                                {folded && due && <Chip size="small" label={tr('Pendente', 'Pending')} sx={{ bgcolor: gold.bright, color: green.deepest }} />}
                                {npc?.aonUrl && (
                                    <Tooltip title={linkLabel}>
                                        <IconButton
                                            size="small"
                                            href={npc.aonUrl}
                                            target="_blank"
                                            rel="noopener"
                                            sx={{ p: 0.25 }}
                                            aria-label={linkLabel}
                                        >
                                            <LinkIcon sx={{ fontSize: '0.85rem' }} />
                                        </IconButton>
                                    </Tooltip>
                                )}
                                {combatant.delayed && (
                                    <Chip size="small" label={tr("Adiado", 'Delayed')} sx={{ height: 18, fontSize: '0.65rem' }} />
                                )}
                            </Stack>

                            <Stack
                                direction="row"
                                sx={{ display: folded ? "none" : "flex", flexWrap: 'wrap', alignItems: 'center', gap: .75, color: ink.secondary, mt: .65,
                                    '& > .MuiStack-root': { bgcolor: greenInk.mid + '14', px: .85, py: .25, borderRadius: 2, fontWeight: 700, color: greenInk.main },
                                    '& .MuiTypography-caption': { fontSize: 13 } }}
                            >
                                <Typography variant="caption">
                                    {combatant.kind === 'pc' ? combatant.klass ?? tr('Personagem', 'Character') : tr('Nível', 'Level')} {combatant.level}
                                </Typography>
                                {view.sizeEffect && (
                                    <Tooltip title={view.sizeEffect.summary}>
                                        <Typography variant="caption" sx={{ fontWeight: 700, color: greenInk.main }}>
                                            {sizeLabel(view.sizeEffect.size)} ({view.sizeEffect.spell})
                                        </Typography>
                                    </Tooltip>
                                )}
                                {view.raging && (
                                    <Tooltip title={tr("Fúria ligada na Ficha Virtual: resistência da Raging Resistance e dano extra nos Golpes corpo a corpo.", 'Rage on in the Virtual Sheet: Raging Resistance and extra damage on melee Strikes.')}>
                                        <Typography variant="caption" sx={{ fontWeight: 700, color: RAGE_COLOR }}>
                                            {tr('Em fúria', 'Raging')}</Typography>
                                    </Tooltip>
                                )}
                                <Tooltip title={shieldAc ? tr(`CA com escudo erguido (+${shieldAc})`, `AC with shield raised (+${shieldAc})`) : tr('CA', 'AC')}>
                                    <Stack direction="row" alignItems="center" spacing={0.25} sx={{ color: shieldAc ? gold.deep : undefined }}>
                                        <AcIcon sx={{ fontSize: '0.8rem' }} />
                                        {/* Estoura ao erguer/abaixar: é o número que o GM confere. */}
                                        <Typography
                                            key={shieldAc}
                                            variant="caption"
                                            sx={{
                                                fontWeight: shieldAc ? 700 : undefined,
                                                animation: armed && !reduced ? `${pop} 360ms ease-out` : 'none',
                                            }}
                                        >
                                            {armorClass(view)}
                                        </Typography>
                                    </Stack>
                                </Tooltip>
                                {combatant.perception !== undefined && (
                                    <Stack direction="row" alignItems="center" spacing={0.25}>
                                        <PerceptionIcon sx={{ fontSize: '0.8rem' }} />
                                        <Typography variant="caption">{signed(combatant.perception)}</Typography>
                                    </Stack>
                                )}
                            </Stack>
                        </Box>

                        {isPhone && <Box sx={{ gridArea: '1 / 4' }}>{controls}</Box>}
                    </Box>

                    {/* PV: coluna própria a partir do tablet, para a faixa usar a
                        largura em vez de empilhar tudo e alongar a rolagem. */}
                    <Box sx={{ gridArea: 'hp', minWidth: 0, mt: { xs: .75, sm: 0 } }}>
                        {compact && <ButtonBase onClick={onExpand} aria-expanded={expanded}
                            aria-label={expanded ? tr(`Recolher ${combatant.name}`, `Collapse ${combatant.name}`) : tr(`Expandir ${combatant.name}`, `Expand ${combatant.name}`)}
                            sx={{ display: 'flex', width: 1, minHeight: 40, gap: 1, px: 1, borderRadius: 3, bgcolor: greenInk.main + '0C', fontWeight: 700 }}>
                            {folded ? <>
                                <LinearProgress variant="determinate" value={Math.min(100, 100 * view.current / Math.max(1,view.maxHp))} sx={{ height: 8, flex: 1, borderRadius: 3,
                                    '& .MuiLinearProgress-bar': { bgcolor: hpBarColor(view.current, view.maxHp, theme.palette), transition: reduced ? 'none' : undefined } }} />
                                {view.current}/{view.maxHp} {tr('PV', 'HP')}{view.temp > 0 && ` +${view.temp}`}
                            </> : tr('Recolher', 'Collapse')}
                            <ExpandMore sx={{ transform: expanded ? 'rotate(180deg)' : 'none' }} />
                        </ButtonBase>}
                        <Box sx={{ display: folded ? 'none' : 'block' }}>
                        <CombatantVitals
                            view={view}
                            onBlocked={onShieldBlocked}
                            onEditShield={npc ? () => setShieldDialog(true) : undefined}
                        />
                        </Box>
                    </Box>
                    {!isPhone && <Box sx={{ gridArea: 'controls' }}>{controls}</Box>}
                    <Box sx={{ gridArea: 'actions', display: folded ? 'none' : 'block' }}>
                <CombatantActions
                    view={view}
                    onOpenConditions={onOpenConditions}
                    onOpenAfflictions={onOpenAfflictions}
                    onOpenPersistent={onOpenPersistent}
                    sheetName={aonName}
                    sheetOpen={sheetOpen}
                    onToggleSheet={() => setSheetOpen((open) => !open)}
                    onDefineShield={npc && !npc.shield ? () => setShieldDialog(true) : undefined}
                />

                    </Box>
                </Box>

                {/* As condições ativas descem para baixo dos botões: a fileira é
                    o que se OPERA, os chips são o que se LÊ. */}
                <CombatantConditions view={view} />

                <Box sx={{ display: folded ? 'none' : 'block' }}>
                <CombatantAfflictions
                    afflictions={view.afflictions}
                    onSave={view.saveAffliction}
                    onAdvance={view.advanceAffliction}
                    onRemove={view.removeAffliction}
                />

                <CombatantPersistent persistent={view.persistent} onChange={view.setPersistent} />

                {npc && aonName && sheetOpen && (
                    <CombatantSheet actions={monsterActions} npc={npc} aonName={aonName} modified={view.mods.active.length > 0} mods={view.mods} />
                )}

                {(combatant.defenseNotes?.length || npc?.traits?.length) ? (
                    <Stack direction="row" sx={{ flexWrap: 'wrap', gap: 0.5, mt: 1 }}>
                        {npc?.traits?.slice(0, 4).map((t: string) => (
                            <Chip key={t} size="small" label={translateTrait(t)} sx={{ height: 18, fontSize: '0.65rem' }} />
                        ))}
                        {combatant.defenseNotes?.map((note) => (
                            <Tooltip key={note} title={tr("Defesa com ressalva — ajuste o dano à mão", 'Defense with a caveat — adjust the damage by hand')}>
                                <Chip
                                    size="small"
                                    label={note}
                                    sx={{ height: 18, fontSize: '0.65rem', border: `1px dashed ${gold.main}` }}
                                    variant="outlined"
                                />
                            </Tooltip>
                        ))}
                    </Stack>
                ) : null}
                </Box>
            </CardContent>

            <Menu anchorEl={menuAnchor} open={!!menuAnchor} onClose={closeMenu}>
                {combatant.delayed ? (
                    <MenuItem onClick={() => { onRejoin(); closeMenu() }}>
                        <RejoinIcon fontSize="small" sx={{ mr: 1 }} /> {tr('Entrar agora', 'Act now')}</MenuItem>
                ) : (
                    <MenuItem onClick={() => { onDelay(); closeMenu() }}>
                        <DelayIcon fontSize="small" sx={{ mr: 1 }} /> {tr('Adiar', 'Delay')}</MenuItem>
                )}
                <MenuItem onClick={() => { onToggleDefeated(); closeMenu() }}>
                    {combatant.defeated ? tr('Reativar no combate', 'Reactivate in combat') : tr('Marcar como derrotado', 'Mark as defeated')}
                </MenuItem>
                {combatant.kind === 'npc' && (
                    <MenuItem onClick={() => { onDuplicate(); closeMenu() }}>
                        <DuplicateIcon fontSize="small" sx={{ mr: 1 }} /> {tr('Duplicar', 'Duplicate')}</MenuItem>
                )}
                {combatant.kind === 'npc' && (
                    <MenuItem
                        disabled={tokenBusy || !hasMap}
                        onClick={() => { tokenInput.current?.click(); closeMenu() }}
                    >
                        <TokenIcon fontSize="small" sx={{ mr: 1 }} />
                        {!hasMap
                            ? tr('Imagem do token (escolha um mapa)', 'Token image (choose a map)')
                            : npc?.tokenImage ? tr('Trocar imagem do token', 'Change token image') : tr('Imagem do token', 'Token image')}
                    </MenuItem>
                )}
                <MenuItem onClick={() => { onRemove(); closeMenu() }}>
                    <DeleteIcon fontSize="small" sx={{ mr: 1 }} /> {tr('Remover', 'Remove')}</MenuItem>
            </Menu>
            {npc && (
                <input
                    ref={tokenInput}
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    hidden
                    onChange={(e) => { const f = e.target.files?.[0]; if (f) void uploadToken(f) }}
                />
            )}
            {npc && (
                <NpcShieldDialog
                    open={shieldDialog}
                    shield={npc.shield}
                    onClose={() => setShieldDialog(false)}
                    onSave={(next) => { onSaveShield(next); setShieldDialog(false) }}
                />
            )}
        </Card>
    )
}
