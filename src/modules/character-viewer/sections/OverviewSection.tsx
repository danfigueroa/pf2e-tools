import { memo, useMemo, useState } from 'react'
import { Alert, Box, ButtonBase, Button, Card, CardContent, CircularProgress, Collapse, DialogActions, DialogContent, DialogContentText, DialogTitle, Typography, Stack, Chip, useTheme } from '@mui/material'
import { AutoAwesome as RegenerateIcon, EditNote as NotesIcon, Edit as EditIcon, ExpandMore as ExpandIcon, MenuBook as GuideIcon } from '@mui/icons-material'
import type { BuildInfo } from '../../../pathbuilder/types'
import { abilityMod, signed, ABILITY_LABELS, isMythicCharacter, MYTHIC_COLOR, type AbilityKey } from '../helpers'
import { perceptionCheck, saveCheck, SAVES } from '../checks'
import { getCombatGuide } from '../combatGuides'
import { GuideMarkdown } from '../components/GuideMarkdown'
import { ShieldCard } from '../components/ShieldCard'
import { useCharacterShield } from '../components/useShield'
import { RAGE_COLOR, gold, chrome, green, greenInk, ink, parchment, displayFont, DRAW_COLORS } from '../../../theme'
import { FitnessCenter, Air, Favorite, MenuBook, Visibility, TheaterComedy, Translate } from '@mui/icons-material'
import { emblemMotion } from '../components/sheetStyles'
import { SheetEmblem } from '../components/SheetEmblem'
import { RESIST_LABEL } from '../rage'
import { pop, useArmed } from '../../../motion/motion'
import { ConditionDelta } from '../components/ConditionDelta'
import { MythicNote } from '../components/MythicNote'
import type { ConditionModifiers } from '../conditions'
import type { GuideSlot } from '../components/usePublication'
import type { RollRequest } from '../components/RollDialog'
import { RollTrigger } from '../components/RollTrigger'
import { locale, tr } from '../../../i18n'
import { GuideEditDialog } from '../components/GuideEditDialog'
import { EmbedDialog } from '../components/EmbedDialog'
import { useGuideNotes } from '../components/useGuideNotes'
import { MAX_GUIDE_NOTES } from '../guideNotes'
import { guideKeyFor } from '../charId'
import { useSheetReadOnly } from '../sheetAccess'

interface Props {
    build: BuildInfo
    mods: ConditionModifiers
    guide: GuideSlot
    onRoll: (req: RollRequest) => void
    /** Celular ou painel estreito: o guia vira uma aba que abre e fecha. */
    compact?: boolean
}

