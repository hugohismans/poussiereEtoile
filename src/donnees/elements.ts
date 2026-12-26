/**
 * Les 118 éléments : nom, parts d'origine (en %) et présence au quotidien.
 *
 * Familles d'origine : tableau de Jennifer Johnson (source « johnson »).
 * Parts chiffrées : arrondies, à lire comme des ordres de grandeur.
 *   - C, N : source « kobayashi ». Li : source « lithium ». Ca, Fe : source « chandra ».
 *   - du krypton au bismuth : part lente (« mo ») d'après « bisterzo », le reste étant
 *     attribué aux fusions d'étoiles à neutrons (ou aux étoiles massives pour Kr à Zr).
 *   - les parts sous 10 % sont omises, sauf pour l'hélium.
 */
import type { Origine } from './origines';
import type { CleSource } from './sources';

export interface Element {
  z: number;
  symbole: string;
  nom: string;
  /** Parts en %, dont la somme fait 100. */
  parts: Partial<Record<Origine, number>>;
  quotidien: string;
  /** Le partage exact entre origines est encore débattu. */
  debattu: boolean;
  note?: string;
  source: CleSource;
}

type P = Partial<Record<Origine, number>>;
type Ligne = [string, string, P, string, string?];
const ma: P = { ma: 100 }, ns: P = { ns: 100 }, hu: P = { hu: 100 };
const lent = (mo: number): P => ({ mo, ns: 100 - mo });
const typeIa = (m: number): P => ({ ma: m, nb: 100 - m });

