import { useContext, useEffect, useMemo, useState } from 'react';
import { Box, Stack } from '@mui/material';
import { AutoAwesomeOutlined as DeityIcon, ChevronRight as OpenIcon } from '@mui/icons-material';
import { ink } from '../../../theme';
import { tr } from '../../../i18n';
import { SKILLS } from '../../character-viewer/checks';
import { loadRuleList } from '../rules/loader';
import type { RuleEntry } from '../rules/types';
import type { BuildState, MesaRules } from '../types';
import type { RulesIndex } from '../engine/types';
import { pickerEditions } from '../remaster';
import { BuildExceptions } from '../hooks/buildExceptions';
import { ContentPicker } from './ContentPicker';
import { RuleDialog, type Reading } from './RuleDialog';
import { descriptionRequest } from './descriptionRequest';
import { itemName } from './itemText';
import { Folio, Label, Pill } from './ui';
import { cardSx } from './uiTokens';

const SKILL_LABEL = Object.fromEntries(SKILLS.map((s) => [s.key, s.label])) as Record<string, string>;
const FONT: Record<string, string> = { heal: tr('Cura (heal)', 'Heal'), harm: tr('Dano (harm)', 'Harm') };
const SANCT: Record<'holy' | 'unholy', string> = { holy: tr('Sagrado', 'Holy'), unholy: tr('Profano', 'Unholy') };

const skillOf = (e: RuleEntry) => (e.deity?.skill ? SKILL_LABEL[e.deity.skill] ?? e.deity.skill : undefined);
const weaponOf = (e: RuleEntry) => (e.deity?.favoredWeapon ?? []).map((w) => itemName(w)).join(', ') || undefined;

/** O que a divindade dá a quem a segue (Player Core pp. 35-39); a descrição completa (éditos, anátemas) vem no detalhe. */
function deityFacts(e: RuleEntry) {
  const d = e.deity;
  if (!d) return null;
  const rows: [string, string | undefined][] = [
    [tr('Perícia divina', 'Divine skill'), skillOf(e)],
    [tr('Arma favorecida', 'Favored weapon'), weaponOf(e)],
    [tr('Fonte divina', 'Divine font'), (d.font ?? []).map((f) => FONT[f] ?? f).join(tr(' ou ', ' or ')) || undefined],
    [tr('Santificação', 'Sanctification'), d.sanctification
      ? `${d.sanctification.options.map((s) => SANCT[s]).join(tr(' ou ', ' or '))}${d.sanctification.required ? tr(' (obrigatória)', ' (required)') : tr(' (opcional)', ' (optional)')}`
      : tr('nenhuma', 'none')],
    [tr('Domínios', 'Domains'), [...(d.domains ?? []), ...(d.alternateDomains ?? []).map((x) => `${x}*`)].join(', ') || undefined],
    [tr('Magias de clérigo', 'Cleric spells'), (d.clericSpells ?? []).join(', ') || undefined],
  ];
  return (
    <Stack spacing={0.25} sx={{ fontSize: 14 }}>
      {rows.filter(([, v]) => v).map(([k, v]) => (
        <Box key={k}><Box component="span" sx={{ color: ink.secondary }}>{k}: </Box>{v}</Box>
      ))}
      {(d.alternateDomains ?? []).length > 0 && <Box sx={{ fontSize: 12, color: ink.secondary }}>{tr('* domínio alternativo', '* alternate domain')}</Box>}
    </Stack>
  );
}

/**
 * Divindade e santificação (Player Core pp. 35-39). Cleric e Champion precisam dela (`required`); para os outros é
 * opcional, mas vale para pré-requisitos ("follow a deity"). A lista baixa só quando a pessoa abre o seletor.
 */