const OverviewSectionView = ({ build, mods, guide: slot, onRoll, compact = false }: Props) => {
    const theme = useTheme()
    // No celular o guia é longo e empurra as outras abas para longe: começa fechado.
    const [guideOpen, setGuideOpen] = useState(false)
    const showGuide = !compact || guideOpen
    // Raging Resistance: só enquanto a Fúria está ligada (`rage.ts`).
    const rageResist = useMemo(() => {
        const entries = Object.entries(mods.rage?.resist ?? {})
        return entries.length > 0 ? entries.map(([t, v]) => `${RESIST_LABEL[t] ?? t} ${v}`).join(', ') : null
    }, [mods.rage])

    const baseAc = build.acTotal?.acTotal ?? 10
    // O escudo erguido soma na CA; o Pathbuilder exporta a CA sem ele.
    const shield = useCharacterShield(build)
    const shieldAc = shield.view?.acBonus ?? 0
    const armed = useArmed()
    const perception = perceptionCheck(build, mods)
    const baseSpeed = build.attributes.speed + (build.attributes.speedBonus || 0)
    const speed = Math.max(0, baseSpeed + mods.total.speed)

    const saves = SAVES.map((s) => saveCheck(build, s.key, mods))

    // Ficha publicada com guia gerado: vale o gerado, que descreve ESTA versão.
    // Sem ele, o curado à mão (ou a heurística) continua aparecendo — com aviso
    // se a ficha é da mesa, porque aí ele pode estar descrevendo a anterior.
    const fallback = useMemo(() => getCombatGuide(build), [build])
    const guide = slot.guide
        ? { markdown: slot.guide.markdown, curated: true, ai: true }
        : { ...fallback, ai: false }
    const mythic = isMythicCharacter(build)
    // Editar o guia (o texto inteiro, na ficha publicada) e os trechos do jogador (no estado da mesa, nunca regerados).
    const readOnly = useSheetReadOnly()
    const notes = useGuideNotes(guideKeyFor(build))
    const [editing, setEditing] = useState<'guide' | 'notes' | null>(null)
    const [confirmRegen, setConfirmRegen] = useState(false)
    const edited = !!slot.guide?.editedAt
    const regenerate = () => { if (edited) setConfirmRegen(true); else slot.onGenerate() }

    return (
        <Stack spacing={2}>
            {/* Escudo vestido: PV de item, Dureza, erguer/bloquear/consertar. */}
            <ShieldCard build={build} shield={shield} mods={mods} />

            <Box sx={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr)', gap: 1.5,
                '@container (min-width: 810px)': { gridTemplateColumns: 'repeat(2, minmax(0, 1fr))' },
            }}>
                <Card sx={{ bgcolor: green.deepest, color: chrome.text, borderRadius: 3,
                    '& .MuiTypography-root:is(span)': { color: chrome.text },
                    backgroundImage: `radial-gradient(ellipse at 50% 0, ${green.mid}, ${green.deepest} 85%)`,
                    display: 'flex', flexDirection: 'column', justifyContent: 'center', p: { xs: 1, sm: 2 } }}>
                    <Box sx={emblemGrid}>
                        <Box sx={emblemMotion}>
                            <SheetEmblem mark="armor" />
                            <Typography sx={statLabel}>{tr('CA', 'AC')}</Typography>
                            <Typography key={shieldAc} sx={{ ...statValue, color: gold.bright,
                                '@media (prefers-reduced-motion: no-preference)': { animation: armed ? `${pop} 360ms ease-out` : 'none' } }}>
                                {baseAc + mods.total.ac + shieldAc}
                            </Typography>
                            <ConditionDelta delta={mods.total.ac} base={baseAc} />
                            {shieldAc > 0 && <Typography variant="caption" sx={{ color: chrome.text }}>+{shieldAc} {tr('escudo erguido', 'shield raised')}</Typography>}
                        </Box>
                        <RollTrigger label={tr('Percepção', 'Perception')}
                            onClick={() => onRoll({ kind: 'check', check: perception, note: tr('Percepção também é a iniciativa padrão.', 'Perception is also the default initiative.') })}
                            sx={{ ...emblemMotion, textAlign: 'center', '&:focus-visible': { outline: `2px solid ${gold.bright}` } }}>
                            <SheetEmblem mark="perception" />
                            <Typography sx={statLabel}>{tr('Percepção', 'Perception')}</Typography>
                            <Typography sx={{ ...statValue, color: gold.bright }}>{signed(perception.total)}</Typography>
                            <ConditionDelta delta={perception.conditionDelta} base={perception.base} />
                        </RollTrigger>
                        <Box sx={emblemMotion}>
                            <SheetEmblem mark="speed" />
                            <Typography sx={statLabel}>{tr('Deslocamento', 'Speed')}</Typography>
                            <Typography sx={{ ...statValue, color: gold.bright }}>
                                {speed} <Box component="span" sx={{ fontSize: '.9rem' }}>{tr('pés', 'feet')}</Box>
                            </Typography>
                            <ConditionDelta delta={mods.total.speed} />
                        </Box>
                    </Box>
                </Card>

                <Card sx={{ borderRadius: 3, p: { xs: 1.25, sm: 2 }, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
                    <SectionTitle>{tr('Salvaguardas', 'Saving Throws')}</SectionTitle>
                    <Box sx={emblemGrid}>
                        {saves.map((s, i) => (
                            <RollTrigger key={s.label} label={s.label} onClick={() => onRoll({ kind: 'check', check: s })}
                                sx={{ ...emblemMotion, textAlign: 'center', borderRadius: 2, '&:hover': { bgcolor: parchment.page } }}>
                                <SheetEmblem mark={SAVES[i].key} color={saveColors[i]} />
                                <Typography sx={statLabel}>{s.label}</Typography>
                                <Typography sx={{ ...statValue, color: greenInk.main }}>{signed(s.total)}</Typography>
                                <ConditionDelta delta={s.conditionDelta} base={s.base} />
                                {mythic && <Typography sx={{ fontWeight: 700, fontSize: '.8rem', color: MYTHIC_COLOR }}>
                                    ✦ {signed(s.total + s.mythicDelta)}
                                </Typography>}
                            </RollTrigger>
                        ))}
                    </Box>
                    {mythic && <MythicNote sx={{ mt: 1, textAlign: 'center' }} />}
                </Card>
            </Box>

            <Card sx={{ p: { xs: 1.5, sm: 2.5 }, borderRadius: 3 }}>
                <SectionTitle>{tr('Atributos', 'Attributes')}</SectionTitle>
                <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(3,minmax(0,1fr))', gap: 1.25,
                    '@container (min-width: 700px)': { gridTemplateColumns: 'repeat(6,minmax(0,1fr))' } }}>
                    {(Object.keys(ABILITY_LABELS) as AbilityKey[]).map(k => {
                        const score = build.abilities[k]
                        const isKey = build.keyability === k
                        const Icon = abilityIcons[k]
                        return (
                            <Box key={k} sx={{ textAlign: 'center', position: 'relative', py: 1.5, borderRadius: 2,
                                bgcolor: isKey ? green.main : parchment.page, color: isKey ? chrome.text : ink.primary,
                                '@media (prefers-reduced-motion: no-preference)': {
                                    '& svg': { transition: 'transform 300ms' }, '&:hover svg': { transform: 'scale(1.18) rotate(-8deg)' },
                                } }}>
                                {isKey && <Box component="span" role="img" aria-label={tr('Atributo-chave', 'Key attribute')}
                                    title={tr('Atributo-chave', 'Key attribute')} sx={{ position: 'absolute', right: 7, top: 4, color: gold.bright }}>✦</Box>}
                                <Icon sx={{ display: 'block', mx: 'auto', color: isKey ? gold.bright : gold.deep, fontSize: 26 }} />
                                <Typography sx={{ fontSize: '.8125rem', letterSpacing: '.1em', fontWeight: 700, mt: .5 }}>{ABILITY_LABELS[k]}</Typography>
                                <Typography sx={statValue}>{signed(abilityMod(score))}</Typography>
                                <Typography sx={{ fontSize: '.8125rem', color: isKey ? chrome.textSoft : ink.secondary }}>{score}</Typography>
                            </Box>
                        )
                    })}
                </Box>
            </Card>

            {/* Idiomas + Resistências */}
            {(build.languages?.length || build.resistances?.length || rageResist) && (
                <Card>
                    <CardContent>
                        {build.languages?.length > 0 && (
                            <Box sx={{ mb: build.resistances?.length || rageResist ? 2 : 0 }}>
                                <SectionTitle>{tr('Idiomas', 'Languages')}</SectionTitle>
                                <Box sx={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: .75 }}>
                                    <Translate sx={{ color: gold.deep, mr: .5 }} />
                                    {build.languages.map((language,i) => <Chip key={i} label={language} sx={{ bgcolor: parchment.page, fontWeight: 600 }} />)}
                                </Box>
                            </Box>
                        )}
                        {((build.resistances && build.resistances.length > 0) || rageResist) && (
                            <Box>
                                <SectionTitle>{tr('Resistências', 'Resistances')}</SectionTitle>
                                {build.resistances && build.resistances.length > 0 && (
                                    <Typography>{build.resistances.join(', ')}</Typography>
                                )}
                                {rageResist && (
                                    <Typography sx={{ color: RAGE_COLOR, fontWeight: 600 }}>
                                        {tr('Em fúria: ', 'Raging: ')}{rageResist}
                                    </Typography>
                                )}
                            </Box>
                        )}
                    </CardContent>
                </Card>
            )}

            {/* Guia de uso — como jogar em combate (último elemento) */}
            <Card sx={{ borderColor: theme.palette.primary.main + '55' }}>
                <CardContent>
                    <Box
                        component={compact ? ButtonBase : 'div'}
                        {...(compact ? {
                            onClick: () => setGuideOpen((o) => !o),
                            'aria-expanded': guideOpen,
                            'aria-controls': 'guide-body',
                        } : {})}
                        sx={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 1,
                            mb: showGuide ? 1.5 : 0,
                            flexWrap: 'wrap',
                            ...(compact ? { width: '100%', textAlign: 'left', justifyContent: 'flex-start', borderRadius: 1 } : {}),
                        }}
                    >
                        <GuideIcon sx={{ color: 'primary.light' }} />
                        <Typography variant="h6" sx={{ fontWeight: 700 }}>
                            {tr('Guia de Uso — Como Jogar', 'Play Guide — How to Play')}</Typography>
                        {guide.ai && (
                            <Chip label={edited ? tr('gerado por IA · editado', 'AI-generated · edited') : tr('gerado por IA', 'AI-generated')} size="small" variant="outlined" sx={{ ml: 'auto' }} />
                        )}
                        {!guide.curated && (
                            <Chip label={tr("automático", 'automatic')} size="small" variant="outlined" sx={{ ml: 'auto' }} />
                        )}
                        {compact && !guideOpen && slot.status === 'generating' && (
                            <Chip label={tr("gerando…", 'generating…')} size="small" color="info" variant="outlined" />
                        )}
                        {compact && !guideOpen && slot.status === 'failed' && (
                            <Chip label={tr("não gerou", 'not generated')} size="small" color="warning" variant="outlined" />
                        )}
                        {compact && (
                            <ExpandIcon
                                sx={{
                                    ml: guide.ai || !guide.curated ? 0 : 'auto',
                                    transition: 'transform 150ms',
                                    transform: guideOpen ? 'rotate(180deg)' : 'none',
                                }}
                            />
                        )}
                    </Box>

                    <Collapse in={showGuide} timeout={compact ? 200 : 0} unmountOnExit id="guide-body">
                    {slot.status === 'generating' && (
                        <Alert severity="info" icon={<CircularProgress size={18} />} sx={{ mb: 2 }}>
                            {tr('Gerando o guia para a ficha publicada… leva até meio minuto.', 'Generating the guide for the published sheet… takes up to half a minute.')}{!guide.ai && tr(' Enquanto isso, segue o guia anterior.', ' Meanwhile, the previous guide stays.')}
                        </Alert>
                    )}
                    {slot.status === 'failed' && (
                        <Alert
                            severity="warning"
                            sx={{ mb: 2 }}
                            action={<Button color="inherit" size="small" onClick={slot.onGenerate}>{tr('Tentar de novo', 'Try again')}</Button>}
                        >
                            {tr('Não deu para gerar o guia: ', 'Couldn\'t generate the guide: ')}{slot.error}
                        </Alert>
                    )}
                    {slot.published && !slot.guide && slot.status === 'idle' && (
                        <Alert
                            severity="info"
                            sx={{ mb: 2 }}
                            action={<Button color="inherit" size="small" onClick={slot.onGenerate}>{tr('Gerar guia', 'Generate guide')}</Button>}
                        >
                            {tr('Esta ficha foi publicada sem guia novo — o de baixo pode descrever a versão anterior.', 'This sheet was published without a new guide — the one below may describe the previous version.')}</Alert>
                    )}

                    <GuideMarkdown markdown={guide.markdown} />

                    {notes.text && (
                        <Box sx={{ mt: 2, pt: 1.5, borderTop: '1px solid', borderColor: 'divider' }}>
                            <Typography variant="overline" sx={{ display: 'block', fontWeight: 700, color: 'primary.light', lineHeight: 1.6 }}>
                                {tr('Do jogador', 'From the player')}</Typography>
                            <GuideMarkdown markdown={notes.text} />
                        </Box>
                    )}

                    {guide.ai && slot.guide && (
                        <Box sx={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 1, mt: 2 }}>
                            <Typography variant="caption" color="text.secondary" sx={{ flex: '1 1 auto' }}>
                                {slot.guide.editedAt
                                    ? tr(`Gerado por IA e editado à mão em ${new Date(slot.guide.editedAt).toLocaleDateString(locale)}. A próxima geração parte deste texto.`, `AI-generated and edited by hand on ${new Date(slot.guide.editedAt).toLocaleDateString(locale)}. The next generation starts from this text.`)
                                    : <>{tr('Gerado por IA a partir da ficha em ', 'Generated by AI from the sheet on ')}{new Date(slot.guide.generatedAt).toLocaleDateString(locale)}{tr('. Confira na ficha antes de confiar num número.', '. Check the sheet before trusting a number.')}</>}
                            </Typography>
                            <Button
                                size="small"
                                startIcon={<RegenerateIcon />}
                                onClick={regenerate}
                                disabled={slot.status === 'generating'}
                            >
                                {tr('Gerar de novo', 'Generate again')}</Button>
                        </Box>
                    )}
                    {!readOnly && (
                        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mt: guide.ai && slot.guide ? 1 : 2 }}>
                            {slot.onEdit && (
                                <Button size="small" variant="outlined" startIcon={<EditIcon />} onClick={() => setEditing('guide')} disabled={slot.status === 'generating'}>
                                    {tr('Editar guia', 'Edit guide')}</Button>
                            )}
                            <Button size="small" variant="outlined" startIcon={<NotesIcon />} onClick={() => setEditing('notes')}>
                                {notes.text ? tr('Editar meus trechos', 'Edit my notes') : tr('Acrescentar meus trechos', 'Add my own notes')}</Button>
                        </Box>
                    )}
                    </Collapse>
                    {slot.onEdit && (
                        <GuideEditDialog
                            open={editing === 'guide'}
                            onClose={() => setEditing(null)}
                            title={tr('Editar o guia', 'Edit the guide')}
                            initial={guide.markdown}
                            hint={tr('Vale para quem abrir esta ficha. A IA não apaga a sua edição sozinha: ela só reescreve se você pedir "Gerar de novo" ou publicar uma versão nova — e parte deste texto.', 'It applies to anyone who opens this sheet. The AI doesn\'t erase your edit by itself: it only rewrites when you ask "Generate again" or publish a new version — and it starts from this text.')}
                            maxLength={7500}
                            onSave={async (text) => { await slot.onEdit!(text) }}
                        />
                    )}
                    <GuideEditDialog
                        open={editing === 'notes'}
                        onClose={() => setEditing(null)}
                        title={tr('Meus trechos do guia', 'My guide notes')}
                        initial={notes.text}
                        hint={tr('Seu texto aparece no fim do guia, em "Do jogador". A IA nunca o reescreve, e ele continua aqui a cada publicação. Vazio = apagar.', 'Your text shows at the end of the guide, under "From the player". The AI never rewrites it, and it stays here through every publication. Empty = delete.')}
                        maxLength={MAX_GUIDE_NOTES}
                        allowEmpty
                        onSave={(text) => notes.setText(text)}
                    />
                    <EmbedDialog open={confirmRegen} onClose={() => setConfirmRegen(false)}>
                        <DialogTitle>{tr('Gerar o guia de novo?', 'Generate the guide again?')}</DialogTitle>
                        <DialogContent>
                            <DialogContentText>
                                {tr('Este guia foi editado à mão. A IA vai reescrevê-lo partindo do seu texto, e a edição deixa de valer como está. Os seus trechos ("Do jogador") não mudam.', 'This guide was edited by hand. The AI will rewrite it starting from your text, and the edit no longer stands as is. Your notes ("From the player") don\'t change.')}</DialogContentText>
                        </DialogContent>
                        <DialogActions>
                            <Button color="inherit" onClick={() => setConfirmRegen(false)}>{tr('Cancelar', 'Cancel')}</Button>
                            <Button variant="contained" onClick={() => { setConfirmRegen(false); slot.onGenerate() }}>{tr('Gerar de novo', 'Generate again')}</Button>
                        </DialogActions>
                    </EmbedDialog>
                </CardContent>
            </Card>
        </Stack>
    )
}

