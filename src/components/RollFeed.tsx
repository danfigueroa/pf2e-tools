import { Fragment, memo, useCallback, useEffect, useRef, useState } from 'react'
import { Box, Button, Chip, Divider, Drawer, IconButton, Stack, Typography } from '@mui/material'
import { useNavigate } from 'react-router-dom'
import { Close as CloseIcon } from '@mui/icons-material'
import { keyframes } from '@emotion/react'
import { DiceTray } from '../motion/DiceTray'
import { chrome, gold, displayFont, MYTHIC_COLOR, MYTHIC_ON_DARK, onFrame } from '../theme'
import { isOwnRoll, useIsPending, useTableRolls } from '../services/rolls'
import { isSupabaseConfigured } from '../services/supabase'
import { resultsFor, useCombatResults, type ResultDegree } from '../services/combatResults'
import { basicSaveLine, critNoteParts, partFormula, rayCritTotal, rayTotal, rollSummaryText, type RolledPart, type RollRay, type TableRoll } from '../dice/tableRoll'
import { adjustedSave, defenseName, favors, followUps, followUpText, isMiss, type FollowUp, verdictDamage, verdictText, OFF_GUARD_NOTE, type Verdict, type VerdictDegree } from '../dice/verdict'
import { locale, tr } from '../i18n'

// Rolagens da mesa (as últimas, na sidebar), para todo mundo, em qualquer página — montado UMA vez no
// `MainLayout`. Por ficar no layout, trocar de rota não refaz o "já visto".
//
// Mesma regra do `PingLayer` do mapa: cada rolagem aparece UMA vez por aparelho,
// decidida pelo id. As que já estavam na mesa quando o app abriu contam como
// vistas, menos as que saíram DESTE aparelho (a otimista pode chegar antes da
// primeira leitura do feed).

/**
 * Quanto a rolagem fica na tela. Com 8 s sumia antes de a mesa terminar de ler a
 * conta; quem já leu fecha pelo ×.
 */
const SHOW_MS = 30_000
const MAX_SHOWN = 2

const signed = (n: number) => (n >= 0 ? `+${n}` : `−${Math.abs(n)}`)

/** "Ficha +23 · Amedrontado 1 −1 · 2º ataque −5". */
const partsLine = (parts: { label: string; value: number }[]) =>
    parts.map((p) => `${p.label} ${signed(p.value)}`).join(' · ')

function damageDice(parts: RolledPart[]) {
    const immediate = parts.filter((p) => !p.persistent)
    return {
        dice: immediate.flatMap((p) => p.dice),
        flat: immediate.reduce((s, p) => s + p.flat, 0),
    }
}

const Caption = ({ children, color }: { children: React.ReactNode; color?: string }) => (
    <Typography
        variant="caption"
        sx={{ display: 'block', textAlign: 'center', lineHeight: 1.35, color: color ?? `${onFrame.page}CC`, overflowWrap: 'anywhere' }}
    >
        {children}
    </Typography>
)

/** Flurry of Blows são golpes; o resto (Blazing Bolt…) são raios. */
type RaysKind = 'strike' | 'ray'
const raysKind = (roll: TableRoll): RaysKind => (roll.title.startsWith('Flurry') ? 'strike' : 'ray')
const RAYS_TEXT: Record<RaysKind, { one: string; many: string; hit: string }> = {
    strike: { one: tr('Golpe', 'Strike'), many: tr('golpes', 'Strikes'), hit: tr('os golpes que acertarem', 'the Strikes that hit') },
    ray: { one: tr('Raio', 'Ray'), many: tr('raios', 'rays'), hit: tr('os raios que acertarem', 'the rays that hit') },
}
const raysLabel = (roll: TableRoll) => RAYS_TEXT[raysKind(roll)].one

/** O d20 que ficou de fora (só para a mesa conferir; não entra em estatística nenhuma). Maior que o que valeu = infortúnio. */
const discardedText = (check: NonNullable<TableRoll['check']>) => check.discarded! > check.d20
    ? tr(`Infortúnio: rolou 2d20 e ficou com o menor (o outro foi ${check.discarded})`, `Misfortune: rolled 2d20 and kept the lower (the other was ${check.discarded})`)
    : tr(`Fortuna: rolou 2d20 e ficou com o maior (o outro foi ${check.discarded})`, `Fortune: rolled 2d20 and kept the higher (the other was ${check.discarded})`)

const reveal = keyframes`
    from { opacity: 0; transform: translateY(-8px) scale(.97); }
    to { opacity: 1; transform: none; }
`
const entrance = { '@media (prefers-reduced-motion: no-preference)': { animation: `${reveal} 240ms ease-out` } }

