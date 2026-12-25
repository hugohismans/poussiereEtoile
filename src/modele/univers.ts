/**
 * Simulation de 13,8 milliards d'années. Tout est calculé d'avance à partir d'une graine :
 * le rendu ne fait que lire l'état à l'instant t.
 */
import { AGE_UNIVERS, FORMATION, FUSIONS, NAISSANCE_SOLEIL, TYPE_IA } from '../donnees/univers';
import { SEUILS } from '../donnees/etoiles';
import { creerAlea, poisson, type Alea } from './alea';
import { tirerMasse } from './imf';
import { chanceTrouNoir, dureeDeVie, masseNaineBlanche } from './etoile';
import type { Origine } from '../donnees/origines';

export type Sort = 'vivante' | 'nebuleuse' | 'supernova' | 'trou-noir';
export interface EtoileU {
  id: number; masse: number; naissance: number;
  /** Date de mort, même si elle est au-delà d'aujourd'hui. */
  mort: number;
  sort: Sort;
  /** Tirages réservés au rendu, pour rester reproductible. */
  a: number; b: number;
  soleil?: boolean;
}
export type TypeEvenement = 'supernova' | 'trou-noir' | 'nebuleuse' | 'naine-blanche' | 'fusion';
export interface Evenement { t: number; type: TypeEvenement; etoile?: number; a: number; b: number }

export interface Univers {
  etoiles: EtoileU[];
  evenements: Evenement[];
  /** Avancement de chaque origine à l'instant t : 0 au départ, 1 aujourd'hui. */
  avancement(t: number): Record<Origine, number>;
  comptes: { total: number; rouges: number; solaires: number; massives: number; rougesMortes: number };
}

/** Une collision montrée pour 4 supernovae, alors qu'il en faudrait environ 1 000 : voir README. */
export const LOUPE_FUSIONS = 0.25 / FUSIONS.parSupernova;

const TAU = FORMATION.pic - FORMATION.debut;
/** Rythme de formation d'étoiles, relatif (1 au maximum). */
export function rythmeFormation(t: number): number {
  const x = (t - FORMATION.debut) / TAU;
  return x <= 0 ? 0 : x * Math.exp(1 - x);
}

function tirerNaissance(alea: Alea): number {
  for (;;) {
    const t = FORMATION.debut + alea() * (AGE_UNIVERS - FORMATION.debut);
    if (alea() < rythmeFormation(t)) return t;
  }
}

/** Délai tiré dans une loi en t^-p entre lo et hi. */
export function tirerDelai(alea: Alea, p: number, lo: number, hi: number): number {
  const u = alea();
  if (Math.abs(p - 1) < 1e-6) return lo * Math.pow(hi / lo, u);
  const q = 1 - p;
  return Math.pow(Math.pow(lo, q) + u * (Math.pow(hi, q) - Math.pow(lo, q)), 1 / q);
}

export function simulerUnivers(graine: number, nombre: number): Univers {
  const alea = creerAlea(graine);
  const etoiles: EtoileU[] = [];
  for (let i = 0; i < nombre; i++) {
    const masse = tirerMasse(alea), naissance = tirerNaissance(alea);
    const mort = naissance + dureeDeVie(masse);
    const trouNoir = alea() < chanceTrouNoir(masse);
    const sort: Sort = mort > AGE_UNIVERS ? 'vivante' : masse < SEUILS.supernova ? 'nebuleuse' : trouNoir ? 'trou-noir' : 'supernova';
    etoiles.push({ id: 0, masse, naissance, mort, sort, a: alea(), b: alea() });
  }
  // Le Soleil n'est pas tiré au sort : on le place à sa date, pour servir de repère.
  etoiles.push({ id: 0, masse: 1, naissance: NAISSANCE_SOLEIL, mort: NAISSANCE_SOLEIL + dureeDeVie(1), sort: 'vivante', a: 0.62, b: 0.5, soleil: true });
  etoiles.sort((x, y) => x.naissance - y.naissance).forEach((e, i) => (e.id = i));

  const evenements: Evenement[] = [];
  let masseFormee = 0;
  for (const e of etoiles) {
    masseFormee += e.masse;
    if (e.sort !== 'vivante') evenements.push({ t: e.mort, type: e.sort, etoile: e.id, a: e.a, b: e.b });
  }
  const supernovae = evenements.filter((e) => e.type === 'supernova');

  // Explosions de naines blanches : nombre attendu par masse formée, puis délai après la naissance.
  const nIa = poisson(alea, masseFormee * TYPE_IA.parMasse);
  for (let i = 0; i < nIa; i++) {
    const t = tirerNaissance(alea) + tirerDelai(alea, TYPE_IA.penteDelai, TYPE_IA.delaiMin, AGE_UNIVERS);
    if (t < AGE_UNIVERS) evenements.push({ t, type: 'naine-blanche', a: alea(), b: alea() });
  }
  // Collisions d'étoiles à neutrons : issues de supernovae tirées au sort, après un délai en 1/t.
  const essais = poisson(alea, supernovae.length * FUSIONS.parSupernova * LOUPE_FUSIONS);
  for (let i = 0; i < essais; i++) {
    const sn = supernovae[Math.floor(alea() * supernovae.length)];
    const t = sn.t + tirerDelai(alea, 1, FUSIONS.delaiMin, AGE_UNIVERS);
    if (t < AGE_UNIVERS) evenements.push({ t, type: 'fusion', a: alea(), b: alea() });
  }
  evenements.sort((x, y) => x.t - y.t);

  // Avancements cumulés, normalisés à 1 aujourd'hui (rendements calés sur l'état actuel).
  const serie = (poids: (e: Evenement) => number) => {
    const ts: number[] = [], cs: number[] = [];
    let s = 0;
    for (const e of evenements) { const p = poids(e); if (p > 0) { s += p; ts.push(e.t); cs.push(s); } }
    return (t: number) => {
      let lo = 0, hi = ts.length;
      while (lo < hi) { const m = (lo + hi) >> 1; if (ts[m] <= t) lo = m + 1; else hi = m; }
      return lo === 0 ? 0 : cs[lo - 1] / s;
    };
  };
  const mo = serie((e) => { if (e.type !== 'nebuleuse') return 0; const m = etoiles[e.etoile!].masse; return m - masseNaineBlanche(m); });
  const ma = serie((e) => (e.type === 'supernova' ? 1 : 0));
  const nb = serie((e) => (e.type === 'naine-blanche' ? 1 : 0));
  const ns = serie((e) => (e.type === 'fusion' ? 1 : 0));

  const nbEntre = (a: number, b: number) => etoiles.filter((e) => e.masse >= a && e.masse < b).length;
  return {
    etoiles, evenements,
    // Rayons cosmiques : accélérés par les supernovae, ils brisent les atomes déjà offerts, d'où le carré.
    avancement: (t) => ({ bb: 1, mo: mo(t), ma: ma(t), nb: nb(t), ns: ns(t), rc: ma(t) ** 2, hu: 0 }),
    comptes: {
      total: etoiles.length, rouges: nbEntre(0, SEUILS.helium), solaires: nbEntre(0.8, 1.1), massives: nbEntre(SEUILS.supernova, 1e9),
      rougesMortes: evenements.filter((e) => e.etoile !== undefined && etoiles[e.etoile].masse < SEUILS.helium).length,
    },
  };
}
