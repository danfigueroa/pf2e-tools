import { MAGUS_COLOR, ROGUE_COLOR, TOKEN_NPC, TOKEN_PC, SHIELD_COLOR, INVESTIGATOR_COLOR } from '../../../theme'

const styles = [
    [/barbar|bárbar/i, 'horns', TOKEN_NPC],
    [/ranger|patrulh/i, 'hood', TOKEN_PC],
    [/rogue|ladin/i, 'mask', ROGUE_COLOR],
    [/fighter|guerreir|champion|campe/i, 'helm', SHIELD_COLOR],
    [/psych|psíqu|monk|monge/i, 'crown', INVESTIGATOR_COLOR],
] as const

export function recruitStyle(klass: string) {
    const [, shape, tint] = styles.find(([pattern]) => pattern.test(klass)) ?? [null, 'star', MAGUS_COLOR]
    return { shape, tint }
}
