// O que abre ao clicar num golpe, magia ou habilidade da ficha do monstro. O caminho curto é um toque: escolher o alvo já
// rola quando só cabe um. O resto (penalidade, ações, tipo, salvaguarda) já vem preenchido e só se mexe quando muda.

import { useEffect, useMemo, useState } from 'react'
import { Button, Chip, Dialog, DialogActions, DialogContent, DialogTitle, MenuItem, Stack, TextField, Typography } from '@mui/material'
import type { SpellDescription } from '../../../pathbuilder/types'
import { fetchSpellDescription } from '../../../services/descriptions'
import { spellTargetRule } from '../../../dice/spellRules'
import { tr } from '../../../i18n'
import { actionRange } from '../../character-viewer/actionVariants'
import type { ConditionModifiers } from '../../character-viewer/conditions'
import { componentLabel } from '../../character-viewer/heightening'
import type { MonsterUse } from '../../monster-scaler/components/MonsterStatBlock'
import { mapPenalty, strikeModifiers, strikeRiders, type MonsterActions, type MonsterEffect } from '../monsterAttack'
import { damageTypeLabel, type DamageType } from '../defenses'
import type { Cover } from '../resolution'
import { damageTypes, missileCount, monsterAbilityCasts, monsterAbilityEffect, monsterSpell, monsterSpellCast, monsterSpellEffect, spellParts, type MonsterCast } from '../monsterCast'

type Save = NonNullable<MonsterEffect['save']>['key']
const SAVES: Array<[Save | '', string]> = [
    ['', tr('Nenhuma', 'None')], ['fortitude', 'Fortitude'], ['reflex', tr('Reflexos', 'Reflex')], ['will', tr('Vontade', 'Will')],
]
const signed = (n: number) => (n >= 0 ? `+${n}` : `−${-n}`)

interface Props {
    use: MonsterUse
    /** Nível do monstro: limite do traço incapacitation nas habilidades. */
    level: number
    mods?: Pick<ConditionModifiers, 'total'>
    actions: MonsterActions
    last: string[]
    onLast: (ids: string[]) => void
    onClose: () => void
}

/** Uma escolha entre poucas opções, em chips: um toque, sem abrir menu. */
const Choice = <T extends string | number>({ label, value, options, onChange }: { label: string; value: T; options: Array<[T, string]>; onChange: (v: T) => void }) => (
    <Stack spacing={0.5} role="group" aria-label={label}>
        <Typography variant="caption">{label}</Typography>
        <Stack direction="row" sx={{ flexWrap: 'wrap', gap: 0.75 }}>
            {options.map(([v, text]) => <Chip key={v} label={text} aria-pressed={v === value} color={v === value ? 'primary' : 'default'}
                variant={v === value ? 'filled' : 'outlined'} onClick={() => onChange(v)} />)}
        </Stack>
    </Stack>
)

