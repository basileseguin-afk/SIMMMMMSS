# Piloter le site depuis Excel — les classeurs

Le site s'échange avec Excel en trois classeurs, un par sujet, plus un petit
classeur des horaires tiré de celui des ateliers :

| Classeur | Où | Ce qu'il porte |
|---|---|---|
| **Ateliers** | Organisation (Chemins, Cases, Qui prépare quoi) › `⇩ Cases et chemins` / `⇧ Importer` | équipes, horaires, fabrications, tunnels, compagnies × classes, parcours, matériel |
| **Horaires** | Équipes › Services et équipes › `⇩ Horaires` / `⇧ Importer` | l'heure et le jour de début de chaque case, seuls |
| **Barème** | Équipes › Plus › Barème par service › `⇩ Temps de travail` / `⇧ Importer` (ou la fiche de chaque service) | heures de travail **par vol** (d'une personne), par service et par compagnie × classe ; rendement, poste |
| **Vols** | Vols › Vols › `⇩ Exporter les vols (Excel)` / fichier à importer | départs et retours |
| **Période** (résultats, version 1) | Résultats › Synthèse › `Exporter les résultats` › « La période, en Excel » ; `node outils/simuler-periode.cjs … --xlsx` | les résultats d'une période simulée, jour par jour ; à lire, pas à réimporter (§ 4) |

Pour convertir des exports Winrest dans ces formats avec Claude, voir
[`CONVERTISSEURS.md`](CONVERTISSEURS.md) (deux prompts prêts à l'emploi : vols et man-hours).

**Le plus simple est toujours le même geste : exporter, modifier dans Excel,
réimporter.** Chaque classeur porte une feuille « Lisez-moi » qui redit ses
règles.

## Les mots des classeurs (version 1, évolution 19 a)

Depuis l'évolution 19 (a), la version 1 dit un seul mot par chose, et ses
classeurs aussi : ils **écrivent les nouveaux mots** et **relisent encore les
anciens** — un classeur exporté avant se réimporte tel quel. La version 2,
gelée, écrit toujours les anciens.

| Où | Avant (et en version 2) | Aujourd'hui (version 1) |
|---|---|---|
| nom de feuille | `Barème` | `Temps par vol` |
| nom de feuille | `Cases` | `Récap des équipes` |
| nom de feuille | `Ateliers` | `Équipes` |
| en-tête de colonne | `Case` | `Équipe` |
| en-tête de colonne | `Atelier` | `Équipe` |
| en-tête de colonne | `Heures de travail` (feuille « Heures propres ») | `Heures pour la journée` |

Dans la suite de ce document, « la feuille Ateliers », « la colonne Atelier »
ou « le classeur du barème » désignent la même feuille, la même colonne, le
même classeur sous leur nom d'avant. Ce qui ne change pas : les autres
feuilles et les autres en-têtes ; **les données** (le nom d'une équipe, même
si elle s'appelle « Atelier ») ; la façon d'écrire une valeur (`permanente`
pour une mise à disposition toujours ouverte, `ouvert 07:00-18:00` pour une
mise à disposition ouverte de 7 h à 18 h) ; les fichiers CSV des vols. Le
« Lisez-moi » de chaque classeur est écrit avec les nouveaux mots.

Une feuille d'avant n'est renommée à la lecture que si son nouveau nom est
libre dans le classeur ; si les deux en-têtes (l'ancien et le nouveau) sont
présents dans une feuille, l'ancien est lu.

## Les mots du métier des fichiers de vols (version 1, évolution 43 a)

Depuis l'évolution 43 (a), les fichiers de vols de la version 1 (le classeur des
vols, le modèle CSV et le CSV daté, la feuille « Vols » du classeur des mois
passés, le programme daté de `outils/importer-flights.cjs`) **écrivent les mots
du métier** et **relisent encore les anciens**, sans avertissement. La casse,
les accents, les espaces en trop et l'apostrophe (’ ou ') ne comptent pas :
« heure de depart », « HEURE  DE DÉPART » et « Heure de départ » se valent.

| Avant | Aujourd'hui (version 1) |
|---|---|
| `date` | `Date` |
| `vol_id` | `Vol` |
| `compagnie` | `Compagnie` |
| `type_avion` | `Avion` |
| `sens`, valeurs `DEP` et `RET` | `Départ ou retour`, valeurs `départ` et `retour` |
| `heure_std` | `Heure de départ` |
| `heure_sta` | `Heure d’arrivée` |
| `heure_eta` | `heure_eta` (inchangé : son mot reste à décider, décision du 11/12) |
| `nb_BC`, `nb_PC`, `nb_YC`, `nb_CREW`, `nb_SPML` | `Business`, `Premium`, `Économie`, `Équipage`, `Repas spéciaux` |
| `nb_SPML_BC`, `nb_SPML_PC`, `nb_SPML_YC` | `Repas spéciaux Business`, `Repas spéciaux Premium`, `Repas spéciaux Économie` |
| `date`, `secteur`, `rôle`, `heures réalisées titulaires`… (feuille « Heures ») | les mêmes, une majuscule en tête : `Date`, `Secteur`, `Rôle`, `Heures réalisées titulaires`… |

- Un fichier aux anciens mots se lit exactement comme avant ; un fichier écrit
  aux nouveaux se relit en ce qui a été écrit. Les valeurs `DEP`, `RET`,
  `départ`, `retour` se lisent avec ou sans majuscule, avec ou sans accent.
- Un refus nomme la colonne telle qu'elle est écrite dans le fichier, entre
  guillemets (« Ligne 2 : « Sens » attendu : départ ou retour ») ; une colonne
  qui manque se nomme par son mot du métier (« Colonnes manquantes :
  « Économie » »).
- Un CSV se lit en UTF-8, sinon en Windows-1252 (ce qu'Excel écrit d'un « CSV
  (séparateur : point-virgule) ») : les mots du métier ont des accents. Les
  modèles CSV commencent par une marque d'ordre des octets, pour qu'Excel les
  ouvre avec leurs accents.
- La lecture reste celle des modules communs avec la version 2 (`ui-model.js`,
  `echanges.js`), qui ne changent pas : `vols-mots.js` ramène la ligne
  d'en-tête et les valeurs « départ », « retour » aux mots d'avant juste avant
  elle, et récrit les en-têtes du classeur juste après son écriture. La version
  2, gelée, écrit et lit toujours les anciens mots.
- Les vols d'exemple se nomment « Vols d’exemple » dans les exports aussi
  (« Jeu de démonstration » avant).

## Règles communes

- **Un service** s'écrit par son **nom sur le plan** (`MONTAGE`,
  `RÉCEPTION / APPROS`) ou par son **identifiant** (`prepa`, `appros`). La casse
  et les accents ne comptent pas.
- **Une compagnie × classe** s'écrit `AF/BC`. Classes : `BC`, `PC`, `YC`,
  `CREW` (équipage), `SPML` (repas spéciaux).
- **Une heure** s'écrit `HH:MM`. Une heure saisie dans Excel, qui la range en
  fraction de jour, est comprise aussi.
- **Un nombre décimal** peut s'écrire avec une virgule : `12,5`.
- **Le travail s'écrit en heures** (depuis le 08/10) : heures décimales de
  travail d'une personne, `0,25` pour un quart d'heure, `1,5` pour une heure et
  demie. Les classeurs exportés les donnent au dix-millième d'heure : les
  réimporter tels quels ne change rien. Un classeur d'avant, en minutes (colonne
  « Minutes par vol », feuilles « Man-minutes » et « Man-minutes par vol »), se
  relit toujours, en minutes. Les **durées** (handling, plonge par vol, pauses,
  présence) restent en minutes.
- **Oui / non** : `oui`, `non`, `x`, `vrai`, `faux`, `1`, `0`.
- Une colonne marquée **« (info) »** est donnée pour lire : elle est ignorée à
  l'import.
- Les **en-têtes** se lisent sans tenir compte de la casse ni des accents. Les
  lignes vides sont ignorées.
- **Un import refusé ne change rien.** Il dit, en une fois, toutes les lignes à
  corriger, avec le nom de la feuille et le numéro de ligne tel qu'Excel l'affiche.
- **Un import réussi est annulable** (bouton `↶`).
- Le format `.xlsx` est lu et écrit. Un `.xls` (Excel 97-2003) doit être
  réenregistré en `.xlsx`. Le barème et les vols acceptent aussi le **CSV**.
- **Les classeurs de résultats sont compressés** (version 1, correction 16) :
  celui de la période (§ 4), de la charge de la journée (§ 6) et du calage
  (§ 5), depuis la page et depuis les outils. Leurs entrées sont compressées
  (deflate, comme Excel les écrit lui-même) : sous Node, par zlib ; dans le
  navigateur, par `CompressionStream("deflate-raw")`. Un navigateur qui ne l'a
  pas écrit le classeur sans compression, comme avant. Le contenu ne change
  pas, et la lecture prend les deux : un classeur d'avant, non compressé, se
  relit toujours. Deux mois fictifs de 50 vols par jour : environ 14 Mo avant,
  une dizaine de fois moins après (`classeur-compresse.js` ; `tableur.js`,
  commun aux deux versions, ne change pas). Les autres classeurs (ateliers,
  barème, vols, horaires…) restent non compressés.

---

## 1. Le classeur des ateliers

### Feuille « Ateliers » — obligatoire

Une ligne par équipe. **Le nom est la clé** : les autres feuilles s'y réfèrent.
Un nom n'est unique que dans son service (depuis le 08/10 : l'équipe « CRL » de
la Dotation et celle de la Cuisine). Quand deux services ont une équipe de même
nom, sa clé est **« nom · SERVICE »** (`CRL · DOTATION`), partout dans le
classeur ; l'import la relit, et un nom seul ambigu est signalé avec la clé à
écrire.