/** Runa, especialização ou veneno da arma, logo abaixo do acerto: a salvaguarda do alvo e o que ele sofreu. */
const FollowUpLine = ({ who, after, poison }: { who: string; after: FollowUp; poison: boolean }) => {
    const tone = after.state === 'applied' ? gold.bright : !after.degree ? onFrame.page : isMiss(after.degree) ? gold.bright : chrome.linkMissing
    return (
        <Box sx={{ ...entrance, mt: .75, bgcolor: chrome.hero, border: '1px solid ' + tone + '66', borderRadius: 2, px: 1.25, py: 1, display: 'flex', gap: 1, alignItems: 'center' }}>
            <Box sx={{ flex: 1, minWidth: 0, textAlign: 'left' }}>
                <Typography sx={{ color: tone, fontFamily: displayFont, fontWeight: 700, lineHeight: 1.25 }}>
                    {after.name}{after.degree ? ` · ${SAVE_DEGREE[after.degree]}` : ''}
                </Typography>
                <Typography variant="body2" sx={{ fontWeight: 600 }}>{followUpText(who, after)}</Typography>
                {after.save && <Typography variant="body2">
                    {after.save.d20 + after.save.mod} (d20 {after.save.d20} {signed(after.save.mod)}){after.dc ? tr(` contra CD ${after.dc}`, ` vs DC ${after.dc}`) : ''}
                </Typography>}
                {adjustedSave(after, after) && <Typography variant="caption" sx={{ display: 'block' }}>{ADJUSTED}</Typography>}
                {!!after.effects?.length && <Typography variant="body2" sx={{ color: gold.bright, fontWeight: 700 }}>{after.effects.join(' · ')}</Typography>}
            </Box>
            {!!after.damage && <Box sx={{ textAlign: 'center', pl: 1, borderLeft: '1px solid ' + chrome.lineStrong }}>
                <Typography sx={{ fontSize: '1.6rem', fontWeight: 800, lineHeight: 1, color: chrome.linkMissing }}>{after.damage}</Typography>
                <Typography variant="caption" sx={{ display: 'block', maxWidth: 66, lineHeight: 1.1 }}>{poison ? tr('Dano do veneno', 'Poison damage') : tr('Dano extra', 'Extra damage')}</Typography>
            </Box>}
        </Box>
    )
}

/** A manchete do cartão: "Ataque 30 acertou False Hydra", "Ataque 12 errou…", "Ogro falhou no teste de…". */
const VerdictLines = ({ roll, verdict, only, check = roll.check }: { roll: TableRoll; verdict: Verdict; only?: number; check?: TableRoll['check'] }) => (
    <Box sx={{ mt: 0.75 }}>
        {verdict.lines.map((line, i) => {
            if (only !== undefined && only !== i) return null
            const crit = line.degree === 'critSuccess' || line.degree === 'critFail'
            const tone = !line.degree ? onFrame.page : isMiss(line.degree) ? chrome.linkMissing : gold.bright
            const label = line.degree && (verdict.kind === 'attack' ? ATTACK_DEGREE : SAVE_DEGREE)[line.degree]
            return (
                <Fragment key={i}><Box sx={{ ...entrance, mt: i && only === undefined ? .75 : 0, overflowWrap: 'anywhere',
                    bgcolor: chrome.hero, border: '1px solid ' + tone + '66', borderRadius: 2, px: 1.25, py: 1,
                    display: 'flex', gap: 1, alignItems: 'center' }}>
                    <Box sx={{ flex: 1, textAlign: 'left' }}>
                        {label && <Typography sx={{ color: tone, fontFamily: displayFont, fontWeight: 700, lineHeight: 1.25 }}>
                            {crit && '✦ '}{label}
                        </Typography>}
                        <Typography variant="body2" sx={{ fontWeight: 600 }}>
                            {verdictText(verdict, line, { ...roll, check })}
                        </Typography>
                        {(roll.targeting?.offGuard ?? roll.versus?.offGuard)?.[i] && <Typography variant="caption" sx={{ display: 'block' }}>{OFF_GUARD_NOTE}</Typography>}
                        {adjustedSave(verdict, line) && <Typography variant="caption" sx={{ display: 'block' }}>{ADJUSTED}</Typography>}
                        {!!line.effects?.length && <Typography variant="body2" sx={{ color: gold.bright, fontWeight: 700 }}>
                            {line.effects.join(' · ')}
                        </Typography>}
                    </Box>
                    {!!line.healed && <Box sx={{ textAlign: 'center', pl: 1, borderLeft: '1px solid ' + chrome.lineStrong }}>
                        <Typography sx={{ fontSize: '1.6rem', fontWeight: 800, lineHeight: 1, color: chrome.text }}>+{line.healed}</Typography>
                        <Typography variant="caption" sx={{ display: 'block', maxWidth: 66, lineHeight: 1.1 }}>{tr('PV curados', 'HP healed')}</Typography>
                    </Box>}
                    {line.damage !== undefined && <Box sx={{ textAlign: 'center', pl: 1, borderLeft: '1px solid ' + chrome.lineStrong }}>
                        <Typography sx={{ fontSize: '1.6rem', fontWeight: 800, lineHeight: 1, color: line.damage ? chrome.linkMissing : chrome.text }}>
                            {line.damage}
                        </Typography>
                        <Typography variant="caption" sx={{ display: 'block', maxWidth: 66, lineHeight: 1.1 }}>
                            {tr('Dano recebido', 'Damage taken')}
                        </Typography>
                    </Box>}
                </Box>
                {followUps(line).map((f, n) => <FollowUpLine key={n} who={line.name} after={f} poison={f === line.after} />)}</Fragment>
            )
        })}
    </Box>
)