const abilityIcons = { str: FitnessCenter, dex: Air, con: Favorite, int: MenuBook, wis: Visibility, cha: TheaterComedy }
const saveColors = ['blood', 'poison', 'arcane'].map(id => DRAW_COLORS.find(c => c.id === id)!.hex)
const emblemGrid = {
    display: 'grid', gridTemplateColumns: 'repeat(3,minmax(0,1fr))', textAlign: 'center', alignItems: 'start',
    '& > *': { minWidth: 0, py: .75 },
    '& > button': { paddingBlock: '6px' },
    '& > * > span.MuiTypography-root': { whiteSpace: 'normal' },
}
const statLabel = { fontWeight: 600, fontSize: '.9375rem', mt: 1,
    '@container (max-width: 380px)': { fontSize: '.75rem', letterSpacing: '-.02em' } }
const statValue = { fontWeight: 700, fontSize: '1.55rem', fontFamily: displayFont, lineHeight: 1.3 }

const SectionTitle = ({ children }: { children: React.ReactNode }) => (
    <Typography component="h3" sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 1.25,
        fontFamily: displayFont, fontWeight: 700, color: greenInk.main, letterSpacing: '.04em',
        '&:before': { content: '""', width: 7, height: 7, bgcolor: gold.main, transform: 'rotate(45deg)' },
        '&:after': { content: '""', height: '1px', flex: 1, background: `linear-gradient(90deg, ${gold.main}88, transparent)` },
    }}>{children}</Typography>
)

export const OverviewSection = memo(OverviewSectionView)
