import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { keyframes } from '@emotion/react';
import { ChevronLeft, ChevronRight, PauseRounded, PlayArrowRounded } from '@mui/icons-material';
import { Box, ButtonBase, IconButton, Typography } from '@mui/material';
import { chrome, displayFont, gold, green, greenInk, ink, parchment, rule } from '../../../theme';
import { useReducedMotion } from '../../../motion/motion';
import { SCENES, type Scene } from './scenes';
import { SceneFrame } from './SceneFrame';
import { useSceneClock } from './useSceneClock';
import { tr } from '../../../i18n';

/** Quanto cada cena fica na tela antes da próxima. */
const duration = (scene: Scene) => scene.beats.reduce((ms, [delay]) => ms + delay, 0);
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

const cueIn = keyframes`
  from { opacity: 0; transform: translateY(6px); }
  to { opacity: 1; transform: none; }
`;

function Demo({ scene, playing, reduced, paused, guided }: {
  scene: Scene; playing: boolean; reduced: boolean; paused: boolean; guided: boolean;
}) {
  const current = useSceneClock(scene, playing, reduced, paused);
  const Icon = scene.Icon;
  return (
    <SceneFrame label={scene.fullLabel ?? scene.label} dark={scene.dark} tabbed={!guided}
      footer={guided && (
        <Box sx={{ color: chrome.text, bgcolor: green.deepest, borderTop: `1px solid ${gold.main}77`, px: 1.75, py: 1.25 }}>
          <Box sx={{ display: 'flex', gap: 1, alignItems: 'center', minHeight: 30 }}>
            <Icon sx={{ fontSize: 19, color: gold.bright }} />
            <Box key={current} sx={{ fontSize: { xs: '.87rem', sm: '1rem' }, fontWeight: 600, lineHeight: 1.2, animation: `${cueIn} 280ms ease-out` }}>
              {scene.beats[current][1]}
            </Box>
          </Box>
          <Box sx={{ display: 'flex', gap: .5, mt: .75 }}>
            {scene.beats.map(([,label], i) =>
              <Box key={label} sx={{ flex: 1, height: 3, borderRadius: 1, bgcolor: i <= current ? gold.bright : chrome.lineStrong, transition: 'background-color 260ms' }} />)}
          </Box>
        </Box>
      )}>
      <scene.Scene step={current} playing={playing} />
    </SceneFrame>
  );
}

/**
 * A vitrine da tela de entrada: uma cena por vez, trocando sozinha. Só a cena da vez (e a
 * que está saindo, durante o crossfade) fica montada. Quem marca o tempo é a barra de
 * progresso (CSS), e o fim dela troca a cena: com o mouse em cima ela para; com a aba oculta
 * ou a vitrine fora da tela, para a cena também. Movimento reduzido: só troca pelos botões.
 */
