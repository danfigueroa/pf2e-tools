import { answerCombatSave, useCombatSaves } from '../../../services/combatSaves'
import type { DamageProposal } from '../monsterAttack'
import { Button, MenuItem, Stack, TextField, Typography } from '@mui/material'
import { useState } from 'react'
import { useTableRolls } from '../../../services/rolls'
import { locale, tr } from '../../../i18n'
import { SAVES, type SaveKey } from '../../character-viewer/checks'
import { OUTCOME_LABELS } from '../damage'
import { adjustSaveDegree, defenderUpgrades } from '../saveUpgrades'
import { armorClass, coverSave, recentDamage, degreeOfSuccess, strikeDamage, type Cover, type Degree } from '../resolution'
import type { CombatantView } from '../types'

const COVERS: Array<{ value: Cover; label: string }> = [
    { value: 0, label: tr('Sem cobertura', 'No cover') },
    { value: 1, label: tr('Parcial (+1 na CA)', 'Lesser (+1 to AC)') },
    { value: 2, label: tr('Padrão (+2)', 'Standard (+2)') },
    { value: 4, label: tr('Maior (+4)', 'Greater (+4)') },
]

type Mode = 'choose' | 'direct' | 'strike' | SaveKey
type Check = { die?: string; bonus?: string; override?: Degree; cover?: Cover }
const integer = (value: string) => /^[+-]?\d+$/.test(value) ? Number(value) : NaN

function field(label: string, value: string, change: (v: string) => void, signed = false) {
    return <TextField fullWidth size="small" label={label} value={value}
        inputProps={{ inputMode: signed ? 'text' : 'numeric' }}
        onChange={e => {
            const next = e.target.value
            if ((signed ? /^[+-]?\d{0,4}$/ : /^\d{0,6}$/).test(next)) change(next)
        }} />
}