const ADJUSTED = tr('Grau ajustado por traço ou característica (incapacitação, Evasion…)', 'Degree adjusted by a trait or feature (incapacitation, Evasion…)')

/** O d20 da salvaguarda de cada alvo. */
const SaveDice = ({ verdict, color, onDone }: { verdict: Verdict; color: string; onDone: () => void }) => {
    const saves = verdict.lines.filter((l) => l.save)
    return (
        <Box sx={{ mt: 0.75, display: 'grid', gap: 0.75, gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))' }}>
            {saves.map((l, i) => (
                <Box key={i} sx={{ minWidth: 0 }}>
                    <Caption color={gold.bright}>{l.name} · {defenseName(verdict.against)}</Caption>
                    <DiceTray dice={[{ faces: 20, value: l.save!.d20 }]} flat={l.save!.mod} total={l.save!.d20 + l.save!.mod} color={color}
                        compact={saves.length > 1} onDone={i ? undefined : onDone} />
                </Box>
            ))}
        </Box>
    )
}

/** O dano que VALE para o grau: no acerto, o rolado; no crítico, o total já calculado; no erro, nada. */
const DamageBlock = ({ damage, degree, attack, color, compact }: {
    damage: NonNullable<TableRoll['damage']>; degree?: VerdictDegree
    /** Rolagem de ataque: sem o grau, o dano é uma hipótese. */
    attack: boolean; color: string; compact?: boolean
}) => {
    if (attack && isMiss(degree)) return null
    const dice = damageDice(damage.parts)
    const crit = attack && degree === 'critSuccess'
    const total = crit ? damage.crit?.total ?? 2 * damage.total : damage.total
    const note = critNoteParts(damage.crit?.note ?? '')
    const doubled = crit && note.effects.some((text) => /^(Persistente dobrado|Persistent doubled)/.test(text)) // i18n-ok
    return (
        <Box sx={{ mt: 1 }}>
            {attack && <Divider sx={{ borderColor: `${gold.main}55`, mb: 0.75 }} />}
            <Caption color={gold.bright}>{crit ? <b>{tr('Dano crítico rolado', 'Critical damage rolled')}</b>
                : attack && !degree ? tr('Dano se acertar', 'Damage on a hit') : tr('Dano rolado', 'Damage rolled')}</Caption>
            {/* No crítico a bandeja já mostra o total final; a conta (dobro, dados só do crítico) vem logo abaixo. */}
            <DiceTray dice={dice.dice} flat={dice.flat} total={total} color={color} compact={compact} />
            <Caption>{damage.parts.filter((p) => !p.persistent).map((p) => `${p.label} ${p.total}`).join(' · ')}</Caption>
            {crit && <Caption color={gold.bright}>{note.math || `2 × ${damage.total}`}</Caption>}
            {crit && note.effects.map((text, i) => <Caption key={`e${i}`} color={gold.bright}>✦ {text}</Caption>)}
            {/* No crítico do Golpe, a linha do persistente dobrado já está nos efeitos. */}
            {!doubled && damage.parts.filter((p) => p.persistent).map((p, i) => (
                <Caption key={i}>+ {p.label}: {partFormula(p)} {tr(' no fim de cada turno', ' at the end of each turn')}</Caption>
            ))}
            {attack && !degree && damage.crit && <Caption>{tr('Crítico: ', 'Critical: ')}{damage.crit.total}</Caption>}
            {/* Sem o grau, quem joga precisa saber o que o crítico ainda acrescenta (persistente, runa, especialização). */}
            {attack && !degree && note.effects.length > 0 && <Caption>{tr('No crítico, também: ', 'On a critical, also: ')}{note.effects.join(' · ')}</Caption>}
        </Box>
    )
}

