/** La collection : quelles parts de quelles cases ont été gagnées. Fonctions pures. */
import { ELEMENTS, parZ } from '../donnees/elements';
import { SEUILS } from '../donnees/etoiles';
import type { Origine } from '../donnees/origines';
import type { Reste, VieEtoile } from './etoile';

export type Collection = Record<number, Origine[]>;

export const BIG_BANG_Z = ELEMENTS.filter((e) => e.parts.bb).map((e) => e.z);
export const dons = (o: Origine): number[] => ELEMENTS.filter((e) => e.parts[o]).map((e) => e.z);

/** Ajoute des éléments d'une origine. Une origine absente de la case est ignorée. */
export function offrir(c: Collection, zs: number[], origine: Origine): Collection {
  const r: Collection = { ...c };
  for (const z of zs) {
    if (!parZ(z).parts[origine] || r[z]?.includes(origine)) continue;
    r[z] = [...(r[z] ?? []), origine];
  }
  return r;
}

export const estAllume = (c: Collection, z: number): boolean => (c[z]?.length ?? 0) > 0;
export const origineEtoile = (v: VieEtoile): Origine => (v.massive ? 'ma' : 'mo');

/** Cases éteintes qu'une origine donnée allumerait. */
export const manquants = (c: Collection, o: Origine): number[] => dons(o).filter((z) => !c[z]?.includes(o));

export interface Atelier { collection: Collection; restes: Record<Reste, number>; supernovaVecue: boolean; nbEtoiles: number }

export const peutFusionner = (a: Atelier) => a.supernovaVecue && a.restes['etoile-neutrons'] >= 2;
export const peutExploserNaine = (a: Atelier) => a.supernovaVecue && a.restes['naine-blanche'] >= 1;
export const peutBriser = (a: Atelier) => a.supernovaVecue && (estAllume(a.collection, 8) || estAllume(a.collection, 6));

/** Un indice discret sur ce qui manque. Toujours une piste, jamais un blocage. */
export function indice(a: Atelier): string {
  const c = a.collection;
  if (a.nbEtoiles === 0) return 'Commence par l’étoile que tu veux. Le Soleil, par exemple.';
  if (!a.supernovaVecue) {
    if (manquants(c, 'ma').length) return `Pour aller plus loin que le carbone, il faut une étoile bien plus lourde : au moins ${SEUILS.supernova} fois le Soleil.`;
  }
  if (manquants(c, 'ma').includes(26)) return 'Le fer manque encore. Vers 10 ou 20 fois le Soleil, les étoiles explosent presque toujours.';
  if (manquants(c, 'ns').length) {
    if (peutFusionner(a)) return 'L’or manque encore. Tu as deux étoiles à neutrons : elles pourraient se rencontrer.';
    return 'L’or manque encore. Il faut deux étoiles à neutrons : chaque supernova peut en laisser une.';
  }
  if (manquants(c, 'mo').includes(56)) return 'Le baryum attend une part venue d’une étoile moyenne, vers 3 fois le Soleil.';
  if (manquants(c, 'nb').length) {
    if (peutExploserNaine(a)) return 'Une bonne part du fer manque. Une de tes naines blanches pourrait exploser.';
    return 'Une bonne part du fer vient de naines blanches. Une étoile comme le Soleil en laisse une.';
  }
  if (manquants(c, 'rc').length) return 'Le béryllium et le bore ne naissent pas dans les étoiles. Essaie les rayons cosmiques.';
  if (manquants(c, 'mo').length) return 'Il reste des parts à offrir du côté des étoiles modestes.';
  return 'Tout ce que la nature fabrique est là. Le reste est trop instable pour durer.';
}
