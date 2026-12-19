import { Stack, Typography } from '@mui/material'
import { tr } from '../i18n'
import type { CompanionBlock } from '../pathbuilder/companionBlock'
import { translateSenses, translateSkill } from '../modules/character-viewer/companionStats'
import { translateDamageString, translateSize, translateSpeedType, translateTrait } from '../modules/transformation-statblock/i18n'

const signed = (n: number) => n >= 0 ? `+${n}` : String(n)
const attributeLabels: Record<string, string> = {
    str: tr('FOR', 'STR'), dex: tr('DES', 'DEX'), con: 'CON', int: 'INT', wis: tr('SAB', 'WIS'), cha: tr('CAR', 'CHA'),
}

// Fichas de upload também podem conter um bloco parcial. Mostre apenas os campos legíveis.
export function SpecialCompanionBlock({ block }: { block: CompanionBlock }) {
    const numbers = (values: Record<string, number>, format: (label: string, value: number) => string) =>
        Object.entries(values ?? {}).filter(([, n]) => Number.isFinite(n)).map(([key, n]) => format(key, n)).join(' · ')
    const strings = (values?: string[]) => Array.isArray(values) ? values.filter((s) => typeof s === 'string') : []
    const label = (value: string) => tr(typeof block.pt?.[value] === 'string' ? block.pt[value] : value, value)
    if (!Number.isFinite(block.ac)) return null
    return <Stack spacing={0.5}>
        <Typography variant="body2"><b>{tr('CA', 'AC')} {block.ac}</b>
            {Number.isFinite(block.hp) && ` · ${tr('PV', 'HP')} ${block.hp}`}
            {typeof block.size === 'string' && ` · ${translateSize(block.size.charAt(0).toUpperCase() + block.size.slice(1))}`}</Typography>
        <Typography variant="body2">{numbers({ [tr('Fortitude', 'Fortitude')]: block.fortitude, [tr('Reflexos', 'Reflex')]: block.reflex,
            [tr('Vontade', 'Will')]: block.will, [tr('Percepção', 'Perception')]: block.perception }, (label, n) => `${label} ${signed(n)}`)}</Typography>
        <Typography variant="body2">{numbers(block.abilities, (key, n) => `${attributeLabels[key.toLowerCase()] ?? key} ${signed(n)}`)}</Typography>
        <Typography variant="body2">{numbers(block.skills, (key, n) => `${translateSkill(key.charAt(0).toUpperCase() + key.slice(1))} ${signed(n)}`)}</Typography>
        <Typography variant="body2">{numbers(block.speeds, (key, n) => `${translateSpeedType(key)} ${n} ${tr('pés', 'ft.')}`)}</Typography>
        {strings(block.senses).length > 0 && <Typography variant="body2">{strings(block.senses).map((s) => label(s) === s ? translateSenses(s) : label(s)).join(' · ')}</Typography>}
        {Array.isArray(block.strikes) && block.strikes.map((strike, i) => strike && typeof strike.name === 'string' && typeof strike.damage === 'string' &&
            <Typography key={i} variant="body2"><b>{label(strike.name)} {signed(strike.attack)}</b> · {translateDamageString(strike.damage)} {strings(strike.traits).map(translateTrait).join(', ')}</Typography>)}
        {strings(block.propertyRunes).length > 0 && <Typography variant="body2">{tr('Runas de propriedade', 'Property runes')} · {strings(block.propertyRunes).join(', ')}</Typography>}
        {strings(block.features).length > 0 && <Typography variant="body2">{strings(block.features).map(label).join(' · ')}</Typography>}
    </Stack>
}
