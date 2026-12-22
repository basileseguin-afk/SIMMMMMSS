# Le banc d'essai — rejouer des journées réelles avec la version 1

Un banc d'essai, tenu **hors du dépôt**, rejoue des journées réelles de
l'unité avec le moteur de la version 1 : les vols du jour et le fichier
« Sauvegarde › Tout sauvegarder ». Il compare, service par service et jour
par jour, les heures supplémentaires et les effectifs simulés aux heures
pointées. Il sert à caler le modèle et à repérer les services
sous-dimensionnés (beaucoup d'heures sup) ou sur-dimensionnés (jamais
d'heures sup, effectif réel au-dessus du besoin).

Ce document décrit ce que la version 1 offre au banc. La version 2 (`v2/`)
n'en est pas touchée.

> ⚠ Les données réelles (sauvegarde, vols, pointages) ne vont **jamais** dans
> le dépôt public : une sauvegarde contient le plan réel de l'unité
> (`.gitignore` refuse `ory-sauvegarde*.json`). Les tests et les exemples
> d'ici n'emploient que des vols, des compagnies et des équipes fictifs.

## Les règles communes

- **Chaque évolution est une option, désactivée par défaut.** Désactivée, la
  journée calculée est exactement celle d'avant, champ par champ :
  `tests/non-regression.test.cjs` le vérifie sur la démo et sur deux unités
  fictives relevées avant les évolutions (`tests/non-regression.attendu.json`),
  hors les champs nouveaux qu'il déclare.
- **Les réglages se rangent dans l'état existant** : `ory-modele-v1` pour les
  règles de calcul, `ory-ateliers-v1` pour ce qui touche une équipe ou un
  service. Ils passent par les validateurs, partent dans « Tout sauvegarder »
  et reviennent par « Restaurer ». Une sauvegarde d'avant se relit sans
  erreur, options désactivées.
- **Le moteur reste déterministe** : mêmes entrées, même sortie.
- **Les valeurs provisoires se règlent** : elles seront calées plus tard, rien
  n'est écrit en dur.

## 1. Jouer une journée hors du navigateur

### L'outil

```
node outils/simuler-journee.cjs sauvegarde.json vols.csv [options.json] > resultat.json
node outils/simuler-journee.cjs --arguments sauvegarde.json vols.xlsx    # ce que reçoit le moteur
node outils/simuler-journee.cjs sauvegarde.json [options.json] > resultat.json    # les vols de la sauvegarde
```

**Sans fichier de vols** (évolution 30 c) : l'outil prend les vols que la
sauvegarde porte, ceux de « Tout sauvegarder » depuis que les vols restent.
Ils sont relus comme la page les relit : aux règles d'import de la
sauvegarde, à sa liste des compagnies. Un programme de plusieurs jours se
joue au jour affiché que la sauvegarde garde ; sans jour gardé, l'outil
renvoie à `outils/simuler-periode.cjs`. Avec un fichier de vols, c'est lui
qui compte, comme avant : les vols de la sauvegarde ne jouent pas. Sans l'un
ni l'autre, l'outil le dit et s'arrête (code 1) : « Journée non jouée :
vols : la sauvegarde ne porte pas de vols, et aucun fichier de vols n'est
donné. » Une entrée des vols fausse refuse la sauvegarde, en disant quoi
corriger. `outils/simuler-periode.cjs` (§ 9) et `--travail` de
`outils/caler-periode.cjs` (§ 10) font de même.

- `sauvegarde.json` : le fichier « Tout sauvegarder » de la page
  (`{ schema: 'ory-sauvegarde', version: 1, contenu }`, 20 Mo au plus). Il
  est relu et validé comme « Restaurer » le relit : une partie invalide est
  refusée, en la nommant. Une partie absente vaut ce que la page a sans elle :
  le plan de base, les liens d'origine, le barème de démonstration.
- `vols.csv` ou `vols.xlsx` : les vols du jour, au format de l'import
  (`docs/FORMATS_EXCEL.md`, « Programme de vols »), lus **par le code de la
  page** : un CSV comme « Importer vos vols », un classeur par ses feuilles
  « Départs » et « Retours » (ou une seule feuille avec la colonne `sens`).
- `options.json` (facultatif) : les options ci-dessous.

En cas d'erreur, l'outil l'écrit et sort avec le code 1 (2 pour un appel mal
formé). Il rend, sur la sortie standard, un objet JSON :

```
{ "journee":  { "schema": "ory-journee", "version": 1, "sauvegarde", "vols", "departs", "retours", "options" },
  "resultat": { … tout ce que rend MoteurProduction.simuler … } }
```