export default function MonsterUseDialog({ use, level, mods, actions, last, onLast, onClose }: Props) {
    const spell = useMemo(() => use.kind === 'spell' ? monsterSpell(use.block, use.group, use.name) : null, [use])
    const [text, setText] = useState<SpellDescription | null>()
    useEffect(() => {
        if (!spell) return
        let cancelled = false
        void fetchSpellDescription(spell.name).catch(() => null).then(found => { if (!cancelled) setText(found) })
        return () => { cancelled = true }
    }, [spell])
    const loading = !!spell && text === undefined

    const [map, setMap] = useState(0)
    const [cover, setCover] = useState<Cover>(0)
    const [nActions, setActions] = useState<number | null>(null)
    const [parts, setParts] = useState<Set<number> | null>(null)
    const [missiles, setMissiles] = useState<number | null>(null)
    const [type, setType] = useState<DamageType>()
    const [variant, setVariant] = useState(0)
    const [saveKey, setSaveKey] = useState<Save | '' | null>(null)
    const [dcText, setDcText] = useState<string | null>(null)
    const [others, setOthers] = useState(false)
    const [picked, setPicked] = useState(() => last.filter(id => actions.targets.some(t => t.id === id && t.foe)))

    const range = text ? actionRange(text.actions) : null
    const used = range ? nActions ?? range.min : null
    const list = spell && text ? spellParts(spell, text, used) : null
    const on = parts ?? list?.on ?? new Set<number>()
    const count = spell && text ? missileCount(spell, used) : 0
    const shots = Math.min(missiles ?? count, count)
    const abilityCasts = useMemo(() => use.kind === 'ability' ? monsterAbilityCasts(use.ability) : [], [use])
    const ability = abilityCasts[variant]
    const types = list ? damageTypes(list.all.filter(c => on.has(c.id))) : ability?.choices ?? []
    const cast: MonsterCast | null = ability ? { ...ability, type: types.find(t => t === type) ?? ability.type }
        : spell && text ? monsterSpellCast(spell, text, used, on, shots, type) : null

    // Sem dano que o app saiba repartir: só a salvaguarda (sugerida pelo texto, o mestre troca) ou só o anúncio.
    const suggested: MonsterEffect | null = use.kind === 'strike' || cast ? null
        : use.kind === 'ability' ? monsterAbilityEffect(use.ability, level) : spell && !loading ? monsterSpellEffect(spell, text ?? null) : null
    const key = saveKey ?? suggested?.save?.key ?? ''
    const dcNow = dcText ?? String(suggested?.save?.dc ?? spell?.dc ?? '')
    const dc = /^\d{1,3}$/.test(dcNow) ? Number(dcNow) : 0
    const effect: MonsterEffect | null = suggested && { ...suggested, save: key && dc > 0 ? { key, dc } : undefined }

    const max = use.kind === 'strike' ? 1 : cast ? cast.maxTargets : spell ? spellTargetRule(spell.name, spell.rank)?.max ?? null : null
    const single = max === 1
    const ready = use.kind === 'strike' || !!cast || !!effect
    const run = (ids: string[]) => {
        if (!ready) return
        if (use.kind === 'strike') actions.attack(ids[0], use.strike, map, cover)
        else if (cast) actions.cast(ids, cast)
        else actions.effect(ids, effect!)
        if (ids.length) onLast(ids)
        onClose()
    }
    const excess = max !== null && picked.length > max
    const targets = actions.targets.filter(t => t.foe || others || picked.includes(t.id))

    const title = use.kind === 'strike' ? use.strike.name : use.kind === 'spell' ? use.name : use.ability.name
    const summary = use.kind === 'strike'
        ? `${signed(use.strike.bonus + mapPenalty(use.strike, map) + strikeModifiers(use.strike, mods).attack)} · ${[use.strike.damageFormula, ...strikeRiders(use.strike.damage?.riders).parts.map(p => p.formula)].join(' + ')}`
        : cast ? [
            cast.types ? cast.formulas.map((f, i) => `${f} ${damageTypeLabel(cast.types![i]).toLowerCase()}`).join(' + ') : `${cast.formulas.join(' + ')} ${damageTypeLabel(cast.type).toLowerCase()}`,
            cast.save && `${tr('CD', 'DC')} ${cast.save.dc} ${SAVES.find(([k]) => k === cast.save!.key)![1]}`,
            cast.attack !== undefined && `${tr('ataque', 'attack')} ${signed(cast.attack)}`, ...cast.notes,
        ].filter(Boolean).join(' · ') : suggested?.notes.join(' · ')
    const isPick = <T,>(list: T[]) => list.length > 1

    return (
        <Dialog open onClose={onClose} fullWidth maxWidth="xs">
            <DialogTitle sx={{ fontWeight: 700, pb: 0.5, overflowWrap: 'anywhere', '&::first-letter': { textTransform: 'uppercase' } }}>{title}</DialogTitle>
            <DialogContent>
                <Stack spacing={1.5}>
                    <Typography variant="body2" sx={{ overflowWrap: 'anywhere' }}>{loading ? tr('Carregando a magia…', 'Loading the spell…') : summary}</Typography>

                    {use.kind === 'strike' && <>
                        <Choice label={tr('Ataque', 'Attack')} value={map} onChange={setMap}
                            options={[0, 1, 2].map(n => [n, `${tr(`${n + 1}º`, ['1st', '2nd', '3rd'][n])}${n ? ` (−${-mapPenalty(use.strike, n)})` : ''}`])} />
                        <Choice<Cover> label={tr('Cobertura do alvo', 'Target\'s cover')} value={cover} onChange={setCover}
                            options={[[0, tr('Nenhuma', 'None')], [1, tr('Parcial +1', 'Lesser +1')], [2, tr('Padrão +2', 'Standard +2')], [4, tr('Maior +4', 'Greater +4')]]} />
                    </>}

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
                    {cast && list && isPick(list.all) && <Stack direction="row" sx={{ flexWrap: 'wrap', gap: 0.75 }}>
                        {list.all.map(c => <Chip key={c.id} label={componentLabel(c)} disabled={c.uncertain || c.persistent}
                            color={on.has(c.id) ? 'primary' : 'default'} variant={on.has(c.id) ? 'filled' : 'outlined'} aria-pressed={on.has(c.id)}
                            onClick={() => { const next = new Set(on); if (!next.delete(c.id)) next.add(c.id); setParts(next) }} />)}
                    </Stack>}
                    {cast && isPick(types) && <Choice label={tr('Tipo de dano', 'Damage type')} value={types.find(t => t === type) ?? types[0]}
                        onChange={setType} options={types.map(t => [t, damageTypeLabel(t)])} />}

                    {effect && <>
                        <Choice label={tr('Salvaguarda', 'Save')} value={key} options={SAVES} onChange={setSaveKey} />
                        {key && <TextField size="small" label={tr('CD', 'DC')} value={dcNow} error={!dc} inputMode="numeric" sx={{ width: 96 }}
                            onChange={e => setDcText(e.target.value.trim())} />}
                        {(list?.all.length ?? 0) > 0 && <Typography variant="caption">
                            {tr('O dano desta magia não segue a salvaguarda básica: aplique pelo dano manual.', 'This spell\'s damage doesn\'t follow a basic save: apply it with manual damage.')}
                        </Typography>}
                    </>}

                    <Stack spacing={0.75}>
                        <Typography variant="caption">
                            {single ? tr('Toque no alvo para rolar', 'Tap the target to roll')
                                : cast?.chain ? tr('Alvos, na ordem dos saltos', 'Targets, in jump order') : tr('Alvos', 'Targets')}
                        </Typography>
                        {targets.map(t => {
                            const at = single ? -1 : picked.indexOf(t.id)
                            return <Button key={t.id} fullWidth disabled={!ready || (!!effect && !!key && !dc)} variant={at >= 0 ? 'contained' : 'outlined'} aria-pressed={single ? undefined : at >= 0}
                                sx={{ justifyContent: 'flex-start', textAlign: 'left', overflowWrap: 'anywhere', textTransform: 'none' }}
                                onClick={() => single ? run([t.id]) : setPicked(prev => prev.includes(t.id) ? prev.filter(id => id !== t.id) : [...prev, t.id])}>
                                {at >= 0 && cast?.chain ? `${at + 1}. ` : ''}{t.name}
                            </Button>
                        })}
                        {!others && actions.targets.some(t => !t.foe) && <Button size="small" onClick={() => setOthers(true)}>
                            {tr('Mostrar os outros combatentes', 'Show the other combatants')}
                        </Button>}
                        {excess && <Typography variant="caption" color="error">{tr(`Até ${max} alvo(s) por rolagem.`, `Up to ${max} target(s) per roll.`)}</Typography>}
                    </Stack>
                </Stack>
            </DialogContent>
            <DialogActions sx={{ flexWrap: 'wrap', gap: 0.5 }}>
                <Button color="inherit" onClick={onClose}>{tr('Cancelar', 'Cancel')}</Button>
                {effect && <Button onClick={() => run([])}>{tr('Só anunciar', 'Just announce')}</Button>}
                {!single && <Button variant="contained" disabled={!ready || !picked.length || excess || (!!effect && !!key && !dc)} onClick={() => run(picked)}>
                    {effect && !effect.save ? tr('Anunciar', 'Announce') : tr('Rolar', 'Roll')}
                </Button>}
            </DialogActions>
        </Dialog>
    )
}
