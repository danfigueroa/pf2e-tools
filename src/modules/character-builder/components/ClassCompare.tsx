import { useMemo, useState } from 'react';
import { Box, Button, Dialog, DialogContent, DialogTitle, IconButton, Link, useMediaQuery, useTheme } from '@mui/material';
import { Close as CloseIcon } from '@mui/icons-material';
import { displayFont, ink, parchment, rule } from '../../../theme';
import { tr } from '../../../i18n';
import { attributeLabel } from '../engine/attributes';
import {
  aonClassUrl, classProfile, COMPLEXITY_LABEL, MAGIC_LABEL, NO_FILTER, ROLE_LABEL, ROLES, suggestClasses,
  type ClassProfile, type ConceptFilter,
} from '../classGuide';
import type { RuleEntry } from '../rules/types';
import { Label, Pill } from './ui';
import { cardSx } from './uiTokens';

const TRADITION: Record<string, string> = { arcane: tr('arcana', 'arcane'), divine: tr('divina', 'divine'), occult: tr('oculta', 'occult'), primal: tr('primal', 'primal') };

const Row = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <Box sx={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
    <Label>{label}</Label>
    <Box sx={{ fontSize: 14, overflowWrap: 'anywhere' }}>{children}</Box>
  </Box>
);

function ClassCard({ profile, matched, current, canEdit, onPick }: { profile: ClassProfile; matched: number; current: boolean; canEdit: boolean; onPick: (id: string) => void }) {
  const { guide, magic, complexity } = profile;
  const traditions = magic.traditions.map((t) => TRADITION[t] ?? t).join('/');
  return (
    <Box component="li" sx={[cardSx, { p: 1.5, display: 'flex', flexDirection: 'column', gap: 1.25, listStyle: 'none', minWidth: 0 }]} data-class-card={profile.name}>
      <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 1, flexWrap: 'wrap' }}>
        <Box component="h3" sx={{ m: 0, font: `700 18px ${displayFont}` }}>{profile.name}</Box>
        {profile.hp !== undefined && <Box component="span" sx={{ fontSize: 13, color: ink.secondary }}>{tr(`${profile.hp} PV + CON por nível`, `${profile.hp} HP + CON per level`)}</Box>}
      </Box>
      <Row label={tr('Papel', 'Role')}>
        <Box sx={{ display: 'flex', gap: 0.75, flexWrap: 'wrap', mb: 0.5 }}>
          {(profile.roles.length ? profile.roles : []).map((r) => <Pill key={r} look="lock">{ROLE_LABEL[r]}</Pill>)}
        </Box>
        {guide ? guide.why : tr('A AON não descreve o papel desta classe aqui; leia a página dela.', 'This class’s role is not summarized here; read its AON page.')}
      </Row>
      <Row label={tr('Atributo-chave', 'Key attribute')}>{profile.key.map(attributeLabel).join(tr(' ou ', ' or ')) || '—'}</Row>
      <Row label={tr('Complexidade das decisões', 'Decision complexity')}>
        <b>{COMPLEXITY_LABEL[complexity.level]}</b>{`: ${complexity.reasons.join('; ')}.`}
        <Box component="span" sx={{ display: 'block', fontSize: 12, color: ink.secondary }}>
          {tr('Estimativa do Criador a partir do catálogo; a AON não classifica a dificuldade das classes.', 'Estimate computed by the builder from the catalog; the AON does not rate class difficulty.')}
        </Box>
      </Row>
      <Row label={tr('Magia', 'Magic')}>
        {magic.kind === 'none' ? MAGIC_LABEL.none : `${MAGIC_LABEL[magic.kind]}${traditions ? ` · ${traditions}` : ''}${magic.attribute ? ` · ${attributeLabel(magic.attribute)}` : ''}`}
      </Row>
      <Box sx={{ display: 'flex', gap: 1, alignItems: 'center', flexWrap: 'wrap', mt: 'auto' }}>
        <Button variant={current ? 'outlined' : 'contained'} disabled={!canEdit || current} onClick={() => onPick(profile.id)}>
          {current ? tr('Classe atual', 'Current class') : tr(`Escolher ${profile.name}`, `Choose ${profile.name}`)}</Button>
        {guide && <Link href={aonClassUrl(guide)} target="_blank" rel="noopener noreferrer" sx={{ fontSize: 13 }}>
          {`${guide.source.book} p. ${guide.source.page}`}</Link>}
        {matched > 1 && <Box component="span" sx={{ fontSize: 12, color: ink.secondary }}>{tr(`casa ${matched} papéis`, `fits ${matched} roles`)}</Box>}
      </Box>
    </Box>
  );
}