/** Vários raios na mesma rolagem: cada um com o ataque e o dano, e o total dos raios no fim. */
const RaysBlock = ({ roll, rays, verdict, checking }: { roll: TableRoll; rays: RollRay[]; verdict?: Verdict; checking: boolean }) => {
    const kind = raysKind(roll)
    const known = !!verdict && verdict.lines.length === rays.length
    const dealt = known && verdict.lines.every((l) => l.damage !== undefined) ? verdict.lines.reduce((n, l) => n + l.damage!, 0) : null
    return (
    <Box sx={{ mt: 0.75 }}>
        {rays.map((ray, i) => (
            <Box key={i} sx={{ mt: 0.75 }}>
                <Divider sx={{ borderColor: `${gold.main}55`, mb: 0.5 }} />
                <Caption color={gold.bright}>{RAYS_TEXT[kind].one} {i + 1} {tr(' de ', ' of ')}{rays.length}</Caption>
                <DiceTray dice={[{ faces: 20, value: ray.check.d20 }]} flat={ray.check.mod} total={ray.check.total} color={roll.color} compact />
                {ray.check.mythic && <Caption color={MYTHIC_ON_DARK}>{tr('✦ proficiência mítica', '✦ mythic proficiency')}</Caption>}
                {ray.check.discarded != null && <Caption>{discardedText(ray.check)}</Caption>}
                {known && <VerdictLines roll={roll} verdict={verdict} only={i} check={ray.check} />}
                {!checking && <DamageBlock damage={ray.damage} degree={known ? verdict.lines[i].degree : undefined} attack color={roll.color} compact />}
            </Box>
        ))}
        {checking ? <Caption color={gold.bright}>{CHECKING}</Caption> : (
            <>
                <Divider sx={{ borderColor: `${gold.main}99`, my: 0.75 }} />
                <Typography sx={{ textAlign: 'center', fontWeight: 800, fontSize: '1.15rem' }}>
                    {dealt !== null ? tr(`Dano recebido no total: ${dealt}`, `Total damage taken: ${dealt}`)
                        : <>{tr('Total dos ', 'Total of the ')}{rays.length} {RAYS_TEXT[kind].many}: {rayTotal(rays)}</>}
                </Typography>
                {!known && <Caption>{tr('Some só ', 'Add only ')}{RAYS_TEXT[kind].hit}.</Caption>}
            </>
        )}
    </Box>
    )
}

const CHECKING = tr('Conferindo o resultado…', 'Checking the result…')

/** Quanto o cartão espera o servidor antes de mostrar o dano assim mesmo. */
const VERDICT_MS = 6_000

