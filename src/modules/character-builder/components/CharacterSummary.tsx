import { ItemPortrait } from '../../../components/item-portraits/ItemPortrait';
import { Crest } from './Crest';
import type { ReactNode } from 'react';
import { Box } from '@mui/material';
import { displayFont, gold, ink, parchment, rule, TRADITION_COLORS } from '../../../theme';
import { locale, tr } from '../../../i18n';
import { SKILLS } from '../../character-viewer/checks';
import { useImageUrl } from '../../../services/images';
import { attributeLabel } from '../engine/attributes';
import { ATTRIBUTES, SKILL_ATTRIBUTE, type Compiled, type Rank, type SkillKey, type Stat } from '../engine/types';
import { BandHead, Medallion, ProfPill, SectionHead } from './ui';
import { StatIcon } from './Chapter';
import { cardSx, signed, tint } from './uiTokens';
import { Breakdown } from './Breakdown';
import { ARMOR_NOTE, skillCheck } from './skillMath';
import { TermLink } from './TermLink';
import { senseRule, SIZE_RULE } from './ruleTerms';

const TRADITION_LABEL: Record<string, string> = {
  arcane: tr('Arcana', 'Arcane'), divine: tr('Divina', 'Divine'), occult: tr('Oculta', 'Occult'), primal: tr('Primal', 'Primal'),
};
const SKILL_LABEL = Object.fromEntries(SKILLS.map((s) => [s.key, s.label])) as Record<SkillKey, string>;
const ATTACK_LABEL: Record<string, string> = {
  unarmed: tr('Desarmado', 'Unarmed'), simple: tr('Simples', 'Simple'), martial: tr('Marciais', 'Martial'), advanced: tr('Avançadas', 'Advanced'),
};
const DEFENSE_LABEL: Record<string, string> = {
  unarmored: tr('Sem armadura', 'Unarmored'), light: tr('Leve', 'Light'), medium: tr('Média', 'Medium'), heavy: tr('Pesada', 'Heavy'),
};
const SPEED_LABEL: Record<string, string> = {
  swim: tr('nado', 'swim'), fly: tr('voo', 'fly'), climb: tr('escalada', 'climb'), burrow: tr('escavação', 'burrow'),
};
const ft = (n: number) => tr(`${n.toLocaleString(locale)} pés`, `${n.toLocaleString(locale)} ft`);

/** Uma linha com nome, pílula do grau e o total (com a conta, se houver). */
const ProfLine = ({ name, rank, value, parts, note, muted, icon }: { icon?: ReactNode; name: string; rank: Rank; value: string; parts?: Stat['parts']; note?: ReactNode; muted?: boolean }) => (
  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, fontSize: 14, borderRadius: 2, px: 1, py: .5, bgcolor: muted ? parchment.sunken : tint.green, color: muted ? ink.secondary : undefined }}>
    {icon}
    <Box component="span" sx={{ flex: 1, minWidth: 0, overflowWrap: 'anywhere' }}>{name}</Box>
    <ProfPill rank={rank} />
    <Box sx={{ minWidth: 36, textAlign: 'right' }}>
      {parts ? <Breakdown value={value} label={name} parts={parts} note={note} /> : <Box component="b" sx={{ fontVariantNumeric: 'tabular-nums' }}>{value}</Box>}
    </Box>
  </Box>
);

const Fact = ({ label, children }: { label: string; children: ReactNode }) => (
  <Box sx={{ fontSize: 14 }}><Box component="span" sx={{ color: ink.secondary }}>{label}: </Box>{children}</Box>
);

/**
 * O personagem numa página: a "Ficha compacta" da publicação e, com `full`, a aba Resumo e a Revisão — todas as perícias,
 * CD de classe, deslocamentos, sentidos, idiomas, resistências, proficiências, todos os golpes e Volume, cada número
 * com a conta ao toque.
 */
