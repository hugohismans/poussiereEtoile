/**
 * Modèle stellaire simplifié. Module pur : aucune dépendance au rendu ni à l'horloge.
 * Une masse et un tirage donnent toute une vie : étapes, durées, ce qui est fabriqué,
 * ce qui est offert à l'Univers, et ce qui reste.
 */
import { DUREES_ETAPES, DUREES_HYDROGENE, DUREE_EFFONDREMENT_S, SEUILS } from '../donnees/etoiles';
import { ELEMENTS } from '../donnees/elements';
import type { Alea } from './alea';

export type IdPhase = 'H' | 'rouge' | 'He' | 'agb' | 'nebuleuse' | 'extinction' | 'C' | 'Ne' | 'O' | 'Si' | 'fer';
export type Reste = 'naine-blanche' | 'etoile-neutrons' | 'trou-noir';
export type Fin = 'extinction' | 'nebuleuse' | 'supernova' | 'supernova-trou-noir' | 'effondrement';

/** Couches de la coupe, de l'extérieur vers le cœur. */
export const COUCHES = [1, 2, 6, 10, 8, 14, 26] as const;

export interface Apparence { L: number; T: number }
export interface Phase {
  id: IdPhase;
  /** Durée réelle, en années. */
  duree: number;
  /** Éléments fabriqués pendant l'étape. */
  fabrique: number[];
  de: Apparence;
  a: Apparence;
  /** Rayon affiché de chaque couche de COUCHES au début et à la fin (1 = surface, 0 = absente). */
  coupeDe: number[];
  coupeA: number[];
  /** Couche qui fusionne au cœur, ou null. */
  combustible: number | null;
}

export interface Don { z: number; quantite: 'beaucoup' | 'un peu' }

