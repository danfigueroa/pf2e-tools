// A ficha completa do monstro, aberta dentro do cartão do combate.
//
// O mestre já escolheu esta criatura na AON; abrir outra aba no meio do turno
// para reler um Golpe ou uma habilidade é o tipo de ida e volta que o
// gerenciador existe para evitar.
//
// **Nada é reescrito**: a ficha vem de `/api/creature?name=` pelo mesmo cliente
// do escalar monstro (`fetchMonster`, com cache em memória) e é desenhada pelo
// mesmo `MonsterStatBlock` — como o catálogo de condições e o `ConditionsDialog`
// vieram inteiros do character-viewer.
//
// **Busca sob demanda, ao abrir.** A ficha completa é grande e o encontro mora
// no `localStorage`; guardá-la lá seria uma segunda cópia capaz de divergir da
// AON, pela mesma razão que `pcFromBuild` não guarda o `BuildInfo` inteiro. O
// componente só existe enquanto aberto, e reabrir bate no cache — instantâneo.

import { mapPenalty, rollableStrike, strikeModifiers, strikeRiders, type MonsterActions } from '../monsterAttack'
import type { Cover } from '../resolution'
import type { ConditionModifiers } from '../../character-viewer/conditions'
import { lazy, Suspense, useEffect, useState } from 'react'
import { Alert, Box, Button, MenuItem, TextField, CircularProgress, Stack, Typography } from '@mui/material'
import { OpenInNew as LinkIcon } from '@mui/icons-material'
import { ink } from '../../../theme'
import { fetchMonster } from '../../../services/monster'
import { scaleMonster } from '../../monster-scaler/scaling'
import { MonsterStatBlock } from '../../monster-scaler/components/MonsterStatBlock'
import type { ScaledMonster } from '../../monster-scaler/types'
import type { NpcCombatant } from '../types'
import { tr } from '../../../i18n'

// O leitor de magias (elevação, ações variáveis) só desce quando o mestre abre a ficha de um monstro em combate.
const signed = (n: number) => (n >= 0 ? `+${n}` : `−${-n}`)
const MonsterCastPanel = lazy(() => import('./MonsterCastPanel'))

interface Props {
    actions?: MonsterActions
    npc: NpcCombatant
    /** Nome na AON, já resolvido por `aonNameOf`. */
    aonName: string
    /** Há condição ativa mexendo nos números? Ver o aviso lá embaixo. */
    modified: boolean
    mods?: Pick<ConditionModifiers, 'total'>
}