| Colonne | Sens |
|---|---|
| Atelier | nom (unique dans son service), ou « nom · SERVICE » s'il est en double |
| Service | nom ou identifiant du service |
| Type | `manuel`, `robot`, `plonge`, `mise à disposition` ou `handling` ; en version 1 (évolution 42), aussi `chaîne manuelle` : une équipe qui prépare, avec son minimum pour tourner (« Effectif mini robot ») et ses postes de travail (« Postes de travail ») — la casse et les accents ne comptent pas. Le code d'avant refuse ce type (« type inconnu ») |
| Personnes | effectif (vide pour une mise à disposition) |
| Pauses | `10:00-10:15; 12:00-12:30` |
| Poste réglementaire | `oui` : pauses de régime et durée de présence s'appliquent |
| Présence (min) | vide = celle du réglage général |
| Emporte du matériel | `oui` si l'atelier consomme du matériel propre |
| Ligne robot | robot seulement : `partagée` (défaut, une ligne pour tous les robots du service) ou `propre` (un second robot) |
| Arrêts de la ligne | robot seulement : `12:15-13:00; …`, chaque jour, pour toute la ligne |
| D'un bloc avec | équipe qui prépare seulement : le service de l'étape d'avant qu'elle fait aussi, d'un bloc, pour ses commandes (ex. `PRÉPA` dans une case de Montage) ; vide = chacune sa case. En version 1, depuis l'évolution 45 (c), la colonne « D'un bloc avec » remplace « À la chaîne avec », son nom d'avant et celui de la version 2, qui se lit encore. Une version plus ancienne ne la connaît pas et l'ignore, sans le dire : l'équipe y fait sa seule case |
| Ne travaille que si | équipe qui prépare : `AF ≥ 6 vols` (ou `>=`, `au moins`), `toutes ≥ 300 repas` ; vide = tous les jours. Plonge (version 1, banc d'essai — [`BANC_ESSAI.md`](BANC_ESSAI.md), § 6) : `sale ≥ 1 à 22:00`, elle ne vient que si ce sale attend à cette heure (`sale` seul : 1 u, à son début) ; `retard non absorbé (par Plonge matin)`, elle ne vient que si cette équipe de la plonge ne peut pas absorber le lendemain le retard de la journée (sans parenthèse : la plonge qui commence le plus tôt) |
| Sinon, commandes à | avec la colonne précédente : le nom d'une autre équipe du même service, qui reprend ses commandes les jours sans |
| Sinon, personnes à | le nom de l'équipe qui reçoit ses personnes ; vide = celle qui reprend ses commandes ; `aucune` = ses personnes ne viennent pas, l'autre équipe absorbe la charge |
| Débit robot (plateaux/h) | robot seulement |
| Effectif mini robot | robot ; en version 1, aussi chaîne manuelle (évolution 42) : son minimum pour tourner, un nombre entier de personnes, ou vide (à saisir : la chaîne est gardée, et « Contrôles » le dit) ; une autre valeur refuse le classeur. Le minimum vaut 1 au moins (évolution 45 a) : 0 se lit comme vide, la chaîne est « à compléter » |
| Plafond plonge (u/h) | plonge seulement ; vide = aucun plafond |
| Permanent | mise à disposition seulement : `oui` = toujours servie |
| Identifiant | facultatif ; garde la trace de l'atelier d'un import à l'autre |
| Vols en même temps | handling seulement : combien de vols il prépare à la fois (1 par défaut) |
| Pas avant départ (h) | handling seulement : il ne commence pas un vol plus tôt (3 h par défaut) |
| Compagnies chargées | handling seulement : `toutes`, ou `AF, TX` |
| Vagues | mise à disposition non permanente : `J-1 14:00; J 04:00` ; vide = celles du site. Elle prime sur « Horaires », qui ne donne que la première. Ouverte comme une boutique (Permanent = oui) : `ouvert 07:00-18:00` |
| Postes de travail | équipe qui prépare ou robot (version 1, banc d'essai — [`BANC_ESSAI.md`](BANC_ESSAI.md), § 5) : ses postes de travail ; les renforts ne la portent pas au-delà. Pour un robot ou une chaîne manuelle (évolution 42) dont l'effectif est calculé, ils plafonnent aussi cet effectif, de son minimum à ce maximum (évolution 21 b, `BANC_ESSAI.md` § 10) ; un maximum sous le minimum ne s'applique pas, et un avis « à corriger » le dit. Vide = pas de limite. La colonne n'est écrite que si une équipe en a ; sans elle, l'import garde ceux du site |
| Ordre des lots | équipe qui prépare ou robot (version 1, banc d'essai — [`BANC_ESSAI.md`](BANC_ESSAI.md), § 8) : `souple` (un lot prêt n'attend pas un lot en retard) ou `strict` (l'ordre de la liste) ; vide = le réglage général. La colonne n'est écrite que si une équipe a le sien ; sans elle, l'import garde celui du site |

**Une équipe Robot à shifts** (version 1, évolution 47) : le classeur porte son
premier shift, l'équipe elle-même (ses colonnes ici, son heure d'arrivée et son
jour dans la feuille « Horaires ») ; ses shifts suivants ne s'y écrivent pas : ils
restent dans la sauvegarde (son entrée `ory-shifts-v1`). Le classeur ne change
pas de format.

### Feuille « Fabrications »

Ce que fait chaque atelier, **dans l'ordre**. Une ligne par lot.

| Atelier | Ordre | Compagnies × classes |
|---|---|---|
| Cuisine matin | 1 | `AF/BC` |
| Cuisine matin | 2 | `DL/BC + DL/PC` |

- Plusieurs classes dans un même lot se séparent par `+` : elles sortent ensemble.
- **Ajouter une compagnie × classe à un atelier, c'est ajouter une ligne.** Si
  elle n'est pas au programme de vols, elle est déclarée d'office, et l'import
  le dit ; ses volumes viendront du prochain import des vols.
- Les lots sont rangés par `Ordre` ; un `1,5` se glisse entre `1` et `2`.

### Feuille « Heures propres »

Les heures de travail qu'une case fixe pour une commande, **pour toute sa
journée** (tous ses vols), **à la place du barème**, pour elle seule. Une ligne
par valeur fixée ; une commande absente reprend le barème.

| Atelier | Compagnie × classe | Heures de travail |
|---|---|---|
| Cuisine TX BC/PC | `TX/BC` | 1,5 |

Feuille absente : les valeurs du site restent. L'ancienne feuille « Man-minutes »
(colonne « Man-minutes », en minutes) se relit toujours.

### Feuille « Tunnels »

Les tunnels d'une plonge : `Atelier`, `Tunnel`, `Débit (u/h)`, `Personnes`,
`Actif`.

### Le fichier des heures de travail (Équipes › Heures de travail)

Un fichier de **paramétrage** du barème, pour les grosses modifications :
« ⇩ Heures de travail », modifier dans Excel, « ⇧ Importer ».

- **Heures par vol** : `Compagnie`, `Classe`, `Vols (info)`, puis une
  colonne par service (son nom). Chaque case : les heures de travail d'un vol de
  cette commande dans ce service, pour une personne. Égale à la valeur « Toutes
  compagnies » de sa classe, ou vide : elle la suit ; une autre valeur devient
  propre à la compagnie. Un fichier d'avant (feuille « Man-minutes par vol », en
  minutes) se relit toujours.
- **Toutes compagnies** : `Classe`, puis une colonne par service : la valeur
  commune de chaque classe, en heures par vol (en minutes dans un fichier
  d'avant). Vide : aucune.
- **Personnes** : `Case`, `Service (info)`, `Commandes (info)`, `Personnes` :
  l'effectif de chaque case qui prépare ces commandes. Le nom de la case est la
  clé. Une case partagée n'a qu'une ligne : son effectif vaut pour toutes ses
  commandes.
- Seuls les services présents en colonne changent. Les heures fixées dans
  une case d'équipe ne sont pas dans ce fichier (classeur des cases, feuille
  « Heures propres »).

### Le fichier des cases (Équipes › Horaires des équipes)

Une feuille **Cases**, une ligne par case : `Case` (la clé), `Service (info)`,
`Type (info)`, `Jour` (`J`, `J-1`…), `Départ` (HH:MM), `Personnes`,
`Commandes, dans l’ordre`, `Vagues`, `Fin prévue (info)`.

- `Commandes, dans l’ordre` : `TX/BC → TX/PC + AF/PC` — TX BC d'abord, puis
  TX PC et AF PC **ensemble**. Seules les équipes et les robots en ont. Une
  commande écrite dans deux cases du même service va à celle où elle est
  nouvelle ; nouvelle dans les deux, c'est une erreur.
- `Vagues` : pour une mise à disposition, `ouvert 07:00-18:00` (ouverte chaque jour, comme une boutique ; « ouverte de 7h à 18h » se lit aussi), `J-1 14:00; J 04:00` (à heures fixes), ou `permanente` (toujours ouverte).
- Le handling reste au jour `J`.

### Feuille « Débits robot » (classeur des cases)

Le débit d'une compagnie × classe sur un robot : `Atelier`, `Compagnie × classe`,
`Débit (plateaux/h)`. Absente : le débit du robot (colonne « Débit robot » de la
feuille Ateliers). Dans le fichier des man-minutes, la feuille **Robot** dit la
même chose (`Case`, `Compagnie` — `toutes` pour le débit du robot —, `Classe`,
`Débit (plateaux/h)`).

### Feuille « Handling »

Les durées d'un handling, une ligne par compagnie : `Atelier`, `Compagnie`,
`Minutes par vol`. `toutes` : la durée des compagnies sans ligne. Une durée, pas
des man-minutes : l'effectif ne la raccourcit pas. Un handling n'a pas de ligne
dans « Fabrications » : il charge des vols, pas des commandes.

| Atelier | Compagnie | Minutes par vol |
|---|---|---|
| Handling | toutes | 30 |
| Handling | AF | 45 |

Feuille absente : les durées du site restent. Le handling travaille le jour J
des vols : dans « Horaires », son jour est `J` ; un `J-1` est refusé.

Colonnes `Aller (min)` (du quai à l'avion) et `Retour (min)` (de l'avion à
l'unité) : le trajet du camion, autour de `Minutes par vol` (charger l'avion).
Colonne `Vols par camion` : propre à une compagnie (ligne `toutes` : celui de
toutes). Feuille Ateliers : `Vols par camion` (celui de toutes, 1 en général)
et `Camions disponibles` (vide : pas de limite).

Colonne `Courrier` (`long` ou `court`) : une compagnie long courrier prend
« Chauffeurs long courrier » chauffeurs par vol (2 par défaut), une court
courrier « Chauffeurs court courrier » (1) — deux colonnes de la feuille
Ateliers. Une compagnie long courrier sans durée propre a une ligne, minutes
vides.

**Handling 24 h/24** (version 1, banc d'essai — [`BANC_ESSAI.md`](BANC_ESSAI.md),
§ 3). Quand un handling a des réglages par compagnie pour ses tournées, la
feuille porte cinq colonnes de plus : `Escale (min)` (de l'arrivée de l'avion à
son départ ; vide : pas de déchargement), `Préparation au quai (min)`,
`Déchargement (min)`, `Vidage au quai (min)` — `toutes` pour les compagnies
sans ligne — et `Véhicule` (`VL` : un petit camion ; `camion` : un gros). Sans
ces colonnes, l'import garde les réglages du site ; avec elles, il les
remplace. La case « 24 h/24 » et les réglages des tournées (marge avant le
départ, d'un avion à l'autre, flotte de VL…) n'ont pas de colonne : l'import
les garde tels qu'ils sont sur le site. De même pour le calcul des chauffeurs
au plus juste (`BANC_ESSAI.md`, § 4) : son mode et ses réglages n'ont pas de
colonne, et « Chauffeurs long courrier » / « court courrier » se modifient sans
les perdre.

| Atelier | Compagnie | … | Escale (min) | Préparation au quai (min) | Déchargement (min) | Vidage au quai (min) | Véhicule |
|---|---|---|---|---|---|---|---|
| Handling | toutes | … | 90 | 10 | | 15 | |
| Handling | SUD | … | 45 | | | | VL |

Les tournées par vagues (version 1, banc d'essai, évolution 8 —
[`BANC_ESSAI.md`](BANC_ESSAI.md), § 3) ajoutent leurs colonnes à la feuille,
chacune écrite seulement si un handling a ce réglage :

| Colonne | Sens |
|---|---|
| `VL à partir de` | HH:MM (ou une heure Excel) : les départs de cette compagnie partent en VL à partir de cette heure, en gros camion avant. Propre à une compagnie : refusée sur la ligne `toutes`. `VL` dans `Véhicule` : en VL toute la journée. |
| `Vols par VL` | Comme `Vols par camion`, pour une tournée en VL : les départs de la compagnie qu'elle sert au plus, une vague (1 ou plus ; vide : comme en camion). `toutes` : les compagnies sans ligne. |
| `Quai par vol en plus (min)` | La préparation au quai d'une tournée qui sert plusieurs vols, en plus, par vol de plus (vide : 0). `toutes` : les compagnies sans ligne. |
| `Minutes par vol en VL`, `Déchargement en VL (min)` | Charger, décharger un avion servi en VL (vide : `Minutes par vol` et `Déchargement (min)` de la compagnie). `toutes` : les compagnies sans ligne. |
| `Échange sur l’avion` | `oui` : chaque avion de cette compagnie est déchargé puis chargé dans la même visite, quelle que soit son escale (vide ou `non` : comme avant). Propre à une compagnie : refusée sur la ligne `toutes`. |

Sans la colonne, l'import garde les valeurs du site ; avec elle, il les
remplace (vide : plus de réglage pour cette compagnie).

### Feuille « Chauffeurs »

Les créneaux de chauffeurs d'un handling, le jour J : `Atelier`, `Début`,
`Fin`, `Chauffeurs`. Deux créneaux qui se chevauchent s'additionnent ; un
créneau qui finit avant son début passe minuit. Un vol attend d'avoir ses
chauffeurs libres ; sans créneau, le handling charge « Vols en même temps »
vols à la fois (feuille Ateliers). Feuille absente : les créneaux du site restent.

| Atelier | Début | Fin | Chauffeurs |
|---|---|---|---|
| Handling | 03:00 | 11:00 | 6 |
| Handling | 11:00 | 20:00 | 3 |

Colonne `Véhicule` (handling 24 h/24, version 1) : `VL` pour des chauffeurs
de petit camion, `camion` (ou vide) pour un gros. Elle n'est écrite que si un
créneau est en VL.

### Feuille « Plonge par vol »

Une plonge dont la colonne `Plonge par vol` vaut `oui` (feuille Ateliers) lave
les vols qui reviennent, un par tunnel qui tourne, dans l'ordre des retours.
Une ligne par compagnie : `Atelier`, `Compagnie`, `Minutes par vol` — le temps
qu'un tunnel normal met à laver un de ses vols ; `toutes` pour les autres.
Feuille Tunnels, colonne `Vitesse (×)` : combien de fois plus vite qu'un
tunnel normal (2 : deux fois plus vite ; 1 ou vide : normal).

### Feuille « Classes »

Les compagnies × classes : `Compagnie`, `Classe`, `Parcours`, `Retirée`, puis
trois colonnes (info).

- `Parcours` vide : la classe suit le parcours de sa classe (feuille suivante).
- `Retirée` = `oui` : elle n'est plus à fabriquer. Une classe retirée mais encore
  fabriquée dans « Fabrications » est refusée : c'est une contradiction.
- Une ligne absente du programme de vols est une compagnie × classe **ajoutée**.

**Avec la liste des compagnies de l'unité** (version 1, évolution 26 b), les
colonnes ne changent pas. À l'export, la feuille porte l'état que le calcul
lit : les classes du programme que la liste n'a pas sont « Retirée » = `oui`,
celles de la liste qui ne sont pas au programme sont des lignes ajoutées. À
l'import, la liste suit la feuille : une classe retirée la quitte (une
compagnie dont toutes les classes sont retirées reste dans la liste, sans
classe) ; une ligne ajoutée y entre, et sa compagnie à la suite des autres
si elle n'y était pas. Réimporté sans changement, le classeur laisse la liste
telle qu'elle était. Sans liste, la feuille se lit comme avant.

