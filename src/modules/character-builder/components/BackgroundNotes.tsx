import { useEffect, useRef, useState } from 'react';
import { Alert, Box, TextField, Typography } from '@mui/material';
import { ink, rule } from '../../../theme';
import { tr } from '../../../i18n';
import { fetchNotes, saveNotes } from '../../../services/notes';

/**
 * O background do personagem (F8.9): é o mesmo das Anotações da Ficha (`character_notes`), sem campo novo. As anotações
 * são da ficha da mesa, então só aparecem depois de aplicar. Texto longo: campo não controlado (regra da interface).
 */
export function BackgroundNotes({ slug, canEdit }: { slug: string; canEdit: boolean }) {
  const [loaded, setLoaded] = useState<{ background: string; data: Record<string, unknown>; base: number | null } | null>(null);
  const [failed, setFailed] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const ref = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    let alive = true;
    void fetchNotes(slug).then((raw) => {
      if (!alive) return;
      if (raw === undefined) { setFailed(true); return; }
      setFailed(false);
      const data = (raw?.data && typeof raw.data === 'object' ? raw.data : { background: '', notes: [] }) as Record<string, unknown>;
      setLoaded({ background: typeof data.background === 'string' ? data.background : '', data, base: raw?.updatedAt ?? null });
    });
    return () => { alive = false; };
  }, [slug]);

  const save = async () => {
    if (!loaded || !ref.current || ref.current.value === loaded.background) return;
    const background = ref.current.value;
    const data = { ...loaded.data, background, notes: Array.isArray(loaded.data.notes) ? loaded.data.notes : [] };
    const out = await saveNotes(slug, data, loaded.base);
    if (out.ok) {
      setLoaded({ background, data, base: out.updatedAt });
      setStatus(tr('Background salvo nas Anotações.', 'Background saved to Notes.'));
    } else setStatus(out.conflict ? tr('As Anotações mudaram em outro aparelho; recarregue.', 'Notes changed on another device; reload.') : out.error);
  };

  if (failed) return <Alert severity="warning">{tr('Não foi possível carregar as Anotações.', 'Could not load Sheet Notes.')}</Alert>;
  if (!loaded) return <Typography variant="body2" sx={{ color: ink.secondary }}>{tr('Carregando anotações…', 'Loading notes…')}</Typography>;
  return (
    <Box>
      <Typography sx={{ fontSize: 13, mb: 1.5, color: ink.secondary }}>{tr('Esta história também aparece nas Anotações da Ficha.', 'This story also appears in Sheet Notes.')}</Typography>
      <TextField multiline minRows={5} placeholder={tr('O que levou seu personagem a se aventurar?', 'What made your character set out on an adventure?')}
        sx={{ '& .MuiOutlinedInput-root': { lineHeight: '30px', p: 1.5 }, '& textarea': {
          backgroundImage: `repeating-linear-gradient(transparent 0 29px, ${rule}88 29px 30px)`,
        } }} fullWidth defaultValue={loaded.background} inputRef={ref} disabled={!canEdit}
        onBlur={() => void save()} slotProps={{ htmlInput: { maxLength: 20000, 'aria-label': tr('História do personagem', 'Character story') } }} />
      {status && <Alert severity="info" sx={{ mt: 1 }} onClose={() => setStatus(null)}>{status}</Alert>}
    </Box>
  );
}