export const Showcase = ({ guided = false, covered = false }: { guided?: boolean; covered?: boolean }) => {
  const reduced = useReducedMotion();
  const [replay, setReplay] = useState(0);
  const [index, setIndex] = useState(0);
  const [leaving, setLeaving] = useState<number | null>(null);
  const [paused, setPaused] = useState(false);
  const [navFocused, setNavFocused] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [hidden, setHidden] = useState(() => typeof document !== 'undefined' && document.hidden);
  const [onScreen, setOnScreen] = useState(() => typeof IntersectionObserver === 'undefined');
  const root = useRef<HTMLDivElement>(null);
  const pointerX = useRef<number | null>(null);

  useEffect(() => {
    const onVisibility = () => setHidden(document.hidden);
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);

  useEffect(() => {
    const el = root.current?.querySelector('[data-stage]') ?? root.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(([entry]) => setOnScreen(entry.isIntersecting && entry.intersectionRatio >= 0.55), { threshold: 0.55 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (leaving === null) return;
    const timer = window.setTimeout(() => setLeaving(null), FADE_MS);
    return () => window.clearTimeout(timer);
  }, [leaving]);

  // A cena anima sempre que alguém pode vê-la; o mouse em cima só segura a troca.
  const playing = !covered && !paused && !hidden && onScreen && !reduced;
  const advancing = playing && !hovered && !navFocused;
  // Ao sair da pausa manual em outra cena, recomece do primeiro passo.
  const [changedWhilePaused, setChangedWhilePaused] = useState(false);
  const togglePause = () => {
    if (paused && changedWhilePaused) setReplay(r => r + 1);
    setChangedWhilePaused(false);
    setPaused(!paused);
  };

  const go = (raw: number) => {
    const next = (raw + SCENES.length) % SCENES.length;
    if (next === index) {
      if (!reduced && !paused) setReplay(r => r + 1);
      return;
    }
    if (paused) setChangedWhilePaused(true);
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
        key={`${s.id}-${replay}`}
        aria-hidden
        sx={{
          gridArea: '1 / 1',
          minWidth: 0,
          pointerEvents: entering ? undefined : 'none',
          animation: reduced || leaving === null ? 'none' : `${entering ? sceneIn : sceneOut} ${FADE_MS}ms cubic-bezier(.2,.8,.2,1) forwards`,
          // A cena congela junto com a vitrine (as animações CSS de dentro também); com
          // movimento reduzido ela é só o quadro final, sem animação nenhuma.
          '& *': reduced || paused
            ? { animation: 'none !important', transition: 'none !important' }
            : playing ? undefined : { animationPlayState: 'paused !important' },
        }}
      >
        <Demo scene={s} playing={entering && playing} reduced={reduced} paused={paused} guided={guided} />
      </Box>
    );
  };

  if (guided) {
    const controls = [
      { id: 'previous', label: tr('Anterior', 'Previous'), Icon: ChevronLeft, action: () => go(index - 1) },
      ...(reduced ? [] : [{
        id: 'play', label: paused ? tr('Continuar apresentação', 'Resume tour') : tr('Pausar apresentação', 'Pause tour'),
        Icon: paused ? PlayArrowRounded : PauseRounded, action: togglePause,
      }]),
      { id: 'next', label: tr('Próxima', 'Next'), Icon: ChevronRight, action: () => go(index + 1) },
    ];
    return (
      <Box ref={root} id="conheca-o-covil" tabIndex={-1} role="region" aria-labelledby="tour-title"
        aria-roledescription={tr('carrossel', 'carousel')}
        onPointerEnter={e => setHovered(e.pointerType === 'mouse')} onPointerLeave={() => setHovered(false)}
        sx={{
          display: 'grid', alignItems: 'center', scrollMarginTop: 24,
          gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'minmax(0, 2fr) minmax(0, 3fr)' },
          gridTemplateAreas: { xs: '"head" "nav" "stage" "caption"', md: '"head stage" "nav stage" "caption stage"' },
          columnGap: { md: 4, lg: 8 }, rowGap: 2.5, '& .Mui-focusVisible': { outlineColor: greenInk.main },
        }}>
        <Box sx={{ gridArea: 'head', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1, flexWrap: 'wrap' }}>
          <Typography id="tour-title" variant="h2">{tr('Na mesa', 'At the table')}</Typography>
          <Box sx={{ display: 'flex', gap: .5 }}>
            {controls.map(({ id, label, Icon, action }) =>
              <IconButton key={id} aria-label={label} title={label}
                onClick={action} sx={{ width: 40, height: 40, border: `1px solid ${rule}`, color: greenInk.main }}><Icon /></IconButton>)}
          </Box>
        </Box>
        <Box role="group" aria-label={tr('Escolher ferramenta', 'Choose a tool')} onKeyDown={onKeyDown}
          onFocus={() => setNavFocused(true)} onBlur={e => setNavFocused(e.currentTarget.contains(e.relatedTarget))}
          sx={{ gridArea: 'nav', display: 'grid', gap: 1, gridTemplateColumns: { xs: 'repeat(2, minmax(0, 1fr))', sm: 'repeat(4, minmax(0, 1fr))', md: 'repeat(2, minmax(0, 1fr))' } }}>
          {SCENES.map((s, i) => {
            const active = i === index;
            const Icon = s.Icon;
            return <ButtonBase key={s.id} onClick={() => go(i)} aria-pressed={active}
              sx={{ position: 'relative', overflow: 'hidden', borderRadius: 1.5, minHeight: 45, gap: 1, px: { xs: 1, lg: 2 },
                justifyContent: 'start', textAlign: 'left', fontWeight: 600, fontSize: { xs: '.88rem', lg: '1rem' },
                border: `1px solid ${active ? green.light : rule}`, color: active ? chrome.text : ink.primary,
                bgcolor: active ? green.main : 'transparent', '&:hover': { bgcolor: active ? green.main : parchment.page },
                '@media (prefers-reduced-motion: no-preference)': { transition: 'background-color 200ms, color 200ms' } }}>
              <Icon sx={{ fontSize: 19, color: active ? gold.bright : greenInk.mid }} />
              {s.label}
              {active && !reduced && <Box key={replay} aria-hidden onAnimationEnd={() => go(index + 1)}
                sx={{ position: 'absolute', inset: 'auto 0 0', height: 3, bgcolor: gold.bright, transformOrigin: 'left',
                  animation: `${fill} ${duration(scene)}ms linear forwards`, animationPlayState: advancing ? 'running' : 'paused' }} />}
            </ButtonBase>;
          })}
        </Box>
        <Box data-stage sx={{ gridArea: 'stage', minWidth: 0, display: 'grid', userSelect: 'none', touchAction: 'pan-y' }}
          onPointerDown={onPointerDown} onPointerUp={onPointerUp} onPointerCancel={() => { pointerX.current = null; }}>
          {leaving !== null && leaving !== index && stage(leaving, false)}
          {stage(index, true)}
        </Box>
        <Box aria-live={advancing ? 'off' : 'polite'} aria-atomic sx={{ gridArea: 'caption', minHeight: { xs: 124, sm: 98, md: 135, lg: 100 } }}>
          <Typography variant="h3" sx={{ mb: .75 }}>{scene.title}</Typography>
          <Typography sx={{ color: ink.secondary }}>{scene.text}</Typography>
        </Box>
      </Box>
    );
  }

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
            onClick={togglePause}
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
                <Box key={replay} aria-hidden onAnimationEnd={() => go(index + 1)} sx={{
                  position: 'absolute', inset: { xs: 'auto 0 0', lg: '0 0 auto' }, height: 3, backgroundColor: { xs: gold.bright, lg: gold.main }, transformOrigin: 'left',
                  animation: reduced ? 'none' : `${fill} ${duration(scene)}ms linear forwards`,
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
