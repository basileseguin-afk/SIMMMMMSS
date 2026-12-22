# Journal des modifications

Ce fichier retrace **chaque commit** : ce qui a changé et sur quels fichiers.
Le plus récent est en haut.

---

## 2026-12-22 — Prompt 64 : évolution 55, un résultat affiché en vert doit être vrai

Un essai fait comme un débutant, sur une unité neuve, a trouvé des résultats
faux ou trompeurs que rien ne signalait. Le calcul du jour et de la période
des deux unités fictives reste celui de la base, à l'octet ; une sauvegarde
d'avant donne le même résultat qu'avant ; le format de la sauvegarde ne change
pas. `v2/` et les jumeaux ne changent pas.

- **(a) Une unité neuve ne subit pas les mises à niveau des anciennes**
  (`ateliers.js`, `sim.js`) : elle naît avec toutes ses marques (dont
  « cf-depart », nouvelle) ; une unité qui porte « sans-qr-dl » n'a ni Robot
  ni armement d'avant à reprendre. Tests : `unite-neuve-browser` (nouveau) ;
  six tests retirent les marques pour jouer une sauvegarde d'avant.
- **(b) Ouvrir l'outil n'écrit rien** (`ateliers.js`, `sim.js`) :
  l'effectif calculé s'écrit une fois, à la fin du démarrage, s'il a changé.
  Tests : `ouvrir-sans-ecrire-browser` (nouveau).
- **(c) Les heures sup sont permises dans une unité neuve** (`sim.js`,
  `stockage.js`) : cochées, plafond 3 h ; une sauvegarde sans elles se relit
  décochée. Tests : `heures-sup-neuve-browser` (nouveau), `heures-sup-browser`.
- **(d) Une commande jamais finie bloque** (`avis.js`,
  `controles-constats.js`, `controles-page.css`, `synthese-vue.js`,
  `index.html`) : « Bloquant » dans « Contrôles » (remplace le niveau de
  l'évolution 54 c), la phrase du niveau, la case des heures sup de la
  Synthèse, « s'arrête à la fin du poste, avant d'être finie ». Tests :
  `heures-sup-neuve-browser`, `jamais-finies.test`, `controles-constats.test` ;
  les mots dans huit tests.
- **(e) Un nom de compagnie avec un espace** (`moteur/production.js`,
  `compagnies.js`, `sim.js`, `synthese-vue.js`) : « EST JET » sans vol ne
  fait plus tout arrêter ; la Synthèse dit un calcul arrêté et mène à
  « Contrôles ». Tests : `compagnie-espace.test`, `compagnie-espace-browser`
  (nouveaux).
- **(f) Des repas du fichier ne disparaissent plus en silence**
  (`compagnies.js`, `compagnies-gestes.js`, `ateliers.js`, `sim.js`,
  `controles-constats.js`) : un point par compagnie, « C'est voulu » ;
  « Retirées du programme » ne range que ce que l'utilisateur a retiré.
  Tests : `classes-non-cochees.test`, `classes-non-cochees-browser`
  (nouveaux), `dernieres-pages-charte-browser`.
- **(g) « Constant (saisi) » dit qu'il ne compte aucun temps**
  (`services-page.js`, `fiche-equipe.js`, `services-page.css`,
  `synthese-vue.js`) : à côté du choix, dans l'aide, et « — » dans la
  Synthèse. Tests : `effectif-constant-browser` (nouveau),
  `synthese-charte-browser`.
- **(h) Un handling 24 h/24 n'a pas d'horaire de fin**
  (`moteur/reponses.js`, `synthese-vue.js`) : sans créneaux, ni dépassement
  ni « horaire » ; il coince encore s'il met un vol en retard. Tests :
  `handling-24h-horaire.test`, `handling-24h-horaire-browser` (nouveaux).
- **(i) Un nombre tapé est le nombre enregistré** (`nombres.js`, nouveau,
  `index.html`) : « 0,2 » et « 0.2 » donnent 0,2 dans toutes les langues,
  tapés ou collés ; l'illisible est refusé sous le champ ; une flèche, une
  heure juste dans un champ en heures. Tests : `nombres.test`,
  `nombres-browser` (nouveaux).
- **(j) Un refus reste affiché** (`refus.js`, nouveau, `visuel.css`,
  `index.html`) : jusqu'à ce qu'on le ferme, ou qu'une saisie au même endroit
  le remplace ; une confirmation part seule. Tests : `refus.test`,
  `refus-browser` (nouveaux), `notifications-browser`.
- **(k) Les documents** : `docs/decisions.md` (une ligne par règle, de (a) à
  (j) ; le niveau de l'évolution 54 c remplacé), `docs/CAHIER_DES_CHARGES.md`
  (évolution 55), `docs/BANC_ESSAI.md` (« Une commande qui ne vole pas ce
  jour-là »), `README.md` (les tests).
- **Trouvé par la batterie : deux saisies rapides d'un même champ ne se
  perdent plus** (`ateliers.js`) : une saisie d'une équipe s'applique un
  instant après son « change », et chaque changement remplace l'état des
  équipes ; une seconde saisie arrivée avant que la première ne soit
  appliquée changeait l'état d'avant et se perdait. L'équipe se cherche
  maintenant quand la saisie s'applique. Un défaut d'avant : la base
  échouait autant, sur une machine chargée. Tests : `saisies-rapides-browser`
  (nouveau) ; `molette-browser` lit la valeur posée au lieu de la valeur à
  l'instant de la flèche.

---

## 2026-12-22 — Prompt 63 : évolution 54, cinq défauts trompeurs

Cinq défauts trouvés par un audit : ce que l'outil montrait laissait croire
autre chose que ce qu'il calcule. Aucun calcul ne change : le résultat du
jour et la période des deux unités fictives restent ceux de la base, à
l'octet. Le format de la sauvegarde ne change pas ; le bilan de la période
gagne `commandesJamaisFinies`, seulement quand il y a une commande jamais
finie. `v2/` et les jumeaux ne changent pas.

- **(a) La molette ne change plus un nombre** (`molette.js`, nouveau,
  `index.html`) : le temps d'un événement de la molette, le champ numérique
  qui a le clavier passe en lecture seule, et la page défile ; les flèches
  marchent comme avant. Tests : `molette.test`, `molette-browser` (nouveaux).
- **(b) Un mois passé dit les jours qui lui manquent** (`mois-appris.js`,
  `calage-page.js`, `controles-constats.js`, `index.html`) : chaque jour sans vols et sans
  heures, dans l'état du mois, son panneau et un point « À corriger » de
  « Contrôles ». Tests : `calage-jours-manquants-browser` (nouveau),
  `mois-appris.test`, `calage-page.test`, `controles-constats.test` ;
  `calage-page-browser`, `calage-groupe-browser`, `calage-controles-browser`
  (l'unité fictive a des jours manquants).
- **(c) Une commande jamais finie se voit** (`moteur/reponses.js`,
  `moteur/periode.js`, `periode-lecture.js`, `periode-vues.js`,
  `periode-graphiques.js`, `periode.css`, `synthese-vue.js`, `avis.js`,
  `controles-constats.js`, `sim.js`, les mots d'`ateliers.js`,
  `direct-scene.js`, `resultats-vue.js`, `echanges-reponses.js`,
  `outils/vocabulaire-regles.cjs`, `mots/`) : à part des retards, dans
  « Période » (quatrième chiffre, losange vide), la Synthèse (« N jamais
  chargés ») et « Contrôles » (un point « À corriger » par équipe) ; « jamais
  finie », « jamais chargé », « jamais prêt » partout. Tests :
  `jamais-finies.test`, `jamais-finies-browser` (nouveaux) ; les mots dans
  dix tests et `tests/lire-base.attendu.json` ; l'unité variée de
  « Période » (le samedi) dans cinq.
- **(d) Les heures sup sont « indicatives »** (`synthese-vue.js`,
  `synthese-vue.css`, `periode-vues.js`, `periode-vue.js`, `periode.css`,
  `comparer-vue.js`, `visuel.css`, `sim.js`, `index.html`) : le mot à
  côté d'un total, dans l'encre secondaire ; le « ? » dit pourquoi. Tests :
  `heures-sup-indicatives.test`, `heures-sup-indicatives-browser` (nouveaux) ;
  l'en-tête « Heures sup indicatif » des tableaux de « Période ».
- **(e) Un robot dit ce que règle son débit, et ce que règlent ses temps**
  (`robot-temps.js`, nouveau, `services-page.js`, `services-page.css`,
  `commandes-recap.js`, `commande-fiche.js`, `index.html`) : l'onglet
  « Temps par vol » d'un service où ne travaillent que des robots, une
  rangée par commande, « La ligne : combien de temps » (plateaux par vol,
  débit, durée d'un vol) et « Autour : combien de personnes » (« Temps par
  vol des personnes, en heures ») ; les mêmes mots dans le récap des temps
  et la fiche d'une commande. Tests : `robot-temps.test`,
  `robot-temps-browser`, `robot-temps-fictif` (nouveaux).
- **(f) Les documents** : `docs/decisions.md` (une ligne par règle, de (a)
  à (e), l'exception à l'évolution 22 b), `docs/CAHIER_DES_CHARGES.md`
  (évolution 54), `README.md` (l'exception, les tests).

---

## 2026-12-21 — Prompt 62 : évolution 53, deux restes : la perte après une restauration, le « ? » de « Fichiers »

Dans un seul onglet, juste après « Restaurer un fichier », le bandeau des
autres onglets pouvait s'afficher, et les réglages suivants n'étaient plus
enregistrés. Le « ? » de « Fichiers » faisait 395 mots. Aucun calcul ne
change : le résultat du jour et la période des deux unités fictives restent
ceux de la base, à l'octet. Le format de la sauvegarde ne change pas. `v2/`
et les jumeaux ne changent pas.

- **(a) Après une restauration, un seul onglet n'affiche plus le bandeau et
  enregistre** (`stockage.js`, `index.html`) : le document rechargé recevait
  les événements `storage` des écritures du document d'avant, et le garde
  des onglets les prenait pour un autre onglet (l'écouteur de `storage`,
  `g.signaler()`). Un événement fait maintenant relire la révision
  enregistrée : changée, le bandeau ; la même, rien ; une donnée sans
  révision avertit au bout d'une seconde (`ATTENTE_REVISION`). La remise à
  zéro et la page de secours, qui rechargent aussi, sont couvertes ; deux
  onglets gardent le bandeau (correction 14). Tests :
  `restaurer-un-onglet-browser` (nouveau, 20 restaurations et 4 remises à
  zéro : la base échoue 15 et 3 fois, la tête jamais),
  `plusieurs-onglets.test` (quatre tests de plus). Le banc d'essai
  (`docs/BANC_ESSAI.md`, § 11) dit la cause et l'essai.
- **(b) Le « ? » de « Fichiers » en 150 mots** (`index.html`) : à quoi sert
  chacun des quatre boutons, les classeurs Excel, l'avertissement sur le plan
  réel ; le reste (où vivent les données, la restauration, le site et le
  fichier local, ce que le calcul ne sait pas faire, les limites connues)
  passe dans `docs/TRACER_L_UNITE.md`, section 9. Tests :
  `dernieres-pages-charte-browser` (le « ? » en 150 mots, ses phrases),
  `fichiers-page-browser`, `menu-browser`.
- **(c) Les documents** : `docs/decisions.md` (une ligne pour (a)),
  `docs/CAHIER_DES_CHARGES.md` (évolution 53), `README.md`.

---

## 2026-12-21 — Prompt 61 : évolution 52, l'heure où les repas doivent être prêts, et un shift sans lot dans le Planning

« Repas prêts combien de minutes avant le départ ? » va jusqu'à 12 heures,
vaut aussi pour les vols d'un handling 24 h/24, et une compagnie peut avoir
le sien. Le calcul change en 24 h/24 seulement, pour un vol dont la tournée
demandait moins que le délai ; dans l'ordre des départs, sans délai de
compagnie, le résultat est celui d'avant, à l'octet. Une clé facultative de
plus dans `ory-ateliers-v1`. `v2/` et les jumeaux ne changent pas.

- **(a) Le délai des Réglages vaut pour tous les vols, jusqu'à 12 heures**
  (`index.html`, `sim.js`, `horaires-vols.js`, `moteur/journee.js`,
  `moteur/production.js`) : de 10 à 720 minutes (120 au plus avant) ; avec
  un handling 24 h/24, l'échéance d'un vol chargé est la plus tôt de celle
  de sa tournée et du départ moins le délai (`echeances24h`) ; les tournées
  gardent leurs heures. Tests : `delai-repas-prets.test`,
  `delai-repas-prets-browser` (nouveaux) ; `handling-24h.test` (l'escale
  courte d'EST, 09:20 → 09:15), `horaires-vols.test`, `journee.test`.
- **(b) Le délai d'une compagnie** (`commandes-page.js`, `commandes-page.css`,
  `compagnies.js`, `compagnies-gestes.js`, `ateliers.js`, `sim.js`,
  `reglages-page.css`, `moteur/production.js`, `moteur/journee.js`,
  `outils/simuler-periode.cjs`, `index.html`) : le champ du panneau d'une
  compagnie, de 0 à 720 minutes, vide comme les Réglages ; la table
  `delaisCompagnies`, à côté du délai commun, lue partout où il l'est ; la
  ligne de « Réglages › Horaires des vols » et son lien vers « Commandes ».
  Tests : `delai-compagnie.test`, `delai-compagnie-browser` (nouveaux).
- **(c) Un shift sans lot reste à côté de son robot** (`planning-ensemble.js`,
  `planning-vue.js`, `index.html`) : sous les autres shifts du même robot,
  avec « sans lot ce jour » ; « Sans lot ce jour (n) » ne le compte plus.
  Tests : `planning-shift-sans-lot.test`, `planning-shift-sans-lot-browser`,
  l'unité `robot-deux-shifts-fictif` (nouveaux).
- **(d) Les documents** : `docs/decisions.md` (trois lignes, une par règle),
  `docs/CAHIER_DES_CHARGES.md` (évolution 52), `README.md` ; le banc
  d'essai (`docs/BANC_ESSAI.md`) a suivi le code, en (a) et (b).

---

## 2026-12-21 — Prompt 60 : évolution 51, le robot à shifts, la passation après l'usage

Le chef de projet a essayé un robot à deux shifts : deux règles de
l'évolution 47 n'étaient pas celles du terrain. Le calcul change, mais
seulement pour une équipe Robot qui a plusieurs shifts : sans robot à shifts,
le résultat du jour et la période des deux unités fictives restent ceux de la
base, à l'octet. Le format de sauvegarde ne change pas. `v2/` et les jumeaux
ne changent pas.

- **(a) Un shift ne commence pas un vol qu'il ne finirait pas dans sa
  présence** (`moteur/production.js`, `unVol`, `suivantQuiLePrend`) : avant
  ses heures sup, quand un shift suivant peut le prendre (un rang plus grand,
  son minimum, ni parti ni passé, arrivé au plus tard à la fin de cette
  présence, et qui le finirait dans la sienne), il laisse la ligne comme à une
  passation, et elle attend ce shift ; le vol peut finir plus tard, du temps
  de l'attendre (décision du 21/12). Sinon, et en heures sup, comme avant.
  Tests : `robot-shifts-passation.test` (nouveau).
- **(b) Un shift calculé vient tous les jours** (`figerLeShift`) : au moins
  le minimum de son équipe, même sans vol ; libre de son arrivée s'il n'a
  jamais tenu la ligne, il aide. Un shift saisi garde son nombre ; la
  première équipe du groupe, comme avant. Tests : `robot-shifts-passation.test`.
- **(c) Les pages lisent le calcul**, sans code nouveau : la fiche du Robot,
  le Planning (« Reprise par Robot · soir à … ») et la Synthèse ; un shift
  sans vol montre son minimum et son aide, jamais « 0 pers. ». Test :
  `robot-shifts-passation-browser` (nouveau).
- **(d) Trois restes du PROMPT 59** (`ateliers.js`, `services-page.css`) :
  « son code » dans le tableau par compagnie de la plonge ; « Compagnies
  chargées » sur la largeur de la fiche du handling ; la ligne de
  `docs/decisions.md` sur les réglages du dessin dit où est passé « Poste de
  travail, dans la vue en direct ». Test : `handling-compagnies-browser`
  (nouveau).
- **(e) Les documents** : `docs/decisions.md` (deux lignes, et les phrases de
  l'évolution 47 qu'elles remplacent, marquées sans être effacées),
  `docs/CAHIER_DES_CHARGES.md` (évolution 51, M31), `docs/BANC_ESSAI.md`
  (§ 2, le robot à shifts), `README.md`.

---

## 2026-12-18 — Prompt 59 : évolution 50, la fiche du handling

La suite de l'audit des champs : la fiche d'une équipe de handling se range
en trois onglets, et aucun de ses tableaux ne passe 7 colonnes. Aucun calcul
ne change : le résultat du jour et la période des deux unités fictives
restent ceux de la base, à l'octet, le handling dans l'ordre des départs et
24 h/24. Le format de sauvegarde ne change pas ; une sauvegarde d'avant agit
comme avant ; les classeurs ne changent pas. `moteur/`, `v2/` et les jumeaux
ne changent pas.

- **(a) Trois onglets** (`fiche-handling.js`, nouveau ; `ateliers.js`,
  `services-page.js`, `services-page.css`, `controles-page.js`, `index.html`) :
  « Chargement », « Temps par compagnie », « Réglages avancés » ; l'onglet
  choisi vaut pour la visite ; un lien vers un champ ouvre son onglet ;
  « Comment il charge » remplace la case, sur la même clé `handling24h`.
  Tests : `fiche-handling.test`, `fiche-handling-browser` (nouveaux),
  `nav.cjs` (`montrer`), et les tests du handling qui passent par ces champs.
- **(b) « Durée d'une vacation »** en 24 h/24 (`fiche-handling.js`,
  `ateliers.js`, `services-page.js`) : la présence de l'équipe, en heures et
  minutes, dans « Camions et chauffeurs », la même clé ; « Avec les pauses
  des Réglages · changer » ; ce que fait un handling sans pauses, en une
  phrase derrière le « ? ».
- **(c) « Temps par compagnie »** (`ateliers.js`, `grilleHandling`) : deux
  vues de 7 colonnes en 24 h/24, « Chargement » et « Déchargement et quai »,
  les lignes « ↳ en VL » et « ↳ par vol en plus » sous une compagnie ;
  « Chauff. » part ; une vue de 7 colonnes dans l'ordre des départs. Tests :
  `fiche-handling-browser`, `handling-vagues-browser`,
  `handling-sans-chargement-browser`.
- **(d) « Vérifications au plus »** (`ateliers.js`) : seulement avec une
  valeur de la sauvegarde, avec « revenir à la valeur par défaut ».
- **(e) Rien de coupé** (`fiche-equipe.js`, `services-page.css`) : une liste
  de la fiche d'une équipe montre son choix en entier ; l'exemple de « ⚡ »
  cite la compagnie qui a le plus de vols ce jour-là (`ateliers.js`). Tests :
  `listes-equipe-browser` (nouveau), `fiche-equipe.test`, `condition-browser`.
- **(f) Les documents** : `docs/decisions.md` (quatre lignes),
  `docs/CAHIER_DES_CHARGES.md` (évolution 50), `README.md`, ce journal.

---

## 2026-12-18 — Prompt 58 : évolution 49, la fiche d'une équipe et la fiche d'un service allégées

L'audit des champs, sur la maquette validée par le chef de projet : les deux
fiches de « Services et équipes » s'allègent sans perdre un réglage utile.
Aucun calcul ne change : le résultat du jour et la période des deux unités
fictives restent ceux de la base, à l'octet. Le format de sauvegarde ne
change pas (aucune clé ne disparaît ni ne change de nom) ; une sauvegarde
d'avant agit comme avant. `moteur/`, `v2/` et les jumeaux ne changent pas.

- **(a) Un champ d'exception ne se montre qu'au besoin** (`fiche-equipe.js`,
  nouveau ; `services-page.js`, `services-page.css`) : la présence, les
  pauses et l'ordre des lots d'une équipe ne se montrent que si elle a sa
  propre valeur ; sinon « Différent des Réglages pour cette équipe : + sa
  présence · + ses pauses · + l'ordre de ses lots ». Un lien montre le champ
  sans rien changer, jusqu'à la fin de la visite ; « revenir aux Réglages »
  efface la valeur propre, notification avec « Annuler ». Tests :
  `fiche-equipe.test`, `fiche-equipe-browser` (nouveaux), `services-page-browser`,
  `dernieres-pages-charte-browser`, `nav.cjs`.
- **(b) Les champs du banc d'essai** (`fiche-equipe.js`, `services-page.js`,
  `ateliers.js`) : la présence au contrat d'une équipe et celle de
  l'encadrement ne se montrent que si la sauvegarde leur donne une valeur,
  avec « revenir aux Réglages » ; la présence de l'encadrement sans valeur
  propre : « Leur présence : comme les équipes · 8 h · changer ». Tests :
  `fiche-equipe-browser`, `calage-browser`, `defilement-browser`.
- **(c) Un nombre de personnes, une ligne** (`fiche-equipe.js`,
  `services-page.js`, `services-page.css`) : « Personnes », la liste
  d'« Effectif » (mêmes choix, mêmes clés) et le nombre à côté, un champ
  s'il est saisi, « calculé » sans cadre s'il est calculé ; l'aide d'« Effectif
  de ses équipes », « Postes de travail », « Minimum pour tourner »,
  « Personnes sur la journée », une phrase chacun. Tests : `fiche-equipe-browser`.
- **(d) Le lavage se règle dans la fiche du service** (`ateliers.js`,
  `services-page.js`, `controles-page.js`, `fiche-equipe.js`) : « Comment se
  compte le lavage ? », onglet « Équipes » du service de lavage, écrit
  `parVol` dans chaque équipe de lavage en un geste ; une sauvegarde
  mélangée : « les deux : à choisir », et le bouton du point de « Contrôles »
  y mène ; la fiche d'une équipe de plonge : « Lavage : par vol · se règle
  dans la fiche du service → ». Tests : `lavage-service-browser` (nouveau),
  `plonge-vol-browser`, `plonge-equipes-browser`, `jouent-browser`,
  `captures-evolution-19-browser`.
- **(e) Les mots** (`ateliers.js`, `fiche-equipe.js`, `services-page.css`,
  `index.html`) : « h sur la journée » ; l'aide d'« Emporte du matériel
  propre » ; « Ce service… » se lit en entier ; l'aria-label « Repas prêts
  combien de minutes avant le départ ? (en minutes) » ; « ⚡ » propose la
  compagnie qui a le plus de vols ce jour-là. Tests : `fiches-mots-browser`,
  `fiches-budget-browser` (nouveaux), `fiche-equipe.test`.
- **(f) Documents** : `decisions.md` (cinq lignes), `CAHIER_DES_CHARGES.md`
  (évolution 49), `README.md`.

---

## 2026-12-17 — Prompt 57 : évolution 48, les petits restes

Ce que les RAPPORTS 46c et 56.1 ont laissé, et les réponses du maître
d'œuvre à leurs questions. Aucun calcul ne change ; le format de sauvegarde
non plus ; `moteur/`, `v2/` et les jumeaux ne changent pas.

- **(a) Un test qui échouait 2 fois sur 100** (`tests/export-fictif.cjs`) :
  la marque des prix fictifs est ancrée (`\d\.77(?!\d)|\d\.33(?!\d)`) et
  ne prend plus les millisecondes de l'heure de l'import (« …:23.774Z »).
  Tests : `vols-enregistres` (les 1 000 millisecondes ; chaque prix et chaque
  montant de l'export fictif encore trouvé).
- **(b) Le nom d'un shift fait 30 caractères au plus** (`shifts.js`,
  `fiche-robot.js`, `robots-reunir.js`, `services-page.css`) : le champ n'en
  prend pas plus ; à la réunion de « Contrôles », un nom tiré d'une équipe qui
  en ferait plus prend le nom par défaut de son heure ; un nom plus long d'une
  sauvegarde d'avant se lit tel quel et ne se raccourcit que si l'utilisateur
  le change. « Ses shifts » gagne la place d'un nom de 30 caractères (4 px de
  côté par case, « Ce jour-là » à 6 em). Tests : `shifts`, `robots-reunir`,
  `robot-shifts-fiche-browser`.
- **(c) Les mots et les liens** (`visuel.css`, `synthese-vue.js`, `sim.js`,
  `ateliers.js`) : le lien du fil d'Ariane est souligné, dans les deux
  thèmes ; « Détails › Vols », handling partiel : « Vols chargés à l'heure 2
  sur 4 ; 12 vols sans handling » ; deux refus disent quoi faire (« Refusé :
  ajoutez d'abord une autre équipe à ce service. », « Refusé : présence en
  HH:MM ou en minutes, de 00:30 à 24:00. »). Tests : `synthese-vue`,
  `petits-mots-browser`, `notifications-courtes`.
- **(d) Documents** : `decisions.md` (la barre « Journée de vols » sur une
  ligne quand la place le permet ; la parenthèse de la ligne du 2026-12-11
  retirée ; une ligne pour (b), une pour (c)), `CAHIER_DES_CHARGES.md` (la
  section « Les petits restes »), `README.md`.

---

## 2026-12-16 — Retouche 56.1 : le robot à shifts, rien de coupé

Trois défauts vus sur une unité plus chargée que les unités fictives, et les
réponses aux questions du RAPPORT 56. Aucun calcul ne change ; le format de
sauvegarde non plus ; `moteur/`, `v2/` et les jumeaux ne changent pas.

- **(a) Le nom par défaut d'un shift suit son heure, pas son jour**
  (`shifts.js`, `nomParDefaut`) : de 04:00 à 11:59 « Matin », de 12:00 à
  19:59 « Après-midi », sinon « Nuit ». Deux équipes la veille, à 06:00 et à
  13:30, réunies : « Matin » et « Après-midi ». Tests : `shifts`,
  `robots-reunir`.
- **(b) « Ses shifts » tient dans la fiche du Robot** (`fiche-robot.js`,
  `services-page.css`) : à 1 366 × 768, le tableau tient dans sa carte, sans
  défilement de côté ; les choix « Personnes » ont la même largeur, celui de
  la première rangée dit « comme le service », « calculé », « saisi », la
  phrase entière de chaque choix dans l'aide du champ ; un nombre tient sur
  trois chiffres ; « Ce jour-là » va à la ligne entre ses morceaux, jamais au
  milieu d'une heure. Tests : `robot-shifts-fiche-browser` (nouveau),
  `robot-calcule-browser` (le libellé court, la phrase en infobulle).
- **(c) La légende du Planning va à la ligne** (`planning-vue.css`,
  `planning-vue.js`) entre ses entrées, sans défiler : chaque mot se lit.
  Tests : `planning-legende-browser` (nouveau).
- **(d) Documents** : `decisions.md` (la ligne du 2026-11-23 : « sauf les
  personnes d'un shift du robot (décision du 2026-12-16) »),
  `FORMATS_EXCEL.md` (le classeur des équipes porte le premier shift d'une
  équipe Robot, les suivants restent dans la sauvegarde),
  `CAHIER_DES_CHARGES.md` (la section « Le robot à shifts », la page Planning).

---

## 2026-12-15 — Prompt 56 : évolution 47, le robot à shifts

Une seule équipe Robot, avec ses shifts ; la ligne prend les commandes à la
suite et ne s'arrête pas à la passation ; le temps libre de ses personnes aide
les autres services, et le calcul de ces services compte sur cette aide
(`CAHIER_DES_CHARGES.md` M31). Sans robot à shifts, la journée est celle
d'avant, à l'octet, y compris deux équipes de robot non réunies (leur relais,
M27). `v2/` et les jumeaux ne changent pas.

- **(a) Une équipe Robot, ses shifts.** Chaque shift : son heure, son jour
  (J-1 ou J), ses personnes (calculées ou saisies) ; rangés par heure
  d'arrivée, six au plus. Le premier reste dans les champs de l'équipe ; les
  suivants vont dans une entrée nouvelle, `ory-shifts-v1`, qui n'existe que
  si une équipe a des shifts (`shifts.js`, nouveau ; `ateliers.js`,
  `moteur/journee.js`, `sim.js` : une partie de plus de la sauvegarde,
  `secours.html`, `index.html`). Tests : `shifts` (nouveau),
  `etat-sauvegarde` (13 parties).
- **(b) La ligne prend le travail à la suite** (`moteur/production.js` :
  `deplierLesShifts`, `tenirLaLigne`, `figerLeShift`,
  `finirLesLignesAShifts`). Une grille, une ligne, vol par vol ; à la
  passation, le shift qui part prend sa grande pause ; une pause sans shift
  pour la tenir l'arrête ; un shift calculé se compte sur son travail, entre
  minimum et postes. Tests : `robot-shifts` (nouveau).
- **(c) Le temps libre aide** (`moteur/production.js` : `preterLeShift`, deux
  passages `jouerJournee` → `jouerUneFois`). Une équipe aidée calculée se
  calcule sur son travail moins l'aide prévue ; un effectif saisi ne change
  pas ; pas de troisième passage. Tests : `robot-shifts-aide` (nouveau).
- **(d) Les pages.** La fiche du Robot (`fiche-robot.js`, nouveau ;
  `services-page.js`, `services-page.css`) : « Ses shifts », « + Ajouter un
  shift », « Ligne finie : ses personnes vont aider … ». Le Planning
  (`planning-ensemble.js`, `planning-vue.js`, `planning-vue.css`) : un rang par
  shift, la pause hachurée, l'aide, « ligne finie » ; partout, l'arrêt d'une
  ligne sous son minimum coupe la barre (« Arrêtée de … à … : N personnes pour
  un minimum de M »), le panneau nomme les renforts, un nom long va à la
  ligne. La Synthèse (`synthese-vue.js`, `synthese-vue.css`) : « matin 2 ·
  après-midi 2 », « ligne finie à … », « 5 (6 sans le robot) », « reçoit … ».
  Tests : `robot-shifts-pages`, `robot-shifts-browser` (nouveaux) ;
  `planning-ensemble-browser` (un nom long va à la ligne, entier, au lieu de
  « … » et de son infobulle).
- **(e) « Contrôles » réunit deux équipes de robot d'une ligne** en une
  équipe à shifts (`robots-reunir.js`, nouveau ; `ateliers.js`, `sim.js`,
  `controles-constats.js`) : un point d'information et le geste « Réunir en
  une équipe » ; des réglages différents, le point sans bouton ; « Annuler »
  et Ctrl+Z rendent les équipes d'avant. La signature du calage compte les
  shifts : un calage en place est à refaire (`moteur/apprendre.js`). Tests :
  `robots-reunir`, `robots-reunir-browser` (nouveaux).
- **Documents** : `CAHIER_DES_CHARGES.md` (M31, M27 dit ce qu'il garde, la
  section « Le robot à shifts »), `decisions.md` (les décisions de (a) à (e),
  « shift »), `MODELE_ATELIERS.md`, `BANC_ESSAI.md` (§ 2 et § 5), `README.md`.
  Le classeur des équipes ne change pas (`FORMATS_EXCEL.md` non plus).

---

## 2026-12-14 — Prompt 46c : évolution 46, les mots, suite

Aucun calcul ne change ; le format de la sauvegarde non plus ; `moteur/`,
`v2/` et les jumeaux ne changent pas (leurs mots passent par
`outils/vocabulaire-regles.cjs`, qui écrit `mots/`).

- **(a) Une notification fait moins de 12 mots.** Elle dit ce qui vient de
  se passer ; ce que la page montre déjà ne s'y écrit plus. Le relevé du
  PROMPT 46a est refait (`outils/releve-notifications.cjs`, nouveau) : 81
  appels de 12 mots ou plus avant, 0 après (`ateliers.js`, `calage-vue.js`,
  `chemins-page.js`, `sim.js`, `outils/vocabulaire-regles.cjs`, `mots/*.js`,
  `mots/notifications.js`, nouveau, `index.html`). Tests :
  `notifications-courtes` (nouveau) et quinze tests qui lisaient l'ancienne
  phrase. Suite, après la batterie : le relevé lit aussi `at.rendre(…)` hors
  de `ateliers.js` et un message affecté plusieurs fois avant l'appel ; les
  8 appels qu'il ne voyait pas (les messages de reprise d'une sauvegarde
  ancienne, « … travaille en même temps que … ») passent sous 12 mots
  (`ateliers.js`, `sim.js`, `mots/unite.js`). Tests : `notifications-courtes`,
  `partage-browser`.
- **(b) « Période » : la seconde ligne du premier chiffre perd sa plage.**
  « d'après les heures réelles : N ETP » (« , calage partiel ») ;
  « (… à …) » ne se lit plus que pour la fourchette (la bulle d'un jour, la
  légende de la courbe, « Jour par jour ») (`periode-vues.js`). Tests :
  `periode-lecture`, `periode-calcul-d-abord-browser`,
  `periode-avant-apres-browser`, `periode-etp-browser`.
- **(c) Rien de coupé.** « Prépa + Montage, d'un bloc » va à la ligne dans la
  liste des services (`services-page.css`) ; la barre « Journée de vols » va
  à la ligne quand la place manque, « La période → » dessous, à droite
  (`periode.css`). Tests : `rien-de-coupe-browser` (nouveau),
  `listes-plates-browser` (une rangée de service à 98 px quand la mention va
  à la ligne).
- **(d) La grille du Planning est un tableau** (`role="table"`) : une rangée
  par équipe, son nom en en-tête de rangée ; un groupe de rangées par
  service. Le Planning de la grande unité fictive compte 62 mots (132 avant ;
  171 avant avec des noms d'équipe allongés de trois mots, 62 après)
  (`planning-vue.js`). Tests : `planning-tableau-browser` (nouveau).
- **(e) Les petits mots.** Le fil d'Ariane, le surtitre et « Aller à… »
  nomment le groupe du menu (« Régler › Contrôles »), son lien mène à la
  première page du groupe ; « vols importés le … » est un lien souligné ;
  « Détails › Vols » : les compteurs disent « chargés » seulement quand le
  handling charge chaque vol compté, sinon « prêts » ; « Ce fichier
  apporte » pour un export de vols dans « Calage » ; `visuel.css` perd
  `.pc-base input`, qui ne visait plus rien (`sim.js`, `calage-page.js`,
  `visuel.css`, `index.html`, `accueil.html`). Tests : `petits-mots-browser`
  (nouveau), `menu-browser`, `coquille-browser`, `controles-page-browser`,
  `controles-lecture-seule-browser`, `plan-unite-browser`,
  `plan-hors-menu-browser` (« Aller à… » dit « Régler »).
- **(f) Documents.** `docs/decisions.md` (« le simulé du calage, aux temps
  par vol » ; les barres de progression ; les notifications ; le fil
  d'Ariane ; la grille du Planning), `docs/FORMATS_EXCEL.md` (« D'un bloc
  avec », ignorée d'une version plus ancienne),
  `docs/CAHIER_DES_CHARGES.md` (évolution 46), `README.md`, ce journal.

## 2026-12-11 — Prompt 55 : la chaîne manuelle, suite ; « d'un bloc » ; les mots laissés par le PROMPT 46a

Le calcul change pour une chaîne manuelle seulement (`moteur/production.js`,
parties a et b) : sans chaîne manuelle, ou avec une chaîne qui atteint son
minimum seule, la journée est la même, à l'octet. Le format de la sauvegarde
ne change pas ; `v2/` et les jumeaux ne changent pas (leurs mots passent par
`outils/vocabulaire-regles.cjs`).

- **(a) Le minimum d'une chaîne vaut 1 au moins.** Le champ refuse 0 et un
  nombre négatif, avec un message à côté ; la validation du calcul aussi. Une
  sauvegarde qui porte 0 s'ouvre sans erreur : la chaîne est « à compléter »
  (le point `chaine-minimum` et son bouton vers le champ), le calcul se fait,
  rien n'est écrit à sa place (`moteur/production.js`, `ateliers.js`,
  `index.html`). Tests : `chaine-manuelle`, `chaine-manuelle-sauvegarde`,
  `chaine-manuelle-browser`.
- **(b) Les renforts comptent dans le minimum d'une chaîne**, comme au robot
  (décision du 10/12) : elle tourne tant que son effectif et ses renforts
  présents l'atteignent, s'arrête au départ d'un renfort, appelle des
  renforts par « Qui peut aider qui », sans passer ses postes de travail ; le
  point `chaine-arret` ne se dit que pour une chaîne qui n'a jamais atteint
  son minimum de la journée (`moteur/production.js`, `ateliers.js`,
  `index.html`). Tests : `chaine-renforts` (nouveau), `chaine-manuelle` (le
  test « un renfort ne la lance pas » devient « un renfort la lance »), `chaine-manuelle-browser` (le Planning, Ctrl+Z et ↶ sur les
  postes et le minimum).
- **(c) « D'un bloc », un mot pour une chose.** « Fait aussi l'étape
  d'avant ? » (« Non — l'étape d'avant a sa propre équipe », « Oui, avec
  Prépa : Prépa + Montage dans cette équipe ») ; « Prépa + Montage, d'un
  bloc » dans la liste des services ; « d'un bloc » dans les fiches, les
  chemins, la fiche d'une commande, le Planning et sa légende, les « ? » et
  les infobulles ; le classeur des équipes écrit « D'un bloc avec » et relit
  « À la chaîne avec » ; le zoom « Toute la chaîne » devient « Tous les
  jours », « bout de chaîne » devient « fin de chemin ». `fusion` ne change
  pas (`ateliers.js`, `services-page.js`, `chemins-page.js`,
  `commande-fiche.js`, `planning-vue.js`, `sim.js`, `controles-constats.js`,
  `avis.js`, `classeurs-anciens.js`, `outils/vocabulaire-regles.cjs`,
  `mots/*.js`, `index.html`). Tests : `d-un-bloc` (nouveau), `fusion-browser`,
  `chaine-services-browser`, `vocabulaire`, les tests du Planning et ceux qui
  lisaient l'ancien texte.
- **(d) Les mots laissés par le PROMPT 46a.** « Classeur des mois passés »
  (le Lisez-moi, le titre de « Classeur vide », `classeur-mois-passes.xlsx`,
  `outils/apprendre-calage.cjs --modele`, « Fichiers ») ; un classeur à
  l'ancien titre ou à l'ancien nom se lit encore. L'export de « Période » dit
  « calculé du … » (par `mots/echanges.js`). La notification de « Passer au
  handling par vol » dit la phrase de `phraseDuHandling`, désormais dans
  `ateliers.js`. `docs/decisions.md` précise la ligne du 2026-12-08 sur
  « Contrôles » (`ateliers.js`, `sim.js`, `calage-page.js`,
  `fichiers-page.js`, `mois-appris.js`, `outils/apprendre-calage.cjs`,
  `outils/vocabulaire-regles.cjs`, `mots/echanges.js`, `index.html`). Tests :
  `handling-phrase` (nouveau), `classeur-apprentissage`, `calage-sorties`,
  `apprendre-calage`, `fichiers-page`, `calage-controles-browser`,
  `fichiers-page-browser`, `handling-browser`.
- **(e) Documents.** `docs/CAHIER_DES_CHARGES.md` (évolution 45),
  `docs/decisions.md` (le minimum à 1 au moins ; les renforts dans le
  minimum ; « d'un bloc » ; le classeur des mois passés),
  `docs/MODELE_ATELIERS.md`, `docs/FORMATS_EXCEL.md`, `docs/BANC_ESSAI.md`,
  `README.md`, ce journal.

## 2026-12-11 — Prompt 46b : évolution 44, la page « Période » après l'usage

Cinq retouches de « Période » (évolution 39), après l'usage. Aucun calcul ne
change ; la sauvegarde et le classeur de la période non plus ; `moteur/`,
`v2/` et les jumeaux ne changent pas.

- **(a) La barre « Journée de vols » quitte « Période ».** La page lit toute
  la période : `onglets.js` la marque `jour: false`, `avecJour` lit ce drapeau
  dans le bloc « Lire ». Son en-tête disait déjà l'état de la période ; le jour
  choisi reste choisi ; les liens vers une journée y mènent, la barre montrant
  ce jour. `periode.css` perd les règles qui allégeaient la barre sur la page.
  Test : `tests/periode-barre-browser.cjs` (nouveau).
- **(b) Les nombres du calage en ETP.** La seconde ligne du premier chiffre
  (« d'après les heures réelles : 3 ETP (3 à 5), calage partiel », 11 mots),
  la légende, le nom et la bulle des courbes, la colonne « D'après les heures
  réelles (ETP) », les trois chiffres et la courbe d'« Avant et après
  calage », les colonnes des groupes, le réel des mois passés. Le simulé des
  groupes s'appelle « Aux temps par vol » (le mot de « Calage ») : « le
  calcul tel quel » ne dit plus que le calcul sans calage. Sans calage, le
  « ? » dit en une phrase ce qui sépare le calcul du réel des mois passés.
  Test : `tests/periode-etp-browser.cjs` (nouveau).
- **(c) Les verdicts aux couleurs de « Calage ».** « tient » et « ne tient
  pas », dans les critères d'« Avant et après calage », prennent les classes
  `.ca-etat ok` et `.ca-etat non` ; la marque reste. Test :
  `tests/periode-verdict-browser.cjs`.
- **(d) « calage partiel » dit ce qui manque.** Au survol et derrière le
  « ? » : les services qu'aucun groupe ne relie, trois au plus, puis « et N
  autres » (`periode-lecture.js`, `couverture` et `manquentEnMots`).
- **(e) Le détail d'un jour en six colonnes.** Le service devient un groupe de
  rangées ; « Besoin exact » et « Charge (ETP) » quittent le tableau (ils sont
  dans la feuille « Équipes » du classeur de la période et dans « Mesure » de
  « Par service ») ; « Retard » réunit les lots en retard et le plus long
  retard. « Par compagnie » prend la même forme. Test :
  `tests/periode-detail-browser.cjs` (nouveau).
- **(h) La barre de progression au jeton du travail.** Pendant la simulation,
  la barre de l'en-tête de « Période » (`.pj-etat progress`,
  `.pv-etat progress`) prend `--ds-travail`, dans les deux thèmes, comme celle
  de « Calage » (évolution 43 c) : l'accent reste à l'action et au choix
  (règle 13). Rien d'autre ne change de couleur. Test :
  `tests/periode-progression-browser.cjs` (nouveau).
- **Les documents.** `docs/CAHIER_DES_CHARGES.md` (évolution 44),
  `docs/decisions.md` (la barre hors de « Période » ; les ETP pour les nombres
  du calage ; les couleurs de « Calage » pour les verdicts), `README.md`.

## 2026-12-11 — Prompt 46a : les mots du métier (classeurs, « Contrôles », « Calage », notifications)

Aucun calcul ne change ; le format de la sauvegarde ne change pas ; `moteur/`,
`v2/` et les jumeaux ne changent pas (un mot qui vient d'eux se corrige là où il
s'affiche ou s'écrit).

- **(a) Les classeurs écrivent les mots du métier, et relisent les anciens.**
  Le programme des vols (Excel, CSV, CSV daté, outil d'import) : « Date »,
  « Vol », « Compagnie », « Avion », « Départ ou retour » (« départ »,
  « retour »), « Heure de départ », « Heure d'arrivée », « Business »…
  « Repas spéciaux Économie » ; la feuille « Heures » des mois passés, avec
  une majuscule. `heure_eta` reste (décision du 11/12). Les anciens en-têtes
  et valeurs se lisent sans avertissement ; un CSV se lit en UTF-8, sinon en
  Windows-1252. « Programme des vols » et le rapport de l'import parlent le
  métier ; « Vols d'exemple » (`vols-mots.js`, nouveau ; `vols-page.js`,
  `import-flights-vue.js`, `echanges-import-flights.js`, `mois-appris.js`,
  `outils/importer-flights.cjs`, `outils/simuler-journee.cjs`,
  `docs/FORMATS_EXCEL.md`, `README.md`). Tests : `tests/vols-mots.test.cjs`
  (nouveau) et ceux qui lisaient les anciens en-têtes.
- **(b) « Contrôles » : le constat à l'écran, le conseil derrière « ? ».** Un
  point par constat, en moins de douze mots, sans conseil ; un même constat ne
  se répète pas : ses objets font un point compté. Le « ? » d'un point ouvre
  le panneau `#ct-panneau` : constat, niveau, conseil, et la liste des objets
  avec leur lien, leurs gestes et « C'est voulu » ; Échap le ferme. La
  pastille du menu compte les points de « Bloquant » et « À corriger ».
  « Repas prêts N min avant le départ, au lieu de 45. » : une information
  (`controles-constats.js`, nouveau ; `controles-page.js`,
  `controles-page.css`, `avis.js`, `horaires-vols.js`, `sim.js`,
  `index.html`). Tests : `tests/controles-constats.test.cjs` (nouveau),
  `controles-page-browser` (panneau au clavier, budget) et les tests qui
  lisaient l'ancien texte d'un point (`tests/nav.cjs` : `pointsAnciens`,
  `panneauControle`).
- **(c) « Calage » calcule un calage, il n'apprend pas.** « Calculer un
  calage », « Recommencer », « Calcule sur … », « Calculé sur N jours »,
  « Le calcul du calage » (la barre, au jeton `--ds-travail`), « mois
  passés », « il n'entre pas dans le calcul » ; le nuage dit « la semaine du
  03/03 » et « le mois d'octobre » (`calage-page.js`, `calage-page.css`,
  `calage-nuage.js`, `calage-vue.js`, `calages-gardes.js`, `mois-appris.js`,
  `mots-moteur.js`, `sim.js`, `docs/FORMATS_EXCEL.md`). La barre de
  « Période » ne change pas. Tests : `calage-sorties`, `mois-appris`,
  `calage-page`, `calages-gardes`, `vocabulaire`, `calage-page-browser`,
  `calage-sauvegarde-browser`, `calage-controles-browser`.
- **(d) Les notifications.** Le handling mis en place dit une phrase juste
  dans chaque cas, en moins de douze mots (`sim.js`, `phraseDuHandling`) ; le
  retrait d'une commande dit « ZEN · Économie retirée du programme. »
  (`ateliers.js`, `supprimerClasse`) ; « Annuler », ↶ et Ctrl+Z le défont
  toujours. Tests : `handling-defaire-browser` (chaque cas),
  `commande-retirer-browser` (Ctrl+Z), `ateliers-browser`.
- **(e) Documents.** `docs/CAHIER_DES_CHARGES.md` (évolution 43),
  `docs/decisions.md` (les décisions des 7, 9 et 10 décembre), ce journal.

## 2026-12-10 — Prompt 52 : évolution 40, la vue en relief redessinée

La vue en relief d'« En direct » se lit mieux : plus de contraste et quelques
détails de métier (règle 18 de la charte). Les mêmes objets, aux mêmes places,
en même nombre, dans les mêmes états, à chaque heure : `direct-etat.js`,
`direct-lire.js`, `direct-camera.js`, `direct-allees.js`, `direct-disposer.js` et
`moteur/site.js` ne changent pas. Aucun calcul ne change ; la sauvegarde non
plus ; `moteur/`, `v2/` et les jumeaux ne changent pas. Le tableau
« aujourd'hui → après » est dans le rapport.

- **La charte.** La règle 18 change d'abord : la vue en relief reste ; son
  dessin peut porter des détails de métier ; aucun détail ne montre une quantité
  que le calcul ne donne pas ; ses couleurs suivent le visuel
  (`docs/CHARTE_INTERFACE.md`, `docs/decisions.md`).
- **(a) Le témoin.** Ce que la scène montre, relevé avant le nouveau dessin sur
  les deux unités fictives à dix heures (les personnages, ce qui circule, le
  résultat) : `tests/direct-temoin.cjs`, `tests/direct-temoin.attendu.json` ;
  `tests/direct-temoin.test.cjs` le compare à chaque commit.
- **(b) Le socle et les sols.** Le site repose sur un socle de 0,4 m (sous le
  site, la route et l'aire), dont on voit les deux tranches tournées vers l'œil.
  Le sol d'une zone est un gris pâle neutre, un peu plus soutenu que celui du
  couloir, avec un liseré en dedans de son bord ; de près, des dalles de 2 m,
  très discrètes. La route garde le ton de l'ancien couloir. Les teintes
  « attend » et « coince » se lisent au moins autant qu'avant (écarts mesurés
  dans le rapport) ; les meubles foncent d'autant, pour garder leur contraste
  sur ce sol. De loin (sous 14 px par mètre), pas de dalles (`direct.css`,
  `direct-dessin.js` `socle`, `dalles`, `direct-vue.js` `ZOOM_DETAILS`). Test :
  `tests/direct-details-browser.cjs` (nouveau).
- **(c) Les ombres.** Chaque boîte (machine, meuble, mur du fond, chariot,
  véhicule, avion) porte une ombre au sol : une seule couleur transparente
  (`--dv-ombre`), sans flou, dont la longueur suit la hauteur ; la lumière ne
  tourne pas avec la caméra. Dessinées après les sols et leurs teintes, avant
  les objets ; là où deux se croisent, le sol n'est pas plus sombre ; un vol
  suivi pâlit celles de ce qui n'est pas à lui. Les chemins se bâtissent une fois
  par heure rejouée, dans le repère du site (`direct-dessin.js` `ombre`,
  `ombres`, `auSol`, `chariotBoite`, `vehiculeBoites`, `avionBoites` ;
  `direct-vue.js` `ombresDe`). Les ombres restent de loin. Test :
  `tests/direct-details-browser.cjs`.
- **(d) Les objets.** Chaque détail se pose sur les faces tournées vers l'œil,
  sans angle écrit. Une table : un plateau clair mince sur quatre pieds plus
  sombres. Un rayonnage : trois niveaux marqués d'un trait, des cartons entre
  eux, le même motif partout (il ne dit pas un stock). Une ligne : un tapis plus
  sombre que ses flancs, ses plateaux comme avant. Le bras : un boîtier au ton
  de machine et un voyant, allumé à la couleur du travail quand son équipe
  travaille, éteint sinon ; plus d'accent (règle 13). Un tunnel : une bande
  sombre le long de ses grandes faces, son dessus éclairé comme avant. Un
  chariot : un corps de métal, le même pour tous ; sa sorte se lit à sa marque —
  une petite étiquette carrée (repas), un bandeau en haut (équipement), le corps
  entier plus sombre (retour sale), aux trois couleurs d'avant : un chariot de
  repas ne se confond plus avec une personne au travail. Une personne : une
  coiffe claire ; de loin, un pion. Murs, véhicules et avions gardent leur forme.
  De loin (sous 14 px par mètre), une table et un rayonnage redeviennent des
  boîtes, ni coiffes ni marques. La légende montre les trois marques
  (`direct.css`, `direct-dessin.js`, `direct-vue.js`, `index.html`). Tests :
  `tests/direct-details-browser.cjs` (chaque détail, les marques sur une face vue
  à tout cap), `tests/direct-lire-browser.cjs` (un chariot pâli se lit à sa
  marque, son corps de métal est trop proche du sol).
- **(e) Les bulles.** Jamais une par personne : au-dessus des personnes sans
  travail d'une équipe, une bulle « … » et leur nombre ; au-dessus de l'aire de
  pause, une seule bulle « II » et le nombre de personnes qui s'y tiennent (pas
  celles qui y vont ou en reviennent) ; aucune pour le travail, l'appui ou le
  chemin. Un petit cartouche aux bouts ronds, au fond des étiquettes, cerné de
  la couleur de l'état, texte de 13 px. Les bulles se posent avec les
  étiquettes, après elles : aucune ne recouvre un cartouche ni ne sort de la
  toile ; si la place manque, l'étiquette passe avant. Un vol suivi les pâlit
  comme les personnes. La légende garde ses mots et gagne les deux signes
  (`direct-scene.js` `bulles`, `poserEtiquettes` ; `direct-dessin.js` `bulle` ;
  `direct-vue.js` ; `direct.css` ; `index.html`). Tests :
  `tests/direct-bulles.test.cjs` (nouveau : les nombres, la pose, l'étiquette
  passe avant), `tests/direct-details-browser.cjs` (dans la toile, sans
  recouvrement, pâlies par un vol suivi), `tests/direct-legende-browser.cjs`
  (les deux signes, entre les personnes et ce qui circule) ;
  `tests/direct-temoin.cjs` donne aussi les scènes des deux unités (`scenes`).
- **(f) Les couleurs.** Toute couleur de la scène vient d'un jeton `--dv-…` de
  `direct.css`, fait des jetons du visuel, dans les deux thèmes ; aucune couleur
  en dur dans `direct-*.js`. Contre le sol d'une zone, 3 pour 1 au moins pour le
  corps d'une personne dans chaque état, le trait d'une bulle, chaque marque de
  chariot ; les meubles pas moins qu'avant (valeurs dans le rapport). Tests :
  `tests/direct-jetons.test.cjs`, `tests/direct-couleurs-browser.cjs` (nouveaux).
- **(g) La vitesse.** `tests/direct-ips-browser.cjs` mesure aussi de près (les
  détails se dessinent) et de loin (ils ne se dessinent pas), sous le même
  garde-fou de 30 images par seconde ; de près, 60 images par seconde dans ce
  conteneur (mesures avant et après dans le rapport).
- **(h) Les documents.** `docs/DESIGN_SYSTEM.md` (les jetons de la scène, leurs
  valeurs dans les deux thèmes), `docs/CAHIER_DES_CHARGES.md` (« La vue en
  relief, redessinée »), `docs/decisions.md` (une ligne du 2026-12-10),
  `README.md`, ce journal ; l'en-tête de `direct-scene.js` dit la règle 18 au
  lieu de « Rien n'est décoratif ».
- **Retouche 52.1** (même branche, après la fusion de la branche par défaut,
  qui apporte le prompt 45g ; trois points repris avant la fusion) :
  - **(a) Un chariot se voit, et sa sorte se lit, à tout zoom.** Le dessus d'un
    chariot de repas ou d'équipement prend la couleur de sa sorte, de près comme
    de loin ; ses flancs restent en métal, d'un ton moyen (`--dv-chariot` :
    texte 48 % en thème clair, 76 % en thème sombre, plus la couleur du texte),
    chacun à 3 pour 1 au moins contre le sol d'une zone et contre le couloir,
    dans les deux thèmes ; de près, les marques ne changent pas ; le retour sale
    non plus. La légende : le petit chariot montre son dessus coloré ; le titre
    du retour sale ne dit plus « plus sombre » (`direct-dessin.js`
    `pal.boite(nom, dessus)`, `direct-vue.js`, `direct.css`, `index.html`).
    Tests : `tests/direct-details-browser.cjs` (le dessus à sa couleur, de près
    et de loin, à quatre caps, deux thèmes), `tests/direct-couleurs-browser.cjs`
    (les flancs mesurés), `tests/direct-lire-browser.cjs` (un chariot pâli se lit
    de nouveau à son dessus), `tests/direct-legende-browser.cjs`.
  - **(b) Le seuil des détails : 10 pixels par mètre** (14 avant) : la grande
    unité fictive, à 10,9 à « Tout voir », s'ouvre avec ses détails ; aucun
    détail n'a de seuil à lui (`direct-vue.js` `ZOOM_DETAILS`). Tests :
    `tests/direct-seuil-browser.cjs` (nouveau), `tests/direct-ips-browser.cjs`
    (aussi à 10,9 px/m, même garde-fou), `tests/direct-camera-browser.cjs` (les
    points du sol lus évitent les joints des dalles).
  - **(c) Les bulles d'une zone chargée.** Quand plus de trois bulles « … » se
    poseraient dans une même zone, elles se fondent en une par service : le
    signe, puis le total de ses personnes sans travail dans la zone, au-dessus
    de leur milieu ; trois ou moins, une par équipe. La légende : « … sans
    travail : leur nombre, par équipe ou par service » (`direct-scene.js`
    `bulles`, `BULLES_PAR_ZONE` ; `index.html`). Tests :
    `tests/direct-bulles.test.cjs`, `tests/direct-legende-browser.cjs`.
  - **(d) Les documents.** `docs/CAHIER_DES_CHARGES.md` (la section de
    l'évolution 40), `docs/DESIGN_SYSTEM.md`, `docs/decisions.md` (la ligne du
    2026-12-10), `README.md`, ce journal.
- **Retouche 52.2** (même branche ; le maître d'œuvre avait écrit le prompt 52
  sans l'audit de la vue ni la fiche du nouveau style du chef de projet, et ses
  décisions du 2 décembre ; elle les applique) :
  - **(a) La règle 18 de la charte**, au mot près : « La vue en relief
    d'« En direct » reste. Dans sa scène, les formes, les ombres, les
    personnages et le mouvement peuvent changer ; le reste de la charte s'y
    applique. Ce qui s'y montre sans venir du calcul est dit dans la
    légende. » `docs/decisions.md` : la décision au 2026-12-02 (elle remplace
    celle du 2026-11-25), les points (b) à (f) au 2026-12-10. Aucun mouvement
    n'est ajouté : la règle l'ouvre pour un prompt suivant. L'en-tête de
    `direct-scene.js`, le cahier, `docs/DESIGN_SYSTEM.md` et `README.md` ne
    disent plus le contraire.
  - **(b) Une palette chaude, le décor en retrait.** L'essai validé par le chef
    de projet, ajusté par la mesure : le sol d'une zone crème, le couloir et les
    allées au fond de la page, le sol du site plus soutenu, un socle taupe, des
    dalles et un liseré à peine plus soutenus que le sol ; des murs et des
    rayonnages taupe, des cartons ocre, une table d'inox clair sur des pieds gris
    bleuté, des lignes et des tunnels ardoise (le tapis et la bande plus
    sombres, le boîtier du bras plus clair), le corps d'un chariot en inox. La
    machine s'éclaircit par rapport à l'essai (`--ds-texte-4` au lieu de
    `--ds-texte-3`), pour peser moins que les personnes. Un trait fin, de
    0,7 px, cerne le dessus de chaque boîte (`--dv-arete`, `ARETE`), sauf un
    dessus coloré, qui ne se perd pas sur le sol (de loin, sur un dessus de
    deux pixels, le trait le mangerait). Le thème
    sombre suit la même intention, en valeurs propres. Les teintes « attend »
    et « coince » passent à 25 % et 26 % : leurs six écarts restent au-dessus de
    la base (`direct.css`, `direct-dessin.js`, `direct-vue.js` `TEINTE`).
    Tests : `tests/direct-couleurs-browser.cjs` (les écarts, les personnes, les
    bulles et le retour sale à 3 pour 1, les meubles sous les personnes,
    l'inox), `tests/direct-dessin.test.cjs` (le trait du dessus),
    `tests/direct-circulation-browser.cjs` (le dessus d'un tunnel se lit à sa
    couleur la plus fréquente : un point peut tomber sur le joint de deux
    modules).
  - **(c) Un chariot porte la couleur de sa compagnie.** Son corps est en inox,
    le même pour tous. De près, une pastille carrée à la couleur de sa
    compagnie — celle de sa pastille dans tout l'outil, par son rang
    (`pastilles.js`), choix de l'utilisateur compris, dans les deux thèmes
    (`--dv-cie-1` à `--dv-cie-12`, faits des `--pa-…` de `visuel.css`) — sur
    chaque face vue où elle fait au moins 3 pixels ; sur aucune (de loin), la
    couleur passe sur son dessus. Dans une file serrée, où le voisin cache la
    pastille, le dessus porte la couleur de près aussi. Un chariot
    d'équipement garde de près son bandeau, en plus ; le retour sale ne
    change pas. La compagnie : celle de la commande d'un lot en file, celle
    des commandes d'un lot en cours si elles sont toutes de la même, sinon
    celle de son vol ; sans compagnie (un lot de plusieurs compagnies), le ton
    neutre des pastilles (`--dv-cie-neutre`). En thème sombre, l'inox fonce un
    peu, pour que chaque pastille tienne 3 pour 1 contre la face la plus
    claire. La légende : « chariot : à la couleur de sa compagnie »,
    « équipement : un bandeau en plus » (`direct-scene.js`
    `compagnieDuChariot`, `direct-dessin.js` `facesPastille`,
    `taillePastille`, `pastillesCachees`, `chariot`, `direct-vue.js`
    `tonDuChariot`, `PASTILLE_MIN`, `direct.css`, `index.html`). Tests :
    `tests/direct-compagnie.test.cjs` (nouveau), `tests/direct-dessin.test.cjs`,
    `tests/direct-details-browser.cjs` (de près la pastille, de loin le
    dessus, à quatre caps, deux thèmes ; deux compagnies, deux couleurs ; un
    choix de couleur se voit, ↶ le défait), `tests/direct-couleurs-browser.cjs`,
    `tests/direct-legende-browser.cjs`, `tests/direct-lire-browser.cjs`,
    `tests/direct-jetons.test.cjs` (les `--pa-…` sont des jetons du visuel).
  - **(d) Les personnes, 1,2 fois plus grandes que le décor**, de près comme
    de loin (le pion aussi) : à la taille du décor, elles se perdaient entre
    les tables et les chariots. Leur place ne change pas — leurs pieds restent
    au même point, le témoin ne bouge pas ; le pion vient au même zoom
    qu'avant (5 pixels par mètre), le léger mouvement d'une personne au
    travail ne change pas (`direct-dessin.js` `PERSONNE`, `personne`). Tests :
    `tests/direct-dessin.test.cjs` ; `tests/direct-lire-browser.cjs` lit la
    pâleur d'un chariot qu'aucune personne, devant lui, ne couvre (la coiffe
    d'une personne plus grande passait sur le point lu), et exige d'en
    trouver un.
  - **(f) Une bulle pour une zone chargée de services.** Quand plus de trois
    services d'une même zone auraient leur bulle « … » (après la règle de la
    RETOUCHE 52.1), une seule bulle pour la zone, avec le total de ses
    personnes sans travail, au-dessus de leur milieu (`direct-scene.js`
    `bulles`, id `bulle:zone:<zone>`). Les unités fictives n'en ont pas :
    aucune de leurs zones n'a plus de trois services sans travail à la fois.
    La légende : « … sans travail : leur nombre, par équipe, service ou
    zone ». Tests : `tests/direct-bulles.test.cjs` (quatre services fictifs
    dans une zone : une bulle, au total juste ; trois : une par service ; sur
    les unités fictives, jamais plus de trois bulles « … » par zone, personne
    n'est perdu), `tests/direct-legende-browser.cjs`.
  - **(e) La vitesse, remesurée** après (b), (c) et (d), sans rien retirer :
    trois mesures en alternance avec la tête de la retouche 52.1, sur 300
    personnes et 500 chariots, à 1 920 px. Le dessin d'une image, en
    moyenne : de près (22 pixels par mètre), 4,3 à 4,5 ms (avant : 4 à 4,3) ;
    à 10,9 (« Tout voir » de la grande unité), 4 à 4,3 ms (avant : 3,8 à 4,5) ;
    de loin (9), 3,1 à 3,2 ms (avant : 3,3 à 3,4). Sous 6 ms aux trois zooms.
  - **(g) Les documents** : la section de l'évolution 40 du cahier (le
    tableau, la palette, le chariot et sa compagnie, les personnes, les
    bulles, la légende, les couleurs mesurées, la vitesse),
    `docs/DESIGN_SYSTEM.md` (les jetons et leurs valeurs dans les deux
    thèmes, dont `--dv-arete` et `--dv-cie-…`), le `README.md` (ce qui se
    montre et d'où ça vient, le dessin, la fluidité, les tests) ; aucune
    nouvelle évolution.
- **Retouche 52.3** (même branche ; les questions de la retouche 52.2,
  tranchées par le chef de projet) :
  - **(a) La branche par défaut fusionnée** (le prompt 51, 01ed63e), les deux
    côtés gardés : trois conflits, ce journal, le cahier (les sections 39 et
    40, dans l'ordre) et les empreintes d'`index.html` (le côté de la branche
    par défaut, puis `node outils/empreinte.cjs`).
  - **(b) La file serrée garde son dessus coloré.** `docs/decisions.md` le dit
    dans la ligne du 2026-12-10 (« ou son dessus dans une file serrée, où le
    voisin cache ses faces ») ; la légende du chariot aussi (« de loin, ou dans
    une file serrée, son dessus »). Le cahier et `docs/DESIGN_SYSTEM.md` le
    disaient déjà. Le budget de la page ne bouge pas (mesuré avant et après,
    sur les deux unités fictives : 73 mots, 1 phrase, 12 boutons, rien à
    déplier ; le titre de la légende n'est pas compté).
  - **(c) Chaque pastille à 3 pour 1, en thème clair aussi.** En thème clair,
    les pastilles sont plus foncées que l'inox : foncer ses faces les aurait
    rapprochées. Ses quatre faces s'éclaircissent donc, aussi peu qu'il le
    faut : leurs ombres à 37 % de celles d'une boîte (`--dv-chariot-relief`,
    `direct.css` ; `RELIEF`, `pal.relief`, `direct-dessin.js`). Les douze
    pastilles et le ton neutre tiennent 3 pour 1 au moins contre chaque face
    (3,01 au plus bas, contre 1,63 avant) ; le dessus d'inox ne change pas,
    son trait non plus. En thème sombre, c'était déjà le cas (3,15 au plus
    bas) : `--dv-chariot-relief` y vaut 1, rien ne change. Test :
    `tests/direct-couleurs-browser.cjs` lit dans la page les treize couleurs
    contre les quatre faces, dans les deux thèmes, et refuse tout ce qui est
    sous 3 pour 1. Le cahier, `docs/DESIGN_SYSTEM.md` et le README le disent.
  - **(d) Les bulles montent avec les personnes** : 2,2 m × 1,2 (2,64 m), la
    bulle « II » comprise (`HAUT_BULLE`, `direct-scene.js`) ; rien d'autre ne
    bouge. La tête d'une personne debout sous une bulle touche son pied à
    partir de 74,2° d'inclinaison, comme avant la retouche 52.2 (65,9° depuis).
    Tests : `tests/direct-bulles.test.cjs` (la hauteur est celle des
    personnes ; aucune bulle ne recouvre une étiquette ni une autre bulle, sur
    les deux unités fictives, à « Tout voir » et de près, à l'inclinaison
    d'ouverture et à 80°).
  - **(e) Le test de vitesse se joue seul.** `outils/batterie.cjs` : une
    courte liste de tests joués seuls (`SEULS`), après ceux qui se jouent à
    plusieurs et avant les tests rejoués ; elle contient
    `direct-ips-browser.cjs`, et lui seul. Sa ligne dit « joué seul » ; en
    échec, il compte ÉCHEC sans être rejoué ; il ne compte jamais comme
    « rejoué seul ». L'en-tête dit combien de tests se jouent seuls (la
    première ligne de `--lister` aussi) ; la ligne « FIN … » garde sa forme.
    La liste ne touche pas au découpage : un test de la liste est dans une
    seule tranche, et s'y joue seul. Un par un, rien ne change. Le garde-fou
    du test de vitesse (30 images par seconde) ne change pas. Tests :
    `tests/batterie.test.cjs`. `docs/BANC_ESSAI.md` (section 12) et le README
    le disent.

## 2026-12-10 — Retouche 51.1 : avec un calage, le calcul reste le premier chiffre de « Période »

Aucun calcul ne change ; la sauvegarde et le classeur de la période non plus ;
`moteur/`, `v2/` et les jumeaux ne changent pas.

- **(a) Le calcul d'abord.** Avec ou sans calage, tout ce qui vient du calcul
  est le même dans la vue d'ensemble : « Personnes par jour » et sa plage, le
  jour le plus chargé, la ligne des personnes de la courbe, sa moyenne, le
  calendrier, les jours à regarder. Avec un calage utilisé, le premier chiffre
  gagne une seconde ligne, « d'après les heures réelles : N (de a à b) »
  (« calage partiel » quand le calage ne relie qu'une partie des services, le
  compte au survol), et la courbe une seconde ligne, le prévu calé, avec sa
  fourchette. « Jour par jour » : « Personnes » reste le calcul ; une colonne
  de plus, « D'après les heures réelles », le prévu calé et sa fourchette dans
  la même case. Le prévu calé prend `--ds-d3`, le même dans les quatre vues ; le
  calcul garde `--ds-d1` (le calcul tel quel de « Avant et après » compris).
  Derrière le « ? » : ce que le second nombre compte et que le premier ne
  compte pas (`periode-lecture.js`, `periode-graphiques.js`, `periode-vues.js`,
  `periode-vue.js`, `periode.css` ; `calage-page.js` : la ligne de « Période »
  porte le verdict et les services du calage). Tests :
  `tests/periode-calcul-d-abord-browser.cjs` (nouveau) ; `periode-lecture`,
  `periode-graphiques`, `periode-jours`, `periode-avant-apres`,
  `periode-couleurs` suivent.
- **(b) Ce que vaut le calage utilisé.** L'en-tête dit « Calage utilisé : … →
  tient les seuils », « … → ne tient pas les seuils » ou « … → à refaire »,
  avec les mots et la couleur d'état de la liste des calages de « Calage » ; le
  lien mène toujours à « Calage » (`periode-vue.js`). Tests :
  `tests/periode-verdict-browser.cjs` (nouveau), `periode-calage-browser`
  suit ; `tests/periode-vues-page.cjs` garde le thème sombre après un
  rechargement.
- **(c) Le réel des mois passés, sans calage utilisé.** Sous « Aucun calage
  utilisé. », quand des mois passés couvrent la période, la courbe d'avant :
  le calcul et le réel des mois passés, jour par jour, avec leur légende ;
  sans mois passés, la phrase seule (`periode-lecture.js` `calculEtReel`,
  `periode-graphiques.js` `courbeCalculEtReel`, `periode-vues.js`,
  `periode-vue.js`). Tests : `periode-lecture`, `periode-graphiques`,
  `periode-avant-apres-browser`.
- **(d) `.pv-table`.** Le sélecteur mort quitte `visuel.css`.
- **(e) Les documents.** La section de l'évolution 39 du cahier,
  `docs/decisions.md` (sections 6 et 8) et ce journal, à leur place.

## 2026-12-10 — Prompt 51 : évolution 39, la page « Période » en quatre vues

La page « Période » se lit en quatre vues : « Vue d'ensemble », « Par
service », « Jour par jour », « Avant et après calage ». Le tableau d'une
colonne par service et sa courbe s'en vont ; rien de ce qu'ils montraient ne
se perd (le relevé de la base, valeur pour valeur, se retrouve dans « Par
service »). Aucun calcul ne change ; la sauvegarde et le classeur de la
période non plus ; `moteur/`, `v2/` et les jumeaux ne changent pas. (a) est
le tableau du rapport, sans commit.

- **(b) L'en-tête et les quatre vues.** La phrase de la page dit la période
  (« Mars 2031 : 31 journées de vols, du 01/03 au 31/03. ») ; l'état en peu de
  mots ; à droite, le calage utilisé, « Relancer la période », l'export, « ? » ;
  les vues, à la manière de « Liste · Étapes », valent pour la visite et ne
  recalculent rien (`periode-lecture.js`, nouveau ; `periode-vue.js` ;
  `sim.js`, la phrase de la page). Tests : `tests/periode-lecture.test.cjs`,
  `tests/periode-vues-browser.cjs`, `tests/periode-vues-fictif.cjs` (nouveaux).
- **(c) La vue d'ensemble.** Quatre chiffres ; la courbe des personnes (le
  prévu calé et sa fourchette avec un calage) et les barres des heures sup ;
  « Le mois », un calendrier en trois teintes pâles (`visuel.css` : trois
  jetons, dans les deux thèmes) ; « Les jours à regarder »
  (`periode-graphiques.js`, `periode-vues.js`, nouveaux ; `sim.js` : `prevu`).
  Tests : `tests/periode-vues-browser.cjs`, `tests/contraste.test.cjs`.
- **(d) « Par service ».** Une rangée « Unité », puis une par service : sa
  petite courbe, sa moyenne, son total, son jour le plus chargé, ses heures sup,
  ses commandes en retard ; la liste « Mesure » (toutes les mesures d'avant) et
  le choix du mois ; le nom d'un service mène à sa fiche (`sim.js` :
  `ouvrirService`). Test : `tests/periode-services-browser.cjs` (nouveau).
- **(e) « Jour par jour ».** Une rangée par jour : Jour, Vols, Personnes
  (au-dessus ou en dessous de la moyenne), Fourchette (avec un calage), Heures
  sup, Commandes, « Ouvrir → » ; « Montrer » et « Service » ; le détail du jour
  à côté, comme avant, le tableau resserré. `periode-courbe.js` retiré ; les
  heures s'écrivent « 45 min », « 2 h 30 », « 260 h ». Tests :
  `tests/periode-jours-browser.cjs`, `tests/periode-graphiques.test.cjs`
  (nouveaux) ; les tests d'avant raccordés aux vues (`periode-page`,
  `periode-browser`, `periode-charte`, `periode-entete`, `periode-lisible`,
  `charge`, `calage-browser`, `ordre-services`, les captures des évolutions 15
  et 29).
- **(f) « Avant et après calage ».** Trois chiffres, le verdict du calage sur
  les mois passés (les trois critères, les seuils lus dans
  `moteur/apprendre.js`), la courbe du calcul tel quel, du résultat calé et du
  réel, un tableau par groupe (`calage-page.js` : `detailDuCalage` ; `sim.js` :
  `detailDuCalage`). Tests : `tests/periode-avant-apres-browser.cjs` (nouveau),
  `tests/periode-calage-browser.cjs`.
- **(g, h) Les couleurs, lisible par tous.** Une couleur pour un sens dans les
  quatre vues ; tout texte à 4,5 pour 1, à 13 px au moins ; tout au clavier ;
  chaque graphique nommé. Test : `tests/periode-couleurs-browser.cjs` (nouveau).
- **(i) Les documents.** `docs/decisions.md` (deux lignes du 2026-12-10),
  `docs/CAHIER_DES_CHARGES.md` (« La page « Période » en quatre vues »), le
  README (les fichiers de la page), ce journal.

## 2026-12-10 — Prompt 54 : évolution 42, la chaîne manuelle

Un nouveau genre d'équipe, « Chaîne manuelle » : une équipe qui prépare, avec
les deux bornes du robot (le minimum pour tourner, obligatoire ; les postes de
travail, facultatifs). Sans chaîne, aucun calcul ne change, à l'octet près ;
`v2/` et les jumeaux ne changent pas. Dans la sauvegarde, une chaîne garde le
type `manuel` et porte une marque, `tapis: true`, avec `personnesMin`
(décision du maître d'œuvre du 2026-12-10) : le format ne change pas, le code
d'avant la lit comme une équipe qui prépare.

- **(b) Le calcul.** Une chaîne se calcule comme une équipe qui prépare ; au
  minimum de 1, sans postes de travail, sa journée est la même, octet pour
  octet. Calculé, son effectif va de son minimum à ses postes de travail ;
  des postes sous le minimum ne s'appliquent pas (l'avis du robot). Sous son
  minimum, saisi ou imposé, elle ne tourne pas : ses lots ne se font pas, ses
  commandes ne sont pas finies, aucun renfort ne la lance, un avis « à
  corriger » le dit (`chaine-arret`) ; une pause ne l'arrête pas. Sans
  minimum, un avis « à corriger » (`chaine-minimum`) et le calcul sans cette
  borne (`moteur/production.js`, `avis.js`, `ateliers.js` `valider`). Test :
  `tests/chaine-manuelle.test.cjs` (nouveau).
- **(c) La fiche, « Contrôles » et le classeur.** « Chaîne manuelle » dans le
  choix du genre, après « Équipe qui prépare » ; la choisir pose la marque,
  sans minimum, la quitter retire la marque et le minimum, chaque geste se
  défait. « Minimum pour tourner » (vide : « à saisir ») et « Postes de
  travail », en tête de la fiche, avec leurs refus ; « à l'arrêt » sous le
  minimum. Le point de « Contrôles » a un bouton vers le champ. Le classeur
  des équipes écrit et relit « chaîne manuelle » et ses deux bornes, autour
  du module commun (`chaine-manuelle.js`, nouveau ; `ateliers.js`,
  `services-page.js`, `controles-page.js`, `visuel.css`, `index.html`,
  `accueil.html`). Tests : `tests/chaine-manuelle-browser.cjs` et
  `tests/chaine-manuelle-classeur.test.cjs` (nouveaux).
- **(d) La sauvegarde.** Une sauvegarde d'avant se lit comme avant ; une
  sauvegarde d'après garde la chaîne ; le code d'avant et la version 2 la
  lisent sans erreur, en équipe qui prépare, et perdent la marque et le
  minimum en la réenregistrant (la version 2, ses postes de travail aussi).
  Test : `tests/chaine-manuelle-sauvegarde.test.cjs`
  (nouveau).
- **(e) Les documents.** `docs/decisions.md` (la ligne du 2026-11-23 dit les
  trois règles, du 2026-12-10), `docs/CAHIER_DES_CHARGES.md` (« La chaîne
  manuelle », évolution 42), `docs/MODELE_ATELIERS.md`,
  `docs/FORMATS_EXCEL.md`, le README, ce journal.

## 2026-12-10 — Prompt 45g : évolution 41, trois corrections

Trois corrections décidées par le chef de projet. Aucun calcul ne change ; le
format de la sauvegarde ne change pas ; `v2/` et les jumeaux ne changent pas ;
dans `moteur/`, seul `moteur/journee.js` change, pour la lecture de la
sauvegarde par les outils.

- **(a) « Retirer du programme » sur une commande déclarée à la main.** Une
  commande que le programme de vols porte, déclarée aussi à la main, perdait
  sa déclaration sans être exclue : elle restait au calcul, sans équipe, sans
  « La remettre au programme ». Elle est maintenant exclue, sa déclaration
  gardée ; elle se lit dans « Retirées du programme » tous les jours, et « La
  remettre au programme » la ramène avec sa déclaration ; un pas chacun
  (« Annuler », ↶, Ctrl+Z, ↷). Une commande seulement déclarée perd sa
  déclaration, comme avant ; le geste de « Chemins » suit la même règle ; avec
  la liste des compagnies, « Retirer du programme » garde aussi la
  déclaration, « Ôter de la liste » ne change pas (`ateliers.js`
  `supprimerClasse`, `retirees`). Test : `tests/retirer-declaree-browser.cjs`
  (nouveau).
- **(b) « Mettre en place le handling » se défait en entier.** Le service que
  le geste crée dans le plan, sur une unité qui n'en a pas, fait partie du
  même pas : « Annuler », ↶ et Ctrl+Z défont tout, ↷ refait tout ; la
  notification le dit (« Service et équipe Handling créés, ajoutés à 2
  chemins. »). Sur une unité qui a son service, rien ne change (`sim.js` : le
  plan parmi les historiques que ↶ et ↷ jouent, le geste dans `unGeste` ;
  `ateliers.js` `brancherHandling`). Test :
  `tests/handling-defaire-browser.cjs` (nouveau).
- **(c) Les outils lisent les horaires de la sauvegarde.** Pour chaque
  valeur (le décalage, le délai de chargement) : celle d'`options.json`,
  sinon celle de la sauvegarde (`ory-horaires-vols-v1`), sinon le défaut ;
  une entrée invalide est refusée avec le message de la page
  (`moteur/journee.js` `horairesDeLaSauvegarde`). `outils/simuler-journee.cjs`,
  `outils/simuler-periode.cjs`, `outils/caler-periode.cjs` (`--travail`),
  `outils/apprendre-calage.cjs` ; chacun dit sur la sortie d'erreur les deux
  valeurs jouées et leur source. La page ne change pas ; sans l'entrée, la
  sortie des outils est celle d'avant. Tests :
  `tests/horaires-outils.test.cjs` et `tests/horaires-outils-browser.cjs`
  (nouveaux : la journée de l'outil est celle de la page, à l'octet près).
- **(d) Les documents.** `docs/BANC_ESSAI.md` (les outils lisent l'entrée ;
  les défauts du tableau des options), `docs/CAHIER_DES_CHARGES.md` (« Trois
  corrections », évolution 41), `docs/decisions.md` (trois lignes du
  2026-12-10), le README (`horaires-vols.js`), ce journal.

## 2026-12-10 — Prompt 45f : évolution 38, les horaires des vols se gardent ; « Détails » se défait

Deux questions du rapport du PROMPT 45e, tranchées par le chef de projet.
Aucun calcul ne change : à réglages égaux, la journée est celle de la base ;
`moteur/`, `v2/` et les jumeaux ne changent pas.

- **(a) Les horaires des vols dans la sauvegarde.** Le décalage de tous les
  vols et « Repas prêts … avant le départ » se gardent dans une entrée neuve,
  `ory-horaires-vols-v1` (`horaires-vols.js`, nouveau), absente à leurs
  défauts : un navigateur qui n'y a jamais touché, et son fichier, ne changent
  pas. La page la lit au démarrage ; chaque geste l'écrit (« Non sauvegardé »,
  défait aussi) ; « Tout sauvegarder », « Exporter sans les vols » et la page
  de secours la portent ; une sauvegarde sans elle remet les défauts (la
  question le dit) ; « Remettre l'outil à zéro » la retire et la nomme. Le code
  d'avant lit un fichier qui la porte sans erreur, et l'ignore. « Contrôles »
  dit un décalage qui n'est pas nul, en information, avec un bouton vers
  « Réglages › Horaires des vols » (`sim.js`, `controles-page.js`,
  `fichiers-page.js`, `secours.html`, `index.html`). Tests :
  `tests/horaires-vols.test.cjs` et `tests/horaires-vols-browser.cjs`
  (nouveaux), `tests/etat-sauvegarde.test.cjs` (12 parties),
  `tests/controles-page.test.cjs`, `tests/fichiers-page.test.cjs`,
  `tests/reglages-defaire-browser.cjs` (les deux gestes des horaires changent
  l'état de sauvegarde).
- **(b) « Détails » se défait.** Les quatre pages « Détails » jouent
  l'historique des équipes : « La remettre au programme » (« Détails ›
  Commandes ») et les gestes de la carte du handling (« Détails › Vols ») se
  défont par ↶ et Ctrl+Z et se refont par ↷ ; la carte du handling suit
  (`sim.js`, `HISTOIRES_DES_PAGES`). Test : `tests/details-defaire-browser.cjs`
  (nouveau).
- **(c) Les documents.** `docs/decisions.md` (trois lignes du 2026-12-10 ; la
  ligne du 2026-12-09 sur « Réglages » ne dit plus que les horaires restent
  hors de la sauvegarde), `docs/CAHIER_DES_CHARGES.md` (« Les horaires des vols
  se gardent ; « Détails » se défait »), `docs/BANC_ESSAI.md` (les outils ne
  lisent pas l'entrée : leurs horaires viennent de `options.json`), le README,
  ce journal.

## 2026-12-09 — Prompt 45e : évolution 37, tout réglage de « Réglages » se défait

Chaque geste des dix sections de « Réglages », et « Remettre les temps par vol
d'exemple », affiche une notification qui dit ce qui a changé, en moins de
douze mots, avec « Annuler » ; Ctrl+Z et ↶ le défont, ↷ le refait, sur la page
(règle 19 de la charte). Aucun calcul ne change ; la sauvegarde non plus ;
`moteur/`, `v2/` et les jumeaux ne changent pas. (a) est le tableau du rapport,
sans commit.

- **(b) Tout se défait.** Les horaires des vols (le décalage, « Repas prêts …
  avant le départ ») et les seuils d'alerte ont leur historique
  (`reglages-defaire.js`, nouveau : `Pile`) ; sur « Réglages », ↶ et ↷ jouent
  aussi celui des équipes (les retours et le matériel, « Qui peut aider qui »,
  les repas spéciaux) et ces deux-là (`sim.js`, `HISTOIRES_DES_PAGES`). Le
  rythme, une pause et la présence, que `reglages.js` (commun avec la version 2)
  ne dit que par « … enregistré(e). », ont une notification qui dit leur valeur
  (`sim.js` `direLeBareme`, `reglages-defaire.js` `direBareme`) ; le matériel
  aussi (`ateliers.js` `direMateriel`). Les phrases de douze mots ou plus sont
  raccourcies (`sim.js` ; « Remettre les temps par vol d'exemple » par
  `outils/vocabulaire-regles.cjs`, `mots/reglages.js`). Une saisie refusée
  n'est pas un pas ; un glissé du curseur, un seul pas. Tests :
  `tests/reglages-defaire-browser.cjs` et `tests/reglages-defaire.test.cjs`
  (nouveaux), `tests/reglages-sections-browser.cjs` (chaque geste se défait de
  toutes les façons), `tests/coquille-browser.cjs` (sur « Réglages », Annuler
  défait aussi le dernier geste sur les équipes).
- **(c) « Contrôles ».** La ligne « Dernier réglage changé à HH:MM : … » tient
  en moins de douze mots : un texte plus long se coupe, « … » au bout ; le texte
  entier derrière le « ? » de la page (`controles-page.js` `direDernier`,
  `couperMots`, `aideDernier` ; `sim.js` `AIDES_DE_PAGE` ; `index.html`). Tests :
  `tests/controles-page.test.cjs`, `tests/controles-page-browser.cjs` (la
  notification la plus longue de l'outil).
- **(d) Les documents.** `docs/decisions.md` (deux lignes du 2026-12-09),
  `docs/CAHIER_DES_CHARGES.md` (« Tout réglage de « Réglages » se défait »), ce
  journal.

## 2026-12-09 — Prompt 45d : évolution 36, les sections de « Réglages » tiennent le budget de la charte

Les dix sections de « Réglages » tiennent le budget de la règle 8, sans écart
ni borne à part, dans les deux thèmes, sur l'unité fictive et la grande unité
fictive, réglages éteints comme allumés. Rien de ce qu'elles disaient ne se
perd. Aucun calcul ne change ; la sauvegarde non plus ; `moteur/`, `v2/` et les
jumeaux ne changent pas. (a) est le tableau du rapport, sans commit.

- **(b) Réglages.** La phrase de la page : « Une section à la fois :
  choisissez-la à gauche. » ; celle d'avant derrière le « ? » de la page. Le
  « ? » d'une section ou d'un champ ne se déplie plus : son aide passe derrière
  le « ? » de la page, sous le nom de la section, avant celle de la page, et
  suit quand la section change. « Réglages avancés » à plat (un titre, un trait,
  ses champs). Une phrase d'état de douze mots ou plus est coupée, en entier
  derrière le « ? » ; les mots ne changent pas. Sous chaque seuil d'alerte, son
  défaut. Les lignes de « Qui peut aider qui » ne se replient plus
  (`reglages-page.js`, `reglages-page.css`, `seuils-vue.js`, `sim.js`,
  `ateliers.js`, `onglets.js`, `index.html`).
- **(c) Le contrôle.** `RESTE_REGLAGES` disparaît de
  `tests/dernieres-pages-charte-browser.cjs` : les dix sections au budget, en
  haut et en bas de leur zone, heures supplémentaires, renforts et ordre des
  lots décochés puis cochés. `tests/reglages-sections-browser.cjs` (nouveau) :
  chaque chose relevée en (a) retrouvée, un seul « ? », tout s'atteint à la
  souris, chaque réglage s'écrit et se défait comme à la base (règle 19), la
  lecture seule verrouille comme avant.
- **(d) « Détails › Commandes ».** Les commandes retirées du programme sont la
  liste plate de « Chemins › Commandes retirées » : « Retirées du programme »,
  une rangée par commande, « La remettre au programme » au bout ; plus de
  pastilles « ↺ » ; longue, la liste défile dans sa zone ; en lecture seule,
  son geste se cache (`ateliers.js` `rendreClasses`, `visuel.css`,
  `lisible.css`, `lecture-seule.css`, `pastilles.js` ; `ateliers.css`, commun
  avec la version 2, ne change pas). Test : `tests/six-pages-charte-browser.cjs`
  (cinq commandes retirées, la page au budget), `tests/ateliers-browser.cjs`.
- **(e) Les documents.** `docs/decisions.md` (deux lignes du 2026-12-09),
  `docs/CAHIER_DES_CHARGES.md` (« Les sections de « Réglages » tiennent le
  budget de la charte »), ce journal.

## 2026-12-09 — Retouche 45c.1 : « Chemins », les exceptions en une liste plate

Aucun calcul ne change ; la sauvegarde non plus ; `moteur/`, `v2/` et les
jumeaux ne changent pas.

- **(a) « Qui le suit » au budget quand les exceptions sont nombreuses.** Les
  exceptions d'un chemin sont les rangées d'une seule liste plate (règle 11 :
  un cadre, un trait entre deux rangées) ; « Voir ce chemin » et « La remettre
  sur ce chemin » restent au bout de leur rangée. Les classes qui le suivent :
  une liste plate aussi, une classe cochée sur le fond pâle de l'accent, avec
  un trait d'accent à gauche. « Commandes retirées » : une rangée par commande
  retirée, sa pastille, et « La remettre au programme » au bout (avant, une
  suite de pastilles « ↺ »). Plus de suite de cadres séparés dans les trois
  vues d'un chemin ; une phrase d'explication au plus dans chacune, avec ou
  sans vols (`chemins-page.js` `exclues`, `chemins-page.css`, `pastilles.js` ;
  `unite.css`, commun avec la version 2, ne change pas). Test :
  `tests/dernieres-pages-charte-browser.cjs` (une unité fictive où un chemin a
  quinze exceptions et vingt et une commandes, avec un chemin à part et un
  chemin sans commande ; avec ses vols puis à 0 vol, dans les deux thèmes :
  chaque vue au budget, aucune suite de cadres séparés, une phrase au plus sur
  la vue entière, tout s'atteint à la souris, les deux gestes d'une exception
  se font). Il échoue sur la tête d'avant, 497ce92.
- **(b) Ce journal.** Aucune phrase de `docs/CAHIER_DES_CHARGES.md` ne
  devient fausse : il ne change pas.

## 2026-12-08 — Prompt 45c : évolution 35, les dernières pages tiennent le budget de la charte

« Services et équipes » et ses deux fiches, « Chemins », « Réglages »,
« Contrôles » et « Fichiers » tiennent le budget de la règle 8, sans dette,
dans les deux thèmes, sur l'unité fictive et la grande unité fictive :
`pages` de `tests/charte-dette.json` est vide. Rien de ce qui se repliait ne
se perd. Aucun calcul ne change ; la sauvegarde non plus ; `moteur/`, `v2/` et
les jumeaux ne changent pas. (b) est le tableau du rapport, sans commit.

- **(a) La règle 8 réécrite.** `docs/CHARTE_INTERFACE.md` : 150 mots hors
  tableaux et listes, les gestes d'une rangée et les étapes d'un schéma ne
  comptent pas, trois exceptions ; `docs/decisions.md` la date. La mesure
  (`tests/charte-budget-browser.cjs` `mesurer`, `tests/lire-charte.cjs`)
  reconnaît une liste plate et jamais une barre de boutons ; `HORS_BOUTONS`
  part. Test : `tests/charte-mesure-listes-browser.cjs` (nouveau).
- **(c) Services et équipes.** Une liste plate ; « + Ajouter un service »
  ouvre ses champs à la place de la fiche ; « Tous les temps par vol :
  Commandes → » en tête de page. La fiche d'un service : trois onglets
  (« Équipes », « Temps par vol », « Réglages avancés »), les alertes en une
  ligne, le détail derrière le « ? » (`fiches-aide.js`, nouveau,
  `services-page.js`, `services-page.css`, `sim.js`). Tests :
  `tests/dernieres-pages-charte-browser.cjs`, `tests/fiches-aide.test.cjs`
  (nouveaux).
- **(d) La fiche d'une équipe.** Plus rien ne se replie ; les têtes de « Ce
  qu'elle prépare » sont des étiquettes, on coche commande par commande ;
  « Dans l'ordre : » en texte ; les explications, les bilans et les réglages
  qui ne jouent pas derrière le « ? » (`services-page.js`, `jouent-vue.js`).
- **(e) Chemins.** Une liste plate ; trois vues, « Schéma », « Qui le suit »,
  « Commandes retirées » ; « + Ajouter un chemin » ouvre ses champs à la
  place de la fiche ; « Points à regarder ici » devient une ligne qui mène à
  « Contrôles », où entrent les points de l'organisation d'avant avec leur
  geste (`chemins-page.js`, `chemins-page.css`, `ateliers.js`
  `pointsAnciens`, `sim.js` `sourcesProblemes`, `gesteControlesSeul`).
- **(f) Réglages et Contrôles.** Une phrase chacune, l'autre derrière le
  « ? » (`reglages-page.js`, `controles-page.js`) ; « N autres
  informations » ne se déplie plus ; « Rien de bloquant. ».
- **(g) Fichiers.** Deux vues, « Sauvegarde » et « Classeurs Excel » ; un
  seul « ? » porte les quatre « ? », les deux stockages, ce que le calcul ne
  sait pas faire et les limites connues ; un classeur vide est un lien ; un
  lien venu d'ailleurs ouvre « Classeurs Excel » (`fichiers-page.js`
  `poserVues`, `montrerVue`, `vueDuLieu`, `direGarde`, `fichiers-page.css`,
  `sim.js`, `index.html`). `tests/nav.cjs` `classeurs`.
- **(h) Documents.** `docs/decisions.md` (cinq lignes du 2026-12-08),
  `docs/CAHIER_DES_CHARGES.md` (évolution 35, et les lignes d'avant
  annotées), README.

Les tests des pages suivent : ils passent par les onglets, les vues et le
« ? » (`tests/nav.cjs` : `section`, `tousLesTemps`, `aidePage`, `note`,
`pointsAnciens`, `gesteAncien`, `classeurs`…).

---

## 2026-12-07 — Retouche 45b.1 : cinq exceptions à la règle 8 ; « Détails › Vols », la liste d'abord ; retirer une commande depuis sa fiche ; le rapport d'import dans un panneau

Aucun calcul ne change ; la sauvegarde non plus ; `moteur/` et `v2/` ne
changent pas.

- **(a) Règle 8 : cinq exceptions décidées.** `docs/CHARTE_INTERFACE.md` :
  la vue « Étapes » de « Détails › Commandes » (le bouton de chaque étape ne
  compte pas) et « Planche retour » (le ✕ de chaque ligne ne compte pas)
  s'ajoutent ; `docs/decisions.md` les date. La mesure les lit comme
  « Contrôles » (`tests/charte-budget-browser.cjs` `EXCEPTIONS`,
  `HORS_BOUTONS` ; `tests/lire-charte.cjs` les reprend).
- **(b) Détails › Vols.** Les compteurs, la recherche et la liste d'abord, la
  carte du handling après ; la page défile dans sa zone, la fenêtre non ;
  « Le handling ↓ » y mène (`sim.js` `initZonesDesPages`, `allerAuHandling`,
  `index.html`, `lisible.css`). Avec un handling 24 h/24, la liste tombait à
  0 px. Test : `tests/details-vols-charge-browser.cjs` (nouveau).
- **(c) Retirer une commande du programme.** La fiche porte « Retirer du
  programme » sur toute unité, avec ou sans liste des compagnies (le geste
  d'avant le prompt 45b : plus aucune équipe ne la prépare ; « Annuler »,
  ↶), et « Ôter de la liste » avec une liste (l'ancien « Retirer » de la
  fiche) ; chacun dit ce qu'il fait (`commande-fiche.js` `retraits`,
  `commandes-page.js` `retirerDuProgramme`, `commandes-page.css`). Test :
  `tests/commande-retirer-browser.cjs` (nouveau).
- **(d) Le rapport d'import dans un panneau.** Sous l'import, une ligne
  (« Rapport d'import : 30 vols gardés, 15 livraisons écartées. ») et « Voir
  le rapport », qui l'ouvre dans un panneau à côté : les totaux, le classeur,
  chaque liste sous son titre, sans repli ; les repas d'un jour en une
  colonne. Un seul panneau à la fois (`sim.js` `montrerRapportImport`,
  `ouvrirRapportImport`, `import-flights-vue.js` `ligne`, `index.html`,
  `visuel.css`, `import-flights.css`, dont les règles mortes partent).
  Tests : `tests/six-pages-charte-browser.cjs` (le budget juste après un
  import qui écarte des livraisons pour chaque raison),
  `tests/import-flights-browser.cjs`, `tests/vols-page-browser.cjs`.
- **(e) Documents.** `docs/decisions.md` (le retrait d'une commande, le
  rapport en panneau), `docs/CAHIER_DES_CHARGES.md` (« Six pages : la
  retouche 45b.1 »), README.

`accueil.html` ne change que par l'empreinte de `visuel.css`.

---

## 2026-12-07 — Prompt 45b : évolution 34, six pages tiennent le budget de la charte

« Détails » (Commandes, Vols, Stocks et retours), « Programme des vols »,
« Planche retour » et « En direct » tiennent le budget de la règle 8, sans
dette, dans les deux thèmes ; rien de ce qui se repliait ne se perd. Aucun
calcul ne change ; la sauvegarde non plus ; `moteur/` et `v2/` ne changent
pas. (a) est une lecture, sans commit.

- **(b) Détails › Commandes.** Le menu « … » et la colonne « Actions »
  partent (7 colonnes) : une commande se retire dans sa fiche (« Retirer »)
  ou dans « Chemins ». Le nom d'une commande mène à sa fiche. Deux vues,
  « Liste · Étapes » ; « Trier par » remplace les en-têtes à trier, les
  exceptions d'abord. Le « ? » d'une page naît : un bouton de l'en-tête, un
  panneau à côté (`sim.js` `ouvrirPageAide`, `index.html`, `visuel.css`).
  Fichiers : `ateliers.js`, `sim.js`, `index.html`, `visuel.css`,
  `lisible.css`, `onglets.js`.
- **(c) Détails › Vols.** Les trois compteurs choisissent ce que montre la
  liste (`groupeDesVols`) ; « Afficher » et « Tout voir » partent ;
  « Que veut dire « prêts avant » ? » derrière le « ? » ; la ligne du
  handling en chiffres.
- **(d) Stocks et retours.** « Ce qu'une équipe a fini… » derrière le « ? »
  (`temps.js`, commun avec la version 2, n'est pas touché).
- **(e) Programme des vols.** « Formats reconnus » derrière le « ? » ;
  « Par heure · Jour par jour » (`vols-page.js` `parJour`, `compteParJour`,
  `tableauParJour`) ; « Règles d'import » dans un panneau à côté, chaque
  geste un pas de « Annuler » et de ↶ ↷ (`garderPasRegles`) ; le compte
  rendu en une ligne de moins de 12 mots ; « Winrest » ne se lit plus
  (`import-flights-vue.js` `raison`).
- **(f) Planche retour.** Une colonne « Classes ramenées », une case par
  classe avec son étiquette (6 colonnes) ; une classe cochée garde son
  nombre ou écrit 1 ; une ligne d'état de moins de 12 mots ; « Classes :
  facultatif… » derrière le « ? » (`sim.js` `cocherClassePlanche`,
  `vols-page.css`).
- **(g) En direct.** « Légende » ne se déplie plus : la légende, la phrase et
  les gestes de la caméra sont derrière le « ? », à côté de la vue en relief,
  qui ne change pas ; un seul panneau à côté (`direct-panneau.js`,
  `direct.css`, `sim.js`).
- **(h) Calage.** « Arrêter », dans le détail d'un groupe, prend son propre
  attribut (`data-ca-arreter`, `calage-vue.js`) ;
  `tests/calage-groupe-browser.cjs` vise le seul lien de retour.
- **(i) Documents.** `docs/decisions.md` : les deux lignes du 2026-11-19 sur
  les fournisseurs portent « (remplacée le 2026-12-07) ».
  `docs/CAHIER_DES_CHARGES.md` : évolution 34. README.

`tests/charte-dette.json` perd les six pages (`--reecrire`). Tests :
`tests/six-pages-charte-browser.cjs` (nouveau), `tests/vols-page.test.cjs` ;
`tests/direct-legende-browser.cjs` réécrit ; les tests des pages suivent.
`accueil.html` ne change que par l'empreinte de `visuel.css`.

---

## 2026-12-07 — Prompt 45a : évolution 33, les fournisseurs se règlent commande par commande

Décisions du 07/12 (`docs/decisions.md`, sections 4, 6 et 7). (a) est une
lecture, sans commit.

- **(b) Une commande a ses fournisseurs.** Le choix d'une commande s'écrit
  comme une exception à son chemin, étape par étape :
  `fournisseursCommandes: { commande: { étape: { fournisseur: vrai | faux } } }`,
  dans `ory-ateliers-v1` (`ateliers.js` la valide et la garde,
  `fournisseurs.js` : `lireCommandes`, `seFournit`, `pasCommeSonChemin`,
  `reglerCommande`, `commandesDe`, `reglerPourToutes`). Le calcul la lit en
  assemblant ses arguments (`moteur/journee.js`, `cheminsDuCalcul`) : la
  commande suit un chemin dérivé du sien, « chemin · commande ». Le moteur
  n'est pas modifié ; sans exception, le résultat de la base, octet pour
  octet. « Créer une compagnie comme une autre » et « Copier d'une autre
  commande » reprennent les exceptions ; renommer une compagnie les renomme ;
  une compagnie ou une classe retirée emporte les siennes
  (`compagnies-gestes.js`, `commande-fiche.js`). Une exception qui fermerait
  une boucle est refusée ; la lecture a ses plafonds. Tests :
  `tests/fournisseurs-commandes.test.cjs` (nouveau). Relu par l'agent
  code-reviewer.
- **(c) La fiche d'une commande.** « Se fournit chez » devient un réglage :
  une case par fournisseur de l'unité, à chaque étape qui n'en est pas un
  (« — » sinon) ; cocher ou décocher vaut pour cette commande seule ; la
  notification le dit, avec « Annuler » et « Faire pareil pour les N autres
  commandes de <service> », dont la seconde notification dit combien ont
  changé ; « pas comme son chemin » (`commande-fiche.js`,
  `commandes-page.js`, `sim.js`, `visuel.css`). Tests :
  `tests/fiche-fournisseurs-browser.cjs` (nouveau),
  `tests/commande-fiche.test.cjs`, `tests/commande-fiche-browser.cjs`.
- **(d) « Qui se fournit où » s'en va.** « Chemins » perd l'entrée
  « Fournisseurs » et le tableau (`fournisseurs.js`, `chemins-page.js`,
  `chemins-page.css`). Tout ce qui y menait ouvre la fiche d'une commande,
  le clavier sur la case du fournisseur : la ligne d'un chemin, un lien de
  fournisseur, le tableau d'une étape « Fournisseur », un lien tiré depuis
  un fournisseur, la fiche d'un fournisseur (`services-page.js`), le point
  de « Contrôles » d'un fournisseur sans équipe (`controles-page.js`,
  `commandes-page.js` : `ouvrirFiche(id, vise)`). Un client « en partie »
  n'est plus un point (`avis.js`, `sim.js`). Dette de la règle 8 à la
  baisse : « Chemins », boutons 10 → 8 ; « Services et équipes », mots
  20 → 16 ; « Contrôles », mots 159 → 158. Tests :
  `tests/fournisseurs-browser.cjs` (réécrit : une sauvegarde d'avant « en
  partie » restaurée puis réexportée, les liens),
  `tests/chemins-fournisseurs-browser.cjs`, et les tests de « Chemins », de
  « Contrôles », du graphe et des captures de l'évolution 24, au mot nouveau.
- **(e) La charte, règle 8.** Sa dernière phrase : « Trois exceptions
  décidées : … ; « Contrôles », où le bouton de chaque point ne compte pas
  parmi les boutons. » `tests/charte-budget-browser.cjs` ne compte plus les
  boutons d'un point de « Contrôles » (`HORS_BOUTONS`) ; la dette de
  « Contrôles » baisse (boutons 2 → 0).
- **(f) La remise à zéro en deux temps.** « Tout sauvegarder » télécharge et
  la question reste ouverte ; elle dit « Sauvegarde téléchargée à HH:MM.
  Vérifiez qu'elle est bien enregistrée. », et son bouton plein devient
  « Remettre à zéro » ; plus d'effacement 600 ms après le téléchargement
  (`fichiers-page.js`, `sim.js`). Tests : `tests/fichiers-remise-browser.cjs`,
  `tests/fichiers-page.test.cjs`.
- **(g) Le registre et la doc.** Trois lignes datées du 07/12 dans
  `docs/decisions.md` ; `docs/CAHIER_DES_CHARGES.md` (« Les fournisseurs se
  règlent commande par commande ») ; `README.md`. `docs/FORMATS_EXCEL.md` ne
  change pas : aucun classeur ne parle des fournisseurs.

## 2026-12-04 — Retouche 50b.1 : un calage gardé est « à jour » ; la carte de « Fichiers »

- **(h) Une seule signature.** `moteur/apprendre.js` : `signatureDuCalage`
  dit ce que suppose un calage, aux règles d'import de l'unité ;
  l'apprentissage, la page « Calage » (`calage-page.js`), « Période »,
  « Contrôles » et `outils/apprendre-calage.cjs` s'en servent. Avant, la page
  signait aux règles par défaut : sur une unité qui a ses propres règles
  d'import, un calage se disait « à refaire : les règles d'import ont
  changé » dès qu'il était gardé. Ce que l'apprentissage garde ne change
  pas (l'outil rend le même calage, octet pour octet) ; un calage gardé
  avant redevient « à jour » s'il n'a rien d'autre à refaire. Le message
  d'un apprentissage sans correspondance nomme « Rôles et services ».
  Tests : `tests/calage-regles-browser.cjs` (nouveau), une unité fictive qui
  a ses règles d'import (`tests/calage-17-fictif.cjs`),
  `tests/apprendre-calage.test.cjs`.
- **(i) La carte « Sauvegarder tout votre travail ».** Sur « Fichiers »
  (`fichiers-page.js`, `fichiers-page.css`, `sim.js`, `index.html`) : « Dans
  ce navigateur : 0,52 Mo sur 5 Mo environ. » (la place que l'outil prend,
  un seul nombre, au centième) au lieu de « Tout vit dans ce navigateur —
  exportez pour ne rien perdre. » ; « Sans les vols : ni les mois passés. »
  au lieu de « Le site et ses vols, ou le site seul. » ; le bouton
  « Remettre l'outil à zéro » et sa question (trois réponses : « Tout
  sauvegarder, puis remettre à zéro », « Remettre à zéro sans
  sauvegarder », « Annuler », le clavier sur la dernière). Elle efface
  chaque entrée de l'outil dans ce navigateur, la révision des onglets en
  dernier (sinon le garde de `stockage.js` refuse la suite) ; le tiroir de
  la version 2 et les entrées d'un autre site restent. Grisé en « Lecture
  seule ». La sauvegarde prend deux tiers de la largeur : ses quatre
  boutons tiennent sur une ligne à 1 366 px. La page compte 150 mots ;
  `tests/charte-dette.json`, « u-sauvegarde » : boutons 7 → 8. Décision du
  04/12 (`docs/decisions.md`, troisième ligne). Tests :
  `tests/fichiers-remise-browser.cjs` (nouveau),
  `tests/fichiers-page.test.cjs`, `tests/vols-sauvegarde-browser.cjs` (la
  ligne sous les boutons).
- **(j) Le reste.** Dans « Mois passés » de la page « Calage »
  (`calage-page.js`, `visuel.css`), l'état d'un mois a une couleur par
  partie, avec son mot (charte, règle 16) : « N cases écartées » prend
  celle de « à refaire », « complet » celle de « tient les seuils »,
  « vols sans heures » reste en gris (`partiesDeLEtatDuMois`). Le ménage :
  `periode.css` perd les règles de l'ancien panneau « Réel et calage » et
  trois autres qui ne servaient plus (le choix d'export de la Synthèse, une
  phrase et une aide du tableau de « Période ») ; `docs/DESIGN_SYSTEM.md`
  ne nomme plus « Réel et calage » ; `outils/batterie.cjs` perd les durées
  de `calage-formes-browser.cjs` et `captures-evolution-17-browser.cjs`,
  retirés au PROMPT 50b. Le message de `moteur/apprendre.js` (« Rôles et
  services ») est venu avec (h). Tests : `tests/calage-page.test.cjs`,
  `tests/calage-page-browser.cjs` (les couleurs).
- **(k) La charte, relue.** Les mêmes mots partout (règles 24 et 25) : la
  colonne « Mois passés » des calages gardés (avant « Mois appris ») ;
  « Écart moyen par jour (ETP) » dans le détail d'un groupe ; « Non
  simulé » dans « Ce qu'il couvre » et dans la notification des groupes
  ajoutés (avant « Hors simulation ») ; la référence « moteur » des
  formules essayées se dit « le calcul tel quel » ; un jour se dit en mots
  dans « Écarter un jour… » et « Remettre dans le calcul… » ; le point de
  « Contrôles » dit « dans aucun groupe de rôles » ; « Fichiers » et la
  restauration disent « mois passés » (`sim.js`, `calages-gardes.js`). Un
  nom de calage refusé dit quoi faire, vide ou trop long (règle 21,
  `refusDuNom`). En tête de `calage-page.js`, pourquoi il dépasse 800
  lignes. Tests : `tests/calage-page.test.cjs`,
  `tests/calage-page-browser.cjs`, `tests/calage-groupe-browser.cjs`,
  `tests/calage-controles-browser.cjs`, `tests/calage-sauvegarde-browser.cjs`,
  `tests/calages-gardes.test.cjs` ; le budget de chaque écran, dans les
  deux thèmes, se lit dans le journal de `tests/calage-page-browser.cjs`,
  `tests/fichiers-remise-browser.cjs` et `tests/calage-controles-browser.cjs`.

## 2026-12-04 — Prompt 50b : évolution 32, seconde moitié, la page « Calage »

Décisions du 04/12 (`docs/decisions.md`). Le calage a sa page, « Calage »,
dans « Régler », entre « Réglages » et « Contrôles » ; « Période » ne fait
que lire l'effectif prévu du calage utilisé. `v2/`, `moteur/noyau.js` et les
fichiers identiques à leur jumeau de `v2/` ne changent pas. Sans calage
gardé, « Période », son classeur et la Synthèse se lisent comme avant.

- **(b) La page au menu.** `onglets.js` : « Calage », entre « Réglages » et
  « Contrôles » ; la règle 2 de la charte et la section 6 des décisions le
  disent. `visuel.css` : quinze entrées tiennent à 1 366 × 768. Les tests du
  menu suivent.
- **(c) Le verdict et les cases écartées.** `moteur/apprendre.js` : le
  verdict juge le total de l'unité sur trois seuils (l'écart moyen par
  jour, le biais, la fourchette) ; le critère « chaque ligne fait mieux que
  la constante et que le calcul seul » sort ; chaque groupe de rôles dit son
  état (calé, le calcul tel quel, comme les mois passés, non simulé).
  `moteur/reel.js` : une case incohérente du classeur standard (des heures
  supp plus grandes que les heures réalisées, une heure négative, des heures
  supp sans heures réalisées) est écartée avec sa raison au lieu de refuser
  le fichier ; `mois-appris.js` garde les cases écartées de chaque mois.
  **À savoir** (relecture du code) : un fichier qui a des heures supp (plus
  de 0) à côté d'heures réalisées vides, réimporté, garde maintenant une
  case écartée avec sa raison, et la paire entière est vidée ; avant, les
  heures standard de la paire restaient inconnues, sans raison gardée. Ce
  que le mois garde change donc à la réimportation ; un mois gardé avant ne
  change pas tant qu'il n'est pas réimporté.
- **(d) La page.** `calage-page.js`, `calage-page.css` (nouveaux) : les
  calages gardés, les mois passés, « Nouveau calage », et un panneau à côté
  (« Ajouter des mois », un calage et ses groupes, un mois, « Rôles et
  services », l'aide) ; `calage-vue.js` : le détail d'un groupe de rôles et
  « Rôles et services ». Chaque geste se défait.
- **(e) « Période » lit le calage utilisé.** Le panneau « Réel et calage »
  quitte « Période » ; une ligne mène à la page « Calage » ; l'effectif
  prévu, la courbe et la Synthèse viennent du calage utilisé. La politique
  d'avant devient, une fois, un calage gardé, utilisé et « à refaire », puis
  quitte « ory-calage-v1 ». Le classeur dit « heures inconnues » (avant,
  « heures écartées »). Un fichier d'heures d'avant s'ajoute par « Ajouter
  des mois ».
- **(f) « Fichiers » et « Contrôles ».** La rangée « Classeur
  d'apprentissage » (son lien « Dans Calage → » ouvre « Ajouter des mois ») ;
  trois sortes de points de « Contrôles », chacun avec le bouton qui ouvre
  son panneau. La place prise et « Remettre l'outil à zéro » sont arrêtés :
  leurs textes dépassent le budget de la règle 8 de la charte sur
  « Fichiers » (rapport du prompt, section 9).
- **(g) Le registre et la doc.** `docs/decisions.md` (deux lignes du
  04/12), `docs/CAHIER_DES_CHARGES.md` (la seconde moitié, et ce que devient
  chaque chose du panneau « Réel et calage »), `docs/FORMATS_EXCEL.md` (les
  cases écartées, le « Lisez-moi » du modèle), `docs/BANC_ESSAI.md` (le
  verdict), `README.md`, ce journal.

Tests nouveaux : `tests/calage-page.test.cjs`,
`tests/calage-page-browser.cjs`, `tests/calage-groupe-browser.cjs`,
`tests/periode-calage-browser.cjs`, `tests/calage-controles-browser.cjs`.
Retirés : `tests/calage-formes-browser.cjs` et
`tests/captures-evolution-17-browser.cjs` (le panneau qu'ils parcouraient
n'est plus ; `tests/calage-groupe-browser.cjs` reprend leurs vérifications
dans la page « Calage »).

## 2026-12-03 — Prompt 50a : évolution 32, première moitié, les données du calage se gardent

Décisions du 01/12 et du 03/12 (`docs/decisions.md`). Le calage a ses propres
entrées : des mois passés, avec leurs vols et leurs heures réelles, gardés
dans l'outil ; les heures arrivent dans un classeur standard ; les calages se
gardent. Cette première moitié pose les données, le calcul et l'outil :
aucune page ne change, `v2/` et `moteur/noyau.js` non plus. Pour les mêmes
réglages et les mêmes vols, aucun résultat ne change (journée, période,
calage d'aujourd'hui) ; une sauvegarde sans les deux nouvelles entrées
s'exporte comme avant, octet pour octet.

- **(b) Le classeur standard d'apprentissage.** `moteur/reel.js` lit la
  feuille « Heures » (date, secteur, rôle, heures réalisées et heures supp,
  titulaires et intérim) : heures standard = réalisées − supp ; ses refus ;
  une cellule vide n'est pas un zéro ; le format d'avant, à l'identique.
  `mois-appris.js` (nouveau) : le modèle vide, la lecture du classeur et
  d'un export de l'ERP, mois par mois. Tests :
  `tests/classeur-apprentissage.test.cjs`.
- **(c) Les mois appris se gardent.** L'entrée « ory-apprentissage-v1 »
  (`mois-appris.js`) : ajouter (ce qui serait remplacé d'abord), retirer,
  remettre, lister, la place de chaque entrée ; douze mois et un programme
  d'un mois : 0,86 Mo. Tests : `tests/mois-appris.test.cjs`,
  `tests/apprentissage-fictif.cjs` (des mois fictifs).
- **(d) Apprendre sur les mois appris.** `moteur/apprendre.js` (nouveau) :
  les mois joués par blocs avec `moteur/periode.js`, pas à pas, comparés,
  calés, la politique, le verdict hors échantillon contre les seuils, la
  signature ; `moteur/calage-periode.js` : `calerEtPrevoir` (le rapport de
  `caler`, inchangé, et les prévisions hors échantillon de chaque jour).
  `outils/apprendre-calage.cjs` (nouveau). Tests :
  `tests/apprendre-calage.test.cjs`.
- **(e) Les calages gardés.** `calages-gardes.js` (nouveau), l'entrée
  « ory-calages-v1 » : vingt au plus, un utilisé ou aucun ; garder,
  renommer, supprimer, remettre, utiliser ; « à refaire » quand ce qu'un
  calage suppose a changé ; la reprise de la politique d'avant (non
  branchée). Tests : `tests/calages-gardes.test.cjs`.
- **(f) La sauvegarde porte les deux entrées.** `sim.js` (`PARTIES`, l'export,
  la restauration), `secours.html` (sa liste), `mois-appris.js` (l'entrée
  écrite à la fin du fichier, un mois par ligne), `index.html` (les trois
  modules, chargés). « Exporter sans les vols » laisse de côté les mois
  appris et garde les calages ; une sauvegarde sans mois appris garde ceux
  du navigateur, en le disant ; sans calages gardés, ceux du navigateur s'en
  vont. Tests : `tests/calage-sauvegarde-browser.cjs` ; valeur attendue
  changée : `tests/etat-sauvegarde.test.cjs` (onze parties au lieu de neuf).
- **(g) Un seul regroupement des livraisons.** `moteur/import-flights.js`
  exporte `livraisonsDe`, `lireQte`, `typeDe` ; `vols-enregistres.js` s'en
  sert et perd sa copie. Les mêmes entrées, les mêmes vols relus et la même
  période : `tests/regroupement-livraisons.test.cjs`.
- **(h) Le registre et la doc.** `docs/decisions.md` (les quatre lignes du
  01/12 et du 03/12), `docs/FORMATS_EXCEL.md` (le classeur standard),
  `docs/BANC_ESSAI.md` (§ 10, « Apprendre sur des mois passés »),
  `docs/CAHIER_DES_CHARGES.md` (évolution 32, première moitié),
  `README.md`, ce journal.

## 2026-12-03 — Retouche 44.1 : à 0 vol, une commande fixe se lit

Décision du 03/12 (`docs/decisions.md`). Avant, à 0 vol, chaque page de
« Lire » cachait son contenu et disait « Aucun vol. Importez votre programme
pour lire cette page. », même quand une commande fixe donnait des départs :
le calcul, lui, se faisait déjà. `moteur/`, `v2/`, `ateliers.js`,
`vols-enregistres.js` et les fichiers des pages de « Lire » ne changent pas ;
aucun calcul ne change ; le format de sauvegarde non plus.

- **(f) La journée des commandes fixes se lit.** À 0 vol, si la journée
  calculée a au moins un départ fixe, les pages de « Lire » montrent leur
  contenu, comme avec des vols : la journée n'a que les commandes fixes
  (`sim.js`). Sans départ fixe, le message et son bouton, comme avant. La page
  ne gagne aucune phrase : la barre du haut dit « commandes fixes seules »,
  avec l'infobulle « Aucun vol importé : la journée ne montre que les
  commandes fixes. Ouvrir « Programme des vols ». » (`vols-page.js`,
  `origine`), de la couleur de « aucun vol » (`visuel.css` : la même règle).
  Le mot suit la journée : une commande fixe ajoutée, retirée, ses jours, un
  import, « Retirer les vols ». Rien d'autre ne change à 0 vol : le nombre de
  vols reste 0, « Charger des vols d'exemple » reste proposé, l'étape des vols
  de l'accueil reste « à faire », « Contrôles » garde « il ne manque que les
  vols ». L'unité garde ce que sa sauvegarde disait. Tests :
  `tests/commandes-fixes-seules-browser.cjs`,
  `tests/charte-fixes-seules-browser.cjs` (les mesures des tests de la
  charte, sur les pages de « Lire » dans ce nouvel état, dans les deux
  thèmes), `tests/vols-page.test.cjs` ; les captures :
  `tests/captures-retouche-44-1-browser.cjs`. Valeur attendue changée :
  `tests/zero-vol-browser.cjs`, scène 3 (la Synthèse montre la journée des
  commandes fixes, au lieu de « Aucun vol »).
- **(g) Le registre et la doc.** `docs/decisions.md` (la ligne du 03/12),
  `docs/CAHIER_DES_CHARGES.md` (évolution 30 (b) et (d), la liste des
  captures), `README.md`, ce journal.

## 2026-12-02 — Prompt 44 : évolution 30, les vols restent

Décisions du 30/11. Les vols importés ne vivaient que le temps de la page :
une actualisation les perdait, et l'outil revenait de lui-même aux vols
d'exemple. Trois règles : les vols importés restent ; l'outil ne charge
jamais de vols d'exemple de lui-même ; les vols entrent dans le fichier de
sauvegarde. Pour les mêmes réglages et les mêmes vols, le résultat est celui
d'avant, octet pour octet, dans la page comme par
`outils/simuler-periode.cjs`. `moteur/` et `v2/` ne changent pas.

- **(a) Les vols importés s'enregistrent.** À l'import, le programme
  s'enregistre dans le navigateur, sous une entrée neuve (`ory-vols-v1`),
  avant le rattachement aux compagnies, avec le nom du fichier et la date de
  l'import ; les règles de tri, la liste des compagnies et les commandes
  fixes s'appliquent à la lecture. L'entrée est compacte : un programme au
  modèle garde ses lignes, une par vol ; un export de l'ERP garde une fiche
  par livraison, avec les seuls champs que l'import lit — jamais un prix, un
  montant ni une remarque (un export fictif de vingt mille lignes : environ
  40 Ko). À l'ouverture, le programme est relu, au jour choisi (une
  préférence, gardée à part). Un nouvel import remplace le programme en un
  seul pas : ↶ rend celui d'avant. « Programme des vols » dit ce qui est
  chargé et porte « Retirer les vols », qui se défait. La garde contre deux
  onglets couvre l'entrée. Si le navigateur refuse l'écriture, faute de
  place, les vols restent en mémoire et une notification le dit. Le code qui
  enregistre, relit et valide prend le nom de l'entrée en paramètre.
  `vols-enregistres.js` (nouveau), `sim.js`, `vols-page.js`,
  `vols-page.css`, `index.html` ; `tests/vols-enregistres.test.cjs`,
  `tests/vols-restent-browser.cjs`, `tests/export-fictif.cjs` (nouveaux).
  Valeur attendue changée : `tests/menu-browser.cjs`, après un rechargement,
  attend les treize entrées du menu (le programme daté reste, « Période »
  aussi), au lieu de douze.
- **(b) Plus de vols d'exemple d'office.** Sans programme enregistré, l'outil
  s'ouvre avec 0 vol : ni l'ouverture, ni une actualisation, ni la
  restauration d'une sauvegarde, ni « Retirer les vols » ne chargent les vols
  d'exemple ; les vols d'essai disparaissent avec eux. « Charger des vols
  d'exemple », sur « Programme des vols », n'est visible qu'à 0 vol ; une
  fois chargés, ils s'enregistrent comme les autres, se disent « Vols
  d'exemple » et n'entrent pas dans la liste des compagnies. À 0 vol, le
  calcul se fait (une commande fixe donne ses départs) ; chaque page de
  « Lire » dit « Aucun vol. Importez votre programme pour lire cette page. »,
  avec le bouton « Programme des vols » ; l'accueil garde son guide,
  « Contrôles » garde « il ne manque que les vols ». L'ancien bouton qui
  rechargeait la démonstration n'existe plus. `sim.js`, `index.html`,
  `visuel.css`, `vols-page.css` ; `tests/zero-vol-browser.cjs` (nouveau).
  77 tests navigateur comptaient sur les vols d'exemple à l'ouverture : ils
  les chargent eux-mêmes, par un seul utilitaire (`tests/vols-exemple.cjs`).
  Valeurs attendues changées : le nom à l'écran, « Jeu de démonstration »,
  devient « Vols d'exemple » (dix tests) ; deux tests passent par « Retirer
  les vols » puis « Charger des vols d'exemple » au lieu de l'ancien bouton.
- **(c) La sauvegarde porte les vols.** Le fichier de sauvegarde gagne
  l'entrée des vols, la dernière, avec le jour affiché, une ligne par vol ou
  par livraison ; sans vols, le fichier est celui d'avant, à l'octet près.
  « Fichiers » a deux exports : « Tout sauvegarder » (le site et ses vols ;
  le mot de l'état de sauvegarde fait de même) et « Exporter sans les vols »
  (le site seul, le fichier d'avant cette évolution). Restaurer une
  sauvegarde qui porte des vols : ils remplacent ceux du navigateur ; une
  sauvegarde qui n'en porte pas : les vols du navigateur restent, et la
  notification le dit. L'entrée est validée à la restauration : une valeur
  fausse refuse le fichier, en disant quoi corriger. À 0 vol, l'unité garde
  ce que sa sauvegarde disait (l'effectif calculé, les commandes d'une équipe
  « par compagnie ») : une sauvegarde d'avant, restaurée dans un navigateur
  vide puis exportée sans geste, est rendue à l'identique. La page de secours
  exporte les vols aussi. Les outils (`simuler-periode`, `simuler-journee`,
  `caler-periode --travail`), sans fichier de vols, prennent ceux de la
  sauvegarde ; avec un fichier, c'est lui qui compte ; sans l'un ni l'autre,
  ils le disent et s'arrêtent. `vols-enregistres.js`, `sim.js`,
  `ateliers.js`, `index.html`, `secours.html`, les trois outils ;
  `tests/vols-sauvegarde.test.cjs`, `tests/vols-sauvegarde-browser.cjs`
  (nouveaux). `tests/charte-dette.json` : l'écart de boutons de « Fichiers »
  monte d'un (7). Valeurs attendues changées : `tests/journee.test.cjs`
  (l'outil avec la seule sauvegarde ne rend plus son usage, il dit que la
  sauvegarde ne porte pas de vols) ; `tests/etat-sauvegarde-browser.cjs`
  (« Tout sauvegarder » et la page de secours rendent les neuf entrées, puis
  les vols importés ; « 9 parties téléchargées, avec les vols. ») ;
  `tests/plan-hors-menu-browser.cjs` (après la restauration d'une sauvegarde
  d'avant, « Tout sauvegarder » rend les mêmes parties, et les vols gardés).
  Repris sans valeur changée : `compagnies-defaire` et `compagnies-liste`
  exportent le site seul ; `pastilles` et `reglages-page`, qui comparent deux
  navigateurs, mettent de côté l'heure de l'import ; `camion-sans-chargement`
  fait un réglage d'équipe avant d'exporter.
- **(d) Ce que l'outil dit des vols.** La barre du haut dit d'où vient la
  journée, à côté de l'état de sauvegarde : « aucun vol », « vols d'exemple »
  ou « vols importés le 12/03 ». Un clic mène à « Programme des vols » ;
  l'infobulle dit la phrase entière ; sur une barre étroite, seule la date se
  retire. L'état de sauvegarde compte un import comme un changement à
  sauvegarder (un retrait et des vols d'exemple chargés aussi) : « Non
  sauvegardé », puis « Sauvegardé » après « Tout sauvegarder ». `vols-page.js`
  (`origine`), `sim.js`, `index.html`, `visuel.css`, `etat-sauvegarde.js` (son
  commentaire) ; `tests/vols-origine-browser.cjs` (nouveau),
  `tests/vols-page.test.cjs`. Valeur attendue changée :
  `tests/etat-sauvegarde-browser.cjs` (après une restauration puis un import,
  « Non sauvegardé » au lieu de « Sauvegardé » ; l'export rend « Sauvegardé »).
  Un test fragile rendu sûr : `captures-direct`, `captures-disposition` et
  `captures-correction-21` fermaient les notifications une à une ; depuis
  (a), l'import en pose une qui se ferme d'elle-même et pouvait disparaître
  entre deux clics. Ils les ferment d'un seul geste.
- **(e) Le registre, la doc.** `docs/decisions.md` gagne les deux décisions du
  30/11 (les vols restent ; plus de vols d'exemple d'office).
  `docs/CAHIER_DES_CHARGES.md`, `docs/BANC_ESSAI.md` (les outils sans fichier
  de vols), `README.md` (la commande de la batterie complète s'écrit avec
  `--a-la-fois auto`). Ce journal reçoit aussi l'entrée du prompt 48 et de sa
  retouche 48.1, que leur fil n'avait pas écrite.
  `tests/captures-evolution-30-browser.cjs` (nouveau) fait les captures de
  contrôle sur l'unité fictive, aux deux tailles et dans les deux thèmes :
  chaque page de « Lire » à 0 vol, « Programme des vols » dans ses trois
  états, la barre du haut dans ses trois états.

## 2026-12-02 — Retouche 49.1 : une commande déjà en retard est protégée aussi

Décision du 02/12 : une équipe n'enchaîne pas quand cela ferait finir une
commande prête après son échéance, plus tard que dans l'ordre de sa liste.

- **(g) La condition.** `moteur/production.js`, `lotEnchaine` : l'équipe
  refuse d'enchaîner dès qu'un lot prêt finirait après son échéance et plus
  tard que dans l'ordre de sa liste — le lot qui aurait fini à l'heure, comme
  avant, et maintenant le lot déjà en retard. Un lot en retard qui finit à la
  même heure, ou plus tôt, ne bloque rien. Le reste de la règle ne change
  pas ; une commande pas encore prête reste hors de ce que l'équipe sait.
  Règle coupée (`enchainer: false`, `--sans-enchainer`), le résultat reste
  celui de la base d'origine, octet pour octet. La décision dans
  `docs/decisions.md`. La preuve : sur les trois unités fictives dont le
  Montage est saturé, aucune commande ne finit plus tard après son échéance
  et le plus grand retard ne monte pas — la règle n'enchaîne plus rien sur
  l'unité fictive et la grande (le résultat de la règle coupée, octet pour
  octet), une seule commande sur celle dont le Montage tient une ligne par
  commande ; une unité fictive neuve, qui n'est pas saturée (une ligne par
  commande au Montage, les vols de la journée sans retard), où les
  changements de compagnie passent de 17 à 7, sans aucune commande en retard.
  Une mesure de plus : les allers-retours entre compagnies (« une compagnie,
  une autre, retour à la première »), de 4 à 0 sur l'unité non saturée.
  Tests : `enchainement.test.cjs`, `enchainement-preuve.test.cjs`,
  `enchainement-browser.cjs`, `enchainement-fictif.cjs` ; les tests qui
  tenaient « une commande déjà en retard n'est pas protégée » tiennent le
  contraire. Les références relevées avant la règle restent rejouées règle
  coupée, sans changer. `docs/CAHIER_DES_CHARGES.md` (M30, la condition, la
  limite, le tableau des mesures) et le README.
- **(h) La page dit que la règle joue.** « Fichiers », « Ce que le calcul ne
  sait pas faire », les limites connues : une ligne de plus — une équipe
  enchaîne les commandes d'une même compagnie quand cela ne met rien en
  retard ; le calcul ne compte aucun temps pour changer de compagnie, donc
  cela change l'ordre et les heures de fin, pas le nombre de personnes. Rien
  d'autre ne change dans la page (`index.html`). Test :
  `fichiers-page-browser.cjs` (la ligne est là, une seule de plus).
- **(i) `tests/captures-direct-browser.cjs` ne peut plus attendre sans fin.**
  Pour lire l'ordre des tracés, le test attendait deux images de plus sans
  les demander. Or, la journée en pause et la caméra au repos, la vue en
  direct ne se redessine que si on le lui demande ; elle ne s'anime
  d'elle-même que par le contour du goulot du moment, qui pulse. Avec la
  règle du PROMPT 49, à l'heure du pic de l'unité fictive (03:00), le goulot
  de la cuisine était fini depuis 01:38 (03:00 dans la journée d'avant la
  règle) : plus rien ne bougeait — c'est normal, pas un défaut de la page —
  et le test ne rendait pas la main. Il demande maintenant chaque image, et
  l'attend 5 s au plus : un échec dit quelle image manque, et l'état de la
  vue. Il découpe aussi les images d'une scène sans aucun trait (chaque
  étiquette sur son ancre) par leurs cartouches. Aucun fichier de la page ne
  change.
- **(j) `docs/BANC_ESSAI.md` dit `--sans-enchainer`.** À `simuler-journee`
  (§ 1) et à `simuler-periode` (§ 9) : l'option coupe la règle
  d'enchaînement et rend la journée ou la période d'avant la règle ; la
  sortie ne change pas de forme et ne note pas l'option, l'outil la dit sur
  la sortie d'erreur. À `caler-periode` (§ 10) : l'option ne vaut que pour ce
  que l'outil rejoue, le calage du travail (`--travail`), et il faut la même
  des deux côtés. Un avertissement : une période ou une journée jouée avant
  la règle ne se compare à une nouvelle que rejouée, ou avec
  `--sans-enchainer` ; une période jouée avec la première condition de la
  règle (du 01/12 au 02/12) se rejoue.

Le calcul change : par défaut, une équipe n'enchaîne plus quand une commande
déjà en retard finirait plus tard. Règle coupée, rien ne change. `v2/`,
`moteur/noyau.js` et le format de la sauvegarde ne changent pas.

## 2026-12-01 — Prompt 49 : une équipe enchaîne les commandes d'une même compagnie (évolution 31)

Décision du 01/12 : une équipe enchaîne les commandes d'une même compagnie
tant que cela ne met aucune autre commande en retard ; sinon la commande la
plus urgente passe devant.

- **(b) La règle.** Dans la boucle d'une équipe qui prépare des commandes (à
  la main, robot), `moteur/production.js` : une équipe qui vient de finir un
  lot prend, avant le lot que sa liste lui donnait, le premier lot prêt qui a
  une compagnie en commun avec lui, si aucun de ses lots prêts ne finit après
  son échéance alors qu'il aurait fini avant dans l'ordre de sa liste ; elle
  juge avec ses lots prêts, ses personnes présentes, ses pauses et la fin de
  son poste. Un lot de plusieurs compagnies est de chacune. Le handling, ses
  tournées, la plonge et l'avance d'un robot sur la ligne de la suivante
  gardent leur ordre. La règle joue par défaut, sans réglage dans la page ;
  l'interrupteur du moteur `enchainer: false` la coupe (`moteur/periode.js`
  le porte à chaque journée d'une période), et la journée est alors celle
  d'avant, octet pour octet. Les trois outils la coupent par
  `--sans-enchainer` (`outils/simuler-journee.cjs`,
  `outils/simuler-periode.cjs`, `outils/caler-periode.cjs` pour `--travail`).
  Tests : `enchainement.test.cjs`, `enchainement-browser.cjs` et
  `enchainement-fictif.cjs` (neufs) ; les tests qui tiennent une référence ou
  des heures relevées avant la règle les rejouent règle coupée, sans changer
  leur valeur attendue : les tests Node par l'interrupteur ou l'option, les
  tests navigateur en posant l'interrupteur sur le moteur de la page
  (`couperDansLaPage`, `enchainement-fictif.cjs`). Aucune valeur attendue ne
  change.
- **(c) La preuve.** L'unité fictive et la grande unité fictive, trois jours,
  règle coupée puis en marche : les changements de compagnie baissent (7 → 6),
  les commandes en retard (14 → 12, 16 → 14) et le plus grand retard (226,8 →
  156,8 min) ne dépassent pas ceux d'avant ; les effectifs calculés, les
  heures des équipes qui préparent et les heures sup ne changent pas. Le cas
  gardé : une unité dont le Montage tient une ligne par commande (12 → 4
  changements, mais un plus grand retard de 187,7 → 222,1 min : une commande
  déjà en retard n'est pas protégée). Test `enchainement-preuve.test.cjs`
  (neuf).
- **(d) Les documents.** La décision dans `docs/decisions.md` ; la règle, sa
  condition, ses limites, l'interrupteur et `--sans-enchainer` dans
  `docs/CAHIER_DES_CHARGES.md` (M30 et « Une équipe enchaîne les commandes
  d'une même compagnie ») ; le README.

Le calcul change : par défaut, l'ordre des lots d'une équipe qui a de quoi
enchaîner, et ce qui en découle. Règle coupée, rien ne change. `v2/`,
`moteur/noyau.js` et le format de la sauvegarde ne changent pas.

## 2026-12-01 — Prompt 48 et retouche 48.1 : la batterie complète à plusieurs tests à la fois

Cette entrée est écrite par le PROMPT 44 : le PROMPT 48 et sa retouche ne
touchaient pas ce journal, pour se fusionner sans raccord.

- La batterie complète joue plusieurs tests navigateur à la fois :
  `--a-la-fois N|auto`, où « auto » vaut une fois et demie le nombre de
  cœurs, arrondi, entre 1 et 8.
- Un test qui échoue à plusieurs est rejoué seul à la fin. La ligne finale
  compte les tests rejoués seuls : « FIN n OK, m ÉCHEC, r rejoués seuls ».
- `--tranche K/N` partage la batterie en tranches stables et équilibrées (la
  suite Node dans la tranche 1), et `--lister` montre ce qu'une tranche
  jouerait. Le temps attendu de chaque test est écrit dans l'outil.
- Les règles, le skill verification-loop et `testing.md` donnent maintenant
  `node outils/batterie.cjs --commit HEAD --a-la-fois auto`. La section 6 du
  rapport liste les tests rejoués seuls.
- `fournisseurs-browser.cjs` attend que la notification de l'import soit
  partie avant de cliquer. Il était instable seul.
- Sans option, la batterie fait exactement comme avant. Sur 4 cœurs, elle
  prend environ 17 min avec « auto », contre 1 h 25 un par un.

`outils/batterie.cjs`, `tests/batterie.test.cjs`, `docs/BANC_ESSAI.md`
(§ 12), `.claude/rules/simms.md`, `.claude/skills/verification-loop`,
`.claude/rules/ecc/common/testing.md`, `tests/fournisseurs-browser.cjs`.

## 2026-12-01 — Retouche 42.2 : le raccord avec le PROMPT 43 ; « Ouvrir la commande » depuis le Planning

- **(r) Le raccord.** La branche par défaut (le PROMPT 43, fusion `a8f04eb`)
  est fusionnée dans la branche du PROMPT 42 par un commit de fusion. Trois
  fichiers étaient en conflit, et chacun garde les deux changements :
  `index.html` (les balises des deux côtés, puis les empreintes refaites),
  ce journal (les deux entrées, entières), `docs/CAHIER_DES_CHARGES.md` (les
  deux sections : la fiche d'une commande, les pages « Lire »). `README.md`,
  `tests/charte-dette.json`, `tests/captures-evolution-27-browser.cjs` et
  `tests/menu-browser.cjs` se sont fusionnés seuls, les deux changements
  gardés. Aucun autre fichier du PROMPT 43 ne change.
- **(r) « Ouvrir la commande ».** Le panneau d'une barre du Planning a, sous
  « Ouvrir l'équipe », « Ouvrir la commande » : il ouvre « Commandes » sur la
  fiche de la commande de la barre ; une barre qui en porte plusieurs a un
  bouton par commande, nommée. Fichiers : `planning-vue.js`, `index.html` ;
  test `planning-commande-browser.cjs` (neuf) ; le README et le cahier des
  charges.
- **(s) Le test de fumée (retouche 42.3).** `tests/browser-smoke.cjs` ouvre
  « Tout le détail » de la Synthèse avant d'y lire les comptes, « Ce qui part
  en retard » et la phrase de tête, que le PROMPT 43 y a portés (mêmes
  valeurs) ; il lit aussi, sur la page, « Vols chargés à l’heure » et les
  commandes en retard.

Aucun calcul ne change ; `moteur/` et `v2/` ne changent pas ; la sauvegarde
ne change pas de format.

## 2026-12-01 — Retouche 42.1 : la liste se fait sur les réglages ; la liste lisible à côté de la fiche

- **(g) La liste se fait sur les réglages, sans aucun vol.** Sur une unité sans
  liste, « En faire ma liste » la fait à partir de ses réglages
  (`compagnies.js`, `commandesDesReglages`, `listeDesReglages`) : chaque
  compagnie × classe qu'une équipe prépare, qui a un chemin ou un temps par vol
  à elle, ou qui est une classe ajoutée à la main ; chaque compagnie qui a une
  case ou des minutes dans un service par compagnie ; jamais une classe
  retirée. Un programme importé y ajoute ses compagnies et ses commandes : le
  résultat est le même, octet pour octet. Le programme d'exemple n'y entre
  jamais ; sur lui, après le geste, seuls comptent les vols des compagnies de
  la liste. Le message « Importez d'abord votre programme » et son bouton
  disparaissent de « Contrôles » et de « Commandes » ; le point dit « Votre
  liste des compagnies n'est pas encore faite : N compagnies trouvées dans vos
  réglages. ». Sans liste, sur le programme d'exemple, « Commandes » ne montre
  que les commandes de la liste que fera le geste (un second commit, « g,
  suite »). Une unité qui a sa liste la garde telle quelle. Fichiers :
  `compagnies.js`, `compagnies-gestes.js`, `sim.js`, `commandes-page.js`,
  `commandes-page.css`, `index.html` ; tests `liste-reglages.test.cjs`,
  `liste-reglages-browser.cjs` (neufs), et ceux qui attendaient le message.
- **(h) La liste lisible à côté de la fiche.** Fiche ouverte, la liste garde
  trois colonnes (la compagnie, la classe, ce jour) et prend la largeur de ce
  qu'elle montre, jusqu'à près de la moitié de la page : rien n'y est coupé à
  1 366 × 768, sur une grande liste aussi. Fiche fermée, la liste ne change
  pas. Fichiers : `commandes-page.css`, `index.html` ; tests
  `commandes-fiche-liste-browser.cjs` et `commandes-grande-liste-fictive.cjs`
  (neufs).
- **La doc.** `docs/decisions.md` (la règle du 30/11 sur la liste, remplacée
  par celle du prompt), `docs/CAHIER_DES_CHARGES.md`, le README, ce journal ;
  les captures de contrôle de l'évolution 28 ajoutent « Contrôles » et
  « Commandes » sur une unité sans liste, et la fiche ouverte sur la grande
  liste fictive.

Aucun calcul ne change ; `moteur/` et `v2/` ne changent pas ; la sauvegarde
ne change pas de format.

## 2026-11-30 — Prompt 42 : évolution 28, la fiche d'une commande

- **(a) « Commandes » montre la liste, pas la journée.** Avec une liste des
  compagnies, toutes les classes de chaque compagnie, quel que soit le jour
  affiché ; une colonne « Ce jour » (« 4 vols », « aucun vol ce jour »,
  « fixe ») ; le compte de la page est celui de la liste ; l'état d'une
  commande se lit dans ses réglages, avec les mots de « Contrôles », et ne
  dépend plus du jour ; le panneau d'une compagnie coche ses classes de la
  liste. Sans liste, la page d'avant (`commandes-page.js`).
- **(b) Une compagnie fixe ne regarde plus le programme.** Aucune ligne de
  départ du programme à son nom ne compte, ni pour la quantité, ni pour
  l'heure, ni pour les jours ; ses départs sont ceux de ses commandes fixes.
  Ces lignes sont rattachées à leur compagnie et comptées à part à l'import.
  Sans compagnie fixe, rien ne change (`compagnies.js`, `departsFixes`,
  `avecLesFixes`, `rattacher` ; `sim.js`).
- **(c) « Part en camion », un seul réglage.** La case d'une compagnie fixe
  et la ligne « Compagnies sans chargement » du handling sont la même liste,
  `sansChargement` ; le calcul la lit. Une sauvegarde d'avant qui portait
  `camion: false` met la compagnie sur la ligne ; l'export ne l'écrit plus
  (`compagnies.js`, `compagnies-gestes.js`, `commandes-page.js`, `sim.js`).
- **(d) La fiche d'une commande.** Un clic sur une rangée de « Commandes »
  ouvre sa fiche, à droite de la liste resserrée : son chemin, une rangée par
  étape (l'équipe, ou « à compléter » ; le temps par vol ; les fournisseurs ;
  la journée), les totaux, « Copier d'une autre commande », « Retirer »,
  « Comparer avec les autres commandes » (`commande-fiche.js`, neuf ;
  `commandes-page.js`, `sim.js`).
- **(e) Le récap des temps.** « Commandes » a deux vues, « Liste » et « Récap
  des temps ». Le récap est le tableau de tous les temps par vol, le même
  panneau et les mêmes champs, dessiné une rangée par commande de la liste ;
  il n'existe qu'à cet endroit : l'entrée « Tous les temps par vol » de
  « Services et équipes » et « Aller à… » (« Temps par vol », « Temps par vol
  par service ») y mènent (`commandes-recap.js`, neuf ; `commandes-page.js`,
  `sim.js`, `services-page.js`, `onglets.js`). Les tests de l'ancien tableau
  le suivent dans « Commandes ».
- **(f) Les décisions et le contrôle.** Les lignes de l'évolution 28 dans
  `docs/decisions.md` ; `docs/CAHIER_DES_CHARGES.md` (« La fiche d'une
  commande »), le README ; `tests/captures-evolution-28-browser.cjs`, les
  captures aux deux tailles et dans les deux thèmes, hors du dépôt.

## 2026-11-30 — Prompt 43 : évolution 29, les pages « Lire » tiennent la charte

Les cinq pages tiennent le budget de la règle 8 de
`docs/CHARTE_INTERFACE.md`, sur l'unité fictive et sur une grande unité
fictive (`tests/grande-unite-fictive.cjs` : 49 équipes, 10 compagnies,
37 commandes). Ce qui sert à chaque visite reste ; le reste s'ouvre dans un
panneau, à côté ; rien ne se perd (les tests comparent chaque panneau au
relevé de la base, `tests/lire-base.attendu.json`). Aucun calcul, aucune
sauvegarde, aucun classeur ne change.

- **(a) La Synthèse.** Quatre chiffres et « Service par service » en huit
  colonnes ; le panneau d'un service (son pic, ses personnes sans travail,
  l'attente de ses arrivages, « Voir dans le planning ») et « Tout le
  détail » (les phrases, les cartes, la courbe, la politique d'effectif)
  à côté ; les explications derrière deux « ? » (`synthese-vue.js`,
  `synthese-vue.css`).
- **(b) En direct.** « En ce moment » fermé à chaque arrivée sur la scène en
  relief ; une ligne sous la scène résume l'heure rejouée ; les gestes du
  temps et « Disposer les zones » en tête du panneau. La légende reste dans
  le coin de la scène (choix de Basile) (`direct-*.js`, `direct.css`).
- **(c) Le Planning.** Les équipes de chaque service toujours visibles, plus
  rien à déplier ; la légende sur une ligne ; le panneau d'une barre,
  « Tableau des équipes » (la charge, en sept colonnes) et « ? » à côté
  (`planning-vue.js`, `planning-vue.css`, `planning-ensemble.js`).
- **(d) La Période et Comparer.** Le détail d'un jour, « ? » (comment les
  jours sont comptés, les jours incomplets, la note de la mesure) et « Réel
  et calage » dans un panneau à côté du tableau ; le « ? » de Comparer
  aussi (`periode-vue.js`, `periode.css`, `comparer-vue.js`).
- **(e) La dette, la doc, les captures.** Les cinq pages quittent
  `tests/charte-dette.json`, sauf la légende d'En direct (`deplier: 1`).
  `docs/CAHIER_DES_CHARGES.md` (§ 9) dit ce que montre chaque page et ce qui
  s'ouvre à côté ; `tests/captures-evolution-29-browser.cjs` fait les
  captures de contrôle (chaque page et chaque panneau, les deux unités, les
  deux tailles, les deux thèmes), gardées hors du dépôt.

---

## 2026-11-30 — Prompt 41 : évolution 27, ce que compte le calcul

- **(a) Un service par compagnie ne travaille que pour une compagnie qui
  part.** L'armement, la dotation, les roulés couverts : une compagnie qui n'a
  aucun départ dans la journée n'a de case « NOM/@… » dans aucun service par
  compagnie ce jour-là, ni lot, ni travail ; un départ d'une commande fixe
  compte (`moteur/production.js`, `classesCategories`). La page propose
  toujours la case aux équipes ; « Contrôles » dit en information qu'une
  équipe n'a rien à préparer ce jour-là. Les valeurs attendues de plusieurs
  tests changent (le rapport du prompt les liste).
- **(b) Commandes fixes : « Part en camion » et « Revient à la plonge ».**
  Deux cases dans le panneau d'une compagnie « Fixe, sans vol », cochées au
  départ, gardées dans la liste seulement décochées (`camion: false`,
  `plonge: false`). Décochée, « Part en camion » : ses départs fixes ne
  passent ni au handling ni au camion ; décochée, « Revient à la plonge » : ils
  ne ramènent rien à la plonge. Les deux cochées : le résultat d'avant
  (`compagnies.js`, `compagnies-gestes.js`, `commandes-page.js`,
  `moteur/production.js`, `sim.js`).
- **(c) Le nombre de vols ne compte pas les départs fixes.** La Synthèse (et
  sa courbe), « Vols », « Programme des vols », l'accueil, l'étape des vols de
  « Contrôles », « Comparer » et le choix du jour de la Période comptent les
  vols seuls ; un départ fixe garde sa ligne, avec le mot « fixe », et compte
  parmi les « Commandes sans avion ». Aucun calcul ne change
  (`synthese-vue.js`, `vols-page.js`, `periode-vue.js`, `sim.js`).
- **(d) Deux retouches de « Commandes ».** Sur une unité sans liste et le
  programme d'exemple, le message de « Contrôles » et son bouton « Programme
  des vols » à la place de « + Ajouter une compagnie » et de chaque geste qui
  ferait la liste ; un seul texte (`compagnies.js`, `ATTENDRE_LE_PROGRAMME`).
  « Comme une autre compagnie » propose d'abord la compagnie qui a le plus de
  commandes, à égalité la première dans l'ordre alphabétique
  (`commandes-page.js`, `modeleParDefaut`). Un défaut d'avant, que ce modèle
  rend courant, corrigé : ajouter une compagnie « comme » une compagnie dont
  les équipes ont un effectif calculé, puis ↶ (ou le « Annuler » de sa
  notification), puis ↷, refait le geste en entier (`sim.js`, `jouerPas`,
  `gesteDefait`).
- **(e) Les décisions et le contrôle.** Les lignes de l'évolution 27 dans
  `docs/decisions.md` ; `docs/CAHIER_DES_CHARGES.md` (« Ce que compte le
  calcul »), le README ; `tests/captures-evolution-27-browser.cjs`, les
  captures aux deux tailles et dans les deux thèmes, hors du dépôt.

## 2026-11-30 — Prompt 40.1 : l'évolution 26 sur une vraie unité

- **(a) Une classe « avec des vols » sans vol ne se calcule pas.** Avec une
  liste, le calcul reçoit les classes de la liste que porte le programme, jour
  par jour, les départs des commandes fixes, et les classes ajoutées à la main
  avant la liste. Une classe d'une compagnie « Avec des vols » qu'aucun vol ne
  porte ne donne plus rien au calcul (ni commande, ni lot) ; elle reste
  proposée dans les équipes, les chemins, le tableau des temps et « Commandes »
  (`compagnies.js`, `sansVol` ; `ateliers.js`, `classesCalculees`). Un geste de
  « Commandes » n'écrit plus rien dans les classes ajoutées à la main
  (`ajoutees`) : la classe vit dans la liste seule.
- **(b) « En faire ma liste » se fait sur le programme de l'unité.** Une
  sauvegarde ne garde pas le programme importé : tant que le programme chargé
  est celui d'exemple, « Contrôles » ne propose pas le geste (« Les compagnies
  de cette unité viennent encore des vols. Importez d'abord votre programme :
  votre liste se fera sur vos vols. », avec le bouton « Programme des vols »).
  Sur un programme importé, le point compte comme « Commandes » et dit, s'il le
  faut, « 6 compagnies dans les vols, dont 5 avec des commandes. »
  (`controles-page.js` : un point peut nommer son bouton).
- **(c) Les services par compagnie, tous.** « Comme une autre compagnie »
  reprend chaque case « MODÈLE/@… » des équipes et du barème, quel que soit le
  service : l'équipe du modèle, ses minutes et ses réglages
  (`compagnies-gestes.js`). Avec une liste, une compagnie qui n'y est pas ne
  garde aucune case « NOM/@… » dans le calcul ; ses réglages restent dans la
  sauvegarde (`compagnies.js`, `equipesDeLaListe`). « En faire ma liste » garde
  une compagnie qui n'a qu'une case « @ » ou des minutes à son nom.
- **(d) Défaire défait tout.** Chaque geste sur les compagnies est un seul pas
  de l'historique, quels que soient les historiques qu'il touche (équipes,
  temps par vol, couleurs, règles d'import) : ↶ (Ctrl Z) et le « Annuler » de
  sa notification le défont en entier, ↷ le refait en entier (`sim.js`,
  `unGeste` ; `pastilles.js`, `refaire`). ↶ et ↷ servent aussi sur
  « Contrôles », pour ses gestes « L'ajouter », « La rattacher à… »,
  « L'ignorer » et « En faire ma liste ».
- **(e) La documentation.** `docs/CAHIER_DES_CHARGES.md` (« Les compagnies
  d'abord » : la règle du calcul avec une liste, le programme de l'unité, les
  services par compagnie, l'annulation) et `README.md`.

Sans liste, une sauvegarde d'avant donne le même résultat et la même
sauvegarde, champ par champ. `moteur/` et `v2/` ne changent pas.

## 2026-11-27 — Prompt 40 : évolution 26, les compagnies d'abord

- **(a) La charte tenue par des tests.** Le budget d'une page (règle 8) se mesure sur
  l'unité fictive, à 1 366 × 768, sur chaque page du menu, l'accueil, la fiche d'un
  service et celle d'une équipe (`tests/charte-budget-browser.cjs`) : mots visibles
  hors tableaux, phrases d'explication de 12 mots et plus, sections à déplier,
  boutons visibles, colonnes du plus grand tableau. Aucune couleur écrite en dur
  dans une feuille ou un script propres à la version 1, hors `visuel.css`
  (`tests/charte-couleurs.test.cjs`, règle 12). Deux tests à cliquet : l'écart
  d'avant est relevé une fois dans `tests/charte-dette.json` ; il ne peut que
  baisser. La charte cite, à côté des règles 9, 10 et 17, les tests qui les
  tiennent déjà.
- **(b) La liste des compagnies appartient à l'utilisateur.** Une donnée de plus
  dans l'état des équipes (`compagnies`, dans `ory-ateliers-v1`) : chaque
  compagnie avec ses classes ; une compagnie existe sans vol. Avec une liste, les
  commandes sont celles de la liste, ni plus ni moins : `compagnies.js` la traduit,
  avant le calcul, en classes retirées et ajoutées, que le moteur lit déjà
  (`moteur/` ne change pas). La page et les outils (`outils/simuler-journee.cjs`,
  `outils/simuler-periode.cjs`, `outils/caler-periode.cjs`) préparent la
  sauvegarde au même endroit. Sans liste (une unité d'avant), rien ne change,
  champ par champ. « Contrôles » le dit en information (« Les compagnies de cette
  unité viennent encore des vols : 5 trouvées. ») avec « En faire ma liste », qui
  écrit la liste telle qu'elle est sans changer le résultat, et s'annule. Les
  gestes « Retirer », « Rétablir » et « + Ajouter » tiennent la liste à jour ; la
  feuille « Classes » du classeur des équipes la mène à l'import. L'unité fictive
  des tests a sa liste.
- **(c) La page « Commandes ».** La première entrée de « Régler »
  (`commandes-page.js`, `commandes-page.css`) : le compte (« 17 commandes ·
  5 compagnies »), une liste plate des commandes par compagnie — sa pastille, sa
  classe, son chemin, son état (« complète », ou ce qui lui manque, dans les mots
  de « Contrôles ») — et un bouton plein, « + Ajouter une compagnie ». Son panneau,
  à côté de la liste : le nom (la pastille se dessine à la frappe), « Avec des
  vols » ou « Fixe, sans vol », les classes, « Comme une autre compagnie » ou
  « Partir de zéro » ; la liste montre à part, en tête, les commandes qui seront
  créées. « Comme une autre » copie, classe par classe, le chemin, l'équipe de
  chaque étape, les temps par vol et les réglages par compagnie du modèle
  (`compagnies-gestes.js`) ; une classe que le modèle n'a pas suit le chemin
  habituel de sa classe, « à compléter », avec un point de « Contrôles » qui ouvre
  son chemin et « C'est complet ». Un clic sur une compagnie ouvre son panneau :
  la renommer (ses réglages et sa couleur suivent), lui ajouter ou lui ôter une
  classe, choisir sa couleur (les douze teintes), la retirer. Chaque geste
  s'annule d'un coup (équipes, temps par vol, couleurs). La carte « Couleurs des
  compagnies » quitte le programme des vols ; les « + Ajouter une compagnie ou une
  classe » de « Chemins » et de « Détails › Commandes » deviennent un lien vers
  « Commandes ». Au menu, les espaces de « Régler » n'ont plus de titre (il
  défilait à 768 px de haut avec une entrée de plus). Sans geste, aucun calcul ne
  change.
- **(d) Les commandes fixes.** Une compagnie « Fixe, sans vol » (une cantine) :
  dans son panneau de « Commandes », chaque classe a sa quantité par jour, ses
  jours (tous cochés au départ) et son heure de départ. Chaque jour coché, elle
  donne au calcul un départ à son heure, avec sa quantité, comme une ligne du
  programme ; cela se prépare avant le calcul (`compagnies.js`, `preparerVols`),
  `moteur/` ne change pas. Si le programme porte aussi des lignes de départ de
  cette compagnie ce jour-là, leur quantité compte, à l'heure de la commande
  fixe, même un jour décoché. La liste dit « fixe » ; une commande fixe qui ne
  pèse sur aucun jour (sans quantité ni ligne au programme) est un point « à
  corriger » de « Contrôles », dont le bouton ouvre son panneau. Chaque réglage
  a sa notification et « Annuler » ; une quantité fausse est refusée sous le
  champ. Le départ se nomme « CANTINE-FIXE » et compte encore comme un vol
  (handling, camion, retour à la plonge, vols de la Synthèse). Correction de
  (c) : la compagnie choisie dans la liste est sur le fond pâle de l'accent.
  Sans commande fixe, le programme et le résultat sont ceux d'avant.
- **(e) L'import rattache, il ne crée plus.** Avec une liste, chaque ligne du
  programme est rattachée à une compagnie de la liste par les règles de tri de
  l'import qui existent (« Règles d'import Winrest » : les codes compagnie, les
  ICAO exclus ; `compagnies.js`, `rattacher`) : un nom de la liste reste tel quel,
  avant toute règle. Une ligne qui ne se rattache à rien n'est pas comptée (ni
  commande, ni vol). La notification de l'import le dit (« 22 vols rattachés à
  votre liste, 2 non rattachés : voir « Contrôles ». ») avec un bouton vers
  « Contrôles », comme le compte rendu de l'import. « Contrôles » montre un point
  à corriger par compagnie non rattachée (« ECO : 2 vols de l'import ne sont dans
  aucune compagnie de votre liste »), avec trois gestes : « L'ajouter » ouvre le
  panneau d'ajout de « Commandes », le nom et les classes de ses vols remplis ;
  « La rattacher à… » écrit la règle « ECO = NORD » dans les codes compagnie ;
  « L'ignorer » écrit ECO parmi les ICAO exclus. La notification montre la règle
  écrite, la section des règles la porte, et « Annuler » la retire. Le bandeau de
  la Synthèse compte ces points. Renommer une compagnie qui a des vols écrit la
  règle qui les mène au nouveau nom, et la montre. Les outils lisent les règles
  dans la sauvegarde. Sans liste, l'import d'avant, champ par champ.
- **(f) Le menu et l'accueil dans l'ordre du travail.** « Régler », sans
  sous-groupes : Commandes, Services et équipes, Chemins, Programme des vols,
  Planche retour (l'ancien « Retours », que « Aller à… » trouve encore),
  Réglages, Contrôles. L'accueil devient une entrée du menu (« Accueil », sa
  maison), au-dessus de « Lire » ; c'est elle qui dit qu'on y est. L'accueil
  (`demarrage.js`) guide en six rangées, une liste plate : les compagnies et
  leurs commandes, les services et leurs équipes, les chemins, les contrôles, le
  programme des vols, puis lire le résultat — chacune avec son état en clair, et
  qui mène à sa page. Sur une unité vide, « À faire ensuite » propose « Ajouter
  une première compagnie », qui ouvre le panneau d'ajout de « Commandes ».
  L'histoire du haut se récrit dans le même ordre (vos compagnies commandent,
  des équipes les préparent, les vols donnent l'heure, le site calcule la
  journée). Avant tout import, quand chaque commande de la liste a son chemin,
  ses équipes et ses temps, « Contrôles » le dit en tête : « Le site est prêt :
  il ne manque que les vols », avec « Voir dans Programme des vols → » (`sim.js`,
  sans toucher `avis.js`). Les tuiles de l'accueil d'avant et son annexe (le plan,
  les liens) s'en vont : les alertes des liens sont dans « Contrôles ». Sans
  aucune commande, « Lire le résultat » reste à faire (« rien à calculer
  encore »). Aucun calcul ne change.
- **(g) Le contrôle et la documentation.** `tests/captures-evolution-26-browser.cjs`
  produit et vérifie 40 captures de contrôle, gardées hors du dépôt, sur
  l'unité fictive, à 1 366 × 768 et 1 920 × 1 080, en clair et en sombre :
  l'accueil d'une unité vide, d'une unité sans vols et d'une unité complète ;
  le menu ; « Commandes » (la liste, l'ajout « comme une autre », le panneau
  d'une compagnie et ses couleurs, celui d'une commande fixe) ; « Contrôles »
  (« il ne manque que les vols » ; une compagnie non rattachée et une classe à
  compléter). Chaque capture : sa taille, le thème, la fenêtre et le menu qui
  ne défilent pas, aucun texte sous 13 px. La documentation :
  `docs/CAHIER_DES_CHARGES.md` (« Les compagnies d'abord » : la liste, les
  commandes fixes, l'import qui rattache, le menu et l'accueil),
  `docs/FORMATS_EXCEL.md` (la feuille « Classes » avec la liste des
  compagnies), `README.md` (le parcours, le menu, l'accueil, la section de
  l'évolution 26, les fichiers et les tests). Correction de (d) : sur le
  programme d'exemple, une compagnie « Fixe, sans vol » ne reçoit plus de vols
  d'essai (`sim.js`, `suivreDemo`) ; leurs départs, pris pour des lignes du
  programme, remplaçaient sa quantité par la leur
  (`tests/commande-fixe-demo-browser.cjs`). Sans commande fixe, aucun calcul ne
  change.

## 2026-11-27 — Prompt 00 : mise en place du travail par prompt

- **La charte de l'interface** (`docs/CHARTE_INTERFACE.md`, version 1) : un
  écran nouveau n'est accepté que s'il la respecte.
- **Le registre des décisions en vigueur** (`docs/decisions.md`) : une ligne
  par décision encore valable, datée, rangée par thème.
- **Les règles du travail par prompt** : une section ajoutée à la fin de
  `.claude/rules/simms.md` (un prompt, un thread, une branche, une pull
  request ; le rapport en douze sections). Aucune règle d'avant ne change.
- **Les tests proportionnés au risque** (retouches 00.1 et 00.2) : la catégorie de la livraison, lue dans son diff, dit quels tests lancer. La batterie complète tourne au plus une fois par livraison, sur la tête de la branche, quand la catégorie la demande ; jamais à chaque partie ni avant chaque commit. La règle remplace la décision du 2026-11-03 ; `docs/decisions.md`, `.claude/rules/simms.md`, le skill `verification-loop` et `.claude/rules/ecc/common/testing.md` la portent.
- **`CLAUDE.md`** (nouveau, retouche 00.1) : il renvoie aux trois textes de référence, sans aucune règle de plus.

Aucun code, aucun test, aucune feuille de style ne change, ni aucun calcul,
ni aucune donnée ; la version 2 n'est pas touchée.

Fichiers : `docs/CHARTE_INTERFACE.md`, `docs/decisions.md` et `CLAUDE.md` (nouveaux) ;
`.claude/rules/simms.md`, `.claude/rules/ecc/common/testing.md`,
`.claude/skills/verification-loop/SKILL.md`, `CHANGELOG.md`.

## 2026-11-26 — Correction 24 (i) : contrôle et doc

- **Les captures de contrôle** (`tests/captures-correction-24-browser.cjs`),
  sur l'unité fictive et un programme daté fictif, aux deux tailles et dans
  les deux thèmes — 17 vues, 68 captures, gardées hors du dépôt : la barre du
  haut dans ses trois états de sauvegarde ; « En direct » en relief et à
  plat ; la Synthèse ; « Période » ; « Services et équipes », « Chemins »,
  « Réglages » ; « Stocks et retours » ; le Planning ; « Contrôles » avec un
  point bloquant et un point à corriger ; la carte des couleurs repliée,
  dépliée et son panneau ouvert ; le tableau des temps défilé à droite.
- **La doc** : `docs/DESIGN_SYSTEM.md`, § 11 — les règles de la correction
  en une table (le jeton du travail, le bouton plein, le lien, la barre, la
  liste plate, les douze teintes, la cible), le contrôle par captures, et ce
  que la correction laisse faute de toucher un fichier commun.

Aucun code de l'application ne change dans cette partie.

Fichiers : `tests/captures-correction-24-browser.cjs` (nouveau) ;
`docs/DESIGN_SYSTEM.md`, `README.md`.

## 2026-11-26 — Correction 24 (h) : finition

- **« Tous les temps par vol », défilé vers la droite** : seule la colonne
  des compagnies se fige. La première cellule de la deuxième rangée
  d'en-tête (« h/vol 1 pers. » du premier service) se figeait à gauche et
  recouvrait « Compagnie · classe » : elle part maintenant avec sa colonne.
- **Une valeur inhabituelle se dit** : un temps par vol de plus de 24 heures
  pour une personne, ou une équipe de plus de 200 personnes. La notification
  de la saisie ajoute « valeur inhabituelle, à vérifier » et garde
  « Annuler ». Rien n'est refusé. Les deux seuils, à valider, sont en un
  seul endroit (`SEUILS`, `inhabituel.js`).
- **Une cible fait 24 px au moins** sur les pages du menu, hors cases et
  boutons radio. Les deux de « Services et équipes » : « Voir ce service
  dans les résultats → » et « Régler dans Chemins › Fournisseurs → ». Les
  mêmes liens-boutons des autres pages, les tris, la bulle d'aide « ? », les
  curseurs et les vols de la frise des départs suivent. La page ne bouge
  pas : seul le cadre de la cible grandit.
- **« Dans l'ordre »**, sur la fiche d'une équipe : un lot trop long passe à
  la ligne entre deux commandes, jamais au milieu d'une ; rien n'est coupé à
  droite.

Aucun calcul ne change, ni aucune donnée, ni le format de la sauvegarde. La
version 2 n'est pas touchée, ni aucun fichier commun.

Fichiers : `inhabituel.js` (nouveau), `sim.js`, `visuel.css`,
`services-page.css`, `index.html` et `accueil.html` (empreintes) ;
`tests/inhabituel.test.cjs` et `tests/finition-browser.cjs` (nouveaux) ;
`docs/DESIGN_SYSTEM.md`, `docs/CAHIER_DES_CHARGES.md`, `README.md`.

## 2026-11-26 — Correction 24 (g) : les couleurs des compagnies — douze teintes refaites, un petit panneau pour choisir

Le constat : les douze teintes de l'évolution 25 se ressemblaient (trois
bleu-vert, deux violets) ; la carte dépliée était un mur de 144 carrés ;
repliée, son aperçu était coupé à gauche, au milieu d'un nom.

- **Les douze teintes**, à la place des anciennes, dans l'ordre de la
  demande (`--pa-1` à `--pa-12`, dans les deux thèmes) : 4,5:1 chacune sous
  le texte de la pastille. Un choix déjà gardé reste au même rang : il prend
  la nouvelle teinte de ce rang.
- **La carte « Couleurs des compagnies »** : une rangée par compagnie, sa
  pastille, et « automatique » ou « gardée ». La pastille est un bouton : un
  clic ouvre un petit panneau ancré à elle, avec les douze teintes (un
  groupe de boutons radio, la teinte du moment cochée). Choisir ferme le
  panneau ; Échap aussi, et rend le focus à la pastille. Les deux boutons
  « Garder ces couleurs » et « Revenir aux couleurs automatiques » restent.
- **Repliée**, la carte montre les pastilles depuis la gauche, sans jamais
  en couper une : celles qui ne tiennent pas se disent « + 3 ».
- **La pastille se pose aussi** sur les compagnies à cocher de la fiche
  d'une équipe.

Le format de la sauvegarde ne change pas : un choix écrit la même entrée
qu'avant pour le même rang, octet pour octet. Aucun calcul ne change. La
version 2 n'est pas touchée, ni aucun fichier commun.

Tests dont la valeur attendue change : `tests/contraste.test.cjs` et
`tests/pastilles-browser.cjs` (les vingt-quatre teintes de l'évolution 25 →
celles de la demande ; la rangée de la carte : douze couleurs à cliquer → sa
pastille, qui ouvre le panneau) ; `tests/captures-evolution-25-browser.cjs`
(le choix d'une couleur passe par le panneau).

Fichiers : `pastilles.js`, `visuel.css`, `index.html` et `accueil.html`
(empreintes) ; `tests/couleurs-panneau-browser.cjs` (nouveau),
`tests/pastilles-browser.cjs`, `tests/contraste.test.cjs`,
`tests/captures-evolution-25-browser.cjs` ; `docs/DESIGN_SYSTEM.md`,
`docs/CAHIER_DES_CHARGES.md`, `README.md`.

## 2026-11-26 — Correction 24 (f) : des listes plates, moins de cadres

Mesuré : 7 cadres ombrés par écran en moyenne, 12 dans « Services et
équipes ».

- **Les listes de gauche** (les services, les chemins, les sections des
  réglages) : un seul cadre, des rangées séparées par un trait fin, sans
  ombre par rangée. La rangée choisie : le fond `--ds-accent-pale` et un
  trait d'accent de 3 px à gauche. Même hauteur de rangée, mêmes icônes,
  mêmes pastilles d'état.
- **« Stocks et retours »** : son tableau dans une carte, comme les autres
  pages.
- **Le Planning** : les rangées et la colonne des équipes au fond de la
  carte, séparées par des traits fins ; plus de rangées beiges.
- **Le menu** : « Lire » et « Régler » sont des titres de bloc (graisse 600,
  plus d'air au-dessus) ; « Vols », « L'unité », « Simulation » des
  sous-titres (graisse 400), leurs entrées en retrait. Le numéro de version
  descend au bas du menu, sous le thème ; il reste lisible et copiable.
- **Le fil du haut** ne répète pas un mot : « Fichiers », pas « Fichiers ›
  Fichiers ».

Aucun calcul ne change, ni aucune donnée, ni aucun texte. La version 2 n'est
pas touchée, ni aucun fichier commun.

Fichiers : `visuel.css`, `lisible.css`, `planning-vue.css`, `sim.js`,
`index.html` et `accueil.html` (empreintes) ;
`tests/listes-plates-browser.cjs` (nouveau),
`tests/visuel-coquille-browser.cjs` ; `docs/DESIGN_SYSTEM.md`, `README.md`.

## 2026-11-26 — Correction 24 (e) : la barre « Journée de vols » sur une ligne

Le constat : sur neuf pages, la barre prenait deux à trois lignes pour dire
« Période de 30 jours : pas encore simulée… » ; l'en-tête d'« En direct » en
relief était coupé.

- **La barre** : le libellé, ‹, la liste, ›, une étiquette d'état courte
  (« période simulée », « période non simulée », « période à relancer »,
  « simulation en cours, 12 sur 30 »), puis « La période → ». Une ligne,
  44 px de haut au plus à 1 366 px. La phrase entière est l'infobulle et le
  texte lu de l'étiquette ; elle reste écrite dans la page « Période ».
- **Plus de bouton** « Simuler la période » (ni « Annuler ») dans la barre :
  ils sont dans « Période ».
- **« En direct » en relief** : le titre, la barre et « En ce moment »
  tiennent sans rien couper, la liste de la journée comprise ; panneau
  ouvert à 1 366 px, la barre passe sous le titre.
- **La bande des chiffres cumulés** de la vue à plat passe sur deux lignes
  au lieu de se couper par « … ».

Aucun calcul ne change, ni aucune donnée. La version 2 n'est pas touchée, ni
aucun fichier commun.

Fichiers : `periode-vue.js`, `periode.css`, `direct.css`,
`plan-rejoue.css`, `index.html` (empreintes) ;
`tests/barre-une-ligne.test.cjs`, `tests/barre-une-ligne-browser.cjs`
(nouveaux), `tests/periode-browser.cjs`, `tests/barre-jour-browser.cjs` ;
`docs/DESIGN_SYSTEM.md`, `README.md`.

## 2026-11-26 — Correction 24 (d) : le caramel pour l'action seule

Mesuré sur 16 écrans : deux boutons pleins sur 9 d'entre eux ; tous les
liens, les noms d'équipe et les flèches « … → » en caramel.

- **Un lien** (dans le texte, en fin de carte, un nom d'équipe ou de service
  dans un tableau, « lien-fort », « lien-discret ») : l'encre du texte
  (`--ds-lien`), souligné d'un trait fin `--ds-bordure-forte` ; au survol et
  au focus, le texte et le trait passent à l'accent.
- **Au plus un bouton plein par écran**, l'action principale de la page ; les
  autres sont des boutons de carte. « Simuler la période » : plein dans
  « Période » seulement, une seule fois (bouton de carte dans la barre
  « Journée de vols »). « + Ajouter une équipe » plein dans la fiche d'un
  service ; « + Ajouter un service » et « + Ajouter un chemin » en boutons
  de carte. « Importer des vols » dans « Programme », « Rejouer » dans « En
  direct ». « Contrôles » : plein pour un point bloquant, bouton de carte
  pour les autres points.
- Le titre de ce qui se déplie, l'aide dépliée, une commande à cocher, une
  étiquette de source : l'encre du texte et un trait neutre, plus l'accent.

Aucun calcul ne change, ni aucune donnée, ni aucun texte, ni aucun geste. La
version 2 n'est pas touchée, ni aucun fichier commun.

Fichiers : `visuel.css`, `services-page.css`, `direct.css`,
`periode-vue.js`, `services-page.js`, `chemins-page.js`,
`controles-page.js`, `index.html` et `accueil.html` (empreintes) ;
`tests/caramel-action-browser.cjs` (nouveau) ; `docs/DESIGN_SYSTEM.md`,
`README.md`.

## 2026-11-26 — Correction 24 (c) : un état, une couleur — « au travail » en bleu, partout

Le constat : depuis que l'accent est caramel, « au travail » était caramel
dans « En direct » et bleu dans le Planning ; dans « En direct », il
touchait l'ocre de « attend ».

- **Un jeton, `--ds-travail`**, égal à `--ds-d1` dans les deux thèmes, et
  son texte posé dessus, `--ds-sur-travail` (4,5:1 au moins).
- **« Au travail » le prend partout**, et ne prend plus jamais l'accent :
  les personnages de la vue en relief, les zones de la vue à plat et leur
  légende, la courbe du temps, la courbe de charge d'un service, les
  pastilles du panneau « En ce moment », la courbe « au travail » du
  Planning et de la Synthèse, les barres des lots du Planning et le trait
  d'un lot.
- « Attend » reste à l'ocre, « en retard » au rouge, « a fini » au gris : la
  pastille « a fini » du panneau « En ce moment », qui était verte, est
  grise comme la zone.
- L'accent garde ce qui est action ou choix.
- Sur une zone colorée de la vue à plat, le nom du service tient 4,5:1 dans
  les deux thèmes.

Aucun calcul ne change, ni aucune donnée, ni aucun texte. Rien d'autre ne
change dans la vue en relief. La version 2 n'est pas touchée, ni aucun
fichier commun.

Fichiers : `visuel.css`, `direct.css`, `plan-flux.css`, `planning-vue.css`,
`charge.css`, `synthese-vue.css`, `sim.js`, `index.html` et `accueil.html`
(empreintes) ; `tests/travail-couleur-browser.cjs` (nouveau) ;
`docs/DESIGN_SYSTEM.md`, `README.md`.

## 2026-11-26 — Correction 24 (b) : ne pas perdre son travail

Le constat : tout vit dans le navigateur, rien ne prévient à la fermeture,
et « Aucune sauvegarde faite depuis ce navigateur » ne se lit que dans
« Fichiers ».

- **L'outil sait s'il reste des changements non sauvegardés** : une entrée de
  la sauvegarde a été écrite depuis le dernier « Tout sauvegarder » ou la
  dernière restauration. Ce que le calcul écrit de lui-même dans les équipes
  en suivant les vols (l'effectif calculé reporté, les commandes d'une équipe
  « par compagnie ») n'est pas un réglage et ne compte pas, ni ce que la page
  écrit en s'ouvrant, ni une préférence d'affichage. La mémoire est
  elle-même une préférence d'affichage (`ory-ui-etat-sauvegarde`), hors de
  la sauvegarde.
- **Dans la barre du haut**, à côté de « Calcul à jour », un bouton d'état :
  « Sauvegardé à 14:32 » (point vert), « Non sauvegardé depuis 14:32 » (point
  ocre), « Jamais sauvegardé » (point ocre) ; un autre jour, la date se dit.
  Un clic fait ce que fait « Tout sauvegarder », sans changer de page. Sur
  une barre étroite, l'heure se retire, le mot reste.
- **À la fermeture ou au rechargement de l'onglet**, s'il reste des
  changements, le navigateur pose sa question. Pas de question s'il ne reste
  rien, ni en lecture seule, ni pour le rechargement que l'outil fait
  lui-même (après « Restaurer un fichier », ou par le « Recharger » du
  bandeau d'un onglet en retard), ni sous un navigateur piloté par un
  programme (`navigator.webdriver` : les tests).
- **La page de secours** rend les neuf entrées de « Tout sauvegarder » (elle
  oubliait les règles d'import, les seuils d'alerte et les couleurs des
  compagnies) ; le site sait ensuite que tout est sauvegardé. Elle reste
  autonome.
- `stockage.js` signale chaque donnée vraiment écrite ou retirée
  (`OrlyStockage.surEcriture`) ; ce qu'il écrit ne change pas.

Aucun calcul ne change, ni le format de la sauvegarde, ni son contenu. La
version 2 n'est pas touchée, ni aucun fichier commun.

Fichiers : `etat-sauvegarde.js` (nouveau), `stockage.js`, `sim.js`,
`index.html`, `visuel.css`, `secours.html`, `accueil.html` (empreinte) ;
`tests/etat-sauvegarde.test.cjs`, `tests/etat-sauvegarde-browser.cjs`
(nouveaux) ; `docs/CAHIER_DES_CHARGES.md`, `README.md`.

## 2026-11-26 — Correction 24 (a) : ouvrir une page ne change jamais le résultat

Le constat : ouvrir « Planning » changeait `effectifs.<équipe>.saisi` dans
le résultat (1 → 2), sans aucun geste.

- **La cause.** Pour chaque équipe à l'effectif calculé, le moteur écrit dans
  son résultat `saisi` : l'effectif que l'équipe portait quand il l'a lue. Or
  la page reporte l'effectif calculé dans l'équipe (`personnes`), en gardant à
  part le nombre tapé (`personnesSaisies`), pour que le planning, le budget,
  les exports et les fiches lisent le même nombre. Le premier calcul d'une
  journée lisait donc l'effectif d'avant (celui du calcul précédent : une
  autre journée, un autre programme), puis y écrivait le sien ; le calcul
  suivant lisait ce nouvel effectif. Et ouvrir « Planning » ou « Commandes »
  redessine la page par un calcul.
- **La correction**, dans `ateliers.js` : quand le report change l'effectif
  d'une équipe, la journée se rejoue aussitôt sur l'état enregistré. Le
  résultat affiché est celui de cet état ; tout calcul suivant rend le même,
  champ par champ. C'est le résultat que le banc d'essai rend pour la
  sauvegarde que la page exporte.
- **Ce qui ne change pas** : le moteur (`moteur/`), aucun fichier commun, la
  version 2, le format de la sauvegarde, ce qui s'enregistre. Du résultat,
  seul `effectifs.<équipe>.saisi` du premier calcul qui suit un import, une
  restauration, un changement de journée ou un réglage : il dit maintenant ce
  que le calcul suivant disait déjà. Aucun effectif calculé, aucune heure,
  aucun retard ne change.

Fichiers : `ateliers.js` ; `tests/ouvrir-sans-changer-browser.cjs` (nouveau) ;
`docs/CAHIER_DES_CHARGES.md`, `README.md`, `index.html` (empreintes).

## 2026-11-25 — Évolution 25 (g) : le contrôle, les captures et la doc

Aucun code de la page ne change : un test de plus, et la doc.

- **Les captures de contrôle** du nouveau visuel, sur l'unité fictive, aux
  deux tailles et dans les deux thèmes : chaque page du menu, « En direct »
  à plat, l'accueil, la fiche d'un service aux champs saisis et vides, le
  tableau de tous les temps par vol, un chemin ouvert, la carte « Couleurs
  des compagnies », une notification, une question, la palette « Aller à… »,
  la page d'entrée. Chacune est vérifiée ; elles restent hors du dépôt.
- **La doc** : `docs/DESIGN_SYSTEM.md`, § 10, « Ce qui reste propre à la
  version 2 » et « Le contrôle ».

Fichiers : `tests/captures-evolution-25-browser.cjs` (nouveau) ;
`docs/DESIGN_SYSTEM.md`, `README.md`.

## 2026-11-25 — Évolution 25 (f) : l'accueil et les pages hors application

Aucun calcul ne change, ni aucune donnée, ni aucun texte, ni le titre de
l'onglet. La version 2 n’est pas touchée, ni aucun fichier commun ; les
pages de secours non plus.

- **La page d'entrée** (`accueil.html`) suit la coquille : ses cartes ont
  l'ombre des cartes, une application s'élève au survol ; ses titres de bloc
  sont en minuscules, à 13 px ; aucun texte sous 13 px.
- **Le bandeau de l'accueil de l'application** prend le bordeaux du menu,
  uni comme lui.

Fichiers : `accueil.html`, `visuel.css`, `index.html` (empreintes) ;
`tests/accueil-browser.cjs`, `tests/visuel-coquille-browser.cjs` ;
`docs/DESIGN_SYSTEM.md`, `README.md`.

## 2026-11-25 — Évolution 25 (e) : les dessins prennent leurs couleurs dans les jetons

Aucun calcul ne change, ni aucune donnée, ni aucun dessin : c'est un contrôle
et sa doc. La version 2 n’est pas touchée, ni aucun fichier commun.

- Le plan, « En direct », les graphes, les courbes et le planning lisent
  leurs couleurs dans les jetons : ils ont suivi le nouveau visuel.
- **Plus aucun bleu nuit ni bleu océan** sur les pages du menu, dans les
  deux thèmes ; les classes aux couleurs de (a) ; un texte dans un dessin à
  4,5:1, une forme à 3:1.
- La vue en trois dimensions reste telle qu’elle est ; seules ses teintes,
  lues dans les jetons, ont changé.
- La liste des couleurs écrites en dur dans les deux scripts communs
  (`plan-editor.js`, `flow-center.js`), et où elles se voient :
  `docs/DESIGN_SYSTEM.md`, « Les dessins ».

Fichiers : `tests/visuel-dessins-browser.cjs` (nouveau),
`tests/contraste.test.cjs` ; `docs/DESIGN_SYSTEM.md`, `README.md`.

## 2026-11-25 — Évolution 25 (d) : la compagnie et la classe — une pastille et une étiquette, partout les mêmes

Aucun calcul ne change. Aucun texte de la page ne change. Sans couleur
choisie, la sauvegarde est celle d’avant, octet pour octet. La version 2
n’est pas touchée, ni aucun fichier commun.

- **Une compagnie** porte une pastille pleine à sa couleur ; un nom de plus
  de quatre caractères y laisse ses deux premières lettres et suit en entier.
- **Une classe** porte une étiquette arrondie, avec le point de sa couleur ;
  une commande, la pastille puis l’étiquette.
- Posées là où une compagnie ou une commande se lit seule (tête de rangée,
  liste, fiche), sur toutes les pages ; jamais dans une phrase, une liste
  déroulante, un export ni un dessin.
- **Douze couleurs au choix** par compagnie, dans la carte « Couleurs des
  compagnies », au bas de « Programme ». Sans choix, elles suivent l’ordre
  alphabétique des compagnies. « Garder ces couleurs », « Revenir aux
  couleurs automatiques » ; « Annuler » dans la notification.
- Les choix se gardent dans une entrée à part (`ory-couleurs-compagnies-v1`),
  sauvegardée et restaurée avec le reste, que le calcul ne lit pas.

Fichiers : `pastilles.js` (nouveau), `visuel.css`, `sim.js`, `index.html`,
`accueil.html` ; `tests/pastilles.test.cjs` (nouveau),
`tests/pastilles-browser.cjs` (nouveau), `tests/contraste.test.cjs`,
`tests/plusieurs-onglets.test.cjs`, `tests/programme-ecran-browser.cjs` ;
`docs/DESIGN_SYSTEM.md`, `docs/CAHIER_DES_CHARGES.md`, `README.md`.

## 2026-11-25 — Évolution 25 (c) : saisi, repris, calculé — trois allures, partout

Aucun calcul ne change, ni la sauvegarde, ni aucune valeur ni aucun texte de
la page. La version 2 n’est pas touchée, ni aucun fichier commun.

- **Une valeur saisie** : un champ au fond pêche, cerné de pêche, en gras.
- **Une valeur reprise** (le défaut, la valeur de l’étage au-dessus) : un
  champ laissé vide, sur le fond de carte, qui la montre en texte d’attente,
  en italique gris.
- **Une valeur calculée** : du texte, sans cadre ni fond.
- **Une liste déroulante** garde le fond de carte sur son option vide
  (« comme… », « choisir… ») et prend l’allure du saisi pour tout autre
  choix.
- Un champ désactivé, et tout champ en lecture seule : en retrait, sans
  pêche. Une recherche, le jour affiché, un filtre : le fond de carte.
- **La légende du tableau de tous les temps par vol** reprend ce code ; son
  aide le dit.

Fichiers : `visuel.css`, `visuel.js`, `services-page.js`, `index.html`,
`accueil.html` ; `tests/visuel-champs-browser.cjs` (nouveau) ;
`docs/DESIGN_SYSTEM.md`, `README.md`.

## 2026-11-25 — Évolution 25 (b) : la coquille et les composants

Aucun calcul ne change, ni la sauvegarde, ni le balisage des pages. La
version 2 n’est pas touchée, ni aucun fichier commun.

- **Le menu** : un fond uni, sans dégradé ; l’entrée ouverte éclairée, un
  trait pêche à gauche ; « Lire » et « Régler » en minuscules ; un compteur
  en pastille pêche ; la marque, un carré arrondi pêche.
- **Le haut d’une page** : plus de bandeau ni d’ombre derrière le titre
  (22 px), qui se pose sur le fond. L’ombre de la barre du haut n’apparaît
  que quand un contenu défile dessous.
- **Les cartes** : le même rayon partout (14 px) ; elles ne s’élèvent au
  survol que si elles se cliquent. **Les boutons** : 8 px.
- **Un choix parmi quelques-uns** (onglets de « Détails », jours et zooms du
  planning, « Par vol / Sur la journée ») : des pastilles arrondies ; celle
  qui est choisie est pleine.
- **Les tableaux** : des en-têtes en minuscules. Plus aucun titre en
  capitales espacées, nulle part.
- L’en-tête d’une page garde sa hauteur au pixel : aucune page ne se met à
  défiler.

Fichiers : `visuel.css`, `visuel.js` (nouveau), `index.html`,
`accueil.html` ; `tests/visuel-coquille-browser.cjs` (nouveau),
`tests/visuel.test.cjs` (nouveau), `tests/pages-menu-browser.cjs`,
`tests/contraste.test.cjs` ; `docs/DESIGN_SYSTEM.md`, `README.md`.

## 2026-11-25 — Évolution 25 (a) : le nouveau visuel de la version 1, les jetons

Aucun calcul ne change, ni la sauvegarde. La version 2 n’est pas touchée, ni
aucun fichier commun : elle garde son visuel.

- **Une feuille neuve, `visuel.css`**, chargée par la version 1 seule
  (`index.html`, juste avant `lisible.css` ; `accueil.html`). Elle redéfinit
  les jetons `--ds-*` des deux thèmes ; les composants de `ds.css` suivent.
- **Ce qui change à l’écran** : le menu passe du bleu nuit au bordeaux, le
  fond devient clair et chaud, l’accent passe du bleu au caramel (pêche en
  sombre), l’encre devient un brun presque noir, les cartes s’arrondissent
  (14 px), « en attente » passe de l’ambre au jaune ocre.
- **Les classes** ont leur couleur dans les deux thèmes : Équipage en bleu,
  Économie en vert, Premium en violet, Business en bordeaux, repas spéciaux
  en ocre ; le magenta reste à la chaîne.
- **Deux jetons neufs** : le fond et le trait d’un champ qui porte une
  valeur saisie (`--ds-saisi-fond`, `--ds-saisi-bord`), pour la suite.

Fichiers : `visuel.css` (nouveau), `index.html`, `accueil.html` ;
`tests/contraste.test.cjs`, `tests/parite.test.cjs`,
`tests/visuel-jetons-browser.cjs` (nouveau), `tests/captures-browser.cjs`,
`tests/heures-sup-renforts-page-browser.cjs` ; `docs/DESIGN_SYSTEM.md`,
`README.md`.

## 2026-11-25 — Correction 23 (k) : le contrôle, les captures et la doc

Aucun fichier de la page ne change : un test de captures, et la doc.

- **Quatorze captures de contrôle**, sur une unité fictive, à 1 366 × 768
  et 1 920 × 1 080 : le Planning (a), « Heures sup et renforts » avec des
  heures sup et des renforts (b), « Contrôles » avec une commande sans équipe
  à trois étapes puis la fiche ouverte par son bouton (c), la fiche d’un
  service par compagnie (e), « Tous les temps par vol » (g), « Chemins » (j).
  Chacune est vérifiée ; elles restent hors du dépôt.
- **Les tests dont la valeur attendue change dans la correction 23** :
  - (c) `tests/controles-page.test.cjs`, `tests/controles-page-browser.cjs`,
    `tests/avis-browser.cjs`, `tests/mon-unite-browser.cjs`,
    `tests/sans-armement-browser.cjs` : un point de moins (« Vos services et
    leurs équipes » ne s’affiche plus quand ses services sont déjà cités), un
    bouton par service, le détail qui nomme les commandes ;
  - (d) `tests/synthese-browser.cjs`, `tests/lecture-seule-browser.cjs` : le
    bandeau de la Synthèse mène à « Contrôles » ;
  - (e) `tests/categories-browser.cjs`, `tests/armement-chemins-browser.cjs`,
    `tests/armement-integre-browser.cjs` : la phrase de l’encart « Lié au
    handling », plus de bouton qui relie tous les chemins ;
  - (g) `tests/onglets.test.cjs`, `tests/services-page-browser.cjs`,
    `tests/menu-browser.cjs`, `tests/recap-browser.cjs` : « Temps par vol »
    mène à l’entrée « Tous les temps par vol » ;
  - (j) `tests/chemins-fournisseurs-browser.cjs` : la pastille dit le nom
    entier, la ligne des fournisseurs précède le schéma.
  Aucun dans (a), (b), (f), (h), (i). Le détail, ancienne valeur → nouvelle,
  est dans le corps du commit de chaque partie.

Fichiers : `tests/captures-correction-23-browser.cjs` (nouveau) ;
`docs/CAHIER_DES_CHARGES.md`, `README.md`.

## 2026-11-25 — Correction 23 (j) : « Chemins », deux retouches de l’évolution 24

Aucun calcul ne change, ni la sauvegarde. La version 2 n’est pas touchée, ni
aucun fichier commun.

- **La pastille d’une étape cliente dit le nom entier de son fournisseur** :
  « Réception / Appros », plus « Réceptio… ». Un nom court garde sa place ;
  un nom plus long prend la largeur de la case ; s’il n’y tient pas, il passe
  sur deux lignes, coupé entre deux mots. Jamais de « … ».
- **La ligne « Fournisseurs de ce chemin : … », son lien et l’interrupteur
  sont au-dessus du schéma**, dans l’en-tête du chemin, avec son compte. À
  1 366 × 768, à l’ouverture d’un long chemin, l’interrupteur se voit sans
  défiler.

Fichiers : `chemins-page.js`, `chemins-page.css`, `index.html` ;
`tests/chemins-retouches-browser.cjs` (nouveau), `tests/chemins-page.test.cjs`,
`tests/chemins-fournisseurs-browser.cjs`,
`tests/captures-evolution-24-browser.cjs` ; `docs/CAHIER_DES_CHARGES.md`,
`README.md`.

## 2026-11-25 — Correction 23 (i) : « Période », l’en-tête du tableau reste figé

Aucun calcul ne change, ni la sauvegarde. La version 2 n’est pas touchée, ni
aucun fichier commun.

- **Le tableau jour par jour défile dans son cadre** : sa première rangée et
  sa première colonne restent figées pendant le défilement. Depuis
  l’évolution 23 (g), c’est la zone de la page qui défilait, et l’en-tête
  partait avec elle.
- **Le cadre n’est jamais plus haut que la zone de la page** : il s’y voit en
  entier. La zone défile encore, pour la courbe et « Réel et calage ».
- **Une période courte ne défile pas** : le cadre a la hauteur de son
  tableau.
- La règle « une zone ne défile jamais dans une autre » a cette exception,
  écrite dans `docs/DESIGN_SYSTEM.md`.

Fichiers : `lisible.css`, `index.html` ;
`tests/periode-entete-browser.cjs` (nouveau) ; `docs/DESIGN_SYSTEM.md`,
`docs/CAHIER_DES_CHARGES.md`, `README.md`.

## 2026-11-25 — Correction 23 (h) : « En direct », les chiffres cumulés à l’heure rejouée

Aucun calcul ne change, ni la sauvegarde. La version 2 n’est pas touchée, ni
aucun fichier commun.

- **Une ligne en tête du panneau « En ce moment »** : les chiffres cumulés
  jusqu’à l’heure rejouée, que seule la bande de la vue à plat montrait.
  « À 05:10 · commandes prêtes jusqu’ici : 7 sur 17, dont 3 en retard ·
  2 commandes en retard à cette heure · 9 services au travail, 2 attendent
  le service d’avant ».
- **Quatre chiffres**, avec les mots de la bande : les commandes prêtes
  jusqu’ici sur le total (dont celles prêtes en retard), les commandes en
  retard à cette heure, les services au travail, ceux qui attendent le
  service d’avant.
- **Elle suit l’heure rejouée** et reste en tête avec le détail d’un service
  ou un vol suivi ; elle lit la journée que rejoue la scène.

Fichiers : `direct-panneau.js`, `direct.css`, `sim.js`, `index.html` ;
`tests/direct-cumul-browser.cjs` (nouveau), `tests/direct-lire.test.cjs` ;
`docs/CAHIER_DES_CHARGES.md`, `README.md`.

## 2026-11-24 — Correction 23 (g) : le tableau de tous les temps par vol revient

Aucun calcul ne change, ni la sauvegarde. La version 2 n’est pas touchée, ni
aucun fichier commun.

- **« Tous les temps par vol »** : une entrée à part dans « Services et
  équipes », au-dessus des services, sous « Pour toute l’unité ». Elle ouvre
  à droite le tableau d’avant (l’ancienne page « Temps par vol »), avec sa
  recherche par compagnie et sa légende.
- **Il défile dans son cadre**, ses en-têtes et sa première colonne figés,
  sans faire défiler la fenêtre.
- **Une seconde vue des mêmes champs** que « Ses temps par vol », dans la
  fiche de chaque service : une valeur changée ici se lit là-bas, et
  l’inverse. Une exception voulue à « une chose se règle à un seul endroit ».
- **« Aller à… » : « Temps par vol »** ouvre cette entrée. L’import et
  l’export du classeur restent dans « Fichiers ». En lecture seule, comme le
  reste de « Régler ».

Fichiers : `services-page.js`, `services-page.css`, `sim.js`, `onglets.js`,
`index.html` ; `tests/tous-les-temps-browser.cjs` (nouveau),
`tests/onglets.test.cjs`, `tests/services-page-browser.cjs`,
`tests/menu-browser.cjs`, `tests/recap-browser.cjs` ;
`docs/CAHIER_DES_CHARGES.md`, `README.md`.

## 2026-11-24 — Correction 23 (f) : fiche du handling, une compagnie sans chargement n’est pas dans le tableau par compagnie

Aucun calcul ne change, ni la sauvegarde. La version 2 n’est pas touchée, ni
aucun fichier commun.

- Une compagnie déclarée **« sans chargement »** (évolution 21 e) n’a plus
  de ligne dans le tableau « Par compagnie : courrier et trajet du camion » :
  aucun camion ne la charge. Elle reste dans la liste « Compagnies sans
  chargement », au-dessus.
- **Ses valeurs déjà saisies restent dans la sauvegarde**, et reviennent avec
  sa ligne si on la retire de la liste.
- Sans compagnie dans la liste, le tableau est celui d’avant.

Fichiers : `ateliers.js` (`tableCompagnies`, `ficheHandling`), `index.html` ;
`tests/handling-sans-chargement-browser.cjs` (nouveau) ;
`docs/CAHIER_DES_CHARGES.md`, `README.md`.

## 2026-11-24 — Correction 23 (e) : fiche d’un service par compagnie, l’encart « Lié au handling »

Aucun calcul ne change, ni la sauvegarde. La version 2 n’est pas touchée, ni
aucun fichier commun.

- **La phrase dit le service par son nom** : « Le handling attend <nom du
  service> avant de charger un vol, pour les compagnies qui passent par lui :
  celles dont un chemin passe par ce service, ou qu’une de ses équipes a
  cochées. Il charge les autres sans l’attendre. » Elle ne contient
  « armement » que pour un service de ce nom.
- **Plus de bouton qui écrit un lien** : « Le relier au seul handling » et
  « L’ajouter à tous les chemins, relié au handling » disparaissent ; les
  liens se règlent dans « Chemins ».
- **« À reprendre dans ces chemins : … » reste** : chaque chemin cité est un
  lien qui l’ouvre dans « Chemins », ce service choisi.
- Les migrations d’ouverture ne changent pas.

Fichiers : `services-page.js` (`lienHandling`), `index.html` ;
`tests/lien-handling-browser.cjs` (nouveau), `tests/categories-browser.cjs`,
`tests/armement-chemins-browser.cjs`, `tests/armement-integre-browser.cjs` ;
`docs/CAHIER_DES_CHARGES.md`, `README.md`.

## 2026-11-24 — Correction 23 (d) : Synthèse, le bandeau « n commandes que personne ne prépare » mène à « Contrôles »

Aucun calcul ne change, ni la sauvegarde. La version 2 n’est pas touchée, ni
aucun fichier commun.

- Le bouton du bandeau s’appelle **« Voir dans Contrôles »** (avant :
  « Cocher dans un service », qui ouvrait « Services et équipes » sans dire
  quel service). Il ouvre « Contrôles », où le point bloquant est en tête,
  nomme les commandes et a un bouton par service (correction 23 c).
- **En lecture seule, il s’ouvre aussi** : « Contrôles » se lit.

Fichiers : `synthese-vue.js`, `resultats-vue.js`, `index.html` ;
`tests/synthese-controles-browser.cjs` (nouveau), `tests/synthese-browser.cjs`,
`tests/lecture-seule-browser.cjs` ; `docs/CAHIER_DES_CHARGES.md`, `README.md`.

## 2026-11-24 — Correction 23 (c) : « Contrôles », chaque point dit quoi faire, et son bouton mène à l’endroit exact

Aucun calcul ne change, ni la sauvegarde : le registre range autrement ce que
le calcul dit déjà. La version 2 n’est pas touchée, ni aucun fichier commun.

- **Un point nomme ce qui est en cause** : les commandes ou les compagnies,
  quatre au plus, puis « et n autres ».
- **Un bouton par service** pour un point qui en cite plusieurs, au nom du
  service ; chacun ouvre la fiche de ce service.
- **La fiche d’un service** : l’encart « à compléter » nomme les compagnies ou
  les commandes ; chaque nom ouvre l’endroit exact — la case à cocher, dans la
  fiche de l’équipe ; le champ du temps par vol —, mis en évidence, le clavier
  dessus.
- **Le clavier suit le bouton** : sur le choix de l’équipe de la ligne après
  « Régler dans Chemins », sur la case ou le champ en cause, sur le tableau
  pour un lien de fournisseur, sur la ligne du service dans la Synthèse.
- **Une commande sans équipe à plusieurs étapes de son chemin** : un point,
  pas un par étape — « <commande> n’a pas d’équipe à n étapes du chemin
  <nom> », avec « Choisir ses équipes » et « Lui donner un autre chemin ». Le
  niveau ne change pas ; le nombre de points baisse, la pastille suit.
- **« Vos services et leurs équipes »** ne s’affiche pas quand ses services
  sont déjà cités par un autre point.

Fichiers : `avis.js` (`nommer`, `regrouperTrous`), `controles-page.js`
(`boutons`, `allerAvis`), `services-page.js` (`lignesACompleter`, `viser`),
`chemins-page.js` (`ouvrirSuivi`), `sim.js` (les sources du registre),
`controles-page.css`, `services-page.css`, `chemins-page.css`, `index.html` ;
`tests/controles-points-browser.cjs` (nouveau), `tests/avis.test.cjs`,
`tests/controles-page.test.cjs`, `tests/services-page.test.cjs`,
`tests/controles-page-browser.cjs`, `tests/avis-browser.cjs`,
`tests/mon-unite-browser.cjs`, `tests/sans-armement-browser.cjs` ;
`docs/CAHIER_DES_CHARGES.md`, `README.md`.

## 2026-11-24 — Correction 23 (b) : « Heures sup et renforts », une page mise en forme comme les autres

Aucun calcul ne change, ni la sauvegarde. La version 2 n’est pas touchée, ni
aucun fichier commun.

- **Les deux cartes** (« Heures supplémentaires », « Renforts ») ont une
  marge intérieure, une bordure fine et un rayon de 8 px, comme les cartes
  des autres onglets de « Détails » : leur titre, leur phrase et leur tableau
  ne touchent plus le bord. Aux deux tailles (1 366 × 768, 1 920 × 1 080),
  aucun texte n’est à moins de 12 px du bord de sa carte.
- **Un tableau de trois colonnes ne s’étire plus** sur toute la largeur : ses
  colonnes prennent la largeur de leur contenu ; les nombres (« Heures sup »,
  « Temps prêté ») sont à droite, en-tête compris.
- **Le titre de la page** (« Détails ») et sa phrase sont au-dessus de la
  rangée d’onglets, comme sur les autres pages — pour les quatre onglets.

Fichiers : `lisible.css`, `sim.js` (la classe `num` sur deux en-têtes),
`index.html` ; `tests/heures-sup-renforts-page-browser.cjs` (nouveau) ;
`docs/DESIGN_SYSTEM.md`, `README.md`.

## 2026-11-24 — Correction 23 (a) : le Planning garde le jour de travail choisi

Première partie de la correction 23 (les retours du chef de projet après une
semaine d’usage). Aucun calcul ne change, ni la sauvegarde. La version 2
n’est pas touchée, ni aucun fichier commun.

- **Planning** : le jour de travail choisi par son onglet (« J−2 »,
  « veille »…) se garde quand la journée de vols change, tant que la nouvelle
  journée a des lots ce jour-là. Sinon, le planning ouvre le jour le plus
  chargé, comme avant, et le choix revient dès qu’une journée l’a de nouveau.
  Sans choix de l’utilisateur, rien ne change. Un autre programme importé
  repart de zéro.
- **« En direct »** : l’heure rejouée revenait à son départ quand la journée
  change. Elle se garde de la même façon : l’heure choisie, tant que la
  nouvelle journée la contient ; sinon l’heure d’ouverture (le premier goulot,
  sinon le pic), et le choix revient. Sans choix, l’heure d’ouverture, comme
  avant.

Fichiers : `planning-vue.js`, `planning-ensemble.js` (`jourAMontrer`),
`direct-lire.js` (`heureAMontrer`, `heureChoisie`), `sim.js`, `ateliers.js`,
`index.html` ; `tests/planning-jour-garde-browser.cjs` (nouveau),
`tests/planning-ensemble.test.cjs`, `tests/direct-lire.test.cjs` ;
`README.md`.

## 2026-11-24 — Évolution 24 (d) : le contrôle, les captures et la documentation

Dernière partie de l’évolution 24. Aucun calcul ne change, ni la sauvegarde.
(La partie (c) de la consigne — la vue « À plat » sort de « En direct » —
était déjà faite : évolution 23 a.)

- **Une retouche de contrôle** : la fiche d’un fournisseur disait encore
  « Dites quand il est ouvert, combien de personnes y travaillent sur la
  journée, et qui en a besoin. » Ses clients ne se règlent plus là : la
  phrase s’arrête à « … et combien de personnes y travaillent sur la
  journée. » (`services-page.js` ; `unite.js`, commun, n’est pas modifié).

- **Les captures de contrôle** : `tests/captures-evolution-24-browser.cjs` —
  « Chemins » sans et avec les fournisseurs sur le schéma, la ligne sous le
  schéma, le tableau « Qui se fournit où » (un client coché, un décoché, un
  « en partie »), la fiche d’un fournisseur ; sur une unité fictive, en clair
  et en sombre, aux deux tailles. Gardées hors du dépôt.
- **La documentation** : `docs/CAHIER_DES_CHARGES.md` (« Les fournisseurs » :
  ce qu’est un fournisseur, où se règlent ses clients, ce que cela change au
  résultat ; M29, E32), ce fichier et le README (les quatre tests de
  l’évolution dans la table des tests).

## 2026-11-24 — Évolution 24 (b) : « Chemins », le schéma sans les fournisseurs

Deuxième partie de l’évolution 24. Aucun calcul ne change, ni la sauvegarde.
La version 2 n’est pas touchée, ni aucun fichier commun (`graphe.js` reste tel
quel : la page lui donne les étapes à dessiner).

- **Le schéma ne dessine plus les fournisseurs ni leurs liens.** Une étape
  cliente porte une pastille au nom de son fournisseur, sur son bord bas (le
  nom entier au survol).
- **Sous le schéma, une ligne qui se lit** : « Fournisseurs de ce chemin :
  … », et « Régler les clients », qui ouvre l’entrée « Fournisseurs ». Rien ne
  se règle sur cette ligne.
- **Le compte d’un chemin distingue les deux** : « n étapes · n
  fournisseurs », dans la liste et dans l’en-tête.
- **« Montrer les fournisseurs sur le schéma »**, un interrupteur éteint par
  défaut, redonne le dessin complet. Leurs liens s’y lisent, en pointillé, et
  ne s’y modifient pas : un geste dessus mène au tableau « Qui se fournit
  où ». Une préférence d’affichage (`ory-ui-chemins-fournisseurs`), hors de la
  sauvegarde.
- Le suivi des fournisseurs ne coûte rien à un geste qui ne touche aucun
  chemin (une heure, un effectif).

Fichiers : `chemins-page.js`, `chemins-page.css`, `fournisseurs.js`
(`duChemin`), `index.html` ; `tests/chemins-fournisseurs-browser.cjs`
(nouveau) et les tests adaptés ; `docs/CAHIER_DES_CHARGES.md`, `README.md`.

## 2026-11-24 — Évolution 24 (a) : les clients d’un fournisseur, une liste pour toute l’unité

Première partie de l’évolution 24. Le code du calcul ne change pas : le moteur
lit toujours les liens des chemins. La version 2 n’est pas touchée, ni aucun
fichier commun : un module de la version 1, `fournisseurs.js`, porte la règle.

- **Un fournisseur** : un service de mise à disposition où rien n’arrive —
  aucun lien n’y entre, dans aucun chemin. Une mise à disposition qui reçoit
  d’un autre service reste une étape comme les autres.
- **« Chemins » a une entrée à part, « Fournisseurs »**, au-dessus des
  chemins : elle ouvre le tableau « Qui se fournit où », une ligne par
  service, une colonne par fournisseur. C’est le seul endroit où se règlent
  les clients d’un fournisseur. Cocher écrit le lien dans chaque chemin où le
  service est une étape, et dans aucun autre ; décocher le retire de tous, et
  un fournisseur sans client dans un chemin en sort.
- **La liste vaut pour la suite** : une étape ajoutée à un chemin reçoit
  aussitôt les liens de ses fournisseurs ; un service coché qui n’est dans
  aucun chemin les recevra en y entrant. Elle se garde avec les équipes et les
  chemins (`fournisseurs`, dans `ory-ateliers-v1`), donc dans la sauvegarde.
- **Seul le tableau change un lien de fournisseur** : un geste sur un chemin
  n’en crée ni n’en retire (une étape insérée entre un client et son
  fournisseur ne prend plus le lien ; une étape retirée ne passe plus son
  fournisseur à celles qu’elle livrait). Dans le schéma, tirer ou retirer un
  tel lien mène au tableau.
- **Une sauvegarde d’avant ne change pas à l’ouverture** : un client qui ne
  l’est que dans une partie des chemins s’affiche « en partie : n chemins sur
  m », avec « Partout » et « Nulle part » ; tant qu’on ne choisit pas, aucun
  lien ne bouge. « Contrôles » le dit : « n clients réglés en partie ».
- **La fiche d’un fournisseur** (« Services et équipes ») ne règle plus
  « Quels chemins en ont besoin ? » : elle montre ses clients, et mène au
  tableau.
- **Ce que cela change au résultat** : avec un fournisseur toujours ouvert,
  aucune heure ; avec un fournisseur à horaires, un client de plus attend son
  ouverture, et c’est voulu (`docs/CAHIER_DES_CHARGES.md`, « Les
  fournisseurs »).

Fichiers : `fournisseurs.js` (nouveau), `ateliers.js` (la liste relue, le
suivi après chaque geste, `migrer`), `chemins-page.js`, `chemins-page.css`,
`services-page.js`, `avis.js`, `controles-page.js`, `sim.js`, `index.html` ;
`tests/fournisseurs.test.cjs`, `tests/fournisseurs-browser.cjs` (nouveaux) et
les tests adaptés ; `docs/CAHIER_DES_CHARGES.md`, `README.md`.

## 2026-11-23 — Évolution 23 (h) : le contrôle, les captures et la documentation

Dernière partie de l’étape C de l’audit. Aucun code de la page ne change.

- **Les captures de contrôle** : `tests/captures-evolution-23-browser.cjs` —
  le menu, « Chemins », « Réglages », « Programme », « Contrôles » en lecture
  seule, la Synthèse ; sur une unité fictive, en clair et en sombre, aux deux
  tailles. Gardées hors du dépôt.
- **La documentation** : `docs/DESIGN_SYSTEM.md` (les trois règles d’une
  page), `docs/CAHIER_DES_CHARGES.md` (E31, « Alléger : un écran par page »),
  ce fichier et le README.
- **Les mesures**, page par page, avant (évolution 22) et après, sont dans le
  message de ce commit : hauteur en écrans, champs, boutons, mots affichés,
  textes sous 13 px.

## 2026-11-23 — Évolution 23 (g) : partout, un texte lisible, un écran, moins de mots

Septième partie de l’étape C de l’audit. Aucun calcul ne change, ni le format
de la sauvegarde. La version 2 n’est pas touchée, ni aucun fichier commun :
une feuille de la version 1, `lisible.css`, porte les règles.

- **Aucun texte sous 13 px** sur les pages du menu, résultats compris (12 px
  à l’écran dans un dessin) : les textes de 11 et 12 px passent à 13 px.
- **Aucune page du menu ne défile** à 1 366 × 768 : seules défilent ses
  zones, une par colonne, jamais l’une dans l’autre. La Synthèse garde ses
  phrases en tête ; « Détails › Commandes » a son tableau dans un cadre,
  en-tête figé ; le planning prend la hauteur qui reste.
- **Les colonnes prennent la largeur** : « Comparer », « Période » et
  « Détails › Heures sup et renforts » vont d’un bord à l’autre.
- **Une phrase d’introduction au plus** par page ; la légende du tableau de la
  Synthèse passe derrière « Comment lire ce tableau ».
- **Un champ ne coupe plus son texte d’attente** : « Postes de travail », vide,
  dit « sans limite ».
- Un test parcourt les pages du menu aux deux tailles et vérifie ces trois
  règles : `tests/pages-menu-browser.cjs`.

## 2026-11-23 — Évolution 23 (f) : « Programme » et « Retours », l’essentiel en un écran

Sixième partie de l’étape C de l’audit. Aucun calcul ne change, ni le format
de la sauvegarde. La version 2 n’est pas touchée, ni aucun fichier commun ;
`moteur/periode.js` n’est pas modifié.

- **Le compte rendu d’un import tient en deux lignes** : le fichier et son
  format ; la période, le nombre de jours et de vols, la fourchette par jour.
  Un jour sans vol s’y lit, sans rien déplier.
- **Le détail jour par jour est replié** ; déplié, il porte les phrases
  d’avant.
- **Le tableau des vols du jour occupe le reste de l’écran** et défile dans
  son cadre, en-tête figé : à 1 366 × 768, après un import daté de trente
  jours, les six premiers vols du jour se voient sans défiler.
- **« Retours » suit la même forme** : la planche défile dans son cadre,
  en-tête figé.

## 2026-11-23 — Évolution 23 (e) : « Réglages », une liste à gauche, une fiche à droite

Cinquième partie de l’étape C de l’audit. Aucun calcul ne change, ni le format
de la sauvegarde. Aucun réglage n’est perdu : chaque champ d’avant se règle
encore, à un seul endroit. La version 2 n’est pas touchée, ni aucun fichier
commun (`reglages.js`, `reglages.css`).

- **À gauche, la liste des sections**, par leur titre d’aujourd’hui ; **à
  droite, la section choisie**, seule, sur toute la largeur. La page tient en
  un écran pour chaque section.
- **« Réglages avancés »** : les réglages rares d’une section sont repliés à
  sa suite (retours, renforts, seuils d’alerte).
- **Aucun résultat sur la page** : le bilan du matériel devient un lien vers
  « Détails › Stocks et retours », où il se lit maintenant (« Le matériel en
  boucle », les six mêmes chiffres).
- La section choisie se retient dans ce navigateur, hors de la sauvegarde.
- La phrase de la page est plus courte.

## 2026-11-23 — Évolution 23 (d) : « Contrôles » lisible en lecture seule

Quatrième partie de l’étape C de l’audit. Aucun calcul ne change, ni le format
de la sauvegarde. La version 2 n’est pas touchée, ni aucun fichier commun.
Hors lecture seule, rien ne change.

- **En lecture seule, « Contrôles » reste au menu**, à la suite des entrées
  de « Lire », avec sa pastille. Le bloc « Régler » reste replié en
  « Paramétrage verrouillé ». L’accueil, le fil d’Ariane et « Aller à… »
  rangent la page de même.
- **La page s’ouvre et se lit en entier** : la ligne d’état, les trois
  colonnes, chaque point.
- **Ses boutons « Régler dans… » et « C’est voulu » sont grisés**, avec leur
  raison à leur suite : « Paramétrage verrouillé ». « Voir dans Synthèse »,
  qui mène à un résultat, marche.
- Aucun bouton de la page ne change un réglage : la sauvegarde est identique
  avant et après.
- Le test de la lecture seule de l’évolution 22 passe toujours ; ce qu’il
  attendait de « Contrôles » (verrouillée) a changé avec la demande.

## 2026-11-23 — Évolution 23 (c) : « Chemins », un schéma lisible

Troisième partie de l’étape C de l’audit. Aucun calcul ne change, ni le format
de la sauvegarde. La version 2 n’est pas touchée, ni aucun fichier commun
(`graphe.js`, `graphe.css`, `ds.css`).

- **Le schéma ne se réduit plus pour tenir dans son cadre** : il s’affiche à
  la taille où son plus petit texte fait 12 px à l’écran. Plus grand que son
  cadre, il y défile.
- **« Tout voir »** le réduit à la demande, pour qu’il tienne entier ;
  « Taille lisible » y revient. Un chemin qui tient déjà n’a pas ce bouton.
- **La barre d’outils du schéma est au-dessus du cadre**, plus sur le dessin :
  elle ne recoupe aucune case.
- Les gestes du schéma (choisir une étape, tirer un lien, déplacer une case)
  suivent l’échelle.

Fichiers : `chemins-page.js` (`echelleSchema`, `ajusterSchema`),
`chemins-page.css`, `index.html` (empreintes) ;
`tests/chemins-schema-browser.cjs` (nouveau), `tests/chemins-page.test.cjs` ;
`README.md`.

---

## 2026-11-19 — Évolution 23 (b) : la barre « Journée de vols » seulement là où le jour compte

Deuxième partie de l’étape C de l’audit. Aucun calcul ne change, ni le format
de la sauvegarde. La version 2 n’est pas touchée, ni aucun fichier commun.

- Avec un programme daté, la barre du jour (son sélecteur, « Simuler la
  période ») s’affichait sur toutes les pages. Elle ne s’affiche plus que
  sur les pages du bloc « Lire », sur « Programme », « Retours » et
  « Contrôles ».
- Elle n’est plus sur « Services et équipes », « Chemins », « Liens entre
  services », « Réglages », « Fichiers » ni sur le plan : le contenu y
  commence plus haut.
- Le jour choisi se garde d’une page à l’autre.
- Sans programme daté, rien ne change.

Fichiers : `onglets.js` (`avecJour`, `pagesDuJour`), `sim.js`, `index.html`
(empreintes) ; `tests/barre-jour-browser.cjs` (nouveau),
`tests/onglets.test.cjs` ; `README.md`.

---

## 2026-11-19 — Évolution 23 (a) : « Plan » sort du menu, la vue « À plat » sort de « En direct »

Première partie de l’étape C de l’audit (« alléger »). Décision du chef de
projet : le plan de l’unité ne sert pas — ni la page qui le dessine, ni la
vue qui rejoue la journée dessus. Aucun calcul ne change, ni le format de la
sauvegarde. La version 2 n’est pas touchée, ni aucun fichier commun.

- **Le menu passe à treize entrées** : dans « L’unité », il reste « Services
  et équipes » et « Chemins ».
- **La page du plan n’est pas supprimée**, ni ses données. Elle s’ouvre par
  « Aller à… » et par un lien discret, « Placer ce service sur le plan », en
  bas des « Réglages avancés » d’un service.
- **« En direct » s’ouvre toujours en relief** ; le choix « En relief / À
  plat » quitte la page. La vue à plat s’ouvre par « Aller à… » (« En direct,
  à plat »), et nulle part ailleurs.
- Les liens qui y menaient suivent : « Voir sur le plan » quitte la fiche
  d’un service et « Liens entre services ».
- En lecture seule, la page du plan reste verrouillée ; la vue à plat
  s’ouvre.

Fichiers : `onglets.js`, `sim.js`, `services-page.js`, `site-reglages.js`,
`direct.css`, `lecture-seule.css`, `index.html` ;
`tests/plan-hors-menu-browser.cjs` (nouveau), `tests/onglets.test.cjs`,
`tests/nav.cjs`, `tests/plan-rejoue-fictif.cjs` et les tests qui suivent ;
`README.md`.

---

## 2026-11-18 — Évolution 22 (g) : le contrôle, les captures, la documentation

Dernière partie de l’étape B de l’audit. Aucun calcul ne change, ni le format
de la sauvegarde. La version 2 n’est pas touchée, ni aucun fichier commun.

- **Les captures de contrôle**, sur l’unité fictive, en clair et en sombre, à
  1 366 × 768 et 1 920 × 1 080 : le menu, « Services et équipes »,
  « Chemins », « Contrôles », « Fichiers », la Synthèse en lecture seule
  (`tests/captures-evolution-22-browser.cjs`, 24 captures, gardées hors du
  dépôt). Pour les quatre nouvelles pages, le test tient : la page ne défile
  pas, chaque colonne défile seule, aucun texte sous 13 px.
- **Deux retouches trouvées au contrôle** : sur un portable, le tableau de
  « Fichiers » ne montrait que deux classeurs à la fois — le haut de la page
  et les lignes se resserrent, ses en-têtes tiennent sur une ligne (trois
  classeurs entiers au moins) ; dans « Chemins », le titre d’un groupe d’avis
  passe de 12 à 13 px.
- **La documentation** : le rangement du menu, ce que chaque page d’avant est
  devenue et la lecture seule (`docs/CAHIER_DES_CHARGES.md`, § 9) ; le gabarit
  « la liste à gauche, la fiche à droite » (`docs/DESIGN_SYSTEM.md`, § 5 et
  § 9).

Fichiers : `tests/captures-evolution-22-browser.cjs` (nouveau),
`fichiers-page.css`, `chemins-page.css`, `index.html` (empreintes) ;
`docs/CAHIER_DES_CHARGES.md`, `docs/DESIGN_SYSTEM.md`, `README.md`.

---

## 2026-11-18 — Évolution 22 (f) : « Lecture seule »

Sixième partie de l’étape B de l’audit. Aucun calcul ne change, ni le format
de la sauvegarde. La version 2 n’est pas touchée, ni aucun fichier commun.
Sans la lecture seule, rien ne change : le même menu, à l’octet près.

- **Un interrupteur en bas du menu**, entre « Fichiers » et le thème. C’est
  une préférence de ce navigateur, gardée comme le thème (clé
  `ory-ui-lecture-seule`) : hors des données, hors de la sauvegarde ; elle
  survit au rechargement.
- **En marche, le bloc « Régler » se replie en « Paramétrage verrouillé »**,
  au menu et sur l’accueil ; ses pages ne s’ouvrent pas — ni par un lien, ni
  par « Aller à… », ni par le nom d’une page d’avant — et la page le dit.
- **Un lien d’un résultat vers un réglage dit « Paramétrage verrouillé ».**
- **Dans « Fichiers »**, « Restaurer un fichier » et tous les « Importer »
  sont grisés, avec la raison ; les exports et les classeurs vides marchent.
- **Les pages de résultats restent intactes.** Les gestes qui y changent un
  réglage ne se montrent plus ; le calage sur le réel attend ; « Annuler » et
  « Rétablir » sont éteints. Les deux portes par où changent les équipes, les
  chemins et les temps par vol sont gardées : un geste oublié n’y passe pas.
- À l’arrêt, tout revient.

Fichiers : `lecture-seule.js`, `lecture-seule.css` (nouveaux), `onglets.js`,
`demarrage.js`, `fichiers-page.js`, `sim.js`, `index.html` ;
`tests/lecture-seule.test.cjs`, `tests/lecture-seule-browser.cjs` (nouveaux) ;
`README.md`.

---

## 2026-11-18 — Évolution 22 (e) : « Fichiers », tous les classeurs au même endroit

Cinquième partie de l’étape B de l’audit. Aucun calcul ne change, ni le format
de la sauvegarde ni celui d’un classeur. La version 2 n’est pas touchée, ni
aucun fichier commun.

- **En haut**, « Tout sauvegarder » et « Restaurer un fichier », avec la date
  de la dernière sauvegarde et les limites du calcul.
- **Dessous, le tableau des classeurs**, une ligne par classeur : le
  programme des vols, les retours, les équipes et les chemins, les horaires,
  les temps par vol, les résultats de la journée, ceux de la période, les
  liens. Trois colonnes : « Importer », « Exporter », « Classeur vide à
  remplir » ; « sans objet » quand le sens n’existe pas.
- **Les boutons d’import et d’export quittent la tête des pages** : chacune
  garde un seul lien discret vers « Fichiers ». L’import des vols reste aussi
  sur « Programme ».
- Un export qui ne peut pas se faire est grisé, et dit pourquoi.
- La page tient dans l’écran : le tableau défile seul ; texte de 13 px au
  moins.

Fichiers : `fichiers-page.js`, `fichiers-page.css`, `sim.js`, `onglets.js`,
`ateliers.js`, `periode-vue.js`, `charge-vue.js`, `index.html` ;
`tests/fichiers-page-browser.cjs` (nouveau), `tests/fichiers-page.test.cjs`
et les tests qui suivent la page ; `README.md`.

---

## 2026-11-18 — Évolution 22 (d) : « Contrôles », deux pages et un panneau en un

Quatrième partie de l’étape B de l’audit. Aucun calcul ne change, ni le format
de la sauvegarde. La version 2 n’est pas touchée, ni aucun fichier commun.

- **« Contrôles » réunit « Prêt à simuler ? », « Contrôles détaillés » et le
  panneau « Problèmes ».** Le bouton « Problèmes » quitte le bas du menu.
- **Une ligne d’état** : « Le calcul est à jour », le dernier réglage changé
  et son heure, un lien vers la Synthèse.
- **Trois colonnes** : « Bloquant », « À corriger », « Information » — les
  mêmes avis qu’avant, au même niveau. Une colonne vide le dit en une phrase.
  Au-delà de trois, les informations sont repliées.
- **Chaque avis a un bouton nommé par sa destination** (« Régler dans
  Chemins »), qui mène à la page et à l’endroit où il se règle ; « C’est
  voulu » quand il en a un.
- **La pastille du menu**, sur « Contrôles », compte les bloquants et les
  « à corriger », jamais les informations.
- Les noms d’avant (« Prêt à simuler ? », « Contrôles détaillés »,
  « Problèmes ») mènent à « Contrôles ». Ce que le calcul lit des liens entre
  services se lit avec eux, dans « Liens entre services », sous le diagramme,
  dans un repli.
- Correctif de (c1) : dans « Chemins », un service qui n’a qu’une équipe
  d’appui (hors chemin) reste « à corriger » à son étape, comme le calcul le
  dit.

Fichiers : `controles-page.js`, `controles-page.css` (nouveaux), `avis.js`,
`onglets.js`, `sim.js`, `ateliers.js`, `chemins-page.js`, `index.html` ;
`tests/controles-page.test.cjs`, `tests/controles-page-browser.cjs`
(nouveaux), et les tests qui suivent la page ; `README.md`.

---

## 2026-11-18 — Évolution 22 (c2) : les quatre pages d’avant mènent à « Chemins »

Seconde moitié de la partie (c). Aucun calcul ne change, ni le format de la
sauvegarde. La version 2 n’est pas touchée, ni aucun fichier commun.

- **« Chemins » est une seule entrée du menu, sans onglets internes.** « Vue
  d’ensemble », « Chemin d’une commande » et « Étapes de chaque commande » ne
  sont plus des pages ; **il n’y a plus qu’un éditeur de chemin dans
  l’application**.
- **Leurs noms mènent à « Chemins », au bon endroit** : par « Aller à… »
  (« Vue d’ensemble », « Chemins de production », « Chemin d’une commande »,
  « Étapes de chaque commande »), par un lien vers l’une d’elles, par la page
  que le navigateur avait retenue. Le chemin d’une commande, demandé depuis
  une équipe, un tableau ou « Aller à… », s’ouvre sur son étape, la commande
  en évidence.
- **« Étapes de chaque commande » n’est plus une page de réglage** : le
  tableau (qui prépare chaque commande, service par service, à quelle heure ;
  une commande se suit dans le temps) se lit dans « Détails › Commandes »,
  replié sous les commandes. « Suivre ces commandes dans les résultats », dans
  « Chemins », y mène et le déplie ; une cellule ramène au chemin de la
  commande.
- **« Liens entre services » n’est jamais au menu** : elle s’ouvre depuis les
  commandes sans chemin de « Chemins » (ou par « Aller à… »), et « Chemins »
  reste marquée.
- Dans le tableau d’une étape : **« Relier à… »** relie deux étapes sans la
  souris ; dans un service encore sans équipe qui sert toutes les commandes
  (handling, mise à disposition, plonge), **« + » crée l’équipe du service**,
  pas celle d’une commande (correctif de (c1)).
- Les gestes « Créer son chemin (une équipe par service) » et « Dupliquer
  pour… » de « Chemin d’une commande » ne sont pas repris : une commande a sa
  variante, ou choisit un chemin dans la liste, et son équipe à chaque étape
  se choisit dans le tableau de l’étape. Le temps en stock sur un lien du
  chemin ne s’y lit plus (aucun résultat sur une page de réglage) : il se lit
  dans la frise de la commande et dans « Stocks et retours ».

Fichiers : `onglets.js`, `sim.js`, `ateliers.js`, `chemins-page.js`,
`chemins-page.css`, `outils/vocabulaire-regles.cjs`, `mots/` (régénéré),
`index.html` ; `tests/chemins-page-browser.cjs`, `tests/onglets.test.cjs`,
`tests/vocabulaire.test.cjs`, `tests/nav.cjs` et les tests navigateur qui
suivent les pages ; `README.md`.

---

## 2026-11-18 — Évolution 22 (c1) : « Chemins », la nouvelle page

Troisième partie de l’étape B de l’audit, coupée en deux : (c1) la page
nouvelle, (c2) les quatre pages d’avant qui y mènent. Aucun calcul ne change,
ni le format de la sauvegarde. La version 2 n’est pas touchée, ni aucun
fichier commun.

- **À gauche, la liste des chemins**, avec pour chacun son nombre de
  commandes et d’étapes : les chemins que suivent des classes, leurs
  variantes, les chemins à part. « Ajouter un chemin » en tête ; en bas,
  « Toutes les commandes ont un chemin », ou le nombre de celles qui n’en ont
  pas, avec un lien qui les montre.
- **À droite, le chemin choisi** : ses étapes en cases reliées, dans
  l’éditeur d’avant. **Un clic sur une étape montre, dessous, le tableau
  « commande, équipe à cette étape, temps par vol »** : l’équipe d’une
  commande s’y choisit ; une commande sans équipe est « à corriger ».
- **Le nom d’une équipe mène à sa fiche**, dans « Services et équipes » :
  elle ne se règle que là.
- Repliées : « Qui le suit » (classes, exceptions, le chemin de chacune de
  ses commandes, une variante) et « Commandes exclues et ajoutées ».
  « Suivre ces commandes dans les résultats » mène à « Détails ›
  Commandes ».
- Un chemin à part — celui d’une seule commande — se règle avec le même
  éditeur que les autres.
- **La page tient dans l’écran** : elle ne défile pas, chaque colonne défile
  seule ; texte de 13 px au moins.

Fichiers : `chemins-page.js`, `chemins-page.css` (nouveaux), `sim.js`,
`index.html` ; `tests/chemins-page.test.cjs`,
`tests/chemins-page-browser.cjs` (nouveaux), `tests/nav.cjs`,
`tests/mon-unite-browser.cjs`, `tests/chemin-choisi-browser.cjs` ;
`README.md`.

## 2026-11-18 — Évolution 22 (b2) : les cinq pages d’avant mènent à « Services et équipes »

Fin de la partie (b). « Services et équipes » est une seule page : les cinq
pages qu’elle reprend n’existent plus en version 1. Aucun calcul ne change,
ni le format de la sauvegarde. La version 2 n’est pas touchée, ni aucun
fichier commun.

- **Cinq pages de moins** : « Horaires des équipes », « Équipes une par
  une », « Temps par vol », « Temps par vol par service », « Liste des
  services ». Leurs noms, et leurs noms plus anciens, se cherchent toujours
  par « Aller à… » et mènent à « Services et équipes », **au bon endroit** :
  « Ses équipes », les temps du service (du premier service qui en a, si le
  service choisi n’en a pas), la liste. Un lien vers l’une d’elles y mène
  aussi (`onglets.js` : `ANCIENNES`, `resoudre`).
- **Les deux vues d’ensemble ont quitté l’écran** (tous les horaires d’un
  coup, tous les temps par vol d’un coup). **Leurs classeurs Excel sont dans
  « Fichiers »** : un tableau « Classeurs Excel », une ligne par classeur,
  « Importer » et « Exporter » — les mêmes boutons qu’avant, déplacés
  (`fichiers-page.js`).
- **La fiche d’un service de quatre équipes tient en un écran** à
  1 366 × 768, sections repliées : la page prend toute la hauteur sous son
  titre, les sections se resserrent.
- **« Annuler » et « Rétablir »**, en tête, défont et refont le dernier geste
  de la page, qu’il règle une équipe ou un temps par vol (deux histoires).
- Ce que la fiche d’un handling montrait du dernier calcul — ses tournées,
  le plan de ses chauffeurs — se lit dans **« Détails › Vols »** ; « Reprendre
  ce plan en créneaux saisis » reste dans la fiche.
- « Remettre les temps par vol d’exemple » se trouve dans « Réglages » ; des
  temps par vol d’exemple sont dits dans la section des temps de la fiche,
  avec un lien vers « Fichiers ».

Fichiers : `onglets.js`, `services-page.js`, `services-page.css`, `sim.js`,
`ateliers.js`, `index.html`, `fichiers-page.js`, `fichiers-page.css`
(nouveaux), `outils/vocabulaire-regles.cjs`, `mots/reglages.js` ;
`tests/fichiers-page.test.cjs` (nouveau), `tests/onglets.test.cjs`,
`tests/demarrage.test.cjs`, `tests/nav.cjs`, `tests/services-page-browser.cjs`
et les tests navigateur qui passaient par les pages d’avant (liste dans le
corps du commit) ; `README.md`.

## 2026-11-17 — Évolution 22 (b1) : « Services et équipes », la nouvelle page

Deuxième partie de l’étape B de l’audit, coupée en deux : (b1) la page
nouvelle, (b2) les cinq pages d’avant qui y mènent. Aucun calcul ne change,
ni le format de la sauvegarde. La version 2 n’est pas touchée, ni aucun
fichier commun.

- **À gauche, la liste des services**, de l’amont vers l’aval, avec pour
  chacun son nombre d’équipes ou « toujours ouvert » ; « Ajouter un
  service » en tête ; les services supprimés et les zones du plan, par un
  lien en bas.
- **À droite, la fiche du service** : son nom et son type en tête, « Voir ce
  service dans les résultats », « Ses équipes » en tableau (équipe, début,
  jour, personnes, ce qu’elle prépare), « Ses temps par vol » — ou ses
  minutes par compagnie, ses débits, ses durées de lavage, selon son type —
  et « Réglages avancés », repliés.
- **Un clic sur la ligne d’une équipe ouvre sa fiche au même endroit**, avec
  tous ses réglages d’aujourd’hui — y compris son service, son type, ses
  postes de travail, son ordre, qui ne se réglaient que dans « Équipes une
  par une » — et un retour au service.
- **Plus aucun résultat sur la page** : ni heure de fin, ni lien vers le
  planning, ni effectif calculé (« calculé », sans nombre), ni charge du jour
  par compagnie.
- **La page tient dans l’écran** : elle ne défile pas, chaque colonne défile
  seule ; texte de 13 px au moins.
- Les phrases des modules communs qui nomment une page disent le nouveau
  menu (« L’unité › Services et équipes », « Simulation › Réglages ») : deux
  règles de vocabulaire de plus, `mots/` régénéré.

Fichiers : `services-page.js`, `services-page.css` (nouveaux), `ateliers.js`,
`sim.js`, `index.html`, `outils/vocabulaire-regles.cjs`, `mots/*.js` ;
`tests/services-page.test.cjs`, `tests/services-page-browser.cjs`
(nouveaux), `tests/nav.cjs` et les tests navigateur qui réglaient une équipe
dans la fiche de son service ; `README.md`.

---

## 2026-11-17 — Évolution 22 (a) : le menu en deux blocs, quatorze entrées

Première partie de l’étape B de l’audit de l’interface (« regrouper : une
chose se règle à un seul endroit »). Aucun calcul ne change, ni le format de
la sauvegarde. La version 2 n’est pas touchée, ni aucun fichier commun.

- **Le menu montre toutes ses entrées**, sans partie à ouvrir ni mention
  « Plus » : le bloc « Lire » (Synthèse, En direct, Planning, Période,
  Détails, Comparer), le bloc « Régler » en trois espaces — Vols (Programme,
  Retours), L’unité (Services et équipes, Chemins, Plan), Simulation
  (Réglages, Contrôles) —, et « Fichiers » en bas. Vingt-quatre entrées
  avant, quatorze après.
- **Les pages d’aujourd’hui restent toutes là**, sous leur identifiant : celles
  que les parties suivantes fusionnent se suivent, en attendant, en onglets
  internes de leur entrée (« Services et équipes », six ; « Chemins », cinq ;
  « Contrôles », deux), comme celles de « Détails ».
- **L’application s’ouvre sur la Synthèse** quand une journée se calcule,
  sinon sur l’accueil ; la marque, en haut de la barre, mène à l’accueil.
  Cette ouverture n’est pas retenue comme « dernière page ouverte ».
- **L’accueil suit le même rangement** : deux blocs, une tuile par espace ;
  les chemins rejoignent la tuile de l’unité.
- **Une seule pastille**, sur « Contrôles » : les points bloquants et à
  corriger de toute l’unité. Les autres entrées n’en portent plus.
- **« Aller à… »** trouve chaque page par son nom d’avant, par le nom court
  de son entrée (« Retours ») et par le nom de sa partie d’avant
  (« Résultats », « Équipes », « Sauvegarde »).

Fichiers : `onglets.js`, `demarrage.js`, `sim.js`, `avis.js`, `ateliers.js`,
`direct-questions.js`, `index.html`, `menu.css` (nouveau) ; `tests/nav.cjs`,
`tests/onglets.test.cjs`, `tests/demarrage.test.cjs`,
`tests/menu-browser.cjs` et les tests navigateur qui cliquaient l’ancien
menu ; `README.md`.

---

## 2026-11-17 — Correction 22 (b) : la page ne touche plus son stockage trop tôt

Seconde partie de la correction 22. Aucun calcul ne change, ni aucune donnée
enregistrée ; la règle d'enregistrement non plus (un réglage accepté est
écrit dans le geste). La version 2 n'est pas touchée.

- **Le thème** n'est plus lu dans un script en ligne : `index.html` et
  `accueil.html` appellent `theme-tot.js`, en tête de page. Il se pose
  toujours avant le premier dessin.
- **Le premier accès au stockage vient après la lecture de
  `document.cookie`**, dans `theme-tot.js`, dans le garde (`stockage.js`) et
  dans la page de secours, qui reste autonome. Un document ne peut plus
  s'ouvrir coupé de son stockage — un site vierge à l'écran, et rien
  d'enregistré de la visite.
- **Le test des onglets** ôte le garde sans toucher le stockage : il ne
  provoque plus lui-même la course qui le faisait échouer.

Fichiers : `theme-tot.js` (nouveau), `index.html`, `accueil.html`,
`secours.html`, `stockage.js`, `tests/stockage-tot.test.cjs`,
`tests/stockage-tot-browser.cjs` (nouveaux),
`tests/plusieurs-onglets-browser.cjs`, `docs/BANC_ESSAI.md`,
`docs/DESIGN_SYSTEM.md`, `README.md`.

---

## 2026-11-17 — Correction 22 (a) : la cause de deux tests navigateur instables

Première partie de la correction 22. Aucun code de la page ni du moteur ne
change : la cause, et de quoi la mesurer. La version 2 n'est pas touchée.

- **La cause** : un document qui touche `localStorage` avant que le
  navigateur ait fini de l'installer peut se retrouver avec un stockage
  détaché — il ne lit rien de ce qui est enregistré, n'enregistre rien, et
  ne s'en remet pas. Ce n'est pas un délai trop court : la page écrit dans le
  geste même.
- `tests/plusieurs-onglets-browser.cjs` provoquait lui-même cette course, en
  lisant `window.localStorage` au tout début de chaque document pour ôter le
  garde. La page s'y exposait aussi, plus rarement : le thème, lu dans un
  script en ligne en tête de page.
- **Le banc du stockage** : `node outils/banc-stockage.cjs` mesure la course
  et sa parade (lire `document.cookie` avant le premier accès), sur des pages
  minuscules ; `--site`, sur les pages du dépôt.

Fichiers : `outils/banc-stockage.cjs` (nouveau), `docs/BANC_ESSAI.md`,
`README.md`.

---

## 2026-11-17 — Évolution 21 (f) : la vue en direct, trois retouches d'affichage

Dernière partie de l'évolution 21. Aucun calcul ne change. Sans disposition
réglée, la vue en relief est celle d'avant. La version 2 n'est pas touchée.

- **L'angle d'ouverture d'un site disposé** : l'inclinaison de la maquette
  et un cap à peine tourné (25°), à l'ouverture et sur « Tout voir ». Les
  colonnes se lisent toujours de gauche à droite, les rangées du bas restent
  en bas de l'écran, et les volumes montrent une face latérale. (De face, la
  scène se lisait comme un plan vu du dessus.)
- **Le cadrage d'un site disposé** : au centre de la partie libre de la
  toile, hors de la barre de la caméra et de la légende dépliée. Replier ou
  déplier la légende ne déplace pas la caméra ; « Tout voir » recadre selon
  son état du moment.
- **Le retour à « À plat »** : le plan se trace à l'heure courante avant
  d'être montré ; il ne montre plus un instant les chiffres de l'heure où on
  l'avait quitté.

Fichiers : `direct-camera.js`, `direct-vue.js`, `sim.js`, `index.html`
(empreintes), `tests/direct-cadrage.test.cjs`,
`tests/direct-cadrage-browser.cjs` (nouveaux), `tests/direct-face.test.cjs`,
`tests/direct-face-browser.cjs`, `tests/captures-correction-21-browser.cjs`,
`README.md`.

---

## 2026-11-17 — Évolution 21 (e) : une compagnie sans chargement par camion ne lève plus d'avis

Cinquième partie de l'évolution 21. Le calcul ne change pas d'un champ : un
avis de moins, quand c'est voulu. Sans compagnie dans la liste, rien ne
change. La version 2 n'est pas touchée.

- **L'avis « aucun handling ne charge cette compagnie »** garde son texte et
  gagne un bouton, dans « Problèmes » : « C'est voulu : pas de chargement
  pour cette compagnie ».
- **Le choix se retient avec les réglages** : une liste de compagnies
  (`sansChargement`), vide par défaut ; elle se sauvegarde et se restaure.
  Une compagnie de la liste ne lève plus l'avis.
- **La liste se voit et se défait dans la fiche du handling** :
  « Compagnies sans chargement », « remettre l'avis ».
- **Si un handling charge ensuite une compagnie de la liste**, elle en sort
  d'elle-même.

Fichiers : `moteur/production.js`, `moteur/journee.js`, `ateliers.js`,
`avis.js`, `avis.css`, `sim.js`, `index.html` (empreintes),
`tests/sans-chargement.test.cjs`, `tests/sans-chargement-browser.cjs`
(nouveaux), `README.md`.

---

## 2026-11-17 — Évolution 21 (d) : contrôle et doc

Quatrième partie de l'évolution 21. Aucun code de la page ni du moteur ne
change : des captures de contrôle et la documentation. La version 2 n'est
pas touchée.

- **Captures de contrôle**, sur une unité fictive, en clair et en sombre, à
  1 366 × 768 et 1 920 × 1 080 : le planning des équipes avec un relais de
  robot (la commande sur les deux lignes, le repère, la légende), puis avec
  l'infobulle de la part reprise ; la Synthèse d'une journée où le relais ne
  suffit pas (la ligne du service du robot, la carte « Où ça coince »).
  Seize captures vérifiées, gardées hors du dépôt (`ORY_CAPTURES`).
- **Le cahier des charges** : la règle du relais sur une ligne de robot
  (M27), le plafond de l'effectif calculé (M28), la fin d'une équipe de
  robot en relais et le besoin plafonné dans le contrat des résultats.
- **Le banc d'essai** : les deux règles, et ce qu'elles changent aux mesures
  passées du robot — la fin des équipes, les dépassements, le besoin, ce que
  reçoit l'aval ; la limite de l'effectif calculé quand une grande part est
  avancée.
- **Les formats Excel** : la colonne « Postes de travail », les trois
  colonnes de la feuille « Charge », la ligne « Commande avancée » de la
  feuille « Réponses ».

Fichiers : `tests/captures-evolution-21-browser.cjs` (nouveau),
`docs/CAHIER_DES_CHARGES.md`, `docs/BANC_ESSAI.md`, `docs/FORMATS_EXCEL.md`,
`README.md`.

---

## 2026-11-17 — Évolution 21 (c) : le relais du robot dans les résultats

Troisième partie de l'évolution 21. Aucun calcul de la journée ne change :
ce qui se lit du relais suit les parts. La version 2 n'est pas touchée.

- **Les indicateurs de charge et les réponses lisent les parts** : chaque
  équipe est au travail pendant la sienne ; ses plateaux finis, sa file et sa
  fin suivent. « Où ça coince » ne cite plus le robot quand le relais suffit
  à tenir les deux postes, et le cite encore quand il ne suffit pas.
- **Le planning des équipes** : la commande en relais sur les deux lignes,
  chacune pour sa part, avec le repère de relais de la plonge ; au survol,
  « avancé par … : n vols, de hh:mm à hh:mm » et « repris par … à hh:mm ».
- **La Synthèse et le récapitulatif des équipes** : « … avance n vols
  de … » ; « n vols déjà faits par … ».
- **Le plan rejoué et la vue en direct** : la ligne tourne pendant l'avance,
  avec l'équipe qui avance.
- **Les classeurs** : une ligne « Commande avancée » dans la feuille
  « Réponses » ; trois colonnes de plus dans la feuille « Charge »,
  seulement s'il y a une avance.
- **Sans relais**, aucun champ ni aucune colonne de plus.

Fichiers : `moteur/indicateurs.js`, `moteur/reponses.js`,
`planning-vue.js`, `synthese-vue.js`, `synthese-vue.css`, `ateliers.js`,
`direct-etat.js`, `echanges-reponses.js`, `echanges-charge.js`,
`index.html` (empreintes), `tests/robot-relais-fictif.cjs`,
`tests/robot-relais-resultats.test.cjs`, `tests/robot-relais-browser.cjs`
(nouveaux), `README.md`.

---

## 2026-11-17 — Évolution 21 (b) : l'effectif calculé d'un robot ne dépasse pas ses postes de travail

Deuxième partie de l'évolution 21. Le calcul ne change que pour une équipe
de robot dont l'effectif est calculé et qui a des postes de travail ; sans
eux, rien ne change. La version 2 n'est pas touchée.

- **Le réglage « Postes de travail »** (`personnesMax`), qui ne limitait que
  les renforts, **plafonne aussi l'effectif calculé d'une équipe de robot** :
  entre son minimum et ce maximum. La durée de la ligne ne change pas.
- **Dans la fiche d'une équipe de robot**, le champ est toujours visible, à
  côté du minimum : « au plus, renforts compris ». Un maximum sous le
  minimum est refusé, sous le champ ; venu d'un fichier d'avant, il ne
  s'applique pas (le minimum l'emporte) et un avis « à corriger » le dit.
- **Le besoin du service, les indicateurs de charge et les classeurs** lisent
  l'effectif plafonné ; la fiche dit « au plus n postes ».
- **Ne changent pas** : un robot saisi, les équipes à la main, un calcul qui
  n'atteint pas le maximum.

Fichiers : `moteur/production.js`, `moteur/periode.js`,
`moteur/reponses.js`, `ateliers.js`, `avis.js`, `index.html` (empreintes),
`tests/robot-plafond.test.cjs`, `tests/robot-plafond-browser.cjs`
(nouveaux), `README.md`.

---

## 2026-11-17 — Évolution 21 (a) : le relais sur la ligne du robot

Première partie de l'évolution 21. Un calcul du moteur change, et un seul :
les équipes de robot d'une même ligne. La version 2 n'est pas touchée.

- **Deux équipes de robot se suivent sur la même ligne** : quand la première
  a fini ses propres commandes et qu'il lui reste du temps, elle avance
  celles de la suivante, vol par vol, tant que celle-ci n'est pas arrivée.
- **L'ordre de l'avance** : la commande au plus petit temps par vol (le
  barème du service du robot) d'abord ; à égalité, la dernière de la liste ;
  dans une commande, les vols dans l'ordre des départs.
- **Un vol entamé se finit toujours** : la pause due pendant ce vol se prend
  à sa fin, pour sa durée entière. Aucun vol n'est commencé s'il ne finit pas
  avant la fin de la présence : l'avance ne crée jamais d'heure sup.
- **La suivante reprend au premier vol non fait.** Une seule commande, avec
  ses parts (`parts`) : qui a fait quels vols, de quand à quand, pour
  combien de plateaux ; chaque équipe est créditée de sa part.
- **Ne changent pas** : une équipe seule sur sa ligne, une « ligne propre »,
  le débit, le minimum de personnes, les arrêts de la ligne, les renforts,
  les heures sup d'une équipe sur ses propres commandes, les autres équipes.
  Une journée où rien n'est avancé est celle d'avant, champ par champ.

Test dont la valeur attendue change : `tests/robot-ligne.test.cjs`, « la
ligne s'arrête de 12:15 à 13:00 » — la commande de l'après-midi finissait à
13:45 ; le matin, sans fin de présence, l'avance désormais de 08:00 à 09:00.
Le test garde son objet (l'arrêt de la ligne vaut pour l'après-midi) en
donnant au matin une présence qui finit avec sa commande.

Fichiers : `moteur/production.js`, `index.html` (empreintes),
`tests/robot-relais.test.cjs` (nouveau), `tests/robot-ligne.test.cjs`,
`README.md`.

---

## 2026-11-17 — Correction 21 (d) : la légende ne cache pas la scène ; contrôle

Dernière partie de la correction 21. Aucun calcul ne change ; la version 2
n'est pas touchée.

- **Sous 1 500 px de large, la légende est repliée à l'ouverture** : sur un
  portable, elle ne recouvre plus le bas gauche du site. Sur un grand écran,
  elle reste dépliée.
- **Le choix de l'utilisateur est retenu** (un clic, ou Entrée, sur son
  titre) ; l'état pris à l'ouverture n'en est pas un : rien n'est enregistré.
- **Dépliée, elle ne recouvre jamais plus de 20 % de la toile** : au plus
  40 % de sa largeur et la moitié de sa hauteur ; son contenu défile sur une
  petite toile.
- **Captures de contrôle des quatre parties**, sur l'unité fictive, à
  1 366 × 768 et 1 920 × 1 080, en thème clair et sombre.

Fichiers : `sim.js`, `direct.css`, `index.html` (empreintes),
`tests/direct-legende-browser.cjs`,
`tests/captures-correction-21-browser.cjs` (nouveaux),
`tests/direct-portable-browser.cjs`, `README.md`.

---

## 2026-11-17 — Correction 21 (c) : le poste de travail, pour tout un service d'un coup

Troisième partie de la correction 21. Aucun calcul ne change ; la version 2
n'est pas touchée.

- **Un réglage de plus dans la fiche d'un service**, section « Avancé », à
  côté de « Des rayonnages dans sa zone » : « Poste de travail de ses
  équipes, dans la vue en direct » — laisser à chaque équipe (par défaut),
  ou des tables, des trolleys, une machine, des rayonnages, aucun.
- **Le choix s'applique aux équipes du service qui n'ont pas leur propre
  réglage** ; une équipe peut toujours avoir le sien. Sa fiche dit « celui
  de son service » tant qu'elle n'en a pas.
- Sauvegardé avec les équipes ; sans lui, la scène d'aujourd'hui.

Fichiers : `direct-scene.js`, `ateliers.js`, `site-reglages.js`, `sim.js`,
`direct.css`, `index.html` (empreintes), `tests/direct-postes.test.cjs`,
`tests/site-postes-browser.cjs` (nouveaux), `README.md`,
`docs/CAHIER_DES_CHARGES.md`.

---

## 2026-11-17 — Correction 21 (b) : un site disposé s'ouvre de face

Deuxième partie de la correction 21. Aucun calcul ne change ; la version 2
n'est pas touchée.

- **Quand l'utilisateur a disposé les zones, la scène s'ouvre comme il les a
  rangées** : la vue d'ouverture et « Tout voir » regardent le site de face —
  les colonnes de gauche à droite, les rangées du bas en bas de l'écran —,
  de trois quarts haut.
- La caméra reste libre ensuite ; « Cadrer » garde l'angle choisi.
- Sans disposition réglée, l'angle d'aujourd'hui.

Fichiers : `direct-camera.js`, `direct-vue.js`, `index.html` (empreintes),
`tests/direct-face.test.cjs`, `tests/direct-face-browser.cjs` (nouveaux),
`README.md`.

---

## 2026-11-17 — Correction 21 (a) : les files d'une même zone ne se superposent plus

Première partie de la correction 21 (la vue en direct, quatre retouches).
Aucun calcul ne change ; la version 2 n'est pas touchée.

- **Une zone n'a qu'une file.** Dans une zone qui réunit plusieurs services
  (la préparation et le montage, ou deux services qui partagent une zone),
  les chariots qui attendent se rangent à la suite, service après service —
  comme dans la zone choisie pour le chargement. Aucun chariot n'en recouvre
  un autre.
- De même dans la zone de la plonge (les retours sales à la suite de ce qui
  attend un service de la zone) et au quai (une commande sans handling à la
  suite de ce que le handling va charger).
- **Le compte des chariots dessinés ne change pas** ; une zone où une seule
  chose attend ne bouge pas.

Fichiers : `direct-scene.js`, `index.html` (empreintes),
`tests/direct-files-zone.test.cjs` (nouveau),
`tests/captures-direct-browser.cjs` (rendu indépendant de la charge),
`tests/menage-browser.cjs` (rendu indépendant de l'empreinte de la page),
`README.md`.

---

## 2026-11-16 — Évolution 20 (e) : contrôle et doc

Dernière partie de l'évolution 20. Aucun calcul ne change ; la version 2
n'est pas touchée.

- **Captures de contrôle** sur l'unité fictive, à 1 366 × 768 et
  1 920 × 1 080, en thème clair et sombre : la disposition automatique ;
  quatre colonnes et deux rangées du bas ; le panneau « Disposer les zones »
  ouvert ; une zone partagée ; une zone avec rayonnages et tables. Chacune
  est vérifiée et gardée hors du dépôt.
- **Un défaut que ces captures ont montré** : sur un portable, le panneau
  « Disposer les zones » ouvert, la légende cachait une partie du site qu'on
  dispose. Elle s'efface maintenant le temps du panneau.
- **Non-régression** : avec les quatre réglages de l'évolution, les
  résultats, les indicateurs, les réponses et les classeurs (feuille par
  feuille) sont ceux d'avant ; une sauvegarde d'avant se relit et donne le
  site automatique.
- **Doc** : README (« Disposer les zones » : les réglages du site en un coup
  d'œil) ; docs/CAHIER_DES_CHARGES.md (« Les règles du site de la vue en
  direct » : ce qui vient des réglages, ce qui est automatique).

Fichiers : `direct.css`, `index.html` (empreintes),
`tests/captures-disposition-browser.cjs`,
`tests/non-regression-20.test.cjs` (nouveaux),
`tests/empreintes-resultats.cjs`, `README.md`,
`docs/CAHIER_DES_CHARGES.md`.

---

## 2026-11-16 — Évolution 20 (d) : des rayonnages et des postes dans la même zone

Quatrième partie de l'évolution 20. Aucun calcul ne change ; la version 2
n'est pas touchée.

- **Un réglage de plus dans la fiche d'un service**, section « Avancé » :
  « Des rayonnages dans sa zone » (non coché par défaut ; le magasin en a
  toujours — sa fiche le dit, sans case).
- **Les rayonnages se rangent au fond de la zone** ; les îlots des équipes
  (tables, chariots, machine) gardent leur poste de travail et se placent
  devant. Les deux sont dessinés, sans chevauchement, même à l'étroit.
- **La zone garde la place des deux** : sa place minimale compte celle des
  rayonnages.
- Le magasin seul reste l'entrepôt d'aujourd'hui ; sans le réglage, le site
  est celui d'avant.
- Dans la fiche d'un service, les champs de la vue en direct (part de
  surface, zone partagée, rayonnages) se remettent à jour après « Annuler »
  et « Rétablir ».

Fichiers : `moteur/site.js`, `direct-scene.js`, `ateliers.js`,
`site-reglages.js`, `sim.js`, `direct.css`, `index.html` (empreintes),
`tests/site-rayonnages.test.cjs`, `tests/site-rayonnages-browser.cjs`
(nouveaux), `README.md`.

---

## 2026-11-16 — Évolution 20 (c) : ce qui attend son vol se rassemble là où l'utilisateur le dit

Troisième partie de l'évolution 20. Aucun calcul ne change ; la version 2
n'est pas touchée.

- **Un réglage de plus dans la fiche de l'équipe de handling** : « Ce qui
  attend le chargement se range dans la zone de : » — le quai par défaut, ou
  une autre zone de la vue en direct.
- **Avec lui**, les lots finis qui attendent leur vol se dessinent dans la
  zone choisie, d'où qu'ils viennent, et en partent au moment du chargement.
  Le quai ne montre plus que les camions et les chauffeurs. Dans la zone
  choisie, tout se range à la suite, sans qu'un chariot en cache un autre.
- **Aucune autre aire de stockage** : un lot qui attend un service attend
  dans la zone de ce service, comme avant. **Le compte des chariots dessinés
  ne change pas.**
- Sans le réglage, la scène est celle d'avant ; une sauvegarde d'avant se
  relit sans lui.

Fichiers : `moteur/site.js`, `direct-scene.js`, `ateliers.js`, `sim.js`,
`index.html` (empreintes), `tests/direct-attente.test.cjs`,
`tests/direct-attente-browser.cjs` (nouveaux), `README.md`.

---

## 2026-11-16 — Évolution 20 (b) : la disposition, l'utilisateur dit où va chaque zone

Deuxième partie de l'évolution 20. Aucun calcul ne change ; la version 2
n'est pas touchée.

- **Un réglage « disposition »**, gardé avec les équipes, vide par défaut
  (les deux bandes d'aujourd'hui). Réglé : des colonnes, de gauche à droite,
  chacune avec ses zones de haut en bas ; puis des rangées du bas, chacune
  avec une zone et les colonnes qu'elle longe.
- **Les tailles viennent toujours des parts de surface** : chaque zone a
  exactement sa surface ; quand les parts ne tombent pas juste (des colonnes
  moins hautes parce qu'une rangée les longe), ce sont leurs largeurs qui
  s'ajustent. Le site reste un rectangle sans trou.
- **Des allées fines** séparent les colonnes et les rangées ; les personnes
  et les chariots les suivent. Les avions se rangent le long du bord
  extérieur de la zone du quai. L'entrée et l'aire de pause restent au bord.
- **« Disposer les zones »**, dans « En direct » : un panneau à côté de la
  scène, où chaque zone se déplace par glisser-déposer, par ses boutons et
  au clavier ; « Ajouter une colonne », « Retirer cette colonne vide »,
  « Revenir à la disposition automatique » ; « Annuler » et « Rétablir ».
- Une zone absente de la disposition se range à la fin de la dernière
  colonne, et la page le signale ; une zone en double ou disparue est
  ignorée en le disant.

Fichiers : `moteur/disposition.js`, `direct-allees.js`,
`direct-disposer.js` (nouveaux), `moteur/site.js`, `ateliers.js`, `sim.js`,
`direct-scene.js`, `direct.css`, `index.html`, `tests/disposition.test.cjs`,
`tests/site-disposition.test.cjs`, `tests/direct-disposition.test.cjs`,
`tests/direct-disposer.test.cjs`, `tests/direct-disposer-browser.cjs`
(nouveaux), `tests/site-zones-browser.cjs`, `README.md`.

---

## 2026-11-16 — Évolution 20 (a) : les zones de la vue en direct, qui partage la zone de qui

Première partie de l'évolution 20 (la disposition du site, dans la vue en
direct). Aucun calcul ne change ; la version 2 n'est pas touchée.

- **Une annexe rattachée n'a pas de zone à elle** : dans le plan, une annexe
  qui a un parent et qui n'est pas « à part entière » ; ses équipes et ses
  machines sont dans la zone de son parent. Une ligne robotisée annexe de la
  production se dessine donc une seule fois, dans la zone de production.
- **« Dans la vue en direct, partage la zone de »** : un réglage de plus dans
  la fiche d'un service, section « Avancé », sous la part de surface (aucun,
  ou un autre service). Les deux services forment une seule zone, au nom du
  service choisi ; leurs équipes y gardent leurs îlots ; leurs parts de
  surface s'additionnent. Une boucle est refusée en la nommant.
- **Une ligne par robot** : les équipes d'un même service robot se partagent
  une seule ligne, même présentes en même temps ; deux services robot ont
  chacun la leur. Les tunnels de lavage ne changent pas.
- À côté de la scène, rien ne change : chaque service garde sa ligne.
- Sans réglage, le site est celui d'avant, champ par champ — sauf la zone
  d'une annexe rattachée et le nombre de lignes de robots.

Fichiers : `moteur/site.js`, `ateliers.js`, `site-reglages.js`, `sim.js`,
`direct-scene.js`, `direct-vue.js`, `direct.css`, `index.html`,
`tests/site-zones.test.cjs`, `tests/site-zones-browser.cjs`,
`tests/site-unites.cjs`, `tests/site-avant-20.attendu.json` (nouveaux),
`tests/site-genere.test.cjs`, `README.md`, `docs/CAHIER_DES_CHARGES.md`.

---

## 2026-11-16 — Évolution 19, retouches : une valeur masquée gardée par Excel, le repli « Information », la vue en direct sur un portable

Trois retouches demandées après l'évolution 19. Aucun calcul ne change ; le
moteur et la version 2 ne sont pas touchés.

- **Une valeur masquée ne se perd jamais, même par Excel** : l'import d'un
  classeur n'efface plus un réglage masqué que le classeur ne porte pas (les
  durées par compagnie d'une plonge au débit) ; il garde la valeur de la page,
  et le compte rendu le dit. Ce que le classeur porte l'emporte toujours.
- **Le repli s'appelle « Information »** (il disait « rien à faire ») ; quand
  une information propose un geste, elle le dit : « Facultatif », devant le
  geste — dans les pages d'équipes et dans « Contrôles détaillés ».
- **La vue en direct sur un portable** (1 366 × 768) : le titre, le choix de
  la journée de vols et « En relief / À plat » sur une seule ligne ; la
  légende dans un coin de la toile, repliable ; « Tout voir » et le cadrage
  d'ouverture cadrent le bâtiment et les avions présents, pas l'aire vide ; un
  bouton « Plein écran » masque le menu et l'en-tête, Échap en sort. La toile
  fait au moins 560 px de haut.

Fichiers : `jouent.js`, `ateliers.js`, `avis.js`, `avis.css`, `sim.js`,
`index.html`, `direct-vue.js`, `direct-scene.js`, `direct.css`,
`outils/vocabulaire-regles.cjs`, `mots/flow-center.js`,
`tests/jouent.test.cjs`, `tests/jouent-browser.cjs`, `tests/avis.test.cjs`,
`tests/avis-browser.cjs`, `tests/fantome-browser.cjs`,
`tests/services-browser.cjs`, `tests/partage-browser.cjs`,
`tests/boutique-browser.cjs`, `tests/lisibilite-browser.cjs`,
`tests/direct-portable-browser.cjs`, `tests/direct-ateliers-browser.cjs`,
`tests/direct-circulation-browser.cjs`, `tests/direct-scene.test.cjs`,
`README.md`, `docs/CAHIER_DES_CHARGES.md`.

---

## 2026-11-16 — Évolution 19 (e) : la page des vols montre les vols ; contrôle et doc

Cinquième et dernière partie du nettoyage de l'interface de la version 1.
Aucun calcul ne change ; le moteur et la version 2 ne sont pas touchés.

- **Le tableau des vols du jour**, sous l'import : vol, compagnie, heure de
  départ, passagers par classe ; trié par heure, avec une recherche ; sur la
  largeur de la page ; il suit le jour d'un programme daté.
- **Un seul bouton, « Importer des vols »**, qui reconnaît le format du
  fichier à ses en-têtes (le modèle CSV, le CSV daté, l'export de l'ERP, le
  classeur des vols) et dit lequel ; un format inconnu est refusé en disant
  les colonnes lues. La lecture des vols ne change pas.
- **Les modèles à télécharger** sont dans un menu, « Modèles », à côté.
- **Captures de contrôle** sur des données fictives, à 1 366 × 768 et
  1 920 × 1 080, en clair et en sombre (hors du dépôt) : la page des vols, une
  fiche de plonge par vol et au débit, les temps par vol, le panneau des
  problèmes.
- **Doc** : README, `docs/CAHIER_DES_CHARGES.md` (le vocabulaire retenu, la
  règle « un réglage qui ne joue pas ne s'affiche pas », les trois niveaux
  d'avis, la page des vols), `docs/FORMATS_EXCEL.md` (les en-têtes qui
  signent chaque format).

Fichiers : `vols-page.js` et `vols-page.css` (nouveaux), `sim.js`,
`index.html`, `onglets.js`, `tests/vols-page.test.cjs`,
`tests/vols-page-browser.cjs` et `tests/captures-evolution-19-browser.cjs`
(nouveaux), `tests/import-flights-browser.cjs`,
`tests/programme-date-browser.cjs`, `README.md`,
`docs/CAHIER_DES_CHARGES.md`, `docs/FORMATS_EXCEL.md`, `docs/BANC_ESSAI.md`.

---

## 2026-11-16 — Évolution 19 (d) : un problème est un problème

Quatrième partie du nettoyage de l'interface de la version 1. Aucun calcul ne
change ; le moteur et la version 2 ne sont pas touchés.

- **Trois niveaux, les mêmes mots partout** : « bloquant » (le calcul ne se
  fait pas, ou une commande n'est préparée par personne), « à corriger » (le
  calcul se fait, mais il est faux pour une part), « information » (rien à
  faire). Dans le panneau des Problèmes, sur le nombre du menu et ceux des
  onglets, dans les pages d'équipes, « Contrôles détaillés », la Synthèse et
  l'état du calcul.
- **Le compteur du menu ne compte que les deux premiers** : une commande sans
  vol ce jour-là, un service en bout de chaîne, ce que la journée montre ne
  sont plus comptés. Son ton (rouge, ambre) et sa bulle disent les niveaux.
- **Les informations se lisent repliées, sous les autres**, et se déplient.
- Le niveau d'un point du calcul se lit dans son code (`avis.js`) ; les codes
  que le moteur laisse passer sont relus dans sa source par le test.
- `problemes.js`, commun avec la version 2, n'est pas touché ; la version 1
  ne charge plus sa copie (`mots/problemes.js`, retirée).

Fichiers : `avis.js` et `avis.css` (nouveaux), `sim.js`, `ateliers.js`,
`synthese-vue.js`, `resultats-vue.js`, `index.html`,
`outils/vocabulaire-regles.cjs`, `mots/flow-center.js`, `mots/simulation.js`,
`mots/problemes.js` (retiré), `tests/avis.test.cjs` et
`tests/avis-browser.cjs` (nouveaux), `tests/vocabulaire.test.cjs`,
`tests/problemes-browser.cjs`, `tests/fantome-browser.cjs`,
`tests/partage-browser.cjs`, `tests/services-browser.cjs`,
`tests/lisibilite-browser.cjs`, `README.md`, `docs/CAHIER_DES_CHARGES.md`.

---

## 2026-11-15 — Évolution 19 (c) : ce qui se supprime

Troisième partie du nettoyage de l'interface de la version 1. Aucun calcul ne
change ; le moteur et la version 2 ne sont pas touchés.

- **Les temps par vol d'une mise à disposition** : un service dont toutes les
  équipes sont des mises à disposition n'a plus sa ligne dans « Temps par vol
  par service » (une note le dit) ; ses valeurs restent dans la sauvegarde.
- **Les stockages vides du plan** : un ancien stockage « à rattacher »,
  rattaché à aucune zone et sans contenu, n'est plus listé ; il est retiré à
  la prochaine sauvegarde, et la restauration le dit en une ligne (« n
  stockages vides retirés du plan »). Un stockage rattaché ou renseigné ne
  change pas.
- **La mention « Version 2, en construction »** quitte le menu de la
  version 1.
- **L'attente en minutes d'une équipe** quitte les pages de réglage (carte,
  lots de la fiche, tableau des horaires, ligne d'un robot) ; l'heure de fin
  simulée reste, avec un lien vers le planning des équipes.

Fichiers : `plan-menage.js` (nouveau), `jouent.js`, `jouent-vue.js`,
`ateliers.js`, `sim.js`, `planning-vue.css`, `index.html`,
`tests/plan-menage.test.cjs` et
`tests/menage-browser.cjs` (nouveaux), `tests/jouent.test.cjs`,
`tests/storage-browser.cjs`, `tests/v2-browser.cjs`, `README.md`.

---

## 2026-11-15 — Évolution 19 (b) : un réglage qui ne joue pas ne s'affiche pas

Deuxième partie du nettoyage de l'interface de la version 1. Aucun calcul ne
change ; le moteur et la version 2 ne sont pas touchés.

- **Un champ ne s'affiche que quand il joue.** Plonge : le débit de chaque
  tunnel et le plafond, si elle lave au débit ; ses durées par compagnie, si
  elle lave par vol. Robot : le débit général, si une commande n'a pas le
  sien. Mise à disposition : l'heure, le jour et les vagues, si elle sert à
  heures fixes. Handling : « vols en même temps », sans chauffeurs comptés ;
  les créneaux, saisis et non calculés.
- **La ligne « n réglages ne jouent pas ici »**, sous la fiche d'une équipe
  (dans « Équipes une par une » comme dans « Services et équipes ») : dépliée,
  elle montre les champs masqués, grisés, chacun avec sa raison en une phrase.
- **Une valeur masquée n'est jamais effacée** : elle est gardée et
  sauvegardée. Passer la plonge « au débit » n'efface plus ses durées par
  compagnie.
- **Temps par vol par service** : un service qui travaille par compagnie (le
  handling, une plonge par vol, un service à une équipe par compagnie) montre
  ses minutes par compagnie et un lien vers sa fiche, pas des temps par
  classe.
- **Le menu** : « Liens entre services » n'y est que si au moins une commande
  n'a pas de chemin ; sinon « Aller à… » y mène encore.
- Une retouche de la partie (a) : l'exemple en tête de « Temps par vol par
  service » dit « 1 h par vol, pour une personne » (« 1 h de travail pour un
  vol »).

Fichiers : `jouent.js`, `jouent-vue.js`, `jouent.css` (nouveaux),
`ateliers.js`, `onglets.js`, `demarrage.js`, `sim.js`, `index.html`,
`outils/vocabulaire-regles.cjs`, `mots/reglages.js`, `tests/jouent.test.cjs`
et `tests/jouent-browser.cjs` (nouveaux), `tests/onglets.test.cjs`,
`tests/nav.cjs`, `tests/menu-browser.cjs`, `tests/coquille-browser.cjs`,
`README.md`, `docs/CAHIER_DES_CHARGES.md`.

---

## 2026-11-15 — Évolution 19 (a) : un seul mot par chose

Première partie du nettoyage de l'interface de la version 1 (étape A d'un
audit de l'interface). Aucun calcul ne change ; le moteur et la version 2 ne
sont pas touchés.

- **Les mots.** Dans tout ce qui s'affiche (titres, menus, libellés, bulles,
  messages, avis, boutons) : « équipe », jamais « case » ni « atelier » ;
  « chemin », jamais « flux » pour le chemin d'une commande (« flux » reste
  pour ce qui circule sur le plan, dans « Liens entre services ») ; « temps
  par vol », jamais « barème », « heures de travail » ni « temps de
  travail » ; « mise à disposition », « toujours ouverte » ou « ouverte de …
  à … », jamais « boutique » ni « sert tout le monde ». Les pages « Chemins
  de production », « Temps par vol par service » et « Temps par vol »
  remplacent « Flux de production », « Barème par service » et « Heures de
  travail » ; « Aller à… » trouve encore les anciens noms.
- **Les classeurs** écrivent les nouveaux mots et relisent les anciens : les
  feuilles « Temps par vol » (« Barème »), « Récap des équipes » (« Cases »),
  « Équipes » (« Ateliers ») ; les colonnes « Équipe » (« Case »,
  « Atelier ») et « Heures pour la journée » (« Heures de travail »). Un
  classeur d'avant s'importe tel quel.
- **Sans toucher aux fichiers communs.** Dix modules de la page sont communs
  avec la version 2, gelée : la version 1 charge à leur place une copie
  rangée dans `mots/`, où seul le texte affiché change. `node
  outils/vocabulaire.cjs` écrit ces copies d'après les règles de
  `outils/vocabulaire-regles.cjs` ; un test refuse une copie dont le code
  s'écarte du module commun, ou qui a vieilli. `classeurs-anciens.js`
  enveloppe la lecture des classeurs ; `mots-moteur.js` réécrit à l'affichage
  (et dans le classeur du calage) les messages du moteur qui disent encore
  « atelier », « case », « barème ».
- **Ce qui ne change pas** : les identifiants du code, les clés de la
  sauvegarde, les noms de fichiers ; le résultat d'une journée et d'une
  période, les indicateurs, les réponses, le JSON des outils et l'export JSON
  de la journée. Dans les classeurs des résultats, quatre phrases changent de
  mots (deux dans « Lisez-moi », deux remarques dans « Réponses »), aucun
  chiffre.

Fichiers : `outils/vocabulaire.cjs`, `outils/vocabulaire-regles.cjs`,
`mots/*.js`, `classeurs-anciens.js`, `mots-moteur.js` (nouveaux),
`index.html`, `ateliers.js`, `sim.js`, `onglets.js`, `demarrage.js`,
`calage-vue.js`, `calage-nuage.js`, `synthese-vue.js`, `resultats-vue.js`, `comparer-vue.js`,
`site-reglages.js`, `direct-vue.js`, `echanges-charge.js`,
`echanges-calage.js`, `echanges-reponses.js`, `outils/simuler-periode.cjs`,
`tests/vocabulaire.test.cjs` et `tests/vocabulaire-browser.cjs` (nouveaux),
les tests qui lisaient les anciens mots, `README.md`,
`docs/CAHIER_DES_CHARGES.md`, `docs/FORMATS_EXCEL.md`.

---

## 2026-11-15 — Évolution 16, retouches : la scène d'abord, des étiquettes discrètes, des personnes qui tombent juste

Trois retouches de la vue en direct, vues sur un portable (1 366 × 768) avec
une unité d'une quinzaine de services. Aucun calcul ne change ; le moteur
n'est pas touché.

- **La scène d'abord.** À l'ouverture, sur « Tout voir » et quand la fenêtre
  change de taille, le site cadré remplit la toile : plus aucune bande n'est
  gardée libre, et la marge ne dépasse pas 5 % (24 px, jamais plus de 4 % du
  petit côté). La légende et la note tiennent sur une seule ligne, que « Tout
  lire » déplie (toute la légende, la note entière, les gestes de la caméra).
  Sous 1 500 px de large, « En ce moment » est replié à l'ouverture de la
  scène ; son bouton l'ouvre, le choix est retenu.
- **Les étiquettes ne cachent pas la scène.** Une étiquette ne dit que le nom
  du service, en petit ; ses chiffres se lisent au survol, sur le service
  choisi, et en permanence pour le seul goulot du moment. Seuls les vols
  qu'on charge ou qui partent dans l'heure portent leur étiquette, six au
  plus ; les autres, au survol. À l'ouverture, les étiquettes couvrent moins
  de 15 % de la toile.
- **Le tableau « Les personnes » tombe juste.** Sa colonne « En pause »
  devient « En pause, en appui ou en chemin », comme la légende : pour chaque
  service, la somme des trois colonnes fait les présents — des chauffeurs sur
  la route ne laissent plus trois zéros. Le détail d'un service dit ses
  personnes avec les mêmes mots.

Fichiers : `direct-camera.js`, `direct-vue.js`, `direct-scene.js`,
`direct-questions.js`, `direct-panneau.js`, `direct.css`, `sim.js`,
`index.html`, `tests/direct-portable-browser.cjs` (nouveau), `tests/nav.cjs`,
`tests/plan-rejoue-fictif.cjs`, les tests relus de la vue en direct,
`README.md`, `CHANGELOG.md`.

---

## 2026-11-15 — Évolution 16 (g) : la vue en direct — le menu, le contrôle et la doc

- **Dans le menu Résultats, « En direct » remplace « Le plan rejoué »** et
  vient juste après la Synthèse. L'ancien nom se cherche toujours dans
  « Aller à… » ; l'adresse de la page (`j-plan`) et la page retenue ne
  changent pas. La vue à plat (le plan dessiné) reste, par le choix **« En
  relief / À plat »** dans la page, avec les mêmes données.
- Les mots qui nommaient la page suivent : le texte sous son titre et sa
  tuile d'accueil, le geste « Rejouer la journée » de la palette, la rubrique
  de la fiche des raccourcis (touche ?), avec les touches de la vue en relief,
  et le lien de la Synthèse (« Voir la journée en direct → »).
- **Des captures de contrôle** (`tests/captures-direct-browser.cjs`), sur
  l'unité fictive, en thème clair et sombre, à 1 280 et 1 920 px : à
  l'ouverture, pendant un goulot, en suivant un vol, sous deux autres angles.
  Chacune est vérifiée et gardée hors du dépôt.
- **Une retouche que ces captures ont montrée** : le trait qui relie une
  étiquette à son ancre pouvait barrer une autre étiquette. La scène trace
  maintenant tous les traits, puis tous les cartouches.
- **La non-régression** : le JSON des outils d'une journée et d'une période,
  chaque feuille de leurs classeurs, et — sur la journée fictive que la vue
  rejoue — le résultat du moteur, les indicateurs de charge et les réponses
  ont les empreintes calculées sur le commit d'avant l'évolution 16
  (`tests/non-regression-16.test.cjs`). Dans la page, regarder la journée ne
  la change pas : le résultat, les indicateurs, les réponses et l'export de
  la journée sont identiques, octet pour octet, avant et après.
- **La doc** : le README dit ce que montre la vue en direct, les règles qui
  génèrent le site, et ce qui y est une mise en scène (un tableau : réglage,
  résultat, ou mise en scène) ; `docs/CAHIER_DES_CHARGES.md` met à jour V2,
  V3, V4 et V5.

Ce qui ne change pas : aucun calcul, aucun résultat, aucun export. La
version 2 n'est pas touchée ; `palette.js`, commun avec elle, non plus (la
page de la version 1 renomme la rubrique de la fiche une fois ouverte).

Fichiers : `onglets.js`, `demarrage.js`, `sim.js`, `index.html`,
`direct-dessin.js`, `direct-vue.js`, `tests/captures-direct-browser.cjs`,
`tests/non-regression-16.test.cjs` et `tests/direct-dessin.test.cjs`
(nouveaux), `tests/empreintes-resultats.cjs`, `tests/onglets.test.cjs`,
`tests/details-browser.cjs`, `tests/periode-browser.cjs`,
`tests/palette-browser.cjs`, `README.md`, `docs/CAHIER_DES_CHARGES.md`,
`CHANGELOG.md`.

---

## 2026-11-14 — Évolution 16 (f) : la vue en direct — les cinq réponses, à côté de la scène

À droite de la scène (dessous sur un écran étroit), le panneau répond aux cinq
questions de l'évolution 15, lues dans son module, à l'heure rejouée.

- **1. Les personnes** par service à cette heure : au travail, en pause, sans
  travail, présents ; l'unité ; la réponse de la journée. Le nom d'un service
  ouvre son détail.
- **2. Où ça coince** à cette heure, et sur la journée. **3. La fin de chaque
  service** et ses heures sup. **4. Ce qui part en retard**, avec la cause.
- **5. Ce que change l'essai**, s'il y en a deux, avec le choix **« Référence
  / Essai »** : la scène rejoue l'un ou l'autre à la même heure, et le dit.
- Sur un écran de moins de 1 100 px, le panneau passe sous la scène, qui
  garde toute la largeur.
- D'un site à l'autre de même emprise (un autre essai, un réglage qui ne
  change pas le site), la caméra reste où on l'a mise.

Ce qui ne change pas : aucun calcul. Les réponses sont celles du module, dans
les mots de la Synthèse ; les personnes à l'heure rejouée, celles des
indicateurs. Un essai retenu garde sa journée telle qu'elle était. La
version 2 n'est pas touchée.

Fichiers : `direct-questions.js` (nouveau), `direct-panneau.js`,
`direct-vue.js`, `direct.css`, `sim.js`, `index.html`,
`tests/direct-questions.test.cjs` et `tests/direct-questions-browser.cjs`
(nouveaux), `tests/direct-lire-browser.cjs` et
`tests/direct-camera-browser.cjs` (le panneau, relus), `README.md`,
`CHANGELOG.md`.

---

## 2026-11-14 — Évolution 16 (e) : la vue en direct — lire et agir

La scène dit où regarder, et répond quand on la touche.

- **Le sol d'une zone se teinte** selon le module des réponses
  (`direct-lire.js`) : avertissement quand un arrivage y attend au-delà du
  seuil d'attente ou que des personnes y travaillent après leur horaire ;
  critique quand le service est un goulot du jour, dans le moment où il
  coince. **Le goulot du moment** porte un contour qui pulse et la phrase de
  la Synthèse.
- **À l'ouverture**, l'heure rejouée est le moment où le premier goulot du
  jour commence à coincer ; sans goulot, le pic de travail.
- **La barre du temps** (`direct-temps.js`) : les personnes au travail, les
  arrivages en attente, un repère par départ de vol, les jours ; l'heure s'y
  déplace à la souris, au doigt, aux flèches. **« Point suivant »** saute au
  prochain moment à regarder ; la barre d'espace lit et met en pause.
- **Un clic sur un service** ouvre son détail dans le panneau
  (`direct-panneau.js`) : ses équipes, ses personnes par état, ses lots à
  faire, ses arrivages en attente, ses personnes sans travail, sa courbe de
  charge. La liste des services est une liste de boutons. Un service choisi
  qui n'a aucune équipe n'est pas dans la scène : le panneau le dit et
  propose d'en ajouter une, comme celui du plan dessiné ; sans journée à
  rejouer, il mène à la description de l'unité.
- **Un clic sur un chariot ou un avion suit ce vol** : ses lots restent nets,
  le reste pâlit, la phrase qui explique son retard s'affiche. Échap annule.
- En relief, l'en-tête du plan dessiné et sa bande de chiffres laissent leur
  place à la scène ; une zone où il n'y a personne et rien à faire ne dit que
  son nom ; les mots posés dans la scène se placent avec les étiquettes.

Ce qui ne change pas : aucun calcul. `moteur/reponses.js` gagne `quand` — le
détail des arrivages qui attendent et des lots en retard, lu par les mêmes
fonctions que ses réponses, identiques octet pour octet. Aucune règle ni aucun
seuil n'est ajouté. La version 2 n'est pas touchée.

Fichiers : `direct-lire.js`, `direct-temps.js`, `direct-panneau.js`
(nouveaux), `moteur/reponses.js` (`quand`), `synthese-vue.js` (ses mots,
exportés), `direct-vue.js`, `direct-scene.js`, `direct-camera.js`,
`direct-dessin.js`, `direct.css`, `sim.js`, `index.html`,
`tests/direct-lire.test.cjs` et `tests/direct-lire-browser.cjs` (nouveaux),
`tests/plan-rejoue-fictif.cjs`, les tests relus (l'heure d'ouverture, les
étiquettes, le service sans équipe), `README.md`, `CHANGELOG.md`.

---

## 2026-11-14 — Évolution 16 (d) : la vue en direct — ce qui circule

La scène montre ce que la journée déplace, lu dans son résultat.

- **Les lots sont des chariots** (`direct-etat.js`, `direct-scene.js`) : un
  par tranche de repas, un au moins par lot ; la légende dit la tranche (« un
  chariot = 50 repas », doublée au-delà de 500 chariots en stock) et une
  couleur par nature — repas, équipement, retour sale.
- **Un lot en cours est dans l'îlot de son atelier** (au bout d'une table, ou
  sur le trolley où l'on travaille) ; **un lot en stock attend dans la file du
  service qui va le prendre**, en rangs depuis le couloir : les chariots en
  file égalent les stocks du résultat. Au moment où il change de service, il
  roule deux minutes rejouées, en convoi, poussé par un personnage.
- **Ce qui est prêt attend au quai du handling** ; chaque tournée est un
  véhicule (camion ou véhicule léger) du quai aux avions, pendant son trajet
  et seulement là.
- **Chaque vol est un avion** au bord de la scène, avec son numéro et son
  heure ; il décolle à son départ. Chargé en retard, son étiquette prend la
  couleur critique et dit le retard.
- **Les retours sales** rejoignent la file de la plonge ; chaque tunnel
  s'anime quand il lave, et seulement lui ; un lavage en relais reste dans
  son tunnel ; arrêté, il reste devant, marqué « arrêté » ; le reste du soir
  reste visible. **La ligne robotisée** s'anime quand son équipe travaille,
  avec sa cadence en clair.
- « Tout voir » montre aussi l'aire des avions. Les étiquettes des avions se
  posent avec celles des services, sans recouvrement.

Ce qui ne change pas : aucun calcul — la scène lit le journal des lots, les
séjours en stock, les vols et les tournées du résultat ; elle n'ajoute aucune
règle ni aucun seuil. La version 2 n'est pas touchée.

Fichiers : `direct-etat.js`, `direct-scene.js`, `direct-dessin.js`,
`direct-vue.js`, `direct.css`, `sim.js`, `index.html`,
`tests/direct-circulation.test.cjs` et `tests/direct-circulation-browser.cjs`
(nouveaux), `tests/direct-camera-browser.cjs` et
`tests/direct-ateliers-browser.cjs` (la légende et un point du sol, relus),
`README.md`, `CHANGELOG.md`.

---

## 2026-11-14 — Évolution 16 (c) : la vue en direct — les ateliers et les personnes

La scène respecte les réglages de la simulation : les mêmes ateliers, le même
nombre de personnes.

- **Un atelier réglé = un îlot** dans la zone de son service
  (`direct-scene.js`), avec son nom à partir du zoom où il se lit. Des îlots
  qui ne tiennent pas se resserrent ensemble : aucun n'est supprimé, aucun ne
  sort de sa zone.
- **Chaque atelier montre exactement ses personnes**, dans l'état que disent
  les indicateurs de charge à chaque créneau de 15 minutes : au travail
  (accent), sans travail (avertissement), en pause, en appui ou en chemin
  (neutre). En pause, elles sont dans l'aire de pause ; leurs déplacements
  sont une mise en scène, en deux minutes rejouées.
- **Le « poste de travail »** d'une équipe, dans sa fiche : des tables (une
  pour deux personnes), des trolleys, une machine, des rayonnages, ou aucun.
  Par défaut : une machine pour un robot ou un lavage, des trolleys à
  l'armement et à la dotation, des rayonnages au magasin, des tables
  ailleurs. Il se garde avec les ateliers (`poste`), donc dans « Tout
  sauvegarder » et « Restaurer » ; une sauvegarde d'avant prend les défauts.
- **La légende des personnes**, dans la bande, et la phrase sous elle : « Les
  ateliers et le nombre de personnes sont ceux de vos réglages ; le moteur
  calcule combien de personnes sont dans chaque état ; leurs déplacements sont
  une mise en scène. »
- Les étiquettes des services se tiennent au-dessus du fond de leur zone, pour
  ne pas cacher les îlots.

Ce qui ne change pas : aucun calcul — le poste de travail n'entre ni dans la
journée ni dans les indicateurs (leur JSON est le même, champ par champ). La
version 2 n'est pas touchée.

Fichiers : `direct-scene.js`, `direct-vue.js`, `direct.css`, `ateliers.js` (le
réglage, gardé et saisi), `sim.js`, `index.html`,
`tests/direct-ilots.test.cjs` et `tests/direct-ateliers-browser.cjs`
(nouveaux), `README.md`, `CHANGELOG.md`.

---

## 2026-11-14 — Évolution 16 (b) : la vue en direct — la caméra, on se déplace dans le site

Le plan rejoué s'ouvre « En relief » : le site généré, dessiné dans un canvas
2D sans bibliothèque, vu par une caméra qu'on déplace. « À plat » garde le
plan dessiné, avec les mêmes données.

- **La caméra** (`direct-camera.js`, sans navigateur) : une projection
  orthogonale ; on tourne sur 360°, on incline de 25° à 80°, on se déplace et
  on zoome. À l'ouverture et sur « Tout voir » : l'angle de la maquette, la
  scène entière à 24 px des bords ; elle y tient encore à tout angle tant
  qu'on n'a ni déplacé ni zoomé.
- **Les gestes** (`direct-vue.js`) : glisser déplace ; Maj + glisser ou le
  bouton droit tourne et incline ; la molette zoome ; les flèches ou ZQSD,
  A et E, + et −, 0 ; des boutons tourner, incliner, −, +, « Cadrer », « Tout
  voir » ; un doigt déplace, deux doigts zooment et tournent. Avec « réduire
  les animations », la caméra change d'angle sans animation.
- **La scène** (`direct-scene.js`, `direct-dessin.js`) : les sols, les murs
  bas — dessinés seulement du côté opposé à la caméra —, les machines des
  réglages ; les objets du fond vers l'avant.
- **Les étiquettes** : le nom du service, « n au travail / n présents », « n
  lots à faire » ; droites, à taille fixe, sans recouvrement. Leurs chiffres
  sont lus dans les indicateurs et les stocks de la journée
  (`direct-etat.js`) : aucun calcul nouveau.
- **Le choix « En relief / À plat »**, à côté du titre de la page (la phrase
  sous le titre est raccourcie : « Rejouez la journée : qui travaille, qui
  attend, ce qui est prêt. » — la ligne du titre garde sa hauteur).
  « Voir sur le plan » (les liens de l'unité) ouvre la vue à plat : les liens
  se dessinent sur le plan dessiné.
- **La vue à plat** : « Tout voir » compte toutes les zones dessinées (zones
  de production, locaux, chambres froides…), plus seulement les services :
  un plan aux coordonnées négatives n'est plus coupé à gauche.
- **La fluidité**, mesurée sur une unité fictive de 300 personnes et 500
  chariots, caméra en mouvement, à 1 920 px : 60 images par seconde (le
  dessin d'une image : 3 ms en moyenne).

Ce qui ne change pas : aucun calcul ; les résultats, les indicateurs et les
exports. La version 2 n'est pas touchée : tout est dans des modules de la
version 1.

Fichiers : `direct-camera.js`, `direct-scene.js`, `direct-etat.js`,
`direct-dessin.js`, `direct-vue.js`, `direct.css` (nouveaux), `sim.js`,
`index.html`, `onglets.js`, `demarrage.js` (la phrase de la page),
`tests/direct-camera.test.cjs`, `tests/direct-scene.test.cjs`,
`tests/direct-camera-browser.cjs`, `tests/direct-ips-browser.cjs` (nouveaux),
`tests/nav.cjs`, `tests/plan-rejoue-fictif.cjs`, `README.md`, `CHANGELOG.md`.

---

## 2026-11-14 — Évolution 16 (a) : la vue en direct — le site, généré par des règles

La vue en relief ne recopiera pas le plan dessiné : elle montre un site
schématique, généré à partir des réglages de la simulation. Cette partie pose
la génération et son réglage ; le dessin vient avec la partie (b).

- **`moteur/site.js`** (nouveau, sans navigateur) : `generer({ ateliers,
  parcours, noms, surfaces, regime })` rend le site — un rectangle, deux
  bandes de zones de part et d'autre d'un couloir central, l'entrée et l'aire
  de pause, les avions à droite. Les mêmes réglages donnent le même site.
- **Les zones** : une par service qui a un atelier ; la préparation et le
  montage dans une seule zone, « FOOD ». Dans l'ordre du chemin : le magasin
  d'abord, le quai du handling au bout côté avions, la plonge au bout de
  l'autre bande.
- **Les parts de surface** : par défaut le magasin 1/5, la production 1/5,
  l'armement 1/5, les autres services 2/5 au prorata de leurs personnes ;
  les parts se ramènent à 1 ; aucune, réglée ou par défaut, ne descend sous
  la place des ateliers du service.
- **Le robot** : autant de lignes robotisées, dans la zone FOOD, que
  d'ateliers robot présents en même temps. **La plonge** : le plus grand
  nombre de tunnels tenus en même temps. **Le magasin** : des rayonnages.
  Les machines se rangent en rangs puis en colonnes (en long dans une zone
  étroite), dans leur zone, sans jamais se recouvrir.
- **Un réglage par service**, « Part de surface, dans la vue en direct »
  (Équipes › Services, section « Avancé »), en %, vide pour le défaut. Il est
  gardé avec les ateliers (`surfaces`), donc dans « Tout sauvegarder » et
  « Restaurer » ; une sauvegarde d'avant prend les défauts.

Ce qui ne change pas : aucun calcul — le réglage n'entre pas dans la journée ;
les résultats, les indicateurs et les exports sont ceux d'avant. La fiche du
service est dessinée par `unite.js`, commun aux deux versions : il n'est pas
modifié, le champ est ajouté par un module de la version 1
(`site-reglages.js`). La version 2 n'est pas touchée.

Fichiers : `moteur/site.js` et `site-reglages.js` (nouveaux), `ateliers.js`
(la part gardée, lue et réglée), `sim.js`, `index.html`,
`tests/site-genere.test.cjs` et `tests/site-surface-browser.cjs` (nouveaux),
`README.md`, `CHANGELOG.md`.

---

## 2026-11-14 — Banc d'essai, correction 19 (retouche) : la reprise sur n'importe quel tunnel de l'équipe qui arrive

Constat du banc : une nuit qui ne tient qu'un tunnel venait encore sans rien
laver quand le lavage s'était arrêté sur un autre. La reprise exigeait le
même nom de tunnel : c'était la consigne, et elle était fausse.

- **La reprise n'exige plus le même tunnel** (`moteur/production.js`, la
  plonge par vol). Un lavage arrêté attend ; une équipe qui arrive ensuite
  le reprend sur n'importe lequel de ses tunnels libres, d'abord, pour sa
  durée restante (déjà en minutes d'un tunnel normal), à la vitesse de ce
  tunnel. Entre plusieurs tunnels : celui où la reprise finirait le plus
  tôt, comme pour un vol (un tunnel plus rapide d'abord) ; le résultat ne
  dépend pas de l'ordre de saisie des tunnels.
- **Dans l'ordre des arrêts** : à chaque arrivée d'équipe, les lavages
  arrêtés avant elle lui sont proposés du plus ancien arrêt au plus récent ;
  avec un seul tunnel, l'un après l'autre. Les vols qui attendaient cette
  équipe viennent après ses reprises — sauf un vol arrivé plus tôt, déjà
  placé dans son tunnel avant que l'arrêt ne soit connu, et un vol passé en
  relais dans ce tunnel : ils gardent leur place.
- **Le relais sans interruption reste sur la même machine.** Une équipe déjà
  là quand le lavage s'arrête ne le reprend pas ; un tunnel pris n'est pas
  libre : la reprise attend qu'il le soit. Le tunnel où le lavage s'est
  arrêté est libre dès l'arrêt.
- Une nuit sous condition qui s'ouvre n'a jamais zéro lavage quand il reste
  un lavage arrêté.

Une journée sans lavage arrêté, ou dont le lavage arrêté n'a aucune équipe
qui arrive ensuite, rend le résultat d'avant, champ par champ. Aucun réglage
nouveau ; la version 2 n'est pas touchée.

Tests dont la valeur attendue change : `tests/plonge-reprise.test.cjs` (une
nuit au « Tunnel 2 » reprend le lavage arrêté au « Tunnel 1 » ; une équipe à
un tunnel reprend les deux lavages arrêtés, l'un après l'autre),
`tests/plonge-absorbable-seule.test.cjs` (la nuit lave les quatre vols,
760 u, au lieu de deux) et `tests/plonge-heures-sup.test.cjs` (la nuit
reprend V1 de 23:00 à 23:30, puis lave V2 de 23:30 à 01:00).

Fichiers : `moteur/production.js`, `tests/plonge-reprise.test.cjs`,
`tests/plonge-absorbable-seule.test.cjs`, `tests/plonge-heures-sup.test.cjs`,
`docs/BANC_ESSAI.md`, `docs/CAHIER_DES_CHARGES.md`,
`docs/MODELE_ATELIERS.md`, `README.md`, `CHANGELOG.md`, `index.html` (les
empreintes).

---

## 2026-11-14 — Banc d'essai, correction 19 (b) : un reste normal ne fait pas coincer la plonge

Constat du banc : la plupart des jours, il reste du sale le soir, et la
Synthèse disait alors que la plonge coince. Or un vol revenu en fin de soirée
se lave normalement le lendemain matin : c'est le fonctionnement ordinaire,
pas un blocage.

- **La règle**, sans seuil ni réglage : la plonge par vol ne coince pour son
  reste du soir que si la première équipe du lendemain ne peut pas
  l'absorber pendant sa présence — le jugement de la mesure `absorbable`,
  calculé qu'il y ait ou non une équipe sous condition
  (`P.absorptionDuReste(resultat, opts, service)`, une lecture du résultat :
  rien n'est rejoué, le résultat de la journée n'en porte rien).
- **Les réponses** : `lendemain` porte `absorbe`, `equipe` et `depassement`
  sur la ligne de la plonge ; le goulot ne le porte que s'il n'est pas
  absorbé ; `plonge.lendemain.absorbe`.
- **La Synthèse** : un reste absorbé s'affiche sur la ligne de la plonge,
  « reste à laver le lendemain : n vols (h de lavage) », sans couleur
  d'alerte, et « Où ça coince » ne la cite pas. Quand elle coince, la phrase
  dit pourquoi : « laisse n vols à laver le lendemain, plus que l'équipe du
  matin ne peut en laver pendant sa présence ».
- **Le planning des équipes** : une reprise se dessine comme un relais, avec
  son trou ; au survol, « Arrêté à hh:mm, repris par … à hh:mm » et, sur la
  part de l'équipe qui reprend, « Reprise : commencé par …, arrêté à hh:mm ».
- **Le « Bouchon »** et la tuile « Reste sale le soir » suivent ; le plan
  rejoué ne dit le reste que s'il fait coincer ; la feuille « Réponses »
  aussi : `Reste à laver le lendemain` sans seuil (« oui » s'il n'est pas
  absorbé, avec l'équipe qui juge et ce dont il déborde), le goulot avec sa
  raison, et une ligne `Lavage repris` par lavage arrêté puis repris.

Ce qui ne change pas : le résultat de la journée, les indicateurs, la
période, le reste lui-même (`saleFinal`, les vols et les minutes de la ligne,
les colonnes de la feuille « Charge »). Sans reste, aucun champ ni aucun mot
de plus. La version 2 n'est pas touchée.

Tests dont la valeur attendue change : l'unité fictive ne coince plus pour
son reste, que l'équipe du matin absorbe (`tests/reponses-classeur.test.cjs`,
`tests/synthese-vue.test.cjs`, `tests/synthese-questions-browser.cjs`,
`tests/details-browser.cjs`, `tests/captures-resultats-browser.cjs`,
`tests/captures-correction-18-browser.cjs`) ; les tests du relais jugent sur
un reste que le matin n'absorbe pas (`tests/plonge-relais-resultats.test.cjs`,
`tests/captures-evolution-18-browser.cjs`), et un reste absorbé n'y fait plus
coincer (`tests/plonge-relais-browser.cjs`).

Fichiers : `moteur/production.js`, `moteur/reponses.js`, `synthese-vue.js`,
`planning-vue.js`, `resultats-vue.js`, `sim.js`, `echanges-reponses.js`,
`tests/plonge-reste-lendemain.test.cjs` et
`tests/plonge-reprise-browser.cjs` (nouveaux), les tests cités,
`tests/plonge-reprise.test.cjs`, `docs/BANC_ESSAI.md`,
`docs/CAHIER_DES_CHARGES.md`, `docs/FORMATS_EXCEL.md`, `README.md`,
`CHANGELOG.md`, `index.html` (les empreintes).

---

## 2026-11-14 — Banc d'essai, correction 19 (a) : la reprise à l'arrivée, à la plonge par vol

Constat du banc : une équipe de nuit sous condition (`absorbable`) pouvait
venir sans rien laver. Le lavage arrêté au départ de l'après-midi la faisait
venir, mais elle ne le reprenait pas, parce qu'elle arrivait après ce
départ : le vol attendait le lendemain matin.

- **La reprise à l'arrivée** (`moteur/production.js`, la plonge par vol). Un
  lavage arrêté à une fin de présence est repris par la première équipe de
  la plonge qui arrive ensuite sur la même machine (un tunnel du même nom) :
  d'abord, avant tout autre vol, pour sa seule durée restante, à la vitesse
  de son tunnel. Tout ce que la machine lave ensuite — le sale de la veille
  qui attendrait encore, puis les vols à leur heure — vient après la
  reprise, dans l'ordre d'avant. À la même heure d'arrivée, l'équipe qui
  part le plus tard reprend ; une équipe en pause pendant toute sa présence
  ne reprend pas ; une équipe réglée sur J+1 reprend à son arrivée, le
  lendemain matin.
- **Le même lot**, une part de plus (`reprise: true`), avec son trou entre
  les deux parts (ni travail ni arrêt). La durée du lot reste la somme du
  travail de ses parts ; sa fin est la fin de la reprise : le matériel du
  vol est propre à cet instant, et le vol sort de `saleFinal`.
- **Sans aucune équipe pour le reprendre ce jour-là** (aucune ensuite, ou
  sans tunnel du même nom), le reste passe au lendemain, comme avant.
- **La nuit sous condition** se juge comme avant ; une nuit qui s'ouvre lave
  ce qui l'a fait venir. La journée jouée sans elle reprend aussi les
  lavages que d'autres équipes peuvent reprendre : le retard mesuré peut
  baisser.
- Le choix du tunnel ne change pas (là où le lavage finirait le plus tôt
  s'il allait à son terme sans s'arrêter). Dans la liste des lots d'une
  équipe, ses reprises viennent d'abord, dans l'ordre de leur arrêt.
- **Le planning des équipes** dit l'heure de la reprise : « repris par … à
  hh:mm » donne l'arrivée de l'équipe qui reprend, plus la fin de la part
  d'avant (`planning-vue.js` ; pour un relais, la même heure qu'avant). Le
  dessin et les mots de la reprise viennent en partie (b).

Une journée sans lavage arrêté, ou dont le lavage arrêté n'a aucune équipe
pour le reprendre, rend le résultat d'avant, champ par champ. Aucun réglage
nouveau. La plonge au débit, les autres équipes et la version 2 ne changent
pas.

Tests dont la valeur attendue change (l'unité fictive et une journée du
relais, où l'après-midi arrive après un trou) :
`tests/plonge-relais.test.cjs` (le vol arrêté à 12:00 est repris à 13:00 et
propre à 15:00 au lieu de passer au lendemain ; le vol suivant est lavé de
15:00 à 16:30 au lieu de 13:30 à 15:00), `tests/reponses-classeur.test.cjs`,
`tests/synthese-vue.test.cjs` et `tests/synthese-questions-browser.cjs` (le
reste du lendemain de l'unité fictive : 5 vols et 180 min au lieu de 6 vols
et 200 min).

Fichiers : `moteur/production.js`, `planning-vue.js`,
`tests/plonge-reprise.test.cjs` (nouveau), `tests/plonge-relais.test.cjs`,
`tests/reponses-classeur.test.cjs`, `tests/synthese-vue.test.cjs`,
`tests/synthese-questions-browser.cjs`, `docs/BANC_ESSAI.md`,
`docs/CAHIER_DES_CHARGES.md`, `docs/MODELE_ATELIERS.md`, `README.md`,
`CHANGELOG.md`, `index.html` (les empreintes).

---

## 2026-11-14 — Banc d'essai, évolution 18 (c) : contrôle et doc

- **Captures de contrôle**, sur une unité fictive
  (`tests/captures-evolution-18-browser.cjs`), en clair et en sombre, à
  1 366 × 768 et 1 920 × 1 080 : le planning des équipes avec un relais (le
  lot sur les deux lignes de la plonge, le repère à la jointure, la
  légende) ; la Synthèse avec un reste au lendemain (la ligne de la plonge,
  la carte « Où ça coince »). Douze captures, vérifiées une à une (leur
  taille, ce qu'elles montrent, le texte qui se lit en entier, la page qui
  tient sur la largeur), gardées hors du dépôt.
- **Doc** : `docs/CAHIER_DES_CHARGES.md` (M26, la règle du relais dans la
  plonge par vol ; au contrat des résultats, la troisième conséquence de
  « Où ça coince » et la fin d'une équipe de plonge),
  `docs/BANC_ESSAI.md` (§ 2 : ce que le relais change aux mesures passées
  de la plonge — heures sup, fin des équipes, condition de la nuit —, sa
  limite, le contrôle ; § 13 : les indicateurs), `docs/MODELE_ATELIERS.md`
  (la plonge par vol), `README.md`. Les colonnes et les lignes ajoutées aux
  feuilles « Charge » et « Réponses » sont dans `docs/FORMATS_EXCEL.md`
  depuis la partie (b).

Aucun code de la page ni du moteur ne change dans cette partie.

Fichiers : `tests/captures-evolution-18-browser.cjs` (nouveau),
`docs/CAHIER_DES_CHARGES.md`, `docs/BANC_ESSAI.md`,
`docs/MODELE_ATELIERS.md`, `README.md`, `CHANGELOG.md`.

---

## 2026-11-14 — Banc d'essai, évolution 18 (b) : le relais à la plonge, dans les résultats

- **Les réponses** (`moteur/reponses.js`) lisent les parts d'un lavage en
  relais : le premier lot d'une équipe et ses moments sans travail se comptent
  autour de sa part ; `fins.services[].relais` liste les lavages passés en
  relais ou arrêtés, avec leurs parts. Les indicateurs d'une équipe portent
  ses relais (`relais: { passes, repris, minutes }`), seulement si elle en a.
- **« Où ça coince » gagne une conséquence** : une plonge par vol qui laisse
  des vols à laver le lendemain coince (`lendemain: { vols, minutes }`),
  rangée après les services qui dépassent leur horaire ou font partir en
  retard ; sa cause : ses équipes partent à la fin de leur présence. Tout
  lavé dans les présences, la plonge n'est plus citée.
- **La Synthèse** : sur la ligne de la plonge, « reste à laver le lendemain :
  n vols (h de lavage) », et plus d'heures sup ; la phrase de tête et la
  carte disent « laisse n vols à laver le lendemain ». L'étiquette
  « Bouchon » de la plonge et la phrase du plan rejoué suivent.
- **Le planning des équipes** : un lot en relais se dessine sur les deux
  lignes, chacune pour sa part, avec un petit triangle à la jointure ; au
  survol, « repris par … à hh:mm » et « commencé par … ». Un lavage arrêté va
  jusqu'à la fin de la présence, avec un petit carré, et dit ce qu'il en
  reste. La légende nomme les deux signes.
- **Le plan rejoué** : un vol en relais reste dans son tunnel, sans coupure.
- **Le classeur de la journée** : la feuille « Réponses » (le goulot, `Reste
  à laver le lendemain`, `Lavage en relais`, `Lavage arrêté`) et la feuille
  « Charge » (cinq colonnes de plus, seulement s'il y a un relais ou un
  reste).

Ne changent pas : le résultat de la journée, les indicateurs et le JSON des
outils d'une journée sans relais ; le rang des autres goulots ; la version 2.

Tests dont la valeur attendue change, parce que la plonge de l'unité fictive
laisse des vols non lavés le soir : `tests/reponses-classeur.test.cjs`,
`tests/synthese-vue.test.cjs` et `tests/synthese-questions-browser.cjs` (sans
retard, la plonge seule coince : avant, rien ne coinçait ; avec des retards,
elle coince aussi, la dernière), `tests/charge-export.test.cjs` (la feuille
« Charge » gagne les cinq colonnes), `tests/details-browser.cjs` (le plan
rejoué dit le reste du lendemain). Les captures d'une Synthèse où « rien ne
coince » se font sans la plonge (`tests/captures-resultats-browser.cjs`,
`tests/captures-correction-18-browser.cjs`, par `sansPlonge` de
`tests/plan-rejoue-fictif.cjs`).

Fichiers : `moteur/reponses.js`, `moteur/indicateurs.js`, `synthese-vue.js`,
`synthese-vue.css`, `planning-vue.js`, `planning-vue.css`,
`planning-ensemble.js`, `resultats-vue.js`, `sim.js`, `echanges-reponses.js`,
`echanges-charge.js`, `index.html` (empreintes),
`tests/plonge-relais-resultats.test.cjs` et `tests/plonge-relais-browser.cjs`
(nouveaux), les tests ci-dessus, `docs/BANC_ESSAI.md` (§ 2),
`docs/FORMATS_EXCEL.md` (§ 6, § 8), `CHANGELOG.md`.

---

## 2026-11-14 — Banc d'essai, évolution 18 (a) : le relais à la plonge par vol, dans le moteur

Sur le terrain, deux équipes de plonge qui se suivent se passent le relais :
celle qui part laisse à celle qui est là le vol en cours dans son tunnel. Le
moteur le faisait finir en heures sup par l'équipe qui partait. Un seul calcul
change : la plonge par vol (`moteur/production.js`). Aucun réglage.

- **Une équipe prend un vol tant qu'elle est présente**, même si elle ne peut
  pas le finir. À la fin de sa présence, une autre équipe de la même plonge
  présente à cet instant sur la même machine (un tunnel du même nom) continue
  le lavage, sans interruption : **un seul lot, avec ses `parts`** (qui a lavé,
  de quand à quand, pour combien de travail). Chaque équipe est créditée de sa
  part et finit avec elle ; le matériel du vol est propre à la fin du lavage.
- **Sans équipe pour le reprendre**, le lavage s'arrête à la fin de la
  présence : le lot porte `fait` et `reste`, le vol reste sale et passe au
  lendemain dans `saleFinal` avec sa durée restante (`reste`, en minutes d'un
  tunnel normal). Le lendemain, il est lavé d'abord, pour cette seule durée.
  La sauvegarde (`ateliers.js`) et la période la gardent.
- **Une plonge par vol ne fait plus d'heures sup** : `heuresSup` et
  `heuresSupPersonnes` valent 0, le plafond ne joue plus pour elle.
- **La nuit « absorbable »** : par vol, le dépassement devient le lavage que
  le retard pousse au-delà de la présence de l'équipe du matin (ce qu'elle
  laverait après sa présence avec le retard, moins ce qu'elle y laverait sans
  lui). Un long vol passé en relais chaque jour ne joue plus contre elle. La
  mesure « sale » ne change pas (un vol entré dans un tunnel n'attend plus).
- **La période** (`moteur/periode.js`) : la charge d'une équipe compte le
  travail de ses parts ; un vol en relais compte pour l'équipe qui le finit ;
  un vol dont le lavage s'est arrêté n'est pas un vol lavé.
- **Les indicateurs de charge** (`moteur/indicateurs.js`) lisent les parts :
  une équipe est au travail pendant sa part, à son tunnel. Le lot en relais
  est dans la liste des lots des deux équipes : sans cela, il comptait deux
  fois (relevé à la relecture). La fiche d'une équipe de plonge compte un vol
  en relais pour l'équipe qui le finit.
- `P.partsDuLot(lot)` : les parts de tout lot ; `I.partDe(lot, equipe)` : la
  part d'une équipe.

Ne changent pas : l'ordre des retours, le choix du tunnel (celui où le lavage
finirait le plus tôt), les pauses, la vitesse d'un tunnel, le sale de la
veille lavé d'abord, la plonge au débit, les autres équipes. Une journée où
aucun lavage n'atteint une fin de présence, et une journée sans plonge par
vol, rendent le résultat d'avant, champ par champ (empreintes relevées avant
la modification). La version 2 n'est pas touchée.

Tests dont la valeur attendue change (l'ancienne valeur est dite dans chaque
test) : `tests/heures-sup-personnes.test.cjs`, `tests/heures-sup.test.cjs`,
`tests/indicateurs-definitions.test.cjs`, `tests/plonge-equipes.test.cjs`,
`tests/plonge-heures-sup.test.cjs`, `tests/plonge-absorbable-seule.test.cjs`,
`tests/heures-sup-personnes-browser.cjs`. Deux tests navigateur montraient un
service qui dépasse son horaire avec la plonge de l'unité fictive, qui
finissait un vol en heures sup : ils le montrent maintenant avec le montage
(`tests/synthese-largeur-browser.cjs`, `tests/captures-resultats-browser.cjs`,
par `faireDepasser` de `tests/plan-rejoue-fictif.cjs`).

Fichiers : `moteur/production.js`, `moteur/periode.js`,
`moteur/indicateurs.js`, `ateliers.js`, `index.html` (empreintes),
`tests/plonge-relais.test.cjs` (nouveau), les tests ci-dessus,
`docs/BANC_ESSAI.md` (§ 2, § 6), `CHANGELOG.md`.

---

## 2026-11-13 — Banc d'essai, évolution 17 (d) : contrôle et doc

- **Captures de contrôle**, sur des données fictives
  (`tests/captures-evolution-17-browser.cjs`, l'unité de
  `tests/calage-17-fictif.cjs`), en clair et en sombre, à 1 366 × 768 et
  1 920 × 1 080 : le rapport du calage avec une forme en puissance et une
  ligne en sur-effectif ; la Synthèse avec la politique. Seize captures,
  vérifiées une à une, gardées hors du dépôt.
- **Non-régression** (`tests/evolution-17-non-regression.test.cjs`) : une
  sauvegarde d'avant se relit champ par champ et donne le prévu d'avant ; le
  résultat d'une journée, ses indicateurs et le bilan d'une période ne
  dépendent pas de la politique gardée ; les feuilles existantes du classeur
  de la période sont celles d'avant.
- **Doc** : `docs/BANC_ESSAI.md` § 10 (le catalogue, les garde-fous ajoutés,
  le statut et la borne, leurs limites : une formule apprise sur trois mois
  ne vaut que pour des jours qui leur ressemblent ; le statut ne mesure pas
  l'occupation réelle, qui demande une observation sur place),
  `docs/CAHIER_DES_CHARGES.md` (M25), `README.md`. Les colonnes ajoutées aux
  classeurs sont dans `docs/FORMATS_EXCEL.md` depuis la partie (c).

Aucun code de la page ni du moteur ne change dans cette partie.

Fichiers : `tests/captures-evolution-17-browser.cjs` et
`tests/evolution-17-non-regression.test.cjs` (nouveaux), `docs/BANC_ESSAI.md`,
`docs/CAHIER_DES_CHARGES.md`, `README.md`.

---

## 2026-11-13 — Banc d'essai, évolution 17 (c) : une formule par service, dans les pages, les outils et les classeurs

- **La page du calage** : par ligne, la formule retenue en clair et son
  statut dans le titre ; dépliée, la raison du statut, la borne du besoin, le
  tableau des candidats (erreur par semaine et par mois, formule, paramètres,
  règles, pourquoi un candidat accepté n'est pas retenu) et **un nuage de
  points** — le travail au barème en abscisse, les heures réelles en
  ordonnée, la courbe retenue et celle de « × a », les jours laissés de côté
  marqués (la part se choisit ; les courbes sont alors apprises sans elle).
- **La page Période** : le prévu calé comme avant, avec les nouvelles
  formes ; la formule et le statut de chaque ligne ; une colonne « besoin au
  plus » pour une ligne qui a une borne, et pour l'unité.
- **La Synthèse d'une journée**, bloc « Politique d'effectif » : par ligne,
  les ETP au barème, le prévu et sa bande, le statut, le besoin « au plus
  n ». La phrase de tête gagne une phrase quand une politique est gardée :
  « D'après les heures réelles, l'unité mettrait n personnes (de p10 à
  p90). » Le tableau « Les services » ne change pas.
- **Les outils** : `caler-periode` rend les nouveaux champs et dit la
  formule, le statut et la borne de chaque ligne ; `simuler-periode` rend le
  statut et le besoin « au plus » dans le prévu.
- **Les classeurs** : feuille « Calage », neuf colonnes de plus à droite (`p`,
  `Formule`, `Choix`, `Statut`…) ; feuille « Période », « Statut » et « Besoin
  au plus (ETP) » — ajoutées par un module de la version 1, sans toucher à
  `echanges.js`, commun aux deux versions.

Ce qui ne change pas : le moteur, le résultat d'une journée et d'une période,
les indicateurs, la version 2. Sans politique, les pages et les classeurs
d'avant ; avec une politique gardée avant l'évolution, le prévu d'avant et
les colonnes d'avant.

Fichiers : `calage-nuage.js` (nouveau), `calage-vue.js`, `synthese-vue.js`,
`sim.js`, `periode.css`, `echanges-calage.js`, `moteur/calage-periode.js`,
`outils/caler-periode.cjs`, `outils/simuler-periode.cjs`, `index.html`,
`tests/calage-sorties.test.cjs`, `tests/calage-formes-browser.cjs` et
`tests/calage-17-fictif.cjs` (nouveaux), `tests/calage-browser.cjs`,
`tests/caler-periode.test.cjs`, `tests/calage-avant-17.cjs`,
`docs/BANC_ESSAI.md` (§ 10), `docs/FORMATS_EXCEL.md` (§ 4 et 5), `README.md`.

---

## 2026-11-13 — Banc d'essai, évolution 17 (b) : à la limite, ou en sur-effectif — le statut d'une ligne calée et la borne de son besoin

Une formule apprise sur les heures dit ce que l'unité met, pas toujours ce
qu'il faut : un service en sur-effectif ne montre pas son besoin dans ses
heures. Le rapport du calage le dit maintenant, ligne par ligne.

- **Un statut par ligne calée** (`moteur/calage-statut.js`) : « à la limite »
  quand les heures réelles suivent le travail au barème (corrélation de rang
  d'au moins 0,3) et que la part des heures supp est plus haute dans le tiers
  des jours les plus chargés que dans le tiers des moins chargés ; « en
  sur-effectif » quand ni l'un ni l'autre ; « indéterminé » entre les deux, et
  le rapport dit lequel des deux critères manque. Sans heures supp dans le
  fichier du réel, la corrélation seule décide, et le rapport le dit. Les deux
  seuils sont des constantes nommées.
- **À la limite**, la formule retenue est aussi le besoin. **En sur-effectif
  ou indéterminée**, elle s'appelle « effectif mis », et le besoin se borne :
  au plus le travail au barème du jour × le rythme des jours chargés (la
  médiane de heures réelles ÷ travail au barème sur le dixième des jours les
  plus chargés, cinq jours au moins ; sinon pas de borne), sans dépasser le
  prévu.
- **La politique d'effectif** garde le statut et le rythme des jours chargés,
  sans aucune heure réelle ; le prévu calé donne le statut de chaque ligne et
  son besoin « au plus ». Un « × a » appliqué au barème divise le rythme par
  a : la borne reste la même.
- La comparaison donne, avec la colonne des heures supp, les heures et les
  heures supp de chaque jour d'une ligne (elles ne vont ni dans la sauvegarde
  ni dans la politique).

Ce qui ne change pas : le moteur, le résultat d'une journée et d'une période,
les indicateurs, le prévu calé et sa bande, la version 2. Une politique
gardée avant n'a ni statut ni borne et donne le prévu d'avant.

Fichiers : `moteur/calage-statut.js` (nouveau), `moteur/calage-periode.js`,
`moteur/reel.js`, `calage-vue.js`, `index.html`,
`tests/calage-statut.test.cjs` (nouveau), `tests/calage-avant-17.cjs`,
`tests/calage-formes.test.cjs`, `tests/reel-absent.test.cjs`,
`tests/reel-vide.test.cjs`, `tests/sigma-unite.test.cjs`,
`docs/BANC_ESSAI.md` (§ 10), `README.md`.

---

## 2026-11-13 — Banc d'essai, évolution 17 (a) : un catalogue de formes pour le calage, le choix hors échantillon

Les temps par vol du barème ne changent pas : ils restent des entrées. Mais le
travail d'un service ne suit pas forcément le barème en ligne droite : pour
chaque ligne de la correspondance, le calage cherche la forme qui passe le
mieux du travail au barème aux heures réelles, parmi un catalogue, et la juge
sur des jours qu'elle n'a pas appris.

- **Quatre candidats de plus** (`moteur/calage-formes.js`), après « × a »,
  « b + a × » et « × a × jour » : « puissance » (a × x^p, p sur une grille de
  0,2 à 1), « logarithme » (b + a × ln(1 + x)), « plancher » (le plus grand de
  c et a × x), « plafond » (le plus petit de c et a × x). Moindres carrés,
  déterministes, une grille pour p et pour le seuil. Chaque forme a ses bornes,
  écrites ; un paramètre en butée écarte le candidat, et la règle dit pourquoi.
- **Les garde-fous de l'évolution 11 c valent pour toutes** (semaine et mois
  laissés de côté, stabilité, bornes, Wilcoxon, placebo), et **deux
  s'ajoutent** : le seuil du test se divise par le nombre de candidats essayés
  sur la ligne (sept : 0,0071) ; une forme plus riche n'est retenue que si
  elle bat le plus simple des candidats acceptés de plus de 0,1 ETP.
- **Le rapport d'une ligne** donne tous les candidats, leur erreur hors
  échantillon par semaine et par mois, leur formule, pourquoi un candidat
  accepté n'est pas retenu, et écrit la formule retenue en clair : « heures
  réelles ≈ 3,2 × (travail au barème) puissance 0,6 ».
- **La politique d'effectif** garde les nouvelles formes, relues dans leurs
  bornes ; une politique gardée avant se relit telle quelle et donne le même
  prévu.
- Le catalogue est fait de fiches : une seconde variable (le remplissage des
  vols, plus tard) s'y ajoutera par une fiche de plus.

Ce qui ne change pas : le moteur, le résultat d'une journée et d'une période,
les indicateurs, les valeurs du barème (« Appliquer au barème » reste réservé
à « × a »), la version 2. Un calage refait peut retenir une des nouvelles
formes, et refuser un candidat qui ne passait le test qu'entre 0,0071 et 0,05.

Fichiers : `moteur/calage-formes.js` (nouveau), `moteur/calage-periode.js`,
`index.html`, `tests/calage-formes.test.cjs` et `tests/calage-avant-17.cjs`
(nouveaux), `tests/calage-periode.test.cjs`, `tests/reel-absent.test.cjs`,
`tests/reel-vide.test.cjs`, `tests/sigma-unite.test.cjs`,
`docs/BANC_ESSAI.md` (§ 10), `README.md`.

---

## 2026-11-13 — Correction 18, retouches d'affichage : la fin d'un service, le tableau à 1 366 px

- **La fin d'un service se lit contre l'horaire de ses équipes du jour.** Un
  service à trois équipes dont celle de nuit ne travaillait pas ce jour-là
  affichait l'horaire de cette équipe (le lendemain matin) et « dépasse de … »
  pour une fin bien plus tôt. La fin d'horaire d'un service ne compte plus que
  les équipes qui travaillent ce jour-là (une équipe sans lot ne prête pas son
  horaire ; une équipe d'appui compte quand elle est là). Quand une équipe
  dépasse, la ligne de la Synthèse, la carte « Où ça coince » et la feuille
  « Réponses » la nomment, avec sa propre fin et son propre horaire
  (« l'équipe … finit à 21:30 pour 21:00 »).
- **Le tableau « Les services » tient à 1 366 px de large**, sans défilement
  horizontal : les heures sup se lisent sous la fin, dans la même colonne
  (« Fin et heures sup », onze colonnes) ; le tableau garde 100 px de marge au
  moins pour des textes plus longs (avant : 13 px sur l'unité fictive).
- Le moteur et les indicateurs ne changent pas ; les autres feuilles des
  classeurs non plus. La version 2 n'est pas touchée.
- Tests : `tests/reponses-fins.test.cjs` (trois équipes, une absente, une qui
  dépasse, calculées à la main), `tests/synthese-largeur-browser.cjs`
  (1 366 × 768) ; les tests des réponses et de la Synthèse adaptés.
- Doc : README (« Lire la Synthèse »), `docs/CAHIER_DES_CHARGES.md` (la fin
  d'horaire), `docs/FORMATS_EXCEL.md` (la feuille « Réponses »).

## 2026-11-13 — Correction 18 (c) : contrôle et doc

- **Page Période** : la phrase « Période simulée : n journées de vols ;
  n jours complets, n incomplets » s'affichait trois fois (la bande du haut,
  la carte, la notification). Sur la page Période, elle ne se lit plus qu'une
  fois, dans sa carte ; sur les autres pages, la bande du haut la garde, et
  l'avis de fin de calcul n'y passe que là.
- **Captures de contrôle** (`tests/captures-correction-18-browser.cjs`), sur
  des données fictives, en thème clair et sombre, à 1 366 × 768 et
  1 920 × 1 080 : la Synthèse avec « rien ne coince », avec un goulot dû à
  une mise à disposition fermée, et son tableau avec les deux nouvelles
  colonnes ; le planning replié, un service déplié, en plein écran. Chaque
  capture est vérifiée ; elles restent hors du dépôt (`$ORY_CAPTURES`).
- **Des tests indépendants de la vitesse de la machine** :
  `tests/robot-calcule-browser.cjs`, `tests/annexe-browser.cjs` et
  `tests/storage-browser.cjs` attendent l'effet de chaque étape (le bouton
  présent, la donnée enregistrée dans le navigateur, la page redémarrée, le
  service choisi) au lieu d'un délai ; `tests/nav.cjs` porte ces attentes
  (`pret`, `recharger`, `enregistre`).
- Doc : README (« Lire la Synthèse » : les personnes sans travail, l'attente
  d'un arrivage, où ça coince, l'occupation ; le planning des équipes),
  `docs/CAHIER_DES_CHARGES.md` (l'état de la correction 18),
  `docs/FORMATS_EXCEL.md` (la feuille « Réponses »).
- Aucun calcul ne change ; la version 2 n'est pas touchée.

## 2026-11-13 — Correction 18 (b) : le planning des équipes, d'abord toute l'unité sur un écran

- Constat, sur une unité d'une quinzaine de services et d'une cinquantaine
  d'équipes : à 1 366 × 768, le titre, l'introduction, la bande « Sur la
  journée », les boutons et la légende prenaient la moitié de la hauteur ; les
  premiers groupes étaient des services sans lot ; chaque groupe prenait deux
  lignes d'en-tête puis une ligne par équipe ; « Un jour » commençait à 00:00,
  plus de la moitié de la largeur était vide ; les résumés et les noms
  étaient coupés.
- **La vue d'ensemble d'abord** : à l'ouverture, tous les services sont
  repliés — une ligne de 32 px par service, dans l'ordre des chemins, avec
  son nom, le nombre de ses équipes, « pic au travail / présents », sa courbe
  de charge (celle de `charge-vue.js`, sans la file) et un trait fin par lot.
  Un clic sur un service le déplie (son résumé en entier, puis ses équipes) ;
  « Tout déplier », « Tout replier » ; le navigateur retient les services
  dépliés (une préférence d'affichage, `ory-ui-planning-deplies`). Une unité
  de 15 services tient sur un écran à 1 366 × 768, sans défilement vertical.
- **« Sans lot ce jour (n) »** : les services et les équipes sans lot le jour
  affiché (mises à disposition, équipes d'appui, équipes sans commande) se
  rangent en bas, sous une ligne repliée.
- **Un jour à la fois, par onglets** : un onglet par jour de travail qui a
  des lots, avec le nombre d'équipes qui y travaillent ; à l'ouverture, celui
  qui a le plus de lots. « Un jour » cadre du premier début de lot moins
  30 min à la dernière fin plus 30 min et remplit la largeur (une heure fait
  au moins 40 px) ; « Toute la chaîne » (tous les jours) et « 6 h » restent.
  Le trait vers la limite d'une commande ne dépasse pas la fenêtre : au-delà,
  une flèche au bord droit, avec la limite au survol.
- **Plus de place** : le texte d'introduction et la bande « Sur la journée »
  quittent cette page ; les boutons et la légende tiennent sur une ligne ; la
  légende ne montre que les signes présents à l'écran et se replie ; la
  période visible est dans le coin de l'axe. Le planning prend toute la
  hauteur qui reste, avec son propre défilement et son axe toujours visible.
  « Plein écran » recouvre le menu et l'en-tête ; Échap en sort.
- **Les noms entiers** : la colonne des noms s'élargit jusqu'à 260 px ; chaque
  équipe porte son nombre de personnes ; un texte coupé a son infobulle ; le
  résumé d'un service (pic, heure du pic, présents, occupation, heures sup)
  se lit au survol de son nom et, déplié, dans son panneau de détail.
- Une barre fait au moins 3 px de large. Le temps sans travail avant le
  premier lot d'une équipe se voit : une bande hachurée de son arrivée à son
  premier lot, avec au survol sa durée et ce qu'elle attendait (les réponses
  de la correction 18 a).
- Depuis la Synthèse, un clic sur un service l'ouvre ici, sur son jour de
  travail.
- `planning-ensemble.js` (nouveau, sans navigateur) décide ce que le planning
  montre ; `planning-vue.js` le dessine. Rien n'est calculé : le résultat du
  moteur, ses indicateurs et les réponses sont lus tels quels. Le moteur, les
  indicateurs, les classeurs et la version 2 ne changent pas.
- Tests : `tests/planning-ensemble.test.cjs` (journées fictives calculées à
  la main), `tests/planning-ensemble-browser.cjs` sur l'unité fictive de
  15 services et 50 équipes (`tests/unite-15-services.cjs`), à 1 366 × 768 et
  1 920 × 1 080 ; les tests du planning, de la charge, des graphiques, du
  menu, de la lisibilité et de l'ordre des services adaptés.
- Doc : README (« Lire le plan rejoué et le planning », les fichiers).

## 2026-11-13 — Correction 18 (a) : l'attente et « Où ça coince », ne signaler que ce qui gêne

- Constat : la Synthèse affichait « un lot y attend jusqu'à 6 h » pour un
  service où personne n'attend — ses lots du jour lui sont livrés ensemble, il
  les fait l'un après l'autre, le dernier « attendait » toute la journée ; ce
  service était retenu comme goulot pour quelques minutes de dépassement ; une
  équipe arrivée avant l'ouverture d'une mise à disposition l'attendait sans
  que rien ne le nomme ; une équipe au besoin non mesuré gonflait « Il faut ».
- **L'arrivage** (`moteur/reponses.js`, sans toucher au moteur ni aux
  indicateurs) : les lots d'une équipe qui deviennent prêts au même instant
  (ceux prêts avant son arrivée forment celui de son arrivée ; à une plonge
  par vol, chaque vol revenu). Son attente va de son instant au début de son
  premier lot ; les lots suivants sont « à faire », dans l'ordre de travail.
  La file, l'attente la plus longue et le cumul se comptent en arrivages. Le
  seuil d'attente garde sa clé (`attenteLot`) et son défaut ; il s'applique à
  l'attente d'un arrivage, et se nomme « Attente d'un arrivage ».
- **Les personnes sans travail**, par service et jour de travail : les heures
  (personnes × heures) et leur part de la présence, lues dans les créneaux
  « sans travail » des indicateurs ; en trois moments (avant le premier lot,
  entre deux lots, après le dernier), dont la somme est le total des
  indicateurs. Avant son premier lot, la ligne nomme ce que l'équipe attendait :
  l'ouverture d'une mise à disposition, avec son heure, ou son amont.
- **« Où ça coince » se juge sur les conséquences**, sans seuil réglable : un
  service coince s'il finit après son horaire d'au moins un quart d'heure (une
  règle fixe, `DEPASSEMENT_MIN`), ou si un de ses lots fait partir une commande
  ou un vol en retard. Rangés par heures sup (un dépassement sous le quart
  d'heure n'y compte pas), puis par cumul d'attente ; à égalité, le service
  dont un lot finit lui-même après la limite d'abord. La carte en montre trois
  au plus, chacun avec son jour, son dépassement et sa cause : « attend
  l'ouverture de … » ou « attend … » quand ce temps perdu explique le
  dépassement ou le retard, le matériel, « la charge du jour ne tient pas dans
  l'horaire », « finit dans son horaire, mais après la limite d'une commande
  ou d'un vol », ou — pour un service dont les lots finissent à temps, sur le
  chemin d'une commande en retard — « la commande ou le vol prend son retard
  en aval ». La phrase de tête suit.
- **Le besoin non mesuré** : une équipe d'un service mesuré dont le besoin ne
  se mesure pas ne compte plus dans le besoin ; « non mesuré » dans la colonne
  Besoin, sans écart ; « dont n en postes fixes ou non mesurés ».
- La Synthèse : « File la plus longue » laisse la place à « Personnes sans
  travail » (heures, part, barre neutre ; au survol, les trois moments et ce
  que l'équipe attendait) et « Attente d'un arrivage » (le nombre d'arrivages,
  l'attente la plus longue et son heure, la couleur au-delà du seuil) ; la fin
  ne se colore qu'à partir du quart d'heure ; une ligne explique l'occupation ;
  sur la courbe, « lots à faire » (prêts, pas commencés). Le « Bouchon » de la
  plonge, la phrase du plan rejoué, « Comparer deux essais » et la feuille
  « Réponses » suivent ces définitions.
- Aucun réglage nouveau : cinq seuils, les mêmes clés, les mêmes défauts.
- Tests : `tests/reponses-arrivages.test.cjs`, sur des journées fictives
  calculées à la main (des lots livrés ensemble, à l'ouverture ou une heure
  après : aucune attente ; trois arrivages dont le deuxième attend 3 h ; une
  plonge par vol ; les trois moments et leur somme ; une mise à disposition
  qui ouvre une heure après l'arrivée de l'équipe ; un dépassement de 10 min
  et un de 40 min ; deux services rangés par heures sup ; un vol en retard
  sans dépassement ; le rang à égalité ; une cause qui ne nomme une attente
  que si elle explique ; la cause « matériel » ; une équipe sans lot, une
  équipe de la veille, un lot jamais fini ; un besoin non mesuré ; les seuils
  inchangés ; la non-régression) ; les tests des réponses, de la Synthèse, de la feuille, des
  seuils et des captures adaptés.
- Aucun calcul du moteur ne change : le résultat d'une journée et d'une
  période, les indicateurs de charge et les autres feuilles des classeurs sont
  identiques (seule la feuille « Réponses » change). La version 2 n'est pas
  touchée.

## 2026-11-13 — Correction 17 (d) : la page Période, et la doc

- **La colonne « Unité »** est la première colonne de chiffres, juste après
  le jour, sur chaque ligne (jours, totaux, moyennes) ; un trait la sépare des
  services. Elle se voit sans faire défiler, même quand le tableau déborde
  (`periode-vue.js`, `periode.css`). Les chiffres ne changent pas.
- **Les heures d'un ETP** de la correspondance (« 7,5 h titulaire », « 7 h
  intérim ») montrent leur valeur entière : un champ de texte, écrit à la
  française, assez large pour « 23,75 » (le champ de nombre et ses flèches
  coupaient « 7,5 »). La virgule et le point sont acceptés ; une valeur hors
  de 0 à 24 h est refusée, en la nommant, comme avant (`calage-vue.js`).
- **Les jours incomplets** ne s'expliquent qu'une fois, en une phrase, sous
  la ligne d'état, et seulement s'il y en a ; la ligne d'état et le bandeau
  les comptent sans les expliquer. Le détail — comment les jours sont
  comptés, ce qui passe d'un jour au suivant — se déplie (« Comment les jours
  sont comptés ») et reste déplié d'un rendu à l'autre.
- Les captures de contrôle (`tests/captures-resultats-browser.cjs`) suivent :
  la Synthèse dans ses quatre cas, selon la règle du goulot de la partie (c),
  et la Période avec « Unité » juste après le jour.
- Doc : README (« Lire la Synthèse » : les postes fixes, les chauffeurs,
  l'écart, le goulot, les seuils par défaut), `docs/CAHIER_DES_CHARGES.md`
  (pourquoi ces seuils par défaut ; l'état de la correction 17).
- Tests : `tests/periode-lisible-browser.cjs` (à 1 280 px : « Unité » visible
  sans défilement ; le champ affiche « 7,5 » en entier ; l'explication une
  seule fois, le détail dépliable) ; les tests de la Période adaptés à
  l'ordre des colonnes.
- Aucun calcul ne change ; les classeurs exportés gardent leurs colonnes. La
  version 2 n'est pas touchée.

## 2026-11-13 — Correction 17 (c) : des lignes qui disent vrai

- **Les postes fixes.** Un service permanent (une mise à disposition), d'appui
  (une équipe d'appui saisie) ou un handling n'a pas de besoin calculé depuis
  une charge : son besoin recopiait ses présents. Sa ligne affiche « fixe »
  dans la colonne Besoin, n'a pas d'écart, et ne compte pas dans « Il faut
  n personnes » ; la phrase de tête dit « dont n en postes fixes ». Une
  équipe d'un service mesuré, sans travail ce jour-là, garde son besoin égal à
  ses présents, comme avant (`moteur/reponses.js` : `fixe`, `fixes` par
  ligne ; `total.fixes` ; l'écart de l'unité compare les présents hors postes
  fixes au besoin).
- **Un handling à chauffeurs** compte les mêmes personnes dans Présents, Matin
  et Après-midi : ses chauffeurs (leurs minutes de vacation ÷ la présence
  générale). Les personnes saisies à l'équipe ne sont plus comptées à leur
  place ; une note sous le tableau le dit (`chauffeurs`, `horsCompte`). Les
  indicateurs de charge (K8) ne changent pas.
- **L'écart** ne prend la couleur de statut que s'il **manque** des personnes
  (présents sous le besoin, d'au moins le seuil). Un surplus s'affiche sans
  couleur d'alerte, avec sa barre.
- **Les seuils par défaut**, seulement quand rien n'est réglé : l'attente d'un
  lot passe de 1 h à **6 h** (dans une production par lots, un lot attend
  normalement son tour plusieurs heures : à 1 h, la plupart des services
  étaient signalés) ; l'écart de personnes, de 1 à **3**. Un réglage enregistré
  (`ory-seuils-v1`) ne change pas. Ce que le seuil d'attente déclenche
  ailleurs suit le nouveau défaut : la couleur d'une attente dans le tableau,
  l'étiquette « Bouchon » de la plonge, la phrase « qui attend le plus » du
  plan rejoué.
- **« Où ça coince »** ne retient comme goulot qu'un service qui dépasse le
  seuil d'attente **et** qui finit après son horaire ou fait partir une
  commande ou un vol en retard (une commande prête après sa limite ou pas
  finie que portent ses lots ; au handling, un vol chargé après sa limite ou
  pas chargé). La carte dit pourquoi. Sinon : « Rien ne coince », et les
  attentes restent lisibles dans le tableau (`coince` : `enRetard` par ligne ;
  le goulot porte `depasse` et `enRetard`).
- « Comparer deux essais » et la feuille « Réponses » suivent : un poste fixe
  s'y lit « fixe » (pas « absent ») ; la feuille dit les postes fixes de
  l'unité et la raison du goulot. Le réglage des seuils dit ce que chaque seuil
  déclenche désormais (`seuils-vue.js`).
- Tests : `tests/reponses-vrai.test.cjs` (un service permanent et un d'appui,
  un handling à chauffeurs, un surplus sans couleur d'alerte et un manque
  avec, une ligne mixte, les nouveaux défauts et un réglage existant inchangé, des lots qui
  attendent 2 h dans l'horaire — « rien ne coince » —, un service qui dépasse
  le seuil et son horaire — le goulot —, deux essais) ; les tests des réponses,
  de la Synthèse, de la feuille, des seuils, des détails, du temps entre les
  ateliers (le « Bouchon ») et des captures de contrôle adaptés aux nouveaux
  défauts.
- Aucun calcul du moteur ne change : le résultat d'une journée et d'une
  période, les indicateurs et les autres feuilles des classeurs sont
  identiques (seule la feuille « Réponses » change). La version 2 n'est pas
  touchée.

## 2026-11-13 — Correction 17 (b) : l'ordre des services

- Constat : le tableau annonce « de l'amont vers l'aval », mais un service
  amont (une cuisine) pouvait s'afficher après ses services aval (un montage,
  un handling) : l'ordre venait des étapes des commandes de la journée, pas des
  liens des chemins.
- `moteur/ordre-services.js` (nouveau, sans navigateur) : un ordre tiré de
  **tous les chemins à la fois**. Un service vient après tous ceux qui
  l'alimentent, dans n'importe quel chemin ; à égalité, l'ordre du premier
  chemin où il apparaît (un amont venu d'un autre chemin se place juste avant
  lui) ; les services hors chemin (permanents, appui) à la fin, dans l'ordre
  des équipes ; une boucle ne bloque pas : ses services forment un bloc,
  rangés entre eux dans l'ordre du premier chemin, et ce qui l'alimente reste
  avant elle. Les chemins se lisent comme le moteur les lit (l'ancienne
  écriture en branches comprise).
- Le même ordre sert au tableau de la Synthèse, aux groupes du planning des
  équipes (`planning-vue.js`, `ordreDesServices(r, parcours)`) et aux colonnes
  de la page Période (`periode-vue.js`, `servicesOrdonnes`), qui étaient
  rangées par nom. Une unité sans chemin garde l'ordre d'avant.
- Tests : `tests/ordre-services.test.cjs` (trois chemins fictifs qui se
  croisent, l'égalité, un service hors chemin en fin de liste, une case sans
  équipe, les boucles, le même ordre pour les trois vues),
  `tests/ordre-services-browser.cjs` (les trois pages affichent l'ordre du
  module) ; `planning-vue-browser`, `periode-browser`, `charge-browser` et
  `calage-browser` lisent les colonnes et les groupes dans cet ordre. Aucun
  calcul ne change.

## 2026-11-13 — Correction 17 (a) : le jour de travail va jusqu'au bout de la ligne

- Constat : « Les services » a une ligne par service et par jour de travail,
  mais la fin, les heures sup, la file et l'attente venaient du service
  entier ; un service qui travaille la veille et le jour des vols affichait
  sur sa ligne de la veille la fin et les heures sup du lendemain, et ses
  deux lignes portaient le même nom.
- `moteur/reponses.js` : la file, l'attente la plus longue, le cumul et la
  cause (réponse 2), la fin, la fin d'horaire, le dépassement et les heures
  sup (réponse 3) se rendent **par service et par jour de travail**, comme les
  personnes — les mêmes lignes, dans le même ordre, dans les trois réponses.
  Le goulot dit son jour (`jour`) ; la comparaison de deux essais suit les
  mêmes lignes.
- La Synthèse : chaque ligne a sa file, sa fin et ses heures sup (plus de
  case partagée entre deux jours) et dit son jour — « J−2 », « veille »,
  « J+1 », et « jour des vols » quand le service a plusieurs lignes. La
  phrase de tête et la carte « Où ça coince » disent le jour du goulot, comme
  sa ligne (« Cuisine (veille) coince de … à … ») ; un service qui ne
  travaille que le jour des vols garde sa phrase d'avant.
- La file et les fins suivent maintenant l'ordre des lignes des personnes
  (celui des indicateurs), et non plus leur propre tri : l'ordre des lignes de
  la feuille « Réponses » peut changer pour des identifiants de service en
  majuscules ou accentués.
- « Comparer deux essais » et la feuille « Réponses » (sa colonne `Jour de
  travail`, pour les questions 1 à 3 et le goulot) portent le jour de chaque
  ligne.
- Tests : `tests/reponses-jours.test.cjs` (nouveau), une journée fictive
  calculée à la main — une équipe la veille, une le jour des vols : deux
  lignes, chacune avec sa fin et ses heures sup ; leur somme fait le service ;
  chaque ligne porte son jour. `reponses.test`, `synthese-vue.test`,
  `synthese-questions-browser` suivent. Aucun calcul du moteur ne change : le
  résultat d'une journée et d'une période, les indicateurs et les feuilles
  existantes des classeurs sont identiques (`tests/non-regression-15.test.cjs`).

## 2026-11-12 — Évolution 15 (e) : contrôle et doc

- Le classeur de la journée gagne une feuille **« Réponses »**, à la fin :
  les cinq réponses du module, dans l'ordre du contrat, une ligne par mesure
  (la question, le sujet, la mesure, la valeur et son unité, le seuil, s'il
  est dépassé, le détail) ; de vraies heures Excel ; « Aucune exception »
  quand rien ne part en retard ; ce que change le scénario quand deux essais
  sont retenus. La page (« Exporter la charge (Excel) ») et l'outil
  (`simuler-journee --xlsx`, aux seuils de la sauvegarde) écrivent la même
  feuille (`echanges-reponses.js`, nouveau) ; les autres feuilles ne changent
  pas, et `tableur.js`, `echanges.js` non plus.
- Des captures de contrôle (`tests/captures-resultats-browser.cjs`) : la
  Synthèse avec et sans goulot, avec et sans retard ; « Détails » (Commandes,
  Vols) ; la Période ; en thème clair et sombre, à 1 280 et 1 920 px, sur des
  données fictives, chacune vérifiée et gardée hors du dépôt.
- La non-régression (`tests/non-regression-15.test.cjs`,
  `tests/empreintes-resultats.cjs`) : le JSON de `simuler-journee` et de
  `simuler-periode`, et chaque feuille de leurs classeurs, ont les empreintes
  calculées sur le commit d'avant l'évolution 15 ; le classeur de la journée
  ne gagne que la feuille « Réponses ».
- La doc : `docs/CAHIER_DES_CHARGES.md` (le contrat : la feuille, la
  présentation commune ; R1–R5 et V4 faits), le README (« Lire la
  Synthèse »), `docs/FORMATS_EXCEL.md` (§ 8, la feuille « Réponses »).
- Tests : `tests/reponses-classeur.test.cjs` (nouveau) ; `charge-browser` lit
  la feuille du classeur de la page, celle du module ; `charge-export.test`,
  la quatrième feuille du classeur de l'outil. Aucun calcul ne change ; la v2
  n'est pas touchée.

## 2026-11-12 — Évolution 15 (d) : la page Période

- Une colonne « Unité » : le total des services, chaque jour ; pour le pic au
  travail et l'occupation, tous les services réunis (`moteur/periode.js`,
  `chargeDeLUnite` : les créneaux des services additionnés à la même heure,
  l'occupation de toutes les équipes pondérée par leurs personnes ; lu dans le
  bilan, sans rien y ajouter).
- Une courbe au-dessus du tableau (`periode-courbe.js`, nouveau) : la colonne
  Unité jour par jour, un rond plein par jour complet, un rond creux par jour
  incomplet ; le réel de « Réel et calage » s'il est importé, pour une mesure
  qui se compare à des ETP par jour (personnes, besoin, charge, personnes du
  service ; pas un surplus d'arrondi ni un pic de 15 min), en tirets d'une
  encre neutre ; la bulle suit la souris et les flèches.
- La première colonne reste quand le tableau défile sur le côté ; le
  défilement se voit (une ombre au bord de la colonne des jours, un fondu du
  côté où il continue, une phrase), au-delà de quelques pixels.
- La ligne de total n'additionne plus des personnes de jours différents :
  pour une mesure en personnes, seule la moyenne par jour s'affiche, avec son
  nombre de jours complets ; le total reste pour les heures. Un seul bloc de
  totaux quand les jours complets tiennent dans un mois.
- « Jours de travail incomplets » s'explique en une phrase à côté du mot, et
  les jours complets se comptent d'abord (« 14 jours complets, 6
  incomplets »), dans la page et dans l'avis de fin de calcul ; le bandeau
  d'en-tête donne les comptes, la page Période la phrase.
- Une seule écriture du temps dans la page : une durée « 45 min » ou
  « 2 h 05 » (heures sup, retard max), des homme-heures en heures entières
  (« < 1 h » sous la demi-heure, jamais « 0 h » pour un travail fait) ; le
  détail d'un jour aussi.
- La correspondance propose 7,5 h par ETP titulaire et 7 h par ETP
  intérimaire, seulement quand rien n'est encore réglé, sans l'enregistrer ;
  un réglage enregistré garde ses bases, et le moteur ses défauts de 7 h
  (`calage-vue.js`).
- Tests : `tests/periode-unite.test.cjs`, `tests/calage-bases.test.cjs`,
  `tests/periode-page-browser.cjs` (nouveaux) ; `periode-browser`,
  `charge-browser` et `calage-browser` lisent les moyennes, la colonne Unité
  et l'écriture du temps. Le résultat d'une période, ses indicateurs et son
  classeur ne changent pas ; la v2 n'est pas touchée.

## 2026-11-11 — Évolution 15 (c) : moins de pages, et des chiffres qui ne se contredisent plus

- Le menu des Résultats : Synthèse ; Période (avec un programme daté) ; Le plan
  rejoué ; Planning des équipes ; Détails ; Comparer deux essais. « Détails »
  réunit en onglets internes Commandes, Vols, Stocks et retours, Heures sup et
  renforts (`onglets.js`, les groupes de pages ; une seule entrée au menu, qui
  rouvre le dernier onglet ; au clavier, les flèches passent d'un onglet à
  l'autre et le focus y reste). « Étapes de chaque commande », un réglage, passe dans
  Chemins. Les anciens identifiants de page mènent toujours à leur page ; « Aller
  à… » trouve aussi les anciens noms (« Heure de chaque commande », « Vols prêts
  au départ »).
- Commandes et Vols montrent d'abord les exceptions ; celles et ceux qui sont à
  l'heure se résument en une ligne qui se déplie (« 12 commandes à l'heure »).
- Les comptes disent leur périmètre (`moteur/reponses.js`, `comptes` ;
  `synthese-vue.js`, `motsDesComptes`) : les vols que le handling charge et, à
  part, les commandes sans avion ; les commandes de repas et, à part, celles
  d'équipement (armement, dotation, roulés couverts). La Synthèse, Commandes et
  Vols donnent les mêmes nombres, avec les mêmes mots ; un compte nul ne se dit
  pas.
- Une seule écriture du temps dans les résultats : « 45 min » sous une heure,
  « 2 h 05 » au-delà (la marge et le retard d'une commande, le retard d'un vol,
  l'infobulle du planning, « À regarder » du plan rejoué, « Comparer deux
  essais ») ; un total d'heures de travail en heures entières.
- Une quantité porte son unité : un lien qui ne porte que de l'équipement se
  compte en commandes d'équipement, plus « 0 repas ».
- Une alerte ne s'affiche que si un seuil est dépassé : « plus de 24 h » devient
  « plus de » la durée maximale d'un stock, et seulement quand elle est réglée ;
  « Bouchon » à la plonge, seulement s'il reste du sale le soir ou si l'attente
  passe le seuil (retiré ou ajouté après `temps.js`, commun, non modifié) ; « À regarder » du plan rejoué se tait quand il n'a rien à
  dire ; le bandeau d'organisation (« Points à regarder ici ») ne paraît plus
  dans les résultats.
- « Comparer deux essais » se range selon les cinq questions (`comparer-vue.js`,
  nouveau) : le scénario d'abord, puis personnes, goulot, fins et heures sup,
  retards ; les lignes de `comparaison.js` (commun aux deux versions, non
  modifié) et les différences des réponses. Les heures de travail en heures
  entières : l'écart et le verdict se lisent sur les nombres affichés ; seules
  les durées se réécrivent (un nom de fichier reste tel quel).
- Tests : `tests/details-browser.cjs`, `tests/comparer-vue.test.cjs` (nouveaux) ;
  `reponses.test` (les comptes), `synthese-vue.test`, `onglets.test`,
  `resultats-vue.test`, `planning-vue.test` ; les tests navigateur qui lisaient
  les anciennes pages ou l'ancienne écriture du temps (`menu`, `coquille`,
  `resultats`, `synthese`, `handling`, `handling-24h`, `lisibilite`,
  `ateliers`, `graphiques`, `import`, `periode`, `browser-smoke`,
  `planning-vue`) ; `tests/nav.cjs` va à une page de « Détails »
  par son entrée puis son onglet. Aucun calcul ne change ; la v2 n'est pas
  touchée.

## 2026-11-11 — Évolution 15 (b) : la Synthèse

- `synthese-vue.js` et `synthese-vue.css` (nouveaux, v1) : la Synthèse répond aux
  cinq questions, d'après les réponses de la journée (`moteur/reponses.js`).
  - En tête, deux phrases (« Il faut 26 personnes, 35,3 sont présentes. Cuisine
    froide coince de J-1 20:00 à 01:14 ; 15 vols et 14 commandes partent en
    retard. » sur l'unité fictive).
  - Trois cartes : « Où ça coince » (le goulot, son moment, sa cause, les
    autres services où un lot attend trop), « Ce qui part en retard » (les
    exceptions et leur cause, puis les comptes de la journée avec leurs mots
    d'avant), « Ce que change l'essai » (seulement avec deux essais retenus).
  - « Les services », dans l'ordre du chemin : besoin, présents, écart et sa
    barre centrée sur zéro, matin et après-midi, pic au travail, occupation et
    sa barre, file la plus longue, fin et fin d'horaire, heures sup. Seule une
    valeur au-delà de son seuil prend la couleur de l'attente, avec une icône ;
    le rouge reste aux retards. Un clic sur une ligne ouvre ce service dans
    « Planning des équipes », déplié, marqué, à la vue (`planning-vue.js`,
    `viser`).
  - La courbe de la journée : présents et au travail, lots en file, départs des
    vols, par créneau de 15 min, sur tous les jours de travail ; une bulle qui
    suit la souris et les flèches.
  - La page tient sur la largeur à 1 280 et 1 920 px ; le problème des commandes
    que personne ne prépare reste, avec son lien.
- Une page « Détails » (Résultats) reçoit les tableaux des heures sup et des
  renforts, qui quittent la Synthèse ; elle ne paraît que s'ils sont permis
  (huit pages au plus par partie du menu).
- `sim.js` : la journée lue une fois (indicateurs et réponses) ; les essais
  retenus gardent leurs réponses.
- Tests : `tests/synthese-vue.test.cjs`, `tests/synthese-questions-browser.cjs`
  (nouveaux) ; `tests/plan-rejoue-fictif.cjs` gagne une journée sans retard ;
  les tests qui lisaient l'ancienne Synthèse lisent la nouvelle
  (`synthese-browser`, sa partie v1 ; `browser-smoke`, `menu-browser`) ou
  « Détails » (`heures-sup-browser`, `heures-sup-personnes-browser`,
  `renforts-browser`) ; `resultats-browser` vérifie le dessin de l'évolution
  14 (d), resté en repli, dans une boîte à part ; `onglets.test` dit quand
  « Détails » paraît. La v2 garde sa Synthèse ; aucun calcul ne change.

## 2026-11-11 — Évolution 15 (a) : le contrat des résultats et le module des réponses

- `docs/CAHIER_DES_CHARGES.md` : un § 6 bis « Contrat des résultats », avant le
  § 7. Les résultats répondent à cinq questions, dans cet ordre — combien de
  personnes il faut par service, où et quand ça coince, à quelle heure chaque
  service finit et avec combien d'heures sup, ce qui part en retard, ce que
  change un essai ; tout le reste est du détail. Pour chacune : l'indicateur, son
  unité, ce à quoi il se compare, son seuil d'alerte ; les règles de calcul.
- `moteur/reponses.js` (nouveau, sans navigateur) : il lit le résultat de la
  journée et les indicateurs de charge, ne recalcule rien et ne change rien.
  Par service et jour de travail, le besoin (homme-minutes ÷ minutes utiles d'un
  poste, arrondi au service), les présents (K8), l'écart, le matin et
  l'après-midi, le pic, l'occupation ; par service, la file la plus longue,
  l'attente la plus longue d'un lot, le cumul, la cause (personnel, amont,
  matériel) et le goulot du jour ; la fin, la fin d'horaire, les heures sup ;
  les seules exceptions (vols en retard, pas chargés, pas prêts ou sans équipe,
  commandes en retard), chacune avec son retard et sa cause ; la différence
  entre deux essais.
- Les seuils d'alerte (écart de personnes 1, attente d'un lot 60 min,
  occupation 95 %, durée maximale d'un stock vide, retard 1 min) : réglables
  dans « Réglages de la simulation » (`seuils-vue.js`, nouveau), gardés dans
  `ory-seuils-v1`, compris dans « Tout sauvegarder » et « Restaurer » ; sans
  eux, les défauts. Une valeur invalide est refusée, en la nommant.
- `moteur/indicateurs.js` expose `etpDe`, `fileDe` (chaque lot en file porte son
  lot), `fileMax` et `chauffeursDe`, pour un seul chemin ; aucun calcul ne change.
- `outils/simuler-journee.cjs --reponses` ajoute les réponses à la sortie, aux
  seuils de la sauvegarde ; sans l'option, la sortie est celle d'avant.
- Tests : `tests/reponses.test.cjs`, `tests/seuils-alerte-browser.cjs` (nouveaux),
  `tests/plusieurs-onglets.test.cjs` (la clé des seuils est une donnée). Aucun
  résultat d'une journée ou d'une période, aucun indicateur ni aucun export ne
  change.

## 2026-11-10 — Évolution 14 (e) : contrôle et doc

- `tests/captures-browser.cjs` (nouveau) : les captures de contrôle, sur l'unité et
  les vols fictifs, en thème clair et sombre, à 1 280 et 1 920 px — le plan rejoué
  à l'ouverture, au pic sur le service le plus chargé et en lecture, le planning
  dans ses trois zooms ; chacune vérifiée (sa taille, ce qu'elle montre), gardée
  hors du dépôt (`ORY_CAPTURES`, sinon un dossier temporaire).
- Ce que les captures ont montré, corrigé : deux étiquettes de « Ce qui circule »
  qui se chevauchaient au sommet de deux courbes voisines ; une étiquette glisse
  désormais le long de sa courbe jusqu'à une place libre (`plan-flux.js`).
- Non-régression : `moteur/`, `tableur.js`, `echanges*.js` ne changent pas depuis
  l'évolution 13 ; sur l'unité et les vols fictifs, les résultats d'une journée et
  d'une période, les indicateurs et les classeurs (charge de la journée, période)
  sont identiques, champ par champ, avant et après l'évolution 14 ;
  `tests/non-regression.test.cjs` passe sans changer sa référence.
- Doc : README, « Lire le plan rejoué et le planning » (ce qu'ils montrent, comment
  les lire) ; `docs/DESIGN_SYSTEM.md` (le planning et le plan rejoué de la v1, la
  carte indicateur dont le ton suit l'état).

## 2026-11-10 — Évolution 14 (d) : les autres pages des résultats

- `resultats-vue.js` et `resultats-vue.css` (nouveaux, v1).
- Synthèse : la couleur suit l'état, pas la case — un retard nul ne s'écrit jamais
  en rouge, une attente nulle n'a pas la couleur de l'attente, une carte « à
  l'heure » dit par son liseré si tout l'est. Les libellés disent de quoi il
  s'agit : « Commande la plus en retard », « Vol le plus en retard ». Une phrase de
  résumé en tête (« 30 commandes à l'heure sur 32 ; 1 vol chargé en retard, de
  8 min. »). La page vient de simulation.js, commun aux deux versions : la version
  1 lui donne son propre dessin, la version 2 garde le sien.
- Heure de chaque commande : une colonne « Marge » (prête avant − prête à) avec sa
  barre (accent si positive, critique si négative), le tri par défaut de la plus
  petite à la plus grande, des en-têtes qui trient ; « Retirer », un réglage,
  passe dans un menu « … » sur la ligne.
- Étapes de chaque commande : le tableau tient dans la page, la première colonne
  et les en-têtes restent à la vue pendant le défilement ; « sert tout le monde »
  et « pas par là » en texte gris court, sans italique ni hachures (par une feuille
  de style de la version 1 : parcours.js, commun, n'est pas touché).
- Vols prêts au départ : les avions empilés deviennent des points de 10 px de la
  couleur de leur état, en couloirs ; le numéro s'affiche au survol, et toujours
  pour un vol en retard.
- Stocks et retours : tri par défaut sur « le plus en stock » (ou « le plus
  long »), l'échelle des petites courbes dite une fois, une attente de plus de
  24 h signalée (temps.js, commun, n'est pas touché : la version 1 complète sa
  page).
- Aucun calcul ne change. La version 2 n'est pas touchée.
- Fichiers : `resultats-vue.js`, `resultats-vue.css`, `tests/resultats-vue.test.cjs`,
  `tests/resultats-browser.cjs` (nouveaux), `ateliers.js`, `sim.js`, `index.html`,
  `tests/ateliers-browser.cjs`, `tests/synthese-browser.cjs` (sa partie v1),
  `tests/browser-smoke.cjs`, `tests/graphiques-browser.cjs`, `README.md`.

## 2026-11-10 — Évolution 14 (c) : le planning des équipes

- `planning-vue.js` et `planning-vue.css` (nouveaux, v1) : le planning des équipes.
- Une échelle fixe en pixels : le planning ne s'étire plus avec la fenêtre ;
  lignes de 28 px, textes de 12 à 13 px, à toutes les largeurs.
- Trois zooms, par boutons et par Ctrl + molette : « Toute la chaîne » (de la
  première à la dernière minute, dans la largeur visible), « Un jour » (40 px par
  heure, le défaut, placé sur le jour où le plus de lots tournent) et « 6 h »
  (160 px par heure). On se déplace en glissant ou par la barre de défilement ;
  la période visible s'affiche (« J-1 06:00 → J 06:00 »).
- L'axe des heures reste en haut, sur deux niveaux (le jour, puis les heures), et
  les noms des équipes à gauche, pendant les défilements vertical et horizontal.
- Les équipes sont groupées par service, de l'amont vers l'aval (les étapes de
  chaque commande, le handling après ce qu'il charge, le lavage à la fin) ; chaque
  groupe se replie. En tête, la courbe de charge du service, en petit, sur la même
  échelle ; les grandes courbes au-dessus du planning disparaissent. Une équipe
  d'appui sans lot garde son groupe, pour sa courbe. Le tableau des équipes
  reste, replié, sous le planning, avec « Exporter la charge (Excel) ».
- Les barres : le travail plein (accent), l'attente des amonts en bande fine
  devant, une pause prise en trou, le robot et le lavage avec un motif discret, le
  travail à la chaîne avec une encoche (plus de rose), un lot fini après la limite
  de sa commande avec un contour critique et une icône.
- La limite de chaque commande (« prête avant ») : un petit trait au bout de la
  barre de son dernier lot, relié par un pointillé — la marge se voit.
- L'étiquette d'une barre seulement quand elle y tient ; l'infobulle, au survol
  comme au focus clavier : la commande, le début, la fin, la durée, l'attente et
  la marge (ou le retard).
- Un clic sur une barre met sa commande en évidence (ses autres lots restent nets,
  les autres pâlissent) ; Échap annule.
- Le trait de l'heure rejouée porte l'heure, à l'encre (pas la couleur des
  barres). La légende tient en une ligne, en haut.
- Aucun calcul ne change. La version 2 n'est pas touchée (ni ses fichiers, ni les
  fichiers communs : ateliers.css reste tel quel, ses règles du planning sont
  surclassées dans planning-vue.css).
- Fichiers : `planning-vue.js`, `planning-vue.css`, `tests/planning-vue.test.cjs`,
  `tests/planning-vue-browser.cjs` (nouveaux), `ateliers.js`, `charge-vue.js`,
  `onglets.js`, `sim.js`, `index.html`, `tests/charge-browser.cjs`,
  `tests/graphiques-browser.cjs` (sa partie v1), `tests/ateliers-browser.cjs`,
  `tests/lisibilite-browser.cjs`, `README.md`, `docs/BANC_ESSAI.md`.

## 2026-11-09 — Évolution 14 (b) : le plan rejoué, ce qui se passe à l'heure rejouée

- `plan-flux.js` et `plan-flux.css` (nouveaux, v1) : ce qui circule, le tracé des
  traits, « au travail / présents », les véhicules du handling.
- Les quatre états se lisent sur toute la zone, par un remplissage franc : au
  travail (accent), attend le service d'avant (avertissement), a fini (gris
  neutre), pas commencé (gris clair, contour pointillé). Contrastes vérifiés en
  thème clair et sombre : 3:1 entre un remplissage et la toile (pour « pas
  commencé », son contour), 4,5:1 pour le texte. La légende prend les mêmes couleurs.
- Au centre de chaque service : « 4 au travail / 6 présents », lus dans les
  créneaux de 15 min des indicateurs de charge (sur une ligne, sinon deux, sinon
  « 4 / 6 ») ; s'il y en a, un badge « 3 en file ».
- « Liens » gagne « Ce qui circule », le nouveau défaut : un trait par paire de
  services qui ont des repas en stock entre eux à l'heure rejouée (les séjours que
  le moteur rend déjà, ceux de « Stocks et retours »), de 1 à 8 px en racine de la
  quantité, les trois plus épais étiquetés, au plus 8 (« + n liens » dans la
  bande), d'un bord de zone à l'autre en courbe douce qui contourne les zones
  quand elle le peut, une pointe à l'arrivée. Rien n'attend : aucun trait. Les
  choix d'avant (Tous… Aucun) dessinent comme avant.
- Pendant la lecture, des points avancent le long des traits, un par tranche de
  repas (« un point = 50 repas », dans la bande) ; ni à la pause, ni avec
  prefers-reduced-motion.
- Le handling : pendant chaque trajet, un camion (ou un VL) va du quai vers le
  bord du plan le plus proche, puis revient ; un quai au bord du plan : le
  véhicule part de son centre.
- Le halo des noms et le contour de la pastille de stock gardent leur épaisseur à
  tout zoom (ils grossissaient avec lui).
- Aucun calcul ne change. La version 2 n'est pas touchée.
- Fichiers : `plan-flux.js`, `plan-flux.css`, `tests/plan-flux.test.cjs`,
  `tests/plan-flux-browser.cjs` (nouveaux), `sim.js`, `index.html`, `README.md`.

## 2026-11-09 — Évolution 14 (a) : le plan rejoué, le cadrage et les commandes

- `plan-rejoue.js` et `plan-rejoue.css` (nouveaux, v1) : le cadrage, les tailles des
  textes, la bande des chiffres, les repères du curseur, l'heure d'ouverture.
- À l'ouverture et sur « Tout voir », le plan entier (les zones, et le fond s'il est
  affiché) tient dans la zone visible, à 24 px des bords ; « Cadrer » cadre le
  service choisi dans « Voir un service ». Tant qu'on n'a pas zoomé, le cadrage suit
  la zone visible (« En ce moment » replié, la fenêtre).
- Les noms des services font 13 px à l'écran à tout zoom, et s'arrêtent d'un « … »
  avant le bord de leur zone ; les sous-titres n'apparaissent que lorsqu'ils font
  11 px ; la pastille de stock garde 12 px.
- L'encart des chiffres ne recouvre plus le plan : une bande d'une ligne au-dessus,
  les chiffres cumulés jusqu'à l'heure rejouée (« commandes prêtes jusqu’ici : 12
  sur 30, toutes à l’heure »), jamais « — », et à droite la légende des quatre états.
- Une seule barre de commandes, en bas : lecture, pas à pas, recommencer, l'heure,
  le curseur du temps (les jours et les départs des vols marqués), la vitesse, le
  zoom. En haut à gauche, « Voir un service » et « Liens » seulement.
- À l'ouverture, l'heure rejouée est le créneau où le plus de personnes sont au
  travail (indicateurs de charge) ; elle reste celle choisie tant que la journée
  relue ne change pas.
- La case « Fond de plan » ne s'affiche que s'il y a un fond.
- Aucun calcul ne change. La version 2 n'est pas touchée (ni ses fichiers, ni les
  fichiers communs).
- Fichiers : `plan-rejoue.js`, `plan-rejoue.css`, `tests/plan-rejoue.test.cjs`,
  `tests/plan-rejoue-browser.cjs`, `tests/plan-rejoue-fictif.cjs` (nouveaux),
  `sim.js`, `index.html`, `tests/browser-smoke.cjs`, `tests/etat-plan-browser.cjs`,
  `tests/rejeu-browser.cjs` (sa partie v1), `tests/zoom-browser.cjs`, `README.md`,
  `docs/EDITEUR_PLAN.md`.

## 2026-11-05 — Banc d'essai, évolution 13 (d) : l'outil et la doc de l'export Winrest

- `outils/importer-flights.cjs` (nouveau) : `node outils/importer-flights.cjs
  EXPORT.xlsx [sauvegarde.json] [--rapport rapport.json] [--xlsx rapport.xlsx]
  > programme.csv`. Le même module que la page ; les règles de la sauvegarde
  (`reglesDeLaSauvegarde`), sinon les défauts ; le programme au format du CSV
  daté, que `simuler-periode` lit tel quel ; le rapport en JSON, le classeur
  compressé de la page. Codes de sortie : 1 (refusé, ou rien de gardé), 2
  (appel mal formé).
- Le nom suit les autres fichiers de l'évolution : `.gitignore` refuse
  `*winrest*` (les exports réels).
- Docs : `docs/FORMATS_EXCEL.md` (§ 7, l'export Winrest : les colonnes lues,
  les règles et leurs réglages, le programme, le rapport, l'outil),
  `docs/BANC_ESSAI.md` (§ 14), `docs/CAHIER_DES_CHARGES.md` (D9 fait ; D11
  fait pour l'export Winrest, ce qui reste), `README.md` (les fichiers, les
  tests).
- Fichiers : `outils/importer-flights.cjs`, `tests/importer-flights.test.cjs`
  (nouveaux), `moteur/import-flights.js` (`reglesDeLaSauvegarde`), les docs.

## 2026-11-05 — Banc d'essai, évolution 13 (c) : l'export Winrest dans la page

- Vols › Programme des vols : l'import « Export Winrest (Flights) », à côté
  de l'import des vols (30 Mo au plus pour ce seul import). Le programme
  obtenu remplace le programme daté comme un import de CSV daté ; avant de
  remplacer des vols importés, la question de « Revenir aux vols d'exemple ».
- Le rapport d'import sous l'import : les totaux, puis les listes repliées ;
  il se télécharge en classeur compressé (`echanges-import-flights.js`, le
  même pour l'outil de la partie d).
- La section repliée « Règles d'import Winrest » : statuts, ICAO et
  Flight No exclus, codes compagnie, table des Guest types, mot des réserves,
  vols fictifs ; chaque modification validée et enregistrée, un refus sous le
  champ.
- Un vol fictif à 0 (un jour sans ligne de production) reste au rapport,
  « hors du programme », mais n'entre plus au programme : le CSV daté
  (`ui-model.js`, commun aux deux versions) refuse un vol sans repas, et
  l'import échouait chaque jour sans ligne de production.
- L'aide du format et les limites connues de la page et du README le disent.
  L'import des vols (Excel ou CSV) ne change pas.
- Fichiers : `import-flights-vue.js`, `import-flights.css`,
  `echanges-import-flights.js`, `tests/import-flights-browser.cjs`,
  `tests/import-flights-classeur.test.cjs` (nouveaux), `sim.js`,
  `index.html`, `moteur/import-flights.js`, `tests/import-flights.test.cjs`,
  `docs/BANC_ESSAI.md` (§ 14), `README.md`.

## 2026-11-05 — Banc d'essai, évolution 13 (b) : les règles d'import Winrest sauvegardées

- Une nouvelle clé de la version 1, `ory-import-winrest-v1` : les règles
  d'import dans leur enveloppe (schéma `ory-import-winrest`, version 1),
  complètes. `moteur/import-flights.js` : `enveloppe(regles)`,
  `lireEnveloppe(x)` (refuse une autre version, un champ inconnu, une règle
  invalide, en la nommant).
- « Tout sauvegarder » la prend ; « Restaurer » la valide avant d'écrire quoi
  que ce soit. Une sauvegarde d'avant, sans elle, rend les règles par défaut
  (la clé est retirée). Une clé abîmée se lit comme les défauts, l'erreur dite.
- `sim.js` : la partie dans `PARTIES`, son retrait à la restauration,
  `Sim.winrest` (lire, enregistrer). `index.html` charge le module.
- Sans règles réglées, rien ne change : la page ne les emploie qu'à
  l'import Winrest (partie c).
- Fichiers : `moteur/import-flights.js`, `sim.js`, `index.html`,
  `tests/import-flights-regles.test.cjs`,
  `tests/import-flights-sauvegarde-browser.cjs` (nouveaux),
  `tests/plusieurs-onglets.test.cjs` (la clé gardée),
  `docs/BANC_ESSAI.md` (§ 14), `README.md`.

## 2026-11-05 — Banc d'essai, évolution 13 (a) : le module qui lit l'export Winrest

- `moteur/import-flights.js` (nouveau, v1, sans navigateur) : les lignes de
  l'onglet « Flights » d'un export Winrest et les règles d'import donnent le
  programme de vols daté de l'évolution 10 et le rapport d'import (D9, D11).
  Les douze règles : les colonnes par leur en-tête (les prix ignorés), une
  livraison = un vol, la Guest qty comptée une fois par livraison et par type,
  la table des Guest types, les statuts, ICAO et Flight No exclus, les codes
  compagnie, le vol_id et sa numérotation, les vols sans repas, les réserves,
  les vols fictifs quotidiens, le programme trié. Une colonne manquante, une
  ligne illisible : le fichier entier est refusé, le message dit où.
- Les fichiers s'appellent `import-flights` : `.gitignore` refuse `*winrest*`
  (les exports réels), et le garde reste tel quel.
- Rien d'autre ne change : la page et les outils ne l'appellent pas encore
  (parties c et d).
- Fichiers : `moteur/import-flights.js`, `tests/import-flights.test.cjs`
  (nouveaux), `docs/BANC_ESSAI.md` (§ 14), `README.md`.

## 2026-11-04 — Banc d'essai, correction 16 (d) : le tableau des équipes replié

- La vue « Charge » de la page Planning : les courbes restent visibles ; le
  tableau des équipes est replié par défaut (« Le tableau des équipes (N) »)
  et s'ouvre d'un clic. Ce navigateur se souvient du choix
  (`ory-ui-charge-tableau`, une préférence d'affichage que le garde des
  onglets laisse passer ; le stockage en try/catch).
- Sa légende dit les définitions de la correction 16 (b).
- Fichiers : `charge-vue.js`, `charge.css`, `index.html`,
  `tests/charge-browser.cjs` (il ouvre le tableau avant de le lire),
  `docs/BANC_ESSAI.md` (§ 13), `README.md`.

## 2026-11-04 — Banc d'essai, correction 16 (c) : le classeur compressé

- `classeur-compresse.js` (nouveau, v1) : les entrées du classeur que
  `tableur.js` écrit, compressées (deflate) — zlib sous Node,
  `CompressionStream("deflate-raw")` dans le navigateur ; sans lui, le
  classeur tel quel, comme avant. Une entrée qui grossirait reste stockée.
  `tableur.js`, commun aux deux versions, ne change pas, et lit déjà les deux.
- Compressés : les classeurs de la période, de la charge de la journée et du
  calage, depuis la page et depuis les outils (`simuler-periode`,
  `simuler-journee`, `caler-periode`). Le contenu ne change pas ; 60 journées
  fictives passent d'environ 13 Mo à 1,1 Mo.
- Fichiers : `classeur-compresse.js`, `tests/classeur-compresse.test.cjs`
  (nouveaux), `sim.js`, `ateliers.js`, `calage-vue.js`,
  `outils/simuler-periode.cjs`, `outils/simuler-journee.cjs`,
  `outils/caler-periode.cjs`, `index.html`, `tests/periode-browser.cjs`,
  `docs/FORMATS_EXCEL.md`, `README.md`.

## 2026-11-04 — Banc d'essai, correction 16 (b) : trois définitions des indicateurs de charge

- `moteur/indicateurs.js` : le disponible de toute équipe = personnes ×
  (présence − les pauses vraiment prises) + heures sup. La plonge, qui ne
  prend pas de pause dans le moteur, ne passe plus 100 % ; une pause du
  réglage que l'équipe n'atteint pas reste disponible (« sans travail »). Le
  consommé compte aussi le disponible des renforts reçus, et d'un lot coupé à
  la fin de la présence la part faite : ni l'occupation ni le consommé ne
  dépassent 100 %.
- Une quatrième catégorie, « en appui ou à disposition » (`enAppui`) : les
  équipes d'appui et les mises à disposition. Dans chaque créneau, présents =
  au travail + en pause + sans travail + en appui, sauf au handling. Dans la
  courbe de la page (un trait pointillé, discret), la feuille Créneaux et les
  définitions des classeurs.
- Une équipe dont tous les lots sont des catégories par compagnie (« @… » :
  armement, dotation, roulés couverts) compte son débit en vols servis par
  heure (unité « vols ») ; sans vol de ses compagnies, « sans objet ».
- Le résultat de la journée ne change pas. Les indicateurs des autres équipes
  non plus, sauf le disponible (et l'occupation, le consommé) d'une équipe
  qui n'a pas pris toutes les pauses de son réglage, et les homme-minutes
  d'une équipe dont un lot est coupé.
- Fichiers : `moteur/indicateurs.js`, `moteur/periode.js`, `charge-vue.js`,
  `charge.css`, `echanges-charge.js`, `index.html`,
  `tests/indicateurs-definitions.test.cjs`,
  `tests/indicateurs-definitions.attendu.json` (nouveaux),
  `tests/indicateurs.test.cjs`, `tests/indicateurs-periode.test.cjs`,
  `tests/charge-export.test.cjs`, `docs/BANC_ESSAI.md` (§ 13),
  `docs/FORMATS_EXCEL.md` (§ 6), `README.md`.

## 2026-11-03 — Banc d'essai, correction 16 (a) : la bande du total de l'unité

- `moteur/calage-periode.js` : le calage mesure σ du total directement, la
  racine de la moyenne des carrés des erreurs du total « après », hors
  échantillon, dans la même validation que le total
  (`rapport.unite.apres.sigma`, et `rapport.unite.semaines.apres.sigma`). La
  politique d'effectif le garde (`sigmaUnite`, validé comme le σ d'une
  ligne) ; le prévu calé le prend pour la bande du total, et dit lequel
  (`sigmaUniteSource`). Une politique d'avant garde √Σσ² et le même prévu.
- La page (sous la bande du total, la période et la Synthèse de la journée)
  et le classeur de la période (Lisez-moi) disent d'où vient ce σ ; la
  feuille Calage a σ et la bande du total, après.
- Les modèles retenus, leurs paramètres, le σ et le prévu de chaque ligne ne
  changent pas.
- Fichiers : `moteur/calage-periode.js`, `calage-vue.js`,
  `echanges-calage.js`, `sim.js`, `outils/simuler-periode.cjs`, `index.html`,
  `tests/sigma-unite.test.cjs`, `tests/sigma-unite-fictif.cjs`,
  `tests/sigma-unite.attendu.json` (nouveaux), `tests/politique-calage.test.cjs`,
  `tests/reel-absent.test.cjs`, `tests/reel-vide.test.cjs`,
  `tests/calage-browser.cjs`, `docs/BANC_ESSAI.md` (§ 10), `README.md`.

## 2026-11-03 — Banc d'essai, évolution 12 (d) : les indicateurs de charge dans les classeurs

- `echanges-charge.js` (nouveau, v1) : le classeur de la journée (Lisez-moi,
  Charge, Créneaux) et, dans celui de la période, les feuilles Charge (jour de
  travail × équipe) et Créneaux (jour de travail × service × créneau :
  présents, au travail, en pause, sans travail, en file, terminés), après
  Équipes. Les heures sont de vraies dates Excel ; un cas sans objet reste
  vide, sa raison dans sa colonne. `echanges.js`, commun aux deux versions,
  ne change pas.
- Page Planning : « Exporter la charge (Excel) » dans la vue Charge. Le
  classeur de la période de la page a les deux feuilles.
- Outils : `simuler-journee` rend `indicateursCharge` à côté de `resultat`
  (inchangé) et écrit le classeur avec `--xlsx` ; `simuler-periode` rend les
  indicateurs de chaque journée de vols, et son classeur a les deux feuilles.
- Une période d'avant (des extraits sans indicateurs) garde son classeur.
- Docs : `docs/BANC_ESSAI.md` (§ 13, les exports), `docs/FORMATS_EXCEL.md`
  (§ 6), `docs/CAHIER_DES_CHARGES.md` (K3 à K8), `README.md`.
- Tests : `tests/simuler-periode.test.cjs` et `tests/periode-browser.cjs`
  attendent les deux feuilles de plus dans le classeur de la période.
- Fichiers : `echanges-charge.js`, `tests/charge-export.test.cjs` (nouveaux),
  `charge-vue.js`, `charge.css`, `ateliers.js`, `sim.js`,
  `outils/simuler-journee.cjs`, `outils/simuler-periode.cjs`, `index.html`,
  `tests/charge-browser.cjs`, `tests/simuler-periode.test.cjs`,
  `tests/periode-browser.cjs`.

## 2026-11-03 — Banc d'essai, évolution 12 (c) : la charge dans la page Planning

- Page Planning (v1) : au-dessus du planning des équipes et sur son axe des
  heures, la charge de la journée. Par service, la courbe présents / au
  travail / en file, le pic marqué ; une bulle par créneau ; puis le tableau
  des équipes : occupation, consommé sur disponible, débit, file la plus
  longue, attente, « sans objet » avec sa raison. L'intro de la page le dit.
- Page Période : deux mesures de plus, le pic au travail et l'occupation, par
  jour de travail et par service ; avec elles, un clic sur un jour ouvre la
  journée dans la page Planning.
- Les nombres viennent de `moteur/indicateurs.js` (un seul chemin) ;
  `moteur/periode.js` exporte `sommeDesCreneaux`. Ni la Synthèse, ni le menu,
  ni la version 2 ne changent.
- `tests/graphiques-browser.cjs` : le planning est plus bas en v1 ; la page
  défile avant le survol d'une barre (un défilement ferme la bulle).
- Fichiers : `charge-vue.js` et `charge.css` (nouveaux), `ateliers.js`,
  `periode-vue.js`, `onglets.js`, `moteur/periode.js`, `index.html`,
  `tests/charge-browser.cjs` (nouveau), `tests/graphiques-browser.cjs`,
  `docs/BANC_ESSAI.md` (§ 13), `README.md`.

## 2026-11-03 — Banc d'essai, évolution 12 (b) : les indicateurs de charge sur une période

- `moteur/periode.js` : chaque journée de vols garde ses indicateurs de charge
  (`extrait.indicateursCharge`). Le bilan gagne, par jour de travail et par
  service, les ETP présents, les heures au travail, les pics et leur créneau,
  l'occupation pondérée et les créneaux, ceux des journées de vols qui y
  travaillent (J−2, J−1, J) réunis ; par jour de travail et par équipe,
  l'occupation, le consommé sur disponible, le débit, la file la plus longue.
  Totaux et moyennes par mois et sur la période, sur les jours complets
  seulement. Le reste du bilan ne change pas.
- `moteur/indicateurs.js` : chaque équipe dit ses heures du débit
  (`heuresDebit` ; au handling, ses heures de chargement), que la période
  additionne.
- `index.html` charge `moteur/indicateurs.js` : la période de la page s'en sert.
- Fichiers : `moteur/periode.js`, `moteur/indicateurs.js`, `index.html`,
  `tests/indicateurs-periode.test.cjs` (nouveau), `docs/BANC_ESSAI.md` (§ 13),
  `README.md`.

## 2026-11-03 — Banc d'essai, évolution 12 (a) : les indicateurs de charge d'une journée

- `moteur/indicateurs.js` (nouveau), sans navigateur : il lit le résultat d'une
  journée et rend, par créneau de 15 minutes (horloge du jour de travail) et
  par service, les présents, au travail, en pause, sans travail, en file et
  terminés ; par équipe, l'occupation (K3), le consommé sur disponible (K6), le
  débit (K5), la file la plus longue (K4) ; par service, les ETP présents (K8),
  les heures au travail, les pics et l'occupation pondérée. Les cas sans objet
  sont dits, pas mis à 0.
- `moteur/production.js` : chaque équipe rend les pauses qu'elle a vraiment
  prises (`pausesPrises`), chaque lot à la main ou au robot l'instant où il est
  prêt (`pret`). Rien d'autre ne change : la journée est celle d'avant, champ
  par champ.
- Fichiers : `moteur/indicateurs.js`, `moteur/production.js`, `index.html`
  (empreinte), `tests/indicateurs.test.cjs` (nouveau),
  `tests/non-regression.test.cjs` et `tests/robot-calcule.test.cjs` (les deux
  champs déclarés), `docs/BANC_ESSAI.md` (§ 1 et § 13), `README.md`.

## 2026-11-02 — Banc d'essai, correction 15 : la batterie passe sans le plan privé

- `sim.js`, `v2/sim.js` : sans le plan privé, la case du fond se lit
  « Dessin (absent) » à la place de « Dessin du bâtiment » (un lecteur d'écran
  lit le nom entier) : la mention ne l'allonge plus, l'en-tête du plan garde
  sa ligne et le plan rejoué ses 75 % de hauteur, comme avec le fond. La v2
  reçoit la même correction : `rejeu-browser` la teste aussi.
- `tests/plan-fictif.cjs` (nouveau) : des vues du site hors du dépôt, sans
  plan ou avec une tuile fictive ; `tests/rejeu-browser.cjs` se joue dans les
  deux, sans dépendre de `plan-prive/`, et exige la même mise en page.
- `outils/batterie.cjs` (nouveau) : la batterie complète dans un clone propre
  (la copie de travail sans les fichiers ignorés, ou `--commit`, un worktree
  Git), hors du dépôt ; code 1 si un test échoue, 2 si elle ne peut pas se
  jouer. Elle entre dans la vérification d'avant commit (skill
  `verification-loop`, phase 4b ; `.claude/rules/ecc/common/testing.md`).
- Aucun calcul ne change ; avec le fond, la page est celle d'avant.
- Fichiers : `sim.js`, `v2/sim.js`, `index.html` et `v2/index.html`
  (empreintes), `outils/batterie.cjs`, `tests/plan-fictif.cjs`,
  `tests/batterie.test.cjs` (nouveaux), `tests/rejeu-browser.cjs`,
  `.claude/skills/verification-loop/SKILL.md`,
  `.claude/rules/ecc/common/testing.md`, `docs/BANC_ESSAI.md` (§ 12),
  `README.md`.

## 2026-10-30 — Banc d'essai, correction 14 (b) : la version 2 dit d'où viennent ses données

- `v2/sim.js` : un bandeau discret, sous la barre du haut de chaque page (sauf
  le plan rejoué, où la toile passe d'abord) :
  « Version 2 : ses données sont séparées de celles de la version 1, copiées
  le JJ/MM/AAAA. », avec « Reprendre les données de la version 1 » : après
  confirmation, la v1 est recopiée dans la v2 et la page se recharge (la même
  reprise que la page Sauvegarde, dont le bouton prend ce nom).
- `v2/stockage-v2.js` : la date de la copie, enregistrée à la première
  ouverture et à chaque reprise ; le numéro de révision de la v1
  (`ory-revision`) n'est pas copié. La version 1 n'est jamais modifiée.
- Fichiers : `v2/sim.js`, `v2/stockage-v2.js`, `v2/index.html` (le style du
  bandeau, sa rangée sous la barre du haut, empreintes), `v2/secours.html`
  (empreinte), `docs/V2.md`, `docs/BANC_ESSAI.md` (§ 11), `README.md`,
  `tests/v2-copie-browser.cjs` (nouveau).

## 2026-10-30 — Banc d'essai, correction 14 (a) : plusieurs onglets ne s'écrasent plus

- `stockage.js` (nouveau), chargé avant les autres scripts de `index.html` :
  un garde à la place de `localStorage`. Les données du site (clés `ory-…` et
  `orly-…`, hors préférences d'affichage, témoin de démarrage et tiroir de la
  version 2) portent un numéro de révision (`ory-revision`), augmenté à chaque
  écriture. Un onglet n'écrit que si la révision enregistrée est celle qu'il a
  lue ; sinon il n'écrit rien et affiche un bandeau qui ne se ferme pas, avec
  « Recharger ». L'événement `storage` d'un autre onglet (une écriture, une
  restauration) l'affiche tout de suite ; sans lui, l'onglet relit la révision
  avant d'écrire et quand il revient à l'écran. Réécrire la même valeur n'est
  pas une écriture.
- `sim.js` : « Restaurer » avertit que les autres onglets ouverts du site
  devront être rechargés ; un onglet en retard refuse de restaurer, avant la
  question et après, sans rien remplacer. Le bandeau d'un démarrage incomplet
  rejoint la rangée des bandeaux.
- `secours.html` : la page de secours augmente la révision quand elle écrit,
  et ne la liste pas parmi les données.
- Avec un seul onglet, rien ne change : les données écrites sont celles
  d'avant, champ par champ ; seule s'ajoute la clé de la révision, hors de
  « Tout sauvegarder ». La version 2 n'est pas touchée.
- Fichiers : `stockage.js` (nouveau), `sim.js`, `secours.html`, `index.html`
  (le script, le style des bandeaux, l'aide de « Restaurer », empreintes),
  `docs/BANC_ESSAI.md`
  (§ 11), `README.md`, `tests/plusieurs-onglets.test.cjs` (nouveau),
  `tests/plusieurs-onglets-browser.cjs` (nouveau).

## 2026-10-29 — Banc d'essai, correction 13 : une case vide du réel n'est pas un zéro

- `moteur/reel.js` : des heures supp vides sont inconnues — la cellule n'en a
  pas, le jour sort de la comparaison des heures supp de la ligne, ses ETP
  restent ; titulaires et intérim vides (ou `heures` vide) : la cellule n'a pas
  de réel, comme une ligne absente, raison « heures vides » ; une seule des
  deux vide vaut 0. Le classeur : « heures vides : pas de réel » dans la
  feuille Réel ; la page : les cellules aux heures vides avec les anomalies,
  et le nombre de jours des heures supp quand il diffère de celui des ETP ;
  l'outil : la raison dans le JSON et la sortie d'erreur. Le signal « heures
  supp à zéro tout le mois » ne compte que les jours renseignés.
- Une case à 0 reste un vrai zéro ; avec un réel sans case vide, rien ne
  change, champ par champ (`tests/reel-complet.attendu.json`).
- Fichiers : `moteur/reel.js`, `echanges-calage.js`, `calage-vue.js`,
  `index.html` (empreintes), `docs/FORMATS_EXCEL.md` (§ 5),
  `docs/BANC_ESSAI.md` (§ 10), `README.md`, `tests/reel-vide.test.cjs`
  (nouveau), `tests/caler-periode.test.cjs`.

## 2026-10-29 — Banc d'essai, correction 12 : une cellule absente du réel n'est pas un zéro

- `moteur/reel.js` : une cellule jour × rôle sans ligne dans le fichier, ou
  écartée, n'a pas de réel (une ligne à 0 h reste un vrai zéro). Un jour où
  l'un des rôles d'une ligne n'a pas de réel sort de sa comparaison et de son
  calage, et va dans `joursSansReel`, avec sa raison ; le total de l'unité ne
  compte que les jours où toutes les lignes ont leur réel et liste les autres
  (`unite.joursRetires`). L'anomalie « rôle absent » signale tout rôle absent
  un ou plusieurs jours, ses dates en périodes, sans écarter.
- `moteur/calage-periode.js` : avec une validation par mois, le total de
  l'unité se donne aussi en validation par semaines (`unite.semaines`).
- La page, le classeur (colonne `Raison`, rangées « jour sans réel » et
  « jour retiré du total », la rangée par semaines) et l'outil (le JSON, la
  sortie d'erreur) les montrent.
- Avec un réel complet, la comparaison et le calage ne changent pas, champ
  par champ (`tests/reel-complet.attendu.json`, fait avec le code d'avant),
  sauf le total par semaines qui s'ajoute quand une ligne se valide par mois
  (`unite.validation`, `unite.semaines` ; dans la feuille Calage, une rangée
  de plus, et « validation par mois » après le biais de la rangée « après »).
- Un rôle d'une ligne absent de tout le fichier se signale (`role-introuvable`) ;
  la feuille « Réel » dit « jour sans réel pour sa ligne » d'une cellule dont
  la ligne n'a pas de réel ce jour-là.
- `docs/MODELE_ATELIERS.md` : l'avertissement sur la version 2 corrigé — elle
  range ses données à part (« ory-v2: ») ; seul un export de la version 2
  restauré dans la version 1 perdrait les horaires d'encadrement.
- Fichiers : `moteur/reel.js`, `moteur/calage-periode.js`, `calage-vue.js`,
  `echanges-calage.js`, `outils/caler-periode.cjs`, `index.html`,
  `docs/BANC_ESSAI.md` (§ 10), `docs/FORMATS_EXCEL.md` (§ 5),
  `docs/MODELE_ATELIERS.md`, `docs/CAHIER_DES_CHARGES.md` (M20), `README.md`, `tests/reel-absent.test.cjs` et
  `tests/reel-complet.attendu.json` (nouveaux), `tests/reel.test.cjs`,
  `tests/caler-periode.test.cjs`, `tests/calage-browser.cjs`.

## 2026-10-28 — Banc d'essai, évolution 11 (f) : le rejeu à effectif imposé, un planning daté

- `moteur/planning.js` (nouveau) : le fichier « Planning » (CSV ou feuille
  Excel), lu et validé contre l'unité ; un jour rejoué avec ses équipes, leurs
  horaires et leurs personnes, à effectif imposé, des heures sup jusqu'à
  12 h ; le facteur de travail de chaque service.
- `moteur/periode.js` : l'option `planning` (un rejeu) et `facteurs` ;
  `moteur/reel.js` : la comparaison du rejeu (heures supp jour par jour, lots
  en retard, nuits de plonge ouvertes).
- `moteur/calage-travail.js` (nouveau) : le calage du travail, un facteur des
  homme-minutes par ligne de services, une grille de 0,5 à 2 puis un affinage
  à ±4 et ±8 %, validé par les règles 1 à 4 du calage ; pas à pas.
- La page : « Importer le planning », « Rejouer la période avec le
  planning », « Caler le travail » (progression, Annuler), leur rapport,
  « Appliquer au barème » un facteur de travail ; le classeur du calage.
- Les outils : `simuler-periode --planning`, `caler-periode` d'un rejeu et
  `--travail`.
- Sans planning, rien ne change.
- Fichiers : `moteur/planning.js` et `moteur/calage-travail.js` (nouveaux),
  `moteur/periode.js`, `moteur/reel.js`, `calage-vue.js`, `sim.js`,
  `echanges-calage.js`, `outils/simuler-periode.cjs`,
  `outils/caler-periode.cjs`, `index.html`, `periode.css`,
  `docs/BANC_ESSAI.md` (§ 10), `docs/FORMATS_EXCEL.md` (§ 5),
  `docs/CAHIER_DES_CHARGES.md` (F3, M24), `README.md`,
  `tests/rejeu-planning.test.cjs` (nouveau), `tests/calage-browser.cjs`.

## 2026-10-28 — Banc d'essai, évolution 11 (e) : les vacations longues, des heures sup d'office

- Une présence au contrat (`presenceContrat`) sur une équipe (« Plus de
  réglages ») et sur l'encadrement saisi d'un service, qui devient
  { personnes, presence, presenceContrat } (l'ancienne forme, un nombre, se
  lit toujours).
- Au-delà du contrat, des heures sup d'office chaque jour, par personne :
  `heuresSupOffice` (équipes, services) et `heuresSupOfficeEncadrement` dans
  le bilan de la période ; la comparaison au réel les ajoute aux heures sup
  simulées ; la page Période et le classeur les montrent quand il y en a.
- La charge de l'encadrement suit sa présence (sans présence : ses
  personnes, comme avant).
- Une présence illisible est refusée : sous le champ dans la page, et une
  sauvegarde qui en a une est refusée entière. Le classeur des équipes ne
  porte pas la présence au contrat : à la relecture, celle du site reste.
- Sans présence au contrat, rien ne change. La version 2, qui lit la même
  sauvegarde, ne connaît pas l'encadrement avec horaires (documenté).
- Fichiers : `moteur/periode.js`, `moteur/reel.js`, `ateliers.js`,
  `unite.js` et `v2/unite.js` (à l'identique ; les champs ne paraissent
  qu'avec les équipes de la version 1), `echanges.js` et `v2/echanges.js`,
  `periode-vue.js`, `sim.js`, `index.html`, `v2/index.html` (empreintes),
  `docs/BANC_ESSAI.md` (§ 10), `docs/MODELE_ATELIERS.md`,
  `docs/FORMATS_EXCEL.md` (§ 4), `docs/CAHIER_DES_CHARGES.md` (M21–M23),
  `README.md`, `tests/vacations-longues.test.cjs` (nouveau),
  `tests/calage-browser.cjs`.

## 2026-10-28 — Banc d'essai, évolution 11 (d) : se servir du calage, prévoir l'effectif ou corriger le barème

- « Garder comme politique d'effectif » : la sauvegarde (`ory-calage-v1`)
  garde, par ligne calée, le modèle, ses paramètres et σ, la date du calage,
  la période apprise et l'empreinte de ce qu'il suppose ; aucune heure réelle.
- Le prévu calé et sa bande P10–P90, par ligne et pour toute l'unité : dans
  la page Période, dans la Synthèse de la journée, dans l'outil
  `simuler-periode` (`prevuCale`, même pour un programme futur) et dans la
  feuille Période (rangées « Ligne : … », quatre colonnes).
- « Appliquer au barème » un × a : le barème, les cases, les équipes d'appui
  et l'armement des services de la ligne × a ; refusé, et dit pourquoi, sans
  période à jour ou quand une équipe ne suit pas le barème ; « Annuler » à
  l'identique, le plus récent d'abord ; la période à relancer ; une autre
  ligne dégradée de plus de 0,3 ETP signalée. « À refaire » quand le barème,
  les équipes ou la correspondance changent.
- Sans politique, rien ne change.
- Fichiers : `moteur/calage-periode.js`, `moteur/reel.js`, `calage-vue.js`,
  `sim.js`, `echanges.js` (et `v2/echanges.js`, à l'identique),
  `outils/simuler-periode.cjs`, `index.html`, `v2/index.html` (empreinte),
  `periode.css`, `docs/BANC_ESSAI.md` (§ 10), `docs/FORMATS_EXCEL.md` (§ 4),
  `docs/CAHIER_DES_CHARGES.md` (D3, M22), `README.md`,
  `tests/politique-calage.test.cjs` (nouveau), `tests/calage-browser.cjs`.

## 2026-10-27 — Banc d'essai, évolution 11 (c) : le calage, un modèle par ligne validé hors échantillon

- `moteur/calage-periode.js` (nouveau, sans navigateur) : pour chaque ligne
  de la comparaison qui a au moins 20 jours, deux références (moteur,
  constante) et trois candidats (× a, b + a ×, × a × jour) ; la validation
  en laissant de côté une semaine ISO, et un mois s'il y en a deux de
  14 jours ; cinq règles (plus juste que les références, stable à ±15 %, a
  et b dans leurs bornes, Wilcoxon apparié, placebo à 20 mélanges) ; le
  choix (le plus juste, le plus simple à 0,1 ETP près) ; σ et la bande
  P10–P90 ; le total de l'unité avant et après. Déterministe ; 60 jours et
  20 lignes en moins de 2 secondes.
- La page : « Caler », le rapport de chaque ligne (modèle, paramètres et leur
  plage sur les semaines et les mois laissés de côté, erreurs des références
  et des candidats en moyenne et pour chaque découpage, « b + a × » quand il
  se confond avec « × a », verdict de chaque règle, σ et la bande). L'outil :
  `rapport` dans le JSON, la feuille « Calage » du classeur.
- Sans « Caler », rien ne change.
- Fichiers : `moteur/calage-periode.js` (nouveau), `calage-vue.js`,
  `echanges-calage.js`, `outils/caler-periode.cjs`, `periode.css`,
  `index.html`, `docs/BANC_ESSAI.md` (§ 10), `docs/FORMATS_EXCEL.md` (§ 5),
  `docs/CAHIER_DES_CHARGES.md` (M17, M21, F3, F4), `README.md`,
  `tests/calage-periode.test.cjs` (nouveau), `tests/caler-periode.test.cjs`,
  `tests/calage-browser.cjs`.

## 2026-10-27 — Banc d'essai, évolution 11 (b) : le réel, sa correspondance avec la simulation, la comparaison

La période simulée se compare maintenant aux heures réelles, rôle par rôle.

- `moteur/reel.js` (nouveau, sans navigateur) : le fichier « Réel par jour »
  (CSV ou feuille « Réel » ; refusé entier s'il est mal formé, en nommant la
  ligne) ; les contrôles (des heures négatives, un jour × rôle en double :
  leur seule cellule écartée, avec sa raison ; une catégorie à zéro tout un
  mois, un rôle absent un seul jour : signalés) ; la correspondance (des
  lignes de rôles, chacune couvrant des services, l'encadrement d'un service,
  des chauffeurs, ou rien ; des bases d'ETP par défaut et par rôle) ; la
  comparaison sur les jours de travail complets : par ligne, réel, simulé et
  écart par jour, erreur, biais et corrélation par mois et sur la période,
  le total de l'unité, les heures supp par mois.
- `outils/caler-periode.cjs` (nouveau) : `periode.json reel.csv|xlsx
  correspondance.json [--xlsx]` ; le classeur (Lisez-moi, Réel, Comparaison)
  est celui de la page (`echanges-calage.js`, nouveau).
- La page Période : « Réel et calage » sous le tableau (`calage-vue.js`,
  nouveau) — l'import du réel, le modèle CSV, la correspondance, les
  anomalies (réintégrer, écarter, rétablir), la comparaison, ses exports. Les
  heures réelles restent en mémoire ; la nouvelle partie « calage sur le
  réel » (`ory-calage-v1`, dans « Tout sauvegarder ») ne garde que la
  correspondance et les décisions.
- Une cellule écartée entière fait sortir son jour de la comparaison des
  lignes qui ont son rôle (jamais 0 h réelle) ; une même chose couverte par
  deux lignes est refusée ; un classeur aux heures au format heure d'Excel
  aussi. La page de secours emporte la nouvelle partie ; `.gitignore` refuse
  les fichiers de réel, de planning, de correspondance et de calage.
- Sans réel importé, rien ne change.
- Fichiers : `moteur/reel.js`, `echanges-calage.js`, `calage-vue.js`,
  `outils/caler-periode.cjs` (nouveaux), `periode-vue.js`, `periode.css`,
  `sim.js`, `index.html`, `secours.html`, `.gitignore`, `docs/BANC_ESSAI.md` (§ 10), `docs/FORMATS_EXCEL.md`
  (§ 5, nouveau), `docs/CAHIER_DES_CHARGES.md` (M13, M20, F3), `README.md`,
  `tests/reel.test.cjs`, `tests/caler-periode.test.cjs`,
  `tests/calage-browser.cjs` (nouveaux).

## 2026-10-27 — Banc d'essai, évolution 11 (a) : la charge de chaque équipe, et l'arrondi au service

Le besoin exact d'une équipe calculée, arrondi équipe par équipe puis
additionné, compte plus de monde qu'un service n'en emploie. La période donne
maintenant la charge de chaque équipe, en ETP et sans arrondi, et l'arrondit
une fois, au service.

- `charge` dans chaque équipe d'une journée : le besoin exact d'une équipe
  calculée ; pour un robot ou une plonge à effectif saisi, les homme-minutes de
  ses lots ÷ son poste ; sinon personnes × sa présence ÷ la présence générale
  (une mise à disposition de même).
- Par service et jour de travail : `charge`, `personnesService` = ⌈charge⌉,
  `surplusArrondi` = personnes − personnesService ; `chargeEncadrement` à
  part. Le total du jour, les totaux et les moyennes les additionnent.
- La page Période (« Mesure », le détail par équipe), le JSON de l'outil (le
  bilan) et le classeur de la période (Période, Équipes, Lisez-moi) les
  montrent.
- Ni les personnes, ni le besoin, ni la simulation ne changent : seuls ces
  champs s'ajoutent.
- Fichiers : `moteur/periode.js`, `periode-vue.js`, `echanges.js` (copié dans
  `v2/`), `docs/BANC_ESSAI.md` (§ 10), `docs/FORMATS_EXCEL.md` (§ 4),
  `docs/CAHIER_DES_CHARGES.md` (M11, M19), `README.md`,
  `tests/charge-periode.test.cjs` et `tests/periode-bilan.attendu.json`
  (nouveaux), `tests/periode-export.test.cjs`, `tests/periode-browser.cjs`,
  `index.html` et `v2/index.html` (empreintes).

## 2026-10-27 — Banc d'essai, évolution 9 : l'équipe d'un robot calculée à partir de son barème

Un robot va à son débit, mais le travail autour de sa ligne (chargement,
montage, runner) se budgète par vol : son équipe gardait toujours l'effectif
saisi, même dans un service à effectif calculé.

- Dans un service de robots (une annexe où ne travaillent que des robots,
  comme le Robot sous le Montage) à effectif calculé, avec des heures par vol
  à son barème **propre**, l'équipe du robot prend ses personnes avec la
  formule d'une équipe à la main, au moins `personnesMin` ; le résultat va dans
  `effectifs`. Calculé, il n'est plus « à l'arrêt, pas assez de monde ». Sa
  ligne va toujours à son débit. Ailleurs, il se calcule s'il le demande
  (« Calculé d'après le barème »).
- Sans ces heures (le barème repris du service dont il dépend ne compte pas),
  hors d'un service de robots sans le demander, à effectif « Constant
  (saisi) », ou dans un service constant ou imposé : l'effectif saisi, comme
  avant. Sans vol ce jour-là : 0 personne (correction 10), y compris quand sa
  compagnie ne vole pas.
- Correction 10, suite : une équipe calculée à 0 personne sans travail (robot
  ou à la main) n'attend plus de renfort quand les renforts sont actifs ; sa
  commande se fait en temps nul, au lieu d'un lot impossible.
- Chaque journée part de l'effectif saisi d'un robot que le calcul avait
  fait : la valeur d'un autre jour ne vaut pas saisie.
- Dans la page : le choix « Effectif » de la fiche d'un robot (comme le
  service, calculé d'après le barème, constant) ; ses heures par vol dans
  Barème et dans le classeur du barème ; « Heures de travail » montre ses
  heures par vol quand il est calculé, son débit sinon.
- Sans heures par vol au barème propre d'un service de robots, ni demande sur
  un robot, rien ne change : les journées enregistrées non plus (le rejeu du
  corpus des tests, champ par champ) ; en v2, rien ne change.
- Fichiers : `moteur/production.js`, `moteur/journee.js`, `ateliers.js`,
  `sim.js`, `echanges.js` et `reglages.js` (copiés dans `v2/`),
  `docs/BANC_ESSAI.md` (§ 10, nouveau), `docs/MODELE_ATELIERS.md`,
  `docs/CAHIER_DES_CHARGES.md` (E18, M18), `README.md`,
  `tests/robot-calcule.test.cjs` et `tests/robot-calcule-browser.cjs`
  (nouveaux), `index.html` et `v2/index.html` (empreintes).

## 2026-10-27 — Banc d'essai, correction 10 : une équipe sans aucun vol ce jour-là n'a personne

Dans un service à effectif calculé, la règle « des commandes sans minutes
(barème à renseigner) : quelqu'un est là, en temps nul » donnait aussi une
personne à une équipe dont aucune commande ne vole ce jour-là (une commande
ajoutée à la main, l'armement d'une compagnie qui ne vole pas), même quand le
barème a des minutes.

- La personne en temps nul ne vient plus que si une commande de l'équipe vole
  ce jour-là sans minutes au barème. Sans aucun vol, l'effectif calculé vaut 0,
  et ses commandes sans vol se font en temps nul : rien d'impossible, l'équipe
  en aval est servie, les indicateurs de la journée ne bougent pas.
- Une équipe à effectif fixe garde son effectif saisi ; les journées où chaque
  équipe a des vols ne changent pas.
- Fichiers : `moteur/production.js`, `docs/BANC_ESSAI.md` (§ 1), `README.md`,
  `tests/equipe-sans-vol.test.cjs` (nouveau), `index.html` (empreinte).

## 2026-10-26 — Configuration Claude Code : pas de documents de planification dans le dépôt

- `.claude/rules/simms.md` : pas de documents de planification (PRD,
  architecture, system_design…) dans le dépôt ; le plan reste dans la session
  ou dans le corps du commit.
- `development-workflow.md` ne demande plus de les générer avant de coder.
- Ni le code ni les tests ne changent.

## 2026-10-26 — Configuration Claude Code : les règles SIMMS

La sélection ECC (licence MIT, `.claude/ECC-LICENSE`) est arrivée et a été
adaptée au dépôt dans les commits « Ajout d’une sélection ECC » puis
« Adaptation de la sélection ECC à SIMMS » (parties 1 à 5) : skills
`search-first`, `tdd-workflow`, `verification-loop`, `ecc-security-review`,
`coding-standards`, agents `planner` et `code-reviewer`, règles
`.claude/rules/ecc/common/`. Ce commit y ajoute les règles propres au dépôt.

- `.claude/rules/simms.md` (nouveau) : les règles du dépôt, qui l'emportent
  sur celles d'ECC — aucune donnée réelle, les fichiers refusés par
  `.gitignore` jamais committés, la non-régression, le moteur à événements
  (pas de règle d'immutabilité dans `moteur/`), pas de découpage ni de
  dépendance sans demande, un commit par partie sans commit d'étape, le
  skill `verification-loop` avant chaque commit et l'agent `code-reviewer`
  pour une partie qui touche le moteur.
- `tdd-workflow` : plus de commit d'étape (« Git Checkpoints » retiré) ;
  l'étape 8 met le résumé échec / réussite dans le corps du commit, jamais
  dans un fichier.
- `code-review.md` : la relecture est facultative, comme dans `agents.md` ;
  `agents.md` ne demande plus d'exécuter les tâches en parallèle.
- `patterns.md` et `performance.md` supprimés ; `security.md` réduit à
  quatre règles : aucune donnée réelle, pas de secret, fichiers importés
  validés, texte importé échappé avant l'affichage.
- Ni le code ni les tests ne changent.

## 2026-10-26 — Banc d'essai, correction 11 : une période en handling 24 h/24, pas de second retour « J+1 »

Constat sur 61 journées réelles (handling 24 h/24, escales saisies pour toutes
ses compagnies, retours « J+1 ») : le premier jour était celui de
`simuler-journee`, les 60 suivants lavaient de 18 à 69 vols de trop par jour,
tous « (J-1) » ; en septembre, le sale restant le soir passait en moyenne de
1 700 à 66 000 unités, et la nuit de plonge s'ouvrait 30 fois au lieu de 2.

- Cause : en période, le moteur retirait des départs de la veille ceux dont
  l'**identifiant** était déchargé le jour même. Un vol de la veille qui ne
  vole pas le jour même (un numéro qui change, fréquent en long-courrier)
  revenait en « J+1 », alors que son avion avait été déchargé et son sale
  rendu.
- Désormais, un départ de la veille ne revient en « J+1 » que si aucun
  handling 24 h/24 ne décharge son avion, jugé d'après le vol de la veille
  lui-même : un handling 24 h/24 charge sa compagnie, et le vol a une ETA ou
  sa compagnie une escale. C'est la règle d'une journée seule, appliquée à la
  veille. Une compagnie sans déchargement (ni escale ni ETA, ou hors de la
  liste du handling) garde la règle « J+1 ». Sans handling 24 h/24, ou sans
  période (une journée seule), rien ne change ; l'option `volsVeille` de
  l'outil d'une journée reste « les départs réels de la veille ».
- Fichiers : `moteur/production.js` (v1 ; `v2/moteur/production.js` n'est pas
  touché), `docs/BANC_ESSAI.md` (§ 9), `README.md`,
  `tests/periode-handling24.test.cjs` (nouveau), `index.html` (empreinte).

## 2026-10-22 — Banc d'essai, évolution 10 (e) : l'export des résultats d'une période

- Quand une période a été simulée et qu'elle est à jour, **« Exporter les
  résultats »** propose « La période, en Excel » ; « La journée affichée, en
  JSON » reste. À relancer, le choix de la période attend le nouveau calcul ;
  sans période, le bouton exporte la journée, comme avant. La page Période a
  aussi « Exporter la période (Excel) ».
- **Un seul code d'écriture** pour la page et l'outil : `periodeVersClasseur`
  (`echanges.js`, partagé, copié dans `v2/` sans rien y changer d'autre) et
  `tableur.js`. `node outils/simuler-periode.cjs … --xlsx periode.xlsx` écrit
  le même classeur.
- Huit feuilles : Lisez-moi (la période, la sauvegarde, les réglages, la date
  du calcul, les définitions, l'avertissement de prototype), Période (jour de
  travail × service, les mesures du bilan, totaux et moyennes par mois et sur
  la période), Équipes, Compagnies, Lots, Vols, Plonge, Jours. De vraies dates
  Excel (jour, jour et heure, la veille comprise), une ligne d'en-tête, des
  filtres, les premières colonnes figées. Décrites dans
  `docs/FORMATS_EXCEL.md`, § 4.
- Fichiers : `echanges.js` et `v2/echanges.js`, `outils/simuler-periode.cjs`
  (`--xlsx`), `sim.js` (le choix d'« Exporter les résultats »),
  `periode-vue.js`, `periode.css`, `index.html`, `v2/index.html`
  (empreinte), `docs/FORMATS_EXCEL.md` (§ 4), `docs/BANC_ESSAI.md` (§ 9),
  `docs/CAHIER_DES_CHARGES.md` (M11), `README.md`,
  `tests/periode-export.test.cjs` (nouveau), `tests/simuler-periode.test.cjs`,
  `tests/periode-browser.cjs`.

## 2026-10-22 — Banc d'essai, évolution 10 (d) : la période dans la page

- Avec un programme daté, **un bandeau en tête de chaque page** : la journée
  de vols affichée (un sélecteur, ‹ ›), où en est la période, et **« Simuler
  la période »**. Les vues d'une journée montrent la journée choisie (la
  première à l'import) ; « Programme des vols » le rappelle.
- Le calcul joue **une journée par étape** et rend la main entre deux : la
  page reste vivante, la progression se lit (« Journée 12 sur 61 »),
  **Annuler** l'arrête. Le calcul est celui du moteur (`moteur/periode.js`) :
  le bilan de la page est celui de l'outil.
- **« À relancer »** : la période ne se recalcule pas à chaque frappe. Une
  équipe, le barème, les liens, le plan, le délai de chargement, le décalage
  ou d'autres vols importés la marquent à relancer (les compteurs de version
  des éditeurs, le programme, le délai et le décalage forment sa signature).
- **Le sale de la veille** : tant que la période est calculée et à jour, la
  journée affichée part de ce que la veille lui laisse dans la période, au
  champ près (`OrlyPeriode.jouerAvecEntree`, partagé avec le calcul de la
  période) ; sinon, du sale de la veille saisi, comme avant.
- **Résultats › Période** (une page qui ne se montre qu'avec un programme
  daté) : le tableau jour de travail × service, une mesure à la fois
  (personnes, besoin exact, heures sup, commandes en retard, retard max,
  homme-heures), les totaux et moyennes par mois et sur la période, les jours
  incomplets marqués ; un clic sur un jour ouvre sa journée de vols ; ▸ déplie
  le détail par équipe et par compagnie.
- **Sans programme daté, rien de nouveau ne se montre** ; la journée se
  calcule comme avant. La comparaison A/B reste à la journée.
- `onglets.js` : une page peut être conditionnelle (`si`, `conditions`,
  `montree`) ; la page ouverte qui ne se montre plus cède la place à la
  première de sa partie. La limite de huit pages par partie ne compte pas la
  page conditionnelle ; les tests navigateur qui parcourent le menu (coquille,
  focus, défilement, données intactes) parcourent les pages qui se montrent.
- Fichiers : `periode-vue.js` et `periode.css` (nouveaux, v1), `sim.js`,
  `ateliers.js` (la journée d'une période à jour), `moteur/periode.js`
  (`jouerAvecEntree`), `onglets.js`, `index.html`, `docs/BANC_ESSAI.md` (§ 9,
  « La page »), `docs/CAHIER_DES_CHARGES.md` (M9, M11), `README.md`,
  `tests/periode-browser.cjs` (nouveau), `tests/periode.test.cjs`,
  `tests/onglets.test.cjs`, `tests/coquille-browser.cjs`,
  `tests/focus-browser.cjs`, `tests/defilement-browser.cjs`,
  `tests/donnees-intactes-browser.cjs`.

## 2026-10-22 — Banc d'essai, évolution 10 (c) : l'outil `outils/simuler-periode.cjs`

- `node outils/simuler-periode.cjs sauvegarde.json vols-dates.csv|vols-dates.xlsx
  [options.json] > periode.json`, avec les mêmes options que
  `simuler-journee` : la période (début, fin, jours, jours sans vol, jours de
  travail incomplets, options), le bilan, et chaque journée avec son résultat
  complet et les options qui la font rejouer seule par `simuler-journee`, au
  champ près. `--sans-detail` omet les journées. Le JSON s'écrit journée par
  journée ; un jour sans vol et le temps de calcul vont sur la sortie
  d'erreur. Le classeur de la période (`--xlsx`) arrive avec l'export de la
  page (partie e).
- Fichiers : `outils/simuler-periode.cjs` (nouveau), `outils/simuler-journee.cjs`
  (son lecteur de JSON, partagé), `docs/BANC_ESSAI.md` (§ 9), `README.md`,
  `tests/simuler-periode.test.cjs`.

## 2026-10-22 — Banc d'essai, évolution 10 (b) : le calcul d'une période, dans le moteur

Rien ne passait d'un jour au suivant, sauf le sale de la veille saisi à la main
; le banc enchaînait les journées hors du site.

- `moteur/periode.js` joue un programme daté jour après jour, du premier au
  dernier jour, chaque jour avec ses seuls vols et les mêmes réglages, par le
  chemin de calcul d'une journée. Passent au lendemain : le sale non lavé
  (`saleFinal` → `saleInitial`), le stock propre si la boucle du matériel est
  active, et, en « J+1 », les départs réels de la veille (le moteur les reçoit
  par `departsVeille`, l'outil d'une journée par l'option `volsVeille` ;
  absents, rien ne change). Rien d'autre ne passe pour l'instant.
- Chaque journée de la période est celle de `outils/simuler-journee.cjs` avec
  ce que la veille lui laisse, champ par champ : elle porte les options qui la
  rejouent seule.
- Le bilan par jour de travail (chaque équipe au jour des vols + son `jour`),
  par service, par équipe et par compagnie : personnes, besoin exact,
  homme-minutes, heures sup, renforts, retards, handling, plonge,
  encadrement ; un lot de plusieurs compagnies au prorata des minutes du
  barème × vols. Les jours incomplets sont marqués et sortent des totaux et des
  moyennes, par mois et sur la période.
- Sans programme daté, tout reste comme avant.
- Fichiers : `moteur/periode.js`, `moteur/production.js`, `moteur/journee.js`,
  `index.html` et `v2/index.html` (empreintes), `docs/BANC_ESSAI.md` (§ 9),
  `docs/CAHIER_DES_CHARGES.md` (M9, M11), `README.md`,
  `tests/periode.test.cjs`.

## 2026-10-22 — Banc d'essai, évolution 10 (a) : le programme de vols daté, import et export

Le programme de vols n'avait pas de date : deux mois de vols importés d'un coup
tombaient tous dans la même journée.

- Une colonne facultative `date` dans le programme : en CSV, en feuille unique
  avec `sens`, et dans les feuilles « Départs » et « Retours » ; `AAAA-MM-JJ`,
  `JJ/MM/AAAA` ou une date Excel (la convention du calage de la version 2,
  reprise sans la modifier). La date d'un départ est celle de son
  `heure_std`, d'un retour celle de son `heure_sta` ; `heure_eta` garde sa
  règle.
- Sans colonne date, une seule journée, exactement comme aujourd'hui. Des
  lignes datées et d'autres non, ou une date illisible : rien n'est importé,
  le message nomme la ligne.
- Le rapport d'import décrit la période (premier et dernier jour, nombre de
  jours, vols par jour) et signale un jour sans vol au milieu, sans bloquer.
  « Exporter les vols (Excel) » écrit la date en première colonne, en vraie
  date Excel ; exporté puis réimporté, le programme est le même. « Modèle CSV
  daté » : deux jours fictifs.
- `tableur.js` écrit de vraies dates Excel (date, ou date et heure), des
  filtres d'en-tête et des colonnes figées, seulement quand une feuille les
  demande : les classeurs d'avant sont les mêmes octet pour octet.
- `moteur/periode.js`, nouveau : le programme daté et sa période (la suite de
  l'évolution y met le calcul). `outils/simuler-journee.cjs` refuse un
  fichier daté sur plusieurs jours.
- Fichiers : `ui-model.js` et `v2/ui-model.js`, `tableur.js` et
  `v2/tableur.js`, `echanges.js` et `v2/echanges.js` (identiques deux à deux,
  la version 2 sans changement de comportement), `moteur/periode.js`,
  `moteur/journee.js`, `outils/simuler-journee.cjs`, `sim.js`, `index.html`
  et `v2/index.html` (empreintes), `docs/BANC_ESSAI.md` (§ 9),
  `docs/FORMATS_EXCEL.md`, `README.md`, `tests/programme-date.test.cjs`,
  `tests/programme-date-browser.cjs`.

## 2026-10-21 — Banc d'essai, évolution 8 (d) : handling 24 h/24, des durées par type de véhicule

En VL, un réajustement d'armoire ne prend pas le temps d'un chargement
complet.

- Deux réglages par compagnie (« * » : les autres), `dureesVL` et
  `dechargementVL` : charger et décharger un avion servi en VL. Sans eux,
  les durées de la compagnie (`durees`, `dechargement`). La limite, l'escale
  courte, l'échéance des commandes et le plan des chauffeurs suivent ces
  durées.
- Dans la fiche : les colonnes « Charger en VL » et « Décharger en VL », dès
  qu'une compagnie part en VL. Excel : « Minutes par vol en VL » et
  « Déchargement en VL (min) ». Banc : `equipes`.
- Sans ces réglages, la journée est la même qu'avant.
- Fichiers : `moteur/production.js`, `ateliers.js`, `echanges.js` et
  `v2/echanges.js` (identiques), `index.html` et `v2/index.html`
  (empreintes), `docs/BANC_ESSAI.md`, `docs/FORMATS_EXCEL.md`, `README.md`,
  `tests/handling-vagues.test.cjs`, `tests/handling-vagues-browser.cjs`,
  `tests/non-regression.test.cjs` (réglées sans le mode 24 h/24 : la même
  journée).

## 2026-10-21 — Banc d'essai, évolution 8 (c) : handling 24 h/24, l'échange sur le même avion, par compagnie

Les compagnies qui n'emportent que des repas équipage font un réajustement
d'armoire : chaque avion est déchargé puis chargé dans la même visite, même
avec une escale longue.

- Une liste par handling, `echange` : chaque avion de ces compagnies est
  déchargé puis chargé dans la même visite, quelle que soit son escale, sans
  tournée de déchargement à part, ni dans la journée ni dans le plan des
  chauffeurs. Le chargement est fini au plus tard à départ −
  `margeEscaleCourte`. Avec plusieurs vols par tournée : pour chaque avion,
  décharger puis charger, puis passer au suivant.
- Dans la fiche : la case « Échange » de chaque compagnie. Excel : la colonne
  « Échange sur l’avion » (`oui`), écrite seulement si un handling a cette
  liste. Banc : `equipes`.
- Sans cette liste, la journée est la même qu'avant.
- Fichiers : `moteur/production.js`, `ateliers.js`, `echanges.js` et
  `v2/echanges.js` (identiques), `index.html` et `v2/index.html`
  (empreintes), `docs/BANC_ESSAI.md`, `docs/FORMATS_EXCEL.md`, `README.md`,
  `tests/handling-vagues.test.cjs`, `tests/handling-vagues-browser.cjs`,
  `tests/non-regression.test.cjs` (réglée sans le mode 24 h/24 : la même
  journée).

## 2026-10-21 — Banc d'essai, évolution 8 (b) : handling 24 h/24, plusieurs vols par tournée, y compris dans le plan des chauffeurs

Sur 61 journées réelles, le plan des chauffeurs comptait une tournée par vol :
10 à 12 chauffeurs de VL par jour au lieu de 2 à 3, et la flotte de VL
saturée. Dans l'unité, les vols courts partent par vagues.

- Une tournée sert une vague : des départs de la même compagnie et du même
  véhicule, dans l'ordre des départs, jusqu'à `volsCamion` en gros camion
  (repris) et `volsVL` en VL (nouveau, par compagnie ; sans valeur, comme en
  gros camion). Elle part quand ses vols sont prêts et les sert l'un après
  l'autre (`entreAvions`) ; en échange, avion par avion : décharger, charger.
  Chaque vol est chargé avant sa limite ; un vol qui ne tiendrait pas part
  dans une autre tournée. La préparation au quai et le vidage se comptent une
  fois, plus `quaiParVol` (nouveau, par compagnie, 0 par défaut) au quai de
  départ par vol de plus. On ne groupe que si les minutes-chauffeur ne
  montent pas. Un avion déchargé à part l'est avant que la vague parte.
- Le plan des chauffeurs (§ 4) part de ces vagues : tâches, placement,
  vacations, vérification et borne basse comptent une vague comme une seule
  tournée ; une vague n'est pas plus longue que ce qu'une vacation mène entre
  deux pauses. La journée jouée suit les vagues du plan, à son heure ; un vol
  pas encore prêt est attendu tant que les autres restent à l'heure.
- Dans la fiche : les colonnes « Vols / VL » (dès qu'une compagnie part en
  VL) et « Quai / vol en plus » (dès qu'une tournée peut servir plusieurs
  vols) ; le bilan des tournées compte celles qui servent plusieurs vols.
  Excel : les colonnes « Vols par VL » et « Quai par vol en plus (min) ».
  Banc : `equipes`.
- Sans ces réglages (1 vol par tournée), la journée et le plan sont ceux
  d'avant. Un handling qui avait déjà `volsCamion` ou `volsParCamion` au-dessus
  de 1 voit maintenant son plan regrouper ces vols, et la journée jouée sans
  plan suivre les règles des vagues : préparation au quai une fois, chaque
  vol à l'heure, pas de groupe plus cher.
- Fichiers : `moteur/production.js`, `ateliers.js`, `echanges.js` et
  `v2/echanges.js` (identiques), `index.html` et `v2/index.html`
  (empreintes), `docs/BANC_ESSAI.md`, `docs/FORMATS_EXCEL.md`, `README.md`,
  `tests/handling-vagues.test.cjs`, `tests/handling-vagues-browser.cjs`,
  `tests/non-regression.test.cjs` (réglé sans le mode 24 h/24 : la même
  journée).

## 2026-10-21 — Banc d'essai, évolution 8 (a) : handling 24 h/24, le véhicule selon l'heure de départ

Une compagnie servie en VL l'est toute la journée (liste `vl`) ; dans l'unité,
certaines partent en gros camion le matin et en VL l'après-midi.

- Un réglage par compagnie, `vlDes` (`{ "SUD": "10:00" }`) : ses départs à
  partir de cette heure (sur l'horloge) partent en VL, ceux d'avant en gros
  camion. Chaque départ prend les chauffeurs, la flotte et le plan des
  chauffeurs de son véhicule. La liste `vl` garde son sens : VL toute la
  journée.
- Dans la fiche du handling 24 h/24 : le véhicule de chaque compagnie,
  « gros camion », « VL » ou « VL à partir de » et son heure. Excel : la
  colonne « VL à partir de » de la feuille Handling, écrite seulement si un
  handling a ce réglage. Banc : `equipes`.
- Sans ce réglage, la journée est la même qu'avant.
- Fichiers : `moteur/production.js`, `ateliers.js`, `ateliers.css` et
  `v2/ateliers.css` (identiques), `echanges.js` et `v2/echanges.js`
  (identiques), `index.html` et `v2/index.html` (empreintes),
  `docs/BANC_ESSAI.md`, `docs/FORMATS_EXCEL.md`, `README.md`,
  `tests/handling-vagues.test.cjs`, `tests/handling-vagues-browser.cjs`,
  `tests/non-regression.test.cjs` (réglé sans le mode 24 h/24 : la même
  journée).

## 2026-10-20 — Banc d'essai, correction 9 : plonge en heures sup, seules les personnes des tunnels qui finissent un vol restent

Depuis la correction 7, les heures sup de la plonge viennent de l'équipe qui
finit, après sa présence, les vols déjà dans un tunnel ; mais `heuresSup`
valait pour toute l'équipe : quand un seul tunnel sur trois finissait un vol,
les 9 personnes comptaient, alors que seules les 3 de ce tunnel restaient
(9,6 h par jour au lieu de 4,8 h sur 61 journées réelles).

- Un nouveau champ par équipe, `heuresSupPersonnes`, en minutes × personnes.
  D'une plonge à tunnels : la somme, sur ses tunnels qui finissent un vol
  après la fin de sa présence, de (fin de ce vol − fin de présence) ×
  personnes du tunnel ; les autres personnes partent à la fin de leur
  présence. Une plonge sans liste de tunnels compte toutes ses personnes.
  Toute autre équipe : `heuresSup` × `personnes`. `heuresSup`, par personne,
  reste l'heure de départ de l'équipe.
- La Synthèse et le récap des cases (Excel, colonne « Heures sup (h ×
  pers.) », seulement quand il y en a) comptent avec lui.
- Sans l'option des heures sup, il vaut 0 partout.
- Fichiers : `moteur/production.js`, `sim.js`, `echanges.js` et
  `v2/echanges.js` (identiques), `index.html` et `v2/index.html`
  (empreintes), `docs/BANC_ESSAI.md`, `README.md`,
  `tests/heures-sup-personnes.test.cjs`, `tests/heures-sup-personnes-browser.cjs`,
  `tests/non-regression.test.cjs` (le champ nouveau, déclaré).

## 2026-10-20 — Banc d'essai, correction 6 : l'option « ordre souple », un lot prêt n'attend pas un lot en retard

Une équipe faisait ses lots strictement dans l'ordre de sa liste : si un lot
attendait son amont, les suivants attendaient aussi, même prêts. Une équipe de
contrôle de 27 lots attendait 790 min son premier lot et n'atteignait jamais
les derniers.

- Une option `ordreSouple`, règle de calcul rangée dans `ory-modele-v1`,
  désactivée par défaut, modifiable équipe par équipe (`ordreSouple` : true
  ou false, dans `ory-ateliers-v1`). Avec elle, quand le lot suivant n'est pas
  prêt, l'équipe prend le premier lot prêt de sa liste, puis revient aux
  autres ; aucun prêt, elle attend le premier qui le devient. L'ordre de la
  liste reste la priorité entre lots prêts ; les commandes réunies par « + »
  restent ensemble.
- Dans la page : *Réglages de la simulation › Ordre des lots*, et « Ordre de
  ses lots » dans la fiche d'une équipe. Excel : la colonne « Ordre des
  lots ». Banc : `options.ordreSouple`.
- Désactivée, la journée est la même qu'avant.
- Fichiers : `moteur/production.js`, `moteur/journee.js`, `reglages.js` et
  `v2/reglages.js` (identiques), `ateliers.js`, `sim.js`, `echanges.js` et
  `v2/echanges.js` (identiques), `index.html` et `v2/index.html`
  (empreintes), `docs/BANC_ESSAI.md`, `docs/FORMATS_EXCEL.md`, `README.md`,
  `tests/ordre-souple.test.cjs`, `tests/ordre-souple-browser.cjs`,
  `tests/non-regression.test.cjs` (réglée mais désactivée, et l'ordre strict
  réglé pour chaque équipe : la même journée).

## 2026-10-20 — Banc d'essai, correction 5 : une mise à disposition fermée ne bloque pas une équipe déjà servie

Un lot qui commençait pendant qu'une mise à disposition à heures fixes était
fermée (magasin 07:00–18:00) attendait sa réouverture : un robot qui finissait
un lot à 19:14 attendait le lendemain 07:00 pour lancer le suivant.

- Une équipe prend ses fournitures en début de poste, ou dès que la mise à
  disposition ouvre : celle-ci ne fait attendre que son premier lot qui en a
  besoin, et seulement si elle n'a pas encore ouvert depuis le début de son
  poste. Une fois servie, ses fermetures ne la bloquent plus.
- Une journée où rien ne commence pendant une fermeture ne change pas.
- Fichiers : `moteur/production.js`, `index.html` (empreintes),
  `docs/BANC_ESSAI.md` (§ 8, nouveau), `docs/MODELE_ATELIERS.md`, `README.md`,
  `tests/mise-a-disposition-servie.test.cjs`.

## 2026-10-20 — Banc d'essai, correction 4 : en heures sup, on ne paie personne à attendre

En heures sup, une équipe dont le lot suivant n'était pas prêt restait à
attendre son amont ou l'ouverture d'une mise à disposition, et cette attente
comptait en heures sup : sur 61 journées réelles, 89 % des heures sup simulées
étaient de l'attente.

- Passé la fin de sa présence, une équipe à la main ou un robot finit le lot
  commencé, puis n'enchaîne que les lots déjà prêts (amont livré, mise à
  disposition ouverte, matériel propre, ligne du robot libre, assez de monde) ;
  dès qu'elle devrait attendre, elle part et les lots restants sont hors
  poste. Pendant la présence, l'attente reste normale, jusqu'à sa fin.
  `heuresSup` ne compte que du travail.
- Un renfort en heures sup (`versHeuresSup`) reste tant que l'équipe aidée
  travaille, part dès qu'elle attend, et ne va plus aider une autre équipe.
- La plonge suit la correction 7 ; le handling ne change pas. Sans heures
  sup, rien ne change.
- Dans la page, l'aide des heures supplémentaires (Réglages de la simulation)
  dit la règle, et celle de la plonge (correction 7).
- Fichiers : `moteur/production.js`, `sim.js`, `index.html` (empreintes),
  `docs/BANC_ESSAI.md`, `README.md`, `tests/heures-sup-sans-attente.test.cjs`,
  `tests/heures-sup.test.cjs` (le montage de l'unité de référence au débit
  attendait du matériel propre en heures sup : il part à la fin de sa
  présence).

## 2026-10-20 — Banc d'essai, correction 8 : la plonge de nuit « absorbable » juge l'équipe du matin seule

Sur 61 journées réelles, à 90 min par vol, la nuit s'ouvrait 38 fois, chaque
fois avec un dépassement de 0 : seule, l'équipe du matin aurait lavé le retard
et ses propres retours avant la fin de sa présence. Elle « n'absorbait pas »
seulement parce qu'au rejeu l'équipe de l'après-midi, arrivée avant son départ,
prenait sur ses tunnels libres une partie de ses retours.

- L'équipe désignée absorbe le retard si, seule (comme dans le calcul du
  dépassement), elle lave avant la fin de sa présence et sans heures sup le
  retard, présent dès le début de la journée, et ses propres retours (ceux de
  la journée jouée sans la nuit, à leur heure) : si et seulement si son
  dépassement vaut 0. La journée n'est plus rejouée avec le retard : elle se
  joue deux fois au plus pour une plonge sur le retard, au lieu de trois.
- Sans retard, la nuit reste fermée ; sans équipe pour absorber, ou si
  l'équipe désignée est fermée, elle s'ouvre dès qu'il y a un retard.
  `conditionSale` garde ses champs ; la fiche ne dit plus « une autre équipe
  reprend une partie de son travail ».
- Fichiers : `moteur/production.js`, `ateliers.js`, `index.html`
  (empreintes), `docs/BANC_ESSAI.md`, `README.md`,
  `tests/plonge-absorbable-seule.test.cjs`, `tests/plonge-absorbable-browser.cjs`
  (le bilan ; le soir désigné, jugé seul, n'absorbe plus le retard).

## 2026-10-20 — Banc d'essai, correction 7 : une plonge en heures sup finit le vol en cours, n'en commence pas d'autre

En heures sup, une plonge lavait tout ce qui l'attendait à la fin de sa
présence. Rejouée avec une équipe de nuit et 90 min par vol, l'équipe de
l'après-midi commençait encore un vol à 03:00 et la nuit continuait jusqu'à
10:45 ; comme le retard se mesure après ces heures sup, elles avalaient le
travail de la nuit.

- Une équipe de lavage, passé la fin de sa présence : par vol, elle finit les
  vols déjà dans un tunnel (jusqu'au plafond des heures sup) et n'en commence
  aucun autre ; ce qui attend va à la plonge suivante, sinon au sale de fin de
  journée (`saleFinal`), donc au retard. Au débit, elle s'arrête à la fin de sa
  présence (sa `finPoste` aussi). Ses `heuresSup` : la fin du dernier vol
  commencé moins la fin de sa présence.
- Les autres équipes ne changent pas ; sans l'option des heures sup, rien ne
  change.
- Fichiers : `moteur/production.js`, `index.html` (empreintes),
  `docs/BANC_ESSAI.md`, `README.md`, `tests/plonge-heures-sup.test.cjs`,
  `tests/heures-sup.test.cjs` (la plonge au débit), `tests/plonge-absorbable.test.cjs`
  (le matin ne commence plus un vol à la fin de sa présence).

## 2026-10-20 — Banc d'essai, correction 2 (suite) : le robot de son propre service se coche

Avec la correction 2, son propre service était coché et grisé même quand il a
un robot ou un handling 24 h/24 : on ne pouvait plus ouvrir aux renforts les
machines de son propre service depuis la page.

- Réglages de la simulation › Renforts : quand son service (ou une annexe) a
  un robot ou un handling 24 h/24, deux cases — « … · à la main », cochée et
  grisée (ses équipes à la main sont toujours aidées), et « … · robot »,
  décochée par défaut. Cochée, la liste nomme le service et ses machines
  reçoivent aussi des renforts ; décochée, plus rien n'est enregistré.
- Le moteur ne change pas. Une sauvegarde qui nommait le service lui-même se
  relit sans changement (sa case robot y est cochée).
- Fichiers : `sim.js`, `index.html` (empreintes), `docs/BANC_ESSAI.md`,
  `tests/renforts-browser.cjs`.

## 2026-10-20 — Banc d'essai, correction 3 : la plonge de nuit ne s'ouvre que si le matin ne peut pas absorber le retard

La plonge conditionnelle (6/7) : avec la condition « sale », le shift de nuit
s'ouvrait dès qu'il restait du sale à son heure. Dans l'unité, il ne s'ouvre
que si l'équipe du matin du lendemain ne pourrait pas laver ce retard en plus
de son propre travail.

- Une nouvelle règle pour une équipe de lavage :
  `condition: { mesure: 'absorbable', equipe }` (`equipe` : l'équipe qui doit
  absorber ; par défaut, la plonge du service qui commence le plus tôt dans la
  journée). La condition « sale » reste ; une équipe porte l'une ou l'autre.
- Le moteur joue la journée sans le shift : le sale non lavé à la fin est le
  retard. Il la rejoue, toujours sans lui, avec ce retard pour sale de la
  veille : si l'équipe désignée a le retard propre et lave ses propres retours
  (ceux de la journée sans le retard) avant la fin de sa présence, sans heures
  sup, le shift reste fermé et le retard passe au lendemain ; sinon il s'ouvre.
  Hypothèse : le matin du lendemain ressemble à celui du jour.
- `conditionSale` rend la mesure (`mesure`, aussi pour la règle du sale), le
  retard en vols et en unités, si l'équipe désignée l'absorbe et, sinon, de
  combien de minutes elle dépasserait sa présence.
- Dans la page : la fiche de la plonge choisit la règle et l'équipe, et dit ce
  qu'elle a décidé ce jour. Dans Excel : `retard non absorbé (par …)`.
- Fichiers : `moteur/production.js`, `ateliers.js`, `echanges.js` et
  `v2/echanges.js` (identiques), `index.html` et `v2/index.html` (empreintes),
  `docs/BANC_ESSAI.md`, `docs/FORMATS_EXCEL.md`, `README.md` (la table des
  tests, avec ceux de la correction 1 qui y manquaient),
  `tests/plonge-absorbable.test.cjs`, `tests/plonge-absorbable-browser.cjs`,
  `tests/plonge-nuit.test.cjs` (la mesure dans `conditionSale`).

## 2026-10-20 — Banc d'essai, correction 2 : un service aide toujours son propre service

Les renforts (5/7) : une liste de polyvalence saisie remplaçait le défaut, et
le service lui-même n'y figurait que s'il était coché. En saisissant « MONTAGE
aide PRÉPA », on supprimait sans le voir l'entraide à l'intérieur du MONTAGE.

- Un service aide **toujours** son propre service et ses annexes (leurs
  équipes à la main) ; la liste saisie **ajoute** d'autres services, robots et
  handling 24 h/24 compris. Une liste vide vaut le défaut.
- Dans la page (Réglages de la simulation › Renforts) : son propre service est
  coché et grisé, comme une annexe sans robot ni handling ; la liste
  n'enregistre que les autres.
- Une sauvegarde qui avait coché le service lui-même se relit sans changement
  (son robot reste ouvert) ; la page garde ce choix quand on retouche la ligne.
- Fichiers : `moteur/production.js`, `sim.js`, `index.html` (empreintes),
  `docs/BANC_ESSAI.md`, `tests/renforts.test.cjs`, `tests/renforts-browser.cjs`.

## 2026-10-20 — Banc d'essai, correction 1 : une commande qui ne vole pas ce jour-là n'empêche plus la journée

Trouvé en rejouant des journées réelles : un jour sans aucun vol d'une
compagnie, la journée entière était refusée (« compagnie × classe inconnue :
XX/CREW ») dès qu'une équipe avait cette commande dans ses lots sans qu'elle
soit déclarée « ajoutée ».

- **Bien écrite, sans vol ce jour-là** : la commande est absente de la journée,
  écartée des lots avant de jouer ; l'équipe passe ce lot et fait les autres.
  Une information le dit (`commande-absente`, non bloquante).
- **Une compagnie qu'on ne voit nulle part ailleurs** (ni vols du jour, ni
  barème, ni commandes ajoutées, ni autre commande des lots) : un avertissement
  non bloquant, « compagnie jamais vue : XXX — faute de frappe ? »
  (`compagnie-inconnue`). La journée se calcule quand même.
- **Mal écrite** (cabine inconnue, forme fausse, catégorie non déclarée) : la
  journée reste refusée, comme avant.
- Même comportement dans la page et dans l'outil (un seul chemin de calcul).
- Fichiers : `moteur/production.js`, `unite.js` et `v2/unite.js` (identiques :
  l'information est un fait de la journée, pas un réglage à corriger),
  `index.html` et `v2/index.html` (empreintes), `docs/BANC_ESSAI.md`,
  `tests/commandes-sans-vol.test.cjs`, `tests/commandes-sans-vol-browser.cjs`,
  `tests/production.test.cjs` (le lot « ZZ/BC » : bien écrit, il est signalé ;
  mal écrit, « ZZ/BX », refusé).

## 2026-10-19 — Banc d'essai (7/7) : les SPML que chaque service prépare

Le travail SPML se compte par vol : un vol entre dans la commande X/SPML d'un
service s'il a au moins un SPML que ce service prépare. La cuisine et la cuisine
chaude ne préparent pas les SPML de l'économie. **Désactivé par défaut** : sans
le détail par cabine ni réglage, la journée est celle d'avant, champ par champ.

- **L'import** (v1, l'outil comme la page) : colonnes facultatives
  `nb_SPML_BC`, `nb_SPML_PC`, `nb_SPML_YC` ; si elles sont là et que `nb_SPML`
  est vide, il vaut leur somme ; `nb_SPML` seul se lit comme avant. La v2 les
  ignore (une option de l'import, que seule la v1 passe).
- **Le réglage** `spmlCabines` (`ory-ateliers-v1`) : pour un service, les
  cabines dont il prépare les SPML ; sans réglage, toutes. Un vol n'entre dans
  la commande X/SPML d'un service que s'il a un SPML de l'une d'elles ; un vol
  sans détail compte pour tous. Le barème reste par vol ; l'effectif calculé
  suit.
- **Dans la page** : *Réglages de la simulation › Repas spéciaux par cabine*,
  une case par cabine et par service. Excel : les trois colonnes dans
  « Départs », écrites seulement si un vol a le détail.
- Fichiers : `moteur/production.js`, `moteur/journee.js`, `ui-model.js` et
  `v2/ui-model.js` (identiques), `echanges.js` et `v2/echanges.js`
  (identiques), `ateliers.js` (validateur, heures affichées), `sim.js`
  (réglage), `index.html` et `v2/index.html` (empreintes),
  `docs/BANC_ESSAI.md`, `docs/FORMATS_EXCEL.md`, `README.md`,
  `tests/spml-cabines.test.cjs`, `tests/spml-cabines-browser.cjs`,
  `tests/non-regression.test.cjs`.

## 2026-10-19 — Banc d'essai (6/7) : une plonge qui ne vient que s'il reste du sale

Quand les retours de l'après-midi dépassent ce que la plonge du soir lave, un
shift de nuit s'ouvre pour absorber ce retard : une équipe de lavage ordinaire
qui ne travaille que certains jours. **Désactivé par défaut** : sans condition
ni sale de la veille, la journée est celle d'avant, champ par champ, avec
`saleFinal` en plus.

- **La condition** (`ory-ateliers-v1`, sur une équipe de lavage) :
  `condition: { mesure: 'sale', a, seuil }` — l'équipe ne vient que si, à
  l'heure `a` (par défaut son début), le sale en attente atteint `seuil` unités
  (1 par défaut, provisoire). La journée se joue d'abord sans elle pour mesurer,
  puis avec ou sans elle ; fermée, ses personnes ne viennent pas et ne comptent
  pas. Elle compte le jour où elle commence.
- **Le sale de la veille** (`materiel.saleInitial`) : la liste des vols non
  lavés la veille (chacun lavé à la durée de sa compagnie) ou un nombre
  d'unités (des vols « toutes compagnies » de la taille d'un vol moyen du
  jour), présent au début de la journée. `saleFinal` rend, à la fin de la
  journée, le sale non lavé vol par vol : le banc enchaîne les jours
  (`options.saleInitial`).
- **La sortie** : par plonge conditionnelle, `conditionSale` (ouverte, sale
  mesuré, lavé, reste à sa fin) ; dans sa fiche, le bilan du jour.
- **Dans la page** : la case, l'heure et le seuil dans la fiche de la plonge ;
  « Sale de la veille » dans les Réglages de la simulation. Excel : « sale ≥ 1 à
  22:00 » dans « Ne travaille que si » d'une plonge, « Sale de la veille (u) »
  dans « Matériel » (lus par la version 1 seulement).
- Fichiers : `moteur/production.js`, `moteur/journee.js` (`options.saleInitial`),
  `ateliers.js` (validateur, fiche, réglage), `echanges.js` et
  `v2/echanges.js` (identiques ; la v2 ne lit pas ces réglages),
  `index.html` et `v2/index.html` (empreintes), `docs/BANC_ESSAI.md`,
  `docs/FORMATS_EXCEL.md`, `README.md`, `tests/plonge-nuit.test.cjs`,
  `tests/plonge-nuit-browser.cjs`, `tests/non-regression.test.cjs`.

## 2026-10-19 — Banc d'essai (5/7) : les renforts

Une équipe qui a terminé tous ses lots avant la fin de sa présence ne reste
plus inactive : ses personnes vont renforcer une équipe encore au travail,
jusqu'à la fin de leur propre présence. **Désactivé par défaut** : décochés,
la journée est celle d'avant, champ par champ.

- **La règle** (`ory-modele-v1`) : `renforts: { actif, efficacite,
  efficaciteAutreService, delai, versHeuresSup }` — un renfort du même service
  compte pour 0,8 personne, d'un autre pour 0,6, commence après 10 min, ne
  reste en heures sup que si on le permet (valeurs provisoires, réglables).
  **Qui peut aider qui** (`ory-ateliers-v1`, `polyvalence`) : par service, la
  liste des services qu'il aide ; sans elle, son service et ses annexes, à la
  main seulement. Jamais une mise à disposition ; un robot ou le handling
  seulement si la matrice le dit. **Les postes de travail** d'une équipe
  (`personnesMax`, facultatif) bornent ce qu'elle reçoit.
- **Les règles** : seules prêtent les équipes qui ont fini leurs lots ; reçoit
  l'équipe qui risque de dépasser sa présence et dont les commandes partent le
  plus tôt (à égalité, le plus de travail restant). Le temps restant d'une
  tâche se recalcule quand l'effectif change ; vers un robot, un renfort compte
  pour le minimum ; vers le handling 24 h/24, c'est un chauffeur de plus. Ses
  pauses restent les siennes ; il repart à la fin de sa présence, ou va aider
  une autre équipe quand celle-ci a fini.
- **La sortie** : par équipe, les minutes-personne prêtées et reçues, vers qui
  et de qui, et celles passées en heures sup ; pour la journée, `renforts`
  (de, vers, minutes). La Synthèse a un tableau des renforts.
- **Dans la page** : *Réglages de la simulation › Renforts* (la case, les
  efficacités, le délai, les heures sup, la matrice) ; les postes de travail
  dans la fiche d'une équipe. Excel : une colonne « Postes de travail »,
  écrite seulement si une équipe en a.
- Fichiers : `moteur/production.js`, `moteur/journee.js` (la règle, la
  matrice et les familles d'annexes ; `options.renforts` pour le banc),
  `reglages.js` et `v2/reglages.js` (identiques), `echanges.js` et
  `v2/echanges.js` (identiques ; la v2 n'a pas de postes de travail),
  `ateliers.js` (validateur, fiche), `sim.js` (réglages, Synthèse),
  `index.html` et `v2/index.html` (empreintes), `docs/BANC_ESSAI.md`,
  `docs/FORMATS_EXCEL.md`, `README.md`, `tests/renforts.test.cjs`,
  `tests/renforts-browser.cjs`, `tests/non-regression.test.cjs`.

## 2026-10-19 — Banc d'essai (4/7) : le handling calcule ses chauffeurs au plus juste

Le nombre de chauffeurs d'un handling 24 h/24 ne se saisit plus forcément :
`chauffeurs.mode = 'calcules'` lui fait calculer le plus petit effectif qui sert
toutes les tournées à l'heure. Les créneaux saisis restent le mode par défaut.
**Désactivé par défaut** ; sans le mode 24 h/24, il ne compte pas.

- **Trois étapes** : le besoin (les tournées, leurs enchaînements et leur
  placement dans leurs fenêtres, pour que le moins de chauffeurs soient occupés
  en même temps, par type de véhicule, dans la limite de la flotte) ; les
  vacations (les tournées données à des chauffeurs en poste, chacune glissant
  dans sa fenêtre ; une vacation nouvelle seulement s'il le faut) ; la
  vérification (la journée jouée avec ce plan, une vacation de plus là où un
  vol manquerait de chauffeur, au plus `iterationsMax` fois ; un retard de
  production n'en ajoute pas). Journée circulaire ; vacations à la présence du
  régime, avec leurs pauses, prises entre deux tournées ; heures de début toutes
  les `pasDebut` minutes ou à des heures fixes (`debutsPossibles`) ; option
  `selonPreparation`. Déterministe, moins d'une seconde pour 200 vols.
- **La sortie** : le plan (vacations par véhicule et par heure de début), les
  chauffeurs par type, les heures payées, une borne basse (le pic, les heures,
  et les instants distants d'une présence) pour mesurer l'écart à l'optimum,
  l'occupation, les véhicules, les heures sup ; les pauses des chauffeurs.
- **Dans la page** : le mode, ses réglages et le plan, lisible comme des
  créneaux, dans la fiche du handling ; « Reprendre ce plan en créneaux
  saisis ». Excel : ces réglages n'ont pas de colonne, l'import les garde.
- Fichiers : `moteur/production.js`, `ateliers.js` (validateur, fiche),
  `echanges.js` et `v2/echanges.js` (identiques ; la v2 n'a pas ces réglages),
  `index.html` et `v2/index.html` (empreintes), `docs/BANC_ESSAI.md`,
  `docs/FORMATS_EXCEL.md`, `README.md`, `tests/chauffeurs-calcules.test.cjs`,
  `tests/chauffeurs-calcules-browser.cjs`, `tests/non-regression.test.cjs`.

## 2026-10-19 — Banc d'essai (3/7) : le handling 24 h/24, en tournées

Le handling travaille jour et nuit : il charge les départs et décharge les
avions arrivés. Une équipe de handling `handling24h` mène des **tournées** en
parallèle — préparation au quai, aller, un ou plusieurs chargements, un avion
arrivé à décharger, retour, vidage du sale au quai — au lieu de charger un vol
à la fois, strictement dans l'ordre des départs, à partir de 00:00 du jour J.
**Désactivé par défaut** : décoché, le handling est celui d'avant, champ par
champ.

- **Les avions** : l'avion d'un départ arrive à départ − escale (par
  compagnie), ou à l'heure_eta du programme (nouvelle colonne facultative de la
  feuille « Départs », lue par la v1 seulement). Une compagnie sans escale n'est
  pas déchargée : la règle des retours reste. Un avion se décharge avant d'être
  rechargé ; en escale courte, une même tournée décharge puis charge.
- **Les règles** : chargé avant départ − marge (60 min), pas plus tôt que
  `avance`, pas avant ses commandes ; l'échéance des commandes se déduit de la
  tournée ; la plus urgente d'abord, un vol pas prêt ne retient plus les
  suivants ; gros camions et VL comptés à part (flotte par type, chauffeurs par
  type de véhicule) ; une tournée peut partir la veille au soir ; un chauffeur
  finit sa tournée, en heures sup s'il le faut (§ 2). Le sale arrive à la
  plonge à la fin du vidage au quai, aux quantités du vol (ou de la ligne retour
  la plus proche).
- **La sortie** : les tournées (véhicule, chauffeurs, étapes, vols chargés et
  déchargés), les chauffeurs et leurs heures sup, le pic de véhicules ; par
  vol, la limite, l'échéance des commandes, le déchargement, et la cause d'un
  retard (commande, chauffeur, véhicule, fenêtre).
- **Dans la page** : la case et les réglages dans la fiche du handling
  (rangés avec l'équipe, `ory-ateliers-v1`, seulement une fois saisis), les
  colonnes par compagnie (escale, quais, déchargement, véhicule), le véhicule
  de chaque créneau, le bilan des tournées ; la page des départs montre la
  limite et la cause d'un retard. Excel : colonnes nouvelles des feuilles
  « Handling » et « Chauffeurs », écrites seulement quand elles servent ; les
  réglages sans colonne sont gardés à l'import.
- Fichiers : `moteur/production.js`, `moteur/journee.js` (l'heure_eta lue et
  décalée), `ateliers.js` (validateur, fiche), `sim.js` (départs),
  `ui-model.js` et `echanges.js` (copiés à l'identique dans `v2/` ; la v2 ne
  passe pas l'option qui lit heure_eta et n'a pas ces réglages : rien n'y
  change), `index.html` et `v2/index.html` (empreintes), `docs/BANC_ESSAI.md`,
  `docs/FORMATS_EXCEL.md`, `README.md`, `tests/handling-24h.test.cjs`,
  `tests/handling-24h-browser.cjs`, `tests/non-regression.test.cjs`.

## 2026-10-19 — Banc d'essai (2/7) : les heures supplémentaires

Une équipe dont le travail n'est pas fini à la fin de sa présence reste,
jusqu'à un plafond par personne, au lieu de laisser ses lots hors poste — la
règle de la version 2, avec ses noms (`heuresSup: { actif, plafond }`, et par
équipe `heuresSup`, en minutes par personne). **Désactivée par défaut** :
désactivée, la journée est celle d'avant, champ par champ.

- **Le réglage** : Simulation › Réglages de la simulation › Heures
  supplémentaires, une case et le plafond (3 h par défaut, 12 h au plus).
  Rangé avec le barème (`ory-modele-v1`), seulement une fois réglé : un état
  d'avant se relit tel quel. Le banc peut le forcer (`options.heuresSup`).
- **Qui en fait** : l'équipe à la main, le robot (sa ligne continue), la
  plonge (seulement ce qui l'attendait à la fin de sa présence ; à égalité, un
  tunnel encore dans ses heures d'abord), le handling d'une équipe. Ni une
  mise à disposition, ni un appui, ni un handling à créneaux (ses chauffeurs
  ont leurs créneaux). L'effectif calculé ne change pas.
- **Dans la Synthèse** : les heures sup par service (personnes × heures) et
  par équipe, quand l'option est cochée.
- Fichiers : `moteur/production.js`, `moteur/journee.js`, `sim.js` (le réglage
  et la Synthèse, propres à la v1), `reglages.js` et `v2/reglages.js` (le même
  validateur des deux côtés ; la v2 ne s'en sert pas : son état n'a pas ce
  réglage, ses heures sup restent celles de son budget), `index.html`
  (empreintes), `docs/BANC_ESSAI.md`, `README.md`, `tests/heures-sup.test.cjs`,
  `tests/heures-sup-browser.cjs`, `tests/non-regression.test.cjs`.

## 2026-10-19 — Banc d'essai (1/7) : jouer une journée hors du navigateur

Un banc d'essai, tenu hors du dépôt, rejoue des journées réelles avec le moteur
de la v1 (les vols du jour, le fichier « Tout sauvegarder ») et compare les
heures sup et les effectifs simulés aux heures pointées. Il doit lancer
exactement le calcul de la page : l'assemblage des arguments du moteur sort de
la page. Rien ne change dans le calcul ni dans les clés du navigateur ; la v2
n'est pas touchée.

- **Un seul chemin de calcul** : `moteur/journee.js`, sans navigateur.
  `argumentsDeLaJournee(sauvegarde, vols, options)` relit une sauvegarde comme
  « Restaurer » (chaque partie validée, refusée en la nommant ; une partie
  absente vaut ce que la page a sans elle) ; `argumentsDeLUnite` fait la même
  chose depuis l'état déjà relu, et c'est ce que `calculer()` appelle
  désormais (ateliers.js). Les services, les liens tirés du Centre des flux et
  les services supprimés encore cités se lisent par ce module dans toute la
  page (sim.js) : ce qu'elle montre est ce que le moteur reçoit.
- **Le plan de base dans un fichier à lui** : `plan-base.js` (les services du
  plan d'origine, leurs stockages, les liens d'origine), sortis tels quels de
  `sim.js`, pour que l'outil sache relire un plan.
- **L'outil** : `node outils/simuler-journee.cjs sauvegarde.json vols.csv
  [options.json] > resultat.json`. Les vols se lisent par le code de l'import
  (CSV ou classeur). Les options : délai de chargement et décalage (ceux des
  Horaires), réglages forcés du barème, de l'état des équipes ou d'une équipe
  (`modele`, `ateliers`, `equipes`), passés par les validateurs — une faute de
  frappe est refusée. `--arguments` rend ce que reçoit le moteur.
- **Ce que rend chaque équipe** : en plus de ce qu'elle rendait, `jour`,
  `debutPoste` et `presence` (les noms de la v2).
- **Tests** : `tests/non-regression.test.cjs` — la page d'avant (commit
  3702d37), ses arguments et sa journée relevés sur la démo et deux unités
  fictives (`tests/non-regression.attendu.json`), comparés champ par champ ;
  `tests/journee.test.cjs` (module et outil) ; `tests/journee-browser.cjs` —
  pour la démo et une unité fictive, l'outil rend la journée de la page, et la
  sauvegarde restaurée redonne la même.
- Fichiers : `moteur/journee.js`, `plan-base.js`, `outils/simuler-journee.cjs`
  (nouveaux), `ateliers.js`, `sim.js`, `moteur/production.js`, `index.html`
  (empreintes), `docs/BANC_ESSAI.md` (nouveau), `docs/MODELE_ATELIERS.md`,
  `README.md`, les trois tests.

## 2026-10-15 — Barre latérale : un texte plus lisible

Retour d'usage : « le texte dans la barre à gauche est quand même peu
lisible ». Le contraste passait (9:1), mais un gris-bleu fin de 13 px paraît
plus fin encore sur un fond foncé. Trois réglages comparés sur la vraie
barre ; retenu le plus net : le texte presque blanc (`--ds-nav-texte-2`
`#E2E8F0`, le secondaire `--ds-nav-texte-3` `#B4C2D4` : les pictogrammes, les
pages « Plus », la version, et le texte des étapes de l'accueil), les
parties en 14 px, les pages en graisse moyenne et la page ouverte en gras.
Rien d'autre ne change.

- Fichiers : `ds.css` (v1, v2), `index.html`, `v2/index.html`, `accueil.html`
  (empreintes), `docs/DESIGN_SYSTEM.md`.

## 2026-10-15 — Thème clair : le fond passe en « pierre »

Retour d'usage : le fond pêche « ne se marie pas du tout avec l'ensemble de la
simulation ». Il teintait toute l'application de rose, contre le bleu nuit,
les bleus de l'interface et les couleurs du planning. Quatre fonds ont été
comparés sur les vrais écrans (gris perle, pierre, sable, pêche atténué) ;
retenu : **pierre**, `#EDEAE6`, un gris à peine chaud. Les traits et les zones
en retrait s'accordent (`--ds-surface-2` `#F9F7F5`, `--ds-survol` `#F5F3F0`,
`--ds-bordure` `#E2DFDA`, `--ds-bordure-forte` `#CDCAC4`, `--ds-entete-bas`
`#FBFAF9`). Rien d'autre ne change : la navigation, les cartes, les couleurs
des graphiques et le thème sombre restent ceux de la direction retenue ; le
contraste des textes reste AA (`contraste.test`).

- Fichiers : `ds.css` (v1, v2), `index.html`, `v2/index.html`, `accueil.html`
  (empreintes), `docs/DESIGN_SYSTEM.md`, `README.md`.

## 2026-10-15 — Deuxième passe de direction artistique : le thème clair

Demande : un thème clair moins blanc, moins uniforme, avec du caractère et de
la profondeur, sans surcharge ni simple changement de palette. Trois
directions ont été proposées sur les vrais écrans ; retenue : **A « Tour de
contrôle », avec les voyants des indicateurs de B, et un fond chaud un peu
orangé** à la place du gris-bleu de A. Rien ne change dans le calcul, les
données ou les clés de sauvegarde (`donnees-intactes-browser` vert) ; le
thème sombre garde son allure.

- **Navigation bleu nuit.** La barre latérale passe en bleu nuit, en dégradé ;
  la partie ouverte s'éclaire d'un trait bleu ciel, ses pages aussi ; les
  pastilles, le pied et le focus suivent. Nouveaux jetons `--ds-nav-*`, que
  le thème sombre renvoie à ses surfaces (sa barre ne bouge pas).
- **Un fond chaud, des cartes qui ont de la profondeur.** Le fond devient
  `#F6E8DF`, à peine orangé ; les surfaces et les traits se réchauffent ;
  le texte prend une encre bleu nuit ; l'accent passe au bleu océan. Les
  cartes de travail se posent sur le fond avec une ombre douce et s'élèvent
  au survol ; la barre du haut et le titre de la page tiennent au-dessus de
  ce qui défile ; le bouton principal a de la matière.
- **Le titre de la page.** La partie en surtitre, le nom de la page en
  grand, puis la phrase qui dit ce qu'on voit, les outils à droite. Le
  surtitre et le grand titre sont pour l'œil : pour un lecteur d'écran, le
  titre reste celui de la barre du haut. Sur un écran bas (820 px ou
  moins), le surtitre se retire : le plan rejoué garde ses trois quarts de
  la hauteur à 1 024 × 768.
- **Les indicateurs à voyant.** Synthèse et Budget : un trait de couleur à
  gauche (le ton de l'indicateur), un libellé en petites capitales, le
  chiffre en grand. Les tuiles du budget prennent la couleur de ce qu'elles
  résument dans la jauge (le budget, les vacations, les heures sup) ; les
  groupes Vols · Commandes · Équipes sont soulignés.
- **Les en-têtes de tableau** passent en petites capitales sur un fond.
- **L'accueil.** Le bandeau de l'histoire reprend le bleu nuit de la
  navigation ; les pictogrammes des tuiles prennent l'accent.
- **Les couleurs des graphiques.** L'ancienne palette donnait le même bleu à
  `d1` et `d2` pour un daltonien (écart 0,5 ; il en faut 8) : les lots du
  robot et les autres lots du planning, les classes Équipage et Premium. La
  nouvelle (bleu, vert, violet, orange, magenta, ocre) passe le validateur
  de la méthode, paire par paire : le trio du planning, les deux jauges du
  budget, les classes dans l'ordre de leurs barres, les six dans leur
  ordre ; l'étiquette blanche reste lisible (4,5:1) sur `d1`, `d2` et la
  chaîne. Chaque classe garde sa famille de couleur. La carte des chemins
  prend ces jetons au lieu de dix couleurs écrites en dur.
- **BUG-057** (thème sombre) : les arrêts de la carte des chemins avaient
  perdu leur anneau ; les ombres nulles du sombre se combinent désormais.
- **Tests.** `contraste.test` vérifie aussi la navigation (ses textes sur
  ses deux teintes et sur la lueur de l'accueil, la partie et la page
  ouvertes, les pastilles, le repère bleu ciel) et lit les renvois d'un
  jeton à l'autre. `menu-browser` : le titre de la page, plus haut d'une
  ligne, doit finir avant 132 px au lieu de 120 (toujours une seule rangée
  sous la barre du haut). `handling-browser` lit le texte de la synthèse,
  pas son rendu en petites capitales. Les fonds en dégradé (la barre,
  l'accueil, le titre de la page) gardent une couleur de repli : c'est elle
  que lit `usability-browser` pour le contraste des onglets.
- Fichiers des tests : `tests/contraste.test.cjs`, `tests/menu-browser.cjs`,
  `tests/handling-browser.cjs`.
- Fichiers : `ds.css`, `index.html`, `sim.js`, `unite.js` (v1 et v2),
  `v2/budget.css`, `v2/budget.js`, `accueil.html` (empreintes),
  `docs/DESIGN_SYSTEM.md`, `README.md`, `BUGS.md`.

## 2026-10-15 — Test de la page d'entrée : une police annulée n'est pas une erreur

La batterie complète a vu `accueil-browser` échouer une fois, la machine
chargée : la police était encore en route quand le test rechargeait la page,
et l'annulation (`net::ERR_ABORTED`) comptait comme une requête en échec.
Reproduit à coup sûr en retardant la police de 500 ms. Le test ignore
désormais une requête annulée par un rechargement ; une police qui manque le
fait toujours échouer (vérifié en la refusant). La page n'avait rien.

- Fichier : `tests/accueil-browser.cjs`.

## 2026-10-15 — Plonge : une équipe de plus aux tunnels (le matin, le soir)

Retour d'usage : « l'atelier plonge tunnel actuel gère le shift de l'aprem, je
voudrais ajouter le shift du matin ». Rien ne change dans vos données tant que
vous n'ajoutez pas d'équipe. Avec une seule équipe, le calcul est le même à
l'octet près (`donnees-intactes-browser` vert, 500 journées tirées au hasard
identiques, v1 et v2).

- **Le bouton.** « + Ajouter une équipe de plonge » n'existait que pour une
  plonge sans équipe : on ne pouvait pas ajouter la deuxième. Il reste
  maintenant, en bouton secondaire, sous les équipes de la plonge.
- **L'équipe en plus lave comme la première.** Même façon de compter (par
  vol ou au débit), mêmes tunnels, mêmes temps par compagnie, même effectif
  et même poste ; seules ses heures changent. Elle se place d'elle-même au
  premier retour qui arrive sans équipe (au quart d'heure), sinon juste avant
  la première, et son nom dit son moment (« Plonge matin »). Sa fiche vient en
  haut de la page, le curseur dans son heure ; la notification le dit, avec
  « Annuler ».
- **Les tunnels sont des machines (BUG-055).** Deux équipes qui se
  chevauchaient lavaient deux vols à la fois dans le même tunnel : 32
  journées sur 600 tirées au hasard. Un tunnel du même nom est maintenant la
  même machine pour toutes les équipes de la plonge : celle qui arrive attend
  que le vol en cours sorte. La fiche le dit, et la plonge compte ses tunnels
  machine par machine. Version 2 : à heure de fin égale, le vol va à l'équipe
  dans ses heures plutôt qu'à celle qui partirait en heures sup.
- **Une plonge lave d'une seule façon (BUG-056).** « Comment se compte le
  lavage ? » vaut pour toutes ses équipes ; mêlées (par vol et au débit),
  elles laveraient deux fois le même matériel. Une plonge mêlée, venue d'un
  classeur par exemple, est signalée (`plonge-mixte`).
- **La frise des retours suit les règles des graphiques.**
  - `ds-graphique` et `data-info` (plus de `<title>`).
  - Les équipes à la couleur de donnée de l'équipe (`d1`), les retours en gris,
    ceux qui arrivent sans équipe à la couleur d'attente.
  - Une ligne par équipe, dans l'ordre des heures ; une équipe sans fin de
    poste va jusqu'au bout, comme dans le calcul.
  - Deux équipes là en même temps : une phrase dit quels tunnels elles se
    passent. Les retours qui attendent la suivante renvoient au bouton.
  - Jetons `--ds-*` seulement ; `contraste.test` vérifie aussi le texte des
    états sur une carte.
- Fichiers : `moteur/production.js` (v1, v2), `parcours.js`, `unite.js`,
  `unite.css`, `ateliers.js` (v1, v2), `ateliers.css`,
  `docs/MODELE_ATELIERS.md`, `BUGS.md`, `README.md`.
- Tests :
  - nouveaux : `plonge-equipes-browser`, `equipe-plonge.test` ;
  - complétés : `plonge-equipes.test` (tunnels partagés, plonge mêlée,
    150 journées au hasard en v1 et v2), `v2/heures-sup.test`,
    `echanges.test` (deux équipes par Excel), `contraste.test` ;
  - mis à jour : `plonge-jour-browser` (la nouvelle phrase).

## 2026-10-12 — Refonte, étape 11 (suite) : la page d'entrée au design system

La page à mettre en favori (`accueil.html`) gardait l'habillage d'avant la
refonte : ses propres couleurs, des émojis, et pas de thème sombre. Elle
prend maintenant celui du site. Rien ne change dans les données, ni dans le
texte de la page.

- **Le design system.** Elle charge `ds.css` : mêmes jetons, même police,
  cartes et anneau de focus du système. Elle suit le thème choisi dans
  l'application (clair par défaut, sombre s'il a été choisi) et ne l'écrit
  pas.
- **Un document, pas l'application.** `ds.css` cadre l'application sur un
  écran : une grille où seules les vues défilent. La page défait cette
  grille dans sa propre feuille, elle défile comme avant. Sur un téléphone,
  rien ne déborde : les adresses longues passent à la ligne.
- **Les deux applications** ont un pictogramme du système (un avion, des
  curseurs) à la place des émojis, muet pour les lecteurs d'écran.
- Les pages de secours restent autonomes, et c'est voulu : elles ne
  chargent rien du site, pour s'ouvrir même quand il ne démarre plus.
  `docs/DESIGN_SYSTEM.md` le dit.
- Fichiers : `accueil.html`, `docs/DESIGN_SYSTEM.md`, `README.md`.
- Tests : `accueil-browser` (neuf) ; sans la correction de la grille, il
  échoue.

## 2026-10-12 — Refonte, étape 11 : la v2 (Budget, Calage), le design system écrit

Toujours sans rien changer aux données ni au calcul (`donnees-intactes-browser`) :
montants, budgets et facteurs du calage sont ceux d'avant ; seule leur
présentation change. C'est la dernière étape de la refonte (REFONTE_UX §10).

- **Budget du jour.**
  - Les cinq indicateurs prennent l'allure des cartes de la synthèse : une
    surface neutre, le ton dans la pastille et le chiffre, plus d'aplat vert
    ou rouge.
  - Le tableau prend les en-têtes sobres du système (plus de capitales) et
    des chiffres alignés.
  - Les barres « Coût / budget » prennent la palette des données (vacations
    en bleu, heures sup en ambre, le budget en trait) et une même échelle
    pour tous les services. Sans budget saisi, elles étaient toutes pleines
    et ne disaient rien ; elles comparent maintenant les coûts d'un coup
    d'œil. Une légende les explique.
- **Paramètres financiers.**
  - L'unité est dans le champ, comme dans les fiches (« 3 h », « 86 % »,
    « … € »).
  - Le nom d'une catégorie se lit en entier : « Agent de production » était
    coupé.
  - « Retirer » devient un bouton-icône nommé (« Retirer « Cuisinier » »),
    et le tableau tient dans sa carte.
- **Calage.** Cartes, étapes et tableau passent sur les jetons du système
  (rayon, surfaces, en-têtes). Les titres du tableau des facteurs restent
  visibles quand il défile.
- **`docs/DESIGN_SYSTEM.md`** (neuf) :
  - les principes et les jetons (échelles, couleurs des deux thèmes et leur
    usage) ;
  - les règles de la couleur : l'accent pour l'action, les états avec un
    mot, les données pour reconnaître ;
  - les composants : boutons, champs, tableaux, cartes indicateurs,
    notifications, problèmes, coquille, palette, graphiques ;
  - les mouvements, le clavier et le focus, la latence ;
  - la liste à suivre pour ajouter un écran.
  `REFONTE_UX.md` dit que la refonte est faite.
- **Les dernières couleurs en dur deviennent des jetons.** Il en restait
  trois dans `ds.css`, hors des blocs de jetons. La plus gênante : le bouton
  Pause du rejeu écrivait en blanc sur l'ambre, soit 2,5:1 en thème sombre,
  sous le minimum AA. Il écrit maintenant `--ds-sur-attente` (plus de 7:1).
  Le contour des services et les liens prennent `--ds-trait-plan` et
  `--ds-trait-lien`. Il reste 34 couleurs pour le thème clair et 35 pour le
  sombre, toutes dans les jetons (critère de l'étape 1 : 40 au plus), et
  aucune dans les autres feuilles.
- **v1 = v2, vérifié.** `parite.test` (neuf) tient la liste des 33 fichiers
  communs et refuse une retouche faite d'un seul côté. `contraste.test`
  vérifie aussi l'étiquette posée dans une barre du planning
  (`--ds-sur-donnee`, 5,3:1 au moins).
- Captures avant / après des trois pages, dans les deux thèmes, relues hors
  dépôt (montants d'exemple, sans le plan).
- Fichiers : `v2/budget.js`, `v2/budget.css`, `ds.css` (v1 et v2),
  `docs/DESIGN_SYSTEM.md`, `docs/REFONTE_UX.md`, `docs/V2.md`, `README.md`.
- Tests : `parite.test` (neuf), `contraste.test`. `v2-budget-browser`,
  `v2-calage-browser`, `v2-browser` et `focus-browser` restent verts sans
  changement.

## 2026-10-12 — Refonte, étape 10 : la palette, les raccourcis, les mouvements, la latence

Toujours sans rien changer aux données ni au calcul (`donnees-intactes-browser`) :
la palette et les raccourcis ne font qu'ouvrir des pages et des fiches. Rien
n'est enregistré, hors la page retenue par partie, comme quand on clique le menu.

- **La palette** (Ctrl K, ⌘ K sur Mac, ou « Aller à… » dans la barre du haut) :
  quelques lettres, sans accents ni majuscules, et elle propose une page, un
  service, une équipe, une commande (« af eco » : AF · Économie) ou un geste
  (rejouer la journée, annuler, rétablir, les problèmes, le thème, exporter
  les résultats, les raccourcis). Ce qui répond est marqué ; les flèches
  choisissent, Entrée ouvre, Échap ferme, Ctrl K referme. Une équipe s'ouvre
  dans la fiche de son service, à l'écran, éclairée un instant ; une page
  reçoit le focus, pour reprendre au clavier en haut de ce qu'on voit. Pas
  pendant la modification du plan, que le menu non plus ne quitte pas.
- **La fiche des raccourcis** (touche ?, hors d'un champ, ou depuis la
  palette) : partout, champs et tableaux, le plan rejoué, le plan en
  modification, les diagrammes.
- **Espace lit la journée** sur le plan rejoué, ou la met en pause — hors
  d'un bouton ou d'un champ, qui gardent leur Espace.
- **« Calcul à jour »** dans la barre du haut (REFONTE_UX §4 et §7) : le
  calcul se refait à chaque changement, et son point bat une fois quand il
  vient de suivre. « Rien à calculer » tant qu'aucune équipe ne prépare. Un
  clic mène à la synthèse, ou à « Prêt à simuler ? ».
- **Les mouvements**, courts (180 ms) et seulement là où ils disent quelque
  chose : une page qui arrive se fond, une fenêtre (palette, fiche, question,
  problèmes) apparaît, l'équipe retrouvée s'éclaire. « Réduire les
  animations » (le réglage du système) les coupe tous : vérifié par test.
- **Le focus** : le nouveau bouton « Aller à… » avait perdu son anneau —
  `focus-browser` l'a trouvé, il l'a retrouvé ; la page qui reçoit le focus
  après un saut ne s'entoure pas d'un cadre.
- **La latence** (critère de l'étape : au plus 10 % au-dessus de la
  référence). Mesurée contre le commit de l'étape 0 (`fbe9654`), sur la même
  machine, avec l'unité type de `donnees-intactes`, 180 mesures alternées :
  un changement prenait 17 ms avant la refonte, 20 ms après l'étape 9
  (+16 %). Trois causes, corrigées :
  - le bilan de chaque service se faisait deux fois par changement (la liste
    des services, puis « Prêt à simuler ? ») : une fois (`bilanDuCalcul`) ;
  - le registre des problèmes se refaisait pendant le changement : il se
    refait juste après, et son compte suit aussitôt ;
  - le menu mesurait sa taille à chaque recalcul, ce qui forçait une mise en
    page : il ne mesure que quand il change.
  Après : un changement à +1 à +5 % de la référence ; un changement de page
  14 à 27 % plus rapide qu'avant la refonte. `latence-browser` tient ces trois
  règles sans chronomètre.
- Fichiers : `palette.js` (neuf, v1 = v2), `sim.js` (la palette, l'état du
  calcul, Espace, le registre après le changement), `unite.js`, `onglets.js`,
  `icones.js` (la loupe, le clavier), `ds.css`, `index.html` ; v1 et v2.
- Tests : `palette-browser`, `palette.test` et `latence-browser` (neufs) ;
  `focus-browser`, `menu`, `coquille`, `aide`, `problemes`, `mon-unite`,
  `fiche-service`, `editor`, `etat-plan`, `plan-unite`, `champs`, `tableaux`,
  `graphiques`, `rejeu`, `notifications`, `donnees-intactes`,
  `browser-smoke` : verts sans changement.

## 2026-10-09 — Refonte, étape 9 (2/2) : le planning, la frise des vols et les stocks

Toujours sans rien changer aux données ni au calcul (`donnees-intactes-browser`) :
chaque barre est celle d'avant, à l'heure de son lot (un test le vérifie
lot par lot) ; seuls la couleur, l'étiquette et le survol changent.

- **La palette des données** (REFONTE_UX §7) : dans le planning, l'équipe
  prépare en bleu, le robot en violet, la chaîne en rose — les couleurs des
  données, plus l'accent des boutons ; l'attente et le blocage gardent leurs
  couleurs d'état. Une ligne sur deux est teintée, pour suivre une équipe
  jusqu'au bout de sa journée. La frise des vols et les stocks y étaient déjà.
- **L'étiquette dans la barre quand elle y tient** : la commande en clair
  (« AF · Business »), sinon son code (« AF/BC »), sinon rien. Blanc sur la
  couleur en clair, presque noir en sombre.
- **Une infobulle tout de suite au survol** (`ds.js`, nouveau, v1 = v2) : la
  barre dit sa commande, ses heures, son attente et sa chaîne ; l'avion de la
  frise, son vol, son départ et son état ; le nom d'une équipe, son nom entier.
  Le `<title>` natif, qui venait une seconde après sans mise en forme, est
  retiré. Sur chaque petite courbe des stocks, la bulle dit ce qui est en
  stock à l'heure survolée.
- **Le trait « maintenant »** : dès que la journée est rejouée ou le curseur
  déplacé, le planning, la frise des vols et les deux graphiques de la plonge
  marquent l'heure rejouée d'un trait, l'heure écrite au bout (les petites
  courbes, le trait seul). Il suit la lecture ; le repère d'axe qu'il
  chevauche s'efface ; au début de la journée, il s'en va. Une légende le dit
  quand il est là.
- Fichiers : `ds.js` (neuf), `ateliers.js` (`rendrePlanning`), `sim.js` (la
  frise, et le rejeu qui pose le trait), `temps.js`, `ds.css` (jeton
  `--ds-sur-donnee`, infobulle, trait), `ateliers.css`, `temps.css`,
  `index.html` ; v1 et v2.
- Tests : `graphiques-browser` (neuf : palette, barres à leur place,
  étiquettes qui tiennent, bulle, trait sur les trois pages, courbe de stock)
  et `ds.test` (neuf) ; `ateliers`, `fusion`, `lisibilite`, `menu`, `temps`,
  `rejeu`, `browser-smoke`, `donnees-intactes`, `etat-plan`, `synthese`,
  `armement-vols`, `handling` : verts sans changement.

## 2026-10-09 — Refonte, étape 9 (1/2) : la synthèse hiérarchisée, les écarts de la comparaison

Toujours sans rien changer aux données ni au calcul (`donnees-intactes-browser`) :
aucun indicateur n'est ajouté, et chacun dit le même nombre qu'avant, écrit de
même — un test le recalcule depuis les indicateurs.

- **La synthèse est hiérarchisée** (REFONTE_UX §7). En tête, les chiffres qui
  comptent, en cartes, avec ce sur quoi ils comptent : vols chargés à
  l'heure (« 0 sur 7 · 0 % », avec un handling), commandes prêtes à l'heure,
  retard le plus long, travail fourni. Dessous, *Vols · Commandes · Équipes*
  en listes sobres : vols non chargés, vol le plus en retard ; commandes en
  retard, pas finies, dernière prête ; temps passé à attendre.
- **Chaque indicateur mène à sa page** : la carte entière, ou le libellé de
  sa ligne — Vols prêts au départ, Heure de chaque commande, Planning des
  équipes, Stocks et retours.
- **« 15 commandes que personne ne prépare »** n'est plus une tuile parmi les
  résultats : c'est un problème à compléter (il l'était déjà au registre),
  dit en tête, avec son lien « Cocher dans un service ».
- **Comparer deux essais** : une colonne *Écart* en face de chaque résultat,
  signé et fléché (« ▼ −25 min », « ▲ +5 pts », « +2,5 h »), vert s'il est
  mieux, rouge s'il est moins bien — et le mot, toujours. Un réglage n'a
  pas d'écart.
- Fichiers : `simulation.js` (`rendreBilan`), `comparaison.js` (`ecart()`),
  `sim.js` (la colonne Écart), `ds.css`, `histoire.css` (les anciennes
  tuiles retirées), `reglages.css` ; v1 et v2.
- Tests : `synthese-browser` (neuf : mêmes nombres, hiérarchie, liens,
  écarts) et `comparaison.test` (l'écart) ; `menu-browser` (des cartes et des
  groupes, plus des tuiles) et `import-browser` (la colonne Écart) suivent ;
  `browser-smoke`, `lisibilite`, `handling`, `etat-plan`, `planche`,
  `reglages`, `v2-budget`, `focus` : verts sans changement.

## 2026-10-09 — Refonte, étape 8 : les tableaux d'heures et d'horaires, au clavier

Toujours sans rien changer aux données ni au calcul (`donnees-intactes-browser`) :
les valeurs s'enregistrent comme avant (« HH:MM », heures par vol gardées en
minutes) ; seuls le déplacement et l'affichage changent.

- **Entrée descend, Tab avance** (REFONTE_UX §6, option retenue) : dans les
  tableaux d'heures — Horaires (Récap des cases), Heures de travail (récap et
  barème par service), temps par compagnie du handling, de la plonge et de
  l'armement, matériel par classe, planche retour —, Entrée enregistre et
  passe au champ de la ligne suivante, dans la même colonne ; Maj+Entrée
  remonte ; le champ d'arrivée est tout choisi, on retape par-dessus. Le
  tableau montre la ligne suivante sans sauter. Sur la dernière ligne,
  Entrée enregistre et l'on reste, comme ailleurs.
- **Horaires** : la colonne des cases reste à gauche quand le tableau défile
  en largeur ; le service en cours reste en haut, sous les titres, quand il
  défile en hauteur (le suivant le remplace en arrivant). Les titres et la
  première colonne des Heures de travail l'étaient déjà.
- **Les nombres à droite**, chiffre sous chiffre, dans tous ces tableaux ;
  l'unité reste une fois, dans l'en-tête (« h/vol », « min »).
- **Le refus au champ** gagne le barème : un nombre de personnes, un débit ou
  des heures impossibles, ou un refus du barème, se lisent sous la case du
  tableau, qui reprend sa valeur.
- Fichiers : `champs.js` (Entrée et Maj+Entrée dans `table[data-clavier]`),
  `ateliers.js`, `reglages.js`, `unite.js`, `sim.js` (les tableaux marqués ;
  `refuserAuChamp` du barème), `ateliers.css`, `ds.css` ; v1 et v2.
- Tests : `tableaux-browser` (neuf : colonnes et services collants, Entrée,
  Maj+Entrée, refus en descendant, heures de travail, autres tableaux) ;
  `saisie-heure-browser` (Entrée descend, ou reste sur la dernière ligne) et
  `defilement-browser` (Entrée ne fait pas remonter le tableau : au plus une
  ligne, pour montrer la suivante) suivent ; `recap-*`, `reglages`,
  `planche`, `categories`, `temps` : verts sans changement.

## 2026-10-09 — Refonte, étape 7 (2/2) : la fiche d'un service, en feuille de propriétés ; l'unité dans le champ

Toujours sans rien changer aux données ni au calcul (`donnees-intactes-browser`) :
ouvrir, replier, survoler ne touchent à rien ; les réglages déplacés gardent
leurs champs, leurs valeurs et leurs gestes.

- **Des sections repliables** (REFONTE_UX §5.4) : *Ce qu'il fait*, *Ses
  équipes*, *Heures de travail* se replient d'un clic (ou d'Entrée sur leur
  titre) ; un chevron le dit. Le repli est gardé d'un service à l'autre et
  d'un rendu à l'autre (le temps de la visite).
- **L'avancé, replié** : « Il travaille en même temps que… » et les
  superviseurs / coordinateurs quittent *Ce qu'il fait* pour une section
  *Avancé*, repliée, dont le titre dit ce qui y est réglé (« 1 réglage :
  2 superviseurs », « rien de réglé »).
- **« Plus de réglages » d'une équipe** porte aussi la règle ⚡ (certains
  jours seulement), qui ne s'étale plus sous chaque grille ; sa ligne
  repliée dit ce qui y est réglé (« ⚡ certains jours · 1 pause · 2 heures
  propres »). Le badge ⚡ de l'équipe reste en tête.
- **La grille « Ce qu'elle prépare » est une matrice** : les compagnies et
  les classes restent à l'écran quand elle défile (au-delà de 70 % de la
  hauteur, elle défile dans son cadre), la ligne et la colonne survolées
  s'éclairent d'un anneau, chaque case est centrée sous sa colonne ; Espace
  coche au clavier, avec un anneau de focus.
- **L'unité dans le champ** (REFONTE_UX §6) : « 3 pers. », « 120 pl/h »,
  « 480 min », « 3 h », en gris à droite du nombre ; le libellé raccourcit
  (« Débit du robot », « Présence », « Au plus tôt, avant le départ » au
  lieu de « (plateaux/h) », « (min) », « (heures avant le départ) »). Sur les
  personnes d'une équipe, le minimum d'un robot, son débit, la présence, le
  « pas avant » du handling et les superviseurs ; les tableaux d'heures
  viendront à l'étape 8. Ces champs n'ont plus les flèchettes du navigateur,
  qui tombaient sous le clic entre le nombre et l'unité (un clic au milieu
  du champ retirait une personne) : ↑↓ et Maj+↑↓ restent au clavier.
- Fichiers : `unite.js` (`section()`, l'avancé, `reglesEquipe()`,
  `avecUnite()`), `ateliers.js` (`avecUnite()`), `unite.css`, `ateliers.css`,
  `ds.css` ; v1 et v2.
- Tests : `fiche-service-browser` (neuf : sections, repli gardé, clavier,
  avancé et son titre, « Plus de réglages », matrice) ; `effectif-browser`
  (les superviseurs dans l'avancé), `parallele-browser` (« en même temps
  que » dans l'avancé), `condition-browser` (⚡ dans « Plus de réglages »)
  l'ouvrent d'abord.

## 2026-10-09 — Refonte, étape 7 (1/2) : l'heure en 24 h, le refus sous le champ

Toujours sans rien changer aux données ni au calcul (`donnees-intactes-browser`) :
une heure s'enregistre « HH:MM », comme avant, et rien d'autre ne bouge.

- **L'heure en 24 h** (audit, point 10 : le champ natif s'affichait
  « 04:00 AM » selon la langue du navigateur). Les 17 champs d'heure — arrivée
  d'une équipe, pauses, ouverture, vagues, créneaux, arrêts de la ligne robot,
  arrivées de la planche retour — deviennent un champ texte : on tape
  « 0430 », « 430 », « 4:30 », « 4h30 » ou « 4 », il écrit « 04:30 ». Au
  focus, tout est choisi : on retape par-dessus ; le clic suivant pose le
  curseur. Rien ne s'enregistre pendant la frappe : Entrée, ou la sortie du
  champ. ↑↓ avancent d'un quart d'heure, Maj+↑↓ d'une heure.
- **Le refus se lit sous le champ**, plus dans une notification : une heure
  impossible (« 2500 », un champ vidé), un nom d'équipe vide ou déjà pris
  dans son service, un nom de service vide ou déjà pris, un flux sans nom. Le
  champ prend une bordure, la raison s'écrit dessous — sous sa rangée, qui ne
  se coupe pas — et lui est liée pour un lecteur d'écran ; le champ reprend
  la valeur gardée ; retaper efface le message. Les autres refus (un import)
  restent des notifications.
- **Les nombres** : ↑↓ font ±1 comme avant ; **Maj+↑↓ font dix pas**, dans les
  bornes du champ.
- L'enregistrement différé des heures (ateliers.js), qui attendait la sortie
  d'un champ natif annonçant « change » dès le premier chiffre, n'a plus lieu
  d'être : le champ en 24 h ne l'annonce qu'une fois l'heure tapée.
- Fichiers : `champs.js` (nouveau : l'heure, les flèches, le refus),
  `ateliers.js`, `unite.js`, `sim.js` (les champs, `refuserAuChamp`), `index.html`,
  `ds.css`, `ateliers.css`, `histoire.css` ; v1 et v2.
- Tests : `champs.test.cjs` (ce qu'on tape → « HH:MM », les refus, les
  flèches) et `champs-browser` (navigateur en anglais : ni AM ni PM ; frappe,
  refus sous le champ, flèches, noms refusés), neufs ; `mon-unite-browser`
  tape son heure en 24 h (« 1415 », au lieu de « 0215 » puis « P » pour PM) ;
  `saisie-heure`, `saisie`, `effectif`, `nom-equipe`, `services`, `ateliers`,
  `recap-cases`, `robot-ligne`, `boutique`, `handling`, `planche`, `annexe`,
  `cf-depart`, `coherence`, `liaisons`, `condition`, `parallele`,
  `donnees-intactes` : verts sans changement.

## 2026-10-09 — Refonte, étape 6 : les chemins, même grammaire que le plan

Toujours sans rien changer aux données ni au calcul (`donnees-intactes-browser`) :
les chemins, les flux, leurs dispositions et les cases sont inchangés.

- **Le diagramme** (Flux de production, Chemin d'une commande, Liens entre
  services) prend la grammaire du plan : un fond pointillé, un cadre fin ;
  les services en **cartes compactes** (pictogramme, nom, état — « 6/19
  préparées », « aucune équipe »), au trait fin ; l'accent dit ce qui est
  choisi ; les **étapes en bandes discrètes** ; les liens à 2 px, plus épais
  au survol et choisis.
- **Une barre flotte en haut à droite du diagramme** : « Ajouter un
  service », « Réorganiser », « En ligne / En étapes ». Ils étaient dans
  la rangée d'outils au-dessus ; sur un flux partagé vu depuis une
  commande, seule reste « En ligne ».
- **Ce qui est choisi** dans un flux (un service, un lien) s'affiche
  au-dessus du diagramme dans une carte, avec ce qu'on peut en faire
  (« Retirer du flux », « Ses équipes → », « Retirer ce lien »).
- **La case d'un service**, dans Chemin d'une commande, s'ouvre à droite
  comme l'inspecteur du plan : un trait fin, son en-tête, la croix discrète.
- Fichiers : `graphe.js` (la barre, `outils()` de l'adaptateur), `parcours.js`
  et `unite.js` (leurs outils passent sur le diagramme), `ds.css` ; v1 et v2.
- Tests : `graphe-browser`, `flows-browser`, `chemin-choisi-browser` (les
  critères de l'étape), `vue-ensemble`, `excel`, `handling`, `services`,
  `temps`, `flux-retrait`, `mon-unite`, `focus`, `usability`, `lisibilite`,
  `defilement` : verts sans changement.

## 2026-10-09 — Refonte, étape 5 (2/2) : le plan de l'unité a sa page

Toujours sans rien changer aux données ni au calcul (`donnees-intactes-browser`) :
le plan enregistré, ses gestes, ses raccourcis, son historique, son import et
son export sont inchangés.

- **Équipes › Plan de l'unité** (audit, point 1 : l'éditeur était caché dans
  les Résultats). La page s'ouvre en édition, d'où qu'on vienne : le menu,
  « Modifier le plan » sur le plan rejoué, « Modifier le plan de l'unité » sur
  la fiche d'un service. Le menu attend qu'on termine, comme avant ;
  **Terminer** ramène à la page d'où l'on venait. Une page de passage : sa
  partie et sa vue ne la rouvrent pas d'elles-mêmes.
- **Trois colonnes** : à gauche les **calques**, rangés par type (services du
  plan, zones de production, locaux, équipements, circulations) et
  recherchables, l'œil et le cadenas en pictogrammes (plus de « Libre » /
  « Fixé » écrits) ; au centre le plan, en pleine hauteur (89 % de la
  hauteur utile à 1440 × 900) ; à droite **la zone choisie** : son type, son
  nom, puis Identité, Géométrie et Statut.
- **Barre d'outils flottante** sur le plan : Sélection V · Rectangle R ·
  Polygone P · Main H, puis Aimantation et Grille. Étroite, elle garde ses
  pictogrammes.
- **Sur la toile** : poignées carrées de 8 px à tout zoom ; la taille de la
  zone choisie sous son coin ; la zone choisie en accent, un voile au
  survol ; un cadenas sur une zone fixée, dont l'inspecteur grise et
  explique les actions (Redessiner, En polygone, Supprimer) ; les étiquettes
  et leur halo à taille d'écran.
- **Les contours des services gardent la même épaisseur à tout zoom**, sur le
  plan rejoué aussi (ils faisaient 7 unités du plan : épais de près, fins de
  loin).
- Fichiers : `onglets.js` (la page, `passage`), `sim.js` (l'ouvrir, en
  revenir), `plan-editor.js` et `editor.css` (calques, barre, inspecteur,
  toile), `icones.js` (curseur, rectangle, polygone, main, aimant, grille,
  cadenas), `index.html`, `ds.css` ; v1 et v2.
- Tests : `plan-unite-browser` (nouveau, v1 et v2) ; `onglets.test` (une page
  de passage n'est pas retenue) ; `nav.cjs` termine l'édition avant d'aller
  ailleurs ; `coquille-browser` et `menu-browser` connaissent la page.
  Docs : `README`, `docs/EDITEUR_PLAN.md`, `docs/TRACER_L_UNITE.md`.

## 2026-10-09 — Refonte, étape 5 (1/2) : rejouer la journée, la toile d'abord

Toujours sans rien changer aux données ni au calcul (`donnees-intactes-browser`).

- **Le plan prend la hauteur** (audit, point 2 : il avait environ 330 px sur
  900, sous trois rangées d'outils). Sur *Le plan rejoué*, il occupe
  désormais 83 % de la hauteur utile à 1440 × 900, 80 % à 1366 × 768,
  78 % à 1280 × 720.
- **La barre de lecture court en bas**, comme une frise : Rejouer, Pas à
  pas, Début, l'heure, le curseur de la journée, ce qui se passe, la
  vitesse. Étroite, elle garde ses pictogrammes (les mots restent lus par
  les lecteurs d'écran). Quand il n'y a rien à relire, ni curseur ni
  vitesse : la barre dit pourquoi.
- **Sur la toile** : les quatre indicateurs « à cette heure » en bandeau
  compact en haut à gauche (le détail de chaque chiffre au survol), la
  légende en bas à gauche, le zoom en bas à droite (− · 100 % · + · Cadrer ·
  Tout voir). Au-dessus, une seule rangée : le service à voir, le dessin du
  bâtiment, les liens dessinés, « Modifier le plan ».
- **« En ce moment » se replie** (bouton dans le titre de la page) : le
  plan prend toute la largeur. Le choix est retenu dans ce navigateur
  (`ory-ui-en-ce-moment`, une préférence d'affichage) ; sans choix, il
  s'ouvre sur un écran large et se replie sous 1200 px. L'édition du plan
  garde son panneau.
- Les gestes, raccourcis et le zoom (molette, 0, Cadrer) sont inchangés ;
  tous les identifiants sont gardés.
- **Confidentialité du plan** : les tests navigateur n'enregistrent plus de
  captures d'écran (ils en écrivaient quatre dans `/tmp`, avec le plan quand
  il est présent). Aucune n'était utilisée par une vérification.
- Suites de l'étape 4 : le registre des Problèmes garde sa liste si une
  source tombe en panne (la navigation continue) ; sa pastille se cache
  quand la barre est repliée.
- Fichiers : `index.html`, `ds.css`, `histoire.css`, `sim.js`, `icones.js`
  (pictogramme « panneau »), `problemes.js` ; v1 et v2.
- Tests : `rejeu-browser` (nouveau, v1 et v2 : part du plan, barre en bas,
  surimpressions sur la toile, repli retenu, écran étroit, journée vide) ;
  `problemes.test` (une source en panne) ; `browser-smoke`,
  `editor-browser`, `flows-browser`, `usability-browser` sans captures.

## 2026-10-09 — Refonte, étape 4 (2/2) : un seul registre des Problèmes

Toujours sans rien changer aux données ni au calcul (`donnees-intactes-browser`).

- **Un seul compte** (audit, point 3 : « Prêt à simuler ? 2 », « Contrôles
  détaillés 4 », « 8 points à regarder »… on ne savait pas quel chiffre
  croire). **Problèmes**, au pied de la barre latérale, en dit le nombre ; il
  s'ouvre à côté d'elle et range chaque problème dans l'un de trois
  niveaux : **à corriger** (un point que le calcul refuse, un service
  supprimé encore cité, un service qui fournit sans équipe quand les liens
  de l'unité servent encore), **à compléter** (les étapes à faire de « Prêt
  à simuler ? »), **ce que la journée montre** (retards, postes trop
  courts : des résultats, pas des erreurs de saisie). Rien n'est calculé de
  plus : ce sont les sources que le site montrait déjà, page par page.
- **Chaque problème mène à la page où il se règle** ; celui d'un service, à
  sa fiche (Équipes › Services et équipes, le service ouvert).
- **Les nombres des onglets en dérivent** : chacun compte les problèmes qui
  se règlent sur sa page ; « Contrôles détaillés » en dit le même nombre que
  son onglet. Un résultat de la journée ne fait de nombre sur aucun onglet.
  Le volet « Points à regarder » des pages Équipes et Chemins garde son
  détail et ses gestes d'un clic, sans nombre à lui.
- Le registre attend la fin de l'édition du plan, comme le menu ; Échap le
  ferme ; il suit chaque changement.
- Fichiers : `problemes.js` (nouveau, v1 = v2), `sim.js` (sources, nombres
  des onglets), `unite.js` (les étapes de « Prêt à simuler ? » ont un
  identifiant), `ateliers.js`, `index.html`, `ds.css`.
- Tests : `problemes.test` (nouveau, le registre et ses nombres) ;
  `problemes-browser` (nouveau, v1 et v2).

## 2026-10-09 — Refonte, étape 4 (1/2) : notifications avec « Annuler », questions du site

Toujours sans rien changer aux données ni au calcul (`donnees-intactes-browser`).

- **Une notification dit ce qui vient de se passer** (`notifications.js`, v1 =
  v2), en bas à droite, quelques secondes, avec **« Annuler »** quand le geste
  se défait. Elle remplace la ligne d'état collée en haut des pages (audit,
  point 4 : « Armement : intégré à 0 chemin… » se lisait encore sur Budget et
  Calage) et l'ancien message passager. Une par source (les cases, le
  barème, les liens…) et par geste, trois au plus ; elle attend sous la
  souris ou le focus ; × et Échap la ferment, et le focus revient d'où il
  venait. Un refus se voit en rouge et s'annonce ; un enregistrement de
  routine (« Enregistré. ») ne s'affiche pas : la valeur se lit dans son champ.
- **« Annuler » défait le geste entier**, même s'il touche deux historiques
  (le calage de la v2 change le barème et les cases ; supprimer un service
  touche le plan et ses équipes). Si l'historique bouge ensuite autrement, la
  notification se ferme : son « Annuler » ne défairait plus ce qu'elle dit.
- **Plus aucun `confirm()` du navigateur.** Les gestes qui se défont se font
  tout de suite : supprimer une case, un chemin, un modèle, un flux ; les
  imports (cases et chemins, horaires, récap des cases, heures de travail,
  barème, planche retour, liens, plan) ; vider la planche ; revenir au
  barème de démonstration ; changer la nature d'un service ; effacer un
  service supprimé ; appliquer le calage (v2). Leur message dit désormais
  ce qui a été remplacé ou perdu.
- **Une question du site, pour ce qui ne se défait pas d'un clic** : restaurer
  une sauvegarde, recharger la démo (vols importés), reprendre le travail de
  la v1 (v2), supprimer un service qui porte des équipes ou des étapes de
  chemin. Le geste est écrit sur son bouton (« Supprimer le service »), le
  focus va sur « Ne rien changer », Échap sort sans rien faire. Supprimer un
  service sans équipe ne demande plus rien. Avant, le supprimer depuis sa
  fiche posait deux questions de suite, et refuser la seconde laissait le
  service en place sans ses équipes.
- Les consignes des diagrammes (« Relier Prépa à… ») restent à l'écran le
  temps du geste ; Annuler, en haut, sert aussi sur la planche retour.
- Fichiers : `notifications.js` (nouveau), `ateliers.js`, `parcours.js`,
  `graphe.js`, `unite.js`, `reglages.js`, `flow-center.js`, `plan-editor.js`,
  `sim.js`, `index.html`, `ds.css` et les feuilles des vues ; v2 : `calage.js`.
- Tests : `notifications-browser` (nouveau) ; `nav.repondre` répond aux
  questions ; `services`, `sauvegarde`, `import`, `browser-smoke`, `v2` et
  `graphe-browser` adaptés ; `contraste` vérifie la surface des
  notifications et le bouton qui détruit.

## 2026-10-08 — Refonte, étape 2 : composants, pictogrammes, thème sombre

Toujours sans rien changer aux données ni au calcul (`donnees-intactes-browser`).

- **« Prêt à simuler ? » disait faux** (audit, point 5) : dans la liste des
  services, la mention « à la chaîne » prenait une troisième cellule de la
  grille, et toutes les lignes suivantes glissaient d'un cran (la Plonge en
  face de l'état de la Prépa). Elle se range désormais sous l'état de son
  service. `fusion-browser` vérifie chaque ligne, et échoue sans la correction.
- **Plus aucun caractère-pictogramme** dans l'interface (⇩ ⇧ ↶ ↷ ⇄ ⛓ ↺ ✓ ▶
  ⏭ ⏸ ⚠ ▾ ▸ ◉ ×, flèches des boutons) : des pictogrammes SVG du même jeu
  (`icones.js` : télécharger, importer, échanger, recommencer, pas à pas,
  pause, chaîne, œil, chevrons, lune, soleil…). Le « × » des multiplications
  (« compagnie × classe », « 30× ») reste. Les textes d'un classeur Excel ou
  d'une confirmation, qui ne peuvent pas porter d'image, disent « Importer ».
- **Les couleurs viennent toutes des jetons** : plus une couleur écrite en dur
  dans les feuilles des vues (133 couleurs distinctes avant) ; les anciens
  thèmes définis en double (style des pages, `interface.css`,
  `usability.css`, `histoire.css`) sont retirés.
- **Une échelle de texte** : 7 tailles de l'échelle (11 à 24 px) au lieu de
  29 tailles différentes, et 3 graisses ; les textes du plan, à l'échelle du
  dessin, gardent les leurs.
- **`!important`** : 20 retirés sans changer un pixel (19 pages capturées
  avant et après, identiques à l'octet) ; il en reste 11, dans 8 règles
  justifiées (`[hidden]`, mouvements réduits, champ en erreur, traits d'un
  lien qui passent devant une couleur posée en ligne, diagramme déplié, mode
  édition).
- **Thème sombre**, au pied de la barre latérale : graphite, contrastes AA
  vérifiés ; le dessin du bâtiment passe en clair sur sombre. Une préférence
  d'affichage (`ory-ui-theme`), appliquée avant le premier dessin.
- **Le focus se voit partout** : le bouton principal, Annuler, les arrêts de
  la carte des flux, le diagramme entier et ses liens n'avaient pas d'anneau ;
  `focus-browser` (nouveau) le vérifie sur toutes les pages, dans les deux
  thèmes, v1 et v2.
- Fichiers : `icones.js`, `ateliers.js`, `reglages.js`, `parcours.js`,
  `flow-center.js`, `graphe.js`, `plan-editor.js`, `simulation.js`,
  `unite.js`, `sim.js`, `demarrage.js`, `echanges.js`, `index.html`, toutes
  les feuilles de style ; v2 : `budget.js`, `calage.js`, `budget.css`.
- Tests : `focus-browser` (nouveau) ; `fusion-browser`,
  `armement-integre-browser`, `vue-ensemble-browser` adaptés (pictogrammes) ;
  `browser-smoke` : le clair par défaut, le sombre en option.

## 2026-10-08 — Refonte, étape 3 : barre latérale, fil d'Ariane, un seul Annuler

Proposition de refonte acceptée (« 1. Oui 2. Thème clair 3. Oui 4. Oui
5. Oui »), avec une condition : « j'ai bien paramétré la simulation, ne change
rien, toutes les valeurs doivent être les mêmes ». Rien ne change dans les
données ni dans le calcul : `donnees-intactes-browser` le vérifie.

- **Une barre latérale** remplace la rangée de l'en-tête : la marque et la
  version servie, l'accueil, les cinq parties (six en v2), puis, au pied, la
  Sauvegarde et le passage à l'autre version. La partie ouverte **déplie ses
  pages** juste sous elle, le long d'un trait (les pages « Plus » après la
  mention). Toute page s'atteint en deux clics : sa partie, puis elle. Les
  flèches haut et bas passent d'une page à l'autre.
- **Une barre du haut** : le fil d'Ariane (la partie, qui mène à sa première
  page, puis le nom de la page) et **un seul Annuler / Rétablir**. Il agit
  sur ce que la page ouverte modifie : cases, chemins et équipes ; barème ;
  heures de travail ; liens ; plan pendant son édition. Les boutons de chaque
  zone restent dans la page, cachés : c'est eux qu'il actionne, et il suit
  leur état. **Ctrl Z** (⌘ Z) annule, **Ctrl Maj Z** ou **Ctrl Y** rétablit,
  hors d'un champ de texte, qui garde sa propre annulation.
- **Le titre de la page** tient sur une ligne : la phrase qui dit ce qu'elle
  montre, et ses outils à droite (exporter, importer). Le contenu commence
  à 92 px du haut sur toutes les pages, au lieu de 160 à 200 px (mesuré à
  1 440 px de large).
- Pendant l'édition du plan, la barre latérale se replie sur ses
  pictogrammes et attend qu'on termine (le verrouillage du menu, gardé).
- Les anciennes règles de l'en-tête sont retirées de `interface.css`,
  `usability.css`, `histoire.css`, `editor.css` et du style des deux pages.
- Fichiers : `index.html`, `onglets.js`, `demarrage.js`, `sim.js`,
  `parcours.js` (la fenêtre d'une case se cale sous le titre de la page),
  `icones.js` (annuler, rétablir, chevron), `ds.css` (nouvelle section
  « Coquille », jeton `--ds-accent-pale`), et les feuilles ci-dessus, v1 et v2.
- Tests : `coquille-browser` (nouveau) ; `menu-browser`, `defilement-browser`,
  `graphe-browser`, `categories-browser`, `v2-browser` adaptés ; onze suites
  cliquent désormais l'Annuler du haut ; `contraste` vérifie le nouveau jeton.

## 2026-10-08 — Refonte, étape 1 : le design system remplace theme.css

- `ds.css`, posée en dernier, décide seule de l'apparence : jetons des thèmes
  clair (par défaut) et sombre (en option, activé plus tard), une seule
  couleur d'accent, des couleurs d'état et de données, 8 tailles de texte,
  3 graisses, une grille de 4 px, 4 rayons, des durées de mouvement ; la
  police Inter, embarquée.
- Les anciennes variables des vues (`--bg`, `--txt`, `--accent`,
  `--c-vols`…) sont rebranchées sur ces jetons : la couleur ne dit plus
  qu'un état.
- `theme.css` est supprimée (v1 et v2).
- Tests : `contraste` (nouveau) vérifie le contraste AA des jetons, dans les
  deux thèmes.

## 2026-10-08 — Refonte, étape 0 : garde-fou des données et des résultats

- `tests/donnees-intactes-browser.cjs` (v1 et v2) : une unité complète,
  parcourue page par page (le plan ouvert en édition puis refermé, le thème
  changé), garde toutes ses clés du navigateur identiques après
  rechargement ; la journée calculée donne les mêmes nombres que ceux relevés
  avant la refonte (`tests/donnees-intactes.attendu.json`).

## 2026-10-08 — Refonte UX/UI : audit et proposition

- `docs/REFONTE_UX.md` : l'audit de l'interface, la direction proposée, le
  design system, l'architecture des pages, le plan par étapes et ses
  critères. `docs/maquette-refonte.html` : une maquette (données fictives),
  qui ne remplace aucune page du site. Rien d'autre ne change.

## 2026-10-08 — L'armement se déduit des chemins et des équipes

Retour d'usage : « pour les compagnies, fais plutôt comme ça : si aucune
classe de la compagnie, qu'elle n'est dans aucun chemin et qu'aucun atelier
de l'armement n'a la compagnie, pas besoin que le handling attende ».
Remplace la case « Armée » de l'entrée suivante.

- **Plus rien à cocher pour dire qu'une compagnie n'a pas d'armement.** Elle
  en a un quand un de ses chemins passe par l'armement, ou qu'une équipe
  d'armement l'a cochée. Sinon, elle n'en a pas :
  - pas de case : rien à cocher, rien à remplir, aucune alerte ;
  - le handling charge ses vols après leurs repas, sans l'attendre.
- **Un chemin sans armement n'est plus « à reprendre »** : il dit que ses
  compagnies n'en ont pas. Seul un armement mal relié (à la Prépa plutôt
  qu'au handling) l'est encore ; le bouton le relie au seul handling, dans
  ces chemins-là. Encore dans aucun chemin, la fiche propose de l'ajouter à
  tous pour commencer, à retirer ensuite des compagnies qui n'en ont pas.
- La fiche Armement nomme les compagnies sans armement (« Sans armement :
  TX », et pourquoi). Elle signale aussi une compagnie cochée dans une
  équipe alors qu'aucun de ses chemins ne passe par l'armement.
- Les chemins ne bougent pas. Une sauvegarde ou un classeur avec la colonne
  « Armée » se relisent : elle est ignorée.
- Fichiers : `moteur/production.js` (`compagniesParService` lit aussi les
  équipes), `parcours.js` (`armementACorriger`, `placerArmement`),
  `ateliers.js`, `unite.js`, `unite.css`, `echanges.js` (v1 et v2) ; docs.
- Tests : `sans-armement-browser` réécrit ; `armement-chemins-browser`,
  `armement-integre-browser`, `categories-browser` et `categories` adaptés.

## 2026-10-08 — Nom d'équipe, services en parallèle, compagnies sans armement

Retours d'usage : « le nom du premier atelier de la dotation est CRL, mais à
chaque fois que je rentre le nom ça l'efface, et il me dit qu'il n'y a pas de
nom » ; « la cuisine chaude et la cuisine travaillent en parallèle, il me faut
une option pour le dire » ; « tu pars du principe que le handling doit
recevoir l'armement pour partir, mais il y a des compagnies qui n'en ont pas ».

- **Le nom d'une équipe n'est unique que dans son service.** « CRL » en
  Dotation comme en Cuisine. Avant, un nom déjà pris n'importe où était refusé
  sans que le champ revienne en arrière, et un nom vide passait : d'où
  « nommez-le ».
  - Un nom vide, ou déjà pris dans le même service, est refusé. Le champ
    revient au nom gardé : l'écran ne montre jamais ce qui n'est pas retenu
    (valable pour tout champ d'équipe refusé).
  - Dans Excel, deux équipes de même nom se distinguent par leur service :
    « CRL · DOTATION ». Un nom seul ambigu est signalé à l'import, avec la clé
    à écrire. Classeur des cases, horaires, cases, heures de travail.
- **Un service peut travailler en même temps qu'un autre.** Dans sa fiche :
  « Il travaille en même temps que… [Cuisine] ».
  - Dans chaque chemin qui a les deux, plus de flèche entre eux ; il reçoit ce
    que l'autre reçoit et livre ce qu'il livre. L'étape d'après attend les deux.
  - Une compagnie cochée plus tard s'y range d'elle-même. « Aucun » laisse les
    chemins tels quels ; « Annuler » revient en arrière.
- **Une compagnie peut ne pas avoir d'armement.** Dans la fiche Armement, une
  case « Armée » par compagnie. Décochée :
  - pas de case d'armement : rien à cocher, rien à remplir, aucune alerte ;
  - le handling charge ses vols sans l'attendre (après ses repas) ;
  - un chemin qu'elle seule suit n'est plus « à reprendre ».
  
  Le classeur des cases le garde (« Par compagnie », colonne « Armée »).
- Fichiers : `ateliers.js`, `unite.js`, `unite.css`, `parcours.js`,
  `echanges.js`, `moteur/production.js` (v1 et v2) ; docs.
- Tests : `nom-equipe-browser`, `parallele-browser`, `sans-armement-browser`
  (v1 et v2) ; `echanges` (deux « CRL »), `categories` (sans armement),
  `parcours` (en parallèle).

## 2026-10-08 — Le travail par vol en heures, plus en minutes

Demande : « remplace les min par vol en h par vol ».

- **Partout où l'on lit ou saisit le travail, c'est en heures** d'une personne
  (0,25 = un quart d'heure, 1,5 = une heure et demie) :
  - le barème par service et la fiche de chaque service (« Heures de travail
    pour un vol, pour une personne ») ;
  - le tableau « Heures de travail » (ex-« Minutes de travail ») : par vol en
    heures, sur la journée en heures, totaux en heures ; l'onglet change de nom ;
  - l'armement par compagnie (« 0,25 h × 5 = 1,25 h ») ;
  - les équipes hors tunnel de la plonge ;
  - les heures propres d'une case (« h d'une personne / jour »).
- **Le calcul ne change pas** : l'état, les sauvegardes et le moteur gardent
  les minutes. Conversions dans le moteur : `versHeures`, `versMinutes`
  (virgule acceptée), `heuresFr`. À l'écran, au millième d'heure ; retaper la
  valeur affichée de « toutes les compagnies » la suit toujours.
- **Les classeurs Excel s'écrivent en heures**, au dix-millième : barème
  (« Heures par vol »), tableau des heures de travail (feuille « Heures par
  vol »), classeur des cases (« Par compagnie » en heures par vol, feuille
  « Heures propres »). Un aller-retour par Excel ne change aucune valeur.
- **Les anciens classeurs en minutes se relisent toujours** : colonne
  « Minutes par vol », feuilles « Man-minutes » et « Man-minutes par vol ».
- **Restent en minutes** : les durées (handling et plonge par vol, pauses,
  présence) et la durée d'un vol affichée dans le tableau.
- Fichiers : `moteur/production.js`, `reglages.js`, `unite.js`, `ateliers.js`,
  `echanges.js`, `sim.js`, `parcours.js`, `onglets.js`, `demarrage.js`,
  `index.html` (v1 et v2) ; `docs/FORMATS_EXCEL.md`, `docs/CONVERTISSEURS.md`,
  `docs/MODELE_ATELIERS.md`, `docs/CAHIER_DES_CHARGES.md` (E26), `README.md`.
- Tests adaptés aux heures : `categories`, `echanges`, `recap`, `demarrage`
  (unitaires, dont la relecture des anciens classeurs en minutes) ;
  `armement-vols`, `categories`, `recap`, `recap-compagnie`, `reglages`,
  `liaisons`, `graphe`, `mon-unite`, `saisie`, `sauvegarde`,
  `service-autonome`, `effectif`, `menu`, `excel`, `defilement` (navigateur).

## 2026-10-07 — L'armement suit toujours les vols de chaque compagnie

Retour d'usage : « l'armement dépend du nombre de vols de la compagnie,
pourtant tu pars du principe qu'il n'en dépend pas ».

- **Le calcul multipliait déjà** les minutes par vol de l'armement par les
  vols de chaque compagnie (AF : 20 min × 5 vols = 1 h 40). Mais rien ne
  le montrait, et l'armement pouvait encore être déclaré constant.
- **Un service qui travaille par compagnie n'est plus jamais constant.**
  - La fiche n'a plus de case « Effectif constant ». À la place : « Effectif
    selon les vols », avec la formule.
  - L'équipe n'a plus le choix « Constant (saisi) ».
  - Un ancien choix « constant » (service ou équipe) s'efface au calcul.
  - L'« Effectif imposé (essai) » reste : il garde les minutes × vols.
- **Le tableau « Minutes par vol, selon la compagnie »** montre, pour chaque
  compagnie, ses **vols du jour** et le travail **sur la journée** (« 20 × 5
  = 1 h 40 »), avec le total.
- **Correctif** : saisir des minutes par compagnie (ou renommer un service)
  levait une erreur de page ; l'enregistrement attend maintenant la fin de
  l'événement.
- Fichiers : `ateliers.js`, `unite.js`, `unite.css` (v1 et v2),
  `docs/MODELE_ATELIERS.md`, `README.md`.
- Test : `armement-vols-browser` (v1 et v2).

## 2026-10-07 — Minutes de travail : l'effectif de l'équipe se lit, il ne se saisit plus

Question : « pourquoi mettre le nombre de personnes sur le poste et pouvoir
le changer dans les Minutes de travail ? »

- **D'où venait ce champ** : c'est un reste d'avant l'effectif calculé, du
  temps où l'on saisissait les personnes à la main à côté des minutes.
  Désormais, les ateliers qui dépendent des vols tirent leurs personnes de
  leurs minutes et du nombre de vols.
- **La colonne « pers. » devient « équipe », en lecture.**
  - Calculé : le nombre, en gras.
  - Sinon : le nombre saisi dans la fiche de l'équipe (robot, poste
    constant, essai), en gris, avec une bulle qui dit où le régler.
  - La note sous le tableau le dit aussi.
- Tests adaptés : `liaisons-browser` (l'effectif part de la fiche, le récap
  le montre en lecture), `recap-browser`, `recap-compagnie-browser`.

## 2026-10-07 — Minutes de travail : la page ne remonte plus ; minutes d'une personne

Retour d'usage : « dès que je valide un horaire dans les man-hours, la page
remonte directement ; de plus, les man-hours sont forcément pour une
personne ».

- **La page qui remontait.** Dans Minutes de travail, le tableau défile dans
  sa propre zone. Chaque saisie validée redessine le tableau, et la zone
  repartait en haut.
  - Correctif à la source (`rendu.js`) : avant de redessiner un écran, on
    note la position des zones qui défilent à l'intérieur. On les retrouve
    ensuite dans le nouveau dessin par leur id, ou leur balise, leurs
    classes et leur rang, et elles reprennent leur place.
  - Le correctif vaut pour tous les écrans : tableaux, listes, fenêtres.
  - Test : `tests/defilement-browser.cjs` met le tableau à mi-hauteur, tape
    un temps et valide par Entrée. Le tableau reste où il était (v1 et v2).
- **Des minutes pour une personne.** C'était déjà le calcul (durée = minutes
  ÷ personnes de l'équipe) ; c'est maintenant écrit là où on les saisit :
  - le titre du barème : « Minutes de travail par vol, pour une personne » ;
  - l'en-tête du tableau : « min/vol · 1 pers. », avec une bulle d'aide ;
  - l'étape 3 de la fiche d'un service : « le temps d'une seule personne… à
    plusieurs, la durée se divise par les personnes de l'équipe » ;
  - les minutes propres d'une case : « min d'une personne / jour » ;
  - les minutes par vol d'une équipe hors tunnel.
- Tests mis à jour sur ces libellés : `recap-browser`, `reglages-browser`.

## 2026-10-07 — Un service à un seul atelier, pour certaines compagnies

Retour d'usage : « pour le BOB et les checkeurs, est-ce que "il travaille par
compagnie" est le mieux ? Le plus simple serait de dire que le service
comporte un seul et unique atelier de x personnes, commençant à telle heure,
faisant certaines compagnies ».

- **Une nature de plus** : « Un seul atelier : x personnes, à telle heure,
  pour certaines compagnies ».
  - Sa fiche : le nom, les personnes, l'heure d'arrivée, le jour, et une
    case par compagnie (avec ses commandes et ses vols), plus « Toutes » et
    « Aucune ». Pauses et arrêts sont sous « Plus de réglages ».
  - Pas de grille par classe, pas de « + Ajouter une équipe ».
- **Ce qu'il fait** : toutes les commandes de ses compagnies, toutes classes,
  dans l'ordre des départs. Elles suivent le programme de vols : une nouvelle
  commande AF s'y ajoute d'elle-même.
  - Son effectif est constant : ses commandes passent dans ses heures de
    présence, sans minutes par vol.
- **Les flux** : cocher une compagnie fait passer ses flux par le service, à
  leur place. Les autres compagnies y passent sans s'y arrêter, et sans
  alerte « étape sautée ».
- **Les changements de nature.**
  - Vers « un seul atelier » : la première équipe du service devient
    l'atelier, et garde les compagnies qu'elle préparait. Les autres
    disparaissent, après confirmation ; « Annuler » revient en arrière.
  - Retour à « des équipes préparent » : l'atelier redevient une équipe
    ordinaire, avec ses commandes.
- « Il travaille par compagnie » reste pour l'armement : minutes par vol,
  relié au handling.
- Test : `tests/atelier-unique-browser.cjs` (le Duty free, v1 et v2).

## 2026-10-07 — La molette sur la Liste des services (Firefox, Safari)

Signalement, confirmé : « vraiment, le scroll avec la molette sur "Liste des
services" ne marche pas ».

- **Cause** : la page empilait trois zones qui « savent » défiler (la vue ›
  `.services-unite` › le tableau). Celle du milieu n'avait rien à faire
  défiler, mais portait `overscroll-behavior: contain`, une consigne qui
  garde la molette pour elle.
  - Chrome l'ignore quand la zone n'a rien à défiler : les tests, qui
    tournent sous Chromium, passaient.
  - Firefox et Safari l'appliquent : la molette s'arrêtait dans cette zone
    et la page ne bougeait plus.
- **Correctif** : `.services-unite` n'est plus une zone de défilement. C'est
  la vue qui défile, et la consigne est retirée.
- **Gardé en test** : `tests/defilement-browser.cjs` cherche maintenant ce
  piège sur toutes les pages, en v1 et v2 : une zone qui garde la molette,
  posée dans une zone qui défile. Le détecteur trouvait bien celle-ci avant
  le correctif, et seulement sur cette page. Il n'en trouve plus aucune
  après.

## 2026-10-07 — Défilement : la Liste des services et chaque service, vérifiés

Signalement : « le scroll ne marche pas sur la page liste services, vérifie
sur tous les services ».

- **Non reproduit**, en v1 et en v2 :
  - Équipes › Liste des services : molette sur le tableau, les noms, les
    boutons, le haut, le bord droit et le bas ;
  - cinq tailles d'écran, de 1024×700 à 1920×1080 ;
  - une unité remplie (six services de plus, des équipes), en arrivant de
    Services et équipes déjà défilée ;
  - Services et équipes : les 12 services, sans équipe puis avec, la souris
    sur la fiche puis sur la liste de gauche.
  La page descend jusqu'en bas et remonte partout.
- **Gardé en test** : `tests/defilement-browser.cjs` parcourt maintenant la
  Liste des services et chaque service de Services et équipes (descendre,
  puis remonter la souris sur la liste de gauche), v1 et v2.

## 2026-10-06 — « L'équipe ne prépare rien » : aucun flux ne passe par le service

Signalement : « le frigo départ et le BOB, c'est une équipe de nombre
constant qui prépare des commandes, mais comme ils ne dépendent pas des vols
ça met "l'équipe ne prépare rien" ? »

- **Cause** : ce n'est pas l'effectif constant. Aucun flux de production ne
  passait par CF départ food ni par le Duty free. Toute la grille de l'équipe
  était grisée : une commande ne se prépare que dans les services de son
  chemin. On ne le lisait qu'au survol d'une case.
- **Correctif** : sous la grille d'une équipe dont aucun flux ne traverse le
  service, un message le dit (« Ce n'est pas son effectif… »). Un bouton
  « Faire passer tous les flux par … » fait entrer le service dans chaque
  flux, à sa place. Une fois cochées, les commandes passent dans les heures
  de présence de l'équipe, sans minutes : c'est un poste constant.
- Test : `tests/sans-flux-browser.cjs` (CF départ food et Duty free, v1 et
  v2). Vérifié avec les tests unitaires et les 22 suites navigateur de la
  fiche Services et équipes.

## 2026-10-06 — Le minimum de personnes d'un tunnel et du robot, à la vue

Retour d'usage : « comme nous allons simuler, il faut un nombre seuil de
personnes pour qu'un tunnel fonctionne, et pareil pour le robot ».

- **Le moteur le faisait déjà.** Un tunnel ne tourne que si l'équipe de
  plonge a son nombre de personnes, servi dans l'ordre de la liste des
  tunnels. Le robot ne tourne pas sous son minimum de personnes.
- **Mais c'était presque invisible**, d'où ces changements :
  - Le seuil d'un tunnel s'intitule « Minimum pour tourner … pers. », par
    vol comme par débit. Son état devient « à l'arrêt : pas assez de monde ».
    La note rappelle combien l'équipe compte de personnes et combien restent
    sans tunnel.
  - Le minimum du robot sort de « Plus de réglages » : « Minimum pour
    tourner » sur la ligne de l'équipe, dans Services et équipes. Un badge
    « ⚠ à l'arrêt : 1 pers. pour un minimum de 2 » s'affiche quand il
    manque du monde.
- Test : `tests/seuils-browser.cjs` (v1 et v2). Vérifié avec les tests
  unitaires et les 12 suites navigateur qui touchent la plonge et le robot ;
  batterie complète à la fin de la série.

## 2026-10-06 — Un poste constant n'a pas de minutes par vol ; les superviseurs

Retour d'usage : « sois smart : tous les postes qui ne dépendent pas des vols
n'ont forcément aucun man-hours par vol ; et rajoute pour chaque service un
champ qui permet de placer des superviseurs, qui n'interfèrent pas du tout
avec la production — dans le futur ils serviront à relier tout cela au budget
quotidien, car les superviseurs / coordinateurs y sont présents ».

- **Un poste constant n'a pas de minutes par vol.** Une équipe à la main dont
  l'effectif ne dépend pas des vols (son service, ou son choix « Effectif »)
  ne lit plus le barème.
  - Ses commandes passent dans ses heures de présence, en temps nul.
  - Sa fiche ne demande plus de minutes (« Ses postes ne dépendent pas des
    vols : pas de minutes par vol »), ni de minutes propres.
  - Un service tout constant ne demande plus « minutes de travail à
    remplir » et n'a plus de colonne dans Minutes de travail. Dans un service
    mixte, la cellule d'une équipe constante dit « constant ».
  - Aucune alerte de barème pour ces équipes.
  - Le calage de la v2 garde le barème : il rejoue avec les personnes du
    planning réel.
- **Superviseurs / coordinateurs** : un champ dans la fiche de chaque
  service (« Ce qu'il fait »), gardé dans la sauvegarde (`encadrement`).
  - Hors production, ils ne changent rien au calcul.
  - Ils ne sont pas encore reliés au budget quotidien : ce sera la suite.
- **L'effectif imposé (essai)** : un poste qui dépend des vols peut garder
  l'effectif saisi. Les minutes par vol s'appliquent (durée = homme-minutes ÷
  effectif saisi), rien n'est calculé : « et avec 2 personnes, ça tient ? ».
  - Pour un service : case « Effectif imposé (essai) » sous « Effectif
    constant ».
  - Pour une équipe : « Dépend des vols, effectif imposé ».
  - C'était le fonctionnement d'avant le calcul. Les tests qui règlent les
    personnes à la main s'en servent (`nav.effectifSaisi`), puisqu'un poste
    « constant » n'a plus de minutes.
- Corrigé au passage : saisir ce nombre redessinait la fiche pendant
  l'événement et arrachait le champ (erreur de page) ; le rendu se fait
  maintenant juste après.
- Tests : `effectif-calcule.test.cjs` (temps nul, pas d'alerte de barème,
  barème gardé sans le réglage), `effectif-browser.cjs` (v1 et v2).
- Docs : MODELE_ATELIERS, README, CAHIER_DES_CHARGES (E22, E23).

---

## 2026-10-06 — Le poste ne dépend pas forcément des vols : le choix par équipe

Retour d'usage : « rajoute le fait que le poste ne dépende pas forcément des
vols ».

- **Un choix « Effectif » dans la fiche de chaque équipe** : celles qui
  préparent à la main, et les équipes hors tunnel. On le trouve à côté des
  personnes, dans Services et équipes comme dans la fiche complète.
  - *Comme le service* : le défaut, qui suit la case « Effectif constant »
    du service.
  - *Dépend des vols* : calculée, même dans un service constant.
  - *Constant (saisi)* : saisie, même dans un service calculé. L'équipe
    retrouve alors l'effectif qu'on lui avait saisi avant le calcul.
- Moteur : champ `effectif` ('calcule' ou 'fixe') d'une équipe. Il l'emporte
  sur `effectifCalcule` du service.
- Tests : `effectif-calcule.test.cjs` (constante dans un service calculé,
  calculée dans un service constant), `effectif-browser.cjs` (v1 et v2).
- Docs : MODELE_ATELIERS, README, CAHIER_DES_CHARGES (E21).

---

## 2026-10-06 — Pauses de 15 et 45 min ; des équipes hors tunnel à la plonge

Retours d'usage :
- « c'est 3 h de travail puis 15 minutes de pause, puis 3 h, puis 45 min,
  puis le reste des 7 h, donc 1 h » ;
- « crée la possibilité de rajouter des équipes qui ne dépendent pas du
  tunnel ; comme pour les autres, donne la possibilité de choisir si cela
  dépend des vols ou non ».

- **La règle de poste** : 8 h de présence, avec 15 min de pause après 3 h de
  travail et 45 min après 6 h, soit 7 h de travail. La veille, l'heure de
  pause était prise d'un bloc après 4 h.
  - Une sauvegarde restée sur une règle par défaut d'avant (8 h 15, ou 8 h
    avec 1 h d'un bloc) passe à celle-ci à l'ouverture (`regimeV` 3).
  - Une règle modifiée à la main ne bouge pas.
- **Les équipes hors tunnel** (`type: 'appui'`). Elles sont présentes à leurs
  heures, ne préparent pas de commande, ne tiennent pas de tunnel et ne font
  rien attendre.
  - À la plonge : « + Ajouter une équipe hors tunnel ».
  - **Le choix « dépend des vols ou non »** : la case « Effectif constant »
    apparaît aussi dans la fiche de la plonge. Cochée, l'effectif se saisit.
    Non cochée, il se calcule : minutes par vol (par compagnie) × vols qui
    reviennent à la plonge ÷ minutes du poste. Sans minutes renseignées,
    l'effectif saisi reste. Les tunnels gardent leur effectif.
  - Le type « Hors tunnel, hors flux » existe aussi dans les autres services.
    Ailleurs qu'à la plonge, ce sont les départs du jour qui comptent.
  - Elles partent à la fin de leur présence (pas d'heures sup), et comptent
    dans l'effectif du jour et le budget v2.
  - Excel : le type « hors tunnel » se lit et s'écrit, mais les minutes par
    vol ne passent pas encore par le classeur.
- Tests : `regime.test.cjs`, `production.test.cjs`,
  `effectif-calcule.test.cjs` (équipe hors tunnel : retours, départs,
  constant, sans minutes), `effectif-browser.cjs` (la plonge, v1 et v2),
  `ateliers-browser.cjs`.
- Docs : MODELE_ATELIERS, README, CAHIER_DES_CHARGES (M6, E20).

---

## 2026-10-06 — Le poste : 8 h de présence, dont 1 h de pause

Retour d'usage : « c'est 8 h de présence avec 1 h de pause ».

- **La règle de poste par défaut** devient 8 h de présence, dont 1 h de pause
  après 4 h de travail, soit 7 h de travail. Avant : 8 h 15, avec 15 min
  après 3 h et 30 min après 6 h, soit 7 h 30 de travail.
- **Une sauvegarde restée sur l'ancienne règle** (Réglages › Simulation, telle
  quelle) passe à la nouvelle à l'ouverture, une fois (`regimeV`). Une règle
  modifiée à la main ne bouge pas.
- **Ce que ça change.**
  - Le poste d'une personne compte 420 min de travail au lieu de 450 :
    l'effectif calculé peut monter d'une personne.
  - Les équipes s'en vont à 8 h de présence.
  - Une mise à disposition affiche « 2 × 8 h de présence (dont 1 h de pause)
    = 16 h de présence, 14 h de travail ».
  - La case d'une équipe décrit la règle en vigueur (« 1 h après 4 h de
    travail ») au lieu d'un texte figé.
- Tests : `regime.test.cjs` (défaut, passage, règle à la main ; v1 et v2) ;
  `production.test.cjs`, `effectif-calcule.test.cjs` et `effectif-browser.cjs`
  suivent la nouvelle règle.
- Docs : MODELE_ATELIERS, CAHIER_DES_CHARGES (M6), README.

---

## 2026-10-06 — Les zones de mise à disposition ont leurs personnes

Retour d'usage : « même les zones de mise à disposition comme les appros,
même si c'est une zone, les gens y travaillent, en quantité constante : si je
mets 2 personnes aux appros, ce sont 2 personnes en tout qui ont travaillé aux
appros sur toute la journée ».

- **Un champ « Personnes sur la journée »** dans la case d'une mise à
  disposition (appros, magasin, légumerie…). Il est toujours constant, jamais
  calculé.
  - Il montre ce que cela fait : « 2 × 8 h 15 de présence = 16 h 30 sur la
    journée », une présence chacune.
  - L'en-tête de la case, Horaires des équipes et le plan disent « 2 pers. ».
- **Ce qu'elles changent.**
  - L'effectif du jour (« Personnes au travail » dans la comparaison de
    scénarios) les compte.
  - Le budget de la v2 les paie, une vacation chacune, sans heures sup.
- **Ce qu'elles ne changent pas** : les durées. On vient s'y servir, sans
  attendre une équipe.
- Tests : `comparaison.test.cjs`, `v2/budget.test.cjs`, `ateliers-browser.cjs`,
  `effectif-browser.cjs` (les appros, v1 et v2).
- Docs : MODELE_ATELIERS, README, CAHIER_DES_CHARGES (E19).

---

## 2026-10-05 — L'effectif se calcule d'après les homme-minutes ; case « Effectif constant »

Demande : « on simule uniquement les man-minutes, et tu attribues un nombre
de personnes en fonction des man-minutes par vol multipliées par le nombre de
vols par compagnie : le nombre de personnes dépend du nombre de vols, il
n'est pas constant, à part sur certains ateliers. Il faut dissocier les
ateliers calculés et les constants », avec « une case à cocher, pour que ce
soit plus modulable ».

- **Le calcul, équipe par équipe** (`moteur/production.js`). Dans un service
  calculé, une équipe qui prépare à la main ne lit plus ses personnes.
  - Personnes = homme-minutes de ses commandes (minutes par vol × vols de
    chaque compagnie, minutes propres à la case comprises) ÷ (minutes qu'une
    personne travaille pendant son poste × rendement), arrondi au-dessus.
  - Le poste va de l'heure d'arrivée à la fin de la présence, moins les
    pauses fixes et celles du régime : 450 min pour 8 h 15 de présence.
  - Une équipe à la chaîne prend le plus petit effectif dont la durée tient
    dans le poste.
  - Une équipe qui a des commandes sans minutes au barème garde une personne.
  - Options : `effectifCalcule` (les services calculés). Résultat :
    `effectifs`. Fonctions : `minutesDuPoste`, `effectifPour`.
- **La simulation dans le temps est gardée.** La journée se joue avec
  l'effectif calculé. Les attentes entre services ne sont pas dans le
  calcul : c'est elle qui dit si ça tient.
- **Une case par service** : « Effectif constant », dans sa fiche (Équipes ›
  Services et équipes).
  - Cochée, l'effectif se saisit comme avant. Chaque équipe retrouve celui
    qu'on avait saisi avant le calcul : il est gardé (`personnesSaisies`),
    rien ne se perd à la première ouverture.
  - Constants par défaut : CF départ food (les checkeurs), magasin,
    légumerie, duty free, appros. Les autres services se calculent.
  - Le robot, la plonge, le handling et les mises à disposition gardent
    toujours leur effectif saisi : ils ne travaillent pas en homme-minutes.
- **Partout le même nombre.** L'effectif calculé devient celui de l'équipe,
  pour le planning, le budget, les exports et les tableaux.
  - Dans la fiche de l'équipe et dans Minutes de travail, il se lit au lieu
    de se saisir, avec son calcul (« calculé · 17 h 55 ÷ 7 h 30 »).
- **v2.**
  - Le calage rejoue chaque journée avec les personnes du planning réel,
    sans les recalculer.
  - « Et avec une personne de plus ? » impose l'effectif à l'équipe essayée.
- **Tests.**
  - Nouveaux : `tests/effectif-calcule.test.cjs` (moteur, v1 et v2) et
    `tests/effectif-browser.cjs` (interface, v1 et v2).
  - Les suites qui règlent les personnes à la main cochent maintenant
    « Effectif constant » partout (`nav.effectifSaisi`). Ce qu'elles
    vérifient ne change pas.
- Docs : MODELE_ATELIERS (effectif calculé ou constant), README,
  CAHIER_DES_CHARGES (E18), V2.

## 2026-10-05 — Plus jamais « bloqué en bas » : la liste de gauche rend la molette

Signalement : « toujours le même problème de scroll : quand je scrolle tout
en bas, après je suis bloqué, je ne peux plus remonter ».

- **Cause** : dans Équipes › Services et équipes et dans Chemins › Chemin
  d'une commande, la liste de gauche reste collée à l'écran et défile seule.
  Elle portait `overscroll-behavior: contain`, qui garde la molette pour
  elle, même quand elle est déjà en haut. Descendu en bas de la fiche, la
  souris passée sur la liste, la molette vers le haut ne faisait plus rien.
- **Correctif** : la liste (`.mu-liste`, `.pc-cmds`, `.pc-cmds-liste`) défile
  d'abord, puis rend la main à la page une fois arrivée au bout. Les
  tableaux qui défilent en largeur (`.table-scroll`) ne retiennent plus que
  le défilement horizontal. Les fenêtres posées par-dessus la page (tiroir
  d'une case, panneau d'édition) gardent le leur.
- **Handling** : `tests/handling-browser.cjs` suit le changement précédent.
  Le handling se pose dans son service à lui, plus dans CF départ food.
- **Test** : `tests/defilement-browser.cjs` descend en bas de la fiche (la
  plonge avec son équipe) et de Chemin d'une commande, puis remonte avec la
  souris sur la liste de gauche. La page doit revenir en haut (v1 et v2).
- Fichiers : `unite.css`, `graphe.css`, `theme.css` (et `v2/`),
  `tests/defilement-browser.cjs`, `tests/handling-browser.cjs`, README,
  empreintes.

## 2026-10-05 — CF départ food n'est plus le handling : un service à checkeurs

Signalement : « CF départ food et le handling ont la même page de
paramétrage, mais CF départ food est juste une zone tampon pour récupérer
les trolleys ; des gens y travaillent à heures fixes, ce sont des
checkeurs ».

- **Cause** : la zone du plan « CF DÉPART FOOD » a pour identifiant
  `handling`, y compris dans le plan par défaut. Le site devinait la nature
  d'un service d'après cet identifiant : il prenait donc CF départ food pour
  le chargement des vols et lui donnait la fiche du handling. « Mettre en
  place le handling » y rangeait même la case Handling.
- **La nature se lit au nom, pas à l'identifiant** (`natureService`) : CF
  départ food est un service à équipes. On y ajoute les checkeurs, avec
  leurs heures, leurs personnes et leurs minutes par vol, comme ailleurs. Un
  service nommé « Handling » (ou « chargement ») charge les vols.
- **Le handling a son service à lui.** Au démarrage, un handling rangé dans
  CF départ food passe dans un service « Handling » (créé dans la zone),
  avec ses horaires, ses chauffeurs, ses durées par compagnie, et sa place
  dans chaque chemin (`separerHandling`, `migrerCfDepart`). « Mettre en place
  le handling » vise ce service et ne range plus rien dans CF départ food.
- Rien ne bloque en attendant les checkeurs : un service sans équipe dans
  un chemin est simplement traversé.
- Tests :
  - `tests/grille-services.test.cjs` : la nature se lit au nom ;
  - `tests/parcours.test.cjs` : `separerHandling` ;
  - `tests/cf-depart-browser.cjs` (nouveau, v1 et v2).

## 2026-10-05 — Correctif : ce qu'on tape n'est plus perdu quand l'écran se redessine

Signalement : « des fois, en dotation, j'écris dans un champ ou des heures,
et le champ ne retient pas ce que j'ai écrit ».

- **Cause** : chaque modification relance le calcul, puis l'écran se
  redessine (fiche du service, cartes des équipes, horaires…). Quand le
  calcul prend un peu de temps, ce qui est le cas avec un vrai programme de
  vols, on a déjà cliqué dans le champ suivant et commencé à taper. Le rendu
  remplaçait alors ce champ par un neuf, avec l'ancienne valeur. Pour une
  heure, c'est pire : le navigateur ne donne la valeur qu'entière, et une
  saisie relancée remet le curseur sur les heures. Reproduit : « 05:45 »
  tapé devenait « 05:04 ».
- **Correctif** (`rendu.js`, nouveau, v1 et v2) : tant qu'on tape dans un
  champ (depuis sa dernière validation), la zone qui le contient n'est pas
  redessinée ; le rendu attend. Dès que le champ est validé (Entrée, ou
  quitté), le rendu se fait, et le focus revient au même champ dans le
  nouveau dessin.
  - **Une heure** annonce sa validation dès que les heures sont tapées : elle
    n'est finie qu'en la quittant, ou sur Entrée.
  - **Une seule garde**, posée à la source sur le remplacement du contenu
    d'un élément (`innerHTML`) : les écrans à champs n'ont rien à faire, et
    aucun n'est oublié.
- **Focus** : la fiche d'un service et le tableau des horaires ne redonnent
  plus le focus à un champ qui l'a déjà. Sur une heure, ce geste effaçait les
  chiffres en cours.
- **Test** : `tests/saisie-browser.cjs` (nouveau, v1 et v2). Un rendu arrive
  au milieu de la saisie d'une heure, de personnes et de minutes par vol ;
  rien ne se perd. Un champ validé montre la valeur retenue (5000 personnes
  → 999). Sans le correctif, le test échoue.

## 2026-10-05 — La plonge se règle sur l'arrivée des retours, pas sur le départ

Demande : « pour le lavage, c'est con de mettre le jour de départ, il faut
surtout le jour d'arrivée — je sais que c'est compliqué au niveau de la
temporalité, mais il faut trouver une solution ».

**La temporalité, mise à plat.** Le calcul compte tout depuis le jour J à
minuit. Les retours à laver arrivent le jour J dans les trois sources :
- les vols retour du programme, à l'atterrissage plus le délai ;
- les départs de la veille, qui reviennent 24 h plus tard ;
- la planche retour, à l'heure et au jour qu'elle donne.

Le jour J d'une équipe de plonge, c'est donc le **jour d'arrivée des
retours**. Ce qui manquait, c'était de le dire, et de pouvoir laver le
lendemain.

- **Le jour d'une équipe de plonge** (sa carte, et le tableau Horaires des
  équipes) : « Veille de l'arrivée (J-1) », « Jour d'arrivée des retours
  (J) », « Lendemain de l'arrivée (J+1) ». Il n'y a plus de « Jour du
  départ ». J+1 est nouveau : une équipe de nuit peut laver ce qui est arrivé
  le soir. Le calcul la suit, puisqu'il n'a pas d'heure de fin.
  Validation : la plonge va de J-1 à J+1 ; les autres équipes restent au plus
  tard au jour J du départ ; le handling reste au jour J.
- **La fiche Plonge, « L'arrivée des retours, face à la plonge »** :
  - une frise avec les retours qui arrivent, heure par heure, et chaque
    équipe de plonge sur sa plage ;
  - le jour d'arrivée est grisé et minuit est marqué, avec J+1 · lendemain ;
  - en orange, ce qui arrive sans personne ;
  - la phrase qui suit dit ce qui attend l'équipe suivante (par exemple :
    attend « Plonge de nuit », J+1 02:00) et ce qui arrive après la dernière
    équipe et reste sale.
- **Planche retour** : un vol qui revient après minuit peut se saisir en J+1.
- **Excel** (Horaires et Ateliers) :
  - `J+1` se lit et s'écrit ;
  - il est refusé, avec une explication, pour une équipe qui n'est pas une
    plonge ;
  - le Lisez-moi le dit.
- **Les repères des frises** s'écrivent « J+1 », plus « J1 ».
- Fichiers : `ateliers.js`, `unite.js`, `unite.css`, `echanges.js`, `sim.js`
  (v1 et v2). Docs : README, FORMATS_EXCEL.
- Tests :
  - `tests/echanges.test.cjs` : J+1 pour la plonge, refusé ailleurs, J+2
    illisible ;
  - `tests/plonge-jour-browser.cjs` (nouveau, v1 et v2) : libellés, frise,
    une équipe J+1 qui lave le soir (rien ne reste sale), tableau des
    horaires, rechargement.

## 2026-10-05 — Correctif : la page défilait sous l'en-tête (fiche Plonge)

Signalement : « bug de scrolling pour le service Plonge ».

- **Cause** : la fiche de l'équipe de plonge contient, pour les lecteurs
  d'écran, un texte caché (`.sr-only` : « Tunnel 1 en service »). Placé en
  position absolue sans haut ni gauche, il se calait sur la page entière, à
  sa place dans la fiche longue, et allongeait la page de 101 px. Il y avait
  donc deux défilements : la vue, et la page sous l'en-tête. La molette
  faisait remonter l'en-tête et le menu hors de l'écran. Équipes › Barème par
  service avait le même défaut (+129 px).
- **Correctif** (`interface.css`, v1 et v2) : un `.sr-only` se cale en haut
  de son bloc (`top:0;left:0`, marges nulles), selon la règle habituelle des
  textes cachés. Il n'allonge plus aucune page, où qu'il soit.
- **Test** : `tests/defilement-browser.cjs` (nouveau, v1 et v2) parcourt
  toutes les pages du menu et chaque fiche de service, puis fait tourner la
  molette sur la fiche Plonge et sur l'en-tête. Il échoue sans le correctif.

## 2026-10-05 — Diagrammes en étapes : encore plus lisibles

Retour d'usage : « en vertical, c'est une très bonne idée, mais ça reste peu
lisible ». Ce qui gênait sur un flux chargé :
- la chaîne principale zigzaguait ;
- quatre flèches arrivaient au même point sur le montage ;
- les traits partaient en biais et se croisaient ;
- un « + » s'affichait sur chaque service ;
- dans les liens de l'unité, la boucle du matériel mettait la plonge tout en
  bas.

Changements, tous dans `graphe.js` et `graphe.css` (v1 et v2) :

- **Colonne vertébrale** : la plus longue chaîne de services descend tout
  droit, au milieu. Les branches se rangent de part et d'autre, ordonnées par
  la place de leurs voisins, en descendant puis en remontant.
- **Traits à angle droit** : on descend, on tourne entre deux étapes, puis on
  redescend, avec des coins arrondis et sans diagonale.
- **Arrivées et départs répartis** : chaque trait touche le bord du service à
  sa place, rangé dans le sens de l'autre bout. Un trait qui descend tout
  droit garde le milieu. Deux traits qui tournent entre les mêmes étapes ont
  chacun leur hauteur.
- **Couloirs sur le côté** : un lien qui saute des étapes passe tout droit,
  du côté le plus proche, au-delà des services qu'il longe.
- **Boucles** : les retours sont choisis par la méthode d'Eades, Lin et
  Smyth, avec un départage selon la profondeur dans le flux. Seul le vrai
  retour (quais → plonge) remonte, et il passe par la droite.
- **Le « + » pour relier** n'apparaît qu'au survol, sur le service choisi ou
  sur la cible attendue.
- **Pointes de flèche** : chaque diagramme a désormais les siennes. Avant, le
  chemin d'une commande empruntait celles du diagramme de Flux de production,
  qui est sur une page cachée, et ses flèches n'avaient pas de pointe.
- Tests :
  - `tests/graphe.test.cjs` : angle droit, arrivées réparties, colonne
    vertébrale ;
  - `tests/vue-ensemble-browser.cjs` : chaîne alignée, aucun trait en biais,
    arrivées distinctes, une pointe par diagramme, « + » au survol.

## 2026-10-05 — Des chemins lisibles avec beaucoup de services

Demande : « pour les chemins, trouve une façon plus visuelle de comprendre
tout cela : dès qu'on a beaucoup de services, cela devient incompréhensible ».

- **Chemins › Vue d'ensemble** (nouvelle page, la première de Chemins) : tous
  les chemins comme un plan de métro. Une colonne par flux, puis les
  variantes et les chemins à part, chacun avec sa couleur, ses commandes et
  ses classes. Une ligne par service, rangée par étape. Une pastille là où le
  chemin passe, avec un trait de sa couleur entre la première et la
  dernière.
  - Une pastille ouvre le flux sur ce service, sa chaîne éclairée.
  - Une case vide (+) fait passer le chemin par ce service, à sa place.
  - Le nom d'un service ouvre sa fiche.
  - Code : `unite.js` (`rendreCarte`), `unite.css`, `ateliers.js`,
    `onglets.js`, `icones.js` (pictogramme `reseau`), `sim.js`.
- **Diagrammes en étapes** (`graphe.js`, `graphe.css`), pour les flux, le
  chemin d'une commande et les liens de l'unité :
  - de haut en bas, une bande numérotée par étape ;
  - un service descend jusqu'à l'étape qui précède celui qu'il livre, si bien
    que les branches restent courtes ;
  - un service relié à rien se range à part, sous « Sans lien » ;
  - le diagramme tient dans la largeur de l'écran, sans défilement de côté ;
  - les flèches gardent la même taille.
- **La chaîne d'un service** : le survoler, le choisir ou le cliquer depuis
  la vue d'ensemble éclaire ce qui y mène et ce qui en part, et pâlit le reste.
- **« → En ligne / ↓ En étapes »** : un bouton sur chaque diagramme. Le choix
  vaut pour tous les diagrammes et est retenu (`ory-graphes-sens`). Chaque sens
  garde sa propre disposition (`<clé>|bas`), donc les dispositions faites à la
  main en ligne ne sont pas perdues.
- Tests : `tests/graphe.test.cjs` (étapes, branches, sans lien, courbe),
  `tests/vue-ensemble-browser.cjs` (nouveau), menu et mon-unite (Chemins
  s'ouvre sur la vue d'ensemble).

## 2026-10-05 — Refonte de l'organisation : Vols · Chemins · Équipes · Simulation · Résultats

Demande : « l'interface est très brouillon sur l'organisation, des onglets qui
se ressemblent mais qui n'ont pas la même utilité, ce n'est pas intuitif ;
mieux catégoriser, surtout les liens entre ; sans perdre aucune fonctionnalité ».

**Aucune page n'a disparu, aucun identifiant de page n'a changé** (liens,
sauvegardes, tests) : seuls le rangement et les noms bougent.

- **Cinq parties, un sujet chacune** (au lieu de « Mon unité » qui mêlait
  tout, et d'une partie cachée « Outils avancés ») :

  | Partie | Pages principales | Plus › (outils fins) |
  |---|---|---|
  | Vols — ce qui part et ce qui revient | Programme des vols, Planche retour | |
  | **Chemins** — par où passe chaque commande | Flux de production, Chemin d'une commande | Liens entre services |
  | **Équipes** — qui prépare quoi, quand, en combien de temps | Services et équipes, Horaires des équipes, Minutes de travail | Liste des services, Équipes une par une, Barème par service |
  | **Simulation** — vérifier, régler, lancer | Prêt à simuler ?, Réglages de la simulation (v2 : Calage sur le réel) | Contrôles détaillés |
  | Résultats — ce que la journée donne | Synthèse, Le plan rejoué, Planning des équipes, Heure de chaque commande, Étapes de chaque commande, Vols prêts au départ, Stocks et retours, Comparer deux essais | |

- **Des noms qui ne se ressemblent plus** : Vols → Programme des vols ;
  Départs → Vols prêts au départ ; Pas à pas → Prêt à simuler ? ; Une
  commande → Chemin d'une commande ; Cases → Équipes une par une ; Parcours
  des commandes → Étapes de chaque commande ; Commandes → Heure de chaque
  commande ; Minutes → Barème par service ; Tableau des minutes → Minutes de
  travail ; Tableau des équipes → Horaires des équipes ; Liens → Liens entre
  services ; Services → Liste des services ; Contrôles → Contrôles détaillés.
- **« Plus »** : les outils fins d'un sujet suivent ses pages, en retrait,
  après cette mention (`plus: true` dans `onglets.js`, `.so-plus`,
  `.so-secondaire`). Le bouton « Outils avancés » de l'en-tête et le lien
  discret de Services et équipes disparaissent : ces pages sont maintenant
  dans leur partie.
- **Une couleur pour les chemins** (`--c-chemins`) et une **tuile Chemins** à
  l'accueil : nombre de flux et de variantes, commandes sans chemin.
- Les messages qui renvoyaient à « Mon unité › … » ou « Outils avancés › … »
  disent le nouveau chemin (« Équipes › Services et équipes », « Chemins ›
  Chemin d'une commande »…).
- v1 et v2 : `onglets.js`, `theme.css`, `histoire.css`, `index.html`,
  `demarrage.js`, `sim.js`, `unite.js` et les textes de `ateliers.js`,
  `echanges.js`, `flow-center.js`, `parcours.js`, `plan-editor.js`,
  `reglages.js`, `simulation.js`, `temps.js`, `moteur/production.js`
  (v2 : `budget.js`, `calage.js`). Docs : README (parcours d'utilisation),
  FORMATS_EXCEL, CALAGE, V2, MODELE_ATELIERS. Tests : `onglets.test.cjs`,
  `demarrage.test.cjs`, `menu-browser.cjs`, `mon-unite-browser.cjs`,
  `services-browser.cjs`, `nav.cjs` et les libellés de quelques autres.

## 2026-10-05 — Choisir le chemin de chaque commande dans une liste

Demande : « si je crée un chemin de toute pièce, je veux pouvoir le choisir,
ou modifier un chemin : pour une compagnie × classe, une liste déroulante de
tous les chemins ». Réponses aux questions : les deux emplacements ; un chemin
créé est un flux partageable ; un chemin à part choisi par une autre commande
devient un flux partagé.

- **Flux de production › Qui suit quel chemin** (ouvert par défaut, sous le
  flux) : une carte par compagnie, une ligne par classe, et la liste de tous
  les chemins — « « Complet » · flux de sa classe », puis les flux, les
  variantes, les chemins à part. Un lien « voir » ouvre le chemin de la commande.
- **Une commande › Chemin suivi** : la même liste, en tête.
- Choisir le chemin à part d'une autre commande en fait un **flux partagé**
  (la liste le prévient ; le message le confirme) : le modifier change pour
  les deux.
- `PC.cheminsPossibles`, `PC.choisirChemin`, `PC.selectChemin` ; v1 et v2
  (`parcours.js`, `unite.js`, `unite.css`, `graphe.css`). Tests :
  `tests/chemin-choisi.test.cjs`, `tests/chemin-choisi-browser.cjs`.

## 2026-10-05 — Créer un service à part entière (« Roulés couverts »)

Demande : « créer un tout nouveau service, Roulés couverts, qui a la même
entité que Prépa ou Dotation ».

Un service créé depuis le site était toujours une **salle de plus** d'un
service existant : rangé sous lui, il en reprenait les minutes de travail et
les liens. Désormais :
- **« Nouveau service »** (Mon unité › Services et équipes, et Organisation ›
  Services) crée par défaut un **service à part entière** : rangé comme les
  services du plan, ses propres minutes, ses propres liens, posé sur le plan
  près du service choisi. « Une salle de plus de ce service » reste un choix.
- Organisation › Services : le rattachement peut être mis à « aucun — service
  à part entière », ou repris.
- Le plan connaît ces services (`autonome`) : validation, import, duplication,
  panneau de propriétés (« Aucun — service à part entière »).
- « Roulés couverts » prend l'icône des couverts.
- v1 et v2 (`plan-editor.js`, `sim.js`, `unite.js`, `icones.js`) ;
  `tests/service-autonome-browser.cjs`.
  `tests/mon-unite-browser.cjs` choisit « une salle de plus » là où il vérifie
  qu'une salle se place dans le chemin comme son service.

## 2026-10-05 — Armement : plus de « L'intégrer à tous les chemins » à tort

Retour d'usage : « j'ai relié correctement, dans tous les chemins,
l'armement vers le handling, et Services et équipes me recommande encore de
l'intégrer à tous les chemins ».

La vérification était trop stricte :
- elle lisait **tous** les chemins enregistrés, même ceux qu'aucune commande
  ne suit (modèles, anciens chemins à part) ;
- avec plusieurs services de handling, elle exigeait un lien vers **chacun**
  dans chaque chemin ;
- et elle ne disait pas lequel reprendre.

Désormais (`PC.armementACorriger`) : seuls les chemins que suivent les
commandes comptent, un lien de l'armement vers **un** handling suffit, et
s'il reste à faire, la fiche nomme le chemin et la raison (« absent »,
« pas relié au handling », « relié aussi à Montage ») avant le bouton.

- v1 et v2 (`parcours.js`, `unite.js`) ; `tests/armement-integre-browser.cjs`
  (échoue sur l'ancien code, passe sur le nouveau).
  `tests/categories-browser.cjs` et `tests/armement-chemins-browser.cjs` lisent
  le nouveau message ; le chemin « Neuf » y est suivi par une commande.

## 2026-10-02 — Audit de la logique des flux : contradictions corrigées

Demande : « fais un check de tous les flux internes, la logique des flux,
pour vérifier qu'on n'a pas de choses absurdes ou contradictoires, et règle
tout cela ».

Méthode : six unités montées comme la vraie (handling, armement intégré,
Prépa + Montage à la chaîne, règle ⚡ qui absorbe, chemin à elle, équipe la
veille, robot), et neuf règles qui doivent toujours tenir (chaque commande
suit son chemin, le handling attend repas et armement, cases d'armement,
compteurs, tableau des minutes = calcul, fiches, messages…). L'audit est
vérifié sur une faute introduite exprès ; il devient un test permanent.

Trouvé et corrigé :
- **Une commande cochée hors de son chemin était préparée quand même** (« le
  travail est compté, mais personne ne l'attend ») : la journée ne suivait pas
  le chemin dessiné. Elle n'y est plus préparée ; le message dit quoi faire.
- **Un vol pouvait partir avec son seul armement**, sans aucun repas préparé
  (TX armée, repas de TX préparés par personne). Le handling ne charge plus
  que les vols dont un repas est préparé — et attend toujours leur armement.
- **Ces cases hors chemin, et les doublons, étaient cachés** des fiches et du
  pas à pas (rangés parmi les résultats de la journée, du temps où les chemins
  se déduisaient des coches) : ils y sont, là où on les corrige.
- **Le tableau des minutes disait « personne » pour une étape faite à la
  chaîne** (Prépa d'une commande montée par l'équipe Prépa + Montage), alors
  que le calcul compte ces minutes à cette équipe : il la nomme maintenant.
- **Deux chiffres semblaient se contredire** : « 105 h de travail » au tableau,
  « 48 h de travail fourni » aux Résultats. Le tableau précise désormais :
  travail demandé par les chemins, dont la part dans les cases d'une équipe
  (= le travail fourni, vérifié à l'identique) et la part sans équipe.
- « Réception est sur le chemin de 12 commandes » (calcul) contre « 26
  commandes passent par ici » (fiche) : la phrase du calcul dit maintenant
  qu'il s'agit des commandes préparées dans d'autres services.
- Pas à pas : « 16 commandes ne sont préparées par aucune équipe » mêlait
  repas et armement ; il dit « 14 commandes …, et 2 compagnies n'ont personne
  à l'« Armement » ».

Vérifié sans contradiction : ordre des étapes sur chaque chemin, attente du
handling, cases d'armement, compteurs, règle ⚡ (même service seulement),
chemins à elles, équipes de la veille, robot.

- `moteur/production.js`, `echanges.js`, `reglages.js`, `reglages.css`,
  `unite.js` ; v1 et v2. Tests : `tests/coherence.test.cjs`,
  `tests/coherence-browser.cjs`.
  `tests/annexe-browser.cjs` vérifie maintenant le bon comportement : une
  annexe hors du chemin de CRL Business ne la prépare pas (et le dit) ;
  ajoutée à son chemin, elle la prépare.

## 2026-10-02 — Tableau des minutes : un bloc par compagnie, sa ligne en total

Demande : « utilise cette ligne comme ligne récap / total pour les
compagnies, et rends le tableau bien plus digeste visuellement et plus beau ».

- **La ligne d'une compagnie est son total**, pour toutes les compagnies : la
  somme de ses classes, service par service (par vol, ou sur la journée), son
  armement (toujours modifiable là), et son total. Un point rouge signale des
  valeurs à renseigner dans ses classes.
- **Un bloc par compagnie**, sa ligne total en tête, ses classes en retrait
  dessous, **repliées** tant qu'on ne les ouvre pas (un clic sur la
  compagnie ; « Tout déplier / Tout replier » ; la recherche ouvre ce qu'elle
  trouve). Le tableau se lit d'abord en une ligne par compagnie.
- **Plus calme à lire** : pastille de compagnie, plus de zébrage ni de « · »
  dans les cases où une commande ne passe pas (vides), colonne de
  l'armement hachurée sur les classes, première colonne figée au défilement
  de côté, « Total journée » toujours en bas, aligné sous les minutes ; le
  tableau prend toute la largeur de l'écran.
- `echanges.js` (`lignesCie` : sommes, totaux sans double compte),
  `reglages.js`, `reglages.css` ; v1 et v2. Tests : `tests/recap.test.cjs`,
  `tests/recap-compagnie-browser.cjs` ; `nav.deplier` pour les tests qui
  règlent une classe.

## 2026-10-02 — Tableau des minutes : une ligne récap par compagnie (armement)

Demande : « lie les man-hours de l'armement dans le tableau des man-hours :
une ligne récap compagnie, avec tous les services dont les man-hours sont sur
l'ensemble de la compagnie et non sur les classes ».

- Sous les classes de chaque compagnie, une ligne **« AF · toute la
  compagnie »** : chaque service qui travaille par compagnie (l'armement) y
  a sa colonne — minutes par vol, effectif de l'équipe qui la coche, durée ;
  sur la journée, minutes × départs de la compagnie, comptées dans les
  totaux. Sur les lignes des classes, la colonne renvoie à la compagnie (↓).
- **Relié** : la valeur saisie est celle de la fiche de l'armement (Mon
  unité › Armement) ; vide, ou égale à « toutes les compagnies », elle suit la
  valeur commune ; « Annuler » du tableau revient en arrière ; l'effectif se
  règle aussi d'ici. Le classeur Excel du barème n'a pas cette colonne
  (l'armement se règle dans la feuille « Par compagnie »).
- `echanges.js` (`recapManMinutes` : `lignesCie`), `reglages.js` (rendu,
  saisie `recap-cie`), `sim.js` (`parCompagnie`, `minutesCompagnie`),
  `reglages.css` ; v1 et v2. Tests : `tests/recap.test.cjs`,
  `tests/recap-compagnie-browser.cjs`.

## 2026-10-02 — Jeu d'essai : sans QR ni DL, des vols pour vos compagnies

Demande : « supprime de la simulation QR et DL et rajoute des vols des
compagnies que j'utilise pour la prépa, comme ça je peux bien paramétrer
l'armement ».

- **QR et DL quittent le jeu de démonstration.** Leurs vols sont remplacés,
  aux mêmes heures et volumes, par des vols d'AF, FWI et CRL, déjà dans le
  jeu : toujours 12 départs et 6 retours (fictifs).
- **QR et DL quittent votre état**, une fois au chargement, annulable
  (migration « sans-qr-dl ») : leurs cases cochées, ajouts, retraits, chemins
  à elles, durées et listes du handling, minutes d'armement.
- **Des vols d'essai pour vos compagnies.** Tant que le programme est celui
  de démonstration, chaque compagnie que vos équipes préparent ou que vous
  avez ajoutée, sans départ au programme (EZY, RAM, DAH…), reçoit deux départs
  et un retour d'essai, avec seulement les classes que vous préparez
  (`OrlyDemo.compagniesUtilisees`, `OrlyDemo.completer`). Ils arrivent dès
  qu'une compagnie est cochée ou ajoutée, sans recharger ; l'en-tête des Vols
  le dit (« Jeu de démonstration + vols d'essai : DAH, EZY, RAM »). Un
  programme importé n'est jamais complété.
- Tests : `tests/jeu-essai.test.cjs`, `tests/jeu-essai-browser.cjs` ; les tests
  d'échanges Excel lisent un programme figé (`tests/vols-fixture.cjs`) ; les
  tests qui citaient DL ou QR citent FWI ou CRL ; comptes mis à jour
  (24 commandes au lieu de 34).
- v1 et v2 (`vols-demo.js`, `sim.js`).

## 2026-10-02 — Armement : une case pour chaque compagnie dont le chemin y passe, avec ou sans vol

Retour d'usage : « dans le chemin EZY, l'armement est bien présent, et je ne
peux pas faire apparaître la case EZY ». Deux règles cachées l'empêchaient :
- les cases d'armement naissaient des **vols** du programme : une compagnie
  ajoutée à la main (EZY), sans vol au programme, n'en avait jamais ;
- une compagnie n'avait sa case que si une équipe préparait déjà ses repas.

La règle devient celle de tous les services : **une compagnie a sa case
d'armement dès qu'un de ses chemins passe par l'armement** (`compagniesParService`
remplace `volsAArmer` et `compagniesConstruites`). Sans vol au programme, la
case est là, à 0 vol, et la fiche le dit. Une compagnie dont aucun chemin ne
passe par l'armement n'a pas de case, et la fiche la nomme. Le handling ne
charge toujours que les vols dont une commande est préparée.

- v1 et v2 (`moteur/production.js`, `ateliers.js`, `unite.js`) ;
  `tests/categories.test.cjs`, `tests/categories-browser.cjs` ; README,
  `docs/MODELE_ATELIERS.md`.

## 2026-10-02 — Une commande : la liste de gauche défile correctement

Retour d'usage : « bug de scrollage sur la barre de scroll à gauche dans
“Une commande” ».

- **La liste repartait en haut à chaque clic** : choisir une commande en bas
  de liste redessine la page, et la liste revenait au début — la commande
  choisie disparaissait. Elle garde maintenant sa position ; une commande
  ouverte d'ailleurs (tableau, fiche) y est amenée en vue, sans faire bouger
  la page (`montrerCmd`).
- **Le cadre était mal découpé** : sa grille prévoyait 4 rangées pour 5 blocs
  depuis l'ajout de « Ajouter une compagnie » ; le champ de recherche se
  tassait et l'en-tête « AF » passait dessus. Le cadre est une colonne où
  seule la liste défile, quel que soit le nombre de blocs.
- v1 et v2 (`parcours.js`, `graphe.css`) ; `tests/liste-commandes-browser.cjs`
  (échoue sur l'ancien code, passe sur le nouveau).

## 2026-10-02 — Armement : chaque compagnie construite a sa case, cochable

Retour d'usage : « toutes les compagnies ont une case armement liée au
handling, et pourtant plusieurs ne sont pas cliquables ». La case d'une
compagnie était grisée tant qu'aucun handling ne la citait dans sa liste
« Compagnies chargées » — une règle cachée, sans rapport avec les chemins.

- La règle devient : **chaque départ d'une compagnie construite s'arme**
  (`volsAArmer`, qui remplace `chargeParHandling`). La liste d'un handling dit
  qui charge le vol, pas s'il s'arme ; une compagnie qu'aucun handling ne
  charge reste signalée par le calcul.
- Plus de case grisée dans l'armement, plus de note « Pas de case pour… » ni
  de bouton « Ajouter EZY au handling » : devenus inutiles.
- v1 et v2 (`moteur/production.js`, `ateliers.js`, `unite.js`) ;
  `tests/categories.test.cjs`, `tests/categories-browser.cjs` ; README,
  `docs/MODELE_ATELIERS.md`.

## 2026-10-02 — Grand nettoyage : code mort et règles CSS orphelines

Demande : « un grand nettoyage, avec beaucoup de précautions, sans rien
perdre ». Rien de visible ni de calculé ne change ; on retire seulement ce
que plus rien n'appelle.

- **Fichiers** : tous les fichiers servis sont chargés par les pages, toutes
  les docs sont citées (les audits passés restent comme historique) : aucun
  fichier retiré.
- **Fonctions jamais appelées** (v1 et v2, avec leur export) :
  `debutAvecChauffeurs`, `travailDuPoste` (`moteur/production.js`) ;
  `cheminPropre`, `completer`, `parcoursDe`, `couverture` (`parcours.js`) ;
  `ecrireCsv` (`tableur.js`) ; `canTravel` (`flow-center.js`) ; `ETAPES`
  (`icones.js`) ; l'accesseur `vivant` (`moteur/noyau.js`). Leurs tests
  unitaires partent avec elles ; celui de `canTravel` devient « un lien de
  personnel entre deux services est refusé : seuls les runners circulent »,
  la règle qu'il gardait.
- **Règles CSS orphelines** (≈ 54 par version, sélecteurs qu'aucun HTML ni
  JS ne produit) dans `ateliers`, `demarrage`, `graphe`, `histoire`,
  `interface`, `unite`, `usability`.css. Gardées exprès : les familles
  construites à la volée (`ton-*`, `etat-*`, `vf-*`, `handle-*`, `svc-*`).
- Bilan : −248 lignes de JS, −118 lignes de CSS, −43 lignes de tests.
- Preuves : 359 tests unitaires et tous les tests navigateur passent ; tour
  des 23 pages (v1) et 26 pages (v2) sans erreur ; captures avant/après des
  49 pages identiques au pixel près, hors numéro de version.

## 2026-10-02 — Armement : ajouter une compagnie au handling, d'un clic

Retour d'usage : « pourquoi je ne peux pas cliquer sur la case d'EZY dans
l'armement ? » — la case d'une compagnie est grisée quand aucun handling ne
charge ses vols (sa liste « Compagnies chargées » ne la contient pas).

- La fiche de l'armement le dit (« Pas de case pour EZY : aucun handling ne
  charge leurs vols — sa liste “Compagnies chargées” ne la contient pas »)
  et propose « Ajouter EZY à « Quais » » : la case devient cochable, et le
  handling charge ses vols. « Annuler » revient en arrière.
- La bulle de la case grisée le dit aussi.
- v1 et v2 (`unite.js`) ; `tests/categories-browser.cjs`.

## 2026-10-02 — Le handling n'est relié qu'à l'armement

Retour d'usage : « pourquoi tu as lié le handling à CF food ? Le handling est
le handling, et CF food c'est juste une zone tampon ». L'intégration de
l'armement ajoutait le handling aux chemins qui n'en avaient pas, après leur
dernière étape (chez l'utilisateur : CF food).

- Un chemin sans handling le reçoit relié à l'armement seulement ; aucune
  étape des repas ne le livre. Le calcul n'en a pas besoin : le handling
  charge les vols dont les repas sont préparés.
- Migration « handling-seul » (une fois, annulable) : les flèches des étapes
  des repas vers le handling s'en vont (`PC.delierHandling`) ; celle de
  l'armement reste.
- v1 et v2 (`parcours.js`, `sim.js`) ; `tests/armement-chemins-browser.cjs`.

## 2026-10-02 — L'armement dans tous les chemins, relié seulement au handling

Demande : « intègre pour moi l'armement sur tous les chemins et lie-le
uniquement au handling ».

- Dans chaque chemin (flux et chemins propres), l'armement est une branche
  à part : un nœud, une seule flèche, vers le handling ; aucune vers les
  repas ni depuis eux. Un chemin sans handling le reçoit après ses dernières
  étapes ; un armement placé au milieu d'un chemin en sort, et ce qui le
  livrait livre ce qu'il livrait (`PC.integrerArmement`).
- Fait pour vous au chargement, une fois, dès qu'un handling existe : chaque
  service « Armement » passe par compagnie, ses cases par classe deviennent
  des cases par compagnie (`PC.versParCompagnie`), et il entre dans tous les
  chemins. « Annuler » le défait (migration « armement-handling »).
- Fiche de l'armement : « ✓ Dans tous les chemins, en branche à part, relié
  seulement au handling », sinon « L'intégrer à tous les chemins, relié au
  handling » (un nouveau chemin, par exemple). Passer un service « par
  compagnie » l'intègre aussi, en gardant ses compagnies.
- Diagramme d'un flux : le nœud Armement compte ses compagnies cochées
  (« 1/7 compagnies »), pas les repas. Tableau des minutes : plus de colonne
  Armement (ses minutes sont dans sa fiche).
- v1 et v2 (`parcours.js`, `unite.js`, `unite.css`, `sim.js`). Tests :
  `tests/armement-chemins-browser.cjs`, `tests/categories-browser.cjs` adapté.

## 2026-10-02 — La version servie, dans l'en-tête

Retour d'usage : « je ne vois pas la version » — elle n'était qu'en bas de
Réglages › Simulation, en petit. Elle s'affiche maintenant sous « Production
ORY », sur toutes les pages (`sim.js`, `theme.css`, v1 et v2) : c'est elle
qu'on compare pour savoir si le navigateur sert la dernière mise en ligne.

## 2026-10-02 — L'armement : le réglage ne peut plus être caché

Retour d'usage : « rien de ce que tu me dis n'apparaît ». Le site publié
était à jour ; le bandeau « Passer à “une case par compagnie” » ne
s'affichait que si l'armement préparait des commandes (pas s'il était réglé
en « sert tout le monde », ou autrement).

- Le bandeau s'affiche pour tout service dont le nom contient « armement »,
  quelle que soit sa nature actuelle.
- Une fiche de service qui ne peut pas s'afficher le dit (avec le message
  d'erreur) au lieu de rester vide ; un service dont le bilan échoue reste
  dans la liste, avec son erreur.
- v1 et v2 (`unite.js`) ; `tests/categories-browser.cjs` (armement réglé en
  « sert tout le monde »).

## 2026-10-02 — Une compagnie dont rien n'est construit n'est pas simulée

Retour d'usage : « QR n'est pas présente dans les chemins, rien n'est
construit pour cette compagnie, donc je ne veux pas la simuler ; pareil pour
DL » (QR et DL venaient du programme de vols de démonstration).

- Règle : une compagnie est simulée dès qu'une équipe prépare l'une de ses
  commandes (`compagniesConstruites`, moteur v1 et v2).
- L'armement : pas de case pour une compagnie non construite ; elle n'est
  plus listée dans sa grille ni dans ses minutes ; la fiche la nomme (« Pas
  simulées : DL, QR — rien n'est construit pour elles »).
- Le handling ne charge que les vols dont une commande est préparée.
- Tests : `tests/categories.test.cjs` (v1, v2), `tests/categories-browser.cjs`,
  `tests/handling-browser.cjs` (une équipe de repas ajoutée).

## 2026-10-02 — L'armement est lié au handling, pas aux chemins des repas

Question d'usage : « comment je gère l'armement dans les chemins, dans les
flux ? En soi il est sur toutes les compagnies… l'armement est toujours lié
au handling. »

Réponse retenue : l'armement n'est pas une étape des chemins des repas. On
arme un vol, pas une classe (un vol AF en Business et en Éco s'arme une
fois), et il travaille en parallèle des repas ; les deux se retrouvent au
handling, qui charge le vol quand tout est prêt.

- Une case par compagnie pour chaque départ qu'un handling charge (sa liste
  de compagnies, ou toutes ; sans handling, tous les départs) :
  `chargeParHandling` remplace `passeParVol` (moteur v1 et v2).
- Fiche de l'armement : « Lié au handling » — quel handling, et qu'il attend
  l'armement et les repas du vol. Placé dans un flux : « il n'y sert à rien »,
  avec « Le retirer des flux ». Plus de « Faire passer un flux par ici ».
- Les cases ne dépendent plus des flux (`PC.liberer` les garde).
- Tests réécrits ; docs.

## 2026-10-02 — L'armement : une case par compagnie, liée au chemin

Retour d'usage : « pourquoi je ne le vois pas apparaître ? » — le réglage
était caché dans le menu « Ce service… » ; et : « une seule case par
compagnie pour l'armement, pas deux choix distincts, oui ou non, liée au
chemin ».

- La fiche d'un service « Armement » le propose : « Passer à “une case par
  compagnie” ». Le menu « Ce service… » dit « Il travaille par compagnie :
  une case par compagnie, selon le chemin (l'armement) ».
- Plus de catégories multiples : un réglage par service ; une colonne dans la
  grille des équipes, une case par compagnie.
- Liée au chemin : seules les compagnies dont une commande passe par
  l'armement (son flux le traverse) ont une case ; les autres sont grisées.
  Aucun chemin : la fiche le dit, avec « + Faire passer un flux par ici… ».
  L'armement sort du flux : ses équipes lâchent ces cases.
- Minutes par vol : « Toutes les compagnies », puis compagnie par compagnie ;
  sans minutes, le calcul le signale.
- Excel : feuille « Par compagnie » (remplace « Catégories »).
- Moteur (`passeParVol`), `ateliers.js`, `unite.js`, `unite.css`,
  `parcours.js` (`liberer`), `echanges.js` ; v1 et v2. Tests réécrits.

## 2026-10-01 — Un service qui travaille par catégories à lui (l'armement)

Retour d'usage : « l'armement est un service qui ne travaille pas en fonction
de BC, PC, Éco, SPML, mais en fonction d'autres catégories » — les trolleys
bar, le matériel (sachets de thé, café…), avec un travail par vol selon la
compagnie.

- Fiche d'un service : « Ce service… travaille par catégories à lui ». On crée
  ses catégories, et on donne leurs minutes par vol dans un tableau
  compagnies × catégories (« Toutes les compagnies » = la valeur par défaut ;
  case vide = cette valeur ; 0 = pas cette catégorie pour la compagnie).
- Ses équipes cochent compagnie × catégorie (« AF · Trolleys bar ») dans leur
  grille, comme les autres cochent compagnie × classe.
- Moteur (v1 et v2) : `classesCategories`, une commande `AF/@TB` par
  compagnie et catégorie, minutes par vol × vols, échéance du vol ; le
  handling l'attend pour charger le vol ; le service n'est pas un trou sur le
  chemin des repas. Libellés en clair (`declarerCategories`, `nomCabine`).
- Excel : feuille « Catégories », et `AF/@TB` dans « Fabrications ».
- Tests : `tests/categories.test.cjs` et `tests/v2/categories.test.cjs`,
  `tests/categories-browser.cjs` ; `tests/excel-browser.cjs` adapté.

## 2026-10-01 — À la chaîne seulement pour les commandes qui passent par l'étape

Retour d'usage : une équipe fait Prépa + Montage pour CRL et TX PC, puis le
Montage seul pour RAM et AH YC ; cocher RAM et AH YC les cochait aussi dans
la Prépa, alors que leur chemin n'a pas de Prépa.

- Moteur (v1 et v2) : la Prépa n'est faite à la chaîne que pour les
  commandes dont le chemin y passe ; pour les autres, pas de minutes de
  Prépa (avant : elles étaient comptées).
- `PC.passePar(etat, cmd, service)` ; `fusionneePar` et `chaines` ne
  retiennent que ces commandes (diagrammes, « Qui prépare quoi », récap).
- Fiche de la Prépa : la carte de l'équipe ne montre cochées que les
  commandes faites à la chaîne ; les autres sont grisées (« cette équipe
  n'en fait que le Montage »). Au Montage, ⛓ marque les commandes faites à
  la chaîne ; le bilan de temps dit lesquelles le sont et lesquelles non.
- Tests : `tests/chaine-partielle.test.cjs` (v1) et
  `tests/v2/chaine-partielle.test.cjs`, `tests/chaine-services-browser.cjs`.

## 2026-10-01 — Hors du flux, pas cochable ; l'équipe à la chaîne dans ses deux services

Retours d'usage : « quand j'enlève un atelier dans les chemins il est toujours
cochable » ; « si AF prépa et montage sont liés, il faut que l'atelier existe
à la fois dans prépa et dans montage, et qu'il soit modifiable dans les 2
services ».

- Une commande dont le flux ne passe pas par un service ne se coche plus
  dans ses équipes (case grisée, désactivée). Pour la préparer ici, la fiche
  du service propose « + Faire passer un flux par ici… » : le service entre
  dans le flux choisi, et ses commandes se cochent.
- Retirer un atelier d'un chemin (Une commande, le modèle d'un flux) : ses
  équipes lâchent aussi les commandes qui n'y passent plus (`PC.liberer`).
- Une équipe à la chaîne (ex. « Montage AF » qui fait aussi la Prépa) est
  aussi dans la fiche de la Prépa, sous « ⛓ À la chaîne : cette équipe fait
  aussi Prépa », avec tous ses réglages : la modifier là la modifie au
  Montage (c'est la même). Un lien ramène à sa fiche au Montage.
- v1 et v2 (`parcours.js`, `unite.js`, `unite.css`). Tests :
  `tests/chaine-services-browser.cjs`, `tests/flux-retrait-browser.cjs`,
  `tests/mon-unite-browser.cjs` adapté.

## 2026-10-01 — Un service retiré d'un flux : ses équipes lâchent ses commandes

Retour d'usage : « j'ai enlevé la cuisine de la branche éco, mais quand je
vais dans le service cuisine je peux encore cocher la case ». Retirer un
service d'un flux ne touchait que le dessin : ses équipes gardaient les
commandes de ce flux, toujours cochées (et leur travail compté).

- `PC.liberer(etat, service, classes)` (`parcours.js`) : les équipes du
  service lâchent les commandes dont le chemin ne passe plus par lui. Appelé
  quand on retire un service d'un flux (Mon unité › Flux), quand on répond
  « Retirer … de ce flux » sous une grille, et quand un service qui sert tout
  le monde quitte un flux.
- Une saisie déjà faite (le flux changé avant ce correctif) : la fiche du
  service le signale (« 2 commandes sont encore cochées ici (AF YC, TX YC),
  mais leur flux ne passe plus par Cuisine ») avec « Les retirer de ses
  équipes » ; ces cases sont en rouge pointillé avec ⚠.
- Une commande dont le flux ne passe pas par le service : sa case est
  grisée ; la cocher demande toujours s'il faut ajouter le service au flux,
  et « Annuler : ne pas la préparer ici » la décoche (avant : « Ne rien
  changer » la laissait cochée).
- v1 et v2 (`parcours.js`, `unite.js`, `unite.css`). Tests :
  `tests/flux-retrait-browser.cjs`, `tests/parcours.test.cjs`.

## 2026-10-01 — Le jour d'une équipe, chaque choix par son nom

Dans la fiche d'une équipe (Mon unité › Services et équipes), le menu du
jour disait « la veille » devant J-2 et J-3. Il dit maintenant « jour du vol
(J) », « la veille (J-1) », « l'avant-veille (J-2) », « 3 jours avant (J-3) ».
Fichiers : `unite.js`, `v2/unite.js`, `tests/condition-browser.cjs`.

## 2026-10-01 — Règle ⚡ : l'autre équipe peut absorber la charge

Retour d'usage : les personnes d'une équipe au repos ne vont pas forcément
sur l'autre atelier ; il peut simplement absorber la charge. La phrase dit
maintenant où vont ses personnes : « ne viennent pas : elle absorbe la
charge » (proposé par défaut), « y vont aussi, en renfort », ou « vont en
renfort à … ». Moteur (`absorbe`), fiche, Excel (« Sinon, personnes à » :
`aucune`), budget de la v2 (personne au repos non planifiée : rien), v1 et
v2. Tests et docs mis à jour.

## 2026-10-01 — Une équipe qui ne travaille que certains jours (v1 et v2)

Demande : « s'il y a tant de vols Air France, une personne est consacrée
entièrement à la prépa montage ; sinon elle est rattachée à un autre
atelier », très visuel, simple et intuitif. Une seule forme de règle, qui se
lit comme une phrase dans la fiche de l'équipe : « ⚡ Cette équipe ne
travaille que si [AF] a au moins [6] [vols] ce jour-là. Sinon, ses commandes
passent à [Montage général] et ses personnes à [la même équipe]. »

- Moteur (`moteur/production.js`, `v2/moteur/production.js`) :
  `compteDuJour`, `appliquerConditions` ; joué au début de `simuler` sur les
  vols du jour ; commandes insérées par échéance chez l'équipe qui reprend,
  personnes ajoutées à celle qui renforce ; chaînes suivies sans boucle ;
  sans issue, l'équipe garde ses commandes. Le résultat porte `conditions`.
- Fiche de l'équipe (`ateliers.js`, `unite.js`, v1 et v2) : bouton « ⚡ Ne
  travailler que certains jours… », la phrase à menus, le constat du jour
  (« AF a 4 vols (au moins 6) → elle ne travaille pas ; ses commandes vont
  à… »), badge ⚡, carte en pointillés un jour de repos. Enregistrement :
  règle bornée, retirée si l'équipe qui reprend disparaît ou change de
  service.
- Excel (`echanges.js`, v1 et v2) : colonnes « Ne travaille que si », « Sinon,
  commandes à », « Sinon, personnes à ».
- Budget (v2) : les personnes d'une équipe au repos sont payées à la
  vacation de l'équipe qu'elles renforcent.
- Tests : `tests/conditions.test.cjs` et `tests/v2/conditions.test.cjs` (même
  jeu pour les deux versions), `tests/condition-browser.cjs`.
- Docs : `docs/MODELE_ATELIERS.md`, `docs/FORMATS_EXCEL.md`, `README.md`.

## 2026-10-01 — Version 2 : reprendre le travail de la version 1

Le plan : bien paramétrer la v1, puis passer à l'entraînement (calage) dans
la v2. La v2 ne copiait la v1 qu'à sa première ouverture : la page
Sauvegarde de la v2 propose maintenant « Reprendre le travail de la
version 1 » (plan, équipes, flux, minutes, réglages), en gardant ce qui
n'existe que dans la v2 (budget, taux).

Fichiers : `v2/stockage-v2.js`, `v2/sim.js`, `v2/index.html`,
`v2/secours.html`, `tests/v2-browser.cjs`, `docs/V2.md`.

## 2026-10-01 — Version 2 : le calage sur un mois réel

Demande : donner au site tous les éléments d'un mois, rejouer, comparer au
réel et améliorer le modèle pour « entraîner » la simulation au maximum.

- `v2/calage.js` : lecture d'un classeur de calage (Vols, Planning,
  Pointages, Labor cost, par date) ; chaque jour rejoué avec les vols et les
  équipes du planning (chaque équipe ne garde que les commandes qui volent ce
  jour-là) ; le réel d'un service = heures pointées au-delà du planning ;
  ajustement d'un facteur de vitesse par service (grille puis affinage),
  apprentissage sur 75 % des jours, vérification sur le reste.
- Page **Réglages › Calage sur le réel** : modèle du classeur, import (en
  mémoire seulement), progression, résultat par service (facteur, erreur
  avant / après, tendance), jour par jour, « Appliquer ces facteurs au
  barème ».
- `docs/CALAGE.md` : format, méthode, limites (seuls les jours avec heures
  sup renseignent la vitesse).

Fichiers : `v2/calage.js`, `v2/budget.css`, `v2/onglets.js`, `v2/sim.js`,
`v2/index.html`, `tests/v2/calage.test.cjs`, `tests/v2-calage-browser.cjs`,
`docs/CALAGE.md`, `docs/V2.md`.

## 2026-10-01 — Version 2 : le budget de la main-d'œuvre et les heures sup

Retour d'usage : le siège donne un budget mensuel de labor cost ; le
contrôleur de gestion le partage par service et par jour selon les vols (et
le remplissage pour certains services) ; le chef de service planifie face au
budget du jour ; une personne est payée sa vacation entière, les heures sup
×1,25 dans un plafond par jour.

- Moteur v2 : option `heuresSup` — l'équipe en retard reste jusqu'au
  plafond ; chaque équipe porte sa présence et ses heures sup.
- Nouvelle partie **Budget** (v2) : *Budget du jour* (par service : budget,
  vacations, heures sup, coût, écart ; composition des équipes par
  catégorie ; « Et avec une personne de plus ? » rejoue la journée et
  compare) et *Paramètres financiers* (taux par catégorie, heures sup,
  mois, budgets mensuels aux vols ou au remplissage, capacité des avions).
- Tuile Budget sur l'accueil, clé `ory-budget-v1` dans la sauvegarde.
- Valeurs d'exemple fictives seulement.

Fichiers : `v2/budget.js`, `v2/budget.css`, `v2/moteur/production.js`,
`v2/ateliers.js`, `v2/sim.js`, `v2/onglets.js`, `v2/icones.js`,
`v2/demarrage.js`, `v2/theme.css`, `v2/index.html`,
`tests/v2/heures-sup.test.cjs`, `tests/v2/budget.test.cjs`,
`tests/v2-budget-browser.cjs`, `docs/V2.md`.

## 2026-10-01 — Version 2 : une copie du site pour aller plus loin

Demande : dupliquer la simulation actuelle sur le site, pour avancer sur une
version perfectionnée (paramètres financiers, moteur amélioré) sans toucher
la version 1.

- `v2/` : copie complète des fichiers servis, à l'adresse `…/v2/`.
- `v2/stockage-v2.js`, chargé en premier : la v2 range ses données à part
  (`ory-v2:`) ; à la première ouverture, elle part d'une copie du travail de
  la v1, puis les deux ne se touchent plus.
- En-tête : « Version 2 » dans la v1, « Version 2 · en construction —
  revenir à la v1 » dans la v2 ; la page d'accueil du projet propose les deux.
  Sur un écran étroit, le badge se réduit à « Version 2 ».
- `outils/empreinte.cjs` : les pages de `v2/` ont leurs empreintes, leurs
  chemins se lisent depuis leur dossier.
- `docs/V2.md` : fonctionnement, règles de travail (la v1 ne reçoit plus que
  des corrections ; chiffres financiers fictifs dans le dépôt), et ce qui est
  prévu : coûts de la main-d'œuvre et des retards, heures sup et renforts,
  aléas, optimisation automatique.
- `tests/v2-browser.cjs`.

Fichiers : `v2/` (nouveau), `index.html`, `accueil.html`, `theme.css`,
`outils/empreinte.cjs`, `tests/v2-browser.cjs`, `docs/V2.md`, `README.md`.

## 2026-10-01 — Défilement : on ne sort plus de la page par le bas

Retour d'usage : « quand tu scrolles trop fort, tu sors de la plage vers le
bas ».

- Les listes collées en haut d'une vue (services et flux de Mon unité,
  commandes de « Une commande ») avaient une hauteur fixe (`100vh − 140 px`)
  plus grande que la place sous l'en-tête, qui a grandi : un défilement
  appuyé emportait la vue, la liste passait sous les onglets et un vide
  apparaissait en bas. Leur hauteur suit maintenant l'en-tête, mesuré
  (`--haut-entete`, recalculé à chaque page et au redimensionnement).
- Une liste arrivée au bout ne fait plus défiler la vue derrière elle, et la
  page elle-même ne rebondit plus (pavé tactile) : `overscroll-behavior`.

Fichiers : `sim.js`, `unite.css`, `graphe.css`, `theme.css`, `index.html`.

## 2026-09-30 — À la chaîne : deux services fusionnés se voient partout

Retour d'usage : « les fusions entre deux services comme Prépa et Montage,
on ne les remarque pas visuellement, et cela rend la chose galère ». La
fusion n'était dite que dans « Plus de réglages », une puce du récap et un
⛓ minuscule dans la grille.

- Une couleur à elle, rose (`--chaine`), la même partout.
- **Diagrammes** (Flux de production, Une commande, liens de l'unité) : un
  halo autour de chacun des deux services, un trait épais de l'un à l'autre,
  et au-dessus de chacun « ⛓ + Prépa à la chaîne · 2/27 » / « ⛓ à la chaîne
  → Montage ». Composant : `groupes()` dans `graphe.js` ; données :
  `OrlyParcours.chaines(etat, parcours, commandes)`.
- **Services et équipes** : dans la liste, « ⛓ + Prépa à la chaîne » sous le
  Montage, « ⛓ avec Montage à la chaîne » sous la Prépa ; dans chaque fiche,
  un encadré qui dit qui fait quoi, pour quelles commandes, avec « Ouvrir
  l'autre service → » ; sur l'équipe, un badge, et le réglage « À la chaîne
  avec l'étape d'avant ? » sort de « Plus de réglages » ; les cases de la
  grille faites à la chaîne sont en rose.
- **Semblable** : une ligne robot partagée entre équipes a son badge
  (« ⇄ ligne partagée avec … »).
- **Planning des équipes** : « Montage AF ⛓ +Prépa », barres roses, détail des
  minutes (Prépa + Montage) au survol.
- **Une commande** : le panneau du service fusionné et celui du Montage le
  disent en rose ; le récap et « Parcours des commandes » prennent la même
  couleur.

Fichiers : `graphe.js`, `graphe.css`, `parcours.js`, `unite.js`, `unite.css`,
`ateliers.js`, `ateliers.css`, `flow-center.js`, `sim.js`, `theme.css`,
`index.html`, `tests/fusion-browser.cjs`, `README.md`.

## 2026-09-30 — Une commande : son chemin, relié aux flux et aux services

Retour d'usage : « Chemins n'est pas très bien lié aux parties Flux de
production et Services et équipes ».

- **Chemins** devient **Une commande** et entre dans Mon unité, après
  Services et équipes (le bouton Outils avancés ouvre désormais les Cases).
  Pour que les six onglets et les outils tiennent sur une ligne, Annuler /
  Rétablir s'y réduisent à leur flèche (le mot reste dans l'infobulle).
- Une commande qui suit un flux garde la possibilité d'un chemin à elle,
  avec ses propres cases (« Ou bien : un chemin à elle… », replié).
- Une commande qui suit un **flux partagé** : un bandeau le dit (« AF ·
  Business suit le flux « Complet », comme N autres commandes ») avec
  « Modifier ce flux » (ouvre Flux de production) et « Seulement pour AF ·
  Business : lui faire sa variante ». Le flux n'y est plus modifiable par
  mégarde : relier, retirer un lien ou un service renvoie à ces deux gestes.
- Sur chaque service du chemin : « Ouvrir le service X → » (sa fiche, ses
  équipes).
- Liste des commandes : « flux NOM », « chemin à elle » ou « pas de flux »
  sous chacune.
- Fiche d'un service : **Flux qui passent ici**, un clic ouvre le flux.
  Dans une équipe, chaque commande de « Dans l'ordre » ouvre son chemin sur
  ce service.
- Flux de production : « Voir le chemin d'une de ses commandes, avec ses
  équipes » ; une exception à chemin propre a « Voir son chemin ».
- Le diagramme d'un flux garde la même disposition dans les deux pages.

Fichiers : `parcours.js`, `unite.js`, `ateliers.js`, `sim.js`, `onglets.js`,
`index.html`, `graphe.js`, `graphe.css`, `unite.css`, `theme.css`,
`tests/onglets.test.cjs`, `tests/menu-browser.cjs`, `tests/mon-unite-browser.cjs`,
`tests/excel-browser.cjs`, `tests/graphe-browser.cjs`, `tests/handling-browser.cjs`, `README.md`,
`docs/MODELE_ATELIERS.md`.

## 2026-09-30 — « Qui suit ce flux » : des classes et des exceptions, en clair

Retour d'usage : la grille « les commandes qui le suivent » n'était pas
claire, et une case qu'on ne peut pas décocher déconcerte.

- La grille compagnies × classes (cases grisées, abréviations) disparaît.
- **Les classes qui le suivent** : une case par classe, qui se coche et se
  décoche ; décochée, la classe n'a plus de flux (le pas à pas le signale).
- **Les exceptions**, une par ligne, en clair : « QR · Business suit ce
  flux, alors que les Business suivent « Complet » » [La remettre sur le flux
  de sa classe] ; « TX · Économie suit « Sans cuisine + Robot » » [Voir ce
  flux] [La remettre sur ce flux].
- « Une autre commande suit ce flux : » une liste pour en ajouter une.

Fichiers : `unite.js`, `unite.css`, `tests/mon-unite-browser.cjs`, `README.md`.

## 2026-09-30 — Les flux de production : un par type, partagé

Retour d'usage : « l'outil Chemins est particulièrement utile, il permet de
dessiner les flux de chaque type de production » ; « les éco sont
pratiquement tous identiques, pareil pour les business ; ce qui change, ce
sont les ateliers, les man-hours, les personnes, le matériel — mais ce n'est
pas une science exacte ».

- **Mon unité › Flux de production** (nouvel onglet, après le pas à pas) : la
  liste des flux et, pour celui qu'on choisit, **par où il passe** — un
  diagramme où l'on tire une flèche d'un service à l'autre, ajoute ou retire
  un service — et **les commandes qui le suivent** (une grille compagnies ×
  classes ; « ★ flux de la classe » le donne à toute une classe). Un
  changement vaut pour toutes ses commandes.
- **Les variantes** : une commande qui s'écarte du flux de sa classe suit une
  variante (« Sans cuisine + Robot sans Montage »), partagée par celles qui
  s'écartent pareil, et qui s'en va quand plus personne ne la suit.
- **La grille des équipes ne devine plus l'ordre** : cocher une commande
  dans un service que son flux ne traverse pas pose la question — *ajouter
  ce service à tout le flux*, *seulement pour cette commande*, ou ne rien
  changer. Décocher la dernière équipe demande de même s'il faut retirer le
  service du flux.
- **Regrouper** : les commandes qui avaient chacune leur chemin (outil
  Chemins, ancienne grille) se regroupent d'un clic en flux — le plus suivi
  d'une classe devient son flux, les autres des variantes. Le calcul voit
  exactement les mêmes chemins.
- Légumerie, magasin : « Quels flux en ont besoin ? ».
- Le remplacement du Montage par le Robot passe par une variante partagée.
- Pas à pas : une étape « Les flux de production ».

Fichiers : `parcours.js` (flux, variantes, regroupement), `unite.js`,
`unite.css`, `ateliers.js`, `onglets.js`, `sim.js`, `echanges.js`, tests
(`grille-services.test.cjs` réécrit, `mon-unite-browser.cjs`, et quelques
tests qui supposaient un chemin partagé), `README.md`, `docs/MODELE_ATELIERS.md`.

## 2026-09-30 — Outils avancés visibles, parcours des commandes dans Résultats

Retour d'usage : « je ne trouve pas Outils avancés ». Le lien était en bas
d'une longue liste, hors de l'écran.

- Un bouton **Outils avancés** dans l'en-tête, toujours visible, à côté de
  Sauvegarde ; il se colore quand on y est.
- **Résultats › Parcours des commandes** : l'ancien tableau « Qui prépare
  quoi » quitte les outils avancés. Une ligne par commande, une colonne par
  service (équipe et heures) ; un clic sur « Prête à » la déplie en frise,
  étape par étape, avec la phrase qui dit pourquoi elle est à l'heure ou en
  retard. Ses messages vides renvoient à Mon unité.
- Les messages qui citaient encore « Qui prépare quoi » disent où aller.

Fichiers : `index.html`, `onglets.js`, `icones.js`, `parcours.js`,
`ateliers.js`, `demarrage.js`, `temps.js`, `sim.js`, `theme.css`, tests.

## 2026-09-30 — De la couleur, avec retenue

Retour d'usage : « bien mieux, mais trop monochrome ; sobre, pas monochrome ».

- Chaque partie a sa couleur (Vols bleu, Mon unité vert, Réglages violet,
  Résultats framboise) : elle teinte légèrement l'en-tête de page, le
  pictogramme, les onglets, les pastilles, les en-têtes de tableaux et les
  titres de section ; le menu montre les quatre couleurs, la partie ouverte
  s'en teinte ; un filet aux quatre couleurs signe le haut de l'écran.
- L'accueil : tuiles et pictogrammes dans la couleur de leur partie.
- La synthèse : chaque tuile prend la couleur de ce qu'elle dit (à l'heure
  vert, retard rouge, attente orange, heure bleu, travail violet, manque gris)
  — `simulation.js` pose `data-ton` sur chaque tuile.
- Mon unité : pictogrammes des services et fiche en vert.

Fichiers : `theme.css`, `simulation.js`.

## 2026-09-30 — Un habillage d'aujourd'hui

Retour d'usage : « le visuel fait trop brut de décoffrage ». Une feuille
`theme.css`, posée en dernier, change la matière sans toucher à la mise en
page :

- la police **Inter**, embarquée dans `polices/` (licence OFL jointe) : aucun
  appel à un site extérieur, le rendu est le même partout ;
- des gris doux, des bordures d'un pixel, des coins plus ronds, des ombres
  légères ; moins de gras ;
- un **en-tête clair** sur un voile, le menu en commande segmentée ;
- des onglets soulignés, des boutons et des champs modernes (anneau de focus,
  survol, bouton principal plein) ;
- l'accueil, la synthèse, les réglages, Mon unité et les départs en cartes ;
  les heures en chiffres alignés plutôt qu'en police machine ;
- la page `accueil.html` suit le même habillage.

Les couleurs qui ont un sens (étapes, classes, à l'heure / attente / retard)
gardent leur sens. Au passage, les messages qui citaient encore l'ancien
menu (« Organisation › Chemins », « Données › … ») disent Mon unité et Vols.

Fichiers : `theme.css`, `polices/` (nouveaux), `index.html`, `accueil.html`,
`ateliers.js`, `flow-center.js`, `parcours.js`, `plan-editor.js`,
`reglages.js`, `sim.js`, `simulation.js`.

## 2026-09-29 — Mon unité : tout le paramétrage, service par service

Retour d'usage : « simplifier au maximum le paramétrage des services et des
ateliers, pour que quelqu'un qui connaît uniquement l'unité puisse paramétrer
entièrement la simulation ». Choix : tout refondre, avec une grille à cocher.

- **Le menu** : Accueil · Vols · **Mon unité** · Réglages · Résultats. Plus de
  « Chemins », « Cases », « Qui prépare quoi », « Liens entre services » dans
  le menu : ils restent, pour les cas rares, dans **Outils avancés** (un lien
  discret en bas de la liste des services).
- **Mon unité › Pas à pas** : ce qu'il reste à faire avant de simuler, dans
  l'ordre, chaque service avec ce qui lui manque ; chaque point mène à sa fiche.
- **Mon unité › Services et équipes** : la liste des services, et la fiche de
  celui qu'on choisit — ce qu'il fait (équipes, robot, sert tout le monde,
  plonge, chargement), ses équipes (nom, heure, jour, personnes) et, pour
  chacune, une **grille compagnies × classes à cocher** ; ses minutes de
  travail par vol. Créer, renommer, placer sur le plan, supprimer un service :
  au même endroit.
- **Les chemins suivent les coches** (`parcours.js`, « la grille à cocher ») :
  cocher fait entrer le service dans le chemin de la commande, à sa place
  (d'après les autres chemins, les modèles types, puis les liens de l'unité,
  sans jamais fermer de boucle ; une salle annexe se place comme son service) ;
  décocher la dernière équipe l'en fait sortir. Une commande se prépare une
  fois par service : la cocher ailleurs l'y déplace. L'ordre suit les départs.
- La fiche d'une case s'intègre à la fiche du service (« Plus de réglages »),
  sans répéter le nom, l'heure ni les personnes ; le barème d'un service se
  règle dans sa fiche (`reglages.js` : `blocService`, `ficheTemps`, `ecouter`).
- Les liens « Décrire l'organisation », « + Une équipe » (plan, contrôles)
  mènent à Mon unité.

Fichiers : `unite.js`, `unite.css` (nouveaux), `parcours.js`, `ateliers.js`,
`reglages.js`, `onglets.js`, `demarrage.js`, `sim.js`, `index.html`, tests
(`grille-services.test.cjs`, `mon-unite-browser.cjs`, `nav.cjs`, menu),
`README.md`.

## 2026-09-29 — Jeu d'essai complet et campagne de simulations (BUG-054)

Retour d'usage : « ajouter toutes les valeurs possibles et cohérentes pour
tester le modèle, récupérer les résultats, regarder s'ils sont cohérents ».

- Un jeu d'essai d'une journée type (29 vols, 24 cases, 2 chemins, barème tiré
  des coefficients du classeur, robot à une ligne, handling, plonge à deux
  équipes, boucle du matériel) — gardé hors du dépôt (données de l'unité).
  Chargé dans le site, il donne exactement le calcul direct du moteur.
- 26 essais, un réglage à la fois, avec le sens attendu de chaque effet :
  tous cohérents une fois lus correctement (« travail fourni » ne compte que
  le travail fini).
- **BUG-054** — une plonge par vol à deux équipes (matin, soir) lavait chaque
  vol deux fois : travail et matériel propre doublés. Les équipes se
  partagent maintenant les retours. Test : `tests/plonge-equipes.test.cjs`.

Fichiers : `moteur/production.js`, tests, `BUGS.md`.

## 2026-09-29 — Améliorer l'existant, lot 2 : un moteur vérifié au hasard (BUG-052, BUG-053)

Des règles qui doivent toujours tenir, vérifiées sur 2 000 organisations tirées
au hasard (cases, effectifs, heures, jours, robot partagé ou non, cases à la
chaîne, plonge au débit ou par vol, boucle du matériel) :

- aucune exception, aucun nombre impossible ;
- les lots d'une case l'un après l'autre ; une ligne robot, un lot à la fois ;
- personne ne commence avant son amont ; rien ne finit après le poste ;
- à l'heure + en retard + pas finies = commandes suivies ; aucun stock négatif.

Ce que le tirage a trouvé :

- **BUG-052** — une seule case à 0 personne, un robot sous son effectif ou une
  plonge dont aucun tunnel ne tourne **effaçait tous les résultats** de la
  journée. Désormais la case ne produit rien, c'est dit dans les Contrôles, et
  le reste se calcule (codes `sans-personne`, `robot-arret`, `plonge-arret`).
- **BUG-053** — une plonge au débit sans personne faisait planter la journée
  (« durée infinie »). Elle ne lave plus rien.

Après correction : 2 000 journées, 0 règle enfreinte. Le tirage devient un
test permanent, `tests/invariants.test.cjs` (150 journées, graine fixe).

Fichiers : `moteur/production.js`, tests, `BUGS.md`.

## 2026-09-29 — Améliorer l'existant, lot 1 : ce que le site montrait de travers

Retour d'usage : « on perfectionne ce que l'on a ». Audit sur un état
réaliste (34 commandes, un chemin chacune, 33 cases, handling, plonge par vol,
boutique, robot, case à la chaîne), page par page : aucune erreur, calcul en
8 ms, une modification en 45–65 ms. Ce qui a été corrigé :

- **Les messages s'effacent** (« Robot : il remplace… », « Enregistré. ») :
  ils restaient affichés de page en page, jusque dans les résultats. Sur les
  chemins, ils ne s'affichent plus deux fois.
- **Planning des équipes** : les heures se chevauchaient (« J-1 04:00J-1 06:00 »).
  Elles sont espacées d'au moins 64 px, le jour ne s'écrit qu'une fois par jour,
  minuit est marqué en pointillé.
- **Commandes « pas finie »** : la cause s'écrit dessous — « le poste de « X »
  finit avant », « « X » manque de matériel propre », « attend « S » ».
- **« En retard » et « pas finie » ne se confondent plus** : la synthèse disait
  « 3 commandes en retard » et « retard le plus long : aucun ». Deux lignes
  distinctes désormais (moteur : `enRetard`, `pasFinies`).
- **Synthèse** : durées longues en heures (« 22 h 09 » au lieu de « 1329 min ») ;
  « Vol le plus en retard : — aucun vol chargé » au lieu d'un « aucun » rassurant.
- **Plan rejoué** : l'horloge dit « J 00:00 » sur une journée qui commence la veille.
- **Temps de travail** : « à remplir » seulement pour un service dont une case
  lit le barème (plus de fausse alerte sur le handling ou les quais) ; badges
  décollés du nom.
- **Contrôles** : la page dit d'abord ce que le calcul signale, en séparant
  « à corriger dans l'organisation » (compté dans le badge) de « ce que la
  journée montre » (retards, postes trop courts : des résultats). Quand chaque
  commande a son chemin, les défauts des liens entre services ne sont plus des
  alertes : ils ne servent pas au calcul, et c'est dit.
- Tests : `tests/lisibilite-browser.cjs` ; réglages mis à jour.

Fichiers : `moteur/production.js`, `ateliers.js`, `ateliers.css`, `parcours.js`,
`simulation.js`, `reglages.js`, `reglages.css`, `sim.js`, `flow-center.js`,
`flow-center.css`, tests.

## 2026-09-29 — Une seule ligne robot, partagée par le matin et l'après-midi

Retour d'usage (après l'analyse d'Astra) : « le robot est une seule ligne
physique, partagée par l'équipe robot du matin et l'équipe de l'après-midi,
avec une pause entre 12:15 et 13:00 ». Jusqu'ici, deux cases Robot faisaient
deux robots : la capacité était comptée deux fois.

- Les cases Robot d'un même service tournent sur **une seule ligne** : un lot
  à la fois, dans l'ordre des demandes. L'attente de la ligne est comptée et
  dite dans la fiche.
- **Arrêts de la ligne** (12:15–13:00 par défaut), chaque jour, pour toutes
  les équipes de la ligne : saisis dans une fiche, recopiés sur les autres.
- « Un second robot : sa propre ligne » pour une vraie deuxième machine.
- Récap des cases (« ligne partagée ») ; Excel : colonnes « Ligne robot » et
  « Arrêts de la ligne » de la feuille Ateliers.
- Tests : `tests/robot-ligne.test.cjs` (moteur), Excel,
  `tests/robot-ligne-browser.cjs`.

Fichiers : `moteur/production.js`, `ateliers.js`, `echanges.js`,
`ateliers.css`, tests, docs.

## 2026-09-29 — Deux étapes à la chaîne dans une case (Prépa + Montage)

Retour d'usage : « l'étape prépa et montage faite en même temps : une personne
dresse un plat puis le passe et l'autre fait le montage directement », « une
fusion des 2 cases, uniquement sur certaines compagnies », et pour le temps :
« si c'est 1 personne, la somme des 2 ; à 2 ou 3, le max ».

- Une case qui prépare peut faire **aussi l'étape d'avant**, pour ses
  commandes seulement (`fusion`). Ses commandes quittent les cases de cette
  étape ; les autres compagnies gardent leurs deux cases.
- Durée : seule, une personne fait **Prépa + Montage** ; à plusieurs, elles se
  répartissent entre les deux postes (au moins une à chacun) et le plus lent
  donne le rythme : min sur k de max(Prépa ÷ k, Montage ÷ (n − k)). La fiche le
  chiffre (« 1 au Prépa, 1 au Montage »).
- La case attend la cuisine, pas une prépa qui n'existe plus ; l'étape n'est
  pas un « trou » ; ce qui suivait la Prépa attend la case qui l'a faite.
- Partout : fiche de la case (« À la chaîne avec l'étape d'avant ? »), récap
  des cases (« + Prépa à la chaîne »), « Qui prépare quoi », chemin (nœud
  « à la chaîne · Montage AF »), Excel (colonne « À la chaîne avec »).
- Tests : `tests/fusion.test.cjs` (moteur), Excel, `tests/fusion-browser.cjs`.

Fichiers : `moteur/production.js`, `ateliers.js`, `parcours.js`, `echanges.js`,
`ateliers.css`, tests, docs.

## 2026-09-29 — On peut de nouveau taper une heure dans le Récap des cases (BUG-051)

Retour d'usage : « quand j'essaie de modifier les horaires dans le récap des
cases, ça rentre le premier chiffre, puis la page revient en haut : je ne
peux pas entrer 14, ça garde le 1 ».

- Un champ d'heure envoie « change » dès le premier chiffre (« 1 » → 01:00).
  L'enregistrement redessinait le tableau et arrachait le champ. Une heure
  **tapée** s'enregistre maintenant en quittant le champ, ou sur Entrée ; une
  heure posée par programme (import, tests) s'enregistre tout de suite, comme
  avant. Vaut pour tous les champs d'heure des cases.
- Le Récap des cases garde son défilement et le champ où l'on est quand il se
  redessine.
- `tests/saisie-heure-browser.cjs` : frappe touche par touche dans le récap
  (en bas d'un tableau de 30 cases) et dans une fiche, Entrée, passage d'une
  heure à l'autre, défilement conservé.

Fichiers : `ateliers.js`, tests, `BUGS.md`.

## 2026-09-29 — Retours le lendemain (J+1), et J+1 comparé à la planche retour

Retour d'usage : « en fait c'est J+1, pas J+2 », et « c'est intéressant de
pouvoir choisir si on simule avec la planche retour ou en J+1 ».

- La source automatique devient **J+1** (`materiel.retours = 'j1'`) : chaque
  départ revient le lendemain, à son heure de départ (+ 24 h), plus le délai
  après atterrissage ; les retours se nomment « AF1080 (J-1) ». Un réglage
  `j2` enregistré se lit `j1` (site, sauvegarde et Excel : « J+2 » comme
  « J+1 » ou « lendemain »).
- **⇄ Comparer J+1 et planche retour** : sur Réglages › Réglages de la
  simulation, Données › Planche retour et Résultats › Comparer. La même journée
  est calculée deux fois (A : J+1, B : planche retour) et retenue dans la
  comparaison ; le réglage choisi n'est pas modifié.
- La comparaison porte désormais la source des retours (« Ce qui a changé »)
  et la plonge (« Ce que ça donne ») : matériel revenu des vols, plus longue
  attente à la plonge, sale non lavé en fin de journée.
- Tests : moteur, Excel, comparaison et `tests/planche-browser.cjs`.

Fichiers : `moteur/production.js`, `ateliers.js`, `sim.js`, `comparaison.js`,
`echanges.js`, `index.html`, tests, docs.

## 2026-09-29 — Retours à la plonge : J+2 ou planche retour ; un onglet pour tous les réglages

Retour d'usage : « deux options pour la temporalité de la plonge : le retour
des vols se fait automatiquement 2 jours après leur départ ; ou il se prévoit
grâce à la planche retour du handling », et « un onglet regroupant tous les
réglages de la simulation ».

- **D'où viennent les retours ?** (`materiel.retours`, moteur `sourceRetours`)
  - `programme` (par défaut, comme avant) : les lignes « retour » du programme
    de vols, à leur arrivée plus le délai après atterrissage ;
  - `j2` : chaque départ revient **48 h après son heure de départ** (plus le
    délai après atterrissage), avec ses classes ;
  - `planche` : la planche retour du handling. Chaque ligne donne l'heure
    d'**arrivée à l'unité** et le jour (J, J-1…), sans délai ajouté ; les
    passagers par classe sont facultatifs (vides : les classes que la compagnie
    emporte au départ). Les deux plonges (au débit et par vol) lisent la même
    source.
- **Données › Planche retour** : saisie dans le site (une ligne par vol) et
  échange Excel (feuille « Planche retour », `⇩ Excel` donne le modèle vide ;
  import refusé en bloc sur une erreur, annulable). « Utiliser la planche
  retour » la fait lire à la simulation.
- **Réglages › Réglages de la simulation** remplace « Horaires des vols » et
  « Rythme et pauses » : horaires des vols, retours à la plonge et boucle du
  matériel (sortie de la page des cases, qui y renvoie), rythme, pauses et
  présence. Les données (vols, planche, man-minutes) restent dans Données.
- Classeur des cases, feuille « Matériel » : ligne « Retours à la plonge »
  (`programme`, `J+2` ou `planche`).
- Tests : moteur (trois sources), Excel (planche, feuille Matériel),
  `tests/planche-browser.cjs` ; menu, réglages, ateliers et fumée suivent les
  nouvelles pages.

Fichiers : `moteur/production.js`, `ateliers.js`, `reglages.js`, `sim.js`,
`onglets.js`, `echanges.js`, `index.html`, `histoire.css`, tests, docs.

## 2026-09-29 — Plonge par vol : un tunnel peut laver plus vite

Retour d'usage : « une case pour dire qu'un tunnel peut nettoyer 2 fois plus
vite ; les chiffres de lavage sont rentrés pour un tunnel ». Chaque tunnel a
une vitesse (×1 par défaut, ×2 : deux fois plus vite) ; les temps par
compagnie sont ceux d'un tunnel normal. Chaque vol revenu va au tunnel qui le
rend propre le plus tôt : un tunnel rapide qui se libère un peu plus tard
peut valoir la peine d'être attendu ; à égalité, celui qui est libre depuis
le plus longtemps. Excel : colonne « Vitesse (×) » de la feuille Tunnels.
Tests moteur, Excel et navigateur.

## 2026-09-29 — Page de secours, et un démarrage qui ne peut plus tout bloquer

Retour d'usage : « ça bug encore, je ne peux pas naviguer sur le site ». Le
correctif du BUG-050 était publié (GitHub Pages, 07:45), mais un navigateur
peut garder l'ancienne page quelques minutes, et des données enregistrées
qu'il ne sait pas relire le figent à chaque chargement.

- **`secours.html`** : une page sans aucun script du site. Elle liste les
  données enregistrées dans le navigateur, les télécharge en sauvegarde
  complète (réimportable depuis Sauvegarde › Restaurer), met de côté les cases
  et chemins — ou tout — pour rouvrir le site sans elles, et les remet.
- **Démarrage** : un chargement qui ne va pas au bout laisse une marque ; le
  suivant ouvre la page de secours au lieu de se figer encore. Chaque étape du
  démarrage est isolée : une erreur dans l'une s'affiche en haut de la page
  (avec le lien vers le secours) sans empêcher les autres ni la navigation.
- Les boucles des repères horaires (planning, chronogramme d'une commande,
  frise des départs) refusent une heure infinie et sont bornées.
- Test : `tests/secours-browser.cjs`.

## 2026-09-29 — Le site ne plante plus en ajoutant des tunnels (BUG-050)

Retour d'usage : « le site fait que de crasher, j'ai essayé d'ajouter des
tunnels ». Avec une plonge par vol et la boucle du matériel, le bilan de la
plonge avait un débit infini ; le graphique des retours en faisait son
échelle et sa boucle de graduations ne s'arrêtait plus (3 Go de mémoire,
onglet planté) à chaque modification. Le bilan d'une plonge par vol n'a plus
de débit en u/h (il compte ses tunnels), et les axes des graphiques refusent
un maximum infini. Tests : `tests/temps.test.cjs`, `tests/plonge-vol-browser.cjs`
(ajouter des tunnels reste instantané, la page des stocks s'affiche) ; tour
de toutes les pages avec un état chargé : chacune en moins de 0,4 s.

## 2026-09-29 — Vols par camion, compagnie par compagnie

Retour d'usage : « les vols chargés par un camion, cela dépend de la
compagnie ». Le champ unique devient une colonne « Vols / camion » du tableau
par compagnie du handling : la ligne « Toutes les compagnies » donne la valeur
commune, chaque compagnie peut avoir la sienne. Un camion ne charge ensemble
que des vols de la même compagnie. Excel : colonne « Vols par camion » de la
feuille Handling. Tests moteur, Excel et navigateur (le tableau tient dans la
fenêtre à 1 280 px).

## 2026-09-29 — La fenêtre du handling tient dans l'écran

Retour d'usage : « la page du handling est beaucoup trop grande pour la taille
de la fenêtre ». Dans un chemin, la case s'ouvre dans une fenêtre à droite,
large de 460 px ; le tableau par compagnie du handling (neuf colonnes) et ses
créneaux la faisaient déborder jusqu'à 1 700 px, à faire défiler de côté.

- La fenêtre s'élargit (jusqu'à 760 px, 60 % de l'écran) quand la case se
  règle compagnie par compagnie (handling, plonge par vol) ; son contenu ne
  peut plus l'élargir, ce qui reste trop large défile sur place.
- Tableau plus compact : champs plus étroits, en-têtes courts (Aller piste,
  Charger, Retour unité, Chauff.), « × » pour revenir aux temps communs.
- L'explication du handling tient en une ligne, le détail derrière « ? ».
- Test : `tests/handling-browser.cjs` vérifie qu'à 1 280 px rien ne dépasse.

## 2026-09-28 — Le camion du handling : chauffeurs, vols, aller + charger + retour

Retour d'usage : « nombre de chauffeurs par camion, combien de vols charge un
seul camion (en général 1), et le temps = aller sur la piste + charger l'avion
+ revenir à l'unité ».

- **Moteur** : le handling travaille par trajets de camion. Un trajet prend
  ses chauffeurs (par camion : 2 en long courrier, 1 en court, réglables) et
  dure aller + chargement de chaque vol + retour. Le vol est chargé à la fin
  de son chargement ; chauffeurs et camion sont pris jusqu'au retour. Un
  camion peut charger plusieurs vols (les suivants, même catégorie, prêts) ;
  un nombre de camions peut limiter les sorties.
- **Fiche** : « Chauffeurs par camion » (long / court), « Vols chargés par un
  camion », « Camions disponibles » ; le tableau par compagnie a trois temps —
  aller sur la piste, charger l'avion, retour à l'unité — et le trajet total.
- **Excel** : colonnes « Aller (min) » et « Retour (min) » (feuille Handling),
  « Vols par camion » et « Camions disponibles » (feuille Ateliers).
- Tests : `tests/handling.test.cjs`, `tests/echanges.test.cjs`,
  `tests/handling-browser.cjs`.

## 2026-09-28 — Ajouter une compagnie, ou les classes qui lui manquent

Retour d'usage : « je ne peux plus rajouter de compagnie ni de compagnie ×
classe ; on n'a qu'une partie des compagnies ». Le geste existait, mais caché
dans Résultats › Commandes, une classe à la fois.

- **Organisation › Chemins** : « + Ajouter une compagnie ou une classe » en
  tête de la liste des commandes. Une compagnie (proposée parmi celles déjà
  là, ou nouvelle), ses classes cochées d'un coup ; une classe qui existe déjà
  est dite, pas doublée. La nouvelle commande apparaît aussitôt, prête à
  recevoir son chemin.
- **Résultats › Commandes** : le même formulaire.
- **Handling et plonge** : sous le tableau par compagnie, « Ajouter une
  compagnie » donne une ligne à une compagnie absente des vols du jour.
- Test : `tests/ajout-cie-browser.cjs`.

## 2026-09-28 — Handling par chauffeurs, plonge par vol

Retour d'usage : « le handling récupère les trolleys prêts dans la CF départ et
charge les vols : 2 chauffeurs pour les long courrier, 1 pour les court
courrier » ; « le débit de tunnel se parle en vol : un tunnel lave un vol en
tant de temps » ; « que tout soit le mieux paramétrable possible ». Choix
confirmés : long / court courrier par compagnie ; durée de chargement par
compagnie ; chauffeurs par créneaux horaires ; temps de lavage par compagnie.

- **Handling** (`moteur/production.js`) : créneaux de chauffeurs du jour J ;
  chaque vol prend 2 chauffeurs (long courrier) ou 1 (court), réglables, et
  attend qu'ils soient libres ; toujours dans l'ordre des départs. Un vol qui
  n'a jamais assez de chauffeurs est signalé (`handling-chauffeurs`).
- **Plonge par vol** : chaque tunnel qui tourne lave un vol revenu, dans
  l'ordre des retours, au temps de sa compagnie ; le matériel redevient propre
  à la sortie du tunnel. Compagnie sans temps, vols non lavés, longue attente :
  signalés (`plonge-duree`, `plonge-vol`).
- **Fiche du handling** : chauffeurs par long / court courrier, créneaux
  (+ Créneau), et un tableau avec une ligne par compagnie des vols : courrier
  (long / court), chauffeurs, minutes par vol.
- **Fiche de la plonge** : « Comment se compte le lavage ? » — par vol, ou par
  débit (l'ancien réglage) ; par vol, les tunnels et une ligne par compagnie
  des vols revenus.
- **Récap des cases** et **Départs** : chauffeurs, créneaux, vols lavés ;
  « chargé à 07:10 · 2 chauffeurs (attendus 20 min) ».
- **Excel** (classeur complet) : colonnes « Chauffeurs long courrier »,
  « Chauffeurs court courrier », « Plonge par vol » ; feuille Handling avec la
  colonne « Courrier » ; nouvelles feuilles « Chauffeurs » et « Plonge par vol ».
- Tests : `tests/handling.test.cjs`, `tests/vagues.test.cjs`,
  `tests/echanges.test.cjs`, `tests/handling-browser.cjs`,
  `tests/plonge-vol-browser.cjs`.

## 2026-09-28 — La légumerie, les appros et le magasin comme des boutiques

Retour d'usage : « le système de vagues, je ne le comprends pas » ; « la
légumerie, les appros et le magasin sont libres en permanence entre un horaire
et un horaire, ce sont comme des boutiques ».

- **Moteur** (`moteur/production.js`) : une mise à disposition peut avoir des
  heures d'ouverture (`ouverture: { de, a }`), chaque jour. Ouverte, on y est
  servi tout de suite ; fermée, l'étape d'après attend l'ouverture, et
  l'attente se voit. `ouvertureDe`, `prochaineOuverture`.
- **Fiche** : « Quand sert-il ? » — ouvert de … à … (comme une boutique),
  toujours ouvert, ou à heures fixes (vagues). La carte dit « ouvert de 07:00
  à 18:00, chaque jour ».
- **Récap des cases** : pour chaque mise à disposition, un choix « boutique (de … à …) /
  toujours ouvert / par vagues » dans la colonne Déroulé (retour d'usage : « cela n'a pas
  modifié dans le récap des cases » — une case « toujours ouverte » ne s'y changeait pas) ;
  en boutique, ses deux heures se règlent sur place.
  **Qui prépare quoi** : « ouvert 07:00–18:00 ».
- **Points à regarder** : une légumerie, un magasin, une réception encore par
  vagues → « Ouvrir comme des boutiques, de 07:00 à 18:00 », d'un clic
  (annulable).
- **Excel** : colonne Vagues, `ouvert 07:00-18:00` (fichier des cases et
  classeur complet).
- Tests : `tests/vagues.test.cjs`, `tests/echanges.test.cjs`,
  `tests/ateliers-browser.cjs`, `tests/boutique-browser.cjs`.

## 2026-09-28 — Récap des cases : une commande mène à son chemin

Retour d'usage : « quand je clique sur CRL BC, ça m'emmène sur CRL BC ». Dans
Données › Récap des cases, chaque commande de la colonne « Ce qu'elle traite »
est un bouton : il ouvre **le chemin de cette commande**, sur le service de la
case, là où elle se voit et se règle (`ateliers.js`, `ateliers.css`). Test :
`tests/recap-cases-browser.cjs` (§5).

## 2026-09-28 — Supprimer un service qu'on ne retrouvait pas

Retour d'usage : « le service "armement" tout court crée des alertes, je le
cherche mais je n'arrive pas à le supprimer » (BUGS.md, BUG-047 à 049).

- **Contrôles** : un service sans équipe dont les salles travaillent
  (« Armement », quand tout se fait dans « Armement AF Équipage ») n'est plus
  un point à corriger ; une note le dit, avec **Supprimer Armement**. Chaque
  point « fournit sans avoir d'équipe » porte, à côté de « + Une équipe »,
  **Supprimer …**.
- **Services** : le bouton d'un service du plan d'origine s'appelle
  **Supprimer** (il se remet en bas de la page, « Services supprimés de
  l'unité ») ; une **recherche par nom** ; en tête, les **services supprimés
  encore utilisés** par des cases ou des chemins, avec « Effacer partout »,
  « Passer dans… » et « Remettre dans l'unité ».
- Un service supprimé se nomme « Armement (supprimé) » dans les alertes, plus
  jamais par son identifiant ; les points à regarder des cases portent
  « Effacer partout ».
- Les salles d'un service supprimé **gardent ses liens** (elles les
  perdaient).
- Test : `tests/fantome-browser.cjs`.

## 2026-09-28 — Récaps et reste du site : une donnée, partout la même

Retour d'usage : « tu as bien lié les man-minutes et le récap des cases à tout
le reste du site ? ». Vérifié par un test qui change une donnée à un endroit et
contrôle tous les autres, dans les deux sens (`tests/liaisons-browser.cjs`,
seize liaisons). Un défaut trouvé et corrigé (BUGS.md, BUG-046) : les
man-minutes fixées dans une case valent pour la journée de la commande, le
récap les montrait par vol ; il les ramène à un vol, et la fiche dit
« man-min / jour ».

## 2026-09-28 — Données › Récap des cases

Retour d'usage : « un tableau récap des ateliers et de ce que traite chacun,
où l'on règle l'heure de départ ». Choix confirmés : dans Données ; l'heure et
le jour de départ modifiables ; toutes les cases ; un fichier Excel de
paramétrage complet.

- Nouvelle page **Données › Récap des cases** : une ligne par case, service
  par service (dans l'ordre des services, puis de l'heure de départ). Pour
  chacune : son **déroulé** — *tâche unique*, *N à la suite*, et les lignes
  *ensemble* (plusieurs commandes préparées en même temps, qui sortent
  ensemble) —, son **jour** et son **heure de départ** (modifiables sur
  place), **ce qu'elle traite dans l'ordre**, avec les heures de chaque ligne
  et l'attente éventuelle, et sa **fin**. Une mise à disposition montre ses
  vagues (modifiables), une plonge son débit, un handling ses vols.
- Chercher une case, un service ou une compagnie ; ↶ Annuler / ↷ Rétablir ;
  le nom d'une case ouvre sa fiche.
- **⇩ Cases / ⇧ Importer** : un fichier de paramétrage — une ligne par case :
  jour, départ, personnes, commandes dans l'ordre (« TX/BC → TX/PC + AF/PC » :
  TX BC d'abord, puis TX PC et AF PC ensemble), vagues. Une commande déplacée
  dans Excel va à la case où elle est nouvelle et quitte l'ancienne.
- Menu : la limite de pages porte désormais sur les parties du menu (sept au
  plus), plus sur les vues internes.
- Tests : echanges (fichier de paramétrage), `tests/recap-cases-browser.cjs`,
  menu-browser, onglets.

## 2026-09-28 — Un service renommé : ses cases suivent, partout

Retour d'usage : « dans Services on voit “Armement” tout court, mais en
cliquant on se rend compte que c'est “Armement AF Équipage” : un problème de
transfert de nom entre les onglets ». Vérification complète : BUGS.md,
BUG-043 à 045.

- Un service renommé (page Services, édition du plan, ou « Annuler ») : ses
  cases qui portent son nom le suivent — « Montage », « Montage TX BC »
  deviennent « Montage Nord », « Montage Nord TX BC ». Un nom choisi à la main
  reste.
- Le barème, le récap des man-minutes et l'accueil prennent le nouveau nom
  tout de suite.
- Les messages du calcul nomment les services par leur nom, plus par leur
  identifiant.
- Tests : services-browser § 10, production.

## 2026-09-28 — Récap des man-minutes : une vraie grille

Retour d'usage : « le tableau man-minutes + personnes n'est pas très beau ; le
nombre de personnes sous les man-minutes, tu peux faire mieux ».

- Chaque service a **trois sous-colonnes alignées** — la valeur (min/vol,
  min/jour, ou pl/h pour le robot), **pers.**, **durée** — sous un en-tête à
  deux niveaux ; un filet sépare les services, les lignes sont alternées et la
  ligne survolée ressort.
- Les champs ressemblent à des nombres : encadrés seulement au survol et à la
  saisie ; chiffres alignés (tabulaires). Un effectif souligné en pointillé est
  celui d'une case partagée par plusieurs commandes.
- Tests : recap-browser, robot-browser mis à jour.

## 2026-09-28 — Le Robot : un service à part, un débit par commande

Retour d'usage : « rajoute une fabrication Robot, avec un débit par heure comme
les man-minutes et un champ de personnes ; elle remplace les étapes Montage de
TX, CRL et FBU Économie ». Choix confirmés : plateaux par heure ; un débit par
compagnie × classe ; un minimum de personnes pour tourner ; un nouveau service
« Robot », rattaché au Montage.

- Moteur : le débit d'un robot se règle commande par commande
  (`debits['TX/YC']`), sinon celui du robot ; une commande y dure ses plateaux
  ÷ son débit. Sous son effectif minimum, il ne tourne pas.
- Service **Robot**, rattaché au Montage (sur le plan, à côté de lui). Sur les
  chemins de **TX, CRL et FBU Économie**, il remplace le Montage, avec les mêmes
  liens ; ces commandes quittent leurs cases de Montage et rejoignent **une
  seule case Robot**, dans l'ordre des échéances, à l'heure de l'ancienne case.
  Fait une fois, à l'ouverture, sur une organisation déjà décrite ; « Annuler »
  revient en arrière. Une commande qui suivait un modèle reçoit son chemin.
- Un chemin qui passe par le Robot rejoint la case Robot (une machine), il ne
  crée pas de case par commande.
- Fiche du robot : débit du robot, effectif minimum, et le débit de chaque
  commande à côté d'elle (vide = celui du robot).
- Récap des man-minutes : une colonne Robot — débit par commande et effectif,
  modifiables, durée qui en découle ; feuille **Robot** dans le fichier de
  paramétrage. Classeur des cases : feuille **Débits robot**.
- Pictogramme du robot.
- Tests : production, parcours, recap, echanges, `tests/robot-browser.cjs`.

## 2026-09-28 — Récap des man-minutes : l'effectif de chaque équipe

Retour d'usage : « rajoute le nombre de personnes sur le poste, qu'on puisse
le modifier : c'est bien plus simple pour la visu et pour l'utilisation ».

- Dans chaque case du récap : les man-minutes, **l'effectif de l'équipe (la
  case) qui prépare cette commande dans ce service** — modifiable sur place —,
  et la durée qui en découle (man-minutes ÷ personnes ; par vol, ou sur la
  journée). « pers.* » : une case partagée par plusieurs commandes, dont
  l'effectif vaut pour toutes. « pas de case » : personne ne la prépare là.
- « ↶ Annuler / ↷ Rétablir » du récap défont aussi un effectif.
- Fichier de paramétrage : nouvelle feuille **Personnes** (une ligne par case,
  le nom est la clé) ; l'import dit combien de man-minutes et d'effectifs
  changent.
- Tests : `tests/recap.test.cjs`, `tests/recap-browser.cjs`.

## 2026-09-28 — Données › Récap des man-minutes

Retour d'usage : « c'est trop dur d'avoir un point de vue sur l'ensemble des
man-minutes ». Choix confirmés : commandes × services, par vol ou sur la
journée, modifiable, et un fichier Excel de paramétrage pour les grosses
modifications.

- Nouvelle page **Données › Récap des man-minutes** : une ligne par commande
  (compagnie × classe), une colonne par service qui lit le barème. Chaque case
  dit d'où vient sa valeur : propre à la compagnie, « toutes compagnies »,
  fixée dans une case d'équipe (elle prime), à renseigner, ou hors chemin.
- **Par vol** : modifiable ; une case changée devient propre à cette
  compagnie × classe, vidée (ou égale à la commune) elle suit la valeur
  « toutes compagnies ». **Sur la journée** : par vol × nombre de vols,
  totaux par commande et par service, en heures.
- Chercher une compagnie ; ↶ Annuler / ↷ Rétablir.
- **⇩ Man-minutes / ⇧ Importer** : un fichier de paramétrage — la feuille
  « Man-minutes par vol » (le tableau de l'écran) et « Toutes compagnies »
  (la valeur commune de chaque classe). Seuls les services présents en colonne
  changent ; l'import dit combien de valeurs changent, et toutes les erreurs.
- `echanges.js` : `recapManMinutes`, `recapVersClasseur`, `classeurVersRecap`.
  Tests : `tests/recap.test.cjs`, `tests/recap-browser.cjs`.

## 2026-09-28 — Correctif : la cuisine n'est jamais fondue comme la légumerie

Retour d'usage : « la cuisine se fait par compagnie × classe, ce n'est pas
comme la légumerie ». Défaut : la fonte automatique prenait pour un poste de
mise à disposition **tout service portant au moins une case en mise à
disposition** — une cuisine dont une case l'était voyait toutes ses cases,
une par commande, fondues en une à l'ouverture.

- Seuls la légumerie, le magasin et la réception / appros se fondent. La
  cuisine, la prépa, le montage ne sont jamais touchés.
- Avant toute fonte, une copie de l'organisation est gardée dans le
  navigateur : « Revenir à l'organisation d'avant la fusion » (points à
  regarder), ou « Oublier cette copie ».
- Une cuisine (ou tout service qui prépare) devenue mise à disposition est
  signalée : « Une case par commande dans Cuisine » recrée une case par
  commande dont le chemin y passe, à l'heure de sa première vague — effectifs
  et heures à reprendre, ou à réimporter (⇧ Importer, horaires).
- Tests : parcours, partage-browser. Voir BUGS.md, BUG-042.

## 2026-09-28 — Les cases par commande de la légumerie et du magasin se fondent d'elles-mêmes

Retour d'usage : « dans les chemins, les cases de magasin et de légumerie
restent comme avant ». Deux raisons : il fallait cliquer « Passer à une case
partagée », et des cases par commande déjà réglées en **mise à disposition**
(« Magasin AF BC », « Magasin TX BC »…) n'étaient pas vues.

- Un poste de mise à disposition = une case : plusieurs mises à disposition
  dans le même poste se fondent aussi (celle gardée garde son identifiant ;
  vagues additionnées ; permanente si toutes l'étaient).
- La fonte se fait **d'elle-même à l'ouverture** et **à l'import** d'un
  classeur ou d'un fichier ; un message le dit, « Annuler » revient en arrière.
- Tests : parcours (mises à disposition multiples), partage-browser (une
  organisation enregistrée, fondue à l'ouverture, puis annulée).

## 2026-09-28 — Légumerie, magasin, réception : une case partagée, par vagues

Retour d'usage : « la légumerie travaille en même temps pour toutes les
compagnies × classes qui en ont besoin ; le visuel ne le montre pas du tout ».
Chemins, planning et « Qui prépare quoi » la montraient commande par commande.
Règles confirmées : plusieurs vagues dans la journée ; même traitement pour le
magasin et la réception ; sur le chemin, un simple « besoin de légumerie ? ».

- Moteur : une mise à disposition a des **vagues** ; chaque commande prend la
  vague qui précède son besoin (avant la première, l'étape d'après l'attend).
  Une ligne de journal par vague, avec ses commandes.
- Chemins : « Besoin de Légumerie / Magasin / Réception » — oui ou non. Oui :
  le service entre, relié comme sur les autres chemins (en enjambant ce qui
  n'y est pas), servi par l'unique case partagée. Un chemin créé ou un nœud
  ajouté ne crée plus de case par commande dans ces postes.
- Cases : la fiche d'une mise à disposition liste ses vagues (heure, jour,
  « sert N commandes »), « + Vague ».
- « Qui prépare quoi » : la cellule dit la vague (« vague 2 · 04:00 »).
- Cases d'avant, une par commande : signalées dans les points à regarder,
  « Passer à une case partagée » — leurs heures deviennent les vagues.
- Excel : colonne « Vagues » (« J-1 14:00; J 04:00 »), qui prime sur
  « Horaires ».
- Tests : `tests/vagues.test.cjs`, `tests/partage-browser.cjs`, parcours,
  aller-retour Excel ; graphe-browser et ateliers-browser mis à jour.

## 2026-09-28 — Les cases de handling d'avant passent au handling par vol

Retour d'usage : « j'avais déjà ajouté du handling sur les chemins, ils y sont
encore ». Ces cases, une par commande (« CF départ food AF BC »…), préparaient
comme n'importe quel service : l'ancienne logique.

- Résultats › Départs et Organisation (points à regarder, ouvert d'office) :
  « Passer au handling par vol ». Les cases d'avant deviennent **une seule
  case Handling** par service : l'heure de la plus matinale (au plus tôt 00:00
  du jour J), l'effectif le plus grand ; les chemins ne changent pas. Annuler
  revient en arrière.
- Un service créé sous le nom « Handling » compte aussi comme handling.
- `parcours.js` : `anciensHandlings`, conversion dans `brancherHandling`.
  Tests : parcours, handling-browser.

## 2026-09-28 — Le handling se met en place d'un geste, et se voit

Retour d'usage : « je ne vois pas les changements sur le visuel ». Le site
était à jour ; rien ne changeait tant qu'aucune case Handling n'existait, et
l'ajouter chemin par chemin (34 commandes) n'était pas praticable.

- Résultats › Départs : un bandeau. Sans handling, il le dit et propose
  « Mettre en place le handling » : la case est créée et le handling ajouté au
  bout de chaque chemin (relié à sa dernière étape). Avec un handling : son
  réglage en une ligne, les vols chargés à l'heure, « Régler le handling → »
  et, s'il en reste, « L'ajouter aux N chemins qui n'y passent pas ».
- « + Une équipe » dans le service Handling crée une case Handling.
- Chemins : un diagramme plus large que l'écran le montre (ombre au bord droit
  et « faites défiler vers la droite ») — la fin du chemin, où se pose le
  handling, passait inaperçue.
- `parcours.js` : `caseHandling`, `brancherHandling`. Tests : parcours,
  handling-browser.

## 2026-09-28 — Le handling travaille le jour J des vols

Retour d'usage : « le handling travaille à Jour J des vols ».

- Moteur : une case handling est toujours au jour J, et ne commence aucun vol
  avant 00:00 de ce jour (un vol de 01:00 avec « pas avant 3 h » commence à
  00:00, pas à 22:00 la veille).
- Cases : le jour n'est plus proposé pour un handling (« Jour J des vols »).
- Excel : un handling à `J-1` dans « Horaires » est refusé, avec la raison.
- Tests : `tests/handling.test.cjs`, `tests/handling-browser.cjs`,
  `tests/echanges.test.cjs`.

## 2026-09-28 — Le handling travaille par vol

Retour d'usage : « le handling réunit toutes les compagnie × classes d'un vol,
puis le vol part ; il ne travaille pas par classes ». Règles confirmées :
durée par compagnie, ordre strict des départs, pas avant départ − X h,
commandes au handling à départ − délai et vol chargé au départ.

- Moteur (`moteur/production.js`) : nouveau type de case `handling`. Il prend
  les départs dans l'ordre, attend que toutes les classes du vol soient là, ne
  commence pas plus de `avance` minutes avant le départ, dure le temps de la
  compagnie, et peut préparer plusieurs vols à la fois. Le résultat porte
  `vols` (complet, chargé, retard, état) et de nouveaux indicateurs (vols
  chargés à l'heure). Alertes : vol qui retient les suivants, vols non chargés
  en fin de poste, vols chargés après leur départ, compagnie sans durée ou sans
  handling. Une commande est prête quand elle arrive au handling ; le séjour en
  stock devant le handling se compte vol par vol.
- Cases : type « Handling (par vol) » — vols en même temps, pas avant (heures
  avant le départ), compagnies chargées, durée par compagnie.
- Chemins : ajouter le handling à un chemin crée une seule case, partagée.
- Départs : avec un handling, un vol est « chargé à », à l'heure s'il l'est à
  son départ ; un vol retenu dit quelle commande il attend.
- Synthèse, Planning, Comparer deux essais : les vols chargés à l'heure.
- Excel : colonnes du handling dans « Ateliers », feuille « Handling ».
- Tests : `tests/handling.test.cjs`, `tests/handling-browser.cjs`, aller-retour
  Excel.

## 2026-09-28 — Créer, renommer, rattacher, supprimer un service

Retour d'usage : « comment je supprime un service, le renommer, etc. ».
Tout se fait maintenant dans **Organisation › Services**, sans ouvrir
l'édition du plan.

- **Nouveau service** : un nom et un service de rattachement. C'est une zone de
  production, posée sur le plan à côté de son parent, dont elle reprend les
  liens. Un nom déjà pris est refusé.
- **Rattaché à** : chaque service créé change de parent d'un choix.
- **Supprimer** (services créés) : ses équipes et ses étapes de chemin passent
  dans son service de rattachement.
- **Retirer / Remettre** (services du plan d'origine, qui ne se suppriment
  pas) : un service retiré sort des listes, des liens, du plan et du calcul ;
  ses liens sont gardés et reviennent quand on le remet.
- `plan-editor.js` : `nouveauService`, `supprimer`, `retirer` ; le drapeau
  `retire` est gardé dans la sauvegarde du plan.
- Tests : `tests/services-browser.cjs` (le cycle complet).

## 2026-09-28 — Toutes les listes de services disent la même chose

Retour d'usage : « Armement EZY/AF n'apparaît pas dans la liste des chemins ».
Voir `BUGS.md`, BUG-038 à BUG-041.

- Une zone de production masquée sur le plan reste un service partout
  (chemins, cases, services, liens, plan, barème, Excel).
- Supprimer une zone qui porte des équipes : on prévient, puis ses équipes et
  ses étapes de chemin passent dans son service parent — plus d'orphelines.
- Une zone dessinée est un « Local » (annotation) : l'éditeur le dit, et
  Organisation › Services propose « En faire un service ».
- Équipes sans service (anciennes sauvegardes) : signalées, puis rattachées.
- Tests : `tests/services-browser.cjs` (cohérence des six listes).

## 2026-09-25 — Organisation › Services : la porte d'entrée d'un service

Retour d'usage : « il manque une équipe sur Armement EZY/AF, mais je ne sais
pas accéder au service pour ajouter une équipe ou changer son nom ».

- Nouvelle page **Organisation › Services** : un service par ligne, avec son
  nom modifiable sur place (le plan, les listes et les chemins suivent), ses
  équipes (un clic ouvre la fiche), les commandes qui y passent et son état.
  Ceux à qui il manque une équipe viennent en tête. Boutons « + Une équipe »
  (la case naît dans ce service et s'ouvre), « Voir sur le plan », « Modifier
  le plan de l'unité ».
- **Contrôles** : un service sans équipe porte son bouton « + Une équipe
  dans… », et « Voir tous les services → ».
- **Plan rejoué** : un service sans équipe propose « + Ajouter une équipe ».
- **Correctif** : une plonge était signalée « une équipe est décrite mais ne
  prépare rien » (elle lave pour tout le monde, sans liste de commandes) ;
  cette fausse alerte gonflait le « à corriger » de l'accueil.
- Tests : `tests/services-browser.cjs` ; menu et unitaires mis à jour.

## 2026-09-25 — Refonte de l'interface : accueil à tuiles et menu par nature

Audit sous six points de vue (`docs/AUDIT_INTERFACE_2026-09-25.md`), puis ses
sept changements communs.

- **Accueil à tuiles** (menu principal) : Données, Organisation, Réglages,
  Résultats, chacune avec son état (fait, exemple, à faire), ses pages et ce
  qu'il y a « à faire ensuite ». L'histoire en quatre images y vit.
- **Menu par nature** : chaque page (ancien sous-onglet) appartient à une
  seule partie. Les réglages ne sont plus dans les vols, les résultats plus
  dans les équipes. Nouvelle page Réglages › Horaires des vols.
- **En-tête d'une ligne** : accueil, parties, Sauvegarde. Plus de barre
  d'étapes ni d'encart permanent : le contenu commence à 160 px (511 avant).
- **Résultats › Synthèse** en premier : la journée entière en tuiles, et
  « Exporter les résultats » ; le lecteur et les chiffres de l'instant vont avec
  le plan rejoué.
- **Libellés** : exports nommés (« Cases et chemins », « Temps de travail »,
  « Liens »), Annuler / Rétablir partout pareils, renvois « Organisation ›
  Chemins » au lieu de « étape 2 ».
- **Grammaire visuelle** : tailles de texte ramenées à 12 / 13 / 14 px (116
  règles), tableau des départs au style clair commun.
- Tests : `tests/menu-browser.cjs` (remplace `histoire-browser.cjs`), aide
  partagée `tests/nav.cjs`, menu et tuiles dans `onglets.test.cjs` et
  `demarrage.test.cjs` ; tous les tests navigateur passent par le menu.

## 2026-09-24 — Mise à disposition : les man-minutes sont ignorés

- Retiré : le « travail fixe » d'une mise à disposition, ajouté juste avant.
  Règle confirmée : un poste de mise à disposition (légumerie, magasin)
  travaille à la demande ; sa cadence existe, mais la simulation l'ignore et
  ne retient que l'heure à partir de laquelle il sert.
- Règle écrite dans MODELE_ATELIERS, dans la case (« il travaille à la
  demande ») et dans le prompt man-hours (ces postes ne sont pas convertis).

## 2026-09-24 — Convertisseur man-hours corrigé après sa relecture

- Prompt 2 réécrit : « * » ne remplace qu'une compagnie, jamais une classe ;
  poste sans classe → une classe désignée (présente sur tous les vols) ;
  travail effectif vs présence (sinon pauses et rendement comptés deux fois) ;
  même période au numérateur et au dénominateur ; repas moyens divisés par
  les vols qui ont la classe (c'est ce que compte le simulateur) ; vide ≠ 0 ;
  unité des durées détectée ; modèle modifié en place (openpyxl, vérifié
  contre le lecteur) ; table du projet appliquée sans la redemander ; codes
  compagnie jamais choisis par le convertisseur.
- Prompt 1 : une seule table des codes compagnie, partagée par les deux
  projets.

## 2026-09-24 — Convertisseurs : les planches retirées

- `docs/CONVERTISSEURS.md` : le convertisseur des planches est retiré ; les
  heures de début des cases se saisissent à la main (dans la case, ou en
  bloc avec `⇩ Horaires` / `⇧ Importer`). Restent vols et man-hours.

## 2026-09-24 — Prompts des convertisseurs Winrest → simulateur

- `docs/CONVERTISSEURS.md` : trois prompts pour trois conversations Claude
  (vols, man-hours → barème, planches → horaires), qui rendent chacune un
  `.xlsx` importable tel quel, un compte rendu et une table de correspondance
  à réutiliser. Formats vérifiés contre les lecteurs d'import.

## 2026-09-24 — Les horaires des cases par Excel

- Bouton **`⇩ Horaires`** (« Qui prépare quoi ») : un petit classeur, une
  ligne par case dans l'ordre de la journée — Atelier, Jour (`J`, `J-1`…),
  Début, et pour se repérer le service, l'effectif, la fin prévue et ce que
  la case prépare.
- **`⇧ Importer`** reconnaît ce classeur et ne change que les heures ; il
  nomme les cases décalées, recalcule la journée, et s'annule.
- Le classeur complet porte les heures dans la même feuille « Horaires »
  (plus dans « Ateliers ») : un seul endroit où les changer. Un ancien
  classeur est lu comme avant ; sans la feuille, les heures du site restent.
- Fichiers : `echanges.js`, `ateliers.js`, `docs/FORMATS_EXCEL.md` ; tests :
  `tests/echanges.test.cjs`, `tests/excel-browser.cjs`.

## 2026-09-24 — Une journée complète jouée : 8 défauts corrigés

Une journée cohérente (34 commandes, cuisine à J-1, plonge, dotation,
montage) jouée de bout en bout, écran par écran (voir `BUGS.md`, BUG-030 à
BUG-037).

- **Moteur** : une commande qu'une équipe n'a jamais préparée (bloquée
  derrière un lot sans matériel) n'est plus « prête à l'heure » ; l'anomalie
  nomme l'équipe et ce qu'elle attend. Une plonge fermée avant les derniers
  retours est signalée comme telle, plus comme un bouchon. « Dernière commande
  prête » ne compte plus la plonge. Plus de « 03:60 ». Plus d'alerte de barème
  pour la plonge et le magasin.
- **Stocks et retours** : l'onglet défile et prend toute la largeur (les
  graphiques de la plonge étaient coupés) ; « J-1 14:00 → J 19:00 ».
- **Frise d'une commande** : repères horaires espacés, jour écrit au
  changement seulement ; la plonge « sert tout le monde ».
- Tests : `tests/journee-simulee.test.cjs`, `tests/temps-browser.cjs`.

## 2026-09-24 — Contrôle complet : 13 bugs corrigés

Revue complète (voir `BUGS.md`, revue du 24/09 : BUG-017 à BUG-029).

- **Bloquant** : au-delà de 50 chemins (donc 48 commandes avec un chemin
  chacune) ou de 500 cases, tout l'état était refusé. Plafonds portés à 2 000
  chemins et 5 000 cases ; vérifié à 200 commandes (1 321 cases).
- Retirer un service du chemin d'une commande la retire aussi de sa case dans
  ce service (la case s'en va si elle ne préparait qu'elle).
- Un chemin lu dans Excel garde sa marque `cases` : une case retirée exprès ne
  revient plus au rechargement.
- Deux cases, ou deux chemins, ne peuvent plus porter le même nom (c'est la clé
  dans Excel) ; un chemin créé reçoit un numéro si son nom est pris.
- La comparaison A/B tient compte des chemins, du matériel, des commandes et
  du programme de vols : deux essais qui en diffèrent ne sont plus « identiques ».
- La fenêtre de la case commence sous la barre des onglets : Annuler, Excel,
  Importer et le bandeau restent cliquables ; Échap dans un champ ne la ferme
  plus ; sa position se mesure quand la vue est visible.
- Petits défauts : l'état d'un service débordait à 1024 px ; « depuis 0 min » ;
  une barre de retours débordait du graphique ; le rattrapage des cases ne
  touche plus une commande retirée du programme.
- Libellés : « Cases importées », « Remplacer les cases et les chemins ».

- **Performance** (BUG-029) : seul l'onglet affiché se redessine ; les autres
  le sont à leur ouverture. À 200 commandes, une saisie passe de 0,9 à 0,27 s.

---

## 2026-09-24 — Le temps entre les ateliers : stocks et bouchons

**Stocks** (`moteur/production.js` : `stocksEntreAteliers`)
- Quand un atelier finit une commande et que le suivant ne la prend que plus
  tard, elle est **en stock** : chaque séjour est compté (d'où, vers où, de
  quand à quand, combien de repas), y compris entre la dernière étape et le
  **chargement de l'avion**. Par lien : le plus de repas à la fois, le séjour le
  plus long, la moyenne. Devant chaque service : le niveau dans le temps, une
  commande comptant une fois même livrée par deux services.

**Bouchon à la plonge** (`bilanPlonge`)
- Le **sale pas encore lavé** est suivi dans le temps : il monte à chaque
  retour et baisse au rythme des tunnels. L'**attente** de chaque unité, de son
  retour à sa sortie du tunnel (premier revenu, premier lavé) : la plus longue
  et la moyenne. Les **heures où il revient plus que les tunnels ne lavent**
  sont nommées ; au-delà d'une heure d'attente, un point à regarder le signale.
- Corrigé : une plonge dont le poste n'a pas de fin (pauses décochées) faisait
  échouer le calcul (délai infini en attendant un retour).

**Où on le voit**
- **Le chemin** : en bleu sur chaque lien, le temps que la commande y passe en
  stock ; dans la fenêtre de la case, ce qui l'attendait, son travail, et ce
  qu'elle attend ensuite (`parcours.js`, `graphe.js`).
- **La frise** d'une commande : un trait « en stock » avant chaque étape, et la
  phrase dit le plus long séjour et l'attente avant le chargement.
- **La journée › Stocks et retours** (nouvel onglet, `temps.js`, `temps.css`) :
  le tableau des stocks par lien avec leur niveau au fil de la journée ; pour
  la plonge, cinq chiffres, les retours heure par heure face au débit (les
  heures en dépassement marquées « ▲ »), et le sale pas encore lavé ; survol
  sur chaque barre et curseur sur la courbe. Couleurs vérifiées au validateur
  (le bleu des vols, l'alerte toujours accompagnée de son étiquette).
- **Le plan rejoué** : une pastille au-dessus d'un service (« 32 repas en
  stock », « 540 u à laver ») et « En ce moment » qui les liste (`sim.js`).

**Tests** : `temps.test` (séjour entre cuisine et prépa, avant le chargement,
pas de stock quand l'aval attend, une commande comptée une fois, bouchon et
file qui se résorbe, pas de bouchon quand le tunnel suit) ; `temps-browser`
(chemin, case, frise, onglet, survol, plan) ; `histoire-browser` (nouvel onglet).

**Docs** : MODELE_ATELIERS (§ 3 bis et la file de la plonge), README,
CAHIER_DES_CHARGES (V8).

---

## 2026-09-24 — La case s'ouvre dans une fenêtre à droite

Retour de test : cliquer « Cuisine » dans le chemin d'AF ne semblait rien
ouvrir. La case s'ouvrait bien, mais sous le diagramme, hors de l'écran.

- La case d'un service s'ouvre maintenant dans une **fenêtre à droite**, en vue
  sans défiler (`parcours.js` : `blocPanneau`, `fermer`, `placeTiroir` ;
  `graphe.css`). × ou Échap la referment ; « Relier à… » aussi, pour qu'on voie
  le service visé (`graphe.js` : `relierDebut`).
- La page se range à gauche de la fenêtre : rien ne passe dessous
  (« Dupliquer pour… », « Réorganiser » restent à portée). La liste des
  commandes s'efface le temps du réglage, et le service choisi reste dans le cadre.
- La fenêtre garde sa position de défilement quand on modifie un champ.
- Ajouter un service au chemin n'ouvre pas la fenêtre : on tire d'abord son lien.

**Tests** : `graphe-browser` (la fenêtre est à l'écran, Échap et × la ferment,
la liste revient).

---

## 2026-09-24 — Une case pour chaque service du chemin, d'office

Retour de test : un chemin créé pour AF · Équipage n'avait aucune case ; rien
n'apparaissait dans « Les cases », et rien ne se réglait.

- **Créer un chemin crée ses cases** (`parcours.js` : `donnerCases`) : chaque
  service reçoit la sienne (« Cuisine AF CREW », 2 personnes, 06:00), sauf là où
  elle est reprise d'un autre chemin (« mêmes cases »). La plonge reçoit une
  seule case « Plonge », de type lavage, qui sert tout le monde. Même chose pour
  « Dupliquer pour… » et pour un service ajouté au chemin.
- **Les chemins déjà dessinés** reçoivent leurs cases manquantes une fois, à
  l'ouverture (`completerCases`, marque `cases` sur le chemin), et l'alerte le
  dit. Une case retirée exprès ensuite ne revient pas.
- **Supprimer le chemin** d'une commande emporte les cases qui ne préparaient
  qu'elle ; les cases partagées restent.

**Tests** : `parcours.test` (création des cases, plonge unique, reprise, rattrapage
unique) ; `graphe-browser` (la case est dans « Les cases » et y mène au chemin) ;
`excel-browser` (supprimer le chemin emporte ses cases propres).

---

## 2026-09-24 — Un chemin par commande, une case par service

« Les chemins » et « Les équipes » partageaient un affichage, pas un
fonctionnement. Refonte selon le modèle demandé : **chaque commande a son
chemin, et chaque nœud du chemin porte sa case.**

**Le modèle**
- Un chemin par commande (`parcoursClasse`), créé à la main ; les chemins de
  classe deviennent des **modèles**, pour les commandes qui n'ont pas encore le
  leur (`parcours.js` : `creerChemin`, `cheminDe`, `caseDe`, `modeles`).
- Une **case** = une équipe (atelier) dans un service ; elle se partage entre
  chemins, et prépare ses commandes dans l'ordre de ses lignes.
- **Man-minutes propres à une case** (`minutes` sur l'atelier) : le calcul les
  prend à la place de l'import, pour cette case seule (`moteur/production.js` :
  `travailDans`). Feuille Excel « Man-minutes » (`echanges.js`).
- Vérifié et testé : dans une case « TX BC puis TX PC », le chemin de TX BC ne
  compte que les man-minutes de TX BC, et son montage démarre à la fin de la
  ligne TX BC, sans attendre TX PC.

**« Les chemins »** (`parcours.js`, `graphe.css`) — devient l'onglet d'entrée
- À gauche, les commandes par compagnie, leur chemin ou leur modèle, un repère
  (✓ à l'heure, ! en retard), une recherche ; les modèles en bas.
- Créer le chemin d'une commande : vide, d'un modèle, ou du chemin d'une autre
  commande **dans les mêmes cases** (à la suite). « Dupliquer pour… » plusieurs
  commandes d'un coup. La disposition du diagramme est copiée.
- Chaque nœud porte sa case (« TX BC · 3 p. · 06:00 ») ; cliquer un service ouvre
  dessous le choix de la case (existante, nouvelle, aucune) et sa **fiche
  complète**, avec les man-minutes de chaque commande (import en grisé, valeur
  propre en gras) et la ligne de la commande regardée en évidence.
- Les liens ne valent que pour le chemin affiché.

**Les autres onglets se calculent**
- « Qui prépare quoi » : plus de menu ni de « remplir » ; chaque cellule dit sa
  case et ses heures, ou « à faire », et **ouvre le chemin** de la commande sur
  ce service.
- « Les équipes » devient **« Les cases »** : chaque case avec ses commandes
  dans l'ordre, qui mènent à leur chemin ; « + Case hors chemin » pour une
  plonge ou une mise à disposition.
- Le badge de l'onglet « Les chemins » compte les commandes sans chemin.
- Retiré : le diagramme en double dans « Les équipes » et le service partagé
  entre onglets de la version précédente (`graphe.js` n'a plus de mode
  « choisir seulement »).

**Tests** : moteur (une case partagée, surcharge des man-minutes), création et
duplication de chemins, Excel « Man-minutes » ; `graphe-browser` réécrit sur le
parcours complet (créer, case, man-minutes, dupliquer, liens propres, tableau
et cases qui mènent au chemin) ; `excel-browser` et `histoire-browser` adaptés
au tableau calculé.

**Docs** : README, MODELE_ATELIERS, FORMATS_EXCEL, CAHIER_DES_CHARGES (E15).

---

## 2026-09-24 — « Les chemins » et « Les équipes » reliés

Les deux onglets se parlaient mal : on dessinait un chemin d'un côté, on
réglait des équipes filtrées par un menu de l'autre, sans voir le lien.

- **Le même diagramme** ouvre maintenant « Les équipes » (`parcours.js`,
  `graphe.js`), en mode *choisir seulement* : pas de `+`, pas de lien à
  retirer, pas de nœud à déplacer. Cliquer un service n'affiche que ses
  équipes ; un clic dans le vide ou « Toutes les équipes » les remontre toutes.
- **Un service choisi partagé** : c'est le filtre de la liste des équipes, et
  le nœud choisi du diagramme dans les deux onglets. Ouvrir la fiche d'une
  équipe (depuis le tableau ou le chemin) choisit son service au lieu de
  vider le filtre. Le menu « Service » reste pour les services hors chemin.
- **Une barre qui situe** le service (`ateliers.js`) : « Cuisine · 1 équipe ·
  reçoit de Légumerie · livre Prépa », avec « Toutes les équipes » et
  « Modifier ses liens → ».
- **« + Nouvelle équipe · Cuisine »** : dans un service du chemin, l'équipe
  prend d'emblée les commandes du chemin qui n'y avaient personne, comme
  « + Nouvelle équipe ici » dans « Les chemins » (même code, `creerEquipe`).
- **« Régler ses équipes → »** dans le panneau d'un service du chemin mène à
  « Les équipes » sur ce service, en haut de l'onglet, le nœud dans le cadre.
- Sans service choisi, les équipes sont **rangées dans le sens du chemin**,
  puis « Hors du chemin affiché » ; le nom d'un service choisit ce service.
- Le bloc « Matériel en boucle » passe sous la liste des équipes.

**Tests** : `graphe-browser` suit le va-et-vient complet (service choisi
partagé, mode choisir seulement, création dans le service, ordre du chemin).

**Docs** : README, MODELE_ATELIERS, CAHIER_DES_CHARGES (E14).

---

## 2026-09-24 — Deux liens au départ d'un service, et le service Prépa

**Relier un service à plusieurs services** (`graphe.js`, `parcours.js`)
- Le modèle acceptait déjà « appros → légumerie » et « appros → montage » ; c'est
  le geste qui échouait. Un **clic** sur le `+` d'un service, puis un clic sur le
  service qui reçoit, crée maintenant le lien (avant, le clic sur le `+` ne
  faisait rien et le second clic ouvrait seulement le panneau). Un second clic
  sur le même `+`, Échap ou un clic dans le vide annule.
- Le trait tiré ne compte qu'au-delà de 6 px, et le cadre du diagramme **défile
  tout seul** quand on s'approche de son bord : le montage, souvent hors champ,
  se rejoint sans lâcher la souris.
- La consigne et le résultat (« … livre maintenant Montage », « livre déjà »)
  s'affichent **au-dessus du diagramme**, plus seulement en haut de page, hors
  de vue.
- Le lien choisi est dessiné par-dessus les autres ; la bulle du `+` et la
  phrase d'aide disent les deux gestes.

**Nouveau service Prépa, avant le montage**
- Service `preparation` (« PRÉPA ») : zone sur le plan, à confirmer
  (`sim.js`), pictogramme saladier (`icones.js` ; le montage garde son plateau),
  barème d'exemple provisoire (`moteur/production.js`).
- Les chemins types passent par CUISINE → PRÉPA → MONTAGE (`parcours.js`).
- Les chemins enregistrés sont réécrits **une fois** (`insererPrepa`, marque
  `prepa: true`), et l'alerte le dit ; un chemin dont on retire ensuite la prépa
  la garde retirée. Import Excel : les chemins créés sont marqués de même
  (`echanges.js`).
- Un plan enregistré sans la zone PRÉPA est **complété** au lieu d'être refusé
  (`plan-editor.js`).

**Tests** : icône et fixture Excel mis à jour ; plan complété au lieu de refusé ;
insertion unique de la prépa, deux liens au départ des appros
(`parcours.test`) ; clic `+` puis clic Montage, annulation, prépa dans le chemin
(`graphe-browser`).

**Docs** : README, MODELE_ATELIERS, FORMATS_EXCEL, CAHIER_DES_CHARGES (E13).

---

## 2026-09-23 — Corrections de l'audit visuel

L'audit (lisibilité, compréhension, épuration) a relevé des points de
priorité 1, 2 et 3. Tous sont traités ; la version téléphone et le thème
sombre, abandonnés entre-temps, sortent du périmètre.

**Priorité 1 — comprendre**
- On arrive sur l'**étape à faire ensuite**, plus sur une journée vide (`sim.js`).
- **« Commande »** remplace « repas » quand il s'agit d'une compagnie × classe :
  « 4 commandes en retard », « 30 commandes sans équipe », onglet « Les
  commandes », colonne « Commande » ; chaque ligne du tableau dit ses passagers.
- **Des chiffres qui concordent** : les indicateurs de « Les chiffres » disent
  leur heure (« À 07:00, heure rejouée »), le bilan « Sur toute la journée » ;
  les compteurs des vols disent « vols » ; le badge du tableau compte ses cases
  « à choisir », comme sa jauge ; « Leur journée » ne duplique plus les
  indicateurs, une phrase les résume avec les mêmes mots et renvoie à l'étape 4.
- **Plus de ×** sur les pastilles de classe (il se lisait « supprimer »).
- **Plus de mur rouge** sur un site neuf : ce qui n'est pas encore rempli est
  gris (plan, vols, commandes, nœuds du chemin, liens de l'unité) ; un état
  « provisoire » (~) remplace le « ! » orange des exemples ; le rouge est
  réservé aux vrais retards.

**Priorité 1 — épurer**
- Sans équipe, le tableau « Qui prépare quoi » laisse place à un encart qui dit
  par où commencer (12 commandes visibles au lieu de 311) ; en-têtes de colonne
  réduits à une information ; cibles d'au moins 32 px (71 trop petites → 0).

**Priorité 2**
- La version servie rejoint « Sauvegarde et limites » ; le statut permanent
  des liens disparaît.
- Champs à leur taille (rythme, décalage, présence, délai) ; bouton « Choisir
  un fichier… » au lieu du contrôle du navigateur ; plus de traits vides.
- Actions destructives en liens discrets (Retirer, Supprimer ce chemin,
  Remettre les chiffres d'exemple, Effacer les essais).
- « Comparer deux essais » vide : un seul bouton, « Retenir comme essai A ».
- Bilan resserré ; lignes de « Minutes par vol » compactes.
- Libellés en minuscules (les capitales restent aux petites pastilles) ; plus
  aucun « (s) » ; chaque « Exporter » dit ce qu'il exporte.
- Plan : « Cadrer » et « Tout voir » en toutes lettres ; « Liens dessinés »
  dans la barre d'outils.
- Diagramme de l'unité : liens « à classer » pâles, et un bandeau pour les classer.

**Priorité 3** : titres qui redisaient l'onglet retirés ; noms de services
affichés en minuscules lisibles (« Réception / Appros », « CF départ food »)
sans toucher aux noms enregistrés (`OrlyIcones.nomLisible`).

**Tests** : `demarrage.test` (état provisoire, commandes), `comparaison.test`,
`icones.test` (noms lisibles), `histoire-browser` (arrivée sur l'étape à faire,
aucune alerte sur un site neuf, tableau vide guidé), `import-browser` (pastille
sans croix) ; les autres parcours suivent les nouveaux mots et partent de « La
journée » quand ils travaillent sur le plan. 194 tests purs, 16 parcours navigateur.

---

## 2026-09-23 — Bureau seulement, thème clair seulement

Décision de Basile : le thème sombre et la version téléphone ne sont pas utiles.

- **Thème sombre retiré** : le bouton de l'en-tête, la fonction de bascule
  (`sim.js`), et toutes les règles `[data-theme="dark"]` des feuilles de style
  (`index.html`, `histoire.css`, `graphe.css`, `interface.css`, `usability.css`).
- **Version téléphone retirée** : tous les blocs `@media` de 900 px et moins
  (`aide.css`, `ateliers.css`, `editor.css`, `flow-center.css`, `histoire.css`,
  `interface.css`, `reglages.css`, `usability.css`, `index.html`). Les
  ajustements pour petits portables (1 000 à 1 250 px) restent.
- La page vise les écrans de bureau : `viewport` à 1 280 px, largeur minimale
  de 1 024 px (au-dessous, elle défile de côté). À 1 024 px, les outils d'une
  vue passent proprement sous ses onglets.
- Corrigé au passage : une ligne orpheline de `reglages.css` faisait ignorer la
  règle suivante, l'encadré d'avertissement des temps de travail.
- **Tests** : les vérifications « téléphone » et « sombre » deviennent « rien ne
  déborde à 1 024 px » ; `browser-smoke` vérifie qu'il n'y a plus de bascule de
  thème. 193 tests purs, 16 parcours navigateur.
- **Docs** : `README.md`, `docs/ETAT_DES_LIEUX.md`, `docs/CAHIER_DES_CHARGES.md`
  (C7 abandonné, §11, décision).

---

## 2026-09-23 — Les chemins et les liens se dessinent en diagramme de nœuds

Proposition de Basile : créer les chemins, les liens et les équipes en reliant
des nœuds, comme au tableau. C'est aussi la forme exacte du calcul.

**Le modèle**
- Un parcours est un graphe : `{ id, nom, noeuds: [service], liens: [{ de, vers }] }`
  (`parcours.js`, `moteur/production.js`). Les parcours en branches enregistrés
  avant sont convertis à la lecture ; le moteur lit encore les deux écritures.
- Les colonnes du tableau « Qui prépare quoi » se déduisent du graphe : un
  groupe par service de départ (« Depuis PLONGE »), puis la jonction.
- Classeur Excel, feuille « Parcours » : une ligne par lien (`Parcours`, `De`,
  `Vers`) ; l'ancienne écriture (`Branche`, `Étapes`) est encore lue.

**Le diagramme** (`graphe.js`, `graphe.css`, nouveaux)
- Tirer le `+` d'un service jusqu'à un autre crée le lien ; « Relier à… » fait
  de même au doigt ou au clavier (Entrée). Un lien choisi se retire par sa croix
  ou la touche Suppr.
- Un lien en double ou qui fermerait une boucle est refusé, avec la raison.
- Disposition automatique en colonnes dans le sens du flux : un service se
  place au milieu de ses amonts, un long lien réserve un couloir et ne passe
  plus sous un autre service, les liens de retour n'étirent rien.
- Les services se déplacent à la souris (Alt + flèches au clavier) ; la
  disposition est retenue (`ory-graphes-v1`, dans la sauvegarde complète) ;
  « Réorganiser » l'oublie.

**Où on le trouve**
- Qui prépare quoi › *Les chemins* : une pastille par chemin, le diagramme, et
  un panneau pour le service ou le lien choisi. Chaque nœud dit ses équipes
  (vert : tout est couvert ; ambre : des repas sans équipe). « + Nouvelle équipe
  ici » crée l'équipe et lui confie les repas du chemin qui n'avaient personne.
- L'unité › *Les liens* : les services et leurs liens dans le même diagramme ;
  un trait tiré crée un lien du type choisi ; choisir un trait ouvre son détail,
  la liste complète est repliée dessous.
- Le « plan de métro » et l'édition par branches sont retirés, avec leur CSS.

**Tests** : `tests/graphe.test.cjs`, `tests/graphe-browser.cjs` (nouveaux) ;
`parcours.test.cjs` (graphe, conversion, boucle), `echanges.test.cjs` (liens et
ancienne écriture), `excel-browser` (le chemin se modifie dans le diagramme).
193 tests purs, 16 parcours navigateur.
**Docs** : `README.md`, `docs/MODELE_ATELIERS.md`, `docs/FORMATS_EXCEL.md`,
`docs/ETAT_DES_LIEUX.md`, `docs/CAHIER_DES_CHARGES.md` (E11, décision).

---

## 2026-09-23 — Des pages épurées : une chose à la fois

Les pages en montraient trop à la fois ; l'œil ne savait plus où se poser.
Chaque étape se découpe maintenant en quelques onglets, sous son titre : un
seul est affiché, les autres attendent derrière leur nom.

**Les onglets** (`onglets.js`, nouveau)
- Les vols : *Les départs* · *Le programme*.
- Qui prépare quoi : *Qui prépare quoi* · *Les chemins* · *Les équipes* ·
  *Leur journée* · *Les repas*.
- Les temps de travail : *Minutes par vol* · *Rythme et pauses*.
- La journée : *Le plan* · *Les chiffres* · *Comparer deux essais*.
- L'unité : *Les liens* · *Ce que le calcul en retient* · *Sauvegarde et limites*.
- Un nombre sur un onglet dit qu'il y a à faire derrière (cases à choisir,
  repas sans équipe, liens à corriger). Le dernier onglet ouvert de chaque étape
  est retenu. Flèches, Début et Fin au clavier. Sur téléphone, la barre défile
  et garde l'onglet ouvert en vue.
- Le découpage ne déplace rien : les éléments portent `data-sous`, une règle
  générée masque ceux des autres onglets.

**Ce qui a quitté l'écran**
- Le bandeau de contexte : l'origine des vols est dite dans *Le programme*, et
  « Chiffres d'exemple » devient un bouton de l'en-tête qui mène aux limites du
  calcul.
- Les quatre indicateurs de la journée et son bilan : dans *Les chiffres*. Le
  plan reste seul avec « En ce moment ».
- « Comparer deux essais » quitte les temps de travail pour la journée ; la
  sauvegarde et les limites du calcul rejoignent L'unité.
- Les outils d'une étape (annuler, rétablir, Excel, importer) montent à droite
  des onglets au lieu de prendre une ligne.
- Les titres de section qui redisaient l'onglet ne gardent que leur phrase ;
  la numérotation « 1. … 4. » disparaît, les messages parlent d'onglets.
- Les points à regarder sont repliés : leur nombre suffit à savoir qu'il y a à
  faire.
- Ouvrir la fiche d'une équipe depuis le tableau mène à l'onglet *Les équipes* ;
  créée depuis le tableau, on reste sur le tableau.

**Fichiers** : `onglets.js` (nouveau), `index.html`, `sim.js`, `ateliers.js`,
`parcours.js`, `reglages.js`, `flow-center.js`, `histoire.css`.
**Tests** : `tests/onglets.test.cjs` (nouveau) ; `histoire-browser` vérifie les
onglets (un à la fois, clavier, onglet retenu, fiche d'équipe, limites) ;
`usability-browser` le contraste des onglets ; les autres parcours passent par
l'onglet voulu. 183 tests purs, 15 parcours navigateur.
**Docs** : `README.md`, `docs/ETAT_DES_LIEUX.md`, `docs/MODELE_ATELIERS.md`,
`docs/CAHIER_DES_CHARGES.md` (E10, registre des décisions).

---

## 2026-09-23 — Cahier des charges consolidé et écarts

- `docs/CAHIER_DES_CHARGES.md` (nouveau) : toutes les demandes depuis le 17/09
  (cahier des charges initial, feuille de route d'Astra, échanges), chacune
  avec sa source, son état vérifié dans le code et l'écart restant ; les
  décisions d'abandon ; les écarts classés par priorité ; les questions à
  trancher.
- `README.md` : lien vers ce document.
- Réponses de Basile consignées : moteur unique en JavaScript (décision déléguée,
  motivée au §14), objectif de plusieurs journées enchaînées, validation au fil
  de l'eau, animations reportées ; priorités révisées ; question du « vivier »
  reformulée avec un exemple ; registre des décisions.

---

## 2026-09-23 — Un site qui se lit en images

Le site était juste mais trop textuel et monochrome. Repris en designer : le
sens passe d'abord par la couleur, le pictogramme et le graphique.

**Des couleurs qui ont un sens** (palettes vérifiées contre le daltonisme, en
clair et en sombre)
- Une par étape : vols bleu, équipes vert d'eau, temps violet, journée
  framboise. La barre d'étapes devient des tuiles colorées avec pictogramme.
- Une par classe de cabine : Business or, Premium violet, Économie turquoise,
  Équipage bleu, Repas spéciaux orange — toujours avec son nom.
- Vert, ambre, rouge réservés aux états (à l'heure, attend, en retard).

**Des pictogrammes** (`icones.js`, nouveau) : un par étape, un par service
(cuisine, plonge, montage, dotation, magasin…), un par état. Le plan porte un
médaillon par service, qui prend la couleur de son état pendant la lecture.

**Des visuels à la place des phrases**
- « Comment ça marche » : une frise de quatre grands pictogrammes reliés.
- La journée : jauge en anneau pour les repas à l'heure, pictogrammes colorés
  pour les retards, le travail et l'attente ; les services en pastilles d'état ;
  une journée vide = un seul encart avec un bouton vers l'étape 2.
- Les vols : trois compteurs qui filtrent, une frise où chaque avion est posé à
  son heure dans la couleur de son état, et un tableau des départs façon
  aéroport, chaque repas en pastille de sa classe.
- Qui prépare quoi : les chemins en plan de métro (une ligne de couleur par
  branche, une station par service) ; le tableau avec les pictogrammes des
  services, les pastilles de classe, et des cases vides discrètes (« + »).
- Les temps de travail : de petites barres par classe pour chaque service, sur
  une même échelle ; l'exemple devient une équation « 60 min ÷ 2 = 30 min ».

**Fichiers** : `icones.js` (nouveau), `histoire.css`, `index.html`,
`demarrage.js`, `sim.js`, `simulation.js`, `ateliers.js`, `parcours.js`,
`reglages.js` ; tests `icones.test.cjs` (nouveau), `histoire-browser`,
`import-browser` ; docs `README.md`, `ETAT_DES_LIEUX.md`.

---

## 2026-09-23 — Un site qu'on comprend sans être du métier

Le visuel est repris de A à Z pour qu'une personne qui n'est pas dans
l'informatique comprenne ce qu'elle regarde.

**Une histoire en quatre étapes, qui est la navigation**
- Les onglets (Simulation, Ateliers, Flux, Réglages, Vols) et le bandeau « Par
  où commencer », qui disaient deux fois la même chose, laissent la place à une
  seule barre : **1. Les vols → 2. Qui prépare quoi → 3. Les temps de travail →
  4. La journée**, et à part **L'unité** (plan et liens entre services). Chaque
  étape dit son état en clair (✓ fait, ! à vérifier, · à faire), un détail
  (« 12 départs · exemple », « 4 repas en retard ») et « à faire ensuite ».
- **« Comment ça marche »** raconte l'histoire en quatre images (des avions
  partent, chaque vol emporte ses repas, des équipes les préparent, le site
  calcule la journée). Ouvert à la première visite, il se rouvre depuis
  l'en-tête.
- Chaque vue a un titre et **une phrase** qui dit ce qu'on y voit.
- L'en-tête ne garde que le nom, « Comment ça marche ? », le thème et
  l'export : l'horloge et les boutons de lecture vivent dans « La journée ».

**Les mots de tous les jours**
- atelier → équipe ; compagnie × classe → repas (« AF · Business », les
  classes en toutes lettres) ; parcours → chemin ; barème, homme-minutes →
  minutes de travail par vol ; rendement → rythme de travail ; échéance →
  « prêts avant » ; flux, liaisons → qui livre qui, liens ; amont → service
  d'avant ; scénarios → essais que l'on photographie (A / B).
- La formule `durée = homme-minutes ÷ personnes ÷ rendement` devient un
  exemple : « 60 minutes de travail pour un vol, à 2 personnes, prennent 30
  minutes ».
- La légende du plan : aucune équipe / équipe sans travail / équipe au
  travail, puis au travail / attend le service d'avant / a fini / pas commencé.
- Les indicateurs : prêts à l'heure, en retard, services au travail,
  services qui attendent — avec une phrase sous chaque chiffre.

**Chaque chose à sa place**
- L'import des vols, le délai de chargement et le décalage des vols passent à
  l'étape 1, « Les vols ». Le tableau des vols y montre le **bilan de la
  journée**, sans dépendre de l'heure rejouée ailleurs.
- « Des repas sans équipe » remplace « Non fabriqué » pour un vol dont une
  partie seulement n'a pas d'équipe.

**Fichiers** : `index.html`, `demarrage.js` (étapes, « Comment ça marche »,
titres), `histoire.css` (nouveau), `sim.js`, `simulation.js`, `ateliers.js`,
`parcours.js`, `reglages.js`, `reglages.css`, `flow-center.js`,
`comparaison.js`, `moteur/production.js` (`libelleClasse`, `enClair`),
`interface.css`, `usability.css`, `demarrage.css`, `editor.css`,
`flow-center.css` ; tests `demarrage` (réécrit), `comparaison`,
`histoire-browser` (nouveau) et les parcours navigateur existants ; docs
`README.md`, `ETAT_DES_LIEUX.md`, `MODELE_ATELIERS.md`, `FORMATS_EXCEL.md`.

---

## 2026-09-23 — « Qui fabrique quoi » : parcours et équipes dans un tableau

Les cartes de parcours pleines de cases rouges, de « Confier » et de
« + Équipe ici… » étaient justes mais illisibles. L'onglet Ateliers se lit
désormais en quatre temps numérotés.

**1. Les parcours** — un schéma neutre par parcours (branches, jonction), côte à
côte, avec les classes qui le suivent. Plus d'équipes ni de rouge ici : seulement
par où l'on passe. « Modifier » ouvre les branches comme avant.

**2. Qui fabrique quoi** — un tableau :
- une ligne par compagnie × classe (départ, parcours modifiable sur place),
  une colonne par service rangée par branche puis la jonction ;
- chaque case dit l'équipe et ses heures : remplie (vert), « à choisir »
  (pointillés), grisée si le parcours ne passe pas par là ;
- un clic sur une case : choisir l'équipe, en créer une, vider la case, et
  cocher « et les N autres cases à choisir » pour toute la colonne ; un clic sur
  un service remplit sa colonne ; « Remplir automatiquement » fait tout ce qui
  n'a qu'une équipe possible ;
- la dernière colonne dit quand la ligne est prête ; un clic la déplie dans le
  temps : une barre par étape, l'attente, l'heure de chargement, et une phrase
  (« prête à 06:45 pour un chargement avant 05:55 : 50 min de retard ; le
  montage a attendu 25 min la dotation ») ;
- jauge des cases remplies, recherche, « lignes à compléter », clavier.

**3. Les équipes** et **4. La journée** : inchangés, renommés.

**Doublons retirés** : les phrases « … est sur le parcours de N classe(s) sans
qu'aucun atelier ne l'y travaille » deviennent une seule ligne qui renvoie au
tableau ; les colonnes « Parcours » et « Services traversés » du tableau des
compagnies × classes, que le nouveau tableau porte.

**Fichiers** : `parcours.js` (`colonnes`, `tableau`, `affecter`, `chronogramme`
par étape, éditeur réécrit), `ateliers.js`, `ateliers.css`, `index.html`
(empreintes) ; tests `parcours` (176 tests purs), `excel-browser`,
`ateliers-browser` ; docs `MODELE_ATELIERS.md`, `ETAT_DES_LIEUX.md`, `README.md`.

---

## 2026-09-23 — Parcours et équipes fusionnés ; barème par compagnie × classe

**Le barème, service par service, par classe ou par compagnie × classe**
- Chaque service du barème a deux saisies : « Par classe » (une valeur commune
  par classe, quelques valeurs propres) ou « Par compagnie × classe » : une
  grille, une ligne par compagnie qui passe par ce service selon son parcours,
  une colonne par classe. Une case vide prend la valeur « Autres compagnies » ;
  sans elle, la case est encadrée de rouge et le résumé du service compte ce
  qui reste « à renseigner ». Un `·` marque un couple hors de ce service.
- Un classeur importé qui porte des valeurs propres bascule le service en grille.
- Le moteur signale une compagnie × classe fabriquée sans aucune minute au
  barème (anomalie `bareme-classe`, non bloquante) : elle travaillerait en temps
  nul sans rien dire.

**Parcours et équipes : une seule vue**
- La section « Parcours et équipes » de l'onglet Ateliers vient juste après les
  anomalies. Chaque étape d'un parcours y montre ses équipes et leurs heures
  pour les classes du parcours (un clic ouvre la fiche), sa couverture
  (« 7 / 9 classes ») et ce qui manque.
- Ce qui manque se complète sur place : « Confier » à l'unique équipe de
  l'étape, un menu s'il y en a plusieurs, « + Équipe ici… » s'il n'y en a
  aucune (équipe qui fabrique, plonge ou mise à disposition ; sa fiche s'ouvre).
  « Confier les classes sans équipe » fait tout ce qui n'a qu'une équipe possible.
- Un chronogramme par parcours suit une compagnie × classe au choix : une ligne
  par branche, l'attente des amonts, la jonction alignée, l'échéance.

**Fichiers** : `reglages.js`, `reglages.css`, `moteur/production.js`,
`parcours.js` (`etapesOrdonnees`, `couverture`, `confier`, `nouvelleEquipe`,
`completer`, `chronogramme`), `ateliers.js`, `ateliers.css`, `sim.js`,
`index.html` (empreintes) ; tests `production`, `parcours` (173 tests purs),
`reglages-browser`, `excel-browser` ; docs `MODELE_ATELIERS.md`,
`FORMATS_EXCEL.md`, `ETAT_DES_LIEUX.md`, `README.md`.

---

## 2026-09-23 — Grand ménage

Tout ce qui n'était plus relié à rien est retiré : environ 710 lignes en moins,
sans changer ce que fait le site.

**Dans la page**
- L'ancien panneau d'édition des zones (coordonnées X/Y, « Tracer une forme »,
  « Copier le JSON », « Tout réinitialiser »…) : l'éditeur du plan le
  remplaçait au démarrage, ses boutons n'étaient branchés sur rien.
- Les encarts « ROBOT » et « TUNNELS » dessinés dans les zones, vides depuis
  l'ancien moteur ; la couche des stockages, construite puis masquée aussitôt.
- Le sous-titre « 3 tunnels de lavage » de la plonge, chiffre figé d'un autre
  temps : les tunnels se décrivent dans les ateliers.
- La plonge dans le barème de démonstration : elle travaille au débit de ses
  tunnels, pas en homme-minutes. Le classeur du barème ne propose plus de
  lignes pour un service dont les équipes ne lisent pas le barème (plonge, mise
  à disposition, robot).

**Dans le code**
- `sim.js` : le tracé de zones à la main (rectangle, polygone, poignées,
  déplacement, redimensionnement), jamais déclenché depuis l'éditeur du plan ;
  l'écriture de l'ancienne clé `orly-zones` (sa relecture reste, pour migrer
  un très ancien tracé) ; les arêtes de flux codées en dur, redessinées aussitôt
  par le Centre des flux ; la navigation entre panneaux de l'ancienne colonne ;
  des propriétés de zones que plus rien ne lisait (`staff`, `sink`, `buffer`…).
- La sauvegarde complète ne cherche plus `ory-postes-v2`, que plus rien n'écrit.
- Styles : une soixantaine de règles et trente variables de couleur sans cible
  (jauges, graphique, stockages, poignées, anciennes grilles d'équipements).
- Exports de modules que personne n'importait.

**Dans les textes**
- L'accueil décrivait « charge par atelier, goulots, trame de 50 cm » et
  affirmait que le plan était public : il décrit le site actuel, et rappelle que
  le plan et les classeurs restent en local.
- L'éditeur du plan parlait d'« atelier simulé » et de « ressource » : il dit
  « service du plan ». Le Centre des flux ne prétend plus que son graphe donne
  le parcours des classes.
- `docs/PROCEDE.md`, guide d'un module supprimé, est retiré.

- Vérification : 166 tests purs et quatorze parcours navigateur au vert.

## 2026-09-23 — Excel, parcours par classe, et fin du compte au passager

Six demandes, livrées ensemble parce qu'elles se tiennent : on ne peut pas
échanger un barème avec Excel sans avoir d'abord fixé son unité, ni proposer
une ligne par compagnie × classe et par service sans savoir par où chacune passe.

**Plus de « par passager ».** Le barème comptait des minutes par passager ;
cela ne décrivait rien de réel. Il compte désormais des **minutes par vol**, par
service et par compagnie × classe : une valeur **commune** par classe (`*/BC`),
et des valeurs **propres** à une compagnie (`AF/BC`) qui l'emportent. La journée
d'une classe vaut ses minutes par vol fois son nombre de vols ; le remplissage
n'y change rien. Le matériel suit la même règle : des unités par vol, par classe
présente à bord. Le nombre de passagers ne sert plus qu'au robot, qui compte
bien des plateaux. Un barème ou un matériel d'hier est **converti** à
l'ouverture (passagers types BC 25, PC 40, YC 190, CREW 7, SPML 10), et la page
le dit.

**Un parcours par compagnie × classe.** Toutes les classes ne passent pas par
les mêmes services. Un parcours est fait de **branches** qui partent en
parallèle et se rejoignent — l'agro par les appros, la légumerie et la cuisine ;
le matériel par la plonge et la dotation ; le produit compagnie par le magasin ;
tout se retrouve au montage. Deux parcours types sont créés d'office :
« Complet » (BC, PC, CREW, SPML) et « Sans cuisine » (YC, qui ne voit ni la
cuisine ni la légumerie). Ils se modifient étape par étape dans l'onglet
Ateliers ; une compagnie × classe peut suivre un autre parcours que sa classe.
Une étape sans équipe est **enjambée** et signalée ; un atelier qui fabrique une
classe hors de son parcours est signalé ; un parcours qui boucle est refusé. Le
graphe du Centre des flux ne décide plus que pour les classes sans parcours.

**Tout se pilote depuis Excel.** Trois classeurs, exportés en `.xlsx`, modifiés
dans le tableur, réimportés :

- **Ateliers** — équipes, fabrications (une ligne par lot : c'est là qu'on
  change ou qu'on ajoute des compagnies × classes), tunnels, classes, parcours
  (une branche s'écrit `PLONGE > DOTATION > MONTAGE`), matériel ;
- **Barème** — une ligne par compagnie × classe **et par service de son
  parcours** : exactement ce que l'étude de temps doit remplir ;
- **Vols** — feuilles « Départs » et « Retours ».

Un import refusé ne change rien et dit, en une fois, toutes les lignes à
corriger ; un import réussi s'annule. Les services s'écrivent par leur nom sur
le plan ou leur identifiant. Le format est décrit dans `docs/FORMATS_EXCEL.md`
et dans la feuille « Lisez-moi » de chaque classeur.

Pas de bibliothèque : `tableur.js` lit et écrit le `.xlsx` lui-même (archive via
`DecompressionStream`, natif). SheetJS n'est plus publié sur npm dans une version
sans faille connue, et le site doit marcher hors ligne. La lecture est testée sur
un classeur compressé produit par un autre logiciel.

Corrigé au passage : l'import des vols prenait une quantité ou une heure égale
à zéro (minuit) pour une case vide ; plusieurs messages nommaient un service par
son identifiant (« prepa ») au lieu de son nom (« MONTAGE »).

- Fichiers : `tableur.js`, `parcours.js`, `echanges.js` (nouveaux),
  `moteur/production.js`, `ateliers.js`, `reglages.js`, `ui-model.js`, `sim.js`,
  `flow-center.js`, `index.html`, `ateliers.css`, `reglages.css` ;
  `docs/FORMATS_EXCEL.md` (nouveau), `docs/MODELE_ATELIERS.md`, README, état
  des lieux.
- Tests : `parcours`, `tableur`, `echanges`, `excel-browser` (nouveaux) ;
  `production`, `reglages-browser`, `ateliers-browser`, `sauvegarde-browser`,
  `aide-browser`, `flows-browser` mis à jour.
- Vérification : 165 tests purs et quatorze parcours navigateur au vert.

## 2026-09-23 — Un seul moteur

L'ancien moteur de démonstration est retiré. Depuis que la vue Simulation relit
la journée des ateliers, il ne servait plus qu'à une comparaison A/B menée sur
**un autre modèle que celui qu'on décrit** — des curseurs d'effectif, de
contenance, de vivier ou de calendrier qui ne changeaient rien à ce qu'on
regardait.

- **Supprimés** : `moteur/orly.js`, `moteur/ressources.js`, `moteur/mesure.js`,
  `moteur/procede.js` et son exemple, leurs 59 tests, et tout ce qui les
  pilotait dans Réglages (effectifs, équipe du soir, robot, contenances,
  vivier, calendrier multijour, tunnels, stock de matériel). Ce qu'ils
  décrivaient se décrit maintenant atelier par atelier.
- **Conservés** : le noyau à événements discrets (`moteur/noyau.js`), sur
  lequel tourne le modèle par ateliers, et le panneau « Horaires de vols ».
- **Scénarios A/B refaits** sur le modèle par ateliers (`comparaison.js`,
  nouveau, testé). La journée étant déjà calculée, capturer **fige** réglages
  et résultats. Le tableau sépare les deux, fait ressortir ce qui diffère et
  écrit « mieux » ou « moins bien » sur chaque résultat qui bouge — le mot, pas
  seulement la couleur. Il vit dans sa propre section, « Comparer deux
  scénarios ».
- **Le décalage global des vols** agit enfin sur le calcul : il n'était lu que
  par l'ancien moteur.
- **Jeu de démonstration** sorti du moteur dans `vols-demo.js` : ce n'est
  qu'une donnée, au format de l'import.
- Nettoyés : les jauges d'occupation vides dans les zones, les jetons animés,
  le badge rouge du goulot, l'indicateur et le statut par vol de l'ancien
  moteur dans `ui-model.js`, les styles devenus orphelins. Le périmètre du
  calcul (« Non calibré · limites ») décrit désormais le modèle par ateliers.
- Documentation : README, état des lieux ; le guide du procédé et l'étude des
  moteurs portent une note « retiré, pour mémoire ».

- Vérification : 133 tests purs et treize parcours navigateur au vert.

## 2026-09-23 — La vue Simulation relit la journée des ateliers

Troisième des trois points d'ergonomie. La vue Simulation tournait encore sur
l'ancien moteur : effectifs par curseur, files, contenances. On décrivait
l'unité dans « Ateliers de travail » et on en regardait **une autre** sur le
plan. Deux vérités sur le même écran.

Le modèle par ateliers calcule la journée **d'un coup** : il n'y a donc plus
rien à « lancer », il y a une journée à **relire**.

- **Transport** : « ▶ Lire », « ⏭ Pas » (saute au prochain changement, pas à
  la minute suivante), « ↺ Début » et un **curseur de temps** qui va dans les
  deux sens. Sans atelier décrit, le bouton est grisé et le dit : « Rien à
  relire : décrivez des ateliers ».
- **Plus de verrou** : changer un atelier, un réglage ou le programme de vols
  recalcule la journée dans l'instant. « Recommencer » disparaît.
- **Le plan** : quatre états seulement — au travail, attend un amont (en
  pointillé, pour ne pas dépendre de la couleur), a fini, pas commencé. Au début
  de la journée il reprend l'état de paramétrage ; il n'existe plus de service
  « hors calcul ».
- **Les indicateurs** : « Échéances tenues » ne juge que les échéances **déjà
  passées** — à l'aube il affiche « — », plus un « 0 % » rouge qui accusait une
  journée n'ayant rien raté. Puis « Échéance dépassée », « Au travail »,
  « En attente ».
- **Panneau de droite** : le point d'attention nomme le poste qui attend
  depuis le plus longtemps et, pour un service choisi, ses équipes et ses lots
  avec leurs heures. « La journée calculée » résume le résultat final. Le
  graphique et les taux d'occupation de l'ancien moteur sont retirés.
- **Vols** : un départ est suivi classe par classe. Une classe que personne ne
  fabrique est dite « Non fabriqué — onglet Ateliers » au lieu d'un faux retard.
  Les filtres correspondent enfin à leurs libellés.
- **Export** : la journée calculée (départs, classes, journal des lots),
  et non plus l'état interne de l'ancien moteur.

Corrigé au passage :

- l'import d'un programme de vols ne recalculait plus la journée des ateliers
  (régression de cette refonte, attrapée par le test de fumée) ;
- au survol, les boutons de l'en-tête passaient en texte vert sur fond bleu
  foncé, illisible ;
- deux anciens bouts de code réactivaient « Lire » sur une journée vide.

Les curseurs de l'ancien moteur, dans Réglages, ne pilotent plus que la
comparaison A/B ; ils le disent. Leur suppression est l'étape suivante.

- Fichiers : `simulation.js` (nouveau), `replay.js`, `sim.js`, `index.html`,
  `demarrage.css`, `usability.css`, `reglages.js` ; tests `replay`,
  `browser-smoke`, `etat-plan-browser`, `import-browser`, `editor-browser`,
  `storage-browser`, `reglages-browser`.
- Vérification : 205 tests purs et treize parcours navigateur au vert.

## 2026-09-22 — Le barème, un service à la fois

Deuxième des trois points d'ergonomie. Onze services × cinq classes × deux
colonnes faisaient **cent dix champs numériques d'un bloc**. Personne ne lit
ça : on cherche sa ligne, on se trompe de colonne, on renonce.

- Le barème devient une **liste de services**. Replié, chacun tient en une
  ligne qui montre ses minutes par unité — `BC 1,4 · PC 0,7 · YC 0,28 ·
  CREW 1,4 · SPML 2,2` — et le fixe par vol s'il existe.
- Ouvert, il montre **dix champs et rien d'autre**. Le navigateur n'en garde
  **qu'un ouvert** à la fois (`name` sur le `<details>`), sinon on retrouve le mur.
- À l'arrivée : **zéro champ à l'écran** au lieu de cent dix.
- Un service **sans barème** porte un liseré orange et sa marque « non
  renseigné » sans qu'on ait à l'ouvrir : il travaillerait en temps nul.
- Un service qui **porte une équipe** est marqué « équipe » : ce sont ses
  lignes qui comptent d'abord.
- Les actions passent **au-dessus** de la liste : l'import est le vrai chemin
  d'entrée d'une étude, il ne doit pas être enterré sous le tableau.
- Le service ouvert **survit à un rendu** : sans cela, saisir une valeur
  refermait la fiche qu'on était en train de remplir.

Corrigé au passage : devenu élément flex à côté de son « ? », un titre de
section se réduisait à la largeur de son texte et son filet de séparation n'en
soulignait plus qu'un bout.

- Vérification : 193 tests purs et treize parcours navigateur au vert.

## 2026-09-22 — Un « ? » plutôt qu'un paragraphe

Deuxième passe d'ergonomie, sur le premier des trois points restés ouverts :
**tout était expliqué en permanence, au même niveau visuel que les champs.**
L'œil ne savait plus où était le geste à faire.

| Vue | Mots visibles avant | Après | Paragraphes de 20 mots et plus |
|---|---|---|---|
| Ateliers | 175 | **74** | 2 → **0** |
| Flux | 195 | **168** | 1 → **0** |
| Réglages | 574 | **161** | 16 → **0** |

La règle, tenue partout (`aide.css`) :

- **reste visible** ce qui guide le geste — une phrase, les unités, un libellé ;
- **passe derrière le « ? »** le pourquoi, les définitions, les mises en garde
  de fond. Rien n'est supprimé : tout est à un clic.

C'est un `<details>` natif — donc au clavier et à la recherche dans la page
sans une ligne de JavaScript. Le corps est une **bulle ancrée** : ouvrir une
aide ne déplace rien.

Trois défauts trouvés en le posant :

- `display:block` sur un enfant de `<details>` **écrase le masquage du
  navigateur** : l'aide serait restée ouverte en permanence, exactement ce
  qu'on voulait éviter.
- Dans le fil du texte, le corps **grossissait la ligne qui le portait** :
  ouvrir l'aide d'un titre écrasait ce titre sur la gauche.
- Un `<details>` **ne peut pas vivre dans un `<p>`** : le navigateur referme le
  paragraphe, et le « ? » tombe à la ligne. Les conteneurs concernés sont
  devenus des `<div>`, et les aides de titre sortent du `<h2>`/`<h3>`.

- `tests/aide-browser.cjs` tient la règle : aucun pavé imposé, l'aide s'ouvre
  sans rien déplacer, aucune aide imbriquée dans un titre ou un paragraphe,
  chaque « ? » porte un libellé, et rien ne déborde sur téléphone.
- Vérification : 193 tests purs et treize parcours navigateur au vert.

## 2026-09-22 — Par où commencer : un fil, et un seul en-tête

« Il faut retravailler tout le site pour qu'il soit bien plus user friendly. »
Première passe, sur ce qui manquait le plus : **on ne savait ni par quoi
commencer, ni où l'on en était.**

**Un fil de mise en route** (`demarrage.js`, `demarrage.css`), sous les onglets,
sur toutes les vues. Cinq étapes dans l'ordre où on les fait — vols, plan,
ateliers, flux, barème — chacune avec son état réel et son geste suivant, et
une phrase qui dit quoi faire maintenant. Il ne calcule rien de neuf : il relit
ce que les autres savent déjà. Trois états seulement, chacun avec un **signe**
en plus de sa couleur. Tout au vert, il se réduit à une ligne.

Les **ateliers passent avant les flux** : c'est l'atelier qui met un service sur
le chemin d'une classe, donc sans équipe le graphe ne porte aucun parcours et
rien ne peut en être jugé. Le fil le dit au lieu d'afficher un faux « fait ».

**Un seul en-tête.** L'horloge, « Lancer », la vitesse de lecture et les quatre
indicateurs ne décrivent que la vue Simulation — ils s'affichaient partout. Sur
« Ateliers » ou « Réglages », c'était un gros bouton vert invitant à lancer ce
qu'on ne regardait pas, et **trois bandeaux avant le contenu**. Ils restent dans
leur vue ; les réglages de l'ancien moteur portent désormais « Ouvrir la vue
Simulation » et « Recommencer » — ce dernier là où la page le nomme déjà.

**Les indicateurs attendent d'avoir quelque chose à dire.** Avant le lancement
ils valaient « — », « 0 », « 0 OF », « 0 plateaux/h » : une bande entière pour
ne rien dire, juste au-dessus du plan qu'on venait voir.

Corrigé au passage : sans `data-vue` sur `<body>` au premier chargement, les
commandes de la vue Simulation disparaissaient dès l'arrivée. Et
`zoom-browser` cliquait des coordonnées en dur, que toute bande ajoutée
au-dessus du plan cassait ; il cherche maintenant lui-même un point libre,
avec le sélecteur qu'emploie le gestionnaire.

- Tests : `tests/demarrage.test.cjs`, neuf tests purs sur `etapes(etat)`.
- Vérification : 193 tests purs et douze parcours navigateur au vert.

## 2026-09-22 — Le matériel ne se compte plus au seul passager

« Je ne comprends pas l'utilité d'“unités par passager”, notre unité par
passager n'est pas utile. » Le réglage était le bon endroit, mais la mauvaise
question : **un trolley part avec le vol**, pas avec le passager, et sa
quantité ne bouge pas parce que la cabine est à moitié vide.

- `moteur/production.js` : le matériel se compte comme le barème —
  **par passager ET par vol, classe par classe**. Une unique « unité par
  passager » devait faire les deux, et n'en faisait bien aucune.
- Qui n'a pas d'unité au passager met cette colonne à **zéro** : le compte se
  fait alors uniquement par vol, ce qui est le cas le plus courant.
- `unitesDe()` relit une saisie d'hier — un `parPax` scalaire — et rend
  exactement le même résultat. Le réglage brut est lu **avant** la fusion avec
  le défaut, sans quoi la table par défaut masquait la valeur héritée.
- `ateliers.js` : le champ unique devient une petite table à cinq lignes.
- Vérification : 184 tests purs et douze parcours navigateur au vert.

## 2026-09-22 — CREW et SPML, et les deux débits de la plonge

**Deux classes de plus.** `CABINES` devient `['BC','PC','YC','CREW','SPML']`.
Les deux dernières ne sont pas des cabines mais se fabriquent comme elles :
les plateaux de l'**équipage**, et les **repas spéciaux**. Les compter à part,
c'est pouvoir leur donner leur propre barème — un repas spécial ne coûte pas
le temps d'un plateau de masse, et le noyer dans l'économie sous-estimait la
cuisine.

- `ui-model.js` : colonnes **facultatives** `nb_CREW` et `nb_SPML`. Un export
  qui ne les porte pas reste lisible ; elles valent zéro et ne créent rien.
- Le barème passe à cinq colonnes, le modèle CSV et le jeu de démonstration
  les portent. Le jeu de démonstration compte donc 34 classes au lieu de 20.

**La plonge se décrit vraiment tunnel par tunnel.** « Pour plonge et tunnels
détaille plus, ça peut être pour chaque tunnel et pas au global. » Le défaut
n'était pas l'affichage : c'était que **le débit s'additionnait sans se
demander s'il y avait les gens**.

- Chaque tunnel porte désormais les **personnes qu'il faut pour le tenir**.
  Le débit de la plonge est la somme de ceux qui **tournent vraiment**.
- Les tunnels sont servis **dans l'ordre de la liste** — à vous de mettre en
  tête ceux qu'on allume d'abord. Ceux que l'effectif ne couvre pas sont
  **nommés et laissés à l'arrêt**, avec un liseré orange et une anomalie.
- Trois tunnels à 300 u/h tenus par deux personnes annonçaient 900 u/h. C'était
  le chiffre le plus faux du modèle, et rien ne le disait.
- « Mais un débit par tunnel de plonge **et pour l'ensemble des tunnels**. »
  La plonge porte donc aussi un **débit maximum de l'ensemble**, facultatif :
  ce qui est partagé entre les lignes — le côté sale, le séchage, le retour des
  paniers — les bride toutes. Sans lui, ajouter un quatrième tunnel augmentait
  le débit sans fin, ce qu'aucune plonge ne fait.
- **Deux limites, et c'est la plus basse qui compte.** La fiche affiche les
  trois nombres côte à côte — somme des lignes, plafond, **débit retenu** —
  pour qu'on voie d'un coup d'œil lequel décide, et le cadre passe à l'orange
  quand c'est le plafond.
- `tunnelsQuiTournent()` dans `moteur/production.js` porte les deux.
- Vérification : 179 tests purs et douze parcours navigateur au vert.

## 2026-09-22 — Le navigateur ne peut plus servir une version périmée

« Je ne vois rien sur le visuel. » Le déploiement était vert, le dépôt à jour,
et la page servie datait. GitHub Pages met ses fichiers en cache
quelques minutes, les navigateurs bien plus longtemps — et le pire n'est pas de
voir l'ancienne version, c'est d'en voir **un mélange** : un `index.html` neuf
avec un `sim.js` périmé, donc une page cassée. C'est arrivé deux fois.

- `outils/empreinte.cjs` : chaque script et chaque feuille de style porte
  `?v=<empreinte>`, huit caractères du hachage de **son contenu**. Le fichier
  change, l'URL change, le navigateur redemande ; le fichier ne change pas,
  l'URL ne change pas, le cache fait son travail.
- `tests/empreinte.test.cjs` **refuse** une page dont une empreinte a vieilli :
  l'oubli ne peut plus partir sur la branche.
- Le Centre des réglages affiche la **version servie**, pour répondre d'un coup
  d'œil à « mon navigateur a-t-il bien la dernière ? »
- Vérification : 167 tests purs et douze parcours navigateur au vert.

## 2026-09-22 — Le Centre des réglages règle enfin le bon moteur

Le Centre des réglages décrivait encore le seul moteur de démonstration :
effectifs par curseur, contenances, vivier, scénarios A/B. Depuis les ateliers
de travail, ce n'est plus là que se joue la production — et un réglage qui ne
règle rien est pire qu'un réglage absent.

**Une section « Le modèle de production », en tête** (`reglages.js`,
`reglages.css`, clé `ory-modele-v1`) :

- le **barème** — homme-minutes par service × cabine, en clair et modifiable
  case par case. Il n'était jusqu'ici qu'une constante du moteur.
- il **s'importe et s'exporte** (`schema: "ory-bareme"`) : c'est ainsi qu'une
  étude de man-minutes entrera en bloc. L'export donne le gabarit.
- un service que le barème ne connaît pas est marqué **« non renseigné »** —
  sans quoi il travaillait en temps nul sans rien dire. Une **annexe** hérite du
  barème de l'atelier dont elle dépend.
- l'avertissement « **valeurs de démonstration, non calibrées** » est là où on
  les modifie, pas seulement dans un coin de la page.
- le **rendement**, et les **règles de poste** : seuils de pause (ajoutables,
  retirables) et durée de présence.
- les **horaires de vols** remontent ici : le délai de chargement fixe
  l'échéance d'une compagnie × classe. Un seul champ pour les deux moteurs —
  deux champs pour une valeur finiraient par diverger.

**Le régime de poste devient celui de la maison.** `moteur/production.js` :
`normaliserRegime(regime, defaut)` et `simuler({regime})`. Un atelier ne retient
sa présence que s'il en a fixé une ; sinon il suit le réglage général, et
changer la règle commune les déplace tous. Dans la fiche d'un atelier, le champ
est vide avec le réglage général en filigrane ; le vider y revient.

**Le reste est nommé pour ce qu'il est.** « Ancien moteur de démonstration » :
ces réglages ne pilotent que la vue Simulation, restée sur le moteur précédent.
Le modèle par ateliers n'a ni file d'attente ni contenance.

- `sim.js` : le barème entre dans la **sauvegarde complète** — l'oublier
  ramènerait les valeurs de démonstration sans le dire.
- Corrigé au passage : un `input[type=number]` refuse la virgule, et le barème
  paraissait vide ; et un rendu déclenché par la sortie d'un champ arrachait le
  bouton qu'on était en train de cliquer — les blocs ne sont plus redessinés
  quand rien n'a bougé.
- Tests : `tests/reglages-browser.cjs`, onzième… **douzième** parcours.
- Vérification : 163 tests purs et douze parcours navigateur au vert.

## 2026-09-22 — La mise à disposition, et le Centre des flux qui décide

Trois points signalés à la relecture de l'onglet Ateliers.

**Une classe déclarée ne porte plus que son identité.** « Passagers, vols et
échéance, tu les auras à l'import du planning des vols. » Exact : les
redemander à la main ouvrait deux vérités pour la même classe.

- `ateliers.js` : le formulaire « + Compagnie × classe » ne demande plus que la
  **compagnie** et la **cabine**. Les trois champs de volume disparaissent.
- Une classe déclarée que l'import ne porte pas est marquée **« hors import »**
  et affiche « — » plutôt qu'un volume inventé.
- Une classe que le programme porte déjà garde **ses** chiffres : une
  déclaration ne les écrase plus.

**Un nouveau type d'atelier : la mise à disposition.** « Les zones qui mettent
uniquement à disposition du matériel ou des matières premières n'ont ni
man-minutes ni temps de production. »

- `moteur/production.js` : `type: 'dispo'`. Ni effectif, ni barème, ni durée,
  ni liste — elle sert **toutes** les compagnies × classes sans qu'on les
  énumère. **Permanente par défaut** ; décochée, elle prend une heure
  d'ouverture et son aval l'attend.
- Elle **ne fabrique rien** : une classe dont c'est la seule étape reste
  « jamais fabriquée ». Sans cela, ouvrir un magasin aurait suffi à afficher
  « 100 % à l'heure ».
- Elle figure au **parcours** de ce qu'elle sert, et sur le planning comme un
  repère — pas comme une barre de durée nulle.
- Deux ateliers dont l'un est une mise à disposition, dans le même service :
  signalé, car le second ne serait jamais attendu.

**Le Centre des flux refondu.** Depuis les ateliers de travail, ce graphe donne
le parcours : son bandeau disait pourtant encore « sans effet sur le calcul ».

- Le badge dit désormais ce qu'il en est, et une section
  **« Ce que le modèle en lit »** passe **avant** la liste : un tableau
  service par service — ce qu'il est, ce qu'il **attend**, à qui il **livre**.
- Elle nomme ce qui empêcherait la journée de se jouer : un service qui
  **fournit sans avoir d'équipe**, une équipe qui ne fabrique rien, un service
  relié à personne, une **boucle sans fin**. Une alerte par nature de problème,
  pas une par service.
- Les règles de circulation humaine descendent en bas, avec leur périmètre dit :
  de la description, le modèle ne déplace pas encore les personnes.
- Modifier une liaison **recalcule** désormais les ateliers.
- Tests : cinq tests moteur pour la mise à disposition, une section navigateur
  dans `ateliers-browser` et une dans `flows-browser`.
- Vérification : 163 tests purs et onze parcours navigateur au vert.

## 2026-09-22 — Confirmer la création d'un atelier, câbler une annexe

Deux points signalés à l'usage, [BUG-015](BUGS.md) et [BUG-016](BUGS.md).

**« On ne peut pas valider la création d'un atelier. »** La fiche s'enregistrait
déjà à chaque frappe, mais rien ne le disait : un formulaire sans bouton laisse
croire que rien n'est pris.

- `ateliers.js` : un bouton **« Terminé »** en tête des actions referme la fiche
  et confirme l'enregistrement dans la ligne d'état.
- Le message de création le dit aussi : « Atelier créé et **déjà enregistré**… »

**« Ma seconde zone Armement n'apparaît pas dans les flux. »** Le Centre des
flux ne retenait que les onze ateliers du moteur.

- `flow-center.js` : une **annexe est un emplacement comme un autre**. On peut
  lui adresser une liaison.
- `sim.js` : l'héritage des liaisons du parent devient un **défaut, pas une
  règle**. Une annexe sans liaison à son nom hérite de celles de son atelier ;
  dès qu'on lui en saisit une, la saisie l'emporte. C'est ainsi qu'on donne à
  « Armement 2 » un parcours qui lui soit propre.
- `sim.js` : `zoneParId()` trouve la géométrie d'une annexe pour tracer le flux
  sur le plan — sans quoi le tracé entier tombait. Un flux dont une extrémité
  a disparu est simplement ignoré.
- Tests : `ateliers-browser` § 3 bis et `annexe-browser` § 6.
- Vérification : 156 tests purs et onze parcours navigateur au vert.

## 2026-09-22 — Le mot « lot » disparaît, et l'arrêt programmé se distingue de la pause

Deux points de vocabulaire signalés en relecture : « je ne comprends pas le
truc des lots », et « pourquoi on rajoute les pauses alors que l'opérateur en
a une automatiquement ». Le modèle ne change pas ; ce qu'on en lit, si.

- `ateliers.js` : la section ne s'appelle plus « Lots, dans l'ordre de
  fabrication » mais **« Ce que cette équipe fabrique, dans l'ordre »**, et la
  règle tient en une ligne : *une ligne = une fabrication ; plusieurs sur la
  même ligne sortent ensemble, sur deux lignes l'une après l'autre.*
- L'en-tête d'une ligne est son **numéro** — `1.`, `2.` — et les classes sont
  **dans cet en-tête**, plus en dessous : on voit la fabrication d'un coup d'œil.
- Ajouter se fait **en un geste** : un menu « + Ajouter une fabrication… » crée
  la ligne déjà remplie, au lieu d'un bouton qui créait une ligne vide à
  compléter ensuite. Chaque ligne porte son « + fabriquer en même temps… ».
- Les pauses saisies à la main deviennent l'**« Arrêt programmé »**, replié par
  défaut, et disent ce qu'elles ne sont pas : la pause de l'équipe est déjà
  comptée par le régime de poste. Un arrêt programmé est une plage où **rien ne
  tourne** — machine à l'arrêt, local fermé, créneau de nettoyage — à une
  heure fixe, pas après un temps de travail.
- `ateliers.css` : styles des chips en en-tête, des deux menus d'ajout et du
  repli de l'arrêt programmé.
- Tests : quatre parcours navigateur suivent le nouveau geste d'ajout, et
  `ateliers-browser` ouvre le repli avant d'ajouter un arrêt.
- Vérification : 156 tests purs et onze parcours navigateur au vert.

## 2026-09-22 — Le débit d'une plonge est la somme de ses tunnels

- `moteur/production.js` : `debitLavage()` additionne les débits des tunnels
  **actifs** d'un atelier de lavage. Un atelier sans liste de tunnels retombe
  sur son débit global, pour les saisies antérieures.
- `ateliers.js` : la plonge se décrit tunnel par tunnel — nom, débit, en
  service ou non — et l'interface affiche la somme. Un tunnel deux fois plus
  rapide compte pour ce qu'il vaut, pas pour un.
- Un tunnel se met **à l'arrêt sans être supprimé** : c'est ainsi qu'on essaie
  une panne. Tous arrêtés, le modèle refuse plutôt que de laver à zéro.
- Vérification : 156 tests purs et onze parcours navigateur au vert.

## 2026-09-22 — Le poste avec ses pauses, et la boucle du matériel

Deux contraintes réelles entrent dans le modèle. La note complète est dans
[docs/MODELE_ATELIERS.md](docs/MODELE_ATELIERS.md).

**Le poste.** Une équipe prend **15 min après 3 h de travail**, **30 min après
6 h**, et reste **8 h 15 sur le site** — soit 7 h 30 de travail effectif. Les
seuils comptent le travail *cumulé*, pas l'heure qu'il est : une équipe qui
attend ses amonts ne consomme pas son crédit, donc ne prend pas sa pause.

- Un lot que le poste ne peut pas finir est **laissé inachevé et signalé** : sa
  classe ne sort pas, et les lots suivants ne sont pas commencés. C'est le
  résultat le plus utile — ce qui ne rentre pas dans la journée.
- Le régime se désactive atelier par atelier, la présence se règle.

**Le matériel en boucle.** Trolleys et porcelaine ne s'achètent pas : un départ
les emporte, un retour les ramène sales, la plonge les rend propres. Un compte
unique, en unités par passager.

- Nouveau type d'atelier **Lavage** : pas de lots, son travail vient des retours
  à mesure qu'ils arrivent, à son débit en unités par heure. Il suit le même
  régime de poste — ce qui arrive après sa fin de poste reste sale.
- Un atelier **« emporte du matériel propre »** attend, avant chaque lot, que le
  compte couvre ses classes. Service premier arrivé, premier servi.
- Le bilan dit ce que la boucle a fait : revenu, lavé, emporté, reste propre,
  **plus bas niveau** et attente. Retours = départs → le stock revient à zéro ;
  retours > départs → l'excédent reste disponible.
- Un lot qui n'obtient **jamais** son matériel figure au journal sans fin : sans
  cette trace, sa classe paraissait fabriquée par ses autres étapes.
- Corrigé au passage : les cases à cocher héritaient d'une largeur pleine qui
  rejetait leur libellé hors de l'écran ; et les réglages du matériel, qui ne
  vivent pas dans une carte d'atelier, étaient ignorés en silence à la saisie.
- Vérification : 153 tests purs et onze parcours navigateur au vert.

## 2026-09-22 — La liste des compagnies × classes se retouche

- `ateliers.js` : chaque ligne du tableau porte un bouton **Retirer**, et un
  bouton **+ Compagnie × classe** ajoute ce que le programme de vols ne porte
  pas (compagnie, cabine, passagers, nombre de vols, échéance).
- **Les liens suivent** : retirer une classe la retire de **chaque lot** de
  chaque atelier, et un lot vidé de sa dernière classe disparaît avec elle.
  Un lot resté vide parce qu'on vient de le créer, lui, est conservé. Le
  message nomme les ateliers touchés et les lots supprimés.
- Un retrait pris sur le programme se **rétablit** d'un clic : les classes
  retirées restent listées au-dessus du tableau.
- Un ajout portant l'identifiant d'une classe du programme la **remplace** :
  c'est la façon de corriger un volume sans toucher au fichier de vols.
- `moteur/production.js` : `simuler()` accepte une liste `classes` qui remplace
  celle déduite des vols. Un lot qui nomme une classe inconnue est refusé en la
  nommant.
- Corrigé au passage : le libellé pour lecteur d'écran de la dernière colonne,
  en position absolue sans bloc englobant, rallongeait le défilement horizontal
  de toute la page sur mobile.
- Vérification : 138 tests purs et onze parcours navigateur au vert.

## 2026-09-21 — Refonte : le modèle par ateliers de travail remplace la grille

La grille 50 × 50, les équipements et la bibliothèque sont **abandonnés**. Un
atelier n'occupe plus de place dans l'espace : c'est une équipe, décrite par ce
qu'elle fait, quand elle commence et à combien.

- **`moteur/production.js`** (nouveau) : compagnie × classe déduite des départs,
  ateliers à lots ordonnés, atelier robot à débit et effectif minimum, pauses,
  parcours lu du graphe du Centre des flux. Un service ne travaille un lot que
  lorsque **tous ses fournisseurs** ont livré ses classes.
- Un cycle dans les liaisons n'est refusé que s'il bloque **une classe réelle** :
  les retours (quais → plonge → dotation → quais) bouclent sans gêner personne.
- **`ateliers.js` / `ateliers.css`** (nouveaux) : l'onglet « Ateliers de travail »
  — saisie par service, planning en barres avec l'attente des amonts, et une
  table de couverture qui nomme les classes que personne ne fabrique.
- **Une annexe hérite des liaisons de son atelier** : un atelier posé dans
  « Armement 2 » attend et alimente les mêmes services qu'Armement.
- **Supprimés** : `workshop-grid.js`, `workshop-grid.css`, `postes/`, la reprise
  des effectifs depuis la grille, le pilotage des tunnels et des lignes robot
  par la grille, et les trois parcours de test correspondants.
- Le barème d'homme-minutes est une **table unique, non calibrée**, faite pour
  être remplacée en bloc par l'étude à venir.
- Vérification : 136 tests purs et onze parcours navigateur, dont
  `tests/production.test.cjs` (23) et `tests/ateliers-browser.cjs`.

**Reste à faire** : la vue Simulation tourne encore sur l'ancien moteur
(`moteur/orly.js`) et ses réglages. La brancher sur le nouveau modèle, puis
déposer l'ancien, est l'étape suivante.

## 2026-09-21 — BUG-014 : sortir la création de liaison du fil de la liste

- `flow-center.js` : le formulaire d'ajout portait la même carte et les mêmes
  quatre champs que les liaisons juste en dessous ; on lisait son bouton comme
  appartenant à la première d'entre elles.
- Un bouton **« + Nouvelle liaison »** rejoint la barre de filtres, hors de la
  liste. Le formulaire est fermé par défaut, s'ouvre à la demande et reste
  ouvert tant qu'on enchaîne ; « Fermer » le replie.
- Ouvert, il ne ressemble plus à une liaison : fond teinté, bordure d'accent,
  en-tête propre. La liste commence après un titre **Liaisons existantes**.
- `tests/flows-browser.cjs` vérifie l'état fermé, l'ouverture, la fermeture et
  la séparation d'avec la liste.

## 2026-09-21 — Panneau d'aménagement : moins de texte, moins d'étapes

Retour d'usage : « la bande à droite, je veux moins de texte et que ça soit
bien plus intuitif ». Avant d'atteindre le premier bouton utile, le panneau
empilait quatre blocs de texte gris.

- Le titre du panneau disparaît : le nom du service **est** le titre. L'onglet
  dit déjà « Création des ateliers ».
- La pastille « Grille 50 × 50 cm » était en double avec le bas du plan :
  supprimée du panneau.
- « Cadrer », « Toute l'unité », annuler et rétablir passent sur **une seule
  barre**, en haut, au lieu de quatre boutons pleine largeur éparpillés.
- L'avertissement de placement ne s'affiche **que s'il y a de quoi avertir**,
  en une ligne, et ne récite plus les compteurs à zéro.
- Ce qui est acquis disparaît : la phrase de modèle une fois qu'un atelier
  existe, l'astuce « un tracé = un équipement » une fois un équipement posé,
  le titre d'atelier au-dessus de la liste tant qu'il n'y en a qu'un.
- Trois étapes deviennent deux (« Équipements » absorbe « et personnes », où
  les personnes se saisissaient déjà). La phrase d'état sous « Fusionner »
  disait ce que le bouton dit : supprimée. Le total des personnes tient en une
  ligne, sans détail par atelier tant qu'il n'y en a qu'un.
- **Raccourci préservé** : une première version masquait les outils tant
  qu'aucun atelier n'existait. Cela supprimait le chemin le plus court —
  dessiner directement crée le premier atelier tout seul. Annulé.

## 2026-09-21 — BUG-013 : la couleur d'un atelier tient hors édition

- `plan-editor.js` : `sync()` transmet la couleur choisie à l'interface de
  simulation. Elle était enregistrée mais jamais relue : hors édition, les
  ateliers du moteur sont rendus par `sim.js`, qui ne la connaissait pas. Seuls
  les ateliers étaient touchés ; locaux et annexes gardaient bien la leur.
- Seule une couleur **voulue** est transmise : chaque zone reçoit d'office la
  teinte de son type, la recopier sans distinction aurait peint l'unité en bleu.
- Règle : la teinte choisie tient le **fond et le contour**, pour que la zone
  ait le même aspect qu'au moment où on l'a peinte. Deux exceptions alertent et
  gardent la main : un atelier simulé **sans personne** (contour rouge) et la
  zone sélectionnée. Pendant la simulation, les couleurs de charge reprennent
  le fond ; un service hors calcul garde la sienne.
- Bouton « Couleur du type » pour revenir en arrière, affiché seulement quand
  une couleur a été choisie.
- `tests/etat-plan-browser.cjs` couvre le cycle complet, rechargement compris.

## 2026-09-21 — Une seconde salle pour un atelier : « Armement 2 »

- `plan-editor.js` : nouveau type de zone **« Zone de production (annexe) »**,
  rattachée à un atelier du moteur. Le chemin le plus court : sélectionner
  l'atelier et cliquer **Dupliquer** — on obtient « ARMEMENT 2 », déjà
  rattaché, déjà numéroté. La validation refuse une annexe sans atelier de
  rattachement, ou rattachée à un atelier qui n'existe pas.
- Une annexe est **cliquable hors édition** et figure dans la liste des
  services, rangée sous son atelier. Elle s'aménage dans « Création des
  ateliers » comme n'importe quel service.
- `sim.js` : ce qui est tracé dans une annexe — équipements et personnes —
  **compte pour l'atelier dont elle dépend**. Le panneau de suivi le dit
  explicitement au lieu d'un chiffre muet.
- **Ce que cela ne fait pas**, et c'est écrit dans l'interface : une file
  d'attente séparée. Deux équipes se partageant les ordres demanderaient une
  règle de répartition, qui n'existe pas encore.
- Vérification : 121 tests purs et douze parcours navigateur, dont
  `tests/annexe-browser.cjs`, nouveau, qui refait le geste de bout en bout.

## 2026-09-21 — Zoom déplafonné, équipements visibles, tunnels et robot reliés

- **Zoom** (`sim.js`) : le cadrage du service servait de plafond en vue Ateliers,
  on ne pouvait pas s'approcher d'un carreau de 50 cm. Même borne partout
  (0,5× → 16×). Molette proportionnelle — un pavé tactile envoie beaucoup de
  petits événements, un cran fixe sautait ; pincement reconnu. Double-clic sur
  un atelier pour le cadrer, ailleurs pour revenir à l'ensemble. Bouton
  « cadrer le service », raccourcis <kbd>+</kbd> <kbd>−</kbd> <kbd>0</kbd> et
  flèches. Le centre de l'écran reste bridé à portée du plan.
- **Couleurs partagées** : la palette des équipements devient des jetons de
  thème (`--eq-table`, `--eq-tapis`, `--eq-robot`, `--eq-tunnel`…), clairs et
  sombres. Ce qu'on trace se revoit sur la vue Simulation, dans la même
  couleur : une couche en lecture seule sous les ateliers, transparente aux
  clics. Jusqu'ici on aménageait sans jamais revoir son travail.
- **Tunnels et lignes robot** : nouveau type d'équipement « Tunnel de lavage »
  (code TU). Les tunnels tracés dans la plonge et les lignes robot tracées au
  montage pilotent désormais `CFG.tunnels` et `CFG.robotLignes`, sous la même
  règle que les personnes : la grille pilote là où elle est renseignée.
- `moteur/orly.js` : `robotLignes` (défaut 1). Une place de ressource par ligne,
  la cadence devient une cadence **par ligne**. À zéro ligne il n'y a pas de
  robot : tout le YC part au dressage manuel. Curseur « Lignes robot » dans les
  Réglages, curseur des tunnels porté à 8.
- **Textes allégés** dans le panneau d'aménagement et le suivi : le modèle tient
  en une ligne, les deux dépliants du retard n'en font qu'un, les codes et les
  limites sont réduits à l'essentiel.
- `sim.js` publie `Sim.cfg` et `Sim.etat()` pour l'inspection et les parcours.
- Vérification : 120 tests purs et onze parcours navigateur au vert, dont
  `tests/zoom-browser.cjs` et `tests/grille-moteur-browser.cjs`, nouveaux.

## 2026-09-21 — Le plan dit ce qu'il reste à renseigner

- `sim.js` : état de paramétrage par atelier tant que la simulation n'a pas
  démarré. Trois états — **Personne** (atelier simulé sans effectif),
  **Au curseur** (effectif réglé, rien de tracé), **Aménagé** (effectif et au
  moins un équipement) — plus **Hors calcul** pour les services présents sur
  le plan mais sans charge calculée (magasin, duty free, quais, tampons).
- Deux langages de couleur qui ne se croisent jamais : progression avant le
  lancement, charge mesurée pendant la simulation. La légende du plan est
  réécrite au basculement plutôt que d'en afficher deux.
- Ligne d'état sous le plan : « N atelier(s) restent à aménager », qui décroît
  à mesure du traçage.
- `usability.css`, `interface.css`, `index.html` : couleurs d'état, légende
  pilotée par le code, bande d'indicateurs masquée hors Simulation et Vols
  (elle décrit une simulation en cours, pas un réglage), grille des onglets
  corrigée sur mobile — elle datait de quatre onglets, il y en a cinq.
- **BUG-012** : la colonne de droite étant masquée dans le Centre des réglages,
  l'onglet « Données » y était inatteignable et `tests/browser-smoke.cjs`
  échouait depuis la livraison précédente, annoncée à tort comme vérifiée.
  Le panneau Données rejoint l'onglet Réglages, sous « Données, sauvegarde et
  périmètre » ; la barre d'onglets de la colonne disparaît avec ses styles morts.
- `tests/etat-plan-browser.cjs` : nouveau parcours — les trois états, le hors
  calcul, la bascule de légende au lancement et la bande d'indicateurs.
- Vérification : 118 tests purs et **neuf** parcours navigateur au vert.

## 2026-09-20 — Codes par type d’équipement

- `workshop-grid.js` : remplacement du repère global AT affiché sur le plan
  par un code pour chaque équipement : T-001 (table), R-001 (robot), C-001
  (chaîne), D-001 (desserte), TR-001 (trolley). Numérotation indépendante
  par type, unique dans l’aménagement, visible sur le plan et dans la liste.
- Codes conservés au renommage, à la validation, au rechargement et à
  l’export/import. Les anciennes sauvegardes reçoivent automatiquement des
  codes ; les anciens identifiants AT restent acceptés mais ne sont plus affichés.
- Rendu fusionné et transparent des ateliers validés conservé, avec un repère
  par équipement. Noms complets réservés au panneau d’édition.
- Vérification : 98 tests unitaires et parcours navigateur ateliers réussis ;
  migration, préfixes, doublons, stabilité, historique et export couverts.

## 2026-09-20 — Valider les ateliers et afficher leur code sur le plan

- `workshop-grid.js` : bouton « Valider l’atelier », puis « Modifier l’atelier ».
  Les cases des équipements de cet atelier deviennent une surface commune,
  avec contour extérieur sans joints internes et remplissage à 22 % d’opacité.
  La grille reste visible ; trous et espaces entre îlots sont conservés.
- Code automatique unique dans l’aménagement (`AT-001`, etc.) affiché sur
  le plan ; nom complet conservé dans le panneau d’édition. Le code reste
  stable lors d’une reprise du dessin, d’un renommage ou d’un rechargement.
- Les cellules et équipements restent éditables sans perte. Toute modification
  de géométrie remet l’atelier en dessin ; une nouvelle validation unifie le rendu.
  Validation refusée si l’atelier est vide ou ses équipements hors service.
- Codes et état conservés dans la sauvegarde locale et les exports/imports v1 ;
  anciennes sauvegardes toujours acceptées. Annuler/rétablir reste disponible.
- Tests : 97 tests unitaires réussis et parcours ateliers enrichi (validation,
  reprise, historique, suppression, rechargement et export). Inspection du rendu
  translucide sans fond privé. Aucun changement du moteur de simulation.

## 2026-09-20 — Interface : contraste et hiérarchie des actions

- Revue heuristique documentée dans `docs/AUDIT_ERGONOMIE_2026-09-20.md` :
  constats, contrastes chiffrés, décisions et limites de la vérification.
- `usability.css` : en-tête sombre, surfaces distinctes, contrôles contrastés,
  navigation active pleine, palette ateliers, styles clair/sombre et mobile.
- `index.html`, `sim.js` : navigation raccourcie, titre propre à chaque vue,
  indicateurs plus concis et explications repliables accessibles au clavier.
- `workshop-grid.js`, `flow-center.js` : commandes hiérarchisées, consignes
  regroupées dans des aides ; limites du modèle toujours visibles.
- `postes/postes.css` : cohérence des contrôles de la bibliothèque embarquée.
- Vérification : 95 tests unitaires, six parcours navigateur existants et un
  parcours ciblé contraste / clavier / responsive. Sélecteur de sauvegarde
  du test ateliers précisé pour permettre plusieurs aides repliables.
- Aucun changement du moteur, des données sauvegardées ou du fond privé.

## 2026-09-20 — Création des ateliers : construction sur grille dans les services

- Onglet **Création des ateliers** dans la simulation, conservant la carte.
  Clic service : cadrage automatique et zoom plafonné à ce cadrage. Lecture
  suspendue pendant l’aménagement, vue dégagée des jauges et grands libellés.
- Plusieurs ateliers nommés par service. Tables, chaînes et lignes robot
  construites case par case au clic-glissé ; gomme, sélection/déplacement,
  rotation, renommage et suppression. Cases occupées et hors service refusées.
- Grille de 50 × 50 cm **théoriques**, explicitement schématique : aucune cote
  réelle n’est déduite du plan. Taille visuelle commune réglable avant placement.
- Bibliothèque `postes/` accessible dans l’application : modèles et assemblages
  réutilisés par copie. Le détail source est conservé ; seule l’emprise est
  dessinée. Meubles en cm et positions d’assemblage arrondis sur la grille.
- Sauvegarde locale, export/import validé, annulation/rétablissement par geste.
  Un service absent ou modifié ne supprime pas les données : alerte de placement.
- Correction de l’échange intégré en ouverture locale : origine opaque `file:`
  prise en charge et source de la fenêtre émettrice contrôlée.
- Moteur, scénarios A/B, Centre des flux et fichiers privés conservés, sans
  liaison automatique entre dessin des équipements et capacité simulée.
- Reprise sur `726e4f8` : boucle du matériel propre plonge/dotation et nouveau
  calcul du goulot conservés. Aucun fichier du moteur remplacé.
- Vérification : 95 tests unitaires et six parcours navigateur, dont le nouveau
  parcours ateliers (zoom plafonné, tracé, gomme, rotation, bibliothèque,
  services distincts, persistance, export, import invalide et affichage mobile).
- Fichiers : `workshop-grid.js/css`, `sim.js`, `index.html`, `postes/postes.js`,
  tests, guides, README et registre des bugs.

---

## 2026-09-19 — Centre des flux, repris sur le nouveau moteur

- Reprise sur un clone neuf après la purge, depuis `90fc4e0`. Conservés : moteur
  à événements discrets branché, scénarios A/B par rejeu, règles robot / manuel,
  contenances, relève d’équipe, explications par OF et export de résultats 0.4.
  Aucun ancien commit ni fichier confidentiel réintroduit.
- Nouvel onglet **Centre des flux** : liaisons orientées par listes déroulantes
  entre services et stockages, avec plusieurs origines et destinations.
- Quatre familles : humains (personnel / runners), matériels, matières
  (premières / transformées), informations (OF / kanban uniquement).
- Circulation interne libre par défaut, réglable par service ; sorties humaines
  réservées aux liaisons Runner explicites. Les anciennes flèches restent à classer.
- Ajout, modification, activation, suppression, retour, filtres par famille et
  service, annulation/rétablissement, sauvegarde locale, export/import validé.
- Noms et stockages synchronisés avec le plan. Stockage supprimé : ses liaisons
  sont conservées et signalées à réparer. Pas de réaffectation automatique.
- Réseau affiché sur le plan sans replacer les frigos. Les échanges internes
  restent dans la liste ; les liaisons entre services sont filtrables.
- Portée explicite : le centre configure les échanges, mais ne remplace pas les
  gammes de `moteur/orly.js` et ne change pas ses résultats. Le choix du moteur
  d’autorité JavaScript / Python reste ouvert, conformément à l’étude actualisée.
- README remis en cohérence avec le branchement du moteur et le retrait d’assets.
- Fichiers : `flow-center.js`, `flow-center.css`, `index.html`, `sim.js`, README,
  guide `docs/CENTRE_DES_FLUX.md`, registre des bugs et deux nouveaux tests.
- Vérification : 86 tests unitaires et cinq parcours navigateur réussis
  (flux, import/A-B, simulateur, éditeur et stockages), sur la version intégrée.

---

## 2026-09-21 — Ateliers compréhensibles, Centre des réglages pleine largeur

Retour d'usage après une vraie séance de tracé. Les cinq constats sont traités.

### Le défaut qui faisait croire à « une table par atelier »

Il était réel. **Deux tracés séparés ne donnaient qu'un seul équipement** : le
second prolongeait le premier, parce que le dernier élément restait sélectionné.
Reproduit en une ligne, corrigé en une ligne :

> **Chaque tracé crée un équipement.** Pour agrandir un équipement existant, une
> case à cocher explicite, « Agrandir l'équipement sélectionné ».

### Rendre la structure visible

| Avant | Maintenant |
|---|---|
| Menu déroulant « Atelier dans ce service » | **Liste visible** : chaque atelier, son nombre d'équipements et de personnes |
| Liste des équipements du seul atelier courant | **Tous** les équipements du service, groupés par atelier, avec pastille de couleur |
| « Valider l'atelier », sans dire ce que ça fait | **« Fusionner en une surface »** / « Reprendre le détail » |
| Aucune explication du modèle | Une phrase en tête : un **service** contient des **ateliers**, un atelier contient des **équipements**, les **personnes** s'affectent aux équipements |
| Un long empilement | Trois étapes numérotées : ateliers, dessiner, équipements et personnes |

### Centre des réglages

Les réglages quittent le panneau étroit de droite pour un **onglet pleine
largeur**, en trois colonnes, comme le Centre des flux. Le nœud existant est
**déplacé** plutôt que recopié : toutes les liaisons se font par identifiant et
continuent de fonctionner.

**Défaut introduit puis corrigé dans la même passe** : la colonne de droite
étant masquée dans cette vue, ses panneaux Suivi et Données devenaient
inatteignables. Demander un panneau de la colonne ramène maintenant à la vue
Simulation.

| Fichier | Changement |
|---|---|
| `workshop-grid.js`, `workshop-grid.css` | panneau réécrit, un tracé = un équipement, liste d'ateliers, équipements groupés, légende |
| `sim.js`, `index.html`, `interface.css` | onglet Réglages, déplacement du panneau, retour à la vue Simulation |
| `tests/workshops-browser.cjs` | deux tracés = deux équipements, agrandissement explicite, disparition du menu déroulant |
| `tests/usability-browser.cjs` | cinq vues au lieu de quatre |
| `BUGS.md` | revue d'usage |

Le modèle de données n'a pas bougé : les huit tests de `workshops.test.cjs`
passent sans modification.

Tests : 118 unitaires et 7 parcours navigateur.

---

## 2026-09-21 — Sauvegarde complète, avant la saisie de l'unité

| Fichier | Changement |
|---|---|
| `sim.js`, `index.html` | **Données → Sauvegarde complète** : un seul fichier pour le plan, les zones, les stockages, les ateliers, les personnes, les flux et la bibliothèque. Restauration validée **avant** toute écriture, refusée en entier si une partie est abîmée |
| `.gitignore` | les sauvegardes de l'unité, y compris les exports par éditeur existants |
| `docs/TRACER_L_UNITE.md` | **nouveau** — mode d'emploi de la séance de saisie |
| `tests/sauvegarde-browser.cjs` | **nouveau** — l'aller-retour prouvé |
| `README.md` | sauvegarde, confidentialité, lien vers le mode d'emploi |

Le tracé vit dans le navigateur, réparti sur **quatre clés et quatre boutons
d'export**. Quatre fichiers à ne pas perdre, c'est trois de trop, et il suffit
de vider les données de site pour effacer des heures de travail. Un seul
fichier les réunit désormais.

**Le piège le plus sournois est nommé dans l'interface et dans le guide** : le
stockage d'un navigateur est cloisonné par adresse. Un tracé fait sur GitHub
Pages **n'apparaît pas** dans un `index.html` ouvert depuis le disque, et
inversement.

Le parcours navigateur ne se contente pas de vérifier le bouton : il trace une
zone déplacée et une table de cinq personnes, exporte, **fait refuser un
fichier dont une partie est corrompue** en vérifiant qu'aucune clé n'a bougé,
**vide entièrement le stockage**, restaure, et retrouve la table, ses cinq
personnes et la zone à sa nouvelle position. C'est cette preuve qui compte, pas
le bouton.

Tests : 118 unitaires et 7 parcours navigateur.

---

## 2026-09-21 — Curseurs et grille réconciliés ; heures demandées, faites et ETP

### La question « curseurs ou grille ? » n'a plus à être tranchée

Elle était insoluble parce qu'elle était posée en tout ou rien : si la grille
faisait foi, un service non aménagé tombait à zéro. Elle est donc posée
**service par service**.

| Fichier | Changement |
|---|---|
| `sim.js`, `index.html`, `interface.css` | effectif déduit de la grille affiché **en permanence** à côté de chaque curseur (« grille 6 ») ; case « Reprendre les effectifs de Création des ateliers » ; les curseurs des services renseignés se verrouillent, les autres restent libres |
| `tests/workshops-browser.cjs` | l'écart visible sans la case, le verrou avec, et un service non aménagé intact |

Sans la case, rien ne change et l'**écart entre les deux est visible** — c'est
déjà une information. Avec, la grille pilote **les seuls services qu'elle
renseigne**. Il n'y a plus de choix global à faire : on bascule service par
service, au fil de l'aménagement.

### Heures demandées, heures faites, présence, ETP

| Fichier | Changement |
|---|---|
| `moteur/orly.js` | `bilan.ateliers[].heuresDemandees / heuresRealisees / heuresPresence / resteAFaire / etpRealise`, et un total `bilan.charge` hors plonge |
| `sim.js` | détail d'atelier et quatre lignes A/B |
| `tests/orly.test.cjs` | 5 régressions sur les invariants |

C'est l'étape 6 de la feuille de route et son vocabulaire : « heures théoriques
demandées, heures humaines simulées » et « équivalent de charge sur 7 h ».

Sur la journée de démonstration : **82,3 h demandées, 82,3 h faites, 96,8 h de
présence, 11,76 ETP**. Cuisine réduite à une personne : 63,9 h faites, **18,4 h
restent sur le carreau**.

**Deux erreurs de ma part, révélées par les chiffres eux-mêmes :**

1. Je comptais l'intégrale d'occupation comme des heures de travail. C'est du
   **temps de présence** : une heure de travail mobilise 1 / disponibilité heure
   de quelqu'un, soit 1,18 h ici. Les deux grandeurs sont désormais séparées, et
   un test vérifie le rapport exact.
2. La plonge entrait dans le total des ETP. Ses « heures » sont des **heures de
   tunnel**, pas des homme-heures : elle est marquée `nature: 'tunnels'`, son
   ETP vaut `null`, et le total humain l'exclut.

Invariant vérifié par test : quand tout se fait, **heures faites = heures
demandées**. L'écart, c'est exactement le travail resté sur le carreau.

**Code mort retiré :** le tableau A/B interprétait encore `'h'` comme un format
d'horloge, reliquat de l'instantané qui porte désormais son propre libellé. Mes
lignes en heures s'affichaient « — ».

Tests : 118 unitaires et 6 parcours navigateur.

---

## 2026-09-21 — Personnes sur les équipements, site autonome retiré, vivier partagé

### La régression de l'absorption est réparée

Depuis que l'éditeur de postes a été absorbé dans l'onglet « Création des
ateliers », un équipement dessiné sur la grille n'avait **aucun moyen de porter
des personnes**. C'était une perte par rapport au site autonome.

| Fichier | Changement |
|---|---|
| `workshop-grid.js` | champ `postes` par équipement (entier 0–99, validé) ; champ dans la fiche, total par atelier et par service, compte repris d'un modèle posé depuis la bibliothèque, affiché sur le plan à côté du code |
| `workshop-grid.css` | mise en avant du total |
| `tests/workshops.test.cjs`, `tests/workshops-browser.cjs` | conservation, bornes, zéro qui efface le champ, saisie réelle, annuler/rétablir |

Un **compte**, pas des positions : la grille est schématique, le placement fin
reste l'affaire de la bibliothèque. Le champ est absent quand il vaut zéro — une
sauvegarde ancienne reste valide et n'est pas alourdie.

### Le site autonome disparaît

`postes/` n'est plus proposé comme application séparée : la carte de la page
d'accueil et la ligne du README sont retirées. **Les fichiers restent** : c'est
la bibliothèque de modèles et d'assemblages qu'ouvre l'onglet « Création des
ateliers ». Une seule porte d'entrée, un seul endroit où aménager.

### Vivier de personnes partagé

| Fichier | Changement |
|---|---|
| `moteur/orly.js` | `cfg.viviers` : effectif + ateliers couverts ; un lot demande une place à son atelier **et** aux viviers qui le couvrent, garde la première accordée et abandonne les autres ; heures d'ouverture communes ; minutes prêtées par atelier |
| `sim.js`, `index.html`, `interface.css` | curseur d'effectif et cases des ateliers couverts ; personnes prêtées dans le détail d'un atelier ; deux lignes A/B |
| `tests/orly.test.cjs` | 7 régressions |
| `tests/import-browser.cjs` | le levier dans l'interface |

La feuille de route demandait de représenter les compétences et les
affectations simultanées. C'est un premier pas : des personnes rattachées à
aucun atelier, qui vont là où l'on attend.

**Ce que ça donne.** Cuisine réduite à 2 personnes : 25 % de vols à l'heure,
103 minutes de retard moyen. Avec un vivier de 8 couvrant cuisine, montage et
dotation : **92 % à l'heure, aucun retard**. Le vivier a prêté 1 841
homme-minutes, dont 1 248 à la cuisine — le bilan dit à quoi il a servi.

Trois partis pris, écrits dans le code :

1. **Les gens de l'atelier passent avant un prêt.** L'atelier est en tête de la
   liste des sources ; mieux il est doté, moins il emprunte — un test le vérifie.
2. **La plonge ne peut pas être couverte.** Ses places sont des tunnels, pas des
   personnes : prêter quelqu'un n'en ajoute pas un. Un vivier réduit à la plonge
   est écarté, et la case n'existe pas dans l'interface.
3. **Un atelier sans personne à lui n'a pas de taux d'occupation.** L'indicateur
   vaut `null`, pas zéro : la question n'a pas de sens. C'est mon assertion de
   test qui avait tort, pas le moteur.

Le moteur accepte plusieurs viviers ; l'interface n'en expose qu'un, et le dit.

Tests : 113 unitaires et 6 parcours navigateur.

---

## 2026-09-21 — Calendrier multijour : cuisine J−2, prépa J−1, nuits fermées

| Fichier | Changement |
|---|---|
| `moteur/orly.js` | `cfg.calendrier` : avance par atelier, exception CRL du soir, programme répété sur N journées de départs ; **planning quotidien** de chaque atelier (ouverture, relève, fermeture) ; attente calendaire entre deux étapes séparées par une nuit ; `debut`, `horizon`, `etiquetteJour` exposés |
| `sim.js` | l'interface lit `DEBUT()` / `FIN()` sur le modèle au lieu de la fenêtre quotidienne ; horloge et tableaux étiquetés par jour ; case « Calendrier de production » et curseur de journées ; ligne A/B |
| `index.html` | panneau « Calendrier de production » |
| `tests/orly.test.cjs` | 7 régressions : arithmétique des jours, cuisine J−2 et prépa J−1, exception CRL, nuits fermées, sortie d'atelier la nuit, rétrocompatibilité |
| `tests/import-browser.cjs` | la case, l'horloge, le compteur et l'A/B dans le navigateur |
| `README.md` | réglages, lecture, limites |

C'était la **première limite métier de la feuille de route**. Elle est levée,
avec une réserve écrite partout : le seuil de 21:00 et la liste des compagnies
exceptées **ne sont pas confirmés**, et le programme de vols est répété faute de
données réelles datées.

**Inactif par défaut.** Il change tout l'axe du temps de l'interface, et Astra
y travaille en parallèle. Activé, il se voit : l'horloge passe à « J−2 05:00 »,
le programme devient 36 départs sur trois jours, les ateliers ferment la nuit.

**Ce que le calendrier révèle.** Sur la démonstration, matériel neutralisé pour
isoler l'effet :

| | départs | à l'heure | cuisine | prépa | robot |
|---|---:|---:|---:|---:|---:|
| Journée unique | 12 | 100 % | 15 % | 11 % | 20 % |
| Calendrier, 3 journées | 36 | 100 % | 9 % | 6 % | 9 % |

La pression d'échéance sur la cuisine et la prépa **était un artefact du modèle
d'une seule journée**, qui entassait deux jours de production dans celui du
départ. Un plat cuisiné l'avant-veille n'a pas d'échéance le jour du vol.

**Et un résultat que la journée unique cachait.** Calendrier actif avec le
matériel : 47 % à l'heure, 148 minutes de retard moyen. Ce n'est pas le
calendrier qui dégrade, c'est la **boucle du matériel qui ne se boucle pas** —
le jeu de démonstration compte 3 220 passagers au départ pour 1 772 au retour.
Sur une journée, le stock initial masquait l'écart ; sur trois, il se vide.
C'est la donnée de démonstration qui est déséquilibrée, pas le modèle, et
c'est dit dans l'interface.

Points de conception, écrits dans le code : un ordre qui attend l'ouverture du
lendemain **quitte son atelier** — il n'immobilise pas une place toute la nuit
et ne bloque pas l'amont ; le blocage aval ne se joue qu'entre deux étapes du
même jour. Personne n'est interrompu à la fermeture : un lot commencé à 22:58
se termine après 23:00.

**Trois défauts corrigés en cours de route.** Le tableau A/B formatait un
instantané ancien avec le calendrier courant, affichant un jour qui n'était pas
le sien — chaque instantané porte désormais son propre libellé. Le compteur de
vols ne suivait pas la reconstruction du modèle. Et l'étiquette de jour des vols
était celle du calcul (J+2) au lieu de celle du calendrier (J).

Tests : 105 unitaires et 6 parcours navigateur.

---

## 2026-09-21 — État des lieux du projet

| Fichier | Changement |
|---|---|
| `docs/ETAT_DES_LIEUX.md` | **nouveau** — où en est le projet, décisions prises, limites, points ouverts |
| `README.md` | l'état des lieux devient le point d'entrée pour reprendre le projet |

Le `CHANGELOG` dit ce qui a changé commit par commit ; il ne dit pas où on en
est. Après cinq jours, quarante commits et deux assistants en parallèle, ce
fichier manquait. Il est vérifié contre le dépôt, pas écrit de mémoire.

**Deux faits vérifiés à cette occasion, et l'un est préoccupant.**

Les références de pull request conservent toujours le plan de l'unité :
`refs/pull/1/head` en contient 18 fichiers, `refs/pull/2` et `refs/pull/3` en
contiennent 5 chacun. La purge des branches est bien effective, mais ces
références ne peuvent pas être réécrites par un `push` — seul le support GitHub
peut les supprimer. La demande a été rédigée le 18 septembre et **n'a pas été
envoyée**. Tant qu'elle ne l'est pas, le plan reste récupérable sur un dépôt
public.

Correction d'une affirmation fausse écrite dans le brouillon de ce fichier : il
n'y avait pas « 6 tests » le 17 septembre, il n'y en avait **aucun**. Les
premiers arrivent le 18 avec Astra. Vérifié par `git log --diff-filter=A`.

Comptes à la révision `0bfe587` : 98 tests unitaires (noyau 19, orly 21,
procede 14, ressources 14, ui-model 7, workshops 7, mesure 6, flows 5,
plan-editor 5) et 6 parcours navigateur, tous au vert après fusion des quatre
intégrations d'Astra du 20 septembre.

---

## 2026-09-19 — Boucle du matériel propre, et goulot recompté en ordres

| Fichier | Changement |
|---|---|
| `moteur/orly.js` | `Niveau` « matériel propre » : consommé par la dotation (unités par passager), réalimenté par les retours lavés à la plonge. Nouvel état `attente_materiel`, nouvelle cause dans l'explication, bilan `materiel`. **`goulot()` réécrit** : compté en ordres de fabrication |
| `sim.js`, `index.html` | curseur « Matériel propre à l'ouverture » dans le panneau Plonge ; niveau du stock dans le détail de la dotation ; trois lignes A/B |
| `tests/orly.test.cjs`, `tests/import-browser.cjs` | conservation du stock, seuil, état et cause, non-double-comptage, levier dans l'interface |
| `README.md` | lecture du point d'attention et du matériel |

La feuille de route relevait que « la plonge ne remet pas réellement du matériel
dans un stock utilisé par la production ». C'est fait, et la boucle se referme :
retours → plonge → stock → dotation → départs.

**Ce que le modèle sait maintenant répondre.** Le seuil mesuré sur la
démonstration : au-dessus de 2 000 unités à l'ouverture la journée passe à
100 % ; à 1 600 elle tombe à 83 % ; à 1 000, à 33 % avec 135 minutes de retard
moyen. Et l'explication le dit par vol : *CRL76, retard 548 min — OF dot (le
dernier fini) : attente de matériel propre 660 min · travail 18 min*. Le
réglage par défaut (2 600) ne contraint pas la démonstration : aucun résultat
existant n'a bougé, un test le vérifie.

Point de conception : l'OF attend le matériel **dans** l'atelier mais **sans
mobiliser d'opérateur**. On ne met pas quelqu'un devant un stock vide.
Conséquence à lire correctement : la dotation affiche une occupation basse
pendant que rien n'avance — c'est le point d'attention qui donne la cause.

**Défaut trouvé par un test et corrigé : le goulot comparait des unités
différentes.** Il mettait en concurrence un nombre de lots (atelier), un nombre
de vols (robot) et un nombre de dossiers (matériel). Un atelier avec beaucoup de
petits lots l'emportait toujours. `goulot()` compte désormais, pour chaque
poste, **combien d'ordres de fabrication sont arrêtés à cause de lui** — une
seule unité, comparable. Et un OF bloqué faute de place en aval est imputé à
l'atelier aval, celui qui est plein, pas à celui où il patiente.

Tests : 91 unitaires et 5 parcours navigateur.

---

## 2026-09-18 — Un retard s'explique : étapes par OF, état en direct, journal

| Fichier | Changement |
|---|---|
| `moteur/orly.js` | chaque OF garde ses étapes (entrée, première personne, fin, sortie, demande/début/fin robot) ; `etatOF` dérive ce qu'il attend ; `decomposer` et `expliquer(vol)` désignent l'OF qui a fixé l'heure et ses attentes ; `journal()` |
| `sim.js` | suivi des vols : état vivant par OF, explication du vol prêt ; détail d'atelier : état de chaque OF ; export `0.4` avec `explication` par vol et `journal` |
| `tests/orly.test.cjs`, `tests/import-browser.cjs` | explication d'un retard robot, bornes de la décomposition, état en direct, journal ordonné, export |
| `README.md` | lecture de la colonne « Opérations » |

C'est l'étape 6 de la feuille de route : « permettre à un responsable
d'expliquer un résultat depuis les opérations qui le produisent » et « cause du
retard : personnel, machine, matériel… ». Avec le robot à 200 pl/h, la démo dit
par exemple : *CRL76, retard 59 min — OF food (le dernier fini) : attente du
robot 42 min · attente de personnes 14 min (appros 13, cuisine 1) · travail 201
min*. Le travail inclut les 102 minutes de dressage robot de ce vol : un robot
lent, ce n'est pas seulement de l'attente.

**Précaution écrite dans le code et dans le README** : au montage, l'attente du
robot et l'attente de personnes se recouvrent. Ce sont des mesures séparées,
pas les parts d'un total ; les additionner serait faux.

Tests : 81 unitaires et 4 parcours navigateur.

---

## 2026-09-18 — Relève d'équipe : la capacité varie dans le temps

| Fichier | Changement |
|---|---|
| `moteur/ressources.js` | `Ressource.modifierCapacite(n)` ; capacité 0 permise ; **capacité effective** mesurée (places ouvertes, ou présents qui finissent après une baisse) : le taux d'occupation ne dépasse jamais 1 |
| `moteur/orly.js` | `cfg.equipes = { bascule, soir: { atelier: n } }` : à l'heure de relève, l'effectif de l'atelier change ; un atelier à 0 fait attendre au lieu d'être absent ; `personnes` du bilan = moyenne sur la journée |
| `sim.js`, `index.html` | bloc repliable « Équipe du soir » : heure de relève et un curseur par atelier, « comme le matin » tant qu'on n'y touche pas ; détail d'atelier = personnes présentes ; ligne A/B |
| `tests/ressources.test.cjs` | relève et renfort sans interruption, occupation ∫occupées / ∫capacité effective, ressource à zéro place |
| `tests/orly.test.cjs`, `tests/import-browser.cjs` | cuisine sans équipe du soir : vague du matin faite, vague du soir jamais ; renfort ; bascule avant l'ouverture |
| `README.md` | réglages, limites |

La feuille de route relevait que « les ressources humaines sont des capacités
globales constantes ; leurs horaires ne sont pas représentés ». Un effectif peut
maintenant changer à une heure donnée. Personne n'est interrompu à la relève :
les places en trop se ferment au fil des libérations, et les renforts servent
aussitôt ce qui attend.

**Point de conception trouvé par le test.** Mesurée naïvement, l'occupation
dépassait 100 % après une baisse d'effectif : deux personnes finissaient leur
lot alors qu'une seule place restait ouverte. La capacité mesurée est donc la
capacité **effective** — les présents, pas les places du planning. Quelqu'un qui
termine après la relève est encore là.

Deux équipes au plus (matin, soir) : c'est un premier pas, pas un planning.

Tests : 78 unitaires et 4 parcours navigateur, tous au vert.

---

## 2026-09-18 — Règle du robot, dressage manuel et contenance des ateliers

Trois leviers de la feuille de route entrent dans le modèle et dans les réglages.

| Fichier | Changement |
|---|---|
| `moteur/orly.js` | `robotServi(f, cfg)` : le robot ne sert que les compagnies de `cfg.robotCompagnies` (défaut FBU, TX, FWI, CRL) ; les autres YC coûtent `cfg.ycManuel` homme-minutes au montage ; bilan avec plateaux robot / manuels ; jeu de démo relabellisé (TX305, FWI40, CRL76, TX315, FBU78) pour que la règle s'y exerce |
| `sim.js`, `index.html` | champ « Compagnies servies par le robot », curseur « Dressage manuel des autres YC », panneau « Contenance des ateliers » (une case par atelier, vide = illimitée) ; verrouillés une fois la journée lancée ; repris dans les scénarios A/B ; suivi des vols marqué robot / manuel |
| `tests/orly.test.cjs`, `tests/import-browser.cjs` | règle du robot, insensibilité à la casse, liste vide, contenance dans la capture |
| `README.md` | réglages et limites |

**Ce que la règle change à la démonstration, et qu'il faut dire.** Avec tous
les YC au robot, la démo montrait un goulot robot le matin et 58 % de vols à
l'heure. **C'était un artefact** du modèle précédent. Avec la règle de la
feuille de route, seuls trois vols du matin passent au robot ; la journée de
démonstration est à l'heure par défaut (100 %), et ce sont les leviers qui
créent la tension : robot à 200 pl/h → 83 %, cuisine réduite → retards. Les
tests ont été réécrits en conséquence, sans ajuster les données pour « faire
joli ».

Le coefficient de dressage manuel (0,35 min/plateau) est inventé, affiché comme
tel et réglable : il vaut mieux un paramètre visible qu'une constante enfouie.

**Défaut de test trouvé et corrigé** : le parcours navigateur relisait un
tableau capturé avant la modification qu'il vérifiait ; il lit désormais le
tableau à chaque assertion.

Tests : 75 unitaires et 4 parcours navigateur, tous au vert.

---

## 2026-09-18 — Scénarios A/B par rejeu complet ; BUG-003 et BUG-005 corrigés

| Fichier | Changement |
|---|---|
| `sim.js` | « Capturer A/B » **rejoue la journée entière** avec les réglages du moment (`Orly.simulerJournee`) ; tableau d'indicateurs finaux, lignes différentes surlignées, note explicite ; BUG-005 corrigé |
| `ui-model.js` | BUG-003 corrigé : chaque ligne CSV garde son numéro physique |
| `index.html`, `interface.css` | panneau « Scénarios A / B », style des lignes qui diffèrent |
| `tests/import-browser.cjs` | **nouveau** — échec de lecture puis réimport, numéro de ligne physique, A/B |
| `tests/ui-model.test.cjs` | test BUG-003, **vérifié en échec sur l'ancien code** |
| `README.md`, `BUGS.md` | scénarios, bugs clos avec preuve |

**Ce que les instantanés ne pouvaient pas faire.** Ils photographiaient un
instant ; deux captures à des heures différentes n'étaient pas comparables, et
le README le disait. Le moteur est maintenant sans aléa et rejoue une journée en
quelques dizaines de millisecondes : une capture rejoue donc **toute la
journée** avec les réglages du moment. Deux captures se comparent à conditions
égales — mêmes vols, seuls les réglages diffèrent. Réglages identiques ⇒
chiffres identiques, et la note le dit. C'est le « what-if » du cahier des
charges, enfin honnête.

Le parcours navigateur le vérifie : robot à 320 puis 560 pl/h, la ponctualité
finale monte et l'occupation du robot baisse ; retour à 320, aucune ligne ne
diffère.

**BUG-003** (numéros de ligne CSV faux avec des lignes vides) : `csvRows`
attache à chaque ligne son numéro physique, compté avant tout filtrage, fins de
ligne Windows comprises. Le test ajouté **échoue sur l'ancien `ui-model.js`**
(vérifié en le rejouant contre `git show HEAD:ui-model.js`) et passe sur le
nouveau. **BUG-005** (réimport impossible après un échec de lecture) : le
gestionnaire d'erreur vide le champ. Le test navigateur force un échec de
lecture puis resélectionne le même fichier ; **il échoue avec l'ancien
gestionnaire** (vérifié en le remettant temporairement) et passe avec le nouveau.

Tests : 73 unitaires et 4 parcours navigateur, tous au vert.

---

## 2026-09-18 — L'interface tourne sur le moteur à événements discrets

`sim.js` ne calcule plus rien. Le modèle de l'unité vit dans `moteur/orly.js`,
sur le noyau, les ressources et la mesure des étapes 1 à 3. L'interface, le
plan, l'éditeur, l'import CSV et l'export sont inchangés pour l'utilisateur ;
ce qu'ils affichent, lui, a changé de nature.

| Fichier | Changement |
|---|---|
| `moteur/orly.js` | **nouveau** — ateliers = personnes occupées par lots, robot à une place, plonge = tunnels, tampon par atelier, goulot mesuré, `simulerJournee` sans interface |
| `sim.js` | moteur à débit **supprimé** (`step`, `avancer`, `finaliser`, `staffCap`, `plongeCap`, `robotCap`, barème, jeu de démo) ; `build()` construit le modèle, `step(dt)` appelle `avancerA` ; détail d'atelier et point d'attention réécrits ; export `0.3` avec `mesures` |
| `index.html` | scripts du moteur ; « pression indicative » → « occupation mesurée » |
| `tests/orly.test.cjs` | **nouveau** — 10 régressions sur la journée rejouée sans navigateur |
| `README.md` | indicateurs redéfinis, fichiers |
| `BUGS.md` | BUG-006 écarté (code supprimé), revue du branchement |

**Ce qui change pour de vrai.** Une personne est occupée par un lot de 5
homme-minutes à la fois ; le robot dresse un vol à la fois dans l'ordre des
échéances ; l'occupation affichée est la part des personnes occupées sur les 15
dernières minutes, mesurée, sans lissage ni plancher ; le point d'attention est
**le poste où l'on attend** — lots en attente d'une personne, vols en attente du
robot, tampon plein — sans aucun seuil.

**Ce que la démo révèle maintenant** et qu'elle cachait : à 07:30, les 18
personnes du montage sont à 0 % d'occupation et **le robot à 100 % avec trois
vols en file**. Le matin est en retard à cause du robot, pas des équipes. Le
levier « cadence du robot » a enfin un effet mesurable : 200 pl/h dégrade la
ponctualité, 560 l'améliore, et un test le vérifie dans les deux sens.

**Défaut trouvé et corrigé avant le commit** : la première version du goulot
mesuré ignorait le robot, qui n'est pas un atelier ; l'interface disait
« personne n'attend » pendant que trois vols attendaient. Test ajouté.

La journée complète de démonstration se rejoue en **51 ms** sous Node, sans
aléa : rejouée deux fois, elle donne le même résultat au chiffre près. C'est ce
qui rend possible une vraie comparaison A/B de scénarios.

Ce qui ne change pas : le barème d'homme-minutes n'est pas calibré, les
contenances des tampons sont illimitées tant qu'elles ne sont pas renseignées
(`CFG.tampons`), et le résultat reste une démonstration.

Tests : 72 unitaires et 3 parcours navigateur, tous au vert.

---

## 2026-09-18 — Étape 3 : le procédé décrit en données

La gamme n'est plus codée en dur : c'est un fichier JSON validé, exécutable et
reproductible. **`sim.js` est toujours inchangé** — le raccordement à
l'interface demande des informations métier qui se travaillent en privé.

| Fichier | Changement |
|---|---|
| `moteur/procede.js` | **nouveau** — `Aleas` (tirages à graine), `validerProcede`, `Procede.simuler()` |
| `moteur/procede-exemple.json` | **nouveau** — procédé **fictif** publiable, 4 postes, 3 produits |
| `docs/PROCEDE.md` | **nouveau** — guide du format |
| `tests/procede.test.cjs` | **nouveau** — 14 régressions |
| `.gitignore` | refuse tout `moteur/procede-*.json` autre que l'exemple |
| `docs/ETUDE_OPEN_SOURCE.md`, `README.md` | avancement, fichiers, guide |

Quatre listes de même longueur décrivent une gamme, une case par étape :
`poste`, `operation`, `quantite`, `composants`. L'invariant est vérifié au
chargement.

Trois écarts assumés par rapport à ProdSim : `quantite` (lot) et `composants`
(nomenclature) sont séparés au lieu d'un unique champ `demand` surchargé ; la
validation rassemble **toutes** les anomalies avant de refuser le fichier ; les
tirages passent par un générateur à graine, si bien qu'à graine égale deux
exécutions donnent exactement le même résultat — un test compare deux résultats
complets.

Un contrôle évite un blocage certain : un lot ne peut pas être plus grand que
le tampon du poste, sinon les unités s'y accumulent sans jamais atteindre le
compte.

**Deux défauts du validateur trouvés par les tests et corrigés avant le
commit** : une anomalie sur les postes court-circuitait tout le contrôle des
gammes, et un poste inconnu faisait sauter les contrôles du reste de l'étape.
Les deux contredisaient l'intention annoncée — tout signaler d'un coup.

L'exemple fictif, sur 240 minutes : `dressage` occupé à 98,2 % et bloquant son
amont 20,5 % du temps, 312 plateaux terminés, traversée moyenne 31,5 min pour
5,8 min d'opérations. Le goulot est désigné par la mesure, sans seuil choisi à
la main — à comparer avec `goulotCourant()` de `sim.js` et ses `0,55` et `4`.

Confidentialité : seul l'exemple fictif est publié ; vérifié qu'un
`moteur/procede-ory.json` est invisible pour Git et que l'exemple reste visible.

Limite connue, écrite dans le code et le guide : une place est prise avant les
unités et les composants, donc une rupture durable de composant immobilise les
places au lieu de ralentir. Comportement de ProdSim, voulu.

Tests : 62 unitaires, tous au vert. Parcours navigateur au vert.

---

## 2026-09-18 — Étape 2 : ressources, tampons, niveaux et mesure

**`sim.js` est inchangé.** Le nouveau moteur a maintenant de quoi exprimer un
poste occupé et un tampon plein, mais la gamme est encore codée en dur : le
brancher attend l'étape 3.

| Fichier | Changement |
|---|---|
| `moteur/ressources.js` | **nouveau** — `Ressource` (places entières, file par priorité), `Tampon` (contenance finie, dépôt bloquant, prise filtrée), `Niveau` (quantité continue) |
| `moteur/mesure.js` | **nouveau** — `Moniteur` de niveau (pondéré par le temps) et de comptage |
| `tests/ressources.test.cjs` | **nouveau** — 12 régressions |
| `tests/mesure.test.cjs` | **nouveau** — 6 régressions |
| `docs/ETUDE_OPEN_SOURCE.md` | section « Étape 2 » : démonstration chiffrée, écarts assumés |
| `README.md` | fichiers et statut |

**Le blocage amont existe enfin, et il est chiffré.** Un test compare deux
exécutions qui ne diffèrent que par la contenance du tampon intermédiaire. Deux
postes en série, le second cinq fois plus lent, dix articles :

| | tampon illimité | tampon d'une place |
|---|---:|---:|
| Articles produits, dernier fini | 10, à 51 min | 10, à 51 min |
| Minutes où le poste rapide tient sa place | **10** | **41** |
| Part du temps où le tampon bloque l'amont | 0 | 0,16 |

Le poste rapide ne travaille que 10 minutes dans les deux cas. Les 31 minutes
d'écart ne sortent d'aucune formule : elles sortent du modèle. C'est le
mécanisme de goulot que `sim.js` ne sait pas produire.

**La mesure remplace le lissage.** `Ressource.tauxOccupation()` est l'intégrale
des places occupées divisée par la durée et la capacité : un poste occupé 30
minutes sur 100 rend exactement 0,3, sans plancher `Math.max(u, 0.97)`. Les
moniteurs distinguent les grandeurs qui durent (pondérées par le temps) des
valeurs par objet, comme dans salabim. `Tampon.partBloquante()` et
`Niveau.partEnRupture()` donnent deux indicateurs de goulot sans heuristique.

Écarts assumés par rapport à SimPy, tous documentés dans le code : `liberer`
agit immédiatement au lieu de produire un événement, et couvre aussi l'abandon
d'une demande restée en file ; pas de préemption ; files de tampon et de niveau
dans l'ordre d'arrivée, la priorité étant portée par `Ressource`.

Chargés dans un navigateur, les trois fichiers exposent `MoteurNoyau`,
`MoteurMesure` et `MoteurRessources` ; `ressources.js` refuse de se charger
avant les deux autres avec un message explicite.

Tests : 48 unitaires (11 `ui-model` + 19 `noyau` + 6 `mesure` + 12
`ressources`), tous au vert. Parcours navigateur au vert.

---

## 2026-09-18 — Étape 1 : noyau à événements discrets

Premier code du nouveau moteur. **`sim.js` est inchangé** : rien n'est encore
branché sur l'interface, le noyau seul ne sait pas exprimer un poste occupé ni
un tampon plein.

| Fichier | Changement |
|---|---|
| `moteur/noyau.js` | **nouveau** — `Environnement`, `Evenement`, `Delai`, `Processus`, `tousDe`/`unDe`, `interrompre`, `FilePriorite` |
| `tests/noyau.test.cjs` | **nouveau** — 19 régressions |
| `docs/ETUDE_OPEN_SOURCE.md` | section « Avancement » : partis pris, défauts corrigés, limite documentée, débit mesuré |
| `README.md` | noyau et tests ajoutés au tableau des fichiers |

Quatre partis pris, tous pris contre ce que fait uia-simjs : les erreurs de
modèle **remontent** au lieu d'être rattrapées et affichées ; l'ordre des
événements simultanés est totalement déterminé par `(instant, priorité, rang de
création)`, donc reproductible ; `avancerA(t)` traite l'instant `t` inclus puis
cale l'horloge, de sorte que des appels successifs ne rejouent ni ne sautent
rien ; aucune dépendance et aucune sortie console.

**Deux défauts trouvés par les tests et corrigés avant le commit** : un
processus interrompu avant le démarrage de son générateur était tué par une
erreur non rattrapable — l'interruption est désormais refusée explicitement,
comme dans SimPy ; et un processus achevé pouvait être relancé par son amorce.

Limite assumée et documentée : l'événement attendu par un processus interrompu
reste programmé et peut tirer l'horloge jusqu'à son instant. Même comportement
que SimPy.

Débit mesuré : 120 000 événements en 268 ms sous Node, soit environ 450 000
événements par seconde.

Tests : 30 unitaires (11 `ui-model` + 19 `noyau`), tous au vert.

---

## 2026-09-18 — Étude des moteurs de simulation open source

Ajout de **`docs/ETUDE_OPEN_SOURCE.md`** : lecture et évaluation de quatre
moteurs open source, licences vérifiées dans les fichiers, et conclusion sur ce
que notre moteur doit leur emprunter.

| Fichier | Changement |
|---|---|
| `docs/ETUDE_OPEN_SOURCE.md` | **nouveau** — étude comparative et chemin proposé |
| `README.md` | lien vers l'étude |

Projets lus : **SimPy** 4.1.2 (MIT), **ProdSim** (MIT), **uia-simjs**
(Apache-2.0), **salabim** (MIT annoncé mais **aucun fichier de licence** dans
le dépôt — à ne pas recopier en l'état). Aucun projet en GPL/AGPL : tous
compatibles avec une adaptation privée.

Trois limites de `sim.js` documentées avec leur cause dans le code : travail
infiniment divisible (`capLeft` en homme-minutes), absence de tampon donc
absence de blocage amont, et taux de charge cosmétique (`st.util` lissé
0,82/0,18 avec plancher `Math.max(u, 0.97)`).

Conclusion : un moteur à événements discrets **en JavaScript, dans le
navigateur**, est réaliste — noyau inspiré d'uia-simjs, ressources transposées
de SimPy, procédé décrit en données à la ProdSim, mesure à la salabim. Aucun
code n'a encore été écrit : cette note est une étude.

---

## 2026-09-18 — Purge de l'historique (réécriture + force-push)

**Opération destructive, réalisée sur accord explicite.** L'historique des
quatre branches a été réécrit pour supprimer définitivement le plan de l'unité
et les captures qui le reproduisent.

```
git-filter-repo --invert-paths --path docs/MAP_ORY.xlsx --path assets --force
```

**Résultat vérifié sur un clone neuf du dépôt distant**, après coup et non en
essai :

| Branche | Commits | Fichiers sensibles |
|---|---:|---:|
| `claude/factory-management-system-b1e0am` | 24 | **0** |
| `codex/interface-usage-review` | 9 | **0** |
| `codex/plan-editor-v2` | 19 | **0** |
| `codex/stockages-par-service` | 21 | **0** |

Dépôt de 4,6 Mo à 400 Ko. Aucun commit perdu, tous les travaux conservés.
Après réécriture : 11 tests unitaires et les 3 parcours navigateur passent.

Une **sauvegarde locale** de l'état d'avant purge a été faite avant l'opération
(`plan-prive/sauvegarde-avant-purge.bundle`, hors Git).

### ⚠️ Ce qui n'est PAS purgé

Les références de pull requests que GitHub conserve côté serveur **ne peuvent
pas être réécrites par un force-push**. Contrôlées sur le dépôt distant après
l'opération :

| Référence | Fichiers sensibles restants |
|---|---:|
| `refs/pull/1/head` | 24 |
| `refs/pull/2/head` | 37 |
| `refs/pull/3/head` | 37 |

**Le plan reste donc accessible par ces références.** Seul le support GitHub
peut les purger : une demande doit être déposée. Tant qu'elle n'est pas
traitée, l'exposition subsiste.

### Conséquence pour les postes de travail

Tous les SHA ont changé. **Les clones existants sont incompatibles** : il faut
re-cloner, un `git pull` ne suffit pas.

| Fichier | Modification |
|---|---|
| Historique complet | Réécrit sur les 4 branches |
| `CHANGELOG.md` | Cette entrée |

---

## 2026-09-18 — Retrait des captures d'écran reproduisant le plan

Signalé par Astra : les captures `assets/apercu*.png` reproduisent le plan de
l'unité et sont donc confidentielles au même titre que le plan lui-même.
**Constat exact, et oubli de ma part** — ces captures avaient été produites
avant la décision de confidentialité.

- **Vérification faite image par image**, et non de mémoire : je pensais que
  `apercu-forme.png` montrait l'éditeur de postes sur une trame vierge. C'est
  faux : c'est le simulateur avec le plan CAD entièrement lisible. **Les cinq
  captures sont concernées**, aucune n'est sûre.
- `assets/` supprimé du suivi Git. Ce dossier n'a jamais contenu que ces cinq
  captures et les douze tuiles du plan : rien d'utile n'est perdu. Aucun
  fichier du projet ne les référençait.
- `.gitignore` bloque désormais `assets/` et `*apercu*.png`.

**Périmètre de purge élargi et revalidé en essai à blanc** sur un clone miroir,
couvrant toutes les références et non la seule branche principale :

```
git-filter-repo --invert-paths --path docs/MAP_ORY.xlsx --path assets --force
```

Résultat : 0 fichier sensible, 0 blob, dépôt de 4,8 Mo à 396 Ko, et les quatre
branches conservées avec leurs commits (22, 9, 19 et 21).

**Deux éléments que le miroir a révélés, au-delà de ce qui était annoncé :**

- une quatrième branche, `codex/stockages-par-service` ;
- les références de pull requests `refs/pull/1..3/head`, que GitHub conserve
  côté serveur et **qu'un force-push ne peut pas réécrire**. Elles pointeront
  encore sur l'ancien historique : seul le support GitHub peut les purger.

| Fichier | Modification |
|---|---|
| `assets/apercu*.png` | **Supprimés** du dépôt (5 captures) |
| `.gitignore` | Blocage de `assets/` et `*apercu*.png` |
| `CHANGELOG.md` | Cette entrée |
## 2026-09-18 — Stockages rattachés aux services

- Les stockages ne sont plus dessinés individuellement sur le plan. Les locaux
  hors stockage et les services restent éditables.
- Cliquer sur un service ouvre une liste de stockages : ajout, nom, description
  du contenu, suppression, annulation et rétablissement. Même accès dans l’éditeur.
- Aucun catalogue d’articles, quantité ou calcul d’approvisionnement : prévu pour
  une extension ultérieure ; le moteur de simulation reste inchangé.
- Format JSON v3 : sauvegarde locale, export et import des fiches. Lecture des
  anciens formats ; les stockages existants passent dans une liste à rattacher,
  sans attribution automatique. La sauvegarde v2 n’est pas écrasée.
- Correction des BUG-001, BUG-002 et BUG-004 : fermeture du détail pendant la
  simulation, clic réel sur le plan, sélection des boutons même en pause.
- Fichiers : `plan-editor.js`, `sim.js`, `index.html`, `editor.css`, guide de
  l’éditeur, registre des bugs et tests.
- Vérifications : 11 tests purs ; parcours navigateur du simulateur, de l’éditeur
  et des stockages (migration, saisie, historique, export, rechargement, mobile).
- Le fond privé et son repli en cas d’absence sont conservés. La purge de
  confidentialité reste une intervention distincte.

## 2026-09-18 — Éditeur de plan : dessin, locaux et historique

**Problème :** corriger le plan détaillé exigeait de retoucher des zones fixes,
avec de petites poignées, peu d’aide au placement et aucune annulation.

- Espace d’édition dédié : tableau de bord masqué, plan agrandi, simulation en
  pause ; outils Sélection, Rectangle, Polygone et Main.
- Création de locaux, chambres froides, équipements et circulations. Les
  stockages déjà annotés sont repris comme objets éditables. Les nouveaux objets
  restent des annotations et ne créent pas de ressources dans le moteur.
- Liste recherchable des zones, centrage de la sélection, noms, catégories et
  couleurs ; masquage et verrouillage indépendants.
- Huit poignées de rectangle, sommets et insertion de points pour les polygones.
  Les poignées gardent une taille constante à l’écran quelle que soit l’échelle.
- Redessin du contour d’un atelier, conversion rectangle/polygone, duplication
  et suppression des annotations. Un atelier du moteur ne peut pas être supprimé.
- Historique Annuler / Rétablir de 80 actions dans la session, un glisser comptant
  pour une action ; créations, propriétés, suppressions et imports inclus.
- Échap annule le geste en cours ; Entrée ou clic sur le premier sommet termine
  un contour ; Retour arrière retire le dernier sommet en cours de tracé.
- Espace + glisser, outil Main et bouton central pour déplacer la vue ; flèches
  pour ajuster la position ; raccourcis V/R/P/H, Ctrl/Cmd Z et Ctrl/Cmd D.
- Aimantation aux bords/sommets voisins avec guides, grille optionnelle de 20
  unités de dessin, Alt pour suspendre l’aimantation et Maj pour contraindre un tracé.
- Opacité du fond réglable ; libellés abrégés sur les petites zones, nom complet
  dans la liste et au survol ; interface adaptée au thème sombre et au mobile.
- Sauvegarde locale v2 avec copie précédente, export complet et import atomique.
  Les anciennes positions et exports sont repris, sans effacer l’ancienne clé.
  Une erreur d’import conserve le plan courant ; une erreur de stockage est signalée.
- Confirmation terrain explicite, distincte du déplacement d’une forme. Les
  coordonnées restent celles du dessin et ne sont pas présentées comme des mètres.
- Guide d’utilisation ajouté et tests couvrant les gestes de dessin, l’historique,
  le verrouillage, la migration, les exports et les erreurs d’import.

**Intégration avec les changements parallèles :** conservation de l’accueil,
de l’éditeur `postes/`, du registre `BUGS.md` et du retrait du fond de plan public.
Le fond reste chargé uniquement depuis `plan-prive/`, ignoré par Git.

**Fichiers :** `plan-editor.js`, `editor.css`, intégration dans `sim.js` et
`index.html`, `README.md`, `docs/EDITEUR_PLAN.md`, `tests/plan-editor.test.cjs`,
`tests/editor-browser.cjs` et adaptation de `tests/browser-smoke.cjs`.

---

## 2026-09-18 — Retrait du plan de l'unité du dépôt public

Le dépôt est public : le plan de l'unité ne doit pas y figurer. Il se
travaillera en privé, comme les exports de vols.

- **Supprimés du suivi Git** : `docs/MAP_ORY.xlsx` et les 12 tuiles
  `assets/plan/tuile*.png`.
- Le simulateur charge désormais le fond depuis **`plan-prive/`**, dossier
  local ignoré par Git. **Sans ce dossier, l'application fonctionne
  normalement** : zones, simulation et indicateurs inchangés ; la case
  *Fond de plan* est désactivée et signalée « (absent) ».
- **`.gitignore`** bloque `plan-prive/`, `prive/`, `*.xlsx`, `vols*.csv` et
  tout fichier contenant « winrest ».
- README : section *Données confidentielles*, et marche à suivre pour
  réafficher le fond en local.

**Vérifié** dans les deux cas : avec le plan en local il s'affiche ; sans lui,
les 11 zones restent dessinées, la simulation tourne et aucune erreur n'est
levée.

**Aucun export de vols réel n'était présent** dans le dépôt : les vols
embarqués sont fictifs. Les coordonnées des zones et des tuiles restent dans
le code — ce sont des nombres, pas le dessin.

> ⚠️ **Cette suppression ne purge pas l'historique Git.** Les fichiers restent
> accessibles dans les commits antérieurs d'un dépôt public. Voir la note dans
> le README pour les options (réécriture d'historique, ou dépôt privé).

| Fichier | Modification |
|---|---|
| `docs/MAP_ORY.xlsx`, `assets/plan/*` | **Supprimés** du dépôt |
| `.gitignore` | Règles pour les données confidentielles |
| `sim.js` | Fond chargé depuis `plan-prive/`, absence gérée proprement |
| `README.md` | Section *Données confidentielles* |
| `CHANGELOG.md` | Cette entrée |

---

## 2026-09-18 — Page d'accueil des applications

GitHub Pages est **activé** et le déploiement est **passé** (« pages build and
deployment », conclusion `success`, sur le commit `b8e34a4`). Vérifié via
l'historique des exécutions GitHub : le proxy de l'environnement de
développement bloque `github.io`, les adresses n'ont donc pas pu être testées
par requête directe.

Ajout de **`accueil.html`** : un point d'entrée unique listant les
applications, avec la règle pour ouvrir n'importe quel autre fichier du dépôt
et le rappel que le dépôt est public. Un seul lien à mettre en favori.

| Fichier | Modification |
|---|---|
| `accueil.html` | **Nouveau** — point d'entrée des applications |
| `README.md` | Adresse de l'accueil et règle de conversion des chemins |
| `CHANGELOG.md` | Cette entrée |

---

## 2026-09-18 — Ouverture des applications depuis GitHub

Pour éviter de télécharger et dézipper le dépôt à chaque essai : mode d'emploi
de **GitHub Pages**, qui sert le dépôt tel quel.

Vérifié avant d'écrire : le dépôt est **public** (`visibility: public`) et sa
branche par défaut est déjà la branche de travail — Pages peut donc la servir
sans rien réorganiser. L'activation elle-même se fait dans les réglages du
dépôt et ne peut pas être faite depuis le code.

- Ajout de **`.nojekyll`** : les fichiers sont servis tels quels, sans
  traitement Jekyll.
- README : marche à suivre, adresses des deux applications, et solution de
  dépannage ponctuel via `raw.githack.com`.
- **Point signalé** : le dépôt étant public, le plan d'architecte de l'unité
  (`docs/MAP_ORY.xlsx`, `assets/plan/`) est accessible à tous, et Pages le
  rendrait consultable dans un navigateur. Arbitrage à faire.

| Fichier | Modification |
|---|---|
| `.nojekyll` | **Nouveau** — désactive Jekyll sur GitHub Pages |
| `README.md` | Section d'ouverture depuis GitHub et avertissement dépôt public |
| `CHANGELOG.md` | Cette entrée |

---

## 2026-09-18 — Postes : lignes robot, stockages, assemblages

- **Mode jour/nuit retiré** de l'éditeur de postes : thème clair unique.
- **Nouvelle famille « ligne robot »** : une chaîne découpée en **modules**
  mis bout à bout, chacun avec son nom, sa longueur et son débit. Le débit de
  la ligne est le **minimum des modules** et le **module limitant** est nommé.
  La forme découle des modules, donc les outils Carreaux n'y s'appliquent pas.
- **Deux familles de stockage** : **desserte roulante** (défaut 70 × 50 cm) et
  **trolley** (défaut 80 × 45 cm), avec capacité et roulettes. Leur géométrie
  est en **centimètres**, pas en carreaux : une desserte de 70 cm ne tombe pas
  sur la trame de 50, et l'y forcer fausserait l'encombrement. Ces dimensions
  par défaut sont indicatives et à corriger.
- **Assemblages** : composer plusieurs modèles sur un même plan sous un nom
  propre. Ajout depuis une palette, déplacement au glisser (pas de 25 cm),
  **orientation 0/90/180/270** — carreaux, personnes et sens d'avancement
  pivotent ensemble —, retrait au clavier. Mesures cumulées. Un assemblage
  référence les modèles : modifier une table met à jour les assemblages.

**Bugs trouvés et corrigés pendant le développement :**

- créer ou dupliquer un modèle ou un assemblage n'enregistrait pas ; l'objet
  était perdu au rechargement s'il n'avait pas été modifié ensuite ;
- `display:flex` sur les barres d'outils annulait l'attribut `hidden` : les
  outils du mode modèle restaient visibles en mode assemblage ;
- les éléments ajoutés à un assemblage se superposaient tous au même point.

*Note de méthode : un premier test de persistance était faux — il effaçait le
stockage à chaque chargement, rechargement compris, et ne prouvait donc rien.*

| Fichier | Modification |
|---|---|
| `postes/postes.js` | Cinq familles, rotation, assemblages, corrections ci-dessus |
| `postes/index.html` | Onglets Modèles/Assemblages, palette, outils, thème retiré |
| `postes/postes.css` | Thème clair unique, familles de couleurs, `[hidden]` |
| `postes/README.md` | Familles, assemblages, format d'échange étendu |
| `CHANGELOG.md` | Cette entrée |

---

## 2026-09-18 — Éditeur de postes : thème système, export et copie

- **Thème** : sans choix explicite du visiteur, la préférence système
  s'applique (bloc `prefers-color-scheme` en plus du marquage `data-theme`).
  Le bouton reflète le thème réellement affiché au lieu d'en imposer un.
- **Hauteur** en `100%` plutôt que `100vh`, pour respecter les marges de
  sécurité sur mobile.
- **Export** : passe par la capacité `downloads` de la plateforme quand la
  page est publiée (le téléchargement direct y est inerte), et retombe sur le
  téléchargement classique en local. Un refus du visiteur n'affiche pas
  d'erreur.
- **Nouveau bouton « Copier le JSON »**, qui fonctionne partout — pratique
  pour transmettre une bibliothèque sans passer par un fichier.

| Fichier | Modification |
|---|---|
| `postes/postes.css` | Bloc sombre pour la préférence système, hauteur `100%` |
| `postes/postes.js` | `themeAffiche`/`majBoutonTheme`, export via `downloads` avec repli, copie presse-papiers |
| `postes/index.html` | Bouton « Copier le JSON » |
| `CHANGELOG.md` | Cette entrée |

---

## 2026-09-18 — Éditeur de postes de travail (trame 50 cm)

**Pourquoi :** préparer la finalité du projet — composer le plan de l'unité à
partir de carreaux de 50 × 50 cm. Premier temps : une bibliothèque de modèles,
sans toucher au simulateur.

**Nouveau dossier `postes/`**, outil autonome (aucune dépendance au reste du
dépôt, aucun fichier partagé avec le simulateur).

- **Trame de 50 cm** avec règles en mètres et trait fort tous les 2 m.
- Deux familles : **table** (établi) et **chaîne** (tapis roulant, avec sens
  d'avancement affiché par des chevrons et débit en unités/heure).
- **Formes sur mesure** : un modèle est un *ensemble de carreaux*, pas un
  rectangle. Les outils ➕/➖ Carreaux permettent les formes en L, en U et les
  îlots.
- **Personnes** posées sur les bords libres du meuble, silhouette vue de dessus
  tournée vers le plan de travail ; un clic ajoute, un second retire.
- **Mesures en direct** : encombrement, carreaux occupés, surface de travail,
  emprise au sol, personnes, surface par personne, débit par personne.
- Sauvegarde navigateur, **export / import JSON** avec refus atomique des
  fichiers invalides et alerte si le fichier utilise une autre taille de carreau.

**Bug trouvé et corrigé pendant le développement :** la silhouette d'une
personne recouvrait sa zone de clic, ce qui rendait impossible de la retirer une
fois placée (`pointer-events:none` sur le dessin).

**Portée assumée, écrite dans l'outil et son README :** les débits sont des
hypothèses saisies à la main, pas des cadences mesurées ; les modèles ne sont
pas encore implantés sur le plan de l'unité ni reliés au moteur.

| Fichier | Modification |
|---|---|
| `postes/index.html` | **Nouveau** — structure de l'éditeur |
| `postes/postes.css` | **Nouveau** — thème clair/sombre, rendu vu de dessus |
| `postes/postes.js` | **Nouveau** — modèle de données, rendu SVG, interactions, import/export |
| `postes/README.md` | **Nouveau** — usage, format d'échange et limites |
| `README.md` | Renvoi vers le nouvel outil |
| `CHANGELOG.md` | Cette entrée |

---

## 2026-09-18 — Registre des bugs

**Pourquoi :** la revue de l'interface a produit six constats. Sans endroit où
les inscrire, ils seraient perdus à la fin de la conversation et réintroduits
plus tard.

**Ajout de `BUGS.md`**, registre des défauts connus, à lire avant de coder et à
compléter après chaque revue et chaque correction. Chaque entrée porte une
gravité, un statut, le fichier concerné, la cause, la preuve et une piste de
correction. Le champ **Vérification** distingue ce qui est *confirmé*
(reproduit, preuve à l'appui) de ce qui est seulement *signalé*.

**Six entrées ouvertes**, issues de la revue du diff `88ea4a9..13d86c9` :

- `BUG-001` *(majeur, confirmé)* — la garde anti-re-rendu de `majGoulotInfo`
  compare du HTML contenant un attribut nu à sa re-sérialisation par le
  navigateur : elle ne retient jamais. Le panneau est reconstruit ~60×/s
  (90 remplacements mesurés en 1,5 s) et le bouton « Fermer » est incliquable.
- `BUG-002` *(majeur, confirmé)* — cliquer une zone du plan ne la sélectionne
  pas : `setPointerCapture` redirige le `click` vers le `<svg>`. Introduit par
  le commit `4e2bf69` (Claude), donc antérieur à la refonte ; le README décrit
  pourtant ce geste comme fonctionnel.
- `BUG-003` *(mineur, confirmé)* — une ligne vide décale les numéros de ligne
  des erreurs d'import CSV.
- `BUG-004` à `BUG-006` *(mineurs, signalés non revérifiés)* — état périmé des
  boutons d'atelier, réimport impossible après échec de lecture, recalcul
  redondant de `qlen`.

Aucun correctif dans ce commit : `sim.js`, `index.html` et `interface.css` sont
en cours de modification par ailleurs. Les tests existants ne couvrent aucun de
ces bugs ; toute correction devra venir avec un test qui échouait avant.

| Fichier | Modification |
|---|---|
| `BUGS.md` | **Nouveau** — registre des bugs et règles d'usage |
| `README.md` | Renvois vers le registre |
| `CHANGELOG.md` | Cette entrée |

---

## 2026-09-18 — Revue critique de l’interface et fiabilisation de sa lecture

**Pourquoi :** l’écran privilégiait les curseurs au détriment du plan, ne
permettait pas d’identifier les vols bloqués et présentait certains résultats
de démonstration comme des indicateurs opérationnels.

**Intégration :** cette refonte prolonge le commit `88ea4a9` de Claude. Son
marquage de démonstration, la prise en compte des inachevés, le retard courant
sur les dossiers exigibles et `docs/FEUILLE_DE_ROUTE.md` sont conservés. Le taux
est désormais strictement limité aux échéances atteintes, même si un dossier
futur est déjà terminé. Le retard des terminés est présenté séparément.

**Interface et parcours :**
- Plan agrandi avec un seul panneau contextuel : Suivi, Réglages et Données.
- Bandeau de provenance du jeu chargé, statut Prototype et accès aux limites.
- Indicateurs prioritaires en haut de page, sélection d’atelier depuis le plan,
  une liste ou les barres, détail des OF dans le panneau Suivi.
- Vue Suivi des vols : recherche, filtres, départ, échéance, statut de production
  et opérations restantes ; état explicite lorsqu’aucun résultat ne correspond.
- Mise en page adaptée aux petits écrans, focus visibles, commandes nommées,
  zones activables au clavier et animations réduites selon la préférence système.
- Édition du plan séparée de la lecture ; entrée en édition mettant en pause,
  sortie annulant les tracés en cours et ne relançant pas le calcul.

**Fiabilité des indications et interactions :**
- Pourcentage de dossiers prêts à temps calculé sur les départs à échéance
  atteinte, incluant les dossiers inachevés ; « — » sans échéance atteinte.
- Compteur distinct des échéances dépassées avec dossier non prêt ; retard
  moyen explicitement limité aux dossiers terminés.
- Retrait des activités artificielles Magasin/Duty/Handling ; services non
  calculés identifiés, curseurs sans effet désactivés.
- Indice de charge renommé Pression indicative ; ordres en attente ou traitement
  distingués d’une file d’attente pure. Échelles des deux courbes précisées.
- Réglages figés pendant un essai, y compris en pause ; recommencer les libère.
- Réinitialisation de l’accumulateur, du débit et de l’historique ; annulation
  du callback d’animation lors d’une pause pour éviter plusieurs boucles actives.
- Calcul par pas fixes de 30 secondes simulées, indépendants des images et de
  la vitesse de lecture ; fin exactement à 23 h. Jetons toujours illustratifs.
- Instantanés A/B renommés et horodatés ; entrées/configuration conservées,
  heures différentes signalées, remise à zéro lors d’un changement de jeu.

**Import, export et plan :**
- Modèle CSV téléchargeable, en-têtes explicites, gestion des séparateurs et
  guillemets, contrôles des horaires, quantités, sens et doublons.
- Refus atomique avec erreurs détaillées ; absence d’horaire jamais remplacée
  silencieusement. Taille maximale de 2 Mo et mention de l’absence d’import XLSX.
- Confirmation avant remplacement d’un essai commencé ; rechargement de la démo.
- Échappement des valeurs importées avant affichage HTML.
- Export versionné avec provenance, entrées, configuration, statut de
  démonstration, limites, instantanés et états des dossiers ; retard nul au sens
  JSON (`null`) tant que le dossier n’est pas terminé.
- Déplacement ou conversion d’une zone ne supprimant plus le statut À confirmer.
- Validation atomique des géométries JSON ; sauvegardes locales invalides
  signalées et retour aux positions par défaut.

**Documentation et contrôle :** README réécrit pour décrire le comportement
réel, audit d’usage ajouté, tests de non-régression Node et parcours Chromium.
Les standards de travail, calendriers J−1/J−2, stocks et règles robot ne sont
pas calibrés ou intégrés par ce changement ; cette limite est visible dans l’UI.

| Fichier | Modification |
|---|---|
| `index.html` | Structure, parcours, vues et libellés |
| `interface.css` | Hiérarchie visuelle, panneaux, responsive et accessibilité |
| `sim.js` | Navigation, interactions, rendu, états, export, édition et boucle |
| `ui-model.js` | Import CSV et règles de présentation testables |
| `tests/ui-model.test.cjs` | Tests purs d’import et d’indicateurs |
| `tests/browser-smoke.cjs` | Parcours navigateur et contrôles de présentation |
| `README.md` | Utilisation, formats, limites et vérification |
| `docs/AUDIT_INTERFACE.md` | Constats, corrections et limites de la revue |

---

## 2026-09-17 — Marquage « démonstration » et correction du taux de service

**Contexte :** revue technique externe (feuille de route ChatGPT/Astra,
ticket n° 2). Ses critiques ont été vérifiées dans le code : elles sont
exactes.

**Bug corrigé — l'indicateur de service était trompeur.** `kpis()` calculait
`ontime = prets.length ? … : 100` :

- il affichait **100 %** quand *aucun* vol n'était terminé ;
- les vols **non terminés dont l'échéance était dépassée** étaient exclus du
  dénominateur, donc une dégradation devenait invisible.

Désormais, un vol compte dès qu'il est **exigible** (échéance atteinte) :
terminé à temps, terminé en retard, ou **non terminé et en retard**. Sans vol
exigible, l'indicateur affiche **`n/a`** et non un succès. Le **dénominateur est
affiché** (`3 / 7 vols exigibles`), ainsi que le nombre d'inachevés.

*Démonstration :* effectifs à zéro, 12 h 20 → l'ancienne version affichait
**100 %**, la nouvelle affiche **0 % — 0/7 vols exigibles, 7 inachevés**.

**Clarification :** l'indicateur mesure la **disponibilité au frigo handling**
avant `heure_std − délai de chargement`, pas la ponctualité de départ de
l'avion. Renommé « Prêts à l'échéance ».

**Marquage du statut de démonstration :**

- Badge permanent **« ⚠️ DÉMONSTRATION — non calibré »** dans l'en-tête.
- Panneau listant les limites connues (coefficients inventés, robot appliqué à
  tous les YC, absence de J−1/J−2, effectifs sans horaires ni compétences,
  stockages non limitants, captures A/B non comparables).
- Avertissement sur les captures A/B et dans l'export JSON.
- README : encadré de statut en tête ; **suppression du tableau de résultats
  chiffrés**, qui donnait une apparence de validation métier.

**Fichiers :**

| Fichier | Modification |
|---|---|
| `sim.js` | `etatVol()`, réécriture de `kpis()` (exigibles / inachevés / `n/a`), affichage des dénominateurs, avertissement dans l'export |
| `index.html` | Badge de démonstration, panneau des limites, sous-libellés des KPI, avertissement A/B, styles associés |
| `docs/FEUILLE_DE_ROUTE.md` | **Nouveau** — revue technique et feuille de route du projet |
| `README.md` | Encadré de statut, définition précise des indicateurs, retrait du tableau de résultats |
| `CHANGELOG.md` | Cette entrée |

---

## 2026-09-17 — Formes libres pour les zones + ce journal (`0d7f7d2`)

**Ce qui change :** les zones ne sont plus limitées à des rectangles. Chaque
zone peut devenir une **forme libre** (polygone) pour épouser la géométrie
réelle des locaux.

- **Convertir** un rectangle en forme libre (et inversement) en un clic.
- **Tracer une forme** : on clique les sommets un par un, double-clic ou
  `Entrée` pour fermer, `Échap` pour annuler.
- **Déplacer un sommet** en le glissant ; bouton **`+`** au milieu de chaque
  segment pour **ajouter** un point ; **`Alt`+clic** sur un sommet pour le
  **supprimer** (minimum 3 points).
- Les libellés, jauges de charge et flèches de flux se placent d'après la
  **boîte englobante** de la forme.
- Redimensionner ou saisir largeur/hauteur **met la forme à l'échelle**.
- Les points sont **sauvegardés et exportés** avec le reste de la géométrie.
- Ajout de ce journal, tenu à jour à chaque commit.

**Fichiers :**

| Fichier | Modification |
|---|---|
| `sim.js` | Géométrie polygonale (`estPoly`, `boite`, `syncBoite`, `deplacerZone`, `appliquerBoite`, `dZone`), rendu de la zone en `<path>`, poignées de sommets et d'ajout, tracé de polygone, conversions, export/import des points |
| `index.html` | Sélecteurs CSS `.fond` (au lieu de `rect.fond`), styles des poignées de sommet / d'ajout / de tracé, boutons « Tracer une forme » et « Convertir » |
| `CHANGELOG.md` | **Nouveau** — ce journal |
| `README.md` | Documentation des formes libres |

---

## 2026-09-17 — Mode édition des zones (`d3c0c46`)

**Ce qui change :** la taille et l'emplacement des zones ne sont pas
déductibles du plan source — l'exploitant peut désormais les poser lui-même.

- Bouton **« Éditer les zones »** : sélection sur le plan ou via une liste,
  déplacement par glisser, redimensionnement par les 4 coins.
- Saisie numérique X / Y / largeur / hauteur, outil **« Redessiner »**.
- Les poignées s'adaptent au niveau de zoom.
- Une zone modifiée perd son marquage « emplacement à confirmer ».
- **Sauvegarde automatique** dans le navigateur, **export / import / copie
  JSON**, réinitialisation par zone ou globale.
- Refactorisation : la géométrie est appliquée en place (`positionnerZone`) et
  les arêtes de flux recalculées sans reconstruire le plan.

**Fichiers :** `sim.js`, `index.html`, `README.md`, `assets/apercu-edition.png`

---

## 2026-09-17 — Le vrai plan d'architecte en fond (`4e2bf69`)

**Ce qui change :** correction d'une **erreur de fond**. La version précédente
utilisait les rectangles d'**ancrage des étiquettes** du fichier Excel, et non
la géométrie des locaux : le résultat ne ressemblait pas au plan réel.

- Le fond est désormais **le plan d'architecte lui-même** : les 12 tuiles du
  fichier source sont extraites et repositionnées.
- **Calibrage** de la grille du classeur (colonne 82 px, ligne 14,4 pt) ajusté
  numériquement sur les 12 tuiles → fond et zones alignés *par construction*.
- **Zoom** (molette + boutons) et **déplacement** par glisser ; au-delà de
  ~170 %, les libellés des chambres froides apparaissent.
- Case **« Fond de plan »** pour masquer le CAD et ne garder que les flux.
- En thème sombre, le plan est **inversé** pour rester lisible.
- Les 4 zones non annotées (Quais/Réception, Réception/Appros, Cuisine,
  Plonge) sont signalées **en pointillés**.

**Fichiers :** `sim.js`, `index.html`, `README.md`, `assets/plan/tuile1-12.png`
(**nouveaux**), `assets/apercu*.png`

---

## 2026-09-17 — Thème clair à fort contraste (`b65dac2`)

**Ce qui change :** le thème sombre manquait franchement de contraste (texte
gris 8-9 px sur fond bleu nuit, libellés du plan illisibles).

- **Thème clair « plan » par défaut** : texte quasi-noir sur surfaces claires,
  bordures franches, libellés agrandis.
- Zones colorées par niveau de charge (vert / ambre / rouge) et chambres
  froides en bleu contrasté.
- Thème sombre **conservé mais corrigé**, accessible par un bouton ; le choix
  est mémorisé.
- Couleurs pilotées par **variables CSS** : plus de valeurs codées en dur dans
  le JS.

**Fichiers :** `index.html`, `sim.js`, `README.md`, `assets/apercu*.png`

---

## 2026-09-17 — Plan reconstruit depuis la carte Orly (`fd4dec1`)

**Ce qui change :** premier usage du fichier `MAP_ORY.xlsx` fourni.
⚠️ Approche ensuite corrigée (voir `4e2bf69`) : les coordonnées utilisées
étaient celles des étiquettes, pas des locaux.

- Zones placées aux coordonnées extraites du fichier.
- Ateliers renommés d'après les libellés réels (Montage, Légumerie, Duty free…).
- Chambres froides, congélateurs et aires de stockage dessinés.
- Carte source versionnée en référence.

**Fichiers :** `sim.js`, `index.html`, `README.md`, `docs/MAP_ORY.xlsx`
(**nouveau**)

---

## 2026-09-17 — Simulation des flux Newrest Orly (`ef48d94`)

**Ce qui change :** pivot depuis la maquette générique vers le vrai sujet —
la simulation des flux d'une unité de catering aérien.

- Plan 2D animé, graphe de flux et **tokens** circulants.
- **Moteur** de flux à stations alimenté par man-minutes + données de vols,
  avec précédences, robot de dressage YC et plonge à tunnels.
- Dashboard temps réel : vols à l'heure, retard moyen, débit, WIP, charge par
  atelier, courbe de la journée.
- Leviers **what-if** (effectifs, cadence robot, tunnels, horaires), scénarios
  A/B, import `vols.csv`, export JSON.
- Jeu de données d'exemple embarqué (vague matin + vague soir).

**Fichiers :** `sim.js` (**nouveau**), `index.html`, `README.md` ;
**supprimés** : `css/styles.css`, `js/data.js`, `js/main.js`, `js/sim.js`,
`js/state.js`, `js/ui.js`

---

## 2026-09-17 — UsineSim, maquette initiale (`ba6a1a6`)

**Ce qui change :** premier jet — un simulateur de gestion d'usine générique
(ateliers, machines, personnel, cadences, stockage), avant que le sujet réel
ne soit précisé.

**Fichiers :** `index.html`, `css/styles.css`, `js/data.js`, `js/state.js`,
`js/sim.js`, `js/ui.js`, `js/main.js`, `README.md`, `.gitignore`
