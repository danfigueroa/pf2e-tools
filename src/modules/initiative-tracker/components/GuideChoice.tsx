import { CombatChoice as Choice } from '../../../components/CombatChoices'
import { tr } from '../../../i18n'
import type { GuideMode, MonsterActions } from '../monsterAttack'

const signed = (n: number) => (n >= 0 ? `+${n}` : `−${-n}`)

/** O Guide the Timeline de um jogador à espera do próximo ataque ou perícia do monstro. */
export const GuideChoice = ({ guide, value, onChange }: { guide: NonNullable<MonsterActions['guide']>; value: GuideMode; onChange: (mode: GuideMode) => void }) => (
    <Choice<GuideMode> vertical value={value} onChange={onChange}
        label={guide.keep === 'high' ? tr(`Guide the Timeline de ${guide.by}: 2d20, vale o maior`, `${guide.by}'s Guide the Timeline: 2d20, keep the higher`)
            : tr(`Guide the Timeline de ${guide.by}: 2d20, vale o menor, salvo Vontade${guide.dc ? ` CD ${guide.dc}` : ''}`, `${guide.by}'s Guide the Timeline: 2d20, keep the lower, unless Will${guide.dc ? ` DC ${guide.dc}` : ''}`)}
        options={guide.keep === 'high' ? [['apply', tr('Usar nesta rolagem', 'Use on this roll')], ['off', tr('Não usar (passou o prazo)', 'Don\'t use (time ran out)')]] : [
            ...(guide.will !== null && guide.dc ? [['roll', tr(`Rolar a Vontade (${signed(guide.will)})`, `Roll the Will save (${signed(guide.will)})`)] as [GuideMode, string]] : []),
            ['apply', tr('Falhou na Vontade', 'Failed the Will save')], ['resisted', tr('Passou na Vontade', 'Succeeded at the Will save')],
            ['off', tr('Não usar (passou o prazo)', 'Don\'t use (time ran out)')]]} />
)
