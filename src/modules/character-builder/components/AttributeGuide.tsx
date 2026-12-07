import { useState } from 'react';
import { Box, ButtonBase } from '@mui/material';
import { ExpandMore as OpenIcon } from '@mui/icons-material';
import { ink, rule } from '../../../theme';
import { tr } from '../../../i18n';
import { SKILLS } from '../../character-viewer/checks';
import { attributeLabel } from '../engine/attributes';
import { proficiencyBonus, rankName } from '../engine/compile';
import { ATTRIBUTES, SKILL_ATTRIBUTE, type AttributeKey, type Rank } from '../engine/types';
import { Label } from './ui';
import { cardSx, signed } from './uiTokens';

/** O que cada modificador soma (Player Core pg. 17). As perícias vêm de SKILL_ATTRIBUTE, a mesma tabela do motor. */
const AFFECTS: Record<AttributeKey, string> = {
  str: tr('Força física: dano corpo a corpo e quanto você carrega (Volume).', 'Physical power: melee damage and how much you can carry (Bulk).'),
  dex: tr('Agilidade e reflexos: CA (até o limite da armadura), Reflexos e ataques à distância e com armas acuidade.', 'Agility and reflexes: AC (up to the armor cap), Reflex and ranged and finesse attacks.'),
  con: tr('Saúde e vigor: PV a cada nível e Fortitude.', 'Health and stamina: Hit Points every level and Fortitude.'),
  int: tr('Raciocínio: perícias treinadas e idiomas a mais. Soma também nos Lores.', 'Reasoning: extra trained skills and languages. Also adds to Lore skills.'),
  wis: tr('Bom senso e intuição: Percepção e Vontade.', 'Common sense and intuition: Perception and Will.'),
  cha: tr('Magnetismo pessoal: perícias sociais.', 'Personal magnetism: social skills.'),
};

const RANKS: Rank[] = [0, 1, 2, 3, 4];

/**
 * "Como os números funcionam", recolhido por padrão: o que cada atributo soma, o atributo-chave e os graus de
 * proficiência com o valor no nível atual (Player Core pg. 11 e 17), para montar a ficha sem abrir o livro.
 */
export function AttributeGuide({ level, keyAttribute, casting }: { level: number; keyAttribute: AttributeKey | null; casting?: AttributeKey }) {
  const [open, setOpen] = useState(false);
  const skillsOf = (a: AttributeKey) => SKILLS.filter((s) => SKILL_ATTRIBUTE[s.key as keyof typeof SKILL_ATTRIBUTE] === a).map((s) => s.label);
  return (
    <Box sx={[cardSx, { overflow: 'hidden' }]}>
      <ButtonBase onClick={() => setOpen(!open)} aria-expanded={open} data-view=""
        sx={{ width: 1, display: 'flex', alignItems: 'center', gap: 1, px: 1.75, py: 1.25, justifyContent: 'flex-start', textAlign: 'left' }}>
        <Box component="span" sx={{ flex: 1, fontWeight: 600 }}>{tr('Como os atributos e a proficiência funcionam', 'How attributes and proficiency work')}</Box>
        <OpenIcon sx={{ color: ink.secondary, transform: open ? 'rotate(180deg)' : 'none' }} />
      </ButtonBase>
      {open && (
        <Box sx={{ px: 1.75, pb: 1.75, display: 'flex', flexDirection: 'column', gap: 1.5, fontSize: 14 }}>
          <Box sx={{ color: ink.secondary }}>
            {tr('Cada boost soma +1 ao modificador; a partir de +4, um boost vale só meio ponto (o ½), e o próximo completa. Player Core pg. 17.',
              'Each boost adds +1 to the modifier; from +4 on, a boost is only half (the ½), and the next one completes it. Player Core p. 17.')}
          </Box>
          <Box sx={{ display: 'flex', flexDirection: 'column' }}>
            {ATTRIBUTES.map((a, i) => (
              <Box key={a} sx={{ display: 'grid', gridTemplateColumns: '44px minmax(0, 1fr)', gap: 1, py: 0.75, borderTop: i ? `1px solid ${rule}` : 0 }}>
                <Box component="b">{attributeLabel(a)}</Box>
                <Box>
                  {AFFECTS[a]}
                  {skillsOf(a).length > 0 && <Box component="span" sx={{ color: ink.secondary }}>{tr(` Perícias: ${skillsOf(a).join(', ')}.`, ` Skills: ${skillsOf(a).join(', ')}.`)}</Box>}
                  {a === keyAttribute && <Box component="span" sx={{ display: 'block', color: ink.secondary }}>{tr('Seu atributo-chave: soma na CD de classe e começa com o boost da classe.', 'Your key attribute: adds to your class DC and starts with the class boost.')}</Box>}
                  {a === casting && <Box component="span" sx={{ display: 'block', color: ink.secondary }}>{tr('Seu atributo de conjuração: soma no ataque e na CD de magia.', 'Your spellcasting attribute: adds to spell attack and spell DC.')}</Box>}
                </Box>
              </Box>
            ))}
          </Box>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.5 }}>
            <Label>{tr(`Graus de proficiência · no nível ${level}`, `Proficiency ranks · at level ${level}`)}</Label>
            <Box sx={{ color: ink.secondary }}>
              {tr('Somam em CA, ataques, Percepção, salvaguardas, perícias e magias. Destreinado soma 0; os outros somam o nível mais 2, 4, 6 ou 8. Player Core pg. 11.',
                'They add to AC, attacks, Perception, saves, skills and spells. Untrained adds 0; the others add your level plus 2, 4, 6 or 8. Player Core p. 11.')}
            </Box>
            <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(110px, 1fr))', gap: 0.75, mt: 0.5 }}>
              {RANKS.map((r) => (
                <Box key={r} sx={{ border: `1px solid ${rule}`, borderRadius: '6px', px: 1, py: 0.75, display: 'flex', justifyContent: 'space-between', gap: 1 }}>
                  <span>{rankName(r)}</span><Box component="b" sx={{ fontVariantNumeric: 'tabular-nums' }}>{signed(proficiencyBonus(r, level))}</Box>
                </Box>
              ))}
            </Box>
          </Box>
        </Box>
      )}
    </Box>
  );
}