const LIGNES: Ligne[] = [
  ['H', 'Hydrogène', { bb: 100 }, 'Dans chaque goutte d’eau.'],
  ['He', 'Hélium', { bb: 90, mo: 5, ma: 5 }, 'Dans les ballons qui s’envolent.', 'Les étoiles en fabriquent sans arrêt, mais presque tout l’hélium de l’Univers date du Big Bang.'],
  ['Li', 'Lithium', { bb: 20, rc: 20, mo: 60 }, 'Dans la batterie de ton téléphone.', 'Fragile, il est souvent détruit dans les étoiles. La part des étoiles viendrait surtout des novæ : des naines blanches qui s’embrasent sans se détruire.'],
  ['Be', 'Béryllium', { rc: 100 }, 'Dans l’émeraude et le miroir du télescope James Webb.', 'Fragile, il est détruit dans les étoiles.'],
  ['B', 'Bore', { rc: 100 }, 'Dans le verre qui va au four.', 'Fragile, il est détruit dans les étoiles. Une part pourrait aussi naître pendant les supernovae.'],
  ['C', 'Carbone', { mo: 50, ma: 50 }, 'Dans tout ce qui vit, et dans la mine de ton crayon.'],
  ['N', 'Azote', { mo: 75, ma: 25 }, 'Dans l’air : il en forme plus des trois quarts.'],
  ['O', 'Oxygène', ma, 'Dans l’air que tu respires et l’eau que tu bois.'],
  ['F', 'Fluor', ma, 'Dans le dentifrice.', 'La part des étoiles modestes pourrait être importante.'],
  ['Ne', 'Néon', ma, 'Dans les enseignes lumineuses rouge orangé.'],
  ['Na', 'Sodium', ma, 'Dans le sel de table.'],
  ['Mg', 'Magnésium', ma, 'Dans les feuilles vertes : il est au centre de la chlorophylle.'],
  ['Al', 'Aluminium', ma, 'Dans les canettes et les avions.'],
  ['Si', 'Silicium', typeIa(70), 'Dans le sable, le verre et les puces électroniques.'],
  ['P', 'Phosphore', ma, 'Dans tes os, et sur le grattoir des boîtes d’allumettes.'],
  ['S', 'Soufre', typeIa(65), 'Dans l’ail, l’oignon et les œufs.'],
  ['Cl', 'Chlore', typeIa(65), 'Dans le sel de table et l’eau des piscines.'],
  ['Ar', 'Argon', typeIa(65), 'Dans l’air, et entre les vitres des doubles vitrages.'],
  ['K', 'Potassium', typeIa(70), 'Dans les bananes et les pommes de terre.'],
  ['Ca', 'Calcium', typeIa(50), 'Dans tes os, le lait et la craie.'],
  ['Sc', 'Scandium', ma, 'Dans certains cadres de vélo très légers.'],
  ['Ti', 'Titane', typeIa(35), 'Dans les prothèses, et le blanc de la peinture.', 'Les modèles peinent encore à expliquer sa quantité.'],
  ['V', 'Vanadium', typeIa(30), 'Dans l’acier des outils.'],
  ['Cr', 'Chrome', typeIa(35), 'Dans l’inox de tes couverts.'],
  ['Mn', 'Manganèse', typeIa(25), 'Dans les piles et l’acier.'],
  ['Fe', 'Fer', typeIa(40), 'Dans ton sang, et dans le cœur de la Terre.'],
  ['Co', 'Cobalt', typeIa(40), 'Dans le bleu des céramiques et la vitamine B12.'],
  ['Ni', 'Nickel', typeIa(35), 'Dans les pièces de monnaie.'],
  ['Cu', 'Cuivre', typeIa(85), 'Dans les fils électriques.'],
  ['Zn', 'Zinc', typeIa(70), 'Sur les toits, et dans les graines de courge.'],
  ['Ga', 'Gallium', ma, 'Dans les lampes LED.'],
  ['Ge', 'Germanium', ma, 'Dans les fibres optiques.'],
  ['As', 'Arsenic', ma, 'Dans quelques composants électroniques, et dans les romans policiers.'],
  ['Se', 'Sélénium', ma, 'Dans les noix du Brésil.'],
  ['Br', 'Brome', ma, 'Dans l’eau de mer et des produits qui freinent le feu.'],
  ['Kr', 'Krypton', { mo: 25, ma: 75 }, 'Dans certains doubles vitrages.'],
  ['Rb', 'Rubidium', { mo: 25, ma: 75 }, 'Dans des horloges atomiques, à bord de satellites GPS.'],
  ['Sr', 'Strontium', { mo: 70, ma: 30 }, 'Dans le rouge des feux d’artifice.'],
  ['Y', 'Yttrium', { mo: 70, ma: 30 }, 'Dans les LED blanches.'],
  ['Zr', 'Zirconium', { mo: 65, ma: 35 }, 'Dans les couteaux en céramique et les bijoux.'],
  ['Nb', 'Niobium', lent(55), 'Dans les aimants des IRM.'],
  ['Mo', 'Molybdène', lent(40), 'Dans l’acier, et en traces dans les lentilles.'],
  ['Tc', 'Technétium', hu, 'À l’hôpital, pour l’imagerie médicale.'],
  ['Ru', 'Ruthénium', lent(30), 'Dans les disques durs.'],
  ['Rh', 'Rhodium', lent(10), 'Dans les pots catalytiques.'],
  ['Pd', 'Palladium', lent(45), 'Dans les pots catalytiques et l’or blanc.'],
  ['Ag', 'Argent', lent(20), 'Dans les bijoux et les miroirs.'],
  ['Cd', 'Cadmium', lent(45), 'Dans d’anciennes piles rechargeables et des jaunes de peintre.'],
  ['In', 'Indium', lent(35), 'Dans l’écran tactile de ton téléphone.'],
  ['Sn', 'Étain', lent(55), 'Dans les soudures et le bronze.'],
  ['Sb', 'Antimoine', lent(25), 'Dans des plastiques qui résistent au feu.'],
  ['Te', 'Tellure', lent(20), 'Dans certains panneaux solaires.'],
  ['I', 'Iode', ns, 'Dans les algues et le sel iodé. Ta thyroïde en a besoin.'],
  ['Xe', 'Xénon', lent(15), 'Dans certains phares et moteurs de sondes spatiales.'],
  ['Cs', 'Césium', lent(15), 'Dans les horloges atomiques : il définit la seconde.'],
  ['Ba', 'Baryum', lent(85), 'Dans le vert des feux d’artifice, et les radios de l’estomac.'],
  ['La', 'Lanthane', lent(75), 'Dans les objectifs d’appareils photo.'],
  ['Ce', 'Cérium', lent(80), 'Dans la pierre des briquets.'],
  ['Pr', 'Praséodyme', lent(50), 'Dans des aimants très puissants.'],
  ['Nd', 'Néodyme', lent(60), 'Dans les aimants des écouteurs et des éoliennes.'],
  ['Pm', 'Prométhium', hu, 'Presque nulle part. On l’a utilisé dans des peintures lumineuses.'],
  ['Sm', 'Samarium', lent(30), 'Dans des aimants qui résistent à la chaleur.'],
  ['Eu', 'Europium', ns, 'Dans l’encre lumineuse des billets en euros.'],
  ['Gd', 'Gadolinium', lent(15), 'Dans le produit de contraste des IRM.'],
  ['Tb', 'Terbium', ns, 'Dans le vert de certains éclairages.'],
  ['Dy', 'Dysprosium', lent(15), 'Dans les moteurs des voitures électriques.'],
  ['Ho', 'Holmium', ns, 'Dans des lasers de chirurgie.'],
  ['Er', 'Erbium', lent(15), 'Dans les fibres optiques d’Internet.'],
  ['Tm', 'Thulium', lent(15), 'Dans des lasers et des appareils de radio portables.'],
  ['Yb', 'Ytterbium', lent(40), 'Dans des lasers et des horloges d’une précision extrême.'],
  ['Lu', 'Lutécium', lent(20), 'À l’hôpital, dans des scanners et des traitements.'],
  ['Hf', 'Hafnium', lent(60), 'Dans les puces électroniques.'],
  ['Ta', 'Tantale', lent(45), 'Dans les petits composants de ton téléphone.'],
  ['W', 'Tungstène', lent(60), 'Dans le filament des anciennes ampoules.'],
  ['Re', 'Rhénium', lent(15), 'Dans les moteurs d’avion.'],
  ['Os', 'Osmium', lent(10), 'Dans la pointe de certains stylos plume.'],
  ['Ir', 'Iridium', ns, 'Dans des bougies de moteur. Et dans la couche laissée par l’astéroïde des dinosaures.'],
  ['Pt', 'Platine', ns, 'Dans les bijoux et les pots catalytiques.'],
  ['Au', 'Or', ns, 'Dans les bijoux, et sur les contacts des puces.'],
  ['Hg', 'Mercure', lent(55), 'Dans les anciens thermomètres.'],
  ['Tl', 'Thallium', lent(75), 'Dans certains examens du cœur.'],
  ['Pb', 'Plomb', lent(85), 'Dans la batterie des voitures.'],
  ['Bi', 'Bismuth', lent(20), 'Dans des médicaments pour l’estomac et des cristaux irisés.'],
  ['Po', 'Polonium', hu, 'En traces dans le sol. Découvert par Marie et Pierre Curie.'],
  ['At', 'Astate', hu, 'Presque nulle part : moins de quelques grammes dans toute la croûte terrestre.'],
  ['Rn', 'Radon', hu, 'Un gaz qui sort des sols granitiques. On aère les caves pour lui.'],
  ['Fr', 'Francium', hu, 'Nulle part, ou presque : il disparaît en quelques minutes.'],
  ['Ra', 'Radium', hu, 'Dans les cadrans lumineux des vieilles montres.'],
  ['Ac', 'Actinium', hu, 'En traces dans les minerais d’uranium.'],
  ['Th', 'Thorium', ns, 'Dans certaines roches. Il aide à garder la Terre chaude à l’intérieur.'],
  ['Pa', 'Protactinium', hu, 'En traces dans les minerais d’uranium.'],
  ['U', 'Uranium', ns, 'Dans les centrales nucléaires, et un peu dans le granite.'],
  ['Np', 'Neptunium', hu, 'Dans les réacteurs nucléaires.'],
  ['Pu', 'Plutonium', hu, 'Dans la pile de sondes spatiales comme Voyager.'],
  ['Am', 'Américium', hu, 'Dans d’anciens détecteurs de fumée.'],
  ['Cm', 'Curium', hu, 'Dans des instruments envoyés sur Mars.'],
  ['Bk', 'Berkélium', hu, 'En laboratoire seulement.'],
  ['Cf', 'Californium', hu, 'Dans des appareils qui sondent le sous-sol.'],
  ['Es', 'Einsteinium', hu, 'En laboratoire seulement.'],
  ['Fm', 'Fermium', hu, 'En laboratoire seulement.'],
  ['Md', 'Mendélévium', hu, 'En laboratoire, quelques atomes à la fois.'],
  ['No', 'Nobélium', hu, 'En laboratoire, quelques atomes à la fois.'],
  ['Lr', 'Lawrencium', hu, 'En laboratoire, quelques atomes à la fois.'],
  ['Rf', 'Rutherfordium', hu, 'En laboratoire, quelques atomes à la fois.'],
  ['Db', 'Dubnium', hu, 'En laboratoire, quelques atomes à la fois.'],
  ['Sg', 'Seaborgium', hu, 'En laboratoire, quelques atomes à la fois.'],
  ['Bh', 'Bohrium', hu, 'En laboratoire, quelques atomes à la fois.'],
  ['Hs', 'Hassium', hu, 'En laboratoire, quelques atomes à la fois.'],
  ['Mt', 'Meitnérium', hu, 'En laboratoire, quelques atomes à la fois.'],
  ['Ds', 'Darmstadtium', hu, 'En laboratoire, quelques atomes à la fois.'],
  ['Rg', 'Roentgenium', hu, 'En laboratoire, quelques atomes à la fois.'],
  ['Cn', 'Copernicium', hu, 'En laboratoire, quelques atomes à la fois.'],
  ['Nh', 'Nihonium', hu, 'En laboratoire, quelques atomes à la fois.'],
  ['Fl', 'Flérovium', hu, 'En laboratoire, quelques atomes à la fois.'],
  ['Mc', 'Moscovium', hu, 'En laboratoire, quelques atomes à la fois.'],
  ['Lv', 'Livermorium', hu, 'En laboratoire, quelques atomes à la fois.'],
  ['Ts', 'Tennesse', hu, 'En laboratoire, quelques atomes à la fois.'],
  ['Og', 'Oganesson', hu, 'En laboratoire, quelques atomes à la fois.'],
];

