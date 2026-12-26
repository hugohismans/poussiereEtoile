# Poussière d'étoiles

Une expérience web à parcourir et à jouer, en français : d'où viennent les atomes, du Big Bang jusqu'à ton corps.

1. **Le Big Bang** : on défile. À la fin, seuls l'hydrogène, l'hélium et le lithium sont allumés.
2. **L'atelier d'étoiles** : on choisit une masse, on allume, on récolte ce que l'étoile offre.
3. **L'Univers en accéléré** : 13,8 milliards d'années en une minute et demie.
4. **Et toi ?** : de quoi un corps humain est fait, et d'où ça vient.

## Lancer

```bash
npm install
```

```bash
npm run dev
```

Autres commandes : `npm test` (modèle et données), `npm run build` (vérifie les types puis construit `dist/`), `npm run verif` (parcours complet dans un navigateur, après un build ; demande Playwright).

## Publier

`.github/workflows/pages.yml` teste, construit et publie à chaque push sur `main`. À faire une fois : dans les réglages du dépôt, Pages, choisir la source « GitHub Actions ». Le chemin de base est fourni par GitHub ; sinon il est relatif, donc `dist/` marche dans n'importe quel dossier.

## Où est quoi

| Dossier | Contenu |
|---|---|
| `src/rythme.ts` | **Toutes les durées, tailles et teintes à régler au ressenti** |
| `src/donnees/` | Données scientifiques et textes, avec la source de chaque bloc (`sources.ts`) |
| `src/modele/` | Modèle stellaire, fonction de masse, simulation, collection. Pur, sans rendu, testé, aléatoire à graine |
| `src/rendu/` | WebGL 2 : moteur, nuanceurs, particules, silhouette |
| `src/actes/`, `src/composants/` | Les écrans et l'interface (Svelte 5) |
| `src/etat/` | Progression gardée dans le navigateur, navigation |
| `src/audio/sons.ts` | Prise audio : chaque moment sonore y passe déjà, il suffit d'appeler `brancher()` |

## D'où viennent les chiffres

Chaque source porte un champ `lecture`, visible aussi dans la page « Ce qui est simplifié » :

- **extrait** : valeur retrouvée en ligne dans un extrait de l'article ou de la page ;
- **reference** : référence connue, mais page non relue pendant le développement ;
- **calcul** : calculée ici.

**À relire en priorité.** Les sites de l'Ohio State University, du SDSS, de Wikipedia, d'arXiv et de la NASA n'étaient pas accessibles directement pendant le développement. Les familles d'origine suivent le tableau de Jennifer Johnson tel qu'il est décrit dans les extraits et connu par ailleurs, mais **les parts en pourcentage n'ont pas été relevées case par case sur son graphique**. Elles sont arrondies. Contrôlés sur extrait : carbone, azote, lithium, calcium, fer, strontium. Les autres sont à comparer à l'original, dans `src/donnees/elements.ts`.

### Écarts avec le cahier des charges

- **Naine rouge de 0,2 masse solaire** : environ 1 700 milliards d'années dans le modèle, plutôt que mille milliards. La source donne mille milliards à 0,25 masse solaire. L'ordre de grandeur reste le même.
- **Hélium du Big Bang** : 24,5 % selon les mesures, affiché « environ 25 % ».
- **Oxygène du Soleil** : il est fabriqué, mais reste dans la naine blanche. La case pulse et ne s'allume pas. C'est la meilleure illustration de « produire n'est pas répandre ».
- **Étoiles proches du Soleil** : environ 1 sur 20 à la naissance (0,8 à 1,1 masse solaire), et 7,6 % de type G autour de nous. Les deux sont bien sous 1 sur 10.
- **Trou noir** : aucune règle sûre n'existe. La chance monte de 0 vers 16 masses solaires à environ 70 % vers 40.

### Modèle et calage

Le **rythme** des naissances, des morts et des explosions sort du modèle : masses tirées dans la fonction de Kroupa, durées de vie interpolées sur des modèles publiés, explosions de naines blanches avec un délai en t^-1,1, collisions avec un délai en 1/t. La **quantité** de chaque élément est calée : chaque origine avance selon ses événements, et l'ensemble est normalisé pour atteindre l'état d'aujourd'hui.

Les collisions d'étoiles à neutrons sont environ mille fois plus rares que les supernovae. Il n'y en aurait aucune à l'écran, alors elles sont montrées 250 fois plus souvent (`LOUPE_FUSIONS` dans `src/modele/univers.ts`).

## Choix faits en route

- Une case se remplit part par part. Le fer s'allume à 40 % avec une supernova, le reste avec une naine blanche.
- La première supernova attend un geste avant l'effondrement. Les suivantes s'enchaînent seules.
- Les événements consomment les restes : deux étoiles à neutrons, ou une naine blanche.
- L'acte 3 a son propre tableau, qui repart du Big Bang. La collection de l'atelier n'est jamais remise à zéro.
- Le menu ouvre tous les actes tout de suite.
- Aller droit à l'atelier accorde l'hydrogène, l'hélium et le lithium.
- Les étoiles massives accordent aussi quelques éléments juste après le fer, jusqu'au zirconium, par capture lente de neutrons. L'or, jamais.
- La finesse du rendu baisse toute seule si l'appareil peine.
- Pas de flash : la lumière d'une explosion monte en environ deux secondes et reste plafonnée.
- En portrait, le tableau agrandi pivote d'un quart de tour : les familles se lisent en lignes, et aucune case n'est coupée.
- Sur petit écran, le bouton principal reste visible en bas ; le reste du texte défile derrière.

## Limites connues

- Le rendu a été vérifié avec un processeur graphique simulé, pas sur un vrai téléphone.
- Sur un écran très bas (360 × 640, ou un téléphone à l'horizontale), il faut faire défiler un peu pour voir tout le graphique du mur du fer.
- Pas de son pour l'instant.
