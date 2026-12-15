import { useEffect, useRef, useState } from 'react';
import type { Scene } from './scenes';

/** Guarda só o tempo que falta para a ação atual. Retomar uma cena não
 * repete o passo inteiro nem deixa a barra avançar sem a demonstração. */
export function useSceneClock({ beats }: Scene, playing: boolean, still: boolean, paused: boolean) {
  const [step, setStep] = useState(() => still || paused ? beats.length - 1 : 0);
  const remaining = useRef(beats[step][0]);
  useEffect(() => {
    if (!playing || still) return;
    const start = performance.now();
    let completed = false;
    const timer = window.setTimeout(() => {
      completed = true;
      const next = (step + 1) % beats.length;
      remaining.current = beats[next][0];
      setStep(next);
    }, remaining.current);
    return () => {
      window.clearTimeout(timer);
      if (!completed) {
        remaining.current = Math.max(0, remaining.current - (performance.now() - start));
      }
    };
  }, [step, playing, still, beats]);
  return still ? beats.length - 1 : step;
}