const DEBATTUS_LEGERS = new Set([3, 5, 6, 7, 9, 14, 20, 22]);
const SOURCES_PAR_Z: Record<number, CleSource> = { 1: 'bbn', 2: 'bbn', 3: 'lithium', 6: 'kobayashi', 7: 'kobayashi', 20: 'chandra', 26: 'chandra' };

export const ELEMENTS: Element[] = LIGNES.map(([symbole, nom, parts, quotidien, note], i) => {
  const z = i + 1;
  return {
    z, symbole, nom, parts, quotidien, note,
    debattu: DEBATTUS_LEGERS.has(z) || (parts.ns ?? 0) > 0,
    source: SOURCES_PAR_Z[z] ?? (parts.mo ? 'bisterzo' : 'johnson'),
  };
});

export const parZ = (z: number): Element => ELEMENTS[z - 1];
export const parSymbole = (s: string): Element => {
  const e = ELEMENTS.find((x) => x.symbole === s);
  if (!e) throw new Error(`Élément inconnu : ${s}`);
  return e;
};

/** Case du tableau (colonne 1 à 18, ligne 1 à 10). Les lignes 9 et 10 sont les séries détachées. */
export function position(z: number): { col: number; lig: number } {
  if (z === 1) return { col: 1, lig: 1 };
  if (z === 2) return { col: 18, lig: 1 };
  if (z >= 57 && z <= 71) return { col: z - 57 + 3, lig: 9 };
  if (z >= 89 && z <= 103) return { col: z - 89 + 3, lig: 10 };
  const debuts: [number, number][] = [[3, 2], [11, 3], [19, 4], [37, 5], [55, 6], [87, 7]];
  const [z0, lig] = debuts.filter(([d]) => z >= d).at(-1)!;
  let col = z - z0 + 1;
  if (lig <= 3 && col > 2) col += 10;
  if (lig >= 6 && col > 2) col -= 14;
  return { col, lig };
}
