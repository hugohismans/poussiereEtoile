/** Les trois événements spéciaux de l'atelier. Chaque fonction dessine l'instant t (en secondes). */
import { creerAlea } from '../modele/alea';
import { APPARENCE, RYTHME } from '../rythme';
import type { Moteur, RVB } from './moteur';
import { borne, doux, flotte, hex, lerp, melange } from './outils';
import type { Eclats } from './effets';

const OR: RVB = hex('#ffcf4a'), BLEU: RVB = [0.62, 0.78, 1], ROUGE: RVB = [1, 0.36, 0.2], BLANC: RVB = [1, 0.96, 0.9];
export interface Place { x: number; y: number; r: number }

/** Montée douce puis lente extinction : jamais de flash. */
export function eclat(t: number, montee: number, duree: number, calme: boolean): number {
  const max = APPARENCE.eclatMax * (calme ? RYTHME.calme.eclat : 1);
  return max * doux(0, montee, t) * (1 - 0.8 * doux(montee, duree, t));
}

export function dessinerCollision(m: Moteur, t: number, dt: number, c: Place, ecl: Eclats, calme: boolean): void {
  const T = RYTHME.collision;
  if (t < T.approche) {
    const u = t / T.approche;
    const sep = c.r * 0.72 * Math.pow(1 - u * 0.985, 0.42);
    // L'angle s'accélère à mesure que l'orbite se resserre.
    const ang = (calme ? 4 : 11) * (1 - Math.pow(1 - u, 0.42));
    for (const k of [0, Math.PI]) {
      const e = Math.cos(ang + k) * sep, f = Math.sin(ang + k) * sep * 0.62;
      for (let q = 1; q < 26; q++) {
        const a2 = ang + k - q * 0.055 * (1 + u * 2);
        m.point(c.x + Math.cos(a2) * sep, c.y + Math.sin(a2) * sep * 0.62, 5, BLEU, 0.24 * (1 - q / 26));
      }
      m.point(c.x + e, c.y + f, 95, BLEU, 0.34); m.point(c.x + e, c.y + f, 22, BLANC, 1);
    }
    // Ondes gravitationnelles : l'espace se plisse, de plus en plus serré.
    for (let q = 0; q < 7; q++) {
      const w = ((q / 7 + ang * 0.16) % 1);
      m.point(c.x, c.y, Math.min(900, c.r * (0.5 + w * 3.4)), BLEU, 0.13 * (1 - w) * doux(0.1, 0.8, u), 1);
    }
    return;
  }
  const s = t - T.approche, total = T.montee + T.dispersion;
  const f = eclat(s, T.montee, total, calme);
  const u = borne(s / total);
  const teinte = melange(BLEU, ROUGE, doux(0.12, 0.6, u));
  Object.assign(m.nuage, { visible: true, x: c.x, y: c.y, r: c.r * lerp(0.12, 1.25, 1 - Math.pow(1 - u, 2.6)), force: f * 2.1, forme: 0.35, graine: 8, age: s * 0.2, a: teinte, b: melange(teinte, ROUGE, 0.5), d: melange(BLANC, OR, u) });
  m.point(c.x, c.y, c.r * 1.5, teinte, f * 0.9); m.point(c.x, c.y, 26, BLANC, 0.9 * (1 - u * 0.6));
  // Deux jets, le long de l'axe de rotation.
  for (let i = 0; i < 170; i++) {
    const g = i * 0.618, sens = i % 2 ? 1 : -1, d = ((g * 7.3 + s * 0.4) % 1);
    m.point(c.x + sens * d * c.r * 0.5 + flotte(g, m.t) * d * 26, c.y - sens * d * c.r * 1.75, 5 - d * 2, BLEU, 0.5 * (1 - d) * doux(0, 1, s) * (1 - doux(0.5, 1, u)));
  }
  if (ecl.t < 0) ecl.lancer(900, [OR, OR, [1, 0.6, 0.3], BLANC], 21);
  ecl.dessiner(m, c.x, c.y, c.r * 1.5, dt, 0.75 * doux(0, 0.6, s) * (1 - 0.7 * doux(0.6, 1, u)));
}

