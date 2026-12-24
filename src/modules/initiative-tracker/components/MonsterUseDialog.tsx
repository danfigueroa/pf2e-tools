// O que abre ao clicar num golpe, magia ou habilidade da ficha do monstro. O caminho curto é um toque: escolher o alvo já
// rola quando só cabe um. O resto (penalidade, ações, tipo, salvaguarda) já vem preenchido e só se mexe quando muda.

import { useEffect, useMemo, useState } from 'react'
import { Button, Chip, Dialog, DialogActions, DialogContent, MenuItem, Stack, TextField, Typography } from '@mui/material'
import { CombatChoice as Choice, CoverChoice, TargetGrid } from '../../../components/CombatChoices'
import { useReducedMotion } from '../../../motion/motion'
import { BackstageDialogTitle } from '../../../components/Backstage'
import { gold, greenInk, parchment } from '../../../theme'
import type { SpellDescription } from '../../../pathbuilder/types'
import { fetchSpellDescription, fetchSpellEnglish } from '../../../services/descriptions'
import { spellTargetRule } from '../../../dice/spellRules'
import { tr } from '../../../i18n'
import { actionRange } from '../../character-viewer/actionVariants'
import type { ConditionModifiers } from '../../character-viewer/conditions'
import { componentLabel } from '../../character-viewer/heightening'
import type { ScaledMonster } from '../../monster-scaler/types'
import type { MonsterUse } from '../../monster-scaler/components/MonsterStatBlock'
import { guideDefault, mapPenalty, strikeModifiers, strikeRiders, type GuideMode, type MonsterActions, type MonsterEffect, type StrikeExtra } from '../monsterAttack'
import { abilityCheck, actionResult, buildCheck, checkStats, drinkBlood, maneuverOf } from '../monsterChecks'
import { OffGuardToggle } from '../../character-viewer/components/StrikeEffect'
import { GuideChoice } from './GuideChoice'
import { defenseName } from '../../../dice/verdict'
import { effectSummary } from '../monsterOutcomes'
import { DAMAGE_TYPES, damageTypeLabel, type DamageType } from '../defenses'
import type { Cover } from '../resolution'
import { abilityModes, abilitySpell, damageTypes, handCast, handDamage, missileCount, monsterAbilityCasts, monsterAbilityEffect, monsterAbilityStrike, monsterSpell, monsterSpellCast, monsterSpellEffect, spellParts, type MonsterCast } from '../monsterCast'

type Save = NonNullable<MonsterEffect['save']>['key']
const SAVES: Array<[Save | '', string]> = [
    ['', tr('Nenhuma', 'None')], ['fortitude', 'Fortitude'], ['reflex', tr('Reflexos', 'Reflex')], ['will', tr('Vontade', 'Will')],
]
const signed = (n: number) => (n >= 0 ? `+${n}` : `−${-n}`)

interface Props {
    use: Exclude<MonsterUse, { kind: 'check' }>
    monster: ScaledMonster
    mods?: Pick<ConditionModifiers, 'total'>
    actions: MonsterActions
    last: string[]
    onLast: (ids: string[]) => void
    onClose: () => void
}