export function CharacterSummary({ name, subtitle, portrait, compiled, head, full }: {
  name: string;
  subtitle: string;
  portrait?: string;
  compiled: Compiled;
  /** O título da faixa (padrão "Ficha compacta") e o que vai à direita dela. */
  head?: { title: string; right?: ReactNode };
  full?: boolean;
}) {
  const src = useImageUrl(portrait) ?? undefined;
  const mod = compiled.attributes.mod;
  const st = compiled.stats;
  const big = (mark: 'hp' | 'ac' | 'speed', label: string, stat: Stat, value: string) => (
    <Box key={label} sx={{ bgcolor: tint.gold, px: 1, py: .75, borderRadius: 3, flex: 1 }}>
      {full && <StatIcon mark={mark} />}
      <Box sx={{ fontSize: 24, fontWeight: 700 }}>{full ? <Breakdown value={value} label={label} parts={stat.parts} /> : <Box component="span" sx={{ fontVariantNumeric: 'tabular-nums' }}>{value}</Box>}</Box>
      <Box sx={{ fontSize: 11, fontWeight: 700, letterSpacing: '.1em', textTransform: 'uppercase', color: ink.secondary }}>{label}</Box>
    </Box>
  );
  const save = (label: string, key: 'fortitude' | 'reflex' | 'will' | 'perception') => (
    <ProfLine icon={full && <Crest size={32}><StatIcon mark={key} /></Crest>} name={label} rank={compiled.proficiency[key]} value={signed(st[key].total)} parts={full ? st[key].parts : undefined} />
  );
  const skills = (Object.keys(SKILL_ATTRIBUTE) as SkillKey[]).map((k) => ({ k, ...skillCheck(compiled, k) }))
    .filter((s) => full || s.rank > 0)
    .sort((a, b) => (full ? 0 : b.total - a.total));
  const strikes = full ? compiled.equipment.strikes : compiled.equipment.strikes.slice(0, 4);
  const speeds = [ft(st.speed.total), ...Object.entries(compiled.speeds).map(([k, v]) => `${SPEED_LABEL[k] ?? k} ${ft(v)}`)];
  const bulk = compiled.equipment.bulk;

  return (
    <Box sx={[cardSx, { overflow: 'hidden', display: 'flex', flexDirection: 'column' }]}>
      <BandHead right={head?.right}>{head?.title ?? tr('Ficha compacta', 'Compact sheet')}</BandHead>
      <Box sx={{ p: { xs: 1.75, md: 2.5 }, display: 'flex', flexDirection: 'column', gap: 2 }}>
        <Box sx={{ display: 'flex', gap: 1.75, alignItems: 'center', flexWrap: 'wrap' }}>
          <Medallion name={name} src={src} size={60} />
          <Box sx={{ flex: '1 1 160px', minWidth: 0 }}>
            <Box sx={{ font: `700 24px ${displayFont}`, overflowWrap: 'anywhere' }}>{name}</Box>
            <Box sx={{ color: ink.secondary }}>{subtitle}</Box>
          </Box>
          <Box sx={{ display: 'flex', gap: .75, textAlign: 'center', flexWrap: 'wrap', flex: full ? '1 1 210px' : undefined }}>
            {big('hp', tr('PV', 'HP'), st.hp, String(st.hp.total))}
            {big('ac', tr('CA', 'AC'), st.ac, String(st.ac.total))}
            {big('speed', tr('pés', 'ft'), st.speed, String(st.speed.total))}
          </Box>
        </Box>
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'repeat(3, minmax(0, 1fr))', sm: 'repeat(6, minmax(0, 1fr))' }, gap: 1 }}>
          {ATTRIBUTES.map((a) => (
            <Box key={a} sx={{ bgcolor: parchment.paper, border: `1px solid ${rule}`, borderRadius: '12px', gap: .5, py: 1, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
              {full ? <Crest active={!!mod[a]}><StatIcon mark={a} /></Crest> : <StatIcon mark={a} />}
              <Box component="span" sx={{ font: `700 12px ${displayFont}`, letterSpacing: '.08em', color: ink.secondary }}>{attributeLabel(a)}</Box>
              <Box component="span" sx={{ fontSize: 22, fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>{signed(mod[a])}</Box>
            </Box>
          ))}
        </Box>
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 2.5 }}>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.75 }}>
            <SectionHead>{tr('Defesas e percepção', 'Defenses and perception')}</SectionHead>
            {save(tr('Fortitude', 'Fortitude'), 'fortitude')}
            {save(tr('Reflexos', 'Reflex'), 'reflex')}
            {save(tr('Vontade', 'Will'), 'will')}
            {save(tr('Percepção', 'Perception'), 'perception')}
            {full && st.classDC && (
              <ProfLine icon={<Crest size={32}><StatIcon mark="classDC" /></Crest>} name={tr('CD de classe', 'Class DC')} rank={compiled.proficiency.classDC} value={String(st.classDC.total)} parts={st.classDC.parts} />
            )}
          </Box>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.75 }}>
            <SectionHead>{tr('Perícias', 'Skills')}</SectionHead>
            {skills.map((s) => (
              <ProfLine key={s.k} name={`${SKILL_LABEL[s.k] ?? s.k}${full ? ` (${attributeLabel(s.attr)})` : ''}`} rank={s.rank} value={signed(s.total)}
                parts={full ? s.parts : undefined} note={s.penalty ? ARMOR_NOTE : undefined} muted={full && !s.rank} />
            ))}
            {compiled.skills.lores.map((l) => (
              <ProfLine key={l.key} name={tr(`Lore (${l.name})`, `${l.name} Lore`)} rank={l.rank} value={signed((l.rank ? compiled.level + 2 * l.rank : 0) + mod[l.attribute ?? 'int'])} />
            ))}
          </Box>
        </Box>
        {full && (
          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 2.5 }}>
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.5 }}>
              <SectionHead>{tr('Corpo e sentidos', 'Body and senses')}</SectionHead>
              {compiled.size && <Fact label={tr('Tamanho', 'Size')}><TermLink term={SIZE_RULE}>{compiled.size}</TermLink></Fact>}
              <Fact label={tr('Deslocamento', 'Speed')}>{speeds.join(', ')}</Fact>
              <Fact label={tr('Sentidos', 'Senses')}>
                {compiled.senses.length ? compiled.senses.map((s, i) => <span key={s}>{i ? ', ' : ''}<TermLink term={senseRule(s)}>{s}</TermLink></span>) : tr('visão normal', 'normal vision')}
              </Fact>
              <Fact label={tr('Idiomas', 'Languages')}>{compiled.languages.join(', ') || '—'}</Fact>
              {compiled.resistances.length > 0 && <Fact label={tr('Resistências', 'Resistances')}>{compiled.resistances.join(', ')}</Fact>}
              {compiled.weaknesses.length > 0 && <Fact label={tr('Fraquezas', 'Weaknesses')}>{compiled.weaknesses.join(', ')}</Fact>}
              {compiled.immunities.length > 0 && <Fact label={tr('Imunidades', 'Immunities')}>{compiled.immunities.join(', ')}</Fact>}
              <Fact label={tr('Volume', 'Bulk')}>
                {tr(`${bulk.total.toLocaleString(locale)}${bulk.light ? ` + ${bulk.light} L` : ''} de ${bulk.max} (sobrecarregado acima de ${bulk.encumberedAt})`,
                  `${bulk.total.toLocaleString(locale)}${bulk.light ? ` + ${bulk.light} L` : ''} of ${bulk.max} (encumbered above ${bulk.encumberedAt})`)}
              </Fact>
            </Box>
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.75 }}>
              <SectionHead>{tr('Proficiências', 'Proficiencies')}</SectionHead>
              {Object.entries(compiled.proficiency.attacks).filter(([, r]) => r).map(([k, r]) => (
                <ProfLine key={k} name={tr(`Ataque · ${ATTACK_LABEL[k] ?? k}`, `Attack · ${ATTACK_LABEL[k] ?? k}`)} rank={r as Rank} value="" />
              ))}
              {Object.entries(compiled.proficiency.defenses).filter(([, r]) => r).map(([k, r]) => (
                <ProfLine key={k} name={tr(`Defesa · ${DEFENSE_LABEL[k] ?? k}`, `Defense · ${DEFENSE_LABEL[k] ?? k}`)} rank={r as Rank} value="" />
              ))}
            </Box>
          </Box>
        )}
        {(strikes.length > 0 || compiled.casters.length > 0 || compiled.innate.length > 0) && (
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.75 }}>
            <SectionHead>{tr('Golpes e magias', 'Strikes and spells')}</SectionHead>
            {strikes.map((s) => (
              <Box key={s.key} sx={{ display: 'flex', alignItems: 'center', gap: 1.25, fontSize: 14, flexWrap: 'wrap' }}>
                <Box component="b" sx={{ display: 'flex', alignItems: 'center', gap: 1, flex: '1 1 140px', minWidth: 0, overflowWrap: 'anywhere' }}>
                  <ItemPortrait name={s.name} size={32} fallback={null} />{s.display}
                </Box>
                <Box component="span" sx={{ color: ink.secondary }}>
                  {full ? <Breakdown value={`${s.dice}${s.die}${s.damageBonus ? signed(s.damageBonus) : ''}`} label={tr(`Dano · ${s.display}`, `Damage · ${s.display}`)} parts={s.damageParts} />
                    : `${s.dice}${s.die}${s.damageBonus ? signed(s.damageBonus) : ''}`} {s.damageType}
                </Box>
                {full ? <Breakdown value={signed(s.attack)} label={s.display} parts={s.attackParts} /> : <Box component="b" sx={{ fontVariantNumeric: 'tabular-nums' }}>{signed(s.attack)}</Box>}
              </Box>
            ))}
            {[...compiled.casters, ...compiled.innate].map((c) => (
              <Box key={c.key} sx={{ display: 'flex', alignItems: 'center', gap: 1.25, fontSize: 14, flexWrap: 'wrap' }}>
                {c.tradition && (
                  <Box component="span" sx={{ display: 'inline-flex', gap: 0.75, alignItems: 'center', color: TRADITION_COLORS[c.tradition], fontWeight: 700 }}>
                    <Box component="span" aria-hidden sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: 'currentColor' }} />{TRADITION_LABEL[c.tradition]}
                  </Box>
                )}
                <Box component="span" sx={{ flex: 1, minWidth: 140 }}>
                  {[c.name, !('type' in c) ? tr('inatas', 'innate') : c.type === 'prepared' ? tr('preparado', 'prepared') : tr('espontâneo', 'spontaneous'), attributeLabel(c.attribute)].join(' · ')}
                </Box>
                <Box component="span" sx={{ color: ink.secondary }}>{tr(`CD ${c.dc} · ataque ${signed(c.attack)}`, `DC ${c.dc} · attack ${signed(c.attack)}`)}</Box>
              </Box>
            ))}
          </Box>
        )}
        {compiled.taken.length > 0 && (
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
            <SectionHead>{tr('Talentos', 'Feats')}</SectionHead>
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.75 }}>
              {[...compiled.taken].sort((a, b) => a.level - b.level).map((t) => (
                <Box key={t.slot} component="span" sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.75, minHeight: 28, px: 1.25, borderRadius: 999, border: `1px solid ${rule}`, bgcolor: parchment.paper, fontSize: 13 }}>
                  <Box component="b" sx={{ color: gold.deep, fontVariantNumeric: 'tabular-nums' }}>{t.level}</Box>{t.entry.name}
                </Box>
              ))}
            </Box>
          </Box>
        )}
      </Box>
    </Box>
  );
}