export function dessinerNaine(m: Moteur, t: number, dt: number, c: Place, ecl: Eclats, calme: boolean): void {
  const T = RYTHME.naine;
  const wx = c.x - c.r * 0.5, wy = c.y + c.r * 0.08, gx = c.x + c.r * 0.52;
  const s = t - T.approche;
  const e = m.etoile;
  Object.assign(e, { visible: true, x: gx + (s > 0 ? s * 2.5 : 0), y: c.y, r: c.r * 0.4, couleur: [1, 0.5, 0.24], lum: 0.45, turb: 0.8, contraste: 1, coupe: 0, force: s < 0 ? 1 : 1 - 0.65 * doux(0, 3, s), graine: 5 });
  if (s < 0) {
    const u = t / T.approche;
    // Filet de matière, puis disque autour de la naine.
    for (let i = 0; i < 420; i++) {
      const g = i * 0.618 % 1, q = (g + t * 0.16) % 1;
      if (q < 0.42) {
        const k = q / 0.42, x = lerp(gx - c.r * 0.36, wx + c.r * 0.24, k), y = lerp(c.y, wy + c.r * 0.07, k) - Math.sin(k * Math.PI) * c.r * 0.1;
        m.point(x, y + flotte(i, t) * 7 * (1 - k * 0.5), 6, [1, 0.58, 0.3], 0.42);
      } else {
        const k = (q - 0.42) / 0.58, a = k * 15 + i, r = c.r * lerp(0.27, 0.06, k);
        m.point(wx + Math.cos(a) * r, wy + Math.sin(a) * r * 0.32, 4.5, melange([1, 0.55, 0.3], [0.8, 0.9, 1], k), 0.5);
      }
    }
    m.point(wx, wy, 60 + 90 * u * u, [0.8, 0.9, 1], 0.35 + 0.4 * u); m.point(wx, wy, 20 + 5 * u, BLANC, 1);
    return;
  }
  const total = T.montee + T.dispersion, u = borne(s / total), f = eclat(s, T.montee, total, calme);
  Object.assign(m.nuage, { visible: true, x: wx, y: wy, r: c.r * lerp(0.1, 1.35, 1 - Math.pow(1 - u, 2.4)), force: f * 2.2, forme: 0.15, graine: 14, age: s * 0.15, a: [0.72, 0.82, 1], b: [0.55, 0.62, 0.86], d: melange(BLANC, [1, 0.72, 0.5], u) });
  m.point(wx, wy, c.r * 1.7, [0.85, 0.92, 1], f * 0.85 * (1 - 0.5 * u));
  if (ecl.t < 0) ecl.lancer(900, [[0.87, 0.91, 0.96], [0.7, 0.8, 1], [1, 0.8, 0.62]], 33);
  ecl.dessiner(m, wx, wy, c.r * 1.6, dt, 0.7 * doux(0, 0.6, s) * (1 - 0.7 * doux(0.6, 1, u)));
}

/** Trois chocs : oxygène vers bore, carbone vers béryllium, azote vers lithium. */
export const CHOCS = [
  { cible: 'Oxygène', n: 16, z: 8, eclat: 'Bore', ne: 11, ze: 5 },
  { cible: 'Carbone', n: 12, z: 6, eclat: 'Béryllium', ne: 9, ze: 4 },
  { cible: 'Azote', n: 14, z: 7, eclat: 'Lithium', ne: 7, ze: 3 },
];
const PROTON: RVB = [1, 0.55, 0.38], NEUTRON: RVB = [0.55, 0.62, 0.8];
const dispos = CHOCS.map((ch, k) => {
  const al = creerAlea(50 + k);
  return Array.from({ length: ch.n }, (_, i) => {
    const r = Math.sqrt((i + 0.4) / ch.n), a = i * 2.39996;
    return { x: Math.cos(a) * r, y: Math.sin(a) * r, va: al() * 6.283, v: 0.6 + al(), reste: i < ch.ne };
  });
});

export const dureeRayons = () => CHOCS.length * (RYTHME.rayons.approche + RYTHME.rayons.eclat);
export function dessinerRayons(m: Moteur, t: number, c: Place): { choc: number; casse: boolean } {
  const cycle = RYTHME.rayons.approche + RYTHME.rayons.eclat;
  const k = Math.min(CHOCS.length - 1, Math.floor(t / cycle)), s = t - k * cycle;
  const ch = CHOCS[k], s2 = s - RYTHME.rayons.approche;
  const taille = Math.min(56, c.r * 0.26), R = taille * 0.44 * Math.sqrt(ch.n);
  const vie = doux(0, 0.7, s) * (1 - doux(cycle - 0.7, cycle, s));
  // Pluie de rayons au loin.
  for (let i = 0; i < 26; i++) {
    const g = i * 0.618 % 1, q = (g * 5 + m.t * (0.1 + g * 0.12)) % 1;
    for (let j = 0; j < 8; j++) m.point(m.largeur * (q * 1.3 - 0.15) - j * 7, m.hauteur * ((i * 0.37) % 1) + (q - 0.5) * 160 - j * 2.2, 3, [0.81, 0.55, 1], 0.16 * (1 - j / 8));
  }
  const dir = { x: Math.cos(0.28), y: Math.sin(0.28) };
  if (s2 < 0.5) {
    const d = Math.min(s2, 0) * c.r * 1.5;
    for (let j = 0; j < 46; j++) m.point(c.x - dir.x * (R - d + j * 5), c.y - dir.y * (R - d + j * 5), j ? 7 : 22, [0.86, 0.66, 1], vie * (j ? 0.5 * (1 - j / 46) : 1) * (s2 > 0 ? 1 - s2 * 2 : 1));
  }
  dispos[k].forEach((b, i) => {
    const col = (i * 7) % ch.n < ch.z ? PROTON : NEUTRON;
    const e = Math.max(0, s2), part = 1 - Math.exp(-e * 0.9);
    let x = b.x * R, y = b.y * R;
    if (b.reste) { x = b.x * R * (1 - 0.12 * part) + dir.x * part * 34; y = b.y * R * (1 - 0.12 * part) + dir.y * part * 34; }
    else { x += (dir.x * 1.2 + Math.cos(b.va)) * part * c.r * b.v; y += (dir.y * 1.2 + Math.sin(b.va)) * part * c.r * b.v; }
    m.point(c.x + x + flotte(i, m.t * 1.4) * 2, c.y + y + flotte(i + 9, m.t * 1.4) * 2, taille, col, vie * (b.reste ? 0.95 : 1 - 0.75 * part), 2);
  });
  if (s2 > 0) m.point(c.x, c.y, R * (2 + s2 * 3.2), [0.86, 0.66, 1], 0.4 * vie * Math.exp(-s2 * 1.1), 1);
  return { choc: k, casse: s2 > 0.15 };
}
