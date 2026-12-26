/**
 * RYTHME ET APPARENCE : tout ce qui se règle « au ressenti » est ici.
 * Les durées sont en secondes d'écran, les tailles en fraction de la scène.
 * Aucune valeur scientifique dans ce fichier : elles sont dans src/donnees.
 */
import type { IdPhase } from './modele/etoile';

export const RYTHME = {
  /** Acte 1 : hauteur de défilement de chaque étape, en hauteurs d'écran. */
  etapeDefilement: 1.5,
  /** Inertie de l'animation derrière le défilement (plus petit = plus lent). */
  suiviDefilement: 5,

  /** Acte 2 : durée à l'écran de chaque étape de la vie d'une étoile. */
  phases: {
    H: 7, rouge: 4.5, He: 5, agb: 5.5, nebuleuse: 6, extinction: 4.5,
    C: 4.5, Ne: 3.4, O: 3.4, Si: 4, fer: 1,
  } satisfies Record<IdPhase, number>,
  /** La naine rouge n'a qu'une longue étape : on la laisse respirer. */
  phaseLongueRouge: 10,
  /** Vitesse quand on touche « Accélérer ». */
  accelere: 4,

  /** Le mur du fer. */
  mur: {
    /** Pause avant l'effondrement si on ne touche rien (à partir de la 2e supernova). */
    attente: 5,
    /** Le cœur tombe. */
    chute: 1.1,
    /** Silence visuel : écran presque noir, rien ne bouge. */
    silence: 2.6,
    /** Montée de la lumière. Jamais sous 1 s, pour ne pas faire de flash. */
    montee: 2.2,
    /** Dispersion, pendant laquelle les atomes rejoignent le tableau. */
    dispersion: 8,
  },
  /** Vol d'un atome vers sa case, et décalage entre deux cases. */
  vol: 1.7, decalageVol: 0.07, atomesParCase: 9,

  /** Événements : approche, contact, dispersion. */
  collision: { approche: 7, montee: 1.8, dispersion: 6 },
  naine: { approche: 6.5, montee: 2, dispersion: 6 },
  rayons: { approche: 3.2, eclat: 5 },

  /** Acte 3 : durée totale à vitesse 1, vitesses proposées, étoiles affichées. */
  univers: { duree: 90, vitesses: [1, 2, 4], etoiles: 7000, etoilesMobile: 4500, graine: 4 },

  /** Final. */
  corps: { points: 9000, pointsMobile: 5200, rassemblement: 6 },

  /** Avec « animations réduites » : vitesse des mouvements d'ambiance et éclat maximal. */
  calme: { vitesse: 0.25, eclat: 0.5 },
};

export const APPARENCE = {
  /** Rayon affiché selon le rayon réel (log10 en rayons solaires vers fraction de la scène). */
  tailles: [[-2, 0.05], [-1.2, 0.18], [-0.6, 0.48], [0, 0.6], [1, 0.68], [2, 0.84], [3, 0.99], [3.6, 1.05]] as [number, number][],
  /** Demi-ouverture de la coupe, en radians. */
  ouvertureCoupe: 1.02,
  /** Éclat maximal d'une explosion (1 = blanc plein écran, à éviter). */
  eclatMax: 0.62,
  /** Finesse maximale du rendu. Baisse toute seule si l'appareil peine. */
  densiteMax: 1.75, densiteMin: 0.6,
  /** Teintes des couches de la coupe (H, He, C, Ne, O, Si, Fe), en RVB. */
  couches: [
    [0.46, 0.15, 0.09], [0.86, 0.50, 0.14], [0.33, 0.39, 0.46], [0.66, 0.22, 0.42],
    [0.12, 0.50, 0.54], [0.42, 0.34, 0.72], [0.86, 0.85, 0.84],
  ] as [number, number, number][],
};
