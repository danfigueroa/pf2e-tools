import { Box, Link, type SxProps } from '@mui/material';
import { tr } from '../i18n';

/** Termos e privacidade. Abrem em outra aba: no cadastro, a pessoa não perde o que digitou. */
export const LegalLinks = ({ sx }: { sx?: SxProps }) => (
  <Box sx={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'inherit', columnGap: 1.5, ...sx as object }}>
    <Link href="/termos" target="_blank" color="inherit">{tr('Termos de Uso', 'Terms of Use')}</Link>
    <Link href="/privacidade" target="_blank" color="inherit">{tr('Privacidade', 'Privacy')}</Link>
  </Box>
);