### Feuille « Parcours »

Un parcours est un **diagramme de nœuds** : une ligne par **lien**, « De » livre
« Vers ».

| Parcours | De | Vers |
|---|---|---|
| Complet | RÉCEPTION / APPROS | LÉGUMERIE |
| Complet | LÉGUMERIE | CUISINE |
| Complet | CUISINE | PRÉPA |
| Complet | PRÉPA | MONTAGE |
| Complet | PLONGE | DOTATION |
| Complet | DOTATION | MONTAGE |
| Complet | MAGASIN | MONTAGE |

Un service qui reçoit plusieurs liens (ici le montage) attend qu'ils aient tous
livré. Une ligne dont la colonne « Vers » est vide pose un service dans le
parcours sans le relier encore. Un service ne se livre pas lui-même.

L'ancienne écriture est encore lue : colonnes `Branche` et `Étapes`, les étapes
séparées par `>` (ou `→`), par exemple `PLONGE > DOTATION > MONTAGE`. Elle est
convertie en liens à l'import.

### Feuille « Parcours par classe »

Le parcours par défaut de `BC`, `PC`, `YC`, `CREW` et `SPML`.

Les heures de début ne sont plus dans cette feuille mais dans « Horaires ».
Un ancien classeur qui porte encore les colonnes `Début` et `Jour` ici est lu
comme avant.

### Feuille « Horaires »

Une ligne par atelier, **dans l'ordre de la journée**. Seules `Atelier`,
`Jour` et `Début` sont lues.

| Colonne | Sens |
|---|---|
| Atelier | nom de l'atelier (la clé : ne pas le changer ici) |
| Jour | `J` le jour du départ des vols, `J-1` la veille, `J-2`… jusqu'à `J-7` (`0`, `-1` sont lus aussi). **Plonge** : le jour se compte depuis l'arrivée des retours — `J-1`, `J` ou `J+1` (le lendemain) ; `J+1` est refusé pour toute autre équipe |
| Début | heure d'arrivée de l'équipe, `HH:MM`, de `00:00` à `23:59` |
| Service (info), Personnes (info), Fin prévue (info), Prépare (info) | pour se repérer ; la fin prévue est celle de la journée calculée à l'export |

Un atelier sans ligne garde son heure du site ; un atelier nouveau, créé dans
« Ateliers » sans ligne ici, commence à `06:00`, jour `J`. Une heure au-delà
de `23:59` est refusée : on écrit l'heure du jour et on change la colonne Jour.

### Le petit classeur des horaires (`⇩ Horaires`)

La feuille « Horaires » seule, avec son « Lisez-moi ». C'est le fichier à
ouvrir pour **décaler des équipes** : changer les heures dans Excel, puis
`⇧ Importer`. Le site reconnaît un classeur sans feuille « Ateliers » et **ne
change que les heures** : cases, commandes, chemins et réglages ne bougent
pas. Il demande confirmation en nommant les cases décalées, recalcule la
journée, et l'import est annulable. Un atelier inconnu, un horaire en double,
un jour ou une heure illisible : l'import est refusé en entier.

### Feuille « Matériel »

`Boucle du matériel active`, `Stock propre à l'ouverture`, `Délai après
atterrissage (min)`, `Retours à la plonge` (`programme`, `J+1` ou `planche` ; « J+2 » ou « lendemain » sont lus J+1)
et `Unités par vol` pour chaque classe. La planche elle-même a son fichier
(ci-dessous).

`Sale de la veille (u)` (version 1, banc d'essai — [`BANC_ESSAI.md`](BANC_ESSAI.md),
§ 6) : le sale que la journée d'avant n'a pas lavé, en unités ; vide ou 0,
rien. La ligne n'est écrite que pour un nombre : une liste de vols rendue par le
banc reste celle du site.

### Feuille absente, partie conservée

Seule « Ateliers » est obligatoire. **Une feuille absente laisse la partie
correspondante telle qu'elle est sur le site** : on peut n'envoyer que
« Ateliers » et « Fabrications ».

---

## 2. Le classeur du barème

### Feuille « Barème »

| Service | Compagnie | Classe | Heures par vol | Vols au programme (info) | Valeur appliquée (info) |
|---|---|---|---|---|---|
| CUISINE | `*` | BC | 0,5833 | | |
| CUISINE | AF | BC | *(vide)* | 4 | 0,5833 |
| CUISINE | CRL | BC | 0,7 | 1 | 0,7 |

- **Heures par vol** : les heures de travail que coûte **un vol** de cette
  compagnie dans cette classe, dans ce service, pour une personne (0,7 h =
  42 min). La journée de la classe vaut ces heures fois son nombre de vols.
  **Le nombre de passagers n'y entre pas.** Un classeur d'avant, avec une
  colonne « Minutes par vol », se relit toujours, en minutes.
- **Compagnie `*`** : la valeur commune à toutes les compagnies qui n'en ont pas
  de propre.
- **Heures vides** : pas de valeur propre, la valeur commune s'applique. La
  colonne « Valeur appliquée (info) » dit laquelle.
- L'export propose une ligne par compagnie × classe **et par service de son
  parcours** : exactement ce qu'une étude de temps doit renseigner.
- **L'import remplace le barème entier.**
- Un service qui reçoit au moins une valeur propre à une compagnie passe, sur le
  site, en **saisie par compagnie × classe** (une grille) ; les autres restent
  en saisie par classe. Le classeur, lui, a toujours la même forme.

### Feuille « Réglages » — facultative

`Rendement`, `Présence (min)`, et les pauses de régime :
`Pause 1 — après (min de travail)`, `Pause 1 — durée (min)`, etc.

### En CSV

Une seule table, mêmes colonnes que la feuille « Barème ».

---

## 3. Le classeur des vols

### « Importer des vols » : le format reconnu à ses en-têtes (version 1, évolution 19 e)

Un seul bouton (Vols › Programme des vols). Le format du fichier se reconnaît
à ses **en-têtes** (la première ligne non vide ; dans un classeur, au nom de
ses feuilles), et le compte rendu de l'import dit lequel :

| Format reconnu | Ce qui le signe | Ses en-têtes |
|---|---|---|
| le modèle CSV | une colonne `Vol` (ou `vol_id`), pas de colonne `Date` | `Vol`, `Compagnie`, `Avion`, `Départ ou retour`, `Heure de départ`, `Heure d’arrivée`, `Business`, `Premium`, `Économie`, `Équipage`, `Repas spéciaux` (ou leurs anciens mots, ci-dessus) |
| le CSV daté | une colonne `Vol` (ou `vol_id`) et une colonne `Date` | `Date`, puis les mêmes |
| l'export de l'ERP (Winrest) | une colonne `Flight No` ; dans un classeur, l'onglet « Flights » | `Date`, `Delivery No`, `Flight No`, `ICAO`, `ETD`, `Statut`, `Guest type`, `Guest qty` (§ 7) |
| le classeur des vols | une feuille « Départs » ou « Retours » | celles des feuilles ci-dessous |

- Un en-tête se compare sans tenir compte des majuscules, des accents, des
  espaces répétés ni des guillemets ; une marque d'ordre (BOM) en tête de
  fichier est ignorée ; le séparateur d'un CSV est « ; » s'il domine la
  première ligne, sinon « , ».
- Un classeur d'une seule table (une feuille « Vols », ou la première feuille)
  se reconnaît comme un CSV, à ses en-têtes.
- Un fichier qui n'a ni `Vol` (ou `vol_id`) ni `Flight No` est **refusé**, et
  le refus dit ce qui a été lu, chaque colonne telle qu'elle est écrite, entre
  guillemets : « Format non reconnu : « x.csv » n'est ni le modèle CSV, ni le
  CSV daté, ni l'export de l'ERP. Colonnes lues : « a », « b », « c ». Aucune
  donnée remplacée. »