export function DeityField({ state, update, index, mesaRules, canEdit, required, version }: {
  state: BuildState;
  update: (fn: (s: BuildState) => BuildState) => void;
  index: RulesIndex;
  mesaRules: MesaRules | null;
  canEdit: boolean;
  required?: boolean;
  version?: string;
}) {
  const [open, setOpen] = useState(false);
  const [list, setList] = useState<RuleEntry[] | null>(null);
  const [reading, setReading] = useState<Reading | null>(null);
  const exceptions = useContext(BuildExceptions);
  useEffect(() => {
    if (!open || list) return;
    let alive = true;
    void loadRuleList<RuleEntry[]>('core/deities', version).catch(() => [] as RuleEntry[]).then((all) => { if (alive) setList(all); });
    return () => { alive = false; };
  }, [open, list, version]);
  const deities = useMemo(() => pickerEditions((list ?? []).filter((e) => e.type === 'deity'), mesaRules, exceptions), [list, mesaRules, exceptions]);

  const deity = index.get(state.origin.deity) ?? list?.find((e) => e.id === state.origin.deity);
  const sanct = deity?.deity?.sanctification;
  // Santificação obrigatória e única (Iomedae: sagrada) vale sozinha; a escolha só aparece quando há opção.
  const forced = sanct?.required && sanct.options.length === 1 ? sanct.options[0] : undefined;
  const current = forced ?? state.origin.sanctification ?? null;
  const setOrigin = (patch: Partial<BuildState['origin']>) => update((s) => ({ ...s, origin: { ...s.origin, ...patch } }));
  const choose = (id: string) => {
    const next = list?.find((e) => e.id === id);
    const opts = next?.deity?.sanctification;
    const keep = state.origin.sanctification && opts?.options.includes(state.origin.sanctification) ? state.origin.sanctification : null;
    setOrigin({ deity: id, sanctification: opts?.required && opts.options.length === 1 ? opts.options[0] : keep });
  };
  const meta = deity
    ? [skillOf(deity), weaponOf(deity), current ? SANCT[current] : null].filter(Boolean).join(' · ') || undefined
    : required ? tr('Sua classe serve a uma divindade: escolha uma', 'Your class serves a deity: choose one') : tr('Opcional · pré-requisito de alguns talentos', 'Optional · a prerequisite for some feats');

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
      <Folio icon={<DeityIcon />} label={tr('Divindade', 'Deity')} todo={required && !deity} disabled={!canEdit} onClick={() => setOpen(true)}
        name={deity?.name ?? tr('Escolher divindade', 'Choose a deity')} meta={meta} trailing={deity ? <OpenIcon sx={{ color: ink.secondary }} /> : undefined} />
      {deity && (
        <Box sx={[cardSx, { px: 1.75, py: 1.5, display: 'flex', flexDirection: 'column', gap: 1 }]}>
          {sanct && !forced && (
            <Box role="group" aria-label={tr('Santificação', 'Sanctification')} sx={{ display: 'flex', alignItems: 'center', gap: 0.75, flexWrap: 'wrap' }}>
              <Label sx={{ mr: 0.5 }}>{tr('Santificação', 'Sanctification')}</Label>
              {!sanct.required && <Pill look={!current ? 'sel' : 'default'} onClick={canEdit ? () => setOrigin({ sanctification: null }) : undefined}>{tr('Nenhuma', 'None')}</Pill>}
              {sanct.options.map((o) => (
                <Pill key={o} look={current === o ? 'sel' : 'default'} onClick={canEdit ? () => setOrigin({ sanctification: o }) : undefined}>{SANCT[o]}</Pill>
              ))}
            </Box>
          )}
          <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', alignItems: 'center' }}>
            <Pill onClick={() => setReading({ title: deity.name, request: descriptionRequest(deity) })}>{tr('Ler éditos, anátemas e bênçãos', 'Read edicts, anathema and boons')}</Pill>
            {canEdit && !required && <Pill onClick={() => setOrigin({ deity: undefined, sanctification: null })}>{tr('Sem divindade', 'No deity')}</Pill>}
          </Box>
          {deity.deity && deityFacts(deity)}
        </Box>
      )}
      <ContentPicker open={open && !!list} title={tr('Divindade', 'Deity')} entries={deities} value={state.origin.deity}
        onPick={choose} onClose={() => setOpen(false)} mesaRules={mesaRules} facts={(e) => deityFacts(e)}
        secondary={(e) => [skillOf(e), weaponOf(e)].filter(Boolean).join(' · ') || undefined} />
      <RuleDialog reading={reading} onClose={() => setReading(null)} />
    </Box>
  );
}
