import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { keyframes } from '@emotion/react';
import { PauseRounded, PlayArrowRounded } from '@mui/icons-material';
import { Box, ButtonBase } from '@mui/material';
import { chrome, displayFont, gold, green, ink, parchment } from '../../../theme';
import { useReducedMotion } from '../../../motion/motion';
import { SCENES } from './scenes';
import { SceneFrame } from './SceneFrame';
import { ScenePlaying } from './useSceneClock';
import { tr } from '../../../i18n';

/** Quanto cada cena fica na tela antes da próxima. */
const SCENE_MS = 7000;
const FADE_MS = 450;
const SWIPE_PX = 40;

const fill = keyframes`
  0% { transform: scaleX(0); }
  100% { transform: scaleX(1); }
`;
const sceneIn = keyframes`
  0% { opacity: 0; transform: translateY(10px) scale(0.98); }
  100% { opacity: 1; transform: none; }
`;
const sceneOut = keyframes`
  0% { opacity: 1; transform: none; }
  100% { opacity: 0; transform: translateY(-6px) scale(0.98); }
`;

/**
 * A vitrine da tela de entrada: uma cena por vez, trocando sozinha. Só a cena da vez (e a
 * que está saindo, durante o crossfade) fica montada. Quem marca o tempo é a barra de
 * progresso (CSS), e o fim dela troca a cena: com o mouse em cima ela para; com a aba oculta
 * ou a vitrine fora da tela, para a cena também. Movimento reduzido: só troca pelos botões.
 */
