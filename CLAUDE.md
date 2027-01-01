# Consignes pour Claude

Lire `PROJET.md` en premier : but, barème, décisions et journal. Tenir son journal à jour à chaque décision.

## Avec l'auteur

- Répondre en français, le tutoyer. Il n'est pas développeur : expliquer les choix avec des mots simples.
- Signaler les erreurs, les risques et les désaccords, même sur une décision déjà validée.
- Demander quand un choix change le résultat, coûte de l'argent ou est difficile à annuler. Sinon, prendre le plus simple et le dire en une ligne.
- Une nouvelle fonction passe par quatre étapes, une à la fois, avec son accord entre chacune : interface, logique, données, mise en ligne.
- Une idée hors demande va dans « Idées pour la version 2 ».
- N'écrire « testé » que si le test a été fait. Sinon, dire comment vérifier.
- Changer un point ou une limite du barème demande son accord : ce sont ses décisions.

## Le code

- Site sans outil de construction ni dépendance : HTML, CSS et JavaScript simples. Le garder ainsi.
- `bareme.js` : toutes les règles de notation, sans affichage. `app.js` : écrans, caméra, réseau, historique.
- `cosmetique.js` : barème des cosmétiques, séparé de celui des aliments, sans affichage.
- `additifs.js`, `allergenes.js`, `ciqual.json` et `inci.json` sont produits par les scripts de `outils/` : ne pas les modifier à la main.
- `lecteur.js` et `zxing_reader.wasm` sont une bibliothèque externe : ne pas y toucher.
- Changer d'écran avec `naviguer("#...")`, jamais avec `location.hash` : sinon l'iPhone redemande la caméra.
- Nouvelle adresse Internet appelée par l'appli : l'ajouter à la règle de sécurité (Content-Security-Policy) de `index.html`.
- Si une règle change, mettre à jour le texte affiché dans les réglages (`index.html`), les tests et `PROJET.md`.
- Le dépôt et le site sont publics : aucune clé, aucun mot de passe, aucune donnée personnelle.

## Tester

```
pip install playwright pillow && playwright install chromium
./tests/tout.sh
```

- `tests/test_bareme.mjs` et `tests/test_cosmetique.mjs` ne demandent que Node : les lancer après chaque changement du barème.
- Les autres tests ouvrent l'appli dans Chromium avec de faux produits. Si Chromium ne peut pas être installé, le dire et ne pas annoncer que l'affichage est testé.
- Toute correction ajoute un contrôle qui aurait détecté le problème.
- Les tests n'appellent pas Internet. Open Food Facts peut être inaccessible depuis l'environnement de travail : dans ce cas, demander à l'auteur d'essayer sur le site.
- Rien ici ne remplace un essai sur un vrai iPhone, surtout pour la caméra.

## Publier

- **Tout ce qui arrive sur `main` est en ligne quelques minutes plus tard.** Travailler sur une branche et fusionner seulement après l'accord de l'auteur et des tests réussis.
- Terminer chaque message de modification par `[skip netlify]`, y compris celui de la fusion : l'ancien hébergeur a presque épuisé ses crédits.
- Après publication, vérifier sur https://b1b1-ia.github.io/ma-note/?v=N, avec un N nouveau, après une dizaine de minutes.
