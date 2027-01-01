# Ma note alimentaire

Application web qui note les aliments et les cosmétiques sur 100, explique chaque point perdu et propose des alternatives.

## Mise en ligne

Le site https://b1b1-ia.github.io/ma-note/ est publié par GitHub Pages à chaque modification de la branche `main`, gratuitement (10 publications par heure au plus).

L'ancienne adresse https://lovefoods.netlify.app/ n'est plus mise à jour : terminer chaque message de modification par `[skip netlify]`.

L'application ne fonctionne pas en ouvrant `index.html` directement : la caméra et la recherche exigent une adresse en https.

## Installer sur le téléphone

- iPhone : ouvrir le lien dans Safari, toucher « Partager », puis « Sur l'écran d'accueil ».
- Android : ouvrir le lien dans Chrome, puis « Ajouter à l'écran d'accueil ».

Installer l'application avant de scanner : sur iPhone, l'historique de Safari et celui de l'application installée sont séparés.

## Modifier

Lire d'abord `PROJET.md` (décisions et barème), puis lancer `./tests/tout.sh` avant de publier.


- `bareme.js` : poids, points et groupes d'additifs.
- `cosmetique.js` : barème des cosmétiques.
- `inci.json` : nom et rôle des ingrédients cosmétiques, d'après CosIng (copie d'Open Beauty Facts, licence ODbL).
- `allergenes.js` : parfums allergènes à étiqueter en Europe, produit par `outils/construire_allergenes.py` à partir de l'annexe III exportée de CosIng (Commission européenne).
- `app.js` : scanner, recherche, historique et affichage.
- `ciqual.json` : moyennes officielles Anses (Ciqual 2025).
- `style.css` : apparence.

- `netlify.toml` : bloque les publications sur l'ancien hébergeur.

## Sources

Données Open Food Facts et Open Beauty Facts (licence ODbL) et photos (licence CC BY-SA), table Ciqual 2025 (Anses), rappels RappelConso (DGCCRF). Lecteur de codes-barres : voir `LICENCES.txt`. Application conçue avec l'aide d'une IA (Claude).

## Base des additifs

`additifs.js` est produit par `outils/construire_additifs.py`, qui lit la taxonomie des additifs d'Open Food Facts (`taxonomies/additives.txt`, à placer dans `/tmp/add.txt`). Le niveau de risque est calculé par `niveauDe` dans `bareme.js`.
