import { Moteur } from './moteur';

let courant: Moteur | null = null;
export function creerMoteur(toile: HTMLCanvasElement): Moteur {
  courant = new Moteur(toile);
  // Accès pour les vérifications automatiques (e2e/parcours.mjs).
  (window as unknown as { __moteur: Moteur }).__moteur = courant;
  return courant;
}
/** Le moteur existe dès que App est montée, donc avant tout acte. */
export const moteur = (): Moteur => { if (!courant) throw new Error('Moteur absent'); return courant; };
