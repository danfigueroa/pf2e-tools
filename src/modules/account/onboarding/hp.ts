import { ink, status } from '../../../theme';

/** A cor da barra de PV, a mesma regra do `hpBarColor` da ficha. */
export const hpColor = (current: number, max: number) => {
  if (current <= 0) return ink.disabled;
  const ratio = current / max;
  return ratio > 0.5 ? status.success : ratio > 0.25 ? status.warning : status.error;
};
