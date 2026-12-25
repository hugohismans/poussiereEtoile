/**
 * Toutes les sources. `lecture` dit honnêtement comment la source a été contrôlée :
 *  - 'extrait'  : valeur retrouvée en ligne dans un extrait de la page ou de l'article ;
 *  - 'reference': référence connue, dont la page n'a pas pu être relue pendant le développement ;
 *  - 'calcul'   : valeur calculée dans ce projet à partir d'une autre source.
 */
export interface Source {
  titre: string;
  url?: string;
  lecture: 'extrait' | 'reference' | 'calcul';
  pour: string;
}

export const SOURCES = {
  johnson: {
    titre: 'Jennifer Johnson (Ohio State University), Origin of the Elements in the Solar System, SDSS, 2017',
    url: 'https://blog.sdss.org/2017/01/09/origin-of-the-elements-in-the-solar-system/',
    lecture: 'extrait',
    pour: 'Les grandes familles d’origine et leur attribution à chaque élément. Les catégories et la remarque sur le plomb ont été relues, pas le détail de chaque case.',
  },
  nasaOrigines: {
    titre: 'NASA Scientific Visualization Studio, Origins of the Elements (d’après J. Johnson)',
    url: 'https://svs.gsfc.nasa.gov/13873/',
    lecture: 'extrait',
    pour: 'Vérification des familles d’origine.',
  },
  chandra: {
    titre: 'Observatoire Chandra, The Chemistry of the Universe',
    url: 'https://chandra.si.edu/chemistry/',
    lecture: 'extrait',
    pour: 'Environ la moitié du calcium et 40 % du fer viennent d’étoiles massives, le reste de naines blanches.',
  },
  kobayashi: {
    titre: 'Kobayashi, Karakas et Lugaro 2020, The Origin of Elements from Carbon to Uranium',
    url: 'https://arxiv.org/abs/2008.04660',
    lecture: 'extrait',
    pour: 'Étoiles modestes : 49 % du carbone, 74 % de l’azote. Le rôle des étoiles à neutrons y est jugé plus faible, d’où la mention « débattu ».',
  },
  bisterzo: {
    titre: 'Bisterzo et al. 2014, Galactic Chemical Evolution and Solar s-process Abundances',
    url: 'https://arxiv.org/abs/1403.1764',
    lecture: 'reference',
    pour: 'Part lente (étoiles modestes) des éléments plus lourds que le fer, arrondie. Seul le strontium (environ 69 %) a été relu.',
  },
  lithium: {
    titre: 'Lithium as a Probe of Stellar and Galactic Physics, Annual Review of Astronomy and Astrophysics',
    url: 'https://www.annualreviews.org/content/journals/10.1146/annurev-astro-051024-023342',
    lecture: 'extrait',
    pour: 'Lithium du Système solaire : environ 20 % Big Bang, 20 % rayons cosmiques, 60 % étoiles.',
  },
  bbn: {
    titre: 'Particle Data Group, Big-Bang Nucleosynthesis, et LBT Yp Project',
    url: 'https://iopscience.iop.org/article/10.3847/1538-4357/ae879b',
    lecture: 'extrait',
    pour: 'Hélium primordial : environ 24,5 % de la masse. Lithium : environ 1 noyau pour 10 milliards.',
  },
  premieresEtoiles: {
    titre: 'NASA, What Were the First Stars Like?',
    url: 'https://science.nasa.gov/mission/webb/science-overview/science-explainers/what-were-the-first-stars-like',
    lecture: 'extrait',
    pour: 'Atomes neutres vers 380 000 ans, premières étoiles à partir d’environ 100 millions d’années.',
  },
  geneve: {
    titre: 'Modèles de Genève, Lejeune et Schaerer 2001',
    url: 'https://www.aanda.org/articles/aa/pdf/2001/05/aa10158.pdf',
    lecture: 'extrait',
    pour: 'Durées de fusion de l’hydrogène de 3 à 60 masses solaires.',
  },
  adams: {
    titre: 'Adams, Laughlin et Graves 2004, Red Dwarfs and the End of the Main Sequence',
    url: 'https://www.astroscu.unam.mx/rmaa/RMxAC..22/PDF/RMxAC..22_adams.pdf',
    lecture: 'extrait',
    pour: 'Environ mille milliards d’années à 0,25 masse solaire, douze mille milliards à 0,08.',
  },
  whw: {
    titre: 'Woosley, Heger et Weaver 2002, The evolution and explosion of massive stars',
    url: 'https://sites.astro.caltech.edu/~lah/review/massivestarevolution.whw2002.pdf',
    lecture: 'reference',
    pour: 'Durée de chaque étape de fusion. Ordres de grandeur recoupés avec les tables de cours ci-dessous.',
  },
  coursEtapes: {
    titre: 'University of Oregon, étapes de fusion d’une étoile de 25 masses solaires',
    url: 'https://pages.uoregon.edu/imamura/122/lecture-8/table_25.html',
    lecture: 'extrait',
    pour: 'Hydrogène 7 millions d’années, carbone 600 ans, néon 1 an, oxygène 6 mois, silicium environ 1 jour.',
  },
  effondrement: {
    titre: 'Phys.org, How quickly does a supernova happen?',
    url: 'https://phys.org/news/2015-04-quickly-supernova.html',
    lecture: 'extrait',
    pour: 'Le cœur s’effondre à environ 70 000 km/s, en une fraction de seconde.',
  },
  trousNoirs: {
    titre: 'O’Connor et Ott 2011, Black Hole Formation in Failing Core-Collapse Supernovae',
    url: 'https://arxiv.org/abs/1010.5550',
    lecture: 'extrait',
    pour: 'La part d’étoiles massives qui finissent en trou noir est très incertaine.',
  },
  ifmr: {
    titre: 'Cummings et al. 2018, The White Dwarf Initial-Final Mass Relation',
    url: 'https://arxiv.org/abs/1809.01673',
    lecture: 'extrait',
    pour: 'Masse des naines blanches : pentes relues, constantes de mémoire.',
  },
  liaison: {
    titre: 'Énergies de liaison nucléaire, évaluation AME2020',
    url: 'https://en.wikipedia.org/wiki/Nuclear_binding_energy',
    lecture: 'extrait',
    pour: 'Fer 56 : 8,790 MeV, nickel 62 : 8,795 MeV, deutérium 1,112 MeV relus. Autres points : référence standard.',
  },
  kroupa: {
    titre: 'Kroupa 2001 et 2002, The Initial Mass Function of Stars',
    url: 'https://arxiv.org/abs/astro-ph/0201098',
    lecture: 'extrait',
    pour: 'Pentes 1,3 sous 0,5 masse solaire et 2,3 au-dessus.',
  },
  types: {
    titre: 'Las Cumbres Observatory, Types of Stars',
    url: 'https://lco.global/spacebook/stars/types-stars/',
    lecture: 'extrait',
    pour: 'Voisinage du Soleil : naines rouges 76,5 %, type G 7,6 %.',
  },
  maoz: {
    titre: 'Maoz et Graur 2017, Star Formation, Supernovae, Iron, and α',
    url: 'https://arxiv.org/abs/1703.04540',
    lecture: 'extrait',
    pour: 'Environ 1,3 explosion de naine blanche pour 1 000 masses solaires d’étoiles formées, avec un délai en t^-1,1.',
  },
  gwtc: {
    titre: 'LIGO, Virgo, KAGRA, GWTC-4.0 : Population Properties of Merging Compact Binaries',
    url: 'https://arxiv.org/abs/2508.18083',
    lecture: 'extrait',
    pour: 'Entre environ 8 et 250 fusions d’étoiles à neutrons par gigaparsec cube et par an : très incertain.',
  },
  madau: {
    titre: 'Madau et Dickinson 2014, Cosmic Star Formation History',
    url: 'https://arxiv.org/abs/1403.0007',
    lecture: 'reference',
    pour: 'Forme de l’histoire de la formation des étoiles : maximum vers 3,5 milliards d’années.',
  },
  corps: {
    titre: 'CRC Handbook et Wikipedia, Composition of the human body',
    url: 'https://en.wikipedia.org/wiki/Composition_of_the_human_body',
    lecture: 'extrait',
    pour: 'Parts en masse et en nombre d’atomes. Fer : environ 0,006 %.',
  },
  imf: {
    titre: 'Calcul du projet',
    lecture: 'calcul',
    pour: 'Proportions d’étoiles à la naissance, intégrées sur la fonction de Kroupa entre 0,08 et 100 masses solaires.',
  },
} satisfies Record<string, Source>;

export type CleSource = keyof typeof SOURCES;
