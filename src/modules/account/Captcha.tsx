import { useEffect, useRef } from 'react';
import { Box } from '@mui/material';
import { captchaEnabled, mountCaptcha } from '../../services/captcha';
import { themeMode } from '../../theme';
import { isEn } from '../../i18n';

/** O lugar do desafio. Um por tela; some sem CAPTCHA configurado e quase sempre fica vazio. */
export const Captcha = () => {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => (box.current ? mountCaptcha(box.current, themeMode, isEn ? 'en' : 'pt-br') : undefined), []);
  return captchaEnabled ? <Box ref={box} sx={{ '&:empty': { display: 'none' } }} /> : null;
};
