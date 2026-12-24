import { useMemo, useState } from 'react';
import { Box, ButtonBase, Dialog, InputBase, Typography } from '@mui/material';
import { KeyboardReturn as EnterIcon, Search as SearchIcon } from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import { useRole } from '../services/auth';
import { SECTION_LABEL, visibleNav, type NavItem } from '../layouts/navigation';
import { gold, greenInk, ink, rule } from '../theme';
import { tr } from '../i18n';

// A busca (⌘K / Ctrl+K, o campo do topo da Início e a lupa do celular): ir para uma página ou
// ferramenta pelo teclado. Decisão do usuário: só navegação — nada de regras da AON aqui.
// Chunk próprio: o atalho e o campo do topo só pedem para abrir (`pf2e:open-search`).

/** Sem acento e em minúsculas: "configuracoes" acha "Configurações". */
const fold = (text: string) => text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

function score(item: NavItem, query: string): number {
  if (!query) return 1;
  const name = fold(item.text);
  if (name.startsWith(query)) return 3;
  if (name.includes(query)) return 2;
  return item.keywords.some((k) => k.includes(query)) ? 1 : 0;
}

export default function CommandPalette({ onClose }: { onClose: () => void }) {
  const { isGm, isPlatformAdmin } = useRole();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [index, setIndex] = useState(0);

  const results = useMemo(() => {
    const q = fold(query.trim());
    return visibleNav(isGm, isPlatformAdmin)
      .map((item) => ({ item, s: score(item, q) }))
      .filter((r) => r.s > 0)
      .sort((a, b) => b.s - a.s)
      .map((r) => r.item);
  }, [query, isGm, isPlatformAdmin]);
  const current = Math.min(index, Math.max(0, results.length - 1));

  const go = (item: NavItem | undefined) => {
    if (!item) return;
    onClose();
    navigate(item.path);
  };

  return (
    <Dialog
      open
      onClose={onClose}
      fullWidth
      maxWidth="sm"
      aria-label={tr("Ir para uma página", 'Go to a page')}
      sx={{ '& .MuiDialog-container': { alignItems: 'flex-start' } }}
      slotProps={{ paper: { sx: { mt: { xs: 2, sm: '12vh' }, mx: 1, width: 'calc(100% - 16px)' } } }}
    >
      <Box component="label" sx={{ display: 'flex', alignItems: 'center', gap: 1.5, px: 2, height: 56, cursor: 'text', color: ink.secondary, borderBottom: `1px solid ${rule}`,
        '&:focus-within': { color: greenInk.main, boxShadow: `inset 0 -3px 0 ${greenInk.main}` } }}>
        <SearchIcon />
        <InputBase
          autoFocus
          fullWidth
          placeholder={tr("Ir para… (página ou ferramenta)", 'Go to… (page or tool)')}
          value={query}
          inputProps={{ 'aria-label': tr('Ir para uma página ou ferramenta', 'Go to a page or tool'), role: 'combobox', 'aria-expanded': true, 'aria-controls': 'busca-resultados' }}
          onChange={(e) => { setQuery(e.target.value); setIndex(0); }}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown') { e.preventDefault(); setIndex((current + 1) % Math.max(1, results.length)); }
            else if (e.key === 'ArrowUp') { e.preventDefault(); setIndex((current - 1 + results.length) % Math.max(1, results.length)); }
            else if (e.key === 'Enter') { e.preventDefault(); go(results[current]); }
          }}
          sx={{ fontSize: '1rem', color: ink.primary, '& input': { caretColor: greenInk.main } }}
        />
      </Box>
      <Box id="busca-resultados" role="listbox" component="ul" sx={{ listStyle: 'none', m: 0, p: 1, maxHeight: '60vh', overflowY: 'auto' }}>
        {results.length === 0 && (
          <Typography variant="body2" color="text.secondary" sx={{ p: 1.5 }}>{tr('Nenhuma página com esse nome.', 'No page with that name.')}</Typography>
        )}
        {results.map((item, i) => (
          <Box component="li" key={item.path} role="option" aria-selected={i === current}>
            <ButtonBase
              onClick={() => go(item)}
              onMouseEnter={() => setIndex(i)}
              sx={{
                width: '100%', display: 'flex', alignItems: 'center', gap: 1.5, px: 1.5, minHeight: 48, borderRadius: 1.5,
                justifyContent: 'flex-start', textAlign: 'left',
                bgcolor: i === current ? `${gold.bright}2E` : 'transparent',
              }}
            >
              <Box sx={{ color: gold.deep, display: 'flex' }}>{item.icon}</Box>
              <Typography sx={{ flex: 1, fontWeight: 600 }}>{item.text}</Typography>
              <Typography variant="caption" color="text.secondary">{SECTION_LABEL[item.section]}</Typography>
              {i === current && <EnterIcon fontSize="small" sx={{ color: ink.secondary }} />}
            </ButtonBase>
          </Box>
        ))}
      </Box>
    </Dialog>
  );
}
