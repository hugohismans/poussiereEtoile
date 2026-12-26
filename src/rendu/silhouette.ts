/** Silhouette humaine en points : volume, os et sang. Repère : hauteur 1, x centré, y vers le bas. */
import { CORPS } from '../donnees/corps';
import { parZ } from '../donnees/elements';
import { ORIGINES } from '../donnees/origines';
import { creerAlea, type Alea } from '../modele/alea';
import type { RVB } from './moteur';
import { hex } from './outils';

type Capsule = [number, number, number, number, number, number]; // x1 y1 x2 y2 r1 r2
const COTE: Capsule[] = [
  [0.02, 0.178, 0.09, 0.197, 0.026, 0.03], [0.108, 0.212, 0.138, 0.345, 0.03, 0.022],
  [0.138, 0.345, 0.168, 0.468, 0.023, 0.0145], [0.171, 0.482, 0.18, 0.512, 0.0165, 0.014], [0.182, 0.512, 0.186, 0.54, 0.011, 0.006],
  [0.158, 0.488, 0.156, 0.514, 0.007, 0.005],
  [0.046, 0.5, 0.054, 0.7, 0.05, 0.031], [0.054, 0.715, 0.057, 0.8, 0.029, 0.034], [0.057, 0.8, 0.058, 0.93, 0.033, 0.016],
  [0.058, 0.948, 0.078, 0.978, 0.017, 0.012],
];
const AXE: Capsule[] = [
  [0, 0.052, 0, 0.062, 0.045, 0.045], [0, 0.085, 0, 0.1, 0.038, 0.028], [0, 0.12, 0, 0.17, 0.024, 0.03],
  [0, 0.225, 0, 0.3, 0.09, 0.08], [0, 0.3, 0, 0.4, 0.08, 0.066], [-0.03, 0.455, 0.03, 0.455, 0.058, 0.058],
];
const CAPS: Capsule[] = [...AXE, ...COTE, ...COTE.map(([a, b, c, d, e, f]) => [-a, b, -c, d, e, f] as Capsule)];

function distance(x: number, y: number): number {
  let d = 1;
  for (const [x1, y1, x2, y2, r1, r2] of CAPS) {
    const dx = x2 - x1, dy = y2 - y1;
    const t = Math.min(1, Math.max(0, ((x - x1) * dx + (y - y1) * dy) / (dx * dx + dy * dy)));
    const e = Math.hypot(x - x1 - dx * t, y - y1 - dy * t) - (r1 + (r2 - r1) * t);
    const k = 0.014, h = Math.max(k - Math.abs(d - e), 0) / k;
    d = Math.min(d, e) - h * h * k * 0.25;
  }
  return d;
}

type Trait = [number, number][];
const miroir = (t: Trait[]): Trait[] => [...t, ...t.map((l) => l.map(([x, y]) => [-x, y] as [number, number]))];
const arc = (cx: number, cy: number, rx: number, ry: number, a0: number, a1: number): Trait =>
  Array.from({ length: 14 }, (_, i) => { const a = a0 + ((a1 - a0) * i) / 13; return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]; });

