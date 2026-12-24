import { followUps, followUpText, OFF_GUARD_NOTE } from '../../dice/verdict'
import { damageUndo } from './damageUndo'
import { attackDegree, flatDc, autoResolve, autoResolveHeal, autoResolveSave, basicSave, npcSaveBonus, saveDegree, type AutoLine, type AutoResult, type SaveAnswer } from './autoApply'
import type { Degree } from './resolution'
import { drainedLoss, dyingFrom, effectLabels, feedOn, loosePersistent, outcomeOf, planConditions, resolveEffect, settleAfter, settleOutcomes } from './monsterEffects'
import type { Outcome } from './monsterOutcomes'
import { critPersistentFor, mergePersistent } from './persistentDamage'
import { tickTimers } from './timers'
import type { TableRoll } from '../../dice/tableRoll'
import { fetchRollSaves, onSaveActivity, requestMonsterSaves, withdrawMonsterSaves } from '../../services/combatSaves'
import { fetchBlocksFor, requestBlock } from '../../services/combatBlocks'
import { fetchCombatPending, noteCombatResult } from '../../services/combatResults'
import { sanitizeTableRoll } from '../../dice/tableRoll'
import { OUTCOME_LABELS } from './damage'
import { resolveAffliction, withAffliction } from './poisonPlan'
import { applyKey, planDamage, type DamageEntry } from './damagePlan'
import { isSupabaseConfigured } from '../../services/supabase'
import { applyCombatChanges, undoCombatChanges, type CombatChange } from '../../services/combatApply'
import { forgetReview, rememberReview, reviewedRolls } from './reviewedRolls'
import { pendingTwice } from '../../dice/twice'
import { onFeedActivity, onRollArrival, postRoll, useTableRolls } from '../../services/rolls'
import { useRole } from '../../services/auth'
import { guideCheck, monsterAttack, monsterCheckRoll, monsterEffectRoll, monsterFeedRoll, monsterResultRoll, ATTACK_DEGREE, type DamageProposal, type GuideMode, type MonsterActions, type MonsterEffect, type MonsterLine, type PlainCheck } from './monsterAttack'
import { expandRays, flurryMerges, reviewable } from './resolution'
import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react'
import {
    Box,
    Button,
    Container,
    Dialog,
    DialogActions,
    DialogContent,
    DialogContentText,
    DialogTitle,
    FormControlLabel,
    Snackbar,
    Switch,
    Typography,
} from '@mui/material'
import { RollCard } from '../../components/RollFeed'
import { EncounterSkin } from './components/EncounterArt'
import { PlayerInitiative } from './components/PlayerInitiative'
import { displayFont, gold, ink } from '../../theme'
import { ConditionsDialog } from '../character-viewer/components/ConditionsDialog'
import { encounterReducer, activeOrder, peekNext } from './encounterReducer'
import { currentMapId, loadEncounter, saveEncounter, setCurrentMapId } from './encounterStorage'
import { useEncounterCloud } from './useEncounterCloud'
import { useInitiativeRolls } from './useInitiativeRolls'
import { sanitizeFit } from '../battle-map/tokenFit'
import { useMapSync } from './useMapSync'
import { EncounterMapPicker } from './components/EncounterMapPicker'
import { deleteImage } from '../../services/images'
import { adoptField, flushPending, loadCharacter, onConflict, storedField, refresh as refreshCharacter } from '../../services/tableState'
import { searchCreatures } from '../../services/creatures'
import { sanitizeCompanions } from '../character-viewer/companions'
import { npcFromCreature } from './importCharacter'
import { needsFill, npcFill, pcFill } from './fills'
import { fetchPublished } from '../../services/sheets'
import { useEncounterParty } from './useEncounterParty'
import { useCombatantViews, rollDamage, type AutoDamage } from './useCombatantViews'
import { useShieldCatalog } from './useShieldCatalog'
import type { BlockResult } from '../character-viewer/shield'
import type { ShieldBefore } from './components/CombatantVitals'
import { damageTypeLabel, type DamagePart } from './defenses'
import { EncounterToolbar } from './components/EncounterToolbar'
import { CombatantCard } from './components/CombatantCard'
import { BulkActionBar } from './components/BulkActionBar'
import { HealTargetsDialog } from './components/HealTargetsDialog'
import { healDefault } from './healTargets'
import { BulkDamageDialog } from './components/BulkDamageDialog'
import { BulkHealDialog } from './components/BulkHealDialog'
import { BulkConditionDialog } from './components/BulkConditionDialog'
import { AddCombatantDialog } from './components/AddCombatantDialog'
import { AfflictionDialog } from './components/AfflictionDialog'
import { PersistentDamageDialog } from './components/PersistentDamageDialog'
import type { Combatant, CombatantView, EncounterState, NpcCombatant } from './types'
import { tr } from '../../i18n'

type OpenDialog = 'add' | 'damage' | 'heal' | 'condition' | 'end' | null

/**
 * "Eldarion sofreu 7 de Dano persistente (1d6 fogo → 4, 1 sangramento → 3)".
 *
 * O memorial da rolagem é obrigatório: o app rolou o dado no lugar da mesa, e
 * quem está mediando precisa poder conferir o número — e discordar, pelo
 * "Desfazer" ao lado.
 */
function describeAutoDamage(event: AutoDamage): string {
    const parts = event.rolls.map((r) => {
        const label = damageTypeLabel(r.type).toLowerCase()
        if (r.immune) return tr(`${r.formula} ${label}: imune`, `${r.formula} ${label}: immune`)
        const defended = r.final !== r.rolled ? ` → ${r.final}` : ''
        return `${r.formula} ${label} ${r.rolled}${defended}`
    })
    return tr(`${event.name} sofreu ${event.total} — ${event.source} (${parts.join(', ')})`, `${event.name} took ${event.total} — ${event.source} (${parts.join(', ')})`)
}


const d20 = () => 1 + Math.floor(Math.random() * 20)

/** Personagem ou companheiro de personagem. */
const onPartySide = (c: Combatant) => c.kind === 'pc' || !!c.companionOf

/** Onde a chave morava antes de ir para o encontro (o servidor também precisa dela): lida uma vez e apagada. */
const AUTO_KEY = 'pf2e:initiative:auto-apply'

/** Quanto o automático espera depois da última salvaguarda de jogador, para a rerrolagem. */
const REROLL_MS = 12_000
/** E depois de uma rerrolagem: aplicar na hora tiraria o cartão da ficha antes de o jogador ler o resultado novo. */
const REROLLED_MS = 5_000

/** "Ogro (sucesso) −12, Goblin (falha crítica) −50": o aviso da aplicação automática. */
const summarize = (lines: Array<{ id: string; name: string; degree?: Degree; final: number; healed?: number }>) =>
    lines.map(l => `${l.name}${l.degree ? ` (${OUTCOME_LABELS[l.degree].toLowerCase()})` : ''} ${l.healed !== undefined ? `+${l.healed}` : `−${l.final}`}`).join(', ')

/** Uma condição (ou persistente) aplicada pela rolagem de monstro, com a volta. */
interface AppliedExtra { id: string; matches: (view: CombatantView | undefined) => boolean; restore: () => void }

interface LastDamage {
    turn: string
    entries: ReturnType<typeof damageUndo>[]
    /** Condições e persistente que a rolagem de monstro pôs junto. */
    extras?: AppliedExtra[]
    /** O anterior deste turno: um uso com Golpe e salvaguarda grava dois, e o botão volta um por vez. */
    before?: LastDamage | null
    /** Aplicado pelo banco (`apply_combat_changes`): o desfazer vai pelo banco e vale entre aparelhos. */
    applied?: { key: string; changes: CombatChange[] }
}

