import type { CleSource } from './sources';

export type Origine = 'bb' | 'rc' | 'mo' | 'ma' | 'nb' | 'ns' | 'hu';

export interface InfoOrigine {
  id: Origine;
  nom: string;
  court: string;
  couleur: string;
  /** Motif, pour ne jamais dépendre de la seule couleur. Dessiné dans global.css. */
  motif: string;
  phrase: string;
  source: CleSource;
}

export const ORIGINES: Record<Origine, InfoOrigine> = {
  bb: { id: 'bb', nom: 'Big Bang', court: 'Big Bang', couleur: '#7ba6ff', motif: 'uni', phrase: 'Né dans les premières minutes de l’Univers.', source: 'johnson' },
  rc: { id: 'rc', nom: 'Rayons cosmiques', court: 'Rayons cosmiques', couleur: '#cf8bff', motif: 'diagonales', phrase: 'Éclat d’un atome plus lourd, brisé par une particule très rapide.', source: 'johnson' },
  mo: { id: 'mo', nom: 'Étoiles modestes en fin de vie', court: 'Étoiles modestes', couleur: '#45d0a8', motif: 'points', phrase: 'Fabriqué lentement, puis soufflé par une étoile qui s’éteint en douceur.', source: 'johnson' },
  ma: { id: 'ma', nom: 'Étoiles massives et leur supernova', court: 'Étoiles massives', couleur: '#ff7f50', motif: 'horizontales', phrase: 'Forgé dans une étoile massive, puis dispersé par son explosion.', source: 'johnson' },
  nb: { id: 'nb', nom: 'Explosions de naines blanches', court: 'Naines blanches', couleur: '#dfe8f5', motif: 'verticales', phrase: 'Né dans l’explosion d’une naine blanche (supernova de type Ia).', source: 'johnson' },
  ns: { id: 'ns', nom: 'Fusions d’étoiles à neutrons', court: 'Étoiles à neutrons', couleur: '#ffcf4a', motif: 'croisillons', phrase: 'Né en un instant, quand deux étoiles à neutrons se percutent.', source: 'johnson' },
  hu: { id: 'hu', nom: 'Créé par l’humain, ou à l’état de traces', court: 'Humain ou traces', couleur: '#7d8496', motif: 'pointillé', phrase: 'Trop instable pour durer. On n’en trouve que des traces, ou en laboratoire.', source: 'johnson' },
};

/** Ordre d'affichage des parts dans une case et dans la légende. */
export const ORDRE: Origine[] = ['bb', 'rc', 'mo', 'ma', 'nb', 'ns', 'hu'];
export const GAGNABLES: Origine[] = ['bb', 'rc', 'mo', 'ma', 'nb', 'ns'];