export const Showcase = () => {
  const reduced = useReducedMotion();
  const [index, setIndex] = useState(0);
  const [leaving, setLeaving] = useState<number | null>(null);
  const [paused, setPaused] = useState(false);
  const [navFocused, setNavFocused] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [hidden, setHidden] = useState(() => typeof document !== 'undefined' && document.hidden);
  const [onScreen, setOnScreen] = useState(true);
  const root = useRef<HTMLDivElement>(null);
  const pointerX = useRef<number | null>(null);

  useEffect(() => {
    const onVisibility = () => setHidden(document.hidden);
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);

  useEffect(() => {
    const el = root.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(([entry]) => setOnScreen(entry.isIntersecting && entry.intersectionRatio >= 0.25), { threshold: 0.25 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (leaving === null) return;
    const timer = window.setTimeout(() => setLeaving(null), FADE_MS);
    return () => window.clearTimeout(timer);
  }, [leaving]);

  // A cena anima sempre que alguém pode vê-la; o mouse em cima só segura a troca.
  const playing = !paused && !hidden && onScreen && !reduced;
  const advancing = playing && !hovered && !navFocused;

  const go = (raw: number) => {
    const next = (raw + SCENES.length) % SCENES.length;
    if (next === index) return;
    setLeaving(reduced ? null : index);
    setIndex(next);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    e.preventDefault();
    const buttons = Array.from(e.currentTarget.querySelectorAll('button'));
    const from = buttons.findIndex((button) => button === e.target);
    const next = (from + (e.key === 'ArrowRight' ? 1 : -1) + buttons.length) % buttons.length;
    go(next);
    buttons[next].focus();
  };
  const onPointerDown = (e: PointerEvent) => { pointerX.current = e.clientX; };
  const onPointerUp = (e: PointerEvent) => {
    if (pointerX.current === null) return;
    const dx = e.clientX - pointerX.current;
    pointerX.current = null;
    if (Math.abs(dx) >= SWIPE_PX) go(index + (dx < 0 ? 1 : -1));
  };

  const scene = SCENES[index];
  const stage = (i: number, entering: boolean) => {
    const s = SCENES[i];
    return (
      <Box
        key={s.id}
        aria-hidden
        sx={{
          gridArea: '1 / 1',
          minWidth: 0,
          pointerEvents: entering ? undefined : 'none',
          animation: reduced || leaving === null ? 'none' : `${entering ? sceneIn : sceneOut} ${FADE_MS}ms cubic-bezier(.2,.8,.2,1) forwards`,
          // A cena congela junto com a vitrine (as animações CSS de dentro também); com
          // movimento reduzido ela é só o quadro final, sem animação nenhuma.
          '& *': reduced
            ? { animation: 'none !important', transition: 'none !important' }
            : playing ? undefined : { animationPlayState: 'paused' },
        }}
      >
        <ScenePlaying.Provider value={entering && playing}>
          <SceneFrame label={s.fullLabel ?? s.label} dark={s.dark} tabbed>
            <s.Scene />
          </SceneFrame>
        </ScenePlaying.Provider>
      </Box>
    );
  };

  return (
    <Box
      ref={root}
      id="conheca-o-covil"
      tabIndex={-1}
      role="region"
      aria-roledescription={tr('carrossel', 'carousel')}
      aria-label={tr("O que dá para fazer no Dice Lair", 'What you can do in Dice Lair')}
      onPointerEnter={(e) => setHovered(e.pointerType === 'mouse')}
      onPointerLeave={() => setHovered(false)}
      sx={{
        width: '100%', maxWidth: { xs: 600, lg: 980 }, scrollMarginTop: 16, mx: { xs: 'auto', md: 0 }, minWidth: 0,
        display: 'grid',
        gridTemplateColumns: 'minmax(0, 1fr) auto',
        // Uma ordem só no DOM: no celular a escolha da ferramenta fica embaixo, como grade; do `lg` para cima ela
        // vira as abas da janela, encostadas no palco.
        gridTemplateAreas: {
          xs: '"head pause" "stage stage" "caption caption" "nav nav"',
          lg: '"nav pause" "stage stage" "caption caption"',
        },
      }}
    >
      <Box sx={{ gridArea: 'head', mb: 1, display: { xs: 'flex', lg: 'none' }, alignItems: 'center', gap: 1.5 }}>
        <Box component="h2" sx={{ m: 0, color: chrome.text, fontFamily: displayFont, fontSize: '1.05rem' }}>
          {tr('Conheça o Dice Lair', 'Explore Dice Lair')}
        </Box>
        <Box component="span" aria-hidden sx={{ color: chrome.textMuted, fontSize: '0.8rem', fontVariantNumeric: 'tabular-nums' }}>
          {index + 1} / {SCENES.length}
        </Box>
      </Box>
      {!reduced && (
        <Box sx={{
          gridArea: 'pause', display: 'flex', alignItems: 'center', justifyContent: 'flex-end',
          mb: { xs: 1, lg: 0 }, pl: { lg: 0.5 }, pr: { lg: 0.75 },
          bgcolor: { lg: green.deepest }, borderTopRightRadius: { lg: 14 },
        }}>
          <ButtonBase
            onClick={() => setPaused(!paused)}
            aria-label={paused ? tr('Continuar apresentação', 'Resume tour') : tr('Pausar apresentação', 'Pause tour')}
            title={paused ? tr('Continuar apresentação', 'Resume tour') : tr('Pausar apresentação', 'Pause tour')}
            sx={{ width: 40, height: 40, borderRadius: '50%', color: chrome.text, border: `1px solid ${chrome.lineStrong}`,
              '&.Mui-focusVisible': { outline: `2px solid ${gold.bright}` } }}
          >
            {paused ? <PlayArrowRounded fontSize="small" /> : <PauseRounded fontSize="small" />}
          </ButtonBase>
        </Box>
      )}
      <Box
        onPointerDown={onPointerDown}
        onPointerUp={onPointerUp}
        onPointerCancel={() => { pointerX.current = null; }}
        sx={{ gridArea: 'stage', display: 'grid', touchAction: 'pan-y', userSelect: 'none', minWidth: 0 }}
      >
        {leaving !== null && leaving !== index && stage(leaving, false)}
        {stage(index, true)}
      </Box>

      <Box aria-live={advancing ? 'off' : 'polite'} aria-atomic="true" sx={{ gridArea: 'caption', mt: { xs: 2, lg: 3 }, minHeight: { xs: 112, sm: 92 }, maxWidth: 660 }}>
        <Box component="h3" sx={{ m: 0, fontFamily: displayFont, fontWeight: 700, fontSize: { xs: '1.15rem', sm: '1.3rem', lg: '1.6rem' }, lineHeight: 1.2, color: chrome.text }}>
          {scene.title}
        </Box>
        <Box component="p" sx={{ m: 0, mt: 0.75, fontSize: { xs: '0.95rem', lg: '1.08rem' }, lineHeight: 1.55, color: chrome.textSoft }}>{scene.text}</Box>
      </Box>

      <Box role="group" aria-label={tr('Escolher ferramenta', 'Choose a tool')}
        onKeyDown={onKeyDown} onFocus={() => setNavFocused(true)} onBlur={(e) => setNavFocused(e.currentTarget.contains(e.relatedTarget))}
        sx={{
          gridArea: 'nav', minWidth: 0,
          display: 'grid', gridTemplateColumns: { xs: 'repeat(4, minmax(0, 1fr))', lg: `repeat(${SCENES.length}, minmax(0, 1fr))` },
          gap: { xs: 0.5, lg: 0.25 }, mt: { xs: 1.5, lg: 0 },
          px: { lg: 0.75 }, pt: { lg: 0.75 },
          bgcolor: { lg: green.deepest }, borderTopLeftRadius: { lg: 14 },
        }}>
        {SCENES.map((s, i) => {
          const active = i === index;
          // A aba ativa tem a cor da tela da cena, para parecer parte da janela.
          const tabBg = s.dark ? chrome.raised : parchment.paper;
          return (
            <ButtonBase key={s.id} onClick={() => go(i)} aria-current={active ? 'true' : undefined}
              sx={{
                position: 'relative', overflow: 'hidden', minHeight: { xs: 42, lg: 46 }, px: 0.5, py: 0.75,
                fontFamily: 'inherit', fontSize: { xs: '0.73rem', sm: '0.82rem', lg: '0.86rem' }, fontWeight: active ? 700 : 500,
                whiteSpace: { lg: 'nowrap' },
                borderRadius: { xs: 1, lg: '10px 10px 0 0' },
                color: { xs: active ? chrome.text : chrome.textSoft, lg: active ? (s.dark ? chrome.text : ink.primary) : chrome.textSoft },
                backgroundColor: { xs: active ? chrome.active : chrome.raisedDeep, lg: active ? tabBg : 'transparent' },
                border: { xs: `1px solid ${active ? gold.main : chrome.lineStrong}`, lg: 'none' },
                '&:hover': { backgroundColor: { xs: chrome.active, lg: active ? tabBg : chrome.active } },
                '&.Mui-focusVisible': { outline: `2px solid ${gold.bright}`, outlineOffset: { xs: 1, lg: -2 } },
              }}>
              {s.label}
              {active && (
                <Box aria-hidden onAnimationEnd={() => go(index + 1)} sx={{
                  position: 'absolute', inset: { xs: 'auto 0 0', lg: '0 0 auto' }, height: 3, backgroundColor: { xs: gold.bright, lg: gold.main }, transformOrigin: 'left',
                  animation: reduced ? 'none' : `${fill} ${SCENE_MS}ms linear forwards`,
                  animationPlayState: advancing ? 'running' : 'paused',
                }} />
              )}
            </ButtonBase>
          );
        })}
      </Box>
    </Box>
  );
};
