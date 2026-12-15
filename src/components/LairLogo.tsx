import { Box } from '@mui/material';
import { chrome, gold, green, onFrame } from '../theme';

// Assinatura horizontal da página pública. Letras em curvas para manter a
// composição mesmo antes da carga das fontes.
export function LairLogo({ symbol = false, width }: { symbol?: boolean; width?: number }) {
  return (
    <Box component="svg" viewBox={symbol ? '0 0 76 76' : '0 0 330 76'} role="img" aria-label="Dice Lair"
      sx={{ display: 'block', width: width ?? { xs: 122, sm: 196, lg: 218 }, flexShrink: 0, mr: 'auto' }}>
      <g fill={gold.bright}>
        <path d="M2 65h5V40Q7 18 28 10L31 15Q13 22 13 41V61L19 68H2ZM74 65h-5V40Q69 18 48 10L45 15Q63 22 63 41V61L57 68H74Z" />
        <path d="M38 0L41 9 49 12 41 15 38 24 35 15 27 12 35 9Z" fill={onFrame.paper} />
        <path d="M38 25L58 36.5V59.5L38 71 18 59.5V36.5Z" />
        <path d="M18 36.5L38 25 58 36.5 38 35Z M26 55L38 35 50 55Z" fill={chrome.text} />
        <path d="M38 71L50 55 58 59.5Z M38 35L58 36.5 50 55Z" fill={gold.main} />
        <path d="M38 25V35M18 36.5L38 35 58 36.5 50 55 58 59.5M18 59.5L26 55 18 36.5M26 55L38 71 50 55 38 35 26 55H50" stroke={green.main} strokeWidth="2.3" fill="none" strokeLinejoin="round" />
      </g>
      {!symbol && <>
      <g fill={onFrame.paper} fillRule="evenodd">
        <path d="M85 21H101Q120 21 120 39T101 57H85L89 54V24ZM96 24V54H101Q112 54 112 39T101 24Z" />
        <path d="M123 21H138L134 24V54L138 57H123L127 54V24Z" />
        <path d="M173 22V32Q169 23 161 23Q150 23 150 39T162 55Q170 55 174 45L173 55Q168 58 161 58Q142 58 142 39T161 20Q168 20 173 22Z" />
        <path d="M177 21H203V29L199 24H188V37H197L200 34V43L197 40H188V54H200L205 48L203 57H177L181 54V24Z" />
      </g>
      <g fill={gold.bright} fillRule="evenodd" transform="translate(8)">
        <path d="M211 21H225L221 24V54H230L235 48L233 57H211L215 54V24Z" />
        <path d="M233 57L237 54 251 19 265 54 268 57H255L258 54 255 46H243L240 54 243 57ZM244 43H254L249 30Z" />
        <path d="M268 21H281L278 24V54L281 57H268L271 54V24Z" transform="translate(1 0)" />
        <path transform="translate(3 0)" d="M283 21H296Q309 21 309 31Q309 38 302 41L311 54 316 57H306L295 42H293V54L296 57H283L286 54V24ZM293 24V39H295Q302 39 302 31T295 24Z" />
      </g>
      </>}
    </Box>
  );
}
