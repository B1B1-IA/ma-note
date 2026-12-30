# Ma note alimentaire

Application web qui note les produits alimentaires sur 100, explique chaque point perdu et propose des alternatives.

## Mettre en ligne avec GitHub Pages

1. Créer un compte sur https://github.com. Le pseudo choisi sera visible dans l'adresse du site.
2. Créer un dépôt public (« New repository »), par exemple `ma-note`.
3. Dans le dépôt, choisir « Add file » puis « Upload files ». Déposer tous les fichiers de ce dossier, pas le dossier lui-même, puis valider avec « Commit changes ».
4. Ouvrir « Settings », puis « Pages ». Choisir « Deploy from a branch », la branche `main`, le dossier `/ (root)`, puis « Save ».
5. Après quelques minutes, le site répond à `https://b1b1-ia.github.io/ma-note/`.

L'application ne fonctionne pas en ouvrant `index.html` directement : la caméra et la recherche exigent une adresse en https.

## Installer sur le téléphone

- iPhone : ouvrir le lien dans Safari, toucher « Partager », puis « Sur l'écran d'accueil ».
- Android : ouvrir le lien dans Chrome, puis « Ajouter à l'écran d'accueil ».

Installer l'application avant de scanner : sur iPhone, l'historique de Safari et celui de l'application installée sont séparés.

## Modifier

- `bareme.js` : poids, points et groupes d'additifs.
- `app.js` : scanner, recherche, historique et affichage.
- `ciqual.json` : moyennes officielles Anses (Ciqual 2025).
- `style.css` : apparence.

Pour publier une modification, déposer de nouveau le fichier changé avec « Upload files ».

## Sources

Données Open Food Facts (licence ODbL) et photos (licence CC BY-SA). Lecteur de codes-barres : voir `LICENCES.txt`. Application conçue avec l'aide d'une IA (Claude).