`resultat` est **la journée que la page aurait calculée**, au champ près
(les nombres non finis s'écrivent `null`, comme dans tout JSON).

Avec `--reponses` (évolution 15), la sortie gagne `reponses` : les cinq
réponses de la journée (`moteur/reponses.js` — combien de personnes il faut,
où ça coince, à quelle heure chaque service finit, ce qui part en retard), aux
seuils d'alerte de la sauvegarde (`ory-seuils-v1` ; sans eux, les défauts),
celles que la page calcule. Sans l'option, la sortie est celle d'avant. Le
contrat : `docs/CAHIER_DES_CHARGES.md`, § « Contrat des résultats ».

```
node outils/simuler-journee.cjs --reponses sauvegarde.json vols.csv > resultat.json
```

Avec `--sans-enchainer` (évolution 31), la règle d'enchaînement est coupée :
chaque équipe suit l'ordre de sa liste, et l'outil rend la journée d'avant la
règle, octet pour octet. La sortie ne change pas de forme et ne note pas
l'option ; l'outil la dit sur la sortie d'erreur. Sans l'option, la règle
joue, comme dans la page (`docs/CAHIER_DES_CHARGES.md`, « Une équipe enchaîne
les commandes d'une même compagnie »).

```
node outils/simuler-journee.cjs --sans-enchainer sauvegarde.json vols.csv > resultat.json
```

### Les options

| Option | Effet | Par défaut |
| --- | --- | --- |
| `delaiChargement` | Le délai de chargement (minutes entre l'échéance des commandes et le départ), celui de « Horaires de vols » : un entier de 10 à 720 (120 au plus avant l'évolution 52). Une compagnie qui a son propre délai (évolution 52 b, `delaisCompagnies` de `ory-ateliers-v1`, réglé dans « Commandes ») garde le sien : il ne se force pas par les options, il vient de la sauvegarde | celui de la sauvegarde, sinon 45 |
| `decalage` | Le décalage de tous les vols, celui de « Horaires de vols » : un entier de −60 à 60 minutes | celui de la sauvegarde, sinon 0 |
| `modele` | Des règles de calcul forcées, fondues dans `ory-modele-v1` **avant** validation (par exemple `{ "rendement": 0.9 }`) | — |
| `ateliers` | Des réglages forcés de l'état des équipes (`ory-ateliers-v1`), hors de la liste des équipes (par exemple `{ "materiel": { "delaiRetour": 45 } }`) | — |
| `equipes` | Des réglages forcés d'une équipe, désignée par son identifiant ou par son nom (`{ "Plonge soir": { "debut": "14:00" } }`) | — |
| `heuresSup` | Les heures supplémentaires (§ 2), fondues dans `ory-modele-v1` comme `modele` : `{ "actif": true, "plafond": 720 }` | celles de la sauvegarde |
| `renforts` | Les renforts (§ 5), fondus dans `ory-modele-v1` comme `modele` : `{ "actif": true, "efficacite": 0.8 }`. La matrice de polyvalence se force par `ateliers` (`{ "polyvalence": { … } }`), les postes de travail d'une équipe par `equipes` (`{ "Montage B": { "personnesMax": 6 } }`) | ceux de la sauvegarde |
| `ordreSouple` | L'ordre souple (§ 8), fondu dans `ory-modele-v1` comme `modele` : `{ "actif": true }`. Celui d'une équipe se force par `equipes` (`{ "Contrôle": { "ordreSouple": true } }`) | celui de la sauvegarde |
| `saleInitial` | Le sale de la veille (§ 6), fondu dans `ory-ateliers-v1` (`materiel.saleInitial`) : la liste `saleFinal` que la journée d'avant a rendue, ou un nombre d'unités | celui de la sauvegarde |

Un réglage forcé passe par le validateur, comme une saisie : un objet se
fond dans celui de la sauvegarde (le reste est gardé), une valeur le
remplace. Un réglage que le validateur ne garde pas (une faute de frappe, un
champ inconnu) est refusé, en le nommant ; une option inconnue aussi. Les
options des évolutions suivantes s'ajoutent à ce tableau ; celles d'une
équipe (le handling 24 h/24, § 3) se forcent par `equipes`.

Les horaires des vols se gardent aussi dans la sauvegarde, depuis
l'évolution 38 (l'entrée `ory-horaires-vols-v1`, quand ils ne sont pas à
leurs défauts : `docs/CAHIER_DES_CHARGES.md`, « Les horaires des vols se
gardent »). Depuis l'évolution 41, les outils la lisent, valeur par valeur
(`horairesDeLaSauvegarde`, `moteur/journee.js`) : le décalage et le délai de
chargement d'`options.json` s'il les donne (une valeur `null` ne compte pas) ;
sinon ceux de la sauvegarde ; sinon les défauts. Une sauvegarde qui la porte
rejoue donc la journée de la page sans rien recopier. Une entrée invalide
refuse la sauvegarde, avec le message de la page (« horaires des vols : … »),
même quand `options.json` donne les deux valeurs. `journee.options` (et, pour
une période, `periode.options` et les `options` de chaque journée) portent
les valeurs prises dans la sauvegarde : une journée se rejoue seule avec les
mêmes. L'outil dit sur la sortie d'erreur les deux valeurs jouées et d'où
vient chacune ; le JSON garde sa forme :

```
Horaires des vols joués : décalage +10 min (sauvegarde), repas prêts 50 min avant le départ (options.json).
```

Sans l'entrée, la sortie standard est celle d'avant, au caractère près. Les
quatre outils suivent la même règle : `simuler-journee`, `simuler-periode`,
`caler-periode` (avec `--travail` : les options de la période lue, sinon la
sauvegarde, sinon les défauts ; sans `--travail`, il ne joue rien) et
`apprendre-calage` (la sauvegarde, sinon les défauts : un calage appris sur
une sauvegarde aux horaires réglés a la signature de celui de la page).

### Ce que rend chaque équipe

`resultat.ateliers` porte une ligne par équipe. En plus de ce qu'elle rendait
(`id`, `nom`, `type`, `debut`, `fin`, `finPoste`, `lots`…) :

| Champ | Sens |
| --- | --- |
| `service` | Le service de l'équipe (son identifiant ; son nom est dans `noms` des arguments, `--arguments`) |
| `jour` | Son jour : 0 le jour J, −1 la veille… (+1 : une plonge le lendemain de l'arrivée des retours) |
| `debutPoste` | Le début de son poste, en minutes depuis 00:00 du jour J (la veille est négative). Une mise à disposition permanente n'a pas d'heure : c'est le début de la journée simulée |
| `presence` | La durée de sa présence, en minutes (480 par défaut, pauses comprises) ; `null` pour une équipe sans règle de poste |
| `personnes` | Ses personnes : saisies, ou calculées (effectif calculé) |
| `travail`, `attente`, `arret` | Ses minutes de travail, d'attente (un amont, du matériel, une ligne) et d'arrêt (pauses) |
| `heuresSup` | Ses heures supplémentaires, en minutes **par personne** (§ 2) : l'heure où l'équipe part, moins la fin de sa présence ; 0 sans l'option |
| `heuresSupPersonnes` | Ses heures supplémentaires en minutes × personnes (§ 2) : le seul champ à additionner pour un service : `heuresSup` × `personnes` ; 0 sans l'option, et toujours 0 pour une plonge par vol (elle passe le relais, § 2) |
| `tournees`, `conducteurs`, `heuresSupChauffeurs`, `vehiculesMax` | Un handling 24 h/24 : ses tournées, ses chauffeurs et leurs heures sup, ses véhicules (§ 3) |
| `planChauffeurs` | Un handling 24 h/24 aux chauffeurs calculés : son plan de vacations, sa borne basse (§ 4) |
| `renfortsPretes`, `renfortsRecus` | Avec les renforts (§ 5) : les minutes-personne que l'équipe a prêtées à d'autres, et reçues d'autres |
| `renfortsHeuresSup` | Avec les renforts : les minutes-personne que ses personnes ont passées en renfort après la fin de leur présence |
| `renforts` | Avec les renforts : `vers` (à qui elle a prêté) et `de` (qui l'a aidée), chacun `{ id, nom, minutes }` |
| `conditionSale` | Une plonge qui ne vient que s'il reste du sale (§ 6) : s'est-elle ouverte, le sale mesuré, ce qu'elle a lavé, ce qui reste à sa fin |
| `pausesPrises` | Les pauses qu'elle a vraiment prises, `[{ de, a }]` en minutes du jour J, dans l'ordre (§ 13) : celles que le moteur place en exécutant ses lots (pauses de régime, pauses fixes, arrêts de la ligne d'un robot). Une pause du poste qui tombe quand l'équipe n'a rien à faire n'y est pas |

Et pour la journée, quand l'unité a une plonge : `saleFinal`, le sale non lavé
à la fin de la journée, vol par vol (§ 6) ; un vol dont le lavage s'est arrêté
à une fin de présence y porte `reste`, sa durée restante (§ 2, le relais). Un
lot de plonge par vol passé en relais, ou arrêté, porte ses `parts` (§ 2).

Chaque lot à la main ou au robot porte aussi `pret` (§ 13) : l'instant où il
est prêt, c'est-à-dire la dernière livraison de ses fournisseurs ou l'ouverture
de la mise à disposition qu'il attend ; `null` sans l'un ni l'autre. Le lot
d'un handling avait déjà le sien, l'heure où son vol est prêt.

Les noms `debutPoste` et `presence` sont ceux de la version 2, dans le même
sens, pour une fusion future.

Les vols lus par l'outil (et par la page) portent aussi `eta`, l'arrivée
estimée de l'avion d'un départ, quand le programme a une colonne `heure_eta`
(§ 3), et `spmlParCabine`, les repas spéciaux de chaque cabine, quand il a les
colonnes `nb_SPML_BC`, `nb_SPML_PC`, `nb_SPML_YC` (§ 7).

### Un seul chemin de calcul

Les arguments du moteur s'assemblent dans **`moteur/journee.js`**, sans
navigateur : les commandes du programme (moins celles qu'on retire, plus
celles qu'on déclare), les équipes resynchronisées (l'armement jamais
constant, l'atelier unique avec les commandes de ses compagnies), les
catégories (l'armement), les liens tirés du Centre des flux (une annexe hérite
de ceux de son atelier, un service retiré ne compte plus), le barème complété
des annexes, la règle de poste et le rendement, les services dont l'effectif
se calcule ou s'impose, les noms — ceux des services supprimés encore cités
compris.

- `argumentsDeLaJournee(sauvegarde, vols, options)` : depuis une sauvegarde —
  c'est l'outil ;
- `argumentsDeLUnite(unite, vols, options)` : depuis l'état déjà relu — c'est
  la page (`ateliers.js`, `calculer()`), qui y passe ses cases, son plan, ses
  liens et son barème ;
- `jouer(args)` : les catégories déclarées (elles nomment les commandes), puis
  `simuler`.

La page lit aussi ses services, ses liens et les services supprimés par ce
module : ce qu'elle montre est ce que le moteur reçoit. Les services du plan
de base, leurs stockages et les liens d'origine sont dans `plan-base.js`, que
la page et l'outil lisent tous deux.

Ce qui se range à l'ouverture de la page (la prépa insérée dans les chemins,
l'armement par compagnie, les cases d'avant fondues…) est déjà fait dans une
sauvegarde prise depuis la page : l'outil ne le refait pas. Une sauvegarde
d'une version plus ancienne se rouvre donc d'abord dans la page, puis se
sauvegarde à nouveau.

### Une commande qui ne vole pas ce jour-là

Une équipe a dans ses lots les commandes de toutes les compagnies qu'elle
sert ; un jour où l'une d'elles ne vole pas, sa commande n'existe pas ce
jour-là. La journée ne se refuse plus pour autant (correction du banc d'essai,
trouvée en rejouant des journées réelles), dans la page comme dans l'outil :

- **Bien écrite** — `compagnie/cabine` (BC, PC, YC, CREW, SPML), ou
  `compagnie/@catégorie` d'une catégorie déclarée, avec le nom de la compagnie
  tel que la liste l'accepte : des espaces au milieu (« EST JET/YC »), aucun
  autour (évolution 55 e : avant, un espace faisait refuser toute la journée) —,
  sans vol ce jour-là : elle est **absente de la journée**. Elle est écartée des lots avant de jouer :
  l'équipe passe ce lot et fait les autres (un lot qui la mêle à d'autres
  commandes les fait sans elle). Une **information** le dit, équipe par équipe
  (`commande-absente`, non bloquante) ; une équipe dont aucune commande ne vole
  ce jour-là n'est pas « une équipe qui ne fabrique rien », et son effectif
  calculé est nul. Une commande ajoutée à la main reste une commande de la
  journée (sans vol, sans travail), comme l'armement d'une compagnie cochée.
- **Une compagnie qu'on ne voit nulle part ailleurs** — ni dans les vols du
  jour (départs et retours), ni dans le barème (ni dans les minutes par
  compagnie de l'armement), ni dans les commandes ajoutées, ni dans une autre
  commande des lots — ajoute un **avertissement**, non bloquant lui aussi :
  « compagnie jamais vue : XXX — faute de frappe ? » (`compagnie-inconnue`). La
  journée se calcule quand même : une journée refusée est perdue en entier pour
  le banc.
- **Mal écrite** — une cabine qui n'existe pas (`NORD/CRWE`), une forme fausse
  (`NORDCREW`, `nord/YC`, `NORD/YC/BC`, ` NORD/YC` avec un espace autour du nom),
  une catégorie non déclarée — : la
  journée reste **refusée**, comme avant (`lot` : « compagnie × classe
  inconnue »).

**Une équipe sans aucun vol ce jour-là n'a personne** (correction 10). Dans un
service à effectif calculé, la personne « en temps nul » d'un barème à
renseigner ne vient que si une commande de l'équipe **vole ce jour-là** sans
minutes au barème. Une équipe dont aucune commande ne vole ce jour-là — une
commande ajoutée à la main, l'armement d'une compagnie qui ne vole pas — a un
effectif calculé de **0**, même si ses commandes ont des minutes au barème.
Ses commandes sans vol se font en temps nul, comme avant : rien n'est
« impossible », et l'équipe en aval est servie. Une équipe à effectif fixe
garde son effectif saisi.

### Vérifications

- `tests/commandes-sans-vol.test.cjs` : une journée sans aucun vol d'une
  compagnie dont une équipe prépare `XX/CREW` se joue, et les autres commandes
  de l'équipe sont faites ; une commande mal écrite est toujours refusée ; une
  compagnie jamais vue est signalée sans bloquer ; une commande ajoutée,
  l'armement, l'outil ;
- `tests/compagnie-espace.test.cjs` (évolution 55 e) : « EST JET » sans vol,
  un jour seul et dans une période, donne le même résultat qu'« EST », au nom
  près ; une commande mal écrite (minuscules, espace autour) reste refusée ;
- `tests/equipe-sans-vol.test.cjs` (correction 10) : 315 min par vol au
  barème et aucun vol ce jour-là, 0 personne, sa commande faite en temps nul et
  l'équipe en aval servie ; l'armement d'une compagnie qui ne vole pas ; sans
  minutes au barème avec deux vols, une personne en temps nul ; avec ses
  minutes, la formule habituelle ; l'effectif fixe inchangé ; les journées
  enregistrées inchangées ;
- `tests/journee.test.cjs` : la sauvegarde relue et refusée comme par
  « Restaurer », les options et leurs bornes, les réglages forcés, les vols
  lus comme dans la page (CSV, classeur), les mêmes entrées donnant la même
  journée, l'outil en ligne de commande ;
- `tests/non-regression.test.cjs` : la page d'avant, ses arguments et sa
  journée, champ par champ ;
- `tests/journee-browser.cjs` : pour la démo et pour une unité fictive, les
  fichiers que donne la page (« Tout sauvegarder », le programme exporté ou
  importé), rejoués par l'outil, rendent la journée de la page ; restaurée
  dans un navigateur vide, la sauvegarde redonne la même journée.

## 2. Les heures supplémentaires

La règle est celle de la version 2, avec ses noms : une équipe dont le
travail n'est pas fini à la fin de sa présence (début de poste + présence)
**reste**, jusqu'à `plafond` minutes de plus par personne, au lieu de partir
en laissant ses lots « hors poste ».

- **Le réglage** : `heuresSup: { actif, plafond }`, une règle de calcul rangée
  avec le barème (`ory-modele-v1`). Il se règle dans **Simulation › Réglages de
  la simulation › Heures supplémentaires** : une case, et le plafond en heures
  par personne et par jour (0 à 12 h). Plafond par défaut : **180 min** — avec
  la présence par défaut (480 min, dont 60 de pause), 7 h + 3 h = 10 h de
  travail, la durée maximale quotidienne. Le banc le porte à 720 min pour voir
  tout le débordement (`"heuresSup": { "actif": true, "plafond": 720 }` dans
  `options.json`). Il n'est enregistré qu'une fois réglé : un état d'avant se
  relit tel quel, sans heures sup.
- **Ce qui est compté**, par équipe : `heuresSup` = les minutes travaillées
  après la fin de la présence, plafonnées (la fin de l'équipe moins la fin de
  sa présence). Une tâche coupée par le plafond compte jusqu'à lui ; ce qui le
  dépasse reste hors poste, comme sans l'option. La fin de poste rendue
  (`finPoste`) est alors la fin de la présence plus le plafond : l'heure où
  l'équipe part au plus tard, comme en version 2.
- **En minutes × personnes** (correction du banc d'essai) :
  `heuresSupPersonnes`, le champ qu'un banc additionne :
  `heuresSup` × `personnes`. La Synthèse et le récap des cases (Excel, colonne
  « Heures sup (h × pers.) ») comptent avec lui. Une **plonge par vol** n'en
  fait plus (évolution 18, plus bas) : 0 et 0. Avant elle, d'une plonge à
  tunnels, seules les personnes des tunnels qui finissaient un vol après la
  fin de sa présence restaient, chacun jusqu'à la fin de son vol.
- **Qui en fait** :
  - une équipe à la main et un **robot** : on ne paie personne à attendre
    (correction du banc d'essai). Passé la fin de sa présence, elle finit le
    lot commencé, puis n'enchaîne que les lots **déjà prêts** à cet instant
    (amont livré, mise à disposition ouverte, matériel propre là, ligne du
    robot libre, assez de monde) ; **dès qu'elle devrait attendre, elle part** :
    le lot et les suivants sont hors poste, comme sans heures sup. Pendant la
    présence, l'attente reste normale, mais pas au-delà de sa fin : une équipe
    qui attend encore à la fin de sa présence part. `heuresSup` ne compte donc
    que du travail. Le robot garde sa ligne pendant un lot ; l'équipe suivante
    attend qu'il la libère. Elle restait avant à attendre son amont ou une
    mise à disposition, et cette attente comptait en heures sup : rejouées sur
    61 journées réelles, 89 % des heures sup simulées étaient de l'attente ;
  - la **plonge** n'en fait pas. Passé la fin de sa présence, elle ne commence
    **aucun vol** (correction du banc d'essai) : ce qui attend va à la plonge
    suivante présente (la nuit, si elle est ouverte ; le matin du lendemain,
    si une plonge est réglée sur J+1) ; sinon au sale de fin de journée
    (`saleFinal`), donc au retard que mesure une plonge de nuit sur le retard
    (§ 6). Par vol, le vol **déjà dans un tunnel** à la fin de sa présence
    passe en **relais** à l'équipe présente sur la même machine, sinon son
    lavage s'arrête, et l'équipe qui arrive ensuite sur cette machine le
    reprend (évolution 18 et correction 19, plus bas) ; elle le finissait
    avant en heures sup, jusqu'au plafond. Au débit : elle s'arrête à la fin de sa
    présence, heures sup permises ou non (sa `finPoste` est la fin de sa
    présence) ; le sale qui reste suit le même chemin. Elle lavait d'abord
    tout ce qui l'attendait à la fin de sa présence : rejouée avec une nuit et
    90 min par vol, l'équipe de l'après-midi commençait encore un vol à 03:00,
    et ses heures sup avalaient le travail de la nuit ;
  - le **handling** d'une équipe (sans créneaux de chauffeurs) charge ses vols
    jusqu'au plafond. Un handling **à créneaux** n'en fait pas : ses chauffeurs
    viennent à leurs créneaux. Un handling **24 h/24** non plus : ce sont ses
    chauffeurs qui en font, quand l'un d'eux finit sa tournée après son
    créneau (§ 3) ;
  - **jamais** une mise à disposition (`dispo`) ni une équipe d'appui
    (`appui`).
- **L'effectif calculé ne change pas** : il se calcule toujours sur la
  présence normale, jamais sur présence + plafond.
- **Dans la page** : la **Synthèse** montre, quand l'option est cochée, les
  heures sup de la journée par service (personnes × heures sup de chaque
  équipe) et par équipe. Désactivée, rien ne se montre et rien ne change.

Vérifications : `tests/heures-sup.test.cjs` (une équipe qui finit dans son
poste a 0, une équipe qui déborde de 40 min a 40 min, le plafond coupe, une
mise à disposition et un appui ont 0, l'option désactivée rend la journée
d'avant, robot, plonge par vol et au débit, handling avec et sans créneaux,
effectif calculé inchangé, validation, options du banc) ;
`tests/heures-sup-personnes.test.cjs` (une équipe à la main : heures sup ×
personnes ; une plonge par vol, un ou deux tunnels en cours à la fin de sa
présence, un tunnel à vitesse 2, sans liste de tunnels : 0, le vol s'arrête
avec sa durée restante ; sans l'option, 0 ; le récap des cases) ;
`tests/heures-sup-personnes-browser.cjs` (la Synthèse) ;
`tests/heures-sup-sans-attente.test.cjs` (une équipe dont le dernier lot n'est
prêt que 2 h après sa présence part à sa fin, sans heure sup, le lot hors
poste ; un lot commencé fini 40 min après : 40 min ; un lot prêt à la fin de
la présence est fait en heures sup, puis elle part au premier lot pas prêt ;
le robot ; le renfort en heures sup ; sans l'option, comme avant) ;
`tests/plonge-heures-sup.test.cjs` (sans équipe pour le reprendre, la plonge
arrête le vol dans son tunnel et ne commence pas celui qui attend : il va à
la nuit, ou au sale de fin de journée ; une nuit ne commence aucun vol après
la fin de sa présence ; le retard d'une plonge sur le retard compte le vol
arrêté et ce que l'après-midi n'a pas commencé ; l'option des heures sup n'y
change rien) ;
`tests/heures-sup-browser.cjs` (le réglage, son enregistrement, la Synthèse) ;
`tests/non-regression.test.cjs` (réglées mais désactivées : la même journée).

### Le relais à la plonge par vol (évolution 18 a)

Sur le terrain, deux équipes de plonge qui se suivent se passent le relais :
celle qui part laisse à celle qui est là le vol en cours dans son tunnel ;
elle ne reste pas pour le finir. Le moteur faisait finir ce vol en heures
sup par l'équipe qui partait, alors que la suivante était là, sur le même
tunnel. La règle est automatique : aucun réglage. Elle ne change qu'un
calcul, la plonge **par vol** (`parVol`) ; la plonge au débit, les autres
équipes et le reste de la journée ne changent pas.

- **Une équipe prend un vol tant qu'elle est présente**, même si elle ne peut
  pas le finir avant la fin de sa présence. Passé sa fin, elle n'en commence
  aucun.
- **Le relais.** À la fin de sa présence, si le lavage n'est pas fini et
  qu'une autre équipe de la même plonge est **présente à cet instant sur la
  même machine** (un tunnel du même nom : une machine pour deux équipes), elle
  continue le lavage, sans interruption — une équipe qui commence à cet
  instant est là ; à plusieurs, celle qui part le plus tard. Ce qu'il reste à
  laver passe tel quel, en minutes d'un tunnel normal : l'équipe qui continue
  le lave à la vitesse de son tunnel, avec ses pauses. C'est **un seul lot**,
  celui de l'équipe qui l'a commencé (`atelier`), avec ses `parts` :
  `[{ atelier, debut, fin, travail, arret, tunnel, nomTunnel, vitesse }]`, une
  par équipe, dans l'ordre. Sa durée (`duree`) est la somme du travail de ses
  parts ; sa fin, la fin du lavage : le matériel du vol est propre à cet
  instant. Chaque équipe est créditée de sa part (`travail`, `arret`) et
  **finit avec elle** : la fin (`fin`) d'une équipe de plonge est la fin de sa
  dernière part. Le lot est dans la liste des lots des deux équipes.
- **Sans équipe présente pour le continuer**, le lavage s'arrête à la fin de
  la présence.
- **La reprise à l'arrivée** (correction 19 a, et sa retouche). Un lavage
  arrêté attend. **Une équipe de la plonge qui arrive ensuite le reprend sur
  n'importe lequel de ses tunnels libres** — plus besoin d'un tunnel du même
  nom (retouche : une nuit qui ne tenait qu'un tunnel venait encore sans rien
  laver quand le lavage s'était arrêté sur un autre) : **d'abord**, avant
  tout autre vol, pour sa **seule durée restante** (elle est en minutes d'un
  tunnel normal), à la vitesse de ce tunnel, avec ses pauses ; **à plusieurs
  lavages arrêtés, dans l'ordre de leur arrêt** (arrêtés à la même heure :
  dans l'ordre de leur arrivée). Le relais sans interruption, lui, reste sur
  la même machine. C'est **le même lot** : une part de plus, marquée
  `reprise: true` ; entre les deux parts, un trou, qui n'est ni du travail
  ni un arrêt (`arret` ne compte que les pauses). La durée du lot reste la
  somme du travail de ses parts ; sa fin est la fin de la reprise : le
  matériel du vol est propre à cet instant, et le vol sort de `saleFinal`.
  Dans le détail :
  - **qui reprend** : à chaque arrivée d'équipe, les lavages arrêtés avant
    elle lui sont proposés dans l'ordre des arrêts ; chacun va dans celui de
    ses tunnels où la reprise finirait le plus tôt si elle allait à son
    terme — la règle qui choisit le tunnel d'un vol : le premier libre, ou
    un plus rapide, même s'il se libère un peu plus tard ; le résultat ne
    dépend pas de l'ordre de saisie des tunnels. À égalité : l'équipe qui
    part le plus tard, puis la machine où il s'est arrêté, puis l'ordre de
    la liste. Une machine que plusieurs équipes arrivées à la même heure
    tiennent va à celle qui part le plus tard. Une équipe qui ne laverait
    plus rien avant de partir (en pause jusqu'à sa fin, tunnels pris
    jusqu'à son départ) ne le prend pas :
    il attend l'arrivée suivante. Une équipe réglée sur J+1 fait partie de
    la journée jouée : elle reprend à son arrivée, le lendemain matin ;
  - **un tunnel pris n'est pas libre** : si la machine de l'équipe qui
    arrive lave encore un vol (une autre équipe la tient en même temps), la
    reprise commence quand elle se libère ;
  - **une équipe déjà là** quand le lavage s'arrête ne le reprend pas : sur
    la même machine, elle l'aurait continué en relais ; sur une autre, elle
    n'« arrive » pas après lui ;
  - **les vols qui attendaient cette équipe** viennent après ses reprises,
    quand le lavage s'est arrêté avant leur arrivée à la plonge. Deux
    limites, voulues : un vol arrivé plus tôt et déjà placé dans le tunnel
    de cette équipe avant que l'arrêt ne soit connu garde sa place (les
    vols se placent dans l'ordre de leur arrivée ; cela se voit quand toutes
    les équipes sont prises et que des vols attendent déjà l'équipe du
    soir) ; et un vol passé en relais sans interruption dans ce tunnel finit
    son lavage avant la reprise (le relais garde sa machine) ;
  - une reprise que son équipe ne finit pas passe en relais sur sa machine,
    est reprise encore, ou s'arrête : la même règle ; le tunnel où le lavage
    s'est arrêté est libre dès l'arrêt ;
  - la liste des lots d'une équipe donne ses reprises d'abord, dans l'ordre
    des arrêts. Le choix du tunnel d'un vol ne change pas : celui où le
    lavage finirait le plus tôt s'il allait à son terme sans s'arrêter,
    qu'une reprise suive ou non.
- **Sans aucune équipe pour le reprendre ce jour-là**, le vol reste sale et
  passe au lendemain. Le lot est celui d'une équipe qui part en laissant un lot
  (`impossible`, `horsPoste`, `fin: null`) : `fait` est le travail fait,
  `reste` ce qu'il reste à laver (en minutes d'un tunnel normal), `parts` qui
  a lavé. Le vol n'est pas propre : il est dans `saleFinal`, avec sa durée
  restante — `{ vol, cie, unites, reste }`. **Le lendemain**, le sale de la
  veille (`saleInitial`, § 6) le rend à la plonge, qui le lave d'abord, pour
  cette seule durée (÷ la vitesse du tunnel). La sauvegarde et la période
  gardent `reste` ; un vol que personne ne reprend le garde ; repris et encore
  arrêté, il rend ce qu'il en reste.
- **Plus d'heures sup** : `heuresSup` et `heuresSupPersonnes` valent 0 pour
  une plonge par vol, l'option cochée ou non ; le plafond ne joue plus pour
  elle. Son `finPoste` ne change pas.
- **Ce qui ne change pas** : l'ordre des retours ; le sale de la veille lavé
  d'abord ; les pauses ; la vitesse d'un tunnel ; deux équipes présentes
  ensemble ne lavent pas plus vite sur une même machine ; le choix du tunnel —
  celui où le lavage finirait le plus tôt s'il allait à son terme, comme hier
  avec les heures sup ; à égalité, un tunnel dont l'équipe le finit dans sa
  présence, puis le plus anciennement libre. Une équipe qui ne laverait rien
  avant de partir (en pause jusqu'à sa fin) ne prend pas le vol.
- **La mesure du sale d'une nuit** (§ 6) ne change pas : le sale en attente
  est celui qui n'est pas entré dans un tunnel ; un vol dont le lavage s'est
  arrêté y est entré. La condition sur le retard se juge autrement (§ 6).
- **Dans une période** (§ 9), la charge d'une équipe compte le travail de ses
  parts ; un vol passé en relais compte, en vols et en lots, pour l'équipe qui
  le tient en dernier ; un vol dont le lavage s'est arrêté n'est pas un vol
  lavé (`volsLaves`).
- **Les indicateurs de charge** (§ 13) lisent les parts : une équipe est au
  travail pendant sa part, à son tunnel, pas au-delà ; un vol repris en relais
  n'est dans la file que de l'équipe qui l'a commencé, et compte, en vols
  lavés, pour celle qui le finit (`I.partDe(lot, equipe)` rend la part d'une
  équipe). Sans cela, le même lot, présent dans la liste des deux équipes,
  aurait compté deux fois.
- **La durée restante dans une sauvegarde** : au centième de minute, d'un
  centième au moins, d'une journée au plus ; négative ou illisible, elle
  s'efface (le vol se lave alors en entier).

`P.partsDuLot(lot)` rend les parts de tout lot : celles d'un relais, sinon le
lot entier pour son équipe ; aucune pour un lot que personne n'a commencé.

**Dans les résultats** (évolution 18 b) :

- **Les réponses** (`moteur/reponses.js`) lisent les parts : le premier lot
  d'une équipe et ses moments sans travail (avant, entre, après) se comptent
  autour de sa part ; la fin d'une équipe de plonge est la fin de sa dernière
  part, sans heures sup. `fins.services[].relais` (seulement s'il y en a)
  liste les lavages passés en relais ou arrêtés, avec leurs parts.
- **Une conséquence de plus** pour « Où ça coince » : une plonge par vol
  coince pour son reste du soir **quand la première équipe du lendemain ne
  peut pas l'absorber pendant sa présence** (correction 19 b, plus bas ; avec
  l'évolution 18, tout vol non lavé le soir la faisait coincer). Ce qu'elle
  laisse est sur sa ligne (`coince.services[]`) dès qu'il reste un vol :
  `lendemain: { vols, minutes, absorbe, equipe, depassement }` — les minutes
  sont celles du lavage qui reste (la durée restante d'un vol arrêté, la
  durée entière d'un vol pas commencé) ; sur son goulot, seulement quand il
  n'est pas absorbé ; sur `plonge` : `{ vols, minutes, absorbe }`. Quand
  c'est sa seule conséquence, elle est rangée **après** les services qui
  dépassent leur horaire ou font partir en retard (le rang des autres ne
  change pas) ; sa cause : ses équipes partent à la fin de leur présence.
  Tout lavé dans les présences, la plonge n'est plus citée : le dépassement
  d'une équipe qui finissait un vol en heures sup n'existe plus.
- **La Synthèse** : sur la ligne de la plonge, sous sa fin, « reste à laver
  le lendemain : n vols (h de lavage) » ; plus d'heures sup. Un reste que le
  matin absorbe s'affiche **sans couleur d'alerte**, et « Où ça coince » ne
  cite pas la plonge. Sinon la case porte l'alerte, et la phrase de tête et
  la carte disent pourquoi : « laisse n vols à laver le lendemain, plus que
  l'équipe du matin ne peut en laver pendant sa présence ». L'étiquette
  « Bouchon » de la plonge et la tuile « Reste sale le soir » suivent la
  même règle ; le plan rejoué ne le dit, en une phrase, que si elle coince.
- **Le planning des équipes** : un lot passé en relais se dessine sur les
  deux lignes, chacune pour sa part, avec un petit triangle à la jointure ;
  au survol, « repris par … à hh:mm » et « commencé par … », et l'heure où le
  vol est propre. **Une reprise** (correction 19) se dessine comme un relais,
  avec son trou entre les deux parts ; au survol : « Arrêté à hh:mm, repris
  par … à hh:mm » et, sur la part de l'équipe qui reprend, « Reprise :
  commencé par …, arrêté à hh:mm ». Un lavage arrêté que personne ne reprend
  se dessine jusqu'à la fin de la présence, avec un petit carré ; au survol,
  ce qu'il reste à laver le lendemain. La bande « sans travail » d'avant le
  premier lot s'arrête au début de la part.
- **Le plan rejoué** : un vol en relais reste dans son tunnel, sans coupure
  (c'est un seul lot) ; pendant le trou d'une reprise aussi — il y attend
  l'équipe qui arrive.
- **Le classeur de la journée** : la feuille « Réponses » et la feuille
  « Charge » donnent les parts et le reste du lendemain
  ([`FORMATS_EXCEL.md`](FORMATS_EXCEL.md), § 6 et § 8). Les indicateurs d'une
  équipe portent `relais: { passes, repris, minutes }`, seulement si elle en a.

Le résultat de la journée, les indicateurs et le JSON des outils ne changent
pas pour une journée sans relais ; les réponses n'ont un champ de plus que
s'il y a un relais ou un reste.

**Quand un reste fait coincer** (correction 19 b). Constat du banc : la
plupart des jours, il reste du sale le soir, et la Synthèse disait alors que
la plonge coince. Or un vol revenu en fin de soirée se lave normalement le
lendemain matin : c'est le fonctionnement ordinaire, pas un blocage. La règle,
sans seuil ni réglage :

- **La plonge ne coince pour son reste du soir que si la première équipe du
  lendemain ne peut pas l'absorber pendant sa présence.** C'est le jugement
  de la mesure `absorbable` (§ 6), porté sur la journée telle qu'elle s'est
  jouée, **qu'il y ait ou non une équipe sous condition** : seule, cette
  équipe laverait-elle pendant sa présence le reste du soir (`saleFinal`,
  présent dès le début de la journée, comme le sale de la veille) et ses
  propres retours — ceux qu'elle a lavés ce jour, à leur heure ? Le
  lendemain ressemble au jour : la même hypothèse. Elle l'absorbe si le
  reste ne pousse aucun lavage au-delà de sa présence.
- **La première équipe du lendemain** : celle que désigne une équipe « sur
  le retard » de cette plonge (`equipe`), si elle lave ce jour-là ; sinon,
  parmi ses équipes qui viennent d'office (sans condition de plonge), celle
  qui commence le plus tôt.
- **`P.absorptionDuReste(resultat, opts, service)`** (moteur/production.js)
  rend `{ equipe, retard: { vols, unites }, absorbe, depassement }` :
  `depassement`, les minutes de lavage que le reste pousse au-delà de sa
  présence (0 si elle l'absorbe ; `null` si personne ne peut le laver —
  aucune équipe, aucun tunnel qui tourne) ; `null` pour un service qui n'est
  pas une plonge par vol (ou dont l'équipe qui juge lave au débit : une
  plonge mêlée, que la journée refuse). C'est une lecture du résultat : rien
  n'est rejoué, et le résultat de la journée n'en porte rien. Le sale de la
  veille que cette équipe a lavé ce jour ne compte pas parmi ses retours :
  demain, il sera le reste d'aujourd'hui. C'est, au champ près, ce que rend
  la décision d'une nuit « sur le retard » pour la journée jouée sans elle
  (`conditionSale` : `equipe`, `retard`, `absorbe`, `depassement`). Une nuit
  restée fermée a jugé la journée jouée : les résultats disent comme elle.
  Une nuit qui s'est ouverte a jugé la journée sans elle ; les résultats
  jugent ce qui reste après elle.
- **Sinon**, la ligne de la plonge affiche « reste à laver le lendemain :
  n vols (h de lavage) », sans couleur d'alerte, et « Où ça coince » ne la
  cite pas. **Quand elle coince**, la phrase dit pourquoi : « laisse n vols
  à laver le lendemain, plus que l'équipe du matin ne peut en laver pendant
  sa présence ».

Ce que cette règle change aux mesures passées : la plonge n'est plus un
goulot les jours où son reste est absorbé — le plus souvent. Le reste
lui-même (`saleFinal`, les vols et les minutes de sa ligne, les colonnes de la
feuille « Charge ») ne change pas ; le résultat de la journée, les
indicateurs et la période non plus.

Vérifications : `tests/plonge-reste-lendemain.test.cjs` (journées fictives
calculées à la main : le jugement du moteur ; le même que la mesure
`absorbable`, avec ou sans équipe sous condition, et avec une équipe
désignée ; le sale de la veille, qui ne compte pas parmi les retours du
matin ; une plonge mêlée, non jugée ; un reste que le matin absorbe — la
plonge ne coince pas, sa ligne l'affiche sans alerte ; un reste qu'il
n'absorbe pas — elle coince, avec la
phrase ; sans reste, rien ; le « Bouchon » ; la reprise dans le planning et
dans la feuille « Réponses ») ; `tests/plonge-reprise-browser.cjs` (sur une
unité fictive : la reprise sur les deux lignes du planning, avec son trou et
ses mots ; un reste que le matin n'absorbe pas dans la Synthèse et le plan
rejoué).

**Ce que le relais change aux mesures passées de la plonge** (évolution
18 c). Un banc qui a déjà mesuré des journées avec une plonge par vol les
retrouve changées sur trois points, et sur eux seulement :

- **Les heures sup de la plonge disparaissent.** Elles étaient le temps passé
  après sa présence par l'équipe qui finissait un vol déjà dans un tunnel.
  Avec une équipe suivante sur le même tunnel, ce temps devient du travail de
  cette équipe, dans sa présence : le total du travail de la plonge ne change
  pas, sa répartition entre équipes si. Sans équipe suivante, ce temps n'est
  plus fait ce jour-là : il passe au lendemain, comme durée restante. Le
  total des heures sup de l'unité baisse d'autant.
- **La fin des équipes.** Une équipe de plonge finit au plus tard à la fin de
  sa présence. La fin du service ne recule pas pour autant : le vol passé en
  relais est propre à la même heure qu'avant. « Où ça coince » ne désigne
  plus la plonge pour un dépassement ; il la désigne quand elle laisse au
  lendemain plus que l'équipe du matin ne peut en absorber (correction 19 b).
- **La condition de la nuit.** Sur le retard (`absorbable`), le retard compte
  maintenant le vol arrêté à la fin de la dernière présence (pour sa durée
  restante), et le matin n'est plus jugé sur un dépassement qu'il ne ferait
  pas : un long vol qu'il passe chaque jour en relais ne fait plus venir la
  nuit. Les nuits ouvertes peuvent donc changer, dans les deux sens. Sur le
  sale (`sale`), la définition ne change pas, mais un vol commencé juste
  avant la fin d'une présence est entré dans un tunnel : il ne compte plus
  dans le sale en attente.

Le sale du soir (`saleFinal`, en unités) compte, comme avant, les vols qui ne
sont pas propres ; il compte en plus le vol arrêté, qui était lavé en heures
sup. D'un jour au suivant, la période le reprend avec sa durée restante.

**Ce que la reprise à l'arrivée change aux mesures passées** (correction
19 a). Avec l'évolution 18, une équipe qui arrivait plus tard dans la
journée, sans toucher la précédente, ne reprenait pas le vol arrêté : il
attendait le lendemain, même si elle avait le temps — et une nuit sous
condition, venue pour lui, pouvait ne rien laver. Elle le reprend maintenant
à son arrivée. Seules changent les journées où un lavage s'arrête à une fin
de présence **et** où une équipe de la plonge arrive ensuite, ce jour-là
(avec la correction 19 a : sur la même machine ; depuis sa retouche : avec
n'importe quel tunnel) :

- le vol est lavé ce jour-là : il sort du sale du soir (`saleFinal`), et du
  reste que la Synthèse annonce pour le lendemain ;
- l'équipe qui arrive commence par lui : les vols qu'elle lave ensuite dans
  ce tunnel finissent plus tard, de la durée de la reprise ;
- **la nuit sous condition** : la journée jouée sans elle (§ 6) reprend
  aussi les lavages arrêtés que d'autres équipes peuvent reprendre — le
  retard mesuré peut donc baisser ; une nuit qui s'ouvre **lave ce qui l'a
  fait venir** : elle n'a jamais zéro lavage quand il reste un lavage arrêté,
  quel que soit le tunnel où il s'est arrêté (retouche).

Une journée sans lavage arrêté, ou dont le lavage arrêté n'a aucune équipe
qui arrive ensuite, rend le résultat d'avant, champ par champ.

**La retouche et les mesures passées.** Par rapport à la correction 19 (a),
seules changent les journées où un lavage s'arrête et où l'équipe qui arrive
ensuite ne tient pas le tunnel où il s'est arrêté : elle le reprend
maintenant, dans un des siens. Le tunnel où il s'est arrêté est libre dès
l'arrêt (il était réservé jusqu'à la fin de la reprise).

Vérifications : `tests/plonge-reprise.test.cjs` (journées fictives calculées
à la main : trois équipes dont la nuit arrive une heure après le départ de
l'après-midi — le vol arrêté repris d'abord, pour sa durée restante, propre
à l'heure attendue, absent de `saleFinal` ; la même journée sans nuit ; une
équipe à un tunnel qui reprend un lavage arrêté sur un tunnel d'un autre
nom ; deux lavages arrêtés et un seul tunnel, l'un après l'autre dans l'ordre
des arrêts — même quand ce n'est pas l'ordre des arrivées ; un tunnel pris,
une équipe déjà là ; deux vols arrêtés, sur deux machines, repris
dans l'ordre de leur arrêt ; la somme du travail des parts ; un tunnel plus
rapide, une pause à l'arrivée, une reprise trop courte ; une nuit sous
condition qui s'ouvre et lave ce qui l'a fait venir ; des chaînes — relais,
arrêt, reprise, relais ; deux reprises de suite ; qui reprend : la première
arrivée, à la même heure celle qui part le plus tard, jamais une équipe en
pause toute sa présence, une équipe sans fin de présence, une équipe de
J+1 ; l'heure de la reprise dans le planning ; les empreintes de quatre
journées d'avant ; le déterminisme).

**Contrôle** : `tests/captures-evolution-18-browser.cjs` fait douze captures
sur une unité fictive, en clair et en sombre, à 1 366 × 768 et 1 920 × 1 080 —
le planning des équipes avec un relais (le lot sur les deux lignes, le repère
à la jointure, la légende) ; la Synthèse avec un reste au lendemain que le
matin n'absorbe pas (la ligne de la plonge, la carte « Où ça coince »).
Chacune est vérifiée (sa taille, ce
qu'elle montre, la page qui tient sur la largeur) et gardée hors du dépôt
(`ORY_CAPTURES`).

Vérifications : `tests/plonge-relais-resultats.test.cjs` (un relais : les
fins, les personnes sans travail, rien ne coince ; un reste que le matin
n'absorbe pas : la plonge coince, sa cause, son rang après un service qui
dépasse ; un reste qu'il absorbe : elle ne coince pas ; la Synthèse ; le
« Bouchon » ; les feuilles « Réponses » et « Charge » ; le planning ; sans
relais ni reste, aucun champ de plus) ; `tests/plonge-relais-browser.cjs`
(sur une unité fictive : le lot en relais sur deux lignes avec son repère et
ses mots, la Synthèse sans heures sup à la plonge et avec le reste du
lendemain — sans alerte quand le matin l'absorbe —, le plan rejoué sans
coupure).

Une journée où aucun lavage n'atteint une fin de présence, et une journée
sans plonge par vol, rendent le résultat d'avant, champ par champ.

Vérifications : `tests/plonge-relais.test.cjs` (journées fictives calculées à
la main : deux équipes qui se chevauchent, un seul lot et deux parts, la
première finit à la fin de sa présence, sans heures sup, le vol propre à la
même heure qu'avant ; le matériel propre à la fin du lavage ; la somme du
travail des parts et le travail de la plonge ; un tunnel plus rapide, une
pause au relais ; deux équipes qui ne se touchent pas (la reprise à
l'arrivée, correction 19) ; une seule équipe ; une
équipe suivante sans tunnel du même nom ; trois équipes dont une nuit sous
condition ; la condition sur le retard ; deux jours ; la durée restante dans
une sauvegarde ; `partsDuLot` ; la période ; les indicateurs de charge ; les
empreintes de quatre journées d'avant ; le déterminisme).

### Le relais sur la ligne du robot (évolution 21 a, c)

Sur le terrain, deux équipes de robot se suivent sur la même ligne. Quand la
première a fini ses propres commandes et qu'il lui reste du temps, elle
avance le travail de la suivante, vol par vol, autant qu'elle peut ; elle ne
s'arrête jamais au milieu d'un vol ; la suivante reprend là où elle s'est
arrêtée. Le moteur faisait faire chaque commande (compagnie × classe) en
entier par une seule équipe : l'équipe qui porte plus de plateaux que la
ligne n'en fait pendant son poste dépassait son horaire, alors que celle
d'avant finissait bien avant la fin du sien, et « Où ça coince » désignait le
robot pour un dépassement que le terrain évite. La règle est automatique,
comme à la plonge : aucun réglage. Elle ne change qu'un calcul, les équipes
de robot qui **partagent une ligne** (la même clé de ligne qu'avant : le même
service, hors « ligne propre »), le même jour de travail.

- **L'équipe suivante** d'une équipe est celle dont le poste commence juste
  après le sien sur cette ligne (à la même heure, la première de la liste des
  équipes). Une équipe sous condition qui ne vient pas ce jour-là n'est pas
  une équipe suivante.
- **Qui avance.** Une équipe qui a fini ses propres commandes, qui est armée
  (son minimum de personnes) et dont la présence n'est pas finie avance les
  commandes de la suivante, tant que celle-ci n'est pas arrivée.
- **Dans quel ordre.** D'abord la commande de la suivante dont le temps par
  vol est le plus petit (le barème du service du robot), puis la suivante
  dans cet ordre ; à égalité, ou sans temps par vol, la dernière de la liste
  de la suivante d'abord. La suivante, elle, fait ses commandes dans l'ordre
  de sa liste, comme avant. Dans une commande, les vols s'avancent dans
  l'ordre des départs.
- **L'unité de l'avance est le vol** : ses plateaux ÷ le débit que la
  suivante a pour cette commande (c'est la même ligne). Un vol ne s'avance
  que si ce qu'il attend en amont est prêt et si son matériel est là, selon
  les règles de toujours. **L'ordre** : un vol dont l'amont n'est pas prêt
  n'est pas avancé, et le suivant dans l'ordre non plus — l'avance attend,
  comme une équipe attend son lot ; en « ordre souple » (§ 8), elle passe à
  la première commande prête, dans l'ordre de l'avance. Le matériel ne
  s'attend pas : s'il n'est pas là tout de suite, le vol n'est pas avancé.
- **Un vol entamé en avance se finit toujours** : une pause due pendant ce
  vol se prend à la fin du vol, pour sa durée entière. Seul un arrêt de la
  ligne l'arrête, et il reprend avec elle. Les propres commandes d'une équipe
  gardent leurs pauses d'avant.
- **L'avance ne crée jamais d'heure sup** : l'équipe ne commence pas un vol
  qu'elle ne peut pas finir avant la fin de sa présence. Elle ne commence
  plus de vol dès que la suivante est arrivée ; elle finit celui en cours.
- **La suivante prend la ligne quand elle est libre** (l'attente de la ligne
  existait déjà). Elle fait ses commandes dans son ordre, sans les vols déjà
  avancés : dans la commande entamée, elle reprend au premier vol non fait ;
  une commande avancée en entier ne lui laisse rien.
- **Une seule commande, avec ses parts.** Le journal garde une ligne par
  commande, au nom de l'équipe qui l'a dans sa liste, avec `parts` (comme un
  lavage en relais) : pour chaque part, l'équipe, le début, la fin, le
  travail, l'arrêt, les plateaux, les vols, et `avance: true` pour la part
  faite en avance. Chaque équipe est créditée de sa part ; la somme des
  plateaux des parts est celle de la commande ; aucun vol n'est fait deux
  fois, aucun n'est oublié.
- **L'aval.** L'aval lit la commande d'un bloc : elle lui est livrée à la fin
  de sa dernière part — à la fin de l'avance quand elle est avancée en
  entier. Les vols d'une part ne partent pas vers l'aval avant.
- **L'effectif calculé** de chaque équipe reste calculé sur ses propres
  commandes, au barème (son plafond : § 10).
- **Ne changent pas** : une équipe seule sur sa ligne, une équipe en « ligne
  propre », le débit, le minimum de personnes, les arrêts de la ligne, les
  renforts, les heures sup d'une équipe sur ses propres commandes, les autres
  types d'équipe. Une journée où rien n'est avancé rend le résultat d'avant,
  champ par champ.

**Dans les résultats (21 c).** Tout ce qui se lit de la journée suit les
parts : chaque équipe est au travail pendant la sienne. La fin d'une équipe
de robot est la fin de sa dernière part ; « Où ça coince » et « La fin de
chaque service » suivent. Les indicateurs de charge comptent les plateaux
d'une part pour l'équipe qui les a faits, à la fin de sa part ; dans la file,
la commande attend l'équipe qui l'a dans sa liste. Le planning des équipes
dessine la commande sur les deux lignes, chacune pour sa part, avec le repère
de relais de la plonge ; au survol, « Avancé par … : n vols, de hh:mm à
hh:mm », « Avance pour … : n vols », « Repris par … à hh:mm ». La Synthèse
dit « … avance n vols de … » ; le récapitulatif des équipes, « avance n vols
de … » et « n vols déjà faits par … ». Le plan rejoué et la vue en direct
font tourner la ligne pendant l'avance, avec l'équipe qui avance. Les
classeurs : une ligne « Commande avancée » dans la feuille « Réponses »,
trois colonnes de plus dans la feuille « Charge », seulement s'il y a une
avance (`FORMATS_EXCEL.md` § 6 et 8).

**Ce que le relais change aux mesures passées du robot.** Seules bougent les
journées où deux équipes de robot partagent une ligne et où la première a du
temps devant elle après ses commandes. Ces jours-là :

- **La fin des équipes.** L'équipe suivante finit plus tôt, de la durée
  avancée ; la ligne tourne le même temps au total. L'équipe qui avance finit
  plus tard qu'avant — à la fin de son dernier vol avancé —, toujours dans sa
  présence.
- **Les dépassements.** Les heures sup de l'équipe suivante baissent de ce
  qui a été avancé, ou disparaissent ; l'équipe qui avance n'en gagne aucune.
  « Où ça coince » ne cite plus le robot quand le relais suffit à tenir les
  deux postes ; il le cite encore, avec un dépassement plus court, quand il
  ne suffit pas.
- **Le besoin.** Le relais ne change pas le besoin : l'effectif calculé de
  chaque équipe reste celui de ses propres commandes. L'occupation, elle, se
  déplace : l'équipe qui avance travaille plus longtemps dans sa présence, la
  suivante moins.
- **L'aval.** Une commande entamée en avance est livrée plus tôt, ou à la
  même heure. Quand la suivante arrive pendant un vol avancé, elle attend la
  ligne : la commande qu'elle fait en premier peut être livrée plus tard, au
  plus de la durée qui restait à ce vol. Les services qui suivent le robot
  bougent d'autant ces jours-là.

Les mesures du robot faites avant cette version (fins, heures sup, « Où ça
coince », comparaison au réel du service du robot) sont donc à refaire sur
ces journées ; le calage qui s'appuie sur les heures sup simulées du robot
aussi.

**Limite.** L'effectif calculé d'une équipe ne suit pas ses parts : quand une
grande part des commandes de la suivante est avancée, la suivante garde
l'effectif de toute sa liste alors qu'elle n'en fait qu'une partie, et
l'équipe qui avance garde le sien alors qu'elle fait tourner la ligne plus
longtemps. Le temps de la ligne n'en dépend pas (elle va à son débit) ; le
besoin en personnes de chaque équipe, lui, est celui de sa liste, pas celui
du travail qu'elle fait ce jour-là.

Vérifications : `tests/robot-relais.test.cjs` (journées fictives calculées à
la main : deux équipes sur une ligne, la première avance les vols de la
dernière commande de la suivante dans l'ordre des départs, aucun vol fait
deux fois ni oublié, la somme des plateaux des parts ; la ligne tourne le
même temps au total, la suivante finit plus tôt de la durée avancée ; une
pause due au milieu d'un vol avancé ; un vol qui ne tient pas avant la fin de
la présence ; la suivante qui arrive pendant un vol avancé ; la première
équipe sous son minimum ; un vol dont l'amont n'est pas prêt, avec et sans
ordre souple ; un vol dont le matériel n'est pas là ; l'ordre des commandes
avancées ; trois équipes sur une ligne ; le jour de travail, l'équipe sous
condition qui ne vient pas ; la suivante qui ne finit pas, ou qui part sans
avoir repris ; un arrêt de la ligne pendant un vol avancé ; les renforts ;
la non-régression, champ par champ : sans temps libre, seule sur sa ligne, en
« ligne propre », sans robot) ; `tests/robot-ligne.test.cjs` ;
`tests/robot-relais-resultats.test.cjs` (sur l'unité fictive de
`tests/robot-relais-fictif.cjs` : les indicateurs de charge, les réponses,
« Où ça coince » avec un relais qui suffit et un relais qui ne suffit pas, le
planning, le plan rejoué et la vue en direct, les feuilles « Réponses » et
« Charge ») ; `tests/robot-relais-browser.cjs` (la commande en relais sur les
deux lignes du planning avec son repère et ses mots, la Synthèse, « Où ça
coince », le récapitulatif des équipes).

**Contrôle** : `tests/captures-evolution-21-browser.cjs` fait seize captures
sur une unité fictive, en clair et en sombre, à 1 366 × 768 et 1 920 × 1 080 —
le planning des équipes avec un relais de robot (la commande sur les deux
lignes, le repère à la jointure, la légende), puis avec l'infobulle de la
part reprise ; la Synthèse d'une journée où le relais ne suffit pas (la ligne
du service du robot, la carte « Où ça coince »). Chacune est vérifiée (sa
taille, ce qu'elle montre, la page qui tient sur la largeur) et gardée hors
du dépôt (`ORY_CAPTURES`).

### Le robot à shifts : la ligne d'un shift au suivant (évolution 47 b)

Une équipe Robot qui a plusieurs shifts (`ory-shifts-v1`, `shifts.js`) n'a
qu'une grille de commandes et qu'une ligne. Le moteur fait de chaque shift une
équipe du calcul (`deplierLesShifts` : le premier est l'équipe, les suivants
« <équipe>-s2 »…, avec `shift` : son équipe, son rang d'arrivée, son nom, et
un nom de ligne « Robot · matin ») ; une seule boucle tient leur ligne
(`tenirLaLigne`). La règle est sans réglage ; elle ne joue que pour une équipe
qui a au moins deux shifts.

- **L'ordre.** La ligne prend les commandes de l'équipe dans l'ordre de ses
  lots (en ordre souple, la première prête ; une commande entamée se
  continue), vol par vol, dans l'ordre des départs, comme l'avance du relais :
  un vol ne commence que si sa commande est prête et son matériel là.
  L'enchaînement par compagnie (évolution 31) ne joue pas sur cette ligne.
- **Qui la tient.** Le dernier shift arrivé qui ne l'a pas encore passée, avec
  son minimum de personnes. Le shift qui arrive la prend au premier vol fini
  après son arrivée : un vol entamé se finit toujours, par le shift qui l'a
  commencé. Le shift qui arrive reprend au premier vol non fait.
- **Un vol qu'il ne finirait pas** (évolution 51 a). Avant ses heures sup, le
  shift qui tient la ligne ne commence pas un vol qu'il ne finirait pas avant
  la fin de sa présence (arrêts de la ligne compris) si un shift suivant peut
  le prendre (`suivantQuiLePrend` : un rang plus grand, son minimum, ni parti
  ni passé, arrivé au plus tard à la fin de cette présence, qui le finirait
  dans la sienne en le commençant à son arrivée) : il laisse la ligne comme à
  une passation (`passer`) et elle attend ce shift. Sinon, comme avant.
- **La passation.** La ligne ne s'arrête pas. Le shift qui part prend sa
  grande pause (la plus longue de son régime) à cette heure-là, et ne la prend
  pas avant quand un shift armé arrive pendant sa présence ; ses autres pauses
  ne changent pas. Une pause qui tombe pendant que la ligne tourne, sans autre
  shift pour la tenir, l'arrête : les personnes partent, la ligne ne produit
  pas (`arret` du lot).
- **Les personnes.** Un shift saisi garde son nombre ; un shift calculé se
  compte, quand il ne tient plus la ligne (`figerLeShift`), sur le travail
  autour de la ligne pendant les vols qu'il a faits (le barème du service),
  entre le minimum et les postes de travail (§ 10) ; depuis l'évolution 51 b,
  au moins le minimum même sans vol (la première équipe du groupe, l'équipe
  elle-même, comme avant : 0 sans vol). Le minimum qui arme la ligne vaut
  pendant ce temps : le calcul ne revient pas en arrière.
- **Les heures sup.** Après la fin de sa présence, le shift qui tient la ligne
  n'enchaîne que des vols prêts, sans attendre ni pause, jusqu'à la fin de ses
  heures sup ; il ne commence pas un vol qu'il ne finirait pas avant.
- **Le journal.** Une commande, une ligne, avec ses `parts` (quel shift a fait
  quels vols, de quand à quand) ; chaque shift est crédité de sa part. Une
  vue de shift porte `ligneFinie`, l'heure où la ligne a fini.
- **Ne changent pas** : une équipe Robot d'un seul shift, deux équipes de robot
  d'une ligne non réunies (leur relais), les renforts vers d'autres équipes,
  les autres types d'équipe ; une unité sans robot à shifts rend la journée
  d'avant, à l'octet. Un shift ne reçoit pas de renfort.

Vérifications : `tests/robot-shifts.test.cjs` (un rang par shift, chacun à
son heure ; la passation sans arrêt et la grande pause du shift qui part ; une
pause sans shift pour la tenir ; un shift arrivé la veille ; un vol entamé fini
par son shift, ses heures sup ; un shift calculé entre minimum et postes ; un
shift sous son minimum ; sans shifts ou avec un seul, la journée d'avant à
l'octet ; un shift illisible bloque la journée) ;
`tests/shifts.test.cjs` (l'entrée de sauvegarde) ; `tests/robots-reunir.test.cjs`
(sur la grande unité fictive, deux robots réunis) ; `tests/robot-shifts-passation.test.cjs`
(évolution 51 : le vol laissé au shift suivant, les cas où rien ne change, un
shift calculé sans vol à son minimum, qui aide).

## 3. Le handling 24 h/24 : des tournées qui chargent puis déchargent

Le handling travaille jour et nuit. Il charge les vols au départ et décharge
les avions arrivés (le sale qu'ils ramènent part à la plonge). D'habitude, une
tournée charge un vol, puis va décharger un autre avion qui vient d'arriver,
avant de rentrer : le camion part plein de propre et revient plein de sale.

Une équipe de handling **`handling24h`** ne charge donc plus un vol à la fois,
strictement dans l'ordre des départs, à partir de 00:00 du jour J : elle mène
des **tournées** en parallèle. Décochée, elle fait exactement comme avant.

### Le réglage

**Équipes › la fiche du handling › « 24 h/24, en tournées… »**. Rangé avec
l'équipe (`ory-ateliers-v1`), chaque réglage seulement une fois saisi : un
état d'avant se relit tel quel ; décoché, le handling d'avant revient, ses
réglages gardés pour plus tard. Les valeurs propres à l'unité (escales, flotte,
compagnies en VL…) se saisissent dans la fiche, jamais dans le code. Le banc
les force par `equipes` :

```json
{ "equipes": { "Quais": { "handling24h": true, "escale": { "*": 90, "NORD": 45 }, "vl": ["SUD"], "camionsVL": 3 } } }
```

| Réglage | Sens | Par défaut |
| --- | --- | --- |
| `handling24h` | Le mode : `true` | désactivé |
| `escale` | Par compagnie (« * » : les autres) : les minutes entre l'arrivée de l'avion d'un départ et ce départ | aucune : pas de déchargement |
| `quaiDepart` | Par compagnie : préparer le camion au quai (le charger dans la CF départ, le contrôler), pour une tournée qui charge | 0, à saisir |
| `dechargement` | Par compagnie : décharger un avion | 30 min pour un long courrier (liste `longs`), 10 sinon |
| `quaiRetour` | Par compagnie : vider le sale au quai, pour une tournée qui en rapporte | 0, à saisir |
| `entreAvions` | Le déplacement d'un avion à un autre | 10 min (provisoire) |
| `dechargementsParTournee` | Les avions qu'une tournée décharge, au plus | 1 |
| `margeDepart` | Un vol doit être chargé tant de minutes avant son départ | 60 |
| `margeEscaleCourte` | La même marge, en escale courte | 0 (provisoire) |
| `delaiArrivee` | Un avion se décharge au plus tôt tant de minutes après son arrivée | 0 |
| `vl` | Les compagnies servies en petit camion (VL), toute la journée ; les autres vont en gros camion | aucune |
| `vlDes` | Par compagnie : en VL à partir de cette heure (`{ "SUD": "10:00" }`, l'heure du départ sur l'horloge), en gros camion avant | aucune |
| `volsCamion` | Par compagnie (« * » : `volsParCamion`) : les vols qu'une tournée en gros camion sert au plus, une vague | 1 |
| `volsVL` | Par compagnie (« * » : les autres) : les vols qu'une tournée en VL sert au plus | comme en gros camion |
| `quaiParVol` | Par compagnie : la préparation au quai en plus, par vol de plus dans une tournée | 0 (à confirmer) |
| `echange` | Les compagnies dont chaque avion est déchargé puis chargé dans la même visite, quelle que soit son escale | aucune |
| `dureesVL`, `dechargementVL` | Par compagnie (« * » : les autres) : charger, décharger un avion servi en VL | celles de la compagnie |
| `camions`, `camionsVL` | La flotte de gros camions, de VL (0 ou vide : sans limite) | sans limite |
| `creneaux[].type` | `vl` : des chauffeurs de VL ; sinon, de gros camion | gros camion |

Repris tels quels : `durees` (charger un avion), `allers`, `retours`,
`volsParCamion` et `volsCamion` (les vagues, ci-dessous), `longs`, `chauffeurs.long` et
`chauffeurs.court`, `avance`, `creneaux` ; sans créneau, `simultanes` devient
le nombre de tournées à la fois, sans compter les chauffeurs.

### L'arrivée des avions

L'heure d'arrivée réelle n'est pas fiable : l'avion d'un départ arrive à
**départ − `escale`**. La colonne facultative **`heure_eta`** de la feuille
« Départs » (ou du CSV), en HH:MM, la remplace quand elle est remplie ; plus
tard que `heure_std` sur l'horloge, elle désigne la veille. Elle suit le
décalage des Horaires de vols. Seule la version 1 la lit
(`docs/FORMATS_EXCEL.md`).

Une compagnie **sans escale ni ETA** n'a pas de déchargement : la règle des
retours de la boucle du matériel (programme, J+1 ou planche) s'applique à ses
vols, comme aujourd'hui.

### Une tournée

Un véhicule et ses chauffeurs, du quai de l'unité au quai de l'unité :

1. la préparation au quai (`quaiDepart`), si elle charge quelque chose — une
   fois par tournée, plus `quaiParVol` par vol de plus ;
2. l'aller (`allers`) ;
3. un ou plusieurs chargements (`durees` ; jusqu'à `volsCamion` ou `volsVL`
   vols de la même compagnie : une vague, ci-dessous), d'un avion à l'autre en
   `entreAvions` ;
4. le déplacement vers un avion arrivé (`entreAvions`) et son déchargement
   (`dechargement`), jusqu'à `dechargementsParTournee` avions ;
5. le retour (`retours`, celui du dernier avion servi) ;
6. le vidage du sale au quai (`quaiRetour`), s'il y en a à bord.

Elle peut aussi seulement charger, ou seulement décharger : elle part alors à
vide, sans préparation au quai.

### Les vagues : plusieurs vols par tournée (évolution 8)

Les vols courts partent par vagues : plusieurs départs d'une même compagnie
dans une tournée, en gros camion le matin et en VL l'après-midi. Le réglage,
par compagnie et par type de véhicule : le nombre maximum de vols chargés dans
une tournée, `volsCamion` en gros camion, `volsVL` en VL (sans valeur : comme
en gros camion) ; 1 par défaut, comme avant. Le banc :

```json
{ "equipes": { "Quais": { "vlDes": { "EQUI": "10:00" }, "volsCamion": { "EQUI": 3 }, "volsVL": { "EQUI": 9 }, "quaiParVol": { "EQUI": 2 } } } }
```

- **Une vague** : des départs de la même compagnie et du même type de
  véhicule, pris dans l'ordre des départs. La tournée part quand tous ses vols
  sont prêts et les sert dans l'ordre des départs, d'un avion à l'autre en
  `entreAvions`. En échange (escale courte), pour chaque avion : décharger,
  charger, puis passer au suivant.
- **Chaque vol est chargé avant sa propre limite** (départ − marge) ; un vol
  qui ne tiendrait pas — ni lui, ni ceux d'avant mis en retard par lui — part
  dans une autre tournée.
- **La préparation au quai et le vidage se comptent une fois par tournée**,
  plus `quaiParVol` minutes au quai de départ par vol de plus (0 par défaut,
  la valeur est à confirmer dans l'unité).
- **On ne groupe que si cela ne fait pas monter les minutes-chauffeur** (la
  tournée groupée, attentes comprises, ne coûte pas plus que des tournées
  séparées) et ne met aucun vol en retard.
- **Un avion déchargé à part** (escale longue) l'est avant que la vague parte :
  un avion se décharge toujours avant d'être rechargé.
- **Dans la journée jouée.** Avec un plan de chauffeurs (§ 4), la tournée sert
  la vague du plan, à l'heure du plan (sa préparation au quai comprise). Un vol
  de la vague pas encore prêt est attendu, tant que ceux qui le sont restent à
  l'heure ; ensuite la tournée part sans lui, et il part dans une autre. Sans
  plan, la tournée du vol le plus urgent prend les départs suivants de sa
  compagnie et de son véhicule déjà prêts, si elle peut les charger en
  arrivant à leur avion. Une tournée groupée qui ne trouve pas ses chauffeurs
  part avec son premier vol seul, s'il les trouve.

Sans ces réglages (1 vol par tournée), la journée est celle d'avant.

### Les règles

- **Les fenêtres.** Un chargement ne commence ni plus de `avance` minutes avant
  le départ, ni avant que les commandes du vol soient prêtes, et doit finir
  `margeDepart` minutes avant le départ : c'est la **limite** du vol. Un
  déchargement commence `delaiArrivee` minutes après l'arrivée. Une tournée
  part pour arriver à l'avion quand elle peut y travailler, pas avant.
- **Un avion se décharge avant d'être rechargé** : le déchargement d'un avion
  finit avant que le chargement de son départ commence.
- **L'escale courte.** Si l'avion arrive trop tard pour être déchargé puis
  chargé avant départ − `margeDepart`, une seule tournée fait l'échange sur le
  même avion (décharger, puis charger), et ce vol doit seulement être chargé
  `margeEscaleCourte` minutes avant son départ.
- **L'échange sur le même avion, par compagnie** (évolution 8). Chaque avion
  d'une compagnie de la liste `echange` est déchargé puis chargé dans la même
  visite, quelle que soit son escale, sans tournée de déchargement à part ; le
  chargement est fini au plus tard à départ − `margeEscaleCourte`. Avec
  plusieurs vols par tournée : pour chaque avion, décharger puis charger, puis
  passer au suivant. Une compagnie de la liste sans escale ni ETA n'a pas
  d'avion à décharger : ses vols se chargent comme avant.
- **Des durées par type de véhicule** (évolution 8). En VL, un réajustement
  d'armoire ne prend pas le temps d'un chargement complet : un vol servi en VL
  se charge en `dureesVL` et son avion se décharge en `dechargementVL`, s'ils
  sont saisis pour sa compagnie (ou pour « * ») ; sinon, les durées de la
  compagnie (`durees`, `dechargement`). La limite, l'escale courte et
  l'échéance des commandes suivent ces durées.
- **L'échéance des commandes** se déduit de la tournée de chargement : limite
  − chargement − aller − préparation au quai (− déchargement, en escale
  courte), au lieu de départ − délai de chargement. Les retards de commandes se
  mesurent sur elle. Depuis l'évolution 52 (a), l'échéance d'un vol est la plus
  tôt de cette heure et du départ moins le délai de chargement : les repas de
  tous les vols sont prêts ce délai avant le départ, même quand la tournée
  viendrait les chercher plus tard. La tournée garde ses heures : sa limite, et
  l'échéance qu'elle demande (`echeanceCommandes` d'un vol, sur laquelle se juge
  « commande pas prête »), ne changent pas. Le délai est celui de la compagnie
  du vol quand elle a le sien (évolution 52 b), sinon celui des Réglages.
- **Les véhicules.** Une tournée prend un gros camion ou un VL selon la liste
  `vl`, et ne sert que des vols d'un même type de véhicule. Un vol prend
  toujours un seul véhicule. La flotte est une limite par type.
- **Le véhicule selon l'heure de départ** (évolution 8). Une compagnie de
  `vlDes` part en VL pour ses départs à partir de son heure, et en gros camion
  pour ceux d'avant : `{ "SUD": "10:00" }`, un départ de 08:00 part en gros
  camion, un de 14:00 en VL. L'heure se lit sur l'horloge : un départ de 23:30
  part en VL, un de 00:30 en gros camion. Chaque départ prend alors les
  chauffeurs, la flotte et le plan (§ 4) de son véhicule. Une compagnie de la
  liste `vl` part en VL toute la journée, même si elle a aussi une heure.
- **Les chauffeurs.** Une tournée qui sert un vol long courrier prend
  `chauffeurs.long` chauffeurs, les autres `chauffeurs.court`, occupés toute la
  tournée. Avec des créneaux : des chauffeurs de son type de véhicule, à leur
  poste à son départ. **Un chauffeur ne quitte pas une tournée en cours** : il
  ne part que pour une tournée qu'il finit dans son créneau, ou dans ses
  heures supplémentaires (§ 2 : son plafond), comptées à part
  (`heuresSupChauffeurs`). Une tournée qui n'a pas les chauffeurs pour
  décharger un avion long courrier le laisse à une autre.
- **L'ordre.** Une tournée part dès que ses commandes sont prêtes, qu'un
  véhicule et assez de chauffeurs sont libres ; entre deux tournées prêtes, la
  plus urgente (fin de fenêtre la plus proche) passe d'abord. Après ses
  chargements, elle va décharger l'avion arrivé le plus urgent de son type de
  véhicule, s'il y en a un ; sinon elle rentre. Pas un avion qu'elle
  déchargerait trop tard pour que son départ soit encore chargé à l'heure —
  sauf s'il aurait déjà dû partir seul : mieux vaut tard que jamais. Un vol pas
  prêt ne bloque plus les suivants. Un avion qu'aucune tournée de chargement n'emmène part seul
  quand il presse : dès que le départ de son avion est prêt et que sa fenêtre
  s'ouvre, ou au plus tard pour que ce départ soit encore chargé à l'heure.
- **24 h/24.** Plus de limite à 00:00 du jour J : une tournée peut commencer la
  veille au soir (temps négatifs, comme les services qui travaillent à J−1).
  Les créneaux se répètent d'un jour à l'autre : un créneau de 22:00 à 06:00
  couvre aussi la nuit d'avant.
- **La plonge.** Le sale arrive à la plonge à la fin du vidage au quai, et non
  plus à l'arrivée + le délai de la boucle du matériel. Ses quantités sont
  celles du vol de départ (le matériel par vol et par classe), sauf si le
  programme a une ligne retour de la même compagnie : celle dont l'heure est la
  plus proche de l'arrivée de l'avion donne ses quantités et son nom, et ne
  sert qu'une fois. Ces avions-là sortent de la règle des retours (programme,
  J+1 ou planche) : rien n'est lavé deux fois.

### Ce qu'il rend

Par handling 24 h/24 (`resultat.ateliers[]`) :

| Champ | Sens |
| --- | --- |
| `tournees` | Les tournées : `n`, `vehicule` (`camion`, `vl`), `chauffeurs` (combien), `conducteurs` (lesquels), `depart`, `retour`, `etapes` (`etape` : `quai-depart`, `aller`, `attente`, `chargement`, `trajet`, `dechargement`, `retour`, `quai-retour` ; `de`, `a`, `vol`), `charges`, `decharges`, `echange` (escale courte), `heuresSup` (de ses chauffeurs) |
| `conducteurs` | Les chauffeurs des créneaux : `id` (créneau.rang ; `v` : la copie de la veille), `vehicule`, `de`, `a`, `heuresSup` |
| `heuresSupChauffeurs` | Les heures sup de ses chauffeurs, en minutes |
| `vehiculesMax` | Le pic de véhicules sortis en même temps, par type |

Par vol (`resultat.vols[]`), en plus : `limite`, `echeanceCommandes`,
`vehicule`, `tournee`, `chauffeurs`, `categorie`, `arrivee` et `dechargement`
(`debut`, `fin`, `tournee`) s'il a un avion à décharger, `escaleCourte`.
`aHeure` : chargé avant sa limite. En retard ou pas chargé, la **`cause`** :
`commande` (prête après son échéance, ou jamais), `chauffeur` (pas de
chauffeur), `vehicule` (pas de véhicule), `fenetre` (rien de cela, mais les
durées ne tiennent pas dans la fenêtre). `etat` : `ok`, `retard`, `bloque`
(commande jamais prête), `chauffeurs`, `vehicule`, `fenetre`.

Dans la page : la fiche du handling (la case, les réglages, les colonnes par
compagnie, le véhicule de chaque créneau, le bilan des tournées) et la page des
départs (l'échéance d'un vol est sa limite ; la cause d'un retard). Le véhicule
d'une compagnie se choisit dans sa ligne : « gros camion », « VL » (toute la
journée) ou « VL à partir de », avec son heure ; sa case « Échange » la met
dans la liste `echange`.

Vérifications : `tests/handling-24h.test.cjs` (une tournée charge A puis
décharge B, un avion n'est pas rechargé avant d'être déchargé, une escale
courte donne un échange sur le même avion, une compagnie sans escale n'est pas
déchargée, un vol pas prêt ne bloque plus le suivant, VL et gros camions se
comptent à part, l'échéance des commandes suit la tournée de chargement, le
sale arrive à la plonge à la fin du vidage, un chauffeur finit sa tournée en
heures sup ; un déchargement qui mettrait son départ en retard ne s'enchaîne
pas ; la veille au soir, le long courrier, le déterminisme, la validation,
Excel, `heure_eta`, les options du banc) ; `tests/handling-24h-browser.cjs` (la fiche,
l'enregistrement, les départs, « Tout sauvegarder ») ;
`tests/non-regression.test.cjs` (réglé mais décoché : la même journée) ;
`tests/handling-vagues.test.cjs` et `tests/handling-vagues-browser.cjs`
(évolution 8 : le véhicule selon l'heure de départ — la journée, les
chauffeurs et le plan de chaque véhicule ; les vagues — 6 départs entre 06:00
et 07:00 à 3 vols par camion en 2 tournées, 9 départs de l'après-midi en une
tournée de VL, un vol qui ne tiendrait pas dans une autre, une vague qui
attend un vol pas prêt, pas de vague qui coûte plus de minutes-chauffeur, ni
qui mélange compagnies ou véhicules, l'échange avion par avion ; l'échange
sur le même avion par compagnie — aucune tournée de déchargement à part ;
les durées en VL ; la validation, Excel, les options du banc, la fiche).

## 4. Le handling calcule son nombre de chauffeurs au plus juste

Le nombre de chauffeurs d'un handling 24 h/24 ne se saisit pas : il dépend
des avions à charger et à décharger, et il doit être le plus bas possible. Le
moteur calcule le plus petit effectif qui sert toutes les tournées à l'heure,
sans plancher ni marge. Les créneaux saisis restent le second mode, pour
rejouer un planning donné.

### Le réglage

**Équipes › la fiche du handling (24 h/24) › Chauffeurs › « Leur nombre :
calculé au plus juste »**. Rangé dans `chauffeurs`, avec l'équipe
(`ory-ateliers-v1`), chaque réglage seulement une fois saisi ; les créneaux
saisis restent enregistrés, de côté, pour revenir à « saisi ». Il ne vaut qu'en
24 h/24 : sans lui, le handling d'avant, ses créneaux. Le banc le force par
`equipes` :

```json
{ "equipes": { "Quais": { "handling24h": true, "chauffeurs": { "mode": "calcules", "selonPreparation": true } } } }
```

| Réglage (`chauffeurs.…`) | Sens | Par défaut |
| --- | --- | --- |
| `mode` | `calcules` ; sinon les créneaux saisis (`saisis`) | saisis |
| `selonPreparation` | Les fenêtres partent de l'heure où chaque vol est prêt (un premier passage de la journée la donne), et non des seules heures de vol | non |
| `pasDebut` | Une vacation peut commencer toutes les `pasDebut` minutes | 30 (provisoire) |
| `debutsPossibles` | Ou seulement à ces heures (`["06:00", "14:00", "22:00"]` : un roulement 3 × 8) | — |
| `retardPauseMax` | Une pause se prend au plus tard tant de minutes après son seuil | 60 (provisoire) |
| `iterationsMax` | Combien de fois la journée se rejoue pour ajouter une vacation (étape 3) | 5 |

**Une vacation** dure la présence du régime — celle de l'équipe de handling si
elle en a une, sinon la règle générale (480 min par défaut) — et porte ses
pauses (15 min après 3 h, 45 min après 6 h par défaut ; le seuil se compte en
temps de service, pauses d'avant comprises). Pour un chauffeur, une pause ne
coupe pas une tournée : elle se prend entre deux tournées, dès qu'elle est due
et qu'il est libre, au plus tard `retardPauseMax` minutes après son seuil ; un
chauffeur ne part pas pour une tournée qui l'en empêcherait.

**La journée est circulaire** : pour le calcul des vacations, l'heure se lit
modulo 24 h, en supposant que la veille au soir ressemble à ce soir. Une
vacation qui commence à 22:00 couvre donc aussi les tournées de 00:00 à 06:00
(et, dans la journée jouée, la vacation de 22:00 de la veille est là pour les
premières tournées). Les heures d'une vacation comptent le jour où elle
commence.

### L'algorithme

Sans dépendance, déterministe (à égalité, toujours le même ordre : heure, puis
identifiant), moins d'une seconde pour une journée de 200 vols (0,3 à 0,6 s
mesurées, trois passages de la journée compris).

0. **Un premier passage** de la journée, chauffeurs et véhicules sans limite,
   donne les vols que ce handling charge et l'heure où chacun est prêt.
1. **Le besoin** : les tournées et leur placement.
   - *Les tâches* : pour chaque départ, son chargement (en escale courte, un
     échange : décharger puis charger le même avion) ; pour chaque avion
     arrivé, son déchargement ; chacun dans ses fenêtres (§ 3). Un vol jamais
     prêt n'est pas chargé ; son avion se décharge quand même.
   - *Les vagues* (évolution 8, § 3) : par compagnie et type de véhicule, dans
     l'ordre des départs, chaque tournée prend les départs suivants tant
     qu'elle en a moins que `volsCamion` ou `volsVL`, que chaque vol tient dans
     sa fenêtre, que la tournée se mène d'une traite — pas plus longue que ce
     qu'une vacation mène entre deux pauses, chacune au plus tard
     `retardPauseMax` après son seuil (240 min par défaut) — et qu'elle ne
     coûte pas plus de minutes-chauffeur que des tournées séparées. Un vol qui
     ne tient pas part dans une autre. Ensuite, tout le calcul — les
     enchaînements, le placement, les vacations, la vérification et la borne
     basse — compte une vague comme une seule tournée.
   - *Les enchaînements* : les déchargements, le plus pressé d'abord, se
     donnent chacun au chargement (ou à la vague sans échange) compatible — même véhicule, et des fenêtres
     qui se rejoignent : l'avion est là quand la tournée y arrive, et déchargé
     à temps pour son départ — qui ferme le plus tôt, jusqu'à
     `dechargementsParTournee` par tournée, et seulement si cela ne coûte pas
     plus de minutes-chauffeur que deux tournées séparées (un déchargement long
     courrier derrière un chargement court courrier double les chauffeurs de
     toute la tournée). Les autres partent seuls.
   - *Le placement* : chaque tournée, la plus contrainte d'abord, prend dans
     sa fenêtre l'heure où elle fait le moins monter le nombre de chauffeurs
     occupés en même temps (puis la moins chargée, puis la plus tôt), sur la
     journée circulaire, par type de véhicule, dans la limite de la flotte. Un
     avion se décharge avant d'être rechargé : chaque tournée placée resserre
     la fenêtre de celle qui sert le même avion. Un second placement, « au plus
     tôt », est essayé aussi ; on garde celui qui demande le moins de
     vacations (à égalité, le premier).
2. **Les vacations** : couvrir ce besoin avec le moins de vacations possible,
   par type de véhicule. Une tournée ne se partage pas : chacun de ses
   chauffeurs la mène d'un bout à l'autre. Les tournées se donnent, dans
   l'ordre où l'étape 1 les a placées, à des chauffeurs déjà en poste : chacune
   peut glisser dans sa fenêtre jusqu'à l'heure où assez d'entre eux sont
   libres pour la mener et la finir dans leur vacation, pauses comprises (à
   heure égale, ceux dont la vacation finit le plus tôt — la règle de la
   journée jouée). Seulement s'il n'y en a pas assez avant la fin de sa
   fenêtre, on ouvre une vacation : celle qui commence le plus tard possible
   avant elle et peut la mener ; la tournée glisse au besoin, au plus près de
   son heure prévue, jusqu'à une heure où c'est possible. Le plan ne compte pas
   sur les heures sup. Un enchaînement qui ne tient plus (les autres tournées
   placées, son déchargement finirait trop tard) est scindé : le chargement
   seul, le déchargement à part. Si toute la flotte est dehors pendant toute
   la fenêtre, la tournée attend qu'un véhicule rentre (son vol est en retard,
   faute de véhicule). La journée circulaire est coupée là où il y a le moins
   de tournées (quatre coupures essayées, la meilleure retenue) ; une vacation
   qui passe la coupure couvre aussi le début du tour suivant, et l'on refait
   le tour jusqu'à ce que ces vacations-là ne changent plus.
3. **La vérification** : la journée se joue avec ce plan, comme avec des
   créneaux saisis — chaque vacation est un créneau, qui porte ses pauses.
   Chaque tournée part à l'heure où le plan l'a placée (pas avant ; plus tard
   si son vol n'est pas prêt), avec les chauffeurs prévus s'ils sont libres
   (sinon selon la règle habituelle), et n'enchaîne que les déchargements
   prévus. Si des vols sont en retard faute de chauffeur, le moteur ajoute une
   vacation là où elle manque — à l'heure de début qui couvre le plus de ces
   tournées, telles que le plan les plaçait ; autant que la première d'entre
   elles a de chauffeurs (deux pour un long courrier) — et rejoue, au plus
   `iterationsMax` fois. Une vacation ajoutée qui n'ôte aucun retard est
   retirée, et la vérification s'arrête. Un retard dû à la production reste un
   retard : il ne fait pas ajouter de chauffeur.

**Ce que le plan ne peut pas faire.** Une tournée qu'aucune vacation possible
ne peut mener dans sa fenêtre — avec un roulement fixe, une tournée à cheval
sur un changement d'équipe ou sur la pause de tous, quand sa fenêtre est trop
courte pour glisser — est mise en retard, dès qu'un chauffeur le peut, et
comptée à part (`horsVacations`) ; elle n'ajoute pas de vacation pour rien.
Avec les heures sup (§ 2), et seulement pour ces tournées-là, un chauffeur la
finit en heures sup. Avec `volsCamion` ou `volsVL` (évolution 8), le plan
regroupe les vagues ; sans eux, il compte un vol par chargement, comme avant.

### La borne basse

Rendue à côté du résultat, par type de véhicule, pour mesurer l'écart à
l'optimum ; elle ne dépasse jamais le résultat :

- `pic` : le plus de chauffeurs occupés en même temps (le plus bas des deux
  placements, l'étalé de l'étape 1 et celui que les vacations ont retenu) ;
- `parHeures` : les minutes-chauffeur des tournées ÷ les minutes utiles d'une
  vacation (sa présence moins ses pauses) ;
- `instants` : une vacation ne peut contenir deux instants distants d'une
  présence entière ; le plus grand besoin cumulé en ⌊24 h ÷ présence⌋ instants
  ainsi espacés (trois, pour 8 h) en demande donc autant de vacations distinctes
  — souvent la plus forte des trois ;
- `chauffeurs` : la plus grande des trois.

Sur une journée fictive de 200 vols (tests), le plan trouve 55 vacations de gros
camion et 9 de VL, pour une borne basse de 48 et 8.

### Ce qu'il rend

`resultat.ateliers[].planChauffeurs`, pour un handling aux chauffeurs calculés :

| Champ | Sens |
| --- | --- |
| `vacations` | Le plan : `vehicule`, `debut` (HH:MM), `de` (minutes), `a` (`de` + présence), `n` (combien) |
| `chauffeurs`, `total` | Le nombre de chauffeurs de la journée, par type (`camion`, `vl`) et en tout |
| `heuresPayees` | Les minutes-chauffeur payées (vacations × présence) |
| `borneBasse` | Par type : `pic`, `minutes`, `parHeures`, `instants`, `chauffeurs` ; et `total` |
| `occupation` | Les minutes de tournée ÷ les minutes payées (`minutesTournees`) |
| `vehiculesMax`, `vehiculesPlan` | Le pic de véhicules sortis par type, dans la journée jouée et dans le plan |
| `heuresSupChauffeurs` | Les heures sup des chauffeurs, en minutes |
| `presence`, `pauses`, `selonPreparation` | La vacation et le réglage du calcul |
| `iterations`, `ajoutees` | Les passages de la vérification, et les vacations qu'elle a ajoutées par type |
| `retardsChauffeur`, `horsVacations` | Les vols encore en retard faute de chauffeur ; les tournées qu'aucune vacation possible ne peut mener |
| `tournees` | Les tournées telles que le plan les place (`vehicule`, `chauffeurs`, `depart`, `retour`, `charges`, `decharges`) |

Les chauffeurs de la journée jouée (`conducteurs`) portent leurs pauses
(`pauses` : `debut`, `duree`).

Dans la page : la fiche du handling 24 h/24 a le choix du mode, ses réglages et
le plan calculé, lisible comme des créneaux (véhicule, de, à, chauffeurs), avec
son bilan (chauffeurs par type, heures payées, borne basse, occupation,
véhicules, heures sup). « Reprendre ce plan en créneaux saisis » en fait des
créneaux saisis, modifiables (sans pauses : des créneaux saisis n'en ont pas).

Vérifications : `tests/chauffeurs-calcules.test.cjs` (des tournées qui ne se
chevauchent jamais demandent un chauffeur ; deux tournées long courrier
simultanées en demandent quatre ; enchaîner un chargement et un déchargement
fait baisser le besoin ; le plan calculé ne laisse aucun vol en retard faute de
chauffeur ; la borne basse ne dépasse jamais le résultat ; la limite de flotte
est respectée ; le mode « saisis » garde le comportement actuel ; les pauses,
les heures de début fixes, la sortie, « selon la préparation », le
déterminisme et le temps de calcul, la validation, Excel, les options du banc) ;
`tests/chauffeurs-calcules-browser.cjs` (la fiche, l'enregistrement, le plan,
la reprise en créneaux) ; `tests/handling-vagues.test.cjs` (évolution 8 : le
plan part des vagues, la borne basse sous le résultat, aucun retard faute de
chauffeur, le déterminisme et le temps de calcul) ; `tests/non-regression.test.cjs` (réglé sans le
mode 24 h/24 : la même journée).

## 5. Les renforts : une personne qui a fini aide une équipe qui n'a pas fini

Une équipe qui a terminé tous ses lots avant la fin de sa présence ne reste
pas inactive : ses personnes vont renforcer une équipe encore au travail,
jusqu'à la fin de **leur** présence.

### Le réglage

- **La règle de calcul**, rangée avec le barème (`ory-modele-v1`) :
  `renforts: { actif, efficacite, efficaciteAutreService, delai, versHeuresSup }`.
  Elle se règle dans **Simulation › Réglages de la simulation › Renforts**.
  Elle n'est enregistrée qu'une fois réglée : un état d'avant se relit tel
  quel, sans renforts. Hors de ses bornes, une valeur reprend sa valeur par
  défaut.

  | Réglage | Sens | Par défaut |
  | --- | --- | --- |
  | `actif` | Les renforts jouent | non |
  | `efficacite` | Ce que compte un renfort du **même service** (ou d'une salle de sa famille), en personne : 0 à 2 | 0,8 (provisoire) |
  | `efficaciteAutreService` | Ce que compte un renfort d'**un autre service** : 0 à 2 | 0,6 (provisoire) |
  | `delai` | Le délai avant qu'il travaille (déplacement, lavage des mains, tenue), en minutes : 0 à 240 | 10 (provisoire) |
  | `versHeuresSup` | Un renfort peut rester en heures sup (seulement si elles sont permises, § 2), au plus leur plafond | non |

- **Qui peut aider qui** : un service aide **toujours son propre service et
  ses annexes** (les zones « annexe » du plan rattachées à lui ; une annexe
  aide aussi son service), pour leurs équipes **à la main**. `polyvalence`,
  rangée avec les cases (`ory-ateliers-v1`), **ajoute** d'autres services :
  pour un service, la liste des services qu'il peut aider en plus. Elle se
  règle sous la règle, une ligne par service qui a une équipe qui prépare ; son
  propre service y est coché et grisé, comme une annexe qui n'a que des équipes
  à la main ; « Revenir au défaut » efface la liste. Un service de la liste
  ouvre toutes ses équipes, robots et handling 24 h/24 compris — c'est aussi
  la seule façon d'ouvrir le robot ou le handling d'une annexe, ou de son
  propre service. Quand le sien ou une annexe a un robot ou un handling
  24 h/24, la page lui donne deux cases : « … · à la main », cochée et grisée
  (ses équipes à la main, toujours aidées), et « … · robot » (ou « handling
  24 h/24 »), **décochée par défaut** : cochée, la liste le nomme et ses
  machines reçoivent aussi des renforts. Les sauvegardes d'avant qui
  nommaient le service lui-même se relisent sans changement : sa case robot
  y est cochée. Corrections du banc d'essai : la liste remplaçait le défaut, et
  « MONTAGE aide PRÉPA » supprimait sans le voir l'entraide à l'intérieur du
  MONTAGE ; puis le robot de son propre service ne se cochait plus dans la
  page.
- **Les postes de travail** d'une équipe à la main ou d'un robot :
  `personnesMax`, facultatif, dans sa fiche (le champ s'y montre quand les
  renforts sont actifs, ou quand il est saisi). Ses personnes et ses renforts
  ensemble ne le dépassent pas ; sans lui, pas de limite.

Exemple de matrice (services fictifs) — le montage, la prépa et l'annexe du
robot s'entraident ; la cuisine et la cuisine chaude ; la dotation et les
roulés couverts (chacun aide aussi, toujours, son propre service) :

```json
{ "polyvalence": {
    "montage": ["prepa", "robot"], "prepa": ["montage", "robot"], "robot": ["montage", "prepa"],
    "cuisine": ["chaude"], "chaude": ["cuisine"],
    "dotation": ["roules"], "roules": ["dotation"] } }
```

### Les règles

- **Qui prête** : une équipe à la main (pas une équipe sans minutes par vol)
  ou un robot qui a **fini tous ses lots** avant la fin de sa présence (moins
  le délai). Une équipe qui attend un lot en amont n'a pas fini : elle ne
  prête personne. Chacune de ses personnes devient un renfort, de l'heure où
  l'équipe a fini à la fin de sa présence (plus le plafond des heures sup avec
  `versHeuresSup`). En heures sup, un renfort suit la règle des heures sup
  (§ 2) : il reste tant que l'équipe qu'il aide travaille ; dès qu'elle attend
  (ou à la fin de sa présence, si elle attend déjà), il part, et il ne va plus
  aider une autre équipe. Ni une plonge, ni une mise à disposition, ni une
  équipe d'appui, ni le handling ne prêtent.
- **Qui reçoit** : parmi les équipes **qui risquent de dépasser leur
  présence**, celle dont les commandes partent le plus tôt (l'échéance la
  plus proche de ce qui lui reste) ; à égalité, celle qui a le plus de travail
  restant (en minutes-personne). Une équipe « risque » quand ce qui lui reste,
  à son effectif et avec les renforts qu'elle a déjà (chacun de son arrivée à
  son départ, hors de ses pauses ; ses pauses à elle arrêtent tout le monde),
  finirait après sa présence. Un robot risque quand il n'a pas son minimum de
  personnes ; le handling 24 h/24, quand un vol prêt attend un chauffeur. Un
  renfort ne va qu'à une équipe déjà à son poste, qui y est encore après le
  délai. Chaque équipe prend d'abord une personne de son service. On répartit
  à chaque fois qu'une personne se libère, qu'une équipe commence un lot,
  qu'un vol attend un chauffeur ou qu'un renfort repart ; une équipe qui ne
  risque plus ne reçoit plus.
- **Jamais** vers une mise à disposition, une plonge, une équipe d'appui, ni
  un handling qui n'est pas 24 h/24. Vers un **robot** ou le **handling**
  (permis de conduire), seulement si la matrice le dit. Une personne de la
  plonge (zone sale) ne va vers une zone alimentaire que si la matrice le
  dit. Un handling dont le moteur **calcule** les chauffeurs (§ 4) ne reçoit
  pas : son plan les compte déjà au plus juste.
- **Ce qu'apporte une personne** : quand l'effectif d'une tâche en cours
  change (un renfort arrive, repart, prend sa pause), son temps restant se
  recalcule : travail restant ÷ (personnes + somme des efficacités des
  renforts présents) ÷ rendement. Vers un **robot**, un renfort compte pour
  le minimum qui le fait tourner : armé, le robot tourne à son débit. Vers le
  **handling 24 h/24**, c'est un chauffeur de plus, de n'importe quel
  véhicule, jusqu'à la fin de sa présence (jamais en heures sup de chauffeur).
- **Ses pauses restent les siennes** : les arrêts de son équipe, et ses pauses
  de régime pas encore prises, à l'heure où elles tomberaient en travaillant
  sans arrêt depuis le début de son poste (une simplification).
- **Il repart** à la fin de sa propre présence, ou quand l'équipe aidée a fini
  (le handling : quand tous ses vols sont partis, au retour de sa dernière
  tournée). Il peut alors aller en aider une autre.
- **L'effectif calculé ne change pas** : il se calcule sans renfort.

### Ce qu'il rend

Par équipe, `renfortsPretes`, `renfortsRecus`, `renfortsHeuresSup` et
`renforts.vers` / `renforts.de` (§ 1), et pour la journée `resultat.renforts` :
une ligne `{ de, vers, minutes }` par couple d'équipes. Les minutes sont des
**minutes-personne de présence** : du départ du renfort (délai d'arrivée
compris) à son retour, hors de ses pauses. Les heures sup d'une équipe restent
celles de son propre travail (`heuresSup`, par personne) ; celles que ses
personnes font en renfort se lisent à part (`renfortsHeuresSup`, en
minutes-personne). Les lots qu'une équipe a faits avec des renforts portent
`renfort: true` et `fait` (les minutes qu'elle y a passées).

Dans la page, la **Synthèse** a un tableau des renforts (l'équipe qui aide,
l'équipe aidée, le temps prêté), quand l'option est cochée.

Vérifications : `tests/renforts.test.cjs` (sans renfort possible, la même
journée, sur les journées de référence aussi ; une équipe qui finit à 10:00
aide une équipe du même service qui aurait débordé de 60 min, et le
débordement baisse selon l'efficacité ; la matrice interdit un passage, donc
pas de renfort ; les familles ; `personnesMax` est respecté ; un renfort part
à la fin de sa présence, et reste en heures sup seulement si on le permet ;
une équipe qui attend l'amont ne prête pas ; l'ordre des équipes aidées ; le
renfort qui passe à une autre équipe ; ses pauses ; vers un robot ; vers le
handling ; un service aide toujours son propre service — une matrice « A aide
B » laisse A s'aider lui-même —, et une sauvegarde qui avait coché le service
lui-même se relit sans changement ; le déterminisme ; la validation ; les
options du banc ; Excel) ;
`tests/renforts-browser.cjs` (le réglage, la matrice, les postes de travail, la
Synthèse, l'enregistrement) ; `tests/non-regression.test.cjs` (réglés mais
désactivés, matrice et postes saisis : la même journée).

### Le temps libre des shifts aide (évolution 47 c)

Pour les shifts d'une équipe Robot, « temps libre = aide » (décision du
11/12) : une personne d'un shift est libre quand la ligne n'a pas besoin
d'elle — pendant le recouvrement, une fois sa pause de passation prise, et
après la ligne finie, jusqu'à la fin de sa présence. Ses pauses restent des
pauses ; l'attente d'un amont, d'une ligne ou d'un matériel n'est pas du
temps libre. Il faut que les renforts soient permis (`renforts.actif`).

- **Qui elle aide** : les équipes que « Qui peut aider qui » lui ouvre, avec
  l'efficacité et le délai des renforts, dès qu'une équipe aidée a du travail,
  pas seulement en retard (`preterLeShift`). La répartition suit celle des
  renforts : d'abord les équipes qui risquent de finir après leur présence,
  puis celles qui ont du travail devant elles.
- **Deux passages** (`jouerJournee`). Le premier joue la journée sans compter
  l'aide et mesure l'aide prévue de chaque équipe aidée (personnes-minutes ×
  efficacité, pendant sa présence). Le second rejoue la journée : une équipe
  aidée dont l'effectif est calculé se calcule sur son travail moins cette aide,
  jamais sous 1 ni sous son minimum (`effectifs[id].sansAide`, `aidePrevue`) ;
  un effectif saisi ne change pas, l'aide le fait seulement aller plus vite.
  Il n'y a pas de troisième passage : une aide plus tardive que prévu se lit
  dans le résultat (retard, heures sup). Sans renforts permis, ou sans équipe
  à shifts, un seul passage : la journée d'avant, à l'octet.
- **Ce qu'il rend**, hors du résultat qu'on lit ou qu'on garde (des relevés
  non énumérables : le JSON du résultat ne change pas) : `aidesDonnees` et
  `aidesRecues` sur les vues (qui a aidé qui, de quand à quand), pour le
  Planning et la Synthèse ; les pages disent « 5 (6 sans le robot) ».

Vérifications : `tests/robot-shifts-aide.test.cjs` (le temps libre aide le
montage, calculé sur l'aide prévue : « 5 (6 sans le robot) » ; sans renforts
permis ou sans « Qui peut aider qui », rien ne baisse ; un effectif saisi ne
baisse pas ; attendre l'amont n'est pas du temps libre ; jamais sous une
personne ; sans équipe à shifts, les renforts d'avant) ;
`tests/robots-reunir.test.cjs` (la grande unité fictive : « 7 (8 sans le
robot) », sans aide permise rien ne baisse).

## 6. La plonge : un shift de nuit qui ne s'ouvre que s'il reste du sale

Quand les retours de l'après-midi dépassent ce que la plonge du soir lave, un
shift de nuit s'ouvre pour absorber ce retard. C'est une **équipe de lavage
ordinaire**, saisie dans l'application (horaires, présence, tunnels,
personnes), qui ne travaille que certains jours. Elle compte le jour J, celui
où elle commence : une équipe de 22:00 à 06:00 a `jour` 0 et `debutPoste`
22:00, même si elle lave après minuit.

Deux règles décident si elle vient, au choix (une seule par équipe, elles ne
se cumulent pas) : **le sale qui attend à une heure** (`mesure: 'sale'`, plus
bas), ou **le retard que l'équipe du matin ne peut pas absorber**
(`mesure: 'absorbable'`, « Sur le retard », plus bas) — c'est la règle de
l'unité : le shift de nuit ne s'ouvre que si l'équipe du matin du lendemain
ne pourrait pas laver ce retard en plus de son propre travail.

### Le réglage

- **La condition**, sur une équipe de lavage (`ory-ateliers-v1`) :
  `condition: { mesure: 'sale', a: 'HH:MM', seuil }`. L'équipe ne travaille
  que si, à l'heure `a` (par défaut son début ; le jour où elle commence), le
  sale **en attente** atteint `seuil` unités (défaut provisoire **1** : elle
  s'ouvre dès qu'il reste du sale). Sinon, ses personnes ne viennent pas et ne
  comptent pas. Dans la page : la fiche de l'équipe de plonge, « Ne vient que
  s'il reste du sale », l'heure (« À son début » la remet à son début) et le
  seuil. Rien n'est enregistré tant que la case n'est pas cochée.
- **Le sale de la veille** : `materiel.saleInitial` (`ory-ateliers-v1`, défaut
  0), le sale non lavé la veille, présent au début de la journée — pour que le
  banc puisse enchaîner les jours. Deux formes :
  - **la liste des vols** non lavés `[{ vol, cie, unites }]`, celle que rend
    `saleFinal` à la fin de la journée d'avant : chaque vol se lave à la durée
    de sa compagnie, et s'appelle « R13 (veille) » ;
  - **un nombre d'unités** : il se lave comme des vols « toutes compagnies »
    (la durée `*` de la plonge), chacun de la taille d'un vol moyen des retours
    du jour (le dernier, du reste) ; sans retour ce jour-là, un seul vol.

  Il arrive au début de la journée : 00:00 du jour J, ou le début de la journée
  jouée s'il est plus tard. Dans la page : *Réglages de la simulation › Retours
  des vols à la plonge › Sale de la veille* (un nombre ; une liste rendue par
  le banc s'y lit, et une saisie la remplace). Pour le banc :
  `options.saleInitial`.

### Les règles

- **Le sale en attente** est le sale revenu qui n'est pas encore entré dans un
  tunnel. Par vol : les vols revenus (retours, déchargements du handling
  24 h/24, sale de la veille) qu'aucun tunnel n'a commencés à l'heure de la
  mesure. Au débit (avec la boucle du matériel) : le sale qui attend devant les
  tunnels. On mesure après ce qui arrive au même instant (une équipe qui part
  et rend ce qu'elle n'a pas lavé, un retour). Sans la boucle du matériel, une
  plonge au débit n'a rien à laver : elle ne s'ouvre jamais.
- **Le calcul** : la journée se joue d'abord **sans** l'équipe, pour mesurer
  le sale à son heure ; puis avec elle (ouverte) ou sans elle (fermée). Deux
  équipes conditionnelles décident l'une après l'autre, dans l'ordre de leur
  heure : la seconde mesure dans une journée où la première est ouverte ou
  fermée. Fermée, l'équipe reste dans la liste des équipes : `personnes` 0,
  aucun lot, pas de fin, pas d'effectif.

### Ce qu'il rend

`resultat.ateliers[].conditionSale`, pour une plonge conditionnelle :

| Champ | Sens |
| --- | --- |
| `mesure` | La règle : `sale` (et `absorbable`, plus bas) |
| `ouverte` | Le shift s'est-il ouvert |
| `a`, `heure`, `seuil` | L'heure de la mesure (saisie, et en minutes du jour J), le seuil |
| `sale` | Le sale en attente mesuré, en unités |
| `lavees` | Ce qu'elle a lavé, en unités (0 fermée) |
| `reste`, `fin` | Le sale pas encore propre à sa fin (la fin de sa présence, ou de ses heures sup) : par vol, les vols revenus pas encore sortis du tunnel ; au débit, le niveau de la file |

`resultat.saleFinal` (quand l'unité a une plonge) : le sale non lavé à la fin
de la journée, `[{ vol, cie, unites }]` — par vol, les vols qu'aucune équipe
n'a lavés ; au débit, ce qui attend encore devant les tunnels. C'est le
`saleInitial` de la journée suivante.

Dans la page, la fiche de la plonge dit, une fois la journée calculée,
« Ouverte ce jour » ou « Fermée ce jour », le sale mesuré, ce qu'elle a lavé et
ce qui reste à sa fin.

Vérifications : `tests/plonge-nuit.test.cjs` (sous le seuil, le shift ne
s'ouvre pas et ne compte aucune personne ; au-dessus, il s'ouvre et lave ; un
shift qui passe minuit compte le jour où il commence ; le `saleInitial` est
lavé, en liste ou en nombre ; l'heure de la mesure ; deux équipes
conditionnelles ; au débit ; l'enchaînement des jours ; le déterminisme ; la
validation ; les options du banc ; Excel) ; `tests/plonge-nuit-browser.cjs` (la
fiche, le bilan, le sale de la veille, l'enregistrement) ;
`tests/non-regression.test.cjs` (sans sale de la veille : la même journée,
`saleFinal` en plus).

### Sur le retard : que si le matin ne peut pas l'absorber (correction)

Avec la règle du sale, le shift de nuit s'ouvre dès qu'il reste du sale à son
heure. Dans l'unité, il ne s'ouvre que si l'équipe du matin du lendemain ne
pourrait pas laver ce retard en plus de son propre travail.

**Le réglage**, sur une équipe de lavage (`ory-ateliers-v1`) :
`condition: { mesure: 'absorbable', equipe }`. `equipe` est l'identifiant de
l'équipe qui doit absorber le retard : une autre équipe de la même plonge. Sans
lui (le défaut), c'est la plonge du même service qui **commence le plus tôt
dans la journée** (à l'heure ; à égalité, le jour, puis la première de la
liste). Une équipe désignée qui n'existe plus, ou qui n'est pas une autre
plonge du service, s'efface à la relecture : le défaut revient. Dans la page :
la fiche de la plonge, « Ne vient que s'il reste du sale », puis « Elle vient :
si le matin ne peut pas absorber le retard » et « Le retard, pour : la première
du matin (« … ») » ou une autre équipe de la plonge. Rien n'est enregistré
tant que la case n'est pas cochée ; changer de règle efface les réglages de
l'autre (l'heure et le seuil du sale, ou l'équipe désignée). Pour le banc :
`options.equipes` (`{ "Plonge nuit": { "condition": { "mesure": "absorbable" } } }`,
l'équipe par défaut ; ou `"equipe": "<identifiant>"`, l'identifiant de
l'équipe — celui de la sauvegarde, ou la colonne « Identifiant » d'Excel —, pas
son nom : une équipe inconnue est refusée en le nommant).

**Le calcul** :

1. La journée se joue **avec l'équipe fermée** : le sale non lavé à la fin
   (`saleFinal`) est **le retard**. Passé la fin de sa présence, une plonge
   ne commence pas de nouveau vol (§ 2) : le retard compte ce que l'après-midi
   n'a pas commencé et, par vol, le vol dont le lavage s'est arrêté (pour sa
   durée restante) sans qu'une autre équipe, arrivée ensuite sur sa machine,
   l'ait repris (correction 19, § 2).
2. **L'équipe désignée l'absorbe** si, **seule**, sans limite de fin, elle
   lave pendant sa présence :
   - le retard, présent dès le début de la journée (00:00 du jour J, comme
     tout sale de la veille) ;
   - **ses propres retours** : ceux qu'elle lave dans la journée jouée sans
     la nuit (étape 1), à leur heure — au débit, la part de chaque vol qu'elle
     y lave.

   Seule : par vol, chacun de ses tunnels qui tournent prend le vol suivant,
   dans l'ordre des arrivées (le retard d'abord) ; au débit, à son débit, ce
   qui est là d'un bloc ; ses pauses comprises. Autrement dit, elle l'absorbe
   si et seulement si son **dépassement** vaut 0. Au débit : de combien de
   minutes elle finirait après la fin de sa présence. **Par vol**
   (évolution 18), une plonge ne dépasse plus sa présence — elle passe le
   relais, ou s'arrête — : le dépassement est **le lavage que le retard pousse
   au-delà de sa présence**, en minutes de tunnel — ce qu'elle laverait après
   la fin de sa présence avec le retard, moins ce qu'elle y laverait sans lui.
   Un long vol qu'elle passe en relais chaque jour ne joue donc pas contre
   elle ; un retard qui retarde ses propres vols jusqu'après sa présence,
   si. Ses propres retours sont alors les vols qu'elle a commencés et les
   relais qu'elle a repris. La façon dont la journée répartit les vols entre
   deux équipes qui se chevauchent n'entre pas dans la décision.
3. Si elle l'absorbe, le shift de nuit **reste fermé** : le retard passe au
   lendemain par `saleFinal`, comme aujourd'hui. Sinon, **il s'ouvre**, et la
   journée se joue avec lui. Sans retard, il reste fermé ; sans autre plonge
   pour l'absorber (ou si l'équipe désignée ne travaille pas ce jour-là, une
   autre plonge conditionnelle fermée), il s'ouvre dès qu'il y a un retard
   (`depassement` vaut alors `null`, comme quand aucun de ses tunnels ne
   tourne).

**Hypothèse** : le matin du lendemain ressemble à celui du jour — ses retours
sont ceux de ce matin —, comme la journée circulaire du handling (§ 3). Le banc
qui enchaîne les jours réels rend, lui, le vrai retard au lendemain par
`saleInitial`.

**Corrections du banc d'essai** : d'abord, la journée était rejouée avec le
retard pour sale de la veille, et l'équipe désignée devait y laver elle-même
ses propres retours. Rejouées sur 61 journées réelles, à 90 min par vol, la
nuit s'ouvrait 38 fois, chaque fois avec un dépassement de 0 : seule, l'équipe
du matin avait le temps, mais au rejeu l'équipe de l'après-midi, arrivée avant
son départ, prenait sur ses tunnels libres une partie de ses retours. Cette
condition mesurait la répartition des vols entre deux équipes qui se
chevauchent, pas la capacité du matin : on juge maintenant l'équipe seule.

Une plonge sur le retard décide à son début, dans l'ordre des heures, avec
les plonges sur le sale : chacune décide dans la journée où les précédentes
sont ouvertes ou fermées. La journée se joue deux fois pour elle (sans elle,
puis la journée retenue) ; quand elle reste fermée et décide la dernière, la
journée sans elle est la journée retenue.

**Ce qu'il rend**, `resultat.ateliers[].conditionSale` :

| Champ | Sens |
| --- | --- |
| `mesure` | `absorbable` |
| `ouverte` | Le shift s'est-il ouvert |
| `equipe` | L'équipe qui doit absorber le retard (son identifiant ; `null` sans autre plonge) |
| `retard` | `{ vols, unites }` : le retard de la journée jouée sans elle, en vols (ceux de `saleFinal`) et en unités |
| `absorbe` | L'équipe désignée l'absorbe-t-elle |
| `depassement` | De combien de minutes elle dépasserait sa présence, seule ; par vol, les minutes de lavage que le retard pousse au-delà de sa présence (voir plus haut) : 0 quand elle l'absorbe ; `null` sans équipe qui lave ce jour-là |
| `lavees`, `reste`, `fin` | Comme pour le sale : ce qu'elle a lavé, le sale pas encore propre à sa fin |

Dans la page, la fiche dit « Ouverte ce jour » ou « Fermée ce jour », le
retard sans elle, si l'équipe désignée l'absorbe le lendemain et, sinon, de
combien elle dépasserait sa présence. Dans Excel : « Ne travaille que si » =
`retard non absorbé`, ou `retard non absorbé (par Plonge matin)` (voir
[`FORMATS_EXCEL.md`](FORMATS_EXCEL.md)).

Vérifications : `tests/plonge-absorbable.test.cjs` (un petit retard que le
matin absorbe laisse la nuit fermée, la journée est celle de l'unité sans
elle ; tout juste à la fin de sa présence ; un gros retard l'ouvre, avec son
dépassement ; une seule plonge ; une équipe désignée qui ferait des heures sup
pour l'absorber ne l'absorbe pas ; l'équipe par défaut et l'équipe désignée ;
au débit ; avec une plonge sur le sale ; le déterminisme ; la validation ; les
options du banc ; Excel) ; `tests/plonge-absorbable-seule.test.cjs` (le matin
seul lave le retard sans rien pousser au-delà de sa présence : la nuit reste
fermée ; 5 min de lavage poussées au-delà l'ouvrent ; sans retard, sans équipe
pour absorber, la condition « sale » ; le déterminisme) ;
`tests/plonge-relais.test.cjs` (un long vol passé en relais ne joue pas contre
le matin) ; `tests/plonge-absorbable-browser.cjs` (la règle,
l'équipe désignée, le bilan, l'enregistrement) ; `tests/non-regression.test.cjs`
(sans cette règle : la même journée).

## 7. Les SPML : les cabines que chaque service prépare

Le travail SPML se compte par vol, comme le reste : un vol entre dans la
commande X/SPML d'un service s'il a au moins un SPML que ce service prépare. Or
la cuisine et la cuisine chaude ne préparent pas les SPML de l'économie : un vol
qui n'a que des SPML éco n'entre pas dans leur commande SPML.

- **L'import** (CSV ou classeur, l'outil comme la page) : colonnes facultatives
  `nb_SPML_BC`, `nb_SPML_PC`, `nb_SPML_YC`. Si elles sont là et que `nb_SPML`
  est vide, `nb_SPML` vaut leur somme. `nb_SPML` seul se lit comme avant
  (toutes cabines confondues). Le vol porte alors `spmlParCabine`
  (`{ BC, PC, YC }`, les colonnes présentes) ; la commande X/SPML garde ce
  détail pour chacun de ses vols (`classes[].vols[].cabines`). La version 2
  ignore ces colonnes.
- **Le réglage** `spmlCabines` (`ory-ateliers-v1`) : pour un service, la liste
  des cabines dont il prépare les SPML (par exemple `{ "cuisine": ["BC", "PC"] }`).
  Un service sans réglage les prépare toutes ; une liste vide, aucune. Il n'est
  enregistré qu'une fois réglé. Dans la page : *Réglages de la simulation ›
  Repas spéciaux par cabine*, une ligne par service qui prépare une commande
  SPML, une case par cabine (toutes cochées : le défaut). Pour le banc :
  `options.ateliers` (`{ "spmlCabines": { … } }`).
- **La règle** : un vol entre dans la commande X/SPML d'un service seulement
  s'il a au moins un SPML d'une cabine de sa liste. Le barème reste par vol :
  le travail d'un service sur X/SPML est ses minutes par vol × les vols qu'il
  prépare. Un vol dont le programme ne détaille pas les cabines (nb_SPML seul),
  ou dont nb_SPML dépasse la somme du détail, compte pour tout service qui
  prépare des SPML. L'effectif calculé suit. Les commandes elles-mêmes (leurs
  vols, leur échéance) ne changent pas.

Vérifications : `tests/spml-cabines.test.cjs` (un vol qui n'a que des SPML éco
n'entre pas dans la commande SPML d'un service réglé sur `['BC', 'PC']`, mais
entre dans celle d'un service sans réglage ; un import sans les nouvelles
colonnes ne change rien ; la somme, le détail incomplet, l'effectif calculé, la
validation, les options du banc, l'outil, Excel) ; `tests/spml-cabines-browser.cjs`
(l'import de la page, le réglage par service, l'enregistrement) ;
`tests/non-regression.test.cjs` (toutes les cabines saisies : la même journée).

## 8. Les lots d'une équipe : ses fournitures, et l'ordre de ses lots

### Une mise à disposition fermée ne bloque pas une équipe déjà servie (correction)

Un lot qui commençait pendant qu'une mise à disposition à heures fixes était
fermée (un magasin ouvert de 07:00 à 18:00, une « boutique ») attendait sa
réouverture : rejoué sur des journées réelles, un robot qui finissait un lot à
19:14 attendait la réouverture du lendemain à 07:00 pour lancer le suivant.

- **La règle** : une équipe prend ses fournitures en début de poste, ou dès
  que la mise à disposition ouvre. Celle-ci ne fait donc attendre que le
  **premier lot** d'une équipe qui en a besoin, et seulement si elle **n'a
  pas encore ouvert depuis le début du poste** de l'équipe (son début,
  `debutPoste`). Une fois servie, l'équipe n'est plus bloquée par ses
  fermetures. Plusieurs mises à disposition : chacune sert l'équipe à sa
  première ouverture depuis son début.
- Une journée où rien ne commence pendant une fermeture ne change pas. Les
  mises à disposition par vagues, ou toujours ouvertes, non plus.

Vérifications : `tests/mise-a-disposition-servie.test.cjs` (un robot qui
enchaîne un lot après la fermeture du magasin ne l'attend plus ; une équipe
qui commence avant l'ouverture attend l'ouverture pour son premier lot, et
seulement lui ; une équipe qui commence pendant une fermeture attend
l'ouverture ; une journée où tout se fait magasin ouvert ne change pas) ;
`tests/vagues.test.cjs` et `tests/boutique-browser.cjs` (la boutique, comme
avant).

### L'ordre souple : un lot prêt n'attend pas un lot en retard (correction, option)

Une équipe fait ses lots strictement dans l'ordre de sa liste : si un lot
attend son amont, les suivants attendent aussi, même prêts. Rejouée sur des
journées réelles, une équipe de contrôle de 27 lots attendait 790 min son
premier lot et n'atteignait jamais les derniers.

- **Le réglage** : `ordreSouple: { actif }`, une règle de calcul rangée avec le
  barème (`ory-modele-v1`), **désactivée par défaut**, enregistrée seulement
  une fois réglée. Une équipe (à la main ou au robot) peut avoir la sienne :
  `ordreSouple: true` (souple) ou `false` (strict) dans `ory-ateliers-v1` ;
  sans elle, la règle générale. Dans la page : *Réglages de la simulation ›
  Ordre des lots* (la case ; le panneau nomme les équipes réglées autrement),
  et, dans la fiche d'une équipe, « Ordre de ses lots » (le réglage général,
  souple, strict). Dans Excel : la colonne « Ordre des lots ». Pour le banc :
  `options.ordreSouple`, et `options.equipes` pour une équipe.
- **La règle** : quand le lot suivant n'est pas prêt — son amont n'a pas tout
  livré, ou une mise à disposition ne l'a pas encore servie (voir plus haut) —,
  l'équipe prend le **premier lot prêt de sa liste**, puis revient aux autres
  quand ils le sont. L'ordre de la liste reste la priorité entre lots prêts,
  et les commandes réunies par « + » restent un seul lot. Quand **aucun lot
  n'est prêt**, elle attend le premier qui le devient (s'il en devient
  plusieurs à la fois, le premier de sa liste). Le matériel, la ligne du
  robot et les renforts ne comptent pas dans « prêt » : ils se prennent
  ensuite, comme avant. En heures sup (§ 2), aucun lot prêt : elle part.
- Désactivée, ou quand rien n'attend, la journée est celle d'avant. Les
  renforts suivent les lots qui restent à l'équipe, dans l'ordre où elle les
  fait.

Vérifications : `tests/ordre-souple.test.cjs` (lot 1 pas prêt, lot 2 prêt : le
lot 2 d'abord ; la priorité de la liste entre lots prêts ; les commandes
réunies par « + » ; aucun lot prêt : le premier qui le devient ; désactivée,
la même journée ; la règle d'une équipe ; avec les heures sup ; le
déterminisme, renforts compris ; la validation ; les options du banc ; Excel) ;
`tests/ordre-souple-browser.cjs` (la case, la fiche, le rechargement, « Tout
sauvegarder ») ; `tests/non-regression.test.cjs` (désactivée : la même
journée).

## 9. Simuler une période : un programme daté, joué jour après jour

Le site simulait une seule journée : un programme de vols n'avait pas de
date, et deux mois de vols importés d'un coup tombaient dans la même journée.
Rien ne passait d'un jour au suivant, sauf le « sale de la veille » saisi à la
main. Le banc enchaînait déjà les journées réelles hors du site
(`outils/simuler-journee.cjs` une fois par jour, le `saleFinal` d'un jour pour
`saleInitial` du suivant). La version 1 le fait elle-même, par un seul chemin
de calcul (`moteur/periode.js`), pour l'outil et pour la page.

### Le programme daté

Une colonne facultative **`date`** dans le programme de vols : en CSV, en
feuille unique avec `sens`, et dans les feuilles « Départs » et « Retours »
(`docs/FORMATS_EXCEL.md`, § 3). `AAAA-MM-JJ`, `JJ/MM/AAAA` ou une date Excel,
comme le classeur de calage de la version 2 (sa logique, `dateDe`, reprise dans
`ui-model.js` sans toucher à la version 2).

- La date d'un départ est celle de son `heure_std` ; celle d'un retour, celle
  de son `heure_sta`. `heure_eta` garde sa règle : plus tard que `heure_std`
  sur l'horloge, c'est la veille.
- **Sans colonne date** (ou vide partout) : une seule journée, exactement
  comme aujourd'hui.
- Des lignes avec date et d'autres sans, ou une date illisible : **rien n'est
  importé**, et le message nomme la ligne.
- Le rapport d'import décrit la période : premier et dernier jour, nombre de
  jours, vols par jour. Un jour sans aucun vol au milieu est signalé (« aucun
  vol le 15/08 : jour sans vol ou oubli ? »), sans bloquer.
- « Exporter les vols (Excel) » écrit la date en première colonne, une vraie
  date Excel ; exporté puis réimporté, le programme est le même. « Modèle CSV
  daté » propose un programme sur deux jours fictifs.
- Le programme daté se garde comme celui d'aujourd'hui : le temps de la
  visite, jusqu'au prochain import.
- `outils/simuler-journee.cjs` joue un fichier daté d'un seul jour comme une
  journée (`journee.date` le dit) ; daté sur plusieurs jours, il le refuse et
  renvoie à `outils/simuler-periode.cjs`.

Vérifications : `tests/programme-date.test.cjs` (les formats de date ; un
programme fictif de 3 jours lu de même en CSV, en feuille unique et en Départs /
Retours ; exporté puis réimporté, identique ; sans colonne date, comme avant ;
lignes datées et non datées mêlées, date illisible ou doublon d'un même jour :
refusés, la ligne nommée ; le rapport de la période et le jour sans vol ; l'outil
d'une journée) ; `tests/programme-date-browser.cjs` (le modèle daté, le rapport
d'import, le refus, l'export).

### Le calcul de la période

`moteur/periode.js`, sans navigateur, que l'outil et la page appellent tous
les deux. La période va du premier au dernier jour du programme ; chaque jour
se joue dans l'ordre, avec les mêmes réglages et ses seuls vols (un jour sans
vol aussi : il est joué, et ce qui reste passe). Chaque journée se calcule
exactement comme une journée seule (`moteur/journee.js`), avec ce que la veille
lui laisse :

- **le sale non lavé** : le `saleFinal` du jour devient le `saleInitial` du
  lendemain ; le premier jour part du sale de la veille saisi ;
- **le matériel propre restant**, si la boucle du matériel est active : le
  stock propre de fin de journée (`materiel.restePropre`) devient le stock
  initial du lendemain ;
- **avec la source de retours « J+1 »** : le sale du jour J vient des départs
  réels de J−1 (leur heure + 24 h + le délai), et non plus des départs de J ;
  le premier jour garde la règle d'aujourd'hui. Le moteur reçoit ces départs
  par `departsVeille` (l'outil d'une journée, par l'option `volsVeille`) ;
  sans eux, rien ne change.
- **avec un handling 24 h/24** (correction 11) : un départ de la veille ne
  revient en « J+1 » que si aucun handling 24 h/24 ne décharge son avion —
  la règle d'une journée seule (§ 3 : ces avions-là sortent de la règle des
  retours), appliquée à la veille. Le moteur juge chaque départ de la veille
  d'après lui-même : un handling 24 h/24 charge sa compagnie, et le vol a une
  ETA ou sa compagnie une escale. Son sale est alors revenu au déchargement ;
  il ne revient pas une seconde fois. Une compagnie sans déchargement (ni
  escale ni ETA, ou hors de la liste du handling 24 h/24) garde la règle
  « J+1 » : son sale vient de ses départs réels de la veille. Jugé d'après les
  identifiants du jour, un numéro de vol qui changeait d'un jour à l'autre
  (fréquent en long-courrier) revenait une seconde fois : 18 à 69 vols lavés
  de trop par jour sur 61 journées réelles. Sans handling 24 h/24, rien ne
  change.

**Rien d'autre ne passe pour l'instant** : les lots non finis, les retards,
les préparations d'avance. Ils se comptent dans le bilan du jour où ils
manquent.

Une journée de la période rend, champ par champ, ce que rend
`outils/simuler-journee.cjs` pour ses vols avec le même `saleInitial` (et, si
la boucle est active, le même stock initial ; en « J+1 », les vols de la
veille) : chaque journée porte ces options (`entree`, et `options` dans le
JSON de l'outil), de quoi la rejouer seule. Le calcul est déterministe : moins
de 15 ms par journée fictive de 50 vols sous Node (`tests/periode.test.cjs`
vérifie moins d'une seconde).

### L'outil

```sh
node outils/simuler-periode.cjs sauvegarde.json vols-dates.csv|vols-dates.xlsx [options.json] > periode.json
node outils/simuler-periode.cjs sauvegarde.json vols-dates.csv --sans-detail > periode-legere.json
node outils/simuler-periode.cjs sauvegarde.json vols-dates.csv --sans-detail --xlsx periode.xlsx > periode-legere.json
node outils/simuler-periode.cjs sauvegarde.json vols-dates.csv --sans-enchainer > periode-sans-la-regle.json
node outils/simuler-periode.cjs sauvegarde.json [options.json] > periode.json    # les vols de la sauvegarde
```

Sans fichier de vols (évolution 30 c), l'outil prend ceux que la sauvegarde
porte, et rend le résultat qu'il rend avec la sauvegarde et le fichier des
mêmes vols, champ par champ (`periode.vols` : le nom du fichier importé).
Sans l'un ni l'autre : « Période non jouée : vols : la sauvegarde ne porte pas
de vols, et aucun fichier de vols n'est donné. », code 1 (§ 1).

Les mêmes options que `outils/simuler-journee.cjs` (§ 1), sauf `volsVeille`
(la période trouve elle-même les vols de la veille). Le JSON rend :

| Champ | Sens |
| --- | --- |
| `periode` | `debut`, `fin`, `jours` (les journées de vols), `joursSansVol`, `joursIncomplets` (les jours de travail), `options`, `sauvegarde` et `vols` (les noms des fichiers) |
| `bilan` | Le bilan par jour de travail, par mois et sur la période (ci-dessous) |
| `journees` | Chaque journée de vols : `date`, `departs`, `retours`, `options` (celles qui la rejouent seule par `simuler-journee`, au champ près : le sale de la veille, le stock initial, les vols de la veille en « J+1 ») et son `resultat` complet |

`--sans-detail` omet `journees`, pour un fichier léger. `--xlsx periode.xlsx`
écrit aussi le classeur de la période, le même que la page (ci-dessous). Un jour sans vol au
milieu est signalé sur la sortie d'erreur, sans bloquer, ainsi que le temps de
calcul ; un programme sans date est refusé (une journée :
`simuler-journee`). Deux lancers donnent le même fichier.

`--sans-enchainer` (évolution 31) coupe la règle d'enchaînement à chaque
journée de la période : l'outil rend la période d'avant la règle, octet pour
octet. La sortie ne change pas de forme et ne note pas l'option ; l'outil la
dit sur la sortie d'erreur.

### Le bilan par jour de travail

Chaque équipe d'une journée de vols compte **au jour des vols + son `jour`** :
la cuisine à J−2 des vols du 12 travaille le 10. Une plonge de nuit compte le
jour où elle commence, comme aujourd'hui. Pour chaque jour de travail, par
service, par équipe et par compagnie :

| Mesure | Sens |
| --- | --- |
| `personnes` | L'effectif de l'équipe ce jour-là |
| `besoin` | Le besoin exact : homme-minutes ÷ poste ÷ rendement pour une équipe à effectif calculé, ses personnes sinon (non arrondi) |
| `hommeMinutes` | Le travail fait : la somme des homme-minutes de ses lots |
| `heuresSup` | Les heures sup en minutes × personnes : `heuresSupPersonnes` + `renfortsHeuresSup` |
| `renfortsPretes`, `renfortsRecus` | Les minutes de renfort prêtées et reçues (§ 5) |
| `lots`, `lotsEnRetard` | Ses lots, et ceux finis après leur échéance |
| `commandesEnRetard`, `retardMax` | Les commandes finies après leur échéance (une fois par service), et le retard le plus long |
| `volsCharges`, `volsEnRetard`, `chauffeursCamion`, `chauffeursVL`, `borneBasse`, `heuresSupChauffeurs` | Le handling : vols chargés, en retard, chauffeurs du plan par type de véhicule, borne basse, heures sup des chauffeurs (§ 3, § 4) |
| `volsLaves`, `nuits`, `saleSoir` | La plonge : vols lavés ; la nuit ouverte ou non (§ 6) ; le sale qui reste le soir |
| `encadrement` | L'encadrement saisi du service, une fois par jour |
| `charge`, `personnesService`, `surplusArrondi`, `chargeEncadrement` | La charge de l'équipe ou du service en ETP, ⌈charge⌉ au service, personnes − ⌈charge⌉, l'encadrement à part (évolution 11 a, § 10) |

**Par compagnie** (par service) : commandes, vols, passagers, homme-minutes et
retard max. Un lot de plusieurs compagnies se répartit **au prorata des minutes
du barème × vols** de chacune.

**Un jour de travail est « incomplet »** quand une de ses journées de vols
manque : avant le premier jour de vols (la cuisine à J−2 des premiers vols),
et en fin de période (les derniers jours n'ont pas leurs vols de J+1 et J+2).
Il est montré, marqué (`complet: false`, `manque` : les journées absentes), et
**sort des totaux et des moyennes**. Totaux et moyennes par mois et sur la
période, sur les jours complets seulement : les mesures s'additionnent (la
moyenne : le total ÷ les jours complets), sauf `retardMax`, le plus haut (la
moyenne : celle des retards max de chaque jour).

Vérifications : `tests/periode.test.cjs` (une période d'un jour = la journée
d'aujourd'hui ; chaque journée d'une période de 3 jours = l'outil d'une
journée avec ce que la veille lui laisse ; un vol non lavé le jour 1 lavé le
jour 2, le stock propre au lendemain ; « J+1 » ; un jour sans vol au milieu ;
le jour de travail de chaque équipe, les jours incomplets, la somme des
homme-minutes ; les mesures ; le prorata d'un lot de deux compagnies ; pas à
pas, le déterminisme et le temps de calcul ; une journée rejouée d'après son
entrée, décalage compris, comme la page la montre) ; `tests/simuler-periode.test.cjs`
(l'outil : le JSON, chaque journée rejouée seule par `simuler-journee` avec ses
`options`, `--sans-detail`, le classeur daté, le déterminisme, les refus) ;
`tests/periode-handling24.test.cjs` (correction 11, deux jours fictifs en
handling 24 h/24 : des numéros de vol qui changent, aucun retour « J+1 » le
jour 2, identique champ par champ à `simuler-journee` avec le sale du jour 1 ;
une compagnie sans escale, hors de la liste du handling, ou avec une ETA ; un
vol sous le même numéro les deux jours, un seul déchargement par jour ; sans
handling 24 h/24, rien ne change).

### La page

**Sans programme daté, rien de nouveau ne se montre** : ni bandeau, ni page
Période ; la journée se calcule comme aujourd'hui.

Avec un programme daté :

- **Un bandeau en tête de chaque page** : la journée de vols affichée (un
  sélecteur, ‹ et ›, chaque jour avec ses départs et retours), où en est la
  période, et « Simuler la période ». Les vues d'une journée (Synthèse, plan
  rejoué, planning, commandes, vols, stocks…) montrent **la journée choisie**,
  la première à l'import. « Programme des vols » le rappelle
  (« journée du 02/11/2026 »).
- **« Simuler la période »** joue les journées une à une, en rendant la main
  entre deux : la page reste vivante, la progression se lit (« Journée 12 sur
  61 ») et **Annuler** arrête le calcul (la période d'avant, s'il y en avait
  une, reste).
- **La période ne se recalcule pas à chaque frappe.** Un réglage modifié (une
  équipe, le barème, les liens, le plan, le délai de chargement, le
  décalage) ou d'autres vols importés la marquent **« à relancer »** ; le
  bouton devient « Relancer la période ». Revenir au même délai ou au même
  décalage la rend de nouveau à jour ; une modification annulée compte comme
  une modification (on relance).
- **Le sale de la veille** : tant que la période est calculée et à jour, la
  journée affichée part de ce que la veille lui laisse dans la période (son
  sale, son stock propre, ses départs de la veille en « J+1 ») — c'est, au
  champ près, la journée de la période (`OrlyPeriode.jouerAvecEntree`). Sinon
  (pas calculée, à relancer, ou le premier jour), elle part du sale de la
  veille saisi, comme aujourd'hui.
- **Résultats › Période** : le tableau jour de travail × service, une mesure
  à la fois (personnes, besoin exact, charge, personnes du service, surplus
  d'arrondi, heures sup en heures × personnes, commandes en retard, retard
  max, homme-heures), avec le total du jour ; les
  totaux et les moyennes par jour de chaque mois et de la période ; les jours
  incomplets marqués « incomplet », hors des totaux. Depuis l'évolution 15 (d) :
  la colonne **« Unité »** (le total des services, chaque jour ; pour le pic
  au travail et l'occupation, tous les services réunis), une **courbe** de
  l'unité jour par jour au-dessus du tableau (et le réel s'il est importé,
  pour une mesure qui se compare à des ETP par jour), la première colonne qui reste quand le
  tableau défile sur le côté (une ombre, un fondu et une phrase le disent) ;
  pour une mesure en personnes, la **moyenne par jour seule** (des personnes
  de jours différents ne s'additionnent pas), le total restant pour les
  heures ; un seul bloc de totaux quand les jours complets tiennent dans un
  mois ; les jours complets comptés d'abord (« 14 jours complets, 6
  incomplets »), l'incomplet expliqué en une phrase ; une durée s'écrit
  « 45 min » ou « 2 h 05 », des homme-heures en heures entières. **Un clic sur un jour**
  ouvre sa journée de vols (la Synthèse ; un jour de travail avant la période,
  la première journée) ; **▸ déplie son détail** par équipe (service, jour
  des vols, personnes, besoin exact, charge, homme-heures, heures sup, lots en
  retard, retard max) et par compagnie (commandes, vols, passagers,
  homme-heures, retard max).
- **La comparaison A/B reste à la journée** : elle compare deux essais de la
  journée affichée.

La période calculée vit le temps de la visite, comme le programme daté : elle
ne s'enregistre pas dans le navigateur.

Vérifications : `tests/periode-browser.cjs` (une unité fictive, un programme
fictif de vingt jours sur deux mois : sans date, rien de nouveau ; le
sélecteur ; le calcul par étapes et Annuler ; le bilan de la page = celui du
moteur ; la journée affichée = celle de la période, puis, à relancer, celle du
sale saisi ; la page Période : jours incomplets, totaux et moyennes par mois,
clic sur un jour, détail déplié ; de nouveau sans date, la page s'en va) ;
`tests/onglets.test.cjs` (la page Période ne se montre qu'avec un programme
daté).

### L'export de la période

Quand une période a été simulée et qu'elle est à jour, **« Exporter les
résultats »** propose « La période, en Excel » ; « La journée affichée, en
JSON » reste (à relancer, le choix de la période attend le nouveau calcul ;
sans période, le bouton exporte la journée, comme avant). La page Période a
aussi « Exporter la période (Excel) ». L'outil écrit le même classeur avec
`--xlsx` : **un seul code d'écriture** (`echanges.js`, `periodeVersClasseur` ;
`tableur.js` pour le fichier).

Huit feuilles — Lisez-moi (la période, la sauvegarde, les réglages, la date du
calcul, les définitions, l'avertissement de prototype), Période, Équipes,
Compagnies, Lots, Vols, Plonge, Jours —, décrites colonne par colonne dans
`FORMATS_EXCEL.md`, § 4. Les jours et les heures sont de vraies dates Excel,
la veille comprise ; chaque feuille a sa ligne d'en-tête, des filtres et ses
premières colonnes figées.

Vérifications : `tests/periode-export.test.cjs` (les feuilles et leurs
colonnes ; le Lisez-moi ; des dates Excel, la veille d'une équipe à J−1
comprise ; les lignes = celles du bilan et de chaque journée ; relu par
`tableur.js`, filtres et volets figés, le même fichier pour les mêmes
données ; deux mois fictifs de 50 vols par jour écrits en moins de
5 secondes) ; `tests/simuler-periode.test.cjs` (`--xlsx` : le classeur de la
page, le même JSON) ; `tests/periode-browser.cjs` (le choix d'« Exporter les
résultats », l'export de la page = celui de l'outil pour la sauvegarde de la
page, la journée en JSON ; à relancer, le choix attend ; sans date, la
journée comme avant).

## 10. Le calage sur le réel, version 1

Le banc compare la simulation aux heures pointées. Pour que l'écart dise
quelque chose, le calcul doit d'abord rendre le **besoin exact** de chaque
équipe, sans personne de trop ni personne d'oubliée : une équipe sans aucun
vol n'a personne (correction 10, § 1), et l'équipe d'un robot suit les vols
comme les autres (ci-dessous).

### L'équipe d'un robot calculée d'après son barème (évolution 9)

Un robot va à son débit : sa ligne fait ses plateaux ÷ débit, avec au moins
son minimum pour tourner. Mais le travail autour de la ligne — le chargement,
le montage, le runner — se budgète par vol, comme ailleurs. Il se chiffre au
barème **propre** d'un **service de robots** : une annexe où ne travaillent
que des robots, comme le Robot que la page pose sous le Montage
(`moteur/journee.js`, `servicesDeRobots`, passe ces services au moteur dans
`servicesRobot` ; absent quand il n'y en a pas). Dans un service de robots à
effectif calculé :

- **avec des heures par vol à son barème propre** pour ses commandes,
  l'équipe du robot prend ses personnes avec la formule d'une équipe à la
  main : minutes par vol × vols de chaque commande ÷ minutes du poste ÷
  rendement, arrondi au-dessus, et **au moins `personnesMin`** (1 par défaut)
  dès qu'elle a du travail. Le résultat va dans `effectifs` (`personnes`,
  `saisi`, `hommeMinutes`, `poste`, `rendement`), et la journée se joue avec
  cet effectif : calculé, le robot n'est jamais « à l'arrêt, pas assez de
  monde » (`robot-arret` disparaît) ;
- **sans heures par vol pour ses commandes**, il garde son effectif saisi,
  comme avant. Le barème **repris** du service dont il dépend ne compte jamais :
  sous le Montage, le Robot en reprend les minutes, qui sont celles du travail
  à la main, pas les siennes (`baremeRepris`, les services d'un robot dont le
  barème est repris ; absent quand il n'y en a pas) ;
- **hors d'un service de robots** — un service du plan de base (le Montage,
  la Prépa), une annexe partagée avec des équipes à la main ou hors tunnel —,
  les minutes du barème sont celles du travail à la main : le robot garde son
  effectif saisi, comme avant, sauf s'il demande « Calculé d'après le
  barème » ;
- **sa compagnie ne vole pas ce jour-là** (sa commande écartée de la journée) :
  0 personne si le barème a des minutes pour elle, comme une équipe à la main
  (correction 10) ; son effectif saisi sinon ;
- à effectif **« Constant (saisi) »** (le choix « Effectif » de sa fiche), ou
  dans un service constant ou à effectif imposé, son effectif saisi ;
- **sans vol ce jour-là** (une commande ajoutée à la main), 0 personne et sa
  commande en temps nul (correction 10), renforts actifs ou non : calculée à
  0 personne sans travail, une équipe — robot ou à la main — n'attend pas de
  renfort ;
- chaque journée part de son **effectif saisi** (`personnesSaisies`) : la
  valeur qu'un autre jour a calculée ne vaut pas saisie ;
- **sa ligne va toujours à son débit** : des personnes en plus ne
  l'accélèrent pas, la durée de ses lots ne change pas.

Dans la page :

- **Barème** : les heures par vol du service de robots se saisissent comme
  les autres — une valeur par classe, ou par compagnie × classe. Le classeur
  « Barème » (Exporter, Importer) lui donne ses lignes dès que son effectif
  peut se calculer ;
- **sa fiche** : « Effectif » propose « Comme le service » (« calculé s'il a des
  heures par vol au barème » dans un service de robots, « saisi » ailleurs),
  « Calculé d'après le barème » et « Constant (saisi) » ; calculé,
  « Personnes » se lit (« calculé · homme-minutes ÷ poste ») et l'effectif saisi
  est gardé, il revient au « Constant (saisi) » ;
- **Heures de travail** : un robot calculé montre ses heures par vol, comme
  une équipe à la main ; sans calcul, son débit par commande, comme avant (le
  débit par commande se règle aussi dans sa fiche).

Vérifications :

- `tests/robot-calcule.test.cjs` : 300 min par vol × 4 vols, ⌈1 200 ÷ 420⌉ =
  3 personnes ; 2 vols, 2 ; sans minutes au barème ou à effectif fixe, son
  effectif saisi ; au moins `personnesMin`, sans `robot-arret` ; la durée de la
  ligne inchangée ; sans vol (correction 10), 0 personne et rien d'impossible,
  renforts actifs compris (le robot, l'équipe à la main) ; sa compagnie qui ne
  vole pas ; saisi sous son minimum sans minutes, à l'arrêt comme avant ; la
  relecture des équipes ; la journée part de l'effectif saisi ; le récap en
  heures par vol ; le barème repris du service dont il dépend ne compte pas,
  son barème propre oui, dans un service de robots ; hors d'un service de
  robots, seulement s'il le demande, et sans rien demander le résultat d'avant,
  champ par champ ; les journées enregistrées inchangées ;
- `tests/effectif-calcule.test.cjs`, `tests/seuils-browser.cjs` : un robot
  dans un service du plan de base garde son effectif saisi, comme avant ;
- `tests/robot-calcule-browser.cjs` : le Robot sous le Montage garde son
  effectif saisi et son débit au récap ; 1 h par vol saisie dans Barème, il se
  calcule (au moins son minimum), « calculé » dans sa fiche, ses heures par vol
  au récap, la ligne à la même durée ; « Constant (saisi) » rend ses
  5 personnes ; le classeur du barème lui donne ses lignes ; après
  rechargement, le même calcul ; ses heures par vol retirées, ses
  5 personnes reviennent, dans la journée affichée aussi.

### L'effectif calculé d'un robot ne dépasse pas ses postes de travail (évolution 21 b)

Autour d'une ligne de robot, il y a toujours entre un minimum et un maximum
de personnes, quel que soit le nombre de vols. L'effectif d'une équipe de
robot se calculait au barème, avec un minimum (`personnesMin`) mais sans
maximum : les jours chargés, le calcul mettait autour de la ligne plus de
personnes qu'elle n'a de postes, alors que des personnes en plus ne
l'accélèrent pas.

- **Le réglage « Postes de travail »** d'une équipe (`personnesMax`), qui ne
  limitait que ses renforts, plafonne aussi l'effectif **calculé** d'une
  équipe de robot : de son minimum à ce maximum. Vide : pas de plafond, comme
  avant. Plafonné, l'effectif le dit (`effectifs[équipe].plafond`).
- **La durée de la ligne ne change pas** : elle va à son débit.
- **Dans la fiche** d'une équipe de robot, le champ est toujours visible, à
  côté du minimum : « au plus, renforts compris ». Un maximum sous le minimum
  est refusé, sous le champ, et le minimum ne passe pas au-dessus du maximum.
  Venu d'un fichier d'avant, un maximum sous le minimum ne s'applique pas :
  le minimum l'emporte, la journée se joue, et un avis « à corriger » le dit.
- **Le besoin du service, les indicateurs de charge et les classeurs** lisent
  l'effectif plafonné.
- **Ne changent pas** : un robot dont l'effectif est saisi, les équipes à la
  main, un calcul qui n'atteint pas le maximum.

**Ce que le plafond change aux mesures passées du robot.** Seules bougent les
journées où l'effectif calculé d'une équipe de robot dépassait ses postes de
travail. Le réglage existait déjà : une équipe de robot qui avait des postes
de travail pour ses renforts est plafonnée dès cette version, sans rien
régler. Ces jours-là :

- **Le besoin** de l'équipe et celui de son service baissent jusqu'au
  maximum ; les présents, la charge en ETP et l'arrondi au service suivent.
- **La fin des équipes et les dépassements en durée** ne changent pas : la
  ligne tourne le même temps. Ce qui se compte en personnes × durée baisse
  avec le nombre de personnes : les heures sup, les minutes au travail, la
  présence. L'occupation, leur rapport, ne change pas.
- **La comparaison au réel** du service du robot, et une politique d'effectif
  gardée avant cette version, sont à refaire : le simulé a changé.

Vérifications : `tests/robot-plafond.test.cjs` (une journée fictive calculée
à la main : un calcul au-dessus du maximum donne le maximum, la durée de la
ligne ne change pas ; sous le maximum, et au maximum, le calcul d'avant,
champ par champ ; sans maximum, l'empreinte du résultat d'avant ; un maximum
sous le minimum : non appliqué, un avis « à corriger », la journée se joue ;
le robot saisi et les équipes à la main ; le besoin, les indicateurs de
charge et les réponses ; la sauvegarde, la restauration, l'export et l'import
Excel) ; `tests/robot-plafond-browser.cjs` (le champ toujours visible à côté
du minimum, avec ses deux effets ; les deux refus ; « au plus n postes » ;
l'annulation).

### La charge de chaque équipe, et l'arrondi au service (évolution 11 a)

Le besoin exact d'une équipe calculée (homme-minutes ÷ poste ÷ rendement) n'est
pas un nombre de personnes : arrondi équipe par équipe, puis additionné, il
compte plus de monde qu'un service n'en emploie. La période donne donc, en ETP
et sans arrondi, la **charge** de chaque équipe, puis l'arrondit **une fois,
au service** :

- la **charge** d'une équipe (`charge`, dans chaque équipe de chaque journée et
  dans le détail par équipe du bilan) :
  - une équipe à effectif calculé — à la main, hors tunnel, robot de
    l'évolution 9 — : son besoin exact (`besoin`) ;
  - un robot ou une plonge à effectif saisi : les homme-minutes de ses lots ÷
    les minutes de son poste (pendant un lot, l'équipe du robot ; à la plonge,
    les personnes du tunnel qui lave, ou celles des tunnels qui tournent ; un
    lot que la fin du poste interrompt compte ce qui en a été fait, un vol
    jamais lavé rien) ;
  - toute autre équipe : personnes × sa présence ÷ la présence du réglage
    général (3 personnes 6 h, une présence générale de 8 h : 2,25 ; sans fin de
    poste, ses personnes). De même pour une mise à disposition. Un handling
    dont le plan calcule les chauffeurs (§ 4) a 0 personne : ses chauffeurs
    se lisent dans `chauffeursCamion` et `chauffeursVL`, pas dans sa charge ;
- par service et jour de travail : `charge`, la somme de ses équipes ;
  `personnesService` = ⌈`charge`⌉ ; `surplusArrondi` = `personnes` −
  `personnesService` : ce que coûte l'arrondi équipe par équipe, avec le
  sous-emploi d'un effectif saisi (une plonge de 5 personnes pour 1 ETP de
  travail) ; il est négatif quand des présences dépassent la présence
  générale (un poste de 9 h compte plus d'un ETP) ;
- l'**encadrement** saisi d'un service a sa charge à part,
  `chargeEncadrement` (à la présence du réglage général : ses personnes) ; il
  n'entre ni dans `charge` ni dans `personnesService` ;
- le total du jour, les totaux et les moyennes par mois et sur la période les
  additionnent, comme les autres mesures.

`personnes`, `besoin`, les autres mesures et la simulation ne changent pas :
seuls ces champs s'ajoutent. La page Période les propose dans « Mesure »
(« Charge (ETP) », « Personnes du service (⌈charge⌉) », « Surplus d'arrondi
(pers.) ») et dans le détail par équipe ; le JSON de l'outil les a dans
`bilan` (chaque jour de travail, ses services et ses équipes, les totaux et
les moyennes) ; le classeur de la période les a dans les feuilles Période et
Équipes (`FORMATS_EXCEL.md` § 4).

Vérifications :

- `tests/charge-periode.test.cjs` : 2,3 + 1,4 ETP, 3 + 2 = 5 personnes, 4 au
  service, 1 de surplus ; un robot saisi à 6 personnes, sa ligne 210 minutes
  sur 420 : 3 ETP ; un robot saturé, son lot interrompu compté pour ce qui
  en a été fait ; les plonges (par vol, au débit) : homme-minutes ÷ poste ;
  une équipe constante : ses personnes, 2,25 pour 3 personnes 6 h ; une mise à
  disposition ; l'encadrement à part, chaque jour et dans les totaux ; les
  totaux et les moyennes ; les valeurs du classeur ; la
  non-régression des autres mesures (`tests/periode-bilan.attendu.json`,
  relevé avant ces champs sur les unités fictives) ; le classeur ;
- `tests/periode-browser.cjs` : la vue Période montre, par service et par
  jour, ⌈charge⌉, le surplus et la charge ; le détail, la charge de chaque
  équipe.

### Le réel : import, correspondance, comparaison (évolution 11 b)

La période simulée se compare aux heures réelles, rôle par rôle. Le calcul est
dans `moteur/reel.js`, sans navigateur : la page (Résultats › Période, « Réel
et calage ») et l'outil l'appellent.

**Le fichier « Réel par jour »** (un CSV, ou la feuille « Réel » d'un
classeur ; format dans `FORMATS_EXCEL.md` § 5) : une ligne par jour et par
rôle, ses heures de titulaires et d'intérim, hors heures supp, et ses heures
supp (facultatives). Avec une colonne `service`, le rôle devient « service /
rôle ». Un fichier mal formé (une colonne manquante, une date, des heures ou
un rôle illisibles, un « | » dans un rôle) est **refusé entier**, en nommant la
ligne ; de même un classeur dont les heures sont au format heure d'Excel
(7:30 y arrive en 0,3125 : des heures 24 fois trop petites).

**Rien d'autre ne bloque.** Une anomalie écarte sa seule cellule, avec sa
raison :

- des heures négatives (de titulaires, d'intérim ou supp) : cette catégorie
  de la cellule ;
- un jour × rôle en double : la cellule.

**Une cellule absente n'est pas un zéro** (correction 12). Une cellule jour ×
rôle sans ligne dans le fichier, ou écartée (entière, ou l'une de ses heures),
n'a pas de réel ; une ligne présente avec 0 h reste un vrai zéro. Un jour où
l'un des rôles d'une ligne de la correspondance n'a pas de réel n'en a pas
pour cette ligne : il sort de sa comparaison et de son calage, et va dans
`joursSansReel`, avec sa raison (« rôle X sans ligne ce jour-là »,
« cellule écartée (X) : en double (lignes 3, 4) »).

**Une case vide n'est pas un zéro** (correction 13), sauf pour l'une des deux
catégories de présence. Des heures supp vides sont inconnues : ce jour-là
sort de la comparaison des heures supp de la ligne (le nombre de jours de
chaque mois le dit), pas de ses ETP. Titulaires et intérim vides tous les deux
(ou `heures` vide, seule colonne) : la cellule n'a pas de réel, comme une
ligne absente (« rôle X : heures vides »), et la feuille « Réel » du classeur
le dit. Une seule des deux vide, l'autre remplie : la vide vaut 0. Une case à
0 reste un vrai zéro ; avec un réel sans case vide, rien ne change. Le détail :

- les heures supp d'une ligne aux heures vides ne comptent pas non plus, et la
  raison le dit (« heures vides (ses 3 h supp non comptées) ») ;
- un jour du fichier qui n'a que des heures vides compte parmi les jours du
  fichier : il se liste dans `joursSansReel` de chaque ligne et dans les jours
  retirés du total de l'unité ;
- une cellule réintégrée (en double) dont une ligne a ses heures supp vides a
  des heures supp inconnues ; ses ETP s'additionnent ;
- un jour écarté par vous reste écarté : sa cellule vide n'est pas « sans
  réel », et la feuille Réel la marque « jour écarté par vous (heures
  vides) » ;
- le signal « heures supp à zéro tout le mois » ne compte que les jours
  renseignés, et dit combien sont vides ;
- la page montre les cellules aux heures vides avec les anomalies, et le
  nombre de jours des heures supp quand il diffère de celui des ETP.

Deux cas se **signalent sans rien écarter** — à vous de décider : une
catégorie à zéro tout un mois, présente les autres mois ; un rôle absent un
ou plusieurs jours alors qu'il est présent d'autres jours, ses jours
d'absence regroupés en périodes (« absent du 01/08 au 30/08 (30 jours) » :
des jours qui se suivent dans le fichier). L'absence suffit déjà à retirer
ces jours des lignes qui ont ce rôle. Un rôle d'une ligne de la
correspondance que le fichier n'a pas du tout se signale aussi, dans la
comparaison (« rôle X de la ligne « Y » absent du fichier : la ligne n'a aucun
jour avec du réel, ni le total de l'unité »). Vous pouvez réintégrer une cellule écartée (en
double : ses lignes s'additionnent), écarter une cellule ou des jours, et les
rétablir. Ces décisions sont des clés (jour, rôle), sans heures.

**La correspondance** range les rôles en lignes. Chaque ligne a un nom, un ou
plusieurs rôles (leurs ETP s'additionnent ; un rôle n'appartient qu'à une
ligne) et ce qu'elle couvre — une seule chose, qu'aucune autre ligne ne
couvre (son simulé compterait deux fois dans le total de l'unité) :

| Couvre | Le simulé de la ligne, un jour de travail |
|---|---|
| des services | la charge de leurs équipes (évolution 11 a), en ETP |
| l'encadrement saisi d'un service | sa charge d'encadrement (`chargeEncadrement`) |
| les chauffeurs camion ou VL | les chauffeurs du plan du handling |
| hors simulation | 0 |

Un ETP, c'est `heures_titulaires ÷ base des titulaires + heures_interim ÷
base de l'intérim` ; les bases sont de 7 h et 7 h par défaut (le moteur, et
un fichier de correspondance sans bases), et se règlent pour un rôle. Dans la
page, quand rien n'est encore réglé, la correspondance propose 7,5 h par ETP
titulaire et 7 h par ETP intérimaire (évolution 15 d), sans l'enregistrer ;
un réglage enregistré garde ses bases. La correspondance s'importe et s'exporte en JSON pour l'outil
(`FORMATS_EXCEL.md` § 5).

**La comparaison** se fait sur les jours de travail **complets** de la
période qui ont du réel (un jour incomplet, ou sans réel, en sort) :

- par ligne et par jour : le réel, le simulé et l'écart (simulé − réel) ; un
  jour où l'un des rôles de la ligne n'a pas de réel n'y compte pas, et se
  liste dans `joursSansReel`, avec sa raison ;
- par ligne, par mois et sur la période : l'erreur moyenne absolue (MAE), le
  biais (l'écart moyen) et la corrélation (de Pearson) ;
- pour toute l'unité (toutes les lignes, hors simulation comprise) : l'erreur
  et le biais du total de chaque jour, les seuls jours où chaque ligne a son
  réel (sans ligne, pas de total) ; les jours retirés du total se listent
  (`unite.joursRetires` : le jour, les lignes qui manquent) ;
- avec la colonne `heures_supp` : par ligne et par mois, les heures supp
  réelles et simulées (celles des services couverts ; des chauffeurs, au
  prorata camion / VL), pour décrire, pas pour caler.

Les rôles sans ligne sont listés, et ne comptent pas.

**L'outil** :

```
node outils/caler-periode.cjs periode.json reel.csv|reel.xlsx correspondance.json [--xlsx calage.xlsx] > calage.json
```

`periode.json` est la sortie de `simuler-periode`, avec ou sans
`--sans-detail`. Le JSON rend `{ calage, comparaison, rapport }` (`rapport` :
le calage de chaque ligne, ci-dessous) ; les cellules
écartées, les cas à vérifier et les rôles sans ligne s'écrivent aussi sur la
sortie d'erreur. `--xlsx` écrit le classeur de la page : Lisez-moi, Réel (le
réel tel que lu, chaque cellule comptée, écartée ou sans ligne), Comparaison,
Calage (le rapport du calage, ci-dessous).

`--sans-enchainer` (évolution 31) ne vaut que pour ce que l'outil rejoue : le
calage du travail (`--travail`, plus bas). Sans `--travail`, il ne rejoue
rien, et le dit sur la sortie d'erreur. La période qu'il lit a été jouée par
`simuler-periode`, avec ou sans la même option : il faut la même des deux
côtés.

**Une période ou une journée jouée avant la règle d'enchaînement** (un calage
déjà relevé, une comparaison au réel) ne se compare à une nouvelle que
rejouée, ou avec `--sans-enchainer`. Une période jouée entre le 01/12 et le
02/12, avec la première condition de la règle (une commande déjà en retard
n'y était pas protégée), se rejoue : aucune option ne la rend.

**Dans la page**, sous le tableau de la période : « Importer le réel »,
« Modèle CSV » (un réel fictif de trois jours et deux rôles), la
correspondance (une ligne depuis un rôle sans ligne, ce qu'elle couvre, les
bases, l'import et l'export en JSON), les anomalies (réintégrer, écarter,
rétablir), puis la comparaison par ligne et par mois (les heures supp de
chaque mois ; jour par jour, le réel, le simulé et l'écart, et « Écarter ce
jour ») et son classeur. Tout se fait au clavier, le focus reste sur le
geste. Les
heures réelles restent en mémoire, le temps de la page ; la sauvegarde (la
partie « calage sur le réel », `ory-calage-v1`, dans « Tout sauvegarder »)
ne garde que la correspondance et les décisions (et, depuis l'évolution 11 d,
la politique d'effectif et les facteurs appliqués au barème : des modèles et
des minutes, pas une heure réelle).

Vérifications :

- `tests/reel.test.cjs` : le fichier (heures décimales ou HH:MM, en-têtes
  sans casse ni accents, une seule colonne « heures », le service devant le
  rôle) ; un fichier mal formé refusé, la ligne nommée ; des ETP, des écarts,
  des erreurs, des biais et une corrélation connus ; une base par catégorie
  et par rôle ; une ligne de deux rôles, l'encadrement, les chauffeurs, les
  heures supp ; un jour incomplet écarté, les rôles sans ligne ; chaque
  anomalie écartée ou signalée avec sa raison, réintégrée ou écartée par
  l'utilisateur ; une cellule écartée entière qui fait sortir son jour de la
  ligne, jamais 0 h ; « hors » dans le total de l'unité, pas de total sans
  ligne ; les pièges (heures au format heure d'Excel, « heures » avec
  « heures_interim », un « | ») ; la correspondance (un rôle dans une ligne,
  une chose couverte par une ligne, des services connus, une base partielle,
  un rôle nommé comme une propriété) ; un signal qui s'en va avec son jour ; la
  sauvegarde sans aucune heure ; le modèle CSV ;
- `tests/caler-periode.test.cjs` : l'outil, la même comparaison que le
  module, avec ou sans `--sans-detail`, les décisions de la correspondance,
  un réel en classeur, `--xlsx`, les erreurs ;
- `tests/calage-browser.cjs` : le parcours dans la page avec des fichiers
  fictifs — un nom de rôle en HTML affiché en texte, un refus qui se lit, le
  focus, un jour écarté puis rétabli, « Tout sauvegarder ».

### Le calage : un modèle par ligne, validé hors échantillon (évolution 11 c)

« Caler » cherche, ligne par ligne, comment passer du simulé au réel, et ne
garde un modèle que s'il prédit mieux, sur des jours qu'il n'a pas appris, que
de simples références. Le calcul est dans `moteur/calage-periode.js`, sans
navigateur ; déterministe (deux passages donnent le même rapport), il tient en
moins de 2 secondes sous Node pour 60 jours et 20 lignes.

Une ligne se cale à partir de **20 jours utilisables** (sinon : « moins de
20 jours utilisables »).

- **Deux références** : « moteur » (réel = simulé) et « constante » (la
  moyenne des jours appris).
- **Trois candidats** (quatre de plus depuis l'évolution 17 a : « puissance »,
  « logarithme », « plancher », « plafond », plus bas), seulement pour une
  ligne simulée dont le simulé varie :
  - « × a » : a = Σ simulé × réel ÷ Σ simulé², borné à [0,5 ; 2] ;
  - « b + a × » : les moindres carrés, gardés seulement si a ∈ [0,5 ; 2] et
    b ≥ 0 ; sinon il se confond avec « × a », n'est pas candidat, et le
    rapport le dit (« se confond avec « × a » : moindres carrés hors bornes
    (a = 0,4 ; b = -2,1) ») ;
  - « × a × jour » : un facteur par jour de la semaine — la moyenne de
    réel ÷ (a × simulé) ce jour-là, ramenée à une moyenne de 1, puis
    rapprochée de moitié de 1.
- **La validation**, jamais sur des jours appris (l'erreur : l'écart absolu
  moyen, en ETP) : une **semaine ISO** laissée de côté, chacune à son tour ; et,
  s'il y a au moins deux mois de 14 jours, un **mois** laissé de côté. Avec un
  seul mois (moins de deux mois de 14 jours), les semaines seulement, et la
  ligne le dit (« un seul mois »).
- **Les règles**, toutes exigées :
  1. plus juste que les deux références, en moyenne sur les semaines laissées
     de côté et sur chaque mois laissé de côté ; un candidat qui ne s'apprend
     pas sur une part (aucun simulé les jours appris) est refusé (« non appris
     sur 1 part ») : il ne se compare pas sur moins de jours que les
     références ;
  2. stable : appris sans une semaine, chaque paramètre reste à ±15 % de sa
     valeur sur tous les jours (« × a » : a ; « b + a × » : a et le niveau
     b + a × simulé moyen ; « × a × jour » : a et chaque facteur du jour) ;
  3. a ∈ [0,5 ; 2] (avant la borne) et b ≥ 0 ;
  4. le test de Wilcoxon apparié (rangs signés, approximation normale,
     correction des ex aequo) des erreurs absolues de chaque jour, contre la
     meilleure référence de ce découpage — sur la validation par mois s'il y a
     deux mois, sinon par semaine : p bilatéral < 0,05 (depuis l'évolution
     17 a : 0,05 ÷ le nombre de candidats essayés sur la ligne), et le candidat
     meilleur (W+ au-dessus de sa moyenne), soit un test unilatéral à 2,5 %. La
     référence peut être la constante quand la règle 1 se juge aussi contre le
     moteur ; un p sous 0,001 s'écrit « p < 0,001 » ;
  5. placebo : le simulé mélangé entre les jours (graine fixe, 20 mélanges),
     la validation refaite ; le gain moyen sur la constante doit tomber au
     quart, au plus, du vrai gain.
- **Le choix** : parmi les candidats acceptés, le plus juste ; à 0,1 ETP près,
  le plus simple (« × a », puis « b + a × », puis « × a × jour »). Sans
  candidat accepté, la meilleure référence en validation. Une ligne hors
  simulation prend la constante. Depuis l'évolution 17 a, une forme plus
  riche doit d'abord battre le plus simple des candidats acceptés de plus de
  0,1 ETP (plus bas).
- **Le total de l'unité**, avant (le moteur) et après (les modèles retenus) :
  chaque ligne validée par mois quand elle en a deux, sinon par semaine ; avec
  une validation par mois, il se donne aussi en validation par semaines
  (`unite.semaines`, la rangée « après (modèles retenus), validation par
  semaines » de la feuille Calage) : avec deux mois, la validation par mois
  mêle l'effet du mois et celui du volume, les deux chiffres se lisent mieux
  ensemble (correction 12).
- **σ** : l'écart quadratique moyen des erreurs hors échantillon du modèle
  retenu ; la bande P10–P90 est la prédiction ± 1,2816 σ (`bande`, dans le
  rapport).

Le rapport, par ligne : le modèle retenu ; les paramètres de chaque modèle
sur tous les jours, et leur plage (min–max) sur tous les découpages, semaines
et mois (les facteurs du jour aussi) ; les erreurs des références, des
candidats et du modèle retenu, en moyenne et pour chaque semaine et chaque
mois laissés de côté (dans la page, le tableau « Erreur de chaque
découpage » ; dans la feuille, une rangée par découpage et par modèle) ; le verdict de chaque règle avec sa raison (« refusé : instable,
±23 % ») ; σ. Pour toute l'unité : l'erreur et le biais du total de chaque
jour, avant (le moteur) et après (les modèles retenus), hors échantillon ;
après, **σ du total** (correction 16) : la racine de la moyenne des carrés
des erreurs du total, hors échantillon, dans la même validation que lui (par
mois quand une ligne l'est, sinon par semaine ; `rapport.unite.apres.sigma`,
et `rapport.unite.semaines.apres.sigma` quand il y a les deux). Il se lit
dans la page (« Caler »), dans le JSON de l'outil (`rapport`) et dans la
feuille « Calage » du classeur (σ et la bande de la rangée « Toute l'unité,
après »).

Vérifications — `tests/calage-periode.test.cjs` : réel = 0,8 × simulé et un
peu de bruit, « × a » avec a = 0,80 à 2 % près ; un réel constant autour de
15, la constante ; un bruit sans lien avec le volume, refusé par le placebo ;
un fort effet du jour de la semaine, le même deux mois, « × a × jour », et
s'il s'inverse d'un mois à l'autre, refusé ; un vrai a = 3, refusé, hors
bornes, et « b + a × » qui se confond avec « × a » ; un seul mois, ou deux
dont un seul de 14 jours : des semaines seulement, et la ligne le dit ; un a qui
dérive d'une semaine à l'autre, refusé, instable ; un candidat qui ne
s'apprend pas sur une part, refusé ; le placebo du « × a » au quart du vrai
gain ; Wilcoxon sur un petit exemple calculé à la main (avec et sans ex aequo)
et la loi normale ; le total de l'unité avant, celui de la comparaison ; deux passages,
le même rapport ; 60 jours et 20 lignes en moins de 2 secondes.

### Se servir du calage : la politique d'effectif, ou le barème (évolution 11 d)

Un calage fait, deux usages, ligne par ligne.

**« Garder comme politique d'effectif »** (le choix par défaut, sous le
rapport du calage). La sauvegarde (`ory-calage-v1`, dans « Tout
sauvegarder ») garde alors, par ligne calée, le modèle retenu, ses
paramètres, σ et les services qu'elle couvre ; σ du total de l'unité,
mesuré par le calage (`sigmaUnite`) ; la date du calage, la période
apprise (du premier au dernier jour comparé), et l'empreinte de ce qu'il
suppose (les réglages du barème, les liens, les équipes avec leur effectif
saisi, les modes d'effectif, l'armement, l'encadrement, la correspondance).
Aucune heure réelle. Une politique relue est refusée entière si elle est mal
formée : un modèle inconnu, a hors de [0,5 ; 2], b ou une constante négatifs,
deux lignes du même nom, un σ (d'une ligne ou du total) qui n'est pas un
nombre fini, positif ou nul. Ensuite :

- **Le prévu calé** : pour chaque ligne de la correspondance, son modèle
  appliqué au simulé du jour, à côté du simulé, avec sa bande P10–P90
  (± 1,2816 σ) ; une ligne sans modèle gardé (pas calée, ou ajoutée depuis)
  compte son simulé, sans bande. Pour toute l'unité, la somme de toutes les
  lignes, sa bande à **σ du total mesuré** par le calage (`sigmaUnite`).
  Une politique gardée avant la correction 16 ne l'a pas : sa bande reste à
  σ = √Σσ², des écarts supposés indépendants d'une ligne à l'autre, et son
  prévu ne change pas. Or sur un mois jamais vu, ils ne le sont pas : un
  décalage commun au mois pousse plusieurs lignes dans le même sens, et
  √Σσ² donne une bande trop étroite (elle peut aussi être trop large, quand
  des lignes se compensent). Le prévu dit lequel il a pris
  (`sigmaUniteSource` : « mesuré » ou « lignes indépendantes »), et la page
  et le classeur le disent en une ligne, sous la bande du total ; refaire le
  calage le mesure. Le σ et la bande de chaque ligne ne changent pas. Sans
  aucune ligne calée (trop peu de jours), le total « après » est celui du
  moteur : σ mesuré est alors son erreur, et la bande du total n'est plus un
  point. Une ligne ajoutée après le calage entre dans le total à son simulé,
  sans bande ; σ mesuré n'a pas vu son erreur (comme √Σσ² avant). Dans la
  page Période, jour de travail par jour de travail ; dans
  la Synthèse de la journée (« Politique d'effectif »), pour la journée
  affichée — la charge de ses équipes, quel que soit leur jour, et
  l'encadrement saisi. Le facteur du jour de « × a × jour » y est celui du
  jour où les équipes de la ligne travaillent (les vols du mardi, une cuisine
  à J−1 : le lundi) ; sans date, ou quand les équipes d'une ligne travaillent
  des jours différents, le facteur moyen, 1, et la Synthèse le dit.
- **Un programme futur**, sans réel : le prévu calé est la prévision
  d'effectif. `node outils/simuler-periode.cjs` d'une sauvegarde qui a une
  politique rend `prevuCale` (`lignes` : par ligne et par jour de travail,
  `simule`, `prevu`, `p10`, `p90` ; `unite` ; `sigmaUnite`, `sigmaUniteSource`) à côté du bilan,
  qui ne change pas.
- **La feuille Période** du classeur (la page, et l'outil `--xlsx`) : pour
  chaque jour de travail, une rangée « Ligne : … » par ligne et une rangée
  « Toute l'unité (prévu calé) », et quatre colonnes de plus : `Simulé de la
  ligne (ETP)`, `Prévu calé (ETP)`, `P10 (ETP)`, `P90 (ETP)` ; le Lisez-moi
  dit la date du calage, la période apprise et, sous la ligne de la bande du
  total, d'où vient son σ. Le « à refaire » ne se lit
  que dans la page : avant d'exporter un prévu, vérifiez-y que le calage est
  à jour.
- **« À refaire »** : quand l'empreinte change (le barème, les équipes ou la
  correspondance ont bougé depuis le calage), la politique le dit, comme la
  période « à relancer ». Un nouveau « Caler », puis « Garder », la remplace.
  « Oublier la politique » la retire.

**« Appliquer au barème »**, seulement pour une ligne de services dont le
modèle gardé est « × a ». Les minutes au barème de ses services, toutes
compagnies × classes (un barème repris devient le leur), les minutes propres
de leurs cases, les minutes par vol de leurs équipes d'appui et celles de
leurs catégories (l'armement) sont multipliées par a — arrondies comme une
saisie : au centième de minute au barème, au dixième dans les cases et
l'armement. Une annexe qui reprenait le barème d'un de ces services garde
celui d'avant : le facteur ne vaut que pour la ligne. La période devient « à
relancer », le calage « à refaire » ; le prévu calé de la ligne passe à
a = 1 (le facteur est dans le barème : il ne compte pas deux fois). Après une
nouvelle période, un nouveau calage doit trouver a ≈ 1. Le bouton dit
pourquoi il ne s'applique pas :

- sans le réel importé et la période à jour : rien ne dirait ensuite si une
  autre ligne se dégrade ;
- quand la ligne ne couvre plus les services du calage ;
- quand rien n'est à multiplier (le lavage, le handling : leur travail ne
  vient pas du barème), ou qu'une équipe de ces services ne suit pas le
  barème (effectif saisi, lavage, handling, un robot saisi) : le facteur
  n'en corrigerait qu'une part.

La sauvegarde garde chaque application : la ligne, ses services, a, la date,
les minutes d'avant (de quoi annuler), le modèle de la ligne et l'erreur de
chaque ligne avant. Les facteurs appliqués restent visibles, avec ou sans
politique. **« Annuler »** remet les minutes d'avant, à l'identique, et le
modèle de la ligne ; quand deux facteurs touchent un même service, le plus
récent s'annule d'abord. (C'est ce « Annuler » qui revient en arrière :
l'annulation du barème ou des cases défait le geste, mais la liste des
facteurs ne le sait pas.) Si, sur la période suivante, l'erreur d'une autre
ligne a monté de plus de 0,3 ETP, la vue le signale.

Sans politique (rien gardé), rien ne change : les bilans, la Synthèse, le
JSON de l'outil et le classeur de la période sont ceux d'avant, champ par
champ.

Vérifications — `tests/politique-calage.test.cjs` : la politique garde le
modèle, ses paramètres, σ et ses services, la date et la période, et se
relit telle quelle ; une politique ou une application forgées sont refusées
(hors bornes, en double, mal formées) ; le prévu calé d'un programme futur
et sa bande ; une ligne sans calage comptée à son simulé dans le total ;
« × a × jour » sans date, et le jour de travail d'une journée seule ; × 0,8
appliqué, puis « Annuler » : les valeurs d'avant à l'identique ; le lavage et
le handling refusés, un robot saisi refusé, une équipe d'appui dont la
charge suit × 1,25 ; une annexe qui garde son barème ; deux facteurs sur un
même service, le plus récent d'abord ; après l'application et une nouvelle
période, a = 1 à 2 % près ; une ligne dégradée de plus de 0,3 ETP ; la
feuille Période avec et sans politique ; l'outil, avec et sans politique.
`tests/calage-browser.cjs` fait le parcours dans la page : « Garder », le
prévu de chaque jour, la Synthèse, la feuille Période, « Appliquer »,
« Annuler », le refus sans période à jour, la période relancée, un nouveau
calage à a ≈ 1, « à refaire » ; la ligne sous la bande du total.
`tests/sigma-unite.test.cjs` (correction 16, trois lignes fictives,
`tests/sigma-unite-fictif.cjs`) : le même décalage chaque mois, σ mesuré du
total > √Σσ² et la bande le prend ; des écarts opposés, σ mesuré < √Σσ² ;
une seule ligne, σ du total = le sien ; une politique sans `sigmaUnite`, le
prévu d'avant champ par champ ; un `sigmaUnite` négatif ou non fini refusé ;
le rapport, la politique et le prévu identiques à ceux d'avant la
correction en dehors des nouveaux champs (`tests/sigma-unite.attendu.json`) ;
la ligne de la page et des classeurs.

### Les vacations longues : des heures sup d'office (évolution 11 e)

Au réel, une grande part des heures supp tombe sur des postes à vacation
longue et fixe (la régulation, la coordination), sans débordement de charge.
Le moteur, lui, ne crée des heures sup que par débordement. D'où une
présence au contrat :

- **Sur une équipe** : `presenceContrat`, facultatif, en minutes ou « HH:MM »
  (de 00:30 à 24:00), dans « Plus de réglages » de sa ligne. Une heure
  illisible est refusée : sous le champ dans la page, et une sauvegarde qui en
  a une est refusée entière, la présence nommée. Le classeur des équipes ne
  la porte pas : à la relecture, celle du site reste.
- **Sur l'encadrement saisi d'un service** : il passe d'un nombre de
  personnes à `{ personnes, presence, presenceContrat }`, réglé dans la fiche
  du service (« Leur présence … au contrat »). L'ancienne forme, un nombre, se
  lit toujours et ne change pas. La version 2 ne connaît pas cette forme ;
  elle range ses données à part, et seule une sauvegarde exportée depuis elle
  puis restaurée dans la version 1 perdrait ces horaires
  (docs/MODELE_ATELIERS.md). La charge de l'encadrement suit sa présence :
  personnes × présence ÷ la présence générale (sans présence : ses
  personnes, comme avant).
- **Les heures sup d'office** : quand la présence (celle de l'équipe, sinon
  la présence générale) dépasse la présence au contrat, chaque personne
  compte l'écart, chaque jour : `heuresSupOffice` par équipe et par service
  (la somme de ses équipes), `heuresSupOfficeEncadrement` par service, en
  minutes × personnes, dans le bilan de la période et ses totaux. Le déroulé
  de la journée ne change pas.
- **La comparaison au réel** (b) les ajoute aux heures sup simulées : celles
  des équipes pour une ligne de services, celles de l'encadrement pour une
  ligne d'encadrement.
- **La page Période** propose les deux mesures, et le classeur de la période
  leurs colonnes, seulement quand la période en a ; le Lisez-moi ne redéfinit
  la charge de l'encadrement que quand un encadrement a sa propre présence.
- Un calage gardé (d) ne devient pas « à refaire » pour une présence au
  contrat : elle ne change pas la charge.

Sans présence au contrat, rien ne change : les mesures d'avant sont les
mêmes, champ par champ ; les deux champs nouveaux valent 0 ; la page et les
classeurs gardent leurs colonnes d'avant.

Vérifications — `tests/vacations-longues.test.cjs` : un encadrement de
2 personnes présentes 10 h pour 7 h 30 au contrat, 5 h d'office par jour et
sa charge à 2 × 10 h ÷ la présence générale ; une équipe de même ; l'ancienne
forme lue et inchangée, « HH:MM » ou des minutes, une heure illisible
écartée ; la comparaison qui les ajoute aux heures sup ; la non-régression de
la référence ; une équipe sans présence propre, à la présence générale ; une
présence illisible refusée (une équipe, un encadrement) ; l'aller-retour du
classeur des équipes ; le classeur de la période avec et sans.
`tests/calage-browser.cjs` les saisit dans la page (un refus sous le champ)
et les retrouve dans la période et son classeur.

### Le rejeu à effectif imposé : un planning daté (évolution 11 f)

But : tester le modèle de travail à part des décisions d'effectif. On rejoue
chaque jour passé avec les personnes réellement présentes ; les heures supp,
les nuits de plonge et les retards se comparent alors au réel, et le travail
se cale.

**Le planning** (`docs/FORMATS_EXCEL.md` § 5, `moteur/planning.js`) : une
ligne par jour des vols et par équipe — `date`, `service`, `equipe`, `debut`,
`fin`, `personnes`, `jour` (facultatif, −1 pour la veille) —, comme celui du
calage de la version 2. Les noms se rapprochent sans casse ni accents ; un nom
inconnu, une heure illisible : refusé, la ligne nommée. Il reste en mémoire.

**Le rejeu**, dans une période (`moteur/periode.js`, l'option `planning`) :

- un jour qui a des lignes : chaque équipe nommée prend son début, sa fin
  (une fin avant le début passe minuit), ses personnes et son jour (vide :
  le sien), à effectif imposé ce jour-là : « dépend des vols, effectif
  imposé » pour une équipe à la main ou d'appui dont le travail suit les vols
  (une équipe constante le reste : ses commandes en temps nul) ; saisi pour
  les autres (robot, plonge, handling) ; une équipe d'un service qui a des
  lignes ce jour-là, mais pas elle, ne travaille pas ; un service sans ligne
  garde ses équipes ; les heures sup vont jusqu'à 720 min, pour que le
  débordement se voie ;
- un jour sans planning se joue comme aujourd'hui ;
- la période porte `rejeu` : `{ joursAvecPlanning }` ; chaque jour de travail
  dit s'il a été rejoué avec son planning (`planning` : toutes ses journées de
  vols avaient le leur). Dans le JSON de l'outil, une journée rejouée avec son
  planning n'a pas d'`options` (`rejeu: true`) : `simuler-journee` ne rejoue
  pas un planning.

**La comparaison du rejeu** (`moteur/reel.js`, `comparer` avec `rejeu`) : pour
chaque ligne, ses heures supp simulées et réelles de chaque jour (en heures ;
réelles : celles de ses rôles, sans la colonne ou une cellule écartée : non
comptées) et, pour une ligne de services, ses lots en retard ; l'erreur et le
biais de ses heures supp sur les seuls jours rejoués avec leur planning (les
autres se montrent, marqués « sans planning », et ne comptent pas). Pour toute
l'unité, chaque jour, les nuits de plonge ouvertes et les lots en retard.

**Le calage du travail** (`moteur/calage-travail.js`), en rejeu seulement,
pour chaque ligne de services qui a des heures supp au réel :

- un facteur sur les homme-minutes de ses services (leur barème, les minutes
  propres de leurs cases, les minutes par vol des équipes d'appui, l'armement) ;
- une grille de 0,5 à 2 (0,5 ; 0,6 ; 0,7 ; 0,8 ; 0,9 ; 1 ; 1,1 ; 1,2 ; 1,35 ;
  1,5 ; 1,75 ; 2, celle de la version 2) : tous les services se jouent
  ensemble au même facteur, chacun lit sa propre erreur ; puis un affinage à
  −8, −4, +4 et +8 % autour du meilleur de chaque ligne, chacune à son
  facteur. Chaque essai rejoue toute la période : 16 essais ;
- l'erreur : l'écart absolu moyen entre les heures supp simulées et réelles
  de la ligne, jour par jour, en heures, sur les jours rejoués avec leur
  planning ; à égalité, le facteur le plus proche de 1. La correspondance se
  relit avant le premier essai, et un planning qui ne couvre aucun jour du
  programme est refusé ;
- les découpages et les règles 1 à 4 du calage de l'effectif (ci-dessus) :
  une semaine ISO, un mois laissés de côté (chacun choisit son facteur parmi
  les essais, sur ses seuls jours appris) ; plus juste que le barème (le
  facteur 1) et qu'une constante (la moyenne des heures supp réelles des
  jours appris) ; stable à ±15 % d'une semaine à l'autre ; dans [0,5 ; 2] ;
  Wilcoxon contre la meilleure des deux. Il faut 20 jours avec le réel des
  heures supp ;
- le résultat, un « facteur de travail » par ligne, au centième, s'applique au
  barème comme en (d) (« Appliquer au barème : Montage × 1,3 », puis
  « Annuler ») ; il devient « à refaire » quand l'unité, le planning, le réel
  ou la correspondance changent ; refusé, le bouton dit pourquoi, comme pour la
  politique d'effectif. Le classeur n'emporte qu'un rejeu et un calage du
  travail à jour.

**Dans la page** (« Réel et calage ») : « Importer le planning (CSV, Excel) »
et « Modèle de planning » à côté de l'import du réel ; puis « Rejouer la
période avec le planning » et « Caler le travail » : le calcul avance jour par
jour, avec sa progression et « Annuler », comme la période. La comparaison du
rejeu (par ligne, jour par jour) et le rapport du calage du travail (le
facteur, les règles, l'erreur avec le barème et avec le facteur, les facteurs
essayés) se lisent sous la vue, et dans le classeur du calage.

**Les outils** :

```
node outils/simuler-periode.cjs sauvegarde.json vols-dates.csv [options.json] --planning planning.csv > rejeu.json
node outils/caler-periode.cjs rejeu.json reel.csv correspondance.json [--travail sauvegarde.json vols-dates.csv planning.csv]
node outils/caler-periode.cjs rejeu.json reel.csv correspondance.json --travail sauvegarde.json planning.csv    # les vols de la sauvegarde
```

`--planning` (CSV ou classeur) rejoue la période : `periode.planning`,
`periode.rejeu`. `caler-periode` d'un rejeu rend la comparaison du rejeu ;
`--travail` y ajoute le calage du travail (`travail`), la période rejouée avec
ce planning, facteur après facteur, avec les options de la période. Avec
`--sans-enchainer`, il la rejoue règle d'enchaînement coupée : à donner si le
rejeu qu'il lit a été joué avec `--sans-enchainer`, et seulement alors.

Sans planning, rien ne change : la période, sa comparaison, le JSON des
outils et les classeurs sont ceux d'avant, champ par champ.

Vérifications — `tests/rejeu-planning.test.cjs` : le fichier (noms sans casse
ni accents, refus qui nomment la ligne, un classeur) ; une période fictive de
trois jours, effectifs et horaires imposés, une équipe absente du planning de
son service qui ne travaille pas, une vacation qui passe minuit, un service
sans ligne inchangé, un jour sans planning comme aujourd'hui, et sans planning
la période d'avant ; la comparaison du rejeu ; un Montage fictif dont le
travail vrai est 1,3 × le barème : le calage du travail trouve 1,3 à 4 % près,
accepté, et pas à pas le même rapport ; les refus sans planning ou sans heures
supp ; les outils (`--planning`, `--travail`, le classeur). `tests/calage-browser.cjs`
fait le parcours dans la page : un planning refusé, puis importé ; le rejeu et
sa progression ; la comparaison du rejeu ; « Caler le travail », annulé puis
fait ; un facteur appliqué au barème puis annulé ; le classeur ; le planning
n'est pas dans la sauvegarde.

### Une formule par service : le catalogue de formes (évolution 17 a)

Les temps par vol du barème ne changent pas : ils restent des entrées, et cette
évolution n'en modifie aucune valeur (« Appliquer au barème » reste réservé à
« × a »). Mais le travail d'un service ne suit pas forcément le barème en ligne
droite. Pour chaque ligne de la correspondance, le calage cherche maintenant la
**forme** qui passe le mieux du travail au barème (x, les ETP simulés de la
ligne, comme avant) aux heures réelles (en ETP elles aussi), parmi un
catalogue, et la juge sur des jours qu'elle n'a pas appris. C'est le calage de
l'évolution 11 c, avec plus de formes. Le catalogue est dans
`moteur/calage-formes.js` ; `moteur/calage-periode.js` l'essaie, la page et les
outils appellent toujours ce seul module.

Les références restent « moteur » et « constante ». Les candidats, du plus
simple au plus riche :

| Candidat | Forme | Ajustement (moindres carrés, déterministe) | Bornes |
|---|---|---|---|
| « × a » | a × x | comme avant | a entre 0,5 et 2 |
| « b + a × » | b + a × x | comme avant | a entre 0,5 et 2, b ≥ 0 ; sinon il se confond avec « × a » |
| « × a × jour » | a × x × le facteur du jour | comme avant | a entre 0,5 et 2 |
| « puissance » | a × x^p | p sur la grille 0,20 ; 0,25 ; … ; 1 ; pour chaque p, a = Σ réel × x^p ÷ Σ x^2p ; le p de plus petite somme des carrés | p hors des deux bouts de sa grille (à 1, c'est « × a ») ; a positif ; le **niveau** entre 0,5 et 2 |
| « logarithme » | b + a × ln(1 + x) | la droite des moindres carrés de réel sur ln(1 + x) | a positif et b ≥ 0 (sinon b est mis à 0 : en butée) ; le **niveau** entre 0,5 et 2 |
| « plancher » | le plus grand de c et a × x | c = a × s, le seuil s sur une grille de 41 valeurs régulières du plus petit au plus grand travail au barème des jours appris ; pour chaque s, a = Σ réel × z ÷ Σ z², z le plus grand de x et s | s hors des deux bouts de sa grille ; a entre 0,5 et 2 |
| « plafond » | le plus petit de c et a × x | de même, z le plus petit de x et s | s hors des deux bouts de sa grille ; a entre 0,5 et 2 |

- **Le niveau** d'une puissance ou d'un logarithme : sa prédiction au travail
  moyen ÷ ce travail. Il reste entre 0,5 et 2, comme a : le réel d'un jour
  moyen ne vaut ni moins de la moitié ni plus du double du travail au barème.
- **Un paramètre en butée écarte le candidat** : la règle « bornes » le refuse
  et dit pourquoi. « p en butée (1 : c'est « × a ») » ; « p en butée (0,2) » ;
  « b en butée (moindres carrés libres : a = … ; b = …) » ; « c en butée (le
  plancher ne joue aucun jour : c'est « × a ») » ; « c en butée (le plafond
  joue tous les jours : c'est « constante ») ». Aux deux bouts de leur grille,
  le plancher et le plafond sont exactement « × a » ou « constante ».
- **Les garde-fous de l'évolution 11 c valent pour toutes les formes** : une
  semaine ISO laissée de côté, un mois quand il y en a deux de 14 jours, plus
  juste que les deux références, stable, dans ses bornes, le test de Wilcoxon
  apparié contre la meilleure référence, le placebo.
  - *Stable*, pour une forme du catalogue : sa **courbe** ne bouge pas de plus
    de 15 % d'une semaine laissée de côté à l'autre, en trois jours repères —
    un jour calme, le jour médian, un jour chargé (les quantiles 10 %, 50 % et
    90 % du travail au barème). Ses paramètres, eux, se compensent (a et p
    d'une puissance) : on ne les compare pas un à un.
- **Deux garde-fous de plus** :
  1. **le seuil du test se corrige du nombre de candidats essayés sur la
     ligne** : p bilatéral < 0,05 ÷ n (sept candidats : 0,0071). Plus on en
     essaie, plus le hasard en fait gagner un. Tous les candidats essayés
     comptent : « b + a × » confondu, les candidats en butée, et celui qui ne
     s'apprend pas sur la ligne. La
     raison de la règle l'écrit : « accepté : Wilcoxon contre « constante »,
     p < 0,001 (par mois ; seuil 0,05 ÷ 7 = 0,0071) » ; le rapport de la ligne
     donne `essayes` et `seuil` ;
  2. **une forme plus riche n'est retenue que si elle bat la plus simple de
     plus de 0,1 ETP** (l'écart déjà en vigueur). Le plus simple des candidats
     acceptés sert de base ; une forme plus riche n'entre en lice que si son
     erreur par semaine est sous la sienne de plus de 0,1 ETP ; parmi
     celles-là, la plus juste, et à 0,1 ETP près la plus simple (la règle
     d'avant). Chaque candidat accepté porte son `choix` : « retenu », ou
     pourquoi il ne l'est pas (« accepté, pas retenu : ne bat pas « × a », plus
     simple, de plus de 0,1 ETP »).
- **Le rapport d'une ligne** donne tous les candidats, avec leur erreur hors
  échantillon (par semaine, par mois, et pour chaque semaine et chaque mois
  laissés de côté), leurs paramètres et leur plage, leurs règles, et leur
  formule en clair (`formule`). La formule retenue s'écrit avec ses paramètres
  (`retenu.formule`) : « heures réelles ≈ 3,2 × (travail au barème)
  puissance 0,6 » ; « heures réelles ≈ 7,9 + 4,04 × ln(1 + travail au
  barème) » ; « heures réelles ≈ le plus grand de 12,17 et 0,8 × (travail au
  barème) » ; « heures réelles ≈ 15,04, quel que soit le travail au barème »
  (la constante). Les deux côtés se comptent en ETP par jour.
- **La politique d'effectif** garde le modèle retenu et ses paramètres
  (« puissance » : a et p ; « logarithme » : a et b ; « plancher », « plafond » :
  a et c), sans aucune heure réelle. Relue d'une sauvegarde, une forme du
  catalogue est vérifiée dans ses bornes (p de 0,2 à 1 ; a positif ; b et c
  positifs ou nuls ; a de 0,5 à 2 pour un plancher ou un plafond), sinon la
  politique est refusée entière. **Une politique gardée avant cette évolution
  se relit telle quelle et donne le même prévu.**
- **Une seconde variable** (le remplissage des vols, plus tard) s'ajoutera
  sans refaire le catalogue : une forme est une fiche (`variables`,
  `apprendre`, `predire`, `verdict`, `garder`, `relire`, `formule`) ; une
  fiche de plus nomme sa variable et la lit dans le jour. `calerLigne(jours,
  { formes })` essaie les fiches qu'on lui donne ; le placebo mélange les
  variables d'une fiche avec le simulé, du même jour.

Ce qui change pour un calage refait : les quatre formes peuvent être
retenues ; un candidat qui passait le test entre 0,0071 et 0,05 est
maintenant refusé ; « b + a × » ou « × a × jour » ne sont plus retenus quand
ils ne battent pas « × a » accepté de plus de 0,1 ETP. Le moteur ne change
pas : le résultat d'une journée et d'une période, les indicateurs et les
valeurs du barème sont les mêmes.

Vérifications — `tests/calage-formes.test.cjs`, sur des jours fabriqués avec
une graine (trois mois, un travail au barème de 2 à 40 ETP) : des heures en
puissance (3,2 × x^0,6), en logarithme (8 + 4 × ln(1 + x)), avec un plancher
(le plus grand de 12 et 0,8 × x), avec un plafond (le plus petit de 18 et
0,9 × x), plus un bruit : la bonne forme est retenue, ses paramètres retrouvés
à 10 % près, sa formule écrite en clair ; des heures constantes plus un
bruit : « constante », les formes qui l'imitent en butée ; des heures en ligne
droite : « × a », p en butée sur 1, le plancher et le plafond qui ne jouent
aucun jour ; un bruit sans lien avec le travail : rien de retenu ; vingt
candidats sur du bruit pur (vingt colonnes tirées au hasard, quarante
tirages) : aucun n'est retenu, alors qu'essayé seul, au seuil de 0,05, le
hasard en fait gagner ; une seconde variable lue par une fiche ; le choix,
cas par cas ; le logarithme en butée, un niveau hors bornes ; la formule de
chaque modèle ; le prévu des nouvelles formes calculé à la main ; une ancienne
politique relue, champ par champ, avec le prévu d'avant ; une politique des
nouvelles formes, refusée hors bornes ; deux passages, le même rapport ; trois
mois et 20 lignes en moins de 3 secondes. Les références figées avant
l'évolution (`tests/reel-absent.test.cjs`, `tests/reel-vide.test.cjs`,
`tests/sigma-unite.test.cjs`) se comparent sans ces ajouts
(`tests/calage-avant-17.cjs`) : les modèles retenus, leurs paramètres, leurs
erreurs et σ y sont les mêmes.

### À la limite, ou en sur-effectif (évolution 17 b)

Une formule apprise sur les heures dit ce que l'unité **met**, pas toujours ce
qu'il **faut** : un service en sur-effectif ne montre pas son besoin dans ses
heures. Chaque ligne calée dont le travail au barème varie reçoit donc un
**statut**, jugé sur ses jours appris (`moteur/calage-statut.js`) par deux
critères :

1. **les heures réelles suivent le travail au barème** : leur corrélation de
   rang (Spearman, les ex aequo à leur rang moyen) vaut au moins **0,3**
   (`CORRELATION_LIMITE`) ;
2. **les heures supp montent avec la charge** : leur part (Σ heures supp ÷
   Σ heures, titulaires et intérim) est plus haute dans le **tiers** des jours
   les plus chargés que dans le tiers des moins chargés (`PART_DES_TIERS` ; les
   jours rangés par travail au barème, ceux dont les heures supp sont connues).

| Statut | Quand | Ce que dit la formule retenue |
|---|---|---|
| « à la limite » (`limite`) | les deux critères | le **besoin** de la ligne |
| « en sur-effectif » (`sur-effectif`) | aucun des deux | l'**effectif mis** |
| « indéterminé » (`indetermine`) | un seul ; le rapport dit lequel manque (`manque` : `correlation` ou `supp`) | l'**effectif mis** |

- **Sans heures supp dans le fichier du réel**, le statut se juge sur la
  corrélation seule (« à la limite » à partir de 0,3, sinon « en
  sur-effectif »), et le rapport le dit. De même si les heures supp ne sont
  connues que sur moins de 20 jours.
- Une ligne hors simulation, ou dont le travail au barème ne varie pas, n'a
  pas de statut (`statut: null`) : il n'y a rien à suivre. Des heures réelles
  qui ne varient pas du tout ne suivent pas le travail : la corrélation ne se
  calcule pas (`correlation: null`), et la raison le dit (« elles ne varient
  pas »).
- **Le besoin « au plus »**, pour une ligne « en sur-effectif » ou
  « indéterminée » : le travail au barème du jour × **le rythme des jours
  chargés**, sans dépasser le prévu. Le rythme : la médiane de heures réelles
  ÷ travail au barème (en ETP l'un et l'autre) sur le **dixième** des jours
  les plus chargés (`PART_JOURS_CHARGES`), s'il compte **cinq jours au
  moins** (`JOURS_CHARGES_MIN`) ; sinon, pas de borne, et le rapport le dit
  (« pas de borne : 4 jours dans le dixième des jours les plus chargés, il en
  faut 5 »). Un rythme nul (aucune heure réelle ces jours-là) ou démesuré ne
  borne rien non plus, et ne se garde pas. L'idée : les jours les plus
  chargés, l'effectif mis est au plus
  près du travail ; ce rythme, appliqué à un jour plus calme, borne ce qu'il
  y faudrait. Une ligne « à la limite » n'a pas de borne : sa formule est son
  besoin.
- **Le rapport d'une ligne** gagne `statut` (`code`, `nom`, `raison`,
  `correlation`, `suit`, `supp` : les deux parts, le nombre de jours, `monte`),
  `lecture` (« besoin » ou « effectif mis ») et `rythmeCharge` (`rythme`,
  `jours`, ou `raison` sans borne). La raison s'écrit en clair : « en
  sur-effectif : les heures réelles ne suivent pas le travail au barème
  (corrélation de rang 0,04, sous 0,3) et la part des heures supp ne monte
  pas avec la charge (0 % le tiers des jours les plus chargés, 0 % le tiers
  des moins chargés) ».
- **La comparaison** (`moteur/reel.js`) donne pour cela, quand le fichier du
  réel a la colonne des heures supp, les heures (`heures`) et les heures supp
  (`heuresSupp`, `null` si celles d'un rôle de la ligne sont inconnues) de
  chaque jour d'une ligne. Elles ne vont ni dans la sauvegarde ni dans la
  politique.
- **La politique d'effectif** garde, par ligne, le statut (`statut`) et le
  rythme des jours chargés (`rythmeCharge`) : deux résumés, aucune heure
  réelle. Relue d'une sauvegarde, un statut inconnu ou un rythme qui n'est pas
  un nombre positif la font refuser entière ; une politique gardée avant n'a
  ni l'un ni l'autre, et donne le prévu d'avant.
- **Le prévu calé** (`prevuDesJours`) donne, par ligne, son statut
  (`statut`, `nomStatut`, `lecture`) et, chaque jour, son besoin « au plus »
  (`besoinAuPlus`) quand elle en a un ; pour l'unité, dès qu'une ligne a une
  borne, la somme de chaque ligne à sa borne, sinon à son prévu.
- **« Appliquer au barème »** un « × a » multiplie le travail au barème de la
  ligne par a : son rythme des jours chargés se divise par a
  (`ligneAppliquee`), et son besoin « au plus » reste le même.

Vérifications — `tests/calage-statut.test.cjs`, sur des jours fabriqués : la
corrélation de rang sur un petit exemple calculé à la main ; des heures qui
suivent la charge avec des heures supp les jours chargés, « à la limite » ;
des heures constantes sans heures supp, « en sur-effectif », avec le rythme
et la borne calculés à la main (60 jours, un travail de 1 à 60 ETP : la
médiane des six jours les plus chargés) ; des heures exactement constantes ;
un rythme nul ou démesuré, qui ne se garde pas ; « indéterminé » dans les deux sens,
le critère qui manque nommé ; sans colonne d'heures supp, et avec trop peu
de jours connus ; moins de cinq jours chargés, pas de borne ; une ligne hors
simulation, pas de statut ; la politique garde le statut et le rythme, sans
aucune heure réelle, et se relit ; un statut inconnu, un rythme nul ou non
fini, refusés ; le prévu d'un jour, sa borne plafonnée au prévu, le total de
l'unité ; un « × a » appliqué au barème, la même borne ; les heures et les
heures supp de chaque jour dans la comparaison.

### Une formule par service, dans les pages, les outils et les classeurs (évolution 17 c)

- **La page du calage** (« Réel et calage », page Période). Chaque ligne du
  rapport écrit, dans son titre, la formule retenue en clair et son statut
  (« Cuisine — puissance : heures réelles ≈ 4,4 × (travail au barème)
  puissance 0,4 [à la limite : besoin] »). Dépliée, elle donne la raison du
  statut, la borne (« besoin au plus 5,5 × le travail au barème du jour, sans
  dépasser le prévu ») ou pourquoi il n'y en a pas, le tableau des candidats
  (les deux références et tous les candidats : leur erreur par semaine et par
  mois, leur formule, leurs paramètres et leur plage, leurs règles, et
  pourquoi un candidat accepté n'est pas retenu), le seuil du test corrigé,
  puis l'erreur de chaque découpage.
- **Le nuage de points** d'une ligne (`calage-nuage.js`) : ses jours appris,
  le travail au barème en abscisse, les heures réelles en ordonnée (en ETP),
  la courbe retenue (trait plein) et celle de « × a » (tirets). **Les jours
  laissés de côté sont marqués** d'un cercle vide : la part se choisit (un
  mois de la validation, une semaine ISO, ou aucune), et les deux courbes
  sont alors apprises sans ces jours, par le module du calage — ce que la
  validation a jugé. Un jour survolé dit sa date, son travail au barème, ses
  heures réelles et ce qu'en prévoient les deux courbes ; une phrase décrit
  le nuage pour qui ne le voit pas ; les jours un à un sont dans la feuille
  « Comparaison » du classeur.
- **La page Période** (le prévu calé de la politique gardée) : la formule et
  le statut de chaque ligne, puis le tableau des jours comme avant ; une
  ligne « en sur-effectif » ou « indéterminée » qui a une borne gagne une
  colonne « besoin au plus », et l'unité aussi (chaque ligne à sa borne,
  sinon à son prévu).
- **La Synthèse d'une journée**, bloc « Politique d'effectif » : par ligne,
  les ETP au barème, le prévu et sa bande, le statut, et le besoin — « au
  plus n » s'il y en a un, « le prévu » pour une ligne à la limite. La phrase
  de tête gagne une phrase : « D'après les heures réelles, l'unité mettrait
  n personnes (de p10 à p90). » Le tableau « Les services » ne change pas.
  Une politique gardée avant l'évolution : le bloc d'avant, sans statut.
- **Les outils.** `outils/caler-periode.cjs` rend le rapport du module avec
  ses nouveaux champs (`formule`, `choix`, `essayes`, `seuil`, `statut`,
  `lecture`, `rythmeCharge`) et dit sur sa sortie d'erreur, par ligne, la
  formule, le statut et la borne. `outils/simuler-periode.cjs` rend dans
  `prevuCale` la formule et le statut de chaque ligne et le besoin « au
  plus » de chaque jour (`besoinAuPlus`), pour la ligne et pour l'unité.
  Une politique gardée avant l'évolution (aucune ligne n'a de statut) rend
  le prévu d'avant, champ par champ, sans formule.
- **Les classeurs** (`docs/FORMATS_EXCEL.md`, § 5). Feuille « Calage » : à
  droite des colonnes d'avant, `p`, `p min`, `p max`, `Formule`, `Choix`,
  `Statut`, `Ce que dit la formule`, `Rythme des jours chargés`, `Raison du
  statut`. Feuille « Période » : `Statut` et `Besoin au plus (ETP)`, à droite
  du prévu calé, quand la politique porte le statut de ses lignes — ajoutées
  par `echanges-calage.js` (`avecPrevuCale`), sans toucher à `echanges.js`,
  commun aux deux versions.

Vérifications — `tests/calage-sorties.test.cjs` (le nuage : un point par
jour, les parts, les courbes apprises sans la part laissée de côté, les
axes, le dessin, les mots ; les colonnes des deux feuilles, et le classeur
d'avant sans statut ; les deux outils) et `tests/calage-formes-browser.cjs`
(dans la page, sur l'unité fictive de `tests/calage-17-fictif.cjs` : la
formule en clair et le statut de chaque ligne, ceux du module ; les
candidats ; le nuage, la part choisie, le jour survolé ; le prévu de la
Période et celui de la Synthèse égaux à ceux du module ; la phrase de tête ;
les classeurs exportés). Évolution 32, seconde moitié : le panneau « Réel et
calage » quitte « Période » ; ce test est remplacé par
`tests/calage-groupe-browser.cjs` (le détail d'un groupe de rôles, dans la
page « Calage ») et `tests/periode-calage-browser.cjs`.

### Une formule par service : contrôle et limites (évolution 17 d)

**Ce que dit une formule, et ce qu'elle ne dit pas.**

- Les temps par vol du barème restent des entrées : l'évolution 17 n'en
  change aucun, et ne propose pas d'en changer (« Appliquer au barème » reste
  réservé à « × a »). Une forme dit comment les heures réelles ont suivi le
  travail au barème ; elle ne corrige pas le barème.
- **Une formule apprise sur trois mois ne vaut que pour des jours qui leur
  ressemblent.** Hors de l'étendue du travail au barème apprise (un jour bien
  plus chargé, ou bien plus calme, que tous ceux du réel), une puissance, un
  logarithme, un plancher ou un plafond prolongent une courbe que rien n'a
  vérifiée ; le nuage de points montre cette étendue. Un changement
  d'organisation, de barème ou de correspondance demande un nouveau calage
  (« à refaire »).
- **Une formule apprise sur les heures dit ce que l'unité met, pas toujours
  ce qu'il faut.** C'est pourquoi chaque ligne a un statut. Mais **le statut
  ne mesure pas l'occupation réelle** des postes : il lit deux indices dans
  les heures (elles suivent ou non la charge ; les heures supp montent ou non
  avec elle). Une ligne « à la limite » peut cacher un rythme lent ; une
  ligne « en sur-effectif » peut tenir un effectif minimal de sécurité ou de
  poste. Seule une observation sur place le dit.
- **Le besoin « au plus »** suppose que les jours les plus chargés donnent le
  rythme tenable : c'est une borne haute, pas une cible. Elle ne descend pas
  sous ce rythme, et ne vaut pas si ces jours-là étaient eux-mêmes en
  sur-effectif.
- Le remplissage des vols n'est pas une variable : il viendra par une
  colonne du fichier des vols, et par une fiche de plus dans le catalogue.
- Sept candidats par ligne, un seuil corrigé (0,05 ÷ 7) : avec peu de jours
  (20 à 30), un vrai effet peut ne pas passer le test. La ligne garde alors
  une référence (« moteur » ou « constante »), et le rapport dit pourquoi
  chaque candidat est refusé.

**Contrôle.**

- Captures de contrôle (`tests/captures-evolution-17-browser.cjs`), sur
  l'unité fictive de `tests/calage-17-fictif.cjs`, en clair et en sombre, à
  1 366 × 768 et 1 920 × 1 080 : le rapport du calage avec une forme en
  puissance (sa formule, son statut, son nuage de points) et une ligne en
  sur-effectif (l'effectif mis, sa borne) ; la Synthèse avec la politique (la
  phrase de tête, le bloc « Politique d'effectif »). Seize captures,
  vérifiées une à une et gardées hors du dépôt (`$ORY_CAPTURES`). Évolution
  32, seconde moitié : le rapport du calage n'est plus dans « Période » ; ce
  test est retiré, `tests/calage-groupe-browser.cjs` vérifie la formule, le
  statut et le nuage d'un groupe dans la page « Calage ».
- Non-régression (`tests/evolution-17-non-regression.test.cjs`) : une
  sauvegarde d'avant (une politique gardée avant l'évolution) se relit champ
  par champ et donne le prévu d'avant ; le résultat d'une journée, ses
  indicateurs et le bilan d'une période ne dépendent pas de la politique
  gardée ; sans politique, ou avec une politique d'avant, le classeur de la
  période est celui d'avant, par le module comme par l'outil. Le résultat
  d'une journée et le bilan d'une période restent comparés à leurs
  références figées (`tests/non-regression.test.cjs`, `tests/periode.test.cjs`),
  et le calage aux siennes (`tests/reel-absent.test.cjs`,
  `tests/reel-vide.test.cjs`, `tests/sigma-unite.test.cjs`), sans les champs
  ajoutés (`tests/calage-avant-17.cjs`).

### Apprendre sur des mois passés : les données du calage se gardent (évolution 32, première moitié)

Décisions du 01/12 et du 03/12 (`docs/decisions.md`, section 2) : le calage a
ses propres entrées, des mois passés gardés dans l'outil ; « Programme des
vols » ne sert qu'à la période à simuler ; les heures réelles arrivent dans
un classeur standard ; les calages se gardent. Cette première moitié pose
les données, les modules et l'outil ; aucune page ne change (la seconde
moitié les branchera).

**Les mois appris** (`mois-appris.js`, l'entrée « ory-apprentissage-v1 »).
Le classeur des mois passés (`FORMATS_EXCEL.md`, § 5 ; avant l'évolution 45,
« classeur standard d'apprentissage ») et, au
besoin, un export de l'ERP se lisent mois par mois : par mois, ses vols (la
forme de l'évolution 30, programme ou export, aucun prix) et ses heures (une
ligne par jour et par rôle, les nombres lus, aucun nom de personne). Les
gestes, sans écran : ajouter (il rend d'abord les mois et les parties qu'il
remplacerait), retirer un mois (il rend de quoi le remettre), remettre,
lister (par mois : ses vols, ses heures, ses jours, sa place, s'il apprend
ou ce qui lui manque) ; la place de chaque entrée de l'outil et le total. Un
refus faute de place n'écrit rien et nomme ce qui prend le plus de place.
Mesuré sur l'export fictif réaliste (20 000 lignes par mois) et quarante
rôles : un mois 0,07 Mo, quatre mois 0,27 Mo, douze mois 0,82 Mo, et douze
mois avec un programme d'un mois 0,86 Mo.

**Apprendre** (`moteur/apprendre.js`). Les mois qui ont leurs vols et leurs
heures se jouent avec `moteur/periode.js` : des mois qui se suivent d'un seul
tenant, un mois manquant coupe en blocs (chaque bloc repart sans veille ;
ses jours de travail aux bords sont incomplets et sortent de la
comparaison). Les vols de chaque mois se relisent aux règles d'import du
moment. Pas à pas : `creerApprentissage(...).suivant()` joue un jour et dit
où l'on en est ; `resultat()` compare au réel (`moteur/reel.js`), cale
(`moteur/calage-periode.js`), écrit la politique (`politiqueDe`) et juge.
`calerEtPrevoir` (`moteur/calage-periode.js`, nouveau) rend le rapport de
`caler`, à l'identique, et les prévisions hors échantillon de chaque jour :
pour une ligne, le prévu de son modèle retenu appris sans la part du jour
(le mois quand la ligne se valide par mois, sinon la semaine).

**Le verdict, hors échantillon**, contre les seuils de `decisions.md`
(section 2). Le total de l'unité, chaque jour où chaque ligne a son prévu :
la somme des prévus. Le découpage est celui des lignes : un mois laissé de
côté quand chaque ligne se valide par mois (deux mois appris, de quatorze
jours au moins), sinon une semaine. Trois seuils, chacun à part, sur le
total de l'unité : l'écart moyen journalier (la moyenne des écarts absolus,
divisée par le réel moyen) ≤ 5 % ; le biais (la moyenne des écarts, divisée
par le réel moyen) entre −2 et +2 % ; la fourchette P10–P90 (le prévu ±
1,2816 σ, σ mesuré sur les autres parts que celle du jour) contient le réel
70 à 90 % des jours. Le calage « tient » quand le total les tient tous les
trois ; sinon le verdict dit chaque raison.

Évolution 32, seconde moitié (décision du 04/12) : le quatrième critère
d'avant, « chaque ligne fait mieux, hors échantillon, que la constante et
que le calcul seul », sort des critères ; le seuil par service se juge au
test à l'aveugle. Chaque groupe de rôles garde ses mesures hors échantillon
et dit son état, d'après le modèle retenu : « calé » (une correction du
calcul) ; « le calcul tel quel » (le calcul seul) ; « comme les mois
passés » (la constante : il ne suit pas le travail des vols) ; « non
simulé » (hors simulation). Le texte du verdict commence par cet état.

Sur l'unité fictive de l'évolution 17, des heures fabriquées à un facteur
connu près (1,3 et 0,8, avec 4 % de bruit) : le calage retrouve 1,31 et
0,80, l'écart est de 2,3 %, le biais de −0,1 %, la fourchette contient 80 %
des 59 jours, il tient ; la cuisine et la plonge sont « calées », le bureau
« non simulé ». Des heures sans lien avec le travail : 8,2 % d'écart, les
groupes gardent la constante (« comme les mois passés »), il ne tient pas,
par l'écart moyen ; avant, chaque ligne était aussi une raison.

**L'outil.**

```text
node outils/apprendre-calage.cjs sauvegarde.json classeur.xlsx [--vols export.xlsx] [--correspondance c.json] [--sans-enchainer] > calage.json
node outils/apprendre-calage.cjs --modele classeur-mois-passes.xlsx
```

Il appelle le même module que la page appellera ; ses vols et ses heures
donnent le même rapport et la même politique que la chaîne
`simuler-periode` puis `caler-periode` sur les mêmes jours
(`tests/apprendre-calage.test.cjs`). Sans `--correspondance`, celle de la
sauvegarde. Le JSON : `{ calage, rapport, verdict }` ; la sortie d'erreur
résume les mois, les blocs, chaque ligne et chaque seuil.

**Les calages gardés** (`calages-gardes.js`, l'entrée « ory-calages-v1 »).
Vingt au plus, et celui qui est utilisé (ou aucun). Un calage : son
identifiant (une empreinte de son contenu, sans sa date ni son nom : le même
apprentissage refait ne se garde pas deux fois), son nom (80 caractères au
plus ; par défaut, ses mois), sa date, ses mois appris, sa politique, la
correspondance utilisée, sa signature et son verdict ; aucune heure réelle.
Les gestes : garder (le vingt et unième est refusé), renommer, supprimer (il
rend de quoi le remettre ; supprimer l'utilisé, plus aucun ne l'est),
remettre, utiliser l'un ou aucun, lister. La signature dit ce que suppose
un calage, partie par partie : les réglages de l'unité qui changent le
calcul (le barème, les flux, les services du plan sans leur dessin, les
équipes à leur effectif saisi, l'encadrement sans sa présence au contrat,
les options de la période, la règle d'enchaînement), la correspondance et
ses décisions, les règles d'import, les mois appris. Quand l'une change, la
liste dit « à refaire » et laquelle ; rien n'est empêché. Une préférence
d'affichage n'y entre pas. La reprise (`reprendre`, que la seconde moitié
branchera, une fois) : la politique gardée dans « ory-calage-v1 » devient un
calage gardé et utilisé, nommé d'après sa période (« Calage du 28 septembre
2026 au 29 novembre 2026 »), à refaire (ce qu'il suppose n'est pas connu),
sans verdict ; « ory-calage-v1 » ne change pas. (Seconde moitié : la page
« Calage » la branche à la première ouverture, une fois, et la politique
quitte alors « ory-calage-v1 » ; la correspondance, les décisions et les
facteurs appliqués y restent.) (Retouche 50b.1 : la signature d'un calage se
fait par une seule fonction, `signatureDuCalage`, aux règles d'import de
l'unité, celles de sa sauvegarde, pour l'apprentissage, la page « Calage »,
« Période », « Contrôles » et l'outil. Avant, la page signait aux règles
par défaut : sur une unité qui a ses règles, un calage se disait « à
refaire » dès qu'il était gardé. Un calage gardé avant la retouche, s'il n'a
rien d'autre à refaire, redevient « à jour » sans rien réécrire : sa
signature a toujours été faite aux règles de l'unité, par l'apprentissage.
`tests/calage-regles-browser.cjs`.)

**La sauvegarde.** « Tout sauvegarder » porte les deux entrées : les
calages gardés parmi les parties, les mois appris à la fin, après les vols,
un mois par ligne. « Exporter sans les vols » laisse de côté les vols et les
mois appris, et garde les calages (des paramètres). Restaurer une
sauvegarde sans mois appris garde ceux du navigateur, comme les vols, et la
même notification le dit, en une phrase ; une sauvegarde sans calages
gardés retire ceux du navigateur, et la question le dit. Sans les deux
entrées, le fichier est celui d'avant, octet pour octet. La page de secours
les télécharge aussi.

**Un seul regroupement des livraisons.** `vols-enregistres.js` gardait une
copie du regroupement de `moteur/import-flights.js` ; il se sert maintenant
de `livraisonsDe` (avec `lireQte` et `typeDe`, exportées). Sur l'export
fictif réaliste et les exports fictifs des tests, les entrées enregistrées
et les vols relus sont les mêmes, octet pour octet, et la période jouée
aussi (`tests/regroupement-livraisons.test.cjs`, empreintes relevées avant).

**Ce que la seconde moitié branchera.** `OrlyMoisAppris` : `lireClasseur`,
`lireExport`, `remplacerait`, `ajouter`, `retirer`, `remettre`, `lister`,
`place`, `modele`. `OrlyApprendre` : `creerApprentissage` (`suivant`,
`resultat`), `calageDe`, `signatureDe`, `aRefaire`. `OrlyCalagesGardes` :
`garder`, `renommer`, `supprimer`, `remettre`, `utiliser`, `lister`,
`utilise`, `reprendreDuStockage`. Les trois modules sont chargés par la page
dès maintenant ; rien ne les appelle encore.

**Contrôle.** `tests/classeur-apprentissage.test.cjs`,
`tests/mois-appris.test.cjs`, `tests/apprendre-calage.test.cjs`,
`tests/calages-gardes.test.cjs`, `tests/regroupement-livraisons.test.cjs`,
en Node ; `tests/calage-sauvegarde-browser.cjs` dans la page. Des données
inventées : `tests/apprentissage-fictif.cjs`, `tests/export-fictif.cjs`,
`tests/calage-17-fictif.cjs`.

## 11. Plusieurs onglets ne s'écrasent plus (correction 14)

Le banc lit le fichier « Tout sauvegarder », qui exporte ce qui est enregistré
dans le navigateur. Chaque onglet de la page garde ses données en mémoire et
réécrit tout l'enregistrement à chaque modification : un onglet resté ouvert
sur un état ancien écrasait, à sa première action, ce qu'un autre onglet venait
d'enregistrer, ou une sauvegarde restaurée ailleurs ; l'export suivant rendait
cet état ancien.

**La révision.** Les données du site (les clés `ory-…` et `orly-…`) portent un
numéro de révision (`ory-revision`), augmenté à chaque écriture. Chaque onglet
le lit en s'ouvrant. Il n'écrit que si la révision enregistrée est encore celle
qu'il a lue ; sinon il n'écrit rien et affiche, en tête de page, un bandeau qui
ne se ferme pas : « Les données ont changé dans un autre onglet. Vos dernières
modifications ici ne sont pas enregistrées. », avec un bouton « Recharger ».

**L'événement `storage`.** Quand un autre onglet écrit, ou restaure une
sauvegarde, le navigateur prévient les autres : le même bandeau s'y affiche
tout de suite, avant toute modification. L'événement fait relire la révision
enregistrée : c'est elle qui dit qu'un autre onglet a écrit, pas l'événement
seul (évolution 53, plus bas). Un onglet qui ne l'a pas reçu (en veille, ou
revenu du cache de navigation) relit la révision quand il revient à l'écran,
et avant chaque écriture : le bandeau paraît alors.

**Ce qui n'est pas une donnée.** Les préférences d'affichage (le thème, la
dernière page ouverte, le service choisi, le sens des diagrammes, le panneau
« En ce moment ») et le témoin de démarrage, que chaque onglet pose en
s'ouvrant, s'écrivent toujours et ne dérangent pas les autres onglets. Le
tiroir de la version 2 (`ory-v2:…`) non plus : la version 2 ouverte à côté
n'est pas un autre onglet de la version 1. Réécrire la même valeur n'est pas
une écriture : la révision ne bouge pas.

**Restaurer** avertit, dans sa question, que les autres onglets ouverts du site
devront être rechargés. Un onglet en retard ne restaure pas, ni avant la
question ni après (un autre onglet a pu écrire pendant qu'elle était ouverte) :
« Restauration refusée : les données ont changé dans un autre onglet.
Rechargez cette page, puis restaurez. Rien n'a été remplacé. »

**La page de secours** (`secours.html`) écrit sans garde, puisqu'elle sert
quand le site ne démarre plus ; elle augmente la révision à chaque écriture,
et ne la compte pas parmi les données qu'elle liste, met de côté ou remet.

**Comment.** `stockage.js`, chargé avant tous les autres scripts de
`index.html`, met un garde à la place de `localStorage` : le reste du code lit
et écrit comme avant. Avec un seul onglet, rien ne change : les données écrites
sont celles d'avant, champ par champ ; seule s'ajoute la clé `ory-revision`,
qui ne part pas dans « Tout sauvegarder ». Un navigateur qui refuserait le
garde fait comme avant. Tout effacer ne fait jamais revenir un numéro déjà lu
par un autre onglet.

**La version 2** (correction 14 b) a ses propres données : un bandeau
discret dit qu'elles sont séparées de la version 1, et la date de leur copie ;
« Reprendre les données de la version 1 » les recopie, sans jamais modifier la
version 1 (`docs/V2.md`).

**Limites.** Relire la révision puis écrire ne se fait pas d'un seul geste
entre onglets (le stockage du navigateur ne le permet pas) : l'événement
`storage` couvre ce court instant. Deux onglets ouverts au même moment sur un
navigateur neuf, ou juste après une mise à jour qui range les données au
chargement, peuvent tous deux écrire en s'ouvrant : le second montre le
bandeau, rien n'est perdu, un rechargement suffit.

Vérifications — `tests/plusieurs-onglets.test.cjs` : le garde sur un stockage
simulé (les clés gardées ; un seul onglet, champ par champ ; la même valeur
réécrite ; deux onglets sans événement ; le retard relu à la révision ; tout
effacer sans revenir à un numéro lu ; le signal d'un autre onglet ; un
stockage plein). `tests/plusieurs-onglets-browser.cjs` : deux onglets (deux
pages Playwright) ; un second onglet et le thème, sans bandeau ; une
modification en A, le bandeau en B tout de suite, des modifications en B
(équipes, plan, liens, barème) qui n'écrivent rien, « Recharger » qui montre
la modification de A ; sans l'événement, B qui relit la révision et n'écrit
rien ; une restauration en A, le bandeau en B sans attendre, B qui refuse de
restaurer à son tour, avant la question et après ; la version 2 ouverte à
côté, sans bandeau ; la page de secours qui augmente la révision ; un seul
onglet : le même parcours avec et sans le garde, identique champ par champ.

### Un document qui touche son stockage trop tôt peut en être détaché (correction 22 a)

Deux tests navigateur échouaient de temps en temps, sur l'enregistrement des
données, sur une machine plus lente que celle où ils avaient été écrits :
`tests/plusieurs-onglets-browser.cjs` (le parcours « sans le garde » ne
retrouvait que les clés d'un site vierge) et, bien plus rarement,
`tests/secours-browser.cjs` (« les cases sont revenues »).

**Ce n'est pas un délai trop court.** La page écrit au moment même où elle
accepte un réglage : `ateliers.js` (`enregistrer`), `plan-editor.js`
(`persist`), `flow-center.js` (`save`), `reglages.js` (`enregistrer`) appellent
`localStorage.setItem` dans le geste, sans minuterie. Un réglage changé juste
avant de recharger, de fermer ou de quitter la page est enregistré, avec le
garde et sans lui ; les cases mises de côté par la page de secours reviennent
(`tests/stockage-tot-browser.cjs` le vérifie, sans aucune attente entre le
réglage et le rechargement).

**La cause : un stockage détaché.** Un document qui touche `localStorage`
avant que le navigateur ait fini de l'installer peut se retrouver coupé du
stockage : il ne lit rien de ce qui est enregistré, rien de ce qu'il écrit
n'est gardé, il ne reçoit pas l'événement `storage` des autres onglets, et il
ne s'en remet pas — seul un rechargement le rétablit. Ce qu'il écrit se relit
dans le même document : rien ne signale la coupure. C'est une course dans le
navigateur (Chromium), entre l'installation du document et le premier accès au
stockage ; elle dépend de la machine, et de la façon dont le document arrive
(le premier document d'un onglet, un rechargement, l'arrivée d'un autre
fichier).

- **Le premier test la provoquait lui-même.** Pour ôter le garde, il posait
  au tout début de chaque document un script qui lisait `window.localStorage`
  (`value: window.localStorage`). Quand le document du parcours, ou
  celui qui le relit, était détaché, il ne restait que les clés d'un site
  vierge : celle des équipes, écrite au démarrage, et celles du menu.
- **La page s'y exposait aussi, plus rarement.** Le premier accès au stockage
  de `index.html` et de `accueil.html` était le thème, lu dans un script en
  ligne en tête de page ; celui de `secours.html`, son script en ligne en fin
  de corps. Un site détaché s'ouvre comme un site vierge, et rien de la visite
  n'est enregistré : c'est ce que le second test a vu une fois.

**La mesure.** `node outils/banc-stockage.cjs` (`--passes N`, `--site`)
rejoue la course sur des pages minuscules, dans un dossier temporaire : une
page témoin, qui ne touche le stockage qu'une fois chargée, enregistre une
valeur ; la page à l'essai s'ouvre, est rechargée, puis rejointe depuis un
autre fichier ; elle est comptée détachée si elle ne lit pas la valeur ou si
la page témoin ne lit pas ce qu'elle écrit. Sur la machine de développement,
200 passes par cas (600 documents) :

| Cas | Détachés |
|---|---|
| Un accès au stockage, dans un script posé au tout début du document | 20 / 600 |
| La propriété figée en la lisant (le test des onglets, avant) | 26 / 600 |
| La propriété figée sans la lire (le test des onglets, après) | 0 / 600 |
| `document.cookie` lu, puis l'accès | 0 / 600 |
| Une page qui lit son stockage dans un script en ligne, en tête | 0 / 600 (1 / 1 500 sous charge) |
| … dans un script en ligne, en fin de corps | 1 / 600 |
| … en fin de corps, après avoir lu `document.cookie` | 0 / 600 |
| … dans un script externe, en tête | 0 / 600 |
| … seulement une fois chargée | 0 / 600 |

Sur cette machine, seul le premier document d'un onglet se détache ; les deux
tests y passent donc 30 fois sur 30, seuls, et encore sur un seul cœur occupé
ou avec le navigateur dans un seul processus. Sur une machine où un
rechargement se détache aussi, le parcours « sans le garde » du premier test
— deux documents rechargés — perd ses clés à peu près une fois sur trois.

**La parade** : lire `document.cookie` juste avant le premier accès au
stockage. Cette lecture attend la réponse du navigateur par la voie du
document lui-même : quand elle revient, le document est installé, et le
stockage se raccorde. Elle ne lit ni n'écrit aucune donnée.

### La page ne touche plus son stockage trop tôt (correction 22 b)

**La règle d'enregistrement ne change pas** : un réglage accepté par la page
est écrit dans le geste, avec le garde et sans lui. Ce qui change, c'est le
premier accès au stockage : il ne peut plus détacher le document.

- **Le thème** n'est plus lu dans un script en ligne. `index.html` et
  `accueil.html` appellent `theme-tot.js`, en tête, avant les feuilles de
  style : le thème se pose toujours avant le premier dessin. Ce fichier lit
  `document.cookie`, puis `localStorage`.
- **Le garde** (`stockage.js`, `installer`) lit `document.cookie` avant de
  prendre `localStorage` : il ne dépend pas de `theme-tot.js`.
- **La page de secours** reste autonome — elle ne charge rien du site — :
  son script en ligne commence par cette lecture.
- **La règle**, pour toute page de la version 1 : le premier accès au
  stockage vient après la lecture de `document.cookie` ; un script en ligne
  qui touche le stockage commence par elle. `tests/stockage-tot.test.cjs` la
  tient, page par page.

**Ce que la lecture de `document.cookie` fait.** Rien aux données : le site
ne pose aucun témoin, et la valeur lue est jetée. Elle sert de barrière : le
navigateur n'y répond qu'une fois le document installé, par la voie du
document lui-même ; le stockage, demandé ensuite, se raccorde. Si un
navigateur n'attend pas cette réponse, la page est comme avant la
correction, pas pire.

**Le test des onglets** ôte maintenant le garde sans toucher le stockage : il
fige la propriété `localStorage` de la fenêtre avec son accesseur d'origine,
sans la lire. Ce qu'il vérifie ne change pas. C'était le seul test
navigateur à toucher le stockage dans un script posé au début du document.

**La version 2** (gelée) garde son thème dans un script en ligne : elle
reste exposée, rarement, à un document détaché.

Vérifications — `tests/stockage-tot.test.cjs` : aucune page de la version 1
ne touche le stockage dans un script en ligne sans la lecture juste avant ;
dans `index.html` et `accueil.html`, le premier script qui le touche est
`theme-tot.js`, en tête, avant les feuilles de style ; `theme-tot.js` lit
`document.cookie` puis le thème, et ne casse rien sans stockage ni sans
témoins ; `secours.html` ne charge aucun fichier ; le garde lit
`document.cookie` avant `localStorage`. `tests/stockage-tot-browser.cjs` :
dans les trois pages, le premier accès au stockage vient juste après la
lecture de `document.cookie`, du même script (relevé sans toucher le
stockage) ; le thème sombre est posé avant que le corps de la page existe ;
un réglage changé juste avant de recharger, de fermer ou de quitter la page
est enregistré (les équipes, le plan, les liens, le barème), avec le garde et
sans lui ; les cases de la page de secours reviennent, sans attendre.

### Le document rechargé reçoit les événements du document d'avant (évolution 53)

**Le constat.** Dans un seul onglet de Chrome, depuis un profil vide :
« Restaurer un fichier », oui, la page se recharge ; environ une fois sur
trois, le bandeau « Les données ont changé dans un autre onglet » paraissait
aussitôt, et plus rien ne s'écrivait (un délai changé dans « Réglages ›
Horaires des vols » revenait à 45 après un rechargement). « Remettre l'outil à
zéro », qui écrit puis recharge de même, s'y exposait aussi.

**La cause.** Chrome envoie l'événement `storage` d'une écriture à chaque
document du site ouvert dans le navigateur, sauf à celui qui a écrit, au
moment où son stockage lui confirme l'écriture (Chromium,
`third_party/blink/renderer/modules/storage/cached_storage_area.cc`,
`KeyChanged` puis `EnqueueStorageEvent`, qui exclut seulement la zone de
stockage du document qui a écrit). Le document rechargé n'est pas celui qui
a écrit : quand la confirmation des dernières écritures de la restauration
arrive après qu'il a ouvert son stockage (`theme-tot.js`, en tête), il reçoit
leurs événements, une fois qu'il les écoute. Le garde les prenait pour
l'écriture d'un autre onglet (`stockage.js`, l'écoute de `storage` : `if
(concerne(e.key)) g.signaler();`) : le bandeau, et chaque écriture refusée
ensuite. Rien de nouveau, pourtant : la révision enregistrée était celle que
le document avait lue en s'ouvrant, juste après la restauration.

**La correction.** Un événement `storage` fait relire la révision enregistrée
(`entendre`, dans `creerGarde`) : autre que celle lue, un autre onglet a écrit,
et le bandeau paraît comme avant ; la même, l'événement ne dit rien de
nouveau. Une donnée qui change sans que la révision bouge attend la révision,
qui la suit dans la même série d'événements ; si elle ne vient pas dans la
seconde (un stockage plein, dans l'autre onglet), la donnée seule avertit,
comme avant. Avec deux onglets, rien ne change : l'écriture d'un autre onglet
avance toujours la révision. Aucune donnée écrite ne change.

**Ce qui la rend visible.** Dans le navigateur des tests, la confirmation
arrive toujours avant le rechargement : la course ne se voit pas d'elle-même
(aucun bandeau en 55 restaurations, avec une sauvegarde de 1 Mo ou de 4 Mo,
le processeur freiné ; aucun événement en plus de 150 rechargements d'une page
minimale, la machine chargée, une pression mémoire simulée, un profil sur
disque, une écriture au moment même où la page se quitte). Le test relève les écritures
du document qui restaure et rend leurs événements au document rechargé, tels
que Chrome les envoie, à un moment de son ouverture qui change d'un essai à
l'autre. Avant l'évolution 53 : 15 essais sur 20 en échec (ceux où
l'événement arrive après que la page écoute) ; après : aucun.

**Les autres rechargements.** Seules la restauration et la remise à zéro
rechargent la page (`sim.js`) ; aucun import de classeur ne le fait. L'outil
que la page de secours rouvre après avoir écrit est dans le même cas : la même
correction le couvre.

Vérifications — `tests/plusieurs-onglets.test.cjs` : les événements du
document d'avant, après une restauration et après une remise à zéro, sans
retard ; l'écriture d'un autre onglet, et tout effacé ailleurs, le retard
tout de suite ; une donnée sans révision, le retard après l'attente.
`tests/restaurer-un-onglet-browser.cjs` : 20 restaurations puis 4 remises à
zéro, chacune dans un navigateur neuf, les événements du document d'avant
rendus au document rechargé ; à chaque essai, pas de bandeau, le délai à 50
écrit, la révision avancée, 50 relu après un rechargement.
`tests/plusieurs-onglets-browser.cjs` (deux onglets) ne change pas.

## 12. La batterie passe sans le plan privé (correction 15)

Le dépôt est public : un clone n'a ni le plan privé (`plan-prive/`), ni les
sauvegardes, ni le réel, que `.gitignore` refuse. Sans le plan privé, le plan
rejoué tombait sous les 75 % de la hauteur : la mention « (absent) », ajoutée
au nom de la case du fond, faisait passer l'en-tête du plan sur deux lignes.

**La même mise en page, avec ou sans fond.** Sans fond, la case se lit
« Dessin (absent) » à la place de « Dessin du bâtiment » : la mention prend la
place du nom au lieu de l'allonger (un lecteur d'écran lit toujours « Dessin du
bâtiment (absent) »). L'en-tête du plan n'est jamais plus long sans fond
qu'avec : le plan garde au moins la hauteur qu'il a avec le fond, la même à
1 440 et à 1 024 px, que le test vérifie (v1 et v2).

**Aucun test ne dépend d'un fichier ignoré.** Un test qui a besoin d'un fond
de plan crée une tuile fictive (`tests/plan-fictif.cjs`) : une vue du site
(ses fichiers suivis, rien de ce que `.gitignore` refuse), dans un dossier
temporaire hors du dépôt, avec son propre `plan-prive/` aux tuiles d'un
pixel. `tests/rejeu-browser.cjs` se joue dans deux vues de ce genre, sans plan
et avec la tuile fictive : il ne dépend ni de la présence du plan privé, ni de
son absence, et exige la même mise en page.

**La batterie complète dans un clone propre**, avant chaque commit (skill
`verification-loop`, phase 4b) :

```
node outils/batterie.cjs --a-la-fois auto                  # la copie de travail, sans les fichiers ignorés
node outils/batterie.cjs --commit HEAD --a-la-fois auto    # un commit, dans un worktree Git
```

(`--a-la-fois auto` : plusieurs tests navigateur à la fois, plus bas, « Plusieurs
tests à la fois ».)

L'outil copie le dépôt hors de lui-même, sans ce que `.gitignore` refuse, y
joue les tests Node puis chaque test navigateur, écrit une ligne par test et
« FIN n OK, m ÉCHEC », et garde les journaux dans un dossier temporaire. Il
sort en code 1 si au moins un test échoue, 2 si la batterie ne peut pas se
jouer, 130 si on l'interrompt. Un test qui dépendrait d'un fichier ignoré y
échoue, comme dans tout clone. Avant le commit, la copie de travail emporte
aussi les fichiers nouveaux non ignorés ; après, `--commit HEAD` montre un
fichier oublié au `git add`. Playwright vient de l'environnement (installé
globalement, ou `NODE_PATH`) : un `node_modules/` du dépôt est ignoré, la copie
ne l'a pas.

Vérifications — `tests/batterie.test.cjs` : sur un dépôt Git fictif, la copie
sans les fichiers ignorés (les liens restent des liens), les tests Node puis
navigateur, un échec qui se voit et son journal, un commit joué dans un
worktree retiré ensuite, l'interruption, et les codes de sortie de l'outil
(0, 1, 2).
`tests/rejeu-browser.cjs` : sans le plan privé et avec la tuile fictive. La
batterie complète, dans un clone propre.

### Plusieurs tests à la fois (PROMPT 48)

**Ce qui prend le temps.** Mesurée un par un le 2026-12-01, sur une machine à
4 cœurs et 16 Go, la batterie dure 1 h 24 : la suite Node, une demi-minute
(1 603 tests, que `node --test` joue déjà à plusieurs) ; les 213 tests
navigateur, tout le reste (83,7 min ; médiane 16 s, moyenne 24 s, le plus long
175 s). Dans un test navigateur moyen, le lancement du navigateur, avec
l'ouverture et la fermeture des pages, ne prend que 0,2 s (1 %) ; le
chargement des pages, 1,5 s (6 %) ; les attentes fixes (`waitForTimeout`),
15,4 s (65 %) ; le reste, 6,5 s (28 %) : les attentes d'une condition, les
calculs dans la page, les clics, Node et Playwright. Un test attend bien plus
qu'il ne calcule : une machine à plusieurs cœurs peut en jouer plusieurs à la
fois.

La durée de chaque test navigateur, sur cette passe, est dans
`outils/batterie.cjs` (`DUREES`), celle de la suite Node aussi
(`DUREE_NODE`) : elles servent à partager la liste en tranches équilibrées.
Pour les remesurer : une passe un par un, puis la durée de chaque ligne « OK »
ou « ÉCHEC ». Un test absent de la table compte pour la médiane des mesures.

**L'option `--a-la-fois N`.** Sans elle, rien ne change : un test après
l'autre, les mêmes lignes, la même ligne finale, le même code de sortie. Avec
elle, la suite Node se joue d'abord, seule, comme avant ; puis N tests
navigateur tournent en même temps, chacun dans son propre processus et son
propre navigateur, avec le même délai qu'un par un (un quart d'heure).
`--a-la-fois auto` prend une fois et demie le nombre de cœurs de la machine,
arrondi, au moins 1, au plus 8 : 3 pour 2 cœurs, 6 pour 4 cœurs, 8 pour 6 cœurs
et plus (retouche 48.1). Un test navigateur attend pendant les deux tiers de son
temps : il peut en tourner plus que de cœurs.

```
node outils/batterie.cjs --commit HEAD --a-la-fois auto
node outils/batterie.cjs --commit HEAD --a-la-fois 6
```

Ce qu'elle garantit :
- les mêmes tests qu'un par un, dans une copie propre, sans les fichiers
  ignorés ;
- une ligne par test, avec sa durée, dans l'ordre de la liste et non dans
  l'ordre d'arrivée : la ligne d'un test s'écrit dès que ceux d'avant ont la
  leur ;
- la même ligne finale, « FIN n OK, m ÉCHEC », suivie du nombre de tests
  rejoués seuls, et le même code de sortie (0, 1, 2, 130) ;
- des tests qui ne se partagent rien (plus bas).

**Quand un test est rejoué seul.** Un test en échec quand il tourne avec
d'autres prend la ligne « À REJOUER nom (n s) : en échec à plusieurs, rejoué
seul à la fin ». Une fois tous les tests joués, chacun de ceux-là est rejoué
seul, une fois, l'un après l'autre. S'il passe seul, il compte OK, et la
batterie le dit à part : « OK, rejoué seul : nom (n s) ». S'il échoue seul, il
compte ÉCHEC : « ÉCHEC, rejoué seul : nom (n s) ». La ligne finale donne le
nombre de tests rejoués seuls (« FIN 213 OK, 1 ÉCHEC, 3 rejoués seuls ») : un
test qui ne passe que seul est fragile, la batterie ne le cache pas. Son
journal à plusieurs reste (`nom.log`), à côté de celui du rejeu
(`nom.seul.log`). Interrompue (Ctrl-C, SIGTERM), la batterie ne lance plus
aucun test, attend ceux qui tournent, ne rejoue rien et le dit.

**Les tests joués seuls (retouche 52.3 e).** Une courte liste, `SEULS` dans
`outils/batterie.cjs` : les tests qui mesurent la vitesse de la page et ne se
mesurent pas juste quand d'autres tests chargent la machine. Elle contient
`direct-ips-browser.cjs` (les images par seconde de la vue en relief, garde-fou
à 30), et lui seul. À plusieurs, un test de la liste ne tourne pas avec les
autres : il se joue seul, un par un, après les tests joués ensemble et avant
les tests rejoués ; sa ligne le dit, « OK   nom (n s, joué seul) » ou « ÉCHEC
nom (n s, joué seul) ». En échec, il compte ÉCHEC sans être rejoué ; il ne
compte jamais parmi les tests rejoués seuls de la ligne finale, qui garde sa
forme. L'en-tête dit combien de tests se jouent seuls, et lesquels (« ; 1 test
joué seul, après les autres : direct-ips-browser.cjs », ou « ; aucun test joué
seul » dans une tranche qui n'en a pas) ; la première ligne de `--lister` aussi.
La liste ne touche pas au découpage : un test de la liste est dans une seule
tranche, et s'y joue seul. Un par un, rien ne change.

**Rien n'est partagé.** Aucun test n'ouvre de port : les pages s'ouvrent en
`file://`. Chacun lance son propre navigateur (`chromium.launch`, jamais un
profil persistant) : Playwright lui crée un profil et un dossier de
téléchargements temporaires. Les fichiers temporaires des tests sont dans un
dossier à eux (`mkdtemp`) ou portent leur numéro de processus. La copie n'est
que lue : le seul test qui y écrit (`tests/charte-budget-browser.cjs`, sa dette)
ne le fait qu'avec `--reecrire`, que la batterie ne passe jamais. Reste le
dossier des captures : les tests de captures écrivent tous dans
`$ORY_CAPTURES` quand il est donné, et deux d'entre eux y écrivent des noms qui
commencent pareil (« 18-… »). À plusieurs, chaque test reçoit donc, par son
environnement, son propre sous-dossier (`$ORY_CAPTURES/<nom du test>`), sans
que le test change. Sans `$ORY_CAPTURES`, chacun crée déjà son dossier
temporaire.

**Les tranches : `--tranche K/N`.** La batterie ne joue que la tranche K des N
tranches de la liste des tests navigateur : une batterie se partage entre
plusieurs fils, chacun sur sa machine. L'option se combine avec
`--a-la-fois`. Le découpage est stable (le même pour un même commit) et
équilibré d'après les durées mesurées (`DUREES`) : du plus long au plus court,
chaque test va à la tranche la moins chargée. Chaque tranche garde l'ordre de
la liste ; mises bout à bout, les N tranches font la liste entière, sans
doublon ni oubli. La suite Node ne se joue que dans la tranche 1, qui compte sa
durée d'avance. La ligne finale dit la tranche : « FIN tranche 2/4 : n OK,
m ÉCHEC ». `--lister` écrit les tests navigateur de la tranche (sans tranche,
de toute la liste), un par ligne, sans rien jouer.

```
node outils/batterie.cjs --commit HEAD --tranche 2/4 --lister
node outils/batterie.cjs --commit HEAD --tranche 2/4 --a-la-fois auto
```

**Sur la machine de la mesure** (4 cœurs, 16 Go ; « auto » y donne 6), le
2026-12-01, sur un même commit : un par un, 1 h 25 ; 3 à la fois, 30 min ;
6 à la fois, 17 min, sans test rejoué ; 8 à la fois, 15 min, sans test rejoué ;
10 à la fois, 14 min, et deux tests en échec à plusieurs, OK seuls
(`calage-browser.cjs`, `planche-browser.cjs`) : leurs attentes fixes ne
suffisent plus quand la machine est chargée. Au-delà de 8, des tests se mettent
à échouer : c'est le plafond de « auto ». Sur une machine à 2 cœurs, 3 à la
fois passent sans rejeu (35 min environ, contre 1 h 20 un par un).

## 13. Les indicateurs de charge (évolution 12)

Pour chaque équipe et chaque service : combien de personnes sont présentes, au
travail, en pause ou sans travail à chaque moment de la journée, et ce que ça
donne pour le jour (exigences K3 à K8 du cahier des charges).

### Le module

`moteur/indicateurs.js`, sans navigateur : `OrlyIndicateurs.journee(resultat,
args)` lit le résultat d'une journée et ses arguments (les équipes telles que
le moteur les a reçues, la règle de poste générale). Il ne change rien au
calcul. Le moteur expose seulement ce que le module ne pouvait pas déduire :
les pauses prises de chaque équipe (`pausesPrises`) et l'instant où chaque lot
est prêt (`pret`). Sans ces deux champs, la journée est celle d'avant, champ
par champ (`tests/non-regression.test.cjs`).

### Les créneaux

Ils font 15 minutes, alignés sur l'heure, sur l'horloge du jour de travail :
une équipe à J−1 se place sur son propre jour (06:00 de la veille compte
06:00), comme dans le bilan de la période (§ 9). Un service a donc une série
par jour de travail où ses équipes travaillent (`services[].jour`). Les
mesures sont en personnes, fraction du créneau comprise (une personne présente
la moitié d'un créneau compte 0,5) :

- **présents** : les personnes dont le poste couvre le créneau, du début de
  poste à la fin de présence, prolongée jusqu'à la fin du travail en cas
  d'heures sup. Une plonge par vol n'en fait plus (évolution 18) : ses
  personnes sont présentes jusqu'à la fin de leur présence. Une mise à disposition compte présente à
  son heure et son jour saisis, pour sa présence. Un handling compte les
  chauffeurs de son plan (§ 4) ou de ses créneaux saisis ; sans vacation,
  « sans objet » ;
- **au travail** : les personnes d'une équipe pendant qu'un de ses lots est en
  cours, pauses prises retirées ; au robot, l'équipe pendant que la ligne
  tourne ; à la plonge, les personnes de chaque tunnel pendant qu'il lave (au
  débit, celles des tunnels qui tournent) ;
- **en pause** : pendant les pauses prises (au robot, les arrêts de sa ligne
  en font partie : le moteur les lui fait prendre comme des pauses) ;
- **sans travail** : présents − au travail − en pause, équipe par équipe ;
- **en appui ou à disposition** (correction 16) : les personnes des équipes
  d'appui et des mises à disposition, présentes sans travail propre. Dans
  chaque créneau, présents = au travail + en pause + sans travail + en appui
  ou à disposition, sauf au handling : ses chauffeurs sont présents, mais ses
  trois autres catégories sont sans objet. Sans équipe d'appui ni mise à
  disposition, la catégorie est « sans objet » ;
- **en file** : le nombre de lots prêts à commencer (tous leurs fournisseurs
  ont livré) mais pas encore commencés. Un lot sans fournisseur est prêt dès
  l'arrivée de son équipe. À la plonge par vol, les vols revenus qui attendent
  leur tunnel ; au débit, « sans objet » ;
- **terminés** : les unités finies dans le créneau (un lot fini à 11:15 compte
  dans le créneau de 11:00) : les repas des commandes d'un lot à la main, les
  plateaux au robot, les vols lavés à la plonge (au débit, les unités lavées),
  les vols chargés au handling ; les vols servis par une équipe dont tous les
  lots sont des catégories par compagnie (« @… » : armement, dotation, roulés
  couverts), ceux de la compagnie de chaque lot ce jour-là (correction 16).

### Par équipe et par jour

- **disponible** (correction 16), pour toutes les équipes = personnes ×
  (présence − les pauses vraiment prises) + heures sup, en minutes ×
  personnes (`heuresSupPersonnes` ; une plonge par vol n'en a plus,
  évolution 18). Une pause du réglage que l'équipe
  n'atteint pas (elle n'a pas assez travaillé) reste disponible, « sans
  travail » ; au robot, les arrêts de sa ligne sont des pauses prises. Une
  plonge ne prend pas de pause dans le moteur : ses tunnels lavent sans
  arrêt, heures sup comprises, et rien n'est retiré de sa présence. C'est un
  choix du moteur, que les indicateurs ne corrigent pas. Avant la correction
  16, le disponible retirait toutes les pauses du réglage et la plonge
  pouvait passer 100 % ;
- **occupation** (K3) = minutes au travail ÷ disponible, en minutes ×
  personnes : pour une équipe à la main ou un robot, c'est la même chose
  qu'en minutes ; à la plonge, seules les personnes d'un tunnel qui lave sont
  au travail. Elle ne dépasse jamais 100 % ;
- **consommé sur disponible** (K6) = homme-minutes de ses lots ÷ (disponible
  + les minutes des renforts reçus). Les homme-minutes d'un lot à la main sont
  celles du barème ; au robot et à la plonge, sa durée × les personnes qui le
  tiennent ; d'un lot coupé à la fin de la présence, la part faite (pas toute
  la demande). Il ne dépasse jamais 100 % ;
- **débit** (K5) = unités terminées ÷ heures au travail, dans l'unité de
  l'équipe ; au handling, vols chargés ÷ heures de chargement (la réunion de
  ses chargements : un camion qui charge trois vols ne compte qu'une fois) ;
  une équipe dont tous les lots sont des catégories par compagnie (« @… »),
  vols servis ÷ heures au travail, en « vols » (un vol servi par deux
  catégories d'un même lot compte une fois) ; sans vol de ses compagnies
  ce jour-là, « sans objet » (« aucun vol de ses compagnies ce jour-là »).
  Ces heures sont dites à part (`heuresDebit`) : la période les additionne ;
- **file la plus longue** (K4), et son premier instant ; l'attente de
  l'équipe (ses minutes à attendre un amont, du matériel, sa ligne).

### Par service et par jour

- **ETP présents** (K8) = Σ personnes × présence ÷ présence du réglage
  général, comme la charge de l'évolution 11 (a) (sans présence : une par
  personne) ;
- **heures au travail** : la somme des minutes × personnes au travail ;
- **pic de personnes au travail** et **pic de présents**, avec le début de
  leur premier créneau ;
- **occupation pondérée** par les personnes : Σ occupation × personnes ÷ Σ
  personnes, sur les équipes qui en ont une.

### Sur une période

Le bilan de la période (§ 9) gagne `indicateursCharge` :

- **par jour de travail et par service** (`joursTravail[].services[id]`) : les
  ETP présents, les heures au travail, les unités terminées, les pics de
  personnes au travail et de présents avec leur créneau, l'occupation
  pondérée par les personnes, et les créneaux. Les créneaux d'un jour de
  travail rassemblent les journées de vols qui y travaillent (J−2, J−1, J),
  comme le bilan : la cuisine à J−1 des vols du 3 et le montage à J des vols
  du 2 comptent tous deux le 2, sur la même horloge ;
- **par jour de travail et par équipe** (`joursTravail[].equipes[id]`) :
  l'occupation, le consommé sur disponible, le débit, la file la plus longue,
  l'attente, et ce qui les fait (minutes × personnes au travail et
  disponibles, homme-minutes, unités, heures au travail) ;
- **par mois et sur la période** (`mois[]`, `periode`), sur les jours complets
  seulement : par service, les totaux (ETP, heures au travail, unités) et
  leurs moyennes par jour, l'occupation pondérée de tous ces jours, le plus
  haut pic avec sa date et son créneau, la moyenne des pics ; par équipe,
  l'occupation (Σ au travail ÷ Σ disponible), le consommé (Σ homme-minutes ÷
  Σ disponible), le débit (Σ unités ÷ Σ heures du débit : au handling, ses
  heures de chargement), la plus longue file avec sa date.

Ce qu'il faut savoir pour les lire :

- une **moyenne** se fait par jour complet de la période (ou du mois), comme
  le reste du bilan : un jour où le service ne travaille pas y compte pour 0 ;
- une mesure « sans objet » un jour (les heures au travail d'une mise à
  disposition) compte 0 dans un total ; l'occupation et les pics, eux, restent
  « sans objet » (`null`) ;
- l'**occupation d'un service** sur un mois ou la période est, comme sur un
  jour, la moyenne des occupations de ses équipes, jour par jour, pondérée par
  leurs personnes ; celle d'une **équipe** est Σ au travail ÷ Σ disponible. Les
  deux diffèrent quand une équipe a, un jour, une présence plus courte (son
  occupation de ce jour-là pèse autant que celle d'un jour plein) ;
- à pics égaux, le plus haut pic de la période est celui du premier jour.

Chaque journée de vols garde ses indicateurs dans son extrait
(`journees[].extrait.indicateursCharge`) : ceux de ses équipes, et les
créneaux de ses services par jour de travail. Le reste du bilan ne change
pas, champ par champ : une période jouée avant l'évolution 12 (des extraits
sans indicateurs) donne le même bilan qu'avant, et des cumuls vides. Une
période sans journée les a vides aussi. Soixante journées de 50 vols
s'extraient et se mettent au bilan en moins de 2 s sous Node (bien moins, en
pratique ; la simulation de chaque journée, inchangée, n'est pas comptée).

### Dans la page

La page Planning (Résultats › Planning des équipes, version 1) montre la
charge de la journée affichée dans le planning des équipes (`charge-vue.js`,
`charge.css`) ; depuis l'évolution 14 (c), chaque courbe est en tête du groupe
de son service, en petit, sur l'échelle de ses barres (`planning-vue.js`), et
le tableau des équipes est sous le planning :

- par service, une courbe : les présents (un trait), les personnes au travail
  (une aire) et, en dessous, ce qui attend son équipe (des barres, à leur
  propre échelle : des lots, à la plonge des vols revenus) ; le pic des
  personnes au travail est marqué et écrit (« pic N au travail à HH:MM »),
  avec le plus haut des présents et de la file. Une équipe à J−1 se place la
  veille, comme ses barres du planning. Survoler un créneau ouvre sa bulle :
  ses six mesures. Le trait du rejeu y passe aussi ;
- le tableau des équipes : occupation, consommé sur disponible, débit, file
  la plus longue (et son instant), attente. Un cas sans objet s'écrit « sans
  objet », sa raison au survol. Il est replié par défaut (« Le tableau des
  équipes (N) », correction 16) : avec une unité réelle, il faisait plusieurs
  écrans et le planning était loin dessous. Un clic l'ouvre ; ce navigateur
  se souvient du choix (une préférence d'affichage) ; sans stockage
  (navigation privée), il reste replié.

Les couleurs sont celles du design system : l'aire au travail dans la
couleur de l'équipe du planning, la file dans celle de l'attente ; le thème
sombre suit. La page Période a deux mesures de plus, par jour de travail et
par service : le **pic au travail** et l'**occupation**. Sur une ligne Moyenne,
la moyenne des pics des jours complets (l'occupation de tous ces jours) ; le
pic, en personnes, n'a plus de ligne Total (évolution 15 d). Un pic ne
s'additionne pas d'un service à l'autre : la colonne « Unité » (évolution
15 d) réunit les services créneau par créneau (`OrlyPeriode.chargeDeLUnite`,
lu dans le bilan sans rien y ajouter), et l'occupation de l'unité pondère
toutes ses équipes par leurs personnes. Avec ces deux mesures, un clic sur
un jour ouvre sa journée de vols dans la page Planning ; avec les autres,
Les chiffres, comme avant. La journée de vols du même jour n'est pas tout son
jour de travail : ses équipes à J−1 travaillent la veille.

Les nombres sont ceux de `moteur/indicateurs.js`, pour les arguments mêmes du
calcul de la journée : la page et les outils appellent le même module. Rien
d'autre ne change : ni la Synthèse, ni le menu, ni la version 2.

### Les exports

- **Le classeur de la journée** (Lisez-moi, Charge, Créneaux) : la vue
  Charge de la page Planning a son bouton « Exporter la charge (Excel) » ;
  `node outils/simuler-journee.cjs --xlsx charge.xlsx sauvegarde.json
  vols.csv` écrit le même (`echanges-charge.js`). Une journée sans date prend
  la date du calcul, et le Lisez-moi le dit.
- **Le classeur de la période** (§ 9) gagne les feuilles Charge (jour de
  travail × équipe, de chaque journée de vols) et Créneaux (jour de travail ×
  service × créneau, journées de vols réunies), après Équipes, et leurs
  définitions dans le Lisez-moi ; depuis la page et `simuler-periode --xlsx`.
- **Le JSON des outils** : `simuler-journee` rend `indicateursCharge` à côté
  de `resultat`, qui ne change pas ; `simuler-periode` les rend dans le bilan
  et pour chaque journée de vols (`journees[].indicateursCharge`).

Les heures sont de vraies dates Excel ; un cas sans objet reste une case vide,
sa raison dans la colonne `Sans objet`. Les colonnes : `FORMATS_EXCEL.md`, § 6.

### Sans objet

Les cas sans objet sont dits (`sansObjet`, avec la raison), pas mis à 0. Une
mise à disposition et une équipe d'appui n'ont pas d'occupation, ni de
travail, de pause ou de file : elles comptent dans les présents de leur
service, dans sa catégorie « en appui ou à disposition » et dans ses ETP. Le handling compte ses vols chargés et, quand il
a des vacations, ses chauffeurs présents ; le reste est sans objet.

### Les renforts

Les renforts (§ 5) comptent dans les totaux du jour, chez l'équipe qui prête
et chez celle qui reçoit, mais pas dans les créneaux : le résultat ne dit pas
quand ils ont lieu. Chez l'équipe qui prête, ses minutes × personnes prêtées
s'ajoutent à son travail (et à son occupation) : ce sont ses personnes qui
travaillent. Chez celle qui reçoit, elles sont dites à part (`renfortsRecus`),
et le travail qu'elles font compte dans ses homme-minutes consommées ; leurs
minutes s'ajoutent donc au disponible de son consommé, qui ne passe plus 100 %
(correction 16). Ajoutées aussi à son travail, elles compteraient deux fois
dans les heures au travail du service : son occupation reste celle de ses
personnes.
Pendant qu'elle prête, l'équipe qui prête compte « sans travail » dans ses
créneaux.

### Limites

- Une pause du poste qui tombe quand l'équipe n'a rien à faire n'est pas
  « prise » : elle compte « sans travail », et reste dans le disponible.
- La plonge ne prend pas de pause dans le moteur : son occupation se lit sur
  toute sa présence.
- Les mesures d'un créneau sont des moyennes sur ses 15 minutes : un pic d'une
  minute s'y lit atténué. La file la plus longue, elle, se lit à l'instant.
- Une unité finie compte dans le créneau qui finit à son heure de fin ou après,
  jamais avant celui où son travail a commencé.
- Une équipe qui mêle des lots de repas et de catégories par compagnie compte
  ses repas : les vols de ses lots « @… » n'y entrent pas.

Vérifications — `tests/indicateurs.test.cjs` : une équipe de 2 personnes, un
lot de 600 homme-minutes (au travail, en pause, sans travail, créneau par
créneau ; occupation 300 ÷ 465 ; consommé 600 ÷ (2 × 465) ; pic au travail 2 à
06:00) ; deux équipes qui se chevauchent ; un lot prêt à 07:00 pour une équipe
occupée jusqu'à 09:00 (en file 1 de 07:00 à 09:00) ; un robot et un tunnel de
plonge ; une mise à disposition et une équipe d'appui (sans objet) ; le
handling, et un camion qui charge trois vols ; une équipe à J−1 ; les renforts ;
un robot dont la ligne s'arrête ; les heures sup ; une équipe sans personne ; la
somme des « au travail » ; la non-régression ; et, sur les journées de
référence, des mesures qui tiennent ensemble et des pauses prises qui font le
temps d'arrêt. `tests/indicateurs-periode.test.cjs` : une équipe à J−1
compte au jour des vols − 1, un jour de travail rassemble J−1 et J ; par
équipe et par jour de travail ; un jour incomplet sort des moyennes, la somme
sur la période égale la somme des jours complets, le plus haut pic est celui
des jours complets ; sans indicateurs dans les extraits, le bilan est celui
d'avant, champ par champ ; le débit du handling sur la période et une mise à
disposition sans objet ; un mois puis l'autre, et une période vide ; soixante
journées de 50 vols en moins de 2 s. `tests/charge-browser.cjs` (une unité et
des vols fictifs) : la courbe de chaque service en tête de son groupe du
planning, sur l'échelle de ses barres (même largeur, même départ ; évolution
14 c) ; les indicateurs de la page égaux à ceux de l'outil
pour la même sauvegarde ; une courbe par service, le pic marqué (la cuisine à
J−1, la veille) ; le tableau des équipes et ses « sans objet » ; la bulle d'un
créneau ; les couleurs, en clair et en sombre ; un nom d'équipe piégé qui
reste du texte ; la page Période, ses deux mesures, ses totaux et moyennes,
et le clic qui ouvre la page Planning ; le classeur de la charge qui se
télécharge ; le tableau replié par défaut, ouvert d'un clic avant d'être lu,
le choix gardé, un stockage qui refuse. `tests/charge-export.test.cjs` : le classeur de la journée (une
ligne par équipe, les pourcents, la cuisine à J−1 datée de la veille, « sans
objet » vide et dit) ; la feuille Créneaux (les sommes, les créneaux sur
l'horloge du jour de travail, pas de ligne vide) ; relu par `tableur.js`,
déterministe, une journée sans date ; la période (les deux feuilles après
Équipes, les autres inchangées, « Jour complet », les créneaux réunis ; sans
indicateurs, le classeur d'avant) ; les outils (le JSON, `--xlsx`, les appels
mal formés). `tests/indicateurs-definitions.test.cjs` (correction 16,
journées fictives) : une plonge qui lave sans pause jusqu'à la fin de sa
présence (disponible 3 × 480, occupation ≤ 100 % ; son dernier vol s'arrête,
évolution 18) ; une équipe à la main qui
n'atteint pas sa deuxième pause ; un service avec une équipe d'appui et une
mise à disposition (les quatre catégories font les présents, créneau par
créneau) ; l'armement de l'unité fictive (débit en vols par heure ; sans vol,
« sans objet ») ; un lot qui sert deux catégories d'une compagnie (ses vols
comptés une fois) ; une équipe qui reçoit des renforts et une équipe
surchargée, son lot coupé (consommé ≤ 100 %) ; la
non-régression sur les journées de référence (`tests/indicateurs-definitions.attendu.json`,
les indicateurs d'avant la correction).

## 14. Lire l'export Winrest tel quel (évolution 13)

L'utilisateur importe tel quel l'export « Flights » de Winrest (l'onglet
« Flights » d'un export-flights `.xlsx`, ou un CSV aux mêmes colonnes). Le
site en tire le programme de vols daté de l'évolution 10, sans retraitement à
la main, avec un rapport d'import (exigences D9 et D11 du cahier des charges).

> ⚠ Les listes propres à l'unité (compagnies exclues, numéros de vol exclus,
> vols fictifs, codes compagnie) sont des **réglages** de l'utilisateur :
> jamais dans le code, les tests ou la doc. Les exemples ci-dessous sont
> fictifs. Un export réel ne va jamais dans le dépôt (`.gitignore` refuse
> `*.xlsx`, `*winrest*` et `*Winrest*` ; c'est pourquoi les fichiers de
> l'évolution s'appellent `import-flights`).

### Le module

`moteur/import-flights.js`, sans navigateur (`OrlyWinrest` dans la page) :
`convertir(lignes, regles, { fichier })` prend les lignes de l'onglet
« Flights » (en-têtes en première ligne) et les règles d'import, et rend
`{ vols, rapport }` : le programme daté (un objet par vol, aux colonnes du CSV
daté) et le rapport. `lignesDeLExport(feuilles)` trouve l'onglet « Flights »
d'un classeur lu par `tableur.js` (le nom sans casse ; une seule feuille, ou
un CSV : la table elle-même). `versCsv(vols)` écrit le CSV daté, que l'import
de la page et `simuler-periode` lisent tels quels. La page et l'outil
appellent ce même module : un seul chemin de calcul.

### Les règles, dans cet ordre

1. **Les colonnes se trouvent par leur en-tête** (sans casse ni accents) :
   Date (jj/mm/aaaa), Delivery No, Flight No, ICAO, ETD (hh:mm), Statut,
   Guest type, Guest qty. Les autres colonnes sont ignorées : les prix et les
   montants ne sont ni gardés, ni affichés, ni exportés. Une colonne manquante
   refuse le fichier entier, en la nommant. Une cellule de date ou d'heure
   d'Excel (un nombre) se lit aussi.
2. **Une livraison (Delivery No) = un vol.** Sa date, son Flight No et son
   ICAO sont ceux de sa première ligne ; son heure, la plus tôt de ses ETD.
3. **Guest qty se compte une fois** par livraison et par Guest type : il est
   répété sur chaque ligne de prestation. La première quantité écrite compte ;
   une case vide ne dit rien (elle ne compte pas pour 0 si une autre ligne
   donne la quantité).
4. **Les classes** : une table Guest type → classe (BC, PC, YC, CREW,
   SPML BC, SPML PC, SPML YC, ou « ignoré »). Par défaut : ECONOMY → YC ;
   BUSINESS et FIRST → BC ; PREMIUM → PC ; CREW, PNC, PNT et CDB → CREW ;
   ECO SPML → SPML YC ; BUSINESS SPML → SPML BC ; PREMIUM SPML → SPML PC.
   Le type se compare en capitales, les espaces réduits. Tout autre type, ou
   un type vide, est ignoré et listé au rapport avec ses quantités ; un type
   que la table dit « ignoré » l'est sans être listé.
5. **Les statuts exclus** : par défaut, Cancelled (sans tenir compte de la
   casse).
6. **Les ICAO exclus et les Flight No exclus** : deux listes, en égalité
   exacte. Par défaut, vides.
7. **Les codes compagnie** : une table ICAO → compagnie du programme. Sans
   entrée, l'ICAO tel quel.
8. **Le vol_id** : le Flight No, les espaces réduits (au début et à la fin
   retirés, une suite d'espaces ramenée à un seul), sans suffixe d'équipage
   final (« CREW » ou « CEW », précédé ou non de points ou d'espaces) :
   « NR 101.CREW » donne « NR 101 ». Deux vols du même jour au même vol_id :
   le deuxième prend « -2 », le troisième « -3 », dans l'ordre des heures puis
   des vol_id. La numérotation se fait en dernier, après les règles 9 et 10 ;
   les vols fictifs ne sont pas numérotés.
9. **Un vol sans repas** (toutes classes à 0, SPML compris) est écarté et
   listé au rapport.
10. **Les réserves** : un Flight No qui contient le mot réglé (par défaut
    « RESERVE », sans tenir compte de la casse) n'est pas un vol. Ses repas
    rejoignent le premier vol, par heure, de la même compagnie le même jour.
    Sans vol de la compagnie ce jour-là, la réserve est écartée et listée.
11. **Les vols fictifs quotidiens** : une liste de règles { Flight No exact,
    compagnie, vol_id, heure, Guest types à sommer, classe (YC par défaut) }.
    Chaque jour qui a au moins un vol gardé, chaque règle crée un vol. Sa
    quantité est la somme des Guest qty de ces types sur les lignes de ce
    Flight No ce jour-là (une fois par livraison et par type), quel que soit
    leur statut : ces lignes de production sont souvent au statut annulé. Un
    jour sans ligne donne un vol à 0 : il est au rapport (« hors du
    programme »), mais pas au programme, car le CSV daté refuse un vol sans
    repas (comme la règle 9 ; un tel vol n'y ferait aucun travail). Ces
    Flight No ne donnent aucun autre
    vol. Un même Flight No peut nourrir deux vols fictifs (deux classes) ;
    deux vols fictifs au même vol_id sont refusés. Une ligne de production
    sans date ne compte pour aucun jour : elle se signale.
12. **Le programme sort trié** par date, heure, vol_id, aux colonnes du
    programme daté : date, vol_id, compagnie, type_avion (vide), sens (DEP),
    heure_std, heure_sta (vide), nb_BC, nb_PC, nb_YC, nb_CREW, nb_SPML,
    nb_SPML_BC, nb_SPML_PC, nb_SPML_YC ; nb_SPML est la somme des trois.

Les vol_id et les compagnies se comparent caractère par caractère, jamais
selon la langue du navigateur : la page et l'outil rendent le même ordre.

### Le rapport d'import (D11)

- le fichier et la période qu'il couvre (premier et dernier jour de ses
  livraisons, nombre de jours), même si rien n'est gardé ;
- les lignes lues (sans les lignes vides), les livraisons et leur nombre par
  statut ;
- les vols gardés, par jour et par compagnie, avec leurs repas par classe ;
- les livraisons écartées, leur nombre par motif (statut, ICAO exclu,
  Flight No exclu, sans repas, réserve sans vol) et leur liste (date,
  Flight No, Delivery No, motif) ;
- les Guest types ignorés, leurs quantités et le nombre de livraisons ;
- les réserves fondues (la réserve, le vol qui la reçoit, ses repas) ;
- les vol_id suffixés (« -2 », « -3 ») ;
- les vols fictifs créés, jour par jour, avec leur quantité ;
- les points à vérifier : dans une même livraison, une date, un Flight No,
  un ICAO, un statut ou une Guest qty qui change d'une ligne à l'autre (la
  première ligne compte ; l'écart se signale une fois par livraison) ; une
  ligne de production sans date.

Les trois mots de D11 s'y lisent ainsi : **acceptées**, les vols gardés ;
**ambiguës**, les points à vérifier (et, à côté, les types ignorés, les
réserves fondues, les vol_id suffixés) ; **rejetées**, les livraisons
écartées avec leur motif.

### Les refus

Le fichier entier est refusé, sans rien importer, et le message dit où :

- une colonne manquante (« colonne « ETD » absente de l'onglet Flights ») ;
- une ligne illisible, nommée par son numéro dans l'onglet, même annulée :
  Delivery No vide, date illisible (le 31/02 compris), ETD illisible,
  Guest qty qui n'est pas un entier positif ou nul écrit en chiffres
  (« 1,000 », « 1.5 », « 1e2 » sont refusés : séparateur ou notation
  ambigus) ;
- un vol gardé sans date, sans Flight No, sans ICAO ou sans aucune ETD,
  nommé par sa livraison ; une livraison écartée (statut, exclusion, sans
  repas) n'a besoin de rien de tout cela ;
- un vol_id en double le même jour après la numérotation (un vrai « X-2 » à
  côté d'un « X » numéroté) ;
- un vol fictif dont le vol_id existe déjà ce jour-là parmi les vols gardés ;
- une règle mal formée ou inconnue (une sauvegarde forgée, un réglage de
  l'outil), nommée ; deux clés d'une table qui se confondent (« eco » et
  « ECO ») aussi.

Un texte du fichier qui porte le nom d'une propriété d'objet (« constructor »,
« __proto__ ») reste un texte : les tables se lisent clé par clé.

### Dans la page

Vols › Programme des vols : sous « Importer vos vols », l'import « Export
Winrest (Flights) » (un `.xlsx` de 30 Mo au plus, ou un CSV aux mêmes
colonnes). Pas de page de plus dans le menu. (Depuis l'évolution 19 e, un seul
bouton, « Importer des vols », reconnaît l'export à ses en-têtes : README,
« La page des vols montre les vols ».)

- Le programme obtenu remplace le programme daté comme un import de CSV
  daté (le même code le relit : `UI.parseFlights`), et le compte rendu de
  l'import dit la période et les vols de chaque jour. Avant de remplacer des
  vols importés, la page pose la question que pose déjà « Revenir aux vols
  d'exemple » ; sur les vols d'exemple, elle ne la pose pas. L'import des vols
  (Excel ou CSV), lui, ne pose pas de question : il reste tel quel.
- Le rapport d'import s'affiche sous l'import : les totaux, puis les listes
  repliées (vols gardés par jour et par compagnie, livraisons écartées,
  points à vérifier, Guest types ignorés, réserves fondues, vol_id suffixés,
  vols fictifs ; 300 lignes au plus par liste, toutes dans le classeur). Il se
  lit aussi quand rien n'est gardé : il dit pourquoi. Il se télécharge en
  classeur (`echanges-import-flights.js`), compressé comme ceux de la
  correction 16 (c) : un Lisez-moi (le fichier, la période, les totaux,
  acceptées, ambiguës, rejetées), puis une feuille par liste.
- La section repliée « Règles d'import Winrest » règle : les statuts exclus,
  les ICAO exclus, les Flight No exclus (une valeur par ligne), les codes
  compagnie (« ICAO = compagnie », un par ligne), la table des Guest types
  (une classe par type ; ajouter, retirer), le mot des réserves et les vols
  fictifs (un petit tableau ; ajouter, retirer). Chaque modification se
  valide et s'enregistre ; refusée, elle se dit sous le champ, et le champ
  reprend la valeur gardée.
- Le texte venu du fichier ou des règles passe par l'échappement HTML ; les
  couleurs et les espacements sont ceux du design system (`import-flights.css`),
  en clair et en sombre.

Un export de 50 000 lignes (30 jours, 1 800 vols) se lit et se convertit en
moins de 10 s dans la page.

### L'outil

```
node outils/importer-flights.cjs EXPORT.xlsx [sauvegarde.json] [--rapport rapport.json] [--xlsx rapport.xlsx] > programme.csv
node outils/simuler-periode.cjs sauvegarde.json programme.csv > periode.json
```

Le même module que la page : les règles viennent de la sauvegarde si on la
donne (`reglesDeLaSauvegarde` : la clé `ory-import-winrest-v1`, validée comme à
la restauration ; une sauvegarde d'avant, sans elle, donne les défauts), sinon
des défauts. Le programme sort au format du CSV daté, que `simuler-periode`
lit tel quel ; le résumé du rapport sur la sortie d'erreur ; `--rapport`, le
rapport en JSON ; `--xlsx`, le classeur de la page, compressé. Un fichier
refusé, ou rien de gardé : rien sur la sortie, la raison, code 1 (quand rien
n'est gardé, le rapport demandé s'écrit quand même : il dit pourquoi) ; un
appel mal formé (une option sans valeur ou répétée, une sortie qui
écraserait l'export, la sauvegarde ou l'autre sortie) : l'usage, code 2, rien
d'écrit. Les formats : `FORMATS_EXCEL.md`, § 7.

### Les règles, réglables et sauvegardées

Les règles d'import se gardent dans la clé `ory-import-winrest-v1`, dans leur
enveloppe : `{ schema: "ory-import-winrest", version: 1, regles }`, les
règles complètes (chaque champ écrit, la classe d'un vol fictif comprise).
Elles partent dans « Tout sauvegarder » et reviennent par « Restaurer » :

- elles sont validées comme les autres parties, avant que rien ne soit
  écrit : une règle invalide ou inconnue refuse la sauvegarde entière, et le
  message dit laquelle (« règles d'import Winrest, vol fictif 1 : l'heure
  s'écrit HH:MM. ») ;
- une sauvegarde d'avant, sans la clé, se restaure : la question le dit, la
  clé est retirée, et les règles par défaut reviennent (pas celles qui
  étaient dans le navigateur) ; le retrait vient après la validation de
  toutes les parties, comme les écritures ;
- dans le navigateur, la clé se valide à la lecture : abîmée (une autre
  version, une règle forgée), elle se lit comme les règles par défaut, et
  l'erreur se dit ; une règle invalide ne s'enregistre pas ;
- le garde des onglets (correction 14) la protège comme les autres données.

Dans la page, `Sim.winrest.regles()` rend `{ regles, erreur }` et
`Sim.winrest.enregistrer(regles)` valide puis enregistre.

Vérifications — `tests/import-flights.test.cjs`, sur des exports fictifs
calculés à la main (compagnies et vols inventés, une colonne de prix dans
chaque export) : chaque règle de 1 à 12 a son cas ; une même Guest qty
répétée sur dix lignes de prestation compte une fois ; deux livraisons du même
Flight No le même jour donnent « X » et « X-2 », un Flight No suffixé
« CREW » rejoint le même vol_id et prend « -3 » à son heure ; une réserve
fondue et une réserve orpheline ; un vol fictif dont les lignes sont toutes au
statut annulé, un jour sans ligne à 0, un jour sans vol gardé sans vol
fictif, un vol fictif au vol_id d'un vol gardé refusé ; les règles 8, 9 et
10 ensemble (une réserve rejoint le vol sans suffixe, jamais un vol sans
repas) ; un type de convive inconnu, ignoré et au rapport ; chaque colonne
manquante refusée ; aucun prix dans la sortie ni dans le rapport ; le CSV
relu par l'import daté de la page ; les écarts d'une livraison signalés une
fois ; une Guest qty vide qui ne compte pas ; un tri qui ne dépend pas de la
langue ; les refus qui nomment la ligne ou la livraison ; des textes
« constructor » et « __proto__ » ; des règles forgées ; 50 000 lignes
fictives converties en moins de 10 s (environ 0,1 s), et un an d'export avec
réserves et vols fictifs en moins de 3 s.
`tests/import-flights-regles.test.cjs` (évolution 13 b) : la clé et
l'enveloppe ; l'aller-retour à l'identique ; une enveloppe ou une règle
invalide refusée, nommée ; la clé dans les parties de « Tout sauvegarder »,
retirée si elle manque. `tests/import-flights-sauvegarde-browser.cjs` : les
défauts sans clé ; des règles fictives enregistrées dans leur enveloppe ;
« Tout sauvegarder », une règle invalide puis une règle inconnue refusées sans
rien remplacer (une autre partie valide non plus), une sauvegarde sans les
règles mais dont une autre partie est invalide refusée sans retirer les
règles, tout effacer et restaurer à l'identique ; une sauvegarde d'avant qui
rend les défauts, et la question qui le dit ; une clé abîmée lue comme les défauts, l'erreur
dite ; une règle invalide qui ne s'enregistre pas.
`tests/import-flights-browser.cjs` (évolution 13 c, un export fictif avec une
colonne de prix) : l'import à côté de celui des vols ; le programme daté
chargé ; le rapport sous l'import, ses totaux, ses listes repliées ; un
Flight No et un Guest type piégés qui restent du texte ; aucun prix ; le
classeur du rapport, compressé, relu ; les règles (une exclusion, un code
compagnie, un vol fictif ajouté, un Guest type ajouté puis retiré, un Guest
type piégé de guillemets et de chevrons, des refus sous le champ, sous la
bonne ligne quand il y a deux vols fictifs) ; des règles gardées illisibles
(l'alerte, l'import refusé) ; le réimport, la question, « Non » qui ne change
rien et le dit ; une
colonne manquante et un fichier de plus de 30 Mo refusés ; 50 000 lignes en
moins de 10 s ; les couleurs, en clair et en sombre.
`tests/import-flights-classeur.test.cjs` : les totaux, les feuilles du
classeur, de vraies dates, aucun prix, un rapport vide.
`tests/importer-flights.test.cjs` (évolution 13 d) : un export fictif tiré des
départs de l'unité fictive des tests (deux jours, deux prestations par type,
un vol annulé, une colonne de prix) ; avec la sauvegarde et ses codes
compagnie, le CSV du module ; `simuler-periode` qui le lit tel quel ; sans
sauvegarde, ou une sauvegarde d'avant, les défauts ; `--rapport` et `--xlsx`
(compressé, relu) ; aucun prix ; les refus (l'appel, une option sans valeur
ou répétée, une sortie qui écraserait l'export ou la sauvegarde — rien n'est
écrit —, une colonne manquante, une règle forgée dans la sauvegarde, un fichier qui n'est pas une sauvegarde, un
fichier de plus de 30 Mo, un export où rien n'est gardé).