export function useTargetChecks(targets: CombatantView[], setAmount: (v: string) => void, proposal?: DamageProposal) {
    const [mode, setMode] = useState<Mode>(proposal?.check ? 'strike' : proposal && proposal.damage?.basic ? proposal.targeting?.save ?? 'choose' : 'direct')
    const [checks, setChecks] = useState<Record<string, Check>>(() =>
        proposal?.check && targets.length === 1 ? {
            [targets[0].combatant.id]: { die: String(proposal.check.d20), bonus: String(proposal.check.mod),
                cover: proposal.targeting?.covers?.[0] },
        } : {})
    const [dc, setDc] = useState(proposal?.targeting?.dc ? String(proposal.targeting.dc) : '')
    const [crit, setCrit] = useState(proposal?.damage?.crit ? String(proposal.damage.crit.total) : '')
    const { rolls } = useTableRolls()
    const [source, setSource] = useState('')
    const remote = useCombatSaves(undefined, proposal?.targeting?.dc && proposal.targeting.save
        && targets.some(v => v.combatant.kind === 'pc') ? proposal.id : undefined)
    const [taking, setTaking] = useState(false)
    const [failed, setFailed] = useState(false)
    const manual = mode === 'direct'
    const attack = mode === 'strike'

    function select(next: Mode) {
        setSource('')
        setMode(next)
        setChecks({})
        setDc('')
        setCrit('')
    }

    function roll() {
        setSource('')
        setChecks(Object.fromEntries(targets.filter(t =>
            !remote?.some(r => r.target_id === t.combatant.id)).map(({ combatant }) => [combatant.id, {
            bonus: checks[combatant.id]?.bonus,
            cover: checks[combatant.id]?.cover,
            die: String(1 + Math.floor(Math.random() * 20)),
        }])))
    }

    const candidates = manual || proposal ? [] : recentDamage(rolls.filter(r => !r.targeting), attack, Date.now())
    const controls = <Stack spacing={1.5} mb={2}>
        <TextField select disabled={!!remote?.length} size="small" label={tr('Resolução', 'Resolution')} value={mode}
            onChange={e => select(e.target.value as Mode)}>
            {mode === 'choose' && <MenuItem disabled value="choose">{tr('Escolha a salvaguarda', 'Choose a save')}</MenuItem>}
            <MenuItem value="direct">{tr('Dano manual', 'Manual damage')}</MenuItem>
            <MenuItem disabled={targets.length !== 1} value="strike">{tr('Ataque contra CA · 1 alvo', 'Attack vs. AC · 1 target')}</MenuItem>
            {SAVES.map(({ key, label }) => <MenuItem key={key} value={key}>
                {tr(`Salvaguarda básica · ${label}`, `Basic save · ${label}`)}
            </MenuItem>)}
        </TextField>
        {!manual && mode !== 'choose' && <>
            {candidates.length > 0 && <TextField select size="small" value=""
                label={tr('Copiar rolagem recente', 'Copy recent roll')}
                onChange={e => {
                    const item = candidates.find(r => r.id === e.target.value)
                    if (!item || !targets.length) return
                    setAmount(String(item.damage.total))
                    setSource([item.by, item.title, item.damage.parts[0].label].join(' · '))
                    setCrit(item.damage.crit ? String(item.damage.crit.total) : '')
                    setChecks(item.check ? { [targets[0].combatant.id]: {
                        die: String(item.check.d20), bonus: String(item.check.mod),
                    } } : {})
                    setDc('')
                }}>
                {candidates.map(r => <MenuItem key={r.id} value={r.id} sx={{ whiteSpace: 'normal', overflowWrap: 'anywhere' }}>
                    {new Date(r.at).toLocaleTimeString(locale)} · {r.by} · {r.title} · {r.damage.total}
                </MenuItem>)}
            </TextField>}
            {source && <Typography variant="body2" sx={{ overflowWrap: 'anywhere' }}>
                {source} · {tr('Confira o tipo de dano acima.', 'Check the damage type above.')}
            </Typography>}
            <Typography variant="caption">
                {tr('Confira bônus situacionais, reações e efeitos especiais antes de aplicar.',
                    'Check situational bonuses, reactions and special effects before applying.')}
            </Typography>
            {attack ? field(tr('Dano crítico (padrão ×2)', 'Critical damage (default ×2)'), crit, setCrit)
                : field(tr('CD da salvaguarda', 'Save DC'), dc, v => { setDc(v); setChecks(prev =>
                    Object.fromEntries(Object.entries(prev).map(([id, c]) => [id, { ...c, override: undefined }]))) })}
            {remote === undefined && <Typography>{tr('Consultando salvaguardas…', 'Checking saves…')}</Typography>}
            {(failed || remote === null) && <Typography color="error">
                {tr('Não foi possível confirmar a salvaguarda. Confira com o jogador.', 'Could not confirm the save. Check with the player.')}
            </Typography>}
            {/* A rolagem da ficha já traz o d20: sortear outro por cima trocaria o resultado do jogador. */}
            {!(attack && proposal?.check) && targets.some(t => !remote?.some(r => r.target_id === t.combatant.id)) &&
                <Button variant="outlined" onClick={roll} disabled={remote === undefined}>
                    {attack ? tr('Rolar ataque', 'Roll attack') : remote?.length
                        ? tr('Rolar pelos monstros', 'Roll for monsters') : tr('Rolar salvaguardas', 'Roll saves')}
                </Button>}
        </>}
    </Stack>

    function resolve(view: CombatantView, amount: number) {
        if (mode === 'direct') return null
        if (mode === 'choose') return { ready: false, fields: null, amount: 0, outcome: 'none' as const }
        const id = view.combatant.id
        const check = checks[id] ?? {}
        const base = mode === 'strike' ? undefined : view.combatant.saves?.[mode]
        const modifier = base == null || mode === 'strike' ? '' : String(base + view.mods.total[mode])
        const request = remote?.find(r => r.target_id === id)
        const bonus = request?.response ? String(request.response.bonus) : check.bonus ?? modifier
        const die = request ? request.response?.die ?? NaN : integer(check.die ?? '')
        // A resposta do jogador já traz a cobertura que ele escolheu na ficha.
        const cover = request?.response ? 0 : check.cover ?? 0
        const shelter = attack ? 0 : coverSave(cover, mode)
        const total = die + integer(bonus) + shelter
        const difficulty = attack ? armorClass(view, cover) : integer(dc)
        const rolled = degreeOfSuccess(die, total, difficulty)
        // Evasion, Juggernaut, Resolve…: o grau depois das características do defensor (o mesmo do automático).
        const adjusted = rolled && !attack ? adjustSaveDegree(rolled, mode as SaveKey,
            defenderUpgrades(view.combatant), view.combatant.kind === 'pc') : null
        const calculated = adjusted?.degree ?? rolled
        const degree = calculated && (check.override ?? calculated)
        const update = (patch: Check) => setChecks(prev => ({ ...prev, [id]: { ...prev[id], override: undefined, ...patch } }))
        const defense = attack ? tr('CA', 'AC') : tr('CD', 'DC')
        const fields = <Stack spacing={1.25} mt={1.5}>
            {!request?.response && <Stack direction="row" spacing={1}>
                {!request && field('d20', check.die ?? '', die => update({ die }))}
                {field(tr('Bônus total', 'Total modifier'), bonus, bonus => update({ bonus }), true)}
            </Stack>}
            {(attack || mode === 'reflex') && !request?.response && <TextField select size="small" label={tr('Cobertura do alvo', 'Target\'s cover')} value={cover}
                onChange={e => update({ cover: Number(e.target.value) as Cover })}>
                {COVERS.filter(c => attack || c.value !== 1).map(c => <MenuItem key={c.value} value={c.value}>{c.label}</MenuItem>)}
            </TextField>}
            {request && !request.response && <Button variant="outlined"
                disabled={taking || !Number.isFinite(integer(bonus)) || Math.abs(integer(bonus)) > 999}
                onClick={async () => {
                    setTaking(true)
                    setFailed(!await answerCombatSave(request, integer(bonus) + shelter))
                    setTaking(false)
                }}>
                {tr('Aguardando jogador · Assumir e rolar', 'Waiting for player · Take over and roll')}
            </Button>}
            {calculated ? <>
                <Typography variant="body2">
                    {die} {Number(bonus) < 0 ? '−' : '+'} {Math.abs(Number(bonus))}{shelter > 0 && ` + ${shelter} (${tr('cobertura', 'cover')})`} = <strong>{total}</strong> vs. {defense} {difficulty} · {OUTCOME_LABELS[calculated]}
                    {adjusted?.feature && !adjusted.review && ` (${adjusted.feature})`}
                </Typography>
                {adjusted?.review && <Typography variant="caption" color="warning.main">
                    {adjusted.review === 'features'
                        ? tr('Personagem adicionado antes da leitura de Evasão e afins: confira o grau ou readicione.', 'Character added before Evasion and similar features were read: check the degree or add them again.')
                        : tr(`${adjusted.review} muda esta salvaguarda: confira o grau e o dano.`, `${adjusted.review} changes this save: check the degree and damage.`)}
                </Typography>}
                <TextField select size="small" label={tr('Ajustar grau', 'Adjust degree')} value={check.override ?? ''}
                    SelectProps={{ displayEmpty: true }} InputLabelProps={{ shrink: true }}
                    onChange={e => update({ override: (e.target.value || undefined) as Degree | undefined })}>
                    <MenuItem value="">{tr('Usar cálculo', 'Use calculated result')}</MenuItem>
                    {(['critFail', 'fail', 'success', 'critSuccess'] as const).map(d =>
                        <MenuItem key={d} value={d}>{OUTCOME_LABELS[d]}</MenuItem>)}
                </TextField>
            </> : <Typography variant="caption">
                {tr('Informe o d20 (1–20), o bônus e a defesa.', 'Enter the d20 (1–20), modifier and defense.')} {defense} {Number.isFinite(difficulty) ? difficulty : '—'}
            </Typography>}
            {view.combatant.defenseNotes?.length ? <Typography variant="caption">{view.combatant.defenseNotes.join(' · ')}</Typography> : null}
        </Stack>
        return {
            ready: remote !== undefined && !!degree && (!attack || targets.length === 1),
            fields,
            amount: !degree ? 0 : attack ? strikeDamage(degree, amount, crit ? Number(crit) : undefined) : amount,
            outcome: !attack && degree ? degree : 'none' as const,
            degree: degree || undefined,
        }
    }
    return { manual, attack, controls, resolve, reset: () => select('direct') }
}