/** O cartão de uma rolagem, com a bandeja animada. */
export const RollCard = ({ roll, linked, onClose }: { roll: TableRoll; /** Saiu daqui com alvo escolhido. */ linked: boolean; onClose: () => void }) => {
    const { verdict } = roll
    const targeted = (!!roll.targeting || !!roll.versus) && isSupabaseConfigured
    const [late, setLate] = useState(false)
    // O d20 assenta antes de o resultado aparecer: primeiro o dado, depois o "acertou".
    const saves = !!verdict?.lines.some((l) => l.save)
    const [settled, setSettled] = useState(!roll.check && !saves)
    const onSettled = useCallback(() => setSettled(true), [])
    useEffect(() => {
        const timers = [setTimeout(() => setLate(true), VERDICT_MS), setTimeout(onSettled, 2_500)]
        return () => timers.forEach(clearTimeout)
    }, [onSettled])
    const sending = useIsPending(roll.id) && targeted
    // O que o mestre conferiu depois (bloqueio, revisão, desfeito) só interessa quando o servidor não resolveu sozinho.
    const results = useCombatResults(!!roll.targeting && isSupabaseConfigured, 10_000)
    const result = roll.targeting ? resultsFor(results, roll.id) : null
    const reviewed = result && (!verdict?.auto || result.phase === 'undone') ? result : null
    const reviewedDegree = roll.check && !verdict ? reviewed?.targets[0]?.degree : undefined
    const checking = !late && !reviewed && (!settled || (targeted && !verdict && sending))
    const shown = checking ? undefined : verdict
    const degree = shown?.kind === 'attack' ? shown.lines[0]?.degree : reviewedDegree
    const dropped = linked && !sending && !targeted
    return (
        <Box
            sx={{
                position: 'relative', ...entrance, overflowWrap: 'anywhere',
                px: 1.5,
                py: 1.25,
                width: 'min(380px, calc(100vw - 24px))',
                borderRadius: 2,
                background: `radial-gradient(ellipse at top, ${chrome.active}, ${chrome.hero} 75%)`,
                border: `2px solid ${roll.check?.mythic || roll.rays?.[0]?.check.mythic ? MYTHIC_ON_DARK : gold.main}`,
                // Vários raios fazem um cartão alto: rola por dentro em vez de passar da tela.
                maxHeight: 'calc(100dvh - var(--tabbar-h, 0px) - 136px)',
                overflowY: 'auto',
                overflowX: 'hidden',
                boxShadow: '0 6px 24px ' + chrome.hero + '80',
                color: onFrame.page,
                pointerEvents: 'auto',
            }}
        >
            <IconButton
                size="small"
                aria-label={tr("Fechar rolagem", 'Close roll')}
                onClick={onClose}
                sx={{
                    position: 'absolute',
                    top: 2,
                    right: 2,
                    color: `${onFrame.page}CC`,
                    '&:hover': { color: onFrame.page, backgroundColor: `${onFrame.page}1A` },
                }}
            >
                <CloseIcon fontSize="small" />
            </IconButton>
            {/* Recuo dos dois lados para o título centrado não passar por baixo do ×. */}
            <Typography variant="caption" sx={{ display: 'block', textAlign: 'center', color: gold.bright, fontWeight: 700, px: 3.5, fontSize: '0.95rem', lineHeight: 1.25, mb: .5 }}>
                {roll.by || tr('Alguém', 'Someone')} · {roll.title}
            </Typography>
            {roll.sub && <Caption>{roll.sub}</Caption>}
            {roll.note && <Caption>{roll.note}</Caption>}

            {roll.check && (
                <Box sx={{ mt: 0.75 }}>
                    <DiceTray dice={[{ faces: 20, value: roll.check.d20 }]} flat={roll.check.mod} total={roll.check.total} color={roll.color} onDone={onSettled} />
                    {roll.check.mythic && <Caption color={MYTHIC_ON_DARK}>{tr('✦ proficiência mítica', '✦ mythic proficiency')}</Caption>}
                    {roll.check.discarded != null && <Caption>{discardedText(roll.check)}</Caption>}
                    {roll.check.parts.length > 0 && <Caption>{partsLine(roll.check.parts)}</Caption>}
                </Box>
            )}

            {!!verdict?.dc && <Typography sx={{ textAlign: 'center', color: gold.bright, fontWeight: 800, lineHeight: 1.3, mt: 0.5 }}>
                {defenseName(verdict.against)} · {tr('CD', 'DC')} {verdict.dc}
            </Typography>}
            {saves && <SaveDice verdict={verdict!} color={roll.color} onDone={onSettled} />}

            {checking && targeted && !roll.rays && <Caption color={gold.bright}>{CHECKING}</Caption>}
            {dropped && <Caption>{tr('O alvo não está mais no combate: a rolagem foi sem alvo.', 'The target is no longer in the encounter: the roll had no target.')}</Caption>}
            {shown && !roll.rays && <VerdictLines roll={roll} verdict={shown} />}
            {!roll.verdict?.auto && reviewed && <ResultLines roll={roll} result={reviewed} />}
            {roll.verdict?.auto && reviewed && <Caption>{tr('Desfeito pelo mestre.', 'Undone by the GM.')}</Caption>}

            {roll.damage && !(checking && (roll.check || saves)) && (
                <>
                    <DamageBlock damage={roll.damage} degree={degree} attack={!!roll.check && verdict?.kind !== 'check'} color={roll.color} compact={!!roll.check || !!shown} />
                    {roll.damage.basic && !shown?.lines.every((l) => l.degree) && <Caption>{basicSaveLine(roll.damage.total)}</Caption>}
                </>
            )}

            {roll.rays && <RaysBlock roll={roll} rays={roll.rays} verdict={shown} checking={checking && targeted} />}

            {/* Com o resultado por alvo, a linha do uso só repetiria. */}
            {roll.use && !verdict && (
                <Typography sx={{ mt: 0.75, textAlign: 'center', fontWeight: 800, fontSize: '1.15rem' }}>
                    {roll.use.text}
                </Typography>
            )}
            {roll.use?.desc && (
                <Typography variant="body2" sx={{ mt: 0.75, whiteSpace: 'pre-line', fontSize: '0.8rem', lineHeight: 1.4, color: `${onFrame.page}E6` }}>
                    {roll.use.desc}
                </Typography>
            )}

            {roll.free && (
                <Box sx={{ mt: 0.75 }}>
                    <DiceTray dice={roll.free.dice} flat={roll.free.flat} total={roll.free.total} color={roll.color} />
                </Box>
            )}

            {/* Só o resultado vai para o leitor de tela; as bandejas são aria-hidden. */}
            <Box component="span" // '1px', não 1: no `sx` do MUI o número 1 em width/height é 100% — esta caixa só-para-leitor-de-tela
                // virava uma caixa do tamanho do cartão e criava uma área rolável vazia embaixo dele.
                sx={{ position: 'absolute', width: '1px', height: '1px', overflow: 'hidden', clip: 'rect(0 0 0 0)' }} role="status">
                {checking ? '' : rollSummaryText(roll)}
            </Box>
        </Box>
    )
}

interface Shown { id: string; /** Como chegou; o veredito do servidor vem depois, na versão do feed. */ roll: TableRoll }