export default function MonsterUseDialog({ use, monster, mods, actions, last, onLast, onClose }: Props) {
    const reduced = useReducedMotion()
    const listed = useMemo(() => use.kind === 'spell' ? monsterSpell(use.block, use.group, use.name) : use.kind === 'ability' ? abilitySpell(use.ability) : null, [use])
    const [text, setText] = useState<SpellDescription | null>()
    useEffect(() => {
        if (!listed) return
        let cancelled = false
        void Promise.all([fetchSpellDescription(listed.name).catch(() => null), fetchSpellEnglish(listed.name)]).then(([found, original]) => {
            if (cancelled) return
            setEnglish(original ?? undefined)
            // Os números saem do inglês, que o servidor relê a cada pedido; o texto da tela é o traduzido.
            setText(found && original ? { ...found, level: original.level, scaling: original.scaling, defense: original.defense } : found)
        })
        return () => { cancelled = true }
    }, [listed])
    const [english, setEnglish] = useState<SpellDescription>()
    const spell = useMemo(() => listed && !listed.rank ? { ...listed, rank: (english ?? text)?.level ?? 0 } : listed, [listed, english, text])
    const loading = !!spell && text === undefined

    const [map, setMap] = useState(0)
    const [cover, setCover] = useState<Cover>(0)
    const [offGuard, setOffGuard] = useState(false)
    const [nActions, setActions] = useState<number | null>(null)
    const [parts, setParts] = useState<Set<number> | null>(null)
    const [missiles, setMissiles] = useState<number | null>(null)
    const [type, setType] = useState<DamageType>()
    const [variant, setVariant] = useState(0)
    const [saveKey, setSaveKey] = useState<Save | '' | null>(null)
    const [dcText, setDcText] = useState<string | null>(null)
    const [guideMode, setGuideMode] = useState<GuideMode>(() => guideDefault(actions.guide))
    const [others, setOthers] = useState(false)
    const [typed, setTyped] = useState<{ formula: string; type: DamageType } | null>(null)
    const [marked, setPicked] = useState(() => last.filter(id => actions.targets.some(t => t.id === id && t.foe)))

    const range = text ? actionRange(text.actions) : null
    const used = range ? nActions ?? range.min : null
    const list = spell && text ? spellParts(spell, text, used) : null
    const on = parts ?? list?.on ?? new Set<number>()
    const count = spell && text ? missileCount(spell, used) : 0
    const shots = Math.min(missiles ?? count, count)
    // Sopro de ácido ou de gás, ou o tipo de dano do sopro: cada modo é uma habilidade inteira.
    const modes = useMemo(() => use.kind === 'ability' ? abilityModes(use.ability, monster.abilities) : [], [use, monster])
    const [mode, setMode] = useState(0)
    const chosen = use.kind === 'ability' && !spell ? modes[mode]?.ability ?? use.ability : null
    const abilityCasts = useMemo(() => chosen ? monsterAbilityCasts(chosen, monster.source.name) : [], [chosen, monster])
    const ability = abilityCasts[variant]
    const types = list ? damageTypes(list.all.filter(c => on.has(c.id))) : ability?.choices ?? []
    const baseCast: MonsterCast | null = ability ? { ...ability, type: types.find(t => t === type) ?? ability.type }
        : spell && text ? monsterSpellCast(spell, text, used, on, shots, type, english?.description, english?.heightenedEntries) : null
    // Ataque de magia também sofre a penalidade de ataques múltiplos (Player Core pg. 402).
    const known = baseCast?.attack !== undefined && map ? { ...baseCast, attack: baseCast.attack - 5 * map, notes: [...baseCast.notes, tr(`${map + 1}º ataque`, `${['', '2nd', '3rd'][map]} attack`)] } : baseCast

    // "Strikes a creature with their ranseur… each creature within 20 feet must attempt…": o Golpe e a salvaguarda num uso só.
    const combo = useMemo(() => chosen && !abilityCasts.length ? monsterAbilityStrike(chosen, monster.source.name, monster.strikes) : null, [chosen, abilityCasts, monster])
    const [strikeAt, setStrikeAt] = useState(0)
    // A última opção é "Sem o Golpe": o mestre já o rolou à parte e só falta a salvaguarda.
    const comboStrike = combo?.strikes[strikeAt]
    const strike = use.kind === 'strike' ? use.strike : comboStrike
    // "plus ghoul fever and paralysis": cada habilidade de mesmo nome pede a salvaguarda dela depois do acerto.
    const [skipped, setSkipped] = useState<ReadonlySet<string>>(new Set())
    const riders = useMemo(() => {
        if (use.kind !== 'strike') return []
        const names = strikeRiders(use.strike.damage?.riders).notes.map(n => n.toLowerCase())
        return monster.abilities.filter(a => names.includes(a.name.trim().toLowerCase()))
            .map(a => monsterAbilityEffect(a, monster.level, monster.source.name)).filter(e => e.affliction || e.save && e.outcomes)
    }, [use, monster])

    // Grab, Knockdown e Push: o teste de Atletismo depois do acerto. A Improved é livre e já vem marcada; a outra custa uma ação.
    const maneuvers = useMemo(() => use.kind !== 'strike' ? [] : strikeRiders(use.strike.damage?.riders).notes
        .flatMap(n => n.replace(/^((?:improved )?push) or pull\b/i, '$1').split(/\s+or\s+/i)).flatMap(n => maneuverOf(n) ?? []), [use])
    const [maneuverAt, setManeuverAt] = useState(() => maneuvers.findIndex(m => m.free))
    const maneuver = useMemo((): MonsterEffect | null => {
        const m = maneuvers[maneuverAt]
        if (!m) return null
        const athletics = checkStats(monster).find(s => s.id === 'athletics')!
        const { outcomes, self, texts } = actionResult(m.action, monster, m.feet)
        return { name: m.name, notes: [], outcomes, texts,
            check: { stat: athletics.label, ...buildCheck(athletics, null, mods?.total[athletics.target] ?? 0), defense: m.action === 'trip' ? 'reflex' : 'fortitude', self } }
    }, [maneuvers, maneuverAt, monster, mods])

    // Sem dano básico: a salvaguarda (sugerida pelo texto, o mestre troca) com o efeito de cada grau, ou só o anúncio.
    const suggested: MonsterEffect | null = use.kind === 'strike' || known ? null
        : chosen ? monsterAbilityEffect(chosen, monster.level, monster.source.name, !!combo) : spell && !loading ? monsterSpellEffect(spell, text ?? null, english?.description, used, english?.heightenedEntries) : null
    const key = saveKey ?? suggested?.save?.key ?? ''
    const dcNow = dcText ?? String(suggested?.save?.dc ?? suggested?.affliction?.dc ?? spell?.dc ?? '')
    const dc = /^\d{1,3}$/.test(dcNow) ? Number(dcNow) : 0
    // "Athletics check against the target's Fortitude DC": quem rola é o monstro. Escolher uma salvaguarda à mão desliga o teste.
    const own = useMemo(() => chosen ? abilityCheck(chosen, monster) : null, [chosen, monster])
    const feed = chosen && drinkBlood(chosen)
    const attackTrait = !!chosen?.traits.some(t => /^attack$/i.test(t))
    const check = own && !combo && suggested && !suggested.save && !key
        ? { stat: own.stat.label, defense: own.defense, ...buildCheck(own.stat, attackTrait ? { id: '', label: '', actions: 1, attack: true } : null, mods?.total[own.stat.target] ?? 0, map) } : undefined
    const [willing, setWilling] = useState(false)
    const effect: MonsterEffect | null = suggested && { ...suggested, ...(use.kind === 'ability' ? { name: chosen?.name ?? use.ability.name } : {}), save: key && dc > 0 ? { key, dc } : undefined, ...(key ? { attack: undefined } : {}),
        ...(check ? { check, ...(feed ? { feed } : {}) } : {}) }

    // O dano que o app não sabe repartir: o mestre rola daqui, com a fórmula do texto ou a que digitar.
    const found = spell && text && effect && !effect.sure && effect.attack === undefined ? handDamage(spell, text, used) : null
    const read = found && (found.length || effect!.manual || /\b(?:takes?|deals?) [^.]*\bdamage\b/i.test((english ?? text)?.description ?? '')) ? found : null
    const dice = read?.filter(d => d.formula.includes('d')) ?? []
    const hand = typed ?? (effect?.manual && dice.length === 1 ? dice[0] : { formula: '', type: 'untyped' as DamageType })
    const byHand = read && hand.formula.trim() ? handCast(spell!, hand.formula, hand.type, effect!.save, effect!.outcomes) : null
    const cast = known ?? byHand

    // Magia benéfica (Haste): os aliados vêm primeiro, e o último inimigo atacado não fica marcado.
    const helps = !!effect?.sure
    // Heal e Soothe: aliados e o próprio monstro primeiro; Harm, os inimigos. O outro lado fica a um toque.
    const heals = !!cast?.heal
    const cures = heals && !/^harm$/i.test(cast!.name)
    const picked = helps || cures && !others ? marked.filter(id => actions.targets.some(t => t.id === id && !t.foe)) : marked

    // Golpe com salvaguarda em área: o primeiro alvo leva o Golpe e todos se salvam.
    const rolls = !!effect && (!!effect.save || effect.attack !== undefined || !!check)
    const area = !!comboStrike && !!combo?.area && !!effect?.save
    const max = use.kind === 'strike' || comboStrike && !area || effect?.attack !== undefined || check && feed ? 1 : cast ? cast.maxTargets : effect?.maxTargets ? effect.maxTargets : spell ? spellTargetRule(spell.name, spell.rank)?.max ?? null : null
    const single = max === 1
    const ready = use.kind === 'strike' || !!cast || !!effect && !(read && hand.formula.trim())
    const run = (ids: string[]) => {
        if (!ready) return
        const mode = guide && guideMode
        if (use.kind === 'strike') actions.attack(ids[0], use.strike, map, { cover, offGuard }, undefined,
            [...riders.filter(r => r.save && !skipped.has(r.name)), ...(maneuver ? [maneuver] : [])].map(effect => ({ targets: ids, effect, onHit: true })), mode)
        else if (comboStrike && combo && ids.length) {
            const extra: StrikeExtra = { title, parts: combo.parts, hit: combo.hit, crit: combo.crit }
            actions.attack(ids[0], comboStrike, map, { cover, offGuard }, extra, effect?.save ? [{ targets: ids, effect, onHit: combo.saveOnHit }] : [], mode)
        }
        else if (cast) actions.cast(ids, { ...cast, offGuard }, mode)
        else {
            const sure = check && feed && (willing || actions.targets.find(t => t.id === ids[0])?.helpless)
            actions.effect(ids, sure ? { ...effect!, check: undefined, sure: true } : { ...effect!, offGuard }, sure ? undefined : mode)
        }
        if (ids.length) onLast(ids)
        onClose()
    }
    const excess = max !== null && picked.length > max
    // Guide the Timeline: só o que tem d20 de ataque o gasta.
    const guide = strike || cast?.attack !== undefined || effect?.attack !== undefined || check && own?.stat.id !== 'perception' ? actions.guide : undefined
    const targets = actions.targets.filter(t => helps ? !t.foe : heals ? others || picked.includes(t.id) || t.foe !== cures : !t.self && (t.foe || others || picked.includes(t.id)))

    const title = use.kind === 'strike' ? use.strike.name : use.kind === 'spell' ? use.name : use.ability.name
    const summary = strike
        ? `${comboStrike ? comboStrike.name + ' ' : ''}${signed(strike.bonus + mapPenalty(strike, map) + strikeModifiers(strike, mods).attack)} · ${[strike.damageFormula, ...strikeRiders(strike.damage?.riders).parts.map(p => p.formula), ...(comboStrike ? combo!.parts.map(p => p.formula) : [])].join(' + ')}`
        : cures ? [`${tr('Cura', 'Heals')} ${cast!.formulas.join(' + ')}`, /^heal$/i.test(cast!.name) && cast!.save && tr(`morto-vivo sofre dano (CD ${cast!.save.dc} Fortitude)`, `undead take damage (DC ${cast!.save.dc} Fortitude)`), ...cast!.notes].filter(Boolean).join(' · ')
        : cast ? [
            cast.types ? cast.formulas.map((f, i) => `${f} ${damageTypeLabel(cast.types![i]).toLowerCase()}`).join(' + ') : `${cast.formulas.join(' + ')} ${damageTypeLabel(cast.type).toLowerCase()}`,
            cast.save && `${tr('CD', 'DC')} ${cast.save.dc} ${[cast.save.key, cast.save.or].flatMap(s => SAVES.find(([k]) => k === s)?.[1] ?? []).join(tr(' ou ', ' or '))}${cast.save.or ? tr(' (a melhor de cada alvo)', ' (each target\'s best)') : ''}`,
            cast.attack !== undefined && `${tr('ataque', 'attack')} ${signed(cast.attack)}`, ...cast.notes,
        ].filter(Boolean).join(' · ') : [check && tr(`${check.stat} ${signed(check.mod)} contra a CD de ${defenseName(check.defense)}`, `${check.stat} ${signed(check.mod)} against ${defenseName(check.defense)} DC`), effect?.attack !== undefined && `${tr('ataque', 'attack')} ${signed(effect.attack)}`, ...(suggested?.notes ?? [])].filter(Boolean).join(' · ')
    const effects = [
        ...(comboStrike && combo ? effectSummary({ success: combo.hit, critSuccess: combo.crit }, true) : []),
        ...(use.kind === 'strike' ? riders.filter(r => !skipped.has(r.name)) : key && effect ? [effect] : []).flatMap(r => (r.affliction?.stages ?? [])
            .map((s, i): [string, string] => [(use.kind === 'strike' ? r.name + ' · ' : '') + tr(`Estágio ${i + 1}`, `Stage ${i + 1}`), s.text])),
        ...effectSummary((use.kind === 'strike' ? riders.find(r => r.outcomes && !skipped.has(r.name))?.outcomes : cast ? cast.outcomes : key || helps || effect?.attack !== undefined ? effect?.outcomes : null) || null, (cast ?? effect)?.attack !== undefined),
    ]
    const pickMode = (n: number) => { setMode(n); setVariant(0); setType(undefined); setSaveKey(null); setDcText(null) }
    const isPick = <T,>(list: T[]) => list.length > 1

    return (
        <Dialog open transitionDuration={reduced ? 0 : undefined} onClose={onClose} fullWidth maxWidth="sm" PaperProps={{ sx: { containerType: 'inline-size', maxWidth: 520, m: 1.5, width: 'calc(100% - 24px)' } }}>
            <BackstageDialogTitle art={use.kind === 'strike' ? 'creature' : use.kind === 'spell' ? 'lore' : 'hazard'}>
                <Typography component="span" variant="overline" sx={{ display: 'block', color: gold.bright, lineHeight: 1.4 }}>
                    {use.kind === 'strike' ? tr('Golpe', 'Strike') : use.kind === 'spell' ? tr('Magia', 'Spell') : tr('Habilidade', 'Ability')}
                </Typography>
                {title}
            </BackstageDialogTitle>
            <DialogContent sx={{ px: { xs: 1.75, sm: 2.5 }, pt: 1 }}>
                <Stack spacing={2}>
                    {(loading || summary) && <Typography aria-live="polite" sx={{ overflowWrap: 'anywhere', color: greenInk.main, fontWeight: 700,
                        px: 1.5, py: 1, borderLeft: '3px solid ' + gold.main, bgcolor: parchment.page }}>
                        {loading ? tr('Carregando a magia…', 'Loading the spell…') : summary}
                    </Typography>}

                    {modes.length > 4 ? <TextField select size="small" label={tr('Modo', 'Mode')} value={mode} onChange={e => pickMode(Number(e.target.value))}>
                        {modes.map((m, i) => <MenuItem key={i} value={i}>{m.label}</MenuItem>)}
                    </TextField> : isPick(modes) && <Choice label={tr('Modo', 'Mode')} value={mode} onChange={pickMode}
                        options={modes.map((m, i): [number, string] => [i, m.label])} />}

                    {effects.length > 0 && <Stack spacing={0.25}>
                        {effects.map(([label, value], i) => <Typography key={i} variant="body2" sx={{ overflowWrap: 'anywhere' }}><b>{helps ? tr('Efeito', 'Effect') : label}:</b> {value}</Typography>)}
                    </Stack>}

                    {combo && <Choice label={tr('Golpe', 'Strike')} value={strikeAt} onChange={setStrikeAt}
                        options={[...combo.strikes.map((s, i): [number, string] => [i, s.name]), [combo.strikes.length, tr('Sem o Golpe', 'No Strike')]]} />}
                    {riders.filter(r => !r.save).map(r => <Typography key={r.name} variant="body2">
                        {tr(`A ficha não diz a salvaguarda de ${r.name}. Se acertar, abra a habilidade e escolha.`, `The stat block doesn't name the save for ${r.name}. On a hit, open the ability and pick one.`)}
                    </Typography>)}
                    {riders.filter(r => r.save).map(r => <Choice key={r.name} label={tr(`Se acertar, ${r.name}`, `On a hit, ${r.name}`)} value={skipped.has(r.name) ? 0 : 1}
                        onChange={n => { const next = new Set(skipped); if (n) next.delete(r.name); else next.add(r.name); setSkipped(next) }}
                        options={[[1, tr('Rolar junto', 'Roll with it')], [0, tr('Não rolar', 'Don\'t roll')]]} />)}
                    {maneuvers.length > 0 && <Choice label={tr('Se acertar, teste de Atletismo', 'On a hit, Athletics check')} value={maneuverAt} onChange={setManeuverAt}
                        options={[...maneuvers.map((m, i): [number, string] => [i, `${m.name} (${m.free ? tr('livre', 'free') : tr('1 ação', '1 action')})`]), [-1, tr('Não rolar', 'Don\'t roll')]]} />}
                    {strike && <>
                        <Choice label={tr('Ataque', 'Attack')} value={map} onChange={setMap}
                            options={[0, 1, 2].map(n => [n, `${tr(`${n + 1}º`, ['1st', '2nd', '3rd'][n])}${n ? ` (−${-mapPenalty(strike, n)})` : ''}`])} />
                        <CoverChoice value={cover} onChange={setCover} />
                    </>}
                    {!strike && cast?.attack !== undefined && <Choice label={tr('Ataque', 'Attack')} value={map} onChange={setMap}
                        options={[0, 1, 2].map(n => [n, `${tr(`${n + 1}º`, ['1st', '2nd', '3rd'][n])}${n ? ` (−${n * 5})` : ''}`])} />}
                    {(strike || (cast ?? effect)?.attack !== undefined) && <OffGuardToggle active={offGuard} onToggle={() => setOffGuard(!offGuard)} />}

                    {isPick(abilityCasts) && <Choice label={tr('Ações gastas', 'Actions spent')} value={variant} onChange={setVariant}
                        options={abilityCasts.map((c, i) => [i, c.notes[0]])} />}
                    {range && <Choice label={tr('Ações gastas', 'Actions spent')} value={used!}
                        onChange={n => { setActions(n); setParts(null); setMissiles(null) }}
                        options={Array.from({ length: range.max - range.min + 1 }, (_, i) => [range.min + i, String(range.min + i)])} />}
                    {count > 1 && <TextField select size="small" label={tr('Projéteis neste alvo', 'Missiles at this target')} value={shots}
                        helperText={tr('Role de novo para os que vão a outro alvo.', 'Roll again for those going to another target.')}
                        onChange={e => setMissiles(Number(e.target.value))}>
                        {Array.from({ length: count }, (_, i) => i + 1).map(n => <MenuItem key={n} value={n}>{n}</MenuItem>)}
                    </TextField>}
                    {known && list && isPick(list.all) && <Stack direction="row" sx={{ flexWrap: 'wrap', gap: 0.75 }}>
                        {list.all.map(c => <Chip key={c.id} label={componentLabel(c)} disabled={c.uncertain || c.persistent}
                            color={on.has(c.id) ? 'primary' : 'default'} variant={on.has(c.id) ? 'filled' : 'outlined'} aria-pressed={on.has(c.id)}
                            onClick={() => { const next = new Set(on); if (!next.delete(c.id)) next.add(c.id); setParts(next) }} />)}
                    </Stack>}
                    {known && isPick(types) && <Choice label={tr('Tipo de dano', 'Damage type')} value={types.find(t => t === type) ?? types[0]}
                        onChange={setType} options={types.map(t => [t, damageTypeLabel(t)])} />}

                    {check && attackTrait && <Choice label={tr('Ataque', 'Attack')} value={map} onChange={setMap}
                        options={[0, 1, 2].map(n => [n, `${tr(`${n + 1}º`, ['1st', '2nd', '3rd'][n])}${n ? ` (−${n * 5})` : ''}`])} />}
                    {check && feed && <>
                        <Choice label={tr('Vítima', 'Victim')} value={willing ? 1 : 0} onChange={n => setWilling(!!n)}
                            options={[[0, tr('Agarrada: rolar', 'Grabbed: roll')], [1, tr('Indefesa ou voluntária: automático', 'Helpless or willing: automatic')]]} />
                        <Typography variant="body2">
                            {tr(`A vítima não faz salvaguarda. No sucesso: Drenado ${feed.drained} e o monstro recupera ${feed.heal} PV. Vítima já Drenada: +1 em Drenado, sem cura. Contida, paralisada ou inconsciente, o app nem rola.`,
                                `The victim doesn't save. On a success: Drained ${feed.drained} and the monster regains ${feed.heal} HP. Already drained: Drained +1, no healing. If restrained, paralyzed or unconscious, the app skips the roll.`)}
                        </Typography>
                    </>}
                    {check && !feed && <Typography variant="body2">
                        {tr('Quem rola é o monstro; o alvo não faz salvaguarda. O app diz o grau, e você aplica o efeito do texto.', 'The monster rolls; the target doesn\'t save. The app gives the degree, and you apply the effect in the text.')}
                    </Typography>}
                    {effect && !(check && feed) && <>
                        <Choice label={tr('Salvaguarda', 'Save')} value={key} options={SAVES} onChange={setSaveKey} />
                        {key && <TextField size="small" label={tr('CD', 'DC')} value={dcNow} error={!dc} inputMode="numeric" sx={{ width: 96 }}
                            onChange={e => setDcText(e.target.value.trim())} />}
                        {read ? <Stack spacing={0.75}>
                            {read.length > 1 && <Stack direction="row" sx={{ flexWrap: 'wrap', gap: 0.75 }}>
                                {read.map((d, i) => <Chip key={i} label={`${d.formula} ${damageTypeLabel(d.type).toLowerCase()}`} onClick={() => setTyped(d)}
                                    color={d.formula === hand.formula && d.type === hand.type ? 'primary' : 'default'} />)}
                            </Stack>}
                            <Stack direction="row" spacing={1}>
                                <TextField size="small" label={tr('Dano a rolar', 'Damage to roll')} placeholder="4d6" value={hand.formula} sx={{ flex: 1, minWidth: 0 }}
                                    error={!!hand.formula.trim() && !byHand} inputProps={{ maxLength: 12 }} onChange={e => setTyped({ ...hand, formula: e.target.value })} />
                                <TextField select size="small" label={tr('Tipo', 'Type')} value={hand.type} sx={{ flex: 1, minWidth: 0 }}
                                    onChange={e => setTyped({ ...hand, type: e.target.value as DamageType })}>
                                    {DAMAGE_TYPES.map(t => <MenuItem key={t} value={t}>{damageTypeLabel(t)}</MenuItem>)}
                                </TextField>
                            </Stack>
                            <Typography variant="caption">
                                {tr('Confira o texto da magia. Com salvaguarda: metade no sucesso, dobro na falha crítica. Vazio: só o efeito.',
                                    'Check the spell text. With a save: half on a success, double on a critical failure. Empty: effect only.')}
                            </Typography>
                        </Stack> : effect.manual && <Typography variant="caption">
                            {tr('O app não leu todo o dano deste texto: aplique pelo dano manual.', 'The app couldn\'t read all the damage in this text: apply it with manual damage.')}
                        </Typography>}
                    </>}

                    {guide && <GuideChoice guide={guide} value={guideMode} onChange={setGuideMode} />}

                    <Stack spacing={0.75}>
                        <TargetGrid targets={targets} selected={single ? [] : picked} instant={single} chain={cast?.chain || area}
                            label={single ? (helps ? tr('Toque para conjurar em', 'Tap to cast on') : effect && !cast && !rolls && !comboStrike ? tr('Toque para anunciar', 'Tap to announce') : tr('Toque para rolar', 'Tap to roll'))
                                : area ? tr('Alvos: o primeiro leva o Golpe, todos fazem a salvaguarda', 'Targets: the first takes the Strike, all of them save')
                                    : cast?.chain ? tr('Alvos, na ordem dos saltos', 'Targets, in jump order') : tr('Alvos', 'Targets')}
                            disabled={!ready || (!!effect && !!key && !dc)}
                            onPick={id => single ? run([id]) : setPicked(prev => prev.includes(id) ? prev.filter(v => v !== id) : [...prev, id])} />
                        {!helps && !others && actions.targets.some(t => heals ? t.foe === cures : !t.foe && !t.self) && <Button size="small" onClick={() => setOthers(true)}>
                            {tr('Mostrar os outros combatentes', 'Show the other combatants')}
                        </Button>}
                        {excess && <Typography variant="caption" color="error">{tr(`Até ${max} alvo(s) por rolagem.`, `Up to ${max} target(s) per roll.`)}</Typography>}
                    </Stack>
                </Stack>
            </DialogContent>
            <DialogActions sx={{ flexWrap: 'wrap', gap: 0.5, borderTop: '1px solid ' + gold.main + '55' }}>
                <Button color="inherit" onClick={onClose}>{tr('Cancelar', 'Cancel')}</Button>
                {effect && <Button onClick={() => { actions.effect([], effect); onClose() }}>{tr('Só anunciar', 'Just announce')}</Button>}
                {!single && <Button variant="contained" disabled={!ready || !picked.length || excess || (!!effect && !!key && !dc)} onClick={() => run(picked)}>
                    {helps ? tr('Conjurar', 'Cast') : effect && !cast && !rolls && !comboStrike ? tr('Anunciar', 'Announce') : tr('Rolar', 'Roll')} · {picked.length}
                </Button>}
            </DialogActions>
        </Dialog>
    )
}
