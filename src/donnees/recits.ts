/** Textes de l'atelier. Courts, au présent, une idée à la fois. */
import type { Fin, IdPhase, Type, VieEtoile } from '../modele/etoile';
import { SEUILS } from './etoiles';

export const NOMS_TYPES: Record<Type, string> = {
  rouge: 'Naine rouge', soleil: 'Étoile proche du Soleil', moyenne: 'Étoile moyenne', geante: 'Géante', monstre: 'Monstre',
};
/** Pour les rappels du final : « comme la géante que tu as allumée ». */
export const RAPPELS: Record<Type, string> = {
  rouge: 'la naine rouge', soleil: 'l’étoile proche du Soleil', moyenne: 'l’étoile moyenne', geante: 'la géante', monstre: 'le monstre',
};

export function recitPhase(v: VieEtoile, id: IdPhase): { titre: string; texte: string } {
  const rouge = v.masse < SEUILS.helium;
  switch (id) {
    case 'H': return { titre: 'Elle brille', texte: rouge ? 'L’hydrogène devient de l’hélium, sans se presser. Toute l’étoile se mélange.' : 'Au cœur, l’hydrogène fusionne et devient de l’hélium. C’est ça, sa lumière.' };
    case 'rouge': return { titre: 'Elle gonfle', texte: 'Le cœur n’a plus d’hydrogène. L’étoile enfle et rougit.' };
    case 'He': return v.massive
      ? { titre: 'L’hélium', texte: 'L’hélium fusionne à son tour. Voilà du carbone et de l’oxygène.' }
      : { titre: 'L’hélium', texte: 'L’hélium s’allume. Du carbone apparaît, puis un peu d’oxygène.' };
    case 'agb': return v.fabriques.includes(38)
      ? { titre: 'Le travail lent', texte: 'Des neutrons se collent un à un aux atomes. Strontium, baryum, plomb : tout se fait sans explosion.' }
      : { titre: 'Le dernier souffle', texte: 'Elle n’est pas assez lourde pour fusionner le carbone. Elle perd son enveloppe, souffle après souffle.' };
    case 'nebuleuse': return { titre: 'La nébuleuse', texte: 'Ses couches partent dans l’espace. Une partie de ses atomes est offerte.' };
    case 'extinction': return rouge
      ? { titre: 'Elle s’éteint', texte: 'Plus de carburant. Elle pâlit, et garde presque tout pour elle.' }
      : { titre: 'La naine blanche', texte: 'Il reste un cœur nu, grand comme la Terre. Il refroidit.' };
    case 'C': return { titre: 'Le carbone', texte: 'Le carbone fusionne. Une nouvelle couche se dépose autour du cœur.' };
    case 'Ne': return { titre: 'Le néon', texte: 'Au tour du néon. Tout s’accélère.' };
    case 'O': return { titre: 'L’oxygène', texte: 'L’oxygène devient du silicium et du soufre. L’étoile est un oignon.' };
    case 'Si': return { titre: 'Le silicium', texte: 'Le silicium devient du fer. C’est la dernière étape.' };
    case 'fer': return { titre: 'Le fer', texte: '' };
  }
}

export function recitFin(v: VieEtoile): { titre: string; texte: string } {
  const f: Record<Fin, { titre: string; texte: string }> = {
    extinction: { titre: 'Elle a tout gardé', texte: 'Elle a fabriqué de l’hélium, mais n’a presque rien donné. Aucune naine rouge n’en est encore là : l’Univers est trop jeune.' },
    nebuleuse: { titre: 'Une nébuleuse et une naine blanche', texte: v.fabriques.includes(38) ? 'Sans exploser, elle a offert du carbone, de l’azote et des atomes bien plus lourds que le fer.' : 'Elle offre son enveloppe. L’oxygène, lui, reste presque tout entier dans la naine blanche.' },
    supernova: { titre: 'Une étoile à neutrons', texte: 'L’explosion a tout dispersé. Au centre, il reste une boule d’une vingtaine de kilomètres, plus lourde que le Soleil.' },
    'supernova-trou-noir': { titre: 'Un trou noir', texte: 'L’étoile a explosé, mais le fond est retombé. Le fer est perdu dans un trou noir.' },
    effondrement: { titre: 'Un trou noir, sans explosion', texte: 'L’étoile a disparu presque sans bruit. Seul le vent qu’elle avait soufflé avant rend un peu de matière.' },
  };
  return f[v.fin];
}

export const RECITS_EVENEMENTS = {
  fusion: {
    titre: 'Deux étoiles à neutrons', bouton: 'Collision de deux étoiles à neutrons',
    avant: 'Elles se tournent autour depuis très longtemps. À chaque tour, un peu plus près.',
    apres: 'Or, platine, uranium : une part importante des atomes les plus lourds naît ici. La part exacte est encore débattue.',
  },
  naine: {
    titre: 'Une naine blanche de trop', bouton: 'Explosion d’une naine blanche',
    avant: 'La naine blanche arrache de la matière à sa voisine. Elle s’alourdit, jusqu’à la limite.',
    apres: 'Elle se détruit tout entière. Une grande partie du fer de l’Univers vient d’explosions comme celle-ci.',
  },
  rayons: {
    titre: 'Des éclats d’atomes', bouton: 'Rayons cosmiques',
    avant: 'Une particule lancée par une supernova file presque à la vitesse de la lumière. Sur sa route, un atome.',
    apres: 'Le béryllium et le bore sont trop fragiles pour les étoiles. Ils naissent presque tous comme ça : des miettes d’atomes plus gros.',
  },
};
export type IdEvenement = keyof typeof RECITS_EVENEMENTS;