const OS: Trait[] = [
  arc(0, 0.055, 0.036, 0.042, 0, 6.283), arc(0, 0.092, 0.024, 0.022, 0.2, 2.94), [[-0.012, 0.099], [0.012, 0.099]],
  [[0, 0.13], [0, 0.3], [0, 0.46]], [[0, 0.13], [0, 0.46]],
  ...miroir([
    [[0, 0.19], [0.095, 0.2]],
    ...Array.from({ length: 7 }, (_, i) => arc(0, 0.205 + i * 0.022, 0.062 + 0.012 * Math.sin((i / 6) * 3), 0.026, -1.4, 1.35)),
    [[0.112, 0.21], [0.138, 0.345]], [[0.135, 0.35], [0.163, 0.468]], [[0.142, 0.35], [0.171, 0.466]], [[0.17, 0.478], [0.184, 0.532]], [[0.166, 0.48], [0.176, 0.528]],
    arc(0.028, 0.45, 0.04, 0.036, -2.6, 1.6),
    [[0.05, 0.49], [0.054, 0.71]], [[0.05, 0.49], [0.054, 0.71]], [[0.052, 0.735], [0.057, 0.935]], [[0.062, 0.735], [0.061, 0.935]], [[0.056, 0.95], [0.082, 0.978]],
  ]),
];
const SANG: Trait[] = [
  arc(0.014, 0.262, 0.018, 0.022, 0, 6.283), arc(0.014, 0.262, 0.01, 0.013, 0, 6.283), arc(0.014, 0.262, 0.015, 0.018, 0, 6.283),
  [[0.01, 0.25], [0, 0.225], [-0.012, 0.25], [-0.008, 0.33], [0, 0.45]],
  ...miroir([
    [[0.004, 0.225], [0.013, 0.17], [0.014, 0.12], [0.02, 0.06], [0.006, 0.03]],
    [[0, 0.225], [0.06, 0.2], [0.108, 0.215], [0.134, 0.345], [0.164, 0.47], [0.182, 0.525]],
    [[0, 0.45], [0.036, 0.49], [0.052, 0.6], [0.05, 0.72], [0.056, 0.85], [0.058, 0.94], [0.074, 0.972]],
  ]),
];

function surTrait(l: Trait, al: Alea, ep: number): [number, number] {
  const n = l.length - 1, i = Math.min(n - 1, Math.floor(al() * n)), t = al();
  return [l[i][0] + (l[i + 1][0] - l[i][0]) * t + (al() - 0.5) * ep, l[i][1] + (l[i + 1][1] - l[i][1]) * t + (al() - 0.5) * ep];
}
const longueur = (l: Trait) => l.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - l[i][0], p[1] - l[i][1]), 0);
function choisir(ls: Trait[], al: Alea): Trait {
  const t = ls.reduce((s, l) => s + longueur(l), 0); let u = al() * t;
  for (const l of ls) { u -= longueur(l); if (u <= 0) return l; }
  return ls[0];
}

export interface Grain {
  x: number; y: number; z: number; s: number; g: number; el: number; couleur: RVB; bord: number;
  /** Tirage entre 0 et 1 pour la vue « en nombre d'atomes ». */ k: number;
}

export function creerSilhouette(n: number, graine = 3): Grain[] {
  const al = creerAlea(graine);
  // Les os et le sang sont dessinés avec plus de points que leur part réelle, sinon on ne les verrait pas.
  const parts: [number, number][] = [[8, 0.565], [6, 0.157], [1, 0.087], [7, 0.026], [20, 0.082], [15, 0.053], [26, 0.03]];
  const grains: Grain[] = [];
  for (const [z, part] of parts) {
    const zone = CORPS.find((c) => c.z === z)!.zone;
    const org = Object.entries(parZ(z).parts) as [keyof typeof ORIGINES, number][];
    for (let i = 0; i < n * part; i++) {
      let x = 0, y = 0, d = 0;
      if (zone === 'partout') {
        for (;;) {
          x = (al() - 0.5) * 0.44; y = al(); d = distance(x, y);
          // Plus dense sur les bords : la silhouette se dessine d'elle-même.
          if (d < 0 && al() < 0.2 + 0.8 * Math.exp(d / 0.0085)) break;
        }
      } else [x, y] = zone === 'os' ? surTrait(choisir(OS, al), al, 0.005) : surTrait(choisir(SANG, al), al, 0.004);
      let u = al() * 100, o = org[0][0];
      for (const [k, p] of org) { u -= p; o = k; if (u <= 0) break; }
      grains.push({ x, y, z: zone === 'partout' ? (al() - 0.5) * 2 * Math.min(0.08, -d + 0.004) : 0, s: zone === 'partout' ? 1.7 + 2.3 * al() ** 3 : 2.3 + al(), g: al() * 10, el: z, couleur: hex(ORIGINES[o].couleur), bord: Math.exp(d / 0.01), k: al() });
    }
  }
  return grains;
}
