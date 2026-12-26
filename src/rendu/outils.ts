import { APPARENCE } from '../rythme';
import type { RVB } from './moteur';

export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const borne = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const doux = (a: number, b: number, x: number) => { const t = borne((x - a) / (b - a)); return t * t * (3 - 2 * t); };
/** Rapprochement exponentiel, indépendant du nombre d'images par seconde. */
export const vers = (a: number, b: number, k: number, dt: number) => lerp(a, b, 1 - Math.exp(-k * dt));
export const melange = (a: RVB, b: RVB, t: number): RVB => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
export const hex = (h: string): RVB => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255) as RVB;

/** Couleur d'un corps chaud (approximation de Tanner Helland), un peu renforcée. */
export function couleurChaleur(T: number): RVB {
  // Teinte un peu réchauffée : à l'œil, un Soleil exact paraîtrait blanc.
  const t = borne(T * 0.84, 1500, 40000) / 100;
  const r = t <= 66 ? 255 : 329.7 * Math.pow(t - 60, -0.1332);
  const v = t <= 66 ? 99.47 * Math.log(t) - 161.12 : 288.12 * Math.pow(t - 60, -0.0755);
  const b = t >= 66 ? 255 : t <= 19 ? 0 : 138.52 * Math.log(t - 10) - 305.04;
  const c = [r, v, b].map((x) => borne(x / 255, 0, 1));
  // Les étoiles froides tirent vraiment vers le rouge orangé.
  c[1] *= 1 - 0.36 * doux(5000, 3000, T); c[2] *= 1 - 0.3 * doux(5000, 3000, T);
  const moy = (c[0] + c[1] + c[2]) / 3;
  const sat = 1.45;
  return c.map((x) => borne(moy + (x - moy) * sat, 0.02, 1.15)) as RVB;
}

/** Rayon affiché (fraction de la scène) pour un rayon réel en rayons solaires. */
export function tailleAffichee(R: number): number {
  const x = Math.log10(R), t = APPARENCE.tailles;
  if (x <= t[0][0]) return t[0][1];
  for (let i = 1; i < t.length; i++) if (x <= t[i][0]) return lerp(t[i - 1][1], t[i][1], (x - t[i - 1][0]) / (t[i][0] - t[i - 1][0]));
  return t.at(-1)![1];
}

/** Bruit régulier bon marché, pour faire flotter les points. */
export const flotte = (g: number, t: number) => Math.sin(g * 12.9 + t) * 0.6 + Math.sin(g * 78.2 + t * 0.53) * 0.4;