const GmInitiative = () => {
    const [state, dispatch] = useReducer(encounterReducer, undefined, loadEncounter)
    const [mapId, setMapId] = useState<string | null>(currentMapId)

    const slugs = useMemo(
        () => state.combatants.filter((c) => c.kind === 'pc').map((c) => c.slug),
        [state.combatants],
    )
    const party = useEncounterParty(slugs)

    // Um fireball derruba vários alvos dentro do MESMO handler. Os avisos são
    // juntados e só depois viram um aviso só, em vez de snackbars que se
    // atropelam.
    const downedRef = useRef<string[]>([])
    // `flushDowned` fecha sobre `viewsById`, que muda a cada render; sem o ref,
    // o microtask rodaria com o mapa do primeiro render e não acharia ninguém.
    const flushRef = useRef<() => void>(() => {})
    const collectDowned = useCallback((id: string) => {
        if (downedRef.current.length === 0) queueMicrotask(() => flushRef.current())
        downedRef.current.push(id)
    }, [])

    // Dano que o app aplicou sozinho (estágio de aflição, dano persistente).
    // O aviso mostra o que foi rolado e oferece "Desfazer" — nada acontece sem
    // o GM poder voltar atrás, que é o preço de o app rolar por conta própria.
    const [autoDamage, setAutoDamage] = useState<AutoDamage | null>(null)

    const shieldNames = useMemo(
        () => state.combatants.flatMap((c) => (c.kind === 'pc' && c.shieldItem ? [c.shieldItem.name] : [])),
        [state.combatants],
    )
    const shieldCatalog = useShieldCatalog(shieldNames)
    const views = useCombatantViews(state, party, dispatch, collectDowned, setAutoDamage, shieldCatalog)

    const { isGm } = useRole()
    const { rolls } = useTableRolls()
    const [proposal, setProposal] = useState<DamageProposal | undefined>()
    const [reviewed, setReviewed] = useState(reviewedRolls)
    /** Rolagens de monstro já à vista da mesa que esperam um jogador ou uma decisão do mestre. */
    const [monsterOpen, setMonsterOpen] = useState<DamageProposal[]>([])
    const [selected, setSelected] = useState<Set<string>>(new Set())
    const [compact, setCompact] = useState(false)
    const [expanded, setExpanded] = useState<Set<string>>(new Set())
    const [addTab, setAddTab] = useState(0)
    const [dialog, setDialog] = useState<OpenDialog>(null)
    const [conditionsFor, setConditionsFor] = useState<string | null>(null)
    const [afflictionsFor, setAfflictionsFor] = useState<string | null>(null)
    const [persistentFor, setPersistentFor] = useState<string | null>(null)
    const [toast, setToast] = useState<{ text: string; action?: () => void; label?: string } | null>(null)
    // PV, escudo, ações ou condições de um PC mudaram em outro aparelho antes desta gravação: o valor da mesa ficou.
    useEffect(() => onConflict((slug) => setToast({
        text: tr(`Mudou em outro aparelho: ${slug}. Confira os PV e refaça se ainda valer.`,
            `Changed on another device: ${slug}. Check HP and redo it if it still applies.`),
    })), [])

    // A iniciativa que o jogador rolou pela ficha vira a dele no encontro.
    useInitiativeRolls(state.combatants, useCallback((u) => {
        dispatch({ type: 'setInitiative', id: u.combatantId, value: u.value })
        setToast({ text: tr(`${u.name}: iniciativa ${u.value} (${u.skill}).`, `${u.name}: initiative ${u.value} (${u.skill}).`) })
    }, []))

    // O `localStorage` pinta a página e segura o encontro sem rede; a nuvem o leva
    // aos outros aparelhos do GM (`useEncounterCloud`). PV e condições dos
    // personagens não moram aqui: são da mesa (ver useEncounterParty).
    useEffect(() => {
        const timer = setTimeout(() => saveEncounter(state, mapId), 300)
        return () => clearTimeout(timer)
    }, [state, mapId])

    // Os combatentes viram os tokens do mapa ligado; o PV dos monstros anda nos
    // dois sentidos.
    const tokenFits = useMapSync(mapId, state, views, dispatch)

    // Encontro daqui com mudanças que a nuvem venceu: fica a um "Desfazer" de distância.
    const mapIdRef = useRef(mapId)
    mapIdRef.current = mapId
    const cloud = useEncounterCloud(mapId, state, dispatch, useCallback((previous: EncounterState, from: string | null) => {
        setToast({
            text: tr('Abri a versão deste encontro que está na nuvem. A deste aparelho era diferente.', 'I opened this encounter\'s cloud version. This device\'s version was different.'),
            label: tr('Desfazer', 'Undo'),
            action: () => { if (mapIdRef.current === from) dispatch({ type: 'hydrate', state: previous }) },
        })
    }, []))

    // Só com a nuvem em dia: antes disso, a mudança brigaria com a versão que ainda vai baixar.
    const unidentified = isGm && cloud.status === 'saved' && !state.combatId && state.round > 0 && !!state.activeId
    useEffect(() => {
        if (unidentified) dispatch({ type: 'identify', combatId: crypto.randomUUID() })
    }, [unidentified])

    /** Cada mapa tem o seu encontro: guarda o atual e abre o do outro. */
    const switchMap = (next: string | null) => {
        if (next === mapId) return
        saveEncounter(state, mapId)
        setCurrentMapId(next)
        setMapId(next)
        dispatch({ type: 'hydrate', state: loadEncounter(next) })
        setSelected(new Set())
        setExpanded(new Set())
    }

    /**
     * Imagem nova no token de um monstro. Vale também para as cópias dele que
     * ainda tinham a imagem antiga (ou nenhuma): o "Goblin Warrior 2" tem a
     * cara do "Goblin Warrior".
     */
    const setTokenImage = (id: string, url: string) => {
        const source = state.combatants.find((c) => c.id === id)
        if (!source || source.kind !== 'npc') return
        const familyOf = (c: NpcCombatant) => c.aonName ?? c.name.replace(/\s+\d+$/, '')
        const family = familyOf(source)
        const old = source.tokenImage
        let stillUsed = false
        for (const c of state.combatants) {
            if (c.kind !== 'npc') continue
            if (c.id === id || (familyOf(c) === family && (!c.tokenImage || c.tokenImage === old))) {
                dispatch({ type: 'patch', id: c.id, patch: { tokenImage: url } })
            } else if (old && c.tokenImage === old) {
                stillUsed = true
            }
        }
        // A antiga só sai do armazenamento se ninguém mais a usa — e nunca a de `tokens/`, que é
        // permanente (o token de um companheiro de combate de personagem mora lá).
        if (old && !stillUsed && !old.includes('/tokens/')) void deleteImage(old)
    }

    /**
     * O token e o enquadramento do companheiro são lidos da ficha na hora em que ele ENTRA — e o
     * jogador pode mexer neles depois. Relê a ficha dos donos e atualiza os companheiros que já
     * estão no encontro. Só escreve no estado LOCAL (o mapa acompanha pelo `useMapSync`), então
     * não é o laço "efeito lê a mesa e escreve na mesa". Só sobrescreve o token quando a ficha tem
     * um — a imagem que o GM pôs à mão no cartão não some.
     */
    const stateRef = useRef(state)
    stateRef.current = state
    const refreshCompanions = useCallback(async () => {
        const owners = new Set(stateRef.current.combatants.flatMap((c) => (c.kind === 'npc' && c.companionOf ? [c.companionOf] : [])))
        for (const slug of owners) {
            const snapshot = await loadCharacter(slug, true)
            const list = sanitizeCompanions(snapshot.companions)
            for (const c of stateRef.current.combatants) {
                if (c.kind !== 'npc' || c.companionOf !== slug) continue
                const companion = list.find((x) => x.id === c.companionId)
                if (!companion) continue
                const image = companion.token?.url ?? c.tokenImage
                const sameFit = JSON.stringify(c.tokenFit ?? null) === JSON.stringify(companion.fit ?? null)
                if (image === c.tokenImage && sameFit) continue
                dispatch({ type: 'patch', id: c.id, patch: { tokenImage: image, tokenFit: companion.fit } })
            }
        }
    }, [])
    // Ao abrir a página: o encontro pode ter sido montado antes de o jogador enquadrar o token.
    useEffect(() => { void refreshCompanions() }, [refreshCompanions])

    /**
     * Adiciona os combatentes e, junto de cada personagem, os companheiros de
     * combate dele (a Animated Armor do Nathaniel…): a ficha lista, a AON dá os
     * números, e o token vem da ficha. Quem falhar vira aviso — o personagem
     * entra do mesmo jeito.
     */
    const addWithCompanions = async (combatants: Combatant[]) => {
        const extra: Combatant[] = []
        const missing: string[] = []
        await Promise.all(combatants.map(async (c) => {
            if (c.kind !== 'pc') return
            // `force`: a lista pode ter sido mexida pelo jogador depois da última leitura deste aparelho.
            const snapshot = await loadCharacter(c.slug, true)
            for (const companion of sanitizeCompanions(snapshot.companions)) {
                const { results } = await searchCreatures(companion.name, 6)
                const creature = results.find((r) => r.name.toLowerCase() === companion.name.toLowerCase())
                if (!creature) { missing.push(companion.name); continue }
                extra.push({
                    ...npcFromCreature(creature),
                    tokenImage: companion.token?.url,
                    tokenFit: companion.fit,
                    companionOf: c.slug,
                    companionId: companion.id,
                })
            }
        }))
        dispatch({ type: 'addCombatants', combatants: [...combatants, ...extra] })
        if (extra.length > 0) setToast({ text: tr(`Entraram com o personagem: ${extra.map((e) => e.name).join(', ')}.`, `Joined with the character: ${extra.map((e) => e.name).join(', ')}.`) })
        if (missing.length > 0) setToast({ text: tr(`Não achei na AON: ${missing.join(', ')}.`, `Not found on AON: ${missing.join(', ')}.`) })
    }

    const viewsById = useMemo(
        () => new Map(views.map((v) => [v.combatant.id, v])),
        [views],
    )
    const targets = useMemo(
        () => views.filter((v) => selected.has(v.combatant.id)),
        [views, selected],
    )

    // As do banco que o feed já não mostra (ou de antes de recarregar): só revisão, sem a janela de 10 minutos.
    const [queued, setQueued] = useState<TableRoll[]>([])
    const queuedIds = useMemo(() => new Set(queued.map(r => r.id)), [queued])
    useEffect(() => {
        if (!isGm || !state.combatId) { setQueued([]); return }
        let cancelled = false
        const read = () => void fetchCombatPending(state.combatId!).then(list => {
            if (!cancelled && list) setQueued(list.map(sanitizeTableRoll).filter((r): r is TableRoll => r !== null))
        })
        read()
        const stop = onFeedActivity(() => setTimeout(read, 3000))
        return () => { cancelled = true; stop() }
    }, [isGm, state.combatId])
    const reviewPool = useMemo(() => [...rolls, ...queued.filter(q => !rolls.some(r => r.id === q.id))], [rolls, queued])

    const proposals = isGm && state.combatId && state.activeId ? reviewPool.flatMap(expandRays).filter(r =>
        r.targeting && r.targeting.combatId === state.combatId && !r.verdict?.auto && !reviewed.includes(r.id)
        && r.targeting.ids.every(id => viewsById.has(id))
        && state.combatants.some(c => c.kind === 'pc' && c.slug === r.slug)
        && reviewable({ ...r, at: queuedIds.has(r.id.split('.')[0]) ? Date.now() : r.at }, Date.now())) : []
    const active = state.combatants.find((c) => c.id === state.activeId) ?? null
    const { next, wraps } = peekNext(state)

    // --- Turnos --------------------------------------------------------------

    /**
     * As durações são decrementadas AQUI, no handler, e não num efeito: um
     * efeito que lê estado e escreve no estado compartilhado da mesa reagiria
     * ao próprio `subscribeSnapshot` e amplificaria escrita a cada releitura.
     * Handlers de evento não são duplicados pelo StrictMode.
     */
    const dropForNext = useCallback((upcoming: Combatant | null): string[] => {
        if (!upcoming) return []
        const view = viewsById.get(upcoming.id)
        const activeIds = new Set(Object.keys(view?.conditions ?? {}))
        const drop: string[] = []

        for (const [conditionId, rounds] of Object.entries(upcoming.durations)) {
            // Prazo vencido, ou condição que o jogador já tirou pela Ficha
            // Virtual e deixou a duração órfã aqui.
            if (rounds - 1 <= 0 || !activeIds.has(conditionId)) drop.push(conditionId)
        }
        return drop
    }, [viewsById])

    /** Remove do estado compartilhado as condições que expiraram no tique. */
    const expireConditions = useCallback((upcoming: Combatant | null, drop: string[]) => {
        if (!upcoming || drop.length === 0) return
        const view = viewsById.get(upcoming.id)
        if (!view) return
        for (const conditionId of drop) {
            if (view.conditions[conditionId] !== undefined) view.setCondition(conditionId, 0)
        }
    }, [viewsById])

    /** Aflição de personagem vive na mesa, então desce aqui — a de monstro
     *  desce dentro do reducer, junto das durações. */
    const tickPartyAfflictions = useCallback((upcoming: Combatant | null) => {
        if (upcoming?.kind === 'pc') party.tickAfflictions(upcoming.slug)
    }, [party])

    /**
     * Dano persistente de quem ACABA de terminar o turno.
     *
     * RAW (Player Core): o dano cai ao final do seu turno, com os dados rolados
     * de novo a cada vez, e só então vem o teste plano de CD 15 para acabar com
     * ele. Por isso o alvo é o combatente ATIVO — quem está saindo —, e não o
     * próximo, que é quem recebe o tique de durações e de aflição.
     *
     * Fica no handler, nunca num efeito: um efeito que lê estado e escreve na
     * mesa reagiria ao próprio `subscribeSnapshot`, pela mesma razão já
     * documentada para as durações.
     */
    const applyPersistent = useCallback((leavingId: string | null) => {
        if (!leavingId) return
        const view = viewsById.get(leavingId)
        if (!view || view.persistent.length === 0) return

        const { rolls, total } = rollDamage(view.persistent, view.defense)
        const before = { current: view.current, temp: view.temp }
        if (total > 0) view.applyDamage(total)

        // Agora o teste plano existe: só depois de o dano cair é que se rola
        // para se livrar dele.
        view.setPersistent(view.persistent.map((p) => ({ ...p, checkDue: true })))

        setAutoDamage({
            combatantId: leavingId,
            name: view.combatant.name,
            source: tr('Dano persistente', 'Persistent damage'),
            rolls,
            total,
            undo: () => view.setVitals(before.current, before.temp),
        })
    }, [viewsById])

    /** Tudo que acontece ao passar a vez, na ordem do RAW. */
    const passTurn = (action: (drop: string[]) => void) => {
        // Fim do turno de quem está saindo…
        applyPersistent(state.activeId)

        // …e só então o próximo entra, com o tique das durações e das aflições.
        const { next: upcoming } = peekNext(state)
        const drop = dropForNext(upcoming)
        // Os prazos presos ao turno de alguém olham quem sai e quem entra: antes de a vez mudar.
        const leaving = state.activeId
        const { expired } = tickTimers(state.combatants, leaving, upcoming?.id ?? null)
        action(drop)
        dispatch({ type: 'tickTimers', leaving, upcoming: upcoming?.id ?? null })
        for (const { id, conditionId } of expired) {
            const view = viewsById.get(id)
            if (view?.conditions[conditionId] !== undefined) view.setCondition(conditionId, 0)
        }
        expireConditions(upcoming, drop)
        tickPartyAfflictions(upcoming)
        // O tempo de início acabou neste tique: a aflição passa a valer, com o dano do estágio.
        const entering = upcoming && viewsById.get(upcoming.id)
        for (const a of entering?.afflictions ?? []) if (a.onsetLeft != null && a.onsetLeft <= 1) entering!.advanceAffliction(a.id, 0)
        if (upcoming?.kind === 'pc') party.startTurn(upcoming.slug)
        // Raise a Shield vale até o INÍCIO do próximo turno de quem ergueu.
        if (upcoming) viewsById.get(upcoming.id)?.setShieldRaised(false)
    }

    const handleNext = () => {
        if (state.activeId === null) return
        passTurn((drop) => dispatch({ type: 'nextTurn', drop }))
    }

    const handleDelay = (id: string) => {
        // Adiar de quem não está agindo só tira da ordem: nenhum turno terminou.
        if (state.activeId !== id) {
            dispatch({ type: 'delay', id, drop: [] })
            return
        }
        passTurn((drop) => dispatch({ type: 'delay', id, drop }))
    }

    // --- Ações em lote -------------------------------------------------------

    const [lastDamage, setLastDamage] = useState<LastDamage | null>(null)
    const turn = JSON.stringify([mapId, state.combatId, state.round, state.activeId])
    const sameTurn = (last: LastDamage | null) => last?.turn === turn ? last : null
    const undoable = lastDamage?.turn === turn && lastDamage.entries.every(e => e.matches(viewsById.get(e.id)))
        && (lastDamage.extras ?? []).every(e => e.matches(viewsById.get(e.id)))

    const applyDamage = (entries: DamageEntry[]) => {
        const undo: ReturnType<typeof damageUndo>[] = []
        const broke: string[] = []
        const extras: AppliedExtra[] = []
        for (const entry of entries) {
            const { view, amount, blockFrom, destructive, heal } = entry
            const { persistent } = planDamage(entry, null)
            if (heal) {
                undo.push(damageUndo(view, 0, null, heal))
                view.applyHealing(heal)
            } else if (blockFrom !== undefined) {
                const result = view.blockDamage(blockFrom, destructive)
                undo.push(damageUndo(view, result?.toCreature ?? blockFrom, result, 0, persistent))
                if (result?.broke || result?.destroyed) broke.push(view.combatant.name)
                // Sem resultado o escudo não podia bloquear mais: cai o dano cheio.
                if (!result) view.applyDamage(blockFrom)
            } else {
                undo.push(damageUndo(view, amount, null, 0, persistent))
                view.applyDamage(amount)
            }
            if (persistent) view.setPersistent(persistent.after)
            const { affliction } = entry
            if (affliction) {
                const old = view.afflictions.find(a => a.id === affliction.id)
                view.enterAffliction(affliction)
                extras.push({ id: view.combatant.id, matches: next => !!next?.afflictions.some(a => a.id === affliction.id && a.stage === affliction.stage),
                    restore: () => old ? view.enterAffliction(old) : view.removeAffliction(affliction.id) })
            }
        }
        if (undo.length) setLastDamage(prev => ({ turn, entries: undo, ...(extras.length ? { extras } : {}), before: sameTurn(prev) }))
        if (broke.length > 0) setToast({ text: tr(`Escudo quebrou: ${broke.join(', ')}.`, `Shield broke: ${broke.join(', ')}.`) })
    }

    /** As fatias de PV, escudo e ações que o banco devolveu: a tela e a versão vista seguem o banco. */
    const adoptPcChanges = (changes: CombatChange[], side: 'before' | 'after', fields: Record<string, number> | undefined) => {
        for (const c of changes) {
            if (c.kind === 'pc') adoptField(c.slug, c.field, side === 'before' ? c.before ?? c.restore : c.after, fields?.[`${c.slug}/${c.field}`])
        }
    }

    /**
     * Dano confirmado na revisão, numa transação só no banco: confere o "antes" de cada alvo, grava monstros e
     * personagens juntos e guarda o inverso para o desfazer entre aparelhos. A mesma rolagem não aplica duas vezes,
     * nem de dois aparelhos. Sem banco, sem rede ou fora de um mapa salvo, cai no caminho de sempre (com versão).
     */
    type Summary = Array<{ id: string; degree?: Degree; damage: number; healed?: number }>
    const applyReviewed = async (entries: DamageEntry[], id: string, summary?: Summary): Promise<'applied' | 'local' | 'duplicate' | 'conflict' | 'empty'> => {
        const outcome = await applyTransactional(entries, id)
        // A mesa vê nome, grau e dano aplicado (também do erro, que não grava nada).
        const key = applyKey(id)
        if (key && summary?.length && (outcome === 'applied' || outcome === 'empty')) void noteCombatResult(key, summary)
        return outcome
    }
    const applyTransactional = async (entries: DamageEntry[], id: string): Promise<'applied' | 'local' | 'duplicate' | 'conflict' | 'empty'> => {
        const key = applyKey(id)
        if (!isGm || !isSupabaseConfigured || !key || !(await cloud.settle())) { applyDamage(entries); return 'local' }
        await flushPending()
        const plans = entries.map(entry => ({ entry, plan: planDamage(entry, entry.view.combatant.kind === 'pc' ? {
            hp: storedField(entry.view.combatant.slug, 'hp'),
            shield: storedField(entry.view.combatant.slug, 'shield'),
            actions: storedField(entry.view.combatant.slug, 'actions'),
            persistent: storedField(entry.view.combatant.slug, 'persistent'),
            conditions: storedField(entry.view.combatant.slug, 'conditions'),
        } : null) }))
        const changes = plans.flatMap(({ entry: { view, affliction }, plan }) => !affliction ? plan.changes : withAffliction(plan.changes, view,
            view.combatant.kind === 'pc' ? { afflictions: storedField(view.combatant.slug, 'afflictions'), persistent: storedField(view.combatant.slug, 'persistent') } : { ...view.combatant }, affliction))
        if (!changes.length) return 'empty'
        // Sem resposta, repete com a MESMA chave: se a primeira chegou, a segunda volta "duplicate".
        const result = await applyCombatChanges(key, mapId, changes) ?? await applyCombatChanges(key, mapId, changes)
        if (!result || result.status === 'invalid' || result.status === 'forbidden') { applyDamage(entries); return 'local' }
        if (result.status === 'duplicate') {
            await cloud.reload()
            setToast({ text: tr('Esse resultado já foi aplicado (por este ou outro aparelho).', 'That result was already applied (on this or another device).') })
            return 'duplicate'
        }
        if (result.status === 'conflict') {
            await cloud.reload()
            for (const { entry } of plans) if (entry.view.combatant.kind === 'pc') void refreshCharacter(entry.view.combatant.slug)
            setReviewed(forgetReview(id))
            setToast({ text: tr('Os PV mudaram em outro aparelho. Nada foi aplicado: confira e confirme de novo.', 'HP changed on another device. Nothing was applied: check and confirm again.') })
            return 'conflict'
        }
        if (result.status !== 'applied') return 'local'
        adoptPcChanges(changes, 'after', result.fields)
        await cloud.reload()
        const broke = plans.filter(p => p.plan.block?.broke || p.plan.block?.destroyed).map(p => p.entry.view.combatant.name)
        for (const { entry, plan } of plans) if (plan.downed) collectDowned(entry.view.combatant.id)
        setLastDamage(prev => ({
            turn,
            before: sameTurn(prev),
            entries: plans.map(({ entry, plan }) => damageUndo(entry.view, plan.toCreature, plan.block, entry.heal, plan.persistent)),
            applied: { key, changes },
        }))
        if (broke.length > 0) setToast({ text: tr(`Escudo quebrou: ${broke.join(', ')}.`, `Shield broke: ${broke.join(', ')}.`) })
        return 'applied'
    }
    const applyRef = useRef(applyReviewed)
    applyRef.current = applyReviewed

    // --- Aplicação automática (etapa 7) -------------------------------------
    // Só rolagens que CHEGARAM depois de abrir a página (`onRollArrival`), nunca o feed antigo, e só o que
    // `autoResolve` aceita sem decisão de ninguém. O resto fica na lista "Conferir". A chave da rolagem impede
    // aplicar duas vezes, inclusive com dois aparelhos de mestre abertos. Uma fila: cada impacto é planejado sobre
    // os PV que o anterior deixou.
    const autoOn = !state.manual
    const synced = isGm && cloud.status === 'saved'
    useEffect(() => {
        if (!synced) return
        try {
            if (localStorage.getItem(AUTO_KEY) === '0') dispatch({ type: 'setManual', value: true })
            localStorage.removeItem(AUTO_KEY)
        } catch { /* sem armazenamento, vale o encontro */ }
    }, [synced])

    // Encontro antigo sem as salvaguardas: busca uma vez por combatente, senão nada se resolve sozinho.
    const filled = useRef(new Set<string>())
    useEffect(() => {
        if (!synced) return
        for (const c of state.combatants) {
            if (!needsFill(c) || filled.current.has(c.id)) continue
            filled.current.add(c.id)
            void (async () => {
                if (c.kind === 'pc') {
                    const sheet = await fetchPublished(c.slug)
                    if (sheet?.json) dispatch({ type: 'patch', id: c.id, patch: pcFill(sheet.json, c) })
                    return
                }
                const { results } = await searchCreatures(c.aonName!, 6)
                const found = results.find(r => r.name === c.aonName && r.level === c.level)
                if (found) dispatch({ type: 'patch', id: c.id, patch: npcFill(found) })
            })().catch(() => { /* segue pela revisão */ })
        }
    }, [synced, state.combatants])
    const partyRef = useRef(party.snapshot)
    partyRef.current = party.snapshot
    const autoCtx = useRef({ isGm, autoOn, state, viewsById })
    autoCtx.current = { isGm, autoOn, state, viewsById }
    const autoQueue = useRef(Promise.resolve())
    const resolvedRef = useRef<(roll: TableRoll) => void>(() => {})
    const autoApplyResolved = useCallback(async (proposal: TableRoll, resolved: Extract<AutoResult, { ok: true }>) => {
        setReviewed(rememberReview(proposal.id, reviewedRolls()))
        const summary = resolved.lines.map(l => ({ id: l.id, degree: l.degree, damage: l.final }))
        const outcome = await applyRef.current(resolved.entries, proposal.id, summary)
        if (outcome === 'applied' || outcome === 'local' || outcome === 'empty') {
            setToast({ text: tr(`Automático · ${proposal.title}: ${summarize(resolved.lines)}.`, `Automatic · ${proposal.title}: ${summarize(resolved.lines)}.`) })
        }
    }, [])

    // --- Rolagem de monstro ---------------------------------------------------
    // O mestre rola e a mesa vê na hora: o d20, o grau contra a CA e, só no acerto, o dano. O dano sem decisão pendente cai
    // sozinho, como o dos jogadores; o resto espera a resposta do jogador ou abre a revisão.
    const portraitOf = ({ combatant: c }: CombatantView) => {
        const fit = sanitizeFit(tokenFits?.[c.id] ?? (c.kind === 'npc' ? c.tokenFit : null))
        return { fit, token: c.kind === 'pc' ? party.snapshot[c.slug]?.token : fit.url ?? c.tokenImage }
    }
    const closeMonster = useCallback((id: string) => setMonsterOpen(prev => prev.filter(p => p.id !== id)), [])
    const reviewMonster = (rolled: DamageProposal, why = rolled.why) => {
        const p = why ? { ...rolled, why } : rolled
        setMonsterOpen(prev => prev.some(o => o.id === p.id) ? prev.map(o => o.id === p.id ? p : o) : [...prev, p])
        setSelected(new Set(p.targeting!.ids))
        setProposal(p)
        setDialog('damage')
    }
    /** O que a mesa lê de cada alvo: grau, dano, condições e o d20 da salvaguarda, também de monstro. */
    const linesOf = (p: DamageProposal, lines: AutoLine[], answers?: ReadonlyMap<string, SaveAnswer>): MonsterLine[] => lines.map(l => {
        const view = viewsById.get(l.id)
        const answer = answers?.get(l.id)
        const effects = [...(view ? effectLabels(view, outcomeOf(p.after, !!p.check, l.degree)) : []), ...(l.note ? [l.note] : [])]
        return { name: l.name, degree: l.degree, ...(l.healed !== undefined ? { healed: l.healed } : { damage: l.final }), ...(answer && l.degree ? { save: { d20: answer.die, mod: answer.bonus } } : {}), ...(l.flat ? { flat: l.flat } : {}), ...(effects.length ? { effects } : {}) }
    })
    /** O persistente do grau vai junto do dano: some se o dano for a zero, e volta no mesmo desfazer. */
    const withLasting = (p: DamageProposal, entries: DamageEntry[], lines: Array<{ id: string; degree?: Degree }>) => entries.map((e): DamageEntry => {
        const outcome = outcomeOf(p.after, !!p.check, lines.find(l => l.id === e.view.combatant.id)?.degree)
        const lasting = outcome ? critPersistentFor(outcome.persistent, e.view) : []
        return lasting.length ? { ...e, persistent: [...(e.persistent ?? []), ...lasting] } : e
    })
    /** Condições (e o persistente que vem sem dano) nos alvos, com a volta guardada no mesmo botão do dano. */
    const applyExtras = async (source: string | undefined, targets: Array<{ id: string; outcome?: Outcome }>, damaged: boolean): Promise<number> => {
        if (!targets.some(t => t.outcome?.conditions.length || t.outcome?.heal || t.outcome?.persistent)) return 0
        // Um respiro para as views refletirem o dano que acabou de cair.
        await new Promise((r) => setTimeout(r, 0))
        const { viewsById: byId, state: current } = autoCtx.current
        const storedOf = (view: CombatantView | undefined): Record<string, number> =>
            !view ? {} : view.combatant.kind === 'pc' ? partyRef.current[view.combatant.slug]?.conditions ?? {} : view.combatant.conditions
        const extras: AppliedExtra[] = []
        for (const { id, outcome } of targets) {
            const view = byId.get(id)
            if (!view || !outcome) continue
            for (const plan of planConditions(view, storedOf(view), outcome, source ?? id, current.activeId)) {
                view.setCondition(plan.id, plan.value)
                view.setTimer(plan.id, plan.timer)
                extras.push({
                    id, matches: (next) => (storedOf(next)[plan.id] ?? 0) === plan.value,
                    restore: () => {
                        view.setCondition(plan.id, plan.before.value)
                        if (plan.before.rounds !== null) view.setDuration(plan.id, plan.before.rounds)
                        else view.setTimer(plan.id, plan.before.timer)
                    },
                })
            }
            // Drenado também tira nível × valor dos PV atuais, e não conta como dano (Player Core pg. 443).
            const lost = drainedLoss(view, outcome)
            if (lost) {
                const { current: hp, temp } = view
                view.setVitals(hp - lost, temp)
                extras.push({ id, matches: (now) => now?.current === hp - lost && now.temp === temp, restore: () => view.setVitals(hp, temp) })
            }
            if (outcome.heal) {
                const { current: hp, temp } = view
                const next = Math.max(hp, Math.min(view.maxHp, hp + outcome.heal))
                // PV temporários não somam: fica o maior (Player Core pg. 411).
                const spare = Math.max(temp, outcome.heal - (next - hp))
                view.setVitals(next, spare)
                extras.push({ id, matches: (now) => now?.current === next && now.temp === spare, restore: () => view.setVitals(hp, temp) })
            }
            const before = view.persistent
            const after = mergePersistent(before, loosePersistent(view, outcome))
            if (after !== before) {
                view.setPersistent(after)
                extras.push({ id, matches: (next) => next?.persistent.map(x => x.id).join() === after.map(x => x.id).join(), restore: () => view.setPersistent(before) })
            }
        }
        if (extras.length) setLastDamage(prev => damaged && prev?.turn === turn ? { ...prev, extras } : { turn, entries: [], extras, before: sameTurn(prev) })
        return extras.length
    }
    /**
     * O Morrendo que o dano pede, calculado ANTES de ele cair. Vai no mesmo aviso do resultado: um aviso à parte seria
     * trocado por este antes de ser lido.
     */
    const dyingFor = (attack: boolean, lines: ReadonlyArray<{ id: string; degree?: Degree; final: number }>) => lines.flatMap(l => {
        const view = autoCtx.current.viewsById.get(l.id)
        const value = view ? dyingFrom(view, l.final, l.degree === (attack ? 'critSuccess' : 'critFail')) : null
        return view && value ? [{ id: l.id, name: view.combatant.name, value }] : []
    })
    const dyingToast = (text: string, list: ReturnType<typeof dyingFor>) => !list.length ? { text } : {
        text: `${text} · ${list.map(d => tr(`${d.name} a 0 PV`, `${d.name} at 0 HP`)).join(', ')}`,
        label: list.length === 1 ? tr(`Aplicar Morrendo ${list[0].value}`, `Apply Dying ${list[0].value}`)
            : tr(`Aplicar Morrendo (${list.map(d => `${d.name} ${d.value}`).join(', ')})`, `Apply Dying (${list.map(d => `${d.name} ${d.value}`).join(', ')})`),
        action: () => { for (const d of list) autoCtx.current.viewsById.get(d.id)?.setCondition('dying', d.value) },
    }
    const applyMonster = async (p: DamageProposal, resolved: Extract<AutoResult, { ok: true }>, announce: boolean) => {
        const dying = dyingFor(!!p.check, resolved.lines)
        const outcome = await applyTransactional(withLasting(p, resolved.entries, resolved.lines), p.id)
        if (outcome === 'conflict') { reviewMonster(p); return }
        closeMonster(p.id)
        if (outcome === 'duplicate') return
        if (announce) void postRoll(monsterResultRoll(p, linesOf(p, resolved.lines)))
        await applyExtras(p.source, resolved.lines.map(l => ({ id: l.id, outcome: outcomeOf(p.after, !!p.check, l.degree) })), outcome !== 'empty' && resolved.entries.length > 0)
        setToast(dyingToast([`${p.by} · ${p.title}: ${summarize(resolved.lines)}`, p.sub].filter(Boolean).join(' · '), dying))
    }
    const monsterRef = useRef({ applyMonster, reviewMonster })
    monsterRef.current = { applyMonster, reviewMonster }
    /** O mesmo formato das rolagens da mesa, para as mesmas regras do automático. */
    const asRoll = (p: DamageProposal): TableRoll => ({ ...p, at: Date.now(), color: '#000000' })
    const rollMonster = async (rolled: DamageProposal): Promise<Degree | undefined> => {
        const p = rolled.after ? { ...rolled, after: settleAfter(rolled.after) } : rolled
        const ids = p.targeting!.ids
        const nameOf = (id: string) => viewsById.get(id)?.combatant.name ?? '?'
        if (p.targeting!.heal) {
            const answers = new Map(ids.flatMap((id): Array<[string, SaveAnswer]> => {
                const target = viewsById.get(id)
                const bonus = target ? npcSaveBonus(target, 'fortitude') : null
                return bonus === null ? [] : [[id, { die: d20(), bonus }]]
            }))
            const resolved = autoOn ? autoResolveHeal(asRoll(p), viewsById, state.combatId ?? null, answers) : null
            void postRoll(monsterFeedRoll(p, resolved?.ok ? linesOf(p, resolved.lines, answers) : ids.map(id => ({ name: nameOf(id) }))))
            if (resolved?.ok) await applyMonster(p, resolved, false)
            else reviewMonster(p, resolved && !resolved.ok ? resolved.reason : undefined)
            return
        }
        const view = viewsById.get(ids[0])
        // Alvo ocultado ou escondido: o teste simples sai junto, um por uso.
        const flatDie = d20()
        const degree = view && attackDegree(asRoll(p), view, flatDie)
        const flatLine = p.check && view && flatDc(view) ? { flat: { d20: flatDie, dc: flatDc(view)! } } : {}
        const publish = (lines: MonsterLine[]) => void postRoll(monsterFeedRoll(p, lines))
        if (degree === 'fail' || degree === 'critFail') {
            publish([{ name: nameOf(ids[0]), degree, ...flatLine }])
            // Errou por engano (bônus de circunstância esquecido): o mestre ainda pode ajustar e aplicar.
            setToast({ text: `${p.by} · ${p.title} → ${nameOf(ids[0])}: ${degree === 'fail' ? tr('errou', 'miss') : tr('erro crítico', 'critical miss')}.`,
                label: tr('Ajustar', 'Adjust'), action: () => reviewMonster(p) })
            return degree
        }
        const save = basicSave(asRoll(p))
        let why = autoOn ? undefined : tr('"Resolver sozinho" está desligado', '"Resolve automatically" is off')
        // Todos os bônus conhecidos: o app rola a salvaguarda de cada um, aplica e a mesa lê quem passou e quem falhou.
        if (save && autoOn) {
            const answers = new Map(ids.flatMap((id): Array<[string, SaveAnswer]> => {
                const target = viewsById.get(id)
                const bonus = target ? npcSaveBonus(target, save.key) : null
                return bonus === null ? [] : [[id, { die: d20(), bonus }]]
            }))
            const resolved = autoResolveSave(asRoll(p), viewsById, state.combatId ?? null, answers, true)
            if (!resolved.ok && !('waiting' in resolved)) why = resolved.reason
            if (resolved.ok) {
                publish(linesOf(p, resolved.lines, answers))
                await applyMonster(p, resolved, false)
                return degree
            }
        }
        if (save) {
            publish(ids.map(id => ({ name: nameOf(id) })))
            // A salvaguarda é do jogador (o mestre pode assumir pela revisão).
            const pcs = state.combatants.flatMap(c => c.kind === 'pc' && ids.includes(c.id) ? [{ id: c.id, slug: c.slug }] : [])
                .sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id))
            const asked = await requestMonsterSaves(p.id, `${p.by} · ${p.title}`, save.key, save.dc, pcs, !!p.targeting!.chain)
            const npc = new Map<string, SaveAnswer>()
            for (const id of ids) {
                const target = viewsById.get(id)
                if (!target || target.combatant.kind === 'pc') continue
                const bonus = npcSaveBonus(target, save.key)
                if (bonus !== null) npc.set(id, { die: d20(), bonus })
            }
            if (!autoOn || asked < pcs.length || npc.size + pcs.length < ids.length) { reviewMonster(p, why); return degree }
            setMonsterOpen(prev => [...prev, p])
            pendingSaves.current.set(p.id, { roll: asRoll(p), monster: p, npc, until: Date.now() + 600_000 })
            setWaitingSaves(pendingSaves.current.size + pendingBlocks.current.size)
            checkSaves()
            return degree
        }
        const resolved = autoOn ? autoResolve(asRoll(p), viewsById, state.combatId ?? null, undefined, true, { flat: () => flatDie }) : null
        publish(resolved?.ok ? linesOf(p, resolved.lines) : ids.map(id => ({ name: nameOf(id), degree, ...flatLine })))
        if (resolved?.ok) { await applyMonster(p, resolved, false); return degree }
        const blocker = resolved?.block && viewsById.get(resolved.block.id)?.combatant
        if (resolved?.block && blocker?.kind === 'pc'
            && await requestBlock(applyKey(p.id)!, resolved.block.id, resolved.block.damage, { slug: blocker.slug, title: `${p.by} · ${p.title}`.slice(0, 120) })) {
            setMonsterOpen(prev => [...prev, p])
            pendingBlocks.current.set(p.id, { roll: asRoll(p), monster: p, until: Date.now() + 600_000 })
            setWaitingSaves(pendingSaves.current.size + pendingBlocks.current.size)
            setToast({ text: tr(`${blocker.name} decide na ficha se bloqueia com o escudo.`, `${blocker.name} decides on their sheet whether to Shield Block.`) })
            return degree
        }
        reviewMonster(p, resolved && !resolved.ok ? resolved.reason : why)
        return degree
    }

    /**
     * Magia ou habilidade com efeito por grau: rola a salvaguarda de cada alvo e o dano que os graus pedem, a mesa lê tudo
     * e o app aplica dano e condições. Com o "Resolver sozinho" desligado, o mestre aplica pelo aviso.
     */
    const rollEffect = async (by: string, source: string, ids: string[], used: MonsterEffect, guide?: MonsterActions['guide'], mode?: GuideMode) => {
        const { viewsById: byId, autoOn: on } = autoCtx.current
        const effect = used.feed ? feedOn(used, byId.get(ids[0])) : used.outcomes ? { ...used, outcomes: settleOutcomes(used.outcomes) } : used
        const views = ids.flatMap(id => byId.get(id) ?? [])
        // O d20 do ataque sai antes, para o Guide the Timeline trocá-lo; `resolveEffect` usa o mesmo para o único alvo.
        const guided = guide && mode && (effect.check || effect.attack !== undefined) ? guideCheck({ d20: d20(), mod: effect.check?.mod ?? effect.attack!, total: 0, parts: [], mythic: false }, guide, mode) : null
        const { cards, entries, outcomes, check: rolled } = effect.affliction ? resolveAffliction(effect, views, faces => 1 + Math.floor(Math.random() * faces))
            : resolveEffect(effect, views, guided ? () => guided.check!.d20 : d20)
        const check = rolled && guided?.check?.discarded ? { ...rolled, discarded: guided.check.discarded } : rolled
        const posts = cards.map(c => ({ ...monsterEffectRoll(by, effect, c.lines, c.damage, check), ...(check && guided ? { note: [guided.note, effect.offGuard && !effect.check && OFF_GUARD_NOTE].filter(Boolean).join(' · ') || undefined, twiceFrom: guided.twiceFrom } : {}) }))
        if (effect.check?.secret) setSecretRoll(posts[0])
        else for (const post of posts) void postRoll(post)
        const lines = cards.flatMap(c => c.lines)
        // Falha crítica em Trip ou Shove: quem tentou cai.
        const own = effect.check?.self?.[lines[0]?.degree ?? 'fail']
        if (own) outcomes.push({ id: source, degree: lines[0].degree, outcome: own })
        const fed = effect.feed?.heal && (lines[0]?.degree === 'success' || lines[0]?.degree === 'critSuccess') ? effect.feed.heal : 0
        if (fed) outcomes.push({ id: source, outcome: { heal: fed, conditions: [] } })
        const apply = async (again = true) => {
            const dying = dyingFor(effect.attack !== undefined, entries.map(e => ({ id: e.view.combatant.id, final: e.amount,
                degree: outcomes.find(o => o.id === e.view.combatant.id)?.degree })))
            const outcome = entries.length ? await applyTransactional(entries.map(e => ({ ...e, view: autoCtx.current.viewsById.get(e.view.combatant.id) ?? e.view })), posts[0].id) : 'empty'
            if (outcome === 'conflict') {
                // Os PV mudaram em outro aparelho: a página já releu, e nada foi gravado.
                setToast({ text: tr(`${effect.name}: os PV mudaram em outro aparelho e nada foi aplicado.`, `${effect.name}: HP changed on another device and nothing was applied.`),
                    ...(again ? { label: tr('Aplicar', 'Apply'), action: () => void applyEffectRef.current?.() } : {}) })
                return
            }
            if (outcome === 'duplicate') return
            await applyExtras(source, outcomes, entries.length > 0 && outcome !== 'empty')
            if (dying.length) setToast(dyingToast(text, dying))
        }
        applyEffectRef.current = apply
        const text = [`${by} · ${effect.name}`, lines.map(l => !effect.save && !check ? [l.name, ...(l.effects ?? [])].join(' ') : [
            `${l.name}: ${l.degree ? (check && !effect.check ? ATTACK_DEGREE[l.degree] : OUTCOME_LABELS[l.degree].toLowerCase()) : effect.check ? tr('confira a CD', 'check the DC') : check ? tr('confira a CA', 'check the AC') : tr('role a salvaguarda à mão', 'roll the save by hand')}`,
            l.damage ? `−${l.damage}` : '', ...(l.effects ?? [])].filter(Boolean).join(' ')).join(', ')].filter(Boolean).join(' → ')
            + (fed ? tr(` · recupera ${fed} PV`, ` · regains ${fed} HP`) : '')
            + (effect.manual ? tr(' · aplique o resto do dano à mão', ' · apply the remaining damage by hand') : '')
        const pending = entries.length > 0 || outcomes.some(o => o.outcome?.conditions.length || o.outcome?.persistent)
        setToast({ text, ...(pending && !on ? { label: tr('Aplicar', 'Apply'), action: () => void apply() } : {}) })
        if (pending && on) await apply()
    }
    /** Teste sem alvo: a mesa vê o d20 (ou só o mestre, se for secreto) e a iniciativa já entra na ordem. */
    const rollCheck = (view: CombatantView, plain: PlainCheck, guide?: MonsterActions['guide'], mode?: GuideMode) => {
        const { id, name, initiative } = view.combatant
        const die = d20()
        const first = { d20: die, mod: plain.mod, total: die + plain.mod, parts: plain.parts, mythic: false }
        const guided: Pick<TableRoll, 'check' | 'note' | 'twiceFrom'> = guide && mode ? guideCheck(first, guide, mode) : { check: first }
        const check = guided.check!
        const bonus = plain.save ? npcSaveBonus(view, plain.save) : null
        // O grau conta com as características da criatura (sucesso vira crítico); o ajuste do mestre entra pela CD.
        const { roll, degree } = monsterCheckRoll(name, plain, check, plain.save && bonus !== null
            ? n => saveDegree(view, plain.save!, plain.dc! - (plain.mod - bonus), n) : undefined)
        const post = { ...roll, ...guided, ...(guided.note && roll.note ? { note: `${roll.note} · ${guided.note}` } : {}) }
        if (plain.secret) setSecretRoll(post)
        else void postRoll(post)
        if (plain.initiative) dispatch({ type: 'setInitiative', id, value: check.total })
        setToast({ text: `${name} · ${plain.title}: ${check.total}${degree ? ` · ${OUTCOME_LABELS[degree].toLowerCase()}` : ''}`,
            ...(plain.initiative ? { label: tr('Desfazer', 'Undo'), action: () => dispatch({ type: 'setInitiative', id, value: initiative }) } : {}) })
    }
    const [secretRoll, setSecretRoll] = useState<TableRoll | null>(null)
    const perceptionOf = (view: CombatantView): PlainCheck | null => {
        const base = view.combatant.kind === 'npc' ? view.combatant.perception : undefined
        if (base === undefined) return null
        const change = view.mods.total.perception
        const stat = tr('Percepção', 'Perception')
        return { stat, title: tr('Iniciativa', 'Initiative'), initiative: true, mod: base + change,
            parts: [{ label: stat, value: base }, ...(change ? [{ label: tr('Condições', 'Conditions'), value: change }] : [])] }
    }
    // Quem está em 0 ainda não rolou; companheiro de personagem age com o dono, e o mestre digitou o resto.
    const unrolled = isGm ? views.filter(v => v.combatant.kind === 'npc' && !v.combatant.companionOf && !v.combatant.defeated
        && v.combatant.initiative === 0 && perceptionOf(v)) : []
    const applyEffectRef = useRef<(() => Promise<void>) | null>(null)

    // Bloqueio com Escudo esperando o dono da ficha (o mestre pode assumir pela revisão).
    const pendingBlocks = useRef(new Map<string, { roll: TableRoll; monster?: DamageProposal; until: number }>())
    // Salvaguardas básicas esperando jogadores: o d20 dos monstros é rolado UMA vez, na chegada.
    const pendingSaves = useRef(new Map<string, { roll: TableRoll; monster?: DamageProposal; npc: Map<string, SaveAnswer>; until: number; answered?: number; rerolls?: number; rerolledAt?: number }>())
    const [waitingSaves, setWaitingSaves] = useState(0)
    const checkSaves = useCallback(() => {
        autoQueue.current = autoQueue.current.then(async () => {
            for (const [id, pending] of [...pendingSaves.current]) {
                const { isGm: gm, autoOn: on, state: current, viewsById: byId } = autoCtx.current
                if (!gm || !on || Date.now() > pending.until || reviewedRolls().includes(id)) { pendingSaves.current.delete(id); continue }
                const answers = new Map(pending.npc)
                let rerollable = false
                let rerolls = 0
                const pcs = pending.roll.targeting!.ids.filter(t => byId.get(t)?.combatant.kind === 'pc')
                if (pcs.length) {
                    const saves = await fetchRollSaves(id)
                    for (const save of saves ?? []) if (save.response) {
                        answers.set(save.target_id, save.response)
                        if (save.response.was) rerolls += 1
                        else rerollable = true
                    }
                }
                if (rerolls > (pending.rerolls ?? 0)) { pending.rerolls = rerolls; pending.rerolledAt = Date.now() }
                await new Promise((r) => setTimeout(r, 0))
                const resolved = autoResolveSave(pending.roll, autoCtx.current.viewsById, current.combatId ?? null, answers, !!pending.monster)
                if (!resolved.ok && 'waiting' in resolved) continue
                // Quem respondeu ainda pode rerrolar (fortuna): o dano espera um pouco depois da última resposta.
                if (rerollable) {
                    pending.answered ??= Date.now()
                    if (Date.now() - pending.answered < REROLL_MS) continue
                }
                if (Date.now() - (pending.rerolledAt ?? 0) < REROLLED_MS) continue
                pendingSaves.current.delete(id)
                if (pending.monster) {
                    if (resolved.ok) await monsterRef.current.applyMonster(pending.monster, resolved, true)
                    else monsterRef.current.reviewMonster(pending.monster, resolved.reason)
                } else if (resolved.ok) await autoApplyResolved(pending.roll, resolved)
            }
            for (const [id, pending] of [...pendingBlocks.current]) {
                const { isGm: gm, autoOn: on, state: current } = autoCtx.current
                if (!gm || !on || Date.now() > pending.until || reviewedRolls().includes(id)) { pendingBlocks.current.delete(id); continue }
                const answers = await fetchBlocksFor(applyKey(id)!)
                const decisions = new Map((answers ?? []).filter(b => b.answer).map(b => [b.target_id, b.answer!]))
                if (!decisions.size) continue
                await new Promise((r) => setTimeout(r, 0))
                const resolved = autoResolve(pending.roll, autoCtx.current.viewsById, current.combatId ?? null, decisions, !!pending.monster, { flat: () => 20 })
                if (!resolved.ok && resolved.block) continue
                pendingBlocks.current.delete(id)
                if (pending.monster) {
                    if (resolved.ok) await monsterRef.current.applyMonster(pending.monster, resolved, true)
                    else monsterRef.current.reviewMonster(pending.monster, resolved.reason)
                } else if (resolved.ok) await autoApplyResolved(pending.roll, resolved)
            }
            setWaitingSaves(pendingSaves.current.size + pendingBlocks.current.size)
        }).catch(() => { /* fica na revisão */ })
    }, [autoApplyResolved])
    useEffect(() => onSaveActivity(checkSaves), [checkSaves])
    useEffect(() => {
        if (!waitingSaves) return
        const timer = window.setInterval(checkSaves, 5000)
        return () => window.clearInterval(timer)
    }, [waitingSaves, checkSaves])

    useEffect(() => onRollArrival((roll) => {
        // O servidor já resolveu e aplicou: aqui só se avisa, com o desfazer.
        if (roll.verdict?.auto) {
            if (autoCtx.current.isGm && (roll.targeting ?? roll.versus)?.combatId === autoCtx.current.state.combatId) resolvedRef.current(roll)
            return
        }
        const save = basicSave(roll)
        if (save) {
            const { isGm: gm, autoOn: on, state: current, viewsById: byId } = autoCtx.current
            if (!gm || !on || !current.activeId || roll.targeting?.combatId !== current.combatId) return
            if (!current.combatants.some(c => c.kind === 'pc' && c.slug === roll.slug)) return
            const npc = new Map<string, SaveAnswer>()
            for (const id of roll.targeting!.ids) {
                const view = byId.get(id)
                if (!view || view.combatant.kind === 'pc') continue
                const bonus = npcSaveBonus(view, save.key)
                if (bonus === null) return
                npc.set(id, { die: d20(), bonus })
            }
            pendingSaves.current.set(roll.id, { roll, npc, until: Date.now() + 600_000 })
            setWaitingSaves(pendingSaves.current.size + pendingBlocks.current.size)
            checkSaves()
            return
        }
        autoQueue.current = autoQueue.current.then(async () => {
            let prior: DamagePart[] = []
            for (const [i, proposal] of expandRays(roll).entries()) {
                // Um respiro para a tela (e as views) refletirem o impacto anterior.
                await new Promise((r) => setTimeout(r, 0))
                const { isGm: gm, autoOn: on, state: current, viewsById: byId } = autoCtx.current
                if (!gm || !on || !current.activeId || reviewedRolls().includes(proposal.id)) continue
                if (!current.combatants.some(c => c.kind === 'pc' && c.slug === roll.slug)) continue
                // O teste simples que o servidor já mostrou à mesa vale aqui também.
                const flat = roll.verdict?.lines[i]?.flat?.d20 ?? d20()
                const resolved = autoResolve(proposal, byId, current.combatId ?? null, undefined, false, { flat: () => flat, prior })
                if (resolved.ok && flurryMerges(roll)) prior = [...prior, ...resolved.lines.flatMap(l => l.parts ?? [])]
                if (resolved.ok) await autoApplyResolved(proposal, resolved)
                else if (resolved.block && applyKey(proposal.id) && await requestBlock(applyKey(proposal.id)!, resolved.block.id, resolved.block.damage)) {
                    pendingBlocks.current.set(proposal.id, { roll: proposal, until: Date.now() + 600_000 })
                    setWaitingSaves(pendingSaves.current.size + pendingBlocks.current.size)
                }
            }
        }).catch(() => { /* a rolagem segue no feed; o mestre aplica pela revisão */ })
    }), [checkSaves, autoApplyResolved])

    /** A rolagem que o servidor aplicou: relê o que mudou e oferece voltar atrás, do último impacto ao primeiro. */
    const onServerResolved = (roll: TableRoll) => {
        const { lines, kind } = roll.verdict!
        const { ids } = (roll.targeting ?? roll.versus)!
        const slugsHit = state.combatants.flatMap(c => c.kind === 'pc' && ids.includes(c.id) ? [c.slug] : [])
        const reread = async () => {
            await cloud.reload()
            await Promise.all(slugsHit.map(slug => refreshCharacter(slug)))
        }
        const before = new Map(ids.map(id => [id, viewsById.get(id)?.current ?? 0]))
        void reread().then(() => setTimeout(() => {
            for (const [id, hp] of before) if (hp > 0 && autoCtx.current.viewsById.get(id)?.current === 0) collectDowned(id)
        }, 0))
        const hurt = lines.some(l => l.damage || l.healed || l.after?.stage || l.after?.state === 'onset' || l.effects?.length || l.crits?.some(f => f.effects?.length))
        setToast({
            text: `${roll.by} · ${roll.title}: ${lines.map(l => `${l.name}${l.degree ? ` (${(kind === 'attack' ? ATTACK_DEGREE : OUTCOME_LABELS)[l.degree].toLowerCase()})` : ''}${l.damage ? ` −${l.damage}` : l.healed ? ` +${l.healed}` : ''}${followUps(l).map(f => ` · ${followUpText(l.name, f)}${f.effects?.length ? `: ${f.effects.join(', ')}` : ''}${f.damage ? ` −${f.damage}` : ''}`).join('')}${roll.versus && l.effects ? ` · ${l.effects.join(', ')}` : ''}`).join(', ')}.`,
            ...(hurt ? { label: tr('Desfazer', 'Undo'), action: () => void (async () => {
                for (const key of roll.targeting ? expandRays(roll).map(r => r.id).reverse() : [roll.id]) {
                    const result = await undoCombatChanges(key)
                    if (!result || result.status === 'conflict') {
                        setToast({ text: tr('Os alvos mudaram depois do dano: confira os PV à mão.', 'The targets changed after the damage: check HP by hand.') })
                        break
                    }
                }
                await reread()
            })() } : {}),
        })
    }
    resolvedRef.current = onServerResolved

    const undoLastDamage = async () => {
        const last = lastDamage
        setLastDamage(last?.before ?? null)
        if (!last) return
        if (!last.applied) {
            for (const entry of last.entries) entry.restore()
            for (const extra of last.extras ?? []) extra.restore()
            return
        }
        const result = await undoCombatChanges(last.applied.key)
        if (result?.status === 'applied') {
            adoptPcChanges(last.applied.changes, 'before', result.fields)
            await cloud.reload()
            for (const extra of last.extras ?? []) extra.restore()
            return
        }
        await cloud.reload()
        setToast({ text: result?.status === 'conflict'
            ? tr('Os alvos mudaram depois do dano: o desfazer não mexeu em nada.', 'The targets changed after the damage: undo changed nothing.')
            : result?.status === 'duplicate' ? tr('Esse dano já foi desfeito.', 'That damage was already undone.')
            : tr('Não deu para desfazer agora. Tente de novo.', 'Could not undo right now. Try again.') })
    }

    /** Bloqueio feito no próprio cartão: avisa quando quebra, com "Desfazer". */
    const onShieldBlocked = (view: CombatantView, result: BlockResult, before: ShieldBefore) => {
        const tail = result.destroyed ? tr(' Escudo DESTRUÍDO.', ' Shield DESTROYED.') : result.broke ? tr(' Escudo QUEBRADO.', ' Shield BROKEN.') : ''
        setToast({
            text: tr(`${view.combatant.name}${result.destructive ? ' (Bloqueio Destrutivo)' : ''}: Dureza segurou ${result.absorbed} · escudo −${result.toShield} · PV −${result.toCreature}.${tail}`, `${view.combatant.name}${result.destructive ? ' (Destructive Block)' : ''}: Hardness absorbed ${result.absorbed} · shield −${result.toShield} · HP −${result.toCreature}.${tail}`),
            label: tr('Desfazer', 'Undo'),
            action: () => {
                view.restoreShield(before.shield)
                view.setVitals(before.current, before.temp)
            },
        })
    }

    /**
     * PF2e RAW: um personagem que cai a 0 PV fica Morrendo 1 + o valor de
     * Ferido que já tinha; um NPC simplesmente morre. A sugestão nunca é
     * automática — quem decide é o GM.
     */
    const flushDowned = () => {
        const ids = downedRef.current
        downedRef.current = []
        const first = ids.map((id) => viewsById.get(id)).find(Boolean)
        if (!first) return

        const others = ids.length > 1 ? tr(` (+${ids.length - 1} caíram junto)`, ` (+${ids.length - 1} went down too)`) : ''

        if (first.combatant.kind === 'npc') {
            setToast({
                text: tr(`${first.combatant.name} chegou a 0 PV.${others}`, `${first.combatant.name} reached 0 HP.${others}`),
                label: tr('Marcar derrotado', 'Mark defeated'),
                action: () => dispatch({ type: 'setDefeated', id: first.combatant.id, value: true }),
            })
            return
        }

        const dying = 1 + (first.conditions.wounded ?? 0)
        setToast({
            text: tr(`${first.combatant.name} caiu a 0 PV.${others}`, `${first.combatant.name} dropped to 0 HP.${others}`),
            label: tr(`Aplicar Morrendo ${dying}`, `Apply Dying ${dying}`),
            action: () => first.setCondition('dying', dying),
        })
    }
    flushRef.current = flushDowned

    const applyHeal = (mode: 'heal' | 'temp', amount: number) => {
        for (const view of targets) {
            if (mode === 'heal') view.applyHealing(amount)
            else view.setTemp(amount)
        }
    }

    const applyCondition = (conditionId: string, value: number, rounds: number | null) => {
        for (const view of targets) {
            view.setCondition(conditionId, value)
            view.setDuration(conditionId, rounds)
        }
    }

    // --- Render --------------------------------------------------------------

    const toggleSelect = (id: string) => setSelected((prev) => {
        const next = new Set(prev)
        if (next.has(id)) next.delete(id)
        else next.add(id)
        return next
    })

    const conditionsView = conditionsFor ? viewsById.get(conditionsFor) : null
    const afflictionsView = afflictionsFor ? viewsById.get(afflictionsFor) : null
    const persistentView = persistentFor ? viewsById.get(persistentFor) : null

    return (
        <EncounterSkin>
        <Container maxWidth="lg" disableGutters sx={{ pb: 2 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, flexWrap: 'wrap', mb: 2 }}>
                <Typography variant="h3" component="h1" sx={{ flex: '1 1 auto', fontFamily: displayFont, fontWeight: 700 }}>
                    {tr('Iniciativa', 'Initiative')}
                </Typography>
                <EncounterMapPicker mapId={mapId} onChange={switchMap} cloud={cloud.status} />
            </Box>

            <EncounterToolbar
                round={state.round}
                active={active}
                next={next}
                order={activeOrder(state)}
                total={views.length}
                compact={compact}
                onCompact={() => { setExpanded(new Set()); setCompact(!compact) }}
                pending={views.filter(v => v.afflictions.some(a => a.roundsLeft === 0) || v.persistent.some(p => p.checkDue))}
                onReveal={id => setExpanded(prev => new Set(prev).add(id))}
                wraps={wraps}
                tokenOf={c => c.kind === 'pc' ? party.snapshot[c.slug]?.token : c.tokenImage}
                onAdd={tab => { setAddTab(tab); setDialog('add') }}
                onStart={() => {
                    dispatch({ type: 'start', combatId: crypto.randomUUID() })
                    // O primeiro da ordem começa o turno: se for personagem, as ações dele voltam.
                    const first = activeOrder(state)[0]
                    if (first?.kind === 'pc') party.startTurn(first.slug)
                }}
                unrolled={unrolled.length}
                onRollInitiative={() => { for (const view of unrolled) rollCheck(view, perceptionOf(view)!) }}
                onNext={handleNext}
                onPrev={() => dispatch({ type: 'prevTurn' })}
                onSort={() => dispatch({ type: 'sortByInitiative' })}
                onRefresh={() => { void party.refresh(); void refreshCompanions() }}
                onEnd={() => setDialog('end')}
            />

            {isGm && undoable && lastDamage && (
                <Button fullWidth variant="outlined" sx={{ mb: 1 }} onClick={() => { void undoLastDamage() }}>
                    {!lastDamage.entries.length ? tr('Desfazer últimas condições', 'Undo last conditions') : <>
                        {lastDamage.entries.some(e => e.lost < 0) ? tr('Desfazer última cura', 'Undo last healing') : tr('Desfazer último dano', 'Undo last damage')} · {lastDamage.entries.reduce((n, e) => n + Math.abs(e.lost), 0)} {tr('PV', 'HP')}
                        {!!lastDamage.extras?.length && tr(' e condições', ' and conditions')}
                    </>}
                </Button>
            )}

            {isGm && state.combatId && (
                <FormControlLabel sx={{ mb: 1, display: 'flex' }} control={<Switch size="small" checked={autoOn} onChange={(_, on) => {
                    dispatch({ type: 'setManual', value: !on })
                }} />} label={<Typography variant="body2">
                    {tr('Resolver sozinho: conferir a CA, rolar as salvaguardas e aplicar o dano', 'Resolve automatically: check AC, roll saves and apply damage')}
                    {waitingSaves > 0 && tr(` · aguardando ${waitingSaves} resposta(s) de jogador`, ` · waiting for ${waitingSaves} player answer(s)`)}
                </Typography>} />
            )}

            {monsterOpen.map(p => (
                <Box key={p.id} sx={{ display: 'flex', gap: 1, mb: 1 }}>
                    <Button fullWidth variant="outlined" sx={{ minWidth: 0, overflowWrap: 'anywhere' }} onClick={() => reviewMonster(p)}>
                        {tr('Conferir', 'Review')} · {p.by} · {p.title} → {p.targeting!.ids.map(id => viewsById.get(id)?.combatant.name).join(', ')}
                    </Button>
                    <Button color="inherit" onClick={() => {
                        if (p.targeting?.save) withdrawMonsterSaves(p.id)
                        pendingSaves.current.delete(p.id)
                        pendingBlocks.current.delete(p.id)
                        setWaitingSaves(pendingSaves.current.size + pendingBlocks.current.size)
                        closeMonster(p.id)
                    }}>{tr('Descartar', 'Discard')}</Button>
                </Box>
            ))}

            {proposals.map(r => (
                <Button key={r.id} fullWidth variant="outlined" sx={{ mb: 1, overflowWrap: 'anywhere' }}
                    onClick={() => {
                        setSelected(new Set(r.targeting!.ids))
                        setProposal(r)
                        setDialog('damage')
                    }}>
                    {tr('Conferir', 'Review')} · {r.by} · {r.title} → {r.targeting!.ids.map(id => viewsById.get(id)?.combatant.name).join(', ')}
                </Button>
            ))}

            {views.length > 0 && (
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.25 }}>
                    {/* Coluna única de propósito: a ordem de turnos É a lista, e
                        em várias colunas o olho perde quem age depois de quem.
                        Rolar vira o gesto de ver os próximos turnos. */}
                    {views.map((view) => {
                        const pending = view.combatant.kind === 'npc' ? pendingTwice(rolls, view.combatant.id) : null
                        const guide = pending ? { ...pending, will: npcSaveBonus(view, 'will') } : undefined
                        return <CombatantCard
                            key={view.combatant.id}
                            view={view}
                            onRollInitiative={isGm && perceptionOf(view) ? () => rollCheck(view, perceptionOf(view)!) : undefined}
                            monsterActions={isGm && view.combatant.kind === 'npc' ? {
                                started: !!state.combatId && !!state.activeId,
                                check: (check, mode) => rollCheck(view, check, guide, mode),
                                targets: views.filter(v => !v.combatant.defeated && (v.current > 0 || v.combatant.kind === 'pc'))
                                    .map((target) => {
                                        const { combatant: c, conditions } = target
                                        return {
                                            id: c.id, name: c.name, foe: onPartySide(c) !== onPartySide(view.combatant), ...(c.id === view.combatant.id ? { self: true as const } : {}), ...portraitOf(target),
                                            helpless: ['restrained', 'paralyzed', 'unconscious'].some(id => (conditions[id] ?? 0) > 0),
                                        }
                                    }),
                                guide,
                                attack: (id, strike, map, foe, extra, follows, mode) => {
                                    const attack = monsterAttack(state.combatId!, view.combatant.name, id, strike, map, { mods: view.mods, ...foe, extra })
                                    if (!attack) {
                                        setToast({ text: tr('Fórmula não reconhecida. Use dano manual.', 'Unknown formula. Use manual damage.') })
                                        return
                                    }
                                    void (async () => {
                                        const degree = await rollMonster({ ...attack, ...(guide && mode ? guideCheck(attack.check!, guide, mode) : {}), source: view.combatant.id })
                                        for (const follow of follows ?? []) {
                                        if (follow.onHit && degree !== 'success' && degree !== 'critSuccess') {
                                            // Sem o grau (alvo oculto, CA desconhecida) o mestre decide se acertou.
                                            if (!degree) setToast({ text: follow.effect.check ? tr(`Se acertar, role ${follow.effect.name} pela perícia Atletismo da ficha.`, `On a hit, roll ${follow.effect.name} with the Athletics skill on the sheet.`)
                                                : tr(`Se acertar, use ${follow.effect.name} para a salvaguarda.`, `On a hit, use ${follow.effect.name} for the save.`) })
                                            continue
                                        }
                                        const { withCastModifiers } = await import('./monsterCast')
                                        // Um respiro para as views refletirem o dano do Golpe: os PV do veneno partem dele.
                                        await new Promise((r) => setTimeout(r, 0))
                                        await rollEffect(view.combatant.name, view.combatant.id, follow.targets, withCastModifiers(follow.effect, view.mods))
                                        }
                                    })()
                                },
                                cast: (ids, cast, mode) => {
                                    // Só ao clicar: o leitor de magias mora no chunk do painel.
                                    void import('./monsterCast').then(async ({ castProposal, splitByChoice, withCastModifiers }) => {
                                        // Harm só passa pela cura se há morto-vivo entre os alvos: sem ele, é a salvaguarda básica de sempre.
                                        const cures = cast.heal && (!/^harm$/i.test(cast.name) || ids.some(id => { const c = viewsById.get(id)?.combatant; return c && healDefault(c, { heal: 1, damage: 1, type: 'void' }) === 'heal' }))
                                        const next = castProposal(state.combatId!, view.combatant.name, withCastModifiers(cures ? cast : { ...cast, heal: undefined }, view.mods), ids)
                                        if (!next) return
                                        const bonusOf = (id: string, key: 'fortitude' | 'reflex' | 'will') => { const at = viewsById.get(id); return at ? npcSaveBonus(at, key) : null }
                                        for (const p of splitByChoice(next, cast.save?.or, bonusOf)) await rollMonster({ ...p, ...(p.check && guide && mode ? guideCheck(p.check, guide, mode) : {}), source: view.combatant.id })
                                    })
                                },
                                effect: (ids, effect, mode) => {
                                    void import('./monsterCast').then(({ withCastModifiers }) => rollEffect(view.combatant.name, view.combatant.id, ids, withCastModifiers(effect, view.mods), guide, mode))
                                },
                            } : undefined}
                            token={view.combatant.kind === 'pc' ? party.snapshot[view.combatant.slug]?.token : view.combatant.tokenImage}
                            compact={compact}
                            expanded={expanded.has(view.combatant.id)}
                            onExpand={() => setExpanded(prev => {
                                const ids = new Set(prev)
                                if (ids.has(view.combatant.id)) ids.delete(view.combatant.id)
                                else ids.add(view.combatant.id)
                                return ids
                            })}
                            selected={selected.has(view.combatant.id)}
                            onToggleSelect={() => toggleSelect(view.combatant.id)}
                            onSetInitiative={(value) =>
                                dispatch({ type: 'setInitiative', id: view.combatant.id, value })}
                            onMove={(dir) => dispatch({ type: 'move', id: view.combatant.id, dir })}
                            onDelay={() => handleDelay(view.combatant.id)}
                            onRejoin={() => dispatch({ type: 'returnFromDelay', id: view.combatant.id })}
                            onToggleDefeated={() => dispatch({
                                type: 'setDefeated',
                                id: view.combatant.id,
                                value: !view.combatant.defeated,
                            })}
                            onDuplicate={() => dispatch({ type: 'duplicate', id: view.combatant.id })}
                            onShieldBlocked={onShieldBlocked}
                            onSaveShield={(shield) => dispatch({ type: 'patch', id: view.combatant.id, patch: { shield } })}
                            onTokenImage={(url) => setTokenImage(view.combatant.id, url)}
                            onTokenError={(text) => setToast({ text })}
                            hasMap={mapId !== null}
                            onRemove={() => {
                                dispatch({ type: 'remove', id: view.combatant.id })
                                setSelected((prev) => {
                                    const next = new Set(prev)
                                    next.delete(view.combatant.id)
                                    return next
                                })
                            }}
                            onOpenConditions={() => setConditionsFor(view.combatant.id)}
                            onOpenAfflictions={() => setAfflictionsFor(view.combatant.id)}
                            onOpenPersistent={() => setPersistentFor(view.combatant.id)}
                        />
                    })}
                </Box>
            )}

            <Box component="details" sx={{ mt: 2, fontSize: 14, color: ink.secondary, '& summary': { cursor: 'pointer', fontWeight: 600, py: 1 } }}>
                <summary>{tr('Como o encontro se conecta ao mapa e à ficha?', 'How does the encounter connect to the map and sheet?')}</summary>
                {tr('Um encontro por mapa de combate, salvo na nuvem: abre igual em qualquer aparelho da mesa. Os PV e as condições dos personagens também são da mesa: aparecem na Ficha Virtual de quem estiver jogando, nos dois sentidos. Com um mapa escolhido, cada combatente vira um token nele.', 'One encounter per battle map, saved in the cloud: it opens the same on any device at the table. The characters\' HP and conditions also belong to the table: they show up on the Virtual Sheet of whoever is playing, both ways. With a map chosen, each combatant becomes a token on it.')}</Box>

            {selected.size > 0 && (
                <BulkActionBar
                    count={selected.size}
                    onDamage={() => { setProposal(undefined); setDialog('damage') }}
                    onHeal={() => setDialog('heal')}
                    onCondition={() => setDialog('condition')}
                    onClear={() => setSelected(new Set())}
                />
            )}

            {secretRoll && <Dialog open onClose={() => setSecretRoll(null)} aria-label={tr('Rolagem secreta', 'Secret roll')}
                slotProps={{ paper: { sx: { m: 1.5, bgcolor: 'transparent', backgroundImage: 'none', boxShadow: 'none' } } }}>
                <RollCard key={secretRoll.id} roll={{ ...secretRoll, sub: [tr('Só você vê', 'Only you see this'), secretRoll.sub].filter(Boolean).join(' · ') }}
                    linked={false} onClose={() => setSecretRoll(null)} />
            </Dialog>}

            <AfflictionDialog
                open={afflictionsView !== null && afflictionsView !== undefined}
                targetName={afflictionsView?.combatant.name ?? null}
                onClose={() => setAfflictionsFor(null)}
                onApply={(affliction) => afflictionsView?.addAffliction(affliction)}
            />

            <PersistentDamageDialog
                open={persistentView !== null && persistentView !== undefined}
                targetName={persistentView?.combatant.name ?? null}
                onClose={() => setPersistentFor(null)}
                onApply={(entry) => persistentView?.setPersistent([...persistentView.persistent, entry])}
            />

            <AddCombatantDialog tab={addTab} onTab={setAddTab}
                open={dialog === 'add'}
                onClose={() => setDialog(null)}
                onAdd={(combatants) => { void addWithCompanions(combatants) }}
                existingSlugs={slugs}
            />

            {proposal?.targeting?.heal && <HealTargetsDialog
                key={proposal.id}
                proposal={proposal}
                open={dialog === 'damage' && proposal.targeting.combatId === state.combatId}
                onClose={() => { setProposal(undefined); setDialog(null) }}
                targets={targets}
                portraitOf={portraitOf}
                onApply={(entries, summary) => {
                    if (!('at' in proposal)) {
                        const cure = proposal
                        const lines = summary.map(l => ({ id: l.id, name: viewsById.get(l.id)?.combatant.name ?? '?', final: l.damage, degree: l.degree, healed: l.healed }))
                        void applyTransactional(entries, cure.id).then(outcome => {
                            if (outcome === 'conflict') return
                            closeMonster(cure.id)
                            if (outcome !== 'duplicate') void postRoll(monsterResultRoll(cure, linesOf(cure, lines)))
                        })
                        return
                    }
                    setReviewed(rememberReview(proposal.id, reviewedRolls()))
                    void applyReviewed(entries, proposal.id, summary)
                }}
            />}

            <BulkDamageDialog
                key={JSON.stringify([mapId, state.combatId, proposal?.id, targets.map(v => v.combatant.id).sort()])}
                proposal={proposal}
                open={dialog === 'damage' && !proposal?.targeting?.heal && (!proposal || proposal.targeting?.combatId === state.combatId)}
                onClose={() => {
                    setProposal(undefined)
                    setDialog(null)
                }}
                targets={targets}
                portraitOf={portraitOf}
                onApply={(entries, summary) => {
                    if (proposal && 'at' in proposal) {
                        if (reviewedRolls().includes(proposal.id)) {
                            setToast({ text: tr('Rolagem já conferida neste aparelho.', 'Roll already reviewed on this device.') })
                            setReviewed(reviewedRolls())
                            return
                        }
                        setReviewed(rememberReview(proposal.id, reviewed))
                        void applyReviewed(entries, proposal.id, summary)
                        return
                    }
                    // Rolagem de monstro: a mesa já viu os dados; agora vê o resultado que o mestre confirmou.
                    if (proposal && applyKey(proposal.id)) {
                        const attack = proposal
                        pendingSaves.current.delete(attack.id)
                        pendingBlocks.current.delete(attack.id)
                        // O mestre pode ter virado um erro em acerto: com dano e sem o grau, vale o acerto comum.
                        const lines = (summary ?? []).map(l => ({ id: l.id, name: viewsById.get(l.id)?.combatant.name ?? '?', final: l.damage,
                            degree: l.degree ?? (attack.check && l.damage > 0 ? 'success' as const : undefined) }))
                        const dying = dyingFor(!!attack.check, lines)
                        void applyTransactional(withLasting(attack, entries, lines), attack.id).then(async outcome => {
                            if (outcome === 'conflict') return
                            closeMonster(attack.id)
                            if (outcome === 'duplicate') return
                            void postRoll(monsterResultRoll(attack, linesOf(attack, lines)))
                            await applyExtras(attack.source, lines.map(l => ({ id: l.id, outcome: outcomeOf(attack.after, !!attack.check, l.degree) })), outcome !== 'empty' && entries.length > 0)
                            if (dying.length) setToast(dyingToast(`${attack.by} · ${attack.title}`, dying))
                        })
                        return
                    }
                    applyDamage(entries)
                }}
            />

            <BulkHealDialog
                open={dialog === 'heal'}
                onClose={() => setDialog(null)}
                targets={targets}
                onApply={applyHeal}
            />

            <BulkConditionDialog
                open={dialog === 'condition'}
                onClose={() => setDialog(null)}
                targets={targets}
                onApply={applyCondition}
            />

            {conditionsView && (
                <ConditionsDialog
                    open
                    onClose={() => setConditionsFor(null)}
                    state={conditionsView.conditions}
                    onToggle={conditionsView.toggleCondition}
                    onAdjust={conditionsView.adjustCondition}
                />
            )}

            <Dialog open={dialog === 'end'} onClose={() => setDialog(null)}>
                <DialogTitle sx={{ fontWeight: 700 }}>{tr('Encerrar o combate?', 'End the combat?')}</DialogTitle>
                <DialogContent>
                    <DialogContentText>
                        {tr('A lista de combatentes e a rodada são apagadas. Os PV e as condições dos personagens continuam como estão, na mesa.', 'The combatant list and the round are cleared. The characters\' HP and conditions stay as they are, at the table.')}</DialogContentText>
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setDialog(null)}>{tr('Cancelar', 'Cancel')}</Button>
                    <Button
                        color="error"
                        variant="contained"
                        onClick={() => {
                            dispatch({ type: 'endEncounter' })
                            setSelected(new Set())
                            setExpanded(new Set())
                            setDialog(null)
                        }}
                    >
                        {tr('Encerrar', 'End')}</Button>
                </DialogActions>
            </Dialog>

            {/* Aviso próprio, no topo: o dano automático e a queda a 0 PV podem
                cair no MESMO handler (um veneno que derruba), e disputando um
                Snackbar só um dos dois sumiria antes de ser lido. */}
            <Snackbar
                open={!!autoDamage}
                autoHideDuration={10000}
                onClose={() => setAutoDamage(null)}
                message={autoDamage ? describeAutoDamage(autoDamage) : ''}
                anchorOrigin={{ vertical: 'top', horizontal: 'center' }}
                action={autoDamage ? (
                    <Button
                        size="small"
                        sx={{ color: gold.bright }}
                        onClick={() => { autoDamage.undo(); setAutoDamage(null) }}
                    >
                        {tr('Desfazer', 'Undo')}</Button>
                ) : undefined}
            />

            <Snackbar
                open={!!toast}
                autoHideDuration={8000}
                onClose={() => setToast(null)}
                message={toast?.text}
                anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
                action={toast?.action ? (
                    <Button
                        size="small"
                        sx={{ color: gold.bright }}
                        onClick={() => { toast.action?.(); setToast(null) }}
                    >
                        {toast.label}
                    </Button>
                ) : undefined}
            />
        </Container>
        </EncounterSkin>
    )
}

/**
 * Montar e conduzir o encontro é do mestre. O jogador recebe do servidor um encontro sem os números dos monstros, então
 * vê uma tela só de leitura: nada daqui passa pelo `localStorage` nem pela sincronização do encontro.
 */
export const InitiativePage = () => useRole().isGm ? <GmInitiative /> : <PlayerInitiative />
