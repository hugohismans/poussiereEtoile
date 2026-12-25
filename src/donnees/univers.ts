/** Données de l'histoire de l'Univers et de l'acte 3. */
import type { CleSource } from './sources';

export const AGE_UNIVERS = 13.8e9;

export const BIG_BANG = {
  source: ['bbn', 'premieresEtoiles'] as CleSource[],
  /** Parts en masse, arrondies. */
  hydrogene: 0.75,
  helium: 0.25,
  recombinaison: 380_000,
  premieresEtoiles: 1e8,
};

/** Fonction de masse initiale : dN/dm = m^-pente. Source « kroupa ». */
export const IMF = { source: 'kroupa' as CleSource, min: 0.08, coupure: 0.5, max: 100, penteBasse: 1.3, penteHaute: 2.3 };

/** Histoire de la formation des étoiles, forme simplifiée : montée puis lente décroissance. */
export const FORMATION = { source: 'madau' as CleSource, debut: 1.5e8, pic: 3.5e9 };

/** Explosions de naines blanches : nombre par masse solaire formée et délai. */
export const TYPE_IA = { source: 'maoz' as CleSource, parMasse: 1.3e-3, penteDelai: 1.1, delaiMin: 4e7 };

/**
 * Fusions d'étoiles à neutrons : environ 1 pour 1 000 supernovae d'étoiles massives.
 * Rapport entre le taux « gwtc » (environ 100 par Gpc³ et par an, incertain d'un facteur 10)
 * et celui des supernovae (environ 100 000 par Gpc³ et par an). Délai en 1/t dès 30 millions d'années.
 */
export const FUSIONS = { source: 'gwtc' as CleSource, parSupernova: 1e-3, delaiMin: 3e7 };

/** Naissance du Soleil : il y a environ 4,6 milliards d'années. */
export const NAISSANCE_SOLEIL = AGE_UNIVERS - 4.6e9;

/** Ordre de grandeur du nombre d'étoiles nées dans une galaxie comme la nôtre. */
export const ETOILES_GALAXIE = 2e11;