/** Compara classes por papel, atributo-chave, complexidade e magia (3C). Só a pessoa escolhe, no botão do cartão. */
export function ClassCompare({ classes, currentId, canEdit, onPick, onSkip, initial = NO_FILTER }: {
  classes: RuleEntry[];
  currentId?: string;
  canEdit: boolean;
  onPick: (id: string) => void;
  onSkip?: () => void;
  initial?: ConceptFilter;
}) {
  const [filter, setFilter] = useState<ConceptFilter>(initial);
  const profiles = useMemo(() => classes.map(classProfile), [classes]);
  const shown = useMemo(() => suggestClasses(profiles, filter), [profiles, filter]);
  const toggleRole = (role: typeof ROLES[number]) => setFilter((f) => ({ ...f, roles: f.roles.includes(role) ? f.roles.filter((r) => r !== role) : [...f.roles, role] }));
  const chips = (title: string, items: { on: boolean; label: string; onClick: () => void }[]) => (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.75 }}>
      <Label>{title}</Label>
      <Box role="group" aria-label={title} sx={{ display: 'flex', gap: 0.75, flexWrap: 'wrap' }}>
        {items.map((i) => <Pill key={i.label} look={i.on ? 'sel' : 'default'} onClick={i.onClick}>{i.label}</Pill>)}
      </Box>
    </Box>
  );
  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
      <Box sx={[cardSx, { p: 1.5, display: 'flex', flexDirection: 'column', gap: 1.5 }]}>
        {chips(tr('O que você quer fazer?', 'What do you want to do?'), ROLES.map((r) => ({ on: filter.roles.includes(r), label: ROLE_LABEL[r], onClick: () => toggleRole(r) })))}
        {chips(tr('Magia', 'Magic'), [
          { on: filter.magic === 'any', label: tr('Tanto faz', 'Any'), onClick: () => setFilter((f) => ({ ...f, magic: 'any' })) },
          { on: filter.magic === 'with', label: tr('Conjura magias', 'Casts spells'), onClick: () => setFilter((f) => ({ ...f, magic: 'with' })) },
          { on: filter.magic === 'without', label: tr('Sem magia', 'No spellcasting'), onClick: () => setFilter((f) => ({ ...f, magic: 'without' })) },
        ])}
        {chips(tr('Decisões', 'Decisions'), [
          { on: filter.complexity === 'any', label: tr('Qualquer quantidade', 'Any amount'), onClick: () => setFilter((f) => ({ ...f, complexity: 'any' })) },
          { on: filter.complexity === 'low', label: tr('Poucas', 'Few'), onClick: () => setFilter((f) => ({ ...f, complexity: 'low' })) },
          { on: filter.complexity === 'medium', label: tr('Até algumas', 'Up to some'), onClick: () => setFilter((f) => ({ ...f, complexity: 'medium' })) },
        ])}
        <Box sx={{ fontSize: 13, color: ink.secondary }}>
          {tr('São sugestões para comparar, nada é escolhido sozinho. Cada cartão cita o livro e a página da classe.', 'These are suggestions to compare; nothing is chosen for you. Each card cites the class’s book and page.')}
        </Box>
        {onSkip && <Box><Button variant="outlined" onClick={onSkip}>{tr('Pular sugestões', 'Skip suggestions')}</Button></Box>}
      </Box>
      <Box aria-live="polite" sx={{ fontSize: 13, color: ink.secondary }}>
        {shown.length ? tr(`${shown.length} classe(s)`, `${shown.length} class(es)`) : tr('Nenhuma classe cabe nesses filtros. Afrouxe um deles.', 'No class fits these filters. Loosen one of them.')}
      </Box>
      <Box component="ul" sx={{ m: 0, p: 0, display: 'grid', gap: 1.5, gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))' }}>
        {shown.map(({ profile, matched }) => (
          <ClassCard key={profile.id} profile={profile} matched={matched.length} current={profile.id === currentId} canEdit={canEdit} onPick={onPick} />
        ))}
      </Box>
    </Box>
  );
}

/** A comparação num diálogo (a aba Classe, no modo livre). */
export function ClassCompareDialog({ open, onClose, ...rest }: { open: boolean; onClose: () => void; classes: RuleEntry[]; currentId?: string; canEdit: boolean; onPick: (id: string) => void }) {
  const theme = useTheme();
  const full = useMediaQuery(theme.breakpoints.down('sm'));
  return (
    <Dialog open={open} onClose={onClose} fullScreen={full} maxWidth="lg" fullWidth PaperProps={{ sx: { bgcolor: parchment.page, border: `1px solid ${rule}` } }}>
      <DialogTitle sx={{ display: 'flex', alignItems: 'center', gap: 1, font: `700 20px ${displayFont}` }}>
        <Box component="span" sx={{ flex: 1 }}>{tr('Comparar classes', 'Compare classes')}</Box>
        <IconButton aria-label={tr('Fechar', 'Close')} onClick={onClose}><CloseIcon /></IconButton>
      </DialogTitle>
      <DialogContent><ClassCompare {...rest} onPick={(id) => { rest.onPick(id); onClose(); }} /></DialogContent>
    </Dialog>
  );
}