export interface VieEtoile {
  masse: number;
  phases: Phase[];
  /** Durée de vie totale, en années. */
  duree: number;
  fabriques: number[];
  offerts: Don[];
  fin: Fin;
  reste: Reste;
  masseReste: number;
  /** Masse rendue à l'espace. */
  masseOfferte: number;
  massive: boolean;
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const borne = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const rampe = (a: number, b: number, x: number) => { const t = borne((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const lerpLog = (a: number, b: number, t: number) => Math.exp(lerp(Math.log(a), Math.log(b), t));

function interpLog(xs: number[], ys: number[], x: number): number {
  if (x <= xs[0]) return ys[0];
  if (x >= xs.at(-1)!) return ys.at(-1)!;
  const i = xs.findIndex((v) => v >= x);
  return lerpLog(ys[i - 1], ys[i], Math.log(x / xs[i - 1]) / Math.log(xs[i] / xs[i - 1]));
}

const XS = DUREES_HYDROGENE.points.map((p) => p[0]);
const YS = DUREES_HYDROGENE.points.map((p) => p[1]);

export const dureeHydrogene = (m: number): number => interpLog(XS, YS, m);
const dureeEtape = (e: keyof typeof DUREES_ETAPES.etapes, m: number) => interpLog(DUREES_ETAPES.masses, DUREES_ETAPES.etapes[e], m);

/** Luminosité à la naissance, en luminosités solaires (relation masse-luminosité usuelle). */
export function luminosite(m: number): number {
  if (m < 0.43) return 0.23 * Math.pow(m, 2.3);
  if (m < 2) return Math.pow(m, 4);
  if (m < 55) return 1.4 * Math.pow(m, 3.5);
  return 32000 * m;
}
const rayonNaissance = (m: number) => (m < 1 ? Math.pow(m, 0.8) : Math.pow(m, 0.57));
/** Température de surface (K) pour une luminosité et un rayon solaires. */
export const temperature = (L: number, R: number): number => 5772 * Math.pow(L / (R * R), 0.25);
/** Rayon en rayons solaires, loi de Stefan-Boltzmann. */
export const rayon = ({ L, T }: Apparence): number => Math.sqrt(L) * Math.pow(5772 / T, 2);

/** Chance qu'une étoile massive finisse en trou noir. Très incertain dans la réalité. */
export const chanceTrouNoir = (m: number): number => 0.72 * rampe(16, 38, m);

export function masseNaineBlanche(m: number): number {
  if (m < SEUILS.helium) return m * 0.95;
  if (m < 2.85) return Math.min(0.08 * m + 0.489, m * 0.9);
  if (m < 3.6) return 0.187 * m + 0.184;
  return 0.107 * m + 0.471;
}

/** Durée de vie totale sans tirage : utile pour l'acte 3. */
export function dureeDeVie(m: number): number {
  const h = dureeHydrogene(m);
  if (m < SEUILS.helium) return h * 1.02;
  if (m < SEUILS.supernova) return h * (1.1 + 0.15 * rampe(1.2, 3, m));
  return h * 1.1;
}

/** Éléments lourds fabriqués étape par étape dans une étoile massive. */
const FAB_MASSIVE: Record<'H' | 'He' | 'C' | 'Ne' | 'O' | 'Si', number[]> = {
  H: [2, 7],
  He: [6, 8, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40],
  C: [10, 11, 12],
  Ne: [9, 13],
  O: [14, 15, 16, 17, 18, 19, 20],
  Si: [21, 22, 23, 24, 25, 26, 27, 28, 29, 30],
};

export const DONS_MASSIVES = ELEMENTS.filter((e) => e.parts.ma).map((e) => e.z);
/** Capturés neutron après neutron, pendant des milliers d'années. Le lithium y est rangé par simplification. */
export const DONS_LENTS = ELEMENTS.filter((e) => e.parts.mo && (e.z > 30 || e.z === 3)).map((e) => e.z);

/** Une étoile fabrique-t-elle ses éléments lourds par capture lente ? */
const captureLente = (m: number) => m >= SEUILS.lentMin && m <= SEUILS.lentMax;

//                       H  He   C    Ne   O    Si   Fe
const VIERGE = [1, 0, 0, 0, 0, 0, 0];

function vieRouge(m: number): VieEtoile {
  const L = luminosite(m), T = temperature(L, rayonNaissance(m));
  const h = dureeHydrogene(m);
  const mr = masseNaineBlanche(m);
  const plein = [1, 0.62, 0, 0, 0, 0, 0];
  const fin = { L: L * 3, T: T * 1.3 };
  const phases: Phase[] = [
    { id: 'H', duree: h, fabrique: [2], de: { L, T }, a: fin, coupeDe: VIERGE, coupeA: plein, combustible: 1 },
    { id: 'extinction', duree: h * 0.02, fabrique: [], de: fin, a: { L: L * 0.02, T: T * 1.5 }, coupeDe: plein, coupeA: [1, 0.96, 0, 0, 0, 0, 0], combustible: null },
  ];
  return { masse: m, phases, duree: h * 1.02, fabriques: [2], offerts: [], fin: 'extinction', reste: 'naine-blanche', masseReste: mr, masseOfferte: m - mr, massive: false };
}

function vieModeste(m: number): VieEtoile {
  const L = luminosite(m), T = temperature(L, rayonNaissance(m));
  const h = dureeHydrogene(m);
  const total = dureeDeVie(m);
  const g = rampe(1.2, 3, m);
  const lent = captureLente(m);
  const finH = { L: L * 2, T: T * lerp(0.98, 0.8, g) };
  const sommet = { L: Math.max(2300, L * 5), T: lerp(3100, 4200, g) };
  const calme = { L: Math.max(50, L * 1.5), T: 4800 };
  const agb = { L: Math.max(5000 * Math.pow(m, 0.8), L * 4), T: 2900 };
  const nue = { L: agb.L * 0.7, T: 100000 };
  const naine = { L: 0.05, T: 14000 };
  const dureeAgb = Math.min(lerp(1.2e7, 2e6, rampe(1, 6, m)), 0.1 * (total - h));
  const dureeNeb = 2e4;
  const dureeHe = lerp(0.35, 0.8, g) * (total - h);
  const dureeRouge = total - h - dureeHe - dureeAgb - dureeNeb;
  const c1 = [1, 0.36, 0, 0, 0, 0, 0], c2 = [1, 0.5, 0, 0, 0, 0, 0];
  const c3 = [1, 0.56, 0.36, 0, 0, 0, 0], c4 = [1, 0.62, 0.5, 0, 0.26, 0, 0], c5 = [1, 0.95, 0.9, 0, 0.6, 0, 0];
  const lourds = lent ? DONS_LENTS : [];
  const azote = m >= SEUILS.lentMin;
  const phases: Phase[] = [
    { id: 'H', duree: h, fabrique: [2], de: { L, T }, a: finH, coupeDe: VIERGE, coupeA: c1, combustible: 1 },
    { id: 'rouge', duree: dureeRouge, fabrique: [], de: finH, a: sommet, coupeDe: c1, coupeA: c2, combustible: null },
    { id: 'He', duree: dureeHe, fabrique: [6, 8], de: calme, a: { L: calme.L * 1.5, T: 4700 }, coupeDe: c2, coupeA: c3, combustible: 2 },
    { id: 'agb', duree: dureeAgb, fabrique: [...(azote ? [7] : []), ...lourds], de: { L: calme.L * 1.5, T: 4700 }, a: agb, coupeDe: c3, coupeA: c4, combustible: null },
    { id: 'nebuleuse', duree: dureeNeb, fabrique: [], de: agb, a: nue, coupeDe: c4, coupeA: c5, combustible: null },
    { id: 'extinction', duree: 1e9, fabrique: [], de: nue, a: naine, coupeDe: c5, coupeA: c5, combustible: null },
  ];
  const offerts: Don[] = [{ z: 2, quantite: 'beaucoup' }];
  if (m >= 0.8) offerts.push({ z: 6, quantite: m >= SEUILS.lentMin && m < 4.5 ? 'beaucoup' : 'un peu' });
  if (azote) offerts.push({ z: 7, quantite: m > 4 ? 'beaucoup' : 'un peu' });
  for (const z of lourds) offerts.push({ z, quantite: 'un peu' });
  const mr = masseNaineBlanche(m);
  return {
    masse: m, phases, duree: total, offerts, fin: 'nebuleuse', reste: 'naine-blanche', masseReste: mr, masseOfferte: m - mr, massive: false,
    fabriques: [2, 6, ...(azote ? [7] : []), 8, ...lourds].sort((a, b) => a - b),
  };
}

function vieMassive(m: number, alea: Alea): VieEtoile {
  const L = luminosite(m), T = temperature(L, rayonNaissance(m));
  const h = dureeHydrogene(m);
  // Au-delà d'environ 30 masses solaires, le vent arrache l'enveloppe : l'étoile reste chaude et bleue.
  const nu = rampe(28, 45, m);
  const finH = { L: L * 1.8, T: T * 0.75 };
  const sg = { L: L * 2.6, T: lerpLog(3600, 45000, nu) };
  const finale = { L: L * 3, T: lerpLog(3450, 60000, nu) };
  const coupes: Record<string, number[]> = {
    H: [1, 0.4, 0, 0, 0, 0, 0],
    He: [1, 0.6, 0.32, 0, 0, 0, 0],
    C: [1, 0.72, 0.5, 0.26, 0, 0, 0],
    Ne: [1, 0.79, 0.61, 0.43, 0.24, 0, 0],
    O: [1, 0.84, 0.69, 0.55, 0.41, 0.22, 0],
    Si: [1, 0.87, 0.75, 0.63, 0.51, 0.38, 0.2],
  };
  const ordre = ['H', 'He', 'C', 'Ne', 'O', 'Si'] as const;
  const z: Record<string, number> = { H: 1, He: 2, C: 6, Ne: 10, O: 8, Si: 14 };
  const phases: Phase[] = ordre.map((id, i) => ({
    id,
    duree: id === 'H' ? h : id === 'He' ? h * 0.1 : dureeEtape(id, m),
    fabrique: FAB_MASSIVE[id],
    de: i === 0 ? { L, T } : i === 1 ? finH : sg,
    a: i === 0 ? finH : i === 1 ? sg : finale,
    coupeDe: i === 0 ? VIERGE : coupes[ordre[i - 1]],
    coupeA: coupes[id],
    combustible: z[id],
  }));
  for (let i = 3; i < phases.length; i++) phases[i].de = finale;
  phases.push({ id: 'fer', duree: DUREE_EFFONDREMENT_S / 3.156e7, fabrique: [], de: finale, a: finale, coupeDe: coupes.Si, coupeA: coupes.Si, combustible: null });

  const trouNoir = alea() < chanceTrouNoir(m);
  const explose = !trouNoir || alea() < 0.4;
  const fin: Fin = trouNoir ? (explose ? 'supernova-trou-noir' : 'effondrement') : 'supernova';
  const abondants = new Set([2, 6, 8, 10, 12, 14, 16]);
  const offerts: Don[] = [];
  if (!explose) {
    // Pas d'explosion : seuls les vents d'avant ont rendu un peu de matière.
    offerts.push({ z: 2, quantite: 'un peu' }, { z: 6, quantite: 'un peu' }, { z: 7, quantite: 'un peu' });
  } else {
    for (const e of DONS_MASSIVES) {
      // Trou noir : les couches les plus profondes, dont le fer, retombent dedans.
      if (trouNoir && e >= 21 && e <= 30) continue;
      offerts.push({ z: e, quantite: abondants.has(e) ? 'beaucoup' : 'un peu' });
    }
  }
  const masseReste = !trouNoir ? lerp(1.35, 1.7, rampe(8, 25, m)) : explose ? m * 0.2 : m * 0.4;
  return {
    masse: m, phases, duree: phases.reduce((s, p) => s + p.duree, 0),
    fabriques: [...new Set(phases.flatMap((p) => p.fabrique))].sort((a, b) => a - b),
    offerts, fin, reste: trouNoir ? 'trou-noir' : 'etoile-neutrons', masseReste, masseOfferte: m - masseReste, massive: true,
  };
}

/** Vie complète d'une étoile. `alea` ne sert qu'à décider entre explosion et trou noir. */
export function vivre(masse: number, alea: Alea): VieEtoile {
  if (masse < SEUILS.helium) return vieRouge(masse);
  if (masse < SEUILS.supernova) return vieModeste(masse);
  return vieMassive(masse, alea);
}

export interface Instant { L: number; T: number; R: number; age: number; resteAVivre: number; coupe: number[] }

/** État de l'étoile dans l'étape `i`, à l'avancement `u` entre 0 et 1. */
export function instant(vie: VieEtoile, i: number, u: number): Instant {
  const p = vie.phases[i];
  let avant = 0;
  for (let k = 0; k < i; k++) avant += vie.phases[k].duree;
  let apres = 0;
  for (let k = i + 1; k < vie.phases.length; k++) apres += vie.phases[k].duree;
  // L'étoile change surtout vers la fin de chaque étape.
  const v = p.id === 'H' ? Math.pow(u, 1.6) : p.id === 'nebuleuse' ? 1 - Math.pow(1 - u, 3) : u;
  const L = lerpLog(p.de.L, p.a.L, v), T = lerpLog(p.de.T, p.a.T, v);
  return {
    L, T, R: rayon({ L, T }), age: avant + p.duree * u, resteAVivre: apres + p.duree * (1 - u),
    coupe: p.coupeDe.map((r, k) => lerp(r, p.coupeA[k], u)),
  };
}

export type Type = 'rouge' | 'soleil' | 'moyenne' | 'geante' | 'monstre';
/** Famille la plus proche d'une masse quelconque, pour la nommer. */
export function typeDe(m: number): Type {
  if (m < SEUILS.helium) return 'rouge';
  if (m < SEUILS.lentMin) return 'soleil';
  if (m < SEUILS.supernova) return 'moyenne';
  if (m < 25) return 'geante';
  return 'monstre';
}
