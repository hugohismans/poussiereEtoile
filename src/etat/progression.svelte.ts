/** Progression du joueur, gardée dans le navigateur. */
import { BIG_BANG_Z, offrir, type Atelier, type Collection } from '../modele/collection';
import type { Fin, Reste, Type, VieEtoile } from '../modele/etoile';
import { typeDe } from '../modele/etoile';
import type { Origine } from '../donnees/origines';

const CLE = 'poussiere-etoile/v1';
export interface EtoileCreee { masse: number; type: Type; fin: Fin; reste: Reste }
interface Sauvegarde {
  collection: Collection;
  etoiles: EtoileCreee[];
  restes: Record<Reste, number>;
  supernovaVecue: boolean;
  naissanceFaite: boolean;
  universFait: boolean;
  /** null : suivre la préférence du système. */
  calme: boolean | null;
}
const vierge = (): Sauvegarde => ({
  collection: {}, etoiles: [], restes: { 'naine-blanche': 0, 'etoile-neutrons': 0, 'trou-noir': 0 },
  supernovaVecue: false, naissanceFaite: false, universFait: false, calme: null,
});

function lire(): Sauvegarde {
  try {
    const brut = localStorage.getItem(CLE);
    if (brut) return { ...vierge(), ...(JSON.parse(brut) as Partial<Sauvegarde>) };
  } catch { /* navigation privée ou sauvegarde abîmée : on repart de zéro */ }
  return vierge();
}

class Progression {
  s = $state<Sauvegarde>(lire());
  private systemeCalme = $state(matchMedia('(prefers-reduced-motion: reduce)').matches);

  constructor() {
    matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', (e) => (this.systemeCalme = e.matches));
    $effect.root(() => {
      $effect(() => {
        const texte = JSON.stringify(this.s);
        try { localStorage.setItem(CLE, texte); } catch { /* pas de stockage : la partie vit en mémoire */ }
      });
    });
  }

  get calme(): boolean { return this.s.calme ?? this.systemeCalme; }
  set calme(v: boolean) { this.s.calme = v; }

  get atelier(): Atelier {
    return { collection: this.s.collection, restes: this.s.restes, supernovaVecue: this.s.supernovaVecue, nbEtoiles: this.s.etoiles.length };
  }

  gagner(zs: number[], o: Origine): void { this.s.collection = offrir(this.s.collection, zs, o); }

  /** La fin du Big Bang est un acquis : aller droit à l'atelier l'accorde aussi. */
  bigBang(): void { this.gagner(BIG_BANG_Z, 'bb'); this.s.naissanceFaite = true; }

  etoileFinie(v: VieEtoile): void {
    this.s.etoiles.push({ masse: v.masse, type: typeDe(v.masse), fin: v.fin, reste: v.reste });
    if (this.s.etoiles.length > 200) this.s.etoiles.shift();
    this.s.restes[v.reste]++;
    if (v.fin === 'supernova' || v.fin === 'supernova-trou-noir') this.s.supernovaVecue = true;
  }

  consommer(r: Reste, n: number): void { this.s.restes[r] = Math.max(0, this.s.restes[r] - n); }

  /** Change à chaque remise à zéro : les atomes encore en vol d'une ancienne partie sont ignorés. */
  partie = 0;
  recommencer(): void { this.partie++; this.s = { ...vierge(), calme: this.s.calme }; }
}

export const progression = new Progression();
