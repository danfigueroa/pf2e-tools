import { Link as RouterLink } from 'react-router-dom';
import { Alert, Box, Button, ButtonBase, InputBase, MenuItem, TextField } from '@mui/material';
import { DeleteOutline as DeleteIcon, AutoStories, CakeOutlined, ChatBubbleOutline, ContentCopy, EditOutlined, ExploreOutlined,
  FlagOutlined, HistoryEdu, Link as LinkIcon, PersonOutline, Public, Upgrade } from '@mui/icons-material';
import { chrome, displayFont, gold, green, greenInk, ink } from '../../../theme';
import { locale, tr } from '../../../i18n';
import { VIEW_OK } from '../../character-viewer/sheetAccess';
import type { MemberRow } from '../../../services/members';
import { BackgroundNotes } from '../components/BackgroundNotes';
import { SectionHead } from '../components/ui';
import { IdentityCrest } from '../components/IdentityCrest';
import { HeroPortrait } from '../components/HeroPortrait';
import { cardSx, pressSx, tint } from '../components/uiTokens';
import type { BuildRecord, BuildState } from '../types';
import { DETAIL_FIELDS } from './detailFields';

type DetailKey = keyof BuildState['details'];

const traits = { age: CakeOutlined, gender: PersonOutline, pronouns: ChatBubbleOutline, ethnicity: Public, nationality: FlagOutlined };
const LEVELS = Array.from({ length: 20 }, (_, i) => i + 1);

export interface DetailsProps {
  state: BuildState;
  subtitle: string;
  build: BuildRecord;
  update: (change: (state: BuildState) => BuildState) => void;
  canEdit: boolean;
  /** GM: membros da mesa para escolher o dono. */
  members: MemberRow[] | null;
  owner: string | null;
  onOwner?: (user: string | null) => void;
  actions: { key: string; label: string; onClick: () => void; danger?: boolean; icon?: React.ReactNode }[];
  notice?: React.ReactNode;
}

