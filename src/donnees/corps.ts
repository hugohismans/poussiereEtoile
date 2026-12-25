/** Composition du corps humain. Source « corps » : valeurs arrondies, variables d'une personne à l'autre. */
import type { IdPreset } from './etoiles';
import type { Origine } from './origines';

export interface PartCorps {
  z: number;
  /** Part de la masse, en %. */
  masse: number;
  masseTexte: string;
  /** Part du nombre d'atomes, en %. */
  atomes: number;
  ou: string;
  zone: 'partout' | 'os' | 'sang';
  histoire: string;
  /** Étoiles de l'atelier à rappeler dans la fiche, par origine. */
  rappels: { origine: Origine; presets: IdPreset[] }[];
}

const geantes: PartCorps['rappels'][number] = { origine: 'ma', presets: ['geante', 'monstre'] };
const modestes: PartCorps['rappels'][number] = { origine: 'mo', presets: ['soleil', 'moyenne'] };
const naines: PartCorps['rappels'][number] = { origine: 'nb', presets: [] };

export const CORPS: PartCorps[] = [
  { z: 8, masse: 65, masseTexte: '65 %', atomes: 24, ou: 'Dans l’eau, donc partout', zone: 'partout', histoire: 'Forgé dans des étoiles massives, puis dispersé quand elles ont explosé.', rappels: [geantes] },
  { z: 6, masse: 18, masseTexte: '18 %', atomes: 12, ou: 'Dans toutes les molécules du vivant', zone: 'partout', histoire: 'Une moitié environ vient d’étoiles massives. L’autre a été soufflée par des étoiles modestes en fin de vie.', rappels: [geantes, modestes] },
  { z: 1, masse: 10, masseTexte: '10 %', atomes: 62, ou: 'Dans l’eau, donc partout', zone: 'partout', histoire: 'Il a environ 13,8 milliards d’années. Aucune étoile ne l’a fabriqué : il date du Big Bang.', rappels: [] },
  { z: 7, masse: 3, masseTexte: '3 %', atomes: 1.1, ou: 'Dans tes protéines et ton ADN', zone: 'partout', histoire: 'Surtout fabriqué par des étoiles modestes, qui l’ont soufflé dans l’espace en s’éteignant.', rappels: [modestes, geantes] },
  { z: 20, masse: 1.5, masseTexte: '1,5 %', atomes: 0.22, ou: 'Dans tes os et tes dents', zone: 'os', histoire: 'Une moitié environ vient d’étoiles massives, l’autre d’explosions de naines blanches.', rappels: [geantes, naines] },
  { z: 15, masse: 1, masseTexte: '1 %', atomes: 0.22, ou: 'Dans tes os et ton ADN', zone: 'os', histoire: 'Forgé dans des étoiles massives, juste avant leur explosion.', rappels: [geantes] },
  { z: 26, masse: 0.006, masseTexte: 'moins de 0,01 %', atomes: 0.0007, ou: 'Dans ton sang, où il transporte l’oxygène', zone: 'sang', histoire: 'Quelques grammes, qui viennent d’explosions de naines blanches et d’étoiles massives.', rappels: [naines, geantes] },
];

/** Tout ce qui n'est pas de l'hydrogène vient des étoiles (en masse). */
export const PART_ETOILES_MASSE = 90;
/** En nombre d'atomes, l'hydrogène est majoritaire. */
export const PART_HYDROGENE_ATOMES = 62;