export function CombatantSheet({ npc, aonName, modified, mods, actions }: Props) {
    const [target, setTarget] = useState('')
    const [map, setMap] = useState(0)
    const [cover, setCover] = useState<Cover>(0)
    const [monster, setMonster] = useState<ScaledMonster | null>(null)
    const [failed, setFailed] = useState(false)

    // `npc.level` é o alvo, não o da AON: para um monstro comum os dois são
    // iguais e `scaleMonster` devolve a ficha original (a propriedade de
    // identidade que o check-scaling verifica); para um que veio do escalar
    // monstro, ele reproduz exatamente os números que estão no cartão.
    const { level, scaleOverrides, spellEdits } = npc

    useEffect(() => {
        let cancelled = false
        setFailed(false)
        void fetchMonster(aonName).then((detail) => {
            if (cancelled) return
            if (!detail) { setFailed(true); return }
            setMonster(scaleMonster(detail, level, scaleOverrides ?? {}, spellEdits ?? null))
        })
        return () => { cancelled = true }
    }, [aonName, level, scaleOverrides, spellEdits])

    if (failed) {
        return (
            <Alert
                severity="warning"
                sx={{ mt: 1 }}
                action={npc.aonUrl ? (
                    <Button size="small" href={npc.aonUrl} target="_blank" rel="noopener" startIcon={<LinkIcon />}>
                        {tr('Abrir na AON', 'Open on AON')}</Button>
                ) : undefined}
            >
                {tr('Não foi possível carregar a ficha de ', 'Couldn\'t load the sheet of ')}{aonName}.
            </Alert>
        )
    }

    if (!monster) {
        return (
            <Stack direction="row" alignItems="center" spacing={1} sx={{ mt: 1, py: 1 }}>
                <CircularProgress size={16} />
                <Typography variant="caption" sx={{ color: ink.secondary }}>
                    {tr('Carregando a ficha de ', 'Loading the sheet of ')}{aonName}…
                </Typography>
            </Stack>
        )
    }

    const strikes = monster.strikes.filter(rollableStrike)
    const chosen = actions?.targets.some(t => t.id === target) ? target : ''
    return (
        <Box sx={{ mt: 1 }}>
            {actions && strikes.length > 0 && <Stack spacing={1} sx={{ py: 1 }}>
                <TextField select size="small" label={tr('Alvo do golpe', 'Strike target')} value={chosen} onChange={e => setTarget(e.target.value)}>
                    {actions.targets.map(t => <MenuItem key={t.id} value={t.id}>{t.name}</MenuItem>)}
                </TextField>
                <TextField select size="small" label={tr('Penalidade de ataques múltiplos', 'Multiple attack penalty')} value={map} onChange={e => setMap(Number(e.target.value))}>
                    <MenuItem value={0}>{tr('1º ataque', '1st attack')}</MenuItem>
                    <MenuItem value={1}>{tr('2º ataque (−5, ágil −4)', '2nd attack (−5, agile −4)')}</MenuItem>
                    <MenuItem value={2}>{tr('3º ataque ou mais (−10, ágil −8)', '3rd attack or later (−10, agile −8)')}</MenuItem>
                </TextField>
                <TextField select size="small" label={tr('Cobertura do alvo', 'Target\'s cover')} value={cover} onChange={e => setCover(Number(e.target.value) as Cover)}>
                    <MenuItem value={0}>{tr('Sem cobertura', 'No cover')}</MenuItem>
                    <MenuItem value={1}>{tr('Parcial (+1 na CA)', 'Lesser (+1 to AC)')}</MenuItem>
                    <MenuItem value={2}>{tr('Padrão (+2 na CA)', 'Standard (+2 to AC)')}</MenuItem>
                    <MenuItem value={4}>{tr('Maior (+4 na CA)', 'Greater (+4 to AC)')}</MenuItem>
                </TextField>
                <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                    {strikes.map((strike, i) => <Button key={i} variant="outlined" disabled={!chosen}
                        onClick={() => { actions.attack(chosen, strike, map, cover); setCover(0) }}>
                        {tr('Rolar', 'Roll')} · {strike.name} {signed(strike.bonus + mapPenalty(strike, map) + strikeModifiers(strike, mods).attack)} · {[strike.damageFormula, ...strikeRiders(strike.damage?.riders).parts.map(p => p.formula)].join(' + ')}
                    </Button>)}
                </Box>
            </Stack>}
            {actions && <Suspense fallback={null}><MonsterCastPanel monster={monster} actions={actions} /></Suspense>}
            {/* A ficha é a REFERÊNCIA publicada, não o estado vivo: ela traz a
                CA impressa, enquanto o cartão acima mostra a CA já com as
                condições. Enquanto não há condição os dois números são o mesmo
                e o aviso seria ruído — ele só aparece quando divergem de fato.
                Aplicar os modificadores dentro do bloco seria pior: teria de
                valer também para salvaguardas, perícias e ataques, e o
                MonsterStatBlock é o mesmo que o escalar monstro exporta. */}
            {modified && (
                <Typography variant="caption" sx={{ display: 'block', mb: 0.5, color: ink.secondary }}>
                    {tr('Números publicados da AON — os do cartão acima já contam as condições ativas.', 'AON\'s published numbers — the card above already counts the active conditions.')}</Typography>
            )}
            <MonsterStatBlock monster={monster} />
        </Box>
    )
}