export const RollFeedLayer = memo(function RollFeedLayer() {
    const { rolls, ready } = useTableRolls()
    const seen = useRef<Set<string> | null>(null)
    const [shown, setShown] = useState<Shown[]>([])
    const timers = useRef(new Set<ReturnType<typeof setTimeout>>())

    useEffect(() => {
        if (!ready) return
        if (seen.current === null) {
            seen.current = new Set(rolls.filter((r) => !isOwnRoll(r.id)).map((r) => r.id))
        }
        // Do mais velho para o mais novo, para empilhar na ordem em que rolaram.
        const fresh = rolls.filter((r) => !seen.current!.has(r.id)).reverse()
        if (fresh.length === 0) return
        fresh.forEach((r) => seen.current!.add(r.id))
        setShown((prev) => [...prev, ...fresh.map((roll) => ({ id: roll.id, roll }))].slice(-MAX_SHOWN))
        for (const f of fresh) {
            const t = setTimeout(() => {
                timers.current.delete(t)
                setShown((prev) => prev.filter((s) => s.id !== f.id))
            }, SHOW_MS)
            timers.current.add(t)
        }
    }, [rolls, ready])

    useEffect(() => () => { timers.current.forEach(clearTimeout) }, [])

    const [previousFor, setPreviousFor] = useState('')
    const latest = shown.at(-1)
    const current = previousFor === latest?.id ? shown[0] : latest
    const other = shown.find(s => s !== current)
    if (shown.length === 0) return null
    return (
        <Box
            sx={{
                position: 'fixed',
                // Abaixo do cabeçalho do celular; no desktop, centrado no conteúdo (fora da sidebar,
                // aberta ou recolhida: `--sidebar-w` vem do MainLayout).
                top: { xs: 72, md: 16 },
                left: { xs: '50%', md: 'calc(50% + var(--sidebar-w, 0px) / 2)' },
                transform: 'translateX(-50%)',
                zIndex: 1250,
                display: 'flex',
                flexDirection: 'column',
                gap: 1,
                alignItems: 'center',
                pointerEvents: 'none',
            }}
        >
            {shown.map(({ id, roll }) => (
                <Box key={id} sx={{ display: id === current?.id ? 'block' : 'none' }}>
                    <RollCard roll={rolls.find((r) => r.id === id) ?? roll} linked={isOwnRoll(id) && !!(roll.targeting ?? roll.versus)} onClose={() => setShown((prev) => prev.filter((s) => s.id !== id))} />
                </Box>
            ))}
            {other && <Button onClick={() => setPreviousFor(other === latest ? '' : latest!.id)} sx={{ pointerEvents: 'auto', maxWidth: 'min(360px, 90vw)',
                bgcolor: chrome.hero, color: chrome.text, border: '1px solid ' + gold.main, borderRadius: 5, px: 2,
                '&:hover': { bgcolor: chrome.active } }}>
                <Box component="span" sx={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {other === shown[0] ? tr('← Anterior', '← Previous') : tr('Mais recente →', 'Latest →')} · {other.roll.by} · {other.roll.title}
                </Box>
            </Button>}
        </Box>
    )
})

const timeOf = (at: number) =>
    at ? new Date(at).toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit', second: '2-digit' }) : ''

// O grau do ataque é do atacante (acerto, erro); o da salvaguarda, do defensor.
const ATTACK_DEGREE: Record<ResultDegree, string> = {
    critSuccess: tr('acerto crítico', 'critical hit'), success: tr('acerto', 'hit'), fail: tr('erro', 'miss'), critFail: tr('erro crítico', 'critical miss'),
}
const SAVE_DEGREE: Record<ResultDegree, string> = {
    critSuccess: tr('sucesso crítico', 'critical success'), success: tr('sucesso', 'success'), fail: tr('falha', 'failure'), critFail: tr('falha crítica', 'critical failure'),
}

/** O que a mesa vê do que o mestre aplicou: alvo, grau e dano. Desfeito aparece riscado. */
const ResultLines = ({ roll, result }: { roll: TableRoll; result: NonNullable<ReturnType<typeof resultsFor>> }) => {
    const labels = roll.check || roll.rays ? ATTACK_DEGREE : SAVE_DEGREE
    const undone = result.phase === 'undone'
    return (
        <Typography variant="body2" sx={{ mt: 0.5, textDecoration: undone ? 'line-through' : undefined, overflowWrap: 'anywhere' }}>
            → {result.targets.map((t) => `${t.name}${t.degree ? ` (${labels[t.degree]})` : ''}: ${t.healed != null ? tr(`curou ${t.healed}`, `healed ${t.healed}`) : t.damage}`).join(' · ')}
            {undone && tr(' (desfeito)', ' (undone)')}
        </Typography>
    )
}

const HistoryVerdict = ({ roll, verdict, index }: { roll: TableRoll; verdict: Verdict; index: number }) => {
    const line = verdict.lines[index]
    const hurt = verdictDamage(line)
    return (
        <Typography variant="body2" sx={{ mt: 0.25, fontWeight: 700, overflowWrap: 'anywhere', color: favors(verdict, line) === false ? 'error.main' : undefined }}>
            {verdictText(verdict, line, roll)}{hurt ? ` · ${hurt}` : ''}
            {line.save && <Typography component="span" variant="body2" color="text.secondary"> · {line.save.d20 + line.save.mod} (d20 {line.save.d20} {signed(line.save.mod)}){verdict.dc ? tr(` contra CD ${verdict.dc}`, ` vs DC ${verdict.dc}`) : ''}{adjustedSave(verdict, line) ? ` · ${ADJUSTED}` : ''}</Typography>}
            {!line.save && !!verdict.dc && <Typography component="span" variant="body2" color="text.secondary"> · {tr('CD', 'DC')} {verdict.dc}</Typography>}
            {line.effects?.length ? ` · ${line.effects.join(' · ')}` : ''}
            {followUps(line).map((f) => ` · ${[followUpText(line.name, f), f.damage ? tr(`${f.damage} de dano`, `${f.damage} damage`) : '', ...(f.effects ?? [])].filter(Boolean).join(' · ')}`).join('')}
        </Typography>
    )
}

/** Uma linha das últimas rolagens: sem animação, com a conta inteira. Também a do histórico de rolagens. */
export const HistoryRow = ({ roll, result }: { roll: TableRoll; result?: ReturnType<typeof resultsFor> }) => {
    const { verdict } = roll
    const degree = verdict?.kind === 'attack' ? verdict.lines[0]?.degree : undefined
    return (
    <Box sx={{ py: 1.25 }}>
        <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 1, flexWrap: 'wrap' }}>
            <Typography sx={{ fontWeight: 700 }}>{roll.by || tr('Alguém', 'Someone')}</Typography>
            <Typography variant="body2" color="text.secondary" sx={{ flex: 1, minWidth: 0 }}>{roll.title}</Typography>
            <Typography variant="caption" color="text.secondary">{timeOf(roll.at)}</Typography>
        </Box>
        {roll.sub && <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>{roll.sub}</Typography>}
        {roll.note && <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>{roll.note}</Typography>}
        {roll.check && (
            <Box sx={{ mt: 0.5 }}>
                <Stack direction="row" spacing={1} alignItems="center" sx={{ flexWrap: 'wrap', rowGap: 0.5 }}>
                    <Typography sx={{ fontWeight: 800, fontSize: '1.15rem' }}>{roll.check.total}</Typography>
                    <Typography variant="body2" color="text.secondary">
                        d20 {roll.check.d20} {signed(roll.check.mod)}
                        {roll.check.discarded != null && <> {tr(`(o outro d20: ${roll.check.discarded})`, `(the other d20: ${roll.check.discarded})`)}</>}
                    </Typography>
                    {roll.check.d20 === 20 && <Chip size="small" label="Natural 20" sx={{ height: 20, color: gold.deep, borderColor: gold.main }} variant="outlined" />}
                    {roll.check.d20 === 1 && <Chip size="small" label="Natural 1" color="error" variant="outlined" sx={{ height: 20 }} />}
                    {roll.check.mythic && <Chip size="small" label={tr("✦ mítico", '✦ mythic')} variant="outlined" sx={{ height: 20, color: MYTHIC_COLOR, borderColor: MYTHIC_COLOR }} />}
                </Stack>
                {roll.check.parts.length > 0 && (
                    <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>{partsLine(roll.check.parts)}</Typography>
                )}
            </Box>
        )}
        {verdict && !roll.rays && verdict.lines.map((_, i) => <HistoryVerdict key={i} roll={roll} verdict={verdict} index={i} />)}
        {roll.damage && !(roll.check && isMiss(degree)) && (
            <Box sx={{ mt: 0.5 }}>
                <Typography variant="body2">
                    <b>{roll.check && degree === 'critSuccess' ? <>{tr('Dano crítico ', 'Critical damage ')}{roll.damage.crit?.total ?? 2 * roll.damage.total}</> : <>{tr('Dano ', 'Damage ')}{roll.damage.total}</>}</b>
                    {' — '}
                    {roll.damage.parts.map((p) => `${p.label}: ${partFormula(p)} = ${p.total}${p.persistent ? tr(' (persistente)', ' (persistent)') : ''}`).join(' · ')}
                    {degree === 'critSuccess' && roll.damage.crit?.note ? ` (${roll.damage.crit.note})` : ''}
                </Typography>
                {roll.damage.crit && !degree && (
                    <Typography variant="body2" sx={{ color: gold.deep }}>
                        {tr('Crítico ', 'Critical ')}{roll.damage.crit.total}{roll.damage.crit.note ? ` (${roll.damage.crit.note})` : ''}
                    </Typography>
                )}
                {roll.damage.basic && !verdict && (
                    <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>{basicSaveLine(roll.damage.total)}</Typography>
                )}
            </Box>
        )}
        {roll.rays && (
            <Box sx={{ mt: 0.5 }}>
                {roll.rays.map((ray, i) => {
                    const hit = verdict?.lines.length === roll.rays!.length ? verdict.lines[i].degree : undefined
                    return (
                    <Box key={i}>
                        <Typography variant="body2">
                            <b>{`${raysLabel(roll)} ${i + 1}`}:</b> {tr(' ataque ', ' attack ')}{ray.check.total} (d20 {ray.check.d20} {signed(ray.check.mod)})
                            {!isMiss(hit) && <>
                                {' · '}<b>{hit === 'critSuccess' ? <>{tr('dano crítico ', 'critical damage ')}{ray.damage.crit?.total ?? 2 * ray.damage.total}</> : <>{tr('dano ', 'damage ')}{ray.damage.total}</>}</b>
                                {' — '}
                                {ray.damage.parts.map((p) => `${p.label}: ${partFormula(p)} = ${p.total}${p.persistent ? tr(' (persistente)', ' (persistent)') : ''}`).join(' · ')}
                                {ray.damage.crit && !hit ? tr(` · crítico ${ray.damage.crit.total}${ray.damage.crit.note ? ` (${ray.damage.crit.note})` : ''}`, ` · critical ${ray.damage.crit.total}${ray.damage.crit.note ? ` (${ray.damage.crit.note})` : ''}`) : ''}
                            </>}
                        </Typography>
                        {hit && <HistoryVerdict roll={{ ...roll, check: ray.check }} verdict={verdict!} index={i} />}
                    </Box>
                    )
                })}
                {!verdict && <Typography variant="body2"><b>Total {rayTotal(roll.rays)}</b> {tr(' · todos críticos ', ' · all critical ')}{rayCritTotal(roll.rays)}</Typography>}
            </Box>
        )}
        {roll.use && <Typography variant="body2" sx={{ mt: 0.5 }}><b>{roll.use.text}</b></Typography>}
        {roll.use?.desc && <Typography variant="caption" color="text.secondary" sx={{ display: 'block', whiteSpace: 'pre-line' }}>{roll.use.desc}</Typography>}
        {roll.free && (
            <Typography variant="body2" sx={{ mt: 0.5 }}>
                <b>{roll.free.total}</b> — {partFormula(roll.free)} [{roll.free.dice.map((d) => d.value).join(', ')}]
            </Typography>
        )}
        {result && (!verdict?.auto || result.phase === 'undone') && <ResultLines roll={roll} result={result} />}
    </Box>
    )
}

