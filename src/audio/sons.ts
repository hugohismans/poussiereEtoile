/**
 * Prise audio. La version 1 est muette, mais tous les moments sonores passent déjà ici.
 * Pour ajouter du son : appeler `brancher(monLecteur)` au démarrage, depuis main.ts.
 */
export type MomentSonore =
  | 'allumage' | 'etape' | 'silence' | 'explosion' | 'collision' | 'naine-blanche'
  | 'rayon' | 'atome-arrive' | 'premiere-lumiere' | 'premiere-etoile' | 'corps';

export interface Lecteur { jouer(moment: MomentSonore, details?: { z?: number; masse?: number }): void }

let lecteur: Lecteur | null = null;
export const brancher = (l: Lecteur | null): void => { lecteur = l; };
export const emettre = (moment: MomentSonore, details?: { z?: number; masse?: number }): void => lecteur?.jouer(moment, details);
