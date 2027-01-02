# Ma note alimentaire

## But

Je veux une application qui note les produits alimentaires sur 100, avec une note détaillée et des critères réglables, pour moi et mes proches, afin de choisir facilement de meilleurs produits en faisant les courses.

**Réussi si**, sur 20 produits de mes courses :

- au moins 16 reçoivent une note expliquée en moins de 5 secondes ;
- chaque produit noté sous 60/100 affiche au moins 3 alternatives mieux notées du même rayon.

**Résultat de la version 1 (31/12/2026) : atteint.** 19 produits notés sur 21, en 0,4 s au plus, et au moins 3 alternatives pour les 11 produits sous 60 (après correction pour 5 d'entre eux).

## Pour qui et sur quel appareil

L'auteur et ses proches, sur téléphone (surtout iPhone). Le grand public viendra plus tard.

## Ce que fait la version 1

1. Scanner un code-barres, le taper, ou chercher par nom.
2. Donner une note sur 100 et expliquer chaque point perdu.
3. Proposer jusqu'à 5 alternatives mieux notées quand la note est sous 60.
4. Régler l'importance des critères et activer un mode strict.
5. Garder l'historique sur le téléphone et signaler les rappels de produits.

## Ce qu'elle ne fait pas

- Ni compte, ni publicité, ni mesure d'audience, ni conseil médical.
- Elle ne reprend ni les notes ni le classement de Yuka ou de Que Choisir : le barème est propre au projet.

## Barème

Tout est dans `bareme.js`. Les poids et les limites sont des choix de l'auteur : ils ne viennent d'aucune norme.

| Critère | Points | Base |
|---|---|---|
| Nutrition | 50 | Nutri-Score 2023, recalculé si besoin |
| Additifs et édulcorants | 25 | Signaux de l'EFSA, de l'Anses, de l'OMS, du CIRC et de NutriNet-Santé |
| Ultra-transformation | 20 | Groupe Nova |
| Bio | 5 | Label officiel |

Mots affichés : très bon dès 80, bon dès 60, moyen dès 40, à limiter en dessous.

**Notes limitées**

| Limite | Cas | Pourquoi |
|---|---|---|
| 49 | Additif à risque élevé | Une agence confirme le risque, ou l'additif est retiré en Europe |
| 59 | Boisson ou snack de Nutri-Score C, D ou E | Des chips et un jus d'orange étaient classés « Bon » |
| 59 | Boisson à plus de 5 g de sucres pour 100 ml | Deux jus presque identiques étaient notés 82 et 59 |
| 59 | Aliment à plus de 22,5 g de sucres pour 100 g | Seuil « élevé en sucres » de l'étiquetage britannique |
| 59 | Mode strict : tout produit Nova 4 | Choix de l'utilisateur, jamais imposé |
| 64 | Pur jus bio, non transformé, sans additif | Garde les 5 points du bio au-dessus de 59 |
| 65 | Aliment à plus de 10 g de graisses saturées pour 100 g | Une crème de coco obtenait 75 |

**Exceptions**

- Le lait nature (6 g de sucres au plus) échappe à la limite des boissons : son sucre est naturel.
- Les fruits secs et les aliments bruts (Nova 1) échappent à la limite des 22,5 g de sucres.
- Les huiles, les fruits à coque et leurs purées échappent à la limite des graisses saturées.
- Un produit Nova 3 de Nutri-Score A ou B perd 5 points au lieu de 10, sauf les snacks.
- Un produit Nova 4 perd 10 points au lieu de 20 si la lécithine (E322) en est le seul indice.

**Données manquantes**

- Note affichée si 2 valeurs nutritionnelles sur 7 au plus sont absentes. Les manques sont nommés et la note porte « ≈ ». Si des critères manquent et que la vraie note peut varier, la fiche montre la fourchette (« Entre 17 et 62 »), sans aiguille.
- Au-delà, pas de note : les valeurs connues sont affichées et des fiches proches sont proposées.
- Une boisson en poudre est notée une fois préparée : une portion dans 10 cl d'eau.
- Pas de note pour les poudres de protéines : le Nutri-Score les exclut.

## Alternatives

- Cherchées dans 5 rayons, du plus précis au plus large, d'abord parmi les Nutri-Score A à C, puis D en dernier recours.
- Fiches en français d'abord. Les codes australiens et néo-zélandais (93 et 94) passent après : la base les dit parfois vendus en France.
- Un jus de citron ne remplace jamais un autre jus.

## Fiche produit

- Note sous 60 : les alternatives viennent juste après la note, puis « Comparer » en contour. À partir de 60, « Comparer » reste le bouton principal.
- « Ma note » et « Note de base » ne s'affichent toutes les deux que si elles sont différentes.
- « Confiance dans les données » : vérifications repliées si tout va bien, visibles dès qu'il y a un problème.
- Une note provisoire s'écrit en fourchette partout (17–62) : fiche, historique et comparaison.
- Un produit retiré de l'historique peut être remis pendant 10 secondes avec « Annuler ».

## Style de l'interface

- Inspiré des règles d'Apple pour l'iPhone : police du téléphone, grands titres, listes groupées, barre de menu flottante et translucide.
- Bleu pour tout ce qui se touche, rouge pour effacer. Les couleurs de note ne servent qu'aux notes. Le jaune est réservé au scanner et à « Annuler ».
- Gardés de la première version : le cadran de balance et les quatre couleurs de verdict.

## Comparaison de deux produits (version 2)

- Départ : la fiche d'un produit. Le deuxième se scanne, se cherche par nom ou se prend dans l'historique.
- La comparaison suit « Ma note », avec les réglages de chacun.
- Pas de gagnant à 5 points d'écart ou moins : les fiches sont parfois incomplètes.
- Note provisoire (additifs ou transformation inconnus) : un gagnant seulement s'il garde plus de 5 points d'avance dans le pire des cas.
- Un produit rappelé depuis moins d'un an n'est jamais présenté comme le meilleur choix.
- Un produit sans note se compare seulement sur ses valeurs pour 100 g.

## Cosmétiques (version 2)

Barème séparé dans `cosmetique.js`, sans réglage personnel. 100 points = 60 (ingrédients préoccupants) + 40 (allergies). Les points sont des choix de l'auteur, pas une règle scientifique.

| Niveau | Perte | Base |
|---|---|---|
| Interdit en Europe | 60, note limitée à 24 | Annexe II du règlement 1223/2009 |
| Très préoccupant | 40, puis 10 par ingrédient suivant, note limitée à 49 | Perturbateur hormonal reconnu par l'Europe (liste I), ou présent sur les listes II et III |
| Préoccupant | 20 | Sur une seule des listes II ou III ; dioxyde de titane pour la bouche ou les lèvres |
| À surveiller | 8 | Liste de 28 substances à examiner, Commission européenne, 2019 |
| Très allergisant | 25 | Conservateurs et colorants à fort risque d'allergie |
| Parfum et chaque allergène parfumé | 5, ou 3 si le produit se rince ; 30 au plus, ou 15 | Annexe III, seuil de 0,001 % |

- Le fluor ne retire rien (recommandé par la Haute Autorité de santé contre les caries). L'acide salicylique retire 8 points, alors que le comité scientifique européen l'a jugé sûr en 2023 aux doses autorisées.
- Rinçage inconnu : note en fourchette et question « Ce produit se rince-t-il ? ». La réponse est gardée dans l'historique.
- Pas de note avec moins de 3 ingrédients, ni pour une lessive ou un complément alimentaire.
- Liste mal découpée dans la base : les ingrédients sont cherchés dans tout le texte et la note porte « ≈ ».
- Ingrédients absents de la fiche, mais photo de la liste disponible : Open Beauty Facts lit la photo. Note affichée avec « ≈ » seulement si au moins 8 ingrédients et 80 % des mots sont reconnus.
- Sinon, ou si le produit est absent de la base : l'utilisateur ajoute la liste de son emballage (lecture de texte de l'iPhone, ou clavier). Elle reste dans son téléphone et passe avant la photo.
- « Ce qu'il contient » : chaque ingrédient rangé selon son rôle principal. `inci.json` contient environ 22 700 noms, tirés d'une copie de CosIng publiée par Open Beauty Facts, complétée à la main pour une soixantaine de noms courants.
- Un aliment et un cosmétique ne se comparent pas.
- L'appli reconnaît seule le type : Open Food Facts renvoie vers Open Beauty Facts. La recherche par nom demande « Aliments » ou « Cosmétiques ».

