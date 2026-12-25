/** Fonction de masse initiale de Kroupa : intégrales exactes et tirage. */
import { IMF } from '../donnees/univers';
import type { Alea } from './alea';

const { min, coupure, max, penteBasse: a, penteHaute: b } = IMF;
/** Raccord : la densité est continue à la coupure. */
const K = Math.pow(coupure, b - a);
const integ = (m1: number, m2: number, p: number) => (Math.pow(m2, p) - Math.pow(m1, p)) / p;

function integrale(m1: number, m2: number, ordre: 0 | 1): number {
  const lo = Math.max(m1, min), hi = Math.min(m2, max);
  if (hi <= lo) return 0;
  let s = 0;
  if (lo < coupure) s += integ(lo, Math.min(hi, coupure), 1 - a + ordre);
  if (hi > coupure) s += K * integ(Math.max(lo, coupure), hi, 1 - b + ordre);
  return s;
}

const TOTAL = integrale(min, max, 0);

/** Part des étoiles (en nombre) qui naissent entre deux masses. */
export const fraction = (m1: number, m2: number): number => integrale(m1, m2, 0) / TOTAL;

/** Masse moyenne d'une étoile à la naissance. */
export const MASSE_MOYENNE = integrale(min, max, 1) / TOTAL;

/** Tire une masse par inversion de la fonction de répartition. */
export function tirerMasse(alea: Alea): number {
  const u = alea() * TOTAL;
  const bas = integrale(min, coupure, 0);
  if (u < bas) {
    const p = 1 - a;
    return Math.pow(u * p + Math.pow(min, p), 1 / p);
  }
  const p = 1 - b;
  return Math.min(max, Math.pow(((u - bas) / K) * p + Math.pow(coupure, p), 1 / p));
}
