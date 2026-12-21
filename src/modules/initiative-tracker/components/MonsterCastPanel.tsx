import { useEffect, useMemo, useState } from 'react'
import { Button, Chip, MenuItem, Stack, TextField, Typography } from '@mui/material'
import type { SpellDescription } from '../../../pathbuilder/types'
import { fetchSpellDescription } from '../../../services/descriptions'
import { tr } from '../../../i18n'
import { actionRange } from '../../character-viewer/actionVariants'
import { componentLabel } from '../../character-viewer/heightening'
import type { ScaledMonster } from '../../monster-scaler/types'
import type { MonsterActions } from '../monsterAttack'
import { damageTypeLabel, type DamageType } from '../defenses'
import { damageTypes, missileCount, monsterAbilityCasts, monsterSpellCast, monsterSpells, spellParts, type MonsterCast, type MonsterSpell } from '../monsterCast'

type Option = { key: string; label: string; ability?: MonsterCast; spell?: MonsterSpell }

/** Magia ou habilidade do monstro contra alvos do encontro. Só o mestre vê; a rolagem abre no diálogo de dano. */
export default function MonsterCastPanel({ monster, actions }: { monster: ScaledMonster; actions: MonsterActions }) {
    const options = useMemo<Option[]>(() => [
        ...monster.abilities.flatMap((a, i) => monsterAbilityCasts(a).map((ability, j, all) => ({
            key: `a${i}.${j}`, label: all.length > 1 ? `${a.name} · ${ability.notes[0]}` : a.name, ability,
        }))),
        ...monsterSpells(monster.spellcasting).map((spell, i) => ({ key: `s${i}`, label: `${spell.name} · rank ${spell.rank}`, spell })),
    ], [monster])
    const [key, setKey] = useState('')
    const [text, setText] = useState<{ name: string; spell: SpellDescription | null }>()
    const [nActions, setActions] = useState<number | null>(null)
    const [parts, setParts] = useState<Set<number> | null>(null)
    const [missiles, setMissiles] = useState<number | null>(null)
    const [type, setType] = useState<DamageType>()
    const [picked, setPicked] = useState<string[]>([])
    const option = options.find(o => o.key === key)
    const name = option?.spell?.name
    useEffect(() => {
        if (!name) return
        let cancelled = false
        void fetchSpellDescription(name).catch(() => null).then(spell => { if (!cancelled) setText({ name, spell }) })
        return () => { cancelled = true }
    }, [name])
    if (!options.length) return null

    const loaded = text?.name === name ? text : undefined
    const range = loaded?.spell ? actionRange(loaded.spell.actions) : null
    const used = range ? nActions ?? range.min : null
    const list = option?.spell && loaded?.spell ? spellParts(option.spell, loaded.spell, used) : null
    const on = parts ?? list?.on ?? new Set<number>()
    const count = option?.spell ? missileCount(option.spell, used) : 0
    const shots = Math.min(missiles ?? count, count)
    const types = list ? damageTypes(list.all.filter(c => on.has(c.id))) : option?.ability?.choices ?? []
    const ability = option?.ability && { ...option.ability, type: types.find(t => t === type) ?? option.ability.type }
    const cast = ability ?? (option?.spell && loaded?.spell ? monsterSpellCast(option.spell, loaded.spell, used, on, shots, type) : null)
    const ids = picked.filter(id => actions.targets.some(t => t.id === id))
    const excess = !!cast && cast.maxTargets !== null && ids.length > cast.maxTargets
    const nameOf = (id: string) => actions.targets.find(t => t.id === id)?.name

    return <Stack spacing={1} sx={{ py: 1 }}>
        <TextField select size="small" label={tr('Magia ou habilidade', 'Spell or ability')} value={option ? key : ''}
            onChange={e => { setKey(e.target.value); setActions(null); setParts(null); setMissiles(null); setType(undefined) }}>
            {options.map(o => <MenuItem key={o.key} value={o.key} sx={{ whiteSpace: 'normal', overflowWrap: 'anywhere' }}>{o.label}</MenuItem>)}
        </TextField>
        {option?.spell && !loaded && <Typography variant="caption">{tr('Carregando a magia…', 'Loading the spell…')}</Typography>}
        {range && <TextField select size="small" label={tr('Ações gastas', 'Actions spent')} value={used}
            onChange={e => { setActions(Number(e.target.value)); setParts(null); setMissiles(null) }}>
            {Array.from({ length: range.max - range.min + 1 }, (_, i) => range.min + i).map(n => <MenuItem key={n} value={n}>{n}</MenuItem>)}
        </TextField>}
        {count > 1 && <TextField select size="small" label={tr('Projéteis neste alvo', 'Missiles at this target')} value={shots}
            helperText={tr('Role de novo para os que vão a outro alvo.', 'Roll again for those going to another target.')}
            onChange={e => setMissiles(Number(e.target.value))}>
            {Array.from({ length: count }, (_, i) => i + 1).map(n => <MenuItem key={n} value={n}>{n}</MenuItem>)}
        </TextField>}
        {list && list.all.length > 1 && <Stack direction="row" sx={{ flexWrap: 'wrap', gap: 0.75 }}>
            {list.all.map(c => <Chip key={c.id} label={componentLabel(c)} disabled={c.uncertain || c.persistent}
                color={on.has(c.id) ? 'primary' : 'default'} variant={on.has(c.id) ? 'filled' : 'outlined'} aria-pressed={on.has(c.id)}
                onClick={() => { const next = new Set(on); if (!next.delete(c.id)) next.add(c.id); setParts(next) }} />)}
        </Stack>}
        {cast && types.length > 1 && <TextField select size="small" label={tr('Tipo de dano', 'Damage type')} value={types.find(t => t === type) ?? types[0]}
            onChange={e => setType(types.find(t => t === e.target.value))}>
            {types.map(t => <MenuItem key={t} value={t}>{damageTypeLabel(t)}</MenuItem>)}
        </TextField>}
        {option && (cast || loaded) && (cast ? <Typography variant="caption" sx={{ overflowWrap: 'anywhere' }}>
            {cast.types ? cast.formulas.map((f, i) => `${f} ${damageTypeLabel(cast.types![i]).toLowerCase()}`).join(' + ')
                : `${cast.formulas.join(' + ')} ${damageTypeLabel(cast.type).toLowerCase()}`}
            {cast.save && ` · ${tr('CD', 'DC')} ${cast.save.dc} ${{ fortitude: 'Fortitude', reflex: tr('Reflexos', 'Reflex'), will: tr('Vontade', 'Will') }[cast.save.key]}`}
            {cast.attack !== undefined && ` · ${tr('ataque', 'attack')} ${cast.attack >= 0 ? '+' : ''}${cast.attack}`}
            {cast.notes.length > 0 && ` · ${cast.notes.join(' · ')}`}
        </Typography> : <Typography variant="caption">
            {loaded && !loaded.spell ? tr('Não foi possível carregar a magia. Use o dano manual.', 'Couldn\'t load the spell. Use manual damage.')
                : tr('Esta magia não causa dano direto, tem um tipo de dano sem equivalente ou não tem um teste único. Use o dano manual.', 'This spell deals no direct damage, has a damage type with no equivalent or has no single check. Use manual damage.')}
        </Typography>)}
        <TextField select size="small" label={tr('Alvos', 'Targets')} value={ids} error={excess}
            SelectProps={{ multiple: true, renderValue: () => ids.map(nameOf).join(cast?.chain ? ' → ' : ', ') }}
            helperText={excess ? tr(`Até ${cast!.maxTargets} alvo(s) por rolagem.`, `Up to ${cast!.maxTargets} target(s) per roll.`)
                : cast?.chain ? tr('Escolha na ordem dos saltos.', 'Choose in jump order.') : undefined}
            onChange={e => { const v: unknown = e.target.value; setPicked(Array.isArray(v) ? v : []) }}>
            {actions.targets.map(t => <MenuItem key={t.id} value={t.id} sx={{ whiteSpace: 'normal', overflowWrap: 'anywhere' }}>{t.name}</MenuItem>)}
        </TextField>
        <Button variant="outlined" disabled={!cast || !ids.length || excess} onClick={() => cast && actions.cast(ids, cast)}>
            {tr('Rolar para a mesa', 'Roll for the table')}
        </Button>
    </Stack>
}