**Limites connues :** environ un tiers des fiches françaises ont leurs ingrédients (68 des 100 plus scannées). L'emballage ne dit pas les quantités : la note signale des ingrédients, pas un danger prouvé. Les listes officielles changent : les relire une fois par an (dernière lecture : 31/12/2026).

**Sources :** [règlement 1223/2009](https://eur-lex.europa.eu/eli/reg/2009/1223/2026-05-18/fra), CosIng, [listes de perturbateurs endocriniens](https://edlists.org/the-ed-lists), avis du comité scientifique européen (CSSC).

## Carte « Protéines »

Une information à côté de la note. Elle ne change jamais la note : le Nutri-Score compte déjà les protéines.

- **Règle :** règlement européen 1924/2006. « Source de protéines » à partir de 12 % des calories, « riche » à partir de 20 %.
- **Badge « Riche en protéines »** au-dessus du compteur, à partir de 20 % des calories et de 3 g pour 100 g. Il s'affiche aussi sans compteur, pour les poudres de protéines. Il donne aussi les grammes pour 100 g. Noir et jaune, jamais vert ni rouge, car il ne dit pas que le produit est bon.
- **« Vraiment protéiné ? »** s'affiche si le nom ou les mentions de la fiche promettent des protéines (ou pour la marque HiPRO). La carte montre alors aussi les sucres, l'ultra-transformation et les additifs.
- **« Très sucré » :** plus de 22,5 g de sucres pour 100 g, ou 11,25 g pour 100 ml de boisson (seuil « élevé » britannique, NHS).
- **Pas de carte** sans promesse si les protéines font moins de 12 % des calories ou moins de 3 g pour 100 g (une salade, par exemple), ni pour les aliments pour bébé et les épices.
- **Pas de verdict** si les valeurs manquent ou se contredisent.
- Écartés : objectif personnel par jour, note pour les poudres de protéines.

## Choix techniques, en mots simples

| Choix | Raison | Limite connue |
|---|---|---|
| Site web simple, sans outil de construction | Gratuit, rien à installer | Pas dans l'App Store |
| GitHub Pages | Gratuit, publié depuis `main` | Le navigateur garde l'ancienne version environ 10 minutes |
| Données Open Food Facts | Base ouverte et gratuite | Fiches parfois vides ou fausses |
| Moyennes Ciqual, rappels RappelConso | Sources officielles françaises | Rapprochement avec Ciqual approximatif |
| Historique dans le téléphone | Aucune donnée personnelle envoyée | Safari et l'application installée ont chacun le leur |
| Photos de secours sur le miroir d'Open Food Facts chez Amazon | Le serveur principal tombe souvent en panne | Mis à jour une fois par mois |
| Lecteur de codes-barres fourni avec l'appli | Safari n'en a pas | Environ une seconde au premier scan |

**Caméra de l'iPhone.** Dans une appli de l'écran d'accueil, l'iPhone retire l'autorisation dès que l'adresse change (bug WebKit 215884). L'appli change donc d'écran sans toucher à l'adresse et met la caméra en pause entre deux scans. Une demande par ouverture reste inévitable.

## Risques et hypothèses

- La note dépend de fiches remplies par des bénévoles : elle aide à choisir, sans être une vérité médicale.
- Le classement des additifs s'appuie sur des avis qui évoluent.
- La recherche avancée d'Open Food Facts (`api/v2/search`) est réservée aux utilisateurs connectés : ne pas la contourner.

## Journal

**Étape en cours :** version 2, cosmétiques, comparaison de deux produits, fiche produit plus claire, design général et style inspiré d'Apple en ligne depuis le 31/12/2026.

**Décisions validées**

- 30/12/2026 : vision, périmètre, poids 50 / 25 / 20 / 5, note de base et note personnalisée, mode strict au choix.
- 31/12/2026 : cinq niveaux d'additifs, limites et exceptions ci-dessus, passage à GitHub Pages, affichage en kcal, icône en tablette de chocolat.
- 31/12/2026 : version 1 validée, suite du projet dans Claude Code.
- 31/12/2026 : première fonction de la version 2 : comparer deux produits, car les notes existent déjà et la question se pose en rayon. Maquette validée.
- 31/12/2026 : pas de gagnant à 5 points d'écart ou moins, et comparaison selon « Ma note ».
- 31/12/2026 : logique de la comparaison validée, avec la règle des notes provisoires.
- 31/12/2026 : le deuxième produit comparé entre dans l'historique. Les comparaisons elles-mêmes ne sont pas gardées.
- 31/12/2026 : comparaison mise en ligne. L'auteur confirme qu'elle fonctionne dans l'appli sur son iPhone.
- 31/12/2026 : fiche produit plus claire, maquette validée : fourchette sans aiguille pour une note provisoire, alternatives avant « Comparer », double note seulement si elle diffère. Mise en ligne et vérifiée sur le site avec quatre vrais produits, pas encore sur un vrai iPhone.
- 31/12/2026 : design général revu : historique par jour, retrait annulable, fourchette partout, textes longs repliés, noms et marques nettoyés, menu lisible avec un texte à 200 %. Mis en ligne et vérifié sur le site avec trois vrais produits, pas encore sur un vrai iPhone.
- 31/12/2026 : à la demande de l'auteur, style inspiré d'Apple. La police Bricolage est retirée. Mis en ligne et vérifié sur le site avec de vrais produits, pas encore sur un vrai iPhone.
- 31/12/2026 : cosmétiques : barème, puis maquette validés (voir « Cosmétiques »). Calcul et écrans codés et testés sur une branche, essayés avec de vraies fiches dans un navigateur d'ordinateur, pas sur un iPhone. Sur 400 vraies fiches : 375 notées, dont 300 à 75 ou plus et 17 sous 50 ; 76 en fourchette et 34 estimées. Mise en ligne validée par l'auteur le 31/12/2026.
- 01/01/2027 : cosmétiques mieux renseignés : photos d'ingrédients lues, liste ajoutée par l'utilisateur, rôle des ingrédients. Mesure sur 300 fiches françaises sans texte mais avec photo : 107 deviennent notées. Sur 162 produits dont la vraie liste est connue, 142 notes lues tombent à 5 points près, 6 sont trop hautes et 14 trop basses. Réglages choisis sur ce même échantillon : le résultat réel peut être un peu moins bon. Bases écartées : INCI API, The Beauty API et autres services payants (clé secrète impossible dans un site public, qualité non vérifiable) ; recherche en direct de CosIng (clé interne, conditions de réutilisation inconnues). Mise en ligne validée par l'auteur le 01/01/2027, pas encore essayé sur un vrai iPhone.
- 02/01/2027 : carte « Protéines » et contrôle « Vraiment protéiné ? », maquette validée par l'auteur. Testée, et essayée avec 14 vrais produits dans un navigateur d'ordinateur, pas sur un iPhone. Mise en ligne validée par l'auteur le 02/01/2027.
- 02/01/2027 : badge « Riche en protéines » au-dessus du compteur, demandé par l'auteur. Mise en ligne validée le 02/01/2027, pas encore essayé sur un vrai iPhone.
- 02/01/2027 : l'auteur ne voyait pas le badge sur son iPhone. Il manquait sur les produits sans note, comme la whey : corrigé et mise en ligne validée. Cause exacte sur son téléphone à confirmer (ancienne version gardée en mémoire possible).
- 02/01/2027 : badge protéines redessiné à la demande de l'auteur : pastille jaune, haltère et grammes pour 100 g. Mise en ligne validée, pas encore essayé sur un vrai iPhone.

**Points ouverts**

- Essayer « Scanner du texte » de l'iPhone dans le cadre des ingrédients : jamais essayé sur un vrai téléphone.
- Confirmer sur un vrai iPhone que la caméra ne demande qu'une autorisation par ouverture.
- Faire essayer l'appli à un proche, sans explication.
- Fiche produit, relevé à l'avis d'interface et pas encore traité : ouvrir sans réseau un produit déjà scanné.
- Affichage d'une vraie alerte de rappel : testé seulement avec de fausses données.


**Idées pour la version 2** : alternatives plus riches en protéines et bien notées, protéines pour 100 kcal dans la comparaison, envoyer à Open Beauty Facts les listes ajoutées (demande un compte), alertes européennes Safety Gate, allergènes, App Store, disponibilité par magasin, profils multiples, statistiques.

**Prochaine action :** essayer les cosmétiques et l'appli sur l'iPhone, la faire essayer à un proche, puis choisir la fonction suivante.

**À retenir pour la suite :** essayer sur un vrai iPhone dès le premier échantillon, et noter de vrais produits le plus tôt possible.