/** As últimas rolagens da mesa, para conferir depois que o cartão sumiu. */
export const RollHistoryDrawer = ({ open, onClose }: { open: boolean; onClose: () => void }) => {
    const { rolls, ready } = useTableRolls()
    const results = useCombatResults(open && rolls.some((r) => r.targeting))
    const navigate = useNavigate()
    return (
        <Drawer anchor="right" open={open} onClose={onClose} PaperProps={{ sx: { width: 'min(400px, 100vw)' } }}>
            <Box sx={{ display: 'flex', alignItems: 'center', px: 2, py: 1.5, borderBottom: '1px solid', borderColor: 'divider' }}>
                <Typography variant="h6" sx={{ flex: 1, fontWeight: 700 }}>{tr('Últimas rolagens', 'Latest rolls')}</Typography>
                <IconButton aria-label={tr("Fechar", 'Close')} onClick={onClose}><CloseIcon /></IconButton>
            </Box>
            <Box sx={{ px: 2, overflowY: 'auto' }}>
                {rolls.length === 0 ? (
                    <Typography color="text.secondary" sx={{ py: 3, fontStyle: 'italic' }}>
                        {ready ? tr('Ninguém rolou nada nas últimas 24 horas.', 'Nobody rolled anything in the last 24 hours.') : tr('Carregando…', 'Loading…')}
                    </Typography>
                ) : (
                    <Stack divider={<Divider flexItem />}>
                        {rolls.map((r) => <HistoryRow key={r.id} roll={r} result={r.targeting ? resultsFor(results, r.id) : null} />)}
                    </Stack>
                )}
                <Button fullWidth sx={{ my: 1.5 }} onClick={() => { onClose(); navigate('/historico') }}>
                    {tr('Ver as estatísticas da mesa', 'See the table stats')}</Button>
            </Box>
        </Drawer>
    )
}
