import { useState } from 'react';
import { TermStrip } from '../components/TermStrip';
import { GLOSSARY } from '../components/ruleTerms';
import { Box, Button, ButtonBase, Stack, TextField, Typography } from '@mui/material';
import { SkillCrest } from '../components/Crest';
import { gold, ink, status } from '../../../theme';
import { tr } from '../../../i18n';
import { SKILLS } from '../../character-viewer/checks';
import { attributeLabel } from '../engine/attributes';
import { proficiencyBonus } from '../engine/compile';
import { loreName } from '../engine/skills';
import { SKILL_ATTRIBUTE, type Rank, type SkillKey } from '../engine/types';
import type { SkillSlot } from '../engine/skills';
import { PendCount, Pill, Pips, SectionHead } from '../components/ui';
import { cardSx, signed, tint } from '../components/uiTokens';
import { Breakdown } from '../components/Breakdown';
import { ARMOR_NOTE, skillCheck, skillParts } from '../components/skillMath';
import type { BreakdownPart } from '../engine/types';
import { setChoice, type SectionProps } from './types';
import { SkillReference } from '../components/SkillReference';

const LABEL = Object.fromEntries(SKILLS.map((s) => [s.key, s.label])) as Record<SkillKey, string>;

const refLabel = (ref: string) => (ref.startsWith('skill:') ? LABEL[ref.slice(6) as SkillKey] ?? ref.slice(6) : tr(`Lore (${loreName(ref)})`, `${loreName(ref)} Lore`));