/** Detalhes: nome e nível, quem é o personagem (retrato, idade, pronomes…), dono, retreinos, background e as ações. */
export function DetailsSection({ state, subtitle, build, update, canEdit, members, owner, onOwner, actions, notice }: DetailsProps) {
  const nameMissing = !state.name.trim();
  const setDetail = (key: DetailKey, value: string) =>
    update((s) => {
      const details = { ...s.details };
      if (value) details[key] = value;
      else delete details[key];
      return { ...s, details };
    });
  const card = [cardSx, { p: { xs: 1.5, sm: 2 }, display: 'flex', flexDirection: 'column', gap: 1.5 }] as const;
  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
      <Box sx={[cardSx, { overflow: 'hidden' }]}>
        <Box component="header" sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', flexWrap: 'wrap', gap: 1.5,
          p: 2, color: chrome.text, borderBottom: `2px solid ${gold.main}`,
          background: `radial-gradient(circle at 15% 45%, ${green.mid}, ${green.deepest} 80%)` }}>
          <IdentityCrest>
            <HeroPortrait slug={build.slug} name={state.name} portrait={state.details.portrait} published={build.publishedRev !== null}
              canEdit={canEdit} onPortrait={url => setDetail('portrait', url)} size={82} />
          </IdentityCrest>
          <Box sx={{ flex: '1 1 230px', minWidth: 0 }}>
            <Box component="label" sx={{ display: 'block', color: gold.bright, fontWeight: 700, fontSize: 11, letterSpacing: '.13em', textTransform: 'uppercase' }}>
              {tr('Nome', 'Name')}
              <InputBase fullWidth value={state.name} readOnly={!canEdit} onChange={e => update(s => ({ ...s, name: e.target.value }))}
                inputProps={{ maxLength: 80, 'aria-label': tr('Nome', 'Name'), 'aria-invalid': nameMissing }}
                endAdornment={canEdit && <EditOutlined sx={{ fontSize: 18, color: gold.bright }} />}
                sx={{ color: chrome.text, fontFamily: displayFont, fontSize: 25, fontWeight: 700,
                  borderBottom: `1px solid ${chrome.lineStrong}`, '&:focus-within': { borderColor: gold.bright } }} />
            </Box>
            {nameMissing && <Box role="alert">{tr('O nome não pode ficar vazio.', "The name can't be empty.")}</Box>}
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.5, mt: 1.5, alignItems: 'center' }}>
              <Box sx={{ flex: '1 1 100px', overflowWrap: 'anywhere', fontSize: 15 }}>{subtitle}</Box>
              <TextField select size="small" value={state.level} onChange={e => update(s => ({ ...s, level: Number(e.target.value) }))}
                disabled={!canEdit} slotProps={{ select: { inputProps: { 'aria-label': tr('Nível', 'Level') },
                  renderValue: n => <Box component="span" sx={{ color: green.deepest, WebkitTextFillColor: green.deepest }}>{tr(`Nível ${n}`, `Level ${n}`)}</Box> } }}
                sx={{ '& .MuiOutlinedInput-root': { bgcolor: gold.bright, color: green.deepest, fontWeight: 700, borderRadius: 8 },
                  '& svg': { color: green.deepest }, '& .Mui-disabled': { WebkitTextFillColor: green.deepest } }}>
                {LEVELS.map(n => <MenuItem key={n} value={n}>{n}</MenuItem>)}
              </TextField>
            </Box>
          </Box>
        </Box>
        <Box sx={{ p: 2, display: 'flex', flexDirection: 'column', gap: 1.5 }}>
          <SectionHead>{tr('Quem é', 'Who they are')}</SectionHead>
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
            {DETAIL_FIELDS.map(({ key, label }) => {
              const Icon = traits[key];
              const filled = !!state.details[key]?.trim();
              return <Box key={key} component="label" sx={{
                flex: '1 1 max(123px, calc(33.333% - 8px))', minWidth: 0, display: 'flex', gap: 1, alignItems: 'center', px: 1.25, py: 1,
                bgcolor: filled ? tint.green : tint.gold, borderRadius: 3, cursor: canEdit ? 'text' : 'default',
                '&:focus-within': { boxShadow: `inset 0 0 0 2px ${gold.main}` },
                '@media (prefers-reduced-motion: no-preference)': {
                  transition: 'background-color 280ms, box-shadow 220ms', '& svg': { transition: 'transform 320ms ease-out' },
                  '&:focus-within svg': { transform: 'rotate(-10deg) scale(1.18)' },
                },
              }}>
                <Icon sx={{ color: filled ? greenInk.mid : gold.deep, fontSize: 22 }}/>
                <Box component="span" sx={{ minWidth: 0, flex: 1, color: ink.secondary, fontSize: 12 }}>
                  {label}
                  <InputBase fullWidth readOnly={!canEdit} value={state.details[key] ?? ''} onChange={e => setDetail(key, e.target.value)}
                    placeholder={canEdit ? tr('Adicionar', 'Add') : '—'} inputProps={{ maxLength: 80, 'aria-label': label }}
                    sx={{ fontWeight: 600, '& input': { p: 0 }, '& input::placeholder': { color: greenInk.main, opacity: .9 } }} />
                </Box>
              </Box>;
            })}
          </Box>
          {(canEdit || state.details.portrait) && <Box component="details" sx={{ color: greenInk.main, fontSize: 14, '& summary': { cursor: 'pointer', fontWeight: 600, py: 1 } }}>
            <summary><LinkIcon sx={{ verticalAlign: 'middle', mr: .5 }} />{tr('Retrato por link', 'Portrait from link')}</summary>
            <TextField size="small" fullWidth sx={{ mt: 1 }} label={tr('Retrato (endereço da imagem)', 'Portrait (image address)')} value={state.details.portrait ?? ''}
              onChange={e => setDetail('portrait', e.target.value.trim())} slotProps={{ htmlInput: { maxLength: 500, readOnly: !canEdit, inputMode: 'url' } }}
              helperText={canEdit ? tr('Para enviar uma imagem, toque na câmera do retrato.', 'To upload an image, tap the camera on the portrait.') : undefined} />
          </Box>}
        {members && onOwner && (
          <TextField select size="small" label={tr('Dono', 'Owner')} sx={{ maxWidth: 320 }} value={owner ?? ''}
            slotProps={{ inputLabel: { shrink: true }, select: { displayEmpty: true, renderValue: value => {
              const member = members.find(m => m.userId === value);
              return member?.displayName ?? member?.username ?? (value ? build.ownerName ?? String(value).slice(0, 8) : tr('Sem dono', 'No owner'));
            } } }}
            onChange={(e) => onOwner(e.target.value || null)}>
            <MenuItem value="">{tr('Sem dono', 'No owner')}</MenuItem>
            {members.map((m) => <MenuItem key={m.userId} value={m.userId}>{m.displayName ?? m.username ?? m.userId.slice(0, 8)}</MenuItem>)}
          </TextField>
        )}
        </Box>
      </Box>

      {build.publishedRev !== null && (
        <Box sx={card}>
          <Box sx={{ display: 'flex', gap: 1, alignItems: 'center', fontFamily: displayFont, fontWeight: 700, color: greenInk.main }}>
            <HistoryEdu sx={{ color: gold.deep, fontSize: 30 }} />{tr('História do personagem', 'Character story')}
          </Box>
          <BackgroundNotes slug={build.slug} canEdit={canEdit} />
        </Box>
      )}

      {state.history.some((h) => h.kind === 'retrain') && (
        <Box sx={card}>
          <SectionHead note={tr('últimos 10', 'last 10')}>{tr('Retreinos', 'Retraining')}</SectionHead>
          {state.history.filter((h) => h.kind === 'retrain').slice(-10).reverse().map((h, i) => (
            <Box key={i} sx={{ fontSize: 14, color: ink.secondary, pl: 1.5, borderLeft: `3px solid ${gold.main}`, overflowWrap: 'anywhere' }}>
              {new Date(h.at).toLocaleDateString(locale)} · {h.by} · {h.note}
            </Box>
          ))}
        </Box>
      )}

      <Box sx={card}>
        <SectionHead>{tr('Ações', 'Actions')}</SectionHead>
        <Box sx={{ display: 'grid', gap: 1, gridTemplateColumns: 'repeat(auto-fit,minmax(min(100%,175px),1fr))' }}>
          {actions.filter(a => !a.danger).map(a => {
            const Icon = a.key === 'wiki' ? AutoStories : a.key === 'dup' ? ContentCopy : a.key === 'remaster' ? Upgrade : ExploreOutlined;
            return <ButtonBase key={a.key} onClick={a.onClick} {...VIEW_OK} sx={{ ...pressSx, justifyContent: 'flex-start', gap: 1.25,
              textAlign: 'left', color: greenInk.main, fontWeight: 600, bgcolor: tint.green, p: 1.5, borderRadius: 3, overflowWrap: 'anywhere' }}>
              {a.icon ?? <Icon fontSize="small"/>}{a.label}
            </ButtonBase>;
          })}
        </Box>
        {actions.filter(a => a.danger).map(a => <Button key={a.key} color="error" sx={{ alignSelf: 'flex-start' }}
          startIcon={<DeleteIcon />} onClick={a.onClick} {...VIEW_OK}>{a.label}</Button>)}
        {notice}
        <Box component="p" sx={{ m: 0, fontSize: 12, color: ink.secondary }}>
          {tr('Regras e textos de jogo: ', 'Game rules and text: ')}
          <RouterLink to="/creditos">{tr('créditos e licenças', 'credits and licenses')}</RouterLink>
        </Box>
      </Box>
    </Box>
  );
}

export const DetailsError = ({ message, onClose }: { message: string; onClose: () => void }) => (
  <Alert severity="error" onClose={onClose}>{message}</Alert>
);
