import { keyframes } from '@emotion/react';
import { CheckRounded, CloseRounded } from '@mui/icons-material';
import { Box, IconButton, Typography } from '@mui/material';
import { chrome, gold, green, onFrame } from '../../theme';
import { tr } from '../../i18n';

const unfold = keyframes`
  from { transform: translateY(17px); }
  to { transform: translateY(0); }
`;

type Props = {
  title: string;
  /** O e-mail saiu: a carta sobe do envelope. */
  sent?: boolean;
  /** Mostra os dois passos do cadastro. */
  steps?: boolean;
  close: () => void;
  busy: boolean;
  animate: boolean;
};

export function AccessHeader({ title, sent: code = false, steps = false, close, busy, animate }: Props) {
  return (
    <Box sx={{
      position: 'relative', textAlign: 'center', color: onFrame.paper, pt: 2.25, pb: 2, px: 2,
      background: `radial-gradient(ellipse at 50% 0, ${green.mid}, ${green.main} 60%, ${green.deepest})`,
      borderBottom: `2px solid ${gold.main}`,
    }}>
      <IconButton aria-label={tr('Fechar', 'Close')} onClick={close} disabled={busy}
        sx={{ position: 'absolute', top: 6, right: 6, color: chrome.text, '&:hover': { bgcolor: green.mid } }}>
        <CloseRounded fontSize="small" />
      </IconButton>
      <Box component="svg" viewBox="0 0 192 72" aria-hidden sx={{
        display: 'block', width: 176, mx: 'auto', mb: 1.25,
        '@media (max-height: 590px)': { display: 'none' },
        '& .letter': { animation: code && animate ? `${unfold} 480ms cubic-bezier(.18,.88,.3,1.24)` : undefined },
      }}>
        <g stroke={gold.bright} fill="none">
          <circle cx="96" cy="38" r="33" opacity=".6" />
          <circle cx="96" cy="38" r="29" strokeDasharray="1 4" />
          <path d="M0 38H57M135 38H192M31 33H51M141 33H161" opacity=".7" />
        </g>
        <path d="M54 38l4 -6 4 6 -4 6ZM130 38l4 -6 4 6 -4 6ZM41 16l2 6 5 1 -5 1 -2 6 -2 -6 -5 -1 5 -1ZM151 46l2 6 5 1 -5 1 -2 6 -2 -6 -5 -1 5 -1Z" fill={gold.bright} />
        <path d="M71 30L96 10 121 30V60H71Z" fill={green.deepest} stroke={gold.bright} strokeWidth="2" />
        {code && <g className="letter">
          <path fill={onFrame.paper} stroke={gold.bright} d="M77 9H115V50H77Z" />
          <path d="M83 16H109M83 22H105" stroke={gold.main} strokeWidth="1.5" />
          {[84,90,96,102,108].map(x => <circle key={x} cx={x} cy="30" r="1.8" fill={green.main} />)}
        </g>}
        <path d="M71 30L96 47 121 30V60H71Z" fill={gold.bright} />
        <path d="M71 60L96 42 121 60Z" fill={chrome.text} />
        {!code && <path d="M71 30H121L96 49Z" fill={onFrame.paper} />}
        <circle cx="96" cy="45" r="8" fill={green.main} stroke={gold.main} strokeWidth="2" />
        <path d="M96 39L98 43 102 45 98 47 96 51 94 47 90 45 94 43Z" fill={gold.bright} />
      </Box>
      <Typography variant="h3" component="h2" id="access-title" sx={{ textWrap: 'balance', '@media (max-height: 590px)': { px: 3 } }}>
        {title}
      </Typography>
      {steps && (
        <Box component="ol" sx={{ mt: 1.5, display: 'flex', alignItems: 'center', justifyContent: 'center', listStyle: 'none', gap: 1.25 }}>
          {[tr('Seus dados', 'Your details'), tr('Confirmação', 'Confirmation')].map((label, i) => {
            const active = i === (code ? 1 : 0);
            return (
              <Box component="li" key={label} aria-current={active ? 'step' : undefined} sx={{
                display: 'flex', alignItems: 'center', gap: .75, fontSize: '.875rem', fontWeight: active ? 700 : 500,
                color: active ? onFrame.paper : chrome.textSoft,
                ...(i === 1 && { '&::before': { content: '""', height: '1px', width: 40, mr: .5, bgcolor: code ? gold.bright : chrome.lineStrong } }),
              }}>
                <Box component="span" sx={{ display: 'grid', placeItems: 'center', width: 22, height: 22, borderRadius: '50%',
                  bgcolor: active ? gold.bright : green.deepest, color: active ? green.deepest : chrome.text,
                  border: `1px solid ${active || code ? gold.bright : chrome.lineStrong}`, fontWeight: 700, fontSize: '.8rem' }}>
                  {code && i === 0 ? <CheckRounded sx={{ fontSize: 16 }} /> : i + 1}
                </Box>
                {label}
              </Box>
            );
          })}
        </Box>
      )}
    </Box>
  );
}