/** Aba Perícias: treinos automáticos, escolhas da classe, perícias livres (com Lore), aumentos por nível. */
export function SkillsSection({ state, update, compiled, canEdit }: SectionProps) {
  const [lore, setLore] = useState<Record<string, string>>({});
  const [reading, setReading] = useState<{ skill: SkillKey | 'lore'; name: string; rank: Rank } | null>(null);
  const { rank, lores } = compiled.skills;
  const level = compiled.level;
  const mod = compiled.attributes.mod;

  const pick = (slot: SkillSlot, ref: string) => {
    const single = slot.count === 1 && (slot.kind === 'increase' || slot.key === 'skills-dedication-2' || slot.key === 'skills-esoterica') || slot.key.startsWith('class-skill');
    const next = single ? (slot.chosen.includes(ref) ? [] : [ref])
      : slot.chosen.includes(ref) ? slot.chosen.filter((x) => x !== ref) : [...slot.chosen, ref];
    setChoice(update, slot.key, next.length ? { skills: next } : null);
  };
  const addLore = (slot: SkillSlot) => {
    const name = (lore[slot.key] ?? '').trim();
    if (!name) return;
    const ref = `lore:${name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}`;
    // Vaga de uma escolha só (aumento, dedicação): o Lore novo substitui a escolha.
    const single = slot.count === 1 && (slot.kind === 'increase' || slot.key === 'skills-dedication-2');
    if (ref !== 'lore:' && !slot.chosen.includes(ref)) setChoice(update, slot.key, { skills: single ? [ref] : [...slot.chosen, ref] });
    setLore({ ...lore, [slot.key]: '' });
  };

  // De onde veio cada treino (automático pela origem/classe ou a escolha de qual slot).
  const sourceOf = new Map<string, string>();
  for (const a of compiled.automaticSkills) sourceOf.set(a.ref, a.source);
  for (const slot of compiled.skillSlots) for (const ref of slot.chosen) if (!sourceOf.has(ref)) sourceOf.set(ref, slot.label);
  // O contador soma treinos e aumentos: com só o aumento do nível em aberto, ele precisa aparecer.
  const leftOf = (kind: SkillSlot['kind']) => compiled.skillSlots.filter((sl) => sl.kind === kind).reduce((n, sl) => n + Math.max(0, sl.count - sl.chosen.length), 0);
  const trainLeft = leftOf('train');
  const increaseLeft = leftOf('increase');
  const firstOpen = compiled.skillSlots.find((sl) => sl.count > sl.chosen.length);
  const goToFirst = () => document.querySelector(`[data-builder-slot="${CSS.escape(firstOpen?.key ?? '')}"]`)
    ?.scrollIntoView({ block: 'center', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  const row = (key: string, name: string, attr: string, r: Rank, total: number, parts: BreakdownPart[], penalty = 0) => (
    <Box key={key} sx={{ ...cardSx, display: 'grid', alignItems: 'center', backgroundImage: r ? `linear-gradient(115deg, ${tint.green}, transparent)` : undefined, gridTemplateColumns: 'auto minmax(0,1fr) auto', gap: .75, p: 1.5, '&:hover': { borderColor: gold.main } }}>
      <SkillCrest skill={key.startsWith('skill:') ? key.slice(6) as SkillKey : undefined} trained={!!r} />
      {/* O nome abre o que a perícia faz e as ações dela (Player Core cap. 4). */}
      <ButtonBase data-view="" onClick={() => setReading({ skill: key.startsWith('skill:') ? key.slice(6) as SkillKey : 'lore', name, rank: r })}
        aria-label={tr(`${name}: o que faz e ações`, `${name}: what it does and actions`)}
        sx={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', alignItems: 'flex-start', textAlign: 'left', borderRadius: '4px' }}>
        <Box component="span" sx={{ fontWeight: 600, fontSize: 15, overflowWrap: 'anywhere', lineHeight: 1.45 }}>{name}</Box>
        <Box component="span" sx={{ fontSize: 12, overflowWrap: 'anywhere', color: ink.secondary }}>{[attr, sourceOf.get(key)].filter(Boolean).join(' · ')}</Box>
      </ButtonBase>
      <Box sx={{ gridColumn: "2 / -1" }}><Pips rank={r} name={name} /></Box>
      <Box sx={{ gridArea: '1 / 3', fontWeight: 700, minWidth: 40, textAlign: 'right', fontSize: 16, color: r ? ink.primary : ink.secondary }}>
        <Breakdown value={signed(total)} label={name} parts={parts} note={penalty ? ARMOR_NOTE : undefined} sx={{ minHeight: 32, minWidth: 36, justifyContent: 'flex-end' }} />
      </Box>
    </Box>
  );

  return (
    <Stack spacing={1.5}>
      <TermStrip terms={[{ term: GLOSSARY.proficiency, label: tr('Proficiência', 'Proficiency') }, { term: GLOSSARY.skillIncreases, label: tr('Aumentos de perícia', 'Skill increases') }]} />
      <SkillReference skill={reading?.skill ?? null} name={reading?.name ?? ''} rank={reading?.rank ?? 0} onClose={() => setReading(null)} />
      {trainLeft + increaseLeft > 0 && (
        <ButtonBase onClick={goToFirst} sx={{ px: 1.75, py: 1.5, display: 'flex', alignItems: 'center', gap: 1.5, border: `1.5px dashed ${gold.main}`, bgcolor: tint.gold, borderRadius: '6px', textAlign: 'left', font: 'inherit', color: 'inherit', width: 1 }}>
          <PendCount n={trainLeft + increaseLeft} />
          <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
            <Box component="b" sx={{ fontSize: 15 }}>{[
              increaseLeft ? tr(`${increaseLeft} aumento(s) de perícia a escolher`, `${increaseLeft} skill increase(s) to choose`) : '',
              trainLeft ? tr(`${trainLeft} treino(s) a escolher`, `${trainLeft} training(s) to choose`) : '',
            ].filter(Boolean).join(' · ')}</Box>
            <Box component="span" sx={{ fontSize: 12, color: ink.secondary }}>{tr('Toque para ir ao cartão, abaixo da lista.', 'Tap to go to the card, below the list.')}</Box>
          </Box>
        </ButtonBase>
      )}
      <Box sx={{ display: 'grid', gap: 1, gridTemplateColumns: 'repeat(auto-fit,minmax(min(100%,225px),1fr))' }}>
        {SKILLS.map((sk) => {
          const r = rank[sk.key as SkillKey] ?? 0;
          const attr = SKILL_ATTRIBUTE[sk.key as SkillKey];
          const c = skillCheck(compiled, sk.key as SkillKey);
          return row(`skill:${sk.key}`, sk.label, attributeLabel(attr), r, c.total, c.parts, c.penalty);
        })}
        {lores.map((l) => row(l.key, tr(`Lore (${l.name})`, `${l.name} Lore`), attributeLabel(l.attribute ?? 'int'), l.rank, proficiencyBonus(l.rank, level) + mod[l.attribute ?? 'int'],
          skillParts(l.rank, level, attributeLabel(l.attribute ?? 'int'), mod[l.attribute ?? 'int'])))}
      </Box>

      {compiled.pending.some((p) => p.key === 'abp-skills') || 'abp-skills' in state.choices ? (
        <Box data-builder-slot="abp-skills" sx={[cardSx, { p: { xs: 1.5, sm: 2 } }]}>
          <SectionHead>{tr('Potência de perícia (ABP)', 'Skill potency (ABP)')}</SectionHead>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
            {tr('Escolha na ordem: a primeira recebe a maior potência do nível (GM Core pg. 83).', 'Pick in order: the first gets the level\'s highest potency (GM Core pg. 83).')}
          </Typography>
          <Stack direction="row" sx={{ flexWrap: 'wrap', gap: 0.75 }}>
            {SKILLS.map((sk) => {
              const ref = `skill:${sk.key}`;
              const order = (() => { const c = state.choices['abp-skills']; return c && 'skills' in c ? c.skills : []; })();
              const i = order.indexOf(ref);
              return (
                <Pill key={ref} look={i >= 0 ? 'sel' : 'default'}
                  onClick={canEdit ? () => setChoice(update, 'abp-skills', (() => { const next = i >= 0 ? order.filter((x) => x !== ref) : [...order, ref]; return next.length ? { skills: next } : null; })()) : undefined}>
                  {i >= 0 ? `${i + 1}. ${sk.label}` : sk.label}</Pill>
              );
            })}
          </Stack>
        </Box>
      ) : null}

      {compiled.automaticSkills.length > 0 && (
        <Typography variant="body2" color="text.secondary">
          {tr('Automáticas: ', 'Automatic: ')}{compiled.automaticSkills.map((a) => `${refLabel(a.ref)} (${a.source})`).join(', ')}
        </Typography>
      )}

      {compiled.skillSlots.filter((s) => s.count > 0).map((slot) => {
        const left = Math.max(0, slot.count - slot.chosen.length);
        // Aumento sem restrição: as 16 perícias e os Lores do personagem (cada Lore é uma perícia, Player Core pg. 240).
        const options = slot.loreOnly ? (slot.kind === 'increase' ? slot.options : [])
          : slot.options.length ? slot.options
          : [...SKILLS.map((s) => `skill:${s.key}`), ...(slot.kind === 'increase' ? lores.map((l) => l.key) : [])];
        const customLores = slot.chosen.filter((ref) => ref.startsWith('lore:') && !options.includes(ref));
        return (
          <Box key={slot.key} data-builder-slot={slot.key} sx={[cardSx, { p: 1.5, display: 'flex', flexDirection: 'column', gap: 1 }, left ? { border: `1.5px dashed ${gold.main}` } : {}]}>
            <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 1, flexWrap: 'wrap' }}>
              <Box component="h3" sx={{ m: 0, fontWeight: 600, fontSize: 14, flex: 1, minWidth: 0 }}>{slot.label}</Box>
              <Box component="span" sx={{ fontSize: 12, fontWeight: 700, color: left ? gold.deep : status.success }}>
                {left ? tr(`Restam ${left}`, `${left} left`) : `${slot.chosen.length}/${slot.count} ✓`}</Box>
            </Box>
            {slot.sources && (
              <Typography variant="body2" color="text.secondary">
                {slot.sources.filter((src) => src.kind === 'class' || src.n !== 0).map((src) => src.kind === 'class' ? tr(`${src.n} da classe`, `${src.n} from your class`)
                  : src.kind === 'int' ? tr(`${src.n < 0 ? '−' : '+'}${Math.abs(src.n)} da Inteligência`, `${src.n < 0 ? '−' : '+'}${Math.abs(src.n)} from Intelligence`)
                  : tr(`+${src.n} por treino repetido (${(src.refs ?? []).map(refLabel).join(', ')})`, `+${src.n} for repeated training (${(src.refs ?? []).map(refLabel).join(', ')})`)).join(' ')}
                {slot.sources.some((src) => src.kind === 'overlap') && <>{' '}{tr('(Player Core pg. 225: ficar treinado de novo vira um treino em outra perícia).', '(Player Core pg. 225: becoming trained again gives a training in another skill).')}</>}
              </Typography>
            )}
            {slot.kind === 'increase' && (
              <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                {slot.loreOnly
                  ? (slot.options.length
                    ? tr('Só para os Lores escolhidos no background; mestre a partir do 7, lendário do 15 (Player Core pg. 92).', 'Only for the Lores chosen in the background; master from 7th, legendary from 15th (Player Core pg. 92).')
                    : tr('Escolha antes os Lores do background; este aumento só vale para eles.', 'Choose the background Lores first; this increase only applies to them.'))
                  : tr('Treina uma perícia nova ou sobe uma treinada; mestre a partir do 7, lendário do 15 (Player Core pg. 92).', 'Train a new skill or raise a trained one; master from 7th, legendary from 15th (Player Core pg. 92).')}
              </Typography>
            )}
            <Stack direction="row" sx={{ flexWrap: 'wrap', gap: 0.75 }}>
              {[...options, ...customLores].map((ref) => {
                const on = slot.chosen.includes(ref);
                const key = ref.slice(6) as SkillKey;
                // No treino, trava a perícia já treinada ANTES desta vaga (o motor diz, na ordem dos níveis); o grau final
                // não serve: treinada no 1º e especialista no 3º é válido.
                // No aumento, trava a perícia que já está no teto do nível da vaga (mestre no 7º, lendário no 15º).
                const taken = !on && (slot.kind === 'increase' ? !!slot.blocked?.includes(ref)
                  : ref.startsWith('skill:') && (slot.blocked ? slot.blocked.includes(ref) : (rank[key] ?? 0) > 0));
                return (
                  <Pill key={ref} look={on ? 'sel' : taken ? 'lock' : 'default'} disabled={taken}
                    onClick={canEdit && !taken ? () => pick(slot, ref) : undefined}>{refLabel(ref)}</Pill>
                );
              })}
            </Stack>
            {(slot.kind === 'train' ? !slot.key.startsWith('class-skill') && slot.key !== 'skills-esoterica' : !slot.options.length && !slot.loreOnly) && canEdit && (
              <Stack direction="row" spacing={1} sx={{ mt: 1.5 }}>
                <TextField size="small" label={tr('Lore (nome)', 'Lore (name)')} value={lore[slot.key] ?? ''} sx={{ flex: 1, maxWidth: 280 }}
                  onChange={(e) => setLore({ ...lore, [slot.key]: e.target.value })} slotProps={{ htmlInput: { maxLength: 40 } }}
                  onKeyDown={(e) => { if (e.key === 'Enter') addLore(slot); }} />
                <Button onClick={() => addLore(slot)}>{tr('Adicionar Lore', 'Add Lore')}</Button>
              </Stack>
            )}
          </Box>
        );
      })}
    </Stack>
  );
}