- Reconnaître n'est pas lire : une fois le format reconnu, c'est le lecteur du
  format qui lit, comme avant, et qui dit une colonne manquante ou une valeur
  illisible (« Heure de départ » absente du modèle, « ETD » absente de l'export).
- Tailles : 30 Mo au plus pour l'export de l'ERP, 4 Mo pour les autres.
- Les modèles à télécharger (« Modèles », à côté du bouton) : le modèle CSV et
  le modèle CSV daté, ci-dessous (« En CSV »).

### Feuilles « Départs » et « Retours »

| Vol | Compagnie | Avion | Heure de départ | Business | Premium | Économie | Équipage | Repas spéciaux |
|---|---|---|---|---|---|---|---|---|
| ZX1080 | ZX | A320 | 06:40 | 12 | 0 | 150 | 5 | 6 |

La feuille « Retours » porte `Heure d’arrivée` au lieu de `Heure de départ`.
`Avion`, `Équipage` et `Repas spéciaux` sont facultatifs. Les anciens mots
(`vol_id`, `heure_std`, `nb_BC`…) se lisent encore. Un vol retour ramène du
matériel à laver ; seuls les départs créent des compagnies × classes à fabriquer.

Colonne facultative **`heure_eta`** (feuille « Départs » ou CSV ; version 1,
banc d'essai — [`BANC_ESSAI.md`](BANC_ESSAI.md), § 3) : l'arrivée estimée de
l'avion du départ, en HH:MM. Plus tard que `heure_std` sur l'horloge, elle
désigne la veille. Elle sert au handling 24 h/24 (le déchargement de l'avion) ;
vide, l'arrivée s'estime par l'escale de la compagnie. L'export ne l'écrit que
si un départ en a une, juste après `heure_std`. La version 2 l'ignore.

Colonnes facultatives **`Repas spéciaux Business`, `Repas spéciaux Premium`,
`Repas spéciaux Économie`** (`nb_SPML_BC`, `nb_SPML_PC`, `nb_SPML_YC` avant ; feuilles
ou CSV ; version 1, banc d'essai — [`BANC_ESSAI.md`](BANC_ESSAI.md), § 7) : les
repas spéciaux de chaque cabine. Quand elles sont là et que `nb_SPML` est vide,
`nb_SPML` vaut leur somme ; `nb_SPML` seul se lit comme avant (toutes cabines
confondues). Elles disent quels services préparent les SPML d'un vol (« Repas
spéciaux par cabine », dans les Réglages de la simulation). L'export ne les
écrit que si un vol a ce détail, après `nb_SPML`. La version 2 les ignore.

Colonne facultative **`Date`** (`date` avant ; feuilles « Départs » et « Retours », feuille
unique avec `Départ ou retour`, ou CSV ; version 1, banc d'essai, évolution 10 —
[`BANC_ESSAI.md`](BANC_ESSAI.md), § 9) : le jour du vol, celui de son
`heure_std` pour un départ, de son `heure_sta` pour un retour. Elle s'écrit
`AAAA-MM-JJ`, `JJ/MM/AAAA` (`JJ/MM/AA` : 20AA) ou en date Excel, comme dans le
classeur de calage de la version 2. `heure_eta` garde sa règle : plus tard que
`heure_std` sur l'horloge, c'est la veille du jour du départ. Remplie, le
programme est **daté** : chaque vol a sa date, et la période va de son premier à
son dernier jour ; une ligne sans date parmi des lignes datées, ou une date
illisible (`31/02/2026`), et rien n'est importé — le message nomme la ligne (et
la feuille). Le même vol (même `vol_id`, même sens) revient d'un jour à l'autre
; le même jour, c'est un doublon. Vide partout, ou absente : une seule journée,
comme avant. L'export l'écrit en **première colonne**, en vraie date Excel,
quand le programme est daté ; exporté puis réimporté, le programme est le même.
Le rapport d'import décrit la période : premier et dernier jour, nombre de
jours, vols par jour, et chaque jour sans aucun vol au milieu (« aucun vol le
15/08 : jour sans vol ou oubli ? »), sans bloquer. La version 2 l'ignore.

### En CSV

Une seule table, avec une colonne `Départ ou retour` (`départ` ou `retour`) :

```csv
Vol,Compagnie,Avion,Départ ou retour,Heure de départ,Heure d’arrivée,Business,Premium,Économie,Équipage,Repas spéciaux
DEMO001,DEMO,A320,départ,12:00,,0,0,100,4,3
DEMO-RET001,DEMO,A320,retour,,08:00,0,0,100,4,0
```

Daté (« Modèle CSV daté », deux jours fictifs) :

```csv
Date,Vol,Compagnie,Avion,Départ ou retour,Heure de départ,Heure d’arrivée,Business,Premium,Économie,Équipage,Repas spéciaux
2026-11-02,DEMO001,DEMO,A320,départ,12:00,,0,0,100,4,3
2026-11-02,DEMO-RET001,DEMO,A320,retour,,08:00,0,0,100,4,0
2026-11-03,DEMO001,DEMO,A320,départ,12:00,,0,0,90,4,2
2026-11-03,DEMO-RET001,DEMO,A320,retour,,08:00,0,0,100,4,0
```

Le même fichier aux anciens mots (`vol_id,compagnie,type_avion,sens,heure_std,heure_sta,nb_BC,nb_PC,nb_YC,nb_CREW,nb_SPML`,
valeurs `DEP` et `RET`) se lit toujours, à l'identique.

**L'import remplace le programme entier** et efface les scénarios A/B capturés.

### La planche retour (Vols › Planche retour)

Feuille « Planche retour » (ou « Planche », « Retours », sinon la première) :

| Vol | Compagnie | Arrivée à l’unité | Jour | BC | PC | YC | CREW | SPML |
|---|---|---|---|---|---|---|---|---|
| AF1080 | AF | 09:30 | J-1 | | | 150 | | |

- `Arrivée à l’unité` (ou `Arrivée`, `Heure`, `STA`) : HH:MM ou heure Excel.
  Le matériel est à la plonge à cette heure, **sans délai ajouté**.
- `Jour` : `J` le jour simulé, `J-1` la veille (vide : J).
- Classes : facultatives ; vides, le vol ramène les classes que sa compagnie
  emporte au départ.
- Un vol ou une compagnie par ligne au moins. Une erreur refuse le fichier en
  entier ; l'import remplace la planche et s'annule.
- La simulation ne la lit que si « Retours à la plonge » vaut `planche`
  (Simulation › Réglages de la simulation).

## 4. Le classeur d'une période (résultats, version 1)

Banc d'essai, évolution 10 (`BANC_ESSAI.md`, § 9). Quand une période a été
simulée et qu'elle est à jour, **« Exporter les résultats »** propose « La
période, en Excel » (la journée affichée reste en JSON) ; la page Période a
aussi son bouton. `node outils/simuler-periode.cjs sauvegarde.json
vols-dates.csv --xlsx periode.xlsx` écrit **le même classeur**, par le même
code (`echanges.js`, `periodeVersClasseur`). Il se lit, il ne se réimporte pas.
Depuis l'évolution 12 (d), il a aussi les feuilles **Charge** et **Créneaux**,
après Équipes (§ 6).

Toutes les feuilles de données ont une ligne d'en-tête figée, **des filtres**,
et leurs premières colonnes figées. Les jours et les heures sont de **vraies
dates Excel** (`jj/mm/aaaa`, `jj/mm/aaaa hh:mm`) : une heure de la veille d'une
journée de vols porte la date de la veille (la cuisine à J−1 qui commence à
20:00 : le 30/10 à 20:00 pour les vols du 31/10). Les durées sont en
minutes ; « Heures sup » en minutes × personnes.

| Feuille | Une ligne par | Colonnes |
|---|---|---|
| **Lisez-moi** | — | la période (premier et dernier jour, jours sans vol, jours de travail incomplets), la sauvegarde et le programme de vols, les réglages (délai de chargement, décalage, options de l'outil), la date du calcul, les définitions, l'avertissement de prototype ; avec un calage, sa ligne « Le calage : du …, calculé du … au … » (évolution 45 d ; avant, « appris du … ») |
| **Période** | jour de travail × service, plus « Toute l'unité » ; puis, chaque mois et sur la période, le total et la moyenne par jour | `Ligne` (jour, total du mois, moyenne par jour du mois, total de la période, moyenne par jour de la période), `Jour de travail`, `Jour`, `Mois`, `Complet`, `Vols manquants`, `Jours complets`, `Service`, puis les mesures du bilan : `Personnes`, `Besoin exact (pers.)`, `Charge (ETP)`, `Personnes du service`, `Surplus d’arrondi`, `Homme-minutes`, `Heures sup (min × pers.)`, `Renforts prêtés (min)`, `Renforts reçus (min)`, `Lots`, `Lots en retard`, `Commandes en retard`, `Retard max (min)`, `Vols chargés`, `Vols en retard`, `Chauffeurs camion`, `Chauffeurs VL`, `Borne basse chauffeurs`, `Heures sup chauffeurs (min)`, `Vols lavés`, `Encadrement`, `Charge de l’encadrement (ETP)`. Avec une politique d'effectif (un calage gardé, évolution 11 d) : chaque jour de travail a aussi une rangée « Ligne : … » par ligne de la correspondance et une rangée « Toute l'unité (prévu calé) », et la feuille quatre colonnes de plus, `Simulé de la ligne (ETP)`, `Prévu calé (ETP)`, `P10 (ETP)`, `P90 (ETP)` ; sans politique, la feuille d'avant. Quand la politique porte le statut de ses lignes (un calage gardé depuis l'évolution 17, version 1), deux colonnes de plus à droite, sur ces mêmes rangées : `Statut` (à la limite, en sur-effectif, indéterminé ; vide pour l'unité et pour une ligne sans statut) et `Besoin au plus (ETP)` (hors « à la limite » : le travail au barème du jour × le rythme des jours chargés, sans dépasser le prévu ; pour l'unité, chaque ligne à sa borne, sinon à son prévu) ; une politique gardée avant : les quatre colonnes seulement. Avec des heures sup d'office (évolution 11 e, une présence au contrat dépassée), deux mesures de plus, après `Heures sup (min × pers.)` et après `Charge de l’encadrement (ETP)` : `Heures sup d’office (min × pers.)` et `Heures sup d’office de l’encadrement (min × pers.)` ; et la feuille Équipes une colonne `Heures sup d’office (min × pers.)` après `Heures sup (min × pers.)`. Sans elles, les colonnes d'avant |
| **Équipes** | jour de travail × équipe | `Jour de travail`, `Journée de vols`, `Jour complet`, `Service`, `Équipe`, `Type` (celui du résultat du calcul : une chaîne manuelle, évolution 42, s'y écrit `manuel`), `Effectif` (calculé ou saisi), `Personnes`, `Homme-minutes`, `Besoin exact (pers.)`, `Charge (ETP)`, `Début de poste`, `Fin de présence`, `Fin du travail`, `Travail (min)`, `Attente (min)`, `Pauses (min)`, `Heures sup (min × pers.)`, `Renforts prêtés (min)`, `Renforts reçus (min)`, `Lots`, `Lots en retard`, `Commandes en retard`, `Retard max (min)` |
| **Compagnies** | jour de travail × service × compagnie | `Jour de travail`, `Jour complet`, `Service`, `Compagnie`, `Commandes`, `Vols`, `Passagers`, `Homme-minutes`, `Retard max (min)` |
| **Lots** | lot de chaque journée de vols | `Journée de vols`, `Jour de travail`, `Service`, `Équipe`, `Commande`, `Début`, `Fin`, `Durée (min)`, `Attente (min)`, `Homme-minutes`, `Échéance`, `Marge (min)` (l'échéance moins la fin ; négative : en retard) |
| **Vols** | vol de chaque journée, avec son chargement | `Journée de vols`, `Vol`, `Compagnie`, `Équipe`, `Départ`, `Commandes prêtes`, `Arrivée de l’avion`, `Début du déchargement`, `Fin du déchargement`, `Début du chargement`, `Fin du chargement`, `Véhicule`, `Tournée`, `Limite`, `Retard (min)`, `À l’heure`, `Cause` |
| **Plonge** | vol lavé | `Journée de vols`, `Vol`, `Compagnie`, `Arrivée du sale`, `Équipe`, `Tunnel`, `Début`, `Fin`, `Attente (min)` |
| **Jours** | journée de vols | `Journée de vols`, `Jour`, `Départs`, `Retours`, `Calcul abouti`, `Anomalies`, `Commandes`, `Commandes à l’heure`, `Commandes en retard`, `Commandes pas finies`, `Retard max (min)`, `Vols suivis`, `Vols chargés`, `Vols à l’heure`, `Retard vol max (min)`, `Homme-minutes`, `Sale de la veille (u)`, `Sale restant le soir (u)`, `Stock propre initial (u)`, `Stock propre le soir (u)`, `Plonge de nuit`, `Chauffeurs camion`, `Chauffeurs VL`, `Borne basse chauffeurs`, `Heures sup chauffeurs (min)` |

- **Journée de vols** : le jour des vols. **Jour de travail** : le jour où
  l'équipe travaille, le jour des vols + son jour. Un jour de travail
  **incomplet** (une de ses journées de vols manque) est montré, `Complet` =
  `non`, et sort des totaux et des moyennes.
- Totaux et moyennes sur les jours complets : la moyenne est le total ÷ les
  jours complets ; pour `Retard max`, le total est le plus haut et la moyenne
  celle des retards max de chaque jour.
- **L'arrondi au service** (banc d'essai, évolution 11 a — `BANC_ESSAI.md`
  § 10) : `Charge (ETP)` est la charge d'une équipe, non arrondie (le besoin
  exact d'une équipe calculée ; pour un robot ou une plonge à effectif saisi,
  les homme-minutes de ses lots ÷ son poste ; sinon personnes × sa présence ÷
  la présence générale) et, pour un service, la somme de ses équipes ;
  `Personnes du service` = ⌈charge⌉ ; `Surplus d’arrondi` = `Personnes` −
  `Personnes du service` (l'arrondi équipe par équipe, avec le sous-emploi
  d'un effectif saisi ; négatif quand des présences dépassent la présence
  générale) ; `Charge de l’encadrement (ETP)` : l'encadrement saisi, à la
  présence générale, à part.
- Les nombres sont arrondis au centième. L'archive n'est pas compressée :
  deux mois fictifs de 50 vols par jour font environ 6 Mo ; un programme
  réel, davantage (surtout la feuille Lots).

## 5. Le calage sur le réel (version 1)

Banc d'essai, évolution 11 (`BANC_ESSAI.md`, § 10). Ces fichiers contiennent
des **données réelles** : ils ne vont jamais dans le dépôt. Dans la page, le
réel reste en mémoire, le temps de la page.

Évolution 32, seconde moitié : le panneau « Réel et calage » quitte
« Période » ; tout s'ajoute dans la page « Calage », par « Ajouter des
mois », et s'y garde mois par mois (le classeur des mois passés, plus
bas). Le fichier d'avant (« Réel par jour ») s'y ajoute aussi : ses
heures se rangent par mois, à côté des vols de chaque mois. Le planning et
le classeur du calage s'ouvrent dans le détail d'un groupe de rôles d'un
calage gardé.

### Le fichier « Réel par jour »

Un CSV (séparateur `;`, `,` ou tabulation), ou la feuille **« Réel »** d'un
classeur (la seule feuille d'un CSV). Une ligne par jour et par rôle. Les
en-têtes ne tiennent compte ni de la casse ni des accents.

| Colonne | Obligatoire | Contenu |
|---|---|---|
| `date` | oui | comme le programme daté : `AAAA-MM-JJ`, `JJ/MM/AAAA` ou une date Excel |
| `role` | oui | le rôle tel que l'unité le nomme (160 caractères au plus) |
| `heures_titulaires` | oui | les heures des titulaires ce jour-là, **hors heures supp** (vide, avec l'intérim rempli : 0) |
| `heures_interim` | oui | les heures des intérimaires, hors heures supp (vide, avec les titulaires remplies : 0) |
| `heures_supp` | non | les heures supp du rôle ce jour-là (vide : inconnues) |
| `service` | non | présent, le rôle devient « service / rôle » |

- Les heures : un nombre décimal (`7,5`, `7.5`) ou `HH:MM` (`7:30`,
  `350:30`). Une case à 0 est un vrai zéro. **Une case vide n'est pas un
  zéro** (correction 13), sauf pour l'une des deux catégories de présence :
  - `heures_supp` vide : les heures supp de la cellule sont inconnues ; ce
    jour-là sort de la comparaison des heures supp de sa ligne (par mois, le
    nombre de jours comptés le dit). Ses ETP restent ;
  - `heures_titulaires` et `heures_interim` vides toutes les deux (ou
    `heures` vide, dans un fichier à une seule colonne) : la cellule n'a pas
    de réel, comme une ligne absente, avec la raison « heures vides » ;
  - une seule des deux vide, l'autre remplie : la vide vaut 0 (un export
    laisse souvent l'intérim vide quand il n'y en a pas) ;
  - les heures supp d'une ligne aux heures vides ne comptent pas non plus
    (la raison le dit).

  Dans un classeur, écrivez-les en nombre
  ou en texte : une cellule au **format heure** d'Excel arrive en fraction de
  jour (7:30 → 0,3125), et un fichier dont toutes les heures sont ainsi est
  refusé.
- Une seule colonne `heures` (sans `heures_titulaires` ni `heures_interim`)
  se lit comme des heures de titulaires, sans intérim.
- Un rôle ne contient pas le caractère `|`.
- Une colonne manquante, une date, un rôle ou des heures illisibles :
  **le fichier entier est refusé**, en nommant la ligne. Des heures
  négatives, un jour × rôle en double : la cellule est écartée, avec sa
  raison, et le reste se lit.
- **Une cellule absente n'est pas un zéro** (correction 12) : un rôle sans
  ligne un jour, ou dont la cellule est écartée, n'a pas de réel ce jour-là ;
  le jour sort des lignes de la correspondance qui ont ce rôle, avec sa
  raison, et du total de l'unité. Une ligne présente à 0 h compte 0 ; une
  ligne aux heures vides n'a pas de réel (correction 13). Un
  rôle d'une ligne de la correspondance absent de tout le fichier se signale
  (la ligne n'a alors aucun jour).
- « Modèle CSV », qui en donnait un exemple fictif dans le panneau « Réel et
  calage », est retiré (évolution 32) : le « Classeur vide » du classeur
  des mois passés le remplace (page « Calage », panneau « Ajouter
  des mois », ou « Fichiers »).

### La correspondance (JSON)

Ce que la page exporte, et ce que l'outil `caler-periode` lit :

```json
{ "bases": { "defaut": { "titulaires": 7, "interim": 7 }, "<rôle>": { "titulaires": 10, "interim": 7 } },
  "lignes": [ { "nom": "…", "roles": ["<rôle>", "…"], "services": ["<id>", "…"] },
              { "nom": "…", "roles": ["…"], "encadrement": "<id de service>" },
              { "nom": "…", "roles": ["…"], "chauffeurs": "camion" },
              { "nom": "…", "roles": ["…"], "hors": true } ],
  "decisions": { "ecartes": { "jours": ["AAAA-MM-JJ"], "cellules": ["AAAA-MM-JJ|<rôle>"] }, "reintegres": ["AAAA-MM-JJ|<rôle>"] } }
```

- `bases` : les heures d'un ETP, de titulaire et d'intérimaire (de plus de 0
  à 24 h) ; `defaut` vaut pour tous les rôles sans base propre (7 h et 7 h
  sans elle) ; une base de rôle partielle prend le reste de `defaut`.
- `lignes` : un nom unique, des rôles (un rôle n'appartient qu'à une ligne),
  et **une seule** chose couverte : `services` (des identifiants de service),
  `encadrement` (un identifiant), `chauffeurs` (`camion` ou `vl`) ou
  `hors: true`. Un service inconnu est refusé, nommé ; un service, un
  encadrement ou des chauffeurs couverts par deux lignes aussi.
- `decisions` (facultatif) : les jours et les cellules écartés par
  l'utilisateur, les cellules réintégrées (`|titulaires`, `|interim` ou
  `|supp` pour des heures négatives). Des clés, aucune heure.

### Le planning (le rejeu à effectif imposé)

Banc d'essai, évolution 11 (f). Un CSV (séparateur `;`, `,` ou tabulation),
ou la feuille **« Planning »** d'un classeur (la seule feuille d'un CSV), comme
le planning du calage de la version 2 (`CALAGE.md`). Une ligne par jour des
vols et par équipe. Les en-têtes, les services et les équipes ne tiennent
compte ni de la casse ni des accents ; un service ou une équipe se
reconnaissent aussi à leur identifiant. Un service ou une équipe inconnus, un
nom qui désigne deux équipes du service, une heure, des personnes ou un
jour illisibles, une équipe deux fois le même jour : le fichier est refusé
entier, et le message nomme la ligne. Le planning reste en mémoire, le temps
de la page.

| Colonne | Obligatoire | Contenu |
|---|---|---|
| `date` | oui | le jour des vols que l'équipe prépare : `AAAA-MM-JJ`, `JJ/MM/AAAA` ou une date Excel |
| `service` | oui | le service, par son nom (ou son identifiant) |
| `equipe` | oui | l'équipe, par son nom dans ce service |
| `debut`, `fin` | oui | sa vacation, `HH:MM` ; une fin avant le début passe minuit |
| `personnes` | oui | ses personnes ce jour-là, un entier de 0 à 999 |
| `jour` | non | vide : le jour de l'équipe dans la sauvegarde ; 0 : le jour des vols ; −1 : la veille (−3 au plus) ; +1 : le lendemain (une plonge) |

Un jour qui a des lignes se rejoue avec elles : chaque équipe nommée prend
son début, sa présence (fin − début) et ses personnes, à effectif imposé (une
équipe constante le reste) ; une
équipe d'un service qui a des lignes ce jour-là, mais pas elle, ne travaille
pas ; un service sans ligne garde ses équipes ; les heures sup vont jusqu'à
12 h. Un jour sans ligne se joue comme aujourd'hui. « Modèle de planning »,
dans la page, donne un planning fictif de deux jours.

### Le classeur du calage

`node outils/caler-periode.cjs … --xlsx calage.xlsx`, ou « Exporter la
comparaison (Excel) » dans la page : le même classeur
(`echanges-calage.js`).

| Feuille | Une ligne par | Colonnes |
|---|---|---|
| **Lisez-moi** | — | la période, les fichiers, la date du calcul, les bases, les jours comparés et écartés, les rôles sans ligne, les anomalies, les définitions |
| **Réel** | jour × rôle | `Date`, `Rôle`, `Heures titulaires`, `Heures intérim`, `Heures supp`, `Base titulaires`, `Base intérim`, `ETP`, `Ligne`, `État` (compté, sans ligne, jour de travail incomplet, hors période, heures inconnues (évolution 32 ; avant, « heures écartées »), écartée : la raison ; jour sans réel pour sa ligne : la raison, correction 12) |
| **Comparaison** | ligne × jour, puis ses mois et la période ; toute l'unité ; les heures supp par mois ; les jours sans réel de chaque ligne et ceux retirés du total de l'unité (correction 12 ; avec eux, une colonne `Raison`) ; avec un rejeu (f), les heures supp de chaque jour et de la période, les lots en retard, les nuits de plonge ouvertes | `Ligne`, `Couvre`, `Niveau` (jour, mois, période, heures supp du mois, jour sans réel, jour retiré du total ; « rejeu : heures supp du jour », « rejeu : heures supp, période », « rejeu : lots en retard », « rejeu : nuits de plonge ouvertes »), `Jour`, `Mois`, `Unité` (ETP ou h), `Réel`, `Simulé`, `Écart`, `Jours`, `Erreur`, `Biais`, `Corrélation` |
| **Calage** (quand il est fait) | ligne : le modèle retenu, puis chaque référence et chaque candidat (« b + a × » aussi quand il se confond avec « × a ») ; puis l'erreur de chaque découpage, une rangée par modèle et par semaine ou mois laissé de côté ; le calage du travail (f), une rangée « calage du travail » par ligne de services (`a` : le facteur, `a min` et `a max` : sa plage d'une semaine laissée de côté à l'autre ; `Erreur par semaine` : l'erreur des heures supp, en heures par jour ; les règles 1 à 4) ; toute l'unité avant et après (avec une validation par mois, aussi « après (modèles retenus), validation par semaines ») | `Ligne`, `Couvre`, `Rang` (retenu, référence, candidat, pas de calage ; « référence, une semaine laissée de côté », « candidat, un mois laissé de côté »…), `Modèle`, `Accepté`, `a`, `a min`, `a max`, `b`, `b min`, `b max`, `Constante`, `Constante min`, `Constante max` (sur tous les jours ; min et max sur les découpages, semaines et mois), `Facteurs du jour (lun. → dim.)` (et leur plage), `Erreur par semaine (ETP)`, `Erreur par mois (ETP)`, une colonne par règle (`Plus juste que les références`, `Stable`, `Bornes`, `Wilcoxon`, `Placebo` : le verdict et sa raison), `σ (ETP)`, `Bande P10–P90 (± ETP)`, `Jours`, `Validation`, `Laissé de côté` (la semaine ISO ou le mois d'une rangée de découpage). **Colonnes ajoutées à droite (évolution 17 c)** : `p`, `p min`, `p max` (l'exposant de « puissance ») ; `Formule` (le modèle en clair, avec ses paramètres : « heures réelles ≈ 3,2 × (travail au barème) puissance 0,6 ») ; `Choix` (« retenu », ou pourquoi un candidat accepté ne l'est pas) ; sur la rangée « retenu » d'une ligne : `Statut` (à la limite, en sur-effectif, indéterminé), `Ce que dit la formule` (besoin, ou effectif mis), `Rythme des jours chargés` (hors « à la limite » : il borne le besoin), `Raison du statut` (les deux critères ; sans borne, pourquoi). `Constante` porte aussi le c d'un plancher ou d'un plafond. Les colonnes d'avant gardent leur place |

### Le classeur des mois passés (évolution 32)

Son nom depuis l'évolution 45 (d) ; avant, « classeur standard
d'apprentissage ». Son modèle se télécharge sous `classeur-mois-passes.xlsx`
(avant, `classeur-apprentissage.xlsx`). Ni son titre ni le nom du fichier ne
comptent à la lecture : un classeur d'avant se lit comme avant.

Le calage se calcule sur des mois passés, gardés dans l'outil mois par mois
(décisions du 01/12) : leurs vols et leurs heures réellement faites. Ce
classeur les apporte. Il contient des **données réelles** : il ne va jamais
dans le dépôt. `node outils/apprendre-calage.cjs --modele classeur-mois-passes.xlsx` en écrit
le modèle vide (`mois-appris.js`, `modele`) : « Lisez-moi », puis « Vols » et
« Heures » avec leurs seuls en-têtes. Les en-têtes ne tiennent compte ni de la
casse ni des accents.

| Feuille | Une ligne par | Colonnes |
|---|---|---|
| **Vols** | vol (un départ ou un retour) | le programme daté, comme « Programme des vols » le lit : `Date`, `Vol`, `Compagnie`, `Avion`, `Départ ou retour`, `Heure de départ`, `Heure d’arrivée`, `Business`, `Premium`, `Économie`, `Équipage`, `Repas spéciaux` (les anciens mots se lisent encore). Les vols peuvent aussi venir de l'export de l'ERP, en fichier à part, lu aux règles d'import de l'unité ; la feuille reste alors vide |
| **Heures** | jour × rôle | `Date`, `Secteur`, `Rôle`, `Heures réalisées titulaires`, `Heures réalisées intérim`, `Heures supp titulaires`, `Heures supp intérim` (en minuscules, comme avant, ils se lisent encore) |

- `secteur` : le secteur où le rôle est pointé, tel que le logiciel de
  pointage le nomme ; ce n'est pas un service de la simulation, la
  correspondance les relie (le rôle s'y écrit « secteur / rôle »). Il peut
  rester vide.
- Les heures réalisées comprennent les heures supp. **Les heures standard se
  calculent** : heures réalisées moins heures supp, pour les titulaires et
  pour l'intérim ; le calage se calcule sur elles, les heures supp se gardent
  à part.
- **Une cellule vide n'est pas un zéro** : sans heures supp écrites (ou sans
  heures réalisées), les heures standard du rôle ce jour-là sont inconnues,
  et ce jour ne compte pas pour lui ; la raison le dit. Le modèle le rappelle :
  « écrivez 0 quand il n'y a pas d'heures supp ».
- Les heures : un nombre (`7,5`) ou des heures et minutes (`7:30`). Comme
  dans « Réel par jour », une feuille dont toutes les heures arrivent au
  format heure d'Excel (7:30 lu 0,3125) est refusée.
- **Une case incohérente est écartée, sans refuser le fichier** (évolution
  32, seconde moitié ; décision du 04/12). « Une case » est la paire
  titulaires (heures réalisées, heures supp) d'une ligne, ou sa paire
  intérim. Elle est écartée, avec sa raison, quand ses heures supp sont plus
  grandes que ses heures réalisées, quand une de ses heures est négative, ou
  quand des heures supp (plus de 0) sont écrites à côté d'heures réalisées
  vides. Ses heures sont inconnues : ce jour ne compte pas pour ce rôle
  (décision du 29/10) ; l'autre paire de la ligne reste. « Ajouter des
  mois » liste les cases écartées avant d'écrire, le panneau du mois les
  garde, et « Contrôles » le dit (combien, pourquoi). Des heures supp à 0 à
  côté d'heures réalisées vides ne sont pas écartées : la paire reste
  inconnue, comme avant. Avant, ces trois cas refusaient le fichier.
- **Refusé**, en nommant la ligne et ce qu'il faut corriger : une date
  illisible, une colonne manquante, des colonnes mêlées à celles du format
  d'avant (`heures_titulaires`, `heures_interim`, `heures_supp`). Une feuille
  « Heures » au format d'avant (« Réel par jour ») se lit comme avant, au
  résultat près, octet pour octet.
- Un classeur peut porter plusieurs mois : ils se rangent mois par mois. Un
  mois entre dans le calcul quand il a ses vols et ses heures ; sinon il le dit
  (évolution 43 c : « il n'entre pas dans le calcul », avant « il n'apprend
  pas »).
- Ce qui est gardé : par mois, les vols (la forme de l'évolution 30 : une
  ligne par vol, ou une fiche par livraison d'un export, sans prix ni
  montant ni remarque) et les heures (une ligne par jour et par rôle, les
  nombres lus), avec leurs cases écartées (le jour, le rang du rôle, la
  paire, la raison ; aucun nombre). Aucun nom de personne.

Le « Lisez-moi » du modèle, tel qu'il s'écrit (l'exemple est inventé) :

```text
Classeur des mois passés : leurs vols et leurs heures, pour le calage
Il donne au calage un ou plusieurs mois passés : les vols de chaque jour et les heures réellement faites. Il ne porte aucun nom de personne.

Feuille « Vols » : le programme daté, une ligne par vol (un départ ou un retour), comme « Programme des vols » le lit.
   Date : le jour du vol (AAAA-MM-JJ, JJ/MM/AAAA ou une date Excel), celui de son départ, ou de son arrivée pour un retour.
   Vol, Compagnie, Avion, Départ ou retour (départ ou retour), Heure de départ, Heure d’arrivée, Business, Premium, Économie, Équipage, Repas spéciaux :
   comme dans « Programme des vols ». Les anciens en-têtes (vol_id, compagnie, type_avion, sens, heure_std, heure_sta, nb_BC…) se lisent encore.
   Les vols peuvent aussi venir de l’export de l’ERP, en fichier à part, lu avec vos règles d’import : laissez alors cette feuille vide.

Feuille « Heures » : une ligne par jour et par rôle.
   Date : le jour de travail.
   Secteur : le secteur où le rôle est pointé, tel que le logiciel de pointage le nomme ; ce n’est pas un service de la simulation, la correspondance les relie. Il peut rester vide.
   Rôle : le rôle dans ce secteur.
   Heures réalisées titulaires : toutes les heures faites ce jour-là par les titulaires de ce rôle, heures supp comprises.
   Heures réalisées intérim : de même pour l’intérim.
   Heures supp titulaires : la part des heures réalisées titulaires faite en heures supp.
   Heures supp intérim : de même pour l’intérim.
   Les en-têtes écrits en minuscules, comme avant, se lisent encore.
   Les heures s’écrivent en nombre (7,5) ou en heures et minutes (7:30).

Une cellule vide n’est pas un zéro : écrivez 0 quand il n’y a pas d’heures supp.
   Sans heures supp écrites, les heures standard du rôle ce jour-là sont inconnues, et ce jour ne compte pas pour lui.
Les heures standard se calculent : heures réalisées moins heures supp, pour les titulaires et pour l’intérim. Le calage se calcule sur elles ; les heures supp se gardent à part.

Écartée, sans refuser le fichier : une case incohérente, c’est-à-dire les heures réalisées et les heures supp des titulaires, ou celles de l’intérim,
   quand les heures supp sont plus grandes que les heures réalisées, qu’une heure est négative, ou que des heures supp sont écrites sans heures réalisées.
   Ses heures sont inconnues : ce jour ne compte pas pour ce rôle. L’autre paire de la ligne reste. Corrigez le classeur et réimportez-le pour la garder.
Refusé, avec la ligne et ce qu’il faut corriger : une date illisible, une colonne manquante,
   ou ces colonnes mêlées à celles du format d’avant (heures_titulaires, heures_interim, heures_supp).

Un exemple, inventé ; il n’est pas à recopier dans les feuilles, qui s’importeraient avec lui :
   Date | Secteur | Rôle | Heures réalisées titulaires | Heures réalisées intérim | Heures supp titulaires | Heures supp intérim
   2031-03-04 | Secteur froid | Préparateur | 56 | 14 | 2,5 | 0
   2031-03-04 | Secteur quai | Chauffeur | 21 | 7 | 0 | 0
   Le préparateur a fait ce jour-là 53,5 heures standard de titulaires, 14 heures standard d’intérim et 2,5 heures supp.

Un classeur peut porter plusieurs mois : ils se rangent mois par mois. Un mois entre dans le calcul quand il a ses vols et ses heures.
```

---

## 6. Les indicateurs de charge (version 1)

Banc d'essai, évolution 12 (`BANC_ESSAI.md`, § 13), par le même code depuis la
page et les outils (`echanges-charge.js`). Deux classeurs les portent :

- **le classeur de la journée** : page Planning, bouton « Exporter la charge
  (Excel) » de la vue Charge ; `node outils/simuler-journee.cjs --xlsx
  charge.xlsx sauvegarde.json vols.csv`. Trois feuilles : Lisez-moi, Charge,
  Créneaux ; depuis l'évolution 15 (e), une quatrième à la fin, **Réponses**
  (§ 8), sans que les trois autres changent. Une journée sans date (des vols
  sans colonne `date`) prend la date du calcul ; le Lisez-moi le dit ;
- **le classeur de la période** (§ 4) : les feuilles Charge et Créneaux après
  Équipes, une colonne `Jour complet` en plus, et leurs définitions dans le
  Lisez-moi. Une période d'avant l'évolution 12 (des extraits sans
  indicateurs) garde le classeur d'avant.

Les jours et les heures sont de **vraies dates Excel** ; une équipe à J−1 porte
la date de la veille. Les pourcentages sont à un dixième près, le reste au
centième. Un cas **sans objet** reste une case vide ; la colonne `Sans objet`
dit lesquels et pourquoi (« occupation, consommé sur disponible : handling »).

| Feuille | Une ligne par | Colonnes |
|---|---|---|
| **Charge** | jour de travail × équipe (période : de chaque journée de vols) | `Jour de travail`, `Journée de vols`, (`Jour complet`, période), `Service`, `Équipe`, `Type` (celui du résultat du calcul : une chaîne manuelle, évolution 42, s'y écrit `manuel`), `Personnes`, `Unité` (repas, plateaux, vols lavés, vols chargés ; vols, pour une équipe aux lots « @… »), `Occupation (%)`, `Consommé sur disponible (%)`, `Débit (unités/h)`, `Unités terminées`, `Au travail (min × pers.)`, `Disponible (min × pers.)`, `Homme-minutes`, `Heures du débit (h)`, `File la plus longue` (lots), `File la plus longue à` (date et heure), `Attente (min)`, `Renforts prêtés (min)`, `Renforts reçus (min)`, `Sans objet` |
| **Créneaux** | jour de travail × service × créneau de 15 min ; un créneau où rien ne se passe n'a pas de ligne | `Jour de travail`, (`Jour complet`, période), `Service`, `Créneau` (son début, date et heure), `Présents`, `Au travail`, `En pause`, `Sans travail`, `En appui ou à disposition`, `En file`, `Terminés` |

- Dans la période, les créneaux d'un jour de travail réunissent les journées
  de vols qui y travaillent (J−2, J−1, J), comme le bilan.
- `Disponible` = personnes × (présence − pauses vraiment prises) + heures
  sup (correction 16) ; `Occupation` = minutes au travail ÷ disponible ;
  `Consommé sur disponible` = homme-minutes ÷ (disponible + renforts reçus) :
  ni l'un ni l'autre ne dépasse 100 %. `Débit` = unités terminées ÷ `Heures
  du débit` (au travail ; au handling, de chargement) ; une équipe aux lots
  « @… » (armement, dotation, roulés couverts) compte les vols servis.
- `En appui ou à disposition` (correction 16) : les équipes d'appui et les
  mises à disposition, présentes sans travail propre ; présents = au travail
  + en pause + sans travail + en appui ou à disposition, sauf au handling.
  Les définitions et leurs limites : `BANC_ESSAI.md`, § 13.
- **Le relais à la plonge** (évolution 18), dans le classeur de la journée :
  la feuille Charge gagne cinq colonnes, à la fin, **seulement si** une équipe
  de plonge par vol a un relais ou laisse un vol au lendemain — sinon la
  feuille d'avant, telle quelle. `Vols passés en relais` (les vols qu'elle a
  commencés et qu'une autre équipe a continués), `Vols repris en relais`,
  `Travail en relais (min)` (son travail sur ces vols, en minutes de tunnel),
  `Reste à laver le lendemain (vols)` et `Reste à laver le lendemain (min de
  lavage)` : les vols qui ne sont pas propres le soir, sur la ligne de
  l'équipe qui les tient en dernier — la durée restante d'un lavage arrêté,
  la durée entière d'un vol pas commencé. Les autres colonnes d'une équipe de
  plonge lisent les parts : `Au travail`, `Homme-minutes` et `Unités
  terminées` comptent sa part de chaque vol, et le vol fini pour l'équipe qui
  le finit. Le classeur de la période ne les a pas.
- **Le relais sur la ligne du robot** (évolution 21), dans le classeur de la
  journée : la feuille Charge gagne trois colonnes, à la fin (après celles de
  la plonge, s'il y en a), **seulement si** une équipe de robot a avancé des
  vols pour l'équipe suivante — sinon la feuille d'avant, telle quelle. `Vols
  avancés pour l’équipe suivante` (les vols qu'elle a faits pour la
  suivante), `Travail en avance (min)` (le temps de la ligne sur ces vols) et
  `Vols déjà faits par l’équipe d’avant` (sur la ligne de la suivante : les
  vols de ses commandes qu'elle n'a pas eu à faire). Les autres colonnes
  d'une équipe de robot lisent les parts : `Au travail` et `Unités terminées`
  comptent, pour chaque équipe, les plateaux de sa part, à la fin de sa
  part ; la file compte la commande pour l'équipe qui l'a dans sa liste. Le
  classeur de la période ne les a pas.
- Le JSON des outils les porte aussi : `simuler-journee` rend
  `indicateursCharge` à côté de `resultat` (qui ne change pas) ;
  `simuler-periode`, le bilan (`indicateursCharge` par jour de travail, par
  mois, sur la période) et chaque journée de vols (`journees[].indicateursCharge`).
- Taille : deux mois fictifs de 50 vols par jour, environ 14 Mo sans
  compression (la feuille Créneaux en fait plus de la moitié) ; compressé
  (correction 16, règles communes), une dizaine de fois moins.

## 7. L'export Winrest (version 1)

Banc d'essai, évolution 13 (`BANC_ESSAI.md`, § 14), par le même code depuis la
page (Vols › Programme des vols, « Importer des vols », qui reconnaît l'export
à ses en-têtes depuis l'évolution 19 e — § 3) et depuis l'outil
`outils/importer-flights.cjs` : `moteur/import-flights.js`. L'export se lit
**tel quel**, sans retraitement à la main ; il donne le programme daté (§ 3,
le CSV daté de l'évolution 10) et un rapport d'import.

### Ce qui est lu

L'onglet **« Flights »** d'un export-flights `.xlsx` (son nom sans tenir compte
de la casse ; un classeur d'une seule feuille, ou un CSV séparé par `;`, `,` ou
une tabulation, est la table elle-même), les en-têtes en première ligne,
**30 Mo** au plus. Les colonnes se trouvent par leur en-tête, sans casse ni
accents, dans n'importe quel ordre :

| Colonne | Sens | Format |
|---|---|---|
| `Date` | le jour de la livraison | jj/mm/aaaa, aaaa-mm-jj, ou une date Excel |
| `Delivery No` | la livraison : un vol | jamais vide |
| `Flight No` | le numéro de vol | texte |
| `ICAO` | le code de la compagnie | texte |
| `ETD` | l'heure de départ (la plus tôt d'une livraison) | hh:mm, hh:mm:ss, ou une heure Excel |
| `Statut` | le statut de la livraison | texte |
| `Guest type` | le type de convive | texte |
| `Guest qty` | le nombre de convives de ce type, répété sur chaque ligne de prestation | entier positif ou nul, en chiffres ; une case vide ne dit rien |

Les **autres colonnes** (articles, prix, montants…) sont ignorées : les prix et
les montants ne sont ni lus, ni gardés, ni affichés, ni exportés. Une colonne
manquante refuse le fichier entier, en la nommant ; une valeur illisible le
refuse en nommant la ligne (même sur une ligne annulée) ; un vol gardé sans
date, Flight No, ICAO ou ETD le refuse en nommant la livraison.

### Les règles et leurs réglages

Les douze règles s'appliquent dans l'ordre : `BANC_ESSAI.md`, § 14. En bref :
une livraison est un vol (la date, le Flight No et l'ICAO de sa première ligne,
l'ETD la plus tôt) ; la Guest qty compte une fois par livraison et par type ;
le vol_id est le Flight No, les espaces réduits, sans suffixe d'équipage
(« CREW », « CEW »), puis « -2 », « -3 » pour le même vol le même jour ; un vol
sans repas est écarté ; une réserve rejoint le premier vol de sa compagnie ce
jour-là ; les vols fictifs quotidiens somment leurs lignes, quel que soit leur
statut.

Les réglages, dans la page (« Règles d'import Winrest ») et dans « Tout
sauvegarder » (clé `ory-import-winrest-v1`) ; l'outil les lit dans la
sauvegarde qu'on lui donne, sinon il prend les défauts :

| Réglage | Par défaut | Comparaison |
|---|---|---|
| Statuts exclus | `Cancelled` | sans tenir compte de la casse |
| ICAO exclus, Flight No exclus | aucun | égalité exacte |
| Codes compagnie (ICAO → compagnie du programme) | aucun : l'ICAO tel quel | égalité exacte |
| Guest types → classe (BC, PC, YC, CREW, SPML BC, SPML PC, SPML YC, ignoré) | ECONOMY → YC ; BUSINESS, FIRST → BC ; PREMIUM → PC ; CREW, PNC, PNT, CDB → CREW ; ECO SPML → SPML YC ; BUSINESS SPML → SPML BC ; PREMIUM SPML → SPML PC | en capitales, les espaces réduits ; un type absent de la table est ignoré et listé au rapport |
| Mot des réserves | `RESERVE` | contenu dans le Flight No, sans tenir compte de la casse |
| Vols fictifs quotidiens : « Flight No », compagnie, vol, heure, types à additionner, classe (YC par défaut) | aucun | Flight No exact |

⚠ Les listes propres à l'unité (compagnies exclues, numéros de vol exclus,
vols fictifs, codes compagnie) sont des réglages : jamais dans le code, les
tests ou la doc.

### Le programme

Le CSV daté (§ 3), aux mots du métier depuis l'évolution 43 (a) : `Date`,
`Vol`, `Compagnie`, `Avion` (vide), `Départ ou retour` (`départ`),
`Heure de départ`, `Heure d’arrivée` (vide), `Business`, `Premium`,
`Économie`, `Équipage`, `Repas spéciaux` (la somme des trois suivantes),
`Repas spéciaux Business`, `Repas spéciaux Premium`, `Repas spéciaux
Économie` ; trié par date, heure, vol. Il se relit comme celui d'avant, aux
anciens mots (`date`, `vol_id`… `nb_SPML_YC`). L'export ne donne
que des départs : le programme n'a pas de retours. Un vol fictif à 0 (un jour
sans ligne de production) reste au rapport, hors du programme : le CSV daté
refuse un vol sans repas.

### Le rapport d'import

Le JSON (`--rapport`) : `fichier`, `periode` (`debut`, `fin`, `jours` : celle
des livraisons du fichier), `lignes` (lues, sans les lignes vides),
`livraisons`, `parStatut`, `vols` (gardés), `parJour` (par jour et par
compagnie : `vols`, `BC`, `PC`, `YC`, `CREW`, `SPML_BC`, `SPML_PC`,
`SPML_YC`), `parMotif` et `ecartees` (`date`, `flightNo`, `deliveryNo`,
`motif` : `statut « … »`, `ICAO exclu`, `Flight No exclu`, `sans repas`,
`réserve sans vol`), `typesIgnores` (`guestType`, `quantite`, `livraisons`),
`reservesFondues` (`vers` : le vol qui la reçoit, `repas`), `suffixes`
(`volId`), `fictifs` (`volId`, `quantite`, `classe`, `auProgramme`),
`aVerifier` (`quoi` : une date, un Flight No, un ICAO, un statut ou une
Guest qty qui change d'une ligne à l'autre d'une livraison ; une ligne de
production sans date). Aucun prix.

Le classeur (page : « Télécharger le rapport (Excel) » ; outil : `--xlsx`),
compressé (règles communes, correction 16), produit par
`echanges-import-flights.js` :

| Feuille | Une ligne par | Colonnes |
|---|---|---|
| **Lisez-moi** | total | le fichier, la période, les lignes, les livraisons par statut, les vols gardés, les livraisons écartées et leurs motifs, les points à vérifier, les types ignorés, les réserves fondues, les vols renommés, les vols fictifs ; puis ce que veulent dire « Vols gardés », « À vérifier » et « Écartées » (« acceptés », « ambigus », « rejetées » et « vol_id suffixés » avant l'évolution 43 a) |
| **Par jour** | jour × compagnie | `Date`, `Compagnie`, `Vols`, `BC`, `PC`, `YC`, `CREW`, `SPML BC`, `SPML PC`, `SPML YC` |
| **Écartées** | livraison écartée | `Date`, `Flight No`, `Delivery No`, `Motif` |
| **À vérifier** | point à vérifier | `Date`, `Flight No`, `Delivery No`, `À vérifier` |
| **Types ignorés** | Guest type | `Guest type`, `Quantité`, `Livraisons` |
| **Réserves fondues** | réserve | `Date`, `Flight No`, `Delivery No`, `Fondue dans`, les sept classes |
| **Vols renommés** (« vol_id suffixés » avant) | vol numéroté (« X », puis « X-2 ») | `Date`, `Flight No`, `Delivery No`, `Vol` |
| **Vols fictifs** | jour × vol fictif | `Date`, `Vol`, `Flight No`, `Quantité`, `Classe`, `Au programme` |

Les dates sont de vraies dates Excel.

### L'outil

```
node outils/importer-flights.cjs EXPORT.xlsx [sauvegarde.json] [--rapport rapport.json] [--xlsx rapport.xlsx] > programme.csv
node outils/simuler-periode.cjs sauvegarde.json programme.csv > periode.json
```

Le programme sort sur la sortie standard, le résumé du rapport sur la sortie
d'erreur. Un fichier refusé, ou un export où rien n'est gardé : rien sur la
sortie standard, la raison sur la sortie d'erreur, code 1 (quand rien n'est
gardé, le rapport demandé s'écrit quand même). Un appel mal formé (une option
sans valeur ou répétée, une sortie qui écraserait l'export, la sauvegarde ou
l'autre sortie) : l'usage, code 2, rien d'écrit.

## 8. La feuille « Réponses » (version 1)

Évolution 15 (e) (`CAHIER_DES_CHARGES.md`, § 6 bis) : les **cinq réponses** de
la journée, à la fin du classeur de la journée (§ 6), par le même code depuis
la page et l'outil (`echanges-reponses.js`) ; les valeurs sont celles du module
`moteur/reponses.js`, aux seuils gardés (la page : « Réglages de la
simulation » ; l'outil : ceux de la sauvegarde, sinon les défauts). Les
autres feuilles du classeur ne changent pas.

Une ligne par mesure, dans l'ordre du contrat :

| Colonne | Sens |
|---|---|
| `Question` | « 1. Combien de personnes faut-il, par service ? », « 2. Où et quand ça coince ? », « 3. À quelle heure chaque service finit-il, et avec combien d’heures sup ? », « 4. Qu’est-ce qui part en retard ? », « 5. Que change mon scénario ? » |
| `Sujet` | le service, « Toute l’unité », le goulot, ou le vol ou la commande d'une exception |
| `Jour de travail` | pour les questions 1 à 3 et le goulot : la date du jour de travail de la ligne (une vraie date Excel ; une cuisine à J−1, la veille). Un service qui travaille deux jours a deux lignes par mesure (correction 17 a) |
| `Mesure` | ce qui est mesuré (ci-dessous) |
| `Valeur` | un nombre ; pour une heure (question 3), une vraie date et heure Excel ; vide quand la mesure n'a pas de valeur (une cause, le goulot de la comparaison) |
| `Unité` | personnes, ETP, %, arrivages, min, arrivages × minutes, min × personnes, heure, exceptions |
| `Seuil` | le seuil d'alerte réglé, quand la mesure en a un |
| `Au-delà du seuil` | `oui` ou `non` ; `oui` pour chaque exception (question 4) |
| `Détail` | ce qui explique la valeur : l'heure d'un pic ou d'une file, le lot qui attend, la cause, la phrase d'un retard |

- **1.** Par service et jour de travail : `Il faut` (le besoin), `Présentes
  (ETP)`, `Écart (présentes − il faut)` (au seuil d'écart), `Matin, au travail
  au plus` et `Après-midi, au travail au plus` (et les présentes, en détail),
  `Pic au travail`, `Occupation` (au seuil d'occupation) ; puis toute l'unité
  (`Il faut`, hors postes fixes ; `Présentes (ETP)` ; `Dont postes fixes
  (ETP)` — les équipes au besoin non mesuré comprises, le détail dit
  combien (correction 18 a) ; `Écart (présentes hors postes fixes − il
  faut)`). Un **poste fixe**
  (correction 17 c : un service permanent, d'appui, un handling) n'a ni besoin
  ni écart : `Il faut` et l'écart sont vides, le détail dit « poste fixe » ; de
  même une ligne dont le besoin ne se mesure pas (correction 18 a : « besoin
  non mesuré ») ;
  seul un manque est « au-delà du seuil » (un surplus : `non`). Un handling à
  chauffeurs compte ses chauffeurs dans `Présentes (ETP)` ; le détail le dit,
  avec les personnes saisies à l'équipe qui ne sont pas comptées.
- **2.** (correction 18 a) `Goulot`, puis une ligne `Coince aussi` par autre
  service qui coince : un service qui finit après son horaire d'au moins un
  quart d'heure, ou dont un lot fait partir une commande ou un vol en retard,
  rangés par heures sup puis par cumul d'attente ; la valeur est son
  dépassement (min), face au quart d'heure qui compte (`Seuil` : 15 ; `Au-delà
  du seuil` : `oui` à partir du quart d'heure) ; le détail : ses heures sup
  (min × personnes), ce qu'il fait partir en retard et sa cause ; sinon
  « aucun ». Une plonge par vol qui laisse à laver le lendemain plus que la
  première équipe du lendemain ne peut en absorber pendant sa présence
  coince aussi (évolution 18, correction 19 b), rangée après les autres : son
  détail ajoute « laisse n vol(s) à laver le lendemain (m min de lavage),
  plus que l'équipe du matin ne peut en laver pendant sa présence (son nom :
  k min de lavage au-delà) », et sa cause est « ses équipes partent à la fin
  de leur présence… ». Dès qu'il reste un vol le soir, sa ligne a une mesure
  de plus, `Reste à laver le lendemain` (vols ; sans seuil ; `Au-delà du
  seuil` : `oui` si l'équipe du matin ne peut pas l'absorber, `non` sinon ;
  en détail, les minutes de lavage, l'équipe qui juge et, s'il déborde, de
  combien). Puis, pour chaque service et jour de
  travail qui reçoit des arrivages (les lots livrés ensemble) : `Arrivages du
  jour`, `File d’arrivages la plus longue`, `Attente la plus longue d’un
  arrivage` (au seuil d'attente), `Cumul d’attente des arrivages`, `Cause de
  l’attente des arrivages` (en détail : personnel, l'amont ou le matériel).
  Puis, pour chaque service et jour de travail : `Personnes sans travail`
  (min × personnes ; en détail, avant le premier lot, entre deux lots, après
  le dernier lot, et ce que l'équipe attendait) et `Part de la présence sans
  travail` (%). Les heures écrites en détail sont arrondies à la minute,
  comme la cellule et comme la page.
- **3.** Par service et jour de travail : `Fin du dernier lot`, `Fin de l’horaire` (celle des
  équipes qui travaillent ce jour-là : correction 18, retouches), `Dépassement`
  (min ; « au-delà du seuil » à partir d'un quart d'heure, une règle fixe ; en détail, l'équipe qui
  dépasse, avec sa propre fin et son propre horaire), `Heures sup` (min × personnes ; équipes, renforts prêtés, chauffeurs
  en détail). Une plonge par vol (évolution 18) n'a plus d'heures sup ; elle a une ligne `Lavage en relais` par vol passé
  d'une équipe à l'autre (min de tunnel ; en détail, ses parts : « L1 : Plonge matin 12:00 → 14:00 (120 min), Plonge
  après-midi 14:00 → 15:00 (60 min) ; propre à 15:00 »), une ligne `Lavage repris` par vol arrêté puis repris par
  l'équipe qui arrive (correction 19 : « W1 : Plonge après-midi 20:00 → 21:00 (60 min), arrêté à 21:00, repris par
  Plonge nuit 22:00 → 22:30 (30 min) ; propre à 22:30 ») et une ligne `Lavage arrêté` par vol arrêté à une fin de
  présence que personne ne reprend ce jour-là (en détail, sa part faite et « reste m min à laver le lendemain »).
  Une ligne de robot en relais (évolution 21) a une ligne `Commande avancée` par commande qu'une équipe a avancée pour
  la suivante (min de ligne faites en avance ; en détail, ses parts : « SUD/YC (Robot soir) : avancée par Robot matin
  05:50 → 07:26 (3 vols, 81 min), reprise par Robot soir 07:26 → 07:54 (1 vol, 28 min) ; finie à 07:54 » ; « pas
  finie » quand la suivante ne l'a pas finie). La `Fin du dernier lot` et le `Dépassement` d'une équipe de robot
  lisent la fin de sa dernière part.
- **4.** Une ligne par exception (vol chargé en retard, vol pas chargé, vol
  pas prêt, vol sans équipe, commande en retard) : son retard en
  minutes, au seuil de retard, et sa cause ; sans exception, une ligne
  « Aucune exception ».
- **5.** Depuis la page, avec deux essais retenus dans « Comparer deux
  essais » : B − A sur le besoin et les présentes de l'unité et des services
  qui changent (un service présent dans un seul essai aussi : « absent →
  3 » ; un poste fixe : « fixe »), le goulot, les fins et les heures sup qui changent, le nombre
  d'exceptions, celles réglées et celles nouvelles dans B. Sans second essai
  (et toujours dans l'outil) : une ligne « Sans second essai ».

## Confidentialité

Les classeurs exportés contiennent **les données réelles de l'unité** dès qu'elle
est saisie. Le dépôt est public : `.gitignore` refuse les `*.xlsx`, `*.xls`,
`*.xlsm`, `vols*.csv`, `*winrest*` et `*Winrest*` (les exports Winrest et
leurs rapports). Travaillez-les dans `prive/`.

### Feuille « Par compagnie » (classeur des ateliers)

Un service qui travaille par compagnie (l'armement : une case par compagnie,
pour chaque vol que le handling charge). Ses heures par vol.

| Colonne | Sens |
|---|---|
| Service | le nom du service |
| Compagnie | `toutes` (la valeur par défaut) ou une compagnie |
| Heures par vol | le travail d'un vol de cette compagnie, pour une personne (une ancienne colonne « Minutes par vol » se relit en minutes) |

Une compagnie n'a pas d'armement quand aucun de ses chemins ne passe par le
service et qu'aucune équipe ne l'a cochée : pas de case, le handling charge
ses vols sans l'attendre (08/10). Rien à écrire pour le dire : une colonne
« Armée » (un classeur du 08/10 au matin) est ignorée.

Dans « Fabrications », la case d'une compagnie s'écrit `AF/@ARM` (le code du
service, tel qu'exporté). Sans la feuille, le réglage du site reste.
