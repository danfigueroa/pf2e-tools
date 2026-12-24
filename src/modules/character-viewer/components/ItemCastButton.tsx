import { useState } from 'react'
import { Alert, Button, Snackbar } from '@mui/material'
import { AutoFixHigh as CastIcon } from '@mui/icons-material'
import { gold } from '../../../theme'
import type { BuildInfo } from '../../../pathbuilder/types'
import { fetchSpellDescription } from '../../../services/descriptions'
import { usesKeyFor } from '../charId'
import type { ConditionModifiers } from '../conditions'
import { actionSymbol } from '../helpers'
import { itemCasterInfo, usesText, type ItemSpell } from '../itemSpells'
import type { RollRequest } from './RollDialog'
import { useUses } from './useUses'
import { tr } from '../../../i18n'

/**
 * Conjura a magia de um item: abre a rolagem da magia, que paga as ações e o uso do ITEM (não os slots) e
 * aplica o efeito. Gasto, o botão devolve o uso — o app não conta horas nem minutos.
 */
export const ItemCastButton = ({ build, mods, spell, onRoll, named }: {
    build: BuildInfo
    mods: ConditionModifiers
    spell: ItemSpell
    onRoll: (req: RollRequest) => void
    /** No Inventário o botão diz a magia; na aba Magias ela já está ao lado. */
    named?: boolean
}) => {
    const uses = useUses(usesKeyFor(build))
    const [busy, setBusy] = useState(false)
    const [failed, setFailed] = useState(false)
    const { resource } = spell
    const used = uses.usedOf(resource.key)
    const spent = resource.total != null && used + resource.cost > resource.total
    const canReturn = spent && used >= resource.cost

    const click = async (e: React.MouseEvent) => {
        e.stopPropagation()
        if (canReturn) { uses.add(resource.key, -resource.cost); return }
        setBusy(true)
        const desc = await fetchSpellDescription(spell.spell).catch(() => null)
        setBusy(false)
        if (!desc) { setFailed(true); return }
        const caster = itemCasterInfo(build, spell, mods)
        onRoll({ kind: 'spell', name: spell.spell, dc: caster.dc || undefined, attack: caster.attackInfo ?? null, spell: desc, castRank: spell.rank, cast: resource })
    }
    const symbol = resource.actions ? actionSymbol(resource.actions) : ''

    return (
        <>
            <Button
                size="small"
                variant={spent ? 'outlined' : 'contained'}
                startIcon={spent ? undefined : <CastIcon />}
                disabled={busy || (spent && !canReturn)}
                onClick={(e) => { void click(e) }}
                onKeyDown={(e) => e.stopPropagation()}
                aria-label={canReturn ? tr(`${spell.spell} de ${spell.item} já usada — devolver`, `${spell.spell} from ${spell.item} already used — give it back`)
                    : tr(`Conjurar ${spell.spell} com ${spell.item}`, `Cast ${spell.spell} with ${spell.item}`)}
                title={canReturn ? tr('Já usada — toque para devolver', 'Already used — tap to give it back') : usesText(spell, used)}
                sx={{ fontWeight: 700, minWidth: 0, ...(spent ? { color: gold.deep, borderColor: gold.main } : {}) }}
            >
                {named ? `${spell.spell} ${spell.cast.charges ? `(rank ${spell.rank}) ` : ''}` : ''}
                {canReturn ? tr('Usada ↺', 'Used ↺') : named ? symbol : `${tr('Conjurar', 'Cast')} ${symbol}`}
            </Button>
            <Snackbar open={failed} autoHideDuration={6000} onClose={() => setFailed(false)} anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}>
                <Alert severity="error" onClose={() => setFailed(false)}>{tr(`Não deu para carregar ${spell.spell}. Nada foi gasto.`, `Couldn't load ${spell.spell}. Nothing was spent.`)}</Alert>
            </Snackbar>
        </>
    )
}
