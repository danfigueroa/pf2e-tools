import { tr } from '../../../i18n';
import { attributeLabel } from '../engine/attributes';
import { proficiencyBonus, rankName } from '../engine/compile';
import { loreName, SKILL_LABEL } from '../engine/skills';
import { SKILL_ATTRIBUTE, type BreakdownPart, type Compiled, type Rank, type SkillKey } from '../engine/types';

/** A conta de uma perícia (Player Core pg. 13): proficiência (nível + grau; 0 destreinado), atributo, itens/talentos e armadura. */
export function skillParts(rank: Rank, level: number, attr: string, attrMod: number, bonus = 0, penalty = 0): BreakdownPart[] {
  return [
    { label: rank ? tr(`${rankName(rank)} (nível ${level} + ${rank * 2})`, `${rankName(rank)} (level ${level} + ${rank * 2})`) : rankName(0), value: proficiencyBonus(rank, level) },
    { label: attr, value: attrMod },
    ...(bonus ? [{ label: tr('Itens e talentos', 'Items and feats'), value: bonus }] : []),
    ...(penalty ? [{ label: tr('Penalidade da armadura', 'Armor check penalty'), value: penalty }] : []),
  ];
}

export const ARMOR_NOTE = tr('Não vale em ação com o traço ataque (Agarrar, Empurrar…). Player Core pg. 271.', "Doesn't apply to actions with the attack trait (Grapple, Shove…). Player Core p. 271.");

/** Total e conta da perícia `key` no personagem compilado. */
export function skillCheck(compiled: Compiled, key: SkillKey) {
  const rank = compiled.skills.rank[key] ?? 0;
  const attr = compiled.skillAttribute?.[key] ?? SKILL_ATTRIBUTE[key];
  const mod = compiled.attributes.mod[attr];
  const bonus = compiled.skillBonus[key] ?? 0;
  const penalty = compiled.skillPenalty?.[key] ?? 0;
  return { rank, attr, total: proficiencyBonus(rank, compiled.level) + mod + bonus + penalty, penalty, parts: skillParts(rank, compiled.level, attributeLabel(attr), mod, bonus, penalty) };
}

/** Nome de uma perícia ou Lore pela referência (`skill:arcana`, `lore:sailing`). */
export const skillRefLabel = (ref: string) => (ref.startsWith('skill:') ? SKILL_LABEL[ref.slice(6) as SkillKey] ?? ref.slice(6) : tr(`Lore (${loreName(ref)})`, `${loreName(ref)} Lore`));
