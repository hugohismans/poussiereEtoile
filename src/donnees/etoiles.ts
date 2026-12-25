/** Données sur les étoiles. Sources : voir le champ `source` de chaque bloc. */
import type { CleSource } from './sources';

/** Seuils approximatifs entre les destins, en masses solaires. */
export const SEUILS = {
  /** En dessous, une boule de gaz n'allume pas l'hydrogène. */
  minimum: 0.08,
  /** En dessous, l'étoile ne fusionne jamais l'hélium. */
  helium: 0.5,
  /** Entre ces deux masses, les capteurs lents de neutrons (strontium, baryum, plomb) marchent bien. */
  lentMin: 1.3,
  lentMax: 6,
  /** Au-dessus, le cœur va jusqu'au fer et s'effondre. */
  supernova: 8,
  /** Au-dessus, un trou noir devient de plus en plus probable. */
  trouNoir: 20,
};

/**
 * Durée de fusion de l'hydrogène en années, par masse solaire. Interpolée en log-log.
 * 0,08 et 0,25 : « adams ». 1 : valeur usuelle pour le Soleil. 3 à 60 : « geneve ».
 */
export const DUREES_HYDROGENE: { source: CleSource[]; points: [number, number][] } = {
  source: ['adams', 'geneve'],
  points: [
    [0.08, 1.2e13], [0.1, 8e12], [0.25, 1e12], [0.5, 1.2e11], [0.8, 2.3e10], [1, 1e10],
    [1.5, 2.7e9], [2, 1.1e9], [3, 3e8], [5, 8.7e7], [9, 2.9e7], [15, 1.35e7], [25, 7.6e6], [40, 5.1e6], [60, 3.9e6],
  ],
};

/** Durées des étapes tardives, en années. Source « whw », recoupée avec « coursEtapes ». */
const jour = 1 / 365.25;
export const DUREES_ETAPES: { source: CleSource[]; masses: number[]; etapes: Record<'C' | 'Ne' | 'O' | 'Si', number[]> } = {
  source: ['whw', 'coursEtapes'],
  masses: [15, 20, 25, 75],
  etapes: {
    C: [2030, 976, 522, 200],
    Ne: [0.73, 0.6, 0.89, 0.57],
    O: [2.58, 1.25, 0.4, 0.4],
    Si: [18.3 * jour, 11.5 * jour, 0.73 * jour, 0.7 * jour],
  },
};

/** Durée de l'effondrement du cœur, en secondes : « moins d'une seconde ». Source « effondrement ». */
export const DUREE_EFFONDREMENT_S = 0.25;

export type IdPreset = 'rouge' | 'soleil' | 'moyenne' | 'geante' | 'monstre';

export interface Preset {
  id: IdPreset;
  nom: string;
  masse: number;
  /** Intervalle de masses compté pour « la part de ce type d'étoile ». */
  famille: { nom: string; min: number; max: number };
}

export const PRESETS: Preset[] = [
  { id: 'rouge', nom: 'Naine rouge', masse: 0.2, famille: { nom: 'naines rouges', min: 0.08, max: 0.5 } },
  { id: 'soleil', nom: 'Soleil', masse: 1, famille: { nom: 'étoiles proches du Soleil', min: 0.8, max: 1.1 } },
  { id: 'moyenne', nom: 'Étoile moyenne', masse: 3, famille: { nom: 'étoiles de 2 à 8 masses solaires', min: 2, max: 8 } },
  { id: 'geante', nom: 'Géante', masse: 20, famille: { nom: 'étoiles assez massives pour exploser', min: 8, max: 25 } },
  { id: 'monstre', nom: 'Monstre', masse: 40, famille: { nom: 'étoiles de plus de 25 masses solaires', min: 25, max: 100 } },
];

/** Énergie de liaison par nucléon, en MeV. Source « liaison ». */
export const LIAISON: { a: number; mev: number; symbole: string; nom: string }[] = [
  { a: 1, mev: 0, symbole: 'H', nom: 'hydrogène' },
  { a: 2, mev: 1.112, symbole: '', nom: 'deutérium' },
  { a: 3, mev: 2.573, symbole: '', nom: 'hélium 3' },
  { a: 4, mev: 7.074, symbole: 'He', nom: 'hélium' },
  { a: 12, mev: 7.68, symbole: 'C', nom: 'carbone' },
  { a: 16, mev: 7.976, symbole: 'O', nom: 'oxygène' },
  { a: 20, mev: 8.032, symbole: 'Ne', nom: 'néon' },
  { a: 28, mev: 8.448, symbole: 'Si', nom: 'silicium' },
  { a: 40, mev: 8.551, symbole: '', nom: 'calcium' },
  { a: 56, mev: 8.79, symbole: 'Fe', nom: 'fer' },
  { a: 62, mev: 8.795, symbole: '', nom: 'nickel 62' },
  { a: 88, mev: 8.733, symbole: '', nom: 'strontium' },
  { a: 120, mev: 8.505, symbole: '', nom: 'étain' },
  { a: 138, mev: 8.393, symbole: '', nom: 'baryum' },
  { a: 197, mev: 7.916, symbole: 'Au', nom: 'or' },
  { a: 238, mev: 7.57, symbole: 'U', nom: 'uranium' },
];
