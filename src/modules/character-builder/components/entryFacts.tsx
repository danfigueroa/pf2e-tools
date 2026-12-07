import { Box, Stack } from '@mui/material';
import { ink } from '../../../theme';
import { tr } from '../../../i18n';
import { SKILLS } from '../../character-viewer/checks';
import { rankName } from '../engine/compile';
import { translateDamageType } from '../../transformation-statblock/i18n';
import type { RuleEntry } from '../rules/types';

const SKILL_LABEL = Object.fromEntries(SKILLS.map((s) => [s.key, s.label])) as Record<string, string>;
const SENSE: Record<string, string> = {
  darkvision: tr('Visão no escuro', 'Darkvision'), 'greater-darkvision': tr('Visão no escuro superior', 'Greater darkvision'),
  'low-light-vision': tr('Visão na penumbra', 'Low-light vision'), scent: tr('Faro', 'Scent'), tremorsense: tr('Sentido sísmico', 'Tremorsense'),
};
const TARGET: Record<string, string> = {
  perception: tr('Percepção', 'Perception'), fortitude: tr('Fortitude', 'Fortitude'), reflex: tr('Reflexos', 'Reflex'), will: tr('Vontade', 'Will'),
  classDC: tr('CD de classe', 'Class DC'), simple: tr('armas simples', 'simple weapons'), martial: tr('armas marciais', 'martial weapons'),
  advanced: tr('armas avançadas', 'advanced weapons'), unarmed: tr('ataques desarmados', 'unarmed attacks'), light: tr('armadura leve', 'light armor'),
  medium: tr('armadura média', 'medium armor'), heavy: tr('armadura pesada', 'heavy armor'), unarmored: tr('sem armadura', 'unarmored'),
};
const targetLabel = (t: string) => (t.startsWith('skill:') ? SKILL_LABEL[t.slice(6)] ?? t.slice(6) : TARGET[t] ?? t);

/**
 * O que a entrada concede, lido dos elementos de regra (Foundry) e das proficiências derivadas da AON: sentidos,
 * escolhas, talentos concedidos, ataques, resistências e treinos. É um resumo para comparar opções no seletor; a regra
 * inteira está na descrição logo abaixo.
 */
export function entryGrants(e: RuleEntry): string[] {
  const out: string[] = [];
  for (const p of e.classFeature?.proficiencies ?? []) out.push(tr(`${rankName(p.rank)} em ${targetLabel(p.target)}`, `${rankName(p.rank)} in ${targetLabel(p.target)}`));
  for (const r of e.rules ?? []) {
    const sel = typeof r.selector === 'string' ? r.selector : '';
    switch (r.key) {
      case 'Sense': out.push(SENSE[sel] ?? sel); break;
      case 'ChoiceSet': out.push(r.flag === 'skill' ? tr('Uma perícia à escolha', 'A skill of your choice') : tr('Uma escolha (na descrição)', 'A choice (see the description)')); break;
      case 'GrantItem': out.push(String(r.uuid ?? '').includes('{item|') ? tr('O talento que você escolher', 'The feat you choose') : tr('Uma habilidade concedida (na descrição)', 'A granted ability (see the description)')); break;
      case 'Strike': out.push(tr('Um ataque desarmado próprio', 'Its own unarmed attack')); break;
      case 'Resistance': out.push(tr(`Resistência a ${translateDamageType(String(r.type ?? ''))}`, `Resistance to ${String(r.type ?? '')}`)); break;
      case 'FlatModifier': if (r.situational || r.predicate) out.push(tr('Um bônus em certas situações', 'A bonus in certain situations')); break;
      case 'MartialProficiency': out.push(tr('Proficiência com armas extra', 'Extra weapon proficiency')); break;
      default: break;
    }
  }
  return [...new Set(out)].filter(Boolean);
}

/** Os fatos de herança no detalhe do seletor: de que ancestralidade e o que concede. */
export function heritageFacts(e: RuleEntry) {
  const grants = entryGrants(e);
  return (
    <Stack spacing={0.25} sx={{ fontSize: 14 }}>
      <Box><Box component="span" sx={{ color: ink.secondary }}>{tr('Ancestralidade: ', 'Ancestry: ')}</Box>
        {e.heritage?.ancestry ?? tr('qualquer uma (herança versátil)', 'any (versatile heritage)')}</Box>
      {grants.length > 0 && <Box><Box component="span" sx={{ color: ink.secondary }}>{tr('Concede: ', 'Grants: ')}</Box>{grants.join(' · ')}</Box>}
    </Stack>
  );
}

/** Os fatos da opção de subclasse (doutrina, instinto, escola…): o que ela treina e concede. */
export function optionFacts(e: RuleEntry) {
  const grants = entryGrants(e);
  if (!grants.length) return null;
  return (
    <Box sx={{ fontSize: 14 }}><Box component="span" sx={{ color: ink.secondary }}>{tr('Concede: ', 'Grants: ')}</Box>{grants.join(' · ')}</Box>
  );
}
